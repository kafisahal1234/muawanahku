// Isi menu Tajwid & Iqra untuk HP: kurikulum, contoh dan soal ayat, topik buku, bacaan (ebook), gambar makhraj, dan sinonim pencarian.
const angka = /[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g;
/** Jalur SVG menjadi titik-titik (satu daftar per potongan), supaya HP bisa menggambar dan mengenali ketukan tanpa pustaka SVG. */
export function titikJalur(d, halus = 7) {
  const t = d.match(angka), out = []; let i = 0, x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0, qx = 0, qy = 0, c = "", l = null;
  const n = () => parseFloat(t[i++]), taruh = (a, b) => { x = a; y = b; l.push(Math.round(a * 10) / 10, Math.round(b * 10) / 10); };
  const kubik = (a, b, e, f, g, h) => { const X = x, Y = y; for (let k = 1; k <= halus; k++) { const s = k / halus, r = 1 - s; taruh(r * r * r * X + 3 * r * r * s * a + 3 * r * s * s * e + s * s * s * g, r * r * r * Y + 3 * r * r * s * b + 3 * r * s * s * f + s * s * s * h); } cx = e; cy = f; };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const R = c === c.toLowerCase(), dx = R ? x : 0, dy = R ? y : 0;
    switch (c.toUpperCase()) {
      case "M": { const a = n() + dx, b = n() + dy; l = []; out.push(l); taruh(a, b); x0 = a; y0 = b; c = R ? "l" : "L"; break; }
      case "L": taruh(n() + dx, n() + dy); break;
      case "H": taruh(n() + dx, y); break;
      case "V": taruh(x, n() + dy); break;
      case "C": kubik(n() + dx, n() + dy, n() + dx, n() + dy, n() + dx, n() + dy); continue;
      case "S": kubik(2 * x - cx, 2 * y - cy, n() + dx, n() + dy, n() + dx, n() + dy); continue;
      case "Q": { qx = n() + dx; qy = n() + dy; const g = n() + dx, h = n() + dy; kubik(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), g + 2 / 3 * (qx - g), h + 2 / 3 * (qy - h), g, h); break; }
      case "Z": x = x0; y = y0; if (i < t.length && !/[a-zA-Z]/.test(t[i])) throw new Error("jalur"); break;
      default: throw new Error("perintah jalur " + c);
    }
    cx = x; cy = y;
  }
  return out;
}
export async function isiTajwid({ muat, tulis }) {
  const K = await muat("tajwid_kurikulum"), { CONTOH } = await muat("tajwid_contoh"), { SOAL } = await muat("tajwid_soal"), B = await muat("buku_peta"), G = await muat("tajwid_gambar"), P = await muat("tajwid_peta"), A = await muat("tajwid_app"), C = await muat("tajwid_cari"), M = await muat("peta_makhraj");
  const masalah = (await muat("fiqih_peta")).MASALAH.filter(m => m.bab === "tajwid" && m.tj), re = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.source]));
  const data = {
    bab: K.BAB, rinci: K.RINCI, label: K.LABEL_HUKUM, kelompokHukum: K.KELOMPOK_HUKUM, kelompokBab: A.KELOMPOK_BAB, contoh: CONTOH, soal: SOAL, tuhfah: A.TUHFAH_BAB, topik: A.TOPIK,
    videoBab: re(A.KATA_VIDEO), videoMateri: re(A.KATA_MATERI), tanyaBab: masalah.map(m => [m.id, m.tj.split("/")[0]]),
    huruf: B.HURUF, makhraj: B.MAKHRAJ, warnaMakhraj: B.WARNA_MAKHRAJ, tema: B.TEMA, grup: B.GRUP, ebook: B.EBOOK, kaitIqra: ["qalqalah", "mad", "mim-sukun", "nun-sukun", "waqaf", "jalalah", "alif-lam"],
    peta: P.PETA.map(p => ({ ...p, video: p.video.source })), warnaHukum: P.WARNA_HUKUM, namaWarna: P.NAMA_WARNA,
    titik: G.TITIK, hurufTitik: G.HURUF_TITIK, gambarMateri: G.GAMBAR_MATERI, lidah: G.LIDAH, labelTitik: G.LABEL, bentuk: G.BENTUK,
    dasar: Object.fromEntries(Object.entries(M.DASAR).filter(([k]) => k !== "cincin").map(([k, d]) => [k, (Array.isArray(d) ? d : [d]).flatMap(x => titikJalur(x))])), zona: Object.fromEntries(Object.entries(M.ZONA).map(([k, d]) => [k, titikJalur(d)])),
    sinonim: C.SINONIM_TJ, buang: [...C.BUANG],
  };
  const teks = JSON.stringify(data);
  if (data.bab.length < 15 || !masalah.length) throw new Error("isi tajwid kurang");
  const n = tulis("tajwid", JSON.parse(teks));
  const { SIFAT, default: huruf } = await muat("ebook_huruf"), iq = await muat("ebook_iqro"), { LATIH } = await muat("ebook_latihan");
  tulis("ebook", { buku: { dasar: (await muat("ebook_dasar")).default, tilawah: (await muat("ebook_tilawah")).default, huruf, mengajar: iq.mengajar, konsep: iq.konsep }, SIFAT, LATIH });
  return { byte: n, bab: data.bab.length };
}
