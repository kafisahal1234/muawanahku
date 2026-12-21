// Rakit Tafsir Jalalain Juz 30: entri sumber (urai.py → /tmp/jl_urai.json) + harakat & terjemah tim (j*.js) → src/kitab_jalalain.js
import fs from "fs";
const U = JSON.parse(fs.readFileSync(process.argv[2] || "/tmp/jl_urai.json", "utf8"));
const H = {}; for (const f of fs.readdirSync(new URL(".", import.meta.url)).filter(f => /^j\d+\.js$/.test(f)).sort()) for (const r of (await import(new URL(f, import.meta.url))).default) H[r[0]] = r;
const NAMA = JSON.parse(fs.readFileSync(new URL("nama.json", import.meta.url), "utf8"));
const bare = s => s.replace(/[«»﴿﴾]/g, "").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[اأإآٱ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\u0621-\u064A ]/g, " ").replace(/\s+/g, " ").trim();
let beda = 0, kurang = [], fasal = [];
for (const o of U) {
  const blok = []; let cur = null;
  o.e.forEach((e, i) => {
    const id = o.s + "." + i, src = e.p; if (!src.length) return;
    const h = H[id]; if (!h) { kurang.push(id); return; }
    const seg = h[1].split("{}"), nQ = src.filter(p => p[0] === "Q").length;
    if (seg.length - 1 !== nQ) { console.log("JUMLAH {}", id, seg.length - 1, nQ); beda++; return; }
    const kSrc = bare(src.filter(p => p[0] === "K").map(p => p[1]).join(" ")), kMe = bare(seg.join(" ").replace(/﴿[^﴾]*﴾/g, m => m));
    if (kSrc !== kMe) { const a = kSrc.split(" "), b = kMe.split(" "); const sa = new Set(b), sb = new Set(a);
      console.log("BEDA", id, "| sumber-tanpa:", a.filter(w => !sa.has(w)).join(" "), "| tim-tambah:", b.filter(w => !sb.has(w)).join(" ")); beda++; }
    let ar = "", qi = 0; const Qs = src.filter(p => p[0] === "Q");
    seg.forEach((s, k) => { ar += s; if (k < Qs.length) ar += "(" + Qs[k][1] + ")"; });
    ar = ar.replace(/\s+/g, " ").replace(/\)(?=[^\s،.؛:)])/g, ") ").replace(/(?<=[^\s(])\(/g, " (").trim();
    if (cur && cur.a === e.a) { cur.ar += " " + ar; cur.tr += " " + h[2]; } else { cur = { a: e.a, ar, tr: h[2] }; blok.push(cur); }
  });
  fasal.push({ n: fasal.length, s: o.s, j: NAMA[o.s][0], ar: NAMA[o.s][1], blok: blok.map(b => ({ a: b.a, ar: b.ar, tr: b.tr })) });
}
console.log("beda", beda, "belum", kurang.length, kurang.slice(0, 5).join(" "), "…");
const done = fasal.filter(f => f.blok.length && f.blok.length >= 1 && !kurang.some(id => id.startsWith(f.s + ".")));
const out = { id: "jalalain", judul: "Tafsir Jalalain · Juz 30", ar: "تَفْسِيْرُ الْجَلَالَيْنِ", satuan: "Surah", satuanJamak: "surah", fasal: done.map((f, i) => ({ ...f, n: i })) };
fs.writeFileSync(new URL("../../../src/kitab_jalalain.js", import.meta.url), "// Dibuat tools/kitab/jalalain/rakit.mjs — jangan diubah manual.\n// Teks: Tafsir al-Jalalain (al-Mahalli & as-Suyuthi), korpus OpenITI 0911Suyuti.TafsirJalalayn.Shamela0012876-ara1; ayat: Mushaf Standar Indonesia (Kemenag).\n// Harakat syarah & terjemah Indonesia disusun tim pondok (dibantu AI), perlu dicek ustadz.\nexport const JALALAIN = " + JSON.stringify(out) + ";\n");
console.log("surah", done.length, "ukuran", JSON.stringify(out).length);
