import fs from "fs";
const u = [];
for (let i = 1; i <= 10; i++) u.push(...eval(fs.readFileSync(`t${i}.js`, "utf8")));
u.sort((a, b) => a.n - b.n);
u.forEach((x, i) => { if (x.n !== i) throw new Error("lubang n " + i); });
const B = [
 ["Muqaddimah", "مُقَدِّمَةُ الْمُصَنِّفِ"],
 ["Hakikat ilmu, fiqih & keutamaannya", "فَصْلٌ فِيْ مَاهِيَّةِ الْعِلْمِ وَالْفِقْهِ وَفَضْلِهِ"],
 ["Niat ketika belajar", "فَصْلٌ فِي النِّيَّةِ فِيْ حَالِ التَّعَلُّمِ"],
 ["Memilih ilmu, guru, teman & keteguhan", "فَصْلٌ فِي اخْتِيَارِ الْعِلْمِ وَالْأُسْتَاذِ وَالشَّرِيْكِ وَالثَّبَاتِ"],
 ["Memuliakan ilmu & ahlinya", "فَصْلٌ فِيْ تَعْظِيْمِ الْعِلْمِ وَأَهْلِهِ"],
 ["Kesungguhan, ketekunan & cita-cita", "فَصْلٌ فِي الْجِدِّ وَالْمُوَاظَبَةِ وَالْهِمَّةِ"],
 ["Permulaan, ukuran & urutan belajar", "فَصْلٌ فِيْ بِدَايَةِ السَّبَقِ وَقَدْرِهِ وَتَرْتِيْبِهِ"],
 ["Tawakal", "فَصْلٌ فِي التَّوَكُّلِ"],
 ["Waktu belajar", "فَصْلٌ فِيْ وَقْتِ التَّحْصِيْلِ"],
 ["Kasih sayang & nasihat", "فَصْلٌ فِي الشَّفَقَةِ وَالنَّصِيْحَةِ"],
 ["Mengambil faedah", "فَصْلٌ فِي الْاِسْتِفَادَةِ"],
 ["Wara' ketika belajar", "فَصْلٌ فِي الْوَرَعِ فِيْ حَالَةِ التَّعَلُّمِ"],
 ["Penguat hafalan & penyebab lupa", "فَصْلٌ فِيْمَا يُوْرِثُ الْحِفْظَ وَفِيْمَا يُوْرِثُ النِّسْيَانَ"],
 ["Rezeki & umur", "فَصْلٌ فِيْمَا يَجْلِبُ الرِّزْقَ وَمَا يَمْنَعُهُ وَمَا يَزِيْدُ فِي الْعُمُرِ وَمَا يَنْقُصُ"],
];
const d = { id: "talim", judul: "Ta'limul Muta'allim", ar: "تَعْلِيْمُ الْمُتَعَلِّمِ طَرِيْقَ التَّعَلُّمِ", satuan: "Halaman", satuanJamak: "halaman",
  bagian: B.map(([j, ar], i) => ({ id: "f" + i, j: i ? `Fasal ${i} · ${j}` : j, ar, fasal: u.filter(x => x.f === i).map(x => x.n) })),
  fasal: u.map(x => ({ n: x.n, j: x.j, kp: x.kp ? 1 : undefined, isi: x.isi })) };
const head = `// Ta'limul Muta'allim Thariqat At-Ta'allum — Burhanul Islam Az-Zarnuji (abad ke-6/7 H).
// Teks: cetakan Bulaq (Al-Mathba'ah Al-Miriyah) 1281 H, koleksi Bibliotheca Alexandrina di archive.org (AAlexandrina-116828),
// ditulis ulang dari gambar halamannya & dicocokkan dengan teks cetakan lain (tools/kitab/talim/cek.py). Harakat & terjemah disusun tim pondok (dibantu AI) — perlu dicek ustadz.
export const TALIM = `;
fs.writeFileSync("../../../src/kitab_talim.js", head + JSON.stringify(d) + ";\n");
console.log(u.length, "unit", d.bagian.map(b => b.fasal.length).join(","));
