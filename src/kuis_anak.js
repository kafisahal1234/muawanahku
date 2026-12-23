// v9.49 Soal anak yang disusun sendiri oleh aplikasi: berhitung, warna dan bentuk, bahasa Inggris (keputusan pengguna 23 Des 2026: untuk anak tidak harus Islam saja).
// Soal hewan dan "Tahukah Kamu" ditulis tangan di tools/kuis/soal_anak.mjs. ucap = kalimat yang direkam suara orang (tools/suara/kata.mjs).
import { ambil, susun } from "./acak.js";

const S_HIT = "Berhitung", S_WRN = "Warna dan bentuk", S_ING = "Kosakata bahasa Inggris";
const besar = t => t[0].toUpperCase() + t.slice(1), bil = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const BILANGAN = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh"];
export const ucapHitung = (a, op, b) => `${besar(BILANGAN[a])} ${op === "+" ? "tambah" : op === "−" ? "kurang" : "kali"} ${BILANGAN[b]}, berapa?`;
const dekat = (r, n, min = 0) => { const s = new Set(); let g = 0; while (s.size < 3 && g++ < 90) { const x = n + bil(r, -4, 5); if (x >= min && x !== n) s.add(x); } return [...s]; };
const angka = (r, n, isi, min) => { const { opsi, benar } = susun(r, n, dekat(r, n, min)); return { k: "p", s: S_HIT, j: "", opsi: opsi.map(x => ({ t: String(x) })), benar, angka: 1, ...isi }; };
const BENDA = [["apel", "apel"], ["pisang", "pisang"], ["jeruk", "jeruk"], ["stroberi", "stroberi"], ["semangka", "semangka"], ["balon", "balon"], ["ikan", "ikan"], ["bintang", "bintang"]];
export function soalHitung(H, r, l) {
  const v = r();
  if (l === 1) {
    if (v < 0.55) { const [g, n] = ambil(r, BENDA), x = bil(r, 2, 9); return angka(r, x, { kunci: `ht${g}${x}`, t: `Ada berapa ${n}?`, gb: { hit: [g, x] }, j: `Ada ${x} ${n}.` }, 1); }
    if (v < 0.75) { const a = bil(r, 1, 6), l4 = [a, a + 1, a + 2, a + 3]; return { k: "u", s: S_HIT, kunci: "hu" + a, t: "Urutkan dari yang paling kecil", o: l4.map(String), j: l4.join(", ") + "." }; }
    const a = bil(r, 1, 8); return angka(r, a + 1, { kunci: "hs" + a, t: `Setelah angka ${a}, angka berapa?`, j: `${a}, lalu ${a + 1}.` }, 1);
  }
  if (l === 2 || l === 3) {
    const op = l === 2 ? "+" : "−"; let a = l === 2 ? bil(r, 1, 8) : bil(r, 3, 10), b = l === 2 ? bil(r, 1, Math.min(6, 10 - a)) : bil(r, 1, a - 1); const n = op === "+" ? a + b : a - b;
    if (v < 0.22) { const y = r() < 0.5, x = y ? n : n + (r() < 0.5 && n > 1 ? -1 : 1); return { k: "b", rumus: 1, s: S_HIT, kunci: `hb${a}${op}${b}`, t: `${a} ${op} ${b} = ${x}`, y: y ? 1 : 0, j: `${a} ${op} ${b} = ${n}.` }; }
    return angka(r, n, { kunci: `hp${a}${op}${b}`, t: `${a} ${op} ${b} = ?`, ucap: ucapHitung(a, op, b), rumus: 1, j: `${a} ${op} ${b} = ${n}.` });
  }
  if (l === 4) {
    if (v < 0.3) { const s = new Set(); while (s.size < 4) s.add(bil(r, 11, 99)); const u = [...s].sort((a, b) => a - b); return { k: "u", s: S_HIT, kunci: "hk" + u[0], t: "Urutkan dari yang paling kecil", o: u.map(String), j: u.join(", ") + "." }; }
    const t = v < 0.65, a = bil(r, 11, 40), b = bil(r, 3, t ? 30 : a - 2 > 9 ? 9 : a - 2), n = t ? a + b : a - b; return angka(r, n, { kunci: `hq${a}${t}${b}`, t: `${a} ${t ? "+" : "−"} ${b} = ?`, rumus: 1, j: `${a} ${t ? "+" : "−"} ${b} = ${n}.` });
  }
  const a = bil(r, 2, 9), b = bil(r, 2, 9);
  if (v < 0.25) return angka(r, a, { kunci: `hd${a}.${b}`, t: `${a * b} : ${b} = ?`, rumus: 1, j: `${a} × ${b} = ${a * b}, jadi ${a * b} : ${b} = ${a}.` }, 1);
  if (v < 0.5) { const [g, n] = ambil(r, BENDA.slice(0, 5)), k = bil(r, 2, 5); return angka(r, a * k, { kunci: `hc${a}${k}`, t: `Ada ${k} kantong. Tiap kantong berisi ${a} ${n}. Semuanya berapa?`, gb: { gb: g }, j: `${k} × ${a} = ${a * k}.` }, 1); }
  return angka(r, a * b, { kunci: `hx${a}.${b}`, t: `${a} × ${b} = ?`, ucap: ucapHitung(a, "×", b), rumus: 1, j: `${a} × ${b} = ${a * b}.` }, 1);
}

export const NAMA_WARNA = ["merah", "kuning", "biru", "hijau", "jingga", "ungu", "merah muda", "cokelat", "hitam", "putih"];
export const NAMA_BANGUN = ["lingkaran", "segitiga", "persegi", "persegi panjang", "bintang", "hati", "oval", "belah ketupat", "segi lima", "segi enam"];
export const CAMPURAN = [["merah", "kuning", "jingga"], ["biru", "kuning", "hijau"], ["merah", "biru", "ungu"], ["merah", "putih", "merah muda"], ["hitam", "putih", "abu-abu"]];
const SISI = { segitiga: 3, persegi: 4, "persegi panjang": 4, "segi lima": 5, "segi enam": 6, "belah ketupat": 4 };
const MIRIP = [["oval", "lingkaran"], ["persegi", "persegi panjang"], ["persegi", "belah ketupat"], ["segi lima", "segi enam"]];
const lain = (r, l, x, n = 3, tolak = () => false) => { const p = l.filter(y => y !== x && !tolak(y)), o = []; while (o.length < n && p.length) o.push(p.splice(Math.floor(r() * p.length), 1)[0]); return o; };
const serupa = x => y => MIRIP.some(m => m.includes(x) && m.includes(y));
export function soalWarna(H, r, l) {
  const v = r(), d = { k: "p", s: S_WRN, j: "" };
  if (l === 1) { const w = ambil(r, NAMA_WARNA), b = ambil(r, ["lingkaran", "bintang", "hati", "persegi"]), { opsi, benar } = susun(r, w, lain(r, NAMA_WARNA, w, 3, y => w === "merah" && y === "merah muda" || w === "merah muda" && y === "merah"));
    return v < 0.55 ? { ...d, kunci: "wc" + w, t: `Mana yang berwarna ${w}?`, opsi: opsi.map(x => ({ bg: [b, x], t: besar(x) })), benar } : { ...d, kunci: "wn" + w, t: "Ini warna apa?", gb: { bg: [b, w] }, opsi: opsi.map(x => ({ t: besar(x) })), benar, j: `Ini warna ${w}.` }; }
  if (l === 2 || (l === 5 && v < 0.35)) { const set = l === 2 ? NAMA_BANGUN.slice(0, 7) : NAMA_BANGUN, x = ambil(r, set), w = ambil(r, NAMA_WARNA.slice(0, 7)), { opsi, benar } = susun(r, x, lain(r, set, x, 3, l === 2 ? serupa(x) : () => false));
    return v < (l === 2 ? 0.5 : 0.18) ? { ...d, kunci: "bc" + x, t: `Mana bentuk ${x}?`, opsi: opsi.map(y => ({ bg: [y, w], t: besar(y) })), benar } : { ...d, kunci: "bn" + x, t: "Bentuk apa ini?", gb: { bg: [x, w] }, opsi: opsi.map(y => ({ t: besar(y) })), benar, j: `Ini bentuk ${x}.` }; }
  if (l === 3) {
    if (v < 0.62) { const [a, b, h] = ambil(r, CAMPURAN), { opsi, benar } = susun(r, h, lain(r, [...NAMA_WARNA, "abu-abu"], h, 3, y => y === a || y === b)); return { ...d, kunci: "wx" + h, t: `Cat ${a} dicampur ${b} jadi warna apa?`, gb: { campur: [a, b] }, opsi: opsi.map(x => ({ bg: ["tetes", x], t: besar(x) })), benar, j: `${besar(a)} dan ${b} menjadi ${h}.` }; }
    const [a, b, h] = ambil(r, CAMPURAN), y = r() < 0.5, s = y ? h : ambil(r, lain(r, NAMA_WARNA.slice(0, 7), h, 2, z => z === a || z === b)); return { k: "b", s: S_WRN, kunci: "wy" + h + y, t: `${besar(a)} dicampur ${b} menjadi ${s}.`, y: y ? 1 : 0, gb: { campur: [a, b] }, j: `${besar(a)} dan ${b} menjadi ${h}.` };
  }
  if (l === 4) { // pola berulang: AB, ABC, AAB
    const jenis = ambil(r, ["AB", "ABC", "AAB", "ABB"]), ws = lain(r, NAMA_WARNA.slice(0, 6), "", 3), bs = lain(r, ["lingkaran", "segitiga", "persegi", "bintang", "hati"], "", 3), sama = r() < 0.5, isi = i => [sama ? bs[0] : bs[i], ws[i]];
    const kod = [...jenis].map(c => "ABC".indexOf(c)), n = jenis.length === 2 ? 5 : 5 + Math.floor(r() * 2), pola = Array.from({ length: n }, (_, i) => isi(kod[i % kod.length])), jw = isi(kod[n % kod.length]), kunci = x => x.join("|"), salah = [0, 1, 2].map(isi).filter(x => kunci(x) !== kunci(jw)); salah.push([bs[1], ws[0]].join() === jw.join() ? [bs[1], ws[1]] : [bs[1], ws[0]]);
    const unik = [...new Map(salah.filter(x => kunci(x) !== kunci(jw)).map(x => [kunci(x), x])).values()].slice(0, 3); if (unik.length < 3) return null; const { opsi, benar } = susun(r, jw, unik);
    return { ...d, kunci: "pl" + kunci(jw) + jenis, t: "Lanjutannya apa?", gb: { pola }, opsi: opsi.map(x => ({ bg: x, t: `${besar(x[0])} ${x[1]}` })), benar, j: "Perhatikan bagian yang berulang." }; }
  const x = ambil(r, Object.keys(SISI)), n = SISI[x];
  if (v < 0.7) { const { opsi, benar } = susun(r, n, lain(r, [2, 3, 4, 5, 6, 8], n)); return { ...d, kunci: "ss" + x, t: `Berapa sisi bentuk ${x}?`, gb: { bg: [x, "biru"] }, angka: 1, opsi: opsi.map(y => ({ t: String(y) })), benar, j: `${besar(x)} punya ${n} sisi.` }; }
  const t = ambil(r, [["Bola bentuknya apa?", "Bulat", ["Segitiga", "Kotak", "Bintang"], { gb: "bola" }], ["Lingkaran punya berapa sudut?", "Tidak punya", ["Satu", "Tiga", "Empat"], { bg: ["lingkaran", "merah"] }], ["Bentuk apa yang semua sisinya sama panjang dan sudutnya siku-siku?", "Persegi", ["Oval", "Segitiga", "Lingkaran"], null]]), { opsi, benar } = susun(r, t[1], t[2]);
  return { ...d, kunci: "sk" + t[0], t: t[0], ...(t[3] ? { gb: t[3] } : {}), opsi: opsi.map(y => ({ t: y })), benar };
}

// [Inggris, Indonesia, gambar atau warna]
export const KATA_ING = [
  [["cat", "kucing", "kucing"], ["cow", "sapi", "sapi"], ["fish", "ikan", "ikan"], ["bird", "burung", "burung"], ["lion", "singa", "singa"], ["rabbit", "kelinci", "kelinci"], ["elephant", "gajah", "gajah"], ["monkey", "monyet", "monyet"], ["bee", "lebah", "lebah"], ["horse", "kuda", "kuda"], ["duck", "bebek", "bebek"], ["snake", "ular", "ular"]],
  [["apple", "apel", "apel"], ["banana", "pisang", "pisang"], ["orange", "jeruk", "jeruk"], ["grapes", "anggur", "anggur"], ["bread", "roti", "roti"], ["milk", "susu", "susu"], ["egg", "telur", "telur"], ["rice", "nasi", "nasi"], ["water", "air", "air"], ["carrot", "wortel", "wortel"], ["mango", "mangga", "mangga"], ["honey", "madu", "madu"]],
  [["red", "merah", 1], ["blue", "biru", 1], ["green", "hijau", 1], ["yellow", "kuning", 1], ["black", "hitam", 1], ["white", "putih", 1], ["pink", "merah muda", 1], ["purple", "ungu", 1], ["brown", "cokelat", 1], ["one", "satu"], ["three", "tiga"], ["five", "lima"], ["seven", "tujuh"], ["ten", "sepuluh"]],
  [["book", "buku", "buku"], ["pencil", "pensil", "pensil"], ["house", "rumah", "rumah"], ["car", "mobil", "mobil"], ["bag", "tas", "tas"], ["chair", "kursi", "kursi"], ["ball", "bola", "bola"], ["shoes", "sepatu", "sepatu"], ["umbrella", "payung", "payung"], ["sun", "matahari", "matahari"], ["moon", "bulan", "bulan"], ["flower", "bunga", "bunga"], ["tree", "pohon", "pohon"], ["key", "kunci", "kunci"]],
  [["Good morning", "Selamat pagi"], ["Good night", "Selamat tidur"], ["Thank you", "Terima kasih"], ["How are you?", "Apa kabar?"], ["I am happy", "Saya senang"], ["What is your name?", "Siapa namamu?"], ["Please help me", "Tolong bantu saya"], ["I am sorry", "Maafkan saya"], ["See you tomorrow", "Sampai jumpa besok"], ["I love my mother", "Saya sayang ibu saya"], ["Let's read a book", "Ayo membaca buku"], ["The water is cold", "Airnya dingin"]]];
const rupaIng = x => (x[2] === 1 ? { bg: ["lingkaran", x[1]] } : x[2] ? { gb: x[2] } : null);
export function soalInggris(H, r, l) {
  const L = KATA_ING[l - 1], x = ambil(r, L), v = r(), jenis = L.filter(y => !!y[2] === !!x[2]), d = { s: S_ING, sebut: "en " + x[0], j: `${besar(x[0])} artinya ${x[1].toLowerCase()}.` }, g = rupaIng(x);
  if (v < 0.16) { const p = [x, ...lain(r, jenis, x)]; return { k: "m", s: S_ING, kunci: "im" + x[0], t: "Pasangkan dengan artinya", o: p.map(y => [y[0], y[1]]), j: "" }; }
  const { opsi, benar } = susun(r, x, lain(r, jenis, x));
  if (g && v < 0.55) return { ...d, k: "p", kunci: "ig" + x[0], t: "Apa bahasa Inggrisnya?", gb: g, opsi: opsi.map(y => ({ t: y[0] })), benar };
  if (g) return { ...d, k: "p", kunci: "ip" + x[0], t: `Mana "${x[0]}"?`, ucap: "en " + x[0], opsi: opsi.map(y => ({ ...rupaIng(y), t: y[1] })), benar };
  return v < 0.6 ? { ...d, k: "p", kunci: "ia" + x[0], t: `Apa arti "${x[0]}"?`, ucap: "en " + x[0], opsi: opsi.map(y => ({ t: besar(y[1]) })), benar } : { ...d, k: "p", kunci: "ii" + x[0], t: `Bahasa Inggrisnya "${x[1]}" apa?`, opsi: opsi.map(y => ({ t: y[0] })), benar };
}
export const BUAT_ANAK = { hitungku: soalHitung, warnaku: soalWarna, inggris: soalInggris };
/** kalimat soal yang direkam (dipakai tools/suara/kata.mjs) */
export function kalimatAnak() {
  const l = []; for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) l.push(ucapHitung(a, "+", b)); for (let a = 3; a <= 10; a++) for (let b = 1; b < a; b++) l.push(ucapHitung(a, "−", b));
  l.push(...BENDA.map(b => `Ada berapa ${b[1]}?`), "Urutkan dari yang paling kecil", ...Array.from({ length: 8 }, (_, i) => `Setelah angka ${i + 1}, angka berapa?`), ...NAMA_WARNA.map(w => `Mana yang berwarna ${w}?`), "Ini warna apa?", "Bentuk apa ini?", ...NAMA_BANGUN.map(b => `Mana bentuk ${b}?`), ...CAMPURAN.map(([a, b]) => `Cat ${a} dicampur ${b} jadi warna apa?`), "Lanjutannya apa?", ...Object.keys(SISI).map(x => `Berapa sisi bentuk ${x}?`), "Apa bahasa Inggrisnya?", "Pasangkan dengan artinya");
  return l;
}
/** kata bahasa Inggris yang dibacakan suara berbahasa Inggris */
export const kataInggris = () => KATA_ING.flat().map(x => x[0]);
