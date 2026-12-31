// Poster Kabar Pondok — gambar vektor 1080×1350 (rasio Instagram 4:5) dengan tata letak tetap & simetris:
// Tasmi' (tosca), Selesai Juz (emas-hijau), Milad, dan Informasi/Pengingat (hijau tua) — semua berlatar gedung pondok.
// Poster yang tampil di layar juga bisa disimpan / dibagikan sebagai gambar PNG (posterPNG).
import { html } from "./ui.js";
import { paket, muatPaket } from "./paket.js";
import { segarkanTampilan } from "./store.js";
// v6.43: gambar, huruf & kalimat Arab poster dimuat terpisah (paket "poster") saat poster pertama kali tampil
let ASET = {}, FONT_CSS = "", ARAB = {};
const pakai = p => { ASET = p.ASET; FONT_CSS = p.FONT_CSS; ARAB = p.ARAB; };
export const siapPoster = () => muatPaket("poster").then(p => { pakai(p); return p; });
let _tunggu = false; // v8.68: gagal karena tanpa sinyal → poster digambar lagi sendiri saat sinyal kembali
const posterSiap = () => { if (FONT_CSS) return true; const p = paket("poster"); if (p) { pakai(p); return true; } siapPoster().then(() => segarkanTampilan(), () => { if (!_tunggu) { _tunggu = true; addEventListener("online", () => { _tunggu = false; segarkanTampilan(); }, { once: true }); } }); return false; };

let fontPasang = false;
export function pasangFontPoster() { if (fontPasang || typeof document === "undefined") return; const s = document.createElement("style"); s.textContent = FONT_CSS; document.head.appendChild(s); fontPasang = true; }

const W = 1080, H = 1350, C = W / 2;
import { IKON_IG, IKON_TIKTOK } from "./ikon_sosmed.js";
// kalimat Arab digambar sebagai path (sudah tersambung benar di semua HP, termasuk iPhone)
const ArabPath = ({ t, x, y, size, fill }) => { const a = ARAB[t]; if (!a) return html`<text x=${x} y=${y} text-anchor="middle" font-family=${AR} font-size=${size} fill=${fill}>${t}</text>`; const s = size / a.upm;
  return html`<path transform=${`translate(${(x - (a.w * s) / 2).toFixed(1)} ${y}) scale(${s.toFixed(5)})`} d=${a.d} fill=${fill} stroke=${fill} stroke-width=${Math.round(a.upm * 0.012)} stroke-linejoin="round" />`; };
// gambar latar & logo memakai alamat blob (pendek) agar linimasa ringan; diganti kembali ke data URL saat ekspor PNG
const BLOB = {};
const aset = k => { if (BLOB[k]) return BLOB[k]; try { const [h, b] = ASET[k].split(","), bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); BLOB[k] = URL.createObjectURL(new Blob([u], { type: h.slice(5).split(";")[0] })); } catch (e) { BLOB[k] = ASET[k]; } return BLOB[k]; };
const AR = "'MQ Amiri', 'Amiri', 'Noto Naskh Arabic', serif", JUDUL = "'MQ Poppins', 'Poppins', 'Arial Black', sans-serif", NAMA = "'MQ Cinzel', 'Cinzel', Georgia, serif", ISI = "'MQ Sans', 'Plus Jakarta Sans', 'Inter', sans-serif";
// pecah teks menjadi baris (perkiraan lebar dengan jumlah huruf)
export function pecah(t, maks, baris = 9) {
  const kata = String(t || "").replace(/\s+/g, " ").trim().split(" "), o = []; let b = "";
  for (const k of kata) { if ((b + " " + k).trim().length > maks && b) { o.push(b); b = k; } else b = (b + " " + k).trim(); }
  if (b) o.push(b);
  if (o.length > baris) { o.length = baris; o[baris - 1] = o[baris - 1].replace(/[\s,.;:]*\S*$/, "") + "…"; }
  return o;
}
// ukuran huruf nama agar muat di pita (lebar ±680)
const ukuranNama = (n, maks = 60) => Math.max(34, Math.min(maks, Math.floor(680 / (Math.max(8, n.length) * 0.66))));
const singkatNama = n => { n = String(n || "").trim(); if (n.length <= 24) return n; const p = n.split(" "); while (p.join(" ").length > 24 && p.length > 2) { p.splice(p.length - 1, 1); } const s = p.join(" "); return s.length <= 24 ? s + " " + (n.split(" ").slice(p.length).map(x => x[0] + ".").join(" ")) : s.slice(0, 23) + "…"; };

// ---------- bagian bersama ----------
const Defs = ({ k, warnaAtas }) => html`<defs>
  <linearGradient id=${k + "emas"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4C2" /><stop offset=".45" stop-color="#EAB84B" /><stop offset="1" stop-color="#B07A1C" /></linearGradient>
  <linearGradient id=${k + "kertas"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9A0" /><stop offset=".5" stop-color="#E0A93A" /><stop offset="1" stop-color="#B8801F" /></linearGradient>
  <filter id=${k + "pudar"}><feColorMatrix type="saturate" values=${warnaAtas ? "0.55" : "0.28"} /></filter>
  <filter id=${k + "bayang"} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#00302A" flood-opacity=".28" /></filter>
</defs>`;
const Latar = ({ k, warna, gelap }) => html`<image href=${aset("gedung")} x="0" y="0" width=${W} height=${H} preserveAspectRatio="xMidYMid slice" filter=${`url(#${k}pudar)`} />
  <rect width=${W} height=${H} fill=${`url(#${k}tint)`} />
  <defs><linearGradient id=${k + "tint"} x1="0" y1="0" x2="0" y2="1">${warna.map(([o, c, a]) => html`<stop offset=${o} stop-color=${c} stop-opacity=${a} />`)}</linearGradient></defs>
  ${gelap ? null : html`<path d=${`M0 ${H * 0.2} L${W} ${H * 0.06} L${W} ${H * 0.09} L0 ${H * 0.235}Z`} fill="#fff" opacity=".18" />`}`;
const Logo = ({ y = 40, plat, hy = 108 }) => {
  const wy = Math.round(283 * hy / 170), wp = Math.round(256 * hy / 170), gap = 44, x0 = (W - wy - gap - wp) / 2;
  return html`<g>${plat ? html`<rect x=${x0 - 30} y=${y - 16} width=${wy + gap + wp + 60} height=${hy + 32} rx="30" fill="#fff" />` : null}
    <image href=${aset("yayasan")} x=${x0} y=${y} width=${wy} height=${hy} /><image href=${aset("pondok")} x=${x0 + wy + gap} y=${y} width=${wp} height=${hy} /></g>`;
};
const Kertas = ({ k, titik }) => html`<g>${titik.map(([x, y, r, w = 46]) => html`<rect x=${x - w / 2} y=${y - 11} width=${w} height="22" rx="3" fill=${`url(#${k}kertas)`} transform=${`rotate(${r} ${x} ${y})`} opacity=".95" />`)}</g>`;
// kertas emas berpasangan kiri-kanan (simetris)
const KERTAS = [[150, 640, -24], [930, 640, 24], [108, 905, 16, 54], [972, 905, -16, 54], [92, 1100, -20], [988, 1100, 20]];
// kaki: situs web, Instagram, TikTok (ikon merek asli dari Simple Icons, CC0) — tanpa nomor WA (keputusan pengguna)
const IkonWeb = ({ x, y, s }) => html`<g transform=${`translate(${x} ${y})`} fill="none" stroke="#111" stroke-width="2.4"><circle cx=${s / 2} cy=${s / 2} r=${s / 2 - 1.5} /><ellipse cx=${s / 2} cy=${s / 2} rx=${s * 0.2} ry=${s / 2 - 1.5} /><path d=${`M1.5 ${s / 2}H${s - 1.5}M${s * 0.12} ${s * 0.28}H${s * 0.88}M${s * 0.12} ${s * 0.72}H${s * 0.88}`} /></g>`;
const IkonIG = ({ x, y, s }) => html`<path d=${IKON_IG} fill="#111" transform=${`translate(${x} ${y}) scale(${s / 24})`} />`;
const IkonTT = ({ x, y, s }) => html`<g><circle cx=${x + s / 2} cy=${y + s / 2} r=${s / 2} fill="#111" /><path d=${IKON_TIKTOK} fill="#fff" transform=${`translate(${x + s * 0.22} ${y + s * 0.2}) scale(${s * 0.58 / 24})`} /></g>`;
const Kaki = ({ gelap }) => {
  const isi = [[IkonWeb, "www.muawanahqu.com"], [IkonIG, "muawanah.official"], [IkonTT, "muawanah.id"]], s = 34;
  const ls = isi.map(([, t]) => s + 12 + t.length * 12.6), gap = 70, tot = ls.reduce((a, b) => a + b, 0) + gap * 2; let x = (W - tot) / 2;
  return html`<g><path d=${`M0 ${H - 54} Q0 ${H - 84} 34 ${H - 84} H${W - 34} Q${W} ${H - 84} ${W} ${H - 54} V${H} H0Z`} fill="#fff" opacity=${gelap ? ".96" : ".94"} />
    ${isi.map(([Ik, t], i) => { const x0 = x; x += ls[i] + gap; return html`<g><${Ik} x=${x0} y=${H - 42 - s / 2} s=${s} />
      <text x=${x0 + s + 12} y=${H - 33} font-family=${ISI} font-weight="700" font-size="23" fill="#1E3B33">${t}</text></g>`; })}</g>`;
};
// Foto tanpa bingkai: santri setengah badan, latar dihapus (fotoBadan + fotoMasker dari src/potong.js), berdiri di depan gedung.
// Foto lama (persegi, tanpa potongan): lingkaran memudar lembut tanpa bingkai; tanpa foto: siluet.
const Foto = ({ k, x: it, y0, y1 }) => {
  const h = y1 - y0, w = Math.round(h * 0.8), x = C - w / 2;
  if (it.fotoBadan && it.fotoMasker) return html`<g><defs><mask id=${k + "mb"} maskUnits="userSpaceOnUse" x=${x} y=${y0} width=${w} height=${h}><image href=${it.fotoMasker} x=${x} y=${y0} width=${w} height=${h} preserveAspectRatio="none" /></mask></defs>
    <g filter=${`url(#${k}bayang)`}><image href=${it.fotoBadan} x=${x} y=${y0} width=${w} height=${h} preserveAspectRatio="none" mask=${`url(#${k}mb)`} /></g></g>`;
  const r = Math.min(w, h) * 0.44, cy = y0 + h * 0.46;
  if (it.foto) return html`<g><defs><radialGradient id=${k + "pd"}><stop offset=".72" stop-color="#fff" /><stop offset="1" stop-color="#000" /></radialGradient>
      <mask id=${k + "mf"} maskUnits="userSpaceOnUse" x=${C - r} y=${cy - r} width=${r * 2} height=${r * 2}><circle cx=${C} cy=${cy} r=${r} fill=${`url(#${k}pd)`} /></mask></defs>
    <image href=${it.foto} x=${C - r} y=${cy - r} width=${r * 2} height=${r * 2} preserveAspectRatio="xMidYMin slice" mask=${`url(#${k}mf)`} /></g>`;
  return html`<${Siluet} x=${x} y=${y0} w=${w} h=${h} />`;
};
const Siluet = ({ x, y, w, h }) => html`<g opacity=".9"><circle cx=${x + w / 2} cy=${y + h * 0.3} r=${w * 0.17} fill="#fff" opacity=".85" /><rect x=${x + w * 0.35} y=${y + h * 0.11} width=${w * 0.3} height=${h * 0.07} rx="10" fill="#2F4A43" />
  <path d=${`M${x + w * 0.06} ${y + h} C${x + w * 0.1} ${y + h * 0.62} ${x + w * 0.3} ${y + h * 0.52} ${x + w / 2} ${y + h * 0.52} S${x + w * 0.9} ${y + h * 0.62} ${x + w * 0.94} ${y + h}Z`} fill="#fff" opacity=".85" /></g>`;
const Pita = ({ nama, bin, y, warna }) => {
  const n = singkatNama(nama), ss = ukuranNama(n), x1 = 150, x2 = W - 150, h = 116, m = 36;
  return html`<g><path d=${`M${x1} ${y} H${x2} L${x2 - m} ${y + h / 2} L${x2} ${y + h} H${x1} L${x1 + m} ${y + h / 2}Z`} fill=${warna} />
    <path d=${`M${x1 + 40} ${y} H${x2 - 40}`} stroke="#fff" stroke-opacity=".25" stroke-width="2" />
    <text x=${C} y=${bin ? y + 58 : y + 74} text-anchor="middle" font-family=${NAMA} font-weight="700" font-size=${ss} fill="#fff">${n}</text>
    ${bin ? html`<text x=${C} y=${y + 98} text-anchor="middle" font-family=${NAMA} font-weight="700" font-size="30" fill="#fff" opacity=".95">bin ${singkatNama(bin)}</text>` : null}</g>`;
};
const Judul = ({ y, ukuran, bagian, lebar = 960, stroke = true }) => html`<text x=${C} y=${y} text-anchor="middle" font-family=${JUDUL} font-weight="900" font-size=${ukuran}
  textLength=${lebar} lengthAdjust="spacingAndGlyphs" stroke=${stroke ? "#fff" : "none"} stroke-width=${stroke ? 16 : 0} stroke-linejoin="round" paint-order="stroke">${bagian.map(([t, f]) => html`<tspan fill=${f}>${t}</tspan>`)}</text>`;
const Baris = ({ y, l, ukuran = 31, warna, jarak = 44, tebal = 700 }) => html`<g>${l.map((t, i) => html`<text x=${C} y=${y + i * jarak} text-anchor="middle" font-family=${ISI} font-weight=${tebal} font-size=${ukuran} fill=${warna}>${t}</text>`)}</g>`;

// ---------- jenis poster ----------
function Tasmi({ x, k }) {
  const teal = "#0C5A6B";
  return html`<${Defs} k=${k} /><${Latar} k=${k} warna=${[[0, "#ECF8FA", .97], [.3, "#AAE2E4", .8], [.62, "#5ABABE", .55], [.92, "#B0E8AA", .88], [1, "#C6F0BE", .95]]} />
    <${Logo} /><${ArabPath} t="الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ" x=${C} y="268" size="74" fill="#0E5A4A" />
    <${Judul} y=${390} ukuran=${100} bagian=${[["SELAMAT ", teal], ["TASMI'", `url(#${k}emas)`]]} lebar=${880} />
    <${Judul} y=${500} ukuran=${112} lebar=${Math.min(460, 130 + String(x.juz).length * 84)} bagian=${[["JUZ " + x.juz, teal]]} />
    <${Kertas} k=${k} titik=${KERTAS} />
    <${Foto} k=${k} x=${x} y0=${468} y1=${1122} />
    <${Pita} nama=${x.nama} bin=${x.ayah} y=${1010} warna="#11778A" />
    <${Baris} y=${1170} ukuran=${28} jarak=${36} l=${["Semoga senantiasa istiqomah dalam menjaga dan", "mengamalkan nilai-nilai Al-Qur'an di setiap langkah."]} warna="#0C4F47" />
    <${Kaki} />`;
}
function Khatam({ x, k }) {
  const hijau = "#0B5D3B";
  return html`<${Defs} k=${k} /><${Latar} k=${k} warna=${[[0, "#FCF8E8", .97], [.3, "#EDD89A", .8], [.62, "#2E8054", .62], [1, "#0A5034", .95]]} />
    <${Logo} /><${ArabPath} t="بَارَكَ اللّٰهُ فِيْكَ" x=${C} y="268" size="78" fill="#7A5210" />
    <${Judul} y=${386} ukuran=${92} bagian=${[["SELESAI ", hijau], ["HAFALAN", `url(#${k}emas)`]]} />
    <${Judul} y=${500} ukuran=${112} lebar=${Math.min(460, 130 + String(x.juz).length * 84)} bagian=${[["JUZ " + x.juz, hijau]]} />
    <${Kertas} k=${k} titik=${KERTAS} />
    <${Foto} k=${k} x=${x} y0=${468} y1=${1122} />
    <${Pita} nama=${x.nama} bin=${x.ayah} y=${1010} warna="#B58322" />
    <${Baris} y=${1170} ukuran=${28} jarak=${36} l=${["Satu juz telah terjaga di dada. Semoga Allah", "mudahkan menuju Tasmi' dan juz berikutnya."]} warna="#F2F8F3" />
    <${Kaki} />`;
}
// v27: poster Milad tanpa foto gedung dan kaki situs/IG/TikTok (permintaan pemilik 1 Jan 2027); ustadz dan santri berbeda gambar dan doanya.
// Umur (x.umur) hanya ada bila tahun lahirnya boleh dilihat akun itu: tamu dan wali santri lain tidak menerimanya, karena tahun lahir
// bagian dari kata sandi wali.
const MIRING = "'MQ Miring', 'DM Serif Display', Georgia, serif";
const WARNA_SANTRI = [
  { a: "#0F8F83", b: "#0A5F5A", angka: "#3FB5A6", aksen: "#FFD15C", tinta: "#0A4A46" },
  { a: "#2F6FB5", b: "#173F73", angka: "#6BA3DC", aksen: "#FFC857", tinta: "#14335C" },
  { a: "#E57A4E", b: "#A9432A", angka: "#F6A57F", aksen: "#FFE3A3", tinta: "#7A2C1A" },
];
// Doa milad: di keterangan kabar, dan untuk ustadz juga di posternya. Tanpa umur, karena keterangan ikut tampil untuk tamu.
export const DOA_MILAD = {
  santri: ["Semoga umurnya berkah, hafalannya kuat, dan menjadi penyejuk hati kedua orang tua.", "Semoga tambah sehat, tambah baik akhlaknya, dan makin dekat dengan Al-Qur'an.", "Semoga langkahnya selalu dijaga Allah dan cita-citanya dimudahkan."],
  staff: ["Semoga Allah SWT memberi kesehatan, umur yang berkah, rezeki yang lapang, dan memudahkan segala urusannya. Aamiin ya Rabbal 'alamin.", "Jazakumullahu khairan atas ilmu dan bimbingannya. Semoga sehat selalu, berkah umurnya, dan istiqamah mendidik para santri. Aamiin.", "Semoga setiap ilmu yang diajarkan menjadi amal jariyah, dan selalu dalam ridha serta lindungan Allah SWT. Aamiin ya Rabbal 'alamin."],
};
export const doaMilad = (jenis, nama) => DOA_MILAD[jenis][jumlahHuruf(nama) % 3];
const jumlahHuruf = n => [...String(n || "")].reduce((a, c) => a + c.charCodeAt(0), 0);
// memecah kalimat menjadi baris yang panjangnya hampir sama
const barisRata = (t, maks) => { const n = pecah(t, maks).length; let m = Math.ceil(t.length / n); while (pecah(t, m).length > n) m++; return pecah(t, m); };
const inisial = n => { const p = String(n || "").replace(/^(ust(adz|\.)?|kh\.?|h\.?)\s+/i, "").replace(/,.*$/, "").split(" ").filter(k => /^[a-z]/i.test(k)); return p.slice(0, 2).map(k => k[0].toUpperCase()).join(""); };
// Poster ustadz (konsep pilihan pemilik 1 Jan 2027): foto keluar dari lengkung emas di kiri, judul besar di kanan, doa di kotak bawah.
const ANTON = "'MQ Anton', 'Anton', 'Arial Narrow', Impact, sans-serif", SAGE = "#6E8B5E", EMAS = "#E2B21C";
const lebarAnton = t => [...t].reduce((a, c) => a + (/[MW@]/.test(c) ? 0.75 : /[mw]/.test(c) ? 0.76 : /[A-Z0-9]/.test(c) ? 0.5 : /[iljtr.,' I]/.test(c) ? 0.27 : 0.49), 0);
const NODA = [[150, 130, 300, 150], [960, 90, 260, 170], [1010, 640, 200, 260], [60, 820, 180, 240], [520, 1240, 420, 130], [990, 1210, 220, 170]];
function MiladUstadz({ x, k }) {
  const x1 = 76, x2 = 520, y1 = 350, y2 = 976, r = (x2 - x1) / 2, cx = x1 + r, potong = x.fotoBadan && x.fotoMasker, kn = 1004, lb = 456, ck = kn - lb / 2;
  const lengkung = `M${x1} ${y2} V${y1 + r} A${r} ${r} 0 0 1 ${x2} ${y1 + r} V${y2}Z`, h = 790, lf = h * 0.8, xf = cx - lf / 2, yf = y2 - h;
  const nm = String(x.nama || "").trim(), un = Math.min(46, Math.floor((lb - 40) / Math.max(1, lebarAnton(nm)))), doa = barisRata(doaMilad("staff", x.nama), 49), yd = 1152 - ((doa.length - 1) * 44) / 2 + 11;
  return html`<defs><radialGradient id=${k + "nd"}><stop offset="0" stop-color="#5B6652" stop-opacity=".09" /><stop offset="1" stop-color="#5B6652" stop-opacity="0" /></radialGradient>
      <linearGradient id=${k + "kt"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#64825A" /><stop offset="1" stop-color="#86A172" /></linearGradient>
      <radialGradient id=${k + "by"}><stop offset="0" stop-color="#000" stop-opacity=".3" /><stop offset="1" stop-color="#000" stop-opacity="0" /></radialGradient>
      <clipPath id=${k + "lk"}><path d=${potong ? `M${x1} ${y2} V${y1 + r} H0 V0 H600 V${y1 + r} H${x2} V${y2}Z` : lengkung} /></clipPath></defs>
    <rect width=${W} height=${H} fill="#F6F6F2" />${NODA.map(([a, b, c, d]) => html`<ellipse cx=${a} cy=${b} rx=${c} ry=${d} fill=${`url(#${k}nd)`} />`)}
    <text x=${x1} y="112" font-family=${ISI} font-weight="700" font-size="28" fill=${SAGE}>Keluarga Besar</text><text x=${x1} y="146" font-family=${ISI} font-weight="700" font-size="24" fill=${SAGE} opacity=".8">Al Muawanah</text>
    <image href=${aset("pondok")} x=${kn - 140} y="66" width="140" height="100" preserveAspectRatio="xMaxYMid meet" />
    <ellipse cx=${cx} cy=${y2 + 4} rx="235" ry="24" fill=${`url(#${k}by)`} /><path d=${lengkung} fill=${EMAS} />
    <g clip-path=${`url(#${k}lk)`}>${potong ? html`<defs><mask id=${k + "mb"} maskUnits="userSpaceOnUse" x=${xf} y=${yf} width=${lf} height=${h}><image href=${x.fotoMasker} x=${xf} y=${yf} width=${lf} height=${h} preserveAspectRatio="none" /></mask></defs>
        <image href=${x.fotoBadan} x=${xf} y=${yf} width=${lf} height=${h} preserveAspectRatio="none" mask=${`url(#${k}mb)`} />`
    : x.foto ? html`<image href=${x.foto} x=${x1} y=${y1} width=${x2 - x1} height=${y2 - y1} preserveAspectRatio="xMidYMin slice" />`
      : html`<text x=${cx} y="760" text-anchor="middle" font-family=${ANTON} font-size=${Math.min(240, Math.floor(330 / Math.max(0.5, lebarAnton(inisial(x.nama)))))} fill="#fff">${inisial(x.nama)}</text>`}</g>
    <${ArabPath} t="بَارَكَ اللّٰهُ فِيْ عُمْرِكَ" x=${ck} y="424" size="74" fill=${SAGE} />
    <text x=${ck} y="592" text-anchor="middle" font-family=${ANTON} font-size="134" fill=${SAGE}>SELAMAT</text><text x=${ck} y="784" text-anchor="middle" font-family=${ANTON} font-size="193" fill=${SAGE}>MILAD</text>
    <rect x=${kn - lb} y="810" width=${lb} height="70" fill=${EMAS} /><text data-nama="1" x=${ck} y=${845 + un * 0.42} text-anchor="middle" font-family=${ANTON} font-size=${un} fill="#fff">${nm}</text>
    <text x=${ck} y=${x.umur ? 912 : 926} text-anchor="middle" font-family=${ISI} font-weight="700" font-size=${x.umur ? 21 : 26} fill=${SAGE}>${x.jabatan ? x.jabatan + " Al Muawanah" : "Kampung Qur'an Al Muawanah"}</text>
    ${x.umur ? html`<text data-umur=${x.umur} x=${ck} y="976" text-anchor="middle" font-family=${ANTON} font-size="56" fill=${SAGE}>yang ke-${x.umur}</text>` : null}
    <ellipse cx=${C} cy="1258" rx="400" ry="22" fill=${`url(#${k}by)`} /><rect x=${x1 + 3} y="1050" width=${kn - x1 - 6} height="204" rx="26" fill=${`url(#${k}kt)`} stroke=${EMAS} stroke-width="7" />
    ${doa.map((t, i) => html`<text x=${C} y=${yd + i * 44} text-anchor="middle" font-family=${ISI} font-weight="700" font-size="31" fill="#fff">${(i ? "" : "“") + t + (i === doa.length - 1 ? "”" : "")}</text>`)}`;
}
// Poster santri: angka umur besar di belakang foto. Tanpa umur (tamu, wali santri lain): huruf awal namanya.
const BINTANG = "M0 -30 Q4 -4 30 0 Q4 4 0 30 Q-4 4 -30 0 Q-4 -4 0 -30Z";
function Milad({ x, k }) {
  if (String(x.id).startsWith("milad-staff")) return MiladUstadz({ x, k });
  const w = WARNA_SANTRI[jumlahHuruf(x.nama) % WARNA_SANTRI.length], potong = x.fotoBadan && x.fotoMasker, ada = potong || x.foto;
  const besar = x.umur ? String(x.umur) : inisial(x.nama), ub = Math.min(ada ? 760 : 700, Math.floor(860 / Math.max(0.4, lebarAnton(besar)))), yb = ada ? 250 + ub * 0.86 : 620 + ub * 0.43;
  const nm = singkatNama(x.nama), un = Math.min(104, Math.floor(900 / Math.max(1, lebarAnton(nm)))), h = 780, lf = h * 0.8, yf = 1070 - h, r = 262, cy = 770;
  return html`<defs><linearGradient id=${k + "lt"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${w.a} /><stop offset="1" stop-color=${w.b} /></linearGradient>
      <linearGradient id=${k + "pd"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${w.b} stop-opacity="0" /><stop offset=".4" stop-color=${w.b} /><stop offset="1" stop-color=${w.b} /></linearGradient></defs>
    <rect width=${W} height=${H} fill=${`url(#${k}lt)`} />
    <text x=${C} y="178" text-anchor="middle" font-family=${MIRING} font-size="118" fill="#fff">Selamat milad</text>
    <text data-besar="1" x=${C} y=${yb} text-anchor="middle" font-family=${ANTON} font-size=${ub} fill=${ada ? w.angka : w.aksen}>${besar}</text>
    ${[[96, 300, 1], [984, 268, 1.3], [956, 800, 0.8], [110, 740, 1.1]].map(([a, b, s]) => html`<path d=${BINTANG} transform=${`translate(${a} ${b}) scale(${s})`} fill=${w.aksen} />`)}
    ${potong ? html`<defs><mask id=${k + "mb"} maskUnits="userSpaceOnUse" x=${C - lf / 2} y=${yf} width=${lf} height=${h}><image href=${x.fotoMasker} x=${C - lf / 2} y=${yf} width=${lf} height=${h} preserveAspectRatio="none" /></mask></defs>
        <image href=${x.fotoBadan} x=${C - lf / 2} y=${yf} width=${lf} height=${h} preserveAspectRatio="none" mask=${`url(#${k}mb)`} /><rect x="0" y="880" width=${W} height="470" fill=${`url(#${k}pd)`} />`
    : x.foto ? html`<defs><clipPath id=${k + "ft"}><circle cx=${C} cy=${cy} r=${r} /></clipPath></defs><circle cx=${C} cy=${cy} r=${r + 14} fill=${w.aksen} />
        <image href=${x.foto} x=${C - r} y=${cy - r} width=${r * 2} height=${r * 2} preserveAspectRatio="xMidYMin slice" clip-path=${`url(#${k}ft)`} />` : null}
    <text data-nama="1" x=${C} y="1184" text-anchor="middle" font-family=${ANTON} font-size=${un} fill="#fff">${nm}</text>
    <rect x=${C - (x.umur ? 170 : 250)} y="1218" width=${x.umur ? 340 : 500} height="72" rx="36" fill=${w.aksen} />
    <text data-umur=${x.umur || null} x=${C} y="1268" text-anchor="middle" font-family=${x.umur ? ANTON : MIRING} font-size=${x.umur ? 42 : 40} fill=${w.tinta}>${x.umur ? "yang ke-" + x.umur : "Barakallahu fii umrik"}</text>`;
}
const INFO = {
  kahfi: { kicker: "PENGINGAT JUM'AT", judul: ["JUM'AT", "BERKAH"], ar: "سُوْرَةُ الْكَهْفِ", kotak: ["Siapa membaca Surah Al-Kahfi pada hari Jum'at,", "ia diterangi cahaya di antara dua Jum'at.", "(HR. Al-Hakim)"] },
  dzpagi: { kicker: "PENGINGAT PAGI", judul: ["DZIKIR", "PAGI"], ar: "أَذْكَارُ الصَّبَاحِ" },
  dzpetang: { kicker: "PENGINGAT PETANG", judul: ["DZIKIR", "PETANG"], ar: "أَذْكَارُ الْمَسَاءِ" },
};
function Info({ x, k }) {
  const p = INFO[x.jenisPengingat] || null, kicker = p ? p.kicker : (x.label || "Kabar Pondok").toUpperCase(), judulL = p ? p.judul : pecah(x.judul, 15, 3).map(t => t.toUpperCase());
  const uk = p ? 112 : judulL.length === 1 ? 96 : judulL.length === 2 ? 84 : 72, jarakJ = Math.round(uk * 1.05);
  const isiL = pecah(x.isi, 34, p && p.kotak ? 3 : 6), tKotak = p && p.kotak ? 172 : 0;
  // tinggi tiap blok → seluruh isi diletakkan di tengah antara logo dan tanggal
  const tKicker = 44, tJudul = jarakJ * judulL.length, tAr = p ? 170 : 46, tIsi = isiL.length ? isiL.length * 52 + 10 : 0;
  const atas = 230, bawah = H - 170, total = tKicker + 26 + tJudul + tAr + tIsi + (tKotak ? tKotak + 26 : 0);
  let y = atas + Math.max(0, (bawah - atas - total) / 2);
  const yKicker = y + 30; y += tKicker + 26;
  const yJudul = y + uk * 0.8; y += tJudul;
  const yAr = y + (p ? 112 : 26); y += tAr;
  const yIsi = y + 36; y += tIsi;
  const yKotak = y + 10;
  const lebarJ = t => Math.min(960, Math.max(260, t.length * uk * 0.74));
  return html`<${Defs} k=${k} warnaAtas=${true} /><${Latar} k=${k} gelap=${true} warna=${[[0, "#063424", .93], [.45, "#08482E", .72], [1, "#063424", .95]]} />
    <${Logo} plat=${true} y=${54} />
    <text x=${C} y=${yKicker} text-anchor="middle" font-family=${ISI} font-weight="700" font-size="30" letter-spacing="9" fill="#F2C14E">${kicker}</text>
    ${judulL.map((t, i) => html`<${Judul} y=${yJudul + i * jarakJ} ukuran=${uk} lebar=${lebarJ(t)} stroke=${false} bagian=${[[t, i === judulL.length - 1 && judulL.length > 1 ? `url(#${k}emas)` : "#fff"]]} />`)}
    ${p ? html`<${ArabPath} t=${p.ar} x=${C} y=${yAr} size="100" fill="#F6DA92" />` : html`<path d=${`M${C - 60} ${yAr} H${C + 60}`} stroke="#F2C14E" stroke-width="5" stroke-linecap="round" />`}
    <${Baris} y=${yIsi} l=${isiL} ukuran=${36} jarak=${52} warna="#F2F8F3" />
    ${p && p.kotak ? html`<g><rect x="130" y=${yKotak} width="820" height=${tKotak} rx="28" fill="#000" fill-opacity=".22" stroke="#F2C14E" stroke-opacity=".55" stroke-width="2" />
      <${Baris} y=${yKotak + 58} l=${p.kotak} ukuran=${28} jarak=${42} warna="#E6F2EA" /></g>` : null}
    <text x=${C} y=${H - 124} text-anchor="middle" font-family=${ISI} font-weight="700" font-size="28" fill="#F2C14E">${String(x.tglLabel || "").replace(/\bJumat\b/g, "Jum'at")}</text>
    <${Kaki} gelap=${true} />`;
}

// ---------- komponen ----------
const kunci = id => "p" + String(id).replace(/[^a-z0-9]/gi, "").slice(-24);
export function PosterSvg({ x, cls = "" }) {
  if (!posterSiap()) return html`<svg class=${"poster-svg poster-muat " + cls} data-poster-muat=${x.id} xmlns="http://www.w3.org/2000/svg" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${"Poster: " + x.judul}><rect width=${W} height=${H} fill="#0F5A3C" /></svg>`;
  pasangFontPoster();
  const k = kunci(x.id), J = x.tipe === "tasmi" ? Tasmi : x.tipe === "khatam" ? Khatam : x.tipe === "milad" ? Milad : Info;
  return html`<svg class=${"poster-svg " + cls} data-poster=${x.id} xmlns="http://www.w3.org/2000/svg" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${"Poster: " + x.judul}><${J} x=${x} k=${k} /></svg>`;
}
// Simpan poster yang sedang tampil menjadi gambar 1080×1350 — v5.45: JPG (tersimpan sebagai FOTO di galeri, bukan berkas)
export const posterJPG = id => posterPNG(id, "image/jpeg", 0.93);
export async function posterPNG(id, jenis = "image/png", mutu) {
  await siapPoster();
  const el = document.querySelector(`svg[data-poster="${CSS.escape(id)}"]`); if (!el) throw new Error("Poster belum tampil.");
  let s = new XMLSerializer().serializeToString(el);
  Object.keys(BLOB).forEach(k => { if (BLOB[k] !== ASET[k]) s = s.split(BLOB[k]).join(ASET[k]); });
  s = s.replace(/^<svg([^>]*)>/, (m, a) => `<svg${a} width="${W}" height="${H}"><style>${FONT_CSS}</style>`);
  const img = new Image(); img.decoding = "async";
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("Poster gagal dibuat.")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); });
  await new Promise(r => setTimeout(r, 120));
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error("Poster gagal dibuat."))), jenis, mutu));
}
