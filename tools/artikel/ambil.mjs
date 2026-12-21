// v7.5 Artikel Islami — pengambil artikel terbaru dari lembaga Islam resmi (NU Online, Muhammadiyah, Suara Muhammadiyah,
// MUI, Kemenag) lewat RSS/feed masing-masing situs. Yang disimpan HANYA judul, sumber, kategori, tanggal, dan tautan
// (isi artikel & foto tidak disalin — dibaca di situs aslinya). Disaring ke topik ibadah/doa/akhlak/hikmah/khutbah;
// berita politik, hukum, organisasi, dan pengumuman tidak diambil.
// Hasil: satu dokumen mk_artikel/daftar {item:[{i,j,u,s,k,t}], ts} — aplikasi cukup membaca 1 dokumen.
// Jalan: .github/workflows/artikel.yml (tiap 3 jam). Uji tanpa menulis: node tools/artikel/ambil.mjs --uji
import { createHash } from "crypto";

const UJI = process.argv.includes("--uji");
const MAKS = 260, HARI = 240;

// Beberapa alamat dicoba per sumber; yang berhasil dipakai. Situs WordPress juga dicari per kata kunci (?s=…&feed=rss2).
const _CARI = ["doa", "shalat", "puasa", "zakat", "akhlak", "hikmah", "khutbah", "tafsir", "hadits", "sedekah", "dzikir", "keluarga", "ramadhan", "rajab", "taubat", "sabar"];
export const SUMBER = [
  { id: "kmg", nama: "Kemenag", feed: ["https://kemenag.go.id/rss"], situs: ["kemenag.go.id"] },
    { id: "md", nama: "Muhammadiyah", feed: ["https://muhammadiyah.or.id/feed/"], situs: ["muhammadiyah.or.id"] },
  { id: "sm", nama: "Suara Muhammadiyah", feed: ["https://web.suaramuhammadiyah.id/feed/"], situs: ["suaramuhammadiyah.id"] },
  { id: "tarjih", nama: "Tarjih Muhammadiyah", feed: ["https://tarjih.or.id/feed/"], situs: ["tarjih.or.id"] },
  { id: "pwmu", nama: "PWMU (Muhammadiyah Jatim)", feed: ["https://pwmu.co/feed/"], situs: ["pwmu.co"] },
  { id: "nu", nama: "NU Online", feed: [], beranda: "https://www.nu.or.id/", situs: ["nu.or.id"] },
  { id: "tbi", nama: "Tebuireng Online", feed: ["https://tebuireng.online/feed/"], situs: ["tebuireng.online"] },
  { id: "lirboyo", nama: "Lirboyo.net", feed: ["https://lirboyo.net/feed/", "https://lirboyo.net/feed"], beranda: "https://lirboyo.net/", situs: ["lirboyo.net"] },
  { id: "mui", nama: "MUI", feed: [], beranda: "https://mui.or.id/", situs: ["mui.or.id"] },
  // v8.4 sumber NU & MUI tambahan yang membuka RSS (NU Online & MUI pusat belum membuka RSS — tautannya ditambah Admin di aplikasi)
  { id: "nujateng", nama: "NU Jateng", feed: ["https://nujateng.com/feed/"], situs: ["nujateng.com"], ketat: 1 },
  { id: "sidogiri", nama: "Sidogiri", feed: ["https://sidogiri.net/feed/"], situs: ["sidogiri.net"] },
  { id: "muijatim", nama: "MUI Jatim", feed: ["https://muijatim.or.id/feed/"], situs: ["muijatim.or.id"], ketat: 1 },
  { id: "halalmui", nama: "LPPOM MUI", feed: ["https://halalmui.org/feed/"], situs: ["halalmui.org"], ketat: 1 },
  { id: "dmi", nama: "Dewan Masjid Indonesia", feed: ["https://dmi.or.id/feed/"], situs: ["dmi.or.id"] },
];

// ---- kategori (urutan = prioritas) ----
const MUA = /muamalah|mu'amalah|jual ?beli|\briba\b|bunga bank|\butang\b|hutang|piutang|\bakad\b|gadai|\bsewa\b|wakaf|\bwaris\b|warisan|faraid|faraidh|hibah|wasiat|ekonomi (syariah|islam)|bisnis (syariah|islam|halal)|keuangan syariah|bank syariah|asuransi syariah|\bdagang|berdagang|pedagang|perdagangan|riba|kredit|arisan|pinjam|harta|nafkah|upah|gaji|transaksi|halal haram|produk halal|label halal|sertifikat halal|e-?commerce/;
export const PES = /\bsantri|pesantren|\bpondok\b|ponpes|\bmondok\b|pengasuh|\bguru\b|\bmurid\b|menuntut ilmu|thalabul|talabul|madrasah|mengajar|pendidikan|wali santri|\basrama\b|\bsekolah|ma'?had|tahfi[dz]h?z?|hafalan|hafidz|hafiz|penghafal|\bkitab kuning|ngaji|mengaji|ta'?lim|dunia pendidikan|anak didik|tarbiyah/;
// v8.34 Tajwid & Tahsin (permintaan pengguna 21 Des 2026): cara membaca Al-Qur'an — sebelum quran/fiqih ("hukum bacaan" bukan fiqih)
export const TAJ = /tajwid|tahsin|makhraj|makhroj|makharij|makhorij|huruf hijaiyah|latihan huruf|pelafalan huruf|talaqqi|pengucapan huruf|penyebutan huruf|kesalahan (saat |dalam )?(pengucapan|penyebutan|membaca)|adab (dalam )?membaca al-?qur|kitab at-?tibyan|idgham|idgam|idghom|ikhfa|izhar|idzhar|iqlab|qalqalah|qolqolah|ghunnah|gunnah|\bmad (thabi|wajib|jaiz|lazim|arid|lin|badal|iwad|shilah)|hukum bacaan|nun (mati|sukun)|mim (mati|sukun)|tanwin|sifat(ul)? huruf|belajar tilawah|tilawah (yang )?benar|tartil|\bwaqaf|belajar (membaca|baca|mengaji) (al-?qur|qur)|cara membaca (al-?qur|qur)|benar(kan)? bacaan|iqro|iqra'?\b|metode ummi|tilawati|qiroati/;
const KAT = [
  ["tajwid", TAJ],
  ["khutbah", /khutbah|khotbah|kultum|materi ceramah/],
  ["doa", /\bdoa\b|\bdo'a\b|dzikir|zikir|wirid|istighfar|shalawat|sholawat|selawat|ratib|hizib|amalan\b/],
  ["quran", /al-?qur'?an|\bquran\b|tafsir|\bayat\b|\bsurat\b|\bsurah\b|tilawah|tajwid|hadits|hadis|\bsunnah nabi/],
  // v8.2 muamalah (jual beli, riba, utang, akad, wakaf, waris, ekonomi syariah) & sirah/sejarah — sebelum ibadah/hikmah agar tidak tertelan
  ["muamalah", MUA],
  ["sirah", /\bsirah\b|sirah nabawiyah|kisah nabi|kisah (para )?sahabat|kisah rasul|sejarah (islam|nabi|rasul|masjid|peradaban)|peradaban islam|perang (badar|uhud|khandaq|tabuk)|fathu makkah|hijrah nabi|khulafa|khalifah (abu bakar|umar|utsman|ali)|abu bakar|umar bin khattab|utsman bin affan|ali bin abi thalib|walisongo|wali songo|biografi|riwayat hidup|tokoh islam|ulama nusantara|teladan (rasul|nabi)|maulid/],
  // v8.8 fiqih: hukum & tanya jawab masalah agama (sebelum ibadah — "hukum puasa ..." masuk Fiqih)
  ["fiqih", /fiq[ih]h?|fikih|talak|thala[qk]|\biddah\b|\brujuk\b|apakah (ini |itu |hal ini )?(termasuk|boleh|sah|batal|haram|wajib|berdosa)|termasuk (talak|riba|syirik|bid'ah)|haramkah|wajibkah|sahkah|\bfiqh\b|\bhukum (?!pidana|perdata|positif|negara|adat)|fatwa|bahtsul masail|bolehkah|apakah boleh|bagaimana hukum|apa hukum|sujud sahwi|lupa (jumlah )?raka'?at|halal atau haram|\bmakruh\b|\bmubah\b|mazhab|madzhab|syafi'?i|hanafi|maliki|hanbali|khilafiyah|\bqunut\b|membatalkan|batalkah|\bnajis\b|thaharah|\bhaid\b|\bnifas\b|\bqadha\b|fidyah|kafarat|\bsah(kah)?\b(?! (dilantik|ditetapkan))|tidak sah|rukun|syarat sah|ushul fiqh|qawaid/],
  // v8.20 pesantren & pendidikan: santri, pondok, guru/murid, menuntut ilmu (nama "Ustadz/Gus/Kiai" sengaja tidak dipakai — itu nama penceramah)
  ["pesantren", PES],
  ["ibadah", /shalat|salat|sholat|puasa|zakat|sedekah|infa[qk]|\bhaji\b|umrah|umroh|wudhu|wudu|tayamum|mandi (wajib|junub|besar)|kurban|qurban|aqiqah|jum'?at|ibadah|ramad[h]?an|rajab|sya'?ban|muharram|tarawih|witir|tahajud|dhuha|i'?tikaf|takbir|idul (fitri|adha)|lailatul|nisab|mustahik|kafarat|fidyah|najis|thaharah|haid|nifas|jenazah|ziarah|kubur|qadha|tata cara/],
  ["keluarga", /keluarga|\banak\b|orang ?tua|\bibu\b|\bayah\b|istri|suami|nikah|pernikahan|parenting|remaja|rumah tangga|sakinah/],
  ["hikmah", /hikmah|akhlak|adab\b|tasawuf|taubat|tobat|sabar|syukur|ikhlas|tawakal|qana'?ah|zuhud|wara'|ulama|kisah|sirah|\bnabi\b|rasulullah|sahabat|muhasabah|tazkiyah|renungan|kajian|\biman\b|takwa|taqwa|hati\b|dosa|pahala|surga|neraka|kematian|akhirat|rezeki|berkah|keutamaan|ilmu|amal\b|silaturahmi|husnuzan|ghibah|riya|sombong|tafakur/],
];
// kategori RSS bawaan situs → kategori aplikasi (dipakai bila judul tidak cukup jelas)
const KAT_SITUS = [
  ["muamalah", /muamalah|ekonomi (syariah|islam)|wakaf|waris|keuangan syariah|bisnis syariah/], ["sirah", /sirah|sejarah|tarikh|biografi|tokoh|ulama/],
  ["khutbah", /khutbah/], ["doa", /\bdoa\b|dzikir|wirid/], ["quran", /tafsir|al-?qur|hadits|hadis|ilmu quran/],
  ["fiqih", /fiqih|fikih|fiqh|bahtsul masail|fatwa|tanya jawab/], ["ibadah", /ubudiyah|syariah|tuntunan|ibadah|zakat|haji|ramadhan/],
  ["pesantren", /pesantren|santri|pendidikan|pondok|tarbiyah/],
  ["keluarga", /keluarga|parenting|perempuan|muslimah|anak/],
  ["hikmah", /hikmah|tasawuf|akhlak|kisah|sirah|khazanah|renungan|kajian|tausiyah|tausiah|risalah|opini keislaman|ikhtibar/],
];
// berita yang tidak diambil (politik, hukum, organisasi, pengumuman, kegiatan lembaga)
const BUANG = /resensi|ikrar|\btk\b|\bpaud\b|edisi ke|materi pengajian|politik|pilkada|pemilu|pilpres|pileg|partai|\bdpr\b|dprd|\bkpk\b|korupsi|polisi|polri|kapolri|tersangka|terdakwa|sidang|gugat|pengadilan|vonis|saham|rupiah|ekonomi|investasi|kripto|menag\b|wamenag|menteri|rakernas|rakor|rapat|lantik|pelantikan|muktamar|musywil|muswil|musda|musyawarah|konferwil|konfercab|harlah|pwnu|pcnu|pbnu|pwm\b|pdm\b|pcm\b|seleksi|cpns|pppk|beasiswa|lomba|juara|wisuda|peresmian|meresmikan|kunjungi|kunjungan|bantuan|anggaran|\bdana\b|tender|lowongan|pendaftaran|webinar|seminar|launching|peluncuran|kerja ?sama|mou\b|penghargaan|award|dies natalis|milad ke|resepsi|apel|upacara|sertifikasi|akreditasi|pemerintah|presiden|gubernur|bupati|wali ?kota|israel|palestina|gaza|\bperang\b(?! (badar|uhud|khandaq|tabuk|khaibar|hunain|ahzab))|demo|unjuk rasa|banjir|gempa|longsor|kecelakaan|tewas|meninggal dunia|innalillahi|berita duka|video:|foto:|infografis|apresiasi|kemenko|salurkan|penyaluran|paket|sembako|lazismu|baznas (pusat|provinsi|kab)|kolaborasi|resmi buka|program studi|prodi|kampus|universitas|unismuh|zina|cerai|perceraian|kdrt|kekerasan|pelecehan|narkoba|judi|pinjol|hoaks|viral|duka|wafat|salat gaib|shalat gaib|takziah atas|wamen\b|\bmpr\b|\bdpd\b|momen |foto bersama|sesalkan|desak|siswa|\bsd\b|\bsmp\b|\bsma\b|\bsmk\b|sekolah|adventure|luncurkan|keuangan|jemput|tata suara|maklumat|himbauan|imbauan|edaran|anggota |silaturahmi ke|ke tebuireng|naskah khutbah jumat edisi/;

const kecil = s => String(s || "").toLowerCase().replace(/[’‘`]/g, "'");
// v8.4 sumber "ketat" (situs lembaga yang banyak memuat berita kegiatan): hanya dari judul + berita lembaga dibuang
const LEMBAGA = /\bmui\b|\bnu\b|lppom|\blph\b|\blpeu\b|sekretaris|\bketum\b|ketua|audiensi|sarasehan|deklarasi|pelatihan|technical meeting|\bgelar\b|\bterima\b|pengurus|umkm|\bpku\b|sppg|auditor|riset|halal bihalal|peringatan|festival|pameran|expo|forum|workshop|bimtek|sosialisasi|halaqah ulama|bahtsul|tim |delegasi/;
export function kategori(judul, katSitus = [], ketat = false) {
  const j = kecil(judul), ks = ketat ? "" : kecil(katSitus.join(" | "));
  if (ketat && LEMBAGA.test(j)) return null;
  // muamalah: istilah ekonomi wajar muncul di judul fiqih muamalah → jangan dibuang karena kata itu saja
  const jb = MUA.test(j) ? j.replace(/ekonomi|investasi|keuangan|\bdana\b|saham|kripto|rupiah/g, "") : j;
  if (BUANG.test(jb)) return null;
  for (const [k, re] of KAT) if (re.test(j)) return k;
  for (const [k, re] of KAT_SITUS) if (re.test(ks)) return k;
  return null;
}

// ---- pembaca RSS/Atom sederhana (tanpa pustaka) ----
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
const urai = s => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m).replace(/\s+/g, " ").trim();
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i")); return m ? urai(m[1]) : ""; };
// foto sampul yang DISERTAKAN situs di RSS-nya sendiri (media:content/thumbnail, enclosure, atau gambar pertama di isi feed)
const BUKAN_FOTO = /logo|icon|avatar|gravatar|emoji|pixel|spacer|1x1|feedburner|share|button|badge/i;
function gambarFeed(b) {
  const x = b.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&");
  const calon = [
    ...[...x.matchAll(/<media:(?:content|thumbnail)[^>]*\surl=["']([^"']+)["'][^>]*>/gi)].filter(m => !/medium=["'](?:video|audio)/i.test(m[0])).map(m => m[1]),
    ...[...x.matchAll(/<enclosure[^>]*>/gi)].filter(m => /type=["']image/i.test(m[0])).map(m => (m[0].match(/url=["']([^"']+)["']/i) || [])[1]),
    ...[...x.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)].filter(m => !/width=["']?[1-9]["'\s>]/i.test(m[0])).map(m => m[1]),
  ].filter(Boolean).map(u => u.trim().replace(/^http:\/\//, "https://"));
  const g = calon.find(u => /^https:\/\//.test(u) && !BUKAN_FOTO.test(u.split("?")[0]) && u.length <= 500);
  return g || "";
}
export function bacaFeed(xml) {
  const out = [], blok = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blok) {
    const judul = tag(b, "title");
    let link = tag(b, "link"); if (!/^https?:/.test(link)) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ""; }
    if (!/^https?:/.test(link)) link = tag(b, "guid");
    const tgl = tag(b, "pubDate") || tag(b, "dc:date") || tag(b, "published") || tag(b, "updated");
    const kat = [...b.matchAll(/<category(?:\s[^>]*term="([^"]+)")?[^>]*>?([\s\S]*?)(?:<\/category>|$)/gi)].map(m => urai(m[1] || m[2])).filter(Boolean).slice(0, 8);
    const t = Date.parse(tgl);
    if (judul && /^https?:/.test(link)) out.push({ judul, link: link.trim(), t: isNaN(t) ? 0 : t, kat, gambar: gambarFeed(b) });
  }
  return out;
}

async function ambilTeks(url) {
  const ac = new AbortController(), h = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ac.signal, redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (compatible; MuawanahQu/1.0; +https://muawanahku.santripay.com)", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5" } });
    if (!r.ok) return { gagal: "HTTP " + r.status };
    const s = await r.text(); return /<(rss|feed|rdf:RDF)[\s>]/i.test(s) ? { s } : { gagal: "bukan RSS", h: s };
  } catch (e) { return { gagal: e.name === "AbortError" ? "waktu habis" : String(e.message || e).slice(0, 80) }; }
  finally { clearTimeout(h); }
}

const idDari = u => createHash("sha1").update(u.replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/$/, "")).digest("hex").slice(0, 12);
const situsCocok = (u, s) => s.situs.some(d => new RegExp(`(^|\\.|//)${d.replace(/\./g, "\\.")}(/|$)`).test(u.replace(/^https?:\/\//, "//")));

export async function kumpulkan(log = console.log) {
  const hasil = [], ringkas = {};
  for (const s of SUMBER) {
    const r = { feed: null, n: 0, lolos: 0, gagal: [] }; ringkas[s.id] = r;
    const mentah = [];
    const calon = [...s.feed];
    // alamat RSS resmi yang diumumkan situs sendiri di halaman depannya (<link rel="alternate" type="application/rss+xml">)
    if (s.beranda) { const x = await ambilTeks(s.beranda); const h = x.h || "";
      for (const m of h.matchAll(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)) { const hr = (m[0].match(/href=["']([^"']+)["']/i) || [])[1]; if (hr && !/comment|komentar/i.test(hr)) calon.push(new URL(hr, s.beranda).href); }
      if (!calon.length) r.gagal.push("beranda: tidak mengumumkan RSS (" + (x.gagal || "") + ")"); }
    for (const u of calon) { const x = await ambilTeks(u); if (x.s) { r.feed = u; mentah.push(...bacaFeed(x.s));
        // feed WordPress: halaman 2–3 untuk artikel sedikit lebih lama
        if (/\/feed\/?$/.test(u)) for (const pg of [2, 3]) { const y = await ambilTeks(u.replace(/\/?$/, "/") + "?paged=" + pg); if (y.s) mentah.push(...bacaFeed(y.s)); else break; }
        break; } r.gagal.push(u + " → " + x.gagal); }
    r.n = mentah.length;
    const lihat = new Set();
    for (const a of mentah) {
      if (!situsCocok(a.link, s)) continue;
      const i = idDari(a.link); if (lihat.has(i)) continue; lihat.add(i);
      const k = kategori(a.judul, a.kat, !!s.ketat); if (!k) continue;
      hasil.push({ i, j: a.judul.replace(/^\s*\[[^\]]{2,20}\]\s*/, "").slice(0, 200), u: a.link.slice(0, 400), s: s.id, k, t: a.t || Date.now(), ...(a.gambar ? { g: a.gambar } : {}) }); r.lolos++; if (a.gambar) r.foto = (r.foto || 0) + 1;
    }
  }
  return { hasil, ringkas };
}

// foto pratinjau tautan (og:image / twitter:image) — yang dipasang situs untuk pratinjau di WhatsApp dsb.
// Diambil sekali per artikel baru (penanda gc), pengenal aplikasi jujur, tanpa mencoba ulang bila ditolak.
export async function fotoPratinjau(u) {
  const ac = new AbortController(), h = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(u, { signal: ac.signal, redirect: "follow", headers: { "user-agent": UA[0], accept: "text/html" } });
    if (!r.ok) return "";
    const t = (await r.text()).slice(0, 200000);
    for (const re of [/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*>/gi]) for (const m of t.matchAll(re)) {
      const c = (m[0].match(/content=["']([^"']+)["']/i) || [])[1]; if (!c) continue;
      const g = new URL(c.replace(/&amp;/g, "&"), u).href.replace(/^http:\/\//, "https://");
      if (/^https:\/\//.test(g) && !BUKAN_FOTO.test(g.split("?")[0]) && g.length <= 500) return g;
    }
    return "";
  } catch (e) { return ""; } finally { clearTimeout(h); }
}
export async function lengkapiFoto(item, maks = 40, log = () => {}) {
  let n = 0, dapat = 0;
  for (const x of item) { if (x.g || x.gc || n >= maks) continue; n++; const g = await fotoPratinjau(x.u); x.gc = 1; if (g) { x.g = g; dapat++; } log(`  ${g ? "✓" : "–"} ${x.s} ${x.j.slice(0, 60)}${g ? " → " + g : ""}`); }
  return { dicoba: n, dapat };
}
export function gabung(lama, baru, now = Date.now()) {
  const peta = new Map((lama || []).map(x => [x.i, x]));
  // v8.2: kategori artikel lama dihitung ulang dari judul bila aturan kategori berubah
  for (const [i, l] of peta) { const k = kategori(l.j); if (k && k !== l.k) peta.set(i, { ...l, k }); }
  for (const x of baru) { const l = peta.get(x.i); peta.set(x.i, l ? { ...l, ...x, t: l.t || x.t, ...(x.g || l.g ? { g: x.g || l.g } : {}), ...(l.gc ? { gc: 1 } : {}) } : x); }
  return [...peta.values()].filter(x => x.t > now - HARI * 864e5 && x.t < now + 864e5).sort((a, b) => b.t - a.t).slice(0, MAKS);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { hasil, ringkas } = await kumpulkan();
  for (const [id, r] of Object.entries(ringkas)) console.log(`${id}: feed=${r.feed || "-"} mentah=${r.n} lolos=${r.lolos} foto=${r.foto || 0}${r.gagal.length ? " | gagal: " + r.gagal.slice(0, 4).join("; ") : ""}`);
  const perKat = {}; hasil.forEach(x => (perKat[x.k] = (perKat[x.k] || 0) + 1)); console.log("per kategori:", JSON.stringify(perKat));
  if (UJI) { const uji = hasil.sort((a, b) => b.t - a.t).slice(0, 12).map(x => ({ ...x })); const f = await lengkapiFoto(uji, 12, console.log); console.log(`foto pratinjau: ${f.dapat} dari ${f.dicoba}`); hasil.slice(0, 40).forEach(x => console.log(`[${x.s}/${x.k}] ${new Date(x.t).toISOString().slice(0, 10)} ${x.j}${x.g ? "\n    foto: " + x.g : ""}`)); process.exit(0); }
  if (!hasil.length) { console.log("Tidak ada artikel yang terambil — dokumen tidak diubah."); process.exit(0); }
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.log("Belum ada akses ke Firebase — dilewati."); process.exit(0); }
  const { initializeApp, applicationDefault } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687" });
  const ref = getFirestore().collection("mk_artikel").doc("daftar");
  const lama = ((await ref.get()).data() || {}).item || [];
  const item = gabung(lama, hasil), sebelum = new Set(lama.map(x => x.i)), nBaru = item.filter(x => !sebelum.has(x.i)).length;
  const f = await lengkapiFoto(item, 15); console.log(`Foto pratinjau: ${f.dapat} dari ${f.dicoba} artikel.`);
  const pindah = item.filter(x => { const l = lama.find(y => y.i === x.i); return l && l.k !== x.k; }).length;
  if (!nBaru && !pindah && item.length === lama.length && !f.dicoba) { console.log("Tidak ada artikel baru."); process.exit(0); }
  await ref.set({ item, ts: Date.now() });
  console.log(`Tersimpan ${item.length} artikel (${nBaru} baru).`);
}
