// v6.5 Jadwal kunjungan/jenguk santri (keputusan pengguna): dikelola Kesantrian (Wadir Kesantrian pondoknya, Mudir, Admin),
// tampil di Beranda wali (kunjungan terdekat ≤ 14 hari) + notifikasi H-1 pukul 19.00 ke wali pondok itu.
// mk_kunjungan/<id> { pondok: "" (semua) | "29" | "21", tanggal: "YYYY-MM-DD", mulai: "08.00", selesai: "11.00", catatan ≤300, oleh, ts }
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, Confirm } from "./ui.js";
import { all, put, del, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

const BLN3 = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const fmtHari = t => L.fmtTgl(t);
const bln3 = t => BLN3[L.parseYmd(t).getMonth()];
const jam = k => `${k.mulai || "?"}${k.selesai ? "–" + k.selesai : ""} WIB`;
// pondok yang boleh diatur akun ini: Admin/Mudir umum = semua; Mudir/Wadir Kesantrian per pondok = pondoknya
export function bolehAtur() {
  const m = nav.user && nav.user.kind === "staff" && me(); if (!m) return null; const r = m.roles || [];
  if (r.includes("admin") || (r.includes("mudir") && !m.mudirPondok)) return ["", "29", "21"];
  if (r.includes("mudir")) return L.mudirPondok(m);
  if (r.includes("wadir_kesantrian")) return m.pondok ? [m.pondok] : ["", "29", "21"];
  return null;
}
const pondokWali = () => { const s = nav.user && nav.user.kind === "wali" ? L.santriById(nav.user.id) : null; return s ? L.pondokOfSantri(s) : null; };
const urut = l => l.sort((a, b) => (a.tanggal + (a.mulai || "")).localeCompare(b.tanggal + (b.mulai || "")));
export const kunjunganUntuk = p => urut(all("kunjungan").filter(k => k.tanggal && (!k.pondok || !p || k.pondok === p)));

// ---------- kartu Beranda wali ----------
export function KartuKunjungan({ s }) {
  const T = L.today(), batas = L.addDays(T, 14), k = kunjunganUntuk(L.pondokOfSantri(s)).find(x => x.tanggal >= T && x.tanggal <= batas);
  if (!k) return null;
  const sisa = Math.round((L.parseYmd(k.tanggal) - L.parseYmd(T)) / 864e5), kapan = sisa === 0 ? "Hari ini" : sisa === 1 ? "Besok" : `${sisa} hari lagi`;
  return html`<button type="button" class="kj-kartu" onClick=${() => nav.go("kunjungan")}>
    <span class="kj-tgl"><b>${L.parseYmd(k.tanggal).getDate()}</b><small>${bln3(k.tanggal)}</small></span>
    <span class="kj-t"><small>Jadwal kunjungan · ${kapan}</small><b>${fmtHari(k.tanggal)}</b><em>${jam(k)}${k.catatan ? " · " + k.catatan : ""}</em></span><${Icon} n="right" s=${18} /></button>`;
}

const KOSONG = { pondok: "", tanggal: "", mulai: "08.00", selesai: "11.00", catatan: "" };
export function Kunjungan() {
  useApp();
  const atur = bolehAtur(), pw = pondokWali(), T = L.today(), [lalu, setLalu] = useState(false), [form, setForm] = useState(null), [hapus, setHapus] = useState(null);
  const semua = kunjunganUntuk(pw), akan = semua.filter(k => k.tanggal >= T), sudah = semua.filter(k => k.tanggal < T).reverse();
  const bisa = k => atur && atur.includes(k.pondok || "");
  const simpan = async () => {
    const f = form; if (!f.tanggal) return toast("Isi tanggal kunjungan.", "err");
    if (!/^\d{1,2}[.:]\d{2}$/.test(f.mulai) || (f.selesai && !/^\d{1,2}[.:]\d{2}$/.test(f.selesai))) return toast("Tulis jam seperti 08.00", "err");
    const id = f.id || uid(), d = { pondok: f.pondok || "", tanggal: f.tanggal, mulai: f.mulai.replace(":", "."), selesai: (f.selesai || "").replace(":", "."), catatan: (f.catatan || "").trim().slice(0, 300), oleh: me().id, ts: Date.now() };
    if (await put("kunjungan", id, d)) { toast("Jadwal kunjungan disimpan"); setForm(null); }
  };
  const baris = k => html`<div class="kj-row" key=${k.id}>
    <span class="kj-tgl kecil"><b>${L.parseYmd(k.tanggal).getDate()}</b><small>${bln3(k.tanggal)}</small></span>
    <span class="kj-t"><b>${fmtHari(k.tanggal)}</b><em>${jam(k)}${pw ? "" : ` · ${k.pondok ? "Pondok " + k.pondok : "Semua pondok"}`}</em>${k.catatan ? html`<small>${k.catatan}</small>` : null}</span>
    ${bisa(k) ? html`<span class="kj-aksi"><button type="button" aria-label="Ubah" onClick=${() => setForm({ ...k })}><${Icon} n="edit" s=${18} /></button><button type="button" aria-label="Hapus" onClick=${() => setHapus(k)}><${Icon} n="trash" s=${18} /></button></span>` : null}</div>`;
  return html`<${SubHeader} title="Jadwal Kunjungan" sub=${pw ? `Pondok ${pw}` : "Jenguk santri oleh wali"} />
    <div class="wrap">
      ${atur ? html`<${Btn} onClick=${() => setForm({ ...KOSONG, pondok: atur.length === 1 ? atur[0] : "" })}><${Icon} n="plus" s=${18} /> Tambah jadwal kunjungan</${Btn}>` : null}
      <${Card} title="Akan datang">${akan.length ? html`<div class="kj-list">${akan.map(baris)}</div>` : html`<${Empty} t=${atur ? "Belum ada jadwal. Tambahkan agar wali mendapat pengingat sehari sebelumnya." : "Belum ada jadwal kunjungan."} icon="calendar" />`}</${Card}>
      ${sudah.length ? html`<button type="button" class="link kj-lalu" onClick=${() => setLalu(!lalu)}>${lalu ? "Sembunyikan" : "Tampilkan"} kunjungan yang sudah lewat (${sudah.length})</button>${lalu ? html`<${Card}><div class="kj-list lewat">${sudah.slice(0, 30).map(baris)}</div></${Card}>` : null}` : null}
      <p class="fab-note">${pw ? "Pengingat dikirim ke HP sehari sebelumnya pukul 19.00." : "Wali mendapat pengingat di HP sehari sebelum kunjungan pukul 19.00."}</p></div>
    <${Sheet} open=${!!form} title=${form && form.id ? "Ubah jadwal kunjungan" : "Jadwal kunjungan baru"} onClose=${() => setForm(null)}>${form ? html`
      ${atur.length > 1 ? html`<${Field} label="Berlaku untuk"><select value=${form.pondok} onChange=${e => setForm({ ...form, pondok: e.target.value })}>${atur.map(p => html`<option value=${p}>${p ? "Pondok " + p : "Semua pondok"}</option>`)}</select></${Field}>` : html`<p class="small">Berlaku untuk ${form.pondok ? "Pondok " + form.pondok : "semua pondok"}</p>`}
      <${Field} label="Tanggal"><input type="date" value=${form.tanggal} min=${form.id ? undefined : T} onInput=${e => setForm({ ...form, tanggal: e.target.value })} /></${Field}>
      <div class="kj-jam"><${Field} label="Mulai"><input inputmode="decimal" value=${form.mulai} placeholder="08.00" onInput=${e => setForm({ ...form, mulai: e.target.value })} /></${Field}>
        <${Field} label="Selesai"><input inputmode="decimal" value=${form.selesai} placeholder="11.00" onInput=${e => setForm({ ...form, selesai: e.target.value })} /></${Field}></div>
      <${Field} label="Keterangan (boleh kosong)"><textarea rows="3" maxlength="300" placeholder="Mis. Wali menunggu di aula, santri dipanggil per asrama" value=${form.catatan} onInput=${e => setForm({ ...form, catatan: e.target.value })}></textarea></${Field}>
      <${Btn} onClick=${simpan}>Simpan</${Btn}>` : null}</${Sheet}>
    <${Confirm} open=${!!hapus} title="Hapus jadwal kunjungan?" text=${hapus ? fmtHari(hapus.tanggal) : ""} yes="Hapus" danger onYes=${async () => { await del("kunjungan", hapus.id); toast("Jadwal dihapus"); setHapus(null); }} onNo=${() => setHapus(null)} />`;
}
