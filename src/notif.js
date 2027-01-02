// Notifikasi HP (push) — Firebase Cloud Messaging untuk web.
// HP mendaftar sekali (izin + alamat notifikasi disimpan di mk_pushToken); pengirimnya jadwal otomatis GitHub Actions (tools/notif).
// Kunci Web Push (VAPID, publik) diisi Admin di layar Notifikasi → disimpan di Kalender/setelan.
import { diAndroid, diIos } from "./dalam_android.js";
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Btn, Card, Field, GeserBuang } from "./ui.js";
import { S, put, tulisLangsung, hapusLangsung, toast, sebelumKeluar } from "./store.js";
import { firebaseApp, V, imp } from "./cloud.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { untukServer } from "./sholat_atur.js";

const LS = "mk_push", LS_TUTUP = "mk_push_ajak_tutup";
const baca = () => { try { return JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) { return null; } };
const tulis = v => { try { v ? localStorage.setItem(LS, JSON.stringify(v)) : localStorage.removeItem(LS); } catch (e) { } };
const wali = () => nav.user && nav.user.kind === "wali";
export const vapid = () => String(L.setelan().vapid || "").trim();

export function kategori() {
  if (wali()) return [["harian", "Kabar setoran & harian ananda", "Langsung saat ananda setor hafalan baru; murojaah, manzil, dan kehadiran dirangkum setiap malam; ringkasan bulanan tiap tanggal 1"], ["izin", "Izin & kepulangan", "Saat ananda izin keluar dan saat sudah kembali ke pondok"],
    ["tasmi", "Kabar Pondok", "Foto ananda yang ditandai ustadz, tasmi' lulus, selesai juz, foto kegiatan & story baru, Barakallah dan komentar untuk kabar ananda, balasan komentar Anda"], ["info", "Info pondok", "Pengumuman, libur, dan catatan penting dari pondok"], ["sholat", "Waktu sholat", "15 menit sebelumnya dan saat masuk waktu (jadwal Kemenag, Metro). Tiap waktu diatur di Jadwal Sholat"]];
  const m = me() || { roles: [] }, r = m.roles || [], out = [["sholat", "Waktu sholat", "15 menit sebelumnya dan saat masuk waktu (jadwal Kemenag, Metro). Tiap waktu diatur di Jadwal Sholat"]];
  const hq = L.HALAQAH.some(h => h.guru === m.id), asr = L.ASRAMA.some(a => a.musyrif === m.id), mp = (m.ajar || []).length || L.jadwalAll().some(j => j.guru === m.id);
  if (hq) out.push(["hq", "Halaqah", "Absen saat sesi mulai, pengingat bila belum diabsen, santri yang belum setor ziyadah"]);
  if (mp) out.push(["kbm", "KBM mapel", "Absen kelas 15 menit setelah jam masuk, jurnal setelah jam selesai"]);
  if (asr) out.push(["mut", "Mutaba'ah", "Pengingat 20.30 dan sisa santri yang belum diisi (Senin–Jumat)"]);
  if (asr || r.some(x => ["wadir_kesantrian", "mudir"].includes(x))) out.push(["izin", "Kesantrian", "Izin baru, santri melewati batas izin, BAP baru"]);
  if (r.some(x => ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "yayasan"].includes(x))) out.push(["rh", "Pantauan pimpinan", "Ringkasan harian 21.30, izin guru, santri lulus tasmi'"]);
  out.push(["kabar", "Kabar Pondok", "Tasmi' lulus, selesai juz, foto kegiatan & story baru, balasan dan ❤ pada komentar Anda"], ["info", "Info pondok", "Milad santri dan staf pada hari H, pengumuman resmi, dan libur pondok"], ["laporan", "Laporan terbit", "Laporan pekanan (Sabtu 10.00), bulanan, mid, semester"]);
  return out;
}
const katBawaan = () => Object.fromEntries(kategori().map(([k]) => [k, true]));
const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const terpasang = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
export function statusPush() {
  if (diIos()) return "app-ios"; // notifikasi web tidak ada di dalam aplikasi iPhone
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return ios() && !terpasang() ? "ios-pasang" : "tidak-didukung";
  if (!window.isSecureContext) return "tidak-didukung";
  if (Notification.permission === "denied") return "diblokir";
  const x = dataHP(); if (x && nav.user && x.akun[nav.user.id] && Notification.permission === "granted") return "aktif";
  if (!vapid()) return "belum-siap";
  return "mati";
}
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40); }
async function daftarSW() { let r = await navigator.serviceWorker.getRegistration(); if (!r) r = await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; return r; }
async function messaging() { const m = await imp(`https://www.gstatic.com/firebasejs/${V}/firebase-messaging.js`); return { m, msg: m.getMessaging(firebaseApp()) }; }
const perangkat = () => { const u = navigator.userAgent; return diAndroid() ? "Aplikasi Android" : diIos() ? "Aplikasi iPhone" : /Android/.test(u) ? "Android" : ios() ? "iPhone/iPad" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Perangkat lain"; };

// Satu HP bisa menerima notifikasi untuk BEBERAPA akun (seperti IG): setiap akun yang pernah masuk & mengaktifkan
// tetap terdaftar walau keluar/ganti akun. Data di HP: { token, akun: { <uid>: { id, nama } }, segar }.
const dataHP = () => { const x = baca(); if (!x) return null; if (!x.akun && x.uid) return { token: x.token, akun: { [x.uid]: { id: x.id } }, segar: x.segar }; return x.akun ? x : null; };
const namaAkun = u => (u.kind === "wali" ? "Wali " + ((L.santriById(u.id) || {}).nama || "") : (me() || {}).nama || u.id);
async function ambilToken() {
  const reg = await daftarSW(), { m, msg } = await messaging();
  return m.getToken(msg, { vapidKey: vapid(), serviceWorkerRegistration: reg });
}
async function daftarkanAkun(token) {
  const u = nav.user, id = (await sha(token)) + "_" + String(u.id).replace(/[^\w-]/g, "");
  await tulisLangsung("pushToken", id, { token, jenis: u.kind === "wali" ? "wali" : "staff", uid: u.id, perangkat: perangkat(), sholat: untukServer(), ts: Date.now() });
  const x = dataHP() || { akun: {} };
  tulis({ token, akun: { ...(x.token === token ? x.akun : {}), [u.id]: { id, nama: namaAkun(u) } }, segar: Date.now() });
}
export async function aktifkan() {
  if (!firebaseApp()) throw new Error("Notifikasi hanya bisa diaktifkan di versi online.");
  if (!vapid()) throw new Error("Notifikasi belum disiapkan Admin (kunci Web Push belum diisi).");
  const izin = await Notification.requestPermission();
  if (izin !== "granted") throw new Error(izin === "denied" ? "Izin notifikasi ditolak. Buka pengaturan browser/HP untuk mengizinkan." : "Izin notifikasi belum diberikan.");
  const token = await ambilToken();
  if (!token) throw new Error("HP ini belum bisa menerima notifikasi. Coba lagi.");
  await daftarkanAkun(token);
  return true;
}
export const akunTerdaftar = () => { const x = dataHP(); return x ? Object.entries(x.akun).map(([uid, v]) => ({ uid, ...v })) : []; };
export async function lepasAkun(uid) { const x = dataHP(); if (!x || !x.akun[uid]) return; await hapusLangsung("pushToken", x.akun[uid].id); const akun = { ...x.akun }; delete akun[uid]; tulis({ ...x, akun }); }
export async function matikan() {
  const x = dataHP(); if (!x) return;
  for (const v of Object.values(x.akun)) await hapusLangsung("pushToken", v.id);
  try { const { m, msg } = await messaging(); await m.deleteToken(msg); } catch (e) { }
  tulis(null);
}
export async function ujiServer() {
  const u = nav.user; await tulisLangsung("ujiNotif", `${u.id}_${Date.now()}`, { uid: u.id, jenis: u.kind === "wali" ? "wali" : "staff", ts: Date.now() });
}
export async function cobaNotif() {
  const reg = await daftarSW();
  await reg.showNotification("MuawanahQu", { body: "Notifikasi sudah aktif di HP ini. Pengingat akan muncul sesuai jadwal.", icon: "icon-192.png", badge: "badge-96.png", tag: "uji", data: { buka: { s: "notifikasi" } } });
}
// Otomatis: bila izin notifikasi HP sudah ada, akun yang sedang masuk langsung didaftarkan (tanpa menekan tombol);
// juga memperbarui bila alamat notifikasi HP berganti. Dicoba ulang bila data pondok belum termuat.
let _otomatis = null, _ulang = 0;
export function otomatisPush() {
  if (_otomatis) return _otomatis;
  _otomatis = (async () => {
    try {
      if (!nav.user || nav.user.kind === "tamu" || !("Notification" in window) || Notification.permission !== "granted" || !window.isSecureContext) return;
      if (!vapid() || !firebaseApp()) { if (_ulang++ < 10) setTimeout(otomatisPush, 3000); return; }
      _ulang = 0;
      const x = dataHP();
      if (x && x.akun[nav.user.id] && Date.now() - (x.segar || 0) < 864e5) return;
      const token = await ambilToken(); if (!token) return;
      if (x && x.token && x.token !== token) { for (const v of Object.values(x.akun)) await hapusLangsung("pushToken", v.id); tulis(null); }
      await daftarkanAkun(token);
    } catch (e) { console.warn("notifikasi otomatis", e); } finally { _otomatis = null; }
  })();
  return _otomatis;
}
// Pilihan waktu sholat berubah: ditulis ke alamat notifikasi HP ini, ditunggu sebentar supaya beberapa ketukan beruntun cukup sekali tulis.
let _tundaSholat = 0;
export function kirimAturSholat() { clearTimeout(_tundaSholat); _tundaSholat = setTimeout(() => { const x = dataHP(); if (x && x.token && nav.user && x.akun[nav.user.id] && firebaseApp()) daftarkanAkun(x.token).catch(e => console.warn("atur sholat", e)); }, 1500); }
export const segarkanPush = otomatisPush;

// ---------- buka layar dari notifikasi ----------
export function bukaDariNotif(b) {
  try { const o = typeof b === "string" ? JSON.parse(decodeURIComponent(b)) : b; if (o && o.s) nav.go(o.s, o.p || {}); } catch (e) { }
}
// buka rincian notifikasi (x = { k kunci, j judul, i isi, c kategori, t waktu, b buka })
// pesan (DM) langsung membuka ruang obrolan, seperti Instagram
export const bukaRinci = x => { if (!x || !nav.user) return; if (String(x.k || "").startsWith("dm:")) return nav.setTab("kabarTab"); nav.go("notifRinci", { x }); };
// v6.38 (keputusan pengguna, "seperti WA"): ketuk notifikasi HP → langsung ke layar yang dituju sesuai isinya.
// Tujuan dari data notifikasi (x.b) bila ada; sebagian ditentukan dari kunci notifikasi. Tanpa tujuan → halaman rincian.
const KABAR_TAB = { wali: "kabarTab", staff: "kabarTab" };
export function tujuanNotif(x, SCREENS) {
  if (!x || !nav.user) return null;
  const k = String(x.k || ""), [jenis, a1, a2] = k.split(":"), wl = nav.user.kind === "wali";
  const tab = t => () => nav.setTab(t), ke = (sc, p) => (SCREENS[sc] ? () => nav.go(sc, p || {}) : null);
  if (jenis === "ml" && a1 && a2) return ke("kabar", { id: `milad-santri-${a1}-${a2}` });
  if (jenis === "mg" && a1 && a2) return ke("kabar", { id: `milad-staff-${a1}-${a2}` });
  if (wl) { // akun wali: tujuan khusus orang tua
    if (/^(izb|izk|izs|iz|bapw)$/.test(jenis)) return ke("waliIzin");
    if (/^(kw|momen|lb|lbr|lb\d+)$/.test(jenis)) return tab("home");
    if (jenis === "setor" || jenis === "simak") return tab("hafalan");
  }
  let b = x.b; if (typeof b === "string" && b) { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (b && b.s === "tab" && b.p && b.p.tab) return tab(b.p.tab);
  if (b && b.s === "cari") return wl ? null : tab("cari");
  const HQ = ["absenHalaqah", "setorList", "ziyadah", "murojaah"]; // layar milik guru halaqah: hanya bila akun ini memegang halaqah
  if (b && HQ.includes(b.s) && !L.HALAQAH.some(h => h.guru === nav.user.id) && !((b.p || {}).ganti && L.digantikan(nav.user.id).length)) return null;
  if (b && b.s && SCREENS[b.s]) return ke(b.s, b.p);
  if (jenis === "rh") return ke("laporan");
  if (jenis.startsWith("kabar") || jenis === "dm") return tab(KABAR_TAB[nav.user.kind] || "kabarTab");
  return null;
}

// v6.41: aplikasi baru dibuka dari notifikasi → tujuan dijalankan SETELAH akun dipulihkan (dulu tujuan dibuka lalu
// tertimpa pemulihan akun → hanya Beranda). SW juga menitip tujuan di simpanan HP (iPhone kadang tidak meneruskan alamat/pesan).
let _siap = false, _cekTitip = null, bukaTautanTamu = () => { };
export const pasangTautanTamu = f => { bukaTautanTamu = f; }; // v8.72 tautan Kabar yang dibagikan, dibuka tanpa akun
export function aplikasiSiap() { _siap = true; if (_cekTitip) setTimeout(_cekTitip, 50); }
export function pasangBukaNotif(SCREENS) {
  let tunda = null; // dibuka dari notifikasi sebelum akun siap → buka setelah masuk
  const jalan = o => { if (!o) return; if (!nav.user || !_siap) { tunda = o; return; } if (nav.user.kind === "tamu") { bukaTautanTamu(o); return; } if (o.rinci) { const f = !o.rinciSaja && tujuanNotif(o.rinci, SCREENS); if (f) f(); else bukaRinci(o.rinci); } else if (o.s === "cari" && nav.user.kind !== "wali") nav.setTab("cari"); else if (o.s === "tab" && o.p && o.p.tab) nav.setTab(o.p.tab); else if (o.s && SCREENS[o.s]) nav.go(o.s, o.p || {}); };
  const cek = () => { const m = location.hash.match(/^#(buka|notif|rinci|kabar)=(.+)$/); if (!m) return; history.replaceState(null, "", location.pathname + location.search);
    try { if (m[1] === "kabar") { jalan({ s: "kabar", p: { id: decodeURIComponent(m[2]) } }); return; } const o = JSON.parse(decodeURIComponent(m[2])); jalan(m[1] === "buka" ? o : { rinci: o, rinciSaja: m[1] === "rinci" }); } catch (e) { } };
  const titip = async () => { try { if (!("caches" in window)) return; const c = await caches.open("mk-notif"), r = await c.match("/__notif"); if (!r) return; await c.delete("/__notif");
      const d = await r.json(); if (!d || Date.now() - (d.t || 0) > 120000 || !d.pesan) return; const p = d.pesan; if (p.rinci) jalan({ rinci: p.rinci, rinciSaja: !!p.rinciSaja }); else if (p.buka) jalan(p.buka); } catch (e) { } };
  _cekTitip = () => { cek(); titip(); };
  setTimeout(cek, 600); window.addEventListener("hashchange", cek); setTimeout(titip, 700);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(titip, 250); });
  setInterval(() => { if (tunda && nav.user && _siap) { const o = tunda; tunda = null; setTimeout(() => jalan(o), 300); } }, 700);
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { const d = e.data || {}; if (d.kotak) { mulaiKotak(); return; } if (d.rinci || d.buka) { caches && caches.open("mk-notif").then(c => c.delete("/__notif")).catch(() => { }); } if (d.rinci) jalan({ rinci: d.rinci, rinciSaja: !!d.rinciSaja }); else if (d.buka) jalan(d.buka); });
}

// ---------- ajakan di Beranda ----------
export function AjakNotif() {
  useApp();
  const [tutup, setTutup] = useState(() => { try { return Number(localStorage.getItem(LS_TUTUP) || 0) > Date.now(); } catch (e) { return false; } });
  const [sibuk, setSibuk] = useState(false), [, segar] = useState(0), st = statusPush();
  useEffect(() => { if (st === "mati" && Notification.permission === "granted") otomatisPush().then(() => segar(n => n + 1)); }, [st, nav.user && nav.user.id]);
  if (tutup || !["mati", "ios-pasang"].includes(st) || !nav.user || (st === "mati" && Notification.permission === "granted")) return null;
  const sembunyi = e => { e.stopPropagation(); try { localStorage.setItem(LS_TUTUP, String(Date.now() + 14 * 864e5)); } catch (x) { } setTutup(true); };
  const ketuk = async () => { if (st !== "mati") return nav.go("notifikasi"); setSibuk(true); try { await aktifkan(); toast("Notifikasi aktif di HP ini"); } catch (e) { toast(e.message || "Gagal mengaktifkan.", "err"); } setSibuk(false); segar(n => n + 1); };
  return html`<div class="ajak-notif" role="button" tabIndex="0" onClick=${ketuk}>
    <span class="an-ic"><${Icon} n="bell" s=${21} /></span>
    <span class="an-t"><b>${st === "ios-pasang" ? "Pasang aplikasi untuk notifikasi" : sibuk ? "Mengaktifkan…" : "Ketuk untuk aktifkan notifikasi"}</b><small>${st === "ios-pasang" ? "Safari → Bagikan → Tambah ke Layar Utama, lalu buka dari ikon itu." : "Cukup sekali. Setelah diizinkan, notifikasi tetap aktif walau ganti akun."}</small></span>
    <button type="button" class="an-x" aria-label="Nanti saja" onClick=${sembunyi}><${Icon} n="x" s=${16} /></button></div>`;
}

// ---------- pengaturan notifikasi (lonceng → tombol gerigi; satu pintu, tidak ada di menu Akun) ----------
const JUDUL = { aktif: ["Notifikasi aktif", "HP ini menerima semua pengingat dan info untuk akun yang sedang masuk. Ganti akun pun tetap aktif."], mati: ["Notifikasi belum aktif", "Izinkan sekali saja. Setelah itu HP ini otomatis tersambung ke akun mana pun yang sedang masuk, selama izin di pengaturan HP tidak dimatikan."],
  diblokir: ["Notifikasi diblokir", "Izin notifikasi untuk aplikasi ini ditolak. Buka pengaturan browser/HP → Notifikasi → izinkan MuawanahQu, lalu kembali ke sini."],
  "app-ios": ["Info pondok ada di lonceng", "Di aplikasi iPhone, info pondok dibaca dari lonceng di Beranda dan belum muncul di layar HP. Adzan tetap berbunyi walau aplikasi ditutup. Aturnya di Jadwal Sholat."],
  "ios-pasang": ["Pasang aplikasi dulu", "Di iPhone/iPad, notifikasi hanya bisa diterima bila aplikasi dipasang: buka di Safari → tombol Bagikan → \"Tambah ke Layar Utama\", lalu buka dari ikon itu (minimal iOS 16.4)."],
  "tidak-didukung": ["Belum didukung di sini", "Browser ini tidak bisa menerima notifikasi. Pakai Chrome di Android, atau pasang aplikasi di iPhone lewat Safari."],
  "belum-siap": ["Menunggu Admin", "Notifikasi belum disiapkan. Admin perlu mengisi kunci Web Push sekali di halaman ini."] };
export function Notifikasi() {
  useApp();
  const [st, setSt] = useState(statusPush()), [sibuk, setSibuk] = useState(false), [kunci, setKunci] = useState(vapid()), akun = akunTerdaftar();
  useEffect(() => setSt(statusPush()), [S.ver]);
  const admin = !wali() && L.bolehKonten(me()), [j, k] = JUDUL[st] || JUDUL.mati, s0 = L.setelan();
  const jalan = async f => { setSibuk(true); try { await f(); } catch (e) { toast(e.message || "Gagal.", "err"); } setSibuk(false); setSt(statusPush()); };
  const simpanKunci = () => jalan(async () => { if (await put("kalender", "setelan", { ...((S.data.kalender || {}).setelan || {}), vapid: kunci.trim() })) toast("Kunci Web Push disimpan"); });
  return html`<${SubHeader} title="Pengaturan notifikasi" sub="Pengingat & info terbaru di HP" />
    <div class="wrap nt-wrap">
      <div class=${"nt-status " + st}><span class="nt-ic"><${Icon} n="bell" s=${24} /></span><div><b>${j}</b><p>${k}</p></div></div>
      ${st === "mati" ? html`<${Btn} icon="bell" disabled=${sibuk} onClick=${() => jalan(async () => { await aktifkan(); toast("Notifikasi aktif"); })}>${sibuk ? "Mengaktifkan…" : "Aktifkan notifikasi di HP ini"}</${Btn}>` : null}
      ${st === "aktif" ? html`<${Btn} icon="send" disabled=${sibuk} onClick=${() => jalan(async () => { await ujiServer(); toast("Permintaan uji terkirim. Notifikasi dari server muncul dalam ±5 menit, walau aplikasi ditutup."); })}>Kirim uji dari server</${Btn}>
      <div class="btn-row"><${Btn} kind="ghost" icon="bell" onClick=${() => jalan(cobaNotif)}>Coba tampilan</${Btn}><${Btn} kind="ghost" disabled=${sibuk} onClick=${() => jalan(async () => { await matikan(); toast("Notifikasi dimatikan di HP ini"); })}>Matikan semua</${Btn}></div>` : null}
      ${akun.length ? html`<${Card} title="Akun yang menerima notifikasi di HP ini">
        <div class="nt-akun">${akun.map(a => html`<div class="nt-ak"><span class="nt-cek"><${Icon} n="check" s=${14} w=${3} /></span><span><b>${a.nama || a.uid}</b><small>${a.uid === (nav.user || {}).id ? "Akun yang sedang dibuka" : "Tetap menerima walau sedang membuka akun lain"}</small></span>
          <button type="button" class="link" onClick=${() => jalan(async () => { await lepasAkun(a.uid); toast("Akun dilepas dari HP ini"); })}>Lepas</button></div>`)}</div>
        <p class="small" style="margin:10px 0 0">Seperti aplikasi lain: ganti akun tidak mematikan notifikasi. Akun yang pernah masuk di HP ini tetap menerima notifikasinya sampai dilepas.</p></${Card}>` : null}
      <${Card} title="Yang akan Anda terima">
        <ul class="nt-daftar">${kategori().map(([key, tt, d]) => html`<li><span class="nt-cek"><${Icon} n="check" s=${14} w=${3} /></span><span><b>${tt}</b><small>${d}</small></span></li>`)}</ul>
        <p class="small" style="margin:10px 0 0">Semua jenis notifikasi dikirim otomatis. Sabtu setelah pukul 10.00 dan Ahad tidak ada pengingat tugas.</p></${Card}>
      ${!wali() ? html`<${Card} title="Jadwal pengingat">
        <div class="nt-jadwal">
          <div><span>Halaqah Shubuh</span><b>${s0.jamHalaqah.Shubuh}</b></div><div><span>Halaqah Dhuha</span><b>${s0.jamHalaqah.Dhuha}</b></div><div><span>Halaqah Malam</span><b>${s0.jamHalaqah.Malam}</b></div>
          <div><span>KBM (bila belum diabsen)</span><b>${s0.kbmTunda} menit setelah masuk</b></div><div><span>Jurnal mengajar</span><b>Setelah jam selesai</b></div>
          <div><span>Mutaba'ah</span><b>${s0.jamMutabaah}</b></div><div><span>Laporan pekanan</span><b>Sabtu 10.00</b></div></div>
        <p class="small" style="margin:10px 0 0">Pengingat hanya dikirim bila input belum diisi, dan tidak dikirim saat hari libur. Jam bisa diubah di Kalender. Notifikasi bisa terlambat beberapa menit.</p></${Card}>` : null}
      ${admin ? html`<${Card} title="Pengaturan aplikasi">
        <${Field} label="Kunci Web Push (VAPID)" hint="Firebase Console → Project settings → Cloud Messaging → Web Push certificates → Key pair. Kunci ini publik, aman disimpan.">
          <input class="in" value=${kunci} placeholder="B…" onInput=${e => setKunci(e.target.value)} /></${Field}>
        <${Btn} kind="ghost" disabled=${sibuk || kunci.trim() === vapid()} onClick=${simpanKunci}>Simpan kunci</${Btn}>
        <label class="row" style="gap:10px;align-items:flex-start;margin-top:16px;cursor:pointer">
          <input type="checkbox" checked=${L.blazeAktif()} disabled=${sibuk} style="margin-top:3px;width:20px;height:20px" onChange=${e => { const v = e.target.checked; jalan(async () => { if (await put("kalender", "setelan", { ...((S.data.kalender || {}).setelan || {}), blaze: v })) toast(v ? "Fitur paket Blaze dinyalakan" : "Fitur paket Blaze dimatikan"); }); }} />
          <span><b>Fitur paket Blaze</b><br /><small class="muted">Foto story, album & video Beranda disimpan di Cloud Storage, dan story/pesan lama dihapus otomatis. Nyalakan hanya setelah aturan database terbaru di-Publish.</small></span></label></${Card}>` : null}
    </div>`;
}

// ================= Kotak notifikasi (riwayat seperti aplikasi asli) =================
import { dengarDoc } from "./cloud.js";
let _kotak = { uid: null, item: [], lepas: null };
const kunciKotak = () => (nav.user && nav.user.kind !== "tamu" ? (nav.user.kind === "wali" ? "w_" + nav.user.id : nav.user.id) : null);
const LS_BACA = () => "mk_kotak_baca_" + kunciKotak();
export function mulaiKotak() {
  const u = kunciKotak();
  if (_kotak.uid === u) { if (_kotak.siap) segarkanLencana(); return; } if (_kotak.lepas) _kotak.lepas();
  _kotak = { uid: u, item: [], lepas: null };
  if (!u || !firebaseApp()) return;
  _kotak.lepas = dengarDoc("kotak", u, (d, galat) => { _kotak.item = (d && d.item) || []; _kotak.siap = true; _kotak.galat = !!galat; segarkanLencana(); try { S.ver++; window.dispatchEvent(new Event("mk-kotak")); } catch (e) { } });
}
// v6.11 hemat kuota: kotak hanya 7 hari terakhir; waktu sholat & story baru tidak disimpan di kotak (hanya muncul di HP)
const KOTAK_HARI = 7, diKotak = x => x && x.c !== "sholat" && !String(x.k || "").startsWith("kabar-story:") && (x.t || 0) > Date.now() - KOTAK_HARI * 864e5;
// notifikasi yang digeser hilang dari HP ini saja; daftar aslinya di server tidak diubah dan habis sendiri setelah 7 hari
const LS_BUANG = () => "mk_kotak_buang_" + kunciKotak(), idNotif = x => `${x.t}|${x.k || x.j || ""}`;
let _buang = { k: null, l: [] };
function disembunyikan() { const k = LS_BUANG(); if (_buang.k !== k) { let l = []; try { l = JSON.parse(localStorage.getItem(k)) || []; } catch (e) { } _buang = { k, l }; } return _buang.l; }
function aturBuang(l) { _buang = { k: LS_BUANG(), l: l.slice(-300) }; try { localStorage.setItem(_buang.k, JSON.stringify(_buang.l)); } catch (e) { } segarkanLencana(); window.dispatchEvent(new Event("mk-kotak")); }
function buangNotif(x) { const id = idNotif(x); aturBuang([...disembunyikan(), id]); toast("Notifikasi dihapus dari HP ini", "ok", () => aturBuang(disembunyikan().filter(y => y !== id))); }
export const kotakItem = () => (!firebaseApp() && typeof window !== "undefined" && window.__KOTAK_UJI ? window.__KOTAK_UJI : _kotak.uid === kunciKotak() ? _kotak.item : []).filter(x => diKotak(x) && !disembunyikan().includes(idNotif(x))); // __KOTAK_UJI: hanya uji lokal
const terakhirBaca = () => { try { return Number(localStorage.getItem(LS_BACA()) || 0); } catch (e) { return 0; } };
export const kotakBelum = () => kotakItem().filter(x => x.t > terakhirBaca()).length;
export function tandaiKotakDibaca() { try { localStorage.setItem(LS_BACA(), String(Date.now())); } catch (e) { } segarkanLencana(); }
// lencana angka di ikon aplikasi (seperti aplikasi asli)
export async function segarkanLencana() {
  const n = kotakBelum();
  try { if (navigator.setAppBadge) n ? await navigator.setAppBadge(n) : await navigator.clearAppBadge(); } catch (e) { }
  try { const c = await caches.open("mk-lencana"); await c.put("/lencana", new Response(String(n))); } catch (e) { }
}
const IKON_KAT = { kbm: ["clock", "hijau"], izin: ["shield", "merah"], info: ["megaphone", "emas"], laporan: ["chart", "biru"], harian: ["heart", "ungu"] };
const lalu = t => { const d = (Date.now() - t) / 60e3; if (d < 1) return "baru saja"; if (d < 60) return Math.round(d) + " mnt"; if (d < 1440) return Math.round(d / 60) + " jam"; const h = Math.round(d / 1440); return h === 1 ? "kemarin" : h + " hari"; };
const kelompokWaktu = t => { const a = new Date(t), b = new Date(L.kini()); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); const h = Math.round((b - a) / 864e5); return h <= 0 ? "Hari ini" : h === 1 ? "Kemarin" : h < 7 ? "Pekan ini" : "Sebelumnya"; };
export function KotakNotif() {
  useApp();
  const [, segar] = useState(0);
  useEffect(() => { mulaiKotak(); const f = () => segar(n => n + 1); window.addEventListener("mk-kotak", f); const t0 = terakhirBaca(); setTimeout(() => tandaiKotakDibaca(), 1200); return () => { window.removeEventListener("mk-kotak", f); }; }, []);
  const item = kotakItem(), batas = terakhirBaca(), grup = [];
  item.forEach(x => { const g = kelompokWaktu(x.t); let o = grup.find(y => y.g === g); if (!o) grup.push((o = { g, l: [] })); o.l.push(x); });
  const st = statusPush();
  return html`<${SubHeader} title="Notifikasi" sub=${item.length ? `${kotakBelum()} belum dibaca` : "Pengingat & info terbaru"} right=${html`<button type="button" class="hdr-btn" aria-label="Pengaturan notifikasi" onClick=${() => nav.go("notifikasi")}><${Icon} n="settings" s=${21} /></button>`} />
    <div class="wrap kt-wrap">
      ${st !== "aktif" && st !== "app-ios" ? html`<button type="button" class="kt-ajak" onClick=${() => nav.go("notifikasi")}><${Icon} n="bell" s=${18} /><span>${st === "ios-pasang" ? "Pasang aplikasi agar notifikasi muncul di HP" : "Aktifkan agar notifikasi juga muncul di layar HP"}</span><${Icon} n="right" s=${16} /></button>` : null}
      <button type="button" class="kt-peng" onClick=${() => nav.go("pengumuman")}><${Icon} n="megaphone" s=${18} /><span>Pengumuman pondok</span><${Icon} n="right" s=${16} /></button>
      ${_kotak.galat ? html`<div class="kt-galat"><${Icon} n="alert" s=${18} /><span>Riwayat notifikasi belum bisa dimuat. ${nav.user && nav.user.kind !== "wali" ? "Admin perlu menekan Publish aturan database terbaru di Firebase Console." : "Coba buka lagi nanti."}</span></div>` : null}
      ${!item.length ? html`<div class="kt-kosong"><span><${Icon} n="bell" s=${30} /></span><b>Belum ada notifikasi</b><p>Pengingat input, pengumuman, izin, milad, dan laporan akan muncul di sini.</p></div>` : null}
      ${grup.map(o => html`<section class="kt-grp"><h3>${o.g}</h3><div class="kt-list">${o.l.map(x => { const [ic, w] = /^m[lg]5?:/.test(x.k || "") ? ["heart", "emas"] : IKON_KAT[x.c] || ["bell", "hijau"], baru = x.t > batas;
        return html`<${GeserBuang} key=${idNotif(x)} onBuang=${() => buangNotif(x)}><button type="button" class=${"kt-row" + (baru ? " baru" : "")} onClick=${() => bukaRinci(x)}>
          <span class=${"kt-ic " + w}><${Icon} n=${ic} s=${19} /></span>
          <span class="kt-t"><b>${x.j}</b>${x.i ? html`<small>${x.i}</small>` : null}<em>${lalu(x.t)}</em></span>${baru ? html`<i class="kt-dot"></i>` : null}</button></${GeserBuang}>`; })}</div></section>`)}
    </div>`;
}
