// v8.97 Panduan singkat di tiap menu untuk pengguna baru. Isinya satu sumber dengan tombol "?" (src/bantuan_layar.js).
// Petunjuk muncul sekali per menu, hanya selama 14 hari pertama sebuah akun dipakai di perangkat ini, dan bisa dimatikan sekali ketuk.
// Akun yang sudah lama memakai aplikasi tidak melihatnya, tetapi bisa menyalakannya dari Bantuan → Panduan tiap menu.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Seg } from "./ui.js";
import { BANTUAN_LAYAR } from "./bantuan_layar.js";
import * as L from "./logic.js";
import { baruDisini, akunPetunjuk, bacaPetunjuk, simpanPetunjuk, nyalakanPetunjuk } from "./petunjuk_data.js";
import { me } from "./common.js";
import { toast } from "./store.js";

// menu dengan kepala sendiri (tanpa tombol "?"): petunjuk melayang di bawah layar, di atas tab bawah
const APUNG = new Set(["quran", "tafsir", "dzikir", "sholat", "tajwid", "fiqih", "kuis"]);
export function PetunjukApung() {
  useApp(); const [, segar] = useState(0), s = nav.top && nav.top.screen;
  if (!s || !APUNG.has(s) || nav.splash || !baruDisini(s)) return null;
  const b = BANTUAN_LAYAR[s]; if (!b) return null;
  const tutup = semua => { simpanPetunjuk(semua ? "*" : s); segar(v => v + 1); };
  return html`<aside class="ptj apung" aria-label=${"Petunjuk " + b[0]}><b>${b[0]}</b><ul>${b[1].map(t => html`<li>${t}</li>`)}</ul>
    <div class="ptj-aksi"><button type="button" onClick=${() => tutup(true)}>Matikan petunjuk</button><button type="button" class="ya" onClick=${() => tutup(false)}>Mengerti</button></div></aside>`;
}

// ---------------- layar Panduan tiap menu (Akun → Bantuan) ----------------
const KEL = [
  ["Tahfidz", "guru_tahfidz", ["tahfidz", "absenHalaqah", "ziyadah", "murojaah", "tahsin", "manzil", "tasmi", "ujianList", "izinGuru"]],
  ["Asrama", "musyrif", ["asramaSaya", "mutabaah", "khidmah", "izinCatatan", "cekSehat", "biodataAsrama", "kirimRingkas"]],
  ["Mapel", "guru_mapel", ["mapel", "absenGuru", "absenKelas", "jurnalKelas", "nilaiMapel", "laporanMapel"]],
  ["Pengelolaan tahfidz", "wadir_tahfidz mudir", ["pengelolaan", "dataAwal", "targetHafalan", "ujianIqra", "kinerjaTahfidz", "peringkat", "rekapTahfidz"]],
  ["Kurikulum", "wadir_kurikulum mudir", ["kurikulum", "absenGuruRekap", "jadwal", "jamPelajaran", "kalender", "rekapNilai", "kinerjaGuru", "rankingPrestasi"]],
  ["Kesantrian", "wadir_kesantrian mudir", ["pantauan", "kesantrian", "suratIzin", "catatKembali", "formBap", "rekapIzin", "rekapPelanggaran", "rekapKhidmah", "cekSehat"]],
  ["Kesehatan", "petugas_kesehatan", ["cekSehat", "cekSehatIsi"]],
  ["Keadaan pondok", "mudir wadir_tahfidz wadir_kurikulum wadir_kesantrian", ["hariIni", "arsipSantri"]],
  ["Pimpinan", "mudir admin", ["saranWali", "laporanIsi", "pengumuman"]],
  ["Admin", "admin", ["dataMaster", "santriAdmin", "pendaftarAdmin", "tutupTahun", "naikKelas", "arsipSantri", "akunAdmin", "pemakaianAkun", "halaqahAdmin", "impor"]],
  ["Aplikasi", "konten", ["absenGuruAtur", "berandaAtur", "aturAdzan", "ulasanAdmin", "daftarTamu", "infaqAdmin", "infaqPakai", "pantau", "pantauPengguna", "laporanGalat", "pantauBiaya"]],
  ["Laporan & data", "staf", ["laporan", "raporList", "kinerja", "alumni", "logUbah", "asisten"]],
  ["Ananda", "wali", ["hafalan", "ananda", "ringkasBulan", "waliIzin", "waliProfil", "kontakUstadz", "saran"]],
  ["Ibadah & belajar", "umum", ["quran", "tafsir", "dzikir", "sholat", "tajwid", "fiqih", "kamusBahasa", "belajarKitab", "artikel", "video", "kuis"]],
  ["Umum", "", ["caraNilai", "cari", "kabarTab", "dokumen", "notifikasi", "sidikJari", "akunGoogle"]],
];
export function PanduanMenu() {
  useApp(); const [buka, setBuka] = useState(""), [nyala, setNyala] = useState(akunPetunjuk() && bacaPetunjuk().aktif ? "ya" : "tidak"), wali = nav.user.kind === "wali", r = wali ? [] : me().roles;
  const l = KEL.filter(([, p]) => !p || (p === "umum" && !L.hanyaPengurus(wali ? null : me())) || (p === "konten" && !wali && L.bolehKonten(me())) || (p === "wali" ? wali : !wali && ((p === "staf" && !L.akunSistem(me())) || p.split(" ").some(x => r.includes(x)))));
  const ganti = v => { if (v === "ya") { nyalakanPetunjuk(); toast("Petunjuk muncul sekali di tiap menu yang dibuka", "info"); } else simpanPetunjuk("*"); setNyala(v); };
  return html`<${SubHeader} title="Panduan tiap menu" sub="Kegunaan dan cara memakai menu di akun ini" /><div class="wrap pm">
    <div class="pm-atur"><span><b>Petunjuk saat membuka menu</b><small>Muncul sekali untuk tiap menu</small></span><${Seg} small items=${[["ya", "Nyala"], ["tidak", "Mati"]]} value=${nyala} onChange=${ganti} /></div>
    ${l.map(([j, , ks]) => html`<section key=${j}><h2>${j}</h2><div class="pm-l">${ks.filter(k => BANTUAN_LAYAR[k]).map(k => { const [t, p] = BANTUAN_LAYAR[k], on = buka === j + k;
      return html`<div key=${k}><button type="button" aria-expanded=${on} onClick=${() => setBuka(on ? "" : j + k)}><b>${t}</b><${Icon} n=${on ? "up" : "down"} s=${18} /></button>${on ? html`<ul>${p.map(x => html`<li>${x}</li>`)}</ul>` : null}</div>`; })}</div></section>`)}</div>`;
}
