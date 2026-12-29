// Lembar kerja cetak Games Islami: halaman kegiatan bergambar dari kode web yang sama (src/lk_cetak.js).
import { muatPaket } from "../../../src/paket.js";
import { PETA } from "../../../src/petualang_isi.js";
import { UMUM } from "../../../src/lk_kata.js";
import { lembarKerja } from "../../../src/arena_belajar.js";
import { dokumenCetak } from "../../../src/lk_cetak.js";
import { GOL } from "../../../src/kuis_gol.js";
import { mulai, kirim } from "./dasar.js";

// gambar tokoh dan latar diminta ke aplikasi (diunduh sekali, lalu tersimpan di HP)
const tunggu = {};
window.gambarSiap = (n, url) => { const t = tunggu[n]; delete tunggu[n]; if (t) url ? t[0](url) : t[1](new Error("Gambar lembar kerja belum termuat. Periksa internet lalu coba lagi.")); };
globalThis.__ambilGambar = src => (src.startsWith("data:") ? Promise.resolve(src) : new Promise((ok, no) => { const n = src.replace(/^adegan\//, "").replace(/\.webp.*$/, ""); tunggu[n] = [ok, no]; kirim({ s: "gambar", n }); }));

mulai({
  lembar: async m => {
    await muatPaket("kuis");
    const p = UMUM.find(x => x.id === m.topik) || PETA.find(x => x.id === m.topik); if (!p) return null;
    const d = await dokumenCetak(p, m.mode, p.umum ? null : lembarKerja(p), !!m.kunci);
    return { judul: `Lembar Kerja ${p.n} (${GOL.find(g => g.id === m.mode).n})${m.kunci ? " dengan kunci" : ""}`, html: d.html, pilih: ".h", jpeg: 0.88 };
  },
});
