"""Kalimat antarmuka aplikasi HP yang belum ada di kamus. Pakai: python3 uji/alat/kamus_kurang.py <kamus.json> (hasil uji/isi_kamus.mjs)."""
import collections, glob, json, re, subprocess, sys
LIT = r"""(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")"""
POS = re.compile(r"(?:\bText\(|\b(?:judul|ket|teks|label|sub|petunjuk|contoh|hintText|labelText|helperText|aksi|isi|nama|n|t)\s*:\s*|\b(?:BarisNilai|Keadaan|Catatan|Perhatian|Pil|TombolUtama|DeretPilih|_judul|_kepala|labelFiqih|pesan\(context,|tanya\(context,|lembar<\w+>\(context,|b\(Icons\.\w+,|menu\(|Menu\()\s*\(?)" + LIT)
LAIN = re.compile(r"(?<=[,(?:])\s*" + LIT + r"\s*(?=[,):?])")
def kalimat(s): return re.search(r"[A-Za-z]{3}", s) and not re.match(r"^[a-z0-9_./:-]+$", s) and "$" not in s
isi = collections.Counter(); di = {}
for f in sorted(glob.glob("lib/*.dart")):
    if re.search(r"data_web|bahasa|tajwid|kitab|quran_meta|gambar_|petualang|gi_|gi\.dart|permainan|film|kuis|unduh|poster_|praktik|kebun|tulis_huruf|evaluasi", f): continue
    for m in [*POS.finditer(open(f).read()), *LAIN.finditer(open(f).read())]:
        s = (m[1] if m[1] is not None else m[2]).replace("\\'", "'").replace('\\"', '"').replace("\\n", "\n")
        if kalimat(s): isi[s] += 1; di.setdefault(s, f)
json.dump(list(isi), open("/tmp/kalimat.json", "w"))
js = """const fs=require('fs'),K=JSON.parse(fs.readFileSync(process.argv[1])).k,l=JSON.parse(fs.readFileSync('/tmp/kalimat.json'));console.log(JSON.stringify(l.filter(x=>!K[x.trim()]&&!K[x.trim().replace(/[:.…]$/,'')])))"""
k = json.loads(subprocess.run(["node", "-e", js, sys.argv[1]], capture_output=True, text=True).stdout)
k = [x for x in k if len(x) <= 220]
print(len(isi), "kalimat,", len(k), "belum ada di kamus")
json.dump([[x, isi[x], di[x]] for x in k], open("/tmp/kurang.json", "w"), ensure_ascii=False)
