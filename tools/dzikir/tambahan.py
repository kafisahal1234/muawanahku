# Tambahan doa, wirid, dan kalam (nasihat ulama) dari kitab di aplikasi. Dipanggil dari dari_kitab.py.
# Tiap baris menunjuk paragraf kitab (fasal.blok) dan batas awal … akhir lafaznya (tanpa harakat); teks Arab yang dipakai =
# potongan PERSIS dari paragraf itu, artinya = potongan terjemah paragraf yang sama. Kitab Ihya' hanya dibaca, tidak diubah.
# arti: angka = kutipan "…" ke-n di terjemah; None = seluruh terjemah; (awal, akhir) = potongan.
import json, re, subprocess

NAMA = {"hidayah": ("Bidayatul Hidayah", "Imam Al-Ghazali"), "ihya": ("Ihya' 'Ulumiddin", "Imam Al-Ghazali"), "kasyifah": ("Kasyifatus Saja", "Syaikh Nawawi Al-Bantani"),
  "tibyan": ("At-Tibyan", "Imam An-Nawawi"), "talim": ("Ta'limul Muta'allim", "Az-Zarnuji"), "ayyuhal": ("Ayyuhal Walad", "Imam Al-Ghazali"), "nashaih": ("Nashaihul 'Ibad", "Syaikh Nawawi Al-Bantani"),
  "adabdunya": ("Adabud Dunya wad Din", "Al-Mawardi"), "fathulqarib": ("Fathul Qarib", "Ibnu Qasim Al-Ghazzi"), "nawabigh": ("Nawabighul Kalim", "Az-Zamakhsyari"), "hikam": ("Al-Hikam", "Ibnu 'Athaillah"),
  "minhajul": ("Minhajul 'Abidin", "Imam Al-Ghazali")}
WDH = "Dituntunkan Imam Al-Ghazali dalam Bidayatul Hidayah sebagai adab wudhu, bukan syarat sahnya."
# (kategori, kitab, fasal.blok, judul, awal, akhir, arti, kata kunci pencarian, keterangan)
DOA = [
 ("keseharian","hidayah","2.0","Bangun tidur di pagi hari (lengkap)","الحمد لله الذي احيانا","وشر ما فيه",0,"bangun pagi subuh awal hari memulai hari",""),
 ("keseharian","hidayah","3.2","Keluar kamar mandi (lengkap)","غفرانك","ينفعني",0,"toilet wc kamar mandi bab buang air",""),
 ("keseharian","hidayah","3.7","Sesudah istinja (cebok)","اللهم طهر","الفواحش",0,"cebok istinja toilet wc zina maksiat",""),
 ("keseharian","hidayah","6.4","Berjalan menuju masjid","اللهم اني اسالك بحق","الا انت",0,"berangkat pergi ke masjid jamaah",""),
 ("keseharian","hidayah","10.5","Sebelum tidur (lengkap)","باسمك ربي","فتستجيب لي",0,"tidur malam ngantuk tahajud ingin bangun malam",""),
 ("wudhu","hidayah","4.1","Memulai wudhu","بسم الله","يحضرون",0,"mulai wudhu setan",WDH),
 ("wudhu","hidayah","4.2","Membasuh telapak tangan","اللهم اني","والهلكة",0,"wudhu tangan sial",WDH),
 ("wudhu","hidayah","4.4","Berkumur","اللهم اعني","وفي الاخرة",0,"wudhu kumur mulut",WDH),
 ("wudhu","hidayah","4.5","Menghirup air ke hidung","اللهم ارحني","عني راض",0,"wudhu hidung istinsyaq",WDH),
 ("wudhu","hidayah","4.5","Mengeluarkan air dari hidung","اللهم اني اعوذ","وسوء الدار",1,"wudhu hidung istintsar",WDH),
 ("wudhu","hidayah","4.6","Membasuh wajah","اللهم بيض","اعدائك",0,"wudhu muka wajah",WDH),
 ("wudhu","hidayah","4.7","Membasuh tangan kanan","اعطني كتابي","يسيرا",0,"wudhu tangan kanan",WDH),
 ("wudhu","hidayah","4.7","Membasuh tangan kiri","اللهم اني اعوذ","ظهري",1,"wudhu tangan kiri",WDH),
 ("wudhu","hidayah","4.8","Mengusap kepala","اللهم غشني","على النار",0,"wudhu kepala rambut",WDH),
 ("wudhu","hidayah","4.9","Mengusap telinga","اللهم اجعلني","مع الابرار",0,"wudhu telinga kuping",WDH),
 ("wudhu","hidayah","4.10","Mengusap leher","اللهم فك","والاغلال",0,"wudhu leher",WDH),
 ("wudhu","hidayah","4.11","Membasuh kaki kanan","اللهم ثبت","الصالحين",0,"wudhu kaki kanan",WDH),
 ("wudhu","hidayah","4.11","Membasuh kaki kiri","اللهم اني اعوذ","والمشركين",1,"wudhu kaki kiri",WDH),
 ("wudhu","hidayah","4.12","Selesai wudhu (lengkap)","اشهد ان","واصيلا",0,"sesudah wudhu",""),
 ("waktu","hidayah","7.3","Sesudah adzan Subuh","اللهم اني اسالك عند","يا ارحم الراحمين",7,"adzan azan subuh",""),
 ("mustajab","hidayah","7.3","Doa yang diwasiatkan kepada Fathimah","يا حي يا قيوم","به الصالحين",10,"pagi urusan fatimah perbaiki urusan",""),
 ("para-nabi","hidayah","7.3","Doa Nabi 'Isa di waktu pagi","اللهم اني اصبحت لا","لا يرحمني",11,"nabi isa pagi musuh pemimpin zalim",""),
 ("diri","ihya","514.2","Mohon karunia, rahmat, dan keberkahan","اللهم اهدني","بركاتك",("Ya Allah, tunjukilah","keberkahan-Mu."),"berkah akhirat hidayah",""),
 ("tolak-bala","ihya","516.1","Cukuplah Allah untuk segala urusanku","","",None,"dizalimi teraniaya difitnah musuh takut mati utang hisab hasbiyallah dibully",""),
 ("diri","ihya","520.4","Mohon hidup yang terbaik","","",None,"putus asa ingin mati adil hemat takut Allah",""),
 ("waktu","ihya","521.1","Mohon hari yang baik sejak awal sampai akhir","","",0,"awal hari memulai hari kerja sekolah lancar sukses",""),
 ("rumah-tangga","ihya","522.7","Untuk kedua orang tua dan kaum muslimin","","",0,"orang tua ayah ibu bapak mama papa almarhum",""),
 ("tolak-bala","ihya","523.4","Berlindung dari jatuh, tenggelam, dan tertimpa","","",0,"kecelakaan tabrakan tenggelam banjir gempa runtuh longsor musibah selamat",""),
 ("tolak-bala","ihya","523.7","Berlindung dari tetangga yang buruk","اللهم اني اعوذ بك من جار","يتحول",("Ya Allah, aku berlindung kepada-Mu dari tetangga","berpindah-pindah."),"tetangga lingkungan rumah kos kontrakan",""),
 ("tolak-bala","ihya","525.4","Ketika merasa ada pertanda sial","اللهم لا ياتي","الا بالله",0,"firasat sial pamali apes nasib buruk takhayul primbon",""),
 ("sedih","ihya","526.2","Ketika marah","اللهم اغفر","الرجيم",0,"marah emosi kesal jengkel dongkol sabar",""),
 ("sedih","ihya","526.6","Ketika ditimpa kesusahan","اللهم اني عبدك","وهمي",0,"galau sedih gelisah cemas stres depresi susah hati",""),
 ("kesehatan","ihya","526.9","Ketika badan terasa sakit","اعوذ بعزة","واحاذر",1,"nyeri pegal sakit kepala sakit perut sakit gigi meriang",""),
 ("diri","kasyifah","27.4","Doa taubat seorang hamba","الهي عبدك","رؤوف رحيم",0,"taubat tobat dosa menyesal maksiat hijrah kembali",""),
 ("kematian","kasyifah","104.2","Sholat jenazah anak kecil","اللهم اجعله فرطا","اجره",0,"jenazah anak bayi meninggal keguguran",""),
 ("koleksi:sholawat","kasyifah","72.2","Shalawat Ibrahimiyah dengan 'sayyidina'","اللهم صل على سيدنا","حميد مجيد",0,"sholawat ibrahimiyah tahiyat akhir sayyidina",""),
 ("ilmu","tibyan","19.0","Doa murid untuk gurunya","اللهم استر","علمه مني",1,"guru ustadz ustadzah kiai dosen berkah ilmu adab murid",""),
 ("baca-quran","tibyan","87.1","Doa khatam Al-Qur'an pilihan An-Nawawi","اللهم اصلح","ورحمتك",("Ya Allah, perbaikilah hati",""),"khatam tamat quran khataman",""),
 ("mustajab","tibyan","87.3","Untuk kaum muslimin","","",None,"umat islam palestina negeri aman harga murah",""),
 ("mustajab","ayyuhal","31.0","Doa Imam Al-Ghazali sesudah sholat","اللهم اني اسالك من","الظالمين",0,"sesudah sholat nikmat umur berkah husnul khatimah",""),
 ("sedih","nashaih","8.2","Mengadu hanya kepada Allah","اللهم لك الحمد","العلي العظيم",("Ya Allah, bagi-Mu segala puji","Mahaagung."),"curhat mengeluh mengadu susah ekonomi nabi musa",""),
 ("sedih","nashaih","17.2","Mohon jiwa yang tenang","اللهم اني اسالك نفسا","بعطائك",5,"tenang gelisah overthinking cemas ridha qanaah insomnia",""),
 ("diri","adabdunya","106.11","Ketika dipuji orang","اللهم انت اعلم","يقولون",0,"dipuji pujian ujub sombong riya abu bakar",""),
 ("waktu","fathulqarib","156.1","Menyembelih kurban","اللهم هذه منك","فتقبل",("Ya Allah, ini dari-Mu","maka terimalah"),"qurban kurban idul adha menyembelih kambing sapi",""),
]
# dari kumpulan hadits: (kategori, r/b, nomor, judul, kata kunci)
HADITS = [
 ("keseharian","r",82,"Keluar rumah: berlindung dari tersesat","keluar rumah berangkat pergi kerja sekolah"),
 ("diri","r",75,"Berserah diri kepada Allah","tawakal pasrah berserah"),
 ("mustajab","r",833,"Doa Nabi ﷺ di penghujung majelis","rapat pengajian majelis"),
 ("kematian","r",935,"Sholat jenazah: ampuni dan rahmati","jenazah mayit"),
 ("kematian","r",936,"Sholat jenazah: yang hidup dan yang wafat","jenazah mayit"),
 ("perjalanan","r",983,"Ketika malam tiba di perjalanan","kemalaman bermalam camping kemah hutan gunung"),
 ("waktu","b",510,"Ketika angin bertiup: jadikan rahmat","angin kencang badai puting beliung"),
 ("diri","b",1537,"Mohon akhlak yang baik","akhlak sopan baik budi"),
]
SEPULUH = ["لا اله الا الله وحده|كل شيء قدير","لا اله الا الله الملك|المبين","لا اله الا الله الواحد|الغفار","سبحان الله والحمد لله ولا اله الا الله|العلي العظيم","سبوح قدوس|والروح","سبحان الله وبحمده سبحان الله العظيم|","استغفر الله العظيم الذي|والمغفرة","اللهم لا مانع|منك الجد","اللهم صل على محمد وعلى ال محمد وصحبه|وسلم","بسم الله الذي لا يضر|السميع العليم"]
NM = ["Tahlil","Raja Yang Mahabenar","Maha Esa lagi Maha Perkasa","Tasbih, tahmid, tahlil, takbir","Mahasuci lagi Mahakudus","Dua kalimat tasbih","Istighfar","Tidak ada yang menghalangi pemberian Allah","Shalawat","Dengan nama Allah"]
WIRID = [
 ("sepuluh","Sepuluh Kalimat Dzikir Pagi","Bidayatul Hidayah · sesudah Subuh, masing-masing 10×",[("hidayah","7.3",NM[i],*SEPULUH[i].split("|"),12+i,10) for i in range(10)]),
 ("rezeki","Wirid Pembuka Rezeki","Ta'limul Muta'allim",[
   ("talim","47.0","Tasbih dan istighfar sejak fajar","سبحان الله العظيم","واتوب اليه","Mahasuci Allah Yang Mahaagung, Mahasuci Allah dan dengan memuji-Nya; aku memohon ampun kepada Allah dan bertobat kepada-Nya.",100),
   ("talim","47.0","Pagi dan petang","لا اله الا الله الملك","المبين","Tidak ada Tuhan selain Allah, Raja Yang Mahabenar lagi Maha Menjelaskan.",100),
   ("talim","47.0","Sesudah Subuh dan Maghrib","الحمد لله وسبحان الله","الا الله","Segala puji bagi Allah, Mahasuci Allah, dan tidak ada Tuhan selain Allah.",33),
   ("talim","47.0","Diperbanyak setiap waktu","لا حول ولا قوة","العلي العظيم","Tidak ada daya dan kekuatan kecuali dengan pertolongan Allah Yang Mahatinggi lagi Mahaagung.",1),
   ("talim","47.1","Khusus hari Jumat","اللهم اغنني","سواك",("Ya Allah, cukupkanlah","kepada selain-Mu"),70)]),
]
# kalam per tema: kitab + fasal.blok
KALAM = [
 ("ilmu","Ilmu & belajar","nawabigh 3.6 4.8 6.5 6.9 6.20 9.20 10.20; talim 2.2 2.3 6.2 17.4 18.1 19.1 19.2 19.4 20.2 21.13 22.7 25.5 25.6 39.2 42.2; hidayah 8.15"),
 ("hati","Hati & keikhlasan","hikam 0.0 0.4 0.9 1.1 2.6 3.1 4.7 14.1 14.3 15.9 16.0 19.1 20.5; nawabigh 7.6 7.12 11.13 11.17; hidayah 11.1"),
 ("amal","Amal & waktu","hikam 1.7 7.5 11.3 11.8 19.2 25.8 26.0; nawabigh 1.12 1.19 3.1 4.19 10.0 10.8 12.0; talim 21.3 21.4"),
 ("lisan","Menjaga lisan","nawabigh 2.9 2.21 2.23 3.23 7.4 9.1 9.8 11.3; talim 46.3 46.5 46.6"),
 ("akhlak","Akhlak & keluarga","nawabigh 1.7 1.14 1.16 2.11 2.19 4.0 4.12 5.3 5.18 6.13 7.19 9.9 11.6; talim 7.1 10.5 37.4; adabdunya 23.2 113.3"),
 ("sahabat","Teman & persaudaraan","nawabigh 3.3 4.14 8.0 8.23 9.14 10.7; hikam 4.2 4.3; talim 11.1 11.2 11.4; ayyuhal 25.1; adabdunya 174.1"),
 ("sabar","Sabar, syukur & takdir","hikam 0.2 0.5 2.3 2.4 3.8 6.3 10.4 10.8 14.7 22.4; nawabigh 4.24; adabdunya 39.5"),
 ("dunia","Dunia & hawa nafsu","hikam 5.9 6.1 8.5; nawabigh 3.22; talim 6.6; adabdunya 58.16 100.31; hidayah 28.4"),
]

HRK = "\u064b-\u065f\u0670\u06d6-\u06ed\u0640"
def polos(t): return re.sub(f"[{HRK}]", "", t).translate(str.maketrans("أإآٱ", "اااا"))
def inti(w): return re.sub(r"[^\u0621-\u064a]", "", polos(w))
def potong(ar, awal, akhir):
    if not awal: return ar.strip()
    m = [(x.start(), x.end(), inti(x[0])) for x in re.finditer(r"\S+", ar)]; m = [x for x in m if x[2]]
    def cari(teks, mulai):
        w = [inti(x) for x in teks.split()]
        for i in range(mulai, len(m) - len(w) + 1):
            if all(m[i + j][2] == w[j] for j in range(len(w))): return i, i + len(w)
        raise SystemExit(f"tidak ketemu: {teks!r} di {polos(ar)[:80]}")
    a, b = cari(awal, 0)
    if akhir: b = cari(akhir, a)[1]
    return re.sub(r"[)»\"؛،:. ]+$", "", ar[m[a][0]:m[b - 1][1]]).strip("(«\" ")
def muat():
    js = "const o={};for(const k of %s){const m=await import(process.cwd()+'/src/kitab_'+k+'.js');for(const v of Object.values(m))if(v&&v.fasal)o[k]=v}process.stdout.write(JSON.stringify(o))" % json.dumps(list(NAMA))
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, check=True).stdout)
def besar(t): return t[:1].upper() + t[1:]
def susun(cariHadits):
    K = muat()
    def ambil(k, z):
        n, i = map(int, z.split(".")); f = next(x for x in K[k]["fasal"] if x["n"] == n); return f, i, f["isi"][i]
    def satu(k, z, judul, awal, akhir, arti, ulang=1, kunci="", ket=""):
        f, i, b = ambil(k, z); ar = b.get("ar") or "  ".join(b["s"]); tr, ir = b["tr"], ""
        m = re.search(r"\s*\((Al-'Iraqi: .*)\)\s*$", tr, re.S)
        if m: tr, ir = tr[:m.start()], m[1]
        if isinstance(arti, int): a = re.findall(r'"([^"]*)"', tr)[arti]
        elif arti is None: a = tr
        elif isinstance(arti, str): a = arti
        else: x = tr.index(arti[0]); a = tr[x:tr.index(arti[1], x) + len(arti[1])] if arti[1] else tr[x:]
        a = besar(a.strip(' "\'').rstrip(",")); a = a if a[-1] in ".?!" else a + "."
        o = {"judul": judul, "arab": potong(ar, awal, akhir), "latin": "", "arti": a, "ulang": ulang, "sumber": NAMA[k][0], "kitab": {"id": k, "fasal": f["n"], "bab": f["j"], "blok": i}}
        ket = ket or (("Keterangan " if ir else "") + ir)
        if ket: o["ket"] = ket
        if kunci: o["kunci"] = kunci
        return o
    tambah = [{"ke": ke, "isi": satu(k, z, j, a, b, t, 1, kn, kt)} for ke, k, z, j, a, b, t, kn, kt in DOA]
    for ke, kt, no, j, kn in HADITS:
        o = cariHadits(kt, no, 0, 0, j); o["kunci"] = kn; tambah.append({"ke": ke, "isi": o})
    wirid = [{"id": i, "judul": j, "ket": ket, "isi": [satu(k, z, jd, a, b, t, u) for k, z, jd, a, b, t, u in isi]} for i, j, ket, isi in WIRID]
    kalam = []
    for tid, tj, daftar in KALAM:
        isi = []
        for g in daftar.split(";"):
            k, *zz = g.split()
            for z in zz:
                f, i, b = ambil(k, z); ar = re.sub(r"^\(?[\u0660-\u0669\d]+[).\-]?\)?\s*", "", b.get("ar") or "  ".join(b["s"])).strip(); tr = re.sub(r"^\d+\.\s*", "", b["tr"]).strip(' "') if b["tr"].count('"') in (0, 2) and b["tr"].startswith('"') else re.sub(r"^\d+\.\s*", "", b["tr"]).strip()
                w = tr.replace('"', "").split(); jd = " ".join(w[:7]).rstrip(",.;:") + ("…" if len(w) > 7 else "")
                isi.append({"judul": jd, "arab": ar, "latin": "", "arti": tr, "ulang": 1, "sumber": f"{NAMA[k][0]} · {NAMA[k][1]}", "kitab": {"id": k, "fasal": f["n"], "bab": f["j"], "blok": i}})
        kalam.append({"id": tid, "judul": tj, "isi": isi})
    return tambah, wirid, kalam
