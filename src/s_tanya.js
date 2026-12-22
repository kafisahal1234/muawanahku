// v8.59 Layar Tanya Kitab: bertanya bebas (ketik/bicara), dijawab AI dari kitab di aplikasi lengkap dengan rujukan & teks Arabnya.
// Layar: tanyaKitab {q, t}. Percakapan tetap berjalan walau layar ditinggal membuka kitab, disimpan di HP per akun (mq:tk-chat:<akun>).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm } from "./ui.js";
import { toast, uid } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js";
import { muatKitab, kitabSiap, isiKitab } from "./kitab_baca.js";
import { layarLebar } from "./common.js";
import { siapkanHurufKitab } from "./huruf_kitab.js";
import { JejakKitab, catatJejak, ringkasJejak, pengalir, gerakDiam } from "./jejak_kitab.js"; // v8.70
import { muatDzikir } from "./dzikir.js";
import { muatTerjemah, muatTafsir, pasangHuruf } from "./quran.js";
import { ngobrolAI, aiKitab, siapkanAI, sisaJatah, pakaiJatah } from "./ai.js";
import { TeksAI, teksPolos } from "./s_ai.js";
import { kirimUmpan, UmpanTurun } from "./s_pengetahuan.js";
import { susunBertahap, tanyaKitabAI, jawabLokal, jawabanTetap, sapaan, buangRujukan, labelSumber, cariBank, kataDicari } from "./tanya_kitab.js";
import { MASALAH, masalahFq } from "./fiqih_peta.js";
import { PilihSoal, BarisSoal, KotakTanya, Soal, Jawab, useSaran } from "./tanya_bagian.js"; // v8.61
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
    const [, dzikir, terjemah] = await Promise.all([muatKitab(), muatDzikir().catch(() => null), muatTerjemah().catch(() => null)]);
    if (!kitabSiap("safinah")) throw new Error("Kitab belum bisa dimuat. Periksa internet lalu coba lagi.");
    _isi = { kitab: isiKitab(), dzikir }; const ix = await susunBertahap({ ..._isi, terjemah });
    if (dzikir && terjemah && kitabSiap("riyadh")) _bank = ix; // belum lengkap → disusun lagi lain kali
    return ix;
  })().finally(() => { _janji = null; }));
}

// ---------- percakapan (di luar layar, agar tidak putus saat membuka kitab) ----------
// jejak = yang sedang dicari & dibaca (JejakKitab); segarId = jawaban yang baru saja jadi (bagiannya muncul berurutan)
const C = { akun: "", id: null, msgs: [], sibuk: false, tahap: "", stop: false, ke: 0, jejak: null, segarId: "" };
const jejakBaru = kata => ({ mulai: Date.now(), kata: kata || [], dapat: [] });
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
async function kirimTanya(teks, bank) {
  const t = String(teks || "").trim().slice(0, 1200); if (!t || C.sibuk) return;
  cekAkun(); const giliran = ++C.ke, masih = () => giliran === C.ke;
  if (!C.id) C.id = uid("t");
  C.jejak = jejakBaru(kataDicari(t)); const jejak = o => { if (masih()) { C.jejak = catatJejak(C.jejak, o); segar(); } };
  const lama = C.msgs.filter(m => !m.err).map(m => ({ r: m.r, t: m.t })), idA = uid("m"), sp = bank ? null : sapaan(t), pakaiAI = !bank && !sp && aiKitab() && !luring() && sisaJatah() > 0;
  Object.assign(C, { stop: false, sibuk: true, tahap: "Mencari di kitab…", msgs: [...C.msgs, { id: uid("m"), r: "u", t }, { id: idA, r: "a", t: "", alir: 1 }] }); segar();
  const isi = o => { C.msgs = C.msgs.map(m => (m.id === idA ? { ...m, ...o } : m)); segar(); };
  let hasil;
  if (sp) { await tunggu(gerakDiam() ? 0 : 350); if (!masih()) return; C.sibuk = false; C.tahap = ""; C.jejak = null; isi({ ...sp, alir: undefined }); return simpan(); } // sapaan & terima kasih: tidak perlu mencari di kitab
  try {
    const ix = await siapkanBank(); if (!masih()) return;
    if (!pakaiAI) jejak({ dapat: bank && masalahFq(bank) ? jawabanTetap(ix, masalahFq(bank), _isi).sumber : cariBank(ix, t, { maks: 6 }).map(x => x.d) });
    let sebab = bank ? "" : !aiKitab() ? "Jawaban AI belum tersedia di sini." : luring() ? "Sedang tanpa sinyal." : sisaJatah() <= 0 ? "Jatah jawaban AI hari ini sudah habis." : "";
    if (pakaiAI) {
      try {
        C.tahap = "Membaca kitab…"; segar();
        const alir = pengalir(s => { if (masih()) isi({ t: s }); }, C.jejak.mulai + (gerakDiam() ? 0 : 900));
        const h = await tanyaKitabAI({ ix, tanya: t, riwayat: lama, ngobrol: ngobrolAI, muatTafsir, berhenti: () => C.stop || !masih(), onTahap: s => { if (masih()) { C.tahap = s; segar(); } }, onJejak: o => { if (o.cari) alir.isi(""); jejak(o); }, onTeks: s => { if (masih()) alir.isi(s); } }).catch(e => { alir.henti(); throw e; });
        if (C.stop || !masih()) alir.henti(); else await alir.habis();
        if (!masih()) return;
        if (C.stop) hasil = { ...h, t: h.t || "_Jawaban dihentikan._", status: h.t ? h.status : "henti", henti: 1 };
        else if (h.t) hasil = h; else throw new Error("kosong");
        pakaiJatah();
      } catch (e) { if (!masih()) return; if (C.stop) hasil = { t: "_Jawaban dihentikan._", status: "henti", sumber: [], lanjut: [], henti: 1 }; else { sebab = bolehKelolaBuku() && e && e.asli ? "Jawaban AI belum bisa dipakai. " + e.message.replace(/[^.!?]$/, "$&.") : "Jawaban AI sedang tidak tersedia."; if (e && e.asli) catatGalat(e.asli, { layar: "tanyaKitab" }); } }
    }
    if (!hasil) { const m = bank && masalahFq(bank), lalu = [...lama].reverse().find(x => x.r === "u"); hasil = m ? jawabanTetap(ix, m, _isi) : jawabLokal(ix, t, _isi);
      if (!m && lalu && !hasil.bank && !sapaan(lalu.t)) { const h = jawabLokal(ix, lalu.t + " " + t, _isi); if (h.status === "langsung" && (!h.kira || SAMBUNG.test(t))) hasil = h; } // "kalau perempuan bagaimana?" → digabung dengan pertanyaan sebelumnya
      hasil = { ...hasil, sebab };
      // kitabnya sempat terlihat dibaca; jawaban dari HP sebenarnya sudah jadi, jadi cukup sebentar
      const sisa = gerakDiam() || document.hidden ? 0 : C.jejak.mulai + (m ? 950 : 1500) - Date.now(); if (sisa > 0) await tunggu(sisa); if (!masih()) return; }
  } catch (e) { if (!masih()) return; hasil = { t: (e && e.message) || "Kitab belum bisa dibuka. Coba lagi.", err: 1, sumber: [], lanjut: [] }; }
  const baca = !bank && !hasil.err ? ringkasJejak(C.jejak) : null;
  C.sibuk = false; C.tahap = ""; C.jejak = null; C.segarId = idA; isi({ ...hasil, alir: undefined, ...(baca ? { baca } : {}) }); simpan();
  setTimeout(() => { if (C.segarId === idA) C.segarId = ""; }, 1600);
}
export const tanyakan = (q, bank) => nav.go("tanyaKitab", q ? { q, bank, t: Date.now() } : {});
// melanjutkan dari halaman soal: soal & jawabannya ikut jadi awal percakapan, jadi pertanyaan berikutnya nyambung
export const lanjutTanya = (id, q) => nav.go("tanyaKitab", { q, dari: id, t: Date.now() });
async function mulaiDari(id, q) {
  baru(); cekAkun(); const giliran = C.ke, m = masalahFq(id), idA = uid("m"); if (!m) return kirimTanya(q);
  Object.assign(C, { sibuk: true, tahap: "Membuka kitab…", jejak: jejakBaru(kataDicari(m.t)), msgs: [{ id: uid("m"), r: "u", t: m.t }, { id: idA, r: "a", t: "", alir: 1 }] }); segar();
  try { const ix = await siapkanBank(); if (giliran !== C.ke) return; C.msgs = C.msgs.map(x => (x.id === idA ? { ...x, ...jawabanTetap(ix, m, _isi), alir: undefined } : x)); }
  catch (e) { if (giliran !== C.ke) return; C.msgs = []; }
  C.sibuk = false; kirimTanya(q);
}
// pilihan soal tidak ada yang cocok: tampilkan kalimat kitab yang paling dekat
async function cariKutipan(m, tanya) { const ix = await siapkanBank().catch(() => null); if (!ix || C.sibuk) return; C.segarId = m.id; C.msgs = C.msgs.map(x => (x.id === m.id ? { ...x, ...jawabLokal(ix, tanya, _isi, { kutip: 1 }), kutip: 0 } : x)); simpan(); segar(); }
let _ditanya = 0;

// ---------- tampilan ----------
const STATUS = { langsung: ["check", "Dibahas di kitab"], penerapan: ["bookopen", "Penerapan dari kaidah kitab"], "tidak-ada": ["info", "Belum dibahas di kitab aplikasi"], "tanpa-rujukan": ["info", "Tanpa rujukan kitab, pastikan ke ustadz"], kutipan: ["book", "Kutipan kitab terdekat"], pilihan: ["list", "Pilih yang dimaksud"] };
const bukaSumber = s => nav.go(s.buka[0], s.buka[1]);
const teksBagi = (tanya, m) => `${tanya}\n\n${teksPolos(buangRujukan(m.t))}${m.sumber.length ? "\n\nRujukan:\n" + m.sumber.map((s, i) => `${i + 1}. ${labelSumber(s)}`).join("\n") : ""}\n\nTanya Kitab, MuawanahQu`;
async function salin(t) { try { await navigator.clipboard.writeText(t); toast("Jawaban disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } }
async function bagi(t) { try { if (navigator.share) return await navigator.share({ text: t }); } catch (e) { if (e && e.name === "AbortError") return; } salin(t); }

function IsiSumber({ s, penuh }) {
  return html`${s.ar ? html`<p class="tk-ar" dir="rtl">${s.ar}</p>` : null}${s.latin ? html`<p class="tk-latin">${s.latin}</p>` : null}
    ${penuh || s.arti || s.jn === "doa" ? html`<p class=${"tk-tr" + (penuh ? "" : " pendek")}>${(s.asal && s.asal.tr) || s.arti || s.tr}</p>` : html`<p class="tk-tr pendek">${(s.asal && s.asal.tr) || s.tr}</p>`}`;
}
const ketBaca = b => (b ? `Dibaca ${b.n} bagian dari ${b.k} ${b.kt ? "kitab" : "sumber"}` : "");
function Jawaban({ m, tanya, akhir, lebar, onUmpan, onRujuk }) {
  if (m.err) return html`<div class="tk-j galat"><p>${m.t}</p><button type="button" class="fq-btn2" onClick=${() => { C.msgs = C.msgs.slice(0, -2); kirimTanya(tanya); }}>Coba lagi</button></div>`;
  const st = STATUS[m.status], utama = (m.sumber || []).find(s => s.ar), rujuk = n => (m.sumber || [])[n - 1] ? html`<button type="button" class="tk-no" aria-label=${"Rujukan " + n + ": " + labelSumber(m.sumber[n - 1])} onClick=${() => onRujuk(m.sumber[n - 1])}>${n}</button>` : m.alir ? html`<span class="tk-no">${n}</span>` : null;
  const lewat = m.status === "tidak-ada" || m.status === "umum" || m.status === "sapa" || m.status === "pilihan" || m.henti;
  return html`<article class=${"tk-j" + (m.id === C.segarId ? (m.lokal ? " baru" : " susul") : "")} aria-busy=${!!m.alir}>
    ${m.alir ? html`<p class="tk-st menulis"><i aria-hidden="true"></i>${/…$/.test(C.tahap) && C.tahap !== "Membaca kitab…" ? C.tahap : "Menulis jawaban…"}</p>` : st ? html`<p class=${"tk-st s-" + m.status}><${Icon} n=${st[0]} s=${14} w=${2.4} />${st[1]}</p>` : null}
    ${m.lokal && m.sebab && m.status !== "pilihan" ? html`<p class="tk-lokal">${m.sebab} ${m.bank ? "Jawaban ini dari bank tanya jawab pondok." : m.status !== "kutipan" ? "" : "Ini kutipan yang paling dekat, belum dirangkum. Cocokkan dengan kitabnya."}</p>` : null}
    ${m.kira ? html`<p class="tk-kira">Dipahami sebagai: <b>${m.kira}</b></p>` : null}
    <${TeksAI} t=${m.t} rujuk=${rujuk} />
    ${m.alir ? null : html`
      ${utama && !lewat && !(lebar && akhir) ? html`<section class="tk-kitab"><header><b>Teks kitabnya</b><small>${utama.asal ? utama.asal.l : labelSumber(utama)}</small></header><${IsiSumber} s=${utama} />
        <button type="button" class="tk-buka" onClick=${() => bukaSumber(utama)}><${Icon} n="bookopen" s=${16} />${utama.jn === "masalah" ? "Baca pembahasannya" : utama.jn === "quran" ? "Baca tafsirnya" : utama.jn === "doa" ? "Buka doanya" : "Baca di kitab"}</button></section>` : null}
      ${(m.sumber || []).length ? html`<div class="tk-ruj"><b>Rujukan</b>${m.baca ? html`<small>${ketBaca(m.baca)}</small>` : null}<ol>${m.sumber.map((s, i) => html`<li><button type="button" onClick=${() => onRujuk(s)}><span class="tk-no" aria-hidden="true">${i + 1}</span><span><b>${s.sb}</b><small>${s.jd}</small></span><${Icon} n="right" s=${15} /></button></li>`)}</ol></div>` : null}
      ${m.status === "pilihan" && akhir ? html`<div class="tk-pilih">${m.lanjut.map(q => { const p = soalPas(q); return html`<${BarisSoal} m=${p || { t: q }} onPilih=${() => kirimTanya(q, p && p.id)} />`; })}${m.kutip ? html`<button type="button" class="tk-cari" onClick=${() => cariKutipan(m, tanya)}><${Icon} n="search" s=${16} />Bukan itu, cari di isi kitab</button>` : null}</div>` : null}
      ${m.status === "pilihan" || m.status === "sapa" ? null : html`<div class="tk-aksi"><button type="button" onClick=${() => salin(teksBagi(tanya, m))}><${Icon} n="copy" s=${16} />Salin</button><button type="button" onClick=${() => bagi(teksBagi(tanya, m))}><${Icon} n="share" s=${16} />Bagikan</button>
        ${(m.lokal && !m.bank) || m.henti ? null : html`<span class="tk-um"><button type="button" class=${m.umpan === "naik" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban membantu" onClick=${() => onUmpan(m, "naik")}><${Icon} n="jempol" s=${17} /></button><button type="button" class=${m.umpan === "turun" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban kurang tepat" onClick=${() => onUmpan(m, "turun")}><${Icon} n="jempolTurun" s=${17} /></button></span>`}</div>`}
      ${akhir && m.status !== "pilihan" && (m.lanjut || []).length ? html`<div class="tk-lanjut"><b>${m.status === "kutipan" || m.status === "tidak-ada" ? "Mungkin maksud Anda" : m.kira ? "Atau yang ini?" : "Lanjut bertanya"}</b>${m.lanjut.map(q => { const p = soalPas(q); return html`<${BarisSoal} m=${p || { t: q }} onPilih=${() => kirimTanya(q, p && p.id)} />`; })}</div>` : null}`}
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
  const [, gambar] = useState(0), [ketik, setKetik] = useState(""), [riw, setRiw] = useState(false), [ruj, setRuj] = useState(null), [turun, setTurun] = useState(null), [ul, setUl] = useState(0);
  const akhirU = useRef(null), nU = C.msgs.filter(m => m.r === "u").length, awalU = useRef(nU);
  const tamu = !nav.user || nav.user.kind === "tamu", ai = aiKitab(), sisa = sisaJatah();
  useEffect(() => { const f = () => gambar(x => x + 1); pendengar.add(f); pasangHuruf(); siapkanHurufKitab("naskh"); if (!tamu) { if (ai) siapkanAI(); siapkanBank().catch(() => { }); }
    return () => { pendengar.delete(f); }; }, []);
  useEffect(() => { if (q0 && t0 && t0 !== _ditanya && !tamu) { _ditanya = t0; if (dari) mulaiDari(dari, q0); else { baru(); kirimTanya(q0, bank0); } } }, [t0]);
  // pertanyaan baru naik ke atas layar, jawaban terbaca dari awal (layar tidak mengejar teks yang mengalir)
  useEffect(() => { if (nU > awalU.current && akhirU.current) akhirU.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); if (nU !== awalU.current) setRuj(null); awalU.current = nU; }, [nU]);
  const saran = useSaran(ketik, 3), pilih = m => { setKetik(""); setUl(x => x + 1); kirimTanya(m.t, m.id); }; // memilih saran mengosongkan kotak tulis
  const tandai = (m, n) => { C.msgs = C.msgs.map(x => (x.id === m.id ? { ...x, umpan: n } : x)); simpan(); segar(); };
  const tanyaUntuk = i => { for (let j = i - 1; j >= 0; j--) if (C.msgs[j].r === "u") return C.msgs[j].t; return ""; };
  const lapor = (m, o) => Promise.resolve(kirimUmpan({ tanya: "[Tanya Kitab] " + tanyaUntuk(C.msgs.findIndex(x => x.id === m.id)), jawab: buangRujukan(m.t), ...o })).catch(() => { });
  const umpan = (m, n) => { if (n === "turun") return setTurun(m); tandai(m, "naik"); lapor(m, { nilai: "naik" }); toast("Terima kasih atas masukannya"); };
  if (tamu) return html`<div class="tja fq tk"><${Kepala} judul="Tanya Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Tanya Kitab khusus akun pondok. Masuk dengan akun ustadz atau wali.</span></div></div></div>`;
  const kosong = !C.msgs.length, kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class="tja-ib kecil" aria-label="Pertanyaan saya" onClick=${() => setRiw(true)}><${Icon} n="clock" s=${19} /></button>
    ${kosong ? null : html`<button type="button" class="tja-ib kecil" aria-label="Pertanyaan baru" onClick=${baru}><${Icon} n="newchat" s=${19} /></button>`}</span>`;
  const iu = C.msgs.map(m => m.r).lastIndexOf("u"), dua = !kosong && layarLebar(), mA = C.msgs[C.msgs.length - 1], sumberA = (mA && !mA.alir && mA.sumber) || [], jj = C.jejak || jejakBaru();
  const isi = html`<div class="wrap tk-isi">
      ${kosong ? html`<section class="tk-awal"><p class="tk-ayat" dir="rtl">فَسْـَٔلُوْٓا اَهْلَ الذِّكْرِ اِنْ كُنْتُمْ لَا تَعْلَمُوْنَ</p><p class="tk-ayat-tr">Bertanyalah kepada orang-orang yang mempunyai pengetahuan jika kamu tidak mengetahui. <small>QS. An-Nahl: 43</small></p>
        <${PilihSoal} n=${5} onPilih=${pilih} /></section>`
      : html`<div class="tk-alur" aria-live="polite">${C.msgs.map((m, i) => m.r === "u" ? html`<h2 class="tk-q" key=${m.id} ref=${i === iu ? akhirU : null}><${Soal} /><span>${m.t}</span></h2>`
        : html`<div class=${"tk-bungkus" + (i === C.msgs.length - 1 ? " akhir" : "") + (m.alir ? (m.t ? " tulis" : " cari") : m.id === C.segarId ? " tulis" : "")} key=${m.id}><${Jawab} /><div>
          ${m.t ? html`<${Jawaban} m=${m} tanya=${tanyaUntuk(i)} akhir=${i === C.msgs.length - 1} lebar=${dua} onUmpan=${umpan} onRujuk=${setRuj} />` : m.alir ? html`<${JejakKitab} j=${jj} tahap=${C.tahap} tanpaBuku=${dua} />` : null}</div></div>`)}</div>`}
    </div>`;
  const dok = html`<div class="chat-dock tk-dock">${saran.length ? html`<div class="tq-saran">${saran.map(m => html`<${BarisSoal} key=${m.id} m=${m} onPilih=${pilih} />`)}</div>` : null}
      <${KotakTanya} key=${ul} sibuk=${C.sibuk} onStop=${() => { C.stop = true; }} onKetik=${setKetik} onKirim=${t => { setKetik(""); kirimTanya(t); }} petunjuk=${kosong ? "Tulis pertanyaan Anda" : "Tanya lagi atau minta diperjelas"} />
      <p class="tk-jatah">${!ai ? "Dijawab dari bank tanya jawab dan kutipan kitab" : sisa ? `Sisa ${sisa} jawaban AI hari ini. Bisa keliru, pastikan ke ustadz.` : "Jatah AI hari ini habis. Pertanyaan tetap dijawab dari bank tanya jawab dan kutipan kitab."}</p></div>`;
  return html`<div class=${"tja fq tk" + (dua ? " dua" : "")}><${Kepala} judul="Tanya Kitab" sub="Dijawab dari kitab" kanan=${kanan} />
    ${dua ? html`<div class="tk-dua"><div class="tk-kiri">${isi}${dok}</div><aside class="tk-samping" aria-label="Kitab yang dirujuk">${C.sibuk ? html`<${JejakKitab} besar j=${jj} tahap=${C.tahap} />` : html`<${PanelSumber} l=${sumberA} s=${ruj || sumberA.find(x => x.ar) || sumberA[0]} pilih=${setRuj} tunggu=${!!mA && /^(pilihan|sapa)$/.test(mA.status || "")} />`}</aside></div>` : html`${isi}${dok}`}
    ${riw ? html`<${LembarRiwayat} tutup=${() => setRiw(false)} />` : null}
    <${Sheet} open=${!!ruj && !dua} title=${ruj ? ruj.sb : ""} onClose=${() => setRuj(null)}>${ruj && !dua ? html`<div class="tk-lembar"><b>${ruj.jd}</b>${ruj.sumber ? html`<small>${ruj.sumber}</small>` : null}<${IsiSumber} s=${ruj} penuh />
      <button type="button" class="fq-btn" onClick=${() => { const s = ruj; setRuj(null); setTimeout(() => bukaSumber(s), 30); }}>Baca di ${namaBuka(ruj)}</button></div>` : null}</${Sheet}>
    <${UmpanTurun} open=${!!turun} onClose=${() => setTurun(null)} onKirim=${(alasan, catatan) => { const m = turun; setTurun(null); tandai(m, "turun"); lapor(m, { nilai: "turun", alasan, catatan }); toast("Terima kasih, masukan dikirim ke pengelola"); }} />
  </div>`;
}
