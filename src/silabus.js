// Tahap 5: Silabus per mapel × kelas × semester, progres silabus dari jurnal, dan Papan Kelengkapan (Wadir Kurikulum / Mudir / Admin).
// Data: mk_silabus/<tp>_<smt>_<mapel>_<kelas> = { mapel, kelas, tp, smt, butir: [{id, bab, materi, tujuan, jp, pekan}], status: "draf"|"disetujui", oleh, ts, setuju?: {oleh, ts} }
// Jurnal (absenKelas) menyimpan butir yang diajarkan: silabus: [butirId], capai: "tuntas"|"sebagian"|"ulang", metode, catatanKelas, materiLain.
import { useState, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Field, Seg, Sheet, Bar } from "./ui.js";
import { S, all, get, put, toast, uid } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { bukaWaWali } from "./s_wa.js";

// ---------- kunci & hak ----------
export const tpKode = () => String(L.setelan().tp || "").replace("/", "-");
export const smtKode = tgl => L.semesterKini(tgl || L.today()).nama.toLowerCase();
export const silabusId = (mapel, kelas, tgl) => `${tpKode()}_${smtKode(tgl)}_${mapel}_${kelas}`;
export const silabusDari = (mapel, kelas, tgl) => get("silabus", silabusId(mapel, kelas, tgl));
export const CAPAI = [["tuntas", "Tuntas"], ["sebagian", "Sebagian"], ["ulang", "Diulang"]];
export const labelCapai = c => (CAPAI.find(x => x[0] === c) || [, ""])[1];
// pondok yang boleh dipantau/disetujui: Wadir Kurikulum & Admin semua pondok; Mudir menurut pondoknya (Mudir Pondok 21 → 9A, 9B)
export const lingkupPondok = st => { const r = (st && st.roles) || []; if (r.includes("wadir_kurikulum") || r.includes("admin")) return ["29", "21"]; return L.mudirPondok(st) || []; };
export const bolehSetujui = (st, kelas) => lingkupPondok(st).includes(L.pondokKelas(kelas));
export const mengampu = (st, mapel, kelas) => !!st && (st.ajar || []).some(([m, k]) => m === mapel && k === kelas);
export const bolehUbahSilabus = (st, mapel, kelas) => mengampu(st, mapel, kelas) || bolehSetujui(st, kelas);

// pasangan mapel × kelas yang berjalan (jadwal + pengampu), urut kelas lalu mapel
export function pasangan() {
  const m = new Map(), tambah = (mapel, kelas, guru) => { const k = mapel + "|" + kelas; if (!m.has(k) && L.mapelById(mapel)) m.set(k, { mapel, kelas, guru }); };
  L.jadwalAll().forEach(j => tambah(j.mapel, j.kelas, j.guru)); L.STAFF.forEach(s => (s.ajar || []).forEach(([mp, k]) => tambah(mp, k, s.id)));
  const ik = k => { const i = DATA.kelas.findIndex(x => x.id === k); return i < 0 ? 99 : i; }, im = x => L.MAPEL.findIndex(y => y.id === x);
  return [...m.values()].sort((a, b) => ik(a.kelas) - ik(b.kelas) || String(a.kelas).localeCompare(b.kelas) || im(a.mapel) - im(b.mapel));
}
export const guruPasangan = p => L.pengampu(p.mapel, p.kelas) || (p.guru && L.staffById(p.guru)) || null;

// ---------- pekan semester & progres ----------
const hariAntara = (a, b) => Math.round((L.parseYmd(b) - L.parseYmd(a)) / 864e5);
export function pekanSemester(tgl = L.today()) {
  const sm = L.semesterKini(tgl); if (!sm.mulai || !sm.selesai) return { kini: 0, total: 1, sm };
  const total = Math.max(1, Math.floor(hariAntara(sm.mulai, sm.selesai) / 7) + 1), kini = tgl < sm.mulai ? 0 : Math.min(total, Math.floor(hariAntara(sm.mulai, tgl) / 7) + 1);
  return { kini, total, sm };
}
// rencana pekan butir: diisi guru, atau dibagi rata menurut urutan bila kosong
export const rencanaPekan = (b, i, n, total) => Number(b.pekan) || Math.max(1, Math.ceil(((i + 1) * total) / Math.max(1, n)));
let _pg = { a: null, s: null, t: "", m: new Map() };
export function progresSilabus(mapel, kelas, rg) {
  const a = S.data.absenKelas, s = S.data.silabus, t = L.today(), k = `${mapel}|${kelas}|${rg ? rg.dari + rg.sampai : ""}`;
  if (_pg.a !== a || _pg.s !== s || _pg.t !== t) _pg = { a, s, t, m: new Map() };
  let r = _pg.m.get(k); if (!r) { r = hitungProgres(mapel, kelas, rg); _pg.m.set(k, r); } return r;
}
function hitungProgres(mapel, kelas, rg) {
  const sil = silabusDari(mapel, kelas), butir = (sil && sil.butir) || [], pk = pekanSemester(), n = butir.length;
  const dasar = { ada: !!sil, status: sil ? sil.status || "draf" : "", total: n, selesai: 0, sebagian: 0, pct: null, rencana: 0, rencanaPct: null, tertinggal: 0, pekan: pk.kini, totalPekan: pk.total, tuntas: new Set(), pernah: new Set(), sil };
  if (!n) return dasar;
  const r = rg || { dari: pk.sm.mulai || "", sampai: pk.sm.selesai || "9999" }, ids = new Set(butir.map(b => b.id)), tuntas = new Set(), pernah = new Set();
  all("absenKelas").forEach(d => { if (d.mapel !== mapel || d.kelas !== kelas || !Array.isArray(d.silabus) || !d.silabus.length || d.tanggal < r.dari || d.tanggal > r.sampai) return;
    d.silabus.forEach(id => { if (!ids.has(id)) return; pernah.add(id); if (!d.capai || d.capai === "tuntas") tuntas.add(id); }); });
  const jadwal = butir.map((b, i) => rencanaPekan(b, i, n, pk.total)), rencana = jadwal.filter(p => p <= pk.kini).length;
  const tertinggal = butir.filter((b, i) => jadwal[i] <= pk.kini && !tuntas.has(b.id)).length;
  return { ...dasar, selesai: tuntas.size, sebagian: [...pernah].filter(id => !tuntas.has(id)).length, pct: Math.round((tuntas.size / n) * 100), rencana, rencanaPct: Math.round((rencana / n) * 100), tertinggal, tuntas, pernah };
}
// ringkasan kata untuk satu kelas
export function nadaProgres(p) {
  if (!p.ada) return ["Belum ada silabus", "muted"];
  if (!p.total) return ["Silabus kosong", "muted"];
  if (p.tertinggal >= 2 && p.pct < p.rencanaPct - 10) return [`Tertinggal ${p.tertinggal} materi`, "red"];
  if (p.status !== "disetujui") return ["Menunggu persetujuan", "gold"];
  return [p.pct >= 100 ? "Selesai" : "Sesuai rencana", "green"];
}
export function ProgresMini({ mapel, kelas, judul, onClick }) {
  const p = progresSilabus(mapel, kelas), [t, tone] = nadaProgres(p);
  const isi = html`<span class="sil-pm-t"><b>${judul || "Kelas " + kelas}</b><${Pill} t=${t} tone=${tone} /></span>
    ${p.total ? html`<span class="sil-pm-bar"><${Bar} v=${p.pct} tone=${tone === "red" ? "red" : tone === "gold" ? "gold" : "green"} />${p.rencanaPct != null ? html`<i class="sil-pm-target" style=${`left:${Math.min(100, p.rencanaPct)}%`} title="Rencana sampai pekan ini"></i>` : null}</span>
      <small>${p.selesai}/${p.total} materi tuntas${p.sebagian ? ` · ${p.sebagian} sebagian` : ""} · rencana ${p.rencana} (pekan ${p.pekan}/${p.totalPekan})</small>`
    : html`<small>${p.ada ? "Belum ada materi di silabus." : "Silabus semester ini belum dibuat."}</small>`}`;
  return onClick ? html`<button type="button" class="sil-pm" onClick=${onClick}>${isi}</button>` : html`<div class="sil-pm">${isi}</div>`;
}

// ---------- tempel daftar materi ----------
// satu baris = satu materi; boleh "Bab | Materi | Tujuan | JP | Pekan" (pemisah | atau Tab dari Excel)
export function uraiTempel(teks) {
  const out = [];
  String(teks || "").split(/\r?\n/).forEach(baris => {
    const b = baris.trim().replace(/^(\d{1,3}[.)]\s+|[-•*]\s+)/, ""); if (!b) return;
    const p = (b.includes("|") ? b.split("|") : b.split("\t")).map(x => x.trim());
    if (/^bab$/i.test(p[0]) && /^materi/i.test(p[1] || "")) return; // baris judul tabel
    const [bab, materi, tujuan, jp, pekan] = p.length === 1 ? ["", p[0]] : p;
    if (!materi) return;
    out.push({ id: uid("b"), bab: bab || "", materi, tujuan: tujuan || "", jp: Math.max(1, Math.min(20, parseInt(jp, 10) || 1)), pekan: parseInt(pekan, 10) || "" });
  });
  return out;
}
const namaButir = b => (b.bab ? b.bab + " · " : "") + b.materi;
export const susunMateri = (butir, pilih, lain) => [...butir.filter(b => pilih.includes(b.id)).map(b => b.materi), ...(lain && lain.trim() ? [lain.trim()] : [])].join("; ");

// ---------- Daftar silabus ----------
export function SilabusDaftar({ mapel }) {
  useApp();
  const st = me(), lp = lingkupPondok(st), [saring, setSaring] = useState("semua");
  const daftar = pasangan().filter(p => (!mapel || p.mapel === mapel) && (mengampu(st, p.mapel, p.kelas) || lp.includes(L.pondokKelas(p.kelas))));
  const info = daftar.map(p => ({ ...p, pg: progresSilabus(p.mapel, p.kelas) }));
  const tunggu = info.filter(x => x.pg.ada && x.pg.total && x.pg.status !== "disetujui"), belum = info.filter(x => !x.pg.ada || !x.pg.total);
  const tampil = saring === "tunggu" ? tunggu : saring === "belum" ? belum : info;
  return html`<${SubHeader} title="Silabus" sub=${`${mapel ? L.mapelById(mapel).nama + " · " : ""}Semester ${L.labelSemester(L.today())}`}>${lp.length ? html`<${Seg} small items=${[["semua", "Semua"], ["tunggu", `Perlu disetujui${tunggu.length ? " (" + tunggu.length + ")" : ""}`], ["belum", `Belum dibuat${belum.length ? " (" + belum.length + ")" : ""}`]]} value=${saring} onChange=${setSaring} />` : null}</${SubHeader}>
    <div class="wrap"><p class="sil-ket">Silabus = daftar materi satu semester. Jurnal mengajar memilih materi dari sini, sehingga kemajuan tiap kelas terlihat otomatis.</p>
    ${tampil.length ? html`<${Card}><div class="sil-daftar">${tampil.map(x => { const g = guruPasangan(x);
      return html`<${ProgresMini} mapel=${x.mapel} kelas=${x.kelas} judul=${`${L.mapelById(x.mapel).nama} · Kelas ${x.kelas}${g && !mengampu(st, x.mapel, x.kelas) ? " — " + g.pendek : ""}`} onClick=${() => nav.go("silabusEdit", { mapel: x.mapel, kelas: x.kelas })} />`; })}</div></${Card}>`
    : html`<${Card}><${Empty} t=${saring === "semua" ? "Belum ada mapel yang Anda ampu atau pantau." : saring === "tunggu" ? "Tidak ada silabus yang menunggu persetujuan." : "Semua kelas sudah punya silabus."} icon="file" /></${Card}>`}</div>`;
}

// ---------- Ubah / lihat silabus satu mapel × kelas ----------
export function SilabusEdit({ mapel, kelas }) {
  useApp();
  const st = me(), m = L.mapelById(mapel) || { nama: mapel }, id = silabusId(mapel, kelas), ex = get("silabus", id);
  const boleh = bolehUbahSilabus(st, mapel, kelas), setuju = bolehSetujui(st, kelas), pk = pekanSemester(), p = progresSilabus(mapel, kelas);
  // lokal = salinan yang sedang diubah (null = mengikuti data server, ikut menyegar bila diubah orang lain)
  const [lokal, setBt] = useState(null), bt = lokal || (ex && ex.butir) || [];
  const [ed, setEd] = useState(null), [tempel, setTempel] = useState(null), [sibuk, setSibuk] = useState(false);
  const ubah = !!lokal && JSON.stringify(lokal) !== JSON.stringify((ex && ex.butir) || []);
  const perPekan = Math.max(1, L.jadwalAll().filter(j => j.mapel === mapel && j.kelas === kelas).length);
  const simpan = async (statusBaru) => {
    if (!bt.length) { toast("Tambahkan minimal satu materi", "err"); return false; }
    setSibuk(true);
    const cur = get("silabus", id), sm = smtKode(), beda = JSON.stringify(bt) !== JSON.stringify((cur && cur.butir) || []);
    let status = statusBaru || (cur && cur.status) || "draf", acc = cur && cur.setuju;
    if (!statusBaru && status === "disetujui" && beda && !setuju) { status = "draf"; acc = null; } // diubah guru setelah disetujui → perlu disetujui lagi
    if (statusBaru === "disetujui") acc = { oleh: st.id, ts: Date.now() }; if (statusBaru === "draf") acc = null;
    const doc = { mapel, kelas, tp: tpKode(), smt: sm, butir: bt, status, oleh: st.id, ts: Date.now(), dibuat: (cur && (cur.dibuat || cur.oleh)) || st.id, ...(acc ? { setuju: acc } : {}) };
    const ok = await put("silabus", id, doc); setSibuk(false); if (ok) setBt(null);
    if (ok) toast(statusBaru === "disetujui" ? "Silabus disetujui" : statusBaru === "draf" ? "Persetujuan dibatalkan. Silabus kembali menjadi draf." : cur && cur.status === "disetujui" && status === "draf" ? "Silabus tersimpan. Perlu disetujui lagi oleh Wadir Kurikulum." : "Silabus tersimpan");
    return ok;
  };
  const simpanButir = () => { const x = { ...ed, materi: ed.materi.trim(), bab: (ed.bab || "").trim(), tujuan: (ed.tujuan || "").trim(), jp: Math.max(1, Math.min(20, parseInt(ed.jp, 10) || 1)), pekan: parseInt(ed.pekan, 10) || "" }; delete x.baru; delete x.i;
    if (!x.materi) return; setBt(ed.baru ? [...bt, x] : bt.map(b => (b.id === x.id ? x : b))); setEd(null); };
  const geser = (i, d) => { const j = i + d; if (j < 0 || j >= bt.length) return; const n = [...bt]; [n[i], n[j]] = [n[j], n[i]]; setBt(n); setEd(null); };
  const hapus = () => { setBt(bt.filter(b => b.id !== ed.id)); setEd(null); };
  const aturPekan = () => { let jp = 0; setBt(bt.map(b => { const pk2 = Math.min(pk.total, Math.floor(jp / perPekan) + 1); jp += Number(b.jp) || 1; return { ...b, pekan: pk2 }; })); toast(`Pekan diatur dari jumlah pertemuan (${perPekan}× sepekan). Periksa lalu Simpan.`); };
  const hasilTempel = tempel ? uraiTempel(tempel.teks) : [];
  const pakaiTempel = () => { if (!hasilTempel.length) return; setBt(tempel.mode === "ganti" ? hasilTempel : [...bt, ...hasilTempel]); setTempel(null); toast(`${hasilTempel.length} materi dimasukkan. Periksa lalu Simpan silabus.`); };
  const g = guruPasangan({ mapel, kelas }), oleh = ex && L.staffById(ex.oleh), acc = ex && ex.setuju && L.staffById(ex.setuju.oleh);
  const [nadaT, nada] = nadaProgres(p), totJp = bt.reduce((a, b) => a + (Number(b.jp) || 1), 0);
  return html`<${SubHeader} title=${`Silabus ${m.nama} · ${kelas}`} sub=${`Semester ${L.labelSemester(L.today())}${g ? " · " + g.pendek : ""}`} />
    <div class="wrap sil">
      <${Card} cls="sil-status"><div class="sil-st-h">${ex ? html`<${Pill} t=${ex.status === "disetujui" ? "Disetujui" : "Draf"} tone=${ex.status === "disetujui" ? "green" : "gold"} />` : html`<${Pill} t="Belum dibuat" tone="muted" />`}
          ${ex && p.total ? html`<${Pill} t=${nadaT} tone=${nada} />` : null}</div>
        ${ex ? html`<p class="small">Terakhir diubah ${oleh ? oleh.pendek : "—"} · ${L.fmtTgl(L.ymd(new Date(ex.ts)), false)}${acc ? html`<br />Disetujui ${acc.pendek} · ${L.fmtTgl(L.ymd(new Date(ex.setuju.ts)), false)}` : ""}</p>` : html`<p class="small">${boleh ? "Isi daftar materi semester ini: ketuk + Materi atau tempel dari dokumen." : "Guru pengampu belum membuat silabus semester ini."}</p>`}
        ${p.total ? html`<div class="stats sil-stats"><${Stat} label="Tuntas" value=${`${p.selesai}/${p.total}`} sub=${p.pct + "%"} /><${Stat} label="Rencana s.d. pekan ini" value=${p.rencana} sub=${`pekan ${p.pekan}/${p.totalPekan}`} /><${Stat} label="Tertinggal" value=${p.tertinggal} tone=${p.tertinggal ? "red" : ""} /></div>` : null}
        ${setuju && ex && !ubah ? html`<div class="mt8">${ex.status === "disetujui" ? html`<${Btn} kind="ghost" icon="left" disabled=${sibuk} onClick=${() => simpan("draf")}>Batalkan persetujuan</${Btn}>` : html`<${Btn} icon="check" disabled=${sibuk || !bt.length} onClick=${() => simpan("disetujui")}>Setujui silabus</${Btn}>`}</div>` : null}
      </${Card}>
      ${boleh ? html`<div class="sil-alat"><button type="button" onClick=${() => setEd({ id: uid("b"), bab: bt.length ? bt[bt.length - 1].bab || "" : "", materi: "", tujuan: "", jp: 1, pekan: "", baru: true })}><${Icon} n="plus" s=${17} /> Materi</button>
        <button type="button" onClick=${() => setTempel({ teks: "", mode: bt.length ? "tambah" : "ganti" })}><${Icon} n="upload" s=${17} /> Tempel daftar</button>
        ${bt.length ? html`<button type="button" onClick=${aturPekan}><${Icon} n="calendar" s=${17} /> Atur pekan</button>` : null}</div>` : null}
      ${bt.length ? html`<${Card} title=${`${bt.length} materi · ${totJp} pertemuan`} right=${html`<small>${perPekan}× sepekan</small>`}><ol class="sil-list">${bt.map((b, i) => { const sdh = p.tuntas.has(b.id), skt = !sdh && p.pernah.has(b.id), rp = rencanaPekan(b, i, bt.length, pk.total);
        return html`<li class=${(sdh ? "ok " : skt ? "sebagian " : rp <= pk.kini ? "telat " : "")}><button type="button" disabled=${!boleh} onClick=${() => setEd({ ...b, i })}>
          <span class="sil-no">${sdh ? html`<${Icon} n="check" s=${15} />` : i + 1}</span>
          <span class="sil-t">${b.bab ? html`<small>${b.bab}</small>` : null}<b>${b.materi}</b>${b.tujuan ? html`<em>${b.tujuan}</em>` : null}</span>
          <span class="sil-m"><small>${b.jp || 1} JP</small><small>${b.pekan ? "Pekan " + b.pekan : "± pekan " + rp}</small></span></button></li>`; })}</ol></${Card}>`
      : html`<${Card}><${Empty} t=${boleh ? "Belum ada materi. Ketuk + Materi atau Tempel daftar." : "Belum ada materi."} icon="file" /></${Card}>`}
      ${boleh ? html`<p class="fab-note">Ceklis hijau = sudah tuntas menurut jurnal. Kuning = baru sebagian. Merah = sudah lewat rencana pekannya tetapi belum tuntas.</p>
        <div class="sticky-act"><${Btn} icon="check" disabled=${sibuk || !ubah} onClick=${() => simpan()}>${ubah || !ex ? "Simpan silabus" : "Tersimpan"}</${Btn}></div>` : null}
    </div>
    <${Sheet} open=${!!ed} title=${ed && ed.baru ? "Tambah materi" : "Ubah materi"} onClose=${() => setEd(null)}>${ed ? html`
      <${Field} label="Bab / tema" hint="Boleh kosong"><input class="in" value=${ed.bab} placeholder="Misal: Bab 2 Thaharah" onInput=${e => setEd({ ...ed, bab: e.target.value })} /></${Field}>
      <${Field} label="Materi"><input class="in" value=${ed.materi} placeholder="Misal: Tata cara wudhu" onInput=${e => setEd({ ...ed, materi: e.target.value })} /></${Field}>
      <${Field} label="Tujuan pembelajaran" hint="Boleh kosong"><textarea class="in" rows="2" value=${ed.tujuan} placeholder="Misal: santri mampu mempraktikkan wudhu dengan benar" onInput=${e => setEd({ ...ed, tujuan: e.target.value })}></textarea></${Field}>
      <div class="sil-dua"><${Field} label="Jumlah pertemuan (JP)"><input class="in" type="number" min="1" max="20" inputmode="numeric" value=${ed.jp} onInput=${e => setEd({ ...ed, jp: e.target.value })} /></${Field}>
        <${Field} label="Rencana pekan ke-" hint=${`1–${pk.total} · sekarang ${pk.kini}`}><input class="in" type="number" min="1" max=${pk.total} inputmode="numeric" value=${ed.pekan} placeholder="otomatis" onInput=${e => setEd({ ...ed, pekan: e.target.value })} /></${Field}></div>
      ${!ed.baru ? html`<div class="sil-geser"><button type="button" disabled=${!ed.i} onClick=${() => geser(ed.i, -1)}><${Icon} n="up" s=${16} /> Naik</button><button type="button" disabled=${ed.i >= bt.length - 1} onClick=${() => geser(ed.i, 1)}><${Icon} n="down" s=${16} /> Turun</button></div>` : null}
      <div class="btn-row">${!ed.baru ? html`<${Btn} kind="outline" icon="trash" onClick=${hapus}>Hapus</${Btn}>` : null}<${Btn} disabled=${!(ed.materi || "").trim()} onClick=${simpanButir}>${ed.baru ? "Tambah" : "Simpan"}</${Btn}></div>
      <p class="small mt8">Perubahan tersimpan setelah menekan Simpan silabus.</p>` : null}</${Sheet}>
    <${Sheet} open=${!!tempel} title="Tempel daftar materi" onClose=${() => setTempel(null)}>${tempel ? html`
      <p class="small" style="margin:0 0 8px">Satu baris = satu materi. Bisa juga <b>Bab | Materi | Tujuan | JP | Pekan</b>, atau salin langsung kolom dari Excel.</p>
      <textarea class="in sil-tempel" rows="8" value=${tempel.teks} placeholder=${"Bab 1 Thaharah | Macam-macam air | Santri mengenal air suci menyucikan | 1\nBab 1 Thaharah | Tata cara wudhu | | 2\nTayammum"} onInput=${e => setTempel({ ...tempel, teks: e.target.value })}></textarea>
      ${bt.length ? html`<div class="mt8"><${Seg} small items=${[["tambah", "Tambahkan di bawah"], ["ganti", "Ganti semua"]]} value=${tempel.mode} onChange=${v => setTempel({ ...tempel, mode: v })} /></div>` : null}
      ${hasilTempel.length ? html`<ul class="sil-pratinjau">${hasilTempel.slice(0, 5).map(b => html`<li><b>${b.materi}</b>${b.bab ? html`<small>${b.bab}</small>` : null}<small>${b.jp} JP${b.pekan ? " · pekan " + b.pekan : ""}</small></li>`)}${hasilTempel.length > 5 ? html`<li><small>… dan ${hasilTempel.length - 5} materi lagi</small></li>` : null}</ul>` : null}
      <div class="mt8"><${Btn} icon="check" disabled=${!hasilTempel.length} onClick=${pakaiTempel}>${hasilTempel.length ? `Masukkan ${hasilTempel.length} materi` : "Masukkan"}</${Btn}></div>` : null}</${Sheet}>`;
}

// ---------- Pilih materi di Jurnal ----------
// pilih: [butirId]; capai: tuntas/sebagian/ulang. Dipakai JurnalKelas (s_mapel.js).
export function PilihButir({ sil, mapel, kelas, pilih, onPilih }) {
  const p = progresSilabus(mapel, kelas), [semua, setSemua] = useState(false), butir = sil.butir || [];
  const sdh = butir.filter(b => p.tuntas.has(b.id) && !pilih.includes(b.id)), tampil = semua ? butir : butir.filter(b => !sdh.includes(b));
  const tog = id => onPilih(pilih.includes(id) ? pilih.filter(x => x !== id) : [...pilih, id]);
  return html`<div class="sil-pilih">${tampil.map(b => { const on = pilih.includes(b.id), t = p.tuntas.has(b.id), s = !t && p.pernah.has(b.id);
      return html`<button type="button" class=${"sil-pb" + (on ? " on" : "") + (t ? " tuntas" : "")} aria-pressed=${on} onClick=${() => tog(b.id)}>
        <span class="sil-cek">${on ? html`<${Icon} n="check" s=${15} />` : null}</span><span class="sil-t">${b.bab ? html`<small>${b.bab}</small>` : null}<b>${b.materi}</b></span>
        ${t ? html`<small class="sil-lbl ok">sudah tuntas</small>` : s ? html`<small class="sil-lbl">sebagian</small>` : null}</button>`; })}
    ${sdh.length ? html`<button type="button" class="link sil-lagi" onClick=${() => setSemua(!semua)}>${semua ? "Sembunyikan materi yang sudah tuntas" : `Tampilkan materi yang sudah tuntas (${sdh.length})`}</button>` : null}</div>`;
}

// ---------- Papan Kelengkapan (Wadir Kurikulum, Mudir, Admin) ----------
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const adaN = v => v !== "" && v != null;
// komponen nilai yang sudah waktunya diisi: UTS mulai sepekan sebelum mid; projek, UAS & aspek mulai 3 pekan sebelum akhir semester
function nilaiWajib(t = L.today()) { const sm = L.semesterKini(t), w = []; if (sm.mid && t >= L.addDays(sm.mid, -7)) w.push("uts"); if (sm.selesai && t >= L.addDays(sm.selesai, -21)) w.push("pj", "uas", "aspek"); return w; }
export const KOMP_NILAI = [["pj", "Projek"], ["uts", "UTS"], ["uas", "UAS"], ["aspek", "Aspek rapor"]];
let _pp = { k: "", v: null };
export function hitungPapan(pairs, rg) {
  const kunci = [S.ver, rg.dari, rg.sampai, pairs.length].join("|"); if (_pp.k === kunci) return _pp.v;
  const o = new Map(pairs.map(p => [p.mapel + "|" + p.kelas, { ...p, sesi: 0, absen: 0, jurnal: 0, kosongJ: [], kosongA: [] }])), r = L.rentangHitung(rg);
  if (!r.kosong) L.hariAktifDalam(rg, "kbm").forEach(t => L.jadwalHari(t).forEach(j => { const x = o.get(j.mapel + "|" + j.kelas); if (!x) return; x.sesi++;
    const d = get("absenKelas", L.absenKelasKey(j.id, t)); if (!d) x.kosongA.push(t); else { x.absen++; if (d.materi) x.jurnal++; else x.kosongJ.push({ t, jid: j.id }); } }));
  const wajib = nilaiWajib(), v = [...o.values()].map(x => {
    const ss = L.santriKelas(x.kelas), n = {}; KOMP_NILAI.forEach(([k]) => (n[k] = 0));
    ss.forEach(s => { const y = L.nilaiMentah(s.id, x.mapel); if (!y) return; if (adaN(y.pj)) n.pj++; if (adaN(y.pts)) n.uts++; if (adaN(y.uas)) n.uas++; if (y.m.aspek.length && y.m.aspek.every((_, i) => adaN(y.asp[i]))) n.aspek++; });
    const nw = wajib.length && ss.length ? Math.round(wajib.reduce((a, k) => a + n[k], 0) / (wajib.length * ss.length) * 100) : null;
    const pg = progresSilabus(x.mapel, x.kelas), g = guruPasangan(x);
    const masalah = [];
    if (x.sesi && x.absen < x.sesi) masalah.push(`Absen kelas: ${x.sesi - x.absen} pertemuan belum diisi`);
    if (x.absen > x.jurnal) masalah.push(`Jurnal mengajar: ${x.absen - x.jurnal} pertemuan belum diisi`);
    wajib.forEach(k => { const kurang = ss.length - n[k]; if (kurang > 0) masalah.push(`Nilai ${KOMP_NILAI.find(z => z[0] === k)[1]}: ${kurang} santri belum dinilai`); });
    if (!pg.ada || !pg.total) masalah.push("Silabus semester ini belum dibuat"); else if (pg.status !== "disetujui") masalah.push("Silabus belum disetujui"); else if (pg.tertinggal >= 2 && pg.pct < pg.rencanaPct - 10) masalah.push(`Silabus: tertinggal ${pg.tertinggal} materi dari rencana`);
    return { ...x, g, ss: ss.length, n, wajib, pA: pct(x.absen, x.sesi), pJ: pct(x.jurnal, x.absen), pN: nw, pg, masalah };
  });
  _pp = { k: kunci, v }; return v;
}
const tonePct = v => (v == null ? "" : v >= 90 ? "ok" : v >= 70 ? "sedang" : "kurang");
const Angka4 = ({ x }) => html`<div class="pk-ang">
  <span class=${tonePct(x.pA)}><small>Absen</small><b>${x.pA == null ? "–" : x.pA + "%"}</b></span>
  <span class=${tonePct(x.pJ)}><small>Jurnal</small><b>${x.pJ == null ? "–" : x.pJ + "%"}</b></span>
  <span class=${tonePct(x.pN)}><small>Nilai</small><b>${x.pN == null ? "–" : x.pN + "%"}</b></span>
  <span class=${!x.pg.total ? "kurang" : tonePct(x.pg.rencanaPct ? Math.round((x.pg.pct / x.pg.rencanaPct) * 100) : 100)}><small>Silabus</small><b>${x.pg.total ? x.pg.pct + "%" : "–"}</b></span></div>`;
export function teksIngatkan(x) {
  const g = x.g, m = L.mapelById(x.mapel).nama, saya = me();
  return `Assalamu'alaikum warahmatullahi wabarakatuh, ${g ? g.pendek : "Ustadz"}.\n${saya ? `Saya ${saya.pendek}. ` : ""}Afwan, kami ingin mengingatkan kelengkapan *${m} Kelas ${x.kelas}* di aplikasi MuawanahQu:\n\n${x.masalah.map(t => "• " + t).join("\n")}\n\nMohon dilengkapi bila ada waktu luang. Semoga Allah memudahkan.\nJazakallahu khairan.\nWassalamu'alaikum warahmatullahi wabarakatuh.`;
}
export const bisaIngatkan = x => !!(x.g && L.waNomor(x.g.hp) && x.masalah.length && x.g.id !== (me() || {}).id);

export function PapanKelengkapan() {
  useApp();
  const st = me(), lp = lingkupPondok(st), [jenis, setJenis] = useState("semester"), [saring, setSaring] = useState("semua");
  const rg = L.periodeRange(jenis, L.today()), pairs = pasangan().filter(p => lp.includes(L.pondokKelas(p.kelas)));
  const rows = hitungPapan(pairs, rg), perlu = rows.filter(x => x.masalah.length), tampil = saring === "perlu" ? perlu : rows;
  const rata = k => { const xs = rows.map(x => x[k]).filter(v => v != null); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
  const kel = L.kelompokPondok(tampil, x => L.pondokKelas(x.kelas)).filter(g => g.isi.length);
  if (!lp.length) return html`<${SubHeader} title="Papan Kelengkapan" /><div class="wrap"><${Card}><${Empty} t="Papan ini untuk Wadir Kurikulum, Mudir, dan Admin." icon="lock" /></${Card}></div>`;
  return html`<${SubHeader} title="Papan Kelengkapan" sub=${`${rg.label}${lp.length === 1 ? " · Pondok " + lp[0] : ""}`}><${Seg} small items=${[["bulanan", "Bulan ini"], ["mid", "Tengah smt"], ["semester", "Semester"]]} value=${jenis} onChange=${setJenis} /></${SubHeader}>
    <div class="wrap pk">
      <${Card}><div class="stats"><${Stat} label="Absen kelas" value=${rata("pA") == null ? "–" : rata("pA") + "%"} /><${Stat} label="Jurnal" value=${rata("pJ") == null ? "–" : rata("pJ") + "%"} /><${Stat} label="Perlu dilengkapi" value=${`${perlu.length}/${rows.length}`} tone=${perlu.length ? "gold" : ""} /></div>
        <p class="small mt8">Absen = pertemuan terjadwal yang sudah diabsen. Jurnal = pertemuan berabsen yang jurnalnya terisi. Nilai = komponen yang sudah waktunya diisi${rows[0] && rows[0].wajib.length ? ` (${rows[0].wajib.map(k => KOMP_NILAI.find(z => z[0] === k)[1]).join(", ")})` : " (belum ada yang wajib)"}. Silabus = materi tuntas.</p></${Card}>
      <div class="mb8"><${Seg} small items=${[["semua", "Semua"], ["perlu", `Perlu dilengkapi (${perlu.length})`]]} value=${saring} onChange=${setSaring} /></div>
      ${kel.length ? kel.map(gp => html`${kel.length > 1 || lp.length > 1 ? html`<h4 class="pk-grup">${gp.nama}<small>${gp.ket}</small></h4>` : null}
        <div class="pk-list">${gp.isi.map(x => html`<button type="button" class=${"pk-row" + (x.masalah.length ? " perlu" : "")} onClick=${() => nav.go("papanRinci", { mapel: x.mapel, kelas: x.kelas, jenis })}>
          <span class="pk-h"><b>${L.mapelById(x.mapel).nama} · ${x.kelas}</b><small>${x.g ? x.g.pendek : "Belum ada pengampu"}</small>${x.masalah.length ? html`<${Pill} t=${x.masalah.length + " perlu dilengkapi"} tone="gold" />` : html`<${Pill} t="Lengkap" tone="green" />`}</span>
          <${Angka4} x=${x} /></button>`)}</div>`)
      : html`<${Card}><${Empty} t=${saring === "perlu" ? "Alhamdulillah, semua sudah lengkap." : "Belum ada jadwal mapel."} icon="check" /></${Card}>`}
    </div>`;
}

export function PapanRinci({ mapel, kelas, jenis = "semester" }) {
  useApp();
  const st = me(), rg = L.periodeRange(jenis, L.today()), x = hitungPapan(pasangan().filter(p => lingkupPondok(st).includes(L.pondokKelas(p.kelas))), rg).find(r => r.mapel === mapel && r.kelas === kelas);
  if (!x) return html`<${SubHeader} title="Rincian kelengkapan" /><div class="wrap"><${Card}><${Empty} t="Mapel atau kelas ini di luar lingkup Anda." icon="lock" /></${Card}></div>`;
  const m = L.mapelById(mapel), ss = L.santriKelas(kelas), bar = (v) => html`<${Bar} v=${v || 0} tone=${v == null ? "green" : v >= 90 ? "green" : v >= 70 ? "gold" : "red"} />`;
  const belumNilai = k => ss.filter(s => { const y = L.nilaiMentah(s.id, mapel); return y && !(k === "pj" ? adaN(y.pj) : k === "uts" ? adaN(y.pts) : k === "uas" ? adaN(y.uas) : y.m.aspek.every((_, i) => adaN(y.asp[i]))); });
  return html`<${SubHeader} title=${`${m.nama} · Kelas ${kelas}`} sub=${rg.label} />
    <div class="wrap pk">
      <${Card} title="Pengampu">${x.g ? html`<div class="kv"><span>Guru</span><b>${x.g.pendek}</b></div>` : html`<p class="small">Belum ada guru pengampu. Atur di Mapel & Pengampu.</p>`}
        ${x.masalah.length ? html`<ul class="pk-masalah">${x.masalah.map(t => html`<li>${t}</li>`)}</ul>` : html`<p class="small t-green">Alhamdulillah, semua sudah lengkap.</p>`}
        ${bisaIngatkan(x) ? html`<div class="mt8"><${Btn} icon="chat" onClick=${() => bukaWaWali(x.g.hp, teksIngatkan(x))}>Ingatkan lewat WhatsApp</${Btn}></div>` : x.masalah.length && x.g && !L.waNomor(x.g.hp) ? html`<p class="small mt8">Nomor WA ${x.g.pendek} belum diisi di profil, jadi tombol Ingatkan tidak tersedia.</p>` : null}</${Card}>
      <${Card} title="KBM & jurnal"><div class="pk-baris"><span>Absen kelas</span><b>${x.absen}/${x.sesi}</b>${bar(x.pA)}</div><div class="pk-baris"><span>Jurnal terisi</span><b>${x.jurnal}/${x.absen}</b>${bar(x.pJ)}</div>
        ${x.kosongA.length ? html`<p class="small mt8"><b>Belum diabsen:</b> ${x.kosongA.slice(-8).map(t => L.fmtShort(t)).join(", ")}${x.kosongA.length > 8 ? ` dan ${x.kosongA.length - 8} lainnya` : ""}</p>` : null}
        ${x.kosongJ.length ? html`<p class="small"><b>Jurnal kosong:</b> ${x.kosongJ.slice(-8).map(o => L.fmtShort(o.t)).join(", ")}${x.kosongJ.length > 8 ? ` dan ${x.kosongJ.length - 8} lainnya` : ""}</p>` : null}</${Card}>
      <${Card} title="Nilai" right=${html`<small>${ss.length} santri</small>`}>${KOMP_NILAI.map(([k, t]) => { const b = belumNilai(k), w = x.wajib.includes(k);
        return html`<div class="pk-baris"><span>${t}${w ? null : html` <small>(belum waktunya)</small>`}</span><b>${x.n[k]}/${ss.length}</b>${bar(pct(x.n[k], ss.length))}</div>${w && b.length && b.length <= 6 ? html`<p class="small pk-nama">${b.map(s => s.nama).join(", ")}</p>` : null}`; })}
        ${st && (mengampu(st, mapel, kelas)) ? html`<div class="mt8"><${Btn} kind="ghost" icon="edit" onClick=${() => nav.go("nilaiMapel", { mapel, kelas })}>Buka input nilai</${Btn}></div>` : null}</${Card}>
      <${Card} title="Silabus"><${ProgresMini} mapel=${mapel} kelas=${kelas} judul=${x.pg.ada ? (x.pg.status === "disetujui" ? "Disetujui" : "Draf") : "Belum dibuat"} onClick=${() => nav.go("silabusEdit", { mapel, kelas })} /></${Card}>
    </div>`;
}
