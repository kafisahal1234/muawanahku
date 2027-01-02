import { aturDaftarTab } from "./geser_tab.js"; // v6.44: geser kiri-kanan pindah tab DIMATIKAN (keputusan pengguna: membuat aplikasi agak eror)
import * as RB from "./ringkas_bulan.js";
import * as DK from "./dokumen.js";
import * as AR from "./artikel.js";
import * as VD from "./video.js";
import * as KN from "./kinerja.js";
import * as BP from "./buku_pdf.js";
import * as EB from "./ebook.js"; // v10.0
import { KamusBahasa } from "./kamus_bahasa.js";
import * as PH from "./pantau_hafalan.js"; // v8.97
import * as CS from "./catatan_santri.js"; // v9.4
import * as CK from "./cek_sehat.js"; // v19.8 cek kesehatan bulanan
import { Piagam } from "./piagam.js"; // v8.97
import * as TJA from "./tajwid_app.js";
import * as TJP from "./tajwid_peta.js"; // v19.10
import * as FQ from "./fiqih.js";
import * as MK from "./maktabah.js";
import * as BKT from "./belajar_kitab.js"; // v9.23
import * as MKC from "./maktabah_coret.js"; // v8.50
import { susulkanCoret } from "./coret_akun.js";
import * as TK from "./s_tanya.js"; // v8.59
import * as KB2 from "./kitab_baca.js";
import { render, Component } from "preact";
import * as GB from "./s_gabung.js";
import * as YY from "./s_yayasan.js";
import { tabStaf } from "./tab_peran.js";
import * as PT from "./s_pantauan.js";
import { pasangTarik } from "./tarik.js";
import { pasangGeserIsi } from "./geser_isi.js";
import { pasangZoom } from "./zoom.js";
import { pasangHitung } from "./hitung.js";
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, ToastHost, SubHeader, Empty } from "./ui.js";
import { KembaliBawah, perluKembaliBawah } from "./kembali_bawah.js";
import { pasangNavKecil } from "./nav_kecil.js";
import { pasangBekal } from "./bekal.js";
import { S, initStore, sambungUlang, toast, segarkanTampilan, dengarAju, dengarWali, perbaruiSesi } from "./store.js";
import { selaraskanJam } from "./waktu.js";
import { aktifkanServer } from "./server_akun.js";
import { selaraskanKodeWali, selaraskanRingkas, pasangKodeSantri, tandaiStatusStaf } from "./cloud.js";
import * as L from "./logic.js";
import * as T from "./s_tahfidz.js";
import * as A from "./s_asrama.js";
import * as M from "./s_mapel.js";
import * as K from "./s_kurikulum.js";
import * as SIL from "./silabus.js";
import { SilabusUnggah } from "./silabus_unggah.js";
import { RankingPrestasi } from "./ranking.js";
import * as KS from "./s_kesantrian.js";
import * as W from "./s_wadir.js";
import * as AD from "./s_admin.js";
import * as SA from "./s_santri.js";
import * as WA from "./s_wa.js";
import * as AK from "./s_akun.js";
import * as HM from "./s_home.js";
import * as SH from "./s_sholat.js";
import { SholatAtur, SholatNotif } from "./s_sholat_atur.js";
import * as KB from "./kabar.js";
import * as SE from "./story_edit.js";
import { Panduan } from "./panduan.js";
import * as IA from "./izin_aju.js";
import * as AL from "./alumni.js";
import { NaikKelas } from "./naik_kelas.js";
import { HariIni } from "./hari_ini.js";
import { PenyimpananHP } from "./penyimpanan.js";
import * as BA from "./beranda_atur.js";
import * as QR from "./quran.js";
import * as DZ from "./dzikir.js";
import * as SY from "./s_system.js";
import { YangBaru, LembarBaru } from "./yangbaru.js";
import { pasangPembaruan, PilPembaruan } from "./pembaruan.js";
import * as RK from "./s_rekap.js";
import * as RM from "./s_rekapmodul.js";
import * as HQ from "./s_halaqah.js";
import * as PF from "./s_profil.js";
import * as KO from "./s_koreksi.js";
import * as AI from "./s_ai.js";
import * as AS from "./s_asisten.js";
import * as PG from "./s_pengetahuan.js";
import { NotifRinci } from "./notif_rinci.js";
import { RincianHost } from "./rincian_nilai.js";
import { CaraNilai } from "./cara_nilai.js";
import * as HB from "./s_hafalanbulan.js";
import * as TT from "./s_ttd.js";
import * as TS from "./s_tahsin.js";
import * as KH from "./s_khidmah.js";
import * as LP from "./s_laporan.js";
import * as RPT from "./s_rapat.js";
import "./rekap_pimpinan.js"; // v19.9 rekap angka untuk Mudir & Yayasan (ditulis otomatis oleh akun pemegang rincian)
import * as NT from "./notif.js";
import { siapkanStempel } from "./stempel.js";
import { lengkapiFotoPoster } from "./potong.js";
import * as PB from "./publik.js";
import * as LI from "./lapor_isi.js";
import * as GL from "./galat.js";
GL.pasangPemantau();
import { me } from "./common.js";
import { LOGO } from "./data.js";
import { APP_LOGO } from "./logo_app.js";
import { FotoAv, fotoUser, LEBAR_MQ, layarLebar } from "./common.js";
import { Ikon, adaIkon, WARNA } from "./ikon.js";
import { aiAda, panaskanAI } from "./ai.js";
let _posterOto = false; let _ttdVer = -1, _ttdT = 0;
import { catatPerangkat, PemakaianAkun } from "./perangkat.js";
import { pasangPakai } from "./pakai.js";
import { PantauanAplikasi, PantauPengguna, PantauKelompok, PantauMenu, PantauBiaya, PantauDaftar } from "./pantauan_aplikasi.js";
pasangPakai();
let _aiPanas = false, _hpAkun = "";
import { LOGO as LOGO2 } from "./data.js";
import { all } from "./store.js";
import * as KL from "./kuis_level.js";
import { GiMain } from "./gi_main.js"; // v11.3
import { GiFilm } from "./gi_film.js";
import { GiKarya } from "./gi_karya.js";
import { KuisRuang } from "./gi_ruang.js";
import { GiSeru } from "./seru_layar.js";
import { KuisGame } from "./kuis_game.js";
import { KuisSambung } from "./kuis_sambung.js";
import { KuisBalita } from "./kuis_balita.js";
import { KuisPraktik, KuisJalan } from "./kuis_praktik.js";
import { KuisPeta, KuisLangkah, KuisCerita, KuisPilah } from "./petualang.js";
import { KuisMateri } from "./arena_belajar.js";
import { KuisKeluarga } from "./kuis_keluarga.js";
import { PasangAplikasi } from "./pasang.js";
import * as SR from "./saran.js";
import { UnduhData } from "./excel.js";
import { CariSemua } from "./cari.js";
import { PanduanMenu, PetunjukApung } from "./petunjuk.js";
import { TutupTahun, ArsipSantri, ArsipRinci } from "./arsip.js";
import * as UL from "./ulasan.js";
import { Infaq, InfaqIsi, LembarInfaq } from "./infaq.js";
import { InfaqKabar, InfaqPakai } from "./infaq_kabar.js";
import { InfaqAdmin } from "./infaq_admin.js";
import { PendaftarAdmin } from "./psb_admin.js";
import { SidikJari, KunciAplikasi, selaraskanSidik, ingatAkun } from "./sidik.js";
import { LembarTamu, mulaiTamu } from "./tamu_id.js";
import { AkunGoogle, selaraskanGoogle } from "./google_akun.js";
import { DaftarTamu } from "./tamu_admin.js";
import { AdminGabung } from "./s_gabung_admin.js";
import { LaporanStaf } from "./laporan_staf.js";
import { LaporanMapel, guruMapelSaja, pasanganSaya } from "./laporan_mapel.js";
import { AturAdzan } from "./adzan.js";
import { AbsenGuru, AbsenGuruRekap, AbsenGuruAtur } from "./absen_guru.js";
import { terapkanTema, terapkanBahasa, terapkanUkuran, bahasa } from "./i18n.js";

const SCREENS = {
  sidikJari: SidikJari, akunGoogle: AkunGoogle, infaq: Infaq, infaqIsi: InfaqIsi, infaqKabar: InfaqKabar, infaqPakai: InfaqPakai, infaqAdmin: InfaqAdmin, pendaftarAdmin: PendaftarAdmin, aturAdzan: AturAdzan, absenGuru: AbsenGuru, absenGuruRekap: AbsenGuruRekap, absenGuruAtur: AbsenGuruAtur,
  pemakaianAkun: PemakaianAkun, pantauanAplikasi: PantauanAplikasi, pantau: PantauDaftar, pantauPengguna: PantauPengguna, pantauKelompok: PantauKelompok, pantauMenu: PantauMenu, pantauBiaya: PantauBiaya, pantauHafalan: PH.PantauHafalan, rencanaIsi: PH.RencanaIsi, piagam: Piagam,
  tahfidz: T.Tahfidz, absenHalaqah: T.AbsenHalaqah, setorList: T.SetorList, ziyadah: T.Ziyadah, murojaah: T.Murojaah, manzilList: T.ManzilList, manzil: T.Manzil,
  tasmiList: T.TasmiList, tasmi: T.Tasmi, ujianList: T.UjianList, ujian: T.Ujian, progres: T.Progres, izinGuru: T.IzinGuru,
  mutabaah: A.Mutabaah, izinCatatan: A.IzinCatatan, asramaSaya: A.AsramaSaya, khidmah: KH.Khidmah, khidmahRiwayat: KH.KhidmahRiwayat, rekapKhidmah: KH.RekapKhidmah, hafalanBulan: HB.RekapHafalanBulan, tandaTangan: TT.TandaTangan, ujianIqra: TS.UjianIqra, pesanWali: WA.PesanWali, daftarAkun: AK.DaftarAkun, profilAkun: AK.ProfilAkun, tim: AK.Tim, kontakUstadz: WA.KontakUstadz, tahsinList: TS.TahsinList, tahsin: TS.Tahsin, rekapTahsin: TS.RekapTahsin,
  mapel: M.Mapel, absenKelasPilih: M.AbsenKelasPilih, absenKelas: M.AbsenKelas, jurnalPilih: M.JurnalPilih, jurnalKelas: M.JurnalKelas, nilaiPilih: M.NilaiPilih, nilaiMapel: M.NilaiMapel, laporanMapel: LaporanMapel,
  silabus: SIL.SilabusDaftar, silabusEdit: SIL.SilabusEdit, silabusUnggah: SilabusUnggah, papanKelengkapan: SIL.PapanKelengkapan, papanRinci: SIL.PapanRinci,
  kurikulum: K.Kurikulum, jamPelajaran: K.JamPelajaran, jadwal: K.Jadwal, pengampu: K.Pengampu, kinerjaGuru: K.KinerjaGuru, rekapKehadiran: K.RekapKehadiran, rekapNilai: K.RekapNilai, rankingPrestasi: RankingPrestasi, rekapIzinGuru: K.RekapIzinGuru,
  kesantrian: KS.Kesantrian, suratIzin: KS.SuratIzin, izinView: KS.IzinView, catatKembali: KS.CatatKembali, formBap: KS.FormBap, bapView: KS.BapView, surat: KS.SuratView, histori: KS.Histori, rekapIzin: KS.RekapIzin, rekapPelanggaran: KS.RekapPelanggaran, rekapMotd: KS.RekapMotd,
  pengelolaan: W.Pengelolaan, dataAwal: W.DataAwal, targetHafalan: W.TargetHafalan, kinerjaTahfidz: W.KinerjaTahfidz, rekapHalaqah: W.RekapHalaqah, peringkat: W.Peringkat, rekapTasmi: W.RekapTasmi, bawahKkm: W.BawahKkm,
  naikKelas: NaikKelas, tutupTahun: TutupTahun, arsipSantri: ArsipSantri, arsipRinci: ArsipRinci, hariIni: HariIni, penyimpanan: PenyimpananHP, dataMaster: AD.DataMaster, adminGabung: AdminGabung, santriAdmin: AD.SantriAdmin, akunAdmin: AD.AkunAdmin, asramaAdmin: AD.AsramaAdmin, kelasAdmin: AD.KelasAdmin, impor: AI.ImporSantri, imporAwal: AI.ImporAwal, asisten: AS.Asisten, imporJadwal: AI.ImporJadwal, pengumuman: AD.Pengumuman,
  ubahSandi: SY.UbahSandi, yangBaru: YangBaru, privasi: SY.Privasi, bantuan: SY.Bantuan, tentang: SY.Tentang, sholat: SH.JadwalSholat, sholatAtur: SholatAtur, sholatNotif: SholatNotif, kabar: KB.KabarBaca, kabarSemua: KB.KabarSemua, kabarProfil: KB.KabarProfil, kabarJelajah: KB.KabarJelajah, albumBaru: SE.AlbumBaru, izinAjuan: IA.IzinAjuan, alumni: AL.DataAlumni, berandaAtur: BA.BerandaAtur, kabarAktivitas: KB.KabarAktivitas, kabarPost: KB.KabarPost, semuaMenu: HM.SemuaMenu, akunLainnya: HM.AkunLainnya, waliIzin: HM.WaliIzin, quran: QR.Quran, quranHalaman: QR.QuranHalaman, quranAyat: QR.QuranAyat, quranSimpan: QR.QuranSimpan, quranCari: QR.QuranCari, tafsir: QR.TafsirCari, tafsirAyat: QR.TafsirAyat, quranAtur: QR.QuranAtur, quranUnduh: QR.QuranUnduh, quranTajwid: QR.QuranTajwid, dzikir: DZ.Dzikir, dzikirKoleksi: DZ.DzikirKoleksi, dzikirBaca: DZ.DzikirBaca, tasbih: DZ.Tasbih,
  masuk: HM.Login, kabarTamu: PB.KabarTamuSatu, fiqih: FQ.FiqihApp, fiqihBab: FQ.FiqihBab, fiqihMasalah: FQ.FiqihMasalah, kitabDaftar: KB2.KitabDaftar, kitabFasal: KB2.KitabFasal, belajarKitab: BKT.BelajarKitab, belajarKuis: BKT.BelajarKuis, tanyaKitab: TK.TanyaKitab,
  kamusBahasa: KamusBahasa, tajwid: TJA.TajwidApp, tajwidBab: TJA.TajwidBab, tajwidMateri: TJA.TajwidMateri, tajwidUji: TJA.TajwidUji, tajwidMain: TJA.TajwidMain, tajwidPeta: TJP.TajwidPeta, bukuTopik: BP.BukuTopik, bukuLatihan: BP.BukuLatihan, bacaPdf: BP.BacaPdf, ebook: EB.EbookDaftar, ebookBaca: EB.EbookBaca,
  iqra: () => html`<${TJA.TajwidApp} tab="iqra" />`, maktabah: () => html`<${FQ.FiqihApp} tab="kitab" />`, maktabahKitab: MK.MaktabahKitab, maktabahBaca: MK.MaktabahBaca, maktabahPengarang: MK.MaktabahPengarang, koreksiKitab: MKC.KoreksiKitab, jadwalSaya: HM.JadwalSaya, story: KB.StoryLihat, storyBaru: KB.StoryBaru, storyPotong: KB.StoryPotongBaru,
  kesehatan: CS.Kesehatan, rapatEvaluasi: RPT.RapatEvaluasi, cekSehat: CK.CekSehat, cekSehatIsi: CK.CekSehatIsi, prestasi: CS.Prestasi, alpaBeruntun: CS.AlpaBeruntun, pantauan: PT.PantauanSantri, gabung: GB.Gabung, riwayatSaya: HM.RiwayatSaya, yyTahfidz: YY.YyTahfidz, yyKurikulum: YY.YyKurikulum, yyKesantrian: YY.YyKesantrian, yySdm: YY.YySdm, santri: SA.SantriDetail, raporList: SA.RaporList, raporView: SA.RaporView, kinerjaAll: SA.KinerjaAll,
  profil: PF.Profil, laporanGalat: GL.LaporanGalat, laporanIsi: LI.LaporanIsi, akunSembunyi: LI.AkunSembunyi, ringkasBulan: RB.RingkasBulan, dokumen: DK.Dokumen, artikel: AR.Artikel, artikelBaca: AR.ArtikelBaca, artikelWeb: AR.ArtikelWeb, video: VD.VideoSemua, videoTonton: VD.VideoTonton, kuisBalita: KuisBalita, kuisKeluarga: KuisKeluarga, kuisPeta: KuisPeta, kuisLangkah: KuisLangkah, kuisCerita: KuisCerita, kuisPilah: KuisPilah, kuisMateri: KuisMateri, kuisPraktik: KuisPraktik, kuisJalan: KuisJalan, kuis: KL.KuisPintu, kuisTema: KL.KuisTema, giMain: GiMain, giSeru: GiSeru, giFilm: GiFilm, giKarya: GiKarya, kuisRuang: KuisRuang, kuisRak: KL.KuisRak, kuisPermainan: KL.KuisPermainan, kuisMain: KL.KuisMain, kuisGame: KuisGame, kuisSambung: KuisSambung, pasangAplikasi: PasangAplikasi, ulasan: UL.Ulasan, ulasanAdmin: UL.UlasanAdmin, daftarTamu: DaftarTamu, kinerja: KN.Kinerja, dokumenBaca: DK.DokumenBaca, kirimRingkas: RB.KirimRingkas, keamanan: PF.Keamanan, waliProfil: PF.WaliProfil, biodataAsrama: PF.BiodataAsrama, biodataSantri: PF.WaliProfil, laporan: LP.Laporan, laporanBaca: LP.LaporanBaca, laporanBagian: LP.LaporanBagian, notifikasi: NT.Notifikasi, kotakNotif: NT.KotakNotif, pengetahuanAI: PG.PengetahuanAI, notifRinci: NotifRinci,
  cariSemua: CariSemua, saran: SR.SaranWali, saranWali: SR.SaranPimpinan, surveiIsi: SR.SurveiIsi, surveiHasil: SR.SurveiHasil, unduhData: UnduhData, panduanMenu: PanduanMenu, caraNilai: CaraNilai,
  halaqahAdmin: HQ.HalaqahAdmin, halaqahEdit: HQ.HalaqahEdit,
  rekap: RM.RekapPintu, waliRekap: RK.WaliRekap, rekapDetail: RM.RekapDetailPintu, rekapTahfidz: RM.RekapTahfidz, rekapMapel: RM.RekapMapel, rekapAsrama: RM.RekapAsrama, rekapKesantrian: RM.RekapKesantrian, kalender: RK.Kalender, logUbah: KO.LogPerubahan, riwayatModul: KO.RiwayatModul,
};
// rekap lama diarahkan ke rekap berbasis hari aktif
Object.assign(SCREENS, {
  rekapHalaqah: () => html`<${RM.RekapTahfidz} />`, kinerjaTahfidz: () => html`<${RM.RekapTahfidz} />`, kinerjaGuru: () => html`<${RM.RekapMapel} modul="kurikulum" />`,
  rekapKehadiran: () => html`<${RM.RekapMapel} modul="kurikulum" />`, rekapMotd: () => html`<${RM.RekapAsrama} />`, motdAll: () => html`<${RM.RekapAsrama} />`,
  rekapKelas: () => html`<${LaporanMapel} />`, rekapKelasPilih: () => html`<${LaporanMapel} />`,
});
// Staf: satu layar Laporan (laporan_staf.js; Guru Mapel murni: laporan_mapel.js). Wali santri tetap memakai layar laporannya sendiri.
["laporan", "laporanBaca", "laporanBagian"].forEach(k => { const C = SCREENS[k]; SCREENS[k] = p => (nav.user && nav.user.kind === "staff" ? (guruMapelSaja(me()) ? html`<${LaporanMapel} ...${p} />` : html`<${LaporanStaf} ...${p} />`) : html`<${C} ...${p} />`); });
{ const C = SCREENS.rekapMapel; SCREENS.rekapMapel = p => (p.modul === "mapel" && pasanganSaya(me()).length ? html`<${LaporanMapel} />` : html`<${C} ...${p} />`); }
// layar konten dan pantauan aplikasi: Akun Server, atau Admin selama Akun Server belum aktif
["absenGuruAtur", "berandaAtur", "daftarTamu", "ulasanAdmin", "pantauanAplikasi", "pantau", "pantauPengguna", "pantauKelompok", "pantauMenu", "pantauBiaya", "laporanGalat"].forEach(k => { const C = SCREENS[k];
  SCREENS[k] = p => (L.bolehKonten(me()) ? html`<${C} ...${p} />` : html`<${SubHeader} title="Khusus Akun Server" /><div class="wrap"><div class="card"><${Empty} t="Halaman ini diatur Akun Server." icon="lock" /></div></div>`); });
const PantauServer = () => html`<${PantauDaftar} />`;
const STAFF_TABS = { kabarTab: KB.KabarTab, home: HM.Beranda, jadwal: HM.JadwalSaya, cari: HM.CariSantri, riwayat: HM.RiwayatSaya, akun: HM.Akun,
  pantauServer: PantauServer, pantauan: PT.PantauanSantri, tim: AK.Tim, kalender: RK.Kalender, dataMaster: AD.DataMaster, daftarAkun: AK.DaftarAkun };
const WALI_TABS = { home: HM.WaliBeranda, hafalan: HM.WaliHafalan, kabarTab: KB.KabarTab, ananda: HM.WaliAnanda, izin: HM.WaliIzin, akun: HM.Akun };

function BottomNav({ wali }) {
  // 5 tab; tab tengah tampil sebagai tombol bulat menonjol (pola aplikasi dompet/santri)
  const items = wali ? [["home", "Beranda", "home"], ["hafalan", "Hafalan", "bookopen"], ["kabarTab", "Kabar", "kabar"], ["ananda", "Ananda", "heart"], ["akun", "Akun", "user"]]
    : tabStaf(L.staffAman(nav.user.id));
  aturDaftarTab(items.map(x => x[0])); // v6.34 urutan tab untuk geser kiri/kanan
  // v5.88 (keputusan pengguna): gaya WhatsApp — kapsul melayang tembus pandang, semua tab rata (tab tengah tidak menonjol),
  // tab aktif = kapsul lembut; tanpa animasi saat berpindah agar tidak berkedip & tidak bergeser. Kelas fab-tab/fab tetap (dipakai uji).
  // v5.92 sorotan tab langsung berpindah saat jari menyentuh (sebelum layar baru selesai digambar) → terasa ringan
  const sentuh = e => { const b = e.target.closest && e.target.closest("button"), n = b && b.parentNode; if (!n) return; n.querySelectorAll("button.on").forEach(x => x !== b && x.classList.remove("on")); b.classList.add("on");
    setTimeout(() => n.querySelectorAll("button").forEach(x => x.classList.toggle("on", x.getAttribute("aria-current") === "page")), 900); }; // batal ketuk → sorotan kembali
  return html`<nav class="bnav bnav-wa" aria-label="Navigasi utama" onPointerDown=${sentuh}>${items.map(([k, lab, ic], i) => i === 2
    ? html`<button class=${"fab-tab " + (nav.tab === k ? "on" : "")} aria-current=${nav.tab === k ? "page" : null} onClick=${() => nav.setTab(k)}><span class="fab"><${Icon} n=${ic} s=${24} w=${2.1} />${k === "kabarTab" && nav.tab !== k && KB.kabarAdaBaru() ? html`<i class="fab-titik" aria-label="Ada kabar baru"></i>` : null}</span><em>${lab}</em></button>`
    : html`<button class=${nav.tab === k ? "on" : ""} aria-current=${nav.tab === k ? "page" : null} onClick=${() => nav.setTab(k)}><i><${Icon} n=${ic} s=${24} w=${2.1} /></i><em>${lab}</em></button>`)}</nav>`;
}
// Navigasi samping khusus layar laptop/PC (di HP/tablet disembunyikan lewat CSS)
// v9.43: di PC menu, rekap, dan daftar selebar ±1280px; formulir isian & bacaan tetap ±920px (kelas "sempit") supaya nama dan isiannya tidak berjauhan
const LAYAR_SEMPIT = /^(ebookBaca|akun|akunLainnya|absenHalaqah|absenKelas|ziyadah|murojaah|manzil|tasmi|ujian|izinGuru|mutabaah|cekSehatIsi|rapatEvaluasi|izinCatatan|khidmah|tahsin|ujianIqra|jurnalKelas|silabusEdit|silabusUnggah|nilaiMapel|suratIzin|izinView|catatKembali|formBap|bapView|surat|piagam|raporView|tandaTangan|rencanaIsi|impor\w*|santriAdmin|akunAdmin|adminGabung|naikKelas|pengumuman|ubahSandi|yangBaru|privasi|bantuan|tentang|sholat|kabar\w*|album\w*|berandaAtur|semuaMenu|waliIzin|profil|keamanan|sidikJari|akunGoogle|infaq|infaqIsi|infaqKabar|infaqPakai|waliProfil|biodataSantri|notifikasi|kotakNotif|notifRinci|artikelBaca|artikelWeb|dokumenBaca|asisten|quran\w*|dzikir\w*|tasbih|tafsir\w*|kitab\w*|belajar\w*|saran|surveiIsi|ulasan|pasangAplikasi|penyimpanan|ringkasBulan|laporanBaca|laporanBagian|kontakUstadz|panduanMenu)$/;
// v9.43: layar tujuan sebuah menu, dibaca dengan menjalankan tombolnya sebentar tanpa benar-benar berpindah → panel kiri tahu menu mana yang sedang dibuka
const keMana = go => { let k = null; const asli = nav.go; nav.go = (s, p = {}) => { k = { s, p }; }; try { go(); } catch (e) { } finally { nav.go = asli; } return k; };
function menuAktif(menu, tetap) { // layar paling dekat di tumpukan yang punya tempat di panel kiri; bila tidak ada → tab asalnya
  const tj = menu.map(t => [t.label, keMana(t.go)]).filter(x => x[1]);
  for (const e of [...nav.stack].reverse()) {
    const c = tj.filter(([, k]) => k.s === e.screen && Object.keys(k.p).every(x => String(k.p[x]) === String((e.params || {})[x]))).sort((a, b) => Object.keys(b[1].p).length - Object.keys(a[1].p).length)[0];
    if (tetap.includes(e.screen)) return { tetap: e.screen }; if (c) return { menu: c[0] };
  }
  return { tetap: nav.tab };
}
function SideNav({ wali }) {
  const u = nav.user, nama = wali ? "Wali " + L.santriAman(u.id).nama : L.staffAman(u.id).nama;
  const peran = wali ? "Wali santri" : L.staffAman(u.id).roles.map(r => L.ROLE_LABEL[r]).join(" · ");
  const items = wali ? [["home", "Beranda", "home"], ["hafalan", "Hafalan", "bookopen"], ["kabarTab", "Kabar", "kabar"], ["ananda", "Ananda", "heart"], ["akun", "Akun", "user"]]
    : tabStaf(L.staffAman(u.id)).map(x => (x[0] === "cari" ? ["cari", "Cari", "search"] : x[0] === "kabarTab" ? ["kabarTab", "Kabar Pondok", "kabar"] : x));
  const baru = NT.kotakBelum() || all("pengumuman").filter(p => Date.now() - p.ts < 7 * 864e5).length, panel = useRef(null);
  const ada = new Set([...items.map(x => x[1]), "Jadwal Sholat", "Asisten AI", "Cari", "Kabar Pondok"]);
  // v9.43: sama dengan menu Beranda akun ini (dulu Admin hanya melihat sebagian: Kurikulum, Rapor, Laporan, dll. tidak ada di panel)
  const semuaMenu = wali ? [...HM.menuBeranda(null).semua, { icon: "award", label: "Rekap Ananda", color: "gold", go: () => nav.go("waliRekap") }] : HM.menuBeranda(me()).semua;
  const menu = semuaMenu.filter(t => { const k = keMana(t.go); return !ada.has(t.label) && !(k && items.some(x => x[0] === k.s)); }); // yang sudah jadi tab (mis. Pantauan) tidak diulang
  const kini = menuAktif(menu, [...items.map(x => x[0]), "sholat", "kotakNotif", "asisten", "cariSemua"]), di = k => (kini.tetap === k ? "on" : "");
  // menu yang sedang dibuka selalu terlihat di panel (daftarnya panjang)
  useEffect(() => { const p = panel.current, b = p && p.querySelector("button.on"); if (!b) return; const r = b.getBoundingClientRect(), h = p.clientHeight; if (r.top < 8 || r.bottom > h - 8) p.scrollTop += r.top - h / 2; }, [kini.menu || kini.tetap]);
  return html`<aside class="side" aria-label="Navigasi" ref=${panel}>
    <div class="side-brand"><span class="ht-logo applogo"><img src=${APP_LOGO} alt="" /></span><div><b>Muawanah<i>Qu</i></b><small>Kampung Qur'an Al Muawanah</small></div></div>
    <button class="side-user" onClick=${() => nav.setTab("akun")}><${FotoAv} src=${fotoUser(u)} nama=${nama} size=${44} /><span><b>${nama}</b><small>${peran}</small></span></button>
    <nav class="side-nav">${items.map(([k, lab, ic]) => html`<button class=${di(k)} onClick=${() => nav.setTab(k)}><${Icon} n=${ic} s=${21} w=${2.2} /><span>${lab}</span></button>`)}
      <hr />
      ${wali ? html`<button class=${di("cariSemua")} onClick=${() => nav.go("cariSemua")}><${Icon} n="search" s=${21} w=${2.2} /><span>Cari</span></button>` : null}
      ${!wali && L.hanyaPengurus(me()) ? null : html`<button class=${di("sholat")} onClick=${() => nav.go("sholat")}><${Icon} n="clock" s=${21} w=${2.2} /><span>Jadwal Sholat</span></button>`}
      <button class=${di("kotakNotif")} onClick=${() => nav.go("kotakNotif")}><${Icon} n="bell" s=${21} w=${2.2} /><span>Notifikasi</span>${baru ? html`<b class="side-badge">${baru}</b>` : null}</button>
      ${aiAda() && !L.akunSistem(me()) ? html`<button class=${di("asisten")} onClick=${() => nav.go("asisten")}><${Icon} n="chat" s=${21} w=${2.2} /><span>Asisten AI</span></button>` : null}</nav>
    ${/* v5.88: di PC semua menu akun tampil di panel samping */ ""}
    ${menu.length ? html`<div class="side-menu"><small class="side-judul">Semua menu</small>${menu.map(t => { const w = WARNA[t.color] || WARNA.emerald, on = kini.menu === t.label;
      return html`<button type="button" class=${on ? "on" : ""} aria-current=${on ? "page" : null} onClick=${t.go}><span class="side-ic" style=${`background:${w[2]}`}>${adaIkon(t.icon) ? html`<${Ikon} n=${t.icon} warna=${t.color} s=${20} />` : html`<${Icon} n=${t.icon} s=${17} c=${w[1]} w=${2.3} />`}</span><span class="side-lb">${t.label}</span>${t.badge ? html`<b class="side-badge">${t.badge > 99 ? "99+" : t.badge}</b>` : null}</button>`; })}</div>` : null}
    <small class="side-foot">MuawanahQu ${SY.VERSI}</small></aside>`;
}
// v5.61 tanda tanpa sinyal: hanya ikon kecil di pojok (tidak menutupi layar); ketuk = penjelasan singkat
function TandaLuring({ n }) {
  const jelas = () => toast(n ? `Tanpa sinyal. ${n} input tersimpan di HP, terkirim otomatis saat ada sinyal.` : "Tanpa sinyal. Aplikasi tetap bisa dipakai; input tersimpan di HP dan terkirim otomatis.", "info");
  return html`<button type="button" class="tanda-luring" aria-label="Tanpa sinyal" onClick=${jelas}><${Icon} n="wifioff" s=${15} w=${2.4} />${n ? html`<b>${n}</b>` : null}</button>`;
}
function useOnline() {
  const [on, setOn] = useState(typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); window.addEventListener("online", a); window.addEventListener("offline", b); return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); }; }, []);
  return on;
}

class Boundary extends Component {
  constructor() { super(); this.state = { err: null }; }
  componentDidCatch(e) { console.error(e); GL.catatGalat(e, { layar: nav.top ? nav.top.screen : "tab:" + nav.tab }); this.setState({ err: e }); }
  render() {
    if (this.state.err) return html`<div class="wrap"><div class="note red"><${Icon} n="alert" s=${18} /><span>Halaman ini mengalami kesalahan${nav.top ? " (" + nav.top.screen + ")" : ""}: ${String(this.state.err.message || this.state.err)}</span></div>
      <button class="btn primary full" onClick=${() => { this.setState({ err: null }); nav.home(); }}>Kembali ke beranda</button></div>`;
    return this.props.children;
  }
}

// v5.67 animasi masuk (keputusan pengguna): tali emas berpilin (3 helai) mengelilingi logo rapat 2 kali, menyusut ke titik
// tepat di bawah logo, lalu tulisan MuawanahQu mekar dari titik itu + gelombang emas tergores saat tulisan sampai di tempatnya.
function Splash() {
  const ref = useRef(null), kb = nav.kembali;
  useEffect(() => {
    const L = ref.current; if (!L) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { nav.endSplash(); return; }
    const T = kb ? 1500 : 2100, R = 64, PUTAR = 2, ease = t => 1 - Math.pow(1 - t, 3), halus = t => t * t * (3 - 2 * t);
    const [p1, p2, p3] = [...L.querySelectorAll(".sp3-tali path")], hs = [...L.querySelectorAll(".sp3-h")], gel = L.querySelector(".sp3-gel");
    let cx = 0, cy = 0, lebar = null, akhir = null, yT = 0, raf = 0, t0 = 0, selesai = 0;
    const ukur = () => { const r = L.getBoundingClientRect(), lg = L.querySelector(".sp3-logo").getBoundingClientRect(); cx = lg.left - r.left + lg.width / 2; cy = lg.top - r.top + lg.height / 2; yT = cy + R + 26; gel.style.top = (yT + 20) + "px"; };
    const helai = (mid, span, amp, fase) => { let d = ""; const n = 48; for (let k = 0; k <= n; k++) { const u = k / n, a = mid - span / 2 + span * u, r = R + amp * Math.sin(Math.PI * u) * Math.sin(14 * a + fase); d += (k ? "L" : "M") + (cx + Math.cos(a) * r).toFixed(1) + " " + (cy + Math.sin(a) * r).toFixed(1); } return d; };
    const langkah = now => {
      if (!t0) { t0 = now; ukur(); }
      const e = now - t0, t = Math.min(1, e / T), phi = Math.PI / 2 - (1 - ease(t)) * PUTAR * 2 * Math.PI;
      const span = Math.PI * 1.35 * halus(Math.min(1, e / 450)) * (1 - halus(Math.min(1, Math.max(0, (t - .7) / .3)))) + .02, fase = e / 90;
      p1.setAttribute("d", helai(phi, span, 5, fase)); p2.setAttribute("d", helai(phi, span, -5, fase)); p3.setAttribute("d", helai(phi, span, 2.5, fase + 1.5));
      L.style.setProperty("--sp3-tali", t < 1 ? 1 : Math.max(0, 1 - (e - T) / 180));
      const tt = halus(Math.min(1, Math.max(0, (e - T * .88) / 520)));
      if (tt > 0) { if (!lebar) { lebar = hs.map(h => h.getBoundingClientRect().width); const tot = lebar.reduce((a, b) => a + b, 0); let x = cx - tot / 2; akhir = lebar.map(w => { const p = x + w / 2; x += w; return p; }); }
        hs.forEach((h, i) => { const w = lebar[i], x = cx + (akhir[i] - cx) * tt; h.style.opacity = tt; h.style.filter = tt < 1 ? `blur(${((1 - tt) * 3).toFixed(1)}px)` : "none"; h.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(yT - 16).toFixed(1)}px) scale(${(.4 + .6 * tt).toFixed(3)})`; }); }
      if (e >= T * .88 + 380 && !gel.classList.contains("go")) gel.classList.add("go");
      if (e < T * .88 + 560) raf = requestAnimationFrame(langkah);
      // tulisan MuawanahQu dibiarkan tampil sebentar (0,8 dtk) agar terbaca, lalu memudar ke aplikasi
      else selesai = setTimeout(() => { L.classList.add("keluar"); selesai = setTimeout(() => nav.endSplash(), 350); }, 800);
    };
    raf = requestAnimationFrame(langkah);
    return () => { cancelAnimationFrame(raf); clearTimeout(selesai); };
  }, []);
  return html`<div class="splash sp3" ref=${ref} role="status" aria-label="MuawanahQu">
    <span class="sp3-logo applogo"><img src=${APP_LOGO} alt="" /></span>
    <svg class="sp3-tali" aria-hidden="true"><path stroke="#F2C55E" stroke-width="3.2" /><path stroke="#FFE7A6" stroke-width="2" /><path stroke="#fff" stroke-width="1" opacity=".7" /></svg>
    ${[..."MuawanahQu"].map((c, i) => html`<span class=${"sp3-h" + (i >= 8 ? " q" : "")} aria-hidden="true">${c}</span>`)}
    <svg class="sp3-gel" viewBox="0 0 200 24" aria-hidden="true"><path d="M8 15 C52 2 92 25 136 11 S186 6 194 9" /><path d="M28 20 C66 12 104 25 144 17" /></svg></div>`;
}
try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { window.__nav = nav; window.__mqS = S; window.__layar = Object.keys(SCREENS); } } catch (e) { } // hanya uji lokal
try { if (self.__MQ_EMU) { window.__nav = nav; window.__mqS = S; window.__mqL = L; window.__mqPotong = lengkapiFotoPoster; window.__mqKB = KB; window.__mqPB = PB; } } catch (e) { } // hanya uji emulator
function App() {
  useApp(); const online = useOnline();
  // v6.16 akun staf menyusun salinan Kabar untuk tamu (mk_publik) — hanya yang berubah, paling sering 1 menit sekali
  useEffect(() => { if (!(S.ready && S.cloud && S.sesi && S.sesi.jenis === "staff")) return; const tm = setTimeout(() => PB.selaraskanPublik(), 8000); return () => clearTimeout(tm); }, [S.ver]); if (nav.user && nav.user.kind === "wali" && S.sesi) dengarWali(nav.user.id); // v5.91 wali: unduh catatan ananda saja
  // Daftarkan kode akses wali ke server (dipakai aturan database untuk sesi wali); hanya dari akun staf, saat data santri berubah
  useEffect(() => { if (!(S.ready && S.cloud && S.sesi && S.sesi.jenis === "staff")) return; const tm = setTimeout(() => {
    const peta = L.petaKodeWali(), sig = JSON.stringify(peta); if (sig === App._kw) return; App._kw = sig;
    selaraskanKodeWali(peta).catch(e => { App._kw = ""; console.warn("Kode wali belum terdaftar", e); });
    // v5.93: kode akses baru (3 angka acak) untuk santri yang belum punya; ditulis per kolom agar data lain tidak tertimpa
    const perlu = L.kodeBaruPerlu(), sigK = JSON.stringify(perlu); if (Object.keys(perlu).length && sigK !== App._kb) { App._kb = sigK;
      Promise.all(Object.entries(perlu).map(([id, k]) => pasangKodeSantri(id, k))).catch(e => { App._kb = ""; console.warn("Kode baru belum terpasang", e); }); }
    // v5.93: data ringkas santri untuk akun wali (tanpa tanggal lahir lengkap, alamat, No. HP)
    // (tanda tangan isi terakhir disimpan di HP agar tidak membaca ulang ringkasan setiap kali aplikasi dibuka)
    const rk = L.petaRingkas(), sigR = L.hashTeks(JSON.stringify(rk)); let sigLama = App._rk; try { sigLama = sigLama || localStorage.getItem("mq:rk-sig"); } catch (e) { }
    if (sigR !== sigLama) { App._rk = sigR; selaraskanRingkas(rk).then(() => { try { localStorage.setItem("mq:rk-sig", sigR); } catch (e) { } }).catch(e => { App._rk = ""; console.warn("Data ringkas santri belum terkirim", e && (e.code || e.message)); }); }
    // v5.93 (Admin): salin status akun dihapus/nonaktif ke profil staf (mk_akun kini hanya dibaca Admin & pemiliknya)
    const me0 = nav.user && L.staffById(nav.user.id); if (me0 && L.akunTinggi(me0)) L.STAFF.forEach(g => { if (g.id === "admin" || !g.username || (L.akunTinggi(g) && L.serverAktif() && !me0.roles.includes("server"))) return; const o = L.akunOv(g.username) || {};
      if (!!o.hapus !== !!g.hapus || !!o.nonaktif !== !!g.nonaktif) tandaiStatusStaf(g.id, { hapus: !!o.hapus, nonaktif: !!o.nonaktif }).catch(e => console.warn("Status akun belum tersalin", e)); });
  }, 2500); return () => clearTimeout(tm); }, [S.ver]);
  useEffect(() => { if (S.ready && nav.user && nav.user.kind === "staff") aktifkanServer(L.staffById(nav.user.id)); }, [S.ver]);
  // v9.30 sesi staf lama tanpa id akun dilengkapi (aturan riwayat perubahan mewajibkannya)
  useEffect(() => { if (S.cloud && S.ready && S.sesi && S.sesi.jenis === "staff" && !S.sesi.sid && nav.user && nav.user.kind === "staff" && !App._sid) { App._sid = 1; perbaruiSesi({ sid: nav.user.id }).catch(() => { }); } }, [S.ver]);
  // v5.93 wali yang masih memakai kode lama: sesi dipindah otomatis ke kode baru (3 angka acak) agar tetap masuk setelah kode lama berakhir
  useEffect(() => { if (!(S.cloud && S.sesi && S.sesi.jenis === "wali" && nav.user && nav.user.kind === "wali")) return; const s = L.santriById(nav.user.id);
    if (!s || !L.kodeFormatBaru(s.kode) || S.sesi.kode === s.kode || S.sesi.kode === L.kodeNis(s) || (App._sk === s.kode && Date.now() - (App._skT || 0) < 60000)) return; App._sk = s.kode; App._skT = Date.now();
    perbaruiSesi({ kode: s.kode }).catch(() => { }); }, [S.ver]);
  // Jam pondok: selaraskan dengan server, lalu segarkan seluruh tampilan saat tanggal atau jam (WIB) berganti
  useEffect(() => { let kunci = ""; const cek = () => { const k = L.today() + "-" + L.wib().j + "-" + KB.slotPengingat(); if (kunci && k !== kunci) segarkanTampilan(); kunci = k; };
    cek(); selaraskanJam().then(cek); const t = setInterval(cek, 15000);
    const lihat = () => { if (document.visibilityState === "visible") { cek(); selaraskanJam().then(cek); } }; document.addEventListener("visibilitychange", lihat);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", lihat); }; }, []);
  useEffect(() => { let buka = null; initStore(); try { const u = JSON.parse(localStorage.getItem("mk_user") || sessionStorage.getItem("mk_user") || "null"); buka = u; if (u) nav.setUser(u, { splash: true, kembali: true }); } catch (e) { }
    App.siap = true; // v8.76 (keputusan pengguna): belum masuk akun = SELALU Beranda tamu dulu; layar masuk hanya lewat tombol Masuk atau alamat #masuk
    if (!buka) { const m = location.hash === "#masuk"; if (m) history.replaceState(null, "", location.pathname + location.search); if (m) segarkanTampilan(); else nav.setUser(PB.TAMU, { splash: true, kembali: true }); }
    NT.pasangTautanTamu(PB.bukaTautanTamu); NT.aplikasiSiap(); }, []);
  const u = nav.user;
  // Database terkunci per sesi: pengguna lama tanpa sesi / sesi yang tidak lagi sah diminta masuk ulang
  // v6.16 tamu (tanpa akun): hanya fitur umum, tidak membaca database pondok
  if (u && u.kind === "tamu") {
    if (S.cloud) mulaiTamu();
    const top = nav.top, bolehTop = top && PB.LAYAR_TAMU.has(top.screen), Screen = bolehTop ? SCREENS[top.screen] : PB.TAMU_TABS[PB.TAMU_TABS[nav.tab] ? nav.tab : "home"];
    const key = bolehTop ? top.screen + JSON.stringify(top.params) + nav.depth : "tab-" + nav.tab;
    if (bolehTop && top.screen === "masuk") return html`<div class="app nonav tamu"><${HM.Login} /><${ToastHost} /></div>`;
    return html`<div class=${"app tamu" + (bolehTop ? " sub" : "")}>${layarLebar() ? html`<${PB.SisiTamu} />` : null}${nav.splash ? html`<${Splash} />` : null}<div class=${"scr dir-" + nav.dir} key=${key}><${Boundary}>${Screen ? html`<${Screen} ...${bolehTop ? top.params : {}} />` : null}</${Boundary}></div>
      ${bolehTop && perluKembaliBawah(top.screen) ? html`<${KembaliBawah} key=${"k" + key} />` : null}${!online ? html`<${TandaLuring} n=${0} />` : null}<${PilPembaruan} />${bolehTop ? null : html`<${PB.TamuNav} />`}<${VD.PemutarGlobal} tab=${!bolehTop} /><${SH.PengingatSholat} /><${LembarTamu} /><${LembarInfaq} /><${ToastHost} /></div>`;
  }
  const sesiBeda = u && S.sesi && ((u.kind === "staff") !== (S.sesi.jenis === "staff") || (S.sesi.sid && u.kind === "staff" && S.sesi.sid !== u.id));
  if (u && (S.perluMasuk || S.sesiHabis || sesiBeda)) {
    const habis = S.sesiHabis; nav.setUser(null); L.keluarAkun();
    toast(habis ? "Sesi berakhir (kata sandi diubah atau akun dinonaktifkan). Silakan masuk lagi." : "Demi keamanan data pondok, silakan masuk sekali lagi.");
    return null;
  }
  if (!u && !App.siap) return html`<div class="app nonav"><div class="mq-muat"></div></div>`;
  if (!u) return html`<div class="app nonav"><${HM.Login} /><${ToastHost} /></div>`;
  // wali (database): biodata ananda baru terbaca sesaat setelah masuk — tunggu dulu, jangan langsung dianggap akun hilang
  const tungguAnanda = u.kind === "wali" && S.cloud && (S.tungguSetoran || (!L.santriById(u.id) && S.santriKuSiap !== u.id));
  const hilang = (u.kind === "staff" && (!L.staffById(u.id) || L.akunDihapus(L.staffAman(u.id)))) || (u.kind === "wali" && !L.santriById(u.id) && !tungguAnanda);
  if (hilang && S.ready) { nav.setUser(null); L.keluarAkun(); return null; }
  // v5.65: hanya animasi sambutan asli (Splash) — tetap komponen yang sama saat data selesai dimuat (tidak diputar dua kali)
  const sp = nav.splash ? html`<${Splash} />` : null;
  if (hilang || tungguAnanda) return html`<div class="app nonav">${sp}<div class="mq-muat"></div><${KunciAplikasi} /></div>`;
  const wali = u.kind === "wali", top = nav.top;
  if (S.ready && nav.user && nav.user.kind === "staff" && _ttdVer !== S.ver) { _ttdVer = S.ver; clearTimeout(_ttdT); _ttdT = setTimeout(() => { try { L.panaskanTtd(); TT.migrasiTtd(); siapkanStempel(segarkanTampilan); } catch (e) { } }, 1500); } // v6.25: tanda tangan selalu hitam
  if (!_posterOto && S.ready && S.cloud && nav.user && nav.user.kind === "staff") { _posterOto = true; setTimeout(() => { try { lengkapiFotoPoster(L.staffById(nav.user.id)); } catch (e) { } }, 20000); } // v6.47: foto poster tanpa latar dilengkapi otomatis
  if (S.ready && nav.user && nav.user.kind !== "tamu" && _hpAkun !== nav.user.id) { _hpAkun = nav.user.id; try { ingatAkun(); } catch (e) { } setTimeout(() => { try { catatPerangkat(); susulkanCoret(); selaraskanSidik(); selaraskanGoogle(); } catch (e) { } }, 6000); } // v9.21: coretan kitab yang belum terkirim menyusul
  if (!_aiPanas && S.ready && S.cloud) { _aiPanas = true; setTimeout(() => { try { if (aiAda()) panaskanAI(); } catch (e) { } }, 5000); } // v6.4: SDK AI disiapkan saat HP luang
  const tabOk = wali || tabStaf(L.staffAman(u.id)).some(x => x[0] === nav.tab);
  const Screen = top ? SCREENS[top.screen] : (wali ? WALI_TABS : STAFF_TABS)[tabOk ? nav.tab : "home"];
  const key = top ? top.screen + JSON.stringify(top.params) + nav.depth : "tab-" + nav.tab;
  return html`<div class=${"app" + (top ? " sub" : "")}>${sp}${layarLebar() ? html`<${SideNav} wali=${wali} />` : null}<div class=${"scr dir-" + nav.dir + (LAYAR_SEMPIT.test(top ? top.screen : nav.tab) ? " sempit" : "")} data-l=${top ? top.screen : nav.tab} key=${key}><${Boundary}>${Screen ? html`<${Screen} ...${top ? top.params : {}} />` : null}</${Boundary}></div>
    ${S.terputus && !online ? html`<${TandaLuring} n=${S.antrean} />` : S.terputus ? html`<div class="sync-bar" role="alert"><span><b>Belum tersambung ke database pondok.</b> ${S.antrean ? `${S.antrean} input tersimpan sementara di HP, dikirim otomatis saat tersambung.` : "Data yang tampil mungkin belum terbaru."}</span><button type="button" onClick=${() => sambungUlang()} disabled=${S.menyambung}>${S.menyambung ? "Menyambung…" : "Coba lagi"}</button></div>`
      : !online ? html`<${TandaLuring} n=${S.antrean} />`
      : !S.ready ? html`<div class="loadpill kecil tunda" role="status">Menyambungkan data…</div>`
      : S.antrean ? html`<div class="loadpill kecil" role="status">Mengirim ${S.antrean} input…</div>` : null}<${PilPembaruan} />${top ? (perluKembaliBawah(top.screen) ? html`<${KembaliBawah} key=${"k" + key} />` : null) : html`<${BottomNav} wali=${wali} />`}<${VD.PemutarGlobal} tab=${!top} /><${SH.PengingatSholat} /><${KB.ProfilKabarHost} /><${Panduan} /><${PetunjukApung} /><${LembarBaru} /><${LembarInfaq} /><${RincianHost} /><${ToastHost} /><${KunciAplikasi} /></div>`;
}
// iOS (mode aplikasi/PWA): setelah keyboard ditutup, tinggi layar kadang tidak kembali sehingga navigasi bawah
// (position:fixed) ikut terangkat ke tengah layar. Paksa browser menghitung ulang tata letak setelah keyboard tertutup.
try {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) {
    let tm = 0;
    const isian = () => { const e = document.activeElement; return !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable); };
    const rapikan = () => { clearTimeout(tm); tm = setTimeout(() => { if (isian()) return; const y = window.scrollY; window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y);
      document.documentElement.style.height = "100.1%"; requestAnimationFrame(() => { document.documentElement.style.height = ""; });
      const bn = document.querySelector(".bnav"); if (bn) { bn.style.display = "none"; void bn.offsetHeight; bn.style.display = ""; } }, 250); };
    document.addEventListener("focusout", rapikan, true);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", rapikan);
    window.addEventListener("orientationchange", rapikan); window.addEventListener("pageshow", rapikan);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) rapikan(); });
    document.addEventListener("click", e => { if (e.target && e.target.closest && e.target.closest(".bnav")) rapikan(); }, true);
    window.addEventListener("mq-rapikan", () => { rapikan(); setTimeout(rapikan, 700); });
    // pengaman: bila tab bawah terlihat tidak menempel di dasar layar (tanpa papan ketik), rapikan lagi
    let tc = 0; window.addEventListener("scroll", () => { if (tc || isian()) return; tc = setTimeout(() => { tc = 0; const bn = document.querySelector(".bnav"); if (!bn || isian()) return;
      const vv = window.visualViewport, H = vv ? vv.height + vv.offsetTop : window.innerHeight; const jarak = parseFloat(getComputedStyle(bn).bottom) || 0; if (H - bn.getBoundingClientRect().bottom > jarak + 8) rapikan(); /* v5.89: tab bawah gaya WA memang melayang ≥10px */ }, 400); }, { passive: true });
  }
} catch (e) { }
try { pasangNavKecil(); } catch (e) { }
// Rasa aplikasi asli: tanpa zoom cubit/ketuk-ganda, efek sentuh (ripple), service worker di hosting sendiri
try {
  // cubit-perbesar dikunci di zoom.js (ketuk 3 kali untuk mode perbesar); ketuk-ganda tidak memperbesar (touch-action: manipulation)
  document.addEventListener("pointerdown", e => {
    const el = e.target.closest && e.target.closest(".btn,button.row,.menu-row,.sched,.demo-acc,.rk,.pchip");
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, sp = document.createElement("span");
    sp.className = "rpl"; sp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.classList.add("rpl-host"); el.appendChild(sp); setTimeout(() => sp.remove(), 600);
  }, { passive: true });
  NT.pasangBukaNotif(SCREENS); setTimeout(() => { NT.otomatisPush(); NT.mulaiKotak(); }, 4000); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { NT.otomatisPush(); NT.mulaiKotak(); } });
  if ("serviceWorker" in navigator && location.protocol === "https:" && window.top === window && !/claude|anthropic/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
  pasangPembaruan(); // v5.89: cek versi baru berkala → perbarui sendiri saat aman + pemberitahuan
  if ((navigator.deviceMemory || 8) <= 3) document.documentElement.classList.add("hp-ringan"); // v24.7 HP ber-RAM kecil: tanpa efek kabur
  pasangBekal(); // v5.60, v24.7: semua bacaan disimpan sendiri di belakang layar supaya bisa dibuka tanpa sinyal (bekal.js)
} catch (e) { }
terapkanTema(); terapkanUkuran(); terapkanBahasa(); try { pasangTarik(); } catch (e) { } try { pasangGeserIsi(); } catch (e) { } try { pasangZoom(); } catch (e) { } try { pasangHitung(); } catch (e) { }
// v5.88: pindah otomatis tampilan HP ⇄ PC saat ukuran jendela/perangkat berubah (menu Beranda & panel samping ikut)
try { const mq = matchMedia(LEBAR_MQ), ubah = () => segarkanTampilan(); mq.addEventListener ? mq.addEventListener("change", ubah) : mq.addListener(ubah); } catch (e) { }
render(html`<${App} />`, document.getElementById("root"));
// latar hijau bawaan index.html dilepas setelah tampilan aplikasi pertama tergambar
requestAnimationFrame(() => { const m = document.getElementById("mq-muat"); if (m) m.remove(); });
