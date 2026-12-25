// v19.10 Peta Hukum Tajwid (permintaan pengguna 25 Des 2026: "tambah gambar atau apa yang lebih mudah memahamkan", "mudahkan mencari
// informasi", "video terkait"): tiap kelompok hukum digambar sebagai pohon — awal (mis. nun sukun / tanwin) → cabang hukum dengan
// huruf-hurufnya, cara baca singkat, panjang harakat, warna yang sama dengan warna tajwid di mushaf, satu contoh ayat (suara qari),
// lalu "Pelajari" ke subbab pelajarannya. Isi diambil dari BAB di tajwid_kurikulum.js (tidak ditulis dua kali), contoh dari
// tajwid_contoh.js, video dari Video Islami kategori Tajwid & Tahsin.
// Layar: tajwidPeta {id}. Komponen: PetaHukum (dipakai juga di awal halaman bab), PETA_BAB (bab → id peta), PetaInteraktif (makhraj).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { HURUF, MAKHRAJ, WARNA_MAKHRAJ } from "./buku_peta.js";
import { BAB, babById, LABEL_HUKUM } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { PetaMakhraj, diamkan, KREDIT_PETA } from "./tajwid_alat.js";
import { putarContoh } from "./quran.js";
import { daftarVideo, KartuV } from "./video.js";
import { LS, Kepala, useArab, AyatSorot, namaAyat } from "./tajwid_game.js";

// warna = kelas warna tajwid di mushaf (quran.js warnaKata → .tj-<k>); "" = tidak diberi warna di mushaf
export const WARNA_HUKUM = {
  "izhar-halqi": "", "idgham-bighunnah": "gn", "idgham-bilaghunnah": "ib", iqlab: "iq", ikhfa: "ik",
  "ikhfa-syafawi": "ik", "idgham-mimi": "gn", "izhar-syafawi": "", ghunnah: "gn",
  "qalqalah-sughra": "ql", "qalqalah-kubra": "ql", "mad-thabii": "", "mad-wajib": "mw", "mad-jaiz": "mj", "mad-lazim": "ml",
  "mad-aridh": "", "mad-lin": "", "mad-iwadh": "", "shilah-qashirah": "", "shilah-thawilah": "mj",
  "lam-qamariyah": "", "lam-syamsiyah": "bs", mutamatsilain: "ib", mutajanisain: "ib", mutaqaribain: "ib",
};
const NAMA_WARNA = { gn: "merah muda", ib: "merah", iq: "biru muda", ik: "hijau", ql: "biru", mw: "biru muda", mj: "hijau", ml: "merah muda", bs: "abu-abu" };

// peta: awal (yang dicari pembaca) → kelompok cabang [judul kelompok, [id materi]]
export const PETA = [
  { id: "nun", judul: "Nun sukun & tanwin", ar: "النُّوْنُ السَّاكِنَةُ وَالتَّنْوِيْنُ", bab: "nun", awal: ["نْ", "ـً", "ـٍ", "ـٌ"],
    tanya: "Nun mati atau tanwin bertemu huruf apa di sesudahnya?", kel: [["", ["izhar-halqi", "idgham-bighunnah", "idgham-bilaghunnah", "iqlab", "ikhfa"]]],
    video: /nun (mati|sukun)|tanwin|i[dz]h?har|ikhfa|iqlab|idgh?[ao]m/i },
  { id: "mim", judul: "Mim sukun", ar: "الْمِيْمُ السَّاكِنَةُ", bab: "mim", awal: ["مْ"],
    tanya: "Mim mati bertemu huruf apa?", kel: [["", ["ikhfa-syafawi", "idgham-mimi", "izhar-syafawi"]]], sisa: { "izhar-syafawi": "26 huruf selain م dan ب" },
    video: /mim (mati|sukun)|syafawi|mimi/i },
  { id: "ghunnah", judul: "Nun & mim bertasydid", ar: "النُّوْنُ وَالْمِيْمُ الْمُشَدَّدَتَانِ", bab: "ghunnah", awal: ["نّ", "مّ"],
    tanya: "Nun atau mim bertasydid selalu dibaca …", kel: [["", ["ghunnah"]]], video: /ghunnah|gunnah|musyaddad|tasydid/i },
  { id: "mad", judul: "Hukum mad", ar: "الْمَدُّ", bab: "mad", awal: ["ا", "وْ", "يْ"],
    tanya: "Huruf mad bertemu apa? Itu yang menentukan panjangnya.",
    kel: [["Tidak bertemu sebab apa pun", ["mad-thabii"]], ["Bertemu hamzah", ["mad-wajib", "mad-jaiz"]], ["Bertemu sukun", ["mad-lazim", "mad-aridh", "mad-lin"]],
      ["Mad lainnya", ["mad-iwadh", "shilah-qashirah", "shilah-thawilah"]]], video: /\bmad\b|panjang pendek/i },
  { id: "alif-lam", judul: "Alif lam", ar: "اَلْ", bab: "alif-lam", awal: ["اَلْ"],
    tanya: "Huruf sesudah alif lam termasuk yang mana?", kel: [["", ["lam-qamariyah", "lam-syamsiyah"]]], video: /alif lam|qamariyah|qomariyah|syamsiyah/i },
  { id: "qalqalah", judul: "Qalqalah", ar: "الْقَلْقَلَةُ", bab: "sifat", awal: ["ق", "ط", "ب", "ج", "د"],
    tanya: "Huruf qalqalah mati di tengah, atau di akhir karena berhenti?", kel: [["", ["qalqalah-sughra", "qalqalah-kubra"]]], video: /qalqalah|qolqolah/i },
  { id: "ra", judul: "Tebal tipis ra' & lafaz Allah", ar: "الرَّاءُ وَاللَّامُ", bab: "tafkhim", awal: ["رَ", "رِ", "اللّٰهُ"],
    tanya: "Lihat harakat ra' atau huruf sebelum lafaz Allah.", kel: [["Huruf ra'", ["ra-tebal", "ra-tipis"]], ["Lafaz Allah", ["jalalah-tebal", "jalalah-tipis"]]],
    video: /\bra\b|huruf ra|tafkhim|tarqiq|lafa[dz]h? (allah|jalalah)/i },
  { id: "idgham", judul: "Pertemuan dua huruf", ar: "الْإِدْغَامُ", bab: "idgham-huruf", awal: ["بْ + ب", "دْ + ت", "لْ + ر"],
    tanya: "Huruf mati bertemu huruf yang sama, sejenis, atau berdekatan?", kel: [["", ["mutamatsilain", "mutajanisain", "mutaqaribain"]]],
    video: /mutamatsilain|mutajanisain|mutaqaribain/i },
];
export const petaById = id => PETA.find(p => p.id === id);
export const PETA_BAB = Object.fromEntries(PETA.map(p => [p.bab, p.id]));
// cari materi menurut id materi atau id contohnya (keduanya sama untuk hukum yang ada di peta)
export const cariMateriId = id => { for (const b of BAB) { const m = b.materi.find(x => x.id === id || x.contoh === id); if (m) return [b, m]; } return [null, null]; };
const bukaMateri = id => { const [b, m] = cariMateriId(id); if (b && m) nav.go("tajwidMateri", { bab: b.id, i: b.materi.indexOf(m) }); };
const kalimat1 = t => (t || "").split(/(?<=\.)\s/)[0];

function Contoh({ id }) {
  const siap = useArab(), c = (CONTOH[id] || [])[0];
  if (!c) return null;
  return html`<div class="tph-ct">${siap ? html`<${AyatSorot} c=${c} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`}
    <button type="button" onClick=${() => putarContoh(c[0], c[1])}><${Icon} n="volume" s=${14} />QS. ${namaAyat(c[0], c[1])}</button></div>`;
}
function Cabang({ id, p, ringkas }) {
  const [, m] = cariMateriId(id); if (!m) return null;
  const w = WARNA_HUKUM[id] || "", huruf = m.huruf ? [...m.huruf] : null, sisa = p.sisa && p.sisa[id];
  return html`<article class=${"tph-c" + (w ? " w-" + w : "")}>
    <header><b>${LABEL_HUKUM[id] || m.judul}</b>${m.ar ? html`<i dir="rtl">${m.ar}</i>` : null}</header>
    ${huruf ? html`<div class="tph-hr" dir="rtl" aria-label=${`${huruf.length} huruf`}>${huruf.map(h => html`<span>${h}</span>`)}<small dir="ltr">${huruf.length} huruf</small></div>`
      : sisa ? html`<p class="tph-sisa">${sisa}</p>` : null}
    <p class="tph-cara">${kalimat1(m.inti)}</p>
    <div class="tph-tag">${m.ketukan ? html`<span class="tph-k"><${Icon} n="clock" s=${13} />${m.ketukan} harakat</span>` : null}
      ${w ? html`<span class="tph-w"><i class=${"tj-" + w}></i>Di mushaf: ${NAMA_WARNA[w]}</span>` : null}</div>
    ${ringkas ? null : html`<${Contoh} id=${m.contoh || id} />`}
    <button type="button" class="tph-pel" onClick=${() => bukaMateri(id)}>Pelajari<${Icon} n="right" s=${14} /></button>
  </article>`;
}
// satu peta: kotak awal di atas, cabang tersusun di bawahnya dengan garis penghubung
export function PetaHukum({ id, ringkas }) {
  const p = petaById(id); if (!p) return null;
  return html`<div class=${"tph" + (ringkas ? " ringkas" : "")}>
    <div class="tph-awal"><div dir="rtl">${p.awal.map(a => html`<span>${a}</span>`)}</div><p>${p.tanya}</p></div>
    ${p.kel.map(([j, ids]) => html`<div class="tph-kel" key=${j || "x"}>${j ? html`<p class="tph-kj">${j}</p>` : null}
      <div class="tph-cb">${ids.map(x => html`<${Cabang} key=${x} id=${x} p=${p} ringkas=${ringkas} />`)}</div></div>`)}
  </div>`;
}
// video untuk satu peta: judul memuat nama hukumnya, beragam channel dulu
export function videoPeta(re, n = 6) {
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)), pakai = new Set(), hasil = [];
  for (const v of l) if (!pakai.has(v.s) && hasil.length < n) { pakai.add(v.s); hasil.push(v); }
  for (const v of l) if (hasil.length < n && !hasil.includes(v)) hasil.push(v);
  return hasil;
}
export const RakVideo = ({ l, judul = "Video terkait" }) => l.length ? html`<section class="tph-vid"><h3>${judul}</h3><div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
  <p class="bt-catat">Dari channel guru tajwid di Video Islami.</p></section>` : null;

export function TajwidPeta({ id }) {
  useApp();
  const [pil, setPil0] = useState(() => (petaById(id) ? id : LS.baca("mq:tj-peta", "nun")));
  const setPil = v => { setPil0(v); LS.tulis("mq:tj-peta", v); };
  useEffect(() => () => diamkan(), []);
  const p = petaById(pil) || PETA[0], b = babById(p.bab), no = BAB.indexOf(b) + 1;
  return html`<div class="tja fq tj"><${Kepala} judul="Peta Hukum Tajwid" sub="Ketuk hukum untuk mempelajarinya" />
    <div class="wrap tph-layar">
      <div class="tq-chip" role="tablist" aria-label="Pilih peta">${PETA.map(x => html`<button type="button" role="tab" key=${x.id} aria-selected=${x.id === p.id}
        onClick=${e => { setPil(x.id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}>${x.judul}</button>`)}</div>
      <header class="tph-j"><h2>${p.judul}</h2><i dir="rtl">${p.ar}</i></header>
      <${PetaHukum} id=${p.id} key=${p.id} />
      ${b ? html`<button type="button" class="tq-terus tph-bab" onClick=${() => nav.go("tajwidBab", { id: b.id })}><i class="tj-ar" dir="rtl">${b.ar}</i>
        <span><small>Pelajaran lengkapnya</small><b>Bab ${no}. ${b.judul}</b><em>${b.materi.length} materi, contoh ayat, latihan</em></span><${Icon} n="right" s=${17} /></button>` : null}
      <${RakVideo} l=${videoPeta(p.video)} />
      <p class="bt-catat">Warna mengikuti warna tajwid di mushaf aplikasi. Cara membaca tetap dipelajari langsung dari guru (talaqqi).</p>
    </div></div>`;
}

// ---------- peta makhraj: ketuk bagian gambar (dipindah dari tajwid_app.js) ----------
const ZONA = Object.keys(MAKHRAJ);
export function PetaInteraktif() {
  const [z, setZ] = useState("halq"), [sub, setSub] = useState(null);
  const pilih = k => { setZ(k); setSub(null); };
  const hs = z === "jauf" ? [{ ar: "ا", id: "h-alif" }, { ar: "و", id: "h-waw" }, { ar: "ي", id: "h-ya" }] : HURUF.filter(h => h.makhraj === z);
  const HALQ = [["halq1", "Pangkal (aqshal halq)", "ءه"], ["halq2", "Tengah (wasathul halq)", "عح"], ["halq3", "Ujung (adnal halq)", "غخ"]];
  const buka = id => () => nav.go("bukuTopik", { id });
  return html`<div class="tjpi" style=${`--w:${WARNA_MAKHRAJ[z]}`}>
    <div class="tjpi-g"><${PetaMakhraj} aktif=${z} sub=${sub} onPilih=${pilih} /></div>
    <div class="tjpi-t"><small>Ketuk bagian gambar</small><b><span dir="rtl">${MAKHRAJ[z][1]}</span> ${MAKHRAJ[z][0]}</b><p>${MAKHRAJ[z][2]}</p>
      ${z === "halq" ? html`<div class="tjpi-sub">${HALQ.map(([k, t, h]) => html`<button type="button" class=${sub === k ? "on" : ""} onClick=${() => { setSub(sub === k ? null : k); }}><span dir="rtl">${[...h].join(" ")}</span><small>${t}</small></button>`)}</div>`
        : html`<div class="tjpi-h" dir="rtl">${hs.map(h => html`<button type="button" onClick=${buka(h.id)}>${h.ar}</button>`)}</div>`}</div>
    <div class="tjpi-z">${ZONA.map(k => html`<button type="button" class=${k === z ? "on" : ""} style=${`--w:${WARNA_MAKHRAJ[k]}`} onClick=${() => pilih(k)}>${MAKHRAJ[k][0].replace(/^A[ls]-|^Asy-/, "")}</button>`)}</div>
    <small class="tjpi-kredit">${KREDIT_PETA}</small>
  </div>`;
}
