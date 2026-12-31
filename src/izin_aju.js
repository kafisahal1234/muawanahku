// v5.48 Pengajuan izin pulang/keluar/jenguk dari HP wali → diputuskan Wadir Kesantrian / Mudir (musyrif melihat).
// mk_izinAju/<id> { santri, oleh: "w_<sid>", jenis: Perpulangan|Keluar|Jenguk, keluar, kembali (ISO), alasan ≤300 ("Sakit: …" = karena sakit, src/pesan_izin.js), penjemput ≤80, status: menunggu|disetujui|ditolak, ts,
//                   putusan?: { oleh, ts, catatan ≤200 }, izin?: id surat izin yang dibuat dari pengajuan ini }
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, Seg, Pill, Confirm } from "./ui.js";
import { all, get, put, del, toast, uid, dengarAju } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { pesanIzin, tulisAlasan, bacaAlasan, alasanUntukSurat, batasIsi } from "./pesan_izin.js";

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

// ---------- WALI ----------
// v5.52 pengajuan hanya lewat WhatsApp. v19.8 (keputusan pemilik 24 Des 2026): pengajuan DISIMPAN di aplikasi (mk_izinAju, status menunggu)
// dan pesan berformat TETAP dibuka di WhatsApp Kesantrian pondok santrinya. Wali melihat statusnya di sini. v25.4: kalimat pesannya di src/pesan_izin.js.
const WARNA_WALI = { menunggu: "emas", disetujui: "hijau", ditolak: "merah" };
export function AjuanWali({ s, kes, kirimWa }) {
  dengarAju(s.id); // kueri tersaring ananda; aman dipanggil setiap gambar ulang (hanya dipasang sekali)
  const [buka, setBuka] = useState(false), [batal, setBatal] = useState(null);
  const l = ajuanUntuk(s.id).slice(0, 6);
  return html`<section class="wl-card"><header class="wl-h"><div><small>Mengajukan izin</small><b>Ajukan izin ananda</b></div><span class="wl-hic hijau"><${Icon} n="door" s=${18} /></span></header>
    <p class="wl-note" style="margin:0 0 10px">${kes ? `Isi formulirnya, lalu pesan izin yang sudah tersusun terbuka di WhatsApp ${kes.pendek || kes.nama} (Kesantrian Pondok ${L.pondokOfSantri(s)}).` : "Isi formulirnya, lalu pengajuan masuk ke Kesantrian lewat aplikasi."} Jawabannya tampil di sini.</p>
    <${Btn} icon="door" onClick=${() => setBuka(true)}>Ajukan izin</${Btn}>
    ${l.length ? html`<div class="wl-list mt8">${l.map(a => { const [t] = STATUS[a.status] || STATUS.menunggu;
      return html`<div key=${a.id} class="wl-row"><span class=${"wl-ic " + (WARNA_WALI[a.status] || "emas")}><${Icon} n="door" s=${18} /></span>
        <span class="wl-kt"><b>${labelJenis(a.jenis)} · ${L.fmtDT(a.keluar)}</b><small>${a.alasan}${a.putusan && a.putusan.catatan ? ` · Catatan: ${a.putusan.catatan}` : ""}</small>
          ${a.izin ? html`<button type="button" class="link" onClick=${() => nav.go("izinView", { id: a.izin })}>Lihat surat izin</button>` : a.status === "menunggu" ? html`<button type="button" class="link" onClick=${() => setBatal(a)}>Batalkan pengajuan</button>` : null}</span>
        <em class=${WARNA_WALI[a.status] || "emas"}>${t}</em></div>`; })}</div>` : null}
    ${buka ? html`<${FormAju} s=${s} kes=${kes} kirimWa=${kirimWa} onClose=${() => setBuka(false)} />` : null}
    <${Confirm} open=${!!batal} danger title="Batalkan pengajuan?" text=${batal ? `${labelJenis(batal.jenis)} ${L.fmtDT(batal.keluar)}` : ""} yes="Batalkan" onNo=${() => setBatal(null)} onYes=${async () => { const a = batal; setBatal(null); if (await del("izinAju", a.id)) toast("Pengajuan dibatalkan"); }} /></section>`;
}
function FormAju({ s, kes, kirimWa, onClose }) {
  const now = L.sekarangWib(), b = new Date(now.getTime() + 864e5); b.setHours(8, 0, 0, 0); const k = new Date(b.getTime() + 2 * 864e5); k.setHours(17, 0, 0, 0);
  const [f, setF] = useState({ jenis: "Perpulangan", sebab: "biasa", keluar: lokal(b), kembali: lokal(k), alasan: "", penjemput: s.ayah ? `Bapak ${s.ayah} (ayah)` : "" }), [sibuk, setSibuk] = useState(false), [lihat, setLihat] = useState(false);
  // izin keluar biasanya sebentar: selama wali belum mengubah waktu kembali, usulannya 3 jam sesudah keluar, bukan 2 hari
  const usul = (jenis, keluar) => lokal(jenis === "Keluar" ? new Date(new Date(keluar).getTime() + 3 * 36e5) : k);
  const set = (x, v) => setF(o => { const n = { ...o, [x]: v }; if (x === "jenis" && o.kembali === usul(o.jenis, o.keluar)) n.kembali = usul(v, o.keluar); if (x === "keluar" && v && o.jenis === "Keluar" && o.kembali === usul("Keluar", o.keluar)) n.kembali = usul("Keluar", v); return n; }), jenguk = f.jenis === "Jenguk", sakit = !jenguk && f.sebab === "sakit", adaWa = !!(kes && L.waNomor(kes.hp));
  const ok = f.alasan.trim() && f.keluar && (jenguk || f.kembali > f.keluar);
  const iso = v => new Date(v.slice(0, 16) + ":00+07:00").toISOString(); // jam yang diisi = jam pondok (WIB), sama dengan yang tertulis di pesan
  const pesan = () => pesanIzin({ s, kes, f });
  const kirim = async () => {
    if (sibuk || !ok) return; setSibuk(true);
    const keluar = iso(f.keluar), rec = { santri: s.id, oleh: "w_" + s.id, jenis: f.jenis, keluar, kembali: jenguk ? keluar : iso(f.kembali),
      alasan: tulisAlasan(sakit ? "sakit" : "biasa", f.alasan), penjemput: jenguk ? "" : f.penjemput.trim().slice(0, 80), status: "menunggu", ts: Date.now() };
    const simpan = put("izinAju", uid("a"), rec); // disimpan dulu (tampil langsung), WhatsApp dibuka pada ketukan yang sama
    if (adaWa) kirimWa(kes.hp, pesan());
    const hasil = await simpan; setSibuk(false);
    if (hasil) { toast(adaWa ? "Pengajuan tersimpan. Tekan kirim di WhatsApp." : "Pengajuan terkirim. Jawabannya tampil di menu Izin ini."); onClose(); }
  };
  return html`<${Sheet} open=${true} title="Ajukan izin" onClose=${onClose}>
    <${Field} label="Jenis izin"><${Seg} items=${JENIS_AJU} value=${f.jenis} onChange=${v => set("jenis", v)} /></${Field}>
    <div class="aju-wkt"><${Field} label=${jenguk ? "Waktu jenguk" : "Tanggal pulang / keluar"}><input type="datetime-local" class="in" value=${f.keluar} onInput=${e => set("keluar", e.target.value)} /></${Field}>
      ${jenguk ? null : html`<${Field} label="Tanggal kembali"><input type="datetime-local" class="in" value=${f.kembali} onInput=${e => set("kembali", e.target.value)} /></${Field}>`}</div>
    ${jenguk ? null : html`<${Field} label="Karena" hint="Kesantrian yang memastikan saat memeriksa pengajuan."><${Seg} diam items=${[["biasa", "Izin biasa"], ["sakit", "Sakit"]]} value=${f.sebab} onChange=${v => set("sebab", v)} /></${Field}>`}
    <${Field} label=${sakit ? "Sakit apa" : "Keperluan"}><textarea class="in" maxlength=${batasIsi(sakit ? "sakit" : "biasa")} placeholder=${jenguk ? "Misal: menjenguk dan mengantar kebutuhan ananda" : sakit ? "Misal: demam sejak kemarin" : "Misal: acara keluarga"} value=${f.alasan} onInput=${e => set("alasan", e.target.value)}></textarea></${Field}>
    ${jenguk ? null : html`<${Field} label="Penjemput"><input class="in" maxlength="80" value=${f.penjemput} placeholder="Nama dan hubungan, misal Bapak Hasan (ayah)" onInput=${e => set("penjemput", e.target.value)} /></${Field}>`}
    ${!jenguk && f.kembali <= f.keluar ? html`<p class="small" style="color:#B8322A;margin:0 0 8px">Tanggal kembali harus setelah tanggal pulang.</p>` : null}
    ${adaWa ? html`<button type="button" class="link aju-lihat" aria-expanded=${lihat} onClick=${() => setLihat(!lihat)}>${lihat ? "Tutup isi pesan" : "Lihat isi pesan"}</button>${lihat ? html`<div class="aju-pesan">${pesan().split("\n").map(b => html`${b.split(/(\*[^*]+\*)/).map(x => (/^\*[^*]+\*$/.test(x) ? html`<b>${x.slice(1, -1)}</b>` : x.replace(/^_(.*)_$/, "$1")))}<br />`)}</div>` : null}`
      : html`<p class="small" style="margin:0 0 8px">Nomor WhatsApp Kesantrian Pondok ${L.pondokOfSantri(s)} belum tersedia, jadi WhatsApp tidak terbuka. Pengajuan tetap masuk ke Kesantrian lewat aplikasi.</p>`}
    <${Btn} icon=${adaWa ? "chat" : "check"} disabled=${!ok || sibuk} onClick=${kirim}>${adaWa ? "Kirim lewat WhatsApp" : "Kirim pengajuan"}</${Btn}></${Sheet}>`;
}

// ---------- STAF: daftar pengajuan ----------
export function IzinAjuan() {
  useApp();
  const st = me(), [tab, setTab] = useState("menunggu"), [tolak, setTolak] = useState(null), [cat, setCat] = useState(""), [sebab, setSebab] = useState({});
  const semua = all("izinAju").filter(a => bolehLihat(L.santriAman(a.santri), st)).sort((a, b) => b.ts - a.ts);
  const l = semua.filter(a => (tab === "menunggu" ? a.status === "menunggu" : a.status !== "menunggu")).slice(0, 60);
  // v19.8: "Setujui" sekali ketuk langsung membuat Surat Izin dari isi pengajuan (jenguk tanpa surat) dan menautkannya ke pengajuan.
  // Pengajuan hanya diubah kolom status/putusan/izin (aturan database), ditulis sebagian.
  // v25.4 pilihan wali (Izin biasa atau Sakit) menjadi pilihan awal; Kesantrian tetap yang memutuskan
  const karenaAju = a => sebab[a.id] || bacaAlasan(a.alasan).sebab;
  const putus = async (a, status, catatan = "") => {
    const kini = get("izinAju", a.id); if (!kini || kini.status !== "menunggu") return toast("Pengajuan ini sudah dijawab.", "info");
    const putusan = { oleh: st.id, ts: Date.now(), ...(catatan ? { catatan: catatan.slice(0, 200) } : {}) };
    let izin = "";
    if (status === "disetujui" && a.jenis !== "Jenguk") {
      const s = L.santriAman(a.santri), karena = karenaAju(a); izin = uid("i");
      const rec = { santri: a.santri, jenis: a.jenis === "Keluar" ? "Keluar" : "Perpulangan", sebab: karena, alasan: alasanUntukSurat(a.alasan, karena), keluar: new Date(a.keluar).toISOString(), kembali: new Date(a.kembali).toISOString(),
        penjemput: a.penjemput || (s.ayah && a.jenis !== "Keluar" ? `Bapak ${s.ayah} (ayah)` : ""), status: "aktif", oleh: st.id, ts: Date.now(), aju: a.id };
      if (!(await put("izin", izin, rec))) return;
    }
    if (await put("izinAju", a.id, { status, putusan, ...(izin ? { izin } : {}) }, { gabung: true })) toast(status === "disetujui" ? (izin ? "Disetujui · surat izin dibuat, wali mendapat kabar" : "Disetujui · wali mendapat kabar") : "Jawaban terkirim ke wali");
  };
  const tumpuk = a => L.izinAktif(a.santri).filter(i => new Date(i.keluar) < new Date(a.kembali) && new Date(a.keluar) < new Date(i.kembali));
  return html`<${SubHeader} title="Pengajuan Izin Wali" sub=${`${semua.filter(a => a.status === "menunggu").length} menunggu jawaban`}>
      <${Seg} items=${[["menunggu", "Menunggu"], ["selesai", "Sudah dijawab"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap">${l.length ? l.map(a => { const s = L.santriAman(a.santri), [t, w] = STATUS[a.status] || STATUS.menunggu, bisa = bolehPutus(s, st);
      return html`<${Card} key=${a.id}><div class="aju-st"><div><b>${s.nama}</b><small>Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama} · Pondok ${L.pondokOfSantri(s)}</small></div><${Pill} t=${t} tone=${w} /></div>
        <div class="kv"><span>Jenis</span><b>${labelJenis(a.jenis)}</b></div>
        <div class="kv"><span>${a.jenis === "Jenguk" ? "Waktu" : "Keluar"}</span><b>${L.fmtDT(a.keluar)}</b></div>${a.jenis === "Jenguk" ? null : html`<div class="kv"><span>Kembali</span><b>${L.fmtDT(a.kembali)}</b></div>`}
        <div class="kv"><span>${a.jenis !== "Jenguk" && bacaAlasan(a.alasan).sebab === "sakit" ? "Sakit" : "Keperluan"}</span><b>${a.jenis === "Jenguk" ? a.alasan : bacaAlasan(a.alasan).isi}</b></div>${a.penjemput ? html`<div class="kv"><span>Penjemput</span><b>${a.penjemput}</b></div>` : null}
        <div class="kv"><span>Diajukan</span><b>${L.fmtDT(new Date(a.ts).toISOString())}</b></div>
        ${a.putusan ? html`<div class="kv"><span>Dijawab</span><b>${(L.staffById(a.putusan.oleh) || {}).pendek || "—"} · ${L.fmtDT(new Date(a.putusan.ts).toISOString())}${a.putusan.catatan ? ` · ${a.putusan.catatan}` : ""}</b></div>` : null}
        ${a.status === "menunggu" && tumpuk(a).length ? html`<p class="small t-red" style="margin:8px 0 0">Santri ini masih punya izin yang berlaku sampai ${L.fmtDT(tumpuk(a)[0].kembali)}.</p>` : null}
        ${a.status === "menunggu" && bisa && a.jenis !== "Jenguk" ? html`<div class="mt8"><${Field} label="Karena" hint="Izin biasa mengurangi nilai kehadiran, sakit tidak."><${Seg} diam items=${[["biasa", "Izin biasa"], ["sakit", "Sakit"]]} value=${karenaAju(a)} onChange=${v => setSebab({ ...sebab, [a.id]: v })} /></${Field}></div>` : null}
        ${a.status === "menunggu" && bisa ? html`<div class="btn-row mt8"><${Btn} kind="outline" onClick=${() => { setCat(""); setTolak(a); }}>Belum disetujui</${Btn}><${Btn} icon="check" onClick=${() => putus(a, "disetujui")}>${a.jenis === "Jenguk" ? "Setujui" : "Setujui & buat surat izin"}</${Btn}></div>` : null}
        ${a.status === "menunggu" && !bisa ? html`<p class="small" style="margin:8px 0 0">Diputuskan oleh Wadir Kesantrian / Mudir.</p>` : null}
        ${a.status === "disetujui" && a.jenis !== "Jenguk" && bisa && !a.izin ? html`<div class="mt8"><${Btn} kind="ghost" icon="file" onClick=${() => nav.go("suratIzin", { aju: a.id })}>Buat surat izin saat santri keluar</${Btn}></div>` : null}
        ${a.izin ? html`<div class="mt8"><${Btn} kind="ghost" icon="file" onClick=${() => nav.go("izinView", { id: a.izin })}>Lihat surat izin</${Btn}></div>` : null}</${Card}>`; })
      : html`<${Card}><${Empty} t=${tab === "menunggu" ? "Tidak ada pengajuan yang menunggu." : "Belum ada pengajuan yang dijawab."} icon="door" /></${Card}>`}</div>
    <${Sheet} open=${!!tolak} title="Belum disetujui" onClose=${() => setTolak(null)}>
      <${Field} label="Catatan untuk wali (opsional)"><textarea class="in" maxlength="200" placeholder="Misal: mohon ajukan setelah ujian selesai" value=${cat} onInput=${e => setCat(e.target.value)}></textarea></${Field}>
      <${Btn} onClick=${async () => { const a = tolak; setTolak(null); await putus(a, "ditolak", cat.trim()); }}>Kirim jawaban</${Btn}></${Sheet}>`;
}
