import { useState, useRef, useEffect } from "preact/hooks";
import { diIos } from "./dalam_android.js";
import { unduhPdf, htmlKePdf } from "./pdf.js";
import { html, nav, useApp, Icon, Tile, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, Confirm, SearchBox } from "./ui.js";
import { all, get, put, toast, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me, bolehBap, SantriPicker, compressImage, MenuEvaluasi } from "./common.js";
import { useDownloads, unduh } from "./s_system.js";
import { AiBtn, useAIRun } from "./s_ai.js";
import { tanyaAI, SISTEM_DASAR } from "./ai.js";
import { TombolKoreksi } from "./s_koreksi.js";
import { TombolKabarIzin, TombolKabarBap } from "./s_wa.js";
import { Evaluasi } from "./s_laporan.js";
import { evKesantrian, denganLalu } from "./evaluasi.js";
import { logUbah, hapusData } from "./s_koreksi.js";
import { siapkanStempel } from "./stempel.js";
import { ajuanMenunggu } from "./izin_aju.js";
import { bacaAlasan } from "./pesan_izin.js";
import { ringkasSehat, bolehLihatSehat } from "./sehat_data.js"; // v19.8 cek kesehatan bulanan
import { aksesBap, bapRentang, sehatBulan } from "./rekap_pimpinan.js"; // v19.9 Mudir & Yayasan: rekap saja
import { rekapPimpinan } from "./cek_sehat.js";
import { TINDAKAN, tindakanById, namaTindakan, saranTindakan, suratUntukBap, buatSurat, siapSurat, nomorIzin, nomorBap, selesaiSkorsing } from "./surat.js";

const inPondok = (p, sid) => { const s = L.santriById(sid); return s && (!p || L.pondokOfSantri(s) === p); };
const pondokSaya = () => { const m = me() || {}; return m.pondok || (L.asramaOf(m.id) || {}).pondok || "29"; };

export function Kesantrian({ pondok }) {
  useApp();
  const p = pondok === "all" ? null : (pondok || pondokSaya());
  const iz = L.izinAktif().filter(i => inPondok(p, i.santri));
  const lambat = iz.filter(L.terlambat);
  const bln = L.today().slice(0, 7), bap = aksesBap() ? all("bap").filter(b => inPondok(p, b.santri) && (b.tanggal || "").startsWith(bln)) : { length: bapRentang(p ? [p] : null, { dari: bln + "-01", sampai: L.today() }).n };
  const ro = !p || !me().roles.includes("wadir_kesantrian");
  const aju = ajuanMenunggu().filter(a => inPondok(p, a.santri)).length; // v19.8 pengajuan izin wali lewat aplikasi
  // v19.8 satu arti "sedang sakit" (L.sakitAktif); catatan > 7 hari tanpa tanda sembuh perlu dikonfirmasi
  const sakit = [...new Set(all("kesehatan").filter(r => inPondok(p, r.santri)).map(r => r.santri))].map(id => L.sakitAktif(id)).filter(Boolean), cekSakit = sakit.filter(L.sakitPerluKonfirmasi).length;
  return html`<${SubHeader} title=${p ? "Kesantrian · Pondok " + p : "Kesantrian · Semua pondok"} sub=${ro ? "Pemantauan" : "Wadir Kesantrian · " + me().pendek} />
    <div class="wrap"><${Card}><div class="stats"><${Stat} label="Izin aktif" value=${iz.length} sub="santri" /><${Stat} label="Belum kembali" value=${lambat.length} sub="terlambat" tone=${lambat.length ? "red" : ""} /><${Stat} label="BAP bulan ini" value=${bap.length} tone="gold" /></div></${Card}>
    ${ro ? html`<${MenuEvaluasi} ket="Pilih yang ingin dievaluasi" items=${[
      { ic: "chart", w: "purple", t: "Rekap Kesantrian", d: "Ringkasan izin, pelanggaran, mutaba'ah, dan MOTD. Bulanan, tengah semester, semester.", go: () => nav.go("rekapKesantrian", { pondok: p }) },
      { ic: "door", w: "coral", t: "Izin & Pelanggaran", d: "Daftar izin / pulang santri (aktif & selesai), poin pelanggaran, dan BAP terbaru.", n: iz.length, nl: "sedang izin", tone: lambat.length ? "red" : iz.length ? "gold" : "", go: () => nav.go("gabung", { jenis: "izinPelanggaran", pondok: p }) },
      { ic: "moon", w: "indigo", t: "Asrama & Mutaba'ah", d: "Ibadah, adab, dan ceklis musyrif per asrama.", go: () => nav.go("rekapAsrama") },
      !bolehLihatSehat(me()) && rekapPimpinan(me()) ? (() => { const r = sehatBulan(p ? [p] : null, bln); return { ic: "sehat", w: "teal", t: "Cek Kesehatan Bulanan", d: "Rekap angka tiap bulan, tanpa nama santri.", n: r.ada ? r.merah + r.kuning : null, nl: r.ada ? `perlu perhatian · ${r.dicek} dari ${r.total} dicek` : "", tone: r.merah ? "red" : r.kuning ? "gold" : "", go: () => nav.go("cekSehat") }; })() : null,
      bolehLihatSehat(me()) ? (() => { const rs = ringkasSehat(me(), p ? [p] : null); return { ic: "sehat", w: "teal", t: "Cek Kesehatan Bulanan", d: "Berat, tinggi, IMT, tekanan darah, gula darah, dan keluhan santri tiap bulan.", n: rs.ditandai.length, nl: `perlu perhatian · ${rs.dicek} dari ${rs.total} dicek`, tone: rs.merah.length ? "red" : rs.ditandai.length ? "gold" : "", go: () => nav.go("cekSehat", { tab: "rekap" }) }; })() : null,
      { ic: "user", w: "blue", t: "Histori Santri", d: "Cari satu santri: poin, riwayat izin, BAP, dan catatannya.", go: () => nav.go("histori", { pondok: p }) },
      me().roles.includes("mudir") ? { ic: "sparkle", w: "teal", t: "Pengajuan Izin Wali", d: "Izin yang diajukan wali lewat aplikasi. Setujui sekali ketuk, surat izin langsung dibuat.", n: aju, nl: "menunggu", tone: aju ? "gold" : "", go: () => nav.go("izinAjuan") } : null,
      me().roles.includes("mudir") ? { ic: "clipboard", w: "emerald", t: "Ceklis Musyrif", d: "Tugas harian wali asrama: yang sudah dan belum dikerjakan.", go: () => nav.go("rekapKhidmah", { pondok: p || "all" }) } : null]} />`
    : html`<${Card} title="Menu Kesantrian"><div class="tiles">
      ${!ro ? html`<${Tile} icon="file" label="Surat Izin" color="coral" onClick=${() => nav.go("suratIzin")} />
      <${Tile} icon="door" label="Catat Kembali" color="emerald" badge=${iz.length || null} onClick=${() => nav.go("catatKembali")} />
      <${Tile} icon="chat" label="Pengajuan Wali" color="teal" badge=${aju || null} onClick=${() => nav.go("izinAjuan")} />
      <${Tile} icon="clipboard" label="Form BAP" color="orange" onClick=${() => nav.go("formBap")} />` : null}
      ${bolehLihatSehat(me()) ? html`<${Tile} icon="sehat" label="Cek Kesehatan" color="teal" onClick=${() => nav.go("cekSehat")} />` : null}
      <${Tile} icon="edit" label="Riwayat & Koreksi" color="slate" onClick=${() => nav.go("riwayatModul", { modul: "kesantrian" })} />
      <${Tile} icon="user" label="Histori Santri" color="blue" onClick=${() => nav.go("histori", { pondok: p })} />
      <${Tile} icon="chart" label="Rekap Kesantrian" color="purple" onClick=${() => nav.go("rekapKesantrian", { pondok: p })} />
      <${Tile} icon="moon" label="Rekap Asrama" color="indigo" onClick=${() => nav.go("rekapAsrama")} />
      <${Tile} icon="door" label="Izin & Pelanggaran" color="pink" onClick=${() => nav.go("gabung", { jenis: "izinPelanggaran", pondok: p })} />
      ${me().roles.includes("mudir") ? html`<${Tile} icon="clipboard" label="Ceklis Musyrif" color="emerald" onClick=${() => nav.go("rekapKhidmah", { pondok: p || "all" })} />` : null}
</div></${Card}>`}
    <${Card} title="Santri sedang izin" right=${html`<${Pill} t=${iz.length + " santri"} tone="gold" />`}>${iz.length ? html`<div class="list">${iz.map(i => { const s = L.santriAman(i.santri);
      return html`<${Row} name=${s.nama} sub=${`Kelas ${s.kelas} · ${i.jenis} · kembali ${L.fmtDT(i.kembali)}`} right=${html`<${Pill} t=${L.terlambat(i) ? "Terlambat" : L.belumDicatat(i) ? "Belum dicatat kembali" : i.jenis === "Keluar" ? "Keluar" : i.jenis === "Skorsing" ? "Skorsing" : "Di rumah"} tone=${L.terlambat(i) || i.jenis === "Skorsing" ? "red" : "gold"} />`} onClick=${() => nav.go("izinView", { id: i.id })} />`; })}</div>`
      : html`<${Empty} t="Tidak ada santri yang sedang izin." icon="check" />`}</${Card}></div>`;
}

const local = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 16); };
export const SEBAB_IZIN = [["biasa", "Izin biasa"], ["sakit", "Sakit"]];
export const KET_SEBAB = "Absen halaqah, kelas, dan Mutaba'ah terisi sendiri sampai dicatat kembali. Izin biasa mengurangi nilai, sakit tidak.";
export function SuratIzin({ edit, aju: ajuId }) {
  useApp();
  const ed = edit ? get("izin", edit) : null, aju = ajuId ? get("izinAju", ajuId) : null;
  const p = ed ? L.pondokOfSantri(L.santriAman(ed.santri)) : pondokSaya(), list = L.santriList().filter(s => L.pondokOfSantri(s) === p);
  const now = L.sekarangWib(), back = new Date(now.getTime() + 2 * 864e5); back.setHours(17, 0, 0, 0);
  const [f, setF] = useState(() => ed ? { santri: ed.santri, jenis: ed.jenis, sebab: ed.sebab || "biasa", alasan: ed.alasan || "", keluar: local(new Date(ed.keluar)), kembali: local(new Date(ed.kembali)), penjemput: ed.penjemput || "", ...(ed.kembaliAktual ? { tiba: local(new Date(ed.kembaliAktual)) } : {}) }
    : aju ? { santri: aju.santri, jenis: aju.jenis === "Keluar" ? "Keluar" : "Perpulangan", sebab: bacaAlasan(aju.alasan).sebab, alasan: bacaAlasan(aju.alasan).isi, keluar: local(now), kembali: local(new Date(aju.kembali)), penjemput: aju.penjemput || "" }
    : { santri: "", jenis: "Perpulangan", sebab: "biasa", alasan: "", keluar: local(now), kembali: local(back), penjemput: "" });
  const set = (k, v) => setF(x => {
    const n = { ...x, [k]: v };
    if (k === "santri" && !x.penjemput && v) { const s = L.santriById(v); if (s && s.ayah && n.jenis !== "Keluar") n.penjemput = `Bapak ${s.ayah} (ayah)`; }
    if (k === "jenis" && v === "Keluar") { const t = L.sekarangWib(); t.setHours(t.getHours() + 3, 0, 0, 0); n.kembali = local(t); if (/\((ayah|ibu)\)$/.test(x.penjemput)) n.penjemput = ""; }
    return n; });
  const sw = f.santri ? L.santriAman(f.santri) : null;
  const [ask, setAsk] = useState(false);
  // v19.8 izin lain milik santri ini yang masih berlaku dan waktunya bertumpuk dengan izin yang sedang diisi
  const tumpuk = f.santri && f.keluar && f.kembali ? L.izinAktif(f.santri).filter(i => i.id !== edit && new Date(i.keluar) < new Date(f.kembali) && new Date(f.keluar) < new Date(i.kembali)) : [];
  const save = async () => {
    setAsk(false);
    if (ed) {
      // v19.8: hanya kolom isian surat yang ditulis (digabung); terlambat dihitung ulang dari jam tiba bila santri sudah kembali
      const { tiba, ...isi } = f, kembali = new Date(f.kembali).toISOString(), aktual = ed.kembaliAktual ? (tiba ? new Date(tiba).toISOString() : ed.kembaliAktual) : null;
      const baru = { ...isi, keluar: new Date(f.keluar).toISOString(), kembali, ...(aktual ? { kembaliAktual: aktual, telat: telatTiba({ kembali }, aktual) } : {}), diubah: { oleh: me().id, ts: Date.now() } };
      if (await put("izin", edit, baru, { gabung: true })) { await logUbah("ubah", "izin", edit, `Surat izin ${L.santriAman(f.santri).nama}`, ed); toast("Surat izin diperbarui. Surat ikut menyesuaikan."); nav.back(); }
      return;
    }
    const id = uid("i");
    if (await put("izin", id, { ...f, keluar: new Date(f.keluar).toISOString(), kembali: new Date(f.kembali).toISOString(), status: "aktif", oleh: me().id, ts: Date.now() })) { if (aju) await put("izinAju", ajuId, { izin: id }, { gabung: true }); toast("Izin tersimpan, langsung tampil di akun wali"); nav.replace("izinView", { id }); }
  };
  const ok = f.santri && f.alasan && f.keluar && f.kembali && f.kembali > f.keluar && (!f.tiba || f.tiba >= f.keluar);
  return html`<${SubHeader} title=${ed ? "Ubah Surat Izin" : "Surat Izin"} sub=${`Kesantrian Pondok ${p} · ${me().pendek}`} />
    <div class="wrap">
    <${Card} title="Data izin"><${Field} label="Santri"><${SantriPicker} list=${list} value=${f.santri} onChange=${v => set("santri", v)} /></${Field}>
      <${Field} label="Jenis izin"><${Seg} items=${[["Perpulangan", "Perpulangan"], ["Keluar", "Keluar"]]} value=${f.jenis} onChange=${v => set("jenis", v)} /></${Field}>
      <${Field} label="Karena" hint=${KET_SEBAB}><${Seg} items=${SEBAB_IZIN} value=${f.sebab} onChange=${v => set("sebab", v)} /></${Field}>
      <${Field} label=${f.sebab === "sakit" ? "Sakit apa" : "Alasan"} hint=${f.sebab === "sakit" ? "Terbaca wali asrama, Kesantrian, Mudir, dan orang tuanya. Guru lain hanya melihat kata Sakit." : "Terbaca juga di menu Asrama milik musyrifnya."}><textarea class="in" value=${f.alasan} placeholder=${f.sebab === "sakit" ? "Misal: demam, berobat di rumah" : "Misal: acara keluarga"} onInput=${e => set("alasan", e.target.value)}></textarea></${Field}></${Card}>
    <${Card} title="Waktu dan penjemput"><div class="btn-row waktu-2"><${Field} label="Keluar"><input type="datetime-local" class="in" value=${f.keluar} onInput=${e => set("keluar", e.target.value)} /></${Field}>
      <${Field} label="Kembali"><input type="datetime-local" class="in" value=${f.kembali} onInput=${e => set("kembali", e.target.value)} /></${Field}></div>
      <${Field} label=${f.jenis === "Keluar" ? "Pendamping" : "Penjemput"} hint=${sw ? (sw.hpWali ? `No. HP mengikuti data wali: ${sw.hpWali}` : "No. HP mengikuti data wali (diisi Admin di biodata santri).") : ""}><input class="in" value=${f.penjemput} placeholder=${f.jenis === "Keluar" ? "Misal: Ust. pembina asrama" : "Nama dan hubungan, misal Bapak Hasan (ayah)"} onInput=${e => set("penjemput", e.target.value)} /></${Field}>
      ${f.tiba != null ? html`<${Field} label="Tiba di pondok" hint="Terlambat dihitung ulang dari jam tiba ini."><input type="datetime-local" class="in" value=${f.tiba} onInput=${e => set("tiba", e.target.value)} /></${Field}>
        ${f.tiba && f.tiba < f.keluar ? html`<p class="small" style="color:#B8322A;margin:0 0 8px">Jam tiba tidak boleh sebelum jam keluar.</p>` : null}` : null}</${Card}>
    ${tumpuk.length ? html`<div class="note"><${Icon} n="alert" s=${18} /><span>Santri ini masih punya izin yang berlaku: ${tumpuk.map(i => `${i.jenis} ${L.fmtDT(i.keluar)} sampai ${L.fmtDT(i.kembali)}`).join("; ")}. Periksa dulu agar tidak tercatat dua kali${ed ? "" : ", atau catat kembali izin yang lama"}.</span></div>` : null}
    <div class="sticky-act"><${Btn} disabled=${!ok} onClick=${() => setAsk(true)} icon="check">${ed ? "Simpan perubahan" : "Simpan surat izin"}</${Btn}></div>
    <${Confirm} open=${ask} title=${ed ? "Simpan perubahan izin?" : "Simpan surat izin?"} text=${ok ? `${L.santriAman(f.santri).nama} · ${f.jenis} sampai ${L.fmtDT(new Date(f.kembali).toISOString())}.${tumpuk.length ? " Santri ini masih punya izin lain yang berlaku." : ""}` : ""} yes="Simpan" onYes=${save} onNo=${() => setAsk(false)} /></div>`;
}

export function IzinView({ id }) {
  useApp();
  const i0 = get("izin", id), i = i0 && (!nav.user || nav.user.kind !== "wali" || i0.santri === nav.user.id) ? i0 : null; if (!i) return html`<${SubHeader} title="Surat Izin" /><div class="wrap"><${Empty} t="Data tidak ditemukan." /></div>`;
  const s = L.santriAman(i.santri), a = L.asramaAman(s.asrama), sk = i.jenis === "Skorsing", alasan = L.alasanSurat(i, nav.user);
  return html`<${SubHeader} title=${sk ? "Skorsing" : "Surat Izin"} sub=${i.status === "aktif" ? "Sedang berlaku" : "Sudah kembali"} />
    <div class="wrap"><div class="surat"><h4>${sk ? "SKORSING" : "SURAT IZIN " + i.jenis.toUpperCase()}</h4><p class="c">No. ${nomorIzin(i)} · Pondok ${L.pondokOfSantri(s)}</p>
      <div class="kv"><span>Nama santri</span><b>${s.nama}</b></div><div class="kv"><span>Kelas / asrama</span><b>${s.kelas} · ${a.nama}</b></div>
      ${sk ? null : html`<div class="kv"><span>Karena</span><b>${i.sebab === "sakit" ? "Sakit" : "Izin biasa"}</b></div>`}${alasan == null ? null : html`<div class="kv"><span>Alasan</span><b>${alasan}</b></div>`}<div class="kv"><span>Keluar</span><b>${L.fmtDT(i.keluar)}</b></div><div class="kv"><span>Kembali</span><b>${L.fmtDT(i.kembali)}</b></div>
      ${(i.perpanjang || []).map(x => html`<div class="kv"><span>Waktu ditambah</span><b>Semula ${L.fmtDT(x.dari)}${alasan == null || !x.alasan ? "" : ` · ${x.alasan}`}</b></div>`)}
      <div class="kv"><span>${i.jenis === "Keluar" ? "Pendamping" : "Penjemput"}</span><b>${i.penjemput || "—"}</b></div>${s.hpWali ? html`<div class="kv"><span>No. HP wali</span><b>${s.hpWali}</b></div>` : null}<div class="kv"><span>Dicatat oleh</span><b>${(L.staffById(i.oleh) || { nama: '—' }).nama}</b></div>
      ${i.status !== "aktif" ? html`<div class="kv"><span>Kembali pada</span><b>${L.fmtDT(i.kembaliAktual)} ${i.telat ? "· terlambat" : ""}</b></div>` : null}</div>
    ${alasan == null ? html`<p class="small" style="margin:10px 2px 0">Rincian sakit dan suratnya hanya dibuka wali asrama dan Kesantrian.</p>` : html`<div class="mt12"><${Btn} kind="outline" icon="file" onClick=${() => sk && i.bap ? nav.go("surat", { jenis: "skorsing", id: i.bap }) : nav.go("surat", { jenis: "izin", id: i.id })}>${sk ? "Lihat surat skorsing" : "Lihat & cetak surat izin"}</${Btn}></div>`}
    ${bolehCatat(i) ? html`<div class="mt12"><${Btn} icon="check" onClick=${() => nav.go("catatKembali", { id: i.id })}>${sk ? "Catat kembali" : "Catat kembali atau tambah waktu"}</${Btn}></div>` : null}
    ${nav.user && nav.user.kind === "staff" ? html`<${TombolKabarIzin} i=${i} />` : null}
    <${TombolKoreksi} col="izin" rec=${i} label=${sk ? "Ubah / hapus skorsing" : "Ubah / hapus izin ini"} /></div>`;
}

// v19.8 jam tiba bisa diatur (bawaan: sekarang; tidak boleh sebelum jam keluar); terlambat = tiba sesudah batas kembali
export const telatTiba = (i, tiba) => !!(i && i.kembali && tiba && new Date(tiba).getTime() > new Date(i.kembali).getTime());
// Satu lembar, tiga pilihan (pemilik 31 Des 2026: "klik tepat waktu atau terlambat", "tambah waktu ... surat isinya berubah", "jangan sampai membingungkan kesantrian"):
// Tepat waktu = tinggal simpan; Terlambat = isi jam tiba; Tambah waktu = belum datang, batas kembali di suratnya diundur.
const TAMBAH = { Keluar: [["1 jam", 36e5], ["3 jam", 3 * 36e5], ["1 hari", 864e5]], Perpulangan: [["1 hari", 864e5], ["2 hari", 2 * 864e5], ["3 hari", 3 * 864e5]] };
const bolehCatat = i => { const m = me(); return !!(m && i && i.status === "aktif" && m.roles.includes("wadir_kesantrian") && inPondok(m.pondok || null, i.santri)); };
export function CatatKembali({ id }) {
  useApp();
  const p = pondokSaya(), iz = L.izinAktif().filter(i => inPondok(p, i.santri)).sort((a, b) => new Date(a.kembali) - new Date(b.kembali));
  const [sel, setSel] = useState(null), [cara, setCara] = useState("tepat"), [jam, setJam] = useState(""), [ubah, setUbah] = useState(false), [sampai, setSampai] = useState(""), [alasan, setAlasan] = useState("");
  const isoLokal = iso => local(new Date(iso)), skr = () => local(L.sekarangWib());
  // Tepat waktu: bila batasnya sudah lewat, jam tibanya = batas kembali. Terlambat: jam sekarang hanya diusulkan bila baru saja lewat, supaya jam kemarin tidak tertulis keliru.
  const pilih = (c, i = sel) => { setCara(c); setUbah(false); setSampai(""); const lewat = L.lewatBatas(i), selisih = Date.now() - new Date(i.kembali).getTime();
    setJam(c === "tepat" ? (lewat ? isoLokal(i.kembali) : skr()) : c === "telat" && selisih < 3 * 36e5 ? skr() : ""); };
  const buka = i => { setAlasan(""); setSel(i); pilih(L.terlambat(i) ? "telat" : "tepat", i); };
  useEffect(() => { const i = id && iz.find(x => x.id === id); if (i) buka(i); }, [id]);
  const batas = sel ? isoLokal(sel.kembali) : "", salah = !sel ? "" : cara === "tambah" ? (sampai && (sampai <= batas || sampai <= skr()) ? `Waktu baru harus sesudah ${sampai <= batas ? "batas yang lama" : "saat ini"}.` : "")
    : !jam ? "" : jam < isoLokal(sel.keluar) ? `Jam tiba tidak boleh sebelum jam keluar (${L.fmtDT(sel.keluar)}).` : jam > local(new Date(L.sekarangWib().getTime() + 10 * 60e3)) ? "Jam tiba tidak boleh sesudah saat ini."
      : cara === "tepat" && jam > batas ? "Jam ini lewat dari batas kembali. Pilih Terlambat." : cara === "telat" && jam <= batas ? "Jam ini belum lewat dari batas kembali. Pilih Tepat waktu." : "";
  const siap = !!sel && !salah && (cara === "tambah" ? !!sampai && !!alasan.trim() : !!jam);
  const simpan = async () => {
    const i0 = sel; setSel(null); const i = get("izin", i0.id); // dibaca ulang: bisa jadi sudah dicatat orang lain
    if (!i || i.status !== "aktif") return toast("Izin ini sudah dicatat kembali.", "info");
    // hanya kolom yang berubah yang ditulis (catatan lain pada surat izin tidak tertimpa)
    if (cara === "tambah") {
      const kembali = new Date(sampai).toISOString();
      if (await put("izin", i.id, { kembali, perpanjang: [...(i.perpanjang || []), { dari: i.kembali, ke: kembali, alasan: alasan.trim().slice(0, 200), oleh: me().id, ts: Date.now() }] }, { gabung: true })) {
        await logUbah("ubah", "izin", i.id, `Tambah waktu izin ${L.santriAman(i.santri).nama}`, i); toast(`Waktu ditambah sampai ${L.fmtDT(kembali)}. Suratnya ikut berubah.`); nav.go("izinView", { id: i.id }); }
      return;
    }
    const kembaliAktual = new Date(jam).toISOString(), telat = telatTiba(i, kembaliAktual);
    if (await put("izin", i.id, { status: "kembali", kembaliAktual, telat, kembaliOleh: me().id, kembaliTs: Date.now() }, { gabung: true })) toast(telat ? "Tercatat kembali, terlambat" : "Tercatat kembali tepat waktu", telat ? "err" : "ok");
  };
  const lewat = L.lewatBatas(sel), opsi = !sel ? [] : [["tepat", "check", lewat ? "Tepat waktu" : "Sudah kembali", lewat ? "Datang sebelum batas kembali" : "Santri sudah tiba di pondok"], ...(lewat ? [["telat", "clock", "Terlambat", "Datang sesudah batas kembali"]] : []),
    ...(sel.jenis === "Skorsing" ? [] : [["tambah", "calendar", "Tambah waktu", "Belum datang, ada keperluan mendesak"]])];
  return html`<${SubHeader} title="Catat Kembali" sub=${`Pondok ${p} · ${iz.length} santri sedang izin`} />
    <div class="wrap"><${Card}>${iz.length ? html`<div class="list">${iz.map(i => { const s = L.santriAman(i.santri); return html`<div class="row" key=${i.id}><span class=${"av " + (L.terlambat(i) ? "red" : "gold")}>${L.initials(s.nama)}</span>
      <span class="row-t"><b>${s.nama}</b><small>Batas kembali ${L.fmtDT(i.kembali)}</small>${L.lewatBatas(i) ? html`<small class=${L.terlambat(i) ? "t-red" : "ck-emas"}>${L.terlambat(i) ? "Terlambat" : "Belum dicatat kembali"}</small>` : null}</span><${Btn} kind="ghost" full=${false} onClick=${() => buka(i)}>Catat</${Btn}></div>`; })}</div>`
      : html`<${Empty} t="Tidak ada santri yang sedang izin." icon="check" />`}</${Card}>
    <${Sheet} open=${!!sel} title=${sel ? L.santriAman(sel.santri).nama : ""} onClose=${() => setSel(null)}>${sel ? html`
      <p class="small" style="margin:0 0 10px">Batas kembali <b>${L.fmtDT(sel.kembali)}</b></p>
      <div class="ck-op" role="radiogroup" aria-label="Keadaan santri">${opsi.map(([k, ic, t, d]) => html`<button type="button" key=${k} role="radio" aria-checked=${cara === k} class=${cara === k ? "on" : ""} onClick=${() => pilih(k)}><span class="ck-ic"><${Icon} n=${ic} s=${20} /></span><span><b>${t}</b><small>${d}</small></span></button>`)}</div>
      ${cara === "tambah" ? html`<${Field} label="Tambah berapa lama"><div class="ck-chip">${(TAMBAH[sel.jenis] || TAMBAH.Perpulangan).map(([t, ms]) => { const v = local(new Date(new Date(sel.kembali).getTime() + ms)); return html`<button type="button" key=${t} aria-pressed=${sampai === v} class=${sampai === v ? "on" : ""} onClick=${() => setSampai(v)}>+${t}</button>`; })}</div></${Field}>
          <${Field} label="Batas kembali yang baru"><input type="datetime-local" class="in" value=${sampai} onInput=${e => setSampai(e.target.value)} /></${Field}>
          <${Field} label="Alasan"><input class="in" maxlength="200" value=${alasan} placeholder="Misal: kakek ananda wafat" onInput=${e => setAlasan(e.target.value)} /></${Field}>`
        : cara === "telat" || ubah ? html`<${Field} label="Jam tiba di pondok" hint=${cara === "telat" ? "Isi jam santri benar-benar tiba, bukan jam Anda mencatat." : ""}><input type="datetime-local" class="in" value=${jam} onInput=${e => setJam(e.target.value)} /></${Field}>`
          : html`<p class="small ck-jam">Jam tiba tercatat <b>${L.fmtDT(new Date(jam || sel.kembali).toISOString())}</b><button type="button" class="link" onClick=${() => setUbah(true)}>Ubah</button></p>`}
      ${salah ? html`<p class="small" style="color:#B8322A;margin:0 0 8px">${salah}</p>` : null}
      <${Btn} icon="check" disabled=${!siap} onClick=${simpan}>${cara === "tambah" ? "Tambah waktu" : cara === "telat" ? "Simpan, terlambat" : "Simpan"}</${Btn}>` : null}</${Sheet}></div>`;
}

function SigPad({ value, onChange, label }) {
  const ref = useRef(null), drawing = useRef(false);
  useEffect(() => {
    const c = ref.current, r = c.getBoundingClientRect(); c.width = r.width * 2; c.height = r.height * 2;
    const g = c.getContext("2d"); g.lineWidth = 4; g.lineCap = "round"; g.strokeStyle = "#000"; // v6.25 tanda tangan hitam
    if (value) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, c.width, c.height); im.src = value; }
  }, []);
  const pos = e => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * 2, (e.clientY - r.top) * 2]; };
  const down = e => { drawing.current = true; const g = ref.current.getContext("2d"); g.beginPath(); g.moveTo(...pos(e)); ref.current.setPointerCapture(e.pointerId); };
  const move = e => { if (!drawing.current) return; const g = ref.current.getContext("2d"); g.lineTo(...pos(e)); g.stroke(); };
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(ref.current.toDataURL("image/png")); };
  const clear = () => { const c = ref.current; c.getContext("2d").clearRect(0, 0, c.width, c.height); onChange(""); };
  return html`<div><canvas ref=${ref} class="sig" aria-label=${"Tanda tangan " + label} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerLeave=${up}></canvas>
    <div style="display:flex;justify-content:space-between;margin-top:4px"><small class="small">${label}</small><button class="link" onClick=${clear}>Hapus</button></div></div>`;
}

export function FormBap({ edit }) {
  useApp();
  const ed = edit ? get("bap", edit) : null;
  const p = ed ? L.pondokOfSantri(L.santriAman(ed.santri)) : pondokSaya(), list = L.santriList().filter(s => L.pondokOfSantri(s) === p);
  const [f, setF] = useState(() => ed ? { santri: ed.santri, tanggal: ed.tanggal, tempat: ed.tempat || "", pel: ed.pelanggaran, kronologi: ed.kronologi || "", saksi: ed.saksi || "", sanksi: ed.sanksi || "", foto: ed.foto || "", ttdSantri: ed.ttdSantri || "", ttdPetugas: ed.ttdPetugas || "",
      tindakan: (ed.tindakan && ed.tindakan.jenis) || "teguran", hari: (ed.tindakan && ed.tindakan.hari) || 7, mulai: (ed.tindakan && ed.tindakan.mulai) || ed.tanggal } : { santri: "", tanggal: L.today(), tempat: "", pel: "", kronologi: "", saksi: "", sanksi: "", foto: "", ttdSantri: "", ttdPetugas: "", tindakan: "", hari: 7, mulai: L.today() });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const pel = DATA.pelanggaran.find(x => x.id === f.pel);
  const [ask, setAsk] = useState(false);
  const foto = async e => { const file = e.target.files && e.target.files[0]; if (!file) return; try { set("foto", await compressImage(file)); } catch (err) { toast("Foto tidak bisa dibaca", "err"); } };
  const ok = f.santri && pel && f.kronologi;
  const [aiBusy, aiRun] = useAIRun();
  const rapikan = () => aiRun(async () => {
    const j = await tanyaAI({ sistem: SISTEM_DASAR, json: true, teks: `Rapikan kronologi berita acara pelanggaran santri berikut menjadi kalimat baku, objektif, orang ketiga, urut waktu, maksimal 4 kalimat. Pertahankan semua fakta persis dan jangan menambah fakta atau tuduhan baru. Sebut santri sebagai "santri" saja.
Lalu pilih jenis pelanggaran yang paling sesuai dari daftar (id|nama|tingkat), atau null bila tidak ada yang cocok:
${DATA.pelanggaran.filter(x => x.tingkat !== "Ringan").map(x => `${x.id}|${x.nama}|${x.tingkat}`).join("\n")}
Tempat: ${f.tempat || "-"}
Kronologi asli: ${f.kronologi}
Jawab JSON: {"kronologi":"","pelanggaran_id":null}` });
    setF(x => ({ ...x, kronologi: j.kronologi || x.kronologi, pel: x.pel || (DATA.pelanggaran.some(p => p.id === j.pelanggaran_id) ? j.pelanggaran_id : "") }));
    toast(f.pel || !j.pelanggaran_id ? "Kronologi dirapikan. Periksa kembali." : "Kronologi dirapikan dan jenis pelanggaran disarankan. Periksa kembali.");
  });
  const saran = f.santri && pel ? saranTindakan(f.santri, pel) : null;
  const jt = f.tindakan || (saran ? saran.jenis : "teguran"), hari = Math.max(1, Math.min(30, Number(f.hari) || 7));
  const tindakan = { jenis: jt, ...(jt === "skorsing" ? { hari, mulai: f.mulai || f.tanggal } : jt === "kembali" ? { mulai: f.mulai || f.tanggal } : {}) };
  const save = async () => {
    setAsk(false); const id = ed ? edit : uid("b"), now = Date.now();
    const rec = { santri: f.santri, tanggal: f.tanggal, tempat: f.tempat, pelanggaran: pel.id, pelanggaranNama: pel.nama, tingkat: pel.tingkat, poin: pel.poin, kronologi: f.kronologi, saksi: f.saksi, sanksi: f.sanksi, foto: f.foto, ttdSantri: f.ttdSantri, ttdPetugas: f.ttdPetugas, tindakan,
      ...(ed ? { oleh: ed.oleh, ts: ed.ts, diubah: { oleh: me().id, ts: now } } : { oleh: me().id, ts: now }) };
    if (await put("bap", id, rec)) {
      // status skorsing otomatis (muncul di daftar izin, Catat Kembali, dan akun wali); ikut diperbarui/dihapus saat BAP dikoreksi
      const lama = all("izin").filter(i => i.bap === id);
      if (jt === "skorsing") {
        const s0 = L.santriAman(f.santri), mulai = L.parseYmd(tindakan.mulai); const jamNow = L.sekarangWib(); mulai.setHours(jamNow.getHours(), jamNow.getMinutes(), 0, 0);
        const iz = { santri: f.santri, jenis: "Skorsing", alasan: `Skorsing ${hari} hari · ${pel.nama}`, keluar: mulai.toISOString(), kembali: selesaiSkorsing({ ...rec, id }).toISOString(), penjemput: s0.ayah ? `Bapak ${s0.ayah} (ayah)` : "Wali santri", bap: id };
        if (lama.length) await put("izin", lama[0].id, { ...lama[0], ...iz });
        else await put("izin", uid("i"), { ...iz, status: "aktif", oleh: me().id, ts: now + 1 });
      } else if (lama.length) await hapusData("izin", lama.map(i => i.id), "Status skorsing (tindakan BAP diubah)");
      if (ed) { await logUbah("ubah", "bap", id, `BAP ${L.santriAman(f.santri).nama} · ${pel.nama}`, ed); toast("BAP diperbarui. Surat-surat ikut menyesuaikan."); nav.back(); return; }
      const n = suratUntukBap({ ...rec, id }).length;
      toast(`BAP tersimpan · ${pel.poin} poin · ${n} surat dibuat otomatis`); nav.replace("bapView", { id });
    }
  };
  const s = f.santri ? L.santriAman(f.santri) : null, ps = s ? L.poinSantri(s.id) : null;
  return html`<${SubHeader} title=${ed ? "Ubah BAP" : "Form BAP"} sub=${`Berita acara pelanggaran · Pondok ${p}`} />
    <div class="wrap"><${Card} title="Santri"><${SantriPicker} list=${list} value=${f.santri} onChange=${v => set("santri", v)} />
      ${s ? html`<p class="small mt8">${L.asramaAman(s.asrama).nama} · total poin saat ini ${ps.total}</p>` : null}</${Card}>
    <${Card} title="Kejadian"><div class="btn-row"><${Field} label="Tanggal"><input type="date" class="in" value=${f.tanggal} onInput=${e => set("tanggal", e.target.value)} /></${Field}>
      <${Field} label="Tempat"><input class="in" value=${f.tempat} placeholder="Misal: kamar 3" onInput=${e => set("tempat", e.target.value)} /></${Field}></div>
      <${Field} label="Jenis pelanggaran" hint="Catat pelanggaran ringan, sedang, maupun berat di sini."><select class="in" value=${f.pel} onChange=${e => set("pel", e.target.value)}><option value="">Pilih pelanggaran</option>
        ${DATA.pelanggaran.filter(x => x.tingkat !== "Ringan").map(x => html`<option value=${x.id}>${x.nama} · ${x.tingkat} · ${x.poin} poin</option>`)}</select></${Field}>
      <${Field} label="Kronologi"><textarea class="in" value=${f.kronologi} onInput=${e => set("kronologi", e.target.value)} placeholder="Ceritakan singkat kejadiannya"></textarea></${Field}>
      <${AiBtn} kecil label=${f.pel ? "Rapikan kronologi" : "Rapikan & sarankan jenis pelanggaran"} busy=${aiBusy} onClick=${() => (f.kronologi.trim().length > 10 ? rapikan() : toast("Tulis kronologinya dulu", "err"))} />
      <${Field} label="Saksi"><input class="in" value=${f.saksi} onInput=${e => set("saksi", e.target.value)} placeholder="Misal: Ust. Ugi (wali asrama)" /></${Field}></${Card}>
    <${Card} title="Tindakan" right=${saran && !ed ? html`<${Pill} t=${"Total " + saran.total + " poin"} tone="red" />` : null}>
      ${saran && !ed ? html`<button type="button" class=${"saran-t" + (jt === saran.jenis ? " on" : "")} onClick=${() => setF(x => ({ ...x, tindakan: saran.jenis, hari: saran.hari || x.hari }))}><${Icon} n="sparkle" /><span><b>Saran sistem: ${namaTindakan(saran)}</b><small>${saran.alasan}</small></span></button>` : ed ? null : html`<p class="small">Pilih santri dan jenis pelanggaran, sistem akan menyarankan tindakan sesuai poin dan riwayat SP.</p>`}
      <${Field} label="Jenis tindakan"><select class="in" value=${jt} onChange=${e => set("tindakan", e.target.value)}>${TINDAKAN.map(t => html`<option value=${t.id}>${t.nama}</option>`)}</select></${Field}>
      ${jt === "skorsing" ? html`<div class="btn-row"><${Field} label="Lama skorsing (hari)"><input type="number" min="1" max="30" class="in" value=${f.hari} onInput=${e => set("hari", e.target.value)} /></${Field}>
        <${Field} label="Mulai"><input type="date" class="in" value=${f.mulai} onInput=${e => set("mulai", e.target.value)} /></${Field}></div>` : null}
      ${jt === "kembali" ? html`<${Field} label="Berlaku sejak"><input type="date" class="in" value=${f.mulai} onInput=${e => set("mulai", e.target.value)} /></${Field}>` : null}
      <${Field} label="Keterangan tindakan"><textarea class="in" value=${f.sanksi} onInput=${e => set("sanksi", e.target.value)} placeholder="Misal: HP disita sampai perpulangan, membersihkan masjid 3 hari"></textarea></${Field}>
      ${pel ? html`<p class="small">Surat otomatis: Berita Acara, Pemberitahuan ke wali${tindakanById(jt).surat === "sp" ? ", Surat Peringatan" : jt === "skorsing" ? ", Surat Keputusan Skorsing" : jt === "kembali" ? ", Surat Pengembalian Santri" : ""}.</p>` : null}</${Card}>
    <${Card} title="Bukti dan tanda tangan"><${Field} label="Foto bukti"><span class="btn outline full pilih-berkas"><${Icon} n="camera" s=${19} />${f.foto ? "Ganti foto" : "Ambil / pilih foto"}<input type="file" accept="image/*" class="sr-only" onChange=${foto} /></span>${f.foto ? html`<img class="photo" src=${f.foto} alt="Foto bukti" />` : null}</${Field}>
      <div class="btn-row"><${SigPad} label="Santri" value=${f.ttdSantri} onChange=${v => set("ttdSantri", v)} /><${SigPad} label="Petugas" value=${f.ttdPetugas} onChange=${v => set("ttdPetugas", v)} /></div></${Card}>
    <div class="sticky-act"><${Btn} disabled=${!ok} onClick=${() => setAsk(true)} icon="check">${ed ? "Simpan perubahan" : "Simpan BAP"}</${Btn}></div>
    <${Confirm} open=${ask} title=${ed ? "Simpan perubahan BAP?" : "Simpan BAP?"} text=${ok ? `${L.santriAman(f.santri).nama}: ${pel.nama} (${pel.poin} poin). Tindakan: ${namaTindakan(tindakan)}.` : ""} yes="Simpan" onYes=${save} onNo=${() => setAsk(false)} /></div>`;
}

export function BapView({ id }) {
  useApp();
  const b0 = get("bap", id), b = b0 && bolehBap(L.santriAman(b0.santri)) ? b0 : null; // v19.8 rincian BAP: pimpinan, wali asrama santri itu, wali santri sendiri
  if (!b) return html`<${SubHeader} title="BAP" /><div class="wrap"><${Empty} t="Data tidak ditemukan." /></div>`;
  const s = L.santriAman(b.santri), wali = nav.user && nav.user.kind === "wali", daftar = suratUntukBap(b, wali);
  return html`<${SubHeader} title="Berita Acara Pelanggaran" sub=${L.fmtTgl(b.tanggal)} />
    <div class="wrap"><${Card} title="Surat otomatis" right=${html`<${Pill} t=${daftar.length + " surat"} tone="gold" />`}><div class="list">${daftar.map(d => html`<${Row} name=${d.nama} sub=${d.ket} icon=${html`<${Icon} n="file" s=${18} />`} onClick=${() => nav.go("surat", { jenis: d.jenis, id: b.id })} />`)}</div></${Card}>
    <div class="surat"><h4>BERITA ACARA PELANGGARAN</h4><p class="c">No. ${nomorBap(b)} · Pondok ${L.pondokOfSantri(s)}</p>
      <div class="kv"><span>Santri</span><b>${s.nama} · ${s.kelas}</b></div><div class="kv"><span>Asrama</span><b>${L.asramaAman(s.asrama).nama}</b></div>
      <div class="kv"><span>Tanggal / tempat</span><b>${L.fmtTgl(b.tanggal)} · ${b.tempat || "—"}</b></div><div class="kv"><span>Pelanggaran</span><b>${b.pelanggaranNama} · ${b.tingkat} · ${b.poin} poin</b></div>
      <div class="kv"><span>Kronologi</span><b>${b.kronologi}</b></div><div class="kv"><span>Saksi</span><b>${b.saksi || "—"}</b></div><div class="kv"><span>Tindakan</span><b>${b.tindakan ? namaTindakan(b.tindakan) : "—"}${b.sanksi ? " · " + b.sanksi : ""}</b></div>
      ${b.foto ? html`<img class="photo" src=${b.foto} alt="Foto bukti" />` : null}
      <div class="btn-row mt12">${[["Santri", b.ttdSantri], ["Petugas", b.ttdPetugas]].map(([l, v]) => html`<div class="center"><div style="height:70px;border-bottom:1px solid #6F857A">${v ? html`<img src=${v} alt=${"Tanda tangan " + l} style="height:70px" />` : null}</div><small class="small">${l}</small></div>`)}</div>
      <p class="small mt8">Dicatat oleh ${(L.staffById(b.oleh) || { nama: '—' }).nama}${b.diubah ? ` · dikoreksi ${L.staffAman(b.diubah.oleh).pendek}` : ""}</p></div>
    ${!wali ? html`<${TombolKabarBap} b=${b} />` : null}
    <${TombolKoreksi} col="bap" rec=${b} label="Ubah / hapus BAP ini" /></div>`;
}

export function Histori({ pondok }) {
  useApp();
  const [q, setQ] = useState("");
  const list = L.santriList().filter(s => (!pondok || L.pondokOfSantri(s) === pondok) && s.nama.toLowerCase().includes(q.toLowerCase()));
  return html`<${SubHeader} title="Histori Santri" sub=${pondok ? "Pondok " + pondok : "Semua pondok"} /><div class="wrap"><${SearchBox} value=${q} onInput=${setQ} />
    <${Card}><div class="list">${list.map(s => { const p = L.poinSantri(s.id); return html`<${Row} name=${s.nama} sub=${`Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama}`} right=${p.total ? html`<${Pill} t=${p.total + " poin"} tone="red" />` : html`<${Pill} t="0 poin" />`} onClick=${() => nav.go("santri", { sid: s.id, tab: "catatan" })} />`; })}</div></${Card}></div>`;
}

export function RekapIzin({ pondok, gabung: g }) {
  useApp();
  const [f, setF] = useState("aktif");
  const l = all("izin").filter(i => inPondok(pondok, i.santri) && (f === "semua" || (f === "aktif" ? i.status === "aktif" : i.status !== "aktif"))).sort((a, b) => b.ts - a.ts);
  return html`<${SubHeader} title=${g ? g.t : "Rekap Izin"} sub=${pondok ? "Pondok " + pondok : "Semua pondok"}>${g ? g.seg : null}<${Seg} small items=${[["aktif", "Aktif"], ["selesai", "Selesai"], ["semua", "Semua"]]} value=${f} onChange=${setF} /></${SubHeader}>
    <div class="wrap"><${Card}>${l.length ? html`<div class="list">${l.map(i => html`<${Row} name=${L.santriAman(i.santri).nama} sub=${`${i.jenis} · ${L.fmtDT(i.keluar)} → ${L.fmtDT(i.kembali)}`} right=${html`<${Pill} t=${i.status === "aktif" ? (L.terlambat(i) ? "Terlambat" : L.belumDicatat(i) ? "Belum dicatat" : "Aktif") : i.telat ? "Kembali telat" : "Kembali"} tone=${i.status === "aktif" ? (L.terlambat(i) ? "red" : "gold") : i.telat ? "red" : "green"} />`} onClick=${() => nav.go("izinView", { id: i.id })} />`)}</div>` : html`<${Empty} t="Tidak ada data izin." />`}</${Card}></div>`;
}

export function RekapPelanggaran({ pondok, gabung: g }) {
  useApp();
  const rows = L.santriList().filter(s => !pondok || L.pondokOfSantri(s) === pondok).map(s => ({ s, p: L.poinSantri(s.id) })).filter(x => x.p.total).sort((a, b) => b.p.total - a.p.total);
  const bap = all("bap").filter(b => inPondok(pondok, b.santri)).sort((a, b) => b.ts - a.ts).slice(0, 15);
  return html`<${SubHeader} title=${g ? g.t : "Rekap Pelanggaran"} sub=${pondok ? "Dari BAP · Pondok " + pondok : "Dari BAP · semua pondok"}>${g ? g.seg : null}</${SubHeader}><div class="wrap">
    <p class="rp-sekat">Evaluasi ${L.periodeRange("bulanan").label}</p>
    <${Evaluasi} judulLuar=${false} ev=${denganLalu(x => evKesantrian(L.santriList().filter(s => !pondok || L.pondokOfSantri(s) === pondok), x), "bulanan", L.periodeRange("bulanan"))} />
    ${!aksesBap() ? html`<${Card}><p class="small">Nama santri, poin per santri, dan rincian BAP dipegang para Wadir dan wali asrama. Di akun ini tampil rekap angkanya saja.</p></${Card}>` : null}
    ${aksesBap() ? html`<${Section} t="Poin tertinggi" />` : null}${aksesBap() ? html`<${Card}>${rows.length ? html`<div class="list">${rows.map(({ s, p }) => html`<${Row} name=${s.nama} sub=${`BAP ${p.bap} poin · MOTD ${p.motd} poin`} right=${html`<${Pill} t=${p.total + " poin"} tone="red" />`} onClick=${() => nav.go("santri", { sid: s.id, tab: "catatan" })} />`)}</div>` : html`<${Empty} t="Belum ada pelanggaran tercatat." icon="check" />`}</${Card}>` : null}
    ${aksesBap() ? html`<${Section} t="BAP terbaru" /><${Card}>${bap.length ? html`<div class="list">${bap.map(b => html`<${Row} name=${L.santriAman(b.santri).nama} sub=${`${b.pelanggaranNama} · ${L.fmtTgl(b.tanggal)}`} right=${html`<${Pill} t=${b.poin + " poin"} tone="red" />`} onClick=${() => nav.go("bapView", { id: b.id })} />`)}</div>` : html`<${Empty} t="Belum ada BAP." />`}</${Card}>` : null}
    </div>`;
}

export function RekapMotd({ pondok }) {
  useApp();
  const tgl = L.today(), wk = L.weekStart(tgl);
  const asr = L.ASRAMA.filter(a => !pondok || a.pondok === pondok);
  return html`<${SubHeader} title="Rekap MOTD" sub=${`Hari ini dan pekan ini · ${pondok ? "Pondok " + pondok : "semua pondok"}`} /><div class="wrap">
    ${asr.map(a => { const ids = new Set(L.santriAsrama(a.id).map(s => s.id));
      const today = L.WAKTU.filter(([w]) => get("motd", L.motdKey(a.id, tgl, w))).length;
      let al = 0, mb = 0; all("motd").filter(d => d.asrama === a.id && d.tanggal >= wk).forEach(d => Object.entries(d.status).forEach(([id, v]) => { if (ids.has(id)) { if (v === "A") al++; if (v === "M") mb++; } }));
      return html`<${Card} title=${a.nama} right=${html`<small>${(L.staffById(a.musyrif) || { pendek: '—' }).pendek}</small>`}><div class="stats"><${Stat} label="Diabsen hari ini" value=${`${today}/8`} tone=${today < 8 ? "gold" : ""} /><${Stat} label="Alpa pekan ini" value=${al} tone=${al ? "red" : ""} /><${Stat} label="Masbuq" value=${mb} tone=${mb ? "blue" : ""} /></div></${Card}>`; })}</div>`;
}

// Pratinjau surat A4 + cetak/simpan PDF + unduh
function useLebar() {
  const [w, setW] = useState(() => Math.min(window.innerWidth || 390, 840));
  useEffect(() => { const f = () => setW(Math.min(window.innerWidth || 390, 840)); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return w;
}
export function SuratView({ jenis, id }) {
  useApp();
  const rec = jenis === "izin" ? get("izin", id) : get("bap", id), wali = nav.user && nav.user.kind === "wali";
  const w = useLebar(), ref = useRef(null), dlOk = useDownloads();
  const [, setDok] = useState(0); useEffect(() => { Promise.all([siapSurat(), siapkanStempel()]).then(() => setDok(1), () => { }); }, []);
  if (!rec || (wali && (rec.santri !== nav.user.id || jenis === "bap"))) return html`<${SubHeader} title="Surat" /><div class="wrap"><${Empty} t="Surat tidak ditemukan." /></div>`;
  const sr = buatSurat(jenis, id), k = Math.min(1, (Math.min(w, 840) - 32) / 794);
  const cetak = () => { try { const fw = ref.current.contentWindow; fw.focus(); fw.print(); } catch (e) { toast("Cetak tidak tersedia di tampilan ini. Pakai tombol Unduh.", "err"); } };
  return html`<${SubHeader} title=${sr.judul} sub="Dibuat otomatis oleh sistem · siap cetak A4" />
    <div class="wrap"><div class="surat-prev" style=${`width:${794 * k}px;height:${1123 * k}px`}><iframe ref=${ref} title="Pratinjau surat" srcdoc=${sr.html} style=${`width:794px;height:1123px;transform:scale(${k});transform-origin:0 0`}></iframe></div>
      <p class="small center mt8">File PDF ukuran A4, siap dicetak atau dikirim ke wali.</p>
      <div class="sticky-act"><div class="btn-row"><${Btn} icon="download" onClick=${() => unduhPdf(sr.judul, () => htmlKePdf(sr.html, ".pg"))}>Unduh PDF</${Btn}>${diIos() ? null : html`<${Btn} kind="outline" icon="printer" onClick=${cetak}>Cetak</${Btn}>`}</div></div></div>`;
}
