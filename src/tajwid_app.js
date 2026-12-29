// v6.88–6.90 Tajwid = "aplikasi dalam aplikasi". Isinya 15 bab dan 51 materi (tajwid_kurikulum.js), urut Muqaddimah Al-Jazariyah.
// v23.x (30 Des 2026) tampilan "Peta mulut": layar pertama = peta huruf (tajwid_mulut.js). Tiap materi satu halaman pendek, bukan satu bab panjang.
// Layar: tajwid {tab, m} (tanpa tab = peta · semua · urut · main · pilihcari · maju · iqra · buku · kitab · video), tajwidPeta {id} (= peta, langsung ke kelompoknya),
// tajwidBab {id}, tajwidMateri {bab, i, x}, tajwidUji {bab}, tajwidMain {g, h}. Tab lama "jalur" = urut. Yang jarang dipakai ada di "Semua hukum" → Bacaan lain.
// Kemajuan, poin, skor di HP saja (mq:tj-materi, mq:tj-bab, mq:tj-xp, mq:bt-skor:*). Suara hanya bacaan qari (everyayah) dan rekaman sendiri.
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { HURUF, TEMA, temaById } from "./buku_peta.js";
import { BAB, LABEL_HUKUM, KELOMPOK_HUKUM, materiDari, babById } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { tambahXP, infoXP, namaLevel, POIN_LEVEL, simpanSkor, skorTerbaik, VideoDaftar } from "./tajwid_alat.js";
import { IqraIsi, RakPdf, Lanjutkan, PenandaDaftar, IsiTab, TAB, FihrisTema, normal } from "./buku_pdf.js";
import { RakEbook, LanjutEbook } from "./ebook.js"; // v10.1
import { putarContoh } from "./quran.js";
import { SURAH } from "./quran_meta.js";
import { daftarVideo, KartuV } from "./video.js";
import { PosisiMulut, gambarMateri } from "./tajwid_gambar.js";
import { cariMateri, kataCari, memuat } from "./tajwid_cari.js";
import { cariKitab, BarisFasal, muatKitab, bukaBait, pasangPembukaTajwid } from "./kitab_baca.js";
import { LS, acak, getar, Kepala, useArab, AyatSorot, catatHarian, harian, TARGET, targetTercapai, Pemburu, Sortir, Harakat } from "./tajwid_game.js";
import { BarisSoal, soalBab as soalBank } from "./tanya_bagian.js";
import { cariTanya, cocokDekat } from "./tanya_kitab.js";
import { tanyakan } from "./s_tanya.js";
import { Sampul } from "./maktabah.js";
import { BelajarHariIni, sedangDipelajari } from "./belajar_kitab.js"; // v9.23
import { kitabById } from "./maktabah_data.js";
import { MASALAH } from "./fiqih_peta.js";
import { WARNA_HUKUM, NAMA_WARNA, videoPeta, RakVideo } from "./tajwid_peta.js"; // v19.10
import { MATERI, URUT, kunciMateri, nama, cara, kalimat1, bukaMateri, contohHukum, contohHuruf, soalHukum as soalCari, rujuk, Cuplik, AWAL, grupPeta, adaMad, warna, Peta, AlurNapas, Layar, Atas, Judul, Baris, BarisHukum, Suara, LayarPeta, KeMulut, CariDiAyat } from "./tajwid_mulut.js";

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

// ---------- pintu menu Tajwid ----------
const PETA_LAMA = { nun: "nun", mim: "mim", mad: "mad", "alif-lam": "al", qalqalah: "qal", ra: "tebal" };
const tamuKah = () => !nav.user || nav.user.kind === "tamu";
export function TajwidApp({ tab, m } = {}) {
  useApp(); const [, segar] = useState(0);
  useEffect(() => { muatKitab().then(() => segar(x => x + 1)); }, []);
  const tamu = tamuKah();
  if (tab === "semua") return html`<${SemuaHukum} tamu=${tamu} />`;
  if (tab === "urut" || tab === "jalur") return html`<${Berurutan} />`;
  if (tab === "main") return html`<${Latihan} />`;
  if (tab === "pilihcari") return html`<${PilihCari} />`;
  if (tab === "maju") return html`<${Maju} />`;
  if (tab === "iqra" && !tamu) return html`<${Lama} judul="Buku Iqra" sub="Materi tiap jilid dan cara mengajarnya"><${IqraIsi} /></${Lama}>`;
  if (tab === "buku") return html`<${Lama} judul="Buku bacaan" sub="Huruf, makhraj, dan hukum per topik"><${TabPelajaran} tamu=${tamu} /></${Lama}>`;
  if (tab === "kitab") return html`<${Lama} judul="Kitab tajwid" sub="Tuhfatul Athfal dan Al-Jazariyah"><div class="tq-baca tj-baca"><${BukaTuhfah} />${sedangDipelajari("jazariyah") ? html`<${BelajarHariIni} hanya=${["jazariyah"]} />` : html`<${BukaJazariyah} />`}</div></${Lama}>`;
  if (tab === "video") return html`<${Lama} judul="Video guru tajwid" sub="Praktik dari ustadz tajwid">${videoPeta(/./, 1).length ? html`<${RakVideo} l=${videoPeta(/./, 60)} judul="Semua video" />` : html`<p class="tj-kosong">Daftar videonya belum termuat. Sambungkan HP ke internet, lalu buka lagi halaman ini.</p>`}</${Lama}>`;
  return html`<${LayarPeta} m=${m} />`;
}
export const TajwidPeta = ({ id }) => id === "ghunnah" ? html`<${TajwidMateri} bab="ghunnah" i=${0} />` : id === "idgham" ? html`<${TajwidBab} id="idgham-huruf" />` : html`<${LayarPeta} m=${PETA_LAMA[id]} />`;
// halaman yang isinya dari bagian lain aplikasi (buku, kitab, video): kepala biasa, warna Tajwid
const Lama = ({ judul, sub, children }) => html`<div class="tja fq tj"><${Kepala} judul=${judul} sub=${sub} /><div class="wrap tja-isi">${children}</div></div>`;

// ---------- Semua hukum ----------
const LAIN = tamu => [
  tamu ? null : ["Iqra", "Materi tiap jilid dan cara mengajarnya", () => nav.go("tajwid", { tab: "iqra" })],
  ["Kitab tajwid", "Tuhfatul Athfal dan Al-Jazariyah", () => nav.go("tajwid", { tab: "kitab" })],
  ["Buku bacaan", tamu ? "Huruf, makhraj, dan hukum per topik" : "Tiga ebook tajwid, dan topik per huruf", () => nav.go("tajwid", { tab: "buku" })],
  ["Video guru", "Praktik dari ustadz tajwid", () => nav.go("tajwid", { tab: "video" })],
  ["Tanya jawab", soalBank("tajwid").length ? `${soalBank("tajwid").length} soal yang sudah ada jawabannya` : "Soal yang sudah ada jawabannya", () => nav.go("fiqihBab", { id: "tajwid" })],
  ["Warna di mushaf", "Arti tiap warna tajwid", () => nav.go("quranTajwid")],
].filter(Boolean);
const KEL_HUKUM = [...AWAL.filter(a => a[3].length).map(a => [a[1], a[0] === "nun" ? "Nun mati dan tanwin" : a[2], a[0] === "nun" ? [...a[3], "ghunnah"] : a[3]]), ["بْ ب", "Dua huruf bertemu", ["mutamatsilain", "mutajanisain", "mutaqaribain"]]];
const baca = h => sudahMateri(MATERI[h].bab.id, MATERI[h].mid);
let _cari = "";
function SemuaHukum({ tamu }) {
  const [q, setQ0] = useState(_cari), [cari, setCari] = useState(_cari), setQ = v => { _cari = v; setQ0(v); };
  useEffect(() => { if (!q.trim()) return setCari(""); const t = setTimeout(() => setCari(q), 130); return () => clearTimeout(t); }, [q]);
  const hasil = useMemo(() => cariSemua(cari), [cari, MASALAH.length]), dibaca = Object.keys(materiDibaca()).length;
  return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Semua hukum" />
      <form class="ptm-cari" onSubmit=${e => { e.preventDefault(); if (q.trim()) tanyakan(q.trim()); }}><${Icon} n="search" s=${21} w=${2.3} /><input type="search" enterkeyhint="search" value=${q} placeholder="Cari: dengung, nun mati, panjang" aria-label="Cari hukum tajwid" onInput=${e => setQ(e.target.value)} /></form>`}
    kanan=${html`<div class="ptm-sh atas0">${hasil ? html`<${HasilCari} h=${hasil} q=${cari} />` : html`
      <div class="ptm-dft satu"><${Baris} j="Belajar berurutan" k=${dibaca ? `${dibaca} dari ${URUT.length} materi sudah dibaca` : `${BAB.length} bab, ${URUT.length} materi, urutan Al-Jazariyah`} onClick=${() => nav.go("tajwid", { tab: "urut" })} /></div>
      ${KEL_HUKUM.map(([ar, t, l]) => html`<section class="ptm-sek" key=${t}><h2><span class="ptm-ar">${ar}</span>${t}</h2>${l.map(h => html`<${BarisHukum} key=${h} h=${h} cek=${baca(h)} />`)}</section>`)}
      <section class="ptm-sek"><h2>Bacaan lain</h2>${LAIN(tamu).map(([j, k, f]) => html`<${Baris} key=${j} j=${j} k=${k} onClick=${f} />`)}</section>`}
      <p class="ptm-diam">Pelafalan huruf tetap dipelajari langsung dari guru (talaqqi). Contoh bacaan memakai suara qari.</p></div>`} />`;
}

// ---------- Belajar berurutan: 15 bab ----------
const KELOMPOK_BAB = [["Dasar bacaan", ["pengantar", "makhraj", "sifat"]], ["Tebal, tipis, dan pertemuan huruf", ["tafkhim", "idgham-huruf", "dhad"]],
  ["Nun, mim, dan alif lam", ["ghunnah", "mim", "nun", "alif-lam"]], ["Panjang bacaan dan berhenti", ["mad", "waqaf", "maqthu", "ta", "hamzah"]]];
function Berurutan() {
  const l = babBerikut(), mulai = persenJalur() === 0;
  return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Belajar berurutan" k=${`${BAB.length} bab, ${URUT.length} materi, urutan Al-Jazariyah`} />
      ${l && l.b ? html`<button type="button" class="ptm-lanjut" onClick=${() => (l.m ? nav.go("tajwidMateri", { bab: l.b.id, i: l.i }) : nav.go("tajwidUji", { bab: l.b.id }))}><span><small>${mulai ? "Mulai dari sini" : "Lanjutkan"}</small><b>${l.m ? l.m.judul : "Latihan bab " + l.b.judul}</b></span><${Icon} n="right" s=${20} /></button>` : null}`}
    kanan=${html`<div class="ptm-sh atas0">${KELOMPOK_BAB.map(([j, ids]) => html`<section class="ptm-sek" key=${j}><h2>${j}</h2>${ids.map(babById).map(b => { const st = statusBab(b);
      return html`<${Baris} key=${b.id} j=${`${BAB.indexOf(b) + 1}. ${b.judul}`} k=${st.selesai ? "Selesai" : st.dibaca ? `${st.dibaca} dari ${st.n} materi dibaca` : `${st.n} materi`} cek=${st.selesai} ar=${b.ar} onClick=${() => nav.go("tajwidBab", { id: b.id })} />`; })}</section>`)}</div>`} />`;
}
export function TajwidBab({ id }) {
  useApp(); const b = babById(id);
  if (!b) return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Bab tidak ditemukan" />`} kanan=${null} />`;
  const no = BAB.indexOf(b) + 1, r = hasilBab()[b.id], seb = BAB[no - 2], ses = BAB[no], tanya = soalBank("tajwid").filter(m => (m.tj || "").split("/")[0] === b.id), th = TUHFAH_BAB[b.id], gr = AWAL.find(a => a[3].length && a[3].some(h => MATERI[h].bab === b));
  return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j=${b.judul} k=${b.ket}><p class="ptm-jar">${b.ar}</p></${Judul}>`}
    kanan=${html`<div class="ptm-sh atas0"><section class="ptm-sek">${URUT.filter(h => MATERI[h].bab === b).map(h => html`<${BarisHukum} key=${h} h=${h} no cek=${baca(h)} />`)}
        <button type="button" class="ptm-tb penuh" onClick=${() => nav.go("tajwidUji", { bab: b.id })}>Latihan bab ini</button>${r ? html`<p class="ptm-diam">Nilai terbaik ${r.best} dari ${r.n}${lulusBab(b.id) ? ", lulus" : ". Lulus bila benar 70%"}.</p>` : null}</section>
      <section class="ptm-sek"><h2>Lebih dalam</h2>
        ${gr ? html`<${Baris} j="Lihat di peta mulut" k=${gr[2]} onClick=${() => nav.go("tajwid", { m: gr[0] })} />` : null}
        ${b.hal ? html`<${Baris} j="Dalil di Al-Jazariyah" k=${b.bait} onClick=${() => bukaDalil(b.bait)} />` : null}
        ${th ? html`<${Baris} j="Tuhfatul Athfal" k=${`Untuk pemula, bait ${th[1]}${th[2] > th[1] ? " sampai " + th[2] : ""}`} onClick=${() => bukaTuhfah(th[0], th[1])} />` : null}</section>
      <div class="tj"><${VideoPraktik} id=${b.id} /></div>
      ${tanya.length ? html`<section class="ptm-sek"><h2>Tanya jawab bab ini</h2>${tanya.map(m => html`<${Baris} key=${m.id} j=${m.t} onClick=${() => bukaSoal(m)} />`)}<${Baris} j="Tanya hal lain" onClick=${() => tanyakan()} /></section>` : null}
      <div class="ptm-antar">${seb ? html`<button type="button" onClick=${() => nav.replace("tajwidBab", { id: seb.id })}><small>Bab ${no - 1}</small><b>${seb.judul}</b></button>` : html`<span></span>`}${ses ? html`<button type="button" class="kn" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><small>Bab ${no + 1}</small><b>${ses.judul}</b></button>` : null}</div></div>`} />`;
}

// ---------- satu materi / satu hukum ----------
export function TajwidMateri({ bab, i = 0, x }) {
  useApp(); const h = kunciMateri(bab, i), m = MATERI[h], siap = useArab();
  const l = h ? contohHukum(h) : [], khusus = h && x ? contohHuruf(h, x) : null, semua = khusus ? [khusus, ...l.filter(c => c[0] !== khusus[0] || c[1] !== khusus[1])] : l, [k, setK] = useState(0), [gambar, setGambar] = useState(false), ujung = useRef(null);
  useEffect(() => { if (!h) return; LS.tulis("mq:tj-akhir", { b: m.bab.id, m: m.mid }); const el = ujung.current; if (!el || !("IntersectionObserver" in window)) return; // ditandai dipelajari setelah bagian caranya terlihat
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tandaiMateri(m.bab.id, m.mid); io.disconnect(); } }, { threshold: 1 }); io.observe(el); return () => io.disconnect(); }, [h]);
  if (!h) return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Materi tidak ditemukan" />`} kanan=${null} />`;
  const c = semua.length ? semua[k % semua.length] : null, gr = grupPeta(h), mad = adaMad(h), gm = gambarMateri(m.bab.id, m.mid), tm = m.tema && temaById(m.tema), n = URUT.indexOf(h), ses = URUT[n + 1], w = WARNA_HUKUM[h], utama = gm && !gr && !mad && !m.contoh;
  const petaKecil = gr ? html`<${Peta} m=${gr[0]} asal=${gr[4]} saring=${h} />` : mad ? html`<${AlurNapas} h=${h} />` : null, tanya = soalBank("tajwid").filter(s => s.tj === m.bab.id + "/" + m.mid);
  const huruf = m.huruf && [...m.huruf];
  return html`<${Layar} kiri=${html`<${Atas} /><div class="ptm-jd" style=${warna(h)}><h1>${nama(h)}</h1>${LABEL_HUKUM[h] ? html`<p>${cara(h)}</p>` : null}
        ${c ? html`<p class="ptm-ct besar">${siap ? html`<${Cuplik} c=${c} />` : null}</p><p class="ptm-ref">${rujuk(c)}${semua.length > 1 ? html`<button type="button" class="ptm-tk" onClick=${() => setK(k + 1)}>Contoh lain</button>` : null}</p>` : m.ar ? html`<p class="ptm-jar">${m.ar}</p>` : null}</div>
      ${petaKecil ? html`<div class="ptm-luas">${petaKecil}</div>` : null}`}
    kanan=${html`<div class="ptm-sh">${c ? html`<${Suara} key=${c[0] + ":" + c[1]} c=${c} />` : null}
      <section class=${"ptm-sek" + (c ? "" : " rapat")}><p>${m.inti}</p></section>
      ${m.cara ? html`<section class="ptm-sek"><h2>Cara membacanya</h2><ol class="ptm-no">${m.cara.map(t => html`<li>${t}</li>`)}</ol></section>` : null}<i ref=${ujung} class="ptm-ujung"></i>
      ${m.awas ? html`<section class="ptm-sek"><h2>Yang sering keliru</h2><ul class="ptm-sl">${m.awas.map(t => html`<li>${t}</li>`)}</ul></section>` : null}
      ${petaKecil ? html`<section class="ptm-sek ptm-sempit"><h2>${gr ? "Hurufnya di mulut" : "Panjangnya"}</h2><button type="button" class="ptm-mini" aria-label="Buka di peta mulut" onClick=${() => nav.go("tajwid", { m: gr ? gr[0] : "mad" })}>${petaKecil}</button></section>` : null}
      ${!gr && huruf && huruf.length > 1 ? html`<section class="ptm-sek"><h2>${huruf.length} hurufnya</h2><div class="ptm-hrf">${huruf.map(z => { const hh = HURUF.find(q => q.ar === z); return html`<button type="button" disabled=${!hh} aria-label=${"Huruf " + z} onClick=${() => hh && nav.go("bukuTopik", { id: hh.id })}>${z}</button>`; })}</div></section>` : null}
      ${soalCari(h).length && LABEL_HUKUM[h] ? html`<button type="button" class="ptm-tb penuh" onClick=${() => nav.go("tajwidMain", { g: "cari", h })}>Cari ${nama(h)} di ayat</button>` : null}
      ${utama ? html`<section class="ptm-sek tj"><${PosisiMulut} t=${gm.t} d=${gm.d} cat=${gm.cat} /></section>` : null}
      ${m.poin && m.poin.length ? html`<section class="ptm-sek"><h2>Perlu diingat</h2><ul class="ptm-ti">${m.poin.map(t => html`<li>${t}</li>`)}</ul></section>` : null}
      <section class="ptm-sek"><h2>Lebih dalam</h2>${m.bahasa ? html`<p class="ptm-bhs">${m.bahasa}</p>` : null}
        ${gm && !utama ? html`<${Baris} j="Gambar mulut lebih dekat" k=${gambar ? "Tutup gambarnya" : "Penampang dan bentuk bibir"} onClick=${() => setGambar(!gambar)} />${gambar ? html`<div class="tj"><${PosisiMulut} t=${gm.t} d=${gm.d} cat=${gm.cat} /></div>` : null}` : null}
        ${m.bait && noBait(m.bait) ? html`<${Baris} j="Dalil" k=${"Al-Jazariyah, " + m.bait[0].toLowerCase() + m.bait.slice(1)} onClick=${() => bukaDalil(m.bait)} />` : null}
        ${w ? html`<${Baris} j="Warna di mushaf" k=${"Hukum ini berwarna " + NAMA_WARNA[w]} onClick=${() => nav.go("quranTajwid")} />` : null}
        ${m.lihat === "quranTajwid" ? html`<${Baris} j="Tanda waqaf di mushaf" k="Arti tiap tanda berhenti" onClick=${() => nav.go("quranTajwid")} />` : null}
        ${tm && !tamuKah() ? html`<${Baris} j="Baca di buku" k=${tm.judul} onClick=${() => nav.go("bukuTopik", { id: tm.id })} />` : null}
        ${tanya.map(s => html`<${Baris} key=${s.id} j=${s.t} k="Tanya jawab" onClick=${() => bukaSoal(s)} />`)}</section>
      <div class="tj">${m.tema ? html`<${VideoDaftar} tema=${m.tema} />` : null}<${VideoSubbab} b=${m.bab.id} m=${{ id: m.mid }} /></div>
      ${ses ? html`<div class="ptm-antar satu"><button type="button" class="kn" onClick=${() => nav.replace("tajwidMateri", { bab: MATERI[ses].bab.id, i: MATERI[ses].i })}><small>${MATERI[ses].bab === m.bab ? "Materi berikutnya" : "Bab berikutnya, " + MATERI[ses].bab.judul}</small><b>${nama(ses)}</b></button></div>` : null}</div>`} />`;
}

const bukaSoal = m => nav.go("fiqihMasalah", { id: m.id });
// pencarian: tanya jawab, materi, huruf & jilid, bait Jazariyah
function cariSemua(q) {
  if (normal(q).length < 2) return null;
  const vs = kataCari(q), bank = cariTanya(q, 40).filter(o => o.m.bab === "tajwid" && cocokDekat(o)).slice(0, 5).map(o => o.m), materi = cariMateri(q), penuh = materi.filter(o => o.c === vs.length);
  const tema = TEMA.filter(t => (t.ar && t.ar.includes(q.trim())) || vs.every(v => v.some(x => memuat(normal(t.judul + " " + t.ket), x)))).slice(0, 5);
  const video = videoPeta({ test: j => vs.every(v => v.some(x => memuat(normal(j), x))) }, 6);
  return { vs, bank, materi: (penuh.length ? penuh : materi).slice(0, 12), tema, video, bait: cariKitab("jazariyah", vs).slice(0, 4), tuhfah: cariKitab("tuhfah", vs).slice(0, 4) };
}
function HasilCari({ h, q }) {
  const kosong = !h.bank.length && !h.materi.length && !h.tema.length && !h.bait.length && !h.video.length && !h.tuhfah.length;
  return html`${h.materi.length ? html`<section class="ptm-sek">${h.materi.map(o => { const k = kunciMateri(o.b.id, o.i); return html`<${BarisHukum} key=${k} h=${k} />`; })}</section>` : null}
    ${kosong ? html`<p class="ptm-isi">Tidak ada materi yang cocok dengan "${q.trim()}".</p>` : null}
    <div class="ptm-dft satu"><${Baris} j="Tanyakan di Tanya Kitab" k=${`"${q.trim()}"`} onClick=${() => tanyakan(q.trim())} /></div>
    <div class="fq-hasil tj">
    ${h.bank.length ? html`<p class="bt-label">Sudah ada jawabannya</p><div class="tq-l">${h.bank.map(m => html`<${BarisSoal} key=${m.id} m=${m} ket=${m.ringkas} onPilih=${bukaSoal} />`)}</div>` : null}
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
// ---------- Buku per topik ----------
function TabPelajaran({ tamu }) {
  const SEG = [...TAB.tajwid, ...(tamu ? [] : [["buku", "Buku"]])];
  const [seg, setSeg0] = useState(() => { const v = LS.baca("mq:tjp-seg", "huruf"); return SEG.some(s => s[0] === v) ? v : "huruf"; });
  const setSeg = v => { setSeg0(v); LS.tulis("mq:tjp-seg", v); };
  return html`<div class="tj-pel">
    <div class="tq-chip" role="tablist" aria-label="Bagian buku">${SEG.map(([id, t]) => html`<button type="button" role="tab" key=${id} aria-selected=${seg === id} onClick=${e => { setSeg(id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}>${t}</button>`)}</div>
    <div key=${seg}>${seg === "buku" ? html`<${TabBuku} />` : html`<${IsiTab} tab=${seg} />`}</div>
  </div>`;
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

// ---------- Latihan ----------
const nilai = k => { const r = skorTerbaik(k); return r ? `Nilai terbaik ${r.best} dari ${r.n}` : ""; };
function Latihan() {
  const main = g => () => nav.go("tajwidMain", { g });
  return html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Latihan" k="Tanpa batas waktu, dengan ayat asli." />`}
    kanan=${html`<div class="ptm-sh atas0"><section class="ptm-sek"><h2>Mengenali hukum di ayat</h2>
        <${Baris} j="Dari ayat ke mulut" k="Lihat huruf sesudah nun mati, lalu sentuh di mulut" em=${nilai("kemulut")} onClick=${main("kemulut")} />
        <${Baris} j="Cari hukum di ayat" k="Pilih satu hukum, lalu temukan di ayat" em=${nilai("buru")} onClick=${() => nav.go("tajwid", { tab: "pilihcari" })} />
        <${Baris} j="Kelompokkan hukum" k="Bedakan hukum yang mirip" em=${nilai("sortir")} onClick=${main("sortir")} />
        <${Baris} j="Berapa harakat?" k="Tentukan panjang mad" em=${nilai("harakat")} onClick=${main("harakat")} />
        <${Baris} j="Kuis hukum bacaan" k="Hukum apa bagian yang ditandai" em=${nilai("hukum")} onClick=${main("hukum")} /></section>
      <section class="ptm-sek"><h2>Mengenal huruf</h2>
        <${Baris} j="Tebak makhraj" k="Dari mana huruf ini keluar" em=${nilai("makhraj")} onClick=${() => nav.go("bukuLatihan", { mode: "makhraj" })} />
        <${Baris} j="Kenali huruf" k="Cocok untuk jilid 1" em=${nilai("huruf")} onClick=${() => nav.go("bukuLatihan", { mode: "huruf" })} /></section>
      <section class="ptm-sek"><h2>Kemajuan saya</h2><${Baris} j="Nilai, target hari ini, dan lencana" k="Tersimpan di HP ini saja" onClick=${() => nav.go("tajwid", { tab: "maju" })} /></section></div>`} />`;
}
const PilihCari = () => html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Cari hukum di ayat" k="Pilih hukum yang mau dicari." />`}
  kanan=${html`<div class="ptm-sh atas0"><div class="ptm-dft satu"><${Baris} j="Campuran" k="10 soal, hukumnya berganti-ganti" em=${nilai("buru")} onClick=${() => nav.go("tajwidMain", { g: "buru" })} /></div>
    ${KEL_HUKUM.map(([, t, l]) => html`<section class="ptm-sek" key=${t}><h2>${t}</h2>${l.filter(h => soalCari(h).length).map(h => html`<${Baris} key=${h} j=${nama(h)} k=${cara(h)} em=${nilai("cari-" + h)} onClick=${() => nav.go("tajwidMain", { g: "cari", h })} />`)}</section>`)}</div>`} />`;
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
function Maju() {
  const x = infoXP(), o = harian(), total = BAB.reduce((s, b) => s + b.materi.length, 0), dibaca = Object.keys(materiDibaca()).length, lulus = BAB.filter(b => lulusBab(b.id)).length;
  return html`<${Lama} judul="Kemajuan saya" sub="Tersimpan di HP ini saja">
    <section class="tj-maju">
      <dl><div><dt>Materi dibaca</dt><dd>${dibaca} dari ${total}</dd></div><div><dt>Latihan bab lulus</dt><dd>${lulus} dari ${BAB.length}</dd></div>
        <div><dt>Belajar berturut-turut</dt><dd>${x.runtun || 0} hari</dd></div><div><dt>Tingkat</dt><dd>${namaLevel(x.level)}, ${x.xp} poin</dd></div></dl>
      <i class="tj-bar" role="img" aria-label=${`${POIN_LEVEL - x.sisa} poin lagi ke tingkat berikutnya`}><i style=${`transform:scaleX(${x.sisa / POIN_LEVEL})`}></i></i>
      <h4>${targetTercapai(o) ? "Target hari ini tercapai" : "Target hari ini"}</h4>
      <ul class="tj-cek">${TARGET.map(([k, t, n]) => { const v = Math.min(n, o[k] || 0); return html`<li class=${v >= n ? "ok" : ""}><${Icon} n="check" s=${13} w=${3} /><span>${t}</span><small>${v} dari ${n}</small></li>`; })}</ul>
      <h4>Lencana</h4>
      <ul class="tj-cek">${LENCANA.map(([j, k, f]) => html`<li class=${f() ? "ok" : ""}><${Icon} n="award" s=${14} /><span><b>${j}</b><small>${k}</small></span></li>`)}</ul>
      <p class="bt-catat">Kemajuan tersimpan di HP ini saja.</p></section>
  </${Lama}>`;
}

// ---------- Buku ----------
const TabBuku = () => html`<div class="tja-buku"><${LanjutEbook} menu="tajwid" /><${RakEbook} menu="tajwid" /><${Lanjutkan} menu="tajwid" /><${RakPdf} menu="tajwid" /><${PenandaDaftar} menu="tajwid" />
    <p class="bt-catat">Bacaan disusun dengan bantuan AI dari buku yang dipakai pondok, tersimpan di HP dan bisa dibaca tanpa internet.</p></div>`;

// ---------- Permainan ----------
export function TajwidMain({ g, h }) {
  useApp();
  if (g === "kemulut") return html`<${KeMulut} />`;
  if (g === "cari") return html`<${CariDiAyat} h=${h} />`;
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
