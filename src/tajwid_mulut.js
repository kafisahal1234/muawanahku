// v23.8 Tajwid "Peta mulut" (dipilih pemilik 29 Des 2026, dipasang 30 Des 2026). Huruf diletakkan di tempat keluarnya; sentuh satu huruf,
// hukum dan contoh ayatnya muncul. Mad = alur napas berhitungan harakat, waqaf = layar "Berhenti".
// Isi penjelasan dari tajwid_kurikulum.js dan TITIK (tajwid_gambar.js), ayat dari mushaf aplikasi; tidak ada isi agama yang ditulis di sini.
// Suara hanya bacaan qari (putarContoh, satu ayat). Huruf yang belum punya rekaman guru TIDAK diberi tombol dengar, dan tidak ada suara buatan mesin.
// Berkas ini: bahan bersama + layar peta + latihan. Halaman materi, daftar, dan cari ada di tajwid_app.js. Gaya: .ptm-* di akhir polish.css.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon } from "./ui.js";
import { toast } from "./store.js";
import { BAB, LABEL_HUKUM, rinci } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { SOAL } from "./tajwid_soal.js";
import { HURUF_CONTOH, SOAL_MULUT } from "./tajwid_huruf.js";
import { TITIK, useRekam } from "./tajwid_gambar.js";
import { HURUF } from "./buku_peta.js";
import { kelompokAyat, putarContoh, hentiContoh, pasangHuruf } from "./quran.js";
import { SURAH } from "./quran_meta.js";
import { tambahXP, simpanSkor } from "./tajwid_alat.js";
import { useArab, acak, getar, catatHarian, LS } from "./tajwid_game.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js";

// ---------- materi: kunci = id hukum (contoh) atau "bab/materi" ----------
export const MATERI = {}, URUT = [];
BAB.forEach((b, bi) => b.materi.forEach((m, i) => { const id = m.contoh || b.id + "/" + m.id; MATERI[id] = { ...m, ...rinci(b.id, m.id), id, mid: m.id, bab: b, i, no: `${bi + 1}.${i + 1}` }; URUT.push(id); }));
export const kunciMateri = (bab, i) => URUT.find(h => MATERI[h].bab.id === bab && MATERI[h].i === i);
export const nama = h => LABEL_HUKUM[h] || MATERI[h].judul;
export const kalimat1 = t => (t || "").split(/(?<=\.)\s/)[0];
const kapital = t => (t ? t[0].toUpperCase() + t.slice(1) : "");
const ketuk = h => (MATERI[h].ketukan ? MATERI[h].ketukan + "\u00a0harakat" : "");
// cara baca sesingkat mungkin: dari rumus materi + panjang harakatnya
export const cara = h => { const m = MATERI[h], r = m.rumus ? m.rumus[2].replace(" + ", " dan ").replace(/[\u0600-\u06ff]+/g, z => "\u2068" + z + "\u2069") : "";
  return r ? kapital(r) + (ketuk(h) ? ", " + ketuk(h) : "") : ketuk(h) ? (h === "ghunnah" ? "Dengung " : "Panjang ") + ketuk(h) : kalimat1(m.inti); };
export const bukaMateri = (h, x) => nav.go("tajwidMateri", { bab: MATERI[h].bab.id, i: MATERI[h].i, ...(x ? { x } : {}) });

// ---------- huruf ----------
// v23.9: yang dibuang hanya tanda berhenti, seperempat juz, sajdah, dan ruku'; tanda mad (06E4), mim kecil (06E2), dll. harus tetap ada (test/tajwid_tanda.mjs)
const ADA_HRF = /[ء-غف-ي]/, WAQAF_Q = /[\u06d6-\u06db\u06de\u06e9\u08d6]/g;
let _huruf = false;
function useHuruf() {
  const [s, set] = useState(_huruf);
  useEffect(() => { pasangHuruf(); if (_huruf) return; let hidup = true; const ok = () => { _huruf = true; if (hidup) set(true); }, t = setTimeout(ok, 1200);
    try { Promise.all(['23px "LPMQ"', ...[400, 600, 700, 800].map(w => w + ' 16px "Figtree"')].map(f => document.fonts.load(f, f.includes("LPMQ") ? "بسم" : "Aa"))).then(ok, ok); } catch (e) { ok(); }
    return () => { hidup = false; clearTimeout(t); }; }, []);
  return s;
}
const Ar = ({ t }) => String(t).split(/([\u0600-\u06ff]+)/).map((x, i) => (i % 2 ? html`<bdi class="ptm-ar">${x}</bdi>` : x));

// ---------- ayat ----------
export const contohHukum = h => { const l = [...(CONTOH[h] || [])]; for (const c of SOAL[h] || []) if (!l.some(q => q[0] === c[0] && q[1] === c[1])) l.push(c); return l; };
export const contohHuruf = (h, x) => (x ? (HURUF_CONTOH[h] || {})[x] || null : contohHukum(h)[0]);
export const soalHukum = h => { const l = SOAL[h] || []; return l.length ? l : CONTOH[h] || []; };
export const rujuk = c => `${SURAH[c[0] - 1][0]} : ${c[1]}`;
const potongan = (w, rng, bersih) => { const t = bersih ? z => z.replace(WAQAF_Q, "") : z => z; if (!rng.length) return t(w); const ch = [...w], o = []; let p = 0;
  for (const [, a, b] of rng.slice().sort((q, r) => q[1] - r[1])) { o.push(t(ch.slice(p, a).join("")), html`<mark>${t(ch.slice(a, b).join(""))}</mark>`); p = b; } o.push(t(ch.slice(p).join(""))); return o; };
const hurufAwal = (ay, [g, a, b]) => { const ch = [...ay[g]]; let e = a + 1; while (e < b && !ADA_HRF.test(ch[e])) e++; return [g, a, e]; };
// semua = satu ayat penuh; hanya = tandai huruf pertamanya saja (soal); polos = tanpa tanda warna
export function Cuplik({ c, semua, hanya, polos }) {
  const siap = useArab(); if (!siap) return html`<span class="ptm-tunggu" aria-hidden="true"></span>`;
  const ay = kelompokAyat(c[0], c[1]), rng = polos ? [] : hanya ? [hurufAwal(ay, c[2][0])] : c[2], g = c[2].map(r => r[0]), g0 = semua ? 0 : Math.min(...g), g1 = semua ? ay.length : Math.min(Math.max(...g), g0 + 3) + 1;
  return ay.slice(g0, g1).map((w, i) => [i ? " " : "", potongan(w, rng.filter(q => q[0] === g0 + i), !semua)]);
}

// ---------- letak huruf (gambar 390 × 364), mengikuti urutan makhraj di TITIK ----------
export const POS = { ف: [26, 128], ب: [26, 175], م: [26, 222], و: [26, 269], ظ: [79, 140], ذ: [79, 187], ث: [79, 234], ص: [124, 130], ز: [124, 177], س: [124, 224], ط: [169, 124], د: [169, 171], ت: [169, 218],
  ن: [214, 124], ر: [214, 171], ل: [214, 218], ض: [236, 266], ج: [259, 130], ش: [259, 177], ي: [259, 224], ك: [302, 140], ق: [311, 187], غ: [317, 239], خ: [362, 239], ع: [317, 287], ح: [362, 287], ء: [317, 335], ه: [362, 335] };
const KE_TITIK = {}; for (const [k, t] of Object.entries(TITIK)) for (const c of t.ar) if (POS[c] && k !== "jauf" && k !== "hidung") KE_TITIK[c] = k;
const ID_HURUF = new Map(HURUF.map(h => [h.ar, h.id]));
export const MAD = [["mad-thabii", "Tidak ada hamzah atau sukun"], ["mad-wajib", "Hamzah di kata yang sama"], ["mad-jaiz", "Hamzah di kata berikutnya"], ["mad-lazim", "Tasydid atau sukun asli"], ["mad-aridh", "Satu huruf terakhir, lalu berhenti"],
  ["mad-lin", "Setelah fathah ada وْ atau يْ, lalu berhenti"], ["mad-iwadh", "Tanwin fathah, lalu berhenti"], ["shilah-qashirah", "Ha' dhamir tanpa hamzah sesudahnya"], ["shilah-thawilah", "Ha' dhamir bertemu hamzah"]];
// [kunci, tulisan, nama, hukum, huruf asal di peta]
export const AWAL = [["nun", "نْ ـًـ", "Nun mati", ["izhar-halqi", "idgham-bighunnah", "idgham-bilaghunnah", "iqlab", "ikhfa"], "ن"], ["mim", "مْ", "Mim mati", ["izhar-syafawi", "idgham-mimi", "ikhfa-syafawi"], "م"],
  ["al", "اَلْ", "Alif lam", ["lam-qamariyah", "lam-syamsiyah"], "ل"], ["mad", "ا وْ يْ", "Mad", MAD.map(m => m[0])], ["qal", "قْ دْ", "Qalqalah", ["qalqalah-sughra", "qalqalah-kubra"]],
  ["tebal", "رَ رِ", "Tebal tipis", ["ra-tebal", "ra-tipis", "jalalah-tebal", "jalalah-tipis"]], ["makh", "ء ب ت", "Tempat huruf", []], ["henti", "لا مـ", "Berhenti", []]];
const awalan = k => AWAL.find(a => a[0] === k);
export const grupPeta = h => AWAL.find(a => a[4] && a[3].includes(h));
export const adaMad = h => MAD.some(m => m[0] === h);
const WR = { "izhar-halqi": 1, "idgham-bighunnah": 2, "idgham-bilaghunnah": 3, iqlab: 4, ikhfa: 5, "izhar-syafawi": 1, "idgham-mimi": 2, "ikhfa-syafawi": 4, "lam-qamariyah": 1, "lam-syamsiyah": 3, "qalqalah-sughra": 2, "qalqalah-kubra": 2, "ra-tebal": 6, "ra-tipis": 1, "jalalah-tebal": 6, "jalalah-tipis": 1, ghunnah: 2 };
export const warna = h => `--c:var(--c${WR[h] || 2})`;
const DENGUNG = new Set(["ghunnah", "idgham-bighunnah", "iqlab", "ikhfa", "ikhfa-syafawi", "idgham-mimi"]), W_LETAK = { lisan: 1, halq: 6, syafatain: 3 }, TEBAL = "خصضغطقظ";
export function hukumDari(m, x) {
  if (m === "mim") return x === "ب" ? "ikhfa-syafawi" : x === "م" ? "idgham-mimi" : "izhar-syafawi";
  if (m === "qal") return "قطبجد".includes(x) ? "qalqalah-sughra" : null;
  if (m !== "nun" && m !== "al") return null;
  return awalan(m)[3].find(h => [...MATERI[h].huruf].map(z => (z === "ا" ? "ء" : z)).includes(x));
}
// [warna, kelompok] tiap huruf di peta
const golong = (m, c) => { if (m === "makh") { const z = TITIK[KE_TITIK[c]].m; return [W_LETAK[z], z]; } if (m === "tebal") return TEBAL.includes(c) ? [6, "tebal"] : "رل".includes(c) ? [2, "ubah"] : [1, "tipis"];
  const h = hukumDari(m, c); return h ? [WR[h], h] : [1, ""]; };

// ---------- gambar ----------
const Latar = ({ dengung, isi, buka }) => html`<svg viewBox="0 0 390 364" aria-hidden="true">
  <path d="M390 0V364H64C34 356 20 334 26 308C4 300-2 282 4 266C-4 250-4 226 0 210C-8 190-8 150 4 122C10 110 4 96-8 86V34C8 20 22 10 28 0Z" fill="#5E2569" />
  <path d="M66 62C68 32 122 12 208 10C288 8 342 26 350 72C328 82 298 84 260 80C202 72 132 74 90 84C72 84 65 76 66 62Z" fill=${dengung ? "#FFD53D" : "#7D3A89"} />
  <text x="207" y="52" text-anchor="middle" class="ptm-t16" fill=${dengung ? "#36123F" : "#F3DDF6"}>${dengung ? "Dengung dari hidung" : "Hidung"}</text>
  <path d="M50 108C96 90 180 84 262 94C318 100 352 94 372 86C390 116 390 190 390 364H292C292 340 290 322 284 310C200 322 100 316 50 300Z" fill="#2A0E31" />
  <g transform=${buka ? "translate(0 66) scale(1 .8)" : null}><path d="M54 226C60 178 74 132 118 114C180 94 262 102 318 124C340 140 340 184 332 212C304 226 297 266 294 312C230 324 110 320 72 300C58 288 51 258 54 226Z" fill="#F0604F" />
    <path d="M54 226C60 178 74 132 118 114C180 94 262 102 318 124" fill="none" stroke="#FF9384" stroke-width="5" stroke-linecap="round" /></g>
  <path d="M47 84H63C63 100 61 112 57 118C54 122 50 121 49 115C47 106 46 95 47 84ZM47 312C46 300 47 290 49 281C50 275 54 274 57 278C62 285 63 299 63 313Z" fill="#fff" />
  <path d="M2 106C22 92 48 98 49 122V150C49 156 2 156 0 144ZM0 254C4 242 49 242 49 250V280C47 304 12 306 4 288Z" fill="#E58AA8" />
  <g class="ptm-t15" fill="#F3DDF6"><text x="284" y="346" text-anchor="end">Tenggorokan</text><text x="6" y="322">Bibir</text><text x="110" y="292" fill="#4A0F09">Lidah</text></g>${isi}</svg>`;
const geserHuruf = c => ("جحخعغ".includes(c) ? -6 : "سشصضنيقلمورز".includes(c) ? -4 : -1);
// m = pembuka; x = huruf tersentuh; asal = huruf pertama; saring = hanya hukum ini; polos = tanpa warna (soal); onPilih kosong = gambar saja
export function Peta({ m, x, asal, saring, polos, onPilih }) {
  const h = x && hukumDari(m, x), T = onPilih ? "button" : "div";
  return html`<div class="ptm-peta"><div class="ptm-pt"><${Latar} dengung=${DENGUNG.has(h) || (!onPilih && DENGUNG.has(saring))} />
    ${Object.keys(POS).map(c => { const [w, k] = golong(m, c), redup = ((saring && k !== saring) || (m === "qal" && !k)) && c !== asal;
      return html`<${T} type=${onPilih ? "button" : null} key=${c} data-x=${c} aria-label=${onPilih ? "Huruf " + c : null} aria-pressed=${onPilih ? c === x : null} aria-hidden=${onPilih ? null : "true"}
        class=${"ptm-hf" + (c === x ? " on" : c === asal ? " asal" : "") + (redup ? " redup" : "")} style=${`left:${POS[c][0]}px;top:${POS[c][1]}px;--c:var(--c${polos ? 1 : w})`} onClick=${onPilih ? () => onPilih(c) : null}>
        <span style=${`${"ءه".includes(c) ? "font-size:31px;" : ""}transform:translateY(${geserHuruf(c)}px)`}>${c}</span></${T}>`; })}</div></div>`;
}
// mad: alur napas dengan hitungan harakat
const MANIK = [[344, 326], [349, 270], [347, 214], [338, 160], [292, 126], [238, 117]];
export function AlurNapas({ h }) {
  const [a, b] = h ? String(MATERI[h].ketukan || "2").split("–").map(Number) : [0, 0], mx = b || a;
  return html`<div class="ptm-peta" role="img" aria-label=${h ? `Panjang ${MATERI[h].ketukan || 2} harakat` : "Alur napas huruf mad"}><div class="ptm-pt"><${Latar} buka isi=${html`<g>
    <path d="M342 360C352 290 356 180 326 140C300 110 200 112 130 124C84 134 40 160 6 200" fill="none" stroke="#fff" stroke-width="42" stroke-linecap="round" opacity=".2" />
    ${MANIK.map(([x, y], i) => html`<circle class=${"ptm-bead" + (i < a ? " isi" : i < mx ? " bol" : "")} cx=${x} cy=${y} r="17" /><text x=${x} y=${y + 6} text-anchor="middle" class="ptm-t17" fill=${i < a ? "#36123F" : "#fff"}>${i + 1}</text>`)}
    ${h ? html`<text x="172" y="230" text-anchor="middle" class="ptm-t34" fill="#2A0E31">${MATERI[h].ketukan || 2}</text><text x="172" y="254" text-anchor="middle" class="ptm-t16" fill="#2A0E31">harakat</text>`
      : html`<text x="172" y="246" text-anchor="middle" class="ptm-tar" fill="#fff">ا و ي</text>`}</g>`} /></div></div>`;
}

// ---------- kerangka layar: kiri = panggung ungu, kanan = lembar; PC berdampingan ----------
const LUAS = 860;
export function Layar({ kiri, kanan, kelas = "", lekat }) {
  useApp(); useTemaKitab(); const huruf = useHuruf();
  const el = useRef(null), [w, setW] = useState(() => { try { const l = document.querySelector(".ptm"); return l ? l.clientWidth : innerWidth; } catch (e) { return 390; } });
  useEffect(() => { const f = () => { if (el.current && el.current.clientWidth) setW(el.current.clientWidth); }; f(); let ro; try { ro = new ResizeObserver(f); ro.observe(el.current); } catch (e) { addEventListener("resize", f); }
    return () => { ro ? ro.disconnect() : removeEventListener("resize", f); }; }, []);
  useEffect(() => () => hentiContoh(), []);
  const luas = w >= LUAS, kolom = luas ? Math.min(560, Math.round(w * .52)) : w, sk = Math.min(1.42, kolom / 390);
  return html`<div ref=${el} class=${"ptm " + (luas ? "luas " : "sempit ") + (lekat ? "lekat " : "") + (huruf ? "" : "tunggu ") + kelas} style=${`--sk:${sk.toFixed(4)};--kol:${kolom}px`}>
    <div class="ptm-kiri">${kiri}</div><div class="ptm-kanan">${kanan}</div></div>`;
}
export const Atas = ({ pulang, kanan }) => html`<div class="ptm-atas"><button type="button" class=${"ptm-bt" + (pulang ? " pulang" : "")} aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${22} w=${2.4} /><span>${pulang || "Kembali"}</span></button>
  <div>${kanan}<${TombolTema} kelas="sempit" /></div></div>`;
export const Judul = ({ j, k, children }) => html`<div class="ptm-jd"><h1>${j}</h1>${k ? html`<p>${k}</p>` : null}${children}</div>`;
export const Baris = ({ j, k, ar, em, onClick, cek }) => html`<button type="button" class="ptm-bs" onClick=${onClick}><span><b>${cek ? html`<${Icon} n="check" s=${15} w=${3} />` : null}${j}</b>${k ? html`<small>${k}</small>` : null}${em ? html`<em>${em}</em>` : null}</span>${ar ? html`<span class="ptm-ar">${ar}</span>` : html`<${Icon} n="right" s=${18} />`}</button>`;
export const BarisHukum = ({ h, no, cek }) => { const c = (CONTOH[h] || [])[0];
  return html`<${Baris} j=${(no ? MATERI[h].no + " " : "") + nama(h)} k=${LABEL_HUKUM[h] ? cara(h) : kalimat1(MATERI[h].inti)} cek=${cek} ar=${c ? html`<${Cuplik} c=${c} polos />` : null} onClick=${() => bukaMateri(h)} />`; };
const Dengar = ({ c, garis }) => html`<button type="button" class=${"ptm-tb" + (garis ? " g" : "")} onClick=${() => putarContoh(c[0], c[1])}><${Icon} n="volume" s=${19} />Dengar ayatnya</button>`;

// dengar qari → tirukan (rekam) → bandingkan; rekaman hanya di HP
export function Suara({ c }) {
  const r = useRekam({ s: c[0], a: c[1], putar: putarContoh }), rekam = r.st === "rekam", ada = !!r.url && !rekam;
  return html`<div class="ptm-tiga"><button type="button" onClick=${() => putarContoh(c[0], c[1])}><${Icon} n="volume" s=${20} />Dengar ayatnya</button>
      <button type="button" class=${rekam ? "rek" : ""} onClick=${rekam ? r.berhentiRekam : r.mulaiRekam}><${Icon} n=${rekam ? "stop" : "mic"} s=${20} />${rekam ? `Berhenti (${r.dtk})` : r.url ? "Rekam ulang" : "Tirukan"}</button>
      <button type="button" disabled=${r.st === "banding"} onClick=${() => (ada ? r.bandingkan() : toast("Tekan Tirukan dulu untuk merekam bacaanmu.", "info"))}><${Icon} n="layers" s=${20} />${r.st === "banding" ? "Memutar" : "Bandingkan"}</button></div>
    ${r.st === "izin" ? html`<p class="ptm-diam">Izin mikrofon ditolak. Buka pengaturan HP atau browser, lalu izinkan mikrofon untuk aplikasi ini.</p>` : r.st === "tidak" ? html`<p class="ptm-diam">HP atau browser ini belum mendukung rekam suara.</p>`
      : r.url || rekam ? html`<p class="ptm-diam">Rekaman hanya ada di HP ini dan tidak dikirim. Minta guru menyimak bacaanmu.${ada ? html` <button type="button" class="ptm-tk" onClick=${r.putarSaya}>Putar rekamanku</button>` : null}</p>` : null}`;
}

// ---------- LAYAR PETA ----------
const TANDA = [["مـ", "Harus berhenti", "#A81E14", [80, 12], "ۘ"], ["قلى", "Lebih utama berhenti", "#C2470F", [80, 19], "ۗ"], ["ج", "Boleh berhenti atau terus", "#7A5B00", [11, 122], "ۚ"], ["صلى", "Lebih utama terus", "#3F6B12", [38, 84], "ۖ"],
  ["لا", "Jangan berhenti, kecuali di akhir ayat", "#0C6E4A", [93, 1], "ۙ"], ["∴", "Berhenti di salah satu tanda saja", "#5A3E9E", [2, 2], "ۛ"]];
const GANTI = [["ـًا", "ـَا", "Tanwin fathah jadi panjang 2 harakat"], ["ةٌ", "هْ", "Ta' marbuthah jadi ha' mati"], ["دُ", "دْ", "Huruf qalqalah dipantulkan kuat"], ["نَ", "نْ", "Huruf lain dimatikan"]];
function AyatTanda({ c, tanda }) { const siap = useArab(); if (!siap) return null;
  return kelompokAyat(c[0], c[1]).map((w, i) => [i ? " " : "", w.includes(tanda) ? html`<span class="kena">${w}</span>` : w]); }
const _dilihat = new WeakSet();
let _p = null; // pilihan terakhir di peta; tetap saat kembali dari halaman materi
const bacaP = () => _p || (_p = { m: AWAL.some(a => a[0] === LS.baca("mq:tj-peta2", "nun")) ? LS.baca("mq:tj-peta2", "nun") : "nun", x: null, k: null, q: null });
export function LayarPeta({ m: mAwal, k: kAwal }) {
  const [, segar] = useState(0), ubah = o => { _p = { ...bacaP(), ...o }; segar(n => n + 1); };
  // tiap kali menu dibuka baru: mulai dari peta bersih; kembali dari halaman materi: pilihan tadi tetap
  const e = nav.top; if (e && !_dilihat.has(e)) { _dilihat.add(e); _p = { m: awalan(mAwal) ? mAwal : bacaP().m, x: null, k: kAwal || null, q: null }; }
  const P = bacaP(), a = awalan(P.m), x = P.x, kn = useRef(null);
  const pilih = m => { LS.tulis("mq:tj-peta2", m); ubah({ m, x: null, k: null, q: null }); };
  const kep = html`<${Atas} pulang="MuawanahQu" kanan=${html`<button type="button" class="ptm-bt" onClick=${() => nav.go("tajwid", { tab: "main" })}>Latihan</button><button type="button" class="ptm-bt" onClick=${() => nav.go("tajwid", { tab: "semua" })}>Semua hukum</button>`} />
    <div class="ptm-awal" role="group" aria-label="Huruf pertama">${AWAL.map(o => html`<button type="button" key=${o[0]} data-m=${o[0]} aria-pressed=${o[0] === P.m} onClick=${() => pilih(o[0])}><span class="ptm-ar">${o[1]}</span>${o[2]}</button>`)}</div>`;
  // kartu satu hukum: nama, contoh ayat, dengar, cara membacanya (di PC langsung terbaca)
  const kartu = (h, c, tanda) => html`<div style=${warna(h)}><div class="ptm-tm">${tanda}<div><h2>${nama(h)}</h2><p>${cara(h)}</p></div></div>
    ${c ? html`<p class="ptm-ct"><${Cuplik} c=${c} /><small>${rujuk(c)}</small></p>` : null}
    <div class="ptm-du">${c ? html`<${Dengar} c=${c} />` : null}<button type="button" class="ptm-tb g" onClick=${() => bukaMateri(h, x)}>Cara membacanya</button></div>
    <div class="ptm-luas"><section class="ptm-sek"><p>${MATERI[h].inti}</p></section>${MATERI[h].cara ? html`<section class="ptm-sek"><ol class="ptm-no">${MATERI[h].cara.map(z => html`<li>${z}</li>`)}</ol></section>` : null}</div></div>`;
  const petak = (w, z) => html`<span class="ptm-sm" style=${`--c:var(--c${w})`}><span class="ptm-ar">${z}</span></span>`;
  const daftar = l => html`<div class="ptm-dft">${l.filter(h => MATERI[h]).map(h => html`<${Baris} key=${h} j=${nama(h)} onClick=${() => bukaMateri(h)} />`)}</div>`;
  let kiri, kanan, lekat = false;
  if (P.m === "henti") {
    kiri = html`${kep}<div class="ptm-ub">${GANTI.map(([p, q, t]) => html`<div><p><span>${p}</span><b>jadi</b><span class="h">${q}</span></p><small>${t}</small></div>`)}</div>`;
    kanan = html`<div class="ptm-sh ptm-tw"><h2>Tanda di mushaf</h2>${TANDA.map(([t, n, w, c, u], i) => html`<div key=${i} style=${`--c:${w}`}><button type="button" data-tanda=${i} aria-expanded=${P.k === i} onClick=${() => ubah({ k: P.k === i ? null : i })}><i>${t}</i><span>${n}</span><${Icon} n=${P.k === i ? "up" : "down"} s=${18} /></button>
        ${P.k === i ? html`<p class="ptm-ct"><${AyatTanda} c=${c} tanda=${u} /><small>${rujuk(c)}</small></p>` : null}</div>`)}
      ${daftar(["waqaf/cara", "waqaf/tanda", "waqaf/ibtida", "maqthu/maqthu", "ta-marbuthah", "ta/ta-maftuhah", "hamzah-washal"])}</div>`;
  } else if (P.m === "mad") {
    kiri = html`${kep}<${AlurNapas} h=${P.k} />`;
    kanan = html`${P.k ? html`<div class="ptm-sh rapat">${kartu(P.k, contohHuruf(P.k))}</div>` : null}<div class="ptm-sh"><h2>Sesudah huruf mad ada apa?</h2><div class="ptm-pil">${MAD.map(([h, t]) => html`<button type="button" key=${h} data-k=${h} aria-pressed=${P.k === h}
      onClick=${() => { ubah({ k: h }); setTimeout(() => { const e = document.querySelector(".ptm.sempit .ptm-peta"); if (e) e.scrollIntoView({ block: "start", behavior: "smooth" }); }, 30); }}><span><${Ar} t=${t} /></span></button>`)}</div></div>`;
  } else {
    const h = x && hukumDari(P.m, x);
    kiri = html`${kep}<${Peta} m=${P.m} x=${x} asal=${a[4]} saring=${P.k} onPilih=${c => { getar(8); ubah({ x: c, k: null, q: null }); }} />`;
    if (x && h && P.m === "qal") { const q = P.q || h; lekat = true;
      kanan = html`<div class="ptm-sh"><div class="ptm-ket dua">${[["qalqalah-sughra", "Di tengah kata"], ["qalqalah-kubra", "Di akhir, lalu berhenti"]].map(([v, t]) => html`<button type="button" aria-pressed=${q === v} onClick=${() => ubah({ q: v })}>${t}</button>`)}</div>${kartu(q, contohHuruf(q, x))}</div>`;
    } else if (x && h) { const c = contohHuruf(h, x); lekat = true;
      kanan = html`<div class="ptm-sh">${kartu(h, c, html`<span class="ptm-sm"><span class="ptm-ar">${a[1].split(" ")[0]}</span><em>+</em><span class="ptm-ar">${x}</span></span>`)}${c ? null : html`<p class="ptm-diam">Contoh ayat untuk huruf ini belum ada. Contoh lain ada di halaman cara membacanya.</p>`}</div>`;
    } else if (x && P.m === "makh") { const t = TITIK[KE_TITIK[x]];
      const caranya = t.cara.split("·").map(z => z.trim()).filter(z => !ADA_HRF.test(z) || z.includes(x)).map(z => kapital(z.replace(/^[ء-ي\s]+:?\s*/, ""))).map((z, i) => [i ? " " : "", html`<${Ar} t=${z} />`, "."]);
      kanan = html`<div class="ptm-sh"><div class="ptm-tm">${petak(W_LETAK[t.m], x)}<div><h2>${t.n}</h2><p>${t.gerak} bertemu ${t.sentuh[0].toLowerCase() + t.sentuh.slice(1)}</p></div></div><p class="ptm-isi">${caranya}</p>
        <p class="ptm-diam">Bunyi huruf ini belum ada rekaman gurunya, jadi belum ada tombol dengar. Minta ustadz mencontohkan.</p>
        ${ID_HURUF.get(x) ? html`<div class="ptm-du"><button type="button" class="ptm-tb g" onClick=${() => nav.go("bukuTopik", { id: ID_HURUF.get(x) })}>Selengkapnya tentang huruf ini</button></div>` : null}</div>`;
    } else if (x && P.m === "tebal") { const [w, g] = golong("tebal", x);
      if (g === "ubah") kanan = html`<div class="ptm-sh"><h2>${x === "ر" ? "Ra' tebal atau tipis?" : "Lam pada lafaz Allah"}</h2>${(x === "ر" ? ["ra-tebal", "ra-tipis"] : ["jalalah-tebal", "jalalah-tipis"]).map(q => html`<${Baris} key=${q} j=${nama(q)} k=${kalimat1(MATERI[q].inti)} ar=${html`<${Cuplik} c=${contohHuruf(q)} polos />`} onClick=${() => bukaMateri(q)} />`)}</div>`;
      else { lekat = true; kanan = html`<div class="ptm-sh"><div class="ptm-tm">${petak(w, x)}<div><h2>${g === "tebal" ? "Selalu tebal" : "Umumnya tipis"}</h2><p>${g === "tebal" ? "Pangkal lidah naik ke langit-langit" : "Pangkal lidah turun"}</p></div></div><div class="ptm-du"><button type="button" class="ptm-tb g" onClick=${() => bukaMateri("sifat/istila")}>Cara membacanya</button></div></div>`; }
    } else if (x) { lekat = true; kanan = html`<div class="ptm-sh"><h2>Huruf <bdi class="ptm-ar">${x}</bdi> tidak memantul.</h2></div>`; }
    else {
      const leg = P.m === "makh" ? [["syafatain", "Dua bibir"], ["lisan", "Lidah"], ["halq", "Tenggorokan"]] : P.m === "tebal" ? [["tebal", "Selalu tebal"], ["tipis", "Umumnya tipis"], ["ubah", "Bisa tebal atau tipis"]] : P.m === "qal" ? [] : a[3].map(q => [q, kapital(nama(q).replace("Alif lam ", ""))]);
      kanan = html`<div class="ptm-sh"><h2>${{ makh: "Sentuh huruf untuk melihat tempat keluarnya.", tebal: "Sentuh huruf untuk melihat tebal atau tipis.", qal: "Lima huruf ini memantul saat mati. Sentuh salah satu." }[P.m] || "Huruf apa sesudahnya? Sentuh di mulut."}</h2>
        ${leg.length ? html`<div class="ptm-ket">${leg.map(([k, t]) => { const l = Object.keys(POS).filter(c => golong(P.m, c)[1] === k); return html`<button type="button" key=${k} data-k=${k} aria-pressed=${P.k === k} style=${`--c:var(--c${golong(P.m, l[0])[0]})`} onClick=${() => ubah({ k: P.k === k ? null : k })}><i>${l.length}</i>${t}</button>`; })}</div>` : null}
        ${P.m === "nun" || P.m === "mim" ? html`<div class="ptm-dft satu"><${Baris} j="Nun dan mim bertasydid" k=${cara("ghunnah")} ar="نّ مّ" onClick=${() => bukaMateri("ghunnah")} /></div>` : null}
        ${P.m === "makh" ? daftar(["makhraj/jauf", "makhraj/khaisyum", "sifat/jahr", "sifat/syiddah", "sifat/ithbaq", "sifat/sifat-lain", "dhad/beda"]) : null}
        ${P.m === "tebal" ? daftar(["sifat/istila"]) : null}</div>`;
    }
  }
  return html`<${Layar} kiri=${kiri} kanan=${kanan} lekat=${lekat} />`;
}

// ---------- LATIHAN ----------
const Maju = ({ i, n }) => html`<div class="ptm-maju" aria-hidden="true">${Array.from({ length: n }, (_, k) => html`<i class=${k < i ? "s" : k === i ? "k" : ""}></i>`)}</div>`;
const keAtas = () => { try { scrollTo(0, 0); } catch (e) { } };
const Selesai = ({ j, benar, n, ulang }) => html`<${Layar} kiri=${html`<${Atas} /><${Judul} j="Selesai" k=${`${j}: ${benar} dari ${n} langsung tepat. Sekarang coba temukan saat membaca mushaf.`} />`}
  kanan=${html`<div class="ptm-sh"><button type="button" class="ptm-tb penuh" onClick=${() => nav.go("quranTajwid")}>Lihat warna tajwid di mushaf</button><button type="button" class="ptm-tb g penuh" onClick=${ulang}>Ulangi dengan ayat lain</button></div>`} />`;
function useSoal(buat, kunci) {
  const awal = () => ({ S: buat(), i: 0, benar: 0, salah: 0, kena: [], x: null }), [s, set] = useState(awal);
  const lanjut = ok => { const n = s.i + 1, benar = s.benar + (ok ? 1 : 0); if (n >= s.S.length) { simpanSkor(kunci, benar, s.S.length); catatHarian("main"); tambahXP(5); } set({ ...s, i: n, benar, salah: 0, kena: [], x: null }); keAtas(); };
  return [s, o => set(z => ({ ...z, ...o })), lanjut, () => { set(awal()); keAtas(); }];
}
const benarSoal = pertama => { getar(12); if (pertama) { tambahXP(3); catatHarian("benar"); } };
// ayat → sentuh huruf sesudah nun mati di mulut
function buatMulut() { const per = {}; for (const s of acak(SOAL_MULUT)) (per[s[0]] = per[s[0]] || []).push(s); const l = Object.values(per).map(q => q.shift()), sisa = acak(per.ikhfa || []).slice(0, 1); return acak([...l, ...sisa]); }
export function KeMulut() {
  const [s, set, lanjut, ulang] = useSoal(buatMulut, "kemulut"); if (s.i >= s.S.length) return html`<${Selesai} j="Dari ayat ke mulut" benar=${s.benar} n=${s.S.length} ulang=${ulang} />`;
  const [h, jb, su, ay, rng] = s.S[s.i], c = [su, ay, rng], ok = s.x === jb;
  const pilih = z => { if (ok) return; if (z === jb) { benarSoal(!s.salah); set({ x: z }); } else { getar([25, 35, 25]); set({ x: z, salah: s.salah + 1 }); } };
  return html`<${Layar} kelas="lat" lekat kiri=${html`<${Atas} kanan=${html`<b>${s.i + 1} dari ${s.S.length}</b>`} /><${Maju} i=${s.i} n=${s.S.length} />
      <div class="ptm-soal" style=${ok ? warna(h) : "--c:#fff"}><p class=${"ptm-ct" + (s.salah && !ok ? " goyang" : "")} key=${s.i + "-" + s.salah}><${Cuplik} c=${c} semua hanya=${!ok} /></p><p class="ptm-ref">${rujuk(c)}</p></div>
      <${Peta} m="nun" x=${ok ? jb : null} asal="ن" polos=${!ok} onPilih=${pilih} />`}
    kanan=${html`<div class="ptm-sh">${ok ? html`<div class="ptm-tm" style=${warna(h)}><span class="ptm-sm"><span class="ptm-ar">نْ</span><em>+</em><span class="ptm-ar">${jb}</span></span><div><h2>${nama(h)}</h2><p>${cara(h)}</p></div></div>
        <div class="ptm-du"><${Dengar} c=${c} garis /><button type="button" class="ptm-tb" data-lanjut onClick=${() => lanjut(!s.salah)}>Lanjut</button></div>`
      : html`<h2>${s.salah ? "Bukan huruf itu. Coba lagi." : "Nun mati atau tanwin ini bertemu huruf apa?"}</h2><p class="ptm-sub">Lihat huruf sesudah tanda putih, lalu sentuh di mulut.</p>${s.salah >= 2 ? html`<div class="ptm-du"><button type="button" class="ptm-tb g" onClick=${() => set({ x: jb })}>Tunjukkan jawabannya</button></div>` : null}`}</div>`} />`;
}
// satu hukum → sentuh katanya di ayat
const buatCari = h => { const l = soalHukum(h), pendek = l.filter(c => c[0] >= 78); return acak(pendek.length >= 4 ? pendek : l).slice(0, 6); };
export function CariDiAyat({ h }) {
  const siap = useArab(), [s, set, lanjut, ulang] = useSoal(() => buatCari(h), "cari-" + h); if (!MATERI[h] || !s.S.length) return null;
  if (s.i >= s.S.length) return html`<${Selesai} j=${nama(h)} benar=${s.benar} n=${s.S.length} ulang=${ulang} />`;
  const c = s.S[s.i], ay = siap ? kelompokAyat(c[0], c[1]) : [], kata = [...new Set(c[2].map(r => r[0]))], habis = kata.every(g => s.kena.includes(g)), gr = grupPeta(h);
  const sentuh = g => { if (habis) return; if (!kata.includes(g)) { getar([25, 35, 25]); return set({ salah: s.salah + 1, x: g }); }
    const kena = [...new Set([...s.kena, ...kata.filter(z => Math.abs(z - g) <= 1)])]; if (kata.every(z => kena.includes(z))) benarSoal(!s.salah); else getar(12); set({ kena, x: null }); };
  return html`<${Layar} kelas="lat" lekat kiri=${html`<${Atas} kanan=${html`<b>${s.i + 1} dari ${s.S.length}</b>`} /><${Maju} i=${s.i} n=${s.S.length} />
      <div class="ptm-soal" style=${warna(h)}><p class="ptm-ct">${ay.map((w, g) => { const k = s.kena.includes(g); return [g ? " " : "", html`<button type="button" key=${g + (s.x === g ? "x" + s.salah : "")} data-g=${g} class=${"ptm-w" + (k ? " ok" : s.x === g ? " goyang" : "")} onClick=${() => sentuh(g)}>${k ? potongan(w, c[2].filter(r => r[0] === g)) : w}</button>`]; })}</p><p class="ptm-ref">${rujuk(c)}</p></div>
      ${gr ? html`<${Peta} m=${gr[0]} asal=${gr[4]} saring=${h} />` : adaMad(h) ? html`<${AlurNapas} h=${h} />` : null}`}
    kanan=${html`<div class="ptm-sh">${habis ? html`<h2>${s.salah > 90 ? "Ini katanya." : `Betul, itu ${nama(h)}.`}</h2><p class="ptm-sub">${cara(h)}</p><div class="ptm-du"><${Dengar} c=${c} garis /><button type="button" class="ptm-tb" data-lanjut onClick=${() => lanjut(!s.salah)}>Lanjut</button></div>`
      : html`<h2>${s.x != null ? "Bukan kata itu. Coba lagi." : s.kena.length ? "Betul. Masih ada lagi di ayat ini." : `Sentuh kata yang dibaca ${nama(h).toLowerCase().replace("allah", "Allah")}.`}</h2><p class="ptm-sub">${gr ? "Huruf yang menyala di mulut adalah petunjuknya." : cara(h)}</p>
        ${s.salah >= 2 ? html`<div class="ptm-du"><button type="button" class="ptm-tb g" onClick=${() => set({ kena: kata, salah: 99, x: null })}>Tunjukkan jawabannya</button></div>` : null}`}</div>`} />`;
}
