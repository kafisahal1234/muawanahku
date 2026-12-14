// Tajwid (v6.73) — menu "Tajwid dan kawan-kawan": Makharijul Huruf (5 kelompok makhraj → 29 huruf),
// Sifat Huruf (glosarium 19 entri), dan rujukan Nazham Muqaddimah Al-Jazariyah (sitiran per bagian, bukan
// transkrip ayat/bait penuh). Terpisah total dari menu Al-Qur'an (lihat src/quran.js QuranTajwid — topik
// berbeda: warna tajwid mushaf, BUKAN makhraj/sifat huruf). Data dari dist/tajwid/tajwid.json
// (disiapkan tools/tajwid/siapkan.py). Akses: semua akun + tamu (publik), seperti Al-Qur'an & Dzikir.
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon, SubHeader, Card, Pill, Kerangka, TILE } from "./ui.js";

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

// ---------- hub: 5 kelompok makhraj + pintasan Sifat & Nazham ----------
export function TajwidHub() {
  const { d, err } = useTajwid();
  if (!d) return html`<div class="tj"><${SubHeader} title="Tajwid" sub="Makharijul & Sifat Huruf" /><${Tunggu} err=${err} /></div>`;
  return html`<div class="tj">
    <${SubHeader} title="Tajwid" sub="Makharijul & Sifat Huruf" />
    <div class="wrap">
      <${Card}><p class="tj-intro">Belajar <b>tempat keluarnya huruf</b> (Makharijul Huruf) dan <b>sifat-sifatnya</b> (Sifat Huruf), dengan rujukan Nazham Muqaddimah Al-Jazariyah untuk tiap bagiannya.</p></${Card}>
      <p class="tj-label">5 Kelompok Makhraj</p>
      ${d.kelompokMakhraj.map((k, i) => {
        const jml = k.sub ? k.sub.reduce((a, s) => a + s.huruf.length, 0) : k.huruf.length;
        const w = TILE[WARNA_KEL[k.id] || "emerald"];
        return html`<button type="button" class="tj-kel" onClick=${() => nav.go("tajwidKelompok", { id: k.id })}>
          <span class="tj-kel-ic" style=${`background:${w[1]}`}>${i + 1}</span>
          <span class="tj-kel-t"><b>${k.nama}</b><small>${k.arti} · ${jml} huruf</small></span>
          <${Icon} n="right" s=${18} c="#9AB0A5" /></button>`;
      })}
      <div class="tj-sek">
        <button type="button" class="tj-link" onClick=${() => nav.go("tajwidSifat")}><${Icon} n="layers" s=${20} /><span><b>Sifat Huruf</b><small>Glosarium 19 istilah (Jahr/Hams, Qalqalah, dll.)</small></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>
        <button type="button" class="tj-link" onClick=${() => nav.go("tajwidNazham")}><${Icon} n="book" s=${20} /><span><b>Rujukan Nazham Jazariyah</b><small>Daftar bait yang dirujuk per bagian</small></span><${Icon} n="right" s=${18} c="#9AB0A5" /></button>
      </div>
    </div></div>`;
}

const chip = (id, nama, huruf, go) => html`<button type="button" class="tj-chip" onClick=${() => go(id)}><span class="tj-chip-ar">${huruf}</span><small>${nama.split(" ")[0]}</small></button>`;

// ---------- kelompok makhraj: daftar huruf (+ sub-titik bila ada) ----------
export function TajwidKelompok({ id }) {
  const { d, err } = useTajwid();
  if (!d) return html`<div class="tj"><${SubHeader} title="Kelompok Makhraj" /><${Tunggu} err=${err} /></div>`;
  const k = d.kelompokMakhraj.find(x => x.id === id); if (!k) return null;
  const byId = Object.fromEntries(d.huruf.map(h => [h.id, h]));
  const go = hid => nav.go("tajwidHuruf", { id: hid });
  return html`<div class="tj">
    <${SubHeader} title=${k.nama} sub=${k.arti} />
    <div class="wrap">
      <${Card} title="Letak Makhraj">
        <div class="tj-ilus-wrap"><${IlustrasiMakhraj} kelId=${k.id} /></div>
        <p>${k.penjelasan}</p>
      </${Card}>
      ${k.sub ? k.sub.map(s => html`<p class="tj-label">${s.nama}</p><div class="tj-chips">${s.huruf.map(hid => chip(hid, byId[hid] ? byId[hid].nama : hid, byId[hid] ? byId[hid].huruf : "", go))}</div>`)
        : html`<div class="tj-chips">${k.huruf.map(hid => chip(hid, byId[hid] ? byId[hid].nama : hid, byId[hid] ? byId[hid].huruf : "", go))}</div>`}
    </div></div>`;
}

// ---------- detail satu huruf ----------
export function TajwidHuruf({ id }) {
  const { d, err } = useTajwid();
  if (!d) return html`<div class="tj"><${SubHeader} title="Huruf" /><${Tunggu} err=${err} /></div>`;
  const h = d.huruf.find(x => x.id === id); if (!h) return null;
  const k = d.kelompokMakhraj.find(x => x.id === h.kelompok || (x.sub && x.sub.some(s => s.huruf.includes(h.id))));
  const w = TILE[WARNA_KEL[(k && k.id) || "lisan"] || "emerald"];
  return html`<div class="tj">
    <${SubHeader} title=${h.nama} sub=${k ? k.nama : ""} />
    <div class="wrap">
      <div class="tj-hero" style=${`background:linear-gradient(160deg,${w[0]},${w[1]})`}>
        <span class="tj-hero-huruf">${h.huruf}</span>
        <b class="tj-hero-nama">${h.nama} (${h.huruf})</b>
      </div>
      ${k ? html`<p class="tj-letak">Letak Makhraj: <b>${k.arti}</b></p>` : null}
      <${Card} title="Deskripsi Makhraj"><p>${h.makhraj}</p></${Card}>
      <${Card} title="Ilustrasi Makhraj"><div class="tj-ilus-wrap"><${IlustrasiMakhraj} kelId=${k ? k.id : ""} /></div></${Card}>
      <${Card} title="Cara Pengucapan"><p>${h.cara}</p></${Card}>
      <${Card} title="Sifat Huruf">
        <div class="tj-chips2">${h.sifat.map(s => html`<${Pill} t=${sifatNama(s)} tone="gold" />`)}</div>
        ${h.sifat.some(sifatCatatan) ? html`<ul class="bl-list" style="margin-top:8px">${h.sifat.filter(sifatCatatan).map(s => html`<li><b>${sifatNama(s)}:</b> ${sifatCatatan(s)}</li>`)}</ul>` : null}
        <p class="link" style="margin-top:8px" onClick=${() => nav.go("tajwidSifat")}>Lihat arti tiap sifat →</p></${Card}>
      <${Card} title="Kesalahan yang Sering Terjadi" cls="tj-salah"><ul class="bl-list">${h.kesalahan.map(x => html`<li>${x}</li>`)}</ul>${h.catatanKhusus ? html`<p class="tj-catatan">${h.catatanKhusus}</p>` : null}</${Card}>
    </div></div>`;
}

// ---------- glosarium sifat huruf ----------
export function TajwidSifat() {
  const { d, err } = useTajwid();
  if (!d) return html`<div class="tj"><${SubHeader} title="Sifat Huruf" /><${Tunggu} err=${err} /></div>`;
  const grup = {}; d.sifat.forEach(s => { (grup[s.grup] = grup[s.grup] || []).push(s); });
  return html`<div class="tj">
    <${SubHeader} title="Sifat Huruf" sub="19 istilah sifat bacaan huruf hijaiyah" />
    <div class="wrap">${Object.entries(grup).map(([g, list]) => html`<${Card} title=${g.includes("/") ? g : null}>
      ${list.map(s => html`<div class="tj-sifat-row"><div class="tj-sifat-h"><b>${s.nama}</b>${s.bait ? html`<small class="tj-bait">bait ${s.bait}</small>` : null}</div><p class="tj-sifat-a">${s.arti}</p><p class="tj-sifat-h2">${s.huruf.length} huruf: ${s.huruf.map(hid => (d.huruf.find(h => h.id === hid) || {}).nama || hid).join(", ")}</p></div>`)}
    </${Card}>`)}</div></div>`;
}

// ---------- rujukan Nazham Jazariyah ----------
export function TajwidNazham() {
  const { d, err } = useTajwid();
  if (!d) return html`<div class="tj"><${SubHeader} title="Nazham Jazariyah" /><${Tunggu} err=${err} /></div>`;
  const n = d.nazham;
  return html`<div class="tj">
    <${SubHeader} title="Rujukan Nazham Jazariyah" sub=${n.pengarang} />
    <div class="wrap">
      <${Card}><p class="small">${n.catatan}</p></${Card}>
      ${n.bait.map(b => html`<div class="tj-nazham-row"><span class="tj-nazham-no">${b.no}</span><div><b>${b.topik}</b><p>${b.ringkas}</p></div></div>`)}
    </div></div>`;
}
