// Rapor persis mengikuti Format_Rapor_MuawanahQu (4 halaman A4: kop, A Tahfidz, B Mapel, C Mutaba'ah, D–E catatan, tanda tangan)
import { prestasiRapor } from "./catatan_santri.js";
import { stempelImg, siapkanStempel } from "./stempel.js";
import { useState, useEffect, useRef } from "preact/hooks";
import { unduhPdf, htmlKePdf, htmlKePdfVektor } from "./pdf.js";
import { unduhWord, htmlKeDocx } from "./word.js";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Field, Seg, Hint , Confirm, useSinyal } from "./ui.js";
import { get, put, toast } from "./store.js";
import { DATA } from "./data.js";
import { paket, muatPaket } from "./paket.js";
const RPBG = () => (paket("dok") || {}).RP_BG || "";
import * as L from "./logic.js";
import { me } from "./common.js";
import { useDownloads, unduh, esc } from "./s_system.js";
import { AiBtn, useAIRun, tulisCatatanRapor } from "./s_ai.js";

const J30 = ["An Naas", "Al Falaq", "Al Ikhlas", "Al Lahab", "An Nashr", "Al Kaafiruun", "Al Kautsar", "Al Maa'un", "Quraisy", "Al Fiil", "Al Humazah", "Al 'Ashr", "At Takaatsur",
  "Al Qaari'ah", "Al 'Aadiyaat", "Az Zalzalah", "Al Bayyinah", "Al Qadr", "Al 'Alaq", "At Tiin", "Asy Syarh", "Adh Dhuha", "Al Lail", "Asy Syams", "Al Balad", "Al Fajr",
  "Al Ghaasyiyah", "Al A'laa", "Ath Thaariq", "Al Buruuj", "Al Insyiqaaq", "Al Muthaffifiin", "Al Infithaar", "At Takwiir", "'Abasa", "An Naazi'aat", "An Naba'"];
const J29 = ["Al Mursalaat", "Al Insaan", "Al Qiyaamah", "Al Muddatstsir", "Al Muzzammil", "Al Jinn", "Nuh", "Al Ma'aarij", "Al Haaqqah", "Al Qalam", "Al Mulk"];
const MAPEL_RAPOR = [["fiqih", "FIQIH"], ["it", "IT (TEKNOLOGI INFORMASI)"], ["karakter", "PENDIDIKAN KARAKTER"], ["bing", "BAHASA INGGRIS"]];

export const RP_CSS = `.rp{font-family:Montserrat,Arial,sans-serif;color:#17181A}
.qnama-hal{display:flex;flex-direction:column;gap:3px;margin:0 0 12px;padding:0;font-size:13.3px}.qnama-hal b,.qnama-hal i{font-weight:700}.qnama-hal i{display:inline-block;width:50px;font-style:normal}.rp .qid td.qv1{white-space:nowrap;overflow:hidden;text-overflow:clip}
.rp-page{width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box;padding:166px 77px 160px 77px;margin:0 auto 16px;box-shadow:0 1px 6px rgba(0,0,0,.15)}
.rp-bg{position:absolute;left:0;top:0;width:794px;height:1123px;z-index:0}.rp-page>*:not(.rp-bg){position:relative;z-index:1}
.rp h1{margin:0;text-align:center;font-size:21px;font-weight:800;color:#3D5F78;letter-spacing:.8px}.rp .qsub{text-align:center;font-size:13px;font-weight:700;color:#087A43;letter-spacing:.3px;margin:3px 0 0}
.rp .qgaris{border-top:2px solid #3D5F78;border-bottom:1px solid #E5AC4C;height:2px;margin:6px 0 7px}.rp .qid td b{font-weight:700}.rp .qnote{margin-top:4px!important}
.rp .qsec{font-size:14px;font-weight:700;color:#087A43;border-bottom:1.5px solid #E5AC4C;padding-bottom:3px;margin:10px 0 6px}
.rp .qnote{font-size:12.5px;font-style:italic;margin:0 0 5px}.rp .qpt{display:block;font-size:9px;line-height:1.05;font-weight:700;white-space:normal;letter-spacing:-.1px}.rp td.qv:has(.qpt){padding-left:1px;padding-right:1px}.rp .qlbl{font-size:13.3px;font-weight:700;color:#3D5F78;margin:8px 0 4px}
.rp table{border-collapse:collapse;width:100%;table-layout:fixed}.rp td,.rp th{border:1px solid #000;padding:2px 5px;font-size:12.5px;line-height:1.25;vertical-align:middle;height:25px}.rp th{height:22px}
.rp th{background:#3D5F78;color:#fff;font-weight:700;text-align:center}.rp .qh2 th{background:#DCE8F0;color:#3D5F78}.rp .qh2 th.qj29{background:#FBEFD9}
.rp .qc{text-align:center}.rp .qb{font-weight:700}.rp .qs{font-size:12px}.rp .qnw{white-space:nowrap;overflow:hidden;font-size:11.5px}.rp .qtight td{height:18.5px}.rp .qtight td.qs{padding-left:0;padding-right:0;font-size:11px;letter-spacing:-.2px}.rp .qtight td.qnw{padding-left:4px;padding-right:1px}.rp .rp-p1{padding-top:182px}.rp .rp-p4{padding-top:200px}.rp .rp-p2{padding-top:176px}.rp .rp-p3{padding-top:182px}.rp .rp-p1 .qsec{margin:8px 0 5px}.rp .rp-p1 .qnote{margin:3px 0 4px!important}.rp .rp-p2 td{height:28px}.rp .rp-p2 th{height:25px}.rp .rp-p3 td{height:27px}.rp .rp-p4 .qbox{min-height:112px}.rp .rp-p4 .qbox.qe{min-height:80px}.rp .rp-p4 .qket td{height:24px}.rp .qh2 th{font-size:12px;padding:1px 2px}.rp .qket td,.rp .qket th{font-size:12.5px;height:22px}.rp .qn30{background:#DCE8F0}.rp .qn29{background:#FBEFD9}.rp .qjx{background:#E3F2EA}.rp .qtot{background:#EEF2F5;font-weight:700}
.rp .qz{background:#F4F7F9}.rp .qv{font-weight:700;color:#0B5D3B}.rp .qred{color:#E2564E}
.rp .qid td{border:none;font-size:12.5px;padding:1px 3px;height:auto}.rp .qid td.qk{font-weight:700}
.rp .qbox{border:1px solid #000;min-height:150px;padding:8px 12px;font-size:14px;line-height:1.5;white-space:pre-line;text-align:justify;text-align-last:left;hyphens:manual}
.rp .qg{display:flex;align-items:center;justify-content:center;position:relative}.rp .qstempel{position:absolute;width:132px;height:88px;max-width:none;max-height:none;left:50%;top:50%;margin:-47px 0 0 -128px;z-index:2;pointer-events:none}.rp .qttd3 .qstempel{width:86px;height:57px;margin:-33px 0 0 -84px}.rp .qttd-img{max-height:92%;max-width:88%;object-fit:contain}.rp .qttd{display:flex;justify-content:space-around;text-align:center;font-size:14px;margin-top:6px}.rp .qttd>div{width:45%}.rp .qttd .qg{height:84px;width:100%}.rp .qttd3 .qg{width:100%}
.rp .qstats{display:flex;gap:8px;margin:2px 0 8px}.rp .qstat{flex:1;border:1px solid #000;border-top:3px solid #087A43;border-radius:6px;padding:7px 10px;background:#F4F7F9}
.rp .qstat:nth-child(2){border-top-color:#3D5F78}.rp .qstat:nth-child(3){border-top-color:#E5AC4C}
.rp .qstat span{display:block;font-size:12.5px;color:#3D5F78;font-weight:700}.rp .qstat b{display:block;font-size:19px;color:#17181A;margin:2px 0 1px}.rp .qstat small{font-size:12px;color:#2F3D46}
.rp .qttd3{display:flex;justify-content:space-between;text-align:center;font-size:13.5px;margin-top:6px}.rp .qttd3>div{width:32%}.rp .qttd3 .qg{height:54px}.rp .qttd3 b{font-size:13px;white-space:nowrap}.rp .rp .qtgl{text-align:right;font-size:13.5px}.rp-mid .qsec{margin:6px 0 4px}.rp-mid .qstats{margin:2px 0 5px}.rp-mid .qstat{padding:4px 10px}.rp-mid .qstat b{font-size:18px;margin:0}.rp-mid .qstat small{display:block;font-size:12px;line-height:1.3}.rp-mid td{height:23px;padding-top:1px;padding-bottom:1px}.rp-mid th{height:23px}.rp-mid .qbox{min-height:0;padding:5px 12px;line-height:1.42}.rp-mid .qttd3{padding-left:40px}.rp-mid .qttd3>div{width:31%}.rp-mid .qttd3 .qg{height:36px}.rp-mid .qnote{margin:2px 0 3px!important}.rp .rp-pres{padding-top:188px}.rp .rp-pres .qbox{min-height:98px}.rp .rp-pres .qbox.qe{min-height:64px}.rp .rp-pres .qket td{height:22px}.rp .rp-pres .qttd3{padding-left:40px}.rp .rp-pres .qttd3 .qg{height:78px}.rp .rp-pres .qttd3>div{width:31%}`;

// tanda tangan tersimpan (Akun → Tanda Tangan) ditempel otomatis di atas nama
const mdr = s => (s && L.mudirUntuk(L.pondokOfSantri(s))) || L.mudirStaff() || L.staffAman("syamsul");
// nama di bawah tanda tangan: tanpa sapaan (Ust./Ustadz/Ustadzah), cukup nama + gelar
const namaTtd = n => String(n || "").replace(/^\s*(ustadzah|ustadz|ustazah|ustaz|ustz?\.?|ust\.?)\s+/i, "").trim();
const ttdImg = id => { const t = L.ttdOf(id); return t ? `<img class="qttd-img" src="${t}" alt="">` : ""; };
// v6.42 tanda tangan Mudir + stempel pondok otomatis (hanya bila tanda tangan ada)
const ttdStempel = id => (ttdImg(id) || "") + stempelImg("qstempel"); // v6.49: stempel pondok selalu dipasang di kolom Mudir
function nilaiJuz(d, j) {
  if (!d) return null;
  const v = Object.entries(d).filter(([k]) => (j >= 29 ? k.startsWith(j + ":") : k === "j" + j)).map(([, x]) => x).filter(x => x !== "" && x != null);
  return v.length ? Math.round(v.reduce((a, b) => a + Number(b), 0) / v.length) : null;
}
const d = x => (x == null || x === "" ? "" : esc(x));

// tabel identitas: nilai satu baris (tidak turun ke bawah); nama panjang dikecilkan sedikit agar tetap muat
const identTabel = idr => `<table class="qid"><colgroup><col style="width:96px"><col style="width:244px"><col style="width:120px"><col></colgroup>${idr.map(r => `<tr><td class="qk">${r[0]}</td><td class="qv1"${String(r[1]).length > 30 ? ' style="font-size:11.5px"' : ""}>: <b>${esc(r[1])}</b></td><td class="qk">${r[2]}</td><td class="qv1">: <b>${esc(r[3])}</b></td></tr>`).join("")}</table>`;
// v9.4 prestasi yang ditandai "Tulis di rapor" (paling banyak 3); tanpa prestasi = tidak ada tambahan apa pun
const tPrestasi = (sid, rg) => { const l = prestasiRapor(sid, rg); return l.length ? `<div class="qlbl" style="margin-top:12px">Prestasi semester ini</div><table class="qket"><colgroup><col style="width:350px"><col style="width:140px"><col></colgroup><tr><th>Lomba / kegiatan</th><th>Capaian</th><th>Tingkat</th></tr>${l.map(r => `<tr><td>${esc(r.lomba)}</td><td class="qc">${esc(r.capaian)}</td><td class="qc">${esc(r.tingkat)}</td></tr>`).join("")}</table>` : ""; };
export function raporHTML(sid, periode) {
  const s = L.santriById(sid), a = L.asramaById(s.asrama), mus = L.staffById(a.musyrif), h = L.hafalan(s);
  const rgS = L.periodeRange("semester"), nt = L.nilaiUjian(sid)[periode] || {}, kh = L.kehadiranHalaqah(sid, rgS), mb = L.mutPerButir(sid, rgS), bIb = L.butirRapor(mb.ibadah);
  const cat = (get("raporCatatan", L.idCatatan(sid, periode)) || {}).teks || "";
  const head = `<img class="rp-head rp-bg" src="${RPBG()}" alt="">`, foot = "";
  // ---------- halaman 1: identitas & tahfidz ----------
  const idr = [["Nama Santri", s.nama, "Halaqah", (L.guruHalaqah(s) || mus).pendek], ["NIS", s.nis || "—", "Asrama", a.nama], ["Kelas", s.kelas, "Semester", L.semesterKini().nama + (periode === "mid" ? " (Tengah Semester)" : "")], ["Wali Asrama", mus.nama, "Tahun Pelajaran", L.setelan().tp]];
  const ident = identTabel(idr);
  const ph = x => (x == null || x === "" ? "" : L.predikat(Number(x)).h), /* v6.60: sel = A/B/C/D; istilah Mumtaz dst. hanya di baris Predikat tahfidz */ v30 = n => ph(nt["30:" + n]), v29 = n => ph(nt["29:" + n]); // v6.59: rapor hanya predikat tahfidz
  const left = J30.map((nm, i) => [114 - i, nm]), right = J29.map((nm, i) => [77 - i, nm]);
  const blocks = [left.slice(0, 13), left.slice(13, 25), left.slice(25), right];
  let rows = "";
  for (let r = 0; r < 13; r++) rows += "<tr>" + blocks.map((b, bi) => b[r] ? `<td class="qc qs ${bi === 3 ? "qn29" : "qn30"}">${b[r][0]}</td><td class="qnw">${b[r][1]}</td><td class="qc qv">${bi === 3 ? v29(b[r][0]) : v30(b[r][0])}</td>` : `<td></td><td></td><td></td>`).join("") + "</tr>";
  const cg = `<colgroup>${"<col style='width:30px'><col style='width:92px'><col style='width:37px'>".repeat(4)}</colgroup>`;
  const tJuz = `<table class="qtight">${cg}<tr><th colspan="9">JUZ 30</th><th colspan="3">JUZ 29</th></tr><tr class="qh2">${[0, 1, 2, 3].map(i => `<th class="${i === 3 ? "qj29" : ""}">No</th><th class="${i === 3 ? "qj29" : ""}">Nama Surat</th><th class="${i === 3 ? "qj29" : ""}">Nilai</th>`).join("")}</tr>${rows}</table>`;
  let g = ""; for (let r = 0; r < 4; r++) { g += "<tr>"; for (let c = 0; c < 7; c++) { const j = c * 4 + r + 1; /* v6.3: urut ke bawah dulu (kolom 1 = Juz 1–4), baru ke samping */ g += `<td class="qc qnw qjx">Juz ${j}</td><td class="qc qv">${ph(nt["j" + j])}</td>`; } g += "</tr>"; }
  const tLain = `<table class="qtight"><colgroup>${"<col style='width:46px'><col>".repeat(7)}</colgroup><tr>${"<th>Juz</th><th>Nilai</th>".repeat(7)}</tr>${g}</table>`;
  const all = Object.values(nt).filter(x => x !== "" && x != null).map(Number), jml = all.reduce((x, y) => x + y, 0), rata = all.length ? Math.round(jml / all.length) : null;
  const tasmi = DATA.urutanJuz.filter(j => L.juzTasmiLulus(h).includes(j)), blmT = DATA.urutanJuz.filter(j => (h.belumTasmi || []).includes(j));
  const tSum = `<table><colgroup><col style="width:170px"><col style="width:150px"><col style="width:160px"><col></colgroup>
    <tr><td class="qtot">Predikat tahfidz</td><td class="qc qb" colspan="3">${rata == null ? "" : L.predikatTahfidz(rata).t + " (" + L.predikatTahfidz(rata).a + ")"}</td></tr>
    <tr><td class="qtot">Total hafalan</td><td class="qc qb">${esc(L.fmtJumlah(h))}</td><td class="qtot">Kehadiran halaqah</td><td class="qc qb">${kh.pct == null ? "—" : kh.pct + "% · " + L.predikatMut(kh.pct).h + " (" + L.predikatMut(kh.pct).t + ")"}</td></tr>
    <tr><td class="qtot">Tasmi' yang telah lulus</td><td colspan="3">${tasmi.length ? "Juz " + tasmi.join(", ") : "—"}${blmT.length ? ` <i>(belum tasmi': Juz ${blmT.join(", ")})</i>` : ""}</td></tr></table>`;
  const namaHal = `<div class="qnama-hal"><span><i>Nama</i>: <b>${esc(s.nama)}</b></span><span><i>NIS</i>: <b>${esc(s.nis || "—")}</b></span></div>`;
  const p1 = `<div class="rp-page rp-p1">${head}<h1>LAPORAN HASIL BELAJAR SANTRI</h1><p class="qsub">PONDOK TAHFIDZ MODERN KAMPUNG QUR'AN AL MUAWANAH</p><div class="qgaris"></div>${ident}
    <div class="qsec">A. PERKEMBANGAN TAHFIDZ AL-QUR'AN</div>
    ${tJuz}<div class="qlbl">Juz lainnya</div>${tLain}<div style="height:8px"></div>${tSum}${foot}</div>`;
  // ---------- halaman 2: mapel ----------
  // Bahasa Inggris memakai istilah Inggris; urutan tampil: Reading & Listening, Speaking, Writing, Attitude, Attendance, Final Score
  const mp = id => { const m = L.mapelById(id), na = L.nilaiAkhir(sid, id) || {}, asp = na.aspek || {}, ak = na.akhir; // v6.30: aspek = sumber yang sama dengan nilai akhir (ikut nilai kelas lama)
    const en = id === "bing", urut = en ? [2, 0, 1, 3].filter(i => i < m.aspek.length) : m.aspek.map((_, i) => i), kh = L.kehadiranKelas(sid, id).pct;
    const pasN = (L.nilaiAkhir(sid, id) || {}).pas;
    return { m, en, rows: urut.map(i => [m.aspek[i], asp[i]]), hadir: [en ? "Attendance" : "Kehadiran", kh], pas: [en ? "Final Assessment (PAS)" : "PAS (Projek, UTS, UAS)", pasN], ak, lab: en ? ["Aspect", "Score", "Grade", "Final Score"] : ["Aspek", "Nilai", "Predikat", "Nilai Akhir"] }; };
  // tiap mapel: aspek-aspek, kehadiran, PAS, lalu Nilai Akhir. Baris kosong mengisi agar dua tabel sejajar.
  const isiNilai = v => `<td class="qc qv">${d(v)}</td><td class="qc">${v === "" || v == null ? "" : L.predikat(Number(v)).h}</td>`;
  const pair = ids => { const P = ids.map(mp);
    // isi tiap tabel: aspek → PAS (kehadiran tidak ditulis — keputusan pengguna; tetap masuk hitungan nilai akhir); baris kosong (bila ada) di paling bawah agar dua tabel tetap sejajar
    const isi = P.map(p => [...p.rows.map(r => `<td>${esc(r[0])}</td>${isiNilai(r[1])}`),
      `<td class="qk">${p.pas[0]}</td>${isiNilai(p.pas[1])}`]);
    const n = Math.max(...isi.map(x => x.length));
    let body = ""; for (let i = 0; i < n; i++) body += `<tr class="${i % 2 ? "qz" : ""}">` + isi.map(x => x[i] || "<td></td><td></td><td></td>").join("") + "</tr>";
    return `<table><colgroup>${"<col style='width:179px'><col style='width:70px'><col style='width:70px'>".repeat(2)}</colgroup>
      <tr>${ids.map(id => `<th colspan="3">${MAPEL_RAPOR.find(x => x[0] === id)[1]}</th>`).join("")}</tr><tr class="qh2">${P.map(p => `<th>${p.lab[0]}</th><th>${p.lab[1]}</th><th>${p.lab[2]}</th>`).join("")}</tr>${body}
      <tr>${P.map(p => `<td class="qtot">${p.lab[3]}</td><td class="qtot qc">${p.ak ?? ""}</td><td class="qtot qc">${p.ak == null ? "" : L.predikat(p.ak).h}</td>`).join("")}</tr></table>`; };
  const aks = MAPEL_RAPOR.map(([id]) => (L.nilaiAkhir(sid, id) || {}).akhir).filter(x => x != null), jak = aks.reduce((x, y) => x + y, 0);
  const p2 = `<div class="rp-page rp-p2">${head}${namaHal}<div class="qsec" style="margin-top:0">B. PENILAIAN MATA PELAJARAN</div>
    ${pair(["fiqih", "it"])}<div style="height:16px"></div>${pair(["karakter", "bing"])}<div style="height:16px"></div>
    <table><colgroup><col style="width:179px"><col style="width:70px"><col style="width:70px"><col style="width:179px"><col></colgroup><tr><td class="qtot">Jumlah nilai akhir</td><td class="qc qb">${aks.length ? jak : ""}</td><td></td><td class="qtot">Rata-rata</td><td class="qc qb">${aks.length ? Math.round(jak / aks.length) : ""}</td></tr></table>
    <p class="qnote">PAS = 30% projek + 30% UTS + 40% UAS. Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran. KKM ${L.KKM}.</p>${foot}</div>`;
  // ---------- halaman 3: mutaba'ah ----------
  const mt = (items, pcts) => { const half = Math.ceil(items.length / 2); let b = "";
    for (let r = 0; r < half; r++) b += `<tr class="${r % 2 ? "qz" : ""}">` + [r, r + half].map(i => items[i] ? `<td class="qc qs">${i + 1}</td><td class="qs">${esc(items[i])}</td><td class="qc qv">${pcts[i] == null ? "" : L.predikatMut(pcts[i]).h}</td>` : "<td></td><td></td><td></td>").join("") + "</tr>";
    return `<table><colgroup>${"<col style='width:28px'><col style='width:245px'><col style='width:46px'>".repeat(2)}</colgroup><tr>${"<th>No</th><th>Poin</th><th>Nilai</th>".repeat(2)}</tr>${b}</table>`; };
  const p3 = `<div class="rp-page rp-p3">${head}${namaHal}<div class="qsec" style="margin-top:0">C. MUTABA'AH IBADAH DAN ADAB</div>
    <div class="qlbl" style="margin-top:2px">Ibadah</div>${mt(bIb.map(([x]) => x.replace(/ atau /, " & ")), bIb.map(([, v]) => v))}<div class="qlbl" style="margin-top:14px">Adab</div>${mt(DATA.adab, mb.adab)}${foot}</div>`;
  // ---------- halaman 4: catatan & tanda tangan ----------
  const tgl = L.sekarangWib(), tg = `${tgl.getDate()} ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][tgl.getMonth()]} ${tgl.getFullYear()}`;
  const ket = [["A", "Istimewa", "90 – 100", "90 – 100%"], ["B", "Baik", "80 – 89", "75 – 89%"], ["C", "Cukup", L.KKM + " – 79", "60 – 74%"], ["D", "Perlu bimbingan", "di bawah " + L.KKM, "di bawah 60%"]];
  // v9.4 ada prestasi → tiga tanda tangan sebaris (seperti rapor tengah semester) agar tidak terdorong ke kaki halaman
  const pres = tPrestasi(sid, rgS), kolomMudir = `<div class="qg">${ttdStempel(mdr(s).id)}</div><b style="text-decoration:underline">${esc(namaTtd(mdr(s).nama))}</b></div>`;
  const ttd4 = pres ? `<div class="qtgl" style="margin-top:14px;text-align:right;font-size:13.5px">Metro, ${tg}</div><div class="qttd3" style="margin-top:6px"><div>Orang Tua / Wali<div class="qg"></div><b>_________________________</b></div><div>Wali Asrama<div class="qg">${ttdImg(mus && mus.id)}</div><b style="text-decoration:underline">${esc(namaTtd(mus.nama))}</b></div><div>Mengetahui, Mudir${kolomMudir}</div>`
    : `<div class="qtgl" style="margin-top:18px;text-align:right;font-size:13.5px">Metro, ${tg}</div><div class="qttd" style="margin-top:6px"><div>Orang Tua / Wali<div class="qg"></div><b>______________________________</b></div><div>Wali Asrama / Wali Halaqah<div class="qg">${ttdImg(mus && mus.id)}</div><b style="text-decoration:underline">${esc(namaTtd(mus.nama))}</b></div></div>
    <div class="qttd" style="margin-top:14px"><div>Mengetahui,<br>Mudir<div class="qg">${ttdStempel(mdr(s).id)}</div><b style="text-decoration:underline">${esc(namaTtd(mdr(s).nama))}</b></div></div>`;
  const p4 = `<div class="rp-page rp-p4${pres ? " rp-pres" : ""}">${head}<div class="qsec" style="margin-top:0">D. CATATAN WALI ASRAMA / WALI HALAQAH</div><div class="qbox">${esc(cat)}</div>${pres}
    <div class="qsec">E. TANGGAPAN ORANG TUA / WALI</div><div class="qbox qe"></div>
    <div class="qlbl" style="margin-top:16px">Keterangan predikat</div><table class="qket"><colgroup><col style="width:80px"><col style="width:170px"><col style="width:200px"><col></colgroup><tr><th>Predikat</th><th>Arti</th><th>Nilai (Tahfidz dan Mapel)</th><th>Capaian Mutaba'ah dan Adab</th></tr>
    ${ket.map((r, i) => `<tr>${r.map((v, j) => `<td class="qc ${j === 0 ? "qb" : ""} ${i === 3 && j === 0 ? "qred" : ""}">${v}</td>`).join("")}</tr>`).join("")}</table>
    ${ttd4}${foot}</div>`;
  return p1 + p2 + p3 + p4;
}


// ---------- rapor tengah semester: 1 halaman, ringkas ----------
export function raporMidHTML(sid) {
  const s = L.santriById(sid), a = L.asramaById(s.asrama), mus = L.staffById(a.musyrif), cp = L.capaianSemester(s), h = cp.h;
  const rgM = L.periodeRange("mid"), nt = L.nilaiUjian(sid).mid || {}, kh = L.kehadiranHalaqah(sid, rgM), mp = L.mutPersen(sid, rgM);
  const cat = (get("raporCatatan", L.idCatatan(sid, "mid")) || {}).teks || "";
  const head = `<img class="rp-head rp-bg" src="${RPBG()}" alt="">`, foot = "";
  const idr = [["Nama Santri", s.nama, "Halaqah", (L.guruHalaqah(s) || mus).pendek], ["NIS", s.nis || "—", "Asrama", a.nama], ["Kelas", s.kelas, "Semester", L.semesterKini().nama + " (Tengah Semester)"], ["Wali Asrama", mus.nama, "Tahun Pelajaran", L.setelan().tp]];
  const ident = identTabel(idr);
  const uj = Object.values(nt).filter(x => x !== "" && x != null).map(Number), ujR = uj.length ? Math.round(uj.reduce((x, y) => x + y, 0) / uj.length) : null;
    const A = `<div class="qstats"><div class="qstat"><span>Hafalan tengah semester</span><b>${esc(L.fmtBaris(cp.baris))}</b><small>Target ${L.targetSemester()} juz/semester · ${cp.setor}× setor</small></div>
    <div class="qstat"><span>Total seluruh hafalan</span><b>${esc(L.fmtJumlah(h))}</b><small>${h.khatam ? "Khatam 30 juz" : "Selesai semester ini: " + (cp.juzBaru.length ? "Juz " + cp.juzBaru.join(", ") : "—")}</small></div>
    <div class="qstat"><span>Posisi hafalan sekarang</span><b>${h.khatam ? "Khatam" : "Juz " + h.aktif}</b><small>${h.khatam ? "" : esc(L.posLabel(h.aktif, h.baris).replace(/^Juz \d+ · /, ""))}</small></div></div>
    <table><colgroup><col style="width:150px"><col style="width:150px"><col style="width:150px"><col></colgroup><tr><td class="qtot">Predikat ujian tahfidz</td><td>${ujR == null ? "—" : `<b>${L.predikatTahfidz(ujR).t}</b> (${L.predikatTahfidz(ujR).a})`}</td>
    <td class="qtot">Kehadiran halaqah</td><td>${kh.pct == null ? "—" : `<b>${kh.pct}%</b> · ${L.predikatMut(kh.pct).h} (${L.predikatMut(kh.pct).t})`}</td></tr></table>`;
  const mrows = MAPEL_RAPOR.map(([id, nm], i) => { const n = L.nilaiAkhir(sid, id) || {}, v = n.pts === "" ? null : n.pts;
    return `<tr class="${i % 2 ? "qz" : ""}"><td class="qc">${i + 1}</td><td>${id === "it" ? "Teknologi Informasi (IT)" : esc(L.mapelById(id).nama)}</td><td class="qc">${n.hadir == null ? "—" : n.hadir + "%"}</td><td class="qc qv">${v ?? "—"}</td><td class="qc">${v == null ? "—" : L.predikat(Number(v)).h + " · " + L.predikat(Number(v)).t}</td></tr>`; }).join("");
  const B = `<table><colgroup><col style="width:34px"><col><col style="width:100px"><col style="width:120px"><col style="width:150px"></colgroup><tr><th>No</th><th>Mata Pelajaran</th><th>Kehadiran</th><th>Nilai UTS</th><th>Predikat</th></tr>${mrows}</table>`;
  const mr = (nm, v) => { const p = L.predikatMut(v); return `<td class="qtot">${nm}</td><td class="qc qv">${v == null ? "—" : v + "%"}</td><td class="qc">${v == null ? "—" : p.h + " · " + p.t}</td>`; };
  const C = `<table><colgroup><col style="width:130px"><col style="width:70px"><col style="width:105px"><col style="width:130px"><col style="width:70px"><col></colgroup><tr><th>Aspek</th><th>Capaian</th><th>Predikat</th><th>Aspek</th><th>Capaian</th><th>Predikat</th></tr><tr>${mr(`Ibadah (${L.butirRapor(L.mutPerButir(sid, rgM).ibadah).length - (L.hitunganBaru(rgM) ? 3 : 0)} butir)`, mp.ibadah)}${mr(`Adab (${DATA.adab.length} butir)`, mp.adab)}</tr></table>`;
  const tgl = L.sekarangWib(), tg = `${tgl.getDate()} ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][tgl.getMonth()]} ${tgl.getFullYear()}`;
  return `<div class="rp-page rp-mid">${head}<h1>LAPORAN TENGAH SEMESTER</h1><p class="qsub">PONDOK TAHFIDZ MODERN KAMPUNG QUR'AN AL MUAWANAH</p><div class="qgaris"></div>${ident}
    <div class="qsec">A. CAPAIAN TAHFIDZ AL-QUR'AN</div>${A}
    <div class="qsec">B. MATA PELAJARAN</div>${B}<p class="qnote">Nilai Ujian Tengah Semester (UTS). Nilai akhir disampaikan pada rapor akhir semester. KKM ${L.KKM}.</p>
    <div class="qsec">C. MUTABA'AH IBADAH DAN ADAB</div>${C}<p class="qnote">Dari ${mp.isi || 0} hari mutaba'ah terisi. A 90–100% · B 75–89% · C 60–74% · D di bawah 60%.</p>
    <div class="qsec">D. CATATAN WALI ASRAMA</div><div class="qbox" style="min-height:50px">${esc(cat)}</div>
    <div class="qtgl" style="margin-top:8px;text-align:right;font-size:13.5px">Metro, ${tg}</div><div class="qttd3" style="margin-top:3px"><div>Orang Tua / Wali<div class="qg"></div><b>_________________________</b></div><div>Wali Asrama<div class="qg">${ttdImg(mus && mus.id)}</div><b style="text-decoration:underline">${esc(namaTtd(mus.nama))}</b></div><div>Mengetahui, Mudir<div class="qg">${ttdStempel(mdr(s).id)}</div><b style="text-decoration:underline">${esc(namaTtd(mdr(s).nama))}</b></div></div>${foot}</div>`;
}

export const raporDoc = (sid, periode, ref) => L.denganSemester(ref, () => susunDoc(sid, periode));
function susunDoc(sid, periode) {
  const s = L.santriById(sid);
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rapor ${esc(s.nama)}</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:0}body{margin:0;background:#E9ECEF}${RP_CSS}@media print{body{background:#fff}.rp-page{margin:0;box-shadow:none;page-break-after:always}}</style></head>
<body><div class="rp">${periode === "mid" ? raporMidHTML(sid) : raporHTML(sid, periode)}</div></body></html>`;
}

function useWidth() {
  const [w, setW] = useState(() => Math.min(window.innerWidth || 390, 480));
  useEffect(() => { const f = () => setW(Math.min(window.innerWidth || 390, 480)); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return w;
}

export function RaporView({ sid }) {
  useApp();
  const s = L.santriById(sid), a = L.asramaById(s.asrama), m = me();
  const [periode, setPeriode] = useState("smt"); const [zoom, setZoom] = useState(false);
  // semester lalu di tahun pelajaran ini masih bisa dibuka & dicetak
  const st = L.setelan(), adaLalu = L.today() >= st.genapMulai, [lalu, setLalu] = useState(false), ref = adaLalu && lalu ? st.ganjilSelesai : null, dg = f => L.denganSemester(ref, f), nmSmt = dg(() => L.semesterKini().nama);
  const key = dg(() => L.idCatatan(sid, periode)), ex = get("raporCatatan", key);
  const [teks, setTeks] = useState(ex ? ex.teks : ""); const [kk, setKk] = useState(key);
  if (kk !== key) { setKk(key); setTeks(ex ? ex.teks : ""); }
  const bolehCatat = m && (a.musyrif === m.id || (L.guruHalaqah(s) || {}).id === m.id);
  const hal = periode === "mid" ? 1 : 4, dlOk = useDownloads(), w = useWidth(), k = zoom ? 1 : (w - 32) / 794;
  const simpan = async () => { if (await put("raporCatatan", key, { santri: sid, periode, sem: dg(() => L.kodeSemester()), teks, oleh: m.id, ts: Date.now() })) toast("Catatan wali asrama tersimpan"); };
  const [aiBusy, aiRun] = useAIRun();
  const kurang = dg(() => L.kurangRapor(sid, periode)), [tanya, setTanya] = useState(null);
  // v19.8 khusus staf: kelengkapan absen halaqah (rapor tetap menulis persen saja = hadir ÷ sesi yang sudah diabsen)
  const lkHq = nav.user && nav.user.kind === "staff" ? dg(() => L.lengkapAbsen(L.kehadiranHalaqah(sid, L.periodeRange(periode === "mid" ? "mid" : "semester")))) : null;
  const [, setDok] = useState(!!paket("dok")); const [, setSt] = useState(0); useEffect(() => { if (!paket("dok")) muatPaket("dok").then(() => setDok(true), () => { }); siapkanStempel(() => setSt(x => x + 1)); }, [useSinyal()]);
  const cekDulu = f => (kurang.length ? setTanya(() => f) : f()); // v6.37: peringatan sebelum unduh bila nilai belum lengkap
  return html`<${SubHeader} title="Rapor" sub=${s.nama}><${Seg} diam items=${[["mid", "Tengah semester"], ["smt", "Akhir semester"]]} value=${periode} onChange=${setPeriode} />${adaLalu ? html`<${Seg} diam small items=${[["g", "Genap"], ["l", "Ganjil"]]} value=${lalu ? "l" : "g"} onChange=${v => setLalu(v === "l")} />` : null}</${SubHeader}>
    <style>${RP_CSS}</style><div class="wrap">
      ${bolehCatat ? html`<${Card} title=${periode === "mid" ? "Catatan wali asrama · tengah semester" : "D. Catatan wali asrama · akhir semester"}><${Field} label="Catatan untuk rapor"><textarea class="in" maxLength="400" value=${teks} placeholder="Misal: Alhamdulillah hafalan lancar, perlu meningkatkan murojaah." onInput=${e => setTeks(e.target.value)}></textarea></${Field}>
        <${AiBtn} kecil label="Tulis draf dengan AI" busy=${aiBusy} onClick=${() => aiRun(async () => { setTeks(await tulisCatatanRapor(s, periode)); toast("Draf catatan dibuat. Periksa lalu simpan."); })} />
        <${Btn} kind="ghost" onClick=${simpan}>Simpan catatan</${Btn}></${Card}>` : null}
      ${lkHq && lkHq.kurang ? html`<div class="rp-kurang" role="status"><b>⚠ Absen halaqah belum lengkap</b><div>Kehadiran halaqah di rapor dihitung dari ${lkHq.isi} dari ${lkHq.sesi} sesi yang sudah diabsen. Sesi yang belum diabsen tidak dihitung.</div></div>` : null}
      ${kurang.length ? html`<div class="rp-kurang" role="status"><b>⚠ Nilai belum lengkap (yang kosong dihitung 0)</b>${kurang.map(x => html`<div>${x.nama}: ${x.kurang[0] === "belum dinilai sama sekali" ? "belum dinilai sama sekali" : x.kurang.join(", ") + " belum diisi"}</div>`)}</div>` : null}
      <div style="display:flex;justify-content:space-between;align-items:center;margin:0 2px 8px"><b style="font-size:14px">Pratinjau rapor · ${hal} halaman</b>
        <button class="link" onClick=${() => setZoom(!zoom)}>${zoom ? "Muat ke layar" : "Perbesar"}</button></div>
      <div style=${`overflow:${zoom ? "auto" : "hidden"};margin:0 calc(-1 * var(--tepi, 16px));padding:0 var(--tepi, 16px)`}>
        <div style=${`width:${794 * k}px;height:${(1123 + 16) * hal * k}px`}><div class="rp" data-asli="1" style=${`width:794px;transform:scale(${k});transform-origin:0 0`} dangerouslySetInnerHTML=${{ __html: dg(() => (periode === "mid" ? raporMidHTML(sid) : raporHTML(sid, periode))) }}></div></div></div>
      <div class="sticky-act"><div class="btn-row"><${Btn} icon="download" onClick=${() => cekDulu(() => unduhPdf(`Rapor ${s.nama} ${periode === "mid" ? "Tengah Semester" : "Semester"} ${nmSmt}`, async () => { await Promise.all([siapkanStempel(), muatPaket("dok")]); try { return await htmlKePdfVektor(raporDoc(sid, periode, ref), ".rp-page"); } catch (e) { console.warn("PDF vektor gagal, pakai gambar", e); return htmlKePdf(raporDoc(sid, periode, ref), ".rp-page"); } }))}>Unduh PDF</${Btn}>
        <${Btn} kind="outline" icon="file" onClick=${() => cekDulu(() => unduhWord(`Rapor ${s.nama} ${periode === "mid" ? "Tengah Semester" : "Semester"} ${nmSmt}`, async () => { await Promise.all([siapkanStempel(), muatPaket("dok")]); return htmlKeDocx(raporDoc(sid, periode, ref), ".rp-page"); }))}>Unduh Word</${Btn}></div></div>
      <p class="fab-note" style="margin-bottom:0">PDF untuk dicetak langsung. Word bisa diedit (misalnya memperbaiki nilai) sebelum dicetak.</p>
      <${Confirm} open=${!!tanya} title="Nilai belum lengkap" text=${`${kurang.map(x => x.nama).join(", ")} masih ada yang kosong dan dihitung 0. Tetap unduh rapor?`} yes="Tetap unduh" onYes=${() => { const f = tanya; setTanya(null); f && f(); }} onNo=${() => setTanya(null)} />
      <p class="fab-note">Rapor tidak tampil di akun wali santri.</p></div>`;
}
