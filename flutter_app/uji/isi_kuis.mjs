// Isi Games Islami untuk HP: soal kuis bertingkat, bahan soal yang disusun sendiri (ayat pendek, Asmaul Husna, doa, huruf), dan gambar anak.
export async function isiKuis({ muat, tulis }) {
  const { HARIAN } = await muat("harian_data"), { KUIS } = await muat("kuis_soal"), { SOAL, PASANG, KB, BANK_KUIS } = await muat("kuis_bank"), { GAMBAR } = await muat("gambar_anak"), { HURUF } = await muat("buku_peta");
  const n = Object.values(KUIS).flat(2).length;
  if (n < 400 || HARIAN.asma.length !== 99 || Object.keys(HARIAN.pendek).length < 38) throw new Error("isi kuis kurang");
  return { soal: n, byte: tulis("kuis", { asma: HARIAN.asma, doa: HARIAN.doa, pendek: HARIAN.pendek, kuis: KUIS, bank: { soal: SOAL, pasang: PASANG, kitab: KB, tema: BANK_KUIS }, huruf: HURUF.map(h => [h.id, h.ar, h.nama]), gambar: GAMBAR }) };
}
