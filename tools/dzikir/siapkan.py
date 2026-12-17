# Menyusun aset_dzikir/dzikir.json untuk menu Dzikir (v5.39).
# Isi doa & dzikir: tools/dzikir/doa.py (disusun sendiri, sumber hadits per bacaan); Asmaul Husna: tools/dzikir/asmaul_husna.py.
# Ayat Al-Qur'an: teks & terjemah Kemenag dari aset_quran/ (sama dengan menu Al-Qur'an), tanpa latin.
# Pakai: python3 tools/dzikir/siapkan.py
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import doa, kumpulan, hadits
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
out = {"versi": 2, "koleksi": [
    {"id": "matsurat", "judul": "Al-Ma'tsurat", "ket": "Dzikir pagi & petang susunan Imam Hasan Al-Banna", "ikon": "sun", "sub": [
        {"id": "sugro-pagi", "judul": "Sugro · Pagi", "ket": "Ringkas · setelah Subuh", "isi": M("pagi", False)},
        {"id": "sugro-petang", "judul": "Sugro · Petang", "ket": "Ringkas · setelah Ashar", "isi": M("petang", False)},
        {"id": "kubro-pagi", "judul": "Kubro · Pagi", "ket": "Lengkap · setelah Subuh", "isi": M("pagi", True)},
        {"id": "kubro-petang", "judul": "Kubro · Petang", "ket": "Lengkap · setelah Ashar", "isi": M("petang", True)}]},
    {"id": "setelah-sholat", "judul": "Wirid Setelah Sholat", "ket": "Dzikir & doa setelah sholat fardhu", "ikon": "clock", "isi": isi(doa.WIRID)},
    {"id": "doa", "judul": "Kumpulan Doa", "ket": "18 kategori: doa mustajab, keseharian, rezeki, ilmu, perjalanan, sholat, dan lainnya", "ikon": "hands",
     "rujuk": "Lafaz dari hadits & Al-Qur'an (sumber di tiap bacaan). Latin, arti, dan keterangan keutamaan disusun Tim MuawanahQu. Ayat & terjemah: Al-Qur'an Kemenag. Nomor hadits mengikuti penomoran yang umum dipakai.",
     "sub": [{"id": k, "judul": j, "ket": ket, "isi": isi(lst)} for k, j, ket, lst in kumpulan.KATEGORI]},
    {"id": "santri", "judul": "Doa Santri", "ket": "Belajar, membaca Al-Qur'an, orang tua, guru", "ikon": "book", "isi": isi(doa.SANTRI)},
    {"id": "arbain", "judul": "Hadits Arba'in Nawawi", "ket": "42 hadits pilihan Imam An-Nawawi", "ikon": "kitab",
     "rujuk": "Matan Al-Arba'in An-Nawawiyah karya Imam An-Nawawi. Teks Arab dari data CC BY 4.0 (@kazishariar/nawawi-40-hadith-data), diperiksa ulang. Terjemah: Tim MuawanahQu.",
     "sub": [{"id": f"h{a}", "judul": f"Hadits {a}–{b}", "ket": " · ".join(hadits.H[i][0] for i in range(a - 1, min(a + 2, b))) + " …",
              "isi": [{"no": i + 1, "judul": hadits.H[i][0], "arab": AR[i], "arti": hadits.H[i][1], "sumber": hadits.H[i][2], "ulang": 1, "hadits": 1} for i in range(a - 1, b)]}
             for a, b in [(1, 10), (11, 20), (21, 30), (31, 42)]]},
    {"id": "asmaul-husna", "judul": "Asmaul Husna", "ket": "99 nama Allah yang indah", "ikon": "sparkle", "isi": [{"judul": f"{i+1}. {l}", "arab": a, "latin": l, "arti": t, "ulang": 1} for i, (a, l, t) in enumerate(AH)]},
    {"id": "sholawat", "judul": "Sholawat", "ket": "Sholawat kepada Nabi ﷺ", "ikon": "heart", "isi": isi(doa.SHOLAWAT)},
]}
os.makedirs("aset_dzikir", exist_ok=True)
json.dump(out, open("aset_dzikir/dzikir.json", "w"), ensure_ascii=False, separators=(",", ":"))
n = lambda k: sum(len(s["isi"]) for s in k["sub"]) if "sub" in k else len(k["isi"])
print("ok", " ".join(f'{k["id"]}:{n(k)}' for k in out["koleksi"]), os.path.getsize("aset_dzikir/dzikir.json") // 1024, "KB")
