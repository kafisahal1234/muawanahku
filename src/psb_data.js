// Pendaftaran santri baru online (permintaan pemilik 31 Des 2026): satu sumber untuk situs pendaftaran (src/daftar/), halaman tamu, dan layar Admin (psb_admin.js).
// Berkas ini sengaja tanpa impor supaya situs pendaftaran tetap ringan. TAHUN DEPAN: ganti PSB di bawah.
export const PSB = {
  tahun: "2027/2028", tingkat: "SMP & SMA", tayangSampai: "2027-06-30",
  web: "https://kampungquran-almuawanah.github.io/Penerimaan-Santri-Baru/", // website PSB sementara (tautan di bio IG): biaya, program
  dibuat: Date.parse("2026-12-22T19:00:00+07:00"), // poster PSB Admin yang lebih baru dari ini menggantikan slide bawaan; yang lebih lama disembunyikan (jangan dobel)
  gelombang: [{ n: 1, a: "2026-10-01", z: "2026-12-31", t: ["1 Okt – 31 Des", "2026"] }, { n: 2, a: "2027-01-01", z: "2027-03-31", t: ["1 Jan – 31 Mar", "2027"] }, { n: 3, a: "2027-04-01", z: "", t: ["Mulai 1 April", "2027"], ket: "sampai kuota terpenuhi" }],
  biaya: 250000, bank: "BSI", rekening: "7158558558", atasNama: "Yayasan Wakaf Hartati Suyoko", berita: "Pendaftaran Santri Baru", wa: "0812-4425-4425",
  // alamat situs pendaftaran. Setelah DNS daftarsma/daftarsmp.muawanahqu.com menyala, cukup ganti dua baris ini.
  daftar: { SMA: "https://daftarsma-muawanahqu.web.app", SMP: "https://daftarsmp-muawanahqu.web.app" },
};
export const JENJANG = ["SMA", "SMP"];
export const hariIni = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10); // tanggal WIB
const beda = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function statusGelombang(t = hariIni()) {
  const g = t <= PSB.tayangSampai && PSB.gelombang.find(x => t >= x.a && (!x.z || t <= x.z)), nx = PSB.gelombang.find(x => x.a > t);
  if (!g) return { kini: 0, teks: nx ? `Gelombang ${nx.n} dibuka ${beda(t, nx.a)} hari lagi` : "Pendaftaran ditutup" };
  const s = g.z ? beda(t, g.z) : -1;
  return { kini: g.n, teks: s < 0 ? `Gelombang ${g.n} dibuka, kuota terbatas` : s === 0 ? `Gelombang ${g.n} ditutup hari ini` : `Gelombang ${g.n} ditutup ${s} hari lagi` };
}
// Isian: [kunci, tulisan, { w: wajib, t: jenis kotak, o: pilihan, ph: contoh, ket }]. Tersimpan di mk_pendaftar/<id>.isi sebagai JSON.
export const BAGIAN = [
  ["Data calon santri", [
    ["nama", "Nama lengkap", { w: 1, ph: "Sesuai akta kelahiran" }],
    ["tempat", "Tempat lahir", { w: 1 }],
    ["lahir", "Tanggal lahir", { w: 1, t: "date" }],
    ["nisn", "NISN", { t: "angka", ph: "10 angka, boleh menyusul" }],
    ["sekolah", "Asal sekolah", { w: 1 }],
    ["hafalan", "Hafalan Al-Qur'an saat ini", { ph: "Contoh: 2 juz, atau belum ada" }],
    ["alamat", "Alamat lengkap", { w: 1, t: "panjang" }],
  ]],
  ["Data orang tua atau wali", [
    ["ayah", "Nama ayah", { w: 1 }],
    ["kerjaAyah", "Pekerjaan ayah", {}],
    ["ibu", "Nama ibu", { w: 1 }],
    ["kerjaIbu", "Pekerjaan ibu", {}],
    ["hp", "Nomor WhatsApp orang tua", { w: 1, t: "tel", ph: "0812 3456 7890" }],
    ["catatan", "Pertanyaan atau catatan", { t: "panjang", ph: "Boleh kosong" }],
  ]],
];
export const ISIAN = BAGIAN.flatMap(b => b[1]);
// Berkas: [kunci, tulisan]. Yang diunggah tersimpan di mk_pendaftarBerkas/<id>_<kunci>.
export const BERKAS = [["bukti", "Bukti transfer"], ["foto", "Foto calon santri"], ["kk", "Kartu keluarga"], ["akta", "Akta kelahiran"]];
export const nomorDaftar = (id, jenjang) => `${jenjang}-${String(id).slice(0, 5).toUpperCase()}`;
export const rupiah = n => "Rp" + Number(n || 0).toLocaleString("id-ID");
export const waAngka = n => { let d = String(n || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return d.length >= 10 && d.length <= 15 ? d : ""; };
// pemeriksaan isian; "" = benar
export function salahIsian([k, lab, o], v) {
  const s = String(v || "").trim();
  if (!s) return o.w ? `${lab} belum diisi.` : "";
  if (k === "hp" && !waAngka(s)) return "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890";
  if (k === "nisn" && !/^\d{10}$/.test(s)) return "NISN harus 10 angka. Kosongkan bila belum tahu.";
  if (k === "lahir" && !(s >= "2005-01-01" && s < hariIni())) return "Periksa lagi tanggal lahirnya.";
  return "";
}
