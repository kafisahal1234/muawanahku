// v8.6 Video Islami (keputusan pengguna 18 Des 2026: seperti bagian Video NU Online) — video terbaru dari channel
// YouTube lembaga Islam resmi lewat RSS channel YouTube (tanpa kunci API). Yang disimpan HANYA id video, judul, sumber,
// kategori, tanggal; video diputar dari YouTube (youtube-nocookie) saat diketuk. Siaran LIVE & berita lembaga dibuang.
// Hasil: mk_video/daftar {item:[{i,j,s,k,t}], ts}. Jalan: .github/workflows/artikel.yml setelah artikel (tiap 3 jam).
// Uji tanpa menulis: node tools/artikel/video.mjs --uji
import { readFileSync } from "node:fs";
import { kategori, PES, TAJ } from "./ambil.mjs";
// v8.20 channel pesantren/pendidikan: hanya video bertema pondok, santri, guru, pendidikan, orang tua & anak
const TEMA = new RegExp(PES.source + "|keluarga|\\banak\\b|orang ?tua|parenting|remaja|ayah|\\bibu\\b|adab|akhlak|ilmu");

const UJI = process.argv.includes("--uji");
const HARI = 180, TAJ_HARI = 1500, MAKS_TAJ = 160;
// v26.2 (pemilik: "bukan yang live2 karena lama, boleh satu dua biji. Maksimalkan yang point2"): tiap channel mendapat jatah sendiri supaya
// yang jarang mengunggah tidak tergeser; siaran langsung dan rekaman lebih dari 1 jam paling banyak 2 per channel; yang ringkas didahulukan
const JATAH = 16, JATAH_TAJ = 27, MAKS_LAMA = 2, LAMA = 3600, MAKS_SEDANG = 6, SEDANG = 1800, RINGKAS = 1200, UNGGUL = 30 * 864e5, MIN_SIMPAN = 6, HARI_JARANG = 730;
// "banyakin lagi sampai 500 jadi gak mengurangi": sesudah jatah tiap channel terpenuhi, sisanya diisi video lain (ringkas dan terbaru dulu)
const MAKS = 500, MAKS_CH = 45;
// v8.39 dibuang: Ayo Tahsin (ternyata toko), Ahsan TV (id salah), Aisar & Ayman (feed kosong)
// judul berbahasa Arab (Syaikh Ayman Suwaid)
const TAJ_AR = /تجويد|مخارج|مخرج|صفات|إدغام|ادغام|إخفاء|اخفاء|إقلاب|إظهار|الغنة|غنة|القلقلة|قلقلة|التفخيم|الترقيق|الوقف|النون الساكنة|الميم الساكنة|المدود|أحكام|تلاوة|الحروف|حرف /;
// id channel diperiksa 18 Des 2026 (nama channel dari halaman channel). bebas = judul tanpa kategori dianggap "hikmah"
// (channel dakwah); tanpa bebas = harus cocok kategori (channel yang juga memuat berita lembaga).
export const CHANNEL = [
  { id: "nu", nama: "NU Online", ch: "UCO3muy2MWpMLBB21a_9DVpw", bebas: 1 },
  { id: "smtv", nama: "Suara Muhammadiyah TV", ch: "UCvG10IRI-NoKVBE7D_RTwCw" },
  { id: "tbi", nama: "Tebuireng", ch: "UCqi42HZjB9B_ZZeA5VvZl3g", bebas: 1 },
  { id: "lirboyo", nama: "Pondok Lirboyo", ch: "UC1wp3kuLwwq48KpNXyp8Zpg", bebas: 1 },
  { id: "sidogiri", nama: "Sidogiri TV", ch: "UCAM8dzszA3SfDo30Xe7zMlA", bebas: 1 },
  // v8.7 channel resmi para ustadz (permintaan pengguna). live = rekaman kajian live yang SUDAH selesai boleh masuk
  // (judul "[LIVE]" dibuang; yang belum/sedang tayang — views 0 — dilewati). ekor = nama ustadz di akhir judul dibuang.
  { id: "uah", nama: "Ustadz Adi Hidayat", ch: "UC5KW9VowHehb_jHAhDMZpEQ", bebas: 1, live: 1, ekor: /adi hidayat/i },
  { id: "uas", nama: "Ustadz Abdul Somad", ch: "UClvc6c04-xEYKFFyeP3yjKA", bebas: 1, live: 1, ekor: /abdul somad|\buas\b/i },
  // Gus Baha tidak punya channel resmi; Santri Gayeng = channel pengajian Gus Baha yang paling dikenal (banyak dikaji di skripsi/jurnal)
  { id: "gusbaha", nama: "Gus Baha · Santri Gayeng", ch: "UCC4sCt8HDg21XDidSgxnrUQ", bebas: 1, ekor: /gus baha|santri gayeng/i,
    tolak: /^(gus|kh\.?|kyai|kiai|habib|ustadz?)\s+(?!baha)[\w'.]+\s*:/i }, // pengajian kiai lain di channel itu tidak diambil
  // v8.8 (permintaan pengguna): Prof. Quraish Shihab (channel resmi) & Buya Yahya (Al-Bahjah TV, channel resmi pondoknya)
  { id: "qs", nama: "Quraish Shihab", ch: "UCW41LEcQLbnPVs5YHXyOc2w", bebas: 1, hari: 730, // jarang mengunggah → simpan s.d. 2 tahun
    ekor: /quraish shihab|\bmqs\b/i },
  { id: "buya", nama: "Buya Yahya · Al-Bahjah TV", ch: "UC50vyjmknAf3nMvOr37gm1Q", bebas: 1, live: 1, ekor: /buya yahya|al-?bahjah/i,
    tolak: /\[info|daftar sekarang|pendaftaran|institut|\bdr\.|sp\.\s?pd|malaria|kesehatan|panen/i }, // berita lembaga & konsultasi kesehatan tidak diambil
  // v8.20 dunia pesantren (permintaan pengguna: channel bebas tapi disaring; id Gontor TV dari rujukan jurnal & penghitung
  // pelanggan — yang salah akan tercatat HTTP 404 / tanpa hasil di log)
  { id: "gontor", nama: "Gontor TV", ch: "UC0PqR6tNPoRwOuuH6jSfPAg", bebas: 1, harus: 1 },
  { id: "gontor2", nama: "Gontor TV", ch: "UCWE9t60_nfdVvor6ds138PA", bebas: 1, harus: 1 },
  // v8.22 diperiksa dari halaman channel (18 Des 2026): hanya video bertema keluarga/anak/pendidikan/adab yang diambil
  { id: "halimah", nama: "Ustadzah Halimah Alaydrus", ch: "UCLNVU--8Y8wYlxq_KrXgrkg", bebas: 1, harus: 1, ekor: /halimah alaydrus/i },
  { id: "hanan", nama: "Ustadz Hanan Attaki", ch: "UCIm0qD-5Yk38NM6KuQvfjfQ", bebas: 1, harus: 1, ekor: /hanan attaki/i },
  { id: "aisah", nama: "dr. Aisah Dahlan", ch: "UC6CjgZXNX82H3knxm98x_Rw", bebas: 1, harus: 1, ekor: /aisah dahlan/i },
  // v8.34 Tajwid & Tahsin (pengguna: "bermacam-macam channel") — hanya video yang judulnya tentang tajwid/tahsin/cara membaca Al-Qur'an
  { id: "radiotajwid", nama: "Radio Tajwid", ch: "UCwAv3i3wMNDFJMt-dxLlFMw", bebas: 1, harus: TAJ, k: "tajwid" },
  { id: "rumahtajwid", nama: "Rumah Tajwid", ch: "UCNS9M-WwUySwTFsnsaG1zUw", bebas: 1, harus: TAJ, k: "tajwid" },
  { id: "udaridwan", nama: "Uda Ridwan Channel", ch: "UC0o6ONTHYoX-vmGYOUHW4zg", bebas: 1, harus: TAJ, k: "tajwid" },
  // v8.37 guru tajwid yang tampil mengajar langsung (permintaan pengguna: "channel syeikh/ustadz yang mumpuni di bidang tajwid,
  // menampilkan wajahnya, ada praktik langsung"); id dibaca dari halaman @handle 21 Des 2026. Video tajwid disimpan lebih lama (TAJ_HARI).
  { id: "hardi", nama: "Ustadz Hardi Damri, Lc.", ch: "UC-XHranhWyDTUP4ouTfg0jg", bebas: 1, live: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI, ekor: /hardi damri/i },
  { id: "ngajilagi", nama: "Ngaji Lagi Indonesia", ch: "UCpXhjEP4ZYCHU5tc40Y0nwg", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "tilawati", nama: "Tilawati Pusat", ch: "UCf-sqLlNz3g7xRGy864vctw", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ummi", nama: "Ummi Foundation", ch: "UCYPjxXKT4S97dCcumqjsUkA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "wafa", nama: "Wafa Indonesia", ch: "UCoDiLaFkcQ3Xh0sZRek1HHQ", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  // v8.39 tambahan guru tajwid & tahsin (dicari lewat YouTube Data API 21 Des 2026; hanya video bertema tajwid)
  { id: "arirkm", nama: "Ari RKM · Kelas Tajwid Pemula", ch: "UCwDsZ0ejNvSHcT6q0QUUkgA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "maqdis", nama: "Metode Maqdis", ch: "UCe7FIbJiNHPgjy6Of9rB3tw", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ambya", nama: "Ambya Abu Fathin", ch: "UCsDvNHqjr8i7tSR6SlyLHsA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "akademitahsin", nama: "Akademi Tahsin", ch: "UCxMVR-wIxoouWJjtAe86XvQ", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "tajwidpemula", nama: "Belajar Tajwid Pemula", ch: "UC61pcq9_DHLC6EigB3Ofm6g", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "yassar", nama: "Yassar Qur'an Academy", ch: "UCxrPOVi3LHbYZbwqzLqI60Q", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "metodeummi", nama: "Belajar Ngaji Metode Ummi", ch: "UCP3BhSn8KDhY69WDkTAHmKQ", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  // v8.39 kajian fiqih mazhab Syafi'i (hanya judul yang cocok kategori)
  { id: "ngajisyafii", nama: "Ngaji Mazhab Syafi'i", ch: "UCdlcnUPAr9bvrCw3qFcPFAA", bebas: 1, k: "fiqih" },
  { id: "nawawi", nama: "Ma'had Imam An-Nawawi", ch: "UCIPbHLRQZN45NVA8bFYCXbA", tolak: /jami'?u?d? ?durus|nahwu|nahw|shorof|sharaf|balaghah|bahasa arab|mufradat|maf'?ul/i },
  { id: "tjfiqih", nama: "Tanya Jawab Fiqih Syafi'i", ch: "UCSR2noeXmYob-SHD46h3h4A", bebas: 1, k: "fiqih" },
  { id: "khalid", nama: "Ustadz Khalid Basalamah", ch: "UCJHC3VbFsp7kJ2NxPGltwiw", bebas: 1, live: 1, ekor: /khalid basalamah/i },
  // v24.4 (permintaan pemilik 30 Des 2026); id dibaca dari halaman @OemarMitaSyameela
  { id: "oemarmita", nama: "Ustadz Oemar Mita", ch: "UC1d7pppA3ObXUSx6a9E5JlQ", bebas: 1, live: 1, ekor: /oemar mita/i,
    tolak: /highlight|(online|one day) class|kelas online|navees|pendaftaran/i }, // promosi kelas dan iklan tidak diambil
  // v24.5 (permintaan pemilik: Ustadz Fatih Karim, tema keluarga untuk wali). Beliau tidak punya channel pribadi resmi; ini channel
  // resmi lembaganya. Hanya video keluarga atau yang menyebut beliau. 
  { id: "fatihkarim", nama: "Ustadz Fatih Karim · Cinta Quran TV", ch: "UCs1aI4XMNUGmle3JKEF1gRA", bebas: 1, live: 1,
    harus: new RegExp(TEMA.source + "|suami|istri|nikah|rumah tangga|fatih karim|\\bufk\\b"), ekor: /fatih karim|cinta quran tv/i,
    tolak: /launching|ground ?breaking|press conference|wisuda|\bproduk\b|penc.bul/i },
];
const UA = { "user-agent": "Mozilla/5.0 (compatible; MuawanahQu/1.0; +https://login.muawanahqu.com)" };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
const urai = s => String(s || "").replace(/&(#?\w+);/g, (m, n) => ENT[n] ?? (n[0] === "#" ? String.fromCodePoint(+n.slice(1)) : m)).replace(/\s+/g, " ").trim();
// siaran langsung / rekaman live (panjang berjam-jam), cuplikan acara, dan promosi tidak diambil
const BUANG_V = /\blive\b|🔴|siaran langsung|livestream|streaming|road to|teaser|trailer|promo|behind the scene|vlog|#shorts|haul\b|halal ?bihalal|harlah|khitan|khataman|milad .*\d{3}|wisuda|pelantikan|rakernas|muktamar|resepsi|siaran ulang|book ?fair|\bgowes\b|\brihlah\b|hadirilah|festival|peresmian|\bseason \d|lyric video|^profil |sayembara|\bprogres\b|peluang wakaf|penganugerahan|real ?time|di panen|salafi-?wahabi|\bisu\b|narasi negatif/i;
const HANYA_TGL = /^\d{1,2} \p{L}+ \d{4}$|^(tausi\p{L}+|tabligh akbar|ceramah|kuliah\p{L}* dhuha)\b[^?]*(\bdi\b|masjid|msjid|kedah|malaysia)[^?]*$/iu; // judul yang hanya tanggal atau hanya nama acara dan tempat
// v26.2 kategori khusus video. Potongan yang hanya nama acara atau tempat ("| Maulid Akbar …", "| Masjid Raya …") tidak ikut menentukan.
const ACARA = /maulid|\bmasjid\b|\bmsjid\b|tabligh|tausi[yah]+h|islamic cent|\bkota\b|kedah|malaysia|united kingdom|\blondon\b|bersama (buya|ustadz|uas)/i;
const HADITS = /riyadh?us|riyadhush|at-?targhib|attarghib|bulugh|shahih (bukhari|muslim)|arba'?in|syamail|\bhadi(ts|th|s)\b/i;
const KELUARGA = /mendidik anak|didik anak|\banak(-anak)?\b(?! yatim)|parenting|suami|\bistri|menikah|nikah|pernikahan|rumah tangga|keluarga|orang ?tua\b|jodoh|\bibu\b|\bayah\b/i;
const KISAH = /\bkisah|sejarah|\bjejak\b|biografi|\btokoh\b|khazanah ulama|\bsirah\b|perang (badar|uhud|khandaq|tabuk)|khulafa|\bsunan\b|isra'? ?mi'?raj/i;
const HATI = /tasawuf|al-?hikam|ihya|\briya\b/i;
export function kategoriV(judul, c = {}) {
  if (c.k) return c.k;
  const a = judul.split(/\s+\|+\s+/), inti = a.filter((x, n) => !ACARA.test(x) || (n === 0 && a.length === 1)).join(" | ") || a[0];
  const j = inti.replace(/kepribadian/gi, "akhlak"), dasar = kategori(c.bebas ? j + " kajian" : j, [], !c.bebas);
  if (!dasar) return null;
  if (["tajwid", "khutbah"].includes(dasar)) return dasar;
  if (SHOLAWAT.test(j)) return "doa";
  if (HADITS.test(j)) return "quran";
  if (HATI.test(j)) return "hikmah";
  if (KELUARGA.test(j)) return "keluarga";
  if (dasar !== "fiqih" && KISAH.test(j)) return "sirah";
  return dasar;
}
const LIVE = /^\s*(\d{1,2} \w{3}\.? \d{4}\s*\|\s*)?(\[\s*live\s*\]|live\b\s*[|:\-]?)\s*/i;
// judul HURUF BESAR SEMUA → huruf awal tiap kata saja (lebih enak dibaca); singkatan umum tetap
const SINGKAT = new Set(["SWT", "SAW", "QS", "NU", "UAS", "UAH", "MUI", "TPQ", "KH", "HR", "II", "III"]);
function rapiJudul(j, c) {
  if (c.ekor) {
    // potongan judul yang hanya nama ustadz/channel atau tanggal (mis. "| Buya Yahya | 5 Rajab 1448 H / 14 Desember 2026 M") dibuang
    const b = j.split(/\s+(?:\|+|[–—-])\s+/), sisa = b.filter((x, n) => n === 0 || !(c.ekor.test(x) && x.length < 40) && !/\b1[34]\d\d\s?H\b|\b20\d\d\s?M\b/.test(x));
    j = sisa.join(" | ");
  }
  j = j.replace(/[!?]{2,}/g, m => m[0]).replace(/\s+/g, " ").trim();
  const huruf = j.replace(/[^A-Za-z]/g, "");
  if (huruf.length > 8 && huruf.replace(/[^A-Z]/g, "").length / huruf.length > .8)
    j = j.split(" ").map(w => SINGKAT.has(w.replace(/[^A-Z]/g, "")) ? w : w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
  return j;
}
const SHOLAWAT = /shalawat|sholawat|selawat|qasidah|qosidah|nasyid|selection|burdah|dziba|habsyi|lalaran|nadham|nazham/i;

// v8.39 RSS YouTube menolak server GitHub (HTTP 503 hampir semua channel) → utamakan YouTube Data API v3 resmi
// (token akun layanan pondok lewat WIF, kuota gratis 10.000/hari; satu putaran ±70 unit). RSS hanya cadangan.
const tidur = ms => new Promise(r => setTimeout(r, ms));
const TOKEN = process.env.TOKEN, NOMOR = "520791575014";
let apiSiap = null;
async function pastikanApi(log) {
  if (!TOKEN) return false;
  if (apiSiap !== null) return apiSiap;
  const H = { Authorization: "Bearer " + TOKEN };
  try {
    const j = await (await fetch(`https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/youtube.googleapis.com`, { headers: H })).json();
    log("YouTube Data API: " + (j.state || JSON.stringify(j).slice(0, 200)));
    if (j.state !== "ENABLED") {
      const e = await fetch(`https://serviceusage.googleapis.com/v1/projects/${NOMOR}/services/youtube.googleapis.com:enable`, { method: "POST", headers: H });
      log("mengaktifkan YouTube Data API: " + e.status); await tidur(45000);
    }
    apiSiap = true;
  } catch (e) { log("serviceusage gagal: " + e.message); apiSiap = true; }
  return apiSiap;
}
async function api(jalur, q) {
  const u = "https://www.googleapis.com/youtube/v3/" + jalur + "?" + new URLSearchParams(q);
  for (let k = 0; k < 3; k++) {
    const r = await fetch(u, { headers: { Authorization: "Bearer " + TOKEN, "x-goog-user-project": "muawanahku-15687" } });
    if (r.ok) return r.json();
    const t = await r.text();
    if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(t) && k < 2) { await tidur(30000); continue; }
    throw new Error("API " + r.status + " " + t.slice(0, 200));
  }
}
const detik = d => { const m = String(d || "").match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
// hasil API dibentuk sama dengan entri RSS agar saringan di bawah tetap satu
const BAGIAN = "snippet,contentDetails,statistics,liveStreamingDetails";
async function rincian(ids) {
  const out = [];
  for (let k = 0; k < ids.length; k += 50) out.push(...((await api("videos", { part: BAGIAN, id: ids.slice(k, k + 50).join(","), maxResults: 50 })).items || []));
  return out;
}
const isiPutar = async (id, n) => ((await api("playlistItems", { part: "contentDetails", playlistId: id, maxResults: n })).items || []).map(x => x.contentDetails.videoId);
// UULF = video biasa saja (tanpa Shorts dan siaran langsung), supaya channel yang sering siaran tetap punya video ringkas; UU = semua unggahan
async function ambilApi(ch) {
  const biasa = await isiPutar("UULF" + ch.slice(2), 50).catch(() => []), semua = await isiPutar("UU" + ch.slice(2), 30);
  return (await rincian([...new Set([...biasa, ...semua])])).map(x => ({
    i: x.id, j: x.snippet.title, t: Date.parse(x.snippet.publishedAt), d: detik(x.contentDetails.duration),
    views: +(x.statistics && x.statistics.viewCount || 0),
    shorts: detik(x.contentDetails.duration) <= 75, // video pendek (Shorts)
    jalan: x.snippet.liveBroadcastContent !== "none", // sedang/akan tayang
    live: !!x.liveStreamingDetails,
  }));
}
async function ambilRss(ch) {
  let st = 0;
  for (let k = 0; k < 3; k++) {
    if (k) await tidur(4000 * 2 ** (k - 1) + Math.random() * 2000);
    try {
      const r = await fetch((k % 2 ? "https://youtube.com" : "https://www.youtube.com") + "/feeds/videos.xml?channel_id=" + ch, { headers: UA });
      if (r.ok) {
        return ((await r.text()).match(/<entry>[\s\S]*?<\/entry>/g) || []).map(b => ({
          i: (b.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
          j: urai((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1]),
          t: Date.parse((b.match(/<published>([^<]+)<\/published>/) || [])[1] || ""),
          views: +((b.match(/views="(\d+)"/) || [])[1] || 0),
          shorts: /\/shorts\//.test(b), jalan: false, live: null,
        }));
      }
      st = r.status; if (st === 404) break;
    } catch (e) { st = e.message; }
  }
  return { gagal: st };
}
async function ambilChannel(c, log) {
  if (await pastikanApi(log)) {
    try { return { l: await ambilApi(c.ch), lewat: "api" }; } catch (e) { log(`${c.id}: ${e.message}`); }
  }
  const x = await ambilRss(c.ch);
  return Array.isArray(x) ? { l: x, lewat: "rss" } : { gagal: x.gagal };
}
export async function kumpulkan(log = console.log) {
  const hasil = [];
  for (const c of CHANNEL) {
    let n = 0, lolos = 0, lewat = "";
    if (!TOKEN) await tidur(1200 + Math.random() * 1200);
    try {
      const x = await ambilChannel(c, log);
      if (x.gagal) { log(`${c.id}: gagal ${x.gagal}`); continue; }
      lewat = x.lewat;
      for (const e of x.l) {
        n++;
        let j = urai(e.j), i = e.i;
        if (e.shorts || e.jalan) continue; // Shorts & siaran yang sedang/akan tayang tidak diambil
        if (c.live && LIVE.test(j)) { if (!e.views) continue; j = j.replace(LIVE, ""); } // rekaman live yang sudah selesai
        if (c.tolak && c.tolak.test(j)) continue;
        if (c.harus && !(c.harus instanceof RegExp ? c.harus : TEMA).test(j.toLowerCase())) continue;
        j = rapiJudul(j, c);
        const t = e.t;
        if (!i || !j || BUANG_V.test(j) || HANYA_TGL.test(j)) continue;
        // channel dakwah: judul tanpa kata kategori tetap masuk sebagai Hikmah, asal lolos saringan berita/politik
        const k = kategoriV(j, c);
        if (!k) continue;
        hasil.push({ i, j: j.replace(/\s*#\S+/g, "").slice(0, 160), s: c.id, k, t: isNaN(t) ? Date.now() : t, ...(e.d ? { d: e.d } : {}), ...(e.live ? { l: 1 } : {}) }); lolos++;
      }
    } catch (e) { log(`${c.id}: gagal ${e.message}`); }
    log(`${c.id}: mentah=${n} lolos=${lolos} (${lewat})`);
  }
  return hasil;
}
// pencarian channel (workflow input "cari"): hanya menampilkan nama, id, jumlah pelanggan — untuk memilih channel baru
async function cariChannel(kata) {
  for (const q of kata.split("|").map(x => x.trim()).filter(Boolean)) {
    const r = q.startsWith("@") ? await api("channels", { part: "snippet,statistics", forHandle: q })
      : await api("search", { part: "snippet", type: "channel", q, maxResults: 15, regionCode: "ID" });
    const ids = (r.items || []).map(x => x.id.channelId || x.id).filter(Boolean);
    const d = ids.length ? await api("channels", { part: "snippet,statistics", id: ids.join(",") }) : { items: [] };
    console.log("== " + q);
    for (const x of d.items || []) console.log(`  ${x.id} | ${x.snippet.title} | ${x.snippet.customUrl || ""} | pelanggan ${x.statistics.subscriberCount} | video ${x.statistics.videoCount}`);
  }
}
const induk = s => s.replace(/2$/, ""); // Gontor TV punya dua channel
const lama1jam = x => !!x.l || (x.d || 0) > LAMA;
export function gabung(lama, baru, now = Date.now()) {
  const ch = new Map(CHANNEL.map(c => [c.id, c])), peta = new Map();
  for (const x of lama || []) { // video lama dinilai ulang dengan saringan dan kategori yang berlaku sekarang
    const c = ch.get(x.s); if (!c || BUANG_V.test(x.j) || HANYA_TGL.test(x.j)) continue;
    const k = kategoriV(x.j, c); if (k) peta.set(x.i, { ...x, k });
  }
  for (const x of baru) peta.set(x.i, { ...(peta.get(x.i) || {}), ...x, t: (peta.get(x.i) || {}).t || x.t });
  // judul sama dari channel yang sama (mis. murottal mingguan diunggah ulang) → cukup yang terbaru
  const sudah = new Set(), grup = new Map();
  for (const x of [...peta.values()].sort((a, b) => b.t - a.t)) {
    const k = induk(x.s) + "|" + x.j.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); if (sudah.has(k)) continue; sudah.add(k);
    const g = induk(x.s); if (!grup.has(g)) grup.set(g, []); grup.get(g).push(x);
  }
  const hasil = [];
  for (const [g, a] of grup) {
    const c = ch.get(g) || {}, taj = c.k === "tajwid", nilai = x => x.t + ((x.d || LAMA) <= RINGKAS ? UNGGUL : 0);
    const umur = c.hari || HARI, layak = a.filter((x, n) => x.t > now - umur * 864e5 || (n < MIN_SIMPAN && x.t > now - HARI_JARANG * 864e5));
    let nLama = 0, nSedang = 0; // lebih dari 1 jam atau siaran langsung paling banyak 2, 30 sampai 60 menit paling banyak 6
    hasil.push(...layak.sort((x, y) => nilai(y) - nilai(x)).filter(x => (lama1jam(x) ? ++nLama <= MAKS_LAMA : (x.d || 0) > SEDANG ? ++nSedang <= MAKS_SEDANG : true)).slice(0, taj ? JATAH_TAJ : JATAH));
  }
  const taj = x => (ch.get(x.s) || {}).k === "tajwid", baruDulu = (a, b) => b.t - a.t;
  let nTaj = 0; const pakai = hasil.sort(baruDulu).filter(x => !taj(x) || ++nTaj <= MAKS_TAJ);
  const ada = new Set(pakai.map(x => x.i)), hit = {}; pakai.forEach(x => (hit[induk(x.s)] = (hit[induk(x.s)] || 0) + 1));
  const urut = x => x.t + ((x.d || LAMA) <= RINGKAS ? UNGGUL : 0);
  const sisa = [...grup.values()].flat().filter(x => !ada.has(x.i) && !taj(x) && x.t > now - HARI_JARANG * 864e5 && !lama1jam(x) && (x.d || 0) <= SEDANG).sort((a, b) => urut(b) - urut(a));
  for (const x of sisa) { if (pakai.length >= MAKS) break; const g = induk(x.s); if ((hit[g] || 0) >= MAKS_CH) continue; hit[g] = (hit[g] || 0) + 1; pakai.push(x); }
  return pakai.sort(baruDulu).slice(0, MAKS);
}
// Pilihan Pondok bawaan (tools/artikel/pilihan.json): selalu tersimpan dan bertanda p. Akun Server bisa melepas atau menambah di aplikasi.
export function tandaiPilihan(item, pilihan) {
  const m = new Map(item.map(({ p, ...x }) => [x.i, x])); for (const x of pilihan) m.set(x.i, { ...(m.get(x.i) || {}), ...x, p: 1 });
  return [...m.values()].sort((a, b) => b.t - a.t);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.env.CARI) { await pastikanApi(console.log); await cariChannel(process.env.CARI); process.exit(0); }
  const hasil = await kumpulkan();
  if (UJI) { gabung([], hasil).forEach(x => console.log(`[${x.s}/${x.k}] ${new Date(x.t).toISOString().slice(0, 10)} ${x.i} ${Math.round((x.d || 0) / 60)}m${x.l ? " LIVE" : ""} ${x.j}`)); process.exit(0); }
  if (!hasil.length) { console.log("Tidak ada video yang terambil — dokumen tidak diubah."); process.exit(0); }
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.log("Belum ada akses ke Firebase — dilewati."); process.exit(0); }
  const { initializeApp, applicationDefault } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687" });
  const ref = getFirestore().collection("mk_video").doc("daftar");
  let lama = ((await ref.get()).data() || {}).item || [], pilihan = JSON.parse(readFileSync(new URL("./pilihan.json", import.meta.url), "utf8"));
  const awal = lama;
  // durasi untuk video yang belum punya; yang sudah dihapus atau ditutup di YouTube ikut dilepas
  if (await pastikanApi(console.log)) try {
    const r = new Map((await rincian([...new Set([...lama, ...pilihan].map(x => x.i))])).map(x => [x.id, x]));
    const isi = l => l.filter(x => r.has(x.i)).map(x => { const v = r.get(x.i), d = detik(v.contentDetails.duration); return { ...x, t: x.t || Date.parse(v.snippet.publishedAt), ...(d ? { d } : {}), ...(v.liveStreamingDetails ? { l: 1 } : {}) }; });
    if (r.size) { lama = isi(lama); pilihan = isi(pilihan); }
  } catch (e) { console.log("durasi video lama belum terbaca: " + e.message); }
  const item = tandaiPilihan(gabung(lama, hasil), pilihan.filter(x => x.t)), sebelum = new Set(awal.map(x => x.i)), nBaru = item.filter(x => !sebelum.has(x.i)).length;
  if (JSON.stringify(item) === JSON.stringify(awal)) { console.log("Tidak ada video baru."); process.exit(0); }
  await ref.set({ item, ts: Date.now() });
  console.log(`Tersimpan ${item.length} video (${nBaru} baru).`);
}
