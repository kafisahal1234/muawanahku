# Menyiapkan data Al-Qur'an untuk aplikasi (sekali jalan, hasil disimpan di aset_quran/).
# Sumber: paket npm "quran-kemenag" (teks rasm Usmani Indonesia + terjemah Kemenag + halaman Mushaf Standar Indonesia 604 hlm),
# jenis surah (Makkiyah/Madaniyah) dari paket "quran-json". Huruf: LPMQ Isep Misbah (Lajnah Pentashihan Mushaf Al-Qur'an).
import json, glob, sys
qk, qj, out = sys.argv[1], sys.argv[2], sys.argv[3]
V = []
for f in glob.glob(qk + "/data/verses/*.json"): V += json.load(open(f))
V.sort(key=lambda v: (v["surah_id"], v["verse_number"]))
S = json.load(open(qk + "/data/surah.json")); S.sort(key=lambda s: s["surah_id"])
jenis = {c["id"]: ("Makkiyah" if c["type"] == "meccan" else "Madaniyah") for c in json.load(open(qj + "/dist/quran_id.json"))}
arab, terj, hal = [[] for _ in S], [[] for _ in S], [[] for _ in S]
juz = {}
for v in V:
    i = v["surah_id"] - 1; arab[i].append(v["verse_arabic"].strip()); terj[i].append(v["verse_bahasa"].strip()); hal[i].append(v["page_number"])
    juz.setdefault(v["juz_id"], [v["surah_id"], v["verse_number"]])
# v8.14: terjemah yang di paket npm keliru, dibetulkan dari Terjemah Kemenag 2002 resmi LPMQ (Indonesia.ayt di "Qur'an Kemenag in MS Word")
KOREKSI = {(42, 13): "Dia (Allah) telah mensyariatkan kepadamu agama yang telah diwasiatkan-Nya kepada Nuh dan apa yang telah Kami wahyukan kepadamu (Muhammad) dan apa yang telah Kami wasiatkan kepada Ibrahim, Musa dan Isa yaitu tegakkanlah agama (keimanan dan ketakwaan) dan janganlah kamu berpecah belah di dalamnya. Sangat berat bagi orang-orang musyrik (untuk mengikuti) agama yang kamu serukan kepada mereka. Allah memilih orang yang Dia kehendaki kepada agama tauhid dan memberi petunjuk kepada (agama)-Nya bagi orang yang kembali (kepada-Nya).",
           (110, 3): "maka bertasbihlah dengan memuji Tuhanmu dan mohonlah ampunan kepada-Nya. Sungguh, Dia Maha Penerima tobat."}
for (ks, ka), t in KOREKSI.items(): terj[ks - 1][ka - 1] = t
surah = [[s["surah_name"], s["surah_name_arabic"].strip(), s["surah_name_bahasa"], s["surah_verse_count"], jenis[s["surah_id"]]] for s in S]
assert all(len(arab[i]) == surah[i][3] for i in range(114))
json.dump({"surah": surah, "juz": [juz[j] for j in range(1, 31)]}, open(out + "/meta.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump({"a": arab, "h": hal}, open(out + "/arab.json", "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(terj, open(out + "/terjemah.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("ok", len(V))
