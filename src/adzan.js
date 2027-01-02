// Suara adzan pondok (keputusan pemilik 31 Des 2026): kosong sampai Admin memilih rekamannya, lalu berlaku untuk semua akun dan tamu.
// Rekamannya satu untuk semua; tiap orang hanya memilih mati, notifikasi biasa, atau adzan untuk tiap waktu (src/sholat_atur.js, v29.10).
// Rekamannya dua berkas di Cloud Storage dengan alamat tetap: adzan/subuh dan adzan/biasa (storage.rules: dibaca siapa saja, diganti Akun Server saja).
// Tanpa dokumen database: ada tidaknya dibaca dari keterangan berkasnya, sekali tiap aplikasi dibuka. Aplikasi HP memakai berkas yang sama (flutter_app/lib/adzan.dart).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, useApp, Icon, Card, SubHeader, Btn, Empty, Field, Confirm, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { me, kelolaKonten } from "./common.js";
import { ALAMAT_STORAGE, FIREBASE_CONFIG, unggahBesar, hapusJalur } from "./cloud.js";

export const JENIS_ADZAN = [["biasa", "Adzan", "Zuhur, Ashar, Maghrib, dan Isya"], ["subuh", "Adzan Subuh", "Dengan bacaan ash-shalatu khairum minan naum"]];
const MAKS = 6 * 1024 * 1024, SIMPAN = "mq:adzan-pondok", CONTOH = "mq:adzan-contoh";
const CONTOH_SAJA = typeof location === "undefined" || location.protocol === "file:" || /^(localhost|127\.)/.test(location.hostname); // data contoh dan uji: disimpan di HP itu saja
const baca = k => { try { return JSON.parse(localStorage.getItem(k) || "null") || {}; } catch (e) { return {}; } }, tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const alamat = j => `${ALAMAT_STORAGE}${FIREBASE_CONFIG.storageBucket}/o/adzan%2F${j}`;
let kini = baca(SIMPAN), dimuat = null; const dengar = new Set();
const pasang = v => { kini = v; tulis(SIMPAN, v); dengar.forEach(f => f({})); };
// { biasa?: { url, nama, ukuran }, subuh?: … }
export const adzanPondok = () => (CONTOH_SAJA ? baca(CONTOH) : kini);
export function muatAdzan(ulang) {
  if (CONTOH_SAJA) { dengar.forEach(f => f({})); return Promise.resolve(baca(CONTOH)); }
  if (dimuat && !ulang) return dimuat;
  return (dimuat = Promise.all(JENIS_ADZAN.map(async ([j]) => { const r = await fetch(alamat(j), { cache: "no-store" }); if (r.status === 404 || r.status === 403) return [j, null]; if (!r.ok) throw new Error("http " + r.status);
    const d = await r.json(); return [j, { url: `${alamat(j)}?alt=media&v=${d.generation}`, nama: decodeURIComponent((d.metadata || {}).nama || ""), ukuran: Number(d.size) || 0 }]; }))
    .then(l => { pasang(Object.fromEntries(l.filter(x => x[1]))); return kini; }).catch(() => { dimuat = null; return kini; })); // tanpa internet: yang terakhir diketahui
}
export function useAdzan() { const [, setN] = useState({}); useEffect(() => { dengar.add(setN); muatAdzan(); return () => dengar.delete(setN); }, []); return adzanPondok(); }

// ---------- pemutar (satu untuk seluruh aplikasi) ----------
let audio = null;
export function hentikanAdzan() { try { audio && audio.pause(); } catch (e) { } audio = null; }
export const rekamanUntuk = k => adzanPondok()[k === "Subuh" ? "subuh" : "biasa"] || null;
export function putarAdzan(k, selesai, gagal) {
  const r = rekamanUntuk(k); if (!r) return false;
  hentikanAdzan(); const a = audio = new Audio(r.url); a.onended = () => selesai && selesai();
  a.play().catch(() => { if (audio === a) { audio = null; gagal && gagal(); } selesai && selesai(); }); return true;
}
export function DengarAdzan() {
  const ada = useAdzan(), [main, setMain] = useState(""); useEffect(() => hentikanAdzan, []);
  const tombol = JENIS_ADZAN.filter(([j]) => ada[j]); if (!tombol.length) return null;
  const tekan = j => { if (main) { hentikanAdzan(); return setMain(""); } setMain(j); putarAdzan(j === "subuh" ? "Subuh" : "Zuhur", () => setMain(""), () => toast("Rekaman belum bisa diputar. Periksa internet.", "err")); };
  return html`<div class="btn-row shj-dengar">${main ? html`<${Btn} kind="ghost" onClick=${() => tekan(main)}>Hentikan adzan</${Btn}>` : tombol.map(([j, t]) => html`<${Btn} kind="ghost" key=${j} onClick=${() => tekan(j)}>Dengar ${t.toLowerCase().replace("subuh", "Subuh")}</${Btn}>`)}</div>`;
}

// ---------- Admin: Data Master → Suara Adzan ----------
const jenisSuara = f => (/\.mp3$/i.test(f.name) || f.type === "audio/mpeg" ? "audio/mpeg" : /\.(m4a|mp4|aac)$/i.test(f.name) || /^audio\/(mp4|x-m4a|aac)$/.test(f.type) ? "audio/mp4" : "");
const mb = n => (n / 1048576).toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " MB";
const jadiData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
export function AturAdzan() {
  useApp();
  const ada = useAdzan(), [pilih, setPilih] = useState(null), [nama, setNama] = useState(""), [maju, setMaju] = useState(-1), [hapus, setHapus] = useState(""), berkas = useRef(null), untuk = useRef("");
  if (!kelolaKonten()) return html`<${SubHeader} title="Suara adzan" /><div class="wrap"><${Card}><${Empty} t="Hanya untuk Akun Server." icon="lock" /></${Card}></div>`;
  const buka = j => { untuk.current = j; berkas.current.value = ""; berkas.current.click(); };
  const terima = e => { const f = e.target.files && e.target.files[0]; if (!f) return; const jenis = jenisSuara(f);
    if (!jenis) return toast("Pilih rekaman berformat MP3 atau M4A.", "err"); if (f.size > MAKS) return toast("Rekamannya terlalu besar. Paling besar 6 MB.", "err");
    setNama(""); setPilih({ j: untuk.current, f, jenis, url: URL.createObjectURL(f) }); };
  const tutup = () => { if (maju >= 0) return; if (pilih) URL.revokeObjectURL(pilih.url); setPilih(null); };
  const simpan = async () => { const { j, f, jenis } = pilih, n = nama.trim().slice(0, 60); setMaju(0);
    try {
      if (!CONTOH_SAJA) await unggahBesar(`adzan/${j}`, f, jenis, setMaju, { nama: encodeURIComponent(n), oleh: me().id });
      else tulis(CONTOH, { ...baca(CONTOH), [j]: { url: await jadiData(f), nama: n, ukuran: f.size } });
      await muatAdzan(true); URL.revokeObjectURL(pilih.url); setPilih(null); toast("Suara adzan dipasang untuk semua akun");
    } catch (e) { toast(e && e.code === "storage/unauthorized" ? "Belum bisa disimpan. Suara adzan hanya bisa dipasang dari Akun Server." : "Belum tersimpan. Periksa internet lalu coba lagi.", "err"); }
    setMaju(-1); };
  const lepas = async j => { setHapus(""); try { if (!CONTOH_SAJA) await hapusJalur(`adzan/${j}`); else { const { [j]: _, ...sisa } = baca(CONTOH); tulis(CONTOH, sisa); } hentikanAdzan(); await muatAdzan(true); toast("Suara adzan dikosongkan"); } catch (e) { toast("Belum terhapus. Periksa internet lalu coba lagi.", "err"); } };
  return html`<${SubHeader} title="Suara adzan" sub="Berlaku untuk semua akun dan tamu" />
    <div class="wrap adzan-atur"><input ref=${berkas} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a" hidden onChange=${terima} />
    ${JENIS_ADZAN.map(([j, t, ket]) => html`<${Card} title=${t} key=${j}><p class="small muted">${ket}</p>
      ${ada[j] ? html`<div class="kv"><span>Muadzin</span><b>${ada[j].nama || "Belum ditulis"}</b></div><div class="kv"><span>Ukuran</span><b>${mb(ada[j].ukuran)}</b></div>
        <div class="btn-row mt12"><${Btn} kind="ghost" icon="upload" onClick=${() => buka(j)}>Ganti</${Btn}><${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(j)}>Kosongkan</${Btn}></div>`
      : html`<p class="mt8">Belum ada rekaman. Saat masuk waktu hanya ada pengingat biasa.</p><${Btn} icon="upload" onClick=${() => buka(j)}>Pilih rekaman</${Btn}>`}</${Card}>`)}
    <${DengarAdzan} />
    <${Card}><p class="small">Rekaman ini tersebar ke semua orang yang memakai aplikasi, jadi pilih yang memang boleh disebarkan. Paling aman rekaman ustadz pondok sendiri.</p>
      <p class="small mt8">Di aplikasi HP adzan berbunyi walau aplikasinya ditutup. Di web, selama aplikasinya terbuka. Yang tidak ingin mendengar bisa mengaturnya di Jadwal Sholat, Notifikasi waktu sholat.</p></${Card}></div>
    <${Sheet} open=${!!pilih} onClose=${tutup} title=${pilih ? (JENIS_ADZAN.find(x => x[0] === pilih.j) || [])[1] : ""}>${pilih ? html`<audio controls src=${pilih.url} style="width:100%"></audio>
      <p class="small muted mt8">${pilih.f.name} · ${mb(pilih.f.size)}</p>
      <${Field} label="Nama muadzin"><input class="in" maxlength="60" value=${nama} onInput=${e => setNama(e.target.value)} placeholder="Misalnya Ustadz pondok" /></${Field}>
      <${Btn} disabled=${maju >= 0 || !nama.trim()} onClick=${simpan}>${maju >= 0 ? `Menyimpan ${Math.round(maju * 100)}%` : "Pakai untuk semua akun"}</${Btn}>` : null}</${Sheet}>
    <${Confirm} open=${!!hapus} danger title="Kosongkan suara adzan ini?" text="Semua akun kembali memakai pengingat biasa." yes="Kosongkan" onNo=${() => setHapus("")} onYes=${() => lepas(hapus)} />`;
}
