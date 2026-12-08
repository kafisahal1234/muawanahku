// ================= TAMPILAN WALI SANTRI (ramah orang tua) =================
// Bahasa sehari-hari, tanpa istilah teknis (baris, sesi, H/S/I/A). Kabar hari ini, perkembangan, hafalan, izin.
import { AjuanWali } from "./izin_aju.js";
import { useState } from "preact/hooks";
import { html, nav, Icon, Card, Empty } from "./ui.js";
import { all, get } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { usePeriode } from "./s_rekap.js";
import { kontakUntukSantri, bukaWaWali } from "./s_wa.js";
import { FotoAv } from "./common.js";
import { TombolDataLama } from "./s_santri.js";

// ---------- kata yang mudah dipahami ----------
export const kata = p => (p == null ? ["Belum ada data", "mut"] : p >= 90 ? ["Sangat baik", "hijau"] : p >= 75 ? ["Baik", "biru"] : p >= 60 ? ["Cukup", "emas"] : ["Perlu perhatian", "merah"]);
const nilaiKata = n => (n == null || n === "" ? "" : n >= 90 ? "Sangat baik" : n >= 80 ? "Baik" : n >= L.KKM ? "Cukup" : "Perlu diulang");
const STATUS_KATA = { H: ["Hadir", "hijau"], S: ["Sakit", "emas"], I: ["Izin", "biru"], A: ["Tidak hadir", "merah"], M: ["Terlambat", "emas"] };
const hariIni = () => L.fmtTgl(L.today());
const namaS = s => s.panggilan || s.nama.split(" ")[0];
export function posisiSurah(h) {
  if (h.khatam) return "Khatam 30 juz";
  const [su, ay] = L.ayahAtBaris(h.aktif, Math.max(1, h.baris || 1));
  return h.baris ? `Surah ${L.surahName(su)} ayat ${ay}` : `Akan mulai Surah ${L.surahName(su)}`;
}
// teks setoran untuk orang tua
export function teksSetoran(r) {
  const n = r.nilai != null ? ` · nilai ${r.nilai}${nilaiKata(r.nilai) ? " (" + nilaiKata(r.nilai) + ")" : ""}` : "";
  if (r.jenis === "ziyadah") { const b = Math.max(0, (r.sesudah || 0) - (r.sebelum || 0));
    return { ic: "bookopen", warna: "hijau", judul: r.lulus ? "Setor hafalan baru" : "Setor hafalan baru · diulang besok", ket: (b ? `${L.rangeLabel(r.juz, (r.sebelum || 0) + 1, r.sesudah)} · ${L.fmtBaris(b)}` : `Juz ${r.juz}`) + n }; }
  if (r.jenis === "murojaah") return { ic: "repeat", warna: "biru", judul: "Mengulang hafalan (murojaah)", ket: `Juz ${r.juz} · halaman ${r.halDari}${r.halSampai && r.halSampai !== r.halDari ? "–" + r.halSampai : ""}${n}` };
  if (r.jenis === "manzil") return { ic: "layers", warna: "ungu", judul: "Ulangan pekanan (manzil)", ket: `Juz ${r.juz}${n}` };
  if (r.jenis === "lewatiTasmi") return { ic: "award", warna: "emas", judul: `Juz ${r.juz} selesai dihafal`, ket: "Ujian tasmi' juz ini menyusul; hafalan lanjut ke juz berikutnya" }; // v5.90: dulu tampil kode mentah "lewatiTasmi"
  if (r.jenis === "tasmi") return { ic: "award", warna: "emas", judul: `Ujian tasmi' Juz ${r.juz}`, ket: (r.lulus ? "Alhamdulillah lulus" : "Belum lulus, akan diulang") + n };
  return { ic: "bookopen", warna: "hijau", judul: r.jenis, ket: n };
}

// ---------- KABAR HARI INI ----------
export function KabarHariIni({ s }) {
  const tgl = L.today(), hq = L.halaqahSantri(s), sesi = L.adaHalaqah(tgl, L.pondokOfSantri(s)) ? L.sesiHari(tgl, L.pondokOfSantri(s)) : [];
  const baris = [];
  // izin
  const iz = L.izinAktif(s.id)[0];
  if (iz) baris.push({ ic: "door", warna: "emas", judul: `Sedang ${iz.jenis === "Skorsing" ? "skorsing" : "izin " + String(iz.jenis || "").toLowerCase()}`, ket: `Kembali ke pondok ${L.fmtDT(iz.kembali)}` });
  // halaqah
  if (!sesi.length) baris.push({ ic: "calendar", warna: "mut", judul: "Hari ini tidak ada halaqah", ket: "Waktunya istirahat dan murojaah mandiri" });
  else {
    const st = sesi.map(se => { const d = hq ? get("absenHalaqah", L.halaqahKey(hq.id, tgl, se)) : null; return [se, d && d.status ? d.status[s.id] : null]; }), ada = st.filter(([, v]) => v);
    const buruk = ada.some(([, v]) => v === "A"), kurang = ada.some(([, v]) => v === "S" || v === "I" || v === "M");
    baris.push({ ic: "users", warna: !ada.length ? "mut" : buruk ? "merah" : kurang ? "emas" : "hijau", judul: !ada.length ? "Halaqah hari ini belum diabsen" : buruk ? "Ada sesi halaqah yang tidak dihadiri" : kurang ? "Hadir halaqah, ada catatan" : "Hadir di halaqah",
      ket: st.map(([se, v]) => `${se}: ${v ? STATUS_KATA[v][0] : "belum diabsen"}`).join(" · ") });
  }
  // setoran & tahsin hari ini
  const setor = L.setoranSantri(s.id).filter(r => r.tanggal === tgl);
  setor.forEach(r => { const t = teksSetoran(r); baris.push(t); });
  all("tahsin").filter(r => r.santri === s.id && r.tanggal === tgl && r.jenis === "baca").forEach(r => baris.push({ ic: "bookopen", warna: "hijau", judul: "Belajar membaca (tahsin)", ket: `Iqro' ${r.jilid || ""}${r.dari != null ? ` · halaman ${r.dari}${r.sampai !== r.dari ? "–" + r.sampai : ""}` : ""}` }));
  if (sesi.length && !setor.length && !L.santriIqra(s)) baris.push({ ic: "bookopen", warna: "mut", judul: "Belum ada setoran hafalan hari ini", ket: "Akan tampil di sini begitu ustadz mencatat" });
  // mutaba'ah
  if (!L.liburMutabaah(tgl, L.pondokOfSantri(s))) { const m = get("mutabaah", L.mutKey(s.id, tgl)); baris.push({ ic: "moon", warna: m ? "hijau" : "mut", judul: m ? "Ibadah & adab hari ini sudah dinilai" : "Ibadah & adab hari ini belum dinilai", ket: m ? "Lihat ringkasannya di menu Ananda" : "Wali asrama menilai setiap sore/malam" }); }
  return html`<section class="wl-card"><header class="wl-h"><div><small>Kabar hari ini</small><b>${hariIni()}</b></div><span class="wl-dot"></span></header>
    <div class="wl-kabar">${baris.map(b => html`<div class="wl-k"><span class=${"wl-ic " + b.warna}><${Icon} n=${b.ic} s=${18} /></span><span class="wl-kt"><b>${b.judul}</b>${b.ket ? html`<small>${b.ket}</small>` : null}</span></div>`)}</div></section>`;
}

// ---------- ANANDA HARI INI (v5.28): kondisi, halaqah, setoran, kelas, ibadah — sekali lihat ----------
export function AnandaHariIni({ s }) {
  const tgl = L.today(), hq = L.halaqahSantri(s), sesi = L.adaHalaqah(tgl, L.pondokOfSantri(s)) ? L.sesiHari(tgl, L.pondokOfSantri(s)) : [], nm = namaS(s);
  const iz = L.izinAktif(s.id)[0];
  const stH = sesi.map(se => { const d = hq ? get("absenHalaqah", L.halaqahKey(hq.id, tgl, se)) : null; return [se, d && d.status ? d.status[s.id] : null]; });
  const kls = L.hariAktif(tgl, "kbm") ? L.jadwalHari(tgl).filter(j => j.kelas === s.kelas) : [];
  const stK = kls.map(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)); return d && d.status ? d.status[s.id] : null; });
  const semua = [...stH.map(x => x[1]), ...stK].filter(Boolean), sakit = semua.includes("S");
  // 1) kondisi
  const kondisi = iz ? { w: "emas", ic: "door", t: `Sedang ${iz.jenis === "Skorsing" ? "skorsing" : "izin " + String(iz.jenis || "").toLowerCase()}`, k: `Kembali ${L.fmtDT(iz.kembali)}` }
    : sakit ? { w: "emas", ic: "heart", t: `${nm} tercatat sakit hari ini`, k: "Ustadz mencatat sakit di absen hari ini" }
    : semua.length ? { w: "hijau", ic: "check", t: `${nm} di pondok dan mengikuti kegiatan`, k: "Berdasarkan absen hari ini" }
    : !sesi.length && !kls.length ? { w: "mut", ic: "calendar", t: `Hari ini tidak ada kegiatan belajar`, k: `${L.HARI_ID[new Date(tgl + "T12:00:00").getDay()].replace("Jumat", "Jum'at")} · halaqah & kelas libur` }
    : { w: "mut", ic: "clock", t: "Belum ada absen hari ini", k: "Kondisi tampil begitu ustadz mengabsen" };
  // 2) halaqah
  const hadirH = stH.filter(([, v]) => v === "H" || v === "M").length, isiH = stH.filter(([, v]) => v).length;
  const halaqah = !sesi.length ? { w: "mut", n: "Libur", k: "Tidak ada halaqah" } : !isiH ? { w: "mut", n: "Belum", k: "Belum diabsen" }
    : { w: hadirH === isiH ? "hijau" : stH.some(([, v]) => v === "A") ? "merah" : "emas", n: `${hadirH}/${sesi.length}`, k: stH.map(([se, v]) => `${se} ${v ? STATUS_KATA[v][0].toLowerCase() : "–"}`).join(" · ") };
  // 3) setoran
  const zi = L.setoranSantri(s.id).filter(r => r.tanggal === tgl && r.jenis === "ziyadah" && r.lulus !== false), mj = L.setoranSantri(s.id).filter(r => r.tanggal === tgl && r.jenis === "murojaah");
  const th = all("tahsin").filter(r => r.santri === s.id && r.tanggal === tgl && r.jenis === "baca");
  const brs = zi.reduce((n, r) => n + Math.max(0, (r.sesudah || 0) - (r.sebelum || 0)), 0);
  const setoran = zi.length ? { w: "hijau", n: L.fmtBaris(brs), k: mj.length ? "Ziyadah + murojaah" : "Ziyadah hafalan baru" }
    : th.length ? { w: "hijau", n: "Tahsin", k: `Iqro' ${th[0].jilid || ""} hal. ${th[0].dari || ""}–${th[0].sampai || ""}` }
    : mj.length ? { w: "hijau", n: "Murojaah", k: `${mj.length} kali mengulang` }
    : !sesi.length ? { w: "mut", n: "Libur", k: "Tidak ada setoran" } : { w: "mut", n: "Belum", k: "Belum setor hari ini" };
  // 4) kelas
  const isiK = stK.filter(Boolean).length, hadirK = stK.filter(v => v === "H" || v === "M").length;
  const kelas = !kls.length ? { w: "mut", n: "Libur", k: "Tidak ada KBM" } : !isiK ? { w: "mut", n: "Belum", k: `${kls.length} jam pelajaran hari ini` }
    : { w: hadirK === isiK ? "hijau" : stK.includes("A") ? "merah" : "emas", n: `${hadirK}/${kls.length}`, k: `jam pelajaran dihadiri${isiK < kls.length ? ` · ${kls.length - isiK} belum diabsen` : ""}` };
  // 5) ibadah & adab
  const m = L.hariAktif(tgl, "asrama", L.pondokOfSantri(s)) ? get("mutabaah", L.mutKey(s.id, tgl)) : null;
  const ibadah = L.liburMutabaah(tgl, L.pondokOfSantri(s)) ? { w: "mut", n: "Libur", k: "Tidak dinilai hari ini" } : m ? { w: "hijau", n: "Dinilai", k: "Lihat rincian di Ananda" } : { w: "mut", n: "Belum", k: "Dinilai sore/malam" };
  const Kotak = ({ ic, lab, x, go }) => html`<button type="button" class=${"aht-k " + x.w} onClick=${go}><span class="aht-ic"><${Icon} n=${ic} s=${17} /></span><small>${lab}</small><b>${x.n}</b><em>${x.k}</em></button>`;
  return html`<section class="aht" aria-label="Ananda hari ini">
    <header class="aht-h"><b>${nm} hari ini</b><small>${hariIni()}</small></header>
    <div class=${"aht-kondisi " + kondisi.w}><span class="aht-ic"><${Icon} n=${kondisi.ic} s=${20} /></span><span><b>${kondisi.t}</b><small>${kondisi.k}</small></span></div>
    <div class="aht-grid">
      <${Kotak} ic="users" lab="Halaqah" x=${halaqah} go=${() => nav.setTab("ananda")} />
      <${Kotak} ic="bookopen" lab="Setoran" x=${setoran} go=${() => nav.setTab("hafalan")} />
      <${Kotak} ic="layers" lab="Masuk kelas" x=${kelas} go=${() => nav.setTab("ananda")} />
      <${Kotak} ic="moon" lab="Ibadah & adab" x=${ibadah} go=${() => nav.setTab("ananda")} />
    </div></section>`;
}

// ---------- RINGKAS BULAN INI (beranda) ----------
export function BulanIni({ s }) {
  const rg = L.periodeRange("bulanan"), kh = L.kehadiranHalaqah(s.id, rg).pct, mp = L.mutPersen(s.id, rg), mut = mp.ibadah == null ? null : Math.round((mp.ibadah + mp.adab) / 2);
  const x = L.tahfidzDalam(s.id, rg), pl = L.pelanggaranDalam(s.id, rg), jmlPl = pl.ringan + pl.sedang + pl.berat;
  const tile = (ic, lab, nilai, k) => html`<div class=${"wl-t " + k[1]}><span class="wl-t-ic"><${Icon} n=${ic} s=${17} /></span><small>${lab}</small><b>${nilai}</b><em>${k[0]}</em></div>`;
  return html`<section class="wl-card"><header class="wl-h"><div><small>Bulan ini</small><b>${rg.label}</b></div>
      <button type="button" class="wl-link" onClick=${() => nav.setTab("ananda")}>Selengkapnya <${Icon} n="right" s=${15} /></button></header>
    <div class="wl-tiles">
      ${tile("users", "Kehadiran halaqah", kh == null ? "–" : kh + "%", kata(kh))}
      ${tile("moon", "Ibadah & adab", mut == null ? "–" : mut + "%", kata(mut))}
      ${L.santriIqra(s) ? tile("bookopen", "Tahsin", `${x.tahsinHal} hal`, x.tahsinHal ? ["Iqro'", "hijau"] : ["Belum ada", "mut"]) : tile("bookopen", "Hafalan baru", x.zBaris ? L.fmtBaris(x.zBaris) : "–", x.zBaris >= L.targetHal("bulanan") * 15 ? ["Target tercapai", "hijau"] : x.zBaris ? ["Terus berjalan", "biru"] : ["Belum ada", "mut"])}
      ${tile("shield", "Kedisiplinan", jmlPl ? `${jmlPl} catatan` : "Bersih", jmlPl ? ["Perlu perhatian", "merah"] : ["Alhamdulillah", "hijau"])}</div></section>`;
}

// ---------- PETA 30 JUZ ----------
export function PetaJuz({ s }) {
  const h = L.hafalan(s), pctAktif = h.khatam ? 100 : Math.round((h.baris / h.total) * 100);
  return html`<section class="wl-card"><header class="wl-h"><div><small>Peta hafalan</small><b>${h.khatam ? "Khatam 30 juz" : `${h.selesai.length} juz selesai`}</b></div></header>
    <div class="wl-peta">${DATA.urutanJuz.map(j => { const sel = h.selesai.includes(j), akt = !h.khatam && j === h.aktif;
      return html`<span class=${"wl-j" + (sel ? " ok" : akt ? " now" : "")} title=${`Juz ${j}`}>${akt ? html`<i style=${`height:${pctAktif}%`}></i>` : null}<b>${j}</b></span>`; })}</div>
    <div class="wl-leg"><span><i class="ok"></i>Selesai</span><span><i class="now"></i>Sedang dihafal${h.khatam ? "" : ` (${pctAktif}%)`}</span><span><i></i>Belum</span></div>
    <p class="wl-note">Urutan hafalan di pondok: Juz 30, Juz 29, lalu Juz 1 dan seterusnya.</p></section>`;
}

// ---------- v5.48 GRAFIK HAFALAN BARU PER BULAN (6 bulan terakhir) ----------
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function GrafikHafalan({ s }) {
  const T = L.parseYmd(L.today()), bulan = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(T.getFullYear(), T.getMonth() - i, 1); bulan.push({ k: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, t: BLN[d.getMonth()], b: 0 }); }
  L.setoranSantri(s.id).forEach(x => { if (x.jenis !== "ziyadah" || !x.lulus) return; const m = bulan.find(b => String(x.tanggal || "").startsWith(b.k)); if (m) m.b += Math.max(0, (x.sesudah || 0) - (x.sebelum || 0)); });
  const hal = b => Math.round((b / 15) * 10) / 10, maks = Math.max(1, ...bulan.map(b => hal(b.b))), total = hal(bulan.reduce((a, b) => a + b.b, 0));
  return html`<section class="wl-card"><header class="wl-h"><div><small>Hafalan baru per bulan</small><b>${total ? `${total.toLocaleString("id-ID")} halaman dalam 6 bulan` : "Belum ada hafalan baru"}</b></div></header>
    <div class="gh" role="img" aria-label=${bulan.map(b => `${b.t}: ${hal(b.b)} halaman`).join(", ")}>${bulan.map((b, i) => { const v = hal(b.b);
      return html`<div class=${"gh-k" + (i === 5 ? " kini" : "")}><span class="gh-v">${v ? v.toLocaleString("id-ID") : ""}</span><span class="gh-bar"><i style=${`height:${Math.max(v ? 6 : 0, (v / maks) * 100)}%`}></i></span><span class="gh-t">${b.t}</span></div>`; })}</div>
    <p class="wl-note">Angka = halaman hafalan baru yang lulus disetor. Bulan berjalan ditandai hijau tua.</p></section>`;
}

// ---------- RIWAYAT SETORAN (dikelompokkan per hari) ----------
// v5.90 arti istilah pondok untuk orang tua (dapat dibuka-tutup)
const ISTILAH = [["Ziyadah", "Setoran hafalan baru kepada ustadz."], ["Murojaah", "Mengulang hafalan lama agar tetap kuat."], ["Manzil", "Mengulang hafalan dalam jumlah besar (mis. satu juz) setiap pekan."],
  ["Tasmi'", "Ujian membaca satu juz penuh tanpa melihat mushaf di depan penguji."], ["Tahsin", "Belajar memperbaiki bacaan (tajwid & makhraj) sebelum/selama menghafal."],
  ["Halaqah", "Kelompok kecil santri yang menyetor hafalan kepada satu ustadz."], ["Mutaba'ah", "Catatan ibadah & adab harian santri di asrama."], ["Wali asrama", "Ustadz pengasuh (musyrif) yang mendampingi santri di asrama."],
  ["Juz & halaman", "1 juz = 20 halaman mushaf. Target hafalan 2 juz tiap semester."]];
export function Istilah() {
  return html`<details class="istl"><summary><span class="istl-ic"><${Icon} n="book" s=${18} /></span><span><b>Arti istilah pondok</b><small>Ziyadah, murojaah, tasmi', dan lainnya</small></span><${Icon} n="chev" s=${18} /></summary>
    <dl>${ISTILAH.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></details>`;
}
export function LinimasaSetoran({ s }) {
  const [n, setN] = useState(25);
  const rec = [...L.setoranSantri(s.id)].sort((a, b) => (b.tanggal + String(b.ts || 0)).localeCompare(a.tanggal + String(a.ts || 0)));
  const tampil = rec.slice(0, n), grup = [];
  tampil.forEach(r => { const g = grup[grup.length - 1]; if (g && g.t === r.tanggal) g.l.push(r); else grup.push({ t: r.tanggal, l: [r] }); });
  return html`<section class="wl-card"><header class="wl-h"><div><small>Catatan setoran</small><b>Dari ustadz halaqah</b></div></header>
    ${grup.length ? html`<div class="wl-lini">${grup.map(g => html`<div class="wl-hari"><p>${L.fmtTgl(g.t)}</p>${g.l.map(r => { const t = teksSetoran(r);
        return html`<div class="wl-k"><span class=${"wl-ic " + t.warna}><${Icon} n=${t.ic} s=${18} /></span><span class="wl-kt"><b>${t.judul}</b><small>${t.ket}</small></span></div>`; })}</div>`)}</div>
      ${rec.length > n ? html`<button type="button" class="wl-more" onClick=${() => setN(n + 25)}>Tampilkan lebih banyak</button>` : html`<${TombolDataLama} cls="wl-more" />`}`
      : html`<div class="wl-kosong"><${Empty} t="Belum ada catatan setoran." icon="bookopen" /></div>`}</section>`;
}

// ---------- PERKEMBANGAN (menu Ananda) ----------
function Baris({ lab, nilai, pct, k, ket }) {
  return html`<div class="wl-b"><div class="wl-b-h"><span>${lab}</span><b>${nilai}</b>${k ? html`<em class=${k[1]}>${k[0]}</em>` : null}</div>
    ${pct != null ? html`<span class="wl-bar"><i class=${k ? k[1] : "hijau"} style=${`width:${Math.max(2, Math.min(100, pct))}%`}></i></span>` : null}${ket ? html`<small>${ket}</small>` : null}</div>`;
}
export function Perkembangan({ s }) {
  const p = usePeriode("bulanan"), rg = p.rg;
  const kh = L.kehadiranHalaqah(s.id, rg).pct, kk = L.kehadiranKelas(s.id, undefined, rg).pct, mp = L.mutPersen(s.id, rg), x = L.tahfidzDalam(s.id, rg);
  const tgtBaris = Math.round(L.targetHal(p.jenis) * 15), iz = L.izinDalam(s.id, rg), pl = L.pelanggaranDalam(s.id, rg), jmlPl = pl.ringan + pl.sedang + pl.berat;
  const nilai = DATA.mapel.map(m => { const d = get("nilaiMapel", L.nilaiKey(m.id, s.kelas)), v = d && d.projek ? d.projek[s.id] : null; return { m, v: v === "" || v == null ? null : Number(v) }; });
  const iq = L.santriIqra(s);
  return html`<div class="wl-per">${p.bar}</div>
    <section class="wl-card"><header class="wl-h"><div><small>Kehadiran</small><b>Disiplin hadir</b></div><span class="wl-hic hijau"><${Icon} n="users" s=${18} /></span></header>
      <${Baris} lab="Halaqah tahfidz" nilai=${kh == null ? "–" : kh + "%"} pct=${kh} k=${kata(kh)} />
      <${Baris} lab="Kelas (pelajaran sekolah)" nilai=${kk == null ? "–" : kk + "%"} pct=${kk} k=${kata(kk)} /></section>
    <section class="wl-card"><header class="wl-h"><div><small>Di asrama</small><b>Ibadah & adab</b></div><span class="wl-hic ungu"><${Icon} n="moon" s=${18} /></span></header>
      <${Baris} lab="Ibadah" nilai=${mp.ibadah == null ? "–" : mp.ibadah + "%"} pct=${mp.ibadah} k=${kata(mp.ibadah)} ket="Shalat berjamaah, tilawah, dzikir, dan ibadah harian lainnya" />
      <${Baris} lab="Adab" nilai=${mp.adab == null ? "–" : mp.adab + "%"} pct=${mp.adab} k=${kata(mp.adab)} ket="Sopan santun, kerapian, dan kebersihan" /></section>
    <section class="wl-card"><header class="wl-h"><div><small>Al-Qur'an</small><b>${iq ? "Tahsin & hafalan" : "Hafalan"}</b></div><span class="wl-hic biru"><${Icon} n="bookopen" s=${18} /></span></header>
      ${iq ? html`<${Baris} lab="Belajar membaca (Iqro')" nilai=${`${x.tahsinHal} halaman`} k=${x.tahsinHal ? ["Berjalan", "hijau"] : ["Belum ada", "mut"]} ket=${`${x.tahsin} kali membaca di depan ustadz`} />` : null}
      ${!iq || x.zBaris ? html`<${Baris} lab="Hafalan baru" nilai=${x.zBaris ? L.fmtBaris(x.zBaris) : "–"} pct=${tgtBaris ? Math.round((x.zBaris / tgtBaris) * 100) : null} k=${x.zBaris >= tgtBaris ? ["Target tercapai", "hijau"] : x.zBaris ? ["Belum target", "emas"] : ["Belum ada", "mut"]} ket=${`Target ${L.fmtHal(L.targetHal(p.jenis))} untuk periode ini`} />` : null}
      ${!iq ? html`<${Baris} lab="Mengulang hafalan (murojaah)" nilai=${`${x.muroHal} halaman`} k=${x.muroHal ? ["Rutin", "hijau"] : ["Belum ada", "mut"]} />` : null}
      ${x.tasmiLulus.length ? html`<${Baris} lab="Lulus ujian tasmi'" nilai=${x.tasmiLulus.map(j => "Juz " + j).join(", ")} k=${["Alhamdulillah", "hijau"]} />` : null}</section>
    <section class="wl-card"><header class="wl-h"><div><small>Sekolah</small><b>Nilai tugas projek</b></div><span class="wl-hic emas"><${Icon} n="award" s=${18} /></span></header>
      ${nilai.some(x => x.v != null) ? nilai.map(x => html`<${Baris} lab=${x.m.nama} nilai=${x.v == null ? "–" : x.v} pct=${x.v} k=${x.v == null ? ["Belum dinilai", "mut"] : [nilaiKata(x.v), x.v >= 80 ? "hijau" : x.v >= L.KKM ? "emas" : "merah"]} />`)
        : html`<p class="wl-note" style="margin:2px 0 6px">Belum ada nilai projek pada periode ini.</p>`}
      <p class="wl-note">Nilai UTS, UAS, dan rapor dibagikan saat pembagian rapor.</p></section>
    <section class="wl-card"><header class="wl-h"><div><small>Kedisiplinan</small><b>${jmlPl ? `${jmlPl} catatan pelanggaran` : "Alhamdulillah, tidak ada catatan"}</b></div><span class=${"wl-hic " + (jmlPl ? "merah" : "hijau")}><${Icon} n="shield" s=${18} /></span></header>
      <${Baris} lab="Izin keluar/pulang" nilai=${iz.n ? `${iz.n} kali` : "Tidak ada"} k=${iz.telat ? [`${iz.telat}× terlambat kembali`, "merah"] : null} />
      ${jmlPl ? html`<${Baris} lab="Catatan pelanggaran" nilai=${`${jmlPl} catatan · ${pl.poinRingan + pl.poinSB} poin`} k=${["Mohon dibimbing", "merah"]} ket="Rinciannya ada di menu Izin" />` : null}</section>`;
}

// ---------- IZIN ----------
export function IzinWali({ s }) {
  const iz = all("izin").filter(i => i.santri === s.id).sort((a, b) => b.ts - a.ts), aktif = iz.find(i => i.status === "aktif");
  const bap = all("bap").filter(b => b.santri === s.id).sort((a, b) => b.ts - a.ts), mt = L.motdCatatan(s.id), p = L.poinSantri(s.id), pd = L.pondokOfSantri(s);
  const kes = (kontakUntukSantri(s).find(g => g.k === "wadir_kesantrian") || { orang: [] }).orang.find(st => L.waNomor(st.hp) && st.tampilWali !== false);
  return html`
    <section class=${"wl-status " + (aktif ? (L.terlambat(aktif) ? "merah" : "emas") : "hijau")}><span class="wl-s-ic"><${Icon} n=${aktif ? "door" : "home"} s=${24} /></span>
      <div><small>Status ananda</small><b>${aktif ? (aktif.jenis === "Skorsing" ? "Sedang skorsing" : `Sedang izin ${String(aktif.jenis).toLowerCase()}`) : "Ada di pondok"}</b>
        <em>${aktif ? (L.terlambat(aktif) ? `Seharusnya kembali ${L.fmtDT(aktif.kembali)}` : `Kembali ${L.fmtDT(aktif.kembali)}`) : `${namaS(s)} sedang mengikuti kegiatan pondok`}</em></div></section>
    <${AjuanWali} s=${s} kes=${kes} kirimWa=${bukaWaWali} />
    <section class="wl-card"><header class="wl-h"><div><small>Riwayat</small><b>Izin ananda</b></div></header>
      ${iz.length ? html`<div class="wl-list">${iz.map(i => html`<button type="button" class="wl-row" onClick=${() => nav.go("izinView", { id: i.id })}><span class=${"wl-ic " + (i.status === "aktif" ? "emas" : "hijau")}><${Icon} n="door" s=${18} /></span>
          <span class="wl-kt"><b>${i.jenis === "Skorsing" ? "Skorsing" : `Izin ${String(i.jenis).toLowerCase()}`}</b><small>${L.fmtDT(i.keluar)} sampai ${L.fmtDT(i.kembali)}${i.alasan ? " · " + i.alasan : ""}</small></span>
          <em class=${i.status === "aktif" ? (L.terlambat(i) ? "merah" : "emas") : "hijau"}>${i.status === "aktif" ? (L.terlambat(i) ? "Terlambat" : "Berlangsung") : "Sudah kembali"}</em></button>`)}</div>`
        : html`<p class="wl-note" style="margin:2px 0 4px">Belum pernah izin.</p>`}</section>
    <section class="wl-card"><header class="wl-h"><div><small>Kedisiplinan</small><b>${bap.length || mt.length ? `${p.total} poin catatan` : "Alhamdulillah, bersih"}</b></div><span class=${"wl-hic " + (p.total ? "merah" : "hijau")}><${Icon} n="shield" s=${18} /></span></header>
      ${bap.length || mt.length ? html`<div class="wl-list">${bap.map(b => html`<button type="button" class="wl-row" onClick=${() => nav.go("bapView", { id: b.id })}><span class="wl-ic merah"><${Icon} n="clipboard" s=${18} /></span>
          <span class="wl-kt"><b>${b.pelanggaranNama}</b><small>${L.fmtTgl(b.tanggal)}${b.tingkat ? " · " + b.tingkat : ""} · ketuk untuk penjelasan</small></span><em class="merah">${b.poin} poin</em></button>`)}
        ${mt.slice(0, 10).map(c => html`<div class="wl-row"><span class="wl-ic emas"><${Icon} n="moon" s=${18} /></span><span class="wl-kt"><b>${c.st === "A" ? "Tidak ikut" : "Terlambat"} shalat ${L.WAKTU.find(x => x[0] === c.waktu)[1]}</b><small>${L.fmtTgl(c.tanggal)} · teguran ringan</small></span><em class="emas">${c.poin} poin</em></div>`)}</div>
        <p class="wl-note">Catatan ini bahan pembinaan bersama. Mohon dukung ananda dari rumah.</p>`
        : html`<p class="wl-note" style="margin:2px 0 4px">Tidak ada catatan pelanggaran. Semoga ananda istiqamah.</p>`}</section>`;
}

// ---------- KONTAK USTADZ (di menu Akun) ----------
export function KontakAkun({ s }) {
  const grup = kontakUntukSantri(s).map(g => ({ ...g, orang: g.orang.filter(st => L.waNomor(st.hp) && st.tampilWali !== false) })).filter(g => g.orang.length);
  if (!grup.length) return html`<p class="wl-note" style="margin:0 4px 6px">Nomor ustadz belum diisi oleh pondok.</p>`;
  return html`<div class="group">${grup.flatMap(g => g.orang.map(st => html`<button class="menu-row" onClick=${() => bukaWaWali(st.hp, `Assalamu'alaikum ${st.pendek || st.nama}, saya Ayah/Bunda dari ananda *${s.nama}* (Kelas ${s.kelas}). `)}>
      <${FotoAv} src=${(get("profil", st.id) || {}).foto} nama=${st.nama} size=${38} /><span class="mr-t">${st.pendek || st.nama}<small>${g.judul} · ${g.d.split(",")[0].split(" — ")[0]}</small></span><span class="wl-wa"><${Icon} n="chat" s=${16} /> Chat</span></button>`))}</div>`;
}
