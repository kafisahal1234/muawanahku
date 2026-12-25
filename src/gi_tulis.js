// v18.4 Menulis yang seru: Bikin komik (tempat, tokoh, gaya, dan balon kata dipilih sendiri) dan Tulis cerita (dari gambar yang dikocok).
// Yang ditulis anak tetap di perangkat ini; hasilnya masuk Karyaku dan bisa disimpan sebagai PDF.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon } from "./ui.js";
import { Gb, alamatGambar } from "./kuis_rupa.js";
import { bunyi } from "./kuis_suara.js";
import { alamatAdegan } from "./adegan.js";
import { simpanKarya } from "./gi_karya.js";
import { TombolPentas } from "./gi_studio.js";

const _g = {}; const muat = src => _g[src] || (_g[src] = new Promise((ok, no) => { const g = new Image(); g.onload = () => ok(g); g.onerror = () => { delete _g[src]; no(); }; g.src = src; }));
const LB = 720, TG = 420, HURUF = "Baloo, Montserrat, Inter, sans-serif";
/** memecah teks menjadi baris yang muat */
function baris(x, t, lebar) { const l = []; let b = ""; for (const k of t.split(/\s+/)) { const c = b ? b + " " + k : k; if (x.measureText(c).width > lebar && b) { l.push(b); b = k; } else b = c; } if (b) l.push(b); return l; }

// ---------- komik ----------
const TEMPAT = [["jalan", "Halaman"], ["asrama", "Asrama"], ["kamar", "Kamar"], ["dapur", "Dapur"], ["makan", "Ruang makan"], ["pasar", "Pasar"], ["sekolah", "Kelas"], ["masjid", "Masjid"], ["malam", "Malam"], ["padang", "Padang"]];
const TOKOH = [["adik", "Adik"], ["teman", "Teman"], ["santri", "Santri"], ["putri", "Putri"], ["kakak", "Kakak"], ["ibu", "Ibu"], ["ayah", "Ayah"], ["ustadzah", "Ustadzah"], ["guru", "Guru"], ["musyrif", "Musyrif"], ["nenek", "Nenek"], ["kakek", "Kakek"]];
const GAYA = [["diam", "Berdiri"], ["sapa", "Menyapa"], ["senang", "Gembira"], ["marah", "Kesal"], ["sedih", "Sedih"], ["kaget", "Kaget"], ["tunjuk", "Menunjuk"], ["ulur", "Memberi"], ["jalan", "Berjalan"], ["duduk", "Duduk"], ["doa", "Berdoa"]];
const IDE = {
  anak: ["Sandal yang tertukar", "Kucing masuk kelas", "Bekal untuk teman", "Hujan di tengah jalan", "Rahasia kotak biru"],
  remaja: ["Pesan yang salah kirim", "Piket yang terlupa", "Teman baru di asrama", "Lomba tinggal satu hari", "Uang yang ditemukan"],
  dewasa: ["Antrean di pasar", "Tetangga baru", "Anak bertanya tentang bulan", "Resep nenek", "Satu hari tanpa ponsel"],
};
export const buatKomik = (k, r, ak, m, l) => [{ a: "Bikin komik: " + ak(IDE[m] || IDE.anak)[0], jd: "", n: [2, 3, 4, 4, 6][l - 1] }].map(q => ({ ...q, jd: q.a.replace("Bikin komik: ", "") }));
const kosong = i => ({ l: TEMPAT[[0, 1, 6, 5, 7, 3][i % 6]][0], o: [["adik", "sapa"], i % 2 ? ["teman", "diam"] : null], t: "", s: 0 });
/** satu kotak komik digambar di kanvas LB × TG */
async function gambarKotak(c, p, no) {
  const x = c.getContext("2d"), [lt, ...tk] = await Promise.all([muat(alamatAdegan(p.l)), ...p.o.map(o => (o ? muat(alamatAdegan(o.join("_"))) : null))]);
  x.clearRect(0, 0, LB, TG); x.drawImage(lt, 0, 0, LB, TG); const dua = tk[0] && tk[1], X = dua ? [LB * 0.3, LB * 0.7] : [LB / 2, LB / 2], t = 330, l = t * 510 / 600;
  tk.forEach((g, i) => { if (!g) return; x.save(); x.translate(X[i], TG - 14); if (i === 1 || (!dua && i)) x.scale(-1, 1); x.drawImage(g, -l / 2, -t * 0.94, l, t); x.restore(); });
  if (p.t.trim()) { let u = 40, br; do { x.font = `700 ${u}px ${HURUF}`; br = baris(x, p.t.trim(), LB - 110); u -= 2; } while (br.length > 3 && u > 18); const h = br.length * (u + 8) + 30, w = Math.max(150, ...br.map(b => x.measureText(b).width)) + 48, sx = X[p.o[p.s] ? p.s : p.o[0] ? 0 : 1], a = Math.max(16, Math.min(LB - 16 - w, sx - w / 2)), ujung = Math.max(a + 40, Math.min(a + w - 40, sx)), b = 14;
    x.fillStyle = "#fff"; x.strokeStyle = "#1F2933"; x.lineWidth = 4; x.lineJoin = "round"; x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, 26) : x.rect(a, b, w, h); x.fill(); x.stroke(); x.beginPath(); x.moveTo(ujung - 17, b + h - 2); x.lineTo(ujung + 4, b + h + 26); x.lineTo(ujung + 15, b + h - 2); x.fill(); x.beginPath(); x.moveTo(ujung - 17, b + h); x.lineTo(ujung + 4, b + h + 26); x.lineTo(ujung + 15, b + h); x.stroke();
    x.fillStyle = "#1F2933"; x.textAlign = "center"; x.textBaseline = "middle"; br.forEach((s, i) => x.fillText(s, a + w / 2, b + 17 + (u + 10) * (i + 0.5))); }
  if (no) { x.fillStyle = "#F8C81C"; x.beginPath(); x.arc(LB - 34, TG - 34, 22, 0, 7); x.fill(); x.fillStyle = "#1F2933"; x.font = `700 26px ${HURUF}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(no, LB - 34, TG - 32); }
}
const Kotak = ({ p, no }) => { const c = useRef(null); useEffect(() => { const k = c.current; if (k.width !== LB) { k.width = LB; k.height = TG; } let hidup = true; const w = setTimeout(() => gambarKotak(document.createElement("canvas"), p, no).catch(() => { }).then(() => hidup && gambarKotak(k, p, no).catch(() => { })), 40); return () => { hidup = false; clearTimeout(w); }; }, [p, no]); return html`<canvas ref=${c} aria-hidden="true"></canvas>`; };
const Pilihan = ({ l, v, set, gambar, label, kelas = "" }) => html`<div class=${"km-pil " + kelas} role="group" aria-label=${label}>${l.map(([id, n]) => html`<button type="button" key=${id || "tanpa"} class=${v === id ? "on" : ""} aria-pressed=${v === id} onClick=${() => { bunyi("ketuk"); set(id); }}>${gambar && id ? html`<u><img src=${gambar(id)} alt="" loading="lazy" draggable=${false} /></u>` : gambar ? html`<i></i>` : null}<span>${n}</span></button>`)}</div>`;
export function Komik({ q, ok, benar, maju }) {
  const [p, setP] = useState(() => Array.from({ length: q.n }, (_, i) => kosong(i))), [i, setI] = useState(0), [jd, setJd] = useState(q.jd), [tab, setTab] = useState("bicara"), [k, setK] = useState(null), [sibuk, setSibuk] = useState(false), kini = p[i], ubah = o => setP(p.map((x, j) => (j === i ? { ...x, ...o } : x))), isi = p.filter(x => x.t.trim()).length;
  const ganti = (n, bagian, v) => { const o = kini.o.map((x, j) => (j !== n ? x : v === "" ? null : bagian ? [(x || ["adik"])[0], v] : [v, (x || [0, "diam"])[1]])); if (!o[0] && !o[1]) return; ubah({ o, s: o[kini.s] ? kini.s : o[0] ? 0 : 1 }); };
  const selesai = async () => { setSibuk(true); bunyi("pilih"); try { const kol = p.length > 3 ? 2 : 1, br = Math.ceil(p.length / kol), sela = 22, W = kol * LB + (kol + 1) * sela, atas = 118, c = document.createElement("canvas"); c.width = W; c.height = atas + br * (TG + sela); const x = c.getContext("2d"); x.fillStyle = "#FFF6DC"; x.fillRect(0, 0, W, c.height); x.fillStyle = "#C2542B"; let u = 74; do { x.font = `700 ${u}px ${HURUF}`; u -= 3; } while (x.measureText(jd || q.jd).width > W - 80); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(jd || q.jd, W / 2, atas / 2 + 6);
      for (let j = 0; j < p.length; j++) { const s = document.createElement("canvas"); s.width = LB; s.height = TG; await gambarKotak(s, p[j], j + 1); const a = sela + (j % kol) * (LB + sela), b = atas + Math.floor(j / kol) * (TG + sela); x.drawImage(s, a, b); x.strokeStyle = "#1F2933"; x.lineWidth = 6; x.strokeRect(a, b, LB, TG); } setK(await simpanKarya(c, jd || q.jd, "komik")); benar("Wah, berwarna sekali! Aku suka!"); } catch (e) { } setSibuk(false); };
  if (k) return html`<div class="km-hasil"><img src=${k.g} alt=${"Komik " + k.j} /></div><${TombolPentas} k=${k} maju=${maju} />`;
  return html`<input class="km-judul" value=${jd} maxlength="36" aria-label="Judul komik" placeholder="Judul komik" onInput=${e => setJd(e.currentTarget.value)} />
    <div class="km-kotak" data-n=${p.length}>${p.map((x, j) => html`<button type="button" key=${j} class=${j === i ? "on" : ""} aria-label=${`Kotak ${j + 1}`} aria-pressed=${j === i} onClick=${() => { bunyi("ketuk"); setI(j); }}><${Kotak} p=${x} no=${j + 1} /></button>`)}</div>
    <div class="km-atur"><div class="gs-pil" role="group" aria-label=${`Mengatur kotak ${i + 1}`}>${[["bicara", "Kata"], ["t0", "Tokoh kiri"], ["t1", "Tokoh kanan"], ["tempat", "Tempat"]].map(([id, n]) => html`<button type="button" key=${id} class=${tab === id ? "on" : ""} aria-pressed=${tab === id} onClick=${() => { bunyi("ketuk"); setTab(id); }}>${n}</button>`)}</div>
      ${tab === "bicara" ? html`<textarea rows="2" maxlength="90" aria-label=${`Kata di kotak ${i + 1}`} placeholder=${`Tulis yang diucapkan di kotak ${i + 1}`} value=${kini.t} onInput=${e => ubah({ t: e.currentTarget.value })}></textarea>${kini.o[0] && kini.o[1] ? html`<div class="gs-pil kecil" role="group" aria-label="Siapa yang bicara">${[0, 1].map(n => html`<button type="button" key=${n} class=${kini.s === n ? "on" : ""} aria-pressed=${kini.s === n} onClick=${() => { bunyi("ketuk"); ubah({ s: n }); }}>${n ? "Kanan bicara" : "Kiri bicara"}</button>`)}</div>` : null}`
      : tab === "tempat" ? html`<${Pilihan} l=${TEMPAT} v=${kini.l} set=${v => ubah({ l: v })} gambar=${alamatAdegan} label="Pilih tempat" />`
      : [tab === "t1" ? 1 : 0].map(n => html`<div key=${n}><${Pilihan} l=${[["", "Tidak ada"], ...TOKOH]} v=${kini.o[n] ? kini.o[n][0] : ""} set=${v => ganti(n, 0, v)} gambar=${v => alamatAdegan(v + "_diam")} label="Pilih tokoh" kelas="wajah" />${kini.o[n] ? html`<${Pilihan} l=${GAYA} v=${kini.o[n][1]} set=${v => ganti(n, 1, v)} gambar=${v => alamatAdegan(kini.o[n][0] + "_" + v)} label="Pilih gaya" kelas="badan" />` : null}</div>`)}</div>
    <div class="gi-akhir satu"><button type="button" class="kl-lanjut" disabled=${isi < p.length || ok || sibuk} onClick=${selesai}>${isi < p.length ? `Isi ${p.length - isi} kotak lagi` : sibuk ? "Menyusun komik" : "Komikku jadi"}</button></div>`;
}

// ---------- tulis cerita ----------
const GBR = ["kucing", "gajah", "unta", "lebah", "burung", "ikan", "kelinci", "bulan", "matahari", "hujan", "pelangi", "pohon", "bunga", "rumah", "masjid", "pasar", "buku", "pensil", "roti", "madu", "apel", "payung", "perahu", "bus", "roket", "mobil", "bola", "lampu", "kunci", "topi"];
const AWALAN = { anak: ["Pada suatu pagi,", "Tiba-tiba", "Aku punya teman bernama", "Di balik pohon itu"], remaja: ["Tidak ada yang tahu bahwa", "Malam itu,", "Seandainya aku bisa mengulang hari itu,", "Semua bermula ketika"], dewasa: ["Saya masih ingat ketika", "Ibu pernah berkata,", "Perjalanan itu dimulai", "Hari ini saya belajar"] };
export const buatCeritaku = (k, r, ak, m, l) => [{ n: [2, 3, 3, 4, 5][l - 1], min: { anak: [40, 60, 90, 130, 180], remaja: [90, 140, 200, 280, 380], dewasa: [90, 140, 200, 280, 380] }[m][l - 1], aw: AWALAN[m] || AWALAN.anak }];
const kocok = n => [...GBR].filter(x => alamatGambar(x)).sort(() => Math.random() - 0.5).slice(0, n);
export function Cerita({ q, ok, benar, maju }) {
  const [g, setG] = useState(() => kocok(q.n)), [t, setT] = useState(""), [jd, setJd] = useState(""), [k, setK] = useState(null), [ke, setKe] = useState(0), kt = useRef(null), jml = t.trim().length, siap = jml >= q.min;
  const selesai = async () => { bunyi("pilih"); const W = 1000, c = document.createElement("canvas"), x = c.getContext("2d"); try { await document.fonts.load("700 40px Baloo", "a"); } catch (e) { } x.font = `700 38px ${HURUF}`; const br = t.trim().split(/\n+/).flatMap(p => [...baris(x, p, W - 170), null]).slice(0, -1), th = 58, atas = 400; c.width = W; c.height = Math.max(1180, atas + br.length * th + 90); x.fillStyle = "#FFFDF4"; x.fillRect(0, 0, W, c.height); x.fillStyle = "#FBE7C2"; x.fillRect(0, 0, W, 350); x.strokeStyle = "#CFE0EA"; x.lineWidth = 2; for (let y = atas + 16; y < c.height - 30; y += th) { x.beginPath(); x.moveTo(60, y); x.lineTo(W - 60, y); x.stroke(); } x.strokeStyle = "#F3B0A6"; x.beginPath(); x.moveTo(70, 350); x.lineTo(70, c.height); x.stroke();
    x.fillStyle = "#8A4B14"; x.textAlign = "center"; let u = 66; const J = jd.trim() || "Ceritaku"; do { x.font = `700 ${u}px ${HURUF}`; u -= 3; } while (x.measureText(J).width > W - 120); x.fillText(J, W / 2, 96); const s = Math.min(170, (W - 120) / g.length - 20); for (let i = 0; i < g.length; i++) { const im = await muat(alamatGambar(g[i]).replace("%3Csvg%20", "%3Csvg%20width%3D%22300%22%20height%3D%22300%22%20")); x.save(); x.translate(W / 2 + (i - (g.length - 1) / 2) * (s + 24), 226); x.rotate((i % 2 ? 1 : -1) * 0.07); x.drawImage(im, -s / 2, -s / 2, s, s); x.restore(); }
    x.fillStyle = "#24323E"; x.textAlign = "left"; x.font = `700 38px ${HURUF}`; br.forEach((b, i) => { if (b) x.fillText(b, 86, atas + i * th); }); setK(await simpanKarya(c, J, "cerita")); benar("Wah, berwarna sekali! Aku suka!"); };
  if (k) return html`<div class="km-hasil cr"><img src=${k.g} alt=${"Cerita " + k.j} /></div><${TombolPentas} k=${k} maju=${maju} />`;
  return html`<div class="cr-dadu" key=${ke}>${g.map((n, i) => html`<span key=${n} style=${`--i:${i}`}><${Gb} n=${n} /></span>`)}</div>
    <button type="button" class="cr-kocok" onClick=${() => { bunyi("pilih"); setG(kocok(q.n)); setKe(ke + 1); }}><${Icon} n="repeat" s=${18} w=${2.4} />Kocok gambarnya</button>
    <input class="km-judul" value=${jd} maxlength="40" aria-label="Judul cerita" placeholder="Judul ceritaku" onInput=${e => setJd(e.currentTarget.value)} />
    <div class="cr-buku"><textarea ref=${kt} rows="7" maxlength="1500" aria-label="Isi cerita" placeholder="Masukkan semua gambar tadi ke dalam ceritamu." value=${t} onInput=${e => setT(e.currentTarget.value)}></textarea></div>
    ${t ? null : html`<div class="gs-pil kiri" role="group" aria-label="Awal cerita">${q.aw.map(a => html`<button type="button" key=${a} onClick=${() => { bunyi("ketuk"); setT(a + " "); if (kt.current) kt.current.focus(); }}>${a}</button>`)}</div>`}
    <div class="gi-akhir satu"><button type="button" class="kl-lanjut" disabled=${!siap || ok} onClick=${selesai}>${siap ? "Ceritaku jadi" : `Tulis ${q.min - jml} huruf lagi`}</button></div>`;
}
