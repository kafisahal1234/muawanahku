// v9.2 Suara Kuis Islami (permintaan pengguna 22 Des 2026: "ada suaranya"). Semua bunyi dibuat langsung oleh HP (Web Audio, tanpa berkas):
// tetes air, ketukan kayu, desir daun, dengung lebah, rebana, burung pagi, jangkrik malam. v9.3 (pengguna: "musik … ada yang bicara, ada tombolnya bisa dimatikan"):
// musik petikan gambus dan rebana (lagunya disusun sendiri) + suara orang Indonesia bawaan HP yang memuji/menyemangati; HP tanpa suara Indonesia = diam.
// Bacaan ayat = rekaman qari (yang sudah diunduh di HP dulu, lalu everyayah.com). Selama ayat dibacakan, semua bunyi lain, musik, dan suara orang diam.
// Pilihan di HP: mq:kuis-suara {on, musik, bicara, efek, alam, ayat}.
import { useState, useEffect } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
import * as L from "./logic.js";
import { qoriKini, status as statusMurottal, jeda as jedaMurottal } from "./murottal.js";
import * as UN from "./murottal_unduh.js";

const KUNCI = "mq:kuis-suara", BAWAAN = { on: 1, musik: 1, bicara: 1, efek: 1, alam: 1, ayat: 1 };
let _p = null; export const pilihan = () => { if (!_p) { try { _p = { ...BAWAAN, ...JSON.parse(localStorage.getItem(KUNCI) || "{}") }; } catch (e) { _p = { ...BAWAAN }; } } return _p; };
const kabari = () => { try { dispatchEvent(new Event("mq-kuis-suara")); } catch (e) { } };
export function aturSuara(x) { _p = { ...pilihan(), ...x }; try { localStorage.setItem(KUNCI, JSON.stringify(_p)); } catch (e) { } if (!_p.on || !_p.ayat) hentiAyat(); if (!_p.on || !_p.bicara) hentiBicara(); aturAlam(); kabari(); }
export function useSuara() { const [, set] = useState(0); useEffect(() => { const f = () => set(n => n + 1); addEventListener("mq-kuis-suara", f); return () => removeEventListener("mq-kuis-suara", f); }, []); return pilihan(); }

// ---------- bahan bunyi ----------
// tiap bahan: (alat, waktu mulai, …); alat = {c: AudioContext, o: tujuan, d: derau}
const amplop = (A, t, naik, lama, kuat) => { const g = A.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, kuat), t + naik); g.gain.exponentialRampToValueAtTime(0.0001, t + naik + lama); g.connect(A.o); return g; };
const gelombang = (A, jenis, t, lama, g, f) => { const o = A.c.createOscillator(); o.type = jenis; f(o.frequency); o.connect(g); o.start(t); o.stop(t + lama + 0.05); return o; };
const derau = (A, t, lama, g, jenis, f0, f1, q = 1) => { const s = A.c.createBufferSource(), k = A.c.createBiquadFilter(); s.buffer = A.d; s.loop = true; k.type = jenis; k.Q.value = q; k.frequency.setValueAtTime(f0, t); if (f1) k.frequency.exponentialRampToValueAtTime(f1, t + lama); s.connect(k).connect(g); s.start(t, Math.random()); s.stop(t + lama + 0.05); };
const tetes = (A, t, f, v = 0.3) => { gelombang(A, "sine", t, 0.24, amplop(A, t, 0.006, 0.22, v), p => { p.setValueAtTime(f * 0.62, t); p.exponentialRampToValueAtTime(f * 1.22, t + 0.07); }); gelombang(A, "sine", t + 0.05, 0.13, amplop(A, t + 0.05, 0.004, 0.11, v * 0.22), p => p.setValueAtTime(f * 2.4, t + 0.05)); };
const kayu = (A, t, f, v = 0.3) => { gelombang(A, "triangle", t, 0.08, amplop(A, t, 0.003, 0.075, v), p => { p.setValueAtTime(f * 1.15, t); p.exponentialRampToValueAtTime(f, t + 0.03); }); derau(A, t, 0.03, amplop(A, t, 0.002, 0.025, v * 0.5), "bandpass", f * 3, 0, 1.4); };
const dum = (A, t, v = 0.6) => { gelombang(A, "sine", t, 0.34, amplop(A, t, 0.005, 0.3, v), p => { p.setValueAtTime(175, t); p.exponentialRampToValueAtTime(88, t + 0.13); }); derau(A, t, 0.05, amplop(A, t, 0.002, 0.045, v * 0.35), "lowpass", 900); };
const tak = (A, t, v = 0.3) => { derau(A, t, 0.07, amplop(A, t, 0.002, 0.06, v), "bandpass", 1900, 1300, 1.1); gelombang(A, "sine", t, 0.07, amplop(A, t, 0.002, 0.06, v * 0.6), p => p.setValueAtTime(430, t)); };
const daun = (A, t, v = 0.4) => [0, 0.09, 0.2].forEach((j, i) => derau(A, t + j, 0.16, amplop(A, t + j, 0.05, 0.1, v * (1 - i * 0.22)), "bandpass", 3400 + i * 900, 5200, 0.8));
const dengung = (A, t, lama = 0.5, v = 0.07) => { const g = amplop(A, t, lama * 0.35, lama * 0.6, v), k = A.c.createBiquadFilter(); k.type = "lowpass"; k.frequency.value = 950; k.connect(g); [188, 193].forEach(f => gelombang(A, "sawtooth", t, lama, k, p => { p.setValueAtTime(f, t); p.linearRampToValueAtTime(f * 1.28, t + lama * 0.45); p.linearRampToValueAtTime(f * 0.94, t + lama); })); };
const kicau = (A, t, v = 0.035) => { const n = 2 + Math.floor(Math.random() * 4), d = 2700 + Math.random() * 1500; for (let i = 0; i < n; i++) { const m = t + i * (0.1 + Math.random() * 0.05), f = d * (1 + Math.random() * 0.18); gelombang(A, "sine", m, 0.08, amplop(A, m, 0.018, 0.06, v), p => { p.setValueAtTime(f, m); p.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.32 : 0.78), m + 0.07); }); } };
const jangkrik = (A, t, v = 0.014) => { for (let i = 0; i < 3; i++) { const m = t + i * 0.055; gelombang(A, "sine", m, 0.045, amplop(A, m, 0.01, 0.034, v), p => p.setValueAtTime(4350, m)); } };
// petikan gambus: dua senar kembar yang cepat redup + ketukan kuku
const petikan = (A, t, f, v = 0.2, lama = 0.7) => { const k = A.c.createBiquadFilter(), g = amplop(A, t, 0.004, lama, v); k.type = "lowpass"; k.Q.value = 1.2; k.frequency.setValueAtTime(Math.min(5200, f * 7), t); k.frequency.exponentialRampToValueAtTime(Math.max(240, f * 1.6), t + lama * 0.6); k.connect(g); gelombang(A, "sawtooth", t, lama, k, p => p.setValueAtTime(f, t)); gelombang(A, "triangle", t, lama, k, p => p.setValueAtTime(f * 1.004, t)); derau(A, t, 0.02, amplop(A, t, 0.001, 0.018, v * 0.25), "bandpass", 2600, 0, 1); };
const tepuk = (A, t, v = 0.3) => [0, 0.012, 0.026].forEach((j, i) => derau(A, t + j, 0.09, amplop(A, t + j, 0.002, i === 2 ? 0.085 : 0.012, v), "bandpass", 1250, 0, 0.9));
const NADA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const nada = i => NADA[Math.max(0, Math.min(NADA.length - 1, i))];

// ---------- daftar bunyi ----------
const BUNYI = {
  ketuk: (A, t) => kayu(A, t, 620, 0.5), pilih: (A, t) => kayu(A, t, 820, 0.5), batal: (A, t) => kayu(A, t, 430, 0.5),
  kata: (A, t, i) => tetes(A, t, nada(i), 0.26), // kata demi kata: tetesnya makin tinggi
  benar: (A, t, i) => { const m = Math.min(4, Math.max(0, i - 1)); tetes(A, t, nada(m), 0.26); tetes(A, t + 0.1, nada(m + 2), 0.28); tetes(A, t + 0.21, nada(m + 4), 0.3); petikan(A, t + 0.21, nada(m + 4) / 2, 0.13, 0.6); petikan(A, t + 0.21, nada(m + 2) / 2, 0.1, 0.6); if (i >= 3) [0.36, 0.52, 0.6].forEach(j => tepuk(A, t + j, 0.24)); },
  salah: (A, t) => { kayu(A, t, 250, 0.32); kayu(A, t + 0.13, 196, 0.32); },
  bintang: (A, t, i) => { tetes(A, t, nada(3 + i), 0.3); tetes(A, t + 0.07, nada(5 + i), 0.18); },
  lulus: (A, t, i) => { [[0, 1], [0.2, 0], [0.32, 0], [0.5, 1], [0.7, 0], [0.86, 1], [0.86, 0]].forEach(([m, d]) => (d ? dum(A, t + m, 0.5) : tak(A, t + m, 0.24))); if (i >= 2) [0.2, 0.5, 0.86, 1.16, 1.3, 1.44].forEach(m => tepuk(A, t + m, 0.2)); if (i >= 3) [[1.1, 1], [1.24, 0], [1.34, 0], [1.44, 1], [1.44, 0]].forEach(([m, d]) => (d ? dum(A, t + m, 0.5) : tak(A, t + m, 0.24))); }, // rebana
  kurang: (A, t) => { dum(A, t, 0.32); tetes(A, t + 0.24, nada(2), 0.18); tetes(A, t + 0.4, nada(1), 0.16); },
  tingkat: (A, t) => [0, 1, 2, 3, 4, 5].forEach(i => tetes(A, t + i * 0.075, nada(i + 2), 0.2)),
  kartu: (A, t) => { derau(A, t, 0.11, amplop(A, t, 0.03, 0.08, 0.5), "bandpass", 1300, 3400, 0.9); kayu(A, t + 0.1, 900, 0.2); },
  geser: (A, t) => derau(A, t, 0.17, amplop(A, t, 0.04, 0.13, 0.6), "bandpass", 900, 2800, 0.8),
  petik: (A, t, i) => { kayu(A, t, 700, 0.18); derau(A, t, 0.08, amplop(A, t, 0.01, 0.07, 0.08), "bandpass", 4200); kayu(A, t + 0.42, 330, 0.24); tetes(A, t + 0.44, nada(i + 1), 0.2); },
  daun: (A, t) => daun(A, t), lebah: (A, t) => dengung(A, t), siram: (A, t) => [0, 1, 2].forEach(i => tetes(A, t + i * 0.09, 700 + i * 130, 0.13)),
};

// ---------- mesin ----------
let _a = null, _qari = "";
const buatDerau = c => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
function rangkai(c) { // tujuan → sedikit gema → pembatas keras
  const o = c.createGain(), b = c.createDynamicsCompressor(), g = c.createDelay(0.4), u = c.createGain(), s = c.createBiquadFilter(); o.gain.value = 1.7; b.threshold.value = -14; b.ratio.value = 8;
  g.delayTime.value = 0.13; u.gain.value = 0.2; s.type = "lowpass"; s.frequency.value = 2400; o.connect(b); o.connect(g).connect(s).connect(u).connect(b); u.connect(g); b.connect(c.destination); return { c, o, d: buatDerau(c) };
}
function mesin() { try { if (!_a) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; _a = rangkai(new C()); } if (_a.c.state !== "running" && !document.hidden) _a.c.resume(); return _a; } catch (e) { return null; } }
const tenangDulu = () => !!_qari || statusMurottal().main; // ayat sedang dibacakan → jangan ada bunyi lain
export function bunyi(n, i = 0, jeda = 0) {
  const p = pilihan(); if (!p.on || !p.efek || tenangDulu() || document.hidden) return;
  try { const A = mesin(); if (A) BUNYI[n](A, A.c.currentTime + 0.01 + jeda, i); } catch (e) { }
}

// ---------- musik ----------
// lagu susunan sendiri, 8 ketuk per birama; angka = tangga nada, "-" = diam. siang: riang (mayor), malam: tenang (minor).
const LAGU = {
  siang: { bpm: 100, dasar: 293.66, tangga: [0, 2, 4, 5, 7, 9, 11], bas: [0, 3, 0, 4, 0, 3, 4, 0, 5, 3, 0, 4, 5, 3, 4, 0],
    nada: ["0-2-4-54", "5-4-3---", "2-3-2-10", "1---4---", "0-2-4-54", "5-7-5-4-", "3-4-3-21", "0-------", "7-7-6-54", "5---3---", "4-5-4-32", "1-2-4---", "7-6-5-4-", "5-4-3---", "2-3-1-21", "0-------"] },
  malam: { bpm: 80, dasar: 220, tangga: [0, 2, 3, 5, 7, 8, 10], bas: [0, 5, 3, 0, 0, 5, 4, 0, 2, 6, 3, 0, 5, 3, 4, 0],
    nada: ["4---2-34", "5---4---", "3-2-1-3-", "2-------", "0-2-4---", "5-4-3-2-", "1-3-2-1-", "0-------", "4---6-54", "6---4---", "5-4-3-5-", "4-------", "5-4-3---", "3-2-1---", "1-2-3-1-", "0-------"] },
};
let _musik = null;
function birama(A, m, t) { // satu birama; m.o = pengatur keras musik
  const g = LAGU[m.l], s = 30 / g.bpm, i = m.i % 16, B = { ...A, o: m.o }, f = n => g.dasar * Math.pow(2, (g.tangga[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7)) / 12), ulang = Math.floor(m.i / 16) % 2, b = g.bas[i];
  [...g.nada[i]].forEach((x, k) => { if (x !== "-") petikan(B, t + k * s + Math.random() * 0.008, f(+x), k % 4 ? 0.16 : 0.2, s * 2.6); });
  petikan(B, t, f(b) / 2, 0.2, s * 4); petikan(B, t + 4 * s, f(b + 4) / 2, 0.13, s * 3.4);
  if (ulang || i > 7) [2, 6].forEach(k => petikan(B, t + k * s, f(b + 2), 0.07, s * 1.8));
  if (m.i > 1) (m.l === "siang" ? [[0, 1], [3, 0], [4, 1], [6, 0], [7, 0]] : [[0, 1], [4, 0], [6, 0]]).forEach(([k, d]) => (d ? dum(B, t + k * s, 0.2) : tak(B, t + k * s, 0.085)));
  return 8 * s;
}
function aturMusik() {
  const p = pilihan(), jalan = _layar > 0 && p.on && p.musik && !tenangDulu() && !document.hidden && _a;
  if (!jalan) { if (_musik) { const x = _musik; _musik = null; clearTimeout(x.j); _birama = x.i; try { x.o.gain.cancelScheduledValues(0); x.o.gain.setTargetAtTime(0.0001, _a.c.currentTime, 0.1); setTimeout(() => { try { x.o.disconnect(); } catch (e) { } }, 900); } catch (e) { } } return; }
  if (_musik) { _musik.o.gain.setTargetAtTime(_bicara ? 0.1 : 0.4, _a.c.currentTime, 0.12); return; }
  try {
    const A = mesin(), o = A.c.createGain(); o.gain.value = 0.0001; o.gain.setTargetAtTime(0.4, A.c.currentTime, 0.6); o.connect(A.o); const m = _musik = { o, i: _birama - (_birama % 8), l: malam() ? "malam" : "siang", t: A.c.currentTime + 0.12, j: 0 };
    const lagi = () => { if (_musik !== m) return; if (m.t < A.c.currentTime) m.t = A.c.currentTime + 0.05; while (m.t < A.c.currentTime + 0.9) { m.t += birama(A, m, m.t); m.i++; } m.j = setTimeout(lagi, 300); }; lagi();
  } catch (e) { }
}
let _birama = 0;

// ---------- suara orang (bawaan HP) ----------
let _bicara = 0, _suara = null, _bj = 0;
const cariSuara = () => { try { const l = speechSynthesis.getVoices().filter(v => /^(id|in)([-_]|$)/i.test(v.lang)); _suara = l.find(v => /natural|premium|enhanced|google/i.test(v.name)) || l.find(v => v.localService) || l[0] || null; } catch (e) { } return _suara; };
if (typeof speechSynthesis !== "undefined") { cariSuara(); try { speechSynthesis.addEventListener("voiceschanged", () => { cariSuara(); kabari(); }); } catch (e) { } }
export const bisaBicara = () => !!(_suara || cariSuara());
export function hentiBicara() { clearTimeout(_bj); if (!_bicara) return; _bicara = 0; try { speechSynthesis.cancel(); } catch (e) { } aturMusik(); }
/** mengucapkan kalimat pendek; musik mengecil selama bicara. Diam bila ayat sedang dibacakan. */
export function bicara(t) {
  const p = pilihan(); if (!t || !p.on || !p.bicara || tenangDulu() || document.hidden || !bisaBicara()) return false;
  try {
    hentiBicara(); const no = ++_nb, u = new SpeechSynthesisUtterance(t.replace(/MasyaAllah/g, "Masya Allah")), usai = () => { if (no === _nb && _bicara) { _bicara = 0; clearTimeout(_bj); aturMusik(); } };
    u.voice = _suara; u.lang = _suara.lang; u.rate = 1.02; u.pitch = 1.12; u.onend = u.onerror = usai; _bicara = no; aturMusik(); speechSynthesis.speak(u); _u = u; _bj = setTimeout(usai, 1500 + t.length * 95); return true;
  } catch (e) { _bicara = 0; return false; }
}
let _nb = 0, _u = null; // _u: disimpan supaya tidak dibuang browser sebelum selesai bicara
const SEMANGAT = ["Belum tepat. Tidak apa-apa.", "Hampir. Ayo coba lagi.", "Belum tepat, tetap semangat.", "Tidak apa-apa, kita belajar lagi."];
let _is = 0; export const semangat = () => bicara(SEMANGAT[_is++ % SEMANGAT.length]);

// ---------- suasana kebun ----------
let _layar = 0, _alam = null, _jam = 0;
const malam = () => { const j = L.sekarangWib().getHours(); return j < 5 || j >= 18; };
function aturAlam() {
  aturMusik();
  const p = pilihan(), jalan = _layar > 0 && p.on && p.alam && !tenangDulu() && !document.hidden && _a;
  if (!jalan) { clearTimeout(_jam); _jam = 0; if (_alam) { const x = _alam; _alam = null; try { x.g.gain.cancelScheduledValues(0); x.g.gain.setTargetAtTime(0.0001, _a.c.currentTime, 0.12); setTimeout(() => { try { x.s.stop(); } catch (e) { } }, 700); } catch (e) { } } return; }
  if (_alam) return;
  try {
    const A = mesin(), s = A.c.createBufferSource(), k = A.c.createBiquadFilter(), g = A.c.createGain(), l = A.c.createOscillator(), lg = A.c.createGain(); s.buffer = A.d; s.loop = true; k.type = "lowpass"; k.frequency.value = 420; g.gain.value = 0.0001; g.gain.setTargetAtTime(0.014, A.c.currentTime, 1.2);
    l.frequency.value = 0.11; lg.gain.value = 170; l.connect(lg).connect(k.frequency); l.start(); s.connect(k).connect(g).connect(A.o); s.start(); s.onended = () => { try { l.stop(); } catch (e) { } }; _alam = { s, g };
    const lagi = () => { if (!_alam) return; const t = A.c.currentTime + 0.05; if (malam()) { jangkrik(A, t); if (Math.random() < 0.6) jangkrik(A, t + 0.42); _jam = setTimeout(lagi, 900 + Math.random() * 1500); } else { kicau(A, t); _jam = setTimeout(lagi, 2600 + Math.random() * 5200); } }; _jam = setTimeout(lagi, 900);
  } catch (e) { }
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) { aturAlam(); hentiAyat(); hentiBicara(); if (_a) _a.c.suspend().catch(() => { }); } else if (_a && _layar) { _a.c.resume().catch(() => { }); aturAlam(); } });
  addEventListener("mq-murottal", () => { if (_a) aturAlam(); });
}
/** dipasang di kepala setiap layar kuis: suasana kebun mulai setelah sentuhan pertama dan berhenti saat kuis ditutup */
export function useSuasana() {
  useEffect(() => { _layar++; const f = () => { if (pilihan().on) { mesin(); aturAlam(); } }; addEventListener("pointerdown", f, { passive: true }); addEventListener("keydown", f); if (_a) f(); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", f); _layar--; setTimeout(() => { if (!_layar) { aturAlam(); hentiAyat(); hentiBicara(); _birama = 0; } }, 250); }; }, []);
}

// ---------- bacaan qari ----------
let _el = null, _no = 0, _url = "", _jd = 0;
const senyap = () => { const n = 400, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); s(0, "RIFF"); v.setUint32(4, 36 + n, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, "data"); v.setUint32(40, n, true); return "data:audio/wav;base64," + btoa(String.fromCharCode(...b)); };
/** dipanggil di dalam ketukan supaya iPhone mengizinkan ayat diputar sesaat kemudian */
export function izinAyat() { const p = pilihan(); if (_el || !p.on || !p.ayat) return; try { _el = new Audio(senyap()); const q = _el.play(); if (q && q.catch) q.catch(() => { }); } catch (e) { } }
const tiga = n => String(n).padStart(3, "0"), alamat = (s, a) => `https://everyayah.com/data/${qoriKini().folder}/${tiga(s)}${tiga(a)}.mp3`;
export const ayatMain = () => _qari;
let _tuntas = ""; /** ayat terakhir yang benar-benar selesai dibacakan (bukan dihentikan atau gagal) */
export const ayatTuntas = () => _tuntas;
export function hentiAyat() { _no++; clearTimeout(_jd); if (!_qari) return; _qari = ""; try { _el.pause(); } catch (e) { } if (_url) { URL.revokeObjectURL(_url); _url = ""; } aturAlam(); kabari(); }
/** membacakan satu ayat; hasil: "main" | "gagal" | "batal" */
export async function bacaAyat(s, a) {
  hentiAyat(); _tuntas = ""; hentiBicara(); if (statusMurottal().main) jedaMurottal(); const no = ++_no; _qari = `${s}:${a}`; aturAlam(); kabari(); if (!_el) _el = new Audio(); const el = _el;
  el.onended = () => { if (no === _no) { _tuntas = `${s}:${a}`; hentiAyat(); } }; el.onerror = null;
  try {
    const q = qoriKini().id; let b = null; try { b = await UN.ayatLokal(q, s, a); } catch (e) { } if (no !== _no) return "batal";
    if (b) _url = URL.createObjectURL(b); el.src = b ? _url : alamat(s, a); await el.play(); return no === _no ? "main" : "batal";
  } catch (e) { if (no !== _no) return "batal"; hentiAyat(); return "gagal"; }
}
/** otomatis setelah jawaban benar: menunggu bunyi benar selesai; diam bila pilihannya dimatikan, tanpa sinyal, atau murottal sedang diputar */
export function bacaNanti(s, a, ms = 750) { const p = pilihan(); if (!p.on || !p.ayat || statusMurottal().main) return; clearTimeout(_jd); const mulai = Date.now(), f = () => { if (_bicara && Date.now() - mulai < 4500) _jd = setTimeout(f, 150); else bacaAyat(s, a); }; _jd = setTimeout(f, ms); } // menunggu suara orang selesai
export function siapkanAyat(s, a) { try { if (!UN.punyaLokal(qoriKini().id, s, a)) { const x = new Audio(); x.preload = "auto"; x.src = alamat(s, a); } } catch (e) { } }

// ---------- tombol ----------
export const Gelombang = () => html`<span class="ks-gel" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
export function TombolSuara() {
  const p = useSuara(), [buka, setBuka] = useState(false); return html`<button type="button" class="kl-x ks-t" aria-label=${p.on ? "Atur suara" : "Suara mati, atur suara"} onClick=${() => { bunyi("ketuk"); setBuka(true); }}><${Icon} n=${p.on ? "volume" : "volumeX"} s=${22} w=${2.2} /></button><${AturSuara} open=${buka} onClose=${() => setBuka(false)} />`;
}
/** membacakan soal dengan suara Indonesia di HP; tidak tampil bila HP tidak punya suaranya. Bila suara sedang mati, dinyalakan dulu (hanya suara orang) */
export function TombolBacakan({ t, label = "Bacakan" }) {
  useSuara(); if (!t || !bisaBicara()) return null;
  return html`<button type="button" class="qz-baca" onClick=${() => { const p = pilihan(); if (!p.on) aturSuara({ on: 1, musik: 0, efek: 0, alam: 0, ayat: 0, bicara: 1 }); else if (!p.bicara) aturSuara({ bicara: 1 }); bicara(t); }}><${Icon} n="volume" s=${18} w=${2.2} />${label}</button>`;
}
export function TombolAyat({ s, a, label = "Dengarkan" }) {
  useSuara(); const [gagal, setGagal] = useState(false), main = _qari === `${s}:${a}`;
  return html`<button type="button" class=${main ? "main" : ""} onClick=${async () => { setGagal(false); if (main) hentiAyat(); else if (await bacaAyat(s, a) === "gagal") setGagal(true); }}>${main ? html`<${Gelombang} />` : html`<${Icon} n="volume" s=${18} />`}${main ? "Hentikan" : gagal ? "Perlu sinyal" : label}</button>`;
}
const SAKLAR = [["musik", "Musik", "Petikan gambus dan rebana"], ["bicara", "Suara orang", "Memuji saat benar, menyemangati saat keliru"], ["efek", "Bunyi permainan", "Tetes air, ketukan kayu, dan tepuk tangan"], ["alam", "Suasana kebun", "Angin, burung, dan jangkrik di malam hari"], ["ayat", "Bacaan ayat otomatis", "Dibacakan qari setelah jawaban benar. Perlu sinyal, kecuali sudah diunduh"]];
export function AturSuara({ open, onClose }) {
  const p = useSuara(), tombol = (k, n, ket, on, f, kelas) => html`<button type="button" key=${k} class=${kelas} role="switch" aria-checked=${on} onClick=${f}><span><b>${n}</b><small>${ket}</small></span><i class=${on ? "on" : ""} aria-hidden="true"></i></button>`;
  return html`<${Sheet} open=${open} onClose=${onClose} title="Suara kuis"><div class="ks-atur">${tombol("on", "Semua suara", p.on ? "Matikan untuk main tanpa suara" : "Sekarang tanpa suara", !!p.on, () => { aturSuara({ on: p.on ? 0 : 1 }); bunyi("bintang"); }, "semua")}
    ${SAKLAR.map(([k, n, ket]) => tombol(k, n, k === "bicara" && !bisaBicara() ? "HP ini belum punya suara bahasa Indonesia" : ket, !!(p.on && p[k]), () => { aturSuara(p.on ? { [k]: p[k] ? 0 : 1 } : { on: 1, musik: 0, bicara: 0, efek: 0, alam: 0, ayat: 0, [k]: 1 }); if (k === "bicara") bicara("Alhamdulillah, ayo bermain."); else bunyi("pilih"); }, ""))}</div></${Sheet}>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisSuara = { BUNYI, rangkai, jangkrik, kicau, bunyi, pilihan, alam: () => !!_alam, musik: () => !!_musik, bicara, LAGU, birama, qari: ayatMain, bacaAyat, layar: () => _layar };
