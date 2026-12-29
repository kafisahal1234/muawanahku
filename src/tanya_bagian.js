// v8.61 Bagian bersama asisten kitab: baris soal, pilihan soal per topik, saran saat mengetik, dan kotak tulis (ketik/bicara).
// Tanda س (soal, tinta merah) dan ج (jawab, tinta hijau) mengikuti kebiasaan kitab soal-jawab di pesantren.
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { toast } from "./store.js";
import { BAB_FQ, MASALAH } from "./fiqih_peta.js";
import { paket } from "./paket.js";
import { cariTanya, cocokDekat } from "./tanya_kitab.js";

export const Soal = () => html`<i class="tq-s" aria-hidden="true">س</i>`;
export const Jawab = () => html`<i class="tq-j" aria-hidden="true">ج</i>`;
export function BarisSoal({ m, ket, onPilih }) {
  return html`<button type="button" class="tq-b" onClick=${() => onPilih(m)}><${Soal} /><span><b>${m.t}</b>${ket ? html`<small>${ket}</small>` : null}</span><${Icon} n="right" s=${16} /></button>`;
}
export const soalBab = id => MASALAH.filter(m => m.bab === id);

// kumpulan soal per menu: Fiqih & Kitab (chip = topik) dan Tajwid & Iqra (v8.72, chip = subtopik bab tajwid)
export const SUB_TAJWID = ["Nun, mim, dan dengung", "Panjang bacaan (mad)", "Makhraj dan sifat", "Tebal dan tipis", "Berhenti dan memulai", "Idgham antarhuruf", "Dasar tajwid"];
const judulBab = id => (BAB_FQ.find(x => x.id === id) || {}).judul;
const JENIS = {
  fiqih: { chip: ["sholat", "thaharah", "adabquran", "tafsir", "tajwid", "adabilmu", "hati", "aqidah", "sirah", "puasa", "muamalah", "nikah", "makanan", "zakat", "jenazah", "haji", "waris", "ushul", "hadits", "lughah", "qadha", "jinayat"], nama: judulBab, ambil: soalBab,
    harian: ["sholat", "thaharah", "adabquran", "hati", "puasa", "muamalah", "adabilmu", "nikah", "aqidah", "makanan", "sirah", "zakat"], simpan: "mq:fq-harian", jumlah: () => MASALAH.length },
  tajwid: { chip: SUB_TAJWID, nama: s => s.replace(/ \(.*/, ""), ambil: s => soalBab("tajwid").filter(m => m.sub === s), harian: SUB_TAJWID, simpan: "mq:tj-tanya", jumlah: () => soalBab("tajwid").length },
};
// lima soal yang berganti tiap hari, masing-masing dari topik berbeda
const hariWib = () => Math.floor((Date.now() + 7 * 36e5) / 864e5);
function soalHarian(j, n) {
  const h = hariWib();
  return [...Array(n)].map((_, i) => { const l = j.ambil(j.harian[(h + i) % j.harian.length]); return l[(h * 7 + i * 3) % (l.length || 1)]; }).filter(Boolean);
}
// v8.70 bank soal ada di paket "kitab" yang dimuat menyusul: soal hari ini diingat di HP, atau tempatnya disiapkan dulu,
// supaya daftar tidak berganti isi dan halaman tidak bertambah tinggi sendiri setelah dibuka
function soalHariIni(j, n) {
  if (paket("kitab")) { const l = soalHarian(j, n); try { const v = JSON.stringify({ h: hariWib(), l: l.map(m => ({ id: m.id, t: m.t, bab: m.bab })) }); if (localStorage.getItem(j.simpan) !== v) localStorage.setItem(j.simpan, v); } catch (e) { } return l; }
  try { const v = JSON.parse(localStorage.getItem(j.simpan)); if (v && v.h === hariWib() && v.l.length >= n) return v.l.slice(0, n); } catch (e) { }
  return null;
}
export function PilihSoal({ n = 5, onPilih, onSemua, jenis = "fiqih" }) {
  const j = JENIS[jenis], [bab, setBab] = useState(""), l = bab ? j.ambil(bab) : null, siap = !!paket("kitab"), isi = l ? (siap ? l.slice(0, n) : null) : soalHariIni(j, n);
  return html`<div class="tq-pilih">
    <div class="tq-chip" role="tablist" aria-label="Topik pertanyaan">${["", ...j.chip].map(id => html`<button type="button" role="tab" key=${id} aria-selected=${bab === id} onClick=${e => { setBab(id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}>${id ? j.nama(id) : "Hari ini"}</button>`)}</div>
    <div class="tq-l" key=${bab}>${isi ? isi.map(m => html`<${BarisSoal} key=${m.id} m=${m} onPilih=${onPilih} />`) : [...Array(n)].map((_, i) => html`<div class="tq-b tq-kr" key=${"k" + i} aria-hidden="true"><i></i><span><b></b></span></div>`)}</div>
    ${onSemua ? html`<button type="button" class="tq-semua" onClick=${() => onSemua(bab)}>${!siap ? "Semua pertanyaan" : bab ? `Semua ${l.length} pertanyaan ${j.nama(bab)}` : `Semua ${j.jumlah()} pertanyaan`}<${Icon} n="right" s=${15} /></button>` : null}
  </div>`;
}
// saran dari bank ketika sedang mengetik
export const useSaran = (q, n = 4) => useMemo(() => (q.trim().length < 4 ? [] : cariTanya(q, n, true).filter(cocokDekat).map(x => x.m)), [q, n, MASALAH.length]);

const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
// kotak tulis asisten. besar = di Beranda (dua baris, tombol di bawah tulisan)
export function KotakTanya({ onKirim, sibuk, onStop, petunjuk, besar, onKetik, awal }) {
  const [q, setQ0] = useState(awal || ""), [dengar, setDengar] = useState(false), inp = useRef(null), rec = useRef(null);
  const setQ = v => { setQ0(v); if (onKetik) onKetik(v); };
  useEffect(() => () => { if (rec.current) try { rec.current.stop(); } catch (e) { } }, []);
  useEffect(() => { const el = inp.current; if (el) { el.style.height = "auto"; el.style.height = Math.min(besar ? 168 : 132, el.scrollHeight) + "px"; } }, [q]);
  const kirim = () => { const t = q.trim(); if (!t || sibuk) return; if (dengar && rec.current) try { rec.current.stop(); } catch (e) { } setQ(""); if (inp.current && matchMedia("(pointer:coarse)").matches) inp.current.blur(); onKirim(t); };
  const mic = () => { if (dengar && rec.current) { try { rec.current.stop(); } catch (e) { } return; }
    const r = new SR(); rec.current = r; r.lang = "id-ID"; r.interimResults = true; const d = q ? q.trim() + " " : "";
    r.onresult = e => setQ(d + [...e.results].map(x => x[0].transcript).join("")); r.onerror = e => { if (e.error !== "aborted" && e.error !== "no-speech") toast("Mikrofon tidak bisa dipakai.", "err"); }; r.onend = () => setDengar(false);
    try { r.start(); setDengar(true); } catch (e) { toast("Mikrofon tidak bisa dipakai.", "err"); } };
  const tMic = SR ? html`<button type="button" class=${"chat-send mic" + (dengar ? " on" : "")} aria-label=${dengar ? "Berhenti mendengarkan" : "Bicara"} onClick=${mic}><${Icon} n="mic" s=${21} /></button>` : null;
  const tKirim = html`<button type="submit" class="chat-send" aria-label="Kirim pertanyaan" disabled=${!q.trim()}><${Icon} n="send" s=${21} /></button>`;
  const tulis = html`<textarea ref=${inp} rows=${besar ? 2 : 1} class=${besar ? "" : "in"} value=${q} maxlength="1200" aria-label="Tulis pertanyaan" placeholder=${dengar ? "Mendengarkan…" : petunjuk || "Tulis pertanyaan Anda"} enterkeyhint="send" onInput=${e => setQ(e.target.value)}
    onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && (besar || matchMedia("(pointer:fine)").matches)) { e.preventDefault(); kirim(); } }}></textarea>`;
  const kirimForm = e => { e.preventDefault(); kirim(); };
  if (besar) return html`<form class="tq-kotak" onSubmit=${kirimForm}>${tulis}<div>${q ? html`<button type="button" class="tq-hapus" onClick=${() => { setQ(""); inp.current.focus(); }}>Hapus</button>` : html`<span></span>`}${tMic}${tKirim}</div></form>`;
  return html`<form class="chat-bar" onSubmit=${kirimForm}>${tulis}
    ${sibuk ? html`<button type="button" class="chat-send stop" aria-label="Hentikan jawaban" onClick=${onStop}><${Icon} n="stop" s=${18} w=${2.6} /></button>` : !q.trim() && tMic ? tMic : tKirim}</form>`;
}
