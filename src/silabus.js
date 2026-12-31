// Silabus per mapel × kelas × semester, progres silabus dari jurnal, dan Papan Kelengkapan (Wadir Kurikulum / Mudir).
// Alur: guru menyusun (draf) → Ajukan → Wadir Kurikulum/Mudir menyetujui atau minta revisi (dengan catatan) → jurnal menandai kemajuannya.
// Bentuk data dan semua hitungan (semester, pekan menurut Kalender, rencana, kemajuan, salin) ada di silabus_hitung.js.
// Jurnal (absenKelas) menyimpan butir yang diajarkan: silabus: [butirId], capaiPer: { butirId: "tuntas"|"sebagian"|"ulang" }, capai (ringkasan), metode, catatanKelas, materiLain.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Stat, Pill, Btn, Empty, Field, Seg, Sheet, Bar } from "./ui.js";
import { S, all, get, put, toast, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { bukaWaWali } from "./s_wa.js";
import { tpKode, smtKode, smtKerja, semesterInfo, silabusId, silabusDari, statusSilabus, pasangan, pekanSilabus, progresSilabus, kataProgres, ringkasSilabus, uraiTempel, gantiButir, salinButir, sumberSalin, statusUbah } from "./silabus_hitung.js";
import { SakelarTema } from "./tema_pekan.js";
import { TERIMA_SILABUS, titip, ambilBuka } from "./silabus_berkas.js";
export { silabusId, silabusDari, progresSilabus, pasangan };

// ---------- hak ----------
export const CAPAI = [["tuntas", "Tuntas"], ["sebagian", "Sebagian"], ["ulang", "Diulang"]];
// arti pilihannya, tampil di jurnal di bawah pilihan yang aktif; hanya "tuntas" yang menambah kemajuan
const ARTI_CAPAI = { tuntas: "Materi sudah selesai diajarkan.", sebagian: "Belum selesai, dilanjutkan pertemuan berikutnya.", ulang: "Santri belum paham, materi akan diajarkan lagi." };
export const labelCapai = c => (CAPAI.find(x => x[0] === c) || [, ""])[1];
// pondok yang boleh dipantau/disetujui: Wadir Kurikulum semua pondok; Mudir menurut pondoknya (Mudir Pondok 21 → 9A, 9B)
export const lingkupPondok = st => { const r = (st && st.roles) || []; if (r.includes("wadir_kurikulum")) return ["29", "21"]; return L.mudirPondok(st) || []; };
export const bolehSetujui = (st, kelas) => lingkupPondok(st).includes(L.pondokKelas(kelas));
export const mengampu = (st, mapel, kelas) => !!st && (st.ajar || []).some(([m, k]) => m === mapel && k === kelas);
export const bolehUbahSilabus = (st, mapel, kelas) => mengampu(st, mapel, kelas) || bolehSetujui(st, kelas);
export const guruPasangan = p => L.pengampu(p.mapel, p.kelas) || (p.guru && L.staffById(p.guru)) || null;
const namaMapel = id => (L.mapelById(id) || { nama: id }).nama;
// angka kecil di menu: silabus yang menunggu diperiksa (penyetuju) atau perlu diperbaiki (guru)
export const jumlahPeriksa = st => { const smt = smtKerja(); return pasangan().filter(p => bolehSetujui(st, p.kelas) && statusSilabus(get("silabus", silabusId(p.mapel, p.kelas, smt))) === "diajukan").length; };
export const jumlahRevisi = (st, mapel) => { const smt = smtKerja(); return ((st && st.ajar) || []).filter(([m, k]) => (!mapel || m === mapel) && statusSilabus(get("silabus", silabusId(m, k, smt))) === "revisi").length; };

const tglRentang = (a, b) => (a.slice(0, 7) === b.slice(0, 7) ? `${Number(a.slice(8))}–${L.fmtShort(b)}` : `${L.fmtShort(a)} – ${L.fmtShort(b)}`);
const PilihSemester = ({ value, onChange }) => html`<${Seg} small items=${["ganjil", "genap"].map(k => [k, `Semester ${semesterInfo(k).nama}`])} value=${value} onChange=${onChange} />`;

// ---------- Pita semester: satu kotak = satu pekan ----------
function keadaanPekan(p) {
  const isi = new Map(); p.jadwal.forEach((j, i) => { p.pekan.forEach(w => { if (j.sampai && j.dari <= w.sampai && j.sampai >= w.dari) isi.set(w.n, [...(isi.get(w.n) || []), p.sil.butir[i].id]); }); });
  return p.pekan.map(w => { const ids = isi.get(w.n) || []; return !w.temu.length ? "libur" : ids.some(id => p.telat.has(id)) ? "telat" : ids.length && ids.every(id => p.tuntas.has(id)) ? "tuntas" : ids.length ? "isi" : "kosong"; });
}
function PitaSemester({ p }) {
  const st = keadaanPekan(p), sm = semesterInfo(p.smt), w = p.pekan[p.kini - 1], [kata] = kataProgres(p); let bln = "";
  return html`<section class="slb-pita" aria-label="Kemajuan semester">
    <p class="slb-pita-w">${!p.kini ? `Mulai ${L.fmtTgl(sm.mulai)}` : w ? `Pekan ${p.kini} dari ${p.pekan.length}, ${tglRentang(w.dari, w.sampai)}` : `Semester ${sm.nama} sudah selesai`}</p>
    <h2>${p.status === "disetujui" ? kata : `${p.total} materi untuk ${p.temu} pertemuan`}</h2>
    <div class="slb-bar" aria-hidden="true">${p.pekan.map((x, i) => { const b = L.fmtShort(x.dari).split(" ")[1], baru = b !== bln; bln = b; return html`<i class=${st[i] + (x.n === p.kini ? " kini" : "")}>${baru ? html`<small>${b}</small>` : null}</i>`; })}</div>
    <ul class="slb-ket"><li class="tuntas">Tuntas ${p.selesai} dari ${p.total}</li>${p.tertinggal ? html`<li class="telat">Tertinggal ${p.tertinggal}</li>` : null}${st.includes("libur") ? html`<li class="libur">Pekan libur</li>` : null}</ul>
  </section>`;
}

// baris ringkas satu kelas: dipakai di Mapel, Jurnal, dan daftar silabus
export function ProgresMini({ mapel, kelas, judul, sub, smt, onClick }) {
  const p = progresSilabus(mapel, kelas, smt ? { smt } : {}), [kata, nada] = kataProgres(p);
  const isi = html`<span class="slb-mini-t"><b>${judul || "Kelas " + kelas}</b>${sub ? html`<small>${sub}</small>` : null}</span><small class="slb-mini-k"><span class=${"slb-kata " + nada}>${kata}</span>${p.status === "disetujui" ? html`<span>${p.selesai} dari ${p.total} tuntas</span>` : p.total && p.status !== "draf" ? html`<span>${p.total} materi</span>` : null}</small>
    ${p.status === "disetujui" ? html`<span class="slb-mini-b"><${Bar} v=${p.pct} tone=${nada === "merah" ? "red" : "green"} /></span>` : null}`;
  return onClick ? html`<button type="button" class="slb-mini" onClick=${onClick}>${isi}<${Icon} n="right" s=${18} /></button>` : html`<div class="slb-mini">${isi}</div>`;
}

// ---------- Daftar silabus ----------
const SEL = { belum: ["Belum", ""], draf: ["Draf", ""], diajukan: ["Periksa", "emas"], revisi: ["Revisi", "merah"] };
function PetaKelas({ info, smt }) {
  const kelas = [...new Set(info.map(x => x.kelas))], mapel = L.MAPEL.filter(m => info.some(x => x.mapel === m.id));
  return html`<div class="slb-peta" style=${`--n:${kelas.length}`} role="table" aria-label="Silabus semua kelas">
    <div class="slb-pr kepala" role="row"><span role="columnheader">Mapel</span>${kelas.map(k => html`<b role="columnheader">${k}</b>`)}</div>
    ${mapel.map(m => html`<div class="slb-pr" role="row"><span role="rowheader">${m.nama}</span>${kelas.map(k => { const x = info.find(i => i.mapel === m.id && i.kelas === k); if (!x) return html`<i role="cell"></i>`;
      const p = x.p, s = SEL[p.status], [t, nada] = s || [p.pct + "%", p.tertinggal ? "merah" : "hijau"], ket = p.status === "disetujui" ? `${p.selesai}/${p.total}` : p.total ? `${p.total} materi` : "";
      return html`<button type="button" role="cell" class=${"slb-sel " + (p.status === "belum" ? "belum" : nada)} aria-label=${`${m.nama} kelas ${k}: ${kataProgres(p)[0]}`} onClick=${() => nav.go("silabusEdit", { mapel: m.id, kelas: k, smt })}><b>${t}</b>${ket ? html`<small>${ket}</small>` : null}</button>`; })}</div>`)}</div>`;
}
export function SilabusDaftar({ mapel }) {
  useApp();
  const st = me(), lp = lingkupPondok(st), [smt, setSmt] = useState(smtKerja());
  const semua = pasangan().filter(p => !mapel || p.mapel === mapel).map(p => ({ ...p, p: progresSilabus(p.mapel, p.kelas, { smt }) }));
  const saya = semua.filter(x => mengampu(st, x.mapel, x.kelas)), pantau = mapel ? [] : semua.filter(x => lp.includes(L.pondokKelas(x.kelas)));
  const periksa = pantau.filter(x => x.p.status === "diajukan"), setuju = pantau.filter(x => x.p.status === "disetujui").length, buka = x => nav.go("silabusEdit", { mapel: x.mapel, kelas: x.kelas, smt });
  return html`<${SubHeader} title="Silabus" sub=${`${mapel ? namaMapel(mapel) + ", tahun " : "Tahun "}ajaran ${L.setelan().tp}`}><${PilihSemester} value=${smt} onChange=${setSmt} /></${SubHeader}>
    <div class=${"wrap slb-daftar" + (pantau.length && (saya.length || periksa.length) ? " dua" : "")}>
      ${periksa.length || saya.length ? html`<div class="slb-kol">
        ${periksa.length ? html`<${Card} title="Perlu Anda periksa" right=${html`<${Pill} t=${periksa.length} tone="gold" />`}><div class="slb-list">${periksa.map(x => { const g = guruPasangan(x);
          return html`<${ProgresMini} smt=${smt} mapel=${x.mapel} kelas=${x.kelas} judul=${`${namaMapel(x.mapel)} kelas ${x.kelas}`} sub=${g ? g.pendek : ""} onClick=${() => buka(x)} />`; })}</div></${Card}>` : null}
        ${saya.length ? html`<${Card} title="Kelas yang Anda ajar"><div class="slb-list">${saya.map(x => html`<${ProgresMini} smt=${smt} mapel=${x.mapel} kelas=${x.kelas} judul=${`${mapel ? "Kelas" : namaMapel(x.mapel) + " kelas"} ${x.kelas}`} onClick=${() => buka(x)} />`)}</div></${Card}>` : null}</div>` : null}
      ${pantau.length ? html`<${Card} title="Semua kelas" right=${html`<small>${setuju} dari ${pantau.length} disetujui</small>`}><${PetaKelas} info=${pantau} smt=${smt} /><p class="slb-kaki">Persen = materi yang sudah tuntas. Merah = tertinggal dari rencana. Ketuk kotak untuk membuka silabusnya.</p></${Card}>` : null}
      ${!mapel && ((st && st.roles) || []).includes("wadir_kurikulum") ? html`<div class="slb-ortu"><${SakelarTema} /></div>` : null}
      ${!saya.length && !pantau.length ? html`<${Card}><${Empty} t="Belum ada mapel yang Anda ampu atau pantau." icon="file" /></${Card}>` : null}
    </div>`;
}

// ---------- Susun / lihat silabus satu mapel × kelas ----------
const LANGKAH = ["Disusun guru", "Diperiksa", "Disetujui"];
function Alur({ status }) {
  const ke = { belum: 0, draf: 0, revisi: 0, diajukan: 1, disetujui: 3 }[status];
  return html`<ol class="slb-alur">${LANGKAH.map((t, i) => html`<li class=${i < ke ? "ok" : i === ke ? "kini" : ""} aria-current=${i === ke ? "step" : null}><i>${i < ke ? html`<${Icon} n="check" s=${14} w=${3} />` : i + 1}</i><span>${t}</span></li>`)}</ol>`;
}
const MulaiDari = ({ ic, t, d, onClick }) => html`<button type="button" class="slb-mulai" onClick=${onClick}><span><${Icon} n=${ic} s=${20} /></span><span><b>${t}</b><small>${d}</small></span><${Icon} n="right" s=${18} /></button>`;

// berkas langsung dipilih di sini, dibaca di layar silabusUnggah (silabus_unggah.js)
const UnggahDari = ({ onPilih }) => html`<label class="slb-mulai utama"><input class="sr-only" type="file" accept=${TERIMA_SILABUS} onChange=${e => { const f = e.target.files[0]; e.target.value = ""; if (f) onPilih(f); }} /><span><${Icon} n="upload" s=${20} /></span><span><b>Unggah berkas silabus</b><small>Word, Excel, atau PDF. Isinya dibaca, lalu Anda periksa dulu.</small></span><${Icon} n="right" s=${18} /></label>`;

const Panduan = ({ setuju }) => html`<ol class="slb-pandu" aria-label="Cara menyusun silabus">
  <li><b>Masukkan materinya</b><span>Unggah berkas silabus yang sudah ada, atau ketik judul materinya. Bab dan tujuan boleh kosong.</span></li>
  <li><b>Periksa daftarnya</b><span>Ketuk materi yang keliru atau butuh lebih dari 1 pertemuan, lalu ubah.</span></li>
  <li><b>${setuju ? "Setujui silabusnya" : "Ajukan ke Wadir Kurikulum"}</b><span>Setelah disetujui, tinggal pilih materinya saat mengisi jurnal.</span></li></ol>`;

// garis waktu: pekan (tanggal asli) → materi yang mulai pada pekan itu; pekan libur ditulis namanya
function susunPekan(p) {
  const mulai = new Map(); p.sil.butir.forEach((b, i) => { const n = p.jadwal[i].pekan; mulai.set(n, [...(mulai.get(n) || []), { b, i, j: p.jadwal[i] }]); });
  const out = []; p.pekan.forEach(w => { const isi = mulai.get(w.n);
    if (isi) out.push({ w, isi }); else if (w.n === p.kini && w.temu.length) out.push({ w, lanjut: p.sil.butir.filter((b, i) => p.jadwal[i].dari <= w.sampai && p.jadwal[i].sampai >= w.dari).map(b => b.materi) }); else if (!w.temu.length) { const a = out[out.length - 1], nm = w.libur.join(", ") || "Tidak ada pertemuan"; if (a && a.libur && a.akhir.n === w.n - 1) { a.akhir = w; w.libur.forEach(x => a.nama.add(x)); } else out.push({ w, akhir: w, libur: true, nama: new Set(w.libur.length ? w.libur : [nm]) }); } });
  return out;
}
function GarisWaktu({ p, boleh, onPilih }) {
  const [semua, setSemua] = useState(false), baris = susunPekan(p), beres = x => x.w.n < p.kini && (!x.isi || x.isi.every(o => p.tuntas.has(o.b.id)));
  let n = 0; while (n < baris.length && beres(baris[n])) n++; const lipat = !semua && n > 2 ? n : 0;
  return html`${lipat ? html`<button type="button" class="slb-lipat" onClick=${() => setSemua(true)}><${Icon} n="check" s=${16} /> Tampilkan ${baris.slice(0, lipat).filter(x => x.isi).length} pekan yang sudah tuntas</button>` : null}
    <ol class="slb-waktu">${baris.slice(lipat).map(x => x.libur
      ? html`<li class="libur" key=${"l" + x.w.n}><div class="slb-pk"><b>Libur</b><small>${tglRentang(x.w.dari, x.akhir.sampai)}</small></div><p>${[...x.nama].join(", ")}</p></li>`
      : html`<li key=${x.w.n} class=${x.w.n === p.kini ? "kini" : ""}><div class="slb-pk"><b>Pekan ${x.w.n}</b><small>${tglRentang(x.w.dari, x.w.sampai)}</small>${x.w.n === p.kini ? html`<em>Pekan ini</em>` : null}</div>
        ${!x.isi ? html`<p>${x.lanjut.length ? "Melanjutkan " + x.lanjut.join(", ") : "Tidak ada materi baru. Bisa dipakai mengulang."}</p>` : html`<div class="slb-isi">${x.isi.map(({ b, i, j }) => { const ok = p.tuntas.has(b.id), telat = p.telat.has(b.id), skt = !ok && p.pernah.has(b.id), T = boleh ? "button" : "div";
          return html`<${T} class=${"slb-m " + (ok ? "ok" : telat ? "telat" : skt ? "sebagian" : "")} onClick=${boleh ? () => onPilih(b, i) : null}>
            <i>${ok ? html`<${Icon} n="check" s=${15} w=${3} />` : i + 1}</i><span>${b.bab ? html`<small>${b.bab}</small>` : null}<b>${b.materi}</b>${b.tujuan ? html`<em>${b.tujuan}</em>` : null}
              <small class="slb-jp">${b.jp || 1} pertemuan${ok ? "" : telat ? ", tertinggal dari rencana" : skt ? ", baru sebagian" : ""}</small></span>${boleh ? html`<${Icon} n="edit" s=${17} />` : null}</${T}>`; })}</div>`}</li>`)}</ol>`;
}

// menulis silabus: isi dibaca ulang tepat sebelum simpan supaya perubahan orang lain tidak tertimpa. Dipakai juga layar unggah.
export async function tulisSilabus({ mapel, kelas, smt, st }, fn, pesan, statusBaru, tambahan) {
  const id = silabusId(mapel, kelas, smt), setuju = bolehSetujui(st, kelas), cur = get("silabus", id), butir = fn ? fn((cur && cur.butir) || []) : (cur && cur.butir) || [], sb = statusBaru || (tambahan && tambahan.tetap ? statusSilabus(cur) : statusUbah(cur, setuju));
  const doc = { mapel, kelas, tp: tpKode(), smt, v: 2, butir, status: butir.length ? sb : "draf", oleh: st.id, ts: Date.now(), dibuat: (cur && (cur.dibuat || cur.oleh)) || st.id };
  if (doc.status === "disetujui") doc.setuju = statusBaru ? { oleh: st.id, ts: Date.now() } : (cur && cur.setuju) || { oleh: st.id, ts: Date.now() };
  if (doc.status === "revisi" || doc.status === "diajukan") { const c = (tambahan && tambahan.catatan) || (cur && cur.catatan); if (c) doc.catatan = c; }
  const ok = await put("silabus", id, doc);
  if (ok) toast(cur && statusSilabus(cur) === "disetujui" && doc.status === "diajukan" ? "Tersimpan dan diajukan lagi untuk disetujui" : pesan);
  return ok;
}

export function SilabusEdit({ mapel, kelas, smt: s0 }) {
  useApp();
  const st = me(), [smt, setSmt] = useState(s0 || smtKerja()), id = silabusId(mapel, kelas, smt), p = progresSilabus(mapel, kelas, { smt }), ex = p.sil, bt = (ex && ex.butir) || [], status = p.status;
  const g = guruPasangan({ mapel, kelas }), setuju = bolehSetujui(st, kelas), boleh = bolehUbahSilabus(st, mapel, kelas), sendiri = mengampu(st, mapel, kelas);
  const [ed, setEd] = useState(null), [tempel, setTempel] = useState(null), [salin, setSalin] = useState(false), [tambah, setTambah] = useState(false), [rev, setRev] = useState(null), [sibuk, setSibuk] = useState(false), [baruMasuk, setBaruMasuk] = useState(false);
  // setiap perubahan langsung tersimpan
  const simpan = async (fn, pesan, statusBaru, tambahan) => { if (sibuk) return false; setSibuk(true); const ok = await tulisSilabus({ mapel, kelas, smt, st }, fn, pesan, statusBaru, tambahan); setSibuk(false); return ok; };
  const butirBaru = () => ({ id: uid("b"), bab: bt.length ? bt[bt.length - 1].bab || "" : "", materi: "", tujuan: "", jp: 1, pekan: "", baru: true });
  const simpanButir = async lagi => { const { baru, hps, ...x } = ed, y = { ...x, materi: ed.materi.trim(), bab: (ed.bab || "").trim(), tujuan: (ed.tujuan || "").trim(), jp: Math.max(1, Math.min(20, parseInt(ed.jp, 10) || 1)), pekan: Number(ed.pekan) || "" };
    if (!y.materi) return; if (!y.selesai) delete y.selesai;
    const lama = bt.find(b => b.id === y.id), hanyaTanda = !baru && lama && JSON.stringify({ ...lama, selesai: 0 }) === JSON.stringify({ ...lama, ...y, selesai: 0 });
    if (await simpan(l => (baru ? [...l, y] : l.map(b => (b.id === y.id ? y : b))), baru ? "Materi ditambahkan" : "Materi disimpan", null, { tetap: hanyaTanda })) setEd(lagi ? { ...butirBaru(), bab: y.bab } : null); };
  // kembali dari layar unggah lewat "Ketik" atau "Tempel"
  useEffect(() => { const b = boleh && ambilBuka(); if (b === "ketik") setEd(butirBaru()); else if (b === "tempel") setTempel({ teks: "", mode: "tambah" }); else if (b === "masuk") setBaruMasuk(true); }, []);
  const geser = d => simpan(l => { const i = l.findIndex(b => b.id === ed.id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; }, d < 0 ? "Materi dinaikkan" : "Materi diturunkan");
  const hasil = tempel ? uraiTempel(tempel.teks) : [], sumber = salin ? sumberSalin(mapel, kelas, smt) : [];
  const pakaiTempel = async () => { if (hasil.length && await simpan(l => (tempel.mode === "ganti" ? gantiButir(l, hasil) : [...l, ...hasil]), `${hasil.length} materi dimasukkan`)) setTempel(null); };
  const pakaiSalin = async s => { if (await simpan(l => [...l, ...salinButir(s.butir, s.smt === smt)], `${s.butir.length} materi disalin dari kelas ${s.kelas}`)) setSalin(false); };
  const minta = async () => { if (await simpan(null, "Catatan revisi terkirim ke guru", "revisi", { catatan: { teks: rev.trim().slice(0, 500), oleh: st.id, ts: Date.now() } })) setRev(null); };
  const cat = ex && ex.catatan, pencatat = cat && L.staffById(cat.oleh), acc = ex && ex.setuju && L.staffById(ex.setuju.oleh), wadir = L.staffAktif().find(x => (x.roles || []).includes("wadir_kurikulum") && x.id !== st.id);
  const nm = `${namaMapel(mapel)} kelas ${kelas}`, kiriman = isi => `Assalamu'alaikum warahmatullahi wabarakatuh.\n${isi}\nJazakallahu khairan.`;
  const wa = status === "revisi" && setuju && !sendiri && g && L.waNomor(g.hp) ? () => bukaWaWali(g.hp, kiriman(`Afwan ${g.pendek}, silabus *${nm}* semester ${semesterInfo(smt).nama} perlu sedikit perbaikan:\n\n${cat ? cat.teks : ""}\n\nSilakan dibuka di aplikasi MuawanahQu, menu Silabus.`))
    : status === "diajukan" && sendiri && !setuju && wadir && L.waNomor(wadir.hp) ? () => bukaWaWali(wadir.hp, kiriman(`Afwan ${wadir.pendek}, silabus *${nm}* semester ${semesterInfo(smt).nama} sudah saya ajukan di aplikasi MuawanahQu. Mohon diperiksa.`)) : null;
  const ket = { belum: boleh ? "" : "Guru pengampu belum menyusun silabus semester ini.",
    draf: boleh ? `Tersimpan otomatis. Ketuk materi untuk mengubah pekan atau jumlah pertemuannya. Bila sudah lengkap, ${setuju ? "setujui silabusnya" : "ajukan"} lewat tombol di bawah.` : "Guru masih menyusun silabus ini.",
    revisi: sendiri ? "Perbaiki sesuai catatan di bawah, lalu ajukan lagi." : "Menunggu perbaikan dari guru.",
    diajukan: setuju ? `Periksa urutan materi dan jumlah pertemuannya, lalu setujui atau minta revisi.` : "Sudah diajukan. Menunggu diperiksa Wadir Kurikulum.",
    disetujui: `${acc ? `Disetujui ${acc.pendek}, ${L.fmtTgl(L.ymd(new Date(ex.setuju.ts)), false)}. ` : ""}Pilih materinya saat mengisi jurnal, kemajuannya terhitung sendiri.` }[status];
  const ajukan = () => simpan(null, "Silabus diajukan", "diajukan"), setujui = () => simpan(null, "Silabus disetujui", "disetujui");
  const aksi = !bt.length ? null
    : setuju && (status === "diajukan" || ((status === "draf" || status === "revisi") && sendiri)) ? html`${sendiri ? null : html`<${Btn} kind="outline" icon="edit" disabled=${sibuk} onClick=${() => setRev("")}>Minta revisi</${Btn}>`}<${Btn} icon="check" disabled=${sibuk} onClick=${setujui}>Setujui silabus</${Btn}>`
    : sendiri && (status === "draf" || status === "revisi") ? html`<${Btn} icon="send" disabled=${sibuk} onClick=${ajukan}>${status === "revisi" ? "Ajukan lagi" : "Ajukan untuk disetujui"}</${Btn}>` : null;
  // sesudah materi dari berkas masuk: satu kalimat langkah berikutnya
  const lanjut = baruMasuk && aksi && (status === "draf" || status === "revisi") ? `Materinya sudah masuk. Langkah berikutnya: ${setuju ? "setujui silabusnya" : "ajukan ke Wadir Kurikulum"} lewat tombol di bawah.` : "";
  const cara = tutup => html`<${UnggahDari} onPilih=${f => { titip(f); tutup(); nav.go("silabusUnggah", { mapel, kelas, smt }); }} />
    <${MulaiDari} ic="edit" t="Ketik satu per satu" d="Tulis materi, jumlah pertemuan, dan tujuannya" onClick=${() => { tutup(); setEd(butirBaru()); }} />
    <${MulaiDari} ic="clipboard" t="Tempel dari Excel atau Word" d="Satu baris menjadi satu materi" onClick=${() => { tutup(); setTempel({ teks: "", mode: "tambah" }); }} />
    <${MulaiDari} ic="layers" t="Salin dari kelas lain" d=${`Silabus ${namaMapel(mapel)} yang sudah ada`} onClick=${() => { tutup(); setSalin(true); }} />`;
  // panduan untuk guru yang belum pernah menyusun silabus; hilang sendiri setelah silabus pertamanya ada
  const pertama = sendiri && !all("silabus").some(d => (d.butir || []).length && (d.dibuat || d.oleh) === st.id);
  const tetapkan = bt.some(b => b.pekan);
  return html`<${SubHeader} title=${nm} sub=${g ? g.pendek : "Belum ada pengampu"}><${PilihSemester} value=${smt} onChange=${setSmt} /></${SubHeader}>
    <div class=${"wrap slb" + (bt.length ? "" : " kosong")}>
      <div class="slb-kiri">
        ${bt.length ? html`<${PitaSemester} p=${p} />` : null}
        ${pertama && !bt.length ? null : html`<section class="slb-status"><${Alur} status=${status} />${lanjut ? html`<p class="slb-lanjut" role="status"><${Icon} n="check" s=${18} w=${2.6} /><span>${lanjut}</span></p>` : ket ? html`<p>${ket}</p>` : null}
          ${cat && (status === "revisi" || status === "diajukan") ? html`<blockquote class="slb-cat"><b>Catatan ${pencatat ? pencatat.pendek : "revisi"}</b><p>${cat.teks}</p></blockquote>` : null}
          ${wa ? html`<${Btn} kind="ghost" icon="chat" onClick=${wa}>Kabari lewat WhatsApp</${Btn}>` : null}
          ${setuju && !sendiri && status === "disetujui" ? html`<button type="button" class="link" onClick=${() => setRev("")}>Minta revisi</button>` : null}</section>`}
      </div>
      <div class="slb-kanan">
        ${!bt.length ? (boleh ? html`<section class="slb-awal"><h2>Mulai menyusun materi</h2><p>Ada ${p.temu} pertemuan di semester ${semesterInfo(smt).nama}, libur Kalender sudah dikurangi. Materi dibagi ke pekannya otomatis.</p>${pertama ? html`<${Panduan} setuju=${setuju} />` : null}${pertama ? html`<h3>Pilih cara memasukkan materi</h3>` : null}${cara(() => {})}</section>` : html`<${Card}><${Empty} t="Belum ada materi." icon="file" /></${Card}>`)
        : html`<div class="slb-judul"><div><h2>Rencana materi</h2><small>${bt.length} materi, butuh ${p.jp} dari ${p.temu} pertemuan</small></div>${boleh ? html`<button type="button" onClick=${() => setTambah(true)}><${Icon} n="plus" s=${18} w=${2.4} /> Tambah</button>` : null}</div>
          ${p.jp > p.temu ? html`<p class="slb-awas"><${Icon} n="alert" s=${17} /><span>Materi membutuhkan ${p.jp} pertemuan, padahal hanya ada ${p.temu}. Gabungkan atau kurangi sebagian.</span></p>` : null}
          ${p.luar >= 2 ? html`<p class="slb-awas"><${Icon} n="info" s=${17} /><span>${p.luar} jurnal berisi materi yang tidak ada di silabus, jadi tidak ikut dihitung di sini. Tidak apa-apa bila memang variasi atau tambahan.</span></p>` : null}
          <${GarisWaktu} key=${id} p=${p} boleh=${boleh} onPilih=${b => setEd({ ...b })} />
          ${boleh && tetapkan ? html`<button type="button" class="link slb-ulang" onClick=${() => simpan(l => l.map(b => ({ ...b, pekan: "" })), "Pekan dibagi ulang menurut Kalender")}>Bagi ulang semua pekan otomatis</button>` : null}`}
      </div>
      ${aksi ? html`<div class="sticky-act slb-aksi"><div class="btn-row">${aksi}</div></div>` : null}
    </div>
    <${Sheet} open=${tambah} title="Tambah materi" onClose=${() => setTambah(false)}>${cara(() => setTambah(false))}</${Sheet}>
    <${Sheet} open=${!!ed} title=${ed && ed.baru ? "Materi baru" : "Ubah materi"} onClose=${() => setEd(null)}>${ed ? html`
      <${Field} label="Materi"><input class="in" value=${ed.materi} placeholder="Misal: Tata cara wudhu" onInput=${e => setEd({ ...ed, materi: e.target.value })} /></${Field}>
      <${Field} label="Bab (boleh kosong)"><input class="in" value=${ed.bab} placeholder="Misal: Bab 2 Thaharah" onInput=${e => setEd({ ...ed, bab: e.target.value })} /></${Field}>
      <div class="slb-dua"><${Field} label="Butuh berapa pertemuan"><input class="in" type="number" min="1" max="20" inputmode="numeric" value=${ed.jp} onInput=${e => setEd({ ...ed, jp: e.target.value })} /></${Field}>
        <${Field} label="Mulai pekan"><select class="in" value=${ed.pekan || ""} onChange=${e => setEd({ ...ed, pekan: e.target.value })}><option value="">Otomatis</option>${p.pekan.map(w => html`<option value=${w.n} selected=${Number(ed.pekan) === w.n} disabled=${!w.temu.length}>${w.n}: ${tglRentang(w.dari, w.sampai)}${w.temu.length ? "" : " (libur)"}</option>`)}</select></${Field}></div>
      <${Field} label="Tujuan pembelajaran (boleh kosong)"><textarea class="in" rows="2" value=${ed.tujuan} placeholder="Misal: santri mampu mempraktikkan wudhu dengan benar" onInput=${e => setEd({ ...ed, tujuan: e.target.value })}></textarea></${Field}>
      ${!ed.baru && p.kini ? html`<label class="slb-tanda"><input type="checkbox" checked=${!!ed.selesai} onChange=${e => setEd({ ...ed, selesai: e.target.checked ? L.today() : "" })} /><span><b>Sudah diajarkan</b><small>Centang bila materinya selesai tetapi tidak tercatat di jurnal.</small></span></label>` : null}
      ${status === "disetujui" && !setuju ? html`<p class="slb-awas"><${Icon} n="info" s=${17} /><span>Silabus ini sudah disetujui. Bila materinya diubah, silabus diajukan lagi untuk diperiksa.</span></p>` : null}
      ${ed.baru ? html`<div class="btn-row"><${Btn} kind="outline" disabled=${sibuk || !ed.materi.trim()} onClick=${() => simpanButir(true)}>Simpan, tambah lagi</${Btn}><${Btn} icon="check" disabled=${sibuk || !ed.materi.trim()} onClick=${() => simpanButir()}>Simpan</${Btn}></div>`
      : html`<${Btn} icon="check" disabled=${sibuk || !(ed.materi || "").trim()} onClick=${() => simpanButir()}>Simpan</${Btn}>
        <div class="slb-geser"><button type="button" disabled=${sibuk || !bt.length || bt[0].id === ed.id} onClick=${() => geser(-1)}><${Icon} n="up" s=${16} /> Naikkan</button><button type="button" disabled=${sibuk || !bt.length || bt[bt.length - 1].id === ed.id} onClick=${() => geser(1)}><${Icon} n="down" s=${16} /> Turunkan</button>
          <button type="button" class="hapus" disabled=${sibuk} onClick=${async () => { if (!ed.hps) { setEd({ ...ed, hps: true }); return; } if (await simpan(l => l.filter(b => b.id !== ed.id), "Materi dihapus")) setEd(null); }}><${Icon} n="trash" s=${16} /> ${ed.hps ? "Yakin hapus?" : "Hapus"}</button></div>`}` : null}</${Sheet}>
    <${Sheet} open=${!!tempel} title="Tempel dari Excel atau Word" onClose=${() => setTempel(null)}>${tempel ? html`
      <p class="slb-kaki atas">Satu baris menjadi satu materi. Dari Excel, urutan kolomnya: Bab, Materi, Tujuan, Jumlah pertemuan, Pekan. Kolom yang tidak ada boleh dikosongkan.</p>
      <textarea class="in slb-tempel" rows="8" aria-label="Daftar materi" value=${tempel.teks} placeholder=${"Macam-macam air\nTata cara wudhu\nTayammum"} onInput=${e => setTempel({ ...tempel, teks: e.target.value })}></textarea>
      ${bt.length ? html`<${Seg} small items=${[["tambah", "Tambahkan di bawah"], ["ganti", "Ganti semua"]]} value=${tempel.mode} onChange=${v => setTempel({ ...tempel, mode: v })} />` : null}
      ${hasil.length ? html`<ul class="slb-lihat">${hasil.slice(0, 5).map(b => html`<li><b>${b.materi}</b><small>${b.bab ? b.bab + ", " : ""}${b.jp} pertemuan</small></li>`)}${hasil.length > 5 ? html`<li><small>dan ${hasil.length - 5} materi lagi</small></li>` : null}</ul>` : null}
      <${Btn} icon="check" disabled=${sibuk || !hasil.length} onClick=${pakaiTempel}>${hasil.length ? `Masukkan ${hasil.length} materi` : "Masukkan"}</${Btn}>` : null}</${Sheet}>
    <${Sheet} open=${salin} title="Salin dari kelas lain" onClose=${() => setSalin(false)}>${sumber.length ? html`<p class="slb-kaki atas">Materinya disalin ke ${nm}. Setelah itu bisa diubah tanpa memengaruhi kelas asalnya.</p>${sumber.map(s => html`<${MulaiDari} ic="file" t=${`Kelas ${s.kelas}, semester ${semesterInfo(s.smt).nama}`} d=${`${s.butir.length} materi, tahun ajaran ${String(s.tp || "").replace("-", "/")}`} onClick=${() => pakaiSalin(s)} />`)}`
      : html`<${Empty} t=${`Belum ada silabus ${namaMapel(mapel)} di kelas lain.`} icon="file" />`}</${Sheet}>
    <${Sheet} open=${rev != null} title="Minta revisi" onClose=${() => setRev(null)}>${rev != null ? html`<${Field} label="Apa yang perlu diperbaiki?"><textarea class="in" rows="4" maxlength="500" value=${rev} placeholder="Misal: praktik wudhu cukup 2 pertemuan, tambahkan materi tayammum" onInput=${e => setRev(e.target.value)}></textarea></${Field}>
      <${Btn} icon="send" disabled=${sibuk || !rev.trim()} onClick=${minta}>Kirim catatan</${Btn}>` : null}</${Sheet}>`;
}

// ---------- Pilih materi di Jurnal ----------
// pilih: { butirId: "tuntas"|"sebagian"|"ulang" }. Materi rencana sekarang tampil dulu; sisanya dibuka bila perlu.
export function PilihButir({ sil, mapel, kelas, tgl, pilih, onPilih }) {
  const p = progresSilabus(mapel, kelas, { smt: smtKode(tgl) }), [semua, setSemua] = useState(false), butir = sil.butir || [];
  const belum = butir.filter(b => !p.tuntas.has(b.id)), dekat = belum.filter(b => { const j = p.jadwal[butir.indexOf(b)]; return p.pernah.has(b.id) || (j && j.dari <= L.addDays(tgl, 6)); }).slice(0, 5), awal = dekat.length >= 3 ? dekat : belum.slice(0, 3);
  const [tetap] = useState(() => new Set([...awal.map(b => b.id), ...Object.keys(pilih)])), tampil = semua ? butir : butir.filter(b => tetap.has(b.id) || pilih[b.id]), sisa = butir.length - tampil.length;
  // materi yang butuh beberapa pertemuan: pertemuan awalnya ditawarkan "Sebagian"
  const tog = b => { const o = { ...pilih }; if (o[b.id]) delete o[b.id]; else o[b.id] = (p.kali.get(b.id) || 0) + 1 < (Number(b.jp) || 1) ? "sebagian" : "tuntas"; onPilih(o); };
  return html`<div class="slb-pilih">${tampil.map(b => { const on = pilih[b.id], t = p.tuntas.has(b.id), n = p.kali.get(b.id) || 0;
      return html`<div class=${"slb-pb" + (on ? " on" : "")}><button type="button" aria-pressed=${!!on} onClick=${() => tog(b)}><i>${on ? html`<${Icon} n="check" s=${15} w=${3} />` : null}</i><span>${b.bab ? html`<small>${b.bab}</small>` : null}<b>${b.materi}</b>${t && !on ? html`<small>Sudah tuntas</small>` : n && !on ? html`<small>Sudah ${n} dari ${b.jp || 1} pertemuan</small>` : null}</span></button>
        ${on ? html`<${Seg} small items=${CAPAI} value=${on} onChange=${v => onPilih({ ...pilih, [b.id]: v })} /><p class="slb-arti" role="status">${ARTI_CAPAI[on]}</p>` : null}</div>`; })}
    ${sisa > 0 || semua ? html`<button type="button" class="link slb-ulang" onClick=${() => setSemua(!semua)}>${semua ? "Tampilkan yang dekat saja" : `Pilih materi lain (${sisa})`}</button>` : null}</div>`;
}
export const susunMateri = (butir, pilih, lain) => [...butir.filter(b => pilih.includes(b.id)).map(b => b.materi), ...(lain && lain.trim() ? [lain.trim()] : [])].join("; ");
export const ringkasCapai = per => { const v = Object.values(per); return !v.length ? "" : v.every(x => x === v[0]) ? v[0] : "sebagian"; };

// ---------- Rapat Evaluasi: kemajuan silabus per kelas ----------
export function SilabusRapat({ pairs, tgl }) {
  const r = ringkasSilabus(pairs, tgl); if (!r.total) return null;
  return html`<div class="slb-rapat"><p class="evx-lb">Kemajuan silabus</p><p>${r.setuju} dari ${r.total} silabus sudah disetujui${r.tunggu ? `, ${r.tunggu} menunggu diperiksa` : ""}${r.belum ? `, ${r.belum} belum disusun` : ""}.</p>
    <ul>${r.rows.filter(x => x.p.total).map(x => { const [kata, nada] = kataProgres(x.p); return html`<li><span>${namaMapel(x.mapel)} ${x.kelas}</span><${Bar} v=${x.p.pct || 0} tone=${nada === "merah" ? "red" : "green"} /><b>${x.p.pct}%</b><small class=${"slb-kata " + nada}>${kata}</small></li>`; })}</ul></div>`;
}
export const barisSilabus = (pairs, tgl) => ringkasSilabus(pairs, tgl).rows.map((x, i) => [i + 1, namaMapel(x.mapel), x.kelas, x.p.total ? `${x.p.selesai} dari ${x.p.total}` : "–", x.p.total ? x.p.pct + "%" : "–", kataProgres(x.p)[0]]);

// ---------- Papan Kelengkapan (Wadir Kurikulum, Mudir, Admin) ----------
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const adaN = v => v !== "" && v != null;
// komponen nilai yang sudah waktunya diisi: UTS mulai sepekan sebelum mid; projek, UAS & aspek mulai 3 pekan sebelum akhir semester
function nilaiWajib(t = L.today()) { const sm = L.semesterKini(t), w = []; if (sm.mid && t >= L.addDays(sm.mid, -7)) w.push("uts"); if (sm.selesai && t >= L.addDays(sm.selesai, -21)) w.push("pj", "uas", "aspek"); return w; }
export const KOMP_NILAI = [["pj", "Projek"], ["uts", "UTS"], ["uas", "UAS"], ["aspek", "Aspek rapor"]];
let _pp = { k: "", v: null };
export function hitungPapan(pairs, rg) {
  const kunci = [S.ver, rg.dari, rg.sampai, pairs.length].join("|"); if (_pp.k === kunci) return _pp.v;
  const o = new Map(pairs.map(p => [p.mapel + "|" + p.kelas, { ...p, sesi: 0, absen: 0, jurnal: 0, kosongJ: [], kosongA: [] }])), r = L.rentangHitung(rg);
  if (!r.kosong) L.hariAktifDalam(rg, "kbm").forEach(t => L.jadwalHari(t).forEach(j => { const x = o.get(j.mapel + "|" + j.kelas); if (!x) return; x.sesi++;
    const d = get("absenKelas", L.absenKelasKey(j.id, t)); if (!d) x.kosongA.push(t); else { x.absen++; if (d.materi) x.jurnal++; else x.kosongJ.push({ t, jid: j.id }); } }));
  const wajib = nilaiWajib(), v = [...o.values()].map(x => {
    const ss = L.santriKelas(x.kelas), n = {}; KOMP_NILAI.forEach(([k]) => (n[k] = 0));
    ss.forEach(s => { const y = L.nilaiMentah(s.id, x.mapel); if (!y) return; if (adaN(y.pj)) n.pj++; if (adaN(y.pts)) n.uts++; if (adaN(y.uas)) n.uas++; if (y.m.aspek.length && y.m.aspek.every((_, i) => adaN(y.asp[i]))) n.aspek++; });
    const nw = wajib.length && ss.length ? Math.round(wajib.reduce((a, k) => a + n[k], 0) / (wajib.length * ss.length) * 100) : null;
    const pg = progresSilabus(x.mapel, x.kelas, { smt: smtKode() }), g = guruPasangan(x);
    const masalah = [];
    if (x.sesi && x.absen < x.sesi) masalah.push(`Absen kelas: ${x.sesi - x.absen} pertemuan belum diisi`);
    if (x.absen > x.jurnal) masalah.push(`Jurnal mengajar: ${x.absen - x.jurnal} pertemuan belum diisi`);
    wajib.forEach(k => { const kurang = ss.length - n[k]; if (kurang > 0) masalah.push(`Nilai ${KOMP_NILAI.find(z => z[0] === k)[1]}: ${kurang} santri belum dinilai`); });
    if (pg.status === "belum") masalah.push("Silabus semester ini belum disusun"); else if (pg.status === "revisi") masalah.push("Silabus perlu diperbaiki sesuai catatan"); else if (pg.status === "draf") masalah.push("Silabus belum diajukan"); else if (pg.status === "disetujui" && pg.tertinggal) masalah.push(`Silabus: tertinggal ${pg.tertinggal} materi dari rencana`);
    return { ...x, g, ss: ss.length, n, wajib, pA: pct(x.absen, x.sesi), pJ: pct(x.jurnal, x.absen), pN: nw, pg, masalah };
  });
  _pp = { k: kunci, v }; return v;
}
const tonePct = v => (v == null ? "" : v >= 90 ? "ok" : v >= 70 ? "sedang" : "kurang");
const Angka4 = ({ x }) => html`<div class="pk-ang">
  <span class=${tonePct(x.pA)}><small>Absen</small><b>${x.pA == null ? "–" : x.pA + "%"}</b></span>
  <span class=${tonePct(x.pJ)}><small>Jurnal</small><b>${x.pJ == null ? "–" : x.pJ + "%"}</b></span>
  <span class=${tonePct(x.pN)}><small>Nilai</small><b>${x.pN == null ? "–" : x.pN + "%"}</b></span>
  <span class=${!x.pg.total ? "kurang" : tonePct(x.pg.rencanaPct ? Math.round((x.pg.pct / x.pg.rencanaPct) * 100) : 100)}><small>Silabus</small><b>${x.pg.total ? x.pg.pct + "%" : "–"}</b></span></div>`;
export function teksIngatkan(x) {
  const g = x.g, m = L.mapelById(x.mapel).nama, saya = me();
  return `Assalamu'alaikum warahmatullahi wabarakatuh, ${g ? g.pendek : "Ustadz"}.\n${saya ? `Saya ${saya.pendek}. ` : ""}Afwan, kami ingin mengingatkan kelengkapan *${m} Kelas ${x.kelas}* di aplikasi MuawanahQu:\n\n${x.masalah.map(t => "• " + t).join("\n")}\n\nMohon dilengkapi bila ada waktu luang. Semoga Allah memudahkan.\nJazakallahu khairan.\nWassalamu'alaikum warahmatullahi wabarakatuh.`;
}
export const bisaIngatkan = x => !!(x.g && L.waNomor(x.g.hp) && x.masalah.length && x.g.id !== (me() || {}).id);

export function PapanKelengkapan() {
  useApp();
  const st = me(), lp = lingkupPondok(st), [jenis, setJenis] = useState("semester"), [saring, setSaring] = useState("semua");
  const rg = L.periodeRange(jenis, L.today()), pairs = pasangan().filter(p => lp.includes(L.pondokKelas(p.kelas)));
  const rows = hitungPapan(pairs, rg), perlu = rows.filter(x => x.masalah.length), tampil = saring === "perlu" ? perlu : rows;
  const rata = k => { const xs = rows.map(x => x[k]).filter(v => v != null); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
  const kel = L.kelompokPondok(tampil, x => L.pondokKelas(x.kelas)).filter(g => g.isi.length);
  if (!lp.length) return html`<${SubHeader} title="Papan Kelengkapan" /><div class="wrap"><${Card}><${Empty} t="Papan ini untuk Wadir Kurikulum dan Mudir." icon="lock" /></${Card}></div>`;
  return html`<${SubHeader} title="Papan Kelengkapan" sub=${`${rg.label}${lp.length === 1 ? " · Pondok " + lp[0] : ""}`}><${Seg} small items=${[["bulanan", "Bulan ini"], ["mid", "Tengah smt"], ["semester", "Semester"]]} value=${jenis} onChange=${setJenis} /></${SubHeader}>
    <div class="wrap pk">
      <${Card}><div class="stats"><${Stat} label="Absen kelas" value=${rata("pA") == null ? "–" : rata("pA") + "%"} /><${Stat} label="Jurnal" value=${rata("pJ") == null ? "–" : rata("pJ") + "%"} /><${Stat} label="Perlu dilengkapi" value=${`${perlu.length}/${rows.length}`} tone=${perlu.length ? "gold" : ""} /></div>
        <p class="small mt8">Absen = pertemuan terjadwal yang sudah diabsen. Jurnal = pertemuan berabsen yang jurnalnya terisi. Nilai = komponen yang sudah waktunya diisi${rows[0] && rows[0].wajib.length ? ` (${rows[0].wajib.map(k => KOMP_NILAI.find(z => z[0] === k)[1]).join(", ")})` : " (belum ada yang wajib)"}. Silabus = materi tuntas.</p></${Card}>
      <div class="mb8"><${Seg} small items=${[["semua", "Semua"], ["perlu", `Perlu dilengkapi (${perlu.length})`]]} value=${saring} onChange=${setSaring} /></div>
      ${kel.length ? kel.map(gp => html`${kel.length > 1 || lp.length > 1 ? html`<h4 class="pk-grup">${gp.nama}<small>${gp.ket}</small></h4>` : null}
        <div class="pk-list">${gp.isi.map(x => html`<button type="button" class=${"pk-row" + (x.masalah.length ? " perlu" : "")} onClick=${() => nav.go("papanRinci", { mapel: x.mapel, kelas: x.kelas, jenis })}>
          <span class="pk-h"><b>${L.mapelById(x.mapel).nama} · ${x.kelas}</b><small>${x.g ? x.g.pendek : "Belum ada pengampu"}</small>${x.masalah.length ? html`<${Pill} t=${x.masalah.length + " perlu dilengkapi"} tone="gold" />` : html`<${Pill} t="Lengkap" tone="green" />`}</span>
          <${Angka4} x=${x} /></button>`)}</div>`)
      : html`<${Card}><${Empty} t=${saring === "perlu" ? "Alhamdulillah, semua sudah lengkap." : "Belum ada jadwal mapel."} icon="check" /></${Card}>`}
    </div>`;
}

export function PapanRinci({ mapel, kelas, jenis = "semester" }) {
  useApp();
  const st = me(), rg = L.periodeRange(jenis, L.today()), x = hitungPapan(pasangan().filter(p => lingkupPondok(st).includes(L.pondokKelas(p.kelas))), rg).find(r => r.mapel === mapel && r.kelas === kelas);
  if (!x) return html`<${SubHeader} title="Rincian kelengkapan" /><div class="wrap"><${Card}><${Empty} t="Mapel atau kelas ini di luar lingkup Anda." icon="lock" /></${Card}></div>`;
  const m = L.mapelById(mapel), ss = L.santriKelas(kelas), bar = (v) => html`<${Bar} v=${v || 0} tone=${v == null ? "green" : v >= 90 ? "green" : v >= 70 ? "gold" : "red"} />`;
  const belumNilai = k => ss.filter(s => { const y = L.nilaiMentah(s.id, mapel); return y && !(k === "pj" ? adaN(y.pj) : k === "uts" ? adaN(y.pts) : k === "uas" ? adaN(y.uas) : y.m.aspek.every((_, i) => adaN(y.asp[i]))); });
  return html`<${SubHeader} title=${`${m.nama} · Kelas ${kelas}`} sub=${rg.label} />
    <div class="wrap pk">
      <${Card} title="Pengampu">${x.g ? html`<div class="kv"><span>Guru</span><b>${x.g.pendek}</b></div>` : html`<p class="small">Belum ada guru pengampu. Atur di Mapel & Pengampu.</p>`}
        ${x.masalah.length ? html`<ul class="pk-masalah">${x.masalah.map(t => html`<li>${t}</li>`)}</ul>` : html`<p class="small t-green">Alhamdulillah, semua sudah lengkap.</p>`}
        ${bisaIngatkan(x) ? html`<div class="mt8"><${Btn} icon="chat" onClick=${() => bukaWaWali(x.g.hp, teksIngatkan(x))}>Ingatkan lewat WhatsApp</${Btn}></div>` : x.masalah.length && x.g && !L.waNomor(x.g.hp) ? html`<p class="small mt8">Nomor WA ${x.g.pendek} belum diisi di profil, jadi tombol Ingatkan tidak tersedia.</p>` : null}</${Card}>
      <${Card} title="KBM & jurnal"><div class="pk-baris"><span>Absen kelas</span><b>${x.absen}/${x.sesi}</b>${bar(x.pA)}</div><div class="pk-baris"><span>Jurnal terisi</span><b>${x.jurnal}/${x.absen}</b>${bar(x.pJ)}</div>
        ${x.kosongA.length ? html`<p class="small mt8"><b>Belum diabsen:</b> ${x.kosongA.slice(-8).map(t => L.fmtShort(t)).join(", ")}${x.kosongA.length > 8 ? ` dan ${x.kosongA.length - 8} lainnya` : ""}</p>` : null}
        ${x.kosongJ.length ? html`<p class="small"><b>Jurnal kosong:</b> ${x.kosongJ.slice(-8).map(o => L.fmtShort(o.t)).join(", ")}${x.kosongJ.length > 8 ? ` dan ${x.kosongJ.length - 8} lainnya` : ""}</p>` : null}</${Card}>
      <${Card} title="Nilai" right=${html`<small>${ss.length} santri</small>`}>${KOMP_NILAI.map(([k, t]) => { const b = belumNilai(k), w = x.wajib.includes(k);
        return html`<div class="pk-baris"><span>${t}${w ? null : html` <small>(belum waktunya)</small>`}</span><b>${x.n[k]}/${ss.length}</b>${bar(pct(x.n[k], ss.length))}</div>${w && b.length && b.length <= 6 ? html`<p class="small pk-nama">${b.map(s => s.nama).join(", ")}</p>` : null}`; })}
        ${st && (mengampu(st, mapel, kelas)) ? html`<div class="mt8"><${Btn} kind="ghost" icon="edit" onClick=${() => nav.go("nilaiMapel", { mapel, kelas })}>Buka input nilai</${Btn}></div>` : null}</${Card}>
      <${Card} title="Silabus"><${ProgresMini} mapel=${mapel} kelas=${kelas} smt=${x.pg.smt} judul="Materi semester ini" onClick=${() => nav.go("silabusEdit", { mapel, kelas, smt: x.pg.smt })} /></${Card}>
    </div>`;
}
