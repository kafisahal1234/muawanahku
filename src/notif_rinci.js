// Rincian satu notifikasi (dibuka dari notifikasi HP atau dari lonceng/kotak notifikasi).
// Rincian dihitung di perangkat dari data terbaru, berdasarkan kunci notifikasi (mis. "ml:<santri>:<tgl>").
import { html, nav, useApp, Icon, Card, SubHeader, Btn } from "./ui.js";
import { all, get } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

const wali = () => nav.user && nav.user.kind === "wali";
const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const IKON = { kbm: ["clock", "hijau", "Pengingat tugas"], izin: ["shield", "merah", "Izin & kesantrian"], info: ["megaphone", "emas", "Info pondok"], laporan: ["chart", "biru", "Laporan"], harian: ["heart", "ungu", "Kabar harian"] };
const tglJam = t => { const d = new Date(t); return `${L.fmtTgl(L.ymd(d))}, ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`; };
const usiaPada = (lahir, tgl) => { if (!lahir || !/^\d{4}-\d{2}-\d{2}/.test(lahir)) return null; const [y, m, d] = lahir.split("-").map(Number), [Y, M, D] = tgl.split("-").map(Number); let u = Y - y; if (M < m || (M === m && D < d)) u--; return u; };
const halaqahOf = s => L.HALAQAH.find(h => h.id === s.halaqah);
const ok = v => v != null && v !== "" && v !== "—";

function rinciSantri(s, tgl, { milad } = {}) {
  if (!s) return [["Santri", "Data santri tidak ditemukan"]];
  const a = L.asramaById(s.asrama), hq = halaqahOf(s), lh = L.lahirSantri(s), r = [["Nama", s.nama]];
  if (s.panggilan) r.push(["Panggilan", s.panggilan]);
  r.push(["Kelas", `Kelas ${s.kelas}`], ["Pondok", `Pondok ${L.pondokOfSantri(s)}`]);
  if (a) r.push(["Asrama", a.nama], ["Wali asrama", L.staffAman(a.musyrif).nama]);
  if (hq) r.push(["Halaqah", hq.nama]);
  if (!lh.contoh) { r.push(["Tanggal lahir", `${s.tempatLahir ? s.tempatLahir + ", " : ""}${L.fmtTgl(lh.tgl, false)}`]); const u = usiaPada(lh.tgl, tgl); if (u != null) r.push([milad ? "Milad ke-" : "Usia", milad ? String(u) : `${u} tahun`]); }
  if (!wali() || nav.user.id === s.id) r.push(["Hafalan", L.fmtJumlah(L.hafalan(s))]);
  return r;
}
function rinciStaf(g, tgl, { milad, nanti } = {}) {
  if (!g) return [["Ustadz", "Data tidak ditemukan"]];
  const p = get("profil", g.id) || {}, lh = p.tglLahir || g.tglLahir || g.lahir, r = [["Nama", g.nama]];
  const jab = (g.roles || []).map(x => L.ROLE_LABEL[x] || x).join(", "); if (jab) r.push(["Jabatan", jab]);
  const pd = L.pondokStaff(g); if (pd.length) r.push(["Pondok", pd.map(x => "Pondok " + x).join(", ")]);
  const hq = L.HALAQAH.filter(h => h.guru === g.id).map(h => h.nama); if (hq.length) r.push(["Halaqah", hq.join(", ")]);
  const as = L.ASRAMA.filter(a => a.musyrif === g.id).map(a => a.nama); if (as.length) r.push(["Wali asrama", as.join(", ")]);
  if (lh) { r.push(["Tanggal lahir", `${p.tempatLahir ? p.tempatLahir + ", " : ""}${L.fmtTgl(String(lh).slice(0, 10), false)}`]);
    const hari = nanti ? L.addDays(tgl, 5) : tgl, u = usiaPada(String(lh).slice(0, 10), hari); if (u != null) r.push([milad ? "Milad ke-" : "Usia", milad ? String(u) : `${u} tahun`]);
    if (nanti) r.push(["Hari milad", L.fmtTgl(L.addDays(tgl, 5))]); }
  return r;
}
function rinciIzin(i) {
  if (!i) return [["Izin", "Data izin tidak ditemukan (mungkin sudah dihapus)"]];
  const s = L.santriAman(i.santri), a = L.asramaById(s.asrama), r = [["Santri", s.nama], ["Kelas", `Kelas ${s.kelas}`]];
  if (a) r.push(["Asrama", a.nama]);
  r.push(["Jenis izin", i.jenis || "—"]); if (i.alasan) r.push(["Alasan", i.alasan]);
  r.push(["Keluar", L.fmtDT(i.keluar)], ["Batas kembali", L.fmtDT(i.kembali)]);
  if (i.kembaliAktual) r.push(["Kembali", L.fmtDT(i.kembaliAktual)]);
  r.push(["Status", i.status === "kembali" ? (i.telat ? "Sudah kembali (terlambat)" : "Sudah kembali") : L.terlambat(i) ? "Belum kembali, melewati batas" : "Masih izin"]);
  if (i.penjemput) r.push(["Penjemput", i.penjemput]);
  return r;
}
const PIMPINAN = ["wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "mudir", "yayasan", "admin"];
function bolehBap(s) {
  if (wali()) return nav.user.id === s.id;
  const m = me(); if (!m) return false;
  return (m.roles || []).some(r => PIMPINAN.includes(r)) || L.ASRAMA.some(a => a.musyrif === m.id && a.id === s.asrama);
}
function rinciBap(b) {
  if (!b) return [["Pelanggaran", "Data tidak ditemukan"]];
  const s = L.santriAman(b.santri), a = L.asramaById(s.asrama), r = [["Santri", s.nama], ["Kelas", `Kelas ${s.kelas}`]];
  if (!bolehBap(s)) return [...r, ["Rincian", "Hanya untuk pimpinan dan wali asrama santri ini"]];
  if (a) r.push(["Asrama", a.nama]);
  r.push(["Tanggal", b.tanggal ? L.fmtTgl(b.tanggal) : "—"], ["Pelanggaran", b.pelanggaranNama || b.pelanggaran || "—"]);
  if (b.tingkat) r.push(["Tingkat", b.tingkat]); if (b.poin) r.push(["Poin", String(b.poin)]);
  if (b.tindakan) r.push(["Tindakan", b.tindakan]); if (b.kronologi) r.push(["Kronologi", b.kronologi]);
  r.push(["Total poin santri", String(L.poinSantri(b.santri).total)]);
  return r;
}
function rinciHalaqah(hid, tgl, se) {
  const h = L.HALAQAH.find(x => x.id === hid); if (!h) return [];
  const ss = L.santriHalaqah(hid), r = [["Halaqah", h.nama], ["Guru", L.staffAman(h.guru).nama], ["Tanggal", L.fmtTgl(tgl)]];
  if (se) { r.push(["Sesi", `${se}${L.setelan().jamHalaqah[se] ? " · " + L.setelan().jamHalaqah[se] : ""}`]); const d = get("absenHalaqah", L.halaqahKey(hid, tgl, se));
    r.push(["Absen", d && d.status ? `Sudah · hadir ${Object.values(d.status).filter(v => v === "H").length} dari ${ss.length}` : `Belum diabsen (${ss.length} santri)`]); }
  else r.push(["Jumlah santri", `${ss.length} santri`]);
  const belum = ss.filter(s => !L.setoranSantri(s.id).some(x => x.tanggal === tgl && x.jenis === "ziyadah"));
  if (belum.length && belum.length < ss.length + 1) r.push(["Belum setor ziyadah", belum.map(s => s.nama).join(", ")]);
  return r;
}
function rinciKelas(jid, tgl) {
  const j = L.jadwalAll().find(x => x.id === jid); if (!j) return [];
  const jm = L.jamById(j.jam) || {}, d = get("absenKelas", L.absenKelasKey(jid, tgl));
  return [["Mapel", (L.mapelById(j.mapel) || {}).nama || j.mapel], ["Kelas", `Kelas ${j.kelas}`], ["Guru", L.staffAman(j.guru).nama], ["Waktu", `${L.fmtTgl(tgl)}, ${jm.nama || ""} (${jm.mulai || ""}–${jm.selesai || ""})`],
    ["Absen", d && d.status ? `Sudah · hadir ${Object.values(d.status).filter(v => v === "H").length} santri` : "Belum diabsen"], ["Jurnal", d && (d.materi || d.jurnal) ? String(d.materi || d.jurnal) : "Belum diisi"]];
}
function rinciLibur(l) {
  if (!l) return [];
  const r = [["Nama", l.nama], ["Tanggal", l.mulai === l.selesai ? L.fmtTgl(l.mulai) : `${L.fmtTgl(l.mulai)} s/d ${L.fmtTgl(l.selesai)}`]];
  if ((l.hari || []).length) r.push(["Hari", l.hari.map(d => HARI[d]).join(", ")]);
  r.push(["Yang libur", l.jenis === "atur" ? L.teksLiburSebagian(l) : l.jenis === "kbm" ? "KBM mapel" : "Semua kegiatan"]);
  if (l.ket) r.push(["Keterangan", l.ket]);
  return r;
}
// isi teks notifikasi yang berbentuk "a · b · c" (ringkasan) → baris
const dariIsi = isi => String(isi || "").split(/ · |\. (?=[A-Z0-9])/).map(x => x.trim().replace(/\.$/, "")).filter(Boolean).map((x, i) => { const m = x.match(/^([^:]{2,30}):\s*(.+)$/); return m ? [m[1], m[2]] : [i === 0 ? "Isi" : "", x]; });

export function rinciNotif(x) {
  const k = String(x.k || ""), [jenis, a1, a2, a3] = k.split(":"), tgl = /^\d{4}-\d{2}-\d{2}$/.test(a2 || "") ? a2 : L.ymd(new Date(x.t || Date.now()));
  const out = { judul: "Rincian", baris: [], tombol: [] };
  const santriTombol = s => { if (s && (!wali() || nav.user.id === s.id)) out.tombol.push(["Lihat profil santri", "user", () => nav.go("profilAkun", { jenis: "santri", id: s.id })]); };
  switch (jenis) {
    case "ml": { const s = L.santriById(a1); out.judul = "Santri yang milad"; out.baris = rinciSantri(s, tgl, { milad: true }); santriTombol(s); break; }
    case "mg": case "mg5": { const g = L.staffById(a1); out.judul = jenis === "mg" ? "Ustadz yang milad" : "Milad 5 hari lagi"; out.baris = rinciStaf(g, tgl, { milad: true, nanti: jenis === "mg5" }); if (g && !wali()) out.tombol.push(["Lihat profil", "user", () => nav.go("profilAkun", { jenis: "guru", id: g.id })]); break; }
    case "hq": case "hq2": case "zy": out.judul = "Halaqah"; out.baris = rinciHalaqah(a1, tgl, jenis === "zy" ? null : a3); break;
    case "kb": case "kj": out.judul = "Kelas"; out.baris = rinciKelas(a1, tgl); break;
    case "iz": case "izs": case "izk": case "izb": { const i = get("izin", a1); out.judul = "Izin santri"; out.baris = rinciIzin(i); if (i) out.tombol.push(["Buka surat izin", "file", () => nav.go("izinView", { id: i.id })]); break; }
    case "bap": case "bapw": { const b = get("bap", a1); out.judul = "Pelanggaran (BAP)"; out.baris = rinciBap(b); break; }
    case "izg": case "igp": { const i = get("izinGuru", a1); out.judul = "Izin ustadz"; out.baris = i ? [["Ustadz", L.staffAman(i.guru).nama], ["Tanggal", L.fmtTgl(i.tanggal)], ["Jenis", i.jenis || "—"], ...(i.alasan ? [["Alasan", i.alasan]] : []), ...(i.pengganti ? [["Digantikan oleh", L.staffAman(i.pengganti).nama]] : [])] : [["Izin", "Data tidak ditemukan"]]; break; }
    case "tsm": case "tsms": { const z = get("setoran", a1), s = z && L.santriById(z.santri); out.judul = "Tasmi'"; out.baris = z ? [["Santri", (s || {}).nama || "—"], ["Juz", String(z.juz)], ["Tanggal", L.fmtTgl(z.tanggal)], ...(z.nilai != null ? [["Nilai", String(z.nilai)]] : []), ["Penguji", L.staffAman(z.guru).nama], ...(s ? [["Total hafalan", L.fmtJumlah(L.hafalan(s))]] : [])] : []; santriTombol(s); break; }
    case "pg": { const p = get("pengumuman", a1); out.judul = "Pengumuman"; out.baris = p ? [["Judul", p.judul || "—"], ["Dari", L.staffAman(p.oleh).nama], ["Dikirim", p.ts ? tglJam(p.ts) : "—"], ["Isi", p.isi || ""]] : []; out.tombol.push(["Semua pengumuman", "megaphone", () => nav.go("pengumuman")]); break; }
    case "lbr": { const l = (L.liburPondok() || []).find(y => y.id === a1); out.judul = "Libur & jadwal khusus"; out.baris = rinciLibur(l); out.tombol.push(["Buka kalender", "calendar", () => nav.go("kalender")]); break; }
    case "lb": { out.judul = "Libur besok"; out.baris = L.liburPada(a1).map(l => [l.nama, l.jenis === "atur" ? L.teksLiburSebagian(l) : l.jenis === "kbm" ? "KBM mapel libur" : "Semua kegiatan libur"]); out.tombol.push(["Buka kalender", "calendar", () => nav.go("kalender")]); break; }
    case "kw": { const s = L.santriById(a1); out.judul = "Kabar hari ini"; out.baris = [...dariIsi(x.i), ...rinciSantri(s, tgl).filter(([k]) => ["Kelas", "Asrama", "Halaqah", "Hafalan"].includes(k))]; break; }
    case "rh": out.judul = "Ringkasan hari ini"; out.baris = dariIsi(x.i); break;
    default: out.baris = [];
  }
  out.baris = out.baris.filter(([, v]) => ok(v));
  if (x.b) { try { const b = typeof x.b === "string" ? JSON.parse(x.b) : x.b; if (b && b.s && !out.tombol.some(t => t[3] === b.s)) out.tombol.unshift([b.s === "absenHalaqah" || b.s === "absenKelas" ? "Isi sekarang" : "Buka halaman terkait", "right", () => nav.go(b.s, b.p || {}), b.s]); } catch (e) { } }
  return out;
}

export function NotifRinci({ x = {} }) {
  useApp();
  const [ic, w, kat] = /^m[lg]5?:/.test(x.k || "") ? ["heart", "emas", "Milad"] : IKON[x.c] || ["bell", "hijau", "Notifikasi"], r = rinciNotif(x);
  return html`<${SubHeader} title="Rincian notifikasi" sub=${kat} />
    <div class="wrap nr-wrap">
      <div class="nr-kepala"><span class=${"kt-ic " + w}><${Icon} n=${ic} s=${22} /></span>
        <div><h2>${x.j || "Notifikasi"}</h2>${x.i ? html`<p>${x.i}</p>` : null}<small>${x.t ? tglJam(x.t) : ""}</small></div></div>
      ${r.baris.length ? html`<${Card} title=${r.judul}><dl class="nr-dl">${r.baris.map(([k, v]) => html`<div class=${k === "Isi" || String(v).length > 60 ? "panjang" : ""}>${k ? html`<dt>${k}</dt>` : null}<dd>${v}</dd></div>`)}</dl></${Card}>` : null}
      ${r.tombol.length ? html`<div class="nr-aksi">${r.tombol.map(([lab, ikon, f], i) => html`<${Btn} kind=${i ? "ghost" : "primary"} icon=${ikon} onClick=${f}>${lab}</${Btn}>`)}</div>` : null}
    </div>`;
}
