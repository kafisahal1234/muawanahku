// Memilih video & artikel terkait dari hasil panen (panen.mjs) → src/bank/terkait.js. Hanya judul, nama channel/situs, durasi, dan tautan.
// Pakai: node tools/terkait/pilih.mjs <video.tsv> <artikel.tsv> [--tulis] [--lihat]
// Judul yang tidak pantas, politik, memancing (clickbait), atau yang mencela golongan lain dibuang; hasilnya tetap dibaca manusia sebelum rilis (buang.txt).
import fs from "fs";
import { cocokJudul, kitabJudul, inti, MASALAH } from "./mesin.mjs";
import { POLA } from "./pola.mjs";
const [FV, FA] = process.argv.slice(2), TULIS = process.argv.includes("--tulis");
const baca = f => fs.readFileSync(f, "utf8").trim().split("\n").map(x => x.split("\t")), U = new URL(".", import.meta.url).pathname;
const BUANG = new Set(), TIDAK = {};
for (const x of fs.readFileSync(U + "buang.txt", "utf8").split("\n").map(x => x.trim()).filter(x => x && x[0] !== "#")) { const [id, l] = x.split("|").map(y => y.trim()); if (l == null) BUANG.add(id); else (TIDAK[id] = TIDAK[id] || []).push(...l.split(";").map(y => y.trim().toLowerCase()).filter(Boolean)); }
// jn "v"/"a": dibuang bila disebut di buang.txt; hasil pola (sudah tepat sasaran) hanya dibuang lewat potongan judul
const tidak = (id, jn, x) => (TIDAK[id] || []).some(y => y === jn + "*" ? !x.pola : y.startsWith("v:") ? jn === "v" && x.j.toLowerCase().includes(y.slice(2)) : x.j.toLowerCase().includes(y));
const KOTOR = /\b(shorts?|live|viral|heboh|geger|terbongkar|bongkar|bantah(an)?|debat|sesat|kafirkan|wahabi|wahhabi|salafi|syiah|syi'ah|liberal|ahmadiyah|khilafah|hti|politik|presiden|pilpres|pilkada|partai|jokowi|prabowo|anies|ganjar|gibran|zionis|israel|palestina|dajjal|kiamat|pocong|hantu|kuntilanak|jin|dukun|santet|pelet|sihir|weton|zodiak|mimpi|togel|slot|casino|judol|gacor|maxwin|bandar|sinetron|film|ftv|lagu|karaoke|lirik|kocak|ngakak|lucu|prank|vlog|asmr|ranjang|jima'?|intim|bercinta|seks|sex|onani|masturbasi|sodomi|zina|selingkuh|poligami|istri simpanan|janda|perawan|telanjang|bugil|payudara|kemaluan|orgasme|sperma|mani|ngeri|mengerikan|kaya mendadak|cepat kaya|penarik rezeki|pesugihan|uang gaib|loker|lowongan|promo|diskon|jual|harga|giveaway|teaser|trailer|cover|reaction|full album|part \d+|episode \d+)\b|[\u0400-\u04ff]|\d{9,}|!!|\?\?\?|🔴|😱|🔥|😭/i;
const SAMPAH_URL = /togel|slot|casino|judi-online|gacor|maxwin|bonus|bocoran|\/public\/uploads\/|\/publish\/|\/mobile\/content\/|\/tag\/|\/category\//i;
const ARAB = /[\u0600-\u06ff]/g;
// soal yang sebaiknya tidak ditautkan ke luar: pribadi, kekerasan, atau mudah disalahpahami
const PEKA = /mani\b|onani|zina|hukuman|qishash|murtad|bunuh|azl|kemaluan|ingin-mati|kafarat-jima|mencuri/;
// satu kata saja cukup bila kata itu memang nama perkaranya
const SATU = new Set(`maulid kabul syukur zakatgaji sujudsahwi ziarahkubur sholawat tayammum poligam lailatulqadar riba pacar tahlilan musik sombong aqiqah zakatfitrah taaruf nikahsiri kurban zina azan silaturahmi paylater sahur takdir sujudsyukur ruqyah ghibah rokok sihir tawakal istihadhah inginmati sedih korups ulangtahun itikaf kripto imsak jujur khamr arisan zuhud dengki trading sedekah tato kontraseps tarawih takziah saham bungabank riya tahajud syirik donordarah tawakkal khatam nazar judi hamilzina sujudtilawah fidyah suap childfree cicil valentine khodam asurans prasangka yasin patung tadabbur gratifikas tape sembelih bayitabung bully tawadhu bidah iktikaf rentenir syubhat makhraj begal menguap talaqq rukyat sukuk gadang jimat narkoba nusyuz madzi menyemir rambutsambung undung ujub qanaah ghasab kafan masbuq pinjol pinang luqathah izhar thumaninah keputihan makelar nifas rajah bagihasil ijarah rahn mustahik hoax mad kuteks behel gada khalwat duaan cryptocurrency bajakan cicak cod preorder iqlab diyat dropshipper mutaqaribain mutajanisain tashil walimah syirkah jamin dham qalqalah idgham ikhfa ghunnah tafkhim tarqiq saktah imalah tahnik tunang lamar jenggot cukur isbal bersin sajadah qunut musafir jamak qashar rawatib dhuha istikharah gerhana khusuf istisqa thawaf wukuf umrah`.split(" "));
const kasar = s => s.replace(/&#8217;/g, "'").replace(/\s+/g, " ").trim();
const rapi = j => { let s = kasar(j).replace(/#\S+/g, " ").replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, " ").replace(/\s+/g, " ").replace(/^[\s|\-–:.,]+|[\s|\-–:,]+$/g, "").trim(); const h = s.replace(/[^A-Za-z]/g, ""); if (h.length > 8 && h.replace(/[^A-Z]/g, "").length > h.length * 0.7) s = s.toLowerCase().replace(/(^|[.?!]\s+|\|\s*)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(al-?qur'?an|alquran|quran|allah|nabi|rasulullah|ramadhan|ramadan|buya|yahya|ustadz|ustadzah|ust|gus|kh|habib|syekh|syaikh|nu|muhammadiyah|mui|islam|adi|hidayat|abdul|somad|jumat|jum'at|idul|fitri|adha)\b/g, w => (/^(kh|nu|mui)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))); return s; };
// potongan judul yang huruf besar semua ("FLEK HAID: PENJELASAN DETAIL") dibuat biasa; singkatan tetap
const SINGKATAN = new Set("UAS UAH UKB MUI NU KH DR MA LC HP WA DSN KB MPR FT RA SAW SWT TV QNA PHD LDR KHI RI SOP II III IV".split(" "));
const huruf = j => { const n = (j.match(/(?<![\p{L}'])[A-Z]{3,}(?![a-z])/gu) || []).filter(w => !SINGKATAN.has(w)).length; let s = j.replace(/[\u203C\u2049]/g, m => (m === "\u2049" ? "?" : ".")).replace(/([!?.])[!?.]+/g, "$1").replace(/ +([?!,.:;])/g, "$1").replace(/,(?=[A-Za-z])/g, ", ");
  if (n >= 2) s = s.replace(/(?<![\p{L}'\u2019])[A-Z]{2,}(?![a-z])/gu, w => (SINGKATAN.has(w) ? w : w[0] + w.slice(1).toLowerCase())); return s.trim(); };
const hasil = {}, tambah = (k, jn, x) => { (hasil[k] = hasil[k] || { v: [], a: [] })[jn].push(x); };
const kunciJudul = j => inti(j).join(" ").toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter(w => w.length > 3).sort().join(" ");
let nv = 0, na = 0;
for (const [i, j, ch, dt, tonton, tgl, pelanggan, , kan] of baca(FV)) {
  if (BUANG.has(i) || KOTOR.test(j) || +dt < 90 || +dt > 5400 || +tonton < 800 || (j.match(ARAB) || []).length > j.length * 0.35) continue;
  const k = kitabJudul(j), m = cocokJudul(j); nv++;
  const mutu = Math.log10(+tonton + 10) / 7 + (pelanggan ? Math.log10(+pelanggan + 10) / 30 : 0) + (+dt > 150 && +dt < 1500 ? 0.12 : 0) + (+String(tgl).slice(0, 4) >= 2021 ? 0.04 : 0);
  const x = { i, j: huruf(rapi(j)), s: ch, d: +dt, t: tgl, n: 0, kan };
  if (k) tambah("kitab:" + k, "v", { ...x, n: mutu });
  for (const [id, [pv, , bukan]] of Object.entries(POLA)) if (pv && !PEKA.test(id) && pv.test(j) && !(bukan && bukan.test(j))) tambah(id, "v", { ...x, pola: 1, n: 1.6 + mutu * 1.2 - (j.length > 90 ? 0.1 : 0) });
  if (m && (m.isi > 1 || m.h.some(k => SATU.has(k))) && !PEKA.test(m.id)) tambah(m.id, "v", { ...x, n: m.n + mutu * 0.6, c: m.c });
}
for (const [s, j, u, tgl] of baca(FA)) {
  if (BUANG.has(u) || KOTOR.test(j) || SAMPAH_URL.test(u) || j.length < 12) continue;
  const k = kitabJudul(j), m = cocokJudul(j); na++;
  const x = { u, j: huruf(rapi(j)), s, t: tgl, n: 0 };
  if (k) tambah("kitab:" + k, "a", { ...x, n: j.length < 80 ? 1 : 0.8 });
  for (const [id, [, pa, bukan]] of Object.entries(POLA)) if (pa && pa.test(j) && !(bukan && bukan.test(j))) tambah(id, "a", { ...x, pola: 1, n: 1.6 + (/hukum|cara|syarat|rukun/i.test(j) ? 0.1 : 0) + (j.length < 70 ? 0.1 : 0) });
  if (m && (m.isi > 1 || m.h.some(k => SATU.has(k))) && !PEKA.test(m.id)) tambah(m.id, "a", { ...x, n: m.n + (+String(tgl).slice(0, 4) >= 2020 ? 0.05 : 0), c: m.c });
}
// maks. 3 video (channel berbeda) dan 3 artikel (situs berbeda) per soal; judul kembar cukup satu
const pilih = (l, beda, n) => { const o = [], ada = new Set(), jd = new Set(); for (const x of l.sort((a, b) => b.n - a.n)) { const kj = kunciJudul(x.j); if (ada.has(x[beda]) || jd.has(kj)) continue; ada.add(x[beda]); jd.add(kj); o.push(x); if (o.length === n) break; } return o; };
const OUT = {}; for (const [k, h] of Object.entries(hasil)) { const kt = k.startsWith("kitab:"), v = pilih(h.v, "s", kt ? 6 : 3).filter(x => !tidak(k, "v", x)), a = pilih(h.a, "s", kt ? 5 : 3).filter(x => !tidak(k, "a", x)); if (v.length || a.length) OUT[k] = { v, a }; }
const ids = MASALAH.map(m => m.id), punya = ids.filter(i => OUT[i]);
console.log("video", nv, "artikel", na, "→ soal bertautan", punya.length, "dari", ids.length, "| video", punya.reduce((a, i) => a + OUT[i].v.length, 0), "artikel", punya.reduce((a, i) => a + OUT[i].a.length, 0), "| kitab", Object.keys(OUT).filter(k => k.startsWith("kitab:")).map(k => k.slice(6) + " " + OUT[k].v.length + "/" + OUT[k].a.length).join(", "));
if (process.argv.includes("--lihat")) for (const m of [...MASALAH, ...Object.keys(OUT).filter(k => k.startsWith("kitab:")).map(k => ({ id: k, t: k }))]) { const o = OUT[m.id]; if (!o) continue; console.log(`\n■ ${m.id} | ${m.t}`); o.v.forEach(x => console.log(`  v ${x.i} ${x.j} [${x.s}] ${Math.round(x.d / 60)}m`)); o.a.forEach(x => console.log(`  a ${x.s} ${x.j} ${x.u}`)); }
if (TULIS) {
  const urut = [...ids, ...Object.keys(OUT).filter(k => k.startsWith("kitab:")).sort()].filter(k => OUT[k]), S = [...new Set(urut.flatMap(k => OUT[k].v.map(x => x.s)))];
  const baris = urut.map(k => `  ${JSON.stringify(k)}: [${JSON.stringify(OUT[k].v.map(x => [x.i, x.j, S.indexOf(x.s), x.d]))}, ${JSON.stringify(OUT[k].a.map(x => [x.u, x.j]))}],`);
  fs.writeFileSync(U + "../../src/bank/terkait.js", `// Dibuat: node tools/terkait/pilih.mjs <video.tsv> <artikel.tsv> --tulis. Tautan video & artikel per soal/kitab: [[id YouTube, judul, no. channel, detik]], [[alamat, judul]]\nexport const CHANNEL = ${JSON.stringify(S)};\nexport const TERKAIT = {\n${baris.join("\n")}\n};\n`);
  console.log("ditulis", fs.statSync(U + "../../src/bank/terkait.js").size, "bita");
}
process.exit(0);
