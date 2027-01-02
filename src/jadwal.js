// Menyimpan jadwal mengajar (v29.2) dan lembar isiannya. Bentuk data dan aturan jam: src/jadwal_inti.js.
import { useState } from "preact/hooks";
import { html, Icon, Btn, Field, Sheet } from "./ui.js";
import { get, put, del, toast, uid } from "./store.js";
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
export const jamDipakai = () => { const m = new Map(); L.jadwalAll().forEach(j => { const k = L.teksJam(j); if (!m.has(k)) m.set(k, { k, mulai: j.mulai, selesai: j.selesai, l: [] }); m.get(k).l.push(j); }); return [...m.values()].sort(L.urutJadwal); };
const galatJam = (a, b) => (!a || !b ? "" : !L.rapikanJam(a) || !L.rapikanJam(b) ? "Tulis jam dengan angka, misalnya 07.30" : L.rapikanJam(b) <= L.rapikanJam(a) ? "Jam selesai harus sesudah jam mulai" : "");
function IsiJam({ mulai, selesai, ubah }) {
  const inp = (k, v, lab, c) => html`<${Field} label=${lab}><input class="in" inputmode="decimal" autocomplete="off" value=${v} placeholder=${c} onInput=${e => ubah({ [k]: e.target.value })} onBlur=${e => { const r = L.rapikanJam(e.target.value); if (r && r !== v) ubah({ [k]: r }); }} /></${Field}>`;
  const g = galatJam(mulai, selesai);
  return html`<div class="btn-row">${inp("mulai", mulai, "Jam mulai", "07.30")}${inp("selesai", selesai, "Jam selesai", "09.00")}</div>${g ? html`<p class="jd-galat" role="alert">${g}</p>` : null}`;
}
const Pilihan = ({ items, pilih, onPilih }) => html`<div class="lbr-pil">${items.map(([k, t]) => { const on = pilih.includes(k); return html`<button type="button" key=${k} class=${on ? "on" : ""} aria-pressed=${on} onClick=${() => onPilih(k)}>${t}</button>`; })}</div>`;
const jamSah = f => !!(f.mulai && f.selesai) && !galatJam(f.mulai, f.selesai);

// Satu lembar untuk menambah dan mengubah. Saat menambah, beberapa hari bisa dipilih sekaligus.
export function LembarPelajaran({ e, onClose }) {
  const cur = e.cur, [f, setF] = useState(() => (cur ? { hari: [cur.hari], kelas: cur.kelas, mapel: cur.mapel, guru: cur.guru, mulai: cur.mulai, selesai: cur.selesai } : { hari: [e.hari], kelas: e.kelas || "", mapel: "", guru: "", mulai: "", selesai: "" }));
  const [sibuk, setSibuk] = useState(false), ubah = x => setF(y => ({ ...y, ...x }));
  const guru = f.guru || (f.mapel && f.kelas ? (L.pengampu(f.mapel, f.kelas) || {}).id || "" : ""), sah = jamSah(f), lengkap = f.hari.length && f.kelas && f.mapel && guru && sah;
  const slots = f.hari.map(hari => ({ hari, kelas: f.kelas, mapel: f.mapel, guru, mulai: L.rapikanJam(f.mulai), selesai: L.rapikanJam(f.selesai) })), bt = sah && f.kelas ? slots.flatMap(s => L.bentrok(s, cur && cur.id)) : [];
  const guruOpts = L.staffAktif().filter(s => s.roles.includes("guru_mapel") || s.id === guru), sering = jamDipakai();
  const simpan = async () => { setSibuk(true); let n = 0; for (const s of slots) if (await simpanJadwal(cur, s)) n++; setSibuk(false); if (n === slots.length) { toast(cur ? "Jadwal diperbarui" : n > 1 ? `${n} pelajaran ditambahkan` : "Pelajaran ditambahkan"); onClose(); } };
  const hapus = async () => { setSibuk(true); const ok = await hapusJadwal(cur); setSibuk(false); if (ok) { toast("Pelajaran dihapus dari jadwal"); onClose(); } };
  const pilihHari = h => ubah({ hari: cur ? [h] : f.hari.includes(h) ? f.hari.filter(x => x !== h) : DATA.hari.filter(x => x === h || f.hari.includes(x)) });
  return html`<${Sheet} open=${true} title=${cur ? "Ubah pelajaran" : "Tambah pelajaran"} onClose=${onClose}>
    <div class="field"><span>Hari${cur ? "" : " (boleh lebih dari satu)"}</span><${Pilihan} items=${DATA.hari.map(h => [h, h])} pilih=${f.hari} onPilih=${pilihHari} /></div>
    <div class="field"><span>Kelas</span><${Pilihan} items=${L.KELAS.map(k => [k.id, k.id])} pilih=${[f.kelas]} onPilih=${k => ubah({ kelas: k, ...(cur ? {} : { guru: "" }) })} /></div>
    <${Field} label="Mata pelajaran"><select class="in" value=${f.mapel} onChange=${x => ubah({ mapel: x.target.value, guru: "" })}><option value="">Pilih pelajaran</option>${DATA.mapel.map(m => html`<option value=${m.id}>${m.nama}</option>`)}</select></${Field}>
    <${Field} label="Guru"><select class="in" value=${guru} onChange=${x => ubah({ guru: x.target.value })}><option value="">Pilih guru</option>${guruOpts.map(s => html`<option value=${s.id}>${s.nama}</option>`)}</select></${Field}>
    <${IsiJam} mulai=${f.mulai} selesai=${f.selesai} ubah=${ubah} />
    ${sering.length ? html`<div class="field"><span>Atau pilih jam yang sudah dipakai</span><${Pilihan} items=${sering.slice(0, 8).map(s => [s.k, s.k])} pilih=${[sah ? L.teksJam(slots[0] || {}) : ""]} onPilih=${k => { const s = sering.find(x => x.k === k); ubah({ mulai: s.mulai, selesai: s.selesai }); }} /></div>` : null}
    ${bt.length ? html`<div class="note red"><${Icon} n="alert" s=${18} /><span>Bentrok dengan ${bt.map(namaBentrok).join("; ")}.</span></div>` : null}
    <div class="btn-row">${cur ? html`<${Btn} kind="ghost" disabled=${sibuk} onClick=${hapus}>Hapus</${Btn}>` : null}<${Btn} disabled=${!lengkap || bt.length || sibuk} onClick=${simpan}>Simpan</${Btn}></div></${Sheet}>`;
}

// Mengganti satu jam untuk semua pelajaran yang memakainya
export function LembarJam({ e, onClose }) {
  const [f, setF] = useState({ mulai: e.mulai, selesai: e.selesai }), [sibuk, setSibuk] = useState(false), sah = jamSah(f), id = new Set(e.l.map(j => j.id));
  const baru = sah ? e.l.map(j => ({ ...j, mulai: L.rapikanJam(f.mulai), selesai: L.rapikanJam(f.selesai) })) : [], daftar = [...L.jadwalAll().filter(j => !id.has(j.id)), ...baru];
  const bt = baru.flatMap(j => L.bentrok(j, j.id, daftar).filter(x => !id.has(x.id))), sama = sah && L.teksJam(baru[0]) === e.k;
  const simpan = async () => { setSibuk(true); let n = 0; for (const [i, j] of e.l.entries()) if (await simpanJadwal(j, { mulai: baru[i].mulai, selesai: baru[i].selesai })) n++; setSibuk(false); if (n === e.l.length) { toast(`Jam ${n} pelajaran diperbarui`); onClose(); } };
  return html`<${Sheet} open=${true} title=${`Ubah jam ${e.k}`} onClose=${onClose}>
    <p class="small" style="margin-top:0">Berlaku untuk ${e.l.length} pelajaran yang memakai jam ini. Untuk mengubah satu pelajaran saja, buka tab Jadwal mengajar.</p>
    <${IsiJam} mulai=${f.mulai} selesai=${f.selesai} ubah=${x => setF(y => ({ ...y, ...x }))} />
    ${bt.length ? html`<div class="note red"><${Icon} n="alert" s=${18} /><span>Bentrok dengan ${[...new Set(bt.map(namaBentrok))].join("; ")}.</span></div>` : null}
    <${Btn} disabled=${!sah || sama || bt.length || sibuk} onClick=${simpan}>${sibuk ? "Menyimpan…" : `Ubah ${e.l.length} pelajaran`}</${Btn}></${Sheet}>`;
}
