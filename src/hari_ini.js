// v9.8 Hari Ini (pimpinan): satu halaman berisi keadaan pondok hari ini, yang perlu ditindak paling atas.
// Hanya membaca data yang sudah diisi; tidak ada isian baru. Lingkup: Mudir pondoknya, Wadir Kesantrian pondoknya, Wadir lain & Admin semua pondok.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Seg, Kerangka } from "./ui.js";
import { S, all, get } from "./store.js";
import * as L from "./logic.js";
import { bukaRincian } from "./rincian_nilai.js";
import { me } from "./common.js";
import { slotStatus } from "./s_kurikulum.js";
import { santriAlpa, santriUrusan } from "./catatan_santri.js";
import { ajuanMenunggu } from "./izin_aju.js";
import { ringkasSehat, bolehLihatSehat, labelBulan } from "./sehat_data.js"; // v19.8
import { aksesBap, bapRentang, sehatBulan } from "./rekap_pimpinan.js";
import { rekapPimpinan } from "./cek_sehat.js";

export const pimpinanHarian = st => !!st && (st.roles || []).some(r => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r));
const menit = j => { const m = String(j || "").match(/(\d{1,2})[.:](\d{2})/); return m ? +m[1] * 60 + +m[2] : 9999; };
const sebut = (l, n = 3) => l.slice(0, n).join(", ") + (l.length > n ? `, dan ${l.length - n} lainnya` : "");
const pgl = s => s.panggilan || s.nama.split(" ")[0];
const pondokDari = st => { const r = st.roles || []; return r.some(x => ["wadir_tahfidz", "wadir_kurikulum"].includes(x)) ? ["29", "21"] : [...new Set([...(L.mudirPondok(st) || []), ...(r.includes("wadir_kesantrian") && st.pondok ? [st.pondok] : [])])]; };

// [{ t judul, n angka, s keterangan, perlu, go }]
export function keadaanHariIni(st, pd) {
  const tgl = L.today(), w = L.sekarangWib(), kini = w.getHours() * 60 + w.getMinutes(), jam = L.setelan().jamHalaqah || {}, r = st.roles || [], out = [];
  const l = L.santriList().filter(s => pd.includes(L.pondokOfSantri(s))), ada = new Map(l.map(s => [s.id, s])), tambah = (perlu, t, n, s, go) => out.push({ perlu, t, n, s, go });
  // halaqah: sesi yang sudah mulai
  let wajib = 0, kosong = 0; const belum = new Map();
  L.HALAQAH.filter(h => pd.includes(L.pondokHalaqah(h)) || L.santriHalaqah(h.id).some(s => ada.has(s.id))).forEach(h => L.sesiAktif(tgl, L.pondokHalaqah(h) || undefined).filter(se => menit(jam[se]) <= kini).forEach(se => { wajib++; const d = get("absenHalaqah", L.halaqahKey(h.id, tgl, se));
    if (!d) { const n = L.staffAman(h.guru).pendek; return kosong++, belum.set(n, [...(belum.get(n) || []), se]); } }));
  const hd = L.hadirHari(tgl, s => ada.has(s.id));
  if (kosong) tambah(true, "Absen halaqah belum diisi", kosong, sebut([...belum].map(([n, x]) => `${n} (${x.join(", ")})`)), () => nav.go("kinerjaTahfidz"));
  if (hd.pct != null) tambah(false, "Kehadiran halaqah", hd.pct + "%", `${hd.H + hd.T} dari ${hd.tot} absen tercatat hadir, ${wajib - kosong} dari ${wajib} absen terisi`, () => bukaRincian({ j: "halaqah", list: l, hari: true }, L.periodeRange("harian", tgl)));
  // kelas yang sudah mulai
  const jd = L.jadwalHari(tgl).filter(j => pd.includes(L.pondokKelas(j.kelas)) && menit((L.jamById(j.jam) || {}).mulai) <= kini), kb = jd.filter(j => slotStatus(j, tgl)[0] !== "Lengkap");
  if (kb.length) tambah(true, "Kelas belum lengkap", kb.length, sebut(kb.map(j => `${L.mapelById(j.mapel).nama} ${j.kelas} (${slotStatus(j, tgl)[0].toLowerCase()})`), 2), () => nav.go("kurikulum", { ro: !r.includes("wadir_kurikulum") }));
  else if (jd.length) tambah(false, "Kelas", jd.length, "Semua absen dan jurnal lengkap");
  // santri
  const iz = L.izinAktif().filter(i => ada.has(i.santri)), telat = iz.filter(L.terlambat), catat = iz.filter(L.belumDicatat), nm = i => pgl(ada.get(i.santri)), keIzin = () => (r.includes("mudir") ? nav.go("pantauan") : nav.go("kesantrian", { pondok: st.pondok }));
  if (telat.length) tambah(true, "Belum kembali dari izin", telat.length, sebut(telat.map(nm)), keIzin);
  if (catat.length) tambah(true, "Perlu dicatat kembali", catat.length, sebut(catat.map(nm)), keIzin);
  const aj = ajuanMenunggu(st).filter(a => ada.has(a.santri)); if (aj.length) tambah(true, "Pengajuan izin wali menunggu", aj.length, sebut(aj.map(nm)), () => nav.go("izinAjuan"));
  const biasa = iz.filter(i => !L.lewatBatas(i)); if (biasa.length) tambah(false, "Sedang izin di luar", biasa.length, sebut(biasa.map(nm)), keIzin);
  const al = santriAlpa(l); if (al.length) tambah(true, "Alpa berturut-turut", al.length, sebut(al.map(x => `${pgl(x.s)} ${x.a.n} hari`)), () => nav.go("alpaBeruntun"));
  // v19.8 satu arti "sedang sakit" (L.sakitAktif); > 7 hari tanpa tanda sembuh = perlu ditindak (masih sakit atau sudah sembuh?)
  const bolehSehat = new Set(santriUrusan("kesehatan").map(s => s.id)), skR = [...new Set(all("kesehatan").filter(k => ada.has(k.santri)).map(k => k.santri))].map(id => L.sakitAktif(id, tgl)).filter(Boolean);
  const keSehat = l => (l.every(r => bolehSehat.has(r.santri)) ? () => nav.go("kesehatan", { p: pd.length === 1 ? pd[0] : "all" }) : null), cek = skR.filter(L.sakitPerluKonfirmasi), sk = skR.filter(r => !L.sakitPerluKonfirmasi(r));
  if (cek.length) tambah(true, "Sakit lebih dari 7 hari, perlu dicek", cek.length, sebut(cek.map(r => `${pgl(ada.get(r.santri))} sejak ${L.fmtShort(r.mulai)}`)) + ". Masih sakit atau sudah sembuh?", keSehat(cek));
  if (sk.length) tambah(false, "Santri sakit", sk.length, sebut(sk.map(r => pgl(ada.get(r.santri)))), keSehat(sk));
  // v19.8 cek kesehatan bulanan (hanya akun yang memegangnya: Mudir, Wadir Kesantrian). Tanda = penyaringan, bukan diagnosis.
  if (bolehLihatSehat(st)) { const rs = ringkasSehat(st, pd), nmS = x => pgl(x.s), keCek = () => nav.go("cekSehat", { tab: "rekap" });
    if (rs.merah.length) tambah(true, "Cek kesehatan: perlu diperiksa tenaga kesehatan", rs.merah.length, sebut(rs.merah.map(nmS)), keCek);
    const kuning = rs.ditandai.filter(x => x.nada !== "merah"); if (kuning.length) tambah(false, "Cek kesehatan: perlu dicek ulang", kuning.length, sebut(kuning.map(nmS)), keCek);
    if (rs.total && rs.belum && rs.sisaHari <= 5) tambah(true, `Cek kesehatan ${labelBulan(rs.b)} belum lengkap`, rs.belum, `${rs.dicek} dari ${rs.total} santri sudah dicek, ${rs.sisaHari ? rs.sisaHari + " hari lagi" : "hari terakhir"}`, () => nav.go("cekSehat"));
    else if (rs.total && rs.dicek) tambah(false, `Cek kesehatan ${labelBulan(rs.b)}`, `${Math.round((rs.dicek / rs.total) * 100)}%`, `${rs.dicek} dari ${rs.total} santri sudah dicek`, () => nav.go("cekSehat")); }
  if (aksesBap()) { const bap = all("bap").filter(b => b.tanggal === tgl && ada.has(b.santri)); if (bap.length) tambah(true, "Pelanggaran hari ini", bap.length, sebut(bap.map(nm)), keIzin); }
  else { const n = bapRentang(pd, { dari: tgl, sampai: tgl }).n; if (n) tambah(true, "Pelanggaran hari ini", n, "Rinciannya di Wadir Kesantrian", keIzin); } // v19.9 Mudir & Yayasan: angka saja
  if (!bolehLihatSehat(st) && rekapPimpinan(st)) { const r = sehatBulan(pd, L.today().slice(0, 7)); if (r.ada && r.merah) tambah(true, "Cek kesehatan: perlu diperiksa tenaga kesehatan", r.merah, "Namanya ada di Wadir Kesantrian dan wali asrama", () => nav.go("cekSehat")); }
  // ustadz
  const ig = all("izinGuru").filter(i => i.tanggal === tgl), tanpa = new Set(L.izinTanpaPengganti(tgl).map(i => i.id)), a = ig.filter(i => tanpa.has(i.id)), b = ig.filter(i => !tanpa.has(i.id)), nu = i => L.staffAman(i.guru).pendek;
  if (a.length) tambah(true, "Ustadz izin tanpa pengganti", a.length, sebut(a.map(nu)), () => nav.go("rekapIzinGuru"));
  if (b.length) tambah(false, "Ustadz izin", b.length, sebut(b.map(i => nu(i) + (i.pengganti ? ` diganti ${L.staffAman(i.pengganti).pendek}` : ""))), () => nav.go("rekapIzinGuru"));
  // hafalan
  const st0 = all("setoran").filter(x => x.tanggal === tgl && ada.has(x.santri)), z = st0.filter(x => x.jenis === "ziyadah" && x.lulus), hal = L.jumlahBarisBaru(z) / 15, ts = st0.filter(x => x.jenis === "tasmi" && x.lulus);
  if (z.length) tambah(false, "Setoran hafalan baru", new Set(z.map(x => x.santri)).size, `Santri, seluruhnya ${L.fmtHal ? L.fmtHal(hal) : Math.round(hal * 10) / 10 + " halaman"}`);
  if (ts.length) tambah(false, "Lulus tasmi'", ts.length, sebut(ts.map(x => `${nm(x)} Juz ${x.juz}`)));
  // mutaba'ah setelah jamnya
  if (menit(L.setelan().jamMutabaah) <= kini) { const as = L.ASRAMA.filter(x => pd.includes(x.pondok) && !L.liburMutabaah(tgl, x.pondok)), kr = as.map(x => [x, L.santriAsrama(x.id).filter(s => !get("mutabaah", L.mutKey(s.id, tgl)) && !L.alasanTidakDinilai(s.id, tgl)).length]).filter(x => x[1]);
    if (kr.length) tambah(true, "Mutaba'ah belum lengkap", kr.length, "Asrama " + sebut(kr.map(([x, n]) => `${x.nama} (${n} santri)`), 2)); else if (as.length) tambah(false, "Mutaba'ah", as.length, "Semua asrama sudah mengisi"); }
  return out;
}
const Baris = ({ x }) => { const isi = html`<b class="hi-n">${x.n}</b><span class="hi-t"><b>${x.t}</b><small>${x.s}</small></span>${x.go ? html`<${Icon} n="right" s=${17} />` : null}`;
  return html`<li class=${x.perlu ? "perlu" : ""}>${x.go ? html`<button type="button" onClick=${x.go}>${isi}</button>` : html`<div>${isi}</div>`}</li>`; };
export function HariIni() {
  useApp();
  const st = me(), semua = pondokDari(st), [p, setP] = useState("all"), pd = p === "all" ? semua : [p];
  const l = S.ready ? keadaanHariIni(st, pd) : [], perlu = l.filter(x => x.perlu), baik = l.filter(x => !x.perlu), w = L.sekarangWib();
  return html`<${SubHeader} title="Hari Ini" sub=${`${L.fmtMasehi(L.today())}, pukul ${String(w.getHours()).padStart(2, "0")}.${String(w.getMinutes()).padStart(2, "0")}`}>${semua.length > 1 ? html`<${Seg} items=${[["all", "Semua"], ["29", "Pondok 29"], ["21", "Pondok 21"]]} value=${p} onChange=${setP} />` : null}</${SubHeader}>
    <div class="wrap hin">${!S.ready ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : !l.length ? html`<${Card}><${Empty} t="Belum ada kegiatan yang tercatat hari ini." icon="calendar" /></${Card}>` : html`
      <${Card} title=${perlu.length ? "Perlu ditindak" : "Tidak ada yang perlu ditindak"}>${perlu.length ? html`<ul class="hi-l">${perlu.map(x => html`<${Baris} x=${x} key=${x.t} />`)}</ul>` : html`<p class="hi-aman">Semua yang sudah waktunya diisi telah lengkap.</p>`}</${Card}>
      ${baik.length ? html`<${Card} title="Keadaan pondok"><ul class="hi-l">${baik.map(x => html`<${Baris} x=${x} key=${x.t} />`)}</ul></${Card}>` : null}`}</div>`;
}
