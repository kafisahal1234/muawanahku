# Isi menu Dzikir MuawanahQu (v5.39) — disusun & diperiksa sendiri (bukan salinan potongan data internet).
# Lafaz doa/dzikir dari hadits (rujukan dicantumkan per bacaan, bersumber kitab hadits & susunan yang masyhur:
# Al-Ma'tsurat Imam Hasan Al-Banna, wirid ba'da sholat yang lazim di pesantren NU). Ayat Al-Qur'an TIDAK ditulis di sini:
# cukup rujukan ("q": [surah, [ayat...]]) — teks & terjemah diambil dari Al-Qur'an Kemenag (aset_quran/).
# Latin memakai ejaan sederhana Indonesia. Arti diterjemahkan sendiri.

def D(judul, arab, latin, arti, ulang=1, sumber="", ket=""):
    return {"judul": judul, "arab": arab, "latin": latin, "arti": arti, "ulang": ulang, "sumber": sumber, "ket": ket}

def Q(judul, surah, ayat, ulang=1, ket=""):
    return {"judul": judul, "q": [surah, list(ayat)], "ulang": ulang, "ket": ket}

# ---------------- Al-Ma'tsurat ----------------
def matsurat(waktu, kubro):
    pagi = waktu == "pagi"
    A = []
    A.append(D("Ta'awudz", "أَعُوْذُ بِاللّٰهِ السَّمِيْعِ الْعَلِيْمِ مِنَ الشَّيْطَانِ الرَّجِيْمِ",
               "A'udzu billahis sami'il 'alimi minasy syaithanir rajim",
               "Aku berlindung kepada Allah Yang Maha Mendengar lagi Maha Mengetahui dari setan yang terkutuk."))
    A.append(Q("Surah Al-Fatihah", 1, range(1, 8)))
    A.append(Q("Surah Al-Baqarah ayat 1–5", 2, range(1, 6)))
    A.append(Q("Surah Al-Baqarah ayat 255–257 (Ayat Kursi)", 2, range(255, 258)))
    A.append(Q("Surah Al-Baqarah ayat 284–286", 2, range(284, 287)))
    if kubro:
        A += [Q("Surah Ali 'Imran ayat 1–2", 3, [1, 2]), Q("Surah Thaha ayat 111–112", 20, [111, 112]),
              Q("Surah At-Taubah ayat 129", 9, [129]), Q("Surah Al-Isra' ayat 110–111", 17, [110, 111]),
              Q("Surah Al-Mu'minun ayat 115–118", 23, range(115, 119)), Q("Surah Ar-Rum ayat 17–26", 30, range(17, 27)),
              Q("Surah Ghafir ayat 1–3", 40, [1, 2, 3]), Q("Surah Al-Hasyr ayat 22–24", 59, [22, 23, 24]),
              Q("Surah Az-Zalzalah", 99, range(1, 9)), Q("Surah Al-Kafirun", 109, range(1, 7)), Q("Surah An-Nashr", 110, [1, 2, 3])]
    A += [Q("Surah Al-Ikhlas", 112, [1, 2, 3, 4], 3), Q("Surah Al-Falaq", 113, range(1, 6), 3), Q("Surah An-Nas", 114, range(1, 7), 3)]
    if pagi:
        A.append(D("Pagi dalam kerajaan Allah", "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لَا شَرِيْكَ لَهُ، لَا إِلٰهَ إِلَّا هُوَ وَإِلَيْهِ النُّشُوْرُ",
                   "Ashbahna wa ashbahal mulku lillah, walhamdu lillah, la syarika lah, la ilaha illa huwa wa ilaihin nusyur",
                   "Kami memasuki waktu pagi dan kerajaan pun milik Allah. Segala puji bagi Allah, tiada sekutu bagi-Nya, tiada Tuhan selain Dia, dan kepada-Nya tempat kembali.", 3))
        A.append(D("Di atas fitrah Islam", "أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِيْنِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِيْنَا إِبْرَاهِيْمَ حَنِيْفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِيْنَ",
                   "Ashbahna 'ala fithratil islam, wa 'ala kalimatil ikhlash, wa 'ala dini nabiyyina Muhammadin shallallahu 'alaihi wa sallam, wa 'ala millati abina Ibrahima hanifan muslima, wa ma kana minal musyrikin",
                   "Kami memasuki waktu pagi di atas fitrah Islam, kalimat ikhlas (tauhid), agama Nabi kami Muhammad ﷺ, dan agama bapak kami Ibrahim yang lurus lagi berserah diri, dan ia bukan termasuk orang-orang musyrik.", 3, "HR. Ahmad"))
        A.append(D("Memohon nikmat yang sempurna", "اَللّٰهُمَّ إِنِّيْ أَصْبَحْتُ مِنْكَ فِيْ نِعْمَةٍ وَعَافِيَةٍ وَسِتْرٍ، فَأَتِمَّ نِعْمَتَكَ عَلَيَّ وَعَافِيَتَكَ وَسِتْرَكَ فِي الدُّنْيَا وَالْآخِرَةِ",
                   "Allahumma inni ashbahtu minka fi ni'matin wa 'afiyatin wa sitr, fa atimma ni'mataka 'alayya wa 'afiyataka wa sitraka fid dunya wal akhirah",
                   "Ya Allah, sesungguhnya pagi ini aku berada dalam nikmat, keselamatan, dan perlindungan dari-Mu. Maka sempurnakanlah nikmat, keselamatan, dan perlindungan-Mu kepadaku di dunia dan akhirat.", 3))
        A.append(D("Syukur atas nikmat", "اَللّٰهُمَّ مَا أَصْبَحَ بِيْ مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيْكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ",
                   "Allahumma ma ashbaha bi min ni'matin au bi ahadin min khalqika fa minka wahdaka la syarika lak, falakal hamdu wa lakasy syukr",
                   "Ya Allah, nikmat apa pun yang ada padaku atau pada salah satu makhluk-Mu di pagi ini, semuanya dari-Mu semata, tiada sekutu bagi-Mu. Maka bagi-Mu segala puji dan syukur.", 3, "HR. Abu Dawud"))
    else:
        A.append(D("Petang dalam kerajaan Allah", "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لَا شَرِيْكَ لَهُ، لَا إِلٰهَ إِلَّا هُوَ وَإِلَيْهِ الْمَصِيْرُ",
                   "Amsaina wa amsal mulku lillah, walhamdu lillah, la syarika lah, la ilaha illa huwa wa ilaihil mashir",
                   "Kami memasuki waktu petang dan kerajaan pun milik Allah. Segala puji bagi Allah, tiada sekutu bagi-Nya, tiada Tuhan selain Dia, dan kepada-Nya tempat kembali.", 3))
        A.append(D("Di atas fitrah Islam", "أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِيْنِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِيْنَا إِبْرَاهِيْمَ حَنِيْفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِيْنَ",
                   "Amsaina 'ala fithratil islam, wa 'ala kalimatil ikhlash, wa 'ala dini nabiyyina Muhammadin shallallahu 'alaihi wa sallam, wa 'ala millati abina Ibrahima hanifan muslima, wa ma kana minal musyrikin",
                   "Kami memasuki waktu petang di atas fitrah Islam, kalimat ikhlas (tauhid), agama Nabi kami Muhammad ﷺ, dan agama bapak kami Ibrahim yang lurus lagi berserah diri, dan ia bukan termasuk orang-orang musyrik.", 3, "HR. Ahmad"))
        A.append(D("Memohon nikmat yang sempurna", "اَللّٰهُمَّ إِنِّيْ أَمْسَيْتُ مِنْكَ فِيْ نِعْمَةٍ وَعَافِيَةٍ وَسِتْرٍ، فَأَتِمَّ نِعْمَتَكَ عَلَيَّ وَعَافِيَتَكَ وَسِتْرَكَ فِي الدُّنْيَا وَالْآخِرَةِ",
                   "Allahumma inni amsaitu minka fi ni'matin wa 'afiyatin wa sitr, fa atimma ni'mataka 'alayya wa 'afiyataka wa sitraka fid dunya wal akhirah",
                   "Ya Allah, sesungguhnya petang ini aku berada dalam nikmat, keselamatan, dan perlindungan dari-Mu. Maka sempurnakanlah nikmat, keselamatan, dan perlindungan-Mu kepadaku di dunia dan akhirat.", 3))
        A.append(D("Syukur atas nikmat", "اَللّٰهُمَّ مَا أَمْسَى بِيْ مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيْكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ",
                   "Allahumma ma amsa bi min ni'matin au bi ahadin min khalqika fa minka wahdaka la syarika lak, falakal hamdu wa lakasy syukr",
                   "Ya Allah, nikmat apa pun yang ada padaku atau pada salah satu makhluk-Mu di petang ini, semuanya dari-Mu semata, tiada sekutu bagi-Mu. Maka bagi-Mu segala puji dan syukur.", 3, "HR. Abu Dawud"))
    A += [
        D("Pujian atas keagungan Allah", "يَا رَبِّ لَكَ الْحَمْدُ كَمَا يَنْبَغِيْ لِجَلَالِ وَجْهِكَ وَعَظِيْمِ سُلْطَانِكَ",
          "Ya Rabbi lakal hamdu kama yanbaghi lijalali wajhika wa 'azhimi sulthanik",
          "Wahai Tuhanku, bagi-Mu segala puji sebagaimana layak bagi keagungan wajah-Mu dan kebesaran kekuasaan-Mu.", 3, "HR. Ibnu Majah"),
        D("Ridha kepada Allah, Islam, dan Rasulullah", "رَضِيْتُ بِاللّٰهِ رَبًّا، وَبِالْإِسْلَامِ دِيْنًا، وَبِمُحَمَّدٍ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا وَرَسُوْلًا",
          "Radhitu billahi rabba, wa bil islami dina, wa bi Muhammadin shallallahu 'alaihi wa sallama nabiyyan wa rasula",
          "Aku ridha Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad ﷺ sebagai nabi dan rasul.", 3, "HR. Abu Dawud, At-Tirmidzi"),
        D("Tasbih yang agung", "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ",
          "Subhanallahi wa bihamdih, 'adada khalqih, wa ridha nafsih, wa zinata 'arsyih, wa midada kalimatih",
          "Mahasuci Allah dan segala puji bagi-Nya, sebanyak jumlah makhluk-Nya, seridha diri-Nya, seberat timbangan 'Arsy-Nya, dan sebanyak tinta kalimat-Nya.", 3, "HR. Muslim"),
        D("Perlindungan dengan nama Allah", "بِسْمِ اللّٰهِ الَّذِيْ لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيْعُ الْعَلِيْمُ",
          "Bismillahil ladzi la yadhurru ma'asmihi syai'un fil ardhi wa la fis sama', wa huwas sami'ul 'alim",
          "Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi dan di langit yang dapat membahayakan, dan Dia Maha Mendengar lagi Maha Mengetahui.", 3, "HR. Abu Dawud, At-Tirmidzi"),
        D("Berlindung dari syirik", "اَللّٰهُمَّ إِنَّا نَعُوْذُ بِكَ مِنْ أَنْ نُشْرِكَ بِكَ شَيْئًا نَعْلَمُهُ، وَنَسْتَغْفِرُكَ لِمَا لَا نَعْلَمُهُ",
          "Allahumma inna na'udzu bika min an nusyrika bika syai'an na'lamuh, wa nastaghfiruka lima la na'lamuh",
          "Ya Allah, kami berlindung kepada-Mu dari menyekutukan-Mu dengan sesuatu yang kami ketahui, dan kami memohon ampun kepada-Mu atas apa yang tidak kami ketahui.", 3, "HR. Ahmad"),
        D("Berlindung dengan kalimat Allah", "أَعُوْذُ بِكَلِمَاتِ اللّٰهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
          "A'udzu bikalimatillahit tammati min syarri ma khalaq",
          "Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari kejahatan makhluk yang Dia ciptakan.", 3, "HR. Muslim"),
        D("Berlindung dari gelisah dan lemah", "اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوْذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوْذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ، وَأَعُوْذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ",
          "Allahumma inni a'udzu bika minal hammi wal hazan, wa a'udzu bika minal 'ajzi wal kasal, wa a'udzu bika minal jubni wal bukhl, wa a'udzu bika min ghalabatid daini wa qahrir rijal",
          "Ya Allah, aku berlindung kepada-Mu dari rasa gelisah dan sedih, dari lemah dan malas, dari pengecut dan kikir, serta dari lilitan utang dan tekanan orang lain.", 3, "HR. Abu Dawud"),
        D("Memohon kesehatan", "اَللّٰهُمَّ عَافِنِيْ فِيْ بَدَنِيْ، اَللّٰهُمَّ عَافِنِيْ فِيْ سَمْعِيْ، اَللّٰهُمَّ عَافِنِيْ فِيْ بَصَرِيْ، لَا إِلٰهَ إِلَّا أَنْتَ",
          "Allahumma 'afini fi badani, Allahumma 'afini fi sam'i, Allahumma 'afini fi bashari, la ilaha illa anta",
          "Ya Allah, sehatkanlah badanku. Ya Allah, sehatkanlah pendengaranku. Ya Allah, sehatkanlah penglihatanku. Tiada Tuhan selain Engkau.", 3, "HR. Abu Dawud"),
        D("Berlindung dari kekufuran dan azab kubur", "اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوْذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلٰهَ إِلَّا أَنْتَ",
          "Allahumma inni a'udzu bika minal kufri wal faqr, wa a'udzu bika min 'adzabil qabr, la ilaha illa anta",
          "Ya Allah, aku berlindung kepada-Mu dari kekufuran dan kefakiran, dan aku berlindung kepada-Mu dari azab kubur. Tiada Tuhan selain Engkau.", 3, "HR. Abu Dawud"),
        D("Sayyidul Istighfar", "اَللّٰهُمَّ أَنْتَ رَبِّيْ لَا إِلٰهَ إِلَّا أَنْتَ، خَلَقْتَنِيْ وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوْذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوْءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوْءُ بِذَنْبِيْ، فَاغْفِرْ لِيْ، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوْبَ إِلَّا أَنْتَ",
          "Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana 'abduk, wa ana 'ala 'ahdika wa wa'dika mastatha't, a'udzu bika min syarri ma shana't, abu'u laka bini'matika 'alayya, wa abu'u bidzanbi, faghfir li, fa innahu la yaghfirudz dzunuba illa anta",
          "Ya Allah, Engkau Tuhanku, tiada Tuhan selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku berada di atas janji dan ikrarku kepada-Mu sesuai kemampuanku. Aku berlindung kepada-Mu dari keburukan perbuatanku. Aku mengakui nikmat-Mu kepadaku dan aku mengakui dosaku, maka ampunilah aku, karena tidak ada yang mengampuni dosa selain Engkau.", 3, "HR. Al-Bukhari"),
        D("Istighfar", "أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ الَّذِيْ لَا إِلٰهَ إِلَّا هُوَ الْحَيَّ الْقَيُّوْمَ وَأَتُوْبُ إِلَيْهِ",
          "Astaghfirullahal 'azhimal ladzi la ilaha illa huwal hayyal qayyuma wa atubu ilaih",
          "Aku memohon ampun kepada Allah Yang Mahaagung, yang tiada Tuhan selain Dia, Yang Mahahidup lagi terus-menerus mengurus makhluk-Nya, dan aku bertaubat kepada-Nya.", 3, "HR. Abu Dawud, At-Tirmidzi"),
        D("Sholawat Ibrahimiyah", "اَللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى سَيِّدِنَا إِبْرَاهِيْمَ وَعَلَى آلِ سَيِّدِنَا إِبْرَاهِيْمَ، وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى سَيِّدِنَا إِبْرَاهِيْمَ وَعَلَى آلِ سَيِّدِنَا إِبْرَاهِيْمَ، فِي الْعَالَمِيْنَ إِنَّكَ حَمِيْدٌ مَجِيْدٌ",
          "Allahumma shalli 'ala sayyidina Muhammad wa 'ala ali sayyidina Muhammad, kama shallaita 'ala sayyidina Ibrahim wa 'ala ali sayyidina Ibrahim, wa barik 'ala sayyidina Muhammad wa 'ala ali sayyidina Muhammad, kama barakta 'ala sayyidina Ibrahim wa 'ala ali sayyidina Ibrahim, fil 'alamina innaka hamidun majid",
          "Ya Allah, limpahkanlah shalawat kepada junjungan kami Nabi Muhammad dan keluarganya, sebagaimana Engkau limpahkan kepada Nabi Ibrahim dan keluarganya. Limpahkanlah keberkahan kepada Nabi Muhammad dan keluarganya, sebagaimana Engkau limpahkan kepada Nabi Ibrahim dan keluarganya. Di seluruh alam, sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.", 10, "HR. Muslim"),
        D("Tasbih, tahmid, tahlil, takbir", "سُبْحَانَ اللّٰهِ، وَالْحَمْدُ لِلّٰهِ، وَلَا إِلٰهَ إِلَّا اللّٰهُ، وَاللّٰهُ أَكْبَرُ",
          "Subhanallah, walhamdu lillah, wa la ilaha illallah, wallahu akbar",
          "Mahasuci Allah, segala puji bagi Allah, tiada Tuhan selain Allah, dan Allah Mahabesar.", 100, "HR. Muslim"),
        D("Tahlil", "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ",
          "La ilaha illallahu wahdahu la syarika lah, lahul mulku wa lahul hamdu, wa huwa 'ala kulli syai'in qadir",
          "Tiada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan segala puji, dan Dia Mahakuasa atas segala sesuatu.", 10, "HR. Al-Bukhari, Muslim"),
        D("Tasbih kaffaratul majelis", "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوْبُ إِلَيْكَ",
          "Subhanakallahumma wa bihamdik, asyhadu an la ilaha illa anta, astaghfiruka wa atubu ilaik",
          "Mahasuci Engkau ya Allah dan segala puji bagi-Mu. Aku bersaksi tiada Tuhan selain Engkau. Aku memohon ampun dan bertaubat kepada-Mu.", 1, "HR. At-Tirmidzi"),
        D("Sholawat penutup", "اَللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ عَبْدِكَ وَنَبِيِّكَ وَرَسُوْلِكَ النَّبِيِّ الْأُمِّيِّ، وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّمْ تَسْلِيْمًا، عَدَدَ مَا أَحَاطَ بِهِ عِلْمُكَ، وَخَطَّ بِهِ قَلَمُكَ، وَأَحْصَاهُ كِتَابُكَ، وَارْضَ اللّٰهُمَّ عَنْ سَادَاتِنَا أَبِيْ بَكْرٍ وَعُمَرَ وَعُثْمَانَ وَعَلِيٍّ، وَعَنِ الصَّحَابَةِ أَجْمَعِيْنَ، وَعَنِ التَّابِعِيْنَ وَتَابِعِيْهِمْ بِإِحْسَانٍ إِلَى يَوْمِ الدِّيْنِ",
          "Allahumma shalli 'ala sayyidina Muhammadin 'abdika wa nabiyyika wa rasulikan nabiyyil ummiyy, wa 'ala alihi wa shahbihi wa sallim taslima, 'adada ma ahatha bihi 'ilmuk, wa khaththa bihi qalamuk, wa ahshahu kitabuk, wardha Allahumma 'an sadatina Abi Bakrin wa 'Umara wa 'Utsmana wa 'Aliyy, wa 'anish shahabati ajma'in, wa 'anit tabi'ina wa tabi'ihim bi ihsanin ila yaumid din",
          "Ya Allah, limpahkanlah shalawat dan salam kepada junjungan kami Nabi Muhammad, hamba, nabi, dan rasul-Mu, nabi yang ummi, beserta keluarga dan sahabatnya, sebanyak yang diliputi ilmu-Mu, yang ditulis pena-Mu, dan yang dihitung kitab-Mu. Ridhailah ya Allah para pemimpin kami Abu Bakar, Umar, Utsman, dan Ali, seluruh sahabat, serta para tabi'in dan pengikut mereka dengan baik hingga hari pembalasan.", 1),
        Q("Penutup: Surah Ash-Shaffat ayat 180–182", 37, [180, 181, 182]),
    ]
    A.append(D("Doa waktu " + ("pagi" if pagi else "petang"),
               "اَللّٰهُمَّ إِنَّ هٰذَا إِقْبَالُ " + ("نَهَارِكَ وَإِدْبَارُ لَيْلِكَ" if pagi else "لَيْلِكَ وَإِدْبَارُ نَهَارِكَ") + " وَأَصْوَاتُ دُعَاتِكَ فَاغْفِرْ لِيْ",
               "Allahumma inna hadza iqbalu " + ("naharika wa idbaru lailika" if pagi else "lailika wa idbaru naharika") + " wa ashwatu du'atika faghfir li",
               "Ya Allah, sesungguhnya ini adalah datangnya " + ("siang-Mu dan perginya malam-Mu" if pagi else "malam-Mu dan perginya siang-Mu") + ", serta suara para penyeru-Mu, maka ampunilah aku.", 1, "Lafaz asal: HR. Abu Dawud, At-Tirmidzi"))
    A.append(D("Doa Rabithah", "اَللّٰهُمَّ إِنَّكَ تَعْلَمُ أَنَّ هٰذِهِ الْقُلُوْبَ قَدِ اجْتَمَعَتْ عَلَى مَحَبَّتِكَ، وَالْتَقَتْ عَلَى طَاعَتِكَ، وَتَوَحَّدَتْ عَلَى دَعْوَتِكَ، وَتَعَاهَدَتْ عَلَى نُصْرَةِ شَرِيْعَتِكَ، فَوَثِّقِ اللّٰهُمَّ رَابِطَتَهَا، وَأَدِمْ وُدَّهَا، وَاهْدِهَا سُبُلَهَا، وَامْلَأْهَا بِنُوْرِكَ الَّذِيْ لَا يَخْبُوْ، وَاشْرَحْ صُدُوْرَهَا بِفَيْضِ الْإِيْمَانِ بِكَ، وَجَمِيْلِ التَّوَكُّلِ عَلَيْكَ، وَأَحْيِهَا بِمَعْرِفَتِكَ، وَأَمِتْهَا عَلَى الشَّهَادَةِ فِيْ سَبِيْلِكَ، إِنَّكَ نِعْمَ الْمَوْلَى وَنِعْمَ النَّصِيْرُ. اَللّٰهُمَّ آمِيْنَ، وَصَلَّى اللّٰهُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلَّمَ",
               "Allahumma innaka ta'lamu anna hadzihil qulub, qadijtama'at 'ala mahabbatik, waltaqat 'ala tha'atik, wa tawahhadat 'ala da'watik, wa ta'ahadat 'ala nushrati syari'atik, fawatstsiqillahumma rabithataha, wa adim wuddaha, wahdiha subulaha, wamla'ha binurikal ladzi la yakhbu, wasyrah shuduraha bifaidhil imani bik, wa jamilit tawakkuli 'alaik, wa ahyiha bima'rifatik, wa amitha 'alasy syahadati fi sabilik, innaka ni'mal maula wa ni'man nashir. Allahumma amin, wa shallallahu 'ala sayyidina Muhammadin wa 'ala alihi wa shahbihi wa sallam",
               "Ya Allah, Engkau mengetahui bahwa hati-hati ini telah berhimpun dalam cinta kepada-Mu, bertemu dalam ketaatan kepada-Mu, bersatu dalam dakwah-Mu, dan berjanji setia untuk membela syariat-Mu. Maka kuatkanlah ikatannya ya Allah, kekalkan kasih sayangnya, tunjukkan jalannya, penuhilah dengan cahaya-Mu yang tidak pernah redup, lapangkanlah dengan limpahan iman dan indahnya tawakal kepada-Mu, hidupkanlah dengan makrifat kepada-Mu, dan matikanlah dalam keadaan syahid di jalan-Mu. Sesungguhnya Engkau sebaik-baik pelindung dan penolong. Amin. Semoga shalawat dan salam tercurah kepada junjungan kami Nabi Muhammad, keluarga, dan sahabatnya.", 1, "", "Susunan Imam Hasan Al-Banna"))
    return A

# ---------------- Wirid setelah sholat (yang lazim di pesantren) ----------------
WIRID = [
    D("Istighfar", "أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ الَّذِيْ لَا إِلٰهَ إِلَّا هُوَ الْحَيَّ الْقَيُّوْمَ وَأَتُوْبُ إِلَيْهِ",
      "Astaghfirullahal 'azhimal ladzi la ilaha illa huwal hayyal qayyuma wa atubu ilaih",
      "Aku memohon ampun kepada Allah Yang Mahaagung, yang tiada Tuhan selain Dia, Yang Mahahidup lagi terus-menerus mengurus makhluk-Nya, dan aku bertaubat kepada-Nya.", 3, "HR. Muslim (istighfar 3×), At-Tirmidzi"),
    D("Tahlil", "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِيْ وَيُمِيْتُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ",
      "La ilaha illallahu wahdahu la syarika lah, lahul mulku wa lahul hamdu, yuhyi wa yumitu, wa huwa 'ala kulli syai'in qadir",
      "Tiada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan segala puji. Dia menghidupkan dan mematikan, dan Dia Mahakuasa atas segala sesuatu.", 3, "HR. At-Tirmidzi", "Setelah Subuh dan Maghrib dianjurkan 10×"),
    D("Mohon dijauhkan dari neraka", "اَللّٰهُمَّ أَجِرْنِيْ مِنَ النَّارِ", "Allahumma ajirni minan nar", "Ya Allah, selamatkanlah aku dari api neraka.", 7, "HR. Abu Dawud", "Setelah Subuh dan Maghrib"),
    D("Doa keselamatan", "اَللّٰهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، وَإِلَيْكَ يَعُوْدُ السَّلَامُ، فَحَيِّنَا رَبَّنَا بِالسَّلَامِ، وَأَدْخِلْنَا الْجَنَّةَ دَارَ السَّلَامِ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
      "Allahumma antas salam, wa minkas salam, wa ilaika ya'udus salam, fahayyina rabbana bis salam, wa adkhilnal jannata daras salam, tabarakta rabbana wa ta'alaita ya dzal jalali wal ikram",
      "Ya Allah, Engkaulah As-Salam (Maha Pemberi keselamatan), dari-Mu keselamatan, dan kepada-Mu kembali keselamatan. Hidupkanlah kami, wahai Tuhan kami, dengan selamat, dan masukkanlah kami ke surga, negeri keselamatan. Mahaberkah Engkau, Tuhan kami, dan Mahatinggi Engkau, wahai Pemilik keagungan dan kemuliaan.", 1, "Lafaz asal: HR. Muslim"),
    Q("Surah Al-Fatihah", 1, range(1, 8)),
    Q("Surah Al-Baqarah ayat 163", 2, [163]),
    Q("Ayat Kursi (Al-Baqarah 255)", 2, [255], ket="HR. An-Nasa'i: dibaca setiap selesai sholat fardhu"),
    D("Tasbih", "سُبْحَانَ اللّٰهِ", "Subhanallah", "Mahasuci Allah.", 33, "HR. Muslim"),
    D("Tahmid", "اَلْحَمْدُ لِلّٰهِ", "Alhamdulillah", "Segala puji bagi Allah.", 33, "HR. Muslim"),
    D("Takbir", "اَللّٰهُ أَكْبَرُ", "Allahu akbar", "Allah Mahabesar.", 33, "HR. Muslim"),
    D("Penyempurna seratus", "لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيْرٌ",
      "La ilaha illallahu wahdahu la syarika lah, lahul mulku wa lahul hamdu, wa huwa 'ala kulli syai'in qadir",
      "Tiada Tuhan selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan segala puji, dan Dia Mahakuasa atas segala sesuatu.", 1, "HR. Muslim"),
    Q("Surah Al-Ikhlas", 112, [1, 2, 3, 4]), Q("Surah Al-Falaq", 113, range(1, 6)), Q("Surah An-Nas", 114, range(1, 7)),
    D("Doa agar mampu berdzikir dan bersyukur", "اَللّٰهُمَّ أَعِنِّيْ عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
      "Allahumma a'inni 'ala dzikrika wa syukrika wa husni 'ibadatik",
      "Ya Allah, tolonglah aku untuk berdzikir kepada-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.", 1, "HR. Abu Dawud, An-Nasa'i"),
    Q("Doa kebaikan dunia akhirat (Al-Baqarah 201)", 2, [201]),
]

# ---------------- Doa harian ----------------
HARIAN = [
    D("Doa sebelum tidur", "بِاسْمِكَ اللّٰهُمَّ أَحْيَا وَبِاسْمِكَ أَمُوْتُ", "Bismikallahumma ahya wa bismika amut",
      "Dengan nama-Mu ya Allah aku hidup dan dengan nama-Mu aku mati.", 1, "HR. Al-Bukhari"),
    D("Doa bangun tidur", "اَلْحَمْدُ لِلّٰهِ الَّذِيْ أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُوْرُ", "Alhamdu lillahil ladzi ahyana ba'da ma amatana wa ilaihin nusyur",
      "Segala puji bagi Allah yang telah menghidupkan kami setelah mematikan kami, dan kepada-Nya kami dibangkitkan.", 1, "HR. Al-Bukhari"),
    D("Doa masuk kamar mandi", "اَللّٰهُمَّ إِنِّيْ أَعُوْذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ", "Allahumma inni a'udzu bika minal khubutsi wal khaba'its",
      "Ya Allah, aku berlindung kepada-Mu dari setan laki-laki dan setan perempuan.", 1, "HR. Al-Bukhari, Muslim", "Masuk dengan kaki kiri"),
    D("Doa keluar kamar mandi", "غُفْرَانَكَ، اَلْحَمْدُ لِلّٰهِ الَّذِيْ أَذْهَبَ عَنِّي الْأَذَى وَعَافَانِيْ", "Ghufranak, alhamdu lillahil ladzi adzhaba 'annil adza wa 'afani",
      "Aku memohon ampunan-Mu. Segala puji bagi Allah yang telah menghilangkan kotoran dariku dan menyehatkanku.", 1, "HR. At-Tirmidzi, Ibnu Majah", "Keluar dengan kaki kanan"),
    D("Doa sebelum makan", "اَللّٰهُمَّ بَارِكْ لَنَا فِيْمَا رَزَقْتَنَا وَقِنَا عَذَابَ النَّارِ، بِسْمِ اللّٰهِ", "Allahumma barik lana fima razaqtana wa qina 'adzaban nar, bismillah",
      "Ya Allah, berkahilah rezeki yang Engkau berikan kepada kami dan peliharalah kami dari azab neraka. Dengan nama Allah.", 1, "HR. Ibnu As-Sunni"),
    D("Lupa berdoa sebelum makan", "بِسْمِ اللّٰهِ أَوَّلَهُ وَآخِرَهُ", "Bismillahi awwalahu wa akhirah",
      "Dengan nama Allah di awal dan di akhirnya.", 1, "HR. Abu Dawud, At-Tirmidzi"),
    D("Doa sesudah makan", "اَلْحَمْدُ لِلّٰهِ الَّذِيْ أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِيْنَ", "Alhamdu lillahil ladzi ath'amana wa saqana wa ja'alana muslimin",
      "Segala puji bagi Allah yang telah memberi kami makan dan minum serta menjadikan kami orang-orang muslim.", 1, "HR. Abu Dawud, At-Tirmidzi"),
    D("Doa memakai pakaian", "اَلْحَمْدُ لِلّٰهِ الَّذِيْ كَسَانِيْ هٰذَا وَرَزَقَنِيْهِ مِنْ غَيْرِ حَوْلٍ مِنِّيْ وَلَا قُوَّةٍ", "Alhamdu lillahil ladzi kasani hadza wa razaqanihi min ghairi haulin minni wa la quwwah",
      "Segala puji bagi Allah yang memberiku pakaian ini dan merezekikannya kepadaku tanpa daya dan kekuatan dariku.", 1, "HR. Abu Dawud, At-Tirmidzi"),
    D("Doa bercermin", "اَللّٰهُمَّ أَنْتَ حَسَّنْتَ خَلْقِيْ فَحَسِّنْ خُلُقِيْ", "Allahumma anta hassanta khalqi fahassin khuluqi",
      "Ya Allah, Engkau telah membaguskan rupaku, maka baguskanlah akhlakku.", 1, "HR. Ahmad"),
    D("Doa keluar rumah", "بِسْمِ اللّٰهِ، تَوَكَّلْتُ عَلَى اللّٰهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ", "Bismillah, tawakkaltu 'alallah, la haula wa la quwwata illa billah",
      "Dengan nama Allah, aku bertawakal kepada Allah. Tiada daya dan kekuatan kecuali dengan pertolongan Allah.", 1, "HR. Abu Dawud, At-Tirmidzi"),
    D("Doa masuk rumah", "اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ، بِسْمِ اللّٰهِ وَلَجْنَا، وَبِسْمِ اللّٰهِ خَرَجْنَا، وَعَلَى اللّٰهِ رَبِّنَا تَوَكَّلْنَا", "Allahumma inni as'aluka khairal maulaji wa khairal makhraj, bismillahi walajna, wa bismillahi kharajna, wa 'alallahi rabbina tawakkalna",
      "Ya Allah, aku memohon kepada-Mu kebaikan saat masuk dan saat keluar. Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Allah Tuhan kami, kami bertawakal.", 1, "HR. Abu Dawud", "Lalu mengucapkan salam kepada penghuni rumah"),
    D("Doa masuk masjid", "اَللّٰهُمَّ افْتَحْ لِيْ أَبْوَابَ رَحْمَتِكَ", "Allahummaftah li abwaba rahmatik",
      "Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.", 1, "HR. Muslim", "Masuk dengan kaki kanan"),
    D("Doa keluar masjid", "اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ مِنْ فَضْلِكَ", "Allahumma inni as'aluka min fadhlik",
      "Ya Allah, sesungguhnya aku memohon karunia-Mu.", 1, "HR. Muslim", "Keluar dengan kaki kiri"),
    D("Doa setelah wudhu", "أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ، اَللّٰهُمَّ اجْعَلْنِيْ مِنَ التَّوَّابِيْنَ وَاجْعَلْنِيْ مِنَ الْمُتَطَهِّرِيْنَ", "Asyhadu an la ilaha illallahu wahdahu la syarika lah, wa asyhadu anna Muhammadan 'abduhu wa rasuluh, Allahummaj'alni minat tawwabina waj'alni minal mutathahhirin",
      "Aku bersaksi tiada Tuhan selain Allah semata, tiada sekutu bagi-Nya, dan aku bersaksi bahwa Muhammad adalah hamba dan utusan-Nya. Ya Allah, jadikanlah aku termasuk orang-orang yang bertaubat dan orang-orang yang menyucikan diri.", 1, "HR. Muslim, At-Tirmidzi"),
    D("Doa setelah adzan", "اَللّٰهُمَّ رَبَّ هٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيْلَةَ وَالْفَضِيْلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُوْدًا الَّذِيْ وَعَدْتَهُ", "Allahumma rabba hadzihid da'watit tammah, wash shalatil qa'imah, ati Muhammadanil wasilata wal fadhilah, wab'atshu maqamam mahmudanil ladzi wa'adtah",
      "Ya Allah, Tuhan pemilik seruan yang sempurna ini dan sholat yang akan didirikan, berikanlah kepada Nabi Muhammad wasilah dan keutamaan, dan bangkitkanlah beliau di tempat terpuji yang telah Engkau janjikan.", 1, "HR. Al-Bukhari"),
    D("Doa naik kendaraan", "سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِيْنَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُوْنَ", "Subhanal ladzi sakhkhara lana hadza wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun",
      "Mahasuci Allah yang telah menundukkan kendaraan ini untuk kami, padahal sebelumnya kami tidak mampu menguasainya, dan sesungguhnya kami akan kembali kepada Tuhan kami.", 1, "QS. Az-Zukhruf 13–14; HR. Muslim", "Didahului bismillah"),
    D("Doa ketika turun hujan", "اَللّٰهُمَّ صَيِّبًا نَافِعًا", "Allahumma shayyiban nafi'a", "Ya Allah, jadikanlah hujan ini hujan yang bermanfaat.", 1, "HR. Al-Bukhari"),
    D("Doa menjenguk orang sakit", "اَللّٰهُمَّ رَبَّ النَّاسِ، أَذْهِبِ الْبَأْسَ، اشْفِ أَنْتَ الشَّافِيْ، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا", "Allahumma rabban nas, adzhibil ba's, isyfi antasy syafi, la syifa'a illa syifa'uk, syifa'an la yughadiru saqama",
      "Ya Allah, Tuhan manusia, hilangkanlah penyakitnya. Sembuhkanlah, Engkaulah Yang Maha Menyembuhkan. Tiada kesembuhan kecuali kesembuhan dari-Mu, kesembuhan yang tidak menyisakan penyakit.", 1, "HR. Al-Bukhari, Muslim"),
    D("Ketika bersin", "اَلْحَمْدُ لِلّٰهِ", "Alhamdulillah", "Segala puji bagi Allah.", 1, "HR. Al-Bukhari",
      "Yang mendengar menjawab: يَرْحَمُكَ اللّٰهُ (Yarhamukallah). Lalu yang bersin membalas: يَهْدِيْكُمُ اللّٰهُ وَيُصْلِحُ بَالَكُمْ (Yahdikumullah wa yushlihu balakum)"),
    D("Doa kebaikan dunia akhirat", "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", "Rabbana atina fid dunya hasanah, wa fil akhirati hasanah, wa qina 'adzaban nar",
      "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.", 1, "QS. Al-Baqarah 201"),
    D("Doa penutup majelis", "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوْبُ إِلَيْكَ", "Subhanakallahumma wa bihamdik, asyhadu an la ilaha illa anta, astaghfiruka wa atubu ilaik",
      "Mahasuci Engkau ya Allah dan segala puji bagi-Mu. Aku bersaksi tiada Tuhan selain Engkau. Aku memohon ampun dan bertaubat kepada-Mu.", 1, "HR. At-Tirmidzi"),
]

# ---------------- Doa santri ----------------
SANTRI = [
    D("Doa sebelum belajar", "رَضِيْتُ بِاللّٰهِ رَبًّا، وَبِالْإِسْلَامِ دِيْنًا، وَبِمُحَمَّدٍ نَبِيًّا وَرَسُوْلًا، رَبِّ زِدْنِيْ عِلْمًا وَارْزُقْنِيْ فَهْمًا", "Radhitu billahi rabba, wa bil islami dina, wa bi Muhammadin nabiyyan wa rasula, rabbi zidni 'ilman warzuqni fahma",
      "Aku ridha Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad sebagai nabi dan rasul. Ya Tuhanku, tambahkanlah ilmuku dan karuniakanlah aku pemahaman.", 1, "", "Doa yang masyhur dibaca di pesantren"),
    D("Doa sesudah belajar", "اَللّٰهُمَّ إِنِّي اسْتَوْدَعْتُكَ مَا عَلَّمْتَنِيْهِ، فَارْدُدْهُ إِلَيَّ عِنْدَ حَاجَتِيْ، وَلَا تَنْسَنِيْهِ يَا رَبَّ الْعَالَمِيْنَ", "Allahumma innis taudi'tuka ma 'allamtanihi, fardud-hu ilayya 'inda hajati, wa la tansanihi ya rabbal 'alamin",
      "Ya Allah, aku titipkan kepada-Mu ilmu yang telah Engkau ajarkan kepadaku. Kembalikanlah ia kepadaku saat aku membutuhkannya, dan jangan Engkau jadikan aku melupakannya, wahai Tuhan semesta alam.", 1, "", "Doa yang masyhur dibaca di pesantren"),
    D("Doa ilmu yang bermanfaat", "اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا", "Allahumma inni as'aluka 'ilman nafi'a, wa rizqan thayyiba, wa 'amalan mutaqabbala",
      "Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.", 1, "HR. Ibnu Majah", "Dibaca setelah sholat Subuh"),
    D("Doa sebelum membaca Al-Qur'an", "اَللّٰهُمَّ افْتَحْ عَلَيَّ حِكْمَتَكَ، وَانْشُرْ عَلَيَّ رَحْمَتَكَ، وَذَكِّرْنِيْ مَا نَسِيْتُ، يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", "Allahummaftah 'alayya hikmatak, wansyur 'alayya rahmatak, wa dzakkirni ma nasitu, ya dzal jalali wal ikram",
      "Ya Allah, bukakanlah hikmah-Mu untukku, limpahkanlah rahmat-Mu kepadaku, dan ingatkanlah aku apa yang telah aku lupa, wahai Pemilik keagungan dan kemuliaan.", 1, "", "Doa yang masyhur dibaca di pesantren"),
    D("Doa khatam Al-Qur'an", "اَللّٰهُمَّ ارْحَمْنِيْ بِالْقُرْآنِ، وَاجْعَلْهُ لِيْ إِمَامًا وَنُوْرًا وَهُدًى وَرَحْمَةً، اَللّٰهُمَّ ذَكِّرْنِيْ مِنْهُ مَا نَسِيْتُ، وَعَلِّمْنِيْ مِنْهُ مَا جَهِلْتُ، وَارْزُقْنِيْ تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ لِيْ حُجَّةً يَا رَبَّ الْعَالَمِيْنَ",
      "Allahummarhamni bil qur'an, waj'alhu li imaman wa nuran wa hudan wa rahmah. Allahumma dzakkirni minhu ma nasitu, wa 'allimni minhu ma jahiltu, warzuqni tilawatahu ana'al laili wa athrafan nahar, waj'alhu li hujjatan ya rabbal 'alamin",
      "Ya Allah, rahmatilah aku dengan Al-Qur'an. Jadikanlah ia pemimpin, cahaya, petunjuk, dan rahmat bagiku. Ya Allah, ingatkanlah aku apa yang terlupa darinya, ajarkanlah apa yang belum kuketahui darinya, karuniakanlah aku kemampuan membacanya di waktu malam dan siang, dan jadikanlah ia pembela bagiku, wahai Tuhan semesta alam.", 1, "", "Doa yang masyhur dibaca setelah khatam"),
    D("Doa untuk kedua orang tua", "رَبِّ اغْفِرْ لِيْ وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا", "Rabbighfir li wa liwalidayya warhamhuma kama rabbayani shaghira",
      "Ya Tuhanku, ampunilah aku dan kedua orang tuaku, dan sayangilah keduanya sebagaimana mereka mendidikku sewaktu kecil.", 1, "Disarikan dari QS. Al-Isra' 24 dan QS. Nuh 28"),
    D("Doa untuk guru", "اَللّٰهُمَّ اغْفِرْ لِمَشَايِخِنَا وَلِمَنْ عَلَّمَنَا، وَارْحَمْهُمْ، وَأَكْرِمْهُمْ بِرِضْوَانِكَ الْعَظِيْمِ، فِيْ مَقْعَدِ الصِّدْقِ عِنْدَكَ، يَا أَرْحَمَ الرَّاحِمِيْنَ", "Allahummaghfir limasyayikhina wa liman 'allamana, warhamhum, wa akrimhum biridhwanikal 'azhim, fi maq'adish shidqi 'indak, ya arhamar rahimin",
      "Ya Allah, ampunilah para guru kami dan orang-orang yang telah mengajari kami. Sayangilah mereka dan muliakanlah mereka dengan keridhaan-Mu yang agung, di tempat yang mulia di sisi-Mu, wahai Yang Maha Penyayang di antara para penyayang.", 1, "", "Doa yang masyhur dibaca di pesantren"),
]

SHOLAWAT = [
    D("Sholawat Ibrahimiyah", "اَللّٰهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى سَيِّدِنَا إِبْرَاهِيْمَ وَعَلَى آلِ سَيِّدِنَا إِبْرَاهِيْمَ، وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى سَيِّدِنَا إِبْرَاهِيْمَ وَعَلَى آلِ سَيِّدِنَا إِبْرَاهِيْمَ، فِي الْعَالَمِيْنَ إِنَّكَ حَمِيْدٌ مَجِيْدٌ",
      "Allahumma shalli 'ala sayyidina Muhammad wa 'ala ali sayyidina Muhammad, kama shallaita 'ala sayyidina Ibrahim wa 'ala ali sayyidina Ibrahim, wa barik 'ala sayyidina Muhammad wa 'ala ali sayyidina Muhammad, kama barakta 'ala sayyidina Ibrahim wa 'ala ali sayyidina Ibrahim, fil 'alamina innaka hamidun majid",
      "Ya Allah, limpahkanlah shalawat kepada junjungan kami Nabi Muhammad dan keluarganya, sebagaimana Engkau limpahkan kepada Nabi Ibrahim dan keluarganya. Limpahkanlah keberkahan kepada Nabi Muhammad dan keluarganya, sebagaimana Engkau limpahkan kepada Nabi Ibrahim dan keluarganya. Di seluruh alam, sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.", 1, "Lafaz asal: HR. Al-Bukhari, Muslim"),
    D("Sholawat singkat", "اَللّٰهُمَّ صَلِّ وَسَلِّمْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ", "Allahumma shalli wa sallim 'ala sayyidina Muhammadin wa 'ala alihi wa shahbih",
      "Ya Allah, limpahkanlah shalawat dan salam kepada junjungan kami Nabi Muhammad, keluarga, dan sahabatnya.", 10, "", "Perbanyak terutama pada hari Jumat"),
    D("Shallallahu 'ala Muhammad", "صَلَّى اللّٰهُ عَلَى مُحَمَّدٍ", "Shallallahu 'ala Muhammad", "Semoga Allah melimpahkan shalawat kepada Nabi Muhammad.", 100),
]
