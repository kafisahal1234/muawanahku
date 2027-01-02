#!/bin/bash
# Membuat folder android/ dan ios/ dari Flutter lalu menyesuaikannya. Dijalankan dari folder flutter_app/.
set -eu
flutter create --platforms=android,ios --org com.muawanahqu --project-name muawanahqu . >/dev/null
rm -f test/widget_test.dart
# TOKO=ya: berkas untuk Play Store (nama tanpa "Coba"). Selain itu versi uji.
if [ "${TOKO:-}" = ya ]; then NAMA="MuawanahQu"; else NAMA="MuawanahQu Coba"; fi
# Ikon yang sama dengan aplikasi pembungkus di ../android.
R=android/app/src/main/res; A=../android/app/src/main/res
rm -f $R/mipmap-*/ic_launcher.png
mkdir -p $R/mipmap-anydpi-v26 $R/mipmap-xxxhdpi $R/values
cp $A/mipmap-xxxhdpi/ic_launcher.png $A/mipmap-xxxhdpi/ic_depan.png $R/mipmap-xxxhdpi/
cp $A/mipmap-anydpi-v26/ic_launcher.xml $R/mipmap-anydpi-v26/
printf '<resources><color name="kartu_ikon">#FFFFFF</color></resources>\n' > $R/values/ikon.xml
# Layar pembuka Android: hijau dengan logo di tengah, tempat yang sama dengan lib/sambutan.dart (sebelumnya putih bawaan Flutter).
mkdir -p $R/drawable-xxxhdpi $R/values-v31 $R/values-night-v31
cp uji/pembuka/logo_buka.png uji/pembuka/ikon_buka.png $R/drawable-xxxhdpi/
printf '<resources><color name="latar_buka">#0B5D3B</color></resources>\n' > $R/values/buka.xml
for D in drawable drawable-v21; do printf '<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@color/latar_buka"/><item><bitmap android:gravity="center" android:src="@drawable/logo_buka"/></item></layer-list>\n' > $R/$D/launch_background.xml; done
for D in '' -night; do
  T=Light; if [ -n "$D" ]; then T=Black; fi
  printf '<resources><style name="LaunchTheme" parent="@android:style/Theme.%s.NoTitleBar"><item name="android:windowBackground">@drawable/launch_background</item><item name="android:windowSplashScreenBackground">@color/latar_buka</item><item name="android:windowSplashScreenAnimatedIcon">@drawable/ikon_buka</item></style></resources>\n' $T > $R/values$D-v31/styles.xml
done
M=android/app/src/main/AndroidManifest.xml
sed -i.bak 's#android:label="muawanahqu"#android:label="'"$NAMA"'"#; s#<application#<uses-permission android:name="android.permission.INTERNET"/>\n    <queries><intent><action android:name="android.intent.action.VIEW"/><data android:scheme="https"/></intent><intent><action android:name="android.speech.RecognitionService"/></intent></queries>\n    <application#' $M
# Hanya versi uji: emulator Firebase memakai sambungan tanpa enkripsi.
sed -i.bak 's#</manifest>#    <application android:usesCleartextTraffic="true"/>\n</manifest>#' android/app/src/debug/AndroidManifest.xml
sed -i.bak 's#applicationId = ".*"#applicationId = "com.muawanahqu.app.asli"#' android/app/build.gradle.kts
rm -f $M.bak android/app/src/debug/AndroidManifest.xml.bak android/app/build.gradle.kts.bak
# Murottal tetap berbunyi saat HP terkunci (kendali di layar kunci).
python3 - "$M" <<'PY'
import sys
p=sys.argv[1]; s=open(p).read()
s=s.replace('<uses-permission android:name="android.permission.INTERNET"/>','<uses-permission android:name="android.permission.INTERNET"/>\n    <uses-permission android:name="android.permission.USE_BIOMETRIC"/><uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/><uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>\n    <uses-permission android:name="android.permission.RECORD_AUDIO"/>\n    <uses-permission android:name="android.permission.WAKE_LOCK"/>\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK"/>\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/><uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>')
s=s.replace('</application>','''    <service android:name="com.ryanheise.audioservice.AudioService" android:foregroundServiceType="mediaPlayback" android:exported="true">
            <intent-filter><action android:name="android.media.browse.MediaBrowserService"/></intent-filter>
        </service>
        <receiver android:name="com.ryanheise.audioservice.MediaButtonReceiver" android:exported="true">
            <intent-filter><action android:name="android.intent.action.MEDIA_BUTTON"/></intent-filter>
        </receiver>
        <receiver android:name=".AdzanReceiver" android:exported="false"/>
        <receiver android:name=".AdzanPasangUlang" android:exported="true">
            <intent-filter><action android:name="android.intent.action.BOOT_COMPLETED"/><action android:name="android.intent.action.MY_PACKAGE_REPLACED"/><action android:name="android.intent.action.TIME_SET"/><action android:name="android.intent.action.TIMEZONE_CHANGED"/><action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"/></intent-filter>
        </receiver>
        <service android:name=".AdzanService" android:foregroundServiceType="mediaPlayback" android:exported="false"/>
        <service android:name=".LokasiLatarKerja" android:permission="android.permission.BIND_JOB_SERVICE" android:exported="false"/>
    </application>''')
s=s.replace('<application','<application android:allowBackup="false" android:fullBackupContent="false"',1) # data pondok di HP tidak ikut cadangan Google
import os
if os.environ.get('TOKO')!='ya': s=s.replace('<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>','<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/><uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION"/>') # lokasi di latar belakang: di Play Store perlu pernyataan khusus, jadi tidak ikut
assert s.count('allowBackup')==1 and s.count('.MainActivity')==1 and s.count('AdzanService')==1 and s.count('SCHEDULE_EXACT_ALARM"')==1 and s.count('MediaButtonReceiver')==1
open(p,'w').write(s)
PY
# Gambar tombol kendali murottal dipanggil lewat namanya, jadi pembuatan APK rilis mengira tidak dipakai lalu membuangnya. Tanpa
# gambar itu Android 13 ke atas menolak seluruh kendalinya: tidak ada pemutar di panel notifikasi.
mkdir -p $R/raw
printf '<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@drawable/audio_service_*,@drawable/ic_notif" />\n' > $R/raw/keep.xml
# Waktu sholat dan suara adzan (lib/adzan.dart): alarm dan pemutarnya. Rekamannya tidak ikut di aplikasi, dipilih Admin lalu diunduh tiap HP.
cp uji/adzan/*.kt uji/video/*.kt android/app/src/main/kotlin/com/muawanahqu/muawanahqu/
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
# Tulisan di layar pembuka (Montserrat, hanya huruf yang dipakai).
curl -fsS "$(curl -fsS 'https://fonts.googleapis.com/css?family=Montserrat:800&text=MuawanahQu' | grep -o 'https://fonts.gstatic.com/[^)]*' | head -1)" -o assets/huruf/montserrat-800.ttf
# Huruf Arab: LPMQ (Kemenag) dari repo, diubah dari woff2 ke ttf.
python3 -m pip install -q fonttools brotli || python3 -m pip install -q --break-system-packages fonttools brotli
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('../aset_quran/lpmq.woff2'); f.flavor=None; f.save('assets/huruf/lpmq.ttf')"
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('../aset_huruf/amiri-400.woff2'); f.flavor=None; f.save('assets/huruf/amiri.ttf')"
# Poster Kabar: gambar, huruf, dan kalimat Arab yang sama dengan web.
node uji/buat_poster.mjs assets/poster
python3 -c "
from fontTools.ttLib import TTFont
import os
for n in ('poppins','cinzel','sans'):
    w='assets/poster/'+n+'.woff2'; f=TTFont(w); f.flavor=None; f.save('assets/huruf/poster-'+n+'.ttf'); os.remove(w)"
# Noto Naskh Arabic dari repo (sama dengan web). Yang dari Google Fonts pernah hanya berisi huruf Latin sehingga HP memakai huruf Arab bawaannya.
python3 -c "
from fontTools.ttLib import TTFont
for a,b in (('400','naskh'),('700','naskh-700')):
    f=TTFont('../aset_huruf/naskh-'+a+'.woff2'); assert 0x633 in f.getBestCmap(); f.flavor=None; f.save('assets/huruf/'+b+'.ttf')"
# Baloo 2 untuk menu Kamus Bahasa: satu berkas berbagai tebal dipecah menjadi tiga.
python3 -c "
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
for w in (500,700,800):
    f=instantiateVariableFont(TTFont('../aset_huruf/baloo2-latin.woff2'),{'wght':w}); f.flavor=None; f.save('assets/huruf/baloo-'+str(w)+'.ttf')"
U=$(curl -fsS "https://fonts.googleapis.com/css?family=Anton:400" | grep -o 'https://fonts.gstatic.com/[^)]*\.ttf' | head -1)
curl -fsS "$U" -o assets/huruf/anton.ttf
# iPhone: memilih gambar bukti infaq perlu keterangan izin.
sed -i.bak 's#<key>CFBundleName</key>#<key>NSPhotoLibraryUsageDescription</key>\n\t<string>Untuk memilih gambar bukti pembayaran infaq.</string>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
sed -i.bak 's#<key>CFBundleName</key>#<key>NSLocationWhenInUseUsageDescription</key>\n\t<string>Untuk menghitung jadwal sholat di tempat Anda. Lokasi tidak dikirim ke server.</string>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
sed -i.bak 's#<key>CFBundleName</key>#<key>UIBackgroundModes</key>\n\t<array><string>audio</string></array>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
sed -i.bak 's#<key>CFBundleName</key>#<key>NSMicrophoneUsageDescription</key>\n\t<string>Untuk merekam latihan bacaan Anda. Rekaman hanya di HP ini dan tidak dikirim.</string>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
sed -i.bak 's#<key>CFBundleName</key>#<key>NSFaceIDUsageDescription</key>\n\t<string>Untuk membuka kunci aplikasi.</string>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
sed -i.bak 's#<key>CFBundleName</key>#<key>NSSpeechRecognitionUsageDescription</key>\n\t<string>Untuk mengubah pertanyaan yang diucapkan menjadi tulisan.</string>\n\t<key>CFBundleName</key>#' ios/Runner/Info.plist
rm -f ios/Runner/Info.plist.bak
# Ikon dan warna notifikasi, serta pendaftaran Firebase bila sudah ada (PENDAFTARAN.md).
python3 uji/daftarkan.py --platform
# Tanda tangan tetap (rahasia KUNCI_ANDROID di GitHub, izin pemilik 30 Des 2026). Tanpa rahasia itu: kunci coba bawaan.
python3 - <<'PY'
p='android/app/build.gradle.kts'; s=open(p).read()
lama='signingConfig = signingConfigs.getByName("debug")'
assert s.count(lama)==1 and s.count('    buildTypes {')==1
s=s.replace('    buildTypes {','''    signingConfigs {
        create("tetap") {
            System.getenv("KUNCI_BERKAS")?.let {
                storeFile = file(it)
                storePassword = System.getenv("KUNCI_SANDI")
                keyAlias = System.getenv("KUNCI_NAMA") ?: "unggah"
                keyPassword = System.getenv("KUNCI_SANDI")
            }
        }
    }

    buildTypes {''').replace(lama,'signingConfig = signingConfigs.getByName(if (System.getenv("KUNCI_BERKAS") != null) "tetap" else "debug")')
open(p,'w').write(s)
PY
# Kitab dan pelajaran: satu berkas per kitab, diunduh HP saat dibuka (dipakai juga oleh uji).
node uji/isi.mjs ../isi-hp >/dev/null
node uji/isi_bahasa.mjs # kamus mengikuti web
flutter pub get
# Pemotong video story (uji/video): pustaka Media3 yang versinya sama dengan milik pemutar video, supaya tidak ada dua versi.
python3 - <<'PY'
import json, re
from urllib.parse import unquote, urlparse
a=[x for x in json.load(open('.dart_tool/package_config.json'))['packages'] if x['name']=='video_player_android'][0]
v=re.search(r'exoplayerVersion\s*=\s*"([0-9.]+)"', open(unquote(urlparse(a['rootUri']).path)+'/android/build.gradle.kts').read()).group(1)
p='android/app/build.gradle.kts'; s=open(p).read()
if 'media3-transformer' not in s:
    s+='\ndependencies {\n'+''.join(f'    implementation("androidx.media3:media3-{n}:{v}")\n' for n in ('common','effect','transformer'))+'}\n'
    open(p,'w').write(s)
PY
