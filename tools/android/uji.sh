#!/bin/bash
# Uji di emulator: adzan harus tetap berbunyi pada waktunya setelah aplikasi ditutup, dan alarm berikutnya terpasang sendiri.
set -eu
P=com.muawanahqu.app; H=hasil; mkdir -p $H
adb root; sleep 4; adb wait-for-device
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell appops set $P SCHEDULE_EXACT_ALARM allow
adb shell settings put global auto_time 0
adb shell setprop persist.sys.timezone Asia/Jakarta
adb shell "TZ=Asia/Jakarta date 122311502026.00"
adb shell am start -W -n $P/.AturAdzan; sleep 4
adb exec-out screencap -p > $H/atur_terang.png
adb shell cmd uimode night yes; sleep 3; adb exec-out screencap -p > $H/atur_gelap.png; adb shell cmd uimode night no
alarm() { adb shell dumpsys alarm | grep -A3 "$P/.AdzanReceiver" | head -20; }
echo "alarm awal:"; alarm | tee $H/alarm1.txt; test -s $H/alarm1.txt
adb shell input keyevent HOME
# am kill hanya berlaku setelah Android memindahkan aplikasi ke latar belakang (di emulator lambat bisa beberapa detik)
for i in $(seq 1 15); do sleep 2; adb shell am kill $P; sleep 1; adb shell pidof $P >/dev/null || break; done
adb shell pidof $P && { echo "GAGAL: aplikasi masih berjalan"; exit 1; } || echo "aplikasi sudah tertutup"
W=$(java -cp /tmp/sholat com.muawanahqu.app.Sholat 2026 | awk '$1=="2026-12-23"{print $3}'); M=$((W-1)); echo "Zuhur menit ke-$W"
adb shell "TZ=Asia/Jakarta date $(printf '1223%02d%02d2026.45' $((M/60)) $((M%60)))"
for i in $(seq 1 12); do sleep 5; adb shell dumpsys notification --noredact > $H/notif.txt; grep -q "Waktu Zuhur telah tiba" $H/notif.txt && break; done
adb exec-out screencap -p > $H/adzan.png
grep -q "Waktu Zuhur telah tiba" $H/notif.txt || { echo "GAGAL: adzan tidak berbunyi"; adb logcat -d | grep -i muawanah | tail -20; exit 1; }
adb shell date; echo "alarm berikutnya:"; alarm | tee $H/alarm2.txt; test -s $H/alarm2.txt
adb shell cmd statusbar expand-notifications; sleep 2; adb exec-out screencap -p > $H/notifikasi.png
echo "SALAH 0"
