// v18.3 Lembar kerja cetak Games Islami (permintaan pengguna 25 Des 2026): halaman kegiatan bergambar yang berbeda tiap mode.
// Tanpa identitas pondok, kop, kaki halaman, dan logo; hanya nama aplikasi sebagai teks di halaman pertama. Isi agama hanya dari topik Petualangan yang bersumber.
// Tiap halaman = HTML 794 × 1123 px (A4), digambar menjadi PDF oleh htmlKePdf.
import { render } from "preact";
import { html } from "./ui.js";
import { alamatGambar } from "./kuis_rupa.js";
import { alamatAdegan, Meja } from "./adegan.js";
import { LEMBAR, mozaik, pecah } from "./gi_gambar.js";
import { buatLabirin } from "./gi_gerak.js";
import { TITIK } from "./gi_isi.js";
import { KATA_LK, GBR_LK, WARNA_LK } from "./lk_kata.js";
import { PENGINGAT } from "./pengingat.js";
import { rng, acak } from "./acak.js";

const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const teks = t => esc(t).replace(/[\u0600-\u06FF]+/g, a => `<span class="ar">${a}</span>`);
const isi = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const benih = t => [...t].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) >>> 0;
const ABC = "ABCD";

// ---------- gambar ----------
const simpananGbr = {};
const muat = src => simpananGbr[src] || (simpananGbr[src] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { delete simpananGbr[src]; no(new Error("Gambar lembar kerja belum termuat. Periksa internet lalu coba lagi.")); }; im.src = src; }));
const kanvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
const svg = (vb, dalam, w, h, gaya = "") => { const [, , a, b] = vb.split(" ").map(Number); return `<img alt="" style="display:block;width:${w}px;height:${h}px;${gaya}" src="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.round(w || a)}" height="${Math.round(h || b)}">${dalam}</svg>`)}">`; };
// ukuran wajib tertulis: tanpa itu pembuat PDF tidak menggambar SVG-nya
const gbSvg = n => alamatGambar(n).replace("%3Csvg%20", "%3Csvg%20width%3D%22384%22%20height%3D%22384%22%20");
const gb = (n, s, gaya = "") => `<img alt="" style="width:${s}px;height:${s}px;${gaya}" src="${gbSvg(n)}">`;
/** tokoh 3D, dipotong pas badannya: { src, w, h } */
const potongan = {};
async function tokoh(n) {
  if (potongan[n]) return potongan[n];
  const im = await muat(alamatAdegan(n)), c = kanvas(im.naturalWidth, im.naturalHeight), x = c.getContext("2d"); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, e = c.height, f = 0;
  for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (d[(j * c.width + i) * 4 + 3] > 90) { if (i < a) a = i; if (i > b) b = i; if (j < e) e = j; if (j > f) f = j; }
  const k = kanvas(b - a + 3, f - e + 3); k.getContext("2d").drawImage(c, -a, -e); return (potongan[n] = { src: k.toDataURL("image/png"), w: k.width, h: k.height });
}
const orang = async (n, h, gaya = "") => { const t = await tokoh(n); return `<img alt="" style="height:${h}px;width:${Math.round(t.w * h / t.h)}px;${gaya}" src="${t.src}">`; };
/** satu adegan menjadi gambar; potong = [x, lebar] pada kanvas 360 × 210 */
async function lukisAdegan(g, W, H, potong) {
  const [px, pw] = potong || [0, 360], s = 2, c = kanvas(W * s, H * s), x = c.getContext("2d"), k = Math.max(W * s / pw, H * s / 210);
  x.setTransform(k, 0, 0, k, (W * s - pw * k) / 2 - px * k, H * s - 210 * k); x.drawImage(await muat(alamatAdegan(g.l)), 0, 0, 360, 210);
  const M = 74, L = 1.7 * M, T = 2 * M, D = 0.12 * M;
  for (const i of g.i || []) {
    if (i[0] === "o") { const o = i[3] || {}, z = o.s || 1, im = await muat(alamatAdegan(`${i[1]}_${o.pose || "diam"}`)); x.save(); x.translate(i[2], 190); x.scale(o.balik ? -z : z, z); x.drawImage(im, -L / 2, D - T, L, T); x.restore(); }
    else if (i[0] === "g" && alamatGambar(i[1])) x.drawImage(await muat(gbSvg(i[1])), i[2], i[3], i[4], i[4]);
    else if (i[0] === "meja") { const w = document.createElement("div"); render(html`<svg><${Meja} x=${i[1]} /></svg>`, w); x.drawImage(await muat("data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" width="1080" height="630">${w.querySelector("svg").innerHTML}</svg>`)), 0, 0, 360, 210); render(null, w); }
  }
  return c.toDataURL("image/jpeg", 0.9);
}
async function bayangan(n, s) { const c = kanvas(s * 3, s * 3), x = c.getContext("2d"); x.drawImage(await muat(gbSvg(n)), 0, 0, s * 3, s * 3); x.globalCompositeOperation = "source-in"; x.fillStyle = "#5C6670"; x.fillRect(0, 0, s * 3, s * 3); return `<img alt="" style="width:${s}px;height:${s}px" src="${c.toDataURL("image/png")}">`; }
/** tulisan putus-putus untuk ditebalkan (penuh = warna: tulisan contoh yang terisi), tepat di tengah gambarnya */
function titikHuruf(t, s, ar, penuh) {
  const f = `${ar ? 400 : 700} ${s * 2}px ${ar ? "LPMQ" : "Baloo"}, sans-serif`, c = kanvas(10, 10); let x = c.getContext("2d"); x.font = f; const u = x.measureText(t), l = u.actualBoundingBoxLeft + u.actualBoundingBoxRight + 24, a = u.actualBoundingBoxAscent, h = a + u.actualBoundingBoxDescent + 24;
  c.width = Math.ceil(l); c.height = Math.ceil(h); x = c.getContext("2d"); x.font = f; const X = u.actualBoundingBoxLeft + 12, Y = a + 12;
  if (penuh) { x.fillStyle = penuh; x.fillText(t, X, Y); } else { x.strokeStyle = "#6B7680"; x.lineWidth = 4.5; x.lineCap = "round"; x.lineJoin = "round"; x.setLineDash([1, 10]); x.strokeText(t, X, Y); } return `<img alt="" style="width:${c.width / 2}px;height:${c.height / 2}px" src="${c.toDataURL("image/png")}">`;
}
const BINTANG = "M50 6L61.500 37.500 95 38.500 68.500 59 78 91.500 50 72.500 22 91.500 31.500 59 5 38.500 38.500 37.500z";
const bintang = (s, w, isian = "#fff") => svg("0 0 100 100", `<path d="${BINTANG}" fill="${isian}" stroke="${w}" stroke-width="5" stroke-linejoin="round"/>`, s, s);
const GUNTING = `<path d="M12 13a7 7 0 1 0 6 10l40 22M12 47a7 7 0 1 1 6-10l40-22" fill="none" stroke="#38434D" stroke-width="4.500" stroke-linecap="round"/>`;
const gunting = (s, gaya) => svg("0 0 64 60", GUNTING, s, s * 0.94, gaya);

// ---------- rangka halaman ----------
const KUM = "font-family:Baloo,Montserrat,sans-serif;font-weight:700;";
const gayaDok = w => `*{box-sizing:border-box;margin:0;padding:0}body{background:#fff;font-family:Montserrat,sans-serif;color:#1D2730}.h{position:relative;width:794px;height:1123px;overflow:hidden;background:#fff}.a{position:absolute}.j{${KUM}color:${w}}.ar{font-family:LPMQ,Amiri,serif;font-weight:400;font-size:1.5em;line-height:1}.p{font-size:15px;line-height:1.5}.g{border-bottom:2px dotted #97A2AC}.f{display:flex}.t{display:flex;align-items:center;justify-content:center;text-align:center}.ptg{border:2px dashed #7A858F;background:#fff}`;
const muda = (w, p) => { const n = parseInt(w.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(255 - (255 - v) * p)); return `rgb(${c.join(",")})`; };
const AWAK = ["adik_tunjuk", "kakak_sapa", "teman_senang", "putri_ulur", "santri_tunjuk", "kakak_senang", "adik_sapa", "putri_sapa", "teman_ulur"], AWAK_B = ["guru_tunjuk", "ustadzah_sapa", "ayah_ulur", "ibu_sapa", "musyrif_tunjuk", "ustadzah_tunjuk", "guru_sapa", "ayah_sapa"];
/** halaman kegiatan: tokoh pemandu dengan balon ajakan di atas, isi mulai y = 196 (tinggi 890, lebar 706) */
async function halaman(k, judul, ajak, dalam) {
  const w = k.p.w, no = ++k.no, awak = k.besar ? AWAK_B : AWAK, o = await orang(awak[(no + k.geser) % awak.length], 158, "position:absolute;left:0;right:0;bottom:0;margin:auto;max-width:150px;object-fit:contain;object-position:bottom");
  k.daftar.push(judul);
  return `<section class="h">${svg("0 0 794 220", `<path d="M0 0H794V60Q700 118 560 84T300 120Q180 190 0 150z" fill="${muda(w, 0.14)}"/><circle cx="118" cy="112" r="74" fill="${muda(w, 0.32)}"/>`, 794, 220, "position:absolute;left:0;top:0")}
    <div class="a" style="left:40px;top:22px;width:156px;height:164px">${o}</div>
    <div class="a" style="left:214px;top:40px;width:536px;min-height:118px;padding:15px 22px 14px;border:3px solid ${w};border-radius:26px;background:#fff"><div class="j" style="font-size:29px;line-height:1.1">${esc(judul)}</div><div class="p" style="margin-top:5px;font-size:14.5px;line-height:1.42">${ajak}</div></div>
    ${svg("0 0 30 30", `<path d="M30 3L2 20L30 27" fill="#fff" stroke="${w}" stroke-width="3" stroke-linejoin="round"/>`, 30, 30, "position:absolute;left:187px;top:84px")}<div class="a" style="left:215px;top:84px;width:5px;height:30px;background:#fff"></div>
    <div class="a" style="left:44px;top:200px;width:706px;height:884px">${dalam}</div></section>`;
}
const garis = (n, t = 38) => isi(n, () => `<div class="g" style="height:${t}px"></div>`).join("");
/** "Makan nasi: tetap sah" atau "Berkumur termasuk sunnah" */
export const kalimatKat = q => { const k = q.kat[0].toLowerCase() + q.kat.slice(1); return /^(batal|tetap sah)$/.test(k) ? `${q.t}: ${k}` : `${q.t} termasuk ${k}`; };
const kotakTulis = (w, j, n, t) => `<div style="padding:14px 20px 20px;border-radius:22px;background:${muda(w, 0.07)}"><div class="j" style="font-size:19px">${j}</div>${garis(n, t)}</div>`;

// ---------- halaman-halaman ----------
async function sampul(k) {
  const { p, m } = k, g = k.adegan, w = p.w, daftar = k.daftar, kol = daftar.length > 6 ? 2 : daftar.length > 4 ? 2 : 1;
  const sebut = { balita: "Buku bermain dan mewarnai", anak: "Buku petualangan", remaja: "Buku tantangan", dewasa: "Buku latihan dan renungan" }[m];
  return `<section class="h"><img alt="" class="a" style="left:0;top:0;width:794px;height:560px" src="${await lukisAdegan(g, 794, 560, [28, 298])}">
    ${svg("0 0 794 170", `<path d="M0 62Q120 0 262 40T548 44Q690 74 794 14V170H0z" fill="${w}"/><path d="M0 88Q130 26 268 62T552 66Q692 98 794 40V170H0z" fill="#fff"/>`, 794, 170, "position:absolute;left:0;top:432px")}
    <div class="a" style="left:48px;top:552px;width:698px;text-align:center"><div class="j" style="font-size:${p.n.length > 22 ? 48 : 58}px;line-height:1.05">${esc(p.n)}</div><div style="margin-top:8px;font-size:17px;font-weight:600">${sebut} dari Games Islami MuawanahQu${k.kunci ? ", dengan kunci jawaban" : ""}</div></div>
    <div class="a f" style="left:64px;top:688px;width:666px;font-size:15px;font-weight:600">${[["Nama", 300], ["Kelas", 150], ["Tanggal", 180]].map(([n, l], i) => `<div class="f" style="width:${l}px;margin-left:${i ? 18 : 0}px;align-items:flex-end"><span>${n}</span><span class="g" style="flex:1;height:30px;margin-left:7px"></span></div>`).join("")}</div>
    <div class="a" style="left:48px;top:752px;width:698px;height:${98 + Math.ceil(daftar.length / kol) * 54}px;padding:20px 26px;border-radius:30px;background:${muda(w, 0.1)}"><div class="j" style="font-size:23px;line-height:1.2">${k.besar ? "Yang akan dikerjakan" : "Peta petualanganmu"}</div><div class="p" style="margin:2px 0 8px;font-size:14px">${k.besar ? "Beri warna satu bintang setiap selesai satu halaman." : "Selesai satu halaman, warnai satu bintang!"}</div>
      <div class="f" style="flex-wrap:wrap">${daftar.map((t, i) => `<div class="f" style="width:${kol === 2 ? 323 : 646}px;height:52px;align-items:center;font-size:15.5px;font-weight:600">${bintang(36, w)}<span style="margin-left:11px">${i + 1}. ${esc(t)}</span></div>`).join("")}</div></div></section>`;
}
/** komik dari dialog topik: panel terakhir dikosongkan untuk dilanjutkan */
async function komik(k) {
  const ad = k.p.l.filter(x => x.k === "adegan" && x.d), pn = []; let tanya = "";
  for (const x of ad) { if (pn.length + x.d.length > 5) break; x.d.forEach(d => pn.push([x.g, d])); tanya = x.t || tanya; }
  if (pn.length < 2) return bacaan(k);
  const n = pn.length, brs = Math.ceil((n + 1) / 2), T = brs === 3 ? 286 : 300, lebarAkhir = n % 2 ? 346 : 706;
  const panel = async ([g, [s, t]]) => { const o = (g.i || []).find(x => x[0] === "o" && x[1] === s), cx = o ? o[2] : 180, px = Math.max(0, Math.min(360 - 254, cx - 127)), ek = o ? Math.max(40, Math.min(290, (cx - px) / 254 * 340)) : 0;
    return `<div style="position:relative;width:346px;height:${T}px;margin-bottom:12px;border:3px solid #1D2730;border-radius:16px;overflow:hidden;background:url(${await lukisAdegan(g, 340, T - 6, [px, 254])}) center/100% 100%"><div style="position:absolute;left:10px;top:10px;width:320px;padding:8px 13px 9px;border:2.5px solid #1D2730;border-radius:${o ? 18 : 5}px;background:${o ? "#fff" : "#FFE9A8"};font-size:14px;line-height:1.36;font-weight:600">${esc(t)}${o ? svg("0 0 26 20", `<path d="M3 0L15 17L23 0" fill="#fff" stroke="#1D2730" stroke-width="2.500" stroke-linejoin="round"/>`, 26, 20, `position:absolute;left:${ek - 20}px;bottom:-19px`) : ""}</div></div>`; };
  const isiPanel = []; for (const x of pn) isiPanel.push(await panel(x));
  return halaman(k, "Lanjutkan komiknya", "Baca ceritanya dari kiri ke kanan. Gambar sendiri akhir ceritanya di panel yang masih kosong.", `<div class="f" style="flex-wrap:wrap;justify-content:space-between">${isiPanel.join("")}
      <div style="width:${lebarAkhir}px;height:${T}px;margin-bottom:12px;padding:12px 16px;border:3px dashed ${k.p.w};border-radius:16px"><div class="j" style="font-size:19px">${esc(tanya || "Lalu, apa yang terjadi?")}</div></div></div>${brs === 2 ? kotakTulis(k.p.w, "Tulis percakapan akhirnya", 4, 44) : ""}`);
}
async function bacaan(k) {
  const w = k.p.w, x = k.p.l.find(y => y.k === "ajar" && y.g) || { t: k.p.n, x: k.p.l.filter(y => y.j).slice(0, 3).map(y => y.j).join(" ") };
  return halaman(k, "Baca lalu ceritakan", "Baca pelan-pelan. Setelah itu tutup tulisannya dan ceritakan lagi dengan kata-katamu sendiri.", `<img alt="" style="display:block;width:706px;height:370px;border-radius:26px" src="${await lukisAdegan(k.adegan, 706, 370)}">
    <div style="margin:16px 0;padding:16px 24px;border-radius:22px;background:${muda(w, 0.1)}"><div class="j" style="font-size:23px">${esc(x.t || k.p.n)}</div><div style="margin-top:4px;font-size:17px;line-height:1.6">${teks((x.x || "").replace(/ Kita coba, ya\.| Rekaman hanya ada di HP ini\./g, "").replace("lalu rekam suaramu sendiri", "lalu bandingkan dengan suaramu"))}</div></div>${kotakTulis(w, "Kata-kataku sendiri", 5, 44)}`);
}
function pilihGanda(k) {
  const w = k.p.w, A = k.lk.A, longgar = A.length < 4 ? 20 : A.length < 5 ? 24 : 15; k.pakai.A = 1;
  return halaman(k, k.besar ? "Pilih yang paling tepat" : "Pilih jawabannya", "Lingkari satu jawaban yang paling tepat.", `<div class="f" style="height:880px;flex-direction:column;justify-content:space-between">${A.map((q, i) => `<div style="padding:${longgar}px 18px;border-radius:24px;background:${i % 2 ? "#F4F6F8" : muda(w, 0.09)}"><div class="f" style="align-items:center"><span class="t" style="flex:none;width:42px;height:42px;border-radius:15px;background:${w};color:#fff;font-size:22px;${KUM}">${i + 1}</span><span style="margin-left:13px;font-size:16.5px;line-height:1.38;font-weight:700">${q.kt ? `<span style="display:block;margin-bottom:3px;font-size:13.5px;font-weight:400">${teks(q.kt)}</span>` : ""}${teks(q.t)}</span></div>
      <div class="f" style="margin-top:12px;justify-content:space-between">${q.o.map((o, j) => `<div class="f" style="width:${Math.floor(658 / q.o.length)}px;min-height:${A.length < 4 ? 88 : A.length < 5 ? 84 : 62}px;padding:9px 11px;align-items:center;border:2.5px solid ${muda(w, 0.5)};border-radius:17px;background:#fff"><span class="j" style="flex:none;width:24px;font-size:21px">${ABC[j]}</span><span style="font-size:${A.length < 5 ? 14.5 : 13.5}px;line-height:1.35">${teks(o)}</span></div>`).join("")}</div></div>`).join("")}${A.length < 3 ? kotakTulis(w, "Tulis alasan jawabanmu", 5, 44) : ""}${A.length < 4 ? kotakTulis(w, "Giliranmu! Buat satu soal untuk temanmu", A.length < 3 ? 4 : 3, 40) : ""}</div>`);
}
const keranjang = (w, n) => `<div style="position:relative;width:342px;height:330px">${svg("0 0 342 330", `<path d="M56 96Q171 -58 286 96" fill="none" stroke="${w}" stroke-width="13" stroke-linecap="round"/><path d="M8 92H334L302 306Q299 324 280 324H62Q43 324 40 306z" fill="${muda(w, 0.1)}" stroke="${w}" stroke-width="5" stroke-linejoin="round"/><rect x="3" y="80" width="336" height="30" rx="15" fill="${w}"/>`, 342, 330, "position:absolute;left:0;top:0")}<div class="t a" style="left:81px;top:42px;width:180px;height:52px;border-radius:26px;background:#fff;border:4px solid ${w};font-size:22px;color:${w};${KUM}">${esc(n)}</div></div>`;
/** gunting kartu lalu tempel ke keranjang */
function pilahGunting(k) {
  const x = k.p.l.find(y => y.k === "pilah"); if (!x) return jodohkan(k);
  const l = acak(x.i, k.bn + 3); k.pakai.pilah = x;
  return halaman(k, "Gunting dan kelompokkan", `Gunting kartu di bawah pada garis putus-putus, lalu tempel ke keranjang yang benar.`, `<div class="f" style="justify-content:space-between;height:352px">${keranjang(k.p.w, x.a)}${keranjang("#2B3A46", x.b)}</div>
    ${gunting(34, "margin:6px 0 6px 4px")}<div class="f" style="flex-wrap:wrap;justify-content:space-between">${l.map(i => `<div class="t ptg" style="width:174px;height:${x.ar ? 150 : 132}px;margin-bottom:14px;padding:10px;font-size:${x.ar ? 48 : 16}px;line-height:1.35;font-weight:600">${teks(i[0])}</div>`).join("")}</div>${l.length < 9 && !x.ar ? kotakTulis(k.p.w, "Mana yang paling mengejutkanmu? Mengapa?", 3, 38) : kotakTulis(k.p.w, "Tulis tiga kata yang memakai salah satu huruf ini", 2, 40)}`);
}
function jodohkan(k) {
  const l = k.kata.slice(0, 7), u = acak(l, k.bn + 5); k.pakai.kata = 1;
  return halaman(k, "Jodohkan dengan garis", "Tarik garis dari kata ke artinya. Pakai warna yang berbeda untuk setiap pasangan.", l.map(([a], i) => `<div class="f" style="align-items:center;justify-content:space-between;height:${Math.floor(876 / l.length)}px"><div class="t" style="width:206px;height:70px;border-radius:35px;background:${muda(k.p.w, 0.15)};font-size:23px;color:${k.p.w};${KUM}">${a}</div><span style="width:17px;height:17px;border-radius:9px;background:${k.p.w}"></span><span style="width:96px"></span><span style="width:17px;height:17px;border-radius:9px;background:#2B3A46"></span><div class="f" style="width:300px;min-height:76px;padding:10px 16px;align-items:center;border:2.5px solid #CBD2D9;border-radius:20px;font-size:14.5px;line-height:1.4">${teks(u[i][1])}</div></div>`).join(""));
}
/** benar atau salah dengan alasan (remaja, dewasa) */
function selidik(k) {
  const l = k.lk.B; if (l.length < 4) return jodohkan(k); k.pakai.B = 1;
  return halaman(k, "Selidiki kebenarannya", "Beri tanda centang bila benar atau silang bila salah, lalu tulis alasanmu. Jangan cepat percaya sebelum kamu yakin.", l.map((q, i) => `<div class="f" style="height:${Math.floor(870 / l.length)}px;align-items:flex-start;border-bottom:2px solid ${muda(k.p.w, 0.25)};padding-top:15px"><div style="flex:none;width:60px;height:60px;border:3px solid ${k.p.w};border-radius:18px"></div><div style="flex:1;margin-left:18px"><div style="font-size:16.5px;line-height:1.42;font-weight:700">${i + 1}. ${teks(q.bk ? `${q.t}: ${q.kat}` : `${kalimatKat(q)}.`)}</div><div class="f" style="align-items:flex-end;margin-top:4px;font-size:14px"><span>Alasanku:</span><span class="g" style="flex:1;height:30px;margin-left:8px"></span></div><div class="g" style="height:34px"></div></div></div>`).join(""));
}

/** petak cari kata: { n, petak[][], letak: [[kata, x, y, dx, dy]] } */
export function buatCari(kata, n, bn) {
  let hasil = null;
  for (let c = 0; c < 60 && !hasil; c++) { const r = rng(bn + c * 97), t = isi(n, () => Array(n).fill("")), L = [];
    const semua = [...kata].sort((a, b) => b.length - a.length).every(k => { for (let i = 0; i < 160; i++) { const [dx, dy] = [[1, 0], [0, 1], [1, 1]][Math.floor(r() * 3)], x = Math.floor(r() * (n - dx * (k.length - 1))), y = Math.floor(r() * (n - dy * (k.length - 1))); if (x < 0 || y < 0 || x + dx * (k.length - 1) >= n || y + dy * (k.length - 1) >= n) continue; if ([...k].every((h, j) => !t[y + dy * j][x + dx * j] || t[y + dy * j][x + dx * j] === h)) { [...k].forEach((h, j) => { t[y + dy * j][x + dx * j] = h; }); L.push([k, x, y, dx, dy]); return true; } } return false; });
    if (semua) hasil = { n, petak: t.map(b => b.map(h => h || "AIUEOBDGKLMNPRSTHY"[Math.floor(r() * 18)])), letak: L }; }
  return hasil;
}
function gambarCari(c, s, w, kunci) {
  const g = kunci ? svg(`0 0 ${c.n * 10} ${c.n * 10}`, c.letak.map(([k, x, y, dx, dy]) => `<path d="M${x * 10 + 5} ${y * 10 + 5}l${dx * (k.length - 1) * 10} ${dy * (k.length - 1) * 10}" stroke="${muda(w, 0.4)}" stroke-width="8" stroke-linecap="round"/>`).join(""), c.n * s, c.n * s, "position:absolute;left:0;top:0") : "";
  return `<div style="position:relative;width:${c.n * s}px;height:${c.n * s}px">${g}${c.petak.map((b, y) => b.map((h, x) => `<span class="t a" style="left:${x * s}px;top:${y * s}px;width:${s}px;height:${s}px;font-size:${s * 0.56}px;${KUM}">${h}</span>`).join("")).join("")}</div>`;
}
function cariKata(k) {
  const l = k.kata.slice(0, 7), c = k.cari = buatCari(l.map(x => x[0]), 11, k.bn), s = 48;
  return halaman(k, "Buru kata tersembunyi", `Ada ${l.length} kata yang bersembunyi. Arahnya mendatar, menurun, atau miring. Lingkari kalau ketemu!`, `<div style="width:${11 * s + 28}px;height:${11 * s + 28}px;margin:0 auto 16px;padding:11px;border:3px solid ${k.p.w};border-radius:26px">${gambarCari(c, s, k.p.w)}</div>
    <div class="f" style="flex-wrap:wrap;justify-content:space-between">${l.map(([a, b]) => `<div class="f" style="width:344px;height:74px;align-items:flex-start"><span style="flex:none;width:24px;height:24px;margin-top:3px;border:3px solid ${k.p.w};border-radius:8px"></span><span style="margin-left:11px;font-size:13px;line-height:1.35"><b style="font-size:17px;color:${k.p.w};${KUM}">${a}</b><br>${teks(b)}</span></div>`).join("")}</div>`);
}
/** teka-teki silang: { letak: [[kata, x, y, menurun, no]], w, h } */
export function buatSilang(kata, bn) {
  let baik = null;
  for (let c = 0; c < 80; c++) { const t = {}, L = [], u = acak(kata, bn + c); const muatk = (k, x, y, d) => { let silang = 0; for (let i = -1; i <= k.length; i++) { const a = x + (d ? 0 : i), b = y + (d ? i : 0), v = t[a + "," + b]; if (i < 0 || i === k.length) { if (v) return 0; continue; } if (v) { if (v !== k[i]) return 0; silang++; } else { const [p, q] = d ? [[a - 1, b], [a + 1, b]] : [[a, b - 1], [a, b + 1]]; if (t[p.join()] || t[q.join()]) return 0; } } return silang; };
    const taruh = (k, x, y, d) => { [...k].forEach((h, i) => { t[(x + (d ? 0 : i)) + "," + (y + (d ? i : 0))] = h; }); L.push([k, x, y, d]); };
    taruh(u[0], 0, 0, 0); for (let put = 0; put < 2; put++) u.slice(1).forEach(k => { if (L.some(z => z[0] === k)) return; let b = null; L.forEach(([q, x, y, d]) => [...q].forEach((h, i) => [...k].forEach((g, j) => { if (g !== h) return; const X = d ? x - j : x + i, Y = d ? y + i : y - j, e = d ? 0 : 1, n = muatk(k, X, Y, e); if (n && (!b || n > b[0])) b = [n, X, Y, e]; }))); if (b) taruh(k, b[1], b[2], b[3]); });
    const xs = L.flatMap(z => [z[1], z[1] + (z[3] ? 0 : z[0].length - 1)]), ys = L.flatMap(z => [z[2], z[2] + (z[3] ? z[0].length - 1 : 0)]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, nilai = L.length * 100 - Math.max(w, h) * 3 - Math.abs(w - h);
    if (w < 17 && h < 14 && (!baik || nilai > baik.nilai)) baik = { nilai, w, h, letak: L.map(z => [z[0], z[1] - x0, z[2] - y0, z[3]]) }; }
  const awal = [...new Set(baik.letak.slice().sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(z => z[1] + "," + z[2]))]; baik.letak = baik.letak.map(z => [...z, awal.indexOf(z[1] + "," + z[2]) + 1]); return baik;
}
function gambarSilang(c, s, w, kunci) {
  const t = {}; c.letak.forEach(([k, x, y, d, no]) => [...k].forEach((h, i) => { const a = (x + (d ? 0 : i)) + "," + (y + (d ? i : 0)); t[a] = [h, (t[a] && t[a][1]) || (i ? 0 : no)]; }));
  return `<div style="position:relative;width:${c.w * s + 3}px;height:${c.h * s + 3}px;margin:0 auto">${Object.entries(t).map(([a, [h, no]]) => { const [x, y] = a.split(","); return `<div class="a t" style="left:${x * s}px;top:${y * s}px;width:${s + 3}px;height:${s + 3}px;border:3px solid ${w};background:#fff;font-size:${s * 0.55}px;${KUM}">${kunci ? h : ""}${no ? `<span class="a" style="left:3px;top:1px;font-size:${Math.max(9, s * 0.27)}px;line-height:1.1;font-family:Montserrat;font-weight:700;color:${w}">${no}</span>` : ""}</div>`; }).join("")}</div>`;
}
function silang(k) {
  const c = k.tts = buatSilang(k.kata.map(x => x[0]), k.bn), s = Math.min(56, Math.floor(690 / c.w), Math.floor(540 / c.h)), arti = Object.fromEntries(k.kata);
  return halaman(k, "Teka-teki silang", "Isi kotaknya dari petunjuk di bawah. Kalau buntu, kerjakan dulu yang berpotongan.", `<div class="t" style="height:${Math.max(480, c.h * s + 24)}px">${gambarSilang(c, s, k.p.w)}</div><div class="f" style="justify-content:space-between;margin-top:14px">${[["Mendatar", 0], ["Menurun", 1]].map(([j, d]) => `<div style="width:342px;padding:14px 18px;border-radius:22px;background:${muda(k.p.w, 0.09)}"><div class="j" style="font-size:20px">${j}</div>${c.letak.filter(z => z[3] === d).sort((a, b) => a[4] - b[4]).map(z => `<div class="f" style="margin-top:7px;font-size:14px;line-height:1.42"><b style="flex:none;width:27px">${z[4]}.</b><span>${teks(arti[z[0]])} (${z[0].length} huruf)</span></div>`).join("")}</div>`).join("")}</div>`);
}
function gambarLabirin(L, W, p, jawab) {
  const U = 40, pg = []; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { if (x < L.w - 1 && !L.buka.has(`${x},${y}>${x + 1},${y}`)) pg.push(`M${(x + 1) * U} ${y * U}v${U}`); if (y < L.h - 1 && !L.buka.has(`${x},${y}>${x},${y + 1}`)) pg.push(`M${x * U} ${(y + 1) * U}h${U}`); }
  let jl = ""; if (jawab) { const dari = { "0,0": null }, q = ["0,0"], tj = L.tuju.join(); while (q.length) { const a = q.shift(); if (a === tj) break; const [x, y] = a.split(",").map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([b, c]) => { const n = `${x + b},${y + c}`; if (L.buka.has(a + ">" + n) && !(n in dari)) { dari[n] = a; q.push(n); } }); } const j = []; for (let a = tj; a; a = dari[a]) j.push(a.split(",").map(v => v * U + U / 2).join(" ")); jl = `<path d="M${j.join("L")}" fill="none" stroke="${muda(p.w, 0.55)}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`; }
  const T = Math.round(W * L.h / L.w), sel = W / (L.w + 0.2);
  return `<div style="position:relative;width:${W}px;height:${T}px;margin:0 auto">${svg(`-4 -4 ${L.w * U + 8} ${L.h * U + 8}`, `${jl}<path d="M0 0H${L.w * U}V${L.h * U}H0z${pg.join("")}" fill="none" stroke="#1D2730" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, W, T, "position:absolute;left:0;top:0")}${gb("lebah", sel * 0.74, `position:absolute;left:${sel * 0.17}px;top:${sel * 0.17}px`)}${gb(k0(p), sel * 0.74, `position:absolute;left:${sel * (L.tuju[0] + 0.17)}px;top:${sel * (L.tuju[1] + 0.17)}px`)}</div>`;
}
const k0 = p => (p.gb === "lebah" ? "bunga" : p.gb);
function labirin(k) {
  const kecil = k.m === "balita", L = k.lab = buatLabirin(...(kecil ? [6, 6] : k.m === "anak" ? [11, 11] : [16, 15]), rng(k.bn + 11));
  return halaman(k, "Lebah mencari jalan", kecil ? "Bantu lebah sampai ke tujuannya. Ikuti jalannya dengan jari dulu, baru dengan pensil." : "Tuntun lebah sampai ke tujuannya tanpa menembus pagar. Bisa tanpa menghapus sekali pun?", `${gambarLabirin(L, k.besar || k.m === "remaja" ? 690 : 700, k.p)}<div class="f" style="margin-top:22px;padding:15px 22px;align-items:center;justify-content:space-between;border-radius:22px;background:${muda(k.p.w, 0.09)};font-size:17px;font-weight:600"><span>Bagaimana jalannya?</span>${["Gampang", "Lumayan", "Bikin pusing"].map(t => `<span class="f" style="align-items:center">${svg("0 0 40 40", `<circle cx="20" cy="20" r="17" fill="#fff" stroke="${k.p.w}" stroke-width="3"/><circle cx="14" cy="16" r="2.500"/><circle cx="26" cy="16" r="2.500"/><path d="${t === "Gampang" ? "M12 24q8 8 16 0" : t === "Lumayan" ? "M13 26h14" : "M12 28q4-6 8 0t8 0"}" fill="none" stroke="#1D2730" stroke-width="2.500" stroke-linecap="round"/>`, 40, 40)}<span style="margin-left:8px;font-size:15px">${t}</span></span>`).join("")}</div>`);
}
/** susun urutan: jalan bernomor, kartunya digunting (anak) atau ditulis (remaja, dewasa) */
function urutan(k) {
  const c = k.lk.C[0], w = k.p.w, n = c.i.length, anak = k.m === "anak", brs = Math.ceil(n / 2), T = anak ? (n > 6 ? 104 : 128) : 104; k.pakai.C = 1;
  const pos = isi(n, i => { const b = Math.floor(i / 2), kn = b % 2 ? 1 - i % 2 : i % 2; return [kn, b]; }), jalan = "M" + pos.map(([x, y]) => `${x ? 536 : 170} ${y * (T + 20) + T / 2}`).join("L");
  return halaman(k, "Susun urutannya", `${esc(c.t.replace(/^(Mana yang wajib\? )?/, ""))}. ${anak ? "Gunting kartunya, lalu tempel mengikuti jalan dari nomor 1." : "Tulis pilihan di bawah mengikuti jalan dari nomor 1."}`, `<div style="position:relative;height:${brs * (T + 20)}px">${svg(`0 0 706 ${brs * (T + 20)}`, `<path d="${jalan}" fill="none" stroke="${muda(w, 0.35)}" stroke-width="24" stroke-linejoin="round" stroke-linecap="round"/><path d="${jalan}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="12 12"/>`, 706, brs * (T + 20), "position:absolute;left:0;top:0")}
      ${pos.map(([x, y], i) => `<div class="a" style="left:${x ? 392 : 26}px;top:${y * (T + 20)}px;width:288px;height:${T}px;border:3px solid ${w};border-radius:20px;background:#fff"><span class="t a" style="left:-18px;top:-6px;width:44px;height:44px;border-radius:22px;background:${w};color:#fff;font-size:23px;${KUM}">${i + 1}</span></div>`).join("")}</div>
    ${anak ? gunting(34, "margin:8px 0 8px 4px") : `<div class="j" style="margin:14px 0 8px;font-size:20px">Pilihannya</div>`}<div class="f" style="flex-wrap:wrap;justify-content:space-between">${c.u.map(t => `<div class="t ${anak ? "ptg" : ""}" style="width:${anak ? 266 : 224}px;height:${anak ? (n > 6 ? 84 : 104) : 58}px;margin:0 ${anak ? 40 : 0}px 12px;padding:8px 12px;${anak ? "" : `border-radius:18px;background:${muda(w, 0.12)};`}font-size:${anak ? 18 : 15}px;line-height:1.3;font-weight:700">${teks(t)}</div>`).join("")}</div>${anak ? "" : kotakTulis(w, "Mengapa urutannya penting?", 3, 42)}`);
}
function petaPikiran(k) {
  const w = k.p.w, kt = [["Yang baru kuketahui", 0, 0], ["Contohnya di sekitarku", 372, 0], ["Yang masih ingin kutanyakan", 0, 548], ["Yang mulai kulakukan", 372, 548]];
  return halaman(k, "Peta pikiran", "Isi keempat awan dengan kata kunci, gambar kecil, atau panah. Tidak perlu kalimat panjang.", `<div style="position:relative;height:880px">${svg("0 0 706 880", `<path d="M353 440C300 380 200 380 170 320M353 440C410 380 500 380 540 320M353 440C300 500 200 500 170 560M353 440C410 500 500 500 540 560" fill="none" stroke="${w}" stroke-width="7" stroke-linecap="round"/>`, 706, 880, "position:absolute;left:0;top:0")}
    ${kt.map(([t, x, y]) => `<div class="a" style="left:${x}px;top:${y}px;width:334px;height:332px;padding:16px 20px;border:3.5px solid ${w};border-radius:${x ? "90px 40px 90px 46px" : "46px 90px 40px 90px"};background:#fff"><div class="j" style="font-size:19px;line-height:1.2;text-align:center">${t}</div></div>`).join("")}
    <div class="a t" style="left:183px;top:362px;width:340px;height:156px;padding:12px 20px;border-radius:78px;background:${w};color:#fff">${gb(k.p.gb, 76)}<span style="margin-left:12px;font-size:26px;line-height:1.1;${KUM}">${esc(k.p.n)}</span></div></div>`);
}
const sumberLk = p => (p.s && p.s.length ? `<div style="margin-top:14px;padding:12px 18px;border-radius:18px;background:#E9F5EE;font-size:12.5px;line-height:1.5"><b style="color:#14694A">${PENGINGAT.judul}.</b> Isi lembar ini bersumber dari ${p.s.map(x => esc(x.t)).join("; ")}. ${esc(PENGINGAT.singkat)}</div>` : "");
/** tantangan tujuh hari + pengalaman + penilaian diri */
function praktik(k) {
  const { p, besar } = k, w = p.w, t = (k.lk.D[0] || "").replace("melihat layar", "melihat lembar ini"), tanya = besar && k.m === "dewasa";
  return halaman(k, "Tantangan tujuh hari", besar ? "Kerjakan sedikit demi sedikit, tetapi teratur. Beri tanda pada hari yang berhasil." : "Kerjakan setiap hari. Kalau berhasil, warnai bintangnya!", `<div class="f" style="padding:18px 24px;align-items:center;border-radius:26px;background:${w};color:#fff">${gb(p.gb, 74, "flex:none")}<span style="margin-left:18px;font-size:22px;line-height:1.32;${KUM}">${teks(t)}</span></div>
    <div class="f" style="justify-content:space-between;margin:18px 0 16px">${["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map(h => `<div style="text-align:center;font-size:14px;font-weight:700">${bintang(92, w)}<div style="margin-top:3px">${h}</div></div>`).join("")}</div>
    ${tanya ? `<div style="padding:16px 22px 20px;border-radius:22px;background:${muda(w, 0.07)}"><div class="j" style="font-size:20px">Obrolan di meja makan</div><div class="p" style="font-size:14px">Bahas bersama keluarga, lalu tulis jawaban yang paling berkesan.</div>${["Apa yang paling sulit ketika menjalankannya?", "Siapa yang bisa menjadi teman untuk saling mengingatkan?", "Apa satu perubahan kecil untuk pekan depan?"].map(q => `<div style="margin-top:9px;font-size:15px;font-weight:700">${q}</div>${garis(1, 34)}`).join("")}</div>`
      : `<div class="f" style="justify-content:space-between"><div style="width:344px;height:350px;padding:13px 18px;border:3px solid ${w};border-radius:24px"><div class="j" style="font-size:19px">${besar ? "Sketsa momennya" : "Gambar saat kamu melakukannya"}</div></div><div style="width:344px;height:350px;padding:13px 18px;border-radius:24px;background:${muda(w, 0.07)}"><div class="j" style="font-size:19px">Ceritaku</div>${garis(6, 46)}</div></div>`}
    <div class="f" style="justify-content:space-between;margin-top:18px;font-size:14px;font-weight:600">${["Paraf guru", "Paraf orang tua", "Tanggal selesai"].map(x => `<div style="width:220px"><div class="g" style="height:46px"></div><div style="margin-top:5px;text-align:center">${x}</div></div>`).join("")}</div>${sumberLk(p)}`);
}
function mewarnai(k) {
  const w = k.p.w, [a, b] = WARNA_LK[k.p.id] || [1, 0], g = k.besar || k.m === "remaja" ? mozaik(12, 5) : LEMBAR[a][b];
  return halaman(k, k.besar || k.m === "remaja" ? "Mozaik tenang" : "Ayo mewarnai", k.besar || k.m === "remaja" ? "Warnai polanya pelan-pelan. Coba empat warna saja dan ulangi berselang-seling." : "Pilih warna kesukaanmu. Boleh berbeda dari aslinya!", `${svg("0 0 300 300", g[1].map(d => `<path d="${d}" fill="#fff" stroke="#1D2730" stroke-width="${g[1].length > 30 ? 1.1 : 2.6}" stroke-linejoin="round"/>`).join("") + (g[2] ? `<path d="${g[2]}" fill="none" stroke="#1D2730" stroke-width="2.600" stroke-linecap="round"/>` : ""), 690, 690, "margin:0 auto")}
    <div class="f" style="margin-top:20px;justify-content:space-between;align-items:center;font-size:16px;font-weight:700"><span style="width:150px">Warna yang<br>kupakai:</span>${isi(6, () => svg("0 0 60 84", `<path d="M14 26L30 4L46 26V74Q46 80 40 80H20Q14 80 14 74z" fill="#fff" stroke="${w}" stroke-width="3.500" stroke-linejoin="round"/><path d="M14 30H46" stroke="${w}" stroke-width="3.500"/>`, 72, 100)).join("")}</div>`);
}
async function cocokBayangan(k) {
  const l = k.gbr, u = acak(l, k.bn + 1), y = []; for (const n of u) y.push(await bayangan(n, 150));
  if (u.every((x, i) => x === l[i])) { u.reverse(); y.reverse(); }
  return halaman(k, "Mana bayanganku?", "Tarik garis dari gambar ke bayangannya.", l.map((n, i) => `<div class="f" style="height:216px;align-items:center;justify-content:space-between"><div class="t" style="width:200px;height:196px;border-radius:40px;background:${muda(k.p.w, 0.12)}">${gb(n, 150)}</div><span style="width:20px;height:20px;border-radius:10px;background:${k.p.w}"></span><span style="width:170px"></span><span style="width:20px;height:20px;border-radius:10px;background:#5C6670"></span><div class="t" style="width:200px;height:196px;border:4px dashed #B9C2CA;border-radius:40px">${y[i]}</div></div>`).join(""));
}
function hitung(k) {
  const jml = acak(k.m === "balita" ? [2, 3, 4, 5] : [6, 7, 8, 9], k.bn + 2), l = k.gbr.slice(0, 4); k.hit = l.map((n, i) => [n, jml[i]]);
  return halaman(k, "Ada berapa, ya?", k.m === "balita" ? "Tunjuk satu per satu sambil dihitung keras-keras. Lalu lingkari angkanya." : "Hitung dengan teliti, lalu tulis jumlahnya di kotak.", l.map((n, i) => { const s = k.m === "balita" ? 82 : 74, op = [...new Set([jml[i], jml[i] + 1, Math.max(1, jml[i] - 1)])].sort((a, b) => a - b); return `<div class="f" style="height:204px;margin-bottom:16px;padding:14px 20px;align-items:center;border-radius:34px;background:${i % 2 ? "#F4F6F8" : muda(k.p.w, 0.12)}"><div class="f" style="width:${k.m === "balita" ? 470 : 500}px;flex-wrap:wrap;align-items:center">${isi(jml[i], j => gb(n, s, `margin:${j % 2 ? 10 : 0}px 5px 0`)).join("")}</div><div style="flex:1"></div>${k.m === "balita" ? op.map(o => `<span class="t" style="width:56px;height:66px;margin-left:6px;border-radius:20px;background:#fff;font-size:38px;color:${k.p.w};${KUM}">${o}</span>`).join("") : `<div style="width:116px;height:116px;border:4px solid ${k.p.w};border-radius:28px;background:#fff"></div>`}</div>`; }).join(""));
}
function tebalkan(k) {
  const l = k.p.id === "huruf" ? [["ص", "Shad", 1], ["ق", "Qaf", 1], ["ط", "Tha", 1], ["خ", "Kha", 1]] : k.kata.slice(0, 2).map(x => [x[0], "", 0]);
  if (k.p.id === "huruf") return halaman(k, "Tebalkan hurufnya", "Ikuti titik-titiknya dari kanan. Sambil menulis, sebutkan nama hurufnya dengan suara tebal.", l.map(([a, n], i) => `<div class="f" style="height:206px;margin-bottom:14px;padding:0 18px;align-items:center;justify-content:space-between;border-radius:34px;background:${i % 2 ? "#F4F6F8" : muda(k.p.w, 0.12)}"><div style="width:120px"><div class="t" style="height:130px">${titikHuruf(a, 82, 1, k.p.w)}</div><div style="font-size:17px;font-weight:700;text-align:center">${n}</div></div>${isi(4, () => `<div class="t" style="width:128px;height:176px;overflow:hidden;border-radius:24px;background:#fff">${titikHuruf(a, 82, 1)}</div>`).join("")}</div>`).join(""));
  const baris = (a, h, kali) => { const g = a ? titikHuruf(a, h * 1.36) : ""; return `<div style="position:relative;height:${h}px;margin-bottom:14px;border-top:3px solid ${muda(k.p.w, 0.4)};border-bottom:3px solid ${muda(k.p.w, 0.4)}"><div class="a" style="left:0;top:50%;width:706px;border-top:2px dashed ${muda(k.p.w, 0.4)}"></div><div class="f a" style="left:0;top:0;width:706px;height:100%;align-items:center;justify-content:space-around">${isi(kali, () => g).join("")}</div></div>`; };
  return halaman(k, "Tebalkan katanya", "Ikuti titik-titiknya dengan pensil. Baris terakhir ditulis sendiri.", l.map(([a], i) => `<div style="margin-bottom:20px"><div class="f" style="align-items:center;margin-bottom:10px">${gb(k.p.umum ? { SAPI: "sapi", AYAM: "ayam", BUS: "bus", MOBIL: "mobil", APEL: "apel", PISANG: "pisang", BUMI: "bumi", BULAN: "bulan" }[a] || k.gbr[i] : k.gbr[i], 58)}<span class="j" style="margin-left:12px;font-size:34px">${a}</span></div>${baris(a, 130, 1)}${baris(a, 76, 2)}${baris("", 76, 1)}</div>`).join(""));
}
function hubungTitik(k) {
  const pil = k.m === "balita" ? [[2, 0], [4, 0], [5, 0]] : [[6, 22], [7, 22], [8, 24]], [no, n] = pil[k.bn % 3], [nama, t0] = TITIK[no], t = n ? pecah(t0, n) : t0;
  return halaman(k, "Sambungkan titiknya", `Mulai dari titik 1 sampai ${t.length}, lalu kembali ke 1. Gambar apa yang muncul? Warnai kalau sudah jadi!`, `<div style="position:relative;width:690px;height:690px;margin:0 auto">${t.map((p, i) => { const dx = p[0] - 50, dy = p[1] - 50, d = Math.hypot(dx, dy) || 1, x = 45 + p[0] * 6, y = 45 + p[1] * 6; return `<span class="a" style="left:${x - 8}px;top:${y - 8}px;width:16px;height:16px;border-radius:8px;background:${i ? "#1D2730" : k.p.w}"></span><span class="a t" style="left:${x + dx / d * 27 - 20}px;top:${y + dy / d * 27 - 15}px;width:40px;height:30px;font-size:21px;color:${i ? "#1D2730" : k.p.w};${KUM}">${i + 1}</span>`; }).join("")}</div><div class="f" style="margin-top:26px;align-items:flex-end;font-size:22px;color:${k.p.w};${KUM}"><span>Ini gambar</span><span class="g" style="flex:1;margin-left:14px;height:40px"></span></div>${k.kunci ? `<div style="margin-top:8px;font-size:13px">Jawaban: ${nama}</div>` : ""}`);
}
async function puzzle(k) {
  const b = k.m === "balita" ? [3, 2] : [4, 3], W = 706, H = 412, x = isi(b[0] - 1, i => `M${W * (i + 1) / b[0]} 0V${H}`), y = isi(b[1] - 1, i => `M0 ${H * (i + 1) / b[1]}H${W}`);
  return halaman(k, "Potong, acak, susun lagi", "Gunting gambar pada garis putus-putus. Acak potongannya, lalu susun dan tempel di bingkai bawah.", `<div style="position:relative;width:${W}px;height:${H}px"><img alt="" style="width:${W}px;height:${H}px" src="${await lukisAdegan(k.adegan, W, H)}">${svg(`0 0 ${W} ${H}`, `<path d="M1.500 1.500H${W - 1.5}V${H - 1.5}H1.500z${x.join("")}${y.join("")}" fill="none" stroke="#fff" stroke-width="5"/><path d="M1.500 1.500H${W - 1.5}V${H - 1.5}H1.500z${x.join("")}${y.join("")}" fill="none" stroke="#1D2730" stroke-width="2.500" stroke-dasharray="9 7"/>`, W, H, "position:absolute;left:0;top:0")}</div>${gunting(38, "margin:7px 0 7px 6px")}<div style="position:relative;width:${W}px;height:${H - 6}px;border:3px solid ${k.p.w};border-radius:4px;background:${muda(k.p.w, 0.05)}">${svg(`0 0 ${W} ${H}`, `<path d="${x.join("")}${y.join("")}" fill="none" stroke="${muda(k.p.w, 0.4)}" stroke-width="2"/>`, W - 6, H - 12, "position:absolute;left:0;top:0")}</div>`);
}
async function karang(k) {
  return halaman(k, "Buat ceritamu sendiri", "Pilih dua gambar di bawah sebagai tokohnya. Gambar tempatnya, lalu tulis ceritanya!", `<div class="f" style="justify-content:space-between;margin-bottom:16px">${k.gbr.map(n => `<div class="t" style="width:164px;height:132px;border-radius:30px;background:${muda(k.p.w, 0.13)}">${gb(n, 96)}</div>`).join("")}</div><div style="height:390px;margin-bottom:16px;padding:12px 18px;border:3px solid ${k.p.w};border-radius:26px"><div class="j" style="font-size:19px">Gambarku</div></div>${kotakTulis(k.p.w, "Pada suatu hari…", 6, 44)}`);
}

// ---------- kunci ----------
function kunci(k) {
  const w = k.p.w, kt = (j, d) => `<div style="margin-bottom:14px;padding:12px 18px;border-radius:18px;background:${muda(w, 0.08)};font-size:13.5px;line-height:${/class="ar"/.test(d) ? 2.1 : 1.55}"><div class="j" style="font-size:18px">${j}</div>${d}</div>`, a = [];
  if (k.pakai.A) a.push(kt("Pilih jawabannya", k.lk.A.map((q, i) => `${i + 1}. <b>${ABC[q.o.indexOf(q.b)]}</b> ${teks(q.b)}`).join("<br>")));
  if (k.pakai.B) a.push(kt("Selidiki kebenarannya", k.lk.B.map((q, i) => `${i + 1}. <b>${q.b ? "Benar" : "Salah"}</b>. ${teks(q.j || "")}`).join("<br>")));
  if (k.pakai.pilah) a.push(kt("Gunting dan kelompokkan", [0, 1].map(j => `<b>${esc(j ? k.pakai.pilah.b : k.pakai.pilah.a)}:</b> ${k.pakai.pilah.i.filter(x => x[1] === j).map(x => teks(x[0])).join(", ")}`).join("<br>")));
  if (k.pakai.kata) a.push(kt("Jodohkan dengan garis", k.kata.slice(0, 7).map(x => `<b>${x[0]}</b>: ${teks(x[1])}`).join("<br>")));
  if (k.pakai.C) a.push(kt("Susun urutannya", k.lk.C[0].i.map((t, i) => `${i + 1}. ${teks(t)}`).join("&nbsp;&nbsp; ")));
  if (k.hit) a.push(kt("Ada berapa, ya?", k.hit.map(([n, j]) => `${n}: <b>${j}</b>`).join("&nbsp;&nbsp; ")));
  const b = []; if (k.cari) b.push(["Kata tersembunyi", gambarCari(k.cari, 29, w, true)]); if (k.tts) { const s = Math.min(28, Math.floor(330 / k.tts.w)); b.push(["Teka-teki silang", gambarSilang(k.tts, s, w, true)]); } if (k.lab) b.push(["Jalan lebah", gambarLabirin(k.lab, 310, k.p, true)]);
  const hal = d => `<section class="h"><div class="a" style="left:44px;top:44px;width:706px"><div class="j" style="margin-bottom:16px;font-size:34px">Kunci jawaban: ${esc(k.p.n)}</div>${d}</div></section>`;
  const gbrKunci = `<div class="f" style="flex-wrap:wrap;justify-content:space-between">${b.map(([j, d]) => `<div style="width:344px;margin-bottom:26px"><div class="j" style="margin-bottom:8px;font-size:19px">${j}</div>${d}</div>`).join("")}</div>`;
  const tinggi = a.reduce((t, x) => t + 64 + 22 * (x.split("<br>").length + Math.floor(x.length / 420)), 0); if (a.length && b.length && b.length < 3 && tinggi < 590) return [hal(a.join("") + gbrKunci)];
  return [a.length ? hal(a.join("")) : "", b.length ? hal(gbrKunci) : ""].filter(Boolean);
}

/** adegan sampul sebuah topik */
export const adeganTopik = p => p.g || (p.l.find(x => x.g) || {}).g || { l: "masjid", i: [["o", "guru", 120, { pose: "tunjuk" }], ["o", "santri", 235, { balik: 1, pose: "doa" }]] };
let hurufSiap = false;
const SUSUNAN = {
  balita: () => [mewarnai, cocokBayangan, hitung, tebalkan, labirin, hubungTitik, puzzle],
  anak: k => [komik, k.lk.A.length ? pilihGanda : null, pilahGunting, cariKata, k.lk.C.length ? urutan : null, ...(k.p.id === "huruf" ? [tebalkan] : []), labirin, praktik],
  remaja: k => [komik, k.lk.A.length ? pilihGanda : null, selidik, silang, k.lk.C.length ? urutan : null, petaPikiran, praktik],
  dewasa: k => [k.lk.A.length ? pilihGanda : bacaan, selidik, silang, petaPikiran, mewarnai, praktik],
  anakUmum: () => [cariKata, hitung, labirin, hubungTitik, puzzle, mewarnai, karang],
};
/** nama halaman tanpa membuatnya (untuk layar) */
export const jumlahHalaman = (p, m, lk) => SUSUNAN[p.umum && m !== "balita" ? "anakUmum" : m]({ p, lk: lk || { A: [], C: [] } }).filter(Boolean).length + 1;
/** dokumen lembar kerja: { html, n } ; lk = lembarKerja(p) */
export async function dokumenCetak(p, m, lk, denganKunci) {
  const huruf = new URL("huruf/baloo-700.woff2?v=1", location.href).href, lpmq = new URL("quran/lpmq.woff2", location.href).href;
  // teks digambar di kanvas halaman ini, jadi hurufnya juga harus siap di sini (bukan hanya di dokumen lembar kerja)
  if (!hurufSiap) { hurufSiap = true; await Promise.all([["Baloo", huruf, "700"], ["LPMQ", lpmq, "400"]].map(([n, u, weight]) => new FontFace(n, `url("${u}")`, { weight }).load().then(f => document.fonts.add(f)))).catch(() => { hurufSiap = false; }); }
  await Promise.all(["400", "600", "700"].map(b => document.fonts.load(b + " 15px Montserrat"))).catch(() => { });
  const g = adeganTopik(p), bn = benih(p.id + m);
  const k = { p, m, lk: lk || { A: [], B: [], C: [], D: [] }, kunci: denganKunci, bn, geser: bn % 7, no: 0, daftar: [], pakai: {}, besar: m === "dewasa", adegan: g, kata: p.kata || KATA_LK[p.id], gbr: p.gbr || GBR_LK[p.id] };
  const hal = []; for (const f of SUSUNAN[p.umum && m !== "balita" ? "anakUmum" : m](k)) if (f) hal.push(await f(k));
  hal.unshift(await sampul(k)); if (denganKunci) hal.push(...kunci(k));
  return { n: hal.length, html: `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>@font-face{font-family:Baloo;font-weight:700;src:url("${huruf}") format("woff2")}@font-face{font-family:LPMQ;src:url("${lpmq}") format("woff2")}${gayaDok(p.w)}</style></head><body>${hal.join("")}</body></html>` };
}
