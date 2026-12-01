import { useMemo, useState } from "preact/hooks";
import { html, Btn, Icon, nav, Sheet, SubHeader } from "./ui.js";
import { toast } from "./store.js";

const SIMPANAN = "muawanahqu:lokasi-sholat:v1";
const KOTA = [
  { id: "metro", nama: "Metro, Lampung", lat: -5.1131, lng: 105.3067, zona: 7 },
  { id: "bandar-lampung", nama: "Bandar Lampung", lat: -5.3971, lng: 105.2668, zona: 7 },
  { id: "jakarta", nama: "Jakarta", lat: -6.1862, lng: 106.8349, zona: 7 },
  { id: "yogyakarta", nama: "Yogyakarta", lat: -7.7956, lng: 110.3695, zona: 7 },
  { id: "surabaya", nama: "Surabaya", lat: -7.2575, lng: 112.7521, zona: 7 },
  { id: "denpasar", nama: "Denpasar", lat: -8.6705, lng: 115.2126, zona: 8 },
  { id: "makassar", nama: "Makassar", lat: -5.1477, lng: 119.4327, zona: 8 },
  { id: "jayapura", nama: "Jayapura", lat: -2.5337, lng: 140.7181, zona: 9 }
];
const LABEL = [
  ["Imsak", "moon"], ["Subuh", "moon"], ["Terbit", "sun"], ["Dhuha", "sun"],
  ["Zuhur", "sun"], ["Asar", "clock"], ["Maghrib", "sun"], ["Isya", "moon"]
];
const rad = n => n * Math.PI / 180;
const deg = n => n * 180 / Math.PI;
const batasi = n => Math.max(-1, Math.min(1, n));
const tambah = (angka, menit) => (angka + menit / 60 + 24) % 24;
const jam = n => {
  let m = Math.round(((n % 24) + 24) % 24 * 60);
  return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
};
const geserHari = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const bacaLokasi = () => {
  try {
    const data = JSON.parse(localStorage.getItem(SIMPANAN) || "null");
    if (data && Number.isFinite(data.lat) && Number.isFinite(data.lng)) return data;
  } catch (_) {}
  return KOTA[0];
};
const simpanLokasi = lokasi => { try { localStorage.setItem(SIMPANAN, JSON.stringify(lokasi)); } catch (_) {} };

function parameterMatahari(tanggal) {
  const awal = Date.UTC(tanggal.getFullYear(), 0, 0);
  const nomorHari = Math.floor((Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) - awal) / 86400000);
  const g = rad(357.529 + .98560028 * nomorHari);
  const q = 280.459 + .98564736 * nomorHari;
  const L = rad(q + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g));
  const e = rad(23.439 - .00000036 * nomorHari);
  const deklinasi = Math.asin(Math.sin(e) * Math.sin(L));
  const y = Math.tan(e / 2) ** 2;
  const persamaan = 4 * deg(y * Math.sin(2 * rad(q)) - 2 * .0167 * Math.sin(g) + 4 * .0167 * y * Math.sin(g) * Math.cos(2 * rad(q)) - .5 * y * y * Math.sin(4 * rad(q)) - 1.25 * .0167 * .0167 * Math.sin(2 * g));
  return { deklinasi, persamaan };
}
function sudutWaktu(tinggi, lat, deklinasi) {
  const nilai = (Math.sin(rad(tinggi)) - Math.sin(rad(lat)) * Math.sin(deklinasi)) / (Math.cos(rad(lat)) * Math.cos(deklinasi));
  return deg(Math.acos(batasi(nilai))) / 15;
}
export function hitungJadwalSholat(tanggal, lokasi) {
  const { deklinasi, persamaan } = parameterMatahari(tanggal);
  const tengah = (720 - 4 * lokasi.lng - persamaan + lokasi.zona * 60) / 60;
  const terbit = tengah - sudutWaktu(-.833, lokasi.lat, deklinasi);
  const tenggelam = tengah + sudutWaktu(-.833, lokasi.lat, deklinasi);
  const subuh = tengah - sudutWaktu(-20, lokasi.lat, deklinasi);
  const isya = tengah + sudutWaktu(-18, lokasi.lat, deklinasi);
  const dhuha = tengah - sudutWaktu(4.5, lokasi.lat, deklinasi);
  const sudutAsar = -deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(lokasi.lat) - deklinasi)))));
  const asar = tengah + sudutWaktu(sudutAsar, lokasi.lat, deklinasi);
  const subuhIhtiyat = tambah(subuh, 2);
  return {
    Imsak: jam(tambah(subuhIhtiyat, -10)), Subuh: jam(subuhIhtiyat), Terbit: jam(tambah(terbit, -2)),
    Dhuha: jam(tambah(dhuha, 2)), Zuhur: jam(tambah(tengah, 2)), Asar: jam(tambah(asar, 2)),
    Maghrib: jam(tambah(tenggelam, 2)), Isya: jam(tambah(isya, 2))
  };
}
function formatTanggal(tanggal, lokasi) {
  const zona = "Asia/" + (lokasi.zona === 9 ? "Jayapura" : lokasi.zona === 8 ? "Makassar" : "Jakarta");
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zona }).format(tanggal);
}
function berikutnya(jadwal, tanggal) {
  const sekarang = new Date();
  const sama = sekarang.toDateString() === tanggal.toDateString();
  if (!sama) return null;
  const saatIni = sekarang.getHours() * 60 + sekarang.getMinutes();
  return LABEL.find(([nama]) => { const [h, m] = jadwal[nama].split(":").map(Number); return h * 60 + m > saatIni; }) || null;
}
function LokasiSheet({ open, onClose, lokasi, onPilih }) {
  const [pilihan, setPilihan] = useState(lokasi.id || "metro");
  const pilihKota = () => {
    const kota = KOTA.find(x => x.id === pilihan) || KOTA[0];
    onPilih(kota); onClose();
  };
  const pakaiPerangkat = () => {
    if (!navigator.geolocation) { toast("Lokasi perangkat belum didukung.", "err"); return; }
    navigator.geolocation.getCurrentPosition(
      p => { onPilih({ id: "perangkat", nama: "Lokasi perangkat", lat: p.coords.latitude, lng: p.coords.longitude, zona: Math.max(7, Math.min(9, Math.round(p.coords.longitude / 15))) }); onClose(); toast("Lokasi perangkat digunakan."); },
      () => toast("Lokasi belum dapat diakses. Pilih kota secara manual.", "err"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 3600000 }
    );
  };
  return html`<${Sheet} open=${open} onClose=${onClose} title="Pilih lokasi">
    <p class="sh-sheet-copy">Jadwal dihitung di perangkat Anda. Lokasi ini tidak dikirim ke server.</p>
    <${Btn} kind="secondary" onClick=${pakaiPerangkat}><${Icon} n="globe" s=${18} /> Gunakan lokasi perangkat</${Btn}>
    <div class="sh-pilih-kota"><label for="sh-kota">Atau pilih kota</label><select id="sh-kota" value=${pilihan} onChange=${e => setPilihan(e.target.value)}>${KOTA.map(k => html`<option value=${k.id}>${k.nama}</option>`)}</select></div>
    <${Btn} kind="primary" onClick=${pilihKota}>Simpan lokasi</${Btn}>
  </${Sheet}>`;
}
export function JadwalSholat() {
  const [lokasi, setLokasi] = useState(bacaLokasi);
  const [tanggal, setTanggal] = useState(new Date());
  const [pilihLokasi, setPilihLokasi] = useState(false);
  const jadwal = useMemo(() => hitungJadwalSholat(tanggal, lokasi), [tanggal, lokasi]);
  const sesudah = berikutnya(jadwal, tanggal);
  const gantiLokasi = data => { simpanLokasi(data); setLokasi(data); };
  return html`<div class="sholat-screen">
    <${SubHeader} title="Jadwal Sholat" sub=${formatTanggal(tanggal, lokasi)} right=${html`<button class="sh-ganti" type="button" onClick=${() => setPilihLokasi(true)}>Ganti lokasi</button>`} />
    <main class="wrap sh-wrap">
      <button class="sh-lokasi" type="button" onClick=${() => setPilihLokasi(true)}><span><${Icon} n="globe" s=${18} /></span><div><small>Lokasi perhitungan</small><b>${lokasi.nama}</b></div><${Icon} n="right" s=${18} c="#759085" /></button>
      <section class="sh-hero">
        <span class="sh-hero-mark"><${Icon} n="moon" s=${26} /></span>
        <p>${sesudah ? "Sholat berikutnya" : "Jadwal sholat"}</p>
        <h2>${sesudah || "Hari yang dipilih"}</h2>
        <strong>${sesudah ? jadwal[sesudah] : formatTanggal(tanggal, lokasi)}</strong>
        <small>${sesudah ? "Siapkan diri untuk beribadah" : "Pilih tanggal lain untuk melihat jadwal"}</small>
      </section>
      <div class="sh-date-nav"><button type="button" aria-label="Hari sebelumnya" onClick=${() => setTanggal(geserHari(tanggal, -1))}><${Icon} n="left" s=${20} /></button><button type="button" onClick=${() => setTanggal(new Date())}>Hari ini</button><button type="button" aria-label="Hari berikutnya" onClick=${() => setTanggal(geserHari(tanggal, 1))}><${Icon} n="right" s=${20} /></button></div>
      <section class="sh-card" aria-label="Daftar waktu sholat">${LABEL.map(([nama, ikon]) => html`<div class=${"sh-row " + (sesudah === nama ? "next" : "")}><span class="sh-row-icon"><${Icon} n=${ikon} s=${19} /></span><b>${nama}</b><time>${jadwal[nama]}</time>${sesudah === nama ? html`<small>Berikutnya</small>` : null}</div>`)}</section>
      <p class="sh-source"><${Icon} n="alert" s=${16} /> Perhitungan lokal memakai parameter Kemenag. Sesuaikan dengan pengumuman masjid setempat.</p>
    </main>
    <${LokasiSheet} open=${pilihLokasi} onClose=${() => setPilihLokasi(false)} lokasi=${lokasi} onPilih=${gantiLokasi} />
  </div>`;
}
