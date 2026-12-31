// Jadwal Sholat: kepala Beranda (semua akun) + layar lengkap gaya NU Online.
// Hitungan di src/sholat.js (standar Kemenag RI). Lokasi disimpan di HP saja (tidak dikirim ke server).
import { dariToko, TAUTAN_ADZAN } from "./dalam_android.js";
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, Btn, Icon, nav, Sheet } from "./ui.js";
import { toast } from "./store.js";
import * as L from "./logic.js";
import { LOKASI_PONDOK, URUTAN, WAJIB, jadwalMenit, fmtMenit, zonaNama } from "./sholat.js";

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
export function bacaLokasi() {
  try { const d = JSON.parse(localStorage.getItem(SIMPANAN) || "null"); if (d && Number.isFinite(d.lat) && Number.isFinite(d.lng) && [7, 8, 9].includes(d.zona)) return d; } catch (e) { }
  return LOKASI_PONDOK;
}
export const simpanLokasi = l => { try { localStorage.setItem(SIMPANAN, JSON.stringify(l)); } catch (e) { } };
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
const IKON = { Imsak: "moon", Subuh: "moon", Terbit: "sun", Dhuha: "sun", Zuhur: "sun", Ashar: "sun", Maghrib: "moon", Isya: "moon" };
export function LokasiSheet({ open, onClose, lokasi, onPilih }) {
  const [cari, setCari] = useState(false);
  const gps = () => {
    if (!navigator.geolocation) return toast("HP ini belum mendukung lokasi otomatis. Pilih kota.", "err");
    setCari(true);
    navigator.geolocation.getCurrentPosition(p => {
      setCari(false);
      const lng = p.coords.longitude, zona = lng >= 127.5 ? 9 : lng >= 112.5 ? 8 : 7; // batas WIB/WITA/WIT kira-kira
      onPilih({ id: "gps", nama: "Lokasi HP saat ini", pendek: "Lokasi saya", lat: +p.coords.latitude.toFixed(4), lng: +lng.toFixed(4), zona, tinggi: Math.max(0, Math.round(p.coords.altitude || 30)), ts: Date.now() });
      onClose(); toast("Jadwal memakai lokasi HP saat ini");
    }, () => { setCari(false); toast("Izin lokasi ditolak atau belum aktif. Pilih kota di bawah.", "err"); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 6 * 3600e3 });
  };
  return html`<${Sheet} open=${open} onClose=${onClose} title="Lokasi jadwal sholat">
    <p class="small" style="margin:0 0 10px">Jadwal dihitung di HP ini. Lokasi tidak dikirim ke server.</p>
    <${Btn} icon="pin" disabled=${cari} onClick=${gps}>${cari ? "Mencari lokasi…" : "Pakai lokasi HP (GPS)"}</${Btn}>
    <div class="list mt8">${KOTA.map(k => html`<button type="button" class=${"menu-row pilih " + (lokasi.id === k.id ? "on" : "")} onClick=${() => { onPilih(k); onClose(); }}>
      <span class="mr-ic teal"><${Icon} n=${k.id === "pondok" ? "home" : "pin"} s=${18} /></span><span class="mr-t">${k.nama}<small>${zonaNama(k.zona)}</small></span>${lokasi.id === k.id ? html`<${Icon} n="check" s=${20} c="#0E8F52" />` : null}</button>`)}</div>
  </${Sheet}>`;
}
function TogAdzan() {
  const [on, setOn] = useState(adzanAktif()), [sr, setSr] = useState(suaraAdzan()), [main, setMain] = useState(false);
  useEffect(() => hentikanAdzan, []);
  const dengar = k => { if (main) { hentikanAdzan(); return setMain(false); } setMain(true); putarAdzan(k, () => setMain(false)); };
  return html`<label class="shj-adz"><span><b>Pengingat masuk waktu</b><small>Bunyi + tampilan saat aplikasi terbuka. Notifikasi HP tetap dikirim.</small></span>
    <input type="checkbox" role="switch" checked=${on} onChange=${e => { setOn(e.target.checked); setAdzan(e.target.checked); }} /></label>
    ${ADA_ADZAN && on ? html`<label class="shj-adz"><span><b>Suara adzan</b><small>Berbunyi saat masuk waktu selama aplikasi terbuka.</small></span>
      <input type="checkbox" role="switch" checked=${sr} onChange=${e => { setSr(e.target.checked); setSuaraAdzan(e.target.checked); }} /></label>
      <div class="btn-row shj-dengar">${main ? html`<${Btn} kind="ghost" onClick=${() => dengar()}>Hentikan adzan</${Btn}>` : html`<${Btn} kind="ghost" onClick=${() => dengar("Zuhur")}>Dengar adzan</${Btn}><${Btn} kind="ghost" onClick=${() => dengar("Subuh")}>Dengar adzan Subuh</${Btn}>`}</div>` : null}`;
}
export function JadwalSholat() {
  const [lok, setLok] = useState(bacaLokasi), [geser, setGeser] = useState(0), [pilih, setPilih] = useState(false), [, setT] = useState(0);
  useEffect(() => { const t = setInterval(() => setT(Date.now()), 30000); return () => clearInterval(t); }, []);
  const s = statusSholat(lok), tgl = L.addDays(s.ymd, geser), hariIni = geser === 0;
  const j = useMemo(() => jadwalMenit(tgl, lok), [tgl, lok]);
  const ganti = l => { simpanLokasi(l); setLok(l); };
  const h = L.fmtHijriah(tgl);
  return html`<div class="shj">
    <header class="shj-top">
      <div class="shj-bar"><button type="button" class="shj-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Jadwal Sholat</b>
        <button type="button" class="shj-ib" aria-label="Ganti lokasi" onClick=${() => setPilih(true)}><${Icon} n="settings" s=${22} /></button></div>
      <button type="button" class="shj-lok" onClick=${() => setPilih(true)}><${Icon} n="pin" s=${16} />${lok.nama}<span>Ganti</span></button>
      <div class="shj-nx">${s.nx} ${s.jamNx} <small>${s.zona}</small></div>
      <div class="shj-cd"><${Mundur} lok=${lok} /></div>
    </header>
    <div class="shj-tgl"><button type="button" aria-label="Hari sebelumnya" onClick=${() => setGeser(geser - 1)}><${Icon} n="left" s=${22} /></button>
      <button type="button" class="shj-tgl-t" onClick=${() => setGeser(0)}><b>${L.fmtMasehi(tgl)}</b><small>${h}${hariIni ? "" : " · ketuk untuk hari ini"}</small></button>
      <button type="button" aria-label="Hari berikutnya" onClick=${() => setGeser(geser + 1)}><${Icon} n="right" s=${22} /></button></div>
    <ul class="shj-list">${URUTAN.map(k => html`<li class=${hariIni && s.kini === k ? "on" : ""}><span class="shj-ic"><${Icon} n=${IKON[k]} s=${20} /></span><b>${k}</b>${hariIni && s.kini === k ? html`<em>sedang berlangsung</em>` : hariIni && s.nx === k && !s.besok ? html`<em class="nx">berikutnya</em>` : null}<time>${fmtMenit(j[k])}</time></li>`)}</ul>
    ${dariToko() ? html`<a class="shj-adzan" href=${TAUTAN_ADZAN}><${Icon} n="bell" s=${20} /><span><b>Atur adzan</b><small>Berbunyi walau aplikasi ditutup</small></span><${Icon} n="right" s=${18} /></a>` : html`<${TogAdzan} />`}
    <p class="shj-cat"><${Icon} n="check" s=${16} /> Dihitung dengan standar Kemenag RI (Bimas Islam): Subuh −20°, Isya −18°, ihtiyath 2 menit. Hasilnya sama dengan jadwal resmi Kemenag. Bila berbeda dengan masjid setempat, ikuti pengumuman masjid.</p>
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
  const lok = bacaLokasi(), s = statusSholat(lok), sebelum = s.besok || s.nx === "Subuh" ? "Isya" : WAJIB[WAJIB.indexOf(s.nx) - 1];
  const T = L.today(), hj = L.fmtHijriah(T), j = s.jadwal;
  const isi = html`<span class="ks-tgl"><b>${L.fmtMasehi(T)}</b>${hj ? html`<em>${hj}</em>` : null}</span>
    <span class="ks-garis"></span>
    <span class="ks3-utama"><span class="ks3-kiri"><small>Menuju ${s.nx}${s.besok ? " · besok" : ""} · ${namaPendek(lok).split(",")[0]}</small><b>${s.jamNx.replace(":", ".")}<em>${s.zona}</em></b></span>
      <span class="ks3-cd"><small>lagi</small><b><${Mundur} lok=${lok} /></b></span></span>
    <${Jejak} lok=${lok} />
    <span class="ks-bawah"><span>${sebelum} ${fmtMenit(j[sebelum]).replace(":", ".")}</span><span>${diam ? s.nx + " " + s.jamNx.replace(":", ".") : "Jadwal lengkap ›"}</span></span>`;
  return diam ? html`<div class="ks ks3" role="group" aria-label=${`Sholat berikutnya ${s.nx} pukul ${s.jamNx}`}>${isi}</div>`
    : html`<button type="button" class="ks ks3" onClick=${() => nav.go("sholat")} aria-label=${`Sholat berikutnya ${s.nx} pukul ${s.jamNx}. Buka jadwal sholat`}>${isi}</button>`;
}

// ---------- Saat aplikasi terbuka dan masuk waktu sholat: tampilan "Waktu … telah tiba" + bunyi (v5.23) ----------
// Bunyi = nada pengingat lembut (WebAudio), atau adzan bila "Suara adzan" dinyalakan (awalnya mati, aturannya sama dengan aplikasi HP).
// Rekamannya aset_suara/adzan/adzan.mp3 dan adzan_subuh.mp3; pilihannya tidak tampil sebelum kedua berkas itu ada (build.py: __ADZAN__). Disimpan di HP.
const ADA_ADZAN = typeof __ADZAN__ !== "undefined" && __ADZAN__;
export const adzanAktif = () => { try { return localStorage.getItem("mq:adzan") !== "0"; } catch (e) { return true; } };
export const setAdzan = v => { try { localStorage.setItem("mq:adzan", v ? "1" : "0"); } catch (e) { } };
function nada() {
  try { const C = new (window.AudioContext || window.webkitAudioContext)(), t = C.currentTime;
    [[523.25, 0], [659.25, .35], [783.99, .7], [1046.5, 1.05]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.22, t + d + .05); g.gain.exponentialRampToValueAtTime(.001, t + d + 1.6); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + 1.7); });
  } catch (e) { }
}
const suaraAdzan = () => { try { return localStorage.getItem("mq:suara-adzan-web") === "1"; } catch (e) { return false; } };
const setSuaraAdzan = v => { try { localStorage.setItem("mq:suara-adzan-web", v ? "1" : "0"); } catch (e) { } if (!v) hentikanAdzan(); };
let _audio = null;
function hentikanAdzan() { try { _audio && _audio.pause(); } catch (e) { } _audio = null; }
function putarAdzan(k, selesai) {
  hentikanAdzan(); const a = _audio = new Audio(`suara/adzan/${k === "Subuh" ? "adzan_subuh" : "adzan"}.mp3?v=${__SUARAV__}`);
  a.onended = () => selesai && selesai(); return a.play().catch(() => { if (_audio === a) { _audio = null; nada(); } selesai && selesai(); });
}
function bunyikan(k) { if (ADA_ADZAN && suaraAdzan()) putarAdzan(k); else nada(); }
export function PengingatSholat() {
  const [tiba, setTiba] = useState(null);
  useEffect(() => {
    const sudah = new Set();
    const cek = () => {
      const lok = bacaLokasi(), n = dinding(lok.zona), j = jadwalMenit(n.ymd, lok);
      const k = WAJIB.find(x => n.menit >= j[x] && n.menit < j[x] + 2), kunci = k && n.ymd + k;
      if (k && !sudah.has(kunci) && adzanAktif() && !dariToko()) { sudah.add(kunci); setTiba({ k, jam: `${fmtMenit(j[k]).replace(":", ".")} ${zonaNama(lok.zona)}` }); bunyikan(k); }
    };
    cek(); const t = setInterval(cek, 15000); return () => clearInterval(t);
  }, []);
  if (!tiba) return null;
  const tutup = () => { hentikanAdzan(); setTiba(null); };
  return html`<div class="adz" role="alertdialog" aria-label=${"Waktu " + tiba.k + " telah tiba"} onClick=${tutup}>
    <div class="adz-k"><span class="adz-ic"><${Icon} n="moon" s=${30} /></span><small>Telah masuk waktu</small><b>${tiba.k}</b><em>${tiba.jam}</em>
      <p>Mari tunaikan sholat tepat waktu.</p><button type="button" class="adz-b">${ADA_ADZAN && suaraAdzan() ? "Hentikan adzan" : "Tutup"}</button></div></div>`;
}
