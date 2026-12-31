// v25.4 pesan WhatsApp pengajuan izin dari wali ke Kesantrian pondok santrinya (permintaan pemilik 31 Des 2026: "langsung menuju chat wa ... pembukaan, izin inti, isi,
// penutup", "Wa ke kesantrian masing2 pondok"). SATU tempat untuk kalimat pesan, pemilihan nomor, dan cara menyimpan Izin biasa / Sakit.
// Teks yang sama untuk aplikasi HP: /mnt/project-files/muawanahqu/izin-wali-wa.md. Tanpa DOM, diuji test/pesan_izin.mjs.
import * as L from "./logic.js";

// "Sakit" disimpan di `alasan` dengan awalan tetap, karena aturan database mk_izinAju tidak menerima kolom baru: "Sakit: demam". Tanpa awalan = izin biasa.
const AWAL = "Sakit: ", POLA = /^sakit\s*:\s*/i;
export const BATAS_ALASAN = 300, batasIsi = sebab => BATAS_ALASAN - (sebab === "sakit" ? AWAL.length : 0);
const rapi = t => String(t || "").replace(/\s+/g, " ").trim();
export const tulisAlasan = (sebab, isi) => ((sebab === "sakit" ? AWAL : "") + rapi(isi)).slice(0, BATAS_ALASAN);
export const bacaAlasan = alasan => { const t = String(alasan || "").trim(); return POLA.test(t) ? { sebab: "sakit", isi: t.replace(POLA, "").trim() || "Sakit" } : { sebab: "biasa", isi: t }; };
// alasan di surat izin menurut keputusan Kesantrian. Diajukan sakit tetapi diputuskan izin biasa: cukup "Sakit", karena alasan izin biasa terbaca semua guru.
export const alasanUntukSurat = (alasan, sebab) => { const a = bacaAlasan(alasan); return a.sebab === "sakit" && sebab !== "sakit" ? "Sakit" : a.isi; };

// Kesantrian yang dituju: hanya yang memegang pondok santri itu; yang khusus pondoknya lebih dulu, baru yang memegang semua pondok. Nomor kosong atau disembunyikan dilewati.
export function pilihKesantrian(orang, pondok) {
  const l = (orang || []).filter(st => st && (!st.pondok || String(st.pondok) === String(pondok)) && L.waNomor(st.hp) && st.tampilWali !== false);
  return l.find(st => st.pondok) || l[0] || null;
}

// Sebutan mengikuti nama di data; tanpa gelar di datanya dipakai "Bapak/Ibu", tidak ditebak.
export function sebutan(st) {
  const n = rapi(st && (st.pendek || st.nama)), cari = [[/^(ustdzh|ustzh|ustadzah|usth)\b\.?\s*/i, "Ustadzah"], [/^(ustadz|ustaz|ustd|ust)\b\.?\s*/i, "Ustadz"]].find(([p]) => p.test(n));
  return cari ? { sapa: cari[1], nama: `${cari[1]} ${n.replace(cari[0], "")}`.trim() } : { sapa: "Bapak/Ibu", nama: n ? `Bapak/Ibu ${n}` : "" };
}
const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
// v = isian formulir "YYYY-MM-DDTHH:mm" (jam pondok, WIB)
export const waktuPesan = v => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(v || ""); if (!m) return ""; const h = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDay(); return `${HARI[h]}, ${+m[3]} ${BULAN[m[2] - 1]} ${m[1]} pukul ${m[4]}.${m[5]}`; };
const besar = t => t.charAt(0).toUpperCase() + t.slice(1);

// f = { jenis: Perpulangan|Keluar|Jenguk, sebab: biasa|sakit, keluar, kembali, alasan (tanpa awalan), penjemput }. Bagian yang kosong tidak ditulis.
export function pesanIzin({ s, kes, f }) {
  const jenguk = f.jenis === "Jenguk", keluar = f.jenis === "Keluar", sakit = !jenguk && f.sebab === "sakit", o = sebutan(kes), a = L.asramaById(s.asrama);
  const data = [s.kelas ? `Kelas ${s.kelas}` : "", a ? `Asrama ${a.nama.replace(/^asrama\s+/i, "")}` : ""].filter(Boolean).join(", ");
  const kami = `Kami orang tua/wali dari *${rapi(s.nama)}*${data ? ` (${data})` : ""}`, tuju = keluar ? "keluar dari pondok" : sakit ? "pulang dan beristirahat di rumah" : "pulang";
  const inti = jenguk ? `${kami} bermaksud memohon izin untuk menjenguk ananda di pondok, dengan keterangan berikut:`
    : sakit ? `${kami}. Qadarullah ananda sedang kurang sehat, sehingga kami memohon izin agar ananda dapat ${tuju}, dengan keterangan berikut:`
      : `${kami} bermaksud memohon izin agar ananda dapat ${tuju}, dengan keterangan berikut:`;
  const baris = [[jenguk ? "Waktu" : keluar ? "Keluar" : "Pulang", waktuPesan(f.keluar)], ["Kembali", jenguk ? "" : waktuPesan(f.kembali)], [sakit ? "Sakit" : "Keperluan", besar(rapi(f.alasan))], ["Penjemput", jenguk ? "" : besar(rapi(f.penjemput))]]
    .filter(([, v]) => v).map(([k, v]) => `*${k}:* ${v}`).join("\n");
  const janji = jenguk ? "Insyaallah kami mengikuti tata tertib kunjungan di pondok."
    : sakit ? `Mohon doa ${o.sapa} agar ananda segera diberi kesembuhan. Insyaallah ananda kembali ke pondok sesuai waktu tersebut, dan bila kondisinya belum memungkinkan akan segera kami kabarkan.`
      : "Insyaallah ananda kembali ke pondok sesuai waktu tersebut.";
  return ["Assalamu'alaikum warahmatullahi wabarakatuh",
    ["Kepada Yth." + (o.nama ? ` ${o.nama}` : ""), `Kesantrian Pondok ${L.pondokOfSantri(s)}`].join("\n"),
    `Semoga ${o.sapa} sekeluarga senantiasa sehat dan dalam lindungan Allah Ta'ala.`,
    inti, baris, `${janji} Atas perhatian dan izin ${o.sapa}, kami ucapkan terima kasih, jazakumullahu khairan katsiran.`,
    "Wassalamu'alaikum warahmatullahi wabarakatuh", `Orang tua/wali ananda ${rapi(s.nama)}`,
    "_Pengajuan ini juga tersimpan di aplikasi MuawanahQu, menu Pengajuan Wali._"].join("\n\n");
}
