// Menyimpan jadwal mengajar (v29.2) dan lembar isiannya. Bentuk data dan aturan jam: src/jadwal_inti.js.
import { useState } from "preact/hooks";
import { html, Icon, Btn, Field, Sheet } from "./ui.js";
import { get, put, del, toast, uid, HAPUS } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { me } from "./common.js";

export const bolehAturJadwal = () => ((me() || {}).roles || []).includes("wadir_kurikulum");
const bersih = j => ({ hari: j.hari, kelas: j.kelas, mapel: j.mapel, guru: j.guru, mulai: j.mulai, selesai: j.selesai, jam: L.paruhHari(j.mulai), ...(j.dari ? { dari: j.dari } : {}) });
// tanggal terakhir jadwal ini benar-benar berjalan (sesudah perubahan, hari ini ikut bila sudah diabsen); "" = belum pernah
function terakhirJalan(j) {
  const t = L.today(), awal = [j.dari || "", L.setelan().mulaiPakai || "", L.addDays(t, -200)].sort().pop(), sudah = !!get("absenKelas", L.absenKelasKey(j.id, t)) || !!get("absenGuru", `${t}_${j.id}`);
  for (let x = sudah ? t : L.addDays(t, -1); x >= awal; x = L.addDays(x, -1)) if (L.jadwalHari(x).some(y => y.id === j.id)) return x;
  return "";
}
const akhiri = (j, sampai) => put("jadwal", j.id, { ...bersih(j), hapus: true, ...(sampai ? { sampai } : {}) });
// cur = jadwal yang diubah (kosong = tambah). Yang sudah pernah berjalan disimpan sebagai jadwal lama; perubahannya jadi jadwal baru mulai hari ini
// (mulai besok bila hari ini sudah diabsen), sehingga rekap dan nilai sebelumnya tidak berubah.
export async function simpanJadwal(cur, slot) {
  const t = L.today(); if (!cur) return put("jadwal", uid("jw"), { ...bersih({ ...slot, dari: t }) });
  const baru = bersih({ ...cur, ...slot }); if (JSON.stringify(baru) === JSON.stringify(bersih(cur))) return true;
  const akhir = terakhirJalan(cur); if (!akhir) return put("jadwal", cur.id, baru);
  const id = uid("jw"); if (!(await put("jadwal", id, { ...baru, dari: akhir === t ? L.addDays(t, 1) : t }))) return false;
  if (await akhiri(cur, akhir)) return true; await del("jadwal", id); return false;
}
export const hapusJadwal = j => akhiri(j, terakhirJalan(j));

const namaBentrok = b => `${L.staffAman(b.guru).pendek}, ${L.mapelById(b.mapel).nama} kelas ${b.kelas}, ${b.hari} ${L.teksJam(b)}`;
const galatJam = (a, b) => (!a || !b ? "" : !L.rapikanJam(a) || !L.rapikanJam(b) ? "Tulis jam dengan angka, misalnya 07.30" : L.rapikanJam(b) <= L.rapikanJam(a) ? "Jam selesai harus sesudah jam mulai" : "");
const InJam = ({ k, v, c, lab, ubah }) => html`<input class="in" inputmode="decimal" autocomplete="off" aria-label=${lab} value=${v} placeholder=${c} onInput=${e => ubah({ [k]: e.target.value })} onBlur=${e => { const r = L.rapikanJam(e.target.value); if (r && r !== v) ubah({ [k]: r }); }} />`;
const Pilihan = ({ items, pilih, onPilih }) => html`<div class="lbr-pil">${items.map(([k, t]) => { const on = pilih.includes(k); return html`<button type="button" key=${k} class=${on ? "on" : ""} aria-pressed=${on} onClick=${() => onPilih(k)}>${t}</button>`; })}</div>`;
const jamSah = f => !!(f.mulai && f.selesai) && !galatJam(f.mulai, f.selesai);

// Satu kotak di tabel: pelajaran dan gurunya. Jamnya mengikuti baris tabel (tab Jam); saat mengubah, pelajaran bisa dipindah ke jam lain di hari itu.
export function LembarPelajaran({ e, onClose }) {
  const cur = e.cur, [f, setF] = useState({ mapel: cur ? cur.mapel : "", guru: cur ? cur.guru : "", mulai: e.jam.mulai, selesai: e.jam.selesai }), [sibuk, setSibuk] = useState(false), ubah = x => setF(y => ({ ...y, ...x }));
  const guru = f.guru || (f.mapel ? (L.pengampu(f.mapel, e.kelas) || {}).id || "" : ""), slot = { hari: e.hari, kelas: e.kelas, mapel: f.mapel, guru, mulai: f.mulai, selesai: f.selesai }, bt = L.bentrok(slot, cur && cur.id);
  const guruOpts = L.staffAktif().filter(s => s.roles.includes("guru_mapel") || s.id === guru), brs = L.barisJam(e.hari);
  const jalan = async (apa, pesan) => { setSibuk(true); const ok = await apa(); setSibuk(false); if (ok) { toast(pesan); onClose(); } };
  return html`<${Sheet} open=${true} title=${`${e.hari} · ${e.jam.nama || L.teksJam(e.jam)} · Kelas ${e.kelas}`} onClose=${onClose}>
    ${cur ? html`<div class="field"><span>Jam</span><${Pilihan} items=${brs.map(x => [x.k, x.nama ? `${x.nama} · ${x.k}` : x.k])} pilih=${[L.teksJam(f)]} onPilih=${k => { const x = brs.find(y => y.k === k); ubah({ mulai: x.mulai, selesai: x.selesai }); }} /></div>` : html`<p class="small" style="margin-top:0">Pukul ${f.mulai} sampai ${f.selesai}</p>`}
    <${Field} label="Mata pelajaran"><select class="in" value=${f.mapel} onChange=${x => ubah({ mapel: x.target.value, guru: "" })}><option value="">Pilih pelajaran</option>${DATA.mapel.map(m => html`<option value=${m.id}>${m.nama}</option>`)}</select></${Field}>
    <${Field} label="Guru"><select class="in" value=${guru} onChange=${x => ubah({ guru: x.target.value })}><option value="">Pilih guru</option>${guruOpts.map(s => html`<option value=${s.id}>${s.nama}</option>`)}</select></${Field}>
    ${bt.length ? html`<div class="note red"><${Icon} n="alert" s=${18} /><span>Bentrok dengan ${bt.map(namaBentrok).join("; ")}.</span></div>` : null}
    <div class="btn-row">${cur ? html`<${Btn} kind="ghost" disabled=${sibuk} onClick=${() => jalan(() => hapusJadwal(cur), "Jadwal dikosongkan")}>Kosongkan</${Btn}>` : null}<${Btn} disabled=${!f.mapel || !guru || bt.length || sibuk} onClick=${() => jalan(() => simpanJadwal(cur, slot), cur ? "Jadwal diperbarui" : "Pelajaran ditambahkan")}>Simpan</${Btn}></div></${Sheet}>`;
}

// ---- tab Jam: hari "" = jam umum, selain itu jam khusus hari itu ----
const hariKena = hari => (hari ? [hari] : DATA.hari.filter(h => !L.hariJamKhusus(h)));
// pelajaran di hari-hari itu yang jamnya ikut pindah; ganti = Map(jam lama → { mulai, selesai })
function rencana(hari, ganti) {
  const kena = hariKena(hari), semua = L.jadwalAll(), ikut = j => kena.includes(j.hari) && ganti.has(L.teksJam(j)), slot = j => (ikut(j) ? { ...j, mulai: ganti.get(L.teksJam(j)).mulai, selesai: ganti.get(L.teksJam(j)).selesai } : j);
  const pindah = semua.filter(ikut), kelak = semua.map(slot); return { slot, pindah, bentrok: pindah.flatMap(j => L.bentrok(slot(j), j.id, kelak)) };
}
async function terapkan(setelan, r) {
  if (!(await put("kalender", "setelan", setelan, { gabung: true }))) return false;
  let ok = true; for (const j of r.pindah) { const s = r.slot(j); if (!(await simpanJadwal(j, { mulai: s.mulai, selesai: s.selesai }))) ok = false; } return ok;
}
const isiSetelan = (hari, l) => { const x = l.map(({ mulai, selesai }) => ({ mulai, selesai })); return hari ? { jamKbmHari: { [hari]: x } } : { jamKbm: x }; };
// jam pelajaran yang belum masuk daftar hari itu, misalnya dari impor
export const jamBelumMasuk = hari => { const m = new Map(); hariKena(hari).forEach(h => L.barisJam(h).filter(x => !x.nama).forEach(x => m.set(x.k, x))); return [...m.values()].sort(L.urutJam); };
export const masukkanJam = async (hari, l) => { if (await put("kalender", "setelan", isiSetelan(hari, [...L.daftarJam(hari), ...l].sort(L.urutJam)), { gabung: true })) toast("Jam dimasukkan ke daftar"); };
// kembali ke jam umum: Jam 1 hari itu menjadi Jam 1 umum, dan seterusnya
export function rencanaUmum(hari) { const u = L.daftarJam(); return rencana(hari, new Map(L.daftarJam(hari).flatMap((x, i) => (u[i] && u[i].k !== x.k ? [[x.k, u[i]]] : [])))); }
export const kembaliUmum = async (hari, r) => { if (await terapkan({ jamKbmHari: { [hari]: HAPUS } }, r)) toast(`${hari} memakai jam umum`); };
export const teksBentrok = bt => [...new Set(bt.map(namaBentrok))].slice(0, 4).join("; ");

// Menyusun Jam 1, Jam 2, dan seterusnya sekaligus. Pelajaran yang memakai jam yang diganti ikut pindah; jam yang dihapus tidak menghapus pelajarannya.
export function LembarDaftarJam({ hari = "", onClose }) {
  const [b, setB] = useState(() => L.daftarJam(hari).map(j => ({ asal: j.k, mulai: j.mulai, selesai: j.selesai }))), [sibuk, setSibuk] = useState(false);
  const ubah = (i, x) => setB(y => y.map((r, n) => (n === i ? { ...r, ...x } : r))), isi = b.filter(r => r.mulai || r.selesai), galat = isi.map(r => galatJam(r.mulai, r.selesai)).find(Boolean) || "";
  const sah = isi.every(jamSah), baru = sah ? isi.map(r => ({ asal: r.asal, mulai: L.rapikanJam(r.mulai), selesai: L.rapikanJam(r.selesai) })).sort(L.urutJam) : [], dobel = new Set(baru.map(L.teksJam)).size < baru.length;
  const r = rencana(hari, new Map(baru.filter(x => x.asal && x.asal !== L.teksJam(x)).map(x => [x.asal, x]))), kena = hariKena("");
  const simpan = async () => { setSibuk(true); const ok = await terapkan(isiSetelan(hari, baru), r); setSibuk(false); if (ok) { toast(r.pindah.length ? `Jam disimpan, ${r.pindah.length} pelajaran mengikuti` : "Jam pelajaran disimpan"); onClose(); } };
  return html`<${Sheet} open=${true} title=${hari ? `Jam khusus ${hari}` : "Atur jam umum"} onClose=${onClose}>
    <p class="small" style="margin-top:0">${hari ? `Hanya berlaku hari ${hari}.` : kena.length === DATA.hari.length ? "Berlaku Senin sampai Jumat." : kena.length ? `Berlaku hari ${kena.join(", ")}.` : "Semua hari sudah punya jam khusus."}</p>
    <div class="jd-jam">${b.map((x, i) => html`<div class="jd-jb" key=${i}><b>Jam ${i + 1}</b><${InJam} k="mulai" v=${x.mulai} c="07.30" lab=${`Jam ${i + 1} mulai`} ubah=${y => ubah(i, y)} /><span>sampai</span><${InJam} k="selesai" v=${x.selesai} c="08.15" lab=${`Jam ${i + 1} selesai`} ubah=${y => ubah(i, y)} /><button type="button" aria-label=${`Hapus Jam ${i + 1}`} onClick=${() => setB(y => y.filter((_, n) => n !== i))}><${Icon} n="x" s=${18} /></button></div>`)}</div>
    <button type="button" class="jd-tambah" onClick=${() => setB(y => [...y, { asal: "", mulai: L.rapikanJam((y[y.length - 1] || {}).selesai), selesai: "" }])}><${Icon} n="plus" s=${17} />Tambah jam</button>
    ${galat || dobel ? html`<p class="jd-galat mt8" role="alert">${galat || "Ada dua jam yang sama persis"}</p>` : null}
    ${r.bentrok.length ? html`<div class="note red"><${Icon} n="alert" s=${18} /><span>Bentrok dengan ${teksBentrok(r.bentrok)}.</span></div>` : null}
    <p class="small">${r.pindah.length ? `${r.pindah.length} pelajaran yang memakai jam ini ikut berubah.` : "Pelajaran yang memakai jam yang diganti ikut berubah."} Jam yang dihapus tidak menghapus pelajarannya.</p>
    <${Btn} disabled=${!sah || dobel || r.bentrok.length || sibuk} onClick=${simpan}>${sibuk ? "Menyimpan…" : "Simpan"}</${Btn}></${Sheet}>`;
}
