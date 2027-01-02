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
    case "$baris" in
      *FOTO_HP\ panel-*) n=${baris##*FOTO_HP }; adb shell cmd statusbar expand-notifications < /dev/null; sleep 3; adb exec-out screencap -p < /dev/null > "../hasil-asli/$n.png" || true
        adb shell dumpsys notification < /dev/null | grep -q "com.muawanahqu.app.murottal" && touch ../hasil-asli/.murottal; adb shell cmd statusbar collapse < /dev/null ;;
      *FOTO_HP\ *) n=${baris##*FOTO_HP }; sleep 1; adb exec-out screencap -p < /dev/null > "../hasil-asli/$n.png" || true ;; esac
  done ) >/dev/null 2>&1 &
POTRET=$!
# adb logcat harus ikut dimatikan, kalau tidak langkah uji tidak pernah selesai.
trap 'pkill -f "adb logcat" 2>/dev/null || true; kill $POTRET ${ISI:-} 2>/dev/null || true' EXIT
# Isi berat dibaca dari hasil bangunan ini (bukan dari prarilis), supaya yang diuji sama dengan yang akan diunggah.
# Video buatan 45 detik, tegak 1080x1920 dengan nada, untuk uji pemotong video story.
command -v ffmpeg >/dev/null || sudo apt-get install -y -qq ffmpeg >/dev/null
ffmpeg -loglevel error -y -f lavfi -i testsrc2=s=1080x1920:r=24:d=45 -f lavfi -i sine=d=45 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -g 48 -c:a aac ../isi-hp/uji-video.mp4 < /dev/null
python3 -m http.server 8099 --bind 0.0.0.0 -d ../isi-hp >/dev/null 2>&1 &
ISI=$!
# Uji memakai proyek tiruan. Berkas pendaftaran Android menyebut proyek pondok dan menang atas pilihan di lib/data.dart.
F=android/app/src/main/res/values/firebase.xml
if [ -f "$F" ]; then
  sed -i 's#\(name="project_id"[^>]*>\)[^<]*#\1demo-mq#' "$F"
  grep -q '>demo-mq<' "$F"
fi
flutter drive --driver=test_driver/integration_test.dart --target=integration_test/masuk_test.dart --dart-define=EMULATOR=10.0.2.2 --dart-define=ASAL_HP=http://10.0.2.2:8099/
# Suara adzan saat aplikasi tertutup: jadwal 25 detik lagi ditulis ke simpanannya, prosesnya dimatikan, lalu dilihat apakah pemutarnya hidup.
# Hasilnya hanya dicatat di log (tulisan "ADZAN TERTUTUP"), tidak menggagalkan uji.
adzan_tertutup() {
  P=com.muawanahqu.app.asli; K=com.muawanahqu.muawanahqu; adb root >/dev/null; adb wait-for-device; sleep 2
  adb install -r -g build/app/outputs/flutter-apk/app-debug.apk >/dev/null
  adb shell appops set $P SCHEDULE_EXACT_ALARM allow; adb shell cmd audio set-ringer-mode NORMAL 2>/dev/null || true
  W=$(( ($(adb shell date +%s | tr -d '\r') + 25) * 1000 ))
  printf '<map><string name="jadwal">%s:0:1</string><string name="tempat">Metro, Lampung dan sekitarnya</string></map>' "$W" > /tmp/adzan.xml
  adb push /tmp/adzan.xml /data/local/tmp/adzan.xml >/dev/null
  # rekaman buatan (nada 40 detik), bukan adzan sungguhan
  python3 -c "import math,struct,wave;w=wave.open('/tmp/subuh','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(b''.join(struct.pack('<h',int(9000*math.sin(i*.35))) for i in range(320000)));w.close()"
  adb push /tmp/subuh /data/local/tmp/subuh >/dev/null
  adb shell "run-as $P sh -c 'mkdir -p files/adzan && cat /data/local/tmp/subuh > files/adzan/subuh'"
  adb shell "run-as $P sh -c 'mkdir -p shared_prefs && cat /data/local/tmp/adzan.xml > shared_prefs/adzan.xml'"
  adb shell am broadcast --include-stopped-packages -n $P/$K.AdzanPasangUlang; adb shell input keyevent HOME; sleep 2; adb shell am kill $P
  adb shell pidof $P >/dev/null && echo "ADZAN TERTUTUP: proses masih hidup" || echo "ADZAN TERTUTUP: proses sudah mati"
  adb shell dumpsys alarm | grep -m3 "$P" || true
  sleep 32
  adb shell dumpsys activity services $P | grep -m2 -E "AdzanService|isForeground" && echo "ADZAN TERTUTUP: BERBUNYI" || echo "ADZAN TERTUTUP: TIDAK BERBUNYI"
  adb shell dumpsys audio | grep -m3 -E "$P|USAGE_NOTIFICATION_RINGTONE" || true
  adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > ../hasil-asli/adzan-tertutup.png || true; adb shell cmd statusbar collapse
  adb shell am broadcast -a henti -n $P/$K.AdzanReceiver || true; sleep 2
  adb shell dumpsys activity services $P | grep -q AdzanService && echo "ADZAN TERTUTUP: belum berhenti" || echo "ADZAN TERTUTUP: berhenti"
}
# Pengingat 15 menit: jadwalnya dibuat seakan sudah 14,5 menit menjelang sholat, lalu dilihat notifikasinya muncul saat aplikasi tertutup.
jelang_tertutup() {
  P=com.muawanahqu.app.asli; K=com.muawanahqu.muawanahqu
  W=$(( ($(adb shell date +%s | tr -d '\r') + 12) * 1000 ))
  printf '<map><string name="jadwal">%s:2:2:15.35 WIB</string><string name="tempat">Metro, Lampung dan sekitarnya</string></map>' "$W" > /tmp/jelang.xml
  adb push /tmp/jelang.xml /data/local/tmp/jelang.xml >/dev/null; adb shell am kill $P
  adb shell "run-as $P sh -c 'cat /data/local/tmp/jelang.xml > shared_prefs/adzan.xml'"
  adb shell am broadcast --include-stopped-packages -n $P/$K.AdzanPasangUlang; adb shell input keyevent HOME; sleep 1; adb shell am kill $P; sleep 17
  adb exec-out screencap -p > ../hasil-asli/jelang-tertutup.png || true
  adb shell dumpsys notification --noredact | grep -q "15 menit lagi masuk waktu Ashar" && echo "JELANG TERTUTUP: MUNCUL" || echo "JELANG TERTUTUP: TIDAK MUNCUL"
}
[ -f ../hasil-asli/.murottal ] && echo "PANEL MUROTTAL: MUNCUL" || echo "PANEL MUROTTAL: TIDAK MUNCUL"
( adzan_tertutup ) || echo "ADZAN TERTUTUP: langkahnya gagal"
( jelang_tertutup ) || echo "JELANG TERTUTUP: langkahnya gagal"
