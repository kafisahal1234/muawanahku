// v9.50 Suara kuis dibuat ulang (pengguna 23 Des 2026: suara orangnya kaku dan mengantuk, bunyinya lesu).
// Suara orang = rekaman (aset_suara/kata, tools/suara/buat.mjs), musik dan bunyi = tools/suara/musik.py. Diputar lewat Web Audio dari hosting sendiri dan tersimpan di HP.
// Suara bawaan HP hanya dipakai bila pengguna menekan "Bacakan" pada soal yang belum ada rekamannya.
// Bacaan ayat = rekaman qari (yang sudah diunduh di HP dulu, lalu everyayah.com). Selama ayat dibacakan, musik, bunyi, dan suara orang diam.
// Pilihan di HP: mq:kuis-suara {on, musik, bicara, efek, ayat}.
import { useState, useEffect } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
import { sidikKata, idTokoh } from "./kuis_kata.js";
import { qoriKini, status as statusMurottal, jeda as jedaMurottal } from "./murottal.js";
import * as UN from "./murottal_unduh.js";

// v11.2 (pengguna: "volume suara musiknya bisa custom"): keras tiap saluran 0–1 (vMusik, vBicara, vEfek); keras keseluruhan tetap tombol volume HP
const KUNCI = "mq:kuis-suara", BAWAAN = { on: 1, musik: 1, bicara: 1, efek: 1, ayat: 1, vMusik: 0.6, vBicara: 1, vEfek: 0.8 };
const kv = k => { const v = Number(pilihan()[k]); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; };
let _p = null; export const pilihan = () => { if (!_p) { try { _p = { ...BAWAAN, ...JSON.parse(localStorage.getItem(KUNCI) || "{}") }; } catch (e) { _p = { ...BAWAAN }; } } return _p; };
const kabari = () => { try { dispatchEvent(new Event("mq-kuis-suara")); } catch (e) { } };
export function aturSuara(x) { _p = { ...pilihan(), ...x }; if (_orang && _orang.g && "vBicara" in x) try { _orang.g.gain.value = 1.25 * kv("vBicara"); } catch (e) { } try { localStorage.setItem(KUNCI, JSON.stringify(_p)); } catch (e) { } if (!_p.on || !_p.ayat) hentiAyat(); if (!_p.on || !_p.bicara) hentiBicara(); aturMusik(); kabari(); }
export function useSuara() { const [, set] = useState(0); useEffect(() => { const f = () => set(n => n + 1); addEventListener("mq-kuis-suara", f); return () => removeEventListener("mq-kuis-suara", f); }, []); return pilihan(); }

// ---------- mesin dan berkas ----------
let _a = null, _qari = "", _layar = 0;
function mesin() {
  try {
    if (!_a) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; const c = new C({ latencyHint: "balanced" }), o = c.createGain(), e = c.createGain(), b = c.createDynamicsCompressor(); b.threshold.value = -8; b.ratio.value = 6; b.attack.value = 0.003; b.release.value = 0.18; e.connect(o); o.connect(b).connect(c.destination); _a = { c, o, e }; }
    if (_a.c.state !== "running" && !document.hidden) _a.c.resume(); return _a;
  } catch (e) { return null; }
}
const V = "?v=" + __SUARAV__, _isi = new Map(), alamatSuara = f => "suara/" + f + V;
// v24.7 rekaman kalimat dibuka menjadi suara mentah yang besar: yang lama tidak dipakai dibuang supaya HP ber-RAM kecil tidak tersendat
const BATAS_KATA = 48, rapikanIsi = () => { const k = [..._isi.keys()].filter(f => f.startsWith("kata/")); for (const f of k.slice(0, Math.max(0, k.length - BATAS_KATA))) _isi.delete(f); };
/** berkas suara → AudioBuffer (disimpan; yang gagal dicoba lagi lain kali) */
function ambil(f) {
  if (_isi.has(f)) { const j = _isi.get(f); _isi.delete(f); _isi.set(f, j); return j; } const A = mesin(); if (!A) return Promise.resolve(null);
  const j = fetch(alamatSuara(f)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ya, tidak) => { const q = A.c.decodeAudioData(b, ya, tidak); if (q && q.catch) q.catch(tidak); })).then(b => { b.mulai = awalBunyi(b); j.b = b; return b; }).catch(() => { _isi.delete(f); return null; });
  _isi.set(f, j); rapikanIsi(); return j;
}
/** detik bunyi pertama terdengar: mp3 selalu diawali sedikit senyap, dan ketukan harus terasa langsung */
const awalBunyi = b => { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.2); let i = 0; while (i < n && Math.abs(d[i]) < 0.012) i++; return i < n ? Math.max(0, i / b.sampleRate - 0.003) : 0; };
function putar(b, { v = 1, jeda = 0, laju = 1, ke } = {}) { const A = _a, s = A.c.createBufferSource(), g = A.c.createGain(); s.buffer = b; s.playbackRate.value = laju; g.gain.value = v; s.connect(g).connect(ke || A.o); s.start(A.c.currentTime + jeda, b.mulai || 0); return { s, g }; }
const tenangDulu = () => !!_qari || statusMurottal().main; // ayat sedang dibacakan → jangan ada bunyi lain

// ---------- bunyi permainan ----------
const NADA = [0, 2, 4, 7, 9, 12, 14, 16, 19], naik = i => Math.pow(2, NADA[Math.max(0, Math.min(NADA.length - 1, i))] / 12), batas = (i, a, b) => Math.max(a, Math.min(b, i));
/** nama bunyi → [berkas, keras, laju menurut i] */
const EFEK = {
  ketuk: 0.55, pilih: 0.8, batal: 0.7, salah: 0.7, kurang: 0.7, tingkat: 1, kartu: 0.6, geser: 0.6, daun: 0.7, lebah: 0.6, siram: 0.6, runtun: 0.95, letus: 0.95,
  kata: i => ["kata", 0.8, naik(i)], petik: i => ["petik", 0.85, naik(i - 1)], bintang: i => ["bintang", 0.85, naik(i * 2)], benar: i => ["benar" + batas(i - 1, 0, 4), 0.9], lulus: i => ["lulus" + batas(i, 1, 3), 1],
};
const berkasEfek = () => [...Object.keys(EFEK).filter(k => typeof EFEK[k] === "number"), "kata", "petik", "bintang", "benar0", "benar1", "benar2", "benar3", "benar4", "lulus1", "lulus2", "lulus3"];
export function bunyi(n, i = 0, jeda = 0) {
  const p = pilihan(); if (!p.on || !p.efek || tenangDulu() || document.hidden) return; const A = mesin(), e = EFEK[n]; if (!A || !e) return;
  const [f, v, laju = 1] = typeof e === "function" ? e(i) : [n, e], t0 = A.c.currentTime; if (n === "lulus" || n === "tingkat" || n === "kurang") redamMusik(jeda + 3.2);
  ambil(`efek/${f}.mp3`).then(b => { if (!b || tenangDulu()) return; const telat = A.c.currentTime - t0; if (telat < 0.4 + jeda) try { putar(b, { v: v * kv("vEfek"), laju, ke: A.e, jeda: Math.max(0, jeda - telat) }); } catch (x) { } });
}

// ---------- musik ----------
// tiga lagu: "rumah" (menu kuis), "main" (sedang bermain), "adik" (Main bergambar)
const PUTARAN = { rumah: 128 * 60 / 116, main: 128 * 60 / 136, adik: 128 * 60 / 104 }, KERAS = { rumah: 0.42, main: 0.3, adik: 0.4 };
let _musik = null, _mau = [], _redam = 0, _jr = 0, _jedaM = 0, _jm = 0;
// v11.3 (pengguna: musik dijeda selama ada yang dibacakan): musik diam penuh saat orang bicara atau ayat dibaca, dan baru kembali sesaat setelah kalimat terakhir supaya tidak putus-putus
// v24.7 (pemilik: "suara macet-macet terus tabrakan sama musiknya"): musik tidak menyala lagi di sela dua kalimat atau saat rekaman masih diunduh, kembalinya pelan, dan bunyi permainan mengecil selama orang bicara
const NAFAS = 1600, adaKalimat = () => !!(_bicara || _urut);
const jedaMusik = ms => { _jedaM = Math.max(_jedaM, Date.now() + ms); clearTimeout(_jm); _jm = setTimeout(aturMusik, _jedaM - Date.now() + 20); };
const redamMusik = dtk => { const a = Date.now() + dtk * 1000; if (a < _redam) return; _redam = a; clearTimeout(_jr); aturMusik(); _jr = setTimeout(aturMusik, dtk * 1000 + 30); };
function berhentiMusik() { const x = _musik; _musik = null; if (!x || !x.s) return; try { x.g.gain.cancelScheduledValues(0); x.g.gain.setTargetAtTime(0, _a.c.currentTime, 0.12); x.s.stop(_a.c.currentTime + 0.7); } catch (e) { } }
function aturMusik() {
  if (_a) try { _a.e.gain.setTargetAtTime(adaKalimat() ? 0.35 : 1, _a.c.currentTime, 0.08); } catch (e) { }
  const p = pilihan(), l = _mau.length ? _mau[_mau.length - 1].l : "", jalan = _layar > 0 && l && p.on && p.musik && !tenangDulu() && !document.hidden && _a;
  if (!jalan) return berhentiMusik(); const v = KERAS[l] * 1.6 * kv("vMusik") * (adaKalimat() || Date.now() < _jedaM ? 0 : Date.now() < _redam ? 0.35 : 1);
  if (_musik && _musik.l === l) { if (_musik.g) { const G = _musik.g.gain, t = _a.c.currentTime; G.cancelScheduledValues(t); G.setTargetAtTime(v, t, v ? 0.7 : 0.06); } return; }
  berhentiMusik(); const m = _musik = { l }; Object.keys(PUTARAN).forEach(k => { if (k !== l) _isi.delete(`musik/${k}.mp3`); }); // satu lagu saja di memori
  ambil(`musik/${l}.mp3`).then(b => {
    if (_musik !== m) return; if (!b) { _musik = null; return; }
    try { const g = _a.c.createGain(), s = _a.c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.3; s.loopEnd = 0.3 + PUTARAN[l]; g.gain.value = 0; s.connect(g).connect(_a.o); s.start(0, 0.3); m.s = s; m.g = g; aturMusik(); } catch (e) { _musik = null; }
  });
}

// ---------- suara orang ----------
let _kata = null, _jk = null, _bicara = 0, _nb = 0, _orang = null, _bj = 0, _hp = null, _u = null; const _akhir = {}, _jadwal = {};
const muatKata = () => _kata ? Promise.resolve(_kata) : (_jk = _jk || fetch(alamatSuara("kata.json")).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { _kata = j.l; Object.entries(_kata).forEach(([id, x]) => { if (x.k) (_jadwal[x.k] = _jadwal[x.k] || []).push(id); }); kabari(); return _kata; }).catch(() => { _jk = null; return null; }));
const cariHp = () => { try { const l = speechSynthesis.getVoices().filter(v => /^(id|in)([-_]|$)/i.test(v.lang)); _hp = l.find(v => /natural|premium|enhanced|google/i.test(v.name)) || l.find(v => v.localService) || l[0] || null; } catch (e) { } return _hp; };
if (typeof speechSynthesis !== "undefined") { cariHp(); try { speechSynthesis.addEventListener("voiceschanged", () => { cariHp(); kabari(); }); } catch (e) { } }
const punyaRekaman = t => { const id = t[0] === "\u0000" ? t.slice(1) : sidikKata(t); /* \u0000 = uji */ return _kata && _kata[id] ? id : ""; };
/** true bila kalimat ini ada rekamannya, atau HP punya suara bahasa Indonesia */
export const bisaBicara = t => !!((t && punyaRekaman(t)) || _hp || cariHp());
// beberapa kalimat berurutan: soal lalu pilihannya, atau adegan film
let _urut = null, _ju = 0;
const siapUrut = l => l.slice(0, 3).forEach(t => { const id = punyaRekaman(t); if (id) ambil(`kata/${id}.mp3`); }); // tiga kalimat berikutnya diambil lebih dulu supaya sambungannya tidak tersendat
const lanjutUrut = () => { const u = _urut; if (!u) return; clearTimeout(_ju); _ju = setTimeout(() => { if (_urut !== u) return; const t = u.l.shift(); if (t === undefined) { _urut = null; jedaMusik(NAFAS); aturMusik(); if (u.usai) u.usai(true); return; } siapUrut(u.l); u.jalan = true; const ok = bicara(t, u.hp); u.jalan = false; if (!ok) lanjutUrut(); }, u.jeda); };
/** membacakan daftar kalimat satu per satu; usai(dibacakan) dipanggil setelah kalimat terakhir. Mengembalikan fungsi untuk menghentikannya */
export function bicaraUrut(l, { hp = false, jeda = 160, usai } = {}) { hentiBicara(); const u = _urut = { l: l.filter(Boolean), hp, jeda, usai }; aturMusik(); muatKata().then(() => { if (_urut === u) { if (mesin()) siapUrut(u.l); lanjutUrut(); } }); return () => { if (_urut === u) { _urut = null; hentiBicara(); } }; }
export function hentiBicara() { const tadi = adaKalimat(); clearTimeout(_bj); _nb++; if (_urut && !_urut.jalan) { _urut = null; clearTimeout(_ju); } if (_orang) { const x = _orang; _orang = null; try { x.g.gain.setTargetAtTime(0, _a.c.currentTime, 0.02); x.s.stop(_a.c.currentTime + 0.12); } catch (e) { } } if (!tadi) return; if (_bicara) { _bicara = 0; try { speechSynthesis.cancel(); } catch (e) { } } jedaMusik(NAFAS / 2); aturMusik(); }
export const bisaDibacakan = () => boleh();
const boleh = () => { const p = pilihan(); return p.on && p.bicara && !tenangDulu() && !document.hidden; };
const usaiBicara = no => () => { if (no === _nb && _bicara) { _bicara = 0; _orang = null; clearTimeout(_bj); jedaMusik(NAFAS); aturMusik(); lanjutUrut(); } };
function putarKata(id, jeda = 0) {
  const A = mesin(); if (!A) return false; hentiBicara(); const no = ++_nb, usai = usaiBicara(no); _bicara = no; aturMusik(); let lewat = false; _bj = setTimeout(() => { lewat = true; usai(); }, 5000 + jeda * 1000); // rekaman yang datang sesudah ini tidak diputar lagi
  ambil(`kata/${id}.mp3`).then(b => { if (no !== _nb || lewat) return; if (!b || !boleh()) return usai(); try { _orang = putar(b, { v: 1.25 * kv("vBicara"), jeda }); /* v11.2 tanpa dipercepat */ _orang.s.onended = usai; clearTimeout(_bj); _bj = setTimeout(usai, (b.duration + jeda) * 1000 + 500); } catch (e) { usai(); } }); return true;
}
/** mengucapkan satu kalimat. Tanpa rekaman: diam, kecuali hp = true (pengguna sendiri yang meminta dibacakan) */
export function bicara(t, hp = false, jeda = 0) {
  if (!t || !boleh()) return false; const id = punyaRekaman(t); if (id) return putarKata(id, jeda); if (!hp || !(_hp || cariHp())) { if (!_kata) muatKata(); return false; }
  try { hentiBicara(); const no = ++_nb, u = new SpeechSynthesisUtterance(t.replace(/MasyaAllah/g, "Masya Allah")), usai = usaiBicara(no); u.voice = _hp; u.lang = _hp.lang; u.rate = 1.02; u.pitch = 1.05; u.volume = kv("vBicara"); u.onend = u.onerror = usai; _bicara = no; aturMusik(); speechSynthesis.speak(u); _u = u; _bj = setTimeout(usai, 1500 + t.length * 95); return true; } catch (e) { _bicara = 0; return false; }
}
/** v11.2 membacakan dialog cerita baris demi baris dengan suara tiap tokoh. l = [[tokoh, kalimat]]; kini(i) dipanggil saat baris i mulai, kini(-1) saat selesai.
 *  Baris tanpa rekaman, atau suara orang dimatikan: tetap berjalan menurut panjang kalimat supaya teksnya bisa diikuti. Hasil: fungsi untuk menghentikan. */
export function bacaDialog(l, kini) {
  hentiBicara(); const no = ++_nb; let i = -1, w = 0, mati = false; const A = mesin();
  const henti = () => { mati = true; clearTimeout(w); if (_nb === no) hentiBicara(); };
  const lanjut = () => {
    if (mati || no !== _nb) return; i++; if (i >= l.length) { _bicara = 0; _orang = null; jedaMusik(NAFAS); aturMusik(); kini(-1); return; } kini(i);
    const [s, t] = l[i], id = idTokoh(s, t), ada = _kata && _kata[id], cadang = () => { w = setTimeout(lanjut, 700 + t.length * 55); };
    if (!ada || !boleh() || !A) return cadang();
    _bicara = no; aturMusik(); ambil(`kata/${id}.mp3`).then(b => { if (mati || no !== _nb) return; if (!b) return cadang(); try { if (_orang) try { _orang.s.stop(); } catch (e) { } _orang = putar(b, { v: 1.25 * kv("vBicara"), jeda: 0.05 }); _orang.s.onended = () => { if (!mati && no === _nb) w = setTimeout(lanjut, 260); }; } catch (e) { cadang(); } });
    for (const x of l.slice(i + 1, i + 3)) { const n = idTokoh(...x); if (_kata && _kata[n]) ambil(`kata/${n}.mp3`); }
  };
  muatKata().then(() => { if (!mati && no === _nb) lanjut(); }); return henti;
}
export const sedangBicara = () => !!_bicara;
export const adaDialog = l => !!(_kata && l.some(([s, t]) => _kata[idTokoh(s, t)]));
/** sorakan acak dari satu kelompok (benar, runtun, salah, mulai, menang, selesai, gagal, naik, lagi, surah); tidak mengulang yang baru saja diucapkan */
export function sorak(k, jeda = 0) { const l = _jadwal[k]; if (!boleh()) return false; if (!l) { muatKata(); return false; } const p = l.filter(x => x !== _akhir[k]), id = (p.length ? p : l)[Math.floor(Math.random() * (p.length || l.length))]; _akhir[k] = id; return putarKata(id, jeda); }
/** setelah jawaban benar: selalu di awal dan saat beruntun, selebihnya diselingi supaya tidak bosan */
export const sorakBenar = run => (run >= 3 && run % 2 ? sorak("runtun", 0.3) : run === 1 || Math.random() < 0.6 ? sorak("benar", 0.25) : false);
export const semangat = () => sorak("salah", 0.3);
/** lama rekaman satu kalimat (detik); 0 bila belum ada rekamannya */
export const lamaKata = t => { const id = punyaRekaman(t); return id ? _kata[id].d : 0; };
export { muatKata };
// v24.7 diambil dua-dua, bunyi permainan dulu: dulu ±60 berkas dibuka bersamaan tepat saat soal pertama dibacakan
const siapkan = async () => {
  const antre = async l => { const a = [...l]; await Promise.all([0, 1].map(async () => { while (a.length) await ambil(a.shift()); })); };
  await antre(berkasEfek().map(f => `efek/${f}.mp3`)); const k = await muatKata(); if (!k || !pilihan().bicara) return;
  const l = Object.values(_jadwal).flatMap(x => x.slice(0, 4)).filter(id => !_isi.has(`kata/${id}.mp3`)); await antre(l.slice(0, 30).map(id => `kata/${id}.mp3`));
};
/** kalimat yang sebentar lagi diucapkan, supaya tidak terlambat */
export const siapkanKata = t => { if (!t || !_a) return; const id = punyaRekaman(t); if (id) ambil(`kata/${id}.mp3`); };

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) { aturMusik(); hentiAyat(); hentiBicara(); if (_a) _a.c.suspend().catch(() => { }); } else if (_a && _layar) { _a.c.resume().catch(() => { }); aturMusik(); } });
  addEventListener("mq-murottal", () => { if (_a) aturMusik(); });
}
let _siap = false;
/** dipasang di kepala setiap layar kuis: musik mulai setelah sentuhan pertama dan berhenti saat kuis ditutup. l = lagu layar ini */
export function useSuasana(l = "rumah") {
  useEffect(() => { muatKata(); const x = { l }; _mau.push(x); _layar++; const f = () => { if (pilihan().on) { mesin(); if (!_siap && _a) { _siap = true; siapkan(); } aturMusik(); } }; addEventListener("pointerdown", f, { passive: true }); addEventListener("keydown", f); if (_a) f(); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", f); _mau = _mau.filter(y => y !== x); _layar--; setTimeout(() => { if (_layar) return aturMusik(); aturMusik(); hentiAyat(); hentiBicara(); }, 250); }; }, [l]);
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
export function hentiAyat() { _no++; clearTimeout(_jd); if (!_qari) return; _qari = ""; try { _el.pause(); } catch (e) { } if (_url) { URL.revokeObjectURL(_url); _url = ""; } aturMusik(); kabari(); }
/** membacakan satu ayat; hasil: "main" | "gagal" | "batal" */
export async function bacaAyat(s, a) {
  hentiAyat(); _tuntas = ""; hentiBicara(); if (statusMurottal().main) jedaMurottal(); const no = ++_no; _qari = `${s}:${a}`; aturMusik(); kabari(); if (!_el) _el = new Audio(); const el = _el;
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
/** membacakan soal; tidak tampil bila tidak ada rekaman dan HP tidak punya suara Indonesia. Bila suara sedang mati, dinyalakan dulu (hanya suara orang) */
export function TombolBacakan({ t, panjang = "", label = "Bacakan" }) {
  useSuara(); if (!bisaBicara(t) || (!punyaRekaman(t) && !panjang)) return null;
  return html`<button type="button" class="qz-baca" onClick=${() => { const p = pilihan(); if (!p.on) aturSuara({ on: 1, musik: 0, efek: 0, ayat: 0, bicara: 1 }); else if (!p.bicara) aturSuara({ bicara: 1 }); if (!bicara(t)) bicara(panjang || t, true); }}><${Icon} n="volume" s=${18} w=${2.2} />${label}</button>`;
}
export function TombolAyat({ s, a, label = "Dengarkan" }) {
  useSuara(); const [gagal, setGagal] = useState(false), main = _qari === `${s}:${a}`;
  return html`<button type="button" class=${main ? "main" : ""} onClick=${async () => { setGagal(false); if (main) hentiAyat(); else if (await bacaAyat(s, a) === "gagal") setGagal(true); }}>${main ? html`<${Gelombang} />` : html`<${Icon} n="volume" s=${18} />`}${main ? "Hentikan" : gagal ? "Perlu sinyal" : label}</button>`;
}
const SAKLAR = [["musik", "Musik", "Lagu riang, berhenti sendiri saat ada yang dibacakan"], ["bicara", "Suara orang", "Membacakan soal, bercerita, dan bersorak"], ["efek", "Bunyi permainan", "Ketukan, lonceng, terompet, dan tepuk tangan"], ["ayat", "Bacaan ayat otomatis", "Dibacakan qari setelah jawaban benar. Perlu sinyal, kecuali sudah diunduh"]];
export function AturSuara({ open, onClose }) {
  const p = useSuara(), tombol = (k, n, ket, on, f, kelas) => html`<button type="button" key=${k} class=${kelas} role="switch" aria-checked=${on} onClick=${f}><span><b>${n}</b><small>${ket}</small></span><i class=${on ? "on" : ""} aria-hidden="true"></i></button>`;
  // v11.2 penggeser keras di bawah tiap saklar yang menyala; dicoba langsung saat dilepas
  const KERAS_K = { musik: "vMusik", bicara: "vBicara", efek: "vEfek" }, coba = k => { if (k === "bicara") sorak("benar"); else if (k === "efek") bunyi("bintang", 1); };
  const geser = k => { const v = KERAS_K[k]; if (!v || !(p.on && p[k])) return null; const n = Math.round(kv(v) * 100);
    return html`<label class="ks-vol" key=${v}><span aria-hidden="true">${n ? "Pelan" : "Senyap"}</span><input type="range" data-tanpa-tarik min="0" max="100" step="5" value=${n} aria-label=${`Keras ${k === "musik" ? "musik" : k === "bicara" ? "suara orang" : "bunyi permainan"}`} aria-valuetext=${n + " persen"} onInput=${e => aturSuara({ [v]: +e.currentTarget.value / 100 })} onChange=${() => coba(k)} /><b>${n}%</b></label>`; };
  return html`<${Sheet} open=${open} onClose=${onClose} title="Suara permainan"><div class="ks-atur">${tombol("on", "Semua suara", p.on ? "Matikan untuk main tanpa suara" : "Sekarang tanpa suara", !!p.on, () => { aturSuara({ on: p.on ? 0 : 1 }); bunyi("bintang"); }, "semua")}
    ${SAKLAR.map(([k, n, ket]) => html`${tombol(k, n, ket, !!(p.on && p[k]), () => { aturSuara(p.on ? { [k]: p[k] ? 0 : 1 } : { on: 1, musik: 0, bicara: 0, efek: 0, ayat: 0, [k]: 1 }); if (k === "bicara") sorak("mulai"); else bunyi("pilih"); }, "")}${geser(k)}`)}
    <p class="ks-catat">Keras-pelan keseluruhan tetap mengikuti tombol volume HP. Suara orang adalah rekaman, jadi terdengar sama di semua HP.</p></div></${Sheet}>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisSuara = { EFEK, berkasEfek, ambil, mesin, bunyi, pilihan, sorak, bicara, musik: () => (_musik && _musik.s ? _musik.l : ""), kata: () => _kata, muatKata, qari: ayatMain, bacaAyat, layar: () => _layar, bicaraKini: () => !!_bicara, kerasMusik: () => (_musik && _musik.g ? _musik.g.gain.value : 0), isi: () => _isi.size, uji: ids => { const l = ids.map(i => "\u0000" + i); return bicaraUrut(l); } };
