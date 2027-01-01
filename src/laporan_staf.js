// Laporan semua staf selain Guru Mapel murni (permintaan pemilik 1 Jan 2027: satu bentuk laporan, tidak berbelit).
// Urutannya sama untuk semua peran: waktu → yang perlu dilengkapi sendiri → yang perlu ditindak → per bidang (ketuk = layar rinciannya).
// Tanpa rumus baru: isi dari susunLaporan (evaluasi.js), sama dengan angka di layar per bidang.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Empty, Kerangka } from "./ui.js";
import { get, all } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { daftarTerbit, cariLaporan, tandaiDibaca, bolehLaporan, teksLaporan, KELOMPOK } from "./laporan.js";
import { LembarUnduh, useTugas, useBertahap } from "./s_laporan.js";
import { konteksTL, PilTL, LembarTL, statusTL, docTL, bolehRapat } from "./tindak_lanjut.js";
import { PilihPeriode, DaftarIsi, Baris, useHitung, barisPertemuan, barisNilai, pasanganSaya } from "./laporan_mapel.js";
import { aiAda } from "./ai.js";

const keMenit = j => { const x = String(j || "").match(/(\d{1,2})[.:](\d{2})/); return x ? +x[1] * 60 + +x[2] : 9999; };
// isian milik akun ini yang belum ada dan masih bisa diisi
function belumDiisi(m, rg) {
  const kini = L.today(), w = L.sekarangWib(), mnt = w.getHours() * 60 + w.getMinutes(), st = L.setelan(), izin = new Set(all("izinGuru").filter(i => i.guru === m.id).map(i => i.tanggal)), out = [];
  const tambah = (tgl, t, s, go) => out.push({ k: t + tgl + s, t, s, tgl, go });
  L.HALAQAH.filter(h => h.guru === m.id).forEach(h => { const p = L.pondokHalaqah(h) || undefined;
    L.hariAktifDalam(rg, "halaqah", p).filter(t => !izin.has(t)).forEach(t => L.sesiHari(t, p).forEach(se => { if (!get("absenHalaqah", L.halaqahKey(h.id, t, se)) && (t < kini || keMenit((st.jamHalaqah || {})[se]) <= mnt)) tambah(t, `Absen halaqah ${se}`, L.fmtTgl(t, false), () => nav.go("absenHalaqah", { sesi: se, tgl: t })); })); });
  L.ASRAMA.filter(a => a.musyrif === m.id).forEach(a => { const l = L.santriAsrama(a.id), p = a.pondok || undefined;
    L.hariAktifDalam(rg, "mutabaah", p).filter(t => (t === kini ? keMenit(st.jamMutabaah) <= mnt : L.bisaRapel(t, p)) && !L.mutTidakDinilai(a.id, t)).forEach(t => { const n = l.filter(s => !get("mutabaah", L.mutKey(s.id, t)) && !L.alasanTidakDinilai(s.id, t)).length;
      if (n) tambah(t, "Mutaba'ah", `${L.fmtTgl(t, false)}, ${n} santri`, () => nav.go("mutabaah", { tgl: t })); }); });
  const pairs = pasanganSaya(m), banyak = new Set(pairs.map(x => x[0])).size > 1;
  return [...[...out, ...(pairs.length ? barisPertemuan(m.id, rg, null, banyak) : [])].sort((x, y) => y.tgl.localeCompare(x.tgl)), ...(pairs.length ? barisNilai(pairs, rg, banyak) : [])];
}
// butir "perlu ditindak" semua bidang digilir satu-satu supaya tiap bidang terwakili; yang sudah selesai tidak ditampilkan
function perluTindak(evs) {
  const g = evs.filter(e => e && !e.banding).map(ev => { const tl = konteksTL(ev); return ev.perhatian.map(it => ({ it, tl, bidang: ev.judul, kunci: ev.kunci || ev.judul })).filter(x => !tl || statusTL(docTL(tl.periode, tl.bidang, x.it)) !== "selesai"); }), out = [];
  for (let i = 0; g.some(l => i < l.length); i++) g.forEach(l => { if (l[i]) out.push(l[i]); });
  // santri yang sama bisa muncul di laporan asrama dan laporan pondok pada bidang yang sama: cukup satu baris, isunya digabung
  const satu = new Map(); out.forEach(x => { const k = [x.kunci, x.it.jenis || "", x.it.id || x.it.nama].join("|"), y = satu.get(k); satu.set(k, y ? { ...y, it: { ...y.it, isu: [...new Set([...y.it.isu, ...x.it.isu])] } } : x); });
  return [...satu.values()];
}
function Tindak({ rows, selesai }) {
  const [semua, setSemua] = useState(false), [pilih, setPilih] = useState(null);
  if (!rows.length) return selesai ? html`<${Card} cls="lm-aman"><${Icon} n="check" s=${20} /><b>Alhamdulillah, tidak ada yang perlu ditindak.</b></${Card}>` : null;
  return html`<${Card} title=${`Perlu ditindak${selesai ? ` (${rows.length})` : ""}`} cls="lm-santri"><ul class="evx-ls lm-tl">${(semua ? rows : rows.slice(0, 3)).map(x => html`<li key=${x.kunci + (x.it.id || x.it.nama) + (x.it.jenis || "")}><button type="button" class="evx-row" onClick=${() => (x.tl && x.tl.mode === "penuh" ? setPilih(x) : x.it.id && nav.go("profilAkun", { jenis: x.it.jenis, id: x.it.id }))}>
      <span class="evx-nm"><b>${x.it.nama}</b><small>${x.it.sub || x.bidang}</small></span>${x.tl && x.tl.mode === "penuh" ? html`<${PilTL} periode=${x.tl.periode} bidang=${x.tl.bidang} it=${x.it} />` : null}<span class="evx-isu">${(semua ? x.it.isu : x.it.isu.slice(0, 2)).map(t => html`<span>${t}</span>`)}${!semua && x.it.isu.length > 2 ? html`<small>dan ${x.it.isu.length - 2} lagi</small>` : null}</span></button></li>`)}</ul>
    ${rows.length > 3 ? html`<button type="button" class="lm-semua" onClick=${() => setSemua(!semua)}>${semua ? "Ringkas" : `Lihat semua ${rows.length}`}</button>` : null}
    ${pilih ? html`<${LembarTL} periode=${pilih.tl.periode} bidang=${pilih.tl.bidang} it=${pilih.it} onClose=${() => setPilih(null)} />` : null}</${Card}>`;
}
const PD = / · (Pondok \d+)$/;
// satu baris per bidang; bagian yang membuka layar yang sama (misalnya dua pondok milik Mudir) digabung
function susunBidang(tugas, evs) {
  const g = new Map(); tugas.forEach((t, i) => { if (!t.buka) return; const k = JSON.stringify(t.buka); if (!g.has(k)) g.set(k, { ...t, l: [] }); g.get(k).l.push([t, evs[i]]); });
  const urut = k => KELOMPOK.findIndex(x => x[0] === k);
  return [...g.values()].sort((a, b) => urut(a.kelompok) - urut(b.kelompok)).map(x => {
    const siap = x.l.every(y => y[1]), teks = ([t, ev], n) => (ev.banding ? ev.banding.slice(0, 1).map(b => `${b.t}: Pondok 29 ${b.f(b.v["29"])}, Pondok 21 ${b.f(b.v["21"])}`)[0] : ev.kosong ? "belum ada data" : (ev.ringkas || []).slice(0, n).map(r => `${r.label} ${r.teks}`).join(", "));
    return { t: x.judul.replace(PD, ""), buka: x.buka, n: siap ? x.l.reduce((n, [, ev]) => n + (ev.banding ? 0 : ev.perhatian.length), 0) : 0,
      s: !siap ? "Menghitung…" : x.l.length > 1 ? x.l.map(y => `${(y[0].judul.match(PD) || [])[1]}: ${teks(y, 1)}`) : [teks(x.l[0], 2)].map(s => s.charAt(0).toUpperCase() + s.slice(1)) };
  });
}
export function LaporanStaf({ id, jenis, ref }) {
  useApp();
  const m = me(), lap0 = id ? cariLaporan(id) : null;
  const [pil, setPil] = useState(() => (lap0 ? { jenis: lap0.jenis, ref: lap0.rg.dari } : jenis ? { jenis, ref } : { jenis: "bulanan", ref: L.bulanTerisi() })), [unduh, setUnduh] = useState(false);
  const pilih = p => { if (nav.top) Object.assign(nav.top.params || {}, { id: undefined, jenis: p.jenis, ref: p.ref }); setPil(p); }; // diingat saat kembali dari layar rincian
  useEffect(() => { daftarTerbit().forEach(x => tandaiDibaca(x.id)); }, []);
  const rg = L.periodeRange(pil.jenis, pil.ref), lap = cariLaporan(`${pil.jenis}:${rg.dari}`), tugas = useTugas(lap), evs = useBertahap(lap, tugas), siap = evs.filter(Boolean), selesai = siap.length === tugas.length;
  const isi = useHitung(() => belumDiisi(m, rg), rg.dari + rg.sampai), bidang = susunBidang(tugas, evs), yys = (m.roles || []).includes("yayasan");
  if (!bolehLaporan()) return html`<${SubHeader} title="Laporan" /><div class="wrap"><${Empty} t="Laporan untuk ustadz, pimpinan, dan wali santri." icon="chart" /></div>`;
  return html`<${SubHeader} title="Laporan" sub=${m.pendek || m.nama} />
    <div class="wrap lm"><${PilihPeriode} pil=${pil} onPilih=${pilih} />
      ${!tugas.length ? html`<${Card}><${Empty} t="Akun ini belum memegang halaqah, asrama, atau kelas, jadi belum ada isi laporan." icon="chart" /></${Card}>` : html`
      <${DaftarIsi} key=${"i" + rg.dari + rg.sampai} judul="Perlu dilengkapi" rows=${isi || []} />
      ${!siap.length ? html`<${Card}><${Kerangka} n=${5} /></${Card}>` : siap.every(e => e.banding) && selesai ? null : html`<${Tindak} key=${"t" + rg.dari + rg.sampai} rows=${perluTindak(evs)} selesai=${selesai} />`}
      <${Card} title="Per bidang">${bidang.map(b => html`<${Baris} key=${JSON.stringify(b.buka)} t=${b.t} s=${Array.isArray(b.s) ? b.s.map((x, i) => html`${i ? html`<br />` : null}${x}`) : b.s} r=${b.n ? html`<em class="lm-n">${b.n}</em>` : null} go=${() => nav.go(b.buka[0], { ...b.buka[1], per: { ...pil }, ...(b.buka[0] === "laporanMapel" ? pil : {}) })} />`)}
        ${yys && !tugas.some(t => t.kelompok === "kinerja") ? html`<${Baris} t="Kinerja ustadz" s="Budaya kerja dan tugas jabatan" go=${() => nav.go("kinerja")} />` : null}</${Card}>
      ${bolehRapat() || aiAda() ? html`<${Card}>${bolehRapat() ? html`<${Baris} t="Rapat evaluasi bulanan" s="Bahan rapat, tindak lanjut, dan keputusan" go=${() => nav.go("rapatEvaluasi")} />` : null}
        ${aiAda() && selesai ? html`<${Baris} t="Bahas dengan Asisten AI" go=${() => nav.go("asisten", { tanya: `Bahas laporan ${lap.label} ini: apa 3 hal terpenting untuk dievaluasi dan langkah tindak lanjut yang paling tepat?`, lampiran: { nama: `${lap.judul} · ${lap.label}`, teks: teksLaporan(lap, siap) } })} />` : null}</${Card}>` : null}
      <${Btn} kind="ghost" icon="download" onClick=${() => setUnduh(true)}>Unduh PDF</${Btn}>
      <${LembarUnduh} open=${unduh} onClose=${() => setUnduh(false)} lap=${lap} tugas=${tugas} />`}</div>`;
}
