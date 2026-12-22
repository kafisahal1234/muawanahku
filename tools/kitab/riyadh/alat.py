# Alat bersama: menampilkan bab untuk diterjemahkan (tampil) dan menyusun hasilnya (susun).
#   python3 alat.py tampil <draf.json> <bab awal> <bab akhir>
#   python3 alat.py susun  <draf.json>          → membaca bab_*.txt, menulis jadi.json {id: [arab berharakat, terjemah]} + judul.json
# Bentuk bab_*.txt:
#   @7 Judul Indonesia          (baris "= …" berikutnya = harakat judul)
#   74.0 terjemah …             (h74, paragraf ke-0; b7.0 = pengantar bab 7, paragraf ke-0)
#   = kata1 kata2 …             (koreksi harakat: tiap kata dicocokkan berurutan dengan kata yang hurufnya sama)
#   + teks arab lengkap         (paragraf ditulis berharakat seluruhnya)
#   {2} di terjemah = terjemah Kemenag utuh; {2|awal..akhir} = potongannya. Singkatan %…: lihat SING.
import json, re, sys, os, glob, hashlib
RY = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(os.environ.get("KITAB_DIR") or RY); AKAR = os.path.join(RY, "../../..")   # KITAB_DIR = folder kitab lain (mis. tools/kitab/bulugh)
sys.path.insert(0, RY)
import harakat as H
S = json.load(open(os.path.join(D, "src.json"))); A = json.load(open(os.path.join(D, "ayat.json")))
T = json.load(open(os.path.join(AKAR, "aset_quran/terjemah.json"))); T = T if isinstance(T, list) else (T.get("a") or T["t"])
Q = json.load(open(os.path.join(AKAR, "aset_quran/arab.json")))["a"]
LATIN = re.findall(r'"([^"]+)"', re.search(r"LATIN = \[(.*?)\]", open(os.path.join(RY, "surah.txt")).read(), re.S).group(1))
ARSUR = [x.strip() for x in open(os.path.join(RY, "surah.txt")).read().split("ARAB\n")[1].split("\n") if x.strip()]
from ayat import sk, bersih, surah
OT = None
if os.path.exists(os.path.join(D, "otomatis.py")): sys.path.insert(0, D); import otomatis as OT     # %P (nama perawi) & %T (takhrij) disusun otomatis
def rentang(q):
    """(surah, ayat awal, ayat akhir, utuh?) dari teks mushaf potongan"""
    s, a, t = q[0], q[1], q[2]; f = "".join(sk(w) for w in t.split()); best = None
    for x in range(max(1, a - 3), min(len(Q[s-1]), a + 16) + 1):
        g = ""; batas = []
        for y in range(x, min(len(Q[s-1]), x + 16) + 1):
            g += "".join(sk(bersih(w)) for w in Q[s-1][y-1].split()); batas.append((y, len(g)))
        k = g.find(f)
        if 0 <= k < batas[0][1]:
            akhir = k + len(f)
            for y, b in batas:
                if akhir <= b: return s, x, y, k == 0 and akhir == b
    return s, a, a, False
def jendela(q, s, x1, x2):
    """potongan terjemah di sekitar letak kutipan (supaya tampilan ringkas)"""
    t = " ".join(T[s-1][y-1] for y in range(x1, x2 + 1)); g = "".join(sk(bersih(w)) for y in range(x1, x2 + 1) for w in Q[s-1][y-1].split()); f = "".join(sk(w) for w in q[2].split())
    k = max(0, g.find(f)); a, b = k / len(g), (k + len(f)) / len(g); i, j = int(max(0, a - .13) * len(t)), int(min(1, b + .13) * len(t))
    if len(t) < 260: return t
    return ("…" if i else "") + t[i:j] + ("…" if j < len(t) else "")
SING = {"%h": "radhiyallahu 'anhu", "%m": "radhiyallahu 'anhuma", "%a": "radhiyallahu 'anha", "%k": "radhiyallahu 'anhum", "%R": "Rasulullah ﷺ", "%N": "Nabi ﷺ", "%F": "Allah Ta'ala berfirman: ",
  "%MA": "Muttafaq 'alaih.", "%HB": "Diriwayatkan oleh Al-Bukhari.", "%HM": "Diriwayatkan oleh Muslim.", "%HT": "Diriwayatkan oleh At-Tirmidzi", "%HD": "Diriwayatkan oleh Abu Dawud", "%DT": "Diriwayatkan oleh Abu Dawud dan At-Tirmidzi",
  "%DN": "Diriwayatkan oleh Abu Dawud dan An-Nasa'i", "%cH": ", dan ia berkata: \"Hadits hasan.\"", "%cHS": ", dan ia berkata: \"Hadits hasan shahih.\"", "%cTH": ", dan At-Tirmidzi berkata: \"Hadits hasan.\"", "%cTHS": ", dan At-Tirmidzi berkata: \"Hadits hasan shahih.\"",
  "%SS": "dengan sanad shahih", "%SH": "dengan sanad hasan", "%AH": "Dari Abu Hurairah radhiyallahu 'anhu", "%IU": "Dari Ibnu 'Umar radhiyallahu 'anhuma", "%IA": "Dari Ibnu 'Abbas radhiyallahu 'anhuma", "%AS": "Dari Anas radhiyallahu 'anhu", "%AI": "Dari 'Aisyah radhiyallahu 'anha",
  "%IM": "Dari Ibnu Mas'ud radhiyallahu 'anhu", "%JB": "Dari Jabir radhiyallahu 'anhu", "%AK": "Dari Abu Sa'id Al-Khudri radhiyallahu 'anhu", "%AM": "Dari Abu Musa radhiyallahu 'anhu",
  "%q": ", ia berkata: Rasulullah ﷺ bersabda: ", "%s": ", ia berkata: Aku mendengar Rasulullah ﷺ bersabda: ", "%d": ", dari Nabi ﷺ, beliau bersabda: ", "%b": ", bahwa Rasulullah ﷺ bersabda: ", "%n": ", bahwa Nabi ﷺ bersabda: ", "%i": ", ia berkata: "}
def singkat(t): return re.sub(r"%[A-Za-z]+", lambda m: SING[m.group(0)], t).replace("bersabda:  ", "bersabda: ")
def pasti(w): return (w[3] >= .97 and w[2] >= 2) or (w[3] >= .85 and (w[2] >= 4 or (w[2] >= 3 and w[4])))
BAKU = [("متفق عليه", "مُتَّفَقٌ عَلَيْهِ"), ("رواه مسلم", "رَوَاهُ مُسْلِمٌ"), ("رواه البخاري ومسلم", "رَوَاهُ الْبُخَارِيُّ وَمُسْلِمٌ"), ("رواه البخاري", "رَوَاهُ الْبُخَارِيُّ"), ("رواه الترمذي", "رَوَاهُ التِّرْمِذِيُّ"), ("رواه أبو داود والترمذي وغيرهما", "رَوَاهُ أَبُوْ دَاوُدَ وَالتِّرْمِذِيُّ وَغَيْرُهُمَا"),
  ("رواه أبو داود والترمذي والنسائي", "رَوَاهُ أَبُوْ دَاوُدَ وَالتِّرْمِذِيُّ وَالنَّسَائِيُّ"), ("رواه أبو داود والترمذي", "رَوَاهُ أَبُوْ دَاوُدَ وَالتِّرْمِذِيُّ"), ("رواه أبو داود", "رَوَاهُ أَبُوْ دَاوُدَ"), ("رواه النسائي", "رَوَاهُ النَّسَائِيُّ"), ("رواه ابن ماجه", "رَوَاهُ ابْنُ مَاجَهْ"), ("رواه الدارقطني", "رَوَاهُ الدَّارَقُطْنِيُّ"), ("رواه الحاكم", "رَوَاهُ الْحَاكِمُ"), ("رواه البيهقي", "رَوَاهُ الْبَيْهَقِيُّ"),
  ("حديث حسن صحيح", "حَدِيْثٌ حَسَنٌ صَحِيْحٌ"), ("حديث حسن غريب", "حَدِيْثٌ حَسَنٌ غَرِيْبٌ"), ("حديث حسن", "حَدِيْثٌ حَسَنٌ"), ("حديث صحيح", "حَدِيْثٌ صَحِيْحٌ"), ("وقال الترمذي", "وَقَالَ التِّرْمِذِيُّ"), ("قال الترمذي", "قَالَ التِّرْمِذِيُّ"), ("بإسناد صحيح", "بِإِسْنَادٍ صَحِيْحٍ"), ("بأسانيد صحيحة", "بِأَسَانِيْدَ صَحِيْحَةٍ"), ("بإسناد حسن", "بِإِسْنَادٍ حَسَنٍ"),
  ("على شرط البخاري ومسلم", "عَلٰى شَرْطِ الْبُخَارِيِّ وَمُسْلِمٍ"), ("على شرط مسلم", "عَلٰى شَرْطِ مُسْلِمٍ"), ("على شرط البخاري", "عَلٰى شَرْطِ الْبُخَارِيِّ"), ("قال رسول الله", "قَالَ رَسُوْلُ اللهِ"), ("فقال رسول الله", "فَقَالَ رَسُوْلُ اللهِ"), ("سمعت رسول الله", "سَمِعْتُ رَسُوْلَ اللهِ"), ("أن رسول الله", "أَنَّ رَسُوْلَ اللهِ"), ("مع رسول الله", "مَعَ رَسُوْلِ اللهِ"), ("كان رسول الله", "كَانَ رَسُوْلُ اللهِ"), ("إلى رسول الله", "إِلٰى رَسُوْلِ اللهِ"), ("عن رسول الله", "عَنْ رَسُوْلِ اللهِ"), ("يا رسول الله", "يَا رَسُوْلَ اللهِ"), ("لي رسول الله", "لِيْ رَسُوْلُ اللهِ"), ("عهد رسول الله", "عَهْدِ رَسُوْلِ اللهِ"),
  ("أن النبي", "أَنَّ النَّبِيَّ"), ("عن النبي", "عَنِ النَّبِيِّ"), ("قال النبي", "قَالَ النَّبِيُّ"), ("كان النبي", "كَانَ النَّبِيُّ"), ("مع النبي", "مَعَ النَّبِيِّ"), ("إلى النبي", "إِلَى النَّبِيِّ"), ("أتى النبي", "أَتَى النَّبِيَّ"), ("سمعت النبي", "سَمِعْتُ النَّبِيَّ"), ("وفي رواية له", "وَفِيْ رِوَايَةٍ لَهُ"), ("وفي رواية لمسلم", "وَفِيْ رِوَايَةٍ لِمُسْلِمٍ"), ("وفي رواية للبخاري", "وَفِيْ رِوَايَةٍ لِلْبُخَارِيِّ"), ("وفي رواية", "وَفِيْ رِوَايَةٍ"), ("هذا لفظ البخاري", "هٰذَا لَفْظُ الْبُخَارِيِّ"),
  ("صلى الله عليه وسلم", "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ"), ("والله أعلم", "وَاللهُ أَعْلَمُ"), ("رضي الله عنهم", "رَضِيَ اللهُ عَنْهُمْ"), ("رضي الله عنها", "رَضِيَ اللهُ عَنْهَا"), ("رضي الله عنهما", "رَضِيَ اللهُ عَنْهُمَا"), ("رضي الله عنه", "رَضِيَ اللهُ عَنْهُ"), ("قال الله تعالى", "قَالَ اللهُ تَعَالٰى"), ("وقال تعالى", "وَقَالَ تَعَالٰى"), ("في الصحيحين", "فِي الصَّحِيْحَيْنِ"), ("والآيات في الباب كثيرة معلومة", "وَالْآيَاتُ فِي الْبَابِ كَثِيْرَةٌ مَعْلُوْمَةٌ"), ("وأما الأحاديث", "وَأَمَّا الْأَحَادِيْثُ"), ("وفي الباب", "وَفِي الْبَابِ")]
BAKU = sorted([(a.split(), b.split()) for a, b in BAKU], key=lambda x: -len(x[0]))
SATU = {"الحادي": "الْحَادِيْ", "العشرون": "الْعِشْرُوْنَ", "وعن": "وَعَنْ", "وعنه": "وَعَنْهُ", "وعنها": "وَعَنْهَا", "الأول": "الْأَوَّلُ", "فالأول": "فَالْأَوَّلُ", "الثاني": "الثَّانِيْ", "الثالث": "الثَّالِثُ", "الرابع": "الرَّابِعُ", "الخامس": "الْخَامِسُ", "السادس": "السَّادِسُ", "السابع": "السَّابِعُ", "الثامن": "الثَّامِنُ", "التاسع": "التَّاسِعُ", "العاشر": "الْعَاشِرُ", "باب": "بَابُ"}
JAR = set("عند مع إلى على عن من في خادم مولى وراء خلف بين يدي أصحاب أزواج عهد كتاب رخصة قبر وجه يد بيت لفظ سنة رأس مسجد منبر حديث بعد قبل حول نحو صاحب زوج بنت ابن حب قول فعل جيش سيف أمر دين حجر باب بنات ذكر أهل آل شعر ظهر صدر بطن كف قدم خاتم فراش مجلس لدى دون مثل غير حق".split())
NASAB_RASUL = set("أن إن كأن لأن رأيت سألت أتيت سمعت شهدت بايعت حفظت رمقت لقيت رأى سأل سألوا سمع استأذن استأذنت استفتت استفتى أتى أتت أتيا أتوا يا طيبت أطيب".split())
RAFA_RASUL = set("قال كان نهى نهاني نهانا أمر أمرني أمرنا سئل بعث بعثني بعثنا صلى أعتم خرج دخل قضى لعن علمنا قام خطب خطبنا جعل رخص أعطى دعا دعاني رد غزا قطع رجم رآني لما يسترني فرض حرم أمره أمرها نهاه احتجم تزوج اشترى باع طاف نحر أهل قبل بات ذكر فرق أقام عامل ضرب مكث أفرد توفي جاء كفن لقي".split())
def draf(id_, d, p=None):
    """draf harakat + frasa baku yang pasti benar → [[bare, arab, pasti]]"""
    ws = [[w[0], w[1], pasti(w)] for w in d]; b = [w[0] for w in d]
    for i in range(len(ws)):
        for a, v in BAKU:
            if b[i:i+len(a)] == a:
                for k, x in enumerate(v): 
                    if ws[i+k][2] != 2: ws[i+k][1:] = [x, 2]
                break
    if b and b[0] in SATU: ws[0][1:] = [SATU[b[0]], 2]
    if len(b) > 1 and b[1] == "عشر" and ws[0][2] == 2: ws[0][1] = re.sub("\u064F$", "\u064E", ws[0][1])   # الثَّالِثَ عَشَرَ: bilangan 11–19 mabni fathah
    if len(b) > 1 and b[1] in ("عشر", "والعشرون") and ws[0][2] == 2: ws[1][1:] = [{"عشر": "عَشَرَ", "والعشرون": "وَالْعِشْرُوْنَ"}[b[1]], 2]
    for i in range(1, len(ws)):          # Rasul/Nabi sesudah kata depan & idhafah = majrur
        if b[i] in ("رسول", "النبي", "نبي") and not ws[i][2] and re.sub("^[وف](?=...)", "", b[i-1]) in JAR: ws[i][1:] = [re.sub("[\u064E-\u0650]$", "\u0650", ws[i][1]), 2]
    for i in range(1, len(ws)):          # Rasul/Nabi: nashab sesudah inna/anna & "aku melihat …", rafa' sesudah fi'il orang ketiga
        if b[i] in ("رسول", "النبي", "نبي") and ws[i][2] < 1:
            q = re.sub("^[وف](?=..)", "", b[i-1]); v = "\u064E" if q in NASAB_RASUL else "\u064F" if q in RAFA_RASUL else ""
            if v: ws[i][1:] = [re.sub("[\u064E-\u0650]$", v, ws[i][1]), 2]
        if b[i] in ("و", "ب") and not ws[i][2]: ws[i][1:] = [{"و": "وَ", "ب": "بِ"}[b[i]], 2]
        if b[i] == "الحديث" and not ws[i][2] and OT: ws[i][1:] = ["الْحَدِيْثَ", 2]
    for i in range(1, len(ws)):          # i'rab "bin/ibni" mengikuti kata sebelumnya bila jelas
        if b[i] == "بن" and not ws[i][2]:
            m = re.search("[\u064B-\u0650]$", ws[i-1][1]); 
            if m: ws[i][1] = "بْن" + {"\u064B": "\u064E", "\u064C": "\u064F", "\u064D": "\u0650"}.get(m.group(0), m.group(0))
    if OT and p and id_[0] == "h":
        toks = pecah(p); A_, SG = OT.bagi(toks, id_.endswith(".0")); n = -1; idx = {}
        for t, (j, g) in enumerate(toks):
            if j == "k": n += 1; idx[t] = n
            elif j == "r": n += len(H.token(g))
        urut = sorted(idx.values())       # nomor kata (tanpa kata rujukan surah) → posisi di draf
        for q, h in enumerate(A_[1] if A_ else []): ws[urut[q]][1:] = [h, 2]
        for g in SG:
            for q, h in g[2].items(): ws[urut[q]][1:] = [h, 2]
    return ws
def pecah(p):
    """teks sumber → potongan: kata / ayat / rujukan surah / tanda baca"""
    out = []; pos = 0
    for m in re.finditer(r"\{[^{}]*\}|\[[^\]:\[]+:\s*[\d\s\-–،]+\]|" + H.KATA.pattern, p):
        if m.start() > pos: out.append(("t", p[pos:m.start()]))
        g = m.group(0); out.append(("a", g) if g[0] == "{" else ("r", g) if g[0] == "[" else ("k", g)); pos = m.end()
    if pos < len(p): out.append(("t", p[pos:]))
    return out
PUJI = re.sub("([\u064B-\u0650])\u0651", "\u0651\\1", "|".join(["صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ", "عَزَّ وَجَلَّ", "تَعَالٰى", "سُبْحَانَهُ وَتَعَالٰى", "عَلَيْهِ السَّلَامُ", "عَلَيْهِ السَّلَام", "عَلَيْهِمُ السَّلَامُ", "رَحِمَهُ اللهُ"]))
def rapi(x):
    x = re.sub("([\u064B-\u0650])\u0651", "\u0651\\1", x)
    x = re.sub(r"-\s*(" + PUJI + r"|رَضِيَ اللهُ عَنْ[^\s:،.؛]+)\s*(?:-|(?=[:،.؛]))", r"\1", x)
    x = re.sub(r"\s+([،.؛:؟!»)\]])", r"\1", x); x = re.sub(r"([«(\[])\s+", r"\1", x); x = re.sub(r"\s+", " ", x)
    x = re.sub(r"([»؟!،؛])(?=[" + H.LET + "])", r"\1 ", x); x = re.sub(r"\.(?=[" + H.LET + "])", ". ", x)
    return x.strip()
def nama_ref(g):
    m = re.match(r"\[([^:\]]+):\s*([^\]]+)\]", g); s = surah(m.group(1))
    return "[" + (ARSUR[s-1] if s else m.group(1).strip()) + ": " + re.sub(r"\s*[-–]\s*", "-", m.group(2)).strip() + "]"
def semua_id():
    for b in S:
        yield f"t{b['no']}.0", b["h"]
        for j, p in enumerate(b["intro"]["p"]): yield f"b{b['no']}.i{j}", p
        for h in b["hadits"]:
            for j, p in enumerate(h["p"]): yield f"h{h['no']}.{j}", p
def kata_r(id_, p, R):
    """kata yang masuk draf (di luar {…}); kata surah di [..] ikut terhitung"""
    return R[id_]
def tampil(R, a, b):
    P = dict(semua_id())
    for B in S:
        if not a <= B["no"] <= b: continue
        ids = [f"t{B['no']}.0"] + [f"b{B['no']}.i{j}" for j in range(len(B["intro"]["p"]))] + [f"h{h['no']}.{j}" for h in B["hadits"] for j in range(len(h["p"]))]
        for id_ in ids:
            p = P[id_]; ws = draf(id_, R[id_], p); n = 0; out = []; ay = 0; ragu = 0; tot = 0; toks = pecah(p); lewat = {}
            if OT and id_[0] == "h":
                A_, SG = OT.bagi(toks, id_.endswith(".0")); kt = [t for t, x in enumerate(toks) if x[0] == "k"]
                if A_: lewat.update({t: "%P" if t == kt[0] else "" for t in range(kt[0], kt[A_[0] - 1] + 1)})
                for g in SG: lewat.update({t: "%T" if t == g[0] else "" for t in range(g[0], g[1] + 1)})
            for t, (jn, g) in enumerate(toks):
                if t in lewat:
                    if jn == "k": n += 1
                    out.append(lewat[t]); continue
                if jn == "k":
                    w = ws[n]; n += 1; tot += 1; out.append(w[0] if w[2] else "‹" + w[1] + "›"); ragu += not w[2]
                elif jn == "r": n += len(H.token(g)); out.append("")
                elif jn == "a": ay += 1; out.append("{%d}" % ay)
                else: out.append(g)
            x = "".join(out)
            if tot and ragu / tot > .45: x = "＋ " + re.sub("[‹›" + H.HAR + "]", "", x)
            x = re.sub(r"\s+", " ", x)
            for k, v in [("- رضي الله عنهم -", "%k"), ("- رضي الله عنهم", "%k"), ("- رضي الله عنه -", "%h"), ("- رضي الله عنه", "%h"), ("رضي الله عنهما", "%m"), ("رضي الله عنها", "%a"), ("- صلى الله عليه وسلم -", "ﷺ"), ("- صلى الله عليه وسلم", "ﷺ"), ("متفق عليه", "%MA"), ("رواه البخاري.", "%HB"), ("رواه مسلم", "%HM")]: x = x.replace(k, v)
            print(("\n@" + str(B["no"]) if id_[0] == "t" else id_.replace(".i", ".").lstrip("h")), x)
            for i, m in enumerate(re.finditer(r"\{([^{}]*)\}", p), 1):
                q = A.get(m.group(1).strip())
                if not q: print("   {%d} ?? %s" % (i, m.group(1))); continue
                s, x1, x2, utuh = rentang(q)
                print("   {%d} %d:%d-%d %s" % (i, s, x1, x2, "utuh" if utuh else " ".join(m.group(1).split()[:3]) + " … " + " ".join(m.group(1).split()[-3:]) + " ⇒ " + jendela(q, s, x1, x2)))
def washal(t):
    """kata berakhir sukun sebelum hamzah washal diberi harakat penyambung (عَنْ ابْنِ → عَنِ ابْنِ); teks mushaf tidak tersentuh karena alifnya berharakat"""
    def g(m):
        x, y = m.group(1), m.group(2)
        if re.search("كِخ", x): return m.group(0)
        v = "َ" if re.search(r"(?:^|[«(])[وف]?َ?مِن$", x) and y.startswith("ال") else "ُ" if re.search(r"(?:هُم|كُم|تُم)$", x) else "ِ"
        return x + v + " " + y
    t = t.replace("عَمْرَوْ ", "عَمْرَو ").replace("عَمْرُوْ ", "عَمْرُو ").replace("«يَرْزَأُ» بِرَأَ", "«يَرْزَأُ» بِرَاءٍ").replace("وَأَصْلُ الرُّزِ:", "وَأَصْلُ الرُّزْءِ:").replace("الر\u0651\u064Fضْوَان", "الر\u0651\u0650ضْوَان")
    t = re.sub("ل\u0650(أَبَر\u0651?[\u064E]?\u0651?هُ)", "ل\u064E\\1", t)
    t = re.sub("([\u0621-\u0626\u0628\u062A-\u064A]\u0651?)[\u064F\u0650](?=ة)", "\\1\u064E", t)   # huruf sebelum ta' marbuthah selalu fathah
    return re.sub(r"(\S*)\u0652 (ا[\u0621-\u064A])", g, t)
def sidik(p, *x): return hashlib.sha1(json.dumps([p, *x], ensure_ascii=False).encode()).hexdigest()[:10]
PISAH = {"مَالَهْ": "مَا لَهُ", "مَالَمْ": "مَا لَمْ", "مَاهُمْ": "مَا هُمْ", "التَّنُّوْرِحَتّٰى": "التَّنُّوْرِ حَتّٰى"}   # dua kata yang tersambung di teks sumber
def susun(R):
    P = dict(semua_id()); jadi = {}; judul = {}; salah = 0; kunci = {}
    fj = os.path.join(D, "jadi.json"); lama = json.load(open(fj)) if os.path.exists(fj) else {"jadi": {}, "judul": {}}; kl = lama.get("kunci", {})
    baris = []
    for f in sorted(glob.glob(os.path.join(D, "bab_*.txt"))): baris += [(os.path.basename(f), l.rstrip("\n").replace('\\"', '"')) for l in open(f) if l.strip() and not l.startswith("#")]
    isi = []
    for f, l in baris:
        if l[0] == "!": isi[-1][4].append(l[1:].strip())   # ! frasa berharakat: ganti beberapa kata berurutan di tempatnya (juga kata yang "pasti")
        elif l[0] in "=+": isi[-1][2 if l[0] == "=" else 3].append(l[1:].strip())
        elif l[0] == "@": m = re.match(r"@(\d+)\s+(.*)", l); isi.append([f"t{m.group(1)}.0", m.group(2), [], [], []])
        else:
            m = re.match(r"(b?)(\d+)\.(\d+)\s*(.*)", l); assert m, (f, l[:80])
            isi.append([f"b{m.group(2)}.i{m.group(3)}" if m.group(1) else f"h{m.group(2)}.{m.group(3)}", m.group(4), [], [], []])
    for id_, tr, kor, penuh, paksa in isi:
        if id_ not in P: print("ID?", id_); salah += 1; continue
        if id_ in jadi: print("DOBEL", id_); salah += 1
        p = P[id_]; sd = sidik(p, tr, kor, penuh, *([paksa] if paksa else [])); kunci[id_] = sd
        # paragraf yang sudah jadi & tidak berubah dipakai apa adanya (hasilnya tidak ikut berubah bila draf harakat dibuat ulang)
        tua = lama["judul"].get(id_[1:-2]) if id_[0] == "t" else lama["jadi"].get(id_)
        if tua and (kl.get(id_) == sd or not kl):
            if id_[0] == "t": judul[id_[1:-2]] = tua
            else: jadi[id_] = tua
            continue
        ws = draf(id_, R[id_], p); k = 0; salah0 = salah
        if penuh:
            pt = H.token(re.sub(r"\{\d+\}", " ", re.sub(r"\[[^\]]*\]", " ", " ".join(penuh)))); br = [H.kunci(w) for w in pt]
            su = [H.kunci(g) for jn, g in pecah(p) if jn == "k"]
            if br != su:
                j = next((z for z in range(min(len(br), len(su))) if br[z] != su[z]), min(len(br), len(su)))
                print("BEDA", id_, "| sumber:", " ".join(su[max(0, j-2):j+4]), "| tulis:", " ".join(br[max(0, j-2):j+4])); salah += 1; continue
            it = iter(pt); n = 0
            for jn, g in pecah(p):
                if jn == "k": ws[n][1:] = [next(it), 2]; n += 1
                elif jn == "r": n += len(H.token(g))
        for w in H.token(" ".join(kor)):
            z = next((y for y in range(k, len(ws)) if not ws[y][2] and H.kunci(ws[y][0]) == H.kunci(w)), None)
            if z is None: z = next((y for y in range(k, len(ws)) if H.kunci(ws[y][0]) == H.kunci(w)), len(ws))
            if z >= len(ws): print("KOREKSI?", id_, w); salah += 1; continue
            ws[z][1:] = [w, 2]; k = z + 1
        for fr in paksa:
            fw = H.token(fr); fk = [H.kunci(w) for w in fw]
            cocok = [y for y in range(len(ws) - len(fw) + 1) if [H.kunci(w[0]) for w in ws[y:y + len(fw)]] == fk]
            # frasa yang muncul beberapa kali: tiap baris "!" membetulkan satu tempat yang masih berbeda
            z = next((y for y in cocok if any(ws[y + u][1] != w for u, w in enumerate(fw))), cocok[0] if cocok else None)
            if z is None: print("FRASA?", id_, fr); salah += 1; continue
            for u, w in enumerate(fw): ws[z + u][1:] = [w, 2]
        n = 0; ay = 0; out = []
        toks = pecah(p)
        for t, (jn, g) in enumerate(toks):
            if jn == "k":
                nx = next((toks[u] for u in range(t + 1, len(toks)) if toks[u][0] != "t"), None)
                antara = "".join(toks[u][1] for u in range(t + 1, min(t + 2, len(toks))) if toks[u][0] == "t")
                w = H.gaya(ws[n][1]).replace("الْاِ", "الِا"); n += 1
                if nx and nx[0] == "k" and not re.search(r"[.:؛]", antara): w = H.sambung(w, H.gaya(ws[n][1]))
                if not re.search("[\u064B-\u0652\u0670]", w) and w not in ("إلخ", "الم", "ك", "ف", "ر"): print("TANPA HARAKAT", id_, w); salah += 1
                out.append(PISAH.get(w, w))
            elif jn == "r": n += len(H.token(g)); out.append(nama_ref(g))
            elif jn == "a":
                ay += 1; q = A.get(g[1:-1].strip()); out.append("(" + q[2] + ")")
            else: out.append(g)
        ar = rapi("".join(out))
        kut = [m.group(1).strip() for m in re.finditer(r"\{([^{}]*)\}", p)]
        def isi_ayat(m):
            q = A[kut[int(m.group(1)) - 1]]; s, x1, x2, utuh = rentang(q); t = " ".join(T[s-1][y-1] for y in range(x1, x2 + 1))
            if m.group(2):
                aw, _, ak = m.group(2)[1:].partition(".."); i = t.lower().find(aw.lower()) if aw else 0; j = t.find(ak, max(i, 0)) if ak else len(t) - len(ak)
                if i < 0 or j < 0: print("POTONGAN?", id_, m.group(2)); return "?"
                t = t[i:j + len(ak)] if ak else t[i:]
                t = t.strip(" ,;"); t = t[0].upper() + t[1:]
            elif not utuh: print("AYAT SEBAGIAN tapi dipakai utuh", id_, m.group(0), s, x1, x2)
            t = t.strip().rstrip("."); b, u = t.count("“"), t.count("”"); t = '"' * (u > b) + re.sub("[“”]", '"', t) + '"' * (b > u); return f"«{t}» ({LATIN[s-1]}: {x1}{'-' + str(x2) if x2 > x1 else ''})"
        if OT and id_[0] == "h":
            A_, SG = OT.bagi(toks, id_.endswith(".0")); nT = len(re.findall("%T(?![A-Za-z])", tr))
            if "%P" in tr and not A_ or (nT or not re.search("iwayatkan|uttafaq|ilai|iwayat|ambahkan", tr)) and nT != len(SG): print("%P/%T TIDAK COCOK", id_, "takhrij", [g[3] for g in SG], "ditulis", nT); salah += 1
            if A_: tr = tr.replace("%P", A_[2])
            it2 = iter(SG); tr = re.sub(r"%T(?![A-Za-z])", lambda m: next(it2, [0, 0, 0, "?"])[3], tr)
        tr = re.sub(r"\{(\d+)(\|[^{}]*)?\}", isi_ayat, singkat(tr))
        if re.search(r"%[A-Za-z]", tr): print("SINGKATAN?", id_)
        if re.search("[\u0621-\u064A]", tr): print("HURUF ARAB di terjemah", id_)
        if salah > salah0: del kunci[id_]
        if id_[0] == "t": judul[id_[1:-2]] = [tr, ar]
        else: jadi[id_] = [ar, tr]
    jadi = {k: [washal(v[0]), v[1]] for k, v in jadi.items()}; judul = {k: [v[0], washal(v[1])] for k, v in judul.items()}
    json.dump({"judul": judul, "jadi": jadi, "kunci": kunci}, open(os.path.join(D, "jadi.json"), "w"), ensure_ascii=False, indent=0)
    # paragraf yang belum ditulis di bab yang sudah dikerjakan
    for b in S:
        if str(b["no"]) in judul:
            for id_ in [f"b{b['no']}.i{j}" for j in range(len(b["intro"]["p"]))] + [f"h{h['no']}.{j}" for h in b["hadits"] for j in range(len(h["p"]))]:
                if id_ not in jadi: print("BELUM", id_)
    print("bab", len(judul), "paragraf", len(jadi), "kata", sum(len(v[0].split()) for v in jadi.values()), "salah", salah)
if __name__ == "__main__":
    R = json.load(open(sys.argv[2]))
    if sys.argv[1] == "tampil": tampil(R, int(sys.argv[3]), int(sys.argv[4]))
    else: susun(R)
