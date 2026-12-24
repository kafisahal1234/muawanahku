"""OCR OpenITI (0505Ghazali.MinhajCabidin.Kraken220414225509-ara1, cabang pre-clean) -> sumber_N.txt
   python3 tools/kitab/minhaj/ocr.py <berkas pre-clean> <N>   — potongan & pembetulan salah baca ada di betul_N.py"""
import re, sys, os, runpy
D = os.path.dirname(os.path.abspath(__file__))
t = open(sys.argv[1], encoding="utf8").read(); N = sys.argv[2]
B = runpy.run_path(f"{D}/betul_{N}.py")
FN = re.compile(r"^(?:# |~~)?\s*(?:[\(\[]\s*\d+\s*[\)\]]|\d\))\s*(أخرج|أخرح|اخرج|أحرج|خرج|رواه|روى|ذكره|أورده|انظر|أي|اي|في |كذا|هو |الحديث|يشير|تقدم|سبق|البيت|الأبيات|أورد|استزلالا|في جميع|العلق|تابعة|ويمكن الاستشهاد|لعل وجه|الشره|زيادة من|الضمير|اخرجه|اخرحه|احرجه|آخرجه|ملاحاة|تسبه|صفق|النزق|المعاليق|ما ألوته|ظاهرا :|تشقيق|أهدى|قال الإمام|حديث عرض|هيئة|وهو \(|هو تتمة|الأمور الثلاثة هي|في \(1\)|قوله : \(|افتاله|فافصهم|يمني|وتتسب|تمام البيت|البيتان|المعلق الضعيف|اخرج |الابيات|وهلؤلاء|احرجه)")
out = []
for p in re.split(r"\n\s*PageV\d+P\d+\s*\n", t):          # catatan kaki dibuang sampai akhir halaman
    L = p.split("\n")
    for i, l in enumerate(L):
        if FN.match(l.strip()): L = L[:i]; break
    out += [l for l in L if l.strip() and not l.startswith(("~~====", "# ====", "###", "#META")) and not re.fullmatch(r"(~~|# )?\s*(\(\d+\)\d*)+\s*|(~~|# )?\s*(\(?\d+\)?|بد)\s*", l)]
a = next(i for i, l in enumerate(out) if B["AWAL"] in l); b = next(i for i in range(a, len(out)) if B["AKHIR"] in out[i])
P = []
for l in out[a:b]:
    if l.startswith("# ") or not P: P.append(l.lstrip("# ").lstrip("~"))
    else: P[-1] += " " + l.lstrip("~")
x = "\n".join(P)
x = re.sub(r"\bms\d+\b|\(\d+\)", "", x)
for a_, b_ in [("هلذ", "هذ"), ("هلهنا", "ههنا"), ("للكن", "لكن"), ("اللهآ", "الله"), ("ألله", "الله"), ("هاذا", "هذا"), ("ذلكَ", "ذلك")]: x = x.replace(a_, b_)
x = re.sub(r"\[?[ا]?من (الطويل|الكامل|البسيط|السريع|الخفيف|المتقارب|الوافر|مجزوء الخفيف)[\]\)]", " ", x)
x = re.sub(r"[ \t]+", " ", x)
for awal, akhir, isi in B.get("SYAIR", []):
    i = x.find(awal); j = x.find(akhir, i) + len(akhir)
    if i < 0 or j < len(akhir): print("SYAIR TIDAK KENA:", awal); continue
    x = x[:i] + "\n" + " * ".join(isi) + "\n" + x[j:]
for awal, akhir, ganti in B.get("BUANG", []):           # catatan kaki yang menyelip di tengah halaman
    i = x.find(awal); j = x.find(akhir, i) + len(akhir)
    if i < 0 or j < len(akhir): print("BUANG TIDAK KENA:", awal); continue
    x = x[:i] + ganti + x[j:]
for lama, baru in B["BETUL"]:
    if lama not in x: print("TIDAK KENA:", lama)
    x = x.replace(lama, baru)
x = "\n\n".join(re.sub(r" +", " ", p).strip() for p in x.split("\n") if p.strip())
open(f"{D}/sumber_{N}.txt", "w", encoding="utf8").write(x + "\n")
print("kata", len(x.split()))
