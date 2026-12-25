// Menulis dengan jari: huruf, angka, atau satu kata diisi tinta sampai hampir penuh. Dipakai Games Islami dan Petualangan.
import { useState, useEffect, useRef } from "preact/hooks";
import { html } from "./ui.js";
import { bunyi } from "./kuis_suara.js";
import { Gb } from "./kuis_rupa.js";

export const TINTA = [["pelangi", ["#E5493B", "#F59A2F", "#F2C230", "#4FB04A", "#2F8FD0", "#8A4FB8"]], ["api", ["#FFC93C", "#F2711C", "#D8293A"]], ["laut", ["#35C6C0", "#2B86D9", "#3B4BC0"]], ["hutan", ["#A7D129", "#3FA34D", "#13705A"]], ["permen", ["#FF8FB8", "#D65DB1", "#845EC2"]]];
/** q = {a teks, lt 1 huruf latin, kata ucapan, gb gambar}; jadi(kanvas) dipanggil saat selesai */
export function IsiTulis({ q, ok, benar, jadi }) {
  const S = 300, L = q.a.length > 2 && q.lt ? 540 : 300, kv = useRef(null), st = useRef(null), [isi, setIsi] = useState(0), [tn, setTn] = useState(0), kilau = useRef(null), tk = useRef(tn); tk.current = tn;
  const kanvas = () => { const c = document.createElement("canvas"); c.width = L; c.height = S; return c; };
  useEffect(() => { let mati = false; const c = kv.current; if (!c) return; c.width = L; c.height = S; setIsi(0);
    const siap = () => { if (mati) return; const m = kanvas(), y = m.getContext("2d", { willReadFrequently: true }); let u = 210; y.direction = q.lt ? "ltr" : "rtl"; y.textAlign = "center"; y.textBaseline = "alphabetic";
      const ukur = () => { y.font = q.lt ? `700 ${u}px Baloo, Inter, sans-serif` : `${u}px LPMQ, Amiri, serif`; return y.measureText(q.a); }; let k = ukur(); const t = () => k.actualBoundingBoxAscent + k.actualBoundingBoxDescent, l = () => k.actualBoundingBoxLeft + k.actualBoundingBoxRight; u = Math.min(420, u * Math.min(230 / t(), (L - 60) / l())); k = ukur();
      const px = L / 2 + (k.actualBoundingBoxLeft - k.actualBoundingBoxRight) / 2, py = S / 2 + (k.actualBoundingBoxAscent - k.actualBoundingBoxDescent) / 2; y.fillStyle = "#000"; y.strokeStyle = "#000"; y.lineWidth = 9; y.lineJoin = "round"; y.fillText(q.a, px, py); y.strokeText(q.a, px, py);
      const d = y.getImageData(0, 0, L, S).data, titik = []; for (let j = 4; j < S; j += 6) for (let i = 4; i < L; i += 6) if (d[(j * L + i) * 4 + 3] > 120) titik.push([i, j, 0]);
      st.current = { m, titik, x: c.getContext("2d"), cat: kanvas(), kena: 0, lalu: null, bunyi: 0 }; gambar(); };
    if (document.fonts && document.fonts.load) document.fonts.load(q.lt ? "700 80px Baloo" : "80px LPMQ", q.a).then(siap, siap); else siap(); return () => { mati = true; }; }, [q.a]);
  const warnai = (ctx, m, w) => { const t = kanvas(), y = t.getContext("2d"); y.drawImage(m, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = w; y.fillRect(0, 0, L, S); ctx.drawImage(t, 0, 0); };
  const tinta = y => { const w = TINTA[tk.current][1], g = y.createLinearGradient(20, 40, L - 20, S - 40); w.forEach((c, i) => g.addColorStop(i / (w.length - 1), c)); return g; };
  const gambar = () => { const s = st.current; if (!s) return; s.x.clearRect(0, 0, L, S); const gelap = document.documentElement.dataset.tema === "gelap"; if (!s.dasar) { s.dasar = kanvas(); warnai(s.dasar.getContext("2d"), s.m, gelap ? "#3A4652" : "#DCE3E8"); s.isi = kanvas(); }
    s.x.drawImage(s.dasar, 0, 0); const y = s.isi.getContext("2d"); y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, L, S); y.drawImage(s.cat, 0, 0); y.globalCompositeOperation = "source-in"; y.drawImage(s.m, 0, 0); y.fillStyle = tinta(y); y.fillRect(0, 0, L, S); s.x.drawImage(s.isi, 0, 0); };
  useEffect(gambar, [tn]);
  const letak = e => { const r = kv.current.getBoundingClientRect(); return [(e.clientX - r.left) * L / r.width, (e.clientY - r.top) * S / r.height]; };
  const percik = p => { const k = kilau.current; if (!k) return; const e = document.createElement("i"), w = TINTA[tk.current][1]; e.style.cssText = `left:${p[0] / L * 100}%;top:${p[1] / S * 100}%;--c:${w[Math.floor(Math.random() * w.length)]};--x:${Math.round(Math.random() * 60 - 30)}px;--y:${Math.round(-10 - Math.random() * 40)}px`; k.appendChild(e); setTimeout(() => e.remove(), 700); };
  const gores = e => { const s = st.current; if (!s || ok) return; const p = letak(e), a = s.lalu || p, y = s.cat.getContext("2d"), tb = L > S ? 38 : 46; y.lineWidth = tb; y.lineCap = "round"; y.strokeStyle = "#000"; y.beginPath(); y.moveTo(a[0], a[1]); y.lineTo(p[0] + 0.01, p[1]); y.stroke();
    const dx = p[0] - a[0], dy = p[1] - a[1], pj = dx * dx + dy * dy || 1, jr = tb * 0.52, lama = s.kena; for (const t of s.titik) if (!t[2]) { const k = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[1]) * dy) / pj)), ex = t[0] - a[0] - k * dx, ey = t[1] - a[1] - k * dy; if (ex * ex + ey * ey < jr * jr) { t[2] = 1; s.kena++; } } s.lalu = p; gambar();
    const n = s.kena / s.titik.length; if (s.kena > lama) { percik(p); const f = Math.floor(n * 8); if (f > s.bunyi) { s.bunyi = f; bunyi("petik", f % 6); } } setIsi(n); if (n > 0.9) { s.cat.getContext("2d").fillRect(0, 0, L, S); gambar(); if (jadi) jadi(kv.current); benar(q.kata || "Hebat, hurufnya jadi."); } };
  return html`<div class=${"qb-tulis" + (ok ? " jadi" : "") + (L > S ? " kata" : "")}><canvas ref=${kv} role="img" aria-label=${(L > S ? "Kata " : "Huruf ") + q.a + ", warnai dengan jari"} onPointerDown=${e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { } if (st.current) st.current.lalu = null; gores(e); }} onPointerMove=${e => { if (e.buttons || e.pointerType === "touch") gores(e); }} onPointerUp=${() => { if (st.current) st.current.lalu = null; }}></canvas><div class="kil" ref=${kilau} aria-hidden="true"></div>${ok && q.gb ? html`<span class="muncul" aria-hidden="true"><${Gb} n=${q.gb} /></span>` : null}</div>
    <div class="qb-isi" aria-hidden="true"><i style=${`transform:scaleX(${Math.min(1, isi / 0.9)})`}></i></div>
    <div class="qb-tinta" role="group" aria-label="Pilih tinta">${TINTA.map(([n, w], i) => html`<button type="button" key=${n} class=${tn === i ? "on" : ""} aria-label=${"Tinta " + n} aria-pressed=${tn === i} style=${`background:linear-gradient(135deg,${w.join(",")})`} onClick=${() => { bunyi("ketuk"); setTn(i); }}></button>`)}</div>`;
}
