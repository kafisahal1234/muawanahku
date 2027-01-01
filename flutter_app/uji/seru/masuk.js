// Permainan bergerak Games Islami di aplikasi HP: mesin yang sama dengan web (src/seru/), digambar di kanvas halaman tertutup.
// Soal, suara, dan simpanan datang dari aplikasi (lib/layar_seru.dart) lewat saluran "Aplikasi".
import { pasang } from "../../../src/seru/mesin.js";
import { Lari } from "../../../src/seru/lari.js";
import { Ketapel } from "../../../src/seru/ketapel.js";
import { Gelembung } from "../../../src/seru/gelembung.js";
import { Menara } from "../../../src/seru/menara.js";

const G = { lari: Lari, ketapel: Ketapel, gelembung: Gelembung, menara: Menara };
const kirim = o => (window.Aplikasi ? window.Aplikasi.postMessage(JSON.stringify(o)) : console.log(JSON.stringify(o)));
let soal = [], lama = [], R = null;
window.tambahSoal = l => { soal.push(...l); };
window.mulai = c => {
  if (R) R.tutup(); soal = c.soal; lama = [];
  R = pasang(document.getElementById("isi"), G[c.g], {
    adik: c.adik, ke: c.ke, rekor: c.rekor, langsung: c.langsung, tenang: c.tenang, tokoh: c.tokoh, gambar: n => window.__G[n],
    bunyi: (n, i) => kirim({ s: "bunyi", n, i }), getar: ms => kirim({ s: "getar", ms }), baca: t => kirim({ s: "baca", t }), keluar: () => kirim({ s: "keluar" }),
    soal: n => { const l = soal.splice(0, n); lama.push(...l); if (soal.length < 12) kirim({ s: "soal" }); return l.length ? l : lama.slice(0, n); },
    jawab: (q, ok) => kirim({ s: "jawab", kunci: q.kunci, ok: !!ok }), selesai: h => kirim({ s: "selesai", h }),
  });
};
kirim({ s: "siap" });
