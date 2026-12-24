# Rakit Ihya' 'Ulumiddin (bab pilihan) → src/kitab_ihya.js   — python3 tools/kitab/ihya/rakit.py
# i*.json: ["#", bagian, judul, judul Arab] = halaman baru · [arab, terjemah] = paragraf · ["~", shatr1, shatr2, terjemah] = syair.
# Kutipan ayat ditulis {s:a|teks polos} / {s:a-b|…} → diganti teks Mushaf Standar Indonesia dalam kurung (tebal di pembaca).
import json, re, sys, os, difflib, glob
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(D, "../riyadh"))
from ayat import Q, bersih, sk
src = json.load(open(os.path.join(D, "src.json")))
baris = [r for f in sorted(glob.glob(os.path.join(D, "i?.json"))) for r in json.load(open(f))]
# iNN.txt (sejak bagian ke-5): "# bagian | judul | judul Arab" = halaman baru · baris Arab lalu baris terjemah · "~ shatr1 ~ shatr2" lalu terjemah.
# Nomor halaman n mengikuti urutan berkas dan TIDAK boleh bergeser (dirujuk bank & BAB_FASAL); urutan baca diatur BAG.
for f in sorted(glob.glob(os.path.join(D, "[ij][0-9][0-9].txt"))) + sorted(glob.glob(os.path.join(D, "j[a-z][0-9][0-9].txt"))):
    T = [x.strip() for x in open(f, encoding="utf-8") if x.strip()]; i = 0
    while i < len(T):
        if T[i][0] == "#": baris.append(["#"] + [x.strip() for x in T[i][1:].split("|")]); i += 1; continue
        assert i + 1 < len(T) and re.match("[A-Za-z«'\"(]", T[i + 1]) and re.search("[\u0621-\u064A]", T[i]), (f, T[i][:60])
        baris.append((["~"] + [x.strip() for x in T[i][1:].split("~")] if T[i][0] == "~" else [T[i]]) + [T[i + 1]]); i += 2
KOR = {}  # perbaikan salah ketik sumber: kata sumber → kata yang ditulis
if os.path.exists(os.path.join(D, "koreksi.txt")):
    for l in open(os.path.join(D, "koreksi.txt")):
        if "→" in l: a, b = l.split("#")[0].split("→"); KOR.setdefault(a.strip(), set()).add(b.strip())
def polos(t):
    t = re.sub(r"\{[\d:\-]+\|([^}]*)\}", r"\1", t)
    t = re.sub("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]", "", t)
    t = re.sub("[أإآٱ]", "ا", t).replace("ؤ", "و"); t = re.sub("[ئى]", "ي", t).replace("ء", "").replace("ة", "ه")
    return re.sub("[^\u0621-\u064A ]", " ", t).split()
lemah = 0
def mushaf(m):
    global lemah
    s, a = m.group(1).split(":"); a = [int(x) for x in a.split("-")]; f = "".join(sk(x) for x in m.group(2).split()); n = len(m.group(2).split())
    ws = [w for y in range(a[0], a[-1] + 1) for w in (bersih(x) for x in Q[int(s) - 1][y - 1].split()) if w and sk(w)]; best = (0, 0, 0)
    for i in range(len(ws)):
        for j in range(i + max(1, n - 3), min(len(ws), i + n + 3) + 1):
            r = difflib.SequenceMatcher(None, f, "".join(sk(x) for x in ws[i:j])).ratio()
            if r > best[0]: best = (r, i, j)
    if best[0] < 0.93: lemah += 1; print("AYAT LEMAH", m.group(1), round(best[0], 2), m.group(2))
    return "(" + " ".join(ws[best[1]:best[2]]) + ")"
isi = lambda t: re.sub(r"\{([\d:\-]+)\|([^}]*)\}", mushaf, t)
fasal, tulis, bg = [], {k: [] for k in src}, ""
kunci = lambda b: "lsn" if b.startswith("lsn") else "gdb" if b.startswith("gdb") else b  # Bahaya Lidah diperiksa sebagai satu sumber
for r in baris:
    if r[0] == "#": bg = r[1]; fasal.append({"n": len(fasal), "b": bg, "j": r[2], "ar": r[3], "isi": []}); continue
    if r[0] == "~": tulis[kunci(bg)] += polos(r[1]) + polos(r[2]); fasal[-1]["isi"].append({"s": [r[1], r[2]], "tr": r[3]})
    else: tulis[kunci(bg)] += polos(r[0]); fasal[-1]["isi"].append({"ar": isi(r[0]), "tr": r[1]})
beda = 0
for k in [k for k in src if tulis[k]]:
    A = polos(src[k]); B = tulis[k]; ja, jb = "".join(A), "".join(B)
    if ja == jb: continue
    for t, i, j, x, y in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
        if t == "equal" or "".join(A[i:j]) == "".join(B[x:y]) or " ".join(B[x:y]) in KOR.get(" ".join(A[i:j]), ()): continue
        beda += 1; print("BEDA", k, "| sumber:", " ".join(A[max(0, i - 2):j + 2])[:300], "| tulis:", " ".join(B[max(0, x - 2):y + 2]))
print("paragraf", len([r for r in baris if r[0] != "#"]), "halaman", len(fasal), "beda", beda, "ayat lemah", lemah)
BAG = [("muqad", "Muqaddimah", "خُطْبَةُ الْكِتَابِ"), ("ilmu1", "Kitab Ilmu, bab 1: Keutamaan ilmu, belajar, dan mengajar", "فَضْلُ الْعِلْمِ وَالتَّعْلِيْمِ وَالتَّعَلُّمِ"),
       ("ilmu2", "Kitab Ilmu, bab 2: Ilmu yang terpuji dan yang tercela", "الْعِلْمُ الْمَحْمُوْدُ وَالْمَذْمُوْمُ"),
       ("ilmu3", "Kitab Ilmu, bab 3: Ilmu yang dikira terpuji dan pergeseran makna nama ilmu", "مَا يُعَدُّ مِنَ الْعُلُوْمِ الْمَحْمُوْدَةِ وَلَيْسَ مِنْهَا"),
       ("ilmu4", "Kitab Ilmu, bab 4: Sebab orang menekuni khilaf dan bahaya debat", "سَبَبُ إِقْبَالِ الْخَلْقِ عَلٰى عِلْمِ الْخِلَافِ وَآفَاتُ الْمُنَاظَرَةِ"),
       ("murid", "Kitab Ilmu, bab 5: Adab penuntut ilmu", "آدَابُ الْمُتَعَلِّمِ"), ("guru", "Kitab Ilmu, bab 5: Adab guru", "آدَابُ الْمُعَلِّمِ"),
       ("ilmu6", "Kitab Ilmu, bab 6: Bahaya ilmu, tanda ulama akhirat dan ulama su'", "عَلَامَاتُ عُلَمَاءِ الْآخِرَةِ وَالْعُلَمَاءِ السُّوْءِ"),
       ("ilmu7", "Kitab Ilmu, bab 7: Akal, kemuliaan, hakikat, dan pembagiannya", "الْعَقْلُ وَشَرَفُهُ وَحَقِيْقَتُهُ وَأَقْسَامُهُ"),
       ("aqa1", "Qawa'idul 'Aqa'id, fasal 1: Akidah Ahlus Sunnah tentang dua kalimat syahadat", "عَقِيْدَةُ أَهْلِ السُّنَّةِ فِيْ كَلِمَتَيِ الشَّهَادَةِ"),
       ("aqa2", "Qawa'idul 'Aqa'id, fasal 2: Tahapan mengajarkan akidah", "وَجْهُ التَّدْرِيْجِ إِلَى الْإِرْشَادِ وَتَرْتِيْبُ دَرَجَاتِ الِاعْتِقَادِ"),
       ("aqa3", "Qawa'idul 'Aqa'id, fasal 3: Dalil-dalil akidah (Ar-Risalah Al-Qudsiyyah)", "لَوَامِعُ الْأَدِلَّةِ لِلْعَقِيْدَةِ"),
       ("aqa4", "Qawa'idul 'Aqa'id, fasal 4: Iman dan Islam", "الْإِيْمَانُ وَالْإِسْلَامُ"),
       ("thah0", "Rahasia Bersuci: Pengantar", "أَسْرَارُ الطَّهَارَةِ"),
       ("thah1", "Rahasia Bersuci, bagian 1: Bersuci dari najis", "طَهَارَةُ الْخَبَثِ"),
       ("thah2", "Rahasia Bersuci, bagian 2: Bersuci dari hadats", "طَهَارَةُ الْأَحْدَاثِ"),
       ("thah3", "Rahasia Bersuci, bagian 3: Kebersihan badan", "التَّنْظِيْفُ عَنِ الْفَضَلَاتِ الظَّاهِرَةِ"),
       ("sal0", "Rahasia Shalat: Pengantar", "أَسْرَارُ الصَّلَاةِ"),
       ("sal1", "Rahasia Shalat, bab 1: Keutamaan shalat", "فَضَائِلُ الصَّلَاةِ"),
       ("sal2", "Rahasia Shalat, bab 2: Tata cara lahir", "كَيْفِيَّةُ الْأَعْمَالِ الظَّاهِرَةِ"),
       ("sal3", "Rahasia Shalat, bab 3: Syarat batin", "الشُّرُوْطُ الْبَاطِنَةُ مِنْ أَعْمَالِ الْقَلْبِ"),
       ("sal4", "Rahasia Shalat, bab 4: Imam dan makmum", "الْإِمَامَةُ وَالْقُدْوَةُ"),
       ("sal5", "Rahasia Shalat, bab 5: Hari dan shalat Jum'at", "فَضْلُ الْجُمُعَةِ وَآدَابُهَا"),
       ("sal6", "Rahasia Shalat, bab 6: Masalah yang sering terjadi", "مَسَائِلُ مُتَفَرِّقَةٌ"),
       ("sal7", "Rahasia Shalat, bab 7: Shalat-shalat sunnah", "النَّوَافِلُ مِنَ الصَّلَوَاتِ"),
       ("zak0", "Rahasia Zakat: Pengantar", "أَسْرَارُ الزَّكَاةِ"),
       ("zak1", "Rahasia Zakat, fasal 1: Jenis-jenis zakat", "أَنْوَاعُ الزَّكَاةِ وَأَسْبَابُ وُجُوْبِهَا"),
       ("zak2", "Rahasia Zakat, fasal 2: Menunaikan zakat", "أَدَاءُ الزَّكَاةِ وَشُرُوْطُهُ"),
       ("zak3", "Rahasia Zakat, fasal 3: Penerima zakat", "الْقَابِضُ وَأَسْبَابُ اسْتِحْقَاقِهِ"),
       ("zak4", "Rahasia Zakat, fasal 4: Sedekah sunnah", "صَدَقَةُ التَّطَوُّعِ"),
       ("sha0", "Rahasia Puasa: Pengantar", "أَسْرَارُ الصَّوْمِ"),
       ("sha1", "Rahasia Puasa, fasal 1: Kewajiban dan sunnah lahir", "الْوَاجِبَاتُ وَالسُّنَنُ الظَّاهِرَةُ"),
       ("sha2", "Rahasia Puasa, fasal 2: Rahasia dan syarat batin", "أَسْرَارُ الصَّوْمِ وَشُرُوْطُهُ الْبَاطِنَةُ"),
       ("sha3", "Rahasia Puasa, fasal 3: Puasa sunnah", "التَّطَوُّعُ بِالصِّيَامِ"),
       ("haj0", "Rahasia Haji: Pengantar", "أَسْرَارُ الْحَجِّ"),
       ("haj1", "Rahasia Haji, bab 1: Keutamaan, rukun, dan syarat", "فَضَائِلُ الْحَجِّ وَأَرْكَانُهُ"),
       ("haj2", "Rahasia Haji, bab 2: Tata cara dari berangkat sampai pulang", "تَرْتِيْبُ الْأَعْمَالِ الظَّاهِرَةِ"),
       ("haj3", "Rahasia Haji, bab 3: Adab halus dan amalan batin", "الْآدَابُ الدَّقِيْقَةُ وَالْأَعْمَالُ الْبَاطِنَةُ"),
       ("til0", "Adab Membaca Al-Qur'an: Pengantar", "آدَابُ تِلَاوَةِ الْقُرْآنِ"),
       ("til1", "Adab Membaca Al-Qur'an, bab 1: Keutamaan Al-Qur'an dan ahlinya", "فَضْلُ الْقُرْآنِ وَأَهْلِهِ"),
       ("til2", "Adab Membaca Al-Qur'an, bab 2: Adab lahir", "ظَاهِرُ آدَابِ التِّلَاوَةِ"),
       ("til3", "Adab Membaca Al-Qur'an, bab 3: Amalan batin", "أَعْمَالُ الْبَاطِنِ فِي التِّلَاوَةِ"),
       ("til4", "Adab Membaca Al-Qur'an, bab 4: Memahami dan menafsirkan", "فَهْمُ الْقُرْآنِ وَتَفْسِيْرُهُ"),
       ("dzk0", "Kitab Dzikir dan Doa: pembuka", "كِتَابُ الْأَذْكَارِ وَالدَّعَوَاتِ"),
       ("dzk1", "Dzikir dan Doa, bab 1: Keutamaan dzikir", "فَضِيْلَةُ الذِّكْرِ"),
       ("dzk2", "Dzikir dan Doa, bab 2: Adab doa, shalawat, istighfar", "آدَابُ الدُّعَاءِ وَالصَّلَاةُ عَلَى النَّبِيِّ وَالِاسْتِغْفَارُ"),
       ("dzk3", "Dzikir dan Doa, bab 3: Doa para nabi dan salaf", "أَدْعِيَةٌ مَأْثُوْرَةٌ إِلٰى أَرْبَابِهَا"),
       ("dzk4", "Dzikir dan Doa, bab 4: Doa pilihan dan mohon perlindungan", "أَدْعِيَةٌ مُنْتَخَبَةٌ وَاسْتِعَاذَاتٌ"),
       ("dzk5", "Dzikir dan Doa, bab 5: Doa untuk setiap keadaan", "الْأَدْعِيَةُ عِنْدَ كُلِّ حَادِثٍ"),
       ("wrd0", "Kitab Susunan Wirid: pembuka", "كِتَابُ تَرْتِيْبِ الْأَوْرَادِ"),
       ("wrd1", "Susunan Wirid, bab 1: Wirid siang", "أَوْرَادُ النَّهَارِ"),
       ("wrd2", "Susunan Wirid, bab 1: Wirid malam", "أَوْرَادُ اللَّيْلِ"),
       ("wrd3", "Susunan Wirid, bab 1: Sesuai keadaan orang", "اخْتِلَافُ الْأَوْرَادِ بِاخْتِلَافِ الْأَحْوَالِ"),
       ("wrd4", "Susunan Wirid, bab 2: Shalat malam", "قِيَامُ اللَّيْلِ"),
       ("mkn0", "Kitab Adab Makan: pembuka", "كِتَابُ آدَابِ الْأَكْلِ"),
       ("mkn1", "Adab Makan, bab 1: Makan sendirian", "آدَابُ الْأَكْلِ لِلْمُنْفَرِدِ"),
       ("mkn2", "Adab Makan, bab 2: Makan bersama", "آدَابُ الِاجْتِمَاعِ عَلَى الْأَكْلِ"),
       ("mkn3", "Adab Makan, bab 3: Menghidangkan untuk saudara", "تَقْدِيْمُ الطَّعَامِ إِلَى الْإِخْوَانِ"),
       ("mkn4", "Adab Makan, bab 4: Undangan dan jamuan", "آدَابُ الضِّيَافَةِ"),
       ("mkn5", "Adab Makan, penutup: Adab dan larangan lain", "آدَابٌ وَمَنَاهٍ مُتَفَرِّقَةٌ"),
       ("nik0", "Kitab Adab Nikah: pembuka", "كِتَابُ آدَابِ النِّكَاحِ"),
       ("nik1", "Adab Nikah, bab 1: Menikah atau tidak", "التَّرْغِيْبُ فِي النِّكَاحِ وَعَنْهُ"),
       ("nik2", "Adab Nikah, bab 2: Akad dan memilih istri", "شُرُوْطُ الْعَقْدِ وَأَحْوَالُ الْمَرْأَةِ"),
       ("nik3", "Adab Nikah, bab 3: Kewajiban suami", "آدَابُ الْمُعَاشَرَةِ وَمَا عَلَى الزَّوْجِ"),
       ("nik4", "Adab Nikah, bab 3: Kewajiban istri", "حُقُوْقُ الزَّوْجِ عَلَيْهَا"),
       ("kas0", "Mencari Nafkah: Muqaddimah", "كِتَابُ آدَابِ الْكَسْبِ وَالْمَعَاشِ"),
       ("kas1", "Mencari Nafkah, bab 1: Keutamaan bekerja", "فَضْلُ الْكَسْبِ وَالْحَثُّ عَلَيْهِ"),
       ("kas2", "Mencari Nafkah, bab 2: Ilmu jual beli", "عِلْمُ الْكَسْبِ"),
       ("kas3", "Mencari Nafkah, bab 3: Adil dan menjauhi zalim", "الْعَدْلُ وَاجْتِنَابُ الظُّلْمِ فِي الْمُعَامَلَةِ"),
       ("kas4", "Mencari Nafkah, bab 4: Ihsan dalam muamalah", "الْإِحْسَانُ فِي الْمُعَامَلَةِ"),
       ("kas5", "Mencari Nafkah, bab 5: Menjaga agama saat berdagang", "شَفَقَةُ التَّاجِرِ عَلٰى دِيْنِهِ"),
       ("hal0", "Halal dan Haram: Muqaddimah", "كِتَابُ الْحَلَالِ وَالْحَرَامِ"),
       ("hal1", "Halal dan Haram, bab 1: Keutamaan yang halal", "فَضِيْلَةُ الْحَلَالِ وَمَذَمَّةُ الْحَرَامِ"),
       ("hal2", "Halal dan Haram, bab 2: Tingkatan syubhat", "مَرَاتِبُ الشُّبُهَاتِ وَمَثَارَاتُهَا"),
       ("hal3", "Halal dan Haram, bab 3: Menyelidiki dan bertanya", "الْبَحْثُ وَالسُّؤَالُ"),
       ("hal4", "Halal dan Haram, bab 4: Melepaskan diri dari harta zalim", "خُرُوْجُ التَّائِبِ عَنِ الْمَظَالِمِ الْمَالِيَّةِ"),
       ("hal5", "Halal dan Haram, bab 5: Pemberian penguasa", "إِدْرَارَاتُ السَّلَاطِيْنِ وَصِلَاتُهُمْ"),
       ("hal6", "Halal dan Haram, bab 6: Bergaul dengan penguasa zalim", "مُخَالَطَةُ السَّلَاطِيْنِ الظَّلَمَةِ"),
       ("hal7", "Halal dan Haram, bab 7: Masalah lepas", "مَسَائِلُ مُتَفَرِّقَةٌ"),
       ("ulf0", "Persaudaraan: Muqaddimah", "كِتَابُ آدَابِ الْأُلْفَةِ وَالْأُخُوَّةِ"),
       ("ulf1", "Persaudaraan, bab 1: Keutamaan dan syaratnya", "فَضِيْلَةُ الْأُلْفَةِ وَالْأُخُوَّةِ"),
       ("ulf2", "Persaudaraan, bab 2: Hak-hak sahabat", "حُقُوْقُ الْأُخُوَّةِ وَالصُّحْبَةِ"),
       ("ulf3", "Persaudaraan, bab 3: Hak muslim, tetangga, dan keluarga", "حَقُّ الْمُسْلِمِ وَالرَّحِمِ وَالْجِوَارِ"),
       ("uzl0", "'Uzlah: Muqaddimah", "كِتَابُ آدَابِ الْعُزْلَةِ"),
       ("uzl1", "'Uzlah, bab 1: Pendapat ulama dan alasannya", "نَقْلُ الْمَذَاهِبِ وَالْحُجَجِ"),
       ("uzl2", "'Uzlah, bab 2: Manfaat, bahaya, dan adabnya", "فَوَائِدُ الْعُزْلَةِ وَغَوَائِلُهَا"),
       ("saf0", "Safar: Muqaddimah", "كِتَابُ آدَابِ السَّفَرِ"),
       ("saf1", "Safar, bab 1: Manfaat dan niat safar", "فَوَائِدُ السَّفَرِ وَنِيَّتُهُ"),
       ("saf2", "Safar, bab 1: Adab musafir", "آدَابُ الْمُسَافِرِ"),
       ("saf3", "Safar, bab 2: Keringanan safar, kiblat, dan waktu shalat", "رُخَصُ السَّفَرِ وَأَدِلَّةُ الْقِبْلَةِ وَالْأَوْقَاتِ"),
       ("sam0", "Kitab Sama' dan Wajd: muqaddimah", "كِتَابُ آدَابِ السَّمَاعِ وَالْوَجْدِ"),
       ("sam1", "Sama', bab 1: Pendapat para ulama", "أَقَاوِيْلُ الْعُلَمَاءِ فِي السَّمَاعِ"),
       ("sam2", "Sama', bab 1: Dalil bolehnya dan sebab yang mengharamkan", "الدَّلِيْلُ عَلٰى إِبَاحَةِ السَّمَاعِ"),
       ("sam3", "Sama', bab 1: Dalil yang mengharamkan dan jawabannya", "حُجَجُ الْقَائِلِيْنَ بِالتَّحْرِيْمِ"),
       ("sam4", "Sama', bab 2: Memahami yang didengar", "الْمَقَامُ الْأَوَّلُ: الْفَهْمُ"),
       ("sam5", "Sama', bab 2: Wajd", "الْمَقَامُ الثَّانِيْ: الْوَجْدُ"),
       ("sam6", "Sama', bab 2: Adab mendengarkan", "الْمَقَامُ الثَّالِثُ: آدَابُ السَّمَاعِ"),
       ("akh0", "Akhlak Nabi: Pembukaan Kitab Adab Kehidupan dan Akhlak Kenabian", "خُطْبَةُ كِتَابِ آدَابِ الْمَعِيْشَةِ وَأَخْلَاقِ النُّبُوَّةِ"),
       ("akh1", "Akhlak Nabi: Didikan Allah kepada Nabi dengan Al-Qur'an", "بَيَانُ تَأْدِيْبِ اللهِ تَعَالٰى حَبِيْبَهُ مُحَمَّدًا بِالْقُرْآنِ"),
       ("akh2", "Akhlak Nabi: Himpunan keindahan akhlak beliau", "بَيَانُ جُمْلَةٍ مِنْ مَحَاسِنِ أَخْلَاقِهِ"),
       ("akh3", "Akhlak Nabi: Sebagian lain dari adab dan akhlak beliau", "بَيَانُ جُمْلَةٍ أُخْرٰى مِنْ آدَابِهِ وَأَخْلَاقِهِ"),
       ("akh4", "Akhlak Nabi: Cara bicara dan tertawa beliau", "بَيَانُ كَلَامِهِ وَضَحِكِهِ"),
       ("akh5", "Akhlak Nabi: Akhlak dan adab beliau dalam makan", "بَيَانُ أَخْلَاقِهِ وَآدَابِهِ فِي الطَّعَامِ"),
       ("akh6", "Akhlak Nabi: Akhlak dan adab beliau dalam berpakaian", "بَيَانُ آدَابِهِ وَأَخْلَاقِهِ فِي اللِّبَاسِ"),
       ("akh7", "Akhlak Nabi: Pemberian maaf beliau padahal mampu membalas", "بَيَانُ عَفْوِهِ مَعَ قُدْرَتِهِ"),
       ("akh8", "Akhlak Nabi: Sikap beliau memejamkan mata dari yang tidak disukai", "بَيَانُ إِغْضَائِهِ عَمَّا كَانَ يَكْرَهُهُ"),
       ("akh9", "Akhlak Nabi: Kedermawanan beliau", "بَيَانُ سَخَاوَتِهِ وَجُوْدِهِ"),
       ("akh10", "Akhlak Nabi: Keberanian beliau", "بَيَانُ شَجَاعَتِهِ"),
       ("akh11", "Akhlak Nabi: Kerendahan hati beliau", "بَيَانُ تَوَاضُعِهِ"),
       ("akh12", "Akhlak Nabi: Rupa dan bentuk tubuh beliau", "بَيَانُ صُوْرَتِهِ وَخِلْقَتِهِ"),
       ("akh13", "Akhlak Nabi: Mukjizat dan tanda kebenaran beliau", "بَيَانُ مُعْجِزَاتِهِ وَآيَاتِهِ الدَّالَّةِ عَلٰى صِدْقِهِ"),
       ("qlb0", "Kitab Keajaiban Hati: pembukaan", "كِتَابُ شَرْحِ عَجَائِبِ الْقَلْبِ"),
       ("qlb1", "Keajaiban Hati: Arti nafsu, ruh, hati, dan akal", "بَيَانُ مَعْنَى النَّفْسِ وَالرُّوْحِ وَالْقَلْبِ وَالْعَقْلِ"),
       ("qlb2", "Keajaiban Hati: Tentara hati", "بَيَانُ جُنُوْدِ الْقَلْبِ"),
       ("qlb3", "Keajaiban Hati: Perumpamaan hati dengan tentara batinnya", "بَيَانُ أَمْثِلَةِ الْقَلْبِ مَعَ جُنُوْدِهِ الْبَاطِنَةِ"),
       ("qlb4", "Keajaiban Hati: Kekhususan hati manusia", "بَيَانُ خَاصِّيَّةِ قَلْبِ الْإِنْسَانِ"),
       ("qlb5", "Keajaiban Hati: Kumpulan sifat hati", "بَيَانُ مَجَامِعِ أَوْصَافِ الْقَلْبِ وَأَمْثِلَتِهِ"),
       ("qlb6", "Keajaiban Hati: Perumpamaan hati terhadap ilmu", "بَيَانُ مَثَلِ الْقَلْبِ بِالْإِضَافَةِ إِلَى الْعُلُوْمِ"),
       ("qlb7", "Keajaiban Hati: Hati terhadap macam-macam ilmu", "بَيَانُ حَالِ الْقَلْبِ بِالْإِضَافَةِ إِلٰى أَقْسَامِ الْعُلُوْمِ"),
       ("qlb8", "Keajaiban Hati: Beda ilham dan belajar", "بَيَانُ الْفَرْقِ بَيْنَ الْإِلْهَامِ وَالتَّعَلُّمِ"),
       ("qlb9", "Keajaiban Hati: Beda dua kedudukan dengan perumpamaan", "بَيَانُ الْفَرْقِ بَيْنَ الْمَقَامَيْنِ بِمِثَالٍ مَحْسُوْسٍ"),
       ("qlb10", "Keajaiban Hati: Dalil bagi jalan ahli tasawuf", "بَيَانُ شَوَاهِدِ الشَّرْعِ عَلٰى صِحَّةِ طَرِيْقِ أَهْلِ التَّصَوُّفِ"),
       ("qlb11", "Keajaiban Hati: Waswas setan dan cara melawannya", "بَيَانُ تَسَلُّطِ الشَّيْطَانِ عَلَى الْقَلْبِ بِالْوَسْوَاسِ"),
       ("qlb12", "Keajaiban Hati: Pintu masuk setan ke hati", "بَيَانُ تَفْصِيْلِ مَدَاخِلِ الشَّيْطَانِ إِلَى الْقَلْبِ"),
       ("qlb13", "Keajaiban Hati: Bisikan hati yang dimaafkan dan yang dituntut", "بَيَانُ مَا يُؤَاخَذُ بِهِ الْعَبْدُ مِنْ وَسَاوِسِ الْقُلُوْبِ"),
       ("qlb14", "Keajaiban Hati: Apakah waswas terputus saat zikir", "بَيَانُ أَنَّ الْوَسْوَاسَ هَلْ يَنْقَطِعُ عِنْدَ الذِّكْرِ"),
       ("qlb15", "Keajaiban Hati: Hati yang berbolak-balik", "بَيَانُ سُرْعَةِ تَقَلُّبِ الْقَلْبِ"),
       ("rdh0", "Latihan Jiwa: pembukaan", "خُطْبَةُ كِتَابِ رِيَاضَةِ النَّفْسِ"),
       ("rdh1", "Latihan Jiwa: Keutamaan akhlak baik", "فَضِيْلَةُ حُسْنِ الْخُلُقِ وَمَذَمَّةُ سُوْءِ الْخُلُقِ"),
       ("rdh2", "Latihan Jiwa: Hakikat akhlak", "حَقِيْقَةُ حُسْنِ الْخُلُقِ وَسُوْءِ الْخُلُقِ"),
       ("rdh3", "Latihan Jiwa: Akhlak bisa diubah", "قَبُوْلُ الْأَخْلَاقِ لِلتَّغْيِيْرِ"),
       ("rdh4", "Latihan Jiwa: Sebab diperolehnya akhlak baik", "السَّبَبُ الَّذِيْ بِهِ يُنَالُ حُسْنُ الْخُلُقِ"),
       ("rdh5", "Latihan Jiwa: Cara memperbaiki akhlak", "تَفْصِيْلُ الطَّرِيْقِ إِلٰى تَهْذِيْبِ الْأَخْلَاقِ"),
       ("rdh6", "Latihan Jiwa: Tanda penyakit hati", "عَلَامَاتُ أَمْرَاضِ الْقُلُوْبِ"),
       ("rdh7", "Latihan Jiwa: Mengenal aib diri", "الطَّرِيْقُ الَّذِيْ يَعْرِفُ بِهِ الْإِنْسَانُ عُيُوْبَ نَفْسِهِ"),
       ("rdh8", "Latihan Jiwa: Meninggalkan syahwat", "شَوَاهِدُ النَّقْلِ فِيْ تَرْكِ الشَّهَوَاتِ"),
       ("rdh9", "Latihan Jiwa: Tanda akhlak yang baik", "عَلَامَاتُ حُسْنِ الْخُلُقِ"),
       ("rdh10", "Latihan Jiwa: Mendidik anak", "رِيَاضَةُ الصِّبْيَانِ"),
       ("rdh11", "Latihan Jiwa: Syarat iradah dan mujahadah", "شُرُوْطُ الْإِرَادَةِ وَمُقَدِّمَاتُ الْمُجَاهَدَةِ"),
       ("syh0", "Dua Syahwat: pembukaan", "خُطْبَةُ كِتَابِ كَسْرِ الشَّهْوَتَيْنِ"),
       ("syh1", "Dua Syahwat: keutamaan lapar", "فَضِيْلَةُ الْجُوْعِ وَذَمُّ الشِّبَعِ"),
       ("syh2", "Dua Syahwat: faedah lapar", "فَوَائِدُ الْجُوْعِ وَآفَاتُ الشِّبَعِ"),
       ("syh3", "Dua Syahwat: melatih perut", "طَرِيْقُ الرِّيَاضَةِ فِيْ كَسْرِ شَهْوَةِ الْبَطْنِ"),
       ("syh4", "Dua Syahwat: pertengahan", "اخْتِلَافُ حُكْمِ الْجُوْعِ وَفَضِيْلَتِهِ"),
       ("syh5", "Dua Syahwat: bahaya riya", "آفَةُ الرِّيَاءِ"),
       ("syh6", "Dua Syahwat: syahwat kemaluan", "الْقَوْلُ فِيْ شَهْوَةِ الْفَرْجِ"),
       ("syh7", "Dua Syahwat: menikah dan menjaga pandangan", "الْمُرِيْدُ وَالتَّزْوِيْجُ"),
       ("syh8", "Dua Syahwat: keutamaan menahan diri", "فَضِيْلَةُ مَنْ يُخَالِفُ شَهْوَةَ الْفَرْجِ وَالْعَيْنِ"),
       ("lsn0", 'Bahaya Lidah: Pembukaan Kitab Bahaya Lidah', 'خُطْبَةُ كِتَابِ آفَاتِ اللِّسَانِ'),
       ("lsn1", 'Bahaya Lidah: Besarnya Bahaya Lidah dan Keutamaan Diam', 'بَيَانُ عَظِيْمِ خَطَرِ اللِّسَانِ وَفَضِيْلَةِ الصَّمْتِ'),
       ("lsn2", 'Bahaya Lidah: Bencana Pertama: Bicara yang Tidak Berguna', 'الْآفَةُ الْأُوْلٰى: الْكَلَامُ فِيْمَا لَا يَعْنِيْكَ'),
       ("lsn3", 'Bahaya Lidah: Bencana Kedua: Berlebihan dalam Bicara', 'الْآفَةُ الثَّانِيَةُ: فُضُوْلُ الْكَلَامِ'),
       ("lsn4", 'Bahaya Lidah: Bencana Ketiga: Ikut Membicarakan Kebatilan', 'الْآفَةُ الثَّالِثَةُ: الْخَوْضُ فِي الْبَاطِلِ'),
       ("lsn5", 'Bahaya Lidah: Bencana Keempat: Berbantah dan Berdebat', 'الْآفَةُ الرَّابِعَةُ: الْمِرَاءُ وَالْجِدَالُ'),
       ("lsn6", 'Bahaya Lidah: Bencana Kelima: Pertengkaran', 'الْآفَةُ الْخَامِسَةُ: الْخُصُوْمَةُ'),
       ("lsn7", 'Bahaya Lidah: Bencana Keenam: Memfasih-fasihkan Ucapan', 'الْآفَةُ السَّادِسَةُ: التَّقَعُّرُ فِي الْكَلَامِ'),
       ("lsn8", 'Bahaya Lidah: Bencana Ketujuh: Ucapan Keji dan Caci Maki', 'الْآفَةُ السَّابِعَةُ: الْفُحْشُ وَالسَّبُّ وَبَذَاءَةُ اللِّسَانِ'),
       ("lsn9", 'Bahaya Lidah: Bencana Kedelapan: Melaknat', 'الْآفَةُ الثَّامِنَةُ: اللَّعْنُ'),
       ("lsn10", 'Bahaya Lidah: Bencana Kesembilan: Nyanyian dan Syair', 'الْآفَةُ التَّاسِعَةُ: الْغِنَاءُ وَالشِّعْرُ'),
       ("lsn11", 'Bahaya Lidah: Bencana Kesepuluh: Senda Gurau', 'الْآفَةُ الْعَاشِرَةُ: الْمُزَاحُ'),
       ("lsn12", 'Bahaya Lidah: Bencana Kesebelas: Mengejek dan Memperolok', 'الْآفَةُ الْحَادِيَةَ عَشْرَةَ: السُّخْرِيَةُ وَالِاسْتِهْزَاءُ'),
       ("lsn13", 'Bahaya Lidah: Bencana Kedua Belas: Membocorkan Rahasia', 'الْآفَةُ الثَّانِيَةَ عَشْرَةَ: إِفْشَاءُ السِّرِّ'),
       ("lsn14", 'Bahaya Lidah: Bencana Ketiga Belas: Janji Dusta', 'الْآفَةُ الثَّالِثَةَ عَشْرَةَ: الْوَعْدُ الْكَاذِبُ'),
       ("lsn15", 'Bahaya Lidah: Bencana Keempat Belas: Dusta dalam Ucapan dan Sumpah', 'الْآفَةُ الرَّابِعَةَ عَشْرَةَ: الْكَذِبُ فِي الْقَوْلِ وَالْيَمِيْنِ'),
       ("lsn16", 'Bahaya Lidah: Penjelasan tentang Dusta yang Diberi Keringanan', 'بَيَانُ مَا رُخِّصَ فِيْهِ مِنَ الْكَذِبِ'),
       ("lsn17", 'Bahaya Lidah: Penjelasan tentang Berhati-hati dari Berdusta dengan Kata Berkias', 'بَيَانُ الْحَذَرِ مِنَ الْكَذِبِ بِالْمَعَارِيْضِ'),
       ("lsn18", 'Bahaya Lidah: Bencana Kelima Belas: Ghibah dan Celaannya', 'الْآفَةُ الْخَامِسَةَ عَشْرَةَ: الْغِيْبَةُ'),
       ("lsn19", 'Bahaya Lidah: Penjelasan Arti Ghibah dan Batasannya', 'بَيَانُ مَعْنَى الْغِيْبَةِ وَحُدُوْدِهَا'),
       ("lsn20", 'Bahaya Lidah: Penjelasan bahwa Ghibah Tidak Terbatas pada Lisan', 'بَيَانُ أَنَّ الْغِيْبَةَ لَا تَقْتَصِرُ عَلَى اللِّسَانِ'),
       ("lsn21", 'Bahaya Lidah: Penjelasan Sebab-sebab yang Mendorong Ghibah', 'بَيَانُ الْأَسْبَابِ الْبَاعِثَةِ عَلَى الْغِيْبَةِ'),
       ("lsn22", 'Bahaya Lidah: Penjelasan Obat yang Mencegah Lisan dari Ghibah', 'بَيَانُ الْعِلَاجِ الَّذِيْ يَمْنَعُ اللِّسَانَ عَنِ الْغِيْبَةِ'),
       ("lsn23", 'Bahaya Lidah: Penjelasan Haramnya Ghibah dengan Hati', 'بَيَانُ تَحْرِيْمِ الْغِيْبَةِ بِالْقَلْبِ'),
       ("lsn24", 'Bahaya Lidah: Penjelasan Uzur yang Membolehkan Ghibah', 'بَيَانُ الْأَعْذَارِ الْمُرَخِّصَةِ فِي الْغِيْبَةِ'),
       ("lsn25", 'Bahaya Lidah: Penjelasan Kafarat Ghibah', 'بَيَانُ كَفَّارَةِ الْغِيْبَةِ'),
       ("lsn26", 'Bahaya Lidah: Bencana Keenam Belas: Namimah (Adu Domba)', 'الْآفَةُ السَّادِسَةَ عَشْرَةَ: النَّمِيْمَةُ'),
       ("lsn27", 'Bahaya Lidah: Penjelasan Batasan Namimah dan Kewajiban Menolaknya', 'بَيَانُ حَدِّ النَّمِيْمَةِ وَمَا يَجِبُ فِيْ رَدِّهَا'),
       ("lsn28", 'Bahaya Lidah: Bencana Ketujuh Belas: Ucapan Orang Bermuka Dua', 'الْآفَةُ السَّابِعَةَ عَشْرَةَ: كَلَامُ ذِي اللِّسَانَيْنِ'),
       ("lsn29", 'Bahaya Lidah: Bencana Kedelapan Belas: Pujian', 'الْآفَةُ الثَّامِنَةَ عَشْرَةَ: الْمَدْحُ'),
       ("lsn30", 'Bahaya Lidah: Penjelasan Kewajiban Orang yang Dipuji', 'بَيَانُ مَا عَلَى الْمَمْدُوْحِ'),
       ("lsn31", 'Bahaya Lidah: Bencana Kesembilan Belas: Lalai dari Kesalahan Halus dalam Ucapan', 'الْآفَةُ التَّاسِعَةَ عَشْرَةَ: الْغَفْلَةُ عَنْ دَقَائِقِ الْخَطَإِ فِيْ فَحْوَى الْكَلَامِ'),
       ("lsn32", 'Bahaya Lidah: Bencana Kedua Puluh: Orang Awam Bertanya tentang Sifat Allah', 'الْآفَةُ الْعِشْرُوْنَ: سُؤَالُ الْعَوَامِّ عَنْ صِفَاتِ اللهِ تَعَالٰى'),
       ('gdb0', 'Amarah dan Dengki: Pembukaan Kitab Amarah, Dendam, dan Dengki', 'خُطْبَةُ كِتَابِ ذَمِّ الْغَضَبِ وَالْحِقْدِ وَالْحَسَدِ'),
       ('gdb1', 'Amarah dan Dengki: Celaan terhadap Amarah', 'بَيَانُ ذَمِّ الْغَضَبِ'),
       ('gdb2', 'Amarah dan Dengki: Hakikat Amarah', 'بَيَانُ حَقِيْقَةِ الْغَضَبِ'),
       ('gdb3', 'Amarah dan Dengki: Apakah Amarah Bisa Dihilangkan', 'هَلْ يُمْكِنُ إِزَالَةُ الْغَضَبِ بِالرِّيَاضَةِ'),
       ('gdb4', 'Amarah dan Dengki: Sebab yang Membangkitkan Amarah', 'الْأَسْبَابُ الْمُهَيِّجَةُ لِلْغَضَبِ'),
       ('gdb5', 'Amarah dan Dengki: Obat Amarah saat Bergejolak', 'عِلَاجُ الْغَضَبِ بَعْدَ هَيَجَانِهِ'),
       ('gdb6', 'Amarah dan Dengki: Keutamaan Menahan Geram', 'فَضِيْلَةُ كَظْمِ الْغَيْظِ'),
       ('gdb7', 'Amarah dan Dengki: Keutamaan Santun', 'فَضِيْلَةُ الْحِلْمِ'),
       ('gdb8', 'Amarah dan Dengki: Batas Ucapan untuk Membela Diri', 'الْقَدْرُ الَّذِيْ يَجُوْزُ الِانْتِصَارُ بِهِ مِنَ الْكَلَامِ'),
       ('gdb9', 'Amarah dan Dengki: Dendam dan Akibatnya', 'مَعْنَى الْحِقْدِ وَنَتَائِجُهُ'),
       ('gdb10', 'Amarah dan Dengki: Memaafkan dan Berbuat Baik', 'فَضِيْلَةُ الْعَفْوِ وَالْإِحْسَانِ'),
       ('gdb11', 'Amarah dan Dengki: Lemah Lembut', 'فَضِيْلَةُ الرِّفْقِ'),
       ('gdb12', 'Amarah dan Dengki: Celaan terhadap Dengki', 'بَيَانُ ذَمِّ الْحَسَدِ'),
       ('gdb13', 'Amarah dan Dengki: Hakikat, Hukum, dan Tingkat Dengki', 'بَيَانُ حَقِيْقَةِ الْحَسَدِ وَحُكْمِهِ وَمَرَاتِبِهِ'),
       ('gdb14', 'Amarah dan Dengki: Sebab-sebab Dengki', 'بَيَانُ أَسْبَابِ الْحَسَدِ'),
       ('gdb15', 'Amarah dan Dengki: Mengapa Dengki Banyak di Antara yang Sebanding', 'سَبَبُ كَثْرَةِ الْحَسَدِ بَيْنَ الْأَمْثَالِ'),
       ('gdb16', 'Amarah dan Dengki: Obat Dengki: Ilmu', 'دَوَاءُ الْحَسَدِ بِالْعِلْمِ'),
       ('gdb17', 'Amarah dan Dengki: Obat Dengki: Amal', 'دَوَاءُ الْحَسَدِ بِالْعَمَلِ'),
       ('gdb18', 'Amarah dan Dengki: Batas Wajib Menolak Dengki', 'الْقَدْرُ الْوَاجِبُ فِيْ نَفْيِ الْحَسَدِ'),
       ('dny0', 'Celaan Dunia: Pembukaan Kitab', 'خُطْبَةُ كِتَابِ ذَمِّ الدُّنْيَا'),
       ('dny1', 'Celaan Dunia: Celaan terhadap Dunia', 'بَيَانُ ذَمِّ الدُّنْيَا'),
       ('dny2', 'Celaan Dunia: Nasihat tentang Dunia', 'بَيَانُ الْمَوَاعِظِ فِيْ ذَمِّ الدُّنْيَا'),
       ('dny3', 'Celaan Dunia: Perumpamaan Dunia', 'بَيَانُ صِفَةِ الدُّنْيَا بِالْأَمْثِلَةِ'),
       ('dny4', 'Celaan Dunia: Hakikat Dunia bagi Hamba', 'بَيَانُ حَقِيْقَةِ الدُّنْيَا فِيْ حَقِّ الْعَبْدِ'),
       ('dny5', 'Celaan Dunia: Hakikat Dunia dan Kesibukannya', 'بَيَانُ حَقِيْقَةِ الدُّنْيَا فِيْ نَفْسِهَا وَأَشْغَالِهَا'),
       ("bkh0", "Cinta Harta dan Kikir: Pembukaan", "خُطْبَةُ الْكِتَابِ"),
       ("bkh1", "Cinta Harta dan Kikir: Celaan Harta", "ذَمُّ الْمَالِ"),
       ("bkh2", "Cinta Harta dan Kikir: Pujian Harta", "مَدْحُ الْمَالِ"),
       ("bkh3", "Cinta Harta dan Kikir: Bahaya dan Manfaat Harta", "آفَاتُ الْمَالِ وَفَوَائِدُهُ"),
       ("bkh4", "Cinta Harta dan Kikir: Rakus dan Qana'ah", "ذَمُّ الْحِرْصِ وَمَدْحُ الْقَنَاعَةِ"),
       ("bkh5", "Cinta Harta dan Kikir: Obat Tamak", "عِلَاجُ الْحِرْصِ وَالطَّمَعِ"),
       ("bkh6", "Cinta Harta dan Kikir: Keutamaan Kedermawanan", "فَضِيْلَةُ السَّخَاءِ"),
       ("bkh7", "Cinta Harta dan Kikir: Celaan Kikir", "ذَمُّ الْبُخْلِ"),
       ("bkh8", "Cinta Harta dan Kikir: Itsar", "الْإِيْثَارُ وَفَضْلُهُ"),
       ("bkh9", "Cinta Harta dan Kikir: Batas Dermawan dan Kikir", "حَدُّ السَّخَاءِ وَالْبُخْلِ"),
       ("bkh10", "Cinta Harta dan Kikir: Obat Kikir", "عِلَاجُ الْبُخْلِ"),
       ("bkh11", "Cinta Harta dan Kikir: Tugas terhadap Harta", "وَظَائِفُ الْعَبْدِ فِيْ مَالِهِ"),
       ("bkh12", "Cinta Harta dan Kikir: Celaan Kekayaan dan Pujian Kefakiran", "ذَمُّ الْغِنٰى وَمَدْحُ الْفَقْرِ")]
d = {"id": "ihya", "judul": "Ihya' Ulumiddin", "ar": "إِحْيَاءُ عُلُوْمِ الدِّيْنِ", "satuan": "Halaman", "bagian": [{"id": i, "j": j, "ar": a, "fasal": [f["n"] for f in fasal if f["b"] == i]} for i, j, a in BAG if any(f["b"] == i for f in fasal)],
     "fasal": [{k: v for k, v in f.items() if k != "b"} for f in fasal]}
OUT = os.path.join(D, "../../../src/kitab_ihya.js")
open(OUT, "w", encoding="utf-8").write("""// Ihya' 'Ulumiddin — Imam Al-Ghazali (w. 505 H). Muqaddimah dan Kitab al-'Ilm (bertahap).
// Teks: korpus OpenITI (0505Ghazali.IhyaCulumDin.Shamela0009472-ara1); derajat hadits dari takhrij Al-'Iraqi dalam cetakan yang sama; ayat dari Mushaf Standar Indonesia (Kemenag).
// Harakat & terjemah disusun dengan bantuan AI, perlu dicek kembali. Dibangun: python3 tools/kitab/ihya/rakit.py
export const IHYA = """ + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("ukuran", os.path.getsize(OUT) // 1024, "KB")
