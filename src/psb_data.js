// Pendaftaran santri baru online (permintaan pemilik 31 Des 2026): satu sumber untuk situs pendaftaran (src/daftar/), halaman tamu, dan layar Admin (psb_admin.js).
// Berkas ini sengaja tanpa impor supaya situs pendaftaran tetap ringan. TAHUN DEPAN: ganti PSB di bawah.
export const PSB = {
  tahun: "2027/2028", tingkat: "SMP & SMA", tayangSampai: "2027-06-30",
  web: "https://muawanahqu.com/daftar", // halaman Daftar di website pondok: formulir, jadwal, biaya, brosur
  dibuat: Date.parse("2026-12-22T19:00:00+07:00"), // poster PSB Admin yang lebih baru dari ini menggantikan slide bawaan; yang lebih lama disembunyikan (jangan dobel)
  gelombang: [{ n: 1, a: "2026-10-01", z: "2026-12-31", t: ["1 Okt – 31 Des", "2026"] }, { n: 2, a: "2027-01-01", z: "2027-03-31", t: ["1 Jan – 31 Mar", "2027"], spanduk: "1 Januari – 31 Maret 2027", info: "Gratis biaya bangunan bagi yang memiliki hafalan Al-Qur'an minimal 5 juz.",
    poster: [["gel2-1", "Poster Gelombang 2 sudah dibuka"], ["gel2-4", "Poster daftar sekarang, dengan kode QR pendaftaran"], ["gel2-2", "Poster visi dan misi pondok"], ["gel2-3", "Poster alasan memilih Kampung Qur'an Al Muawanah"]] }, { n: 3, a: "2027-04-01", z: "", t: ["Mulai 1 April", "2027"], ket: "sampai kuota terpenuhi" }],
  biaya: 250000, bank: "BSI", rekening: "7158558558", atasNama: "Yayasan Wakaf Hartati Suyoko", berita: "Pendaftaran Santri Baru", wa: "0812-4425-4425",
  aktif: true, // true = tombol Daftar SMA/SMP tampil untuk tamu; false = hanya tautan website PSB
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
// Pertanyaannya mengikuti Google Form SMA dan SMP milik pondok (tangkapan layar pemilik 31 Des 2026).
// Isian: [kunci, tulisan, { w: wajib, t: jenis kotak, o: pilihan, ph: contoh, j + ik: judul dan ikon kelompok baru, h: setengah lebar di layar lebar }]. Tersimpan di mk_pendaftar/<id>.isi sebagai JSON.
export const BAGIAN = [
  ["Data calon santri", [
    ["nama", "Nama lengkap", { w: 1, ph: "Sesuai akta kelahiran", j: "Identitas anak", ik: "orang" }],
    ["panggilan", "Nama panggilan", { w: 1, h: 1, ph: "Sehari-hari" }],
    ["sekolah", "Asal sekolah", { w: 1, h: 1, ph: "Nama sekolah" }],
    ["tempat", "Tempat lahir", { w: 1, h: 1, ph: "Kota lahir" }],
    ["lahir", "Tanggal lahir", { w: 1, h: 1, t: "date" }],
    ["prov", "Provinsi", { w: 1, h: 1, t: "wilayah", j: "Alamat tempat tinggal", ik: "peta" }],
    ["kab", "Kabupaten/kota", { w: 1, h: 1, t: "wilayah", dari: "prov" }],
    ["kec", "Kecamatan", { w: 1, h: 1, t: "wilayah", dari: "kab" }],
    ["desa", "Desa/kelurahan", { w: 1, h: 1, t: "wilayah", dari: "kec" }],
    ["alamat", "Jalan, RT/RW, nomor rumah", { w: 1, ph: "Jl. Melati No. 5, RT 02/RW 01" }],
  ]],
  ["Data orang tua atau wali", [
    ["ayah", "Nama ayah kandung", { w: 1, ph: "Nama lengkap", j: "Ayah", ik: "orang" }],
    ["kerjaAyah", "Pekerjaan ayah", { w: 1, h: 1, ph: "Wiraswasta" }],
    ["hpAyah", "Nomor HP ayah", { h: 1, t: "tel", ph: "0812 3456 7890" }],
    ["ibu", "Nama ibu kandung", { w: 1, ph: "Nama lengkap", j: "Ibu", ik: "orang" }],
    ["kerjaIbu", "Pekerjaan ibu", { w: 1, h: 1, ph: "Guru" }],
    ["hpIbu", "Nomor HP ibu", { h: 1, t: "tel", ph: "0812 3456 7890" }],
    ["rekomendasi", "Yang merekomendasikan", { w: 1, t: "pilih", j: "Rekomendasi", ik: "bintang", o: ["Teman", "Saudara", "Santri", "Alumni", "Wali santri", "Ustadz pondok", "Media sosial", "Lainnya", "Tidak ada"] }],
  ]],
];
export const ISIAN = BAGIAN.flatMap(b => b[1]);
// "pilih": tersimpan sebagai satu tulisan "Teman: Fulan"; "Lainnya" diketik sendiri. Namanya tidak wajib. Pertanyaan susulannya:
export const SUSULAN = { "Media sosial": ["Media sosial apa?", "Contoh: Instagram"], Lainnya: ["Tuliskan", "Dari siapa atau dari mana"] };
// Berkas: [kunci, tulisan]. Yang diunggah tersimpan di mk_pendaftarBerkas/<id>_<kunci>.
export const BERKAS = [["bukti", "Bukti transfer"]];
export const nomorDaftar = (id, jenjang) => `${jenjang}-${String(id).slice(0, 5).toUpperCase()}`;
export const rupiah = n => "Rp" + Number(n || 0).toLocaleString("id-ID");
export const waAngka = n => { let d = String(n || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return d.length >= 10 && d.length <= 15 ? d : ""; };
// nomor HP yang masuk akal: nomor Indonesia 08 + 8 sampai 11 angka dan bukan angka yang sama semua; nomor luar negeri diawali "+"
export const hpBenar = s => { const d = waAngka(s); return d.startsWith("62") ? /^628[1-9]\d{7,10}$/.test(d) && !/(\d)\1{7}/.test(d) : !!d && /^\s*\+/.test(s); };
// pemeriksaan isian; "" = benar. Semua isian wajib, kecuali nomor HP cukup salah satu, ayah atau ibu (permintaan pemilik 31 Des 2026).
export const hpUtama = isi => [isi.hpAyah, isi.hpIbu].map(x => String(x || "").trim()).find(Boolean) || "";
export function salahIsian([k, lab, o = {}], v, isi = {}) {
  const s = String(v || "").trim();
  if (k === "hpAyah" && !hpUtama(isi)) return "Isi nomor HP ayah atau ibu, cukup salah satu.";
  if (!s && o.t === "wilayah") return `Pilih ${lab.toLowerCase()} dulu.`;
  if (!s) return o.w ? `${lab} belum diisi.` : "";
  if (o.t === "tel" && !hpBenar(s)) return "Nomor HP ini salah atau kurang angkanya. Contoh: 0812 3456 7890";
  if (k === "lahir" && !/^\d{4}-\d\d-\d\d$/.test(s)) return "Pilih tanggal, bulan, dan tahunnya.";
  if (k === "lahir" && !(new Date(s).toISOString().slice(0, 10) === s && s >= "2005-01-01" && s < hariIni())) return "Periksa lagi tanggal lahirnya.";
  return "";
}
