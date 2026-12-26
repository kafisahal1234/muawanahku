#!/bin/bash
# Dijalankan dari akar repo di dalam `firebase emulators:exec`, setelah emulator Android menyala.
set -eu
python3 flutter_app/uji/isi.py test/contoh/seed.json
mkdir -p hasil-asli
cd flutter_app
flutter drive --driver=test_driver/integration_test.dart --target=integration_test/masuk_test.dart --dart-define=EMULATOR=10.0.2.2
