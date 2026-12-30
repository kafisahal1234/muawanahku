// v9.44 Tutup tahun pelajaran & arsip santri.
// mk_arsip/<tahun mulai>__<idSantri> = ringkasan satu santri selama satu tahun pelajaran (dibekukan: tidak ikut berubah saat santri naik kelas,
// pindah asrama, atau tahun pelajaran berganti). Ditulis Admin; dibaca Admin, Mudir, dan para Wadir; dimuat per tahun saat dibuka.
// Tidak ada data yang dihapus: setoran, absen, nilai, dan izin tetap tersimpan di tempatnya.
// Santri keluar = santriEdit.<id>.hapus + keluar {jenis lulus|pindah|berhenti|salah, tgl, tujuan, alasan, th, ts, oleh}.
// Tahun yang sudah diarsipkan dicatat di kalender/setelan.arsip {"2026": {ts, n, oleh}}.
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, Seg, Confirm, SearchBox, Kerangka, Row, Pill } from "./ui.js";
import { S, put, del, all, get, toast, dengarKhusus, khususSiap, khususGalat, bacaSekali, mintaLama, tungguLama } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { logUbah } from "./s_koreksi.js";
import { prestasiSantri } from "./catatan_santri.js";
import { unduhExcel } from "./excel.js";
import { suratDoc, siapSurat, tglPanjang } from "./surat.js";
import { htmlKePdfVektor, unduhPdf } from "./pdf.js";
import { esc } from "./s_system.js";

const JENIS = { lulus: "Lulus", pindah: "Pindah", berhenti: "Berhenti", salah: "Salah input" };
const SEM = [["g", "Ganjil"], ["n", "Genap"]];
export const tahunIni = () => String(L.setelan().ganjilMulai || "").slice(0, 4);
const namaTahun = th => `${th}/${Number(th) + 1}`;
const idArsip = (th, sid) => `${th}__${sid}`;
const rata = l => { const v = l.filter(x => x !== "" && x != null && !isNaN(x)).map(Number); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const angka = n => Number(n || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 });
const persen = v => (v == null ? "—" : `${Math.round(v)}%`);
const isAdmin = () => me().roles.includes("admin");
export const bolehBaca = () => me().roles.some(r => ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(r));
// pondok yang boleh dilihat akun ini
function pondokKu() { const m = me(), r = m.roles; if (r.includes("admin") || r.includes("wadir_tahfidz") || r.includes("wadir_kurikulum")) return ["29", "21"]; return [...new Set([...(L.mudirPondok(m) || []), ...(r.includes("wadir_kesantrian") && m.pondok ? [m.pondok] : [])])]; }
const arsipTercatat = () => L.setelan().arsip || {};

// ---------------- menyusun arsip ----------------
const mulaiSemester = (st, k) => (k === "g" ? st.ganjilMulai : st.genapMulai);
// santri yang sudah naik kelas di tahun ini dihitung dengan kelas sebelum naik
const naikTahunIni = d => !!(d && d.naik && d.naik.ts && L.ymd(new Date(d.naik.ts)) >= L.setelan().genapMulai);
function hasilNaik(d) {
  if (!naikTahunIni(d)) return "";
  return d.hapus ? "Lulus" : d.kelas === d.naik.kelas ? `Tetap di kelas ${d.kelas}` : `Naik ke kelas ${d.kelas}`;
}
const pesertaTahunIni = () => { const ada = L.santriList(), ed = S.data.santriEdit || {};
  const lulus = Object.keys(ed).filter(id => ed[id] && ed[id].hapus && !ed[id].keluar && naikTahunIni(ed[id])).map(id => L.santriDari(id));
  return [...ada, ...lulus].filter(Boolean).map(s => { const d = ed[s.id]; return naikTahunIni(d) ? L.santriDari(s.id, { kelas: d.naik.kelas, asrama: d.naik.asrama, halaqah: d.naik.halaqah }) : s; }); };
function semester(s, st, k, tanpaMut) {
  return L.denganSemester(k === "g" ? st.ganjilSelesai : st.genapSelesai, () => {
    const rg = L.periodeRange("semester"), uj = L.nilaiUjian(s.id), c = L.capaianJuz(s), m = tanpaMut ? {} : L.mutPersen(s.id, rg), ks = L.kesantrianDalam(s.id, rg);
    const mapel = L.mapelKelas(s.kelas).map(id => { const v = L.nilaiAkhir(s.id, id); return { m: L.mapelById(id).nama, n: v && v.akhir != null ? Math.round(v.akhir) : null }; });
    const cat = j => ((get("raporCatatan", L.idCatatan(s.id, j)) || {}).teks || "").slice(0, 600);
    return { baru: c.juz, target: c.target, mapel, rata: rata(mapel.map(x => x.n)), ujMid: rata(Object.values(uj.mid || {})), ujSmt: rata(Object.values(uj.smt || {})),
      hq: L.kehadiranHalaqah(s.id, rg).pct, kls: L.kehadiranKelas(s.id, null, rg).pct, ibadah: m.ibadah ?? null, adab: m.adab ?? null, izin: ks.izin, telat: ks.telat, bap: ks.bap, poin: ks.poinBap, catMid: cat("mid"), catSmt: cat("smt") };
  });
}
export function susunArsip(s0, hasil = "", tanpaMut = false) {
  return L.intipSantri(s0, s => {
    const st = L.setelan(), th = tahunIni(), a = L.asramaAman(s.asrama), hq = L.halaqahSantri(s), nm = id => (L.staffById(id) || {}).nama || "", h = L.hafalan(s), T = L.today(), sem = {};
    SEM.forEach(([k]) => { if (T >= mulaiSemester(st, k)) sem[k] = semester(s, st, k, tanpaMut); });
    return { th, tp: namaTahun(th), santri: s.id, nama: s.nama, panggilan: s.panggilan || "", nis: s.nis || "", lahir: s.lahir || "", ayah: s.ayah || "", kelas: s.kelas || "", pondok: L.pondokOfSantri(s),
      asrama: a.nama, waliAsrama: nm(a.musyrif), halaqah: (hq && hq.nama) || "", guru: (hq && nm(hq.guru)) || "", hafalan: L.fmtJumlah(h), juz: [...h.selesai], jumlah: Math.round(h.jumlah * 100) / 100, tasmi: L.juzTasmiLulus(h).length,
      sem, prestasi: prestasiSantri(s.id).filter(p => p.tanggal >= st.ganjilMulai).slice(0, 12).map(p => ({ t: p.tanggal, l: p.lomba || "", c: p.capaian || "", k: p.tingkat || "" })), hasil, ts: Date.now(), oleh: me().id };
  });
}
const siapkanCatatan = async () => { mintaLama(L.setelan().ganjilMulai); await tungguLama(); };
// dipakai Kenaikan Kelas: hasil tahun ini ditulis ke arsip yang sudah ada
export const muatArsip = th => dengarKhusus("arsip", ["th", th]);
export async function catatHasil(sid, hasil) { const id = idArsip(tahunIni(), sid), a = (S.data.arsip || {})[id]; if (a) await put("arsip", id, { ...a, hasil }); }
export const sudahDiarsip = () => !!arsipTercatat()[tahunIni()];

// ---------------- Excel & PDF ----------------
const urut = (a, b) => String(a.kelas).localeCompare(String(b.kelas)) || a.nama.localeCompare(b.nama);
export function lembarArsip(l) {
  const id = a => [a.nis, a.nama, a.kelas], K = ["NIS", "Nama", "Kelas"], urutan = [...l].sort(urut), adaSem = SEM.filter(([k]) => urutan.some(a => a.sem[k]));
  const mp = [...new Set(urutan.flatMap(a => adaSem.flatMap(([k]) => ((a.sem[k] || {}).mapel || []).map(x => x.m))))];
  return [{ nama: "Santri", kol: [...K, "Pondok", "Asrama", "Wali asrama", "Halaqah", "Guru halaqah", "Total hafalan", "Jumlah juz", "Tasmi' lulus (juz)", "Hasil akhir tahun"], rows: urutan.map(a => [...id(a), "Pondok " + a.pondok, a.asrama, a.waliAsrama, a.halaqah, a.guru, a.hafalan, a.jumlah, a.tasmi, a.hasil]) },
    ...adaSem.map(([k, n]) => ({ nama: "Semester " + n, kol: [...K, "Hafalan baru (juz)", "Ujian tahfidz tengah", "Ujian tahfidz akhir", "Hadir halaqah (%)", "Hadir kelas (%)", "Ibadah (%)", "Adab (%)", "Izin", "Terlambat kembali", "Pelanggaran", "Rata-rata mapel", ...mp],
      rows: urutan.filter(a => a.sem[k]).map(a => { const x = a.sem[k], b = v => (v == null ? "" : Math.round(v)); return [...id(a), x.baru, x.ujMid, x.ujSmt, b(x.hq), b(x.kls), b(x.ibadah), b(x.adab), x.izin, x.telat, x.bap, x.rata, ...mp.map(m => (x.mapel.find(y => y.m === m) || {}).n)]; }) }))];
}
const CSS = `<style>.ar-h{font-size:15pt;font-weight:700;margin:0}.ar-b{font-size:10pt;color:#3D6178;font-weight:600;margin:.6mm 0 4mm;text-align:left}
.ar-id{display:grid;grid-template-columns:1fr 1fr;gap:1mm 8mm;margin-bottom:4mm;padding-bottom:3.4mm;border-bottom:.35mm solid #B9C4CC}.ar-id div{display:flex;font-size:9.4pt}.ar-id span{width:27mm;flex:none;color:#3D6178}
.ar-j{font-size:11pt;font-weight:700;margin:0 0 1.4mm}.ar-p{text-align:left;font-size:9.4pt;margin:0 0 3.6mm}
.ar-t{width:100%;border-collapse:collapse;margin-bottom:4mm}.ar-t th{font-size:8.6pt;color:#3D6178;text-align:left;padding:1.1mm 2mm;border-bottom:.35mm solid #8A97A4}.ar-t td{font-size:9.2pt;padding:1.2mm 2mm;border-bottom:.2mm solid #CBD3D9}.ar-t td+td,.ar-t th+th{width:38mm}.auto{display:none!important}</style>`;
const barisSem = a => { const ada = SEM.filter(([k]) => a.sem[k]), f = (t, fn) => ({ t, v: ada.map(([k]) => fn(a.sem[k])) }), nl = v => (v == null ? "—" : `${v} (${L.predikat(v).h})`);
  const mp = [...new Set(ada.flatMap(([k]) => a.sem[k].mapel.map(x => x.m)))];
  return { ada, umum: [f("Hafalan baru", x => `${angka(x.baru)} dari ${angka(x.target)} juz`), f("Ujian tahfidz tengah semester", x => nl(x.ujMid)), f("Ujian tahfidz akhir semester", x => nl(x.ujSmt)), f("Kehadiran halaqah", x => persen(x.hq)), f("Kehadiran kelas", x => persen(x.kls)), f("Ibadah harian", x => persen(x.ibadah)), f("Adab", x => persen(x.adab)), f("Izin keluar", x => `${x.izin} kali`), f("Pelanggaran", x => (x.bap ? `${x.bap} catatan` : "Tidak ada"))],
    mapel: [...mp.map(m => f(m, x => nl((x.mapel.find(y => y.m === m) || {}).n))), f("Rata-rata", x => nl(x.rata))] }; };
function halamanPdf(a, kel) {
  const b = barisSem(a), tb = l => `<table class="ar-t"><tr><th></th>${b.ada.map(([, n]) => `<th>${n}</th>`).join("")}</tr>${l.map(r => `<tr><td>${esc(r.t)}</td>${r.v.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table>`;
  const id = [["Nama", a.nama], ["Asrama", a.asrama], ["NIS", a.nis || "-"], ["Wali asrama", a.waliAsrama || "-"], ["Kelas", `${a.kelas}, Pondok ${a.pondok}`], ["Guru halaqah", a.guru || "-"]];
  return `${CSS}<h2 class="ar-h">Ringkasan santri</h2><p class="ar-b">Tahun pelajaran ${esc(a.tp)}</p><div class="ar-id">${id.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join("")}</div>
<h3 class="ar-j">Hafalan Al-Qur'an</h3><p class="ar-p">Total ${esc(a.hafalan)}${a.juz.length ? `. Juz yang sudah selesai: ${[...a.juz].sort((x, y) => x - y).join(", ")}` : ""}. Lulus tasmi' ${a.tasmi} juz.</p>
<h3 class="ar-j">Per semester</h3>${tb(b.umum)}<h3 class="ar-j">Nilai mata pelajaran</h3>${tb(b.mapel)}
${a.prestasi.length ? `<h3 class="ar-j">Prestasi</h3><p class="ar-p">${a.prestasi.map(p => esc([p.l, p.c, p.k].filter(Boolean).join(", "))).join("<br>")}</p>` : ""}
${kel || a.hasil ? `<p class="ar-p"><b>${esc(kel || a.hasil)}</b></p>` : ""}<p class="ar-p" style="color:#4F5966">Metro, ${tglPanjang(L.today(), false)}</p>`;
}
const unduhRingkasan = (a, kel) => unduhPdf(`Ringkasan ${a.nama} ${a.tp.replace("/", "-")}`, async () => { await siapSurat(); return htmlKePdfVektor(suratDoc("Ringkasan santri", [halamanPdf(a, kel)]), ".pg"); });

// ---------------- layar Tutup Tahun Pelajaran (Admin) ----------------
const Langkah = ({ n, t, ok, ket, children }) => html`<${Card} cls=${"ttp-l" + (ok ? " ok" : "")}><div class="ttp-k"><i aria-hidden="true">${ok ? html`<${Icon} n="check" s=${17} w=${3} />` : n}</i><div><b>${t}</b><small>${ket}</small><span class="sr-only">${ok ? "Selesai" : "Belum selesai"}</span></div></div>${children}</${Card}>`;
export function TutupTahun() {
  useApp();
  const th = tahunIni(), st = L.setelan(), adm = isAdmin(), [cek, setCek] = useState(null), [proses, setProses] = useState(null), [buka, setBuka] = useState(false);
  useEffect(() => { if (adm) muatArsip(th); });
  // kelengkapan rapor dihitung bertahap supaya layar tidak tersendat
  const kunci = [S.ready, S.data.nilaiMapel, S.data.santriEdit, th];
  useEffect(() => { if (!adm || !S.ready) return; let batal = false; (async () => {
    const sm = SEM.filter(([k]) => L.today() >= mulaiSemester(st, k)), l = L.santriList(), out = [];
    for (let i = 0; i < l.length; i++) { const kr = sm.filter(([k]) => L.denganSemester(k === "g" ? st.ganjilSelesai : st.genapSelesai, () => L.kurangRapor(l[i].id)).length).map(x => x[1]); if (kr.length) out.push({ s: l[i], kr }); if (i % 8 === 7) { await new Promise(r => setTimeout(r)); if (batal) return; } }
    if (!batal) setCek({ out, n: l.length }); })(); return () => { batal = true; }; }, kunci);
  if (!adm) return html`<${SubHeader} title="Tutup Tahun Pelajaran" /><div class="wrap"><${Card}><${Empty} t="Hanya Admin yang bisa menutup tahun pelajaran." icon="lock" /></${Card}></div>`;
  const ars = arsipTercatat()[th], lalu = arsipTercatat()[String(Number(th) - 1)], naik = Object.values(S.data.santriEdit || {}).filter(naikTahunIni).length, dini = L.today() < st.genapSelesai;
  const simpan = async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return toast("Menyimpan arsip perlu internet.", "err");
    setProses({ n: 0, m: 0 }); await siapkanCatatan();
    const l = pesertaTahunIni(), lama = S.data.arsip || {}, gagal = []; let n = 0;
    for (const s of l) {
      setProses({ n, m: l.length }); await new Promise(r => setTimeout(r));
      let ok = false; try { ok = await put("arsip", idArsip(th, s.id), susunArsip(s, hasilNaik((S.data.santriEdit || {})[s.id]) || (lama[idArsip(th, s.id)] || {}).hasil || "")); } catch (e) { console.error(e); }
      if (!ok) gagal.push(s.nama); n++; if (gagal.length >= 3 && gagal.length === n) break; // ditolak server: jangan diteruskan
    }
    setProses(null);
    if (gagal.length) return toast(gagal.length === n ? "Arsip belum bisa disimpan. Pastikan aturan database terbaru sudah di-Publish." : `${gagal.length} santri belum tersimpan: ${gagal.slice(0, 3).join(", ")}. Tekan simpan sekali lagi.`, "err");
    const kini = (S.data.kalender || {}).setelan || {};
    if (await put("kalender", "setelan", { ...kini, arsip: { ...(kini.arsip || {}), [th]: { ts: Date.now(), n, oleh: me().id } } })) { logUbah("tambah", "arsip", th, `Arsip tahun pelajaran ${namaTahun(th)} disimpan (${n} santri)`); toast(`Arsip ${n} santri tersimpan`); }
  };
  const excel = () => unduhExcel(`Arsip santri ${namaTahun(th).replace("/", "-")}`, async () => { if (!khususSiap("arsip", ["th", th])) throw new Error("Arsip sedang dimuat. Coba beberapa detik lagi."); return lembarArsip(all("arsip").filter(a => a.th === th)); });
  if (proses) return html`<${SubHeader} title="Tutup Tahun Pelajaran" sub="Menyimpan arsip, jangan tutup aplikasi" /><div class="wrap"><${Card}><div class="nk-jalan" role="status"><b>${proses.m ? `${proses.n} dari ${proses.m} santri` : "Menyiapkan catatan…"}</b><i><u style=${`transform:scaleX(${proses.m ? proses.n / proses.m : 0})`}></u></i></div></${Card}></div>`;
  const beres = !!cek && !cek.out.length;
  return html`<${SubHeader} title="Tutup Tahun Pelajaran" sub=${namaTahun(th)} />
    <div class="wrap ttp">
      ${lalu && !ars && L.today() < st.genapMulai ? html`<p class="ttp-ok"><${Icon} n="check" s=${18} /><span>Tahun ${namaTahun(String(Number(th) - 1))} sudah ditutup. Arsipnya ada di Arsip Santri.</span></p>` : null}
      ${dini ? html`<p class="nk-ingat"><${Icon} n="info" s=${18} /><span>Semester genap baru selesai ${L.fmtTgl(st.genapSelesai, false)}. Kerjakan urutan ini setelah tanggal itu.</span></p>` : null}
      <${Langkah} n="1" t="Lengkapi nilai rapor" ok=${beres} ket=${!cek ? "Memeriksa nilai semua santri…" : beres ? "Nilai semua santri sudah lengkap." : `Nilai ${cek.out.length} dari ${cek.n} santri belum lengkap.`}>
        ${cek && cek.out.length ? html`${buka ? html`<div class="ttp-kr">${cek.out.slice(0, 80).map(({ s, kr }) => html`<button type="button" key=${s.id} onClick=${() => nav.go("raporView", { sid: s.id })}><span><b>${s.nama}</b><small>Kelas ${s.kelas}, semester ${kr.join(" dan ").toLowerCase()}</small></span><${Icon} n="right" s=${16} /></button>`)}</div>` : null}
          <button type="button" class="ttp-link" aria-expanded=${buka} onClick=${() => setBuka(!buka)}>${buka ? "Tutup daftar" : "Lihat santrinya"}</button>` : null}</${Langkah}>
      <${Langkah} n="2" t="Simpan arsip" ok=${!!ars} ket=${ars ? `${ars.n} santri tersimpan ${L.fmtTgl(L.ymd(new Date(ars.ts)), false)}.` : "Hafalan, nilai, kehadiran, ibadah, izin, dan prestasi tiap santri disimpan apa adanya tahun ini."}>
        <${Btn} kind=${ars ? "outline" : "primary"} icon="download" onClick=${simpan}>${ars ? "Perbarui arsip" : "Simpan arsip"}</${Btn}>
        ${ars ? html`<div class="btn-row mt8"><${Btn} kind="ghost" onClick=${() => nav.go("arsipSantri", { th })}>Lihat arsip</${Btn}><${Btn} kind="ghost" onClick=${excel}>Unduh Excel</${Btn}></div><p class="small mt8">Nilai berubah setelah arsip disimpan? Tekan Perbarui arsip.</p>` : null}</${Langkah}>
      <${Langkah} n="3" t="Kenaikan kelas" ok=${naik > 0} ket=${naik ? `${naik} santri sudah dipindah. Yang lulus masuk Data Alumni.` : "Cetak dulu rapor genap, karena rapor menulis kelas terbaru santri."}>
        <${Btn} kind=${ars && !naik ? "primary" : "outline"} onClick=${() => nav.go("naikKelas")}>Buka Kenaikan Kelas</${Btn}></${Langkah}>
      <${Langkah} n="4" t="Isi tanggal tahun baru" ket=${`Ubah tanggal semester di Kalender menjadi tahun ${namaTahun(String(Number(th) + 1))}. Setelah itu nilai dan rapor mulai dari awal.`}>
        <${Btn} kind=${ars && naik ? "primary" : "outline"} onClick=${() => nav.go("kalender")}>Buka Kalender</${Btn}></${Langkah}>
      <p class="small">Tidak ada data yang dihapus. Setoran, absen, dan nilai lama tetap tersimpan.</p>
    </div>`;
}

// ---------------- layar Arsip Santri ----------------
const jenisKeluar = d => (d.keluar ? d.keluar.jenis : d.naik ? "lulus" : "lain");
const tglKeluar = d => (d.keluar && d.keluar.tgl) || (d.naik && L.ymd(new Date(d.naik.ts))) || "";
export const daftarKeluar = () => Object.entries(S.data.santriEdit || {}).filter(([, d]) => d && d.hapus && d.nama).map(([id, d]) => ({ id, d, j: jenisKeluar(d), t: tglKeluar(d), s: L.santriDari(id) })).filter(x => x.s && pondokKu().includes(L.pondokOfSantri(x.s))).sort((a, b) => b.t.localeCompare(a.t) || a.d.nama.localeCompare(b.d.nama));
const namaJenis = j => JENIS[j] || "Dikeluarkan";
export function ArsipSantri({ th: th0, tab: tab0 }) {
  useApp();
  const tahun = [...new Set([...Object.keys(arsipTercatat())])].sort().reverse(), [tab, setTab] = useState(tab0 || (th0 || tahun.length ? "tahun" : "keluar")), [th, setTh] = useState(th0 || tahun[0] || ""), [q, setQ] = useState(""), [kls, setKls] = useState(""), [jn, setJn] = useState("");
  const boleh = bolehBaca(); useEffect(() => { if (boleh && th && tab === "tahun") muatArsip(th); });
  if (!boleh) return html`<${SubHeader} title="Arsip Santri" /><div class="wrap"><${Card}><${Empty} t="Arsip dibuka oleh Admin, Mudir, dan para Wadir." icon="lock" /></${Card}></div>`;
  const k = q.trim().toLowerCase(), cocok = x => !k || `${x.nama} ${x.nis || ""} ${x.panggilan || ""}`.toLowerCase().includes(k), pk = pondokKu();
  const kel = daftarKeluar(), siap = !th || khususSiap("arsip", ["th", th]), isiTh = all("arsip").filter(a => a.th === th && pk.includes(a.pondok)), kelas = [...new Set(isiTh.map(a => a.kelas))].sort(), l = isiTh.filter(a => cocok(a) && (!kls || a.kelas === kls)).sort(urut);
  const jenis = [...new Set(kel.map(x => x.j))], lk = kel.filter(x => cocok(x.d) && (!jn || x.j === jn));
  return html`<${SubHeader} title="Arsip Santri" sub=${tab === "tahun" ? (th ? `Tahun pelajaran ${namaTahun(th)}` : "") : `${kel.length} santri keluar`} />
    <div class="wrap ars-l">
      <${Seg} geser="ya" items=${[["tahun", "Per tahun"], ["keluar", "Santri keluar"]]} value=${tab} onChange=${v => { setTab(v); setQ(""); }} />
      ${tab === "tahun" ? (!tahun.length && !th0 ? html`<${Card}><${Empty} t="Belum ada tahun pelajaran yang diarsipkan." icon="file" />${isAdmin() ? html`<${Btn} kind="outline" onClick=${() => nav.go("tutupTahun")}>Buka Tutup Tahun Pelajaran</${Btn}>` : null}</${Card}>` : html`
        ${tahun.length > 1 ? html`<${Field} label="Tahun pelajaran"><select class="in" value=${th} onChange=${e => { setTh(e.target.value); setKls(""); }}>${tahun.map(t => html`<option value=${t}>${namaTahun(t)}</option>`)}</select></${Field}>` : null}
        <${SearchBox} value=${q} onInput=${setQ} ph="Cari nama atau NIS" />
        ${kelas.length > 1 ? html`<div class="chips alm-chips"><button type="button" class=${kls ? "" : "on"} aria-pressed=${!kls} onClick=${() => setKls("")}>Semua</button>${kelas.map(x => html`<button type="button" class=${kls === x ? "on" : ""} aria-pressed=${kls === x} onClick=${() => setKls(x)}>Kelas ${x}</button>`)}</div>` : null}
        ${khususGalat("arsip") && !siap ? html`<${Card}><${Empty} t="Arsip belum bisa dibaca. Periksa internet, atau minta Admin mem-Publish aturan database terbaru." icon="alert" /></${Card}>` : !siap ? html`<${Card}><${Kerangka} n=${6} /></${Card}>`
        : l.length ? html`<${Card} title=${`${l.length} santri`}><div class="list">${l.map(a => html`<${Row} key=${a.santri} name=${a.nama} sub=${`Kelas ${a.kelas}, ${a.hafalan}${a.hasil ? `, ${a.hasil.toLowerCase()}` : ""}`} onClick=${() => nav.go("arsipRinci", { sid: a.santri, th })} />`)}</div>
            <div class="mt12"><${Btn} kind="outline" icon="download" onClick=${() => unduhExcel(`Arsip santri ${namaTahun(th).replace("/", "-")}${kls ? " kelas " + kls : ""}`, lembarArsip(l))}>Unduh Excel</${Btn}></div></${Card}>` : html`<${Card}><${Empty} t="Santri tidak ditemukan." icon="users" /></${Card}>`}`)
      : html`<${SearchBox} value=${q} onInput=${setQ} ph="Cari nama atau NIS" />
        ${jenis.length > 1 ? html`<div class="chips alm-chips"><button type="button" class=${jn ? "" : "on"} aria-pressed=${!jn} onClick=${() => setJn("")}>Semua</button>${jenis.map(x => html`<button type="button" class=${jn === x ? "on" : ""} aria-pressed=${jn === x} onClick=${() => setJn(x)}>${namaJenis(x)}</button>`)}</div>` : null}
        <${Card}>${lk.length ? html`<div class="list">${lk.map(x => html`<${Row} key=${x.id} name=${x.d.nama} sub=${[`Kelas ${x.s.kelas || "—"}`, x.t && L.fmtTgl(x.t, false), x.d.keluar && x.d.keluar.tujuan].filter(Boolean).join(", ")} right=${html`<${Pill} t=${namaJenis(x.j)} tone=${x.j === "lulus" ? "green" : x.j === "pindah" ? "blue" : "gold"} />`} onClick=${() => nav.go("arsipRinci", { sid: x.id })} />`)}</div>`
          : html`<${Empty} t=${kel.length ? "Santri tidak ditemukan." : "Belum ada santri yang lulus, pindah, atau berhenti."} icon="users" />`}</${Card}>
        ${isAdmin() && !kel.length ? html`<p class="small">Mengeluarkan santri: Data Master, Santri, ketuk namanya, lalu Keluarkan.</p>` : null}`}
    </div>`;
}

// ---------------- rincian satu santri ----------------
export function ArsipRinci({ sid, th: th0 }) {
  useApp();
  const d = (S.data.santriEdit || {})[sid] || {}, s = L.santriById(sid) || L.santriDari(sid), boleh = bolehBaca() && s && pondokKu().includes(L.pondokOfSantri(s)), kini = tahunIni();
  const [isi, setIsi] = useState(null), [th, setTh] = useState(th0 || ""), [tanya, setTanya] = useState(false), [sibuk, setSibuk] = useState(false);
  const tahun = useMemo(() => [...new Set([th0, ...Object.keys(arsipTercatat()), (d.keluar || {}).th, kini].filter(Boolean))].sort().reverse(), [sid]);
  const muat = async () => { const o = {}; await Promise.all(tahun.map(async t => { const id = idArsip(t, sid), x = (S.data.arsip || {})[id] || (await bacaSekali("arsip", id)); if (x) o[t] = x; })); setIsi(o); setTh(v => (o[v] ? v : Object.keys(o).sort().reverse()[0] || "")); };
  useEffect(() => { if (boleh) muat(); }, [sid]);
  if (!boleh) return html`<${SubHeader} title="Arsip Santri" /><div class="wrap"><${Card}><${Empty} t="Arsip santri ini tidak bisa dibuka dari akun Anda." icon="lock" /></${Card}></div>`;
  const a = isi && isi[th], ada = isi ? Object.keys(isi).sort().reverse() : [], k = d.keluar || {}, j = d.hapus ? jenisKeluar(d) : "", t = d.hapus ? tglKeluar(d) : "", kalimat = d.hapus ? `${namaJenis(j)}${t ? ` pada ${L.fmtTgl(t, false)}` : ""}${k.tujuan ? `, ke ${k.tujuan}` : ""}` : "";
  const b = a && barisSem(a), Tabel = ({ l }) => html`<div class="ars-t" role="table" style=${`--n:${b.ada.length}`}><div role="row" class="ars-kp"><span role="columnheader"></span>${b.ada.map(([, n]) => html`<b role="columnheader">${n}</b>`)}</div>${l.map(r => html`<div role="row"><span role="cell">${r.t}</span>${r.v.map(v => html`<b role="cell">${v}</b>`)}</div>`)}</div>`;
  const aktifkan = async () => {
    setTanya(false); const { hapus, keluar, naik, ...sisa } = d;
    if (!(await put("santriEdit", sid, sisa))) return;
    // data alumni yang dibuat otomatis ikut ditarik; yang ditulis sendiri oleh Admin dibiarkan
    const al = all("alumni").find(x => x.santri === sid && (x.naik || x.keluar)); if (al) await del("alumni", al.id);
    logUbah("ubah", "santriEdit", sid, `${d.nama} diaktifkan lagi`); toast(`${d.nama} aktif lagi. Periksa kelas dan asramanya di Data Santri.`); nav.back();
  };
  // santri yang dikeluarkan sebelum ada arsip: catatannya masih lengkap di database
  const susulkan = async () => { setSibuk(true); try { await siapkanCatatan(); if (await put("arsip", idArsip(kini, sid), susunArsip(L.santriDari(sid, naikTahunIni(d) ? { kelas: d.naik.kelas, asrama: d.naik.asrama, halaqah: d.naik.halaqah } : null), j === "lain" ? "" : namaJenis(j), true))) { toast("Catatan tersimpan di arsip"); await muat(); } } finally { setSibuk(false); } };
  return html`<${SubHeader} title=${(a && a.nama) || s.nama} sub=${a ? `Kelas ${a.kelas}, ${a.tp}` : "Arsip santri"} />
    <div class="wrap ars-r">
      ${d.hapus ? html`<${Card}><div class="ars-st"><b>${kalimat}</b>${k.alasan ? html`<p data-asli>${k.alasan}</p>` : null}</div>${isAdmin() ? html`<${Btn} kind="outline" icon="undo" onClick=${() => setTanya(true)}>Aktifkan lagi</${Btn}>` : null}</${Card}>` : null}
      ${ada.length > 1 ? html`<${Field} label="Tahun pelajaran"><select class="in" value=${th} onChange=${e => setTh(e.target.value)}>${ada.map(x => html`<option value=${x}>${namaTahun(x)}, kelas ${isi[x].kelas}</option>`)}</select></${Field}>` : null}
      ${!isi ? html`<${Card}><${Kerangka} n=${6} /></${Card}>` : !a ? html`<${Card}><${Empty} t="Belum ada arsip untuk santri ini." icon="file" />${isAdmin() && d.hapus && t >= L.setelan().ganjilMulai ? html`<${Btn} disabled=${sibuk} onClick=${susulkan}>${sibuk ? "Menyusun…" : "Susun dari catatan tahun ini"}</${Btn}>` : null}</${Card}>` : html`
        <div class="ars-g"><div><${Card} title="Data santri">${[["NIS", a.nis], ["Asrama", `${a.asrama}, Pondok ${a.pondok}`], ["Wali asrama", a.waliAsrama], ["Halaqah", a.halaqah], ["Guru halaqah", a.guru], ["Nama ayah", a.ayah]].filter(x => x[1]).map(([x, v]) => html`<div class="kv"><span>${x}</span><b>${v}</b></div>`)}${a.hasil && !d.hapus ? html`<div class="kv"><span>Hasil akhir tahun</span><b>${a.hasil}</b></div>` : null}</${Card}>
        <${Card} title="Hafalan"><div class="ars-h"><b>${a.hafalan}</b><small>Lulus tasmi' ${a.tasmi} juz</small></div>${a.juz.length ? html`<p class="small">Juz selesai: ${[...a.juz].sort((x, y) => x - y).join(", ")}</p>` : null}</${Card}>
        ${a.prestasi.length ? html`<${Card} title="Prestasi">${a.prestasi.map(p => html`<div class="kv"><span>${p.l}</span><b>${[p.c, p.k].filter(Boolean).join(", ")}</b></div>`)}</${Card}>` : null}</div>
        <div><${Card} title="Per semester"><${Tabel} l=${b.umum} /></${Card}><${Card} title="Nilai mata pelajaran"><${Tabel} l=${b.mapel} /></${Card}>
        ${b.ada.map(([x, n]) => (a.sem[x].catSmt || a.sem[x].catMid ? html`<${Card} title=${`Catatan wali asrama, ${n.toLowerCase()}`}><p class="ars-c" data-asli>${a.sem[x].catSmt || a.sem[x].catMid}</p></${Card}>` : null))}</div></div>
        <${Btn} icon="download" onClick=${() => unduhRingkasan(a, th === (k.th || kini) ? kalimat : "")}>Unduh ringkasan PDF</${Btn}>`}
    </div>
    <${Confirm} open=${tanya} title="Aktifkan lagi?" text=${`${d.nama} kembali ke daftar santri kelas ${d.kelas || "—"} dan akun walinya bisa dipakai lagi.${all("alumni").some(x => x.santri === sid && (x.naik || x.keluar)) ? " Namanya ditarik dari Data Alumni." : ""}`} yes="Aktifkan" onYes=${aktifkan} onNo=${() => setTanya(false)} />`;
}

// ---------------- lembar Keluarkan santri (Data Santri) ----------------
export function KeluarkanSantri({ s, onClose, onSelesai }) {
  const [f, setF] = useState({ jenis: "", tgl: L.today(), tujuan: "", alasan: "" }), [sibuk, setSibuk] = useState(false), set = (k, v) => setF(o => ({ ...o, [k]: v })), salah = f.jenis === "salah";
  const jalankan = async () => {
    if (!f.jenis) return toast("Pilih dulu alasannya.", "err"); if (!salah && !f.tgl) return toast("Tanggal keluar belum diisi.", "err");
    setSibuk(true); const ts = Date.now(), th = tahunIni(); let arsipOk = true;
    if (!salah) { try { await siapkanCatatan(); arsipOk = await put("arsip", idArsip(th, s.id), susunArsip(L.santriById(s.id) || s, namaJenis(f.jenis))); } catch (e) { console.error(e); arsipOk = false; } }
    const keluar = { jenis: f.jenis, tgl: salah ? L.today() : f.tgl, tujuan: f.tujuan.trim(), alasan: f.alasan.trim(), th, ts, oleh: me().id }, hafalan = L.fmtJumlah(L.hafalan(s));
    const ok = await put("santriEdit", s.id, { ...((S.data.santriEdit || {})[s.id] || {}), hapus: true, keluar });
    if (ok && f.jenis === "lulus" && !all("alumni").some(a => a.santri === s.id)) await put("alumni", "al_" + s.id, { nama: s.nama, nis: s.nis || "", lulus: f.tgl.slice(0, 4), kelas: s.kelas || "", hafalan, lanjut: f.tujuan.trim(), kota: "", hp: "", catatan: "", santri: s.id, keluar: ts, ts });
    setSibuk(false); if (!ok) return;
    logUbah("hapus", "santriEdit", s.id, `${s.nama} dikeluarkan (${namaJenis(f.jenis).toLowerCase()}), akun walinya ditutup`);
    toast(arsipOk ? (salah ? `${s.nama} dikeluarkan dari daftar` : `${s.nama} dipindah ke Arsip Santri`) : `${s.nama} dikeluarkan, tetapi arsipnya belum tersimpan. Buka Arsip Santri untuk menyusulkan.`, arsipOk ? "ok" : "err"); onSelesai();
  };
  return html`<${Sheet} open=${true} title=${`Keluarkan ${s.nama}`} onClose=${sibuk ? () => { } : onClose}>
    <${Field} label="Kenapa keluar?"><div class="nk-kls">${[["pindah", "Pindah sekolah"], ["lulus", "Lulus"], ["berhenti", "Berhenti"], ["salah", "Salah input"]].map(([k, t]) => html`<button type="button" class=${f.jenis === k ? "on" : ""} aria-pressed=${f.jenis === k} onClick=${() => set("jenis", k)}>${t}</button>`)}</div></${Field}>
    ${f.jenis && !salah ? html`<${Field} label="Tanggal keluar"><input class="in" type="date" value=${f.tgl} max=${L.today()} onInput=${e => set("tgl", e.target.value)} /></${Field}>
      ${f.jenis === "berhenti" ? null : html`<${Field} label=${f.jenis === "lulus" ? "Melanjutkan ke (boleh kosong)" : "Pindah ke (boleh kosong)"}><input class="in" maxlength="100" value=${f.tujuan} placeholder="Nama sekolah atau pondok" onInput=${e => set("tujuan", e.target.value)} /></${Field}>`}
      <${Field} label="Keterangan (boleh kosong)"><textarea class="in" maxlength="300" value=${f.alasan} onInput=${e => set("alasan", e.target.value)}></textarea></${Field}>` : null}
    <p class="small">${salah ? "Untuk data dobel atau salah ketik. Tidak dibuatkan arsip." : `Catatan ${s.panggilan || "santri"} tahun ini disimpan di Arsip Santri.${f.jenis === "lulus" ? " Namanya juga masuk Data Alumni." : ""}`} Akun walinya ditutup. Bisa diaktifkan lagi kapan saja.</p>
    <${Btn} disabled=${sibuk || !f.jenis} onClick=${jalankan}>${sibuk ? "Menyimpan…" : "Keluarkan"}</${Btn}></${Sheet}>`;
}
