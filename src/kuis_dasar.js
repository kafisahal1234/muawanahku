// v8.99/v9.2 Kuis Islami: simpanan kemajuan (di HP) dan bagian tampilan yang dipakai level kuis (kuis_level.js) dan permainan (kuis_game.js).
// mq:kuis-main[:<akun>][#<pemain>] {poin, b: {tema: {level: bintang}}, hari: {t, n}, lihat: {kunci: kali}, akhir: tema, misi: {t, l, g, r, ok}, g: {permainan: {tk, b, n}}, sm: Sambung Surah}. Tamu memakai kunci tanpa akun.
import { useState, useEffect } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import * as L from "./logic.js";
import { kunciMain, versiPemain } from "./kuis_pemain.js";
import { bunyi, sorak, TombolSuara, useSuasana } from "./kuis_suara.js";
import { Rupa, adaRupa } from "./kuis_rupa.js";
import { Daun, Lebah, Kelopak } from "./kebun.js";

let _d = null, _k = "", _v = 0;
export const data = () => { const k = kunciMain(), v = versiPemain(); if (!_d || _k !== k || _v !== v) { _k = k; _v = v; _d = null; try { _d = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { } _d = { poin: 0, b: {}, hari: { t: "", n: 0 }, lihat: {}, akhir: "", g: {}, ...(_d || {}) }; } return _d; };
export const simpan = () => { try { localStorage.setItem(_k, JSON.stringify(_d)); } catch (e) { } };
export const beruntunHari = () => { const h = data().hari, k = L.today(); return h.t === k || h.t === L.addDays(k, -1) ? h.n : 0; };
/** 7 hari terakhir sampai hari ini; hari main dihitung dari hari beruntun */
export const pekanMain = () => { const h = data().hari, k = L.today(), awal = h.t ? L.addDays(h.t, 1 - h.n) : ""; return [6, 5, 4, 3, 2, 1, 0].map(i => { const t = L.addDays(k, -i); return { t, kini: !i, main: !!h.t && t <= h.t && t >= awal, n: i ? ["Ahad", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][L.hariDari(t)] : "Hari ini" }; }); };
// v11.1 pangkat (pengguna: "buat rank atau apa gitu"): 10 pangkat dalam 4 kelas lencana, dihitung dari poin. Nama lama tetap ada.
export const KELAS_PANGKAT = { perunggu: ["Perunggu", "#B4703A", "#F3C79B"], perak: ["Perak", "#6F7F8E", "#E3EAF0"], emas: ["Emas", "#B8860B", "#FFE08A"], berlian: ["Berlian", "#2B7FB8", "#B9E6FF"] };
const PANGKAT = [[0, "Pemula", "perunggu"], [60, "Penjelajah", "perunggu"], [150, "Rajin", "perunggu"], [270, "Tekun", "perak"], [400, "Terampil", "perak"], [600, "Cekatan", "perak"], [900, "Mahir", "emas"], [1300, "Cemerlang", "emas"], [1800, "Bintang Ilmu", "berlian"], [2600, "Teladan", "berlian"]];
export const langkah = PANGKAT;
export const pangkat = p => { const i = PANGKAT.reduce((a, x, j) => (p >= x[0] ? j : a), 0), n = PANGKAT[i + 1]; return { no: i + 1, nama: PANGKAT[i][1], kelas: PANGKAT[i][2], ke: n && n[1], sisa: n ? n[0] - p : 0, isi: n ? (p - PANGKAT[i][0]) / (n[0] - PANGKAT[i][0]) : 1 }; };
let _poin = null; export const padaPoin = f => { _poin = f; };
/** Senin pekan ini (YYYY-MM-DD) */
export const pekanKuis = () => { const t = L.today(), [y, m, d] = t.split("-").map(Number); return L.addDays(t, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7)); };
/** menambah poin + hari main; mengembalikan nama tingkat baru bila naik */
export function catatMain(poin) {
  const d = data(), k = L.today(), dulu = pangkat(d.poin).nama; d.poin += poin;
  const w = pekanKuis(); if (!d.pk || d.pk.w !== w) d.pk = { w, n: 0 }; d.pk.n += poin; // v9.38 poin pekan ini untuk papan juara
  if (d.hari.t !== k) d.hari = { t: k, n: d.hari.t === L.addDays(k, -1) ? d.hari.n + 1 : 1 };
  d.maks = Math.max(d.maks || 0, d.hari.n); // hari beruntun terpanjang, untuk lencana
  simpan(); if (_poin) _poin(); const kini = pangkat(d.poin).nama; return kini !== dulu ? kini : "";
}
// tugas kebun hari ini: lulus 1 level, main 2 permainan, 3 jawaban benar beruntun → +30 poin sekali sehari
export const HADIAH_MISI = 30;
export const TUGAS = [["l", 1, "Lulus 1 level kuis"], ["g", 2, "Selesaikan 2 permainan"], ["r", 3, "Jawab benar 3 kali beruntun"]];
export const misi = () => { const d = data(), k = L.today(); if (!d.misi || d.misi.t !== k) d.misi = { t: k, l: 0, g: 0, r: 0, ok: 0 }; return d.misi; };
export function catatMisi(k, n) { const m = misi(); m[k] = k === "r" ? Math.max(m.r, n) : m[k] + 1; simpan(); }
/** dipanggil di akhir level/permainan; true bila ketiga tugas baru saja lengkap */
export function klaimMisi() { const m = misi(); if (m.ok || TUGAS.some(([k, n]) => m[k] < n)) return false; m.ok = 1; catatMain(HADIAH_MISI); return true; }
export const getar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
export const tenang = () => { try { return matchMedia("(prefers-reduced-motion:reduce)").matches; } catch (e) { return false; } };
export const arabSaja = t => /^[\u0600-\u06FF\s]+$/.test(t);

/** bagian atas berwarna saat bermain: kepala, ruas kemajuan (ok/no/kini/""), lalu soal */
export const Panggung = ({ judul, onBack, kanan, ruas, label, children, kelas = "", lagu = "main" }) => html`<div class=${"qz-pg " + kelas}><${Kepala} lagu=${lagu} judul=${judul} onBack=${onBack} kanan=${kanan} />${ruas ? html`<div class="qz-ruas" role="img" aria-label=${label}>${ruas.map((x, i) => html`<i key=${i} class=${x}></i>`)}</div>` : null}<div class="qz-pg-isi">${children}</div></div>`;
export function Kepala({ judul, onBack, kanan, lagu }) { useSuasana(lagu); return html`<header class="kl-h"><button type="button" class="kl-x" aria-label="Kembali" onClick=${onBack || (() => nav.back())}><${Icon} n="left" s=${24} /></button><h1>${judul}</h1>${kanan || null}<${TombolSuara} /></header>`; }
export const Bintang = ({ n, s = 16 }) => html`<span class="kl-bt" role="img" aria-label=${n + " dari 3 bintang"}>${[1, 2, 3].map(i => html`<i class=${i <= n ? "on" : ""}><${Icon} n="star" s=${s} w=${2} /></i>`)}</span>`;
export const Bintang3 = ({ b }) => html`<div class="kl-bt3" role="img" aria-label=${b + " dari 3 bintang"}>${[1, 2, 3].map(i => html`<i class=${i <= b ? "on" : ""} style=${`--n:${i}`}><${Icon} n="star" s=${i === 2 ? 64 : 50} w=${1.4} /></i>`)}</div>`;
/** angka yang menghitung naik sekali saat tampil */
export function Angka({ n, awal = "", jeda = 500 }) {
  const [v, setV] = useState(tenang() ? n : 0);
  useEffect(() => { if (tenang()) { setV(n); return; } let id, t0 = 0; const jln = t => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / 700); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) id = requestAnimationFrame(jln); }; const w = setTimeout(() => { id = requestAnimationFrame(jln); }, jeda); return () => { clearTimeout(w); cancelAnimationFrame(id); }; }, [n]);
  return html`<span aria-hidden="true">${awal}${v.toLocaleString("id-ID")}</span><span class="kl-sr">${awal}${n.toLocaleString("id-ID")}</span>`;
}
const PUJI = ["Benar", "Tepat sekali", "Alhamdulillah, benar", "Bagus, benar", "Betul"];
export const puji = (i, run) => (run >= 3 ? `MasyaAllah, ${run} benar beruntun` : PUJI[i % PUJI.length]);
/** pil jawaban beruntun: sarang madu yang terisi */
export const Beruntun = ({ n }) => html`<span class="kl-run" key=${n} aria-label=${n + " benar beruntun"}><svg width="16" height="17" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1l8.700 5v10L10 21l-8.700-5V6z" fill="#8A5A05" /><path d="M10 5l5.200 3v6L10 17l-5.200-3V8z" fill="#FFE08A" /></svg>${n} beruntun</span>`;
/** suara + kelopak saat hasil pertama kali tampil */
export function Rayakan({ h, tingkat }) {
  const [baru] = useState(() => !h.dirayakan);
  useEffect(() => { if (!baru) return; h.dirayakan = true; for (let i = 0; i < h.b; i++) bunyi("bintang", i, 0.24 + i * 0.22); bunyi(h.b ? "lulus" : "kurang", h.b, h.b ? 1.05 : 0.25); if (tingkat) bunyi("tingkat", 0, 2.7); const w = setTimeout(() => { sorak(h.ucap === "surah" && h.b ? "surah" : h.b === 3 ? "menang" : h.b ? "selesai" : "gagal"); if (tingkat) setTimeout(() => sorak("naik"), 3000); }, h.b ? 1500 : 500); return () => clearTimeout(w); }, []);
  return h.b === 3 && baru ? html`<${Kelopak} />` : null;
}
// pilihan jawaban (level kuis dan kuis bersama)
export function Pilihan({ q, jw, hilang = [], onJawab }) {
  const sudah = !!jw;
  const gbr = q.opsi.some(adaRupa);
  return html`<div class=${"kl-ops" + (gbr ? " gbr" : q.angka ? " angka" : "")}>${q.opsi.map((o, i) => { const st = !sudah ? (hilang.includes(i) ? " hilang" : "") : i === q.benar ? " benar" : i === jw.i ? " salah" : " redup"; const ar = o.ar || (arabSaja(o.t || "") ? o.t : "");
    return html`<button type="button" key=${i} class=${"kl-op" + st + (ar ? " arab" : "") + (ar && ar.length < 14 ? " huruf" : "")} disabled=${sudah || hilang.includes(i)} onClick=${() => onJawab({ ok: i === q.benar, i })}>${adaRupa(o) ? html`<span class="rp" role="img" aria-label=${o.t}><${Rupa} o=${o} /></span>` : html`<span dir=${ar ? "rtl" : null}>${ar || o.t}</span>`}${o.ark ? html`<em dir="rtl">${o.ark}</em>` : null}${sudah && (i === q.benar || i === jw.i) ? html`<${Icon} n=${i === q.benar ? "check" : "x"} s=${20} w=${2.8} />` : null}${sudah && jw.ok && i === jw.i ? html`<${Daun} />` : null}</button>`; })}</div>`;
}
export { Lebah };
