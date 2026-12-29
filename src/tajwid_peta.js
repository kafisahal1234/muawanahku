// v19.10 warna hukum di mushaf dan video guru tajwid. Bagan "Peta hukum" diganti Peta mulut (tajwid_mulut.js); layar tajwidPeta kini membuka peta itu.
import { html } from "./ui.js";
import { daftarVideo, KartuV } from "./video.js";

// warna = kelas warna tajwid di mushaf (quran.js warnaKata → .tj-<k>); "" = tidak diberi warna di mushaf
export const WARNA_HUKUM = {
  "izhar-halqi": "", "idgham-bighunnah": "gn", "idgham-bilaghunnah": "ib", iqlab: "iq", ikhfa: "ik",
  "ikhfa-syafawi": "ik", "idgham-mimi": "gn", "izhar-syafawi": "", ghunnah: "gn",
  "qalqalah-sughra": "ql", "qalqalah-kubra": "ql", "mad-thabii": "", "mad-wajib": "mw", "mad-jaiz": "mj", "mad-lazim": "ml",
  "mad-aridh": "", "mad-lin": "", "mad-iwadh": "", "shilah-qashirah": "", "shilah-thawilah": "mj",
  "lam-qamariyah": "", "lam-syamsiyah": "bs", mutamatsilain: "ib", mutajanisain: "ib", mutaqaribain: "ib",
};
export const NAMA_WARNA = { gn: "merah muda", ib: "merah", iq: "biru muda", ik: "hijau", ql: "biru", mw: "biru muda", mj: "hijau", ml: "merah muda", bs: "abu-abu" };

// video untuk satu peta: judul memuat nama hukumnya, beragam channel dulu
export function videoPeta(re, n = 6) {
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)), pakai = new Set(), hasil = [];
  for (const v of l) if (!pakai.has(v.s) && hasil.length < n) { pakai.add(v.s); hasil.push(v); }
  for (const v of l) if (hasil.length < n && !hasil.includes(v)) hasil.push(v);
  return hasil;
}
export const RakVideo = ({ l, judul = "Video terkait" }) => l.length ? html`<section class="tph-vid"><h3>${judul}</h3><div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
  <p class="bt-catat">Dari channel guru tajwid di Video Islami.</p></section>` : null;
