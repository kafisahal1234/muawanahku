#!/bin/bash
# Dijalankan dari akar repo di dalam `firebase emulators:exec`, setelah emulator Android menyala.
set -eu
python3 flutter_app/uji/isi.py test/contoh/seed.json
mkdir -p hasil-asli
cd flutter_app
# Potret layar utuh emulator setiap kali uji mencetak "FOTO_HP <nama>".
adb logcat -c || true
# Jendela 'isn't responding' dari emulator jangan menutupi potret.
adb shell settings put global hide_error_dialogs 1 || true
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
( adb logcat -v raw -s flutter:I | while read -r baris; do
    case "$baris" in *FOTO_HP\ *) n=${baris##*FOTO_HP }; sleep 1; adb exec-out screencap -p < /dev/null > "../hasil-asli/$n.png" || true ;; esac
  done ) >/dev/null 2>&1 &
POTRET=$!
# adb logcat harus ikut dimatikan, kalau tidak langkah uji tidak pernah selesai.
trap 'pkill -f "adb logcat" 2>/dev/null || true; kill $POTRET ${ISI:-} 2>/dev/null || true' EXIT
# Isi berat dibaca dari hasil bangunan ini (bukan dari prarilis), supaya yang diuji sama dengan yang akan diunggah.
python3 -m http.server 8099 --bind 0.0.0.0 -d ../isi-hp >/dev/null 2>&1 &
ISI=$!
# Uji memakai proyek tiruan. Berkas pendaftaran Android menyebut proyek pondok dan menang atas pilihan di lib/data.dart.
F=android/app/src/main/res/values/firebase.xml
if [ -f "$F" ]; then
  sed -i 's#\(name="project_id"[^>]*>\)[^<]*#\1demo-mq#' "$F"
  grep -q '>demo-mq<' "$F"
fi
flutter drive --driver=test_driver/integration_test.dart --target=integration_test/masuk_test.dart --dart-define=EMULATOR=10.0.2.2 --dart-define=ASAL_HP=http://10.0.2.2:8099/
