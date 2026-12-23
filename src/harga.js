// v9.47 Harga acuan untuk PERKIRAAN biaya (dicek 23 Des 2026). Tagihan sebenarnya selalu dari Google. Ubah di sini bila harga berubah.
// Gemini: dolar per 1 juta token [masuk, keluar]; harga 3.6/3.8 Flash naik mulai 1 Januari 2027.
const AI = { "gemini-3.6-flash": [0.75, 3.75, 1.5, 7.5], "gemini-3.8-flash": [0.75, 3.75, 1.5, 7.5], "gemini-3.5-flash-lite": [0.3, 2.5], "gemini-2.5-flash": [0.3, 2.5] };
export const KURS = 18400; // rupiah per dolar, dibulatkan dari kurs BI pekan ketiga Desember 2026
// Firestore: jatah gratis per hari dan harga per 100 ribu di atasnya (dolar)
export const JATAH = { r: 50000, w: 20000, d: 20000 }, HARGA_DB = { r: 0.03, w: 0.09, d: 0.01 };
export function rupiahAI(model, i, o, bln) {
  const h = AI[model] || AI["gemini-3.6-flash"], baru = bln >= "2027-01" && h.length > 2 ? 2 : 0;
  return (i * h[baru] + o * h[baru + 1]) / 1e6 * KURS;
}
export const rupiahDB = hari => Object.keys(JATAH).reduce((a, k) => a + Math.max(0, (hari[k] || 0) - JATAH[k]) / 1e5 * HARGA_DB[k], 0) * KURS;
