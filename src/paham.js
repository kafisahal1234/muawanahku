// v9.9 Memahami pertanyaan tanpa AI (permintaan pengguna 22 Des 2026: "menangkap pertanyaan dengan kosa kata yang gak lengkap bahkan salah").
// 1) perbaiki(q): singkatan (yg, sblm), bahasa sehari-hari (megang, pipis), ejaan beragam (solat, wudlu), dan salah ketik (wudhuu, btal, sjuud)
//    dirapikan jadi kata yang dikenal. Kata yang memang ada tidak diutak-atik.
// 2) makna(q): kalimat → daftar pokok pikiran. Kata & ungkapan yang artinya sama jadi satu (datang bulan = haid = mens).
// 3) aspek(q): yang ditanyakan apa: berapa lama, berapa banyak, kapan, cara, siapa, alasan, arti, atau hukumnya.
// Dipakai src/tanya_kitab.js. Kosa kata pembanding salah ketik: src/bank/kata.js (dibuat tools/bank/kata.mjs dari terjemah kitab).

export const bersih = t => (t || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’‘`ʼʿʾ"“”]/g, "").replace(/-/g, " ");
const larik = s => s.trim().split(/\s+/);
export const HENTI = new Set(larik(`apa apakah bagaimana gimana bagaimanakah yang dan di ke dari itu ini kah saat ketika dengan untuk bila kalau jika atau dalam pada ada adalah ialah yaitu yakni para oleh juga pun lalu maka agar supaya karena sebab
  seperti sebagai akan telah sudah belum masih lagi saja dia ia mereka kami kita saya aku kamu anda nya si sang tersebut tentang antara hingga sampai kepada terhadap mohon tolong jelaskan sebutkan ustadz ustad ustaz kiai min dong sih ya deh kok gak ga nggak ngga tak tidak bukan
  maksud maksudnya arti artinya pengertian definisi menurut kitab islam agama orang seseorang seorang hal sesuatu lebih sangat bisa dapat dilakukan melakukan terjadi mau ingin ku mu tuh nih kan udah habis setelah sesudah sebelum pakai memakai menggunakan suka aja banget sering selalu tadi kemarin besok nanti dulu buat sambil terus jadi yg sm dgn utk
  assalamualaikum assalamu alaikum wr wb warahmatullahi wabarakatuh permisi maaf tanya nanya bertanya pertanyaan menanyakan izin afwan mimin admin pak bu bang kak mas mbak gan sis guys soalnya katanya sebenarnya sebetulnya kira kiranya gitu begitu begini gini tapi tetapi namun namanya biar mending mendingan sedang sementara serta secara sesuai tiap setiap semua beberapa banyak sedikit cuma hanya doang malah justru ternyata mungkin kayak kayaknya biasanya kadang kadangkala pernah nah oh eh hmm wkwk hehe trims makasih terimakasih syukron terima kasih jawab jawabannya penjelasan penjelasannya info share dikit sekali sekalian misal misalnya umpama contohnya kasus kondisi keadaan posisi lah pas punya masuk ikut kalian anak2 teman2 benar benarkah betul betulkah apaan emang emangnya memang yah loh toh kek mana mah teh atuh sama bagi sekarang jaman zaman kena terkena dapet euy je wae`));
export const RINGAN = new Set(larik("hukum hukumnya boleh bolehkah wajib wajibkah harus haruskah haram haramkah sah sahkah cara caranya berapa kapan mengapa kenapa siapa mana syarat rukun sunnah makruh halal halalkah batal batalkah doa contoh macam jenis dalil hadits ayat dosa dosakah berdosa tata perlu perlukah waktu jam minta"));

// ---------- ejaan, singkatan, bahasa sehari-hari ----------
const EJAAN = [[/\b(?!slot\b)(sh?|s)[ao]?l+[aou]+(t|th|d|et)\b/g, "sholat"], [/sh?ol?at|shalat|salat|sholad/g, "sholat"], [/\bd?h?z?[uo]h[uo]r\b|dhuhur|dzuhur|zhuhur|lohor/g, "zuhur"], [/s[hy]?ub[uo]h/g, "subuh"], [/w[uo]dh?l?h?[uo]k?\b/g, "wudhu"], [/sya?fi+i?/g, "syafii"], [/r[ao]m[ao]dh?l?[ao]n/g, "ramadhan"],
  [/jum+at|jumm?uat/g, "jumat"], [/q[ou]r?['’ ]?an\b|kur['’ ]?an\b|qur an/g, "quran"], [/tay+am+[uo]m/g, "tayammum"], [/junub|j[ae]nabah|jinabat|jinabah|junup/g, "junub"], [/istinja[ak]?h?\b/g, "istinja"], [/khamar\b|khomr|khomer|homer/g, "khamr"], [/ha[iy]dh?l?\b|khaid\b|haed\b/g, "haid"], [/zakah\b|jakat\b/g, "zakat"], [/\bdh?l?u?ha\b/g, "dhuha"], [/hadis\b|hadist\b/g, "hadits"], [/ta?hiy+at|tahyat/g, "tahiyat"],
  [/\b(ma[gq]?h?r?ib|magrip|mahrib|mgrib)\b/g, "maghrib"], [/\b(ashar|asar|asyar|ashr)\b/g, "ashar"], [/\bisya+k?\b/g, "isya"], [/u?mroh\b/g, "umrah"], [/^alfatih/g, "fatih"], [/fatekah|fateh?ah|fatihh?ah|fatiha\b/g, "fatihah"], [/jama+[ae]?h\b|jema+h\b/g, "jamaah"], [/\bjama\b/g, "jamak"], [/nip?as\b/g, "nifas"], [/\bnajiz\b|\bnajish?\b/g, "najis"], [/mus?ho?la\b|mushol+a\b|musol+a\b/g, "musholla"], [/masy?jid|mesjid|masjit/g, "masjid"],
  // istilah tajwid: banyak cara menulisnya, bunyinya satu
  [/\bid+h?g+h?[ao]m\b/g, "idgham"], [/\bi(dh?|z|dz|th)h?h[ao]r\b/g, "izhar"], [/\bi(q|k)l[ao]b\b/g, "iqlab"], [/\bikh?fa[ka]?h?\b/g, "ikhfa"], [/\bbi+gh?un+ah?\b/g, "bighunnah"], [/\bbi+l[ao]+gh?un+ah?\b/g, "bilaghunnah"], [/\bgh?un+ah\b/g, "ghunnah"], [/\b[qk][ao]l[qk][ao]l[aeo]h?\b/g, "qalqalah"], [/\bs[yh]?u[gq]h?r[ao]h?\b/g, "sughra"], [/\bkubr[ao]h?\b/g, "kubra"], [/\bsy?afaw[iy]+h?\b/g, "syafawi"],
  [/\b(th[oa]b+i+|tob+i+)\b/g, "thabii"], [/\bl[ae]y+in\b|\blien\b/g, "lin"], [/\bs[hy]?il+ah\b/g, "shilah"], [/\b[qk][ao]s[hy]?ir[aoe]h?\b/g, "qashirah"], [/\bt[ho]?[ao]w+i+l[aoe]h?\b/g, "thawilah"], [/\bmut+[ao]s+h?il\b/g, "muttashil"], [/\bmu(n|m)f[ao]s+h?il\b/g, "munfashil"], [/\bar+i(d|dl|dh|th)\b/g, "aridh"], [/\biw[ao](d|dl|dh|t)\b/g, "iwadh"], [/\bfar[qk]i?\b/g, "farq"],
  [/\bmarbut+h?[ao]h?\b/g, "marbuthah"], [/\b[qk][ao]m[ao]r[iy]+[ao]h?\b/g, "qamariyah"], [/\bs[yh]?ams[iy]+[ao]h?\b/g, "syamsiyah"], [/\bmu[qk][ao]t+h?t?h?[ao]+h?\b/g, "muqaththaah"], [/\bs[hy]?[ao]f+i+r\b/g, "shafir"], [/\bith?b[ao][qk]\b/g, "ithbaq"], [/\bt[ao]fk?h+im\b/g, "tafkhim"], [/\bt[ao]r[qk]i+[qk]\b/g, "tarqiq"], [/\bmak?h[aou]?r[aoi]j\b/g, "makhraj"], [/\bmak?h?[ao]rijul\b/g, "makharijul"],
  [/\bs[hy]?akth?[aeo]h?\b/g, "saktah"], [/\bis[yh]?mam\b/g, "isymam"], [/\bim[ao]l[ao]h?\b/g, "imalah"], [/\bgh?[ao]r[ie]+b\b/g, "gharib"], [/\bwas+h?[ao]l\b/g, "washal"], [/\bq[ao]th?[ao]h?\b/g, "qatha"], [/\bma[qk]t+h?u+[hk]?\b/g, "maqthu"], [/\bma[uw]?s+h?ul\b/g, "maushul"]];
// «mati» pada huruf berarti sukun, bukan meninggal
const frasa = t => t.replace(/qur an\b/g, "quran").replace(/\b(nun|mim|lam|huruf|harakat|ra|ro|dal|qaf) mati\b/g, "$1 sukun").replace(/\bta marbuth?ah?\b/g, "ta marbuthah");
const GAUL = new Map(Object.entries({
  mandiin: "memandikan", ngadep: "menghadap", keselek: "tertelan", dibolehin: "dibolehkan", bolehga: "boleh tidak", gapapa: "boleh", gpp: "boleh", pipisin: "kencing", nyium: "mencium", ngobrolin: "membicarakan", ninggalin: "meninggalkan", bayarin: "membayarkan", nyembelih: "menyembelih",
  mantul: "memantul", dipantulin: "dipantulkan", bedain: "perbedaan", ngebedain: "perbedaan", bedakan: "perbedaan", membedakan: "perbedaan", 
  kecepetan: "terlalu cepat", cepetan: "cepat",
  mulu: "terus", ditegor: "ditegur", negor: "menegur", kulli: "kuli", kosan: "kontrakan", doang: "saja", mempan: "berguna",
  terusan: "terus menerus", mikirin: "memikirkan", nangisin: "menangisi", ngrawat: "merawat", ngurus: "mengurus", ngurusin: "mengurus",
  ujan: "hujan", keujanan: "kehujanan", taun: "tahun", taon: "tahun", item: "hitam", gede: "besar", gedhe: "besar", tetep: "tetap", tetp: "tetap", nyebar: "menyebarkan", nyebarin: "menyebarkan", ngerjain: "mengerjai", ngucapin: "mengucapkan", ngerayain: "merayakan", nahan: "menahan", nahanin: "menahan", putusin: "putus", mager: "malas",
  slaman: "bersalaman", salaman: "bersalaman", dikabulin: "dikabulkan", bener: "benar", seger: "segar", dateng: "datang", datengnya: "datang", ngantri: "antre", ktiduran: "tertidur",
  // singkatan
  lma: "lama", lm: "lama", it: "itu", bwt: "buat", bt: "buat", pke: "pakai", pk: "pakai", bls: "membalas", balas: "membalas", smbil: "sambil", smbl: "sambil", ama: "sama", mnta: "meminta", minta: "meminta", slh: "salah", bnr: "benar", bca: "baca", kluar: "keluar", msk: "masuk", ap: "apa", pa: "apa", apkh: "apakah", hbs: "habis", dtg: "datang", tgl: "tanggal", jm: "jam", mlm: "malam", pg: "pagi", sore: "sore", skali: "sekali", alfatihah: "fatihah", anu: "", amma: "",
  yg: "yang", dgn: "dengan", dg: "dengan", dlm: "dalam", dr: "dari", utk: "untuk", tdk: "tidak", gk: "tidak", tak: "tidak", engga: "tidak", enggak: "tidak", kagak: "tidak", ndak: "tidak", gada: "tidak ada", gaada: "tidak ada", blm: "belum", blum: "belum", belom: "belum", sdh: "sudah", udh: "sudah", dah: "sudah", krn: "karena", karna: "karena", krna: "karena", jd: "jadi", jg: "juga", jgn: "jangan", kl: "kalau", klau: "kalau", kalo: "kalau", klo: "kalau", kalu: "kalau", bs: "bisa", bgt: "banget", bgmn: "bagaimana", gmn: "bagaimana", gmna: "bagaimana", gimna: "bagaimana", bgaimana: "bagaimana", knp: "kenapa", knapa: "kenapa", brp: "berapa", brapa: "berapa", brpa: "berapa", kpn: "kapan", spy: "supaya", skrg: "sekarang", sblm: "sebelum", sblum: "sebelum", stlh: "setelah", ssdh: "sesudah", sy: "saya", sya: "saya", org: "orang", ortu: "orang tua", ust: "ustadz", hr: "hari", hri: "hari", thn: "tahun", bln: "bulan", mnt: "menit", jt: "juta", rb: "ribu", bbrp: "beberapa", trs: "terus", trus: "terus", tp: "tapi", tpi: "tapi", sm: "sama", dll: "", dsb: "", pd: "pada", spt: "seperti", hrs: "harus", hrus: "harus", bkn: "bukan", msh: "masih", lg: "lagi", dpt: "dapat", dpet: "dapat", kmr: "kamar", tmn: "teman", smpe: "sampai", smpai: "sampai", mksd: "maksud", hkm: "hukum", hkum: "hukum", plg: "paling", bkl: "bakal", jmt: "jumat", jmat: "jumat", rmdhn: "ramadhan", wdhu: "wudhu", shlt: "sholat", slt: "sholat", slat: "sholat", qrn: "quran", alquran: "quran", qoran: "quran", koran: "quran", imm: "imam", mkmm: "makmum", mandib: "mandi wajib",
  // bahasa sehari-hari
  bhs: "bahasa", indo: "indonesia", temen: "teman", temenan: "berteman", males: "malas", megang: "memegang", pegang: "memegang", nangis: "menangis", ngejek: "mengejek", ngatain: "mengejek", ngaji: "mengaji", ngafal: "menghafal", ngapal: "menghafal", ngapalin: "menghafal", ngafalin: "menghafal", hapal: "hafal", hapalan: "hafalan", apal: "hafal", apalan: "hafalan", pake: "pakai", make: "pakai", pakek: "pakai", sampe: "sampai", nyampe: "sampai", nyampek: "sampai", cewek: "perempuan", cewe: "perempuan", wanita: "perempuan", ukhti: "perempuan", muslimah: "perempuan", cowok: "laki", cowo: "laki", pria: "laki", ikhwan: "laki", akhwat: "perempuan", duit: "uang", minjem: "meminjam", minjam: "meminjam", marahan: "bermusuhan", minjemin: "meminjamkan", minjamin: "meminjamkan", nyolong: "mencuri", nyuri: "mencuri", ngutil: "mencuri", maling: "mencuri", nyontek: "menyontek", contek: "menyontek", mencontek: "menyontek", boong: "bohong", bohongin: "bohong", ngibul: "bohong", dusta: "bohong", tobat: "taubat", sembahyang: "sholat", pipis: "kencing", ngompol: "kencing", pup: "berak", bab: "berak", eek: "berak", boker: "berak", beol: "berak", umroh: "umrah", ngantuk: "mengantuk", nyesel: "menyesal", pingin: "ingin", pengen: "ingin", pengin: "ingin", kepingin: "ingin", pgn: "ingin", nyembelih: "menyembelih", motong: "memotong", nyewa: "menyewa", ngontrak: "menyewa", nyicil: "mencicil", kredit: "cicilan", ngutang: "berutang", hutang: "utang", ngutangin: "mengutangkan", nagih: "menagih", bayarin: "membayar", dagang: "jual beli", jualan: "jual beli", ngejual: "menjual", istiqomah: "istiqamah", istikomah: "istiqamah", konsisten: "istiqamah", aqiqoh: "aqiqah", akikah: "aqiqah", akikahan: "aqiqah", iqomah: "iqamah", komat: "iqamah", qomat: "iqamah", kamat: "iqamah", mens: "haid", menstruasi: "haid", dapet: "dapat", adzan: "azan", ajan: "azan", adan: "azan", dzikir: "zikir", dikir: "zikir", jikir: "zikir", ghosob: "ghasab", gosob: "ghasab", ghasab: "ghasab", ngegosip: "ghibah", gosip: "ghibah", ngegibah: "ghibah", gibah: "ghibah", menggunjing: "ghibah", gunjing: "ghibah", ngomongin: "ghibah", ghibahin: "ghibah", muamalat: "muamalah", bawa: "membawa", lupain: "lupa", kelupaan: "lupa", kelewat: "terlewat", kelewatan: "terlewat", nyentuh: "menyentuh", kesentuh: "menyentuh", tersentuh: "menyentuh", kesenggol: "menyentuh", nyenggol: "menyentuh", kepegang: "memegang", nikahin: "menikah", kawin: "menikah", merit: "menikah", kawinan: "pernikahan", kondangan: "undangan pernikahan", ceraiin: "cerai", nyerein: "cerai", talaq: "talak", thalaq: "talak", mahrom: "mahram", muhrim: "mahram", kiblat: "qiblat", witr: "witir", tahajjud: "tahajud", tahajut: "tahajud", taraweh: "tarawih", teraweh: "tarawih", trawih: "tarawih", traweh: "tarawih", ied: "id", idul: "id", iedul: "id", lebaran: "hari raya", gusti: "allah", dongkol: "marah", emosi: "marah", ngamuk: "marah", baper: "tersinggung", bolos: "meninggalkan", ninggalin: "meninggalkan", ditinggal: "meninggalkan", ditinggalkan: "meninggalkan", tinggalin: "meninggalkan", mushab: "mushaf", kyai: "kiai", bapak: "ayah", bokap: "ayah", papa: "ayah", abi: "ayah", emak: "ibu", nyokap: "ibu", mama: "ibu", mamah: "ibu", ummi: "ibu", umi: "ibu", bunda: "ibu", mak: "ibu", bocil: "anak", adek: "adik", ade: "adik", bini: "istri", laki2: "laki", cuan: "untung", gajian: "gaji", ngerokok: "merokok", rokokan: "merokok", udud: "merokok", vape: "vape", minum2an: "minuman", nyium: "mencium", cium: "mencium", nyicip: "mencicipi", nyobain: "mencicipi", icip: "mencicipi", nelen: "menelan", nelan: "menelan", ketelen: "tertelan", ketelan: "tertelan", ngeluarin: "mengeluarkan", kecebur: "kemasukan", kejatuhan: "kemasukan", kejatohan: "kemasukan", kecipratan: "terkena percikan", kena: "terkena", kecium: "tercium", ngebunuh: "membunuh", bunuh: "membunuh", ngelawan: "melawan", ngebantah: "membantah", bantah: "membantah", nyuruh: "menyuruh", disuruh: "menyuruh", ngajak: "mengajak", ngajar: "mengajar", ngajarin: "mengajar", dengerin: "mendengar", denger: "mendengar", dengar: "mendengar", mendengarkan: "mendengar", nonton: "menonton", nton: "menonton", liat: "melihat", lihat: "melihat", ngeliat: "melihat", ngelihat: "melihat", mandang: "memandang", maen: "main", mainan: "main", ngegame: "main game", gim: "game", hape: "hp", handphone: "hp", ponsel: "hp", smartphone: "hp", gadget: "hp", telepon: "hp", hempon: "hp", wa: "whatsapp", wasap: "whatsapp", sms: "whatsapp", chat: "whatsapp", chatting: "whatsapp", chattingan: "whatsapp", dm: "whatsapp", toilet: "wc", kakus: "wc", jamban: "wc", jamuran: "jamur", rame: "ramai", bareng: "bersama", barengan: "bersama", sendirian: "sendiri", ndiri: "sendiri", capek: "lelah", cape: "lelah", cepet: "cepat", telat: "terlambat", telatan: "terlambat", kesiangan: "kesiangan", bangunin: "membangunkan", ketinggalan: "tertinggal", keburu: "terburu", buru2: "terburu", pusing: "sakit", puyeng: "sakit", meriang: "sakit", sembuh: "sembuh", koid: "meninggal", tewas: "meninggal", wafat: "meninggal", mati: "meninggal", mampus: "meninggal", almarhum: "meninggal", almarhumah: "meninggal", ngubur: "mengubur", nguburin: "mengubur", kuburan: "kubur", makam: "kubur", pemakaman: "kubur", pusara: "kubur", ziaroh: "ziarah", jiarah: "ziarah", ziyarah: "ziarah", nyekar: "ziarah kubur", tahlil: "tahlilan", yasinan: "yasinan", slametan: "tahlilan", selametan: "tahlilan", kenduri: "tahlilan", kirimin: "mengirim", ngirim: "mengirim", kirim: "mengirim", sodaqoh: "sedekah", shodaqoh: "sedekah", sodakoh: "sedekah", shadaqah: "sedekah", sadaqah: "sedekah", sedekahan: "sedekah", infaq: "infak", nabung: "menabung", bawang: "bawang", jengkol: "bawang", pete: "bawang", kodok: "katak", swike: "katak", bekecot: "bekicot", keong: "bekicot", kerang: "kerang", rajungan: "kepiting", ketam: "kepiting", yuyu: "kepiting", doggy: "anjing", guguk: "anjing", meong: "kucing", kucin: "kucing", celeng: "babi", pork: "babi", tatto: "tato", ngetato: "tato", bertato: "tato", pacar: "pacaran", berpacaran: "pacaran", gebetan: "pacaran", mantan: "pacaran", ldr: "pacaran", taaruf: "taaruf", kripto: "kripto", crypto: "kripto", bitcoin: "kripto", btc: "kripto", forex: "trading", lootbox: "judi", slot: "judi", togel: "judi", taruhan: "judi", judol: "judi", qurban: "kurban", korban: "kurban", udhiyah: "kurban", ngusap: "mengusap", usap: "mengusap", nyuci: "mencuci", cuci: "mencuci", ngebasuh: "membasuh", basuh: "membasuh", bebersih: "bersuci", nyuciin: "mencuci", ngelap: "mengelap", lap: "mengelap", dilap: "mengelap", ngepel: "mengepel", cebok: "istinja", cawik: "istinja", tisue: "tisu", tissue: "tisu", tissu: "tisu", ngupil: "mengupil", kentot: "kentut", ngentut: "kentut", kecepirit: "berak", cepirit: "berak", mencret: "berak", diare: "berak", beser: "beser", anyang: "beser", ngences: "air liur", iler: "air liur", ngiler: "air liur", ludah: "ludah", ingus: "ingus", dahak: "dahak", riak: "dahak", muntahan: "muntah", gumoh: "muntah", mutah: "muntah", keringetan: "keringat", gosokan: "gosok", sikatan: "sikat", odol: "pasta gigi", siwakan: "siwak", sabunan: "sabun", samponan: "sampo", shampo: "sampo", shampoo: "sampo", keramas: "keramas", kramas: "keramas", rambutan: "rambut", kutek: "kuteks", cutex: "kuteks", kutex: "kuteks", inai: "pacar kuku", henna: "pacar kuku", hena: "pacar kuku", skincare: "makeup", kosmetik: "makeup", bedak: "makeup", lipstik: "makeup", lipstick: "makeup", foundation: "makeup", sunscreen: "makeup", dandan: "makeup", berdandan: "makeup", softlens: "lensa", plester: "perban", hansaplast: "perban", gips: "perban", gipsan: "perban", tensoplas: "perban", kaos: "baju", celana: "celana", sarung: "sarung", jilbab: "kerudung", hijab: "kerudung", krudung: "kerudung", mukenah: "mukena", rukuh: "mukena", kopyah: "peci", kopiah: "peci", songkok: "peci", topi: "peci", sendal: "sandal", ngewarnain: "mewarnai", semir: "menyemir", nyemir: "menyemir", disemir: "menyemir", cat: "mengecat", jenggot: "jenggot", brewok: "jenggot", janggut: "jenggot", kumisan: "kumis", tindik: "tindik", tindikan: "tindik", ditindik: "tindik", kalungan: "kalung", gelangan: "gelang", cincinan: "cincin", ultah: "ulang tahun", milad: "ulang tahun", birthday: "ulang tahun", natalan: "natal", imlek: "natal", valentine: "valentine", nyalain: "menyalakan", petasan: "petasan", nyanyi: "menyanyi", bernyanyi: "menyanyi", nyanyian: "menyanyi", lagu: "musik", nasyid: "musik", kpop: "musik", dangdut: "musik", musikan: "musik", sholawatan: "sholawat", selawat: "sholawat", solawat: "sholawat", sholawat: "sholawat", shalawat: "sholawat", joget: "joget", dance: "joget", menari: "joget", goyang: "joget", ngebut: "ngebut", begadang: "begadang", rebahan: "tidur", ketiduran: "tertidur", keterusan: "terus", bobo: "tidur", bobok: "tidur", tiduran: "berbaring", selonjoran: "berbaring", tengkurep: "tengkurap", ngimpi: "mimpi", mimpiin: "mimpi", sihir: "sihir", santet: "sihir", dukun: "dukun", paranormal: "dukun", ramalan: "ramal", zodiak: "ramal", horoskop: "ramal", primbon: "ramal", weton: "ramal", jimat: "jimat", ajimat: "jimat", azimat: "jimat", susuk: "jimat", nyogok: "suap", sogok: "suap", nyuap: "suap", suapan: "suap", risywah: "suap", korup: "korupsi", bajakan: "bajakan", crack: "bajakan", ngopi: "kopi", vaksinasi: "vaksin", imunisasi: "vaksin", vaksinnya: "vaksin", suntikan: "suntik", disuntik: "suntik", injeksi: "suntik", infusan: "infus", diinfus: "infus", bekam: "bekam", hijamah: "bekam", donorin: "donor", kb: "kontrasepsi", kondom: "kontrasepsi", spiral: "kontrasepsi", ivf: "bayi tabung", ngelahirin: "melahirkan", lahiran: "melahirkan", bersalin: "melahirkan", brojol: "melahirkan", bumil: "hamil", mengandung: "hamil", busui: "menyusui", nyusuin: "menyusui", netek: "menyusui", asi: "menyusui", sunat: "khitan", sunatan: "khitan", disunat: "khitan", khitanan: "khitan", sunah: "sunnah", sunat2: "sunnah", masturbasi: "onani", coli: "onani", colmek: "onani", ngocok: "onani", bokep: "pornografi", porno: "pornografi", pornhub: "pornografi", jorok: "pornografi", ngewe: "berhubungan", ml: "berhubungan", ngeseks: "berhubungan", seks: "berhubungan", sex: "berhubungan", jima: "berhubungan", jimak: "berhubungan", bersetubuh: "berhubungan", senggama: "berhubungan", bersenggama: "berhubungan", intim: "berhubungan", ayam2an: "ayam", pesbuk: "facebook", ig: "instagram", yt: "youtube", shopeepay: "shopee", spaylater: "paylater", gopaylater: "paylater", kredivo: "paylater", akulaku: "pinjol", ojol: "ojek", grab: "ojek", gojek: "ojek", bpjs: "asuransi", insurance: "asuransi", kpr: "cicilan", leasing: "cicilan", nyicilan: "cicilan", angsuran: "cicilan", ngangsur: "mencicil", kerjaan: "pekerjaan", ngantor: "bekerja", lembur: "bekerja", kerja: "bekerja", sekola: "sekolah", kul: "kuliah", ngampus: "kuliah", mondok: "mondok", nyantri: "mondok", pesantren: "pondok", boarding: "pondok", gurunya: "guru", dosen: "guru", ustadzah: "guru", pinter: "pintar", bego: "bodoh", dongo: "bodoh", bloon: "bodoh", bete: "bosan", bosen: "bosan", galau: "sedih", stres: "sedih", stress: "sedih", depresi: "sedih", insecure: "minder", overthinking: "gelisah", cemas: "gelisah", anxiety: "gelisah", kuatir: "khawatir", was2: "waswas", waswas: "waswas", parno: "waswas", sirik: "iri", jeles: "iri", cemburu: "cemburu", kepo: "kepo", dendam: "dendam", musuhan: "bermusuhan", dieman: "tidak bertegur sapa", diemin: "tidak bertegur sapa", diam2an: "tidak bertegur sapa", diemdieman: "tidak bertegur sapa", maafin: "memaafkan", maapin: "memaafkan", kasar: "kasar", misuh: "berkata kasar", toxic: "berkata kasar", nyumpahin: "melaknat", sumpahin: "melaknat", kutuk: "melaknat", ngutuk: "melaknat", ngebully: "bully", bullying: "bully", dibully: "bully", mbully: "bully", ngeprank: "prank", pahalanya: "pahala", ganjaran: "pahala", fadhilah: "keutamaan", fadilah: "keutamaan", faedah: "keutamaan", manfaat: "keutamaan", hikmah: "hikmah", bathuk: "dahi", jidat: "dahi", kening: "dahi", sikut: "siku", dengkul: "lutut", mata2: "mata", idung: "hidung", kuping: "telinga", tangan2: "tangan", jempol: "jari", telunjuk: "telunjuk", kacamata: "kacamata", bejana: "bejana", ember: "bak", gayung: "bak", bathtub: "bak", toren: "tandon", jeding: "bak", kulah: "bak", beda: "perbedaan", bedanya: "perbedaan", perbedaannya: "perbedaan", kedaluwarsa: "kadaluarsa", expired: "kadaluarsa", ngemil: "makan", nyemil: "makan", jajan: "makan", mam: "makan", maem: "makan", sarapan: "makan", buka: "berbuka", bukber: "berbuka", saur: "sahur", shaur: "sahur", sauran: "sahur", mokel: "membatalkan puasa", mokah: "membatalkan puasa", batalin: "membatalkan", ngebatalin: "membatalkan", ngebatalkan: "membatalkan", gabung: "menggabungkan", digabung: "menggabungkan", gabungin: "menggabungkan", ngulang: "mengulang", ulang: "mengulang", diulang: "mengulang", ngulangin: "mengulang", ganti: "mengganti", diganti: "mengganti", gantiin: "mengganti", qadla: "qadha", qodho: "qadha", qodo: "qadha", kodho: "qadha", kodo: "qadha", qada: "qadha", kada: "qadha", nyaur: "membayar", bayar: "membayar", dibayar: "membayar", kelonggaran: "keringanan", rukhsah: "keringanan", rukhshah: "keringanan", kloset: "wc", rakaatnya: "rakaat", rekaat: "rakaat", rokaat: "rakaat", rakat: "rakaat", raka: "rakaat", roka: "rakaat", tuma: "thumaninah", tumaninah: "thumaninah", tumakninah: "thumaninah", sof: "shaf", saf: "shaf", shof: "shaf", shaff: "shaf", barisan: "shaf", masbuk: "masbuq", mabuq: "masbuq", mesbuk: "masbuq", makmun: "makmum", mamum: "makmum", makmom: "makmum", imem: "imam", ngimamin: "imam", ngimami: "imam", mengimami: "imam", khotib: "khatib", kotib: "khatib", khutbahnya: "khutbah", khotbah: "khutbah", kutbah: "khutbah", kotbah: "khutbah", ceramah: "khutbah", dhoif: "dhaif", doif: "dhaif", gerhana: "gerhana", istikhoroh: "istikharah", istikoroh: "istikharah", istikarah: "istikharah", istikhoro: "istikharah", dluha: "dhuha", duha: "dhuha", rowatib: "rawatib", robatib: "rawatib", qobliyah: "qabliyah", qabliah: "qabliyah", kobliyah: "qabliyah", badiyah: "badiyah", bakdiyah: "badiyah", nafilah: "sunnah", tilawah: "tilawah", sajdah: "tilawah", sajadah: "sajadah", tashahud: "tahiyat", tasyahud: "tahiyat", tasyahhud: "tahiyat", attahiyat: "tahiyat", itidal: "itidal", rukuk: "ruku", rukuknya: "ruku", rukunnya: "rukun", sujudnya: "sujud", sujut: "sujud", sujood: "sujud", solatnya: "sholat", jumatan: "sholat jumat", jumaah: "jumat", talqien: "talqin", talkin: "talqin", takjiah: "takziah", taziah: "takziah", takziyah: "takziah", taziyah: "takziah", melayat: "takziah", ngelayat: "takziah", layat: "takziah", mayat: "jenazah", mayit: "jenazah", mayyit: "jenazah", jenasah: "jenazah", jenajah: "jenazah", janazah: "jenazah", ngafanin: "mengafani", kafanin: "mengafani", mengkafani: "mengafani", warisan: "waris", mewarisi: "waris", faraid: "waris", faraidh: "waris", farait: "waris", wasiyat: "wasiat", hibahin: "hibah", kado: "hadiah", gift: "hadiah", giveaway: "undian", doorprize: "undian", lotre: "undian", kuis: "undian", arisan: "arisan", wakap: "wakaf", waqaf: "wakaf", ngembaliin: "mengembalikan", balikin: "mengembalikan", kembaliin: "mengembalikan", balik: "mengembalikan", nemu: "menemukan", nemuin: "menemukan", ketemu: "menemukan", ilang: "hilang", keilangan: "hilang", ngilangin: "menghilangkan", hilangin: "menghilangkan", ngerusak: "merusak", rusakin: "merusak", mecahin: "merusak", dipecat: "pecat", phk: "pecat", gajinya: "gaji", bos: "majikan", boss: "majikan", juragan: "majikan", nyimpen: "menyimpan", nitip: "menitip", titip: "menitip", titipin: "menitip", jastip: "menitip", dititipin: "menitip",
  // v18.2 bahasa santri, percakapan, dan daerah
  dikembaliin: "dikembalikan", dibalikin: "dikembalikan", nyiksa: "menyiksa", nyiksain: "menyiksa", nyakitin: "menyakiti", nyakiti: "menyakiti", nyelakain: "mencelakai", ngejualin: "menjual", jualin: "menjual", ngebeli: "membeli", beliin: "membelikan", nitipin: "menitipkan", nyari: "mencari", nyariin: "mencari", cariin: "mencari", ilangin: "menghilangkan", ngurangin: "mengurangi", nambahin: "menambah", ngebuang: "membuang", dibuangin: "dibuang", ngebakar: "membakar", ngebohongin: "bohong", boongan: "bohong", ngeboongin: "bohong", ngeles: "bohong", ngibulin: "bohong", nipu: "menipu", nipuin: "menipu", ditipuin: "ditipu", php: "ingkar janji", ngarep: "berharap", ngarepin: "berharap", ngatai: "mengejek", ngeledek: "mengejek", ledekin: "mengejek", diledekin: "diejek", dikatain: "diejek", diejekin: "diejek", nyindir: "menyindir", nyinyir: "mengejek", julid: "ghibah", gosipin: "ghibah", rumpi: "ghibah", ngerumpi: "ghibah", diomongin: "dighibahi", brantem: "berkelahi", berantem: "berkelahi", gelut: "berkelahi", tawuran: "berkelahi", ngambek: "marah", murka: "marah", sewot: "marah", mewek: "menangis", mewekan: "menangis", nyesek: "sedih", ambyar: "sedih", gundah: "gelisah", resah: "gelisah", ngeri: "takut", takutan: "takut", dimaafin: "dimaafkan", ngemaafin: "memaafkan", ngelupain: "melupakan", kelupa: "lupa", keinget: "ingat", inget: "ingat", ngingetin: "mengingatkan", ingetin: "mengingatkan", turu: "tidur", kebo: "tidur", merem: "tidur", ngelindur: "mimpi", melek: "bangun", kebangun: "bangun", ngebangunin: "membangunkan", mangan: "makan", madang: "makan", ngunyah: "makan", nyicipin: "mencicipi", ngombe: "minum", nenggak: "minum", ngudud: "rokok", ngevape: "vape", mabok: "mabuk", teler: "mabuk", miras: "khamr", ciu: "khamr", bir: "khamr", tuak: "khamr", ngelamar: "melamar", nembak: "pacaran", jadian: "pacaran", bucin: "pacaran", crush: "pacaran", doi: "pacar", ayang: "pacar", pdkt: "pacaran", nikahan: "pernikahan", mbojo: "nikah", pegatan: "cerai", cere: "cerai", cerei: "cerai", ditalak: "talak", bapake: "ayah", mamak: "ibu", babe: "ayah", simbah: "kakek", mbah: "kakek", eyang: "kakek", oma: "nenek", bocah: "anak kecil", bojo: "istri", suamiku: "suami", istriku: "istri", adus: "mandi", pakpung: "mandi", wudhuku: "wudhu", ngising: "berak", nguyuh: "kencing", pipisan: "kencing", kebelet: "menahan kencing", ngebet: "ingin", kecing: "kencing", kencingan: "kencing", entut: "kentut buang", prei: "libur", bolosan: "bolos", mbolos: "bolos", minggat: "kabur", nyelonong: "masuk tanpa izin", nyerobot: "merebut", ngerebut: "merebut", nyomot: "mengambil", ngambilin: "mengambil", ngembat: "mencuri", nyopet: "mencuri", copet: "mencuri", begal: "merampok", ngerampok: "merampok", nilep: "korupsi", sogokan: "suap", pungli: "suap", bati: "untung", laba: "untung", profit: "untung", utangan: "utang", nyicilin: "mencicil", upahan: "upah", honor: "upah", bayaran: "upah", sembayang: "sholat", jemaah: "jamaah", jamaahan: "jamaah", imamin: "mengimami", makmuman: "makmum", tarawehan: "tarawih", terawih: "tarawih", doha: "dhuha", wudu: "wudhu", wudlu: "wudhu", udhu: "wudhu", tayamum: "tayammum", junup: "junub", jinabat: "junub", janabah: "junub", doain: "mendoakan", ngedoain: "mendoakan", didoain: "didoakan", ngirimin: "mengirim pahala", nyadran: "ziarah kubur", poso: "puasa", puasaan: "puasa", sahuran: "sahur", imsyak: "imsak", ngabuburit: "menunggu berbuka", haidh: "haid", haed: "haid", pms: "haid", halangan: "haid", nipas: "nifas", stalking: "memata matai", ngepoin: "memata matai", ngintip: "mengintip", nyadap: "memata matai", spam: "mengganggu", ngeghosting: "ingkar janji", mengumpat: "berkata kasar", jancok: "berkata kasar", gabut: "waktu luang", nganggur: "waktu luang", nolep: "game", ngepush: "main game", mabar: "main game", nobar: "menonton", tontonan: "menonton", streaming: "menonton", jaman: "zaman", kek: "seperti", kayak: "seperti", gitu: "begitu", gini: "begini", makane: "maka", piye: "bagaimana", pripun: "bagaimana", kumaha: "bagaimana", nopo: "apa", opo: "apa", naon: "apa", sinten: "siapa", sopo: "siapa", saha: "siapa", ngendi: "di mana", dimane: "di mana", ora: "tidak", mboten: "tidak", henteu: "tidak", entek: "habis", entuk: "boleh", kenging: "boleh", keno: "boleh", napa: "kenapa", ngopo: "kenapa", ngapain: "apa yang dilakukan", ngapa: "kenapa",
}));
// kata yang memang ada dan tidak boleh dianggap salah ketik (di luar kosa kata kitab & bank)
const UMUM = larik(`selokan got comberan kasur bantal guling selimut sprei celana kaos oblong kemeja jaket jilbab kerudung peci sarung sandal jas dasi ranjang kuli tukang kontrakan kos ember gayung keran kloset sabun sampo odol handuk sisir kecoa nyamuk semut cicak tokek ular tikus kelinci hamster burung ikan ayam bebek kambing sapi bentak tegur ditegur menegur bolos cipratan percikan becek lumpur hujan banjir macet tol bus kereta pesawat kapal motor sepeda mobil angkot ojek kantor pabrik toko warung pasar mall sekolah asrama kampus kelas ujian ulangan rapor nilai skripsi tugas pr lomba juara piala medali baterai charger kabel wifi kuota aplikasi grup status foto video film lagu konser band gitar piano drum tiktok instagram youtube facebook whatsapp telegram twitter pilek batuk demam pusing mual muntah diare luka jahitan operasi infus suntik vaksin obat kapsul sirup minyak salep dokter bidan perawat klinik apotek hamil lahiran caesar bayi balita remaja dewasa janda duda mertua menantu ipar besan paman bibi om tante kakek nenek cucu cicit sepupu keponakan tetangga pacar mantan gebetan jomblo nembak putus balikan selingkuh cemburu kangen rindu galau bete kesal jengkel sebal sepi bosan jenuh lelah letih ngantuk begadang rajin merawat menahan mengerjai menyebarkan merayakan memikirkan menangisi mengucapkan melewati terlewat mengantre gurau mengganggu diantara dimana kemana darimana antar tetangga sepupu cewek cowok bareng coba dapatkan jadinya sendirian bolehnya misal kasih ngasih dikasih beri memberi diberi bikin membikin bilang ngomong omongan cerita nulis tulis menulis buka tutup simpan hapus pilih duduk berdiri jalan lari pulang pergi datang tiba kembali mulai berhenti lanjut cepat pelan lama sebentar dekat jauh besar kecil panjang pendek baru bekas bersih kotor basah kering panas dingin pagi siang sore malam subuh senin selasa rabu kamis sabtu ahad minggu januari februari maret april mei juni juli agustus september oktober november desember vaksin saham reksadana obligasi trading robot game gamer top up diamond akun shopee tokopedia lazada tiktok youtube instagram facebook whatsapp twitter telegram google internet wifi online offline aplikasi laptop komputer hp charger baterai kamera foto selfie video film drama anime kartun komik novel sinetron bioskop konser musik gitar piano drum band joget senam olahraga futsal bola basket renang berenang lari gym yoga sekolah kuliah kampus ujian ulangan pr tugas skripsi kelas kantor pabrik toko warung pasar mall restoran kafe hotel bank atm kartu transfer rekening tabungan deposito asuransi pinjol paylater cicilan pajak denda gaji bonus lembur pns polisi tentara dokter perawat bidan rumah sakit puskesmas obat tablet kapsul sirup salep antibiotik vitamin operasi bius rontgen usg infus suntik donor transfusi cuci darah ginjal kanker diabetes stroke jantung asma maag pilek batuk demam flu covid masker sanitizer alkohol parfum deodoran sabun sampo pasta tisu pembalut pampers popok softlens lensa kacamata behel gigi palsu kawat makeup kuteks tato tindik botox filler sulam alis bulu cukur waxing pomade gel hairspray mobil motor bus kereta pesawat kapal ojek taksi macet tol bensin jalan perjalanan mudik wisata piknik gunung pantai kemah pramuka upacara bendera hormat pancasila pemilu presiden partai demo negara indonesia korea jepang amerika jawa sunda lampung metro jakarta mekah madinah palestina israel natal valentine halloween imlek ulang tahun pesta nikahan resepsi prewedding tunangan lamaran pacaran selingkuh poligami siri janda duda bayi balita anak remaja dewasa lansia kakek nenek paman bibi sepupu keponakan mertua menantu ipar tiri angkat adopsi yatim piatu kucing anjing ayam bebek kelinci hamster burung ikan cumi udang kepiting kerang lobster katak bekicot belut lele ular buaya biawak tikus cicak tokek kecoa semut nyamuk lalat laba kalajengking belalang jangkrik ulat laron tawon madu sapi kambing kerbau kuda babi domba bakso sate sosis nugget mie sushi pizza burger keju gelatin msg kopi teh soda tape tapai permen coklat jeli cuka kecap rica bumbu label halal bpom warteg katering jasa makelar broker reseller dropship endorse iklan konten kreator adsense bajakan software fotokopi buku hak cipta mencontek joki nilai rapor beasiswa sogok suap korupsi pungli robot ai chatgpt bom teroris perang bunuh diri depresi psikolog hipnotis jin setan hantu pocong kesurupan ruqyah sihir jimat dukun ramal zodiak mimpi kiamat dajjal surga neraka kubur bidadari malaikat takdir cicak keringat ketombe panu jerawat bisul nanah luka lecet perban gips infeksi keputihan flek spotting pembalut tampon menstrual cup kista miom menopause hamil keguguran caesar kuret nifas asi sufor khitan laser robotik listrik lampu kipas ac kulkas mesin cuci laundry karpet sajadah lantai keramik kasur sprei seprai selimut bantal boneka patung mainan catur kartu remi domino gaple ludo slot judi togel lotre undian arisan koperasi bpjs pensiun prakerja bansos zakat infak donasi crowdfunding qris ewallet dana ovo gopay`);

// salah ketik: kosa kata yang dikenal, urut dari yang paling sering (rank kecil = lebih umum)
const _kenal = new Map(); let _ember = null, _akar = null; const _betul = new Map(), _nb = new Map();
export function pasangKata(l, utama) { for (const w of l) { if (!w || w.length < 2) continue; const a = _kenal.get(w); if (a === undefined) _kenal.set(w, utama ? 0 : _kenal.size + 1); else if (utama) _kenal.set(w, 0); } _ember = null; _akar = null; _betul.clear(); _nb.clear(); }
export const urutKata = k => { const r = _kenal.get(k); return r === undefined ? 1e6 : r || 0; };
for (const l of [[...HENTI], [...RINGAN], UMUM]) pasangKata(l);
pasangKata([...GAUL.values()].flatMap(v => v.split(" "))); pasangKata([...GAUL.keys()].filter(w => w.length > 4));
const _nama = new Set(); export const pasangNama = l => { for (const w of l) _nama.add(w); }; // nama orang & tempat di kitab: dikenal, tetapi bukan sasaran pembetulan
// bunyi: tulisan yang terdengar sama jadi sama (dz/z/j, kh/h, q/k, v/f/p, sy/s, dh/d …)
const bunyi = w => w.replace(/^(kh|h)(?=[aiueo])/, "h").replace(/(dz|zh|dh(?=[z])|j(?=ikir|akat|ina))/g, "z").replace(/([dstg])h|dl/g, (m, a) => a || "d").replace(/sy|ts/g, "s").replace(/kh/g, "h").replace(/q/g, "k").replace(/[vp]/g, "f").replace(/x/g, "s").replace(/oe/g, "u").replace(/([a-z])\1+/g, "$1").replace(/[kh]$/, "");
const HIDUP = /[aiueo]/, MIRIP = ["bp", "dt", "gk", "sz", "zj", "sc", "fv", "fp", "mn", "lr", "qk", "yi", "wu", "hk", "gh"].map(x => [x, x[1] + x[0]]).flat(), SEBELAH = "qwertyuiop asdfghjkl zxcvbnm".split(" ");
const dekatTombol = (a, b) => SEBELAH.some((r, i) => { const x = r.indexOf(a), y = r.indexOf(b); if (x >= 0 && y >= 0) return Math.abs(x - y) === 1; if (x < 0) return false; return [SEBELAH[i - 1], SEBELAH[i + 1]].some(s => s && s.indexOf(b) >= 0 && Math.abs(s.indexOf(b) - x) <= 1); });
const gantiHuruf = (a, b) => (a === b ? 0 : HIDUP.test(a) && HIDUP.test(b) ? 0.6 : MIRIP.includes(a + b) ? 0.6 : dekatTombol(a, b) ? 0.75 : 1);
// jarak dari ketikan s ke kata k: huruf hidup yang hilang dan huruf dobel murah, huruf mati yang berbeda mahal
export function jarak(s, k, maks) {
  const n = s.length, m = k.length; let p2 = null, p1 = [0];
  for (let j = 1; j <= m; j++) p1[j] = p1[j - 1] + (HIDUP.test(k[j - 1]) ? 0.45 : k[j - 1] === "h" ? 0.35 : 0.9);
  for (let i = 1; i <= n; i++) {
    const c = s[i - 1], p = [p1[0] + (c === s[i - 2] ? 0.2 : 0.9)]; let kecil = p[0];
    for (let j = 1; j <= m; j++) {
      const d = k[j - 1]; let v = p1[j - 1] + gantiHuruf(c, d);
      v = Math.min(v, p1[j] + (c === s[i - 2] ? 0.2 : c === "h" ? 0.35 : 0.9), p[j - 1] + (HIDUP.test(d) ? 0.45 : d === "h" ? 0.35 : d === k[j - 2] ? 0.2 : 0.9));
      if (p2 && c === k[j - 2] && s[i - 2] === d) v = Math.min(v, p2[j - 2] + 0.6);
      p[j] = v; if (v < kecil) kecil = v;
    }
    if (kecil > maks) return 9; p2 = p1; p1 = p;
  }
  return p1[m];
}
const huruf1 = w => ({ q: "k", v: "f", p: "f", b: "f", x: "s", z: "s", j: "s", c: "s", t: "d", w: "u", y: "i", g: "k", e: "a", o: "u" })[w[0]] || w[0];
function ember() { if (_ember) return _ember; const m = new Map(); _kenal.forEach((r, w) => { if (w.length < 3) return; const h = huruf1(w); (m.get(h) || m.set(h, []).get(h)).push([w, r, bunyi(w)]); }); return (_ember = m); }
// kata tak dikenal → kata terdekat yang dikenal. {w, j}: j = jaraknya; null bila tidak ada yang cukup dekat
export function betulkan(w) {
  if (_betul.has(w)) return _betul.get(w);
  const n = w.length, maks = n <= 3 ? 0.5 : n === 4 ? 0.95 : n <= 6 ? 1.25 : n <= 9 ? 1.75 : 2.3; let hasil = null, nilai = 99; const b = bunyi(w);
  const coba = (l, tambah) => { for (const [k, r, kb] of l) {
    if (k.length < n - 2 || k.length > n + (n < 5 ? 2 : 3)) continue;
    const j = (kb === b ? 0.1 : Math.min(jarak(w, k, maks), jarak(b, kb, maks) + 0.15)) + tambah; if (j > maks) continue;
    const v = j + (r === 0 ? 0 : r < 1500 ? 0.12 : 0.22) + Math.min(r, 8000) / 1e5; if (v < nilai) { nilai = v; hasil = { w: k, j }; } } };
  if (!/^\d+$/.test(w)) { coba(ember().get(huruf1(w)) || [], 0); if (n >= 4 && nilai > 0.7) for (const h of new Set([huruf1(w.slice(1)), ...(HIDUP.test(w[0]) ? ["h"] : [])])) if (h !== huruf1(w)) coba(ember().get(h) || [], 0.35); }
  if (_betul.size > 3000) _betul.clear(); _betul.set(w, hasil); return hasil;
}
// bentuk lisan: ngasih → mengasih, nangisin → menangisi, ngrawat → merawat, doaku → doa. Dipakai hanya bila hasilnya kata yang dikenal
function lisan(w) {
  if (_nb.has(w)) return _nb.get(w);
  const depan = x => { const o = [x], m = /^(nge|ng|ny|n|m)(.+)$/.exec(x); if (m) { const [, a, b] = m; o.push(...(a === "nge" ? ["me" + b, "menge" + b, b, "meng" + b] : a === "ng" ? ["meng" + b, "me" + b, "k" + b, b] : a === "ny" ? ["meny" + b, "s" + b, "c" + b] : a === "n" ? ["men" + b, "t" + b] : ["mem" + b, "p" + b])); } if (/^ke[a-z]{4,}/.test(x)) o.push("ter" + x.slice(2)); return o; };
  const akhir = /in$/.test(w) && w.length > 5 ? [w.slice(0, -2) + "kan", w.slice(0, -2) + "i", w.slice(0, -2)] : /(ku|mu)$/.test(w) && w.length > 4 ? [w.slice(0, -2), w] : [w];
  let h = null; for (const x of akhir) { for (const y of depan(x)) if (y !== w && y.length > 2 && _kenal.has(y) && (_kenal.get(y) < 6000)) { h = y; break; } if (h) break; }
  _nb.set(w, h); return h;
}
// kata berimbuhan dari akar yang dikenal ("ditegur" bila "menegur" ada) juga bukan salah ketik
const akar = w => { if (w.length < 6) return false; const d = dasar(w); if (d === w || d.length < 4) return false; if (!_akar) { _akar = new Set(); _kenal.forEach((r, x) => _akar.add(dasar(x))); _nama.forEach(x => _akar.add(dasar(x))); } return _akar.has(d); };
const dikenal = w => _kenal.has(w) || akar(w) || _nama.has(w) || GAUL.has(w) || w.length < 3 || /\d/.test(w) || (/(nya|kah|lah|pun)$/.test(w) && _kenal.has(w.replace(/(nya|kah|lah|pun)$/, "")));
// kata menempel: "batalwudhu", "mandiwajib"
function belah(w) { if (w.length < 8) return null; for (let i = 4; i <= w.length - 4; i++) { const a = w.slice(0, i), b = w.slice(i); if (_kenal.has(a) && _kenal.has(b) && _kenal.get(a) < 2500 && _kenal.get(b) < 2500) return [a, b]; } return null; }
const _ejaan = new Map();
const ejaKata = w => { let x = _ejaan.get(w); if (x !== undefined) return x; x = w; if (w.length > 2) for (const [r, g] of EJAAN) x = x.replace(r, g); if (_ejaan.size > 40000) _ejaan.clear(); _ejaan.set(w, x); return x; };
const ejaan = t => frasa(bersih(t)).replace(/\bal (qur|fatih)/g, "$1").replace(/[a-z]+/g, ejaKata);
// ketik = kata terakhir masih ditulis: dilengkapi, bukan dianggap salah
export function perbaiki(t, ketik) {
  const s = ejaan(t).replace(/([a-z])\1{2,}/g, "$1$1").replace(/([a-z]{3,})2(an|nya|in|kan)?\b/g, "$1$2"), kata = s.match(/[a-z0-9]+/g) || [], out = [], ganti = [], ragu = [];
  kata.forEach((w, i) => {
    if (kata[i + 1] && (w.length < 4 && !dikenal(kata[i + 1]) || /^(ah|i|iyah|at|an|ie)$/.test(kata[i + 1]) && !_kenal.has(w)) && _kenal.has(w + kata[i + 1])) { out.push(w + kata[i + 1]); kata[i + 1] = "ya"; return; } // "ta aruf", "i tikaf"
    const g = GAUL.get(w) ?? (/nya$/.test(w) ? GAUL.get(w.slice(0, -3)) : undefined); if (g !== undefined) return void (g && out.push(...g.split(" ")));
    if (dikenal(w)) return void out.push(w);
    if (ketik && i === kata.length - 1 && !/\s$/.test(t)) { const c = lengkapi(w); if (c) return void out.push(c); }
    const ls = lisan(w); if (ls) { ganti.push([w, ls]); return void out.push(...ejaan(GAUL.get(ls) || ls).split(" ")); }
    const d = kata[i + 1] && !dikenal(kata[i + 1]) && _kenal.has(w + kata[i + 1]) ? w + kata[i + 1] : ""; if (d) { kata[i + 1] = "ya"; ganti.push([w, d]); return void out.push(d); }
    const p = betulkan(w), b = (!p || p.j > 0.6) && belah(w); if (b) { ganti.push([w, b.join(" ")]); return void out.push(...b); }
    if (!p) return void out.push(w);
    const hasil = GAUL.get(p.w) || p.w; ganti.push([w, hasil]); if (p.j > 0.9) ragu.push(w); out.push(...ejaan(hasil).split(" ")); });
  return { kata: out, teks: out.join(" "), ganti, ragu };
}
function lengkapi(w) { if (w.length < 3) return null; let best = null, r0 = 1e9; for (const [k, r] of ember().get(huruf1(w)) || []) if (k.startsWith(w) && (r < r0 || (r === r0 && k.length < best.length))) { best = k; r0 = r; } return best && (GAUL.get(best) || best).split(" ")[0]; }
// teks kitab & bank: hanya disamakan ejaannya (tidak dibetulkan), murah untuk teks panjang
const _rapi = new Map();
export const rapi = t => frasa(bersih(t)).replace(/[a-z]+/g, w => { let x = _rapi.get(w); if (x === undefined) { x = ejaKata(w).replace(/[a-z]+/g, y => { const g = GAUL.get(y); return g === undefined ? y : g; }); if (_rapi.size > 40000) _rapi.clear(); _rapi.set(w, x); } return x; });

// ---------- kata dasar ----------
const TETAP = new Map(Object.entries({ hukuman: "hukuman", ulangan: "ulangansekolah", menyalami: "salaman", salaman: "salaman", bersalaman: "salaman", pendapatan: "pendapatan", bayaran: "bayaran", pakaian: "pakaian", sekarang: "sekarang", kereta: "kereta", sepatu: "sepatu", arisan: "arisan", kurban: "kurban", rajin: "rajin", meninggal: "meninggal", kemaluan: "kemaluan", masalah: "masalah", sekolah: "sekolah", jumlah: "jumlah", perempuan: "perempuan", bertemu: "temu", bertamu: "tamu", berlaku: "laku", perilaku: "perilaku", mengaku: "aku", berilmu: "ilmu", bekerja: "kerja", pekerja: "kerja", pekerjaan: "kerja", mengaji: "ngaji", ngaji: "ngaji", pengajian: "ngaji", belajar: "ajar", pelajar: "pelajar", pelajaran: "ajar", mengajar: "ajar", periksa: "periksa", pertama: "pertama", pernikahan: "nikah", perbedaan: "beda", keringanan: "ringan", keringat: "keringat", sedekah: "sedekah", bersedekah: "sedekah", berkah: "berkah", hewan: "hewan", teman: "teman", berteman: "teman", pertemanan: "teman", kepala: "kepala", perak: "perak", peraturan: "atur", keluarga: "keluarga", keluar: "keluar", mengeluarkan: "keluar", dikeluarkan: "keluar", pengeluaran: "keluar", terlambat: "lambat", pembatal: "batal", pembatalan: "batal", persen: "persen", permen: "permen", seperti: "seperti", selesai: "selesai", sebelah: "belah", penyakit: "sakit", penghasilan: "hasil", penghafal: "hafal", tahiyat: "tahiyat", kesiangan: "kesiangan", berpulang: "berpulang", peramal: "peramal", beramal: "beramal", perjalanan: "perjalanan", perkataan: "perkataan", mendiamkan: "mendiamkan", diamin: "diamin", belagu: "belagu", kemarin: "kemarin", kerudung: "kerudung", tentara: "tentara", menstruasi: "haid", sendiri: "sendiri", bersama: "sama", menyanyi: "nyanyi", nyanyi: "nyanyi", berapa: "berapa", beberapa: "beberapa", islami: "islam", surat: "surah", penggunaan: "guna", bernapas: "napas", nafas: "napas", bernafas: "napas", petani: "tani", pertanian: "tani", kesaksian: "saksi", keadaan: "ada", pemilik: "milik", memiliki: "milik", milik: "milik", kedua: "dua", ketiga: "tiga", bepergian: "pergi", berpergian: "pergi", sepergi: "pergi", keputihan: "keputihan", sepupu: "sepupu", keponakan: "keponakan", kesurupan: "kesurupan", pengantin: "pengantin", semalam: "malam", bermalam: "malam", semalaman: "malam", menopause: "menopause" }));
const AWAL_P = /^(akan|inum|andi|inta|asak|asuk|ulai|aaf|akam|usuh|alu|ulia|urah|anfaat|ain|imp)/, AWAL_T = /^(ikah|ilai|afkah|iat|azar|ajis|aik|afik|as[iy])/, AWAL_K = /^(ubur|afan|enal|ira|irim|umpul|ata(kan)?$|unci|urang|umur|ejar|embali|etahu|ulit|osong|unjung|utip|orban|andung|endal|ibas|enakan|emas|erjakan|erok|hawatir|uasai|ecil|eras)/;
const sukuAwal = x => /^[^aiueo]?[aiueo]/.test(x) || /^(sy|kh|gh|dh|th|zh|sh|dz|ts|ny|pr|kr|tr|br|kl)[aiueo]/.test(x);
const _dasar = new Map();
export function dasar(w) {
  if (w.length < 5) return w; const c = _dasar.get(w); if (c) return c;
  let x = w.replace(/(nya)$/, ""); if (/(ku|mu)$/.test(x) && !TETAP.has(x) && _kenal.has(x.slice(0, -2)) && !/^(ber|per|pe|me)/.test(x)) x = x.slice(0, -2); if (x.length === 3 && x !== w && _kenal.has(x)) return x; if (!TETAP.has(x) && x.length > 7) x = x.replace(/(kah|lah|pun)$/, ""); if (x.length < 4) x = w;
  const potong = t => TETAP.get(t);
  let h = potong(x);
  if (!h) {
    let p = x.replace(/^(memper|diper|keber|berke|member|pember|menge(?=c|t[iy]))/, ""); if (p.length < 4) p = x;
    if (p === x) {
      const v = p.slice(3), y = p.slice(4);
      if (/^(meny|peny)[aiueo]/.test(p)) p = "s" + y; else if (/^(meng|peng)/.test(p)) p = AWAL_K.test(y) ? "k" + y : y;
      else if (/^(mem|pem)[aiueo]/.test(p)) p = (AWAL_P.test(v) ? "m" : "p") + v; else if (/^(men|pen)[aiueo]/.test(p)) p = (AWAL_T.test(v) ? "n" : "t") + v;
      else if (/^(mem|pem|men|pen|ber|ter|per)[^aiueo]?[a-z]/.test(p)) p = v; else if (/^(me|pe)[lrwymn]/.test(p) || /^(di|ke|se|be|pe)/.test(p)) p = sukuAwal(p.slice(2)) ? p.slice(2) : p;
    }
    if (p.length >= 4 && sukuAwal(p)) x = p;
    h = potong(x);
    if (!h) { if (/kan$/.test(x) && x.length >= 7) x = x.slice(0, -3); else if (/an$/.test(x) && x.length >= 6) x = x.slice(0, -2); if (/i$/.test(x) && x.length >= 5) x = x.slice(0, -1); h = potong(x) || x; }
  }
  _dasar.set(w, h); return h;
}

// ---------- makna: ungkapan yang artinya sama → satu tanda ----------
// setiap baris: tanda | ungkapan lain … (kata pertama = yang dipakai). "a+b" = tersusun dari a dan b (dekat dengan keduanya)
const SAMA = `
haid | haid | lagi dapat | sedang dapat | datang bulan | tamu bulanan | halangan bulanan | lagi m | sedang m
nifas | nifas | darah melahirkan | darah setelah melahirkan
istihadhah | istihadhah | istihadah | darah penyakit
mandi+wajib | mandi wajib | mandi besar | mandi junub | mandi janabah | mandi jinabah | mandi hadats | mandi hadas | keramas wajib | mandi haid
junub | junub | hadats besar | hadas besar
hadats | hadats | hadas | hadats kecil | hadas kecil | belum wudhu | tanpa wudhu | tidak wudhu | tidak punya wudhu | tidak berwudhu
kentut | kentut | buang angin | keluar angin | buang gas
kencing | kencing | buang air kecil | air seni | air kencing | urine | urin
berak | berak | buang air besar | tinja | kotoran manusia
buang+air | buang air | buang hajat | istinja | bersuci setelah kencing
orangtua | orang tua | ibu bapak | ayah ibu | ibu ayah | ibu dan ayah | ayah dan ibu | kedua orang tua | bapak ibu
suami+istri | suami istri | pasutri
berhubungan | berhubungan | hubungan suami istri | berhubungan badan | hubungan badan | berhubungan intim | hubungan intim | hubungan seksual | berhubungan suami istri
lawan+jenis | lawan jenis | bukan mahram | ajnabi | ajnabiyah | beda jenis
mimpi+basah | mimpi basah | ihtilam
mani | mani | sperma | keluar mani | air mani
madzi | madzi | mazi | madi
wadi | wadi | wadhi
tahi | tahi | kotoran | tai | taik | feses
air+liur | air liur | liur | jilatan | dijilat | menjilat | jilat
quran | quran | al quran | mushaf | mushaf quran
kitabsuci | kitab suci | kitab allah | kitab kitab allah | kitab samawi | kitab kitab suci
hafal | hafal | hafalan | menghafal | tahfidz | tahfizh | tahfid | menghafalkan
murojaah | murojaah | murajaah | muroja | muraja | mengulang hafalan | muraja'ah | murojaah hafalan
jual+beli | jual beli | membeli | menjual | dijual | dibeli | berdagang | transaksi | perdagangan | bisnis
utang | utang | berutang | pinjaman | meminjam uang | pinjam uang | utang piutang | qardh
waswas | waswas | ragu ragu terus | was was
meninggal | meninggal | meninggal dunia | wafat | mati | berpulang | jenazah | mayit
kubur | kubur | kuburan | makam | pemakaman
ziarah+kubur | ziarah kubur | ziarah makam | berziarah | ziarah
tahlilan | tahlilan | tahlil | tujuh hari | 7 hari | 40 hari | 100 hari | seratus hari | empat puluh hari | peringatan kematian | haul kematian | selamatan
sujud+sahwi | sujud sahwi | sujud lupa
sujud+tilawah | sujud tilawah | ayat sajdah | ayat tilawah
sujud+syukur | sujud syukur
fidyah | fidyah | bayar fidyah | membayar fidyah
cebok | cebok | istijmar | beristinja
zakat+fitrah | zakat fitrah | zakat fitri | zakat badan | zakat beras | zakat lebaran | fitrah
zakat+gaji | zakat gaji | zakat profesi | zakat penghasilan | gaji zakat | penghasilan zakat | gaji bulanan
sikat+gigi | sikat gigi | gosok gigi | pasta gigi | menyikat gigi | menggosok gigi
bunga+bank | bunga bank | bunga pinjaman | bunga tabungan | bunga deposito
bayi+tabung | bayi tabung | inseminasi
donor+darah | donor darah | mendonorkan darah | transfusi darah | bekam
ulang+tahun | ulang tahun | hari lahir
maulid | maulid | maulid nabi | muludan | mauludan | kelahiran nabi
masbuq | masbuq | terlambat jamaah | terlambat sholat jamaah | tertinggal jamaah | terlambat berjamaah | makmum terlambat | tertinggal rakaat | ketinggalan rakaat | terlambat datang sholat
berhala | berhala
hari+raya | hari raya | idul fitri | idul adha | id fitri | id adha | sholat id
wc | wc | kamar mandi | kamar kecil | toilet
gigi | gigi
bohong | bohong | dusta | berbohong | berdusta | menipu
riya | riya | pamer | show off | ingin dipuji | cari muka
sombong | sombong | takabur | takabbur | angkuh | tinggi hati | congkak | belagu | songong
ujub | ujub | bangga diri | kagum pada diri sendiri
dengki | dengki | hasad | iri | iri hati | cemburu
silaturahmi | silaturahmi | silaturahim | silaturrahmi | silaturrahim | hubungan keluarga | persaudaraan
tidak+tegur | tidak bertegur sapa | tidak saling sapa | saling diam | mendiamkan | bermusuhan | tidak menyapa
sedekah | sedekah | infak | bersedekah | donasi | beramal | bantuan
musafir | musafir | bepergian | perjalanan | safar | mudik | bersafar | di jalan | perjalanan jauh | rihlah
tidur | tidur | tertidur | ketiduran
mengantuk | mengantuk | ngantuk
rambut | rambut
menyentuh | menyentuh | bersentuhan | memegang | sentuhan | menyenggol
sentuh+tangan | jabat tangan | bersalaman | salaman | berjabat tangan | menyalami
gambar | gambar | foto | lukisan | selfie | berfoto | menggambar | anime | kartun
musik | musik | alat musik | menyanyi | gitar | mendengar lagu
onani | onani | mastrubasi
pornografi | pornografi | video dewasa | film dewasa | situs dewasa
undian | undian | hadiah undian
judi | judi | berjudi | perjudian | judi online
suap | suap | sogokan | uang pelicin
penghasilan | penghasilan | gaji | upah | honor | bayaran | pendapatan
menonton | menonton | film | drama | bioskop | drakor | drama korea
game | game | main game | permainan | mobile legend | mobile legends | ml game | free fire | pubg
sihir | sihir | santet | guna guna | teluh | pelet
jin | jin | setan | hantu | kesurupan
ramal | ramal | meramal | peramal | dukun | zodiak
azan | azan
pakaian | pakaian | baju | celana | kaos | gamis | busana
aurat | aurat | kerudung | menutup aurat | buka aurat
perempuan | perempuan
laki | laki | lelaki | laki laki
anak | anak | anak kecil | anak anak | putra | putri
nikah+siri | nikah siri | nikah sirri | nikah bawah tangan | nikah diam diam | nikah tidak tercatat | nikah agama
beda+agama | beda agama | nonmuslim | non muslim | non islam | orang kafir | kristen | nasrani | orang kristen
hamil+zina | hamil di luar nikah | hamil duluan | hamil luar nikah | menikahi wanita hamil | nikah saat hamil | nikah hamil duluan
hewan+laut | kepiting | udang | cumi | kerang | ikan | hewan laut | binatang laut | seafood | lobster
katak | katak | bekicot | buaya | kura kura | penyu | hewan dua alam
serangga | serangga | belalang | laron | jangkrik | ulat | semut
haji | haji | berhaji | naik haji
umrah | umrah | berumrah
lailatulqadar | lailatul qadar | malam qadar | lailatul qodar | malam seribu bulan | malam lailatul qadar
tahajud | tahajud | sholat malam | qiyamul lail | qiyamullail
macet | macet | terjebak macet | kemacetan
bekerja | bekerja | kerja | pekerjaan | kantor | karyawan | buruh
belajar | belajar | menuntut ilmu | mencari ilmu
malas | malas | tidak semangat | hilang semangat | jenuh | bosan | futur
sedih | sedih | gelisah | putus asa | banyak masalah | tertekan
taubat | taubat | bertaubat | ampunan dosa | dosa diampuni
marah | marah | kesal | jengkel | sebal
durhaka | durhaka | membantah | melawan orang tua | membentak
sahur | sahur | makan sahur
berbuka | berbuka | buka puasa | iftar
tidak+puasa | tidak puasa | tidak berpuasa | meninggalkan puasa
qadha | qadha | mengganti | hutang puasa | utang puasa | mengqadha | membayar utang puasa
masker | masker | cadar | menutup mulut | penutup wajah
celana+panjang | isbal | celana di bawah mata kaki | celana melebihi mata kaki | celana kepanjangan | cingkrang
jenggot | jenggot | memotong jenggot | memelihara jenggot
menyemir | menyemir | menyemir rambut | mengecat rambut | mewarnai rambut | cat rambut | warna rambut
rambut+sambung | menyambung rambut | wig | hair extension | rambut palsu | konde
alis | alis | cukur alis | mencukur alis | mencabut alis | sulam alis
potong+kuku | potong kuku | memotong kuku | gunting kuku
tato | tato
rokok | rokok | merokok
vape | vape | rokok elektrik | rokok elektronik | vaping
khamr | khamr | minuman keras | miras | alkohol | arak | tuak | bir | wine | mabuk
ingin+mati | ingin mati | pengen mati | mau mati saja | bunuh diri | mengakhiri hidup | capek hidup | lelah hidup | tidak ingin hidup | malas hidup
mendiamkan | mendiamkan | musuhan | tidak saling bicara | diam diaman | cuekan | tidak saling sapa | tidak bertegur sapa | putus hubungan teman | diamin
lansia | lansia | nenek | kakek | lanjut usia | orang tua renta | sudah tua | tua renta | sepuh
kesiangan | kesiangan | terlambat bangun | bangun kesiangan | telat bangun
rajin | rajin | semangat | giat
bagi+hasil | bagi hasil | mudharabah | qiradh
beser | beser | kentut terus menerus | kentut terus | sering kentut | kencing terus menerus | keluar angin terus | kencing menetes
menolong | menolong | membantu | tolong menolong | gotong royong | menolong orang
memaafkan | memaafkan | pemaaf | maafkan | memberi maaf | dimaafkan
takziah | takziah | melayat | mengunjungi keluarga yang meninggal | belasungkawa
lisan | lisan | lidah | ucapan | perkataan | omongan | mulut
ghibah | ghibah | menggunjing | membicarakan orang | membicarakan keburukan | gosip | bergosip | membuka aib
adudomba | adu domba | mengadu domba | namimah | provokasi | memprovokasi
prasangka | prasangka | buruk sangka | suudzon | suudzan | su'uzhan | berpikiran buruk | curiga
mencuri | mencuri | pencurian | pencuri | curi
rezeki | rezeki | rizki | rezki | rejeki | riziki
jodoh | jodoh | calon istri | calon suami | pasangan hidup
kiamat | kiamat | akhir zaman | hari akhir | hari pembalasan
takdir | takdir | qada dan qadar | qadha dan qadar | qada qadar | ketentuan allah | nasib
sahabat+nabi | sahabat nabi | para sahabat | sahabat rasulullah
imunisasi | imunisasi | vaksin | vaksinasi
narkoba | narkoba | ganja | sabu | obat terlarang
`.trim().split("\n").map(b => b.split("|").map(x => x.trim()));
export const BAGIAN = new Map(); // tanda majemuk → kata penyusunnya
const _ungkap = new Map(); export const VARIAN = new Map(); let _panjang = 1; // VARIAN: tanda → semua ungkapannya (kata dasar)
const rapat = t => rapi(t).match(/[a-z0-9]+/g) || [];
for (const [k, ...l] of SAMA) { const tanda = k.replace("+", ""); if (k.includes("+")) BAGIAN.set(tanda, k.split("+").map(dasar)); for (const u of l) { const w = rapat(u).map(dasar); _panjang = Math.max(_panjang, w.length); _ungkap.set(w.join(" "), tanda); (VARIAN.get(tanda) || VARIAN.set(tanda, []).get(tanda)).push(w.join(" ")); } }
// yang disebut berbeda tidak boleh dipertukarkan: tanya haid jangan dijawab nifas
export const BEDA = [["haid", "nifas", "istihadhah"], ["zuhur", "ashar", "maghrib", "isya", "subuh"], ["emas", "perak"], ["suam", "istr"], ["laki", "perempuan"], ["imam", "makmum"], ["zakatfitrah", "zakatgaji", "dagang", "tani", "emas"], ["jamak", "qashar"], ["haji", "umrah"], ["rukun", "syarat", "sunnah", "batal", "adab", "larang", "makruh"], ["wudhu", "mandiwajib", "tayammum"], ["kurban", "aqiqah"], ["kucing", "anjing", "babi", "ayam", "cicak", "tikus"], ["hewanlaut", "katak", "serangga"], ["qunut", "tahiyat", "fatihah", "basmalah", "iftitah"], ["sujudsahwi", "sujudtilawah", "sujudsyukur"], ["ramadhan", "syawal", "rajab", "sya'ban", "arafah", "asyura", "senin"], ["kencing", "mani", "madzi", "wadi", "berak", "muntah", "darah", "keringat"], ["rokok", "khamr", "narkoba"], ["ayah", "ibu"], ["ruku", "sujud", "itidal"], ["talak", "khulu", "rujuk", "iddah"], ["tahajud", "witir", "tarawih", "dhuha", "rawatib", "istikharah", "gerhana", "jumat", "jenazah"], ["dengki", "sombong", "riya", "ujub", "ghibah", "bohong", "marah"], ["wasiat", "hibah", "wakaf", "waris"], ["gadai", "sewa", "utang"]];
const _beda = new Map(); BEDA.forEach((g, i) => g.forEach(x => _beda.set(x, [...(_beda.get(x) || []), i])));
export const kelompokBeda = k => _beda.get(k) || [];
// daftar pokok pikiran: [{k: tanda, a: kata aslinya, r: ringan}]
export function makna(kata) {
  const l = kata.map(w => ({ a: w, d: dasar(w) })), out = [];
  for (let i = 0; i < l.length; i++) {
    let n = 0, t = ""; for (let L = Math.min(_panjang, l.length - i); L > 0; L--) { const u = _ungkap.get(l.slice(i, i + L).map(x => x.d).join(" ")); if (u) { n = L; t = u; break; } }
    if (n) { out.push({ k: t, a: l.slice(i, i + n).map(x => x.a).join(" "), r: n === 1 && RINGAN.has(l[i].a) }); i += n - 1; continue; }
    if (l[i].a.length < 2 || HENTI.has(l[i].a) || HENTI.has(l[i].d)) continue;
    out.push({ k: l[i].d, a: l[i].a, r: RINGAN.has(l[i].a) || RINGAN.has(l[i].d) });
  }
  const lihat = new Set(); return out.filter(o => !lihat.has(o.k) && lihat.add(o.k));
}
export const maknaTeks = t => makna(rapat(t));

// ---------- yang ditanyakan ----------
const ASPEK = [["lama", /\b(berapa (lama|hari|bulan|tahun|menit|jam)|paling lama|sampai berapa|lamanya|batas waktu)\b/], ["waktu", /\b(kapan|jam berapa|pukul berapa|sampai kapan|waktunya|waktu (untuk|yang|sholat|terbaik|mustajab)|sejak kapan|umur berapa|usia berapa|mulai umur)\b/],
  ["jumlah", /\b(berapa|jumlah|seberapa|nishab|nisab|batasnya|minimal|maksimal|ukuran|takaran)\b/], ["cara", /\b(cara|caranya|tata cara|langkah|urutan|bagaimana (agar|supaya|sholat|wudhu|me[a-z]+|ber[a-z]+|mandi|puasa|adab)|agar|supaya|tips|mengatasi|menghilangkan|bacaan|lafaz|niatnya|biar|kiat|obatnya)\b/],
  ["siapa", /\b(siapa|kepada siapa|orang yang)\b/], ["alasan", /\b(kenapa|mengapa|hikmah|alasan|sebab apa|apa sebab)\b/], ["arti", /\b(apa itu|apakah itu|pengertian|definisi|artinya|apa arti|apa maksud|maksudnya|apa yang dimaksud|perbedaan|beda)\b/], ["dalil", /\b(dalil|hadits|ayatnya|dasarnya)\b/], ["utama", /\b(keutamaan|pahala|fadhilah|balasan)\b/],
  ["daftar", /\b(apa saja|sebutkan|macam|syarat|rukun|pembatal|yang membatalkan|jenis)\b/], ["hukum", /\b(boleh|bolehkah|hukum|hukumnya|haram|halal|dosa|berdosa|wajibkah|wajib|sah|sahkah|batal|batalkah|makruh|apakah|haruskah|harus|najis|najiskah|perlu|dilarang|kena|riba)\b/]];
export const aspek = teks => { const t = " " + teks + " ", l = ASPEK.filter(([, r]) => r.test(t)).map(([k]) => k); return /\b(rukun|syarat|macam|golongan|sunnah|pembatal|wajib)\b.*\b(ada berapa|berapa saja)\b|\b(ada berapa|berapa) (macam|jenis|syarat|rukun|golongan)\b/.test(t) ? [...l.filter(k => k !== "jumlah"), "daftar"] : l; };
