// v8.97 Piagam tasmi' & khatam (saran 13): A4 berkop pondok, tanda tangan & stempel Mudir, siap cetak.
// Isi hanya dari catatan tasmi' yang lulus; tidak ada data baru yang disimpan.
import { useState, useEffect } from "preact/hooks";
import { html, useApp, SubHeader, Btn, Empty, Card } from "./ui.js";
import { all } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { suratDoc, siapSurat, tglPanjang } from "./surat.js";
import { siapkanStempel, stempelImg } from "./stempel.js";
import { unduhPdf, htmlKePdf } from "./pdf.js";

const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const polos = n => String(n || "").replace(/^Ust(adz|\.)?\s*\.?\s*/i, "");
export const tasmiLulus = (sid, juz) => [...all("setoran"), ...L.prestasiLama()].filter(r => r.santri === sid && r.jenis === "tasmi" && r.lulus && (juz == null || r.juz === juz)).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
const GAYA = `<style>.pi{text-align:center;padding-top:6mm}.pi h1{font-size:27pt;letter-spacing:.06em;color:#0F5B3E;margin:0}.pi .sj{font-size:11.5pt;font-weight:600;color:#9A6510;margin-top:1mm}
.pi .gr{width:44mm;height:.7mm;background:#D9A441;margin:5mm auto 7mm;border-radius:1mm}.pi p{text-align:center;font-size:11.5pt;margin:0 auto 3mm;max-width:150mm;line-height:1.6}
.pi .nm{font-size:23pt;font-weight:800;line-height:1.2;color:#18191F;margin:3mm 0 1mm}.pi .id{font-size:10.5pt;color:#3B4552;margin-bottom:8mm}
.pi .jz{display:inline-block;border:.6mm solid #D9A441;border-radius:4mm;padding:4mm 14mm;margin:3mm 0 7mm}.pi .jz b{display:block;font-size:30pt;font-weight:800;line-height:1.1;color:#0F5B3E}.pi .jz span{font-size:11pt;font-weight:600;color:#3B4552}
.pi .kt2{display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-top:9mm;font-size:10.5pt}.pi .kt2 .sp{height:24mm;position:relative;display:flex;align-items:center;justify-content:center}.pi .kt2 .sp img{max-height:21mm;max-width:52mm}
.pi .kt2 .sp img.stempel{position:absolute;width:34mm;height:22.6mm;max-width:none;max-height:none;left:50%;top:50%;margin:-12mm 0 0 -32mm;z-index:2}.pi .kt2 u{font-weight:700;text-underline-offset:1mm}</style>`;
export function piagamHtml(s, r) {
  const khatam = !r.juz, p = L.predikat(r.nilai), md = L.mudirUntuk(L.pondokOfSantri(s)) || {}, a = r.ttd || {};
  const bin = s.ayah ? `bin ${esc(s.ayah)}, ` : "";
  return suratDoc("Piagam " + s.nama, [`${GAYA}<div class="pi"><h1>PIAGAM</h1><div class="sj">${khatam ? "Khatam Hafalan Al-Qur'an" : "Kelulusan Tasmi' Al-Qur'an"}</div><div class="gr"></div>
    <p>Kampung Qur'an Al Muawanah memberikan piagam ini kepada</p><div class="nm">${esc(s.nama)}</div><div class="id">${bin}Kelas ${esc(s.kelas)}${s.nis ? `, NIS ${esc(s.nis)}` : ""}</div>
    <p>${khatam ? "yang telah menyelesaikan hafalan Al-Qur'an sebanyak" : "yang telah dinyatakan lulus tasmi' hafalan Al-Qur'an"}</p>
    <div class="jz"><b>${khatam ? "30 Juz" : "Juz " + r.juz}</b><span>${khatam || r.nilai == null ? "Alhamdulillah" : `Predikat ${p.h} (${p.t})`}</span></div>
    <p>Semoga Allah menjaga hafalannya, memuliakan akhlaknya, dan menjadikan Al-Qur'an penolong baginya dan kedua orang tuanya.</p>
    <div class="kt2"><div>${a.penguji ? `<br>Penguji<div class="sp">${a.imgPenguji ? `<img src="${a.imgPenguji}" alt="">` : ""}</div><u>${esc(polos(a.penguji))}</u>` : ""}</div>
      <div>Metro, ${tglPanjang(r.tanggal, false)}<br>Mudir<div class="sp">${md.id && L.ttdOf(md.id) ? `<img src="${L.ttdOf(md.id)}" alt="">` : ""}${stempelImg("stempel")}</div><u>${esc(polos(md.nama))}</u></div></div></div>`]);
}
export function Piagam({ sid, juz, khatam }) {
  useApp();
  const s = L.santriById(sid), [, siap] = useState(0), [w, setW] = useState(innerWidth);
  useEffect(() => { let on = true; const r = () => setW(innerWidth); addEventListener("resize", r); Promise.all([siapSurat(), siapkanStempel()]).then(() => on && siap(1), () => { }); return () => { on = false; removeEventListener("resize", r); }; }, []);
  const t = s && (khatam ? tasmiLulus(sid)[0] : tasmiLulus(sid, juz)[0]);
  if (!me() || !t || (khatam && !L.hafalan(s).khatam)) return html`<${SubHeader} title="Piagam" /><div class="wrap"><${Card}><${Empty} t="Piagam tersedia setelah santri lulus tasmi'." /></${Card}></div>`;
  const pg = L.staffById(t.guru), nama = t.penguji || (pg && pg.nama), ust = L.STAFF.find(x => x.pendek === nama || x.nama === nama);
  const isi = piagamHtml(s, { juz: khatam ? null : t.juz, nilai: t.nilai, tanggal: t.tanggal, ttd: { penguji: (ust || {}).nama || nama, imgPenguji: ust ? L.ttdOf(ust.id) : null } });
  const kotak = Math.min(w >= 1024 ? 640 : w, 840) - 32, k = Math.min(1, kotak / 794), berkas = `Piagam ${khatam ? "Khatam" : "Tasmi Juz " + t.juz} - ${s.nama}`;
  return html`<${SubHeader} title=${khatam ? "Piagam khatam" : "Piagam tasmi' Juz " + t.juz} sub=${s.nama} />
    <div class="wrap"><div class="surat-prev" style=${`width:${794 * k}px;height:${1123 * k}px`}><iframe title="Pratinjau piagam" srcdoc=${isi} style=${`width:794px;height:1123px;transform:scale(${k});transform-origin:0 0`}></iframe></div>
      <div class="sticky-act"><${Btn} icon="download" onClick=${() => unduhPdf(berkas, () => htmlKePdf(isi, ".pg"))}>Unduh piagam (PDF)</${Btn}></div></div>`;
}
