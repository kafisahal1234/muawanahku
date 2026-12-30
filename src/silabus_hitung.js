// Hitungan silabus (tanpa tampilan): dipakai silabus.js, evaluasi.js, s_rapat.js, dan test/silabus.mjs.
// mk_silabus/<tp>_<smt>_<mapel>_<kelas> = { mapel, kelas, tp, smt, v: 2, butir: [{ id, bab, materi, tujuan, jp, pekan, selesai? }],
//   status: "draf" | "diajukan" | "revisi" | "disetujui", oleh, ts, setuju?: { oleh, ts }, catatan?: { teks, oleh, ts } }
// - Dokumen lama (tanpa v) berstatus "draf" sudah menunggu persetujuan, jadi dibaca "diajukan".
// - butir.selesai = tanggal ditandai sudah diajarkan tanpa jurnal; butir.pekan kosong = pekan dihitung dari Kalender.
import { S, all, get, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";

// ---------- semester & kunci ----------
export const tpKode = () => String(L.setelan().tp || "").replace("/", "-");
export const smtKode = tgl => L.semesterKini(tgl || L.today()).nama.toLowerCase();
export function semesterInfo(smt) {
  const s = L.setelan(), genap = smt === "genap";
  return { smt, nama: genap ? "Genap" : "Ganjil", tp: s.tp, ...(genap ? { mulai: s.genapMulai, selesai: s.genapSelesai } : { mulai: s.ganjilMulai, selesai: s.ganjilSelesai }) };
}
// semester yang dibuka lebih dulu: begitu semester ganjil selesai (masa libur), silabus genap sudah bisa disusun
export const smtKerja = (tgl = L.today()) => (smtKode(tgl) === "ganjil" && tgl > (L.setelan().ganjilSelesai || "9999") ? "genap" : smtKode(tgl));
export const silabusId = (mapel, kelas, smt = smtKerja()) => `${tpKode()}_${smt}_${mapel}_${kelas}`;
export const silabusDari = (mapel, kelas, tgl) => get("silabus", silabusId(mapel, kelas, smtKode(tgl)));
export const statusSilabus = s => (!s || !(s.butir || []).length ? "belum" : s.status === "draf" && !s.v ? "diajukan" : s.status || "draf");

// ---------- pasangan mapel × kelas yang berjalan (jadwal + pengampu), urut kelas lalu mapel ----------
export function pasangan() {
  const m = new Map(), tambah = (mapel, kelas, guru) => { const k = mapel + "|" + kelas; if (!m.has(k) && L.mapelById(mapel)) m.set(k, { mapel, kelas, guru }); };
  L.jadwalAll().forEach(j => tambah(j.mapel, j.kelas, j.guru)); L.STAFF.forEach(s => (s.ajar || []).forEach(([mp, k]) => tambah(mp, k, s.id)));
  const ik = k => { const i = DATA.kelas.findIndex(x => x.id === k); return i < 0 ? 99 : i; }, im = x => L.MAPEL.findIndex(y => y.id === x);
  return [...m.values()].sort((a, b) => ik(a.kelas) - ik(b.kelas) || String(a.kelas).localeCompare(b.kelas) || im(a.mapel) - im(b.mapel));
}

// ---------- pekan semester menurut Kalender ----------
// [{ n, dari, sampai, temu: [tanggal pertemuan], libur: [nama] }]; libur = pekan tanpa pertemuan karena Kalender
let _pk = { kal: null, jd: null, map: new Map() };
export function pekanSilabus(mapel, kelas, smt) {
  const jd = L.jadwalAll(), kal = S.data.kalender, sm = semesterInfo(smt); if (!sm.mulai || !sm.selesai) return [];
  if (_pk.kal !== kal || _pk.jd !== jd) _pk = { kal, jd, map: new Map() };
  const kk = [mapel, kelas, sm.mulai, sm.selesai].join("|"); let out = _pk.map.get(kk); if (out) return out;
  const p = L.pondokKelas(kelas), ada = jd.some(j => j.mapel === mapel && j.kelas === kelas); out = [];
  for (let a = sm.mulai, n = 1; a <= sm.selesai; a = L.addDays(a, 7), n++) {
    const akhir = L.addDays(a, 6), b = akhir > sm.selesai ? sm.selesai : akhir, temu = [], libur = new Set(), hari = L.hariRentang(a, b);
    let aktif = null;
    hari.forEach(t => {
      if (ada) L.jadwalHari(t).forEach(j => { if (j.mapel === mapel && j.kelas === kelas) temu.push(t); }); else if (!aktif && L.hariAktif(t, "kbm", p)) aktif = t;
      const d = L.parseYmd(t).getDay(); if (d >= 1 && d <= 5) L.liburPada(t, p).forEach(l => { if (!(l.jenis === "atur" && !(l.jam || []).length)) libur.add(l.nama || "Libur"); });
    });
    if (!ada && aktif) temu.push(aktif); // belum ada jadwal: dianggap satu pertemuan sepekan
    out.push({ n, dari: a, sampai: b, temu, libur: [...libur] });
  }
  _pk.map.set(kk, out); return out;
}
export const pekanKini = (pekan, tgl = L.today()) => (!pekan.length || tgl < pekan[0].dari ? 0 : (pekan.find(p => tgl <= p.sampai) || { n: pekan.length + 1 }).n);

// Rencana tiap materi: { pekan, dari, sampai } (tanggal pertemuan pertama & terakhirnya).
// Materi tanpa pekan dibagi ke pertemuan yang tersisa menurut jumlah pertemuannya (jp); materi yang pekannya ditetapkan guru menjadi patokan.
export function susunRencana(butir, pekan) {
  const T = pekan.flatMap(p => p.temu.map(t => ({ t, n: p.n }))), M = T.length;
  if (!M) return butir.map(b => ({ pekan: Number(b.pekan) || 1, dari: "", sampai: "" }));
  const jp = b => Math.max(1, Number(b.jp) || 1), tetap = b => Number(b.pekan) || 0, idx = n => { const i = T.findIndex(x => x.n >= n); return i < 0 ? M - 1 : i; };
  const out = [], isi = (a, z) => { a = Math.max(0, Math.min(M - 1, a)); z = Math.max(a, Math.min(M - 1, z)); out.push({ pekan: T[a].n, dari: T[a].t, sampai: T[z].t }); };
  let i = 0, pos = 0;
  while (i < butir.length) {
    if (tetap(butir[i])) { pos = idx(tetap(butir[i])); isi(pos, pos + jp(butir[i]) - 1); pos += jp(butir[i]); i++; continue; }
    let j = i; while (j < butir.length && !tetap(butir[j])) j++;
    const akhir = Math.max(pos + 1, j < butir.length ? idx(tetap(butir[j])) : M), ruang = akhir - pos, tot = butir.slice(i, j).reduce((a, b) => a + jp(b), 0); let kum = 0;
    for (; i < j; i++) { const a = pos + Math.floor((kum / tot) * ruang); kum += jp(butir[i]); isi(a, pos + Math.ceil((kum / tot) * ruang) - 1); }
    pos = akhir;
  }
  return out;
}

// ---------- kemajuan ----------
const polos = t => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
let _pg = { a: null, s: null, k: null, j: null, st: "", m: new Map() };
export function progresSilabus(mapel, kelas, { smt = smtKerja(), tgl = L.today() } = {}) {
  const a = S.data.absenKelas, s = S.data.silabus, kl = S.data.kalender, j = L.jadwalAll(), k = [mapel, kelas, smt, tgl].join("|"), t = L.today();
  if (_pg.a !== a || _pg.s !== s || _pg.k !== kl || _pg.j !== j || _pg.t !== t) _pg = { a, s, k: kl, j, t, m: new Map() };
  let r = _pg.m.get(k); if (!r) { r = hitung(mapel, kelas, smt, tgl); _pg.m.set(k, r); } return r;
}
const jurnalSilabus = (mapel, kelas, dari, sampai) => all("absenKelas").filter(d => d.mapel === mapel && d.kelas === kelas && d.materi && d.tanggal >= dari && d.tanggal <= sampai);
function hitung(mapel, kelas, smt, tgl) {
  const sil = get("silabus", silabusId(mapel, kelas, smt)), butir = (sil && sil.butir) || [], sm = semesterInfo(smt), pekan = pekanSilabus(mapel, kelas, smt), n = butir.length;
  const rencana = susunRencana(butir, pekan), tuntas = new Set(), pernah = new Set(), kali = new Map(), mulaiPakai = L.setelan().mulaiPakai || "";
  const nama = new Map(butir.map(b => [polos(b.materi), b.id])), ids = new Set(butir.map(b => b.id)); let luar = 0;
  if (n) {
    butir.forEach(b => { if (b.selesai && b.selesai <= tgl) { tuntas.add(b.id); pernah.add(b.id); } });
    jurnalSilabus(mapel, kelas, sm.mulai || "", sm.selesai && sm.selesai < tgl ? sm.selesai : tgl).forEach(d => {
      const pakai = (d.silabus || []).filter(id => ids.has(id)), per = d.capaiPer || {};
      // materi yang diketik sendiri tetap dihitung bila namanya sama dengan materi di silabus
      if (!pakai.length) String(d.materi).split(/[;\n]/).forEach(x => { const id = nama.get(polos(x)); if (id && !pakai.includes(id)) pakai.push(id); });
      if (!pakai.length) luar++;
      pakai.forEach(id => { pernah.add(id); kali.set(id, (kali.get(id) || 0) + 1); const c = per[id] || d.capai; if (!c || c === "tuntas") tuntas.add(id); });
    });
  }
  // materi yang rencananya lewat sebelum aplikasi dipakai tidak disebut tertinggal
  const lewat = rencana.map(r => !!r.sampai && r.sampai < tgl && r.sampai >= mulaiPakai), telat = new Set(butir.filter((b, i) => lewat[i] && !tuntas.has(b.id)).map(b => b.id));
  const jadwal = butir.filter((b, i) => lewat[i]).length, temu = pekan.reduce((x, p) => x + p.temu.length, 0), jp = butir.reduce((x, b) => x + (Number(b.jp) || 1), 0);
  return { ada: !!sil, sil, status: statusSilabus(sil), smt, total: n, selesai: tuntas.size, sebagian: [...pernah].filter(id => !tuntas.has(id)).length, pct: n ? Math.round((tuntas.size / n) * 100) : null,
    rencana: jadwal, rencanaPct: n ? Math.round((jadwal / n) * 100) : null, tertinggal: telat.size, telat, tuntas, pernah, kali, luar, jadwal: rencana, pekan, kini: pekanKini(pekan, tgl), temu, jp };
}
// satu kalimat keadaan + nadanya
export function kataProgres(p) {
  if (p.status === "belum") return ["Belum disusun", "redup"];
  if (p.status === "draf") return [`${p.total} materi, belum diajukan`, "redup"];
  if (p.status === "diajukan") return ["Menunggu pemeriksaan", "emas"];
  if (p.status === "revisi") return ["Perlu diperbaiki", "merah"];
  if (p.pct >= 100) return ["Semua materi tuntas", "hijau"];
  if (p.tertinggal) return [`Tertinggal ${p.tertinggal} materi`, "merah"];
  return [p.kini ? "Sesuai rencana" : "Siap dimulai", "hijau"];
}
// ringkasan banyak kelas pada satu tanggal (Rapat Evaluasi, laporan KBM)
export function ringkasSilabus(pairs, tgl = L.today()) {
  const smt = smtKode(tgl), rows = pairs.map(([mapel, kelas]) => ({ mapel, kelas, p: progresSilabus(mapel, kelas, { smt, tgl }) })), n = s => rows.filter(r => r.p.status === s).length;
  const jalan = rows.filter(r => r.p.status === "disetujui"), rencana = jalan.reduce((a, r) => a + r.p.rencana, 0), telat = jalan.reduce((a, r) => a + r.p.tertinggal, 0); // hanya silabus yang disetujui yang dinilai tertinggal
  return { rows, total: rows.length, setuju: n("disetujui"), tunggu: n("diajukan"), belum: n("belum"), pct: rencana ? Math.round(((rencana - telat) / rencana) * 100) : null, rencana, telat };
}

// ---------- tempel & salin ----------
// satu baris = satu materi; boleh "Bab | Materi | Tujuan | Pertemuan | Pekan" (pemisah | atau Tab dari Excel)
export function uraiTempel(teks) {
  const out = [];
  String(teks || "").split(/\r?\n/).forEach(baris => {
    const b = baris.replace(/^ +| +$/g, "").replace(/^\s*(\d{1,3}[.)]\s+|[-•*]\s+)/, ""); if (!b.trim()) return;
    const p = (b.includes("|") ? b.split("|") : b.split("\t")).map(x => x.trim());
    if (/^bab\b/i.test(p[0]) && /^materi/i.test(p[1] || "")) return; // baris judul tabel
    const [bab, materi, tujuan, jp, pekan] = p.length === 1 ? ["", p[0]] : p;
    if (!materi) return;
    out.push({ id: uid("b"), bab: bab || "", materi, tujuan: tujuan || "", jp: Math.max(1, Math.min(20, parseInt(jp, 10) || 1)), pekan: parseInt(pekan, 10) || "" });
  });
  return out;
}
// ganti semua: materi yang namanya tetap mempertahankan id-nya, jadi kemajuannya tidak hilang
export function gantiButir(lama, baru) {
  const sisa = [...lama];
  return baru.map(b => { const i = sisa.findIndex(x => polos(x.materi) === polos(b.materi)); if (i < 0) return b; const [x] = sisa.splice(i, 1); return { ...b, id: x.id, ...(x.selesai ? { selesai: x.selesai } : {}) }; });
}
// unggah berkas: materi yang sudah ada di silabus tidak ditambahkan dua kali
export const materiBaru = (lama, baru) => { const ada = new Set(lama.map(b => polos(b.bab) + "|" + polos(b.materi))); return baru.filter(b => !ada.has(polos(b.bab) + "|" + polos(b.materi))); };
// materi yang sudah tercatat di jurnal tetapi tidak ada di daftar pengganti (kemajuannya tidak terhitung lagi)
export const kemajuanHilang = (lama, baru, pernah) => { const n = baru.map(b => polos(b.materi)); return lama.filter(b => { const i = n.indexOf(polos(b.materi)); if (i >= 0) { n.splice(i, 1); return false; } return pernah.has(b.id); }); };
export const samaMateri = (a, b) => !!polos(a) && polos(a) === polos(b);
// salinan untuk kelas lain: id baru, tanpa tanda selesai; pekan hanya ikut bila semesternya sama
export const salinButir = (butir, samaSmt) => butir.map(b => ({ id: uid("b"), bab: b.bab || "", materi: b.materi, tujuan: b.tujuan || "", jp: b.jp || 1, pekan: samaSmt ? b.pekan || "" : "" }));
// silabus mapel yang sama di kelas atau semester lain, yang ada isinya
export const sumberSalin = (mapel, kelas, smt) => all("silabus").filter(s => s && s.mapel === mapel && (s.butir || []).length && !(s.kelas === kelas && s.smt === smt && s.tp === tpKode()))
  .sort((a, b) => (b.smt === smt) - (a.smt === smt) || String(b.tp).localeCompare(a.tp) || String(a.kelas).localeCompare(b.kelas));
// status sesudah isi silabus diubah: yang sudah disetujui diperiksa lagi bila yang mengubah bukan penyetuju
export const statusUbah = (sil, penyetuju) => { const s = sil ? (statusSilabus(sil) === "belum" ? "draf" : statusSilabus(sil)) : "draf"; return s === "disetujui" && !penyetuju ? "diajukan" : s; };
