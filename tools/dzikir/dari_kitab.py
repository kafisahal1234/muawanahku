# Menyusun aset_dzikir/kitab.json: lafaz doa & dzikir yang DIKUTIP APA ADANYA dari kitab di aplikasi
# (Riyadhus Shalihin, Bulughul Maram). Teks Arab = potongan persis di dalam « » pada hadits; tidak diubah.
# Latin & arti diambil dari terjemah hadits yang sama. Judul singkat ditulis di bawah.
# Jalankan dari akar repo: python3 tools/dzikir/dari_kitab.py
import json, re, sys
sys.path.insert(0, "tools/dzikir")
import tambahan

def baca(f, n):
    t = open(f"src/kitab_{f}.js", encoding="utf-8").read()
    return json.loads(t[t.index("= ", t.index("export const " + n)) + 2:].rstrip().rstrip(";"))

def cari(k, no):
    for f in k["fasal"]:
        for h in f.get("hadits", []):
            if h["no"] == no:
                return f, h
    raise SystemExit(f"hadits {no} tidak ada")

# (nomor hadits, riwayat ke-, urutan lafaz « » di riwayat itu, judul)
GRUP = [
 ("pagi-petang", "Pagi & petang", "sun", [("r",1453,0,0,"Doa memasuki pagi"), ("r",1453,1,0,"Doa memasuki petang"), ("r",1455,0,0,"Dzikir petang: kerajaan milik Allah"), ("b",1557,0,0,"Mohon keselamatan agama, dunia, dan keluarga")]),
 ("tidur", "Tidur & bangun", "moon", [("r",813,0,0,"Menyerahkan diri sebelum tidur"), ("r",816,0,0,"Doa hendak tidur"), ("r",816,1,0,"Doa bangun tidur"), ("r",1463,0,0,"Syukur sebelum tidur"), ("r",1464,0,0,"Mohon dilindungi dari azab")]),
 ("sholat", "Dalam & sesudah sholat", "masjid", [("r",1415,0,0,"Setelah salam"), ("r",1416,0,0,"Dzikir sesudah sholat"), ("r",1417,0,0,"Tahlil sesudah tiap sholat"), ("r",1421,0,0,"Berlindung di akhir sholat"), ("r",1424,0,0,"Mohon ampun sebelum salam"), ("r",1425,0,0,"Bacaan rukuk dan sujud"), ("r",1429,0,0,"Doa dalam sujud: ampuni semua dosa"), ("r",1430,0,0,"Tasbih dalam sujud"), ("r",1430,1,0,"Berlindung dengan ridha Allah")]),
 ("dzikir", "Dzikir berpahala besar", "star", [("r",1433,1,0,"Empat kalimat penuh timbangan"), ("r",1442,0,0,"Tasbih sebanyak ciptaan"), ("r",1443,0,0,"Harta simpanan surga")]),
 ("ampun", "Istighfar", "heart", [("r",1872,0,0,"Memohon diterima taubat"), ("r",1877,0,0,"Tasbih dan istighfar")]),
 ("hati", "Saat susah & takut", "shield", [("r",1502,0,0,"Doa ketika kesusahan"), ("r",981,0,0,"Doa saat takut kepada suatu kaum"), ("b",1559,0,0,"Berlindung dari utang dan musuh"), ("r",1489,0,0,"Mohon hati diteguhkan")]),
 ("safar", "Bepergian", "compass", [("r",972,0,0,"Doa naik kendaraan"), ("r",977,0,0,"Doa dalam perjalanan pulang"), ("r",714,0,0,"Melepas orang yang bepergian"), ("r",715,0,0,"Melepas rombongan"), ("r",978,0,0,"Mendoakan musafir")]),
 ("harian", "Makan, pakaian & alam", "home", [("r",733,0,0,"Hamdalah setelah makan"), ("r",812,0,0,"Memakai pakaian baru"), ("r",1228,0,0,"Melihat hilal"), ("r",1729,0,0,"Ketika angin bertiup")]),
 ("sakit", "Sakit", "plus", [("r",901,0,0,"Mengobati sakit atau luka"), ("r",902,0,0,"Mohon kesembuhan"), ("r",903,0,0,"Ruqyah untuk orang sakit"), ("r",907,0,0,"Menjenguk orang sakit"), ("r",911,0,0,"Mohon ampun menjelang ajal"), ("r",912,0,0,"Mohon pertolongan saat sakaratul maut")]),
 ("kubur", "Wafat & ziarah kubur", "leaf", [("r",919,0,0,"Mendoakan yang baru wafat"), ("r",581,0,0,"Salam kepada ahli kubur"), ("r",582,0,0,"Doa ziarah kubur"), ("r",583,0,0,"Salam ketika melewati kubur")]),
 ("nabi", "Doa-doa Nabi ﷺ", "book", [("r",1467,0,0,"Kebaikan dunia dan akhirat"), ("r",1468,0,0,"Petunjuk, takwa, dan kecukupan"), ("r",1469,0,0,"Ampunan, rahmat, dan rezeki"), ("r",1470,0,0,"Hati dipalingkan ke ketaatan"), ("r",1472,0,0,"Perbaiki agama, dunia, akhirat"), ("r",1473,1,0,"Petunjuk dan ketepatan"), ("r",1474,0,0,"Dari lemah dan malas"), ("r",1476,0,0,"Ampuni salah dan kebodohanku"), ("r",1477,0,0,"Dari keburukan amalku"), ("r",1478,0,0,"Dari hilangnya nikmat"), ("r",1479,0,0,"Mohon ketakwaan jiwa"), ("r",1480,0,0,"Aku berserah kepada-Mu"), ("r",1481,0,0,"Dari fitnah kaya dan miskin"), ("r",1482,0,0,"Dari akhlak yang buruk"), ("r",1484,0,0,"Dari penyakit berat"), ("r",1485,0,0,"Dari lapar dan khianat"), ("r",1486,0,0,"Cukupkan dengan yang halal"), ("r",1487,0,0,"Ilhamkan petunjuk"), ("r",1493,0,0,"Rahmat, ampunan, dan keselamatan"), ("b",1565,0,0,"Mohon ilmu yang bermanfaat"), ("b",1567,0,0,"Mohon segala kebaikan")]),
]
LATIN = re.compile(r"^(All[aā]h|Rabb|Sub-?han|La |Laa |Alhamdu|A'udzu|Bism|Astagh|Amsa|Ashba|Ayib|Ya muqallib|As-?sala|Assala|Astaudi|Astawdi|Lillah)", re.I)
# lafaz doa dikenali dari kata pembukanya; kalimat pengantar di « » yang sama riwayatnya dilewati
BUKA = ("اللهم", "رب ", "ربنا", "سبحان", "لا اله", "اعوذ", "بسم", "استغفر", "الحمد", "يا مقلب", "اصبحنا", "امسينا", "باسمك", "استودع", "لا باس", "السلام عليكم", "لا حول")
def polos(t): return re.sub(r"[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]", "", t).replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").strip()

def pecah(q):
    q = q.strip()
    if not LATIN.match(q): return "", q
    a = q.find("(")
    if a < 0: return q.rstrip("."), ""
    d = 0
    for i in range(a, len(q)):
        d += {"(": 1, ")": -1}.get(q[i], 0)
        if d == 0:
            sisa = q[i + 1:].strip(" .")
            return q[:a].strip(), (q[a + 1:i].strip() + (" " + sisa + "." if sisa else ""))
    return q, ""

def main():
    K = {"r": baca("riyadh", "RIYADH"), "b": baca("bulugh", "BULUGH")}
    NAMA = {"r": "Riyadhus Shalihin", "b": "Bulughul Maram"}
    def hadits(kit, no, ri, iq, judul):
        f, h = cari(K[kit], no)
        p = h["isi"][ri] if "isi" in h else h
        ar = re.findall(r"«([^«»]+)»", p["ar"]); tr = re.findall(r"«([^«»]+)»", p["tr"])
        iq = next((n for n, x in enumerate(ar) if polos(x).startswith(BUKA)), iq)
        latin = arti = ""
        if len(tr) == len(ar): latin, arti = pecah(tr[iq])
        elif len(tr) == 1: latin, arti = pecah(tr[0])
        return ({"judul": judul, "arab": ar[iq].strip(), "latin": latin, "arti": arti, "ulang": 1,
                    "sumber": f"{NAMA[kit]} no. {no}", "kitab": {"id": "riyadh" if kit == "r" else "bulugh", "fasal": f["n"], "bab": f["j"]},
                    "lengkap": {"ar": p["ar"], "tr": p["tr"]}})
    sub = []
    for gid, gj, ikon, daftar in GRUP:
        isi = [hadits(*x) for x in daftar]
        sub.append({"id": gid, "judul": gj, "ikon": ikon, "ket": "Dikutip dari kitab di Maktabah", "isi": isi})
    tambah, wirid, kalam = tambahan.susun(hadits)
    out = {"id": "kitab", "judul": "Doa dari Kitab", "sub": sub, "tambah": tambah, "wirid": wirid, "kalam": kalam,
           "rujuk": "Lafaz Arab dikutip apa adanya dari kitab-kitab di aplikasi ini; nama kitabnya tertulis di tiap bacaan. Harakat, latin, terjemah, dan judul disusun dengan bantuan AI, bisa keliru."}
    json.dump(out, open("aset_dzikir/kitab.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(sum(len(s["isi"]) for s in sub), "doa;", len(sub), "kelompok")
    for s in sub:
        for i in s["isi"]: print(s["id"], "|", i["judul"], "|", i["arab"][:50], "| L:", i["latin"][:30], "| A:", i["arti"][:60])
main()
