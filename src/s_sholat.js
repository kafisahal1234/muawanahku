// Jadwal Sholat: kepala Beranda (semua akun) + layar lengkap gaya NU Online.
// Hitungan di src/sholat.js (standar Kemenag RI). Lokasi disimpan di HP saja (tidak dikirim ke server).
import { dariToko, TAUTAN_ADZAN } from "./dalam_android.js";
import { muatAdzan, putarAdzan, hentikanAdzan } from "./adzan.js";
import { aturSholat, hitungan, adzanAktif, setAdzan, MATI, ADZAN } from "./sholat_atur.js";
export { adzanAktif, setAdzan };
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, Btn, Icon, nav, Sheet } from "./ui.js";
import { toast, segarkanTampilan } from "./store.js";
import { muatWilayah, terdekat, cariWilayah } from "./wilayah.js";
import * as L from "./logic.js";
import { LOKASI_PONDOK, URUTAN, WAJIB, METODE, jadwalMenit, fmtMenit, zonaNama } from "./sholat.js";

const SIMPANAN = "muawanahqu:lokasi-sholat:v2";
export const KOTA = [
  LOKASI_PONDOK,
  { id: "bandar-lampung", nama: "Bandar Lampung", lat: -5.3971, lng: 105.2668, zona: 7, tinggi: 100 },
  { id: "jakarta", nama: "Jakarta", lat: -6.1862, lng: 106.8349, zona: 7, tinggi: 8 },
  { id: "palembang", nama: "Palembang", lat: -2.9761, lng: 104.7754, zona: 7, tinggi: 8 },
  { id: "bandung", nama: "Bandung", lat: -6.9175, lng: 107.6191, zona: 7, tinggi: 768 },
  { id: "yogyakarta", nama: "Yogyakarta", lat: -7.7956, lng: 110.3695, zona: 7, tinggi: 114 },
  { id: "surabaya", nama: "Surabaya", lat: -7.2575, lng: 112.7521, zona: 7, tinggi: 5 },
  { id: "denpasar", nama: "Denpasar", lat: -8.6705, lng: 115.2126, zona: 8, tinggi: 4 },
  { id: "makassar", nama: "Makassar", lat: -5.1477, lng: 119.4327, zona: 8, tinggi: 5 },
  { id: "jayapura", nama: "Jayapura", lat: -2.5337, lng: 140.7181, zona: 9, tinggi: 10 },
];
// hit = cara menghitung pilihan orangnya (src/sholat_atur.js), ikut ke semua jadwal; tidak ikut tersimpan
export function bacaLokasi() {
  const hit = hitungan();
  try { const d = JSON.parse(localStorage.getItem(SIMPANAN) || "null"); if (d && Number.isFinite(d.lat) && Number.isFinite(d.lng) && [7, 8, 9].includes(d.zona)) return { ...d, hit }; } catch (e) { }
  return { ...LOKASI_PONDOK, hit };
}
const pernahPilih = () => { try { return !!localStorage.getItem(SIMPANAN); } catch (e) { return true; } };
export const simpanLokasi = l => { try { localStorage.setItem(SIMPANAN, JSON.stringify({ ...l, hit: undefined })); } catch (e) { } };
export const namaPendek = l => l.pendek || l.nama;

// jam dinding di zona lokasi (WIB/WITA/WIT) dari jam server
const dinding = zona => { const d = new Date(L.kini() + zona * 3600e3); return { ymd: d.toISOString().slice(0, 10), menit: d.getUTCHours() * 60 + d.getUTCMinutes(), detik: d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds() }; };
// sholat wajib berikutnya (setelah Isya → Subuh besok) + sholat yang sedang berlangsung
export function statusSholat(lok = bacaLokasi()) {
  const n = dinding(lok.zona), j = jadwalMenit(n.ymd, lok);
  let nx = WAJIB.find(k => j[k] * 60 > n.detik), besok = false, jNx;
  if (nx) jNx = j[nx]; else { nx = "Subuh"; besok = true; jNx = jadwalMenit(L.addDays(n.ymd, 1), lok).Subuh + 1440; }
  const kini = [...URUTAN].reverse().find(k => j[k] <= n.menit && k !== "Imsak" && k !== "Terbit") || "Isya";
  return { jadwal: j, nx, jamNx: fmtMenit(jNx % 1440), sisa: jNx * 60 - n.detik, besok, kini, ymd: n.ymd, zona: zonaNama(lok.zona) };
}
const fmtSisa = s => { s = Math.max(0, Math.round(s)); return "−" + [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(x => String(x).padStart(2, "0")).join(":"); };
// hitung mundur per detik — hanya komponen kecil ini yang digambar ulang tiap detik
export function Mundur({ lok, polos }) {
  const [, setT] = useState(0);
  useEffect(() => { const t = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(t); }, []);
  const t = fmtSisa(statusSholat(lok).sisa);
  return html`${polos ? t.replace("−", "") : t}`;
}

// ---------- kepala Beranda (staf & wali): ramping — sholat berikutnya, hitung mundur, tanggal ----------
export function SholatHeader() {
  const lok = bacaLokasi(), s = statusSholat(lok), T = L.today(), h = L.fmtHijriah(T);
  return html`<button type="button" class="hs2" onClick=${() => nav.go("sholat")} aria-label=${`${s.nx} pukul ${s.jamNx} ${s.zona}. Buka jadwal sholat`}>
    <span class="hs2-a"><small><${Icon} n="moon" s=${13} /> Sholat berikutnya${s.besok ? " (besok)" : ""} · ${namaPendek(lok).split(",")[0]}</small><b>${s.nx} ${s.jamNx.replace(":", ".")}<em>${s.zona}</em></b></span>
    <span class="hs2-cd"><${Mundur} lok=${lok} /></span>
    <span class="hs2-tg">${L.fmtMasehi(T)}${h ? html`<i>•</i><b>${h}</b>` : null}</span>
  </button>`;
}

// ---------- layar Jadwal Sholat ----------
export const IKON = { Imsak: "moon", Subuh: "moon", Terbit: "sun", Dhuha: "sun", Zuhur: "sun", Ashar: "sun", Maghrib: "moon", Isya: "moon" };
const posisi = teliti => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: teliti, timeout: teliti ? 12000 : 15000, maximumAge: 5 * 60e3 }));
const zonaHp = () => { const z = -new Date().getTimezoneOffset() / 60; return [7, 8, 9].includes(z) ? z : 7; };
// Nama tempat, zona waktu, dan ketinggian diambil dari kecamatan yang desanya terdekat. Tanpa internet: zona mengikuti jam HP.
async function jadiLokasi(lat, lng, ts) {
  let w = null; try { w = terdekat(await muatWilayah(), lat, lng); } catch (e) { return { id: "gps", nama: "Lokasi HP saat ini", pendek: "Lokasi saya", lat, lng, zona: zonaHp(), tinggi: 30, ts }; }
  if (!w) throw new Error("luar");
  return { ...w, id: "gps", lat, lng, ts, v: 3 };
}
async function lokasiHp() {
  const p = await posisi(true).catch(e => { if (e && e.code === 1) throw e; return posisi(false); });
  return jadiLokasi(+p.coords.latitude.toFixed(4), +p.coords.longitude.toFixed(4), Date.now());
}
// Yang memakai lokasi HP: diperbarui sendiri saat aplikasi dibuka, paling cepat tiap 30 menit, tanpa pernah memunculkan pertanyaan izin.
let menyegarkan = false;
async function segarkanLokasi() {
  const l = bacaLokasi(); if (l.id !== "gps" || !aturSholat().ikut || menyegarkan || document.hidden) return; menyegarkan = true;
  const pakai = b => { if (bacaLokasi().id === "gps") { simpanLokasi(b); segarkanTampilan(); } };
  try {
    if (l.v !== 3) pakai(await jadiLokasi(l.lat, l.lng, l.ts || 0)); // simpanan lama: nama kecamatannya dulu dari titik tengah kecamatan
    if (Date.now() - (l.ts || 0) > 30 * 60e3 && navigator.permissions && (await navigator.permissions.query({ name: "geolocation" })).state === "granted") pakai(await lokasiHp());
  } catch (e) { }
  menyegarkan = false;
}
function usePakaiGps(onPilih) {
  const [cari, setCari] = useState(false);
  const gps = async () => {
    if (!navigator.geolocation) return toast("HP ini belum mendukung lokasi otomatis. Pilih kota.", "err");
    setCari(true);
    try { const l = await lokasiHp(); onPilih(l); toast(`Jadwal memakai lokasi ${l.nama}`); }
    catch (e) { toast(e && e.code === 1 ? "Izin lokasi ditolak. Izinkan di pengaturan HP, atau cari kecamatan." : e && e.message === "luar" ? "Lokasi di luar Indonesia belum didukung. Pilih kota." : "Lokasi belum ditemukan. Nyalakan GPS lalu coba lagi, atau cari kecamatan.", "err"); }
    setCari(false);
  };
  return [cari, gps];
}
export function LokasiSheet({ open, onClose, lokasi, onPilih }) {
  const pilih = l => { onPilih(l); onClose(); }, [cari, gps] = usePakaiGps(pilih), [q, setQ] = useState(""), [data, setData] = useState(null);
  useEffect(() => { if (open) muatWilayah().then(setData, () => { }); else setQ(""); }, [open]);
  const hasil = data ? cariWilayah(data, q) : [], mencari = q.trim().length >= 3;
  return html`<${Sheet} open=${open} onClose=${onClose} title="Lokasi jadwal sholat">
    <p class="small" style="margin:0 0 10px">Jadwal dihitung di HP ini. Lokasi tidak dikirim ke server.</p>
    <${Btn} icon="pin" disabled=${cari} onClick=${gps}>${cari ? "Mencari lokasi…" : "Pakai lokasi HP (GPS)"}</${Btn}>
    <input class="in mt8" type="search" aria-label="Cari kecamatan atau kota" placeholder="Cari kecamatan atau kota" value=${q} onInput=${e => setQ(e.target.value)} />
    <div class="list mt8">${mencari ? (hasil.length ? hasil.map(k => html`<button type="button" class="menu-row pilih" key=${k.nama + k.lat} onClick=${() => pilih({ ...k, id: "w" + k.lat + "," + k.lng })}>
        <span class="mr-ic teal"><${Icon} n="pin" s=${18} /></span><span class="mr-t">${k.nama}<small>${zonaNama(k.zona)}</small></span></button>`) : html`<p class="small muted">${data ? "Tidak ditemukan. Periksa ejaannya." : "Daftar kecamatan belum termuat. Periksa internet."}</p>`)
      : KOTA.map(k => html`<button type="button" class=${"menu-row pilih " + (lokasi.id === k.id ? "on" : "")} onClick=${() => pilih(k)}>
      <span class="mr-ic teal"><${Icon} n=${k.id === "pondok" ? "home" : "pin"} s=${18} /></span><span class="mr-t">${k.nama}<small>${zonaNama(k.zona)}</small></span>${lokasi.id === k.id ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}</div>
  </${Sheet}>`;
}
// Belum pernah memilih lokasi: jadwalnya masih Metro, jadi ditawarkan memakai lokasi HP.
function AjakLokasi({ onPilih }) {
  const [cari, gps] = usePakaiGps(onPilih);
  return html`<div class="shj-ajak"><p><b>Jadwal masih untuk Metro, Lampung.</b> Pakai lokasi HP supaya waktunya sesuai tempat Anda.</p>
    <div class="btn-row"><${Btn} icon="pin" disabled=${cari} onClick=${gps}>${cari ? "Mencari…" : "Pakai lokasi HP"}</${Btn}><${Btn} kind="ghost" onClick=${() => onPilih(LOKASI_PONDOK)}>Tetap Metro</${Btn}></div></div>`;
}
// Ringkasan pilihan di baris Notifikasi waktu sholat
export const ketNotif = () => { const a = aturSholat(), n = URUTAN.filter(k => a.waktu[k] !== MATI); return !adzanAktif() || !n.length ? "Mati" : (n.length === URUTAN.length ? "Semua waktu" : n.length === WAJIB.length && WAJIB.every(k => n.includes(k)) ? "Lima waktu" : n.join(", ")) + (a.jelang && WAJIB.some(k => n.includes(k)) ? ", juga 15 menit sebelumnya" : ""); };
export function JadwalSholat() {
  const lok = bacaLokasi(), [geser, setGeser] = useState(0), [pilih, setPilih] = useState(false), [, setT] = useState(0);
  useEffect(() => { const t = setInterval(() => setT(Date.now()), 30000); return () => clearInterval(t); }, []);
  const s = statusSholat(lok), tgl = L.addDays(s.ymd, geser), hariIni = geser === 0;
  const j = useMemo(() => jadwalMenit(tgl, lok), [tgl, JSON.stringify(lok)]);
  const ganti = l => { simpanLokasi(l); setT(Date.now()); }, hit = lok.hit && METODE.find(m => m[0] === lok.hit.metode);
  const h = L.fmtHijriah(tgl);
  return html`<div class="shj">
    <header class="shj-top">
      <div class="shj-bar"><button type="button" class="shj-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Jadwal Sholat</b>
        <button type="button" class="shj-ib" aria-label="Pengaturan waktu sholat" onClick=${() => nav.go("sholatAtur")}><${Icon} n="settings" s=${22} /></button></div>
      <button type="button" class="shj-lok" onClick=${() => setPilih(true)}><${Icon} n="pin" s=${16} /><em>${lok.nama}</em><span>Ganti</span></button>
      <div class="shj-nx">${s.nx} ${s.jamNx} <small>${s.zona}</small></div>
      <div class="shj-cd"><${Mundur} lok=${lok} /></div>
    </header>
    <div class="shj-tgl"><button type="button" aria-label="Hari sebelumnya" onClick=${() => setGeser(geser - 1)}><${Icon} n="left" s=${22} /></button>
      <button type="button" class="shj-tgl-t" onClick=${() => setGeser(0)}><b>${L.fmtMasehi(tgl)}</b><small>${h}${hariIni ? "" : " · ketuk untuk hari ini"}</small></button>
      <button type="button" aria-label="Hari berikutnya" onClick=${() => setGeser(geser + 1)}><${Icon} n="right" s=${22} /></button></div>
    ${pernahPilih() ? null : html`<${AjakLokasi} onPilih=${ganti} />`}
    <ul class="shj-list">${URUTAN.map(k => html`<li class=${hariIni && s.kini === k ? "on" : ""}><span class="shj-ic"><${Icon} n=${IKON[k]} s=${20} /></span><b>${k}</b>${hariIni && s.kini === k ? html`<em>sedang berlangsung</em>` : hariIni && s.nx === k && !s.besok ? html`<em class="nx">berikutnya</em>` : null}<time>${fmtMenit(j[k])}</time></li>`)}</ul>
    ${dariToko() ? html`<a class="shj-adzan" href=${TAUTAN_ADZAN}><${Icon} n="bell" s=${20} /><span><b>Atur adzan</b><small>Berbunyi walau aplikasi ditutup</small></span><${Icon} n="right" s=${18} /></a>` : html`<button type="button" class="shj-adzan" onClick=${() => nav.go("sholatNotif")}><${Icon} n=${adzanAktif() ? "bell" : "bellOff"} s=${20} /><span><b>Notifikasi waktu sholat</b><small>${ketNotif()}</small></span><${Icon} n="right" s=${18} /></button>`}
    <p class="shj-cat"><${Icon} n="check" s=${16} /> ${hit ? `Dihitung dengan pengaturan Anda sendiri: ${hit[1]}, Subuh −${hit[2]}°, Isya −${hit[3]}°.`.replaceAll(".5°", ",5°") : "Dihitung dengan standar Kemenag RI (Bimas Islam): Subuh −20°, Isya −18°, ihtiyath 2 menit. Hasilnya sama dengan jadwal resmi Kemenag."} Bila berbeda dengan masjid setempat, ikuti pengumuman masjid.</p>
    <${LokasiSheet} open=${pilih} onClose=${() => setPilih(false)} lokasi=${lok} onPilih=${ganti} />
  </div>`;
}

// ---------- Kartu waktu sholat Beranda (pengganti kotak ringkasan, v5.22) ----------
// sholat berikutnya besar + hitung mundur + bilah perjalanan dari sholat sebelumnya; ketuk → layar Jadwal Sholat
function Jejak({ lok }) {
  const [, setT] = useState(0);
  useEffect(() => { const t = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = statusSholat(lok), j = s.jadwal, mulai = s.besok || s.nx === "Subuh" ? j.Isya : j[WAJIB[WAJIB.indexOf(s.nx) - 1]];
  const total = ((s.besok ? jadwalMenit(L.addDays(s.ymd, 1), lok).Subuh + 1440 : j[s.nx]) - mulai) * 60, p = Math.min(1, Math.max(0, 1 - s.sisa / Math.max(1, total)));
  return html`<span class="ks-bar" aria-hidden="true"><i style=${`transform:scaleX(${p.toFixed(4)})`}></i></span>
    <span class="ks-cd"><b>${fmtSisa(s.sisa).replace("−", "")}</b> lagi</span>`;
}
// v5.27: kartu sholat lebih lega — tanggal, lalu satu baris utama (sholat berikutnya + hitung mundur), bilah perjalanan
// diam = hanya tampilan (Beranda tamu, v8.83): sama persis dengan kartu akun, tetapi tidak bisa diketuk
export function KartuSholat({ diam } = {}) {
  const lok = bacaLokasi(), s = statusSholat(lok);
  const T = L.today(), hj = L.fmtHijriah(T);
  const isi = html`<span class="ks-tgl"><b>${L.fmtMasehi(T)}</b>${hj ? html`<em>${hj}</em>` : null}</span>
    <span class="ks-garis"></span>
    <span class="ks3-utama"><span class="ks3-kiri"><small>Menuju ${s.nx}${s.besok ? " · besok" : ""}<i>· ${namaPendek(lok).split(",")[0]}</i></small><b>${s.jamNx.replace(":", ".")}<em>${s.zona}</em></b></span>
      <span class="ks3-cd"><small>lagi</small><b><${Mundur} lok=${lok} /></b></span></span>
    <${Jejak} lok=${lok} />`;
  return diam ? html`<div class="ks ks3" role="group" aria-label=${`Sholat berikutnya ${s.nx} pukul ${s.jamNx}`}>${isi}</div>`
    : html`<button type="button" class="ks ks3" onClick=${() => nav.go("sholat")} aria-label=${`Sholat berikutnya ${s.nx} pukul ${s.jamNx}. Buka jadwal sholat`}>${isi}</button>`;
}

// ---------- Saat aplikasi terbuka dan masuk waktu sholat: tampilan "Waktu … telah tiba" + bunyi (v5.23) ----------
// Bunyi = adzan bila Admin sudah memilih rekamannya (src/adzan.js, berlaku untuk semua akun), selain itu nada pengingat lembut (WebAudio).
function nada() {
  try { const C = new (window.AudioContext || window.webkitAudioContext)(), t = C.currentTime;
    [[523.25, 0], [659.25, .35], [783.99, .7], [1046.5, 1.05]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.22, t + d + .05); g.gain.exponentialRampToValueAtTime(.001, t + d + 1.6); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + 1.7); });
  } catch (e) { }
}
// true = adzan yang berbunyi (tombolnya menjadi "Hentikan adzan")
function bunyikan(k) { const adzan = aturSholat().waktu[k] === ADZAN && putarAdzan(k, null, nada); if (!adzan) nada(); return adzan; }
const JELANG = 15;
export function PengingatSholat() {
  const [tiba, setTiba] = useState(null), [segera, setSegera] = useState(null);
  useEffect(() => {
    muatAdzan(); segarkanLokasi(); document.addEventListener("visibilitychange", segarkanLokasi); const sudah = new Set();
    let tutupSendiri = 0;
    const pita = (judul, ket) => { setSegera({ judul, ket }); clearTimeout(tutupSendiri); tutupSendiri = setTimeout(() => setSegera(null), 20000); };
    const cek = () => {
      const lok = bacaLokasi(), n = dinding(lok.zona), j = jadwalMenit(n.ymd, lok);
      const a = aturSholat(), k = URUTAN.find(x => a.waktu[x] !== MATI && n.menit >= j[x] && n.menit < j[x] + 2), kunci = k && n.ymd + k;
      if (k && !sudah.has(kunci) && adzanAktif() && !dariToko()) { sudah.add(kunci); const jam = `${fmtMenit(j[k]).replace(":", ".")} ${zonaNama(lok.zona)}`;
        if (WAJIB.includes(k)) setTiba({ k, adzan: bunyikan(k), jam }); else { nada(); pita(`Telah masuk waktu ${k}`, `${jam} · ${namaPendek(lok).split(",")[0]}`); } } // Imsak, Terbit, Dhuha: cukup pita, tidak menutup layar
    };
    // v27.7 pengingat 15 menit sebelumnya, menurut lokasi yang dipilih di HP ini: pita kecil di atas selama 20 detik, tanpa menutup layar
    const jelang = () => {
      const lok = bacaLokasi(), n = dinding(lok.zona), j = jadwalMenit(n.ymd, lok), a = aturSholat(), k = a.jelang && WAJIB.find(x => a.waktu[x] !== MATI && n.menit >= j[x] - JELANG && n.menit < j[x] - JELANG + 2), kunci = k && n.ymd + k + "-";
      if (k && !sudah.has(kunci) && adzanAktif()) { sudah.add(kunci); pita(`${j[k] - n.menit} menit lagi masuk waktu ${k}`, `${k} ${fmtMenit(j[k]).replace(":", ".")} ${zonaNama(lok.zona)} · ${namaPendek(lok).split(",")[0]}`); }
    };
    const semua = () => { jelang(); cek(); };
    semua(); const t = setInterval(semua, 15000); return () => { clearInterval(t); clearTimeout(tutupSendiri); document.removeEventListener("visibilitychange", segarkanLokasi); };
  }, []);
  if (!tiba) return segera ? html`<button type="button" class="adz-segera" role="status" onClick=${() => setSegera(null)}><span><${Icon} n="moon" s=${20} /></span><b>${segera.judul}<small>${segera.ket}</small></b><${Icon} n="x" s=${18} /></button>` : null;
  const tutup = () => { hentikanAdzan(); setTiba(null); };
  return html`<div class="adz" role="alertdialog" aria-label=${"Waktu " + tiba.k + " telah tiba"} onClick=${tutup}>
    <div class="adz-k"><span class="adz-ic"><${Icon} n="moon" s=${30} /></span><small>Telah masuk waktu</small><b>${tiba.k}</b><em>${tiba.jam}</em>
      <p>Mari tunaikan sholat tepat waktu.</p><button type="button" class="adz-b">${tiba.adzan ? "Hentikan adzan" : "Tutup"}</button></div></div>`;
}
