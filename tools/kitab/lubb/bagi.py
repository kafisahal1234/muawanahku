"""semua.json (urai.py) -> src.json [{h, p}] dibagi per pokok bahasan. Baris yang hanya judul (mis. [مسألة]) digabung ke paragraf sesudahnya."""
import json, re
D = "tools/kitab/lubb/"
P = json.load(open(D + "semua.json"))
# (mulai, judul)
H = [(0, "Pembukaan"), (3, "Mukadimah: Ushul Fiqih dan Hukum"), (10, "Mukadimah: Dalil, Ilmu, dan Nalar"), (17, "Mukadimah: Masalah Taklif"),
     (37, "Al-Qur'an: Manthuq dan Mafhum"), (41, "Bahasa: Lafaz dan Makna"), (60, "Huruf-Huruf Penting"), (83, "Perintah dan Larangan"),
     (96, "Umum, Khusus, Mujmal, dan Nasakh"), (114, "Sunnah: Perbuatan Nabi dan Khabar"), (122, "Sunnah: Syarat Perawi"), (131, "Ijma'"),
     (136, "Qiyas: Empat Rukun"), (142, "Qiyas: Cara Mengetahui 'Illat"), (155, "Qiyas: Sanggahan"), (161, "Istidlal: Dalil-Dalil Lain"),
     (179, "Pertentangan Dalil dan Tarjih"), (183, "Ijtihad dan Taqlid"), (199, "Pokok Akidah dan Penutup")]
BETUL = {"فإن قلت قطعا": "فإن فات قطعا", "والناضر": "والناظر", "أقما ينطلق": "أقل ما ينطلق", "أق ما ينطلق": "أقل ما ينطلق", "حذف لأم ينتقض": "حذف لم ينتقض", "أنؤول لأم": "أنؤول أم", "ولاء ثابت": "ولا ثابت", "وأ، أحد": "وأن أحد", "على المجروح": "على المرجوح", "موهمومٍ": "موهوم", "موهموم": "موهوم", "ومها اختلاف": "ومنها اختلاف", "ولو نحك بغير": "ولو نكح بغير", "دليل إ، لم": "دليل إن لم", "المتعارضين": "المتعارضين", "بإناء الهيكل": "بأنا الهيكل", "ماستدل": "ما استدل", "ولمختار": "والمختار", "كمقتل": "كقتل", "ميتت ": "ميتة ", " أ, نحوه": " أو نحوه", "وصفاء": "وصفا", "لهما لهما": "لهما", "فاتلحكم": "فالحكم", "الطرد لأن": "الطرد بأن", "مافي": "ما في", "مالم": "ما لم", "استلالا": "استدلالا", "ماله اسم": "ما له اسم", "واقع مجازا وأنه": "واقع جوازا وأنه", "منهما الدينية": "منهما لا الدينية", "وهو النقل خلاف": "والمجاز والنقل خلاف", "للنتقال": "للانتقال", "وللتعليل نحو": "وللتقليل نحو", "مصدرية لذلك": "مصدرية كذلك", "ويسر لنا": "ويسر لنا", "تدراكا": "تداركا", "بلا حكم تصور بتصديق": "بلا حكم تصور وبتصديق", "جواز وقت لأدائها": "جميع وقت جواز لأدائها"}
judul = re.compile(r'^(\[مسألة\]|" خاتمة "|خاتمة|خاتمه|المقدمات|الكتاب .*|الحروف|الأمر|العام|البيان|النسخ|المطلق والمقيد|الظاهر والمؤول|المنطوق والمفهوم|مسالك العلة|القوادح|الكلام في الأخبار)$')
out = []
for i, (a, j) in enumerate(H):
    b = H[i+1][0] if i+1 < len(H) else len(P)
    p, tahan = [], []
    for x in P[a:b]:
        for k, v in BETUL.items(): x = x.replace(k, v)
        if judul.match(x): tahan.append("(" + x.strip('[]" ') + ")")
        else: p.append(" ".join(tahan + [x])); tahan = []
    assert not tahan or p, j
    if tahan: p[-1] += " " + " ".join(tahan)
    out.append({"h": j, "p": p})
json.dump(out, open(D + "src.json", "w"), ensure_ascii=False, indent=0)
print(len(out), [len(x["p"]) for x in out], sum(len(y.split()) for x in out for y in x["p"]))
