// v11.3 Games Islami, bagian berpikir: Siapa aku, Cuaca hati, Susun kata, Tebak kata, Warung, Sudoku gambar, Cermin, Pandu lebah, Ikuti bunyi, Dapur warna, Terapung atau tenggelam,
// dan permainan dari Main bergambar (pola, beda, bayangan, berhitung) yang kini punya lima level.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { Gb, Bangun, WARNA } from "./kuis_rupa.js";
import { bunyi, bicara, bicaraUrut, lamaKata } from "./kuis_suara.js";
import { getar } from "./kuis_dasar.js";
import { Adegan } from "./adegan.js";
import { IsiBayang, IsiBeda, IsiPola, IsiHitung, BAYANG, SERUPA, BUAH, WB, BP } from "./kuis_balita.js";
import { SIAPA, HATI, CUACA, KATA, TEBAKKATA, BARANG, CAMPURAN, APUNG, kalimatCampur } from "./gi_isi.js";

export const besar = t => t[0].toUpperCase() + t.slice(1);
const kls = (ok, betul, kena) => (ok ? (betul ? "benar" : "redup") : kena ? "kena" : "");
const urut = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ---------- Siapa aku? ----------
const Siapa = ({ q, ok, salah, benar, coba }) => html`<div class=${"gi-tanya" + (ok ? " buka" : "")}><${Gb} n=${q.x[0]} kelas=${ok ? "" : "hitam"} />${ok ? null : html`<b aria-hidden="true">?</b>`}</div>
  <p class="gi-petunjuk">${q.x[3].join(" ")}</p>
  <div class="qb-op g" data-n=${q.op.length}>${q.op.map(a => html`<button type="button" key=${a} class=${kls(ok, a === q.x[0], salah.includes(a))} aria-label=${a} onClick=${() => (a === q.x[0] ? benar(besar(q.x[1]) + "!", 2300) : coba(a))}><${Gb} n=${a} /></button>`)}</div>`;

// ---------- Cuaca hati ----------
const Awan = ({ w = "#fff", y = 30 }) => html`<path transform=${`translate(18 ${y})`} d="M12 38a15 15 0 0 1 1-30 21 21 0 0 1 40-3 17 17 0 0 1 10 33z" fill=${w} />`;
export const Cuaca = ({ c, s = 74 }) => html`<svg width=${s} height=${s} viewBox="0 0 100 100" aria-hidden="true" class=${"gi-cc c-" + c}>${{
  cerah: html`<g class="pt">${urut(8, i => html`<rect key=${i} x="47" y="6" width="6" height="16" rx="3" fill="#F6B92C" transform=${`rotate(${i * 45} 50 50)`} />`)}</g><circle cx="50" cy="50" r="23" fill="#FFCF4A" /><path d="M41 53q9 9 18 0" stroke="#8A5A05" stroke-width="3.500" fill="none" stroke-linecap="round" /><circle cx="42" cy="45" r="2.800" fill="#8A5A05" /><circle cx="58" cy="45" r="2.800" fill="#8A5A05" />`,
  hujan: html`<${Awan} w="#A9BCCB" y=${14} />${[30, 48, 66].map((x, i) => html`<path key=${i} class="tt" style=${`--i:${i}`} d=${`M${x} 62q-7 10 0 14 7-4 0-14z`} fill="#3C8FD0" />`)}`,
  petir: html`<${Awan} w="#5E5A74" y=${10} /><path class="kl2" d="M54 46L36 70h13l-6 22 24-30H53l8-16z" fill="#FFC83D" />`,
  gelap: html`<circle cx="50" cy="50" r="40" fill="#28335C" /><path d="M62 24a28 28 0 1 0 14 40 24 24 0 0 1-14-40z" fill="#F4DE9B" /><circle cx="70" cy="34" r="2.500" fill="#fff" /><circle cx="30" cy="26" r="2" fill="#fff" />`,
  angin: html`${[[30, 60], [48, 74], [66, 52]].map(([y, p], i) => html`<path key=${i} class="tt sm" style=${`--i:${i}`} d=${`M12 ${y}H${p}q14 0 14-10t-12-9`} fill="none" stroke="#5E93B0" stroke-width="6" stroke-linecap="round" />`)}`,
  pelangi: html`${["#E5493B", "#F59A2F", "#F8D24A", "#3FA85A", "#2F7FC1", "#7E56B5"].map((w, i) => html`<path key=${w} d=${`M${10 + i * 5} 70a${40 - i * 5} ${40 - i * 5} 0 0 1 ${80 - i * 10} 0`} fill="none" stroke=${w} stroke-width="5.200" />`)}<ellipse cx="15" cy="74" rx="14" ry="9" fill="#E6EEF3" /><ellipse cx="85" cy="74" rx="14" ry="9" fill="#E6EEF3" />`,
}[c]}</svg>`;
function Hati({ q, m, ok, salah, benar, coba }) {
  const [t, setT] = useState(0), [ucap, setUcap] = useState(false), jd = useRef(0); useEffect(() => { const a = setTimeout(() => setUcap(true), 700), b = setTimeout(() => setUcap(false), 1300 + q.x.t.length * 62); return () => { clearTimeout(a); clearTimeout(b); clearTimeout(jd.current); }; }, []);
  const cuaca = c => { if (t) return; if (c !== q.x.c) return coba(c); bunyi("kata", 3); getar(12); setT(1); bicaraUrut([CUACA[c][0] + ".", "Apa yang sebaiknya kita lakukan?", ...(m === "balita" || m === "anak" ? q.b : [])], { hp: m === "balita" || m === "anak" }); };
  return html`<div class="gi-panel"><${Adegan} g=${{ l: q.x.l, i: [["o", q.x.o, 178, { pose: { cerah: "senang", pelangi: "senang", petir: "marah", gelap: "kaget" }[q.x.c] || "sedih", s: 1.25 }]] }} aktif=${ucap ? q.x.o : ""} /></div><p class="gi-kisah">${q.x.t}</p>
    ${t === 0 ? html`<div class="gi-cuaca" data-n=${q.c.length}>${q.c.map(c => html`<button type="button" key=${c} class=${salah.includes(c) ? "kena" : ""} onClick=${() => cuaca(c)}><${Cuaca} c=${c} /><b>${CUACA[c][0]}</b></button>`)}</div>`
      : html`<div class="gi-tahu"><${Cuaca} c=${q.x.c} s=${46} /><b>${CUACA[q.x.c][0]}</b></div><div class="gi-pilih">${q.b.map(b => html`<button type="button" key=${b} class=${kls(ok, b === q.x.b[0], salah.includes(b))} onClick=${() => (b === q.x.b[0] ? benar(q.x.j, 5200) : coba(b))}>${b}</button>`)}</div>${ok ? html`<p class="gi-ket">${q.x.j}</p>` : null}`}`;
}

// ---------- Susun kata ----------
function Kata({ q, ok, salah, benar, coba }) {
  const [isi, setIsi] = useState([]), pakai = isi.map(x => x[1]);
  const ketuk = (h, i) => { if (ok || pakai.includes(i)) return; if (h !== q.x[1][isi.length]) return coba(i + "." + isi.length); const b = [...isi, [h, i]]; setIsi(b); bunyi("kata", b.length); getar(8); if (b.length === q.x[1].length) benar(besar(q.x[1].toLowerCase()) + "!", 2100); };
  return html`<div class=${"gi-tanya kecil" + (ok ? " buka" : "")}><${Gb} n=${q.x[0]} /></div><div class=${"gi-kotak" + (ok ? " jadi" : "")} aria-label="Kata yang disusun">${[...q.x[1]].map((h, i) => html`<i key=${i} class=${isi[i] ? "on" : i === isi.length ? "kini" : ""}>${isi[i] ? isi[i][0] : ""}</i>`)}</div>
    <div class="gi-huruf">${q.h.map((h, i) => html`<button type="button" key=${i} class=${(pakai.includes(i) ? "dipakai" : "") + (salah.includes(i + "." + isi.length) ? " kena" : "")} onClick=${() => ketuk(h, i)}>${h}</button>`)}</div>`;
}

// ---------- Tebak kata ----------
const PAPAN = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const nilaiKata = (t, j) => { const n = [...j], r = [...t].map((h, i) => (h === j[i] ? (n[i] = "", 2) : 0)); [...t].forEach((h, i) => { if (!r[i]) { const p = n.indexOf(h); if (p >= 0) { r[i] = 1; n[p] = ""; } } }); return r; };
function TebakKata({ q, ok, benar, coba }) {
  const [kata, petunjuk] = q.x, [l, setL] = useState([]), [t, setT] = useState(""), [habis, setHabis] = useState(false), warna = {};
  l.forEach(x => nilaiKata(x, kata).forEach((v, i) => { warna[x[i]] = Math.max(warna[x[i]] || 0, v + 1); }));
  const huruf = h => { if (ok || habis || t.length >= kata.length) return; bunyi("ketuk"); setT(t + h); };
  const kirim = () => { if (ok || habis) return; if (t.length < kata.length) { bunyi("salah"); return; } const b = [...l, t]; setL(b); setT(""); if (t === kata) return benar("", 2600); coba("k" + b.length); if (b.length >= 6) setHabis(true); };
  useEffect(() => { const f = e => { if (e.ctrlKey || e.metaKey) return; if (/^[a-z]$/i.test(e.key)) huruf(e.key.toUpperCase()); else if (e.key === "Enter") kirim(); else if (e.key === "Backspace") setT(x => x.slice(0, -1)); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); });
  return html`<p class="gi-petunjuk">Petunjuk: ${petunjuk}</p><div class="gi-tk" style=${`--n:${kata.length}`}>${urut(6, i => { const x = l[i] || (i === l.length ? t : ""), v = l[i] ? nilaiKata(l[i], kata) : null; return html`<div key=${i}>${urut(kata.length, j => html`<i key=${j} style=${`--i:${j}`} class=${v ? "v" + v[j] : x[j] ? "isi" : ""}>${x[j] || ""}</i>`)}</div>`; })}</div>
    ${habis ? html`<div class="gi-habis"><p>Jawabannya <b>${kata}</b></p><button type="button" class="kl-lanjut" onClick=${() => benar("", 300)}>Lanjut</button></div>`
      : html`<div class="gi-papan">${PAPAN.map((b, i) => html`<div key=${b}>${i === 2 ? html`<button type="button" class="lebar" aria-label="Kirim jawaban" onClick=${kirim}><${Icon} n="check" s=${22} w=${3} /></button>` : null}${[...b].map(h => html`<button type="button" key=${h} class=${warna[h] ? "v" + (warna[h] - 1) : ""} onClick=${() => huruf(h)}>${h}</button>`)}${i === 2 ? html`<button type="button" class="lebar" aria-label="Hapus huruf" onClick=${() => { bunyi("batal"); setT(t.slice(0, -1)); }}><${Icon} n="left" s=${22} w=${3} /></button>` : null}</div>`)}</div>
        <p class="gi-ket warna"><i class="v2"></i>tepat <i class="v1"></i>ada, beda tempat <i class="v0"></i>tidak ada</p>`}`;
}

// ---------- Warung kecil ----------
const rp = n => "Rp" + n.toLocaleString("id-ID"), W_UANG = { 500: "#B8A06A", 1000: "#7C8F5A", 2000: "#8B8F98", 5000: "#B9813A", 10000: "#7A5BA8", 20000: "#3F8A5C", 50000: "#2F6FB5" };
const Uang = ({ n, onClick, kelas = "" }) => html`<button type="button" class=${(n < 1000 ? "koin " : "") + kelas} style=${`--wu:${W_UANG[n]}`} aria-label=${rp(n)} onClick=${onClick}>${n >= 1000 ? html`<b>${(n / 1000).toLocaleString("id-ID")}</b><small>ribu</small>` : html`<b>${n}</b>`}</button>`;
function Warung({ q, ok, benar, coba }) {
  const [l, setL] = useState([]), jml = l.reduce((a, x) => a + x, 0), perlu = q.kembali ? q.bayar - q.total : q.total;
  const bayar = () => { if (ok || !l.length) return; if (jml === perlu) return benar(["Uangnya pas! Terima kasih."], 2200); coba("b" + jml + l.length); if (jml > perlu) bicara("Uangnya kebanyakan."); };
  return html`<div class="gi-warung"><div class="brg">${q.b.map((b, i) => html`<span key=${i}><${Gb} n=${b[0]} /><b>${rp(b[3])}</b></span>`)}</div>${q.kembali ? html`<p>Pembeli membayar <b>${rp(q.bayar)}</b>. Berapa kembaliannya?</p>` : q.b.length > 1 ? html`<p>Hitung jumlahnya, lalu bayar.</p>` : null}
      <div class="meja" aria-live="polite">${l.length ? l.map((n, i) => html`<${Uang} key=${i + "." + n} n=${n} kelas="masuk" onClick=${() => { if (ok) return; bunyi("batal"); setL(l.filter((_, j) => j !== i)); }} />`) : html`<em>Taruh uangnya di sini</em>`}</div></div>
    <div class="gi-dompet">${q.u.map(n => html`<${Uang} key=${n} n=${n} onClick=${() => { if (ok || l.length > 13) return; bunyi("ketuk"); getar(8); setL([...l, n].sort((a, b) => b - a)); }} />`)}</div>
    <button type="button" class="kl-lanjut" disabled=${!l.length || ok} onClick=${bayar}>${q.kembali ? "Beri kembalian" : "Bayar"}${q.bantu && l.length ? " " + rp(jml) : ""}</button>`;
}

// ---------- Sudoku gambar ----------
const ISI_SDK = [["apel", "pisang", "anggur", "jeruk", "stroberi", "nanas"], ["kucing", "ayam", "kelinci", "ikan", "kupu", "bebek"], ["masjid", "bulan", "matahari", "bintang", "payung", "pohon"], ["mobil", "bus", "sepeda", "kereta", "perahu", "pesawat"]];
function buatSudoku(n, kosong, r, ak) {
  const bw = n === 4 ? 2 : 3, bh = 2, dasar = (y, x) => (bw * (y % bh) + Math.floor(y / bh) + x) % n, simbol = ak(urut(n, i => i));
  const baris = ak(urut(n / bh, i => i)).flatMap(b => ak(urut(bh, i => b * bh + i))), kolom = ak(urut(n / bw, i => i)).flatMap(b => ak(urut(bw, i => b * bw + i)));
  const j = baris.map(y => kolom.map(x => simbol[dasar(y, x)])).flat(), s = [...j];
  const boleh = (p, i, v) => { const y = Math.floor(i / n), x = i % n; for (let k = 0; k < n; k++) if (p[y * n + k] === v || p[k * n + x] === v) return false; const y0 = y - y % bh, x0 = x - x % bw; for (let a = 0; a < bh; a++) for (let b = 0; b < bw; b++) if (p[(y0 + a) * n + x0 + b] === v) return false; return true; };
  const jumlah = (p, maks) => { let t = -1, pil = null; for (let i = 0; i < n * n; i++) if (p[i] < 0) { const o = urut(n, v => v).filter(v => boleh(p, i, v)); if (!pil || o.length < pil.length) { t = i; pil = o; } } if (t < 0) return 1; let c = 0; for (const v of pil) { p[t] = v; c += jumlah(p, maks - c); p[t] = -1; if (c >= maks) break; } return c; };
  let sisa = kosong; for (const i of ak(urut(n * n, v => v))) { if (!sisa) break; const v = s[i]; s[i] = -1; if (jumlah([...s], 2) === 1) sisa--; else s[i] = v; } // selalu punya satu jawaban saja
  return { n, bw, j, s };
}
function Sudoku({ q, ok, benar, coba, salah }) {
  const [p, setP] = useState(q.s), [pilih, setPilih] = useState(q.s.indexOf(-1));
  const isi = v => { if (ok || pilih < 0 || p[pilih] >= 0) return; if (q.j[pilih] !== v) return coba(pilih + "." + v); const b = [...p]; b[pilih] = v; setP(b); bunyi("kata", b.filter((x, i) => x >= 0 && q.s[i] < 0).length % 8); getar(8); const lanjut = b.indexOf(-1, pilih), d = lanjut < 0 ? b.indexOf(-1) : lanjut; setPilih(d); if (d < 0) benar("", 2200); };
  return html`<div class="gi-sdk" style=${`--n:${q.n}`}>${p.map((v, i) => { const y = Math.floor(i / q.n), x = i % q.n; return html`<button type="button" key=${i} class=${(q.s[i] >= 0 ? "tetap" : v >= 0 ? "baru" : "") + (pilih === i ? " kini" : "") + (x % q.bw === q.bw - 1 && x < q.n - 1 ? " kn" : "") + (y % 2 && y < q.n - 1 ? " bw" : "")} aria-label=${`Baris ${y + 1} kolom ${x + 1}${v >= 0 ? ", " + q.g[v] : ", kosong"}`} disabled=${q.s[i] >= 0} onClick=${() => { if (v < 0) { bunyi("ketuk"); setPilih(i); } }}>${v >= 0 ? html`<${Gb} n=${q.g[v]} />` : null}</button>`; })}</div>
    <div class="gi-nampan">${urut(q.n, v => html`<button type="button" key=${v} class=${salah.includes(pilih + "." + v) ? "kena" : ""} aria-label=${q.g[v]} onClick=${() => isi(v)}><${Gb} n=${q.g[v]} /></button>`)}</div>`;
}

// ---------- Cermin ----------
function Cermin({ q, ok, benar, coba }) {
  const [p, setP] = useState({}), [w, setW] = useState(q.w[0]), n = q.n, jml = Object.keys(q.p).length;
  const ketuk = (y, x) => { if (ok || x < n) return; const a = y + "." + (2 * n - 1 - x), k = y + "." + x; if (p[k]) return; if (q.p[a] !== w) return coba(k + w); const b = { ...p, [k]: w }; setP(b); bunyi("kata", Object.keys(b).length % 8); getar(8); if (Object.keys(b).length === jml) benar("", 2300); };
  return html`<div class="gi-cermin" style=${`--n:${n * 2}`}>${urut(q.t, y => urut(n * 2, x => { const c = x < n ? q.p[y + "." + x] : p[y + "." + x]; return html`<button type="button" key=${y + "." + x} class=${(x < n ? "kiri" : "") + (x === n ? " batas" : "") + (c ? " on" : "")} style=${c ? `background:${WARNA[c]}` : null} tabindex=${x < n ? -1 : 0} aria-label=${`Baris ${y + 1} kolom ${x + 1}${c ? ", " + c : ""}`} onClick=${() => ketuk(y, x)}></button>`; }))}</div>
    ${q.w.length > 1 ? html`<div class="gi-warna">${q.w.map(x => html`<button type="button" key=${x} class=${w === x ? "on" : ""} style=${`--wb:${WARNA[x]}`} aria-label=${x} aria-pressed=${w === x} onClick=${() => { bunyi("ketuk"); setW(x); }}></button>`)}</div>` : null}`;
}

// ---------- Pandu lebah ----------
const ARAH = { atas: [0, -1, -90], bawah: [0, 1, 90], kiri: [-1, 0, 180], kanan: [1, 0, 0] };
const jalanPendek = (n, batu, a, b) => { const antre = [[a, []]], lihat = new Set([a.join()]); while (antre.length) { const [p, j] = antre.shift(); if (p[0] === b[0] && p[1] === b[1]) return j; for (const k in ARAH) { const c = [p[0] + ARAH[k][0], p[1] + ARAH[k][1]], s = c.join(); if (c[0] < 0 || c[1] < 0 || c[0] >= n || c[1] >= n || batu.has(s) || lihat.has(s)) continue; lihat.add(s); antre.push([c, [...j, k]]); } } return null; };
function buatLebah(k, r, ak) {
  const n = k < 4 ? 4 : k < 7 ? 5 : 6, min = Math.min(4 + Math.floor(k / 1.6), n * 2 - 2), dua = k >= 6;
  for (let c = 0; c < 400; c++) {
    const l = ak(urut(n * n, i => [i % n, Math.floor(i / n)])), [a, b, t] = l, batu = new Set(l.slice(3, 3 + Math.min(n * n / 3, 2 + k)).map(x => x.join()));
    const j = dua ? [jalanPendek(n, batu, a, t), jalanPendek(n, batu, t, b)] : [jalanPendek(n, batu, a, b)]; if (j.some(x => !x)) continue; const p = j.flat().length; if (p >= min && p <= min + 3) return { n, a, b, t: dua ? t : null, batu: [...batu], maks: p + 3 };
  }
  return { n, a: [0, 0], b: [n - 1, 0], t: null, batu: [], maks: n + 3 };
}
function PanduLebah({ q, ok, benar, coba }) {
  const [l, setL] = useState([]), [p, setP] = useState(q.a), [jalan, setJalan] = useState(-1), [ambil, setAmbil] = useState(!q.t), jd = useRef(0), ar = useRef(0);
  useEffect(() => () => clearTimeout(jd.current), []);
  const terbang = () => {
    if (ok || jalan >= 0 || !l.length) return; let kini = q.a, dapat = !q.t, i = 0; setP(kini); setAmbil(dapat);
    const maju = () => {
      if (i >= l.length) { setJalan(-1); if (dapat && kini[0] === q.b[0] && kini[1] === q.b[1]) benar("Lebah sampai ke bunga!", 2500); else gagal(); return; }
      const [dx, dy, a] = ARAH[l[i]], c = [kini[0] + dx, kini[1] + dy]; ar.current = a; setJalan(i); if (c[0] < 0 || c[1] < 0 || c[0] >= q.n || c[1] >= q.n || q.batu.includes(c.join())) { bunyi("letus"); gagal(); return; }
      kini = c; setP(c); bunyi("petik", 1 + i % 6); if (q.t && c[0] === q.t[0] && c[1] === q.t[1] && !dapat) { dapat = true; setAmbil(true); bunyi("bintang", 1); } i++; jd.current = setTimeout(maju, 430);
    };
    const gagal = () => { coba("t" + Date.now()); bicara("Lebahnya menabrak. Perbaiki panahnya, ya!"); jd.current = setTimeout(() => { setJalan(-1); setP(q.a); setAmbil(!q.t); ar.current = 0; }, 900); };
    jd.current = setTimeout(maju, 200);
  };
  const tambah = k => { if (jalan >= 0 || ok || l.length >= q.maks) return; bunyi("ketuk"); getar(8); setL([...l, k]); };
  const Panah = ({ k, s = 22 }) => html`<svg width=${s} height=${s} viewBox="0 0 24 24" style=${`transform:rotate(${ARAH[k][2]}deg)`} aria-hidden="true"><path d="M4 12h15M13 5.500l6.500 6.500-6.500 6.500" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" /></svg>`;
  return html`${q.t ? html`<p class="gi-petunjuk">Ambil madunya dulu, baru ke bunga.</p>` : null}<div class="gi-kebun" style=${`--n:${q.n}`}>${urut(q.n * q.n, i => { const x = i % q.n, y = Math.floor(i / q.n), s = x + "," + y; return html`<i key=${i} class=${(x + y) % 2 ? "b" : ""}>${q.batu.includes(s) ? html`<${Gb} n=${(x * 3 + y) % 2 ? "pohon" : "gunung"} />` : s === q.b.join() ? html`<${Gb} n="bunga" kelas="tuju" />` : q.t && s === q.t.join() && !ambil ? html`<${Gb} n="madu" />` : null}</i>`; })}
      <span class="lb" style=${`transform:translate(${p[0] * 100}%,${p[1] * 100}%)`}><${Gb} n="lebah" kelas=${ar.current === 0 ? "balik" : ""} /></span></div>
    <div class="gi-rute" aria-label=${`${l.length} dari ${q.maks} panah`}>${urut(q.maks, i => (l[i] ? html`<button type="button" key=${i} class=${jalan === i ? "kini" : ""} aria-label=${`Hapus panah ${l[i]}`} onClick=${() => { if (jalan >= 0 || ok) return; bunyi("batal"); setL(l.filter((_, j) => j !== i)); }}><${Panah} k=${l[i]} /></button>` : html`<i key=${i}></i>`))}</div>
    <div class="gi-arah">${["kiri", "atas", "bawah", "kanan"].map(k => html`<button type="button" key=${k} aria-label=${k} onClick=${() => tambah(k)}><${Panah} k=${k} s=${30} /></button>`)}</div>
    <button type="button" class="kl-lanjut" disabled=${!l.length || jalan >= 0 || ok} onClick=${terbang}><${Icon} n="play" s=${20} />Terbangkan</button>`;
}

// ---------- Ikuti bunyi ----------
const W_NADA = ["#E5493B", "#F5B52A", "#2E9E5B", "#2F7FC1", "#8A4FB8", "#E0709E"];
// v18.6 tiap bunyi punya penyanyinya sendiri; ia melompat saat bunyinya berbunyi
const HEWAN_NADA = ["kucing", "bebek", "katak", "burung", "kelinci", "ayam"];
function Irama({ q, ok, benar, coba }) {
  const [n, setN] = useState(q.awal), [nyala, setNyala] = useState(-1), [pos, setPos] = useState(-1), jd = useRef([]), bersih = () => { jd.current.forEach(clearTimeout); jd.current = []; };
  const putar = (sampai, tunda) => { bersih(); setPos(-1); for (let i = 0; i < sampai; i++) { jd.current.push(setTimeout(() => { setNyala(q.l[i]); bunyi("petik", 1 + q.l[i]); }, tunda + i * q.laju)); jd.current.push(setTimeout(() => setNyala(-1), tunda + i * q.laju + q.laju * 0.62)); } jd.current.push(setTimeout(() => { setPos(0); if (sampai === q.awal) bicara("Sekarang giliranmu!"); }, tunda + sampai * q.laju)); };
  useEffect(() => { putar(q.awal, 2300); return bersih; }, []);
  const ketuk = i => { if (pos < 0 || ok) return; setNyala(i); jd.current.push(setTimeout(() => setNyala(-1), 190)); if (q.l[pos] !== i) { coba("i" + Date.now()); putar(n, 1100); return; } bunyi("petik", 1 + i); getar(8); if (pos + 1 < n) { setPos(pos + 1); return; } setPos(-1); if (n >= q.l.length) { benar("", 2200); return; } setN(n + 1); jd.current.push(setTimeout(() => putar(n + 1, 500), 250)); };
  return html`<p class="gi-petunjuk">${pos < 0 && !ok ? "Dengarkan" : ok ? "Selesai" : "Giliranmu"}: ${n} dari ${q.l.length} bunyi</p><div class=${"gi-nada" + (pos < 0 ? " tunggu" : "")} data-n=${q.pad}>${urut(q.pad, i => html`<button type="button" key=${i} class=${nyala === i ? "on" : ""} style=${`--wb:${W_NADA[i]}`} aria-label=${`Bunyi ${i + 1}`} onPointerDown=${e => { e.preventDefault(); ketuk(i); }} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") ketuk(i); }}><${Gb} n=${HEWAN_NADA[i]} /></button>`)}</div>
    <button type="button" class="kl-kedua" disabled=${pos < 0 || ok} onClick=${() => putar(n, 300)}>Dengar lagi</button>`;
}

// ---------- Dapur warna ----------
const Tetes = ({ w, kelas = "" }) => html`<${Bangun} b="tetes" w=${w} kelas=${kelas} />`;
const Dapur = ({ q, ok, salah, benar, coba }) => html`<div class=${"gi-panci" + (ok ? " aduk" : "")} style=${`--a:${WARNA[q.x[0]]};--b:${WARNA[q.x[1]]};--c:${WARNA[q.x[2]]}`}><span class="ts"><${Tetes} w=${q.x[0]} kelas="t1" /><${Tetes} w=${q.x[1]} kelas="t2" /></span><span class="mk"><i></i></span></div>
  <div class="qb-op" data-n=${q.op.length}>${q.op.map(w => html`<button type="button" key=${w} class=${kls(ok, w === q.x[2], salah.includes(w))} aria-label=${w} onClick=${() => (w === q.x[2] ? benar("", 2500) : coba(w))}><${Bangun} b="lingkaran" w=${w} /></button>`)}</div>${ok ? html`<p class="qb-kabar"><b>${besar(q.x[2])}</b></p>` : null}`;

// ---------- Terapung atau tenggelam ----------
const Apung = ({ q, ok, salah, benar, coba }) => {
  const [jatuh, setJatuh] = useState(false), jd = useRef(0); useEffect(() => () => clearTimeout(jd.current), []);
  const tebak = v => { if (jatuh) return; setJatuh(true); bunyi("siram"); jd.current = setTimeout(() => { if (v !== q.x[2]) coba("v"); const u = [q.x[2] ? "Terapung!" : "Tenggelam!", q.x[3]]; benar(u, Math.max(3600, u.reduce((a, t) => a + (lamaKata(t) || 1.6) * 1000, 900))); }, 1150); };
  return html`<div class=${"gi-kolam" + (jatuh ? (q.x[2] ? " apung" : " karam") : "")}><span class="bd"><${Gb} n=${q.x[0]} /></span><svg viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true"><path class="o1" d="M-40 26q25-16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V170H-40z" fill="#4FB3DF" opacity=".72" /><path class="o2" d="M-40 34q25 14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V170H-40z" fill="#2483BE" opacity=".62" /></svg></div>
    ${ok ? html`<p class="gi-ket"><b>${q.x[1]} ${q.x[2] ? "terapung" : "tenggelam"}.</b> ${q.x[3]}</p>` : html`<div class="gi-dua"><button type="button" disabled=${jatuh} onClick=${() => tebak(1)}><svg viewBox="0 0 60 44" aria-hidden="true"><circle cx="30" cy="16" r="11" fill="#F29A2E" /><path d="M2 24q7-6 14 0t14 0 14 0 14 0v18H2z" fill="#3C9AD0" opacity=".85" /></svg>Terapung</button><button type="button" disabled=${jatuh} onClick=${() => tebak(0)}><svg viewBox="0 0 60 44" aria-hidden="true"><path d="M2 10q7-6 14 0t14 0 14 0 14 0v32H2z" fill="#3C9AD0" opacity=".85" /><circle cx="30" cy="31" r="10" fill="#F29A2E" /></svg>Tenggelam</button></div>`}`;
};

const kd = (k, ...v) => v[Math.min(v.length, Math.max(1, k)) - 1]; // nilai menurut tingkat 1–9
export const PIKIR = {
  siapa: { Isi: Siapa, ucap: q => q.x[3], buat: (k, r, ak, m, l) => ak(SIAPA).slice(0, 5).map(x => ({ x, op: ak([x[0], ...ak(x[4]).slice(0, m === "balita" ? kd(l, 1, 2, 2, 3, 3) : kd(l, 2, 3, 3, 5, 5))]) })) },
  hati: { Isi: Hati, tanya: () => "Bagaimana cuaca hatinya?", ucap: q => [q.x.t, "Bagaimana cuaca hatinya?"], buat: (k, r, ak, m, l) => { const L = HATI[m], n = 3; return urut(n, i => L[((l - 1) * n + i) % L.length]).map(x => ({ x, c: ak([x.c, ...ak(Object.keys(CUACA).filter(c => c !== x.c && !(x.c === "cerah" && c === "pelangi") && !(x.c === "pelangi" && c === "cerah"))).slice(0, kd(l, 1, 2, 2, 3, 4))]), b: ak(x.b.slice(0, m === "balita" ? 2 : kd(l, 2, 3, 3, 4, 4))) })); } },
  kata: { Isi: Kata, buat: (k, r, ak) => { const p = kd(k, 3, 3, 4, 4, 5, 5, 6, 7, 8), L = KATA.filter(x => x[1].length <= p && x[1].length >= p - 1), z = (L.length >= 5 ? L : KATA.filter(x => x[1].length >= p - 2)); return ak(z).slice(0, 5).map(x => ({ x, h: ak([...x[1], ...ak([..."AIUEOKNTSRMBL"].filter(h => !x[1].includes(h))).slice(0, kd(k, 0, 0, 0, 1, 2, 3, 3, 4, 5))]) })); } },
  tebakkata: { Isi: TebakKata, ucap: () => ["Tebak katanya dari petunjuk warna!"], buat: (k, r, ak, m, l) => ak(TEBAKKATA[l - 1]).slice(0, m === "dewasa" && l > 1 ? 2 : 1).map(x => ({ x })) },
  warung: { Isi: Warung, tanya: q => (q.kembali ? "Berapa kembaliannya?" : "Bayar dengan uang yang pas!"), ucap: q => ["Bayar dengan uang yang pas!"], buat: (k, r, ak) => urut(4, () => {
    const n = kd(k, 1, 1, 1, 1, 2, 2, 2, 3, 3), b = ak(BARANG.filter(x => k > 5 || x[2] <= 8)).slice(0, n).map(x => [...x, x[2] * 1000 + (k >= 4 && r() < 0.5 ? 500 : 0)]), total = b.reduce((a, x) => a + x[3], 0), kembali = k >= 7 || (k === 6 && r() < 0.5), bayar = [10000, 20000, 50000, 100000].find(x => x > total);
    return { b, total, kembali, bayar, bantu: k < 6, u: k < 4 ? [1000, 2000, 5000] : k < 6 ? [500, 1000, 2000, 5000, 10000] : [500, 1000, 2000, 5000, 10000, 20000] }; }) },
  sudoku: { Isi: Sudoku, buat: (k, r, ak) => { const n = k < 7 ? 4 : 6, q = buatSudoku(n, kd(k, 4, 5, 6, 7, 8, 10, 14, 18, 22), r, ak); return [{ ...q, g: ak(ak(ISI_SDK)[0]) }]; } },
  cermin: { Isi: Cermin, buat: (k, r, ak) => { const n = kd(k, 2, 3, 3, 4, 4, 4, 5, 5, 6), t = kd(k, 4, 4, 5, 5, 6, 7, 8, 9, 9), w = ak(["merah", "biru", "kuning", "hijau", "ungu"]).slice(0, kd(k, 1, 1, 1, 2, 2, 3, 3, 4, 4)), p = {}; ak(urut(n * t, i => i)).slice(0, Math.round(n * t * 0.44)).forEach((i, j) => { p[Math.floor(i / n) + "." + i % n] = w[j % w.length]; }); return [{ n, t, w, p }]; } },
  lebah: { Isi: PanduLebah, buat: (k, r, ak) => urut(k < 5 ? 3 : 2, () => buatLebah(k, r, ak)) },
  irama: { Isi: Irama, ucap: () => ["Dengarkan, lalu tirukan!"], buat: (k, r) => { const pad = kd(k, 3, 3, 4, 4, 4, 5, 5, 6, 6), n = kd(k, 3, 4, 4, 5, 6, 6, 7, 8, 9), l = []; while (l.length < n) { const x = Math.floor(r() * pad); if (l.length < 2 || !(l[l.length - 1] === x && l[l.length - 2] === x)) l.push(x); } return [{ pad, l, awal: kd(k, 1, 2, 2, 2, 3, 3, 3, 4, 4), laju: kd(k, 760, 700, 640, 600, 560, 520, 480, 440, 400) }]; } },
  campurwarna: { Isi: Dapur, tanya: q => kalimatCampur(q.x), ucap: q => [kalimatCampur(q.x)], buat: (k, r, ak) => ak(CAMPURAN.slice(0, k < 3 ? 3 : 6)).slice(0, k < 2 ? 3 : 5).map(x => ({ x, op: ak([x[2], ...ak(["jingga", "hijau", "ungu", "merah muda", "abu-abu", "cokelat", "biru", "kuning"].filter(w => !x.includes(w))).slice(0, kd(k, 1, 2, 2, 3, 3, 3, 5, 5, 5))]) })) },
  apung: { Isi: Apung, tanya: () => "Terapung atau tenggelam?", ucap: q => [q.x[1] + "!", "Terapung atau tenggelam?"], buat: (k, r, ak) => ak(APUNG).slice(0, kd(k, 3, 4, 4, 5, 5, 6, 7, 7, 7)).map(x => ({ x })) },
  bayang: { Isi: IsiBayang, buat: (k, r, ak) => ak(BAYANG).slice(0, 5).map(a => ({ a, op: ak([a, ...ak(BAYANG.filter(x => x !== a)).slice(0, kd(k, 1, 2, 3, 3, 5))]) })) },
  beda: { Isi: IsiBeda, buat: (k, r, ak) => ak(SERUPA).slice(0, 5).map(([a, b]) => { const n = kd(k, 3, 4, 6, 9, 9, 12, 16), j = Math.floor(r() * n), t = r() < 0.5; return { k: j, l: urut(n, i => ((i === j) !== t ? b : a)) }; }) },
  pola: { Isi: IsiPola, buat: (k, r, ak) => urut(5, i => { const w = ak(WB).slice(0, 3), b = i % 2 && k > 1 ? ak(BP).slice(0, 3) : Array(3).fill(ak(BP)[0]), [kod, jw] = ak([[[[0, 1, 0, 1, 0], 1]], [[[0, 1, 0, 1, 0], 1], [[0, 0, 1, 0, 0], 1]], [[[0, 1, 2, 0, 1], 2], [[0, 1, 1, 0, 1], 1]], [[[0, 1, 2, 0, 1], 2], [[0, 0, 1, 1, 0], 0]], [[[0, 1, 2, 2, 1], 0], [[0, 1, 2, 1, 0], 1], [[0, 0, 1, 0, 0], 1]], [[[0, 1, 2, 2, 1], 0], [[0, 1, 0, 2, 0], 1]], [[[0, 1, 0, 2, 0], 1], [[2, 1, 0, 2, 1], 0], [[0, 1, 2, 2, 1], 0]]][Math.min(6, k - 1)])[0]; return { p: kod.map(x => [b[x], w[x]]), jw, isi: [0, 1, 2].map(x => [b[x], w[x]]), op: ak([0, 1, 2]) }; }) },
  hitung: { Isi: IsiHitung, tanya: q => `Ada berapa ${q.b[1]}?`, ucap: q => [`Ada berapa ${q.b[1]}?`], buat: (k, r, ak) => ak(BUAH).slice(0, 5).map(b => { const [a, z] = kd(k, [1, 3], [2, 5], [4, 7], [6, 9], [8, 10]), n = a + Math.floor(r() * (z - a + 1)), op = new Set([n]); while (op.size < 3) { const x = n + Math.floor(r() * 5) - 2; if (x > 0 && x <= 12) op.add(x); } return { b, n, op: [...op].sort((p, q) => p - q) }; }) },
};
