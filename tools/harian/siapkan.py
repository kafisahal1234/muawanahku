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
# v9.96 kartu Hari ini tab Doa: semua bacaan menu Dzikir & Doa (wirid, sholawat, doa santri, doa, doa dari kitab) yang bersumber
KT = json.load(open("aset_dzikir/kitab.json"))
src_js = open("src/dzikir.js").read()
blok = src_js[src_js.index("const DOBEL = {"):src_js.index("};\nfunction gabung")]
diganti = {z for l in re.findall(r": \[(.*?)\]", blok) for z in re.findall(r'"(.*?)"', l)}  # doa lama yang diganti versi kitab
bacaan, lihat2 = [], set()
def tambah(k, s, isi):
  for i, it in enumerate(isi):
    ar, arti = it.get("arab", ""), it.get("arti", "")
    sidik = re.sub(r"[^\u0621-\u064A]", "", ar)
    if not it.get("sumber") or not ar or not arti or len(ar) > 300 or len(arti) > 340 or sidik in lihat2: continue
    if k == "doa" and f"{s}/{it['judul']}" in diganti: continue
    lihat2.add(sidik); bacaan.append([k, s, i, it["judul"], ar, it.get("latin", ""), arti, it["sumber"]])
for g in KT["sub"]: tambah("kitab", g["id"], g["isi"])
for c in ("doa", "santri", "setelah-sholat", "sholawat", "matsurat"):
  for sb in ko[c].get("sub") or [{"id": "", "isi": ko[c].get("isi", [])}]: tambah(c, sb["id"], sb["isi"])
print("bacaan", len(bacaan))

# v9.96 tab Kalam: kalimat mutiara yang disalin apa adanya dari kitab di Maktabah (hanya nomor urut di depannya yang dibuang).
# Pilihan dibaca satu per satu; kunci = "halaman.blok" di kitab itu.
KALAM = {
  "hikam": ("Al-Hikam", "Ibnu 'Athaillah", "0.9 1.1 1.7 2.6 3.1 4.2 4.3 5.9 6.3 7.1 7.2 7.5 7.7 10.1 10.8 11.3 14.2 14.3 14.8 19.2 19.7 19.8 20.8 22.5 23.1 23.2 24.1"),
  "ayyuhal": ("Ayyuhal Walad", "Imam Al-Ghazali", "5.3 6.0 8.0 8.2 11.1 20.1 22.0 28.2 29.1"),
  "tibyan": ("At-Tibyan", "Imam An-Nawawi", "2.1"),
  "talim": ("Ta'limul Muta'allim", "Az-Zarnuji", "1.0 7.5 10.1 11.0 42.2 2.2 2.3 2.4 6.2 6.6 7.1 10.2 10.5 10.8 11.1 11.2 11.4 11.8 12.2 17.4 18.1 19.1 19.2 19.3 19.4 19.12 20.2 20.5 20.6 21.3 21.4 21.13 21.15 22.2 22.5 22.7 23.5 25.4 25.5 25.6 25.9 37.4 39.2 42.3 46.3 46.5 46.6"),
}
kalam = []
for k, (judul, pg, ids) in KALAM.items():
  t = open(f"src/kitab_{k}.js").read(); t = t[t.index("= {", t.index("export const")) + 2:].rstrip().rstrip(";")
  fasal = {f["n"]: f for f in json.JSONDecoder().raw_decode(t)[0]["fasal"]}
  for z in ids.split():
    n, i = map(int, z.split(".")); b = fasal[n]["isi"][i]
    ar = b.get("ar") or "  ".join(b["s"])
    ar = re.sub(r"^\([\u0660-\u0669\d]+\)\s*", "", ar); tr = re.sub(r"^\d+\.\s*", "", b["tr"])
    kalam.append([k, n, i, ar, tr, judul, pg])
# nasihat ulama lain (menu Dzikir & Doa tab Kalam) ikut bergiliran
for g in KT["kalam"]:
  for it in g["isi"]:
    kt = it["kitab"]
    if any(x[0] == kt["id"] and x[1] == kt["fasal"] and x[2] == kt["blok"] for x in kalam): continue
    kalam.append([kt["id"], kt["fasal"], kt["blok"], it["arab"], it["arti"], *it["sumber"].split(" · ")])
# hadits pendek riwayat Muslim/Bukhari dari Riyadhus Shalihin (kunci = "bab.nomor hadits")
t = open("src/kitab_riyadh.js").read(); t = t[t.index("= {", t.index("export const")) + 2:]
fasal = {f["n"]: f for f in json.JSONDecoder().raw_decode(t)[0]["fasal"]}
for z in "2.17 6.71 12.116 13.121 28.240 55.469 74.634 74.637 180.996 210.1149 241.1381 244.1428 254.1527 262.1547 264.1552".split():
  n, no = map(int, z.split(".")); f = fasal[n]; i = len(f.get("intro", []))
  for h in f["hadits"]:
    if h["no"] == no: break
    i += len(h["isi"])
  assert h["no"] == no and len(h["isi"]) == 1, z
  b = h["isi"][0]; ar = re.sub(r"^\([\u0660-\u0669\d]+\)\s*", "", b["ar"])
  kalam.append(["riyadh", n, i, ar, b["tr"], f"Riyadhus Shalihin no. {no}", "Imam An-Nawawi"])
print("kalam", len(kalam))

# surah pendek untuk "lanjutkan ayat": Al-Fatihah + An-Naba' s.d. An-Nas
pendek = {s: A[s-1] for s in [1] + list(range(78, 115))}
out = {"ayat": ayat, "doa": doa, "asma": asma, "pendek": pendek, "bacaan": bacaan, "kalam": kalam}
open("src/harian_data.js", "w").write("// dibuat otomatis oleh tools/harian/siapkan.py — jangan diubah tangan\nexport const HARIAN = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
import os; print("ukuran", os.path.getsize("src/harian_data.js"))
