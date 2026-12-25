// v6.88–6.90 Tajwid = "aplikasi dalam aplikasi". v6.90 (keputusan pengguna 15 Des 2026): isi seperti BUKU PELAJARAN tajwid —
// daftar isi bab bernomor, tiap bab dibaca seperti satu bab buku (pendahuluan, subbab bernomor: pengertian bahasa & istilah,
// huruf, cara membaca, contoh ayat, perhatian, latihan singkat, rangkuman, latihan bab). Permainan tanpa waktu/nyawa/bunyi,
// tanpa suara huruf dari HP (suara HP sering salah); suara hanya bacaan qari (everyayah).
// v8.72 (permintaan pengguna: "seperti menu Fiqih dan Maktabah"): Beranda = kotak tanya + bank tanya jawab tajwid (src/bank/tajwid.js),
// Pelajaran = daftar isi bernama Arab, Iqra & Latihan bergaya sama, tombol terang/gelap di semua layar, kemajuan pindah ke Latihan.
// Layar: tajwid (tab Beranda · Pelajaran · Tanya · Iqra · Latihan), tajwidBab {id, fokus}, tajwidMateri {bab, i} (= bab, langsung ke subbab),
// tajwidUji, tajwidMain {g}. Kemajuan, poin, skor di HP saja (mq:tj-materi, mq:tj-bab, mq:tj-xp, mq:bt-skor:*).
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { layarLebar } from "./common.js";
import { HURUF, MAKHRAJ, WARNA_MAKHRAJ, TEMA, temaById } from "./buku_peta.js";
import { BAB, LABEL_HUKUM, KELOMPOK_HUKUM, materiDari, babById, rinci } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { SOAL } from "./tajwid_soal.js";
import { PetaMakhraj, diamkan, tambahXP, infoXP, namaLevel, POIN_LEVEL, simpanSkor, skorTerbaik, VideoDaftar, KREDIT_PETA } from "./tajwid_alat.js";
import { IqraIsi, RakPdf, Lanjutkan, PenandaDaftar, IsiTab, TAB, FihrisTema, normal } from "./buku_pdf.js";
import { RakEbook, LanjutEbook } from "./ebook.js"; // v10.1
import { kelompokAyat, putarContoh } from "./quran.js";
import { SURAH } from "./quran_meta.js";
import { daftarVideo, KartuV } from "./video.js";
import { PosisiMulut, gambarMateri, LatihRekam } from "./tajwid_gambar.js";
import { cariMateri, kataCari, memuat } from "./tajwid_cari.js";
import { cariKitab, BarisFasal, muatKitab, bukaBait, pasangPembukaTajwid } from "./kitab_baca.js";
import { LS, acak, getar, Kepala, useArab, AyatSorot, isiKata, catatHarian, harian, TARGET, targetTercapai, Pemburu, Sortir, Harakat, namaAyat } from "./tajwid_game.js";
import { BarisSoal, PilihSoal, KotakTanya, soalBab as soalBank } from "./tanya_bagian.js";
import { cariTanya, cocokDekat } from "./tanya_kitab.js";
import { tanyakan } from "./s_tanya.js";
import { Sampul } from "./maktabah.js";
import { BelajarHariIni, sedangDipelajari } from "./belajar_kitab.js"; // v9.23
import { kitabById } from "./maktabah_data.js";
import { MASALAH } from "./fiqih_peta.js";
import { TombolTema } from "./tema_kitab.js";
import { PETA, PETA_BAB, PetaHukum, PetaInteraktif, videoPeta, RakVideo } from "./tajwid_peta.js"; // v19.10

// v8.43 dalil Jazariyah dibuka di e-book, tepat di baitnya
pasangPembukaTajwid(id => nav.go("tajwidBab", { id }));
const noBait = t => { const m = /(\d+)/.exec(t || ""); return m ? +m[1] : null; };
const bukaDalil = bait => { const no = noBait(bait); if (no != null) bukaBait(no); };

// ---------- kemajuan jalur belajar ----------
const materiDibaca = () => LS.baca("mq:tj-materi", {});
const sudahMateri = (b, m) => !!materiDibaca()[b + "/" + m];
function tandaiMateri(b, m) { const o = materiDibaca(), k = b + "/" + m; if (!o[k]) { o[k] = Date.now(); LS.tulis("mq:tj-materi", o); tambahXP(5); catatHarian("baca"); } LS.tulis("mq:tj-akhir", { b, m }); }
const hasilBab = () => LS.baca("mq:tj-bab", {});
const lulusBab = id => { const r = hasilBab()[id]; return !!r && r.best / r.n >= 0.7; };
function statusBab(b) {
  const n = b.materi.length, dibaca = b.materi.filter(m => sudahMateri(b.id, m.id)).length;
  return { n, dibaca, lulus: lulusBab(b.id), selesai: dibaca === n && lulusBab(b.id), mulai: dibaca > 0 };
}
function babBerikut() {
  const a = LS.baca("mq:tj-akhir", null);
  for (const b of BAB) { const st = statusBab(b); if (!st.selesai) { const m = b.materi.find(x => !sudahMateri(b.id, x.id)); return { b, m, i: m ? b.materi.indexOf(m) : -1 }; } }
  return a ? { b: babById(a.b), m: null, i: -1 } : null;
}
const persenJalur = () => { let t = 0, s = 0; for (const b of BAB) { const st = statusBab(b); t += st.n + 1; s += st.dibaca + (st.lulus ? 1 : 0); } return t ? s / t : 0; };

// ---------- aplikasi Tajwid & Iqra ----------
const TABS = [["beranda", "Beranda", "home"], ["jalur", "Pelajaran", "bookopen"], ["tanya", "Tanya", "chat"], ["iqra", "Iqra", "book"], ["main", "Latihan", "target"]];
const TAB_LAMA = { belajar: "beranda", buku: "jalur", saya: "main", tanya: "beranda" };
export function TajwidApp({ tab: tabAwal } = {}) {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu", lebar = layarLebar();
  const [tab, setTab0] = useState(() => { const v = tabAwal || LS.baca("mq:tja-tab", "beranda"); return tamu && v === "iqra" ? "beranda" : TAB_LAMA[v] || (TABS.some(t => t[0] === v) ? v : "beranda"); });
  const setTab = t => { if (t === "tanya") return tanyakan(); setTab0(t); LS.tulis("mq:tja-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  const [, segar] = useState(0);
  useEffect(() => { muatKitab().then(() => segar(x => x + 1)); return () => diamkan(); }, []);
  const sub = { beranda: "Mengikuti Muqaddimah Al-Jazariyah", jalur: `${BAB.length} bab, ${BAB.reduce((a, b) => a + b.materi.length, 0)} materi`, iqra: "Materi tiap jilid dan cara mengajarnya", main: "Dengan ayat asli, tanpa batas waktu" }[tab];
  const tabs = html`<nav class=${(tamu ? "tja-nav n4 fq-nav" : "tja-nav n5 fq-nav") + (lebar ? " atas" : "")} role="tablist">${TABS.filter(t => t[0] !== "iqra" || !tamu).map(([id, t, ic]) => html`<button type="button" role="tab" key=${id} aria-selected=${tab === id} class=${(tab === id ? "on" : "") + (id === "tanya" ? " tanya" : "")} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${lebar ? 18 : 22} w=${2.1} /><span>${t}</span></button>`)}</nav>`;
  return html`<div class="tja fq tj">
    <${Kepala} judul=${tab === "beranda" ? (tamu ? "Tajwid" : "Tajwid & Iqra") : tab === "iqra" ? "Buku Iqra" : TABS.find(t => t[0] === tab)[1]} sub=${sub} />
    ${lebar ? tabs : null}
    <div class="tja-isi wrap" key=${tab}>
      ${tab === "beranda" ? html`<${TabBeranda} tamu=${tamu} keTab=${setTab} />` : tab === "jalur" ? html`<${TabPelajaran} tamu=${tamu} />` : tab === "iqra" ? html`<${IqraIsi} />` : html`<${TabMain} />`}
    </div>
    ${lebar ? null : tabs}
  </div>`;
}

// ---------- Beranda ----------
const bukaSoal = m => nav.go("fiqihMasalah", { id: m.id });
function KartuLanjut() {
  const l = babBerikut();
  if (!l || !l.b) return html`<p class="tq-kosong">Semua bab sudah selesai. Ulangi kapan saja dari tab Pelajaran.</p>`;
  const no = BAB.indexOf(l.b) + 1, st = statusBab(l.b), baru = persenJalur() === 0;
  return html`<button type="button" class="tq-terus tj-terus" onClick=${() => (l.m ? nav.go("tajwidMateri", { bab: l.b.id, i: l.i }) : nav.go("tajwidUji", { bab: l.b.id }))}>
    <i class="tj-ar" dir="rtl">${l.b.ar}</i><span><small>${baru ? "Mulai dari sini" : "Lanjutkan belajar"}</small><b>${l.m ? l.m.judul : "Latihan bab"}</b><em>Bab ${no}, ${l.b.judul}${st.dibaca ? ` (${st.dibaca} dari ${st.n} materi)` : ""}</em></span><${Icon} n="right" s=${17} /></button>`;
}
// pencarian: tanya jawab, materi, huruf & jilid, bait Jazariyah
function cariSemua(q) {
  if (normal(q).length < 2) return null;
  const vs = kataCari(q), bank = cariTanya(q, 40).filter(o => o.m.bab === "tajwid" && cocokDekat(o)).slice(0, 5).map(o => o.m), materi = cariMateri(q), penuh = materi.filter(o => o.c === vs.length);
  const tema = TEMA.filter(t => (t.ar && t.ar.includes(q.trim())) || vs.every(v => v.some(x => memuat(normal(t.judul + " " + t.ket), x)))).slice(0, 5);
  // v19.10 juga peta hukum dan video guru tajwid yang judulnya memuat semua kata yang dicari
  const peta = PETA.filter(p => vs.every(v => v.some(x => memuat(normal(p.judul + " " + p.tanya + " " + p.kel.flatMap(k => k[1].map(id => LABEL_HUKUM[id] || id)).join(" ")), x)))).slice(0, 3);
  const video = videoPeta({ test: j => vs.every(v => v.some(x => memuat(normal(j), x))) }, 6);
  return { vs, bank, materi: (penuh.length ? penuh : materi).slice(0, 6), tema, peta, video, bait: cariKitab("jazariyah", vs).slice(0, 4), tuhfah: cariKitab("tuhfah", vs).slice(0, 4) };
}
function HasilCari({ h, q }) {
  if (!h.bank.length && !h.materi.length && !h.tema.length && !h.bait.length && !h.peta.length && !h.video.length && !h.tuhfah.length) return html`<div class="fq-kosong"><${Icon} n="search" s=${26} /><p>Tidak ada materi yang cocok dengan "${q.trim()}".</p><p class="small">Ketuk tombol kirim agar dicarikan jawabannya di semua kitab.</p></div>`;
  return html`<div class="fq-hasil">
    ${h.bank.length ? html`<p class="bt-label">Sudah ada jawabannya</p><div class="tq-l">${h.bank.map(m => html`<${BarisSoal} key=${m.id} m=${m} ket=${m.ringkas} onPilih=${bukaSoal} />`)}</div>` : null}
    ${h.materi.length ? html`<p class="bt-label">Pelajaran</p><div class="tq-fihris"><section><div>${h.materi.map(o => html`<button type="button" key=${o.b.id + o.m.id} onClick=${() => nav.go("tajwidMateri", { bab: o.b.id, i: o.i })}><span><b>${o.m.judul}</b><small>Bab ${BAB.indexOf(o.b) + 1}, ${o.b.judul}</small></span>${o.m.ar ? html`<i dir="rtl">${o.m.ar}</i>` : null}</button>`)}</div></section></div>` : null}
    ${h.peta.length ? html`<p class="bt-label">Peta hukum bergambar</p><div class="tjh-hpeta">${h.peta.map(p => html`<button type="button" key=${p.id} onClick=${() => nav.go("tajwidPeta", { id: p.id })}>
      <span dir="rtl">${p.awal.join(" ")}</span><b>${p.judul}</b><small>${p.kel.reduce((n, k) => n + k[1].length, 0)} hukum</small><${Icon} n="right" s=${15} /></button>`)}</div>` : null}
    ${h.tema.length ? html`<p class="bt-label">Huruf, topik, dan jilid Iqro'</p><${FihrisTema} l=${h.tema} />` : null}
    ${h.bait.length ? html`<p class="bt-label">Di kitab Muqaddimah Al-Jazariyah</p><div class="bt-kartu">${h.bait.map(o => html`<${BarisFasal} k="jazariyah" o=${o} vs=${h.vs} />`)}</div>` : null}
    ${h.tuhfah.length ? html`<p class="bt-label">Di kitab Tuhfatul Athfal</p><div class="bt-kartu">${h.tuhfah.map(o => html`<${BarisFasal} k="tuhfah" o=${o} vs=${h.vs} />`)}</div>` : null}
    ${h.video.length ? html`<${RakVideo} l=${h.video} />` : null}
  </div>`;
}
// v19.10 Tuhfatul Athfal: kartu kitab + dalil per bab (bab pelajaran → unit kitab dan rentang baitnya)
const TUHFAH_BAB = { nun: [1, 6, 16], ghunnah: [2, 17, 17], mim: [3, 18, 23], "alif-lam": [4, 24, 29], "idgham-huruf": [5, 30, 34], mad: [6, 35, 57] };
const bukaTuhfah = (n, b) => muatKitab("tuhfah").then(() => nav.go("kitabFasal", { k: "tuhfah", n, b }));
const BukaTuhfah = () => { const m = kitabById("tuhfah");
  return m ? html`<button type="button" class="tq-terus" onClick=${() => nav.go("kitabDaftar", { k: "tuhfah" })}><${Sampul} m=${m} /><span><b>${m.judul}</b><em class="tj-em">61 bait untuk pemula, dengan terjemah dan penjelasan</em></span><${Icon} n="right" s=${17} /></button>` : null; };
const BukaJazariyah = () => { const m = kitabById("jazariyah");
  return m ? html`<button type="button" class="tq-terus" onClick=${() => nav.go("kitabDaftar", { k: "jazariyah" })}><${Sampul} m=${m} /><span><b>${m.judul}</b><em class="tj-em">109 bait dengan terjemah dan penjelasan</em></span><${Icon} n="right" s=${17} /></button>` : null; };
// v19.10 Beranda = jalur belajar dulu (permintaan pengguna 25 Des 2026: "belum membantu user dalam belajar, memahami ilmunya",
// "mudahkan lagi mencari informasi", "tambah gambar", "video terkait"): kartu kemajuan + lanjutkan, cari dengan topik populer,
// alat belajar (peta hukum, tempat keluar huruf, latihan, kitab, warna tajwid di mushaf, tanya), peta jalur 15 bab, tanya jawab, video.
const TOPIK = [["Nun mati & tanwin", "nun mati"], ["Mim mati", "mim mati"], ["Mad", "mad"], ["Qalqalah", "qalqalah"], ["Makhraj", "makhraj"], ["Alif lam", "alif lam"], ["Ra' tebal tipis", "ra tebal"], ["Waqaf", "waqaf"]];
function Cincin({ p }) { const r = 26, k = 2 * Math.PI * r;
  return html`<svg class="tjh-cincin" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r=${r} /><circle class="isi" cx="32" cy="32" r=${r} style=${`stroke-dasharray:${k};stroke-dashoffset:${k * (1 - p)}`} /><text x="32" y="37">${Math.round(p * 100)}%</text></svg>`; }
function KartuJalur() {
  const l = babBerikut(), p = persenJalur(), x = infoXP(), total = BAB.reduce((a, b) => a + b.materi.length, 0), dibaca = Object.keys(materiDibaca()).length, lulus = BAB.filter(b => lulusBab(b.id)).length;
  const buka = () => (l && l.b ? (l.m ? nav.go("tajwidMateri", { bab: l.b.id, i: l.i }) : nav.go("tajwidUji", { bab: l.b.id })) : nav.go("tajwid", { tab: "jalur" }));
  return html`<section class="tjh-hero">
    <div class="tjh-atas"><${Cincin} p=${p} /><div class="tjh-tx"><small>${p === 0 ? "Mulai dari sini" : l && l.b ? "Lanjutkan belajar" : "Semua bab selesai"}</small>
      <b>${l && l.b ? (l.m ? l.m.judul : "Latihan bab " + l.b.judul) : "Ulangi dari bab mana saja"}</b>${l && l.b ? html`<em>Bab ${BAB.indexOf(l.b) + 1}, ${l.b.judul}</em>` : null}</div></div>
    <button type="button" class="tjh-mulai" onClick=${buka}>${p === 0 ? "Mulai belajar" : "Lanjutkan"}<${Icon} n="right" s=${17} /></button>
    <dl class="tjh-angka"><div><dt>Materi</dt><dd>${dibaca}/${total}</dd></div><div><dt>Bab lulus</dt><dd>${lulus}/${BAB.length}</dd></div><div><dt>Berturut-turut</dt><dd>${x.runtun || 0} hari</dd></div></dl>
  </section>`;
}
const keBagian = id => { const el = document.getElementById(id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" }); };
const ALAT = tamu => [
  ["layers", "Peta hukum", "Bagan tiap hukum bacaan", () => nav.go("tajwidPeta"), "#0E7C66"],
  ["target", "Latihan", "Soal dengan ayat asli", () => nav.go("tajwid", { tab: "main" }), "#C2553F"],
  ["quran", "Warna di mushaf", "Arti tiap warna tajwid", () => nav.go("quranTajwid"), "#3E7CB1"],
  ["book", "Kitab tajwid", "Tuhfatul Athfal & Al-Jazariyah", () => keBagian("tjh-kitab"), "#8A5A1E"],
  ["play", "Video guru", "Praktik dari ustadz tajwid", () => keBagian("tjh-video"), "#8A5CC2"],
  ["chat", "Tanya", "Jawaban dari kitab", () => tanyakan(), "#2F8F86"],
];
// peta jalur: 15 bab dalam 4 tahap, bulatan bernomor (selesai = penuh, sedang = cincin)
function PetaJalur() {
  const l = babBerikut(), kini = l && l.b ? l.b.id : null;
  return html`<div class="tjh-jalur">${KELOMPOK_BAB.map(([j, ids], ti) => html`<div class="tjh-tahap" key=${j}><p><span>Tahap ${ti + 1}</span>${j}</p>
    <div class="tjh-node">${ids.map(babById).map(b => { const st = statusBab(b), no = BAB.indexOf(b) + 1;
      return html`<button type="button" key=${b.id} class=${(st.selesai ? "ok" : st.mulai ? "mulai" : "") + (b.id === kini ? " kini" : "")} style=${`--w:${b.warna}`} onClick=${() => nav.go("tajwidBab", { id: b.id })}
        aria-label=${`Bab ${no}, ${b.judul}${st.selesai ? ", selesai" : ""}`}><i>${st.selesai ? html`<${Icon} n="check" s=${16} w=${3} />` : no}</i><small>${b.judul}</small></button>`; })}</div></div>`)}</div>`;
}
function TabBeranda({ tamu, keTab }) {
  const [q, setQ] = useState(""), [cari, setCari] = useState(""), [ulang, setUlang] = useState(0);
  useEffect(() => { if (!q.trim()) return setCari(""); const t = setTimeout(() => setCari(q), 130); return () => clearTimeout(t); }, [q]);
  const hasil = useMemo(() => cariSemua(cari), [cari, MASALAH.length]);
  const pilihTopik = t => { setQ(t); setCari(t); setUlang(x => x + 1); };
  const video = videoPeta(/./, 8);
  return html`<div class=${"tq-rumah tjh" + (hasil ? " cari" : "")}>
    <div class="tjh-atas2">${hasil ? null : html`<${KartuJalur} />`}
    <section class="tq-buka tjh-cari"><h2>${hasil ? "Hasil pencarian" : "Cari atau tanyakan"}</h2>
      <${KotakTanya} besar key=${ulang} awal=${q} petunjuk="Misalnya: kapan nun sukun dibaca dengung?" onKetik=${setQ} onKirim=${tanyakan} />
      <div class="tjh-topik">${TOPIK.map(([t, k]) => html`<button type="button" key=${k} class=${cari === k ? "on" : ""} onClick=${() => pilihTopik(cari === k ? "" : k)}>${t}</button>`)}</div></section></div>
    ${hasil ? html`<${HasilCari} h=${hasil} q=${q} />` : html`
      <section class="tjh-alat-s"><h3>Alat belajar</h3><div class="tjh-alat">${ALAT(tamu).map(([ic, j, k, f, w]) => html`<button type="button" key=${j} style=${`--w:${w}`} onClick=${f}>
        <span><${Icon} n=${ic} s=${22} w=${2.1} /></span><b>${j}</b><small>${k}</small></button>`)}</div></section>
      <div class="tjh-dua"><div>
      <section class="tjh-jalur-s"><h3>Jalur belajar <small>${BAB.length} bab, urut Muqaddimah Al-Jazariyah</small></h3><${PetaJalur} />
        <button type="button" class="tq-semua" onClick=${() => keTab("jalur")}>Daftar isi lengkap<${Icon} n="right" s=${15} /></button></section>
      <section class="tjh-peta-s"><h3>Peta hukum: nun sukun & tanwin</h3><${PetaHukum} id="nun" ringkas />
        <button type="button" class="tq-semua" onClick=${() => nav.go("tajwidPeta")}>Semua peta hukum (${PETA.length})<${Icon} n="right" s=${15} /></button></section>
      <section class="tq-bank"><h3>Sudah ada jawabannya</h3>
        <${PilihSoal} jenis="tajwid" n=${5} onPilih=${bukaSoal} onSemua=${s => nav.go("fiqihBab", { id: "tajwid", sub: s })} /></section></div><div>
      <section class="tj-peta-s"><h3>Tempat keluar huruf</h3><${PetaInteraktif} /></section>
      <div id="tjh-video">${video.length ? html`<${RakVideo} l=${video} judul="Video dari guru tajwid" />` : null}</div>
      <section class="tq-baca" id="tjh-kitab"><h3>Kitab dan buku bacaan</h3>
        <${BukaTuhfah} />${sedangDipelajari("jazariyah") ? html`<${BelajarHariIni} hanya=${["jazariyah"]} />` : html`<${BukaJazariyah} />`}
        ${tamu ? null : html`<${RakEbook} menu="tajwid" />`}</section></div></div>`}
    <p class="bt-catat">Pelafalan huruf tetap dipelajari langsung dari guru (talaqqi). Contoh bacaan memakai suara qari.</p>
  </div>`;
}

// ---------- Pelajaran: daftar isi (fihris) bab, huruf, makhraj, hukum, dasar, buku ----------
const KELOMPOK_BAB = [["Dasar bacaan", ["pengantar", "makhraj", "sifat"]], ["Tebal, tipis, dan pertemuan huruf", ["tafkhim", "idgham-huruf", "dhad"]],
  ["Nun, mim, dan alif lam", ["ghunnah", "mim", "nun", "alif-lam"]], ["Panjang bacaan dan berhenti", ["mad", "waqaf", "maqthu", "ta", "hamzah"]]];
function TabPelajaran({ tamu }) {
  const SEG = [["bab", "Bab pelajaran"], ...TAB.tajwid, ...(tamu ? [] : [["buku", "Buku"]])];
  const [seg, setSeg0] = useState(() => { const v = LS.baca("mq:tjp-seg", "bab"); return SEG.some(s => s[0] === v) ? v : "bab"; });
  const setSeg = v => { setSeg0(v); LS.tulis("mq:tjp-seg", v); };
  return html`<div class="tj-pel">
    <div class="tq-chip" role="tablist" aria-label="Bagian pelajaran">${SEG.map(([id, t]) => html`<button type="button" role="tab" key=${id} aria-selected=${seg === id} onClick=${e => { setSeg(id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}>${t}</button>`)}</div>
    <div key=${seg}>${seg === "bab" ? html`<${DaftarBab} />` : seg === "buku" ? html`<${TabBuku} />` : html`<${IsiTab} tab=${seg} />`}</div>
  </div>`;
}
function DaftarBab() {
  return html`<${KartuLanjut} />
    <div class="tq-fihris">${KELOMPOK_BAB.map(([j, l]) => html`<section key=${j}><h3>${j}</h3><div>${l.map(babById).map(b => { const st = statusBab(b);
      return html`<button type="button" key=${b.id} onClick=${() => nav.go("tajwidBab", { id: b.id })}><span><b>${BAB.indexOf(b) + 1}. ${b.judul}</b><small>${st.selesai ? html`<${Icon} n="check" s=${13} w=${3} /> Selesai` : st.dibaca ? `${st.dibaca} dari ${st.n} materi dibaca` : `${st.n} materi`}</small></span><i dir="rtl">${b.ar}</i></button>`; })}</div></section>`)}</div>
    <${BukaJazariyah} />`;
}

// ---------- Bab: dibaca seperti satu bab buku pelajaran ----------
const AR_HURUF = new Map(HURUF.map(h => [h.ar, h]));
function DaftarContoh({ id }) {
  const siap = useArab(), l = CONTOH[id] || [], [k, setK] = useState(0), [latih, setLatih] = useState(null);
  if (!l.length) return null;
  const tampil = [0, 1, 2].map(j => l[(k * 3 + j) % l.length]).filter((c, j, a) => a.indexOf(c) === j);
  return html`<div class="tjbk-box contoh"><p class="tjbk-bl">Contoh dalam Al-Qur'an</p>
    ${tampil.map((c, j) => { const kunci = c[0] + ":" + c[1]; return html`<div class="tjbk-ct">${siap ? html`<${AyatSorot} c=${c} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`}
      <div class="tjbk-ct-k"><small>QS. ${namaAyat(c[0], c[1])}</small><button type="button" onClick=${() => putarContoh(c[0], c[1])}><${Icon} n="volume" s=${15} />Dengarkan</button>
        <button type="button" class=${"praktik" + (latih === kunci ? " on" : "")} onClick=${() => setLatih(latih === kunci ? null : kunci)}><${Icon} n="mic" s=${15} />Praktik</button></div>
      ${latih === kunci ? html`<${LatihRekam} s=${c[0]} a=${c[1]} putar=${putarContoh} />` : null}</div>`; })}
    ${l.length > 3 ? html`<button type="button" class="tjbk-lain" onClick=${() => setK(k + 1)}><${Icon} n="repeat" s=${15} />Contoh lain</button>` : null}
  </div>`;
}
function Subbab({ b, m, i, no, tamu }) {
  const r = rinci(b.id, m.id), gm = gambarMateri(b.id, m.id), tm = m.tema && temaById(m.tema), ref = useRef(null), [coba, setCoba] = useState(false), bank = m.contoh ? contohBank(m.contoh) : [];
  useEffect(() => { // ditandai dipelajari setelah akhir subbab terlihat
    const el = ref.current; if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tandaiMateri(b.id, m.id); io.disconnect(); } }, { threshold: 1 });
    io.observe(el); return () => io.disconnect();
  }, [b.id, m.id]);
  const hurufTopik = h => { const hh = AR_HURUF.get(h); return hh ? () => nav.go("bukuTopik", { id: hh.id }) : null; };
  return html`<section class="tjbk-sub" id=${"sb-" + i}>
    <h3><span>${no}.${i + 1}</span>${m.judul}</h3>
    ${m.ar ? html`<p class="tjbk-ar" dir="rtl">${m.ar}</p>` : null}
    <div class="tjbk-box def">
      ${r.bahasa ? html`<p><b>Bahasa:</b> ${r.bahasa}</p>` : null}
      <p>${r.bahasa ? html`<b>Istilah:</b> ` : null}${m.inti}</p></div>
    ${gm ? html`<${PosisiMulut} t=${gm.t} d=${gm.d} cat=${gm.cat} judul=${m.anim === "peta" ? "Gambar letak makhraj" : "Posisi mulut & lidah"} />`
      : m.anim === "peta" ? html`<div class="tjbk-peta"><${PetaMakhraj} aktif=${m.makhraj} /><small>${KREDIT_PETA}</small></div>` : null}
    ${m.anim === "rumus" && m.rumus ? html`<${Rumus} r=${m.rumus} />` : null}
    ${m.anim === "pantul" ? html`<${Pantul} h="قْ" />` : null}
    ${m.anim === "dengung" ? html`<${Dengung} />` : null}
    ${m.ketukan ? html`<${Ketukan} n=${m.ketukan} />` : null}
    ${m.huruf ? html`<div class="tjbk-box"><p class="tjbk-bl">Hurufnya (${[...m.huruf].length})</p><div class="tjbk-hr" dir="rtl">${[...m.huruf].map(h => { const hh = AR_HURUF.get(h), go = hurufTopik(h);
        return html`<button type="button" disabled=${!go} style=${hh ? `--w:${WARNA_MAKHRAJ[hh.makhraj]}` : ""} onClick=${go}>${h}</button>`; })}</div></div>` : null}
    ${m.poin && m.poin.length ? html`<div class="tjbk-box"><p class="tjbk-bl">Penjelasan</p><ul>${m.poin.map(p => html`<li>${p}</li>`)}</ul></div>` : null}
    ${r.cara ? html`<div class="tjbk-box cara"><p class="tjbk-bl">Cara membaca</p><ol>${r.cara.map(p => html`<li>${p}</li>`)}</ol></div>` : null}
    ${m.contoh ? html`<${DaftarContoh} id=${m.contoh} />` : null}
    ${r.awas ? html`<div class="tjbk-box awas"><p class="tjbk-bl">Kesalahan yang sering terjadi</p><ul>${r.awas.map(p => html`<li>${p}</li>`)}</ul></div>` : null}
    ${m.lihat === "quranTajwid" ? html`<button type="button" class="tjb-dalil" onClick=${() => nav.go("quranTajwid")}><${Icon} n="quran" s=${20} /><span class="bt-tx"><b>Lihat tanda waqaf di mushaf</b><small>Panduan tajwid Al-Qur'an, bagian Waqaf</small></span><${Icon} n="right" s=${16} /></button>` : null}
    <div class="tjbk-kaki">
      ${m.bait && noBait(m.bait) ? html`<button type="button" onClick=${() => bukaDalil(m.bait)}><${Icon} n="book" s=${15} />Dalil: ${m.bait}</button>` : null}
      ${tm && !tamu ? html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: tm.id })}><${Icon} n="bookopen" s=${15} />Baca di buku</button>` : null}
      ${bank.length ? html`<button type="button" class=${coba ? "on" : ""} onClick=${() => setCoba(!coba)}><${Icon} n="target" s=${15} />Latihan singkat</button>` : null}</div>
    ${coba ? html`<${CobaTemukan} bank=${bank} judul=${m.judul} />` : null}
    ${m.tema ? html`<${VideoDaftar} tema=${m.tema} />` : null}
    <${VideoSubbab} b=${b.id} m=${m} />
    <i class="tjbk-akhir" ref=${ref}></i>
  </section>`;
}

// v8.34 Video praktik per bab: dari kategori Video Islami "Tajwid & Tahsin" (channel tajwid), dicocokkan dengan judul video
const KATA_VIDEO = { pengantar: /tajwid|tahsin|cara membaca|belajar (membaca|baca)/i, makhraj: /makhraj|makharij|pelafalan huruf|huruf hijaiyah/i, sifat: /sifat(ul)? huruf/i,
  tafkhim: /tafkhim|tarqiq|tebal|tipis|\bra\b|huruf ra/i, "idgham-huruf": /idgham|idgam|mutamatsilain|mutajanisain|mutaqaribain/i, dhad: /dhad|dlad|zha|dho/i,
  ghunnah: /ghunnah|gunnah|musyaddadah|tasydid/i, mim: /mim (mati|sukun)|syafawi|mimi/i, nun: /nun (mati|sukun)|tanwin|izhar|idzhar|ikhfa|iqlab|idgham/i,
  "alif-lam": /alif lam|qamariyah|syamsiyah/i, mad: /\bmad\b|panjang pendek|harakat/i, waqaf: /waqaf|wakaf|ibtida|berhenti/i, maqthu: /maqthu|maushul/i, ta: /ta'? marbuthah|ta'? ta'?nits|ha'?\s?ta'?nits/i, hamzah: /hamzah|washal/i };
// v8.37 video guru tajwid per subbab: judul video memuat nama hukum/huruf subbab itu (maks. 4, beragam channel dulu)
const KATA_MATERI = { jauf: /jauf|huruf mad/i, halq: /halq[iu]?\b|tenggorokan|huruf (ain|'ain|ha|kha|ghain|hamzah)\b/i, lisan: /lisan|lidah|huruf (qaf|kaf|jim|syin|dhad|dlod|lam|nun|ra|tha|dal|ta|shad|sin|zay|tsa|dzal|zha)/i,
  syafatain: /syafatain|bibir|huruf (fa|ba|mim|wau|waw)/i, khaisyum: /khaisyum|ghunnah|dengung/i, jahr: /jahr|hams/i, syiddah: /syiddah|rakhawah|tawassuth/i, istila: /isti'?la|istifal/i,
  ithbaq: /ithbaq|infitah/i, "qalqalah-sughra": /qalqalah|qolqolah/i, "qalqalah-kubra": /qalqalah|qolqolah/i, "ra-tebal": /\bra\b|huruf ra|tafkhim/i, "ra-tipis": /\bra\b|huruf ra|tarqiq/i,
  "jalalah-tebal": /lafa[dz]h? (allah|jalalah)/i, "jalalah-tipis": /lafa[dz]h? (allah|jalalah)/i, mutamatsilain: /mutamatsilain|mitslain|mutamas/i, mutajanisain: /mutajanisain/i, mutaqaribain: /mutaqaribain/i,
  beda: /dhad|dlod|zha|dho|ض|ظ/i, ghunnah: /ghunnah|gunnah|musyaddad/i, "ikhfa-syafawi": /ikhfa'?\s?syafawi/i, "idgham-mimi": /idgh?a?m (mimi|mitsl)/i, "izhar-syafawi": /i[dz]h?har syafawi/i,
  "izhar-halqi": /^(?!.*syafawi).*i[dz]h?har/i, "idgham-bighunnah": /idgh?[ao]m bi ?gh?unnah/i, "idgham-bilaghunnah": /idgh?[ao]m bila ?gh?unnah/i, iqlab: /iqlab/i, ikhfa: /ikhfa'?( haqiqi)?\b/i,
  "lam-qamariyah": /qamariyah|qomariyah/i, "lam-syamsiyah": /syamsiyah/i, "mad-thabii": /mad (thabi|asli)/i, "mad-wajib": /mad wajib/i, "mad-jaiz": /mad jaiz/i, "mad-lazim": /mad lazim/i,
  "mad-aridh": /mad 'ari?dh?|aridh/i, "mad-lin": /mad lin/i, "mad-iwadh": /mad 'iwadh|iwadh/i, "shilah-qashirah": /shilah|silah/i, "shilah-thawilah": /shilah|silah/i, cara: /waqaf|wakaf/i, tanda: /tanda waqaf|waqaf/i,
  ibtida: /ibtida/i, maqthu: /maqthu|maushul/i, "ta-marbuthah": /ta'? marbuthah/i, "ta-maftuhah": /ta'? maftuhah/i, "hamzah-washal": /hamzah washal|washal/i, lahn: /lahn|kesalahan membaca/i };
function VideoSubbab({ m }) {
  const re = KATA_MATERI[m.id]; if (!re) return null;
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)), dipakai = new Set(), hasil = [];
  for (const v of l) if (!dipakai.has(v.s) && hasil.length < 4) { dipakai.add(v.s); hasil.push(v); }
  for (const v of l) if (hasil.length < 4 && !hasil.includes(v)) hasil.push(v);
  if (!hasil.length) return null;
  return html`<div class="tjbk-box vid"><p class="tjbk-bl">Belajar langsung dari guru tajwid</p><div class="vd-rak">${hasil.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div></div>`;
}
function VideoPraktik({ id }) {
  const re = KATA_VIDEO[id]; if (!re) return null;
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)).slice(0, 6);
  if (!l.length) return null;
  return html`<div class="tjbk-box"><p class="tjbk-bl">Video praktik</p><div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
    <p class="small muted" style="margin:6px 0 0">Dari channel tajwid di Video Islami. Bacaan tetap dibimbing ustadz (talaqqi).</p></div>`;
}
export function TajwidBab({ id, fokus }) {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const b = babById(id);
  useEffect(() => { if (b) LS.tulis("mq:tj-akhir", { b: b.id, m: (b.materi[fokus || 0] || b.materi[0]).id }); }, [id]);
  useEffect(() => { // buka langsung di subbab yang dipilih
    if (fokus == null) { try { window.scrollTo(0, 0); } catch (e) { } return; }
    const t = setTimeout(() => { const el = document.getElementById("sb-" + fokus); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76); }, 60);
    return () => clearTimeout(t);
  }, [id, fokus]);
  useEffect(() => () => diamkan(), []);
  if (!b) return html`<div class="tja fq tj"><${Kepala} judul="Bab" /><div class="wrap"><p>Bab tidak ditemukan.</p></div></div>`;
  const no = BAB.indexOf(b) + 1, st = statusBab(b), r = hasilBab()[b.id], seb = BAB[no - 2], ses = BAB[no], tanya = soalBank("tajwid").filter(m => (m.tj || "").split("/")[0] === b.id);
  return html`<div class="tja fq tj"><${Kepala} judul=${`${no}. ${b.judul}`} sub="Pelajaran Tajwid" />
    <div class="wrap tjbk" key=${b.id}>
      <header class="tq-bab-j"><i dir="rtl">${b.ar}</i><p>${b.ket}</p>
        ${b.hal ? html`<p class="tjbk-dalil">Pembahasan ini ada dalam Muqaddimah Al-Jazariyah, ${b.bait}. <button type="button" onClick=${() => bukaDalil(b.bait, b.hal)}>Baca baitnya</button></p>` : null}
        ${TUHFAH_BAB[b.id] ? html`<p class="tjbk-dalil">Untuk pemula: Tuhfatul Athfal, bait ${TUHFAH_BAB[b.id][1]}${TUHFAH_BAB[b.id][2] > TUHFAH_BAB[b.id][1] ? "–" + TUHFAH_BAB[b.id][2] : ""}. <button type="button" onClick=${() => bukaTuhfah(TUHFAH_BAB[b.id][0], TUHFAH_BAB[b.id][1])}>Baca baitnya</button></p>` : null}</header>
      <nav class="tjbk-isi"><p class="tjbk-bl">Isi bab</p>${b.materi.map((m, i) => html`<button type="button" onClick=${() => { const el = document.getElementById("sb-" + i); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "smooth" }); }}>
        <span>${no}.${i + 1}</span>${m.judul}${sudahMateri(b.id, m.id) ? html`<${Icon} n="check" s=${14} w=${3} c="#0E9F7E" />` : null}</button>`)}</nav>
      ${PETA_BAB[b.id] ? html`<section class="tjbk-peta"><p class="tjbk-bl">Gambaran bab ini</p><${PetaHukum} id=${PETA_BAB[b.id]} ringkas />
        <button type="button" class="tq-semua" onClick=${() => nav.go("tajwidPeta", { id: PETA_BAB[b.id] })}>Buka peta dengan contoh ayat<${Icon} n="right" s=${15} /></button></section>` : null}
      ${b.materi.map((m, i) => html`<${Subbab} key=${m.id} b=${b} m=${m} i=${i} no=${no} tamu=${tamu} />`)}
      ${b.materi.length > 1 ? html`<div class="tjbk-box rangkum"><p class="tjbk-bl">Rangkuman Bab ${no}</p>
        <table><tbody>${b.materi.map(m => html`<tr><th>${m.judul}</th><td>${m.inti.split(/(?<=\.)\s/)[0]}</td></tr>`)}</tbody></table></div>` : null}
      <${VideoPraktik} id=${b.id} />
      ${tanya.length ? html`<section class="tq-bank tj-tanya"><h3>Tanya jawab bab ini</h3><div class="tq-l">${tanya.map(m => html`<${BarisSoal} key=${m.id} m=${m} onPilih=${bukaSoal} />`)}</div>
        <button type="button" class="tq-semua" onClick=${() => tanyakan()}>Tanya hal lain<${Icon} n="right" s=${15} /></button></section>` : null}
      <button type="button" class="tjb-uji" style=${`--w:${b.warna}`} onClick=${() => nav.go("tajwidUji", { bab: b.id })}>
        <span class="tjb-uji-ic"><${Icon} n="award" s=${24} /></span><span class="bt-tx"><b>Latihan Bab ${no}</b><small>${r ? `Nilai terbaik ${r.best}/${r.n}${lulusBab(b.id) ? ", lulus" : ". Lulus bila benar 70%"}` : "Kerjakan soal-soal untuk menguji pemahaman bab ini."}</small></span><${Icon} n="right" s=${18} /></button>
      <div class="bt-antar">
        ${seb ? html`<button type="button" onClick=${() => nav.replace("tajwidBab", { id: seb.id })}><${Icon} n="left" s=${16} /><span><small>Bab ${no - 1}</small><b>${seb.judul}</b></span></button>` : html`<span></span>`}
        ${ses ? html`<button type="button" class="kn" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><span><small>Bab ${no + 1}</small><b>${ses.judul}</b></span><${Icon} n="right" s=${16} /></button>` : null}</div>
      ${b.materi.length > 1 ? html`<${NavSubbab} b=${b} no=${no} />` : null}
    </div></div>`;
}
// v19.10 bilah lengket di bawah halaman bab: subbab yang sedang dibaca, kemajuan, dan lompat ke subbab sebelum/berikutnya
const keSubbab = i => { const el = document.getElementById("sb-" + i); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "smooth" }); };
function NavSubbab({ b, no }) {
  const [i, setI] = useState(-1), n = b.materi.length;
  useEffect(() => {
    let raf = 0;
    const cek = () => { raf = 0; let k = -1; for (let j = 0; j < n; j++) { const el = document.getElementById("sb-" + j); if (el && el.getBoundingClientRect().top < innerHeight * 0.45) k = j; } setI(k); };
    const f = () => { if (!raf) raf = requestAnimationFrame(cek); };
    addEventListener("scroll", f, { passive: true }); cek(); return () => { removeEventListener("scroll", f); if (raf) cancelAnimationFrame(raf); };
  }, [b.id]);
  if (i < 0) return null;
  const m = b.materi[i];
  return html`<nav class="tjbk-nav" aria-label="Pindah subbab">
    <button type="button" aria-label="Subbab sebelumnya" disabled=${i === 0} onClick=${() => keSubbab(i - 1)}><${Icon} n="left" s=${18} /></button>
    <div><small>${no}.${i + 1} dari ${n}</small><b>${m.judul}</b><i class="tjbk-nav-bar"><i style=${`transform:scaleX(${(i + 1) / n})`}></i></i></div>
    <button type="button" aria-label="Subbab berikutnya" disabled=${i === n - 1} onClick=${() => keSubbab(i + 1)}><${Icon} n="right" s=${18} /></button></nav>`;
}
export const TajwidMateri = ({ bab, i = 0 }) => html`<${TajwidBab} id=${bab} fokus=${i} />`;

// ---------- animasi kecil ----------
const Ketukan = ({ n }) => { const [a, b] = String(n).split("–").map(Number), maks = b || a;
  return html`<div class="tjk" style=${`--n:${maks}`} aria-label=${`Panjang ${n} harakat`}>${Array.from({ length: maks }, (_, i) => html`<i class=${i < a ? "wajib" : "boleh"} style=${`--i:${i}`}></i>`)}<b>${n} harakat</b></div>`; };
const Rumus = ({ r }) => html`<div class="tjr"><span class="tjr-a" dir="rtl">${r[0]}</span><i>+</i><span class="tjr-b" dir="rtl">${r[1]}</span><i>dibaca</i><span class="tjr-c">${r[2]}</span></div>`;
const Dengung = () => html`<div class="tjd" aria-hidden="true"><svg viewBox="0 0 200 40"><path d="M0 20 Q12.5 4 25 20 T50 20 T75 20 T100 20 T125 20 T150 20 T175 20 T200 20 T225 20 T250 20" /></svg><b>dengung dari hidung</b></div>`;
const Pantul = ({ h }) => html`<div class="tjp2"><span dir="rtl">${h}</span><b>memantul</b></div>`;

// ---------- Latihan singkat di akhir subbab: ketuk kata di ayat ----------
function contohBank(id) { const a = (SOAL[id] || []).slice(0, 6); return a.length ? a : (CONTOH[id] || []); }
function CobaTemukan({ bank, judul }) {
  const siap = useArab(), [n, setN] = useState(0), [st, setSt] = useState({ salah: 0, ok: false, gi: -1 });
  const c = bank[n % bank.length], [s, a, rng] = c, target = new Set(rng.map(r => r[0])), buka = st.ok || st.salah >= 2;
  const ketuk = gi => { if (buka) return; if (target.has(gi)) { setSt({ ...st, ok: true, gi }); getar(12); catatHarian("benar"); } else { setSt({ ...st, salah: st.salah + 1, gi }); getar([30, 40, 30]); } };
  const g = siap ? kelompokAyat(s, a) : [];
  return html`<div class="tjct">
    <p class="tjct-t">Ketuk kata yang dibaca <b>${judul}</b>:</p>
    <div class=${"tjh-ayat" + (st.salah && !buka ? " goyang" : "")} key=${n + "-" + st.salah}>
      ${siap ? html`<div class="tjh-kata" dir="rtl">${g.map((w, gi) => html`<button type="button" class=${"tjh-k" + (buka && target.has(gi) ? " benar" : "") + (!st.ok && st.gi === gi ? " salah" : "")} onClick=${() => ketuk(gi)}>${buka ? isiKata(w, rng.filter(x => x[0] === gi)) : w}</button>`)}</div>` : html`<${Kerangka} n=${2} jenis="teks" />`}
      <small class="tjh-sumber">QS. ${namaAyat(s, a)}</small></div>
    ${st.ok || st.salah ? html`<div class=${"bl-umpan " + (st.ok ? "ok" : "no")}><b>${st.ok ? "Benar" : buka ? "Jawabannya ditandai hijau" : "Belum tepat, coba sekali lagi"}</b></div>` : null}
    <div class="tjc-b"><button type="button" onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${17} />Dengarkan qari</button>
      ${bank.length > 1 ? html`<button type="button" onClick=${() => { setN(n + 1); setSt({ salah: 0, ok: false, gi: -1 }); }}><${Icon} n="repeat" s=${16} />Ayat lain</button>` : null}</div>
  </div>`;
}

// ---------- soal: dari daftar soal bab + contoh ayat otomatis ----------
function soalBab(b) {
  const manual = (b.soal || []).map(([t, p, k, j]) => { const o = acak(p.map((x, i) => [x, i === k])); return { t, p: o.map(x => x[0]), benar: o.findIndex(x => x[1]), j }; });
  const ids = b.materi.filter(m => m.contoh && (CONTOH[m.contoh] || []).length).map(m => m.contoh), otomatis = [];
  if (ids.length >= 2) for (const id of acak(ids).concat(acak(ids)).slice(0, 6)) {
    const c = acak(CONTOH[id])[0], lain = acak(ids.filter(x => x !== id)).slice(0, 3), pil = acak([id, ...lain]);
    otomatis.push({ t: "Bagian yang ditandai dibaca dengan hukum …", ayat: c, p: pil.map(x => LABEL_HUKUM[x]), benar: pil.indexOf(id), j: (materiDari(id)[1] || {}).inti, hukum: id });
  }
  return acak(manual.concat(otomatis)).slice(0, 8);
}
function Kuis({ judul, sub, buat, simpan, ujung }) {
  const siap = useArab(), [soal, setSoal] = useState(buat), [i, setI] = useState(0), [jawab, setJawab] = useState(null), [skor, setSkor] = useState(0);
  const selesai = i >= soal.length, q = soal[i];
  const pilih = k => { if (jawab != null) return; setJawab(k); const ok = k === q.benar; getar(ok ? 12 : [30, 40, 30]); if (ok) { setSkor(x => x + 1); tambahXP(5); catatHarian("benar"); } };
  const lanjut = () => { const n = i + 1; setJawab(null); setI(n); if (n >= soal.length) simpan(skor, soal.length); };
  if (!soal.length) return html`<div class="tja fq tj"><${Kepala} judul=${judul} /><div class="wrap"><p class="small">Belum ada soal.</p></div></div>`;
  return html`<div class="tja fq tj bl"><${Kepala} judul=${judul} sub=${selesai ? "Hasil" : `Soal ${i + 1} dari ${soal.length}`} />
    <div class="wrap">${selesai ? html`<div class="bl-hasil">
        <div class="bl-skor"><b>${skor}</b><span>dari ${soal.length}</span></div>
        <p class="bl-pesan">${skor / soal.length >= 0.7 ? "Lulus. Lanjutkan ke bab berikutnya." : "Belum lulus (minimal 70%). Baca ulang babnya, lalu coba lagi."}</p>
        ${ujung || null}
        <button type="button" class="bt-mulai" onClick=${() => { setSoal(buat()); setI(0); setJawab(null); setSkor(0); }}><${Icon} n="undo" s=${18} />Ulangi dengan soal baru</button>
        <button type="button" class="bl-kembali" onClick=${() => nav.back()}>Kembali</button></div>`
      : html`<div class="bl-bar"><i style=${`transform:scaleX(${(i + (jawab != null ? 1 : 0)) / soal.length})`}></i></div>
        <div class="bl-tanya teks"><small>${sub || "Pilih jawaban yang benar"}</small><b>${q.t}</b>
          ${q.ayat ? (siap ? html`<${AyatSorot} c=${q.ayat} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`) : null}
          ${q.ayat ? html`<button type="button" class="bl-dengar" onClick=${() => putarContoh(q.ayat[0], q.ayat[1])}><${Icon} n="volume" s=${16} />${SURAH[q.ayat[0] - 1][0]} : ${q.ayat[1]}</button>` : null}</div>
        <div class="bl-pilih mk">${q.p.map((t, k) => { const st = jawab == null ? "" : k === q.benar ? " benar" : k === jawab ? " salah" : " redup";
          return html`<button type="button" class=${st} onClick=${() => pilih(k)}><b>${t}</b>${jawab != null && k === q.benar ? html`<${Icon} n="check" s=${18} w=${3} />` : jawab === k ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`; })}</div>
        ${jawab != null ? html`<div class=${"bl-umpan " + (jawab === q.benar ? "ok" : "no")}><b>${jawab === q.benar ? "Benar" : "Belum tepat"}</b>${q.j ? html`<p>${q.j}</p>` : null}</div>
          <button type="button" class="bt-mulai" onClick=${lanjut}>${i + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil"}<${Icon} n="right" s=${18} /></button>` : null}`}
    </div></div>`;
}
export function TajwidUji({ bab }) {
  useApp();
  const b = babById(bab);
  if (!b) return null;
  const simpan = (skor, n) => { const o = hasilBab(), r = o[b.id]; o[b.id] = { best: Math.max(skor, (r && r.best) || 0), n, ts: Date.now() }; LS.tulis("mq:tj-bab", o); if (skor / n >= 0.7) tambahXP(25); };
  const idx = BAB.indexOf(b), ses = BAB[idx + 1];
  return html`<${Kuis} judul=${"Latihan: " + b.judul} buat=${() => soalBab(b)} simpan=${simpan}
    ujung=${ses ? html`<button type="button" class="tjb-dalil" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><span class="bt-tx"><b>Bab berikutnya</b><small>${ses.judul}</small></span><${Icon} n="right" s=${16} /></button>` : null} />`;
}

// ---------- Latihan & kemajuan ----------
const PERMAINAN = [
  { id: "buru", judul: "Cari Hukum di Ayat", ket: "Ketuk kata di ayat yang dibaca dengan hukum tertentu.", ic: "أَيْنَ", buka: () => nav.go("tajwidMain", { g: "buru" }), skor: "buru" },
  { id: "sortir", judul: "Kelompokkan Hukum", ket: "Bedakan hukum yang mirip: nun, mim, alif lam, qalqalah, ra', dan mad.", ic: "حُكْم", buka: () => nav.go("tajwidMain", { g: "sortir" }), skor: "sortir" },
  { id: "harakat", judul: "Berapa Harakat?", ket: "Tentukan panjang bacaan mad: 2, 4–5, atau 6.", ic: "مَدّ", buka: () => nav.go("tajwidMain", { g: "harakat" }), skor: "harakat" },
  { id: "hukum", judul: "Kuis Hukum Bacaan", ket: "Hukum apa bagian ayat yang ditandai? Semua jenis hukum.", ic: "سُؤَال", buka: () => nav.go("tajwidMain", { g: "hukum" }), skor: "hukum" },
];
const DASAR = [
  { judul: "Tebak Makhraj", ket: "Dari mana huruf yang tampil keluar? Lima pilihan makhraj.", ic: "مَخْرَج", buka: () => nav.go("bukuLatihan", { mode: "makhraj" }), skor: "makhraj" },
  { judul: "Kenali Huruf", ket: "Pilih nama huruf hijaiyah yang tampil. Cocok untuk jilid 1.", ic: "أ ب ت", buka: () => nav.go("bukuLatihan", { mode: "huruf" }), skor: "huruf" },
];
const teksSkor = r => r ? `Nilai terbaik ${r.best} dari ${r.n}` : "";
const terbaik = k => (skorTerbaik(k) || {}).best || 0;
const LENCANA = [
  ["Langkah pertama", "Mempelajari materi pertama", () => Object.keys(materiDibaca()).length > 0],
  ["Ahli makhraj", "Lulus latihan bab Makharijul Huruf", () => lulusBab("makhraj")],
  ["Hukum nun", "Lulus latihan bab Nun Sukun & Tanwin", () => lulusBab("nun")],
  ["Hukum mad", "Lulus latihan bab Hukum Mad", () => lulusBab("mad")],
  ["Teliti membaca", "Cari Hukum di Ayat, 10 benar", () => terbaik("buru") >= 10],
  ["Tepat membedakan", "Kelompokkan Hukum, 10 benar", () => terbaik("sortir") >= 10],
  ["Istiqamah", "Belajar 7 hari berturut-turut", () => infoXP().runtun >= 7],
  ["Khatam pelajaran", "Menyelesaikan semua bab", () => BAB.every(b => statusBab(b).selesai)],
];
const BarisLatih = ({ p }) => { const r = skorTerbaik(p.skor);
  return html`<button type="button" onClick=${p.buka}><span><b>${p.judul}</b><small>${p.ket}</small>${r ? html`<em>${teksSkor(r)}</em>` : null}</span><i dir="rtl">${p.ic}</i></button>`; };
function TabMain() {
  const x = infoXP(), o = harian(), total = BAB.reduce((s, b) => s + b.materi.length, 0), dibaca = Object.keys(materiDibaca()).length, lulus = BAB.filter(b => lulusBab(b.id)).length;
  return html`<div class="tj-latih">
    <div class="tq-fihris"><section><h3>Hukum bacaan di ayat</h3><div>${PERMAINAN.map(p => html`<${BarisLatih} key=${p.id} p=${p} />`)}</div></section>
      <section><h3>Mengenal huruf</h3><div>${DASAR.map(p => html`<${BarisLatih} key=${p.skor} p=${p} />`)}</div></section></div>
    <section class="tj-maju"><h3>Kemajuan saya</h3>
      <dl><div><dt>Materi dibaca</dt><dd>${dibaca} dari ${total}</dd></div><div><dt>Latihan bab lulus</dt><dd>${lulus} dari ${BAB.length}</dd></div>
        <div><dt>Belajar berturut-turut</dt><dd>${x.runtun || 0} hari</dd></div><div><dt>Tingkat</dt><dd>${namaLevel(x.level)}, ${x.xp} poin</dd></div></dl>
      <i class="tj-bar" role="img" aria-label=${`${POIN_LEVEL - x.sisa} poin lagi ke tingkat berikutnya`}><i style=${`transform:scaleX(${x.sisa / POIN_LEVEL})`}></i></i>
      <h4>${targetTercapai(o) ? "Target hari ini tercapai" : "Target hari ini"}</h4>
      <ul class="tj-cek">${TARGET.map(([k, t, n]) => { const v = Math.min(n, o[k] || 0); return html`<li class=${v >= n ? "ok" : ""}><${Icon} n="check" s=${13} w=${3} /><span>${t}</span><small>${v} dari ${n}</small></li>`; })}</ul>
      <h4>Lencana</h4>
      <ul class="tj-cek">${LENCANA.map(([j, k, f]) => html`<li class=${f() ? "ok" : ""}><${Icon} n="award" s=${14} /><span><b>${j}</b><small>${k}</small></span></li>`)}</ul>
      <p class="bt-catat">Kemajuan tersimpan di HP ini saja.</p></section>
  </div>`;
}

// ---------- Buku ----------
const TabBuku = () => html`<div class="tja-buku"><${LanjutEbook} menu="tajwid" /><${RakEbook} menu="tajwid" /><${BukaJazariyah} /><${Lanjutkan} menu="tajwid" /><${RakPdf} menu="tajwid" /><${PenandaDaftar} menu="tajwid" />
    <p class="bt-catat">Bacaan disusun dengan bantuan AI dari buku yang dipakai pondok, tersimpan di HP dan bisa dibaca tanpa internet.</p></div>`;

// ---------- Permainan ----------
export function TajwidMain({ g }) {
  useApp();
  if (g === "buru") return html`<${Pemburu} />`;
  if (g === "sortir") return html`<${Sortir} />`;
  if (g === "harakat") return html`<${Harakat} />`;
  if (g === "hukum") return html`<${Kuis} judul="Kuis Hukum Bacaan" sub="Bacaannya boleh didengarkan dulu" buat=${soalHukum}
    simpan=${(s, n) => { simpanSkor("hukum", s, n); catatHarian("main"); }} />`;
  return null;
}
function soalHukum() {
  const out = [];
  for (const kel of acak(KELOMPOK_HUKUM.concat(KELOMPOK_HUKUM))) {
    if (out.length >= 10) break;
    const ada = kel.filter(id => (CONTOH[id] || []).length), id = acak(ada)[0]; if (!id) continue;
    const c = acak(CONTOH[id])[0], lain = acak(ada.filter(x => x !== id)).slice(0, 3), pil = acak([id, ...lain]);
    out.push({ t: "Hukum bacaan pada bagian yang ditandai adalah …", ayat: c, p: pil.map(x => LABEL_HUKUM[x]), benar: pil.indexOf(id), j: (materiDari(id)[1] || {}).inti });
  }
  return out;
}
