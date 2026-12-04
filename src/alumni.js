// v5.52 Data Alumni: dibaca semua ustadz/staf, dikelola Admin (tambah manual / dari santri aktif, ubah, hapus).
// mk_alumni/<id> { nama, nis, lulus (tahun), kelas (kelas terakhir), hafalan, lanjut (studi/kegiatan), kota, hp, catatan, santri?, ts }
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, SearchBox, Confirm } from "./ui.js";
import { all, put, del, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

const isAdmin = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && m.roles.includes("admin"); };
const KOSONG = { nama: "", nis: "", lulus: String(new Date().getFullYear()), kelas: "", hafalan: "", lanjut: "", kota: "", hp: "", catatan: "" };
export function DataAlumni() {
  useApp();
  const [q, setQ] = useState(""), [form, setForm] = useState(null), [pilih, setPilih] = useState(false), [hapus, setHapus] = useState(null), adm = isAdmin();
  const k = q.trim().toLowerCase(), l = all("alumni").filter(a => !k || `${a.nama} ${a.nis} ${a.lulus} ${a.lanjut} ${a.kota}`.toLowerCase().includes(k))
    .sort((a, b) => String(b.lulus).localeCompare(String(a.lulus)) || a.nama.localeCompare(b.nama));
  const grup = []; l.forEach(a => { const g = grup.find(x => x.t === a.lulus); if (g) g.l.push(a); else grup.push({ t: a.lulus, l: [a] }); });
  return html`<${SubHeader} title="Data Alumni" sub=${`${all("alumni").length} alumni`} />
    <div class="wrap"><${SearchBox} value=${q} onInput=${setQ} ph="Cari nama, angkatan, studi lanjut, kota" />
      ${adm ? html`<div class="btn-row mt8 mb8"><${Btn} icon="plus" onClick=${() => setForm({ ...KOSONG })}>Tambah</${Btn}><${Btn} kind="outline" icon="users" onClick=${() => setPilih(true)}>Dari santri</${Btn}></div>` : null}
      ${grup.length ? grup.map(g => html`<p class="akun-sec">Lulus ${g.t} · ${g.l.length} alumni</p><div class="alm-list">${g.l.map(a => html`<${Card} key=${a.id}>
          <div class="alm-h"><span class="alm-av">${(a.nama || "?").trim()[0]}</span><div><b>${a.nama}</b><small>${[a.nis && "NIS " + a.nis, a.kelas && "Kelas " + a.kelas].filter(Boolean).join(" · ")}</small></div>
            ${adm ? html`<button type="button" class="icon-btn" aria-label=${"Ubah " + a.nama} onClick=${() => setForm({ ...a })}><${Icon} n="edit" s=${18} /></button>` : null}</div>
          ${a.hafalan ? html`<div class="kv"><span>Hafalan saat lulus</span><b>${a.hafalan}</b></div>` : null}${a.lanjut ? html`<div class="kv"><span>Studi / kegiatan</span><b>${a.lanjut}</b></div>` : null}
          ${a.kota ? html`<div class="kv"><span>Domisili</span><b>${a.kota}</b></div>` : null}${a.hp && L.waNomor(a.hp) ? html`<div class="kv"><span>WhatsApp</span><b><a class="link" href=${"https://wa.me/" + L.waNomor(a.hp)} target="_blank" rel="noopener">${a.hp}</a></b></div>` : null}
          ${a.catatan ? html`<p class="small" style="margin:6px 0 0">${a.catatan}</p>` : null}</${Card}>`)}</div>`)
        : html`<${Card}><${Empty} t=${k ? "Alumni tidak ditemukan." : adm ? "Belum ada data alumni. Tambahkan manual atau dari santri aktif." : "Belum ada data alumni."} icon="users" /></${Card}>`}</div>
    ${form ? html`<${FormAlumni} f0=${form} onClose=${() => setForm(null)} onHapus=${a => { setForm(null); setHapus(a); }} />` : null}
    ${pilih ? html`<${PilihSantri} onClose=${() => setPilih(false)} onPilih=${s => { setPilih(false); setForm({ ...KOSONG, nama: s.nama, nis: s.nis || "", kelas: s.kelas || "", hafalan: L.fmtJumlah(L.hafalan(s)), santri: s.id }); }} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus data alumni?" text=${hapus ? `${hapus.nama} dihapus dari Data Alumni.` : ""} yes="Hapus" onYes=${async () => { const a = hapus; setHapus(null); if (await del("alumni", a.id)) toast("Data alumni dihapus"); }} onNo=${() => setHapus(null)} />`;
}
function FormAlumni({ f0, onClose, onHapus }) {
  const [f, setF] = useState(f0), set = (k, v) => setF(o => ({ ...o, [k]: v })), baru = !f0.id;
  const simpan = async () => {
    if (!f.nama.trim() || !String(f.lulus).trim()) return toast("Nama dan tahun lulus wajib diisi.", "err");
    const d = { nama: f.nama.trim(), nis: (f.nis || "").trim(), lulus: String(f.lulus).trim(), kelas: (f.kelas || "").trim(), hafalan: (f.hafalan || "").trim(), lanjut: (f.lanjut || "").trim(), kota: (f.kota || "").trim(), hp: (f.hp || "").trim(), catatan: (f.catatan || "").trim().slice(0, 300), ...(f.santri ? { santri: f.santri } : {}), ts: Date.now() };
    if (await put("alumni", f.id || uid("al"), d)) { toast(baru ? "Alumni ditambahkan" : "Data alumni disimpan"); onClose(); }
  };
  const inp = (k, label, ph, extra = {}) => html`<${Field} label=${label}><input class="in" value=${f[k] || ""} placeholder=${ph} onInput=${e => set(k, e.target.value)} ...${extra} /></${Field}>`;
  return html`<${Sheet} open=${true} title=${baru ? "Tambah alumni" : "Ubah data alumni"} onClose=${onClose}>
    ${inp("nama", "Nama lengkap", "Nama alumni", { maxlength: 80 })}
    <div class="btn-row">${inp("lulus", "Tahun lulus", "2026", { inputmode: "numeric", maxlength: 4 })}${inp("nis", "NIS", "Opsional", { maxlength: 20 })}</div>
    <div class="btn-row">${inp("kelas", "Kelas terakhir", "9A", { maxlength: 10 })}${inp("hafalan", "Hafalan saat lulus", "Misal: 8 juz", { maxlength: 40 })}</div>
    ${inp("lanjut", "Studi lanjut / kegiatan", "Misal: MA Al-Hikmah, mondok di …", { maxlength: 100 })}
    <div class="btn-row">${inp("kota", "Domisili", "Kota", { maxlength: 40 })}${inp("hp", "No. WhatsApp", "Opsional", { inputmode: "tel", maxlength: 20 })}</div>
    <${Field} label="Catatan"><textarea class="in" maxlength="300" value=${f.catatan || ""} onInput=${e => set("catatan", e.target.value)}></textarea></${Field}>
    <${Btn} icon="check" onClick=${simpan}>Simpan</${Btn}>${baru ? null : html`<div class="mt8"><${Btn} kind="ghost" icon="trash" onClick=${() => onHapus(f0)}>Hapus dari Data Alumni</${Btn}></div>`}</${Sheet}>`;
}
function PilihSantri({ onClose, onPilih }) {
  const [q, setQ] = useState(""), k = q.trim().toLowerCase(), ada = new Set(all("alumni").map(a => a.santri).filter(Boolean));
  const l = L.santriList().filter(s => !ada.has(s.id) && (!k || `${s.nama} ${s.nis || ""} ${s.kelas}`.toLowerCase().includes(k))).slice(0, 40);
  return html`<${Sheet} open=${true} title="Pilih santri" onClose=${onClose}><${SearchBox} value=${q} onInput=${setQ} ph="Cari nama, NIS, atau kelas" />
    <p class="small" style="margin:6px 2px">Data nama, NIS, kelas, dan hafalan terisi otomatis. Data santri aktif tidak berubah.</p>
    <div class="list">${l.map(s => html`<button type="button" class="row" onClick=${() => onPilih(s)}><span class="row-t"><b>${s.nama}</b><small>Kelas ${s.kelas} · ${L.fmtJumlah(L.hafalan(s))}</small></span><${Icon} n="right" s=${18} /></button>`)}</div></${Sheet}>`;
}
