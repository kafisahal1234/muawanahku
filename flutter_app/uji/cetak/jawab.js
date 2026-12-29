// Jawaban Tanya Kitab menjadi PDF (src/pdf_jawab.js), lengkap dengan teks Arab dan dalilnya.
import { jawabanPdf } from "../../../src/pdf_jawab.js";
import { mulai } from "./dasar.js";

mulai({
  jawab: async m => {
    const f = await jawabanPdf(m.data), k = document.createElement("div");
    k.className = "kartu"; k.innerHTML = "<i>PDF</i><b></b><small></small>"; k.children[1].textContent = m.data.tanya;
    k.children[2].textContent = `${f.halaman} halaman, ${f.blob.size > 1e6 ? (f.blob.size / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(f.blob.size / 1024)) + " KB"}. Teks Arab dan dalil ikut.`;
    return { judul: f.nama.replace(/\.pdf$/, ""), blob: f.blob, n: f.halaman, kartu: k };
  },
});
