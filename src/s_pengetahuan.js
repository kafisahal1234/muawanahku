// Pengetahuan Pondok (dibaca Asisten AI) + Umpan balik jawaban AI (👍/👎) untuk pimpinan & Admin.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Field, Btn, Empty, Sheet, Confirm } from "./ui.js";
import { S, put, del, all, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

const PIMPINAN = ["wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "mudir", "yayasan", "admin"];
export const bolehKelolaAI = () => { const m = me(); return !!m && (m.roles || []).some(r => PIMPINAN.includes(r)); };

// ---------- umpan balik dari layar Asisten ----------
export const ALASAN_TURUN = ["Datanya salah", "Tidak menjawab pertanyaan", "Data tidak ditemukan", "Terlalu panjang", "Bahasanya kurang pas"];
export async function kirimUmpan({ nilai, tanya, jawab, alasan = "", catatan = "" }) {
  const u = nav.user || {}, m = me();
  const doc = { nilai, tanya: String(tanya || "").slice(0, 1500), jawab: String(jawab || "").slice(0, 4000), alasan, catatan: String(catatan || "").slice(0, 1000),
    oleh: m ? m.id : u.kind === "wali" ? "w:" + u.id : "?", peran: u.kind === "wali" ? "wali" : "staf", ts: Date.now(), selesai: nilai === "naik" };
  return put("umpanAI", uid("u"), doc);
}
export function UmpanTurun({ open, onClose, onKirim }) {
  const [pil, setPil] = useState(""), [cat, setCat] = useState("");
  if (!open) return null;
  return html`<${Sheet} open=${open} onClose=${onClose} title="Apa yang kurang dari jawaban ini?">
    <div class="lbr-pil" style="margin-bottom:12px">${ALASAN_TURUN.map(a => html`<button type="button" class=${pil === a ? "on" : ""} aria-pressed=${pil === a} onClick=${() => setPil(pil === a ? "" : a)}>${pil === a ? html`<${Icon} n="check" s=${14} w=${3} />` : null}${a}</button>`)}</div>
    <${Field} label="Jawaban yang benar / keterangan (boleh kosong)"><textarea class="in" rows="3" value=${cat} placeholder="Mis. seharusnya Fulan sudah 5 juz, bukan 3" onInput=${e => setCat(e.target.value)}></textarea></${Field}>
    <${Btn} icon="send" onClick=${() => { onKirim(pil, cat); setPil(""); setCat(""); }}>Kirim ke tim pengelola</${Btn}>
    <p class="ai-catat" style="margin-top:10px">Masukan ini dibaca pimpinan/Admin untuk memperbaiki Asisten AI.</p></${Sheet}>`;
}

// ---------- layar pengelola ----------
const namaPengirim = o => (String(o || "").startsWith("w:") ? `Wali ${(L.santriById(o.slice(2)) || {}).nama || "santri"}` : (L.staffById(o) || {}).nama || "Pengguna");
const tglJam = ts => (ts ? L.fmtDT(new Date(ts).toISOString()) : "");

export function PengetahuanAI() {
  useApp();
  const [tab, setTab] = useState("tahu");
  if (!bolehKelolaAI()) return html`<${SubHeader} title="Pengetahuan AI" /><div class="wrap"><${Empty} t="Halaman ini khusus pimpinan dan Admin." icon="lock" /></div>`;
  const belum = all("umpanAI").filter(x => x.nilai === "turun" && !x.selesai).length;
  return html`<${SubHeader} title="Pengetahuan AI" sub="Bekal Asisten AI agar makin paham pondok" />
    <div class="wrap">
      <${Seg} items=${[["tahu", "Pengetahuan pondok"], ["umpan", `Umpan balik${belum ? ` (${belum})` : ""}`]]} value=${tab} onChange=${setTab} />
      <div style="height:12px"></div>
      ${tab === "tahu" ? html`<${Tahu} />` : html`<${Umpan} />`}
    </div>`;
}

const CONTOH_UMUM = `Contoh isi:
- Profil: Pondok Tahfidz Modern Kampung Qur'an Al Muawanah, Kota Metro. Berdiri tahun ...
- Jadwal harian santri: bangun 03.30, tahajjud, halaqah Shubuh 05.15, ...
- Kunjungan wali: hari Ahad pekan ke-2, pukul 08.00–15.00.
- Perizinan pulang: ajukan lewat aplikasi menu Izin paling lambat H-2.
- Kontak kantor: (isi nomor resmi pondok).`;
const CONTOH_STAF = `Contoh isi:
- SOP absen halaqah: diisi paling lambat 30 menit setelah sesi selesai.
- Alur BAP: wali asrama → Wadir Kesantrian → Mudir.
- Target rapat evaluasi: Sabtu pekan terakhir setiap bulan.`;

function Tahu() {
  const p = (((S.data.kalender || {}).setelan || {}).pengetahuan) || {};
  const [f, setF] = useState({ umum: p.umum || "", staf: p.staf || "" }), [busy, setBusy] = useState(false);
  const ubah = f.umum !== (p.umum || "") || f.staf !== (p.staf || "");
  const simpan = async () => {
    setBusy(true);
    const st = (S.data.kalender || {}).setelan || {};
    if (await put("kalender", "setelan", { ...st, pengetahuan: { umum: f.umum.trim(), staf: f.staf.trim(), ts: Date.now(), oleh: (me() || {}).id || "" } })) toast("Pengetahuan disimpan. Asisten AI langsung memakainya.");
    setBusy(false);
  };
  const n = s => s.trim().length;
  return html`<p class="hint-p" style="margin:0 0 12px;color:var(--mut,#5B6B63);font-size:14px;line-height:1.5">Tulis hal-hal yang tidak ada di data aplikasi: tata tertib, SOP, profil pondok, jadwal harian, kontak, kebijakan. Asisten AI membaca teks ini saat ditanya. Tulis per baris supaya mudah dibaca.</p>
    <${Card} title="Untuk semua akun (termasuk wali santri)">
      <${Field} label="" hint=${`${n(f.umum).toLocaleString("id-ID")} huruf`}><textarea class="in" rows="10" value=${f.umum} placeholder=${CONTOH_UMUM} onInput=${e => setF({ ...f, umum: e.target.value })}></textarea></${Field}>
    </${Card}>
    <${Card} title="Khusus ustadz & staf">
      <${Field} label="" hint=${`${n(f.staf).toLocaleString("id-ID")} huruf · tidak dibacakan ke akun wali`}><textarea class="in" rows="8" value=${f.staf} placeholder=${CONTOH_STAF} onInput=${e => setF({ ...f, staf: e.target.value })}></textarea></${Field}>
    </${Card}>
    ${p.ts ? html`<p class="ai-catat">Terakhir diubah ${tglJam(p.ts)}${p.oleh ? ` oleh ${(L.staffById(p.oleh) || {}).nama || ""}` : ""}</p>` : null}
    <${Btn} icon="check" disabled=${!ubah || busy} onClick=${simpan}>${busy ? "Menyimpan…" : "Simpan pengetahuan"}</${Btn}>`;
}

function Umpan() {
  const [mode, setMode] = useState("perlu"), [hapus, setHapus] = useState(null);
  const semua = all("umpanAI").sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const l = mode === "perlu" ? semua.filter(x => x.nilai === "turun" && !x.selesai) : semua;
  const naik = semua.filter(x => x.nilai === "naik").length, turun = semua.filter(x => x.nilai === "turun").length;
  const selesai = async x => { if (await put("umpanAI", x.id, { ...x, selesai: true, diselesaikan: { oleh: (me() || {}).id, ts: Date.now() } })) toast("Ditandai sudah ditangani"); };
  return html`<p class="ai-catat" style="margin:0 0 10px">👍 ${naik} jawaban membantu · 👎 ${turun} perlu perbaikan</p>
    <${Seg} small items=${[["perlu", "Perlu ditangani"], ["semua", "Semua"]]} value=${mode} onChange=${setMode} />
    <div style="height:10px"></div>
    ${!l.length ? html`<${Empty} t=${mode === "perlu" ? "Belum ada jawaban yang dilaporkan kurang tepat." : "Belum ada umpan balik."} icon="check" />`
      : l.slice(0, 100).map(x => html`<${Card} key=${x.id} title=${html`<span>${x.nilai === "naik" ? "👍" : "👎"} ${namaPengirim(x.oleh)}</span>`} right=${html`<small style="color:#6B7C73">${tglJam(x.ts)}</small>`}>
        <div style="font-size:14px;line-height:1.5">
          <p style="margin:0 0 6px"><b>Pertanyaan:</b> ${x.tanya || "—"}</p>
          <details><summary class="um-lihat">Lihat jawaban AI</summary><p style="white-space:pre-wrap;margin:6px 0 0;color:#3E4F46">${x.jawab}</p></details>
          ${x.alasan ? html`<p style="margin:8px 0 0"><b>Kurang:</b> ${x.alasan}</p>` : null}
          ${x.catatan ? html`<p style="margin:4px 0 0"><b>Keterangan:</b> ${x.catatan}</p>` : null}
          ${x.selesai && x.nilai === "turun" ? html`<p class="ai-catat" style="margin:8px 0 0">Sudah ditangani</p>` : null}
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          ${x.nilai === "turun" && !x.selesai ? html`<${Btn} kind="ghost" full=${false} icon="check" onClick=${() => selesai(x)}>Sudah ditangani</${Btn}>` : null}
          <${Btn} kind="ghost" full=${false} icon="trash" onClick=${() => setHapus(x)}>Hapus</${Btn}>
        </div></${Card}>`)}
    <${Confirm} open=${!!hapus} title="Hapus umpan balik ini?" text="Catatan ini akan hilang dari daftar." yes="Hapus" danger onYes=${async () => { const x = hapus; setHapus(null); if ((await del("umpanAI", x.id)) !== false) toast("Dihapus"); }} onNo=${() => setHapus(null)} />`;
}
