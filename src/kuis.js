// v7.8 Kuis Islami (keputusan pengguna 17 Des 2026). v7.9: soal baru tiap 2 hari — putaran Senin–Selasa, Rabu–Kamis, Jum'at–Ahad
// (5 soal, sama untuk semua akun, satu kali main per putaran); papan juara = jumlah skor putaran dalam satu pekan (maks. 15).
// Staf & wali masuk papan juara; tamu boleh main, skornya hanya di HP. Tanpa notifikasi.
// Soal TIDAK dikarang — disusun otomatis dari data aplikasi yang bersumber:
//  lanjutan ayat (teks Mushaf Standar Indonesia Kemenag, Juz 30 + Al-Fatihah), Asmaul Husna (riwayat HR. At-Tirmidzi),
//  doa harian (Kumpulan Doa + sumber hadits), dan data surah (nomor, jumlah ayat, arti nama, Makkiyah/Madaniyah, awal juz — mushaf Kemenag).
// Skor tersimpan: mk_kuis/<putaran>__<pelaku> {pekan, putaran, oleh, skor 0–5, ms, ts} (data v7.8 tanpa putaran = putaran Senin) — rules: hanya buat milik sendiri, tidak bisa diubah.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, Seg, Btn, Kerangka } from "./ui.js";
import { S, all, put } from "./store.js";
import { dengarKuis } from "./store.js";
import * as L from "./logic.js";
import { SURAH, JUZ } from "./quran_meta.js";
import { pasangHuruf } from "./quran.js";
import { pelaku, infoPelaku } from "./kabar.js";
import { useHarian, rng, acak, hashStr, namaSurah } from "./hariini.js";
import { Ikon } from "./ikon.js";
import { Kepala, Pilihan, Beruntun, Rayakan, Bintang3, catatMisi, getar, puji, bilang } from "./kuis_dasar.js";
import { Tetes, Lebah } from "./kebun.js";
import { bunyi, bicara, semangat, bacaNanti, izinAyat, hentiAyat, TombolAyat } from "./kuis_suara.js";
import { idPemain } from "./kuis_pemain.js";

const MUSHAF = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
export const JUMLAH = 5;
// pekan = tanggal Senin (WIB)
export const pekanIni = (t = L.today()) => L.addDays(t, -((L.hariDari(t) + 6) % 7));
export const pekanLalu = () => L.addDays(pekanIni(), -7);
const fmtPendek = t => { const d = L.parseYmd(t); return d.getDate() + " " + L.BULAN[d.getMonth()]; };
export const labelPekan = (pk = pekanIni()) => fmtPendek(pk) + " – " + fmtPendek(L.addDays(pk, 6));
// putaran 2 harian di dalam pekan: Senin (Sen–Sel), Rabu (Rab–Kam), Jum'at (Jum–Ahad)
const AWAL_PUT = [0, 0, 2, 2, 4, 4, 4];
export const putaranIni = (t = L.today()) => { const pk = pekanIni(t), g = (L.hariDari(t) + 6) % 7; return L.addDays(pk, AWAL_PUT[g]); };
const HARI_PUT = { 0: ["Senin", "Selasa", "Rabu"], 2: ["Rabu", "Kamis", "Jum'at"], 4: ["Jum'at", "Ahad", "Senin"] };
export const infoPutaran = (pt = putaranIni()) => { const g = (L.hariDari(pt) + 6) % 7, [a, b, n] = HARI_PUT[g] || HARI_PUT[0], akhir = L.addDays(pt, g === 4 ? 2 : 1);
  return { label: `${a}–${b}, ${fmtPendek(pt)}–${fmtPendek(akhir)}`, sampai: b, baru: n }; };
export const MAKS_PEKAN = 15;

// ---------- penyusun soal ----------
export const ambil = (r, l) => l[Math.floor(r() * l.length)];
// kata dasar kasar (buang awalan/akhiran) agar arti yang mirip ("Berkuasa"–"Kuasa", "Pengampun"–"Ampun") tidak jadi pengecoh
const AWAL = ["meng", "mem", "men", "me", "peng", "pem", "pen", "pe", "ber", "ter", "ke", "di", "se"], AKHIR = ["kan", "nya", "an", "i"];
const dasar = w => { for (const p of AWAL) if (w.startsWith(p) && w.length - p.length >= 4) { w = w.slice(p.length); break; } for (const x of AKHIR) if (w.endsWith(x) && w.length - x.length >= 4) { w = w.slice(0, -x.length); break; } return w; };
const pangkal = t => String(t).toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
  .filter(w => w.length > 2 && !["yang", "maha", "lagi", "dan", "segala", "pemberi", "memberi", "atas", "para", "dari", "penuh", "sangat"].includes(w)).map(dasar);
export const mirip = (a, b) => { const x = pangkal(a), y = pangkal(b); return x.some(w => y.some(v => w === v || (w.length >= 4 && v.length >= 4 && (w.includes(v) || v.includes(w))))); };
// pilih n pengecoh dari daftar (urutan acak) yang lolos syarat
export function pengecoh(r, kandidat, ok, n = 3) { const out = []; for (const c of acak(kandidat, Math.floor(r() * 1e9))) { if (out.length >= n) break; if (ok(c, out)) out.push(c); } return out; }
export function susun(r, benar, salah) { const op = acak([benar, ...salah], Math.floor(r() * 1e9)); return { opsi: op, benar: op.indexOf(benar) }; }

export function soalLanjut(H, r, hanya) {
  const MAKS = 110, calon = [];
  Object.keys(H.pendek).forEach(k => {
    if (hanya && !hanya.includes(Number(k))) return;
    const s = Number(k), a = H.pendek[k], unik = t => a.filter(x => x === t).length === 1;
    for (let n = 1; n < a.length; n++) { const t1 = a[n - 1], t2 = a[n]; if (t1.length <= MAKS && t2.length <= MAKS && unik(t1) && unik(t2)) calon.push([s, n]); }
  });
  for (let coba = 0; coba < 20; coba++) {
    const [s, n] = ambil(r, calon), a = H.pendek[s], benar = a[n];
    const lain = a.map((t, i) => [t, i]).filter(([t, i]) => i !== n && i !== n - 1 && t.length <= MAKS && t !== benar).map(([t]) => t);
    const sl = pengecoh(r, [...new Set(lain)], (c, o) => !o.includes(c)); if (sl.length < 3) continue;
    const { opsi, benar: b } = susun(r, benar, sl);
    return { jenis: "Lanjutan ayat", t: `Lanjutkan ayat berikut (QS. ${namaSurah(s)}: ${n})`, ar: a[n - 1], opsi: opsi.map(x => ({ ar: x })), benar: b,
      sumber: `QS. ${namaSurah(s)}: ${n}–${n + 1} · ${MUSHAF}`, buka: ["quranAyat", { s, a: n }], bukaT: "Baca surahnya" };
  }
  return null;
}
function soalAsma(H, r) {
  const i = Math.floor(r() * H.asma.length), [lt, ar, arti] = H.asma[i], arah = r() < 0.5;
  const sl = pengecoh(r, H.asma.filter((_, j) => j !== i), (c, o) => !mirip(c[2], arti) && !o.some(x => mirip(x[2], c[2])));
  const { opsi, benar } = susun(r, H.asma[i], sl);
  const dasar = { jenis: "Asmaul Husna", sumber: "Asmaul Husna riwayat HR. At-Tirmidzi", buka: ["dzikirBaca", { k: "asmaul-husna" }], bukaT: "Lihat 99 Asmaul Husna" };
  return arah ? { ...dasar, t: `Apa arti Asmaul Husna "${lt}"?`, ar, opsi: opsi.map(x => ({ t: x[2] })), benar }
    : { ...dasar, t: `Asmaul Husna yang berarti "${arti}" adalah …`, opsi: opsi.map(x => ({ t: x[0], ark: x[1] })), benar };
}
function soalDoa(H, r) {
  const pool = H.doa.filter(x => x[0] === "keseharian" && /^Doa /.test(x[2]) && x[3].length <= 200);
  const x = ambil(r, pool), nm = d => d[2].replace(/^Doa /, "").replace(/^./, c => c.toUpperCase());
  const sl = pengecoh(r, pool.filter(d => d !== x), (c, o) => nm(c) !== nm(x) && !o.some(d => nm(d) === nm(c)));
  const { opsi, benar } = susun(r, x, sl);
  return { jenis: "Doa harian", t: "Doa berikut adalah doa …", ar: x[3], lt: x[4], opsi: opsi.map(d => ({ t: nm(d) })), benar,
    sumber: `${x[2]} · ${x[6]}`, buka: ["dzikirBaca", { k: "doa", s: x[0], i: x[1] }], bukaT: "Buka doanya" };
}
const DIKENAL = [1, 2, 3, 12, 18, 19, 36, 55, 56, 67, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
export function soalSurah(r, sub, hanya) {
  const s = ambil(r, hanya || DIKENAL), [nm, , arti, jml, gol] = SURAH[s - 1], dasar = { jenis: "Mengenal surah", sumber: MUSHAF, buka: ["quranAyat", { s, a: 1 }], bukaT: "Buka surahnya" };
  const angka = (benar, lo, hi) => { const c = []; for (let v = Math.max(lo, benar - 6); v <= Math.min(hi, benar + 6); v++) if (v !== benar) c.push(v);
    const sl = pengecoh(r, c, (v, o) => !o.includes(v)); const op = [benar, ...sl].sort((a, b) => a - b); return { opsi: op.map(v => ({ t: String(v) })), benar: op.indexOf(benar) }; };
  if (sub === "urut") return { ...dasar, t: `Surah ${nm} adalah surah ke-berapa dalam Al-Qur'an?`, ...angka(s, 1, 114) };
  if (sub === "ayat") return { ...dasar, t: `Berapa jumlah ayat surah ${nm}?`, ...angka(jml, 3, 286) };
  if (sub === "jenis") return { ...dasar, t: `Surah ${nm} tergolong surah …`, opsi: [{ t: "Makkiyah" }, { t: "Madaniyah" }], benar: gol === "Makkiyah" ? 0 : 1, sumber: MUSHAF + " (keterangan surah)" };
  if (sub === "juz") {
    const awal = JUZ.map((x, j) => [j + 1, x[0], x[1]]).filter(x => x[2] === 1 && x[0] > 1), [j, sb] = ambil(r, awal).slice(0, 2);
    const sl = pengecoh(r, [...new Set(JUZ.map(x => x[0]).filter(v => v !== sb))], (v, o) => !o.includes(v));
    const { opsi, benar } = susun(r, sb, sl);
    return { ...dasar, t: `Juz ${j} diawali dengan surah …`, opsi: opsi.map(v => ({ t: namaSurah(v) })), benar, buka: ["quranAyat", { s: sb, a: 1 }] };
  }
  // arti nama surah
  const sl = pengecoh(r, SURAH.map((x, i) => i + 1).filter(v => v !== s), (v, o) => !mirip(SURAH[v - 1][2], arti) && SURAH[v - 1][2] !== arti && !o.some(u => SURAH[u - 1][2] === SURAH[v - 1][2]));
  const { opsi, benar } = susun(r, s, sl);
  return { ...dasar, t: `Arti nama surah ${nm} adalah …`, opsi: opsi.map(v => ({ t: SURAH[v - 1][2] })), benar };
}
const _soal = {};
export function soalPekan(H, pk = putaranIni()) {
  if (_soal[pk]) return _soal[pk];
  const r = rng(hashStr("kuis:" + pk)), sub = acak(["urut", "ayat", "arti", "jenis", "juz"], Math.floor(r() * 1e9));
  const jenis = acak(["lanjut", "asma", "doa", "surah", r() < 0.5 ? "lanjut" : "surah2"], Math.floor(r() * 1e9));
  const l = jenis.map(j => j === "lanjut" ? soalLanjut(H, r) : j === "asma" ? soalAsma(H, r) : j === "doa" ? soalDoa(H, r) : soalSurah(r, j === "surah" ? sub[0] : sub[1])).filter(Boolean);
  return (_soal[pk] = l.slice(0, JUMLAH));
}

// ---------- skor ----------
// v9.36 nama tambahan (kuis_pemain.js) main sendiri di HP; hanya pemain utama yang masuk papan juara
const kunciLokal = pk => `mq:kuis:${pelaku() || "tamu"}${idPemain() ? "#" + idPemain() : ""}:${pk}`;
export function hasilSaya(pk = putaranIni()) {
  let lok = null; try { lok = JSON.parse(localStorage.getItem(kunciLokal(pk)) || "null"); } catch (e) { }
  const p = idPemain() ? "" : pelaku(), d = p ? (S.data.kuis || {})[pk + "__" + p] : null;
  if (lok) return lok; if (d) return { skor: d.skor, ms: d.ms, ts: d.ts }; return null;
}
async function simpanHasil(pk, h) {
  try { localStorage.setItem(kunciLokal(pk), JSON.stringify(h)); } catch (e) { }
  const p = pelaku(); if (!p || idPemain()) return;
  await put("kuis", pk + "__" + p, { pekan: pekanIni(pk), putaran: pk, oleh: p, skor: h.skor, ms: h.ms, ts: h.ts });
}
export function papan(pk) {
  const per = {}; all("kuis").filter(x => x.pekan === pk && x.oleh).forEach(x => { const o = per[x.oleh] || (per[x.oleh] = { oleh: x.oleh, skor: 0, ms: 0, ts: 0, n: 0 }); o.skor += x.skor || 0; o.ms += x.ms || 0; o.ts = Math.max(o.ts, x.ts || 0); o.n++; });
  const l = Object.values(per).sort((a, b) => b.skor - a.skor || a.ms - b.ms || a.ts - b.ts);
  let rk = 0, prev = null; return l.map((x, i) => { if (!prev || prev.skor !== x.skor || prev.ms !== x.ms) rk = i + 1; prev = x; return { ...x, rk }; });
}
export const fmtDurasi = ms => { const d = Math.max(1, Math.round((ms || 0) / 1000)), m = Math.floor(d / 60); return m ? `${m} mnt ${d % 60} dtk` : `${d} dtk`; };
const pesanSkor = s => s >= 5 ? "MasyaAllah, semua benar!" : s >= 4 ? "Bagus sekali, hampir sempurna." : s >= 3 ? "Lumayan, terus belajar ya." : "Tidak apa-apa, coba lagi di putaran berikutnya.";
const pakaiPapan = () => { if (pelaku()) dengarKuis([pekanIni(), pekanLalu()]); };

// ---------- tampilan ----------
const Arab = ({ t, cls = "" }) => html`<p class=${"kz-ar " + cls} dir="rtl">${t}</p>`;
function Opsi({ o, i, pilih, benar, onPilih }) {
  const sudah = pilih != null, st = !sudah ? "" : i === benar ? " benar" : i === pilih ? " salah" : " redup";
  return html`<button type="button" class=${"kz-op" + st + (o.ar ? " arab" : "")} disabled=${sudah} onClick=${() => onPilih(i)}>
    <span class="kz-op-h" aria-hidden="true">${"ABCD"[i]}</span>
    <span class="kz-op-t">${o.ar ? html`<span dir="rtl" class="kz-op-ar">${o.ar}</span>` : html`${o.t}${o.ark ? html` <span class="kz-op-ark" dir="rtl">${o.ark}</span>` : null}`}</span>
    ${sudah && i === benar ? html`<${Icon} n="check" s=${18} />` : sudah && i === pilih ? html`<${Icon} n="x" s=${18} />` : null}</button>`;
}
function Soal({ q, no, pilih, onPilih }) {
  return html`<div class="kz-soal"><p class="kz-jenis">${q.jenis}</p><h2 class="kz-t">${q.t}</h2>
    ${q.ar ? html`<${Arab} t=${q.ar} />` : null}${q.lt ? html`<p class="kz-lt">${q.lt}</p>` : null}
    <div class="kz-ops" role="group" aria-label=${"Pilihan jawaban soal " + no}>${q.opsi.map((o, i) => html`<${Opsi} o=${o} i=${i} pilih=${pilih} benar=${q.benar} onPilih=${onPilih} />`)}</div></div>`;
}
function Bahas({ q, pilih }) {
  const ok = pilih === q.benar, b = q.opsi[q.benar];
  return html`<div class=${"kz-bahas" + (ok ? " ok" : "")}><b>${ok ? "Benar" : pilih == null ? "Jawaban" : "Belum tepat"}</b>
    ${!ok ? html`<span>Jawaban yang benar: ${b.ar ? html`<span dir="rtl" class="kz-op-ar kecil">${b.ar}</span>` : b.t}</span>` : null}
    <small>Sumber: ${q.sumber}</small>
    ${q.buka ? html`<button type="button" class="link" onClick=${() => nav.go(q.buka[0], q.buka[1])}>${q.bukaT || "Pelajari"}</button>` : null}</div>`;
}
function Papan({ pk }) {
  useApp(); const l = papan(pk), saya = pelaku(), iSaya = l.findIndex(x => x.oleh === saya), atas = l.slice(0, 10);
  if (!saya) return html`<p class="kz-kosong">Masuk dengan akun pondok agar skor Anda tampil di papan juara.</p>`;
  if (!l.length) return html`<p class="kz-kosong">${S.mode === "db" && !S.data.kuis ? "Memuat papan juara…" : "Belum ada yang main pekan ini. Jadilah yang pertama."}</p>`;
  const Baris = ({ x }) => { const p = infoPelaku(x.oleh); return html`<li class=${"kz-pp" + (x.oleh === saya ? " saya" : "") + (x.rk <= 3 ? " r" + x.rk : "")}>
    <span class="kz-pp-rk">${x.rk}</span><span class="kz-pp-n"><b>${x.oleh === saya ? "Anda" : p.nama}</b><small>${p.peran}</small></span>
    <span class="kz-pp-s"><b>${x.skor}/${MAKS_PEKAN}</b><small>${x.n} putaran · ${fmtDurasi(x.ms)}</small></span></li>`; };
  return html`<ol class="kz-papan">${atas.map(x => html`<${Baris} x=${x} key=${x.oleh} />`)}
    ${iSaya >= 10 ? html`<li class="kz-pp-sela" aria-hidden="true">…</li><${Baris} x=${l[iSaya]} />` : null}</ol>
    <p class="kz-pp-ket">${l.length} peserta · urut menurut skor, lalu waktu tercepat</p>`;
}
const lanjutan = q => q.jenis === "Lanjutan ayat" && q.buka; // soal sambung ayat: lanjutannya dibacakan qari
export function Kuis() {
  useApp(); pasangHuruf(); pakaiPapan();
  const pk = putaranIni(), pkn = pekanIni(), ip = infoPutaran(pk), { H, err } = useHarian(), [h, setH] = useState(() => hasilSaya(pk));
  const [fase, setFase] = useState("awal"), [i, setI] = useState(0), [jawab, setJawab] = useState([]), [mulai, setMulai] = useState(0), [tabP, setTabP] = useState("ini"), [raya, setRaya] = useState(null);
  const soal = H ? soalPekan(H, pk) : null, sudah = h || hasilSaya(pk);
  useEffect(() => { if (fase === "main") window.scrollTo(0, 0); }, [i, fase]);
  const pilihJawab = j => { if (jawab[i] != null) return; const n = [...jawab], q = soal[i], ok = j === q.benar; n[i] = j; setJawab(n); getar(ok ? 12 : 20); izinAyat();
    let run = 0; for (let k = i; k >= 0 && n[k] === soal[k].benar; k--) run++; bunyi(ok ? "benar" : "salah", run); if (ok) bicara(puji(i, run)); else semangat(); if (ok) catatMisi("r", run); if (lanjutan(q)) bacaNanti(q.buka[1].s, q.buka[1].a + 1, 850); };
  const lanjut = () => {
    hentiAyat(); bunyi("ketuk");
    if (i < soal.length - 1) { setI(i + 1); return; }
    const skor = soal.reduce((a, q, k) => a + (jawab[k] === q.benar ? 1 : 0), 0), hasil = { skor, ms: Math.min(3600000, Date.now() - mulai), ts: Date.now(), j: jawab };
    simpanHasil(pk, hasil); setH(hasil); setRaya({ ucap: bilang(skor >= 5 ? 3 : skor >= 4 ? 2 : skor >= 3 ? 1 : 0, "Kuis bersama"), b: skor >= 5 ? 3 : skor >= 4 ? 2 : skor >= 3 ? 1 : 0 }); setFase("hasil"); window.scrollTo(0, 0);
  };
  const kepala = html`<${Kepala} judul="Kuis bersama" />`, bungkus = x => html`<div class="kl kz-luar" style="--kw:#0E6B5D;--km:#DDF0EB">${kepala}${x}</div>`;
  if (!soal) return bungkus(html`<div class="wrap kl-isi"><div class="card">${err ? html`<p class="kz-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`);
  if (fase === "main") {
    const q = soal[i], pl = jawab[i], jw = pl != null ? { i: pl, ok: pl === q.benar } : null; let run = 0; for (let k = jawab.length - 1; k >= 0 && jawab[k] === soal[k].benar; k--) run++;
    return html`<div class="kl kl-m kz-main" style="--kw:#0E6B5D;--km:#DDF0EB"><${Kepala} judul="Kuis bersama" kanan=${run >= 2 ? html`<${Beruntun} n=${run} />` : null} />
      <div class="kbn-main"><div><p class="kl-no">Soal ${i + 1} dari ${soal.length}</p><div class="kbn-air" role="img" aria-label=${`Soal ${i + 1} dari ${soal.length}`}>${soal.map((x, k) => html`<span key=${k} class=${jawab[k] != null ? (jawab[k] === x.benar ? "ok" : "no") : k === i ? "kini" : ""}><${Tetes} s=${17} /></span>`)}</div></div><${Lebah} key=${jawab.length} mood=${jw ? (jw.ok ? "ok" : "no") : ""} kelas="diam" s=${40} /></div>
      <div class="wrap kl-isi"><div class="kl-soal" key=${i}><h2>${q.t}</h2>${q.ar ? html`<p class="kl-ar" dir="rtl">${q.ar}</p>` : null}${q.lt ? html`<p class="kl-lt">${q.lt}</p>` : null}<${Pilihan} q=${q} jw=${jw} onJawab=${j => pilihJawab(j.i)} /></div></div>
      ${jw ? html`<div class=${"kl-kaki" + (jw.ok ? " ok" : "")} role="status"><div><p class="kl-kaki-j"><b>${jw.ok ? puji(i, run) : "Belum tepat"}</b></p>${jw.ok ? null : html`<p>Jawabannya ditandai hijau.</p>`}<small>${q.sumber}</small>${lanjutan(q) ? html`<div class="gm-dua"><${TombolAyat} s=${q.buka[1].s} a=${q.buka[1].a + 1} label="Dengarkan lanjutannya" /></div>` : null}
        <button type="button" class="kl-lanjut" onClick=${lanjut}>${i < soal.length - 1 ? "Lanjut" : "Lihat hasil"}</button></div></div>` : null}</div>`;
  }
  const papanKartu = html`<${Card} title="Papan juara" cls="kz-pcard"><${Seg} small items=${[["ini", "Pekan ini"], ["lalu", "Pekan lalu"]]} value=${tabP} onChange=${setTabP} />
    <${Papan} pk=${tabP === "ini" ? pkn : pekanLalu()} />
    <p class="kz-pp-ket">Skor tiap putaran dijumlah dalam satu pekan (3 putaran, maks. ${MAKS_PEKAN}).</p></${Card}>`;
  if (sudah) return bungkus(html`<div class="wrap kz kl-isi">${raya ? html`<${Rayakan} h=${raya} />` : null}
    <div class="card kz-hasil">${raya ? html`<${Bintang3} b=${raya.b} />` : null}<span class="kz-skor"><b>${sudah.skor}</b>/${JUMLAH}</span><h2>${pesanSkor(sudah.skor)}</h2>
      <p>Selesai dalam ${fmtDurasi(sudah.ms)}. Soal baru hadir hari ${ip.baru}.</p></div>
    ${papanKartu}
    <${Card} title="Pembahasan" cls="kz-pcard">${soal.map((q, k) => html`<div class="kz-rv"><p class="kz-no">Soal ${k + 1}</p><${Soal} q=${q} no=${k + 1} pilih=${sudah.j ? sudah.j[k] : -1} onPilih=${() => { }} /><${Bahas} q=${q} pilih=${sudah.j ? sudah.j[k] : null} /></div>`)}</${Card}>
  </div>`);
  return bungkus(html`<div class="wrap kz kl-isi">
    <div class="card kz-awal"><span class="kz-awal-ic"><${Ikon} n="bintang" warna="gold" s=${44} /></span>
      <h2>Kuis ${ip.label.split(",")[0]}</h2>
      <p>${JUMLAH} soal ringan: lanjutan ayat, Asmaul Husna, doa harian, dan mengenal surah. Soal baru setiap 2 hari (Senin, Rabu, Jum'at), satu kali main tiap putaran.</p>
      <${Btn} onClick=${() => { izinAyat(); bunyi("pilih"); bicara("Bismillah, ayo mulai."); setFase("main"); setI(0); setJawab([]); setMulai(Date.now()); }}>Mulai kuis</${Btn}>
      ${!pelaku() ? html`<small>Skor tamu hanya tersimpan di HP ini.</small>` : null}</div>
    ${papanKartu}</div>`);
}

if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuis = { soalPekan, pekanIni, putaranIni };
// ---------- kartu Beranda ----------
export function KartuKuis() {
  useApp(); const h = hasilSaya(), ip = infoPutaran();
  return html`<button type="button" class="kz-kartu" onClick=${() => nav.go("kuis", { bersama: 1 })}>
    <span class="kz-kartu-ic"><${Ikon} n="bintang" warna="gold" s=${30} /></span>
    <span class="kz-kartu-t"><b>${h ? `Skor kuis Anda ${h.skor} dari ${JUMLAH}` : "Kuis Islami · soal baru"}</b>
      <small>${h ? `Soal baru hari ${ip.baru} · lihat papan juara` : `${JUMLAH} soal ringan · berlaku sampai ${ip.sampai}`}</small></span>
    <span class=${"kz-kartu-b" + (h ? " lihat" : "")}>${h ? "Lihat" : "Main"}</span></button>`;
}
