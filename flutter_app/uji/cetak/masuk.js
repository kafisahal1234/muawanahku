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
import { mulai, pakaiWord } from "./dasar.js";
import { htmlKeDocx } from "../../../src/word.js";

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

pakaiWord(htmlKeDocx);
mulai(SUSUN, async (data, akun) => {
  Object.entries(data).forEach(([k, v]) => { S.data[k] = v; }); S.ready = true; nav.user = akun; S.ver++; segarkanTampilan();
  await Promise.all([muatPaket("dok"), siapkanStempel()]);
  if (Object.keys(data.ttd || {}).length) { L.panaskanTtd(); await new Promise(r => setTimeout(r, 350)); }
});
