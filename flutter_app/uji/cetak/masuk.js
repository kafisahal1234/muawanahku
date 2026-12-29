// Lembar cetak aplikasi HP: surat, rapor, laporan ananda, dan piagam. Isinya disusun oleh kode web yang sama (src/surat.js,
// src/s_rapor.js, src/laporan_ananda.js, src/piagam.js) dari data yang dikirim aplikasi, jadi bentuknya selalu sama dengan web.
// Halaman ini berjalan di dalam aplikasi (lib/layar_cetak.dart), tidak membuka jaringan dan tidak menyimpan apa pun.
import { S, segarkanTampilan } from "../../../src/store.js";
import * as L from "../../../src/logic.js";
import { nav } from "../../../src/ui.js";
import { muatPaket } from "../../../src/paket.js";
import { siapkanStempel } from "../../../src/stempel.js";
import { buatSurat } from "../../../src/surat.js";
import { raporDoc } from "../../../src/s_rapor.js";
import { piagamHtml, tasmiLulus } from "../../../src/piagam.js";
import { suratDoc } from "../../../src/surat.js";
import { halaman as halamanAnanda } from "../../../src/laporan_ananda.js";
import { htmlKePdf, htmlKePdfVektor, muatPdf } from "../../../src/pdf.js";
import { htmlKeDocx } from "../../../src/word.js";

const kirim = o => (window.Aplikasi ? window.Aplikasi.postMessage(JSON.stringify(o)) : console.log(JSON.stringify(o)));
const pesan = e => (e && e.message && e.message.length < 120 && e.message) || "Lembar belum bisa dibuat. Coba lagi.";
const teksDari = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));

// satu lembar = { judul, html, pilih, vektor, word }
const SUSUN = {
  surat: p => { const x = buatSurat(p.surat, p.id); return x && { ...x, pilih: ".pg" }; },
  rapor: p => { const s = L.santriById(p.santri), nm = L.denganSemester(p.ref || null, () => L.semesterKini().nama);
    return s && { judul: `Rapor ${s.nama} ${p.periode === "mid" ? "Tengah Semester" : "Semester"} ${nm}`, html: raporDoc(p.santri, p.periode, p.ref || null), pilih: ".rp-page", vektor: true, word: true }; },
  ananda: p => { const l = p.santri.map(id => L.santriById(id)).filter(Boolean); return l.length && { judul: p.nama || `Laporan ${l[0].nama} ${L.periodeRange("bulanan", p.ref).label}`, html: suratDoc("Laporan perkembangan ananda", l.map(s => halamanAnanda(s, p.ref))), pilih: ".pg", vektor: true }; },
  piagam: p => {
    const s = L.santriById(p.santri), t = s && (p.khatam ? tasmiLulus(p.santri)[0] : tasmiLulus(p.santri, p.juz)[0]);
    if (!t || (p.khatam && !L.hafalan(s).khatam)) throw new Error("Piagam tersedia setelah santri lulus tasmi'.");
    const pg = L.staffById(t.guru), nama = t.penguji || (pg && pg.nama), ust = L.STAFF.find(x => x.pendek === nama || x.nama === nama);
    return { judul: `Piagam ${p.khatam ? "Khatam" : "Tasmi Juz " + t.juz} - ${s.nama}`, pilih: ".pg", html: piagamHtml(s, { juz: p.khatam ? null : t.juz, nilai: t.nilai, tanggal: t.tanggal, ttd: { penguji: (ust || {}).nama || nama, imgPenguji: ust ? L.ttdOf(ust.id) : null } }) };
  },
};

let kini = null, masuk = [];
window.potong = b => { masuk.push(b); };
window.susun = async () => {
  try {
    const { data, akun, minta } = JSON.parse(teksDari(masuk.join(""))); masuk = [];
    Object.entries(data).forEach(([k, v]) => { S.data[k] = v; }); S.ready = true; nav.user = akun; S.ver++; segarkanTampilan();
    const [{ FONT_CSS }] = await Promise.all([muatPdf(), muatPaket("dok"), siapkanStempel()]);
    if (Object.keys(data.ttd || {}).length) { L.panaskanTtd(); await new Promise(r => setTimeout(r, 350)); }
    kini = SUSUN[minta.jenis](minta); if (!kini) throw new Error("Lembar tidak ditemukan.");
    const f = document.getElementById("lembar");
    await new Promise(r => { f.onload = r; f.srcdoc = kini.html.replace(/<link[^>]+fonts\.googleapis[^>]+>/g, "").replace("</head>", `<style>${FONT_CSS}</style></head>`); });
    try { await f.contentDocument.fonts.ready; } catch (e) { }
    const n = f.contentDocument.querySelectorAll(kini.pilih).length; ukur(); kirim({ s: "siap", judul: kini.judul, n, word: !!kini.word });
  } catch (e) { console.warn(e); kirim({ s: "galat", t: pesan(e) }); }
};
// lembar A4 (794 px) dikecilkan pas selebar layar; bisa dicubit untuk memperbesar
function ukur() {
  const f = document.getElementById("lembar"), b = document.getElementById("bingkai"), k = Math.min(1, (innerWidth - 24) / 794), t = f.contentDocument.documentElement.scrollHeight;
  f.style.height = t + "px"; f.style.transform = `scale(${k})`; b.style.width = 794 * k + "px"; b.style.height = t * k + "px";
}
addEventListener("resize", () => kini && ukur());

const UKURAN = 400000;
window.unduhan = async jenis => {
  try {
    if (!kini) throw new Error("Lembar belum siap.");
    let b;
    if (jenis === "docx") b = await htmlKeDocx(kini.html, kini.pilih);
    else if (kini.vektor) { try { b = await htmlKePdfVektor(kini.html, kini.pilih); } catch (e) { console.warn(e); b = await htmlKePdf(kini.html, kini.pilih); } }
    else b = await htmlKePdf(kini.html, kini.pilih);
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }), isi = url.slice(url.indexOf(",") + 1), n = Math.ceil(isi.length / UKURAN);
    for (let i = 0; i < n; i++) kirim({ s: "isi", i, n, b: isi.slice(i * UKURAN, (i + 1) * UKURAN) });
  } catch (e) { console.warn(e); kirim({ s: "gagal", t: pesan(e) }); }
};
kirim({ s: "buka" });
