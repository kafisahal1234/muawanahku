// v9.4 Guru pengganti (saran 17): disimpan di catatan izin ustadz (mk_izinGuru.pengganti, penggantiTs).
// Pengganti melihat tugas halaqah & kelas ustadz yang izin di kartu Tugas hari ini dan bisa mengisi absen, jurnal, dan setorannya.
import { useState } from "preact/hooks";
import { html, nav, Btn, Field, Sheet } from "./ui.js";
import { get, put, toast } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

export const bolehAturPengganti = i => { const r = me().roles, g = L.staffById(i.guru); return r.includes("mudir") || r.includes("admin") || (r.includes("wadir_tahfidz") && !!L.halaqahOf(i.guru)) || (r.includes("wadir_kurikulum") && !!g && (g.ajar || []).length > 0); };
export function PilihPengganti({ guru, tgl, value, onChange }) {
  const izin = new Set(L.izinGuruPada(tgl)), l = L.STAFF.filter(s => s.id !== guru && !L.akunDihapus(s) && (s.id === value || !izin.has(s.id)) && (s.roles || []).some(r => r !== "yayasan" && r !== "admin")).sort((a, b) => a.nama.localeCompare(b.nama));
  return html`<${Field} label="Digantikan oleh" hint="Boleh dikosongkan. Tugas halaqah dan kelas hari itu muncul di Beranda penggantinya."><select class="in" value=${value} onChange=${e => onChange(e.target.value)}>
    <option value="">Belum ada pengganti</option>${l.map(s => html`<option value=${s.id}>${s.nama}</option>`)}</select></${Field}>`;
}
export function LembarPengganti({ i, onClose }) {
  const [v, setV] = useState(i.pengganti || "");
  const simpan = async () => { const { id, ...kini } = get("izinGuru", i.id) || i; if (await put("izinGuru", i.id, { ...kini, ...L.isiPengganti(kini, v), diubah: { oleh: me().id, ts: L.kini() } })) { toast(v ? "Pengganti ditetapkan" : "Pengganti dikosongkan"); onClose(); } };
  return html`<${Sheet} open=${true} title=${"Pengganti " + L.staffAman(i.guru).pendek} onClose=${onClose}><p class="cs-ket" style="margin-top:0">${i.jenis}, ${L.fmtTgl(i.tanggal)}${i.alasan ? ". " + i.alasan : ""}</p>
    <${PilihPengganti} guru=${i.guru} tgl=${i.tanggal} value=${v} onChange=${setV} /><${Btn} icon="check" onClick=${simpan}>Simpan</${Btn}></${Sheet}>`;
}
// tugas hari ini dari ustadz yang digantikan → bentuk sama dengan daftarTugas (s_home.js)
export function tugasPengganti(st, tgl, jamH) {
  const out = [];
  L.digantikan(st.id, tgl).forEach(i => { const g = L.staffAman(i.guru), ket = "Menggantikan " + g.pendek, hq = L.halaqahOf(i.guru);
    if (hq) { const l = L.santriHalaqah(hq.id), sesi = L.sesiAktif(tgl, hq.pondok);
      sesi.forEach(se => out.push({ t: `Absen halaqah ${se}`, s: ket, jam: jamH[se], ok: !!L.absenHalaqahAda(hq.id, tgl, se), go: () => nav.go("absenHalaqah", { sesi: se, ganti: hq.id }) }));
      if (sesi.length && !L.khususManzil()) { const b = l.filter(x => !L.kunci(x).sudah).length; out.push({ t: `Halaqah ${g.pendek}`, s: `${ket} · ${l.length - b} dari ${l.length} santri sudah setor`, jam: jamH.Dhuha, ok: !b, go: () => nav.go("tahfidz", { ganti: hq.id }) }); } }
    L.jadwalHari(tgl).filter(j => j.guru === i.guru).forEach(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)), ok = !!(d && d.materi);
      out.push({ t: `${L.mapelById(j.mapel).nama} ${j.kelas}`, s: `${ket} · ${ok ? "absen & jurnal terisi" : d ? "jurnal belum" : "belum absen"}`, jam: (L.jamById(j.jam) || {}).mulai, ok, go: () => nav.go(d && !d.materi ? "jurnalKelas" : "absenKelas", { jid: j.id, kelas: j.kelas, mapel: j.mapel }) }); });
  });
  return out;
}
