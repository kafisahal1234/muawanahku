// Kamus Bahasa: kata, ruang, kelompok, urutan, dan gambar dari berkas web (src/bahasa_*.js) menjadi assets/bahasa.json.
import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
const R = new URL("../..", import.meta.url).pathname;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bahasa-"));
const buka = async f => { const t = path.join(tmp, f + ".mjs"); fs.copyFileSync(R + "src/" + f + ".js", t); return import(pathToFileURL(t).href); };
const { KATA, TEMPAT, ALIH, KUMPUL, asal } = await buka("bahasa_kata"), { BENDA, LATAR } = await buka("bahasa_gambar");
const urut = (f, b) => { const u = KATA.map((w, i) => i); return u.sort((a, c) => f(KATA[a]).localeCompare(f(KATA[c]), b)); };
const app = fs.readFileSync(R + "src/bahasa_app.js", "utf8"), i = app.indexOf("const TEMBOK={");
const TEMBOK = new Function(app.slice(i, app.indexOf("};", i) + 2) + "\nreturn TEMBOK")();
// [kelas, jalur, tebal]
const tembok = Object.fromEntries(Object.entries(TEMBOK).map(([t, s]) => [t, [...s.matchAll(/<path class="(\w+)"(?: stroke-width="([\d.]+)")? d="([^"]+)"\/>/g)].map(m => [m[1], m[3], +(m[2] || 1.6)])]));
for (const [t, l] of Object.entries(tembok)) if (l.length !== (TEMBOK[t].match(/<path/g) || []).length) throw new Error("tembok " + t);
const kata = KATA.map(w => { const o = Object.fromEntries(Object.entries(w).filter(([k]) => k[0] !== "_")), a = asal(w.k); if (a) o.di = [a.t, a.r]; return o; });
fs.writeFileSync(R + "flutter_app/assets/bahasa.json", JSON.stringify({
  kata, tempat: TEMPAT, alih: ALIH, kumpul: Object.entries(KUMPUL).map(([k, v]) => ({ k, ...v })), tembok, gambar: BENDA, latar: LATAR,
  urut: { id: urut(w => w.id, "id"), en: urut(w => w._en, "id"), ar: urut(w => w._ar, "ar") },
}));
fs.rmSync(tmp, { recursive: true });
console.log("bahasa", KATA.length, "kata");
