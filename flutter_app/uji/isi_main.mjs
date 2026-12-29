// Isi permainan Games Islami tiap mode (Siapa aku, Cuaca hati, Tebak kata, Warung, dan lainnya) dan bahan menggambarnya untuk HP. Persis dari src/gi_isi.js, gi_gambar.js, dan gi_rupa_gambar.js.
import fs from "node:fs";
import path from "node:path";

/** path SVG apa pun menjadi perintah mutlak M L Q C Z saja; lengkung A menjadi C */
export function ringkas(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) || [], k = [], f = v => +v.toFixed(1); let i = 0, bl = "", x = 0, y = 0, x0 = 0, y0 = 0, qx = null, qy = null, cx = null, cy = null; const n = () => +t[i++];
  const lengkung = (r1, r2, putar, besar, arah, ex, ey) => {
    if (x === ex && y === ey) return; const ph = putar * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph), dx = (x - ex) / 2, dy = (y - ey) / 2, a = c * dx + s * dy, b = -s * dx + c * dy; r1 = Math.abs(r1); r2 = Math.abs(r2);
    const l = a * a / (r1 * r1) + b * b / (r2 * r2); if (l > 1) { r1 *= Math.sqrt(l); r2 *= Math.sqrt(l); }
    const u = r1 * r1 * r2 * r2 - r1 * r1 * b * b - r2 * r2 * a * a, z = (besar === arah ? -1 : 1) * Math.sqrt(Math.max(0, u / (r1 * r1 * b * b + r2 * r2 * a * a))), cxp = z * r1 * b / r2, cyp = -z * r2 * a / r1, px = c * cxp - s * cyp + (x + ex) / 2, py = s * cxp + c * cyp + (y + ey) / 2;
    const t1 = Math.atan2((b - cyp) / r2, (a - cxp) / r1); let dt = Math.atan2((-b - cyp) / r2, (-a - cxp) / r1) - t1; if (arah && dt < 0) dt += 2 * Math.PI; if (!arah && dt > 0) dt -= 2 * Math.PI;
    const m = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6), h = dt / m, w = 4 / 3 * Math.tan(h / 4), tt = v => [px + r1 * Math.cos(v) * c - r2 * Math.sin(v) * s, py + r1 * Math.cos(v) * s + r2 * Math.sin(v) * c], g = v => [-r1 * Math.sin(v) * c - r2 * Math.cos(v) * s, -r1 * Math.sin(v) * s + r2 * Math.cos(v) * c];
    for (let j = 0; j < m; j++) { const A = t1 + j * h, B = A + h, [p1, p2] = tt(A), [q1, q2] = tt(B), [d1, d2] = g(A), [e1, e2] = g(B); k.push("C", f(p1 + w * d1), f(p2 + w * d2), f(q1 - w * e1), f(q2 - w * e2), f(q1), f(q2)); }
  };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) bl = t[i++]; else if (bl === "M") bl = "L"; else if (bl === "m") bl = "l";
    const B = bl.toUpperCase(), r = bl !== B, X = () => n() + (r ? x : 0), Y = () => n() + (r ? y : 0); let q = null, c = null;
    if (B === "M") { x = X(); y = Y(); x0 = x; y0 = y; k.push("M", f(x), f(y)); }
    else if (B === "L") { const a = X(), b = Y(); x = a; y = b; k.push("L", f(x), f(y)); }
    else if (B === "H") { x = X(); k.push("L", f(x), f(y)); }
    else if (B === "V") { y = Y(); k.push("L", f(x), f(y)); }
    else if (B === "Q" || B === "T") { const a = B === "Q" ? X() : qx === null ? x : 2 * x - qx, b = B === "Q" ? Y() : qy === null ? y : 2 * y - qy, e = X(), g = Y(); k.push("Q", f(a), f(b), f(e), f(g)); q = [a, b]; x = e; y = g; }
    else if (B === "C" || B === "S") { const a = B === "C" ? X() : cx === null ? x : 2 * x - cx, b = B === "C" ? Y() : cy === null ? y : 2 * y - cy, e = X(), g = Y(), u = X(), v = Y(); k.push("C", f(a), f(b), f(e), f(g), f(u), f(v)); c = [e, g]; x = u; y = v; }
    else if (B === "A") { const r1 = n(), r2 = n(), p = n(), b = n(), w = n(), e = X(), g = Y(); lengkung(r1, r2, p, !!b, !!w, e, g); x = e; y = g; }
    else if (B === "Z") { k.push("Z"); x = x0; y = y0; }
    else throw new Error("path " + bl + " di " + d.slice(0, 60));
    [qx, qy] = q || [null, null]; [cx, cy] = c || [null, null];
  }
  return k.join(" ");
}

export async function isiMain({ akar, muat, tulis }) {
  const G = await muat("gi_isi"), { HURUF } = await muat("buku_peta"), R = await muat("gi_rupa_gambar"), t = fs.readFileSync(path.join(akar, "src", "gi_gambar.js"), "utf8");
  const { MAIN, RUANG, SIAPA, CUACA, HATI, APUNG, MAKAN, KATA, TEBAKKATA, BARANG, CAMPURAN, TITIK, IDE, ABJAD } = G;
  // lembar mewarnai dan mozaik ditulis di dalam berkas layar web; hanya bagian datanya yang diambil
  const potong = (a, z) => { const i = t.indexOf(a), j = t.indexOf(z, i); if (i < 0 || j < 0) throw new Error("gi_gambar.js berubah: " + a); return t.slice(i, j); };
  const [LEMBAR, mozaik] = (0, eval)(`(() => { const urut = (n, f) => Array.from({ length: n }, (_, i) => f(i)); ${potong("const L = (x, y, r)", "// tiap lembar")} ${potong("const LEMBAR = [", "/** mozaik")} ${potong("function mozaik(", "const MOTIF")} return [LEMBAR, mozaik]; })()`);
  // [nama, daerah, garis hiasan, kelompok gerak [macam, dari, sampai, x, y, garis]]
  const lembar = ([n, d, g, k]) => [n, d.map(ringkas), ringkas(g || ""), k ? k.map(([a, b, c, x, y, z]) => [a || "", b, c, x || 0, y || 0, ringkas(z || "")]) : null];
  const isi = {
    main: MAIN, ruang: RUANG, siapa: SIAPA, cuaca: CUACA, hati: HATI, apung: APUNG, makan: MAKAN, kata: KATA, tebakkata: TEBAKKATA, barang: BARANG, campuran: CAMPURAN, titik: TITIK, ide: IDE, abjad: ABJAD, huruf: [...new Set(HURUF.map(h => h.ar))].filter(x => x.length === 1),
    lembar: LEMBAR.map(l => l.map(lembar)), pandang: R.PEMANDANGAN.map(lembar), mozaik: [[8, 4], [10, 4], [12, 5], [16, 6]].map(a => lembar(mozaik(...a))),
    langkah: R.LANGKAH.map(([n, tk, l]) => [n, tk, l.map(x => x.map(ringkas))]), kaligrafi: R.KALIGRAFI, kertas: R.KERTAS,
  };
  return { byte: tulis("main", isi), main: MAIN.length };
}
