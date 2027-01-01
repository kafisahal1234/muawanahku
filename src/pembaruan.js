// v5.89 Pembaruan otomatis (keputusan pengguna: aplikasi memperbarui & menyegarkan sendiri, ada pemberitahuan).
// - Mengecek index.html (<meta name="mq-build">) tiap 2 menit saat aplikasi terbuka, saat kembali dibuka, dan saat sinyal kembali.
// - Versi baru ditemukan → pil kecil "Memperbarui aplikasi…" lalu muat ulang SENDIRI, hanya pada saat aman:
//   tidak sedang mengetik, tidak ada lembar/dialog terbuka, tidak ada input yang belum terkirim, tidak di tengah layar isian.
//   Bila belum aman: pil "Versi baru siap · Perbarui" (bisa diketuk), lalu tetap diperbarui otomatis begitu aman.
// - Setelah dimuat ulang: pemberitahuan "Aplikasi diperbarui ke vX".
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon } from "./ui.js";
import { S, toast } from "./store.js";
import { VERSI } from "./s_system.js";
import { adaRingkasan } from "./yangbaru.js";
import { sesiAktif as murottalAktif } from "./murottal.js";

const BUILD = typeof __BUILD__ !== "undefined" ? __BUILD__ : "";
const KUNCI_VERSI = "mq:versi-terpasang", KUNCI_PULIH = "mq:pembaruan-dari";
const CEK_MS = 2 * 60e3, TUNGGU_AMAN_MS = 4e3;
const bisaCek = () => !!BUILD && /^https?:$/.test(location.protocol) && window.top === window && !/claude|anthropic/.test(location.hostname);

let status = "", dengar = new Set(), sedangCek = null, terakhir = 0;
const set = s => { status = s; dengar.forEach(f => f(s)); };

// layar isian: jangan dimuat ulang saat guru sedang di tengah mengisi (absen, setoran, nilai, mutaba'ah, dll.)
const LAYAR_ISIAN = /^(adminGabung|absen|ziyadah|murojaah|tasmi|manzil|nilai|mutabaah|khidmah|jurnal|silabusEdit|silabusUnggah|formBap|suratIzin|izin|biodata|story|album|tahsin|editSantri|formAkun|berandaAtur|kalender|kinerja|giMain|giSeru|giFilm|kuisMain|kuisGame|kuisSambung|kuisBalita|kuisKeluarga|kuisPraktik|kuisJalan|kuisPeta|kuisLangkah|kuisMateri|kuisCerita|kuisPilah|belajarKuis|ulasan)/i;
// v6.84 (laporan pengguna: "diklik pdf dll malah refresh, loading masuk aplikasi"): dulu aplikasi dimuat ulang pada saat aman PERTAMA
// — sering tepat setelah pengguna mengetuk sesuatu, jadi terasa "diketuk lalu refresh". Kini saat aplikasi terlihat hanya dimuat
// ulang bila pengguna diam ≥ 45 dtk dan tidak sedang membaca (buku PDF, Al-Qur'an, dzikir); selain itu menunggu aplikasi ditutup /
// pindah aplikasi (tak terlihat) atau pengguna mengetuk pil "Versi baru siap · Perbarui".
const LAYAR_BACA = /^(bacaPdf|ebook|bukuTopik|tajwid|iqra|fiqih|tanyaKitab|maktabah|kitab|belajarKitab|quran|dzikir|tasbih|tafsir|kamusBahasa|laporanBagian|kabar|story|artikel|video|kuis)/i;
const DIAM_MS = 45e3;
let gerakTerakhir = Date.now();
const tandaiGerak = () => { gerakTerakhir = Date.now(); };
export function aman() {
  // v6.17: murottal sedang diputar/dijeda (termasuk saat HP terkunci) → JANGAN dimuat ulang (dulu pemutar mati & layar kunci "Tidak Diputar")
  try { if (murottalAktif()) return false; } catch (e) { }
  if (document.visibilityState === "hidden") return true; // tidak sedang dilihat → aman, saat dibuka sudah versi baru
  if (Date.now() - gerakTerakhir < DIAM_MS) return false;
  if (nav.top && LAYAR_BACA.test(nav.top.screen || "")) return false;
  if (S.antrean) return false;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
  if (document.querySelector(".sheet-bg, .sv-buka, .se-wrap, .story-ed, dialog[open]")) return false;
  if (nav.top && LAYAR_ISIAN.test(nav.top.screen || "")) return false;
  return true;
}
function muatUlang() {
  try { localStorage.setItem(KUNCI_PULIH, VERSI); } catch (e) { }
  set("memuat");
  setTimeout(() => location.reload(), 900);
}
// v26.3 berkas versi baru diunduh dulu sampai selesai, baru aplikasi dimuat ulang: tidak ada layar hijau menunggu unduhan saat sinyal lemah
async function siapkan(t) {
  const l = [...new Set(t.match(/app\.[0-9a-f]{10}\.(?:js|css)/g) || [])];
  try { for (const f of l) { if (typeof caches !== "undefined" && await caches.match("./" + f)) continue; const r = await fetch("./" + f); if (!r.ok) return false; await r.arrayBuffer(); } return true; } catch (e) { return false; }
}
// hasil: "baru" (versi baru sudah terunduh), "sama", atau "gagal"
async function periksa() {
  try {
    const r = await fetch("./index.html?cek=" + Date.now(), { cache: "no-store" }); if (!r.ok) return "gagal";
    const t = await r.text(); if (!t.includes('name="mq-build"')) return "gagal";
    if (t.includes(BUILD)) return "sama";
    if (!await siapkan(t)) return "gagal";
    if (status !== "memuat") set("siap"); coba(); return "baru";
  } catch (e) { return "gagal"; }
}
export async function cekVersi(paksa) {
  if (!bisaCek() || navigator.onLine === false) return "gagal";
  if (sedangCek) return sedangCek;
  if (!paksa && Date.now() - terakhir < 30e3) return "sama";
  terakhir = Date.now(); sedangCek = periksa();
  const h = await sedangCek; sedangCek = null; return h;
}
let tAman = 0;
function coba() {
  clearTimeout(tAman);
  if (status !== "siap") return;
  if (aman()) muatUlang(); else tAman = setTimeout(coba, TUNGGU_AMAN_MS);
}
// dipanggil sekali saat aplikasi mulai
export function pasangPembaruan() {
  // pemberitahuan setelah diperbarui
  try {
    const dari = localStorage.getItem(KUNCI_PULIH), lama = localStorage.getItem(KUNCI_VERSI);
    localStorage.setItem(KUNCI_VERSI, VERSI); localStorage.removeItem(KUNCI_PULIH);
    if ((dari || (lama && lama !== VERSI)) && !adaRingkasan()) setTimeout(() => toast(`Aplikasi diperbarui ke ${VERSI}`, "ok"), 1800);
  } catch (e) { }
  if (!bisaCek()) return;
  setInterval(() => { if (document.visibilityState === "visible") cekVersi(); }, CEK_MS);
  for (const e of ["pointerdown", "keydown", "wheel", "touchstart"]) window.addEventListener(e, tandaiGerak, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { tandaiGerak(); cekVersi(true); } else if (status === "siap" && aman()) muatUlang(); });
  window.addEventListener("online", () => cekVersi(true));
  window.addEventListener("focus", () => cekVersi());
  setTimeout(() => cekVersi(true), 15e3);
}
// pil kecil di atas layar (di bawah area status HP)
export function PilPembaruan() {
  const [s, setS] = useState(status);
  useEffect(() => { dengar.add(setS); return () => dengar.delete(setS); }, []);
  if (!s) return null;
  if (s === "memuat") return html`<div class="pil-baru" role="status"><span class="pb-putar" aria-hidden="true"></span>Memperbarui aplikasi…</div>`;
  return html`<button type="button" class="pil-baru siap" onClick=${muatUlang} aria-label="Versi baru siap. Ketuk untuk memperbarui"><${Icon} n="repeat" s=${14} w=${2.6} />Versi baru siap<b>Perbarui</b></button>`;
}
// v27.5 baris "Pembaruan aplikasi" di Akun (semua peran dan wali) dan Pengaturan tamu: ketuk untuk memeriksa, ketuk lagi untuk memperbarui.
// `bangun(ket, ketuk)` menggambar barisnya sesuai layar tempatnya.
export function BarisPembaruan({ bangun }) {
  const [s, setS] = useState(status), [ket, setKet] = useState("Ketuk untuk memeriksa");
  useEffect(() => { dengar.add(setS); return () => dengar.delete(setS); }, []);
  if (!bisaCek()) return null;
  const ketuk = async () => {
    if (s === "siap") return muatUlang(); if (s === "memuat") return;
    setKet("Memeriksa versi baru…"); const h = await cekVersi(true);
    setKet(h === "gagal" ? "Belum bisa memeriksa, periksa internet" : "Sudah versi terbaru");
  };
  return bangun(s === "siap" ? "Versi baru siap, ketuk untuk memperbarui" : s === "memuat" ? "Memperbarui aplikasi…" : ket, ketuk);
}
