// v9.48 Pantauan Aplikasi (Akun Server): siapa yang aktif (sekarang dan per jangka waktu), galat di HP pengguna, dan biaya per bulan.
// Sumber: src/pakai.js (mk_hadir, mk_pakai), src/galat.js, dan tools/pantau/biaya.mjs (mk_biaya, ditulis server).
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Seg, Card, Btn, Empty, Kerangka, SearchBox } from "./ui.js";
import { S, toast } from "./store.js";
import * as L from "./logic.js";
import { ymdWib, kini } from "./waktu.js";
import { LaporanGalat } from "./galat.js";
import { BANTUAN_LAYAR } from "./bantuan_layar.js";
import { dengarTerbaru, cariDoc } from "./cloud.js";
import { LK_HADIR, LK_PAKAI, BASI } from "./pakai.js";
import { JATAH, KURS, rupiahAI, rupiahDB } from "./harga.js";

const MULAI = "2026-12-23"; // hari pertama pemakaian dicatat
const angka = n => Math.round(n).toLocaleString("id-ID"), rp = n => "Rp" + angka(n), besar = n => n >= 1e6 ? (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " juta" : n >= 1e4 ? angka(n / 1e3) + " ribu" : angka(n);
const lama = d => d < 60 ? "kurang dari 1 menit" : d < 3600 ? `${Math.round(d / 60)} menit` : `${Math.floor(d / 3600)} jam ${Math.round(d % 3600 / 60) || ""}${Math.round(d % 3600 / 60) ? " menit" : ""}`.trim();
const JENIS = { staff: "Ustadz", wali: "Wali santri", tamu: "Tamu" }, BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], namaBln = b => `${BULAN[+b.slice(5) - 1]} ${b.slice(0, 4)}`;
const lokal = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } };

// semua catatan pemakaian pada bulan-bulan itu; disimpan 5 menit agar pindah tab tidak membaca ulang database
const _isi = {};
async function bacaPakai(bln) {
  if (!S.cloud) return Object.entries(lokal(LK_PAKAI, {})).map(([id, x]) => ({ id, ...x })).filter(x => bln.includes(x.bln));
  const perlu = bln.filter(b => !_isi[b] || Date.now() - _isi[b].t > 5 * 60e3);
  if (perlu.length) { const l = await cariDoc("pakai", [["bln", "in", perlu]]); perlu.forEach(b => { _isi[b] = { t: Date.now(), l: l.filter(x => x.bln === b) }; }); }
  return bln.flatMap(b => _isi[b].l);
}
function usePakai(bln) {
  const siap = () => S.cloud && bln.every(b => _isi[b] && Date.now() - _isi[b].t < 5 * 60e3) ? bln.flatMap(b => _isi[b].l) : null, [r, setR] = useState(() => ({ l: siap(), galat: "" })), k = bln.join();
  useEffect(() => { let hidup = true; setR({ l: siap(), galat: "" }); bacaPakai(bln).then(l => hidup && setR({ l, galat: "" }), e => hidup && setR({ l: [], galat: e && e.code === "permission-denied" ? "aturan" : "sinyal" })); return () => { hidup = false; }; }, [k]);
  return r;
}
const GalatBaca = ({ g }) => g ? html`<p class="ap-awas">${g === "aturan" ? "Catatan belum bisa dibaca karena aturan database terbaru belum dipasang (Firebase Console, Firestore Database, Rules, lalu Publish)." : "Catatan belum bisa dibaca. Periksa sinyal, lalu buka lagi layar ini."}</p>` : null;

// satu warna, satu ukuran per grafik; ketuk batang untuk melihat angkanya
function Batang({ data, satuan, batas, ketBatas }) {
  const [p, setP] = useState(data.length - 1), i = Math.min(p, data.length - 1), maks = Math.max(1, batas && Math.max(...data.map(d => d.n)) > batas * .5 ? batas : 0, ...data.map(d => d.n)), tiap = Math.ceil(data.length / 6), x = data[i];
  return html`<div class="ap-gr"><p class="ap-gr-t" aria-live="polite"><b>${angka(x.n)}</b> ${satuan}, ${x.ket}</p>
    <div class="ap-bt">${batas && maks >= batas ? html`<i class="ap-gs" style=${`bottom:${batas / maks * 100}%`}></i>` : null}${data.map((d, j) => html`<button type="button" key=${d.ket} class=${j === i ? "on" : ""} aria-label=${`${d.ket}: ${angka(d.n)} ${satuan}`} onClick=${() => setP(j)} onMouseEnter=${() => setP(j)}><i style=${`height:${d.n ? Math.max(2, d.n / maks * 100) : 0}%`}></i></button>`)}</div>
    <div class="ap-sb">${data.map((d, j) => html`<span>${(data.length - 1 - j) % tiap === 0 ? d.s : ""}</span>`)}</div>${batas && maks >= batas ? html`<p class="ap-kc">Garis putus-putus: ${ketBatas}</p>` : null}</div>`;
}

function orang(pelaku, jenis, tamu) {
  if (jenis === "tamu") { const t = tamu[pelaku.slice(2)]; return { nama: (t && t.nama) || "Tamu", ket: "Tanpa akun" }; }
  if (jenis === "wali") { const s = L.santriById(pelaku.slice(2)); return { nama: s ? "Wali " + s.nama : "Wali santri", ket: s ? `Kelas ${s.kelas}` : "Akun sudah tidak ada" }; }
  const s = L.staffById(pelaku); return { nama: s ? s.nama : "Akun dihapus", ket: s ? (s.roles || []).map(r => L.ROLE_LABEL[r]).filter(Boolean).join(", ") : "" };
}

// ---- Pengguna: sedang aktif, lalu satu kartu berisi jangka waktu, jumlah, dan rincian per kelompok (permintaan pemilik 1 Jan 2027: dua deret saringan membingungkan) ----
function SedangAktif() {
  const [l, setL] = useState(null), [semua, setSemua] = useState(false), [, segar] = useState(0);
  useEffect(() => { const t = setInterval(() => segar(x => x + 1), 30e3); let lepas = null; if (S.cloud) lepas = dengarTerbaru("hadir", "ts", 300, (d, e) => setL(e ? [] : d || []), kini() - BASI); else setL(lokal(LK_HADIR, [])); return () => { clearInterval(t); lepas && lepas(); }; }, []);
  const per = {}; (l || []).filter(x => x.on && kini() - x.ts < BASI).forEach(x => { const k = x.pelaku || "t_" + x.id; if (!per[k] || x.sejak < per[k].sejak) per[k] = { ...x, k }; });
  const a = Object.values(per).sort((x, y) => y.sejak - x.sejak), nama = a.filter(x => x.jenis !== "tamu"), nTamu = a.length - nama.length;
  return html`<section class="ap-kini"><h2><i class=${a.length ? "on" : ""}></i>Sedang membuka aplikasi</h2>${l === null ? html`<${Kerangka} n=${1} jenis="teks" />` : !a.length ? html`<p class="ap-kc">Tidak ada yang sedang membuka aplikasi.</p>` : html`
    <p class="ap-org"><b>${a.length}</b> orang</p>
    <ul>${nama.slice(0, semua ? 200 : 5).map(x => { const o = orang(x.k, x.jenis, {}); return html`<li key=${x.k}><span>${o.nama}</span><small>sejak ${L.fmtJam(x.sejak)}</small></li>`; })}${nTamu ? html`<li key="tamu"><span>${nTamu} tamu</span><small>tanpa akun</small></li>` : null}</ul>
    ${nama.length > 5 && !semua ? html`<button type="button" class="ap-lagi" onClick=${() => setSemua(true)}>Lihat semua (${nama.length})</button>` : null}`}</section>`;
}

const RENTANG = [[1, "Hari ini"], [7, "7 hari"], [30, "30 hari"], [90, "3 bulan"]], KELOMPOK = ["staff", "wali", "tamu"];
let _n = 7; // jangka waktu terakhir diingat, dipakai juga oleh halaman rincian
const kapanDari = n => n === 1 ? "hari ini" : `${RENTANG.find(x => x[0] === n)[1]} terakhir`;
function usePemakaian(n) {
  const hariIni = ymdWib(), mulai = L.addDays(hariIni, 1 - n), kemarin = L.addDays(hariIni, -1), tgl = []; for (let t = n === 1 ? kemarin : mulai; t <= hariIni; t = L.addDays(t, 1)) if (t >= MULAI) tgl.push(t);
  const { l, galat } = usePakai([...new Set([hariIni, ...tgl].map(t => t.slice(0, 7)))]);
  const h = useMemo(() => {
    const per = {}, hari = {}, menu = {}; tgl.forEach(t => { hari[t] = new Set(); });
    (l || []).forEach(x => { let ada = false;
      Object.entries(x.h || {}).forEach(([d, v]) => { const t = `${x.bln}-${d}`; if (!hari[t]) return; hari[t].add(x.pelaku); if (n === 1 && t !== hariIni) return; ada = true; const o = per[x.pelaku] = per[x.pelaku] || { id: x.pelaku, jenis: x.jenis, d: 0, b: 0, hari: 0, akhir: "" }; o.d += v.d || 0; o.b += v.b || 0; o.hari++; if (t > o.akhir) o.akhir = t; });
      if (ada) Object.entries(x.mn || {}).forEach(([m, k]) => { if (BANTUAN_LAYAR[m]) { const o = menu[BANTUAN_LAYAR[m][0]] = menu[BANTUAN_LAYAR[m][0]] || { n: 0, p: new Set() }; o.n += k; o.p.add(x.pelaku); } });
    });
    return { per, hari, menu: Object.entries(menu).map(([m, o]) => [m, o.p.size, o.n]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 15) };
  }, [l, n]);
  const isi = {}; KELOMPOK.forEach(j => { const aktif = Object.values(h.per).filter(x => x.jenis === j), punya = j === "staff" ? L.staffAktif().map(s => s.id) : j === "wali" ? L.santriList().map(s => "w_" + s.id) : [], belum = punya.filter(x => !h.per[x]).map(id => ({ id, jenis: j })); isi[j] = { aktif, belum, total: aktif.length + belum.length }; });
  return { ...h, isi, siap: l !== null, galat, tgl, mulai, hariIni, kemarin };
}
const Ke = ({ t, ket, go }) => html`<button type="button" class="ap-ke" onClick=${go}><span><b>${t}</b><small>${ket}</small></span><${Icon} n="right" s=${18} /></button>`;

export function PantauPengguna() {
  useApp(); const [n, setN] = useState(_n), p = usePemakaian(n), kapan = kapanDari(n), aktif = Object.values(p.per), detik = aktif.reduce((a, x) => a + x.d, 0), hariAda = aktif.reduce((a, x) => a + x.hari, 0);
  const grafik = useMemo(() => { if (n < 90) return p.tgl.map(t => ({ n: p.hari[t].size, ket: L.fmtTgl(t), s: L.fmtShort(t) }));
    const pk = {}; p.tgl.forEach(t => { const w = L.weekStart(t); pk[w] = pk[w] || new Set(); p.hari[t].forEach(x => pk[w].add(x)); }); return Object.entries(pk).map(([w, s]) => ({ n: s.size, ket: "pekan " + L.fmtShort(w), s: L.fmtShort(w) })); }, [p.hari, n]);
  return html`<${SubHeader} title="Pengguna" sub="Siapa saja yang membuka aplikasi" /><div class="wrap ap"><${SedangAktif} />
    <section class="ap-k"><h2>Yang membuka aplikasi</h2>
      <${Seg} small diam items=${RENTANG} value=${n} onChange=${v => { _n = v; setN(v); }} />
      <${GalatBaca} g=${p.galat} />${!p.siap ? html`<${Kerangka} n=${3} />` : p.galat ? null : html`
      <p class="ap-org"><b>${angka(aktif.length)}</b> orang ${n === 1 ? "" : "dalam "}${kapan}</p>
      <div class="ap-kl">${KELOMPOK.map(j => { const g = p.isi[j]; return html`<button type="button" key=${j} onClick=${() => nav.go("pantauKelompok", { jenis: j })}><span><b>${JENIS[j]}</b><small>${j === "tamu" ? `${angka(g.aktif.length)} orang, tanpa akun` : `${angka(g.aktif.length)} dari ${angka(g.total)} akun`}</small></span><${Icon} n="right" s=${18} />${j === "tamu" ? null : html`<i><em style=${`transform:scaleX(${g.total ? g.aktif.length / g.total : 0})`}></em></i>`}</button>`; })}</div>
      ${aktif.length ? html`<p class="ap-kc">Rata-rata dipakai ${lama(detik / Math.max(1, hariAda))} per orang dalam sehari.</p>` : null}
      ${n === 1 && p.hari[p.kemarin] ? html`<p class="ap-kc">Kemarin ${angka(p.hari[p.kemarin].size)} orang.</p>` : null}`}</section>
    ${p.siap && !p.galat && n > 1 && grafik.length > 1 ? html`<section class="ap-k"><h2>${n === 90 ? "Jumlah orang tiap pekan" : "Jumlah orang tiap hari"}</h2><${Batang} key=${n} data=${grafik} satuan="orang" />
      ${p.mulai < MULAI ? html`<p class="ap-kc">Pemakaian mulai dicatat ${L.fmtTgl(MULAI, false)}.</p>` : null}</section>` : null}
    <${Ke} t="Menu yang paling banyak dibuka" ket=${"Urut dari yang paling ramai, " + kapan} go=${() => nav.go("pantauMenu")} />
    <${Ke} t="HP yang masuk ke tiap akun" ket="Lihat jenis HP dan keluarkan HP yang hilang" go=${() => nav.go("pemakaianAkun")} /></div>`;
}

// rincian satu kelompok: siapa yang sudah dan belum membuka aplikasi
export function PantauKelompok({ jenis }) {
  useApp(); const j = KELOMPOK.includes(jenis) ? jenis : "staff", n = _n, p = usePemakaian(n), kapan = kapanDari(n), g = p.isi[j], [tab, setTab] = useState("ya"), [q, setQ] = useState(""), [batas, setBatas] = useState(30), [tamu, setTamu] = useState({});
  useEffect(() => { if (S.cloud && j === "tamu") return dengarTerbaru("tamu", "terakhir", 500, d => setTamu(Object.fromEntries((d || []).map(x => [x.id, { nama: x.nama }])))); }, []);
  const ya = tab === "ya" || j === "tamu", l = ya ? g.aktif : g.belum, t = q.trim().toLowerCase(), ganti = f => v => { f(v); setBatas(30); };
  const tanpaNama = j === "tamu" ? l.filter(x => !tamu[x.id.slice(2)]).length : 0, daftar = l.filter(x => j !== "tamu" || tamu[x.id.slice(2)]).map(x => ({ ...x, ...orang(x.id, x.jenis, tamu) })).filter(x => !t || x.nama.toLowerCase().includes(t)).sort((a, b) => ya ? b.d - a.d : a.nama < b.nama ? -1 : 1);
  return html`<${SubHeader} title=${JENIS[j]} sub=${"Yang membuka aplikasi " + kapan}>${j === "tamu" ? null : html`<${Seg} items=${[["ya", `Sudah (${g.aktif.length})`], ["belum", `Belum (${g.belum.length})`]]} value=${tab} onChange=${ganti(setTab)} />`}</${SubHeader}><div class="wrap ap">
    <${GalatBaca} g=${p.galat} />${!p.siap ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : p.galat ? null : html`
    ${l.length - tanpaNama > 8 ? html`<${SearchBox} value=${q} onInput=${ganti(setQ)} ph="Cari nama" />` : null}
    ${tanpaNama ? html`<p class="ap-kc ap-tn">${angka(tanpaNama)} ${daftar.length ? "tamu lain" : "tamu"} tidak menulis nama.</p>` : null}
    ${daftar.length ? html`<section class="ap-k ap-df">${daftar.slice(0, batas).map(x => html`<div key=${x.id}><span><b>${x.nama}</b>${j === "tamu" ? null : html`<small>${x.ket}</small>`}</span>${ya ? html`<em>${lama(x.d)}<small>${n === 1 ? `dibuka ${x.b} kali` : `${x.hari} hari, terakhir ${x.akhir === p.hariIni ? "hari ini" : L.fmtShort(x.akhir)}`}</small></em>` : null}</div>`)}</section>` : tanpaNama && !t ? null : html`<${Empty} icon="users" t=${t ? "Nama tidak ditemukan" : ya ? "Belum ada yang membuka aplikasi " + kapan : "Semua akun sudah membuka aplikasi " + kapan} />`}
    ${daftar.length > batas ? html`<${Btn} kind="ghost" onClick=${() => setBatas(batas + 60)}>Tampilkan lagi</${Btn}>` : null}`}</div>`;
}

export function PantauMenu() {
  useApp(); const n = _n, p = usePemakaian(n);
  return html`<${SubHeader} title="Menu Terbanyak Dibuka" sub=${"Semua pengguna, " + kapanDari(n)} /><div class="wrap ap"><${GalatBaca} g=${p.galat} />${!p.siap ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : p.galat ? null : p.menu.length ? html`<section class="ap-k"><ul class="ap-mn">${p.menu.map(([m, o]) => html`<li key=${m}><span>${m}</span><small>${angka(o)} orang</small><i><em style=${`transform:scaleX(${o / p.menu[0][1]})`}></em></i></li>`)}</ul><p class="ap-kc">Jumlah orang dihitung per bulan, bukan per hari.</p></section>` : html`<${Empty} icon="grid" t="Belum ada menu yang tercatat" />`}</div>`;
}

const PERINTAH = "curl -fsSL https://raw.githubusercontent.com/kafisahal1234/muawanahku/main/tools/blaze/pantau.sh | bash";
function Sambungkan({ kurang }) {
  const salin = () => navigator.clipboard.writeText(PERINTAH).then(() => toast("Perintah disalin"), () => toast("Tidak bisa menyalin. Tekan lama tulisannya.", "err"));
  return html`<section class="ap-k ap-sm"><h2>Sambungkan data biaya</h2><p>${kurang} Cukup dilakukan sekali.</p><ol><li>Buka <a href="https://console.cloud.google.com/?cloudshell=true&project=muawanahku-15687" target="_blank" rel="noopener">Google Cloud Shell</a> dengan akun Google pemilik proyek.</li><li>Tempel perintah ini, lalu tekan Enter.</li></ol><code>${PERINTAH}</code><${Btn} kind="ghost" onClick=${salin}>Salin perintah</${Btn}><p class="ap-kc">Angka pertama muncul paling lama 3 jam kemudian, tagihan mengikuti jadwal Google (beberapa kali sehari).</p></section>`;
}
const Meter = ({ v, maks }) => { const p = maks ? v / maks * 100 : 0; return html`<div class=${"ap-mt" + (p >= 100 ? " mrh" : p >= 80 ? " ems" : "")} role="img" aria-label=${`${Math.round(p)} persen`}><i style=${`transform:scaleX(${Math.min(1, p / 100)})`}></i></div>`; };
function TabBiaya() {
  const ini = ymdWib().slice(0, 7), [bln, setBln] = useState(ini), [l, setL] = useState(null), [galat, setGalat] = useState("");
  useEffect(() => { if (!S.cloud) { setL(lokal("mq:biaya-lokal", [])); return; } return dengarTerbaru("biaya", "ts", 13, (d, e) => { setGalat(e ? "aturan" : ""); setL(e ? [] : d || []); }); }, []);
  const pk = usePakai([bln]); if (l === null) return html`<${Card}><${Kerangka} n=${5} /></${Card}>`; if (galat) return html`<${GalatBaca} g=${galat} />`;
  const daftar = [...new Set([ini, ...l.map(x => x.id)])].sort().reverse(), x = l.find(d => d.id === bln) || {}, tg = x.tagihan, hari = Object.entries(x.hari || {}).sort(), jumlah = k => hari.reduce((a, [, v]) => a + (v[k] || 0), 0);
  const nHari = new Date(Date.UTC(+bln.slice(0, 4), +bln.slice(5), 0)).getUTCDate(), kini1 = +ymdWib().slice(8), rpDB = hari.reduce((a, [, v]) => a + rupiahDB(v), 0), lewat = hari.filter(([, v]) => Object.keys(JATAH).some(k => v[k] > JATAH[k])).length;
  const ai = {}; let tanya = 0; const tanyaJ = {}; (pk.l || []).forEach(d => { tanya += d.tanya || 0; if (d.tanya) tanyaJ[d.jenis] = (tanyaJ[d.jenis] || 0) + d.tanya; Object.entries(d.ai || {}).forEach(([m, v]) => { const o = ai[m] = ai[m] || { n: 0, i: 0, o: 0 }; ["n", "i", "o"].forEach(k => { o[k] += v[k] || 0; }); }); });
  const model = Object.entries(ai).map(([m, v]) => [m, v, rupiahAI(m, v.i, v.o, bln)]).sort((a, b) => b[2] - a[2]), rpAI = model.reduce((a, m) => a + m[2], 0), idr = !tg || !tg.uang || tg.uang === "IDR", uang = v => idr ? rp(v) : `${tg.uang} ${v.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`, duga = tg && bln === ini && kini1 >= 5 ? tg.biaya / kini1 * nHari : 0;
  const kurang = x.izin === "belum" || !hari.length && !l.some(d => Object.keys(d.hari || {}).length) ? "Pemakaian database belum bisa dibaca dari Google" + (tg ? "." : ", dan tagihan belum tersambung.") : bln === ini && !l.some(d => d.tagihan) ? "Tagihan dari Google belum tersambung." : "";
  return html`${daftar.length > 1 ? html`<div class="ap-pil" role="group" aria-label="Bulan">${daftar.map(b => html`<button type="button" aria-pressed=${b === bln} onClick=${() => setBln(b)}>${namaBln(b)}</button>`)}</div>` : null}
    <section class="ap-k"><h2>${tg ? "Tagihan Google" : "Perkiraan biaya"} ${namaBln(bln)}</h2>
      <p class="ap-rp"><b>${tg ? uang(tg.biaya) : rp(rpDB + rpAI)}</b>${tg && tg.batas ? html` dari anggaran ${uang(tg.batas)}` : null}</p>
      ${tg && tg.batas ? html`<${Meter} v=${tg.biaya} maks=${tg.batas} />` : null}
      ${duga ? html`<p class="ap-kc">Bila pemakaiannya tetap seperti ini, akhir bulan sekitar <b>${uang(duga)}</b>.</p>` : null}
      <p class="ap-kc">${tg ? `Diperbarui Google ${L.fmtDT(tg.ts)}. Admin diberi tahu saat mencapai 50%, 80%, dan 100% anggaran.` : "Dihitung aplikasi dari pemakaian database dan AI di bawah ini, bukan tagihan resmi."}</p></section>
    ${kurang ? html`<${Sambungkan} kurang=${kurang} />` : null}
    ${hari.length ? html`<section class="ap-k"><h2>Database</h2><p class="ap-ut"><b>${lewat ? lewat + " hari" : "Semua hari"}</b> ${lewat ? "melewati jatah gratis" : "masih di dalam jatah gratis"}</p>
      <${Batang} data=${hari.map(([d, v]) => ({ n: v.r, ket: L.fmtShort(`${bln}-${d}`), s: String(+d) }))} satuan="data dibaca" batas=${JATAH.r} ketBatas=${`jatah gratis ${angka(JATAH.r)} per hari.`} />
      <dl class="ap-dl"><div><dt>Dibaca</dt><dd>${besar(jumlah("r"))}</dd></div><div><dt>Disimpan</dt><dd>${besar(jumlah("w"))}</dd></div><div><dt>Dihapus</dt><dd>${besar(jumlah("d"))}</dd></div>${x.simpan && x.simpan.db ? html`<div><dt>Ukuran database</dt><dd>${angka(x.simpan.db / 1048576)} MB</dd></div>` : null}${x.simpan && x.simpan.berkas ? html`<div><dt>Foto, video, dan PDF</dt><dd>${angka(x.simpan.berkas / 1048576)} MB</dd></div>` : null}<div><dt>Perkiraan biaya</dt><dd>${rp(rpDB)}</dd></div></dl></section>` : null}
    <section class="ap-k"><h2>AI (Asisten AI dan Tanya Kitab)</h2><${GalatBaca} g=${pk.galat} />${pk.l === null ? html`<${Kerangka} n=${2} jenis="teks" />` : pk.galat ? null : tanya || model.length ? html`<p class="ap-ut"><b>${angka(tanya)}</b> pertanyaan${Object.keys(tanyaJ).length > 1 ? ` (${Object.entries(tanyaJ).map(([j, v]) => `${JENIS[j].toLowerCase()} ${angka(v)}`).join(", ")})` : ""}</p>
      <dl class="ap-dl">${model.map(([m, v, r]) => html`<div key=${m}><dt>${m.replace("gemini-", "Gemini ").replace(/-(\w)/g, (_, c) => " " + c.toUpperCase())}<small>${besar(v.i + v.o)} token</small></dt><dd>${rp(r)}</dd></div>`)}<div><dt>Perkiraan biaya</dt><dd>${rp(rpAI)}</dd></div></dl><p class="ap-kc">Bila masih di dalam jatah gratis Gemini, tagihannya Rp0. Kurs hitungan ${rp(KURS)} per dolar.</p>` : html`<p class="ap-kc">Belum ada pertanyaan yang tercatat bulan ini. Pencatatan dimulai ${L.fmtTgl(MULAI, false)}.</p>`}</section>`;
}

export function PantauBiaya() { useApp(); return html`<${SubHeader} title="Biaya" sub="Tagihan Google, database, dan AI" /><div class="wrap ap"><${TabBiaya} /></div>`; }
// tautan lama (notifikasi) memakai kunci pantauanAplikasi dengan tab
export const PantauanAplikasi = ({ tab }) => tab === "galat" ? html`<${LaporanGalat} />` : tab === "biaya" ? html`<${PantauBiaya} />` : html`<${PantauPengguna} />`;

// v28 (permintaan pemilik 1 Jan 2027): Pengguna, Galat, dan Biaya menjadi baris sendiri, sejajar dengan Riwayat perubahan dan Laporan konten
const BARIS = [
  ["users", "green", "Pengguna", "Siapa saja yang membuka aplikasi", "pantauPengguna"], ["alert", "red", "Galat", "Kesalahan aplikasi di HP pengguna", "laporanGalat"], ["chart", "blue", "Biaya", "Tagihan Google, database, dan AI", "pantauBiaya"],
  ["clock", "gold", "Riwayat perubahan", "Siapa mengubah data apa dan kapan", "logUbah"], ["flag", "purple", "Laporan konten", "Komentar dan story yang dilaporkan", "laporanIsi"]];
export function PantauDaftar() {
  useApp(); return html`<${SubHeader} title="Pantauan & Riwayat" sub="Pengguna, galat, biaya, riwayat, laporan" /><div class="wrap"><div class="group">${BARIS.map(([ic, w, t, ket, ke]) => html`<button type="button" class="menu-row" key=${ke} onClick=${() => nav.go(ke)}><span class=${"mr-ic " + w}><${Icon} n=${ic} s=${20} /></span><span class="mr-t">${t}<small>${ket}</small></span><${Icon} n="right" s=${18} /></button>`)}</div></div>`;
}
