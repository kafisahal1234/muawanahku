// v6.5 Ringkasan bulanan untuk wali (keputusan pengguna: A + B)
// A: tanggal 1 wali mendapat notifikasi + kartu ringkasan bulan lalu di Beranda (bisa dibagikan ke WA sebagai gambar/teks).
// B: musyrif membuka "Kirim ringkasan ke wali" → daftar santri asramanya, tiap baris membuka WA wali dengan pesan siap kirim.
// Isi sederhana seperti rekap wali (hafalan, kehadiran, ibadah & adab, izin) — tanpa rincian.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, Empty, SubHeader, Btn } from "./ui.js";
import { toast } from "./store.js";
import * as L from "./logic.js";
import * as WA from "./s_wa.js";
import { ringkasRekapWali } from "./s_rekap.js";
import { me } from "./common.js";
import { unduhLaporanAnanda } from "./laporan_ananda.js";
import { APP_LOGO } from "./logo_app.js";

const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
// tanggal 1 bulan lalu (WIB) dan rentang rekapnya
export function bulanLalu() { const t = L.parseYmd(L.today()), d = new Date(t.getFullYear(), t.getMonth() - 1, 1); return L.ymd(d); }
export const namaBulan = ref => { const d = L.parseYmd(ref); return `${BLN[d.getMonth()]} ${d.getFullYear()}`; };
export function ringkasBulan(s, ref = bulanLalu()) { return { ref, bulan: namaBulan(ref), ...ringkasRekapWali(s, L.periodeRange("bulanan", ref)) }; }

const kunciLihat = sid => "mq:ringkas-lihat:" + sid;
const baca = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

// ---------- A. Kartu di Beranda wali (tanggal 1–10, sampai dibuka) ----------
export function KartuRingkasWali({ s }) {
  const hari = Number(L.today().slice(8, 10)), ref = bulanLalu();
  if (hari > 10 || baca(kunciLihat(s.id), "") === ref.slice(0, 7)) return null;
  const r = ringkasBulan(s, ref); if (r.kosong) return null;
  return html`<button type="button" class="rb-kartu" onClick=${() => nav.go("ringkasBulan")}>
    <span class="rb-k-ic"><${Icon} n="chart" s=${20} /></span>
    <span class="rb-k-t"><small>Ringkasan ${r.bulan}</small><b>Perkembangan ${r.nama} bulan lalu sudah siap</b></span><${Icon} n="right" s=${18} /></button>`;
}

// gambar ringkasan untuk dibagikan (1080×1350, gaya lencana)
async function gambarRingkas(s, r) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d");
  const lg = g.createLinearGradient(0, 0, 0, 1350); lg.addColorStop(0, "#0B5D3B"); lg.addColorStop(1, "#05301F"); g.fillStyle = lg; g.fillRect(0, 0, 1080, 1350);
  try { const im = new Image(); im.src = APP_LOGO; await im.decode(); g.drawImage(im, 90, 96, 96, 96); } catch (e) { }
  g.textAlign = "left"; g.fillStyle = "#F3D58A"; g.font = "600 30px Inter, system-ui, sans-serif"; g.fillText("Kampung Qur'an Al Muawanah", 210, 136);
  g.fillStyle = "rgba(255,255,255,.75)"; g.font = "500 28px Inter, system-ui, sans-serif"; g.fillText("Ringkasan perkembangan " + r.bulan, 210, 178);
  g.fillStyle = "#fff"; g.font = "800 64px Inter, system-ui, sans-serif"; g.fillText(s.nama.length > 26 ? s.nama.slice(0, 25) + "…" : s.nama, 90, 320);
  g.fillStyle = "rgba(255,255,255,.75)"; g.font = "500 32px Inter, system-ui, sans-serif"; g.fillText(`Kelas ${s.kelas} · Pondok ${L.pondokOfSantri(s)}`, 90, 372);
  // baris isi: kartu putih
  let y = 440;
  r.baris.forEach(([, t, isi, ket]) => {
    g.fillStyle = "rgba(255,255,255,.96)"; const h = ket ? 150 : 124; g.beginPath(); g.roundRect ? g.roundRect(90, y, 900, h, 26) : g.rect(90, y, 900, h); g.fill();
    g.fillStyle = "#5B6F64"; g.font = "600 28px Inter, system-ui, sans-serif"; g.fillText(t, 130, y + 50);
    g.fillStyle = "#0B3B26"; g.font = "800 40px Inter, system-ui, sans-serif"; g.fillText(isi.length > 34 ? isi.slice(0, 33) + "…" : isi, 130, y + 100);
    if (ket) { g.fillStyle = "#6B7F74"; g.font = "500 25px Inter, system-ui, sans-serif"; g.fillText(ket.length > 60 ? ket.slice(0, 59) + "…" : ket, 130, y + 136); }
    y += h + 22;
  });
  g.fillStyle = "#F3D58A"; g.font = "600 32px Inter, system-ui, sans-serif"; const v = r.v.t; g.fillText(v.length > 52 ? v.slice(0, 51) + "…" : v, 90, y + 50);
  g.fillStyle = "rgba(255,255,255,.55)"; g.font = "500 26px Inter, system-ui, sans-serif"; g.fillText("MuawanahQu · www.muawanahqu.com", 90, 1270);
  return new Promise(res => c.toBlob(res, "image/jpeg", .92));
}
function unduh(f) { const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const teksWali = (s, r) => `Ringkasan perkembangan ${s.nama} bulan ${r.bulan}:\n\n${r.baris.map(([, t, isi]) => `• ${t}: ${isi}`).join("\n")}\n\n${r.v.t}\n\n— MuawanahQu · Kampung Qur'an Al Muawanah`;

// ---------- A. Layar ringkasan (wali) ----------
export function RingkasBulan({ bulanRef }) {
  useApp();
  const s = nav.user && nav.user.kind === "wali" ? L.santriById(nav.user.id) : null, [sibuk, setSibuk] = useState(false);
  const [ref, setRef] = useState(bulanRef || bulanLalu());
  if (!s) return html`<${SubHeader} title="Ringkasan bulanan" /><div class="wrap"><${Card}><${Empty} t="Khusus akun wali santri." icon="chart" /></${Card}></div>`;
  if (ref === bulanLalu()) simpan(kunciLihat(s.id), ref.slice(0, 7));
  const r = ringkasBulan(s, ref), kini = L.today().slice(0, 8) + "01";
  const bagiGambar = async () => {
    setSibuk(true);
    try { const f = new File([await gambarRingkas(s, r)], `Ringkasan ${r.bulan} - ${r.nama}.jpg`.replace(/[^\w .-]/g, ""), { type: "image/jpeg" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: teksWali(s, r) });
      else { unduh(f); toast("Gambar ringkasan disimpan. Kirim lewat WhatsApp dari galeri."); }
    } catch (e) { if (e && e.name !== "AbortError") toast(e.message || "Gambar gagal dibuat.", "err"); }
    setSibuk(false);
  };
  const bagiTeks = () => window.open("https://wa.me/?text=" + encodeURIComponent(teksWali(s, r)), "_blank", "noopener");
  return html`<${SubHeader} title="Ringkasan bulanan" sub=${s.nama} />
    <div class="wrap wl-wrap wr-wrap">
      <div class="rb-seg" role="group" aria-label="Pilih bulan"><button type="button" class=${ref !== kini ? "on" : ""} onClick=${() => setRef(bulanLalu())}>${namaBulan(bulanLalu())}</button><button type="button" class=${ref === kini ? "on" : ""} onClick=${() => setRef(kini)}>Bulan ini</button></div>
      <p class=${"evx-vonis " + r.v.nada}><${Icon} n=${r.v.nada === "hijau" ? "check" : "chat"} s=${18} /><span>${r.v.t}</span></p>
      <div class="wr-list">${r.baris.map(([ic, t, isi, ket]) => html`<div class="wr-row"><span class="wr-ic"><${Icon} n=${ic} s=${20} /></span><span class="wr-t"><small>${t}</small><b>${isi}</b>${ket ? html`<em>${ket}</em>` : null}</span></div>`)}</div>
      ${r.catatan ? html`<p class="wr-cat"><${Icon} n="chat" s=${16} /> Ada catatan dari pengasuhan pada bulan ini. Silakan tanyakan langsung kepada wali asrama agar penjelasannya lengkap.</p>` : null}
      <div class="rb-aksi"><${Btn} disabled=${r.kosong} icon="download" onClick=${() => unduhLaporanAnanda([s], ref)}>Unduh laporan PDF</${Btn}>
        <${Btn} kind="ghost" disabled=${sibuk || r.kosong} onClick=${bagiGambar}><${Icon} n="image" s=${18} /> ${sibuk ? "Membuat gambar…" : "Bagikan gambar"}</${Btn}>
        <${Btn} kind="ghost" disabled=${r.kosong} onClick=${bagiTeks}><${Icon} n="send" s=${18} /> Kirim teks ke WhatsApp</${Btn}></div>
      <button type="button" class="wr-tanya" onClick=${() => nav.go("kontakUstadz")}><${Icon} n="chat" s=${20} /><span><b>Tanya ustadz</b><small>Penjelasan lengkap perkembangan ${r.nama}</small></span><${Icon} n="right" s=${18} /></button>
      <p class="fab-note">Ringkasan terbit tiap tanggal 1 untuk bulan sebelumnya. Nilai UTS, UAS, dan rapor dibagikan saat pembagian rapor.</p></div>`;
}

// ---------- B. Kirim ringkasan ke wali (musyrif) ----------
export function KirimRingkas() {
  useApp();
  const m = me(), a = L.asramaOf(m.id), ref = bulanLalu(), bulan = namaBulan(ref), kunci = `mq:ringkas-kirim:${m.id}:${ref.slice(0, 7)}`;
  const [kirim, setKirim] = useState(() => baca(kunci, []));
  if (!a) return html`<${SubHeader} title="Kirim ringkasan ke wali" /><div class="wrap"><${Card}><${Empty} t="Akun ini belum memegang asrama." icon="moon" /></${Card}></div>`;
  const list = L.santriAsrama(a.id), n = list.filter(s => kirim.includes(s.id)).length;
  const kirimKe = s => { const r = ringkasBulan(s, ref); WA.bukaWaWali(s.hpWali, WA.pesan.ringkasBulan(s, bulan, r)); if (!WA.adaWa(s)) return; const b = [...new Set([...kirim, s.id])]; setKirim(b); simpan(kunci, b); };
  return html`<${SubHeader} title="Kirim ringkasan ke wali" sub=${`Asrama ${a.nama} · ${bulan}`} />
    <div class="wrap">
      <p class="rb-info">Ketuk <b>Kirim</b> untuk membuka WhatsApp wali dengan pesan ringkasan ${bulan} yang sudah tersusun. Periksa dulu, lalu kirim dari WhatsApp. Wali juga bisa melihat ringkasan ini di aplikasi.</p>
      <div class="rb-prog"><b>${n} dari ${list.length}</b> wali sudah dikirimi<i style=${`--p:${list.length ? n / list.length : 0}`}></i></div>
      <${Btn} kind="ghost" icon="download" disabled=${!list.some(s => !ringkasBulan(s, ref).kosong)} onClick=${() => unduhLaporanAnanda(list.filter(s => !ringkasBulan(s, ref).kosong), ref, `Laporan ${bulan} Asrama ${a.nama}`)}>Unduh laporan PDF satu asrama</${Btn}>
      <${Card}>${list.length ? html`<div class="rb-list">${list.map(s => { const r = ringkasBulan(s, ref), sudah = kirim.includes(s.id), ada = WA.adaWa(s);
        return html`<div class="rb-row" key=${s.id}><span class=${"rb-dot " + r.v.nada} aria-hidden="true"></span>
          <span class="rb-t"><b>${s.nama}</b><small>${r.kosong ? "Belum ada catatan bulan ini" : r.baris[0][2]}${ada ? "" : " · No. WA wali belum diisi"}</small></span>
          <button type="button" class="rb-pdf" aria-label=${"Unduh laporan PDF " + s.nama} disabled=${r.kosong} onClick=${() => unduhLaporanAnanda([s], ref)}><${Icon} n="file" s=${18} /></button>
          <button type="button" class=${"rb-kirim" + (sudah ? " sudah" : "")} disabled=${!ada} onClick=${() => kirimKe(s)}>${sudah ? html`<${Icon} n="check" s=${16} /> Terkirim` : "Kirim"}</button></div>`; })}</div>` : html`<${Empty} t="Belum ada santri di asrama ini." icon="users" />`}</${Card}>
      <p class="fab-note">Tanda "Terkirim" hanya tersimpan di HP ini dan mulai dari nol tiap bulan.</p></div>`;
}
