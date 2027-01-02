#!/bin/bash
# Mengganti berkas di rilis "flutter-uji" (dipanggil .github/workflows/flutter.yml). Yang isinya sama dilewati, yang gagal diulang:
# GitHub kadang menjawab 500 di tengah jalan dan berkas yang sedang diganti hilang dari rilis (31 Des 2026).
set -u
kurang() {
  gh api "repos/$GITHUB_REPOSITORY/releases/tags/flutter-uji" --jq '.assets[]|select(.state=="uploaded")|"\(.digest) \(.name)"' > ada.txt || return 1
  : > kurang.txt
  for f in "$@"; do grep -qxF "sha256:$(sha256sum "$f" | cut -d' ' -f1) $(basename "$f")" ada.txt || echo "$f" >> kurang.txt; done
}
for i in 1 2 3 4 5 6 7 8; do
  if kurang "$@"; then
    [ -s kurang.txt ] || { echo "Semua $# berkas sudah sama."; exit 0; }
    echo "Putaran $i: $(wc -l < kurang.txt) berkas."
    while read -r f; do gh release upload flutter-uji "$f" --clobber || true; done < kurang.txt
  fi
  sleep $((i * 5))
done
echo "Belum semua berkas terunggah:"; cat kurang.txt; exit 1
