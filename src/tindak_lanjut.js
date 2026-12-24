// v17.0 Status tindak lanjut per butir "Perlu tindak lanjut" (Rekap, Laporan Berkala, Rapat Evaluasi).
// mk_tindakLanjut/<periode>_<bidang>_<subjek>_<jenis>
//   { bidang, subjek, jenis, nama, isu, periode, pondok, wadir, pj (id staf), tenggat (YYYY-MM-DD), status "belum"|"proses"|"selesai",
//     catatan (≤200), oleh, ts, riwayat: [{ status, oleh, ts }] (10 terakhir) }
// Butir tanpa dokumen = "Belum". Penanggung jawab disarankan otomatis dari butir evaluasi (it.pj): guru halaqah (tahfidz),
// wali asrama (mutaba'ah & kesantrian), pengampu (mapel), Wadir bidangnya (kinerja guru) — bisa diganti.
// Yang boleh mengubah: PJ sendiri, Wadir bidang itu (Wadir Kesantrian: pondoknya), Mudir pondok itu, Admin. Lainnya hanya melihat.
// Wali santri tidak melihat sama sekali; Yayasan hanya jumlah.
import { useState } from "preact/hooks";
import { html, nav, Icon, Sheet, Field, Seg, Btn } from "./ui.js";
import { get, put, toast } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { WADIR_BIDANG } from "./evaluasi.js";

export const BIDANG_TL = new Set(["tahfidz", "asrama", "kesantrian", "mapel", "kinerja"]);
export const STATUS_TL = { belum: ["Belum", "red"], proses: ["Diproses", "gold"], selesai: ["Selesai", "green"] };
const bersih = t => String(t == null ? "" : t).replace(/[\/\s#?\[\]\.]+/g, "-");
export const subjekTL = it => it.subjek || it.id || it.nama;
export const idTL = (periode, bidang, it) => bersih(`${periode}_${bidang}_${subjekTL(it)}_${it.jenis || "santri"}`);
export const docTL = (periode, bidang, it) => (periode ? get("tindakLanjut", idTL(periode, bidang, it)) : null);
export const statusTL = d => (d && STATUS_TL[d.status] ? d.status : "belum");
export const namaPj = id => { const st = id && L.staffById(id); return st ? st.pendek || st.nama : ""; };
const lewat = d => !!d && d.status !== "selesai" && !!d.tenggat && d.tenggat < L.today();

// "penuh" = staf (pil status + lembar), "hitung" = Yayasan (jumlah saja), null = wali / belum masuk
export function modeTL() {
  if (!nav.user || nav.user.kind !== "staff") return null;
  const m = me(); if (!m) return null; const r = m.roles || [];
  return r.length && r.every(x => x === "yayasan") ? "hitung" : "penuh";
}
// Lembar Rapat Evaluasi Bulanan (s_rapat.js): Mudir, Wadir, Admin
export function bolehRapat(m = me()) {
  if (!m) return false; const r = m.roles || [];
  return r.includes("admin") || !!m.adminPenuh || r.some(x => x === "mudir" || /^wadir_/.test(x));
}
// konteks tindak lanjut untuk satu hasil evaluasi (null bila evaluasi ini tidak memakai status tindak lanjut)
export function konteksTL(ev) {
  const mode = modeTL();
  if (!mode || !ev || !ev.periode || !ev.periode.kunci || !BIDANG_TL.has(ev.kunci)) return null;
  return { periode: ev.periode.kunci, bidang: ev.kunci, mode };
}
export function bolehUbahTL(bidang, it, d) {
  const m = me(); if (!m || modeTL() !== "penuh") return false; const r = m.roles || [];
  if (r.includes("admin") || m.adminPenuh) return true;
  const pj = (d && d.pj) || it.pj, pd = it.pondok || (d && d.pondok);
  if (pj && pj === m.id) return true;
  const mp = L.mudirPondok(m); if (mp && (!pd || mp.includes(pd))) return true;
  const w = it.wadir || (d && d.wadir) || WADIR_BIDANG[bidang];
  return !!w && r.includes(w) && (w !== "wadir_kesantrian" || !m.pondok || !pd || m.pondok === pd);
}
// jumlah selesai / belum (belum = belum + diproses) untuk sederet butir
export function hitungTL(periode, bidang, items) {
  let selesai = 0, proses = 0; (items || []).forEach(it => { const s = statusTL(docTL(periode, bidang, it)); if (s === "selesai") selesai++; else if (s === "proses") proses++; });
  const n = (items || []).length; return { n, selesai, proses, belum: n - selesai };
}
// ringkasan periode lalu dari ev.perhatianLalu (diisi denganLalu)
export function ringkasLalu(ev) {
  const pl = ev && ev.perhatianLalu; if (!pl || !pl.kunci || !BIDANG_TL.has(ev.kunci)) return null;
  return { ...hitungTL(pl.kunci, ev.kunci, pl.items), label: pl.label };
}

// ---------- pil status di baris daftar ----------
export function PilTL({ periode, bidang, it }) {
  const d = docTL(periode, bidang, it), s = statusTL(d), [t, tone] = STATUS_TL[s], pj = namaPj((d && d.pj) || it.pj), tl = lewat(d);
  return html`<span class="tl-pil"><span class=${"pill " + (tl ? "red" : tone)}>${tl ? "Lewat tenggat" : t}</span>${pj ? html`<small>PJ: ${pj}</small>` : html`<small>PJ belum ada</small>`}</span>`;
}

// ---------- lembar ubah status ----------
const pilihanStaf = saran => { const l = L.staffAktif().filter(st => st.id !== "admin").sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
  const s = saran && l.find(x => x.id === saran); return s ? [s, ...l.filter(x => x.id !== saran)] : l; };
export function LembarTL({ periode, bidang, it, onClose, link = true }) {
  const id = idTL(periode, bidang, it), d = get("tindakLanjut", id), boleh = bolehUbahTL(bidang, it, d);
  const [f, setF] = useState({ status: statusTL(d), pj: (d && d.pj) || it.pj || "", tenggat: (d && d.tenggat) || L.addDays(L.today(), 7), catatan: (d && d.catatan) || "" }), [sibuk, setSibuk] = useState(false);
  const set = (k, v) => setF(o => ({ ...o, [k]: v }));
  const profil = link && it.id && (it.jenis === "santri" || it.jenis === "guru") ? () => { onClose(); nav.go("profilAkun", { jenis: it.jenis, id: it.id }); } : null;
  const simpan = async () => {
    if (!f.tenggat) return toast("Isi tanggal tenggat dulu.", "err");
    const m = me(), now = Date.now(), lama = d || {}, ganti = !d || lama.status !== f.status;
    const isi = { bidang, subjek: String(subjekTL(it)), jenis: it.jenis || "santri", nama: it.nama || "", isu: (it.isu || []).join("; ").slice(0, 300), periode,
      pondok: it.pondok || lama.pondok || null, wadir: it.wadir || lama.wadir || null, pj: f.pj || null, tenggat: f.tenggat, status: f.status,
      catatan: f.catatan.trim().slice(0, 200), oleh: m.id, ts: now, riwayat: [...(lama.riwayat || []), ...(ganti ? [{ status: f.status, oleh: m.id, ts: now }] : [])].slice(-10) };
    setSibuk(true); const ok = await put("tindakLanjut", id, isi); setSibuk(false);
    if (ok) { toast(f.status === "selesai" ? "Alhamdulillah, ditandai selesai" : "Tindak lanjut tersimpan"); onClose(); }
  };
  const [st, tone] = STATUS_TL[statusTL(d)];
  return html`<${Sheet} open=${true} title="Tindak lanjut" onClose=${onClose}>
    <div class="tl-kepala"><b>${it.nama}</b>${it.sub ? html`<small>${it.sub}</small>` : null}
      <span class="evx-isu">${(it.isu || []).map(t => html`<span>${t}</span>`)}</span></div>
    ${boleh ? html`
      <div class="field"><span>Status</span><${Seg} items=${[["belum", "Belum"], ["proses", "Diproses"], ["selesai", "Selesai"]]} value=${f.status} onChange=${v => set("status", v)} /></div>
      <${Field} label="Penanggung jawab" hint=${it.pj ? `Disarankan: ${namaPj(it.pj)}` : "Belum ada saran otomatis"}><select class="in" value=${f.pj} onChange=${e => set("pj", e.target.value)}>
        <option value="">Belum ditentukan</option>${pilihanStaf(it.pj).map(x => html`<option value=${x.id}>${x.nama}${x.id === it.pj ? " (disarankan)" : ""}</option>`)}</select></${Field}>
      <${Field} label="Tenggat"><input type="date" class="in" value=${f.tenggat} onInput=${e => set("tenggat", e.target.value)} /></${Field}>
      <${Field} label="Catatan" hint=${`${f.catatan.length}/200`}><textarea class="in" maxlength="200" placeholder="Misal: sudah dipanggil, dibina, wali dihubungi" value=${f.catatan} onInput=${e => set("catatan", e.target.value)}></textarea></${Field}>
      <${Btn} icon="check" onClick=${simpan} disabled=${sibuk}>Simpan</${Btn}>`
    : html`<div class="tl-baca">
        <p><span>Status</span><span class=${"pill " + (lewat(d) ? "red" : tone)}>${lewat(d) ? "Lewat tenggat" : st}</span></p>
        <p><span>Penanggung jawab</span><b>${namaPj((d && d.pj) || it.pj) || "Belum ditentukan"}</b></p>
        ${d && d.tenggat ? html`<p><span>Tenggat</span><b>${L.fmtTgl(d.tenggat, false)}</b></p>` : null}
        ${d && d.catatan ? html`<p class="tl-cat">${d.catatan}</p>` : null}
        <small class="tl-ket">Yang bisa mengubah: penanggung jawab, Wadir bidang ini, Mudir, atau Admin.</small></div>`}
    ${d && d.riwayat && d.riwayat.length ? html`<div class="tl-riw"><p>Riwayat</p>${[...d.riwayat].reverse().slice(0, 5).map(r => html`<small>${L.fmtTgl(L.ymd(new Date(r.ts)), false)} · ${(STATUS_TL[r.status] || STATUS_TL.belum)[0]} · ${namaPj(r.oleh) || "—"}</small>`)}</div>` : null}
    ${profil ? html`<div class="mt8"><${Btn} kind="ghost" icon="user" onClick=${profil}>${it.jenis === "guru" ? "Buka profil ustadz" : "Buka catatan santri"}</${Btn}></div>` : null}
  </${Sheet}>`;
}

// ---------- "Tindak lanjut bulan lalu: X selesai, Y belum" (atas blok Evaluasi rekap/laporan bulanan) ----------
export function LaluTL({ ev, link = true }) {
  const [buka, setBuka] = useState(false), [pilih, setPilih] = useState(null), mode = modeTL(), r = ringkasLalu(ev);
  if (!mode || !r || !r.n || !ev.periode || ev.periode.jenis !== "bulanan") return null;
  const pl = ev.perhatianLalu, sisa = pl.items.filter(it => statusTL(docTL(pl.kunci, ev.kunci, it)) !== "selesai");
  const penuh = mode === "penuh";
  return html`<button type="button" class=${"tl-lalu " + (r.belum ? "ada" : "beres")} disabled=${!penuh} onClick=${() => setBuka(true)} aria-label=${`Tindak lanjut ${r.label}: ${r.selesai} selesai, ${r.belum} belum`}>
      <${Icon} n="checksq" s=${17} /><span>Tindak lanjut ${r.label}: <b>${r.selesai} selesai</b>, <b>${r.belum} belum</b></span>${penuh ? html`<${Icon} n="right" s=${16} />` : null}</button>
    ${buka && !pilih ? html`<${Sheet} open=${true} title=${`Belum selesai · ${r.label}`} onClose=${() => setBuka(false)}>
      ${sisa.length ? html`<ul class="evx-ls tl-ls">${sisa.map(it => html`<li><button type="button" class="evx-row" onClick=${() => setPilih(it)}>
          <span class="evx-nm"><b>${it.nama}</b>${it.sub ? html`<small>${it.sub}</small>` : null}</span><${PilTL} periode=${pl.kunci} bidang=${ev.kunci} it=${it} />
          <span class="evx-isu">${it.isu.map(t => html`<span>${t}</span>`)}</span></button></li>`)}</ul>`
        : html`<p class="evx-aman"><${Icon} n="check" s=${16} /> Semua tindak lanjut ${r.label} sudah selesai.</p>`}</${Sheet}>` : null}
    ${pilih ? html`<${LembarTL} periode=${pl.kunci} bidang=${ev.kunci} it=${pilih} link=${link} onClose=${() => setPilih(null)} />` : null}`;
}
