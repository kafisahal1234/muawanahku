// v8.33 Menu Fiqih (keputusan pengguna 21 Des 2026): jalur utama mazhab Syafi'i (kitab pesantren: Safinah → Kasyifatus Saja, Fathul Qarib),
// kotak "Perbandingan 4 mazhab" pada masalah khilafiyah (Al-Fiqh 'ala al-Madzahib al-Arba'ah, Bidayatul Mujtahid), baris "Praktik di
// Indonesia" (NU, Muhammadiyah, MUI — hanya yang ada sumbernya), dan rujukan ke halaman KITAB ASLI (PDF cetakan lama, bebas hak cipta).
// v8.36 (permintaan pengguna: lebih ramah, informatif, muamalah, pencarian luas, penanda di kitab):
// • Beranda bergambar + pencarian luas (sinonim sehari-hari, isi jawaban, istilah, bab kitab, video).
// • Halaman masalah: jawaban singkat → 4 mazhab sekilas → penjelasan & rincian → contoh → TEKS KITAB (potongan halaman yang
//   dibahas diperbesar + teks Arab + artinya) → perbandingan → istilah → praktik di Indonesia.
// • Membuka halaman kitab dari rujukan: bagian lain digelapkan, bagian yang dibahas berbingkai kuning & diperbesar (BacaPdf sorot).
// v8.61 dirombak jadi asisten: Beranda = kotak tanya + bank soal per topik, Topik = daftar isi 16 topik (fiqih, adab, hati),
//   halaman soal = soal → jawab → langkah → contoh → dasar di kitab → soal terkait → tanya lanjutan.
// Layar: fiqih (tab Beranda · Topik · Tanya · Kitab · Tersimpan), fiqihBab {id}, fiqihMasalah {id}. Simpanan & riwayat di HP (mq:fq-*).
import { KITAB_TEKS } from "./kitab_teks.js"; // v8.97
import { babById as babTajwid } from "./tajwid_kurikulum.js";
import { useState, useEffect, useMemo } from "preact/hooks";
import { RENTANG_KASYIFAH } from "./kasyifah_peta.js";
import { html, nav, useApp, useSinyal, Icon, Sheet, Kerangka, GeserBuang } from "./ui.js";
import { toast } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { RakPdf, Lanjutkan, PenandaDaftar, normal, bukuKunci, daftarBuku } from "./buku_pdf.js";
import { BUKU } from "./buku_peta.js";
import { BAB_FQ, KELOMPOK_FQ, MASALAH, MAZHAB, babFq, masalahFq, KITAB_FQ, labelKitab, ISTILAH, SINONIM } from "./fiqih_peta.js";
import { daftarVideo, KartuV } from "./video.js";
import { Terkait } from "./terkait.js";
import { daftarArtikel } from "./artikel.js";
import { memuat, letakKata } from "./tajwid_cari.js";
import { MaktabahIsi, Sampul, daftarKitab } from "./maktabah.js";
import { BelajarHariIni, sedangDipelajari } from "./belajar_kitab.js"; // v9.23
import { keEbook } from "./rujuk_ebook.js"; // v9.39
import { TEPAT } from "./rujuk_tepat.js";
import { cariKitab, BarisFasal, muatKitab, kitabSiap, isiKitab, semuaKitabSiap, muatTeks, teksSiap } from "./kitab_baca.js";
import { KITAB, kitabById, PENGARANG } from "./maktabah_data.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js"; // v8.55
import { tanyakan, lanjutTanya, riwayatTanya, bukaRiwayatTanya } from "./s_tanya.js"; // v8.59
import { PilihSoal, BarisSoal, KotakTanya, Soal, Jawab, soalBab } from "./tanya_bagian.js"; // v8.61
import { cariTanya, cocokDekat, terkaitBank } from "./tanya_kitab.js";
import { dasarMasalah, luasMasalah, teksSoalPerlu } from "./bank_tanya.js";
import { teksSoal, judulIndo } from "./susun_jawab.js"; // v9.9 susunan jawaban, salin, WhatsApp, PDF
import { SusunJawab, TombolJawab, LembarPdf, Pengingat, PengingatAtas, WajibPaham } from "./jawab_tampil.js";
import { PENGINGAT } from "./pengingat.js";
import { muatDzikir } from "./dzikir.js";
import { layarLebar } from "./common.js";
import { siapkanHurufKitab } from "./huruf_kitab.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const simpanan = () => LS.baca("mq:fq-simpan", []);
const tersimpan = id => simpanan().includes(id);
const togSimpan = id => { const l = simpanan(), ada = l.includes(id); LS.tulis("mq:fq-simpan", ada ? l.filter(x => x !== id) : [id, ...l].slice(0, 200)); return !ada; };
const riwayat = () => LS.baca("mq:fq-riwayat", []);
const catatRiwayat = id => LS.tulis("mq:fq-riwayat", [id, ...riwayat().filter(x => x !== id)].slice(0, 30));
const warnaMz = k => (MAZHAB.find(m => m[0] === k) || [])[2] || "#0F7A4A";

// ---------- buka foto halaman kitab (hanya kitab yang belum ada bacaan teksnya) ----------
export function bukaKitab(r) {
  const b = bukuKunci(r[0]);
  if (!b) return toast("Kitab ini sedang disiapkan. Coba lagi nanti.", "err");
  nav.go("bacaPdf", { id: b.id, hal: r[1] });
}
// v9.39 rujukan dibuka di kitab versi e-book (teks), bukan foto halaman PDF lama
// id = masalahnya: letak pastinya di TEPAT, jadi bagian itu langsung diberi stabilo
export function bukaRujukan(r, id) { const e = keEbook(r); if (!e) return bukaKitab(r); const t = TEPAT[`${id}|${r[0]}|${r[1]}`], p = t ? { k: e.k, n: t[0], pas: { tepat: t[1] } } : { k: e.k, n: e.n }; nav.go("maktabahBaca", e.k.startsWith("r-") ? p : { ...p, tr: 1 }); }
const tamuKah = () => !nav.user || nav.user.kind === "tamu"; // tamu: foto cetakan asli (PDF) tidak dibuka, rujukannya tetap ditulis
const teksRujuk = r => { const e = keEbook(r); return e ? [e.sb, e.jd].filter(Boolean).join(", ") : `${(KITAB_FQ[r[0]] || {}).pendek || labelKitab(r[0])}, ${r[3] || "hal. " + r[1]}`; };
const RakIntip = ({ l, id }) => { const ada = (l || []).map(r => [r, keEbook(r)]).filter(x => x[1]); return ada.length ? html`<div class="fq-eb">${ada.map(([r, e]) => html`<button type="button" onClick=${() => bukaRujukan(r, id)} style=${`--w:${(KITAB_FQ[r[0]] || {}).warna || "#0F6B4A"}`}>
  <i aria-hidden="true"><${Icon} n="bookopen" s=${18} /></i><span><b>${e.sb}</b><small>${e.jd || "Buka bab ini"}</small></span><${Icon} n="right" s=${15} /></button>`)}</div>` : null; };


// ---------- pencarian luas ----------
const BUANG = new Set(["apa", "apakah", "bagaimana", "gimana", "hukum", "hukumnya", "yang", "dan", "di", "ke", "dari", "itu", "ini", "kah", "saat", "ketika", "dengan", "untuk", "bila", "kalau", "jika", "atau", "dalam", "pada", "ada", "tidak", "ga", "gak", "nggak", "tak", "boleh", "bolehkah", "harus", "wajib", "cara", "berapa", "kapan", "sah", "sahkah", "islam", "menurut"]);
const _sin = (() => { const m = new Map(); for (const g of SINONIM) { const gs = g.map(normal); for (const w of gs) m.set(w, [...new Set([...(m.get(w) || []), ...gs])]); } return m; })();
const varian = w => { const o = new Set([w]); for (const [k, g] of _sin) if (k === w || (w.length >= 4 && k.startsWith(w))) g.forEach(x => o.add(x)); return [...o]; };
let _idx = null;
const indeks = () => _idx && _idx.length === MASALAH.length ? _idx : (_idx = MASALAH.map(m => {
  const b = babFq(m.bab) || {}, mz = m.mazhab ? Object.values(m.mazhab).join(" ") : "";
  return { m, f: [[normal(m.t), 6], [normal([m.sub, b.judul, ...(m.alias || [])].join(" ")), 4], [normal([m.ringkas, ...(m.istilah || []).map(k => (ISTILAH[k] || [])[0])].join(" ")), 3],
    [normal([...(m.syafii || []), ...(m.rinci || []).flat(), ...(m.contoh || []), m.dalil, mz, ...(m.poin || []).map(x => x[0] + " " + x[1].join(" "))].join(" ")), 1]],
    teks: [m.ringkas, ...(m.syafii || []), ...(m.rinci || []).map(x => x.join(": ")), ...(m.contoh || [])].filter(Boolean) };
}));
function cariSemua(q) {
  const n = normal(q); if (!n || n.length < 2) return null;
  const kata = n.split(" ").filter(w => w && !BUANG.has(w)); const pakai = kata.length ? kata : n.split(" ");
  const vs = pakai.map(varian);
  const masalah = indeks().map(o => { let skor = 0, cocok = 0;
    vs.forEach(v => { let best = 0; for (const [t, w] of o.f) if (w > best && v.some(x => memuat(t, x))) best = w; if (best) { cocok++; skor += best; } });
    return { ...o, skor, cocok }; }).filter(o => o.cocok >= Math.max(1, Math.ceil(vs.length * 0.6))).sort((a, b) => b.cocok - a.cocok || b.skor - a.skor);
  const dekat = cariTanya(q, 6).filter(cocokDekat).map(x => x.m); // v8.61 yang paling dekat maksudnya didahulukan
  masalah.sort((a, b) => ((dekat.indexOf(a.m) + 1 || 99) - (dekat.indexOf(b.m) + 1 || 99)));
  dekat.filter(m => !masalah.some(o => o.m === m)).forEach(m => masalah.push({ m, teks: [m.ringkas], cocok: 1, skor: 1 }));
  // cukup yang benar-benar menjawab: yang dekat maksudnya + yang memuat semua kata; selebihnya hanya bila tidak ada
  const kuat = masalah.filter(o => dekat.includes(o.m) || vs.every(v => o.f.some(([t, w]) => w > 1 && memuat(t, v[0]))));
  if (kuat.length) masalah.splice(0, masalah.length, ...kuat);
  const semua = vs.flat();
  const istilah = Object.entries(ISTILAH).filter(([, [j]]) => semua.some(x => x.length >= 3 && memuat(normal(j), x))).slice(0, 6);
  const kitab = [];
  for (const k of ["fq-fathulqarib", "fq-kasyifah", "fq-jaziri-1", "fq-bidayah"]) for (const [t, h] of (BUKU[k] || {}).bab || []) if (vs.filter(g => g.some(x => memuat(normal(t), x))).length >= Math.ceil(vs.length * 0.6)) kitab.push([k, h, null, t]);
  const video = [...layakVideo(false), ...layakVideo(true)].filter(v => { const t = " " + normal(v.j) + " "; return vs.every(g => g.some(x => (x.length < 4 ? t.includes(" " + x + " ") : t.includes(" " + x)))); }).slice(0, 4);
  const fasal = cariKitab("safinah", vs).slice(0, 8);
  const kitabMk = KITAB.filter(m => { const t = normal([m.k, m.judul, m.kenal, m.jl, (PENGARANG[m.pg] || {}).nama, m.jenis].join(" ")); return vs.every(g => g.some(x => memuat(t, x))); }).slice(0, 6);
  return { masalah, istilah, kitab: kitab.slice(0, 8), video, vs, fasal, kitabMk };
}
function cuplik(o, vs) {
  const semua = vs.flat().filter(x => x.length >= 3).sort((a, b) => b.length - a.length);
  for (const t of o.teks) { const lt = t.toLowerCase(); for (const x of semua) { const i = letakKata(lt, x); if (i >= 0) { const a = Math.max(0, i - 50), z = Math.min(t.length, i + x.length + 70);
    return html`${a ? "…" : ""}${t.slice(a, i)}<mark>${t.slice(i, i + x.length)}</mark>${t.slice(i + x.length, z)}${z < t.length ? "…" : ""}`; } } }
  return o.m.ringkas || "";
}

// ---------- potongan tampilan ----------
const TitikMz = () => html`<span class="fq-beda" aria-hidden="true">${MAZHAB.map(z => html`<i style=${`background:${z[2]}`}></i>`)}</span>`;
function BarisMasalah({ m, cuplikan }) {
  return html`<button type="button" class="tq-b" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}><${Soal} /><span><b>${m.t}</b>${cuplikan ? html`<small>${cuplikan}</small>` : null}</span>
    ${m.beda ? html`<${TitikMz} />` : null}<${Icon} n="right" s=${16} /></button>`;
}
const bukaSoal = m => nav.go("fiqihMasalah", { id: m.id });
function VonisGrid({ m }) {
  const v = m.vonis || {}, ada = MAZHAB.filter(([k]) => v[k]);
  if (!ada.length) return null;
  return html`<div class="fq-vonis">${ada.map(([k, nama, w]) => html`<div class=${"fq-vonis-i" + (k === "syafii" ? " utama" : "")} style=${`--w:${w}`}><small>${nama}</small><b>${v[k]}</b></div>`)}</div>`;
}

// ---------- aplikasi Fiqih ----------
// v8.59 navigasi: Beranda · Fiqih (12 bab: masalah + fasal kitab) · Tanya (layar sendiri) · Kitab · Tersimpan
const TABS = [["cari", "Beranda", "home"], ["belajar", "Topik", "bookopen"], ["tanya", "Tanya", "chat"], ["kitab", "Kitab", "book"], ["saya", "Tersimpan", "bookmark2"]];
export function FiqihApp({ tab: tabAwal } = {}) {
  useApp(); useTemaKitab();
  const [tab, setTab0] = useState(() => { const v = tabAwal || LS.baca("mq:fq-tab", "cari"); return v !== "tanya" && TABS.some(t => t[0] === v) ? v : "cari"; });
  const setTab = t => { if (t === "tanya") return tanyakan(); setTab0(t); LS.tulis("mq:fq-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  const j = TABS.find(t => t[0] === tab), siap = useKitab(), lebar = layarLebar();
  useEffect(() => { const t = setTimeout(() => { siapkanHurufKitab("naskh"); muatDzikir().catch(() => { }); }, 1200); return () => clearTimeout(t); }, []); // v8.70 disiapkan lebih dulu supaya halaman jawaban & kitab tidak bergeser saat dibuka
  // PC: tab di atas isi, tidak melayang menutupi halaman
  const tabs = html`<nav class=${"tja-nav n5 fq-nav" + (lebar ? " atas" : "")} role="tablist">${TABS.map(([id, t, ic]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${(tab === id ? "on" : "") + (id === "tanya" ? " tanya" : "")} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${lebar ? 18 : 22} w=${2.1} /><span>${t}</span></button>`)}</nav>`;
  return html`<div class="tja fq">
    <${Kepala} judul=${tab === "cari" ? "Kitab" : j[1]} sub=${tab === "cari" ? "Mazhab Syafi'i" : tab === "kitab" ? "Maktabah pondok" : tab === "belajar" ? `${MASALAH.length} pertanyaan dari ${BAB_FQ.length} topik` : null} kanan=${html`<${TombolTema} />`} />
    ${lebar ? tabs : null}
    <div class="tja-isi wrap" key=${tab}>
      ${tab === "cari" ? html`<${TabBeranda} keTab=${setTab} siap=${siap} />` : tab === "belajar" ? html`<${TabBelajar} />` : tab === "kitab" ? html`<${MaktabahIsi} tanam />${tamuKah() ? null : html`<${TabKitab} />`}` : html`<${TabSaya} keTab=${setTab} />`}
    </div>
    ${lebar ? null : tabs}
  </div>`;
}

// menunggu isi kitab + bank tanya jawab (paket "kitab"); dzikir hanya bila ada dasar dari Al-Arba'in
function useKitab() { // salah satu paket gagal (tanpa sinyal) → pakai yang ada, dicoba lagi saat sinyal kembali
  const sinyal = useSinyal(), [coba, setCoba] = useState(0);
  useEffect(() => { let on = 1; if (!semuaKitabSiap()) muatKitab().then(() => on && setCoba(x => x + 1)); return () => { on = 0; }; }, [sinyal]);
  return semuaKitabSiap() || (coba > 0 && !!kitabSiap("safinah"));
}
const rwMk = () => LS.baca("mq:mk-akhir", []).filter(x => kitabById(x.k));
const siapBaca = () => daftarKitab().filter(m => m.src === "paket" || m.src === "arbain" || m.src === "teks");
function TabBeranda({ keTab, siap }) {
  const [q, setQ] = useState(""), [istilah, setIstilah] = useState(null);
  const [cari, setCari] = useState(""); useEffect(() => { if (!q.trim()) return setCari(""); const t = setTimeout(() => setCari(q), 130); return () => clearTimeout(t); }, [q]); // hasil dihitung setelah jari berhenti mengetik
  const hasil = useMemo(() => cariSemua(cari), [cari, siap]);
  const akhir = rwMk()[0], mAkhir = akhir && kitabById(akhir.k), rak = siapBaca(), obrol = riwayatTanya()[0];
  return html`<div class=${"tq-rumah" + (hasil ? " cari" : "")}>
    <section class="tq-buka">
      <h2>Apa yang ingin Anda tanyakan?</h2>
      <${KotakTanya} besar petunjuk="Misalnya: lupa rakaat sholat, harus bagaimana?" onKetik=${setQ} onKirim=${tanyakan} />
      ${obrol && !hasil ? html`<button type="button" class="tq-lalu" onClick=${() => bukaRiwayatTanya(obrol.id)}><${Icon} n="clock" s=${16} /><span>${obrol.judul}</span><b>Lanjutkan</b></button>` : null}
    </section>
    ${hasil ? html`<${HasilCari} h=${hasil} q=${q} bukaIstilah=${setIstilah} />` : html`
      <section class="tq-baca"><h3>Baca kitabnya</h3>
        <${BelajarHariIni} />
        ${mAkhir && !sedangDipelajari(akhir.k) ? html`<button type="button" class="tq-terus" onClick=${() => nav.go("maktabahBaca", { k: akhir.k, n: akhir.n })}><${Sampul} m=${mAkhir} /><span><small>Terakhir dibaca</small><b>${mAkhir.judul}</b><em>${akhir.j || ""}</em></span><${Icon} n="right" s=${17} /></button>` : null}
        <div class="fb-rak">${rak.map(m => html`<button type="button" onClick=${() => nav.go("maktabahKitab", { k: m.k })}><${Sampul} m=${m} /><b>${m.judul}</b></button>`)}</div>
        <button type="button" class="tq-semua" onClick=${() => keTab("kitab")}>Semua kitab<${Icon} n="right" s=${15} /></button></section>
      <section class="tq-bank"><h3>Sudah ada jawabannya</h3>
        <${PilihSoal} n=${5} onPilih=${bukaSoal} onSemua=${id => (id ? nav.go("fiqihBab", { id }) : keTab("belajar"))} /></section>`}
    <p class="bt-catat">${PENGINGAT.isi}</p>
    <${LembarIstilah} k=${istilah} tutup=${() => setIstilah(null)} />
  </div>`;
}
const CaraBaca = () => html`<div class="fq-cara"><b>Cara membaca jawaban</b>
  <p><span class="fq-cara-ic hijau"><${Icon} n="check" s=${13} w=${3} /></span>Jawaban mengikuti mazhab Syafi'i, mazhab yang diajarkan di pondok.</p>
  <p><span class="fq-cara-ic"><${TitikMz} /></span>Empat warna = Hanafi, Maliki, Syafi'i, Hanbali. Bila tampil, berarti ulama berbeda pendapat.</p>
  <p><span class="fq-cara-ic kuning"></span>Ketuk nama kitab untuk membaca babnya di versi e-book.</p></div>`;
function HasilCari({ h, q, bukaIstilah }) {
  const kosong = !h.masalah.length && !h.istilah.length && !h.video.length && !h.fasal.length && !h.kitabMk.length;
  if (kosong) return html`<div class="fq-kosong"><${Icon} n="search" s=${26} /><p>Tidak ada judul yang cocok dengan "${q.trim()}".</p>
    <p class="small">Ketuk tombol kirim agar dicarikan jawabannya di semua kitab.</p></div>`;
  // urutan: bagian yang paling cocok dulu (masalah tanya-jawab didahulukan bila sama kuat); fasal kitab hanya yang paling cocok
  const cf = h.fasal.length ? h.fasal[0].c : 0, cm = h.masalah.length ? h.masalah[0].cocok : 0, fasal = h.fasal.filter(o => o.c === cf).slice(0, 6);
  const blokFasal = fasal.length ? html`<p class="bt-label">Pembahasan di Safinatun Najah</p><div class="bt-kartu">${fasal.map(o => html`<${BarisFasal} k="safinah" o=${o} vs=${h.vs} />`)}</div>` : null;
  return html`<div class="fq-hasil">
    ${cf > cm ? blokFasal : null}
    ${h.masalah.length ? html`<p class="bt-label">Sudah ada jawabannya</p><div class="tq-l">${h.masalah.slice(0, 8).map(o => html`<${BarisMasalah} m=${o.m} cuplikan=${o.m.bank ? o.m.ringkas : cuplik(o, h.vs)} />`)}</div>` : null}
    ${cf > cm ? null : blokFasal}
    ${h.kitabMk.length ? html`<p class="bt-label">Kitab di Maktabah</p><div class="bt-kartu">${h.kitabMk.map(m => html`<button type="button" class="fb-hk" onClick=${() => nav.go("maktabahKitab", { k: m.k })}>
      <${Sampul} m=${m} /><span class="fq-baris-t"><b>${m.judul}</b><small>${[m.kenal, (PENGARANG[m.pg] || {}).nama].filter(Boolean).join(" · ")}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>` : null}
    ${h.istilah.length ? html`<p class="bt-label">Istilah</p><div class="fq-ist-l">${h.istilah.map(([k, [j]]) => html`<button type="button" onClick=${() => bukaIstilah(k)}><${Icon} n="book" s=${14} />${j}</button>`)}</div>` : null}
    ${h.video.length ? html`<p class="bt-label">Video kajian</p><div class="vd-rak fq-video">${h.video.map(v => html`<${KartuV} v=${v} />`)}</div>` : null}
  </div>`;
}
function LembarIstilah({ k, tutup }) {
  const it = k && ISTILAH[k];
  const terkait = it ? MASALAH.filter(m => (m.istilah || []).includes(k)).slice(0, 5) : [];
  return html`<${Sheet} open=${!!it} title=${it ? it[0] : ""} onClose=${tutup}>${it ? html`<div class="fq-ist-sheet"><p>${it[1]}</p>
    ${terkait.length ? html`<p class="bt-label">Dipakai di</p><div class="tq-l">${terkait.map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : null}</div>` : null}</${Sheet}>`;
}

// daftar isi (fihris): nama Arab bab di kanan seperti kitab, jumlah soal & fasal di bawah judulnya
function TabBelajar() {
  return html`<div class="tq-fihris">
    ${KELOMPOK_FQ.map(([j, l]) => html`<section key=${j}><h3>${j}</h3><div>${l.map(babFq).map(b => { const n = soalBab(b.id).length, f = nFasal(b.id);
      return html`<button type="button" key=${b.id} onClick=${() => nav.go("fiqihBab", { id: b.id })}><span><b>${b.judul}</b><small>${[n ? n + " pertanyaan" : "", f ? f + " fasal kitab" : ""].filter(Boolean).join(", ")}</small></span><i dir="rtl" lang="">${b.ar}</i></button>`; })}</div></section>`)}
    <${CaraBaca} />
  </div>`;
}
function TabKitab() {
  return html`<div>
    <${Lanjutkan} menu="fiqih" />
    <p class="bt-label">Kitab Fiqih</p>
    <div class="bt-kartu">${Object.values(KITAB_FQ).filter(m => m.k).map(m => { const t = kitabById(m.k); return html`<button type="button" class="fb-hk" key=${m.k} onClick=${() => nav.go("maktabahKitab", { k: m.k })}>
      <${Sampul} m=${t} /><span class="fq-baris-t"><b>${t.judul}</b><small>${m.peran}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>
    ${daftarBuku("fiqih").length ? html`<p class="bt-label">Kitab berupa foto</p><${RakPdf} menu="fiqih" />` : null}
    <${PenandaDaftar} menu="fiqih" />
  </div>`;
}
function TabSaya({ keTab }) {
  const [, segar] = useState(0);
  const s = simpanan().map(masalahFq).filter(Boolean), r = riwayat().map(masalahFq).filter(Boolean), t = riwayatTanya();
  return html`<div class="tq-simpanan">
    <section><h3>Jawaban tersimpan</h3>
      ${s.length ? html`<div class="tq-l">${s.map(m => html`<${GeserBuang} key=${m.id} onBuang=${() => { const lama = simpanan(); togSimpan(m.id); segar(n => n + 1); toast("Dihapus dari Tersimpan", "ok", () => { LS.tulis("mq:fq-simpan", lama); segar(n => n + 1); }); }}><${BarisMasalah} m=${m} /></${GeserBuang}>`)}</div>` : html`<p class="tq-kosong">Belum ada. Ketuk ikon simpan di halaman jawaban agar mudah dibuka lagi. <button type="button" onClick=${() => keTab("belajar")}>Lihat semua topik</button></p>`}</section>
    <section><h3>Pertanyaan saya</h3>
      ${t.length ? html`<div class="tq-l">${t.slice(0, 8).map(c => html`<button type="button" class="tq-b" onClick=${() => bukaRiwayatTanya(c.id)}><${Soal} /><span><b>${c.judul}</b></span><${Icon} n="right" s=${16} /></button>`)}</div>` : html`<p class="tq-kosong">Pertanyaan yang Anda tulis akan tersimpan di sini, hanya di HP ini. <button type="button" onClick=${() => tanyakan()}>Tulis pertanyaan</button></p>`}</section>
    ${r.length ? html`<section><h3>Terakhir dibaca</h3><div class="tq-l">${r.slice(0, 8).map(m => html`<${BarisMasalah} m=${m} />`)}</div></section>` : null}
    ${tamuKah() ? null : html`<${PenandaDaftar} menu="fiqih" />`}
  </div>`;
}

// ---------- satu bab ----------
// v8.59 fasal kitab per bab fiqih: [kitab, nama, fasal awal, fasal akhir] (nomor fasal di paket kitab)
const KSF = (b, a) => (RENTANG_KASYIFAH[b] ? [["kasyifah", "Kasyifatus Saja", a || RENTANG_KASYIFAH[b][0], RENTANG_KASYIFAH[b][1]]] : []); // v8.63: rentang syarah ikut data
const BAB_FASAL = {
  thaharah: [["safinah", "Safinatun Najah", 5, 21], ["abisyuja", "Al-Ghayah wat Taqrib", 1, 14], ["fathulqarib", "Fathul Qarib", 1, 28], ["bulugh", "Bulughul Maram", 0, 9], ...KSF("thaharah"), ["tibyan", "At-Tibyan: menyentuh mushaf", 113, 118], ["riyadh", "Riyadhus Shalihin: keutamaan wudhu", 185, 185], ["riyadh", "Riyadhus Shalihin: siwak & fitrah", 215, 215], ["ihya", "Ihya': makna bersuci & najis", 189, 198], ["ihya", "Ihya': istinja', wudhu, mandi, tayammum", 199, 208], ["ihya", "Ihya': kebersihan badan", 209, 222], ["ihya", "Ihya': khuf dan tayammum musafir", 840, 841]],
  sholat: [["safinah", "Safinatun Najah", 22, 50], ["abisyuja", "Al-Ghayah wat Taqrib", 15, 31], ["fathulqarib", "Fathul Qarib", 29, 53], ...KSF("sholat"), ["tibyan", "At-Tibyan: sujud tilawah", 61, 82], ["bulugh", "Bulughul Maram", 10, 26], ["riyadh", "Riyadhus Shalihin: keutamaan shalat", 186, 214], ["ihya", "Ihya': keutamaan shalat", 223, 231], ["ihya", "Ihya': tata cara shalat", 232, 243], ["ihya", "Ihya': khusyuk dalam shalat", 244, 264], ["ihya", "Ihya': imam dan makmum", 265, 274], ["ihya", "Ihya': shalat Jum'at", 275, 295], ["ihya", "Ihya': masalah dalam shalat", 296, 307], ["ihya", "Ihya': shalat-shalat sunnah", 308, 336], ["ihya", "Ihya': qashar, jamak, dan shalat di kendaraan", 842, 845], ["ihya", "Ihya': arah kiblat dan waktu shalat", 846, 848]], jenazah: [["safinah", "Safinatun Najah", 51, 57], ["abisyuja", "Al-Ghayah wat Taqrib", 32, 32], ["fathulqarib", "Fathul Qarib", 54, 57], ...KSF("jenazah"), ["bulugh", "Bulughul Maram", 27, 27], ["riyadh", "Riyadhus Shalihin: menjenguk & jenazah", 144, 165]],
  zakat: [["safinah", "Safinatun Najah", 58, 58], ["abisyuja", "Al-Ghayah wat Taqrib", 33, 42], ["fathulqarib", "Fathul Qarib", 58, 66], ["kasyifah", "Kasyifatus Saja", 8, 10], ...KSF("zakat"), ["bulugh", "Bulughul Maram", 28, 31], ["riyadh", "Riyadhus Shalihin: zakat", 216, 216], ["ihya", "Ihya': jenis zakat dan syaratnya", 337, 352], ["ihya", "Ihya': makna dan adab berzakat", 353, 368], ["ihya", "Ihya': penerima zakat", 369, 376], ["ihya", "Ihya': sedekah sunnah", 377, 383]], puasa: [["safinah", "Safinatun Najah", 59, 66], ["abisyuja", "Al-Ghayah wat Taqrib", 43, 44], ["fathulqarib", "Fathul Qarib", 67, 71], ["kasyifah", "Kasyifatus Saja", 11, 11], ...KSF("puasa"), ["bulugh", "Bulughul Maram", 32, 34], ["riyadh", "Riyadhus Shalihin: puasa & i'tikaf", 217, 232], ["ihya", "Ihya': hukum dan sunnah puasa", 384, 390], ["ihya", "Ihya': rahasia batin puasa", 391, 397], ["ihya", "Ihya': puasa sunnah", 398, 400]],
  haji: [["abisyuja", "Al-Ghayah wat Taqrib", 45, 47], ["fathulqarib", "Fathul Qarib", 72, 78], ["kasyifah", "Kasyifatus Saja", 12, 12], ["bulugh", "Bulughul Maram", 35, 40], ["riyadh", "Riyadhus Shalihin: haji", 233, 233], ["ihya", "Ihya': keutamaan, syarat, dan rukun haji", 401, 413], ["ihya", "Ihya': tata cara haji, umrah, dan ziarah", 414, 440], ["ihya", "Ihya': adab dan amalan batin haji", 441, 460]], muamalah: [["abisyuja", "Al-Ghayah wat Taqrib", 48, 74], ["fathulqarib", "Fathul Qarib", 79, 107], ["bulugh", "Bulughul Maram", 41, 59], ["bulugh", "Bulughul Maram: titipan", 62, 62], ["riyadh", "Riyadhus Shalihin: jual beli", 240, 240], ["riyadh", "Riyadhus Shalihin: utang & riba", 284, 287], ["ihya", "Ihya': keutamaan bekerja dan enam akad", 649, 667], ["ihya", "Ihya': adil dan ihsan dalam berdagang", 668, 685], ["ihya", "Ihya': halal, haram, dan syubhat", 686, 727], ["ihya", "Ihya': suap dan hadiah", 753, 755]], waris: [["abisyuja", "Al-Ghayah wat Taqrib", 75, 77], ["fathulqarib", "Fathul Qarib", 108, 110], ["bulugh", "Bulughul Maram", 60, 61]], nikah: [["abisyuja", "Al-Ghayah wat Taqrib", 78, 96], ["fathulqarib", "Fathul Qarib", 111, 133], ["bulugh", "Bulughul Maram", 63, 77], ["ihya", "Ihya': keutamaan, manfaat, dan bahaya menikah", 593, 613], ["ihya", "Ihya': akad dan memilih pasangan", 614, 621], ["ihya", "Ihya': hak suami dan istri", 622, 648]],
  jinayat: [["abisyuja", "Al-Ghayah wat Taqrib", 97, 112], ["fathulqarib", "Fathul Qarib", 134, 152], ["bulugh", "Bulughul Maram", 78, 90]], makanan: [["abisyuja", "Al-Ghayah wat Taqrib", 113, 117], ["fathulqarib", "Fathul Qarib", 153, 157], ["bulugh", "Bulughul Maram", 91, 94], ["riyadh", "Riyadhus Shalihin: adab makan", 100, 116]], qadha: [["abisyuja", "Al-Ghayah wat Taqrib", 118, 129], ["fathulqarib", "Fathul Qarib", 158, 170], ["bulugh", "Bulughul Maram", 95, 100], ["riyadh", "Riyadhus Shalihin: sumpah", 314, 318]],
  tajwid: [["tuhfah", "Tuhfatul Athfal", 0, 9], ["jazariyah", "Muqaddimah Al-Jazariyah", 0, 16]],
  tafsir: [["jalalain", "Tafsir Jalalain Juz 30", 0, 36]],
  adabquran: [["tibyan", "At-Tibyan Bab 1–5", 0, 30], ["tibyan", "At-Tibyan Bab 6", 31, 87], ["tibyan", "At-Tibyan Bab 7–8", 88, 107], ["tibyan", "At-Tibyan Bab 9: mushaf", 108, 120], ["tibyan", "At-Tibyan Bab 10: arti kata", 121, 125], ["riyadh", "Riyadhus Shalihin: Al-Qur'an", 180, 184], ["ihya", "Ihya': keutamaan dan adab membaca Al-Qur'an", 461, 475], ["ihya", "Ihya': amalan batin ketika membaca", 476, 485], ["ihya", "Ihya': memahami makna Al-Qur'an", 486, 490]], adabilmu: [["talim", "Ta'limul Muta'allim", 0, 48], ["ihya", "Ihya' bab 1: keutamaan ilmu", 23, 37], ["ihya", "Ihya' bab 2: ilmu wajib, terpuji, dan tercela", 38, 64], ["ihya", "Ihya' bab 3: memilih ilmu yang bermanfaat", 65, 86], ["ihya", "Ihya' bab 4: bahaya debat", 87, 105], ["ihya", "Ihya' bab 5: adab murid & guru", 0, 18], ["ihya", "Ihya' bab 6: tanda ulama akhirat", 106, 143], ["ihya", "Ihya' bab 7: akal", 144, 151], ["riyadh", "Riyadhus Shalihin: ilmu", 241, 241]], hati: [["riyadh", "Riyadhus Shalihin: akhlak & hati", 1, 83], ["ihya", "Ihya': makna dua kalimat syahadat", 152, 158], ["ihya", "Ihya': mengajarkan akidah", 159, 169], ["ihya", "Ihya': dalil-dalil akidah", 170, 180], ["ihya", "Ihya': iman dan Islam", 181, 188], ["riyadh", "Riyadhus Shalihin: adab", 84, 143], ["riyadh", "Riyadhus Shalihin: adab safar", 166, 179], ["riyadh", "Riyadhus Shalihin: dzikir & doa", 242, 253], ["ihya", "Ihya': keutamaan dzikir dan adab berdoa", 491, 511], ["ihya", "Ihya': kumpulan doa", 512, 529], ["ihya", "Ihya': wirid siang dan malam", 530, 559], ["ihya", "Ihya': shalat malam", 560, 567], ["ihya", "Ihya': adab makan dan menjamu", 568, 592], ["riyadh", "Riyadhus Shalihin: yang dilarang", 254, 369], ["riyadh", "Riyadhus Shalihin: hadits pilihan & istighfar", 370, 372], ["bulugh", "Bulughul Maram: adab & akhlak", 101, 106], ["ihya", "Ihya': persaudaraan dan memilih sahabat", 756, 769], ["ihya", "Ihya': delapan hak sahabat", 770, 783], ["ihya", "Ihya': hak sesama muslim", 784, 799], ["ihya", "Ihya': hak tetangga, kerabat, dan orang tua", 800, 805], ["ihya", "Ihya': menyendiri atau bergaul", 806, 824], ["ihya", "Ihya': adab safar", 825, 839], ["ihya", "Ihya': sama' dan wajd", 849, 899], ["ihya", "Ihya': akhlak Nabi", 900, 923], ["ihya", "Ihya': keajaiban hati", 924, 983], ["ihya", "Ihya': latihan jiwa", 984, 1026], ["ihya", "Ihya': dua syahwat", 1027, 1059], ["ihya", "Ihya': bahaya lidah", 1060, 1122], ["ihya", "Ihya': amarah, dendam, dan dengki", 1123, 1172], ["ihya", "Ihya': celaan dunia", 1173, 1210], ["ihya", "Ihya': cinta harta dan kikir", 1211, 1261], ["ihya", "Ihya': cinta kedudukan dan riya'", 1262, 1342], ["ihya", "Ihya': sombong dan ujub", 1343, 1396], ["ihya", "Ihya': tipu daya", 1397, 1445], ["ihya", "Ihya': taubat", 1446, 1526], ["ihya", "Ihya': sabar dan syukur", 1527, 1633], ["ihya", "Ihya': takut dan harap", 1634, 1692], ["ihya", "Ihya': fakir dan zuhud", 1693, 1756], ["ihya", "Ihya': tauhid dan tawakal", 1757, 1820], ["ihya", "Ihya': cinta, rindu, dan rida", 1821, 1878], ["ihya", "Ihya': niat, ikhlas, dan jujur", 1879, 1905], ["ihya", "Ihya': muraqabah dan muhasabah", 1906, 1923], ["ihya", "Ihya': tafakkur", 1924, 1947], ["ihya", "Ihya': mengingat kematian", 1948, 2008], ["ihya", "Ihya': amar ma'ruf nahi munkar", 2009, 2062]] };
// v8.97 kitab besar (teks Arab, belum diterjemah): [kitab, judul bagian/fasal di KITAB_TEKS]
const BAB_TEKS = {
  thaharah: [["r-bajuri", "Kitab Thaharah (Bersuci)"], ["r-iqna", "Kitab Thaharah (Bersuci)"], ["r-nihayah", "Fasal: Syarat Shalat, Bersuci, Wudhu, Mandi, Tayammum, dan Najis"], ["r-ianah", "Fasal: Syarat Shalat (Bersuci, Wudhu, Mandi, Najis)"], ["r-bidayah", "Kitab Thaharah: Bersuci dari Hadats"], ["r-jaziri", "Kitab Thaharah (Bersuci)"]],
  sholat: [["r-bajuri", "Kitab Shalat"], ["r-iqna", "Kitab Shalat"], ["r-nihayah", "Fasal: Tata Cara Shalat"], ["r-ianah", "Fasal: Tata Cara Shalat"], ["r-bidayah", "Kitab Shalat"], ["r-jaziri", "Kitab Shalat"]], jenazah: [["r-bajuri", "Jenazah"], ["r-iqna", "Fasal: Jenazah"], ["r-nihayah", "Fasal: Jenazah"], ["r-ianah", "Fasal: Shalat Jenazah"], ["r-bidayah", "Kitab Hukum Jenazah"], ["r-jaziri", "Jenazah: Saat Menjelang Wafat"]],
  zakat: [["r-bajuri", "Kitab Zakat"], ["r-iqna", "Kitab Zakat"], ["r-nihayah", "Bab Zakat"], ["r-ianah", "Bab Zakat"], ["r-bidayah", "Kitab Zakat"], ["r-jaziri", "Kitab Zakat"]], puasa: [["r-bajuri", "Kitab Puasa"], ["r-iqna", "Kitab Puasa"], ["r-nihayah", "Bab Puasa"], ["r-ianah", "Bab Puasa"], ["r-bidayah", "Kitab Puasa"], ["r-jaziri", "Kitab Puasa"]],
  haji: [["r-bajuri", "Kitab Haji"], ["r-iqna", "Kitab Haji"], ["r-nihayah", "Bab Haji dan Umrah"], ["r-ianah", "Bab Haji"], ["r-bidayah", "Kitab Haji"], ["r-jaziri", "Kitab Haji dan Umrah"]], muamalah: [["r-bajuri", "Kitab Jual Beli dan Muamalah"], ["r-iqna", "Kitab Jual Beli dan Muamalah"], ["r-nihayah", "Bab Jual Beli"], ["r-ianah", "Bab Jual Beli"], ["r-bidayah", "Kitab Jual Beli"], ["r-jaziri", "Kitab Jual Beli"]],
  waris: [["r-bajuri", "Kitab Waris dan Wasiat"], ["r-iqna", "Kitab Waris dan Wasiat"], ["r-nihayah", "Bab Faraidh (Waris)"], ["r-ianah", "Bab Faraidh (Waris)"], ["r-bidayah", "Kitab Faraidh (Waris)"]], nikah: [["r-bajuri", "Kitab Nikah"], ["r-iqna", "Kitab Nikah"], ["r-nihayah", "Bab Nikah"], ["r-ianah", "Bab Nikah"], ["r-bidayah", "Kitab Nikah"], ["r-jaziri", "Kitab Nikah"]],
  jinayat: [["r-bajuri", "Kitab Jinayat"], ["r-iqna", "Kitab Jinayat (Pidana)"], ["r-nihayah", "Bab Jinayah (Pidana)"], ["r-ianah", "Bab Jinayah (Pidana)"], ["r-bidayah", "Kitab Jinayat (Pidana)"]], makanan: [["r-bajuri", "Kitab Berburu, Sembelihan, dan Makanan"], ["r-iqna", "Kitab Berburu dan Sembelihan"], ["r-ianah", "Hadyu, Kurban, Aqiqah, dan Nadzar"], ["r-bidayah", "Kitab Makanan dan Minuman"], ["r-jaziri", "Kitab yang Dilarang dan yang Dibolehkan"]],
  qadha: [["r-bajuri", "Kitab Peradilan dan Kesaksian"], ["r-iqna", "Kitab Peradilan dan Kesaksian"], ["r-nihayah", "Bab Peradilan (Qadha)"], ["r-ianah", "Bab Peradilan (Qadha)"], ["r-bidayah", "Kitab Peradilan"]] };
function TeksBab({ id }) {
  const l = (BAB_TEKS[id] || []).map(([k, j]) => { const m = kitabById(k), T = KITAB_TEKS[m.teks], b = T.bagian.find(x => x[0] === j), f = b ? b[2] : (T.fasal.find(x => x[0] === j) || [])[1]; return f == null ? null : [m, j, f]; }).filter(Boolean);
  if (!l.length) return null;
  return html`<p class="bt-label">Kitab besar <small>teks Arab, tanpa terjemah</small></p><div class="fq-fasal">${l.map(([m, j, n]) => html`<section key=${m.k}><button type="button" class="fq-fasal-j" onClick=${() => nav.go("maktabahBaca", { k: m.k, n })}><${Sampul} m=${m} /><span class="fq-baris-t"><b>${m.judul}</b><small>${j}</small></span><${Icon} n="right" s=${17} /></button></section>`)}</div>`;
}
const nFasal = id => (BAB_FASAL[id] || []).reduce((a, [, , x, y]) => a + y - x + 1, 0);
function FasalBab({ id }) {
  const [, segar] = useState(0), l = BAB_FASAL[id] || [], [buka, setBuka0] = useState(l.length ? l[0][0] + l[0][2] : ""), [semua, setSemua] = useState(false), setBuka = v => { setSemua(false); setBuka0(v); };
  useEffect(() => { muatKitab().then(() => segar(x => x + 1)); setBuka(l.length ? l[0][0] + l[0][2] : ""); }, [id]);
  if (!l.length) return null;
  return html`<p class="bt-label">Fasal di kitab <small>Arab berharakat dan terjemah</small></p><div class="fq-fasal">${l.map(([k, nama, a, z]) => { const d = kitabSiap(k), kk = k + a, on = buka === kk, f = d ? d.fasal.filter(x => x.n >= a && x.n <= z) : [];
    return html`<section key=${kk}><button type="button" class="fq-fasal-j" aria-expanded=${on} onClick=${() => setBuka(on ? "" : kk)}><${Sampul} m=${kitabById(k)} /><span class="fq-baris-t"><b>${nama}</b><small>${[(kitabById(k) || {}).kenal, `${z - a + 1} fasal`].filter(Boolean).join(" · ")}</small></span><${Icon} n="chev" s=${17} /></button>
      ${on ? html`<div class="fq-fasal-l">${f.length ? (semua || f.length <= 10 ? f : f.slice(0, 7)).map(x => html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k, n: x.n, tr: 1 })}><span>${x.j}</span><${Icon} n="right" s=${15} /></button>`) : [...Array(Math.min(z - a + 1, 7))].map((_, i) => html`<div class="fq-fasal-kr" key=${"k" + i} aria-hidden="true"><i></i></div>`)}${z - a + 1 > 10 && !semua ? html`<button type="button" class="semua" onClick=${() => setSemua(true)}><span>Tampilkan semua ${z - a + 1} fasal</span></button>` : null}</div>` : null}</section>`; })}</div>`;
}
export function FiqihBab({ id, sub: subAwal }) {
  useApp(); useTemaKitab();
  const b = babFq(id), siap = useKitab(), [sub, setSub] = useState(subAwal || "");
  useEffect(() => setSub(subAwal || ""), [id]);
  if (!b) return html`<div class="tja fq"><${Kepala} judul="Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="fq-kosong"><p>Bab tidak ditemukan.</p></div></div></div>`;
  const ms = soalBab(b.id), urut = KELOMPOK_FQ.flatMap(x => x[1]), i = urut.indexOf(b.id), sblm = babFq(urut[i - 1]), ssdh = babFq(urut[i + 1]);
  const subs = [...new Set(ms.map(m => m.sub || ""))], tampil = subs.includes(sub) ? [sub] : subs;
  return html`<div class="tja fq">
    <${Kepala} judul=${b.judul} sub=${(KELOMPOK_FQ.find(x => x[1].includes(b.id)) || [])[0]} kanan=${html`<${TombolTema} />`} />
    <div class="wrap tq-bab">
      <div class="tq-bab-j"><i dir="rtl">${b.ar}</i><p>${b.ket}</p></div>
      ${subs.length > 1 ? html`<div class="tq-chip" role="tablist" aria-label="Kelompok pertanyaan">${["", ...subs].map(x => html`<button type="button" role="tab" key=${x} aria-selected=${(subs.includes(sub) ? sub : "") === x} ref=${x && x === subAwal ? el => el && !el._g && (el._g = 1, el.scrollIntoView({ block: "nearest", inline: "center" })) : undefined} onClick=${() => setSub(x)}>${x || `Semua (${ms.length})`}</button>`)}</div>` : null}
      ${!siap && ms.length < 3 ? html`<${Kerangka} n=${4} />` : tampil.map(sb => html`<section key=${sb}>${tampil.length > 1 ? html`<h3>${sb || "Lainnya"}</h3>` : null}<div class="tq-l">${ms.filter(m => (m.sub || "") === sb).map(m => html`<${BarisMasalah} key=${m.id} m=${m} cuplikan=${m.ringkas} />`)}</div></section>`)}
      <${FasalBab} id=${b.id} />
      <${TeksBab} id=${b.id} />
      ${b.syafii && b.syafii.length ? html`<p class="bt-label">Baca di e-book</p><${RakIntip} l=${b.syafii} />` : null}
      ${b.banding && b.banding.length ? html`<p class="bt-label">Perbandingan mazhab</p><${RakIntip} l=${b.banding} />` : null}
      ${b.pokok && b.pokok.length ? html`<p class="bt-label">Pokok bahasan di kitab</p><div class="bt-kartu fq-pokok">${b.pokok.map(([t, refs]) => html`<div class="fq-pokok-r"><b>${t}</b>
        <span>${refs.filter(r => keEbook(r)).map(r => html`<button type="button" onClick=${() => bukaRujukan(r)} style=${`--w:${(KITAB_FQ[r[0]] || {}).warna || "#2E8B6E"}`}>${(KITAB_FQ[r[0]] || {}).singkat || r[0]}</button>`)}</span></div>`)}</div>` : null}
      <div class="fq-nav2">${sblm ? html`<button type="button" onClick=${() => nav.replace("fiqihBab", { id: sblm.id })}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${sblm.judul}</span></button>` : html`<span></span>`}
        ${ssdh ? html`<button type="button" class="kanan" onClick=${() => nav.replace("fiqihBab", { id: ssdh.id })}><span><small>Berikutnya</small>${ssdh.judul}</span><${Icon} n="right" s=${16} /></button>` : null}</div>
    </div></div>`;
}

// ---------- satu masalah ----------
const cocok = (re, l) => { if (!re) return []; let r; try { r = new RegExp(re, "i"); } catch (e) { return []; } return l.filter(x => r.test(x.j)); };
// v9.91 video di bawah jawaban & hasil cari hanya dari kategori kajian yang sebidang, tanpa video berita
const BERITA = /\b(bom|teror|teroris|perang|korupsi|politik|pilpres|pilkada|demo|kecelakaan|bencana|viral)\b/i;
const layakVideo = tajwid => daftarVideo().filter(v => (tajwid ? v.k === "tajwid" : ["ibadah", "fiqih", "doa", "muamalah"].includes(v.k)) && !BERITA.test(v.j));
function bukaLuar(u) { try { window.open(u, "_blank", "noopener"); } catch (e) { location.href = u; } }
// v9.9 bahan tombol Salin, WhatsApp, dan PDF: jawaban lengkap + dalil dari kitabnya
const namaRujuk = r => { const e = keEbook(r); return e ? { sb: e.sb, jd: e.jd } : { sb: labelKitab(r[0]), jd: r[3] || "" }; };
const dataJawab = (m, dasar, b) => ({ tanya: m.t, t: teksSoal(m, { lengkap: 1 }), topik: b ? b.judul : "", sumber: m.bank ? dasar.map(d => ({ sb: (kitabById(d.k) || {}).judul, jd: d.judul, ar: d.ar, tr: d.tr, sumber: d.sumber || "" }))
  : [...(m.kutip && m.kutip.ref ? [{ ...namaRujuk(m.kutip.ref), ar: m.kutip.ar, tr: m.kutip.arti }] : []), ...(m.rujukSyafii || []).filter(r => !m.kutip || !m.kutip.ref || r[0] !== m.kutip.ref[0] || r[1] !== m.kutip.ref[1]).map(namaRujuk)] });
// teks kitab yang menjadi dasar jawaban, diambil langsung dari kitabnya
function DasarKitab({ l, judul = "Dasarnya di kitab" }) {
  return html`<section class="tq-dasar"><h3>${judul}</h3>${l.map(d => { const k = kitabById(d.k); return html`<article key=${d.k + d.n + d.b}>
    <header><${Sampul} m=${k} /><span><b>${k.judul}</b><small>${d.judul}</small></span></header>
    <p class="tk-ar" dir="rtl">${d.ar}</p><p class="tk-tr">${d.tr}</p>${d.sumber ? html`<p class="tq-riwayat">${d.sumber}</p>` : null}
    <button type="button" onClick=${() => nav.go("maktabahBaca", { k: d.k, n: d.n, b: d.b, tr: 1, pas: { ar: d.ar, tr: d.tr } })}>Baca di ${k.judul}<${Icon} n="right" s=${15} /></button></article>`; })}</section>`;
}
export function FiqihMasalah({ id }) {
  useApp(); useTemaKitab();
  const siap = useKitab(), m = masalahFq(id), [dz, setDz] = useState(null), [, segar] = useState(0), [pdf, setPdf] = useState(null);
  useEffect(() => { if (m) catatRiwayat(m.id); if (m && (m.src || []).some(x => x[0] === "ar") && !dz) muatDzikir().then(setDz).catch(() => { }); }, [id, !!m]);
  const perluDz = !!m && (m.src || []).some(x => x[0] === "ar") && !dz, lebar = layarLebar(); // dasar ditampilkan sekaligus, bukan menyusul satu per satu
  const besar = teksSoalPerlu(m).filter(k => !teksSiap(k)), [gagal, setGagal] = useState(false), nanti = besar.length > 0 && !gagal; // v18.2 dalil dari Nurul Yaqin / Al-Iqna'
  useEffect(() => { setGagal(false); if (!besar.length) return; let on = true; Promise.all(besar.map(muatTeks)).then(() => on && segar(x => x + 1), () => on && setGagal(true)); return () => { on = false; }; }, [id, !!m]);
  const { dasar, luas } = useMemo(() => { if (!(m && m.bank && siap && !perluDz && !nanti)) return { dasar: [], luas: [] }; const isi = { kitab: isiKitab(), dzikir: dz }, dasar = dasarMasalah(m, isi); return { dasar, luas: luasMasalah(m, isi, dasar) }; }, [id, siap, semuaKitabSiap(), dz, nanti]);
  if (!m && !siap) return html`<div class="tja fq"><${Kepala} judul="Tanya jawab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><${Kerangka} n=${5} /></div></div>`;
  if (!m) return html`<div class="tja fq"><${Kepala} judul="Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="fq-kosong"><p>Masalah tidak ditemukan.</p></div></div></div>`;
  const b = babFq(m.bab), simpan = tersimpan(m.id);
  const video = cocok(m.cari, layakVideo(m.bab === "tajwid")).slice(0, 6), artikel = cocok(m.cari, daftarArtikel()).filter(a => !BERITA.test(a.j)).slice(0, 4);
  const lain = terkaitBank(m, 4), adaMz = m.mazhab && MAZHAB.some(([k]) => m.mazhab[k]);
  const loncat = [m.kutip && ["fq-teks", "Teks kitab"], adaMz && ["fq-4mz", "4 mazhab"], m.indo && m.indo.length && ["fq-indo", m.bab === "tajwid" ? "Buku Kemenag" : "Di Indonesia"]].filter(Boolean), teks = teksSoal(m, { lengkap: 1 }), data = dataJawab(m, [...dasar, ...luas], b);
  const pel = m.tj ? (([bab, mt]) => ({ bab, i: Math.max(0, babTajwid(bab).materi.findIndex(x => x.id === mt)) }))(m.tj.split("/")) : null; // v8.72 soal tajwid -> subbab pelajarannya
  const kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class=${"tja-ib kecil" + (simpan ? " on" : "")} aria-label=${simpan ? "Hapus dari simpanan" : "Simpan masalah"} onClick=${() => { const a = togSimpan(m.id); toast(a ? "Disimpan di HP" : "Dihapus dari simpanan"); segar(x => x + 1); }}><${Icon} n="bookmark2" s=${19} w=${simpan ? 2.6 : 2} /></button></span>`;
  const geser = idx => { const el = document.getElementById(idx); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const dasarEl = m.bank ? (dasar.length ? html`<${DasarKitab} l=${dasar} />${luas.length ? html`<${DasarKitab} l=${luas} judul="Penjelasan di kitab lain" />` : null}` : perluDz || nanti || !siap ? html`<div class="tq-dasar-kr" style=${`min-height:${Math.max(1, (m.src || []).length) * (lebar ? 230 : 400)}px`}><${Kerangka} n=${2} /></div>` : null) : null;
  const teksEl = html`
      ${m.kutip ? html`<section class="fq-teks" id="fq-teks"><header><${Icon} n="book" s=${15} /> Teks di kitab</header>
        <p class="fq-ar" dir="rtl">${m.kutip.ar}</p>
        <p class="fq-arti"><b>Artinya:</b> ${m.kutip.arti}</p>
        ${m.kutip.ref && keEbook(m.kutip.ref) ? html`<button type="button" class="fq-teks-buka" onClick=${() => bukaRujukan(m.kutip.ref, m.id)}><span><b>${keEbook(m.kutip.ref).sb}</b><small>${keEbook(m.kutip.ref).jd}</small></span>Buka e-book <${Icon} n="right" s=${15} /></button>` : null}
      </section>` : null}
      ${(m.rujukSyafii || []).length ? html`<p class="bt-label">Rujukan mazhab Syafi'i <small>ketuk untuk membaca</small></p><${RakIntip} l=${m.rujukSyafii} id=${m.id} />` : null}`;
  // PC: jawaban di kiri, teks kitab yang menjadi dasarnya selalu terlihat di kanan
  const sisi = html`${dasarEl}${teksEl}`;
  const isi = html`<div class="wrap fq-ms tq-hal">
      <h1 class="tq-tanya"><${Soal} /><span>${m.t}</span></h1>
      <div class="tq-jawab"><${Jawab} /><div>
        <${PengingatAtas} />
        <${SusunJawab} t=${teks} tanpa=${["mazhab", "indo"]} sumber=${data.sumber} />
        <div class="tk-aksi"><${TombolJawab} data=${data} onPdf=${setPdf} /></div>
        <${Pengingat} data=${data} />
      </div></div>
      ${m.beda ? html`<p class="fq-ket-beda"><${TitikMz} />Ulama 4 mazhab berbeda pendapat</p>` : null}
      <${VonisGrid} m=${m} />
      ${lebar ? null : dasarEl}
      ${loncat.length > 1 ? html`<div class="fq-loncat" role="navigation" aria-label="Lompat ke bagian">${loncat.map(([idx, t]) => html`<button type="button" onClick=${() => geser(idx)}>${t}</button>`)}</div>` : null}

      ${lebar ? null : teksEl}

      ${adaMz ? html`<section class="fq-banding" id="fq-4mz">
        <header><b>Perbandingan 4 mazhab</b><small>${m.beda ? "beda pendapat" : ""}</small></header>
        ${MAZHAB.map(([k, nama, w]) => m.mazhab[k] ? html`<div class=${"fq-mz" + (k === "syafii" ? " utama" : "")} style=${`--w:${w}`}><span class="fq-mz-n">${nama}</span><p>${m.mazhab[k]}</p></div>` : null)}
        <${RakIntip} l=${m.rujukBanding} id=${m.id} />
      </section>` : null}

      ${m.indo && m.indo.length ? html`<section class="fq-indo" id="fq-indo"><header><b>${judulIndo(m)}</b></header>
        ${m.indo.map(([org, teks, url]) => html`<button type="button" class="fq-indo-r" onClick=${() => bukaLuar(url)}><span class="fq-org">${org}</span><span class="bt-tx"><small>${teks}</small><em>Baca sumbernya <${Icon} n="external" s=${12} /></em></span></button>`)}
      </section>` : null}

      ${pel ? html`<button type="button" class="tq-semua" onClick=${() => nav.go("tajwidMateri", pel)}>Pelajari lengkap di Pelajaran Tajwid<${Icon} n="right" s=${15} /></button>` : null}
      <${Terkait} id=${m.id} kategori=${m.bab === "tajwid" ? "tajwid" : "fiqih"} video=${video} artikel=${artikel} />
      ${lain.length ? html`<section class="tq-terkait"><h3>Pertanyaan terkait</h3><div class="tq-l">${lain.map(x => html`<${BarisSoal} key=${x.id} m=${x} onPilih=${y => nav.replace("fiqihMasalah", { id: y.id })} />`)}</div></section>` : null}
    </div>`;
  const dok = html`<div class="chat-dock tk-dock"><${KotakTanya} key=${m.id} petunjuk="Tanya lanjutan soal ini" onKirim=${q => lanjutTanya(m.id, q)} /></div>`;
  return html`<div class=${"tja fq" + (lebar ? " dua" : "")}>
    <${Kepala} judul=${b ? b.judul : "Tanya jawab"} sub=${m.sub || ""} kanan=${kanan} />
    ${lebar ? html`<div class="tk-dua soal"><div class="tk-kiri">${isi}${dok}</div><aside class="tk-samping" aria-label="Dasarnya di kitab">${sisi}</aside></div>` : html`${isi}${dok}`}
    <${LembarPdf} data=${pdf} tutup=${() => setPdf(null)} />
    <${WajibPaham} />
  </div>`;
}
