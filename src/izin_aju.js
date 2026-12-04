// v5.48 Pengajuan izin pulang/keluar/jenguk dari HP wali → diputuskan Wadir Kesantrian / Mudir (musyrif melihat).
// mk_izinAju/<id> { santri, oleh: "w_<sid>", jenis: Perpulangan|Keluar|Jenguk, keluar, kembali (ISO), alasan ≤300, penjemput ≤80, status: menunggu|disetujui|ditolak, ts,
//                   putusan?: { oleh, ts, catatan ≤200 }, izin?: id surat izin yang dibuat dari pengajuan ini }
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, Seg, Pill, Confirm } from "./ui.js";
import { all, get, put, del, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

export const JENIS_AJU = [["Perpulangan", "Pulang"], ["Keluar", "Keluar"], ["Jenguk", "Jenguk"]];
const labelJenis = j => (JENIS_AJU.find(x => x[0] === j) || [j, j])[1];
const STATUS = { menunggu: ["Menunggu", "gold"], disetujui: ["Disetujui", "green"], ditolak: ["Belum disetujui", "red"] };
const lokal = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 16); };
export const ajuanUntuk = sid => all("izinAju").filter(a => a.santri === sid).sort((a, b) => b.ts - a.ts);
// pemutus: Wadir Kesantrian pondok santri itu, atau Mudir (umum / pondok itu)
export function bolehPutus(s, st = me()) {
  if (!st || !s) return false; const p = L.pondokOfSantri(s), r = st.roles || [];
  return (r.includes("wadir_kesantrian") && (!st.pondok || st.pondok === p)) || (r.includes("mudir") && (L.mudirPondok(st) || []).includes(p));
}
const bolehLihat = (s, st = me()) => bolehPutus(s, st) || (L.asramaById(s.asrama) || {}).musyrif === (st && st.id);
export const ajuanMenunggu = (st = me()) => all("izinAju").filter(a => a.status === "menunggu" && bolehLihat(L.santriAman(a.santri), st));

// ---------- WALI (v5.52, keputusan pengguna): formulir izin → dikirim lewat WhatsApp ke Wadir Kesantrian ----------
// Pengurus lebih sering membuka WA daripada aplikasi, jadi pengajuan TIDAK disimpan di aplikasi; aplikasi hanya menyusun pesan berformat.
const tglWa = v => { if (!v) return "-"; const d = new Date(v); return `${["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getDay()]}, ${d.getDate()} ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][d.getMonth()]} ${d.getFullYear()} pukul ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };
export function AjuanWali({ s, kes, kirimWa }) {
  const [buka, setBuka] = useState(false);
  return html`<section class="wl-card"><header class="wl-h"><div><small>Mengajukan izin</small><b>Kirim lewat WhatsApp</b></div><span class="wl-hic hijau"><${Icon} n="chat" s=${18} /></span></header>
    <p class="wl-note" style="margin:0 0 10px">Isi formulir singkat, lalu pesan izin berformat langsung terbuka di WhatsApp ${kes ? (kes.pendek || kes.nama) + " (Wadir Kesantrian)" : "Wadir Kesantrian"}.</p>
    <${Btn} icon="chat" onClick=${() => setBuka(true)}>Ajukan izin via WhatsApp</${Btn}>
    ${buka ? html`<${FormAju} s=${s} kes=${kes} kirimWa=${kirimWa} onClose=${() => setBuka(false)} />` : null}</section>`;
}
function FormAju({ s, kes, kirimWa, onClose }) {
  const now = L.sekarangWib(), b = new Date(now.getTime() + 864e5); b.setHours(8, 0, 0, 0); const k = new Date(b.getTime() + 2 * 864e5); k.setHours(17, 0, 0, 0);
  const [f, setF] = useState({ jenis: "Perpulangan", keluar: lokal(b), kembali: lokal(k), alasan: "", penjemput: s.ayah ? `Bapak ${s.ayah} (ayah)` : "" });
  const set = (x, v) => setF(o => ({ ...o, [x]: v })), jenguk = f.jenis === "Jenguk";
  const ok = f.alasan.trim() && f.keluar && (jenguk || f.kembali > f.keluar);
  const pesan = () => [`Assalamu'alaikum warahmatullahi wabarakatuh${kes ? ", " + (kes.pendek || kes.nama) : ""}.`, "", `*PENGAJUAN IZIN ${jenguk ? "JENGUK" : f.jenis === "Keluar" ? "KELUAR" : "PULANG"} SANTRI*`,
    `Nama santri : ${s.nama}`, `NIS : ${s.nis || "-"}`, `Kelas : ${s.kelas}`, `Asrama : ${L.asramaAman(s.asrama).nama}`, `Jenis izin : ${labelJenis(f.jenis)}`,
    jenguk ? `Waktu jenguk : ${tglWa(f.keluar)}` : `Tanggal pulang/keluar : ${tglWa(f.keluar)}`, ...(jenguk ? [] : [`Tanggal kembali : ${tglWa(f.kembali)}`]),
    `Keterangan : ${f.alasan.trim()}`, ...(!jenguk && f.penjemput.trim() ? [`Penjemput : ${f.penjemput.trim()}`] : []), "", "Mohon izinnya, Ustadz. Jazakumullahu khairan."].join("\n");
  return html`<${Sheet} open=${true} title="Ajukan izin" onClose=${onClose}>
    <${Field} label="Jenis izin"><${Seg} items=${JENIS_AJU} value=${f.jenis} onChange=${v => set("jenis", v)} /></${Field}>
    <div class="aju-wkt"><${Field} label=${jenguk ? "Waktu jenguk" : "Tanggal pulang / keluar"}><input type="datetime-local" class="in" value=${f.keluar} onInput=${e => set("keluar", e.target.value)} /></${Field}>
      ${jenguk ? null : html`<${Field} label="Tanggal kembali"><input type="datetime-local" class="in" value=${f.kembali} onInput=${e => set("kembali", e.target.value)} /></${Field}>`}</div>
    <${Field} label="Keterangan"><textarea class="in" maxlength="300" placeholder=${jenguk ? "Misal: menjenguk dan mengantar kebutuhan ananda" : "Misal: acara keluarga"} value=${f.alasan} onInput=${e => set("alasan", e.target.value)}></textarea></${Field}>
    ${jenguk ? null : html`<${Field} label="Penjemput"><input class="in" maxlength="80" value=${f.penjemput} placeholder="Nama dan hubungan, misal Bapak Hasan (ayah)" onInput=${e => set("penjemput", e.target.value)} /></${Field}>`}
    ${!jenguk && f.kembali <= f.keluar ? html`<p class="small" style="color:#B8322A;margin:0 0 8px">Tanggal kembali harus setelah tanggal pulang.</p>` : null}
    ${kes ? null : html`<p class="small" style="margin:0 0 8px">Nomor WhatsApp Wadir Kesantrian belum diisi Admin. Silakan hubungi pondok.</p>`}
    <${Btn} icon="chat" disabled=${!ok || !kes} onClick=${() => { kirimWa(kes.hp, pesan()); onClose(); }}>Kirim ke WhatsApp</${Btn}></${Sheet}>`;
}

// ---------- STAF: daftar pengajuan ----------
export function IzinAjuan() {
  useApp();
  const st = me(), [tab, setTab] = useState("menunggu"), [tolak, setTolak] = useState(null), [cat, setCat] = useState("");
  const semua = all("izinAju").filter(a => bolehLihat(L.santriAman(a.santri), st)).sort((a, b) => b.ts - a.ts);
  const l = semua.filter(a => (tab === "menunggu" ? a.status === "menunggu" : a.status !== "menunggu")).slice(0, 60);
  const putus = async (a, status, catatan = "") => {
    const baru = { ...a, status, putusan: { oleh: st.id, ts: Date.now(), ...(catatan ? { catatan: catatan.slice(0, 200) } : {}) } }; delete baru.id;
    if (await put("izinAju", a.id, baru)) toast(status === "disetujui" ? "Disetujui · wali mendapat kabar" : "Jawaban terkirim ke wali");
  };
  return html`<${SubHeader} title="Pengajuan Izin Wali" sub=${`${semua.filter(a => a.status === "menunggu").length} menunggu jawaban`}>
      <${Seg} items=${[["menunggu", "Menunggu"], ["selesai", "Sudah dijawab"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap">${l.length ? l.map(a => { const s = L.santriAman(a.santri), [t, w] = STATUS[a.status] || STATUS.menunggu, bisa = bolehPutus(s, st);
      return html`<${Card} key=${a.id}><div class="aju-st"><div><b>${s.nama}</b><small>Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama} · Pondok ${L.pondokOfSantri(s)}</small></div><${Pill} t=${t} tone=${w} /></div>
        <div class="kv"><span>Jenis</span><b>${labelJenis(a.jenis)}</b></div>
        <div class="kv"><span>${a.jenis === "Jenguk" ? "Waktu" : "Keluar"}</span><b>${L.fmtDT(a.keluar)}</b></div>${a.jenis === "Jenguk" ? null : html`<div class="kv"><span>Kembali</span><b>${L.fmtDT(a.kembali)}</b></div>`}
        <div class="kv"><span>Keperluan</span><b>${a.alasan}</b></div>${a.penjemput ? html`<div class="kv"><span>Penjemput</span><b>${a.penjemput}</b></div>` : null}
        <div class="kv"><span>Diajukan</span><b>${L.fmtDT(new Date(a.ts).toISOString())}</b></div>
        ${a.putusan ? html`<div class="kv"><span>Dijawab</span><b>${(L.staffById(a.putusan.oleh) || {}).pendek || "—"} · ${L.fmtDT(new Date(a.putusan.ts).toISOString())}${a.putusan.catatan ? ` · ${a.putusan.catatan}` : ""}</b></div>` : null}
        ${a.status === "menunggu" && bisa ? html`<div class="btn-row mt8"><${Btn} kind="outline" onClick=${() => { setCat(""); setTolak(a); }}>Belum disetujui</${Btn}><${Btn} icon="check" onClick=${() => putus(a, "disetujui")}>Setujui</${Btn}></div>` : null}
        ${a.status === "menunggu" && !bisa ? html`<p class="small" style="margin:8px 0 0">Diputuskan oleh Wadir Kesantrian / Mudir.</p>` : null}
        ${a.status === "disetujui" && a.jenis !== "Jenguk" && bisa && !a.izin ? html`<div class="mt8"><${Btn} kind="ghost" icon="file" onClick=${() => nav.go("suratIzin", { aju: a.id })}>Buat surat izin saat santri keluar</${Btn}></div>` : null}
        ${a.izin ? html`<div class="mt8"><${Btn} kind="ghost" icon="file" onClick=${() => nav.go("izinView", { id: a.izin })}>Lihat surat izin</${Btn}></div>` : null}</${Card}>`; })
      : html`<${Card}><${Empty} t=${tab === "menunggu" ? "Tidak ada pengajuan yang menunggu." : "Belum ada pengajuan yang dijawab."} icon="door" /></${Card}>`}</div>
    <${Sheet} open=${!!tolak} title="Belum disetujui" onClose=${() => setTolak(null)}>
      <${Field} label="Catatan untuk wali (opsional)"><textarea class="in" maxlength="200" placeholder="Misal: mohon ajukan setelah ujian selesai" value=${cat} onInput=${e => setCat(e.target.value)}></textarea></${Field}>
      <${Btn} onClick=${async () => { const a = tolak; setTolak(null); await putus(a, "ditolak", cat.trim()); }}>Kirim jawaban</${Btn}></${Sheet}>`;
}
