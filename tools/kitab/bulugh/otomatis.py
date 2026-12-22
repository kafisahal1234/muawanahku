# Bagian Bulughul Maram yang bentuknya baku: nama perawi di awal hadits (%P) dan takhrij / penilaian sanad (%T, berurutan).
# Harakatnya ditentukan kaidah (rafa' setelah رواه, nashab setelah إلا, jar setelah huruf jar), terjemahnya disusun otomatis. Dipakai alat.py bila KITAB_DIR berisi berkas ini.
import re, os
D = os.path.dirname(os.path.abspath(__file__))
HRK = re.compile("[\u064B-\u0652\u0670]")
NM = {}
for l in open(os.path.join(D, "nama.txt")):
    if l.count("|") == 2: a, b, c = l.strip().split("|"); NM[tuple(a.split())] = (b.split(), c)
NMAX = max(map(len, NM))
# ---------- nama penulis kitab: (bare rafa', nashab, jar) → harakat, latin ----------
K = {}
def reg(bs, hs, lat):
    for c, (b, h) in enumerate(zip(bs, hs)): K.setdefault(tuple(b.split()), {})[c] = (h.split(), lat)
def al(b, stem, lat): reg([b] * 3, [stem + v for v in "\u064F\u064E\u0650"], lat)
def dip(b, stem, lat): reg([b] * 3, [stem + v for v in "\u064F\u064E\u064E"], lat)
def tri(b, stem, lat): reg([b, b + "ا", b], [stem + "\u064C", stem + "\u064Bا", stem + "\u064D"], lat)
def ibn(b, h, lat): reg(["ابن " + b] * 3, ["ابْن" + v + " " + h for v in "\u064F\u064E\u0650"], "Ibnu " + lat)
def abu(b, h, lat): reg(["أبو " + b, "أبا " + b, "أبي " + b], ["أَبُوْ " + h, "أَبَا " + h, "أَبِيْ " + h], "Abu " + lat)
def abd(b, h, lat): reg(["عبد " + b] * 3, ["عَبْد" + v + " " + h for v in "\u064F\u064E\u0650"], lat)
def bin3(b, stem, rest_b, rest_h, lat, d=False):
    reg([b + " بن " + rest_b] * 3, [stem + v + " بْن" + v2 + " " + rest_h for v, v2 in zip("\u064F\u064E" + ("\u064E" if d else "\u0650"), "\u064F\u064E\u0650")], lat)
for x in ["البخاري الْبُخَارِيّ Al-Bukhari", "الترمذي التِّرْمِذِيّ At-Tirmidzi", "النسائي النَّسَائِيّ An-Nasa'i", "الحاكم الْحَاكِم Al-Hakim", "الدارقطني الدَّارَقُطْنِيّ Ad-Daraquthni", "البيهقي الْبَيْهَقِيّ Al-Baihaqi", "الطبراني الطَّبَرَانِيّ Ath-Thabarani",
  "البزار الْبَزَّار Al-Bazzar", "الشافعي الشَّافِعِيّ Asy-Syafi'i", "الدارمي الدَّارِمِيّ Ad-Darimi", "العقيلي الْعُقَيْلِيّ Al-'Uqaili", "الذهلي الذُّهْلِيّ Adz-Dzuhli", "الخطيب الْخَطِيْب Al-Khathib", "الضياء الضِّيَاء Adh-Dhiya'", "البغوي الْبَغَوِيّ Al-Baghawi",
  "الإسماعيلي الْإِسْمَاعِيْلِيّ Al-Isma'ili", "النووي النَّوَوِيّ An-Nawawi", "الأثرم الْأَثْرَم Al-Atsram", "الطحاوي الطَّحَاوِيّ Ath-Thahawi", "الدولابي الدُّوْلَابِيّ Ad-Daulabi", "الأربعة الْأَرْبَعَة Al-Arba'ah", "الخمسة الْخَمْسَة Al-Khamsah", "السبعة السَّبْعَة As-Sab'ah", "الستة السِّتَّة As-Sittah", "الثلاثة الثَّلَاثَة Ats-Tsalatsah", "الجماعة الْجَمَاعَة Al-Jama'ah"]:
    b, s, l = x.split(" ", 2); al(b, s, l)
reg(["الشيخان", "الشيخين", "الشيخين"], ["الشَّيْخَانِ", "الشَّيْخَيْنِ", "الشَّيْخَيْنِ"], "Asy-Syaikhan (Al-Bukhari dan Muslim)")
dip("أحمد", "أَحْمَد", "Ahmad"); dip("إسحاق", "إِسْحَاق", "Ishaq"); tri("مسلم", "مُسْلِم", "Muslim"); tri("مالك", "مَالِك", "Malik")
for x in ["ماجه|مَاجَهْ|Majah", "حبان|حِبَّانَ|Hibban", "خزيمة|خُزَيْمَةَ|Khuzaimah", "الجارود|الْجَارُوْدِ|Al-Jarud", "عدي|عَدِيٍّ|'Adi", "السكن|السَّكَنِ|As-Sakan", "القطان|الْقَطَّانِ|Al-Qaththan", "أبي شيبة|أَبِيْ شَيْبَةَ|Abi Syaibah", "المنذر|الْمُنْذِرِ|Al-Mundzir", "المديني|الْمَدِيْنِيِّ|Al-Madini",
  "عبد البر|عَبْدِ الْبَرِّ|'Abdil Barr", "مردويه|مَرْدُوْيَهْ|Marduyah", "منده|مَنْدَهْ|Mandah", "الصلاح|الصَّلَاحِ|Ash-Shalah", "سعد|سَعْدٍ|Sa'd", "دقيق العيد|دَقِيْقِ الْعِيْدِ|Daqiq Al-'Id", "أبي حاتم|أَبِيْ حَاتِمٍ|Abi Hatim", "أبي خيثمة|أَبِيْ خَيْثَمَةَ|Abi Khaitsamah", "السني|السُّنِّيِّ|As-Sunni", "الجوزي|الْجَوْزِيِّ|Al-Jauzi", "معين|مَعِيْنٍ|Ma'in", "كثير|كَثِيْرٍ|Katsir", "أبي الدنيا|أَبِي الدُّنْيَا|Abi Ad-Dunya", "أبي عاصم|أَبِيْ عَاصِمٍ|Abi 'Ashim"]:
    ibn(*x.split("|"))
for x in ["داود|دَاوُدَ|Dawud", "حاتم|حَاتِمٍ|Hatim", "عوانة|عَوَانَةَ|'Awanah", "يعلى|يَعْلٰى|Ya'la", "زرعة|زُرْعَةَ|Zur'ah", "نعيم|نُعَيْمٍ|Nu'aim", "الشيخ|الشَّيْخِ|Asy-Syaikh", "عبيد|عُبَيْدٍ|'Ubaid"]: abu(*x.split("|"))
abd("الرزاق", "الرَّزَّاقِ", "'Abdurrazzaq"); abd("الحق", "الْحَقِّ", "'Abdul Haq"); bin3("سعيد", "سَعِيْد", "منصور", "مَنْصُوْرٍ", "Sa'id bin Manshur"); bin3("عبد الله", "", "", "", "x") if 0 else None
KMAX = max(map(len, K))
KERJA = {"رواه": ("رَوَاهُ", "Diriwayatkan oleh"), "ورواه": ("وَرَوَاهُ", "Diriwayatkan (pula) oleh"), "أخرجه": ("أَخْرَجَهُ", "Diriwayatkan oleh"), "وأخرجه": ("وَأَخْرَجَهُ", "Diriwayatkan (pula) oleh"),
  "وصححه": ("وَصَحَّحَهُ", "dan dinilai shahih oleh"), "صححه": ("صَحَّحَهُ", "Dinilai shahih oleh"), "وحسنه": ("وَحَسَّنَهُ", "dan dinilai hasan oleh"), "وضعفه": ("وَضَعَّفَهُ", "dan dinilai lemah oleh"), "وأعله": ("وَأَعَلَّهُ", "dan dinilai ber-'illat (cacat) oleh"), "وقواه": ("وَقَوَّاهُ", "dan dikuatkan oleh"), "واستنكره": ("وَاسْتَنْكَرَهُ", "dan dinilai munkar oleh"), "واستغربه": ("وَاسْتَغْرَبَهُ", "dan dinilai gharib oleh"), "ورجحه": ("وَرَجَّحَهُ", "dan dikuatkan oleh")}
SENDIRI = {"وحسنه": ("وَحَسَّنَهُ", "menilainya hasan"), "وصححه": ("وَصَحَّحَهُ", "menilainya shahih"), "وضعفه": ("وَضَعَّفَهُ", "menilainya lemah"), "وقواه": ("وَقَوَّاهُ", "menguatkannya"), "واستغربه": ("وَاسْتَغْرَبَهُ", "menilainya gharib"), "وأعله": ("وَأَعَلَّهُ", "menilainya ber-'illat (cacat)"), "واستنكره": ("وَاسْتَنْكَرَهُ", "menilainya munkar")}
SIFAT = {"صحيح": ("صَحِيْحٌ", "صَحِيْحٍ", "shahih"), "حسن": ("حَسَنٌ", "حَسَنٍ", "hasan"), "ضعيف": ("ضَعِيْفٌ", "ضَعِيْفٍ", "lemah"), "قوي": ("قَوِيٌّ", "قَوِيٍّ", "kuat"), "لين": ("لَيِّنٌ", "لَيِّنٍ", "layyin (agak lemah)"), "واه": ("وَاهٍ", "وَاهٍ", "sangat lemah")}
TETAP = [  # frasa utuh
 ("متفق عليه", "مُتَّفَقٌ عَلَيْهِ", "Muttafaq 'alaih"), ("ورجاله ثقات", "وَرِجَالُهُ ثِقَاتٌ", "dan para perawinya terpercaya"), ("رجاله ثقات", "رِجَالُهُ ثِقَاتٌ", "Para perawinya terpercaya"), ("وهو معلول", "وَهُوَ مَعْلُوْلٌ", "dan hadits ini ma'lul (memiliki cacat tersembunyi)"), ("وله علة", "وَلَهُ عِلَّةٌ", "dan hadits ini memiliki 'illat (cacat)"), ("وله شاهد", "وَلَهُ شَاهِدٌ", "dan hadits ini memiliki syahid (penguat)"), ("وله شواهد", "وَلَهُ شَوَاهِدُ", "dan hadits ini memiliki beberapa syahid (penguat)"),
 ("وفي إسناده ضعف", "وَفِيْ إِسْنَادِهِ ضَعْفٌ", "dan pada sanadnya ada kelemahan"), ("وفي سنده ضعف", "وَفِيْ سَنَدِهِ ضَعْفٌ", "dan pada sanadnya ada kelemahan"), ("وفيه ضعف", "وَفِيْهِ ضَعْفٌ", "dan padanya ada kelemahan"), ("وفي إسناده مقال", "وَفِيْ إِسْنَادِهِ مَقَالٌ", "dan sanadnya diperbincangkan"), ("وفي سنده مقال", "وَفِيْ سَنَدِهِ مَقَالٌ", "dan sanadnya diperbincangkan"), ("وفي إسناده انقطاع", "وَفِيْ إِسْنَادِهِ انْقِطَاعٌ", "dan pada sanadnya ada keterputusan"), ("وفي سنده انقطاع", "وَفِيْ سَنَدِهِ انْقِطَاعٌ", "dan pada sanadnya ada keterputusan"), ("وفيه انقطاع", "وَفِيْهِ انْقِطَاعٌ", "dan padanya ada keterputusan"),
 ("وهو مرسل", "وَهُوَ مُرْسَلٌ", "dan hadits ini mursal"), ("وهو منقطع", "وَهُوَ مُنْقَطِعٌ", "dan hadits ini munqathi' (terputus sanadnya)"), ("وهو صحيح", "وَهُوَ صَحِيْحٌ", "dan hadits ini shahih"), ("وهو ضعيف", "وَهُوَ ضَعِيْفٌ", "dan hadits ini lemah"), ("وهو صحيح الإسناد", "وَهُوَ صَحِيْحُ الْإِسْنَادِ", "dan sanadnya shahih"), ("وأصله في الصحيحين", "وَأَصْلُهُ فِي الصَّحِيْحَيْنِ", "asalnya ada dalam Ash-Shahihain"), ("وأصله في الصحيح", "وَأَصْلُهُ فِي الصَّحِيْحِ", "asalnya ada dalam Ash-Shahih"), ("وأصله متفق عليه", "وَأَصْلُهُ مُتَّفَقٌ عَلَيْهِ", "asalnya muttafaq 'alaih"), ("واللفظ له", "وَاللَّفْظُ لَهُ", "dan lafaz ini miliknya"),
 ("وأعل بالإرسال", "وَأُعِلَّ بِالْإِرْسَالِ", "dan dinilai ber-'illat karena mursal"), ("وأعل بالوقف", "وَأُعِلَّ بِالْوَقْفِ", "dan dinilai ber-'illat karena mauquf"), ("ورجاله موثقون", "وَرِجَالُهُ مُوَثَّقُوْنَ", "dan para perawinya dinilai terpercaya"), ("ورجاله لا بأس بهم", "وَرِجَالُهُ لَا بَأْسَ بِهِمْ", "dan para perawinya tidak mengapa (dapat diterima)"), ("ورجاله رجال الصحيح", "وَرِجَالُهُ رِجَالُ الصَّحِيْحِ", "dan para perawinya adalah perawi kitab Ash-Shahih"), ("وإسناده على شرط مسلم", "وَإِسْنَادُهُ عَلٰى شَرْطِ مُسْلِمٍ", "dan sanadnya sesuai syarat Muslim"), ("وإسناده جيد", "وَإِسْنَادُهُ جَيِّدٌ", "dan sanadnya baik"), ("وهو حسن", "وَهُوَ حَسَنٌ", "dan hadits ini hasan"), ("وهو موقوف", "وَهُوَ مَوْقُوْفٌ", "dan hadits ini mauquf"), ("وصحح الأئمة وقفه", "وَصَحَّحَ الْأَئِمَّةُ وَقْفَهُ", "dan para imam menilai yang shahih adalah mauqufnya"),
 ("وفي رواية", "وَفِيْ رِوَايَةٍ", "Dalam satu riwayat"), ("وفي رواية له", "وَفِيْ رِوَايَةٍ لَهُ", "Dalam satu riwayatnya"), ("وفي لفظ", "وَفِيْ لَفْظٍ", "Dalam satu lafaz"), ("وفي لفظ له", "وَفِيْ لَفْظٍ لَهُ", "Dalam satu lafaznya"), ("وفي أخرى", "وَفِيْ أُخْرٰى", "Dalam riwayat lain"), ("وفي رواية أخرى", "وَفِيْ رِوَايَةٍ أُخْرٰى", "Dalam riwayat lain"), ("وفي رواية لهما", "وَفِيْ رِوَايَةٍ لَهُمَا", "Dalam satu riwayat keduanya"), ("ولهما", "وَلَهُمَا", "Dalam riwayat keduanya (Al-Bukhari dan Muslim)")]
TETAP = sorted([(a.split(), b.split(), c) for a, b, c in TETAP], key=lambda x: -len(x[0]))
def gab(l): return l[0] if len(l) == 1 else l[0] + " dan " + l[1] if len(l) == 2 else ", ".join(l[:-1]) + ", dan " + l[-1]
def satu(w, i, c, pre=""):
    """nama di posisi i dengan kasus c; pre = awalan yang menempel ('و' atau 'ل'/'ولل')"""
    for n in range(min(KMAX, len(w) - i), 0, -1):
        t = list(w[i:i + n]); a = t[0]
        if pre == "و":
            if not a.startswith("و"): return None
            t[0] = a[1:]
        elif pre == "ل":
            a = a[1:] if a.startswith("و") else a
            if a.startswith("لل"): t[0] = "ال" + a[2:]
            elif a.startswith("ل"): t[0] = a[1:]
            else: return None
        r = K.get(tuple(t), {}).get(c)
        if r:
            h, lat = list(r[0]), r[1]
            if pre == "و": h[0] = "وَ" + h[0]
            elif pre == "ل": h[0] = ("وَ" if w[i].startswith("و") else "") + ("لِ" + h[0][1:] if h[0].startswith("ال") else "لِ" + h[0])
            return i + n, h, lat
    return None
def daftar(w, i, c):
    r = satu(w, i, c); 
    if not r: return None
    j, h, l = r; L = [l]
    while j < len(w):
        r = satu(w, j, c, "و")
        if not r: break
        j, h2, l2 = r; h += h2; L.append(l2)
    lat = gab(L)
    if j < len(w) and w[j] in ("إلا", "غير", "سوى"):
        r = daftar(w, j + 1, 1 if w[j] == "إلا" else 2)
        if r: return r[0], h + [{"إلا": "إِلَّا", "غير": "غَيْرَ", "سوى": "سِوٰى" if not w[j + 1].startswith("ال") else "سِوَى"}[w[j]]] + r[1], lat + " kecuali " + r[2], len(L)
    return j, h, lat, len(L)
def ekor(w, i, n):
    """tambahan di belakang daftar nama: وحسنه، بإسناد ضعيف، موقوفا …"""
    h, t = [], ""
    while i < len(w):
        if w[i] in SENDIRI and i + 1 == len(w): h.append(SENDIRI[w[i]][0]); t += (", dan At-Tirmidzi " if 0 else ", dan ia ") + SENDIRI[w[i]][1]; i += 1
        elif w[i] in SENDIRI and (r := daftar(w, i + 1, 0)): h += [KERJA[w[i]][0]] + r[1]; t += ", " + KERJA[w[i]][1] + " " + r[2]; i = r[0]
        elif w[i] == "وصححاه" and i + 1 == len(w): h.append("وَصَحَّحَاهُ"); t += ", dan keduanya menilainya shahih"; i += 1
        elif w[i] == "وحسناه" and i + 1 == len(w): h.append("وَحَسَّنَاهُ"); t += ", dan keduanya menilainya hasan"; i += 1
        elif w[i] in ("بإسناد", "بسند") and i + 1 < len(w) and w[i + 1] in SIFAT:
            h += [{"بإسناد": "بِإِسْنَادٍ", "بسند": "بِسَنَدٍ"}[w[i]], SIFAT[w[i + 1]][1]]; t += " dengan sanad yang " + SIFAT[w[i + 1]][2]; i += 2
            if i < len(w) and w[i] == "جدا": h.append("جِدًّا"); t = t.replace("lemah", "sangat lemah"); i += 1
        elif w[i:i + 2] == ["واللفظ", "له"]: h += ["وَاللَّفْظُ", "لَهُ"]; t += ", dan lafaz ini miliknya"; i += 2
        elif w[i] == "واللفظ" and i + 1 < len(w) and (r := satu(w, i + 1, 2, "ل")): h += ["وَاللَّفْظُ"] + r[1]; t += ", dan lafaz ini milik " + r[2]; i = r[0]
        elif w[i] in ("موقوفا", "مرسلا", "مرفوعا"): h.append({"موقوفا": "مَوْقُوْفًا", "مرسلا": "مُرْسَلًا", "مرفوعا": "مَرْفُوْعًا"}[w[i]]); t += " secara " + {"موقوفا": "mauquf", "مرسلا": "mursal", "مرفوعا": "marfu'"}[w[i]]; i += 1
        else: return None
    return h, t
def klausa(w, sambung=False):
    """satu potongan kalimat (di antara tanda baca) → (harakat, terjemah) atau None; sambung = tepat sesudah potongan takhrij lain"""
    w = list(w)
    if sambung and w[0][0] == "و" and (r := satu(w, 0, 0, "و")) and (e := ekor(w, r[0], 1)): return r[1] + e[0], "dan " + r[2] + e[1].replace(", dan ia ", ", yang ")
    if sambung and w[0] in ("إلا", "غير", "سوى") and (r := daftar(w, 1, 1 if w[0] == "إلا" else 2)) and r[0] == len(w): return [{"إلا": "إِلَّا", "غير": "غَيْرَ", "سوى": "سِوٰى"}[w[0]]] + r[1], "kecuali " + r[2]
    if len(w) == 2 and w[0] in SENDIRI and w[1] == "أيضا": return [SENDIRI[w[0]][0], "أَيْضًا"], "dan ia " + SENDIRI[w[0]][1] + " juga"
    for a, b, c in TETAP:
        if w == a: return list(b), c
        if w[:len(a)] == a and a[-1] in ("عليه",) and (r := ekor(w, len(a), 0)): return b + r[0], c + r[1]
    if w[0] in KERJA and (r := daftar(w, 1, 0)):
        e = ekor(w, r[0], r[3])
        if e: return [KERJA[w[0]][0]] + r[1] + e[0], KERJA[w[0]][1] + " " + r[2] + (e[1] if r[3] == 1 else re.sub(r", dan ia ", ", dan " + r[2].split(" dan ")[-1].split(", ")[-1] + " ", e[1]))
    if w[0] == "ورجح" and w[-1] in ("وقفه", "إرساله") and (r := satu(w, 1, 0)) and r[0] == len(w) - 1:
        return ["وَرَجَّحَ"] + r[1] + [{"وقفه": "وَقْفَهُ", "إرساله": "إِرْسَالَهُ"}[w[-1]]], "dan " + r[2] + " menguatkan ke" + {"وقفه": "mauquf", "إرساله": "mursal"}[w[-1]] + "annya"
    if w[0] in SENDIRI and len(w) == 1: return [SENDIRI[w[0]][0]], "dan ia " + SENDIRI[w[0]][1]
    if w[0] in ("وإسناده", "وسنده", "إسناده", "سنده") and len(w) in (2, 3) and w[1] in SIFAT and (len(w) == 2 or w[2] == "جدا"):
        h = {"وإسناده": "وَإِسْنَادُهُ", "وسنده": "وَسَنَدُهُ", "إسناده": "إِسْنَادُهُ", "سنده": "سَنَدُهُ"}[w[0]]
        return [h, SIFAT[w[1]][0]] + (["جِدًّا"] if len(w) == 3 else []), ("dan sanadnya " if w[0][0] == "و" else "Sanadnya ") + ("sangat " if len(w) == 3 else "") + SIFAT[w[1]][2]
    if w[0] in ("واللفظ",) and (r := satu(w, 1, 2, "ل")) and r[0] == len(w): return ["وَاللَّفْظُ"] + r[1], "dan lafaz ini milik " + r[2]
    if w[:2] in (["وهذا", "لفظ"], ["هذا", "لفظ"]) and (r := satu(w, 2, 2)) and r[0] == len(w): return [{"وهذا": "وَهٰذَا", "هذا": "هٰذَا"}[w[0]], "لَفْظُ"] + r[1], "ini lafaz " + r[2]
    if w[:2] == ["وأصله", "في"] and (r := satu(w, 2, 2)) and r[0] == len(w): return ["وَأَصْلُهُ", "فِيْ"] + r[1], "asalnya ada dalam riwayat " + r[2]
    if w[:2] in (["وفي", "رواية"], ["وفي", "لفظ"]) and (r := satu(w, 2, 2, "ل")) and r[0] == len(w): return ["وَفِيْ", {"رواية": "رِوَايَةٍ", "لفظ": "لَفْظٍ"}[w[1]]] + r[1], ("Dalam satu riwayat " if w[1] == "رواية" else "Dalam satu lafaz ") + r[2]
    if w[0] in ("وزاد", "زاد") and (r := daftar(w, 1, 0)) and r[0] == len(w): return [{"وزاد": "وَزَادَ", "زاد": "زَادَ"}[w[0]]] + r[1], r[2] + " menambahkan"
    if re.match("^ول", w[0]) and (r := satu(w, 0, 2, "ل")):
        h, L, j = r[1], [r[2]], r[0]
        while j < len(w) and (r := satu(w, j, 2, "و")): h, j = h + r[1], r[0]; L.append(r[2])
        if j == len(w): return h, "Dalam riwayat " + gab(L)
    return None
def awalan(w):
    """و?عن <nama> رضي الله عنه… → (jumlah kata, harakat, terjemah)"""
    if not w: return None
    if w[0] in ("وعنه", "وعنها", "وعنهما"):
        return 1, [{"وعنه": "وَعَنْهُ", "وعنها": "وَعَنْهَا", "وعنهما": "وَعَنْهُمَا"}[w[0]]], "Darinya pula" if w[0] != "وعنهما" else "Dari keduanya pula"
    if w[0] not in ("عن", "وعن"): return None
    for n in range(min(NMAX, len(w) - 1), 0, -1):
        r = NM.get(tuple(w[1:1 + n]))
        if r:
            h = [{"عن": "عَنْ", "وعن": "وَعَنْ"}[w[0]]] + r[0]; t = "Dari " + r[1]; k = 1 + n
            if w[k:k + 2] == ["رضي", "الله"] and len(w) > k + 2 and w[k + 2] in ("عنه", "عنها", "عنهما", "عنهم"):
                x = w[k + 2]; h += ["رَضِيَ", "اللهُ", {"عنه": "عَنْهُ", "عنها": "عَنْهَا", "عنهما": "عَنْهُمَا", "عنهم": "عَنْهُمْ"}[x]]; t += " radhiyallahu " + {"عنه": "'anhu", "عنها": "'anha", "عنهما": "'anhuma", "عنهم": "'anhum"}[x]; k += 3
            return k, h, t
    return None
def bagi(toks, aw=True):
    """toks = [(jenis, teks)] dari pecah() → (awalan, [segmen takhrij]); segmen = (indeks token awal, akhir, {indeks kata: harakat}, terjemah)"""
    kt = [(t, g) for t, (j, g) in enumerate(toks) if j == "k"]; b = [HRK.sub("", g).replace("\u0640", "") for _, g in kt]
    A = awalan(b) if aw else None; mulai = A[0] if A else 0
    # potongan = deret kata di antara token tanda baca bermakna
    pot, cur = [], []
    for n, (t, g) in enumerate(kt):
        if n < mulai: continue
        if cur:
            antara = "".join(toks[u][1] if toks[u][0] == "t" else "X" for u in range(kt[n - 1][0] + 1, t))
            if re.search(r"[.،؛:»«؟!X\[\]()\-]", antara): pot.append(cur); cur = []
        cur.append(n)
    if cur: pot.append(cur)
    seg = []; ps = None
    for p in pot:
        r = klausa([b[n] for n in p], bool(ps) and not re.search(r"[»«:.]", "".join(g for j, g in toks[seg[-1][1] + 1:kt[p[0]][0]])))
        if r and len(r[0]) != len(p): raise SystemExit(("PANJANG", [b[n] for n in p], r))
        t0, t1 = kt[p[0]][0], kt[p[-1]][0]
        if not r: ps = None; continue
        jeda = "".join(g for j, g in toks[seg[-1][1] + 1:t0]) if ps else ""
        if ps and not re.search(r"[»«:]", jeda):
            s = seg[-1]; ti = "." in jeda; x = r[1]; besar = x[0].upper() + x[1:]
            s[3] += ". " + besar if re.match("Dalam|Sanad|Para", x) or x.endswith("menambahkan") or ti and not x.startswith("dan ") else "; " + x if re.match("asalnya|ini lafaz", x) else ", " + (x[0].lower() + x[1:] if re.match(r"Di(?:riw|nil)", x) else x); s[1] = t1
            s[2].update({n: h for n, h in zip(p, r[0])})
        else: seg.append([t0, t1, {n: h for n, h in zip(p, r[0])}, r[1][0].upper() + r[1][1:] if not r[1].startswith("dan ") else r[1][4].upper() + r[1][5:]])
        ps = 1
    return A, seg
