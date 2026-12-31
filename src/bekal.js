// v24.7 Bekal tanpa sinyal (permintaan pemilik 30 Des 2026): semua bacaan diunduh sendiri di belakang layar, tanpa membuka menunya satu per satu.
// Murottal TIDAK ikut (berat, diunduh sendiri oleh pengguna). Data pondok sudah disimpan pendengar database (store.js) menurut hak akun.
// Satu berkas sekali jalan, yang paling sering dibuka lebih dulu; badan berkas dibuang per potong supaya HP ber-RAM kecil tidak berat. Yang sudah tersimpan dilewati.
import { useEffect, useState } from "preact/hooks";
import { daftarPaket } from "./paket.js";
import { bahasa } from "./i18n.js";
import { KITAB_TEKS } from "./kitab_teks.js";

const KUNCI = "mq:bekal", A = f => f + "?v=" + __ASETV__;
export const bekalNyala = () => { try { return localStorage.getItem(KUNCI) !== "0"; } catch (e) { return true; } };
export function setBekal(ya) { try { ya ? localStorage.removeItem(KUNCI) : localStorage.setItem(KUNCI, "0"); } catch (e) { } if (ya) mulaiBekal(0); kabari(); }
const bisa = () => "serviceWorker" in navigator && typeof caches !== "undefined";
const status = { selesai: 0, total: 0, jalan: false, penuh: false };
const kabari = () => { try { dispatchEvent(new Event("mq-bekal")); } catch (e) { } };
/** daftar alamat, sama persis dengan yang diminta layarnya (alamat bertanda versi: berubah hanya bila isinya berubah) */
export function daftarBekal() {
  const pk = daftarPaket().filter(f => !/^kamus/.test(f) || bahasa() !== "id"), berat = f => /^(ihya|hadits)\./.test(f) ? 1 : 0;
  return [
    ...["arab.json", "baris.json", "lpmq.woff2", "terjemah.json", "catatan.json"].map(f => A("quran/" + f)), A("dzikir/dzikir.json"), A("dzikir/kitab.json"),
    ...pk.sort((a, b) => berat(a) - berat(b)), "vendor/pdfkit.js", "vendor/docxkit.js",
    ...Array.from({ length: 114 }, (_, i) => A(`tafsir/${i + 1}.json`)),
    ...Object.entries(KITAB_TEKS).sort((a, b) => a[1].mb - b[1].mb).map(([k, x]) => alamatKitab(k, x)),
  ];
}
export const alamatKitab = (k, x) => `kitab/${k}.json?v=${x.v}`;
const hemat = () => { const c = navigator.connection || {}; return navigator.onLine === false || c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ""); };
const ruangCukup = async () => { try { const e = await navigator.storage.estimate(); return !e.quota || e.quota - e.usage > 150e6; } catch (e) { return true; } };
const tunggu = ms => new Promise(r => setTimeout(r, ms));
// v26.3 unduhan mengalah: berkas berikutnya baru diambil sesudah layar tidak disentuh atau digulir 3 detik, supaya aplikasi tetap lancar saat dipakai
let sentuh = 0; const SEPI = 3000, sepi = async () => { while (document.hidden || Date.now() - sentuh < SEPI) await tunggu(document.hidden ? 3000 : 700); };
async function ambilBuang(u) { // service worker yang menyimpannya; di sini hanya ditunggu sampai habis
  const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status);
  if (!r.body || !r.body.getReader) { await r.arrayBuffer(); return; } const b = r.body.getReader(); while (!(await b.read()).done);
}
export async function periksaBekal() { if (!bisa()) return status; const l = daftarBekal(); let n = 0; for (const u of l) if (await caches.match(u)) n++; Object.assign(status, { selesai: n, total: l.length }); kabari(); return status; }
let ulang = 0;
export async function mulaiBekal(jeda = 900) {
  if (status.jalan || !bisa() || !bekalNyala()) return; status.jalan = true; status.penuh = false; clearTimeout(ulang);
  try {
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true })), tunggu(8000)]);
    if (!navigator.serviceWorker.controller) return;
    const l = daftarBekal(); await periksaBekal(); if (status.selesai === l.length) return;
    let gagal = 0;
    for (const u of l) {
      if (!bekalNyala() || hemat()) break; if (await caches.match(u)) continue;
      await sepi(); if (hemat()) break; // dilanjutkan saat aplikasi terlihat lagi dan sedang tidak dipakai
      if (!(await ruangCukup())) { status.penuh = true; break; }
      try { await ambilBuang(u); status.selesai++; kabari(); gagal = 0; } catch (e) { if (++gagal > 3) break; }
      await tunggu(jeda);
    }
    await tunggu(400); await periksaBekal();
  } catch (e) { } finally {
    status.jalan = false; kabari(); if (bekalNyala() && !status.penuh && status.total && status.selesai < status.total) ulang = setTimeout(mulaiBekal, 5 * 60000);
  }
}
export function pasangBekal() {
  if (!bisa() || location.protocol !== "https:" && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  ["touchstart", "touchmove", "wheel", "keydown", "pointerdown"].forEach(e => addEventListener(e, () => { sentuh = Date.now(); }, { passive: true, capture: true }));
  setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 0)))(() => mulaiBekal()), 10000); addEventListener("online", () => setTimeout(mulaiBekal, 4000));
}
export function useBekal() { const [, set] = useState(0); useEffect(() => { const f = () => set(x => x + 1); addEventListener("mq-bekal", f); periksaBekal(); return () => removeEventListener("mq-bekal", f); }, []); return status; }
if (typeof location !== "undefined" && location.hostname === "localhost") window.__bekal = { mulai: mulaiBekal, periksa: periksaBekal, daftar: daftarBekal };
