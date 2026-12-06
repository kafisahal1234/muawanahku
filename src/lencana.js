// v5.90 Lencana pencapaian santri — dihitung dari data hafalan (tanpa koleksi baru), bisa dibagikan sebagai gambar.
import { useState } from "preact/hooks";
import { html, Icon, Sheet, Btn } from "./ui.js";
import { all, toast } from "./store.js";
import * as L from "./logic.js";
import { APP_LOGO } from "./logo_app.js";

const JUZ = [[1, "Juz Pertama"], [3, "3 Juz"], [5, "5 Juz"], [10, "10 Juz"], [15, "15 Juz"], [20, "20 Juz"], [30, "Hafidz 30 Juz"]];
// hari setor berturut-turut (Sabtu & Ahad tidak memutus)
function istiqamah(sid) {
  const tg = [...new Set(all("setoran").filter(x => x.santri === sid && x.jenis === "ziyadah" && x.lulus && x.tanggal).map(x => x.tanggal))].sort();
  let best = 0, cur = 0, prev = null;
  tg.forEach(t => { if (prev) { let ok = true; const d = new Date(prev + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1);
      while (d.toISOString().slice(0, 10) < t) { const w = d.getUTCDay(); if (w !== 0 && w !== 6) { ok = false; break; } d.setUTCDate(d.getUTCDate() + 1); }
      cur = ok ? cur + 1 : 1; } else cur = 1; best = Math.max(best, cur); prev = t; });
  return best;
}
export function lencanaSantri(s) {
  const h = L.hafalan(s), juz = (h.selesai || []).length, tasmi = L.juzTasmiLulus(h).length, c = L.capaianJuz(s), ist = istiqamah(s.id);
  const setor = all("setoran").filter(x => x.santri === s.id && x.jenis === "ziyadah" && x.lulus).length, out = [];
  const iJuz = JUZ.findIndex(([n]) => juz < n);
  JUZ.forEach(([n, t], i) => { if (juz >= n) out.push({ id: "juz" + n, judul: t, ket: `Hafal ${n} juz Al-Qur'an`, ic: "award", warna: n >= 30 ? "emas" : "hijau", dapat: true });
    else if (i === iJuz) out.push({ id: "juz" + n, judul: t, ket: `Hafal ${n} juz Al-Qur'an`, ic: "award", warna: "hijau", dapat: false, prog: `${juz}/${n} juz` }); });
  out.push({ id: "tasmi", judul: "Tasmi' Perdana", ket: "Lulus ujian tasmi' satu juz penuh", ic: "star", warna: "tosca", dapat: tasmi >= 1, prog: tasmi ? "" : "Belum tasmi'" });
  out.push({ id: "target", judul: "Target Semester", ket: `Mencapai target ${c.target} juz semester ini`, ic: "target", warna: "emas", dapat: c.tercapai, prog: c.tercapai ? "" : `${c.pct}% dari target` });
  out.push({ id: "ist10", judul: "Istiqamah 10 Hari", ket: "Setor hafalan baru 10 hari belajar berturut-turut", ic: "repeat", warna: "biru", dapat: ist >= 10, prog: ist >= 10 ? "" : `Terbaik ${ist}/10 hari` });
  out.push({ id: "setor50", judul: "50 Setoran", ket: "50 kali setoran hafalan baru lulus", ic: "check", warna: "ungu", dapat: setor >= 50, prog: setor >= 50 ? "" : `${setor}/50 setoran` });
  return out;
}

function unduh(f) { const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const WR = { hijau: ["#16A34A", "#0B6B3E"], emas: ["#E0A21B", "#9A6406"], tosca: ["#14B8A6", "#0F766E"], biru: ["#3B82F6", "#1D4ED8"], ungu: ["#8B5CF6", "#6D28D9"] };

// gambar lencana untuk dibagikan (1080×1350)
async function gambarLencana(s, b) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d"), [w1, w2] = WR[b.warna] || WR.hijau;
  const lg = g.createLinearGradient(0, 0, 0, 1350); lg.addColorStop(0, "#0B5D3B"); lg.addColorStop(1, "#05301F"); g.fillStyle = lg; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = "rgba(232,190,90,.55)"; g.lineWidth = 6; g.strokeRect(48, 48, 984, 1254);
  try { const im = new Image(); im.src = APP_LOGO; await im.decode(); g.drawImage(im, 470, 100, 140, 140); } catch (e) { }
  g.textAlign = "center"; g.fillStyle = "#F3D58A"; g.font = "600 34px Inter, system-ui, sans-serif"; g.fillText("Kampung Qur'an Al Muawanah", 540, 300);
  // medali
  const r = g.createRadialGradient(540, 590, 30, 540, 590, 210); r.addColorStop(0, w1); r.addColorStop(1, w2); g.fillStyle = r; g.beginPath(); g.arc(540, 590, 210, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#F3D58A"; g.lineWidth = 14; g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(540, 590, 180, 0, Math.PI * 2); g.strokeStyle = "rgba(255,255,255,.5)"; g.stroke();
  g.fillStyle = "#fff"; const besar = b.judul.match(/^\d+/) ? b.judul.match(/^\d+/)[0] : b.id === "tasmi" ? "★" : b.id === "target" ? "✓" : b.id === "juz1" ? "1" : b.id === "juz30" ? "30" : "✓";
  g.font = "800 150px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillText(besar, 540, 600); g.textBaseline = "alphabetic";
  g.fillStyle = "#fff"; g.font = "800 72px Inter, system-ui, sans-serif"; g.fillText(b.judul, 540, 920);
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "500 38px Inter, system-ui, sans-serif"; g.fillText(b.ket, 540, 985);
  g.fillStyle = "#F3D58A"; g.font = "700 50px Inter, system-ui, sans-serif"; g.fillText(s.nama.length > 30 ? s.nama.slice(0, 29) + "…" : s.nama, 540, 1110);
  g.fillStyle = "rgba(255,255,255,.75)"; g.font = "500 34px Inter, system-ui, sans-serif"; g.fillText(`Kelas ${s.kelas} · Barakallahu fiik`, 540, 1165);
  g.fillStyle = "rgba(255,255,255,.55)"; g.font = "500 28px Inter, system-ui, sans-serif"; g.fillText("www.muawanahqu.com", 540, 1250);
  return new Promise(res => c.toBlob(res, "image/jpeg", .92));
}

export function LencanaAnanda({ s, judul = "Lencana pencapaian" }) {
  const [buka, setBuka] = useState(null), [sibuk, setSibuk] = useState(false);
  const l = lencanaSantri(s), n = l.filter(b => b.dapat).length;
  const bagikan = async b => {
    setSibuk(true);
    try { const f = new File([await gambarLencana(s, b)], `Lencana ${b.judul} - ${s.panggilan || s.nama.split(" ")[0]}.jpg`.replace(/[^\w .-]/g, ""), { type: "image/jpeg" }), teks = `Alhamdulillah, ${s.nama} meraih lencana "${b.judul}" — ${b.ket}. Barakallahu fiik 🤲\n\n— MuawanahQu · Kampung Qur'an Al Muawanah`;
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: teks });
      else { unduh(f); toast("Gambar lencana disimpan. Kirim lewat WhatsApp dari galeri."); }
    } catch (e) { if (e && e.name !== "AbortError") toast(e.message || "Gambar gagal dibuat.", "err"); }
    setSibuk(false);
  };
  return html`<section class="lcn" aria-label=${judul}>
    <div class="lcn-h"><b>${judul}</b><small>${n ? `${n} lencana diraih` : "Belum ada lencana — terus semangat!"}</small></div>
    <div class="lcn-grid">${l.map(b => html`<button type="button" key=${b.id} class=${"lcn-b " + (b.dapat ? "dapat " + b.warna : "kunci")} onClick=${() => setBuka(b)} aria-label=${b.judul + (b.dapat ? ", diraih" : ", belum diraih")}>
      <span class="lcn-m"><${Icon} n=${b.dapat ? b.ic : "lock"} s=${22} w=${2.4} /></span><b>${b.judul}</b><small>${b.dapat ? "Diraih" : b.prog}</small></button>`)}</div>
    <${Sheet} open=${!!buka} onClose=${() => setBuka(null)} title=${buka ? buka.judul : ""}>${buka ? html`<div class="lcn-detail">
      <span class=${"lcn-m besar " + (buka.dapat ? buka.warna : "kunci")}><${Icon} n=${buka.dapat ? buka.ic : "lock"} s=${40} w=${2.2} /></span>
      <p>${buka.ket}.</p><p class="lcn-st">${buka.dapat ? `Alhamdulillah, sudah diraih ${s.panggilan || s.nama.split(" ")[0]}.` : `Belum diraih · ${buka.prog}`}</p>
      ${buka.dapat ? html`<${Btn} icon="share" disabled=${sibuk} onClick=${() => bagikan(buka)}>${sibuk ? "Menyiapkan gambar…" : "Bagikan ke WhatsApp"}</${Btn}>` : null}</div>` : null}</${Sheet}>
  </section>`;
}
