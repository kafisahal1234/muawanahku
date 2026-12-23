#!/bin/bash
# Memasang XcodeGen (berkas jadi dari rilis resmi, sidiknya diperiksa); brew di mesin Intel bisa merakit dari awal dan memakan setengah jam.
set -euo pipefail
which xcodegen && exit 0
cd "$RUNNER_TEMP"
curl -fsSL --retry 3 -o xcodegen.zip https://github.com/yonaskolb/XcodeGen/releases/download/2.43.0/xcodegen.zip
echo "a4847ed77d3341a4d24049bc4424a3babca4c94ff1dcaaee923eaca2b32c678f  xcodegen.zip" | shasum -a 256 -c
unzip -q xcodegen.zip
echo "$RUNNER_TEMP/xcodegen/bin" >> "$GITHUB_PATH"
