// Pengaturan waktu sholat dan Notifikasi waktu sholat (v29.10, permintaan pemilik 2 Jan 2027, acuannya NU Online). Dibuka dari gerigi di Jadwal Sholat.
// Pilihannya di src/sholat_atur.js, disimpan di HP. Rekaman adzan tetap satu untuk semua, dipasang Akun Server (src/adzan.js).
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon, SubHeader, Sheet, Btn } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import { useAdzan, rekamanUntuk, putarAdzan, hentikanAdzan } from "./adzan.js";
import { toast } from "./store.js";
import { statusPush, kirimAturSholat } from "./notif.js";
import { bacaLokasi, simpanLokasi, LokasiSheet, IKON, ketNotif } from "./s_sholat.js";
import { URUTAN, WAJIB, METODE, jadwalMenit, fmtMenit } from "./sholat.js";
import * as L from "./logic.js";
import { aturSholat, simpanAtur, adzanAktif, setAdzan, MATI, NOTIF, ADZAN } from "./sholat_atur.js";

const derajat = (x, [a, b]) => { const d = Math.round(Math.abs(x) * 3600); return `${Math.floor(d / 3600)}°${Math.floor(d / 60) % 60}'${d % 60}" ${x < 0 ? a : b}`; };
const sudut = n => String(n).replace(".", ",");
const Saklar = ({ t, ket, on, ubah, mati }) => html`<label class="sa-br"><span><b>${t}</b>${ket ? html`<small>${ket}</small>` : null}</span><input type="checkbox" role="switch" class="sw" checked=${on} disabled=${mati} onChange=${e => ubah(e.target.checked)} /></label>`;
const Pilih = ({ on, t, ket, ic, onClick }) => html`<button type="button" class=${"sa-br sa-pl" + (on ? " on" : "")} role="radio" aria-checked=${on} onClick=${onClick}>${ic ? html`<${Icon} n=${ic} s=${21} />` : null}<span><b>${t}</b><small>${ket}</small></span>${on ? html`<${Icon} n="check" s=${20} w=${2.6} />` : null}</button>`;

export function SholatAtur() {
  const [, setN] = useState(0), [lembar, setLembar] = useState(false), lok = bacaLokasi(), a = aturSholat(), gps = lok.id === "gps";
  const ubah = d => { simpanAtur(d); setN(n => n + 1); segarkanTampilan(); }, j = jadwalMenit(L.today(), lok);
  return html`<${SubHeader} title="Pengaturan waktu sholat" />
    <div class="wrap sa">
      <h2>Lokasi</h2>
      <section><button type="button" class="sa-br" onClick=${() => setLembar(true)}><span><b>Pilih lokasi</b><small>${lok.nama}</small></span><${Icon} n="right" s=${18} /></button>
        <${Saklar} t="Ikuti lokasi HP" ket=${gps ? "Diperbarui sendiri setiap aplikasi dibuka" : "Berlaku bila memakai lokasi HP. Lokasi yang dipilih sendiri tidak diubah"} on=${gps && a.ikut} mati=${!gps} ubah=${v => ubah({ ikut: v })} /></section>
      <p>Koordinat: ${derajat(lok.lat, ["LS", "LU"])}, ${derajat(lok.lng, ["BB", "BT"])}<br />Ketinggian: sekitar ${Math.round(lok.tinggi == null ? 30 : lok.tinggi)} meter</p>
      <p>Ketinggian diambil otomatis dari kecamatannya dan dipakai untuk menghitung Maghrib. Lokasi tidak dikirim ke server.</p>
      <h2>Perhitungan</h2>
      <section><${Saklar} t="Pengaturan otomatis" ket="Kemenag RI, jadwal resmi Indonesia" on=${a.otomatis} ubah=${v => ubah({ otomatis: v })} /></section>
      ${a.otomatis ? null : html`<section role="radiogroup" aria-label="Cara menghitung">${METODE.map(([k, t, s, i, ket]) => html`<${Pilih} key=${k} on=${a.metode === k} t=${t} ket=${`${ket}. Subuh ${sudut(s)}°, Isya ${sudut(i)}°`} onClick=${() => ubah({ metode: k })} />`)}</section>
        <h2>Koreksi menit</h2>
        <section>${WAJIB.map(k => html`<div class="sa-br sa-kor" key=${k}><span><b>${k}</b><small>${fmtMenit(j[k]).replace(":", ".")}</small></span>
          <button type="button" aria-label=${"Kurangi " + k} disabled=${a.koreksi[k] <= -10} onClick=${() => ubah({ koreksi: { ...a.koreksi, [k]: a.koreksi[k] - 1 } })}>−</button><em>${a.koreksi[k] > 0 ? "+" : a.koreksi[k] < 0 ? "−" : ""}${Math.abs(a.koreksi[k])}</em><button type="button" aria-label=${"Tambah " + k} disabled=${a.koreksi[k] >= 10} onClick=${() => ubah({ koreksi: { ...a.koreksi, [k]: a.koreksi[k] + 1 } })}>+</button></div>`)}</section>
        <p>Koreksi dipakai bila jadwal masjid di tempat Anda sedikit berbeda. Menyalakan lagi Pengaturan otomatis mengembalikan jadwal Kemenag.</p>`}
      <h2>Pemberitahuan</h2>
      <section><button type="button" class="sa-br" onClick=${() => nav.go("sholatNotif")}><${Icon} n="bell" s=${21} /><span><b>Notifikasi waktu sholat</b><small>${ketNotif()}</small></span><${Icon} n="right" s=${18} /></button></section>
      <${LokasiSheet} open=${lembar} onClose=${() => setLembar(false)} lokasi=${lok} onPilih=${l => { simpanLokasi(l); setN(n => n + 1); segarkanTampilan(); }} />
    </div>`;
}

const RUPA = { [MATI]: ["bellOff", "Mati"], [NOTIF]: ["bell", "Notifikasi biasa"], [ADZAN]: ["volume", "Suara adzan"] };
export function SholatNotif() {
  const ada = useAdzan(), [, setN] = useState(0), [k, setK] = useState(""), [main, setMain] = useState(false), a = aturSholat(), nyala = adzanAktif(), st = statusPush(), tamu = !nav.user || nav.user.kind === "tamu";
  useEffect(() => hentikanAdzan, []);
  const segar = () => { setN(n => n + 1); kirimAturSholat(); }, rekam = x => rekamanUntuk(x), diam = () => { hentikanAdzan(); setMain(false); }, tutup = () => { diam(); setK(""); };
  const ket = x => { const v = a.waktu[x], r = rekam(x); return v === ADZAN ? (r ? r.nama || "Suara adzan" : "Notifikasi biasa") : RUPA[v][1]; };
  const dengar = () => { if (main) return diam(); setMain(true); putarAdzan(k, () => setMain(false), () => toast("Rekaman belum bisa diputar. Periksa internet.", "err")); };
  return html`<${SubHeader} title="Notifikasi waktu sholat" />
    <div class="wrap sa">
      <section><${Saklar} t="Pengingat waktu sholat" ket="Menyalakan atau mematikan semuanya" on=${nyala} ubah=${v => { setAdzan(v); if (!v) hentikanAdzan(); segar(); }} />
        <${Saklar} t="15 menit sebelumnya" ket="Untuk lima waktu yang tidak dimatikan" on=${nyala && a.jelang} mati=${!nyala} ubah=${v => { simpanAtur({ jelang: v }); segar(); }} /></section>
      <h2>Tiap waktu</h2>
      <section class=${nyala ? "" : "redup"}>${URUTAN.map(x => { const v = a.waktu[x], bunyi = v === ADZAN && rekam(x); return html`<button type="button" class="sa-br" key=${x} disabled=${!nyala} onClick=${() => setK(x)}><${Icon} n=${IKON[x]} s=${21} /><span><b>${x}</b><small>${ket(x)}</small></span><i class=${v === MATI ? "mati" : ""}><${Icon} n=${v === MATI ? "bellOff" : bunyi ? "volume" : "bell"} s=${21} /></i><${Icon} n="right" s=${18} /></button>`; })}</section>
      ${ada.biasa || ada.subuh ? null : html`<p>Rekaman adzan belum dipasang pondok, jadi untuk sementara yang muncul notifikasi biasa.</p>`}
      <h2>Adzan tidak berbunyi atau terlambat?</h2>
      <section class="sa-bantu">
        <div><b>Aplikasi harus terbuka</b><small>Di web, adzan hanya berbunyi selama MuawanahQu terbuka di layar. Browser tidak mengizinkan suara panjang saat ditutup.</small></div>
        ${tamu ? html`<div><b>Saat web ditutup</b><small>Tamu belum bisa menerima notifikasi waktu sholat saat web ditutup.</small></div>`
      : html`<div><b>Saat web ditutup</b><small>${st === "aktif" ? "Notifikasi tetap masuk dengan jadwal Metro, tanpa suara adzan. Bisa terlambat beberapa menit." : "Yang masuk hanya notifikasi, dan izinnya belum aktif di HP ini."}</small>${st === "aktif" ? null : html`<button type="button" class="link" onClick=${() => nav.go("notifikasi")}>Aktifkan notifikasi</button>`}</div>`}
        <div><b>Periksa suara HP</b><small>Naikkan volume media dan matikan mode senyap. Bila baru dibuka, sentuh layarnya sekali, karena browser menahan suara sebelum layar disentuh.</small></div>
        <div><b>Jadwal berbeda beberapa menit</b><small>Periksa lokasinya.</small><button type="button" class="link" onClick=${() => nav.go("sholatAtur")}>Pengaturan waktu sholat</button></div></section>
      <${Sheet} open=${!!k} title=${k} onClose=${tutup}>${k ? html`<div class="sa sa-lbr" role="radiogroup" aria-label=${"Pemberitahuan " + k}>${[MATI, NOTIF, ...(WAJIB.includes(k) ? [ADZAN] : [])].map(v => html`<${Pilih} key=${v} ic=${RUPA[v][0]} on=${a.waktu[k] === v} t=${RUPA[v][1]} ket=${v === MATI ? "Tidak ada pemberitahuan" : v === NOTIF ? "Tulisan dengan nada pendek" : rekam(k) ? rekam(k).nama || "Rekaman dari pondok" : "Rekaman belum dipasang pondok, sementara memakai notifikasi biasa"} onClick=${() => { simpanAtur({ waktu: { ...a.waktu, [k]: v } }); segar(); }} />`)}</div>
        ${WAJIB.includes(k) && rekam(k) ? html`<div class="mt12"><${Btn} kind="ghost" icon=${main ? "x" : "volume"} onClick=${dengar}>${main ? "Hentikan adzan" : "Dengar adzan"}</${Btn}></div>` : null}` : null}</${Sheet}>
    </div>`;
}
