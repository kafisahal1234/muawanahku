// v18.4 Karyaku: hasil menggambar, mewarnai, dan menulis disimpan di perangkat ini saja (IndexedDB), tidak dikirim ke mana pun.
// Tiap karya bisa disimpan sebagai gambar atau PDF satu halaman berbingkai, dan beberapa karya bisa dijadikan satu buku PDF. Tanpa identitas pondok.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, Icon, Sheet, useApp } from "./ui.js";
import { toast } from "./store.js";
import { muatPdf, simpanFile } from "./pdf.js";
import { bunyi } from "./kuis_suara.js";
import { Panggung } from "./kuis_dasar.js";
import { namaPemain } from "./kuis_pemain.js";

// ---------- penyimpanan ----------
const BATAS = 60; let _db = null, _ingat = [];
const db = () => _db || (_db = new Promise((ok, no) => { const r = indexedDB.open("mq-karya", 1); r.onupgradeneeded = () => r.result.createObjectStore("k", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const jalankan = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("k", mode), q = f(t.objectStore("k")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const kabari = () => dispatchEvent(new Event("mq-karya"));
/** semua karya, yang terbaru dulu */
export const semuaKarya = async () => { try { return (await jalankan("readonly", s => s.getAll())).sort((a, b) => b.t - a.t); } catch (e) { return [..._ingat].sort((a, b) => b.t - a.t); } };
/** simpan satu kanvas sebagai karya. j = judul, jn = macam karya; sumbu = panjang banding lebar bebas */
export async function simpanKarya(kv, j, jn) {
  const s = Math.min(1, 1200 / Math.max(kv.width, kv.height)), c = document.createElement("canvas"); c.width = Math.round(kv.width * s); c.height = Math.round(kv.height * s); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(kv, 0, 0, c.width, c.height);
  const k = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), t: Date.now(), j, jn, w: c.width, h: c.height, g: c.toDataURL("image/jpeg", 0.9) };
  try { await jalankan("readwrite", o => o.put(k)); const l = await semuaKarya(); if (l.length > BATAS) await jalankan("readwrite", o => { l.slice(BATAS).forEach(z => o.delete(z.id)); }); } catch (e) { _ingat = [k, ..._ingat].slice(0, 12); }
  kabari(); return k;
}
export const hapusKarya = async id => { _ingat = _ingat.filter(x => x.id !== id); try { await jalankan("readwrite", o => o.delete(id)); } catch (e) { } kabari(); };
export function useKarya() { const [l, setL] = useState(null); useEffect(() => { let hidup = true; const f = () => semuaKarya().then(x => hidup && setL(x)); f(); addEventListener("mq-karya", f); return () => { hidup = false; removeEventListener("mq-karya", f); }; }, []); return l; }

// ---------- halaman PDF (digambar langsung di kanvas A4) ----------
const LB = 1240, TG = 1754, muatGbr = src => new Promise((ok, no) => { const g = new Image(); g.onload = () => ok(g); g.onerror = no; g.src = src; });
export const BINGKAI = [["galeri", "Galeri", "#C79A3C"], ["taman", "Taman", "#5DB84E"], ["malam", "Malam", "#28407A"], ["polos", "Polos", "#DCE3E8"]];
const ac = b => { let a = b; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const bundar = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
const bintang = (x, a, b, r, w) => { x.fillStyle = w; x.beginPath(); for (let i = 0; i < 10; i++) { const s = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; x.lineTo(a + q * Math.cos(s), b + q * Math.sin(s)); } x.closePath(); x.fill(); };
const bunga = (x, a, b, r, w) => { x.fillStyle = w; for (let i = 0; i < 6; i++) { const s = i * Math.PI / 3; x.beginPath(); x.arc(a + r * 0.62 * Math.cos(s), b + r * 0.62 * Math.sin(s), r * 0.42, 0, 7); x.fill(); } x.fillStyle = "#F8D24A"; x.beginPath(); x.arc(a, b, r * 0.36, 0, 7); x.fill(); };
const daun = (x, a, b, r, s) => { x.save(); x.translate(a, b); x.rotate(s); x.fillStyle = r % 2 ? "#5DB84E" : "#3F9C4B"; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * 0.6, -r * 0.5, r * 1.3, 0); x.quadraticCurveTo(r * 0.6, r * 0.5, 0, 0); x.fill(); x.restore(); };
function latar(x, b) {
  const r = ac(97);
  if (b === "galeri") { const g = x.createLinearGradient(0, 0, 0, TG); g.addColorStop(0, "#F3E7D3"); g.addColorStop(1, "#E6D3B4"); x.fillStyle = g; x.fillRect(0, 0, LB, TG); x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.moveTo(420, 0); x.lineTo(820, 0); x.lineTo(1180, 1300); x.lineTo(60, 1300); x.fill(); x.fillStyle = "#B98A5B"; x.fillRect(0, TG - 170, LB, 170); x.fillStyle = "#FBF4E8"; x.fillRect(0, TG - 196, LB, 34); }
  else if (b === "taman") { x.fillStyle = "#EFFAEA"; x.fillRect(0, 0, LB, TG); for (let i = 0; i < 64; i++) { const sisi = i % 4, u = r(), a = sisi < 2 ? u * LB : sisi === 2 ? r() * 74 : LB - r() * 74, c = sisi === 0 ? r() * 74 : sisi === 1 ? TG - r() * 74 : u * TG; daun(x, a, c, 40 + Math.floor(r() * 24), r() * 6.3); if (i % 2) bunga(x, a, c, 34 + r() * 20, ["#F08DB5", "#F59A2F", "#8A4FB8", "#E5493B", "#4FB3DF"][Math.floor(r() * 5)]); } }
  else if (b === "malam") { const g = x.createLinearGradient(0, 0, 0, TG); g.addColorStop(0, "#152452"); g.addColorStop(1, "#4B4C93"); x.fillStyle = g; x.fillRect(0, 0, LB, TG); for (let i = 0; i < 90; i++) bintang(x, r() * LB, r() * TG, 5 + r() * 15, ["#FFF3C4", "#FFE08A", "#C9D6FF"][i % 3]); x.fillStyle = "#FFE9A6"; x.beginPath(); x.arc(1090, 130, 78, 0, 7); x.fill(); x.fillStyle = "#1C2C5E"; x.beginPath(); x.arc(1126, 108, 70, 0, 7); x.fill(); }
  else { x.fillStyle = "#fff"; x.fillRect(0, 0, LB, TG); }
}
const tulis = (x, t, a, b, u, w, lebar, rata = "center") => { x.fillStyle = w; x.textAlign = rata; x.textBaseline = "alphabetic"; do { x.font = `700 ${u}px Baloo, Montserrat, Inter, sans-serif`; u -= 2; } while (x.measureText(t).width > lebar && u > 18); x.fillText(t, a, b); };
function lukisan(x, g, a, b, w, h, bk) {
  x.save(); x.shadowColor = "rgba(40,25,10,.38)"; x.shadowBlur = 34; x.shadowOffsetY = 16;
  if (bk === "galeri") { const t = 44, q = x.createLinearGradient(a - t, b - t, a + w + t, b + h + t); q.addColorStop(0, "#E9C368"); q.addColorStop(0.5, "#B98427"); q.addColorStop(1, "#EFCF7C"); x.fillStyle = q; bundar(x, a - t, b - t, w + 2 * t, h + 2 * t, 10); x.fill(); x.shadowColor = "transparent"; x.strokeStyle = "rgba(90,55,8,.55)"; x.lineWidth = 4; x.strokeRect(a - t + 13, b - t + 13, w + 2 * t - 26, h + 2 * t - 26); x.fillStyle = "#FFFDF7"; x.fillRect(a - 16, b - 16, w + 32, h + 32); }
  else { const t = bk === "polos" ? 5 : 22; x.fillStyle = bk === "polos" ? "#C6D0D7" : "#fff"; bundar(x, a - t, b - t, w + 2 * t, h + 2 * t, bk === "polos" ? 14 : 30); if (bk === "polos") x.shadowColor = "transparent"; x.fill(); x.shadowColor = "transparent"; }
  x.drawImage(g, a, b, w, h); x.restore();
}
const kanvasA4 = () => { const c = document.createElement("canvas"); c.width = LB; c.height = TG; return c; };
/** satu halaman karya berbingkai */
export async function halamanKarya(k, bk, oleh) {
  const c = kanvasA4(), x = c.getContext("2d"), g = await muatGbr(k.g); latar(x, bk);
  const mw = bk === "galeri" ? 960 : 1010, mh = bk === "galeri" ? 1160 : 1250, s = Math.min(mw / g.width, mh / g.height), w = g.width * s, h = g.height * s, a = (LB - w) / 2, b = 130 + (mh - h) / 2; lukisan(x, g, a, b, w, h, bk);
  const y = bk === "galeri" ? Math.min(b + h + 108, 1340) : Math.min(b + h + 70, 1430), lp = 760;
  if (bk === "galeri" || bk === "taman") { x.save(); x.shadowColor = "rgba(40,25,10,.25)"; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = "#fff"; bundar(x, (LB - lp) / 2, y, lp, oleh ? 170 : 116, 16); x.fill(); x.restore(); }
  const wr = bk === "malam" ? "#FFF3C4" : "#24323E"; tulis(x, k.j, LB / 2, y + 74, 54, wr, lp - 60); if (oleh) tulis(x, "Karya " + oleh, LB / 2, y + 132, 36, bk === "malam" ? "#D5DCFF" : "#6A5A3A", lp - 60);
  return c;
}
async function sampulBuku(l, bk, oleh) {
  const c = kanvasA4(), x = c.getContext("2d"); latar(x, bk === "polos" ? "taman" : bk); const g = await Promise.all(l.slice(0, 4).map(k => muatGbr(k.g))), P = g.length === 1 ? [[0.5, 1090, 0, 760]] : g.length === 2 ? [[0.33, 960, -6, 600], [0.67, 1240, 5, 600]] : [[0.3, 860, -7, 520], [0.7, 900, 6, 520], [0.32, 1370, 5, 520], [0.7, 1390, -5, 520]];
  g.forEach((q, i) => { const [a, b, r, u] = P[i], s = u / Math.max(q.width, q.height); x.save(); x.translate(a * LB, b); x.rotate(r * Math.PI / 180); lukisan(x, q, -q.width * s / 2, -q.height * s / 2, q.width * s, q.height * s, "foto"); x.restore(); });
  x.fillStyle = bk === "malam" ? "#24377A" : "#FFFFFF"; x.save(); x.shadowColor = "rgba(40,25,10,.25)"; x.shadowBlur = 20; bundar(x, 130, 130, 980, oleh ? 330 : 240, 44); x.fill(); x.restore();
  tulis(x, "Buku Karyaku", LB / 2, 290, 128, bk === "malam" ? "#FFE08A" : "#C2542B", 900); if (oleh) tulis(x, oleh, LB / 2, 400, 66, bk === "malam" ? "#fff" : "#24323E", 860); return c;
}
/** l = karya; buku = pakai sampul. Hasilnya blob PDF; tiap(kanvas) untuk pratinjau */
export async function pdfKarya(l, bk, oleh, buku, tiap) {
  const { jsPDF } = await muatPdf(); try { await document.fonts.load("700 60px Baloo", "Karya"); } catch (e) { }
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true }); let n = 0; const pasang = c => { if (n++) pdf.addPage(); pdf.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 210, 297, "k" + n); const lanjut = tiap ? tiap(c) !== false : true; c.width = c.height = 0; return lanjut; };
  if (buku && !pasang(await sampulBuku(l, bk, oleh))) return null; for (const k of l) if (!pasang(await halamanKarya(k, bk, oleh))) return null; return pdf.output("blob");
}

// ---------- lembar simpan ----------
const KN = "mq:karya-nama", bacaNama = () => { try { const v = localStorage.getItem(KN); return v === null ? String(namaPemain() || "").split(" ")[0] : v; } catch (e) { return ""; } };
const berkasGbr = async k => new File([await (await fetch(k.g)).blob()], k.j.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 40) + ".jpg", { type: "image/jpeg" });
const bagikan = async (f, gagal) => { if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (!e || e.name !== "AbortError") toast("Belum bisa dikirim dari HP ini.", "err"); } } else gagal(f); };
const unduhGbr = f => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); toast("Gambar disimpan."); };
/** l = daftar karya yang akan disimpan; buku = jadikan satu buku bersampul */
export function LembarKarya({ l, buku, tutup, bisaHapus }) {
  const [bk, setBk] = useState("galeri"), [nama, setNama] = useState(bacaNama), [oleh, setOleh] = useState(nama), [hal, setHal] = useState([]), [blob, setBlob] = useState(null), [galat, setGalat] = useState(""), [tanya, setTanya] = useState(false), n = l.length + (buku ? 1 : 0);
  useEffect(() => { const w = setTimeout(() => { setOleh(nama.trim()); try { localStorage.setItem(KN, nama.trim()); } catch (e) { } }, 600); return () => clearTimeout(w); }, [nama]);
  useEffect(() => { let hidup = true; const h = []; setBlob(null); setGalat("");
    pdfKarya(l, bk, oleh, buku, c => { if (!hidup) return false; const k = document.createElement("canvas"); k.width = 496; k.height = 702; k.getContext("2d").drawImage(c, 0, 0, 496, 702); h.push(k.toDataURL("image/jpeg", 0.82)); setHal([...h]); }).then(b => hidup && b && setBlob(b)).catch(e => hidup && setGalat((e && e.message && e.message.length < 120 && e.message) || "PDF belum bisa dibuat. Coba lagi.")); return () => { hidup = false; }; }, [l, bk, oleh, buku]);
  const file = (buku ? "Buku Karyaku" : l[0].j.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 40)) + ".pdf";
  return html`<${Sheet} open=${true} title=${buku ? "Buku karyaku" : l[0].j} onClose=${tutup}><div class="lc kr-lb">
    <div class=${"lc-rel" + (n === 1 ? " satu" : "")} data-tanpa-tarik aria-label="Pratinjau">${Array.from({ length: n }, (_, i) => html`<figure key=${i} class=${hal[i] ? "ada" : ""}>${hal[i] ? html`<img src=${hal[i]} alt=${`Halaman ${i + 1}`} draggable=${false} />` : html`<span>${i + 1}</span>`}</figure>`)}</div>
    <div class="lc-mode" role="group" aria-label="Pilih bingkai">${BINGKAI.map(([id, t, w]) => html`<button type="button" key=${id} class=${bk === id ? "on" : ""} style=${`--wm:${id === "polos" ? "#5E6E7A" : w}`} aria-pressed=${bk === id} onClick=${() => { if (bk !== id) { bunyi("ketuk"); setHal([]); setBk(id); } }}>${t}</button>`)}</div>
    <label class="kr-nama"><span>Nama di karya</span><input value=${nama} maxlength="24" placeholder="Boleh dikosongkan" onInput=${e => setNama(e.currentTarget.value)} /></label>
    ${galat ? html`<p class="lc-ket">${galat}</p>` : null}
    <button type="button" class="utama" disabled=${!blob} onClick=${async () => { bunyi("pilih"); await simpanFile(file, blob); }}><${Icon} n="download" s=${19} w=${2.4} />${blob ? "Simpan PDF" : "Menyiapkan PDF"}</button>
    <div class="kr-dua">${buku ? null : html`<button type="button" onClick=${async () => unduhGbr(await berkasGbr(l[0]))}><${Icon} n="image" s=${18} />Simpan gambar</button>`}<button type="button" disabled=${!blob} onClick=${() => bagikan(new File([blob], file, { type: "application/pdf" }), () => simpanFile(file, blob))}><${Icon} n="send" s=${18} />Kirim</button></div>
    ${bisaHapus && !buku ? html`<button type="button" class="kr-hapus" onClick=${async () => { if (!tanya) { setTanya(true); return; } await hapusKarya(l[0].id); toast("Karya dihapus."); tutup(); }}>${tanya ? "Ketuk sekali lagi untuk menghapus" : "Hapus karya ini"}</button>` : null}</div></${Sheet}>`;
}

// ---------- rak dan layar Karyaku ----------
const Keping = ({ k, ...p }) => html`<button type="button" aria-label=${k.j} ...${p}><img src=${k.g} alt="" loading="lazy" draggable=${false} /></button>`;
/** potongan di Beranda: muncul setelah ada karya */
export function RakKarya() {
  const l = useKarya(); if (!l || !l.length) return null; const ke = () => { bunyi("pilih"); nav.go("giKarya", {}); };
  return html`<section class="kr-rak"><div class="kr-jd"><h2>Karyaku</h2><button type="button" onClick=${ke}>Lihat semua</button></div><div class="rl">${l.slice(0, 8).map((k, i) => html`<${Keping} key=${k.id} k=${k} style=${`--r:${[-2, 1.5, -1, 2][i % 4]}deg`} onClick=${ke} />`)}</div></section>`;
}
export function GiKarya() {
  useApp(); const l = useKarya(), [buka, setBuka] = useState(null), [pilih, setPilih] = useState(null), ps = useRef(null);
  const mulai = () => { bunyi("pilih"); setPilih(l.slice(0, 20).map(k => k.id)); };
  return html`<div class="kl kbn qz qb gi kr" style="--kw:#C2542B"><${Panggung} judul="Karyaku" lagu="rumah"><p class="qz-pg-k">${pilih ? "Pilih karya yang masuk ke buku." : "Semua gambar dan tulisanmu, tersimpan di perangkat ini."}</p></${Panggung}><div class="wrap qz-isi" ref=${ps}>
    ${!l ? null : !l.length ? html`<div class="kr-kosong"><p>Belum ada karya. Gambar, warnai, atau tulis sesuatu, lalu tekan Selesai.</p><button type="button" class="kl-lanjut" onClick=${() => nav.back()}>Mulai berkarya</button></div>` : html`
      ${pilih ? html`<div class="gi-akhir"><button type="button" class="kl-kedua" onClick=${() => setPilih(null)}>Batal</button><button type="button" class="kl-lanjut" disabled=${!pilih.length} onClick=${() => { bunyi("pilih"); setBuka({ l: l.filter(k => pilih.includes(k.id)).reverse(), buku: true }); }}>Buat dari ${pilih.length} karya</button></div>`
      : html`<button type="button" class="kl-lanjut kr-buku" onClick=${mulai}><${Icon} n="book" s=${21} w=${2.2} />Jadikan buku PDF</button>`}
      <div class="kr-kisi">${l.map((k, i) => html`<${Keping} key=${k.id} k=${k} class=${pilih && pilih.includes(k.id) ? "on" : ""} aria-pressed=${pilih ? pilih.includes(k.id) : null} style=${`--r:${[-1.4, 1.1, -0.7, 1.6][i % 4]}deg`} onClick=${() => { bunyi("ketuk"); if (pilih) setPilih(pilih.includes(k.id) ? pilih.filter(z => z !== k.id) : [...pilih, k.id]); else setBuka({ l: [k] }); }} />`)}</div>`}
  </div>${buka ? html`<${LembarKarya} l=${buka.l} buku=${buka.buku} bisaHapus=${true} tutup=${() => setBuka(null)} />` : null}</div>`;
}
