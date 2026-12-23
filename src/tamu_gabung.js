// Menggabungkan simpanan tamu dari server (a) dengan isi HP (b): {kunci localStorage: teks}. Tidak ada kemajuan yang hilang dari salah satunya.
const objek = v => !!v && typeof v === "object" && !Array.isArray(v);
function satu(a, b) {
  if (a === undefined || a === null) return b; if (b === undefined || b === null) return a;
  if (typeof a === "number" && typeof b === "number") return Math.max(a, b);
  if (Array.isArray(a) && Array.isArray(b)) { const ada = new Set(a.map(x => JSON.stringify(x))); return [...a, ...b.filter(x => !ada.has(JSON.stringify(x)))].slice(0, Math.max(a.length, b.length, 60)); }
  if (objek(a) && objek(b)) { const o = { ...b }; Object.keys(a).forEach(k => { o[k] = satu(a[k], b[k]); }); return o; }
  return a;
}
export function gabungTamu(a, b) {
  const o = { ...b }, G = "mq:mk-geser", beda = a[G] !== undefined && b[G] !== undefined && a[G] !== b[G]; // nomor halaman kitab beda tahap: coretan tidak dicampur
  Object.keys(a).forEach(k => {
    if (beda && k.startsWith("mq:mk-") && b[k] !== undefined) return;
    if (b[k] === undefined || a[k] === b[k]) { o[k] = a[k]; return; }
    try { o[k] = JSON.stringify(satu(JSON.parse(a[k]), JSON.parse(b[k]))); } catch (e) { o[k] = a[k]; }
  });
  return o;
}
