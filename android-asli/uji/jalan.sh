#!/bin/bash
# Dijalankan di dalam `firebase emulators:exec` setelah emulator Android menyala (lihat .github/workflows/android_asli.yml).
set -eu
P=com.muawanahqu.app.asli; A=android-asli/app/build/outputs/apk; H=$PWD/hasil-asli; mkdir -p $H
python3 android-asli/uji/isi.py test/contoh/seed.json
adb install -r $A/debug/app-debug.apk
adb install -r $A/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w $P.test/androidx.test.runner.AndroidJUnitRunner | tee $H/uji.txt
for g in 1-masuk 2-beranda-staf 3-beranda-wali; do adb exec-out run-as $P cat files/$g.png > $H/$g.png || true; done
grep -q "^OK (" $H/uji.txt || { adb logcat -d | grep -iE "muawanah|firestore|AndroidRuntime" | tail -60; exit 1; }
