// v11.3 Games Islami, bagian gerak jari: Jalan berliku, Tangkap buah, Beri makan, Puzzle, Kartu kembar, Cari benda, Pecah balon.
// Semua bisa dimainkan dengan satu jari; yang diseret juga bisa cukup diketuk (benda, lalu tujuannya).
import { useState, useEffect, useRef } from "preact/hooks";
import { html } from "./ui.js";
import { Gb, alamatGambar } from "./kuis_rupa.js";
import { bunyi, bicara } from "./kuis_suara.js";
import { getar } from "./kuis_dasar.js";
import { Adegan } from "./adegan.js";
import { KEMBAR } from "./kuis_balita.js";

const urut = (n, f) => Array.from({ length: n }, (_, i) => f(i)), kd = (k, ...v) => v[Math.min(v.length, Math.max(1, k)) - 1];

// ---------- Jalan berliku ----------
export function buatLabirin(w, h, r) {
  const buka = new Set(), lihat = new Set(["0,0"]), tumpuk = [[0, 0]], jauh = { "0,0": 0 }; // jalan yang terbuka: "x,y>x2,y2"
  while (tumpuk.length) { const [x, y] = tumpuk[tumpuk.length - 1], t = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !lihat.has(a + "," + b)); if (!t.length) { tumpuk.pop(); continue; }
    const c = t[Math.floor(r() * t.length)], s = c.join(); lihat.add(s); jauh[s] = tumpuk.length; buka.add(`${x},${y}>${s}`); buka.add(`${s}>${x},${y}`); tumpuk.push(c); }
  const tuju = Object.keys(jauh).filter(s => { const [x, y] = s.split(",").map(Number); return x === w - 1 || y === h - 1; }).sort((a, b) => jauh[b] - jauh[a])[0].split(",").map(Number);
  return { w, h, buka, tuju };
}
function Labirin({ q, ok, benar }) {
  const [j, setJ] = useState([[0, 0]]), kk = useRef(null), jr = useRef(j), { w, h, buka, tuju } = q, U = 40;
  const ke = (x, y) => { // jalur mengikuti jari petak demi petak; mundur memendekkan jalur
    let l = jr.current; for (let c = 0; c < 12; c++) { const [a, b] = l[l.length - 1]; if (a === x && b === y) break; const lalu = l.findIndex(p => p[0] === x && p[1] === y); if (lalu >= 0) { l = l.slice(0, lalu + 1); break; }
      const dx = Math.sign(x - a), dy = Math.sign(y - b), pil = (Math.abs(x - a) >= Math.abs(y - b) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]]).filter(([p, q2]) => (p || q2) && buka.has(`${a},${b}>${a + p},${b + q2}`)); if (!pil.length) break;
      const n = [a + pil[0][0], b + pil[0][1]], ada = l.findIndex(p => p[0] === n[0] && p[1] === n[1]); l = ada >= 0 ? l.slice(0, ada + 1) : [...l, n]; }
    if (l === jr.current) return; jr.current = l; setJ(l); if (l.length % 2) bunyi("petik", 1 + (l.length >> 1) % 6); const z = l[l.length - 1]; if (z[0] === tuju[0] && z[1] === tuju[1]) benar("Lebah sampai ke bunga!", 2500);
  };
  const jari = e => { if (ok) return; const b = kk.current.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * w), y = Math.floor((e.clientY - b.top) / b.height * h); if (x >= 0 && y >= 0 && x < w && y < h) ke(x, y); };
  const papan = e => { const a = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!a || ok) return; e.preventDefault(); const z = jr.current[jr.current.length - 1]; if (buka.has(`${z.join()}>${z[0] + a[0]},${z[1] + a[1]}`)) ke(z[0] + a[0], z[1] + a[1]); };
  const pagar = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x < w - 1 && !buka.has(`${x},${y}>${x + 1},${y}`)) pagar.push(`M${(x + 1) * U} ${y * U}v${U}`); if (y < h - 1 && !buka.has(`${x},${y}>${x},${y + 1}`)) pagar.push(`M${x * U} ${(y + 1) * U}h${U}`); }
  const z = j[j.length - 1], t = p => `${p[0] * U + U / 2} ${p[1] * U + U / 2}`;
  return html`<div class="gi-lab" style=${`aspect-ratio:${w}/${h};--r:${w / h}`} ref=${kk} tabindex="0" role="application" aria-label="Labirin. Seret lebah ke bunga, atau pakai tombol panah." onKeyDown=${papan} onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } jari(e); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") jari(e); }}>
    <svg viewBox=${`-4 -4 ${w * U + 8} ${h * U + 8}`} aria-hidden="true"><rect class="lt" x="-4" y="-4" width=${w * U + 8} height=${h * U + 8} rx="10" />${urut(Math.min(14, w * 2), i => html`<circle key=${i} class="rp" cx=${((i * 67) % (w * 10)) / 10 * U + 7} cy=${((i * 43) % (h * 10)) / 10 * U + 9} r=${1.6 + (i % 3) * .5} fill=${["#F6C945", "#fff", "#F29BB4"][i % 3]} />`)}<path class="jl" d=${"M" + j.map(t).join("L")} /><path class="pg" d=${`M0 0H${w * U}V${h * U}H0z` + pagar.join("")} /><image href=${alamatGambar("bunga")} x=${tuju[0] * U + 4} y=${tuju[1] * U + 4} width=${U - 8} height=${U - 8} /><image class="lb" href=${alamatGambar("lebah")} x=${z[0] * U + 3} y=${z[1] * U + 3} width=${U - 6} height=${U - 6} /></svg></div>`;
}

// ---------- Puzzle ----------
const LUKIS = [{ l: "jalan", i: [["o", "adik", 120, { pose: "sapa" }], ["o", "teman", 230, { balik: 1 }]] }, { l: "masjid", i: [["o", "ayah", 120, {}], ["o", "adik", 210, { balik: 1 }]] }, { l: "pasar", i: [["o", "ibu", 110, { pose: "ulur" }], ["o", "kakek", 250, { balik: 1 }]] }, { l: "makan", i: [["o", "ibu", 80, {}], ["o", "adik", 280, { balik: 1 }]] }, { l: "sekolah", i: [["o", "guru", 90, { pose: "tunjuk" }], ["o", "teman", 270, { balik: 1 }]] }, { l: "dapur", i: [["o", "kakak", 130, { pose: "tunjuk" }], ["o", "adik", 220, { balik: 1, pose: "sapa" }]] }, { l: "halaqah", i: [["o", "musyrif", 100, { pose: "duduk" }], ["o", "santri", 230, { balik: 1, pose: "duduk" }]] }];
function Puzzle({ q, ok, benar }) {
  const [p, setP] = useState(q.p), [pilih, setPilih] = useState(-1), n = q.x * q.y;
  const ketuk = i => { if (ok) return; if (pilih < 0) { bunyi("ketuk"); setPilih(i); return; } if (pilih === i) { setPilih(-1); return; } const b = [...p]; [b[pilih], b[i]] = [b[i], b[pilih]]; setP(b); setPilih(-1); getar(10); const pas = b[i] === i || b[pilih] === pilih; bunyi(pas ? "kata" : "geser", b.filter((v, j) => v === j).length % 8); if (b.every((v, j) => v === j)) benar("Pas! Gambarnya utuh lagi.", 2700); };
  return html`${q.contoh ? html`<div class="gi-contoh"><${Adegan} g=${q.g} /></div>` : null}<div class=${"gi-puzzle" + (ok ? " jadi" : "")} style=${`--x:${q.x};--y:${q.y}`}>${urut(n, i => { const v = p[i]; return html`<button type="button" key=${i} class=${(pilih === i ? "pilih" : "") + (v === i ? " pas" : "")} aria-label=${`Kotak ${i + 1}, potongan ${v + 1}`} aria-pressed=${pilih === i} onClick=${() => ketuk(i)}><span style=${`left:${-(v % q.x) * 100}%;top:${-Math.floor(v / q.x) * 100}%`}><${Adegan} g=${q.g} /></span></button>`; })}</div>
    <p class="gi-ket">${ok ? "Gambarnya sudah utuh" : pilih < 0 ? "Ketuk satu potongan, lalu ketuk tempatnya" : "Sekarang ketuk tempat tujuannya"}</p>`;
}

// ---------- Kartu kembar ----------
function Kembar({ q, ok, benar, coba }) {
  const [buka, setBuka] = useState([]), [jadi, setJadi] = useState([]), pernah = useRef(new Set()), jd = useRef(0); useEffect(() => () => clearTimeout(jd.current), []);
  const ketuk = i => { if (ok || buka.length > 1 || buka.includes(i) || jadi.includes(i)) return; bunyi("kartu"); const b = [...buka, i]; setBuka(b); if (b.length < 2) return;
    if (q.l[b[0]] === q.l[b[1]]) { const j = [...jadi, ...b]; setJadi(j); setBuka([]); getar(12); bunyi("benar", Math.min(5, j.length / 2)); if (j.length === q.l.length) benar("Hebat, semua ketemu.", 2300); else if (j.length === 2) bicara("Sama."); }
    else { if (b.every(x => pernah.current.has(x)) && pernah.current.size > q.l.length * 0.8) coba("k" + Date.now()); jd.current = setTimeout(() => setBuka([]), 850); } b.forEach(x => pernah.current.add(x)); };
  return html`<div class="qb-kartu gi-kembar" style=${`--n:${q.x};--b:${Math.ceil(q.l.length / q.x)}`}>${q.l.map((n, i) => { const b = buka.includes(i) || jadi.includes(i); return html`<button type="button" key=${i} class=${(b ? "buka" : "") + (jadi.includes(i) ? " jadi" : "")} aria-label=${b ? n : `Kartu ${i + 1}, tertutup`} onClick=${() => ketuk(i)}><span class="blk" aria-hidden="true"><svg viewBox="0 0 24 24" width="44%"><path d="M12 2l2.900 4.100L20 5l-1.100 5L23 12l-4.100 2 1.100 5-5.100-1.100L12 22l-2.900-4.100L4 19l1.100-5L1 12l4.100-2L4 5l5.100 1.100z" fill="#fff" opacity=".55" /></svg></span><span class="dpn"><${Gb} n=${n} /></span></button>`; })}</div>`;
}

// ---------- Cari benda ----------
const SEMUA = ["apel", "pisang", "anggur", "bola", "buku", "kunci", "sepatu", "payung", "jam", "lampu", "roti", "pensil", "tas", "kursi", "mobil", "roket", "kucing", "kelinci", "ayam", "ikan", "katak", "kura", "siput", "kupu", "lebah", "bunga", "daun", "bintang", "balon", "bus", "perahu", "sepeda", "telur", "madu", "wortel", "jagung"].filter(x => x !== "daun");
function Cari({ q, ok, benar, coba, salah }) {
  const [ketemu, setKetemu] = useState([]);
  const ketuk = i => { if (ok || ketemu.includes(i)) return; const n = q.l[i].n; if (!q.t.includes(n)) return coba(i); const k = [...ketemu, i]; setKetemu(k); bunyi("kata", k.length); getar(12); if (k.length === q.jml) benar("", 2200); else bicara("Ketemu!"); };
  return html`<div class="gi-daftar">${q.t.map(n => { const s = q.l.map((x, i) => [x.n, i]).filter(x => x[0] === n), d = s.filter(x => ketemu.includes(x[1])).length; return html`<span key=${n} class=${d === s.length ? "ok" : ""}><${Gb} n=${n} /><b>${d}/${s.length}</b></span>`; })}</div>
    <div class="gi-cari" style=${`--n:${q.x};--b:${Math.ceil(q.l.length / q.x)}`}>${q.l.map((o, i) => html`<button type="button" key=${i} class=${(ketemu.includes(i) ? "ketemu" : "") + (salah.includes(i) ? " kena" : "")} aria-label=${o.n} style=${`--p:${o.p}`} onClick=${() => ketuk(i)}><span style=${`transform:translate(${o.dx}%,${o.dy}%) rotate(${o.p}deg) scale(${o.s})`}><${Gb} n=${o.n} /></span></button>`)}</div>`;
}

export const GERAK = {
  labirin: { Isi: Labirin, buat: (k, r) => { const [w, h] = kd(k, [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 9], [9, 11], [10, 13], [12, 15]); return urut(k < 5 ? 3 : 2, () => buatLabirin(w, h, r)); } },
  puzzle: { Isi: Puzzle, buat: (k, r, ak) => { const [x, y] = kd(k, [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5]); return ak(LUKIS).slice(0, k < 4 ? 2 : 1).map(g => { let p; do p = ak(urut(x * y, i => i)); while (p.some((v, i) => v === i) && x * y > 3 || p.every((v, i) => v === i)); return { g, x, y, p, contoh: k < 7 && x * y > 2 }; }); } },
  kembar: { Isi: Kembar, buat: (k, r, ak) => { const n = kd(k, 2, 3, 4, 6, 6, 8, 8, 10, 12), x = kd(k, 2, 3, 4, 4, 4, 4, 4, 4, 4); return urut(k < 3 ? 2 : 1, () => ({ x, l: ak(ak([...KEMBAR, "kelinci", "bunga", "roket", "payung"]).slice(0, n).flatMap(v => [v, v])) })); } },
  cari: { Isi: Cari, buat: (k, r, ak) => { const x = kd(k, 3, 3, 4, 4, 5, 5, 6, 6, 6), y = kd(k, 3, 4, 4, 5, 6, 7, 7, 8, 9), nt = kd(k, 1, 2, 2, 3, 3, 4, 4, 5, 5); return urut(2, () => { const s = ak(SEMUA), t = s.slice(0, nt), jml = kd(k, 3, 4, 5, 6, 7, 8, 9, 10, 10), isi = [...urut(jml, i => t[i % nt])], sisa = s.slice(nt, nt + kd(k, 4, 6, 9, 12, 14, 18, 22, 26, 30)); while (isi.length < x * y) isi.push(sisa[Math.floor(r() * sisa.length)]); return { x, t, jml, l: ak(isi).map(n => ({ n, dx: Math.round((r() - 0.5) * 24), dy: Math.round((r() - 0.5) * 24), p: Math.round((r() - 0.5) * 70), s: (0.8 + r() * 0.35).toFixed(2) })) }; }); } },
};
