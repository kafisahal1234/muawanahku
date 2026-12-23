# Ambil bagian Ihya' yang sudah dikerjakan dari teks OpenITI 'Ulumiddin → src.json (larik kata polos per bagian).
# python3 urai.py <0505Ghazali.IhyaCulumDin.Shamela0009472-ara1.completed> — batas baris tiap bagian di BATAS.
import sys, re, json, os
BATAS = {"muqad": (39, 151), "ilmu1": (153, 511), "ilmu2": (512, 1202), "ilmu3": (1203, 1740), "ilmu4": (1741, 2053), "murid": (2055, 2367), "guru": (2369, 2522), "ilmu6": (2523, 3596), "ilmu7": (3597, 3868),
         # Kitab Qawa'idul 'Aqa'id, fasal 1-4
         "aqa1": (3870, 4017), "aqa2": (4018, 4538), "aqa3": (4539, 5075), "aqa4": (5076, 5489),
         # Kitab Asrar Thaharah: muqaddimah dan tiga bagian
         "thah0": (5490, 5617), "thah1": (5618, 5744), "thah2": (5745, 5979), "thah3": (5980, 6329),
         # Kitab Asrar Shalat: muqaddimah dan bab 1-4
         "sal0": (6330, 6358), "sal1": (6359, 6576), "sal2": (6577, 6841), "sal3": (6842, 7479), "sal4": (7480, 7662), "sal5": (7663, 8086), "sal6": (8087, 8276),
         "sal7": (8277, 8906)}
L = open(sys.argv[1], encoding="utf-8").read().split("\n")
HILANG6 = "وفي بعض الكتب السالفة يا بني إسرائيل لا تقولوا العلم في السماء من ينزل به إلى الأرض ولا في تخوم الأرض من يصعد به ولا من وراء البحار من يعبر به العلم مجعول في قلوبكم تأدبوا بين يدي بآداب الروحانيين وتخلقوا لي بأخلاق الصديقين أظهر العلم في قلوبكم حتى يغطيكم ويغمركم وقال سهل بن عبد الله التستري رحمه الله خرج العلماء والعباد والزهاد من الدنيا وقلوبهم مقفلة ولم تفتح إلا قلوب الصديقين والشهداء ثم تلا قوله تعالى وعنده مفاتح الغيب لا يعلمها إلا هو الآية ولولا أن إدراك قلب من له قلب بالنور الباطن حاكم على علم الظاهر لما قال صلى الله عليه وسلم استفت قلبك وإن أفتوك وأفتوك وأفتوك وقال صلى الله عليه وسلم فيما يرويه عن ربه تعالى لا يزال العبد يتقرب إلي بالنوافل حتى أحبه فإذا أحببته كنت سمعه الذي يسمع به الحديث"
SIWAK = "لولا أن أشق على أمتي لأمرتهم بالسواك عند كل صلاة ما لي أراكم تدخلون علي قلحا استاكوا كان يستاك من الليل مرارا ابن عباس لم يزل يأمرنا رسول الله صلى الله عليه وسلم بالسواك حتى ظننا أنه سينزل عليه فيه شيء"
BETUL7 = [("على أن ينطبق", "إلى أن ينطبق"), ("إلى أنه كان", "إلا أنه كان"), ("والتجأ الله إلى", "والتجأ إلى الله"),
          ("عشر مرات وفي الركعة الثانية الحمد لله وقل هو الله أحد عشر مرات وفي الركعة", "عشر مرات وفي الركعة"),
          ("وما على الشمال وما على اليمين", "وما على الشمال على اليمين"),
          ("كان رسول الله صلى الله عليه وسلم رسول الله صلى الله عليه وسلم", "كان رسول الله صلى الله عليه وسلم")]
def ambil(a, b):
    t = "\n".join(x for x in L[a - 1:b] if not (a in (3597, 5490, 5618, 5745, 5980, 6330, 6359, 6577, 6842, 7663, 8087, 8277) and x.startswith("### |") and "الخارجة عن الترتيب" not in x and not (a == 8277 and "القسم" in x)) and not (a == 6577 and x.strip() == "# التشهد"))  # judul bagian = judul halaman
    if a == 8277:  # salah ketik dan pengulangan di teks sumber bab 7
        for x, y in BETUL7:
            t, n = re.subn(x.replace(" ", r"\s+(?:[~#]+\s*)*"), y, t)
            if n != 1: print("BETUL7", n, x)
    t = re.sub(r"حديث قال لمعاذ حين بعثه.*?قال ذلك لعلي", " ", t, flags=re.S)  # takhrij yang terselip di matan
    # potongan yang hilang di teks utama (tertimpa takhrij), diambil dari OpenITI JK000001
    t = re.sub(r"\(2\) من عمل بما علم ورثه.*?بسند ضعيف //", HILANG6, t, flags=re.S)
    t = re.sub(r"\(8\) حديث فيه ميزابان.*?ورق //", "فيه ميزابان يصبان من الكوثر", t, flags=re.S)
    if a == 5745: t = re.sub(r"\{حديث\}.*?//", SIWAK, t, count=1, flags=re.S)  # empat hadits yang tertimpa takhrij
    t = re.sub(r"PageV\d+P\d+|ms\d+|\(\d+\)|^~~|^#+[ |]*", " ", t, flags=re.M)
    t = re.sub(r"\s+", " ", t.replace("...", " ").replace("{", " ").replace("}", " ")).strip()
    if a == 7663: t = re.sub(r"// حديث من مات يوم الجمعة.*?في النوادر ", "", t)  # takhrij yang masuk ke teks
    # takhrij hadits Sa'd yang masuk ke tengah kalimat (Qawa'idul 'Aqa'id fasal 4)
    return re.sub(r"حديث سعد أعطى رجلا عطاء.*?أخرجاه بنحوه // ", "", t)
D = os.path.dirname(os.path.abspath(__file__))
json.dump({k: ambil(a, b) for k, (a, b) in BATAS.items()}, open(os.path.join(D, "src.json"), "w"), ensure_ascii=False, indent=0)
