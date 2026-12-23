// v9.50 Kilat 60 Detik: tantangan pilihan (satu-satunya permainan kuis yang berwaktu). Soal pendek dari tema yang sedang dipilih, langsung lanjut setelah dijawab.
// Jawaban keliru tidak mengurangi poin. Waktu berhenti selama aplikasi tidak terlihat.
import { useState, useEffect, useRef } from "preact/hooks";
import { html } from "./ui.js";
import { acak } from "./hariini.js";
import { getar } from "./kuis_dasar.js";
import { bunyi, sorak, hentiBicara } from "./kuis_suara.js";
import { tutup } from "./kuis_game.js";
import { temaGol, susunSoal, TanyaSoal, JawabSoal, JML } from "./kuis_level.js";

const LAMA = 60, DETIK = 1000, PANJANG_KELILING = 339.3;
const ringkas = q => (q.k === "b" || (q.k === "p" && q.opsi.every(o => !(o.t && o.t.length > 34)))) && q.t.length < 84 && !q.kutip && !q.lt && !(q.ar && !q.tengah);
export function buatKilat(H, tk, r) {
  const T = temaGol(), l = []; for (let k = 1; k <= Math.min(5, tk + 1); k++) T.forEach(x => l.push(...susunSoal(H, x.id, k, Math.floor(r() * 1e9), undefined, JML)));
  const ada = new Set(); return acak(l.filter(q => ringkas(q) && !ada.has(q.kunci) && ada.add(q.kunci)), Math.floor(r() * 1e9)).slice(0, 90);
}
const TARGET = [6, 11, 16]; // jawaban benar untuk 1, 2, 3 bintang
export function Kilat({ s, segar }) {
  const [sisa, setSisa] = useState(LAMA), [jw, setJw] = useState(null), [mulai, setMulai] = useState(3), w = useRef(0), t = useRef({ sisa: LAMA * DETIK, lalu: 0 }), q = s.q[s.i % s.q.length], benar = s.jw.filter(j => j.ok).length;
  const usai = () => { if (s.hasil) return; clearTimeout(w.current); bunyi("tingkat"); hentiBicara(); const n = s.jw.filter(j => j.ok).length; s.poin = s.jw.reduce((a, j) => a + j.poin, 0); tutup(s, n, s.jw.length, n >= TARGET[2] ? 3 : n >= TARGET[1] ? 2 : n >= TARGET[0] ? 1 : 0); segar(); };
  useEffect(() => { if (!mulai) return; bunyi("kata", 3 - mulai); const x = setTimeout(() => setMulai(mulai - 1), 750); return () => clearTimeout(x); }, [mulai]);
  useEffect(() => { if (mulai) return; bunyi("pilih"); t.current.lalu = performance.now();
    const x = setInterval(() => { const k = performance.now(), d = k - t.current.lalu; t.current.lalu = k; if (document.hidden || d > 1500) return; const dulu = Math.ceil(t.current.sisa / DETIK); t.current.sisa -= d; const kini = Math.max(0, Math.ceil(t.current.sisa / DETIK)); if (kini !== dulu) { setSisa(kini); if (kini && kini <= 5) bunyi("ketuk"); } if (t.current.sisa <= 0) { clearInterval(x); usai(); } }, 100); return () => clearInterval(x); }, [!mulai]);
  useEffect(() => () => clearTimeout(w.current), []);
  const jawab = j => { if (jw || mulai) return; const run = j.ok ? s.run + 1 : 0, poin = j.ok ? 5 + Math.min(5, Math.floor(run / 3)) : 0; s.run = run; s.jw.push({ ok: j.ok, poin }); setJw(j); getar(j.ok ? 10 : 20); bunyi(j.ok ? "benar" : "salah", Math.min(5, run)); if (run && run % 5 === 0) sorak("runtun", 0.1);
    segar(); w.current = setTimeout(() => { s.i++; setJw(null); segar(); }, j.ok ? 380 : 950); };
  if (mulai) return html`<div class="ki-siap" role="status"><p>Jawab sebanyak-banyaknya dalam 60 detik</p><b key=${mulai}>${mulai}</b></div>`;
  return html`<div class="ki-atas"><span class="ki-n"><b key=${benar}>${benar}</b><small>benar</small></span><span class=${"ki-jam" + (sisa <= 10 ? " dikit" : "")} role="timer" aria-label=${`${sisa} detik lagi`}><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" /><circle class="i" cx="60" cy="60" r="54" stroke-dasharray=${PANJANG_KELILING} style=${`stroke-dashoffset:${PANJANG_KELILING * (1 - sisa / LAMA)}`} /></svg><b>${sisa}</b></span><span class="ki-n"><b key=${s.run}>${s.run}</b><small>beruntun</small></span></div>
    <div class="ki-soal" key=${s.i}><${TanyaSoal} q=${q} jw=${jw || {}} /><${JawabSoal} q=${q} jw=${jw} onJawab=${jawab} /></div>`;
}
