// v8.43 Pencarian Tajwid yang luas: kata sehari-hari, ejaan beragam (idgam/idghom, qolqolah, makhroj, dengung…), nama huruf,
// lalu dicocokkan ke 15 bab pelajaran (judul, arti, isi, cara membaca, kesalahan umum) dan bait Muqaddimah Al-Jazariyah.
import { BAB, rinci } from "./tajwid_kurikulum.js";
import { normal } from "./buku_peta.js";

export const SINONIM_TJ = [
  ["tajwid", "tajwiid", "ilmu tajwid", "tajweed"], ["tahsin", "memperbaiki bacaan", "perbaiki bacaan", "membaguskan"],
  ["lahn", "kesalahan", "salah baca", "keliru", "lahn jali", "lahn khafi"],
  ["makhraj", "makhroj", "makhrag", "mahraj", "makharij", "makharijul", "makhorij", "tempat keluar", "keluar huruf", "artikulasi"],
  ["sifat", "shifat", "sifatul", "shifatul", "ciri huruf"],
  ["jauf", "jauff", "rongga", "rongga mulut"], ["halq", "halaq", "halqi", "tenggorokan", "kerongkongan", "tenggorok"],
  ["lisan", "lidah", "ujung lidah", "pangkal lidah"], ["syafatain", "syafatan", "syafawi", "bibir", "dua bibir"],
  ["khaisyum", "khoisyum", "khaisum", "hidung", "pangkal hidung", "rongga hidung"],
  ["ghunnah", "gunnah", "gunah", "ghunah", "ghunnah musyaddadah", "dengung", "berdengung", "mendengung", "sengau", "nasal"],
  ["ikhfa", "ikhfak", "ihfa", "ikhfa haqiqi", "samar", "samarkan", "disamarkan", "menyamarkan"],
  ["idgham", "idgam", "idghom", "idgom", "idhgham", "idgaam", "lebur", "melebur", "dilebur", "meleburkan", "memasukkan"],
  ["bighunnah", "bigunnah", "bighunah", "dengan dengung"], ["bilaghunnah", "bilagunnah", "bila ghunnah", "tanpa dengung"],
  ["izhar", "idzhar", "idhar", "izhhar", "izhar halqi", "dibaca jelas", "jelas", "terang"],
  ["iqlab", "iklab", "ikhlab", "iqlaab", "menukar", "ditukar", "berubah mim"],
  ["mutamatsilain", "mutamasilain", "mitslain", "mislain", "huruf sama"], ["mutajanisain", "mutajanisan", "sejenis", "satu makhraj"], ["mutaqaribain", "mutaqarribain", "berdekatan", "berdekatan makhraj"],
  ["syafawi", "safawi", "mim sukun", "mim mati"], ["mimi", "idgham mimi", "idgham mitsli"],
  ["nun sukun", "nun mati", "tanwin", "tanween", "nun bersukun"], ["tasydid", "syaddah", "sadah", "syadah", "bertasydid", "musyaddad", "double"],
  ["qalqalah", "qolqolah", "qalqolah", "kalkalah", "qolqalah", "pantul", "memantul", "pantulan", "dipantulkan", "membal"],
  ["sughra", "sugro", "shughra", "kecil"], ["kubra", "kubro", "besar"],
  ["mad", "madd", "panjang", "memanjangkan", "dipanjangkan", "panjang pendek", "ketukan", "harakat", "hitungan"],
  ["thabii", "thobii", "tabii", "mad asli", "mad thabii"], ["wajib", "muttashil", "mutasil", "muttasil", "mad wajib"], ["jaiz", "munfashil", "munfasil", "mad jaiz"],
  ["lazim", "lazem", "mad lazim", "6 harakat", "enam harakat"], ["aridh", "arid", "aridl", "aridhlissukun", "lissukun"], ["lin", "layyin", "mad lin", "huruf lin"],
  ["iwadh", "iwad", "mad iwadh"], ["qashr", "qasr", "pendek", "memendekkan"],
  ["tafkhim", "tafkhiem", "tebal", "menebalkan", "ditebalkan", "berat", "mufakham"], ["tarqiq", "tarkik", "tipis", "menipiskan", "ditipiskan", "ringan", "muraqqaq"],
  ["isti'la", "istila", "istiala", "istilak", "terangkat"], ["istifal", "isti fal", "turun"], ["ithbaq", "itbaq", "itbak", "menutup", "tertutup"], ["infitah", "terbuka", "renggang"],
  ["jahr", "jahar", "jahr suara", "nafas tertahan"], ["hams", "hamsy", "desah", "berdesah", "nafas keluar", "hembusan"],
  ["syiddah", "sidah", "syidah", "syadidah", "tertahan"], ["rikhwah", "rakhawah", "rikhawah", "rakhwah", "mengalir"], ["tawassuth", "tawasut", "bainiyah", "pertengahan"],
  ["idzlaq", "izlaq", "idlaq", "lancar"], ["ishmat", "ismat", "ismath"], ["shafir", "safir", "siul", "desis", "mendesis"], ["inhiraf", "inhirof", "condong"],
  ["takrir", "takrier", "getar", "bergetar", "berulang"], ["tafasysyi", "tafassyi", "tafasyi", "menyebar"], ["istithalah", "istitholah", "istitalah", "memanjang"],
  ["ra", "ro", "raa", "huruf ra", "ra tebal", "ra tipis"], ["lam jalalah", "lafaz allah", "lafadz allah", "lafal allah", "lafdzul jalalah", "allah"],
  ["dhad", "dlod", "dhod", "dlad", "dad", "dhot"], ["zha", "zho", "dzo", "dho", "dhzo", "zhaa"],
  ["syamsiyah", "syamsiah", "samsiyah", "alif lam syamsiyah", "al syamsiyah"], ["qamariyah", "qomariyah", "kamariyah", "qamariah", "alif lam qamariyah"],
  ["alif lam", "al", "lam ta'rif", "alif lam ta'rif"],
  ["waqaf", "wakaf", "waqof", "wakof", "waqf", "berhenti", "henti", "stop", "jeda", "tanda waqaf", "tanda berhenti"],
  ["ibtida", "ibtidak", "ibtida'", "memulai", "mulai bacaan", "memulai bacaan"], ["washal", "wasal", "wasol", "washol", "sambung", "menyambung", "disambung", "lanjut"],
  ["hamzah washal", "alif washal", "hamzah wasal", "hamzatul washl"], ["hamzah", "hamzah qatha", "hamzah qath'i", "alif hamzah"],
  ["ta marbuthah", "ta marbutah", "ta bulat", "ta' marbuthah", "ta tanits", "ta' ta'nits"], ["ta maftuhah", "ta panjang", "ta terbuka", "ta mabsuthah", "ta mabsutah"],
  ["maqthu", "maqtu", "maktu", "terpisah", "putus", "dipisah"], ["maushul", "mausul", "mawshul", "bersambung", "disambung tulisannya"], ["rasm", "rasm utsmani", "tulisan mushaf", "mushaf utsmani"],
  ["raum", "rawm", "harakat lirih"], ["isymam", "ismam", "isyarat bibir", "monyong"],
  ["jazariyah", "jazari", "jazariah", "muqaddimah", "nazham", "nadzam", "nazam", "syair", "bait"],
  ["tuhfah", "tuhfatul", "tuhfatul athfal", "tuhfah athfal", "athfal", "atfal", "jamzuri"],
  ["fathah", "fatha", "baris atas"], ["kasrah", "kasroh", "baris bawah"], ["dhammah", "dhomah", "dammah", "baris depan"], ["sukun", "mati", "huruf mati", "bersukun"],
  ["alif", "alef"], ["ba", "baa", "huruf ba"], ["ta", "taa"], ["tsa", "sa", "tha'"], ["jim", "jiem"], ["kha", "kho", "khaa"], ["dal", "daal"], ["dzal", "zal", "dzaal"],
  ["zai", "zay", "zain"], ["sin", "siin"], ["syin", "syiin", "shin"], ["shad", "shod", "sad", "shaad"], ["tha", "tho", "ta tebal"], ["ain", "'ain", "ngain"],
  ["ghain", "ghoin", "gain"], ["fa", "faa", "huruf f"], ["qaf", "qof", "kaf tebal"], ["kaf", "kaaf"], ["lam", "laam"], ["mim", "miim"], ["nun", "nuun"],
  ["wau", "waw", "wawu"], ["ha", "haa"], ["ya", "yaa", "ya'"],
];
const BUANG = new Set(["apa", "apakah", "bagaimana", "gimana", "yang", "dan", "di", "ke", "dari", "itu", "ini", "kah", "saat", "ketika", "dengan", "untuk", "bila", "kalau", "jika",
  "atau", "dalam", "pada", "ada", "tidak", "ga", "gak", "nggak", "boleh", "harus", "cara", "caranya", "berapa", "kapan", "contoh", "contohnya", "arti", "artinya", "pengertian", "maksud", "hukum", "hukumnya", "bacaan", "membaca", "baca", "dibaca"]);
const _sin = (() => { const m = new Map(); for (const g of SINONIM_TJ) { const gs = g.map(normal); for (const w of gs) m.set(w, [...new Set([...(m.get(w) || []), ...gs])]); } return m; })();
// letak kata x di teks s (huruf kecil): harus di awal kata atau setelah imbuhan ("batal" di "membatalkan" ya, "bunga" di "hubungan" tidak);
// kata pendek (≤3 huruf, mis. nama huruf "ra", "ba") harus berdiri sendiri. Tidak ada = -1
const IMBUHAN = /^(mem|men|meng|meny|me|ber|be|di|ke|pem|pen|peng|peny|per|pe|ter|se|al|ar|as|at|an|ad|az|asy|ath|adh)+$/, HURUF = /[a-z]/;
export function letakKata(s, x) {
  if (!x) return -1;
  for (let i = s.indexOf(x); i >= 0; i = s.indexOf(x, i + 1)) {
    let a = i; while (a > 0 && HURUF.test(s[a - 1])) a--;
    if (x.length > 3 ? a === i || IMBUHAN.test(s.slice(a, i)) : a === i && !HURUF.test(s[i + x.length] || " ")) return i;
  }
  return -1;
}
export const memuat = (s, x) => letakKata(s, x) >= 0;
const varian = w => { const o = new Set([w]); for (const [k, g] of _sin) if (k === w || (w.length >= 4 && k.startsWith(w))) g.forEach(x => o.add(x)); return [...o]; };

// kata pencarian → larik varian per kata (dipakai juga cariKitab Jazariyah). Frasa dua kata dicocokkan dulu (mis. "nun mati").
export function kataCari(q) {
  const n = normal(q); if (!n) return [];
  let kata = n.split(" ").filter(Boolean); const out = [];
  for (let i = 0; i < kata.length; i++) {
    const dua = kata[i] + " " + (kata[i + 1] || "");
    if (kata[i + 1] && _sin.has(dua)) { out.push(varian(dua)); i++; continue; }
    if (!BUANG.has(kata[i])) out.push(varian(kata[i]));
  }
  return out.length ? out : kata.map(varian);
}
let _idx = null;
const indeks = () => _idx || (_idx = BAB.flatMap(b => b.materi.map((m, i) => { const r = rinci(b.id, m.id);
  return { b, m, i, f: [[normal(m.judul), 6], [normal([b.judul, m.ar || "", m.id.replace(/-/g, " ")].join(" ")), 4], [normal(m.inti || ""), 3],
    [normal([...(m.poin || []), r.bahasa || "", r.istilah || "", ...(r.cara || []), ...(r.awas || [])].join(" ")), 1]] }; })));

// hasil: [{b, m, i}] terurut dari yang paling cocok
export function cariMateri(q) {
  const vs = kataCari(q), t = (q || "").trim(); if (!vs.length) return [];
  return indeks().map(o => { let skor = 0, c = 0;
    vs.forEach(v => { let best = 0; for (const [s, w] of o.f) if (w > best && v.some(x => memuat(s, x))) best = w; if (best) { c++; skor += best; } });
    if (o.m.ar && t && o.m.ar.includes(t)) { c = vs.length; skor += 8; }
    return { ...o, skor, c }; }).filter(o => o.c >= Math.max(1, Math.ceil(vs.length * 0.6))).sort((a, b) => b.c - a.c || b.skor - a.skor).slice(0, 20);
}
