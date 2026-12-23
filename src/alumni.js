// v5.52 Data Alumni: dibaca semua ustadz/staf, dikelola Admin (tambah manual / dari santri aktif, ubah, hapus).
// mk_alumni/<id> { nama, nis, lulus (tahun), kelas (kelas terakhir), hafalan, lanjut (studi/kegiatan), kota, hp, catatan, santri?, ts }
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, SearchBox, Confirm, Stat } from "./ui.js";
import { all, put, del, toast, uid } from "./store.js";
import { bolehBaca } from "./arsip.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unggahBerkas, hapusBerkas } from "./cloud.js";
import { kecilkan } from "./story_edit.js";
import { unduhExcel, lembarAlumni } from "./excel.js";

const isAdmin = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && m.roles.includes("admin"); };
const KOSONG = { nama: "", nis: "", lulus: String(new Date().getFullYear()), kelas: "", hafalan: "", lanjut: "", kota: "", hp: "", catatan: "" };
const teksTanya = a => `Assalamu'alaikum warahmatullahi wabarakatuh.\n\nKepada ${a.nama}${a.lulus ? `, alumni ${a.lulus}` : ""}, bagaimana kabarnya? Kami dari Kampung Qur'an Al Muawanah ingin memperbarui data alumni. Mohon dibalas:\n1. Sekolah, pondok, atau kegiatan sekarang\n2. Kota tempat tinggal\n3. Kabar yang ingin dibagikan (boleh dengan foto)\n\nJazakumullahu khairan.`;
export const kabarAlumni = id => all("alumniKabar").filter(k => !id || k.alumni === id).sort((a, b) => (b.ts || 0) - (a.ts || 0));
export function DataAlumni({ q: q0 = "" }) {
  useApp();
  const [q, setQ] = useState(q0), [form, setForm] = useState(null), [pilih, setPilih] = useState(false), [hapus, setHapus] = useState(null), [ang, setAng] = useState(""), [saring, setSaring] = useState(""), [kabar, setKabar] = useState(null), [buang, setBuang] = useState(null), adm = isAdmin();
  const semua = all("alumni"), tahun = [...new Set(semua.map(a => String(a.lulus)))].sort().reverse(), kota = new Set(semua.map(a => (a.kota || "").trim().toLowerCase()).filter(Boolean)).size, studi = semua.filter(a => a.lanjut).length;
  const k = q.trim().toLowerCase(), l = semua.filter(a => (!ang || String(a.lulus) === ang) && (saring !== "kosong" || !a.lanjut) && (!k || `${a.nama} ${a.nis} ${a.lulus} ${a.lanjut} ${a.kota}`.toLowerCase().includes(k)))
    .sort((a, b) => String(b.lulus).localeCompare(String(a.lulus)) || a.nama.localeCompare(b.nama));
  const grup = []; l.forEach(a => { const g = grup.find(x => x.t === a.lulus); if (g) g.l.push(a); else grup.push({ t: a.lulus, l: [a] }); });
  const kb = kabarAlumni().slice(0, 5);
  return html`<${SubHeader} title="Data Alumni" sub=${`${semua.length} alumni`} />
    <div class="wrap">
      ${semua.length ? html`<${Card} cls="alm-ringkas"><div class="stats"><${Stat} label="Alumni" value=${semua.length} sub=${`${tahun.length} angkatan`} /><${Stat} label="Tercatat studinya" value=${studi} sub=${studi < semua.length ? `${semua.length - studi} belum ada kabar` : "semua tercatat"} /><${Stat} label="Kota" value=${kota} sub="domisili" /></div></${Card}>` : null}
      <${SearchBox} value=${q} onInput=${setQ} ph="Cari nama, angkatan, studi lanjut, kota" />
      ${semua.length ? html`<div class="chips alm-chips"><button type="button" class=${!ang && !saring ? "on" : ""} onClick=${() => { setAng(""); setSaring(""); }}>Semua</button>${tahun.map(t => html`<button type="button" class=${ang === t ? "on" : ""} onClick=${() => setAng(ang === t ? "" : t)}>${t}</button>`)}${studi < semua.length ? html`<button type="button" class=${saring ? "on" : ""} onClick=${() => setSaring(saring ? "" : "kosong")}>Belum ada kabar</button>` : null}</div>` : null}
      ${adm ? html`<div class="btn-row mt8"><${Btn} icon="plus" onClick=${() => setForm({ ...KOSONG })}>Tambah</${Btn}><${Btn} kind="outline" icon="users" onClick=${() => setPilih(true)}>Dari santri</${Btn}></div>
        ${semua.length ? html`<div class="btn-row mt8 mb8"><${Btn} kind="ghost" icon="kabar" onClick=${() => setKabar({})}>Tulis kabar</${Btn}><${Btn} kind="ghost" icon="download" onClick=${() => unduhExcel("Data alumni", lembarAlumni())}>Excel</${Btn}></div>` : null}` : null}
      ${bolehBaca() ? html`<div class="mb8"><${Btn} kind="ghost" icon="file" onClick=${() => nav.go("arsipSantri", { tab: "keluar" })}>Arsip santri lulus dan pindah</${Btn}></div>` : null}
      ${kb.length && !k && !ang && !saring ? html`<p class="akun-sec">Kabar alumni</p><${Card}><div class="alm-kb">${kb.map(x => html`<div key=${x.id}><button type="button" onClick=${() => nav.go("kabar", { id: "alumni-" + x.id })}>${x.foto ? html`<img src=${x.foto} alt="" loading="lazy" />` : html`<i><${Icon} n="kabar" s=${20} /></i>`}<span><b data-asli>${x.judul}</b><small>${[x.nama, L.fmtShort(L.ymd(new Date(x.ts)))].filter(Boolean).join(", ")}</small></span></button>
          ${adm ? html`<button type="button" class="icon-btn" aria-label=${"Hapus kabar " + x.judul} onClick=${() => setBuang(x)}><${Icon} n="trash" s=${17} /></button>` : null}</div>`)}</div></${Card}>` : null}
      ${grup.length ? grup.map(g => html`<p class="akun-sec">Lulus ${g.t} · ${g.l.length} alumni</p><div class="alm-list">${g.l.map(a => { const n = kabarAlumni(a.id).length; return html`<${Card} key=${a.id}>
          <div class="alm-h"><span class="alm-av">${(a.nama || "?").trim()[0]}</span><div><b>${a.nama}</b><small>${[a.nis && "NIS " + a.nis, a.kelas && "Kelas " + a.kelas, n && `${n} kabar`].filter(Boolean).join(" · ")}</small></div>
            ${adm ? html`<button type="button" class="icon-btn" aria-label=${"Ubah " + a.nama} onClick=${() => setForm({ ...a })}><${Icon} n="edit" s=${18} /></button>` : null}</div>
          ${a.hafalan ? html`<div class="kv"><span>Hafalan saat lulus</span><b>${a.hafalan}</b></div>` : null}${a.lanjut ? html`<div class="kv"><span>Studi / kegiatan</span><b>${a.lanjut}</b></div>` : null}
          ${a.kota ? html`<div class="kv"><span>Domisili</span><b>${a.kota}</b></div>` : null}${a.catatan ? html`<p class="small" style="margin:6px 0 0">${a.catatan}</p>` : null}
          ${(a.hp && L.waNomor(a.hp)) || adm ? html`<div class="alm-aksi">${a.hp && L.waNomor(a.hp) ? html`<a href=${L.waLink(a.hp, teksTanya(a))} target="_blank" rel="noopener"><${Icon} n="chat" s=${17} />Tanya kabar</a>` : null}${adm ? html`<button type="button" onClick=${() => setKabar({ alumni: a.id })}><${Icon} n="kabar" s=${17} />Tulis kabar</button>` : null}${adm && a.santri ? html`<button type="button" onClick=${() => nav.go("arsipRinci", { sid: a.santri })}><${Icon} n="file" s=${17} />Arsip</button>` : null}</div>` : null}</${Card}>`; })}</div>`)
        : html`<${Card}><${Empty} t=${semua.length ? "Alumni tidak ditemukan." : adm ? "Belum ada data alumni. Tambahkan manual atau dari santri aktif." : "Belum ada data alumni."} icon="users" /></${Card}>`}</div>
    ${form ? html`<${FormAlumni} f0=${form} onClose=${() => setForm(null)} onHapus=${a => { setForm(null); setHapus(a); }} />` : null}
    ${kabar ? html`<${FormKabar} a0=${kabar.alumni || ""} onClose=${() => setKabar(null)} />` : null}
    ${pilih ? html`<${PilihSantri} onClose=${() => setPilih(false)} onPilih=${s => { setPilih(false); setForm({ ...KOSONG, nama: s.nama, nis: s.nis || "", kelas: s.kelas || "", hafalan: L.fmtJumlah(L.hafalan(s)), santri: s.id }); }} />` : null}
    <${Confirm} open=${!!buang} danger title="Hapus kabar ini?" text="Kabar hilang dari Kabar Pondok semua akun." yes="Hapus" onYes=${async () => { const x = buang; setBuang(null); if (await del("alumniKabar", x.id)) { hapusBerkas(x.foto); toast("Kabar alumni dihapus"); } }} onNo=${() => setBuang(null)} />
    <${Confirm} open=${!!hapus} danger title="Hapus data alumni?" text=${hapus ? `${hapus.nama} dihapus dari Data Alumni.` : ""} yes="Hapus" onYes=${async () => { const a = hapus; setHapus(null); if (await del("alumni", a.id)) toast("Data alumni dihapus"); }} onNo=${() => setHapus(null)} />`;
}
// kabar alumni → posting di Kabar Pondok
function FormKabar({ a0, onClose }) {
  const l = [...all("alumni")].sort((a, b) => a.nama.localeCompare(b.nama)), [f, setF] = useState({ alumni: a0, judul: "", isi: "", publik: false }), [foto, setFoto] = useState(""), [sibuk, setSibuk] = useState(false), a = l.find(x => x.id === f.alumni);
  const pilihFoto = async e => { const b = e.target.files[0]; e.target.value = ""; if (!b) return; try { setFoto(await kecilkan(b)); } catch (x) { toast(x.message || "Foto tidak bisa dibaca.", "err"); } };
  const simpan = async () => {
    if (!f.judul.trim()) return toast("Judul kabar belum diisi.", "err");
    setSibuk(true); const id = uid("ak"), url = foto && L.blazeAktif() ? await unggahBerkas(`album/${id}.jpg`, foto, "image/jpeg") : "";
    const ok = await put("alumniKabar", id, { alumni: f.alumni || "", nama: a ? a.nama : "", lulus: a ? String(a.lulus) : "", judul: f.judul.trim(), isi: f.isi.trim(), ...(foto ? { foto: url || foto } : {}), publik: f.publik, ts: Date.now(), oleh: me().id });
    setSibuk(false); if (ok) { toast("Kabar alumni tampil di Kabar Pondok"); onClose(); }
  };
  return html`<${Sheet} open=${true} title="Tulis kabar alumni" onClose=${onClose}>
    <${Field} label="Tentang alumni"><select class="in" value=${f.alumni} onChange=${e => setF({ ...f, alumni: e.target.value })}><option value="">Umum / semua alumni</option>${l.map(x => html`<option value=${x.id}>${x.nama} (${x.lulus})</option>`)}</select></${Field}>
    <${Field} label="Judul"><input class="in" maxlength="90" value=${f.judul} placeholder="Misal: Lulus seleksi kuliah di Madinah" onInput=${e => setF({ ...f, judul: e.target.value })} /></${Field}>
    <${Field} label="Isi kabar"><textarea class="in" style="min-height:110px" maxlength="1500" value=${f.isi} onInput=${e => setF({ ...f, isi: e.target.value })}></textarea></${Field}>
    ${foto ? html`<div class="alm-foto"><img src=${foto} alt="Foto kabar" /><button type="button" class="icon-btn" aria-label="Hapus foto" onClick=${() => setFoto("")}><${Icon} n="x" s=${18} /></button></div>` : html`<label class="alm-pilih"><${Icon} n="camera" s=${20} />Tambah foto (boleh kosong)<input type="file" accept="image/*" hidden onChange=${pilihFoto} /></label>`}
    <label class="alm-umum"><input type="checkbox" class="sw" checked=${f.publik} onChange=${e => setF({ ...f, publik: e.target.checked })} /><span>Tampilkan juga untuk tamu<small>Tanpa ini, hanya akun pondok yang melihat. Pastikan alumni mengizinkan.</small></span></label>
    <${Btn} icon="send" disabled=${sibuk} onClick=${simpan}>${sibuk ? "Mengirim…" : "Bagikan ke Kabar"}</${Btn}></${Sheet}>`;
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
