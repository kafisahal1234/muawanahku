// Dzikir (v5.38) — menu dzikir & doa, tampilan mengikuti gaya menu Al-Qur'an (NU Online).
// Isi: Al-Ma'tsurat (sugro/kubro, pagi/petang), setelah sholat, Kumpulan Doa 16 kategori (v6.13), doa santri, Hadits Arba'in (v6.13),
// Asmaul Husna, sholawat, dan Tasbih Digital.
// v9.94: beranda mengikuti waktu (pagi/siang/petang/malam), tab Wirid · Doa · Hadits, baca satu per satu
// dengan penghitung berbentuk untaian tasbih, simpan bacaan, dan doa yang dikutip apa adanya dari kitab (tools/dzikir/dari_kitab.py). Data dari dist/dzikir/dzikir.json (disusun tools/dzikir/siapkan.py);
// ayat Al-Qur'an memakai teks & terjemah Kemenag yang sama dengan menu Al-Qur'an. Hitungan & tanda "sudah dibaca" disimpan di HP.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Kerangka, useSinyal } from "./ui.js";
import { toast } from "./store.js";
import { pasangHurufKitab, useHurufKitab } from "./huruf_kitab.js"; // doa dan dzikir berhuruf Amiri, ayat tetap LPMQ
import { PENGINGAT } from "./pengingat.js";
import { cariBacaan, cuplik } from "./dzikir_cari.js";
import { ArtikelDiDoa } from "./artikel.js";

let _d = null, _j = null;
const GAGAL = "Data dzikir belum bisa dimuat. Periksa internet, halaman ini terbuka sendiri saat sinyal kembali (setelah sekali terbuka, bisa dibaca tanpa internet).";
const ambil = f => fetch(`dzikir/${f}?v=` + __ASETV__).then(r => { if (!r.ok) throw 0; return r.json(); });
// v9.96: doa yang dikutip dari kitab tidak punya menu sendiri lagi; masuk ke kategori Doa yang sudah ada (ditambahkan
// di akhir kategori supaya nomor bacaan lama tidak bergeser). d.kitab = kelompok aslinya (dipakai kartu "Sebelum tidur").
const PINDAH = { "pagi-petang": "waktu", tidur: "keseharian", sholat: "shalat", dzikir: "waktu", ampun: "diri", hati: "sedih", safar: "perjalanan", harian: "keseharian", sakit: "kesehatan", kubur: "kematian", nabi: "diri" };
const PINDAH_NABI = { rezeki: ["Petunjuk, takwa, dan kecukupan", "Ampunan, rahmat, dan rezeki", "Dari fitnah kaya dan miskin", "Cukupkan dengan yang halal"], ilmu: ["Mohon ilmu yang bermanfaat"], kesehatan: ["Dari penyakit berat"],
  "tolak-bala": ["Dari lemah dan malas", "Dari keburukan amalku", "Dari hilangnya nikmat", "Dari akhlak yang buruk", "Dari lapar dan khianat"] };
// yang sudah ada dan lafaznya sama (atau bagian dari yang di kitab) tidak dibuat dobel: versi kitab yang dipakai, di tempat
// bacaan lama (judul & keterangan lama tetap). Kunci = "kelompok kitab/judul", nilai = "kategori/judul" yang digantikan.
const DOBEL = {
  "pagi-petang/Mohon keselamatan agama, dunia, dan keluarga": ["tolak-bala/Penjagaan dari segala arah"],
  "tidur/Doa bangun tidur": ["keseharian/Doa bangun tidur"],
  "sholat/Doa dalam sujud: ampuni semua dosa": ["mustajab/Doa ketika sujud"],
  "hati/Doa ketika kesusahan": ["tolak-bala/Doa ketika dalam kesusahan", "sedih/Doa ketika dalam kesusahan"],
  "hati/Doa saat takut kepada suatu kaum": ["tolak-bala/Doa ketika takut pada suatu kaum"],
  "hati/Mohon hati diteguhkan": ["diri/Keteguhan hati di atas agama"],
  "safar/Doa naik kendaraan": ["perjalanan/Doa bepergian (safar)", "keseharian/Doa naik kendaraan"],
  "safar/Doa dalam perjalanan pulang": ["perjalanan/Doa pulang dari bepergian"],
  "safar/Melepas orang yang bepergian": ["perjalanan/Melepas orang yang bepergian"],
  "harian/Melihat hilal": ["waktu/Melihat hilal (awal bulan)"],
  "harian/Ketika angin bertiup": ["waktu/Ketika angin kencang"],
  "sakit/Mohon kesembuhan": ["kesehatan/Doa menjenguk orang sakit", "keseharian/Doa menjenguk orang sakit"],
  "kubur/Doa ziarah kubur": ["kematian/Ziarah kubur"],
  "nabi/Kebaikan dunia dan akhirat": ["mustajab/Doa sapu jagat", "keseharian/Doa kebaikan dunia akhirat"],
  "nabi/Petunjuk, takwa, dan kecukupan": ["diri/Petunjuk, takwa, kesucian diri, dan kecukupan"],
  "nabi/Dari lemah dan malas": ["diri/Berlindung dari lemah dan malas"],
  "nabi/Dari akhlak yang buruk": ["diri/Berlindung dari akhlak dan hawa nafsu yang buruk"],
  "nabi/Dari penyakit berat": ["kesehatan/Berlindung dari penyakit berat"],
  "nabi/Cukupkan dengan yang halal": ["rezeki/Kecukupan dengan yang halal"],
  "nabi/Mohon ilmu yang bermanfaat": ["ilmu/Ilmu yang bermanfaat dan bertambah"],
  "nabi/Mohon segala kebaikan": ["mustajab/Doa kamilah (permintaan yang sempurna)"],
};
function gabung(d, kt) {
  const pindah = {}, doa = d.koleksi.find(k => k.id === "doa"), sub = doa.sub.map(x => Object.assign({}, x, { isi: [...x.isi] }));
  kt.sub.forEach(g => g.isi.forEach((it, i) => {
    let diganti = "";
    (DOBEL[`${g.id}/${it.judul}`] || []).forEach(z => {
      const [sid, ...jd] = z.split("/"), t = sub.find(x => x.id === sid), j = t ? t.isi.findIndex(y => y.judul === jd.join("/")) : -1;
      if (j < 0) return;
      const { ayat, quran, sumber, ...lama } = t.isi[j];
      t.isi[j] = Object.assign({}, lama, { arab: it.arab, latin: it.latin, arti: it.arti, sumber: it.sumber, kitab: it.kitab, lengkap: it.lengkap });
      diganti = diganti || `doa/${sid}/${j}`;
    });
    if (diganti) { pindah[`kitab/${g.id}/${i}`] = diganti; return; }
    const ke = (g.id === "nabi" && Object.keys(PINDAH_NABI).find(k => PINDAH_NABI[k].includes(it.judul))) || PINDAH[g.id], t = sub.find(x => x.id === ke) || sub[0];
    pindah[`kitab/${g.id}/${i}`] = `doa/${t.id}/${t.isi.length}`; t.isi.push(it);
  }));
  pindahkan(pindah);
  // v20.6 tambahan dari kitab-kitab lain: selalu di akhir kategori supaya nomor simpanan lama tidak bergeser
  const lain = {};
  (kt.tambah || []).forEach(({ ke, isi }) => { if (ke.startsWith("koleksi:")) (lain[ke.slice(8)] = lain[ke.slice(8)] || []).push(isi); else (sub.find(x => x.id === ke) || sub[0]).isi.push(isi); });
  const koleksi = d.koleksi.map(k => (k === doa ? Object.assign({}, doa, { sub, rujukKitab: kt.rujuk }) : lain[k.id] ? Object.assign({}, k, { isi: [...k.isi, ...lain[k.id]] }) : k));
  if (kt.wirid) koleksi.push({ id: "wirid-kitab", judul: "Wirid dari kitab", sub: kt.wirid, rujuk: kt.rujuk });
  if (kt.kalam) koleksi.push({ id: "kalam", judul: "Kalam ulama", sub: kt.kalam, rujuk: kt.rujuk });
  return Object.assign({}, d, { koleksi, kitab: kt, pindah });
}
// simpanan & "terakhir dibaca" dari v9.94 ikut pindah ke tempat barunya
function pindahkan(peta) {
  try {
    const l = JSON.parse(localStorage.getItem("mq:dzikir.simpan") || "[]");
    if (l.some(z => peta[z])) localStorage.setItem("mq:dzikir.simpan", JSON.stringify(l.map(z => peta[z] || z)));
    const a = JSON.parse(localStorage.getItem("mq:dzikir.akhir") || "null"), baru = a && peta[`${a.k}/${a.s || ""}/${a.i}`];
    if (baru) { const [k, s, i] = baru.split("/"); localStorage.setItem("mq:dzikir.akhir", JSON.stringify({ k, s, i: Number(i) })); }
  } catch (e) { }
}
const muat = () => (_d ? Promise.resolve(_d) : (_j = _j || Promise.all([ambil("dzikir.json"), ambil("kitab.json")]).then(([d, k]) => (_d = gabung(d, k))).catch(() => { _j = null; throw new Error(GAGAL); })));
export const muatDzikir = () => muat();
function useDzikir() {
  const [, setV] = useState(0), [err, setErr] = useState(""), sinyal = useSinyal();
  useEffect(() => { let h = true; setErr(""); muat().then(() => h && setV(1)).catch(e => h && setErr(e.message)); return () => { h = false; }; }, [sinyal]);
  return { d: _d, err };
}

// ---------- penyimpanan di HP ----------
const KUNCI = "mq:dzikir";
const hariIni = () => { const t = new Date(); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; };
function baca() { let x = {}; try { x = JSON.parse(localStorage.getItem(KUNCI) || "{}"); } catch (e) { } if (x.tgl !== hariIni()) { x.tgl = hariIni(); x.selesai = []; x.hit = {}; } x.selesai = x.selesai || []; x.hit = x.hit || {}; return x; }
function tulis(p) { const x = Object.assign(baca(), p); try { localStorage.setItem(KUNCI, JSON.stringify(x)); } catch (e) { } window.dispatchEvent(new Event("mq-dzikir")); return x; }
function useSimpan() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); window.addEventListener("mq-dzikir", f); return () => window.removeEventListener("mq-dzikir", f); }, []); return baca(); }
const getar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

const cariSet = (d, k, s) => { const ko = k === "kitab" ? d.kitab : d.koleksi.find(x => x.id === k); if (!ko) return null; const sub = s && ko.sub ? ko.sub.find(x => x.id === s) : null; return { ko, sub, isi: sub ? sub.isi : ko.isi || [], kunci: k + (sub ? "/" + sub.id : ""), judul: sub ? (ko.id === "matsurat" ? `Ma'tsurat ${sub.judul.replace(" · ", " ")}` : ko.id === "arbain" ? `Arba'in · ${sub.judul}` : sub.judul) : ko.judul }; };
// saran waktu: Al-Ma'tsurat pagi (setelah Subuh) / petang (setelah Ashar)
const saran = () => { const j = new Date().getHours(); return j >= 3 && j < 11 ? ["sugro-pagi", "Pagi"] : j >= 15 && j < 19 ? ["sugro-petang", "Petang"] : null; };

// terang / gelap khusus menu Dzikir (seperti Al-Qur'an): kosong = ikut aplikasi
const TEMA = "mq:dzikir.tema";
function useTema() {
  const [t, setT] = useState(() => { try { return localStorage.getItem(TEMA) || ""; } catch (e) { return ""; } });
  useEffect(() => { const f = () => { try { setT(localStorage.getItem(TEMA) || ""); } catch (e) { } }; window.addEventListener("mq-dzikir-tema", f); return () => window.removeEventListener("mq-dzikir-tema", f); }, []);
  useEffect(() => { const r = document.documentElement; if (!t) return; const asli = r.dataset.tema; r.dataset.tema = t; return () => { if (asli == null) delete r.dataset.tema; else r.dataset.tema = asli; }; }, [t]);
}
const gantiTema = () => { const r = document.documentElement, kini = r.dataset.tema === "gelap" ? "gelap" : "terang"; try { localStorage.setItem(TEMA, kini === "gelap" ? "terang" : "gelap"); } catch (e) { } window.dispatchEvent(new Event("mq-dzikir-tema")); };
const TombolTema = () => html`<button type="button" class="qr-ib" aria-label="Ganti terang / gelap" onClick=${gantiTema}><${Icon} n=${document.documentElement.dataset.tema === "gelap" ? "sun" : "moon"} s=${22} /></button>`;
const TemaSaja = () => { useTema(); return html`<${TombolTema} />`; };
const Kepala = ({ judul, kanan }) => { useTema(); return html`<header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>${judul}</b><${TombolTema} />${kanan || null}</header>`; };
const Tunggu = ({ err }) => (err ? html`<p class="qr-kosong" style="padding:40px 20px;text-align:center">${err}</p>` : html`<div style="padding:16px"><${Kerangka} n=${3} jenis="teks" /></div>`);

// ---------- simpanan & terakhir dibaca (tidak ikut terhapus saat ganti hari) ----------
const SKUNCI = "mq:dzikir.simpan", AKHIR = "mq:dzikir.akhir";
const ambilLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const taruhLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } window.dispatchEvent(new Event("mq-dzikir")); };
const bacaSimpan = () => ambilLS(SKUNCI, []);
const kunciB = (k, s, i) => `${k}/${s || ""}/${i}`;

// ---------- layar utama ----------
const TAB = "mq:dzikir.tab";
const jmlTeks = (n, k) => `${n} ${k === "arbain" ? "hadits" : k === "asmaul-husna" ? "nama" : k === "kalam" ? "nasihat" : "bacaan"}`;
const IKON = { "pagi-petang": "sun", tidur: "moon", sholat: "doa", dzikir: "sparkle", ampun: "heart", hati: "shield", safar: "send", harian: "home2", sakit: "plus", kubur: "globe", nabi: "book",
  mustajab: "sparkle", keseharian: "home2", rezeki: "briefcase", "tolak-bala": "shield", kesehatan: "plus", perjalanan: "send", ilmu: "book", waktu: "repeat", sedih: "heart",
  diri: "star", "rumah-tangga": "heart", hamil: "heart", wudhu: "sun", "para-nabi": "book", "baca-quran": "quran", shalat: "doa", haji: "globe", kematian: "moon", santri: "layers",
  sepuluh: "sun", kalam: "sparkle", hati: "heart", amal: "repeat", lisan: "chat", akhlak: "star", sahabat: "users", sabar: "shield", dunia: "globe" };
// waktu sekarang → suasana beranda dan bacaan yang disarankan
function waktuKini() {
  const j = new Date().getHours();
  if (j >= 3 && j < 11) return { w: "pagi", judul: "Dzikir pagi", ket: "Al-Ma'tsurat, sesudah Subuh", k: "matsurat", s: "sugro-pagi" };
  if (j >= 11 && j < 15) return { w: "siang", judul: "Wirid sesudah sholat", ket: "Dibaca setelah salam", k: "setelah-sholat" };
  if (j >= 15 && j < 19) return { w: "petang", judul: "Dzikir petang", ket: "Al-Ma'tsurat, sesudah Ashar", k: "matsurat", s: "sugro-petang" };
  return { w: "malam", judul: "Sebelum tidur", ket: "Doa tidur dan bangun tidur", k: "kitab", s: "tidur" };
}
const hitungSet = (x, set) => { const h = x.hit[set.kunci] || {}; return x.selesai.includes(set.kunci) ? set.isi.length : set.isi.filter((it, i) => (h[i] || 0) >= (it.ulang || 1)).length; };

// semua bacaan (untuk cari, simpanan & Sebelumnya/Berikutnya lintas bagian Hadits Arba'in)
function semuaBacaan(d) {
  const out = [];
  d.koleksi.forEach(ko => (ko.sub ? ko.sub.map(s => [s.id, s.isi, s.judul]) : [[undefined, ko.isi || [], ko.judul]]).forEach(([s, isi, jd]) => isi.forEach((it, i) => out.push({ k: ko.id, s, i, it, grup: ko.id === "matsurat" ? `Al-Ma'tsurat ${jd.replace(" · ", " ")}` : ko.id === "arbain" ? "Hadits Arba'in" : ko.sub ? jd : ko.judul }))));
  return out;
}
const judulBacaan = (it, k) => (k === "asmaul-husna" ? `${it.latin}${it.arti ? " · " + it.arti : ""}` : it.judul || "");
// v20.6 kategori doa: daftar ringkas berkelompok (bukan kotak-kotak)
const KELOMPOK = [["Sehari-hari", ["keseharian", "rezeki", "ilmu", "santri", "perjalanan", "kesehatan"]], ["Hati & kesulitan", ["mustajab", "sedih", "tolak-bala", "diri"]],
  ["Ibadah & Al-Qur'an", ["shalat", "wudhu", "waktu", "baca-quran", "haji", "para-nabi"]], ["Keluarga", ["rumah-tangga", "hamil", "kematian"]]];
const BarisK = ({ ikon, judul, n, onClick }) => html`<button type="button" class="dz-kat" onClick=${onClick}><${Icon} n=${ikon || "doa"} s=${20} /><b>${judul}</b><small>${n}</small><${Icon} n="right" s=${17} /></button>`;
const BarisN = ({ no, judul, sub, onClick, cek }) => html`<button type="button" class="dz-baris" onClick=${onClick}><span class="dz-baris-no">${no}</span>
  <span class="dz-baris-t"><b>${judul}</b>${sub ? html`<small>${sub}</small>` : null}</span>${cek ? html`<span class="dz-cek" aria-label="Sudah dibaca hari ini">✓</span>` : html`<${Icon} n="right" s=${20} />`}</button>`;
const KotakCari = ({ v, set, ph, fokus }) => html`<label class="dz-cari"><${Icon} n="search" s=${19} /><input type="search" value=${v} placeholder=${ph} aria-label=${ph} onFocus=${fokus} onInput=${e => set(e.target.value)} />${v ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => set("")}><${Icon} n="x" s=${16} /></button>` : null}</label>`;
const Daftar = ({ daftar }) => html`<div class="dz-daftar">${daftar.map((x, j) => html`<${BarisN} key=${kunciB(x.k, x.s, x.i)} no=${j + 1} judul=${judulBacaan(x.it, x.k)} sub=${x.grup} onClick=${() => nav.go("dzikirBaca", { k: x.k, s: x.s, i: x.i })} />`)}</div>`;
const CONTOH = ["mau tidur", "kalau sakit", "orang tua", "rezeki", "sedih", "naik kendaraan", "mau ujian", "hutang"];
// kata kunci siap ketuk (v20.6): muncul saat kolom cari dibuka
export const KATA_KUNCI = [["Harian", ["bangun tidur", "mau tidur", "makan", "kamar mandi", "keluar rumah", "berpakaian", "hujan", "naik motor"]],
  ["Belajar", ["mau ujian", "hafalan", "belajar", "guru", "malas"]], ["Hati", ["sedih", "gelisah", "marah", "takut", "tenang", "taubat", "sabar"]],
  ["Rezeki & urusan", ["rezeki", "hutang", "kerja", "urusan lancar", "istikharah"]], ["Keluarga", ["orang tua", "anak", "jodoh", "hamil", "jenazah", "ziarah kubur"]],
  ["Dijaga Allah", ["sakit", "kecelakaan", "sihir", "dizalimi", "tetangga", "firasat buruk"]], ["Ibadah", ["wudhu", "adzan", "sesudah sholat", "tahajud", "khatam quran", "puasa", "sholawat"]]];
const PanelKata = ({ pilih, tutup }) => html`<section class="dz-kunci" aria-label="Kata kunci">${KATA_KUNCI.map(([g, l]) => html`<div key=${g}><b>${g}</b><p>${l.map(c => html`<button type="button" key=${c} onClick=${() => pilih(c)}>${c}</button>`)}</p></div>`)}
  <button type="button" class="dz-kunci-x" onClick=${tutup}>Tutup kata kunci</button></section>`;
const BarisH = ({ x, q }) => html`<button type="button" class="dz-hasil" onClick=${() => nav.go("dzikirBaca", { k: x.k, s: x.s, i: x.i })}>
  <span class="dz-petak-ic"><${Icon} n=${IKON[x.s] || IKON[x.k] || "doa"} s=${19} /></span>
  <span class="dz-hasil-t"><b>${judulBacaan(x.it, x.k)}</b><small>${x.grup}</small>${x.k !== "asmaul-husna" && cuplik(x.it, q) ? html`<span>${cuplik(x.it, q)}</span>` : null}</span></button>`;
function HasilCari({ d, q, setQ }) {
  const r = cariBacaan(semuaBacaan(d), q, judulBacaan);
  const contoh = html`<div class="dz-contoh">${CONTOH.map(c => html`<button type="button" key=${c} onClick=${() => setQ("doa " + c)}>${c}</button>`)}</div>`;
  if (!r.cocok.length && !r.terkait.length) return html`<p class="dz-kosong">Belum ada bacaan tentang “${q}” di sini. Coba salah satu ini:</p>${contoh}`;
  const bagian = (judul, l) => (l.length ? html`<h3 class="dz-h">${judul}<em>${l.length}</em></h3><div class="dz-grup">${l.map(x => html`<${BarisH} key=${kunciB(x.k, x.s, x.i)} x=${x} q=${r.dibetulkan || q} />`)}</div>` : null);
  return html`${r.dibetulkan ? html`<p class="dz-ket">Menampilkan hasil untuk “${r.dibetulkan}”</p>` : null}
    ${bagian("Paling cocok", r.cocok)}${bagian(r.cocok.length ? "Masih berkaitan" : "Yang berkaitan", r.terkait)}`;
}

function Sekarang({ d, x }) {
  const w = waktuKini(), set = cariSet(d, w.k, w.s);
  if (!set) return null;
  const n = hitungSet(x, set), dari = set.isi.length, beres = n >= dari;
  return html`<button type="button" class="dz-kini1" onClick=${() => nav.go("dzikirBaca", { k: w.k, s: w.s })}>
    <span class="dz-kini1-ic"><${Icon} n=${w.w === "malam" || w.w === "petang" ? "moon" : w.w === "siang" ? "doa" : "sun"} s=${20} /></span>
    <span class="dz-kini1-t"><b>${w.judul}</b><small>${beres ? "Sudah dibaca hari ini" : `${n} dari ${dari} bacaan`}</small></span>
    <em>${beres ? "Baca lagi" : n ? "Lanjutkan" : "Mulai"}</em></button>`;
}

export function Dzikir({ tab: tab0 }) {
  useApp(); const x = useSimpan(), { d, err } = useDzikir();
  const [tab, setTab0] = useState(() => tab0 || (() => { try { const t = sessionStorage.getItem(TAB); return t === "kitab" ? "doa" : t || "wirid"; } catch (e) { return "wirid"; } })());
  const [q, setQ] = useState(""), [kata, setKata] = useState(false);
  const setTab = t => { setTab0(t); setQ(""); try { sessionStorage.setItem(TAB, t); } catch (e) { } };
  const TABS = [["wirid", "Wirid"], ["doa", "Doa"], ["kalam", "Kalam"], ["hadits", "Hadits"]];
  const ko = id => d && d.koleksi.find(k => k.id === id);
  const simpanan = bacaSimpan(), akhir = ambilLS(AKHIR, null);
  const isiTab = () => {
    if (tab === "simpan") {
      const semua = semuaBacaan(d), l = simpanan.map(z => semua.find(y => kunciB(y.k, y.s, y.i) === z)).filter(Boolean);
      return html`<h3 class="dz-h">Bacaan tersimpan</h3>${l.length ? html`<${Daftar} daftar=${l} />` : html`<p class="dz-kosong">Belum ada yang disimpan. Saat membaca, ketuk tombol penanda di kanan atas.</p>`}`;
    }
    if (tab === "hadits") {
      const h = ko("arbain");
      return html`<p class="dz-ket">Hadits Arba'in Nawawi · 42 hadits pilihan Imam An-Nawawi</p><div class="dz-daftar">${semuaBacaan({ koleksi: h ? [h] : [] }).map(y => html`<${BarisN} key=${y.s + y.i} no=${y.it.no || y.i + 1} judul=${y.it.judul} onClick=${() => nav.go("dzikirBaca", { k: "arbain", s: y.s, i: y.i })} />`)}</div>
        ${h && h.rujuk ? html`<p class="dz-rujuk">${h.rujuk}</p>` : null}`;
    }
    if (tab === "kalam") {
      const kl = ko("kalam"); if (!kl) return null;
      return html`<p class="dz-ket">Nasihat ulama dari kitab-kitab di aplikasi</p><div class="dz-kat-l">${kl.sub.map(z => html`<${BarisK} key=${z.id} ikon=${IKON[z.id]} judul=${z.judul} n=${z.isi.length} onClick=${() => nav.go("dzikirKoleksi", { k: "kalam", s: z.id })} />`)}</div><p class="dz-rujuk">${kl.rujuk}</p>`;
    }
    if (tab === "doa") {
      const dc = ko("doa"), st = ko("santri");
      const ada = KELOMPOK.flatMap(g => g[1]), sisa = dc.sub.filter(z => !ada.includes(z.id)).map(z => z.id);
      return html`${[...KELOMPOK, ...(sisa.length ? [["Lainnya", sisa]] : [])].map(([g, l]) => html`<h3 class="dz-h">${g}</h3><div class="dz-kat-l">${l.map(id => { const z = id === "santri" ? st : dc.sub.find(y => y.id === id); return z ? html`<${BarisK} key=${id} ikon=${IKON[id]} judul=${z.judul} n=${z.isi.length} onClick=${() => nav.go("dzikirKoleksi", id === "santri" ? { k: "santri" } : { k: "doa", s: id })} />` : null; })}</div>`)}
        <p class="dz-rujuk">${dc.rujukKitab}</p>`;
    }
    const m = ko("matsurat"), w = waktuKini();
    const baris = (k, s, judul, ikon) => { const set = cariSet(d, k, s); if (!set) return null; const n = hitungSet(x, set), dari = set.isi.length; return html`<button type="button" class="dz-wirid" key=${set.kunci} onClick=${() => nav.go("dzikirBaca", { k, s })}>
      <span class="dz-petak-ic"><${Icon} n=${ikon} s=${20} /></span><span class="dz-wirid-t"><b>${judul}</b><small>${n >= dari ? "Sudah dibaca hari ini" : n ? `${n} dari ${dari} bacaan` : jmlTeks(dari, k)}</small></span>${n >= dari ? html`<span class="dz-cek">✓</span>` : html`<${Icon} n="right" s=${18} />`}</button>`; };
    return html`<h3 class="dz-h">Al-Ma'tsurat</h3><div class="dz-grup">${m.sub.map(s => baris("matsurat", s.id, `Al-Ma'tsurat ${s.judul.replace(" · ", " ")}`, s.id.endsWith("pagi") ? "sun" : "moon"))}</div>
      <h3 class="dz-h">Wirid lainnya</h3><div class="dz-grup">${baris("setelah-sholat", undefined, "Wirid Setelah Sholat", "doa")}${baris("sholawat", undefined, "Sholawat", "heart")}${baris("asmaul-husna", undefined, "Asmaul Husna", "sparkle")}</div>
      ${ko("wirid-kitab") ? html`<h3 class="dz-h">Dari kitab</h3><div class="dz-grup">${ko("wirid-kitab").sub.map(s => baris("wirid-kitab", s.id, s.judul, IKON[s.id]))}</div>` : null}
      <p class="dz-rujuk">Al-Ma'tsurat susunan Imam Hasan Al-Banna. Rujukan: <a href="https://almatsurat.com/" target="_blank" rel="noopener">almatsurat.com</a> · Ayat & terjemah: Al-Qur'an Kemenag</p>`;
  };
  const lanjut = () => { const set = d && akhir && cariSet(d, akhir.k, akhir.s), it = set && set.isi[akhir.i]; return it ? html`<button type="button" class="dz-akhir" onClick=${() => nav.go("dzikirBaca", { k: akhir.k, s: akhir.s, i: akhir.i })}><span>Terakhir dibaca</span><b>${judulBacaan(it, akhir.k)}</b><${Icon} n="right" s=${18} /></button>` : null; };
  return html`<div class="qr dz">
    <${Kepala} judul="Dzikir & Doa" />
    ${!d ? html`<${Tunggu} err=${err} />` : html`
      <div class="dz-isi">
        <${KotakCari} v=${q} set=${v => { setQ(v); if (!v) setKata(false); }} ph="Cari: mau tidur, hutang, galau…" fokus=${() => setKata(true)} />
        ${q.trim() ? html`<${HasilCari} d=${d} q=${q.trim()} setQ=${setQ} />` : kata ? html`<${PanelKata} pilih=${setQ} tutup=${() => setKata(false)} />` : html`
          <${Sekarang} d=${d} x=${x} />
          <div class="dz-pintas">
            <button type="button" onClick=${() => nav.go("tasbih")}><${Icon} n="repeat" s=${19} />Tasbih Digital</button>
            <button type="button" class=${tab === "simpan" ? "on" : ""} aria-pressed=${tab === "simpan"} onClick=${() => setTab(tab === "simpan" ? "wirid" : "simpan")}><${Icon} n="bookmark" s=${19} />Tersimpan${simpanan.length ? html` <em>${simpanan.length}</em>` : null}</button>
          </div>
          ${lanjut()}
          <div class="dz-seg" role="tablist" aria-label="Jenis bacaan">${TABS.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${tab === id ? "on" : ""} onClick=${() => setTab(id)}>${t}</button>`)}</div>
          ${isiTab()}`}
      </div>`}
  </div>`;
}

// daftar bacaan satu kategori (bernomor) → satu bacaan
export function DzikirKoleksi({ k, s }) {
  useApp(); const x = useSimpan(), { d, err } = useDzikir(), [q, setQ] = useState("");
  const ko = d && d.koleksi.find(y => y.id === k);
  if (ko && ko.sub && !s) { // tautan lama: daftar bagian
    return html`<div class="qr dz"><${Kepala} judul=${ko.judul} /><div class="dz-isi"><div class="dz-kat-l">${ko.sub.map(b => html`<${BarisK} key=${b.id} ikon=${IKON[b.id]} judul=${b.judul} n=${jmlTeks(b.isi.length, k)} onClick=${() => nav.go("dzikirKoleksi", { k, s: b.id })} />`)}</div></div></div>`;
  }
  const set = d && cariSet(d, k, s);
  if (!set) return html`<div class="qr dz"><${Kepala} judul="Doa" /><${Tunggu} err=${err} /></div>`;
  const semuaIni = set.isi.map((it, i) => ({ it, i, k, s, grup: set.judul }));
  const r = q.trim() ? cariBacaan(semuaIni, q.trim(), judulBacaan) : null, daftar = r ? [...r.cocok, ...r.terkait] : semuaIni;
  const hit = x.hit[set.kunci] || {};
  return html`<div class="qr dz"><${Kepala} judul=${set.judul} />
    <div class="dz-isi">
      <button type="button" class="dz-urut" onClick=${() => nav.go("dzikirBaca", { k, s })}>Baca berurutan · ${jmlTeks(set.isi.length, k)}</button>
      <${KotakCari} v=${q} set=${setQ} ph="Cari" />
      ${daftar.length ? html`<div class="dz-daftar">${daftar.map(y => html`<${BarisN} key=${y.i} no=${y.i + 1} judul=${judulBacaan(y.it, k)} sub=${y.it.kitab ? (k === "kalam" ? y.it.sumber.replace(/.* · /, "") : y.it.sumber) : ""} cek=${(hit[y.i] || 0) >= (y.it.ulang || 1)} onClick=${() => nav.go("dzikirBaca", { k, s, i: y.i })} />`)}</div>`
        : html`<p class="dz-kosong">Tidak ada doa yang cocok dengan “${q}”.</p>`}
      ${set.ko.rujuk ? html`<p class="dz-rujuk">${set.ko.rujuk}</p>` : null}
      ${k === "doa" && set.isi.some(it => it.kitab) ? html`<p class="dz-rujuk">${set.ko.rujukKitab}</p><p class="dz-rujuk">${PENGINGAT.singkat}</p>` : null}
    </div></div>`;
}

// ---------- membaca ----------
const ATUR = "mq:dzikir.atur";
const bacaAtur = () => { try { return Object.assign({ uk: 30, latin: true, arti: true, daftar: false, lanjut: true }, JSON.parse(localStorage.getItem(ATUR) || "{}")); } catch (e) { return { uk: 30, latin: true, arti: true, daftar: false, lanjut: true }; } };

// v7.3: rujukan artikel lembaga Islam resmi (hanya tautan)
const SITUS = [[/suaramuhammadiyah\.id/, "Suara Muhammadiyah"], [/muhammadiyah\.or\.id/, "Muhammadiyah"], [/nu\.or\.id/, "NU Online"], [/mui\.or\.id/, "MUI"], [/kemenag\.go\.id/, "Kemenag"]];
const namaSitus = u => { const x = SITUS.find(([r]) => r.test(u)); return x ? x[1] : (u.split("/")[2] || u).replace(/^www\./, ""); };

// lafaz panjang dipecah per kalimat mengikuti tanda bacanya (teks tidak diubah, hanya pindah baris)
function perKalimat(t) {
  const kata = String(t || "").split(/\s+/).filter(Boolean);
  if (kata.length <= 12) return [t];
  const out = []; let b = [];
  kata.forEach((w, i) => { b.push(w); if (/[،؛.؟!]$|[ۖ-ۜ]$/.test(w) && b.length >= 4 && kata.length - i - 1 >= 3) { out.push(b.join(" ")); b = []; } });
  if (b.length) out.push(b.join(" "));
  return out;
}
// lang="ar": halaman berbahasa Indonesia membuat Amiri memakai koma Jawi yang terbalik
const Arab = ({ t, kelas = "" }) => { const l = perKalimat(t); return html`<p lang="ar" class=${"dz-ar " + kelas + (l.length > 1 ? " pecah" : "")}>${l.length > 1 ? l.map(x => html`<span>${x} </span>`) : t}</p>`; };

function Bacaan({ it, i, atur, hit, onHitung, asmaul, fokus }) {
  const n = hit || 0, ulang = it.ulang || 1, beres = n >= ulang;
  if (asmaul && !fokus) return html`<div class="dz-ah"><span class="dz-ah-no">${i + 1}</span><span class="dz-ah-t"><b>${it.latin}</b>${atur.arti ? html`<small>${it.arti}</small>` : null}</span><span lang="ar" class="dz-ar dz-ah-ar">${it.arab}</span></div>`;
  return html`<article class=${"dz-item" + (beres ? " beres" : "") + (it.hadits ? " hadits" : "") + (fokus ? " tunggal" : "")}>
    ${fokus ? null : html`<div class="dz-item-h"><span class="dz-no">${it.no || i + 1}</span><b>${it.judul}</b>${ulang > 1 ? html`<span class="dz-x">${ulang}×</span>` : null}</div>`}
    ${it.ayat ? html`<div class="dz-ayat">${it.ayat.map(a => html`<div key=${a.no}><p class="dz-ar">${a.arab} <span class="dz-aa qr-aa">${angkaArab(a.no)}</span></p>${atur.arti ? html`<p class="dz-ti">${a.arti}</p>` : null}</div>`)}</div>`
    : html`<${Arab} t=${it.arab} />${fokus && ((atur.latin && it.latin) || (atur.arti && it.arti)) ? html`<div class="dz-pisah" aria-hidden="true"><i></i></div>` : null}${atur.latin && it.latin ? html`<p class="dz-lt">${it.latin}</p>` : null}${atur.arti && it.arti ? html`<p class="dz-ti">${it.arti}</p>` : null}`}
    ${it.ket ? html`<p class="dz-ket2">${it.ket}</p>` : null}
    ${it.fadh ? html`<div class="dz-fadh"><b>Keutamaan & dalil</b><p>${it.fadh}</p></div>` : null}
    ${it.cara ? html`<div class="dz-cara"><b>Waktu & cara membaca</b><p>${it.cara}</p></div>` : null}
    ${it.lengkap ? html`<details class="dz-hadits" open=${!it.arti}><summary>Hadits lengkapnya</summary><${Arab} t=${it.lengkap.ar} /><p class="dz-ti">${it.lengkap.tr}</p></details>` : null}
    ${it.kitab ? html`<button type="button" class="dz-buka" onClick=${() => nav.go("maktabahBaca", { k: it.kitab.id, n: it.kitab.fasal, b: it.kitab.blok, tr: 1, pas: { ar: it.arab || it.lengkap.ar, tr: it.arti } })}><${Icon} n="book" s=${17} /><span>Buka di kitabnya<small>${it.kitab.bab}</small></span><${Icon} n="right" s=${17} /></button>` : null}
    ${it.baca && it.baca.length ? html`<div class="dz-rujuk-a"><span>Sumber penjelasan</span>${it.baca.map((u, j) => { const nm = namaSitus(u), ke = it.baca.slice(0, j + 1).filter(v => namaSitus(v) === nm).length; return html`<a href=${u} target="_blank" rel="noopener noreferrer">${ke > 1 ? `${nm} ${ke}` : nm}<${Icon} n="external" s=${13} /></a>`; })}</div>` : null}
    ${fokus && !it.hadits && !it.kitab && it.judul ? html`<${ArtikelDiDoa} judul=${it.judul} />` : null}
    <div class="dz-item-k"><span class="dz-src">${it.sumber || (it.quran ? "Al-Qur'an Kemenag" : "")}</span>
      ${fokus ? null : html`<button type="button" class="dz-hitung" onClick=${() => onHitung(i, ulang)} aria-label=${`Hitung ${it.judul}`}>
        ${beres ? "✓ Selesai" : ulang > 1 ? html`<b>${n}</b>/${ulang}` : "Sudah dibaca"}</button>`}</div>
  </article>`;
}

const Lingkar = ({ isi, m = 33, r = 3 }) => html`<svg class="dz-lingkar" viewBox="0 0 100 100" aria-hidden="true">${Array.from({ length: m }, (_, j) => { const a = j / m * 2 * Math.PI - Math.PI / 2; return html`<circle class=${j < isi ? "on" : ""} cx=${(50 + 45 * Math.cos(a)).toFixed(2)} cy=${(50 + 45 * Math.sin(a)).toFixed(2)} r=${r} />`; })}</svg>`;
// penghitung bundar dikelilingi biji tasbih
function Biji({ n, ulang, onKetuk }) {
  const m = 33, isi = n >= ulang ? m : Math.floor(n / ulang * m), beres = n >= ulang;
  return html`<button type="button" class=${"dz-biji" + (beres ? " beres" : "")} onClick=${onKetuk} aria-label=${beres ? "Selesai, ketuk untuk mengulang" : `Hitung, ${n} dari ${ulang}`}>
    <${Lingkar} isi=${isi} m=${m} />
    <span>${beres ? html`<${Icon} n="check" s=${30} w=${3} />` : ulang > 1 ? html`<b>${n}</b><small>dari ${ulang}</small>` : html`<small>Sudah<br />dibaca</small>`}</span></button>`;
}

// membaca satu per satu: isi di tengah, penghitung & pindah bacaan di bawah
function Fokus({ x, set, urut, awal, atur, k, s, kanan, lembar }) {
  const [pos, setPos] = useState(awal), [usai, setUsai] = useState(false), sentuh = useRef(null), tunda = useRef(0);
  const p = Math.min(pos, urut.length - 1), y = urut[p], kunciY = k + (y.s ? "/" + y.s : ""), hitY = x.hit[kunciY] || {}, n = hitY[y.i] || 0, ulang = y.it.ulang || 1;
  const ke = z => { clearTimeout(tunda.current); setUsai(false); setPos(Math.max(0, Math.min(urut.length - 1, z))); try { window.scrollTo(0, 0); } catch (e) { } };
  useEffect(() => () => clearTimeout(tunda.current), []);
  useEffect(() => { const [a, b, c] = (_d.pindah[kunciB(k, y.s, y.i)] || kunciB(k, y.s, y.i)).split("/"); taruhLS(AKHIR, { k: a, s: b || undefined, i: Number(c) }); }, [k, y.s, y.i]);
  const hitung = () => {
    const h = Object.assign({}, baca().hit[kunciY] || {}), m = h[y.i] || 0;
    clearTimeout(tunda.current);
    if (m >= ulang) { h[y.i] = 0; tulis({ hit: Object.assign({}, x.hit, { [kunciY]: h }) }); setUsai(false); return; }
    h[y.i] = m + 1; const beres = h[y.i] >= ulang; getar(beres ? [25, 40, 25] : 12);
    const q = { hit: Object.assign({}, x.hit, { [kunciY]: h }) };
    const semua = beres && set && set.kunci === kunciY && set.isi.every((it, j) => (h[j] || 0) >= (it.ulang || 1));
    if (semua && !x.selesai.includes(set.kunci)) q.selesai = [...x.selesai, set.kunci];
    tulis(q);
    if (semua) tunda.current = setTimeout(() => setUsai(true), 500);
    else if (beres && atur.lanjut && p < urut.length - 1) tunda.current = setTimeout(() => ke(p + 1), 700);
  };
  const simpanan = bacaSimpan(), kb = (_d.pindah[kunciB(k, y.s, y.i)] || kunciB(k, y.s, y.i)), tersimpan = simpanan.includes(kb);
  const simpan = () => { taruhLS(SKUNCI, tersimpan ? simpanan.filter(z => z !== kb) : [kb, ...simpanan]); toast(tersimpan ? "Dihapus dari simpanan" : "Disimpan"); };
  const mulai = e => { const t = e.touches[0]; sentuh.current = [t.clientX, t.clientY]; };
  const lepas = e => { if (!sentuh.current) return; const t = e.changedTouches[0], dx = t.clientX - sentuh.current[0], dy = t.clientY - sentuh.current[1]; sentuh.current = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) ke(p + (dx < 0 ? 1 : -1)); };
  const tombol = html`<button type="button" class=${"qr-ib" + (tersimpan ? " dz-on" : "")} aria-label=${tersimpan ? "Hapus dari simpanan" : "Simpan bacaan ini"} aria-pressed=${tersimpan} onClick=${simpan}><${Icon} n="bookmark" s=${22} /></button>${kanan}`;
  return html`<div class="qr dz dz-baca dz-satu" style=${`--dz-uk:${atur.uk}px`} onTouchStart=${mulai} onTouchEnd=${lepas}>
    <${Kepala} judul=${k === "arbain" ? "Hadits Arba'in" : set.judul} kanan=${tombol} />
    <div class="dz-jalan" role="progressbar" aria-valuemin="1" aria-valuemax=${urut.length} aria-valuenow=${p + 1}><span><i style=${`width:${(p + 1) / urut.length * 100}%`}></i></span><small>${p + 1} / ${urut.length}</small></div>
    ${usai ? html`<div class="dz-usai"><div class="dz-usai-l"><${Lingkar} isi=${33} /><${Icon} n="check" s=${44} w=${3} /></div><h2>Alhamdulillah</h2><p>${set.judul} sudah dibaca hari ini.</p><button type="button" class="utama" onClick=${() => nav.back()}>Selesai</button><button type="button" onClick=${() => ke(0)}>Lihat dari awal</button></div>` : html`
      <div class="dz-satu-h"><h2>${judulBacaan(y.it, k)}</h2>${ulang > 1 ? html`<span class="dz-x">Dibaca ${ulang}×</span>` : null}</div>
      <div class="dz-list"><${Bacaan} key=${kunciY + y.i} it=${y.it} i=${y.i} atur=${atur} hit=${n} asmaul=${k === "asmaul-husna"} fokus=${true} /></div>
      ${set.ko.rujuk && p === urut.length - 1 ? html`<p class="dz-rujuk">${set.ko.rujuk}</p>` : null}
      ${y.it.kitab ? html`<p class="dz-rujuk">${PENGINGAT.singkat}</p>` : null}
      <nav class="dz-dok" aria-label="Penghitung dan pindah bacaan">
        <button type="button" class="dz-pindah" disabled=${p === 0} aria-label="Sebelumnya" onClick=${() => ke(p - 1)}><${Icon} n="left" s=${24} /></button>
        <${Biji} n=${n} ulang=${ulang} onKetuk=${hitung} />
        <button type="button" class="dz-pindah" disabled=${p >= urut.length - 1} aria-label="Berikutnya" onClick=${() => ke(p + 1)}><${Icon} n="right" s=${24} /></button></nav>`}
    ${lembar}</div>`;
}

export function DzikirBaca({ k, s, i: iTunggal }) {
  useApp(); pasangHurufKitab(); const huruf = useHurufKitab("doa");
  const x = useSimpan(), { d, err } = useDzikir(), [atur, setAtur] = useState(bacaAtur), [buka, setBuka] = useState(false);
  const set = d && cariSet(d, k, s);
  const ubahAtur = p => { const n = Object.assign({}, atur, p); setAtur(n); try { localStorage.setItem(ATUR, JSON.stringify(n)); } catch (e) { } };
  if (!set || huruf === "tunggu") return html`<div class="qr dz"><${Kepala} judul="Dzikir" /><${Tunggu} err=${err} /></div>`;
  const asmaul = k === "asmaul-husna", hit = x.hit[set.kunci] || {}, isi = set.isi;
  const tombolAtur = html`<button type="button" class="qr-ib" aria-label="Pengaturan tampilan" onClick=${() => setBuka(true)}><${Icon} n="settings" s=${22} /></button>`;
  const lembarAtur = html`<${Sheet} open=${buka} title="Tampilan" onClose=${() => setBuka(false)}>
      <label class="dz-atur"><span>Ukuran huruf Arab <b>${atur.uk}</b></span><input type="range" min="20" max="44" step="1" value=${atur.uk} onInput=${e => ubahAtur({ uk: Number(e.target.value) })} /></label>
      <p lang="ar" class="dz-ar" style=${`font-size:${atur.uk}px;margin:4px 0 14px`}>سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ</p>
      <label class="dz-sw"><span>Tampilkan latin</span><input type="checkbox" checked=${atur.latin} onChange=${e => ubahAtur({ latin: e.target.checked })} /></label>
      <label class="dz-sw"><span>Tampilkan arti</span><input type="checkbox" checked=${atur.arti} onChange=${e => ubahAtur({ arti: e.target.checked })} /></label>
      <label class="dz-sw"><span>Lanjut otomatis setelah hitungan penuh</span><input type="checkbox" checked=${atur.lanjut} onChange=${e => ubahAtur({ lanjut: e.target.checked })} /></label>
      ${iTunggal == null ? html`<label class="dz-sw"><span>Tampilkan sebagai daftar panjang</span><input type="checkbox" checked=${atur.daftar} onChange=${e => ubahAtur({ daftar: e.target.checked })} /></label>` : null}
    </${Sheet}>`;
  if (iTunggal != null || (!atur.daftar && !asmaul)) {
    const urut = k === "arbain" && iTunggal != null ? semuaBacaan(d).filter(y => y.k === "arbain") : isi.map((it, j) => ({ k, s, i: j, it }));
    let awal = iTunggal != null ? urut.findIndex(y => y.s === s && y.i === Number(iTunggal)) : urut.findIndex(y => (hit[y.i] || 0) < (y.it.ulang || 1));
    return html`<${Fokus} key=${set.kunci + "|" + iTunggal} x=${x} set=${set} urut=${urut} awal=${Math.max(0, awal)} atur=${atur} k=${k} s=${s} kanan=${tombolAtur} lembar=${lembarAtur} />`;
  }
  const selesai = isi.filter((it, i) => (hit[i] || 0) >= (it.ulang || 1)).length, semua = x.selesai.includes(set.kunci);
  const tandaiSemua = () => { tulis({ selesai: [...new Set([...x.selesai, set.kunci])] }); getar([30, 40, 30]); toast(`Alhamdulillah, ${set.judul} sudah dibaca hari ini`); };
  const hitung = (i, ulang) => {
    const h = Object.assign({}, hit), n = h[i] || 0;
    if (n >= ulang) { h[i] = 0; tulis({ hit: Object.assign({}, x.hit, { [set.kunci]: h }) }); return; } // ketuk lagi = ulang dari awal
    h[i] = n + 1; const beres = h[i] >= ulang; getar(beres ? [25, 40, 25] : 12);
    const p = { hit: Object.assign({}, x.hit, { [set.kunci]: h }) };
    if (beres && isi.every((it, j) => (h[j] || 0) >= (it.ulang || 1)) && !x.selesai.includes(set.kunci)) { p.selesai = [...x.selesai, set.kunci]; toast(`Alhamdulillah, ${set.judul} selesai`); }
    tulis(p);
  };
  return html`<div class="qr dz dz-baca" style=${`--dz-uk:${atur.uk}px`}>
    <${Kepala} judul=${set.judul} kanan=${tombolAtur} />
    ${!asmaul ? html`<div class="dz-prog"><span><i style=${`width:${isi.length ? (semua ? 100 : selesai / isi.length * 100) : 0}%`}></i></span><small>${semua ? "Sudah dibaca hari ini" : `${selesai} dari ${isi.length} bacaan`}</small></div>` : null}
    ${set.sub ? html`<p class="dz-ket">${set.sub.ket}</p>` : null}
    <div class=${asmaul ? "dz-ah-list" : "dz-list"}>${isi.map((it, i) => html`<${Bacaan} key=${i} it=${it} i=${i} atur=${atur} hit=${hit[i]} onHitung=${hitung} asmaul=${asmaul} />`)}</div>
    <div class="dz-kaki">
      ${!semua ? html`<button type="button" class="dz-selesai" onClick=${tandaiSemua}>Tandai semua sudah dibaca</button>` : html`<p class="dz-oke">✓ ${set.judul} sudah dibaca hari ini</p>`}
      ${set.ko.rujuk ? html`<p class="dz-rujuk">${set.ko.rujuk}</p>` : null}
      ${k === "matsurat" ? html`<p class="dz-rujuk">Al-Ma'tsurat susunan Imam Hasan Al-Banna. Rujukan: <a href="https://almatsurat.com/" target="_blank" rel="noopener">almatsurat.com</a>. Ayat & terjemah: Al-Qur'an Kemenag.</p>` : null}
    </div>
    ${lembarAtur}
  </div>`;
}

// ---------- tasbih digital (polos: hanya penghitung) ----------
const TKUNCI = "mq:tasbih";
const bacaT = () => { const d = { n: 0, t: 33, total: 0, suara: true, getar: true }; try { return Object.assign(d, JSON.parse(localStorage.getItem(TKUNCI) || "{}")); } catch (e) { return d; } };
// bunyi "tik" pendek dibuat langsung oleh HP (tanpa berkas suara); bunyi lebih panjang saat target tercapai
let _ac = null;
function bunyi(capai) {
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === "suspended") _ac.resume();
    const t0 = _ac.currentTime, nada = (f, mulai, lama, kuat) => { const o = _ac.createOscillator(), g = _ac.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + mulai); g.gain.exponentialRampToValueAtTime(kuat, t0 + mulai + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + mulai + lama);
      o.connect(g).connect(_ac.destination); o.start(t0 + mulai); o.stop(t0 + mulai + lama + 0.02); };
    if (capai) { nada(880, 0, 0.18, 0.25); nada(1320, 0.16, 0.32, 0.22); } else nada(1500, 0, 0.05, 0.18);
  } catch (e) { }
}
export function Tasbih() {
  useApp();
  const [t, setT] = useState(bacaT), [pop, setPop] = useState(0);
  const simpan = p => { const n = Object.assign({}, t, p); setT(n); try { localStorage.setItem(TKUNCI, JSON.stringify(n)); } catch (e) { } };
  const ketuk = () => { const n = t.n + 1, capai = t.t && n % t.t === 0; if (t.getar) getar(capai ? [40, 60, 40] : 12); if (t.suara) bunyi(capai); setPop(v => v + 1); simpan({ n, total: t.total + 1 }); };
  const bisaGetar = typeof navigator !== "undefined" && "vibrate" in navigator;
  const putaran = t.t ? Math.floor(t.n / t.t) : 0, sisa = t.t ? t.n % t.t : t.n;
  return html`<div class="qr dz tb">
    <${Kepala} judul="Tasbih Digital" kanan=${html`<button type="button" class="qr-ib" aria-label="Ulang dari nol" onClick=${() => simpan({ n: 0, total: 0 })}><${Icon} n="repeat" s=${22} /></button>`} />
    <div class="tb-isi">
      <button type="button" class="tb-bulat" key=${pop} onClick=${ketuk} aria-label="Hitung"><${Lingkar} isi=${t.t ? sisa : t.n % 33} m=${33} r=${2.2} /><b>${t.t ? sisa : t.n}</b><small>${t.t ? `dari ${t.t}` : "ketuk untuk menghitung"}</small></button>
      <p class="tb-put">${t.t && putaran ? `Putaran ke-${putaran + 1} · ${t.n} kali` : t.n ? `${t.n} kali` : "Ketuk lingkaran untuk menghitung"}</p>
      <div class="tb-target" role="group" aria-label="Target">${[33, 99, 100, 0].map(v => html`<button type="button" class=${t.t === v ? "on" : ""} onClick=${() => simpan({ t: v, n: 0 })}>${v || "Bebas"}</button>`)}</div>
      <div class="tb-opsi" role="group" aria-label="Suara dan getar">
        <button type="button" class=${t.suara ? "on" : ""} aria-pressed=${t.suara} onClick=${() => simpan({ suara: !t.suara })}><span aria-hidden="true">${t.suara ? "🔊" : "🔇"}</span> Suara ${t.suara ? "hidup" : "mati"}</button>
        <button type="button" class=${t.getar ? "on" : ""} aria-pressed=${t.getar} onClick=${() => { simpan({ getar: !t.getar }); if (!t.getar) getar(30); }}><span aria-hidden="true">📳</span> Getar ${t.getar ? "hidup" : "mati"}</button>
      </div>
      ${t.getar && !bisaGetar ? html`<p class="tb-catat">HP ini tidak mendukung getar dari aplikasi web (iPhone). Suara tetap bisa dipakai.</p>` : null}
      <p class="tb-total">Total semua hitungan: ${t.total}</p>
    </div>
  </div>`;
}
