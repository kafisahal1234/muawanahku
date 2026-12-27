// v7.5 Artikel Islami (v8.2: + Muamalah & Sirah, tampilan majalah) (keputusan pengguna 17 Des 2026): judul & tautan artikel terbaru dari lembaga Islam resmi
// (Kemenag, Muhammadiyah & Majelis Tarjih, PWMU, NU Online, Tebuireng, Lirboyo, MUI, DMI) diambil server tiap 3 jam
// (tools/artikel/ambil.mjs → mk_artikel/daftar). Isi artikel TIDAK disalin — dibaca di situs aslinya lewat jendela baca
// (aplikasi terpasang: lapisan di atas aplikasi dengan tombol tutup). Sampul dibuat aplikasi sendiri (pola geometri Islam
// per kategori), bukan foto media. Semua akun & tamu bisa melihat, tanpa notifikasi.
import { FiqihDariJudul } from "./fiqih_kait.js";
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, SubHeader, Card, Btn, SearchBox, Kerangka, Sheet, Field, Confirm } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dengarDoc, fbSiap, tulisDoc } from "./cloud.js";
import { me } from "./common.js";
import { FOTO } from "./artikel_foto.js";
import { APP_LOGO } from "./logo_app.js";

export const SUMBER = {
  kmg: ["Kemenag", "kemenag.go.id"], md: ["Muhammadiyah", "muhammadiyah.or.id"], sm: ["Suara Muhammadiyah", "suaramuhammadiyah.id"],
  tarjih: ["Majelis Tarjih Muhammadiyah", "tarjih.or.id"], pwmu: ["PWMU Muhammadiyah Jatim", "pwmu.co"], nu: ["NU Online", "nu.or.id"],
  tbi: ["Tebuireng Online", "tebuireng.online"], lirboyo: ["Pondok Lirboyo", "lirboyo.net"], mui: ["MUI", "mui.or.id"], dmi: ["Dewan Masjid Indonesia", "dmi.or.id"],
  // v8.4
  nujateng: ["NU Jawa Tengah", "nujateng.com"], sidogiri: ["Pondok Sidogiri", "sidogiri.net"], muijatim: ["MUI Jawa Timur", "muijatim.or.id"], halalmui: ["LPPOM MUI", "halalmui.org"],
};
// v8.4 sumber tautan dari alamatnya (termasuk subdomain, mis. jatim.nu.or.id → NU Online); "" = bukan situs lembaga resmi
export function sumberDari(u) {
  let h = ""; try { const x = new URL(u); if (x.protocol !== "https:" && x.protocol !== "http:") return ""; h = x.hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; }
  for (const [id, [, d]] of Object.entries(SUMBER)) if (h === d || h.endsWith("." + d)) return id;
  return "";
}
export const KAT = [["", "Terkini"], ["ibadah", "Ibadah"], ["fiqih", "Fiqih"], ["doa", "Doa & Dzikir"], ["quran", "Al-Qur'an & Hadits"], ["tajwid", "Tajwid & Tahsin"], ["muamalah", "Muamalah"], ["pesantren", "Pesantren & Pendidikan"], ["keluarga", "Keluarga & Anak"], ["hikmah", "Hikmah"], ["sirah", "Sirah & Sejarah"], ["khutbah", "Khutbah"]];
// v8.2 keterangan singkat tiap kategori (untuk spanduk kategori)
const KET_KAT = { tajwid: "Belajar membaca Al-Qur'an dengan benar: makhraj, hukum bacaan, dan tahsin", ibadah: "Shalat, puasa, zakat, haji, dan tata cara ibadah", fiqih: "Hukum dan tanya jawab masalah agama sehari-hari", doa: "Doa, dzikir, wirid, dan shalawat", quran: "Tafsir, kandungan ayat, dan hadits", muamalah: "Jual beli, utang, riba, wakaf, waris, dan ekonomi syariah", pesantren: "Santri, pondok, guru dan murid, menuntut ilmu", keluarga: "Orang tua, mendidik anak, pernikahan, dan rumah tangga", hikmah: "Akhlak, tasawuf, dan renungan", sirah: "Kisah Nabi, sahabat, ulama, dan sejarah Islam", khutbah: "Naskah khutbah dan kultum" };
export const NAMA_KAT = Object.fromEntries(KAT.filter(k => k[0]));
const namaSumber = a => (SUMBER[a.s] || [a.s || "Sumber"])[0];
const situs = a => { try { return new URL(a.u).hostname.replace(/^www\./, ""); } catch (e) { return (SUMBER[a.s] || [])[1] || ""; } };

// ---------- data: satu dokumen, disimpan juga di HP agar langsung tampil ----------
const KUNCI = "mq:artikel", SIMPAN = "mq:artikelSimpan";
const A = { l: null, m: [], mulai: false, lepas: null, lepasM: null, siap: false, gabung: null };
const KUNCI_M = "mq:artikelManual";
const bacaLokal = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function mulai() {
  if (A.mulai) return; A.mulai = true;
  const c = bacaLokal(KUNCI, null); if (c && Array.isArray(c.item)) A.l = c.item;
  let coba = 0;
  const pasang = () => {
    if (!fbSiap()) { if (++coba < 40) setTimeout(pasang, 1500); else A.siap = true; return; }
    try { A.lepas && A.lepas(); } catch (e) { }
    A.lepas = dengarDoc("artikel", "daftar", (d, e) => {
      A.siap = true;
      if (!e && d && Array.isArray(d.item)) { A.l = d.item; try { localStorage.setItem(KUNCI, JSON.stringify({ item: d.item, ts: d.ts || Date.now() })); } catch (x) { } }
      segarkanTampilan();
    });
  };
  // v8.4 tautan yang ditambah Admin (mk_artikel/manual) — mis. NU Online & MUI yang tidak membuka RSS
  const cm = bacaLokal(KUNCI_M, null); if (cm && Array.isArray(cm.item)) A.m = cm.item;
  const pasangM = () => {
    if (!fbSiap()) { setTimeout(() => fbSiap() && pasangM(), 3000); return; }
    try { A.lepasM && A.lepasM(); } catch (e) { }
    A.lepasM = dengarDoc("artikel", "manual", (d, e) => {
      if (e) return; A.m = d && Array.isArray(d.item) ? d.item : []; A.gabung = null;
      try { localStorage.setItem(KUNCI_M, JSON.stringify({ item: A.m })); } catch (x) { }
      segarkanTampilan();
    });
  };
  pasang(); pasangM();
  setTimeout(() => { if (!A.siap) { A.siap = true; segarkanTampilan(); } }, 9000);
}
export function daftarArtikel() {
  mulai(); const l = A.l || [];
  if (!A.m.length) return l;
  if (!A.gabung || A.gabung.l !== l || A.gabung.m !== A.m) {
    const ada = new Set(l.map(x => x.u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")));
    const m = A.m.filter(x => !ada.has(x.u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")));
    A.gabung = { l, m: A.m, v: [...l, ...m].sort((a, b) => b.t - a.t) };
  }
  return A.gabung.v;
}
// ---------- v8.4 Admin menambah tautan artikel dari situs lembaga resmi ----------
export const bolehTambahArtikel = () => { const st = me(); return !!(st && (st.rolesAsli || st.roles || []).includes("admin")); };
const hashU = u => { let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) | 0; return "m" + (h >>> 0).toString(36); };
async function simpanManual(item) {
  const v = { item: item.slice(0, 300), ts: Date.now() };
  if (fbSiap()) await tulisDoc("artikel", "manual", v);
  A.m = v.item; A.gabung = null; try { localStorage.setItem(KUNCI_M, JSON.stringify({ item: A.m })); } catch (e) { } segarkanTampilan();
}
export async function hapusManual(i) { await simpanManual(A.m.filter(x => x.i !== i)); }
function TambahArtikel({ open, onClose }) {
  const [u, setU] = useState(""), [j, setJ] = useState(""), [k, setK] = useState("hikmah"), [sibuk, setSibuk] = useState(false);
  const s = sumberDari(u.trim()), salahU = u.trim() && !s;
  const kirim = async () => {
    const url = u.trim().replace(/^http:\/\//, "https://"), judul = j.trim().replace(/\s+/g, " ");
    if (!sumberDari(url)) { toast("Tautan harus dari situs lembaga resmi di daftar"); return; }
    if (judul.length < 8) { toast("Tulis judul artikel"); return; }
    if (daftarArtikel().some(x => x.u.replace(/\/$/, "") === url.replace(/\/$/, ""))) { toast("Artikel ini sudah ada di daftar"); return; }
    setSibuk(true);
    try { await simpanManual([{ i: hashU(url), j: judul.slice(0, 200), u: url.slice(0, 400), s: sumberDari(url), k, t: Date.now(), m: 1 }, ...A.m]); toast("Artikel ditambahkan", "ok"); setU(""); setJ(""); onClose(); }
    catch (e) { toast("Gagal menyimpan. Periksa sinyal lalu coba lagi."); }
    setSibuk(false);
  };
  return html`<${Sheet} open=${open} title="Tambah artikel" onClose=${onClose}>
    <p class="small" style="margin:0 2px 12px">Tempel tautan artikel dari situs lembaga resmi, misalnya NU Online (nu.or.id) atau MUI (mui.or.id).</p>
    <${Field} label="Tautan artikel" hint=${salahU ? "Situs ini belum ada di daftar lembaga resmi." : s ? "Sumber: " + SUMBER[s][0] : ""}><input class="in" type="url" inputmode="url" value=${u} onInput=${e => setU(e.target.value)} placeholder="https://www.nu.or.id/…" /></${Field}>
    <${Field} label="Judul artikel"><input class="in" value=${j} maxlength="200" onInput=${e => setJ(e.target.value)} placeholder="Salin judul dari halaman artikel" /></${Field}>
    <${Field} label="Kategori"><select class="in" value=${k} onChange=${e => setK(e.target.value)}>${KAT.filter(x => x[0]).map(([id, n]) => html`<option value=${id}>${n}</option>`)}</select></${Field}>
    <${Btn} onClick=${kirim} disabled=${sibuk}>${sibuk ? "Menyimpan…" : "Tambahkan"}</${Btn}>
  </${Sheet}>`;
}
const sedangMuat = () => !A.l && !A.siap;
const tersimpan = () => bacaLokal(SIMPAN, []);
const adaSimpan = i => tersimpan().some(x => x.i === i);
function aturSimpan(a) {
  const l = tersimpan(), ada = l.some(x => x.i === a.i), baru = ada ? l.filter(x => x.i !== a.i) : [{ ...a }, ...l].slice(0, 100);
  try { localStorage.setItem(SIMPAN, JSON.stringify(baru)); } catch (e) { }
  toast(ada ? "Dihapus dari Tersimpan" : "Artikel disimpan"); segarkanTampilan();
}
const cari = i => daftarArtikel().find(x => x.i === i) || tersimpan().find(x => x.i === i);
// ---------- v8.32 tanda sudah dibaca & minat kategori (di HP saja) ----------
const DIBACA = "mq:artikelDibaca", MINAT = "mq:artikelMinat";
let _dibaca = null;
const petaDibaca = () => { if (!_dibaca) _dibaca = bacaLokal(DIBACA, {}); return _dibaca; };
export const sudahDibaca = i => !!petaDibaca()[i];
export function tandaiDibaca(a) {
  if (!a || !a.i) return; const o = petaDibaca(); if (o[a.i]) return;
  o[a.i] = Date.now();
  const k = Object.keys(o); if (k.length > 500) k.sort((x, y) => o[x] - o[y]).slice(0, k.length - 500).forEach(x => delete o[x]);
  try { localStorage.setItem(DIBACA, JSON.stringify(o)); } catch (e) { }
  if (a.k) { const m = bacaLokal(MINAT, {}); m[a.k] = (m[a.k] || 0) + 1; try { localStorage.setItem(MINAT, JSON.stringify(m)); } catch (e) { } }
}
// "Untuk Anda": artikel belum dibaca dari 2 kategori yang paling sering dibaca (perlu ≥ 3 artikel dibaca)
export function kategoriMinat() {
  const m = bacaLokal(MINAT, {}), tot = Object.values(m).reduce((a, b) => a + b, 0);
  if (tot < 3) return [];
  return Object.entries(m).filter(([k]) => NAMA_KAT[k]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
}
export function untukAnda(n = 4, kecuali = new Set()) {
  const km = kategoriMinat(); if (!km.length) return [];
  return daftarArtikel().filter(a => km.includes(a.k) && !sudahDibaca(a.i) && !kecuali.has(a.i)).slice(0, n);
}

// ---------- terkait: kata penting yang sama di judul + kategori sama, utamakan lembaga lain ----------
const STOP = new Set("yang dan dari untuk dengan dalam pada atau karena agar bagi oleh juga akan adalah sebagai tentang kepada para serta antara menjadi bukan hanya lebih telah sudah masih bisa dapat harus ketika saat setelah sebelum hingga sampai antara begini begitu inilah itulah berikut simak cara hukum makna arti sebuah seorang kita kami mereka anda tidak jangan apakah bagaimana mengapa kenapa doa bacaan lengkap latin artinya beserta serta sehari hari".split(" "));
const kata = t => new Set(String(t || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9\u00C0-\u024F\s-]/g, " ").split(/[\s-]+/).filter(w => w.length >= 4 && !STOP.has(w)));
function skor(a, b) { let n = 0; const kb = kata(b.j); kata(a.j).forEach(w => kb.has(w) && (n += 2)); return n; }
export function terkait(a, n = 6) {
  return daftarArtikel().filter(x => x.i !== a.i).map(x => ({ x, v: skor(a, x) + (x.k === a.k ? 1 : 0) + (x.s !== a.s ? .4 : 0) }))
    .filter(o => o.v >= 1).sort((p, q) => q.v - p.v || q.x.t - p.x.t).slice(0, n).map(o => o.x);
}
// dipakai halaman doa: artikel yang memuat kata penting dari judul doa (minimal satu kata sama)
export function terkaitTeks(teks, n = 2) {
  const kk = kata(teks); if (!kk.size) return [];
  return daftarArtikel().map(x => { let v = 0; const kx = kata(x.j); kk.forEach(w => kx.has(w) && (v += 2)); return { x, v: v + (x.k === "doa" ? 1 : 0) }; })
    .filter(o => o.v >= 2).sort((p, q) => q.v - p.v || q.x.t - p.x.t).slice(0, n).map(o => o.x);
}

// ---------- waktu ----------
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function tgl(t) {
  try {
    // v8.68: tanggal WIB dihitung sendiri (toLocaleDateString berzona waktu lambat di HP: ±0,2 ms × ratusan artikel)
    const kini = Date.now(), ms = +new Date(t), hari = x => Math.floor((x + 252e5) / 864e5), beda = hari(kini) - hari(ms); if (isNaN(ms)) return "";
    if (beda === 0) { const j = Math.floor((kini - ms) / 36e5); return j >= 1 ? `${j} jam lalu` : "Baru saja"; }
    if (beda === 1) return "Kemarin";
    const w = new Date(ms + 252e5); return `${w.getUTCDate()} ${BLN[w.getUTCMonth()]} ${w.getUTCFullYear()}`;
  } catch (e) { return ""; }
}

// ---------- sampul buatan aplikasi: pola geometri Islam per kategori ----------
const PAL = {
  ibadah: ["#0F4F4A", "#1B7A70", "moon", "bintang"], doa: ["#0E4A30", "#1D7449", "doa", "lingkar"], quran: ["#55381A", "#8A6430", "quran", "heks"],
  hikmah: ["#22335E", "#3B5395", "sparkle", "belah"], khutbah: ["#5A2230", "#8C3849", "megaphone", "lengkung"], keluarga: ["#552A4B", "#87487A", "users", "daun"], tajwid: ["#1E4E5C", "#2F7A8C", "quran", "lengkung"], pesantren: ["#1F4E3D", "#2F7A5C", "book", "lingkar"],
  muamalah: ["#5A4410", "#8E6C1E", "briefcase", "heks"], fiqih: ["#1E4A5C", "#2E7390", "book", "bintang"], sirah: ["#4A2E1E", "#7A4E32", "clock", "lengkung"],
};
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function pola(jenis, W, H, T, ox, oy) {
  const d = [], f = v => +v.toFixed(1);
  for (let y = -T + oy; y < H + T; y += T) for (let x = -T + ox; x < W + T; x += T) {
    const cx = x + T / 2, cy = y + T / 2, r = T * .3, q = r * 1.414;
    if (jenis === "bintang") d.push(`M${f(cx - r)} ${f(cy - r)}h${f(2 * r)}v${f(2 * r)}h${f(-2 * r)}zM${f(cx)} ${f(cy - q)}L${f(cx + q)} ${f(cy)}L${f(cx)} ${f(cy + q)}L${f(cx - q)} ${f(cy)}z`);
    else if (jenis === "lingkar") { const R = T / 2; d.push(`M${f(x + T)} ${f(cy)}a${f(R)} ${f(R)} 0 1 0 ${f(-T)} 0a${f(R)} ${f(R)} 0 1 0 ${f(T)} 0M${f(cx + R)} ${f(y)}a${f(R)} ${f(R)} 0 1 0 ${f(-T)} 0a${f(R)} ${f(R)} 0 1 0 ${f(T)} 0`); }
    else if (jenis === "heks") { const g = (Math.round((y - oy) / T) % 2) * T / 2, a = T * .36; d.push(`M${f(cx + g)} ${f(cy - a)}l${f(a * .866)} ${f(a / 2)}v${f(a)}l${f(-a * .866)} ${f(a / 2)}l${f(-a * .866)} ${f(-a / 2)}v${f(-a)}z`); }
    else if (jenis === "belah") d.push(`M${f(x)} ${f(cy)}L${f(cx)} ${f(y)}L${f(x + T)} ${f(cy)}L${f(cx)} ${f(y + T)}zM${f(cx)} ${f(cy - T * .14)}L${f(cx + T * .14)} ${f(cy)}L${f(cx)} ${f(cy + T * .14)}L${f(cx - T * .14)} ${f(cy)}z`);
    else if (jenis === "lengkung") d.push(`M${f(x + T * .12)} ${f(y + T)}V${f(y + T * .5)}Q${f(x + T * .12)} ${f(y + T * .06)} ${f(cx)} ${f(y + T * .02)}Q${f(x + T * .88)} ${f(y + T * .06)} ${f(x + T * .88)} ${f(y + T * .5)}V${f(y + T)}`);
    else { const k = T * .2; d.push(`M${f(cx)} ${f(cy - k)}a${f(k)} ${f(k)} 0 1 1 0 ${f(2 * k)}a${f(k)} ${f(k)} 0 1 1 0 ${f(-2 * k)}M${f(cx - k)} ${f(cy)}a${f(k)} ${f(k)} 0 1 1 ${f(2 * k)} 0a${f(k)} ${f(k)} 0 1 1 ${f(-2 * k)} 0`); }
  }
  return d.join("");
}
const _cv = new Map();
// ilustrasi siluet tanpa wajah (kotak 60×60), krem + emas — dipakai bila situs tidak menyertakan foto
const KR = "#F6E3A8", EM = "#E2B04A";
const ILUS = {
  ibadah: () => html`<g><path d="M30 6c-2.2 1-3 3.6-1.6 5.4A4.6 4.6 0 0 1 30 6z" fill=${EM} /><path d="M12 38c0-11 8-17 18-19 10 2 18 8 18 19z" fill=${KR} /><rect x="9" y="38" width="42" height="16" rx="1.5" fill=${KR} /><path d="M25 54V46a5 5 0 0 1 10 0v8z" fill=${EM} opacity=".85" /><rect x="2" y="22" width="5" height="32" rx="1.2" fill=${KR} /><path d="M1.5 22l3-6 3 6z" fill=${EM} /><rect x="53" y="22" width="5" height="32" rx="1.2" fill=${KR} /><path d="M52.5 22l3-6 3 6z" fill=${EM} /><rect x="0" y="54" width="60" height="2.5" rx="1" fill=${EM} /></g>`,
  doa: () => html`<g><path d="M14 52l-2-22c-.3-3 3.6-4 4.6-1.2l1.4 5V16c0-2.6 3.8-2.6 3.8 0v13l.3-15c0-2.7 3.9-2.7 3.9 0l.1 15 .5-12c.1-2.5 3.7-2.4 3.7.1L30 52z" fill=${KR} /><path d="M46 52l2-22c.3-3-3.6-4-4.6-1.2l-1.4 5V16c0-2.6-3.8-2.6-3.8 0v13l-.3-15c0-2.7-3.9-2.7-3.9 0l-.1 15-.5-12c-.1-2.5-3.7-2.4-3.7.1L30 52z" fill=${KR} opacity=".92" /><rect x="12" y="50" width="36" height="7" rx="3" fill=${EM} /><circle cx="30" cy="9" r="2" fill=${EM} /><circle cx="22" cy="6" r="1.2" fill=${EM} opacity=".7" /><circle cx="38" cy="6" r="1.2" fill=${EM} opacity=".7" /></g>`,
  quran: () => html`<g><path d="M30 24C24 19 14 18 6 20v22c8-2 18-1 24 4z" fill=${KR} /><path d="M30 24c6-5 16-6 24-4v22c-8-2-18-1-24 4z" fill=${KR} opacity=".9" /><path d="M30 24v22" stroke=${EM} stroke-width="1.4" /><path d="M10 26c5-1 10-.5 15 2M10 31c5-1 10-.5 15 2M10 36c5-1 10-.5 15 2M35 28c5-2.5 10-3 15-2M35 33c5-2.5 10-3 15-2M35 38c5-2.5 10-3 15-2" stroke=${EM} stroke-width=".9" stroke-linecap="round" opacity=".75" fill="none" /><path d="M12 46l36 12M48 46L12 58" stroke=${EM} stroke-width="3.2" stroke-linecap="round" /></g>`,
  hikmah: () => html`<g><path d="M30 2v7" stroke=${EM} stroke-width="1.4" /><circle cx="30" cy="34" r="22" fill=${EM} opacity=".18" /><path d="M23 13h14l-3-4h-8z" fill=${EM} /><path d="M21 15h18l3 9v16l-4 6H22l-4-6V24z" fill=${KR} /><path d="M24 20h12l2 6v12l-3 4h-10l-3-4V26z" fill=${EM} opacity=".55" /><path d="M30 25c-3 4-3 8 0 11 3-3 3-7 0-11z" fill="#fff" opacity=".85" /><path d="M24 48h12l-2 5h-8z" fill=${EM} /></g>`,
  khutbah: () => html`<g><path d="M14 22c0-8 6-13 12-14 6 1 12 6 12 14z" fill=${KR} /><path d="M26 4c-1.6.6-2.2 2.6-1.1 4A3.3 3.3 0 0 1 26 4z" fill=${EM} /><rect x="13" y="22" width="26" height="3" fill=${EM} /><rect x="15" y="25" width="3" height="31" fill=${KR} /><rect x="34" y="25" width="3" height="31" fill=${KR} /><path d="M18 56V40h4v-4h4v-4h4v-4h4v28z" fill=${KR} opacity=".9" /><path d="M40 56V36h12v20z" fill=${KR} opacity=".55" /><rect x="6" y="56" width="50" height="2.5" rx="1" fill=${EM} /></g>`,
  muamalah: () => html`<g><path d="M30 6v44" stroke=${EM} stroke-width="2.4" stroke-linecap="round" /><circle cx="30" cy="7" r="2.6" fill=${EM} /><path d="M10 16h40" stroke=${KR} stroke-width="2.6" stroke-linecap="round" /><path d="M14 16L7 33M14 16l7 17M46 16l-7 17M46 16l7 17" stroke=${KR} stroke-width="1" opacity=".8" /><path d="M5 33h18a9 6 0 0 1-18 0z" fill=${KR} /><path d="M37 33h18a9 6 0 0 1-18 0z" fill=${KR} /><circle cx="11" cy="30" r="2.4" fill=${EM} /><circle cx="16" cy="30.5" r="2" fill=${EM} /><path d="M20 50h20l3 6H17z" fill=${KR} /></g>`,
  sirah: () => html`<g><path d="M13 56V24c0-1.5 1-2.5 2-2.5s2 1 2 2.5v32z" fill=${KR} /><path d="M15 21.5l-2-4h4z" fill=${EM} /><path d="M20 40c0-9 6-14 13-15 7 1 13 6 13 15z" fill="#7BB98E" /><rect x="19" y="40" width="28" height="16" fill=${KR} /><path d="M30 56v-7a3 3 0 0 1 6 0v7z" fill=${EM} opacity=".85" /><path d="M52 56V30" stroke=${KR} stroke-width="2" /><path d="M52 30c-6-1-9 2-10 5 3-2 6-3 10-3 4 0 7 1 10 3-1-3-4-6-10-5zM52 30c-3-4-7-5-10-4 3 0 7 1 10 4 3-3 7-4 10-4-3-1-7 0-10 4z" fill="#7BB98E" /><rect x="4" y="56" width="58" height="2.5" rx="1" fill=${EM} /></g>`,
  keluarga: () => html`<g><path d="M30 6L6 24h48z" fill=${EM} opacity=".35" /><circle cx="17" cy="21" r="5.5" fill=${KR} /><path d="M8 56c0-14 3.5-23 9-23s9 9 9 23z" fill=${KR} /><circle cx="42" cy="19" r="6" fill=${KR} /><path d="M32 56c0-15 4-24 10-24s10 9 10 24z" fill=${KR} opacity=".92" /><circle cx="30" cy="35" r="4" fill=${EM} /><path d="M24 56c0-9 2.5-15 6-15s6 6 6 15z" fill=${EM} /></g>`,
};
ILUS.fiqih = ILUS.quran; ILUS.tajwid = ILUS.quran; ILUS.pesantren = ILUS.ibadah; // v8.8 Fiqih memakai ilustrasi kitab
const _gagal = new Set();
// v7.7 foto asli berlisensi bebas (Wikimedia Commons) per kategori, dipilih tetap per artikel
// v8.2: foto dibagi bergiliran menurut urutan artikel dalam kategorinya → artikel berdekatan tidak berfoto sama
let _urut = { l: null, m: new Map() };
const posisi = a => {
  const l = A.l || []; if (_urut.l !== l) { const m = new Map(), n = {}; l.forEach(x => { m.set(x.i, n[x.k] = (n[x.k] || 0) + 1); }); _urut = { l, m }; }
  return _urut.m.get(a.i);
};
export const fotoKat = a => { const l = FOTO[a.k] || FOTO.hikmah; if (!l || !l.length) return null; const p = posisi(a); return l[(p != null ? p + (hash(a.k) % l.length) : hash(a.i + "f")) % l.length]; };
export function Sampul({ a, bentuk = "lebar", label = true, atas = false }) {
  const [c1, c2, , jp] = PAL[a.k] || PAL.hikmah, h = hash(a.i), kotak = bentuk === "kotak";
  const [, ulang] = useState(0), fk = fotoKat(a);
  const src = a.g && !_gagal.has(a.g) ? a.g : fk && !_gagal.has("artikel/" + fk[0] + ".webp") ? "artikel/" + fk[0] + ".webp" : "";
  if (src) return html`<span class=${"ar-cv foto " + bentuk} aria-hidden="true" style=${`background:${c1}`}>
    <img src=${src} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onError=${() => { _gagal.add(src); ulang(x => x + 1); }} />
    ${label && !kotak ? html`<span class="ar-cv-src">${namaSumber(a)}</span>` : null}</span>`;
  const W = kotak ? 100 : 160, H = kotak ? 100 : 90, T = kotak ? 22 : 20;
  const k = a.i + bentuk; let d = _cv.get(k); if (!d) { d = pola(jp, W, H, T, h % T, (h >> 8) % T); if (_cv.size > 400) _cv.clear(); _cv.set(k, d); }
  const sk = kotak ? 1.18 : atas ? .88 : 1.12, ix = kotak ? 50 - 30 * sk : (atas ? 130 : 118 + (h % 10)) - 30 * sk, iy = kotak ? 52 - 30 * sk : (atas ? 29 : 40) - 30 * sk;
  return html`<span class=${"ar-cv " + bentuk} aria-hidden="true">
    <svg viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice"><rect width=${W} height=${H} fill=${c1} />
      <circle cx=${kotak ? -6 : 18} cy=${kotak ? 108 : 96} r=${kotak ? 58 : 70} fill=${c2} opacity=".55" />
      <path d=${d} fill="none" stroke="#fff" stroke-opacity=".14" stroke-width=".75" />
      <circle cx=${ix + 30 * sk} cy=${iy + 30 * sk} r=${kotak ? 40 : atas ? 31 : 38} fill=${c2} opacity=".7" />
      <circle cx=${ix + 30 * sk} cy=${iy + 30 * sk} r=${kotak ? 43 : atas ? 33.5 : 41} fill="none" stroke=${EM} stroke-opacity=".55" stroke-width=".7" />
      <g transform=${`translate(${ix} ${iy}) scale(${sk})`}>${(ILUS[a.k] || ILUS.hikmah)()}</g></svg>
    ${label && !kotak ? html`<span class="ar-cv-src">${namaSumber(a)}</span>` : null}</span>`;
}

// ---------- komponen daftar (v8.2 gaya majalah: sorotan geser, rak per kategori, spanduk kategori) ----------
// v8.17 situs yang mengizinkan dibuka di dalam aplikasi (diperiksa 18 Des 2026: tanpa X-Frame-Options/CSP frame-ancestors).
// NU Online, MUI, Kemenag, Suara Muhammadiyah, LPPOM MUI menolak → tetap dibuka di jendela baca (di atas aplikasi).
export const BISA_BINGKAI = new Set(["md", "pwmu", "dmi", "nujateng", "sidogiri", "muijatim"]);
export const bisaDalam = a => !!a && BISA_BINGKAI.has(a.s) && /^https:\/\//.test(a.u);
const buka = a => nav.go(bisaDalam(a) ? "artikelWeb" : "artikelBaca", { i: a.i });
export const bukaArtikel = a => buka(a);
const IKON_KAT = { tajwid: "quran", pesantren: "book", ibadah: "moon", fiqih: "book", doa: "doa", quran: "quran", muamalah: "briefcase", keluarga: "users", hikmah: "sparkle", sirah: "clock", khutbah: "megaphone" };
export const warnaKat = k => (PAL[k] || PAL.hikmah)[1];
const isBaru = a => a.t > Date.now() - 864e5 && !sudahDibaca(a.i);
const Baru = ({ a }) => isBaru(a) ? html`<span class="ar-baru">Baru</span>` : null;
export function ArtikelItem({ a, kecil }) {
  return html`<button type="button" class=${"ar-it" + (kecil ? " kecil" : "") + (sudahDibaca(a.i) ? " dibaca" : "")} onClick=${() => buka(a)}>
    <${Sampul} a=${a} bentuk="kotak" />
    <span class="ar-it-t"><small><i class="ar-dot" style=${`background:${warnaKat(a.k)}`}></i><b>${NAMA_KAT[a.k] || "Artikel"}</b>${sudahDibaca(a.i) ? html`<span class="ar-sdh">Sudah dibaca</span>` : html`<${Baru} a=${a} />`}</small>
      <span class="ar-judul">${a.j}</span><time>${namaSumber(a)} · ${tgl(a.t)}</time></span></button>`;
}
export function ArtikelUtama({ a, akun }) {
  return html`<button type="button" class=${"ar-utama" + (sudahDibaca(a.i) ? " dibaca" : "")} onClick=${() => buka(a)}><${Sampul} a=${a} atas label=${false} />
    <span class="ar-utama-t"><span class="ar-pil" style=${`background:${warnaKat(a.k)}`}>${NAMA_KAT[a.k] || "Artikel"}</span>${sudahDibaca(a.i) ? html`<span class="ar-pil ar-pil-sdh"><${Icon} n="check" s=${11} w=${3} />Sudah dibaca</span>` : null}<span class="ar-utama-j">${a.j}</span><small>${namaSumber(a)} · ${tgl(a.t)}${akun ? html` <${Baru} a=${a} />` : null}</small></span></button>`;
}
// sorotan: kartu besar yang bisa digeser kiri-kanan (5 artikel terbaru)
function Sorotan({ l }) {
  const [i, setI] = useState(0), r = useRef(null);
  if (!l.length) return null;
  const gulir = e => { const el = e.currentTarget, w = el.firstElementChild ? el.firstElementChild.offsetWidth + 10 : el.clientWidth; const n = Math.round(el.scrollLeft / w); if (n !== i) setI(n); };
  return html`<div class="ar-sorot-w"><div class="ar-sorot" ref=${r} onScroll=${gulir}>${l.map(a => html`<div class="ar-sorot-i" key=${a.i}><${ArtikelUtama} a=${a} /></div>`)}</div>
    ${l.length > 1 ? html`<div class="ar-titik" aria-hidden="true">${l.map((_, j) => html`<i class=${j === i ? "on" : ""}></i>`)}</div>` : null}</div>`;
}
function KartuMini({ a }) {
  return html`<button type="button" class=${"ar-mini" + (sudahDibaca(a.i) ? " dibaca" : "")} onClick=${() => buka(a)}><${Sampul} a=${a} bentuk="lebar" label=${false} />
    <span class="ar-mini-j">${a.j}</span><small>${namaSumber(a)} · ${tgl(a.t)}${sudahDibaca(a.i) ? null : html`<${Baru} a=${a} />`}</small></button>`;
}
// rak satu kategori: judul berikon + kartu bergeser
function Rak({ k, l }) {
  return html`<section class="ar-rak"><button type="button" class="ar-rak-h" onClick=${() => nav.go("artikel", { k })}>
      <span class="ar-rak-ic" style=${`background:${warnaKat(k)}`}><${Icon} n=${IKON_KAT[k] || "book"} s=${16} /></span>
      <b>${NAMA_KAT[k]}</b><span class="ar-rak-n">${l.length}</span><${Icon} n="right" s=${16} /></button>
    <div class="ar-rak-l">${l.slice(0, 8).map(a => html`<${KartuMini} a=${a} key=${a.i} />`)}</div></section>`;
}
// deretan ikon kategori (Beranda) → layar Artikel kategori itu
function IkonKat({ jml }) {
  return html`<div class="ar-ikat">${KAT.filter(([k]) => k && jml[k]).map(([k, t]) => html`<button type="button" class="ar-ikat-b" onClick=${() => nav.go("artikel", { k })}>
    <span style=${`background:${warnaKat(k)}`}><${Icon} n=${IKON_KAT[k]} s=${20} /></span><small>${t}</small></button>`)}</div>`;
}
const hitungKat = l => l.reduce((o, a) => (o[a.k] = (o[a.k] || 0) + 1, o), {});
// v8.25: pita kategori menempel tepat di bawah kepala saat digulir (Artikel & Video)
export function useLengket() {
  const r = useRef(null);
  useEffect(() => { const ukur = () => { const el = r.current, h = el && el.closest(".scr") && el.closest(".scr").querySelector(".sub-h"); if (el && h) el.style.top = (h.offsetHeight - 1) + "px"; }; ukur(); const t = setTimeout(ukur, 300); addEventListener("resize", ukur); return () => { clearTimeout(t); removeEventListener("resize", ukur); }; }, []);
  return r;
}
function Chips({ v, set, simpan, jml = {} }) {
  const lk = useLengket();
  const l = (simpan ? [...KAT, ["simpan", "Tersimpan"]] : KAT).filter(([id]) => !id || id === "simpan" || jml[id] || id === v);
  return html`<div class="ar-chips lengket" ref=${lk} role="tablist">${l.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${v === id} class=${v === id ? "on" : ""} onClick=${() => set(id)}>${id && id !== "simpan" ? html`<i class="ar-dot" style=${`background:${warnaKat(id)}`}></i>` : null}${t}</button>`)}</div>`;
}
export function Pemuat({ onLagi }) {
  const r = useRef(null);
  useEffect(() => { const el = r.current; if (!el || typeof IntersectionObserver === "undefined") return; const io = new IntersectionObserver(e => e[0].isIntersecting && onLagi(), { rootMargin: "300px" }); io.observe(el); return () => io.disconnect(); }, [onLagi]);
  return html`<div ref=${r} class="ar-pemuat" aria-hidden="true"></div>`;
}

// ---------- Beranda: sorotan geser + ikon kategori + daftar terbaru (bergulir sampai 30) ----------
export const artikelSedangMuat = () => sedangMuat();
// v8.38 Beranda: artikel satu baris geser (tanpa tab) — untuk Anda dulu, lalu terbaru yang belum dibaca
// urutan artikel di Beranda akun: pilihan untuk pembaca ini, lalu yang belum dibaca, lalu sisanya
export function artikelBeranda() {
  const semua = daftarArtikel(); if (!semua.length) return semua;
  const ua = untukAnda(4), pakai = new Set(ua.map(a => a.i)), lain = semua.filter(a => !pakai.has(a.i));
  return [...ua, ...lain.filter(a => !sudahDibaca(a.i)), ...lain.filter(a => sudahDibaca(a.i))];
}
export function RakArtikelBeranda() {
  useApp();
  const semua = daftarArtikel();
  if (sedangMuat()) return html`<${Kerangka} n=${1} />`;
  if (!semua.length) return null;
  const ua = untukAnda(4), pakai = new Set(ua.map(a => a.i)), lain = semua.filter(a => !pakai.has(a.i) && !sudahDibaca(a.i));
  const l = [...ua, ...lain].slice(0, 10);
  return l.length ? html`<div class="ar-rak-l">${l.map(a => html`<${KartuMini} a=${a} key=${a.i} />`)}</div>` : null;
}
export function ArtikelIsiBeranda() {
  useApp();
  const semua = daftarArtikel();
  if (sedangMuat()) return html`<${Kerangka} n=${3} />`;
  if (!semua.length) return html`<p class="vd-kosong">Belum ada artikel. Artikel baru diambil otomatis tiap 3 jam.</p>`;
  const sorot = semua.slice(0, 5), ua = untukAnda(4, new Set(sorot.map(a => a.i))), tampil = ua.length >= 2 ? ua : semua.slice(5).filter(a => !sudahDibaca(a.i)).slice(0, 4);
  return html`<${Sorotan} l=${sorot} />
    <${IkonKat} jml=${hitungKat(semua)} />
    ${tampil.length ? html`<h4 class="ar-sub">${ua.length >= 2 ? "Untuk Anda" : "Terbaru"}</h4>${ua.length >= 2 ? html`<p class="ar-ua-ket">Dari tema yang sering Anda baca: ${kategoriMinat().map(k => NAMA_KAT[k]).join(" & ")}</p>` : null}<div class="ar-list">${tampil.map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>` : null}
    <button type="button" class="ar-semua" onClick=${() => nav.go("artikel")}>Lihat semua artikel (${semua.length})<${Icon} n="right" s=${16} /></button>`;
}
export function ArtikelBeranda() {
  useApp();
  const semua = daftarArtikel();
  if (sedangMuat()) return html`<section class="card ar-sec"><div class="ar-sec-h"><h3>Artikel Islami</h3></div><${Kerangka} n=${3} /></section>`;
  if (!semua.length) return null;
  // v8.17: Beranda ringkas — sorotan + kategori + 4 terbaru; selebihnya di layar Artikel (Beranda tidak memanjang tanpa ujung)
  const sorot = semua.slice(0, 5), ua = untukAnda(4, new Set(sorot.map(a => a.i))), tampil = ua.length >= 2 ? ua : semua.slice(5).filter(a => !sudahDibaca(a.i)).slice(0, 4);
  return html`<section class="card ar-sec" aria-label="Artikel Islami">
    <div class="ar-sec-h"><h3>Artikel Islami</h3><button type="button" class="link" onClick=${() => nav.go("artikel")}>Lihat semua</button></div>
    <${Sorotan} l=${sorot} />
    <${IkonKat} jml=${hitungKat(semua)} />
    ${tampil.length ? html`<h4 class="ar-sub">${ua.length >= 2 ? "Untuk Anda" : "Terbaru"}</h4>${ua.length >= 2 ? html`<p class="ar-ua-ket">Dari tema yang sering Anda baca: ${kategoriMinat().map(k => NAMA_KAT[k]).join(" & ")}</p>` : null}<div class="ar-list">${tampil.map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>` : null}
    <button type="button" class="ar-semua" onClick=${() => nav.go("artikel")}>Lihat semua artikel (${semua.length})<${Icon} n="right" s=${16} /></button>
  </section>`;
}

// ---------- layar daftar ----------
function SpandukKat({ k, l }) {
  const [c1, c2] = PAL[k] || PAL.hikmah, lb = new Set(l.map(a => a.s)).size;
  return html`<div class="ar-ban" style=${`background:linear-gradient(135deg,${c1},${c2})`}>
    <span class="ar-ban-ic"><${Icon} n=${IKON_KAT[k] || "book"} s=${26} /></span>
    <span class="ar-ban-t"><b>${NAMA_KAT[k]}</b><small>${KET_KAT[k] || ""}</small><em>${l.length} artikel · dari ${lb} lembaga</em></span></div>`;
}
export function Artikel({ k: awal = "" }) {
  useApp();
  const [k, setK] = useState(awal), [q, setQ] = useState(""), [n, setN] = useState(20), [kredit, setKredit] = useState(false), [tambah, setTambah] = useState(false);
  const kunci = q.trim().toLowerCase(), semua = daftarArtikel(), jml = hitungKat(semua), sumber = k === "simpan" ? tersimpan() : semua;
  const l = sumber.filter(a => (!k || k === "simpan" || a.k === k) && (!kunci || `${a.j} ${namaSumber(a)} ${NAMA_KAT[a.k] || ""}`.toLowerCase().includes(kunci)));
  const majalah = !k && !kunci, tampil = l.slice(0, n);
  const isi = () => {
    if (sedangMuat() && k !== "simpan") return html`<div class="card"><${Kerangka} n=${4} /></div>`;
    if (!l.length) return html`<div class="card ar-kosong-k"><${Icon} n=${k === "simpan" ? "bookmark" : "search"} s=${28} c="#9AB0A5" /><p>${k === "simpan" ? "Belum ada artikel tersimpan. Ketuk Simpan di halaman artikel." : kunci ? "Tidak ada artikel yang cocok." : "Belum ada artikel di kategori ini. Artikel baru diambil otomatis tiap 3 jam."}</p></div>`;
    if (majalah) {
      const rak = KAT.filter(([id]) => id && (jml[id] || 0) >= 2), sisa = l.slice(11), tampilSisa = sisa.slice(0, Math.max(0, n - 11));
      const ua = untukAnda(4, new Set(l.slice(0, 11).map(a => a.i)));
      return html`<${Sorotan} l=${l.slice(0, 5)} />
        ${ua.length >= 2 ? html`<div class="card ar-card ar-ua"><h4 class="ar-sub"><${Icon} n="sparkle" s=${16} />Untuk Anda</h4><p class="ar-ua-ket">Dari tema yang sering Anda baca: ${kategoriMinat().map(k => NAMA_KAT[k]).join(" & ")}</p><div class="ar-list">${ua.map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div></div>` : null}
        <div class="card ar-card"><h4 class="ar-sub">Terbaru</h4><div class="ar-list">${l.slice(5, 11).map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div></div>
        ${rak.map(([id]) => html`<${Rak} k=${id} l=${semua.filter(a => a.k === id)} key=${id} />`)}
        ${sisa.length ? html`<div class="card ar-card"><h4 class="ar-sub">Semua artikel</h4><div class="ar-list">${tampilSisa.map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>
          ${sisa.length > tampilSisa.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 20)} />` : null}</div>` : null}`;
    }
    return html`${k && k !== "simpan" && !kunci ? html`<${SpandukKat} k=${k} l=${l} />` : null}
      <div class="card ar-card">${!kunci && k !== "simpan" ? html`<${ArtikelUtama} a=${tampil[0]} />` : null}
        <div class="ar-list">${(kunci || k === "simpan" ? tampil : tampil.slice(1)).map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>
        ${l.length > tampil.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 20)} />` : null}</div>`;
  };
  return html`<${SubHeader} title="Artikel Islami" sub="Dari lembaga Islam resmi" right=${bolehTambahArtikel() ? html`<button type="button" class="sub-ib" aria-label="Tambah artikel" onClick=${() => setTambah(true)}><${Icon} n="plus" s=${22} /></button>` : null} />
    <div class="wrap ar-wrap">
      <${SearchBox} value=${q} onInput=${setQ} ph="Cari artikel" />
      <${Chips} v=${k} set=${v => { setK(v); setN(20); window.scrollTo(0, 0); }} simpan jml=${jml} />
      ${isi()}
      <p class="ar-catatan">Artikel ditulis dan dimiliki lembaga sumbernya. MuawanahQu hanya menampilkan judul dan tautannya.
        <button type="button" class="ar-kredit-b" onClick=${() => setKredit(true)}>Kredit foto sampul</button></p>
      <${Sheet} open=${kredit} title="Kredit foto sampul" onClose=${() => setKredit(false)}>
        <p class="small" style="margin:0 2px 10px">Foto ilustrasi sampul dari Wikimedia Commons dengan lisensi bebas. Ketuk untuk melihat sumbernya.</p>
        <ul class="ar-kredit-l">${Object.values(FOTO).flat().map(f => html`<li><a href=${f[3]} target="_blank" rel="noopener noreferrer"><img src=${"artikel/" + f[0] + ".webp"} alt="" loading="lazy" /><span><b>${f[1]}</b><small>${f[2]}</small></span></a></li>`)}</ul>
      </${Sheet}>
      ${bolehTambahArtikel() ? html`<${TambahArtikel} open=${tambah} onClose=${() => setTambah(false)} />` : null}
    </div>`;
}

// ---------- layar satu artikel ----------
async function bagikan(a) {
  const teks = `${a.j}\n(${namaSumber(a)})\n${a.u}`;
  try { if (navigator.share) { await navigator.share({ title: a.j, text: `${a.j} (${namaSumber(a)})`, url: a.u }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(teks); toast("Tautan disalin"); } catch (e) { toast("Tautan: " + a.u); }
}
// ---------- v8.32 bagikan sebagai gambar (untuk grup WA wali): sampul + judul + logo; tautan ikut di teks ----------
function bungkus(g, teks, lebar, maks) {
  const kata = String(teks).split(/\s+/), baris = []; let b = "";
  for (const w of kata) { const c = b ? b + " " + w : w; if (g.measureText(c).width > lebar && b) { baris.push(b); b = w; } else b = c; }
  if (b) baris.push(b);
  if (baris.length > maks) { const l = baris.slice(0, maks); let t = l[maks - 1]; while (g.measureText(t + "…").width > lebar && t.length) t = t.slice(0, -1); l[maks - 1] = t.replace(/[\s,.;:]+$/, "") + "…"; return l; }
  return baris;
}
const muatGambar = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
function kotakBulat(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export async function gambarArtikel(a) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), [c1, c2] = PAL[a.k] || PAL.hikmah;
  try { await Promise.all([document.fonts.load("800 60px Inter"), document.fonts.load("600 30px Inter")]); } catch (e) { }
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, c2); bg.addColorStop(.55, c1); bg.addColorStop(1, "#0B1F18"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // foto sampul (Wikimedia Commons, berkas aplikasi sendiri) — foto situs lain tidak dipakai di gambar
  g.font = "800 60px Inter, system-ui, sans-serif"; const bj = bungkus(g, a.j, W - 144, 6);
  const fk = fotoKat(a), FH = Math.max(620, Math.min(880, H - 120 - 250 - bj.length * 74));
  if (fk) { try { const im = await muatGambar("artikel/" + fk[0] + ".webp"), sk = Math.max(W / im.width, FH / im.height), w = im.width * sk, h = im.height * sk; g.drawImage(im, (W - w) / 2, (FH - h) / 2, w, h); } catch (e) { } }
  const ov = g.createLinearGradient(0, FH * .35, 0, FH + 2); ov.addColorStop(0, "rgba(0,0,0,0)"); ov.addColorStop(1, c1); g.fillStyle = ov; g.fillRect(0, 0, W, FH + 2);
  const atas = g.createLinearGradient(0, 0, 0, 180); atas.addColorStop(0, "rgba(0,0,0,.45)"); atas.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = atas; g.fillRect(0, 0, W, 180);
  // kepala: logo + nama aplikasi
  try { const lg = await muatGambar(APP_LOGO); g.drawImage(lg, 64, 52, 76, 76); } catch (e) { }
  g.fillStyle = "#fff"; g.font = "700 34px Inter, system-ui, sans-serif"; g.textBaseline = "middle"; g.fillText("MuawanahQu", 156, 78);
  g.fillStyle = "rgba(255,255,255,.82)"; g.font = "500 24px Inter, system-ui, sans-serif"; g.fillText("Artikel Islami pilihan", 156, 110);
  // pil kategori
  let y = FH - 40; g.font = "700 28px Inter, system-ui, sans-serif"; const kt = NAMA_KAT[a.k] || "Artikel", pw = g.measureText(kt).width + 44;
  g.fillStyle = warnaKat(a.k); kotakBulat(g, 72, y - 26, pw, 52, 26); g.fill(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#fff"; g.fillText(kt, 94, y);
  // judul
  g.textBaseline = "alphabetic"; g.font = "800 60px Inter, system-ui, sans-serif"; g.fillStyle = "#fff";
  y = FH + 64; for (const b of bj) { g.fillText(b, 72, y); y += 74; }
  g.font = "600 30px Inter, system-ui, sans-serif"; g.fillStyle = "#F3D58A"; g.fillText(namaSumber(a), 72, y + 18);
  g.font = "500 26px Inter, system-ui, sans-serif"; g.fillStyle = "rgba(255,255,255,.72)"; g.fillText(situs(a) + " · " + new Date(a.t).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }), 72, y + 60);
  // kaki
  g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, H - 120, W, 120);
  g.fillStyle = "#fff"; g.font = "600 28px Inter, system-ui, sans-serif"; g.fillText("Baca selengkapnya di tautan pesan ini", 72, H - 66);
  g.fillStyle = "rgba(255,255,255,.65)"; g.font = "500 22px Inter, system-ui, sans-serif"; g.fillText("Kampung Qur'an Al Muawanah · www.muawanahqu.com", 72, H - 32);
  if (fk) { g.textAlign = "right"; g.font = "500 19px Inter, system-ui, sans-serif"; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText(`Foto: ${fk[1]} · ${fk[2]} · Wikimedia Commons`.slice(0, 80), W - 40, 200); g.textAlign = "left"; }
  return new Promise(res => c.toBlob(res, "image/jpeg", .9));
}
async function bagikanGambar(a) {
  const blob = await gambarArtikel(a); if (!blob) throw new Error("Gambar gagal dibuat.");
  const f = new File([blob], ("Artikel " + a.j).replace(/[^\w .-]/g, "").slice(0, 60).trim() + ".jpg", { type: "image/jpeg" }), teks = `${a.j}\n(${namaSumber(a)})\n${a.u}`;
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: teks }); } catch (e) { if (e && e.name !== "AbortError") throw e; } return; }
  const u = URL.createObjectURL(f), el = document.createElement("a"); el.href = u; el.download = f.name; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  try { await navigator.clipboard.writeText(teks); toast("Gambar disimpan & tautan disalin. Tempel di WhatsApp."); } catch (e) { toast("Gambar disimpan. Kirim lewat WhatsApp dari galeri."); }
}

export function bukaSitus(a) { if (bisaDalam(a)) { nav.go("artikelWeb", { i: a.i }); return; } bukaLuar(a); }
export function bukaLuar(a) { try { window.open(a.u, "_blank", "noopener,noreferrer"); } catch (e) { location.href = a.u; } }
export function ArtikelBaca({ i }) {
  useApp(); const [hapus, setHapus] = useState(false), [sibukG, setSibukG] = useState(false);
  const a = cari(i);
  useEffect(() => { if (a) tandaiDibaca(a); }, [i, !!a]);
  if (!a) return html`<${SubHeader} title="Artikel" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Artikel ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("artikel")}>Lihat artikel lain</${Btn}></div>`}</div>`;
  const simpan = adaSimpan(a.i), tk = terkait(a);
  return html`<${SubHeader} title=${NAMA_KAT[a.k] || "Artikel"} sub=${namaSumber(a)} right=${html`<button type="button" class="sub-ib" aria-label="Bagikan" onClick=${() => bagikan(a)}><${Icon} n="share" s=${20} /></button>`} />
    <div class="wrap ar-baca">
      <${Sampul} a=${a} bentuk="lebar besar" />
      ${!a.g && fotoKat(a) ? html`<a class="ar-kredit" href=${fotoKat(a)[3]} target="_blank" rel="noopener noreferrer">Foto: ${fotoKat(a)[1]} · ${fotoKat(a)[2]} · Wikimedia Commons</a>` : a.g ? html`<span class="ar-kredit">Foto: ${namaSumber(a)}</span>` : null}
      <button type="button" class="ar-pil ar-pil-b" style=${`background:${warnaKat(a.k)}`} onClick=${() => nav.go("artikel", { k: a.k })}><${Icon} n=${IKON_KAT[a.k] || "book"} s=${14} />${NAMA_KAT[a.k] || "Artikel"}</button>
      <h1 class="ar-h1">${a.j}</h1>
      <p class="ar-meta"><span class="ar-src"><${Icon} n="globe" s=${14} />${namaSumber(a)}</span><span>${situs(a)}</span><span>${tgl(a.t)}</span></p>
      <${Btn} onClick=${() => bukaSitus(a)}><${Icon} n="bookopen" s=${18} /> Baca artikel</${Btn}>
      <p class="ar-ket">${bisaDalam(a) ? `Artikel dibuka di dalam aplikasi dari situs resmi ${namaSumber(a)}.` : `Situs ${namaSumber(a)} hanya bisa dibuka di jendela baca. Tutup jendela itu untuk kembali ke aplikasi.`}</p>
      <div class="ar-aksi">
        <button type="button" class=${simpan ? "on" : ""} onClick=${() => aturSimpan(a)}><${Icon} n=${simpan ? "bookmark2" : "bookmark"} s=${18} />${simpan ? "Tersimpan" : "Simpan"}</button>
        <button type="button" onClick=${() => bagikan(a)}><${Icon} n="share" s=${18} />Bagikan</button>
        <button type="button" disabled=${sibukG} onClick=${async () => { setSibukG(true); try { await bagikanGambar(a); } catch (e) { toast((e && e.message) || "Gambar gagal dibuat.", "err"); } setSibukG(false); }}><${Icon} n="image" s=${18} />${sibukG ? "Menyiapkan…" : "Kirim gambar"}</button>
      </div>
      <${FiqihDariJudul} judul=${a.j} />
      ${a.m && bolehTambahArtikel() ? html`<button type="button" class="ar-hapus" onClick=${() => setHapus(true)}><${Icon} n="trash" s=${16} />Hapus dari daftar artikel</button>
        <${Confirm} open=${hapus} title="Hapus artikel ini dari daftar?" text="Hanya tautannya yang dihapus dari aplikasi." yes="Hapus" danger onYes=${async () => { setHapus(false); try { await hapusManual(a.i); toast("Artikel dihapus"); nav.back(); } catch (e) { toast("Gagal menghapus"); } }} onNo=${() => setHapus(false)} />` : null}
      ${tk.length ? html`<${Card} title="Artikel terkait" cls="ar-card"><div class="ar-list">${tk.map(x => html`<${ArtikelItem} a=${x} key=${x.i} />`)}</div></${Card}>` : null}
    </div>`;
}

// ---------- halaman doa: artikel terkait (bila ada kata yang sama) ----------
export function ArtikelDiDoa({ judul }) {
  useApp();
  const l = terkaitTeks(judul, 2); if (!l.length) return null;
  return html`<div class="ar-doa"><span class="ar-doa-h">Artikel terkait</span>${l.map(a => html`<${ArtikelItem} a=${a} kecil key=${a.i} />`)}</div>`;
}

// ---------- v8.17 baca artikel di dalam aplikasi (situs resmi dimuat apa adanya, isi tidak disalin) ----------
export function ArtikelWeb({ i }) {
  useApp(); const [muat, setMuat] = useState(true), r = useRef(null), sinyal = useSinyal();
  useEffect(() => { // tinggi = sisa layar di bawah kepala (iframe tidak ikut menggulir halaman)
    const ukur = () => { const el = r.current; if (!el) return; const t = el.getBoundingClientRect().top + (window.scrollY || 0); el.style.height = Math.max(320, (window.visualViewport ? visualViewport.height : innerHeight) - t) + "px"; };
    ukur(); const t = setTimeout(ukur, 300); addEventListener("resize", ukur); return () => { clearTimeout(t); removeEventListener("resize", ukur); };
  }, []);
  const a = cari(i);
  useEffect(() => { if (a) tandaiDibaca(a); }, [i, !!a]);
  if (!a) return html`<${SubHeader} title="Artikel" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Artikel ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("artikel")}>Lihat artikel lain</${Btn}></div>`}</div>`;
  const simpan = adaSimpan(a.i);
  return html`<${SubHeader} title=${namaSumber(a)} sub=${situs(a)} right=${[
      html`<button type="button" class="sub-ib" aria-label=${simpan ? "Hapus dari Tersimpan" : "Simpan"} onClick=${() => aturSimpan(a)}><${Icon} n=${simpan ? "bookmark2" : "bookmark"} s=${20} /></button>`,
      html`<button type="button" class="sub-ib" aria-label="Bagikan" onClick=${() => bagikan(a)}><${Icon} n="share" s=${20} /></button>`]} />
    <div class="arw" ref=${r}>
      ${!sinyal ? html`<div class="arw-muat arw-luring"><${Icon} n="wifioff" s=${30} w=${2.2} /><b>Tanpa sinyal</b><small>Artikel dibuka langsung dari situs ${namaSumber(a)}, jadi butuh internet. Halaman akan terbuka sendiri saat sinyal kembali.</small></div>`
        : muat ? html`<div class="arw-muat"><span class="arw-spin"></span><small>Membuka ${namaSumber(a)}…</small></div>` : null}
      ${!sinyal && muat ? null : html`<iframe class="arw-f" src=${a.u} title=${a.j} referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms" onLoad=${() => setMuat(false)}></iframe>`}
      <div class="arw-bawah"><button type="button" onClick=${() => nav.go("artikelBaca", { i: a.i })}><${Icon} n="list" s=${16} />Artikel terkait</button><button type="button" onClick=${() => bukaLuar(a)}><${Icon} n="globe" s=${16} />Buka di browser</button></div>
    </div>`;
}
