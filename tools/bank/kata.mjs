// Kosa kata pembanding salah ketik (src/bank/kata.js): kata yang benar-benar dipakai di terjemah kitab, doa, dan bank tanya jawab,
// urut dari yang paling sering. Pakai: node tools/bank/kata.mjs   (jalankan lagi setelah menambah kitab atau soal)
import fs from "fs";
import { fileURLToPath } from "url";
const AKAR = fileURLToPath(new URL("../../", import.meta.url));
globalThis.window = globalThis; globalThis.__ASETV__ = "x"; globalThis.__PAKET__ = {}; // pengganti lingkungan aplikasi (modul yang ikut termuat membutuhkannya)
globalThis.document = { hidden: true, addEventListener() { }, documentElement: { classList: { add() { }, remove() { } } } }; globalThis.localStorage = { getItem() { return null; }, setItem() { } };
await import(AKAR + "src/paket_kitab.js"); await import(AKAR + "src/paket_hadits.js"); await import(AKAR + "src/paket_ihya.js");
const { halamanDari } = await import(AKAR + "src/maktabah_isi.js"), { KITAB } = await import(AKAR + "src/maktabah_data.js"), { bersih } = await import(AKAR + "src/paham.js");
const dzikir = JSON.parse(fs.readFileSync(AKAR + "aset_dzikir/dzikir.json")), kitab = { ...window.__P_kitab, ...window.__P_hadits, ...window.__P_ihya }, f = new Map(), besar = new Map(); // besar = ditulis berhuruf besar di tengah kalimat (nama orang & tempat)
const baca = (t, n = 1) => { for (const w of bersih(t).match(/[a-z]+/g) || []) if (w.length > 2) f.set(w, (f.get(w) || 0) + n);
  for (const [, w] of String(t).matchAll(/[a-z,] ([A-Z][a-z]{2,})/g)) besar.set(w.toLowerCase(), (besar.get(w.toLowerCase()) || 0) + n); };
for (const k of KITAB) { const d = k.src === "arbain" ? dzikir : k.src === "paket" ? kitab[k.k] : null; if (d) for (const h of halamanDari(k, d)) for (const b of h.blok) baca((b.tr || "") + " " + (b.j || "")); }
baca(JSON.stringify(kitab.bank.map(({ src, id, ...x }) => x)), 3);
const { MASALAH, ISTILAH, SINONIM } = await import(AKAR + "src/fiqih_peta.js"), { SINONIM_TJ } = await import(AKAR + "src/tajwid_cari.js"); // masalah fiqih lama, istilah kitab, dan padanan kata
baca(MASALAH.map(m => [m.t, m.sub, m.ringkas, ...(m.alias || []), ...(m.contoh || [])].join(" ")).join(" "), 3); baca([...Object.values(ISTILAH).flat(), ...SINONIM.flat(), ...SINONIM_TJ.flat()].join(" "), 3);
const l = [...f].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]);
const TETAP = new Set("allah quran sunnah islam muslim ramadhan arafah syawal jumat senin kamis sabtu ahad subuh zuhur ashar maghrib isya syafii hanafi maliki hanbali rasulullah nabi masjid haji umrah kakbah qurban idul fitri adha".split(" "));
const nama = l.filter(w => !TETAP.has(w) && (besar.get(w) || 0) >= f.get(w) * 0.6), kata = l.filter(w => !nama.includes(w)); if (process.argv.includes("--nama")) console.log(nama.join(" "));
// kata Indonesia lain yang memang ada (dari Terjemah & Tafsir Kemenag): dikenal agar tidak dianggap salah ketik, tetapi bukan sasaran pembetulan
const g = new Map(), ada = new Set(l); for (let i = 1; i <= 114; i++) for (const w of JSON.parse(fs.readFileSync(AKAR + `aset_tafsir/${i}.json`)).flat().join(" ").match(/(?<![A-Za-z'’-])[a-z]{4,14}(?![A-Za-z'’-])/g) || []) g.set(w, (g.get(w) || 0) + 1);
const lain = [...g].filter(([w, n]) => n >= 8 && !ada.has(w) && bersih(w) === w).map(x => x[0]).sort();
fs.writeFileSync(AKAR + "src/bank/kata.js", `// Dibuat otomatis: node tools/bank/kata.mjs (kosa kata pembanding salah ketik, urut dari yang paling sering)\nexport const KATA = "${kata.join(" ")}";\nexport const NAMA = "${nama.join(" ")}"; // nama orang & tempat\nexport const LAIN = "${lain.join(" ")}"; // kata lain yang dikenal\n`);
console.log(kata.length, "kata", nama.length, "nama", lain.length, "lain", fs.statSync(AKAR + "src/bank/kata.js").size, "bita"); process.exit(0);
