// Absen guru mapel berbasis lokasi (permintaan pemilik 2 Jan 2027: "cukup lokasi saja, nggak usah foto"). Aturan dan hitungannya: absen_guru_inti.js.
// Tiga layar: absenGuru (guru absen sendiri) · absenGuruRekap (Wadir Kurikulum mencatat, Mudir melihat) · absenGuruAtur (Akun Server: lokasi, jarak, waktu, saklar).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, useApp, Icon, Card, SubHeader, Btn, Empty, Field, Seg, Sheet, Pill, Confirm, Kerangka } from "./ui.js";
import { S, get, put, del, putPasti, toast } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import * as G from "./absen_guru_inti.js";
import { PilihPeriode } from "./laporan_mapel.js";
import { Unduhan } from "./s_rekapmodul.js";

const nmMapel = id => (L.mapelById(id) || { nama: id }).nama;
const useDetik = (ms = 20000) => { const [, f] = useState(0); useEffect(() => { const h = setInterval(() => f(x => x + 1), ms); return () => clearInterval(h); }, []); };
// Titik HP paling teliti dalam beberapa detik; berhenti lebih awal begitu cukup teliti. Posisi lama tidak dipakai.
function titikHp(cukup = 25, tunggu = 12000) {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no({ code: 2 }); let baik = null, galat = null, id = 0, t = 0;
    const selesai = () => { clearTimeout(t); navigator.geolocation.clearWatch(id); baik ? ok(baik) : no(galat || { code: 3 }); };
    id = navigator.geolocation.watchPosition(p => { const x = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy || 9999) }; if (!baik || x.akurasi < baik.akurasi) baik = x; if (baik.akurasi <= cukup) selesai(); },
      e => { galat = e; if (e.code === 1) selesai(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: tunggu });
    t = setTimeout(selesai, tunggu);
  });
}
const galatTitik = e => (e && e.code === 1 ? "Izin lokasi ditolak. Izinkan lokasi untuk MuawanahQu di pengaturan HP atau browser, lalu coba lagi." : "Lokasi belum ditemukan. Nyalakan GPS, lalu coba lagi di tempat yang lebih terbuka.");
const ketCatat = d => (d.cara === "lokasi" ? `Pukul ${G.jamMs(d.ts)}, ${d.lokasi}` : ["Dicatat Wadir Kurikulum", d.pengganti ? `diganti ${L.staffAman(d.pengganti).pendek}` : "", d.ket].filter(Boolean).join(", "));
const ketX = x => (x.d ? ketCatat(x.d) : x.iz ? [x.iz.jenis || "Izin", x.iz.pengganti ? `diganti ${L.staffAman(x.iz.pengganti).pendek}` : ""].filter(Boolean).join(", ") : x.k === "A" ? "Tidak ada absen" : "");
const PilX = ({ x }) => (G.STATUS[x.k] ? html`<${Pill} t=${G.STATUS[x.k][0]} tone=${G.STATUS[x.k][1]} />` : x.k ? html`<${Pill} t=${x.k === "buka" ? "Belum absen" : "Belum waktunya"} tone=${x.k === "buka" ? "gold" : "muted"} />` : null);

// ---------- guru ----------
function AbsenSatu({ j, tgl, x }) {
  const [sibuk, setSibuk] = useState(false), [pesan, setPesan] = useState(""), a = G.atur(), w = G.waktuAbsen(j, tgl, a);
  const absen = async () => {
    setPesan(""); setSibuk(true);
    try {
      const p = await titikHp(), lk = G.terdekat(p, a), kini = Math.round(L.kini());
      if (!lk) return setPesan("Lokasi pondok belum diatur. Hubungi Tim IT Pondok.");
      if (p.akurasi > Math.max(100, lk.jarak)) return setPesan(`Lokasi HP belum tepat, bisa meleset ${G.teksJarak(p.akurasi)}. Nyalakan GPS dan lokasi akurat, lalu coba lagi di dekat jendela atau di luar ruangan. Absen dari komputer biasanya tidak bisa.`);
      if (!lk.dalam) return setPesan(`Anda ${G.teksJarak(lk.m)} dari ${lk.nama}. Absen hanya bisa dalam jarak ${G.teksJarak(lk.jarak)} dari ${G.lokasiSemua(a).filter(G.adaTitik).map(y => y.nama).join(" atau ")}.`);
      if (kini >= w.tutup) return setPesan("Jam pelajarannya sudah selesai. Hubungi Wadir Kurikulum untuk dicatatkan.");
      const r = await putPasti("absenGuru", G.idAbsen(j, tgl), { bulan: tgl.slice(0, 7), tanggal: tgl, jadwal: j.id, guru: me().id, kelas: j.kelas, mapel: j.mapel, mulai: j.mulai, selesai: j.selesai, status: G.statusJam(j, tgl, kini, a), ts: kini, cara: "lokasi", lokasi: lk.nama, jarak: lk.m, akurasi: p.akurasi });
      if (r === "ok") toast("Absen tercatat"); else setPesan(r === "lama" ? "Absen belum sampai ke server. Periksa internet. Bila statusnya belum berubah, tekan Absen sekali lagi." : "Absen ditolak server. Muat ulang aplikasi lalu coba lagi. Bila tetap ditolak, hubungi Wadir Kurikulum.");
    } catch (e) { setPesan(galatTitik(e)); } finally { setSibuk(false); }
  };
  return html`<div class="ag-kini"><div class="ag-kini-h"><span><b>${nmMapel(j.mapel)}, kelas ${j.kelas}</b><small>${j.mulai} sampai ${j.selesai}</small></span>${x.k === "buka" ? null : html`<${PilX} x=${x} />`}</div>
    ${x.k === "buka" ? html`<${Btn} icon="pin" disabled=${sibuk} onClick=${absen}>${sibuk ? "Mencari lokasi…" : "Absen sekarang"}</${Btn}><p class="lm-ket">${L.kini() < w.telat ? `Tepat waktu sampai pukul ${G.jamMs(w.telat - 60000)}.` : "Sudah lewat batas, akan tercatat terlambat."}</p>`
      : x.k === "nanti" ? html`<p class="lm-ket">Absen dibuka pukul ${G.jamMs(w.buka)}.</p>` : x.k === "A" ? html`<p class="lm-ket">Waktunya sudah lewat. Bila Anda mengajar, hubungi Wadir Kurikulum untuk dicatatkan.</p>` : ketX(x) ? html`<p class="lm-ket">${ketX(x)}</p>` : null}
    ${pesan ? html`<p class="ag-pesan" role="alert">${pesan}</p>` : null}</div>`;
}
const Hitungan = ({ r }) => html`<${Card} cls="lm-angka ag-angka">${[[r.hadir, "hadir"], [r.T, "terlambat"], [r.izin, "izin"], [r.A, "tidak hadir"]].map(([v, t]) => html`<div key=${t}><b>${v}</b><small>${t}</small></div>`)}</${Card}>`;
const Riwayat = ({ l, pilih }) => l.map(({ j, t, x }) => { const isi = html`<span><b>${L.fmtTgl(t, false)}</b><small>${nmMapel(j.mapel)} ${j.kelas}, ${j.mulai}</small>${ketX(x) ? html`<small>${ketX(x)}</small>` : null}</span><${PilX} x=${x} />`;
  return pilih ? html`<button type="button" class="lm-r" key=${t + j.id} onClick=${() => pilih({ j, t, x })}>${isi}</button>` : html`<div class="lm-r" key=${t + j.id}>${isi}</div>`; });
export function AbsenGuru() {
  useApp(); useDetik();
  const m = me(), tgl = L.today(), nyala = G.aktif(), siap = G.dengarSaya(m.id), saya = j => j.guru === m.id, slots = G.pelajaranHari(tgl, saya);
  const [pil, setPil] = useState({ jenis: "bulanan", ref: tgl }), rg = L.periodeRange(pil.jenis, pil.ref), r = siap ? G.rekap(rg, saya)[0] : null;
  return html`<${SubHeader} title="Absen Guru" sub=${m.pendek} /><div class="wrap lm">
    <${Card} title=${`Hari ini, ${L.hariIni()}`}>${!S.ready || !siap ? html`<${Kerangka} n=${2} />` : !nyala ? html`<p class="lm-ket">Absen guru belum dinyalakan.</p>` : slots.length ? slots.map(j => html`<${AbsenSatu} key=${j.id} j=${j} tgl=${tgl} x=${G.keadaan(j, tgl)} />`) : html`<p class="lm-ket">Tidak ada jadwal mengajar hari ini.</p>`}</${Card}>
    <${PilihPeriode} pil=${pil} onPilih=${setPil} />
    ${r ? html`<${Hitungan} r=${r} /><${Card} title="Riwayat"><${Riwayat} l=${r.l} /></${Card}>` : html`<${Card}><${Empty} t="Belum ada absen pada waktu ini." icon="calendar" /></${Card}>`}</div>`;
}

// ---------- Wadir Kurikulum dan Mudir ----------
function LembarCatat({ o, onClose }) {
  const { j, t, x } = o, d = x.d, g = L.staffAman(j.guru), [f, setF] = useState({ status: G.STATUS[x.k] ? x.k : "H", pengganti: (d && d.pengganti) || (x.iz && x.iz.pengganti) || "", ket: (d && d.ket) || "" }), [sibuk, setSibuk] = useState(false), id = G.idAbsen(j, t);
  const simpan = async () => { setSibuk(true); const ok = await put("absenGuru", id, { bulan: t.slice(0, 7), tanggal: t, jadwal: j.id, guru: j.guru, kelas: j.kelas, mapel: j.mapel, mulai: j.mulai, selesai: j.selesai, status: f.status, ts: Math.round(L.kini()), cara: "catat", oleh: me().id, ...(f.ket.trim() ? { ket: f.ket.trim().slice(0, 200) } : {}), ...(f.status === "G" && f.pengganti ? { pengganti: f.pengganti } : {}) }); setSibuk(false); if (ok) { toast("Absen dicatat"); onClose(); } };
  const hapus = async () => { setSibuk(true); const ok = await del("absenGuru", id); setSibuk(false); if (ok) { toast("Catatan dihapus"); onClose(); } };
  const guru = L.staffAktif().filter(s => s.id !== j.guru && (s.roles || []).some(r => !["server", "admin", "yayasan"].includes(r))).sort((a, b) => a.nama.localeCompare(b.nama));
  return html`<${Sheet} open=${true} title=${`Catat absen ${g.pendek}`} onClose=${onClose}><p class="small" style="margin-top:0">${nmMapel(j.mapel)} kelas ${j.kelas}, ${L.fmtTgl(t)}, ${L.teksJam(j)}.${d && d.cara === "lokasi" ? ` Guru sudah absen sendiri pukul ${G.jamMs(d.ts)} di ${d.lokasi}, ${G.teksJarak(d.jarak)} dari titiknya. Catatan Anda menggantikannya.` : ""}</p>
    <div class="lbr-pil ag-pil">${Object.entries(G.STATUS).map(([k, [n]]) => html`<button type="button" key=${k} class=${f.status === k ? "on" : ""} aria-pressed=${f.status === k} onClick=${() => setF({ ...f, status: k })}>${n}</button>`)}</div>
    ${f.status === "G" ? html`<${Field} label="Digantikan oleh"><select class="in" value=${f.pengganti} onChange=${e => setF({ ...f, pengganti: e.target.value })}><option value="">Pilih ustadz</option>${guru.map(s => html`<option value=${s.id}>${s.nama}</option>`)}</select></${Field}>` : null}
    <${Field} label="Keterangan (boleh kosong)"><input class="in" maxlength="200" value=${f.ket} placeholder="GPS HP bermasalah" onInput=${e => setF({ ...f, ket: e.target.value })} /></${Field}>
    <div class="btn-row">${d && d.cara === "catat" ? html`<${Btn} kind="ghost" disabled=${sibuk} onClick=${hapus}>Hapus catatan</${Btn}>` : null}<${Btn} disabled=${sibuk || (f.status === "G" && !f.pengganti)} onClick=${simpan}>Simpan</${Btn}></div></${Sheet}>`;
}
const saringSaya = () => { const m = me(); if ((m.roles || []).includes("wadir_kurikulum")) return null; const p = L.mudirPondok(m) || []; return p.length === 1 ? j => p.includes(L.pondokKelas(j.kelas)) : null; };
const tabelRekap = l => ({ catatan: "Hadir mencakup yang terlambat. Persen hadir = hadir dibagi seluruh jam pelajaran yang sudah lewat sejak absen guru dinyalakan.",
  bagian: [{ judul: "Per guru", kol: ["Guru", "Jam pelajaran", "Hadir", "Terlambat", "Izin atau digantikan", "Tidak hadir", "Persen hadir"], rows: l.map(r => [L.staffAman(r.guru).nama, r.n, r.hadir, r.T, r.izin, r.A, r.pct + "%"]) },
    { judul: "Rincian", kol: ["Tanggal", "Guru", "Mapel", "Kelas", "Jam", "Status", "Keterangan"], rows: l.flatMap(r => r.l.map(({ j, t, x }) => [t, L.staffAman(j.guru).nama, nmMapel(j.mapel), j.kelas, L.teksJam(j), G.STATUS[x.k][0], ketX(x)])).sort((a, b) => a[0].localeCompare(b[0]) || a[4].localeCompare(b[4])) }] });
function HariIniGuru({ saring, pilih }) {
  const kini = L.today(), [t, setT] = useState(kini), siap = G.dengarRentang({ dari: t, sampai: t }), l = G.pelajaranHari(t, saring).map(j => ({ j, t, x: G.keadaan(j, t) })), lk = L.liburKbm(t);
  return html`<div class="ag-tgl"><button type="button" aria-label="Hari sebelumnya" onClick=${() => setT(L.addDays(t, -1))}><${Icon} n="left" s=${20} /></button><b>${L.fmtTgl(t)}</b><button type="button" aria-label="Hari berikutnya" disabled=${t >= kini} onClick=${() => setT(L.addDays(t, 1))}><${Icon} n="right" s=${20} /></button></div>
    <${Card}>${!siap ? html`<${Kerangka} n=${4} />` : l.length ? l.map(o => { const isi = html`<span><b>${L.staffAman(o.j.guru).pendek}</b><small>${nmMapel(o.j.mapel)} ${o.j.kelas}, ${L.teksJam(o.j)}</small>${ketX(o.x) ? html`<small>${ketX(o.x)}</small>` : null}</span><${PilX} x=${o.x} />`;
      return pilih ? html`<button type="button" class="lm-r" key=${o.j.id} onClick=${() => pilih(o)}>${isi}</button>` : html`<div class="lm-r" key=${o.j.id}>${isi}</div>`; }) : html`<${Empty} t=${lk ? `${lk.nama || "Libur"}. Tidak ada pelajaran.` : "Tidak ada pelajaran pada hari ini."} icon="calendar" />`}</${Card}>`;
}
function RekapGuru({ saring, pilih }) {
  const [pil, setPil] = useState({ jenis: "bulanan", ref: L.today() }), [buka, setBuka] = useState(""), rg = L.periodeRange(pil.jenis, pil.ref), siap = G.dengarRentang(rg), l = siap ? G.rekap(rg, saring) : [];
  return html`<${PilihPeriode} pil=${pil} onPilih=${setPil} />
    ${!siap ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : !l.length ? html`<${Card}><${Empty} t="Belum ada absen guru pada waktu ini." icon="calendar" /></${Card}>` : html`<${Card} title=${`${l.length} guru`}>${l.map(r => html`<div key=${r.guru}><button type="button" class="lm-r" aria-expanded=${buka === r.guru} onClick=${() => setBuka(buka === r.guru ? "" : r.guru)}>
        <span><b>${L.staffAman(r.guru).nama}</b><small>Hadir ${r.hadir} dari ${r.n} jam pelajaran${r.T ? `, terlambat ${r.T}` : ""}${r.izin ? `, izin ${r.izin}` : ""}${r.A ? `, tidak hadir ${r.A}` : ""}</small></span><em class="ag-pct">${r.pct}%</em><${Icon} n=${buka === r.guru ? "up" : "down"} s=${18} /></button>
        ${buka === r.guru ? html`<div class="ag-rinci"><${Riwayat} l=${r.l} pilih=${pilih} /></div>` : null}</div>`)}</${Card}>
      <${Unduhan} judul="Absen Guru" rg=${rg} tabel=${() => tabelRekap(l)} ttd="mapel" />`}`;
}
export function AbsenGuruRekap() {
  useApp(); useDetik(30000);
  const m = me(), [tab, setTab] = useState("hari"), [pilih, setPilih] = useState(null), catat = G.bolehCatat(m), saring = saringSaya();
  if (!G.pengawas(m)) return html`<${SubHeader} title="Absen Guru" /><div class="wrap"><${Card}><${Empty} t="Halaman ini untuk Wadir Kurikulum dan Mudir." icon="lock" /></${Card}></div>`;
  return html`<${SubHeader} title="Absen Guru" sub=${catat ? "Ketuk pelajaran untuk mencatatkan" : "Kehadiran guru mapel"}><${Seg} items=${[["hari", "Per hari"], ["rekap", "Rekap"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap lm">${G.aktif() ? null : html`<div class="note"><${Icon} n="info" s=${18} /><span>Absen guru belum dinyalakan. Lokasi dan saklarnya diatur Akun Server.</span></div>`}
      ${tab === "hari" ? html`<${HariIniGuru} saring=${saring} pilih=${catat ? setPilih : null} />` : html`<${RekapGuru} saring=${saring} pilih=${catat ? setPilih : null} />`}</div>
    ${pilih ? html`<${LembarCatat} o=${pilih} onClose=${() => setPilih(null)} />` : null}`;
}

// ---------- Akun Server ----------
const simpanAtur = ubah => put("absenGuruAtur", "atur", (({ id, ...a }) => ({ ...a, ...ubah, oleh: me().id, ts: Math.round(L.kini()) }))(G.atur()));
const angka = (v, min, max) => { const n = Number(String(v).trim()); return String(v).trim() !== "" && Number.isInteger(n) && n >= min && n <= max ? n : null; };
const petaUrl = x => `https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lng}`;
function LembarLokasi({ x, onClose }) {
  const [f, setF] = useState({ nama: x.nama || "", jarak: String(x.jarak || 100), titik: G.adaTitik(x) ? `${x.lat}, ${x.lng}` : "" }), [sibuk, setSibuk] = useState(false), [ket, setKet] = useState(""), [tanya, setTanya] = useState(false);
  const t = G.bacaTitik(f.titik), jr = angka(f.jarak, 20, 5000), sah = f.nama.trim() && jr && (t || !f.titik.trim());
  const sini = async () => { setSibuk(true); setKet(""); try { const p = await titikHp(10, 15000); setF(y => ({ ...y, titik: `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` })); setKet(`Titik terisi, ketelitian sekitar ${G.teksJarak(p.akurasi)}.${p.akurasi > 30 ? " Kurang teliti. Coba lagi di luar ruangan supaya titiknya tepat." : ""}`); } catch (e) { setKet(galatTitik(e)); } setSibuk(false); };
  const simpan = async () => { setSibuk(true); const a = G.atur(), { id, ...lama } = x, { lat, lng, ...sisa } = lama, ok = await simpanAtur({ lokasi: { ...a.lokasi, [id]: { ...sisa, nama: f.nama.trim().slice(0, 60), jarak: jr, ...(t || {}) } } }); setSibuk(false); if (ok) { toast("Lokasi disimpan"); onClose(); } };
  const hapus = async () => { setTanya(false); const a = G.atur(), l = { ...a.lokasi }; delete l[x.id]; if (await simpanAtur({ lokasi: l })) { toast("Lokasi dihapus"); onClose(); } };
  const terakhir = G.atur().aktif && G.adaTitik(x) && G.lokasiSemua().filter(G.adaTitik).length === 1;
  return html`<${Sheet} open=${true} title=${x.nama || "Lokasi baru"} onClose=${onClose}>
    <${Field} label="Nama lokasi"><input class="in" maxlength="60" value=${f.nama} placeholder="Pondok 29" onInput=${e => setF({ ...f, nama: e.target.value })} /></${Field}>
    <${Btn} icon="pin" kind="outline" disabled=${sibuk} onClick=${sini}>${sibuk ? "Mohon tunggu…" : "Pakai lokasi saya sekarang"}</${Btn}>
    <p class="lm-ket">Tekan saat Anda berdiri di tengah pondok. Atau tempel koordinat dari Google Maps: tekan lama titik pondoknya, lalu salin angkanya.</p>
    <${Field} label="Titik lokasi"><input class="in" value=${f.titik} autocomplete="off" placeholder="-5.123456, 105.123456" onInput=${e => setF({ ...f, titik: e.target.value })} /></${Field}>
    ${f.titik.trim() && !t ? html`<p class="jd-galat" role="alert">Titik belum terbaca. Tulis dua angka, misalnya -5.123456, 105.123456. Tautan pendek Google Maps tidak bisa dibaca.</p>` : null}
    ${ket ? html`<p class="lm-ket" role="status">${ket}</p>` : null}
    ${t ? html`<a class="link ag-peta" href=${petaUrl(t)} target="_blank" rel="noopener">Periksa titiknya di Google Maps</a>` : null}
    <${Field} label="Jarak yang diizinkan (meter)"><input class="in" inputmode="numeric" value=${f.jarak} onInput=${e => setF({ ...f, jarak: e.target.value })} /></${Field}>
    ${jr ? null : html`<p class="jd-galat" role="alert">Isi angka 20 sampai 5000.</p>`}
    ${terakhir ? html`<p class="lm-ket">Ini satu-satunya lokasi yang terisi. Matikan absen dulu sebelum mengosongkan atau menghapusnya.</p>` : null}
    <div class="btn-row">${G.atur().lokasi[x.id] && !terakhir ? html`<${Btn} kind="ghost" disabled=${sibuk} onClick=${() => setTanya(true)}>Hapus</${Btn}>` : null}<${Btn} disabled=${!sah || sibuk || (terakhir && !t)} onClick=${simpan}>Simpan</${Btn}></div>
    <${Confirm} open=${tanya} danger title="Hapus lokasi ini?" text="Guru tidak bisa absen dari lokasi ini lagi. Absen yang sudah tercatat tidak berubah." yes="Hapus" onYes=${hapus} onNo=${() => setTanya(false)} /></${Sheet}>`;
}
export function AbsenGuruAtur() {
  useApp();
  const a = G.atur(), l = G.lokasiSemua(a), ada = l.some(G.adaTitik), [ed, setEd] = useState(null), [tanya, setTanya] = useState(false), [w, setW] = useState(null), j = L.jadwalAll(), nyala = G.aktif();
  const v = w || { buka: String(a.buka), telat: String(a.telat) }, b = angka(v.buka, 0, 120), t = angka(v.telat, 0, 120);
  const ubahSaklar = async () => { setTanya(false); const ms = Math.round(L.kini()); if (await simpanAtur({ aktif: !a.aktif, masa: G.masaBaru(a.masa, !a.aktif, ms) })) toast(a.aktif ? "Absen guru dimatikan" : "Absen guru dinyalakan"); };
  const simpanWaktu = async () => { if (await simpanAtur({ buka: b, telat: t })) { setW(null); toast("Waktu absen disimpan"); } };
  return html`<${SubHeader} title="Absen Guru" sub="Lokasi dan waktu absen guru mapel" /><div class="wrap lm">
    <${Card}><label class="alm-umum ag-saklar"><input type="checkbox" class="sw" checked=${nyala} disabled=${!ada} onClick=${e => { e.preventDefault(); setTanya(true); }} /><span>${nyala ? "Absen guru menyala" : "Absen guru mati"}<small>${nyala ? "Guru mapel absen dari HP setiap jam pelajarannya." : ada ? "Nyalakan sesudah jadwal yang baru selesai dimasukkan Wadir Kurikulum." : "Isi dulu titik lokasi pondok di bawah."}</small></span></label></${Card}>
    <${Card} title="Lokasi absen">${l.map(x => html`<button type="button" class="lm-b" key=${x.id} onClick=${() => setEd(x)}><span><b>${x.nama}</b><small>${G.adaTitik(x) ? `Dalam jarak ${G.teksJarak(x.jarak)} dari titiknya` : "Titik belum diisi"}</small></span><${Pill} t=${G.adaTitik(x) ? "Terisi" : "Belum"} tone=${G.adaTitik(x) ? "green" : "gold"} /><${Icon} n="right" s=${18} /></button>`)}
      <button type="button" class="lm-semua" onClick=${() => setEd({ id: "l" + Date.now().toString(36), nama: "", jarak: 100, urut: l.reduce((n, x) => Math.max(n, x.urut || 0), 0) + 1 })}>Tambah lokasi</button><p class="lm-ket">Guru bebas absen di lokasi mana pun yang terisi. Nama lokasinya ikut tercatat.</p></${Card}>
    <${Card} title="Waktu absen"><${Field} label="Dibuka berapa menit sebelum pelajaran"><input class="in" inputmode="numeric" value=${v.buka} onInput=${e => setW({ ...v, buka: e.target.value })} /></${Field}>
      <${Field} label="Terlambat bila lewat berapa menit sesudah masuk"><input class="in" inputmode="numeric" value=${v.telat} onInput=${e => setW({ ...v, telat: e.target.value })} /></${Field}>
      ${b == null || t == null ? html`<p class="jd-galat" role="alert">Isi angka 0 sampai 120.</p>` : null}<${Btn} disabled=${!w || b == null || t == null} onClick=${simpanWaktu}>Simpan waktu</${Btn}>
      <p class="lm-ket">Contoh: masuk 07.30, absen dibuka 15 menit sebelumnya dengan batas 15 menit, jadi bisa absen mulai 07.15 dan terlambat mulai 07.46. Yang sudah tercatat tidak berubah.</p></${Card}>
    ${ed ? html`<${LembarLokasi} x=${ed} onClose=${() => setEd(null)} />` : null}
    <${Confirm} open=${tanya} danger=${nyala} title=${nyala ? "Matikan absen guru?" : "Nyalakan absen guru?"} text=${nyala ? "Guru tidak bisa absen sampai dinyalakan lagi. Catatan yang sudah ada tetap tersimpan." : `Jadwal sekarang berisi ${j.length} pelajaran sepekan untuk ${new Set(j.map(x => x.guru)).size} guru. Pastikan itu jadwal yang baru. Sejak dinyalakan, pelajaran tanpa absen tercatat tidak hadir.`} yes=${nyala ? "Matikan" : "Nyalakan"} onYes=${ubahSaklar} onNo=${() => setTanya(false)} /></div>`;
}
