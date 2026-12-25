// v9.4 Catatan Kesehatan (saran 15) & Prestasi santri (saran 16), daftar alpa berturut-turut (saran 18).
// mk_kesehatan/<id> {santri, mulai, keluhan, penanganan "istirahat"|"berobat", tempat, obat, sembuh (tanggal | ""), oleh, ts}
// mk_prestasi/<id>  {santri, tanggal, lomba, capaian, tingkat, penyelenggara, rapor (tampil di rapor akhir semester), oleh, ts}
// Wali hanya membaca catatan ananda (kueri tersaring + aturan database).
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Btn, Empty, Field, Sheet, SearchBox, Confirm } from "./ui.js";
import { all, put, del, uid, toast } from "./store.js";
import * as L from "./logic.js";
import { me, has } from "./common.js";
import { logUbah } from "./s_koreksi.js";

export const TINGKAT = ["Pondok", "Kecamatan", "Kabupaten/Kota", "Provinsi", "Nasional", "Internasional"];
const nm = s => s.nama, urutNama = (a, b) => nm(a).localeCompare(nm(b));

// santri yang boleh diisi akun ini
export function santriUrusan(jenis) {
  const m = me(); if (!m) return [];
  if (has("admin") || (jenis === "kesehatan" && has("petugas_kesehatan")) || (has("wadir_kesantrian") && !m.pondok) || (jenis === "prestasi" && (has("wadir_tahfidz") || has("wadir_kurikulum")))) return L.santriList(); // v19.8 petugas kesehatan & Wadir Kesantrian tanpa pondok: semua santri
  const pd = new Set([...(has("mudir") ? L.mudirPondok(m) || [] : []), ...(has("wadir_kesantrian") && m.pondok ? [m.pondok] : [])]);
  const a = L.asramaOf(m.id), h = jenis === "prestasi" ? L.halaqahOf(m.id) : null;
  return L.santriList().filter(s => pd.has(L.pondokOfSantri(s)) || (a && s.asrama === a.id) || (h && s.halaqah === h.id));
}
const lingkup = (jenis, { p, aid }) => santriUrusan(jenis).filter(s => (!p || p === "all" || L.pondokOfSantri(s) === p) && (!aid || s.asrama === aid));
const lamaSakit = r => { const n = Math.round((L.parseYmd(r.sembuh || L.today()) - L.parseYmd(r.mulai)) / 864e5) + (r.sembuh ? 0 : 1); return `${Math.max(1, n)} hari`; };
const urutKes = l => l.sort((a, b) => (!!a.sembuh - !!b.sembuh) || b.mulai.localeCompare(a.mulai) || b.ts - a.ts);
export const kesehatanSantri = sid => urutKes(all("kesehatan").filter(r => r.santri === sid));
export const prestasiSantri = sid => all("prestasi").filter(r => r.santri === sid).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
// dicetak di rapor akhir semester: yang ditandai & terjadi pada semester berjalan
// prestasi di masa libur setelah semester ganjil tetap ditulis di rapor semester ganjil
export const prestasiRapor = (sid, rg) => { const st = L.setelan(), akhir = rg.sampai === st.ganjilSelesai ? L.addDays(st.genapMulai, -1) : rg.sampai;
  return prestasiSantri(sid).filter(r => r.rapor && r.tanggal >= rg.dari && r.tanggal <= akhir).slice(0, 3); };

function PilihSatu({ list, onPilih }) {
  const [q, setQ] = useState(""), k = q.trim().toLowerCase();
  const l = list.filter(s => !k || `${s.nama} ${s.panggilan || ""} ${s.nis || ""} ${s.kelas}`.toLowerCase().includes(k)).sort(urutNama);
  return html`<${SearchBox} value=${q} onInput=${setQ} ph="Cari nama, NIS, atau kelas" />
    <div class="list cs-pilih">${l.slice(0, 60).map(s => html`<button type="button" key=${s.id} class="row" onClick=${() => onPilih(s.id)}><span class="row-t"><b>${s.nama}</b><small>Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama}</small></span><${Icon} n="right" s=${18} /></button>`)}
      ${l.length ? null : html`<${Empty} t="Santri tidak ditemukan." icon="users" />`}</div>`;
}
const NamaPilih = ({ sid, onGanti }) => { const s = L.santriAman(sid); return html`<div class="cs-nama"><div><b>${s.nama}</b><small>Kelas ${s.kelas || "—"}</small></div>${onGanti ? html`<button type="button" class="link" onClick=${onGanti}>Ganti santri</button>` : null}</div>`; };

// simpan & hapus bersama (perubahan dan penghapusan tercatat di riwayat perubahan)
async function simpanCatatan(col, id, isi, ket) {
  const lama = id && all(col).find(r => r.id === id), now = L.kini();
  const { id: _, ...asal } = lama || {};
  const ok = await put(col, id || uid(col === "kesehatan" ? "ks" : "pr"), lama ? { ...asal, ...isi, diubah: { oleh: me().id, ts: now } } : { ...isi, oleh: me().id, ts: now });
  if (ok && lama) await logUbah("ubah", col, id, ket, lama);
  return ok;
}
function TombolHapus({ col, r, ket, onSelesai }) {
  const [tanya, setTanya] = useState(false);
  return html`<div class="mt8"><${Btn} kind="ghost" icon="trash" onClick=${() => setTanya(true)}>Hapus catatan</${Btn}></div>
    <${Confirm} open=${tanya} danger title="Hapus catatan ini?" text=${ket} yes="Hapus" onNo=${() => setTanya(false)} onYes=${async () => { setTanya(false); if (await del(col, r.id)) { await logUbah("hapus", col, r.id, ket, r); toast("Catatan dihapus"); onSelesai(); } }} />`;
}

// ---------------- kesehatan ----------------
function FormSehat({ f0, list, onClose }) {
  const [f, setF] = useState(f0), set = (k, v) => setF(o => ({ ...o, [k]: v })), baru = !f0.id;
  const nama = () => L.santriAman(f.santri).nama;
  const isi = (tambah = {}) => ({ santri: f.santri, mulai: f.mulai, keluhan: f.keluhan.trim(), penanganan: f.penanganan, tempat: f.penanganan === "berobat" ? (f.tempat || "").trim() : "", obat: (f.obat || "").trim(), sembuh: f.sembuh || "", ...tambah });
  const simpan = async tambah => {
    if (!f.keluhan.trim()) return toast("Tulis keluhannya dulu.", "err");
    if (!f.mulai || f.mulai > L.today()) return toast("Tanggal mulai sakit belum benar.", "err");
    if (await simpanCatatan("kesehatan", f0.id, isi(tambah), `Kesehatan ${nama()}`)) { toast(tambah && tambah.sembuh ? "Alhamdulillah, ditandai sembuh" : "Catatan kesehatan tersimpan"); onClose(); }
  };
  if (!f.santri) return html`<${Sheet} open=${true} title="Siapa yang sakit?" onClose=${onClose}><${PilihSatu} list=${list} onPilih=${id => set("santri", id)} /></${Sheet}>`;
  return html`<${Sheet} open=${true} title=${baru ? "Catat santri sakit" : "Catatan kesehatan"} onClose=${onClose}>
    <${NamaPilih} sid=${f.santri} onGanti=${baru ? () => set("santri", "") : null} />
    <${Field} label="Keluhan"><input class="in" maxlength="120" value=${f.keluhan} placeholder="Misal: demam dan batuk" onInput=${e => set("keluhan", e.target.value)} /></${Field}>
    <${Field} label="Sakit sejak"><input type="date" class="in" max=${L.today()} value=${f.mulai} onInput=${e => set("mulai", e.target.value)} /></${Field}>
    <div class="field"><span>Penanganan</span><${Seg} items=${[["istirahat", "Istirahat di asrama"], ["berobat", "Izin berobat"]]} value=${f.penanganan} onChange=${v => set("penanganan", v)} /></div>
    ${f.penanganan === "berobat" ? html`<${Field} label="Berobat ke"><input class="in" maxlength="80" value=${f.tempat || ""} placeholder="Misal: Puskesmas, klinik" onInput=${e => set("tempat", e.target.value)} /></${Field}>` : null}
    <${Field} label="Obat yang diberikan"><input class="in" maxlength="160" value=${f.obat || ""} placeholder="Boleh dikosongkan" onInput=${e => set("obat", e.target.value)} /></${Field}>
    ${!baru && !f0.sembuh ? html`<${Btn} icon="check" onClick=${() => simpan({ sembuh: L.today() })}>Sudah sembuh</${Btn}><div class="mt8"><${Btn} kind="ghost" onClick=${() => simpan()}>Simpan perubahan</${Btn}></div>`
      : html`<${Btn} icon="check" onClick=${() => simpan()}>Simpan</${Btn}>`}
    ${!baru && f0.sembuh ? html`<div class="mt8"><${Btn} kind="ghost" onClick=${() => simpan({ sembuh: "" })}>Masih sakit</${Btn}></div>` : null}
    ${baru ? null : html`<${TombolHapus} col="kesehatan" r=${f0} ket=${`Kesehatan ${nama()} · ${f0.keluhan}`} onSelesai=${onClose} />`}</${Sheet}>`;
}
const teksSehat = r => [r.penanganan === "berobat" ? `Izin berobat${r.tempat ? " ke " + r.tempat : ""}` : "Istirahat di asrama", r.obat && "Obat: " + r.obat].filter(Boolean).join(" · ");
const BarisSehat = ({ r, nama, onClick }) => html`<button type="button" class="row cs-br" disabled=${!onClick} onClick=${onClick}><span class="row-t"><b>${nama ? L.santriAman(r.santri).nama : r.keluhan}</b>
  <small>${nama ? r.keluhan + " · " : ""}sejak ${L.fmtTgl(r.mulai)}</small><small>${teksSehat(r)}</small>${L.sakitPerluKonfirmasi(r) ? html`<small class="t-red">Perlu dicek: masih sakit atau sudah sembuh?</small>` : null}</span><span class=${"cs-tanda " + (r.sembuh ? "baik" : "sakit")}>${r.sembuh ? `Sembuh, ${lamaSakit(r)}` : `Hari ke-${parseInt(lamaSakit(r), 10)}`}</span></button>`;
// v19.8 konfirmasi sekali ketuk untuk catatan sakit > 7 hari: "Sudah sembuh" (hari ini) atau "Masih sakit" (dicek hari ini, ditanya lagi 7 hari lagi)
async function konfirmasiSakit(r, sembuh) {
  const isi = sembuh ? { sembuh: L.today() } : { dicek: L.today() };
  if (await put("kesehatan", r.id, { ...isi, diubah: { oleh: me().id, ts: L.kini() } }, { gabung: true })) {
    await logUbah("ubah", "kesehatan", r.id, `Kesehatan ${L.santriAman(r.santri).nama}: ${sembuh ? "sudah sembuh" : "masih sakit"}`, r);
    toast(sembuh ? "Alhamdulillah, ditandai sembuh" : "Tercatat masih sakit");
  }
}
const KonfirmasiSakit = ({ r }) => html`<div class="btn-row cs-konf" style="margin:-2px 0 10px"><${Btn} kind="ghost" onClick=${() => konfirmasiSakit(r, false)}>Masih sakit</${Btn}><${Btn} icon="check" onClick=${() => konfirmasiSakit(r, true)}>Sudah sembuh</${Btn}></div>`;

export function Kesehatan({ p, aid }) {
  useApp();
  const list = lingkup("kesehatan", { p, aid }), ids = new Set(list.map(s => s.id)), [f, setF] = useState(null), [tab, setTab] = useState("kini");
  const l = urutKes(all("kesehatan").filter(r => ids.has(r.santri))), sakit = l.filter(r => !r.sembuh), sembuh = l.filter(r => r.sembuh), tampil = tab === "kini" ? sakit : sembuh;
  return html`<${SubHeader} title="Kesehatan Santri" sub=${aid ? "Asrama " + L.asramaAman(aid).nama : p && p !== "all" ? "Pondok " + p : "Semua santri"}>
      <${Seg} items=${[["kini", `Sedang sakit (${sakit.length})`], ["lalu", "Sudah sembuh"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap cs"><${Btn} icon="plus" onClick=${() => setF({ santri: "", mulai: L.today(), keluhan: "", penanganan: "istirahat", tempat: "", obat: "", sembuh: "" })}>Catat santri sakit</${Btn}>
      <${Card}>${tampil.length ? html`<div class="list">${tampil.slice(0, 100).map(r => html`<${BarisSehat} key=${r.id} r=${r} nama=${true} onClick=${() => setF({ ...r })} />${L.sakitPerluKonfirmasi(r) ? html`<${KonfirmasiSakit} key=${r.id + "k"} r=${r} />` : null}`)}</div>`
        : html`<${Empty} t=${tab === "kini" ? "Alhamdulillah, tidak ada santri yang sakit." : "Belum ada riwayat."} icon="check" />`}</${Card}>
      <p class="cs-ket">Selama belum ditandai sembuh, santri ini otomatis berstatus Sakit saat guru membuka absen, dan mutaba'ah yang kosong pada hari sakit tidak dinilai. Guru tetap bisa mengubah absennya. Catatan lebih dari 7 hari tanpa tanda sembuh perlu dicek: masih sakit atau sudah sembuh?</p></div>
    ${f ? html`<${FormSehat} f0=${f} list=${list} onClose=${() => setF(null)} />` : null}`;
}

// ---------------- prestasi ----------------
function FormPrestasi({ f0, list, onClose }) {
  const [f, setF] = useState(f0), set = (k, v) => setF(o => ({ ...o, [k]: v })), baru = !f0.id;
  const simpan = async () => {
    if (!f.lomba.trim() || !f.capaian.trim()) return toast("Nama kegiatan dan capaian wajib diisi.", "err");
    if (!f.tanggal) return toast("Tanggal belum diisi.", "err");
    if (await simpanCatatan("prestasi", f0.id, { santri: f.santri, tanggal: f.tanggal, lomba: f.lomba.trim(), capaian: f.capaian.trim(), tingkat: f.tingkat, penyelenggara: (f.penyelenggara || "").trim(), rapor: !!f.rapor }, `Prestasi ${L.santriAman(f.santri).nama}`)) { toast("Prestasi tersimpan"); onClose(); }
  };
  if (!f.santri) return html`<${Sheet} open=${true} title="Prestasi milik siapa?" onClose=${onClose}><${PilihSatu} list=${list} onPilih=${id => set("santri", id)} /></${Sheet}>`;
  return html`<${Sheet} open=${true} title=${baru ? "Tambah prestasi" : "Ubah prestasi"} onClose=${onClose}>
    <${NamaPilih} sid=${f.santri} onGanti=${baru ? () => set("santri", "") : null} />
    <${Field} label="Lomba atau kegiatan"><input class="in" maxlength="80" value=${f.lomba} placeholder="Misal: Musabaqah Hifdzil Qur'an 5 juz" onInput=${e => set("lomba", e.target.value)} /></${Field}>
    <${Field} label="Capaian"><input class="in" maxlength="40" value=${f.capaian} placeholder="Misal: Juara 1" onInput=${e => set("capaian", e.target.value)} /></${Field}>
    <div class="btn-row"><${Field} label="Tingkat"><select class="in" value=${f.tingkat} onChange=${e => set("tingkat", e.target.value)}>${TINGKAT.map(t => html`<option value=${t}>${t}</option>`)}</select></${Field}>
      <${Field} label="Tanggal"><input type="date" class="in" value=${f.tanggal} onInput=${e => set("tanggal", e.target.value)} /></${Field}></div>
    <${Field} label="Penyelenggara"><input class="in" maxlength="80" value=${f.penyelenggara || ""} placeholder="Boleh dikosongkan" onInput=${e => set("penyelenggara", e.target.value)} /></${Field}>
    <label class="cs-cek"><input type="checkbox" checked=${!!f.rapor} onChange=${e => set("rapor", e.target.checked)} /><span><b>Tulis di rapor</b><small>Tampil di rapor akhir semester, paling banyak 3 prestasi.</small></span></label>
    <${Btn} icon="check" onClick=${simpan}>Simpan</${Btn}>${baru ? null : html`<${TombolHapus} col="prestasi" r=${f0} ket=${`Prestasi ${L.santriAman(f.santri).nama} · ${f0.lomba}`} onSelesai=${onClose} />`}</${Sheet}>`;
}
const BarisPrestasi = ({ r, nama, onClick }) => html`<button type="button" class="row cs-br" disabled=${!onClick} onClick=${onClick}><span class="row-t"><b>${nama ? L.santriAman(r.santri).nama : r.lomba}</b>
  <small>${nama ? r.lomba : [r.penyelenggara, L.fmtTgl(r.tanggal)].filter(Boolean).join(" · ")}</small>${nama ? html`<small>${[r.penyelenggara, L.fmtTgl(r.tanggal), r.rapor && "ditulis di rapor"].filter(Boolean).join(" · ")}</small>` : null}</span><span class="cs-tanda emas">${r.capaian}<i>${r.tingkat}</i></span></button>`;

export function Prestasi({ p, aid }) {
  useApp();
  const list = lingkup("prestasi", { p, aid }), ids = new Set(list.map(s => s.id)), [f, setF] = useState(null);
  const l = all("prestasi").filter(r => ids.has(r.santri)).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.ts - a.ts);
  return html`<${SubHeader} title="Prestasi Santri" sub=${`${aid ? "Asrama " + L.asramaAman(aid).nama : p && p !== "all" ? "Pondok " + p : "Semua santri"} · ${l.length} prestasi`} />
    <div class="wrap cs"><${Btn} icon="plus" onClick=${() => setF({ santri: "", tanggal: L.today(), lomba: "", capaian: "", tingkat: "Kabupaten/Kota", penyelenggara: "", rapor: true })}>Tambah prestasi</${Btn}>
      <${Card}>${l.length ? html`<div class="list">${l.slice(0, 150).map(r => html`<${BarisPrestasi} key=${r.id} r=${r} nama=${true} onClick=${() => setF({ ...r })} />`)}</div>` : html`<${Empty} t="Belum ada prestasi yang dicatat." icon="award" />`}</${Card}></div>
    ${f ? html`<${FormPrestasi} f0=${f} list=${list} onClose=${() => setF(null)} />` : null}`;
}

// ---------------- rincian santri (staf) & akun wali ----------------
export function KartuCatatan({ s }) {
  const k = kesehatanSantri(s.id), r = prestasiSantri(s.id), sk = !k.length && L.sakitAktif(s.id); // v19.8 tanpa akses rincian: hanya "sedang sakit" dari cermin
  return html`${sk ? html`<${Card} title="Kesehatan" cls="cs"><p class="small">Sedang sakit sejak ${L.fmtTgl(sk.mulai)}. Rincian keluhan dan obat hanya bisa dibuka pengurus kesehatan.</p></${Card}>` : null}${r.length ? html`<${Card} title="Prestasi" cls="cs"><div class="list">${r.map(x => html`<${BarisPrestasi} key=${x.id} r=${x} />`)}</div></${Card}>` : null}
    ${k.length ? html`<${Card} title="Kesehatan" cls="cs"><div class="list">${k.slice(0, 12).map(x => html`<${BarisSehat} key=${x.id} r=${x} />`)}</div></${Card}>` : null}`;
}
export function KesehatanWali({ s }) {
  const l = kesehatanSantri(s.id); if (!l.length) return null;
  const kini = L.sakitAktif(s.id); // wali: catatan yang belum ditandai sembuh tetap "Belum sembuh" (tanpa tanda perlu dicek)
  return html`<section class="wl-card cs"><header class="wl-h"><div><small>Kesehatan</small><b>${kini ? "Ananda sedang sakit" : "Alhamdulillah, ananda sehat"}</b></div></header>
    <div class="wl-list">${l.slice(0, 10).map(r => html`<div key=${r.id} class="wl-row"><span class=${"wl-ic " + (r.sembuh ? "hijau" : "emas")}><${Icon} n=${r.sembuh ? "check" : "alert"} s=${18} /></span>
      <span class="wl-kt"><b>${r.keluhan}</b><small>${L.fmtTgl(r.mulai)} · ${teksSehat(r)}</small></span><em class=${r.sembuh ? "hijau" : "emas"}>${r.sembuh ? "Sembuh" : "Belum sembuh"}</em></div>`)}</div></section>`;
}
export function PrestasiWali({ s }) {
  const l = prestasiSantri(s.id); if (!l.length) return null;
  return html`<section class="wl-card cs"><header class="wl-h"><div><small>Prestasi ananda</small><b>${l.length} prestasi</b></div></header>
    <div class="wl-list">${l.map(r => html`<div key=${r.id} class="wl-row"><span class="wl-ic emas"><${Icon} n="award" s=${18} /></span>
      <span class="wl-kt"><b>${r.capaian}, ${r.lomba}</b><small>${["Tingkat " + r.tingkat, r.penyelenggara, L.fmtTgl(r.tanggal)].filter(Boolean).join(" · ")}</small></span></div>`)}</div></section>`;
}

// ---------------- alpa berturut-turut ----------------
export const BATAS_ALPA = 2;
export function santriAlpa(l) { return l.map(s => ({ s, a: L.alpaBeruntun(s) })).filter(x => x.a.n >= BATAS_ALPA).sort((x, y) => y.a.n - x.a.n || urutNama(x.s, y.s)); }
export function lingkupAlpa(st) {
  const r = st.roles || [], a = L.asramaOf(st.id), pd = new Set([...(r.includes("mudir") ? L.mudirPondok(st) || [] : []), ...(r.includes("wadir_kesantrian") && st.pondok ? [st.pondok] : [])]);
  return L.santriList().filter(s => r.includes("wadir_tahfidz") || r.includes("wadir_kurikulum") || pd.has(L.pondokOfSantri(s)) || (a && s.asrama === a.id));
}
export function AlpaBeruntun() {
  useApp();
  const l = santriAlpa(lingkupAlpa(me()));
  return html`<${SubHeader} title="Alpa Berturut-turut" sub=${`${l.length} santri, ${BATAS_ALPA} hari atau lebih`} /><div class="wrap cs"><${Card}>${l.length ? html`<div class="list">${l.map(({ s, a }) => html`<button type="button" key=${s.id} class="row cs-br" onClick=${() => nav.go("santri", { sid: s.id, tab: "hadir" })}>
      <span class="row-t"><b>${s.nama}</b><small>Kelas ${s.kelas} · Asrama ${L.asramaAman(s.asrama).nama}</small><small>Sejak ${L.fmtTgl(a.dari)}</small></span><span class="cs-tanda sakit">${a.n} hari</span></button>`)}</div>` : html`<${Empty} t="Tidak ada santri yang alpa berturut-turut." icon="check" />`}</${Card}>
    <p class="cs-ket">Dihitung dari absen halaqah dan kelas. Hari yang belum diabsen dilewati.</p></div>`;
}
