// Tajwid (v6.78, lanjut v6.79) — menu "Tajwid dan kawan-kawan". v6.78: dibaca seperti BUKU (geser
// halaman demi halaman, bukan kartu/layar terpisah — keputusan pengguna 14 Des 2026). v6.79 (keputusan
// pengguna 15 Des 2026, "bukan itu maksud saya"): ternyata yang dimaksud BUKAN buku satu aliran tanpa
// menu — pengguna mau (1) ADA MENU DEPAN dulu (5 Kelompok Makhraj / 29 Huruf / Sifat Huruf / Alif-Lam /
// Nazham, seperti hub v6.75) yang BARU membuka tampilan buku (geser halaman) khusus topik itu, dan (2)
// isi antar-bagian SALING TERHUBUNG — mis. di halaman huruf Mim, sifat-sifatnya (mis. Ghunnah) punya
// tombol kecil "Bait ..." yang melompat LANGSUNG ke bait Nazham Jazariyah yang membahas sifat itu, dan
// sebaliknya. Karena seluruh topik tetap satu larik halaman + Daftar Isi yang sama (dibangun sekali
// lewat `bangunBuku`), lompatan ini bisa terjadi ke mana pun walau dibuka dari menu topik yang berbeda;
// tombol "Kembali" (ikon panah di kepala, sebelah Daftar Isi) memakai riwayat lompatan di BukuReader
// untuk pulang ke halaman asal. Isi TETAP hasil susunan sendiri (BUKAN salinan dari PDF sumber — lihat
// catatan penting di bawah); tanpa nama/logo/kontak lembaga lain mana pun. Terpisah total dari menu
// Al-Qur'an. Data dari dist/tajwid/tajwid.json. Akses: semua akun + tamu (publik).
//
// CATATAN PENTING (14 Des 2026, jangan diulang): 8 PDF yang dulu jadi rujukan awal fitur ini TERNYATA
// sebagian adalah karya pihak lain yang jelas berhak cipta/beratribusi — kitab cetakan (Syarh
// Al-Jazariyah, Maktabah Al-Adab Kairo), terjemahan pesantren lain (PP Sabilun Najah via
// ibnumajjah.com), dan slide milik lembaga lain (Markaz Qur'an Ibnu Al-Jazary). PDF-PDF itu TIDAK
// BOLEH disalin/ditempel ke aplikasi ini apa adanya walau logonya diganti — itu akan mengaku-aku
// karya orang lain sebagai milik pondok sendiri. Karena itu isi fitur ini tetap disusun ulang
// sendiri (own words) dari data tajwid.json, bukan transkrip PDF. Bait Nazham Jazariyah yang
// klasik (bahasa Arab asli, public domain) hanya dirujuk nomornya, tidak disalin teksnya (OCR
// sumber tidak cukup diandalkan untuk teks klasik).
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, nav, SubHeader, Card, Pill, Tile, Kerangka, TILE } from "./ui.js";
import { RakPdf } from "./buku_pdf.js";
import { BukuReader, Rujuk } from "./buku.js";

let _d = null, _j = null;
const GAGAL = "Data Tajwid belum bisa dimuat. Periksa internet lalu buka lagi (setelah sekali terbuka, bisa dibaca tanpa internet).";
const muat = () => (_d ? Promise.resolve(_d) : (_j = _j || fetch("tajwid/tajwid.json?v=" + __ASETV__).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (_d = d)).catch(() => { _j = null; throw new Error(GAGAL); })));
function useTajwid() {
  const [, setV] = useState(0), [err, setErr] = useState("");
  useEffect(() => { let h = true; muat().then(() => h && setV(1)).catch(e => h && setErr(e.message)); return () => { h = false; }; }, []);
  return { d: _d, err };
}
const Tunggu = ({ err }) => (err ? html`<p class="qr-kosong" style="padding:40px 20px;text-align:center">${err}</p>` : html`<div style="padding:16px"><${Kerangka} n=${4} jenis="teks" /></div>`);

const WARNA_KEL = { jauf: "slate", halq: "coral", lisan: "emerald", syafatain: "blue", khaisyum: "indigo" };
// sifat huruf per huruf kadang diberi catatan kondisi dalam kurung, mis. "Tarqiq (kecuali ...)" —
// dipisah di sini agar Pill tetap pendek (tidak meluber), catatan ditampilkan di bawahnya.
const sifatNama = s => s.replace(/\s*\(.*\)$/, "");
const sifatCatatan = s => { const m = s.match(/\((.*)\)$/); return m ? m[1] : null; };

// "20-21" / "20,22" / "19,62-64" → [[20,21]] / [[20,20],[22,22]] / [[19,19],[62,64]] — untuk mencocokkan
// rentang bait sifat (tajwid.json: d.sifat[].bait) dengan nomor bait Nazham (d.nazham.bait[].no), yang
// tidak selalu tertulis persis sama (satu bait Nazham bisa menaungi beberapa sifat sekaligus).
const uraiBait = s => String(s).split(",").map(seg => { const m = seg.trim().split("-").map(Number); return m.length === 2 ? m : [m[0], m[0]]; });
const tumpangBait = (a, b) => a.some(([a1, a2]) => b.some(([b1, b2]) => a1 <= b2 && b1 <= a2));
function cariBaitNazham(spesBait, d) {
  if (!spesBait) return null;
  const spec = uraiBait(spesBait);
  return d.nazham.bait.find(b => tumpangBait(spec, uraiBait(b.no))) || null;
}

// ilustrasi kecil "letak makhraj" per kelompok (kepala profil sederhana + satu titik zona menyala +
// kilau) — karya sendiri, gaya ramah seperti aplikasi belajar tajwid pada umumnya (bukan diagram
// anatomi lengkap; satu ilustrasi dipakai bersama oleh semua huruf dalam kelompok yang sama).
const ZONA = { khaisyum: { cx: 86, cy: 38, r: 9 }, syafatain: { cx: 78, cy: 68, r: 8 }, lisan: { cx: 64, cy: 63, r: 10 }, jauf: { cx: 54, cy: 56, r: 11 }, halq: { cx: 41, cy: 65, r: 9 } };
function IlustrasiMakhraj({ kelId }) {
  const z = ZONA[kelId] || ZONA.lisan;
  const w = TILE[WARNA_KEL[kelId] || "emerald"];
  return html`<svg viewBox="0 0 120 100" class="tj-ilus" role="img" aria-label="Ilustrasi letak makhraj">
    <path class="tj-ilus-kepala" d="M30 33C28 18 45 9 62 11C78 13 90 25 92 41C93 49 90 55 86 57C88 63 84 69 76 73L74 81L66 75C54 77 38 71 32 59C26 49 27 41 30 33Z" />
    <circle class="tj-ilus-telinga" cx="38" cy="50" r="6" />
    <circle class="tj-ilus-mata" cx="58" cy="37" r="2" />
    <ellipse cx=${z.cx} cy=${z.cy} rx=${z.r} ry=${z.r * 0.8} fill=${w[1]} opacity="0.4" />
    <path transform=${`translate(${z.cx},${z.cy}) scale(0.8)`} d="M0,-6 2,-2 6,0 2,2 0,6 -2,2 -6,0 -2,-2Z" fill=${w[1]} />
  </svg>`;
}

// ---------- halaman-halaman buku (tiap fungsi menerima `go(indeks, anchor?)` untuk tombol Rujuk) ----------
function pgSampul(go, idx) {
  return html`<div class="tj"><div class="wrap">
    <${Card}><p class="tj-intro">Belajar <b>tempat keluarnya huruf</b> (Makharijul Huruf) dan <b>sifat-sifatnya</b> (Sifat Huruf), dengan rujukan Nazham Muqaddimah Al-Jazariyah untuk tiap bagiannya — saling terhubung, ketuk tombol biru di tiap halaman untuk lompat ke bagian terkait.</p>
      <${Rujuk} go=${go} ke=${idx.kelompokAwal} label="Mulai membaca" /></${Card}>
    <p class="tj-label">Isi buku</p>
    <ul class="bl-list">
      <li>5 Kelompok Makhraj → 29 huruf hijaiyah (tempat keluar, cara pengucapan, sifat, kesalahan yang sering terjadi)</li>
      <li>Glosarium Sifat Huruf (19 istilah)</li>
      <li>Hubungan Alif dan Lam Alif</li>
      <li>Rujukan Nazham Muqaddimah Al-Jazariyah</li>
    </ul>
  </div></div>`;
}
function pgKelompok(k, d, i, go, idx) {
  const jml = k.sub ? k.sub.reduce((a, s) => a + s.huruf.length, 0) : k.huruf.length;
  const byId = Object.fromEntries(d.huruf.map(h => [h.id, h]));
  const baris = ids => html`<div class="tj-chips">${ids.map(hid => html`<button type="button" class="tj-chip" onClick=${() => go(idx.huruf[hid])}><span class="tj-chip-ar">${byId[hid] ? byId[hid].huruf : ""}</span><small>${byId[hid] ? byId[hid].nama : hid}</small></button>`)}</div>`;
  return html`<div class="tj"><div class="wrap">
    <p class="tj-label">Kelompok Makhraj ${i + 1} dari 5 · ${jml} huruf</p>
    <${Card} title="Letak Makhraj">
      <div class="tj-ilus-wrap"><${IlustrasiMakhraj} kelId=${k.id} /></div>
      <p>${k.penjelasan}</p>
    </${Card}>
    <${Card} title=${k.nama + " — " + k.arti}>
      <p class="small" style="margin-bottom:8px">Ketuk huruf untuk membaca halamannya masing-masing.</p>
      ${k.sub ? k.sub.map(s => html`<p class="tj-label" style="margin-top:10px">${s.nama}</p>${baris(s.huruf)}`) : baris(k.huruf)}
    </${Card}>
  </div></div>`;
}
function pgHuruf(h, d, go, idx) {
  const k = d.kelompokMakhraj.find(x => x.id === h.kelompok || (x.sub && x.sub.some(s => s.huruf.includes(h.id))));
  const w = TILE[WARNA_KEL[(k && k.id) || "lisan"] || "emerald"];
  // sifat huruf ini → bait Nazham yang membahasnya (dedup per nomor bait)
  const bait = [];
  h.sifat.forEach(s => {
    const sd = d.sifat.find(x => x.nama === sifatNama(s));
    const b = sd && cariBaitNazham(sd.bait, d);
    if (b && !bait.some(x => x.no === b.no)) bait.push(b);
  });
  return html`<div class="tj"><div class="wrap">
    <div class="tj-hero" style=${`background:linear-gradient(160deg,${w[0]},${w[1]})`}>
      <span class="tj-hero-huruf">${h.huruf}</span>
      <b class="tj-hero-nama">${h.nama} (${h.huruf})</b>
    </div>
    ${k ? html`<p class="tj-letak">Letak Makhraj: <b>${k.arti}</b> <${Rujuk} go=${go} ke=${idx.kelompok[k.id]} label=${k.nama} /></p>` : null}
    <${Card} title="Deskripsi Makhraj"><p>${h.makhraj}</p></${Card}>
    <${Card} title="Ilustrasi Makhraj"><div class="tj-ilus-wrap"><${IlustrasiMakhraj} kelId=${k ? k.id : ""} /></div></${Card}>
    <${Card} title="Cara Pengucapan"><p>${h.cara}</p></${Card}>
    <${Card} title="Sifat Huruf">
      <div class="tj-chips2">${h.sifat.map(s => html`<${Pill} t=${sifatNama(s)} tone="gold" />`)}</div>
      ${h.sifat.some(sifatCatatan) ? html`<ul class="bl-list" style="margin-top:8px">${h.sifat.filter(sifatCatatan).map(s => html`<li><b>${sifatNama(s)}:</b> ${sifatCatatan(s)}</li>`)}</ul>` : null}
      <${Rujuk} go=${go} ke=${idx.sifat} label="Lihat Glosarium Sifat Huruf" />
    </${Card}>
    ${bait.length ? html`<${Card} title="Rujukan Nazham Jazariyah">
      <p class="small" style="margin-bottom:8px">Dalil sifat-sifat huruf ini dibahas di bait berikut:</p>
      <div class="tj-chips2">${bait.map(b => html`<${Rujuk} go=${go} ke=${idx.nazham} anchor=${"bait-" + b.no} label=${"Bait " + b.no} icon="list" />`)}</div>
    </${Card}>` : null}
    <${Card} title="Kesalahan yang Sering Terjadi" cls="tj-salah"><ul class="bl-list">${h.kesalahan.map(x => html`<li>${x}</li>`)}</ul>${h.catatanKhusus ? html`<p class="tj-catatan">${h.catatanKhusus}</p>` : null}</${Card}>
  </div></div>`;
}
function pgSifat(d, go, idx) {
  const grup = {}; d.sifat.forEach(s => { (grup[s.grup] = grup[s.grup] || []).push(s); });
  return html`<div class="tj"><div class="wrap">
    <p class="tj-label">Glosarium Sifat Huruf</p>
    <${Card}><p class="small">19 istilah yang menggambarkan karakter bunyi tiap huruf hijaiyah saat diucapkan. Ketuk nomor bait untuk membaca dalilnya di Nazham Jazariyah.</p></${Card}>
    ${Object.entries(grup).map(([g, list]) => html`<${Card} title=${g.includes("/") ? g : null}>
      ${list.map(s => { const b = cariBaitNazham(s.bait, d); return html`<div class="tj-sifat-row"><div class="tj-sifat-h"><b>${s.nama}</b>${b ? html`<${Rujuk} go=${go} ke=${idx.nazham} anchor=${"bait-" + b.no} label=${"Bait " + s.bait} icon="list" />` : (s.bait ? html`<small class="tj-bait">bait ${s.bait}</small>` : null)}</div><p class="tj-sifat-a">${s.arti}</p><p class="tj-sifat-h2">${s.huruf.length} huruf: ${s.huruf.map(hid => { const hh = d.huruf.find(x => x.id === hid); return hh ? html`<button type="button" class="tj-link-inline" onClick=${() => go(idx.huruf[hid])}>${hh.nama}</button>` : hid; }).reduce((a, b2, n) => n ? [...a, ", ", b2] : [b2], [])}</p></div>`; })}
    </${Card}>`)}
  </div></div>`;
}
function pgAlifLam(d) {
  const c = d.catatanAlifLam;
  if (!c) return html`<div class="tj"><div class="wrap"></div></div>`;
  return html`<div class="tj"><div class="wrap">
    <p class="tj-label">${c.judul}</p>
    ${c.isi.map(p => html`<${Card}><p>${p}</p></${Card}>`)}
  </div></div>`;
}
function pgNazham(d) {
  const n = d.nazham;
  return html`<div class="tj"><div class="wrap">
    <p class="tj-label">${n.judul}</p>
    <${Card}><p class="small">${n.pengarang}</p><p class="small" style="margin-top:6px">${n.catatan}</p></${Card}>
    ${n.bait.map(b => html`<div class="tj-nazham-row" id=${"bait-" + b.no}><span class="tj-nazham-no">${b.no}</span><div><b>${b.topik}</b><p>${b.ringkas}</p></div></div>`)}
  </div></div>`;
}

// ---------- susunan satu buku penuh (dipakai bersama oleh Menu & Buku, supaya indeks halaman sama) ----------
function bangunBuku(d) {
  const hal = [], toc = [], idx = { kelompok: {}, huruf: {} };
  idx.sampul = 0; hal.push(go => pgSampul(go, idx)); toc.push({ label: "Pengantar", h: 0 });
  toc.push({ bab: "5 Kelompok Makhraj" });
  d.kelompokMakhraj.forEach((k, i) => {
    idx.kelompok[k.id] = hal.length;
    hal.push(go => pgKelompok(k, d, i, go, idx));
    toc.push({ label: k.nama, h: hal.length - 1 });
  });
  idx.kelompokAwal = idx.kelompok[d.kelompokMakhraj[0].id];
  toc.push({ bab: "29 Huruf Hijaiyah" });
  d.huruf.forEach(h => {
    idx.huruf[h.id] = hal.length;
    hal.push(go => pgHuruf(h, d, go, idx));
    toc.push({ label: `${h.huruf}  ${h.nama}`, h: hal.length - 1 });
  });
  idx.hurufAwal = idx.huruf[d.huruf[0].id];
  toc.push({ bab: "Lainnya" });
  idx.sifat = hal.length; hal.push(go => pgSifat(d, go, idx)); toc.push({ label: "Sifat Huruf", h: hal.length - 1 });
  idx.alifLam = hal.length; hal.push(() => pgAlifLam(d)); toc.push({ label: "Hubungan Alif dan Lam Alif", h: hal.length - 1 });
  idx.nazham = hal.length; hal.push(() => pgNazham(d)); toc.push({ label: "Rujukan Nazham Jazariyah", h: hal.length - 1 });
  return { hal, toc, idx };
}

// ---------- layar menu depan (topik) ----------
export function TajwidMenu() {
  const { d, err } = useTajwid();
  const buku = useMemo(() => (d ? bangunBuku(d) : null), [d]);
  if (!buku) return html`<div class="tj"><${SubHeader} title="Tajwid" sub="Makharijul & Sifat Huruf" /><${Tunggu} err=${err} /></div>`;
  const { idx } = buku;
  const bk = n => nav.go("tajwidBuku", { awal: n });
  return html`<div class="tj"><${SubHeader} title="Tajwid" sub="Makharijul & Sifat Huruf" />
    <div class="wrap">
      <${RakPdf} menu="tajwid" />
      <${Card}><p class="tj-intro">Belajar tempat keluarnya huruf (Makharijul Huruf) dan sifat-sifatnya, dengan rujukan Nazham Muqaddimah Al-Jazariyah — tiap bagian saling terhubung.</p></${Card}>
      <p class="tj-label">Pilih topik</p>
      <div class="tiles">
        <${Tile} icon="tajwidI" label="Pengantar" color="teal" onClick=${() => bk(idx.sampul)} />
        <${Tile} icon="mapel" label="5 Kelompok Makhraj" color="slate" onClick=${() => bk(idx.kelompokAwal)} />
        <${Tile} icon="nilai" label="29 Huruf Hijaiyah" color="coral" onClick=${() => bk(idx.hurufAwal)} />
        <${Tile} icon="bintang" label="Sifat Huruf" color="gold" onClick=${() => bk(idx.sifat)} />
        <${Tile} icon="dokumen" label="Alif & Lam Alif" color="blue" onClick=${() => bk(idx.alifLam)} />
        <${Tile} icon="kunciBuku" label="Nazham Jazariyah" color="indigo" onClick=${() => bk(idx.nazham)} />
      </div>
    </div>
  </div>`;
}

// ---------- layar buku (geser halaman + Daftar Isi), dibuka dari salah satu topik di Menu ----------
export function TajwidBuku({ awal }) {
  const { d, err } = useTajwid();
  const buku = useMemo(() => (d ? bangunBuku(d) : null), [d]);
  if (!buku) return html`<div class="tj"><${SubHeader} title="Tajwid" sub="Makharijul & Sifat Huruf" /><${Tunggu} err=${err} /></div>`;
  return html`<${BukuReader} judul="Tajwid" sub="Makharijul & Sifat Huruf" halaman=${buku.hal} toc=${buku.toc} awal=${awal} />`;
}
