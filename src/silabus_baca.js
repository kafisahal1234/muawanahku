// Pembaca silabus (tanpa tampilan, tanpa AI, tanpa jaringan): isi berkas → daftar materi yang masih harus diperiksa guru.
// Masukan "blok" dari silabus_berkas.js: { jenis: "tabel", nama, lunak, baris: [[sel]] } atau { jenis: "teks", baris: [{ t, lv, tp }] }.
//   sel = { t }; sel gabungan (rowspan/colspan) memakai OBJEK YANG SAMA di semua kotaknya. lunak = baris putus karena lebar kolom (PDF).
// Pegangan: yang tidak dikenali tidak ditebak. Barisnya diberi tanda atau masuk "dilewati" supaya guru melihatnya sendiri.
// Aturan lengkap dan contohnya: test/silabus_baca.mjs. Aplikasi HP memakai aturan yang sama.

const ANGKA_ARAB = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9 };
const angka = t => String(t == null ? "" : t).replace(/[٠-٩]/g, c => ANGKA_ARAB[c]);
export const bersih = t => String(t == null ? "" : t).replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00ad]/g, "").replace(/[ \t]+/g, " ").trim();
const polos = t => bersih(t).toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();
const ROMAWI = { i: 1, v: 5, x: 10, l: 50 };
const romawi = t => { const s = String(t).toLowerCase(); if (!/^[ivxl]+$/.test(s)) return 0; let n = 0; for (let i = 0; i < s.length; i++) { const a = ROMAWI[s[i]], b = ROMAWI[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };

// ---------- mengenali kolom dari judulnya ----------
// [bidang, bobot, pola]. "sub" = rincian materi: bila ada bersama kolom materi lain, yang rinci menjadi materi dan yang besar menjadi bab.
const POLA = [
  ["no", 10, /^(no|nomor|nomer|number|رقم|الرقم)$/],
  ["smt", 10, /^(semester|smt|الفصل)$/],
  ["temu", 10, /^(pertemuan|pert|tatap muka|tm|meeting|الحصة|اللقاء)( ke)?$/],
  ["pekan", 10, /^(pekan|minggu|mgg|week|الأسبوع)( ke| efektif)?$/],
  ["waktu", 11, /^(jumlah|jml|banyak|alokasi|total) (pertemuan|tatap muka|tm|jp|jam|waktu|jam pelajaran)/],
  ["waktu", 10, /^(alokasi( waktu)?|jp|jpl|jam pelajaran|jam|waktu|durasi|time allocation|عدد الحصص|الحصص|الزمن)( jp| jam| menit| pertemuan)?$/],
  ["waktu", 6, /\b(alokasi|jp|jam pelajaran)\b/],
  ["tujuan", 10, /\btujuan\b|^tp$|^atp$|learning (objective|goal)|الأهداف|الهدف/],
  ["tujuan", 8, /kompetensi dasar|^kd( |$)|^sub ?cpmk/],
  ["tujuan", 7, /indikator|^ikt?p$/],
  ["tujuan", 5, /capaian|^cp$|^cpmk$|kemampuan akhir/],
  ["sub", 10, /^sub ?(materi|pokok bahasan|topik|tema|bab|bahasan|unit)|^(uraian|rincian|isi|cakupan|detail) (materi|pembelajaran|pokok)/],
  ["materi", 10, /^materi( pokok| pembelajaran| ajar| pelajaran| esensial| inti| ajaran)*$|^(judul|nama|daftar) materi$|^materi (yang )?/],
  ["materi", 9, /\bmateri\b|pokok bahasan|bahan (kajian|ajar)|^topik|^topic|^pembahasan$|^judul( pelajaran)?$|الموضوع|المادة|الدرس/],
  ["materi", 5, /^tema\b|^pelajaran$|ruang lingkup|^konten$/],
  ["bab", 10, /^(bab|unit|chapter|modul|nama bab|judul bab|bab ke|الباب|الوحدة)$/],
  ["bab", 7, /^(tema|elemen|domain|aspek|kitab|bagian)\b/],
  ["bab", 4, /standar kompetensi|^sk$/],
  ["lain", 9, /kegiatan|metode|strategi|model|media|penilaian|asesmen|evaluasi|sumber|referensi|profil|keterangan|^ket$|bulan|tanggal|kompetensi inti|^ki$|teknik|instrumen|paraf|catatan|kelas/],
];
// judul yang terpotong di kolom sempit PDF ("Komp etensi Das ar") dikenali tanpa spasinya
const RAPAT = [["sub", 10, /^sub(materi|pokokbahasan|topik)/], ["materi", 9, /materi(pokok|pembelajaran|ajar)|pokokbahasan|^materi$/], ["waktu", 10, /alokasiwaktu|jampelajaran|^alokasi$/], ["tujuan", 10, /tujuanpembelajaran|^tujuan$/], ["tujuan", 8, /kompetensidasar/], ["tujuan", 5, /capaianpembelajaran/], ["lain", 9, /kegiatan|penilaian|sumberbelajar|keterangan|asesmen/], ["temu", 10, /^pertemuan(ke)?$/], ["pekan", 10, /^(pekan|minggu)(ke)?$/]];
export function kenaliJudul(teks) {
  const s = polos(teks); if (!s || s.length > 60) return [];
  const k = POLA.filter(([, , p]) => p.test(s)).map(([f, w]) => ({ f, w })).sort((a, b) => b.w - a.w); if (k.length) return k;
  const r = RAPAT.find(([, , p]) => p.test(s.replace(/ /g, ""))); return r ? [{ f: r[0], w: r[1] }] : [];
}
export const BIDANG = [["materi", "Materi"], ["bab", "Bab"], ["tujuan", "Tujuan"], ["waktu", "Alokasi waktu"], ["temu", "Pertemuan ke"], ["pekan", "Pekan"]];
export function petaKolom(judul) {
  const peta = {}, dipakai = new Set(), calon = judul.map((t, i) => ({ i, k: kenaliJudul(t) }));
  const terbaik = (f, bebas = true) => { let b = null; calon.forEach(c => { if (bebas && dipakai.has(c.i)) return; const x = c.k.find(y => y.f === f), atas = c.k[0]; if (!x || (atas.w > x.w && atas.f !== "lain" && atas.f !== f)) return; if (!b || x.w > b.w) b = { i: c.i, w: x.w }; }); return b; };
  const ambil = (f, b) => { if (b) { peta[f] = b.i; dipakai.add(b.i); } return b; };
  ambil("no", terbaik("no")); ambil("smt", terbaik("smt")); ambil("waktu", terbaik("waktu")); ambil("temu", terbaik("temu")); ambil("pekan", terbaik("pekan"));
  const sub = terbaik("sub"); if (sub) ambil("materi", sub);
  const besar = terbaik("materi"), bab = terbaik("bab");
  if (sub) ambil("bab", bab && bab.w >= 10 ? bab : besar || bab);
  else { ambil("materi", besar); const b2 = terbaik("bab"); ambil("bab", b2); }
  ambil("tujuan", terbaik("tujuan"));
  return peta;
}

// ---------- isi sel ----------
const BUTIR = /^\s*(?:[-–—•▪●○◦*➢➤✓✔]|\(?\d{1,2}[.)]|\(?[a-zA-Z][.)])\s+/;
// satu sel → daftar isinya. Bernomor atau berbutir = isi sendiri; baris biasa di PDF yang belum selesai disambung oleh silabus_berkas.js.
export function uraiSel(t) {
  const out = []; let ada = false;
  String(t || "").split(/\n+/).map(bersih).filter(Boolean).forEach(b => {
    const m = BUTIR.exec(b), isi = m ? b.slice(m[0].length).trim() : b; if (m) ada = true;
    if (isi) out.push({ t: isi, butir: !!m });
  });
  const arab = x => /[\u0600-\u06ff]/.test(x), latin = x => /[a-z]/i.test(x);
  if (!ada && out.length === 2 && arab(out[0].t) !== arab(out[1].t) && latin(out[0].t) !== latin(out[1].t)) return { kepala: "", isi: [out.map(x => x.t).join(" ")] }; // judul dua bahasa
  const kepala = ada && out.length > 1 && !out[0].butir && out.slice(1).every(x => x.butir) ? out.shift().t.replace(/\s*:$/, "") : "";
  return { kepala, isi: out.map(x => x.t.replace(/[;,]$/, "")) };
}
const gabungIsi = u => (u.kepala ? u.kepala + (u.isi.length ? ": " : "") : "") + u.isi.join(", ");

// "4 JP", "2 x 40 menit", "3 pertemuan", "2" → { n, s: "jp"|"temu"|"pekan"|"angka", t }
const menitJp = s => { const m = s.match(/x\s*(\d{2,3})\s*(?:menit|mnt|min|'|’|\)|$)/); return m && +m[1] >= 25 && +m[1] <= 60 ? { menit: +m[1] } : {}; };
export function uraiWaktu(teks, judul = "") {
  const t = bersih(teks).replace(/\n/g, " "), s = angka(t).toLowerCase().replace(/×/g, "x"); if (!s || !/\d/.test(s)) return null;
  let m;
  if ((m = s.match(/(\d{1,2})\s*(?:x\s*|kali\s*)?(?:pertemuan|tatap muka|tm\b|pert\b)/))) return { n: +m[1], s: "temu", t };
  if ((m = s.match(/(\d{1,2})\s*x\s*\(?\s*(\d{1,2})\s*(?:x|jp|jam)/))) return { n: m[1] * m[2], s: "jp", t, per: +m[2], ...menitJp(s) }; // 3 x (2 x 40 menit): per = JP tiap pertemuan
  if ((m = s.match(/(\d{1,2})\s*x\s*\d{2,3}\s*(?:menit|mnt|min|'|’)?/))) return { n: +m[1], s: "jp", t, ...menitJp(s) };
  const jp = [...s.matchAll(/(\d{1,3})\s*(?:x\s*)?(?:jp|jam|jpl|حص)/g)]; if (jp.length) return { n: jp.reduce((a, x) => a + +x[1], 0), s: "jp", t };
  if ((m = s.match(/(\d{1,2})\s*(?:pekan|minggu)/))) return { n: +m[1], s: "pekan", t };
  if ((m = s.match(/^(\d{1,3})$/))) { const st = /pertemuan|tatap muka|\btm\b/i.test(judul) ? "temu" : /\bjp|jam|menit/i.test(judul) ? "jp" : "angka"; return { n: +m[1], s: st, t: st === "jp" ? `${+m[1]} JP` : st === "temu" ? `${+m[1]} pertemuan` : t }; }
  return null;
}
const BULAN = /jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec|muharram|safar|rabi|jumad|rajab|sya|ramad|syaw|dzul/i;
// "3", "Pekan 3", "3-4", "III" → { a, b }; tanggal dan nama bulan bukan nomor pekan
export function uraiNomor(teks) {
  const t = angka(bersih(teks)).toLowerCase().replace(/\n/g, " "); if (!t || BULAN.test(t) || /\d{4}|\d+\/\d+\//.test(t)) return null;
  const s = t.replace(/^(pekan|minggu|week|pertemuan|pert|tatap muka|tm|ke)[\s.:-]*(ke[\s.:-]*)?/, "").trim(), m = s.match(/^(\d{1,2}|[ivx]+)(?:\s*(?:-|–|—|s\/d|s\.d\.?|sd|sampai|dan|&|,|\+)\s*(\d{1,2}|[ivx]+))*$/); if (!m) return null;
  const semua = s.match(/\d{1,2}|[ivx]+/g).map(x => +x || romawi(x)).filter(Boolean); if (!semua.length) return null;
  const a = Math.min(...semua), b = Math.max(...semua); return a > 60 || b > 60 ? null : { a, b };
}
const SMT = /\b(?:semester|smt)\b(?:[\s.:=]*(?:(?:VIII|VII|IX|[7-9])\s?[A-D]?\s*[\/,-]\s*)?(satu|dua|ii|i|1|2)\b|[^\n]{0,24}?\b(ganjil|gasal|genap)\b)/i;
export const semesterDari = t => { const s = String(t || ""); if (/ganjil\s*(\/|dan|&)\s*genap|(1|i)\s*(dan|&)\s*(2|ii)\b/i.test(s)) return ""; const m = s.match(SMT) || s.match(/^\s*(ganjil|gasal|genap)\s*$/i); return !m ? "" : /genap|dua|ii|2/i.test(m[2] || m[1]) ? "genap" : "ganjil"; };
export const kelasDari = t => { const m = String(t || "").match(/\b(?:kelas|kls)\b[^\n:]{0,24}?[\s:]*\b(VIII|VII|IX|XII|XI|X|[7-9]|1[0-2])\s?([A-D])?\b/i); return m ? { n: +m[1] || romawi(m[1]), h: m[2] ? m[2].toUpperCase() : "" } : null; };

// ---------- tabel ----------
const unik = r => [...new Set(r.filter(s => s && bersih(s.t)))];
const mirip = (a, b) => a.length === b.length && a.every((s, i) => polos(s && s.t) === polos(b[i] && b[i].t));
function cariJudul(baris) {
  for (let i = 0; i < Math.min(baris.length, 60); i++) {
    const u = unik(baris[i]); if (u.length < 2) continue;
    const kenal = u.map(s => kenaliJudul(s.t)[0]).filter(Boolean), inti = kenal.filter(k => /materi|sub|tujuan|bab/.test(k.f));
    if (!inti.length || kenal.length < 2 || kenal.length < u.length * .4) continue;
    // judul bertingkat: baris berikutnya masih memuat sel judul yang digabung ke bawah
    let z = i; while (z + 1 < baris.length && z - i < 2 && baris[z + 1].some((s, k) => s && s === baris[i][k] && bersih(s.t)) && !kenaliIsi(baris[z + 1], baris[i])) z++;
    const judul = baris[i].map((s, k) => { const d = []; for (let r = i; r <= z; r++) { const x = baris[r][k]; if (x && bersih(x.t) && !d.includes(x)) d.push(x); } return { t: d.map(x => bersih(x.t.replace(/\n/g, " "))).join(" "), akhir: d.length ? bersih(d[d.length - 1].t.replace(/\n/g, " ")) : "" }; });
    return { i, z, judul };
  }
  return null;
}
// baris di bawah judul yang ternyata sudah isi (kolom yang tidak digabung berisi kalimat panjang)
const kenaliIsi = (r, atas) => r.some((s, k) => s && s !== atas[k] && bersih(s.t).length > 45);
const UJIAN = /^(ulangan|penilaian|asesmen|sumatif|formatif|ujian|uts|uas|pts|pas|pat|sts|sas|remedial|pengayaan|libur|cadangan|review|murojaah|muraja'?ah)\b/i;
const JUMLAH = { test: t => /^(jumlah|total|sub ?total)\b/i.test(t) || /^(jumlah|total)$/i.test(String(t).replace(/ /g, "")) };
const BABKEPALA = /^(bab|unit|bagian|tema|modul|chapter|elemen|الباب|باب)\b/i;

function bacaTabel(b, no) {
  const kj = cariJudul(b.baris), lebar = Math.max(...b.baris.map(r => r.length));
  // judul kolomnya ada tetapi tidak dikenal: namanya tetap ditawarkan, guru yang memilih kolomnya
  const b0 = b.baris[0] || [], duga = !kj && b.baris.length > 2 && b0.length > 1 && unik(b0).length === b0.length && b0.every(s => bersih(s.t).length < 40 && /\p{L}{2}/u.test(s.t));
  let judul = duga ? b0.map(s => bersih(s.t.replace(/\n/g, " "))) : kj ? kj.judul.map(x => { const k = kenaliJudul(x.akhir)[0], g = kenaliJudul(x.t)[0]; return k && (!g || k.w >= g.w) ? x.akhir : x.t; }) : Array.from({ length: lebar }, () => "");
  // kolom yang sebenarnya satu (digabung ke samping dari judul sampai isi) atau kosong tidak ditawarkan
  const mulai = kj ? kj.z + 1 : duga ? 1 : 0, isi = b.baris.slice(mulai), kolom = [];
  for (let k = 0; k < lebar; k++) {
    const ada = isi.map(r => r[k]).filter(s => s && bersih(s.t)), kembar = k > 0 && isi.length && isi.every(r => r[k] === r[k - 1]) && judul[k] === judul[k - 1];
    if (kembar || (!ada.length && !judul[k])) continue;
    const c = ada.find(s => bersih(s.t).length > 2) || ada[0]; kolom.push({ k, judul: judul[k], contoh: c ? bersih(c.t.replace(/(^|\n)\s*[-–•▪●*]\s*/g, "$1").replace(/\n/g, ", ")).slice(0, 60) : "" });
  }
  const peta0 = petaKolom(kolom.map(c => c.judul)), peta = {}; Object.entries(peta0).forEach(([f, i]) => (peta[f] = kolom[i].k));
  // kolom "Pertemuan" berisi urutan (1, 2, 3) atau jumlah (2, 2, 4)?
  if (peta.temu != null && !/ ke$/i.test(polos(judul[peta.temu]))) { const v = isi.map(r => r[peta.temu]).filter((s, i, a) => s && s !== a[i - 1]).map(s => uraiNomor(s.t)).filter(Boolean); if (v.length > 1 && !v.every((x, i) => !i || x.a > v[i - 1].a)) { if (peta.waktu == null) peta.waktu = peta.temu; delete peta.temu; } }
  if (peta.waktu != null) { const v = [...new Set(isi.map(r => r[peta.waktu]))].filter(s => s && bersih(s.t)); if (v.length && v.filter(s => uraiWaktu(s.t, judul[peta.waktu])).length < v.length * .3) delete peta.waktu; }
  if (!kj && peta.materi == null) { const teks = kolom.filter(c => isi.filter(r => r[c.k] && /\p{L}{3}/u.test(r[c.k].t)).length > isi.length * .5); if (teks.length === 1) peta.materi = teks[0].k; }
  return { id: "t" + no, jenis: "tabel", nama: b.nama || "", lunak: !!b.lunak, tebak: !!b.tebak, kenal: !!kj, judul, kolom, peta, isi, kepala: kj ? b.baris.slice(kj.i, kj.z + 1) : duga ? [b0] : [], duga, atas: kj ? b.baris.slice(0, kj.i) : [], smt: b.smt || "", kelas: b.kelas || null };
}

// satu tabel + petanya → butir mentah
function butirTabel(T, lompat) {
  const P = T.peta, out = [], sel = (r, f) => (P[f] == null ? null : r[P[f]]), tx = s => (s ? bersih(s.t.replace(/\n/g, " ")) : "");
  const isiTj = s => { const x = uraiSel(s.t); return [...(x.kepala ? [x.kepala] : []), ...x.isi]; };
  // kalimat yang terpotong halaman PDF disambung, bukan dianggap tujuan baru
  const sambungTujuan = (o, x) => { const n = o.tujuan.length; if (T.lunak && n && x.length && /^\p{Ll}/u.test(x[0])) { o.tujuan[n - 1] += " " + x.shift(); o.tanda.add("potong"); } o.tujuan.push(...x); };
  let bab = "", smt = T.smt, akhir = null, babKepala = false;
  T.isi.forEach(r => {
    const u = unik(r); if (!u.length) return;
    if (T.kepala.some(k => mirip(k, r))) return; // judul yang diulang di halaman berikutnya
    const semua = u.map(s => tx(s)); if (semua.every((x, i) => new RegExp(`^\\(?${i + 1}\\)?$`).test(x)) && u.length > 2) return; // baris nomor kolom (1) (2) (3)
    const m = sel(r, "materi"), mt = tx(m), s1 = semua[0], lebarPenuh = u.length === 1 && r.filter(s => s === u[0]).length > 1, sendiri = u.length === 1 && u[0] !== m;
    const hanyaMateri = u.length === 1 && u[0] === m && !lebarPenuh;
    if (lebarPenuh || sendiri || (u.length === 1 && BABKEPALA.test(mt))) {
      const sm = semesterDari(s1);
      if (sm) { smt = sm; akhir = null; bab = ""; if (s1.length < 40) return; }
      if (JUMLAH.test(s1)) { lompat.push({ t: s1, sebab: "jumlah" }); return; }
      if (sendiri && !lebarPenuh && u[0] === sel(r, "tujuan") && akhir) { sambungTujuan(akhir, isiTj(u[0])); return; }
      if (!sm && s1.length <= 120 && !(sendiri && !lebarPenuh && P.bab == null && /^\d+$/.test(s1))) { bab = s1; babKepala = true; akhir = null; }
      return;
    }
    if (semua.some(x => JUMLAH.test(x)) && (JUMLAH.test(mt) || !mt || m === u.find(s => JUMLAH.test(tx(s))))) { lompat.push({ t: semua.join(" ").slice(0, 120), sebab: "jumlah" }); return; }
    const sSmt = sel(r, "smt"); if (sSmt && tx(sSmt)) smt = semesterDari("semester " + tx(sSmt)) || smt;
    const sb = sel(r, "bab"), sbT = tx(sb), sama = akhir && m && m === akhir.sel; let babBaru = false;
    if (sbT && (!akhir || sb !== akhir.selBab)) { babBaru = polos(sbT) !== polos(bab); bab = gabungIsi(uraiSel(sb.t)); babKepala = false; }
    const tj = sel(r, "tujuan"), w = sel(r, "waktu"), pk = sel(r, "pekan"), tm = sel(r, "temu"), nomor = tx(sel(r, "no"));
    // lanjutan materi yang sama: sel materinya digabung ke bawah, atau barisnya terpotong halaman
    const potong = T.lunak && akhir && mt && P.no != null && !nomor && !babBaru && (/^\p{Ll}/u.test(mt) || !unik([w, pk, tm]).length);
    if (sama || potong || (!mt && akhir && !babBaru && !nomor)) {
      if (potong) { akhir.teks += (BUTIR.test(m.t) ? "\n" : " ") + m.t; akhir.tanda.add("potong"); }
      if (tj && tj !== akhir.selTj && tx(tj)) { sambungTujuan(akhir, isiTj(tj)); akhir.selTj = tj; }
      if (w && w !== akhir.selW && tx(w)) { const x = uraiWaktu(w.t, T.judul[P.waktu]); if (x) akhir.waktu.push(x); akhir.selW = w; }
      if (tm && tm !== akhir.selTm && tx(tm)) { const x = uraiNomor(tm.t); if (x) akhir.temu.push(x); akhir.selTm = tm; }
      if (pk && pk !== akhir.selPk && tx(pk)) { const x = uraiNomor(pk.t); if (x && akhir.pekan) akhir.pekan.b = Math.max(akhir.pekan.b, x.b); akhir.selPk = pk; }
      return;
    }
    if (!mt && !tx(tj)) { lompat.push({ t: semua.join(" ").slice(0, 160), sebab: "tanpa materi" }); return; }
    const o = { bab, teks: m ? m.t : "", tujuan: tx(tj) ? isiTj(tj) : [], waktu: [], temu: [], pekan: pk ? uraiNomor(pk.t) : null, smt, tanda: new Set(), sel: m, selTj: tj, selW: w, selTm: tm, selPk: pk, selBab: sb };
    if (pk && tx(pk) && !o.pekan) o.pekanTeks = tx(pk);
    if (w && tx(w)) { const lalu = out.find(x => x.selW === w); if (lalu) { (lalu.bagi = lalu.bagi || [lalu]).push(o); o.bagi = lalu.bagi; } else { const x = uraiWaktu(w.t, T.judul[P.waktu]); if (x) o.waktu.push(x); else o.waktuTeks = tx(w); } }
    if (tm && tx(tm)) { const x = uraiNomor(tm.t); if (x) o.temu.push(x); }
    if (tj && tx(tj)) { const lalu = out[out.length - 1]; if (lalu && lalu.selTj === tj) o.tanda.add("tujuanSama"); }
    if (hanyaMateri && !babKepala && kenaliJudul(mt).length) return;
    out.push(o); akhir = o;
  });
  return out;
}

// ---------- daftar tanpa tabel ----------
const LUAR = /^(identitas|kompetensi inti|kompetensi dasar|capaian|tujuan|metode|model|strategi|media|alat|sumber|penilaian|asesmen|evaluasi|langkah|kegiatan|alokasi waktu|daftar pustaka|referensi|pengesahan|mengetahui|profil|latar belakang|pendahuluan|kata pengantar|penutup|visi|misi|catatan|target)\b/i;
const DALAM = /^(daftar |rincian |uraian |ruang lingkup |cakupan |sebaran )?(materi|pokok bahasan|silabus|topik)( (pokok|pembelajaran|pelajaran|ajar|esensial|semester.*|satu semester))*\s*:?$/i;
const META = /^(satuan pendidikan|nama( sekolah| guru| pondok)?|sekolah|madrasah|pondok|mata pelajaran|mapel|kelas( ?\/ ?semester)?|semester|fase|tahun( pelajaran| ajaran)?|guru( mapel| pengampu)?|penyusun|pengampu|kurikulum|hari|tanggal|kitab( rujukan)?)\s*[:=]/i;
const LABEL = [["tujuan", /^(tujuan( pembelajaran)?|tp|indikator|target)\s*[:=]\s*(.+)$/i, 3], ["waktu", /^(alokasi( waktu)?|waktu|jp|jumlah pertemuan|pertemuan)\s*[:=]\s*(.+)$/i, 3], ["pekan", /^(pekan|minggu)(\s*ke)?\s*[:=]\s*(.+)$/i, 3]];
const PENANDA = [
  ["bab", /^((?:bab|unit|bagian|tema|modul|chapter|pelajaran|الباب|باب)\s+(?:ke-?\s*)?(?:[ivxl]+|\d{1,2}|[A-Z]))\b[\s.:)–—-]*(.*)$/i],
  ["temu", /^(?:pertemuan|pert\.?)\s*(?:ke)?[\s.-]*(\d{1,2}(?:\s*(?:-|–|s\/d|sd|dan|&|,)\s*\d{1,2})?)\s*[:.)–—-]*\s*(.*)$/i],
  ["pekan", /^(?:pekan|minggu|week)\s*(?:ke)?[\s.-]*(\d{1,2}(?:\s*(?:-|–|s\/d|sd|dan|&|,)\s*\d{1,2})?)\s*[:.)–—-]*\s*(.*)$/i],
  ["des", /^(\d{1,2}(?:\.\d{1,2})+)\.?\s+(.*)$/], ["num", /^(\d{1,3})\.\s*(?=\D)(.*)$/], ["ro", /^([IVX]{1,5})[.)]\s+(.*)$/], ["AZ", /^([A-Z])[.)]\s+(.*)$/],
  ["az", /^([a-z])\.\s+(.*)$/], ["num)", /^(\d{1,3})\)\s*(.*)$/], ["az)", /^([a-z])\)\s*(.*)$/], ["(n)", /^\((\d{1,3})\)\s*(.*)$/], ["(a)", /^\(([a-z])\)\s*(.*)$/], ["•", /^([-–—•▪●○◦*➢➤✓✔])\s+(.*)$/],
];
function bacaDaftar(blok, lompat) {
  const akar = { anak: [], d: 0 }, tumpuk = [akar], kini = () => tumpuk[tumpuk.length - 1]; let smt = "", hurufLalu = "", biasa = [], tunggu = null;
  const pasang = (jenis, isi, ex) => { let i = tumpuk.findIndex(x => x.jenis === jenis); if (jenis === "bab" || jenis === "h1") i = 1; if (i > 0) tumpuk.length = i; else if (/^h\d$/.test(jenis)) while (tumpuk.length > 1 && !(/^h\d$/.test(kini().jenis) && kini().jenis < jenis) && kini().jenis !== "bab") tumpuk.pop();
    const n = { jenis, t: isi, anak: [], tujuan: [], waktu: [], temu: [], pekan: null, smt, ...ex }; kini().anak.push(n); tumpuk.push(n); return n; };
  blok.filter(b => b.jenis === "teks").forEach(b => b.baris.forEach(({ t: t0, lv = 0, tp = "p" }) => {
    const t = bersih(t0); if (!t) return;
    if (META.test(t)) return;
    const sm = semesterDari(t); if (sm && t.length < 60) { smt = sm; tumpuk.length = 1; return; }
    for (const [f, re, g] of LABEL) { const m = t.match(re); if (m && kini() !== akar) { const n = kini(); if (f === "tujuan") n.tujuan.push(m[g]); else if (f === "waktu") { const w = uraiWaktu(m[g], m[1]); if (w) n.waktu.push(w); } else n.pekan = uraiNomor(m[g]); return; } }
    let jenis = "", isi = t, ex = {};
    for (const [k, re] of PENANDA) { const m = t.match(re); if (!m) continue;
      if (k === "bab") { isi = bersih(m[1] + " " + m[2]); if (!m[2]) ex.sambung = true; } else if (k === "temu" || k === "pekan") { isi = m[2]; const r = uraiNomor(m[1]); if (k === "temu") ex.temu = r ? [r] : []; else ex.pekan = r; if (!isi) ex.sambung = true; }
      else { isi = m[2]; if (k === "ro" && /^[IVX]$/.test(m[1]) && hurufLalu && m[1].charCodeAt(0) === hurufLalu.charCodeAt(0) + 1) { hurufLalu = m[1]; jenis = "AZ"; break; } if (k === "AZ") hurufLalu = m[1]; else if (k === "ro") hurufLalu = ""; }
      jenis = k; break; }
    if (jenis === "des") jenis = "des" + (t.match(/^[\d.]+/)[0].replace(/\.$/, "").split(".").length);
    if (!jenis && /^h\d$/.test(tp)) jenis = tp;
    if (!jenis && /^[ou]l$/.test(tp)) jenis = tp + lv;
    if (!jenis) { if (tunggu) { tunggu.t = bersih(tunggu.t + " " + t); tunggu = null; return; } if (t.length <= 160) biasa.push({ t, smt }); else lompat.push({ t: t.slice(0, 160), sebab: "paragraf" }); return; }
    if (!isi && !ex.sambung) return;
    const n = pasang(jenis, isi, ex); tunggu = ex.sambung ? n : null;
  }));
  let pucuk = akar.anak;
  const cari = l => { const o = []; l.forEach(n => (DALAM.test(n.t) && n.anak.length ? o.push(n) : o.push(...cari(n.anak)))); return o; }, dalam = cari(pucuk);
  if (dalam.length) { pucuk = dalam.flatMap(n => n.anak); }
  else pucuk.filter(n => LUAR.test(n.t)).forEach(n => lompat.push({ t: n.t + (n.anak.length ? ` (${n.anak.length} isi)` : ""), sebab: "bukan materi" })), pucuk = pucuk.filter(n => !LUAR.test(n.t));
  let polosan = false;
  const JD = b => /^(materi|silabus|program|rencana|daftar)\b/i.test(b.t) && (kelasDari(b.t) || semesterDari(b.t)) || /^(assalamu|wassalam|bismillah|mengetahui|dengan hormat|metro,)/i.test(b.t);
  if (!pucuk.length && biasa.length >= 3) { polosan = true; biasa.filter(JD).forEach(b => lompat.push({ t: b.t, sebab: "bukan daftar" })); pucuk = biasa.filter(b => !(DALAM.test(b.t) || LUAR.test(b.t) || JD(b))).map(b => ({ jenis: "p", t: b.t, anak: [], tujuan: [], waktu: [], temu: [], pekan: null, smt: b.smt })); }
  else biasa.forEach(b => lompat.push({ t: b.t, sebab: "bukan daftar" }));
  const tingkat = []; const hitung = (l, d) => l.forEach(n => { const g = (tingkat[d] = tingkat[d] || { d: d + 1, n: 0, contoh: n.t }); g.n++; hitung(n.anak, d + 1); }); hitung(pucuk, 0);
  const beranak = pucuk.filter(n => n.anak.length).length;
  return { id: "d", jenis: "daftar", nama: "", pucuk, tingkat, awal: tingkat.length > 1 && (beranak * 2 >= pucuk.length || pucuk.some(n => n.jenis === "bab")) ? 2 : 1, polosan, jumlah: pucuk.length };
}
function butirDaftar(D, tk) {
  const out = [], turun = n => n.anak.flatMap(a => [a.t, ...turun(a)]), kumpul = (n, f) => [...n[f], ...n.anak.flatMap(a => kumpul(a, f))];
  const jalan = (l, d, bab) => l.forEach(n => { if (d < tk && n.anak.length) return jalan(n.anak, d + 1, n.t);
    out.push({ bab, teks: n.t, rincian: turun(n), tujuan: kumpul(n, "tujuan"), waktu: kumpul(n, "waktu"), temu: n.temu || [], pekan: n.pekan, smt: n.smt, tanda: new Set(D.polosan ? ["polos"] : []) }); });
  jalan(D.pucuk, 1, ""); return out;
}

// ---------- pintu utama ----------
// blok → { jenis, bagian, kelas, smt } ; belum menjadi materi, hanya bagian-bagian yang bisa dipilih
export function bacaBlok(blok) { const m = {}; return { ...bacaIsi(blok, m), mapel: m.mapel || "" }; }
function bacaIsi(blok, ket) {
  const lompat = [], T = []; let kls = null, smt = "", judulAtas = ""; const cariMapel = t => { const m = String(t).match(/\b(?:mata pelajaran|mapel)\b\s*[:=]?\s*([^\n|]{3,40})/i); if (m && !ket.mapel) ket.mapel = bersih(m[1].replace(/^[:=\s]+/, "")); };
  blok = blok.map(b => { if (b.jenis !== "tabel") return b; const n = Math.max(0, ...b.baris.map(r => r.length)), pakai = new Set(); b.baris.forEach(r => r.forEach((s, k) => s && bersih(s.t) && pakai.add(k)));
    return n && pakai.size === 1 ? { jenis: "teks", baris: b.baris.flatMap(r => { const s = unik(r)[0]; return s ? s.t.split("\n").map(t => ({ t })) : []; }) } : b; });
  blok.forEach((b, i) => {
    if (b.jenis === "teks") { b.baris.forEach(x => { const t = bersih(x.t); if (!t) return; cariMapel(t); const s = semesterDari(t); if (s) smt = s; const k = kelasDari(t); if (k) kls = k; if (t.length < 80) judulAtas = t; }); return; }
    if (!b.baris.length) return;
    const nm = b.nama || "", x = bacaTabel({ ...b, smt: semesterDari(nm) || smt, kelas: kelasDari(nm) || kelasDari("kelas " + nm) || kls }, i);
    x.atas.forEach(r => { const t = unik(r).map(s => bersih(s.t.replace(/\n/g, " "))).join(" "); const s = semesterDari(t); if (s) x.smt = s; const k = kelasDari(t); if (k) x.kelas = k; });
    if (!x.kenal) { b.baris.forEach(r => { const t = unik(r).map(s => bersih(s.t.replace(/\n/g, " "))).join(" "); cariMapel(t); const s = semesterDari(t); if (s) smt = s; const k = kelasDari(t); if (k) kls = k; }); }
    x.lembar = nm; const a = T[T.length - 1], tanda = y => y.judul.map(polos).join("|");
    // sambungan tabel sebelumnya (halaman baru): judul sama, atau tanpa judul dengan jumlah kolom sama
    const samaKelas = a && JSON.stringify(a.kelas) === JSON.stringify(x.kelas);
    if (a && a.kenal && !nm && !a.lembar && samaKelas && ((x.kenal && tanda(x) === tanda(a)) || (!x.kenal && x.judul.length === a.judul.length))) { (a.lanjut = a.lanjut || []).push({ isi: x.isi, smt: x.smt || a.smt }); return; }
    x.nama = nm || (judulAtas && (semesterDari(judulAtas) || kelasDari(judulAtas)) ? judulAtas : ""); T.push(x);
  });
  const kenal = T.filter(t => t.kenal), D = kenal.length ? null : bacaDaftar(blok, lompat), calon = kenal.length ? kenal : [];
  if (!calon.length) { const kasar = T.filter(t => t.isi.length >= 2 && t.kolom.length >= 2 && t.isi.some(r => unik(r).some(s => /\p{L}{4}/u.test(s.t)))); if (D && D.jumlah >= 2 && !(kasar.length && D.polosan)) return { jenis: "daftar", bagian: [D], lompat, kelas: kls, smt }; if (kasar.length) return { jenis: "tabel", bagian: kasar, lompat: [], kelas: kls, smt }; if (D && D.jumlah && !(D.polosan && D.jumlah < 2)) return { jenis: "daftar", bagian: [D], lompat, kelas: kls, smt }; return { jenis: "kosong", bagian: [], lompat, kelas: kls, smt }; }
  return { jenis: "tabel", bagian: calon, lompat, kelas: calon[0].kelas || kls, smt: smt || calon[0].smt };
}
// bagian yang dipilih lebih dulu: yang kelasnya cocok; bila tidak ada keterangan kelas, tabel dengan judul kolom yang sama
export function pilihAwal(hasil, kelas) {
  const n = parseInt(kelas, 10), h = String(kelas).replace(/\d/g, ""), B = hasil.bagian; if (B.length < 2) return B.map(b => b.id);
  const cocok = B.filter(b => b.kelas && b.kelas.n === n && (!b.kelas.h || !h || b.kelas.h === h)); if (cocok.length) return cocok.map(b => b.id);
  const besar = [...B].sort((a, b) => b.isi.length - a.isi.length)[0], tanda = b => b.judul.map(polos).join("|"); return B.filter(b => !b.lembar && !b.kelas && tanda(b) === tanda(besar)).map(b => b.id).concat(besar.id).filter((x, i, a) => a.indexOf(x) === i);
}

// opsi: { pakai: [id], peta: { id: peta }, jpPer: 0 = belum dijawab | -1 = abaikan | n, menit: lama satu pertemuan di jadwal (ada = JP diperkirakan dulu), pekan: "berkas"|"otomatis", smt: ""|"ganjil"|"genap", pecah, pecahBaris: [kunci], tingkat, jumlahPekan }
export function susunMateriBerkas(hasil, opsi = {}) {
  const lompat = [...hasil.lompat], mentah = [];
  hasil.bagian.filter(b => !opsi.pakai || opsi.pakai.includes(b.id)).forEach(b => {
    if (b.jenis === "daftar") { mentah.push(...butirDaftar(b, opsi.tingkat || b.awal)); return; }
    const T = { ...b, peta: (opsi.peta && opsi.peta[b.id]) || b.peta }; if (T.peta.materi == null) return;
    let isi = b.isi; if (b.lanjut) { const sm = [b.smt, ...b.lanjut.map(x => x.smt)]; if (new Set(sm).size > 1) { mentah.push(...butirTabel(T, lompat)); b.lanjut.forEach(x => mentah.push(...butirTabel({ ...T, isi: x.isi, smt: x.smt }, lompat))); return; } isi = [...isi, ...b.lanjut.flatMap(x => x.isi)]; }
    const o = butirTabel({ ...T, isi }, lompat); if (b.duga) lompat.push({ t: b.judul.join(" "), sebab: "judul kolom" }); o.forEach(x => { if (b.tebak) x.tanda.add("tebak"); if (b.lunak && /[\u0600-\u06ff]/.test(x.bab + x.teks + x.tujuan.join())) x.tanda.add("arabPdf"); }); mentah.push(...o);
  });
  const smtAda = [...new Set(mentah.map(m => m.smt).filter(Boolean))], dua = smtAda.length > 1;
  mentah.forEach((m, i) => (m.kunci = i));
  let L = dua && opsi.smt && opsi.smt !== "semua" ? mentah.filter(m => !m.smt || m.smt === opsi.smt) : mentah;
  const jumlahSmt = { ganjil: mentah.filter(m => m.smt === "ganjil").length, genap: mentah.filter(m => m.smt === "genap").length };
  // pekan di berkas hanya dipakai bila urut dan masih di dalam semester
  const pk = L.filter(m => m.pekan), urut = pk.every((m, i) => !i || m.pekan.a >= pk[i - 1].pekan.a), muat = pk.every(m => m.pekan.a <= (opsi.jumlahPekan || 30));
  const pekan = { ada: pk.length, bisa: pk.length > 0 && urut && muat && (pk.length < 2 || pk[pk.length - 1].pekan.a > pk[0].pekan.a) }, pakaiPekan = pekan.bisa && opsi.pekan !== "otomatis";
  const satuan = new Set(L.flatMap(m => m.waktu.map(w => w.s))), tanyaJp = satuan.has("jp") || satuan.has("angka"), saran = opsi.menit != null && satuan.has("jp") && !satuan.has("angka") ? saranJp(L.flatMap(m => m.waktu), opsi.menit) : null, per = opsi.jpPer || (saran ? saran.n : 0);
  let nPecah = 0; const butir = [];
  L.forEach(m => {
    const u = m.rincian ? { kepala: "", isi: [m.teks] } : uraiSel(m.teks), banyak = u.isi.length > 1; if (banyak) nPecah++;
    const tanda = new Set(m.tanda), W = m.waktu; let jp = 1, asli = W.map(w => w.t).join(" + "), pasti = true;
    if (m.bagi) { const w0 = m.bagi[0].waktu[0]; if (w0) { const tot = keTemu([w0], per), k = m.bagi.length, i = m.bagi.indexOf(m); jp = tot ? Math.max(1, Math.floor(tot / k) + (i < tot % k ? 1 : 0)) : 1; asli = `${w0.t} untuk ${k} materi`; tanda.add("waktuBersama"); if (!tot) pasti = false; } }
    else if (W.length) { const n = keTemu(W, per); if (n) jp = n; else pasti = false; if (W.some(w => w.s === "pekan")) tanda.add("waktuPekan"); }
    else if (m.temu.length) { jp = m.temu.reduce((a, x) => a + x.b - x.a + 1, 0); asli = "pertemuan ke " + m.temu.map(x => (x.a === x.b ? x.a : x.a + "–" + x.b)).join(", "); }
    if (m.waktuTeks) { tanda.add("waktuAsing"); asli = m.waktuTeks; }
    if (jp > 20) { jp = 20; tanda.add("jpBesar"); }
    const dasar = { bab: m.bab.slice(0, 120), tujuan: m.tujuan.join("; ").slice(0, 1200), pekan: pakaiPekan && m.pekan ? m.pekan.a : "", asli, pasti, rincian: m.rincian || [], pekanAsli: m.pekan ? (m.pekan.a === m.pekan.b ? "" + m.pekan.a : m.pekan.a + "–" + m.pekan.b) : m.pekanTeks || "" };
    if (banyak && (opsi.pecah || (opsi.pecahBaris || []).includes(m.kunci))) { const k = u.isi.length; u.isi.forEach((t, i) => { const x = new Set(tanda); if (W.length || m.temu.length) x.add("waktuBagi"); butir.push({ ...dasar, kunci: m.kunci + "." + i, bab: dasar.bab || u.kepala, materi: u.kepala && dasar.bab ? `${u.kepala}: ${t}` : t, jp: Math.max(1, Math.floor(jp / k) + (i < jp % k ? 1 : 0)), pekan: i ? "" : dasar.pekan, tanda: x }); }); }
    else butir.push({ ...dasar, kunci: "" + m.kunci, induk: m.kunci, materi: gabungIsi(u), pecahan: banyak ? u.isi.length : 0, jp, tanda });
  });
  const lihat = new Map();
  butir.forEach((b, i) => { b.materi = b.materi.replace(/\s*[:;,]$/, ""); const k = polos(b.bab + " " + b.materi); if (!b.materi) b.tanda.add("kosong"); else { if (b.materi.length > 160) b.tanda.add("panjang"); if (UJIAN.test(b.materi)) b.tanda.add("ujian"); if (lihat.has(k)) b.tanda.add("kembar"); else lihat.set(k, i); if (b.materi.length < 3 || !/\p{L}/u.test(b.materi)) b.tanda.add("pendek"); } b.tanda = [...b.tanda]; });
  return { butir, lompat, dua, jumlahSmt, smtBerkas: dua ? "" : smtAda[0] || hasil.smt || "", pekan: { ...pekan, dipakai: pakaiPekan }, tanyaJp, jpPer: per, saran, satuan: satuan.has("jp") ? "jp" : satuan.has("angka") ? "angka" : "", contohWaktu: (L.flatMap(m => m.waktu).find(w => w.s === "jp" || w.s === "angka") || {}).t || "", nPecah };
}
// perkiraan JP tiap pertemuan: yang tertulis di berkas, lalu lama pertemuan di jadwal dibagi lama 1 JP (40 menit bila tidak ditulis). Tidak bisa diperkirakan = null, guru ditanya.
export function saranJp(waktu, menit) {
  const jp = waktu.filter(w => w.s === "jp"), tulis = [...new Set(jp.map(w => w.per).filter(Boolean))], lama = [...new Set(jp.map(w => w.menit).filter(Boolean))], satu = lama.length === 1 ? lama[0] : 40;
  if (tulis.length === 1 && tulis[0] <= 6) return { n: tulis[0], dari: "berkas" };
  return menit >= 25 ? { n: Math.max(1, Math.min(6, Math.floor(menit / satu))), dari: "jadwal", menit, satu } : null;
}
// jumlah pertemuan; 0 = belum bisa dipastikan (satuannya JP dan guru belum menjawab)
function keTemu(W, per) { let n = 0; for (const w of W) { if (w.s === "temu") n += w.n; else if (w.s === "pekan" || per === -1) n += 1; else if (!per) return 0; else n += Math.max(1, Math.ceil(w.n / per)); } return n; }

export const ARTI_TANDA = {
  kosong: "Materinya kosong di berkas. Isi atau hapus baris ini.", panjang: "Tulisannya panjang, mungkin bukan judul materi.", pendek: "Tulisannya sangat pendek, mungkin salah baca.",
  ujian: "Sepertinya jadwal ujian atau libur, bukan materi. Hapus bila tidak perlu.", kembar: "Materi yang sama sudah ada di atas.", potong: "Barisnya terpotong halaman lalu disambung. Cocokkan dengan berkasnya.",
  tebak: "Tabelnya tanpa garis, jadi kolomnya diperkirakan dari jaraknya.", polos: "Berkas tidak bernomor, jadi tiap baris dianggap satu materi.", waktuBersama: "Di berkas, waktunya ditulis sekali untuk beberapa materi, lalu dibagi rata.",
  arabPdf: "Tulisan Arab dari PDF bisa salah susunan hurufnya. Cocokkan, atau unggah berkas Word-nya.",
  waktuBagi: "Pertemuannya dibagi rata dari satu baris yang dipecah.", waktuPekan: "Waktunya ditulis dalam pekan. Isi sendiri jumlah pertemuannya.", waktuAsing: "Alokasi waktunya tidak terbaca. Isi sendiri jumlah pertemuannya.", jpBesar: "Lebih dari 20 pertemuan. Periksa lagi angkanya." };
export const tandaPenting = t => t !== "tujuanSama" && t !== "polos" && t !== "tebak";
