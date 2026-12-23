// Acak berbenih (soal kuis sama untuk benih yang sama); tanpa impor lain supaya bisa dipakai tools/ juga.
export function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
export function acak(arr, seed) { const a = [...arr], r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const ambil = (r, l) => l[Math.floor(r() * l.length)];
export function susun(r, benar, salah) { const op = acak([benar, ...salah], Math.floor(r() * 1e9)); return { opsi: op, benar: op.indexOf(benar) }; }
