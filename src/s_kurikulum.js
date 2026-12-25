import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Tile, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Field, Seg, Section, Sheet, Bar } from "./ui.js";
import { S, all, get, put, toast, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me, MenuEvaluasi } from "./common.js";
import { bolehAturPengganti, LembarPengganti } from "./pengganti.js";
import { Panel } from "./s_rekapmodul.js";
import { usePeriode } from "./s_rekap.js";
import { Evaluasi, SekatRinci } from "./s_laporan.js";
import { bolehRapat } from "./tindak_lanjut.js";
import { evKinerja, evMapel, denganLalu } from "./evaluasi.js";

export function slotStatus(j, tgl) {
  const d = get("absenKelas", L.absenKelasKey(j.id, tgl));
  const iz = all("izinGuru").some(i => i.guru === j.guru && i.tanggal === tgl);
  if (iz && !d) return ["Izin", "muted"];
  if (!d) return ["Belum absen", "red"];
  return d.materi ? ["Lengkap", "green"] : ["Jurnal belum", "gold"];
}

export function Kurikulum({ ro }) {
  useApp();
  const tgl = L.today(), hari = L.hariIni(), slots = L.jadwalHari(tgl).sort((a, b) => a.jam.localeCompare(b.jam) || a.kelas.localeCompare(b.kelas));
  const ok = slots.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length;
  const kosong = slots.filter(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)); return !d || !d.materi; }).length;
  const izin = all("izinGuru").filter(i => i.tanggal === tgl).length;
  return html`<${SubHeader} title="Kurikulum" sub=${ro ? "Pemantauan Mudir" + (((L.mudirPondok(me()) || []).length === 1) ? " · Pondok " + L.mudirPondok(me())[0] : "") : `Wadir Kurikulum · ${me().pendek}`} />
    <div class="wrap"><${Card}><div class="stats"><${Stat} label="Terlaksana" value=${`${ok}/${slots.length}`} sub=${hari} /><${Stat} label="Jurnal kosong" value=${kosong} tone=${kosong ? "red" : ""} /><${Stat} label="Guru izin" value=${izin} tone=${izin ? "gold" : ""} /></div></${Card}>
    ${ro ? html`<${MenuEvaluasi} ket="Pilih yang ingin dievaluasi" items=${[
      { ic: "checksq", w: "indigo", t: "Papan Kelengkapan", d: "Absen kelas, jurnal, nilai, dan progres silabus tiap mapel & kelas. Ingatkan guru lewat WhatsApp.", go: () => nav.go("papanKelengkapan") },
      { ic: "file", w: "blue", t: "Silabus", d: "Daftar materi tiap mapel per semester, persetujuan, dan kemajuannya menurut jurnal.", go: () => nav.go("silabus") },
      { ic: "chart", w: "teal", t: "Rekap KBM & Jurnal", d: "Keterlaksanaan KBM, kehadiran santri di kelas, dan isi jurnal mengajar per guru & mapel.", go: () => nav.go("rekapMapel", { modul: "kurikulum" }) },
      { ic: "award", w: "gold", t: "Rekap Nilai", d: "Nilai projek, UTS, UAS, PAS, dan nilai akhir per mapel dan per kelas.", go: () => nav.go("rekapNilai") },
      { ic: "star", w: "emerald", t: "Ranking Prestasi", d: "Peringkat santri gabungan tahfidz, nilai mapel, mutaba'ah, dan kehadiran. Umum dan per kelas.", go: () => nav.go("rankingPrestasi") },
      { ic: "calendar", w: "orange", t: "Jadwal & Pengampu", d: "Jadwal mengajar tiap hari dan guru pengampu tiap mapel.", go: () => nav.go("gabung", { jenis: "jadwalPengampu" }) },
      { ic: "briefcase", w: "slate", t: "Izin Guru", d: "Guru yang izin tidak mengajar beserta alasannya.", n: izin, nl: "hari ini", tone: izin ? "gold" : "", go: () => nav.go("rekapIzinGuru") },
      { ic: "cal2", w: "pink", t: "Kalender", d: "Hari libur, jadwal khusus, dan tanggal semester.", go: () => nav.go("kalender") },
      bolehRapat() ? { ic: "clipboard", w: "indigo", t: "Rapat Evaluasi Bulanan", d: "Lembar rapat per pondok: angka utama tiap bidang, tindak lanjut beserta statusnya, dan keputusan rapat. Bisa diunduh PDF.", go: () => nav.go("rapatEvaluasi", { p: ((L.mudirPondok(me()) || []).length === 1) ? L.mudirPondok(me())[0] : undefined }) } : null]} />`
    : html`<${Card} title="Menu Kurikulum"><div class="tiles">
      ${!ro ? html`<${Tile} icon="clock" label="Jam Pelajaran" color="teal" onClick=${() => nav.go("jamPelajaran")} />` : null}
      <${Tile} icon="calendar" label="Jadwal Mengajar" color="orange" onClick=${() => nav.go("jadwal", { ro })} />
      <${Tile} icon="layers" label="Mapel & Pengampu" color="blue" onClick=${() => nav.go("pengampu")} />
      <${Tile} icon="checksq" label="Papan Kelengkapan" color="indigo" onClick=${() => nav.go("papanKelengkapan")} />
      <${Tile} icon="file" label="Silabus" color="blue" onClick=${() => nav.go("silabus")} />
      <${Tile} icon="chart" label="Rekap KBM" color="teal" onClick=${() => nav.go("rekapMapel", { modul: "kurikulum" })} />
      <${Tile} icon="award" label="Rekap Nilai" color="gold" onClick=${() => nav.go("rekapNilai")} />
      <${Tile} icon="star" label="Ranking Prestasi" color="emerald" onClick=${() => nav.go("rankingPrestasi")} />
      <${Tile} icon="briefcase" label="Izin Guru" color="slate" onClick=${() => nav.go("rekapIzinGuru")} />
      <${Tile} icon="cal2" label="Kalender" color="pink" onClick=${() => nav.go("kalender")} />
      ${bolehRapat() ? html`<${Tile} icon="clipboard" label="Rapat Evaluasi" color="indigo" onClick=${() => nav.go("rapatEvaluasi")} />` : null}
      ${!ro ? html`<${Tile} icon="clock" label="Koreksi Input Mapel" color="coral" onClick=${() => nav.go("riwayatModul", { modul: "mapel" })} />` : null}</div></${Card}>`}
    <${Card} title="Keterlaksanaan hari ini" right=${html`<small>${hari}</small>`}>${slots.length ? html`<div class="list">${slots.map(j => { const [t, tone] = slotStatus(j, tgl), g = L.staffById(j.guru);
      return html`<${Row} name=${`${g.pendek} · ${L.mapelById(j.mapel).nama}`} sub=${`Kelas ${j.kelas} · ${L.jamById(j.jam).nama}`} right=${html`<${Pill} t=${t} tone=${tone} />`} />`; })}</div>` : html`<${Empty} t="Hari ini tidak ada jadwal pelajaran." icon="calendar" />`}</${Card}></div>`;
}

export function JamPelajaran() {
  return html`<${SubHeader} title="Jam Pelajaran" sub="Diatur Wadir Kurikulum" /><div class="wrap">
    <${Card} title="Hari aktif"><div class="kv"><span>KBM mapel</span><b>Senin – Jumat</b></div><div class="kv"><span>Halaqah tahfidz</span><b>Senin – Sabtu</b></div><div class="kv"><span>Sabtu</span><b>Halaqah Shubuh saja</b></div><div class="kv"><span>Ahad</span><b>Libur</b></div>
      <div class="chips mt8">${DATA.hari.map(h => html`<${Pill} t=${h} />`)}</div></${Card}>
    <${Card} title="Jam pelajaran"><div class="list">${DATA.jam.map(j => html`<${Row} name=${j.nama} sub=${`${j.mulai} – ${j.selesai}`} icon=${html`<${Icon} n="clock" s=${18} />`} />`)}</div></${Card}>
    <p class="fab-note">Hari libur dan semester diatur di menu Kalender.</p></div>`;
}

export function Jadwal({ ro, gabung: g }) {
  useApp();
  const [hari, setHari] = useState(DATA.hari.includes(L.hariIni()) ? L.hariIni() : "Senin");
  const [edit, setEdit] = useState(null);
  const js = L.jadwalAll().filter(j => j.hari === hari);
  const cell = (jam, k) => js.find(j => j.jam === jam && j.kelas === k);
  const kelas = ["7", "8", "9A", "9B"];
  const nB = (() => { const all2 = L.jadwalAll(); return all2.filter(j => L.bentrok(j, j.id).length).length; })();
  return html`<${SubHeader} title=${g ? g.t : "Jadwal Mengajar"} sub=${"Semester " + L.labelSemester()}>${g ? g.seg : null}<${Seg} small items=${DATA.hari.map(h => [h, h.slice(0, 3)])} value=${hari} onChange=${setHari} /></${SubHeader}>
    <div class="wrap">${!ro ? html`<button class="up-cta" onClick=${() => nav.go("imporJadwal")}><span class="up-ic"><${Icon} n="upload" s=${22} /></span><span><b>Impor jadwal dari dokumen</b><small>Excel, Word, PDF, atau foto · dibaca AI</small></span><${Icon} n="chev" s=${18} /></button>` : null}${nB ? html`<div class="note red"><${Icon} n="alert" s=${18} />Ada ${nB} jadwal bentrok. Periksa sel bergaris merah.</div>` : null}
    <${Card} title=${hari} right=${!ro ? html`<small>Ketuk sel untuk ubah</small>` : null}><div class="grid-j"><span class="hd">Jam</span>${kelas.map(k => html`<span class="hd">${k}</span>`)}
      ${DATA.jam.map(jm => html`<span class="hd" style="text-align:left;font-size:10.5px">${jm.nama}<br /><small>${jm.mulai}</small></span>${kelas.map(k => { const c = cell(jm.id, k), b = c && L.bentrok(c, c.id).length;
        return html`<button class=${"cell " + (c ? "c-" + c.mapel : "empty")} style=${b ? "outline:2px solid #D9432F" : ""} disabled=${ro} onClick=${() => setEdit({ hari, jam: jm.id, kelas: k, cur: c })}>
          ${c ? html`${L.mapelById(c.mapel).nama.replace("Pendidikan ", "")}<small>${L.staffAman(c.guru).pendek.replace(/^Ust(dzh)?\.\s*/, "")}</small>` : "+"}</button>`; })}`)}</div></${Card}>
    ${edit ? html`<${EditSlot} e=${edit} onClose=${() => setEdit(null)} />` : null}</div>`;
}
function EditSlot({ e, onClose }) {
  const [mapel, setMapel] = useState(e.cur ? e.cur.mapel : "");
  const guru0 = e.cur ? e.cur.guru : "";
  const [guru, setGuru] = useState(guru0);
  const guruOpts = L.STAFF.filter(s => s.roles.includes("guru_mapel"));
  const g = guru || (mapel ? (L.pengampu(mapel, e.kelas) || {}).id : "");
  const slot = { hari: e.hari, jam: e.jam, kelas: e.kelas, mapel, guru: g };
  const id = e.cur ? e.cur.id : `${e.hari.slice(0, 3).toLowerCase()}-${e.jam}-${e.kelas}`;
  const bt = mapel && g ? L.bentrok(slot, id) : [];
  const save = async () => { if (await put("jadwal", id, slot)) { toast("Jadwal diperbarui"); onClose(); } };
  const hapus = async () => { if (await put("jadwal", id, { ...slot, hapus: true })) { toast("Jadwal dikosongkan"); onClose(); } };
  return html`<${Sheet} open=${true} title=${`${e.hari} · ${L.jamById(e.jam).nama} · Kelas ${e.kelas}`} onClose=${onClose}>
    <${Field} label="Mata pelajaran"><select class="in" value=${mapel} onChange=${x => { setMapel(x.target.value); setGuru(""); }}><option value="">Pilih mapel</option>${DATA.mapel.map(m => html`<option value=${m.id}>${m.nama}</option>`)}</select></${Field}>
    <${Field} label="Guru" hint="Otomatis pengampu kelas ini, bisa diganti"><select class="in" value=${g} onChange=${x => setGuru(x.target.value)}><option value="">Pilih guru</option>${guruOpts.map(s => html`<option value=${s.id}>${s.nama}</option>`)}</select></${Field}>
    ${bt.length ? html`<div class="note red"><${Icon} n="alert" s=${18} /><span>Bentrok: ${bt.map(b => `${L.staffAman(b.guru).pendek} mengajar ${L.mapelById(b.mapel).nama} di kelas ${b.kelas}`).join("; ")} pada jam yang sama.</span></div>` : null}
    <div class="btn-row">${e.cur ? html`<${Btn} kind="ghost" onClick=${hapus}>Kosongkan</${Btn}>` : null}<${Btn} disabled=${!mapel || !g || bt.length} onClick=${save}>Simpan</${Btn}></div></${Sheet}>`;
}

export function Pengampu({ gabung: g }) {
  return html`<${SubHeader} title=${g ? g.t : "Mapel & Pengampu"} sub=${"Semester " + L.labelSemester()}>${g ? g.seg : null}</${SubHeader}><div class="wrap">${DATA.mapel.map(m => html`<${Card} title=${m.nama}><div class="list">
    ${["7", "8", "9A", "9B"].map(k => { const g = L.pengampu(m.id, k); return html`<${Row} name=${"Kelas " + k} sub=${g ? g.nama : "Belum ada pengampu"} icon=${html`<${Icon} n="users" s=${18} />`} />`; })}</div>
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
