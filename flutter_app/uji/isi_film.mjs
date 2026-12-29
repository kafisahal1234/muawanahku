// Film pendek Games Islami untuk HP: naskah dari src/film_isi.js dan src/sirah.js, lukisan bergerak dari src/gi_film.js.
// Lukisannya (SVG beranimasi CSS) diubah menjadi pohon bentuk sederhana yang dilukis dan digerakkan lib/film.dart.
import fs from "node:fs";
import path from "node:path";
import { ringkas } from "./isi_main.mjs";

/** htm kecil: templat html`` menjadi pohon {t, p, c}; komponen langsung dijalankan */
function html(s, ...v) {
  const x = s.reduce((a, b, i) => a + (i ? `\u0001${i - 1}\u0002` : "") + b, ""); let i = 0; const nilai = a => { const m = /^\u0001(\d+)\u0002$/.exec(a); return m ? v[+m[1]] : a.replace(/\u0001(\d+)\u0002/g, (_, n) => v[+n]); };
  const anak = () => { const c = []; while (i < x.length) { if (x.startsWith("</", i)) { i = x.indexOf(">", i) + 1; return c; } if (x[i] === "<") { c.push(tag()); continue; } const m = /^\u0001(\d+)\u0002/.exec(x.slice(i, i + 8)); if (m) { c.push(v[+m[1]]); i += m[0].length; continue; } let j = i; while (j < x.length && x[j] !== "<" && x[j] !== "\u0001") j++; const t = x.slice(i, j); if (t.trim()) c.push(t); i = j; } return c; };
  const tag = () => { const m = /^<([^\s/>]+)/.exec(x.slice(i)); i += m[0].length; const nm = nilai(m[1]), p = {}; let tutup = false;
    for (;;) { while (/\s/.test(x[i])) i++; if (x.startsWith("/>", i)) { i += 2; tutup = true; break; } if (x[i] === ">") { i++; break; } const a = /^([^\s=/>]+)(?:=(?:"([^"]*)"|([^\s>]*?(?=\s|\/>|>))))?/.exec(x.slice(i)); i += a[0].length; p[a[1]] = a[2] !== undefined ? nilai(a[2]) : a[3] !== undefined ? nilai(a[3]) : true; }
    const c = tutup ? [] : anak(); return typeof nm === "function" ? nm({ ...p, children: c }) : { t: nm, p, c }; };
  const h = anak(); return h.length === 1 ? h[0] : h;
}

const f1 = v => +(+v).toFixed(1), rata = x => (Array.isArray(x) ? x.flatMap(rata) : x === null || x === undefined || x === false || x === "" ? [] : [x]);
const kali = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const matriks = t => { let m = [1, 0, 0, 1, 0, 0]; for (const [, n, a] of (t || "").matchAll(/(\w+)\(([^)]*)\)/g)) { const [p, q, r] = a.trim().split(/[\s,]+/).map(Number); if (n === "translate") m = kali(m, [1, 0, 0, 1, p, q || 0]); else if (n === "scale") m = kali(m, [p, 0, 0, q ?? p, 0, 0]); else if (n === "rotate") { const s = p * Math.PI / 180, c = Math.cos(s), i = Math.sin(s); if (q !== undefined) m = kali(m, [1, 0, 0, 1, q, r]); m = kali(m, [c, i, -i, c, 0, 0]); if (q !== undefined) m = kali(m, [1, 0, 0, 1, -q, -r]); } else throw new Error("transform " + n); } return m; };
const titik = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const gabung = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const lingkar = (x, y, a, b) => `M${x - a} ${y}A${a} ${b} 0 1 0 ${x + a} ${y}A${a} ${b} 0 1 0 ${x - a} ${y}Z`;
const bundar = (x, y, w, h, r) => (r ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`);
const warisan = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray"];

/** simpul → bentuk: ["p", d, isi, garis, tebal, pekat, putus, bulat] · ["g", gambar, x, y, s] · ["a", adegan] · ["t", teks, x, y] · {k gerak, i urutan, h, m matriks, o pekat, j jepit, b kotak, c anak} */
function ubah(x, w, jepit) {
  const { t, p, c } = x, n = k => +(p[k] ?? 0), m = p.transform ? matriks(p.transform) : null, g = {}; for (const k of warisan) g[k] = p[k] ?? w[k]; let isi = null, kotak = null;
  if (t === "clipPath") { jepit["#" + p.id] = ubah(rata(c)[0], {}, jepit)[0]; return null; }
  if (t === "g" || t === "svg") { const l = rata(c).map(y => ubah(y, g, jepit)).filter(Boolean); isi = l.map(y => y[0]); kotak = l.reduce((a, y) => gabung(a, y[1]), null); }
  else if (t === "image") { const [a, b, s] = [n("x"), n("y"), n("width")]; if (p.href[0] === "@") { isi = ["a", p.href.slice(1)]; kotak = [0, 0, 360, 210]; } else { isi = ["g", p.href.slice(1), f1(a), f1(b), f1(s)]; kotak = [a, b, a + s, b + s]; } }
  else if (t === "text") { isi = ["t", rata(c).join("").trim(), n("x"), n("y")]; kotak = [n("x"), n("y") - 14, n("x") + 40, n("y")]; }
  else { const d = t === "path" ? p.d : t === "circle" ? lingkar(n("cx"), n("cy"), n("r"), n("r")) : t === "ellipse" ? lingkar(n("cx"), n("cy"), n("rx"), n("ry")) : t === "rect" ? bundar(n("x"), n("y"), n("width"), n("height"), n("rx")) : null; if (d === null) throw new Error("bentuk " + t); const r = ringkas(d); isi = ["p", r, g.fill === "none" ? "" : g.fill || "#000", g.stroke === "none" ? "" : g.stroke || "", +(g["stroke-width"] || 1), 1, g["stroke-dasharray"] || "", g["stroke-linecap"] === "round" ? 1 : 0];
    const a = r.split(" ").filter(y => !/[A-Z]/.test(y)).map(Number); for (let j = 0; j < a.length; j += 2) kotak = gabung(kotak, [a[j], a[j + 1], a[j], a[j + 1]]); }
  const k = String(p.class || "").split(" ").filter(y => y.startsWith("fa-") || ["ru", "by", "b", "c", "naik", "jalan", "makan"].includes(y)).join(" "), o = +(p.opacity ?? 1), cp = p["clip-path"] && jepit[/\(([^)]*)\)/.exec(p["clip-path"])[1]];
  if (t !== "g" && !k && !m && !cp) { if (isi[0] === "p") isi[5] = o; return [isi, kotak]; }
  const h = { c: t === "g" || t === "svg" ? isi : [isi] }, st = String(p.style || ""), i = /--i:(-?\d+)/.exec(st), tg = /--h:(\d+)/.exec(st);
  if (k) { h.k = k; h.b = (kotak || [0, 0, 0, 0]).map(f1); } if (i) h.i = +i[1]; if (tg) h.h = +tg[1]; if (m) h.m = m.map(y => +y.toFixed(4)); if (o !== 1) h.o = o; if (cp) h.j = cp[1];
  if (m && kotak) { const [a, b, e, d] = kotak, l = [[a, b], [e, b], [a, d], [e, d]].map(y => titik(m, ...y)); kotak = [Math.min(...l.map(y => y[0])), Math.min(...l.map(y => y[1])), Math.max(...l.map(y => y[0])), Math.max(...l.map(y => y[1]))]; }
  return [h, kotak];
}

export async function isiFilm({ akar, muat, tulis }) {
  const { FILM } = await muat("film_isi"), t = fs.readFileSync(path.join(akar, "src", "gi_film.js"), "utf8"), i = t.indexOf("const kali ="), j = t.indexOf("const Lukisan ="); if (i < 0 || j < 0) throw new Error("gi_film.js berubah");
  const LUKIS = new Function("html", "alamatGambar", "alamatAdegan", `${t.slice(i, j)}; return LUKIS;`)(html, n => "#" + n, n => "@" + n), lukis = {};
  for (const k of Object.keys(LUKIS)) { const jepit = {}; lukis[k] = rata(LUKIS[k]({})).map(x => ubah(x, {}, jepit)).filter(Boolean).map(x => x[0]); }
  const film = FILM.map(f => ({ ...f, buka: undefined, bk: f.buka ? [f.buka[0], f.buka[1], f.buka[2]] : undefined, ad: f.ad.map(([g, k, s]) => (s ? [g, k, s] : [g, k])) }));
  for (const f of film) for (const [g] of f.ad) if (typeof g === "string" && !lukis[g] && !/^[a-zA-Z]+$/.test(g)) throw new Error("lukisan " + g);
  return { byte: tulis("film", { film, lukis }), film: film.length, lukis: Object.keys(lukis).length };
}
