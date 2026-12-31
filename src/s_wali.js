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
import { pilihKesantrian } from "./pesan_izin.js";
import { FotoAv } from "./common.js";
import { bukaRincian } from "./rincian_nilai.js";
import { TombolDataLama } from "./s_santri.js";

// ---------- kata yang mudah dipahami ----------
export const kata = p => (p == null ? ["Belum ada data", "mut"] : p >= 90 ? ["Sangat baik", "hijau"] : p >= 75 ? ["Baik", "biru"] : p >= 60 ? ["Cukup", "emas"] : ["Perlu perhatian", "merah"]);
const nilaiKata = n => (n == null || n === "" ? "" : n >= 90 ? "Sangat baik" : n >= 80 ? "Baik" : n >= L.KKM ? "Cukup" : "Perlu diulang");
const STATUS_KATA = { H: ["Hadir", "hijau"], S: ["Sakit", "emas"], I: ["Izin", "biru"], A: ["Tidak hadir", "merah"], M: ["Terlambat", "emas"], T: ["Terlambat", "emas"] };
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
    const st = sesi.map(se => { const d = hq ? get("absenHalaqah", L.halaqahKey(hq.id, tgl, se)) : null; return [se, d ? L.statusHalaqah(s, tgl, se) : null]; }), ada = st.filter(([, v]) => v);
    const buruk = ada.some(([, v]) => v === "A"), kurang = ada.some(([, v]) => v === "S" || v === "I" || v === "M" || v === "T");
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

// ---------- ANANDA PEKAN INI (v8.16, keputusan pengguna: per pekan, bukan per hari; di tab Ananda, bukan Beranda) ----------
// Pekan = Senin–Ahad pekan berjalan (sampai hari ini). Angka dari hitungan yang sama dengan rekap (kehadiran, setoran, mutaba'ah).
export function AnandaPekanIni({ s }) {
  const rg = L.periodeRange("pekanan"), p = L.pondokOfSantri(s), nm = namaS(s), iz = L.izinAktif(s.id)[0];
  const kh = L.kehadiranHalaqah(s.id, rg), kk = L.kehadiranKelas(s.id, null, rg), x = L.tahfidzDalam(s.id, rg), mp = L.mutPersen(s.id, rg);
  const hariHq = L.hariAktifDalam(rg, "halaqah", p).length, hariK = L.hariAktifDalam(rg, "kbm").length;
  const sakit = (kh.S || 0) + (kk.S || 0), isi = (kh.tot || 0) + (kk.tot || 0);
  // 1) kondisi pekan ini
  const kondisi = iz ? { w: "emas", ic: "door", t: `Sedang ${iz.jenis === "Skorsing" ? "skorsing" : "izin " + String(iz.jenis || "").toLowerCase()}`, k: `Kembali ${L.fmtDT(iz.kembali)}` }
    : sakit ? { w: "emas", ic: "heart", t: `${nm} tercatat sakit ${sakit} kali pekan ini`, k: "Dari absen halaqah & kelas" }
    : isi ? { w: "hijau", ic: "check", t: `${nm} di pondok dan mengikuti kegiatan`, k: "Berdasarkan absen pekan ini" }
    : !hariHq && !hariK ? { w: "mut", ic: "calendar", t: "Pekan ini tidak ada kegiatan belajar", k: "Halaqah & kelas libur" }
    : { w: "mut", ic: "clock", t: "Belum ada absen pekan ini", k: "Kondisi tampil begitu ustadz mengabsen" };
  const nada = v => v == null ? "mut" : v >= 90 ? "hijau" : v >= 75 ? "emas" : "merah";
  // 2) halaqah
  const halaqah = !kh.sesi ? { w: "mut", n: "Libur", k: "Tidak ada halaqah" } : !kh.tot ? { w: "mut", n: "Belum", k: "Belum diabsen" }
    : kh.pct == null ? { w: "mut", n: kh.S ? "Sakit" : "Izin", k: "Tidak mengurangi nilai" }
    : { w: nada(kh.pct), n: `${kh.pct}%`, k: L.teksAbsen(kh) };
  // 3) setoran
  const setoran = x.zBaris ? { w: "hijau", n: `${(x.zBaris / 15).toLocaleString("id-ID", { maximumFractionDigits: 1 })} hal`, k: `hafalan baru${x.muro ? ` · ${x.muro}× murojaah` : ""}` }
    : x.tahsinHal ? { w: "hijau", n: `${x.tahsinHal} hal`, k: "Tahsin (Iqro')" }
    : x.muro ? { w: "hijau", n: `${x.muro}×`, k: "murojaah" }
    : !kh.sesi ? { w: "mut", n: "Libur", k: "Tidak ada setoran" } : { w: "mut", n: "Belum", k: "Belum ada setoran pekan ini" };
  // 4) kelas
  const kelas = !kk.sesi ? { w: "mut", n: "Libur", k: "Tidak ada KBM" } : !kk.tot ? { w: "mut", n: "Belum", k: "Belum diabsen" }
    : { w: nada(kk.pct), n: `${kk.pct}%`, k: `hadir ${kk.H} dari ${kk.tot} jam pelajaran` };
  // 5) ibadah & adab
  const ib = mp.ibadah == null ? null : Math.round((mp.ibadah + mp.adab) / 2);
  const ibadah = !L.hariAktifDalam(rg, "asrama", p).length ? { w: "mut", n: "Libur", k: "Tidak dinilai pekan ini" } : ib == null ? { w: "mut", n: "Belum", k: "Dinilai wali asrama" } : { w: nada(ib), n: `${ib}%`, k: "rata-rata pekan ini" };
  const Kotak = ({ ic, lab, x, go }) => html`<button type="button" class=${"aht-k " + x.w} onClick=${go}><span class="aht-ic"><${Icon} n=${ic} s=${17} /></span><small>${lab}</small><b>${x.n}</b><em>${x.k}</em></button>`;
  const r = L.rentangHitung(rg), tg = t => L.fmtShort(t);
  return html`<section class="aht" aria-label="Ananda pekan ini">
    <header class="aht-h"><b>${nm} pekan ini</b><small>${r.kosong ? rg.label.replace("Pekan ", "") : `${tg(r.dari)} – ${tg(r.sampai)}`}</small></header>
    <div class=${"aht-kondisi " + kondisi.w}><span class="aht-ic"><${Icon} n=${kondisi.ic} s=${20} /></span><span><b>${kondisi.t}</b><small>${kondisi.k}</small></span></div>
    ${[halaqah, setoran, kelas, ibadah].every(y => y.w === "mut") ? null : html`<div class="aht-grid">
      <${Kotak} ic="users" lab="Halaqah" x=${halaqah} go=${kh.tot ? () => bukaRincian({ j: "halaqah", sid: s.id }, rg) : null} />
      <${Kotak} ic="bookopen" lab="Setoran" x=${setoran} go=${() => nav.setTab("hafalan")} />
      <${Kotak} ic="layers" lab="Masuk kelas" x=${kelas} go=${kk.tot ? () => bukaRincian({ j: "kelas", sid: s.id }, rg) : null} />
      <${Kotak} ic="moon" lab="Ibadah & adab" x=${ibadah} go=${mp.isi ? () => bukaRincian({ j: "mut", sid: s.id }, rg) : null} />
    </div>`}</section>`;
}

// ---------- KARTU ANANDA (Beranda wali, v8.99; menggantikan kartu "Bulan ini") ----------
// Siapa ananda, sampai mana hafalannya (30 juz menurut urutan hafalan pondok), dan empat hal pokok bulan ini.
export function KartuAnanda({ s }) {
  const h = L.hafalan(s), iq = L.santriIqra(s), t = L.tahsinStatus(s), iz = L.izinAktif(s.id)[0], a = L.asramaAman(s.asrama), hal = Math.floor(h.baris / 15);
  const rg = L.periodeRange("bulanan"), kh = L.kehadiranHalaqah(s.id, rg).pct, mp = L.mutPersen(s.id, rg), mut = mp.ibadah == null ? null : Math.round((mp.ibadah + mp.adab) / 2);
  const x = L.tahfidzDalam(s.id, rg), pl = L.pelanggaranDalam(s.id, rg), jmlPl = pl.ringan + pl.sedang + pl.berat;
  const Isi = ({ lab, v, k, go }) => html`<div><dt>${lab}</dt>${v == null ? html`<dd class="kosong">Belum ada catatan</dd>` : html`<dd>${go ? html`<button type="button" class="ka-r" onClick=${go} aria-label=${`${lab} ${v}, lihat rinciannya`}>${v}<${Icon} n="info" s=${14} /></button>` : v}${k ? html`<em class=${k[1]}>${k[0]}</em>` : null}</dd>`}</div>`;
  const hanyaIqra = iq && h.jumlah === 0, jilid = (t && Number(t.jilid)) || 0;
  return html`<section class="ka" aria-label="Ringkasan ananda">
    <button type="button" class="ka-atas" onClick=${() => nav.setTab("ananda")}><${FotoAv} src=${(get("profil", "s_" + s.id) || {}).foto} nama=${s.nama} size=${52} />
      <span class="ka-nm"><b>${s.nama}</b><small>Kelas ${s.kelas}${a && a.nama ? `, ${a.nama}` : ""}</small></span><${Icon} n="right" s=${20} /></button>
    ${iz ? html`<p class="ka-izin"><${Icon} n="door" s=${18} />Sedang ${iz.jenis === "Skorsing" ? "skorsing" : "izin " + String(iz.jenis || "").toLowerCase()}, kembali ${L.fmtDT(iz.kembali)}</p>` : null}
    <button type="button" class="ka-hf" onClick=${() => nav.setTab("hafalan")}>${hanyaIqra
      ? html`<span class="ka-hf-t"><b>${jilid ? `Iqro' ${jilid}` : "Belajar Iqro'"}</b><span>${jilid ? `halaman ${t.hal || 0}` : ""}</span></span>
        <span class="ka-pita jilid" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(j => html`<i class=${j < jilid ? "ok" : j === jilid ? "kini" : ""} style=${j === jilid ? "--isi:50%" : ""}></i>`)}</span>`
      : html`<span class="ka-hf-t"><b>${h.khatam ? "Khatam 30 juz" : `${h.selesai.length} juz${hal ? ` ${hal} halaman` : ""}`}</b><span>${h.khatam ? "" : `Sekarang Juz ${h.aktif}`}</span></span>
        <span class="ka-pita" aria-hidden="true">${DATA.urutanJuz.map(j => { const kini = !h.khatam && j === h.aktif; return html`<i class=${h.selesai.includes(j) ? "ok" : kini ? "kini" : ""} style=${kini ? `--isi:${Math.round((h.baris / h.total) * 100)}%` : ""}></i>`; })}</span>`}</button>
    <p class="ka-bln">${rg.label}</p>
    <dl><${Isi} lab="Hadir halaqah" v=${kh == null ? null : kh + "%"} k=${kata(kh)} go=${() => bukaRincian({ j: "halaqah", sid: s.id }, rg)} />
      <${Isi} lab="Ibadah & adab" v=${mut == null ? null : mut + "%"} k=${kata(mut)} go=${() => bukaRincian({ j: "mut", sid: s.id }, rg)} />
      ${iq ? html`<${Isi} lab="Tahsin" v=${x.tahsinHal ? `${x.tahsinHal} halaman` : null} />` : html`<${Isi} lab="Hafalan baru" v=${x.zBaris ? `${(x.zBaris / 15).toLocaleString("id-ID", { maximumFractionDigits: 1 })} halaman` : null} />`}
      <${Isi} lab="Kedisiplinan" v=${jmlPl ? `${jmlPl} catatan` : "Baik"} /></dl></section>`;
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
  L.setoranSantri(s.id).forEach(x => { if (x.jenis !== "ziyadah" || !x.lulus) return; const m = bulan.find(b => String(x.tanggal || "").startsWith(b.k)); if (m) m.b += L.barisBaru(x); });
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
const SARING_SETOR = [["semua", "Semua"], ["ziyadah", "Hafalan baru"], ["murojaah", "Murojaah"], ["manzil", "Manzil"], ["tasmi", "Tasmi'"]];
const JUDUL_SETOR = { ziyadah: "Hafalan baru", murojaah: "Mengulang hafalan", manzil: "Ulangan pekanan" };
// v8.99: satu kelompok per hari, setoran sejenis pada hari yang sama digabung; 7 hari dulu; bisa disaring
export function LinimasaSetoran({ s }) {
  const [n, setN] = useState(7), [sr, setSr] = useState("semua"), jenisSr = r => (r.jenis === "lewatiTasmi" ? "tasmi" : r.jenis);
  const rec = [...L.setoranSantri(s.id)].sort((a, b) => (b.tanggal + String(b.ts || 0)).localeCompare(a.tanggal + String(a.ts || 0)));
  const ada = new Set(rec.map(jenisSr)), pilihan = SARING_SETOR.filter(([k]) => k === "semua" || ada.has(k)), grup = [];
  rec.filter(r => sr === "semua" || jenisSr(r) === sr).forEach(r => { let g = grup[grup.length - 1]; if (!g || g.t !== r.tanggal) grup.push(g = { t: r.tanggal, l: [] });
    const t = teksSetoran(r), ulang = r.lulus === false, k = JUDUL_SETOR[r.jenis] && !ulang ? r.jenis : r.jenis + (r.id || r.ts), sama = g.l.find(y => y.k === k), ket = String(t.ket).replace(/ · nilai .*$/, "");
    if (sama) { sama.ket.unshift(ket); if (r.nilai != null) sama.nilai.push(Number(r.nilai)); }
    else g.l.push({ k, w: t.warna, judul: ulang ? t.judul : JUDUL_SETOR[r.jenis] || t.judul, ket: [ket], nilai: r.nilai != null ? [Number(r.nilai)] : [], ulang }); });
  const mutu = b => { if (!b.nilai.length) return null; const v = b.nilai.reduce((p, q) => p + q, 0) / b.nilai.length; return html`<span class=${"ls-n" + (v < L.KKM ? " merah" : v < 80 ? " emas" : "")}>${nilaiKata(v)}</span>`; };
  return html`<section class="wl-card"><header class="wl-h"><div><b>Catatan setoran</b></div></header>
    ${pilihan.length > 2 ? html`<div class="ls-saring" role="group" aria-label="Saring catatan setoran">${pilihan.map(([k, t]) => html`<button type="button" key=${k} aria-pressed=${sr === k ? "true" : "false"} onClick=${() => { setSr(k); setN(7); }}>${t}</button>`)}</div>` : null}
    ${grup.length ? html`${grup.slice(0, n).map(g => html`<div class="ls-hari" key=${g.t}><h4>${L.fmtTgl(g.t)}</h4>${g.l.map(b => html`<div class="ls-br"><i class=${b.w}></i><p><b>${b.judul}</b>${b.ket.map(k => html`<span>${k}</span>`)}</p>${mutu(b)}</div>`)}</div>`)}
      ${grup.length > n ? html`<button type="button" class="wl-more" onClick=${() => setN(n + 14)}>Tampilkan hari sebelumnya</button>` : html`<${TombolDataLama} cls="wl-more" />`}`
      : html`<div class="wl-kosong"><${Empty} t="Belum ada catatan setoran." icon="bookopen" /></div>`}</section>`;
}

// ---------- PERKEMBANGAN (menu Ananda) ----------
function Baris({ lab, nilai, pct, k, ket, go }) {
  const T = go && pct != null ? "button" : "div";
  return html`<${T} type=${T === "button" ? "button" : undefined} onClick=${T === "button" ? go : undefined} class=${"wl-b" + (T === "button" ? " bisa" : "")}><div class="wl-b-h"><span>${lab}${T === "button" ? html`<${Icon} n="info" s=${14} />` : null}</span><b>${nilai}</b>${k ? html`<em class=${k[1]}>${k[0]}</em>` : null}</div>
    ${pct != null ? html`<span class="wl-bar"><i class=${k ? k[1] : "hijau"} style=${`width:${Math.max(2, Math.min(100, pct))}%`}></i></span>` : null}${ket ? html`<small>${ket}</small>` : null}</${T}>`;
}
export function Perkembangan({ s }) {
  const p = usePeriode("bulanan"), rg = p.rg;
  const khl = L.kehadiranHalaqah(s.id, rg), kh = khl.pct, kkl = L.kehadiranKelas(s.id, undefined, rg), kk = kkl.pct, mp = L.mutPersen(s.id, rg), x = L.tahfidzDalam(s.id, rg);
  const tgtBaris = L.targetBaris(rg, L.pondokOfSantri(s)).baris, iz = L.izinDalam(s.id, rg), pl = L.pelanggaranDalam(s.id, rg), jmlPl = pl.ringan + pl.sedang + pl.berat;
  const iq = L.santriIqra(s);
  return html`<div class="wl-per">${p.bar}</div>
    <section class="wl-card"><header class="wl-h"><div><small>Kehadiran</small><b>Disiplin hadir</b></div><span class="wl-hic hijau"><${Icon} n="users" s=${18} /></span></header>
      <${Baris} go=${() => bukaRincian({ j: "halaqah", sid: s.id }, rg)} lab="Halaqah tahfidz" nilai=${kh == null ? "–" : kh + "%"} pct=${kh} k=${kata(kh)} ket=${L.teksAbsen(khl, "halaqah") || null} />
      <${Baris} go=${() => bukaRincian({ j: "kelas", sid: s.id }, rg)} lab="Kelas (pelajaran sekolah)" nilai=${kk == null ? "–" : kk + "%"} pct=${kk} k=${kata(kk)} ket=${L.teksAbsen(kkl, "pertemuan") || null} /></section>
    <section class="wl-card"><header class="wl-h"><div><small>Di asrama</small><b>Ibadah & adab</b></div><span class="wl-hic ungu"><${Icon} n="moon" s=${18} /></span></header>
      <${Baris} go=${() => bukaRincian({ j: "mut", sid: s.id }, rg)} lab="Ibadah" nilai=${mp.ibadah == null ? "–" : mp.ibadah + "%"} pct=${mp.ibadah} k=${kata(mp.ibadah)} ket="Shalat berjamaah, tilawah, dzikir, dan ibadah harian lainnya" />
      <${Baris} go=${() => bukaRincian({ j: "mut", sid: s.id }, rg)} lab="Adab" nilai=${mp.adab == null ? "–" : mp.adab + "%"} pct=${mp.adab} k=${kata(mp.adab)} ket="Sopan santun, kerapian, dan kebersihan" /></section>
    <section class="wl-card"><header class="wl-h"><div><small>Al-Qur'an</small><b>${iq ? "Tahsin & hafalan" : "Hafalan"}</b></div><span class="wl-hic biru"><${Icon} n="bookopen" s=${18} /></span></header>
      ${iq ? html`<${Baris} lab="Belajar membaca (Iqro')" nilai=${`${x.tahsinHal} halaman`} k=${x.tahsinHal ? ["Berjalan", "hijau"] : ["Belum ada", "mut"]} ket=${`${x.tahsin} kali membaca di depan ustadz`} />` : null}
      ${!iq || x.zBaris ? html`<${Baris} lab="Hafalan baru" nilai=${x.zBaris ? L.fmtBaris(x.zBaris) : "–"} pct=${tgtBaris ? Math.round((x.zBaris / tgtBaris) * 100) : null} k=${x.zBaris >= tgtBaris ? ["Target tercapai", "hijau"] : x.zBaris ? ["Belum target", "emas"] : ["Belum ada", "mut"]} ket=${`Target ${L.fmtHal(L.targetHal(p.jenis))} untuk periode ini`} />` : null}
      ${!iq ? html`<${Baris} lab="Mengulang hafalan (murojaah)" nilai=${`${x.muroHal} halaman`} k=${x.muroHal ? ["Rutin", "hijau"] : ["Belum ada", "mut"]} />` : null}
      ${x.tasmiLulus.length ? html`<${Baris} lab="Lulus ujian tasmi'" nilai=${x.tasmiLulus.map(j => "Juz " + j).join(", ")} k=${["Alhamdulillah", "hijau"]} />` : null}</section>
    <section class="wl-card"><header class="wl-h"><div><small>Kedisiplinan</small><b>${jmlPl ? `${jmlPl} catatan pelanggaran` : "Alhamdulillah, tidak ada catatan"}</b></div><span class=${"wl-hic " + (jmlPl ? "merah" : "hijau")}><${Icon} n="shield" s=${18} /></span></header>
      <${Baris} lab="Izin keluar/pulang" nilai=${iz.n ? `${iz.n} kali` : "Tidak ada"} k=${iz.telat ? [`${iz.telat}× terlambat kembali`, "merah"] : null} />
      ${jmlPl ? html`<${Baris} lab="Catatan pelanggaran" nilai=${`${jmlPl} catatan · ${pl.poinRingan + pl.poinSB} poin`} k=${["Mohon dibimbing", "merah"]} ket="Rinciannya ada di menu Izin" />` : null}</section>`;
}

// ---------- IZIN ----------
export function IzinWali({ s }) {
  const iz = all("izin").filter(i => i.santri === s.id).sort((a, b) => b.ts - a.ts), aktif = iz.find(i => i.status === "aktif");
  const bap = all("bap").filter(b => b.santri === s.id).sort((a, b) => b.ts - a.ts), mt = L.motdCatatan(s.id), p = L.poinSantri(s.id), pd = L.pondokOfSantri(s);
  const kes = pilihKesantrian((kontakUntukSantri(s).find(g => g.k === "wadir_kesantrian") || {}).orang, pd); // Kesantrian pondok santri ini, tidak pernah pondok lain
  return html`
    <section class=${"wl-status " + (aktif ? (L.terlambat(aktif) ? "merah" : "emas") : "hijau")}><span class="wl-s-ic"><${Icon} n=${aktif ? "door" : "home"} s=${24} /></span>
      <div><small>Status ananda</small><b>${aktif ? (aktif.jenis === "Skorsing" ? "Sedang skorsing" : `Sedang izin ${String(aktif.jenis).toLowerCase()}`) : "Ada di pondok"}</b>
        <em>${aktif ? (L.terlambat(aktif) ? `Seharusnya kembali ${L.fmtDT(aktif.kembali)}` : L.belumDicatat(aktif) ? `Batas kembali ${L.fmtDT(aktif.kembali)}, menunggu dicatat pondok` : `Kembali ${L.fmtDT(aktif.kembali)}`) : `${namaS(s)} sedang mengikuti kegiatan pondok`}</em></div></section>
    <${AjuanWali} s=${s} kes=${kes} kirimWa=${bukaWaWali} />
    <section class="wl-card"><header class="wl-h"><div><small>Riwayat</small><b>Izin ananda</b></div></header>
      ${iz.length ? html`<div class="wl-list">${iz.map(i => html`<button type="button" class="wl-row" onClick=${() => nav.go("izinView", { id: i.id })}><span class=${"wl-ic " + (i.status === "aktif" ? "emas" : "hijau")}><${Icon} n="door" s=${18} /></span>
          <span class="wl-kt"><b>${i.jenis === "Skorsing" ? "Skorsing" : `Izin ${String(i.jenis).toLowerCase()}`}</b><small>${L.fmtDT(i.keluar)} sampai ${L.fmtDT(i.kembali)}${i.alasan ? " · " + i.alasan : ""}</small></span>
          <em class=${i.status === "aktif" ? (L.terlambat(i) ? "merah" : "emas") : "hijau"}>${i.status === "aktif" ? (L.terlambat(i) ? "Terlambat" : L.belumDicatat(i) ? "Menunggu dicatat" : "Berlangsung") : "Sudah kembali"}</em></button>`)}</div>`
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
