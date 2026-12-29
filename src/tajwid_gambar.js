// v8.37 Gambar posisi mulut & lidah untuk menu Tajwid (permintaan pengguna: "ada gambar di setiap bagian, gambar mulutnya,
// lebih informatif agar orang awam mudah faham").
// • Penampang — gambar penampang kepala baku "VocalTract withNumbers" (Wikimedia Commons, CC BY 3.0; sama dengan PetaMakhraj)
//   ditambah TITIK makhraj tiap huruf (17 makhraj menurut Muqaddimah Al-Jazariyah), panah dari bagian lidah yang bekerja ke tempat
//   sentuhnya, dan pembesaran otomatis untuk huruf di depan mulut. Letak titik dibaca dari gambar itu (lihat CLAUDE.md v8.37).
// • MulutDepan — gambar bibir & gigi tampak depan (gambar sendiri, SVG): rapat, terbuka, melebar, membulat, gigi di bibir, dsb.
// • PosisiMulut — kartu "Posisi mulut & lidah": pilihan huruf/makhraj + kedua gambar + langkah praktik.
// Penjelasan ditulis sendiri dari kaidah makharijul huruf yang lazim diajarkan; tetap disarankan talaqqi dengan guru.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { DASAR, ZONA } from "./peta_makhraj.js";
import { WARNA_MAKHRAJ } from "./buku_peta.js";

// ---------- titik makhraj (koordinat gambar penampang; kepala menghadap ke kiri) ----------
// z: daerah yang ikut menyala; l: bagian lidah yang bekerja (asal panah); d: gambar bibir tampak depan
export const TITIK = {
  jauf: { gerak: "Udara dan suara dari dada", sentuh: "Rongga mulut dan tenggorokan — tidak menyentuh apa pun", cara: "Tidak ada sentuhan; suara mengalir bebas selama 2 harakat", n: "Rongga mulut & tenggorokan", ar: "ا و ي", m: "jauf", x: 112, y: 206, z: "jauf", d: "buka", ket: "Al-Jauf: rongga mulut dan tenggorokan. Tempat keluarnya tiga huruf mad: alif setelah fathah, wau sukun setelah dhammah, dan ya sukun setelah kasrah. Suara mengalir bebas tanpa tertahan di satu titik.",
    langkah: ["Baca huruf sebelumnya dengan harakatnya.", "Biarkan suara mengalir lurus — jangan menekan lidah, bibir, atau tenggorokan.", "Panjangkan 2 harakat (dua ketukan jari)."] },
  halq1: { gerak: "Pangkal tenggorokan paling bawah (dekat pita suara)", sentuh: "Dinding tenggorokan bagian terdalam", cara: "ء: tertutup lalu dilepas sekaligus · ه: terbuka, napas mengalir", n: "Pangkal tenggorokan (aqshal halq)", ar: "ء ه", m: "halq", x: 178, y: 318, z: "halq1", ket: "Bagian tenggorokan yang paling dalam, dekat dada. ء (hamzah) suaranya tertahan lalu dilepas; ه (ha') napas keluar lembut tanpa tertahan.",
    langkah: ["Rasakan getaran di bagian bawah leher.", "ء: tahan sebentar lalu lepaskan, seperti 'a' yang terputus.", "ه: hembuskan napas lembut seperti mengembun kaca."] },
  halq2: { gerak: "Tengah tenggorokan", sentuh: "Dinding tenggorokan bagian tengah (setinggi jakun)", cara: "Menyempit, tidak tertutup · ع bersuara · ح berdesis tanpa suara", n: "Tengah tenggorokan (wasathul halq)", ar: "ع ح", m: "halq", x: 181, y: 280, z: "halq2", ket: "Tengah tenggorokan. ع ('ain) tenggorokan menyempit dan suaranya bergetar; ح (ha) desah napas yang tajam tanpa getar — bukan ه.",
    langkah: ["Sempitkan bagian tengah tenggorokan.", "ع: bersuara, terasa tertekan di tengah leher.", "ح: tanpa suara, napas berdesis kuat seperti mengembus kaca yang berembun lalu ditahan."] },
  halq3: { gerak: "Ujung tenggorokan, dekat pangkal lidah", sentuh: "Anak tekak dan dinding tenggorokan atas", cara: "Menyempit seperti berkumur · غ bersuara · خ berdesis", n: "Ujung tenggorokan (adnal halq)", ar: "غ خ", m: "halq", x: 173, y: 238, z: "halq3", ket: "Ujung tenggorokan yang paling dekat ke mulut. غ (ghain) seperti berkumur tanpa air, bersuara; خ (kha) sama tempatnya tetapi berdesis tanpa suara. Keduanya dibaca tebal.",
    langkah: ["Angkat pangkal lidah sedikit ke arah anak tekak.", "غ: bersuara seperti berkumur ringan.", "خ: tanpa suara, seperti mengorok halus."] },
  qaf: { gerak: "Pangkal lidah paling belakang", sentuh: "Langit-langit lunak, persis di depan anak tekak", cara: "Menempel rapat, suara tertahan, lalu dilepas — tebal", n: "Pangkal lidah paling belakang", ar: "ق", m: "lisan", x: 160, y: 207, l: "pangkal", ket: "Pangkal lidah yang paling belakang naik menempel langit-langit lunak (dekat anak tekak). Dibaca tebal dan bersuara — berbeda dengan 'k'.",
    langkah: ["Angkat pangkal lidah paling belakang ke langit-langit lunak.", "Tahan, lalu lepaskan dengan suara tebal.", "Saat sukun, beri pantulan (qalqalah)."] },
  kaf: { gerak: "Pangkal lidah, sedikit di depan tempat ق", sentuh: "Langit-langit di batas bagian keras dan lunak", cara: "Menempel rapat lalu dilepas dengan hembusan napas — tipis", n: "Pangkal lidah (sedikit ke depan dari ق)", ar: "ك", m: "lisan", x: 150, y: 202, l: "pangkal", ket: "Pangkal lidah sedikit lebih ke depan dari ق, menempel langit-langit di antara bagian keras dan lunak. Dibaca tipis dengan desah napas.",
    langkah: ["Majukan sedikit dari posisi ق.", "Tempelkan pangkal lidah ke langit-langit.", "Lepaskan dengan sedikit hembusan napas (hams)."] },
  tengah: { gerak: "Tengah lidah (bagian punggung)", sentuh: "Langit-langit keras di atasnya", cara: "ج menempel penuh · ش ada celah, udara menyebar · ي mendekat tanpa menempel", n: "Tengah lidah", ar: "ج ش ي", m: "lisan", x: 118, y: 200, l: "tengah", ket: "Tengah lidah naik ke langit-langit keras. ج menempel penuh lalu dilepas; ش tidak menempel penuh sehingga udara menyebar di mulut; ي (yang berharakat) tengah lidah mendekat tanpa menempel.",
    langkah: ["Naikkan tengah lidah ke langit-langit keras.", "ج: tempel lalu lepas dengan jelas.", "ش: sisakan celah, biarkan udara menyebar."] },
  dhad: { gerak: "Tepi lidah kiri atau kanan (atau keduanya)", sentuh: "Gusi bagian dalam gigi geraham atas", cara: "Menempel memanjang dari belakang ke depan, suara tebal dan mengalir", n: "Tepi lidah & gigi geraham atas", ar: "ض", m: "lisan", x: 104, y: 203, l: "tepi", ket: "Tepi lidah (kiri, kanan, atau keduanya) menempel gigi geraham atas, dari belakang memanjang ke depan. Suaranya tebal dan memanjang (istithalah). Gambar ini tampak samping, jadi tepi lidah ditandai di tengah.",
    langkah: ["Tempelkan tepi lidah ke gigi geraham atas.", "Angkat pangkal lidah (tebal).", "Alirkan suara memanjang dari belakang ke depan — bukan 'd' dan bukan 'dl'."] },
  lam: { gerak: "Tepi lidah bagian depan sampai ujungnya", sentuh: "Gusi gigi depan atas, dari geraham kecil sampai taring", cara: "Menempel; suara keluar lewat samping lidah", n: "Ujung tepi lidah & gusi gigi depan", ar: "ل", m: "lisan", x: 71, y: 213, l: "ujung", ket: "Ujung tepi lidah bagian depan menempel gusi gigi depan atas (dari geraham kecil sampai taring).",
    langkah: ["Tempelkan ujung lidah ke gusi atas.", "Biarkan suara keluar dari samping lidah."] },
  ra: { gerak: "Ujung lidah dan sedikit punggungnya", sentuh: "Gusi gigi seri atas, sedikit di belakang tempat ن", cara: "Menempel ringan dengan satu getaran tipis", n: "Ujung lidah (agak ke punggung)", ar: "ر", m: "lisan", x: 69, y: 217, l: "ujung", ket: "Ujung lidah dekat makhraj nun, sedikit masuk ke punggung ujung lidah. Getarannya sangat tipis — jangan bergetar berulang-ulang.",
    langkah: ["Tempelkan punggung ujung lidah ke gusi atas.", "Getarkan sekali saja, sangat halus.", "Tebal atau tipis mengikuti harakatnya."] },
  nun: { gerak: "Ujung lidah", sentuh: "Gusi gigi seri atas, sedikit di depan-bawah tempat ل", cara: "Menempel, dengung keluar dari hidung", n: "Ujung lidah & gusi gigi seri atas", ar: "ن", m: "lisan", x: 67, y: 221, l: "ujung", h: 1, ket: "Ujung lidah menempel gusi gigi seri atas, sedikit di bawah makhraj lam. Dengungnya keluar dari pangkal hidung.",
    langkah: ["Tempelkan ujung lidah ke gusi gigi seri atas.", "Alirkan dengung ke hidung."] },
  tha: { gerak: "Ujung lidah", sentuh: "Pangkal (gusi) gigi seri atas bagian dalam", cara: "Menempel rapat lalu dilepas · ط tebal · د memantul · ت berhembus", n: "Ujung lidah & pangkal gigi seri atas", ar: "ط د ت", m: "lisan", x: 65, y: 226, l: "ujung", ket: "Ujung lidah menempel pangkal gigi seri atas. ط tebal dan tertahan; د tertahan dan memantul saat sukun; ت tipis dengan desah napas.",
    langkah: ["Tempelkan ujung lidah di pangkal gigi seri atas.", "ط: angkat pangkal lidah (tebal).", "ت: lepaskan dengan sedikit hembusan napas."] },
  shad: { gerak: "Ujung lidah", sentuh: "Bagian dalam gigi seri bawah; gigi atas-bawah hampir rapat", cara: "Tidak menempel, ada celah tipis, udara mendesis (shafir)", n: "Ujung lidah dekat gigi seri bawah", ar: "ص ز س", m: "lisan", x: 65, y: 237, l: "ujung", d: "gigiRapat", ket: "Ujung lidah mendekati gigi seri bawah (bagian dalam); gigi atas dan bawah hampir rapat, udara keluar mendesis (shafir). ص tebal, ز bersuara, س tipis.",
    langkah: ["Rapatkan gigi atas dan bawah, sisakan celah tipis.", "Ujung lidah di belakang gigi seri bawah.", "Desiskan udara; ص dengan pangkal lidah terangkat."] },
  tsa: { gerak: "Ujung lidah (keluar sedikit)", sentuh: "Ujung gigi seri atas", cara: "Menyentuh ringan; udara keluar di sela lidah dan gigi", n: "Ujung lidah & ujung gigi seri atas", ar: "ظ ذ ث", m: "lisan", x: 60, y: 231, l: "ujung", d: "lidahGigi", ket: "Ujung lidah keluar sedikit menyentuh ujung gigi seri atas. ظ tebal, ذ bersuara, ث berdesah napas.",
    langkah: ["Keluarkan ujung lidah sedikit di antara gigi.", "Sentuhkan ke ujung gigi seri atas.", "ظ tebal, ذ bersuara, ث dengan hembusan."] },
  fa: { gerak: "Bagian dalam (perut) bibir bawah", sentuh: "Ujung gigi seri atas", cara: "Menyentuh ringan; napas berhembus di sela-selanya", n: "Perut bibir bawah & ujung gigi seri atas", ar: "ف", m: "syafatain", x: 58, y: 236, d: "gigiBibir", ket: "Ujung gigi seri atas menyentuh bagian dalam (perut) bibir bawah. Dibaca dengan hembusan napas — bukan 'p'.",
    langkah: ["Letakkan ujung gigi seri atas di bagian dalam bibir bawah.", "Hembuskan napas di sela-selanya."] },
  bibir: { gerak: "Bibir atas dan bibir bawah", sentuh: "Satu sama lain", cara: "ب rapat kuat lalu dilepas · م rapat ringan + dengung · و membulat, tidak rapat", n: "Dua bibir", ar: "ب م و", m: "syafatain", x: 47, y: 232, d: "rapat", ket: "Kedua bibir. ب: bibir rapat dengan tekanan lalu dilepas; م: bibir rapat ringan disertai dengung; و: bibir membulat maju tanpa rapat.",
    langkah: ["ب: rapatkan bibir kuat, lalu lepaskan.", "م: rapatkan ringan dan dengungkan.", "و: bulatkan bibir, jangan dirapatkan."], depanLain: [["rapat", "بَ مَ"], ["bulat", "وَ"]] },
  hidung: { gerak: "Dengung dari nun dan mim", sentuh: "Rongga di pangkal hidung", cara: "Bukan tempat huruf, tempat keluarnya dengung ±2 harakat", n: "Pangkal hidung (khaisyum)", ar: "نّ مّ", m: "khaisyum", x: 100, y: 168, z: "khaisyum", h: 1, ket: "Al-Khaisyum: rongga di pangkal hidung, tempat keluarnya dengung (ghunnah) pada nun dan mim. Coba tutup hidung: dengung akan terhenti.",
    langkah: ["Baca nun/mim bertasydid.", "Rasakan getaran di pangkal hidung.", "Tahan ±2 harakat."] },
};
// asal panah: bagian lidah yang bekerja (posisi lidah saat diam di gambar)
const LIDAH = { ujung: [80, 229], tengah: [118, 211], pangkal: [154, 209], tepi: [100, 216] };

// huruf → titik
export const HURUF_TITIK = {
  "h-alif": "jauf", "h-hamzah": "halq1", "h-haa": "halq1", "h-ain": "halq2", "h-ha": "halq2", "h-ghain": "halq3", "h-kha": "halq3",
  "h-qaf": "qaf", "h-kaf": "kaf", "h-jim": "tengah", "h-syin": "tengah", "h-ya": "tengah", "h-dhad": "dhad", "h-lam": "lam", "h-ra": "ra",
  "h-nun": "nun", "h-tha": "tha", "h-dal": "tha", "h-ta": "tha", "h-shad": "shad", "h-zay": "shad", "h-sin": "shad", "h-zha": "tsa",
  "h-dzal": "tsa", "h-tsa": "tsa", "h-fa": "fa", "h-ba": "bibir", "h-mim": "bibir", "h-waw": "bibir",
};
const TITIK_HURUF = {}; for (const [h, t] of Object.entries(HURUF_TITIK)) (TITIK_HURUF[t] = TITIK_HURUF[t] || []).push(h);

// gambar per subbab materi ("bab/materi"): t = titik yang bisa dipilih, d = gambar bibir, cat = keterangan khusus
export const GAMBAR_MATERI = {
  "makhraj/jauf": { t: ["jauf"], d: [["buka", "بَا"], ["lebar", "بِيْ"], ["bulat", "بُوْ"]] },
  "makhraj/halq": { t: ["halq1", "halq2", "halq3"] },
  "makhraj/lisan": { t: ["qaf", "kaf", "tengah", "dhad", "lam", "ra", "nun", "tha", "shad", "tsa"] },
  "makhraj/syafatain": { t: ["fa", "bibir"], d: [["gigiBibir", "فَ"], ["rapat", "بَ مَ"], ["bulat", "وَ"]] },
  "makhraj/khaisyum": { t: ["hidung"] },
  "sifat/istila": { t: ["qaf", "halq3", "shad", "dhad"], cat: "Huruf isti'la: pangkal lidah terangkat ke langit-langit sehingga suaranya tebal." },
  "sifat/ithbaq": { t: ["shad", "dhad", "tha", "tsa"], cat: "Huruf ithbaq (ص ض ط ظ): lidah menutup ke langit-langit, suara paling tebal." },
  "sifat/qalqalah-sughra": { t: ["qaf", "tha", "bibir", "tengah"], cat: "Huruf qalqalah ق ط ب ج د: tempatnya tertutup rapat, lalu dilepas dengan pantulan." },
  "sifat/qalqalah-kubra": { t: ["qaf", "tha", "bibir", "tengah"] },
  "tafkhim/dasar": { t: ["qaf", "halq3", "kaf"], cat: "Tebal: pangkal lidah naik (seperti ق). Tipis: pangkal lidah turun (seperti ك)." },
  "tafkhim/ra-tebal": { t: ["ra"], d: [["bulat", "رَ رُ"]] },
  "tafkhim/ra-tipis": { t: ["ra"], d: [["lebar", "رِ"]] },
  "dhad/beda": { t: ["dhad", "tsa"], d: [["lidahGigi", "ظَ"]], cat: "ض dari tepi lidah & geraham; ظ dari ujung lidah & ujung gigi seri atas." },
  "ghunnah/ghunnah": { t: ["hidung", "nun", "bibir"] },
  "mim/ikhfa-syafawi": { t: ["bibir", "hidung"], d: [["rapatRingan", "مْ بِ"]] },
  "mim/idgham-mimi": { t: ["bibir", "hidung"], d: [["rapat", "مّ"]] },
  "mim/izhar-syafawi": { t: ["bibir"], d: [["rapat", "مْ"]] },
  "nun/izhar-halqi": { t: ["nun", "halq1", "halq2", "halq3"], cat: "Nun dibaca jelas dari ujung lidah, lalu langsung ke huruf tenggorokan." },
  "nun/idgham-bighunnah": { t: ["hidung", "nun"], cat: "Nun lebur ke huruf sesudahnya; dengung tetap keluar dari hidung." },
  "nun/idgham-bilaghunnah": { t: ["lam", "ra"], cat: "Nun hilang sepenuhnya, langsung ke ل atau ر bertasydid." },
  "nun/iqlab": { t: ["bibir", "hidung"], d: [["rapatRingan", "نْ بِ ← مْ بِ"]] },
  "nun/ikhfa": { t: ["hidung", "tha", "shad", "tsa", "kaf"], cat: "Ujung lidah tidak menempel penuh di makhraj nun; lidah bersiap ke huruf sesudahnya, dengung dari hidung." },
  "alif-lam/lam-qamariyah": { t: ["lam"], cat: "Lam sukun dibaca jelas dari ujung tepi lidah." },
  "alif-lam/lam-syamsiyah": { t: ["tha", "shad", "tsa", "ra", "nun", "lam", "tengah", "dhad"], cat: "Huruf syamsiyah banyak keluar dari ujung lidah — lam lebur ke dalamnya." },
  "mad/mad-thabii": { t: ["jauf"], d: [["buka", "بَا"], ["lebar", "بِيْ"], ["bulat", "بُوْ"]] },
  "mad/mad-lin": { t: ["jauf"], d: [["lebar", "بَيْ"], ["bulat", "بَوْ"]] },
  "waqaf/cara": { t: ["jauf"], cat: "Saat berhenti, huruf terakhir disukunkan; mad di akhir ayat boleh dipanjangkan." },
};

// ---------- penampang ----------
let _id = 0;
const LABEL = { jauf: [96, 220], halq1: [134, 322], halq2: [136, 283], halq3: [128, 244], qaf: [128, 176], kaf: [116, 176], tengah: [92, 176], dhad: [74, 180], hidung: [92, 150] };
const TITIK_DEPAN = new Set(["lam", "ra", "nun", "tha", "shad", "tsa", "fa", "bibir"]);
export function Penampang({ titik, semua = [], onPilih }) {
  const t = TITIK[titik] || TITIK.jauf, w = WARNA_MAKHRAJ[t.m] || "#0F7A4A", depan = TITIK_DEPAN.has(titik);
  const vb = depan ? "32 186 90 80" : "14 130 196 214", r = depan ? 2.3 : 3.8, fs = depan ? 5.2 : 9;
  const asal = t.l && LIDAH[t.l];
  // label huruf diletakkan di ruang kosong lalu ditarik garis ke titiknya
  const [lx, ly] = depan ? [88, 204] : LABEL[titik] || [t.x - 30, t.y - 30], lw = fs * (t.ar.replace(/\s/g, "").length * .62 + 1.3), lh = fs * 1.5;
  return html`<svg class="tgp pmk2" viewBox=${vb} role="img" aria-label=${"Letak " + t.n} style=${`--w:${w}`}>
    <path class="pmk-jar" d=${DASAR.kepala} /><path class="pmk-jar" d=${DASAR.atas} /><path class="pmk-jar bawah" d=${DASAR.bawah} />
    <path class="pmk-jar laring" d=${DASAR.laring} />${DASAR.pita.map(d => html`<path class="pmk-pita" d=${d} />`)}
    ${t.z ? html`<path class="tgp-z" d=${ZONA[t.z]} />` : null}
    ${t.h && t.z !== "khaisyum" ? html`<path class="tgp-z hid" d=${ZONA.khaisyum} />` : null}
    ${!depan ? semua.filter(k => k !== titik && TITIK[k] && !TITIK_DEPAN.has(k)).map(k => html`<circle class="tgp-lain" cx=${TITIK[k].x} cy=${TITIK[k].y} r=${r * .62}
      onClick=${onPilih ? () => onPilih(k) : null} />`) : null}
    ${depan ? semua.filter(k => k !== titik && TITIK_DEPAN.has(k)).map(k => html`<circle class="tgp-lain" cx=${TITIK[k].x} cy=${TITIK[k].y} r=${r * .62}
      onClick=${onPilih ? () => onPilih(k) : null} />`) : null}
    ${asal ? html`<path class="tgp-panah" d=${`M${asal[0]} ${asal[1]} Q${(asal[0] + t.x) / 2 + (depan ? 3 : 6)} ${(asal[1] + t.y) / 2 + (depan ? 1 : 4)} ${t.x} ${t.y + r * .9}`}
      style=${`stroke-width:${depan ? .7 : 1.3}`} />
      <circle class="tgp-asal" cx=${asal[0]} cy=${asal[1]} r=${r * .55} />` : null}
    <circle class="tgp-gel" cx=${t.x} cy=${t.y} r=${r * 1.4} /><circle class="tgp-t" cx=${t.x} cy=${t.y} r=${r} />
    <line class="tgp-tali" x1=${lx + lw / 2} y1=${ly + lh / 2} x2=${t.x} y2=${t.y} style=${`stroke-width:${depan ? .5 : .9}`} />
    <g class="tgp-lbl" transform=${`translate(${lx} ${ly})`}><rect width=${lw} height=${lh} rx=${fs * .4} />
      <text x=${lw / 2} y=${lh * .7} font-size=${fs} text-anchor="middle" dir="rtl">${t.ar}</text></g>
  </svg>`;
}
export const KREDIT_PENAMPANG = "Penampang kepala: \"VocalTract withNumbers\", Wikimedia Commons (CC BY 3.0), diberi titik makhraj.";

// ---------- bibir tampak depan (gambar sendiri) ----------
// w = setengah lebar bukaan, h = setengah tinggi bukaan, gA/gB = gigi atas/bawah tampak, lid = lidah tampak, dll.
const BENTUK = {
  rapat: { w: 40, h: 0, n: "Bibir rapat" }, rapatRingan: { w: 40, h: 0, n: "Bibir rapat ringan", ringan: 1 },
  buka: { w: 30, h: 17, gA: 1, lid: 1, n: "Mulut terbuka" }, lebar: { w: 44, h: 8, gA: 1, gB: 1, n: "Bibir melebar" },
  bulat: { w: 13, h: 11, bulat: 1, n: "Bibir membulat" }, gigiBibir: { w: 32, h: 4, gigiBibir: 1, n: "Gigi atas di bibir bawah" },
  lidahGigi: { w: 30, h: 7, gA: 1, gB: 1, lidahKeluar: 1, n: "Ujung lidah di ujung gigi" }, gigiRapat: { w: 36, h: 6, gA: 1, gB: 1, celah: 1, n: "Gigi hampir rapat" },
};
export function MulutDepan({ jenis = "buka", label }) {
  const b = BENTUK[jenis] || BENTUK.buka, id = "mq-mlt" + (++_id), cx = 80, cy = 52, W = b.w, H = b.h, L = 54, tb = b.bulat ? 13 : 10;
  const buka = `M${cx - W} ${cy} Q${cx} ${cy - 2 * H} ${cx + W} ${cy} Q${cx} ${cy + 2 * H} ${cx - W} ${cy}Z`;
  const ataas = b.bulat ? `M${cx - W - tb} ${cy} Q${cx - W - tb} ${cy - H - tb - 4} ${cx} ${cy - H - tb - 3} Q${cx + W + tb} ${cy - H - tb - 4} ${cx + W + tb} ${cy}`
    : `M${cx - L} ${cy + 1} Q${cx - L * .55} ${cy - 15 - H} ${cx - 8} ${cy - 13 - H} Q${cx} ${cy - 10 - H} ${cx + 8} ${cy - 13 - H} Q${cx + L * .55} ${cy - 15 - H} ${cx + L} ${cy + 1}`;
  const bawah = b.bulat ? `M${cx + W + tb} ${cy} Q${cx + W + tb} ${cy + H + tb + 5} ${cx} ${cy + H + tb + 4} Q${cx - W - tb} ${cy + H + tb + 5} ${cx - W - tb} ${cy}`
    : `M${cx + L} ${cy + 1} Q${cx + L * .5} ${cy + 20 + H} ${cx} ${cy + 19 + H} Q${cx - L * .5} ${cy + 20 + H} ${cx - L} ${cy + 1}`;
  const dalam = H ? `L${cx + W} ${cy} Q${cx} ${cy - 2 * H} ${cx - W} ${cy}Z` : `L${cx + W} ${cy} Q${cx} ${cy - 3} ${cx - W} ${cy}Z`;
  const dalamB = H ? `L${cx - W} ${cy} Q${cx} ${cy + 2 * H} ${cx + W} ${cy}Z` : `L${cx - W} ${cy} Q${cx} ${cy + 3} ${cx + W} ${cy}Z`;
  const gigi = (y0, tinggi) => Array.from({ length: 8 }, (_, i) => { const x = cx - 28 + i * 7; return html`<rect class="tgm-g" x=${x} y=${y0} width="7" height=${tinggi} rx="1.6" />`; });
  return html`<figure class="tgm"><svg viewBox="12 10 136 86" role="img" aria-label=${label || b.n}>
    <defs><clipPath id=${id}><path d=${buka} /></clipPath></defs>
    <path class="tgm-kulit" d="M16 52 Q16 14 80 13 Q144 14 144 52 Q144 92 80 94 Q16 92 16 52Z" />
    ${H ? html`<path class="tgm-rongga" d=${buka} />
      <g clip-path=${`url(#${id})`}>
        ${b.lid ? html`<ellipse class="tgm-lidah" cx=${cx} cy=${cy + H * 1.15} rx=${W * .78} ry=${H * .75} />` : null}
        ${b.lidahKeluar ? html`<ellipse class="tgm-lidah" cx=${cx} cy=${cy + 1} rx="13" ry="4.5" />` : null}
        ${b.gA ? gigi(cy - 2 * H - 2, b.celah ? 2 * H - 2 : H + 2) : null}
        ${b.gB ? gigi(b.celah ? cy + 1.6 : cy + H - 1, 2 * H) : null}
        ${b.lidahKeluar ? html`<ellipse class="tgm-lidah ujung" cx=${cx} cy=${cy + .5} rx="10" ry="3" />` : null}
      </g>` : null}
    <path class=${"tgm-bibir" + (b.ringan ? " ringan" : "")} d=${ataas + " " + dalam.replace(/^L/, "L")} />
    <path class=${"tgm-bibir b" + (b.ringan ? " ringan" : "")} d=${bawah + " " + dalamB} />
    ${b.gigiBibir ? html`${gigi(cy - 7, 10)}<path class="tgm-garis" d=${`M${cx - 30} ${cy + 3} Q${cx} ${cy + 6} ${cx + 30} ${cy + 3}`} />` : null}
    ${!H ? html`<path class="tgm-garis" d=${`M${cx - W} ${cy} Q${cx} ${cy + (b.ringan ? 1.5 : .5)} ${cx + W} ${cy}`} />` : null}
    ${b.celah ? html`<g class="tgm-udara"><path d="M128 48 h10 M128 53 h13 M128 58 h9" /></g>` : null}
  </svg><figcaption dir="rtl">${label || ""}</figcaption></figure>`;
}

// ---------- kartu "Posisi mulut & lidah" ----------
export function PosisiMulut({ t: daftar = [], d, cat, judul = "Posisi mulut & lidah", awal }) {
  const [k, setK] = useState(() => awal && daftar.includes(awal) ? awal : daftar[0]);
  useEffect(() => { if (!daftar.includes(k)) setK(daftar[0]); }, [daftar.join()]);
  const t = TITIK[k];
  if (!t) return null;
  const w = WARNA_MAKHRAJ[t.m] || "#0F7A4A", dd = d || (t.depanLain) || (t.d ? [[t.d, t.ar]] : null);
  return html`<div class="tgk" style=${`--w:${w}`}>
    <p class="tjbk-bl">${judul}</p>
    ${daftar.length > 1 ? html`<div class="tgk-pil" role="tablist">${daftar.map(x => TITIK[x] ? html`<button type="button" role="tab" aria-selected=${x === k} class=${x === k ? "on" : ""}
      style=${`--w:${WARNA_MAKHRAJ[TITIK[x].m]}`} onClick=${() => setK(x)}><b dir="rtl">${TITIK[x].ar}</b></button>` : null)}</div>` : null}
    <div class="tgk-g"><${Penampang} titik=${k} semua=${daftar} onPilih=${setK} />
</div>
    <div class="tgk-t"><b>${t.n} <span dir="rtl">${t.ar}</span></b>
      <dl class="tgk-rinci"><div><dt>Yang bekerja</dt><dd>${t.gerak}</dd></div><div><dt>Bertemu dengan</dt><dd>${t.sentuh}</dd></div><div><dt>Caranya</dt><dd>${t.cara}</dd></div></dl>
      <p>${t.ket}</p>
      ${cat ? html`<p class="tgk-cat"><${Icon} n="sparkle" s=${14} />${cat}</p>` : null}</div>
    ${dd && dd.length ? html`<div class=${"tgk-dp n" + dd.length}>${dd.map(([j, l]) => html`<${MulutDepan} jenis=${j} label=${l} />`)}</div>` : null}
    ${t.langkah ? html`<div class="tgk-lk"><p>Cara melatihnya</p><ol>${t.langkah.map(x => html`<li>${x}</li>`)}</ol></div>` : null}
    <small class="tgk-kredit">${KREDIT_PENAMPANG} Gambar bibir: buatan MuawanahQu.</small>
  </div>`;
}
export const PosisiHuruf = ({ id }) => { const t = HURUF_TITIK[id]; return t ? html`<${PosisiMulut} t=${[t]} judul="Letak keluarnya huruf" />` : null; };
export const gambarMateri = (b, m) => GAMBAR_MATERI[b + "/" + m] || null;

// ---------- praktik langsung: dengar qari → rekam suara sendiri → bandingkan (rekaman hanya di HP, tidak dikirim) ----------
// useRekam = alatnya (dipakai juga di halaman hukum, tajwid_mulut.js), LatihRekam = tampilannya
export function useRekam({ s, a, putar }) {
  const [st, setSt] = useState("diam"), [url, setUrl] = useState(null), [dtk, setDtk] = useState(0), rek = useRef(null), au = useRef(null), tm = useRef(0);
  useEffect(() => () => { berhenti(); clearInterval(tm.current); if (url) URL.revokeObjectURL(url); }, []);
  const berhenti = () => { try { const r = rek.current; if (r && r.state === "recording") r.stop(); } catch (e) { } try { au.current && au.current.pause(); } catch (e) { } };
  const mulaiRekam = async () => {
    if (!navigator.mediaDevices || !window.MediaRecorder) { setSt("tidak"); return; }
    try {
      const strm = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const r = new MediaRecorder(strm), pot = []; rek.current = r;
      r.ondataavailable = e => e.data && e.data.size && pot.push(e.data);
      r.onstop = () => { strm.getTracks().forEach(x => x.stop()); clearInterval(tm.current); const bl = new Blob(pot, { type: r.mimeType || "audio/webm" });
        setUrl(u => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(bl); }); setSt("ada"); };
      r.start(); setDtk(0); setSt("rekam");
      tm.current = setInterval(() => setDtk(x => { if (x >= 29) { try { r.stop(); } catch (e) { } } return x + 1; }), 1000);
    } catch (e) { setSt("izin"); }
  };
  const putarSaya = () => new Promise(ok => { if (!url) return ok(); try { const x = new Audio(url); au.current = x; x.onended = ok; x.onerror = ok; x.play().catch(ok); } catch (e) { ok(); } });
  const dengarQari = () => new Promise(ok => { const x = putar(s, a); if (!x) return ok(); x.addEventListener("ended", ok, { once: true }); x.addEventListener("error", ok, { once: true }); });
  const bandingkan = async () => { setSt("banding"); await dengarQari(); await new Promise(r => setTimeout(r, 400)); await putarSaya(); setSt("ada"); };
  const berhentiRekam = () => { try { rek.current.stop(); } catch (e) { } };
  return { st, url, dtk, mulaiRekam, berhentiRekam, putarSaya, bandingkan };
}
export function LatihRekam({ s, a, putar }) {
  const { st, url, dtk, mulaiRekam, berhentiRekam, putarSaya, bandingkan } = useRekam({ s, a, putar });
  return html`<div class="tgr">
    <div class="tgr-lk"><span class=${st === "diam" ? "on" : "ok"}>1 Dengar</span><span class=${st === "rekam" ? "on" : url ? "ok" : ""}>2 Tirukan & rekam</span><span class=${url ? "on" : ""}>3 Bandingkan</span></div>
    <div class="tgr-b">
      <button type="button" onClick=${() => putar(s, a)}><${Icon} n="volume" s=${17} />Dengar qari</button>
      ${st === "rekam" ? html`<button type="button" class="rek on" onClick=${berhentiRekam}><i></i>Berhenti · ${dtk} dtk</button>`
        : html`<button type="button" class="rek" onClick=${mulaiRekam}><${Icon} n="mic" s=${17} />${url ? "Rekam ulang" : "Rekam suaraku"}</button>`}
      ${url ? html`<button type="button" onClick=${putarSaya}><${Icon} n="repeat" s=${17} />Putar rekamanku</button>
        <button type="button" class="utama" disabled=${st === "banding"} onClick=${bandingkan}><${Icon} n="layers" s=${17} />${st === "banding" ? "Membandingkan…" : "Bandingkan"}</button>` : null}
    </div>
    ${st === "izin" ? html`<p class="tgr-p">Izin mikrofon ditolak. Buka pengaturan browser/HP lalu izinkan mikrofon untuk aplikasi ini.</p>`
      : st === "tidak" ? html`<p class="tgr-p">HP/browser ini belum mendukung rekam suara.</p>`
      : html`<p class="tgr-p">Rekaman hanya tersimpan sementara di HP ini dan tidak dikirim ke mana pun. Minta guru menyimak untuk koreksi.</p>`}
  </div>`;
}
