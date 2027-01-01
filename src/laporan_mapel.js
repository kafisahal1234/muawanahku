// Laporan Guru Mapel yang sederhana (disetujui pemilik 1 Jan 2027): satu layar untuk semua yang dulu terpisah di
// Laporan Berkala, Rekap Kelas, dan Kinerja. Urutannya tetap: yang perlu dilengkapi (dengan tombolnya) → tiga angka → per kelas → per santri.
// Tidak ada rumus baru di sini: angka dari evMapel dan L.kinerjaMapel, sama dengan laporan Wadir.
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Empty, Kerangka, Sheet } from "./ui.js";
import { all, get, verInti } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { evMapel, denganLalu } from "./evaluasi.js";
import { cariLaporan, tandaiDibaca, daftarTerbit, teksLaporan } from "./laporan.js";
import { Daftar } from "./s_laporan.js";
import { konteksTL } from "./tindak_lanjut.js";
import { bukaRincian } from "./rincian_nilai.js";
import { Unduhan, tabelMapel } from "./s_rekapmodul.js";
import { progresSilabus, kataProgres, smtKode } from "./silabus_hitung.js";
import { KET_HADIR } from "./aturan_nilai.js";
import { aiAda } from "./ai.js";

// akun yang tugasnya hanya mengajar mapel: menu Laporan langsung membuka layar ini (peran lain: laporan_staf.js)
export const guruMapelSaja = m => !!m && (m.ajar || []).length > 0 && (m.roles || []).length > 0 && m.roles.every(r => r === "guru_mapel");
const namaMp = id => (L.mapelById(id) || {}).nama || id;
const P = v => (v == null ? "–" : v + "%");
const batasHari = rg => (rg.sampai < L.today() ? rg.sampai : L.today());
export const pasanganSaya = m => ((m && m.ajar) || []).map(x => [...x]);

// ---------- periode ----------
// dibuka di bulan terakhir yang sudah ada absennya; belum ada sama sekali = bulan terakhir yang ada jadwalnya
export function periodeAwal(gid) {
  const b = L.bulanPilihan(), k = b.map(t => L.kinerjaMapel(gid, L.periodeRange("bulanan", t)));
  const i = k.findIndex(x => x.absen), j = k.findIndex(x => x.sesi);
  return { jenis: "bulanan", ref: b[i >= 0 ? i : j >= 0 ? j : 0] };
}
export function PilihPeriode({ pil, onPilih }) {
  const [buka, setBuka] = useState(false), sm = L.semesterKini(), rg = L.periodeRange(pil.jenis, pil.ref);
  const Op = ({ j, r, t, k }) => { const on = pil.jenis === j && (j !== "bulanan" || pil.ref.slice(0, 7) === r.slice(0, 7));
    return html`<button type="button" class=${"per-op" + (on ? " on" : "")} onClick=${() => { onPilih({ jenis: j, ref: r }); setBuka(false); }}><span><b>${t}</b>${k ? html`<small>${k}</small>` : null}</span>${on ? html`<${Icon} n="check" s=${20} />` : null}</button>`; };
  return html`<div class="lm-per"><b>${rg.label}</b><button type="button" onClick=${() => setBuka(true)}>Ganti waktu<${Icon} n="down" s=${16} /></button></div>
    <${Sheet} open=${buka} title="Pilih waktu" onClose=${() => setBuka(false)}>
      ${L.bulanPilihan().map(b => html`<${Op} key=${b} j="bulanan" r=${b} t=${L.periodeRange("bulanan", b).label} />`)}
      <${Op} j="pekanan" r=${L.today()} t="Pekan ini" />
      <${Op} j="mid" r=${L.today()} t=${`Tengah semester ${sm.nama.toLowerCase()}`} k=${`${L.fmtShort(sm.mulai)} sampai ${L.fmtShort(sm.mid)}`} />
      <${Op} j="semester" r=${L.today()} t=${`Semester ${sm.nama.toLowerCase()}`} k=${`${L.fmtShort(sm.mulai)} sampai ${L.fmtShort(sm.selesai)}`} /></${Sheet}>`;
}

// ---------- yang perlu dilengkapi ----------
// nilai baru ditagih saat waktunya: UTS sesudah tengah semester, semua nilai mulai dua pekan sebelum akhir semester
const tahapNilai = t => { const sm = L.semesterKini(t); return t >= L.addDays(sm.selesai, -14) ? "smt" : t >= sm.mid ? "mid" : null; };
// pertemuan: [{ tgl, j, d }] milik guru, yang jamnya sudah lewat dan gurunya tidak izin
export function pertemuanBelum(gid, rg, mapel) {
  const izin = new Set(all("izinGuru").filter(i => i.guru === gid).map(i => i.tanggal)), kini = L.today(), jam = L.jamKini(), absen = [], jurnal = [];
  L.hariAktifDalam(rg, "kbm").forEach(tgl => L.jadwalHari(tgl).filter(j => j.guru === gid && (!mapel || j.mapel === mapel)).forEach(j => {
    const d = get("absenKelas", L.absenKelasKey(j.id, tgl));
    if (d) { if (!d.materi) jurnal.push({ tgl, j }); } else if (!izin.has(tgl) && (tgl < kini || ((L.jamById(j.jam) || {}).mulai || "") <= jam)) absen.push({ tgl, j }); }));
  return { absen: absen.reverse(), jurnal: jurnal.reverse() };
}
const tglHari = t => L.fmtTgl(t, false);
export function barisPertemuan(gid, rg, mapel, banyak) {
  const b = pertemuanBelum(gid, rg, mapel), buat = (x, kata, layar) => ({ k: kata + x.j.id + x.tgl, t: `${kata} kelas ${x.j.kelas}`, s: `${banyak ? namaMp(x.j.mapel) + ", " : ""}${tglHari(x.tgl)}`, tgl: x.tgl, go: () => nav.go(layar, { jid: x.j.id, kelas: x.j.kelas, mapel: x.j.mapel, tgl: x.tgl }) });
  return [...b.absen.map(x => buat(x, "Absen", "absenKelas")), ...b.jurnal.map(x => buat(x, "Jurnal", "jurnalKelas"))].sort((x, y) => y.tgl.localeCompare(x.tgl));
}
export function kurangKelas(mp, k, ref) {
  const tahap = tahapNilai(ref); if (!tahap) return { n: 0, apa: [] };
  return L.denganSemester(ref, () => { const c = L.santriKelas(k).map(s => L.kurangNilai(s.id, mp, tahap)).filter(x => x.length); return { n: c.length, apa: [...new Set(c.flat())] }; });
}
const teksKurang = x => (x.apa.length === 1 && x.apa[0] === "belum dinilai sama sekali" ? `${x.n} santri belum dinilai` : `${x.n} santri belum lengkap${x.apa.length <= 3 ? `: ${x.apa.filter(a => a !== "belum dinilai sama sekali").join(", ")}` : ""}`);
export function barisNilai(pairs, rg, banyak) {
  const ref = batasHari(rg), bisa = L.kodeSemester(ref) === L.kodeSemester(L.today());
  return pairs.map(([mp, k]) => ({ mp, k, x: kurangKelas(mp, k, ref) })).filter(o => o.x.n).map(o => ({ k: "n" + o.mp + o.k, t: `Nilai kelas ${o.k}`, s: `${banyak ? namaMp(o.mp) + ", " : ""}${teksKurang(o.x)}`, go: bisa ? () => nav.go("nilaiMapel", { mapel: o.mp, kelas: o.k }) : null }));
}
export function DaftarIsi({ judul, rows, kosong, awal = 5 }) {
  const [semua, setSemua] = useState(false), l = semua ? rows : rows.slice(0, awal);
  if (!rows.length) return kosong ? html`<${Card} cls="lm-aman"><${Icon} n="check" s=${20} /><b>${kosong}</b></${Card}>` : null;
  return html`<${Card} title=${`${judul} (${rows.length})`} cls="lm-kurang">${l.map(r => html`<div class="lm-r" key=${r.k}><span><b>${r.t}</b><small>${r.s}</small></span>${r.go ? html`<button type="button" class="lm-isi" aria-label=${`Isi ${r.t}, ${r.s}`} onClick=${r.go}>Isi</button>` : null}</div>`)}
    ${rows.length > awal ? html`<button type="button" class="lm-semua" onClick=${() => setSemua(!semua)}>${semua ? "Ringkas" : `Lihat semua ${rows.length}`}</button>` : null}</${Card}>`;
}
const Angka3 = ({ l }) => html`<${Card} cls="lm-angka">${l.map(([v, t, go]) => (go ? html`<button type="button" onClick=${go}><b>${v}</b><small>${t}</small></button>` : html`<div><b>${v}</b><small>${t}</small></div>`))}</${Card}>`;
export const Baris = ({ t, s, go, r }) => html`<button type="button" class="lm-b" onClick=${go}><span><b>${t}</b>${s ? html`<small>${s}</small>` : null}</span>${r || null}<${Icon} n="right" s=${18} /></button>`;
const hadirEv = ev => { const x = (ev.ringkas || []).find(r => r.k === "kh"); return x ? x.v : null; };
// layar tampil dulu, hitungan menyusul
export function useHitung(fn, kunci) {
  const [siap, setSiap] = useState(false); useEffect(() => { const h = setTimeout(() => setSiap(true), 30); return () => clearTimeout(h); }, []);
  return useMemo(() => (siap ? fn() : null), [siap, kunci, verInti()]);
}

// ---------- layar utama ----------
export function LaporanMapel({ id, kelas, mapel, jenis, ref }) {
  useApp();
  const m = me(), lap = id ? cariLaporan(id) : null;
  const [pil, setPil] = useState(() => (lap ? { jenis: lap.jenis, ref: lap.rg.dari } : jenis ? { jenis, ref } : periodeAwal(m.id)));
  const pilih = p => { if (nav.top) Object.assign(nav.top.params || {}, { id: undefined, jenis: p.jenis, ref: p.ref }); setPil(p); }; // diingat saat kembali dari halaman kelas
  useEffect(() => { daftarTerbit().forEach(x => tandaiDibaca(x.id)); }, []);
  const rg = L.periodeRange(pil.jenis, pil.ref), pairs = pasanganSaya(m);
  return kelas ? html`<${SatuKelas} mp=${mapel} k=${kelas} rg=${rg} pil=${pil} pilih=${pilih} />` : html`<${Semua} m=${m} pairs=${pairs} rg=${rg} pil=${pil} pilih=${pilih} />`;
}
function Semua({ m, pairs, rg, pil, pilih }) {
  const mps = [...new Set(pairs.map(p => p[0]))], banyak = mps.length > 1, ref = batasHari(rg);
  const h = useHitung(() => { const k = L.kinerjaMapel(m.id, rg), ev = evMapel(pairs, rg);
    return { k, ev, rows: [...barisPertemuan(m.id, rg, null, banyak), ...barisNilai(pairs, rg, banyak)],
      kelas: pairs.map(([mp, kl]) => ({ mp, kl, kj: L.kinerjaMapel(m.id, rg, kl), kh: hadirEv(evMapel([[mp, kl]], rg)), kurang: kurangKelas(mp, kl, ref).n, sil: progresSilabus(mp, kl, { smt: smtKode(ref), tgl: ref }) })) }; }, rg.dari + rg.sampai);
  const sub = x => [x.kh == null ? "Belum ada absen" : `Hadir ${x.kh}%`, x.kurang ? `nilai kurang ${x.kurang} santri` : "", x.sil.status === "disetujui" && x.sil.tertinggal ? kataProgres(x.sil)[0].toLowerCase() : ""].filter(Boolean).join(", ");
  return html`<${SubHeader} title=${guruMapelSaja(m) ? "Laporan" : "Laporan mengajar"} sub=${`${mps.map(namaMp).join(", ")}, ${pairs.length} kelas`} />
    <div class="wrap lm"><${PilihPeriode} pil=${pil} onPilih=${pilih} />
      ${!pairs.length ? html`<${Card}><${Empty} t="Akun ini belum mengajar mapel." icon="chart" /></${Card}>` : !h ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : html`
      ${!h.k.sesi ? html`<${Card}><${Empty} t="Tidak ada jadwal mengajar pada waktu ini." icon="calendar" /></${Card}>` : null}
      <${DaftarIsi} key=${rg.dari + rg.sampai} judul="Perlu dilengkapi" rows=${h.rows} kosong=${h.k.sesi ? "Alhamdulillah, semuanya sudah terisi." : ""} />
      ${h.k.sesi ? html`<${Angka3} l=${[[`${h.k.absen} dari ${h.k.sesi}`, "pertemuan diabsen"], [`${h.k.jurnal} dari ${h.k.sesi}`, "jurnal terisi"], [P(hadirEv(h.ev)), "santri hadir"]]} />` : null}
      <${Card} title="Per kelas">${h.kelas.map(x => html`<${Baris} key=${x.mp + x.kl} t=${`${banyak ? namaMp(x.mp) + " " : "Kelas "}${x.kl}`} s=${sub(x)} go=${() => nav.go("laporanMapel", { mapel: x.mp, kelas: x.kl, jenis: pil.jenis, ref: pil.ref })} />`)}</${Card}>
      ${guruMapelSaja(m) || aiAda() ? html`<${Card}>${guruMapelSaja(m) ? html`<${Baris} t="Kinerja saya" s="Nilai tiap bulan dan asalnya" go=${() => nav.go("kinerja", { tab: "saya" })} />` : null}
        ${aiAda() ? html`<${Baris} t="Bahas dengan Asisten AI" go=${() => { const ev = evMapel(pairs, rg, { judul: "Kelas yang Anda ajar" }), l = { judul: "Laporan Guru Mapel", label: rg.label }; nav.go("asisten", { tanya: `Bahas laporan mengajar ${rg.label} ini: apa yang paling penting diperbaiki?`, lampiran: { nama: `${l.judul} · ${l.label}`, teks: teksLaporan(l, [ev]) } }); }} />` : null}</${Card}>` : null}
      <${Unduhan} judul="Laporan Mapel" rg=${rg} tabel=${() => L.denganSemester(ref, () => tabelMapel(pairs, rg))} ttd="mapel" />`}</div>`;
}
function SatuKelas({ mp, k, rg, pil, pilih }) {
  const m = me(), list = L.santriKelas(k), ref = batasHari(rg);
  const h = useHitung(() => { const ev = denganLalu(x => evMapel([[mp, k]], x, { nilai: true }), pil.jenis, rg), g = L.pengampu(mp, k), kj = L.kinerjaMapel(g ? g.id : m.id, rg, k);
    return { ev, kj, tl: konteksTL(ev), santri: ev.perhatian.filter(p => p.jenis === "santri"), l: L.denganSemester(ref, () => list.map(s => ({ s, kh: L.kehadiranKelas(s.id, mp, rg), na: L.nilaiLengkap(s.id, mp) ? (L.nilaiAkhir(s.id, mp) || {}).akhir : null }))) }; }, rg.dari + rg.sampai + mp + k);
  const nilai = h ? h.l.map(x => x.na).filter(x => x != null) : [], adaNilai = nilai.length > 0;
  const urut = h ? [...h.l].sort((a, b) => a.s.nama.localeCompare(b.s.nama)) : [];
  return html`<${SubHeader} title=${`Kelas ${k}`} sub=${`${namaMp(mp)}, ${list.length} santri`} />
    <div class="wrap lm"><${PilihPeriode} pil=${pil} onPilih=${pilih} />
      ${!h ? html`<${Card}><${Kerangka} n=${6} /></${Card}>` : html`
      <${Angka3} l=${[[h.kj.sesi ? `${h.kj.absen} dari ${h.kj.sesi}` : "–", "pertemuan diabsen"], [P(hadirEv(h.ev)), "santri hadir", h.kj.absen ? () => bukaRincian({ j: "kelas", list }, rg, mp) : null], [adaNilai ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : "–", adaNilai ? "rata-rata nilai" : "nilai belum lengkap"]]} />
      ${h.santri.length ? html`<${Card} cls="lm-santri"><${Daftar} judul="Santri perlu diperhatikan" nada="merah" items=${h.santri} link=${true} awal=${5} tl=${h.tl} isi=${p => html`<span class="evx-isu">${p.isu.map(t => html`<span>${t}</span>`)}</span>`} /></${Card}>` : null}
      <${Card} title=${`Semua santri (${list.length})`}><div class=${"lm-t" + (adaNilai ? "" : " satu")}><div class="lm-th"><span>Nama</span><span>Hadir</span>${adaNilai ? html`<span>Nilai</span>` : null}</div>
        ${urut.map(({ s, kh, na }) => html`<button type="button" class="lm-tr" key=${s.id} onClick=${() => bukaRincian({ j: "kelas", sid: s.id }, rg, mp)}><span><b>${s.nama}</b>${kh.T || kh.I || kh.S || kh.A ? html`<small>${L.teksAbsen(kh, "pertemuan")}</small>` : null}</span><em>${P(kh.pct)}</em>${adaNilai ? html`<em class=${na != null && na < L.KKM ? "merah" : ""}>${na ?? "–"}</em>` : null}</button>`)}</div>
        <p class="lm-ket">${KET_HADIR()}</p></${Card}>
      <${Unduhan} judul=${`Laporan ${namaMp(mp)} Kelas ${k}`} rg=${rg} tabel=${() => L.denganSemester(ref, () => tabelMapel([[mp, k]], rg))} ttd="mapel" />`}</div>`;
}
