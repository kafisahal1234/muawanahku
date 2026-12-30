// v9.8 Penyimpanan HP (Akun, semua akun): ruang yang dipakai aplikasi di HP ini dan tombol hapus untuk berkas yang bisa diunduh lagi.
// Data pondok, input yang belum terkirim, dan berkas inti aplikasi TIDAK pernah disentuh di sini.
import { useEffect, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Confirm, Kerangka } from "./ui.js";
import { toast } from "./store.js";
import { bekalNyala, setBekal, useBekal } from "./bekal.js";
import { hitung, hapus, mb, ruang, siapkan, SUMBER_UNDUH, statusUnduh } from "./murottal_unduh.js";

const GAMBAR = ["mk-berkas-v1", "mk-gambar-v1"], BESAR = /\/(kitab|tafsir|ffmpeg|seg)\/[^/]+$|\/ihya\.[0-9a-f]+\.js$/;
const ukuran = async (c, kunci) => { let n = 0; for (const k of kunci) { const r = await c.match(k); if (!r) continue; n += Number(r.headers.get("content-length")) || (r.type === "opaque" ? 20000 : (await r.blob()).size); } return n; };
async function besarBerkas(aksi) { // berkas besar di simpanan aplikasi: kitab, tafsir, alat potong video & foto
  let n = 0; for (const nama of (await caches.keys()).filter(k => /^mk-v\d+$/.test(k))) { const c = await caches.open(nama), l = (await c.keys()).filter(r => BESAR.test(new URL(r.url).pathname)); if (aksi) for (const r of l) await c.delete(r); else n += await ukuran(c, l); } return n;
}
async function periksa() {
  const h = { gambar: 0, besar: 0, suara: 0, total: null };
  if (typeof caches !== "undefined") { try { for (const nama of GAMBAR) if (await caches.has(nama)) { const c = await caches.open(nama); h.gambar += await ukuran(c, await c.keys()); } h.besar = await besarBerkas(); } catch (e) { } }
  try { await siapkan(); Object.keys(SUMBER_UNDUH).forEach(q => (h.suara += hitung(q).b || 0)); } catch (e) { }
  h.total = await ruang(); return h;
}
const JENIS = [["gambar", "image", "Gambar", "Foto Kabar, sampul video, dan halaman buku yang pernah dibuka"], ["besar", "bookopen", "Kitab dan alat", "Teks kitab besar, tafsir, dan alat pengolah foto atau video"], ["suara", "volume", "Suara murottal", "Ayat yang diunduh untuk didengar tanpa internet"]];
export function PenyimpananHP() {
  useApp(); const bk = useBekal(), nyala = bekalNyala();
  const [h, setH] = useState(null), [ask, setAsk] = useState(null), [sibuk, setSibuk] = useState(false), muat = () => periksa().then(setH);
  useEffect(() => { muat(); }, []);
  const bersih = async k => {
    setAsk(null); if (k !== "gambar" && k !== "besar" && statusUnduh().jalan) return toast("Suara sedang diunduh. Tunggu selesai atau jeda dulu.", "err");
    setSibuk(true);
    try { if (k === "gambar" || k === "semua") for (const n of GAMBAR) await caches.delete(n); if (k === "besar" || k === "semua") { setBekal(false); await besarBerkas(true); } // jangan langsung diunduh lagi
      if (k === "suara" || k === "semua") for (const q of Object.keys(SUMBER_UNDUH)) if (hitung(q).n) await hapus(q);
      toast("Ruang HP sudah dikosongkan"); } catch (e) { toast("Belum bisa dihapus. Coba lagi.", "err"); }
    setSibuk(false); muat();
  };
  const jumlah = h ? h.gambar + h.besar + h.suara : 0;
  return html`<${SubHeader} title="Penyimpanan HP" sub="Hanya berlaku di HP ini" />
    <div class="wrap"><${Card}><button type="button" class="ph-bekal" role="switch" aria-checked=${nyala} onClick=${() => setBekal(!nyala)}><span><b>Siap tanpa internet</b><small>${!nyala ? "Mati. Bacaan disimpan hanya saat dibuka." : bk.penuh ? "Ruang HP hampir penuh, unduhan berhenti dulu." : bk.total && bk.selesai >= bk.total ? "Al-Qur'an, tafsir, kitab, dan dzikir sudah tersimpan semua." : bk.total ? `${Math.floor(bk.selesai / bk.total * 100)}% bacaan tersimpan, dilanjutkan sendiri saat ada internet.` : "Semua bacaan disimpan sendiri di belakang layar."} Suara murottal diunduh sendiri lewat Al-Qur'an.</small></span><i class=${"qr-tog" + (nyala ? " on" : "")} aria-hidden="true"><i></i></i></button></${Card}>
      ${!h ? html`<${Card}><${Kerangka} n=${4} /></${Card}>` : html`<${Card}>
      <div class="ph-atas"><b>${mb(jumlah)}</b><span>bisa dikosongkan${h.total && h.total.pakai > jumlah * 1.05 ? `, dari ${mb(h.total.pakai)} yang dipakai aplikasi` : ""}</span></div>
      <ul class="ph-l">${JENIS.map(([k, ic, t, s]) => html`<li key=${k}><${Icon} n=${ic} s=${20} /><span><b>${t}</b><small>${s}</small></span><em>${h[k] ? mb(h[k]) : "Kosong"}</em>
        <button type="button" class="icon-btn" aria-label=${"Hapus " + t.toLowerCase()} disabled=${!h[k] || sibuk} onClick=${() => setAsk(k)}><${Icon} n="trash" s=${18} /></button></li>`)}</ul>
      <div class="mt12"><${Btn} icon="trash" disabled=${!jumlah || sibuk} onClick=${() => setAsk("semua")}>${sibuk ? "Menghapus" : "Kosongkan semua"}</${Btn}></div>
      <p class="ph-ket">Data pondok dan catatan yang belum terkirim tidak ikut terhapus. Setelah kitab dikosongkan, "Siap tanpa internet" ikut dimatikan supaya tidak langsung terunduh lagi.</p></${Card}>
      ${h.suara ? html`<div class="mt12"><${Btn} kind="ghost" icon="volume" onClick=${() => nav.go("quranUnduh")}>Atur suara per juz</${Btn}></div>` : null}`}</div>
    <${Confirm} open=${!!ask} danger title=${ask === "semua" ? "Kosongkan semua?" : ask ? `Hapus ${JENIS.find(x => x[0] === ask)[2].toLowerCase()}?` : ""} text=${ask === "suara" || ask === "semua" ? "Suara murottal yang dihapus harus diunduh lagi agar bisa didengar tanpa internet." : "Akan diunduh lagi saat dibuka dan membutuhkan internet."} yes="Hapus" onYes=${() => bersih(ask)} onNo=${() => setAsk(null)} />`;
}
