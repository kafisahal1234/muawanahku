// v8.93 Ringkasan penilaian aplikasi — satu sumber hitungan untuk server (mesin.mjs) dan mode uji di aplikasi (src/ulasan.js).
// Bintang semua penilai ikut dihitung; TULISAN hanya tampil bila sudah disetujui Admin (status "tampil").
export function ringkasUlasan(peta, maks = 60) {
  const l = Object.entries(peta || {}).map(([id, x]) => ({ id, ...x })).filter(x => Number.isInteger(x.bintang) && x.bintang >= 1 && x.bintang <= 5), b = [0, 0, 0, 0, 0];
  l.forEach(x => { b[x.bintang - 1]++; });
  const n = l.length, item = l.filter(x => x.status === "tampil" && String(x.teks || "").trim()).sort((p, q) => (q.ts || 0) - (p.ts || 0)).slice(0, maks)
    .map(x => ({ n: x.nama || "Tamu", j: x.jenis || "tamu", b: x.bintang, t: x.teks, ts: x.ts || 0, ...(x.balas ? { r: x.balas } : {}) }));
  return { n, rata: n ? Math.round((l.reduce((a, x) => a + x.bintang, 0) / n) * 10) / 10 : 0, b, item };
}
