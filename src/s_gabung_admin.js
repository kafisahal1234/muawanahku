// v9.58 (keputusan pemilik: menu Admin dirapikan, yang mirip digabung): layar Data Master yang mirip
// dijadikan satu halaman bertab. Layar aslinya dipakai apa adanya; judul & deret tab dititipkan lewat konteks Gabungan.
import { useState } from "preact/hooks";
import { html, nav, useApp, Seg, Gabungan } from "./ui.js";
import { AkunAdmin, AsramaAdmin, KelasAdmin } from "./s_admin.js";
import { DaftarAkun } from "./s_akun.js";
import { HalaqahAdmin } from "./s_halaqah.js";
import { ImporSantri } from "./s_ai.js";
import { UnduhData } from "./excel.js";
import { NaikKelas } from "./naik_kelas.js";
import { TutupTahun, ArsipSantri } from "./arsip.js";
import { BerandaAtur } from "./beranda_atur.js";
import { SloganAdmin } from "./slogan.js";
import { DaftarTamu } from "./tamu_admin.js";
import { UlasanAdmin } from "./ulasan.js";
import { PantauanAplikasi } from "./pantauan_aplikasi.js";
import { LogPerubahan } from "./s_koreksi.js";
import { LaporanIsi } from "./lapor_isi.js";
import { PemakaianAkun } from "./perangkat.js";
import { me, kelolaKonten } from "./common.js";
import * as L from "./logic.js";
import { KONTEN } from "./s_admin.js";

// [kunci layar asli (dipakai tombol "?" bantuan), label tab, komponen]
const JENIS = {
  akun: { t: "Akun", tabs: [["akunAdmin", "Kelola guru", AkunAdmin], ["daftarAkun", "Daftar akun", DaftarAkun], ["pemakaianAkun", "HP masuk", PemakaianAkun]] },
  pondok: { t: "Asrama & Kelas", tabs: [["asramaAdmin", "Asrama", AsramaAdmin], ["halaqahAdmin", "Halaqah", HalaqahAdmin], ["kelasAdmin", "Kelas", KelasAdmin]] },
  berkas: { t: "Impor & Unduh", tabs: [["impor", "Impor data", ImporSantri], ["unduhData", "Unduh Excel", UnduhData]] },
  tahun: { t: "Akhir Tahun", tabs: [["naikKelas", "Naik kelas", NaikKelas], ["tutupTahun", "Tutup tahun", TutupTahun], ["arsipSantri", "Arsip", ArsipSantri]] },
  tampilan: { t: "Poster & Slogan", tabs: [["berandaAtur", "Poster tamu", BerandaAtur], ["sloganAdmin", "Slogan", SloganAdmin]] },
  tamu: { t: "Tamu & Ulasan", tabs: [["daftarTamu", "Daftar tamu", DaftarTamu], ["ulasanAdmin", "Ulasan", UlasanAdmin]] },
  pantau: { t: "Pantauan & Riwayat", tabs: [["pantauanAplikasi", "Aplikasi", PantauanAplikasi], ["logUbah", "Riwayat", LogPerubahan], ["laporanIsi", "Laporan", LaporanIsi]] },
};
export function AdminGabung({ jenis, k: awal }) {
  useApp();
  // tab aplikasi hanya untuk pengelola konten; "HP masuk" jadi tab sendiri bagi Admin yang tidak lagi membuka Pantauan aplikasi
  const kt = kelolaKonten(), J0 = JENIS[jenis] || JENIS.akun, tabs = J0.tabs.filter(([id]) => (id === "pemakaianAkun" ? !kt : (kt || !KONTEN.has(id)) && !(id === "halaqahAdmin" && L.adminAkunSaja(me()))));
  const J = tabs.length ? { ...J0, tabs } : JENIS.akun, [k, setK] = useState(awal || J.tabs[0][0]);
  const T = J.tabs.find(x => x[0] === k) || J.tabs[0], C = T[2];
  // tab terakhir diingat di tumpukan layar, jadi "Kembali" dari halaman lanjutan tidak melompat ke tab pertama
  const pilih = v => { if (nav.top && nav.top.screen === "adminGabung") nav.top.params.k = v; setK(v); };
  const seg = html`<div class="gb-seg"><${Seg} items=${J.tabs.map(([id, l]) => [id, l])} value=${T[0]} onChange=${pilih} /></div>`;
  return html`<${Gabungan.Provider} value=${{ t: J.t, seg, layar: T[0] }}><${C} key=${T[0]} /></${Gabungan.Provider}>`;
}
