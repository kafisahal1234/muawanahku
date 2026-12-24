# Menambah bagian Al-Amtsilah At-Tashrifiyah: bina' selain shahih, majhul, nahi, dan isim. Jalankan sekali dari akar repo.
import json
p = "src/kitab_tashrif.js"
s = open(p, encoding="utf8").read()
i = s.index("export const TASHRIF = ") + len("export const TASHRIF = ")
d = json.loads(s[i:].rstrip().rstrip(";"))
assert len(d["fasal"]) == 7, "sudah pernah ditambahkan"
U = " Urutan: Fi'il madhi, mudhari', mashdar, mashdar mim, isim fa'il, isim maf'ul, fi'il amar, fi'il nahi, isim zaman, isim makan, isim alat."
def ist(wazan, bentuk, arti):
    b = [x.strip() for x in bentuk.split("|")]
    assert len(b) == 11, (wazan, len(b))
    b[4] = "فَهُوَ " + b[4]; b[5] = "وَذَاكَ " + b[5]; b[3] = "وَ" + b[3]
    return {"ar": wazan + " : " + " - ".join(b), "tr": arti + U}
def baris(*r): return [{"ar": a, "tr": t} for a, t in r]
baru = []  # (id, judul, arab, [fasal (judul, arab, isi)])
baru.append(("f7", "Bina' mudha'af dan mahmuz", "الْمُضَاعَفُ وَالْمَهْمُوزُ", [
 ist("مُضَاعَفٌ", "مَدَّ|يَمُدُّ|مَدًّا|مَمَدًّا|مَادٌّ|مَمْدُوْدٌ|مُدَّ|لَا تَمُدَّ|مَمَدٌّ|مَمَدٌّ|مِمَدٌّ", "Mudha'af: memanjangkan. Huruf 'ain dan lam sama lalu di-idgham-kan. Amarnya boleh juga اُمْدُدْ."),
 ist("مَهْمُوْزُ الْفَاءِ", "أَمَلَ|يَأْمُلُ|أَمْلًا|مَأْمَلًا|آمِلٌ|مَأْمُوْلٌ|أُوْمُلْ|لَا تَأْمُلْ|مَأْمَلٌ|مَأْمَلٌ|مِئْمَلٌ", "Mahmuz fa': mengharap."),
 ist("مَهْمُوْزُ الْعَيْنِ", "سَأَلَ|يَسْأَلُ|سُؤَالًا|مَسْأَلًا|سَائِلٌ|مَسْئُوْلٌ|اِسْأَلْ|لَا تَسْأَلْ|مَسْأَلٌ|مَسْأَلٌ|مِسْأَلٌ", "Mahmuz 'ain: bertanya. Amarnya boleh juga سَلْ."),
 ist("مَهْمُوْزُ اللَّامِ", "قَرَأَ|يَقْرَأُ|قِرَاءَةً|مَقْرَأً|قَارِئٌ|مَقْرُوْءٌ|اِقْرَأْ|لَا تَقْرَأْ|مَقْرَأٌ|مَقْرَأٌ|مِقْرَأٌ", "Mahmuz lam: membaca."),
]))
baru.append(("f8", "Bina' mitsal dan ajwaf", "الْمِثَالُ وَالْأَجْوَفُ", [
 ist("مِثَالٌ وَاوِيٌّ", "وَعَدَ|يَعِدُ|وَعْدًا|مَوْعِدًا|وَاعِدٌ|مَوْعُوْدٌ|عِدْ|لَا تَعِدْ|مَوْعِدٌ|مَوْعِدٌ|مِيْعَدٌ", "Mitsal wawi: berjanji. Wawu dibuang pada mudhari', amar, dan nahi."),
 ist("مِثَالٌ يَائِيٌّ", "يَسَرَ|يَيْسِرُ|يَسْرًا|مَيْسِرًا|يَاسِرٌ|مَيْسُوْرٌ|اِيْسِرْ|لَا تَيْسِرْ|مَيْسِرٌ|مَيْسِرٌ|مِيْسَرٌ", "Mitsal ya'i: mudah. Ya' tetap ada."),
 ist("أَجْوَفُ وَاوِيٌّ", "صَانَ|يَصُوْنُ|صَوْنًا|مَصَانًا|صَائِنٌ|مَصُوْنٌ|صُنْ|لَا تَصُنْ|مَصَانٌ|مَصَانٌ|مِصْوَنٌ", "Ajwaf wawi: menjaga. Asal صَانَ adalah صَوَنَ."),
 ist("أَجْوَفُ يَائِيٌّ", "بَاعَ|يَبِيْعُ|بَيْعًا|مَبَاعًا|بَائِعٌ|مَبِيْعٌ|بِعْ|لَا تَبِعْ|مَبِيْعٌ|مَبِيْعٌ|مِبْيَعٌ", "Ajwaf ya'i: menjual. Asal بَاعَ adalah بَيَعَ."),
]))
baru.append(("f9", "Bina' naqish dan lafif", "النَّاقِصُ وَاللَّفِيفُ", [
 ist("نَاقِصٌ وَاوِيٌّ", "غَزَا|يَغْزُو|غَزْوًا|مَغْزًى|غَازٍ|مَغْزُوٌّ|اُغْزُ|لَا تَغْزُ|مَغْزًى|مَغْزًى|مِغْزًى", "Naqish wawi: berperang. Asal غَزَا adalah غَزَوَ."),
 ist("نَاقِصٌ يَائِيٌّ", "رَمَى|يَرْمِي|رَمْيًا|مَرْمًى|رَامٍ|مَرْمِيٌّ|اِرْمِ|لَا تَرْمِ|مَرْمًى|مَرْمًى|مِرْمًى", "Naqish ya'i: melempar."),
 ist("لَفِيْفٌ مَفْرُوْقٌ", "وَقَى|يَقِي|وِقَايَةً|مَوْقًى|وَاقٍ|مَوْقِيٌّ|قِ|لَا تَقِ|مَوْقًى|مَوْقًى|مِيْقًى", "Lafif mafruq: menjaga. Huruf 'illat-nya terpisah; amarnya tinggal satu huruf."),
 ist("لَفِيْفٌ مَقْرُوْنٌ", "طَوَى|يَطْوِي|طَيًّا|مَطْوًى|طَاوٍ|مَطْوِيٌّ|اِطْوِ|لَا تَطْوِ|مَطْوًى|مَطْوًى|مِطْوًى", "Lafif maqrun: melipat. Huruf 'illat-nya berdampingan."),
]))
G = [("هُوَ","dia (lk)"),("هُمَا","mereka berdua (lk)"),("هُمْ","mereka (lk)"),("هِيَ","dia (pr)"),("هُمَا","mereka berdua (pr)"),("هُنَّ","mereka (pr)"),("أَنْتَ","engkau (lk)"),("أَنْتُمَا","kalian berdua (lk)"),("أَنْتُمْ","kalian (lk)"),("أَنْتِ","engkau (pr)"),("أَنْتُمَا","kalian berdua (pr)"),("أَنْتُنَّ","kalian (pr)"),("أَنَا","saya"),("نَحْنُ","kami")]
def lughawi(bentuk, g=G):
    b = bentuk.split("|"); assert len(b) == len(g), (bentuk, len(b))
    return [{"ar": a + " : " + f, "tr": t} for (a, t), f in zip(g, b)]
baru.append(("f10", "Tashrif lughawi: majhul dan nahi", "تَصْرِيفٌ لُغَوِيٌّ: الْمَجْهُولُ وَالنَّهْيُ", [
 ("Fi'il madhi majhul (ditolong)", "الْمَاضِي الْمَجْهُولُ", lughawi("نُصِرَ|نُصِرَا|نُصِرُوْا|نُصِرَتْ|نُصِرَتَا|نُصِرْنَ|نُصِرْتَ|نُصِرْتُمَا|نُصِرْتُمْ|نُصِرْتِ|نُصِرْتُمَا|نُصِرْتُنَّ|نُصِرْتُ|نُصِرْنَا")),
 ("Fi'il mudhari' majhul (sedang ditolong)", "الْمُضَارِعُ الْمَجْهُولُ", lughawi("يُنْصَرُ|يُنْصَرَانِ|يُنْصَرُوْنَ|تُنْصَرُ|تُنْصَرَانِ|يُنْصَرْنَ|تُنْصَرُ|تُنْصَرَانِ|تُنْصَرُوْنَ|تُنْصَرِيْنَ|تُنْصَرَانِ|تُنْصَرْنَ|أُنْصَرُ|نُنْصَرُ")),
 ("Fi'il nahi (jangan menolong)", "فِعْلُ النَّهْيِ", lughawi("لَا تَنْصُرْ|لَا تَنْصُرَا|لَا تَنْصُرُوْا|لَا تَنْصُرِيْ|لَا تَنْصُرَا|لَا تَنْصُرْنَ", G[6:12])),
]))
baru.append(("f11", "Tashrif lughawi: isim", "تَصْرِيفٌ لُغَوِيٌّ: الْأَسْمَاءُ", [
 ("Isim fa'il (yang menolong)", "اِسْمُ الْفَاعِلِ", baris(("نَاصِرٌ","seorang (lk)"),("نَاصِرَانِ","dua orang (lk)"),("نَاصِرُوْنَ","banyak (lk), jamak salim"),("نُصَّارٌ","banyak (lk), jamak taksir"),("نُصَّرٌ","banyak (lk), jamak taksir"),("نَصَرَةٌ","banyak (lk), jamak taksir"),("نَاصِرَةٌ","seorang (pr)"),("نَاصِرَتَانِ","dua orang (pr)"),("نَاصِرَاتٌ","banyak (pr), jamak salim"),("نَوَاصِرُ","banyak (pr), jamak taksir"))),
 ("Isim maf'ul (yang ditolong)", "اِسْمُ الْمَفْعُولِ", baris(("مَنْصُوْرٌ","seorang (lk)"),("مَنْصُوْرَانِ","dua orang (lk)"),("مَنْصُوْرُوْنَ","banyak (lk)"),("مَنْصُوْرَةٌ","seorang (pr)"),("مَنْصُوْرَتَانِ","dua orang (pr)"),("مَنْصُوْرَاتٌ","banyak (pr)"),("مَنَاصِيْرُ","jamak taksir"))),
 ("Isim zaman dan makan (waktu atau tempat menolong)", "اِسْمَا الزَّمَانِ وَالْمَكَانِ", baris(("مَنْصَرٌ","satu"),("مَنْصَرَانِ","dua"),("مَنَاصِرُ","banyak"))),
 ("Isim alat (alat menolong)", "اِسْمُ الْآلَةِ", baris(("مِنْصَرٌ","satu"),("مِنْصَرَانِ","dua"),("مَنَاصِرُ","banyak"))),
]))
for bid, j, ar, isi in baru:
    ns = []
    fasal = isi if isinstance(isi[0], tuple) else [(j, ar, isi)]
    for fj, far, fisi in fasal:
        ns.append(len(d["fasal"])); d["fasal"].append({"n": ns[-1], "j": fj, "ar": far, "isi": fisi})
    d["bagian"].append({"id": bid, "j": j, "ar": ar, "fasal": ns})
open(p, "w", encoding="utf8").write(s[:i] + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(d["bagian"]), "bagian,", len(d["fasal"]), "halaman,", sum(len(f["isi"]) for f in d["fasal"]), "baris")
