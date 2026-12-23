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
UMUM=(-project MuawanahQu.xcodeproj -scheme MuawanahQu -derivedDataPath bangun CODE_SIGNING_ALLOWED=NO)
gangguan() { # catatan uji
  grep -qE "Timed out while requesting screenshot|process main thread busy" "$1" && return 0
  ! grep -qE "\*\* TEST (EXECUTE )?(FAILED|SUCCEEDED)" "$1" && return 0
  ! grep -q "Test Case" "$1" && grep -q "failed to initialize for UI testing" "$1"
}
uji() { # nama, perangkat, pilihan
  local i
  for i in 1 2 3; do
    rm -rf "hasil/$1.xcresult"
    # paling lama 25 menit: xcodebuild kadang menunggu simulator yang macet tanpa akhir
    if perl -e 'alarm shift; exec @ARGV' 1500 xcodebuild test-without-building "${UMUM[@]}" -destination "id=$2" -resultBundlePath "hasil/$1.xcresult" "${@:3}" > "hasil/$1.log" 2>&1; then break; fi
    # diulang hanya bila simulatornya yang bermasalah: macet, belum siap sebelum satu uji pun berjalan, atau tidak menjawab alat uji
    if [ $i = 3 ] || ! gangguan "hasil/$1.log"; then KODE=1; break; fi
    echo "Simulator belum siap diuji (percobaan $i)"
    xcrun simctl uninstall "$2" com.muawanahqu.app || true # izin notifikasi kembali seperti pertama kali dipasang
    xcrun simctl shutdown "$2" || true
    nyalakan "$2"
  done
  grep -E "error:|Test Case|\*\* " "hasil/$1.log" | grep -v started | head -60 || true
  if ! grep -qE "TEST (EXECUTE )?SUCCEEDED" "hasil/$1.log"; then tail -n 40 "hasil/$1.log" | cut -c1-600; fi
  if [ $KODE = 1 ]; then # bagian web berhenti sendiri? (penyebab layar kosong)
    xcrun simctl spawn "$2" log show --last 15m --style compact --predicate '(process == "MuawanahQu" AND (eventMessage CONTAINS "MuawanahQu:"))' 2>/dev/null | cut -c1-300 | tail -n 60 || true
  fi
  mkdir -p "hasil/$1"; xcrun xcresulttool export attachments --path "hasil/$1.xcresult" --output-path "hasil/$1" >/dev/null || true
}
# dibuat sebelum simulator menyala, supaya keduanya tidak berebut tenaga komputer
if ! xcodebuild build-for-testing "${UMUM[@]}" -destination "generic/platform=iOS Simulator" > hasil/bangun.log 2>&1; then grep -E "error:|\*\* " hasil/bangun.log | head -40; tail -n 30 hasil/bangun.log | cut -c1-600; exit 1; fi
nyalakan "$IPHONE"
uji iphone "$IPHONE" -skip-testing:Uji/UjiLayar/test5AdzanPertamaKali
uji iphone-adzan "$IPHONE" -only-testing:Uji/UjiLayar/test5AdzanPertamaKali # sendiri, supaya bisa diulang tanpa uji lainnya
xcrun simctl shutdown "$IPHONE" || true # satu perangkat pada satu waktu, supaya komputer uji tidak keberatan
nyalakan "$IPAD"
uji ipad "$IPAD" -only-testing:Uji/UjiLayar/test4Beranda
python3 - <<'PY'
import json, pathlib, shutil
for a in ("iphone", "iphone-adzan", "ipad"):
    m = pathlib.Path("hasil", a, "manifest.json")
    if not m.exists(): continue
    for t in json.loads(m.read_text()):
        for x in t["attachments"]:
            if x["exportedFileName"].endswith(".png"): shutil.copy(m.parent / x["exportedFileName"], f"hasil/{a.split('-')[0]}-{x['suggestedHumanReadableName'].split('_')[0].removesuffix('.png')}.png")
PY
exit $KODE
