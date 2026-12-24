# Menyusun aset_dzikir/dzikir.json untuk menu Dzikir (v5.39).
# Isi doa & dzikir: tools/dzikir/doa.py (disusun sendiri, sumber hadits per bacaan); Asmaul Husna: tools/dzikir/asmaul_husna.py.
# Ayat Al-Qur'an: teks & terjemah Kemenag dari aset_quran/ (sama dengan menu Al-Qur'an), tanpa latin.
# Pakai: python3 tools/dzikir/siapkan.py
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import doa, kumpulan, hadits, rujukan
from asmaul_husna import L as AH
Q = json.load(open("aset_quran/arab.json"))["a"]
T = json.load(open("aset_quran/terjemah.json")); T = T["a"] if isinstance(T, dict) else T
bersih = lambda t: re.sub(r"<[^>]+>", "", str(t or "")).strip()
def isi(lst):
    out = []
    for x in lst:
        x = {k: v for k, v in x.items() if v not in ("", None)}
        if "q" in x:
            s, ay = x.pop("q"); x["quran"] = s
            x["ayat"] = [{"no": a, "arab": Q[s - 1][a - 1], "arti": bersih(T[s - 1][a - 1])} for a in ay]
        out.append(x)
    return out
M = lambda w, k: isi(doa.matsurat(w, k))
AR = json.load(open(os.path.join(os.path.dirname(__file__), "arbain_ar.json")))
assert len(AR) == 42
# v9.99 muqaddimah, penutup, dan keterangan An-Nawawi (tools/dzikir/arbain_lengkap.py)
import arbain_lengkap
def _ayat(t, l):
    return re.sub(r"\{(\d+):(\d+)-(\d+)\}", lambda m: (lambda q: f"﴿{q}﴾" if l == "ar" else f"\"{q}\"")(" ".join((Q if l == "ar" else [[bersih(x) for x in y] for y in T])[int(m[1]) - 1][int(m[2]) - 1:int(m[3])])), t)
_blok = lambda l: [{"arab": _ayat(a, "ar"), "arti": _ayat(t, "id")} for a, t in l]
LANJUT = {}
for no, l in arbain_lengkap.LANJUT.items():
    if l[0][1] is None: AR[no - 1] += ". " + l[0][0]
    else: LANJUT[no] = _blok(l)
out = {"versi": 2, "koleksi": [
    {"id": "matsurat", "judul": "Al-Ma'tsurat", "ket": "Dzikir pagi & petang susunan Imam Hasan Al-Banna", "ikon": "sun", "sub": [
        {"id": "sugro-pagi", "judul": "Sugro · Pagi", "ket": "Ringkas · setelah Subuh", "isi": M("pagi", False)},
        {"id": "sugro-petang", "judul": "Sugro · Petang", "ket": "Ringkas · setelah Ashar", "isi": M("petang", False)},
        {"id": "kubro-pagi", "judul": "Kubro · Pagi", "ket": "Lengkap · setelah Subuh", "isi": M("pagi", True)},
        {"id": "kubro-petang", "judul": "Kubro · Petang", "ket": "Lengkap · setelah Ashar", "isi": M("petang", True)}]},
    {"id": "setelah-sholat", "judul": "Wirid Setelah Sholat", "ket": "Dzikir & doa setelah sholat fardhu", "ikon": "clock", "isi": isi(doa.WIRID)},
    {"id": "doa", "judul": "Kumpulan Doa", "ket": "18 kategori: doa mustajab, keseharian, rezeki, ilmu, perjalanan, sholat, dan lainnya", "ikon": "hands",
     "rujuk": "Lafaz dari hadits & Al-Qur'an (sumber di tiap bacaan). Latin dan arti disusun dengan bantuan AI, bisa keliru. Keterangan keutamaan, dalil, dan cara membaca diringkas dari dalil yang disebut serta artikel NU Online, Muhammadiyah, MUI, dan Kemenag yang tautannya dicantumkan. Ayat & terjemah: Al-Qur'an Kemenag.",
     "sub": [{"id": k, "judul": j, "ket": ket, "isi": isi(lst)} for k, j, ket, lst in kumpulan.KATEGORI]},
    {"id": "santri", "judul": "Doa Santri", "ket": "Belajar, membaca Al-Qur'an, orang tua, guru", "ikon": "book", "isi": isi(doa.SANTRI)},
    {"id": "arbain", "judul": "Hadits Arba'in Nawawi", "ket": "42 hadits pilihan Imam An-Nawawi", "ikon": "kitab",
     "muka": _blok(arbain_lengkap.MUKA), "tutup": _blok(arbain_lengkap.TUTUP),
     "rujuk": "Matan Al-Arba'in An-Nawawiyah karya Imam An-Nawawi. Teks Arab dari data CC BY 4.0 (@kazishariar/nawawi-40-hadith-data), diperiksa ulang. Terjemah disusun dengan bantuan AI, bisa keliru.",
     "sub": [{"id": f"h{a}", "judul": f"Hadits {a}–{b}", "ket": " · ".join(hadits.H[i][0] for i in range(a - 1, min(a + 2, b))) + " …",
              "isi": [{"no": i + 1, "judul": hadits.H[i][0], "arab": AR[i], "arti": hadits.H[i][1], "sumber": hadits.H[i][2], "ulang": 1, "hadits": 1, **({"lanjut": LANJUT[i + 1]} if i + 1 in LANJUT else {})} for i in range(a - 1, b)]}
             for a, b in [(1, 10), (11, 20), (21, 30), (31, 42)]]},
    {"id": "asmaul-husna", "judul": "Asmaul Husna", "ket": "99 nama Allah yang indah", "ikon": "sparkle", "isi": [{"judul": f"{i+1}. {l}", "arab": a, "latin": l, "arti": t, "ulang": 1} for i, (a, l, t) in enumerate(AH)]},
    {"id": "sholawat", "judul": "Sholawat", "ket": "Sholawat kepada Nabi ﷺ", "ikon": "heart", "isi": isi(doa.SHOLAWAT)},
]}
# v7.4 keterangan & tautan sumber untuk doa (tools/dzikir/rujukan.py)
RESMI = ("nu.or.id", "muhammadiyah.or.id", "suaramuhammadiyah.id", "mui.or.id", "kemenag.go.id")
def _lengkapi():
    doa_k = next(k for k in out["koleksi"] if k["id"] == "doa")
    semua = [x for sb in doa_k["sub"] for x in sb["isi"]]
    asal = {}
    for x in semua:
        if x.get("fadh") or x.get("baca"): asal.setdefault(x["judul"], x)
    for x in semua:
        j = x["judul"]; inf = rujukan.INFO.get(j, {}); ref = asal.get(rujukan.SAMA.get(j)) or asal.get(j) or {}
        f = x.get("fadh") or inf.get("f") or ref.get("fadh")
        if f: x["fadh"] = f
        if inf.get("c"): x["cara"] = inf["c"]
        tl = []
        for u in list(x.get("baca", [])) + list(inf.get("baca", [])) + list(rujukan.BACA.get(j, [])) + list(ref.get("baca", [])):
            if u not in tl: tl.append(u)
        for u in tl: assert any(("//" + d) in u or ("." + d) in u for d in RESMI), u
        if tl: x["baca"] = tl[:3]
    tanpa = [x["judul"] for x in semua if not x.get("baca")]
    print("doa:", len(semua), "bertautan:", len(semua) - len(tanpa), "keterangan:", sum(1 for x in semua if x.get("fadh") or x.get("cara")))
    print("tanpa tautan:", tanpa)
_lengkapi()
os.makedirs("aset_dzikir", exist_ok=True)
# v9.94 pemeriksaan sumber (dicocokkan dengan teks kitab hadits): hanya keterangan sumber yang dibetulkan, lafaz tidak diubah.
def koreksi(ko, it):
    j, src = it.get("judul", ""), it.get("sumber", "")
    if j == "Sholawat Ibrahimiyah" and src == "HR. Muslim":
        it["sumber"] = "Asal: HR. Al-Bukhari dan Muslim; kata “sayyidina” tambahan bacaan"
    elif j == "Doa sebelum tidur" and src == "HR. Al-Bukhari" and "وَبِاسْمِكَ" in it["arab"]:
        it["sumber"] = "HR. Muslim (urutan katanya sedikit berbeda); semakna dengan HR. Al-Bukhari"
    elif j == "Doa ketika turun hujan" and src == "HR. Al-Bukhari":
        it["sumber"] = "HR. Al-Bukhari (di sana tanpa kata “Allahumma”)"
    elif j in ("Niat umrah", "Niat haji") and src == "HR. Muslim":
        it["sumber"] = "Lafaz niat yang lazim; asalnya HR. Muslim"
    elif j == "Menyambut Rajab dan Sya'ban":
        it["ket"] = (it.get("ket", "") + " Imam An-Nawawi dalam Al-Adzkar menyebut sanad hadits ini lemah.").strip()
    if not it.get("sumber") and not it.get("quran") and j != "Ta'awudz":
        it["sumber"] = "Susunan Al-Ma'tsurat" if ko == "matsurat" else "Doa atau sholawat yang masyhur diamalkan"
for k in out["koleksi"]:
    if k["id"] not in ("asmaul-husna", "arbain"):
        for daftar in ([x["isi"] for x in k["sub"]] if k.get("sub") else [k["isi"]]):
            for it in daftar: koreksi(k["id"], it)
json.dump(out, open("aset_dzikir/dzikir.json", "w"), ensure_ascii=False, separators=(",", ":"))
n = lambda k: sum(len(s["isi"]) for s in k["sub"]) if "sub" in k else len(k["isi"])
print("ok", " ".join(f'{k["id"]}:{n(k)}' for k in out["koleksi"]), os.path.getsize("aset_dzikir/dzikir.json") // 1024, "KB")
