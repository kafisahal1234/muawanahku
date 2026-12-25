// v8.97 Pantau Hafalan (saran 8, 9, 11, 12, 18): juz lama yang tidak diulang, santri yang mulai tertinggal beserta
// sebabnya, dan rencana setoran pekan ini. Hanya membaca setoran & absen yang sudah ada; satu-satunya yang disimpan
// adalah rencana pekanan bila guru mengubah usulan (mk_rencana/<santri>_<Senin>).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Btn, Pill, Bar, Empty, Field, Stepper, Kerangka } from "./ui.js";
import { S, all, get, put, del, toast } from "./store.js";
import * as L from "./logic.js";
import { me, has } from "./common.js";
import { tahfidzSantri } from "./evaluasi.js";

const RENTANG = 28; // hari yang dinilai untuk "mulai tertinggal"
const hafidz = s => !L.santriIqra(s);
const guruDari = s => { const h = L.halaqahSantri(s); return h ? h.guru : null; };
const pimpinan = () => has("mudir") || has("wadir_tahfidz") || has("admin") || has("yayasan");
export const bolehRencana = s => { const m = me(); return !!m && (guruDari(s) === m.id || has("wadir_tahfidz") || has("mudir")); };
const lamaTeks = n => (n < 14 ? `${n} hari` : n < 60 ? `${Math.round(n / 7)} pekan` : `${Math.round(n / 30)} bulan`);
const barisTeks = b => L.fmtBaris(Math.round(b));

// ---------------- hitungan ----------------
const hariSetor = (dari, sampai, p) => L.hariRentang(dari, sampai).filter(t => L.hariDari(t) !== 6 && L.hariAktif(t, "halaqah", p));
export function tertinggal(s) {
  const p = L.pondokOfSantri(s), kini = L.today(), mulai = L.setelan().mulaiPakai;
  const dari = [L.addDays(kini, 1 - RENTANG), mulai].sort().pop(), hari = hariSetor(dari, kini, p);
  if (hari.length < 5) return null;
  // v19.8 satu aturan target (L.targetBaris): sama dengan Laporan Berkala & Perolehan Hafalan
  const rg = { dari, sampai: kini }, tgO = L.targetBaris(rg, p), harian = tgO.hari ? tgO.baris / tgO.hari : 0;
  const o = tahfidzSantri(s, rg, "bulanan", { tgBaris: tgO.baris, tahsin: new Map() });
  const h = L.hafalan(s); if (h.khatam) return null;
  const tengah = L.addDays(kini, -RENTANG / 2), baris = (a, b) => L.hafalanDalam(s.id, { dari: a, sampai: b }).baris;
  const baru = baris(L.addDays(tengah, 1), kini), lama = baris(dari, tengah), hLama = hari.filter(t => t <= tengah).length, hBaru = hari.length - hLama;
  // turun = laju per hari aktif 2 pekan terakhir tinggal separuh dari 2 pekan sebelumnya
  const turun = hLama >= 4 && hBaru >= 4 && lama / hLama >= harian * 0.4 && baru / hBaru <= (lama / hLama) / 2;
  const kurang = o.pctTarget != null && o.pctTarget < 60;
  if (!kurang && !turun) return null;
  const sebab = [], al = L.alpaBeruntun(s), k = L.kunci(s), sl = L.salahSantri(s.id, dari);
  if (al.n >= 2) sebab.push(`Alpa ${al.n} hari berturut-turut sejak ${L.fmtShort(al.dari)}`); else if (o.kh.A) sebab.push(`Alpa ${o.kh.A} sesi`);
  if (o.kh.S + o.kh.I >= 3) sebab.push(`Sakit atau izin ${o.kh.S + o.kh.I} sesi`);
  if (h.siapTasmi) sebab.push(`Menunggu tasmi' Juz ${h.aktif}`); else if (k.kunci && !k.sudah) sebab.push(k.alasan);
  if (o.tanpaZ >= 2) sebab.push(`Hadir tanpa setor ziyadah ${o.tanpaZ} hari`);
  if (o.ulang >= 2) sebab.push(`Ziyadah diulang ${o.ulang} kali`);
  if (sl.urut[0] && sl.urut[0].n >= 2) sebab.push(`Sering salah: ${sl.urut[0].t.toLowerCase()} (${sl.urut[0].n} setoran)`);
  return { s, pct: o.pctTarget || 0, dapat: o.x.zBaris, target: o.tg, targetHari: tgO.hari, turun, kurang, alpa: al.n, sebab, skor: (100 - Math.min(100, o.pctTarget || 0)) + al.n * 15 + (turun ? 10 : 0) };
}
// Rencana pekan: usulan dihitung dari sisa target semester dibagi sisa pekan aktif; juz murojaah = yang paling lama tidak diulang.
export function usulanRencana(s) {
  const h = L.hafalan(s); if (h.khatam || !hafidz(s)) return null;
  const p = L.pondokOfSantri(s), kini = L.today(), wk = L.weekStart(kini), aktif = hariSetor(wk, L.addDays(wk, 4), p).length;
  const c = L.capaianJuz(s), sm = L.semesterKini(), pekan = Math.max(1, hariSetor(kini, sm.selesai, p).length / 5), dasar = L.targetHarian(p, kini) * 5 || L.targetHal("pekanan") * 15;
  // sisa target (juz) diubah ke baris memakai panjang juz yang sedang dihafal (Juz 30 = 345 baris, juz lain 300)
  let b = c.tercapai ? dasar : ((c.target - c.juz) * L.juzLines(h.aktif || 1)) / pekan; b = Math.min(dasar * 2, Math.max(dasar / 2, b)) * (aktif / 5);
  return { baris: Math.round(b / 5) * 5, murojaah: L.murojaahJuz(s).slice(0, 2).map(x => x.juz), hari: aktif };
}
export function rencanaPekan(s) {
  const wk = L.weekStart(L.today()), u = usulanRencana(s); if (!u) return null;
  const r = get("rencana", `${s.id}_${wk}`), v = r ? { ...u, baris: r.baris, murojaah: r.murojaah || [], oleh: r.oleh } : u;
  const dapat = L.hafalanDalam(s.id, { dari: wk, sampai: L.addDays(wk, 6) }).baris;
  const sudah = new Set(L.setoranSantri(s.id).filter(x => (x.jenis === "murojaah" || x.jenis === "tasmi") && x.tanggal >= wk).map(x => x.juz));
  return { ...v, wk, diatur: !!r, dapat, sudah, pct: v.baris ? Math.min(100, Math.round((dapat / v.baris) * 100)) : 100, usulan: u };
}

// ---------------- bagian kecil ----------------
const Baris = ({ s, kanan, onClick, children }) => html`<div class="ph-br"><button type="button" class="ph-nm" onClick=${onClick || (() => nav.go("santri", { sid: s.id }))}><span><b>${s.nama}</b><small>Kelas ${s.kelas}, ${L.namaHalaqah(s)}</small></span>${kanan || null}</button>${children}</div>`;
const JuzUlang = ({ s, x }) => { const isi = html`<b>Juz ${x.juz}</b><span>${x.tgl ? lamaTeks(x.hari) : "belum tercatat"}</span>`, k = "ph-juz" + (!x.tgl ? " abu" : x.hari >= 45 ? " merah" : " emas");
  return guruDari(s) === (me() || {}).id ? html`<button type="button" class=${k} aria-label=${`Catat murojaah Juz ${x.juz} ${s.nama}`} onClick=${() => nav.go("murojaah", { sid: s.id, juz: x.juz })}>${isi}</button>` : html`<span class=${k}>${isi}</span>`; };
function IsiRencana({ s, r }) {
  if (!r.hari) return html`<p class="ph-ket">Pekan ini libur, tidak ada rencana setoran.</p>`;
  return html`<div class="ph-ren"><div class="ph-ren-a"><span>Ziyadah</span><b>${barisTeks(r.dapat)} <small>dari ${barisTeks(r.baris)}</small></b></div><${Bar} v=${r.pct} tone=${r.pct >= 100 ? "green" : "gold"} />
    ${r.murojaah.length ? html`<div class="ph-ren-m"><span>Murojaah</span>${r.murojaah.map(j => html`<em class=${r.sudah.has(j) ? "ok" : ""}>${r.sudah.has(j) ? html`<${Icon} n="check" s=${13} w=${3} />` : null}Juz ${j}</em>`)}</div>` : null}</div>`;
}
// Dipasang di layar isian Ziyadah
export function RencanaSantri({ s }) {
  const r = me() ? rencanaPekan(s) : null; if (!r || !r.hari) return null;
  return html`<${Card} cls="ph-kartu" title="Rencana pekan ini" right=${bolehRencana(s) ? html`<button type="button" class="link" onClick=${() => nav.go("rencanaIsi", { sid: s.id })}>Ubah</button>` : null}><${IsiRencana} s=${s} r=${r} /></${Card}>`;
}
// Dipasang di rincian santri (hanya ustadz)
export function KartuPantau({ s }) {
  if (!me() || !hafidz(s)) return null;
  const r = rencanaPekan(s), al = L.alpaBeruntun(s), lama = L.murojaahJuz(s).filter(x => x.hari >= 14).slice(0, 4), sl = L.salahSantri(s.id, L.addDays(L.today(), -30));
  const khatam = L.hafalan(s).khatam;
  if (!r && !lama.length && !sl.n && al.n < 2 && !khatam) return null;
  return html`<${Card} cls="ph-kartu" title="Pantauan hafalan" right=${r && r.hari && bolehRencana(s) ? html`<button type="button" class="link" onClick=${() => nav.go("rencanaIsi", { sid: s.id })}>Ubah rencana</button>` : null}>
    ${khatam ? html`<${Btn} kind="ghost" icon="award" onClick=${() => nav.go("piagam", { sid: s.id, khatam: 1 })}>Cetak piagam khatam</${Btn}>` : null}
    ${al.n >= 2 ? html`<p class="ph-awas"><${Icon} n="alert" s=${17} />Alpa ${al.n} hari berturut-turut sejak ${L.fmtShort(al.dari)}</p>` : null}
    ${r ? html`<h5>Rencana pekan ini</h5><${IsiRencana} s=${s} r=${r} />` : null}
    ${lama.length ? html`<h5>Paling lama tidak diulang</h5><div class="ph-jz">${lama.map(x => html`<${JuzUlang} s=${s} x=${x} />`)}</div>` : null}
    ${sl.n ? html`<h5>Kesalahan 30 hari terakhir</h5><p class="ph-ket">${sl.urut.map(x => `${x.t} ${x.n} kali`).join(", ")}</p>
      ${sl.urut.some(x => x.k === "tajwid" || x.k === "makhraj") ? html`<div class="ph-tj">${sl.urut.some(x => x.k === "makhraj") ? html`<button type="button" onClick=${() => nav.go("tajwidBab", { id: "makhraj" })}><${Icon} n="bookopen" s=${15} />Pelajaran makhraj huruf</button>` : null}
        ${sl.urut.some(x => x.k === "tajwid") ? html`<button type="button" onClick=${() => nav.go("tajwidPeta")}><${Icon} n="layers" s=${15} />Peta hukum tajwid</button>` : null}</div>` : null}` : null}</${Card}>`;
}

// ---------------- layar utama ----------------
// Dihitung sedikit demi sedikit supaya layar tidak tersendat saat santri banyak
function useBertahap(list, hitung, kunci) {
  const [v, setV] = useState(null);
  useEffect(() => { let i = 0, mati = false, t; const o = [];
    const jalan = () => { if (mati) return; const a = performance.now(); while (i < list.length && performance.now() - a < 30) { const x = hitung(list[i++]); if (x) o.push(x); } if (i < list.length) t = setTimeout(jalan, 0); else setV(o); };
    t = setTimeout(jalan, 0); return () => { mati = true; clearTimeout(t); }; }, [kunci]);
  return v;
}
export function PantauHafalan({ hid, tab: tab0 }) {
  useApp();
  const m = me(), pn = L.mudirPondok(m), semua = !hid && pimpinan(), hq = hid || (!semua && m && (L.halaqahOf(m.id) || {}).id);
  const [tab, setTab] = useState(tab0 || "tertinggal"), [pil, setPil] = useState(pn && pn.length === 1 ? pn[0] : "all"), [batas, setBatas] = useState("30");
  const pd = s => { const p = L.pondokOfSantri(s); return (!pn || pn.includes(p)) && (pil === "all" || pil === p); };
  const list = (semua ? L.santriList().filter(pd) : hq ? L.santriHalaqah(hq) : []).filter(hafidz);
  const versi = [tab, pil, hq, list.length, L.today(), Object.keys(S.data.setoran || {}).length, Object.keys(S.data.absenHalaqah || {}).length, tab === "rencana" ? all("rencana").map(r => r.ts).join() : ""].join("|");
  const hasil = useBertahap(list, s => (tab === "tertinggal" ? tertinggal(s) : tab === "ulang" ? { s, juz: L.murojaahJuz(s) } : (r => r && { s, r })(rencanaPekan(s))), versi);
  const sub = semua ? (pil === "all" ? "Semua halaqah" : "Pondok " + pil) : hq ? (L.halaqahById(hq) || {}).nama : "";
  const cocok = { tertinggal: x => x.sebab, ulang: x => x.juz, rencana: x => x.r }[tab], siap = hasil && hasil.every(cocok) ? hasil : null; // hasil tab sebelumnya tidak dipakai
  let isi;
  if (!list.length) isi = html`<${Card}><${Empty} t="Belum ada santri tahfidz di halaqah ini." /></${Card}>`;
  else if (!siap) isi = html`<${Card}><${Kerangka} n=${5} /></${Card}>`;
  else if (tab === "tertinggal") {
    const l = siap.slice().sort((a, b) => b.skor - a.skor);
    isi = html`<p class="ph-info">${l.length ? html`<b>${l.length} dari ${list.length} santri</b> perlu didampingi, dinilai dari 4 pekan terakhir.` : "Tidak ada santri yang tertinggal dalam 4 pekan terakhir."}</p>
      ${l.length ? html`<${Card} cls="ph-daftar">${l.map(x => html`<${Baris} s=${x.s} kanan=${html`<${Pill} t=${x.turun && !x.kurang ? "Menurun" : x.pct + "% target"} tone=${x.pct < 30 ? "red" : "gold"} />`}>
        <p class="ph-ang">Ziyadah ${barisTeks(x.dapat)} dari target ${barisTeks(x.target)} (${x.targetHari} hari aktif)</p>
        ${x.sebab.length ? html`<ul class="ph-seb">${x.sebab.map(t => html`<li>${t}</li>`)}</ul>` : html`<p class="ph-ket">Sebab belum terlihat dari catatan. Tanyakan langsung kepada santri.</p>`}</${Baris}>`)}</${Card}>` : null}`;
  } else if (tab === "ulang") {
    const n = +batas, l = siap.map(x => ({ s: x.s, juz: x.juz.filter(j => j.hari >= n) })).filter(x => x.juz.length).sort((a, b) => b.juz.length - a.juz.length || a.s.nama.localeCompare(b.s.nama));
    isi = html`<${Seg} small items=${[["14", "2 pekan"], ["30", "1 bulan"], ["60", "2 bulan"]]} value=${batas} onChange=${setBatas} />
      <p class="ph-info">${l.length ? html`<b>${l.length} santri</b> punya juz yang sudah lebih dari ${batas === "14" ? "2 pekan" : batas === "30" ? "1 bulan" : "2 bulan"} tidak diulang.` : "Semua juz yang sudah hafal terulang dalam rentang ini."}</p>
      ${l.length ? html`<${Card} cls="ph-daftar">${l.map(x => html`<${Baris} s=${x.s} kanan=${html`<${Pill} t=${x.juz.length + " juz"} tone="gold" />`}><div class="ph-jz">${x.juz.slice(0, 6).map(j => html`<${JuzUlang} s=${x.s} x=${j} />`)}${x.juz.length > 6 ? html`<span class="ph-juz abu"><b>+${x.juz.length - 6}</b><span>juz lain</span></span>` : null}</div></${Baris}>`)}</${Card}>` : null}
      <p class="ph-ket">Dihitung dari murojaah, manzil, dan tasmi' yang tercatat di aplikasi. "Belum tercatat" berarti juz itu dihafal sebelum aplikasi dipakai atau belum pernah diulang.</p>`;
  } else {
    const l = siap.slice().sort((a, b) => a.r.pct - b.r.pct), ok = l.filter(x => x.r.pct >= 100).length, wk = L.weekStart(L.today());
    isi = html`<p class="ph-info">Pekan ${L.fmtShort(wk)} – ${L.fmtShort(L.addDays(wk, 5))}: <b>${ok} dari ${l.length} santri</b> sudah mencapai rencana ziyadah. Rencana diusulkan otomatis dari sisa target semester${semua ? "" : ", ketuk nama untuk mengubahnya"}.</p>
      <${Card} cls="ph-daftar">${l.map(x => html`<${Baris} s=${x.s} onClick=${bolehRencana(x.s) ? () => nav.go("rencanaIsi", { sid: x.s.id }) : null} kanan=${html`<${Pill} t=${x.r.pct + "%"} tone=${x.r.pct >= 100 ? "green" : "muted"} />`}><${IsiRencana} s=${x.s} r=${x.r} /></${Baris}>`)}</${Card}>`;
  }
  return html`<${SubHeader} title="Pantau Hafalan" sub=${sub}><${Seg} items=${[["tertinggal", "Tertinggal"], ["ulang", "Perlu diulang"], ["rencana", "Rencana"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap ph">${semua && !(pn && pn.length === 1) ? html`<${Seg} small items=${[["all", "Semua"], ["29", "Pondok 29"], ["21", "Pondok 21"]]} value=${pil} onChange=${setPil} />` : null}${isi}</div>`;
}

// ---------------- ubah rencana ----------------
export function RencanaIsi({ sid }) {
  useApp();
  const s = L.santriById(sid), r = s && rencanaPekan(s);
  const [baris, setBaris] = useState(r ? r.baris : 0), [juz, setJuz] = useState(r ? r.murojaah : []);
  if (!s || !r || !bolehRencana(s)) return html`<${SubHeader} title="Rencana pekan" /><div class="wrap"><${Card}><${Empty} t="Rencana hanya untuk santri tahfidz dan diatur oleh guru halaqahnya." /></${Card}></div>`;
  const id = `${s.id}_${r.wk}`, pilihan = L.murojaahJuz(s);
  const simpan = async () => { if (await put("rencana", id, { santri: s.id, pekan: r.wk, baris: Number(baris) || 0, murojaah: juz, oleh: me().id, ts: Date.now() })) { toast("Rencana pekan tersimpan"); nav.back(); } };
  const usulan = async () => { if (r.diatur) await del("rencana", id); toast("Memakai usulan otomatis"); nav.back(); };
  return html`<${SubHeader} title="Rencana pekan ini" sub=${s.nama} /><div class="wrap ph">
    <${Card} title="Ziyadah pekan ini"><${Field} label="Jumlah baris (15 baris = 1 halaman)"><${Stepper} value=${baris} onChange=${setBaris} step=${5} max=${600} label="jumlah baris" /></${Field}><p class="ph-ket">${barisTeks(Number(baris) || 0)}. Usulan otomatis ${barisTeks(r.usulan.baris)}.</p></${Card}>
    ${pilihan.length ? html`<${Card} title="Juz yang diulang"><p class="ph-ket">Diurutkan dari yang paling lama tidak diulang.</p><div class="pjs-g">${pilihan.map(x => { const on = juz.includes(x.juz); return html`<button type="button" class=${on ? "on" : ""} aria-pressed=${on} onClick=${() => setJuz(on ? juz.filter(j => j !== x.juz) : [...juz, x.juz])}>${on ? html`<${Icon} n="check" s=${15} w=${3} />` : null}Juz ${x.juz}</button>`; })}</div></${Card}>` : null}
    <${Btn} onClick=${simpan}>Simpan rencana</${Btn}>${r.diatur ? html`<div class="mt8"><${Btn} kind="ghost" onClick=${usulan}>Pakai usulan otomatis</${Btn}></div>` : null}</div>`;
}
