// v6.63 Ranking Prestasi (keputusan pengguna 11 Des 2026). Hanya MEMBACA data; tidak ada yang disimpan.
// Nilai peringkat 0–100 = 20% nilai ujian tahfidz + 20% capaian target hafalan + 30% rata-rata nilai mapel
//   + 20% mutaba'ah (ibadah & adab) + 10% kehadiran halaqah − pelanggaran (Sedang & Berat: tiap 10 poin = −1, maks. −5).
// Periode: Tengah semester (UTS, ujian tahfidz mid, data sampai tanggal mid) / Akhir semester (nilai akhir, ujian smt).
// Ranking umum = semua santri Pondok 29 + 21; per kelas = tingkat (9A & 9B = Kelas 9). Nilai sama = nomor sama.
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, useApp, SubHeader, Card, Seg, Icon, Kerangka, Empty } from "./ui.js";
import { S, get, all } from "./store.js";
import * as L from "./logic.js";
import { DATA } from "./data.js";

export const BOBOT = [["uj", "Ujian tahfidz", 20], ["cp", "Capaian hafalan", 20], ["mp", "Nilai mapel", 30], ["mt", "Mutaba'ah", 20], ["hh", "Kehadiran halaqah", 10]];
const MAPEL = ["fiqih", "it", "bing", "karakter"];
const rata = a => { const x = a.filter(v => v != null && v !== "" && !isNaN(v)).map(Number); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : null; };
export const tingkat = k => (String(k || "").match(/\d+/) || [""])[0];
const tingkatPel = b => b.tingkat || ((DATA.pelanggaran || []).find(p => p.id === b.pelanggaran) || {}).tingkat || "";

export function nilaiRanking(s, jenis) {
  const mid = jenis === "mid", rg = L.periodeRange(mid ? "mid" : "semester"), r = L.rentangHitung(rg);
  const nt = (get("nilaiTahfidz", s.id) || {})[mid ? "mid" : "smt"] || {}, uj = rata(Object.values(nt));
  let cp;
  if (mid) { const hal = L.hafalanDalam(s.id, rg).baris / 15, t = L.targetHal("mid"); cp = t ? (hal / t) * 100 : null; }
  else { const c = L.capaianJuz(s); cp = c.target ? (c.juz / c.target) * 100 : null; } // tanpa batas 100%: lebih dari target = nilai bertambah
  const ids = (L.mapelKelas(s.kelas) || []).length ? L.mapelKelas(s.kelas) : MAPEL;
  const mp = rata(ids.map(id => { const n = L.nilaiAkhir(s.id, id) || {}; return mid ? n.pts : n.akhir; }));
  const m = L.mutPersen(s.id, rg), mt = rata([m.ibadah, m.adab]);
  const hh = L.kehadiranHalaqah(s.id, rg).pct;
  const pel = r.kosong ? [] : all("bap").filter(b => b.santri === s.id && b.tanggal >= r.dari && b.tanggal <= r.sampai && tingkatPel(b) && tingkatPel(b) !== "Ringan");
  const poin = pel.reduce((n, b) => n + (Number(b.poin) || 0), 0), kurang = Math.min(5, poin / 10);
  const k = { uj, cp, mp, mt, hh }, belum = BOBOT.filter(([id]) => k[id] == null).map(([, t]) => t);
  const total = belum.length ? null : Math.max(0, BOBOT.reduce((n, [id, , w]) => n + (k[id] * w) / 100, 0) - kurang);
  return { s, k, poin, kurang, belum, total: total == null ? null : Math.round(total * 10) / 10 }; // dibulatkan 1 desimal: yang tampil sama = peringkat sama
}

export function hitungRanking(jenis) {
  const l = L.santriList().map(s => nilaiRanking(s, jenis)), ok = l.filter(x => x.total != null).sort((a, b) => b.total - a.total || a.s.nama.localeCompare(b.s.nama, "id"));
  let no = 0, akhir = null; ok.forEach((x, i) => { if (x.total !== akhir) { no = i + 1; akhir = x.total; } x.no = no; });
  return { ok, belum: l.filter(x => x.total == null).sort((a, b) => a.s.nama.localeCompare(b.s.nama, "id")) };
}
const beriNomor = l => { let no = 0, akhir = null; return l.map((x, i) => { if (x.total !== akhir) { no = i + 1; akhir = x.total; } return { ...x, no }; }); };
const fmt = v => (v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("id-ID"));
const medali = n => (n === 1 ? "emas" : n === 2 ? "perak" : n === 3 ? "perunggu" : "");

export function RankingPrestasi() {
  useApp();
  const sm = L.semesterKini(), [jenis, setJenis] = useState(L.today() <= sm.mid ? "mid" : "semester"), [kls, setKls] = useState("umum"), [buka, setBuka] = useState(null), [cara, setCara] = useState(false);
  const [hasil, setHasil] = useState(null);
  useEffect(() => { setHasil(null); const t = setTimeout(() => setHasil(hitungRanking(jenis)), 30); return () => clearTimeout(t); }, [jenis, S.ver]);
  const daftar = useMemo(() => {
    if (!hasil) return null;
    if (kls === "umum") return { ok: hasil.ok, belum: hasil.belum };
    const f = x => tingkat(x.s.kelas) === kls;
    return { ok: beriNomor(hasil.ok.filter(f)), belum: hasil.belum.filter(f) };
  }, [hasil, kls]);
  const tingkatAda = [...new Set(L.santriList().map(s => tingkat(s.kelas)).filter(Boolean))].sort((a, b) => a - b);
  const baris = x => { const terbuka = buka === x.s.id;
    return html`<div class=${"rk-row " + medali(x.no) + (terbuka ? " buka" : "")} onClick=${() => setBuka(terbuka ? null : x.s.id)}>
      <span class="rk-no">${x.no}</span>
      <span class="rk-nm"><b>${x.s.nama}</b><small>Kelas ${x.s.kelas}${x.kurang ? html` · <i class="rk-min">pelanggaran −${fmt(x.kurang)}</i>` : null}</small></span>
      <span class="rk-tot">${fmt(x.total)}</span>
      ${terbuka ? html`<div class="rk-rinci">${BOBOT.map(([id, t, w]) => html`<div><span>${t} <i>${w}%</i></span><b>${fmt(x.k[id])}${id === "cp" || id === "mt" || id === "hh" ? "%" : ""}</b></div>`)}
        <div><span>Pengurangan pelanggaran${x.poin ? html` <i>${x.poin} poin</i>` : null}</span><b>${x.kurang ? "−" + fmt(x.kurang) : "0"}</b></div></div>` : null}
    </div>`; };
  return html`<${SubHeader} title="Ranking Prestasi" sub=${(jenis === "mid" ? "Tengah semester " : "Akhir semester ") + sm.nama} />
    <div class="wrap">
      <${Seg} items=${[["mid", "Tengah semester"], ["semester", "Akhir semester"]]} value=${jenis} onChange=${v => { setJenis(v); setBuka(null); }} />
      <div style="height:8px"></div>
      <${Seg} small items=${[["umum", "Umum"], ...tingkatAda.map(t => [t, "Kelas " + t])]} value=${kls} onChange=${v => { setKls(v); setBuka(null); }} />
      <button class="rk-cara" onClick=${() => setCara(!cara)}><${Icon} n="list" s=${16} /> Cara menghitung <${Icon} n=${cara ? "up" : "down"} s=${16} /></button>
      ${cara ? html`<${Card}><div class="rk-bobot">${BOBOT.map(([, t, w]) => html`<div><span>${t}</span><b>${w}%</b></div>`)}</div>
        <p class="rk-ket">${jenis === "mid" ? "Tengah semester memakai nilai UTS, ujian tahfidz tengah semester, dan data sampai tanggal tengah semester." : "Akhir semester memakai nilai akhir mapel, ujian tahfidz semester, dan data satu semester."} Capaian hafalan boleh lebih dari 100%: makin banyak hafalan baru, makin tinggi nilainya. Pelanggaran sedang & berat (bukan ringan) mengurangi nilai: tiap 10 poin −1, paling banyak −5. Nilai sama mendapat peringkat sama.</p></${Card}>` : null}
      ${!daftar ? html`<${Card}><${Kerangka} n=${6} /></${Card}>` : html`
        <${Card} title=${kls === "umum" ? "Ranking umum · semua santri" : "Ranking Kelas " + kls} right=${html`<small>${daftar.ok.length} santri</small>`}>
          ${daftar.ok.length ? html`<div class="rk-list">${daftar.ok.map(baris)}</div>` : html`<${Empty} t="Belum ada santri dengan data lengkap." icon="award" />`}
        </${Card}>
        ${daftar.belum.length ? html`<${Card} title="Belum lengkap" right=${html`<small>${daftar.belum.length} santri</small>`}>
          <p class="rk-ket" style="margin-top:0">Belum diberi peringkat karena ada data yang belum diisi.</p>
          <div class="rk-list">${daftar.belum.map(x => html`<div class="rk-row kosong"><span class="rk-no">–</span><span class="rk-nm"><b>${x.s.nama}</b><small>Kelas ${x.s.kelas} · belum: ${x.belum.join(", ")}</small></span></div>`)}</div></${Card}>` : null}`}
    </div>`;
}
