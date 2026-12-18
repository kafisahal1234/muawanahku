# v8.14 Terjemah & Tafsir: Tafsir Kemenag RI langsung dari basis data resmi Lajnah Pentashihan Mushaf Al-Qur'an (LPMQ)
# di aplikasi "Qur'an Kemenag in Microsoft Word" 2.0 (2021):
#   - Tafsir Tahlili = app/data/tahlili.ayt          ("Tafsir Lengkap Kemenag", ada kutipan ayat & hadis berhuruf Arab)
#   - Tafsir Wajiz   = app/data/ringkas_kemenag.ayt  ("Tafsir Ringkas Kemenag")
# Sumber berkas: archive.org/details/quran-kemenag-in-ms-word-64-2.0 → QuranKemenagInMsWord_v2.zip
#   → QuranKemenagInMsWord-64-2.0.exe (dibuka dengan innoextract, TIDAK dijalankan) → app/data/*.ayt (SQLite).
#   sha256 tahlili.ayt f8c64fcc865f92ca6fb2f6a7cdf18b191aa6d4aaf90aa328ef3fde636fcb3d67
#   sha256 ringkas_kemenag.ayt e741c6a40d359c38efe38d1c6ff022ac4503266edf94204c9f974271f30d4145
# Isi TIDAK diubah. Yang dilakukan hanya:
#   1. huruf transliterasi berkode font "Times New Roman - Arab" (fonts/times__0.TTF di paket yang sama) diganti huruf
#      Unicode yang digambar font itu (± → ā, ¥ → ḥ, dst. — dicocokkan dari gambar glif font), kutip Windows-1252 (0x91/0x92)
#      → ‘ ’, huruf font Symbol/Wingdings (F0B1 ±, F02A *, F0A7 ▪);
#   2. ";" yang langsung diikuti huruf (tanpa spasi) = pemisah paragraf di basis data tahlili → baris baru;
#   2b. "±" sebelum angka tetap ± (kira-kira), bukan ā;
#   3. spasi dirapikan, tanda pemenggal kata tak terlihat (soft hyphen) dibuang.
# Kolom tabel tahlili: sura = juz, aya = nomor surah, juz = nomor ayat (diperiksa: 6236 pasangan unik, maks. 286).
# Jalan: python3 tools/quran/tafsir.py <folder berisi tahlili.ayt & ringkas_kemenag.ayt> aset_tafsir
import json, os, re, sqlite3, sys
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
meta = json.load(open("aset_quran/meta.json"))
FONT = {"±": "ā", "³": "ī", "µ": "ū", "¥": "ḥ", "¡": "ṣ", "¯": "ṭ", "¦": "Ḥ", "°": "Ṭ", "©": "ż", "²": "Ā", "£": "ṡ", "¢": "Ṣ",
        "«": "ḍ", "§": "ẓ", "¤": "Ṡ", "ª": "Ż", "¨": "Ẓ", "¬": "Ḍ", "´": "Ī", "¸": "Ū",
        "\x91": "‘", "\x92": "’", "\uf0b1": "±", "\uf02a": "*", "\uf0a7": "▪", "\u00ad": "", "\u3000": " "}
def ubah(t, tahlili):
    t = (t or "").replace("\r", "")
    if tahlili:
        t = re.sub(r";(?=\S)", "\n", t)
        t = re.sub(r"±(?=\d)", "\ue000", t)            # "±1050 tahun" = tanda kira-kira (satu-satunya ± sebelum angka)
        t = "".join(FONT.get(c, c) for c in t).replace("\ue000", "±")   # kode font transliterasi hanya dipakai di tahlili
    else:
        t = t.replace("\u00ad", "")
    t = t.replace("\u00a0", " ")
    t = re.sub(r"[ \t]+\n", "\n", t); t = re.sub(r"\n[ \t]+", "\n", t); t = re.sub(r"\n{2,}", "\n", t)
    t = re.sub(r"[ \t]{2,}", " ", t)
    return t.strip()
th = {(s, a): t for s, a, t in sqlite3.connect(f"{src}/tahlili.ayt").execute("select aya, juz, text from tahlili")}
rk = {(int(s), int(a)): t for s, a, t in sqlite3.connect(f"{src}/ringkas_kemenag.ayt").execute("select sura, aya, text from ringkas_kemenag")}
assert len(th) == len(rk) == 6236
n = 0
for s in range(1, 115):
    m = meta["surah"][s - 1][3]
    json.dump([[ubah(rk[(s, a)], False), ubah(th[(s, a)], True)] for a in range(1, m + 1)],
              open(f"{out}/{s}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    n += m
print("ok", n)
