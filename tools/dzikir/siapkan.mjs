// Menyusun aset_dzikir/dzikir.json untuk menu Dzikir.
// Sumber: Al-Ma'tsurat → npm @guidelightid/almatsurat@0.2.0 (MIT; data dari aliifam/almatsurat, MIT);
//         dzikir pagi-petang, setelah sholat, doa harian & pilihan → npm @guidelightid/doa@0.1.0 (MIT; dari fitrahive/dua-dhikr, MIT);
//         ayat Al-Qur'an (teks & terjemah) → teks Kemenag yang sudah ada di aset_quran/ (sama dengan menu Al-Qur'an);
//         Asmaul Husna, sholawat & doa santri → ditulis sendiri (tools/dzikir/asmaul_husna.py, SENDIRI di bawah).
// Pakai: node tools/dzikir/siapkan.mjs <folder node_modules berisi @guidelightid> 
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { execSync } from "child_process";
import { createRequire } from "module";
const NM = process.argv[2]; if (!NM) throw new Error("folder node_modules?");
const req = createRequire(NM + "/x.js");
const A = await import(req.resolve("@guidelightid/almatsurat")), D = await import(req.resolve("@guidelightid/doa"));
const Q = JSON.parse(readFileSync("aset_quran/arab.json", "utf8")).a, T = JSON.parse(readFileSync("aset_quran/terjemah.json", "utf8"));
const terj = (s, a) => { const t = T.a ? T.a[s - 1][a - 1] : T[s - 1][a - 1]; return String(t || "").replace(/<[^>]+>/g, ""); };
const SURAH = { "fātiḥah": 1, "fatihah": 1, "baqarah": 2, "imran": 3, "thoha": 20, "taubah": 9, "isra": 17, "mu'minun": 23, "rum": 30, "ghafir": 40, "hasyr": 59, "zalzalah": 99, "kafirun": 109, "nashr": 110, "ikhlās": 112, "ikhlas": 112, "falaq": 113, "nās": 114, "naas": 114 };
const noSurah = t => { const k = Object.keys(SURAH).find(k => t.toLowerCase().includes(k)); return k ? SURAH[k] : null; };
// item Al-Qur'an: teks Kemenag per ayat (latin dari sumber bila ada)
const ayat = (s, list, latin = {}) => list.map(a => ({ no: a, arab: Q[s - 1][a - 1], arti: terj(s, a), latin: latin[a] || "" }));
const bersih = t => String(t || "").replace(/\s+/g, " ").trim();
function dariMatsurat(v, t) {
  const c = A.getAlMatsurat(v, t);
  return c.data.map(x => {
    if (x.type === "parent") { const s = noSurah(x.title); if (!s) throw new Error("surah? " + x.title);
      const no = x.data.map(d => Number((d.title.match(/\d+/) || [])[0])), lat = Object.fromEntries(x.data.map((d, i) => [no[i], bersih(d.latin)]));
      return { judul: x.title.replace("Surat ", "Surah ").replace(/\s+-\s+/, "–"), ulang: x.repeat || 1, quran: s, ayat: ayat(s, no, lat) }; }
    return { judul: x.title, ulang: x.repeat || 1, arab: bersih(x.arabic), latin: bersih(x.latin), arti: bersih(x.translation) };
  });
}
const QURAN_DOA = { "ayat al-kursi": [2, [255]], "al-ikhlas": [112, [1, 2, 3, 4]], "al-falaq": [113, [1, 2, 3, 4, 5]], "an-naas": [114, [1, 2, 3, 4, 5, 6]] };
function dariDoa(slug) {
  return D.getDuaCategory(slug, "id").items.map(x => { const q = QURAN_DOA[x.title.toLowerCase()];
    const ulang = Number(((x.notes || "") + " " + (x.title || "")).match(/(\d+)\s*x/i)?.[1]) || 1;
    const dasar = { judul: x.title, ulang, sumber: bersih(x.source), faedah: bersih(x.fawaid), ket: bersih(x.notes) };
    return q ? { ...dasar, quran: q[0], ayat: ayat(q[0], q[1]) } : { ...dasar, arab: bersih(x.arabic), latin: bersih(x.latin), arti: bersih(x.translation) };
  });
}
const AH = JSON.parse(execSync(`python3 -c "import sys,json; sys.path.insert(0,'tools/dzikir'); from asmaul_husna import L; print(json.dumps(L, ensure_ascii=False))"`).toString());
const SENDIRI = {
  sholawat: [
    { judul: "Sholawat Ibrahimiyah", ulang: 1, sumber: "HR. Bukhari & Muslim", arab: "اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى اٰلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلٰى إِبْرَاهِيْمَ وَعَلٰى اٰلِ إِبْرَاهِيْمَ، إِنَّكَ حَمِيْدٌ مَجِيْدٌ. اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَعَلٰى اٰلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلٰى إِبْرَاهِيْمَ وَعَلٰى اٰلِ إِبْرَاهِيْمَ، إِنَّكَ حَمِيْدٌ مَجِيْدٌ",
      latin: "Allāhumma shalli 'alā Muhammadin wa 'alā āli Muhammad, kamā shallaita 'alā Ibrāhīma wa 'alā āli Ibrāhīm, innaka hamīdum majīd. Allāhumma bārik 'alā Muhammadin wa 'alā āli Muhammad, kamā bārakta 'alā Ibrāhīma wa 'alā āli Ibrāhīm, innaka hamīdum majīd.",
      arti: "Ya Allah, limpahkanlah shalawat kepada Muhammad dan keluarga Muhammad, sebagaimana Engkau melimpahkan shalawat kepada Ibrahim dan keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Maha Mulia. Ya Allah, limpahkanlah keberkahan kepada Muhammad dan keluarga Muhammad, sebagaimana Engkau melimpahkan keberkahan kepada Ibrahim dan keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Maha Mulia." },
    { judul: "Sholawat singkat", ulang: 10, arab: "اَللّٰهُمَّ صَلِّ وَسَلِّمْ عَلٰى نَبِيِّنَا مُحَمَّدٍ", latin: "Allāhumma shalli wa sallim 'alā nabiyyinā Muhammad.", arti: "Ya Allah, limpahkanlah shalawat dan salam kepada Nabi kami, Muhammad.", ket: "Perbanyak terutama pada hari Jumat" },
  ],
  santri: [
    { judul: "Doa sebelum belajar", ulang: 1, arab: "رَضِيْتُ بِاللّٰهِ رَبًّا، وَبِالْإِسْلَامِ دِيْنًا، وَبِمُحَمَّدٍ نَبِيًّا وَرَسُوْلًا، رَبِّ زِدْنِيْ عِلْمًا وَارْزُقْنِيْ فَهْمًا", latin: "Radhītu billāhi rabbā, wa bil-islāmi dīnā, wa bi Muhammadin nabiyyaw wa rasūlā. Rabbi zidnī 'ilmā warzuqnī fahmā.", arti: "Aku ridha Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad sebagai nabi dan rasul. Ya Tuhanku, tambahkanlah ilmuku dan karuniakanlah aku pemahaman.", ket: "Dibaca di pesantren sebelum memulai pelajaran" },
    { judul: "Doa untuk kedua orang tua", ulang: 1, arab: "رَبِّ اغْفِرْ لِيْ وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا", latin: "Rabbighfir lī wa li wālidayya warhamhumā kamā rabbayānī shaghīrā.", arti: "Ya Tuhanku, ampunilah aku dan kedua orang tuaku, dan sayangilah keduanya sebagaimana mereka mendidikku sewaktu kecil.", ket: "Disarikan dari QS. Al-Isra' ayat 24 dan QS. Nuh ayat 28" },
    { judul: "Doa khatam Al-Qur'an", ulang: 1, arab: "اَللّٰهُمَّ ارْحَمْنِيْ بِالْقُرْاٰنِ، وَاجْعَلْهُ لِيْ إِمَامًا وَنُوْرًا وَهُدًى وَرَحْمَةً. اَللّٰهُمَّ ذَكِّرْنِيْ مِنْهُ مَا نَسِيْتُ، وَعَلِّمْنِيْ مِنْهُ مَا جَهِلْتُ، وَارْزُقْنِيْ تِلَاوَتَهُ اٰنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ لِيْ حُجَّةً يَا رَبَّ الْعَالَمِيْنَ",
      latin: "Allāhummarhamnī bil-qur'ān, waj'alhu lī imāman wa nūran wa hudan wa rahmah. Allāhumma dzakkirnī minhu mā nasītu, wa 'allimnī minhu mā jahiltu, warzuqnī tilāwatahu ānā'al-laili wa athrāfan-nahār, waj'alhu lī hujjatan yā rabbal-'ālamīn.",
      arti: "Ya Allah, rahmatilah aku dengan Al-Qur'an, jadikanlah ia bagiku pemimpin, cahaya, petunjuk, dan rahmat. Ya Allah, ingatkanlah aku apa yang terlupa darinya, ajarkanlah apa yang belum kuketahui darinya, karuniakanlah aku membacanya di waktu malam dan siang, dan jadikanlah ia hujjah (pembela) bagiku, wahai Tuhan semesta alam.", ket: "Doa yang masyhur dibaca setelah khatam" },
  ],
};
const asmaul = AH.map(([arab, latin, arti], i) => ({ judul: `${i + 1}. ${latin}`, arab, latin, arti, ulang: 1 }));
const out = { versi: 1, koleksi: [
  { id: "matsurat", judul: "Al-Ma'tsurat", ket: "Dzikir pagi & petang susunan Imam Hasan Al-Banna", ikon: "sun", sub: [
    { id: "sugro-pagi", judul: "Sugro · Pagi", ket: "Ringkas · setelah Subuh", isi: dariMatsurat("sugro", "pagi") },
    { id: "sugro-petang", judul: "Sugro · Petang", ket: "Ringkas · setelah Ashar", isi: dariMatsurat("sugro", "petang") },
    { id: "kubro-pagi", judul: "Kubro · Pagi", ket: "Lengkap · setelah Subuh", isi: dariMatsurat("kubro", "pagi") },
    { id: "kubro-petang", judul: "Kubro · Petang", ket: "Lengkap · setelah Ashar", isi: dariMatsurat("kubro", "petang") }] },
  { id: "pagi-petang", judul: "Dzikir Pagi & Petang", ket: "Dari hadits-hadits shahih", ikon: "moon", sub: [
    { id: "pagi", judul: "Dzikir Pagi", ket: "Setelah Subuh hingga terbit matahari", isi: dariDoa("morning-dhikr") },
    { id: "petang", judul: "Dzikir Petang", ket: "Setelah Ashar hingga terbenam matahari", isi: dariDoa("evening-dhikr") }] },
  { id: "setelah-sholat", judul: "Dzikir Setelah Sholat", ket: "Wirid setelah sholat fardhu", ikon: "clock", isi: dariDoa("dhikr-after-salah") },
  { id: "harian", judul: "Doa Harian", ket: "Tidur, makan, masjid, wudhu, safar, dll.", ikon: "hands", isi: dariDoa("daily-dua") },
  { id: "santri", judul: "Doa Santri", ket: "Belajar, orang tua, khatam Al-Qur'an", ikon: "book", isi: SENDIRI.santri },
  { id: "pilihan", judul: "Doa Pilihan", ket: "Doa sapu jagat, ketetapan hati, dll.", ikon: "star", isi: dariDoa("selected-dua") },
  { id: "asmaul-husna", judul: "Asmaul Husna", ket: "99 nama Allah yang indah", ikon: "sparkle", isi: asmaul },
  { id: "sholawat", judul: "Sholawat", ket: "Sholawat kepada Nabi ﷺ", ikon: "heart", isi: SENDIRI.sholawat },
] };
mkdirSync("aset_dzikir", { recursive: true });
writeFileSync("aset_dzikir/dzikir.json", JSON.stringify(out));
const n = k => k.sub ? k.sub.reduce((a, s) => a + s.isi.length, 0) : k.isi.length;
console.log("ok", out.koleksi.map(k => k.id + ":" + n(k)).join(" "), Math.round(JSON.stringify(out).length / 1024) + " KB");
