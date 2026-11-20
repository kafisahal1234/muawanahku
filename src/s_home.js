import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Tile, Card, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, SearchBox, Logo, Confirm, PassInput } from "./ui.js";
import { fbSiap, fbLupa, pesanAuth } from "./cloud.js";
import { S, all, get, resetAll, toast } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { kumpulRiwayat, entriRiwayat, KoreksiSheet } from "./s_koreksi.js";
import { me, FotoAv, fotoUser } from "./common.js";
import { HafalanCard, RiwayatSetoran, KehadiranCard, CatatanCard } from "./s_santri.js";
import { slotStatus } from "./s_kurikulum.js";
import { VERSI } from "./s_system.js";
import { KartuAI, ringkasWali } from "./s_ai.js";
import { KartuAsisten } from "./s_asisten.js";
import { Ikon, WARNA } from "./ikon.js";
import { LOGO } from "./data.js";
import { aiAda } from "./ai.js";
const PrivasiIsi = () => html`<div class="prose"><p>Data dipakai hanya untuk administrasi pendidikan pondok: hafalan, absensi, nilai, perizinan, dan pembinaan santri. Data tidak dijual, tidak untuk iklan, dan tidak dibagikan ke pihak luar. Setiap pengguna hanya melihat data sesuai perannya; wali hanya melihat anaknya sendiri. Kebijakan lengkap ada di menu Akun setelah masuk.</p></div>`;

// ---------------- lupa kata sandi (lewat email pemulihan) ----------------
const samarkan = e => e.replace(/^(.{2})[^@]*(@.*)$/, (m, a, b) => a + "•••" + b);
function LupaSandi({ awal, onClose }) {
  const [v, setV] = useState(awal || ""); const [busy, setBusy] = useState(false); const [hasil, setHasil] = useState(null); const [err, setErr] = useState("");
  const kirim = async () => {
    setErr(""); const x = v.trim().toLowerCase(); if (!x) return setErr("Isi username atau email.");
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
      <${Field} label="Username atau email"><input class="in" autocapitalize="none" value=${v} placeholder="contoh: kaafi" onInput=${e => setV(e.target.value)} /></${Field}>
      ${err ? html`<div class="note red"><${Icon} n="alert" s=${18} />${err}</div>` : null}
      <${Btn} disabled=${busy} onClick=${kirim}>${busy ? "Mengirim…" : "Kirim tautan atur ulang"}</${Btn}>
      <p class="small mt8">Wali santri tidak memakai kata sandi: kode akses = nama panggilan + tanggal lahir santri.</p>`}</${Sheet}>`;
}

// ---------------- login ----------------
const LOCK = { fails: 0, until: 0 };
export function Login() {
  useApp();
  const [mode, setMode] = useState("staff"); const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState(""); const [demo, setDemo] = useState(false); const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false); const [lupa, setLupa] = useState(false); const [priv, setPriv] = useState(false);
  const kunciCek = () => { if (LOCK.until > Date.now()) { setErr(`Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((LOCK.until - Date.now()) / 1000)} detik.`); return true; } return false; };
  const gagal = e => { LOCK.fails++; if (LOCK.fails >= 5) { LOCK.fails = 0; LOCK.until = Date.now() + 60000; setErr("5 kali salah. Demi keamanan, coba lagi 60 detik lagi."); } else setErr(e); };
  const masuk = async (uu = u, pp = p) => {
    if (!uu.trim() || !pp) { setErr("Isi username dan kata sandi."); return; }
    if (kunciCek()) return;
    setBusy(true); const r = await L.login(uu, pp); setBusy(false);
    if (r.err) return gagal(r.err);
    LOCK.fails = 0; setErr(""); nav.setUser(r, { splash: true });
  };
  const masukWali = (kk = u) => {
    if (!kk.trim()) { setErr("Isi kode akses."); return; }
    if (kunciCek()) return;
    const r = L.loginWali(kk); if (r.err) return gagal(r.err);
    LOCK.fails = 0; setErr(""); nav.setUser(r, { splash: true });
  };
  const walis = L.santriList().filter(s => s.nama.toLowerCase().includes(q.toLowerCase()) || s.wali.includes(q.toLowerCase())).slice(0, 40);
  return html`<div class="login"><div class="lg"><${Logo} s=${92} /><h1>Muawanah<i>Ku</i></h1><p>Pondok Tahfidz Modern Kampung Qur'an Al Muawanah</p></div>
    <form class="card" onSubmit=${e => { e.preventDefault(); mode === "wali" ? masukWali() : masuk(); }}>
      <${Seg} items=${[["staff", "Ustadz / Staf"], ["wali", "Wali Santri"]]} value=${mode} onChange=${m => { setMode(m); setErr(""); setU(""); setP(""); }} />
      ${mode === "wali" ? html`<div class="mt12"><${Field} label="Kode akses" hint="Nama panggilan santri + tanggal lahir (tanggal, bulan, tahun). Contoh: adiyatma15082011">
        <input class="in" autocomplete="off" autocapitalize="none" spellcheck="false" value=${u} placeholder="namatanggallahir" onInput=${e => setU(e.target.value)} /></${Field}></div>` : html`
      <div class="mt12"><${Field} label="Username atau email">
        <input class="in" autocomplete="username" autocapitalize="none" value=${u} placeholder="contoh: kaafi" onInput=${e => setU(e.target.value)} /></${Field}>
      <${Field} label="Kata sandi"><${PassInput} value=${p} placeholder="contoh: kaafi-uji" onInput=${e => setP(e.target.value)} /></${Field}>
      <div class="lupa-row"><button type="button" class="link" onClick=${() => setLupa(true)}>Lupa kata sandi?</button></div></div>`}
      ${err ? html`<div class="note red"><${Icon} n="alert" s=${18} />${err}</div>` : null}
      <${Btn} type="submit" disabled=${busy}>${busy ? "Memeriksa…" : "Masuk"}</${Btn}>
      <div class="mt8"><${Btn} kind="ghost" icon="users" onClick=${() => setDemo(true)}>Lihat semua akun demo</${Btn}></div></form>
    <p class="mode">MuawanahKu ${VERSI} ${S.mode === "db" ? (S.ready ? "· data tersinkron" : "· menyambungkan database…") : "· data tersimpan di perangkat ini"}${S.cloudErr ? html`<br /><small style="color:#B3261E">Database: ${S.cloudErr}</small>` : null}<br /><button class="link" style="min-height:44px" onClick=${() => setPriv(true)}>Kebijakan Privasi</button></p>
    ${lupa ? html`<${LupaSandi} awal=${u} onClose=${() => setLupa(false)} />` : null}
    <${Sheet} open=${priv} title="Kebijakan Privasi" onClose=${() => setPriv(false)}><${PrivasiIsi} /></${Sheet}>
    <${Sheet} open=${demo} title="Akun demo" onClose=${() => setDemo(false)}>
      <p class="small" style="margin-top:0">Ketuk akun untuk langsung masuk. Guru: username + sandi (username + 123). Wali: satu kode akses (nama panggilan + tanggal lahir).</p>
      <${Section} t="Ustadz dan pengurus" />
      ${L.staffAktif().map(s => html`<button class="demo-acc" onClick=${() => { setDemo(false); masuk(s.username, s.password); }}><span class="av">${L.initials(s.pendek.replace(/^Ust(dzh)?\.\s*/, ""))}</span>
        <span style="flex:1;min-width:0"><b style="font-size:14px">${s.nama}</b><div class="small">${s.roles.map(r => L.ROLE_LABEL[r] + (r === "wadir_kesantrian" ? " " + s.pondok : "")).join(" · ")}</div>
        <div style="margin-top:4px"><code>${s.username}</code> <code>${s.password}</code></div></span></button>`)}
      <${Section} t=${`Wali santri (${L.santriList().length} akun)`} /><${SearchBox} value=${q} onInput=${setQ} ph="Cari nama santri" />
      ${walis.map(s => html`<button class="demo-acc" onClick=${() => { setDemo(false); masukWali(L.kodeAkses(s)); }}><span class="av gold">${L.initials(s.nama)}</span>
        <span style="flex:1;min-width:0"><b style="font-size:14px">Wali ${s.nama}</b><div class="small">Kelas ${s.kelas} · ${L.asramaById(s.asrama).nama}</div><div style="margin-top:4px"><code>${L.kodeAkses(s)}</code>${L.lahirSantri(s).contoh ? html` <span class="small">· tgl lahir contoh</span>` : null}</div></span></button>`)}
    </${Sheet}></div>`;
}

// ---------------- beranda guru ----------------
const MAPEL_COLOR = { fiqih: "green", it: "blue", bing: "orange", karakter: "purple" };
function tilesFor(st) {
  const r = st.roles, t = [], add = (icon, label, color, go, badge) => { if (!t.find(x => x.label === label)) t.push({ icon, label, color, go, badge }); };
  const a = L.asramaOf(st.id), hq = L.halaqahOf(st.id);
  if (r.includes("mudir")) {
    add("bookopen", "Tahfidz", "emerald", () => nav.go("pengelolaan", { ro: true })); add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum", { ro: true }));
    add("shield", "Kesantrian", "coral", () => nav.go("kesantrian", { pondok: "all" })); add("award", "Rapor", "gold", () => nav.go("raporList"));
  }
  if (r.includes("wadir_tahfidz")) { add("sliders", "Pengelolaan Tahfidz", "emerald", () => nav.go("pengelolaan")); add("award", "Rapor", "gold", () => nav.go("raporList")); }
  if (r.includes("wadir_kurikulum")) add("calendar", "Kurikulum", "orange", () => nav.go("kurikulum"));
  if (r.includes("wadir_kesantrian")) add("shield", "Kesantrian", "coral", () => nav.go("kesantrian"), L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok).length || null);
  if (r.includes("admin")) add("grid", "Data Master", "slate", () => nav.go("dataMaster"));
  if (r.includes("guru_tahfidz") && hq) {
    const belum = L.santriHalaqah(hq.id).filter(s => !L.kunci(s).sudah).length;
    add("bookopen", r.includes("mudir") || r.includes("wadir_tahfidz") ? "Halaqah Saya" : "Tahfidz", "emerald", () => nav.go("tahfidz"), belum || null);
  }
  if (r.includes("musyrif") && a) {
    add("moon", "MOTD", "indigo", () => nav.go("motd")); add("checksq", "Mutaba'ah", "teal", () => nav.go("mutabaah"));
    if (!r.includes("wadir_kesantrian")) add("door", "Izin & Catatan", "coral", () => nav.go("izinCatatan"));
    add("award", "Rapor", "gold", () => nav.go("raporList"));
  }
  if (r.some(x => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif", "guru_mapel"].includes(x))) add("chart", "Rekap", "teal", () => nav.go("rekap"));
  if (r.some(x => ["mudir", "admin", "wadir_kurikulum"].includes(x))) add("cal2", "Kalender", "pink", () => nav.go("kalender"));
  if (r.includes("guru_mapel")) [...new Set(st.ajar.map(([m]) => m))].forEach(m => add("layers", "Mapel " + L.mapelById(m).nama.replace("Pendidikan ", "").replace("Bahasa ", "B. "), MAPEL_COLOR[m], () => nav.go("mapel", { mapel: m })));
  return t;
}

function Summary({ st }) {
  const r = st.roles, tgl = L.today(), sesi = L.sesiNow(), hari = L.hariIni();
  if (r.includes("mudir")) {
    const docs = all("absenHalaqah").filter(d => d.tanggal === tgl); let h = 0, n = 0; docs.forEach(d => Object.values(d.status).forEach(v => { n++; if (v === "H") h++; }));
    const avg = L.santriList().reduce((x, s) => x + L.hafalan(s).jumlah, 0) / L.santriList().length;
    const wk = L.weekStart(tgl), pel = all("bap").filter(b => b.tanggal >= wk).length + all("motd").filter(d => d.tanggal >= wk).reduce((x, d) => x + Object.values(d.status).filter(v => v === "A" || v === "M").length, 0);
    return html`<${Card} title="Ringkasan pondok" right=${html`<small>${L.fmtShort(tgl)}</small>`}><div class="stats"><${Stat} label="Hadir halaqah" value=${n ? Math.round((h / n) * 100) + "%" : "—"} sub="hari ini" /><${Stat} label="Rata hafalan" value=${avg.toFixed(1)} sub="juz" /><${Stat} label="Pelanggaran" value=${pel} sub="pekan ini" tone=${pel ? "red" : ""} /></div></${Card}>`;
  }
  if (r.includes("wadir_tahfidz")) {
    const sudah = L.HALAQAH.filter(h => get("absenHalaqah", L.halaqahKey(h.id, tgl, sesi))).length, siap = L.santriList().filter(s => L.hafalan(s).siapTasmi).length;
    return html`<${Card} title="Tahfidz hari ini" right=${html`<small>Halaqah ${sesi}</small>`}><div class="stats"><${Stat} label="Guru sudah absen" value=${`${sudah}/${L.HALAQAH.length}`} tone=${sudah < L.HALAQAH.length ? "gold" : ""} /><${Stat} label="Siap tasmi'" value=${siap} /><${Stat} label="Setoran" value=${all("setoran").filter(x => x.tanggal === tgl).length} sub="hari ini" /></div></${Card}>`;
  }
  if (r.includes("wadir_kurikulum") || r.includes("wadir_kesantrian") || r.includes("admin") || r.includes("guru_tahfidz") || r.includes("guru_mapel")) {
    if (r.includes("wadir_kurikulum")) {
      const sl = L.jadwalAll().filter(j => j.hari === hari), ok = sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length, ko = sl.filter(j => slotStatus(j, tgl)[0] !== "Lengkap").length;
      return html`<${Card} title="Kurikulum hari ini" right=${html`<small>${hari}, ${L.fmtShort(tgl)}</small>`}><div class="stats"><${Stat} label="Terlaksana" value=${`${ok}/${sl.length}`} /><${Stat} label="Jurnal kosong" value=${ko} tone=${ko ? "red" : ""} /><${Stat} label="Guru izin" value=${all("izinGuru").filter(i => i.tanggal === tgl).length} /></div></${Card}>`;
    }
    if (r.includes("wadir_kesantrian")) {
      const iz = L.izinAktif().filter(i => L.pondokOfSantri(L.santriById(i.santri)) === st.pondok);
      return html`<${Card} title=${"Kesantrian Pondok " + st.pondok} right=${html`<small>${L.fmtShort(tgl)}</small>`}><div class="stats"><${Stat} label="Izin aktif" value=${iz.length} /><${Stat} label="Belum kembali" value=${iz.filter(L.terlambat).length} tone="red" /><${Stat} label="BAP bulan ini" value=${all("bap").filter(b => (b.tanggal || "").startsWith(tgl.slice(0, 7)) && L.pondokOfSantri(L.santriById(b.santri)) === st.pondok).length} tone="gold" /></div></${Card}>`;
    }
    if (r.includes("admin")) return html`<${Card} title="Data pondok" right=${html`<small>2026/2027 · Ganjil</small>`}><div class="stats"><${Stat} label="Santri" value=${L.santriList().length} /><${Stat} label="Asrama" value=${L.ASRAMA.length} /><${Stat} label="Akun guru" value=${L.STAFF.length} /></div></${Card}>`;
    if (r.includes("guru_tahfidz") && L.halaqahOf(st.id)) {
      const a = L.halaqahOf(st.id), list = L.santriHalaqah(a.id), ab = get("absenHalaqah", L.halaqahKey(a.id, tgl, sesi));
      return html`<${Card} title="Halaqah hari ini" right=${html`<small>${a.nama}</small>`}><div class="stats"><${Stat} label=${"Absen " + sesi} value=${ab ? "✓" : "Belum"} tone=${ab ? "" : "gold"} /><${Stat} label="Ziyadah" value=${`${list.filter(s => L.ziyadahHari(s.id, tgl).some(x => x.lulus)).length}/${list.length}`} /><${Stat} label="Siap tasmi'" value=${list.filter(s => L.hafalan(s).siapTasmi).length} /></div></${Card}>`;
    }
    const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === hari);
    return html`<${Card} title="Hari ini" right=${html`<small>${hari}, ${L.fmtShort(tgl)}</small>`}><div class="stats"><${Stat} label="Jadwal" value=${sl.length} /><${Stat} label="Absen kelas" value=${`${sl.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length}/${sl.length}`} /><${Stat} label="Jurnal" value=${`${sl.filter(j => (get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi).length}/${sl.length}`} /></div></${Card}>`;
  }
  return null;
}

function tasksFor(st) {
  const r = st.roles, tgl = L.today(), out = [];
  if (r.includes("guru_tahfidz") && L.halaqahOf(st.id)) { const a = L.halaqahOf(st.id), l = L.santriHalaqah(a.id); const b = l.filter(s => !L.kunci(s).sudah).length; const ts = l.filter(s => L.hafalan(s).siapTasmi).length;
    if (b) out.push([`${b} santri belum setor ziyadah`, `Halaqah ${st.pendek} · hari ini`, "coral", () => nav.go("setorList", { jenis: "ziyadah" })]);
    if (ts) out.push([`${ts} santri siap tasmi'`, "Selesai satu juz", "gold", () => nav.go("tasmiList")]); }
  if (r.includes("guru_mapel")) { const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === L.hariIni() && !(get("absenKelas", L.absenKelasKey(j.id, tgl)) || {}).materi);
    if (sl.length) out.push([`${sl.length} jurnal belum diisi hari ini`, sl.map(j => `${L.mapelById(j.mapel).nama} ${j.kelas}`).join(" · "), "blue", () => nav.go("mapel", { mapel: sl[0].mapel })]); }
  if (r.includes("wadir_kurikulum") || r.includes("mudir")) { const sl = L.jadwalAll().filter(j => j.hari === L.hariIni() && slotStatus(j, tgl)[0] !== "Lengkap");
    if (sl.length) out.push([`${sl.length} jadwal belum lengkap`, "Absen atau jurnal kelas", "gold", () => nav.go("kurikulum", { ro: !r.includes("wadir_kurikulum") })]); }
  if (r.includes("wadir_kesantrian") || r.includes("mudir")) { const l = L.izinAktif().filter(i => L.terlambat(i) && (r.includes("mudir") || L.pondokOfSantri(L.santriById(i.santri)) === st.pondok));
    if (l.length) out.push([`${l.length} santri belum kembali`, "Izin melewati batas waktu", "coral", () => nav.go("kesantrian", { pondok: r.includes("wadir_kesantrian") ? st.pondok : "all" })]); }
  if ((r.includes("wadir_tahfidz") || r.includes("mudir")) && L.adaHalaqah(tgl)) { const sesi = L.sesiNow(); const bl = L.HALAQAH.filter(h => !get("absenHalaqah", L.halaqahKey(h.id, tgl, sesi)));
    if (bl.length) out.push([`${bl.length} guru tahfidz belum absen ${sesi}`, bl.slice(0, 3).map(h => (L.staffById(h.guru) || {}).pendek).join(" · ") + (bl.length > 3 ? " …" : ""), "coral", () => nav.go("kinerjaTahfidz")]); }
  return out.slice(0, 3);
}

// ---------- kepala beranda (gaya aplikasi: header solid, kartu ringkasan menimpa header) ----------
function HomeTop({ nama, sub, bell, foto, children }) {
  return html`<header class="ht"><div class="ht-row"><span class="ht-logo"><img src=${LOGO} alt="Logo Kampung Qur'an Al Muawanah" /></span>
      <div class="ht-hi"><small>Assalamu'alaikum,</small><b>${nama}</b></div>
      <button class="ht-btn ab-btn" aria-label=${bell ? `Pengumuman, ${bell} baru` : "Pengumuman"} onClick=${() => nav.go("pengumuman")}><${Icon} n="bell" s=${23} w=${2.2} />${bell ? html`<b>${bell}</b>` : null}</button>
      ${aiAda() ? html`<button class="ht-btn ab-btn ab-ai" aria-label="Asisten AI" onClick=${() => nav.go("asisten")}><${Icon} n="chat" s=${23} w=${2.2} /></button>` : null}
      <button class="ht-foto" aria-label="Akun saya" onClick=${() => nav.setTab("akun")}><${FotoAv} src=${foto} nama=${nama} size=${42} /></button></div>
      ${sub ? html`<div class="ht-sub">${sub}</div>` : null}</header>
    <section class="hc">${children}</section>`;
}
function Pintas({ items }) {
  return html`<div class="pintas">${items.slice(0, 4).map(([ic, lab, warna, go, badge]) => html`<button class="pin" onClick=${go}><span class="pin-ic" style=${`background:${(WARNA[warna] || WARNA.emerald)[2]}`}><${Ikon} n=${ic} warna=${warna} s=${32} />${badge ? html`<b class="badge">${badge}</b>` : null}</span><span>${lab}</span></button>`)}</div>`;
}
function quickFor(st) {
  const r = st.roles, q = [], add = (...x) => { if (!q.find(y => y[1] === x[1])) q.push(x); };
  const hq = L.halaqahOf(st.id), a = L.asramaOf(st.id), mp = [...new Set((st.ajar || []).map(([m]) => m))];
  if (r.includes("guru_tahfidz") && hq) { add("absen", "Absen Halaqah", "emerald", () => nav.go("absenHalaqah", { sesi: L.sesiNow() })); add("ziyadah", "Ziyadah", "blue", () => nav.go("setorList", { jenis: "ziyadah" }), L.santriHalaqah(hq.id).filter(s => !L.kunci(s).sudah).length || null); }
  if (r.includes("musyrif") && a) { add("masjid", "MOTD", "indigo", () => nav.go("motd")); add("ceklis", "Mutaba'ah", "teal", () => nav.go("mutabaah")); }
  if (r.includes("guru_mapel") && mp.length) { add("absen", "Absen Kelas", "orange", () => nav.go("absenKelasPilih", { mapel: mp[0] })); add("nilai", "Input Nilai", "purple", () => nav.go("nilaiPilih", { mapel: mp[0] })); }
  if (r.includes("wadir_tahfidz")) { add("atur", "Pengelolaan", "emerald", () => nav.go("pengelolaan")); add("unggah", "Data Awal", "teal", () => nav.go("dataAwal")); }
  if (r.includes("wadir_kurikulum")) add("kalender", "Jadwal", "orange", () => nav.go("jadwal"));
  if (r.includes("wadir_kesantrian")) { add("pintu", "Surat Izin", "coral", () => nav.go("suratIzin")); add("bap", "Form BAP", "coral", () => nav.go("formBap")); }
  if (r.includes("admin")) { add("database", "Data Santri", "slate", () => nav.go("santriAdmin")); add("unggah", "Impor Data", "purple", () => nav.go("impor")); }
  if (r.some(x => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif", "guru_mapel"].includes(x))) add("grafik", "Rekap", "teal", () => nav.go("rekap"));
  if (r.includes("mudir")) add("medali", "Rapor", "gold", () => nav.go("raporList"));
  add("toa", "Pengumuman", "gold", () => nav.go("pengumuman"));
  add("kalender2", "Kalender", "pink", () => nav.go("kalender"));
  return q;
}
// Banner geser (karosel) dengan ornamen geometri
function Banner({ items }) {
  const [i, setI] = useState(0);
  if (!items.length) return null;
  return html`<div class="bn-wrap"><div class="bn" onScroll=${e => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / (el.firstChild ? el.firstChild.offsetWidth + 12 : 1))); }}>
      ${items.map(([judul, isi, warna, go, ic]) => html`<button class=${"bn-it " + warna} onClick=${go}><span class="bn-t"><b>${judul}</b><small>${isi}</small></span><span class="bn-ic"><${Ikon} n=${ic} warna=${warna === "bn-emas" ? "gold" : warna === "bn-biru" ? "blue" : "emerald"} s=${46} /></span></button>`)}</div>
    ${items.length > 1 ? html`<div class="bn-dot">${items.map((_, k) => html`<i class=${k === i ? "on" : ""}></i>`)}</div>` : null}</div>`;
}
function bannerFor(st) {
  const r = st.roles, b = [];
  if (r.some(x => ["mudir", "wadir_tahfidz", "guru_tahfidz"].includes(x))) { const cs = L.santriList().map(s => L.capaianJuz(s)), ok = cs.filter(c => c.tercapai).length;
    b.push([`Target ${L.targetSemester()} juz hafalan baru`, `${ok} dari ${cs.length} santri sudah mencapai target semester ini`, "bn-hijau", () => nav.go(r.includes("guru_tahfidz") && !r.includes("mudir") && !r.includes("wadir_tahfidz") ? "tahfidz" : "pengelolaan", r.includes("mudir") ? { ro: true } : {}), "quran"]); }
  if (aiAda()) b.push(["Tanya Asisten AI", "Cek data santri, cara pakai aplikasi, atau minta dibuatkan kalimat", "bn-biru", () => nav.go("asisten"), "obrolan"]);
  if (r.includes("admin")) b.push(["Isi data lebih cepat", "Unggah Excel, Word, PDF, atau foto daftar santri, dibaca otomatis", "bn-emas", () => nav.go("impor"), "unggah"]);
  else if (r.includes("wadir_tahfidz")) b.push(["Unggah data awal hafalan", "Rekap hafalan dari dokumen apa pun langsung terbaca", "bn-emas", () => nav.go("imporAwal"), "unggah"]);
  else if (r.includes("guru_mapel")) b.push(["Nilai dari Excel atau foto", "Buka Input Nilai, lalu Isi nilai dari dokumen", "bn-emas", () => nav.go("nilaiPilih", { mapel: st.ajar[0][0] }), "nilai"]);
  return b;
}
// Cari fitur: semua menu yang bisa diakses akun ini
function fiturFor(st, tiles) {
  const f = tiles.map(t => [t.icon, t.label, t.color, t.go]);
  quickFor(st).forEach(([ic, lab, w, go]) => { if (!f.find(x => x[1] === lab)) f.push([ic, lab, w, go]); });
  [["clock", "Riwayat Input", "slate", () => nav.setTab("riwayat")], ["user", "Profil", "blue", () => nav.go("profil")], ["lock", "Ubah Kata Sandi", "slate", () => nav.go("ubahSandi")],
    ["lock", "Email Pemulihan", "slate", () => nav.go("keamanan")], ["calendar", "Jadwal Saya", "orange", () => nav.setTab("jadwal")], ["users", "Cari Santri", "emerald", () => nav.setTab("cari")]]
    .forEach(x => { if (!f.find(y => y[1] === x[1])) f.push(x); });
  if (aiAda()) f.push(["obrolan", "Asisten AI", "blue", () => nav.go("asisten")]);
  return f;
}
function SemuaMenu({ st, tiles }) {
  const [q, setQ] = useState("");
  const fit = fiturFor(st, tiles), cari = q.trim().toLowerCase(), hasil = cari ? fit.filter(x => x[1].toLowerCase().includes(cari)) : null;
  return html`<div class="menu-h"><label class="cari-fitur"><${Icon} n="search" s=${20} w=${2.3} /><input value=${q} placeholder="Cari fitur" aria-label="Cari fitur" onInput=${e => setQ(e.target.value)} />${q ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label></div>
    <div class="menu-box">${hasil ? (hasil.length ? html`<div class="tiles">${hasil.map(([ic, lab, w, go]) => html`<${Tile} icon=${ic} label=${lab} color=${w} onClick=${go} />`)}</div>` : html`<p class="small" style="text-align:center;margin:8px 0">Fitur “${q}” tidak ditemukan.</p>`)
      : html`<div class="tiles">${tiles.map(t => html`<${Tile} icon=${t.icon} label=${t.label} color=${t.color} badge=${t.badge} onClick=${t.go} />`)}</div>`}</div>`;
}
const newPeng = () => all("pengumuman").filter(p => Date.now() - p.ts < 7 * 864e5).length;

function chipsFor(st) {
  const a = L.asramaOf(st.id), c = [];
  const hq = L.halaqahOf(st.id);
  st.roles.forEach(r => { if (r === "musyrif" && a) c.push("Wali Asrama " + a.nama); else if (r === "guru_tahfidz" && hq) c.push("Guru Tahfidz · " + L.santriHalaqah(hq.id).length + " santri"); else if (r === "guru_mapel") c.push(st.ajar.length ? `Guru ${[...new Set(st.ajar.map(([m]) => L.mapelById(m).nama))].join(", ")} · ${[...new Set(st.ajar.map(([, k]) => k))].join(" ")}` : "Guru Mapel"); else c.push(L.ROLE_LABEL[r] + (r === "wadir_kesantrian" ? " · Pondok " + st.pondok : "")); });
  return c;
}

export function Beranda() {
  useApp();
  const st = me(), tiles = tilesFor(st), tasks = tasksFor(st), peng = all("pengumuman").sort((a, b) => b.ts - a.ts)[0];
  const strip = tasks[0] ? { t: tasks[0][0], s: tasks[0][1], go: tasks[0][3], ic: "bap", w: tasks[0][2] === "coral" ? "coral" : "gold" } : peng ? { t: peng.judul, s: "Pengumuman terbaru", go: () => nav.go("pengumuman"), ic: "toa", w: "gold" } : null;
  return html`<${HomeTop} nama=${st.pendek || st.nama} sub=${chipsFor(st).join(" · ")} bell=${newPeng()} foto=${fotoUser(nav.user)}>
      <div class="sum"><${Summary} st=${st} /><button class="sum-go" onClick=${() => (st.roles.some(r => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif", "guru_mapel"].includes(r)) ? nav.go("rekap") : nav.setTab("riwayat"))}>
        <span>${st.roles.some(r => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif", "guru_mapel"].includes(r)) ? "Lihat rekap lengkap" : "Lihat riwayat input"}</span><${Icon} n="right" s=${20} w=${2.4} /></button></div>
      <${Pintas} items=${quickFor(st)} /></${HomeTop}>
    <div class="wrap">
    ${strip ? html`<button class="strip" onClick=${strip.go}><span class="strip-ic" style=${`background:${WARNA[strip.w][2]}`}><${Ikon} n=${strip.ic} warna=${strip.w} s=${28} /></span><span class="strip-t"><b>${strip.t}</b><small>${strip.s}</small></span><span class="strip-go">Lihat <${Icon} n="right" s=${16} w=${2.4} /></span></button>` : null}
    <${Banner} items=${bannerFor(st)} />
    <${SemuaMenu} st=${st} tiles=${tiles} />
    ${tasks.length > 1 ? html`<${Card} title="Perlu diperhatikan"><div class="list">${tasks.slice(1).map(([t, s, c, go]) => html`<button class="row" onClick=${go}><span class="row-ic" style=${`background:${c === "coral" ? "#FDE7E3" : c === "gold" ? "#FDF0D3" : "#E6EEFC"};color:${c === "coral" ? "#B3261E" : c === "gold" ? "#8A5A00" : "#1F56B5"}`}><${Icon} n="alert" s=${18} /></span>
      <span class="row-t"><b style="white-space:normal">${t}</b><small>${s}</small></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>`)}</div></${Card}>` : null}
    </div>`;
}

export function JadwalSaya() {
  useApp();
  const st = me(), a = L.halaqahOf(st.id), days = a ? DATA.hariHalaqah : DATA.hari; const [hari, setHari] = useState(days.includes(L.hariIni()) ? L.hariIni() : "Senin");
  const sl = L.jadwalAll().filter(j => j.guru === st.id && j.hari === hari).sort((x, y) => x.jam.localeCompare(y.jam));
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Jadwal Saya</h1><p>${st.nama}</p></div></div><${Seg} small items=${days.map(h => [h, h.slice(0, 3)])} value=${hari} onChange=${setHari} /></div>
    <div class="wrap">${a ? html`<${Card} title=${hari === "Sabtu" ? "Halaqah · Sabtu hanya Shubuh" : "Halaqah"}><div class="list">${L.sesiHariNama(hari).map(s => html`<${Row} name=${"Halaqah " + s} sub=${`${a.nama} · ${L.santriHalaqah(a.id).length} santri`} icon=${html`<${Icon} n=${s === "Malam" ? "moon" : "sun"} s=${18} />`} onClick=${hari === L.hariIni() ? () => nav.go("absenHalaqah", { sesi: s }) : null} />`)}</div></${Card}>` : null}
    ${st.roles.includes("guru_mapel") ? html`<${Card} title="Mengajar">${sl.length ? sl.map(j => { const jm = L.jamById(j.jam); return html`<button class="sched" onClick=${() => hari === L.hariIni() && nav.go("absenKelas", { jid: j.id, kelas: j.kelas, mapel: j.mapel })}><span class="tm">${jm.nama}<small>${jm.mulai}–${jm.selesai}</small></span><span style="flex:1"><b>${L.mapelById(j.mapel).nama} · ${j.kelas}</b><div class="small">${L.santriKelas(j.kelas).length} santri</div></span></button>`; })
      : html`<${Empty} t=${hari === "Sabtu" ? "Tidak ada KBM mapel hari Sabtu. KBM berjalan Senin–Jumat." : `Tidak ada jadwal mengajar hari ${hari}.`} icon="calendar" />`}</${Card}>` : null}
    ${!a && !st.roles.includes("guru_mapel") ? html`<${Card}><${Empty} t="Akun ini tidak punya jadwal mengajar atau halaqah." icon="calendar" /></${Card}>` : null}</div>`;
}

export function CariSantri() {
  useApp();
  const [q, setQ] = useState(""); const list = L.santriScope(nav.user).filter(s => s.nama.toLowerCase().includes(q.toLowerCase()));
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Cari Santri</h1><p>${list.length} santri sesuai akses Anda</p></div></div></div>
    <div class="wrap"><${SearchBox} value=${q} onInput=${setQ} /><${Card}><div class="list">${list.slice(0, 80).map(s => html`<${Row} name=${s.nama} sub=${`Kelas ${s.kelas} · ${L.asramaById(s.asrama).nama}`} onClick=${() => nav.go("santri", { sid: s.id })} />`)}</div></${Card}></div>`;
}

export function RiwayatSaya() {
  useApp();
  const m = me(); const [sel, setSel] = useState(null); const [n, setN] = useState(40);
  const ev = kumpulRiwayat(m.id, false);
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Riwayat</h1><p>Hanya yang Anda catat · ketuk untuk ubah atau hapus</p></div></div></div>
    <div class="wrap"><${Card}>${ev.length ? html`<div class="list">${ev.slice(0, n).map(x => { const e = entriRiwayat(x.col, x.list), r = x.list[0];
      return html`<${Row} name=${e.jud} sub=${`${e.det} · ${L.fmtShort(L.ymd(new Date(x.ts)))} ${L.fmtJam(x.ts)}`} icon=${html`<${Icon} n=${e.ic} s=${18} />`}
        right=${r.diubah ? html`<${Pill} t="Dikoreksi" tone="blue" />` : null} onClick=${() => setSel(x)} />`; })}</div>
      ${ev.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 40)}>Tampilkan lebih banyak</${Btn}>` : null}` : html`<${Empty} t="Belum ada catatan. Coba isi absen atau setoran." icon="clock" />`}</${Card}></div>
    ${sel ? html`<${KoreksiSheet} item=${sel} onClose=${() => setSel(null)} />` : null}`;
}

export function Akun() {
  useApp();
  const u = nav.user, st = u.kind === "staff" ? me() : null, sa = u.kind === "wali" ? L.santriById(u.id) : null;
  const [ask, setAsk] = useState(false);
  const item = (ic, t, sub, go, tone) => html`<button class="menu-row" onClick=${go}><span class=${"mr-ic " + (tone || "")}><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}${sub ? html`<small>${sub}</small>` : null}</span><${Icon} n="right" s=${18} /></button>`;
  const pengawas = st && st.roles.some(r => ["mudir", "admin", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r)), pr = st ? get("profil", st.id) : null;
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Akun</h1></div></div></div>
    <div class="wrap">
      <div class="acc-head"><${FotoAv} src=${fotoUser(u)} nama=${st ? st.pendek : sa.nama} size=${58} />
        <span class="acc-t"><b>${st ? st.nama : "Wali " + sa.nama}</b><small>${st ? st.roles.map(r => L.ROLE_LABEL[r]).join(" · ") : `Kelas ${sa.kelas} · ${L.asramaById(sa.asrama).nama}`}</small></span></div>
      ${st ? html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil", pr ? "Biodata & foto profil" : "Lengkapi biodata & foto profil", () => nav.go("profil"), "green")}${item("lock", "Keamanan", "Username & kata sandi", () => nav.go("keamanan"), "blue")}</div>`
        : html`<${Section} t="Akun saya" /><div class="group">${item("user", "Profil Ananda", fotoUser(u) ? "Biodata & foto profil" : "Biodata · tambahkan foto profil", () => nav.go("waliProfil"), "green")}</div>`}
      ${pengawas ? html`<${Section} t="Pengawasan" /><div class="group">${item("clipboard", "Log perubahan data", "Jejak koreksi & penghapusan", () => nav.go("logUbah"), "gold")}</div>` : null}
      <${Section} t="Informasi" /><div class="group">${item("bookopen", "Bantuan", null, () => nav.go("bantuan"), "teal")}${item("shield", "Kebijakan Privasi", null, () => nav.go("privasi"), "purple")}${item("settings", "Tentang aplikasi", VERSI, () => nav.go("tentang"), "slate")}</div>
      <div class="group mt12"><button class="menu-row out" onClick=${() => setAsk(true)}><span class="mr-ic red"><${Icon} n="logout" s=${20} /></span><span class="mr-t">Keluar</span></button></div>
      <p class="fab-note">Muawanah<b style="color:#E2A93B">Ku</b> ${VERSI} · Pondok Tahfidz Modern Kampung Qur'an Al Muawanah</p>
    <${Confirm} open=${ask} danger title="Keluar dari akun?" text=${st ? "Anda perlu memasukkan username dan kata sandi lagi untuk masuk." : "Anda perlu memasukkan kode akses lagi untuk masuk."} yes="Keluar" onYes=${() => { setAsk(false); nav.setUser(null); }} onNo=${() => setAsk(false)} /></div>`;
}

// ---------------- wali ----------------
export function WaliBeranda() {
  useApp();
  const s = L.santriById(nav.user.id), a = L.asramaById(s.asrama);
  const kab = [];
  L.setoranSantri(s.id).forEach(r => kab.push([r.ts, r.jenis === "tasmi" ? `Tasmi' Juz ${r.juz} ${r.lulus ? "lulus" : "diulang"} · nilai ${r.nilai}` : r.jenis === "ziyadah" ? `Ziyadah ${r.baris} baris · nilai ${r.nilai}` : `${r.jenis === "manzil" ? "Manzil" : "Murojaah"} · nilai ${r.nilai}`, "bookopen"]));
  all("izin").filter(i => i.santri === s.id).forEach(i => kab.push([i.ts, `Izin ${i.jenis.toLowerCase()} sampai ${L.fmtDT(i.kembali)}`, "door"]));
  all("bap").filter(b => b.santri === s.id).forEach(b => kab.push([b.ts, `Catatan: ${b.pelanggaranNama}`, "clipboard"]));
  L.motdCatatan(s.id).forEach(c => kab.push([c.ts || 0, `${c.st === "A" ? "Alpa" : "Masbuq"} ${L.WAKTU.find(x => x[0] === c.waktu)[1]} · pelanggaran ringan`, "moon"]));
  kab.sort((x, y) => y[0] - x[0]);
  const peng = all("pengumuman").sort((x, y) => y.ts - x.ts).slice(0, 2);
  const h = L.hafalan(s), c = L.capaianJuz(s);
  return html`<${HomeTop} nama=${"Wali " + (s.panggilan || s.nama.split(" ")[0])} sub=${`${s.nama} · Kelas ${s.kelas} · ${a.nama}`} bell=${newPeng()} foto=${fotoUser(nav.user)}>
      <div class="sum"><div class="sum-in"><small>Total hafalan ananda</small><div class="sum-big">${L.fmtJumlah(h)}</div>
        <div class="sum-row"><span>Semester ini <b>${c.juz.toLocaleString("id-ID")}/${c.target} juz</b></span><span>${h.khatam ? "Khatam 30 juz" : `Sedang Juz ${h.aktif}`}</span></div>
        <span class="sum-bar"><i style=${`width:${c.pct}%`}></i></span></div>
        <button class="sum-go" onClick=${() => nav.setTab("hafalan")}><span>Lihat perkembangan hafalan</span><${Icon} n="right" s=${20} w=${2.4} /></button></div>
      <${Pintas} items=${[["quran", "Hafalan", "emerald", () => nav.setTab("hafalan")], ["pintu", "Izin", "coral", () => nav.setTab("izin")], ["orang", "Ananda", "blue", () => nav.setTab("ananda")], aiAda() ? ["obrolan", "Asisten AI", "purple", () => nav.go("asisten")] : ["toa", "Pengumuman", "gold", () => nav.go("pengumuman")]]} /></${HomeTop}>
    <div class="wrap"><${HafalanCard} s=${s} />
    ${(() => { const rg = L.periodeRange("bulanan"), kh = L.kehadiranHalaqah(s.id, rg), mp = L.mutPersen(s.id, rg), po = L.poinSantri(s.id);
      return html`<${Card} title="Bulan ini" right=${html`<small>${rg.label}</small>`}><div class="stats"><${Stat} label="Hadir halaqah" value=${kh.pct == null ? "—" : kh.pct + "%"} /><${Stat} label="Mutaba'ah" value=${mp.ibadah == null ? "—" : Math.round((mp.ibadah + mp.adab) / 2) + "%"} /><${Stat} label="Poin catatan" value=${po.total} tone=${po.total ? "gold" : ""} /></div></${Card}>`; })()}
    <${KartuAI} judul="Ringkasan untuk Ayah/Bunda" tombol="Buat ringkasan perkembangan" ket="AI merangkum perkembangan ananda dari data pondok dalam bahasa yang mudah dipahami." buat=${() => ringkasWali(s)} />
    <${Card} title="Kabar terbaru">${kab.length ? html`<div class="list">${kab.slice(0, 6).map(([ts, t, ic]) => html`<${Row} name=${t} sub=${ts ? `${L.fmtTgl(L.ymd(new Date(ts)))}` : ""} icon=${html`<${Icon} n=${ic} s=${18} />`} />`)}</div>` : html`<${Empty} t="Belum ada kabar baru tentang ananda." icon="heart" />`}</${Card}>
</div>`;
}
export function WaliHafalan() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Hafalan Ananda</h1><p>${s.nama}</p></div></div></div><div class="wrap"><${HafalanCard} s=${s} /><${Section} t="Riwayat setoran dan tasmi'" /><${Card}><${RiwayatSetoran} sid=${s.id} n=${20} /></${Card}></div>`;
}
export function WaliAnanda() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Ananda</h1><p>${s.nama} · Kelas ${s.kelas}</p></div></div></div><div class="wrap"><${KehadiranCard} s=${s} />
    <${Card} title="Nilai projek"><div class="list">${DATA.mapel.map(m => { const d = get("nilaiMapel", L.nilaiKey(m.id, s.kelas)), v = d && d.projek ? d.projek[s.id] : null, kk = L.kehadiranKelas(s.id, m.id);
      const pj = d && d.projekList ? d.projekList.map(p => [p.nama, ((d.projekNilai || {})[p.id] || {})[s.id]]).filter(([, x]) => x !== "" && x != null) : [];
      return html`<${Row} name=${m.nama} sub=${`${pj.length ? pj.map(([n, x]) => `${n}: ${x}`).join(" · ") + " · " : ""}Kehadiran kelas ${kk.pct == null ? "—" : kk.pct + "%"}`} icon=${html`<${Icon} n="award" s=${18} />`} right=${v == null || v === "" ? html`<${Pill} t="Belum" tone="muted" />` : html`<${Pill} t=${(pj.length > 1 ? "Rata " : "Projek ") + v} tone=${v >= 70 ? "green" : "red"} />`} />`; })}</div></${Card}>
    <p class="fab-note">Nilai PTS, PAS, dan rapor dibagikan saat pembagian rapor, tidak tampil di aplikasi.</p></div>`;
}
export function WaliIzin() {
  useApp(); const s = L.santriById(nav.user.id);
  return html`<div class="sub-h bigt"><div class="sub-row"><div class="sub-t"><h1>Izin & Catatan</h1><p>${s.nama}</p></div></div></div><div class="wrap">
    <p class="hint">Untuk izin pulang atau keluar, hubungi Wadir Kesantrian Pondok ${L.pondokOfSantri(s)}. Setelah disetujui, izin tampil di sini.</p><${CatatanCard} s=${s} /></div>`;
}
