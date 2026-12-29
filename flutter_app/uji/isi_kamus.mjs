// Kamus antarmuka Inggris dan Arab untuk aplikasi HP: isi src/kamus.js, src/kamus2.js, dan pola di src/i18n.js apa adanya,
// ditambah uji/kamus_hp.json untuk kalimat yang hanya ada di aplikasi HP. Diunduh HP hanya bila bahasanya diganti.
import fs from "node:fs";
import path from "node:path";

export async function isiKamus({ akar, muat, tulis, keluar }) {
  const { KAMUS, HARI, BULAN } = await muat("kamus"), { KAMUS2 } = await muat("kamus2");
  const t = fs.readFileSync(path.join(akar, "src/i18n.js"), "utf8");
  const ambil = nama => { const m = `const ${nama} = `, i = t.indexOf(m); if (i < 0) throw new Error("kamus: tidak ada " + nama + " di src/i18n.js"); return (0, eval)("(" + t.slice(i + m.length, akhir(t, i + m.length)) + ")"); };
  const hp = JSON.parse(fs.readFileSync(path.join(akar, "flutter_app/uji/kamus_hp.json"), "utf8")), k = { ...hp, ...KAMUS2, ...KAMUS };
  const pola = ambil("POLA").map(([re, en, ar]) => [re.source, re.flags.includes("i") ? 1 : 0, en, ar]);
  // acuan uji: hasil fungsi terjemah() web sendiri untuk contoh kalimat, dengan kamus yang sama
  const kode = t.replace(/^import .*$/gm, "").replace(/^export /gm, "").replace("const KAMUS = { ...K1 };", "const KAMUS = K;"), web = new Function("K", "K1", "HARI", "BULAN", "muatPaket", kode + "\nreturn terjemah;")(k, KAMUS, HARI, BULAN, null);
  const contoh = [...Object.keys(k).filter((_, i) => i % 9 === 0), "Senin, 5 Jan 2027", "12 santri", "Juz 30", "Kelas 7A", "Beranda · Kelas 8", "3 dari 30 juz", "Izin 0", "Pondok 29 (6 halaqah)", "5 Januari 2027", "Januari 2027", "hari ini", "Hafal: Juz 30", "Santri:",
    "Ahad, 3 Mei", "10 Feb 08.30", "Tingkat ringan", "87%", "Nama yang tidak ada di kamus", "Asrama Contoh · 12 santri", "· Hari ini", "Rekap Asrama Contoh", "12 dari 20 hari", "2–3 halaman"];
  if (keluar) fs.writeFileSync(path.join(keluar, "acuan-bahasa.json"), JSON.stringify(contoh.map(x => [x, web(x, 0), web(x, 1)])));
  const byte = tulis("kamus", { k, hari: HARI, bulan: BULAN, satuan: ambil("SATUAN"), pola, panjang: ambil("BLN_PANJANG"), en: ambil("BLN_EN"), ar: ambil("BLN_AR"), tingkat: ambil("ARTI_TINGKAT") });
  return { n: Object.keys(k).length, hp: Object.keys(hp).length, byte };
}
// akhir nilai: titik koma pertama di luar kurung, tanda kutip, dan regex
function akhir(t, i) {
  let d = 0, q = "";
  for (; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === "\\") i++; else if (q === "/" && c === "[") { while (t[++i] !== "]") if (t[i] === "\\") i++; } else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "/" && t[i + 1] === "/") i = t.indexOf("\n", i);
    else if (c === "/" && /[[,(]\s*$/.test(t.slice(Math.max(0, i - 4), i))) q = "/";
    else if ("([{".includes(c)) d++;
    else if (")]}".includes(c)) d--;
    else if (c === ";" && !d) return i;
  }
  throw new Error("kamus: nilai tidak berakhir");
}
