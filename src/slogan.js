// v6.99 Slogan & Penyemangat pondok (keputusan pengguna 17 Des 2026): satu daftar diatur Admin (Data Master),
// tampil satu kalimat per hari bergantian (sama untuk semua akun): layar masuk & menu Kinerja (kartu Beranda dihapus v8.3),
// baris slogan di layar masuk, dan kalimat budaya kerja di menu Kinerja. Tanpa notifikasi (keputusan pengguna).
// Data: kalender/setelan.slogan = [{ id, t (≤160), s (sumber ≤60), j: "pondok"|"dalil"|"budaya", u: "semua"|"staf"|"wali", on }]
// Layar masuk belum punya akses database → memakai salinan terakhir di HP (mq:slogan), bila belum ada memakai isi awal.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Sheet, Btn, Empty, Confirm } from "./ui.js";
import { S, put, toast, uid } from "./store.js";
import * as L from "./logic.js";

export const JENIS = [["pondok", "Slogan pondok"], ["dalil", "Ayat / Hadits"], ["budaya", "Budaya kerja"]];
export const UNTUK = [["semua", "Semua"], ["staf", "Ustadz"], ["wali", "Wali santri"]];
// isi awal: dari dokumen pondok (Budaya Kerja, motto Beranda) + dalil masyhur; Admin bebas mengubah/menghapus
// motto resmi pondok (22 Des 2026); daftar yang terlanjur menyimpan motto lama ikut tampil dengan motto resmi
const MOTTO_LAMA = "Mencetak Generasi Qur'ani yang Berilmu dan Berakhlak", MOTTO = "Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri";
const resmi = l => (l.some(x => x && x.t === MOTTO_LAMA) ? l.map(x => (x && x.t === MOTTO_LAMA ? { ...x, t: MOTTO } : x)) : l);
export const AWAL = [
  [MOTTO, "", "pondok", "semua"],
  ["Bekerja sebagai ibadah, bergerak sebagai tim, berkembang sebagai lembaga.", "Budaya Kerja Al Muawanah", "pondok", "staf"],
  ["Sebaik-baik kalian adalah orang yang belajar Al-Qur'an dan mengajarkannya.", "HR. Bukhari", "dalil", "semua"],
  ["Bekerjalah kamu, maka Allah dan Rasul-Nya serta orang-orang mukmin akan melihat pekerjaanmu itu.", "QS. At-Taubah: 105", "dalil", "staf"],
  ["Jangan bertanya \"ini tugas siapa?\" Bertanyalah, \"apa yang bisa saya bantu agar tujuan pondok tercapai?\"", "Budaya Kerja", "budaya", "staf"],
  ["Budaya kerja adalah kebiasaan nyata setiap hari, bahkan ketika tidak ada yang mengawasi.", "Budaya Kerja", "budaya", "staf"],
  ["Jangan hanya mengulang pekerjaan yang sama setiap hari, belajarlah agar menghasilkan kualitas lebih baik.", "Budaya Kerja", "budaya", "staf"],
  ["Jangan hanya menggugurkan kewajiban. Pastikan amanah ditunaikan dengan kualitas terbaik dan memberikan manfaat.", "Budaya Kerja", "budaya", "staf"],
].map(([t, s, j, u], i) => ({ id: "awal" + (i + 1), t, s, j, u, on: true }));

const KUNCI = "mq:slogan";
// daftar tersimpan (setelan) → salinan di HP untuk layar masuk; tanpa data → isi awal
export function daftarSlogan() {
  const st = ((S.data.kalender || {}).setelan || {}).slogan;
  if (Array.isArray(st)) { try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch (e) { } return resmi(st); }
  try { const c = JSON.parse(localStorage.getItem(KUNCI) || "null"); if (Array.isArray(c)) return resmi(c); } catch (e) { }
  return AWAL;
}
const hariKe = () => Math.floor(L.parseYmd(L.today()).getTime() / 864e5);
// untuk: "staf" | "wali" | "umum" (layar masuk/tamu: hanya "semua")
export function sloganHariIni({ untuk = "umum", jenis = null, geser = 0 } = {}) {
  const l = daftarSlogan().filter(x => x.on !== false && x.t && (!jenis || (Array.isArray(jenis) ? jenis.includes(x.j) : x.j === jenis))
    && (x.u === "semua" || (untuk === "staf" && x.u === "staf") || (untuk === "wali" && x.u === "wali")));
  return l.length ? l[(hariKe() + geser) % l.length] : null;
}
const untukAkun = () => (nav.user && nav.user.kind === "wali" ? "wali" : nav.user && nav.user.kind === "staff" ? "staf" : "umum");

export function KartuPenyemangat() {
  useApp();
  const x = sloganHariIni({ untuk: untukAkun() }); if (!x) return null;
  return html`<figure class="pny" aria-label="Penyemangat hari ini"><span class="pny-tanda" aria-hidden="true">“</span>
    <figcaption>Penyemangat hari ini</figcaption><blockquote>${x.t}</blockquote>${x.s ? html`<cite>${x.s}</cite>` : null}</figure>`;
}

// ---------- layar Admin ----------
function Form({ awal, onClose }) {
  const [f, setF] = useState(awal), set = (k, v) => setF(o => ({ ...o, [k]: v })), [sibuk, setSibuk] = useState(false);
  const simpan = async () => {
    const t = (f.t || "").trim().slice(0, 160); if (!t) return toast("Tulis kalimatnya dulu.", "err");
    setSibuk(true); const l = [...daftarSlogan()], x = { ...f, t, s: (f.s || "").trim().slice(0, 60), on: f.on !== false };
    const i = l.findIndex(o => o.id === x.id); if (i >= 0) l[i] = x; else l.push({ ...x, id: uid("sg") });
    const ok = await put("kalender", "setelan", { ...L.setelan(), slogan: l }); setSibuk(false);
    if (ok) { toast("Tersimpan"); onClose(); } };
  return html`<${Sheet} open=${true} title=${awal.id ? "Ubah kalimat" : "Tambah kalimat"} onClose=${onClose}>
    <label class="field"><span>Kalimat</span><textarea class="in" rows="3" maxlength="160" placeholder="Mencetak generasi Qur'ani yang berilmu dan berakhlak" value=${f.t} onInput=${e => set("t", e.target.value)}></textarea><small>${(f.t || "").length}/160 huruf</small></label>
    <label class="field"><span>Sumber (boleh kosong)</span><input class="in" maxlength="60" placeholder="QS. At-Taubah: 105" value=${f.s || ""} onInput=${e => set("s", e.target.value)} /></label>
    <div class="field"><span>Jenis</span><${Seg} small items=${JENIS} value=${f.j} onChange=${v => set("j", v)} /></div>
    <div class="field"><span>Tampil untuk</span><${Seg} small items=${UNTUK} value=${f.u} onChange=${v => set("u", v)} /></div>
    <${Btn} onClick=${simpan} disabled=${sibuk}>Simpan</${Btn}></${Sheet}>`;
}
export function SloganAdmin() {
  useApp();
  const l = daftarSlogan(), [form, setForm] = useState(null), [hapus, setHapus] = useState(null);
  const simpanL = async (n, pesan) => { if (await put("kalender", "setelan", { ...L.setelan(), slogan: n })) toast(pesan); };
  const geser = (i, d) => { const j = i + d; if (j < 0 || j >= l.length) return; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; simpanL(n, "Urutan disimpan"); };
  const kini = { staf: sloganHariIni({ untuk: "staf" }), wali: sloganHariIni({ untuk: "wali" }) };
  const label = (arr, k) => (arr.find(x => x[0] === k) || [, k])[1];
  return html`<${SubHeader} title="Slogan & Penyemangat" sub="Tampil satu kalimat per hari, bergantian" right=${html`<button type="button" class="sub-tanya" aria-label="Tambah kalimat" onClick=${() => setForm({ t: "", s: "", j: "pondok", u: "semua", on: true })}><${Icon} n="plus" s=${20} /></button>`} />
    <div class="wrap">
      <${Card} title="Hari ini tampil"><div class="sg-kini">
        <div><small>Ustadz & staf</small><p>${kini.staf ? kini.staf.t : "—"}</p></div>
        <div><small>Wali santri</small><p>${kini.wali ? kini.wali.t : "—"}</p></div></div>
        <p class="small" style="margin:8px 2px 0">Muncul di menu Kinerja (budaya kerja). Halaman masuk tidak lagi menampilkan slogan.</p></${Card}>
      ${l.length ? html`<div class="sg-list">${l.map((x, i) => html`<div class=${"sg-i" + (x.on === false ? " mati" : "")}>
        <button type="button" class="sg-isi" onClick=${() => setForm(x)}><p>${x.t}</p><small>${[x.s, label(JENIS, x.j), "Untuk " + label(UNTUK, x.u).toLowerCase(), x.on === false ? "Disembunyikan" : ""].filter(Boolean).join(" · ")}</small></button>
        <div class="sg-alat">
          <button type="button" aria-label="Naik" disabled=${!i} onClick=${() => geser(i, -1)}><${Icon} n="up" s=${16} /></button>
          <button type="button" aria-label="Turun" disabled=${i === l.length - 1} onClick=${() => geser(i, 1)}><${Icon} n="down" s=${16} /></button>
          <button type="button" aria-label=${x.on === false ? "Tampilkan" : "Sembunyikan"} onClick=${() => simpanL(l.map(o => (o.id === x.id ? { ...o, on: o.on === false } : o)), x.on === false ? "Ditampilkan" : "Disembunyikan")}><${Icon} n=${x.on === false ? "eyeoff" : "eye"} s=${16} /></button>
          <button type="button" aria-label="Hapus" onClick=${() => setHapus(x)}><${Icon} n="trash" s=${16} /></button></div></div>`)}</div>`
      : html`<${Empty} t="Belum ada kalimat. Ketuk + untuk menambah." icon="star" />`}
    </div>
    ${form ? html`<${Form} awal=${form} onClose=${() => setForm(null)} />` : null}
    <${Confirm} open=${!!hapus} title="Hapus kalimat ini?" text=${hapus ? hapus.t : ""} yes="Hapus" danger=${true} onYes=${() => { simpanL(l.filter(o => o.id !== hapus.id), "Kalimat dihapus"); setHapus(null); }} onNo=${() => setHapus(null)} />`;
}
