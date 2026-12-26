#!/bin/bash
# Membuat folder android/ dan ios/ dari Flutter lalu menyesuaikannya. Dijalankan dari folder flutter_app/.
set -eu
flutter create --platforms=android,ios --org com.muawanahqu --project-name muawanahqu . >/dev/null
rm -f test/widget_test.dart
M=android/app/src/main/AndroidManifest.xml
sed -i.bak 's#android:label="muawanahqu"#android:label="MuawanahQu Coba"#; s#<application#<uses-permission android:name="android.permission.INTERNET"/>\n    <queries><intent><action android:name="android.intent.action.VIEW"/><data android:scheme="https"/></intent></queries>\n    <application#' $M
# Hanya versi uji: emulator Firebase memakai sambungan tanpa enkripsi.
sed -i.bak 's#</manifest>#    <application android:usesCleartextTraffic="true"/>\n</manifest>#' android/app/src/debug/AndroidManifest.xml
sed -i.bak 's#applicationId = ".*"#applicationId = "com.muawanahqu.app.asli"#' android/app/build.gradle.kts
rm -f $M.bak android/app/src/debug/AndroidManifest.xml.bak android/app/build.gradle.kts.bak
# iPhone: pustaka Firebase butuh iOS 15.
sed -i.bak 's/IPHONEOS_DEPLOYMENT_TARGET = [0-9.]*;/IPHONEOS_DEPLOYMENT_TARGET = 15.0;/g; s/PRODUCT_BUNDLE_IDENTIFIER = com\.muawanahqu\.muawanahqu\([;.]\)/PRODUCT_BUNDLE_IDENTIFIER = com.muawanahqu.app.asli\1/g' ios/Runner.xcodeproj/project.pbxproj
if [ -f ios/Podfile ]; then sed -i.bak "s/^# *platform :ios, .*/platform :ios, '15.0'/" ios/Podfile; fi
sed -i.bak 's#<string>Muawanahqu</string>#<string>MuawanahQu</string>#' ios/Runner/Info.plist
find ios -name '*.bak' -delete
# Huruf Inter (sama dengan web), diambil dari Google Fonts saat membuat aplikasi.
mkdir -p assets/huruf
for W in 400 500 600 700; do
  U=$(curl -fsS "https://fonts.googleapis.com/css?family=Inter:$W" | grep -o 'https://fonts.gstatic.com/[^)]*\.ttf' | head -1)
  curl -fsS "$U" -o assets/huruf/inter-$W.ttf
done
flutter pub get
