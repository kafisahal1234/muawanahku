// v9.23 Belajar kitab tiap hari: target baca harian dan kuis singkat tiap bab (layar belajarKitab, belajarKuis).
// Untuk semua kitab berterjemah, semua akun dan tamu. Tanpa batas waktu, tanpa hukuman bila terlewat, tanpa perkiraan tamat.
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { toast } from "./store.js";
import { pelakuSaya } from "./maktabah_coret.js";
import { pasangHurufKitab } from "./huruf_kitab.js";
import { muatPaket } from "./paket.js";
import { warnaKitab } from "./sampul.js";
import { Kepala, Sampul, useIsi, satuan, riwayat, daftarKitab } from "./maktabah.js";
import { bagianKitab, soalBagian } from "./belajar_soal.js";
import { pantauCoret, tarikCoret, bukaCoret, tutupCoret } from "./coret_akun.js";
import { TARGET, LULUS, isiBelajar, mulaiBelajar, gantiTarget, berhentiBelajar, simpanNilai, ringkasBelajar, bacaanBagian, daftarBelajar } from "./belajar_data.js";

const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const bisa = m => !!m && (m.src === "paket" || m.src === "arbain") && m.status !== "segera";
const semuaBisa = () => daftarKitab().filter(bisa);
const namaBagian = b => b.judul + (b.ke ? ` (${b.ke} dari ${b.dari})` : "");
const baca = (k, n, lain) => nav.go("maktabahBaca", { k, n, tr: lain || 1 });

// kemajuan yang datang dari HP lain ikut tampil; di HP baru kemajuan semua kitab diambil sekali
function useSegarBelajar(k) {
  const [, segar] = useState(0);
  useEffect(() => {
    const lepas = pantauCoret((kk, berubah) => { if (berubah && (!k || kk === k)) segar(x => x + 1); });
    tarikCoret(semuaBisa().map(m => m.k)); if (k) bukaCoret(k);
    return () => { lepas(); if (k) tutupCoret(k); };
  }, [k]);
  return () => segar(x => x + 1);
}

// lembar kitab kecil: satu lembar = satu fasal/bab/halaman. Dipakai di pilihan target dan di kartu "Hari ini".
const Lembar = ({ no, sudah }) => html`<i class=${"bjr-lb" + (sudah ? " sudah" : "")} aria-hidden="true">${no == null ? null : html`<b dir="rtl">${angkaArab(no)}</b>`}${sudah ? html`<${Icon} n="check" s=${12} w=${3.4} />` : null}</i>`;

function PilihTarget({ nilai, m, onPilih }) {
  return html`<div class="bjr-target" role="radiogroup" aria-label=${`Jumlah ${satuan(m)} sehari`}>${TARGET.map(t => html`<button type="button" key=${t} role="radio" aria-checked=${nilai === t} onClick=${() => onPilih(t)}>
    <span class="bjr-tumpuk">${Array.from({ length: t }, (_, i) => html`<${Lembar} key=${i} />`)}</span><b>${t}</b><small>${satuan(m)}</small></button>`)}</div>`;
}

// ---------- memulai ----------
function MulaiBelajar({ m, hal, onMulai }) {
  const [t, setT] = useState(1), r = riwayat().find(x => x.k === m.k), i = r ? hal.findIndex(h => h.n === (r.s ?? r.n)) : -1, [dari, setDari] = useState(0);
  return html`<section class="mk-kartu bjr-mulai"><h2>Berapa ${satuan(m)} yang ingin dibaca setiap hari?</h2>
    <${PilihTarget} nilai=${t} m=${m} onPilih=${setT} />
    ${i > 0 ? html`<fieldset class="bjr-dari"><legend>Mulai dari</legend>
      <label><input type="radio" name="bjr-dari" checked=${dari === 0} onChange=${() => setDari(0)} /><span>Awal kitab<small>${hal[0].judul}</small></span></label>
      <label><input type="radio" name="bjr-dari" checked=${dari === i} onChange=${() => setDari(i)} /><span>Terakhir dibaca<small>${hal[i].judul}</small></span></label></fieldset>` : null}
    <button type="button" class="mk-btn penuh" onClick=${() => onMulai(t, hal[dari].n)}>Mulai belajar</button>
    <p>Setiap selesai satu bagian ada kuis 5 soal dari isi kitabnya.</p></section>`;
}

// ---------- hari ini ----------
function HariIni({ m, hal, r }) {
  const nomor = h => hal.indexOf(h) + 1, sisa = Math.max(0, r.t - r.hariIni.length), esok = r.berikut[0], buka = l => baca(m.k, l[0].n, l.map(h => h.n));
  const lembar = [...r.hariIni.slice(0, 10).map(h => [h, true]), ...r.berikut.slice(0, sisa).map(h => [h, false])];
  return html`<section class="mk-kartu bjr-hari"><h2>Hari ini<span>${Math.min(r.hariIni.length, r.t)} dari ${r.t} ${satuan(m)}</span></h2>
    ${lembar.length ? html`<div class="bjr-lbs">${lembar.map(([h, sudah]) => html`<button type="button" key=${h.n} aria-label=${`${h.judul}${sudah ? ", sudah dibaca" : ""}`} title=${h.judul} onClick=${() => baca(m.k, h.n)}><${Lembar} no=${nomor(h)} sudah=${sudah} /></button>`)}</div>` : null}
    ${r.tamat ? html`<p class="bjr-pesan">Alhamdulillah, seluruh kitab sudah dibaca. Kuis tiap bagian tetap bisa diulang.</p>`
      : r.sampai ? html`<p class="bjr-pesan">Target hari ini selesai. Besok dilanjutkan dari <b>${esok.judul}</b>.</p><button type="button" class="mk-btn2" onClick=${() => buka([esok])}>Baca satu lagi</button>`
      : html`<p class="bjr-lanjut"><small>Berikutnya</small><b>${esok.judul}</b></p><button type="button" class="mk-btn penuh" onClick=${() => buka(r.berikut.slice(0, sisa))}><${Icon} n="bookopen" s=${18} />Baca</button>`}</section>`;
}
const TujuhHari = ({ r, m }) => html`<section class="mk-kartu bjr-pekan"><h2>Tujuh hari terakhir</h2>
  <ol>${r.pekan.map(d => html`<li key=${d.d} class=${(d.n >= r.t ? "cukup" : d.n ? "ada" : "") + (d.ini ? " ini" : "")} aria-label=${`${d.hari}: ${d.n} ${satuan(m)}`}><b>${d.n || ""}</b><small>${d.ini ? "Hari ini" : d.hari}</small></li>`)}</ol></section>`;

// ---------- bagian & kuis ----------
function DaftarBagian({ m, hal, o }) {
  const bagian = useMemo(() => bagianKitab(hal), [hal]);
  return html`<section class="mk-kartu bjr-bag"><h2>Bagian dan kuis</h2><div>${bagian.map(b => { const s = bacaanBagian(b, o), penuh = s === b.hal.length, v = o["k" + b.id], lanjut = b.hal.find(h => !o["b" + h.n]) || b.hal[0];
    return html`<div key=${b.id} class="bjr-br"><button type="button" class="bjr-br-t" onClick=${() => baca(m.k, lanjut.n)}><b>${namaBagian(b)}</b>
        <small>${penuh ? "Sudah dibaca" : s ? `${s} dari ${b.hal.length} ${satuan(m)} dibaca` : `${b.hal.length} ${satuan(m)}`}</small><i style=${`--isi:${s / b.hal.length}`}></i></button>
      <button type="button" class=${"bjr-kuis" + (v >= LULUS ? " lulus" : penuh && v == null ? " siap" : "")} aria-label=${`Kuis ${namaBagian(b)}${v != null ? `, nilai terbaik ${v}` : ""}`} onClick=${() => nav.go("belajarKuis", { k: m.k, b: b.id })}>${v != null ? html`<b>${v}</b><small>Nilai</small>` : "Kuis"}</button></div>`; })}</div></section>`;
}

const ket = () => (pelakuSaya() ? "Target, bacaan, dan nilai kuis ikut akun Anda, jadi tetap ada saat ganti HP." : "Tersimpan di perangkat ini saja. Masuk dengan akun pondok supaya tetap ada saat ganti HP.");

export function BelajarKitab({ k }) { return k ? html`<${BelajarSatu} key=${k} k=${k} />` : html`<${PilihKitab} />`; }

function BelajarSatu({ k }) {
  useApp(); const { m, hal, err } = useIsi(k), segar = useSegarBelajar(k), [atur, setAtur] = useState(false);
  if (!bisa(m)) return html`<div class="mk"><${Kepala} judul="Belajar kitab" /><div class="wrap"><p class="bt-pet">Kitab ini belum bisa dipelajari dengan target harian.</p></div></div>`;
  const o = isiBelajar(k), r = hal && ringkasBelajar(k, hal, o);
  return html`<div class="mk bjr"><${Kepala} judul=${m.judul} sub="Belajar tiap hari" />
    ${!hal ? html`<div class="wrap">${err ? html`<p class="bt-pet">${err}</p>` : html`<${Kerangka} n=${6} />`}</div>` : html`<div class="wrap bjr-isi" style=${`--w:${warnaKitab(m)}`}>
      <div class="bjr-kiri">
        ${r.t ? html`<${HariIni} m=${m} hal=${hal} r=${r} /><${TujuhHari} m=${m} r=${r} />` : html`<${MulaiBelajar} m=${m} hal=${hal} onMulai=${(t, n) => { mulaiBelajar(k, t, n); segar(); window.scrollTo(0, 0); }} />`}
        ${r.t ? html`<section class="mk-kartu bjr-atur"><p><b>${r.sudah} dari ${hal.length} ${satuan(m)}</b> sudah dibaca</p><i style=${`--isi:${r.sudah / hal.length}`}></i>
          ${atur ? html`<${PilihTarget} nilai=${r.t} m=${m} onPilih=${t => { gantiTarget(k, t); setAtur(false); segar(); toast(`Target menjadi ${t} ${satuan(m)} sehari`, "ok"); }} />` : null}
          <div class="bjr-tb"><button type="button" aria-expanded=${atur} onClick=${() => setAtur(!atur)}>${atur ? "Batal" : "Ubah target"}</button>
            <button type="button" onClick=${() => { berhentiBelajar(k); setAtur(false); segar(); toast("Target harian dihentikan. Bacaan dan nilai tetap tersimpan.", "info"); }}>Hentikan target</button></div></section>` : null}
      </div>
      <div class="bjr-kanan"><${DaftarBagian} m=${m} hal=${hal} o=${o} /></div>
      <p class="bt-catat">${ket()}</p></div>`}</div>`;
}

function PilihKitab() {
  useApp(); useSegarBelajar(); const l = semuaBisa(), aktif = daftarBelajar(l), lain = l.filter(m => !aktif.includes(m));
  const baris = m => html`<button type="button" key=${m.k} class="bjr-pk" onClick=${() => nav.go("belajarKitab", { k: m.k })}><${Sampul} m=${m} /><span><b>${m.judul}</b><small>${m.jenis || m.hub}</small></span><${Icon} n="right" s=${17} /></button>`;
  return html`<div class="mk bjr"><${Kepala} judul="Belajar kitab tiap hari" />
    <div class="wrap bjr-pilih"><p class="bjr-ket">Pilih satu kitab, tentukan berapa banyak yang dibaca setiap hari, lalu uji pemahaman dengan kuis 5 soal di setiap bagian.</p>
      ${aktif.length ? html`<h2>Sedang dipelajari</h2><div class="bjr-pks">${aktif.map(m => html`<${KartuBelajar} key=${m.k} m=${m} />`)}</div>` : null}
      <h2>${aktif.length ? "Kitab lain" : "Kitab yang bisa dipelajari"}</h2><div class="bjr-pks">${lain.map(baris)}</div></div></div>`;
}

// ---------- kartu di Beranda Fiqih & Tajwid ----------
function KartuBelajar({ m }) {
  const { hal } = useIsi(m.k), r = hal && ringkasBelajar(m.k, hal);
  return html`<button type="button" class="tq-terus" onClick=${() => nav.go("belajarKitab", { k: m.k })}><${Sampul} m=${m} />
    <span><small>${!r ? "Belajar tiap hari" : r.tamat ? "Seluruh kitab sudah dibaca" : r.sampai ? "Target hari ini selesai" : `Hari ini ${r.hariIni.length} dari ${r.t} ${satuan(m)}`}</small><b>${m.judul}</b><em>${!r || r.tamat ? "" : (r.sampai ? "Besok: " : "Berikutnya: ") + r.berikut[0].judul}</em></span><${Icon} n="right" s=${17} /></button>`;
}
// hanya = daftar kitab yang boleh tampil di tempat itu (Tajwid: Jazariyah). Belum ada yang dipelajari → satu baris ajakan.
export function BelajarHariIni({ hanya, ajakan = true }) {
  useSegarBelajar(); const l = daftarBelajar(semuaBisa().filter(m => !hanya || hanya.includes(m.k))).slice(0, 3);
  if (l.length) return l.map(m => html`<${KartuBelajar} key=${m.k} m=${m} />`);
  return ajakan ? html`<button type="button" class="tq-terus bjr-ajak" onClick=${() => nav.go("belajarKitab", hanya ? { k: hanya[0] } : {})}><i><${Icon} n="target" s=${22} /></i><span><b>Belajar kitab tiap hari</b><em>Target baca harian dan kuis singkat tiap bagian</em></span><${Icon} n="right" s=${17} /></button>` : null;
}
export const sedangDipelajari = k => !!isiBelajar(k).t;

// ---------- kuis satu bagian ----------
export function BelajarKuis({ k, b }) {
  useApp(); const { m, hal, err } = useIsi(k), [siap, setSiap] = useState(false);
  useEffect(() => { pasangHurufKitab(); let hidup = true; const ya = () => hidup && setSiap(true); // soal tambahan dari Kuis Islami; tanpa internet pun kuis tetap jalan dari isi kitab
    muatPaket("harian").then(ya, ya); const t = setTimeout(ya, 1500); return () => { hidup = false; clearTimeout(t); }; }, []);
  const bagian = useMemo(() => (hal ? bagianKitab(hal).find(x => x.id === b) : null), [hal, b]);
  if (!hal || !siap) return html`<div class="tja fq tj bl"><${Kepala} judul="Kuis" /><div class="wrap">${err ? html`<p class="bt-pet">${err}</p>` : html`<${Kerangka} n=${5} />`}</div></div>`;
  if (!bagian) return html`<div class="tja fq tj bl"><${Kepala} judul="Kuis" /><div class="wrap"><p class="bt-pet">Bagian ini tidak ditemukan.</p></div></div>`;
  return html`<${Kuis} key=${bagian.id} m=${m} hal=${hal} bagian=${bagian} />`;
}
function Kuis({ m, hal, bagian }) {
  const buat = () => soalBagian(m.k, bagian, hal);
  const [soal, setSoal] = useState(buat), [i, setI] = useState(0), [jawab, setJawab] = useState(null), [salah, setSalah] = useState([]);
  const q = soal[i], benar = soal.length - salah.length, judul = namaBagian(bagian), pct = Math.round(benar / Math.max(1, soal.length) * 100);
  const pilih = j => { if (jawab != null) return; setJawab(j); if (j !== q.benar) setSalah(l => [...l, q.n]); };
  const lanjut = () => { setJawab(null); setI(i + 1); window.scrollTo(0, 0); if (i + 1 >= soal.length) simpanNilai(m.k, bagian.id, pct); };
  const ulang = () => { setSoal(buat()); setI(0); setJawab(null); setSalah([]); window.scrollTo(0, 0); };
  if (!soal.length) return html`<div class="tja fq tj bl"><${Kepala} judul=${"Kuis: " + judul} /><div class="wrap"><p class="bt-pet">Belum ada soal untuk bagian ini.</p></div></div>`;
  const perlu = [...new Set(salah)].map(n => hal.find(h => h.n === n)).filter(Boolean);
  return html`<div class="tja fq tj bl bjq"><${Kepala} judul=${"Kuis: " + judul} sub=${q ? `${m.judul}, soal ${i + 1} dari ${soal.length}` : `${m.judul}, hasil`} />
    <div class="wrap">${!q ? html`<div class="bl-hasil"><div class="bl-skor"><b>${benar}</b><span>dari ${soal.length} benar</span></div>
        <p class="bl-pesan">${pct >= 80 ? "Alhamdulillah, bagian ini sudah dipahami." : pct >= LULUS ? "Sudah cukup baik. Baca lagi yang belum tepat." : "Baca lagi bagian ini, lalu coba kuisnya sekali lagi."}</p>
        ${perlu.length ? html`<section class="bjq-ulang"><h2>Perlu dibaca lagi</h2>${perlu.map(h => html`<button type="button" key=${h.n} onClick=${() => baca(m.k, h.n)}><b>${h.judul}</b><${Icon} n="right" s=${16} /></button>`)}</section>` : null}
        <button type="button" class="bt-mulai" onClick=${() => nav.back()}>Selesai</button>
        <button type="button" class="bl-kembali" onClick=${ulang}>Ulangi dengan soal baru</button></div>`
      : html`<div class="bl-bar"><i style=${`transform:scaleX(${(i + (jawab != null ? 1 : 0)) / soal.length})`}></i></div>
        <div class="bl-tanya teks"><b>${q.t}</b>${q.ar ? html`<p class="bjq-ar" dir="rtl">${q.ar}</p>` : null}${q.kutip ? html`<blockquote>${q.kutip}</blockquote>` : null}</div>
        <div class="bl-pilih mk">${q.p.map((t, j) => html`<button type="button" key=${i + "-" + j} class=${jawab == null ? "" : j === q.benar ? "benar" : j === jawab ? "salah" : "redup"} aria-disabled=${jawab != null} onClick=${() => pilih(j)}><b>${t}</b>${jawab != null && j === q.benar ? html`<${Icon} n="check" s=${18} w=${3} />` : jawab === j ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`)}</div>
        ${jawab != null ? html`<div class=${"bl-umpan " + (jawab === q.benar ? "ok" : "no")} role="status"><b>${jawab === q.benar ? "Benar" : "Belum tepat"}</b>${q.j ? html`<p>${q.j}</p>` : null}</div>
          <button type="button" class="bt-mulai" onClick=${lanjut}>${i + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil"}<${Icon} n="right" s=${18} /></button>` : null}`}</div></div>`;
}
