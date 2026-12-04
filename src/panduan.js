// v5.48 Panduan singkat saat pertama kali masuk (3 layar, sekali per jenis akun di HP ini; bisa dibuka lagi dari Bantuan)
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { Ikon } from "./ikon.js";

const KUNCI = k => "mq:panduan:" + k;
const sudah = k => { try { return !!localStorage.getItem(KUNCI(k)) || !!localStorage.getItem("mq:panduan-lewati"); } catch (e) { return true; } };
const tandai = k => { try { localStorage.setItem(KUNCI(k), "1"); } catch (e) { } };
let paksa = false;
export const bukaPanduan = () => { paksa = true; try { localStorage.removeItem("mq:panduan-lewati"); } catch (e) { } dispatchEvent(new Event("mq-panduan")); };

const ISI = {
  staff: [
    { ik: "quranI", w: "teal", t: "Selamat datang di MuawanahQu", p: "Semua tugas pondok dalam satu aplikasi: absen, setoran hafalan, mutaba'ah, rapor, dan kabar pondok. Menu di Beranda bisa diatur lewat tombol Atur." },
    { ik: "absen", w: "green", t: "Isi absen sekali ketuk", p: "Saat absen, semua santri sudah ditandai Hadir. Cukup ubah yang tidak hadir, lalu simpan. Tanpa sinyal pun tetap bisa — terkirim otomatis saat ada sinyal." },
    { ik: "lonceng", w: "purple", t: "Notifikasi, Kabar, dan Rekap", p: "Aktifkan notifikasi agar ada pengingat tugas. Tab Kabar berisi kabar & story pondok. Rekap diawali satu kalimat kesimpulan, rinciannya dibuka bila perlu." },
  ],
  wali: [
    { ik: "quranI", w: "teal", t: "Ahlan wa sahlan, Ayah/Bunda", p: "Di Beranda ada jadwal sholat dan kabar ananda hari ini: kehadiran halaqah, setoran, dan kegiatan di asrama." },
    { ik: "ziyadah", w: "green", t: "Hafalan & perkembangan ananda", p: "Tab Hafalan menampilkan juz yang sudah dihafal. Tab Ananda berisi ringkasan perkembangan bulanan." },
    { ik: "lonceng", w: "purple", t: "Kabar pondok & tanya ustadz", p: "Tab Kabar berisi kegiatan pondok. Bila ada yang ingin ditanyakan, gunakan tombol Tanya ustadz agar penjelasannya langsung dari ustadz." },
  ],
};
export function Panduan() {
  useApp();
  const [i, setI] = useState(0), [, segar] = useState(0);
  if (typeof window !== "undefined" && !window.__mqPanduan) { window.__mqPanduan = 1; addEventListener("mq-panduan", () => segar(v => v + 1)); }
  const u = nav.user; if (!u || nav.splash) return null;
  const k = u.kind === "wali" ? "wali" : "staff";
  if (!paksa && sudah(k)) return null;
  const isi = ISI[k], x = isi[i], akhir = i === isi.length - 1;
  const tutup = () => { tandai(k); paksa = false; setI(0); segar(v => v + 1); };
  return html`<div class="pd-bg" role="dialog" aria-modal="true" aria-label="Panduan singkat"><div class="pd">
    <button type="button" class="pd-lewati" onClick=${tutup}>Lewati</button>
    <div class="pd-ic"><${Ikon} n=${x.ik} warna=${x.w} s=${64} /></div>
    <h2>${x.t}</h2><p>${x.p}</p>
    <div class="pd-titik">${isi.map((_, j) => html`<i class=${j === i ? "on" : ""}></i>`)}</div>
    <div class="pd-aksi">${i ? html`<button type="button" class="pd-kembali" onClick=${() => setI(i - 1)}>Kembali</button>` : html`<span></span>`}
      <button type="button" class="pd-lanjut" onClick=${() => (akhir ? tutup() : setI(i + 1))}>${akhir ? "Mulai" : "Lanjut"}<${Icon} n=${akhir ? "check" : "right"} s=${18} /></button></div>
  </div></div>`;
}
