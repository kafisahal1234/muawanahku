// v8.45 Maktabah (المكتبة) — perpustakaan kitab pondok (permintaan pengguna 21 Des 2026, contoh tampilan: Mujadid Turats).
// Isi TIDAK diambil dari aplikasi lain: teks dari cetakan lama bebas hak cipta / data yang sudah ada di aplikasi, terjemah &
// penjelasan disusun dengan bantuan AI. Tersinkron dengan menu Fiqih (Safinah, masalah, kitab asli), Tajwid (Jazariyah, pelajaran),
// Dzikir & Doa (Arba'in), dan Al-Qur'an/Tafsir.
// Layar: maktabah (Beranda · Katalog · Pengarang), maktabahKitab {k} (info kitab), maktabahBaca {k, n, cari} (pembaca kitab).
// Disimpan di HP: mq:mk-atur2 (pengaturan baca), mq:mk-akhir (riwayat), mq:mk-simpan, mq:mk-tanda:<k>, mq:mk-stabilo:<k>.
import { PENGANTAR } from "./pengantar_kitab.js";
import { pasangCubitHuruf } from "./cubit_huruf.js";
import { Component } from "preact";
import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, Sheet, Seg, Kerangka } from "./ui.js";
import { toast } from "./store.js";
import { normal } from "./buku_pdf.js";
import { pasangHurufKitab, useHurufKitab } from "./huruf_kitab.js"; // v8.70
import { gulirEl } from "./gulir.js";
import { layarLebar } from "./common.js";
import { muatDzikir } from "./dzikir.js";
import { muatKitab, kitabSiap, muatTeks, teksSiap } from "./kitab_baca.js";
import { Sampul, warnaKitab } from "./sampul.js";
export { Sampul };
import { KITAB_TEKS } from "./kitab_teks.js"; // v8.97
import { bukaKitab } from "./fiqih.js";
import { FAN, fanById, PENGARANG, KITAB, kitabById, STATUS } from "./maktabah_data.js";
import { KataAr, LapisPena, BilahAlat, LembarLapor, pecahKata, jumlahKata, sisaKurung, WARNA_STB, TEBAL } from "./maktabah_coret.js"; // v8.50
import { kunciCoret, pasangGeser, siapkanCoret, coretBerubah, bukaCoret, tutupCoret, pantauCoret, ketCoret } from "./coret_akun.js"; // v9.21
import { halamanDari, hapusHarakat, normAr, angkaArab } from "./maktabah_isi.js"; // v8.59
import { cetakan, halamanCetak, cariHalaman } from "./halaman_cetak.js"; // v16.10
import { GESER_CETAK } from "./halaman_cetak_isi.js";
export { hapusHarakat };
import { cariRujukan, tandaTerjemah } from "./tanda_rujuk.js"; // v20.5 stabilo bagian yang dirujuk
import { paragraf } from "./paragraf.js"; // v8.51
import { Terkait } from "./terkait.js";
import { sedangBelajar, isiBelajar, tandaiSelesai, ringkasBelajar } from "./belajar_data.js"; // v9.23
import { bagianKitab } from "./belajar_soal.js";
import { bolehKelolaBuku } from "./buku_pdf.js";
import { cariTanya, cocokTegas, cocokKira, cocokDekat } from "./tanya_kitab.js"; // v9.39 jawaban cepat di hasil cari
import { kitabMasalah } from "./bank_tanya.js";
import { vonisInti } from "./susun_jawab.js";
import { PENGINGAT } from "./pengingat.js";
import { useTemaKitab, TombolTema, PilihTema, temaKitab, setTemaKitab } from "./tema_kitab.js"; // v8.55

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const tamu = () => !nav.user || nav.user.kind === "tamu";
// cetakan asli (PDF) hanya untuk akun pondok, jadi tidak ditampilkan kepada tamu
// v16.5 urutan kitab di semua daftar: per bidang (urutan FAN), lalu yang lengkap lebih dulu
const URUT_ST = { lengkap: 0, aplikasi: 0, bertahap: 1, teks: 2, rujukan: 3, segera: 4 }, nomorFan = m => FAN.findIndex(f => f.id === m.fan);
const KITAB_URUT = [...KITAB].sort((a, b) => nomorFan(a) - nomorFan(b) || URUT_ST[a.status] - URUT_ST[b.status]);
export const daftarKitab = () => (tamu() ? KITAB_URUT.filter(m => m.status !== "rujukan") : KITAB_URUT);
const bisaDibaca = m => m && (m.src === "paket" || m.src === "arbain" || m.src === "teks");
export const satuan = m => ({ jazariyah: "bab", tuhfah: "bab", arbain: "hadits", talim: "halaman", ihya: "halaman", umdah: "bab", kasyifah: "halaman", aqidah: "bagian", baiquniyah: "bagian", waraqat: "bagian", nukhbah: "bagian", ajurumiyah: "bab", tashrif: "bagian", ayyuhal: "bagian", hikam: "bagian", hidayah: "bagian", nashaih: "halaman", futuhat: "halaman", lubb: "bagian", adabdunya: "bagian", nawabigh: "bagian", minhajul: "bagian", jalalain: "surah", bulugh: "bab", riyadh: "bab" }[m.k] || (m.src === "teks" ? "halaman" : "fasal"));

// ---------- pengaturan baca ----------
const UK_MIN = 70, UK_MAKS = 240, batasUk = u => Math.max(UK_MIN, Math.min(UK_MAKS, u));
const ATUR0 = { uk: 100, harakat: 1, huruf: "naskh", malam: 0, terj: 0 };
const HURUF = [["naskh", "Naskh", '"Noto Naskh Arabic","Geeza Pro","LPMQ",serif'], ["lpmq", "Kemenag", '"LPMQ","Amiri",serif'], ["amiri", "Amiri", '"Amiri","LPMQ",serif']];
const bacaAtur = () => { const a = { ...ATUR0, ...LS.baca("mq:mk-atur2", {}) };
  if (a.malam) { if (!temaKitab()) setTemaKitab("gelap"); a.malam = 0; LS.tulis("mq:mk-atur2", a); } return a; };
// ---------- riwayat & simpanan ----------
export const riwayat = () => LS.baca("mq:mk-akhir", []);
function catatAkhir(k, n, judul, s) { const l = riwayat().filter(x => x.k !== k); l.unshift({ k, n, s, j: judul, t: Date.now() }); LS.tulis("mq:mk-akhir", l.slice(0, 8)); }
const simpanan = () => LS.baca("mq:mk-simpan", []);

// ---------- isi kitab → halaman ----------
let _arbain = null;
// v8.97 kitab besar (teks Arab): satu berkas per kitab, diunduh saat kitabnya dibuka lalu tersimpan di HP
export function useIsi(k, info) { // info = layar info kitab: kitab besar tidak perlu diunduh, daftar isinya sudah ada di KITAB_TEKS
  const m = kitabById(k), sinyal = useSinyal(), [, segar] = useState(0), [err, setErr] = useState("");
  useEffect(() => { // gagal dimuat → dicoba lagi sendiri saat sinyal kembali
    if (!m) return; setErr("");
    if (m.src === "paket" && !kitabSiap(k)) muatKitab(k).then(() => { if (!kitabSiap(k)) setErr("Kitab ini belum tersimpan di HP. Sambungkan internet sebentar, nanti terbuka sendiri."); segar(x => x + 1); });
    if (m.src === "teks" && !info && !teksSiap(m.teks)) muatTeks(m.teks).then(() => segar(x => x + 1), () => setErr("Kitab ini belum tersimpan di HP. Sambungkan internet sebentar, nanti terbuka sendiri."));
    if (m.src === "arbain" && !_arbain) muatDzikir().then(d => { _arbain = d; segar(x => x + 1); }).catch(e => setErr(e.message || "Gagal memuat"));
  }, [k, sinyal]);
  const d = m && m.src === "paket" ? kitabSiap(k) : m && m.src === "teks" ? teksSiap(m.teks) : _arbain;
  const hal = useMemo(() => (m && d ? halamanDari(m, d) : null), [k, d]);
  return { m, d, hal, err };
}

// teks Arab: matan dalam kurung ditebalkan (gaya syarah), harakat bisa dihilangkan
function TeksAr({ t, atur }) {
  const s = atur.harakat ? t : hapusHarakat(t);
  const bag = s.split(/(\([^()]{1,400}\))/g);
  return bag.map((x, i) => (i % 2 ? html`<b class="mk-matan">${x}</b>` : x));
}

function Lencana({ m }) {
  const [t, c] = STATUS[m.status] || ["", ""];
  return html`<span class=${"mk-st " + c}>${t}</span>`;
}
function KartuKitab({ m, lebar }) {
  const biasa = m.status === "lengkap" || m.status === "aplikasi"; // lencana hanya untuk yang belum lengkap, supaya tidak berulang di semua kitab
  return html`<button type="button" class=${"mk-kk" + (lebar ? " lebar" : "")} onClick=${() => nav.go("maktabahKitab", { k: m.k })}>
    <${Sampul} m=${m} /><span class="mk-kk-t"><b>${m.judul}</b>${m.kenal ? html`<small class="mk-kenal">${m.kenal}</small>` : null}<small>${(PENGARANG[m.pg] || {}).nama || ""}</small>${lebar && m.isi ? html`<em>${m.isi}</em>` : null}${biasa ? null : html`<${Lencana} m=${m} />`}</span></button>`;
}
// v8.55: setiap layar Maktabah memakai tema kitab + tombol terang/gelap yang selalu terlihat di kepala
export function Kepala({ judul, sub, kanan, gelap }) {
  useTemaKitab();
  return html`<header class=${"mk-top" + (gelap ? " gelap" : "")}><button type="button" class="mk-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${22} /></button>
    <div class="mk-tt"><b>${judul}</b>${sub ? html`<small>${sub}</small>` : null}</div><${TombolTema} kelas=${gelap ? "sempit" : ""} />${kanan || null}</header>`;
}

// ---------- pencarian ibarat (teks Arab & terjemah) di kitab yang sudah termuat ----------
function cariIbarat(q) {
  const qa = normAr(q.trim()), qi = normal(q), out = [];
  if ((qa || qi).length < 2) return out;
  for (const m of daftarKitab().filter(x => bisaDibaca(x) && x.src !== "teks")) { // kitab besar dicari dari dalam kitabnya
    const d = m.src === "paket" ? kitabSiap(m.k) : _arbain; if (!d) continue;
    halamanDari(m, d).forEach(h => h.blok.forEach(b => {
      const ar = b.ar || (b.bait || []).join(" "), nA = normAr(ar), i = qa && /[\u0600-\u06FF]/.test(qa) ? nA.indexOf(qa) : -1;
      const tr = (b.tr || "") + " " + (b.j || ""), j = i < 0 && qi.length >= 3 ? normal(tr).indexOf(qi) : -1;
      if (i >= 0 || j >= 0) out.push({ m, h, ar: i >= 0 ? hapusHarakat(ar).slice(Math.max(0, i - 30), i + qa.length + 50) : "", tr: j >= 0 ? tr.slice(Math.max(0, j - 50), j + qi.length + 70) : "" });
    }));
  }
  return out.slice(0, 40);
}

// ========== Beranda Maktabah ==========
export const Maktabah = () => html`<div class="mk"><${Kepala} judul="Maktabah" sub="المكتبة · Perpustakaan kitab pondok" /><${MaktabahIsi} /></div>`;
// isi Maktabah; tanam = di dalam menu Fiqih & Kitab (tanpa kepala sendiri)
export function MaktabahIsi({ tanam }) {
  useApp();
  const [tab, setTab0] = useState(() => LS.baca("mq:mk-tab", "beranda")), [q, setQ] = useState(""), [fan, setFan] = useState("semua"), [, segar] = useState(0);
  const setTab = t => { setTab0(t); LS.tulis("mq:mk-tab", t); };
  // v26.3 daftar kitab tidak memerlukan isi kitabnya (±13 MB): isinya baru dimuat sesudah layar tampil, atau seketika saat mulai mencari
  useEffect(() => { pasangHurufKitab(); muatDzikir().then(d => { _arbain = d; segar(x => x + 1); }).catch(() => { }); }, []);
  const mencari = !!q.trim(); useEffect(() => { let on = true; const muat = () => { if (on) muatKitab().then(() => { if (on) segar(x => x + 1); }, () => { }); }; if (mencari) { muat(); return () => { on = false; }; }
    const t = setTimeout(muat, 1500); return () => { on = false; clearTimeout(t); }; }, [mencari]);
  const nPg = new Set(daftarKitab().map(m => m.pg)).size;
  // v8.61 satu kotak cari: judul kitab, pengarang, dan kalimat di dalam kitab sekaligus
  const n = normal(q), qa = normAr(q.trim()), arab = /[\u0600-\u06FF]/.test(q);
  const hasil = q.trim().length < 2 ? null : {
    kitab: daftarKitab().filter(m => (n && normal([m.judul, m.kenal, m.jl, (PENGARANG[m.pg] || {}).nama, m.isi, fanById(m.fan).j, m.jenis].join(" ")).includes(n)) || (arab && m.ar && [m.ar, m.jlAr, m.kenalAr].some(x => x && normAr(x).includes(qa)))),
    pengarang: Object.entries(PENGARANG).filter(([, p]) => (n && normal(p.nama + " " + p.asal).includes(n)) || (arab && normAr(p.ar).includes(qa))),
    ibarat: q.trim().length > 2 ? cariIbarat(q) : [] };
  const akhir = riwayat().filter(x => kitabById(x.k)).slice(0, 3);
  return html`<div class=${tanam ? "mk mk-tanam" : "wrap"}>
      <section class="mk-pustaka"><div><p>${daftarKitab().length} kitab dari ${nPg} pengarang</p><i dir="rtl">مَكْتَبَةُ الْمَعُوْنَةِ</i></div>
        <label class="mk-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} aria-label="Cari di Maktabah" placeholder="Judul, kalimat di kitab, atau pertanyaan" />
          ${q ? html`<button type="button" aria-label="Hapus" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label></section>

      ${hasil ? html`<${HasilCari} hasil=${hasil} q=${q} />` : html`
      ${akhir.length ? html`<p class="bt-label">Lanjutkan membaca</p><div class="mk-lanjut mk-lanjut2">${akhir.map(x => { const m = kitabById(x.k);
        return html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k: x.k, n: x.n })}><${Sampul} m=${m} /><span><b>${m.judul}</b><small>${x.j || ""}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>` : null}
      <div class="mk-seg"><${Seg} geser="induk" items=${[["beranda", "Rak bidang"], ["katalog", "Semua kitab"], ["pengarang", "Pengarang"]]} value=${tab} onChange=${setTab} /></div>
      ${tab === "beranda" ? html`<${TabBeranda} keBidang=${id => { setFan(id); setTab("katalog"); }} />` : tab === "katalog" ? html`<${TabKatalog} fan=${fan} setFan=${setFan} />` : html`<${TabPengarang} />`}`}
      ${bolehKelolaBuku() ? html`<button type="button" class="mk-ko-masuk" onClick=${() => nav.go("koreksiKitab")}><${Icon} n="flag" s=${18} /><span><b>Laporan salah ketik</b><small>Kiriman pembaca dari tombol bendera di halaman kitab</small></span><${Icon} n="chev" s=${16} /></button>` : null}
      <p class="bt-catat">Teks kitab dari cetakan lama yang bebas hak cipta. Terjemah dan penjelasan disusun dengan bantuan AI, perlu dicek kembali. Bila ragu dalam amalan, tanyakan guru.</p>
    </div>`;
}
// v9.39 kalau yang diketik sebuah pertanyaan, jawabannya dari bank tanya jawab tampil di atas hasil kitab, lalu bisa diteruskan ke Tanya Kitab
function jawabCepat(q) {
  if (q.trim().length < 4 || /[\u0600-\u06FF]/.test(q)) return null;
  const l = cariTanya(q, 6), x = l[0], m = x && (cocokTegas(x) || cocokKira(l)) ? x.m : null, dekat = l.filter(cocokDekat).map(y => y.m).filter(y => y !== m).slice(0, 3);
  return m || dekat.length ? { m, dekat } : null;
}
function JawabCepat({ j, q }) {
  const { m, dekat } = j, inti = m ? m.ringkas || (m.syafii || [])[0] || "" : "", v = inti ? vonisInti(inti) : null, k = m ? kitabMasalah(m) : [];
  const buka = x => nav.go("fiqihMasalah", { id: x.id });
  return html`<section class=${"mk-jawab" + (v ? " n-" + v.nada : "")}>
    ${m ? html`<header><b>Kesimpulan</b>${v ? html`<span>${v.t}</span>` : null}</header><h3>${m.t}</h3><p>${inti}</p>${k.length ? html`<small>Dasarnya dari ${k.join(", ")}</small>` : null}<small class="mk-jawab-ingat">${PENGINGAT.singkat}</small>` : html`<header><b>Mungkin maksud Anda</b></header>`}
    ${dekat.map(x => html`<button type="button" class="mk-jawab-b" onClick=${() => buka(x)} key=${x.id}><span>${x.t}</span><${Icon} n="right" s=${15} /></button>`)}
    <div>${m ? html`<button type="button" class="utama" onClick=${() => buka(m)}>Baca jawaban lengkap</button>` : null}<button type="button" onClick=${() => nav.go("tanyaKitab", { q: q.trim(), t: Date.now() })}>Tanya Kitab</button></div></section>`;
}
function HasilCari({ hasil, q }) {
  const { kitab, pengarang, ibarat } = hasil, jc = jawabCepat(q), atas = jc ? html`<${JawabCepat} j=${jc} q=${q} />` : null;
  if (!kitab.length && !pengarang.length && !ibarat.length) return html`<div>${atas}<p class="bt-pet">Tidak ditemukan di judul dan isi kitab. Coba kata lain, atau ketik huruf Arab tanpa harakat.</p></div>`;
  return html`<div>
    ${atas}
    ${kitab.length ? html`<p class="bt-label">Kitab</p><div class="mk-lebar-l">${kitab.map(m => html`<${KartuKitab} m=${m} lebar />`)}</div>` : null}
    ${pengarang.length ? html`<p class="bt-label">Pengarang</p><div class="bt-kartu">${pengarang.map(([id, p]) => html`<${BarisPengarang} id=${id} p=${p} />`)}</div>` : null}
    ${ibarat.length ? html`<p class="bt-label">Di dalam kitab</p><div class="bt-kartu">${ibarat.map(r => html`<button type="button" class="mk-ib-r" onClick=${() => nav.go("maktabahBaca", { k: r.m.k, n: r.h.n, cari: q })}>
      <span class="mk-ib-k">${r.m.judul}, ${r.h.judul}</span>${r.ar ? html`<span class="mk-ib-ar" dir="rtl">…${r.ar}…</span>` : null}${r.tr ? html`<small>…${r.tr}…</small>` : null}</button>`)}</div>` : null}</div>`;
}
const kitabBidang = id => daftarKitab().filter(m => m.fan === id);
// Lemari pondok: semua kitab berdiri sebagai punggung buku, dikelompokkan per bidang. Matan & nazham tipis-pendek, syarah & hasyiyah lebih tinggi.
const tinggiPunggung = m => (/Matan|Nazham|Risalah/.test(m.jenis || "") ? 112 : /Syarah|Hasyiyah|Perbandingan/.test(m.jenis || "") ? 146 : 130);
function Lemari() {
  return html`<div class="mk-lemari" role="list" aria-label="Lemari kitab">${FAN.map(f => { const l = kitabBidang(f.id); return l.length ? html`<div class="mk-lm-bid" role="listitem" key=${f.id} style=${`--w:${f.w}`}>
    <div class="mk-lm-buku">${l.map(m => html`<button type="button" key=${m.k} class="mk-punggung" style=${`--w:${warnaKitab(m)};height:${tinggiPunggung(m)}px`} aria-label=${m.judul} title=${m.judul} onClick=${() => nav.go("maktabahKitab", { k: m.k })}><i aria-hidden="true">۞</i><span dir="rtl" lang="ar">${hapusHarakat(m.ar)}</span></button>`)}</div>
    <small>${f.j.split(" ")[0]}</small></div>` : null; })}</div>`;
}
function TabBeranda({ keBidang }) {
  return html`<div><${Lemari} /><p class="mk-lm-ket">Ketuk punggung kitab untuk membukanya. Geser untuk melihat rak berikutnya.</p>
    <div class="mk-rakan">${FAN.map(f => { const l = kitabBidang(f.id); if (!l.length) return null;
    return html`<section key=${f.id} class=${l.length > 2 ? "panjang" : ""} style=${`--w:${f.w}`}><header><span><b>${f.j}</b><small>${f.ket}</small></span><i dir="rtl">${f.ar}</i></header>
      ${l.length > 2 ? html`<div class="mk-rak">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div><button type="button" class="mk-semua" onClick=${() => keBidang(f.id)}>Lihat ${l.length} kitab ${f.j}<${Icon} n="right" s=${15} /></button>` : html`<div class="mk-lebar-l">${l.map(m => html`<${KartuKitab} m=${m} lebar />`)}</div>`}</section>`; })}</div></div>`;
}
// Semua kitab: saringan hanya dari keterangan yang memang ada di katalog, tiap pilihan disertai jumlahnya
const KEADAAN = { siap: ["Siap dibaca", m => m.status === "lengkap" || m.status === "aplikasi"], bertahap: ["Masih bertahap", m => m.status === "bertahap"], teks: ["Teks Arab saja", m => m.status === "teks"], segera: ["Sedang disusun", m => m.status === "segera"], rujukan: ["Cetakan asli", m => m.status === "rujukan"] };
const SARINGAN = [
  { id: "fan", t: "Bidang ilmu", pil: () => FAN.map(f => [f.id, f.j]), cocok: (m, v) => m.fan === v },
  { id: "jenis", t: "Jenis karya", pil: () => [...new Set(daftarKitab().map(m => m.jenis).filter(Boolean))].sort().map(v => [v, v]), cocok: (m, v) => m.jenis === v },
  { id: "st", t: "Keadaan", pil: () => Object.entries(KEADAAN).map(([v, [t]]) => [v, t]), cocok: (m, v) => KEADAAN[v][1](m) },
];
function TabKatalog({ fan, setFan }) {
  const [jenis, setJenis] = useState("semua"), [st, setSt] = useState("semua"), [buka, setBuka] = useState(""), [tampil, setTampil0] = useState(() => LS.baca("mq:mk-tampil", "rak"));
  const setTampil = v => { setTampil0(v); LS.tulis("mq:mk-tampil", v); };
  const nilai = { fan, jenis, st }, ubah = { fan: setFan, jenis: setJenis, st: setSt };
  // lolos semua saringan kecuali yang dikecualikan → dipakai juga untuk menghitung angka di tiap pilihan
  const saring = kecuali => daftarKitab().filter(m => SARINGAN.every(x => x.id === kecuali || nilai[x.id] === "semua" || x.cocok(m, nilai[x.id])));
  const l = saring(), rak = FAN.map(f => [f, l.filter(m => m.fan === f.id)]).filter(x => x[1].length), aktif = SARINGAN.filter(x => nilai[x.id] !== "semua").length;
  const S = SARINGAN.find(x => x.id === buka), dasar = S ? saring(S.id) : [];
  return html`<div>
    <div class="mk-saring">${SARINGAN.map(x => { const v = nilai[x.id], p = x.pil().find(y => y[0] === v); return html`<button type="button" key=${x.id} class=${p ? "on" : ""} aria-haspopup="dialog" onClick=${() => setBuka(x.id)}><small>${x.t}</small><b><span>${p ? p[1] : "Semua"}</span><${Icon} n="down" s=${15} /></b></button>`; })}</div>
    <div class="mk-jml-b"><p class="mk-jml" aria-live="polite">${l.length} kitab${aktif ? html` <button type="button" onClick=${() => { setFan("semua"); setJenis("semua"); setSt("semua"); }}>Hapus saringan</button>` : null}</p>
      <div class="mk-tampil" role="group" aria-label="Tampilan">${[["rak", "grid", "Tampilan sampul"], ["daftar", "list", "Tampilan daftar"]].map(([v, ic, t]) => html`<button type="button" class=${tampil === v ? "on" : ""} aria-pressed=${tampil === v} aria-label=${t} onClick=${() => setTampil(v)}><${Icon} n=${ic} s=${18} /></button>`)}</div></div>
    ${!l.length ? html`<p class="bt-pet">Belum ada kitab dengan saringan ini. Hapus salah satu saringan.</p>`
      : html`<div class="mk-rakan semua">${rak.map(([f, k]) => html`<section key=${f.id} style=${`--w:${f.w}`} aria-label=${"Kitab " + f.j}>
        <header><span><b>${f.j}</b><small>${k.length} kitab</small></span><i dir="rtl" aria-hidden="true">${f.ar}</i></header>
        <div class=${tampil === "rak" ? "mk-grid" : "mk-lebar-l"}>${k.map(m => html`<${KartuKitab} m=${m} lebar=${tampil !== "rak"} key=${m.k} />`)}</div></section>`)}</div>`}
    <${Sheet} open=${!!S} title=${S ? S.t : ""} onClose=${() => setBuka("")}>${S ? html`<div class="mk-pilihan">${[["semua", "Semua"], ...S.pil()].map(([v, t]) => { const n = v === "semua" ? dasar.length : dasar.filter(m => S.cocok(m, v)).length;
      return n || nilai[S.id] === v ? html`<button type="button" key=${v} class=${nilai[S.id] === v ? "on" : ""} aria-pressed=${nilai[S.id] === v} onClick=${() => { ubah[S.id](v); setBuka(""); }}><i aria-hidden="true"></i><span>${t}</span><small>${n}</small></button>` : null; })}</div>` : null}</${Sheet}></div>`;
}
function BarisPengarang({ id, p }) {
  const [buka, setBuka] = useState(false), l = daftarKitab().filter(m => m.pg === id);
  return html`<div class=${"mk-pg" + (buka ? " buka" : "")}>
    <button type="button" class="mk-pg-h" aria-expanded=${buka} onClick=${() => setBuka(!buka)}><span class="mk-pg-tumpuk" aria-hidden="true">${l.slice(0, 3).map(m => html`<i style=${`--w:${warnaKitab(m)}`} />`)}</span>
      <span class="mk-pg-t"><b>${p.nama}</b><small dir="rtl">${p.ar}</small><small>${[p.wafat && "w. " + p.wafat, p.asal, l.length + " kitab"].filter(Boolean).join(" · ")}</small></span><${Icon} n=${buka ? "up" : "down"} s=${17} c="#9AB0A5" /></button>
    ${buka ? html`<div class="mk-pg-isi"><p>${p.bio}</p><div class="mk-rak">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></div>` : null}</div>`;
}
function TabPengarang() {
  const [urut, setUrut] = useState("banyak"), [q, setQ] = useState(""), n = normal(q);
  const l = Object.entries(PENGARANG).map(([id, p]) => [id, p, daftarKitab().filter(m => m.pg === id).length]).filter(x => (x[2] || !tamu()) && (!n || normal(x[1].nama + " " + x[1].asal).includes(n)))
    .sort((a, b) => (urut === "banyak" ? b[2] - a[2] : 0) || a[1].nama.localeCompare(b[1].nama));
  return html`<div>
    <label class="mk-cari mk-cari-pg"><${Icon} n="search" s=${17} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} aria-label="Cari nama pengarang" placeholder="Cari nama pengarang" /></label>
    <div class="mk-chips">${[["banyak", "Kitab terbanyak"], ["abjad", "A sampai Z"]].map(([v, t]) => html`<button type="button" class=${urut === v ? "on" : ""} aria-pressed=${urut === v} onClick=${() => setUrut(v)}>${t}</button>`)}</div>
    <p class="mk-jml">${l.length} pengarang</p>
    ${l.length ? html`<div class="bt-kartu">${l.map(([id, p]) => html`<${BarisPengarang} key=${id} id=${id} p=${p} />`)}</div>` : html`<p class="bt-pet">Nama itu belum ada. Coba sebagian namanya saja.</p>`}</div>`;
}

// ========== Info kitab ==========
const TUJUAN = { fiqih: ["maktabahI", "Menu Kitab", () => nav.go("fiqih")], tajwid: ["tajwidI", "Menu Tajwid", () => nav.go("tajwid")], dzikir: ["doaI", "Dzikir & Doa", () => nav.go("dzikir")],
  quran: ["quranI", "Al-Qur'an", () => nav.go("quran")], tafsir: ["tafsirI", "Terjemah & Tafsir", () => nav.go("tafsir")] };
export function MaktabahKitab({ k }) {
  useApp();
  const m = kitabById(k), { hal } = useIsi(k, true), [, segar] = useState(0), T = m && KITAB_TEKS[m.teks];
  useEffect(() => { pasangHurufKitab(); }, []);
  if (!m) return html`<div class="mk"><${Kepala} judul="Maktabah" /><div class="wrap"><p class="bt-pet">Kitab tidak ditemukan.</p></div></div>`;
  const p = PENGARANG[m.pg] || {}, f = fanById(m.fan), disimpan = simpanan().includes(k);
  const togSimpan = () => { const l = simpanan().filter(x => x !== k); if (!disimpan) l.unshift(k); LS.tulis("mq:mk-simpan", l); segar(x => x + 1); toast(disimpan ? "Dihapus dari simpanan" : "Kitab disimpan", "ok"); };
  const baca = () => { const a = riwayat().find(x => x.k === k); nav.go("maktabahBaca", a ? { k, n: a.n } : { k, awal: 1 }); }; // pertama kali: dari sampul; sesudahnya: langsung ke halaman terakhir
  const pdf = m.pdf; // hanya kitab yang belum ada bacaan teksnya
  const bab = T ? T.bagian.map(([j, ar, n, jml]) => [n, j, ar, jml]) : hal ? [...new Map(hal.map(h => [h.bab, h])).values()].map(h => [h.n, h.bab, h.babAr, hal.filter(x => x.bab === h.bab).length]) : [], jmlHal = T ? T.hal : hal ? (k === "arbain" ? 42 : hal.length) : 0;
  const lain = daftarKitab().filter(x => x.k !== k && (x.fan === m.fan || x.pg === m.pg)).slice(0, 8);
  const info = [["Judul lengkap", m.jl], ["Judul Arab", m.jlAr, 1], ["Dikenal sebagai", m.kenal], ["Pengarang", p.nama], ["Wafat", p.wafat], ["Asal", p.asal], ["Bidang ilmu", f.j], ["Mazhab", m.mazhab], ["Jenis karya", m.jenis],
    ["Hubungan karya", m.hub], ["Halaman", ketCetak(cetakan(m.k))], ["Bahasa", m.status === "rujukan" || (T && m.status !== "lengkap" && !m.terjemah) ? "Arab" : T && m.status !== "lengkap" ? "Arab, terjemah Indonesia dipasang bertahap" : "Arab, dengan terjemah Indonesia"], ["Isi", m.isi], ["Sumber teks", m.sumber],
    ["Hak distribusi", m.k === "tafsirkemenag" ? "Data resmi Kementerian Agama RI" : T && m.status !== "lengkap" ? "Karya ulama klasik, bebas hak cipta" : "Karya ulama klasik, bebas hak cipta. Terjemah & penjelasan disusun dengan bantuan AI."]].filter(x => x[1]);
  return html`<div class="mk">
    <${Kepala} judul=${m.judul} sub=${f.j} kanan=${html`<button type="button" class="mk-ib" aria-label="Cari" onClick=${() => nav.go("maktabah")}><${Icon} n="search" s=${20} /></button>`} />
    <div class="wrap mk-info"><div class="mk-info-kiri">
      <div class="mk-info-h">${bisaDibaca(m) ? html`<button type="button" aria-label="Buka kitab dari sampul" onClick=${() => nav.go("maktabahBaca", { k, awal: 1 })}><${Sampul} m=${m} besar /></button>` : html`<${Sampul} m=${m} besar />`}</div>
      <h1>${m.judul}</h1>${m.kenal ? html`<p class="mk-kenal">${m.kenal}</p>` : null}<p class="mk-info-ar" dir="rtl">${m.jlAr || m.ar}</p>
      <button type="button" class="mk-info-pg" onClick=${() => nav.go("maktabahPengarang", { id: m.pg })}>${p.nama}</button>
      <div class="mk-chip-l"><span>${f.j}</span>${m.mazhab ? html`<span>${m.mazhab}</span>` : null}${m.jenis ? html`<span>${m.jenis}</span>` : null}${jmlHal ? html`<span>${jmlHal} ${satuan(m)}</span>` : null}<${Lencana} m=${m} /></div>
      <div class="mk-aksi">
        ${bisaDibaca(m) ? html`<button type="button" class="mk-btn" onClick=${baca}><${Icon} n="bookopen" s=${18} />${riwayat().some(x => x.k === k) ? "Lanjutkan membaca" : "Baca kitab"}</button>`
          : m.status === "aplikasi" ? html`<button type="button" class="mk-btn" onClick=${() => nav.go(m.layar)}><${Icon} n="bookopen" s=${18} />Buka ${m.judul}</button>`
          : m.status === "rujukan" ? (tamu() ? html`<span class="mk-btn mati">Cetakan asli khusus akun pondok</span>` : html`<button type="button" class="mk-btn" onClick=${() => bukaKitab([m.pdf, 1])}><${Icon} n="book" s=${18} />Baca cetakan asli</button>`)
          : html`<span class="mk-btn mati"><${Icon} n="clock" s=${17} />Sedang disusun</span>`}
        <button type="button" class=${"mk-btn2" + (disimpan ? " on" : "")} onClick=${togSimpan}><${Icon} n="bookmark" s=${17} />${disimpan ? "Disimpan" : "Simpan"}</button></div>
      ${m.src === "paket" || m.src === "arbain" ? html`<button type="button" class="mk-btn2 mk-bljr" onClick=${() => nav.go("belajarKitab", { k })}><${Icon} n="target" s=${17} />${sedangBelajar(k) ? "Target dan kuis kitab ini" : "Belajar tiap hari dengan kuis"}</button>` : null}
      ${m.status === "segera" ? html`<p class="mk-segera">Kitab ini sedang disusun: teks Arab berharakat dan terjemah dikerjakan bertahap, ${m.k === "jalalain" ? "dimulai Juz 30" : "bab demi bab"}. Bagian yang selesai langsung muncul di sini.${pdf && !tamu() ? " Sementara itu, cetakan aslinya bisa dibaca." : ""}</p>` : null}
      ${T ? html`<p class="mk-segera">Teks Arabnya lengkap, bisa digulir, dicari, distabilo, dan diberi catatan. ${m.status === "lengkap" ? "Harakat dan terjemah sudah lengkap, dibuat dengan bantuan AI, bisa keliru. Ketuk Terjemahkan di bawah halaman." : html`${m.harakat === "semua" ? "Seluruh teksnya sudah berharakat (dibuat dengan bantuan AI, bisa keliru), dan bisa disembunyikan lewat tombol di bawah halaman." : m.harakat ? `Harakat (dibuat dengan bantuan AI, bisa keliru) sudah ada di ${m.harakat}, sisanya belum.` : "Belum berharakat."} ${m.terjemah ? `Terjemahnya dipasang bertahap: ${m.terjemah}. Ketuk Terjemahkan di bawah halaman.` : "Belum ada terjemahnya."}`}</p>
        <p class="mk-offline"><${Icon} n="download" s=${15} w=${2.4} />Unduh sekali (${String(T.mb).replace(".", ",")} MB) saat dibuka, sesudah itu bisa dibaca tanpa internet</p>` : null}
      ${bisaDibaca(m) && !T ? html`<p class="mk-offline"><${Icon} n="check" s=${15} w=${3} />Bisa dibaca tanpa internet</p>` : null}
      </div><div class="mk-info-kanan">
      <section class="mk-kartu"><h2>Tentang pengarang</h2>
        <div class="mk-pgk"><span class="mk-pg-av" dir="rtl">${(p.ar || "").split(" ").slice(-1)[0]}</span><span><b>${p.nama}</b><small dir="rtl">${p.ar}</small><small>${[p.wafat && "Wafat " + p.wafat, p.asal].filter(Boolean).join(" · ")}</small></span></div>
        <p>${p.bio}</p></section>

      <section class="mk-kartu"><h2>Informasi</h2><dl class="mk-dl">${info.map(([a, b, ar]) => html`<div><dt>${a}</dt><dd dir=${ar ? "rtl" : null} class=${ar ? "ar" : ""}>${b}</dd></div>`)}</dl></section>

      ${bab.length ? html`<section class="mk-kartu"><h2>Daftar isi</h2><div class="mk-di">${bab.map(([n, j, ar, jml]) => html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k, n })}>
        <span dir="rtl">${ar}</span><b>${j}</b><small>${jml}</small><${Icon} n="right" s=${16} c="#9AB0A5" /></button>`)}</div></section>` : null}

      ${(m.link || []).length || pdf ? html`<section class="mk-kartu"><h2>Terhubung dengan</h2><div class="mk-sinkron">
        ${(m.link || []).map(([t, ket]) => { const tj = TUJUAN[t], km = kitabById(t);
          return tj ? html`<button type="button" onClick=${tj[2]}><b>${tj[1]}</b><small>${ket}</small><${Icon} n="right" s=${16} /></button>`
            : km ? html`<button type="button" onClick=${() => nav.go("maktabahKitab", { k: km.k })}><b>${km.judul}</b><small>${ket}</small><${Icon} n="right" s=${16} /></button>` : null; })}
        ${pdf && !tamu() ? html`<button type="button" onClick=${() => bukaKitab([pdf, 1])}><b>Cetakan asli</b><small>Foto halaman kitab cetakan lama</small><${Icon} n="right" s=${16} /></button>` : null}</div></section>` : null}

      <${Terkait} id=${"kitab:" + k} maks=${6} />

      ${lain.length ? html`<p class="bt-label">Kitab lain di bidang ${f.j}</p><div class="mk-rak">${lain.map(x => html`<${KartuKitab} m=${x} />`)}</div>` : null}
    </div></div></div>`;
}
export function MaktabahPengarang({ id }) {
  useApp();
  const p = PENGARANG[id]; if (!p) return html`<div class="mk"><${Kepala} judul="Pengarang" /></div>`;
  const l = daftarKitab().filter(m => m.pg === id);
  return html`<div class="mk"><${Kepala} judul="Pengarang" sub=${p.nama} />
    <div class="wrap"><section class="mk-kartu mk-pgbesar"><span class="mk-pg-av besar" dir="rtl">${p.ar.split(" ").slice(-1)[0]}</span>
      <h1>${p.nama}</h1><p dir="rtl" class="mk-info-ar">${p.ar}</p><p class="mk-pg-meta">${[p.wafat && "Wafat " + p.wafat, p.asal].filter(Boolean).join(" · ")}</p><p>${p.bio}</p></section>
      <p class="bt-label">Kitab di Maktabah (${l.length})</p><div class="mk-grid">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></div></div>`;
}

// ========== Pembaca kitab ==========
// Muqaddimah disisipkan sebagai halaman pertama (Riyadhus Shalihin v8.67, Bulughul Maram v8.73) → tanda, catatan, dan coretan yang sudah ada digeser satu halaman (sekali saja)
// Ihya' bertahap: bagian baru disisipkan di tempatnya. Tiap baris = [kitab, tahap, mulai indeks lama, jumlah halaman yang disisipkan]; dijalankan berurutan, sekali saja per HP (juga untuk coretan di akun)
pasangGeser([["jalalain", 1, 0, 1], ["riyadh", 1, 0, 1], ["bulugh", 1, 0, 1], ["arbain", 1, 0, 1], ["ihya", 1, 0, 19], ["ihya", 2, 19, 27], ["ihya", 3, 46, 22], ["ihya", 4, 68, 19],
  ["nashaih", 1, "pecah", [8, 2, 3, 10, 11, 5, 10, 10, 11, 13, 9, 13, 11, 11, 13, 11, 13, 15, 12, 9, 8, 10, 5, 5, 9, 9, 12], [...Array(258).keys()]],
  ["nashaih", 2, "pecah", Array(258).fill(1), [0,3,8,10,13,14,19,24,28,33,37,39,46,52,54,59,63,66,70,73,76,79,81,85,87,90,92,95,97,100,105,105,109,110,112,114,117,119,122,124,127,127,128,129,131,132,133,136,138,138,140,141,143,145,146,148,150,151,153,154,156,158,160,163,164,165,167,168,169,170,172,173,173,175,177,179,179,179,180,181,182,183,184,186,186,187,189,190,191,191,192,193,194,194,195,196,198,199,201,202,203,204,205,205,207,208,208,209,210,211,213,214,216,217,218,219,220,221,222,223,223,224,225,225,226,227,228,229,230,230,231,232,233,234,235,236,237,238,238,239,241,242,243,243,245,245,246,247,247,247,248,249,249,250,251,251,251,251,252,252,253,254,255,256,257,257,257,258,258,258,258,258,258]],
  ["ayyuhal", 1, "pecah", [4, 18, 9, 8, 11, 14, 13, 16, 8, 1], [0, 3, 4, 8, 10, 14, 18, 22, 24, 28, 31, 34, 39, 43, 46, 50, 52, 55, 58, 61, 64, 68, 70, 73, 77, 80, 86, 90, 93, 96, 100, 101]], ...GESER_CETAK]);
const ketCetak = c => (c ? `Mengikuti cetakan ${c.ed}, halaman ${c.hal[0][0]}–${c.hal[c.hal.length - 1][0]}` : "");
const Pengantar = ({ h, tr }) => ((h.pengantar || []).length && tr ? html`<div class="mk-pengantar">${h.pengantar.map(t => html`<p>${t}</p>`)}</div>` : null);
// satu halaman kitab; digambar ulang hanya bila isinya sendiri berubah (menggulir, ganti nomor halaman, dan stabilo di halaman lain tidak menyentuhnya)
// bait: ukuran huruf seragam per halaman agar dua belahan bait muat sebaris. Dipanggil sebelum layar digambar dan sebelum posisi gulir
// ditetapkan, jadi halaman tidak berubah tinggi di depan mata. Semua ukuran dibaca dulu, baru ditulis (tidak bolak-balik).
function pasBait(akar) {
  const l = [...akar.querySelectorAll(".mk-hal")].filter(a => a._pas !== a.dataset.pas + a.clientWidth).map(a => [a, [...a.querySelectorAll(".mk-bait .mk-sp")]]);
  l.forEach(([a]) => { a._pas = a.dataset.pas + a.clientWidth; });
  const b = l.filter(([, sp]) => sp.length); if (!b.length) return;
  b.forEach(([a]) => a.style.removeProperty("--mk-bfs"));
  b.map(([a, sp]) => { let r = 1; sp.forEach(e => { if (e.scrollWidth > e.clientWidth + 1) r = Math.min(r, e.clientWidth / e.scrollWidth); }); return [a, r, r < 1 ? parseFloat(getComputedStyle(sp[0]).fontSize) || 17 : 0]; })
    .forEach(([a, r, fs]) => { if (r < 1) a.style.setProperty("--mk-bfs", Math.max(10, Math.floor(fs * r * 0.97 * 4) / 4) + "px"); });
}
// v24.7 (contoh pemilik 30 Des 2026): semua judul diapit dua garis tipis tanpa bingkai; warna kitab = bab dan fasal (bab lebih besar), emas = pembukaan & penutup. Judul Indonesia selalu tampil.
// Judul selalu memakai teks Arabnya; judul Indonesia menyertai saat halaman diterjemahkan (atau bila kitabnya belum punya terjemah).
function JudulHal({ h, hk, tr }) {
  const ar = t => (t ? html`<span dir="rtl">${hk ? t : hapusHarakat(t)}</span>` : null), sama = h.bab === h.judul, arSama = hapusHarakat(h.judulAr) === hapusHarakat(h.babAr);
  const idn = t => (tr || h.polos ? html`<small>${t}</small>` : null);
  if (h.jns && (h.awalBab || h.jns === "tutup")) return html`<h2 class="mk-hal-jd emas"><em>${h.jns === "buka" ? "Pembukaan" : "Penutup"}</em>${ar(h.judulAr || h.babAr)}${/^(pembukaan|penutup|muqaddimah|mukadimah)$/i.test(h.judul) ? null : idn(h.judul)}</h2>`;
  const isiPita = h.awalBab ? [ar(h.babAr), idn(h.bab)] : [], pita = isiPita.some(Boolean) ? html`<div class="mk-hal-pita">${isiPita}</div>` : null;
  const isi = pita && sama ? [] : [h.awalBab && h.babAr && arSama ? null : ar(h.judulAr), idn(h.judul)];
  return html`${pita && sama ? html`<h2 class="mk-pita-h">${pita}</h2>` : pita}${isi.some(Boolean) ? html`<h2 class="mk-hal-jd">${isi}</h2>` : null}`;
}
// v13.1 judul yang tertulis di awal paragraf: kj = jumlah kata judulnya (judul_dalam.js). Nomor kata tetap, jadi stabilo tidak bergeser.
function ArJudul({ t, kj, mulai = 0, dalam0 = 0, ...p }) {
  if (!kj) return html`<${KataAr} t=${t} mulai=${mulai} dalam0=${dalam0} ...${p} />`;
  if (Array.isArray(kj)) { // judul di tengah paragraf: [kata ke-, jumlah kata]
    const b = t.trim().split(/(\s+)/), depan = b.slice(0, kj[0] * 2 - 1).join(""), lanjut = b.slice(kj[0] * 2).join("");
    return html`<${KataAr} t=${depan} mulai=${mulai} dalam0=${dalam0} ...${p} /><${ArJudul} t=${lanjut} kj=${kj[1]} mulai=${mulai + jumlahKata(depan)} dalam0=${dalam0 + sisaKurung(depan)} ...${p} />`;
  }
  const bagian = t.trim().split(/(\s+)/), kepala = bagian.slice(0, kj * 2 - 1).join(""), sisa = bagian.slice(kj * 2).join("");
  return html`<span class="mk-kj"><${KataAr} t=${kepala} mulai=${mulai} dalam0=${dalam0} ...${p} /></span>${sisa ? html`<${KataAr} t=${sisa} mulai=${mulai + jumlahKata(kepala)} dalam0=${dalam0 + sisaKurung(kepala)} ...${p} />` : null}`;
}
const TETAP_SAMA = ["i", "h", "tr", "hk", "uk", "huruf", "tanda", "catat", "lw", "garis", "rapat", "bel", "kuis", "ruj"];
// terjemah satu paragraf; bagian yang dirujuk ikut ditandai (tanda_rujuk.js)
function TeksTr({ t, ruj, j, mulai, n }) {
  const r = ruj && ruj.l.find(x => x.j === j), m = r ? tandaTerjemah(t, ruj.pas, r, mulai, n) : null; if (!m) return t;
  const k = t.trim().split(/(\s+)/), a = k.slice(0, m[0] * 2).join(""), b = k.slice(m[0] * 2, m[1] * 2 + 1).join("");
  return html`${a}<mark class="mk-rt">${b}</mark>${k.slice(m[1] * 2 + 1).join("")}`;
}
class Lembaran extends Component {
  shouldComponentUpdate(b) { const a = this.props; this.aksi = b.aksi; return TETAP_SAMA.some(x => a[x] !== b[x]) || JSON.stringify(a.warna) !== JSON.stringify(b.warna) || JSON.stringify(a.pena) !== JSON.stringify(b.pena); }
  render({ i, h, m, tr, hk, uk, huruf, tanda, catat, warna, pena, lw, garis, rapat, bel, kuis, ruj, aksi }) {
    this.aksi = aksi; const at = { harakat: hk }, A = () => this.aksi;
    const isi = h.di || [h], untuk = (u, t) => (isi.length > 1 ? `${t}: ${u.judul}` : t); // halaman cetak bisa memuat beberapa fasal
    const lain = [...isi.map(u => (u.jelas ? [untuk(u, "Penjelasan lengkap"), () => nav.go("kitabFasal", { k: u.jelas.k, n: u.jelas.n })] : null)),
      h.kait ? [h.kait.t, () => nav.go("maktabahBaca", { k: h.kait.k, n: h.kait.n })] : null,
      h.dz ? ["Buka di Dzikir & Doa", () => nav.go("dzikirBaca", h.dz)] : null,
      ...isi.map(u => (u.tj ? [untuk(u, "Pelajaran Tajwid"), () => nav.go("tajwidBab", { id: u.tj })] : null)),
      h.qs ? ["Baca di Al-Qur'an", () => nav.go("quranAyat", { s: h.qs, a: 1 })] : null, h.qs ? ["Tafsir Kemenag", () => nav.go("tafsirAyat", { s: h.qs, a: 1 })] : null, [catat ? "Ubah catatan" : "Tulis catatan", () => A().catat(i)]].filter(Boolean);
    return html`<article class=${"mk-hal" + (tanda ? " ditandai" : "")} id=${"mkh-" + i} data-i=${i} data-pas=${[uk, huruf, hk, tr, rapat].join("|")} style=${`--wk:${warnaKitab(m)}`}>
      <button type="button" class="mk-flag" aria-label="Laporkan salah ketik" onClick=${() => A().lapor(i)}><${Icon} n="flag" s=${17} w=${1.8} /></button>
      <button type="button" class="mk-tanda" aria-label=${tanda ? "Hapus tanda halaman" : "Tandai halaman"} onClick=${() => A().tanda(i)}><${Icon} n="bookmark" s=${20} w=${1.8} /></button>
      <div class="mk-hal-ats" dir="rtl"><span class="mk-hal-kitab">${hapusHarakat(m.ar)}</span><span class="mk-hal-bab">${h.kepala || h.babAr ? hapusHarakat(h.kepala || h.babAr) : h.bab}</span></div>
      ${h.ke ? null : html`<${JudulHal} h=${h} hk=${hk} tr=${tr} />`}
      <${Pengantar} h=${h} tr=${tr} />
      ${h.blok.map((b, j) => { const key = i + "-" + j, wm = warna[key];
        return html`<div class=${"mk-blok" + (b.matan ? " matan" : b.jd ? " jd" : "")} data-k=${key}>${b.kpl ? html`<${JudulHal} h=${b.kpl} hk=${hk} tr=${tr} /><${Pengantar} h=${b.kpl} tr=${tr} />` : null}${b.tutup ? html`<p class="mk-tutup-l"><span>Penutup kitab</span></p>` : null}
          ${b.bait ? html`<div class=${"mk-bait" + (b.syair ? " syair" : "")} dir="rtl">${b.syair ? null : html`<span class="mk-no">${angkaArab(b.no)}</span>`}<span class="mk-sp"><${KataAr} t=${b.bait[0]} atur=${at} warna=${wm} rapat=${rapat} /></span><span class="mk-sp"><${KataAr} t=${b.bait[1]} atur=${at} warna=${wm} rapat=${rapat} mulai=${jumlahKata(b.bait[0])} /></span></div>`
            : tr && b.tr ? (() => { let o = 0, kb = 0; return paragraf(b.ar, b.tr).map(pp => { const mu = o, d0 = kb; o += jumlahKata(pp.ar); kb = sisaKurung(pp.ar) + d0;
                return html`<div class="mk-pp"><p class="mk-ar" dir="rtl"><${ArJudul} t=${pp.ar} kj=${mu ? 0 : b.kj} atur=${at} warna=${wm} rapat=${rapat} mulai=${mu} dalam0=${d0} /></p><p class="mk-tr" lang="id"><${TeksTr} t=${pp.tr} ruj=${ruj} j=${j} mulai=${mu} n=${o - mu} /></p></div>`; }); })()
            : html`<p class="mk-ar" dir="rtl"><${ArJudul} t=${b.ar} kj=${b.kj} atur=${at} warna=${wm} rapat=${rapat} /></p>`}
          ${tr && b.tr && b.bait ? html`<p class="mk-tr" lang="id">${b.no ? html`<b>${b.no}. </b>` : null}<${TeksTr} t=${b.tr} ruj=${ruj} j=${j} mulai=${0} n=${1} /></p>` : null}
          ${tr && b.j ? html`<p class="mk-jl">${b.j}</p>` : null}
          ${tr && b.r ? html`<p class="mk-jl mk-ringkas" lang="id"><b>Ringkasan penjelasan (bukan syarah Syekh Nawawi)</b><br />${b.r}</p>` : null}</div>`; })}
      ${tr && !h.polos ? html`<p class="mk-label">Terjemahan disusun dengan bantuan AI, bisa keliru. Rujuk teks Arabnya dan tanyakan gurumu.</p>` : null}
      ${h.sumber ? html`<p class="mk-sumber">${h.sumber}</p>` : null}
      ${catat ? html`<button type="button" class="mk-catat" onClick=${() => A().catat(i)}><b>Catatan saya</b><span>${catat}</span></button>` : null}
      <p class="mk-nohal">- ${angkaArab(h.hlm || i + 1)} -</p>
      <${LapisPena} garis=${pena} lw=${lw} kini=${garis} />
      ${h.polos ? (h.tanpaHarakat ? null : html`<div class="mk-aksi1"><button type="button" class="mk-tb2 hijau" onClick=${() => A().harakat(i, !hk)}>${hk ? "Tanpa harakat" : "Beri harakat"}</button></div>`) : tr ? html`<div class="mk-aksi1"><button type="button" class="mk-tb2 biru penuh" onClick=${() => A().tutup(i)}>Teks Arab</button></div>`
        : html`<div class="mk-aksi2"><button type="button" class="mk-tb2 biru" onClick=${() => A().buka(i)}>Terjemahkan</button>
          ${h.tanpaHarakat ? null : html`<button type="button" class="mk-tb2 hijau" onClick=${() => A().harakat(i, !hk)}>${hk ? "Tanpa harakat" : "Beri harakat"}</button>`}</div>`}
      ${bel ? html`<div class="mk-bel"><button type="button" class=${"mk-sudah" + (bel === 2 ? " on" : "")} aria-pressed=${bel === 2} onClick=${() => A().selesai(i)}><${Icon} n="check" s=${18} w=${3} />${bel === 2 ? "Sudah dibaca" : "Selesai dibaca"}</button>
        ${kuis ? html`<button type="button" class="mk-kuis" onClick=${() => A().kuis(i)}><span><b>Kuis ${kuis}</b><small>Bagian ini sudah selesai dibaca</small></span><${Icon} n="right" s=${17} /></button>` : null}</div>` : null}
      ${lain.length ? html`<div class="mk-lain">${lain.map(([t, f]) => html`<button type="button" onClick=${f}>${t}</button>`)}</div>` : null}
    </article>`;
  }
}
export function MaktabahBaca({ k, n, cari, b: blok, tr: terj, awal, pas }) { // v8.59: b = indeks paragraf yang dituju (terjemah dibuka & disorot), tr = buka terjemahnya (larik = nomor n halaman lain yang ikut dibuka)
  useApp();
  // v16.10 `hal` = halaman yang digambar (mengikuti cetakan bila kitabnya punya), `asli` = satuan fasal/bab untuk daftar isi, kuis, dan tautan
  const { m, hal: asli, err } = useIsi(k), cet = cetakan(k), hal = useMemo(() => halamanCetak(k, asli), [asli]);
  const [atur, setAtur0] = useState(bacaAtur), hurufSt = useHurufKitab(atur.huruf), siap = !!hal && hurufSt !== "tunggu", [terbuka, setTerbuka] = useState({}), [hrk, setHrk] = useState({}), [kini, setKini] = useState(0), [lembar, setLembar] = useState(null), [, segar] = useState(0);
  const akar = useRef(null), bagian = useMemo(() => (asli && sedangBelajar(k) ? bagianKitab(asli) : []), [asli, k]);
  // halaman cetak: rujukan dicari dari halaman awal fasalnya
  // dibuka dari rujukan (pas = kutipannya, b = paragrafnya): bagian itu diberi stabilo sementara & langsung digulirkan ke sana
  const ruj = useMemo(() => { if (!hal || (!pas && blok == null)) return null; const t = cariHalaman(hal, asli, n, blok), r = cariRujukan(hal, t.i, t.blok, pas); return r && { i: r.i, l: [r, ...(r.lain || [])], pas }; }, [hal, n, blok, pas]);
  const [tutupRuj, setTutupRuj] = useState(null), rujOn = ruj && tutupRuj !== ruj;
  const setAtur = o => { const x = { ...atur, ...o }; setAtur0(x); LS.tulis("mq:mk-atur2", x); };
  useMemo(() => siapkanCoret(k), [k]);
  const KS = kunciCoret("stb", k), KP = kunciCoret("pena", k), KT = kunciCoret("tanda", k), KC = kunciCoret("catat", k);
  const tanda = LS.baca(KT, {}), catat = LS.baca(KC, {}), stb = LS.baca(KS, {}), pena = LS.baca(KP, {});
  // v8.50 alat coretan
  const ALAT0 = LS.baca("mq:mk-alat", { s: 0, p: 0, t: 1 });
  const [alat, setAlat] = useState(null), [mode, setMode] = useState("pakai"), [wS, setWS0] = useState(ALAT0.s), [wP, setWP0] = useState(ALAT0.p), [tb, setTb0] = useState(ALAT0.t);
  const [pv, setPv] = useState(null), [garis, setGaris] = useState(null), [lw, setLw] = useState(0), undo = useRef([]);
  const simpanAlat = o => LS.tulis("mq:mk-alat", { s: wS, p: wP, t: tb, ...o });
  const setWS = v => { setWS0(v); simpanAlat({ s: v }); }, setWP = v => { setWP0(v); simpanAlat({ p: v }); }, setTb = v => { setTb0(v); simpanAlat({ t: v }); };
  const simpanUndo = () => { undo.current.push([localStorage.getItem(KS), localStorage.getItem(KP)]); if (undo.current.length > 60) undo.current.shift(); };
  const tulisMentah = (kk, v) => { try { v == null ? localStorage.removeItem(kk) : localStorage.setItem(kk, v); } catch (e) { } };
  const urung = () => { const s = undo.current.pop(); if (!s) return; tulisMentah(KS, s[0]); tulisMentah(KP, s[1]); ubah(); };
  const ubah = () => { coretBerubah(k); segar(x => x + 1); };
  const commitStb = (key, a, b, c) => { simpanUndo(); const o = LS.baca(KS, {}), m = o[key] || {}; for (let w = Math.min(a, b); w <= Math.max(a, b); w++) m[w] = c; o[key] = m; LS.tulis(KS, o); ubah(); };
  const hapusRun = ({ key, w }) => { const o = LS.baca(KS, {}), m = o[key]; if (!m || m[w] == null) return; simpanUndo(); const c = m[w]; let a = w, b = w; while (m[a - 1] === c) a--; while (m[b + 1] === c) b++;
    for (let x = a; x <= b; x++) delete m[x]; if (!Object.keys(m).length) delete o[key]; LS.tulis(KS, o); ubah(); };
  const commitGaris = (i, g) => { simpanUndo(); const o = LS.baca(KP, {}); (o[i] = o[i] || []).push(g); LS.tulis(KP, o); ubah(); };
  const hapusGaris = (i, p, W) => { const o = LS.baca(KP, {}), l = o[i]; if (!l || !l.length) return;
    const sisa = l.filter(g => { const s = W / g.W, r = g.w * s / 2 + 12; return !g.p.some(q => Math.hypot(q[0] * s - p[0], q[1] * s - p[1]) < r); });
    if (sisa.length === l.length) return; simpanUndo(); if (sisa.length) o[i] = sisa; else delete o[i]; LS.tulis(KP, o); ubah(); };
  // lebar halaman (untuk skala coretan pena)
  useLayoutEffect(() => { if (!siap) return; const ukur = () => { const a = akar.current && akar.current.querySelector(".mk-hal"); if (a) { setLw(a.clientWidth); pasBait(akar.current); } };
    ukur(); window.addEventListener("resize", ukur); return () => window.removeEventListener("resize", ukur); }, [siap]);
  // v9.21 coretan ikut akun: ambil yang dibuat di HP lain saat kitab dibuka, kirim yang tersisa saat ditutup
  useEffect(() => { if (!hal) return; bukaCoret(k); const lepas = pantauCoret((kk, isi) => { if (kk !== k) return; if (isi) undo.current = []; segar(x => x + 1); });
    const sembunyi = () => { if (document.hidden) tutupCoret(k); }; document.addEventListener("visibilitychange", sembunyi);
    return () => { lepas(); document.removeEventListener("visibilitychange", sembunyi); tutupCoret(k); }; }, [!!hal, k]);
  // stabilo lama (per paragraf, v8.45) → per kata
  useEffect(() => { if (!hal) return; const lama = LS.baca(kunciCoret("stabilo", k), null); if (!lama || !Object.keys(lama).length) return;
    const o = LS.baca(KS, {}); Object.keys(lama).forEach(key => { const [i, j] = key.split("-").map(Number), b = hal[i] && hal[i].blok[j]; if (!b || o[key]) return;
      const n = b.ar ? jumlahKata(b.ar) : jumlahKata(b.bait[0]) + jumlahKata(b.bait[1]), m = {}; for (let w = 0; w < n; w++) m[w] = 0; o[key] = m; });
    LS.tulis(KS, o); try { localStorage.removeItem(kunciCoret("stabilo", k)); } catch (e) { } ubah(); }, [!!hal]);
  // gestur stabilo / pena (mode Geser = halaman digulir seperti biasa)
  useEffect(() => {
    const el = akar.current; if (!el || !siap || !alat || mode === "geser") return;
    let drag = null, raf = 0;
    const kataDi = (x, y) => { const t = document.elementFromPoint(x, y), w = t && t.closest && t.closest(".mk-w"), b = w && w.closest("[data-k]"); return b ? { key: b.dataset.k, w: +w.dataset.w } : null; };
    const titik = (art, e) => { const r = art.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
    const lepas = () => { window.removeEventListener("pointermove", gerak); window.removeEventListener("pointerup", naik); window.removeEventListener("pointercancel", naik); };
    const turun = e => {
      if (e.button > 0 || !e.target.closest || e.target.closest("button, a, input, textarea, .mk-ab")) return;
      if (alat === "stabilo") { const t = kataDi(e.clientX, e.clientY); if (!t) return; e.preventDefault();
        if (mode === "hapus") { hapusRun(t); return; }
        drag = { key: t.key, a: t.w, b: t.w }; setPv({ key: t.key, a: t.w, b: t.w, c: wS });
      } else { const art = e.target.closest(".mk-hal"); if (!art) return; e.preventDefault();
        const i = +art.dataset.i, p = titik(art, e);
        if (mode === "hapus") { hapusGaris(i, p, art.clientWidth); drag = { hapus: i, art }; }
        else { drag = { i, art, g: { c: wP, w: TEBAL[tb][1], W: art.clientWidth, p: [p] } }; setGaris({ i, ...drag.g, p: [p] }); } }
      window.addEventListener("pointermove", gerak); window.addEventListener("pointerup", naik); window.addEventListener("pointercancel", naik);
    };
    const gerak = e => { if (!drag) return;
      if (drag.key) { const t = kataDi(e.clientX, e.clientY); if (t && t.key === drag.key && t.w !== drag.b) { drag.b = t.w; setPv({ key: drag.key, a: drag.a, b: t.w, c: wS }); } }
      else if (drag.hapus != null) hapusGaris(drag.hapus, titik(drag.art, e), drag.art.clientWidth);
      else { const p = titik(drag.art, e), q = drag.g.p[drag.g.p.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5) { drag.g.p.push(p); cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => drag && drag.g && setGaris({ i: drag.i, ...drag.g, p: drag.g.p.slice() })); } } };
    const naik = () => { lepas(); if (!drag) return; const d = drag; drag = null; cancelAnimationFrame(raf);
      if (d.key) { commitStb(d.key, d.a, d.b, wS); setPv(null); } else if (d.g) { commitGaris(d.i, d.g); setGaris(null); } };
    el.addEventListener("pointerdown", turun);
    return () => { el.removeEventListener("pointerdown", turun); lepas(); };
  }, [alat, mode, wS, wP, tb, siap]);
  // v8.70 hanya beberapa halaman di sekitar tempat membaca yang digambar (dulu semua halaman sekaligus: kitab 125 halaman membuat
  // HP diam beberapa detik). Halaman berikutnya & sebelumnya ditambahkan sebelum pembaca sampai ke sana; bila ditambahkan di atas,
  // posisi gulir disesuaikan pada saat yang sama sehingga baris yang sedang dibaca tidak bergeser.
  const [depan, setDepan] = useState(!!awal), [jen, setJen] = useState(null), tuju = useRef(null), jangkar = useRef(null), buka = i => ({ a: Math.max(0, i - 1), b: Math.min(hal.length - 1, i + 2) });
  useLayoutEffect(() => { if (!siap) return; const t = ruj ? { i: ruj.i, blok: ruj.l[0].j } : cariHalaman(hal, asli, n, blok), i = t.i; setKini(i);
    if (terj || blok != null) setTerbuka(o => { const x = { ...o, [i]: true }; if (Array.isArray(terj)) hal.forEach((h, j) => { if (terj.includes(h.n) || (h.di || []).some(u => terj.includes(u.n))) x[j] = true; }); return x; });
    tuju.current = { i, blok: t.blok, ruj, sorot: cari || blok != null, paksa: !awal }; setJen(buka(i)); }, [siap, n, ruj]);
  useLayoutEffect(() => {
    if (!jen || !akar.current) return;
    pasBait(akar.current);
    const t = tuju.current, g = gulirEl();
    if (t) { const el = document.getElementById("mkh-" + t.i); if (!el) return; tuju.current = null; jangkar.current = null;
      const pr = t.blok != null ? akar.current.querySelector(`[data-k="${t.i}-${t.blok}"]`) : null, kr = t.ruj ? akar.current.querySelector(`[data-k="${t.i}-${t.ruj.l[0].j}"] .mk-w[data-w="${t.ruj.l[0].a}"]`) : null, sasaran = kr || pr || el;
      if (t.i > 0 || pr || t.paksa) g.scrollTop += sasaran.getBoundingClientRect().top - (kr ? 150 : pr ? 84 : 70); else g.scrollTop = 0;
      if (t.sorot && !kr) { sasaran.classList.add("mk-sorot"); setTimeout(() => sasaran.classList.remove("mk-sorot"), 2400); }
    } else if (jangkar.current) { const { el, y } = jangkar.current; jangkar.current = null; if (el.isConnected) { const d = el.getBoundingClientRect().top - y; if (Math.abs(d) > .5) g.scrollTop += d; } }
  }, [jen, terbuka, hrk, atur, alat]);
  // tambah halaman saat mendekati ujung bawah / atas
  useEffect(() => {
    if (!jen || !akar.current || typeof IntersectionObserver === "undefined") return;
    const g = gulirEl(), sasaran = g === document.scrollingElement ? window : g; let dekatAtas = false, henti = 0;
    const naik = () => { if (!dekatAtas || jen.a === 0) return; const el = document.getElementById("mkh-" + jen.a); if (!el) return;
      jangkar.current = { el, y: el.getBoundingClientRect().top }; dekatAtas = false; setJen(j => ({ a: Math.max(0, j.a - 2), b: j.b })); };
    // di atas: tunggu guliran berhenti sejenak (iPhone menghentikan luncuran bila posisi gulir diubah), kecuali ujungnya sudah dekat
    const saatGulir = () => { clearTimeout(henti); if (!dekatAtas) return; const el = document.getElementById("mkh-" + jen.a); if (el && el.getBoundingClientRect().top > -250) naik(); else henti = setTimeout(naik, 140); };
    const io = new IntersectionObserver(es => es.forEach(e => { const bawah = e.target.classList.contains("mk-ujung-b");
      if (bawah) { if (e.isIntersecting) setJen(j => (j.b >= hal.length - 1 ? j : { a: j.a, b: Math.min(hal.length - 1, j.b + 2) })); }
      else { dekatAtas = e.isIntersecting; if (dekatAtas) saatGulir(); } }), { rootMargin: "1400px 0px 1600px 0px" });
    akar.current.querySelectorAll(".mk-ujung-a,.mk-ujung-b").forEach(el => io.observe(el));
    sasaran.addEventListener("scroll", saatGulir, { passive: true });
    return () => { io.disconnect(); clearTimeout(henti); sasaran.removeEventListener("scroll", saatGulir); };
  }, [jen]);
  // halaman yang sedang dibaca
  useEffect(() => {
    if (!jen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { if (e.target.dataset.depan) { setDepan(true); return; } setDepan(false); const i = +e.target.dataset.i; setKini(i); const h = hal[i]; if (h) catatAkhir(k, h.n, h.judul, h.di && h.di[0].n); } }); }, { rootMargin: "-22% 0px -74% 0px" });
    (akar.current || document).querySelectorAll(".mk-hal,[data-depan]").forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [jen]);
  // cubit di halaman = ukuran huruf (selama tidak sedang memakai pena/stabilo)
  const ukRef = useRef(atur.uk); ukRef.current = atur.uk;
  const simpanUk = useRef(null); simpanUk.current = u => setAtur({ uk: u });
  useEffect(() => { const el = akar.current; if (!el || !siap || alat) return;
    return pasangCubitHuruf(el, { gulir: gulirEl, ambil: () => ukRef.current,
      coba: u => { el.style.setProperty("--mk-uk", batasUk(u) / 100); const p = el.querySelector(".mk-pil"); if (p) p.textContent = "Huruf " + batasUk(u) + "%"; },
      selesai: u => { const p = el.querySelector(".mk-pil"); if (p) p.textContent = p.dataset.hal; simpanUk.current(batasUk(u)); } }); }, [siap, alat, k]);
  if (!m) return html`<div class="mk"><${Kepala} judul="Maktabah" /></div>`;
  const kanan = html`<span class="mk-alat">
    <button type="button" class="mk-ib" aria-label="Cari ibarat" onClick=${() => setLembar("cari")}><${Icon} n="search" s=${19} /></button>
    <button type="button" class="mk-ib" aria-label="Pengaturan baca" onClick=${() => setLembar("atur")}><b class="mk-aa">T</b></button>
    <button type="button" class="mk-ib" aria-label="Daftar isi" onClick=${() => setLembar("isi")}><${Icon} n="list" s=${20} /></button></span>`;
  // kitab yang halamannya mengikuti cetakan menampilkan nomor halaman cetaknya
  const posisi = hal && hal[kini] && hal[kini].hlm ? `Hal. ${hal[kini].hlm} / ${hal[hal.length - 1].hlm}` : hal ? `${kini + 1} / ${hal.length}` : "";
  const lebar = layarLebar(), kr = html`<div class="mk-halaman" aria-busy="true"><div class="mk-hal mk-kr">${[88, 96, 92, 70, 95, 90, 97, 60].map(w => html`<i style=${`width:${w}%`}></i>`)}</div></div>`;
  if (!siap) return html`<div class="mk mk-baca"><${Kepala} gelap judul=${m.judul} sub=${(PENGARANG[m.pg] || {}).nama || ""} kanan=${kanan} />${err ? html`<div class="wrap"><p class="bt-pet">${err}</p></div>` : m.src === "teks" && !hal ? html`<div class="wrap"><p class="bt-pet">Mengambil kitab (${String(KITAB_TEKS[m.teks].mb).replace(".", ",")} MB). Cukup sekali, sesudah ini tersimpan di HP.</p></div>${kr}` : lebar ? html`<div class="mk-pc"><nav class="mk-panel"></nav>${kr}</div>` : kr}</div>`;
  const ke = (i, blok) => { setLembar(null); tuju.current = { i, blok: blok || undefined, sorot: 1, paksa: 1 }; setJen(j => (j && i >= j.a && i <= j.b ? { ...j } : buka(i))); };
  const togTanda = i => { const o = LS.baca(KT, {}); if (o[i]) delete o[i]; else o[i] = Date.now(); LS.tulis(KT, o); ubah(); toast(o[i] ? "Halaman ditandai" : "Tanda dihapus", "ok"); };
  const simpanCatat = (i, t) => { const o = LS.baca(KC, {}); if (t.trim()) o[i] = t.trim().slice(0, 1000); else delete o[i]; LS.tulis(KC, o); ubah(); };
  const bukaAlat = a => { if (alat === a) { setAlat(null); return; } setAlat(a); setMode("pakai");
    toast(a === "stabilo" ? "Seret jari di atas kata untuk memberi stabilo. Ketuk Geser untuk menggulir." : "Tulis atau coret dengan jari. Ketuk Geser untuk menggulir.", "info"); };
  const warnaBlok = key => { const m = { ...(stb[key] || {}) }; if (pv && pv.key === key) for (let w = Math.min(pv.a, pv.b); w <= Math.max(pv.a, pv.b); w++) m[w] = pv.c; return m; };
  // v9.23 kitab yang sedang dipelajari: tombol "Selesai dibaca" di bawah halaman, ajakan kuis di halaman terakhir bagian yang sudah selesai
  const belajar = isiBelajar(k), aktif = !!belajar.t && m.src !== "teks", kuisDi = {};
  if (aktif) bagian.forEach(b => { if (b.hal.every(h => belajar["b" + h.n])) kuisDi[b.hal[b.hal.length - 1].n] = b; });
  // halaman cetak: yang dicatat "sudah dibaca" adalah fasal/bab yang SELESAI di halaman itu
  const tamatDi = h => (h.selesai || [h.n]), sudah = h => tamatDi(h).every(x => belajar["b" + x]), kuisHal = h => tamatDi(h).map(x => kuisDi[x]).find(Boolean);
  const togSelesai = i => { const h = hal[i], ya = !sudah(h); tamatDi(h).forEach(x => tandaiSelesai(k, x, ya)); const r = ringkasBelajar(k, asli); segar(x => x + 1);
    if (ya && (r.tamat || r.hariIni.length === r.t)) toast(r.tamat ? "Alhamdulillah, seluruh kitab sudah dibaca" : "Target hari ini selesai", "ok"); };
  const huruf = hurufSt === "cadangan" ? HURUF[1][2] : (HURUF.find(h => h[0] === atur.huruf) || HURUF[0])[2], rapat = !alat;
  // warna stabilo satu halaman (hanya yang ada isinya)
  const warnaHal = i => { const o = {}; Object.keys(stb).forEach(key => { if (key.startsWith(i + "-")) o[key] = warnaBlok(key); }); if (pv && pv.key.startsWith(i + "-")) o[pv.key] = warnaBlok(pv.key);
    if (rujOn && !alat && ruj.i === i) ruj.l.forEach(x => { const key = i + "-" + x.j, w = { ...(o[key] || {}) }; for (let y = x.a; y <= x.b; y++) w[y] = "r"; o[key] = w; }); return o; };
  const keRuj = () => { tuju.current = { i: ruj.i, ruj, paksa: 1 }; setJen(j => (j && ruj.i >= j.a && ruj.i <= j.b ? { ...j } : buka(ruj.i))); };
  // isi berubah tinggi (terjemah dibuka, harakat, ukuran huruf): paragraf yang sedang terlihat tetap di tempatnya
  const tahan = () => { const l = akar.current ? [...akar.current.querySelectorAll(".mk-blok")] : [], el = l.find(x => x.getBoundingClientRect().bottom > 90); if (el) jangkar.current = { el, y: el.getBoundingClientRect().top }; };
  const aksi = { lapor: i => tamu() ? toast("Masuk dengan akun pondok untuk melaporkan salah ketik", "info") : setLembar({ lapor: i }), tanda: togTanda, catat: i => setLembar({ catat: i }), selesai: togSelesai, kuis: i => nav.go("belajarKuis", { k, b: kuisHal(hal[i]).id }),
    buka: i => { tahan(); setTerbuka(o => ({ ...o, [i]: true })); }, tutup: i => { tahan(); atur.terj ? setAtur({ terj: 0 }) : setTerbuka(o => ({ ...o, [i]: false })); }, harakat: (i, v) => { tahan(); setHrk(o => ({ ...o, [i]: v })); } };
  // daftar isi: per fasal/bab (asli); di kitab berhalaman cetak, ketukannya menuju halaman & paragraf awal fasal itu
  const awalDi = x => cariHalaman(hal, asli, asli[x].n, 0), keIsi = cet ? (x, j) => { const t = awalDi(x); if (j) { const u = cariHalaman(hal, asli, asli[x].n, j); ke(u.i, u.blok); } else ke(t.i, t.blok); } : ke;
  const nomorIsi = cet ? x => hal[awalDi(x).i].hlm : null;
  const kiniIsi = cet ? Math.max(0, asli.indexOf((hal[kini] && hal[kini].di[0]) || asli[0])) : kini;
  return html`<div ref=${akar} class=${"mk mk-baca" + (alat ? " mk-alat-on" : "") + (alat && mode !== "geser" ? " mk-coret" : "") + (depan && !alat ? " mk-di-depan" : "")} style=${`--mk-uk:${atur.uk / 100};--mk-huruf:${huruf}`}>
    <${Kepala} gelap judul=${m.judul} sub=${`${k === "arbain" ? 42 : hal.length} ${cet ? "halaman" : satuan(m)} · ${(PENGARANG[m.pg] || {}).nama || ""}`} kanan=${kanan} />
    <div class=${lebar ? "mk-pc" : "mk-hp"}>${lebar ? html`<${PanelIsi} hal=${asli} kini=${kiniIsi} ke=${keIsi} nomor=${nomorIsi} />` : null}<div class="mk-halaman">
      <i class="mk-ujung-a" aria-hidden="true"></i>
      ${jen && jen.a === 0 ? html`<${BagianDepan} m=${m} hal=${asli} ke=${keIsi} nomor=${nomorIsi} cet=${cet} />` : null}
      ${jen ? hal.slice(jen.a, jen.b + 1).map((h, x) => { const i = jen.a + x;
        return html`<${Lembaran} key=${i} i=${i} h=${h} m=${m} tr=${!!(atur.terj || terbuka[i])} hk=${!!(hrk[i] == null ? atur.harakat : hrk[i])} uk=${atur.uk} huruf=${huruf} tanda=${!!tanda[i]} catat=${catat[i] || ""}
          warna=${warnaHal(i)} pena=${pena[i]} lw=${pena[i] || garis ? lw : 0} garis=${garis && garis.i === i ? garis : null} rapat=${rapat}
          bel=${aktif && tamatDi(h).length ? (sudah(h) ? 2 : 1) : 0} kuis=${aktif && kuisHal(h) ? kuisHal(h).judul : ""} ruj=${rujOn && !alat && ruj.i === i ? ruj : null} aksi=${aksi} />`; }) : null}
      <i class="mk-ujung-b" aria-hidden="true"></i>
      ${jen && jen.b === hal.length - 1 ? html`<div class="mk-tamat"><span dir="rtl">تَمَّتْ بِحَمْدِ اللهِ</span><small>Selesai · ${m.judul}</small>
        <button type="button" class="mk-btn2" onClick=${() => nav.go("maktabahKitab", { k })}>Info kitab & kitab terkait</button></div>` : null}
    </div></div>
    ${rujOn && !alat ? html`<div class="mk-ruj"><button type="button" onClick=${keRuj}>Bagian yang dirujuk</button><button type="button" class="x" aria-label="Hapus tanda rujukan" onClick=${() => setTutupRuj(ruj)}><${Icon} n="x" s=${16} w=${2.4} /></button></div>` : null}
        ${alat ? html`<${BilahAlat} alat=${alat} mode=${mode} setMode=${setMode} warna=${alat === "stabilo" ? wS : wP} setWarna=${alat === "stabilo" ? setWS : setWP} tebal=${tb} setTebal=${setTb}
        bisaUrung=${undo.current.length > 0} urung=${urung} selesai=${() => { setAlat(null); setPv(null); setGaris(null); }} />`
      : html`<div class="mk-bilah" role="toolbar" aria-label="Alat baca"><div>
      <button type="button" class="mk-bl" aria-label="Kembali ke layar sebelumnya" onClick=${() => nav.back()}><${Icon} n="left" s=${24} w=${2.2} /></button>
      <button type="button" class="mk-bl mk-fab putih" aria-label="Pena: garis atau coret" onClick=${() => bukaAlat("pena")}><${Icon} n="pen" s=${22} w=${2} /></button>
      <button type="button" class="mk-bl mk-fab" aria-label="Stabilo" onClick=${() => bukaAlat("stabilo")}><${Icon} n="stabilo" s=${23} w=${2} /></button>
      <button type="button" class="mk-pil" aria-live="polite" title="Daftar isi" data-hal=${posisi} onClick=${() => setLembar("isi")}>${posisi}</button>
      <span class="mk-huruf-t" role="group" aria-label="Ukuran huruf"><button type="button" class="mk-bl" aria-label="Perkecil huruf" disabled=${atur.uk <= UK_MIN} onClick=${() => { tahan(); setAtur({ uk: batasUk(atur.uk - 20) }); }}>A-</button>
        <button type="button" class="mk-bl" aria-label="Perbesar huruf" disabled=${atur.uk >= UK_MAKS} onClick=${() => { tahan(); setAtur({ uk: batasUk(atur.uk + 20) }); }}>A+</button></span></div></div>`}
    ${lembar === "atur" ? html`<${LembarAtur} atur=${atur} setAtur=${o => { tahan(); setAtur(o); }} tutup=${() => setLembar(null)} />` : null}
    ${lembar === "isi" ? html`<${LembarIsi} m=${m} hal=${hal} asli=${asli} k=${k} ke=${ke} keIsi=${keIsi} nomor=${nomorIsi} tutup=${() => setLembar(null)} />` : null}
    ${lembar && lembar.catat != null ? html`<${LembarCatat} k=${k} awal=${catat[lembar.catat] || ""} judul=${hal[lembar.catat] ? hal[lembar.catat].judul : ""} simpan=${t => { simpanCatat(lembar.catat, t); setLembar(null); }} tutup=${() => setLembar(null)} />` : null}
    ${lembar && lembar.lapor != null && hal[lembar.lapor] ? html`<${LembarLapor} m=${m} k=${k} h=${hal[lembar.lapor]} i=${lembar.lapor} tutup=${() => setLembar(null)} />` : null}
    ${lembar === "cari" ? html`<${LembarCari} hal=${hal} ke=${ke} awal=${cari} tutup=${() => setLembar(null)} />` : null}
  </div>`;
}
function LembarAtur({ atur, setAtur, tutup }) {
  const huruf = (HURUF.find(h => h[0] === atur.huruf) || HURUF[0])[2];
  return html`<${Sheet} open=${true} title="Pengaturan baca" onClose=${tutup}><div class="mk-atur">
    <p class="mk-atur-ket">Berlaku untuk semua kitab di Maktabah.</p>
    <div class="mk-pratinjau" dir="rtl" style=${`font-family:${huruf};font-size:${24 * atur.uk / 100}px`}>${atur.harakat ? "بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ" : "بسم الله الرحمن الرحيم"}<br />${atur.harakat ? "الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ" : "الحمد لله رب العالمين"}</div>
    <p class="mk-atur-l">Ukuran huruf</p>
    <div class="mk-uk"><button type="button" onClick=${() => setAtur({ uk: batasUk(atur.uk - 10) })}>A-</button>
      <input type="range" min=${UK_MIN} max=${UK_MAKS} step="10" value=${atur.uk} onInput=${e => setAtur({ uk: +e.target.value })} aria-label="Ukuran huruf" />
      <button type="button" onClick=${() => setAtur({ uk: batasUk(atur.uk + 10) })}>A+</button><b>${atur.uk}%</b></div>
    <p class="mk-atur-l">Harakat</p>
    <div class="mk-pil2">${[[1, "Dengan harakat", "بَ"], [0, "Tanpa harakat", "ب"]].map(([v, t, c]) => html`<button type="button" class=${atur.harakat === v ? "on" : ""} onClick=${() => setAtur({ harakat: v })}><b>${t}</b><span dir="rtl">${c}</span></button>`)}</div>
    <p class="mk-atur-l">Jenis huruf</p>
    <div class="mk-pil2 tiga">${HURUF.map(([v, t, ff]) => html`<button type="button" class=${atur.huruf === v ? "on" : ""} onClick=${() => setAtur({ huruf: v })}><b>${t}</b><span dir="rtl" style=${`font-family:${ff}`}>نصّ</span></button>`)}</div>
    <p class="mk-atur-l">Terjemah</p>
    <div class="mk-pil2">${[[0, "Ketuk per halaman"], [1, "Tampilkan semua"]].map(([v, t]) => html`<button type="button" class=${atur.terj === v ? "on" : ""} onClick=${() => setAtur({ terj: v })}><b>${t}</b></button>`)}</div>
    <p class="mk-atur-l">Tampilan</p>
    <${PilihTema} />
    <button type="button" class="mk-reset" onClick=${() => setAtur(ATUR0)}>Kembalikan ke bawaan</button>
    <button type="button" class="mk-btn penuh" onClick=${tutup}>Selesai</button></div></${Sheet}>`;
}
function LembarCatat({ k, awal, judul, simpan, tutup }) {
  const [t, setT] = useState(awal);
  return html`<${Sheet} open=${true} title="Catatan saya" onClose=${tutup}><div class="mk-catat-l">
    <p class="mk-atur-ket">Halaman: ${judul}. ${ketCoret(k)}</p>
    <textarea rows="6" maxlength="1000" value=${t} onInput=${e => setT(e.target.value)} placeholder="Tulis faedah, keterangan guru, atau pertanyaan…"></textarea>
    <div class="mk-aksi2"><button type="button" class="mk-tb2 hijau" onClick=${() => simpan("")}>${awal ? "Hapus" : "Batal"}</button><button type="button" class="mk-tb2 biru penuh" onClick=${() => simpan(t)}>Simpan</button></div></div></${Sheet}>`;
}
// v8.70 PC: daftar isi selalu terbuka di samping halaman; bagian yang sedang dibaca disorot
// Bagian depan kitab, seperti buku cetak: sampul → halaman judul → daftar isi. Tampil di atas halaman pertama.
function BagianDepan({ m, hal, ke, nomor, cet }) {
  const no = i => (nomor ? nomor(i) : i + 1);
  const p = PENGARANG[m.pg] || {}, [buka, setBuka] = useState(""), [semua, setSemua] = useState(false);
  const bab = useMemo(() => { const x = new Map(); hal.forEach((h, i) => { if (h.ke) return; if (!x.has(h.bab)) x.set(h.bab, { j: h.bab, ar: h.babAr, l: [] }); x.get(h.bab).l.push(i); }); return [...x.values()]; }, [hal]);
  // pembukaan dan penutup diberi tanda sendiri; penutup yang berada di dalam bab terakhir (UJUNG/LETAK_TUTUP di ujung_kitab.js) ditulis sebagai baris tersendiri
  const buka0 = hal[0] && hal[0].jns === "buka" ? hal[0].bab : "";
  const tutup = useMemo(() => { for (let i = hal.length - 1; i >= 0 && i >= hal.length - 3; i--) { if (hal[i].ke) continue; const j = hal[i].blok.findIndex(b => b.tutup); if (j >= 0) return { i, j }; if (hal[i].jns === "tutup" && !/^penutup bab/i.test(hal[i].judul)) return { i, j: 0, bab: /^penutup/i.test(hal[i].bab) ? hal[i].bab : "" }; } return null; }, [hal]);
  const tanda = b => (b.j === buka0 && !/^pembukaan/i.test(b.j) ? "Pembukaan" : "");
  const satu = bab.length === 1, tampil = semua || bab.length <= 24 ? bab : bab.slice(0, 20); // kitab tanpa pembagian bab: langsung daftar fasalnya
  const anak = l => l.map(i => html`<button type="button" key=${i} onClick=${() => ke(i)}><span>${hal[i].judul}</span><span>${no(i)}</span></button>`);
  const g = PENGANTAR[m.k], letak = g && g.b && /^(aqidah)$/.test(m.k) ? "penutup" : "pembukaan"; // kata pengantar dari aplikasi, bukan muqaddimah pengarang
  const lompat = () => { const el = document.getElementById("mk-daftar-isi"); if (el) el.scrollIntoView({ block: "start" }); };
  const ket = [["Jenis karya", [m.jenis, m.mazhab && "mazhab " + m.mazhab].filter(Boolean).join(", ")], ["Tentang kitab", m.hub], ["Pengarang wafat", [p.wafat, p.asal].filter(Boolean).join(", ")], ["Halaman", ketCetak(cet)], ["Sumber teks", m.sumber]].filter(x => x[1]);
  return html`<div style=${`--w:${warnaKitab(m)}`}>
    <section class="mk-dp-sampul" data-depan="1" aria-label=${"Sampul " + m.judul}><${Sampul} m=${m} besar />
      <div class="mk-dp-aksi"><button type="button" class="mk-btn2" onClick=${lompat}><${Icon} n="list" s=${18} />Daftar isi</button><button type="button" class="mk-btn" onClick=${() => ke(0)}><${Icon} n="bookopen" s=${18} />Mulai baca</button></div></section>
    <section class="mk-dp mk-dp-judul" data-depan="1"><h2 dir="rtl" lang="ar">${m.jlAr || m.ar}</h2><h3>${m.jl || m.judul}</h3>${m.kenal ? html`<p class="mk-kenal">Dikenal sebagai ${m.kenal}</p>` : null}
      ${p.nama ? html`<p class="talif" dir="rtl" lang="ar">تأليف</p><p class="pga" dir="rtl" lang="ar">${p.ar}</p><p class="pgl">${p.nama}</p>` : null}
      <dl>${ket.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section>
    ${g ? html`<section class="mk-dp mk-dp-kata" data-depan="1"><header><h2>Kata pengantar</h2><span dir="rtl" lang="ar">تَمْهِيْدٌ</span></header>
      <p>${g.a}</p>${g.b ? html`<p>${g.b}</p>` : null}
      ${g.q ? html`<blockquote><p>${g.q}</p><footer>${p.nama ? p.nama.replace(/\s*\(.*$/, "") : m.judul}, ${letak}</footer></blockquote>` : null}
      <p class="ket">${g.b ? `Alasan penulisan diringkas dari ${letak} kitab ini. ` : ""}${m.src === "teks" && !g.q ? "Isi kitab ditampilkan dalam teks Arab tanpa terjemah." : "Terjemahnya disusun dengan bantuan AI."} Bila ada yang belum jelas, tanyakan kepada guru.</p></section>` : null}
    <section class="mk-dp mk-dp-isi" data-depan="1" id="mk-daftar-isi"><header><h2>Daftar isi</h2><span dir="rtl" lang="ar">الفهرس</span></header>
      ${satu ? html`<div class="mk-dp-anak">${anak(semua ? bab[0].l : bab[0].l.slice(0, 40))}</div>` : tampil.map(b => { const on = buka === b.j, byk = b.l.length > 1;
        return html`<div key=${b.j}><button type="button" class=${"mk-dp-b" + (b.j === buka0 || (tutup && tutup.bab === b.j) ? " emas" : "")} aria-expanded=${byk ? on : null} onClick=${() => (byk ? setBuka(on ? "" : b.j) : ke(b.l[0]))}>
          ${b.ar ? html`<span class="ar" dir="rtl" lang="ar">${b.ar}</span>` : null}<b>${b.j}${tanda(b) ? html`<em>${tanda(b)}</em>` : null}</b><span class="no">${no(b.l[0])}${byk ? html`<${Icon} n="right" s=${15} />` : null}</span></button>
          ${on ? html`<div class="mk-dp-anak">${anak(b.l)}</div>` : null}</div>`; })}
      ${!semua && (satu ? bab[0].l.length > 40 : tampil.length < bab.length) ? html`<button type="button" class="mk-dp-lagi" onClick=${() => setSemua(true)}>Tampilkan semua (${satu ? bab[0].l.length : bab.length})</button>` : null}
      ${tutup && !tutup.bab ? html`<button type="button" class="mk-dp-b emas" onClick=${() => ke(tutup.i, tutup.j)}><span class="ar" dir="rtl" lang="ar">خَاتِمَةٌ</span><b>Penutup kitab</b><span class="no">${no(tutup.i)}</span></button>` : null}</section></div>`;
}
function PanelIsi({ hal, kini, ke, nomor }) {
  const el = useRef(null), bab = useMemo(() => { const m = new Map(); hal.forEach((h, i) => { if (h.ke) return; if (!m.has(h.bab)) m.set(h.bab, []); m.get(h.bab).push(i); }); return [...m]; }, [hal]);
  let aktif = kini; while (aktif > 0 && hal[aktif].ke) aktif--; // halaman lanjutan → fasal induknya
  useEffect(() => { const p = el.current, a = p && p.querySelector(".on"); if (a && (a.offsetTop < p.scrollTop + 60 || a.offsetTop > p.scrollTop + p.clientHeight - 100)) p.scrollTop = a.offsetTop - p.clientHeight * 0.4; }, [kini]);
  return html`<nav class="mk-panel" aria-label="Daftar isi" ref=${el}><header><b>Daftar isi</b><small>${kini + 1} dari ${hal.length}</small></header>
    ${bab.map(([b, l]) => html`<section key=${b}><h3>${b}</h3>${l.map(i => html`<button type="button" key=${i} class=${i === aktif ? "on" : ""} aria-current=${i === aktif ? "true" : null} onClick=${() => ke(i)}><span>${angkaArab(nomor ? nomor(i) : hal[i].no != null ? hal[i].no : i + 1)}</span>${hal[i].judul}</button>`)}</section>`)}</nav>`;
}
function LembarIsi({ m, hal, asli, k, ke, keIsi, nomor: noCetak, tutup }) {
  const lab = i => angkaArab(hal[i].hlm || i + 1); // tanda, stabilo, dan catatan dinomori menurut halaman yang tampil
  const [tab, setTab] = useState("isi"), tanda = LS.baca(kunciCoret("tanda", k), {}), sto = LS.baca(kunciCoret("stb", k), {}), pn = LS.baca(kunciCoret("pena", k), {}), lp = LS.baca("mq:mk-lapor:" + k, []), ct = LS.baca(kunciCoret("catat", k), {});
  const [cr, setCr] = useState(""), nc = normal(cr), cocokJ = h => !h.ke && (!nc || normal(h.judul).includes(nc) || String(h.no) === cr.trim() || normal(h.bab).includes(nc));
  const bab = [...new Set(asli.filter(cocokJ).map(h => h.bab))], nomor = i => (noCetak ? noCetak(i) : asli[i].no != null ? asli[i].no : i + 1); // v8.67: kitab ratusan bab → bisa dicari, nomor = nomor babnya
  // stabilo per kata → potongan berurutan per warna
  const lStab = [];
  Object.keys(sto).forEach(key => { const [i, j] = key.split("-").map(Number), b = hal[i] && hal[i].blok[j]; if (!b) return;
    const kata = (b.ar ? pecahKata(b.ar) : [...pecahKata(b.bait[0]), ...pecahKata(b.bait[1], jumlahKata(b.bait[0]))]).filter(x => x.w != null), mm = sto[key];
    let run = null; kata.forEach(x => { const c = mm[x.i]; if (c != null && run && run.c === c && run.akhir === x.i - 1) { run.t.push(x.w); run.akhir = x.i; }
      else if (c != null) { run = { i, j, c, akhir: x.i, awal: x.i, t: [x.w] }; lStab.push(run); } else run = null; }); });
  lStab.sort((a, b) => a.i - b.i || a.j - b.j || a.awal - b.awal);
  const hPena = Object.keys(pn).map(Number).filter(i => hal[i] && pn[i].length).sort((a, b) => a - b);
  return html`<${Sheet} open=${true} title=${m.judul} onClose=${tutup}><div class="mk-isi">
    <${Seg} items=${[["isi", "Daftar isi"], ["tanda", `Ditandai (${Object.keys(tanda).length})`], ["stabilo", `Stabilo (${lStab.length})`], ["lain", `Lainnya`]]} value=${tab} onChange=${setTab} small />
    ${tab === "isi" ? null : html`<p class="mk-atur-ket">${ketCoret(k)}</p>`}
    ${tab === "isi" && asli.length > 60 ? html`<label class="mk-cari"><${Icon} n="search" s=${18} /><input type="search" value=${cr} onInput=${e => setCr(e.target.value)} placeholder="Cari judul" aria-label="Cari judul atau nomor bab" /></label>` : null}
    ${tab === "isi" ? bab.map(b => html`<p class="mk-isi-bab">${b}</p>${asli.map((h, i) => h.bab === b && cocokJ(h) ? html`<button type="button" class="mk-isi-r" onClick=${() => keIsi(i)}><span>${angkaArab(nomor(i))}</span><b>${h.judul}</b>${!noCetak && tanda[i] ? html`<${Icon} n="bookmark" s=${14} />` : null}</button>` : null)}`)
      : tab === "tanda" ? (Object.keys(tanda).length ? Object.keys(tanda).map(Number).sort((a, b) => a - b).map(i => hal[i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${lab(i)}</span><b>${hal[i].judul}</b></button>` : null) : html`<p class="bt-pet">Belum ada halaman yang ditandai. Ketuk ikon penanda di pojok halaman.</p>`)
      : tab === "lain" ? html`<p class="mk-isi-bab">Catatan saya</p>${Object.keys(ct).length ? Object.keys(ct).map(Number).sort((a, b) => a - b).map(i => hal[i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${lab(i)}</span><b>${hal[i].judul}</b><small>${ct[i].slice(0, 90)}</small></button>` : null) : html`<p class="bt-pet">Belum ada. Ketuk "Tulis catatan" di bawah halaman.</p>`}
        <p class="mk-isi-bab">Coretan pena</p>${hPena.length ? hPena.map(i => html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${lab(i)}</span><b>${hal[i].judul}</b><small>${pn[i].length} coretan</small></button>`) : html`<p class="bt-pet">Belum ada. Ketuk tombol pena di bawah.</p>`}
        <p class="mk-isi-bab">Laporan salah ketik yang saya kirim</p>${lp.length ? lp.map(r => hal[r.i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(r.i)}><span>${lab(r.i)}</span><b dir=${r.kata && r.kata.length ? "rtl" : null}>${(r.kata || []).join(" ") || hal[r.i].judul}</b><small>${r.teks}</small></button>` : null) : html`<p class="bt-pet">Belum ada. Ketuk ikon bendera di pojok halaman bila menemukan salah ketik.</p>`}`
      : (lStab.length ? lStab.map(r => html`<button type="button" class="mk-isi-r stb" onClick=${() => ke(r.i)}><span>${lab(r.i)}</span><b dir="rtl"><i class="mk-stb-dot" style=${"background:" + WARNA_STB[r.c][1]}></i>${hapusHarakat(r.t.join(" ")).slice(0, 90)}</b></button>`)
        : html`<p class="bt-pet">Belum ada stabilo. Ketuk tombol stabilo di bawah, lalu seret jari di atas kata.</p>`)}
  </div></${Sheet}>`;
}
function LembarCari({ hal, ke, awal, tutup }) {
  const [q, setQ] = useState(awal || ""), [qc, setQc] = useState(q); useEffect(() => { const t = setTimeout(() => setQc(q), 180); return () => clearTimeout(t); }, [q]); // dicari setelah jari berhenti mengetik
  const qa = normAr(qc.trim()), qi = normal(qc), ar = /[\u0600-\u06FF]/.test(qa);
  // teks yang sudah dirapikan untuk pencarian disimpan sekali per kitab (kitab 1.500 halaman tidak diolah ulang tiap huruf)
  const bahan = useMemo(() => hal.map(h => { const t = h.blok.map(b => ar ? hapusHarakat(b.ar || (b.bait || []).join(" ")).replace(/ـ/g, "") : (b.tr || "") + " " + (b.j || "")).join(" "); return [t, ar ? normAr(t) : normal(t), ar || h.ke ? "" : normal(h.judul)]; }), [hal, ar]);
  const hasil = useMemo(() => { const o = []; if (qc.trim().length < 2) return o;
    for (let i = 0; i < hal.length && o.length < 60; i++) { const [t, n, j] = bahan[i], pos = n.indexOf(ar ? qa : qi); if (pos >= 0 || (!ar && j.includes(qi))) o.push({ h: hal[i], i, t, pos }); } return o; }, [bahan, qc]);
  return html`<${Sheet} open=${true} title="Cari di kitab ini" onClose=${tutup}><div class="mk-cari-l">
    <label class="mk-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder=${hal[0] && hal[0].polos ? "Ketik ibarat Arab atau judul fasal" : "Ketik ibarat Arab atau kata Indonesia"} /></label>
    <p class="mk-atur-ket">Pencarian langsung di dalam kitab, tanpa AI. Huruf Arab boleh tanpa harakat.</p>
    ${hasil.map(o => { const tt = o.t, pos = o.pos;
      return html`<button type="button" class="mk-isi-r" onClick=${() => ke(o.i)}><span>${angkaArab(o.h.hlm || o.i + 1)}</span><b>${o.h.judul}</b><small dir=${ar ? "rtl" : null} class=${ar ? "ar" : ""}>${pos >= 0 ? "…" + tt.slice(Math.max(0, pos - 30), pos + 60) + "…" : ""}</small></button>`; })}
    ${qc.trim().length >= 2 && !hasil.length ? html`<p class="bt-pet">Tidak ditemukan.</p>` : null}</div></${Sheet}>`;
}
