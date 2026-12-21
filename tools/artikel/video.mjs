// v8.6 Video Islami (keputusan pengguna 18 Des 2026: seperti bagian Video NU Online) — video terbaru dari channel
// YouTube lembaga Islam resmi lewat RSS channel YouTube (tanpa kunci API). Yang disimpan HANYA id video, judul, sumber,
// kategori, tanggal; video diputar dari YouTube (youtube-nocookie) saat diketuk. Siaran LIVE & berita lembaga dibuang.
// Hasil: mk_video/daftar {item:[{i,j,s,k,t}], ts}. Jalan: .github/workflows/artikel.yml setelah artikel (tiap 3 jam).
// Uji tanpa menulis: node tools/artikel/video.mjs --uji
import { kategori, PES, TAJ } from "./ambil.mjs";
// v8.20 channel pesantren/pendidikan: hanya video bertema pondok, santri, guru, pendidikan, orang tua & anak
const TEMA = new RegExp(PES.source + "|keluarga|\\banak\\b|orang ?tua|parenting|remaja|ayah|\\bibu\\b|adab|akhlak|ilmu");

const UJI = process.argv.includes("--uji");
const MAKS = 200, HARI = 180, TAJ_HARI = 1500, MAKS_TAJ = 160;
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
  { id: "hardi", nama: "Ustadz Hardi Damri, Lc.", ch: "UC-XHranhWyDTUP4ouTfg0jg", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI, ekor: /hardi damri/i },
  { id: "aisar", nama: "Aisar TV · Ust. Abu Hamid Fauzi", ch: "UCLiXpSf3kRxRHx5wHAW_OJA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI, ekor: /abu hamid|fauzi bin isnen|aisar/i },
  { id: "ayotahsin", nama: "Ayo Tahsin", ch: "UCRgFLWLuUw1acWlGaBnsThw", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ahsantv", nama: "Ahsan TV · Talaqqi", ch: "UCucEgGqEX8vZv_9_cJm3qAA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ngajilagi", nama: "Ngaji Lagi Indonesia", ch: "UCpXhjEP4ZYCHU5tc40Y0nwg", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "tilawati", nama: "Tilawati Pusat", ch: "UCf-sqLlNz3g7xRGy864vctw", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ummi", nama: "Ummi Foundation", ch: "UCYPjxXKT4S97dCcumqjsUkA", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "wafa", nama: "Wafa Indonesia", ch: "UCoDiLaFkcQ3Xh0sZRek1HHQ", bebas: 1, harus: TAJ, k: "tajwid", hari: TAJ_HARI },
  { id: "ayman", nama: "Syaikh Ayman Suwaid", ch: "UCQGbYVRwUSbyaCSqkt-sSQg", bebas: 1, harus: TAJ_AR, k: "tajwid", hari: TAJ_HARI },
  { id: "khalid", nama: "Ustadz Khalid Basalamah", ch: "UCJHC3VbFsp7kJ2NxPGltwiw", bebas: 1, live: 1, ekor: /khalid basalamah/i },
];
const UA = { "user-agent": "Mozilla/5.0 (compatible; MuawanahQu/1.0; +https://muawanahku.santripay.com)" };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
const urai = s => String(s || "").replace(/&(#?\w+);/g, (m, n) => ENT[n] ?? (n[0] === "#" ? String.fromCodePoint(+n.slice(1)) : m)).replace(/\s+/g, " ").trim();
// siaran langsung / rekaman live (panjang berjam-jam), cuplikan acara, dan promosi tidak diambil
const BUANG_V = /\blive\b|🔴|siaran langsung|livestream|streaming|road to|teaser|trailer|promo|behind the scene|vlog|#shorts|haul\b|harlah|khitan|khataman|milad .*\d{3}|wisuda|pelantikan|rakernas|muktamar|resepsi/i;
const LIVE = /^\s*(\[\s*live\s*\]|live\s*[|:\-])\s*/i;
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
const SHOLAWAT = /shalawat|sholawat|selawat|qasidah|qosidah|nasyid|maulid|selection|burdah|dziba|habsyi|lalaran|nadham|nazham/i;

export async function kumpulkan(log = console.log) {
  const hasil = [];
  for (const c of CHANNEL) {
    let n = 0, lolos = 0;
    try {
      const r = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + c.ch, { headers: UA });
      if (!r.ok) { log(`${c.id}: HTTP ${r.status}`); continue; }
      const x = await r.text();
      for (const b of x.match(/<entry>[\s\S]*?<\/entry>/g) || []) {
        n++;
        const i = (b.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1];
        let j = urai((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
        if (/\/shorts\//.test(b)) continue; // video pendek (Shorts) tidak diambil
        const views = +((b.match(/views="(\d+)"/) || [])[1] || 0);
        if (c.live && LIVE.test(j)) { if (!views) continue; j = j.replace(LIVE, ""); } // rekaman live yang sudah selesai
        if (c.tolak && c.tolak.test(j)) continue;
        if (c.harus && !(c.harus instanceof RegExp ? c.harus : TEMA).test(j.toLowerCase())) continue;
        j = rapiJudul(j, c);
        const t = Date.parse((b.match(/<published>([^<]+)<\/published>/) || [])[1] || "");
        if (!i || !j || BUANG_V.test(j)) continue;
        // channel dakwah: judul tanpa kata kategori tetap masuk sebagai Hikmah, asal lolos saringan berita/politik
        const k = c.k || (SHOLAWAT.test(j) && kategori(j + " doa") ? "doa" : kategori(c.bebas ? j + " kajian" : j, [], !c.bebas));
        if (!k) continue;
        hasil.push({ i, j: j.replace(/\s*#\S+/g, "").slice(0, 160), s: c.id, k, t: isNaN(t) ? Date.now() : t }); lolos++;
      }
    } catch (e) { log(`${c.id}: gagal ${e.message}`); }
    log(`${c.id}: mentah=${n} lolos=${lolos}`);
  }
  return hasil;
}
export function gabung(lama, baru, now = Date.now()) {
  // v8.8 video lama yang judulnya soal hukum/fiqih dipindah ke kategori Fiqih
  const peta = new Map((lama || []).map(x => [x.i, x.s !== "admin" && !["fiqih", "pesantren", "tajwid"].includes(x.k) && ["fiqih", "pesantren", "tajwid"].includes(kategori(x.j)) ? { ...x, k: kategori(x.j) } : x]));
  for (const x of baru) peta.set(x.i, { ...(peta.get(x.i) || {}), ...x, t: (peta.get(x.i) || {}).t || x.t });
  // judul sama dari channel yang sama (mis. murottal mingguan diunggah ulang) → cukup yang terbaru
  const sudah = new Set();
  return [...peta.values()].filter(x => x.t > now - ((CHANNEL.find(c => c.id === x.s) || {}).hari || HARI) * 864e5).sort((a, b) => b.t - a.t)
    .filter(x => { const k = x.s.replace(/2$/, "") + "|" + x.j.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); if (sudah.has(k)) return false; sudah.add(k); return true; })
    .filter((x, n, a) => x.k === "tajwid" ? a.filter(y => y.k === "tajwid").indexOf(x) < MAKS_TAJ : a.filter(y => y.k !== "tajwid").indexOf(x) < MAKS);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const hasil = await kumpulkan();
  if (UJI) { gabung([], hasil).forEach(x => console.log(`[${x.s}/${x.k}] ${new Date(x.t).toISOString().slice(0, 10)} ${x.j}`)); process.exit(0); }
  if (!hasil.length) { console.log("Tidak ada video yang terambil — dokumen tidak diubah."); process.exit(0); }
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.log("Belum ada akses ke Firebase — dilewati."); process.exit(0); }
  const { initializeApp, applicationDefault } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687" });
  const ref = getFirestore().collection("mk_video").doc("daftar");
  const lama = ((await ref.get()).data() || {}).item || [];
  const item = gabung(lama, hasil), sebelum = new Set(lama.map(x => x.i)), nBaru = item.filter(x => !sebelum.has(x.i)).length;
  if (!nBaru && item.length === lama.length) { console.log("Tidak ada video baru."); process.exit(0); }
  await ref.set({ item, ts: Date.now() });
  console.log(`Tersimpan ${item.length} video (${nBaru} baru).`);
}
