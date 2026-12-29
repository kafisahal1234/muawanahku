// Inti halaman lembar cetak: menerima data dari aplikasi, menampilkan lembar, dan mengirim PDF/Word-nya kembali.
import { htmlKePdf, htmlKePdfVektor, muatPdf } from "../../../src/pdf.js";

export const kirim = o => (window.Aplikasi ? window.Aplikasi.postMessage(JSON.stringify(o)) : console.log(JSON.stringify(o)));
const pesan = e => (e && e.message && e.message.length < 120 && e.message) || "Lembar belum bisa dibuat. Coba lagi.";
const teksDari = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));

let buatWord = null; export const pakaiWord = f => { buatWord = f; };
let kini = null, masuk = [], SUSUN = {}, siapkan = null, terakhir = 0;
window.potong = b => { masuk.push(b); };
window.susun = async () => {
  let ke = 0;
  try {
    const { data, akun, minta } = JSON.parse(teksDari(masuk.join(""))); masuk = []; ke = minta.ke;
    const [{ FONT_CSS }] = await Promise.all([muatPdf(), siapkan && siapkan(data, akun)]);
    if (!document.getElementById("huruf")) { const st = document.createElement("style"); st.id = "huruf"; st.textContent = FONT_CSS; document.head.append(st); }
    const x = await SUSUN[minta.jenis](minta); terakhir = Math.max(terakhir, ke); if (ke < terakhir) return;
    kini = x; if (!kini) throw new Error("Lembar tidak ditemukan.");
    if (kini.blob) { document.getElementById("bingkai").innerHTML = ""; document.getElementById("bingkai").append(kini.kartu); return kirim({ s: "siap", ke, judul: kini.judul, n: kini.n, word: false }); }
    const f = document.getElementById("lembar");
    await new Promise(r => { f.onload = r; f.srcdoc = kini.html.replace(/<link[^>]+fonts\.googleapis[^>]+>/g, "").replace("</head>", `<style>${FONT_CSS}</style></head>`); });
    try { await f.contentDocument.fonts.ready; } catch (e) { }
    const n = f.contentDocument.querySelectorAll(kini.pilih).length; ukur(); kirim({ s: "siap", ke, judul: kini.judul, n, word: !!kini.word });
  } catch (e) { console.warn(e); kirim({ s: "galat", ke, t: pesan(e) }); }
};
// lembar A4 (794 px) dikecilkan pas selebar layar; bisa dicubit untuk memperbesar
function ukur() {
  if (kini.blob) return; const f = document.getElementById("lembar"), b = document.getElementById("bingkai"), k = Math.min(1, (innerWidth - 24) / 794), t = f.contentDocument.documentElement.scrollHeight;
  f.style.height = t + "px"; f.style.transform = `scale(${k})`; b.style.width = 794 * k + "px"; b.style.height = t * k + "px";
}
addEventListener("resize", () => kini && ukur());

const UKURAN = 400000;
window.unduhan = async jenis => {
  try {
    if (!kini) throw new Error("Lembar belum siap.");
    let b;
    if (kini.blob) b = kini.blob;
    else if (jenis === "docx") b = await buatWord(kini.html, kini.pilih);
    else if (kini.vektor) { try { b = await htmlKePdfVektor(kini.html, kini.pilih); } catch (e) { console.warn(e); b = await htmlKePdf(kini.html, kini.pilih); } }
    else b = await htmlKePdf(kini.html, kini.pilih, kini.jpeg ? { jpeg: kini.jpeg } : {});
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }), isi = url.slice(url.indexOf(",") + 1), n = Math.ceil(isi.length / UKURAN);
    for (let i = 0; i < n; i++) kirim({ s: "isi", i, n, b: isi.slice(i * UKURAN, (i + 1) * UKURAN) });
  } catch (e) { console.warn(e); kirim({ s: "gagal", t: pesan(e) }); }
};
/** susunan = { jenis: minta → { judul, html, pilih, vektor, word, jpeg } atau { judul, blob, n, kartu } } */
export function mulai(susunan, sebelum) { SUSUN = susunan; siapkan = sebelum; kirim({ s: "buka" }); }
