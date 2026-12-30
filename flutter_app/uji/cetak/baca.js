// Membaca PDF di aplikasi HP (dokumen Info Pondok, kitab berupa foto): halaman digambar satu per satu saat mendekati layar, seperti HalamanPdf di src/dokumen.js.
import "./tambal.js";
import * as pekerja from "../../../vendor/pdf.worker.min.mjs";
import { getDocument } from "../../../vendor/pdf.min.mjs";
globalThis.pdfjsWorker = pekerja; // bekerja di halaman ini juga: berkas lokal di HP tidak boleh membuka worker terpisah

const kirim = o => (window.Aplikasi ? window.Aplikasi.postMessage(JSON.stringify(o)) : console.log(JSON.stringify(o)));
let masuk = [], doc = null, antre = Promise.resolve();
window.potong = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); masuk.push(u); };
window.bacaPdf = async hal => {
  try {
    const u = new Uint8Array(masuk.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of masuk) { u.set(x, p); p += x.length; } masuk = [];
    doc = await getDocument({ data: u, isEvalSupported: false }).promise;
    const v = (await doc.getPage(1)).getViewport({ scale: 1 }), kotak = document.getElementById("halaman");
    for (let i = 1; i <= doc.numPages; i++) { const d = document.createElement("div"); d.className = "hal"; d.dataset.i = i; d.style.aspectRatio = `${v.width}/${v.height}`; kotak.append(d); dekat.observe(d); tampak.observe(d); }
    if (hal > 1) lompat(hal);
    kirim({ s: "siap", n: doc.numPages });
    const tx = await (await doc.getPage(1)).getTextContent(); console.info(`PDF ${doc.numPages} halaman, ${tx.items.length} potong tulisan di halaman 1`);
  } catch (e) { console.warn(e); kirim({ s: "galat", t: /password/i.test((e && e.name) || "") ? "PDF ini memakai kata sandi, jadi tidak bisa dibuka di sini." : "PDF belum bisa dibuka." }); }
};
// Sampul (halaman 1) dan jumlah halaman saat pengelola menambah buku (bacaBerkasPdf di src/buku_pdf.js)
window.sampulPdf = async () => {
  try {
    const u = new Uint8Array(masuk.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of masuk) { u.set(x, p); p += x.length; } masuk = [];
    const d = await getDocument({ data: u, isEvalSupported: false }).promise, pg = await d.getPage(1), v = pg.getViewport({ scale: 360 / pg.getViewport({ scale: 1 }).width });
    const c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: v }).promise;
    kirim({ s: "sampul", n: d.numPages, d: c.toDataURL("image/jpeg", 0.78) });
  } catch (e) { console.warn(e); kirim({ s: "galat", t: /password/i.test((e && e.name) || "") ? "PDF ini memakai kata sandi. Pakai PDF tanpa kata sandi." : "PDF tidak bisa dibaca. Pastikan berkasnya tidak rusak." }); }
};
window.lompat = i => { const d = document.querySelector(`.hal[data-i="${i}"]`); if (d) d.scrollIntoView(); };
const gambar = d => { antre = antre.then(async () => {
  if (!d._dekat || d.firstChild) return;
  try {
    const pg = await doc.getPage(+d.dataset.i), v1 = pg.getViewport({ scale: 1 }), lebar = Math.min(1600, Math.round(d.clientWidth * Math.min(3, devicePixelRatio || 1))), v = pg.getViewport({ scale: lebar / v1.width });
    const c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height); d.style.aspectRatio = `${v1.width}/${v1.height}`;
    await pg.render({ canvasContext: c.getContext("2d"), viewport: v }).promise; pg.cleanup();
    if (d._dekat) { d.append(c); if (!window.__sudah) { window.__sudah = 1; kirim({ s: "gambar" }); } }
  } catch (e) { console.warn(e); }
}); };
const dekat = new IntersectionObserver(l => l.forEach(e => { const d = e.target; d._dekat = e.isIntersecting; if (e.isIntersecting) gambar(d); else if (d.firstChild) { d.firstChild.width = 0; d.textContent = ""; } }), { rootMargin: "1200px 0px" });
const tampak = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) kirim({ s: "hal", i: +e.target.dataset.i }); }), { rootMargin: "-49% 0px -49% 0px" });
kirim({ s: "buka" });
