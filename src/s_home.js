import * as RK from "./s_rekap.js";
import * as RB from "./ringkas_bulan.js";
import * as KJ from "./kunjungan.js";
import { TIM_IT } from "./libur.js";
import { useRef, useState, useEffect, useLayoutEffect } from "preact/hooks";
import { createPortal } from "preact/compat";
import { html, nav, useApp, Icon, Kerangka, Tile, Card, TahanKembali, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, SearchBox, Logo, Confirm, PassInput, SubHeader, TILE } from "./ui.js";
import { fbSiap, fbLupa, pesanAuth } from "./cloud.js";
import { S, all, get, put, resetAll, toast, ONLINE } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import * as KH from "./s_khidmah.js";
import * as TSH from "./s_tahsin.js";
import * as WA from "./s_wa.js";
import * as WL from "./s_wali.js";
import { kumpulRiwayat, entriRiwayat, KoreksiSheet } from "./s_koreksi.js";
import { me, FotoAv, FotoLihat, fotoUser, fotoSantri, layarLebar } from "./common.js";
import { Baris } from "./s_akun.js";
import { HafalanCard, RiwayatSetoran, KehadiranCard, CatatanCard } from "./s_santri.js";
import { slotStatus } from "./s_kurikulum.js";
import { VERSI } from "./s_system.js";
import { tabStaf } from "./tab_peran.js";
import { KartuAI, ringkasWali } from "./s_ai.js";
import { KartuAsisten } from "./s_asisten.js";
import { Ikon, WARNA, adaIkon } from "./ikon.js";
import { SURAH } from "./quran_meta.js";
import { pasangHuruf } from "./quran.js";
import { LOGO } from "./data.js";
import { APP_LOGO } from "./logo_app.js";
import { HeroGeser } from "./beranda_geser.js";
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
import { AjakNotif, statusPush, kotakBelum, mulaiKotak } from "./notif.js";
import { KartuPasang, bisaPasang, pasang } from "./pasang.js";
import { bolehLaporan, belumDibaca } from "./laporan.js";
const PrivasiIsi = () => html`<div class="prose" dangerouslySetInnerHTML=${{ __html: PRIVASI_HTML }}></div>`;

// ---------------- lupa kata sandi (lewat email pemulihan) ----------------
const samarkan = e => e.replace(/^(.{2})[^@]*(@.*)$/, (m, a, b) => a + "•••" + b);
function LupaSandi({ awal, onClose }) {
  const [v, setV] = useState(awal || ""); const [busy, setBusy] = useState(false); const [hasil, setHasil] = useState(null); const [err, setErr] = useState("");
  const kirim = async () => {
    setErr(""); const x = v.trim().toLowerCase(); if (!x) return setErr("Isi username atau email.");
    if (ONLINE()) return setErr("Demi keamanan, kata sandi direset oleh Admin pondok. Hubungi Admin; sandi akan dikembalikan ke nama panggilan + 123, lalu ganti sendiri di Akun → Keamanan.");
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
      <p class="small mt8">Wali santri: masuk dengan NIS ananda, kata sandinya nama panggilan + tanggal lahir (contoh: fulan010112). Bila lupa, tanyakan ke wali asrama.</p>`}</${Sheet}>`;
}

// ---------------- login ----------------
// v6.7 (keputusan pengguna): SATU portal masuk. Kolom pertama = username (ustadz/staf) atau NIS (wali santri, angka saja).
// Wali/santri: kata sandi = nama panggilan + tanggal lahir (DDMMYY). Kode akses lama tanpa kata sandi tetap diterima.
// Tampilan: foto gedung pondok + cahaya pagi + burung terbang (tanpa ornamen berputar), layar terkunci (tidak bisa digeser).
const LOCK = { fails: 0, until: 0 };
const BURUNG = [[0, 16, 1, 26], [3.5, 26, .8, 30], [7, 11, .65, 34], [12, 21, .9, 28], [15.5, 31, .7, 32]]; // [jeda dtk, posisi atas %, skala, lama terbang dtk]
const SAPA = ["Assalamu'alaikum", "Ahlan wa sahlan", "Selamat datang"];
const jenisMasuk = (u, p) => { const x = u.trim(); if (!x) return ""; if (/^\d+$/.test(x)) return "nis"; if (!p && /[a-z]\d{6}/i.test(x)) return "kode"; return "staf"; };
export function Login() {
  useApp();
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState(""); const [demo, setDemo] = useState(false); const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false); const [lupa, setLupa] = useState(false); const [priv, setPriv] = useState(false); const [ketik, setKetik] = useState(false); const [goyang, setGoyang] = useState(0);
  useEffect(() => { document.documentElement.classList.add("lg3-kunci"); return () => document.documentElement.classList.remove("lg3-kunci"); }, []);
  const jenis = jenisMasuk(u, p);
  const kunciCek = () => { if (LOCK.until > Date.now()) { setErr(`Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((LOCK.until - Date.now()) / 1000)} detik.`); return true; } return false; };
  const gagal = e => { setGoyang(g => g + 1); LOCK.fails++; if (LOCK.fails >= 5) { LOCK.fails = 0; LOCK.until = Date.now() + 60000; setErr("5 kali salah. Demi keamanan, coba lagi 60 detik lagi."); } else setErr(e); };
  const selesai = r => { LOCK.fails = 0; setErr(""); nav.setUser(r, { splash: true }); };
  const masukWali = async kk => { if (kunciCek()) return; setBusy(true); const r = await L.loginWali(kk); setBusy(false); if (r.err) return gagal(r.err); selesai(r); };
  const masuk = async () => {
    const j = jenisMasuk(u, p);
    if (j === "kode") return masukWali(u);
    if (!u.trim() || !p) { gagal(j === "nis" ? "Isi NIS dan kata sandi." : "Isi username dan kata sandi."); return; }
    if (kunciCek()) return;
    setBusy(true); const r = j === "nis" ? await L.loginNis(u, p) : await L.login(u, p); setBusy(false);
    if (r.err) return gagal(r.err); selesai(r);
  };
  const walis = L.santriList().filter(s => s.nama.toLowerCase().includes(q.toLowerCase()) || String(s.wali || L.kodeAkses(s) || "").includes(q.toLowerCase())).slice(0, 40);
  return html`<div class=${"login lg3" + (ketik ? " ketik" : "")}>
    <div class="l3-hero" aria-hidden="true">
      <img class="l3-foto" src=${HERO_GEDUNG} alt="" />
      <i class="l3-pagi"></i><i class="l3-tirai"></i>
      ${BURUNG.map(([d, y, k], i) => html`<svg class="l3-burung" key=${i} viewBox="0 0 40 16" style=${`--d:${d}s;--y:${y}%;--k:${k};--t:${BURUNG[i][3]}s`}><path d="M1 9 Q 10 1 20 9 Q 30 1 39 9" /></svg>`)}
    </div>
    <div class="l3-merek"><${Logo} s=${84} /><h1 class="sr-only">MuawanahQu</h1>
      <p class="l3-sapa" aria-hidden="true">${SAPA.map((t, i) => html`<span key=${i} style=${`--i:${i}`}>${t}</span>`)}</p>
      <p class="l3-nama">Kampung Qur'an Al Muawanah</p></div>
    <form class=${"l3-form" + (goyang ? (goyang % 2 ? " goyang1" : " goyang2") : "")} onSubmit=${e => { e.preventDefault(); masuk(); }} onFocusIn=${e => { if (e.target.tagName === "INPUT") setKetik(true); }} onFocusOut=${e => { if (!(e.relatedTarget && e.relatedTarget.tagName === "INPUT")) setKetik(false); }}>
      <label class="l3-isi"><${Icon} n="user" s=${19} /><input class="in" aria-label="Username atau NIS" autocomplete="username" autocapitalize="none" spellcheck="false" value=${u} placeholder="Username atau NIS" onInput=${e => { setU(e.target.value); setErr(""); }} />
        ${jenis === "nis" || jenis === "kode" ? html`<em class="l3-tanda" key=${jenis}>Wali santri</em>` : jenis === "staf" ? html`<em class="l3-tanda staf" key=${jenis}>Ustadz</em>` : null}</label>
      <div class="l3-isi sandi"><${Icon} n="lock" s=${19} /><${PassInput} value=${p} placeholder=${jenis === "nis" ? "Panggilan + tgl lahir" : jenis === "kode" ? "Tidak perlu diisi" : "Kata sandi"} onInput=${e => { setP(e.target.value); setErr(""); }} /></div>
      ${err ? html`<div class="note red"><${Icon} n="alert" s=${18} />${err}</div>` : null}
      <button type="submit" class="l3-masuk" disabled=${busy}><span>${busy ? "Memeriksa…" : "Masuk"}</span>${busy ? html`<i class="l3-putar"></i>` : html`<${Icon} n="right" s=${20} w=${2.4} />`}</button>
      <button type="button" class="l3-tamu" onClick=${() => nav.setUser({ kind: "tamu", id: "tamu" })}>Masuk sebagai tamu</button>
      <div class="l3-bawah"><button type="button" class="link" onClick=${() => setLupa(true)}>Lupa kata sandi?</button>
        ${!ONLINE() ? html`<button type="button" class="link" onClick=${() => setDemo(true)}>Lihat semua akun demo</button>` : null}</div></form>
    <p class="l3-kaki">MuawanahQu ${VERSI} · ${TIM_IT.label}${S.mode !== "db" ? " · mode uji" : ""} · <button type="button" class="link" onClick=${() => setPriv(true)}>Kebijakan Privasi</button>${S.cloudErr ? html`<br /><small style="color:#B3261E">Database: ${S.cloudErr}</small>` : null}</p>
    ${lupa ? html`<${LupaSandi} awal=${jenis === "staf" ? u : ""} onClose=${() => setLupa(false)} />` : null}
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
  add("quranI", "Al-Qur'an", "teal", () => nav.go("quran"));
  add("doaI", "Dzikir & Doa", "teal", () => nav.go("dzikir"));
  add("jamI", "Jadwal Sholat", "teal", () => nav.go("sholat"));
  if (hq || (st.ajar || []).length) add("calendar", "Jadwal Mengajar", "blue", () => nav.go("jadwalSaya"));
  if (r.includes("yayasan") && !r.includes("mudir")) {
    add("bookopen", "Tahfidz", "emerald", () => nav.go("yyTahfidz")); add("calendar", "Kurikulum", "orange", () => nav.go("yyKurikulum"));
    add("shield", "Kesantrian", "coral", () => nav.go("yyKesantrian")); add("users", "Ustadz & Guru", "blue", () => nav.go("yySdm"));
  }
  if (r.includes("mudir")) {
    const mp = L.mudirPondok(st), pk = mp.length === 1 ? mp[0] : "all";
    const luar = L.izinAktif().filter(i => { const s = L.santriById(i.santri); return s && mp.includes(L.pondokOfSantri(s)); }).length;
    add("users", "Pantauan Santri", "coral", () => nav.go("pantauan"), luar || null);
    add("bookopen", "Tahfidz", "emerald", () => nav.go("pengelolaan", { ro: true })); add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum", { ro: true }));
    add("shield", "Kesantrian", "coral", () => nav.go("kesantrian", { pondok: pk })); add("award", "Rapor", "gold", () => nav.go("raporList"));
    add("clipboard", "Ceklis Musyrif", "emerald", () => nav.go("rekapKhidmah", { pondok: pk }));
  }
  if (r.includes("wadir_tahfidz")) add("award", "Ujian Iqro'", "gold", () => nav.go("ujianIqra"), TSH.siapUjianSemua().length || null);
  if (r.includes("wadir_tahfidz")) { add("sliders", "Pengelolaan Tahfidz", "emerald", () => nav.go("pengelolaan")); add("award", "Rapor", "gold", () => nav.go("raporList")); }
  if (r.includes("wadir_kurikulum")) add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum"));
  if (r.includes("wadir_kesantrian")) add("shield", "Kesantrian", "coral", () => nav.go("kesantrian"), L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok).length || null);
  if (r.includes("admin")) { add("grid", "Data Master", "slate", () => nav.go("dataMaster")); add("users", "Daftar Akun", "teal", () => nav.go("daftarAkun")); add("image", "Tampilan Beranda", "purple", () => nav.go("berandaAtur")); add("alert", "Laporan Galat", "coral", () => nav.go("laporanGalat")); }
  if (r.includes("guru_tahfidz") && hq) {
    const belum = L.adaHalaqah() && !L.khususManzil() ? L.santriHalaqah(hq.id).filter(s => !L.kunci(s).sudah).length : 0;
    add("bookopen", r.includes("mudir") || r.includes("wadir_tahfidz") ? "Halaqah Saya" : "Tahfidz", "emerald", () => nav.go("tahfidz"), belum || null);
  }
  if (r.includes("musyrif") && a) {
    const ids = new Set(L.santriAsrama(a.id).map(s => s.id));
    // Mutaba'ah & Ceklis Musyrif ada di dalam Asrama Saya; lencana = tugas ceklis yang belum + izin aktif
    const kh = KH.hasilKhidmah(st.id, L.today()), sisaCeklis = L.hariAktif(L.today(), "mutabaah", a.pondok) && kh.pct < 100 ? kh.units.length - kh.selesai.size : 0;
    add("home", "Asrama Saya", "coral", () => nav.go("asramaSaya"), (sisaCeklis + (!r.includes("wadir_kesantrian") ? L.izinAktif().filter(i => ids.has(i.santri)).length : 0)) || null);
    add("award", "Rapor", "gold", () => nav.go("raporList"));
  }
  if (r.some(x => ["mudir", "admin", "wadir_kurikulum", "yayasan"].includes(x))) add("cal2", "Kalender", "pink", () => nav.go("kalender"));
  if (r.some(x => x !== "admin")) add("grafik", "Laporan", "indigo", () => nav.go("laporan"), belumDibaca().length || null);
  if (aiAda()) add("obrolan", "Asisten AI", "purple", () => nav.go("asisten"));
  add("users", "Tim", "teal", () => nav.go("tim"));
  add("award", "Data Alumni", "indigo", () => nav.go("alumni"));
  add("calendar", "Jadwal Kunjungan", "coral", () => nav.go("kunjungan"));
  add("file", "Dokumen Pondok", "slate", () => nav.go("dokumen"));
  if (r.includes("guru_mapel") && (st.ajar || []).length) add("award", "Rapor", "gold", () => nav.go("raporList")); // v5.88: rapor santri kelas yang diajar
  if (r.includes("guru_mapel")) [...new Set(st.ajar.map(([m]) => m))].forEach(m => add("layers", "Mapel " + L.mapelById(m).nama.replace("Pendidikan ", "").replace("Bahasa ", "B. "), MAPEL_COLOR[m], () => nav.go("mapel", { mapel: m })));
  return t;
}

function Summary({ st }) {
  const r = st.roles, tgl = L.today(), sesi = L.sesiNow(), hari = L.hariIni();
  // Satu format tanggal untuk seluruh jenis akun dan seluruh cabang ringkasan.
  const tanggalRingkasan = `${L.hariIni()}, ${L.fmtShort(tgl)}`;
  if (yayasanSaja(st)) {
    const ss = L.santriList(); let h = 0, n = 0; all("absenHalaqah").filter(d => d.tanggal === tgl).forEach(d => Object.values(d.status || {}).forEach(v => { n++; if (v === "H") h++; }));
    const luar = L.izinAktif().length;
    return html`<${Card} title="Ringkasan pondok" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Santri" value=${ss.length} sub="Pondok 29 & 21" /><${Stat} label="Hadir halaqah" value=${n ? Math.round((h / n) * 100) + "%" : "—"} sub="hari ini" /><${Stat} label="Di luar pondok" value=${luar} sub="saat ini" tone=${luar ? "gold" : ""} /></div></${Card}>`;
  }
  if (r.includes("mudir")) {
    const mp = L.mudirPondok(st), diP = sid => { const s = L.santriById(sid); return !!s && mp.includes(L.pondokOfSantri(s)); }, ss = L.santriList().filter(s => mp.includes(L.pondokOfSantri(s)));
    const docs = all("absenHalaqah").filter(d => d.tanggal === tgl); let h = 0, n = 0; docs.forEach(d => Object.entries(d.status).forEach(([sid, v]) => { if (!diP(sid)) return; n++; if (v === "H") h++; }));
    const avg = ss.length ? ss.reduce((x, s) => x + L.hafalan(s).jumlah, 0) / ss.length : 0;
    const wk = L.weekStart(tgl), pel = all("bap").filter(b => b.tanggal >= wk && diP(b.santri)).length;
    return html`<${Card} title=${mp.length === 1 ? "Ringkasan Pondok " + mp[0] : "Ringkasan pondok"} right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Hadir halaqah" value=${n ? Math.round((h / n) * 100) + "%" : "—"} sub="hari ini" /><${Stat} label="Rata hafalan" value=${avg.toFixed(1)} sub="juz" /><${Stat} label="Pelanggaran" value=${pel} sub="pekan ini" tone=${pel ? "red" : ""} /></div></${Card}>`;
  }
  if (r.includes("wadir_tahfidz")) {
    const sudah = L.HALAQAH.filter(h => get("absenHalaqah", L.halaqahKey(h.id, tgl, sesi))).length, siap = L.santriList().filter(s => L.hafalan(s).siapTasmi).length;
    return html`<${Card} title="Tahfidz hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Guru sudah absen" value=${`${sudah}/${L.HALAQAH.length}`} tone=${sudah < L.HALAQAH.length ? "gold" : ""} /><${Stat} label="Siap tasmi'" value=${siap} /><${Stat} label="Setoran" value=${all("setoran").filter(x => x.tanggal === tgl).length} sub="hari ini" /></div></${Card}>`;
  }
  if (r.includes("wadir_kurikulum") || r.includes("wadir_kesantrian") || r.includes("admin") || r.includes("guru_tahfidz") || r.includes("guru_mapel")) {
    if (r.includes("wadir_kurikulum")) {
      const sl = L.jadwalAll().filter(j => j.hari === hari), ok = sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length, ko = sl.filter(j => slotStatus(j, tgl)[0] !== "Lengkap").length;
      return html`<${Card} title="Kurikulum hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Terlaksana" value=${`${ok}/${sl.length}`} /><${Stat} label="Jurnal kosong" value=${ko} tone=${ko ? "red" : ""} /><${Stat} label="Guru izin" value=${all("izinGuru").filter(i => i.tanggal === tgl).length} /></div></${Card}>`;
    }
    if (r.includes("wadir_kesantrian")) {
      const iz = L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok);
      return html`<${Card} title=${"Kesantrian Pondok " + st.pondok} right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Izin aktif" value=${iz.length} /><${Stat} label="Belum kembali" value=${iz.filter(L.terlambat).length} tone="red" /><${Stat} label="BAP bulan ini" value=${all("bap").filter(b => (b.tanggal || "").startsWith(tgl.slice(0, 7)) && L.pondokOfSantri(L.santriById(b.santri)) === st.pondok).length} tone="gold" /></div></${Card}>`;
    }
    if (r.includes("admin")) return html`<${Card} title="Data pondok" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Santri" value=${L.santriList().length} /><${Stat} label="Asrama" value=${L.ASRAMA.length} /><${Stat} label="Akun guru" value=${L.STAFF.length} /></div></${Card}>`;
    if (r.includes("guru_tahfidz") && L.halaqahOf(st.id)) {
      const a = L.halaqahOf(st.id), list = L.santriHalaqah(a.id), ab = get("absenHalaqah", L.halaqahKey(a.id, tgl, sesi));
      return html`<${Card} title="Halaqah hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label=${"Absen " + sesi} value=${ab ? "✓" : "Belum"} tone=${ab ? "" : "gold"} /><${Stat} label="Ziyadah" value=${`${list.filter(s => L.ziyadahHari(s.id, tgl).some(x => x.lulus)).length}/${list.length}`} /><${Stat} label="Siap tasmi'" value=${list.filter(s => L.hafalan(s).siapTasmi).length} /></div></${Card}>`;
    }
    const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === hari);
    return html`<${Card} title="Hari ini" right=${html`<small class="sum-date">${tanggalRingkasan}</small>`}><div class="stats"><${Stat} label="Jadwal" value=${sl.length} /><${Stat} label="Absen kelas" value=${`${sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length}/${sl.length}`} /><${Stat} label="Jurnal" value=${`${sl.filter(j => (get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi).length}/${sl.length}`} /></div></${Card}>`;
  }
  return null;
}

function tasksFor(st, pimpinan) {
  const r = st.roles, tgl = L.today(), out = [];
  if (!pimpinan && r.includes("guru_tahfidz") && L.halaqahOf(st.id)) { const a = L.halaqahOf(st.id), l = L.santriHalaqah(a.id); const b = L.adaHalaqah() && !L.khususManzil() ? l.filter(s => !L.kunci(s).sudah).length : 0; const ts = l.filter(s => L.hafalan(s).siapTasmi).length;
    if (b) out.push([`${b} santri belum setor ziyadah`, `Halaqah ${st.pendek} · hari ini`, "coral", () => nav.go("setorList", { jenis: "ziyadah" })]);
    if (ts) out.push([`${ts} santri siap tasmi'`, "Selesai satu juz", "gold", () => nav.go("tasmiList")]); }
  if (!pimpinan && r.includes("guru_mapel")) { const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === L.hariIni() && !(get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi);
    if (sl.length) out.push([`${sl.length} jurnal belum diisi hari ini`, sl.map(j => `${L.mapelById(j.mapel).nama} ${j.kelas}`).join(" · "), "blue", () => nav.go("jurnalPilih", { mapel: sl[0].mapel })]); }
  if (r.includes("wadir_kurikulum") || r.includes("mudir")) { const sl = L.jadwalAll().filter(j => j.hari === L.hariIni() && slotStatus(j, tgl)[0] !== "Lengkap");
    if (sl.length || pimpinan) out.push([sl.length ? `${sl.length} jadwal belum lengkap` : "Jadwal kelas hari ini", sl.length ? "Absen atau jurnal kelas" : "Semua absen & jurnal lengkap", "gold", () => nav.go("kurikulum", { ro: !r.includes("wadir_kurikulum") }), !sl.length]); }
  if (r.includes("wadir_kesantrian") || r.includes("mudir")) { const mp = L.mudirPondok(st) || [], pk = new Set([...mp, ...(r.includes("wadir_kesantrian") ? [st.pondok] : [])]);
    const l = L.izinAktif().filter(i => { const s = L.santriById(i.santri); return L.terlambat(i) && s && pk.has(L.pondokOfSantri(s)); });
    if (l.length || pimpinan) out.push([l.length ? `${l.length} santri belum kembali` : "Izin santri", l.length ? "Izin melewati batas waktu" : "Tidak ada yang terlambat kembali", "coral", () => (r.includes("mudir") ? nav.go("pantauan") : nav.go("kesantrian", { pondok: st.pondok })), !l.length]); }
  if ((r.includes("wadir_tahfidz") || r.includes("mudir")) && L.adaHalaqah(tgl)) { const sesi = L.sesiNow(); const bl = L.HALAQAH.filter(h => !get("absenHalaqah", L.halaqahKey(h.id, tgl, sesi)));
    if (bl.length || pimpinan) out.push([bl.length ? `${bl.length} guru tahfidz belum absen ${sesi}` : `Absen halaqah ${sesi}`, bl.slice(0, 3).map(h => (L.staffById(h.guru) || {}).pendek).join(" · ") + (bl.length > 3 ? " …" : "") || "Semua guru sudah absen", "coral", () => nav.go("kinerjaTahfidz"), !bl.length]); }
  return pimpinan ? out : out.slice(0, 3);
}

// v6.9 Tugas hari ini (keputusan pengguna): daftar centang per akun — selesai otomatis dari data yang sudah diisi.
// Item: { t, s, jam ("05.15"), ok (selesai), go, info (bukan tugas wajib, tanpa centang) }
const keMenit = j => { const m = String(j || "").match(/(\d{1,2})[.:](\d{2})/); return m ? +m[1] * 60 + +m[2] : 9999; };
export function daftarTugas(st) {
  const r = st.roles || [], tgl = L.today(), out = [], jamH = L.setelan().jamHalaqah || {};
  const hq = r.includes("guru_tahfidz") && L.halaqahOf(st.id);
  if (hq) {
    const l = L.santriHalaqah(hq.id), sesi = L.sesiAktif(tgl, hq.pondok);
    sesi.forEach(se => out.push({ t: `Absen halaqah ${se}`, s: `${l.length} santri`, jam: jamH[se], ok: !!get("absenHalaqah", L.halaqahKey(hq.id, tgl, se)), go: () => nav.go("absenHalaqah", { sesi: se }) }));
    if (sesi.length && !L.khususManzil()) { const b = l.filter(x => !L.kunci(x).sudah).length;
      out.push({ t: "Setoran ziyadah", s: b ? `${l.length - b} dari ${l.length} santri sudah setor` : `Semua ${l.length} santri sudah setor`, jam: jamH.Dhuha, ok: !b, go: () => nav.go("setorList", { jenis: "ziyadah" }) }); }
    const ts = l.filter(x => L.hafalan(x).siapTasmi).length;
    if (ts) out.push({ t: `${ts} santri siap tasmi'`, s: "Selesai satu juz", info: true, jam: "99.99", go: () => nav.go("tasmiList") });
  }
  if (r.includes("guru_mapel")) L.jadwalHari(tgl).filter(j => j.guru === st.id).forEach(j => { const jm = L.jamById(j.jam) || {}, stt = slotStatus(j, tgl)[0];
    out.push({ t: `${L.mapelById(j.mapel).nama} ${j.kelas}`, s: stt === "Lengkap" ? "Absen & jurnal terisi" : stt, jam: jm.mulai, ok: stt === "Lengkap", go: () => nav.go("absenKelas", { jid: j.id, kelas: j.kelas, mapel: j.mapel }) }); });
  const a = L.asramaOf(st.id);
  if (a && !L.liburMutabaah(tgl, a.pondok)) { const l = L.santriAsrama(a.id), belum = l.filter(x => !get("mutabaah", L.mutKey(x.id, tgl)) && !L.alasanTidakDinilai(x.id, tgl)).length;
    out.push({ t: "Mutaba'ah santri", s: belum ? `${l.length - belum} dari ${l.length} santri terisi` : `Semua ${l.length} santri terisi`, jam: L.setelan().jamMutabaah, ok: !belum, go: () => nav.go("mutabaah", { tgl }) });
    out.push({ t: "Ceklis musyrif", s: `Asrama ${a.nama}`, jam: "21.00", ok: !!get("khidmah", KH.khKey(st.id, tgl)), go: () => nav.go("khidmah") }); }
  // pimpinan: yang perlu dipantau (tetap seperti kartu lama), selesai bila tidak ada lagi
  tasksFor(st, true).forEach(([t, sub, , go, ok]) => out.push({ t, s: sub, ok, go, jam: "98.00" }));
  return out.sort((x, y) => keMenit(x.jam) - keMenit(y.jam));
}
function KartuTugas({ st }) {
  if (!S.ready) return html`<section class="tg-kartu"><div class="tg-kepala"><b>Tugas hari ini</b></div><${Kerangka} n=${3} /></section>`;
  const l = daftarTugas(st), wajib = l.filter(x => !x.info), n = wajib.filter(x => x.ok).length, [buka, setBuka] = useState(false);
  if (!l.length) return null;
  // yang belum selesai didahulukan agar 4 baris pertama selalu berisi pekerjaan yang tersisa
  const urut = [...l.filter(x => !x.ok), ...l.filter(x => x.ok)], tampil = buka ? urut : urut.slice(0, 4);
  const semua = wajib.length && n === wajib.length, w = L.sekarangWib(), kini = w.getHours() * 60 + w.getMinutes();
  return html`<section class=${"tg-kartu" + (semua ? " beres" : "")} aria-label="Tugas hari ini">
    <div class="tg-kepala"><b>${semua ? "Tugas hari ini beres" : "Tugas hari ini"}</b><span>${n} dari ${wajib.length} selesai</span></div>
    <div class="tg-bilah" aria-hidden="true">${wajib.map(x => html`<i class=${x.ok ? "ok" : ""}></i>`)}</div>
    <ul class="tg-list">${tampil.map(x => html`<li><button type="button" class=${"tg-row" + (x.ok ? " ok" : "") + (x.info ? " info" : "")} onClick=${x.go}>
      <span class="tg-cek" aria-hidden="true">${x.info ? html`<${Icon} n="star" s=${14} w=${2.4} />` : x.ok ? html`<${Icon} n="check" s=${15} w=${3} />` : null}</span>
      <span class="tg-t"><b>${x.t}</b><small>${x.s}</small></span>
      ${x.jam && keMenit(x.jam) < 1440 ? html`<span class=${"tg-jam" + (!x.ok && !x.info && keMenit(x.jam) <= kini ? " lewat" : "")}>${x.jam}</span>` : null}<span class="sr-only">${x.info ? "" : x.ok ? "Selesai" : "Belum"}</span></button></li>`)}</ul>
    ${urut.length > 4 ? html`<button type="button" class="tg-lagi" aria-expanded=${buka} onClick=${() => setBuka(!buka)}>${buka ? "Ringkas" : `Lihat semua (${urut.length})`}<${Icon} n=${buka ? "up" : "down"} s=${15} /></button>` : null}</section>`;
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
export function HomeTop({ nama, sub, bell, foto, children, cls, tglDiKartu, tanpaBell }) {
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
  return html`<div class="ht-pin" ref=${pinRef}><header class=${"ht ht-geser" + (tglDiKartu ? " ht-setengah" : "")}><${HeroGeser} /><div class="ht-ruang" aria-hidden="true"></div><div class=${"ht-row ht-tetap" + (lekat ? " lekat" : "")}><span class="ht-logo applogo"><img src=${APP_LOGO} alt="Logo MuawanahQu" /></span>
      <div class="ht-hi"><small>Assalamu'alaikum</small><b>${nama}</b></div>
      ${tanpaBell ? null : html`<button class="ht-btn ab-btn" aria-label=${bell ? "Notifikasi, " + bell + " baru" : "Notifikasi"} onClick=${() => nav.go("kotakNotif")}><${Icon} n="bell" s=${23} w=${2.2} />${bell ? html`<b>${bell}</b>` : null}</button>`}</div>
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
// v5.86: libur khusus satu pondok hanya tampil untuk akun pondok itu (wali: pondok ananda; staf: pondok tempat bertugas;
// Admin/Mudir umum/Yayasan/staf tanpa pondok: semua). Label "Pondok 21" bila liburnya khusus.
function pondokSaya() {
  if (nav.user && nav.user.kind === "wali") { const s = L.santriById(nav.user.id); return s ? [L.pondokOfSantri(s)] : ["29", "21"]; }
  const st = me(), r = (st && st.roles) || [], umum = r.includes("admin") || r.includes("yayasan") || (r.includes("mudir") && !st.mudirPondok) || r.some(x => ["wadir_tahfidz", "wadir_kurikulum"].includes(x));
  const p = umum ? [] : L.pondokStaff(st); return p.length ? p : ["29", "21"];
}
function InfoLibur() {
  const T = L.today(), B = L.addDays(T, 1), teks = l => (l.jenis === "atur" ? L.teksLiburSebagian(l) : l.jenis === "kbm" ? "KBM mapel libur" : l.jenis === "nasional" || l.jenis === "cuti" ? "Libur nasional" : "Semua kegiatan libur");
  const ps = pondokSaya(), saring = d => L.liburPada(d, "*").filter(l => !l.pondok || ps.includes(l.pondok));
  // libur yang sama (rentang beberapa hari) cukup satu baris: "Hari ini & besok"
  const hi = saring(T), be = saring(B), kunci = l => l.id || (l.nama + "|" + teks(l)), kHi = new Set(hi.map(kunci));
  const baris = [...hi.map(l => [be.some(b => kunci(b) === kunci(l)) ? "Hari ini & besok" : "Hari ini", l]), ...be.filter(l => !kHi.has(kunci(l))).map(l => ["Besok", l])];
  if (!baris.length) return null;
  return html`<div class="info-libur">${baris.slice(0, 3).map(([k, l]) => html`<div class="il-row"><span class="il-ic"><${Icon} n="calendar" s=${17} /></span><span class="il-t"><small>${k}${l.pondok ? ` · Pondok ${l.pondok}` : ""} · ${l.nama}</small><b>${teks(l)}</b></span></div>`)}</div>`;
}
// ---------- menu Beranda (v5.24): 8 menu pilihan pengguna dengan urutan yang ia atur sendiri (tidak berubah otomatis) ----------
// Semua menu lain dibuka lewat tombol "Atur" (layar Semua Menu). Disimpan di HP per akun.
// v6.28 (keputusan pengguna): di HP menu pelengkap dikelompokkan jadi FOLDER (ketuk → lembar berisi menunya).
// Akun pengisi: menu kerja harian tetap berdiri sendiri. Akun pemantau (Mudir, Yayasan): rekap bidang masuk folder "Rekap".
// PC tidak memakai folder (semua menu terbuka). Folder berisi < 2 menu tidak dibuat.
const MENU_UTAMA_MAKS = 8, kunciMenu = () => "mq:menu-utama:" + ((nav.user && nav.user.id) || "akun");
const GANTI_NAMA = { Dzikir: "Dzikir & Doa" }; // nama menu lama yang sudah tersimpan di HP → nama baru
// simpanan: v2 = { v: 2, l: [...] }; larik lama (sebelum folder) dipindah: menu yang kini di folder → folder-nya
const bacaMenuUtama = () => { try { const v = JSON.parse(localStorage.getItem(kunciMenu()) || "null"); if (v && v.v === 2 && Array.isArray(v.l)) return { l: v.l, lama: false };
  return Array.isArray(v) ? { l: v.map(l => GANTI_NAMA[l] || l), lama: true } : null; } catch (e) { return null; } };
const simpanMenuUtama = l => { try { localStorage.setItem(kunciMenu(), JSON.stringify({ v: 2, l })); } catch (e) { } };
const TAB_MENU = { "Jadwal Mengajar": "jadwal", Tim: "tim", Kalender: "kalender", "Daftar Akun": "daftarAkun", "Data Master": "dataMaster" };
export const KET_MENU = { "Al-Qur'an": "Mushaf, murottal, dan tajwid", "Dzikir & Doa": "Wirid, doa harian, dan hadits", "Jadwal Sholat": "Waktu sholat hari ini",
  Kalender: "Libur dan jadwal khusus", "Jadwal Kunjungan": "Jadwal wali menjenguk santri", "Jadwal Mengajar": "Halaqah dan kelas Anda", Tim: "Daftar ustadz per jabatan",
  "Data Alumni": "Lulusan pondok", "Dokumen Pondok": "Aturan, SOP, dan surat pondok", Tahfidz: "Evaluasi hafalan dan halaqah", Kurikulum: "KBM, jurnal, dan nilai",
  Kesantrian: "Mutaba'ah, izin, dan pelanggaran", "Ceklis Musyrif": "Tugas harian wali asrama", "Ustadz & Guru": "Kinerja ustadz", "Tampilan Beranda": "Foto, poster, dan video Beranda",
  "Laporan Galat": "Kendala aplikasi dari HP" };
function defFolder(st, semua) {
  const r = st.roles || [], ada = l => semua.some(t => t.label === l), punyaKal = ada("Kalender"), F = [];
  if (r.includes("mudir")) F.push(["rekap", "Rekap", "grafik", "indigo", ["Tahfidz", ...(r.includes("wadir_kurikulum") ? [] : ["Kurikulum"]), ...(r.includes("wadir_kesantrian") ? [] : ["Kesantrian"]), "Ceklis Musyrif"]]);
  else if (r.includes("yayasan")) F.push(["rekap", "Rekap", "grafik", "indigo", ["Tahfidz", "Kurikulum", "Kesantrian", "Ustadz & Guru"]]);
  if (r.includes("admin")) F.push(["atur", "Pengaturan", "sliders", "slate", ["Tampilan Beranda", "Laporan Galat"]]);
  F.push(["ibadah", "Ibadah", "quranI", "teal", ["Al-Qur'an", "Dzikir & Doa", "Jadwal Sholat"]]);
  if (punyaKal) F.push(["agenda", "Jadwal & Agenda", "cal2", "pink", ["Jadwal Mengajar", "Kalender", "Jadwal Kunjungan"]]);
  F.push(["pondok", "Pondok", "users", "teal", ["Tim", "Data Alumni", "Dokumen Pondok", ...(punyaKal ? [] : ["Jadwal Kunjungan"])]]);
  return F;
}
// menu tingkat atas: menu berdiri sendiri + folder. Folder "Rekap" di tempat menu pertamanya; folder lain di belakang.
function susunMenu(st, semua) {
  const byL = new Map(semua.map(t => [t.label, t]));
  const folders = defFolder(st, semua).map(([id, label, icon, color, isi]) => ({ id, label, icon, color, folder: true, isi: isi.map(l => byL.get(l)).filter(Boolean) })).filter(f => f.isi.length >= 2);
  folders.forEach(f => { f.badge = f.isi.reduce((a, t) => a + (Number(t.badge) || 0), 0) || null; });
  const dalam = new Map(); folders.forEach(f => f.isi.forEach(t => { if (!dalam.has(t.label)) dalam.set(t.label, f); }));
  const atas = [], rekap = folders.find(f => f.id === "rekap");
  semua.forEach(t => { const f = dalam.get(t.label); if (!f) atas.push(t); else if (f === rekap && !atas.includes(f)) atas.push(f); });
  folders.forEach(f => { if (!atas.includes(f)) atas.push(f); });
  return { atas, folders, dalam };
}
export function menuBeranda(st) {
  const diNav = new Set(tabStaf(st).map(x => x[0])), semua = tilesFor(st).filter(t => !diNav.has(TAB_MENU[t.label]));
  const { atas, folders, dalam } = susunMenu(st, semua), byL = l => atas.find(t => t.label === l) || semua.find(t => t.label === l);
  const sim = bacaMenuUtama(); let lbl = sim ? sim.l : [];
  if (sim && sim.lama) lbl = [...new Set(lbl.map(l => (dalam.get(l) || {}).label || l))]; // pilihan lama: menu di folder → folder-nya
  const pilih = [...new Set(lbl)].map(byL).filter(Boolean);
  const utama = (pilih.length ? pilih : atas).slice(0, MENU_UTAMA_MAKS);
  return { semua, atas, folders, utama, lain: atas.filter(t => !utama.includes(t)) };
}
// ikon folder: kotak berisi 2×2 ikon kecil menu di dalamnya (seperti folder di layar HP)
function IkonFolder({ f, s = 58 }) {
  const mini = Math.round(s * 0.36);
  return html`<span class="fd-grid" style=${`--fd:${s}px`}>${f.isi.slice(0, 4).map(t => { const w = WARNA[t.color] || WARNA.emerald;
    return html`<i style=${`background:${w[2]}`}>${adaIkon(t.icon) ? html`<${Ikon} n=${t.icon} warna=${t.color} s=${mini} />` : html`<${Icon} n=${t.icon} s=${Math.round(mini * 0.78)} c=${w[1]} w=${2.4} />`}</i>`; })}</span>`;
}
function TileFolder({ f, onClick }) {
  return html`<button type="button" class="tile tile-folder" aria-haspopup="dialog" aria-label=${`${f.label}, ${f.isi.length} menu`} onClick=${e => { const ic = e.currentTarget.querySelector(".tile-ic"); onClick(ic ? ic.getBoundingClientRect() : null); }}>
    <span class="tile-ic fd-ic"><${IkonFolder} f=${f} />${f.badge ? html`<b class="badge">${f.badge > 99 ? "99+" : f.badge}</b>` : null}</span><span class="tile-lb">${f.label}</span></button>`;
}
// satu kotak menu: folder → buka folder, menu biasa → buka layarnya. onFolder menerima { f, r } (r = letak kotak folder)
export function TileMenu({ t, onFolder }) {
  return t.folder ? html`<${TileFolder} f=${t} onClick=${r => onFolder({ f: t, r })} />` : html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`;
}
// v6.29 folder gaya iPhone (keputusan pengguna): membesar dari kotaknya di atas Beranda yang tetap terlihat (latar transparan
// digelapkan, TANPA buram), judul besar + kotak menu. Tutup: ketuk area kosong, tombol kembali HP, Esc, atau tarik ke bawah.
const KURVA_FOLDER = "cubic-bezier(.2,.9,.25,1)";
function keKotak(el, r) {
  const b = el.getBoundingClientRect(); if (!r || !b.width) return null;
  const s = Math.max(0.08, r.width / b.width);
  return `translate3d(${(r.left + r.width / 2) - (b.left + b.width / 2)}px,${(r.top + r.height / 2) - (b.top + b.height / 2)}px,0) scale(${s})`;
}
export function FolderBuka({ buka, onClose }) {
  if (!buka) return null;
  return html`<${FolderIsi} key=${buka.f.id} f=${buka.f} r=${buka.r} onClose=${onClose} />`;
}
function FolderIsi({ f, r, onClose }) {
  const latar = useRef(null), isi = useRef(null), seret = useRef(null), sudah = useRef(false);
  const gerakOk = () => { try { return !matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } };
  useLayoutEffect(() => {
    const el = isi.current, lt = latar.current; if (!el || !gerakOk()) return;
    const dari = keKotak(el, r);
    if (dari) el.animate([{ transform: dari, opacity: 0.35 }, { transform: "none", opacity: 1 }], { duration: 400, easing: KURVA_FOLDER });
    lt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "linear" });
  }, []);
  const tutup = (lalu, cepat) => {
    if (sudah.current) return; sudah.current = true; const el = isi.current, lt = latar.current;
    const habis = () => { onClose(); if (lalu) setTimeout(lalu, 40); };
    if (!el || !gerakOk()) return habis();
    const kini = getComputedStyle(el).transform;
    el.style.transition = "none"; el.style.transform = kini === "none" ? "" : kini;
    const ke = cepat ? null : keKotak(el, r);
    const a = el.animate([{ transform: kini === "none" ? "none" : kini, opacity: 1 }, { transform: ke || "scale(.96)", opacity: ke ? 0.2 : 0 }], { duration: cepat ? 140 : 300, easing: "cubic-bezier(.4,.1,.3,1)", fill: "forwards" });
    lt.animate([{ opacity: getComputedStyle(lt).opacity }, { opacity: 0 }], { duration: cepat ? 140 : 280, easing: "linear", fill: "forwards" });
    let s = false; const sekali = () => { if (!s) { s = true; habis(); } }; a.finished.then(sekali, sekali); setTimeout(sekali, 420);
  };
  useEffect(() => { const esc = e => { if (e.key === "Escape") tutup(); }; addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, []);
  // tarik ke bawah: isi folder ikut jari sambil mengecil, latar memudar; dilepas cukup jauh/cepat = tutup, kurang = kembali
  const mulai = e => { if (e.touches.length !== 1) return; seret.current = { y: e.touches[0].clientY, x: e.touches[0].clientX, dy: 0, t: performance.now(), v: 0 }; };
  const gerak = e => { const s = seret.current; if (!s) return; const t = e.touches[0], dy = t.clientY - s.y, dx = t.clientX - s.x, now = performance.now();
    if (!s.jalan) { if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; if (Math.abs(dx) > Math.abs(dy)) { seret.current = null; return; } s.jalan = true; }
    const d = dy > 0 ? dy : -Math.min(36, Math.pow(-dy, 0.72)); s.v = (d - s.dy) / Math.max(1, now - s.t); s.dy = d; s.t = now;
    const el = isi.current; el.style.transition = "none"; el.style.transform = `translate3d(0,${d}px,0) scale(${Math.max(0.82, 1 - Math.max(0, d) / 1400)})`;
    latar.current.style.transition = "none"; latar.current.style.opacity = String(Math.max(0.25, 1 - Math.max(0, d) / 420)); if (e.cancelable) e.preventDefault(); };
  const lepas = () => { const s = seret.current; seret.current = null; if (!s || !s.jalan) return;
    if (s.dy > 90 || (s.v > 0.5 && s.dy > 24)) return tutup();
    const el = isi.current; el.style.transition = "transform .36s cubic-bezier(.3,1.3,.5,1)"; el.style.transform = "translate3d(0,0,0)";
    latar.current.style.transition = "opacity .25s"; latar.current.style.opacity = "1"; };
  const bukaMenu = t => tutup(() => t.go(), true);
  return createPortal(html`<div class="fdb" role="dialog" aria-modal="true" aria-label=${f.label} onTouchStart=${mulai} onTouchMove=${gerak} onTouchEnd=${lepas} onTouchCancel=${lepas}
      onClick=${e => { if (!e.target.closest(".tile")) tutup(); }}>
    <${TahanKembali} onBack=${() => tutup()} />
    <i class="fdb-latar" ref=${latar}></i>
    <div class="fdb-isi" ref=${isi}><h2 class="fdb-judul">${f.label}</h2>
      <div class="tiles fdb-tiles">${f.isi.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${() => bukaMenu(t)} />`)}</div></div></div>`, document.body);
}
const IkonBaris = ({ t }) => { const w = WARNA[t.color] || WARNA.emerald;
  return t.folder ? html`<span class="ma-ic fd-ic kecil"><${IkonFolder} f=${t} s=${40} /></span>`
    : html`<span class="ma-ic" style=${`background:${w[2]}`}>${adaIkon(t.icon) ? html`<${Ikon} n=${t.icon} warna=${t.color} s=${26} />` : html`<${Icon} n=${t.icon} s=${20} c=${w[1]} />`}</span>`; };
export function Beranda() {
  useApp();
  const st = me(), m = menuBeranda(st), badgeLain = m.lain.reduce((a, t) => a + (Number(t.badge) || 0), 0), [folder, setFolder] = useState(null), pc = layarLebar();
  return html`<${HomeTop} nama=${st.pendek || st.nama} bell=${(mulaiKotak(), kotakBelum() || newPeng())} foto=${fotoUser(nav.user)} tglDiKartu=${true}>
      <${KartuSholat} /></${HomeTop}>
    <div class="wrap">
    <${KartuLaporan} />
    <${Card} title="Menu" right=${html`<button type="button" class="home-menu-more" onClick=${() => nav.go("semuaMenu")}><${Icon} n="sliders" s=${14} /> Atur${badgeLain && !pc ? html`<b class="hm-badge">${badgeLain}</b>` : null}</button>`}><div class="tiles">
      ${pc ? m.semua.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`) : m.utama.map(t => html`<${TileMenu} t=${t} onFolder=${setFolder} />`)}</div></${Card}>
    ${/* v6.9: tugas hari ini — di bawah menu (keputusan pengguna) */ html`<${KartuTugas} st=${st} />`}
    <${InfoLibur} />
    <${KartuPasang} /><${AjakNotif} />
    </div><${FolderBuka} buka=${folder} onClose=${() => setFolder(null)} />`;
}
// Layar Semua Menu + Atur: pilih 8 menu Beranda dan geser urutannya (seret pegangan ⋮⋮ atau tombol naik/turun).
export function SemuaMenu({ atur: awal }) {
  useApp();
  const st = me(), m = menuBeranda(st), [atur, setAtur] = useState(!!awal), [urut, setUrut] = useState(() => m.utama.map(t => t.label)), [folder, setFolder] = useState(null), [lihatIsi, setLihatIsi] = useState(false);
  const [seret, setSeret] = useState(null), daftar = useRef(null);
  const byL = l => m.atas.find(t => t.label === l) || m.semua.find(t => t.label === l);
  const lain = m.atas.filter(t => !urut.includes(t.label));
  // menu di dalam folder juga boleh ditaruh sendiri di Beranda
  const isiFolder = m.folders.flatMap(f => f.isi.map(t => [f, t])).filter(([, t]) => !urut.includes(t.label));
  const tambah = l => { if (urut.length >= MENU_UTAMA_MAKS) return toast(`Beranda memuat ${MENU_UTAMA_MAKS} menu. Lepas satu dulu.`, "err"); setUrut([...urut, l]); };
  const lepas = l => setUrut(urut.filter(x => x !== l));
  const geser = (i, d) => { const j = i + d; if (j < 0 || j >= urut.length) return; const n = [...urut]; [n[i], n[j]] = [n[j], n[i]]; setUrut(n); };
  const simpan = () => { if (!urut.length) return toast("Pilih minimal satu menu.", "err"); simpanMenuUtama(urut); toast("Menu Beranda disimpan"); setAtur(false); };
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
  const tiles = l => html`<div class="tiles">${l.map(t => html`<${TileMenu} t=${t} onFolder=${setFolder} />`)}</div>`;
  if (!atur) return html`<${SubHeader} title="Semua Menu" sub="Ketuk menu untuk membuka"
      right=${html`<button type="button" class="menu-atur-btn" onClick=${() => { setUrut(m.utama.map(t => t.label)); setAtur(true); }}><${Icon} n="sliders" s=${15} /> Atur</button>`} />
    <div class="wrap"><${Section} t="Di Beranda" /><div class="card">${tiles(m.utama)}</div>
      ${m.lain.filter(t => !t.folder).length ? html`<${Section} t="Menu lainnya" /><div class="card">${tiles(m.lain.filter(t => !t.folder))}</div>` : null}
      ${m.folders.map(f => html`<${Section} t=${f.label} /><div class="card">${tiles(f.isi)}</div>`)}</div>
    <${FolderBuka} buka=${folder} onClose=${() => setFolder(null)} />`;
  return html`<${SubHeader} title="Atur Menu Beranda" sub=${`${urut.length} dari ${MENU_UTAMA_MAKS} menu · seret untuk mengubah urutan`}
      right=${html`<button type="button" class="menu-atur-btn on" onClick=${simpan}>Simpan</button>`} />
    <div class="wrap">
      <${Section} t="Tampil di Beranda (urutan dari kiri atas)" />
      <div class="ma-list" ref=${daftar}>${urut.map((l, i) => { const t = byL(l); if (!t) return null; const aktif = seret && seret.i === i;
        return html`<div key=${l} class=${"ma-row" + (aktif ? " seret" : "")} style=${aktif ? `transform:translateY(${seret.dy}px)` : ""}>
          <span class="ma-no">${i + 1}</span><${IkonBaris} t=${t} /><b>${t.label}${t.folder ? html`<small class="ma-isi">${t.isi.map(x => x.label).join(", ")}</small>` : null}</b>
          <button type="button" class="ma-ib" aria-label=${"Naikkan " + l} disabled=${i === 0} onClick=${() => geser(i, -1)}><${Icon} n="up" s=${18} /></button>
          <button type="button" class="ma-ib" aria-label=${"Turunkan " + l} disabled=${i === urut.length - 1} onClick=${() => geser(i, 1)}><${Icon} n="down" s=${18} /></button>
          <button type="button" class="ma-ib merah" aria-label=${"Lepas " + l + " dari Beranda"} onClick=${() => lepas(l)}><${Icon} n="x" s=${18} /></button>
          <span class="ma-pegang" aria-hidden="true" onPointerDown=${e => mulai(e, i)}>⋮⋮</span></div>`; })}</div>
      ${lain.length ? html`<${Section} t="Menu lain · ketuk + untuk menambah ke Beranda" /><div class="ma-list">${lain.map(t => html`<div class="ma-row redup"><${IkonBaris} t=${t} /><b>${t.label}${t.folder ? html`<small class="ma-isi">${t.isi.map(x => x.label).join(", ")}</small>` : null}</b>
        <button type="button" class="ma-ib hijau" aria-label=${"Tambah " + t.label} onClick=${() => tambah(t.label)}><${Icon} n="plus" s=${20} /></button></div>`)}</div>` : null}
      ${isiFolder.length && !lihatIsi ? html`<button type="button" class="ma-isi-btn" onClick=${() => setLihatIsi(true)}><${Icon} n="down" s=${16} /> Taruh menu dari dalam folder (${isiFolder.length})</button>` : null}
      ${isiFolder.length && lihatIsi ? html`<${Section} t="Menu di dalam folder · bisa juga ditaruh sendiri" /><div class="ma-list">${isiFolder.map(([f, t]) => html`<div class="ma-row redup"><${IkonBaris} t=${t} /><b>${t.label}<small class="ma-isi">di folder ${f.label}</small></b>
        <button type="button" class="ma-ib hijau" aria-label=${"Tambah " + t.label} onClick=${() => tambah(t.label)}><${Icon} n="plus" s=${20} /></button></div>`)}</div>` : null}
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
const polos = t => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
function bukaSurah(i) { let m = ""; try { m = (JSON.parse(localStorage.getItem("mq:quran") || "{}") || {}).mode || ""; } catch (e) { } nav.go(m === "halaman" ? "quranHalaman" : "quranAyat", { s: i + 1, a: 1 }); }
export function CariSantri() {
  useApp();
  const [q, setQ] = useState(""), k = q.trim().toLowerCase(), kp = polos(k), st = me();
  // v5.92 bertahap: 40 baris pertama langsung, sisanya setelah layar tampil → tab Cari terbuka seketika walau santri ratusan
  const [batas, setBatas] = useState(40);
  useEffect(() => { if (batas >= 200) return; const id = requestAnimationFrame(() => setTimeout(() => setBatas(200), 30)); return () => cancelAnimationFrame(id); }, [batas]);
  const list = L.santriList().filter(s => !k || `${s.nama} ${s.panggilan || ""} ${s.nis || ""}`.toLowerCase().includes(k))
    .sort((a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama)); // urut dulu agar tampilan bertahap tidak melompat
  const menu = kp.length >= 2 && st ? menuBeranda(st).semua.filter(t => polos(t.label).includes(kp)).slice(0, 8) : [];
  const surah = kp.length >= 2 ? SURAH.map((x, i) => ({ x, i })).filter(({ x }) => polos(x[0]).includes(kp) || polos(x[2]).includes(kp)).slice(0, 5) : [];
  if (surah.length) pasangHuruf();
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Cari</h1><p>${k ? `${list.length} santri${menu.length ? ` · ${menu.length} menu` : ""}${surah.length ? ` · ${surah.length} surah` : ""}` : `Santri, menu, atau surah · ${list.length} santri`}</p></div></div></div>
    <div class="wrap akun-wrap"><${SearchBox} value=${q} onInput=${setQ} ph="Cari santri, menu, atau surah" />
      ${menu.length ? html`<p class="akun-sec">Menu</p><div class="card cari-menu"><div class="tiles">${menu.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`)}</div></div>` : null}
      ${surah.length ? html`<p class="akun-sec">Surah Al-Qur'an</p><div class="akun-list">${surah.map(({ x, i }) => html`<button type="button" class="cari-s" onClick=${() => bukaSurah(i)}><em>${i + 1}</em><span><b>${x[0]}</b><small>${x[2]} · ${x[3]} ayat</small></span><span class="cari-s-ar" dir="rtl">${x[1]}</span></button>`)}</div>` : null}
      ${k && (menu.length || surah.length) && list.length ? html`<p class="akun-sec">Santri</p>` : null}
      ${list.length ? L.kelompokPondok(list.slice(0, k ? 200 : batas), s => L.pondokOfSantri(s)).filter(g => g.isi.length).map(g => html`<p class="akun-sec">${g.nama}${g.ket ? html` <span>· ${g.ket} (${g.isi.length})</span>` : null}</p>
        <div class="akun-list">${[...g.isi].sort((a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama)).map(s => { const h = L.hafalan(s);
          return html`<${Baris} foto=${fotoSantri(s.id)} nama=${s.nama} jabatan=${`Kelas ${s.kelas} · ${L.asramaAman(s.asrama).nama}`}
            kanan=${html`<span class="akun-pct ok rs-juz" title="Total hafalan">${L.fmtJumlah(h).replace(" (khatam)", "")}</span>`} onClick=${() => nav.go("profilAkun", { jenis: "santri", id: s.id })} />`; })}</div>`)
        : html`<${Card}><${Empty} t="Tidak ada santri yang cocok." icon="users" /></${Card}>`}</div>`;
}

export function RiwayatSaya() {
  useApp();
  const m = me(); const [sel, setSel] = useState(null); const [n, setN] = useState(40);
  const ev = kumpulRiwayat(m.id, false);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Riwayat</h1><p>Hanya yang Anda catat · ketuk untuk ubah atau hapus</p></div></div></div>
    <div class="wrap"><${Card}>${ev.length ? html`<div class="list">${ev.slice(0, n).map(x => { const e = entriRiwayat(x.col, x.list), r = x.list[0];
      return html`<${Row} name=${e.jud} sub=${`${e.det} · ${L.fmtShort(L.ymd(new Date(x.ts)))} ${L.fmtJam(x.ts)}`} icon=${html`<${Icon} n=${e.ic} s=${18} />`}
        right=${r.diubah ? html`<${Pill} t="Dikoreksi" tone="blue" />` : null} onClick=${() => setSel(x)} />`; })}</div>
      ${ev.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 40)}>Tampilkan lebih banyak</${Btn}>` : null}` : html`<${Empty} t="Belum ada catatan. Coba isi absen atau setoran." icon="clock" />`}</${Card}></div>
    ${sel ? html`<${KoreksiSheet} item=${sel} onClose=${() => setSel(null)} />` : null}`;
}

// v5.87: ustadz bisa menyembunyikan akunnya dari wali, khusus di menu Kabar (pesan, profil, story)
function PrivatKabar({ st, pr }) {
  const on = !!(pr && pr.privatKabar), [sibuk, setSibuk] = useState(false);
  const ubah = async e => { const v = e.target.checked; setSibuk(true);
    if (await put("profil", st.id, { ...(pr || {}), privatKabar: v })) toast(v ? "Akun Anda disembunyikan dari wali di Kabar" : "Akun Anda tampil lagi untuk wali di Kabar"); setSibuk(false); };
  return html`<${Section} t="Kabar" /><div class="group pk-grup"><label class="nt-row pk-row">
    <span class=${"mr-ic " + (on ? "slate" : "green")}><${Icon} n=${on ? "lock" : "eye"} s=${20} /></span>
    <span><b>Sembunyikan dari wali</b><small>${on ? "Wali tidak melihat akun dan story Anda di Kabar, dan tidak bisa mengirim pesan ke Anda." : "Wali bisa melihat akun Anda di Kabar dan mengirim pesan ke Anda."}</small></span>
    <input type="checkbox" class="sw" checked=${on} disabled=${sibuk} onChange=${ubah} aria-label="Sembunyikan akun dari wali di Kabar" /></label></div>`;
}
export function Akun() {
  useApp();
  const u = nav.user, st = u.kind === "staff" ? me() : null, sa = u.kind === "wali" ? L.santriById(u.id) : null;
  const [ask, setAsk] = useState(false), [pilih, setPilih] = useState(null), [tema, setTemaS] = useState(temaSaatIni()), [uk, setUk] = useState(ukuranSaatIni());
  const item = (ic, t, sub, go, tone) => html`<button class="menu-row" onClick=${go}><span class=${"mr-ic " + (tone || "")}><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}${sub ? html`<small>${sub}</small>` : null}</span><${Icon} n="right" s=${18} /></button>`;
  const pengawas = st && st.roles.some(r => ["mudir", "admin", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r)), pr = st ? get("profil", st.id) : null;
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Akun</h1></div></div></div>
    <div class="wrap">
      <div class="acc-head"><${FotoLihat} src=${fotoUser(u)} nama=${st ? st.pendek : sa.nama} size=${58} />
        <span class="acc-t"><b>${st ? st.nama : "Wali " + sa.nama}</b><small>${st ? st.roles.map(r => L.ROLE_LABEL[r]).join(" · ") : `Kelas ${sa.kelas} · ${L.asramaAman(sa.asrama).nama}`}</small></span></div>
      ${st ? html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil", pr ? "Biodata & foto profil" : "Lengkapi biodata & foto profil", () => nav.go("profil"), "green")}${item("lock", "Keamanan", "Username & kata sandi", () => nav.go("keamanan"), "blue")}${item("bell", "Notifikasi", { aktif: "Aktif di HP ini", diblokir: "Diblokir di pengaturan HP", "ios-pasang": "Pasang aplikasi dulu", "tidak-didukung": "Tidak didukung browser ini", "belum-siap": "Menunggu Admin" }[statusPush()] || "Belum aktif", () => nav.go("notifikasi"), "gold")}${!tabStaf(st).some(x => x[0] === "riwayat") && st.roles.some(r => !["yayasan", "admin"].includes(r)) ? item("clock", "Riwayat input saya", "Absen, setoran & catatan yang Anda input", () => nav.go("riwayatSaya"), "slate") : null}${st.roles.some(r => L.TTD_ROLES.includes(r)) ? item("pen", "Tanda Tangan", get("ttd", st.id) ? "Tersimpan · otomatis di rapor & surat" : "Belum ada · tulis di layar atau foto dari kertas", () => nav.go("tandaTangan"), "purple") : null}</div>`
        : html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil Ananda", "Biodata ananda", () => nav.go("waliProfil"), "green")}${item("bell", "Notifikasi", { aktif: "Aktif di HP ini", diblokir: "Diblokir di pengaturan HP", "ios-pasang": "Pasang aplikasi dulu", "tidak-didukung": "Tidak didukung browser ini", "belum-siap": "Menunggu Admin" }[statusPush()] || "Belum aktif", () => nav.go("notifikasi"), "gold")}${item("chat", "Hubungi ustadz", "Wali Asrama, para Wadir, Mudir, Admin", () => nav.go("kontakUstadz"), "teal")}</div>`}
      ${st ? html`<${PrivatKabar} st=${st} pr=${pr} />` : null}
      <div class="group mt8">${item("clipboard", "Log perubahan data", st ? "Koreksi & penghapusan oleh akun ini" : "Perubahan biodata ananda", () => nav.go("logUbah"), "gold")}</div>
      <${Section} t="Tampilan & bahasa" /><div class="group">${item(tema === "gelap" ? "moon" : "sun", "Tema", { terang: "Mode terang", gelap: "Mode gelap", sistem: "Ikuti pengaturan HP" }[tema], () => setPilih("tema"), "indigo")}${item("eye", "Ukuran huruf", (UKURAN.find(x => x[0] === uk) || UKURAN[0])[1], () => setPilih("ukuran"), "green")}${item("globe", "Bahasa", (BAHASA.find(x => x[0] === bahasa()) || BAHASA[0])[1], () => setPilih("bahasa"), "teal")}</div>
      <${Section} t="Informasi" /><div class="group">${sa ? item("calendar", "Jadwal kunjungan", "Jadwal jenguk ananda", () => nav.go("kunjungan"), "gold") : null}${sa ? item("file", "Dokumen pondok", "Aturan & informasi untuk santri", () => nav.go("dokumen"), "slate") : null}${bisaPasang() ? item("download", "Pasang di layar utama", "Buka seperti aplikasi, layar penuh", () => pasang(), "green") : null}${item("sparkle", "Yang baru di aplikasi", "Ringkasan setiap pembaruan", () => nav.go("yangBaru"), "green")}${item("bookopen", "Bantuan", null, () => nav.go("bantuan"), "teal")}${item("shield", "Kebijakan Privasi", null, () => nav.go("privasi"), "purple")}${item("settings", "Tentang aplikasi", VERSI, () => nav.go("tentang"), "slate")}</div>
      <div class="group mt12"><button class="menu-row out" onClick=${() => setAsk(true)}><span class="mr-ic red"><${Icon} n="logout" s=${20} /></span><span class="mr-t">Keluar</span></button></div>
      <p class="fab-note">Muawanah<b style="color:#E2A93B">Qu</b> ${VERSI} · Pondok Tahfidz Modern Kampung Qur'an Al Muawanah</p>
    <${Sheet} open=${!!pilih} title=${pilih === "tema" ? "Tema" : pilih === "ukuran" ? "Ukuran huruf" : "Bahasa"} onClose=${() => setPilih(null)}>
      ${pilih === "ukuran" ? html`${UKURAN.map(([k, t, z]) => html`<button class=${"menu-row pilih " + (uk === k ? "on" : "")} onClick=${() => { setUkuran(k); setUk(k); }}><span class="mr-ic green" style=${`font-weight:800;font-size:${Math.round(15 * z)}px`}>Aa</span><span class="mr-t" style=${`font-size:${Math.round(15 * z)}px`}>${t}<small>${k === "normal" ? "Ukuran bawaan" : k === "besar" ? "Huruf & tombol sedikit lebih besar" : "Paling mudah dibaca"}</small></span>${uk === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}
        <p class="small" style="margin:10px 4px 0">Berlaku di HP ini saja. Cocok untuk Ayah/Bunda atau ustadz yang ingin tulisan lebih besar.</p>` : pilih === "tema" ? [["terang", "sun", "Mode terang", "Latar putih, cocok di siang hari"], ["gelap", "moon", "Mode gelap", "Latar gelap, nyaman di malam hari & hemat baterai"], ["sistem", "settings", "Ikuti pengaturan HP", "Berganti otomatis mengikuti HP"]].map(([k, ic, t, sub]) =>
        html`<button class=${"menu-row pilih " + (tema === k ? "on" : "")} onClick=${() => { setTema(k); setTemaS(k); setPilih(null); }}><span class="mr-ic indigo"><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}<small>${sub}</small></span>${tema === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)
      : BAHASA.map(([k, t]) => html`<button class=${"menu-row pilih " + (bahasa() === k ? "on" : "")} onClick=${() => { if (k !== bahasa()) setBahasa(k); else setPilih(null); }}><span class="mr-ic teal"><${Icon} n="globe" s=${20} /></span><span class="mr-t" dir=${k === "ar" ? "rtl" : "ltr"}>${t}<small>${{ id: "Tampilan aplikasi dalam Bahasa Indonesia", en: "Menus and buttons in English", ar: "القوائم والأزرار باللغة العربية" }[k]}</small></span>${bahasa() === k ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}
      ${pilih === "bahasa" ? html`<p class="small" style="margin:10px 4px 0">Seperti pengaturan bahasa di HP: menu, tombol, judul, dan pesan aplikasi berganti bahasa. Isi data (nama, catatan, pengumuman, rapor, dan surat resmi) tetap Bahasa Indonesia.</p>` : null}</${Sheet}>
    <${Confirm} open=${ask} danger title="Keluar dari akun?" text=${st ? "Anda perlu memasukkan username dan kata sandi lagi untuk masuk." : "Anda perlu memasukkan kode akses lagi untuk masuk."} yes="Keluar" onYes=${async () => { setAsk(false); await L.keluarAkun(); nav.setUser(null); }} onNo=${() => setAsk(false)} /></div>`;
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
const PINTAS_WALI = () => [["quranI", "Al-Qur'an", "teal", () => nav.go("quran")], ["jamI", "Jadwal Sholat", "teal", () => nav.go("sholat")], ["pintu", "Izin", "orange", () => nav.go("waliIzin")], ["doaI", "Dzikir & Doa", "teal", () => nav.go("dzikir")]];
export function WaliBeranda() {
  useApp();
  const s = L.santriById(nav.user.id), a = L.asramaAman(s.asrama), h = L.hafalan(s), c = L.capaianJuz(s);
  // v5.28: waktu sholat jadi kartu utama (menyatu dengan kepala hijau), lalu "Ananda hari ini", kartu hafalan, bulan ini.
  // Laporan berkala tidak ditampilkan untuk wali (keputusan pengguna); wali melihat rekap di Ananda.
  return html`<${HomeTop} tglDiKartu=${true} nama=${s.panggilan || s.nama.split(" ")[0]} bell=${(mulaiKotak(), kotakBelum() || newPeng())} foto=${fotoUser(nav.user)}>
      <${KartuSholat} /></${HomeTop}>
    <div class="wrap wl-wrap">
      <div class="pintas" role="group" aria-label="Pintasan">${PINTAS_WALI().map(([ic, lb, w, go]) => html`<button type="button" class="pintas-b" onClick=${go}><span class="pintas-ic" style=${`background:${WARNA[w][2]}`}><${Ikon} n=${ic} warna=${w} s=${30} /></span><span>${lb}</span></button>`)}</div>
      <${InfoLibur} />
      <${KJ.KartuKunjungan} s=${s} />
      <${RB.KartuRingkasWali} s=${s} />
      ${S.ready ? html`<${WL.AnandaHariIni} s=${s} />` : html`<div class="card"><${Kerangka} n=${3} /></div>`}
      <${TD.MomenAnanda} s=${s} />
      <${KartuPasang} /><${AjakNotif} />
      <${WL.BulanIni} s=${s} />
      ${aiAda() ? html`<button type="button" class="wl-peng lap-wl ai-wl" onClick=${() => nav.go("asisten")}><span class="wl-ic"><${Icon} n="sparkle" s=${18} /></span><span class="wl-kt"><small>Tanya perkembangan ananda kapan saja</small><b>Asisten AI</b></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>` : null}
      <${KartuAI} judul="Ringkasan untuk Ayah/Bunda" tombol="Buat ringkasan perkembangan" ket="AI merangkum perkembangan ananda dari data pondok dalam bahasa yang mudah dipahami." buat=${() => ringkasWali(s)} />
    </div>`;
}
export function WaliHafalan() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Hafalan Ananda</h1><p>${s.nama}</p></div></div></div>
    <div class="wrap wl-wrap">${(() => { const t = L.tahsinStatus(s), h = L.hafalan(s);
      // v5.86 (keputusan pengguna): kartu hafalan pindah dari Beranda ke sini, menggantikan Peta Hafalan
      return html`${t && !t.quran && h.jumlah === 0 ? null : html`<div class="khw-luar khw-tab"><${KartuHafalanWali} s=${s} h=${h} c=${L.capaianJuz(s)} t=${null} tanpaTgl=${true} diam=${true} /></div>`}${t ? html`<${TahsinCard} s=${s} />` : null}<${SimakRumah} s=${s} /><${LencanaAnanda} s=${s} />`; })()}<${WL.Istilah} /><${WL.LinimasaSetoran} s=${s} /></div>`;
}
export function WaliAnanda() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row">${nav.top ? html`<button class="back" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : null}<div class="sub-t"><h1>Perkembangan Ananda</h1><p>${s.nama} · Kelas ${s.kelas}</p></div></div></div>
    <${RK.RekapWaliIsi} s=${s} />`;
}
export function WaliIzin() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<${SubHeader} title="Izin & Kedisiplinan" sub=${s.nama} />
    <div class="wrap wl-wrap"><${WL.IzinWali} s=${s} /></div>`;
}
