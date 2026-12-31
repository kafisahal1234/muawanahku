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
// v27: Milad dibuat santai tetapi elegan (permintaan pemilik 1 Jan 2027): foto di dalam lengkung, daun, huruf serif, tanpa foto gedung,
// logo, dan kaki situs/IG/TikTok. Ustadz dan santri berbeda warna dan kalimatnya. Umur (x.umur) hanya ada bila tahun lahirnya boleh
// dilihat akun itu: tamu dan wali santri lain tidak menerimanya, karena tahun lahir bagian dari kata sandi wali.
const SERIF = "'MQ Serif', 'DM Serif Display', Georgia, serif", MIRING = "'MQ Miring', 'DM Serif Display', Georgia, serif";
export const MILAD = {
  santri: {
    warna: [{ latar: "#F5F0E4", dalam: "#A9CBB9", daun: "#6F9E88", garis: "#C39A45", tinta: "#1F4D40" }, { latar: "#EDF3F6", dalam: "#A5C5D8", daun: "#7099B2", garis: "#C39A45", tinta: "#1F3F5B" }, { latar: "#FBF0E7", dalam: "#EBBBA0", daun: "#C98C6C", garis: "#C39A45", tinta: "#6B3226" }],
    doa: [["Semoga umurnya berkah, hafalannya kuat,", "dan makin disayang Allah dan orang tua."], ["Semoga tambah sehat, tambah baik,", "dan makin dekat dengan Al-Qur'an."], ["Semoga langkahnya selalu dijaga Allah", "dan cita-citanya dimudahkan."]],
  },
  staff: {
    warna: [{ latar: "#0F4437", dalam: "#2B7160", daun: "#C39A45", garis: "#D9B563", tinta: "#F7ECD0" }, { latar: "#17324A", dalam: "#3A6080", daun: "#C39A45", garis: "#D9B563", tinta: "#F7ECD0" }],
    doa: [["Terima kasih atas ilmu dan kesabarannya.", "Semoga umurnya berkah dan sehat selalu."], ["Semoga Allah lapangkan rezekinya", "dan jadikan ilmunya amal jariyah."], ["Terima kasih sudah membersamai para santri.", "Semoga Allah membalas dengan yang terbaik."]],
  },
};
const jumlahHuruf = n => [...String(n || "")].reduce((a, c) => a + c.charCodeAt(0), 0);
// perkiraan lebar tulisan serif per ukuran huruf 1
const lebarSerif = t => [...t].reduce((a, c) => a + (/[MW@]/.test(c) ? 0.95 : /[mw]/.test(c) ? 0.84 : /[A-Z]/.test(c) ? 0.72 : /[iljt.,' I]/.test(c) ? 0.34 : 0.54), 0);
// nama satu baris bila muat dengan huruf besar, selain itu dua baris yang panjangnya seimbang
export function barisNama(n) {
  n = singkatNama(n); if (lebarSerif(n) <= 11.6 || !n.includes(" ")) return [n];
  const p = n.split(" "); let o = [n], t = Infinity;
  for (let i = 1; i < p.length; i++) { const b = [p.slice(0, i).join(" "), p.slice(i).join(" ")], m = Math.max(b[0].length, b[1].length); if (m < t) { t = m; o = b; } }
  return o;
}
const LENGKUNG = "M290 930 V560 A250 250 0 0 1 790 560 V930Z", BATANG = "M268 940 C190 860 150 720 176 560";
const HELAI = "M0 0 C16 -20 58 -22 84 0 C58 16 20 16 0 0Z";
const DAUN = [[232, 890, 188, 1], [207, 846, -62, 0.95], [186, 790, 200, 0.95], [175, 738, -58, 0.9], [168, 682, 214, 0.85], [167, 636, -52, 0.8], [172, 590, 230, 0.7], [176, 562, -84, 0.75]];
const Ranting = ({ w }) => html`<g><path d=${BATANG} fill="none" stroke=${w.daun} stroke-width="5" stroke-linecap="round" />${DAUN.map(([x, y, r, s]) => html`<path d=${HELAI} fill=${w.daun} transform=${`translate(${x} ${y}) rotate(${r}) scale(${s})`} />`)}</g>`;
const inisial = n => { const p = String(n || "").replace(/^(ust(adz|\.)?|kh\.?|h\.?)\s+/i, "").replace(/,.*$/, "").split(" ").filter(k => /^[a-z]/i.test(k)); return p.slice(0, 2).map(k => k[0].toUpperCase()).join(""); };
const FotoMilad = ({ k, x: it, w }) => {
  const h = 610, lb = Math.round(h * 0.8), x = C - lb / 2, y0 = 930 - h;
  const isi = it.fotoBadan && it.fotoMasker ? html`<defs><mask id=${k + "mb"} maskUnits="userSpaceOnUse" x=${x} y=${y0} width=${lb} height=${h}><image href=${it.fotoMasker} x=${x} y=${y0} width=${lb} height=${h} preserveAspectRatio="none" /></mask></defs>
      <image href=${it.fotoBadan} x=${x} y=${y0} width=${lb} height=${h} preserveAspectRatio="none" mask=${`url(#${k}mb)`} />`
    : it.foto ? html`<image href=${it.foto} x="290" y="310" width="500" height="620" preserveAspectRatio="xMidYMin slice" />`
      : html`<text x=${C} y="715" text-anchor="middle" font-family=${SERIF} font-size=${Math.min(250, Math.floor(360 / Math.max(0.5, lebarSerif(inisial(it.nama)))))} fill=${w.latar}>${inisial(it.nama)}</text>`;
  return html`<g><defs><clipPath id=${k + "lk"}><path d=${LENGKUNG} /></clipPath></defs><path d=${LENGKUNG} fill=${w.dalam} /><g clip-path=${`url(#${k}lk)`}>${isi}</g>
    <path d="M268 930 V560 A272 272 0 0 1 812 560 V930" fill="none" stroke=${w.garis} stroke-width="4" /><path d="M236 930 H844" stroke=${w.garis} stroke-width="4" stroke-linecap="round" /></g>`;
};
function Milad({ x, k }) {
  const g = String(x.id).startsWith("milad-staff") ? MILAD.staff : MILAD.santri, j = jumlahHuruf(x.nama), w = g.warna[j % g.warna.length], doa = g.doa[(j + (Number(x.umur) || 0)) % g.doa.length];
  const nm = barisNama(x.nama), uk = Math.min(nm.length > 1 ? 74 : 92, Math.floor(860 / Math.max(...nm.map(lebarSerif)))), y1 = nm.length > 1 ? 1016 : 1052;
  return html`<rect width=${W} height=${H} fill=${w.latar} /><rect x="36" y="36" width=${W - 72} height=${H - 72} rx="28" fill="none" stroke=${w.garis} stroke-width="2.5" opacity=".7" />
    <text x=${C} y="206" text-anchor="middle" font-family=${MIRING} font-size="138" fill=${w.tinta}>Selamat milad</text>
    <${Ranting} w=${w} /><g transform=${`translate(${W} 0) scale(-1 1)`}><${Ranting} w=${w} /></g>
    <${FotoMilad} k=${k} x=${x} w=${w} />
    ${x.umur ? html`<g data-umur=${x.umur}><circle cx="800" cy="392" r="94" fill=${w.garis} /><circle cx="800" cy="392" r="84" fill="none" stroke=${w.latar} stroke-width="2.5" />
      <text x="800" y="362" text-anchor="middle" font-family=${MIRING} font-size="36" fill="#2B2006">yang ke</text><text x="800" y="438" text-anchor="middle" font-family=${SERIF} font-size="86" fill="#2B2006">${x.umur}</text></g>` : null}
    ${nm.map((t, i) => html`<text data-nama="1" x=${C} y=${y1 + i * 78} text-anchor="middle" font-family=${SERIF} font-size=${uk} fill=${w.tinta}>${t}</text>`)}
    <path d=${`M${C - 150} 1138 H${C - 22} M${C + 22} 1138 H${C + 150}`} stroke=${w.garis} stroke-width="3" stroke-linecap="round" /><path d=${`M${C} 1127 l11 11 l-11 11 l-11 -11Z`} fill=${w.garis} />
    ${doa.map((t, i) => html`<text x=${C} y=${1206 + i * 54} text-anchor="middle" font-family=${MIRING} font-size="42" fill=${w.tinta}>${t}</text>`)}`;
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
