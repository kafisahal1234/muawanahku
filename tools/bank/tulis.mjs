// Merakit soal bank yang ditulis ringkas (tools/bank/soal/*.txt) menjadi src/bank/soal_kitab_isi.js. Pakai: node tools/bank/tulis.mjs
// Bentuk berkasnya: baris "#bab|Kelompok", lalu satu baris satu soal:
//   id|Pertanyaan?|padanan;padanan|Jawaban singkat|Judul: butir / butir // Judul lain: butir|kode kitab + n + potongan terjemah; …
// Potongan terjemah harus sama persis dengan teks kitabnya; diperiksa tools/bank/cek.mjs. id tidak boleh diubah sesudah terbit.
import fs from "fs";
import { fileURLToPath } from "url";
const D = fileURLToPath(new URL("./soal/", import.meta.url)), OUT = fileURLToPath(new URL("../../src/bank/soal_kitab_isi.js", import.meta.url));
const { BANK } = await import("../../src/bank/semua.js"), { MASALAH } = await import("../../src/fiqih_peta.js");
const pol = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), punya = new Set(); // padanan yang sudah dimiliki soal lain tidak diambil alih
for (const x of [...MASALAH, ...BANK]) if (!x.id.startsWith("k-")) for (const t of [x.t, ...(Array.isArray(x.alias) ? x.alias : (x.alias || "").split("|"))]) punya.add(pol(t));
let lepas = 0; const l = [], ada = new Set(); let salah = 0; const lapor = (f, n, x) => { salah++; console.log("✗", f + ":" + n, x); };
for (const f of fs.readdirSync(D).filter(x => x.endsWith(".txt")).sort()) {
  let bab = "", sub = ""; fs.readFileSync(D + f, "utf8").split("\n").forEach((b, i) => {
    b = b.trim(); if (!b || b.startsWith("//")) return;
    if (b[0] === "#") { [bab, sub] = b.slice(1).split("|").map(x => x.trim()); return; }
    const k = b.split("|").map(x => x.trim()); if (k.length !== 6) return lapor(f, i + 1, "kolomnya " + k.length + ": " + b.slice(0, 60));
    const [id, t, al, ringkas, p, s] = k; if (ada.has(id)) lapor(f, i + 1, "id kembar " + id); ada.add(id);
    const poin = p ? p.split(" // ").map(x => { const j = x.indexOf(": "); return [x.slice(0, j), x.slice(j + 2).split(" / ").map(y => y.trim())]; }) : [];
    const src = s.split(/;\s*(?=[a-z]{2}\d+ )/).map(x => { const m = /^([a-z]{2})(\d+) (.+)$/.exec(x.trim()); if (!m) { lapor(f, i + 1, "sumber: " + x); return null; } return [m[1], +m[2], m[3]]; }).filter(Boolean);
    if (punya.has(pol(t))) lapor(f, i + 1, "pertanyaan sudah ada: " + t); punya.add(pol(t));
    const milik = al.split(";").map(x => x.trim()).filter(x => { if (!x) return false; const y = pol(x); if (punya.has(y)) { lepas++; return false; } punya.add(y); return true; });
    l.push([bab, sub, "k-" + id, t, milik.join("|"), ringkas, poin, src]);
  });
}
fs.writeFileSync(OUT, "// Dibuat oleh tools/bank/tulis.mjs dari tools/bank/soal/*.txt. Jangan diubah dengan tangan.\nconst S = [\n" + l.map(x => JSON.stringify(x)).join(",\n") + "\n];\nexport const SOAL_ISI = S.map(([bab, sub, id, t, alias, ringkas, poin, src]) => ({ id, bab, sub, t, alias, ringkas, poin, src }));\n");
console.log(l.length, "soal ditulis, salah", salah + ", padanan kembar dilepas", lepas); process.exit(salah ? 1 : 0);
