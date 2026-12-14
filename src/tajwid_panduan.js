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

// diagram ilustrasi profil kepala sederhana (karya sendiri, bukan tiruan diagram terbitan tertentu)
// untuk menandai letak 5 Kelompok Makhraj; dipakai di hub (semua pin) dan detail kelompok (pin
// kelompok itu membesar, yang lain meredup). Dibuat sengaja sederhana (bukan anatomi detail)
// agar tetap bersih & mudah dibaca di layar kecil.
const ZONA = { khaisyum: { x: 190, y: 56 }, syafatain: { x: 176, y: 98 }, lisan: { x: 148, y: 100 }, jauf: { x: 116, y: 90 }, halq: { x: 80, y: 78 } };
function MakhrajDiagram({ kel, aktif }) {
  return html`<svg viewBox="0 0 240 170" class="tj-diagram" role="img" aria-label="Diagram letak 5 kelompok makhraj di rongga mulut, hidung, dan tenggorokan">
    <path class="tj-diagram-kepala" d="M60 24C100 8 150 10 178 34C198 50 204 74 196 92C192 100 184 104 178 106C182 116 178 124 168 128L166 138L156 130C140 132 118 128 100 116C76 100 58 78 56 56C55 44 56 32 60 24Z" />
    ${kel.map((k, i) => {
      const z = ZONA[k.id]; if (!z) return null;
      const w = TILE[WARNA_KEL[k.id] || "emerald"];
      const on = !aktif || aktif === k.id, r = aktif === k.id ? 14 : (aktif ? 9 : 11);
      return html`<g class=${"tj-diagram-pin" + (on ? "" : " off")}>
        <circle cx=${z.x} cy=${z.y} r=${r} fill=${w[1]} stroke="#fff" stroke-width="2" />
        <text x=${z.x} y=${z.y + 4} text-anchor="middle" class="tj-diagram-no">${i + 1}</text>
      </g>`;
    })}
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
      <div class="tj-diagram-card"><${MakhrajDiagram} kel=${d.kelompokMakhraj} /></div>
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
      <div class="tj-diagram-card"><${MakhrajDiagram} kel=${d.kelompokMakhraj} aktif=${id} /></div>
      <${Card}><p>${k.penjelasan}</p></${Card}>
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
  return html`<div class="tj">
    <${SubHeader} title=${h.nama} sub=${k ? k.nama : ""} />
    <div class="wrap">
      <div class="tj-glyph-card"><span class="tj-glyph">${h.huruf}</span></div>
      <${Card} title="Makhraj (tempat keluar)"><p>${h.makhraj}</p></${Card}>
      <${Card} title="Cara pengucapan"><p>${h.cara}</p></${Card}>
      <${Card} title="Sifat huruf">
        <div class="tj-chips2">${h.sifat.map(s => html`<${Pill} t=${sifatNama(s)} tone="gold" />`)}</div>
        ${h.sifat.some(sifatCatatan) ? html`<ul class="bl-list" style="margin-top:8px">${h.sifat.filter(sifatCatatan).map(s => html`<li><b>${sifatNama(s)}:</b> ${sifatCatatan(s)}</li>`)}</ul>` : null}
        <p class="link" style="margin-top:8px" onClick=${() => nav.go("tajwidSifat")}>Lihat arti tiap sifat →</p></${Card}>
      <${Card} title="Kesalahan yang sering terjadi" cls="tj-salah"><ul class="bl-list">${h.kesalahan.map(x => html`<li>${x}</li>`)}</ul>${h.catatanKhusus ? html`<p class="tj-catatan">${h.catatanKhusus}</p>` : null}</${Card}>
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
