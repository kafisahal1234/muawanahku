// Garis besar pelajaran sepekan untuk orang tua (permintaan pemilik 31 Des 2026: "garis besarnya aja, jangan terlalu rinci, nanti takut timbul konflik").
// - Sekali sepekan, baru tampil sesudah pekannya selesai (mulai Sabtu). Satu baris per mapel, isinya nama bab dari silabus.
// - Tidak pernah tampil: tulisan bebas guru, catatan kelas, tanggal pertemuan, jumlah, ketercapaian, ketertinggalan. Mapel tanpa data tidak disebut.
// - Awalnya mati; dinyalakan Wadir Kurikulum di menu Silabus (mk_kalender/setelan.temaWali).
// - Akun wali tidak mengunduh silabus, jadi nama babnya ditulis di jurnal (absenKelas.tema) saat guru menyimpan.
import { html, Icon, Card } from "./ui.js";
import { S, all, put, toast } from "./store.js";
import * as L from "./logic.js";
import { logUbah } from "./jejak.js";

const NOMOR = /^(bab|unit|bagian|tema|modul|chapter|pelajaran)\s+(ke-?\s*)?([ivxl]+|\d{1,2}|[a-z])\b[\s.:)–—-]*/i;
// butir silabus yang dipilih guru → tema besar tanpa nomor bab; bab kosong atau hanya bernomor = judul materinya
export function temaDari(butir, ids) {
  const o = []; butir.filter(b => ids.includes(b.id)).forEach(b => { const n = String(b.bab || "").replace(NOMOR, "").trim(), t = (n.length > 2 ? n : String(b.materi || "")).trim().slice(0, 80); if (t && !o.some(x => x.toLowerCase() === t.toLowerCase())) o.push(t); }); return o;
}
export const temaNyala = () => !!L.setelan().temaWali;
// pekan terakhir yang sudah selesai: Senin–Ahad; Sabtu dan Ahad sudah menampilkan pekan yang baru lewat
export function pekanSelesai(tgl = L.today()) { const d = L.parseYmd(tgl).getDay(), senin = L.addDays(tgl, -((d + 6) % 7)), a = d === 6 || d === 0 ? senin : L.addDays(senin, -7); return { dari: a, sampai: L.addDays(a, 6), jumat: L.addDays(a, 4) }; }
export function temaPekan(sid, tgl) {
  const w = pekanSelesai(tgl), m = new Map();
  all("absenKelas").forEach(d => { if (d.tanggal < w.dari || d.tanggal > w.sampai || !(d.tema || []).length || !d.status || d.status[sid] == null) return; const l = m.get(d.mapel) || []; d.tema.forEach(t => { if (!l.some(x => x.toLowerCase() === t.toLowerCase())) l.push(t); }); m.set(d.mapel, l); });
  return { w, rows: L.MAPEL.filter(x => m.has(x.id)).map(x => ({ mapel: x.nama, tema: m.get(x.id).slice(0, 3) })) };
}
export function KartuTema({ s }) {
  if (!temaNyala()) return null; const { w, rows } = temaPekan(s.id); if (!rows.length) return null;
  return html`<section class="wl-card tp"><header class="wl-h"><div><small>${L.fmtShort(w.dari)} – ${L.fmtShort(w.jumat)}</small><b>Pelajaran sepekan</b></div><span class="wl-hic hijau"><${Icon} n="bookopen" s=${18} /></span></header>
    <dl>${rows.map(r => html`<div><dt>${r.mapel}</dt><dd>${r.tema.join(", ")}</dd></div>`)}</dl>
    <p>Garis besarnya saja, diperbarui sekali sepekan. Materi bisa berubah menyesuaikan kondisi kelas.</p></section>`;
}
export function SakelarTema() {
  const v = temaNyala(), simpan = async x => { const lama = (S.data.kalender || {}).setelan || {}; if (await put("kalender", "setelan", { ...lama, temaWali: x })) { logUbah("ubah", "kalender", "setelan", x ? "Garis besar pelajaran untuk orang tua dinyalakan" : "Garis besar pelajaran untuk orang tua dimatikan"); toast(x ? "Orang tua bisa melihat garis besarnya" : "Tidak lagi tampil untuk orang tua"); } };
  return html`<${Card}><button type="button" class="ph-bekal tp-sakelar" role="switch" aria-checked=${v} onClick=${() => simpan(!v)}><span><b>Pelajaran sepekan untuk orang tua</b><small>${v ? "Tampil di tab Ananda" : "Mati. Bila dinyalakan, tampil di tab Ananda"}, sekali sepekan sesudah pekannya selesai. Hanya nama bab tiap mapel, misalnya “Fiqih: Thaharah”. Tulisan guru dan ketertinggalan tidak ikut tampil.</small></span><i class=${"qr-tog" + (v ? " on" : "")} aria-hidden="true"><i></i></i></button></${Card}>`;
}
