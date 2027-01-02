// Membuat lib/data_web.dart dan test/acuan_web.dart dari berkas web, supaya ikon, kalender Hijriah, dan jadwal sholat sama persis.
import fs from "fs";
const R = new URL("../..", import.meta.url).pathname;
const baca = f => fs.readFileSync(R + f, "utf8");
const bersih = s => s.replace(/^import .*$/gm, "").replace(/^export \{[^}]*\};?$/gm, "").replace(/^export /gm, "");
const q = x => JSON.stringify(x).replace(/\$/g, "\\$");

// ---- ikon
const ik = baca("src/ikon.js").split("export function Ikon")[0].replace(/const html = .*$/m, "");
const { DUO, PETA, WARNA } = new Function(bersih(ik) + "\nreturn {DUO,PETA,WARNA}")();
const svg = (L, a, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">` + L.map(([k, d, w]) => {
  const garis = (c, t) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return k === "w" ? garis("#fff", 1.9) : k === "s" ? garis(b, 1.9) : k === "gs" ? garis("#F2B12B", 1.9) : k[0] === "~" ? garis(k.slice(1), w || 1)
    : `<path d="${d}" fill="${k[0] === "#" ? k : k === "a" ? a : k === "b" ? b : "#F6B92E"}"/>`;
}).join("") + "</svg>";
const pakai = { quranI: "teal", tafsirI: "teal", doaI: "teal", jamI: "teal", tajwidI: "teal", fiqihI: "teal", kamusI: "coral", artikelI: "teal", videoI: "teal", bookopen: ["emerald", "blue"], checksq: "emerald", repeat: "teal", layers: ["indigo", "green", "blue", "orange", "purple"], mic: "orange", chart: "teal", briefcase: "slate", edit: "coral", calendar: "orange", shield: "coral", users: ["coral", "blue", "teal"], award: ["gold", "indigo"], sliders: "emerald", sehat: "emerald", grid: "slate", home: "coral", cal2: "pink", grafik: "indigo", target: ["indigo", "coral"], bintang: "gold", infaqI: "coral", pintu: "orange", lainnya: "emerald", clipboard: "emerald", bukuslate: ["slate"], door: "coral", user: "blue" };
// warna tambahan untuk menu Asrama
for (const [n, w] of [["checksq", "teal"], ["obrolan", "teal"], ["sehat", "teal"], ["chart", "purple"], ["grafik", "green"], ["edit", "slate"], ["checksq", "blue"], ["bookopen", "green"],
  ["iqro", "emerald"], ["edit", "orange"], ["file", "coral"], ["door", "emerald"], ["door", "pink"], ["chat", "teal"], ["clipboard", "orange"], ["edit", "coral"], ["moon", "indigo"], ["calendar", "teal"], ["alert", "pink"], ["clipboard", "indigo"], ["users", "indigo"], ["file", "indigo"], ["chart", "indigo"], ["chart", "green"], ["target", "emerald"], ["user", "teal"], ["book", "emerald"], ["book", "blue"], ["award", "coral"], ["calendar", "blue"], ["users", "green"], ["sparkle", "purple"], ["megaphone", "coral"], ["settings", "slate"], ["lock", "slate"], ["bell", "gold"], ["phone", "green"], ["search", "blue"], ["alert", "coral"], ["checksq", "indigo"], ["clock", "coral"], ["clock", "slate"], ["clock", "teal"], ["edit", "emerald"], ["file", "blue"], ["mic", "teal"], ["star", "emerald"], ["star", "gold"], ["target", "blue"], ["target", "orange"], ["maktabahI", "teal"], ["iqra", "teal"]]) pakai[n] = [...new Set([].concat(pakai[n] || [], w))];
// menu Akun Server
const garisUi = Object.fromEntries(["image", "flag", "eye"].map(n => [n, baca("src/ui.js").match(new RegExp(`\\b${n}: ?"([^"]+)"`))[1]]));
for (const [n, w] of [["image", "purple"], ["bell", "green"], ["flag", "gold"], ["shield", "slate"], ["eye", "indigo"], ["obrolan", "blue"]]) pakai[n] = [...new Set([].concat(pakai[n] || [], w))];
let o = "// DIBUAT OTOMATIS oleh uji/buat_data.mjs dari src/ikon.js dan src/waktu.js. Jangan diubah dengan tangan.\n\nconst ikonSvg = <String, String>{\n";
for (const [n, w] of Object.entries(pakai)) {
  const nama = n === "bukuslate" ? "bookopen" : n, L = DUO[PETA[nama] || nama];
  // web: yang tidak punya gambar dua warna memakai ikon garis
  if (!L && garisUi[nama]) { for (const warna of [].concat(w)) o += `  ${q(nama + ":" + warna)}: ${q(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${garisUi[nama]}" fill="none" stroke="${WARNA[warna][0]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`)},\n`; continue; }
  if (!L) { console.error("tidak ada ikon", n); continue; }
  for (const warna of [].concat(w)) o += `  ${q(nama + ":" + warna)}: ${q(svg(L, WARNA[warna][0], WARNA[warna][1]))},\n`;
}
o += "};\n\nconst warnaMuda = <String, int>{\n" + Object.entries(WARNA).map(([k, v]) => `  ${q(k)}: 0xFF${v[2].slice(1)},\n`).join("") + "};\n\n";

// ---- jenis pelanggaran dan acuan IMT menurut umur (WHO 2007)
const DT = new Function(bersih(baca("src/data.js")) + "\nreturn DATA")();
o += "/// (id, nama, tingkat, poin)\nconst pelanggaranBawaan = <(String, String, String, int)>[\n" + DT.pelanggaran.map(x => `  (${q(x.id)}, ${q(x.nama)}, ${q(x.tingkat)}, ${x.poin}),\n`).join("") + "];\n\n";
const imtW = new Function(bersih(baca("src/imt_who.js")) + "\nreturn { LMS, TERVERIFIKASI }")();
if (!imtW.TERVERIFIKASI) throw new Error("tabel IMT WHO belum terverifikasi");
o += "/// Acuan IMT menurut umur: jenis kelamin → (umur bulan, L, M, S)\nconst lmsWho = <String, List<(int, double, double, double)>>{\n" + Object.entries(imtW.LMS).map(([k, l]) => `  ${q(k)}: [${l.map(([b, a, m, c]) => `(${b}, ${a.toFixed(4)}, ${m.toFixed(4)}, ${c.toFixed(5)})`).join(", ")}],\n`).join("") + "};\n\n";

// ---- Hijriah: awal tiap bulan menurut tabel web (tanpa koreksi isbat dari database)
const wk = new Function("S", "localStorage", bersih(baca("src/waktu.js")) + "\nreturn {hijriah, awalBulanHijri, BULAN_H, fmtHijriah}")({ data: {} }, { getItem: () => null, setItem() {} });
o += "const bulanHijriah = [" + wk.BULAN_H.map(q).join(", ") + "];\n\n/// [tanggal Masehi awal bulan, bulan, tahun]\nconst awalHijriah = <(String, int, int)>[\n";
for (let y = 1448; y <= 1460; y++) for (let m = 1; m <= 12; m++) { const a = wk.awalBulanHijri(y, m); if (a) o += `  (${q(a.tgl)}, ${m}, ${y}),\n`; }
o += "];\n";

// ---- data bawaan untuk absen: halaqah, asrama (src/data.js) dan libur nasional (src/libur.js)
const D = new Function(bersih(baca("src/data.js")) + "\nreturn DATA")();
const LN = new Function(bersih(baca("src/libur.js")) + "\nreturn LIBUR_NASIONAL")();
o += "\nconst halaqahBawaan = <Map<String, Object>>[\n" + D.halaqah.map(h => `  {${Object.entries(h).filter(([, v]) => typeof v === "string").map(([k, v]) => `${q(k)}: ${q(v)}`).join(", ")}},\n`).join("") + "];\n";
o += "\nconst asramaBawaan = <Map<String, Object>>[\n" + D.asrama.map(a => `  {${Object.entries(a).filter(([, v]) => typeof v === "string").map(([k, v]) => `${q(k)}: ${q(v)}`).join(", ")}},\n`).join("") + "];\n";
o += "\n/// tanggal → nama libur nasional / cuti bersama\nconst liburNasional = <String, String>{\n" + LN.map(l => `  ${q(l.tgl)}: ${q(l.nama)},\n`).join("") + "};\n";
o += "\n// mushaf\nconst urutanJuz = <int>[" + D.urutanJuz.join(", ") + "];\n";
o += "const namaSurah = <String>[" + D.surah.map(q).join(", ") + "];\n";
o += "const jumlahAyat = <int>[" + D.ayah.join(", ") + "];\n";
o += "const halamanMushaf = <List<int>>[\n" + D.pages.map(p => `[${p.join(",")}]`).join(",\n") + ",\n];\n";
// menu yang dilepas di aplikasi HP (keputusan pemilik 28 Des 2026)
const LEPAS = new Set(["prestasi", "pantauHafalan", "akunGoogle"]); // akunGoogle: belum ada di aplikasi HP
const BL = new Function(bersih(baca("src/bantuan_layar.js")) + "\nreturn BANTUAN_LAYAR")();
o += "\n/// isi tombol \"?\" tiap layar (src/bantuan_layar.js)\nconst bantuanLayar = <String, (String, List<String>)>{\n" + Object.keys(BL).filter(k => BL[k] && !LEPAS.has(k)).map(k => `  ${q(k)}: (${q(BL[k][0])}, [${BL[k][1].map(x => q(x.replace("Mudir/Admin", "Mudir"))).join(", ")}]),\n`).join("") + "};\n";
const sy = baca("src/s_system.js"), iF = sy.indexOf("const FAQ = ["), FAQ = new Function("L", sy.slice(iF, sy.indexOf("\n];", iF) + 3) + "\nreturn FAQ")({ KKM: 65 });
o += "\n/// pertanyaan umum di layar Bantuan (src/s_system.js)\nconst faqAplikasi = <(String, String)>[\n" + FAQ.map(([t, j]) => `  (${q(t)}, ${q(j)}),\n`).join("") + "];\n";
const pv = new Function(bersih(baca("src/privasi_isi.js")) + "\nreturn { PRIVASI_TGL, PRIVASI_HTML }")();
o += `\n/// kebijakan privasi (src/privasi_isi.js): (jenis h|p|li, teks)\nconst privasiTgl = ${q(pv.PRIVASI_TGL)};\nconst privasiIsi = <(String, String)>[\n` + [...pv.PRIVASI_HTML.matchAll(/<(h4|p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(([, t, x]) => `  (${q(t === "h4" ? "h" : t)}, ${q(x.split("<").map((b, i) => (i ? b.slice(b.indexOf(">") + 1) : b)).join("").trim())}),\n`).join("") + "];\n";
const pn = baca("src/panduan.js"), iI = pn.indexOf("const ISI = {"), IP = new Function(pn.slice(iI, pn.indexOf("\n};", iI) + 3) + "\nreturn ISI")();
o += "\n/// panduan singkat 3 layar (src/panduan.js): (ikon, warna, judul, isi)\nconst panduanSingkat = <String, List<(String, String, String, String)>>{\n" + Object.entries(IP).map(([k, l]) => `  ${q(k)}: [${l.map(x => `(${[x.ik, x.w, x.t, x.p].map(q).join(", ")})`).join(", ")}],\n`).join("") + "};\n";
const pt = baca("src/petunjuk.js"), iKel = pt.indexOf("const KEL = ["), KEL = new Function(pt.slice(iKel, pt.indexOf("\n];", iKel) + 3) + "\nreturn KEL")();
// Di aplikasi HP Admin hanya administrasi (keputusan pemilik 28 Des 2026): beda dari web.
o += "\n/// susunan Panduan tiap menu (src/petunjuk.js): (judul, peran, kunci bantuanLayar)\nconst panduanMenu = <(String, String, List<String>)>[\n" + KEL.map(([j, r, k]) => [j, j === "Keadaan pondok" ? r.replace(/ admin$/, "") : r, j === "Admin" ? [...k, "arsipSantri"] : k]).map(([j, r, k]) => `  (${q(j)}, ${q(r)}, [${k.filter(x => !LEPAS.has(x)).map(q).join(", ")}]),\n`).join("") + "];\n";
const ui = baca("src/ui.js"), iP = ui.indexOf("const P = {"), Pg = new Function(ui.slice(iP, ui.indexOf("\n};", iP) + 3) + "\nreturn P")();
o += "\n/// ikon garis (src/ui.js)\nconst ikonGaris = <String, String>{\n" + Object.keys(Pg).filter(k => typeof Pg[k] === "string").map(k => `  ${q(k)}: ${q(Pg[k])},\n`).join("") + "};\n";
const lb = new Function(bersih(baca("src/libur.js")) + "\nreturn SETELAN_DEFAULT")();
o += `\nconst setelanBawaan = <String, String>{'ganjilMulai': '${lb.ganjilMulai}', 'ganjilMid': '${lb.ganjilMid}', 'ganjilSelesai': '${lb.ganjilSelesai}', 'genapMulai': '${lb.genapMulai}', 'genapMid': '${lb.genapMid}', 'genapSelesai': '${lb.genapSelesai}', 'mulaiPakai': '${lb.mulaiPakai}', 'Shubuh': '${lb.jamHalaqah.Shubuh}', 'Dhuha': '${lb.jamHalaqah.Dhuha}', 'Malam': '${lb.jamHalaqah.Malam}', 'jamMutabaah': '${lb.jamMutabaah}'};\n`;
o += "\nconst jamBawaan = <String, (String, String)>{\n" + D.jam.map(j => `  ${q(j.id)}: (${q(j.nama)}, ${q(j.mulai)}),\n`).join("") + "};\n";
o += "const mapelBawaan = <String, String>{\n" + D.mapel.map(m => `  ${q(m.id)}: ${q(m.nama)},\n`).join("") + "};\n";
o += "const jamSelesai = <String, String>{" + D.jam.map(j => `${q(j.id)}: ${q(j.selesai)}`).join(", ") + "};\n";
o += "const aspekMapel = <String, List<String>>{\n" + D.mapel.map(m => `  ${q(m.id)}: [${m.aspek.map(q).join(", ")}],\n`).join("") + "};\n";
const lgS = baca("src/logic.js"), iS = lgS.indexOf("export const SURAH_AKHIR_BARIS"), SB = new Function(bersih(lgS.slice(iS, lgS.indexOf("} };", iS) + 4)) + "\nreturn SURAH_AKHIR_BARIS")();
o += "/// baris (dari awal juz) tempat tiap surah Juz 29 dan 30 selesai\nconst surahAkhirBaris = <int, Map<int, int>>{" + Object.entries(SB).map(([j, m]) => `${j}: {${Object.entries(m).map(([a, b]) => `${a}: ${b}`).join(", ")}}`).join(", ") + "};\n";
o += "const jadwalBawaan = <Map<String, Object>>[\n" + D.jadwal.map(j => `  {${["id", "hari", "jam", "kelas", "mapel", "guru"].map(k => `${q(k)}: ${q(j[k])}`).join(", ")}},\n`).join("") + "];\n";
// ---- mutaba'ah dan Ceklis Musyrif: teks butirnya sama persis dengan web
const kh = baca("src/s_khidmah.js"), iK = kh.indexOf("export const KHIDMAH = [");
const KH = new Function(bersih(kh.slice(iK, kh.indexOf("\n];", iK) + 3)) + "\nreturn KHIDMAH")();
o += "\nconst butirIbadah = <String>[" + D.ibadah.map(q).join(", ") + "];\n";
o += "const butirAdab = <String>[" + D.adab.map(q).join(", ") + "];\n";
o += "/// butir ibadah yang terisi dari absen halaqah: indeks → sesi\nconst ibadahDariHalaqah = <int, String>{" + Object.entries(D.auto).filter(([, v]) => v[0] === "halaqah").map(([i, v]) => `${i}: ${q(v[1])}`).join(", ") + "};\n";
o += "\n/// Ceklis Musyrif: (judul kelompok, [(id, teks, keterangan)])\nconst kelompokCeklis = <(String, List<(String, String, String)>)>[\n" + KH.map(g => `  (${q(g.judul)}, [${g.butir.map(b => `(${q(b.id)}, ${q(b.t)}, ${q(b.ket || "")})`).join(", ")}]),\n`).join("") + "];\n";
fs.writeFileSync(R + "flutter_app/lib/data_web.dart", o);

// ---- acuan uji: jadwal sholat & tanggal Hijriah hasil kode web
const sh = new Function(bersih(baca("src/sholat.js")) + "\nreturn {jadwalMenit}")();
let t = "// DIBUAT OTOMATIS oleh uji/buat_data.mjs: hasil kode web, dipakai uji Flutter.\n\nconst acuanSholat = <String, List<int>>{\n";
for (const d of ["2026-12-26", "2027-03-15", "2027-06-21", "2027-09-23", "2028-02-29"]) { const j = sh.jadwalMenit(d); t += `  ${q(d)}: [${["Subuh", "Zuhur", "Ashar", "Maghrib", "Isya"].map(k => j[k]).join(", ")}],\n`; }
t += "};\n\nconst acuanHijriah = <String, String>{\n";
for (const d of ["2026-12-26", "2027-02-08", "2027-03-10", "2027-08-01", "2028-01-01"]) t += `  ${q(d)}: ${q(wk.fmtHijriah(d))},\n`;
t += "};\n";
const lg = baca("src/logic.js"), awalM = lg.indexOf("export const juzLines");
const mush = new Function("DATA", bersih(lg.slice(awalM, lg.indexOf("\n// ----", awalM))) + "\nreturn {posLabel, ayahAtBaris}")(D);
t += "\nconst acuanAyat = <String, String>{\n";
for (const [j, b] of [[30, 1], [30, 345], [29, 150], [1, 16], [1, 179], [15, 300]]) { const [su, ay] = mush.ayahAtBaris(j, b); t += `  ${q(j + ":" + b)}: ${q(D.surah[su - 1] + " " + ay)},\n`; }
t += "};\n";
fs.writeFileSync(R + "flutter_app/test/acuan_web.dart", t);

// ---- kartu "Hari ini" (bahan dan urutan harian sama dengan web)
const H = new Function(bersih(baca("src/harian_data.js")) + "\nreturn HARIAN")();
fs.writeFileSync(R + "flutter_app/assets/harian.json", JSON.stringify({ ayat: H.ayat, bacaan: H.bacaan, kalam: H.kalam }));
const A = new Function(bersih(baca("src/acak.js")) + "\nreturn {acak}")();
const hk = Math.floor(Date.UTC(2027, 0, 11) / 864e5), ix = (n, g) => A.acak([...Array(n).keys()], Math.floor(hk / n) * 7919 + g)[hk % n];
fs.appendFileSync(R + "flutter_app/test/acuan_web.dart", `\n/// pilihan "Hari ini" 11 Jan 2027 menurut web: [ayat, doa, kalam]\nconst acuanHarian = [${ix(H.ayat.length, 11)}, ${ix(H.bacaan.length, 29)}, ${ix(H.kalam.length, 47)}];\nconst panjangHarian = [${H.ayat.length}, ${H.bacaan.length}, ${H.kalam.length}];\n`);
