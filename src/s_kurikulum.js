import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Tile, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, Bar, Confirm } from "./ui.js";
import { S, all, get, put, toast, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me, MenuEvaluasi } from "./common.js";
import { bolehAturPengganti, LembarPengganti } from "./pengganti.js";
import { LembarPelajaran, LembarDaftarJam, jamBelumMasuk, masukkanJam, rencanaUmum, kembaliUmum, teksBentrok, hapusJadwal, bolehAturJadwal } from "./jadwal.js";
import { Panel } from "./s_rekapmodul.js";
import { usePeriode } from "./s_rekap.js";
import { Evaluasi, SekatRinci } from "./s_laporan.js";
import { evKinerja, evMapel, denganLalu } from "./evaluasi.js";
import { jumlahPeriksa } from "./silabus.js";

export function slotStatus(j, tgl) {
  const d = get("absenKelas", L.absenKelasKey(j.id, tgl));
  const iz = all("izinGuru").some(i => i.guru === j.guru && i.tanggal === tgl);
  if (iz && !d) return ["Izin", "muted"];
  if (!d) return ["Belum absen", "red"];
  return d.materi ? ["Lengkap", "green"] : ["Jurnal belum", "gold"];
}

export function Kurikulum({ ro }) {
  useApp();
  const tgl = L.today(), hari = L.hariIni(), slots = L.jadwalHari(tgl).sort((a, b) => L.urutJadwal(a, b));
  const ok = slots.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length;
  const kosong = slots.filter(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)); return !d || !d.materi; }).length;
  const izin = all("izinGuru").filter(i => i.tanggal === tgl).length, periksa = jumlahPeriksa(me());
  return html`<${SubHeader} title="Kurikulum" sub=${ro ? "Pemantauan Mudir" + (((L.mudirPondok(me()) || []).length === 1) ? " · Pondok " + L.mudirPondok(me())[0] : "") : `Wadir Kurikulum · ${me().pendek}`} />
    <div class="wrap"><${Card}><div class="stats"><${Stat} label="Terlaksana" value=${`${ok}/${slots.length}`} sub=${hari} /><${Stat} label="Jurnal kosong" value=${kosong} tone=${kosong ? "red" : ""} /><${Stat} label="Guru izin" value=${izin} tone=${izin ? "gold" : ""} /></div></${Card}>
    ${ro ? html`<${MenuEvaluasi} ket="Pilih yang ingin dievaluasi" items=${[
      { ic: "checksq", w: "indigo", t: "Papan Kelengkapan", d: "Absen kelas, jurnal, nilai, dan progres silabus tiap mapel & kelas. Ingatkan guru lewat WhatsApp.", go: () => nav.go("papanKelengkapan") },
      { ic: "file", w: "blue", t: "Silabus", d: "Rencana materi tiap mapel per semester, persetujuan, dan kemajuannya menurut jurnal.", n: periksa, nl: "perlu diperiksa", tone: periksa ? "gold" : "", go: () => nav.go("silabus") },
      { ic: "award", w: "gold", t: "Rekap Nilai", d: "Nilai projek, UTS, UAS, PAS, dan nilai akhir per mapel dan per kelas.", go: () => nav.go("rekapNilai") },
      { ic: "star", w: "emerald", t: "Ranking Prestasi", d: "Peringkat santri gabungan tahfidz, nilai mapel, mutaba'ah, dan kehadiran. Umum dan per kelas.", go: () => nav.go("rankingPrestasi") },
      { ic: "calendar", w: "orange", t: "Jadwal & Pengampu", d: "Jadwal mengajar tiap hari, guru pengampu tiap mapel, dan jam pelajaran.", go: () => nav.go("gabung", { jenis: "jadwalPengampu" }) },
      { ic: "briefcase", w: "slate", t: "Izin Guru", d: "Guru yang izin tidak mengajar beserta alasannya.", n: izin, nl: "hari ini", tone: izin ? "gold" : "", go: () => nav.go("rekapIzinGuru") },
      { ic: "pin", w: "teal", t: "Absen Guru", d: "Guru mapel yang hadir, terlambat, izin, dan tidak hadir tiap jam pelajaran.", go: () => nav.go("absenGuruRekap") },
      { ic: "cal2", w: "pink", t: "Kalender", d: "Hari libur, jadwal khusus, dan tanggal semester.", go: () => nav.go("kalender") }]} />`
    : html`<${Card} title="Menu Kurikulum"><div class="tiles">
      <${Tile} icon="calendar" label="Jadwal & Pengampu" color="orange" onClick=${() => nav.go("gabung", { jenis: "jadwalPengampu", ro: false })} />
      <${Tile} icon="checksq" label="Papan Kelengkapan" color="indigo" onClick=${() => nav.go("papanKelengkapan")} />
      <${Tile} icon="file" label="Silabus" color="blue" badge=${periksa || null} onClick=${() => nav.go("silabus")} />
      <${Tile} icon="pin" label="Absen Guru" color="teal" onClick=${() => nav.go("absenGuruRekap")} />
      <${Tile} icon="briefcase" label="Izin Guru" color="slate" badge=${izin || null} onClick=${() => nav.go("rekapIzinGuru")} />
      <${Tile} icon="award" label="Rekap Nilai" color="gold" onClick=${() => nav.go("rekapNilai")} />
      <${Tile} icon="star" label="Ranking Prestasi" color="emerald" onClick=${() => nav.go("rankingPrestasi")} />
      <${Tile} icon="cal2" label="Kalender" color="pink" onClick=${() => nav.go("kalender")} />
      <${Tile} icon="clock" label="Koreksi Input Mapel" color="coral" onClick=${() => nav.go("riwayatModul", { modul: "mapel" })} /></div></${Card}>`}
    <${Card} title="Keterlaksanaan hari ini" right=${html`<small>${hari}</small>`}>${slots.length ? html`<div class="list">${slots.map(j => { const [t, tone] = slotStatus(j, tgl), g = L.staffById(j.guru);
      return html`<${Row} name=${`${g.pendek} · ${L.mapelById(j.mapel).nama}`} sub=${`Kelas ${j.kelas} · ${L.teksJam(j)}`} right=${html`<${Pill} t=${t} tone=${tone} />`} />`; })}</div>` : html`<${Empty} t="Hari ini tidak ada jadwal pelajaran." icon="calendar" />`}</${Card}></div>`;
}

// v29.7 (permintaan pemilik 2 Jan 2027): satu-satunya tempat mengatur jam; jam umum, dan jam khusus untuk hari yang berbeda
export function JamPelajaran({ ro, gabung: g } = {}) {
  useApp();
  const [hari, setHari] = useState(""), [atur, setAtur] = useState(false), [tanya, setTanya] = useState(null), bisa = !ro && bolehAturJadwal(), khusus = hari && L.hariJamKhusus(hari), dj = L.daftarJam(hari), luar = hari && !khusus ? [] : jamBelumMasuk(hari), beda = DATA.hari.filter(L.hariJamKhusus);
  return html`<${SubHeader} title=${g ? g.t : "Jam Pelajaran"} sub="Diatur Wadir Kurikulum">${g ? g.seg : null}<${Seg} small items=${[["", "Umum"], ...DATA.hari.map(h => [h, h.slice(0, 3)])]} value=${hari} onChange=${setHari} /></${SubHeader}><div class="wrap">
    <${Card} title=${hari ? `Jam ${hari}` : "Jam umum"} right=${hari ? html`<small>${khusus ? "Jam khusus" : "Sama dengan jam umum"}</small>` : null}>${dj.length ? html`<div class="list">${dj.map(x => html`<${Row} key=${x.k} name=${x.nama} icon=${html`<${Icon} n="clock" s=${18} />`} right=${html`<b class="jd-jt">${x.k}</b>`} />`)}</div>` : html`<${Empty} t="Belum ada jam pelajaran." icon="clock" />`}
      ${hari ? null : html`<p class="small">${beda.length ? `Hari dengan jam khusus: ${beda.join(", ")}.` : "Dipakai semua hari. Bila ada hari yang jamnya berbeda, pilih harinya di atas."}</p>`}
      ${bisa ? html`<div class="btn-row">${khusus ? html`<${Btn} kind="ghost" onClick=${() => setTanya(rencanaUmum(hari))}>Pakai jam umum</${Btn}>` : null}<${Btn} onClick=${() => setAtur(true)}>${!hari ? "Atur jam" : khusus ? "Atur jam" : `Buat jam khusus ${hari}`}</${Btn}></div>` : null}</${Card}>
    ${luar.length ? html`<${Card} title="Belum masuk daftar"><p class="small" style="margin:-4px 0 8px">Ada pelajaran pada pukul ${luar.map(x => x.k).join(", ")}.</p>${bisa ? html`<${Btn} kind="ghost" onClick=${() => masukkanJam(hari, luar)}>Masukkan ke daftar jam</${Btn}>` : null}</${Card}>` : null}
    ${hari ? null : html`<${Card} title="Hari aktif"><div class="kv"><span>KBM mapel</span><b>Senin – Jumat</b></div><div class="kv"><span>Halaqah tahfidz</span><b>Senin – Sabtu</b></div><div class="kv"><span>Sabtu</span><b>Halaqah Shubuh saja</b></div><div class="kv"><span>Ahad</span><b>Libur</b></div></${Card}>
    <p class="fab-note">Hari libur dan semester diatur di menu Kalender.</p>`}
    ${atur ? html`<${LembarDaftarJam} hari=${hari} onClose=${() => setAtur(false)} />` : null}
    <${Confirm} open=${!!tanya} title=${`${hari} memakai jam umum?`} text=${tanya && tanya.bentrok.length ? `Belum bisa, karena akan bentrok dengan ${teksBentrok(tanya.bentrok)}.` : `Jam khusus ${hari} dihapus${tanya && tanya.pindah.length ? ` dan ${tanya.pindah.length} pelajarannya mengikuti jam umum` : ""}.`} yes=${tanya && tanya.bentrok.length ? "Mengerti" : "Pakai jam umum"} onYes=${() => { const r = tanya; setTanya(null); if (!r.bentrok.length) kembaliUmum(hari, r); }} onNo=${() => setTanya(null)} /></div>`;
}

// Tabel satu hari (bentuk lama yang diminta kembali pemilik, 2 Jan 2027): baris = daftar jam hari itu, kolom = kelas; ketuk kotak untuk mengisi
export function Jadwal({ ro, gabung: g }) {
  useApp();
  const [hari, setHari] = useState(DATA.hari.includes(L.hariIni()) ? L.hariIni() : "Senin"), [edit, setEdit] = useState(null), [tanya, setTanya] = useState(false), [sibuk, setSibuk] = useState(false);
  const bisa = !ro && bolehAturJadwal(), semua = L.jadwalAll(), js = semua.filter(j => j.hari === hari), brs = L.barisJam(hari), nB = semua.filter(j => L.bentrok(j, j.id).length).length;
  const kosongkan = async () => { setTanya(false); setSibuk(true); let n = 0; for (const j of semua) if (await hapusJadwal(j)) n++; setSibuk(false); toast(`${n} pelajaran dikosongkan`); };
  const kotak = (jm, k) => { const c = js.find(j => j.kelas === k && L.teksJam(j) === jm.k), b = c && L.bentrok(c, c.id).length, nm = c && (L.mapelById(c.mapel) || { nama: c.mapel }).nama;
    return html`<button type="button" key=${jm.k + k} class=${"cell " + (c ? "c-" + c.mapel : "empty") + (b ? " bentrok" : "")} disabled=${!bisa} aria-label=${`${jm.nama || jm.k}, kelas ${k}: ${c ? `${nm}, ${L.staffAman(c.guru).pendek}` : "kosong"}`} onClick=${() => setEdit({ hari, kelas: k, jam: jm, cur: c })}>${c ? html`${nm.replace("Pendidikan ", "").replace("Bahasa ", "B. ")}<small>${L.staffAman(c.guru).pendek.replace(/^Ust(dzh)?\.\s*/, "")}</small>` : bisa ? "+" : ""}</button>`; };
  return html`<${SubHeader} title=${g ? g.t : "Jadwal Mengajar"} sub=${"Semester " + L.labelSemester()}>${g ? g.seg : null}<${Seg} small items=${DATA.hari.map(h => [h, h.slice(0, 3)])} value=${hari} onChange=${setHari} /></${SubHeader}>
    <div class="wrap">${bisa ? html`<button class="up-cta" onClick=${() => nav.go("imporJadwal")}><span class="up-ic"><${Icon} n="upload" s=${22} /></span><span><b>Impor jadwal dari dokumen</b><small>Excel, Word, PDF, atau foto</small></span><${Icon} n="chev" s=${18} /></button>` : null}
    ${nB ? html`<div class="note red"><${Icon} n="alert" s=${18} />Ada ${nB} pelajaran yang bentrok, kotaknya bergaris merah.</div>` : null}
    <${Card} title=${hari} right=${bisa ? html`<small>Ketuk kotak untuk mengisi</small>` : null}>${brs.length ? html`<div class="grid-j jd-grid"><span class="hd">Jam</span>${L.KELAS.map(k => html`<span class="hd" key=${k.id}>${k.id}</span>`)}
      ${brs.map(jm => html`<span class="jd-kj" key=${jm.k}>${jm.nama ? html`<b>${jm.nama}</b>` : null}<small>${jm.mulai}</small><small>${jm.selesai}</small></span>${L.KELAS.map(k => kotak(jm, k.id))}`)}</div>` : html`<${Empty} t="Belum ada jam pelajaran. Tambahkan di tab Jam." icon="clock" />`}</${Card}>
    ${bisa && semua.length ? html`<button type="button" class="link jd-baru" disabled=${sibuk} onClick=${() => setTanya(true)}>${sibuk ? "Mengosongkan…" : "Kosongkan semua untuk menyusun jadwal baru"}</button>` : null}
    ${edit ? html`<${LembarPelajaran} e=${edit} onClose=${() => setEdit(null)} />` : null}
    <${Confirm} open=${tanya} danger title="Kosongkan semua jadwal?" text=${`${semua.length} pelajaran dari Senin sampai Jumat dikosongkan, lalu Anda mengisi jadwal baru. Absen, jurnal, dan nilai yang sudah tersimpan tidak berubah.`} yes="Kosongkan" onYes=${kosongkan} onNo=${() => setTanya(false)} /></div>`;
}

export function Pengampu({ gabung: g }) {
  return html`<${SubHeader} title=${g ? g.t : "Mapel & Pengampu"} sub=${"Semester " + L.labelSemester()}>${g ? g.seg : null}</${SubHeader}><div class="wrap"><p class="small jd-ket">Mengikuti guru yang ditulis di tab Jadwal mengajar.</p>${DATA.mapel.map(m => html`<${Card} title=${m.nama}><div class="list">
    ${["7", "8", "9A", "9B"].map(k => { const dj = [...new Set(L.jadwalAll().filter(j => j.mapel === m.id && j.kelas === k).map(j => L.staffAman(j.guru).nama))], g = L.pengampu(m.id, k), nama = dj.length ? dj.join(" dan ") : g ? g.nama : ""; return html`<${Row} name=${"Kelas " + k} sub=${nama || "Belum ada pengampu"} icon=${html`<${Icon} n="users" s=${18} />`} />`; })}</div>
    <div class="chips mt8">${m.aspek.map(a => html`<${Pill} t=${a} tone="blue" />`)}</div></${Card}>`)}</div>`;
}

const rataP = xs => { const v = xs.filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
export function KinerjaGuru() {
  useApp();
  const p = usePeriode("bulanan", null, "kbm"), guru = L.staffAktif().filter(s => (s.ajar || []).length || L.jadwalAll().some(j => j.guru === s.id));
  const rows = guru.map(g => { const k = L.kinerjaMapel(g.id, p.rg), iz = all("izinGuru").filter(i => i.guru === g.id && i.tanggal >= p.rg.dari && i.tanggal <= p.rg.sampai).length; return { g, k, iz }; });
  return html`<${SubHeader} title="Kinerja Guru Mapel" sub=${`${guru.length} guru · absen & jurnal per pertemuan`} />
    <div class="wrap rp-wrap">${p.bar}
      <${Evaluasi} judulLuar=${false} ev=${denganLalu(x => evKinerja(guru, x, { judul: "Kinerja guru mapel" }), p.jenis, p.rg)} /><${SekatRinci} t="Rincian per guru" />
      <${Panel} ic="checksq" warna="biru" judul="Pertemuan terlaksana" ket="Pertemuan yang sudah diabsen dibanding jadwal" persen besar=${(v => (v == null ? null : v + "%"))(rataP(rows.map(r => r.k.pct)))}
        rows=${rows.map(r => ({ nama: r.g.nama, sub: `${r.k.absen}/${r.k.sesi} pertemuan · jurnal ${r.k.jurnal}${r.iz ? ` · izin ${r.iz}×` : ""}`, nilai: r.k.pct, v: r.k.pct == null ? "—" : r.k.pct + "%" }))} />
      <${Panel} ic="edit" warna="ungu" judul="Jurnal mengajar terisi" ket="Pertemuan yang ada materinya" persen besar=${(v => (v == null ? null : v + "%"))(rataP(rows.map(r => r.k.pctJ)))}
        rows=${rows.map(r => ({ nama: r.g.nama, sub: `${r.k.jurnal}/${r.k.sesi} pertemuan`, nilai: r.k.pctJ, v: r.k.pctJ == null ? "—" : r.k.pctJ + "%" }))} /></div>`;
}

export function RekapKehadiran() {
  useApp();
  return html`<${SubHeader} title="Rekap Kehadiran Kelas" sub="Dari absen kelas semua mapel" /><div class="wrap"><${Card}><div class="list">
    ${["7", "8", "9A", "9B"].map(k => { const ps = L.santriKelas(k).map(s => L.kehadiranKelas(s.id).pct).filter(x => x != null); const avg = ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length) : null;
      return html`<${Row} name=${"Kelas " + k} sub=${`${L.santriKelas(k).length} santri · ${all("absenKelas").filter(d => d.kelas === k).length} pertemuan`} right=${avg == null ? html`<${Pill} t="Belum ada" tone="muted" />` : html`<${Pill} t=${avg + "%"} tone=${avg >= 80 ? "green" : "red"} />`} onClick=${() => nav.go("rekapKelas", { kelas: k })} />`; })}</div></${Card}></div>`;
}

export function RekapNilai() {
  useApp();
  const avg = xs => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const pct2 = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const pasang = [...new Map(L.jadwalAll().map(j => [`${j.mapel}|${j.kelas}`, [j.mapel, j.kelas]])).values()];
  return html`<${SubHeader} title="Rekap Nilai" sub=${"Rata-rata & persen tuntas KKM per mapel · KKM " + L.KKM} /><div class="wrap rp-wrap">
    <${Evaluasi} judulLuar=${false} ev=${evMapel(pasang, L.periodeRange("semester"), { nilai: true })} /><${SekatRinci} t="Rincian per kelas" />${["7", "8", "9A", "9B"].map(k => {
    const per = DATA.mapel.map(m => { const v = L.santriKelas(k).map(s => (L.nilaiAkhir(s.id, m.id) || {}).akhir).filter(x => x != null); const low = v.filter(x => x < L.KKM).length;
      return { m, v, a: avg(v), low, tuntas: v.length ? pct2(v.length - low, v.length) : null }; });
    const totN = per.reduce((n, x) => n + x.v.length, 0), totLow = per.reduce((n, x) => n + x.low, 0), tuntasKelas = totN ? pct2(totN - totLow, totN) : null;
    return html`<${Panel} ic="award" warna=${totLow ? "merah" : "emas"} judul=${"Kelas " + k} ket=${totN ? `${totLow} dari ${totN} nilai santri (seluruh mapel) di bawah KKM` : "Belum ada nilai"} besar=${tuntasKelas == null ? null : tuntasKelas + "%"} besarNada=${tuntasKelas == null ? "mut" : (totLow ? "merah" : "hijau")} persen
      rows=${per.map(x => ({ nama: x.m.nama, sub: x.v.length ? `${x.v.length} santri dinilai · rata-rata ${x.a}${x.low ? ` · ${x.low} di bawah KKM` : ""}` : "", nilai: x.tuntas, v: x.v.length ? `${x.tuntas}% tuntas KKM` : "Belum ada nilai", nada: x.v.length ? (x.low ? "merah" : "hijau") : "mut" }))} kosongT="Belum ada nilai untuk kelas ini." />`; })}</div>`;
}

export function RekapIzinGuru() {
  useApp();
  const l = all("izinGuru").sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.ts - a.ts), [sel, setSel] = useState(null), kini = L.today();
  const ket = i => i.pengganti ? "Digantikan " + L.staffAman(i.pengganti).nama : i.tanggal >= kini ? "Belum ada pengganti" : "";
  return html`<${SubHeader} title="Izin Guru" sub="Ketuk izin untuk menetapkan pengganti" /><div class="wrap cs"><${Card}>${l.length ? html`<div class="list">${l.map(i => { const atur = i.tanggal >= kini && bolehAturPengganti(i);
      return html`<button type="button" key=${i.id} class="row cs-br" disabled=${!atur} onClick=${() => setSel(i)}><span class="row-t"><b>${L.staffAman(i.guru).nama}</b><small>${i.jenis} · ${L.fmtTgl(i.tanggal)}${i.alasan ? " · " + i.alasan : ""}</small>${ket(i) ? html`<small class=${i.pengganti ? "" : "cs-perlu"}>${ket(i)}</small>` : null}</span>${atur ? html`<${Icon} n="right" s=${18} />` : null}</button>`; })}</div>` : html`<${Empty} t="Belum ada izin guru." icon="briefcase" />`}</${Card}></div>
    ${sel ? html`<${LembarPengganti} i=${sel} onClose=${() => setSel(null)} />` : null}`;
}
