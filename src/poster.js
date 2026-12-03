// Poster Kabar Pondok — gambar vektor 1080×1350 (rasio Instagram 4:5) dengan tata letak tetap & simetris:
// Tasmi' (tosca), Selesai Juz (emas-hijau), Milad, dan Informasi/Pengingat (hijau tua) — semua berlatar gedung pondok.
// Poster yang tampil di layar juga bisa disimpan / dibagikan sebagai gambar PNG (posterPNG).
import { html } from "./ui.js";
import { ASET, FONT_CSS } from "./poster_aset.js";

let fontPasang = false;
export function pasangFontPoster() { if (fontPasang || typeof document === "undefined") return; const s = document.createElement("style"); s.textContent = FONT_CSS; document.head.appendChild(s); fontPasang = true; }

const W = 1080, H = 1350, C = W / 2;
import { ARAB } from "./poster_arab.js";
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
const Logo = ({ y = 46, plat }) => {
  const hy = 124, wy = Math.round(283 * hy / 170), wp = Math.round(256 * hy / 170), gap = 44, x0 = (W - wy - gap - wp) / 2;
  return html`<g>${plat ? html`<rect x=${x0 - 30} y=${y - 16} width=${wy + gap + wp + 60} height=${hy + 32} rx="30" fill="#fff" />` : null}
    <image href=${aset("yayasan")} x=${x0} y=${y} width=${wy} height=${hy} /><image href=${aset("pondok")} x=${x0 + wy + gap} y=${y} width=${wp} height=${hy} /></g>`;
};
const Kertas = ({ k, titik }) => html`<g>${titik.map(([x, y, r, w = 46]) => html`<rect x=${x - w / 2} y=${y - 11} width=${w} height="22" rx="3" fill=${`url(#${k}kertas)`} transform=${`rotate(${r} ${x} ${y})`} opacity=".95" />`)}</g>`;
// kertas emas berpasangan kiri-kanan (simetris)
const KERTAS = [[150, 640, -24], [930, 640, 24], [108, 905, 16, 54], [972, 905, -16, 54], [92, 1100, -20], [988, 1100, 20]];
const Kaki = ({ gelap }) => {
  const isi = [["#1877F2", "f", "Kampung Qur'an Al Mu'awanah"], ["#D6249F", "ig", "muawanah.official"], ["#111", "♪", "muawanah.id"]];
  const ls = isi.map(([, , t]) => 34 + 12 + t.length * 12.6), gap = 64, tot = ls.reduce((a, b) => a + b, 0) + gap * 2; let x = (W - tot) / 2;
  return html`<g><path d=${`M0 ${H - 54} Q0 ${H - 84} 34 ${H - 84} H${W - 34} Q${W} ${H - 84} ${W} ${H - 54} V${H} H0Z`} fill="#fff" opacity=${gelap ? ".96" : ".94"} />
    ${isi.map(([c, h, t], i) => { const x0 = x; x += ls[i] + gap; return html`<g><circle cx=${x0 + 17} cy=${H - 42} r="17" fill=${c} /><text x=${x0 + 17} y=${H - 35} text-anchor="middle" font-family=${ISI} font-weight="700" font-size=${h.length > 1 ? 15 : 22} fill="#fff">${h}</text>
      <text x=${x0 + 46} y=${H - 33} font-family=${ISI} font-weight="700" font-size="23" fill="#1E3B33">${t}</text></g>`; })}</g>`;
};
const Foto = ({ k, src, bentuk, y, cincin }) => {
  if (bentuk === "lengkung") {
    const w = 420, x = C - w / 2, h = 470, r = w / 2, d = `M${x} ${y + h} V${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h} Z`;
    return html`<g><defs><clipPath id=${k + "klip"}><path d=${d} /></clipPath></defs>
      <path d=${d} fill="#fff" stroke="#fff" stroke-width="28" stroke-linejoin="round" filter=${`url(#${k}bayang)`} />
      <g clip-path=${`url(#${k}klip)`}>${src ? html`<image href=${src} x=${x} y=${y} width=${w} height=${h} preserveAspectRatio="xMidYMin slice" />` : html`<${Siluet} x=${x} y=${y} w=${w} h=${h} />`}</g></g>`;
  }
  const r = 205, cy = y + r;
  return html`<g><defs><clipPath id=${k + "klip"}><circle cx=${C} cy=${cy} r=${r} /></clipPath></defs>
    <circle cx=${C} cy=${cy} r=${r + 34} fill="#fff" opacity=".35" /><circle cx=${C} cy=${cy} r=${r + 14} fill=${cincin} filter=${`url(#${k}bayang)`} />
    <g clip-path=${`url(#${k}klip)`}>${src ? html`<image href=${src} x=${C - r} y=${cy - r} width=${r * 2} height=${r * 2} preserveAspectRatio="xMidYMin slice" />` : html`<${Siluet} x=${C - r} y=${cy - r} w=${r * 2} h=${r * 2} />`}</g></g>`;
};
const Siluet = ({ x, y, w, h }) => html`<g><rect x=${x} y=${y} width=${w} height=${h} fill="#DCEAE6" />
  <circle cx=${x + w / 2} cy=${y + h * 0.4} r=${w * 0.19} fill="#A7C3BD" /><rect x=${x + w * 0.31} y=${y + h * 0.17} width=${w * 0.38} height=${h * 0.1} rx="10" fill="#38524C" />
  <path d=${`M${x + w * 0.1} ${y + h} C${x + w * 0.14} ${y + h * 0.7} ${x + w * 0.32} ${y + h * 0.6} ${x + w / 2} ${y + h * 0.6} S${x + w * 0.86} ${y + h * 0.7} ${x + w * 0.9} ${y + h}Z`} fill="#A7C3BD" /></g>`;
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
    <${Logo} /><${ArabPath} t="الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ" x=${C} y="298" size="92" fill="#0E5A4A" />
    <${Judul} y=${440} ukuran=${108} bagian=${[["SELAMAT ", teal], ["TASMI'", `url(#${k}emas)`]]} />
    <${Judul} y=${574} ukuran=${132} lebar=${Math.min(560, 150 + String(x.juz).length * 100)} bagian=${[["JUZ " + x.juz, teal]]} />
    <${Kertas} k=${k} titik=${KERTAS} />
    <${Foto} k=${k} src=${x.foto} bentuk="lengkung" y=${612} />
    <${Pita} nama=${x.nama} bin=${x.ayah} y=${1040} warna="#11778A" />
    <${Baris} y=${1204} ukuran=${29} jarak=${38} l=${["Semoga senantiasa istiqomah dalam menjaga dan", "mengamalkan nilai-nilai Al-Qur'an di setiap langkah."]} warna="#0C4F47" />
    <${Kaki} />`;
}
function Khatam({ x, k }) {
  const hijau = "#0B5D3B";
  return html`<${Defs} k=${k} /><${Latar} k=${k} warna=${[[0, "#FCF8E8", .97], [.3, "#EDD89A", .8], [.62, "#2E8054", .62], [1, "#0A5034", .95]]} />
    <${Logo} /><${ArabPath} t="بَارَكَ اللّٰهُ فِيْكَ" x=${C} y="294" size="96" fill="#7A5210" />
    <${Judul} y=${430} ukuran=${96} bagian=${[["SELESAI ", hijau], ["HAFALAN", `url(#${k}emas)`]]} />
    <${Judul} y=${572} ukuran=${138} lebar=${Math.min(600, 150 + String(x.juz).length * 105)} bagian=${[["JUZ " + x.juz, hijau]]} />
    <${Kertas} k=${k} titik=${KERTAS} />
    <${Foto} k=${k} src=${x.foto} bentuk="bulat" y=${622} cincin="#F2C14E" />
    <${Pita} nama=${x.nama} bin=${x.ayah} y=${1040} warna="#B58322" />
    <${Baris} y=${1204} ukuran=${29} jarak=${38} l=${["Satu juz telah terjaga di dada. Semoga Allah", "mudahkan menuju Tasmi' dan juz berikutnya."]} warna="#F2F8F3" />
    <${Kaki} />`;
}
function Milad({ x, k }) {
  return html`<${Defs} k=${k} /><${Latar} k=${k} warna=${[[0, "#FBF3F6", .97], [.3, "#F3D6C2", .78], [.62, "#3E8E73", .6], [1, "#0B5D3B", .95]]} />
    <${Logo} /><${ArabPath} t="بَارَكَ اللّٰهُ فِيْ عُمُرِكَ" x=${C} y="294" size="88" fill="#7A3E28" />
    <${Judul} y=${440} ukuran=${112} bagian=${[["SELAMAT ", "#0B5D3B"], ["MILAD", `url(#${k}emas)`]]} lebar=${880} />
    <${Kertas} k=${k} titik=${KERTAS} />
    <${Foto} k=${k} src=${x.foto} bentuk="bulat" y=${520} cincin="#F2C14E" />
    <${Pita} nama=${x.nama} bin=${x.ayah} y=${1000} warna="#0F7A55" />
    <${Baris} y=${1180} l=${["Semoga Allah memberkahi umurnya, menjaga", "kesehatannya, dan menguatkan langkah kebaikannya."]} warna="#F2F8F3" />
    <${Kaki} />`;
}
const INFO = {
  kahfi: { kicker: "PENGINGAT JUMAT", judul: ["JUMAT", "BERKAH"], ar: "سُوْرَةُ الْكَهْفِ", kotak: ["Siapa membaca Surah Al-Kahfi pada hari Jumat,", "ia diterangi cahaya di antara dua Jumat.", "(HR. Al-Hakim)"] },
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
    <text x=${C} y=${H - 124} text-anchor="middle" font-family=${ISI} font-weight="700" font-size="28" fill="#F2C14E">${x.tglLabel || ""}</text>
    <${Kaki} gelap=${true} />`;
}

// ---------- komponen ----------
const kunci = id => "p" + String(id).replace(/[^a-z0-9]/gi, "").slice(-24);
export function PosterSvg({ x, cls = "" }) {
  pasangFontPoster();
  const k = kunci(x.id), J = x.tipe === "tasmi" ? Tasmi : x.tipe === "khatam" ? Khatam : x.tipe === "milad" ? Milad : Info;
  return html`<svg class=${"poster-svg " + cls} data-poster=${x.id} xmlns="http://www.w3.org/2000/svg" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${"Poster: " + x.judul}><${J} x=${x} k=${k} /></svg>`;
}
// Simpan poster yang sedang tampil menjadi gambar PNG 1080×1350
export async function posterPNG(id) {
  const el = document.querySelector(`svg[data-poster="${CSS.escape(id)}"]`); if (!el) throw new Error("Poster belum tampil.");
  let s = new XMLSerializer().serializeToString(el);
  Object.keys(BLOB).forEach(k => { if (BLOB[k] !== ASET[k]) s = s.split(BLOB[k]).join(ASET[k]); });
  s = s.replace(/^<svg([^>]*)>/, (m, a) => `<svg${a} width="${W}" height="${H}"><style>${FONT_CSS}</style>`);
  const img = new Image(); img.decoding = "async";
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("Poster gagal dibuat.")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); });
  await new Promise(r => setTimeout(r, 120));
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error("Poster gagal dibuat."))), "image/png"));
}
