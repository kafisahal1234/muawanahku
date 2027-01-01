import { useMasukSidik, AjakSidik, TombolSidik, LembarSidik, tandaiTerbuka, statusSidik, akunAkhir, lupakanAkhir, samarkanAkun, CARA, IKON as IKON_SIDIK } from "./sidik.js";
import * as RK from "./s_rekap.js";
import { pimpinanHarian } from "./hari_ini.js";
import * as RB from "./ringkas_bulan.js";
import { tugasPengganti, bolehAturPengganti } from "./pengganti.js";
import { santriAlpa, lingkupAlpa, PrestasiWali } from "./catatan_santri.js";
import { CekSehatWali } from "./cek_sehat.js"; // v19.8
import { ringkasSehat, bolehLihatSehat, labelBulan } from "./sehat_data.js";
import { aksesBap, bapRentang } from "./rekap_pimpinan.js";
import { TIM_IT } from "./libur.js";
import { useRef, useState, useEffect } from "preact/hooks";
import { FolderMenu, folderDibukaLagi } from "./menu_folder.js"; // v24.7
import { html, nav, useApp, Icon, Kerangka, Tile, Card, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, SearchBox, Logo, Confirm, PassInput, SubHeader, TILE, Tunda } from "./ui.js";
import { SantriMasuk, santriSiap, useKeyboardMasuk } from "./santri_masuk.js";
import { fbSiap, fbLupa, pesanAuth } from "./cloud.js";
import { S, all, get, put, resetAll, toast, ONLINE } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { bukaRincian } from "./rincian_nilai.js";
import * as KH from "./s_khidmah.js";
import { tugasKinerja } from "./kinerja.js";
import * as TSH from "./s_tahsin.js";
import * as WA from "./s_wa.js";
import * as WL from "./s_wali.js";
import { kumpulRiwayat, entriRiwayat, KoreksiSheet } from "./s_koreksi.js";
import { menuTamu } from "./publik.js";
import { me, FotoAv, FotoLihat, fotoUser, fotoSantri, layarLebar } from "./common.js";
import { Baris } from "./s_akun.js";
import { HafalanCard, RiwayatSetoran, KehadiranCard, CatatanCard } from "./s_santri.js";
import { slotStatus } from "./s_kurikulum.js";
import { VERSI } from "./s_system.js";
import { BarisPembaruan } from "./pembaruan.js"; // v27.5
import { tabStaf } from "./tab_peran.js";
import { KartuAI, ringkasWali } from "./s_ai.js";
import { KartuAsisten } from "./s_asisten.js";
import { Ikon, WARNA, adaIkon } from "./ikon.js";
import { SURAH } from "./quran_meta.js";

import { LOGO } from "./data.js";
import { APP_LOGO } from "./logo_app.js";
import { temaSaatIni, setTema, BAHASA, bahasa, setBahasa, UKURAN, ukuranSaatIni, setUkuran } from "./i18n.js";
import { aiAda } from "./ai.js";
import * as TD from "./tandai.js";
import { LencanaAnanda } from "./lencana.js";
import { SimakRumah } from "./simak.js";
import { PRIVASI_HTML } from "./privasi_isi.js";
import { HERO_GEDUNG } from "./hero_aset.js";
import { TahsinCard, JalurIqra } from "./s_tahsin.js";
import { KartuLaporan } from "./s_laporan.js";
import { SholatHeader, KartuSholat } from "./s_sholat.js";
import * as SH from "./s_sholat.js";
import { KabarPondok, StoryBar } from "./kabar.js";
import { AjakNotif, kotakBelum, mulaiKotak } from "./notif.js";
import { KartuPasang, perluPasang } from "./pasang.js";
import { dariToko } from "./dalam_android.js";
import { infaqTampil, KartuInfaq } from "./infaq.js";
import { akunSembunyi } from "./lapor_isi.js";
import { KajianBeranda } from "./video.js";
import { KartuHariIni } from "./hariini.js";
import { DaftarTugas, BilahTugas, LembarAbsen, KotakTempel, adaBilah, keMenit } from "./beranda_hp.js";
import { KartuKuis } from "./kuis.js";
import { CariHasil } from "./cari.js";
import { KartuTema } from "./tema_pekan.js";
import { KartuSurvei, bolehSaran, jumlahSaranBaru } from "./saran.js";
import { bolehUnduhData } from "./excel.js";
import { bolehLaporan, belumDibaca } from "./laporan.js";
const PrivasiIsi = () => html`<div class="prose" dangerouslySetInnerHTML=${{ __html: PRIVASI_HTML }}></div>`;

// ---------------- lupa kata sandi (lewat email pemulihan) ----------------
const samarkan = e => e.replace(/^(.{2})[^@]*(@.*)$/, (m, a, b) => a + "•••" + b);
function LupaSandi({ awal, onClose }) {
  const [v, setV] = useState(awal || ""); const [busy, setBusy] = useState(false); const [hasil, setHasil] = useState(null); const [err, setErr] = useState("");
  const kirim = async () => {
    setErr(""); const x = v.trim().toLowerCase(); if (!x) return setErr("Isi username atau email.");
    if (ONLINE()) return setErr("Demi keamanan, kata sandi direset oleh Admin pondok. Hubungi Admin, lalu ganti sendiri di Akun → Keamanan.");
    const st = L.STAFF.find(s => s.username === x) || L.staffDariEmail(x), ov = st ? L.akunOv(st.username) || {} : {};
    if (!st || ov.hapus) return setErr("Akun tidak ditemukan. Periksa username atau email.");
    if (!ov.email) return setErr("Akun ini belum memasang email pemulihan. Minta Admin pondok melakukan reset sandi, lalu pasang email di Akun → Keamanan.");
    if (!fbSiap()) return setErr("Butuh koneksi internet. Coba lagi saat online.");
    setBusy(true); try { await fbLupa(ov.email); setHasil(samarkan(ov.email)); } catch (e) { setErr(pesanAuth(e)); } setBusy(false);
  };
  return html`<${Sheet} open=${true} title="Lupa kata sandi" onClose=${onClose}>${hasil ? html`<div class="lupa-ok"><span class="lupa-ic"><${Icon} n="check" s=${28} w=${2.6} /></span>
      <b>Tautan terkirim ke ${hasil}</b><p>Buka email tersebut (cek juga folder Spam), ketuk tautannya, lalu buat kata sandi baru. Setelah itu masuk di aplikasi dengan kata sandi baru.</p>
      <${Btn} onClick=${onClose}>Mengerti</${Btn}></div>`
    : html`<p class="small" style="margin-top:0">Masukkan username atau email pemulihan. Kami kirim tautan untuk membuat kata sandi baru ke email yang terpasang di akun.</p>
      <${Field} label="Username atau email"><input class="in" autocapitalize="none" value=${v} placeholder="username" onInput=${e => setV(e.target.value)} /></${Field}>
      ${err ? html`<div class="note red"><${Icon} n="alert" s=${18} />${err}</div>` : null}
      <${Btn} disabled=${busy} onClick=${kirim}>${busy ? "Mengirim…" : "Kirim tautan atur ulang"}</${Btn}>
      <p class="small mt8">Wali santri: tanyakan username dan kata sandinya ke wali asrama.</p>`}</${Sheet}>`;
}

// ---------------- login ----------------
// v6.7 (keputusan pengguna): SATU portal masuk. Kolom pertama = username (ustadz/staf) atau NIS (wali santri, angka saja).
// Wali/santri: kata sandi = nama panggilan + tanggal lahir (DDMMYY). Kode akses lama tanpa kata sandi tetap diterima.
// Permintaan pengguna 26 Des 2026: kotak isian langsung tampil bersama santri yang memegangnya, tanpa tombol Masuk pembuka (menggantikan v9.52).
// PC: kotaknya di samping gambar. Layar terkunci (tidak bisa digeser).
const LOCK = { fails: 0, until: 0 };
const SAPA = ["Assalamu'alaikum", "Ahlan wa sahlan", "Selamat datang"];
const jenisMasuk = (u, p) => { const x = u.trim(); if (!x) return ""; if (/^\d+$/.test(x)) return "nis"; if (!p && /[a-z]\d{6}/i.test(x)) return "kode"; return "staf"; };
export function Login() {
  useApp();
  const [akhir, setAkhir] = useState(akunAkhir); // akun terakhir di perangkat ini: username sudah terisi
  const [u, setU] = useState(akhir ? akhir.u : ""); const [p, setP] = useState(""); const [err, setErr] = useState(""); const [demo, setDemo] = useState(false); const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false); const [lupa, setLupa] = useState(false); const [priv, setPriv] = useState(false); const [goyang, setGoyang] = useState(0);
  const [fokus, setFokus] = useState(""), [lihat, setLihat] = useState(false), [berhasil, setBerhasil] = useState(false); // gerak santri di atas kotak masuk
  const akar = useRef(null); useKeyboardMasuk(akar);
  useEffect(() => { document.documentElement.classList.add("lg3-kunci"); return () => document.documentElement.classList.remove("lg3-kunci"); }, []);
  const pc = layarLebar(), jenis = jenisMasuk(u, p), dariTamu = !!nav.user && nav.user.kind === "tamu"; // v8.72 dibuka dari halaman umum
  const kunciCek = () => { if (LOCK.until > Date.now()) { setErr(`Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((LOCK.until - Date.now()) / 1000)} detik.`); return true; } return false; };
  const gagal = e => { setGoyang(g => g + 1); LOCK.fails++; if (LOCK.fails >= 5) { LOCK.fails = 0; LOCK.until = Date.now() + 60000; setErr("5 kali salah. Demi keamanan, coba lagi 60 detik lagi."); } else setErr(e); };
  const selesai = async r => { LOCK.fails = 0; setErr(""); if (santriSiap()) { setBerhasil(true); await new Promise(k => setTimeout(k, 750)); } tandaiTerbuka(); nav.setUser(r, { splash: true }); };
  const sd = useMasukSidik({ selesai, setErr }), [carasd, setCarasd] = useState(false); // v9.45 Face ID / sidik jari
  const jadiTamu = () => (dariTamu ? nav.back() : nav.setUser({ kind: "tamu", id: "tamu" }));
  const gantiAkun = () => { lupakanAkhir(); setAkhir(null); setU(""); setP(""); setErr(""); };
  const masukWali = async kk => { if (kunciCek()) return; setBusy(true); const r = await L.loginWali(kk); setBusy(false); if (r.err) return gagal(r.err); selesai(r); };
  const masuk = async () => {
    const j = jenisMasuk(u, p);
    if (j === "kode") return masukWali(u);
    if (!u.trim() || !p) { gagal("Isi username dan kata sandi."); return; }
    if (kunciCek()) return;
    setBusy(true); const r = j === "nis" ? await L.loginNis(u, p) : await L.login(u, p); setBusy(false);
    if (r.err) return gagal(r.err); selesai(r);
  };
  const walis = L.santriList().filter(s => s.nama.toLowerCase().includes(q.toLowerCase()) || String(s.wali || L.kodeAkses(s) || "").includes(q.toLowerCase())).slice(0, 40);
  const muka = sd.bisa ? html`<${TombolSidik} sd=${sd} onBelum=${() => setCarasd(true)} />` : null, salah = err ? html`<div class="note red" role="alert"><${Icon} n="alert" s=${18} />${err}</div>` : null;
  const isian = html`<form class=${"l3-form" + (goyang ? (goyang % 2 ? " goyang1" : " goyang2") : "")} onSubmit=${e => { e.preventDefault(); if (!busy && !berhasil) masuk(); }}
      onFocusIn=${e => setFokus(e.target.closest(".sandi") ? "sandi" : e.target.matches("input") ? "nama" : "")} onFocusOut=${() => setFokus("")}>
      ${akhir ? html`<div class="l3-akun"><span class="av" aria-hidden="true">${!akhir.nama ? html`<${Icon} n="user" s=${21} />` : L.initials(akhir.nama.replace(/^(Wali|Ust\.|Ustz\.|Ustadz|Ustadzah)\s+/i, ""))}</span><span class="l3-akun-n" data-asli><b>${akhir.nama || "Wali santri"}</b><small>${samarkanAkun(akhir.u)}</small></span><button type="button" class="link" onClick=${gantiAkun}>Ganti akun</button><input class="sr-only" type="text" autocomplete="username" value=${akhir.u} readonly tabindex="-1" aria-hidden="true" /></div>` : html`<label class="l3-isi"><${Icon} n="user" s=${19} /><input class="in" aria-label="Username" autocomplete="username" autocapitalize="none" spellcheck="false" value=${u} placeholder="Username" onInput=${e => { setU(e.target.value); setErr(""); }} /></label>`}
      <div class="l3-isi sandi"><${Icon} n="lock" s=${19} /><${PassInput} value=${p} placeholder=${jenis === "kode" ? "Tidak perlu diisi" : "Kata sandi"} onInput=${e => { setP(e.target.value); setErr(""); }} onLihat=${setLihat} /></div>
      ${salah}
      <div class="l3-aksi"><button type="submit" class="l3-masuk" disabled=${busy}>${busy ? "Memeriksa…" : "Masuk"}${busy ? html`<i class="l3-putar"></i>` : null}</button>${muka}</div>
      <div class="l3-bawah"><button type="button" class="link" onClick=${() => setLupa(true)}>Lupa kata sandi?</button><button type="button" class="link l3-luar" onClick=${jadiTamu}>Lanjut tanpa akun</button>
        ${!ONLINE() ? html`<button type="button" class="link" onClick=${() => setDemo(true)}>Lihat semua akun demo</button>` : null}</div></form>`;
  const santri = html`<${SantriMasuk} gerak=${berhasil ? "senang" : err ? "sedih" : fokus === "nama" ? "baca" : lihat && p ? "intip" : fokus === "sandi" ? "tutup" : "diam"} huruf=${u.length} />`;
  return html`<div ref=${akar} class=${"login lg3" + (pc ? " pc" : "")}>
    <div class="l3-hero"><div class="l3-gb" aria-hidden="true"><img class="l3-gedung" src="tamu/gedung-tinggi.webp?v=1" style=${`background-image:url(${HERO_GEDUNG})`} alt="" />
        <svg class="l3-sapuan" viewBox="0 0 400 100" preserveAspectRatio="none"><path class="e" d="M0 88C95 96 190 72 400 0V100H0z" /><path class="i" d="M0 92C98 101 200 78 400 9V101H0z" /></svg></div>
      <div class="l3-merek"><${Logo} s=${60} /><h1 class="sr-only">MuawanahQu</h1>
        <p class="l3-sapa" aria-hidden="true">${SAPA.map((t, i) => html`<span key=${i} style=${`--i:${i}`}>${t}</span>`)}</p><p class="l3-nama">Kampung Qur'an Al Muawanah</p></div></div>
    <div class=${"l3-panel" + (muka ? " dgmuka" : "")}><div class="l3-kotak">${santri}${isian}</div>
      <p class="l3-kaki">MuawanahQu ${VERSI} · ${TIM_IT.label}${S.mode !== "db" ? " · mode uji" : ""} · <button type="button" class="link" onClick=${() => setPriv(true)}>Kebijakan Privasi</button>${S.cloudErr ? html`<br /><small style="color:#B3261E">Database: ${S.cloudErr}</small>` : null}</p></div>
    ${carasd ? html`<${LembarSidik} sd=${sd} onClose=${() => setCarasd(false)} />` : null}
    ${lupa ? html`<${LupaSandi} awal=${jenis === "staf" && !akhir ? u : ""} onClose=${() => setLupa(false)} />` : null}
    <${Sheet} open=${priv} title="Kebijakan Privasi" onClose=${() => setPriv(false)}><${PrivasiIsi} /></${Sheet}>
    <${Sheet} open=${demo} title="Akun demo" onClose=${() => setDemo(false)}>
      <p class="small" style="margin-top:0">Mode uji di perangkat ini. Ketuk wali untuk langsung masuk; guru masuk dengan username dan kata sandinya.</p>
      <${Section} t=${`Wali santri (${L.santriList().length} akun)`} /><${SearchBox} value=${q} onInput=${setQ} ph="Cari nama santri" />
      ${walis.map(s => html`<button class="demo-acc" onClick=${() => { setDemo(false); masukWali(L.kodeAkses(s)); }}><span class="av gold">${L.initials(s.nama)}</span>
        <span style="flex:1;min-width:0"><b style="font-size:14px">Wali ${s.nama}</b><div class="small">Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama}</div><div style="margin-top:4px"><code>${L.kodeAkses(s)}</code>${L.lahirSantri(s).contoh ? html` <span class="small">· tgl lahir contoh</span>` : null}</div></span></button>`)}
    </${Sheet}></div>`;
}

// ---------------- beranda guru ----------------
const MAPEL_COLOR = { fiqih: "green", it: "blue", bing: "orange", karakter: "purple" };
const yayasanSaja = st => st.roles.includes("yayasan") && st.roles.every(r => r === "yayasan");
export function tilesFor(st) {
  const r = st.roles, t = [], add = (icon, label, color, go, badge) => { if (!t.find(x => x.label === label)) t.push({ icon, label, color, go, badge }); };
  const a = L.asramaOf(st.id), hq = L.halaqahOf(st.id);
  if (L.bolehKonten(st)) { // Akun Server: konten dan pantauan aplikasi. Admin menemukannya di Data Master selama Akun Server belum aktif
    if (r.includes("server")) {
      add("image", "Poster & Slogan", "purple", () => nav.go("adminGabung", { jenis: "tampilan" })); add("bell", "Suara Adzan", "green", () => nav.go("aturAdzan"));
      add("artikelI", "Artikel Islami", "teal", () => nav.go("artikel")); add("videoI", "Video Islami", "teal", () => nav.go("video"));
      add("obrolan", "Tamu & Ulasan", "blue", () => nav.go("adminGabung", { jenis: "tamu" })); add("flag", "Koreksi Kitab", "gold", () => nav.go("koreksiKitab"));
      add("shield", "Akun Admin", "slate", () => nav.go("akunAdmin")); if (!L.akunSistem(st)) add("eye", "Pantauan Aplikasi", "indigo", () => nav.go("adminGabung", { jenis: "pantau" }));
    }
    add("hati", "Infaq", "coral", () => nav.go("infaqAdmin")); // langsung ke data pemberi, bukan halaman membayar
  }
  if (L.akunSistem(st)) return t;
  const umum = !L.hanyaPengurus(st);
  if (umum) {
  add("quranI", "Al-Qur'an", "teal", () => nav.go("quran"));
  add("tafsirI", "Terjemah & Tafsir", "teal", () => nav.go("tafsir")); // v8.9
  add("doaI", "Dzikir & Doa", "teal", () => nav.go("dzikir"));
  add("jamI", "Jadwal Sholat", "teal", () => nav.go("sholat"));
  add("tajwidI", "Tajwid", "teal", () => nav.go("tajwid"));
  add("maktabahI", "Kitab", "teal", () => nav.go("fiqih"));
  add("kamusI", "Kamus Bahasa", "coral", () => nav.go("kamusBahasa"));
  }
  if (r.includes("yayasan") && !r.includes("mudir")) {
    add("bookopen", "Tahfidz", "emerald", () => nav.go("yyTahfidz")); add("calendar", "Kurikulum", "orange", () => nav.go("yyKurikulum"));
    add("shield", "Kesantrian", "coral", () => nav.go("yyKesantrian")); add("users", "Ustadz & Guru", "blue", () => nav.go("yySdm"));
  }
  if (r.includes("mudir")) {
    const mp = L.mudirPondok(st), pk = mp.length === 1 ? mp[0] : "all";
    const luar = L.izinAktif().filter(i => { const s = L.santriById(i.santri); return s && mp.includes(L.pondokOfSantri(s)); }).length;
    add("users", "Pantauan Santri", "coral", () => nav.go("pantauan"), luar || null);
    if (!r.includes("wadir_tahfidz")) add("bookopen", "Tahfidz", "emerald", () => nav.go("pengelolaan", { ro: true })); if (!r.includes("wadir_kurikulum")) add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum", { ro: true }));
    add("shield", "Kesantrian", "coral", () => nav.go("kesantrian", { pondok: pk })); add("award", "Rapor", "gold", () => nav.go("raporList"));
    // v6.31: Ceklis Musyrif & Kalender Mudir ada di dalam menu Kesantrian & Kurikulum
  }
  if (r.includes("wadir_tahfidz")) { add("sliders", "Pengelolaan Tahfidz", "emerald", () => nav.go("pengelolaan"), TSH.siapUjianSemua().length || null); add("award", "Rapor", "gold", () => nav.go("raporList")); }
  if (r.includes("wadir_kurikulum")) add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum"));
  if (r.includes("wadir_kesantrian")) add("shield", "Kesantrian", "coral", () => nav.go("kesantrian"), L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok).length || null);
  if (r.includes("petugas_kesehatan")) { const rs = ringkasSehat(st); // v19.8 Petugas Kesehatan: cek bulanan semua santri (catatan sakit dihapus v19.9)
    add("sehat", "Cek Kesehatan", "emerald", () => nav.go("cekSehat"), (rs.sisaHari <= 7 ? rs.belum : rs.merah.length) || null); }
  if (r.includes("admin")) add("grid", "Data Master", "slate", () => nav.go("dataMaster")); // v9.58: Daftar Akun tidak dobel lagi, ada di Data Master → Akun
  if (r.includes("guru_tahfidz") && hq) {
    const belum = L.belumZiyadah(hq).length;
    add("bookopen", r.includes("mudir") || r.includes("wadir_tahfidz") ? "Halaqah Saya" : "Tahfidz", "emerald", () => nav.go("tahfidz"), belum || null);
  }
  if (r.includes("musyrif") && a) {
    const ids = new Set(L.santriAsrama(a.id).map(s => s.id));
    // Mutaba'ah & Ceklis Musyrif ada di dalam Asrama Saya; lencana = tugas ceklis yang belum + izin aktif
    const kh = KH.hasilKhidmah(st.id, L.today()), sisaCeklis = L.hariAktif(L.today(), "mutabaah", a.pondok) && kh.pct < 100 ? kh.units.length - kh.selesai.size : 0;
    add("home", "Asrama Saya", "coral", () => nav.go("asramaSaya"), (sisaCeklis + (!r.includes("wadir_kesantrian") ? L.izinAktif().filter(i => ids.has(i.santri)).length : 0)) || null);
    add("award", "Rapor", "gold", () => nav.go("raporList"));
  }
  // v6.31: Kalender Wadir Kurikulum & Mudir ada di dalam menu Kurikulum
  const akunSaja = L.adminAkunSaja(st);
  if (!akunSaja && r.some(x => ["admin", "yayasan"].includes(x))) add("cal2", "Kalender", "pink", () => nav.go("kalender"));
  const hanyaPetugas = r.length > 0 && r.every(x => x === "petugas_kesehatan"); // v19.8 akun Petugas Kesehatan saja: tanpa Laporan & Kinerja ustadz
  if (r.some(x => x !== "admin") && !hanyaPetugas) add("grafik", "Laporan", "indigo", () => nav.go("laporan"), belumDibaca().length || null);
  // v28.2 Kinerja dibuka dari Laporan, Keadaan pondok hari ini dari kartu tugas di Beranda (pemilik: menu kerja terlalu banyak)
  if (!akunSaja && r.every(x => x === "admin")) add("target", "Kinerja", "indigo", () => nav.go("kinerja"));
  if (aiAda()) add("obrolan", "Asisten AI", "purple", () => nav.go("asisten"));
  if (bolehSaran()) add("obrolan", "Saran & Survei Wali", "teal", () => nav.go("saranWali"), jumlahSaranBaru() || null); // v8.97
  add("users", "Tim", "teal", () => nav.go("tim"));
  add("award", "Data Alumni", "indigo", () => nav.go("alumni"));
  add("bookopen", "Info Pondok", "slate", () => nav.go("dokumen"));
  if (umum) {
  add("artikelI", "Artikel Islami", "teal", () => nav.go("artikel")); // v7.5 (ikon v8.9)
  add("videoI", "Video Islami", "teal", () => nav.go("video")); // v8.6 (ikon v8.9)
  add("bintang", "Games Islami", "gold", () => nav.go("kuis")); // v7.8
  if (infaqTampil()) add("hati", "Infaq", "coral", () => nav.go("infaq"));
  }
  if (r.includes("guru_mapel") && (st.ajar || []).length) add("award", "Rapor", "gold", () => nav.go("raporList")); // v5.88: rapor santri kelas yang diajar
  if (r.includes("guru_mapel")) [...new Set(st.ajar.map(([m]) => m))].forEach(m => add("layers", "Mapel " + L.mapelById(m).nama.replace("Pendidikan ", "").replace("Bahasa ", "B. "), MAPEL_COLOR[m], () => nav.go("mapel", { mapel: m })));
  return t;
}

function Summary({ st }) {
  const r = st.roles, tgl = L.today(), sesi = L.sesiNow(), hari = L.hariIni();
  // Satu format tanggal untuk seluruh jenis akun dan seluruh cabang ringkasan.
  const tanggalRingkasan = `${L.hariIni()}, ${L.fmtShort(tgl)}`;
  if (yayasanSaja(st)) {
    const ss = L.santriList(); const hd = L.hadirHari(tgl);
    const luar = L.izinAktif().length;
    return html`<${Card} title="Ringkasan pondok" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Santri" value=${ss.length} sub="Pondok 29 & 21" /><${Stat} label="Hadir halaqah" value=${hd.pct == null ? "—" : hd.pct + "%"} sub="hari ini" go=${hd.tot ? () => bukaRincian({ j: "halaqah", list: ss, hari: true }, L.periodeRange("harian", tgl)) : null} /><${Stat} label="Di luar pondok" value=${luar} sub="saat ini" tone=${luar ? "gold" : ""} /></div></${Card}>`;
  }
  if (r.includes("mudir")) {
    const mp = L.mudirPondok(st), diP = sid => { const s = L.santriById(sid); return !!s && mp.includes(L.pondokOfSantri(s)); }, ss = L.santriList().filter(s => mp.includes(L.pondokOfSantri(s)));
    const hd = L.hadirHari(tgl, s => diP(s.id));
    const avg = ss.length ? ss.reduce((x, s) => x + L.hafalan(s).jumlah, 0) / ss.length : 0;
    const wk = L.weekStart(tgl), pel = aksesBap() ? all("bap").filter(b => b.tanggal >= wk && diP(b.santri)).length : bapRentang(mp, { dari: wk, sampai: tgl }).n; // v19.9
    return html`<${Card} title=${mp.length === 1 ? "Ringkasan Pondok " + mp[0] : "Ringkasan pondok"} right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Hadir halaqah" value=${hd.pct == null ? "—" : hd.pct + "%"} sub="hari ini" go=${hd.tot ? () => bukaRincian({ j: "halaqah", list: ss, hari: true }, L.periodeRange("harian", tgl)) : null} /><${Stat} label="Rata hafalan" value=${avg.toFixed(1).replace(".", ",")} sub="juz" /><${Stat} label="Pelanggaran" value=${pel} sub="pekan ini" tone=${pel ? "red" : ""} /></div></${Card}>`;
  }
  if (r.includes("wadir_tahfidz")) {
    const jalan = L.halaqahBerjalan(tgl, sesi).length, sudah = jalan - L.halaqahBelum(tgl, sesi).length, siap = L.santriList().filter(s => L.hafalan(s).siapTasmi).length;
    return html`<${Card} title="Tahfidz hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Guru sudah absen" value=${jalan ? `${sudah}/${jalan}` : "Libur"} tone=${sudah < jalan ? "gold" : ""} /><${Stat} label="Siap tasmi'" value=${siap} /><${Stat} label="Setoran" value=${all("setoran").filter(x => x.tanggal === tgl).length} sub="hari ini" /></div></${Card}>`;
  }
  if (r.includes("wadir_kurikulum") || r.includes("wadir_kesantrian") || r.includes("admin") || r.includes("guru_tahfidz") || r.includes("guru_mapel")) {
    if (r.includes("wadir_kurikulum")) {
      const sl = L.jadwalHari(tgl), ok = sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length, ko = sl.filter(j => slotStatus(j, tgl)[0] !== "Lengkap").length;
      return html`<${Card} title="Kurikulum hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Terlaksana" value=${`${ok}/${sl.length}`} /><${Stat} label="Jurnal kosong" value=${ko} tone=${ko ? "red" : ""} /><${Stat} label="Guru izin" value=${all("izinGuru").filter(i => i.tanggal === tgl).length} /></div></${Card}>`;
    }
    if (r.includes("wadir_kesantrian")) {
      const iz = L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok);
      return html`<${Card} title=${"Kesantrian Pondok " + st.pondok} right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Izin aktif" value=${iz.length} /><${Stat} label="Belum kembali" value=${iz.filter(L.terlambat).length} tone="red" /><${Stat} label="BAP bulan ini" value=${all("bap").filter(b => (b.tanggal || "").startsWith(tgl.slice(0, 7)) && L.pondokOfSantri(L.santriById(b.santri)) === st.pondok).length} tone="gold" /></div></${Card}>`;
    }
    if (r.includes("admin")) return html`<${Card} title="Data pondok" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Santri" value=${L.santriList().length} /><${Stat} label="Asrama" value=${L.ASRAMA.length} /><${Stat} label="Akun guru" value=${L.STAFF.length} /></div></${Card}>`;
    if (r.includes("guru_tahfidz") && L.halaqahOf(st.id)) {
      const a = L.halaqahOf(st.id), list = L.santriHalaqah(a.id), ab = get("absenHalaqah", L.halaqahKey(a.id, tgl, sesi));
      return html`<${Card} title="Halaqah hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats">${ab || L.halaqahBerjalan(tgl, sesi, [a]).length ? html`<${Stat} label=${"Absen " + sesi} value=${ab ? "✓" : "Belum"} tone=${ab ? "" : "gold"} />` : html`<${Stat} label="Halaqah" value="Libur" />`}<${Stat} label="Ziyadah" value=${`${list.filter(s => L.ziyadahHari(s.id, tgl).some(x => x.lulus)).length}/${list.length}`} /><${Stat} label="Siap tasmi'" value=${list.filter(s => L.hafalan(s).siapTasmi).length} /></div></${Card}>`;
    }
    const sl = L.jadwalHari(tgl).filter(j => j.guru === st.id);
    return html`<${Card} title="Hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Jadwal" value=${sl.length} /><${Stat} label="Absen kelas" value=${`${sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length}/${sl.length}`} /><${Stat} label="Jurnal" value=${`${sl.filter(j => (get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi).length}/${sl.length}`} /></div></${Card}>`;
  }
  if (r.includes("petugas_kesehatan")) { const rs = ringkasSehat(st), sakit = L.santriList().filter(s => L.sakitAktif(s.id)).length; // v19.8
    return html`<${Card} title="Kesehatan santri" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Sudah dicek" value=${`${rs.dicek}/${rs.total}`} sub=${labelBulan(rs.b)} /><${Stat} label="Perlu diperiksa" value=${rs.merah.length} sub="tanda merah" tone=${rs.merah.length ? "red" : ""} /><${Stat} label="Sedang sakit" value=${sakit} sub="santri" tone=${sakit ? "gold" : ""} /></div></${Card}>`;
  }
  return null;
}

function tasksFor(st, pimpinan) {
  const r = st.roles, tgl = L.today(), out = [];
  if (!pimpinan && r.includes("guru_tahfidz") && L.halaqahOf(st.id)) { const a = L.halaqahOf(st.id), l = L.santriHalaqah(a.id); const b = L.belumZiyadah(a).length; const ts = L.liburTotal(tgl, a.pondok) ? 0 : l.filter(s => L.hafalan(s).siapTasmi).length;
    if (b) out.push([`${b} santri belum setor ziyadah`, `Halaqah ${st.pendek} · hari ini`, "coral", () => nav.go("setorList", { jenis: "ziyadah" })]);
    if (ts) out.push([`${ts} santri siap tasmi'`, "Selesai satu juz", "gold", () => nav.go("tasmiList")]); }
  if (!pimpinan && r.includes("guru_mapel")) { const sl = L.jadwalHari(tgl).filter(j => j.guru === st.id && !(get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi);
    if (sl.length) out.push([`${sl.length} jurnal belum diisi hari ini`, sl.map(j => `${L.mapelById(j.mapel).nama} ${j.kelas}`).join(" · "), "blue", () => nav.go("jurnalPilih", { mapel: sl[0].mapel })]); }
  // v19.8 Mudir khusus satu pondok hanya melihat jadwal & halaqah pondoknya (Wadir tetap semua)
  const mpK = !r.includes("wadir_kurikulum") && st.mudirPondok ? L.mudirPondok(st) : null, mpT = !r.includes("wadir_tahfidz") && st.mudirPondok ? L.mudirPondok(st) : null;
  if (r.includes("wadir_kurikulum") || r.includes("mudir")) { const jh = L.jadwalHari(tgl).filter(j => !mpK || mpK.includes(L.pondokKelas(j.kelas))), sl = jh.filter(j => slotStatus(j, tgl)[0] !== "Lengkap");
    if (sl.length || (pimpinan && jh.length)) out.push([sl.length ? `${sl.length} jadwal belum lengkap` : "Jadwal kelas hari ini", sl.length ? "Absen atau jurnal kelas" : "Semua absen & jurnal lengkap", "gold", () => nav.go("kurikulum", { ro: !r.includes("wadir_kurikulum") }), !sl.length]); }
  if (r.includes("wadir_kesantrian") || r.includes("mudir")) { const mp = L.mudirPondok(st) || [], pk = new Set([...mp, ...(r.includes("wadir_kesantrian") ? [st.pondok] : [])]);
    const l = L.izinAktif().filter(i => { const s = L.santriById(i.santri); return L.lewatBatas(i) && s && pk.has(L.pondokOfSantri(s)); }), telat = l.filter(L.terlambat).length;
    if (l.length || pimpinan) out.push([telat ? `${telat} santri belum kembali` : l.length ? `${l.length} santri perlu dicatat kembali` : "Izin santri", telat ? "Izin melewati batas waktu" : l.length ? "Batas izinnya sudah lewat" : "Tidak ada yang terlambat kembali", "coral", () => (r.includes("mudir") ? nav.go("pantauan") : nav.go("kesantrian", { pondok: st.pondok })), !l.length]); }
  if ((r.includes("wadir_tahfidz") || r.includes("mudir")) && L.halaqahBerjalan(tgl, L.sesiNow(), L.HALAQAH.filter(h => !mpT || mpT.includes(L.pondokHalaqah(h)))).length) { const sesi = L.sesiNow(); const bl = L.halaqahBelum(tgl, sesi, L.HALAQAH.filter(h => !mpT || mpT.includes(L.pondokHalaqah(h))));
    if (bl.length || pimpinan) out.push([bl.length ? `${bl.length} guru tahfidz belum absen ${sesi}` : `Absen halaqah ${sesi}`, bl.slice(0, 3).map(h => (L.staffById(h.guru) || {}).pendek).join(" · ") + (bl.length > 3 ? " …" : "") || "Semua guru sudah absen", "coral", () => nav.go("kinerjaTahfidz"), !bl.length]); }
  // v9.4 alpa berturut-turut (18) & ustadz izin tanpa pengganti (17)
  if (pimpinan && r.some(x => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif"].includes(x))) { const al = santriAlpa(lingkupAlpa(st));
    if (al.length) out.push([`${al.length} santri alpa berturut-turut`, al.slice(0, 2).map(x => `${x.s.panggilan || x.s.nama.split(" ")[0]} ${x.a.n} hari`).join(" · ") + (al.length > 2 ? " …" : ""), "coral", () => nav.go("alpaBeruntun")]); }
  if (pimpinan && r.some(x => ["mudir", "wadir_tahfidz", "wadir_kurikulum"].includes(x))) { const iz = L.izinTanpaPengganti(tgl).filter(bolehAturPengganti);
    if (iz.length) out.push([`${iz.length} ustadz izin belum ada pengganti`, iz.slice(0, 3).map(i => L.staffAman(i.guru).pendek).join(" · "), "gold", () => nav.go("rekapIzinGuru")]); }
  // v9.44 pengingat tutup tahun: setelah semester genap selesai sampai tanggal tahun baru diisi
  if (pimpinan && r.includes("admin")) { const se = L.setelan(), th = String(se.ganjilMulai).slice(0, 4); if (tgl > se.genapSelesai) out.push(["Tutup tahun pelajaran", (se.arsip || {})[th] ? "Lanjutkan kenaikan kelas dan tanggal tahun baru" : "Simpan arsip, lalu kenaikan kelas", "gold", () => nav.go("tutupTahun")]); }
  return pimpinan ? out : out.slice(0, 3);
}

// v6.9 Tugas hari ini (keputusan pengguna): daftar centang per akun — selesai otomatis dari data yang sudah diisi.
// Item: { t, s, jam ("05.15"), ok (selesai), go, info (bukan tugas wajib, tanpa centang) }
export function daftarTugas(st) {
  const r = st.roles || [], tgl = L.today(), out = [], jamH = L.setelan().jamHalaqah || {};
  const hq = r.includes("guru_tahfidz") && L.halaqahOf(st.id);
  if (hq) {
    const l = L.santriHalaqah(hq.id), sesi = L.sesiAktif(tgl, hq.pondok);
    sesi.forEach(se => out.push({ t: `Absen halaqah ${se}`, s: `${l.length} santri`, jam: jamH[se], ok: !!get("absenHalaqah", L.halaqahKey(hq.id, tgl, se)), absen: se, go: () => nav.go("absenHalaqah", { sesi: se }) }));
    if (sesi.length && !L.khususManzil()) { const b = l.filter(x => !L.kunci(x).sudah).length;
      out.push({ t: "Setoran ziyadah", s: b ? `${l.length - b} dari ${l.length} santri sudah setor` : `Semua ${l.length} santri sudah setor`, jam: jamH.Dhuha, ok: !b, go: () => nav.go("setorList", { jenis: "ziyadah" }) }); }
    const ts = L.liburTotal(tgl, hq.pondok) ? 0 : l.filter(x => L.hafalan(x).siapTasmi).length; // v6.74: saat Semua libur tasmi' ditutup
    if (ts) out.push({ t: `${ts} santri siap tasmi'`, s: "Selesai satu juz", info: true, jam: "99.99", go: () => nav.go("tasmiList") });
  }
  if (r.includes("guru_mapel")) L.jadwalHari(tgl).filter(j => j.guru === st.id).forEach(j => { const jm = L.jamById(j.jam) || {}, stt = slotStatus(j, tgl)[0];
    out.push({ t: `${L.mapelById(j.mapel).nama} ${j.kelas}`, s: stt === "Lengkap" ? "Absen & jurnal terisi" : stt, jam: jm.mulai, ok: stt === "Lengkap", go: () => nav.go("absenKelas", { jid: j.id, kelas: j.kelas, mapel: j.mapel }) }); });
  tugasPengganti(st, tgl, jamH).forEach(x => out.push(x)); // v9.4
  const a = L.asramaOf(st.id);
  if (a && !L.liburMutabaah(tgl, a.pondok)) { const l = L.santriAsrama(a.id), belum = l.filter(x => !get("mutabaah", L.mutKey(x.id, tgl)) && !L.alasanTidakDinilai(x.id, tgl)).length;
    out.push({ t: "Mutaba'ah santri", s: belum ? `${l.length - belum} dari ${l.length} santri terisi` : `Semua ${l.length} santri terisi`, jam: L.setelan().jamMutabaah, ok: !belum, go: () => nav.go("mutabaah", { tgl }) });
    out.push({ t: "Ceklis musyrif", s: `Asrama ${a.nama}`, jam: "21.00", ok: !!get("khidmah", KH.khKey(st.id, tgl)), go: () => nav.go("khidmah") }); }
  // v19.8 cek kesehatan bulanan (pengisi: wali asrama, petugas kesehatan, Wadir Kesantrian): pengingat ringan sepanjang bulan,
  // menjadi tugas wajib 5 hari terakhir; santri bertanda merah ditampilkan sebagai info. Tanpa notifikasi HP.
  if (r.some(x => ["musyrif", "petugas_kesehatan", "wadir_kesantrian"].includes(x)) && bolehLihatSehat(st)) { const rs = ringkasSehat(st);
    if (rs.total && (rs.belum || rs.sisaHari <= 5)) out.push({ t: `Cek kesehatan ${labelBulan(rs.b)}`, s: rs.belum ? `${rs.dicek} dari ${rs.total} santri sudah dicek` : `Semua ${rs.total} santri sudah dicek`, ok: !rs.belum, info: rs.sisaHari > 5, jam: "97.00", go: () => nav.go("cekSehat") });
    if (rs.merah.length) out.push({ t: `${rs.merah.length} santri perlu diperiksa tenaga kesehatan`, s: rs.merah.slice(0, 3).map(x => x.s.panggilan || x.s.nama.split(" ")[0]).join(" · ") + (rs.merah.length > 3 ? " …" : ""), info: true, jam: "97.10", go: () => nav.go("cekSehat", { tab: "rekap" }) }); }
  // pimpinan: yang perlu dipantau (tetap seperti kartu lama), selesai bila tidak ada lagi
  tasksFor(st, true).forEach(([t, sub, , go, ok]) => out.push({ t, s: sub, ok, go, jam: "98.00" }));
  tugasKinerja(st).forEach(x => out.push(x));
  return out.sort((x, y) => keMenit(x.jam) - keMenit(y.jam));
}
function KartuTugas({ st, l, onTugas }) {
  if (!l) return html`<section class="tg-kartu"><div class="tg-kepala"><b>Tugas hari ini</b></div><${Kerangka} n=${3} /></section>`;
  return html`<${DaftarTugas} l=${l} onTugas=${onTugas} bawah=${pimpinanHarian(st) ? html`<button type="button" class="tg-hari" onClick=${() => nav.go("hariIni")}><span>Keadaan pondok hari ini</span><${Icon} n="right" s=${18} /></button>` : null} />`;
}

// Tanggal Masehi + Hijriah hari ini — dihitung aplikasi sendiri (waktu.js) dari jam server WIB,
// jadi semua akun & semua HP menampilkan tanggal yang sama. Awal bulan Hijriah dapat dikoreksi di Kalender.
function TglHariIni() {
  const T = L.today(), h = L.fmtHijriah(T);
  return html`<div class="ht-tgl" aria-label=${L.fmtMasehi(T) + (h ? ", " + h : "")}><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#F2C14E"/></svg>
    <span class="ht-masehi">${L.fmtMasehi(T)}</span>${h ? html`<span class="ht-hijri">${h}</span>` : null}</div>`;
}
// ---------- kepala beranda (gaya aplikasi: header solid, kartu ringkasan menimpa header) ----------
function TglHeader() { const T = L.today(), h = L.fmtHijriah(T); return html`<p class="ht-tgl2">${L.fmtMasehi(T)}${h ? html`<i>•</i><b>${h}</b>` : null}</p>`; }
export function HomeTop({ nama, sub, bell, foto, children, cls, tglDiKartu, tanpaBell, cari }) {
  // v5.69 (seperti BRImo): baris atas (logo, salam, lonceng, foto) tetap di atas saat digulir; latar hijau muncul begitu isi lewat di bawahnya
  // v5.79: kepala (latar geser + salam + kartu sholat) diam di atas; isi di bawahnya menggulir "tenggelam" di baliknya.
  // Tanpa pendengar gulir (tidak ada render ulang saat menggulir → tidak berkedip).
  const lekat = false, pinRef = useRef(null);
  // v5.90: tinggi kepala diam → scroll-padding-top, agar elemen yang difokus/digulir otomatis tidak tertutup kepala
  useEffect(() => { const el = pinRef.current, root = document.documentElement; if (!el || typeof ResizeObserver === "undefined") return;
    const set = () => root.style.setProperty("--pin-h", (getComputedStyle(el).position === "sticky" ? el.offsetHeight : 0) + "px");
    const ro = new ResizeObserver(set); ro.observe(el); set(); return () => { ro.disconnect(); root.style.removeProperty("--pin-h"); }; }, []);
  // tanggal & sesi diperbarui otomatis oleh jam global di main.js (ganti hari/jam → seluruh tampilan disegarkan)
  // v5.77: latar kepala = geseran foto pondok / poster / hadits (Admin → Tampilan Beranda); foto profil dihapus dari baris atas (ada di tab Akun)
  return html`<div class="ht-pin bb-pin" ref=${pinRef}><header class=${"ht ht-geser ht-polos" + (tglDiKartu ? " ht-setengah" : "")}><div class="ht-ruang" aria-hidden="true"></div><div class=${"ht-row ht-tetap" + (lekat ? " lekat" : "")}><span class="ht-logo applogo"><img src=${APP_LOGO} alt="Logo MuawanahQu" /></span>
      <div class="ht-hi"><small>Assalamu'alaikum</small><b>${nama}</b></div>
      ${cari ? html`<button class="ht-btn ab-btn ht-cari" aria-label="Cari di aplikasi" onClick=${() => nav.go("cariSemua")}><${Icon} n="search" s=${22} w=${2.2} /></button>` : null}${tanpaBell ? null : html`<button class="ht-btn ab-btn" aria-label=${bell ? "Notifikasi, " + bell + " baru" : "Notifikasi"} onClick=${() => nav.go("kotakNotif")}><${Icon} n="bell" s=${23} w=${2.2} />${bell ? html`<b>${bell}</b>` : null}</button>`}</div>
      ${sub ? html`<div class="ht-sub">${sub}</div>` : null}
      ${tglDiKartu ? null : html`<${TglHeader} />`}
      ${tglDiKartu ? null : html`<section class=${"hc hc-dalam" + (cls ? " " + cls : "")}>${children}</section>`}</header>
    ${tglDiKartu ? html`<section class=${"hc hc-setengah" + (cls ? " " + cls : "")}>${children}</section>` : null}</div>`;
}
const newPeng = () => all("pengumuman").filter(p => Date.now() - p.ts < 7 * 864e5).length;

function chipsFor(st) {
  const a = L.asramaOf(st.id), c = [];
  const hq = L.halaqahOf(st.id);
  st.roles.forEach(r => { if (r === "musyrif" && a) c.push("Wali Asrama " + a.nama); else if (r === "guru_tahfidz" && hq) c.push("Guru Tahfidz · " + L.santriHalaqah(hq.id).length + " santri"); else if (r === "guru_mapel") c.push(st.ajar.length ? `Guru ${[...new Set(st.ajar.map(([m]) => L.mapelById(m).nama))].join(", ")} · ${[...new Set(st.ajar.map(([, k]) => k))].join(" ")}` : "Guru Mapel"); else c.push(L.ROLE_LABEL[r] + (r === "wadir_kesantrian" ? " · Pondok " + st.pondok : "")); });
  return c;
}


// Info libur hari ini & besok (termasuk libur sebagian, mis. UAS: halaqah Dhuha libur)
// Milad hari ini (santri & ustadz) + ustadz yang milad 5 hari lagi — tampil di Beranda semua akun
function InfoMilad() {
  const T = L.today(), md = T.slice(5), md5 = L.addDays(T, 5).slice(5), o = [];
  L.santriList().forEach(s => { if (L.miladSantri(s) === md) o.push(["Hari ini milad", s.nama, `Santri kelas ${s.kelas}`]); });
  L.staffAktif().filter(g => g.id !== "admin").forEach(g => { const lh = String((get("profil", g.id) || {}).tglLahir || g.tglLahir || g.lahir || "").slice(5, 10); if (!lh) return;
    if (lh === md) o.push(["Hari ini milad", g.nama, "Ustadz/staf"]); else if (lh === md5) o.push([`5 hari lagi milad · ${L.fmtShort(L.addDays(T, 5))}`, g.nama, "Ustadz/staf"]); });
  if (!o.length) return null;
  return html`<div class="info-libur info-milad">${o.slice(0, 4).map(([k, n, ket]) => html`<div class="il-row"><span class="il-ic"><${Icon} n="heart" s=${17} /></span><span class="il-t"><small>${k} · ${ket}</small><b>🎉 ${n}</b></span></div>`)}
    ${o.length > 4 ? html`<small class="im-lagi">dan ${o.length - 4} lainnya</small>` : null}</div>`;
}
// v8.16 (keputusan pengguna): kartu info libur hari ini/besok dihapus dari Beranda semua akun.
// ---------- menu Beranda ----------
// v6.31 (keputusan pengguna, menggantikan folder v6.28): seperti NU Online — 4 kolom × 3 baris = 11 menu + "Lainnya"
// di pojok kanan bawah (→ Semua Menu, tempat "Atur"). Urutan bawaan: menu kerja dulu, lalu ibadah, lalu menu pondok.
// Pilihan & urutan menu disimpan di HP per akun. PC menampilkan semua menu (tanpa "Lainnya").
// v6.40 (keputusan pengguna): bila semua menu muat di 3 baris, "Lainnya" jadi kosong → Beranda cukup 2 baris (7 + Lainnya)
// v9.40 (keputusan pengguna, semua akun termasuk tamu): selalu 2 baris. HP 4 kolom (7 menu + Lainnya), PC 8 kolom (15 menu + Lainnya);
// semua menu muat → tampil semua tanpa Lainnya. Pilihan & urutan disimpan terpisah untuk HP dan PC.
const kotakMenu = () => (layarLebar() ? 16 : 8), maksMenu = n => (n <= kotakMenu() ? n : kotakMenu() - 1),
  akunTamu = () => !nav.user || nav.user.kind === "tamu",
  kunciMenu = () => "mq:menu-utama:" + (akunTamu() ? "tamu" : (nav.user.kind === "wali" ? "w_" : "") + (nav.user.id || "akun")) + (layarLebar() ? ":pc" : "");
const akunWali = () => !!nav.user && nav.user.kind === "wali";
const GANTI_NAMA = { Dzikir: "Dzikir & Doa", "Dokumen Pondok": "Info Pondok", "Tajwid & Iqra": "Tajwid", "Buku Iqra": "Tajwid", Fiqih: "Kitab", "Fiqih & Kitab": "Kitab", Hadits: "Kitab", "Tanya Kitab": "Kitab", "Kuis Islami": "Games Islami", "Arena Ilmu": "Games Islami", Kuis: "Games Islami" }; // nama menu lama yang sudah tersimpan di HP → nama baru
const IBADAH = ["Al-Qur'an", "Terjemah & Tafsir", "Dzikir & Doa", "Jadwal Sholat", "Tajwid", "Kitab", "Kamus Bahasa", "Artikel Islami", "Video Islami", "Games Islami"], PONDOK = ["Tim", "Data Alumni", "Info Pondok"];
// simpanan folder v6.28 (label folder) → isinya
const ISI_FOLDER_LAMA = { Rekap: ["Tahfidz", "Kurikulum", "Kesantrian", "Ustadz & Guru"], Ibadah: IBADAH.slice(0, 4), Pondok: PONDOK, "Jadwal & Agenda": ["Kalender"], Pengaturan: [] };
// v3 = pilihan pengguna di versi ini (dihormati apa adanya); simpanan lama dipindah lalu sisa tempat diisi menu bawaan
const bacaMenuUtama = () => { try { const v = JSON.parse(localStorage.getItem(kunciMenu()) || "null"); if (v && v.v >= 3 && Array.isArray(v.l)) { const l = [...new Set(v.l.map(x => GANTI_NAMA[x] || x))]; return { l, isi: l.length < v.l.length }; } // v28.2: Fiqih, Kitab, Hadits, Tanya Kitab menjadi satu menu "Kitab"; tempat yang kosong diisi menu bawaan. v4 = simpanan tamu dari v23.3
  const l = v && v.v === 2 && Array.isArray(v.l) ? v.l : Array.isArray(v) ? v : null;
  return l ? { l: [...new Set(l.flatMap(x => ISI_FOLDER_LAMA[x] || [GANTI_NAMA[x] || x]))], isi: true } : null; } catch (e) { return null; } };
const simpanMenuUtama = l => { try { localStorage.setItem(kunciMenu(), JSON.stringify({ v: 3, l })); } catch (e) { } };
const TAB_MENU = { "Jadwal Mengajar": "jadwal", Tim: "tim", Kalender: "kalender", "Daftar Akun": "daftarAkun", "Data Master": "dataMaster", "Pantauan Santri": "pantauan" };
// v9.37: akun wali memakai susunan yang sama (7 menu + Lainnya, bisa diatur); daftarnya PINTAS_WALI
const menuStaf = st => { const diNav = new Set(tabStaf(st).map(x => x[0])), tabAsli = new Set(tabStaf(L.staffAman(st.id)).map(x => x[0]));
  // Admin: tab aslinya (mis. Data Master) sudah ada di tab bawah/panel kiri → ditaruh paling akhir, tetap bisa dipilih lewat Atur
  const kel = l => tabAsli.has(TAB_MENU[l]) ? 3 : l === "Infaq" ? 0.5 : IBADAH.includes(l) ? 1 : PONDOK.includes(l) ? 2 : 0; // Infaq tepat sesudah menu kerja
  return tilesFor(st).filter(t => !diNav.has(TAB_MENU[t.label])).map((t, i) => [t, i]).sort((a, b) => kel(a[0].label) - kel(b[0].label) || a[1] - b[1]).map(x => x[0]); };
export function menuBeranda(st) {
  const semua = akunTamu() ? menuTamu() : akunWali() ? PINTAS_WALI().map(([icon, label, color, go]) => ({ icon, label, color, go })) : menuStaf(st);
  const byL = new Map(semua.map(t => [t.label, t])), sim = bacaMenuUtama();
  const pilih = sim ? [...new Set(sim.l)].map(l => byL.get(l)).filter(Boolean) : [];
  const utama = (!sim || sim.isi || !pilih.length ? [...pilih, ...semua.filter(t => !pilih.includes(t))] : pilih).slice(0, maksMenu(semua.length));
  return { maks: maksMenu(semua.length), semua, utama, lain: semua.filter(t => !utama.includes(t)) };
}
const IkonBaris = ({ t }) => { const w = WARNA[t.color] || WARNA.emerald;
  return html`<span class="ma-ic" style=${`background:${w[2]}`}>${adaIkon(t.icon) ? html`<${Ikon} n=${t.icon} warna=${t.color} s=${26} />` : html`<${Icon} n=${t.icon} s=${20} c=${w[1]} />`}</span>`; };
const TileLainnya = ({ badge, onBuka }) => html`<${Tile} icon="lainnya" label="Lainnya" color="emerald" badge=${badge || null} cls="home-menu-more" onClick=${onBuka} />`;
// v6.39 (keputusan pengguna, pilihan E): baris yang tidak penuh dibagi rata selebar kotak (tanpa celah).
// v9.40: dipakai semua akun. HP: 4 kolom; PC: maks. 8 kolom, 9–15 kotak dibagi rata jadi dua baris (mis. 10 = 5 + 5).
export function UbinMenu({ m }) {
  const [folder, setFolder] = useState(() => (folderDibukaLagi() ? "lagi" : "")), pc = layarLebar(), kotak = m.utama.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`);
  if (m.lain.length) kotak.push(html`<${TileLainnya} badge=${m.lain.reduce((a, t) => a + (Number(t.badge) || 0), 0)} onBuka=${() => setFolder("buka")} />`);
  const n = kotak.length, per = pc ? (n <= 8 ? n : Math.ceil(n / 2)) : 4, baris = []; for (let i = 0; i < n; i += per) baris.push(kotak.slice(i, i + per));
  return html`<div class="ubin">${baris.map(b => html`<div class=${"tiles" + (b.length < 4 ? " tiles-sisa n" + b.length : "")} style=${"--kol:" + b.length}>${b}</div>`)}</div>
    ${folder && m.lain.length ? html`<${FolderMenu} lain=${m.lain} langsung=${folder === "lagi"} tutup=${() => setFolder("")} />` : null}`;
}
export const TombolAtur = () => html`<button type="button" class="atur-menu" aria-label="Atur menu Beranda" onClick=${() => nav.go("semuaMenu", { atur: true })}><${Icon} n="sliders" s=${15} w=${2.2} />Atur</button>`;
const KartuMenu = ({ m }) => html`<${Card} title="Menu" cls="home-menu" right=${html`<${TombolAtur} />`}><${UbinMenu} m=${m} /></${Card}>`;
export function Beranda() {
  useApp();
  const st = me(), m = menuBeranda(st), umum = !L.hanyaPengurus(st), pc = layarLebar(), l = S.ready ? daftarTugas(st) : null, [absen, setAbsen] = useState(null);
  const onTugas = x => (x.absen && !x.ok ? setAbsen(x.absen) : x.go()); // absen halaqah sendiri: lembar cepat; yang sudah terisi: layarnya
  // v6.31: di bawah kartu sholat langsung Menu; kartu lain (tugas, laporan, libur, …) di bawah menu
  return html`<${HomeTop} nama=${st.pendek || st.nama} bell=${(mulaiKotak(), kotakBelum() || newPeng())} foto=${fotoUser(nav.user)} tglDiKartu=${true}>
      <${KartuSholat} /></${HomeTop}>
    <div class=${"wrap bb-isi" + (!pc && l && adaBilah(l) ? " dok" : "")}>
    <${KartuMenu} m=${m} />${umum ? html`<${KartuInfaq} />` : null}
    ${pc ? html`<div class="bd-kol"><div><${KartuTugas} st=${st} l=${l} onTugas=${onTugas} /></div><div><${KartuLaporan} />${umum ? html`<${KartuKuis} />` : null}<${KartuPasang} /><${AjakNotif} />${st.roles.includes("server") ? null : html`<${AjakSidik} />`}</div><div><${KartuHariIni} /></div></div>` : html`
    <${KartuTugas} st=${st} l=${l} onTugas=${onTugas} />
    <${Tunda} tinggi=${300}><${KartuHariIni} geser /></${Tunda}>
    <div class="bb-grup">${umum ? html`<${KartuKuis} />` : null}
    <${KartuLaporan} />
    <${KartuPasang} /><${AjakNotif} />${st.roles.includes("server") ? null : html`<${AjakSidik} />`}</div>`}
    ${umum ? html`<${Tunda} tinggi=${420}><${KajianBeranda} /></${Tunda}>` : null}
    </div>
    ${pc ? null : html`<${KotakTempel} />${l ? html`<${BilahTugas} l=${l} onTugas=${onTugas} />` : null}`}
    ${absen ? html`<${LembarAbsen} key=${absen} sesi=${absen} onClose=${() => setAbsen(null)} />` : null}`;
}
// Layar Semua Menu + Atur: pilih menu Beranda (HP 7, PC 15) dan geser urutannya (seret pegangan ⋮⋮ atau tombol naik/turun).
export function SemuaMenu({ atur: awal }) {
  useApp();
  const st = akunWali() || akunTamu() ? null : me(), m = menuBeranda(st), MAKS = m.maks, [atur, setAtur] = useState(!!awal), [urut, setUrut] = useState(() => m.utama.map(t => t.label));
  const [seret, setSeret] = useState(null), daftar = useRef(null);
  const byL = l => m.semua.find(t => t.label === l);
  const lain = m.semua.filter(t => !urut.includes(t.label));
  const tambah = l => { if (urut.length >= MAKS) return toast(`Beranda memuat ${MAKS} menu. Lepas satu dulu.`, "err"); setUrut([...urut, l]); };
  const lepas = l => setUrut(urut.filter(x => x !== l));
  const geser = (i, d) => { const j = i + d; if (j < 0 || j >= urut.length) return; const n = [...urut]; [n[i], n[j]] = [n[j], n[i]]; setUrut(n); };
  const simpan = () => { if (!urut.length) return toast("Pilih minimal satu menu.", "err"); simpanMenuUtama(urut); toast("Menu Beranda disimpan"); if (awal) nav.back(); else setAtur(false); };
  // seret dengan jari: baris mengikuti jari, urutan berganti saat melewati baris lain
  const mulai = (e, i) => {
    e.preventDefault(); const el = daftar.current; if (!el) return;
    const tinggi = el.children[0] ? el.children[0].getBoundingClientRect().height + 8 : 64, y0 = e.clientY; let cur = i, n = [...urut];
    setSeret({ i, dy: 0 });
    const gerak = ev => { const dy = ev.clientY - y0, tgt = Math.max(0, Math.min(n.length - 1, i + Math.round(dy / tinggi)));
      if (tgt !== cur) { const x = n.splice(cur, 1)[0]; n.splice(tgt, 0, x); cur = tgt; setUrut([...n]); }
      setSeret({ i: cur, dy: dy - (cur - i) * tinggi }); };
    const selesai = () => { setSeret(null); window.removeEventListener("pointermove", gerak); window.removeEventListener("pointerup", selesai); window.removeEventListener("pointercancel", selesai); };
    window.addEventListener("pointermove", gerak); window.addEventListener("pointerup", selesai); window.addEventListener("pointercancel", selesai);
  };
  const tiles = l => html`<div class="tiles">${l.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`)}</div>`;
  if (!atur) return html`<${SubHeader} title="Semua Menu" sub="Ketuk menu untuk membuka"
      right=${html`<button type="button" class="menu-atur-btn" onClick=${() => { setUrut(m.utama.map(t => t.label)); setAtur(true); }}><${Icon} n="sliders" s=${15} /> Atur</button>`} />
    <div class="wrap"><${Section} t="Di Beranda" /><div class="card">${tiles(m.utama)}</div>
      ${m.lain.length ? html`<${Section} t="Menu lainnya" /><div class="card">${tiles(m.lain)}</div>` : null}</div>`;
  return html`<${SubHeader} title="Atur Menu Beranda" sub=${`${urut.length} dari ${MAKS} menu · seret untuk mengubah urutan`}
      right=${html`<button type="button" class="menu-atur-btn on" onClick=${simpan}>Simpan</button>`} />
    <div class="wrap">
      <${Section} t="Tampil di Beranda (urutan dari kiri atas)" />
      <div class="ma-list" ref=${daftar}>${urut.map((l, i) => { const t = byL(l); if (!t) return null; const aktif = seret && seret.i === i;
        return html`<div key=${l} class=${"ma-row" + (aktif ? " seret" : "")} style=${aktif ? `transform:translateY(${seret.dy}px)` : ""}>
          <span class="ma-no">${i + 1}</span><${IkonBaris} t=${t} /><b>${t.label}</b>
          <button type="button" class="ma-ib" aria-label=${"Naikkan " + l} disabled=${i === 0} onClick=${() => geser(i, -1)}><${Icon} n="up" s=${18} /></button>
          <button type="button" class="ma-ib" aria-label=${"Turunkan " + l} disabled=${i === urut.length - 1} onClick=${() => geser(i, 1)}><${Icon} n="down" s=${18} /></button>
          <button type="button" class="ma-ib merah" aria-label=${"Lepas " + l + " dari Beranda"} onClick=${() => lepas(l)}><${Icon} n="x" s=${18} /></button>
          <span class="ma-pegang" aria-hidden="true" onPointerDown=${e => mulai(e, i)}>⋮⋮</span></div>`; })}</div>
      ${lain.length ? html`<${Section} t="Menu lain · ketuk + untuk menambah ke Beranda" /><div class="ma-list">${lain.map(t => html`<div class="ma-row redup"><${IkonBaris} t=${t} /><b>${t.label}</b>
        <button type="button" class="ma-ib hijau" aria-label=${"Tambah " + t.label} onClick=${() => tambah(t.label)}><${Icon} n="plus" s=${20} /></button></div>`)}</div>` : null}
      ${lain.length ? html`<p class="small" style="margin:10px 4px 0">Menu yang tidak dipilih ada di tombol "Lainnya", kotak terakhir di Beranda.</p>` : null}
      <div class="sticky-act"><${Btn} icon="check" onClick=${simpan}>Simpan menu Beranda</${Btn}></div>
    </div>`;
}

export function JadwalSaya() {
  useApp();
  const st = me(), a = L.halaqahOf(st.id), days = a ? DATA.hariHalaqah : DATA.hari; const [hari, setHari] = useState(days.includes(L.hariIni()) ? L.hariIni() : "Senin");
  const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === hari).sort((x, y) => x.jam.localeCompare(y.jam));
  return html`<${SubHeader} title="Jadwal Saya" sub=${st.nama}><${Seg} small items=${days.map(h => [h, h.slice(0, 3)])} value=${hari} onChange=${setHari} /></${SubHeader}>
    <div class="wrap">${a ? html`<${Card} title=${hari === "Sabtu" ? "Halaqah · Sabtu hanya Shubuh" : "Halaqah"}><div class="list">${L.sesiHariNama(hari).map(s => html`<${Row} name=${"Halaqah " + s} sub=${`${a.nama} · ${L.santriHalaqah(a.id).length} santri`} icon=${html`<${Icon} n=${s === "Malam" ? "moon" : "sun"} s=${18} />`} onClick=${hari === L.hariIni() ? () => nav.go("absenHalaqah", { sesi: s }) : null} />`)}</div></${Card}>` : null}
    ${st.roles.includes("guru_mapel") ? html`<${Card} title="Mengajar">${sl.length ? sl.map(j => { const jm = L.jamById(j.jam); return html`<button class="sched" onClick=${() => hari === L.hariIni() && nav.go("absenKelas", { jid: j.id, kelas: j.kelas, mapel: j.mapel })}><span class="tm">${jm.nama}<small>${jm.mulai}–${jm.selesai}</small></span><span style="flex:1"><b>${L.mapelById(j.mapel).nama} · ${j.kelas}</b><div class="small">${L.santriKelas(j.kelas).length} santri</div></span></button>`; })
      : html`<${Empty} t=${hari === "Sabtu" ? "Tidak ada KBM mapel hari Sabtu. KBM berjalan Senin–Jumat." : `Tidak ada jadwal mengajar hari ${hari}.`} icon="calendar" />`}</${Card}>` : null}
    ${!a && !st.roles.includes("guru_mapel") ? html`<${Card}><${Empty} t="Akun ini tidak punya jadwal mengajar atau halaqah." icon="calendar" /></${Card}>` : null}</div>`;
}

// v5.48 pencarian satu kotak: santri + menu + surah Al-Qur'an
export function bukaSurah(i) { let m = ""; try { m = (JSON.parse(localStorage.getItem("mq:quran") || "{}") || {}).mode || ""; } catch (e) { } nav.go(m === "halaman" ? "quranHalaman" : "quranAyat", { s: i + 1, a: 1 }); }
export function CariSantri() {
  useApp();
  // v8.97 satu kotak untuk seluruh aplikasi (src/cari.js); kotak masih kosong = daftar semua santri seperti sebelumnya
  const [q, setQ] = useState(() => (CariSantri.t > Date.now() - 600000 && CariSantri.q) || ""), k = q.trim();
  useEffect(() => { CariSantri.q = q; CariSantri.t = Date.now(); }, [q]);
  // v5.92 bertahap: 40 baris pertama langsung, sisanya setelah layar tampil → tab Cari terbuka seketika walau santri ratusan
  const [batas, setBatas] = useState(40);
  useEffect(() => { if (batas >= 200) return; const id = requestAnimationFrame(() => setTimeout(() => setBatas(200), 30)); return () => cancelAnimationFrame(id); }, [batas]);
  const sistem = L.akunSistem(me()), list = k || sistem ? [] : L.santriList().sort((a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama)); // urut dulu agar tampilan bertahap tidak melompat
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Cari</h1><p>${sistem ? "Menu dan kabar" : L.hanyaPengurus(me()) ? "Santri, ustadz, menu, dan kabar" : "Santri, ustadz, menu, kabar, kitab, dan lainnya"}</p></div></div></div>
    <div class="wrap akun-wrap cr"><${SearchBox} value=${q} onInput=${setQ} ph="Cari apa saja di aplikasi" />
      ${k ? html`<${CariHasil} q=${q} />` : list.length ? L.kelompokPondok(list.slice(0, batas), s => L.pondokOfSantri(s)).filter(g => g.isi.length).map(g => html`<p class="akun-sec">${g.nama}${g.ket ? html` <span>· ${g.ket} (${g.isi.length})</span>` : null}</p>
        <div class="akun-list">${[...g.isi].sort((a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama)).map(s => { const h = L.hafalan(s);
          return html`<${Baris} foto=${fotoSantri(s.id)} nama=${s.nama} jabatan=${`Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama}`}
            kanan=${html`<span class="akun-pct ok rs-juz" title="Total hafalan">${L.fmtJumlah(h).replace(" (khatam)", "")}</span>`} onClick=${() => nav.go("profilAkun", { jenis: "santri", id: s.id })} />`; })}</div>`)
        : sistem ? null : html`<${Card}><${Empty} t="Belum ada santri." icon="users" /></${Card}>`}</div>`;
}

export function RiwayatSaya() {
  useApp();
  const m = me(); const [sel, setSel] = useState(null); const [n, setN] = useState(40);
  const ev = kumpulRiwayat(m.id, false);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Riwayat</h1><p>Ketuk untuk mengubah atau menghapus</p></div></div></div>
    <div class="wrap"><${Card}>${ev.length ? html`<div class="list">${ev.slice(0, n).map(x => { const e = entriRiwayat(x.col, x.list), r = x.list[0];
      return html`<${Row} name=${e.jud} sub=${`${e.det} · ${L.fmtShort(L.ymd(new Date(x.ts)))} ${L.fmtJam(x.ts)}`} icon=${html`<${Icon} n=${e.ic} s=${18} />`}
        right=${r.diubah ? html`<${Pill} t="Dikoreksi" tone="blue" />` : null} onClick=${() => setSel(x)} />`; })}</div>
      ${ev.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 40)}>Tampilkan lebih banyak</${Btn}>` : null}` : html`<${Empty} t="Belum ada catatan. Coba isi absen atau setoran." icon="clock" />`}</${Card}></div>
    ${sel ? html`<${KoreksiSheet} item=${sel} onClose=${() => setSel(null)} />` : null}`;
}

// v5.87: ustadz bisa menyembunyikan akunnya dari wali, khusus di menu Kabar (profil, story)
function PrivatKabar({ st, pr }) {
  const on = !!(pr && pr.privatKabar), [sibuk, setSibuk] = useState(false);
  const ubah = async e => { const v = e.target.checked; setSibuk(true);
    if (await put("profil", st.id, { ...(pr || {}), privatKabar: v })) toast(v ? "Akun Anda disembunyikan dari wali di Kabar" : "Akun Anda tampil lagi untuk wali di Kabar"); setSibuk(false); };
  return html`<${Section} t="Kabar" /><div class="group pk-grup"><label class="nt-row pk-row">
    <span class=${"mr-ic " + (on ? "slate" : "green")}><${Icon} n=${on ? "lock" : "eye"} s=${20} /></span>
    <span><b>Sembunyikan dari wali</b><small>${on ? "Wali tidak melihat jabatan dan story Anda di Kabar." : "Wali bisa melihat jabatan dan story Anda di Kabar."}</small></span>
    <input type="checkbox" class="sw" checked=${on} disabled=${sibuk} onChange=${ubah} aria-label="Sembunyikan akun dari wali di Kabar" /></label></div>`;
}
// v9.61 (keputusan pemilik): tab Akun kembali ke susunan daftar semula. Yang jarang dipakai tidak dihapus,
// tetapi dipindah ke layar `akunLainnya`. Pasang aplikasi tetap di depan selama belum terpasang.
const barisAkun = (ic, t, sub, go, tone) => html`<button class="menu-row" onClick=${go}><span class=${"mr-ic " + (tone || "")}><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}${sub ? html`<small>${sub}</small>` : null}</span><${Icon} n="right" s=${18} /></button>`;
export function AkunLainnya() {
  useApp();
  return html`<${SubHeader} title="Lainnya" /><div class="wrap"><div class="group">${dariToko() || perluPasang() ? null : barisAkun("download", "Pasang aplikasi", "Sudah terpasang di HP ini", () => nav.go("pasangAplikasi"), "green")}${akunSembunyi().length ? barisAkun("eye", "Akun yang disembunyikan", "Komentar dan story yang tidak tampil di HP ini", () => nav.go("akunSembunyi"), "slate") : null}${barisAkun("trash", "Penyimpanan HP", "Kosongkan gambar dan suara yang tersimpan", () => nav.go("penyimpanan"), "blue")}${barisAkun("star", "Beri penilaian", "Bintang 1 sampai 5 dan ulasan", () => nav.go("ulasan"), "gold")}${barisAkun("sparkle", "Yang baru di aplikasi", "Ringkasan setiap pembaruan", () => nav.go("yangBaru"), "green")}${barisAkun("shield", "Kebijakan Privasi", null, () => nav.go("privasi"), "purple")}${barisAkun("settings", "Tentang aplikasi", VERSI, () => nav.go("tentang"), "slate")}</div></div>`;
}
export function Akun() {
  useApp();
  const u = nav.user, st = u.kind === "staff" ? me() : null, sa = u.kind === "wali" ? L.santriById(u.id) : null;
  const [ask, setAsk] = useState(false), [pilih, setPilih] = useState(null), [tema, setTemaS] = useState(temaSaatIni()), [uk, setUk] = useState(ukuranSaatIni());
  const item = (ic, t, sub, go, tone) => html`<button class="menu-row" onClick=${go}><span class=${"mr-ic " + (tone || "")}><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}${sub ? html`<small>${sub}</small>` : null}</span><${Icon} n="right" s=${18} /></button>`;
  const pengawas = st && st.roles.some(r => ["mudir", "admin", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r)), pr = st ? get("profil", st.id) : null;
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Akun</h1></div><button type="button" class="akun-keluar" aria-label="Keluar dari akun" onClick=${() => setAsk(true)}><${Icon} n="logout" s=${18} /><span>Keluar</span></button></div></div>
    <div class="wrap">
      <div class="acc-head"><${FotoLihat} src=${fotoUser(u)} nama=${st ? st.pendek : sa.nama} size=${58} />
        <span class="acc-t"><b>${st ? st.nama : "Wali " + sa.nama}</b><small>${st ? st.roles.map(r => L.ROLE_LABEL[r]).join(" · ") : `Kelas ${sa.kelas} · ${L.asramaAman(sa.asrama).nama}`}</small></span></div>
      ${st && L.akunTinggi(st) ? null : infaqTampil() ? html`<div class="group mt12">${item("heart", "Infaq Pengembangan MuawanahQu", "Sukarela, lewat QRIS", () => nav.go("infaq"), "green")}</div>` : null}
      ${st ? html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil", pr ? "Biodata & foto profil" : "Lengkapi biodata & foto profil", () => nav.go("profil"), "green")}${item("lock", "Keamanan", "Username & kata sandi", () => nav.go("keamanan"), "blue")}${st.roles.includes("server") ? null : html`${item(IKON_SIDIK, "Face ID & sidik jari", statusSidik(), () => nav.go("sidikJari"), "teal")}${item("globe", "Akun Google", "Tercatat di akun, bukan untuk masuk", () => nav.go("akunGoogle"), "indigo")}`}${!tabStaf(st).some(x => x[0] === "riwayat") && st.roles.some(r => !["yayasan", "admin", "server"].includes(r)) ? item("clock", "Riwayat input saya", "Absen, setoran & catatan yang Anda input", () => nav.go("riwayatSaya"), "slate") : null}${st.roles.some(r => L.TTD_ROLES.includes(r)) ? item("pen", "Tanda Tangan", get("ttd", st.id) ? "Tersimpan · otomatis di rapor & surat" : "Belum ada · tulis di layar atau foto dari kertas", () => nav.go("tandaTangan"), "purple") : null}</div>`
        : html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil Ananda", "Biodata ananda", () => nav.go("waliProfil"), "green")}${item(IKON_SIDIK, "Face ID & sidik jari", statusSidik(), () => nav.go("sidikJari"), "blue")}${item("globe", "Akun Google", "Tercatat di akun, bukan untuk masuk", () => nav.go("akunGoogle"), "indigo")}${item("chat", "Hubungi ustadz", "Wali Asrama, para Wadir, Mudir, Admin", () => nav.go("kontakUstadz"), "teal")}${item("edit", "Saran untuk pondok", "Dibaca langsung oleh Mudir dan Admin", () => nav.go("saran"), "indigo")}</div>`}
      ${st ? html`<${PrivatKabar} st=${st} pr=${pr} />` : null}
      ${st && (L.hanyaPengurus(st) || L.bolehKonten(st)) ? null : html`<div class="group mt8">${item("clipboard", "Riwayat perubahan data", st ? "Siapa mengubah data apa dan kapan" : "Perubahan biodata ananda", () => nav.go("logUbah"), "gold")}${st && !L.akunTinggi(st) && bolehUnduhData() ? item("download", "Unduh data ke Excel", "Santri, hafalan, nilai, dan lainnya", () => nav.go("unduhData"), "green") : null}</div>`}
      <${Section} t="Tampilan & bahasa" /><div class="group">${item(tema === "gelap" ? "moon" : "sun", "Tema", { terang: "Mode terang", gelap: "Mode gelap", sistem: "Ikuti pengaturan HP" }[tema], () => setPilih("tema"), "indigo")}${item("eye", "Ukuran huruf", (UKURAN.find(x => x[0] === uk) || UKURAN[0])[1], () => setPilih("ukuran"), "green")}${item("globe", "Bahasa", (BAHASA.find(x => x[0] === bahasa()) || BAHASA[0])[1], () => setPilih("bahasa"), "teal")}</div>
      <${Section} t="Informasi" /><div class="group">${sa ? item("bookopen", "Info Pondok", "Aturan & informasi untuk santri", () => nav.go("dokumen"), "slate") : null}${dariToko() || !perluPasang() ? null : item("download", "Pasang aplikasi", "Gratis, buka sekali ketuk dari layar HP", () => nav.go("pasangAplikasi"), "green")}<${BarisPembaruan} bangun=${(ket, f) => item("repeat", "Pembaruan aplikasi", ket, f, "green")} />${item("bookopen", "Bantuan", null, () => nav.go("bantuan"), "teal")}${item("grid", "Lainnya", "Penilaian, yang baru, penyimpanan, privasi, tentang", () => nav.go("akunLainnya"), "slate")}</div>
      <div class="group mt12"><button class="menu-row out" onClick=${() => setAsk(true)}><span class="mr-ic red"><${Icon} n="logout" s=${20} /></span><span class="mr-t">Keluar</span></button></div>
      <p class="fab-note">Muawanah<b style="color:#E2A93B">Qu</b> ${VERSI} · Pondok Tahfidz Modern Kampung Qur'an Al Muawanah</p>
    <${Sheet} open=${!!pilih} title=${pilih === "tema" ? "Tema" : pilih === "ukuran" ? "Ukuran huruf" : "Bahasa"} onClose=${() => setPilih(null)}>
      ${pilih === "ukuran" ? html`${UKURAN.map(([k, t, z]) => html`<button class=${"menu-row pilih " + (uk === k ? "on" : "")} onClick=${() => { setUkuran(k); setUk(k); }}><span class="mr-ic green" style=${`font-weight:800;font-size:${Math.round(15 * z)}px`}>Aa</span><span class="mr-t" style=${`font-size:${Math.round(15 * z)}px`}>${t}<small>${k === "normal" ? "Ukuran bawaan" : k === "besar" ? "Huruf & tombol sedikit lebih besar" : "Paling mudah dibaca"}</small></span>${uk === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}
        <p class="small" style="margin:10px 4px 0">Berlaku di HP ini saja. Cocok untuk Ayah/Bunda atau ustadz yang ingin tulisan lebih besar.</p>` : pilih === "tema" ? [["terang", "sun", "Mode terang", "Latar putih, cocok di siang hari"], ["gelap", "moon", "Mode gelap", "Latar gelap, nyaman di malam hari & hemat baterai"], ["sistem", "settings", "Ikuti pengaturan HP", "Berganti otomatis mengikuti HP"]].map(([k, ic, t, sub]) =>
        html`<button class=${"menu-row pilih " + (tema === k ? "on" : "")} onClick=${() => { setTema(k); setTemaS(k); setPilih(null); }}><span class="mr-ic indigo"><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}<small>${sub}</small></span>${tema === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)
      : BAHASA.map(([k, t]) => html`<button class=${"menu-row pilih " + (bahasa() === k ? "on" : "")} onClick=${() => { if (k !== bahasa()) setBahasa(k); else setPilih(null); }}><span class="mr-ic teal"><${Icon} n="globe" s=${20} /></span><span class="mr-t" dir=${k === "ar" ? "rtl" : "ltr"}>${t}<small>${{ id: "Tampilan aplikasi dalam Bahasa Indonesia", en: "Menus and buttons in English", ar: "القوائم والأزرار باللغة العربية" }[k]}</small></span>${bahasa() === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}
      ${pilih === "bahasa" ? html`<p class="small" style="margin:10px 4px 0">Seperti pengaturan bahasa di HP: menu, tombol, judul, dan pesan aplikasi berganti bahasa. Isi data (nama, catatan, pengumuman, rapor, dan surat resmi) tetap Bahasa Indonesia.</p>` : null}</${Sheet}>
    <${Confirm} open=${ask} danger title="Keluar dari akun?" text="Username tetap teringat di perangkat ini. Untuk masuk lagi, Anda perlu kata sandi." yes="Keluar" onYes=${async () => { setAsk(false); await L.keluarAkun(); nav.setUser(null); }} onNo=${() => setAsk(false)} /></div>`;
}

// ---------------- wali ----------------
// Kartu hafalan ananda (beranda wali): total hafalan, yang sedang dihafal, juz selesai, target semester
const angka = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString("id-ID");
function KartuTahsinUtama({ h, c, t }) {
  const R = 50, K = 2 * Math.PI * R, persen = t.pct / 100;
  return html`<div class="hf">
    <div class="hf-top">
      <div class="hf-ring" role="img" aria-label=${`Iqro' ${t.jilid || "-"} dari 6 jilid`}>
        <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="hfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A" /><stop offset="1" stop-color="#E0A52A" /></linearGradient></defs>
          <circle cx="60" cy="60" r=${R} class="hf-trk" /><circle cx="60" cy="60" r=${R} class="hf-val" stroke-dasharray=${`${K * persen} ${K}`} transform="rotate(-90 60 60)" /></svg>
        <span><b>${t.jilid || "–"}</b><small>dari 6 jilid</small></span></div>
      <div class="hf-main"><small class="hf-lbl">Tahsin ananda</small>
        <div class="hf-big">Iqro' <em>${t.jilid || "–"}</em></div>
        ${t.siapUjian ? html`<span class="hf-pill">Siap ujian kenaikan jilid</span>` : html`<small class="hf-lbl hf-now"><i></i>Sedang belajar membaca</small>
          <div class="hf-pos">${t.jilid ? html`<b>Hal. ${t.hal || 0}</b><span>dari ${L.IQRA_HAL} halaman</span>` : html`<span>tingkat sedang diatur ustadz</span>`}</div>`}</div></div>
    <div class="hf-juz"><div class="hf-row"><span>Perjalanan Iqro' 1–6 menuju Al-Qur'an</span><b>${t.pct}%</b></div><${JalurIqra} t=${t} kecil=${true} /></div>
    <div class="hf-target"><div class="hf-row"><span>Hafalan Al-Qur'an</span><b>${h.jumlah > 0 ? L.fmtJumlah(h) : "Belum ada"}</b></div>
      <small class="hf-ket">Setelah lulus Iqro' 6, ananda mulai membaca Al-Qur'an. Hafalan tetap bisa ditambah lewat talaqqi.</small></div>
  </div>`;
}
function KartuHafalan({ h, c, t }) {
  if (t && !t.quran && h.jumlah === 0) return html`<${KartuTahsinUtama} h=${h} c=${c} t=${t} />`;
  const R = 50, K = 2 * Math.PI * R, persen = Math.min(1, h.jumlah / 30), hal = Math.floor(h.baris / 15), sisaBaris = h.baris % 15;
  const halTotal = Math.max(1, Math.round(h.total / 15)), pAktif = h.khatam ? 100 : Math.min(100, Math.round((h.baris / h.total) * 100));
  return html`<div class="hf">
    <div class="hf-top">
      <div class="hf-ring" role="img" aria-label=${`${angka(h.jumlah)} dari 30 juz`}>
        <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="hfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A" /><stop offset="1" stop-color="#E0A52A" /></linearGradient></defs>
          <circle cx="60" cy="60" r=${R} class="hf-trk" /><circle cx="60" cy="60" r=${R} class="hf-val" stroke-dasharray=${`${K * persen} ${K}`} transform="rotate(-90 60 60)" /></svg>
        <span><b>${angka(h.jumlah)}</b><small>dari 30 juz</small></span></div>
      <div class="hf-main"><small class="hf-lbl">Total hafalan ananda</small>
        <div class="hf-big">${h.khatam ? html`30 <em>juz · khatam</em>` : html`${h.selesai.length} <em>juz</em>${hal ? html` ${hal} <em>hal.</em>` : null}`}</div>
        ${h.khatam ? html`<span class="hf-pill">Khatam 30 juz</span>` : html`<small class="hf-lbl hf-now"><i></i>Sedang menghafal</small>
          <div class="hf-pos"><b>Juz ${h.aktif}</b><span>${WL.posisiSurah(h).replace(/^Surah /, "")}</span></div>`}</div></div>
    ${h.khatam ? null : html`<div class="hf-juz"><div class="hf-row"><span>Progres Juz ${h.aktif} · ${hal} dari ${halTotal} hal.</span><b>${pAktif}%</b></div>
      <div class="hf-bar"><i style=${`width:${pAktif}%`}></i></div></div>`}
    ${t ? html`<div class="hf-tahsin"><div class="hf-row"><span>Tahsin · ${t.quran ? "lulus Iqro', membaca Al-Qur'an" : "membaca Iqro'"}</span><b>${t.quran ? (t.ket || "Al-Qur'an") : t.jilid ? `Iqro' ${t.jilid} · hal. ${t.hal || 0}/${L.IQRA_HAL}` : "Belum diatur"}</b></div>
      <${JalurIqra} t=${t} kecil=${true} /></div>` : null}
    <div class="hf-target"><div class="hf-row"><span>Target hafalan baru semester ini</span><b>${angka(c.juz, 2)} / ${c.target} juz</b></div>
      <div class="hf-bar emas"><i style=${`width:${Math.max(c.pct, c.juz > 0 ? 3 : 0)}%`}></i></div>
      <small class=${"hf-ket" + (c.tercapai ? " ok" : "")}>${c.tercapai ? "Alhamdulillah, target semester tercapai" : `Kurang ${angka(c.kurang)} juz lagi untuk mencapai target`}</small></div>
  </div>`;
}
// v5.27: Beranda wali — satu kartu hafalan putih yang menyatu dengan kepala hijau (tanggal di dalam kartu),
// pintasan bulat, pita waktu sholat ringkas, lalu kabar hari ini & bulan ini. Kabar Pondok & Story pindah ke tab Kabar.
function KartuHafalanWali({ s, h, c, t, tanpaTgl, diam }) {
  if (t && !t.quran && h.jumlah === 0) return html`<${KartuTahsinUtama} h=${h} c=${c} t=${t} />`;
  const T = L.today(), hj = L.fmtHijriah(T), R = 44, K = 2 * Math.PI * R, persen = Math.min(1, h.jumlah / 30), hal = Math.floor(h.baris / 15);
  const halTotal = Math.max(1, Math.round(h.total / 15)), pAktif = h.khatam ? 100 : Math.min(100, Math.round((h.baris / h.total) * 100)), pTarget = Math.min(100, Math.round((c.pct || 0)));
  // v5.86: kartu ini tampil di tab Hafalan (diam = tidak bisa diketuk)
  const Tag = diam ? "div" : "button", aksi = diam ? {} : { type: "button", onClick: () => nav.setTab("hafalan"), "aria-label": "Buka rincian hafalan ananda" };
  return html`<${Tag} class="khw" ...${aksi}>
    ${tanpaTgl ? null : html`<span class="ks-tgl"><b>${L.fmtMasehi(T)}</b>${hj ? html`<em>${hj}</em>` : null}</span><span class="ks-garis"></span>`}
    <span class="khw-atas">
      <span class="khw-ring" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r=${R} class="khw-trk" /><circle cx="50" cy="50" r=${R} class="khw-val" stroke-dasharray=${`${K * persen} ${K}`} transform="rotate(-90 50 50)" /></svg><b>${angka(h.jumlah)}</b><small>/30 juz</small></span>
      <span class="khw-t"><small>Total hafalan ${s.panggilan || s.nama.split(" ")[0]}</small>
        <b class="khw-big">${h.khatam ? "Khatam 30 juz" : html`${h.selesai.length} juz${hal ? html` <i>${hal} hal.</i>` : null}`}</b>
        ${h.khatam ? null : html`<span class="khw-pos">Sedang menghafal <b>Juz ${h.aktif}</b> · ${WL.posisiSurah(h).replace(/^Surah /, "")}</span>`}</span></span>
    ${h.khatam ? null : html`<span class="khw-bar"><span><small>Juz ${h.aktif}</small><b>${hal}/${halTotal} hal.</b></span><i><u style=${`transform:scaleX(${pAktif / 100})`}></u></i></span>`}
    <span class="khw-bar emas"><span><small>Target semester</small><b>${angka(c.juz || 0)}/${c.target || 2} juz</b></span><i><u style=${`transform:scaleX(${pTarget / 100})`}></u></i></span>
    ${t ? html`<span class="khw-tahsin">Tahsin: <b>${t.quran ? (t.ket || "Al-Qur'an") : t.jilid ? `Iqro' ${t.jilid} · hal. ${t.hal || 0}` : "belum diatur"}</b></span>` : null}
  </${Tag}>`;
}
function PitaSholat() {
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i); }, []);
  const st = SH.statusSholat(), d = Math.max(0, Math.round(st.sisa)), j = Math.floor(d / 3600), m = Math.floor(d / 60) % 60, dt = d % 60;
  return html`<button type="button" class="pita-sh" onClick=${() => nav.go("sholat")}><span class="pita-ic"><${Icon} n="moon" s=${18} /></span>
    <span class="pita-t"><small>Menuju ${st.nx}${st.besok ? " · besok" : ""}</small><b>${st.jamNx.replace(":", ".")} ${st.zona}</b></span>
    <span class="pita-cd">${String(j).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(dt).padStart(2, "0")}</span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>`;
}
// v9.37: menu Kuis Islami ditambahkan; urutan bawaan di bawah, tiap wali bisa mengaturnya sendiri (Lainnya → Atur)
export const PINTAS_WALI = () => [["quranI", "Al-Qur'an", "teal", () => nav.go("quran")], ["pintu", "Izin", "orange", () => nav.go("waliIzin")], ["bintang", "Games Islami", "gold", () => nav.go("kuis")], ["doaI", "Dzikir & Doa", "teal", () => nav.go("dzikir")], ["tajwidI", "Tajwid", "teal", () => nav.go("tajwid")], ["maktabahI", "Kitab", "teal", () => nav.go("fiqih")], ...(infaqTampil() ? [["hati", "Infaq", "coral", () => nav.go("infaq")]] : []), ["kamusI", "Kamus Bahasa", "coral", () => nav.go("kamusBahasa")], ["jamI", "Jadwal Sholat", "teal", () => nav.go("sholat")], ["tafsirI", "Tafsir", "teal", () => nav.go("tafsir")], ["artikelI", "Artikel", "teal", () => nav.go("artikel")], ["videoI", "Video", "teal", () => nav.go("video")]];
export function WaliBeranda() {
  useApp();
  const s = L.santriById(nav.user.id);
  // v8.99: tepat di bawah Menu = kartu ananda (nama, hafalan, ringkasan bulan ini)
  const ananda = S.ready ? html`<${WL.KartuAnanda} s=${s} />` : html`<div class="ka"><${Kerangka} n=${2} /></div>`;
  const ai = html`${aiAda() ? html`<button type="button" class="wl-peng lap-wl ai-wl" onClick=${() => nav.go("asisten")}><span class="wl-ic"><${Icon} n="sparkle" s=${18} /></span><span class="wl-kt"><small>Tanya perkembangan ananda kapan saja</small><b>Asisten AI</b></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>` : null}
      <${KartuAI} judul="Ringkasan untuk Ayah/Bunda" tombol="Buat ringkasan perkembangan" ket="AI merangkum perkembangan ananda dari data pondok dalam bahasa yang mudah dipahami." buat=${() => ringkasWali(s)} />`;
  // v5.28: waktu sholat jadi kartu utama (menyatu dengan kepala hijau). v8.16: "Ananda hari ini" dipindah ke tab Ananda (per pekan).
  // Laporan berkala tidak ditampilkan untuk wali (keputusan pengguna); wali melihat rekap di Ananda.
  return html`<${HomeTop} cari tglDiKartu=${true} nama=${s.panggilan || s.nama.split(" ")[0]} bell=${(mulaiKotak(), kotakBelum() || newPeng())} foto=${fotoUser(nav.user)}>
      <${KartuSholat} /></${HomeTop}>
    <div class="wrap wl-wrap bb-isi">
      <${KartuMenu} m=${menuBeranda(null)} /><${KartuInfaq} />
      ${layarLebar() ? html`<${KartuSurvei} s=${s} /><div class="dua-kol"><div>${ananda}<${RB.KartuRingkasWali} s=${s} /><${TD.MomenAnanda} s=${s} /></div><div><${KartuHariIni} /><${KartuKuis} /><${KartuPasang} /><${AjakNotif} /><${AjakSidik} /></div></div>${ai}` : html`
      <div class="bb-grup"><${KartuSurvei} s=${s} />
      ${ananda}
      <${RB.KartuRingkasWali} s=${s} />
      <${TD.MomenAnanda} s=${s} /></div>
      <${Tunda} tinggi=${300}><${KartuHariIni} geser /></${Tunda}>
      <div class="bb-grup"><${KartuKuis} />
      <${KartuPasang} /><${AjakNotif} /><${AjakSidik} />${ai}</div>`}
      <${Tunda} tinggi=${420}><${KajianBeranda} /></${Tunda}>
    </div>${layarLebar() ? null : html`<${KotakTempel} />`}`;
}
export function WaliHafalan() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Hafalan Ananda</h1><p>${s.nama}</p></div></div></div>
    <div class="wrap wl-wrap">${(() => { const t = L.tahsinStatus(s), h = L.hafalan(s);
      // v5.86 (keputusan pengguna): kartu hafalan pindah dari Beranda ke sini, menggantikan Peta Hafalan
      const atas = html`${t && !t.quran && h.jumlah === 0 ? null : html`<div class="khw-luar khw-tab"><${KartuHafalanWali} s=${s} h=${h} c=${L.capaianJuz(s)} t=${null} tanpaTgl=${true} diam=${true} /></div>`}${t ? html`<${TahsinCard} s=${s} />` : null}`;
      const sisi = html`<${SimakRumah} s=${s} /><${LencanaAnanda} s=${s} /><${WL.Istilah} />`, catat = html`<${WL.LinimasaSetoran} s=${s} />`;
      return layarLebar() ? html`<div class="dua-kol"><div>${atas}${sisi}</div><div>${catat}</div></div>` : html`${atas}${catat}${sisi}`; })()}</div>`;
}
export function WaliAnanda() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Perkembangan Ananda</h1><p>${s.nama} · Kelas ${s.kelas}</p></div></div></div>
    <div class=${layarLebar() ? "wrap dua-kol wa-kol" : ""}><div class="wrap wl-wrap wl-pekan">${S.ready ? html`<${WL.AnandaPekanIni} s=${s} /><${KartuTema} s=${s} /><${PrestasiWali} s=${s} />` : html`<div class="card"><${Kerangka} n=${3} /></div>`}</div>
    <${RK.RekapWaliIsi} s=${s} /></div>`;
}
export function WaliIzin() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<${SubHeader} title="Izin & Kedisiplinan" sub=${s.nama} />
    <div class="wrap wl-wrap"><${CekSehatWali} s=${s} /><${WL.IzinWali} s=${s} /></div>`;
}
