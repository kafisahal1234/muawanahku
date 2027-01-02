// v8.59 Layar Tanya Kitab: bertanya bebas (ketik/bicara), dijawab AI dari kitab di aplikasi lengkap dengan rujukan & teks Arabnya.
// Layar: tanyaKitab {q, t}. Percakapan tetap berjalan walau layar ditinggal membuka kitab, disimpan di HP per akun (mq:tk-chat:<akun>).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm } from "./ui.js";
import { toast, uid } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js";
import { muatKitab, kitabSiap, isiKitab, muatTeks, teksSiap, TEKS_TANYA } from "./kitab_baca.js";
import { teksSoalPerlu } from "./bank_tanya.js";
import { layarLebar } from "./common.js";
import { siapkanHurufKitab } from "./huruf_kitab.js";
import { JejakKitab, catatJejak, ringkasJejak, pengalir, gerakDiam } from "./jejak_kitab.js"; // v8.70
import { muatDzikir } from "./dzikir.js";
import { muatTerjemah, muatTafsir, pasangHuruf } from "./quran.js";
import { ngobrolAI, aiKitab, siapkanAIKitab, sisaJatah, pakaiJatah, cekJatah, adaGratis } from "./ai.js";
import { TeksAI } from "./s_ai.js";
import { SusunJawab, TombolJawab, LembarPdf, Pengingat, PengingatAtas, WajibPaham } from "./jawab_tampil.js"; // v9.9
import { PENGINGAT } from "./pengingat.js";
import { Terkait, siapkanTerkait } from "./terkait.js";
import { kirimUmpan, UmpanTurun } from "./s_pengetahuan.js";
import { susunBertahap, susulKitab, tanyaKitabAI, jawabLokal, jawabanTetap, sapaan, buangRujukan, labelSumber, kataDicari, cariTanya, cocokTegas, cocokTepat, cocokKira } from "./tanya_kitab.js";
import { MASALAH, masalahFq, babFq } from "./fiqih_peta.js";
import { babById as babTajwid } from "./tajwid_kurikulum.js";
import { PilihSoal, BarisSoal, KotakTanya, Soal, Jawab, useSaran } from "./tanya_bagian.js"; // v8.61
import { useSuara, LembarSuara } from "./suara_tanya.js"; // v23.2
import { fmtTgl } from "./logic.js";
import { catatGalat } from "./galat.js";
import { bolehKelolaBuku } from "./buku_pdf.js"; // sebab teknis AI hanya untuk pengelola

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const akun = () => (nav.user ? nav.user.kind + ":" + nav.user.id : "x");
const kunci = () => "mq:tk-chat:" + akun();
export const riwayatTanya = () => LS.baca(kunci(), []);
const simpanRiwayat = l => { l = l.slice(0, 20); while (l.length && !LS.tulis(kunci(), l)) l = l.slice(0, -1); if (!l.length) LS.tulis(kunci(), []); };
const luring = () => typeof navigator !== "undefined" && navigator.onLine === false;

// ---------- bank ilmu (disusun sekali per pembukaan aplikasi) ----------
let _bank = null, _janji = null, _isi = null;
export function siapkanBank() {
  if (_bank) return Promise.resolve(_bank);
  return (_janji = _janji || (async () => {
    siapkanTerkait(); // tautan video & artikel ikut siap sebelum jawaban pertama tampil
    const [, dzikir, terjemah] = await Promise.all([muatKitab(), muatDzikir().catch(() => null), muatTerjemah().catch(() => null)]);
    if (!kitabSiap("safinah")) throw new Error("Kitab belum bisa dimuat. Periksa internet lalu coba lagi.");
    _isi = { kitab: isiKitab(), dzikir }; const ix = await susunBertahap({ ..._isi, terjemah });
    if (dzikir && terjemah && kitabSiap("riyadh")) { _bank = ix; susulTeks(); } // belum lengkap → disusun lagi lain kali
    return ix;
  })().finally(() => { _janji = null; }));
}

// v18.2 Nurul Yaqin dan Al-Iqna' besar: diunduh setelah bank utama siap, lalu ikut dicari. Gagal (tanpa sinyal) → dicoba lagi saat bertanya berikutnya
let _susul = null, _lengkap = false;
function susulTeks() {
  if (_susul || _lengkap || !_bank || luring()) return; const l = Object.values(TEKS_TANYA);
  _susul = Promise.all(l.map(k => muatTeks(k).catch(() => null))).then(async h => { _isi.kitab = isiKitab(); await susulKitab(_bank, { ..._isi, terjemah: null }); _lengkap = h.every(Boolean); }).catch(() => { }).finally(() => { _susul = null; });
}
// v18.2 bank tanya jawab bisa menjawab sebelum indeks pencarian selesai disusun (di HP lambat bisa puluhan detik).
// Pertanyaan yang meminta doa, ayat, atau hadits tetap menunggu indeks karena jawabannya dicari di sana.
const KOSONG = { D: [], pos: new Map(), len: new Float32Array(0), rata: 1 }, BUTUH_INDEKS = /\b(doa|do'a|dzikir|zikir|bacaan|bacaannya|niat|ayat|had[ie](ts|st|s|th)|dalil|sur(ah|at)|qs)\b/i;
async function jawabAwal(t, m) {
  if (_bank || (!m && BUTUH_INDEKS.test(t))) return null; siapkanBank().catch(() => { });
  const [, dzikir] = await Promise.all([muatKitab(), muatDzikir().catch(() => null)]); if (!kitabSiap("safinah")) return null; _isi = _isi || { kitab: isiKitab(), dzikir };
  const coba = () => (m ? jawabanTetap(KOSONG, m, _isi) : jawabLokal(KOSONG, t, _isi)); let h = coba(); const s = m || (h.bank && masalahFq(h.bank)); if (s && await tungguDalil(s)) h = coba();
  return h.status === "langsung" && h.sumber.length ? h : null;
}
// dalil soal ini ada di kitab besar yang belum terunduh: ditunggu sebentar, paling lama 6 detik
async function tungguDalil(m) { const maks = Math.max(0, Math.min(6000, C.jejak ? C.jejak.mulai + 9500 - Date.now() : 6000)); const l = teksSoalPerlu(m).filter(k => !teksSiap(k)); if (!l.length || luring()) return false; await Promise.race([Promise.all(l.map(k => muatTeks(k).catch(() => null))), tunggu(maks)]); _isi.kitab = isiKitab(); return l.some(teksSiap); }

// ---------- percakapan (di luar layar, agar tidak putus saat membuka kitab) ----------
// jejak = yang sedang dicari & dibaca (JejakKitab); segarId = jawaban yang baru saja jadi (bagiannya muncul berurutan)
const C = { akun: "", id: null, msgs: [], sibuk: false, tahap: "", stop: false, ke: 0, jejak: null, segarId: "" };
const jejakBaru = kata => ({ mulai: Date.now(), kata: kata || [], dapat: [] });
const LAMA_BUKA = 5000;
// v23.2 permintaan pemilik: jawaban AI selesai paling lama 10 detik sejak bertanya. Belum mulai menulis pada detik ke-7 → dijawab tanpa AI;
// masih menulis pada detik ke-9 → diambil sampai kalimat utuh terakhir
const AI_MULAI = 7000, AI_SELESAI = 9000;
const tunggu = ms => new Promise(r => setTimeout(r, ms));
const pendengar = new Set(); const segar = () => pendengar.forEach(f => f());
const cekAkun = () => { if (C.akun !== akun()) { C.ke++; Object.assign(C, { akun: akun(), id: null, msgs: [], sibuk: false, tahap: "", stop: false }); } };
function simpan() {
  const isi = C.msgs.filter(m => !m.alir); if (!C.id || !isi.length) return;
  simpanRiwayat([{ id: C.id, judul: (isi.find(m => m.r === "u") || {}).t || "Pertanyaan", ts: Date.now(), msgs: isi.slice(-24) }, ...riwayatTanya().filter(c => c.id !== C.id)]);
}
const baru = () => { C.stop = true; C.ke++; Object.assign(C, { id: null, msgs: [], sibuk: false, tahap: "", jejak: null }); segar(); };
export const bukaRiwayatTanya = id => { cekAkun(); bukaPercakapan(id); nav.go("tanyaKitab", {}); };
const bukaPercakapan = id => { const c = riwayatTanya().find(x => x.id === id); if (!c) return; C.stop = true; C.ke++; Object.assign(C, { id, msgs: c.msgs, sibuk: false, tahap: "", jejak: null }); segar(); };
const SAMBUNG = /^\s*(kalau|kalo|klo|bagaimana kalau|gimana kalau|terus|trus|lalu|dan|berarti|jadi|dalil|contoh)/i;
// bank = id soal di bank tanya jawab: dijawab saat itu juga dari kitabnya, tanpa memakai jatah AI
const soalPas = t => MASALAH.find(m => m.t === t);
// ganti = id jawaban "Pilih yang dimaksud": jawaban pilihan menggantikannya di bawah pertanyaan asli, tidak menambah giliran baru
const sebabTanpaAI = () => (!aiKitab() ? (nav.user && nav.user.kind === "tamu" ? "Dijawab tanpa AI." : "Jawaban AI belum tersedia di sini.") : luring() ? "Sedang tanpa sinyal." : sisaJatah() <= 0 ? "Jatah jawaban AI hari ini sudah habis." : "");
async function kirimTanya(teks, bank, ganti) {
  const t = String(teks || "").trim().slice(0, 1200); if (!t || C.sibuk) return;
  cekAkun(); const giliran = ++C.ke, masih = () => giliran === C.ke;
  if (!C.id) C.id = uid("t");
  const ig = ganti ? C.msgs.findIndex(m => m.id === ganti) : -1, dipilih = ig > 0 && ig === C.msgs.length - 1;
  C.jejak = jejakBaru(kataDicari(t)); const jejak = o => { if (masih()) { C.jejak = catatJejak(C.jejak, o); segar(); } };
  const lama = C.msgs.filter(m => !m.err && !(dipilih && m.id === ganti)).map(m => ({ r: m.r, t: m.t })), idA = uid("m"), sp = bank ? null : sapaan(t), mauAI = !bank && !sp && aiKitab() && !luring() && sisaJatah() > 0;
  Object.assign(C, { stop: false, sibuk: true, tahap: "Mencari di kitab…", msgs: dipilih ? [...C.msgs.slice(0, ig), { id: idA, r: "a", t: "", alir: 1 }] : [...C.msgs, { id: uid("m"), r: "u", t }, { id: idA, r: "a", t: "", alir: 1 }] }); segar();
  const isi = o => { C.msgs = C.msgs.map(m => (m.id === idA ? { ...m, ...o } : m)); segar(); };
  let hasil;
  if (sp) { await tunggu(gerakDiam() ? 0 : 350); if (!masih()) return; C.sibuk = false; C.tahap = ""; C.jejak = null; isi({ ...sp, alir: undefined }); return simpan(); } // sapaan & terima kasih: tidak perlu mencari di kitab
  try {
    const awal = !mauAI && (!bank || (masalahFq(bank) || {}).bank) && !lama.length ? await jawabAwal(t, bank && masalahFq(bank)) : null; if (!masih()) return;
    if (awal) { jejak({ dapat: awal.sumber.filter(x => x.ar) }); hasil = { ...awal, sebab: bank ? "" : sebabTanpaAI() }; const sisa = gerakDiam() || document.hidden ? 0 : C.jejak.mulai + LAMA_BUKA - Date.now(); if (sisa > 0) await tunggu(sisa); if (!masih()) return; }
    else {
    const [ix, sisa0] = await Promise.all([siapkanBank(), mauAI ? cekJatah() : 0]), pakaiAI = mauAI && sisa0 > 0; if (!masih()) return;
    susulTeks(); if (bank && !pakaiAI) await tungguDalil(masalahFq(bank)); if (!masih()) return;
    if (!pakaiAI && bank && masalahFq(bank)) jejak({ dapat: jawabanTetap(ix, masalahFq(bank), _isi).sumber }); // yang terbuka hanya kitab yang menjawab
    let sebab = bank ? "" : sebabTanpaAI();
    if (pakaiAI) {
      try {
        C.tahap = "Membaca kitab…"; segar();
        const alir = pengalir(s => { if (masih()) isi({ t: s }); }, C.jejak.mulai + (gerakDiam() ? 0 : 600));
        let tulis = false, lewat = false, jam; const sebagian = {};
        const batas = new Promise((ok, x) => { jam = setInterval(() => { const l = Date.now() - C.jejak.mulai; if (l < (tulis ? AI_SELESAI : AI_MULAI)) return; lewat = true; const h = tulis && sebagian.ambil && sebagian.ambil(); if (h) { alir.isi(h.t); ok({ ...h, dipotong: 1 }); } else x(new Error("AI lama")); }, 100); });
        const h = await Promise.race([batas, tanyaKitabAI({ ix, tanya: t, riwayat: lama, sebagian, ngobrol: o => ngobrolAI({ ...o, gratis: true }), muatTafsir, berhenti: () => C.stop || lewat || !masih(), onTahap: s => { if (masih() && !lewat) { C.tahap = s; segar(); } },
          onJejak: o => { if (lewat) return; if (o.cari) { alir.isi(""); tulis = false; } jejak(o); }, onTeks: s => { if (masih() && !lewat && s) { tulis = true; alir.isi(s); } } })]).catch(e => { alir.henti(); if (masih()) isi({ t: "" }); throw e; }).finally(() => clearInterval(jam));
        if (C.stop || !masih()) alir.henti(); else await alir.habis();
        if (!masih()) return;
        if (C.stop) hasil = { ...h, t: h.t || "_Jawaban dihentikan._", status: h.t ? h.status : "henti", henti: 1 };
        else if (h.t) hasil = h; else throw new Error("kosong");
        pakaiJatah();
      } catch (e) { if (!masih()) return; if (C.stop) hasil = { t: "_Jawaban dihentikan._", status: "henti", sumber: [], lanjut: [], henti: 1 }; else { sebab = e && e.message === "AI lama" ? "Jawaban AI terlalu lama, jadi dijawab langsung dari aplikasi." : bolehKelolaBuku() && e && e.asli ? "Jawaban AI belum bisa dipakai. " + e.message.replace(/[^.!?]$/, "$&.") : "Jawaban AI sedang tidak tersedia."; if (e && e.asli) catatGalat(e.asli, { layar: "tanyaKitab" }); } }
    }
    if (!hasil) { const m = bank && masalahFq(bank), lalu = [...lama].reverse().find(x => x.r === "u"); const jawab = () => { hasil = m ? jawabanTetap(ix, m, _isi) : jawabLokal(ix, t, _isi);
      if (!m && lalu && !hasil.bank && !sapaan(lalu.t)) { const h = jawabLokal(ix, lalu.t + " " + t, _isi); if (h.status === "langsung" && (!h.kira || SAMBUNG.test(t))) hasil = h; } }; // "kalau perempuan bagaimana?" → digabung dengan pertanyaan sebelumnya
      jawab(); if (!m && hasil.bank && await tungguDalil(masalahFq(hasil.bank))) jawab(); if (!masih()) return;
      if (!m) jejak({ dapat: hasil.sumber.filter(x => x.ar) }); // kitab yang menjadi jawabannya ikut terbuka
      hasil = { ...hasil, sebab };
      // v18.2 permintaan pemilik: jawaban tanpa AI terbuka 5 detik setelah bertanya, supaya kitabnya terlihat dibaca dulu; pilihan soal lebih singkat
      const sisa = gerakDiam() || document.hidden ? 0 : C.jejak.mulai + (hasil.status === "pilihan" ? 2500 : LAMA_BUKA) - Date.now(); if (sisa > 0) await tunggu(sisa); if (!masih()) return; } }
  } catch (e) { if (!masih()) return; hasil = { t: (e && e.message) || "Kitab belum bisa dibuka. Coba lagi.", err: 1, sumber: [], lanjut: [] }; }
  const baca = !bank && !hasil.err ? ringkasJejak(C.jejak) : null;
  C.sibuk = false; C.tahap = ""; C.jejak = null; C.segarId = idA; isi({ ...hasil, alir: undefined, ...(dipilih ? { kira: t } : {}), ...(baca ? { baca } : {}) }); simpan();
  setTimeout(() => { if (C.segarId === idA) C.segarId = ""; }, 1600);
}
export const tanyakan = (q, bank) => nav.go("tanyaKitab", q ? { q, bank, t: Date.now() } : {});
// melanjutkan dari halaman soal: soal & jawabannya ikut jadi awal percakapan, jadi pertanyaan berikutnya nyambung
export const lanjutTanya = (id, q) => nav.go("tanyaKitab", { q, dari: id, t: Date.now() });
async function mulaiDari(id, q) {
  baru(); cekAkun(); const giliran = C.ke, m = masalahFq(id), idA = uid("m"); if (!m) return kirimTanya(q);
  Object.assign(C, { sibuk: true, tahap: "Membuka kitab…", jejak: jejakBaru(kataDicari(m.t)), msgs: [{ id: uid("m"), r: "u", t: m.t }, { id: idA, r: "a", t: "", alir: 1 }] }); segar();
  try { const ix = await siapkanBank(); await tungguDalil(m); if (giliran !== C.ke) return; C.msgs = C.msgs.map(x => (x.id === idA ? { ...x, ...jawabanTetap(ix, m, _isi), alir: undefined } : x)); }
  catch (e) { if (giliran !== C.ke) return; C.msgs = []; }
  C.sibuk = false; kirimTanya(q);
}
// pilihan soal tidak ada yang cocok: tampilkan kalimat kitab yang paling dekat
async function cariKutipan(m, tanya) { const ix = await siapkanBank().catch(() => null); if (!ix || C.sibuk) return; C.segarId = m.id; C.msgs = C.msgs.map(x => (x.id === m.id ? { ...x, ...jawabLokal(ix, tanya, _isi, { kutip: 1 }), kutip: 0 } : x)); simpan(); segar(); }
let _ditanya = 0;

// ---------- tampilan ----------
const STATUS = { langsung: ["check", "Dibahas di kitab"], penerapan: ["bookopen", "Penerapan dari kaidah kitab"], "tidak-ada": ["info", "Belum dibahas di kitab aplikasi"], "tanpa-rujukan": ["info", "Tanpa rujukan kitab, pastikan ke ustadz"], kutipan: ["book", "Kutipan kitab terdekat"], pilihan: ["list", "Pilih yang dimaksud"] };
const bukaSumber = s => nav.go(s.buka[0], /^(maktabahBaca|kitabFasal)$/.test(s.buka[0]) ? { ...s.buka[1], pas: { ar: s.ar, tr: s.tr } } : s.buka[1]); // kutipannya diberi stabilo di kitabnya
function IsiSumber({ s, penuh }) {
  return html`${s.ar ? html`<p class="tk-ar" dir="rtl">${s.ar}</p>` : null}${s.latin ? html`<p class="tk-latin">${s.latin}</p>` : null}
    ${penuh || s.arti || s.jn === "doa" ? html`<p class=${"tk-tr" + (penuh ? "" : " pendek")}>${(s.asal && s.asal.tr) || s.arti || s.tr}</p>` : html`<p class="tk-tr pendek">${(s.asal && s.asal.tr) || s.tr}</p>`}`;
}
const ketBaca = b => (b ? `Dibaca ${b.n} bagian dari ${b.k} ${b.kt ? "kitab" : "sumber"}` : "");
// v9.9 Dalil: teks kitab, artinya, dan tempatnya, satu per satu. Yang pertama terbuka; di PC teksnya tampil di samping.
const cuplik = s => { const t = String((s.asal && s.asal.tr) || s.arti || s.tr || "").replace(/\s+/g, " ").trim(); return t.length > 90 ? t.slice(0, 90).replace(/\s+\S*$/, "") + " …" : t; };
function Dalil({ m, samping, tutup, onRujuk }) {
  const l = m.sumber || [], [bk, setBk] = useState(tutup || samping ? -1 : l.findIndex(s => s.ar)); if (!l.length) return null;
  return html`<section class="tk-dl"><header><h4>Dalil di kitab</h4>${m.baca ? html`<small>${ketBaca(m.baca)}</small>` : null}</header>${l.map((s, i) => { const on = !samping && bk === i;
    return html`<div class=${on ? "on" : ""} key=${i}><button type="button" aria-expanded=${samping ? undefined : on} onClick=${() => (samping ? onRujuk(s) : setBk(on ? -1 : i))}><span class="tk-no" aria-hidden="true">${i + 1}</span><span><b>${s.sb}</b><small>${s.jd}</small>${on || !cuplik(s) ? null : html`<em>${cuplik(s)}</em>`}</span><${Icon} n=${samping ? "right" : "down"} s=${16} /></button>
      ${on ? html`<div class="tk-dl-isi">${s.sumber ? html`<p class="tk-dl-s">${s.sumber}</p>` : null}<${IsiSumber} s=${s} penuh /><button type="button" class="tk-buka" onClick=${() => bukaSumber(s)}><${Icon} n="bookopen" s=${16} />Baca di ${namaBuka(s)}</button></div>` : null}</div>`; })}</section>`;
}
// soal di bank yang sama maksudnya dengan pertanyaan: dari situ video & artikel terkaitnya
const _idT = new Map();
function idTerkait(m, tanya) {
  if (m.bank) return m.bank; if (m.lokal || m.henti || !/^(langsung|penerapan)$/.test(m.status || "")) return "";
  if (!_idT.has(tanya)) { const l = cariTanya(tanya); _idT.set(tanya, l[0] && (cocokTegas(l[0]) || cocokTepat(l) || cocokKira(l)) ? l[0].m.id : ""); }
  return _idT.get(tanya);
}
// v23.2 dari jawaban ke menu lain yang memang membahas hal yang sama: topiknya, pelajaran tajwidnya, dan perbandingan mazhabnya
function Kaitan({ id }) {
  const m = masalahFq(id), b = m && babFq(m.bab); if (!b) return null;
  const n = MASALAH.filter(x => x.bab === m.bab && (!m.sub || x.sub === m.sub)).length, [bt, mt] = (m.tj || "").split("/"), tj = m.tj && babTajwid(bt), i = tj ? Math.max(0, tj.materi.findIndex(x => x.id === mt)) : 0;
  const l = [["layers", m.sub || b.judul, `${n} pertanyaan di topik ${b.judul}`, () => nav.go("fiqihBab", { id: b.id, sub: m.sub })],
    tj && ["bookopen", (tj.materi[i] || {}).judul || "Pelajaran Tajwid", "Pelajaran dan contohnya di Tajwid", () => nav.go("tajwidMateri", { bab: bt, i })],
    m.mazhab && ["list", "Pendapat 4 mazhab", "Perbandingan lengkap soal ini", () => nav.go("fiqihMasalah", { id: m.id })]].filter(Boolean);
  return html`<nav class="tk-kait" aria-label="Pelajari lebih jauh"><b>Pelajari lebih jauh</b>${l.map(([ic, t, ket, ke]) => html`<button type="button" key=${ic} onClick=${ke}><i aria-hidden="true"><${Icon} n=${ic} s=${18} /></i><span><b>${t}</b><small>${ket}</small></span><${Icon} n="right" s=${16} /></button>`)}</nav>`;
}
// v9.39 asal jawaban dijelaskan apa adanya: dari mana, siapa yang menyusun, dan cara melaporkan yang keliru
function AsalJawaban({ m, onLapor }) {
  const n = (m.sumber || []).length, k = new Set((m.sumber || []).map(s => s.sb)).size, [buka, setBuka] = useState(false); if (!n) return null;
  const asal = m.bank || (m.doa && m.lokal) ? "Diambil dari bank tanya jawab dan doa di aplikasi, disusun dengan bantuan AI." : m.status === "kutipan" ? "Kutipan langsung terjemah kitab, belum dirangkum." : m.lokal ? "Disusun di HP ini dari bagian kitab yang cocok, tanpa AI." : "Penjelasannya ditulis AI hanya dari bagian kitab yang dirujuk. Bisa keliru.";
  return html`<section class=${"tk-asal" + (buka ? " on" : "")}><button type="button" aria-expanded=${buka} onClick=${() => setBuka(x => !x)}><i aria-hidden="true"><${Icon} n="check" s=${14} w=${3.2} /></i><span><b>Dari mana jawaban ini?</b><small>${n} rujukan dari ${k} sumber</small></span><${Icon} n="down" s=${16} /></button>
    ${buka ? html`<ul><li><b>Penyusun</b>${asal}</li><li><b>Teks Arab dalil</b>Diambil langsung dari teks di aplikasi, bukan ditulis AI.</li><li><b>Terjemah</b>Disusun dengan bantuan AI, cocokkan dengan teks Arabnya.</li><li><b>Batasnya</b>${PENGINGAT.singkat}</li></ul>
      ${onLapor ? html`<button type="button" class="tk-asal-l" onClick=${onLapor}>Ada yang keliru? Laporkan</button>` : null}` : null}</section>`;
}
function Jawaban({ m, tanya, akhir, lebar, onUmpan, onRujuk, onPdf }) {
  if (m.err) return html`<div class="tk-j galat"><p>${m.t}</p><button type="button" class="fq-btn2" onClick=${() => { C.msgs = C.msgs.slice(0, -2); kirimTanya(tanya); }}>Coba lagi</button></div>`;
  const st = STATUS[m.status], sb = m.sumber || [], rujuk = n => sb[n - 1] ? html`<button type="button" class="tk-no" aria-label=${"Rujukan " + n + ": " + labelSumber(sb[n - 1])} onClick=${() => onRujuk(sb[n - 1])}>${n}</button>` : m.alir ? html`<span class="tk-no">${n}</span>` : null;
  const singkat = m.status === "sapa" || m.status === "pilihan" || m.henti, lewat = m.status === "tidak-ada" || m.status === "umum", doa = m.doa && sb[0] && sb[0].ar ? sb[0] : null, soal = m.bank && masalahFq(m.bank);
  const data = { tanya: m.kira || (soal && !/^### /.test(m.t) && soal.t) || tanya.charAt(0).toUpperCase() + tanya.slice(1), t: m.t, sumber: sb, kutipan: m.status === "kutipan", doa: m.doa, topik: m.doa ? "Dzikir & Doa" : soal ? (babFq(soal.bab) || {}).nama : "" };
  return html`<article class=${"tk-j" + (m.id === C.segarId ? (m.lokal ? " baru" : " susul") : "")} aria-busy=${!!m.alir}>
    ${m.alir ? html`<p class="tk-st menulis"><i aria-hidden="true"></i>${/…$/.test(C.tahap) && C.tahap !== "Membaca kitab…" ? C.tahap : "Menulis jawaban…"}</p>` : st ? html`<p class=${"tk-st s-" + m.status}><${Icon} n=${st[0]} s=${14} w=${2.4} />${st[1]}</p>` : null}
    ${m.lokal && m.sebab && !m.bank && m.status !== "pilihan" ? html`<p class="tk-lokal">${m.sebab} ${m.status !== "kutipan" ? "" : "Ini kutipan yang paling dekat, belum dirangkum. Cocokkan dengan kitabnya."}</p>` : null}
    ${m.kira ? html`<p class="tk-kira">Dipahami sebagai: <b>${m.kira}</b></p>` : null}
    ${singkat ? null : html`<${PengingatAtas} />`}
    ${singkat ? html`<${TeksAI} t=${m.t} rujuk=${rujuk} />` : html`<${SusunJawab} t=${m.t} rujuk=${rujuk} kutipan=${m.status === "kutipan"} alir=${!!m.alir} sumber=${sb} onSumber=${onRujuk} sisip=${doa ? html`<p class="tk-ar doa" dir="rtl" lang="ar">${doa.ar}</p>` : null} dalil=${sb.length ? html`<${Dalil} m=${m} samping=${lebar && akhir} tutup=${lewat || !!doa} onRujuk=${onRujuk} />` : null} />`}
    ${m.alir && !singkat ? html`<${Pengingat} />` : null}
    ${m.alir ? null : html`
      ${m.status === "pilihan" && akhir ? html`<div class="tk-pilih">${m.lanjut.map(q => { const p = soalPas(q); return html`<${BarisSoal} m=${p || { t: q }} onPilih=${() => kirimTanya(q, p && p.id, m.id)} />`; })}${m.kutip ? html`<button type="button" class="tk-cari" onClick=${() => cariKutipan(m, tanya)}><${Icon} n="search" s=${16} />Bukan itu, cari di isi kitab</button>` : null}</div>` : null}
      ${m.status === "pilihan" || m.status === "sapa" ? null : html`<div class="tk-aksi"><${TombolJawab} data=${data} onPdf=${onPdf} />
        ${(m.lokal && !m.bank) || m.henti || (nav.user && nav.user.kind === "tamu") ? null : html`<span class="tk-um"><button type="button" class=${m.umpan === "naik" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban membantu" onClick=${() => onUmpan(m, "naik")}><${Icon} n="jempol" s=${17} /></button><button type="button" class=${m.umpan === "turun" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban kurang tepat" onClick=${() => onUmpan(m, "turun")}><${Icon} n="jempolTurun" s=${17} /></button></span>`}</div>`}
      ${akhir && m.status !== "pilihan" && (m.lanjut || []).length ? html`<div class="tk-lanjut"><b>${m.status === "kutipan" || m.status === "tidak-ada" ? "Mungkin maksud Anda" : m.kira ? "Atau yang ini?" : "Lanjut bertanya"}</b>${m.lanjut.map(q => { const p = soalPas(q); return html`<${BarisSoal} m=${p || { t: q }} onPilih=${() => kirimTanya(q, p && p.id)} />`; })}</div>` : null}
      ${akhir && idTerkait(m, tanya) ? html`<${Kaitan} id=${idTerkait(m, tanya)} />` : null}
      ${singkat ? null : html`<${Pengingat} data=${data} />`}
      ${singkat ? null : html`<${AsalJawaban} m=${m} onLapor=${m.umpan || (nav.user && nav.user.kind === "tamu") || (m.lokal && !m.bank) ? null : () => onUmpan(m, "turun")} />`}
      ${m.dipotong ? html`<p class="tk-lokal">Dipersingkat supaya cepat selesai. Tanya lagi bila perlu rinciannya.</p>` : null}
      ${m.lokal && m.sebab && m.bank ? html`<p class="tk-lokal">${m.sebab} Jawaban ini dari bank tanya jawab aplikasi.</p>` : null}
      ${idTerkait(m, tanya) ? html`<${Terkait} id=${idTerkait(m, tanya)} kategori=${(masalahFq(idTerkait(m, tanya)) || {}).bab === "tajwid" ? "tajwid" : "fiqih"} />` : null}`}
  </article>`;
}
const namaBuka = s => (s.jn === "quran" ? "Terjemah & Tafsir" : s.jn === "doa" ? "Dzikir & Doa" : s.jn === "masalah" ? "Fiqih" : s.jn === "istilah" ? "menu Fiqih" : s.sb === "Pelajaran Tajwid" ? "Tajwid" : "kitab");
// PC: teks kitab yang dirujuk terbuka di samping jawabannya
function PanelSumber({ l, s, pilih, tunggu }) {
  if (!s && tunggu) return html`<div class="tk-ps kosong"><b>Kitab yang dirujuk</b><p>Teks kitabnya tampil di sini setelah pertanyaannya dijawab.</p></div>`; // sapaan & pilihan soal
  if (!s) return html`<div class="tk-ps kosong"><b>Kitab yang dirujuk</b><p>Jawaban ini tidak mengambil teks dari kitab, jadi pastikan ke ustadz.</p></div>`;
  return html`<div class="tk-ps"><b>Kitab yang dirujuk</b>
    ${l.length > 1 ? html`<div class="tk-ps-no" role="tablist" aria-label="Rujukan">${l.map((x, i) => html`<button type="button" role="tab" aria-selected=${x === s} aria-label=${"Rujukan " + (i + 1) + ": " + labelSumber(x)} onClick=${() => pilih(x)}>${i + 1}</button>`)}</div>` : null}
    <div class="tk-ps-isi" key=${s.sb + s.jd}><h3>${s.sb}</h3><p class="tk-ps-jd">${s.jd}</p>${s.sumber ? html`<p class="tk-ps-jd">${s.sumber}</p>` : null}<${IsiSumber} s=${s} penuh /></div>
    <button type="button" class="tk-buka" onClick=${() => bukaSumber(s)}><${Icon} n="bookopen" s=${16} />Baca di ${namaBuka(s)}</button></div>`;
}
function LembarRiwayat({ tutup }) {
  const [, ulang] = useState(0), [hapus, setHapus] = useState(null), l = riwayatTanya();
  const lakukan = () => { simpanRiwayat(hapus === "semua" ? [] : l.filter(c => c.id !== hapus)); if (hapus === "semua" || hapus === C.id) baru(); setHapus(null); ulang(x => x + 1); };
  return html`<${Sheet} open title="Pertanyaan saya" onClose=${tutup}>
    ${l.length ? html`<div class="tk-riw">${l.map(c => html`<div><button type="button" class=${c.id === C.id ? "on" : ""} onClick=${() => { bukaPercakapan(c.id); tutup(); }}><b>${c.judul}</b><small>${fmtTgl(new Date(c.ts + 7 * 36e5).toISOString().slice(0, 10))}</small></button>
      <button type="button" class="tk-hapus" aria-label=${"Hapus: " + c.judul} onClick=${() => setHapus(c.id)}><${Icon} n="trash" s=${17} /></button></div>`)}</div>
      <button type="button" class="fq-btn2" onClick=${() => setHapus("semua")}>Hapus semua</button>` : html`<p class="fq-kosong">Pertanyaan Anda akan tersimpan di sini, hanya di HP ini.</p>`}
    ${hapus ? html`<${Confirm} open title="Hapus pertanyaan?" text="Pertanyaan dan jawabannya dihapus dari HP ini." onYes=${lakukan} onNo=${() => setHapus(null)} />` : null}</${Sheet}>`;
}
export function TanyaKitab({ q: q0, t: t0, bank: bank0, dari } = {}) {
  useApp(); useTemaKitab(); cekAkun();
  const [, gambar] = useState(0), [ketik, setKetik] = useState(""), [riw, setRiw] = useState(false), [ruj, setRuj] = useState(null), [turun, setTurun] = useState(null), [ul, setUl] = useState(0), [pdf, setPdf] = useState(null);
  const akhirU = useRef(null), nU = C.msgs.filter(m => m.r === "u").length, awalU = useRef(nU);
  const ai = aiKitab(), sisa = sisaJatah(), suara = useSuara(), dokRef = useRef(null), [awal, setAwal] = useState("");
  useEffect(() => { const f = () => gambar(x => x + 1); pendengar.add(f); pasangHuruf(); siapkanHurufKitab("naskh"); siapkanHurufKitab("doa"); if (ai) siapkanAIKitab(); siapkanBank().catch(() => { });
    return () => { pendengar.delete(f); }; }, []);
  useEffect(() => { if (q0 && t0 && t0 !== _ditanya) { _ditanya = t0; if (dari) mulaiDari(dari, q0); else { baru(); kirimTanya(q0, bank0); } } }, [t0]);
  // pertanyaan baru naik ke atas layar, jawaban terbaca dari awal (layar tidak mengejar teks yang mengalir)
  useEffect(() => { if (nU > awalU.current && akhirU.current) akhirU.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); if (nU !== awalU.current) setRuj(null); awalU.current = nU; }, [nU]);
  const saran = useSaran(ketik, 3), pilih = m => { setKetik(""); setAwal(""); setUl(x => x + 1); kirimTanya(m.t, m.id); }; // memilih saran mengosongkan kotak tulis
  const tulisSuara = t => { setAwal(t); setKetik(t); setUl(x => x + 1); setTimeout(() => { const el = dokRef.current && dokRef.current.querySelector("textarea"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 60); };
  const tandai = (m, n) => { C.msgs = C.msgs.map(x => (x.id === m.id ? { ...x, umpan: n } : x)); simpan(); segar(); };
  const tanyaUntuk = i => { for (let j = i - 1; j >= 0; j--) if (C.msgs[j].r === "u") return C.msgs[j].t; return ""; };
  const lapor = (m, o) => Promise.resolve(kirimUmpan({ tanya: "[Tanya Kitab] " + tanyaUntuk(C.msgs.findIndex(x => x.id === m.id)), jawab: buangRujukan(m.t), ...o })).catch(() => { });
  const umpan = (m, n) => { if (n === "turun") return setTurun(m); tandai(m, "naik"); lapor(m, { nilai: "naik" }); toast("Terima kasih atas masukannya"); };
  const kosong = !C.msgs.length, kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class="tja-ib kecil" aria-label="Pertanyaan saya" onClick=${() => setRiw(true)}><${Icon} n="clock" s=${19} /></button>
    ${kosong ? null : html`<button type="button" class="tja-ib kecil" aria-label="Pertanyaan baru" onClick=${baru}><${Icon} n="newchat" s=${19} /></button>`}</span>`;
  const iu = C.msgs.map(m => m.r).lastIndexOf("u"), dua = !kosong && layarLebar(), mA = C.msgs[C.msgs.length - 1], sumberA = (mA && !mA.alir && mA.sumber) || [], jj = C.jejak || jejakBaru();
  const isi = html`<div class="wrap tk-isi">
      ${kosong ? html`<section class="tk-awal"><p class="tk-ayat" dir="rtl">فَسْـَٔلُوْٓا اَهْلَ الذِّكْرِ اِنْ كُنْتُمْ لَا تَعْلَمُوْنَ</p><p class="tk-ayat-tr">Bertanyalah kepada orang-orang yang mempunyai pengetahuan jika kamu tidak mengetahui. <small>QS. An-Nahl: 43</small></p>
        <h2>Mau tanya apa hari ini?</h2>
        <button type="button" class="tk-suara" onClick=${suara.mulai}><i aria-hidden="true"><${Icon} n="mic" s=${27} w=${2.1} /></i><span><b>Tanya dengan suara</b><small>Ketuk, lalu ucapkan pertanyaannya</small></span></button>
        <h3>Atau pilih yang sering ditanyakan</h3>
        <${PilihSoal} n=${5} putar onPilih=${pilih} />
        <${Pengingat} /></section>`
      : html`<div class="tk-alur" aria-live="polite">${C.msgs.map((m, i) => m.r === "u" ? html`<h2 class="tk-q" key=${m.id} ref=${i === iu ? akhirU : null}><${Soal} /><span>${m.t}</span></h2>`
        : html`<div class=${"tk-bungkus" + (i === C.msgs.length - 1 ? " akhir" : "") + (m.alir ? (m.t ? " tulis" : " cari") : m.id === C.segarId ? " tulis" : "")} key=${m.id}><${Jawab} /><div class="tk-isi-j">
          ${m.t ? html`<${Jawaban} m=${m} tanya=${tanyaUntuk(i)} akhir=${i === C.msgs.length - 1} lebar=${dua} onUmpan=${umpan} onRujuk=${setRuj} onPdf=${setPdf} />` : m.alir ? html`<${JejakKitab} j=${jj} tahap=${C.tahap} tanpaBuku=${dua} />` : null}</div></div>`)}</div>`}
    </div>`;
  const dok = html`<div class="chat-dock tk-dock" ref=${dokRef}>${saran.length ? html`<div class="tq-saran">${saran.map(m => html`<${BarisSoal} key=${m.id} m=${m} onPilih=${pilih} />`)}</div>` : null}
      <${KotakTanya} key=${ul} awal=${awal} sibuk=${C.sibuk} onStop=${() => { C.stop = true; }} onKetik=${v => { setKetik(v); setAwal(""); }} onKirim=${t => { setKetik(""); setAwal(""); kirimTanya(t); }} petunjuk=${kosong ? "Tulis pertanyaan Anda" : "Tanya lagi atau minta diperjelas"} />
      <p class="tk-jatah">${!ai ? "Dijawab dari bank tanya jawab dan kutipan kitab. Bukan fatwa." : sisa ? `Sisa ${sisa} jawaban AI hari ini. Bukan fatwa.` : "Jatah AI hari ini habis. Pertanyaan tetap dijawab dari bank tanya jawab dan kutipan kitab. Bukan fatwa."}${ai && adaGratis() ? " Jangan tulis nama atau data pribadi: layanan AI gratis Google dapat memakai isi pertanyaan." : ""}</p></div>`;
  return html`<div class=${"tja fq tk" + (dua ? " dua" : "")}><${Kepala} judul="Tanya Kitab" sub="Dijawab dari kitab" kanan=${kanan} />
    ${dua ? html`<div class="tk-dua"><div class="tk-kiri">${isi}${dok}</div><aside class="tk-samping" aria-label="Kitab yang dirujuk">${C.sibuk ? html`<${JejakKitab} besar j=${jj} tahap=${C.tahap} />` : html`<${PanelSumber} l=${sumberA} s=${ruj || sumberA.find(x => x.ar) || sumberA[0]} pilih=${setRuj} tunggu=${!!mA && /^(pilihan|sapa)$/.test(mA.status || "")} />`}</aside></div>` : html`${isi}${dok}`}
    ${riw ? html`<${LembarRiwayat} tutup=${() => setRiw(false)} />` : null}
    <${Sheet} open=${!!ruj && !dua} title=${ruj ? ruj.sb : ""} onClose=${() => setRuj(null)}>${ruj && !dua ? html`<div class="tk-lembar"><b>${ruj.jd}</b>${ruj.sumber ? html`<small>${ruj.sumber}</small>` : null}<${IsiSumber} s=${ruj} penuh />
      <button type="button" class="fq-btn" onClick=${() => { const s = ruj; setRuj(null); setTimeout(() => bukaSumber(s), 30); }}>Baca di ${namaBuka(ruj)}</button></div>` : null}</${Sheet}>
    <${LembarPdf} data=${pdf} tutup=${() => setPdf(null)} />
    <${WajibPaham} />
    <${LembarSuara} suara=${suara} onKirim=${t => { setKetik(""); setAwal(""); setUl(x => x + 1); kirimTanya(t); }} onTulis=${tulisSuara} />
    <${UmpanTurun} open=${!!turun} onClose=${() => setTurun(null)} onKirim=${(alasan, catatan) => { const m = turun; setTurun(null); tandai(m, "turun"); lapor(m, { nilai: "turun", alasan, catatan }); toast("Terima kasih, masukan dikirim ke pengelola"); }} />
  </div>`;
}
