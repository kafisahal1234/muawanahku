// v8.33 Menu Fiqih (keputusan pengguna 21 Des 2026): jalur utama mazhab Syafi'i (kitab pesantren: Safinah → Kasyifatus Saja, Fathul Qarib),
// kotak "Perbandingan 4 mazhab" pada masalah khilafiyah (Al-Fiqh 'ala al-Madzahib al-Arba'ah, Bidayatul Mujtahid), baris "Praktik di
// Indonesia" (NU, Muhammadiyah, MUI — hanya yang ada sumbernya), dan rujukan ke halaman KITAB ASLI (PDF cetakan lama, bebas hak cipta).
// v8.36 (permintaan pengguna: lebih ramah, informatif, muamalah, pencarian luas, penanda di kitab):
// • Beranda bergambar + pencarian luas (sinonim sehari-hari, isi jawaban, istilah, bab kitab, video).
// • Halaman masalah: jawaban singkat → 4 mazhab sekilas → penjelasan & rincian → contoh → TEKS KITAB (potongan halaman yang
//   dibahas diperbesar + teks Arab + artinya) → perbandingan → istilah → praktik di Indonesia.
// • Membuka halaman kitab dari rujukan: bagian lain digelapkan, bagian yang dibahas berbingkai kuning & diperbesar (BacaPdf sorot).
// Layar: fiqih (tab Beranda · Belajar · Kitab · Saya), fiqihBab {id}, fiqihMasalah {id}. Simpanan & riwayat di HP (mq:fq-*).
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { RakPdf, Lanjutkan, PenandaDaftar, normal, bukuKunci, urlHal, gabungKotak } from "./buku_pdf.js";
import { BUKU } from "./buku_peta.js";
import { BAB_FQ, MASALAH, MAZHAB, babFq, masalahFq, KITAB_FQ, labelKitab, ISTILAH, SINONIM } from "./fiqih_peta.js";
import { SOROT } from "./fiqih_sorot.js";
import { daftarVideo, KartuV } from "./video.js";
import { daftarArtikel, ArtikelItem } from "./artikel.js";
import { memuat } from "./tajwid_cari.js";
import { MaktabahIsi, Sampul } from "./maktabah.js";
import { KartuKitab, cariKitab, BarisFasal, muatKitab, kitabSiap, pasangPembukaKitab } from "./kitab_baca.js";
import { KITAB, kitabById, PENGARANG } from "./maktabah_data.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js"; // v8.55
import { tanyakan, CONTOH_TANYA } from "./s_tanya.js"; // v8.59

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const simpanan = () => LS.baca("mq:fq-simpan", []);
const tersimpan = id => simpanan().includes(id);
const togSimpan = id => { const l = simpanan(), ada = l.includes(id); LS.tulis("mq:fq-simpan", ada ? l.filter(x => x !== id) : [id, ...l].slice(0, 200)); return !ada; };
const riwayat = () => LS.baca("mq:fq-riwayat", []);
const catatRiwayat = id => LS.tulis("mq:fq-riwayat", [id, ...riwayat().filter(x => x !== id)].slice(0, 30));
const babDibuka = () => LS.baca("mq:fq-bab", {});
const tandaiBab = id => { const o = babDibuka(); if (!o[id]) { o[id] = Date.now(); LS.tulis("mq:fq-bab", o); } };
const warnaMz = k => (MAZHAB.find(m => m[0] === k) || [])[2] || "#0F7A4A";
const IKON_BAB = { thaharah: "sparkle", sholat: "doa", jenazah: "heart", zakat: "gift", puasa: "moon", haji: "globe", muamalah: "briefcase", waris: "users", nikah: "heart", jinayat: "shield", makanan: "star", qadha: "award" };
const KELOMPOK = [["Ibadah", ["thaharah", "sholat", "puasa", "zakat", "jenazah", "haji"]], ["Muamalah & keluarga", ["muamalah", "nikah", "waris"]], ["Lainnya", ["makanan", "jinayat", "qadha"]]];

// ---------- buka halaman kitab (dengan penanda bagian yang dibahas) ----------
export function bukaKitab(r) {
  const b = bukuKunci(r[0]);
  if (!b) return toast("Kitab ini sedang disiapkan. Coba lagi nanti.", "err");
  const s = r[4] && SOROT[r[4]];
  nav.go("bacaPdf", { id: b.id, hal: s ? s.h : r[1], sorot: s ? { h: s.h, r: s.r, ket: r[3] || "" } : null });
}
pasangPembukaKitab(r => bukaKitab(r));
const pc = v => (v * 100).toFixed(3) + "%";
// pratinjau halaman asli; bagian yang dibahas dipusatkan & diberi bingkai (kotak pratinjau berasio tetap 132:150)
const RASIO_INTIP = 150 / 132;
function Intip({ r }) {
  const b = bukuKunci(r[0]), s = r[4] && SOROT[r[4]], hal = s ? s.h : r[1], src = b && b.gambar && urlHal(b, hal), m = KITAB_FQ[r[0]] || {}, g = s && src ? gabungKotak(s.r) : null;
  let gbr = null, spot = null;
  if (g) { const k = ((b.gambar.h || 1500) / (b.gambar.w || 1000)) / RASIO_INTIP, atas = Math.min(0, Math.max(1 - k, 0.5 - ((g[1] + g[3]) / 2) * k));
    gbr = `object-fit:fill;height:auto;top:${pc(atas)}`; spot = `left:${pc(g[0])};width:${pc(g[2] - g[0])};top:${pc(atas + g[1] * k)};height:${pc((g[3] - g[1]) * k)}`; }
  return html`<button type="button" class="fq-intip" onClick=${() => bukaKitab(r)} aria-label=${`Buka ${m.pendek || r[0]} halaman ${hal}`}>
    <span class=${"fq-intip-hal" + (g ? " ada-spot" : "")} style=${`--w:${m.warna || "#8A6A2E"}`}>${src ? html`<img src=${src} alt="" loading="lazy" decoding="async" style=${gbr || ""} />` : html`<${Icon} n="book" s=${22} />`}
      ${spot ? html`<b class="fq-intip-spot" style=${spot}></b>` : null}<i>${hal}</i></span>
    <span class="fq-intip-t"><b>${m.pendek || labelKitab(r[0])}</b><small>${r[3] || `Hal. ${r[1]}${r[2] && r[2] > r[1] ? "–" + r[2] : ""}`}</small></span></button>`;
}
const RakIntip = ({ l }) => l && l.length ? html`<div class="fq-intip-rak">${l.map(r => html`<${Intip} r=${r} />`)}</div>` : null;

// potongan halaman kitab: hanya baris yang dibahas, diperbesar (bisa digeser ke samping bila lebih lebar dari layar)
function Potongan({ tag }) {
  const s = SOROT[tag], b = s && bukuKunci(s.k), src = b && b.gambar && urlHal(b, s.h);
  if (!src) return null;
  const [x0, y0, x1, y1] = gabungKotak(s.r, 0.012), rw = x1 - x0, rh = y1 - y0, W = b.gambar.w || 1000, H = b.gambar.h || 1500;
  const lebar = rw > 0.45 ? 165 : 110; // baris kitab panjang → diperbesar & digeser, agar huruf cukup besar dibaca
  return html`<div class=${"fq-potong-w" + (lebar > 100 ? " geser" : "")} dir="rtl">
    <button type="button" class="fq-potong" dir="ltr" style=${`width:${lebar}%;aspect-ratio:${(rw * W).toFixed(1)}/${(rh * H).toFixed(1)}`} onClick=${() => bukaKitab([s.k, s.h, null, "", tag])} aria-label="Buka halaman kitab dengan bagian yang dibahas">
      <img src=${src} alt="Potongan halaman kitab" loading="lazy" decoding="async" style=${`width:${pc(1 / rw)};left:${pc(-x0 / rw)};top:${pc(-y0 / rh)}`} /></button></div>
    ${lebar > 100 ? html`<p class="fq-potong-ket">Geser ke samping untuk membaca · ketuk untuk membuka halaman</p>` : null}`;
}

// ---------- pencarian luas ----------
const BUANG = new Set(["apa", "apakah", "bagaimana", "gimana", "hukum", "hukumnya", "yang", "dan", "di", "ke", "dari", "itu", "ini", "kah", "saat", "ketika", "dengan", "untuk", "bila", "kalau", "jika", "atau", "dalam", "pada", "ada", "tidak", "ga", "gak", "nggak", "tak", "boleh", "bolehkah", "harus", "wajib", "cara", "berapa", "kapan", "sah", "sahkah", "islam", "menurut"]);
const _sin = (() => { const m = new Map(); for (const g of SINONIM) { const gs = g.map(normal); for (const w of gs) m.set(w, [...new Set([...(m.get(w) || []), ...gs])]); } return m; })();
const varian = w => { const o = new Set([w]); for (const [k, g] of _sin) if (k === w || (w.length >= 4 && k.startsWith(w))) g.forEach(x => o.add(x)); return [...o]; };
let _idx = null;
const indeks = () => _idx || (_idx = MASALAH.map(m => {
  const b = babFq(m.bab) || {}, mz = m.mazhab ? Object.values(m.mazhab).join(" ") : "";
  return { m, f: [[normal(m.t), 6], [normal([m.sub, b.judul, ...(m.alias || [])].join(" ")), 4], [normal([m.ringkas, ...(m.istilah || []).map(k => (ISTILAH[k] || [])[0])].join(" ")), 3],
    [normal([...(m.syafii || []), ...(m.rinci || []).flat(), ...(m.contoh || []), m.dalil, mz].join(" ")), 1]],
    teks: [m.ringkas, ...(m.syafii || []), ...(m.rinci || []).map(x => x.join(": ")), ...(m.contoh || [])].filter(Boolean) };
}));
function cariSemua(q) {
  const n = normal(q); if (!n || n.length < 2) return null;
  const kata = n.split(" ").filter(w => w && !BUANG.has(w)); const pakai = kata.length ? kata : n.split(" ");
  const vs = pakai.map(varian);
  const masalah = indeks().map(o => { let skor = 0, cocok = 0;
    vs.forEach(v => { let best = 0; for (const [t, w] of o.f) if (w > best && v.some(x => memuat(t, x))) best = w; if (best) { cocok++; skor += best; } });
    return { ...o, skor, cocok }; }).filter(o => o.cocok >= Math.max(1, Math.ceil(vs.length * 0.6))).sort((a, b) => b.cocok - a.cocok || b.skor - a.skor);
  const semua = vs.flat();
  const istilah = Object.entries(ISTILAH).filter(([, [j, a]]) => semua.some(x => normal(j).includes(x) || (x.length >= 4 && normal(a).includes(x)))).slice(0, 6);
  const kitab = [];
  for (const k of ["fq-fathulqarib", "fq-kasyifah", "fq-jaziri-1", "fq-bidayah"]) for (const [t, h] of (BUKU[k] || {}).bab || []) if (semua.some(x => normal(t).includes(x))) kitab.push([k, h, null, t]);
  const video = daftarVideo().filter(v => { const t = normal(v.j); return vs.every(g => g.some(x => memuat(t, x))); }).slice(0, 4);
  const fasal = cariKitab("safinah", vs).slice(0, 8);
  const kitabMk = KITAB.filter(m => { const t = normal([m.k, m.judul, m.jl, (PENGARANG[m.pg] || {}).nama, m.jenis].join(" ")); return vs.every(g => g.some(x => memuat(t, x))); }).slice(0, 6);
  return { masalah, istilah, kitab: kitab.slice(0, 8), video, vs, fasal, kitabMk };
}
function cuplik(o, vs) {
  const semua = vs.flat().filter(x => x.length >= 3).sort((a, b) => b.length - a.length);
  for (const t of o.teks) { const lt = t.toLowerCase(); for (const x of semua) { const i = lt.indexOf(x); if (i >= 0) { const a = Math.max(0, i - 50), z = Math.min(t.length, i + x.length + 70);
    return html`${a ? "…" : ""}${t.slice(a, i)}<mark>${t.slice(i, i + x.length)}</mark>${t.slice(i + x.length, z)}${z < t.length ? "…" : ""}`; } } }
  return o.m.ringkas || "";
}

// ---------- potongan tampilan ----------
const TitikMz = () => html`<span class="fq-beda" aria-hidden="true">${MAZHAB.map(z => html`<i style=${`background:${z[2]}`}></i>`)}</span>`;
function BarisMasalah({ m, tanpaBab, cuplikan }) {
  const b = babFq(m.bab);
  return html`<button type="button" class="fq-baris" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}>
    <span class="fq-baris-ic" style=${`--w:${b && b.id === "muamalah" ? "#B5762A" : "#0F7A4A"}`}><${Icon} n=${IKON_BAB[m.bab] || "book"} s=${16} /></span>
    <span class="fq-baris-t"><b>${m.t}</b><small>${cuplikan || (tanpaBab ? m.sub || "" : (b ? b.judul : "") + (m.sub ? " · " + m.sub : ""))}</small></span>
    ${m.beda ? html`<${TitikMz} />` : null}<${Icon} n="right" s=${17} c="#9AB0A5" /></button>`;
}
function VonisGrid({ m }) {
  const v = m.vonis || {}, ada = MAZHAB.filter(([k]) => v[k]);
  if (!ada.length) return null;
  return html`<div class="fq-vonis">${ada.map(([k, nama, w]) => html`<div class=${"fq-vonis-i" + (k === "syafii" ? " utama" : "")} style=${`--w:${w}`}><small>${nama}</small><b>${v[k]}</b></div>`)}</div>`;
}

// ---------- aplikasi Fiqih ----------
// v8.59 navigasi: Beranda · Fiqih (12 bab: masalah + fasal kitab) · Tanya (layar sendiri) · Kitab · Tersimpan
const TABS = [["cari", "Beranda", "home"], ["belajar", "Fiqih", "bookopen"], ["tanya", "Tanya", "chat"], ["kitab", "Kitab", "book"], ["saya", "Tersimpan", "bookmark2"]];
export function FiqihApp({ tab: tabAwal } = {}) {
  useApp(); useTemaKitab();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const [tab, setTab0] = useState(() => { const v = tabAwal || LS.baca("mq:fq-tab", "cari"); return v !== "tanya" && TABS.some(t => t[0] === v) ? v : "cari"; });
  const setTab = t => { if (t === "tanya") return tanyakan(); setTab0(t); LS.tulis("mq:fq-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  const j = TABS.find(t => t[0] === tab);
  useEffect(() => { muatKitab(); }, []);
  if (tamu) return html`<div class="tja fq"><${Kepala} judul="Fiqih & Kitab" kanan=${html`<${TombolTema} />`} />
    <div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Menu Fiqih khusus akun pondok karena memuat kitab asli. Masuk dengan akun ustadz atau wali.</span></div></div></div>`;
  return html`<div class="tja fq">
    <${Kepala} judul=${tab === "cari" ? "Fiqih & Kitab" : j[1]} sub=${tab === "cari" ? "Mazhab Syafi'i" : tab === "kitab" ? "Maktabah pondok" : tab === "belajar" ? "12 bab, dari bersuci sampai peradilan" : null} kanan=${html`<${TombolTema} />`} />
    <div class="tja-isi wrap" key=${tab}>
      ${tab === "cari" ? html`<${TabBeranda} keTab=${setTab} />` : tab === "belajar" ? html`<${TabBelajar} />` : tab === "kitab" ? html`<${MaktabahIsi} tanam /><${TabKitab} />` : html`<${TabSaya} keTab=${setTab} />`}
    </div>
    <nav class="tja-nav n5 fq-nav" role="tablist">${TABS.map(([id, t, ic]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${(tab === id ? "on" : "") + (id === "tanya" ? " tanya" : "")} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${22} w=${2.1} /><span>${t}</span></button>`)}</nav>
  </div>`;
}

const POPULER = ["sentuh-lawan-jenis", "qunut-subuh", "bunga-bank", "jarak-qashar", "hamil-menyusui", "dropship", "zakat-fitrah-uang", "wali-nikah"];
const PENDEK = { "sentuh-lawan-jenis": "Salaman batal wudhu?", "qunut-subuh": "Qunut Subuh", "bunga-bank": "Bunga bank", "jarak-qashar": "Jarak qashar", "hamil-menyusui": "Puasa ibu hamil", dropship: "Dropship", "zakat-fitrah-uang": "Zakat fitrah uang", "wali-nikah": "Nikah tanpa wali" };
// v8.55 Beranda dirombak total (permintaan pengguna): satu kotak cari untuk masalah & kitab, lanjutkan membaca,
// 4 pintu masuk yang jelas, rak kitab siap baca, pertanyaan populer satu baris, topik fiqih, masalah hari ini.
const rwMk = () => LS.baca("mq:mk-akhir", []).filter(x => kitabById(x.k));
const siapBaca = () => KITAB.filter(m => m.src === "paket" || m.src === "arbain");
function TabBeranda({ keTab }) {
  const [q, setQ] = useState(""), [istilah, setIstilah] = useState(null);
  const hasil = useMemo(() => cariSemua(q), [q]);
  const hariIni = MASALAH[Math.floor(Date.now() / 864e5) % MASALAH.length];
  const akhir = rwMk()[0], mAkhir = akhir && kitabById(akhir.k), rak = siapBaca();
  const tanya = () => { const s = q.trim(); if (s) tanyakan(s); };
  return html`<div class="fb">
    <section class="fb-cari">
      <h2>Tanyakan apa saja, dijawab dari kitab</h2>
      <form class="fb-kotak" onSubmit=${e => { e.preventDefault(); tanya(); }}><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Tulis pertanyaan Anda" enterkeyhint="send" maxlength="1200" aria-label="Tulis pertanyaan atau cari kitab" />
        ${q ? html`<button type="button" aria-label="Hapus tulisan" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}
        <button type="submit" class="fb-kirim" aria-label="Tanyakan" disabled=${!q.trim()}><${Icon} n="send" s=${19} /></button></form>
      ${q ? null : html`<div class="fb-tanya-l">${CONTOH_TANYA.slice(0, 3).map(t => html`<button type="button" onClick=${() => tanyakan(t)}><span>${t}</span><${Icon} n="right" s=${15} /></button>`)}</div>`}
    </section>
    ${hasil ? html`<button type="button" class="fb-ajak" onClick=${tanya}><${Icon} n="chat" s=${19} /><span><b>Tanyakan ke Tanya Kitab</b><small>${q.trim()}</small></span><${Icon} n="right" s=${17} /></button><${HasilCari} h=${hasil} q=${q} bukaIstilah=${setIstilah} />` : html`
      ${mAkhir ? html`<button type="button" class="fb-lanjut" onClick=${() => nav.go("maktabahBaca", { k: akhir.k, n: akhir.n })}>
        <${Sampul} m=${mAkhir} /><span class="fb-lanjut-t"><small>Lanjutkan membaca</small><b>${mAkhir.judul}</b><em>${akhir.j || ""}</em></span>
        <span class="fb-lanjut-go">Buka<${Icon} n="right" s=${15} /></span></button>` : html`<${KartuKitab} k="safinah" />`}
      <div class="fb-jd"><b>Topik fiqih</b><button type="button" onClick=${() => keTab("belajar")}>Semua bab</button></div>
      <div class="fb-topik">${BAB_FQ.map(b => html`<button type="button" class=${"t-" + b.id} onClick=${() => nav.go("fiqihBab", { id: b.id })}>
        <span class="fb-topik-ic"><${Icon} n=${IKON_BAB[b.id] || "book"} s=${20} /></span><b>${b.judul}</b></button>`)}</div>
      <div class="fb-jd"><b>Kitab siap dibaca</b><button type="button" onClick=${() => keTab("kitab")}>Semua kitab</button></div>
      <div class="fb-rak">${rak.map(m => html`<button type="button" onClick=${() => nav.go("maktabahKitab", { k: m.k })}><${Sampul} m=${m} /><b>${m.judul}</b><small>${(PENGARANG[m.pg] || {}).nama || ""}</small></button>`)}</div>
      <div class="fb-jd"><b>Sudah dibahas lengkap</b></div>
      <div class="fb-pop">${POPULER.map(masalahFq).filter(Boolean).map(m => html`<button type="button" onClick=${() => nav.go("fiqihMasalah", { id: m.id })}>${PENDEK[m.id] || m.sub}</button>`)}</div>
      ${hariIni ? html`<button type="button" class="fb-hari" onClick=${() => nav.go("fiqihMasalah", { id: hariIni.id })}>
        <small><${Icon} n="sparkle" s=${13} /> Masalah hari ini · ${(babFq(hariIni.bab) || {}).judul || ""}</small>
        <b>${hariIni.t}</b>${hariIni.ringkas ? html`<p>${hariIni.ringkas}</p>` : null}
        <span class="fb-hari-go">Baca jawabannya <${Icon} n="right" s=${14} /></span></button>` : null}`}
    <p class="bt-catat">Ringkasan disusun tim pondok dari halaman kitab yang dirujuk, bukan fatwa. Untuk amalan pribadi yang ragu, tanyakan ustadz.</p>
    <${LembarIstilah} k=${istilah} tutup=${() => setIstilah(null)} />
  </div>`;
}
const CaraBaca = () => html`<div class="fq-cara"><b>Cara membaca jawaban</b>
  <p><span class="fq-cara-ic hijau"><${Icon} n="check" s=${13} w=${3} /></span>Jawaban singkat & penjelasan mengikuti mazhab Syafi'i — mazhab yang diajarkan di pondok.</p>
  <p><span class="fq-cara-ic"><${TitikMz} /></span>Empat warna = Hanafi, Maliki, Syafi'i, Hanbali. Bila tampil, berarti ulama berbeda pendapat.</p>
  <p><span class="fq-cara-ic kuning"></span>Bingkai kuning = bagian kitab yang dibahas. Ketuk untuk membuka halaman aslinya.</p></div>`;
function HasilCari({ h, q, bukaIstilah }) {
  const kosong = !h.masalah.length && !h.istilah.length && !h.kitab.length && !h.video.length && !h.fasal.length && !h.kitabMk.length;
  if (kosong) return html`<div class="fq-kosong"><${Icon} n="search" s=${26} /><p>Tidak ada judul yang cocok dengan "${q.trim()}".</p>
    <p class="small">Ketuk <b>Tanyakan ke Tanya Kitab</b> di atas agar dicarikan jawabannya di semua kitab.</p></div>`;
  // urutan: bagian yang paling cocok dulu (masalah tanya-jawab didahulukan bila sama kuat); fasal kitab hanya yang paling cocok
  const cf = h.fasal.length ? h.fasal[0].c : 0, cm = h.masalah.length ? h.masalah[0].cocok : 0, fasal = h.fasal.filter(o => o.c === cf).slice(0, 6);
  const blokFasal = fasal.length ? html`<p class="bt-label">Pembahasan di Safinatun Najah</p><div class="bt-kartu">${fasal.map(o => html`<${BarisFasal} k="safinah" o=${o} vs=${h.vs} />`)}</div>` : null;
  return html`<div class="fq-hasil">
    ${h.kitabMk.length ? html`<p class="bt-label">Kitab di Maktabah</p><div class="bt-kartu">${h.kitabMk.map(m => html`<button type="button" class="fb-hk" onClick=${() => nav.go("maktabahKitab", { k: m.k })}>
      <${Sampul} m=${m} /><span class="fq-baris-t"><b>${m.judul}</b><small>${(PENGARANG[m.pg] || {}).nama || ""}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>` : null}
    ${cf > cm ? blokFasal : null}
    ${h.masalah.length ? html`<p class="bt-label">${h.masalah.length} masalah cocok</p><div class="bt-kartu">${h.masalah.slice(0, 30).map(o => html`<${BarisMasalah} m=${o.m} cuplikan=${cuplik(o, h.vs)} />`)}</div>` : null}
    ${cf > cm ? null : blokFasal}
    ${h.istilah.length ? html`<p class="bt-label">Istilah</p><div class="fq-ist-l">${h.istilah.map(([k, [j]]) => html`<button type="button" onClick=${() => bukaIstilah(k)}><${Icon} n="book" s=${14} />${j}</button>`)}</div>` : null}
    ${h.kitab.length ? html`<p class="bt-label">Bab di kitab asli</p><div class="bt-kartu">${h.kitab.map(r => html`<button type="button" class="fq-baris" onClick=${() => bukaKitab(r)}>
      <span class="fq-baris-ic" style=${`--w:${(KITAB_FQ[r[0]] || {}).warna || "#8A5A2E"}`}><${Icon} n="book" s=${16} /></span>
      <span class="fq-baris-t"><b>${r[3]}</b><small>${labelKitab(r[0])} · halaman ${r[1]}</small></span><${Icon} n="external" s=${15} c="#9AB0A5" /></button>`)}</div>` : null}
    ${h.video.length ? html`<p class="bt-label">Video kajian</p><div class="vd-rak fq-video">${h.video.map(v => html`<${KartuV} v=${v} />`)}</div>` : null}
  </div>`;
}
function LembarIstilah({ k, tutup }) {
  const it = k && ISTILAH[k];
  const terkait = it ? MASALAH.filter(m => (m.istilah || []).includes(k)).slice(0, 5) : [];
  return html`<${Sheet} open=${!!it} title=${it ? it[0] : ""} onClose=${tutup}>${it ? html`<div class="fq-ist-sheet"><p>${it[1]}</p>
    ${terkait.length ? html`<p class="bt-label">Dipakai di</p><div class="bt-kartu">${terkait.map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : null}</div>` : null}</${Sheet}>`;
}

function TabBelajar() {
  const dibuka = babDibuka();
  return html`<div>
    <p class="fq-pengantar small">Tiap bab berisi fasal kitab yang bisa langsung dibaca dan masalah sehari-hari, menurut mazhab Syafi'i.</p>
    <div class="fq-bab-l">${BAB_FQ.map((b, i) => { const n = MASALAH.filter(m => m.bab === b.id).length;
      return html`<button type="button" class=${"fq-bab" + (dibuka[b.id] ? " dibuka" : "")} onClick=${() => nav.go("fiqihBab", { id: b.id })}>
        <span class="fq-bab-no">${i + 1}</span>
        <span class="fq-bab-t"><b>${b.judul}</b><small>${b.ket}</small><em>${[nFasal(b.id) + " fasal kitab", n ? n + " masalah" : ""].filter(Boolean).join(", ")}</em></span>
        <span class="fq-bab-ar" dir="rtl">${b.ar}</span></button>`; })}</div>
    <${CaraBaca} />
  </div>`;
}
function TabKitab() {
  return html`<div>
    <${Lanjutkan} menu="fiqih" />
    <p class="bt-label">Cetakan asli kitab fiqih</p><p class="fq-pengantar small">Foto halaman kitab cetakan lama, tanpa catatan modern. Geser kiri-kanan untuk berpindah halaman.</p>
    <${RakPdf} menu="fiqih" />
    <p class="bt-label">Peran tiap kitab</p>
    <div class="bt-kartu fq-peran">${Object.entries(KITAB_FQ).filter(([k, m]) => m.peran).map(([k, m]) => html`<div class="fq-peran-r">
      <i style=${`background:${m.warna}`}></i><span class="bt-tx"><b>${m.pendek}</b><small>${m.peran}</small></span></div>`)}</div>
    <${PenandaDaftar} menu="fiqih" />
  </div>`;
}
function TabSaya({ keTab }) {
  const s = simpanan().map(masalahFq).filter(Boolean), r = riwayat().map(masalahFq).filter(Boolean), nb = Object.keys(babDibuka()).length;
  return html`<div>
    <div class="fq-saya-ring"><div><b>${nb}</b><small>dari ${BAB_FQ.length} bab dibuka</small></div><div><b>${r.length}</b><small>dari ${MASALAH.length} masalah dibaca</small></div><div><b>${s.length}</b><small>disimpan</small></div></div>
    <p class="bt-label">Masalah tersimpan</p>
    ${s.length ? html`<div class="bt-kartu">${s.map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : html`<div class="fq-kosong"><p class="small">Ketuk ikon simpan di halaman masalah agar mudah dibuka lagi.</p><button type="button" class="fq-btn2" onClick=${() => keTab("cari")}>Cari masalah</button></div>`}
    ${r.length ? html`<p class="bt-label">Terakhir dibaca</p><div class="bt-kartu">${r.slice(0, 10).map(m => html`<${BarisMasalah} m=${m} />`)}</div>` : null}
    <${PenandaDaftar} menu="fiqih" />
  </div>`;
}

// ---------- satu bab ----------
// v8.59 fasal kitab per bab fiqih: [kitab, nama, fasal awal, fasal akhir] (nomor fasal di paket kitab)
const BAB_FASAL = {
  thaharah: [["safinah", "Safinatun Najah", 5, 21], ["abisyuja", "Matan Abi Syuja'", 1, 14], ["fathulqarib", "Fathul Qarib", 1, 28], ["bulugh", "Bulughul Maram", 0, 9]],
  sholat: [["safinah", "Safinatun Najah", 22, 50], ["abisyuja", "Matan Abi Syuja'", 15, 31]], jenazah: [["safinah", "Safinatun Najah", 51, 57], ["abisyuja", "Matan Abi Syuja'", 32, 32]],
  zakat: [["safinah", "Safinatun Najah", 58, 58], ["abisyuja", "Matan Abi Syuja'", 33, 42]], puasa: [["safinah", "Safinatun Najah", 59, 66], ["abisyuja", "Matan Abi Syuja'", 43, 44]],
  haji: [["abisyuja", "Matan Abi Syuja'", 45, 47]], muamalah: [["abisyuja", "Matan Abi Syuja'", 48, 74]], waris: [["abisyuja", "Matan Abi Syuja'", 75, 77]], nikah: [["abisyuja", "Matan Abi Syuja'", 78, 96]],
  jinayat: [["abisyuja", "Matan Abi Syuja'", 97, 112]], makanan: [["abisyuja", "Matan Abi Syuja'", 113, 117]], qadha: [["abisyuja", "Matan Abi Syuja'", 118, 129]] };
const nFasal = id => (BAB_FASAL[id] || []).reduce((a, [, , x, y]) => a + y - x + 1, 0);
function FasalBab({ id }) {
  const [, segar] = useState(0), l = BAB_FASAL[id] || [], [buka, setBuka] = useState(l.length ? l[0][0] : "");
  useEffect(() => { muatKitab().then(() => segar(x => x + 1)); setBuka(l.length ? l[0][0] : ""); }, [id]);
  if (!l.length) return null;
  return html`<p class="bt-label">Fasal di kitab <small>Arab berharakat dan terjemah</small></p><div class="fq-fasal">${l.map(([k, nama, a, z]) => { const d = kitabSiap(k), on = buka === k, f = d ? d.fasal.filter(x => x.n >= a && x.n <= z) : [];
    return html`<section key=${k}><button type="button" class="fq-fasal-j" aria-expanded=${on} onClick=${() => setBuka(on ? "" : k)}><${Sampul} m=${kitabById(k)} /><span class="fq-baris-t"><b>${nama}</b><small>${z - a + 1} fasal</small></span><${Icon} n="chev" s=${17} /></button>
      ${on ? html`<div class="fq-fasal-l">${f.length ? f.map(x => html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k, n: x.n, tr: 1 })}><span>${x.j}</span><${Icon} n="right" s=${15} /></button>`) : html`<p class="small">Memuat fasal…</p>`}</div>` : null}</section>`; })}</div>`;
}
const TanyaBab = ({ judul, q }) => html`<button type="button" class="fb-ajak" onClick=${() => tanyakan(q)}><${Icon} n="chat" s=${19} /><span><b>${judul}</b></span><${Icon} n="right" s=${17} /></button>`;
export function FiqihBab({ id }) {
  useApp(); useTemaKitab();
  const b = babFq(id);
  useEffect(() => { if (b) tandaiBab(b.id); }, [id]);
  if (!b) return html`<div class="tja fq"><${Kepala} judul="Fiqih & Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="fq-kosong"><p>Bab tidak ditemukan.</p></div></div></div>`;
  const ms = MASALAH.filter(m => m.bab === b.id), i = BAB_FQ.indexOf(b), sblm = BAB_FQ[i - 1], ssdh = BAB_FQ[i + 1];
  const subs = [...new Set(ms.map(m => m.sub || ""))];
  return html`<div class="tja fq">
    <${Kepala} judul=${b.judul} sub=${`Bab ${i + 1} dari ${BAB_FQ.length}`} kanan=${html`<${TombolTema} />`} />
    <div class="wrap">
      <div class=${"fq-bab-hero t-" + b.id}><span dir="rtl">${b.ar}</span><p>${b.ket}</p>${ms.length ? html`<small>${ms.length} masalah dibahas</small>` : null}</div>
      <${TanyaBab} judul=${`Tanya tentang ${b.judul.toLowerCase()}`} />
      ${ms.length ? subs.map(sb => html`<p class="bt-label">${sb || "Masalah"}</p><div class="bt-kartu">${ms.filter(m => (m.sub || "") === sb).map(m => html`<${BarisMasalah} m=${m} tanpaBab cuplikan=${m.ringkas} />`)}</div>`)
        : null}
      <${FasalBab} id=${b.id} />
      ${b.syafii && b.syafii.length ? html`<p class="bt-label">Halaman cetakan asli</p><${RakIntip} l=${b.syafii} />` : null}
      ${b.banding && b.banding.length ? html`<p class="bt-label">Perbandingan mazhab</p><${RakIntip} l=${b.banding} />` : null}
      ${b.pokok && b.pokok.length ? html`<p class="bt-label">Pokok bahasan di kitab</p><div class="bt-kartu fq-pokok">${b.pokok.map(([t, refs]) => html`<div class="fq-pokok-r"><b>${t}</b>
        <span>${refs.map(r => html`<button type="button" onClick=${() => bukaKitab(r)} style=${`--w:${(KITAB_FQ[r[0]] || {}).warna || "#2E8B6E"}`}>${(KITAB_FQ[r[0]] || {}).singkat || r[0]} · hal. ${r[1]}</button>`)}</span></div>`)}</div>` : null}
      <div class="fq-nav2">${sblm ? html`<button type="button" onClick=${() => nav.replace("fiqihBab", { id: sblm.id })}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${sblm.judul}</span></button>` : html`<span></span>`}
        ${ssdh ? html`<button type="button" class="kanan" onClick=${() => nav.replace("fiqihBab", { id: ssdh.id })}><span><small>Berikutnya</small>${ssdh.judul}</span><${Icon} n="right" s=${16} /></button>` : null}</div>
    </div></div>`;
}

// ---------- satu masalah ----------
const cocok = (re, l) => { if (!re) return []; let r; try { r = new RegExp(re, "i"); } catch (e) { return []; } return l.filter(x => r.test(x.j)); };
function bukaLuar(u) { try { window.open(u, "_blank", "noopener"); } catch (e) { location.href = u; } }
function teksBagikan(m) {
  const v = m.vonis || {}, mz = MAZHAB.filter(([k]) => v[k]).map(([k, n]) => `• ${n}: ${v[k]}`).join("\n");
  return `${m.t}\n\n${m.ringkas || (m.syafii || [])[0] || ""}${mz ? "\n\nPendapat 4 mazhab:\n" + mz : ""}\n\nRujukan: ${(m.rujukSyafii || []).map(r => (KITAB_FQ[r[0]] || {}).pendek + " " + (r[3] || "hal. " + r[1])).join("; ")}\n— Menu Fiqih MuawanahQu`;
}
async function bagikan(m) {
  const t = teksBagikan(m);
  try { if (navigator.share) { await navigator.share({ title: m.t, text: t }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(t); toast("Ringkasan disalin. Tempel di WhatsApp."); } catch (e) { toast("Tidak bisa membagikan dari HP ini.", "err"); }
}
export function FiqihMasalah({ id }) {
  useApp(); useTemaKitab();
  const m = masalahFq(id), [, segar] = useState(0), [istilah, setIstilah] = useState(null);
  useEffect(() => { if (m) catatRiwayat(m.id); }, [id]);
  if (!m) return html`<div class="tja fq"><${Kepala} judul="Fiqih & Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="fq-kosong"><p>Masalah tidak ditemukan.</p></div></div></div>`;
  const b = babFq(m.bab), simpan = tersimpan(m.id);
  const video = cocok(m.cari, daftarVideo()).slice(0, 6), artikel = cocok(m.cari, daftarArtikel()).slice(0, 4);
  const sebab = MASALAH.filter(x => x.bab === m.bab), ke = sebab.indexOf(m), sblm = sebab[ke - 1], ssdh = sebab[ke + 1];
  const lain = sebab.filter(x => x.id !== m.id).slice(0, 4), adaMz = m.mazhab && MAZHAB.some(([k]) => m.mazhab[k]);
  const loncat = [["fq-penjelasan", "Penjelasan"], m.kutip && ["fq-teks", "Teks kitab"], adaMz && ["fq-4mz", "4 mazhab"], (m.istilah || []).length && ["fq-istilah", "Istilah"], m.indo && m.indo.length && ["fq-indo", "Di Indonesia"]].filter(Boolean);
  const kanan = html`<span class="fq-kp"><${TombolTema} /><button type="button" class="tja-ib kecil" aria-label="Bagikan ringkasan" onClick=${() => bagikan(m)}><${Icon} n="share" s=${18} /></button>
    <button type="button" class=${"tja-ib kecil" + (simpan ? " on" : "")} aria-label=${simpan ? "Hapus dari simpanan" : "Simpan masalah"} onClick=${() => { const a = togSimpan(m.id); toast(a ? "Disimpan di HP" : "Dihapus dari simpanan"); segar(x => x + 1); }}><${Icon} n="bookmark2" s=${19} w=${simpan ? 2.6 : 2} /></button></span>`;
  const geser = idx => { const el = document.getElementById(idx); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return html`<div class="tja fq">
    <${Kepala} judul="Masalah fiqih" sub=${b ? b.judul + (m.sub ? " · " + m.sub : "") : ""} kanan=${kanan} />
    <div class="wrap fq-ms">
      <h1 class="fq-tanya">${m.t}</h1>
      ${m.beda ? html`<p class="fq-ket-beda"><${TitikMz} />Ulama 4 mazhab berbeda pendapat</p>` : null}

      <section class="fq-singkat"><header><span><${Icon} n="check" s=${14} w=${3} /></span>Jawaban singkat</header>
        <p>${m.ringkas || (m.syafii || [])[0]}</p><${VonisGrid} m=${m} /></section>
      ${loncat.length > 1 ? html`<div class="fq-loncat" role="navigation" aria-label="Lompat ke bagian">${loncat.map(([idx, t]) => html`<button type="button" onClick=${() => geser(idx)}>${t}</button>`)}</div>` : null}

      <section class="fq-jawab" id="fq-penjelasan" style=${`--w:${warnaMz("syafii")}`}>
        <header><i></i><b>Penjelasan mazhab Syafi'i</b><small>diajarkan di pondok</small></header>
        ${(m.syafii || []).map(p => html`<p>${p}</p>`)}
        ${(m.rinci || []).length ? html`<dl class="fq-rinci">${m.rinci.map(([j, t]) => html`<div><dt>${j}</dt><dd>${t}</dd></div>`)}</dl>` : null}
        ${m.dalil ? html`<p class="fq-dalil"><b>Dalil</b> ${m.dalil}</p>` : null}
      </section>

      ${(m.contoh || []).length ? html`<section class="fq-contoh"><header><${Icon} n="sparkle" s=${15} /> Contoh sehari-hari</header>
        <ul>${m.contoh.map(c => html`<li>${c}</li>`)}</ul></section>` : null}

      <${TanyaBab} judul="Tanya lebih lanjut soal ini" q=${"Jelaskan lebih rinci: " + m.t} />
      ${m.kutip ? html`<section class="fq-teks" id="fq-teks"><header><${Icon} n="book" s=${15} /> Teks di kitab</header>
        ${m.kutip.ref && m.kutip.ref[4] ? html`<${Potongan} tag=${m.kutip.ref[4]} />` : null}
        <p class="fq-ar" dir="rtl">${m.kutip.ar}</p>
        <p class="fq-arti"><b>Artinya:</b> ${m.kutip.arti}</p>
        ${m.kutip.ref ? html`<button type="button" class="fq-teks-buka" onClick=${() => bukaKitab(m.kutip.ref)}><span><b>${labelKitab(m.kutip.ref[0])}</b><small>${m.kutip.ref[3] || "hal. " + m.kutip.ref[1]}</small></span>Buka halaman <${Icon} n="right" s=${15} /></button>` : null}
      </section>` : null}
      ${(m.rujukSyafii || []).length ? html`<p class="bt-label">Rujukan mazhab Syafi'i <small>ketuk untuk membaca</small></p><${RakIntip} l=${m.rujukSyafii} />` : null}

      ${adaMz ? html`<section class="fq-banding" id="fq-4mz">
        <header><b>Perbandingan 4 mazhab</b><small>${m.beda ? "beda pendapat" : ""}</small></header>
        ${MAZHAB.map(([k, nama, w]) => m.mazhab[k] ? html`<div class=${"fq-mz" + (k === "syafii" ? " utama" : "")} style=${`--w:${w}`}><span class="fq-mz-n">${nama}</span><p>${m.mazhab[k]}</p></div>` : null)}
        <${RakIntip} l=${m.rujukBanding} />
      </section>` : null}

      ${(m.istilah || []).filter(k => ISTILAH[k]).length ? html`<section class="fq-istilah" id="fq-istilah"><header><${Icon} n="bookopen" s=${15} /> Istilah dalam jawaban ini</header>
        <dl>${m.istilah.filter(k => ISTILAH[k]).map(k => html`<div><dt>${ISTILAH[k][0]}</dt><dd>${ISTILAH[k][1]}</dd></div>`)}</dl></section>` : null}

      ${m.indo && m.indo.length ? html`<section class="fq-indo" id="fq-indo"><header><b>Praktik di Indonesia</b></header>
        ${m.indo.map(([org, teks, url]) => html`<button type="button" class="fq-indo-r" onClick=${() => bukaLuar(url)}><span class="fq-org">${org}</span><span class="bt-tx"><small>${teks}</small><em>Baca sumbernya <${Icon} n="external" s=${12} /></em></span></button>`)}
      </section>` : null}

      ${video.length ? html`<p class="bt-label">Video kajian terkait</p><div class="vd-rak fq-video">${video.map(v => html`<${KartuV} v=${v} />`)}</div>` : null}
      ${artikel.length ? html`<p class="bt-label">Artikel terkait</p><div class="fq-ar-l">${artikel.map(a => html`<${ArtikelItem} a=${a} kecil />`)}</div>` : null}
      ${lain.length ? html`<p class="bt-label">Masalah lain di bab ${b ? b.judul : ""}</p><div class="bt-kartu">${lain.map(x => html`<${BarisMasalah} m=${x} tanpaBab />`)}</div>` : null}
      <div class="fq-nav2">${sblm ? html`<button type="button" onClick=${() => nav.replace("fiqihMasalah", { id: sblm.id })}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small>${sblm.sub || sblm.t}</span></button>` : html`<span></span>`}
        ${ssdh ? html`<button type="button" class="kanan" onClick=${() => nav.replace("fiqihMasalah", { id: ssdh.id })}><span><small>Berikutnya</small>${ssdh.sub || ssdh.t}</span><${Icon} n="right" s=${16} /></button>` : null}</div>
      <p class="bt-catat">Ringkasan ditulis tim pondok dari halaman kitab yang dirujuk, bukan fatwa. Ketuk halaman kitab untuk membaca teks aslinya; bila ragu dalam amalan, tanyakan ustadz.</p>
    </div>
    <${LembarIstilah} k=${istilah} tutup=${() => setIstilah(null)} />
  </div>`;
}
