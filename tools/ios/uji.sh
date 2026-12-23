#!/bin/bash
# Uji aplikasi iPhone di simulator: isi web dari dist/ di komputer ini, bukan dari situs pondok.
set -eo pipefail
cp tools/ios/uji.html dist/uji.html
python3 -m http.server 8765 -d dist >/dev/null 2>&1 &
SRV=$!; trap 'kill $SRV; rm -f dist/uji.html' EXIT
cd ios && xcodegen --quiet
# localhost hanya diizinkan untuk uji ini; Info.plist di atas dibuat ulang saat berkas App Store dibuat
/usr/libexec/PlistBuddy -c "Add :WKAppBoundDomains: string localhost" -c "Add :NSAppTransportSecurity dict" -c "Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true" MuawanahQu/Info.plist
rm -rf hasil; mkdir -p hasil
pilih() { xcrun simctl list devices available -j | python3 -c "
import json, sys
d = [x for k, v in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in k for x in v if x['name'].startswith('$1')]
print(d[-1]['udid'])"; }
IPHONE=$(pilih 'iPhone 1'); IPAD=$(pilih 'iPad')
nyalakan() { # simulator di komputer GitHub kadang gagal menyala pada percobaan pertama
  local i
  for i in 1 2 3; do
    if xcrun simctl bootstatus "$1" -b >/dev/null; then return 0; fi
    echo "Simulator belum menyala (percobaan $i)"
    xcrun simctl shutdown "$1" || true
    killall -9 com.apple.CoreSimulator.CoreSimulatorService || true
    sleep 20
  done
  return 1
}
KODE=0
uji() { # nama, perangkat, pilihan
  xcodebuild test -project MuawanahQu.xcodeproj -scheme MuawanahQu -destination "id=$2" -derivedDataPath bangun -resultBundlePath "hasil/$1.xcresult" CODE_SIGNING_ALLOWED=NO "${@:3}" > "hasil/$1.log" 2>&1 || KODE=1
  grep -E "error:|Test Case|\*\* " "hasil/$1.log" | grep -v started | head -60 || true
  if ! grep -q "TEST SUCCEEDED" "hasil/$1.log"; then tail -n 40 "hasil/$1.log" | cut -c1-600; fi
  mkdir -p "hasil/$1"; xcrun xcresulttool export attachments --path "hasil/$1.xcresult" --output-path "hasil/$1" >/dev/null || true
}
nyalakan "$IPHONE"
uji iphone "$IPHONE"
xcrun simctl shutdown "$IPHONE" || true # satu perangkat pada satu waktu, supaya komputer uji tidak keberatan
nyalakan "$IPAD"
uji ipad "$IPAD" -only-testing:Uji/UjiLayar/test4Beranda
python3 - <<'PY'
import json, pathlib, shutil
for a in ("iphone", "ipad"):
    m = pathlib.Path("hasil", a, "manifest.json")
    if not m.exists(): continue
    for t in json.loads(m.read_text()):
        for x in t["attachments"]:
            if x["exportedFileName"].endswith(".png"): shutil.copy(m.parent / x["exportedFileName"], f"hasil/{a}-{x['suggestedHumanReadableName'].split('_')[0].removesuffix('.png')}.png")
PY
exit $KODE
