// Slogan (v26.4): hanya memuat yang memang tampil di aplikasi: motto resmi pondok (poster pertama halaman tamu, tetap)
// dan kalimat budaya kerja di menu Kinerja (satu kalimat per hari bergantian, diatur pengelola konten).
// Slogan layar masuk dan kartu "Penyemangat hari ini" sudah dihapus (v9.54, v8.3); entri lamanya di database dibiarkan tetapi tidak ditampilkan.
// Data: kalender/setelan.slogan = [{ id, t (≤160), s (sumber ≤60), j: "budaya", u: "staf", on }]; j "pondok"/"dalil" atau u "wali" = entri lama
import { useState } from "preact/hooks";
import { html, useApp, Icon, Card, SubHeader, Sheet, Btn, Empty, Confirm } from "./ui.js";
import { put, toast, uid } from "./store.js";
import * as L from "./logic.js";

export const MOTTO = "Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri"; // kalimat resmi dari pemilik, 22 Des 2026
// isi awal dari dokumen Budaya Kerja pondok
export const AWAL = [
  "Bekerja sebagai ibadah, bergerak sebagai tim, berkembang sebagai lembaga.",
  "Jangan bertanya \"ini tugas siapa?\" Bertanyalah, \"apa yang bisa saya bantu agar tujuan pondok tercapai?\"",
  "Budaya kerja adalah kebiasaan nyata setiap hari, bahkan ketika tidak ada yang mengawasi.",
  "Jangan hanya mengulang pekerjaan yang sama setiap hari, belajarlah agar menghasilkan kualitas lebih baik.",
  "Jangan hanya menggugurkan kewajiban. Pastikan amanah ditunaikan dengan kualitas terbaik dan memberikan manfaat.",
].map((t, i) => ({ id: "kerja" + (i + 1), t, s: "Budaya Kerja", j: "budaya", u: "staf", on: true }));

const dipakai = x => !!x && !!x.t && x.j === "budaya" && x.u !== "wali";
const tersimpan = () => { const st = L.setelan().slogan; return Array.isArray(st) ? st : []; };
export function daftarSlogan() { const l = tersimpan().filter(dipakai); return l.length ? l : AWAL; }
// yang tampil hari ini di menu Kinerja; semua disembunyikan = tidak ada
export function sloganHariIni() {
  const l = daftarSlogan().filter(x => x.on !== false);
  return l.length ? l[Math.floor(L.parseYmd(L.today()).getTime() / 864e5) % l.length] : null;
}
const simpanDaftar = l => put("kalender", "setelan", { ...L.setelan(), slogan: [...tersimpan().filter(x => !dipakai(x)), ...l] });

// ---------- layar Admin ----------
function Form({ awal, onClose }) {
  const [f, setF] = useState(awal), set = (k, v) => setF(o => ({ ...o, [k]: v })), [sibuk, setSibuk] = useState(false);
  const simpan = async () => {
    const t = (f.t || "").trim().slice(0, 160); if (!t) return toast("Tulis kalimatnya dulu.", "err");
    setSibuk(true); const l = [...daftarSlogan()], x = { ...f, t, s: (f.s || "").trim().slice(0, 60), on: f.on !== false };
    const i = l.findIndex(o => o.id === x.id); if (i >= 0) l[i] = x; else l.push({ ...x, id: uid("sg") });
    const ok = await simpanDaftar(l); setSibuk(false);
    if (ok) { toast("Tersimpan"); onClose(); } };
  return html`<${Sheet} open=${true} title=${awal.id ? "Ubah kalimat" : "Tambah kalimat"} onClose=${onClose}>
    <label class="field"><span>Kalimat</span><textarea class="in" rows="3" maxlength="160" placeholder="Contoh: Bekerja sebagai ibadah, bergerak sebagai tim." value=${f.t} onInput=${e => set("t", e.target.value)}></textarea><small>${(f.t || "").length}/160 huruf</small></label>
    <label class="field"><span>Sumber (boleh kosong)</span><input class="in" maxlength="60" placeholder="Budaya Kerja" value=${f.s || ""} onInput=${e => set("s", e.target.value)} /></label>
    <${Btn} onClick=${simpan} disabled=${sibuk}>Simpan</${Btn}></${Sheet}>`;
}
export function SloganAdmin() {
  useApp();
  const l = daftarSlogan(), [form, setForm] = useState(null), [hapus, setHapus] = useState(null);
  const simpanL = async (n, pesan) => { if (await simpanDaftar(n)) toast(pesan); };
  const geser = (i, d) => { const j = i + d; if (j < 0 || j >= l.length) return; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; simpanL(n, "Urutan disimpan"); };
  const kini = sloganHariIni();
  return html`<${SubHeader} title="Slogan" sub="Yang tampil di aplikasi" />
    <div class="wrap">
      <${Card} title="Motto pondok"><p class="sg-motto">${MOTTO}</p><p class="small" style="margin:6px 0 0">Tampil di poster pertama halaman tamu.</p></${Card}>
      <${Card} title="Kalimat di menu Kinerja"><p class="small" style="margin:0">Tampil untuk ustadz, satu kalimat per hari bergantian.</p>
        <div class="mt8"><${Btn} icon="plus" onClick=${() => setForm({ t: "", s: "", j: "budaya", u: "staf", on: true })}>Tambah kalimat</${Btn}></div></${Card}>
      ${l.length ? html`<div class="sg-list">${l.map((x, i) => html`<div class=${"sg-i" + (x.on === false ? " mati" : "")}>
        <button type="button" class="sg-isi" onClick=${() => setForm(x)}><p>${x.t}</p><small>${[x.s, kini && x.id === kini.id ? "Tampil hari ini" : "", x.on === false ? "Disembunyikan" : ""].filter(Boolean).join(" · ")}</small></button>
        <div class="sg-alat">
          <button type="button" aria-label="Naik" disabled=${!i} onClick=${() => geser(i, -1)}><${Icon} n="up" s=${16} /></button>
          <button type="button" aria-label="Turun" disabled=${i === l.length - 1} onClick=${() => geser(i, 1)}><${Icon} n="down" s=${16} /></button>
          <button type="button" aria-label=${x.on === false ? "Tampilkan" : "Sembunyikan"} onClick=${() => simpanL(l.map(o => (o.id === x.id ? { ...o, on: o.on === false } : o)), x.on === false ? "Ditampilkan" : "Disembunyikan")}><${Icon} n=${x.on === false ? "eyeoff" : "eye"} s=${16} /></button>
          <button type="button" aria-label="Hapus" onClick=${() => setHapus(x)}><${Icon} n="trash" s=${16} /></button></div></div>`)}</div>`
      : html`<${Empty} t="Belum ada kalimat. Ketuk Tambah kalimat." icon="star" />`}
    </div>
    ${form ? html`<${Form} awal=${form} onClose=${() => setForm(null)} />` : null}
    <${Confirm} open=${!!hapus} title="Hapus kalimat ini?" text=${hapus ? hapus.t : ""} yes="Hapus" danger=${true} onYes=${() => { simpanL(l.filter(o => o.id !== hapus.id), "Kalimat dihapus"); setHapus(null); }} onNo=${() => setHapus(null)} />`;
}
