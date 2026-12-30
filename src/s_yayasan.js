// Akun Yayasan: garis besar per pondok (tanpa nama santri/guru), dibagi per menu.
// Tiap halaman membandingkan Pondok 29 (kelas 7–8) dan Pondok 21 (kelas 9A–9B) untuk periode Bulan ini / Semester ini.
import { useState } from "preact/hooks";
import { html, useApp, Icon, SubHeader, Seg } from "./ui.js";
import { S, all, get } from "./store.js";
import { evTahfidz, evMapel, evKesantrian } from "./evaluasi.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { Evaluasi } from "./s_laporan.js";
import { bukaRincian } from "./rincian_nilai.js";
import { yayasanBagian } from "./laporan.js";

export const PONDOK = [["29", "Kelas 7 & 8"], ["21", "Kelas 9A & 9B"]];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const rata = l => (l.length ? l.reduce((x, y) => x + y, 0) / l.length : null);
const satuDesimal = v => (v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("id-ID"));
const persen = v => (v == null ? "—" : v + "%");

function konteks(p, jenis) {
  const rg = typeof jenis === "string" ? L.periodeRange(jenis, L.today()) : jenis, rh = L.rentangHitung(rg), dalam = t => !rh.kosong && t && t.slice(0, 10) >= rh.dari && t.slice(0, 10) <= rh.sampai;
  const ss = L.santriList().filter(x => L.pondokOfSantri(x) === p), ids = new Set(ss.map(x => x.id));
  return { p, rg, rh, dalam, ss, ids };
}
// v19.8 angka Yayasan memakai mesin evaluasi yang SAMA dengan Mudir/Wadir (evTahfidz/evMapel/evKesantrian per pondok); yang diambil hanya jumlahnya, tanpa nama.
let _ev = { ver: null, map: new Map() };
function evPondok(jenisEv, p, rg) {
  if (_ev.ver !== S.ver) _ev = { ver: S.ver, map: new Map() };
  const k = `${jenisEv}|${p}|${rg.dari}|${rg.sampai}|${L.today()}`; let v = _ev.map.get(k); if (v) return v;
  const ss = L.santriList().filter(x => L.pondokOfSantri(x) === p);
  if (jenisEv === "tahfidz") v = evTahfidz(ss, rg, { kinerjaHalaqah: L.HALAQAH.filter(h => L.pondokHalaqah(h) === p).map(h => h.id) });
  else if (jenisEv === "mapel") v = evMapel([...new Map(L.jadwalAll().filter(j => L.pondokKelas(j.kelas) === p).map(j => [`${j.mapel}|${j.kelas}`, [j.mapel, j.kelas]])).values()], rg);
  else v = evKesantrian(ss, rg, { rinciBap: false });
  _ev.map.set(k, v); return v;
}
const angkaEv = (ev, k) => { const r = ev.ringkas.find(x => x.k === k); return r ? r.v : null; };
// ---------- angka per modul ----------
export function angkaTahfidz(p, jenis) {
  const { rg, ss } = konteks(p, jenis), ev = evPondok("tahfidz", p, rg);
  const haf = ss.map(x => L.hafalan(x)), baru = ss.map(x => L.hafalanDalam(x.id, rg));
  const sebaran = [["< 1 juz", 0, 1], ["1–2 juz", 1, 3], ["3–5 juz", 3, 6], ["6–10 juz", 6, 11], ["> 10 juz", 11, 99]].map(([l, a, b]) => [l, haf.filter(x => x.jumlah >= a && x.jumlah < b).length]);
  return {
    santri: ss.length, hadir: angkaEv(ev, "kh"), absenGuru: angkaEv(ev, "ag"), rataHafalan: rata(haf.map(x => x.jumlah)),
    hafalanBaru: baru.reduce((a, x) => a + x.baris, 0) / 15 / 20, rataBaruHal: rata(baru.map(x => x.baris / 15)),
    capaian: ss.length ? Math.round(rata(ss.map(x => L.capaianJuz(x).pct))) : null, tercapai: ss.filter(x => L.capaianJuz(x).tercapai).length,
    tasmi: baru.reduce((a, x) => a + x.tasmi.length, 0), iqro: ss.filter(L.santriIqra).length, sebaran,
  };
}
export function angkaKurikulum(p, jenis) {
  const { rg, dalam, ids } = konteks(p, jenis), ev = evPondok("mapel", p, rg);
  const mapel = DATA.mapel.map(m => { const v = [...ids].map(sid => (L.nilaiAkhir(sid, m.id) || {}).akhir).filter(x => x != null); return [m.nama, v.length ? Math.round(rata(v)) : null]; });
  const guru = new Set(L.staffAktif().filter(st => L.pondokStaff(st).includes(p)).map(st => st.id));
  const izinGuru = all("izinGuru").filter(i => dalam(i.tanggal) && guru.has(i.guru)).length;
  return { kbm: angkaEv(ev, "tl"), jurnal: angkaEv(ev, "ju"), hadirKelas: angkaEv(ev, "kh"), mapel, izinGuru };
}
export function angkaKesantrian(p, jenis) {
  const { rg, ss, ids } = konteks(p, jenis), ev = evPondok("kesantrian", p, rg), d = ev.data || [];
  // izin per tanggal keluar (WIB) & pelanggaran per tingkat dari hitungan yang sama dengan evaluasi (BAP tanpa tingkat = Sedang, seperti L.pelanggaranDalam)
  const iz = d.flatMap(o => o.iz.list), jml = f => d.reduce((n, o) => n + (f(o) || 0), 0);
  const tingkat = [["Ringan", "ringan"], ["Sedang", "sedang"], ["Berat", "berat"]].map(([t, k]) => [t, jml(o => o.pl[k])]);
  const mut = ss.map(x => L.mutPersen(x.id, rg));
  return {
    izin: iz.length, pulang: iz.filter(i => i.jenis === "Perpulangan").length, telat: jml(o => o.iz.telat),
    luar: L.izinAktif().filter(i => ids.has(i.santri)).length, pel: jml(o => o.n), tingkat, santriPel: d.filter(o => o.n).length,
    ibadah: (v => (v == null ? null : Math.round(v)))(rata(mut.map(m => m.ibadah).filter(x => x != null))), adab: (v => (v == null ? null : Math.round(v)))(rata(mut.map(m => m.adab).filter(x => x != null))),
  };
}
export function angkaSdm(p, jenis) {
  const { rg, dalam } = konteks(p, jenis);
  const st = L.staffAktif().filter(x => x.id !== "admin" && L.pondokStaff(x).includes(p));
  const hit = r => st.filter(x => (x.roles || []).includes(r)).length;
  const ids = new Set(st.map(x => x.id));
  return { total: st.length, musyrif: hit("musyrif"), halaqah: hit("guru_tahfidz"), mapel: st.filter(x => (x.ajar || []).length).length,
    absenHalaqah: angkaEv(evPondok("tahfidz", p, rg), "ag"), izinGuru: all("izinGuru").filter(i => dalam(i.tanggal) && ids.has(i.guru)).length };
}

// ---------- tampilan ----------
// Satu baris perbandingan: label + dua bar (Pondok 29 & Pondok 21)
export function Banding({ t, ket, v, fmt = persen, maks, rendahBaik, go }) {
  const m = maks || Math.max(1, ...v.filter(x => x != null));
  return html`<div class="bd"><div class="bd-h"><b>${t}</b>${ket ? html`<small>${ket}</small>` : null}</div>
    ${PONDOK.map(([p], i) => { const x = v[i], w = x == null ? 0 : Math.max(x > 0 ? 3 : 0, Math.min(100, (x / m) * 100));
      const T = go && x != null ? "button" : "div"; return html`<${T} type=${T === "button" ? "button" : undefined} onClick=${T === "button" ? () => go(p) : undefined} class=${"bd-r p" + p + (T === "button" ? " bisa" : "")}><span class="bd-p">${p}</span><span class="bd-bar"><i class=${rendahBaik ? "merah" : ""} style=${`width:${w}%`}></i></span><b>${fmt(x)}</b></${T}>`; })}</div>`;
}
const rincianPondok = (j, rg) => p => bukaRincian({ j, list: L.santriList().filter(x => L.pondokOfSantri(x) === p) }, rg);
function Kelompok({ ic, t, children }) {
  return html`<section class="bk"><h3><${Icon} n=${ic} s=${17} /> ${t}</h3><div class="bk-isi">${children}</div></section>`;
}
function Kerangka({ judul, sub, children }) {
  return html`<${SubHeader} title=${judul} sub=${sub}>${children}</${SubHeader}>`;
}
function usePil() { const [j, setJ] = useState("bulanan"); return [j, html`<${Seg} small items=${[["bulanan", "Bulan ini"], ["semester", "Semester ini"]]} value=${j} onChange=${setJ} />`]; }
const Legenda = () => html`<div class="bd-leg">${PONDOK.map(([p, k]) => html`<span class=${"p" + p}><i></i>Pondok ${p} <em>${k}</em></span>`)}</div>`;
const Catatan = ({ rg }) => html`<p class="yy-cat">Periode ${rg.label}. Hanya garis besar per pondok. Rincian per santri, halaqah, dan guru ada pada Mudir dan para Wadir.</p>`;

export function YyTahfidz() {
  useApp();
  const [j, pil] = usePil(), A = PONDOK.map(([p]) => angkaTahfidz(p, j)), rg = L.periodeRange(j, L.today());
  return html`<${Kerangka} judul="Tahfidz" sub="Garis besar per pondok">${pil}</${Kerangka}>
    <div class="wrap bd-wrap"><${Legenda} />
      <${Evaluasi} judulLuar=${false} ev=${yayasanBagian("yy_tahfidz", j)} />
      <${Kelompok} ic="users" t="Kehadiran & hafalan">
        <${Banding} go=${rincianPondok("halaqah", rg)} t="Kehadiran halaqah" ket="persen hadir" v=${A.map(a => a.hadir)} maks=${100} />
        <${Banding} t="Rata-rata total hafalan" ket="juz per santri" v=${A.map(a => a.rataHafalan)} fmt=${x => satuDesimal(x) + " juz"} />
        <${Banding} t="Hafalan baru periode ini" ket="rata-rata halaman per santri" v=${A.map(a => a.rataBaruHal)} fmt=${x => satuDesimal(x) + " hal."} /></${Kelompok}>
      <${Kelompok} ic="target" t="Target semester">
        <${Banding} t="Capaian target hafalan" ket=${`target ${L.targetSemester()} juz per semester`} v=${A.map(a => a.capaian)} maks=${100} />
        <${Banding} t="Santri yang sudah mencapai target" v=${A.map(a => a.tercapai)} fmt=${x => x + " santri"} />
        <${Banding} t="Lulus tasmi' periode ini" v=${A.map(a => a.tasmi)} fmt=${x => x + " juz"} /></${Kelompok}>
      <${Kelompok} ic="layers" t="Sebaran total hafalan santri">
        ${A[0].sebaran.map(([l], i) => html`<${Banding} t=${l} v=${A.map(a => a.sebaran[i][1])} fmt=${x => x + " santri"} maks=${Math.max(1, ...A.map(a => a.santri))} />`)}
        <${Banding} t="Masih belajar Iqro' (tahsin)" v=${A.map(a => a.iqro)} fmt=${x => x + " santri"} maks=${Math.max(1, ...A.map(a => a.santri))} /></${Kelompok}>
      <${Catatan} rg=${rg} /></div>`;
}
export function YyKurikulum() {
  useApp();
  const [j, pil] = usePil(), A = PONDOK.map(([p]) => angkaKurikulum(p, j)), rg = L.periodeRange(j, L.today());
  return html`<${Kerangka} judul="Kurikulum" sub="Garis besar per pondok">${pil}</${Kerangka}>
    <div class="wrap bd-wrap"><${Legenda} />
      <${Evaluasi} judulLuar=${false} ev=${yayasanBagian("yy_kurikulum", j)} />
      <${Kelompok} ic="calendar" t="Kegiatan belajar mengajar">
        <${Banding} t="KBM terlaksana" ket="dari jadwal pada hari KBM" v=${A.map(a => a.kbm)} maks=${100} />
        <${Banding} t="Jurnal mengajar terisi" ket="dari jadwal pada hari KBM" v=${A.map(a => a.jurnal)} maks=${100} />
        <${Banding} go=${rincianPondok("kelas", rg)} t="Kehadiran santri di kelas" v=${A.map(a => a.hadirKelas)} maks=${100} />
        <${Banding} t="Izin guru tidak mengajar" v=${A.map(a => a.izinGuru)} fmt=${x => x + " kali"} rendahBaik=${true} /></${Kelompok}>
      <${Kelompok} ic="award" t="Rata-rata nilai mapel">
        ${A[0].mapel.map(([nm], i) => html`<${Banding} t=${nm} v=${A.map(a => a.mapel[i][1])} fmt=${x => (x == null ? "—" : String(x))} maks=${100} />`)}</${Kelompok}>
      <${Catatan} rg=${rg} /></div>`;
}
export function YyKesantrian() {
  useApp();
  const [j, pil] = usePil(), A = PONDOK.map(([p]) => angkaKesantrian(p, j)), rg = L.periodeRange(j, L.today());
  return html`<${Kerangka} judul="Kesantrian" sub="Garis besar per pondok">${pil}</${Kerangka}>
    <div class="wrap bd-wrap"><${Legenda} />
      <${Evaluasi} judulLuar=${false} ev=${yayasanBagian("yy_kesantrian", j)} />
      <${Kelompok} ic="door" t="Izin & perpulangan">
        <${Banding} t="Sedang di luar pondok" ket="saat ini" v=${A.map(a => a.luar)} fmt=${x => x + " santri"} />
        <${Banding} t="Izin keluar & pulang" ket="periode ini" v=${A.map(a => a.izin)} fmt=${x => x + " kali"} />
        <${Banding} t="Terlambat kembali" v=${A.map(a => a.telat)} fmt=${x => x + " kali"} rendahBaik=${true} /></${Kelompok}>
      <${Kelompok} ic="alert" t="Pelanggaran">
        <${Banding} t="Jumlah pelanggaran" v=${A.map(a => a.pel)} fmt=${x => x + " kasus"} rendahBaik=${true} />
        ${A[0].tingkat.map(([tk], i) => html`<${Banding} t=${"Tingkat " + tk.toLowerCase()} v=${A.map(a => a.tingkat[i][1])} fmt=${x => x + " kasus"} rendahBaik=${true} maks=${Math.max(1, ...A.map(a => a.pel))} />`)}
        <${Banding} t="Santri yang tercatat melanggar" v=${A.map(a => a.santriPel)} fmt=${x => x + " santri"} rendahBaik=${true} /></${Kelompok}>
      <${Kelompok} ic="moon" t="Ibadah & adab di asrama">
        <${Banding} go=${rincianPondok("mut", rg)} t="Mutaba'ah ibadah" v=${A.map(a => a.ibadah)} maks=${100} />
        <${Banding} go=${rincianPondok("mut", rg)} t="Mutaba'ah adab" v=${A.map(a => a.adab)} maks=${100} /></${Kelompok}>
      <${Catatan} rg=${rg} /></div>`;
}
export function YySdm() {
  useApp();
  const [j, pil] = usePil(), A = PONDOK.map(([p]) => angkaSdm(p, j)), rg = L.periodeRange(j, L.today());
  return html`<${Kerangka} judul="Ustadz & Guru" sub="Garis besar per pondok">${pil}</${Kerangka}>
    <div class="wrap bd-wrap"><${Legenda} />
      <${Evaluasi} judulLuar=${false} ev=${yayasanBagian("yy_sdm", j)} />
      <${Kelompok} ic="users" t="Jumlah ustadz">
        <${Banding} t="Ustadz & pengurus" v=${A.map(a => a.total)} fmt=${x => x + " orang"} />
        <${Banding} t="Wali asrama" v=${A.map(a => a.musyrif)} fmt=${x => x + " orang"} />
        <${Banding} t="Guru halaqah" v=${A.map(a => a.halaqah)} fmt=${x => x + " orang"} />
        <${Banding} t="Guru mapel" v=${A.map(a => a.mapel)} fmt=${x => x + " orang"} /></${Kelompok}>
      <${Kelompok} ic="check" t="Kedisiplinan">
        <${Banding} t="Absen halaqah tercatat" ket="sesi yang diabsen guru dari seluruh sesi" v=${A.map(a => a.absenHalaqah)} maks=${100} />
        <${Banding} t="Izin guru" v=${A.map(a => a.izinGuru)} fmt=${x => x + " kali"} rendahBaik=${true} /></${Kelompok}>
      <p class="yy-cat">Satu ustadz bisa memegang beberapa tugas, jadi jumlah per tugas tidak harus sama dengan total. Daftar nama ada di menu Tim.</p>
      <${Catatan} rg=${rg} /></div>`;
}
