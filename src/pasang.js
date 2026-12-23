// Pasang aplikasi ke layar utama. v6.21: menangkap tawaran pasang dari browser (beforeinstallprompt).
// v8.93 (keputusan pengguna: "biar tidak pakai klik titik tiga, ada pengarahan & informasinya"): layar `pasangAplikasi` untuk semua akun + tamu.
//  Android/PC (Chrome, Edge, Samsung): satu tombol → jendela pasang browser. iPhone: Apple tidak mengizinkan tombol pasang → panduan bergambar.
//  Dibuka dari dalam Instagram/Facebook/TikTok → diarahkan ke Chrome/Safari dulu (di sana memang tidak bisa memasang).
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dariToko } from "./dalam_android.js";

let _tawar = null, _terpasang = false;
const LS = "mq:pasang-tutup", ALAMAT = "login.muawanahqu.com";
if (typeof window !== "undefined") {
  if (window.__mqPasang) _tawar = window.__mqPasang; // tertangkap di index.html sebelum aplikasi termuat
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); _tawar = e; segarkanTampilan(); });
  window.addEventListener("appinstalled", () => { _tawar = null; _terpasang = true; segarkanTampilan(); });
}
export const sudahDiLayarUtama = () => { try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; } catch (e) { return false; } };
export const bisaPasang = () => !!_tawar && !dariToko() && !_terpasang && !sudahDiLayarUtama();
export const perluPasang = () => !_terpasang && !sudahDiLayarUtama() && !dariToko();
export function jenisHp(u = typeof navigator === "undefined" ? "" : navigator.userAgent || "") {
  const ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), dalam = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(u);
  return ios ? (dalam ? "ios-dalam" : /CriOS/.test(u) ? "ios-chrome" : "ios") : /Android/.test(u) ? (dalam ? "android-dalam" : "android") : "pc";
}
export async function pasang() {
  if (!_tawar) { nav.go("pasangAplikasi"); return false; }
  const e = _tawar; _tawar = null; let ya = false;
  try { await e.prompt(); const r = await e.userChoice; ya = !!r && r.outcome === "accepted"; if (ya) { _terpasang = true; toast("Aplikasi sedang dipasang. Cari ikonnya di layar HP."); } } catch (x) { }
  segarkanTampilan(); return ya;
}
const tutupKini = () => { try { return Number(localStorage.getItem(LS) || 0) > Date.now(); } catch (e) { return false; } };
const tundaAjakan = () => { try { localStorage.setItem(LS, String(Date.now() + 14 * 864e5)); } catch (x) { } };

// kartu di Beranda akun (staf & wali): hanya bila browser menawarkan pemasangan
export function KartuPasang() {
  useApp(); const [tutup, setTutup] = useState(tutupKini);
  if (tutup || !bisaPasang()) return null;
  return html`<div class="ajak-notif ajak-pasang" role="button" tabIndex="0" onClick=${() => pasang()}>
    <span class="an-ic"><${Icon} n="download" s=${21} /></span>
    <span class="an-t"><b>Pasang MuawanahQu di layar utama</b><small>Sekali ketuk. Terbuka layar penuh seperti aplikasi biasa, lebih cepat, dan notifikasi lebih lancar.</small></span>
    <button type="button" class="an-x" aria-label="Nanti saja" onClick=${e => { e.stopPropagation(); tundaAjakan(); setTutup(true); }}><${Icon} n="x" s=${16} /></button></div>`;
}
// ajakan di Beranda tamu: semua jenis HP; bisa ditutup 14 hari (tetap ada di tab Pondok)
export function AjakPasangTamu() {
  useApp(); const [tutup, setTutup] = useState(tutupKini);
  if (tutup || !perluPasang()) return null;
  return html`<section class="ps-ajak"><img src="icon-192.png?v=3" alt="" /><div><b>Pasang aplikasi</b><small>Gratis, buka sekali ketuk dari layar HP.</small></div>
    <button type="button" class="ps-b" onClick=${() => pasang()}>Pasang</button><button type="button" class="ps-x" aria-label="Tutup ajakan pasang" onClick=${() => { tundaAjakan(); setTutup(true); }}><${Icon} n="x" s=${17} w=${2.4} /></button></section>`;
}

// ---------- layar panduan ----------
const IkonBagi = () => html`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9H6v12h12V9h-2M12 15V3M8.5 6.5 12 3l3.5 3.5" /></svg>`;
const IkonTambah = () => html`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><path d="M12 8v8M8 12h8" /></svg>`;
const Titik = () => html`<span class="ps-titik" aria-hidden="true"><i></i><i></i><i></i></span>`;
const Ikonnya = () => html`<span class="ps-hasil"><img src="icon-192.png?v=3" alt="" /><em>MuawanahQu</em></span>`;
const BAR = html`<span class="ps-bar"><i>‹</i><span>${ALAMAT}</span><b class="tunjuk"><${Titik} /></b></span>`;
const LANGKAH = {
  ios: [["Ketuk tombol Bagikan", "Di bawah layar Safari. Kalau yang terlihat tombol titik tiga, ketuk itu dulu, lalu pilih Bagikan.", html`<span class="ps-bar"><i>‹</i><span>${ALAMAT}</span><b class="tunjuk"><${IkonBagi} /></b><em>atau</em><b class="tunjuk"><${Titik} /></b></span>`],
    ["Pilih \"Tambah ke Layar Utama\"", "Geser daftarnya ke atas bila belum terlihat.", html`<span class="ps-daftar"><span>Tambah Penanda</span><span class="tunjuk">Tambah ke Layar Utama<${IkonTambah} /></span></span>`],
    ["Ketuk \"Tambah\"", "Tombolnya di kanan atas.", html`<span class="ps-tambah"><span>Batal</span><b>Tambah ke Layar Utama</b><span class="tunjuk">Tambah</span></span>`],
    ["Selesai", "Buka MuawanahQu dari ikonnya di layar HP.", html`<${Ikonnya} />`]],
  android: [["Ketuk titik tiga di kanan atas", "Di sebelah alamat situs, di Chrome.", BAR], ["Pilih \"Instal aplikasi\"", "Di sebagian HP tulisannya \"Tambahkan ke layar utama\".", html`<span class="ps-daftar"><span>Tab baru</span><span class="tunjuk">Instal aplikasi<${Icon} n="download" s=${20} /></span></span>`], ["Selesai", "Buka MuawanahQu dari ikonnya di layar HP.", html`<${Ikonnya} />`]],
  pc: [["Lihat ujung kanan kolom alamat", "Di Chrome atau Edge, klik ikon pasang di sana.", html`<span class="ps-bar"><i>‹</i><span>${ALAMAT}</span><b class="tunjuk"><${Icon} n="download" s=${20} /></b></span>`], ["Klik \"Instal\"", "Aplikasi terbuka di jendelanya sendiri.", html`<${Ikonnya} />`]],
};
LANGKAH["ios-chrome"] = [["Ketuk tombol Bagikan", "Di Chrome iPhone letaknya di ujung kanan kolom alamat.", html`<span class="ps-bar"><i>‹</i><span>${ALAMAT}</span><b class="tunjuk"><${IkonBagi} /></b></span>`], ...LANGKAH.ios.slice(1)];
const salinAlamat = async () => { try { await navigator.clipboard.writeText("https://" + ALAMAT); toast("Alamat disalin"); } catch (e) { toast("Belum bisa menyalin. Ketik " + ALAMAT, "info"); } };
export function PasangAplikasi() {
  useApp(); const hp = jenisHp(), sudah = !perluPasang(), langsung = bisaPasang(), dalam = hp.endsWith("dalam"), L = LANGKAH[hp] || LANGKAH.android;
  return html`<${SubHeader} title="Pasang aplikasi" /><div class="wrap ps">
    <section class="ps-atas"><img src="icon-192.png?v=3" alt="Ikon MuawanahQu" /><h2>MuawanahQu</h2><p>Aplikasi resmi Kampung Qur'an Al Muawanah. Gratis.</p>
      ${sudah ? html`<p class="ps-ok"><${Icon} n="check" s=${20} w=${2.8} />Sudah terpasang di HP ini</p>` : langsung ? html`<button type="button" class="ps-utama" onClick=${() => pasang()}><${Icon} n="download" s=${22} w=${2.4} />Pasang sekarang</button><small>Nanti muncul pertanyaan, ketuk "Instal".</small>`
        : hp === "android-dalam" ? html`<a class="ps-utama" href=${`intent://${ALAMAT}/#Intent;scheme=https;package=com.android.chrome;end`}>Buka di Chrome</a><small>Halaman ini terbuka di dalam aplikasi lain, jadi belum bisa dipasang dari sini.</small>`
        : hp === "ios-dalam" ? html`<button type="button" class="ps-utama" onClick=${salinAlamat}>Salin alamatnya</button><small>Halaman ini terbuka di dalam aplikasi lain. Buka Safari, tempel alamatnya, lalu buka menu ini lagi.</small>` : null}</section>
    ${sudah || langsung || dalam ? null : html`<h2 class="ps-j">${hp.startsWith("ios") ? "Caranya di iPhone" : hp === "pc" ? "Caranya di komputer" : "Caranya di Android"}</h2>
      <ol class="ps-l">${L.map(([a, b, g], i) => html`<li key=${i}><div class="ps-g" aria-hidden="true">${g}</div><div class="ps-t"><i>${i + 1}</i><div><b>${a}</b><p>${b}</p></div></div></li>`)}</ol>
      ${hp.startsWith("ios") ? html`<p class="ps-c">Apple memang mengharuskan cara ini untuk aplikasi di luar App Store. Cukup sekali saja.</p>` : null}`}
    <h2 class="ps-j">Kenapa dipasang?</h2>
    <ul class="ps-u">${[["Sekali ketuk", "Tidak perlu mengetik alamat atau mencari tautan."], ["Layar penuh", "Tanpa bilah browser, jadi lebih lega untuk membaca."], ["Bisa tanpa internet", "Al-Qur'an, doa, dan kitab yang sudah tersimpan tetap terbuka."]].map(([a, b]) => html`<li><${Icon} n="check" s=${19} w=${2.8} /><span><b>${a}</b>${b}</span></li>`)}</ul>
    <h2 class="ps-j">Yang sering ditanyakan</h2>
    <div class="ps-tj">${[["Apakah aman?", `Ya. Aplikasi ini dipasang dari alamat resmi pondok, ${ALAMAT}.`], ["Perlu diperbarui sendiri?", "Tidak. Aplikasi memperbarui dirinya saat dibuka dengan internet."], ["Perlu punya akun?", "Tidak. Al-Qur'an, doa, kitab, dan kabar pondok bisa dibuka siapa saja. Akun hanya untuk ustadz dan wali santri."], ["Bagaimana menghapusnya?", "Tekan lama ikonnya, lalu hapus seperti aplikasi lain."]].map(([t, j]) => html`<details><summary>${t}<${Icon} n="right" s=${17} w=${2.4} /></summary><p>${j}</p></details>`)}</div>
  </div>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__jenisHp = jenisHp;
