// v6.63 Ranking Prestasi (keputusan pengguna 11 Des 2026). Hanya MEMBACA data; tidak ada yang disimpan.
// v6.65 Nilai peringkat 0–100 = 15% total hafalan (dibanding target Kelas 7/8/9 = 10/20/30 juz, tetap sepanjang tahun; maks. 100%) + 15% ujian tahfidz
//   + 15% capaian target hafalan periode (maks. 100%) + 40% rata-rata nilai mapel + 15% mutaba'ah (ibadah & adab)
//   − pelanggaran (v6.66: kehadiran halaqah dihapus atas permintaan pengguna) (Sedang & Berat: tiap 10 poin = −1, maks. −5). Total tidak bisa > 100.
// Periode: Tengah semester (UTS, ujian tahfidz mid, data sampai tanggal mid) / Akhir semester (nilai akhir, ujian smt).
// Ranking umum = semua santri Pondok 29 + 21; per kelas = tingkat (9A & 9B = Kelas 9). Nilai sama = nomor sama.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { html, useApp, SubHeader, Card, Seg, Icon, Kerangka, Empty } from "./ui.js";
import { S, get, all } from "./store.js";
import * as L from "./logic.js";
import { aksesBap } from "./rekap_pimpinan.js";
import { DATA } from "./data.js";

export const BOBOT = [["th", "Total hafalan", 15], ["uj", "Ujian tahfidz", 15], ["cp", "Target hafalan semester", 15], ["mp", "Nilai mapel", 40], ["mt", "Mutaba'ah", 15]];
// v25.3 (pengguna 31 Des 2026) bagian Mutaba'ah = rata-rata Kehadiran halaqah, Ibadah, dan Adab, angka yang sama dengan layar lain; salah satu belum ada = belum diberi peringkat.
// Periode sebelum L.ABSEN_MULAI: rata-rata ibadah dan adab seperti dulu (sudah dipotong di L.mutPersen bila hari terisi < 80%).
const MAPEL = ["fiqih", "it", "bing", "karakter"];
const rata = a => { const x = a.filter(v => v != null && v !== "" && !isNaN(v)).map(Number); return x.length ? x.reduce((p, q) => p + q, 0) / x.length : null; };
export const tingkat = k => (String(k || "").match(/\d+/) || [""])[0];
const tingkatPel = b => b.tingkat || ((DATA.pelanggaran || []).find(p => p.id === b.pelanggaran) || {}).tingkat || "";

// target total hafalan menurut kelas: Kelas 7 = 10, Kelas 8 = 20, Kelas 9 = 30 juz (tidak berubah per semester)
export function targetTotalJuz(kelas) { const t = Number(tingkat(kelas)); if (!t) return null; const th = Math.max(1, Math.min(3, t - 6)); return th * 10; } // tetap sepanjang tahun (pengguna v6.67)
export function nilaiRanking(s, jenis) {
  const mid = jenis === "mid", rg = L.periodeRange(mid ? "mid" : "semester"), r = L.rentangHitung(rg);
  const nt = L.nilaiUjian(s.id)[mid ? "mid" : "smt"] || {}, uj = rata(Object.values(nt));
  let cp;
  if (mid) { const hal = L.hafalanDalam(s.id, rg).baris / 15, t = L.targetHal("mid"); cp = t ? Math.min(100, (hal / t) * 100) : null; }
  else cp = L.capaianJuz(s).pct; // maks. 100%
  const mj = targetTotalJuz(s.kelas), th = mj ? Math.min(100, (L.hafalan(s).jumlah / mj) * 100) : null;
  const ids = (L.mapelKelas(s.kelas) || []).length ? L.mapelKelas(s.kelas) : MAPEL;
  const mp = rata(ids.map(id => { const n = L.nilaiAkhir(s.id, id) || {}; return mid ? n.pts : n.akhir; }));
  const m = L.mutPersen(s.id, rg), baru = L.hitunganBaru(rg), hq = baru ? L.kehadiranHalaqah(s.id, rg).pct : null, mtIsi = baru ? [["halaqah", hq], ["ibadah", m.ibadah], ["adab", m.adab]] : null;
  const mt = baru ? (mtIsi.every(x => x[1] != null) ? Math.round(rata(mtIsi.map(x => x[1]))) : null) : rata([m.ibadah, m.adab]);
  const pel = r.kosong ? [] : all("bap").filter(b => b.santri === s.id && b.tanggal >= r.dari && b.tanggal <= r.sampai && tingkatPel(b) && tingkatPel(b) !== "Ringan");
  const poin = pel.reduce((n, b) => n + (Number(b.poin) || 0), 0), kurang = Math.min(5, poin / 10);
  const k = { th, uj, cp, mp, mt }, belum = BOBOT.filter(([id]) => k[id] == null).map(([, t]) => t);
  // v25.3 lebih dari separuh pertemuannya sakit: nilainya belum mewakili, tidak ikut peringkat
  if (baru && ![L.kehadiranHalaqah(s.id, rg), L.kehadiranKelas(s.id, null, rg)].every(L.dataCukup)) belum.push("Data kehadiran belum cukup");
  const total = belum.length ? null : Math.max(0, BOBOT.reduce((n, [id, , w]) => n + (k[id] * w) / 100, 0) - kurang);
  return { s, k, mtIsi, poin, kurang, belum, total: total == null ? null : Math.round(total * 10) / 10 }; // dibulatkan 1 desimal: yang tampil sama = peringkat sama
}

function susunRanking(l) {
  const ok = l.filter(x => x.total != null).sort((a, b) => b.total - a.total || a.s.nama.localeCompare(b.s.nama, "id"));
  let no = 0, akhir = null; ok.forEach((x, i) => { if (x.total !== akhir) { no = i + 1; akhir = x.total; } x.no = no; });
  return { ok, belum: l.filter(x => x.total == null).sort((a, b) => a.s.nama.localeCompare(b.s.nama, "id")) };
}
export function hitungRanking(jenis) { return susunRanking(L.santriList().map(s => nilaiRanking(s, jenis))); }
// v8.24: dihitung bertahap (±40 ms per giliran) agar layar tidak macet di HP saat data banyak
function hitungBertahap(jenis, selesai) {
  const sn = L.santriList(), l = []; let i = 0, mati = false, t = 0;
  const giliran = () => { if (mati) return; const awal = performance.now(); while (i < sn.length && performance.now() - awal < 40) l.push(nilaiRanking(sn[i++], jenis)); if (i < sn.length) t = setTimeout(giliran, 0); else selesai(susunRanking(l)); };
  t = setTimeout(giliran, 30); return () => { mati = true; clearTimeout(t); };
}
const beriNomor = l => { let no = 0, akhir = null; return l.map((x, i) => { if (x.total !== akhir) { no = i + 1; akhir = x.total; } return { ...x, no }; }); };
const fmt = v => (v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("id-ID"));
const medali = n => (n === 1 ? "emas" : n === 2 ? "perak" : n === 3 ? "perunggu" : "");

export function RankingPrestasi() {
  useApp();
  if (!aksesBap()) return html`<${SubHeader} title="Ranking Prestasi" /><div class="wrap"><${Card}><${Empty} t="Peringkat dihitung bersama poin pelanggaran santri, jadi dibuka di akun Wadir Kurikulum dan Wadir Kesantrian." icon="star" /></${Card}></div>`; // v19.9 Mudir & Yayasan: rekap saja
  return html`<${RankingIsi} />`;
}
function RankingIsi() {
  useApp();
  const sm = L.semesterKini(), [jenis, setJenis] = useState(L.today() <= sm.mid ? "mid" : "semester"), [kls, setKls] = useState("umum"), [buka, setBuka] = useState(null), [cara, setCara] = useState(false);
  const [hasil, setHasil] = useState(null);
  const jLalu = useRef(jenis);
  useEffect(() => { if (jLalu.current !== jenis) { jLalu.current = jenis; setHasil(null); } return hitungBertahap(jenis, setHasil); }, [jenis, S.ver]); // data berubah: hasil lama tetap tampil sampai yang baru siap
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
      ${terbuka ? html`<div class="rk-rinci">${BOBOT.map(([id, t, w]) => html`<div><span>${t} <i>${w}%</i>${id === "mt" && x.mtIsi ? html`<small>${x.mtIsi.map(([n, v]) => `${n} ${v == null ? "belum ada" : v}`).join(", ")}</small>` : null}</span><b>${fmt(x.k[id])}${id === "th" || id === "cp" || id === "mt" || id === "hh" ? "%" : ""}</b></div>`)}
        <div><span>Pengurangan pelanggaran${x.poin ? html` <i>${x.poin} poin</i>` : null}</span><b>${x.kurang ? "−" + fmt(x.kurang) : "0"}</b></div></div>` : null}
    </div>`; };
  return html`<${SubHeader} title="Ranking Prestasi" sub=${(jenis === "mid" ? "Tengah semester " : "Akhir semester ") + sm.nama} />
    <div class="wrap">
      <${Seg} items=${[["mid", "Tengah semester"], ["semester", "Akhir semester"]]} value=${jenis} onChange=${v => { setJenis(v); setBuka(null); }} />
      <div style="height:8px"></div>
      <${Seg} small items=${[["umum", "Umum"], ...tingkatAda.map(t => [t, "Kelas " + t])]} value=${kls} onChange=${v => { setKls(v); setBuka(null); }} />
      <button class="rk-cara" onClick=${() => setCara(!cara)}><${Icon} n="list" s=${16} /> Cara menghitung <${Icon} n=${cara ? "up" : "down"} s=${16} /></button>
      ${cara ? html`<${Card}><div class="rk-bobot">${BOBOT.map(([, t, w]) => html`<div><span>${t}</span><b>${w}%</b></div>`)}</div>
        <p class="rk-ket">${jenis === "mid" ? "Tengah semester memakai nilai UTS, ujian tahfidz tengah semester, dan data sampai tanggal tengah semester." : "Akhir semester memakai nilai akhir mapel, ujian tahfidz semester, dan data satu semester."} Total hafalan dibandingkan dengan target sesuai kelas (Kelas 7 = ${targetTotalJuz("7")} juz, Kelas 8 = ${targetTotalJuz("8")} juz, Kelas 9 = ${targetTotalJuz("9")} juz), paling tinggi 100%. Target hafalan semester paling tinggi 100%. Pelanggaran sedang & berat (bukan ringan) mengurangi nilai: tiap 10 poin −1, paling banyak −5. Nilai sama mendapat peringkat sama.</p></${Card}>` : null}
      ${!daftar ? html`<${Card}><${Kerangka} n=${6} /></${Card}>` : html`
        <${Card} title=${kls === "umum" ? "Ranking umum · semua santri" : "Ranking Kelas " + kls} right=${html`<small>${daftar.ok.length} santri</small>`}>
          ${daftar.ok.length ? html`<div class="rk-list">${daftar.ok.map(baris)}</div>` : html`<${Empty} t="Belum ada santri dengan data lengkap." icon="award" />`}
        </${Card}>
        ${daftar.belum.length ? html`<${Card} title="Belum lengkap" right=${html`<small>${daftar.belum.length} santri</small>`}>
          <p class="rk-ket" style="margin-top:0">Belum diberi peringkat karena ada data yang belum diisi.</p>
          <div class="rk-list">${daftar.belum.map(x => html`<div class="rk-row kosong"><span class="rk-no">–</span><span class="rk-nm"><b>${x.s.nama}</b><small>Kelas ${x.s.kelas} · belum: ${x.belum.join(", ")}</small></span></div>`)}</div></${Card}>` : null}`}
    </div>`;
}
