// Menyiapkan berkas di HP pendaftar: gambar dikecilkan jadi JPEG, PDF kecil dikirim apa adanya. Batasnya sama dengan firestore.rules.
export const MAKS = 880000;
const bacaUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });
export async function siapkan(f) {
  if (f.type === "application/pdf" || /\.pdf$/i.test(f.name || "")) {
    if (f.size > 640000) throw new Error("PDF ini terlalu besar (paling besar 640 KB). Kirim fotonya saja.");
    return "data:application/pdf;base64," + (await bacaUrl(f)).split(",")[1];
  }
  const u = URL.createObjectURL(f);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Gambar ini belum bisa dibaca. Coba foto atau tangkapan layar yang lain.")); i.src = u; });
    for (const [maks, q] of [[1600, 0.8], [1600, 0.65], [1280, 0.6], [1000, 0.55]]) {
      const k = Math.min(1, maks / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const d = c.toDataURL("image/jpeg", q); if (d.length <= 500000) return d;
    }
    throw new Error("Gambar ini terlalu besar. Coba foto yang lain.");
  } finally { URL.revokeObjectURL(u); }
}
