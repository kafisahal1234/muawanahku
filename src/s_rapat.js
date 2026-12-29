// v19.8 Lembar Rapat Evaluasi Bulanan (per pondok) — layar `rapatEvaluasi {p, bulan}` untuk Mudir, Wadir, Admin.
// Isi: angka utama tiap bidang (ev* yang sama dengan Laporan Berkala/Rekap, dibanding bulan lalu secara adil), paling banyak
// 5 butir tindak lanjut per bidang beserta statusnya, ringkasan tindak lanjut bulan lalu, dan catatan "Keputusan rapat".
// mk_rapat/<pondok>_<YYYY-MM> { pondok, bulan, keputusan: [{ teks, pj, tenggat }], hadir, oleh, ts }
// Mudir Pondok 21 hanya pondoknya; Wadir Kesantrian (tanpa peran Wadir lain) hanya pondoknya.
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Btn, Empty, Seg, Field, Kerangka } from "./ui.js";
import { get, put, toast, verInti } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unduhPdf, tabelKePdf } from "./pdf.js";
import { ttdUntukPdf } from "./s_ttd.js";
import { denganLalu } from "./evaluasi.js";
import { bidangPondok, KELOMPOK } from "./laporan.js";
import { Angka, Daftar, vonis } from "./s_laporan.js";
import { SilabusRapat, barisSilabus } from "./silabus.js";
import { konteksTL, LaluTL, ringkasLalu, docTL, statusTL, STATUS_TL, namaPj, bolehRapat } from "./tindak_lanjut.js";

const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const labelBulan = b => { const [y, m] = b.split("-").map(Number); return `${BLN[m - 1]} ${y}`; };
const geserBulan = (b, n) => { const [y, m] = b.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const KEL = Object.fromEntries(KELOMPOK.map(([k, t, ic, w]) => [k, { t, ic, w }]));
const MAKS_TL = 5;

export { bolehRapat };
export function pondokRapat(m = me()) {
  if (!m) return []; const r = m.roles || [], mp = L.mudirPondok(m);
  if (mp) return mp;
  if (r.includes("wadir_tahfidz") || r.includes("wadir_kurikulum")) return ["29", "21"];
  return r.includes("wadir_kesantrian") && m.pondok ? [m.pondok] : ["29", "21"];
}

// hitung bidang satu per satu setelah layar tampil (tidak membeku); hasil disimpan sementara per versi data inti
const _simpan = new Map();
function useEvBertahap(daftar, kunci, rg) {
  const vi = verInti(), kk = i => `${nav.user ? nav.user.id : ""}|${kunci}|${vi}|${i}`, [, paksa] = useState(0);
  useEffect(() => {
    let batal = false, i = 0;
    const lanjut = () => { if (batal) return; while (i < daftar.length && _simpan.has(kk(i))) i++;
      if (i < daftar.length) { try { _simpan.set(kk(i), denganLalu(daftar[i].fn, "bulanan", rg)); } catch (e) { console.warn("rapat", e); _simpan.set(kk(i), null); } i++; }
      if (_simpan.size > 60) _simpan.delete(_simpan.keys().next().value);
      paksa(n => n + 1); if (i < daftar.length) setTimeout(lanjut, 0); };
    const r = requestAnimationFrame(() => setTimeout(lanjut, 0));
    return () => { batal = true; cancelAnimationFrame(r); };
  }, [kunci, vi]);
  return daftar.map((_, i) => (_simpan.has(kk(i)) ? _simpan.get(kk(i)) || { gagal: true } : null));
}

const selisihPendek = r => { if (r.lalu == null || r.v == null) return ""; const d = Math.round((r.v - r.lalu) * 10) / 10;
  return d ? `${d > 0 ? "naik" : "turun"} ${Math.abs(d).toLocaleString("id-ID")}${r.sat === "%" ? " poin" : r.satLalu || ""}` : "tetap"; };
const teksStatus = (tl, it) => { const d = docTL(tl.periode, tl.bidang, it), pj = namaPj((d && d.pj) || it.pj); return [STATUS_TL[statusTL(d)][0], pj || "—"]; };

function unduhRapat({ p, bulan, rg, daftar, evs, rapat }) {
  const judul = "Lembar Rapat Evaluasi Bulanan", m = me();
  const angka = daftar.map((b, i) => { const ev = evs[i]; if (!ev || ev.gagal) return [b.judul, "Belum bisa dihitung", "—"];
    const lalu = ringkasLalu(ev);
    return [b.judul, ev.ringkas.slice(0, 6).map(r => `${r.label}: ${r.teks}${r.lalu != null ? ` (${selisihPendek(r)})` : ""}`).join("\n"), lalu && lalu.n ? `${lalu.selesai} selesai, ${lalu.belum} belum` : "—"]; });
  const tl = []; daftar.forEach((b, i) => { const ev = evs[i], k = ev && konteksTL(ev); if (!ev || !k) return;
    ev.perhatian.slice(0, 3).forEach(it => { const [st, pj] = teksStatus(k, it); tl.push([tl.length + 1, b.judul, it.nama, it.isu.slice(0, 2).join("; "), pj, st]); }); });
  const sl = (evs.find(e => e && e.silabus) || {}).silabus;
  const kep = ((rapat && rapat.keputusan) || []).filter(k => k.teks).map((k, n) => [n + 1, k.teks, namaPj(k.pj) || "—", k.tenggat ? L.fmtTgl(k.tenggat, false) : "—"]);
  unduhPdf(`${judul} - Pondok ${p} - ${labelBulan(bulan)}`, () => tabelKePdf({ judul, sub: `Pondok ${p} · ${labelBulan(bulan)}`,
    catatan: `Angka dihitung otomatis oleh MuawanahQu dari data yang diinput para ustadz (sama dengan Laporan Berkala bulanan), dibanding bulan lalu.${rapat && rapat.hadir ? " Hadir: " + rapat.hadir + "." : ""}`,
    oleh: `Dicetak oleh ${m ? m.nama : ""}, ${L.fmtTgl(L.today())} · MuawanahQu`, ttd: ttdUntukPdf("rapat"),
    bagian: [
      { judul: "Angka utama per bidang", kol: ["Bidang", "Angka utama (dibanding bulan lalu)", "Tindak lanjut bulan lalu"], rows: angka },
      { judul: "Perlu tindak lanjut (3 teratas per bidang)", kol: ["No", "Bidang", "Nama", "Masalah", "PJ", "Status"], rows: tl },
      ...(sl ? [{ judul: "Kemajuan silabus", kol: ["No", "Mapel", "Kelas", "Materi tuntas", "Persen", "Keadaan"], rows: barisSilabus(sl.pairs, sl.tgl) }] : []),
      { judul: "Keputusan rapat", kol: ["No", "Keputusan", "PJ", "Tenggat"], rows: kep },
    ] }));
}

// ---------- catatan keputusan rapat ----------
const pilihanStaf = () => L.staffAktif().filter(st => st.id !== "admin").sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
function KeputusanRapat({ p, bulan, rapat }) {
  const awal = () => ({ keputusan: (rapat && rapat.keputusan && rapat.keputusan.length ? rapat.keputusan : [{ teks: "", pj: "", tenggat: "" }]).map(k => ({ ...k })), hadir: (rapat && rapat.hadir) || "" });
  const [f, setF] = useState(awal), [ubah, setUbah] = useState(false), [sibuk, setSibuk] = useState(false);
  useEffect(() => { setF(awal()); setUbah(false); }, [p, bulan]);
  useEffect(() => { if (!ubah) setF(awal()); }, [rapat && rapat.ts]);
  const setK = (i, k, v) => { setUbah(true); setF(o => ({ ...o, keputusan: o.keputusan.map((x, j) => (j === i ? { ...x, [k]: v } : x)) })); };
  const tambah = () => { setUbah(true); setF(o => ({ ...o, keputusan: [...o.keputusan, { teks: "", pj: "", tenggat: L.addDays(L.today(), 7) }] })); };
  const hapus = i => { setUbah(true); setF(o => ({ ...o, keputusan: o.keputusan.filter((_, j) => j !== i) })); };
  const simpan = async () => {
    const kp = f.keputusan.map(k => ({ teks: String(k.teks || "").trim().slice(0, 300), pj: k.pj || "", tenggat: k.tenggat || "" })).filter(k => k.teks);
    setSibuk(true); const ok = await put("rapat", `${p}_${bulan}`, { pondok: p, bulan, keputusan: kp.slice(0, 20), hadir: f.hadir.trim().slice(0, 300), oleh: me().id, ts: Date.now() }); setSibuk(false);
    if (ok) { setUbah(false); toast("Keputusan rapat tersimpan"); }
  };
  const staf = pilihanStaf();
  return html`<section class="rpt-kep">
    <header class="rpt-kh"><span class="rp-ic hijau"><${Icon} n="edit" s=${18} /></span><div><b>Keputusan rapat</b><small>${rapat && rapat.ts ? `Terakhir disimpan ${L.fmtTgl(L.ymd(new Date(rapat.ts)), false)} oleh ${namaPj(rapat.oleh) || "—"}` : "Tulis hasil rapat, siapa yang mengerjakan, dan tenggatnya"}</small></div></header>
    ${f.keputusan.map((k, i) => html`<div class="rpt-k">
      <div class="rpt-k-h"><em>${i + 1}</em><button type="button" class="icon-btn" aria-label="Hapus keputusan" onClick=${() => hapus(i)}><${Icon} n="trash" s=${17} /></button></div>
      <textarea class="in" maxlength="300" placeholder="Misal: santri yang poinnya mendekati SP dipanggil bersama wali" value=${k.teks} onInput=${e => setK(i, "teks", e.target.value)}></textarea>
      <div class="rpt-k-2"><label><span>PJ</span><select class="in" value=${k.pj || ""} onChange=${e => setK(i, "pj", e.target.value)}><option value="">Belum ditentukan</option>${staf.map(x => html`<option value=${x.id}>${x.nama}</option>`)}</select></label>
        <label><span>Tenggat</span><input type="date" class="in" value=${k.tenggat || ""} onInput=${e => setK(i, "tenggat", e.target.value)} /></label></div></div>`)}
    <button type="button" class="rpt-tambah" onClick=${tambah}><${Icon} n="plus" s=${17} /> Tambah keputusan</button>
    <${Field} label="Yang hadir (boleh dikosongkan)"><input class="in" maxlength="300" placeholder="Misal: Mudir, Wadir Tahfidz, Wadir Kesantrian, wali asrama" value=${f.hadir} onInput=${e => { setUbah(true); setF(o => ({ ...o, hadir: e.target.value })); }} /></${Field}>
    <${Btn} icon="check" onClick=${simpan} disabled=${sibuk || !ubah}>${ubah || !rapat ? "Simpan keputusan" : "Tersimpan"}</${Btn}>
  </section>`;
}

// ---------- satu bidang ----------
function BidangRapat({ b, ev }) {
  const kel = KEL[b.kelompok] || { ic: "chart", w: "hijau" };
  if (!ev) return html`<section class="rpt-bid"><header class=${"rpt-bh " + kel.w}><span class="lb-ic"><${Icon} n=${kel.ic} s=${18} /></span><b>${b.judul}</b></header><${Kerangka} n=${2} jenis="teks" /></section>`;
  if (ev.gagal) return html`<section class="rpt-bid"><header class=${"rpt-bh " + kel.w}><span class="lb-ic"><${Icon} n=${kel.ic} s=${18} /></span><b>${b.judul}</b></header><p class="rp-kosong">Bagian ini belum bisa dihitung.</p></section>`;
  const v = vonis(ev), tl = konteksTL(ev), lebih = ev.perhatian.length - MAKS_TL;
  return html`<section class="rpt-bid evx">
    <header class=${"rpt-bh " + kel.w}><span class="lb-ic"><${Icon} n=${kel.ic} s=${18} /></span><b>${b.judul}</b></header>
    ${v ? html`<p class=${"evx-vonis " + v.nada}><${Icon} n=${v.nada === "hijau" ? "check" : "alert"} s=${17} /><span>${v.t}</span></p>` : null}
    <${LaluTL} ev=${ev} />
    ${ev.ringkas.length ? html`<div class=${"evx-ang n" + Math.min(4, ev.ringkas.length)}>${ev.ringkas.slice(0, 6).map(r => html`<${Angka} r=${r} laluLabel=${ev.laluLabel} />`)}</div>` : null}
    ${ev.silabus ? html`<${SilabusRapat} pairs=${ev.silabus.pairs} tgl=${ev.silabus.tgl} />` : null}
    ${ev.perhatian.length ? html`<${Daftar} judul="Perlu tindak lanjut" nada="merah" items=${ev.perhatian.slice(0, MAKS_TL)} awal=${MAKS_TL} tl=${tl} link=${true} isi=${p => html`<span class="evx-isu">${p.isu.map(t => html`<span>${t}</span>`)}</span>`} />
      ${lebih > 0 ? html`<p class="rpt-lebih">dan ${lebih} lainnya (lihat Laporan Berkala bulanan)</p>` : null}`
      : ev.kosong ? null : html`<p class="evx-aman"><${Icon} n="check" s=${16} /> Tidak ada yang perlu ditindaklanjuti.</p>`}
  </section>`;
}

export function RapatEvaluasi({ p: p0, bulan: b0 }) {
  useApp();
  const m = me(), lingkup = pondokRapat(m), kini = L.today().slice(0, 7), awalPakai = (L.setelan().mulaiPakai || "").slice(0, 7);
  const [p, setP] = useState(lingkup.includes(p0) ? p0 : lingkup[0]), [bulan, setBulan] = useState(/^\d{4}-\d{2}$/.test(b0 || "") && b0 <= kini ? b0 : kini);
  const rg = useMemo(() => L.periodeRange("bulanan", bulan + "-01"), [bulan]), daftar = useMemo(() => (p && bolehRapat(m) ? bidangPondok(p, "bulanan") : []), [p, bulan]);
  const evs = useEvBertahap(daftar, `${p}|${bulan}`, rg), siap = evs.every(Boolean), rapat = p ? get("rapat", `${p}_${bulan}`) : null;
  if (!bolehRapat(m)) return html`<${SubHeader} title="Rapat Evaluasi Bulanan" /><div class="wrap"><${Empty} t="Lembar rapat evaluasi untuk Mudir dan Wadir." icon="clipboard" /></div>`;
  const nPerlu = evs.reduce((n, e) => n + (e && !e.gagal ? e.perhatian.length : 0), 0);
  return html`<${SubHeader} title="Rapat Evaluasi Bulanan" sub=${`Pondok ${p} · ${labelBulan(bulan)}`}
      right=${html`<button type="button" class="hdr-btn" aria-label="Unduh PDF" disabled=${!siap} onClick=${() => unduhRapat({ p, bulan, rg, daftar, evs, rapat })}><${Icon} n="download" s=${21} /></button>`}>
      ${lingkup.length > 1 ? html`<${Seg} items=${lingkup.map(x => [x, "Pondok " + x])} value=${p} onChange=${setP} />` : null}</${SubHeader}>
    <div class="wrap rpt-wrap">
      <div class="rpt-bulan">
        <button type="button" class="icon-btn" aria-label="Bulan sebelumnya" disabled=${!!awalPakai && bulan <= awalPakai} onClick=${() => setBulan(geserBulan(bulan, -1))}><${Icon} n="left" s=${20} /></button>
        <span><b>${labelBulan(bulan)}</b><small>${bulan === kini ? "Bulan berjalan · angka sampai hari ini" : `${L.fmtShort(rg.dari)} – ${L.fmtShort(rg.sampai)}`}</small></span>
        <button type="button" class="icon-btn" aria-label="Bulan berikutnya" disabled=${bulan >= kini} onClick=${() => setBulan(geserBulan(bulan, 1))}><${Icon} n="right" s=${20} /></button></div>
      <p class="rpt-pengantar">Bahan rapat: angka utama tiap bidang dibanding bulan lalu, paling banyak ${MAKS_TL} hal yang perlu ditindaklanjuti per bidang beserta statusnya, lalu catat keputusan rapat di bawah.${siap ? ` Total ${nPerlu} hal perlu tindak lanjut bulan ini.` : ""}</p>
      ${daftar.map((b, i) => html`<${BidangRapat} key=${b.kelompok} b=${b} ev=${evs[i]} />`)}
      <${KeputusanRapat} p=${p} bulan=${bulan} rapat=${rapat} />
      <div class="lap-aksi"><${Btn} kind="ghost" icon="download" disabled=${!siap} onClick=${() => unduhRapat({ p, bulan, rg, daftar, evs, rapat })}>${siap ? "Unduh PDF" : "Menghitung…"}</${Btn}></div>
    </div>`;
}
