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

// ---------- WALI: tombol + formulir + daftar ----------
export function AjuanWali({ s }) {
  useApp();
  const [buka, setBuka] = useState(false), [hapus, setHapus] = useState(null), l = ajuanUntuk(s.id);
  return html`<section class="wl-card"><header class="wl-h"><div><small>Mengajukan izin</small><b>Ajukan dari aplikasi</b></div><span class="wl-hic biru"><${Icon} n="door" s=${18} /></span></header>
    <p class="wl-note" style="margin:0 0 10px">Ajukan izin pulang, keluar sebentar, atau jenguk. Wadir Kesantrian akan memeriksa dan memberi jawaban di sini.</p>
    <${Btn} icon="plus" onClick=${() => setBuka(true)}>Ajukan izin</${Btn}>
    ${l.length ? html`<div class="wl-list mt8">${l.slice(0, 6).map(a => { const [t, w] = STATUS[a.status] || STATUS.menunggu;
      return html`<div class="wl-row aju-row"><span class=${"wl-ic " + (w === "green" ? "hijau" : w === "red" ? "merah" : "emas")}><${Icon} n="door" s=${18} /></span>
        <span class="wl-kt"><b>${labelJenis(a.jenis)}</b><small>${L.fmtDT(a.keluar)}${a.jenis === "Jenguk" ? "" : ` sampai ${L.fmtDT(a.kembali)}`}</small>
          ${a.putusan && a.putusan.catatan ? html`<small class="aju-cat">Catatan ustadz: ${a.putusan.catatan}</small>` : null}</span>
        <span class="aju-ka"><${Pill} t=${t} tone=${w} />${a.status === "menunggu" ? html`<button type="button" class="link" onClick=${() => setHapus(a)}>Batalkan</button>` : null}</span></div>`; })}</div>` : null}
    ${buka ? html`<${FormAju} s=${s} onClose=${() => setBuka(false)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Batalkan pengajuan?" text="Pengajuan yang belum diperiksa akan dihapus." yes="Batalkan pengajuan" onYes=${async () => { const a = hapus; setHapus(null); if (await del("izinAju", a.id)) toast("Pengajuan dibatalkan"); }} onNo=${() => setHapus(null)} /></section>`;
}
function FormAju({ s, onClose }) {
  const now = L.sekarangWib(), b = new Date(now.getTime() + 864e5); b.setHours(8, 0, 0, 0); const k = new Date(b.getTime() + 2 * 864e5); k.setHours(17, 0, 0, 0);
  const [f, setF] = useState({ jenis: "Perpulangan", keluar: lokal(b), kembali: lokal(k), alasan: "", penjemput: s.ayah ? `Bapak ${s.ayah} (ayah)` : "" }), [sibuk, setSibuk] = useState(false);
  const set = (x, v) => setF(o => ({ ...o, [x]: v })), jenguk = f.jenis === "Jenguk";
  const ok = f.alasan.trim() && f.keluar && (jenguk || f.kembali > f.keluar);
  const kirim = async () => {
    if (!ok || sibuk) return; setSibuk(true);
    const kel = new Date(f.keluar).toISOString(), kem = jenguk ? kel : new Date(f.kembali).toISOString();
    const r = await put("izinAju", uid("aj"), { santri: s.id, oleh: "w_" + s.id, jenis: f.jenis, keluar: kel, kembali: kem, alasan: f.alasan.trim().slice(0, 300), penjemput: (f.penjemput || "").trim().slice(0, 80), status: "menunggu", ts: Date.now() });
    setSibuk(false); if (r) { toast("Pengajuan terkirim. Jawaban akan muncul di halaman ini."); onClose(); }
  };
  return html`<${Sheet} open=${true} title="Ajukan izin" onClose=${onClose}>
    <${Field} label="Jenis"><${Seg} items=${JENIS_AJU} value=${f.jenis} onChange=${v => set("jenis", v)} /></${Field}>
    <div class="aju-wkt"><${Field} label=${jenguk ? "Waktu jenguk" : "Keluar"}><input type="datetime-local" class="in" value=${f.keluar} onInput=${e => set("keluar", e.target.value)} /></${Field}>
      ${jenguk ? null : html`<${Field} label="Kembali"><input type="datetime-local" class="in" value=${f.kembali} onInput=${e => set("kembali", e.target.value)} /></${Field}>`}</div>
    <${Field} label="Keperluan"><textarea class="in" maxlength="300" placeholder=${jenguk ? "Misal: menjenguk dan mengantar kebutuhan ananda" : "Misal: acara keluarga"} value=${f.alasan} onInput=${e => set("alasan", e.target.value)}></textarea></${Field}>
    ${jenguk ? null : html`<${Field} label="Penjemput"><input class="in" maxlength="80" value=${f.penjemput} placeholder="Nama dan hubungan, misal Bapak Hasan (ayah)" onInput=${e => set("penjemput", e.target.value)} /></${Field}>`}
    ${!jenguk && f.kembali <= f.keluar ? html`<p class="small" style="color:#B8322A;margin:0 0 8px">Waktu kembali harus setelah waktu keluar.</p>` : null}
    <${Btn} icon="send" disabled=${!ok || sibuk} onClick=${kirim}>${sibuk ? "Mengirim…" : "Kirim pengajuan"}</${Btn}></${Sheet}>`;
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
