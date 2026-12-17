# v7.8 Kartu "Hari ini" & Kuis Islami pekanan — bahan disusun dari data yang SUDAH ada di aplikasi (tidak mengarang):
#  - ayat: teks & terjemah Mushaf Standar Indonesia Kemenag (aset_quran) untuk daftar rujukan ayat pilihan di bawah
#  - doa: Kumpulan Doa (aset_dzikir/dzikir.json) yang bersumber (sumber hadits/Al-Qur'an)
#  - Asmaul Husna: daftar 99 nama di aset_dzikir (riwayat HR. At-Tirmidzi)
#  - surah pendek (Juz 30 + Al-Fatihah): teks Kemenag untuk soal "lanjutkan ayat"
# Jalankan: python3 tools/harian/siapkan.py  → src/harian_data.js (dibundel jadi paket "harian", dimuat saat dibutuhkan)
import json, re
A = json.load(open("aset_quran/arab.json"))["a"]
T = json.load(open("aset_quran/terjemah.json"))
M = json.load(open("aset_quran/meta.json"))["surah"]
D = json.load(open("aset_dzikir/dzikir.json"))

# ayat pilihan (surah, ayat awal, ayat akhir) — nasihat, doa, dan penyemangat yang masyhur
AYAT = [(2,45,46),(2,152,152),(2,153,153),(2,155,156),(2,186,186),(2,201,201),(2,216,216),(2,286,286),(3,8,8),(3,31,31),(3,92,92),(3,104,104),(3,134,134),(3,139,139),(3,190,191),(3,200,200),
  (5,8,8),(6,162,163),(7,23,23),(7,55,56),(7,199,199),(8,46,46),(9,51,51),(9,105,105),(9,129,129),(10,62,62),(11,6,6),(11,88,88),(11,114,115),(13,28,28),(14,7,7),(14,40,41),(16,18,18),(16,90,90),
  (16,97,97),(16,125,125),(16,128,128),(17,9,9),(17,24,24),(17,80,80),(18,10,10),(18,30,30),(18,46,46),(20,25,28),(20,114,114),(20,132,132),(21,87,87),(21,107,107),(22,77,77),(23,1,2),(23,118,118),
  (25,63,63),(25,74,74),(28,24,24),(29,2,2),(29,69,69),(30,21,21),(31,17,17),(31,18,18),(31,19,19),(33,21,21),(33,41,42),(33,56,56),(39,9,9),(39,10,10),(39,53,53),(40,60,60),(41,34,34),(42,30,30),
  (47,7,7),(49,10,10),(49,13,13),(50,16,16),(51,56,56),(59,18,18),(61,2,3),(62,10,10),(63,9,9),(64,16,16),(65,7,7),(67,2,2),(76,8,9),(87,14,15),(89,27,30),(92,5,7),(93,4,5),(93,11,11),(94,5,6),(94,7,8),
  (95,4,4),(96,1,5),(97,3,3),(99,7,8),(103,1,3),(112,1,4),(113,1,5),(114,1,6),(2,138,138),(2,177,177),(3,26,26),(3,159,159),(3,173,173),(4,36,36),(17,23,23),(29,45,45),(57,4,4),(65,2,3)]
bersih = lambda x: re.sub(r"\s+", " ", x).strip()
ayat, buang = [], []
for s, a, b in AYAT:
  ar = " ".join(A[s-1][a-1:b]); tr = " ".join(T[s-1][a-1:b])
  tr = bersih(tr)
  if len(ar) > 330 or len(tr) > 380 or tr[-1] in ",;:": buang.append((s, a, b, len(ar), len(tr), tr[-1])); continue
  ayat.append([s, a, b, ar, tr])
print("ayat", len(ayat), "dibuang", buang)

ko = {c["id"]: c for c in D["koleksi"]}
SUB_DOA = ["mustajab", "keseharian", "rezeki", "tolak-bala", "kesehatan", "perjalanan", "ilmu", "waktu", "sedih", "diri", "rumah-tangga", "wudhu", "para-nabi", "baca-quran"]
doa, lihat = [], set()
for sb in ko["doa"]["sub"]:
  if sb["id"] not in SUB_DOA: continue
  for i, it in enumerate(sb["isi"]):
    ar = it.get("arab", ""); 
    if not it.get("sumber") or not ar or len(ar) > 300 or len(it.get("arti", "")) > 340 or ar in lihat: continue
    lihat.add(ar)
    doa.append([sb["id"], i, it["judul"], ar, it.get("latin", ""), it.get("arti", ""), it["sumber"]])
print("doa", len(doa))

asma = [[re.sub(r"^\d+\.\s*", "", x["latin"]), x["arab"], x["arti"]] for x in ko["asmaul-husna"]["isi"]]
print("asma", len(asma))
# surah pendek untuk "lanjutkan ayat": Al-Fatihah + An-Naba' s.d. An-Nas
pendek = {s: A[s-1] for s in [1] + list(range(78, 115))}
out = {"ayat": ayat, "doa": doa, "asma": asma, "pendek": pendek}
open("src/harian_data.js", "w").write("// dibuat otomatis oleh tools/harian/siapkan.py — jangan diubah tangan\nexport const HARIAN = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
import os; print("ukuran", os.path.getsize("src/harian_data.js"))
