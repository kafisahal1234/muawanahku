# Menyusun aset_dzikir/dzikir.json untuk menu Dzikir (v5.39).
# Isi doa & dzikir: tools/dzikir/doa.py (disusun sendiri, sumber hadits per bacaan); Asmaul Husna: tools/dzikir/asmaul_husna.py.
# Ayat Al-Qur'an: teks & terjemah Kemenag dari aset_quran/ (sama dengan menu Al-Qur'an), tanpa latin.
# Pakai: python3 tools/dzikir/siapkan.py
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import doa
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
out = {"versi": 2, "koleksi": [
    {"id": "matsurat", "judul": "Al-Ma'tsurat", "ket": "Dzikir pagi & petang susunan Imam Hasan Al-Banna", "ikon": "sun", "sub": [
        {"id": "sugro-pagi", "judul": "Sugro · Pagi", "ket": "Ringkas · setelah Subuh", "isi": M("pagi", False)},
        {"id": "sugro-petang", "judul": "Sugro · Petang", "ket": "Ringkas · setelah Ashar", "isi": M("petang", False)},
        {"id": "kubro-pagi", "judul": "Kubro · Pagi", "ket": "Lengkap · setelah Subuh", "isi": M("pagi", True)},
        {"id": "kubro-petang", "judul": "Kubro · Petang", "ket": "Lengkap · setelah Ashar", "isi": M("petang", True)}]},
    {"id": "setelah-sholat", "judul": "Wirid Setelah Sholat", "ket": "Dzikir & doa setelah sholat fardhu", "ikon": "clock", "isi": isi(doa.WIRID)},
    {"id": "harian", "judul": "Doa Harian", "ket": "Tidur, makan, kamar mandi, masjid, wudhu, safar", "ikon": "hands", "isi": isi(doa.HARIAN)},
    {"id": "santri", "judul": "Doa Santri", "ket": "Belajar, membaca Al-Qur'an, orang tua, guru", "ikon": "book", "isi": isi(doa.SANTRI)},
    {"id": "asmaul-husna", "judul": "Asmaul Husna", "ket": "99 nama Allah yang indah", "ikon": "sparkle", "isi": [{"judul": f"{i+1}. {l}", "arab": a, "latin": l, "arti": t, "ulang": 1} for i, (a, l, t) in enumerate(AH)]},
    {"id": "sholawat", "judul": "Sholawat", "ket": "Sholawat kepada Nabi ﷺ", "ikon": "heart", "isi": isi(doa.SHOLAWAT)},
]}
os.makedirs("aset_dzikir", exist_ok=True)
json.dump(out, open("aset_dzikir/dzikir.json", "w"), ensure_ascii=False, separators=(",", ":"))
n = lambda k: sum(len(s["isi"]) for s in k["sub"]) if "sub" in k else len(k["isi"])
print("ok", " ".join(f'{k["id"]}:{n(k)}' for k in out["koleksi"]), os.path.getsize("aset_dzikir/dzikir.json") // 1024, "KB")
