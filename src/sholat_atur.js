// Pilihan waktu sholat tiap orang (v29.10): pemberitahuan per waktu, pengingat 15 menit, cara menghitung, lokasi ikut HP. Disimpan di HP saja.
// Kunci dan isinya sama dengan aplikasi HP (flutter_app/lib/atur_sholat.dart). Tanpa layar, supaya bisa diuji di node dan dipakai notif.js.
import { URUTAN, WAJIB, METODE } from "./sholat.js";

const KUNCI = "mq:sholat-atur";
export const MATI = 0, NOTIF = 1, ADZAN = 2;
// bawaan sama dengan sebelum ada pilihan: lima waktu dengan adzan (bila rekamannya sudah dipasang pondok), yang lain mati
export const bawaanWaktu = k => (WAJIB.includes(k) ? ADZAN : MATI);
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "null") || {}; } catch (e) { return {}; } };
export function rapikan(d) {
  const waktu = {}, koreksi = {};
  URUTAN.forEach(k => { const v = (d.waktu || {})[k]; waktu[k] = v === MATI || v === NOTIF || (v === ADZAN && WAJIB.includes(k)) ? v : bawaanWaktu(k); });
  WAJIB.forEach(k => { const v = Math.round(Number((d.koreksi || {})[k]) || 0); koreksi[k] = Math.max(-10, Math.min(10, v)); });
  return { waktu, jelang: d.jelang !== false, ikut: d.ikut !== false, otomatis: d.otomatis !== false, metode: METODE.some(m => m[0] === d.metode) ? d.metode : METODE[0][0], koreksi };
}
export const aturSholat = () => rapikan(baca());
export function simpanAtur(ubah) { const d = { ...aturSholat(), ...ubah }; try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch (e) { } return d; }
// dipasang ke lokasi (lok.hit) supaya semua hitungan jadwal di HP ini memakai pilihan yang sama; null = jadwal Kemenag
export const hitungan = (a = aturSholat()) => (a.otomatis ? null : { metode: a.metode, koreksi: a.koreksi });
export const adzanAktif = () => { try { return localStorage.getItem("mq:adzan") !== "0"; } catch (e) { return true; } };
export const setAdzan = v => { try { localStorage.setItem("mq:adzan", v ? "1" : "0"); } catch (e) { } };
// yang ditulis di alamat notifikasi HP ini (mk_pushToken.sholat) untuk pengirim di server: lepas = yang biasanya dikirim tetapi dimatikan, tambah = Imsak, Terbit, Dhuha yang diminta
export function untukServer(a = aturSholat(), nyala = adzanAktif()) {
  if (!nyala) return { lepas: ["jelang", ...WAJIB], tambah: [] };
  return { lepas: [...(a.jelang ? [] : ["jelang"]), ...WAJIB.filter(k => a.waktu[k] === MATI)], tambah: URUTAN.filter(k => !WAJIB.includes(k) && a.waktu[k] !== MATI) };
}
