// v9.32 Daftar Tamu (Admin): pengunjung tanpa akun yang sudah menulis nama & umur (mk_tamu, lihat tamu_id.js).
import { useState, useEffect } from "preact/hooks";
import { html, useApp, Icon, SubHeader, Kerangka, Confirm } from "./ui.js";
import { S, toast } from "./store.js";
import { dengarTerbaru, hapusDoc } from "./cloud.js";
import { waktuRelatif } from "./kabar.js";
import { unduhExcel } from "./excel.js";
import { GOL } from "./tamu_id.js";

const MAKS = 500, umur = k => (GOL.find(g => g[0] === k) || [, "?"])[1];
const lokal = () => { try { return JSON.parse(localStorage.getItem("mq:tamu-lokal") || "[]"); } catch (e) { return []; } }; // mode uji tanpa database
const tgl = t => new Date(Number(t) + 252e5).toISOString().slice(0, 10);
export function DaftarTamu() {
  useApp(); const [l, setL] = useState(null), [galat, setGalat] = useState(false), [q, setQ] = useState(""), [g, setG] = useState(""), [n, setN] = useState(60), [hapus, setHapus] = useState(null);
  useEffect(() => { if (!S.cloud) { setL(lokal()); return; } return dengarTerbaru("tamu", "terakhir", MAKS, (d, e) => { setGalat(!!e); setL(e ? [] : d || []); }); }, [S.cloud ? 1 : 0]);
  const semua = l || [], kini = Date.now(), cari = q.trim().toLowerCase(), ada = semua.filter(x => (!g || x.gol === g) && (!cari || `${x.nama} ${x.email || ""}`.toLowerCase().includes(cari)));
  const pekan = semua.filter(x => x.terakhir > kini - 7 * 864e5).length;
  return html`<${SubHeader} title="Daftar Tamu" sub=${l ? `${semua.length}${semua.length >= MAKS ? " terbaru" : ""} tamu, ${pekan} membuka 7 hari terakhir` : "Memuat…"} /><div class="wrap ul dt">
    ${l === null ? html`<${Kerangka} n=${4} />` : galat ? html`<p class="ul-kosong">Daftar belum bisa dibuka. Pastikan aturan database terbaru sudah di-Publish.</p>` : !semua.length ? html`<p class="ul-kosong">Belum ada tamu yang mengisi nama.</p>` : html`
      <div class="dt-u" role="group" aria-label="Saring umur">${[["", "Semua"], ...GOL].map(([k, t]) => html`<button type="button" key=${k} class=${g === k ? "on" : ""} aria-pressed=${g === k} onClick=${() => { setG(k); setN(60); }}><b>${k ? semua.filter(x => x.gol === k).length : semua.length}</b><span>${t}</span></button>`)}</div>
      <div class="dt-c"><input class="in" type="search" placeholder="Cari nama atau email" aria-label="Cari nama atau email" value=${q} onInput=${e => { setQ(e.target.value); setN(60); }} /><button type="button" onClick=${() => unduhExcel("Daftar tamu", [{ nama: "Tamu", kol: ["Nama", "Umur", "Email", "Pertama", "Terakhir"], rows: ada.map(x => [x.nama, umur(x.gol), x.email || "", tgl(x.ts), tgl(x.terakhir)]) }])}><${Icon} n="download" s=${18} />Excel</button></div>
      ${ada.length ? html`<div class="ul-d">${ada.slice(0, n).map(x => html`<div class="dt-b" key=${x.id}><div><b>${x.nama}</b><small>${umur(x.gol)}${x.email ? `, ${x.email}` : ""}</small></div><time>${waktuRelatif(x.terakhir)}</time><button type="button" aria-label=${"Hapus " + x.nama} onClick=${() => setHapus(x)}><${Icon} n="trash" s=${18} /></button></div>`)}</div>` : html`<p class="ul-kosong">Tidak ada yang cocok.</p>`}
      ${ada.length > n ? html`<button type="button" class="btn ghost full" onClick=${() => setN(n + 100)}>Tampilkan lagi</button>` : null}`}
    <${Confirm} open=${!!hapus} danger title="Hapus tamu ini?" text=${hapus ? `${hapus.nama} dihapus dari daftar. Bila membuka aplikasi lagi dari perangkat yang sama, namanya tercatat kembali.` : ""} yes="Hapus" onNo=${() => setHapus(null)} onYes=${async () => { const x = hapus; setHapus(null); try { await hapusDoc("tamu", x.id); if (!S.cloud) setL(semua.filter(y => y !== x)); toast("Sudah dihapus"); } catch (e) { toast("Belum bisa dihapus. Coba lagi.", "err"); } }} />
  </div>`;
}
