// v5.46 Editor Story gaya Instagram (pratinjau sebelum unggah) + Posting foto/album Kabar (khusus Admin).
// Story: foto penuh layar, alat di kanan (Aa teks · stiker · filter), geser untuk memindahkan, ketuk untuk mengubah;
// bawah: "Cerita Anda" (semua akun) · "Hanya Ustadz" · tombol kirim. Teks, stiker & filter DIGAMBAR ke dalam foto
// (kanvas) saat dibagikan → bentuk data story tidak berubah (mk_story {oleh, foto, teks, untuk, ts, exp}).
// Tanpa musik/fitur berbayar (keputusan pengguna).
import { tolakKasar } from "./lapor_isi.js";
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Empty, Sheet, Btn } from "./ui.js";
import { get, put, toast, uid } from "./store.js";
import { unggahBerkas } from "./cloud.js";
import * as L from "./logic.js";
import { FotoAv, me, fotoUser } from "./common.js";
import { APP_LOGO } from "./logo_app.js";
import * as TD from "./tandai.js";

// ---------- filter (diolah per piksel agar sama di semua HP, termasuk iPhone lama) ----------
export const FILTER = [["Asli", null], ["Hangat", { r: 1.07, g: 1.01, b: .9, c: 1.05, s: 1.1 }], ["Sejuk", { r: .93, g: 1, b: 1.09, c: 1.03 }], ["Cerah", { br: 1.1, c: 1.08, s: 1.15 }],
  ["Lembut", { br: 1.05, c: .9, s: .85 }], ["Kontras", { c: 1.22, s: 1.1 }], ["Hitam putih", { s: 0, c: 1.12 }]];
function olahPiksel(g, w, h, f) {
  if (!f) return; const d = g.getImageData(0, 0, w, h), p = d.data, br = f.br || 1, c = f.c || 1, sa = f.s == null ? 1 : f.s, r = f.r || 1, gg = f.g || 1, b = f.b || 1;
  for (let i = 0; i < p.length; i += 4) {
    let R = p[i] * r * br, G = p[i + 1] * gg * br, B = p[i + 2] * b * br;
    R = (R - 128) * c + 128; G = (G - 128) * c + 128; B = (B - 128) * c + 128;
    const Y = .299 * R + .587 * G + .114 * B; R = Y + (R - Y) * sa; G = Y + (G - Y) * sa; B = Y + (B - Y) * sa;
    p[i] = R < 0 ? 0 : R > 255 ? 255 : R; p[i + 1] = G < 0 ? 0 : G > 255 ? 255 : G; p[i + 2] = B < 0 ? 0 : B > 255 ? 255 : B;
  }
  g.putImageData(d, 0, 0);
}
const muatGambar = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Foto tidak bisa dibaca.")); i.src = src; });

// ---------- stiker, warna & gaya huruf ----------
const WARNA = ["#FFFFFF", "#111111", "#F6C445", "#FF8A3D", "#E8453C", "#F06BA3", "#A65BF0", "#3B82F6", "#22B5C9", "#22B573", "#0B5D3B", "#8B5E3C"];
// gaya huruf teks (seperti IG): nama, keluarga, tebal, huruf besar?, neon?
export const FONT = [["Modern", "Inter, sans-serif", 700], ["Tegas", "Montserrat, Inter, sans-serif", 800, true], ["Klasik", "Georgia, 'Times New Roman', serif", 700],
  ["Mesin ketik", "'Courier New', Courier, monospace", 700], ["Neon", "Inter, sans-serif", 700, false, true]];
const GAYA = { hijau: ["#0B5D3B", "#FFFFFF"], emas: ["#F2B12B", "#3B2A00"], putih: ["#FFFFFF", "#0B5D3B"], gelap: ["rgba(0,0,0,.55)", "#FFFFFF"], logo: ["#FFFFFF", "#0B5D3B"],
  ungu: ["#FFFFFF", "#8A3AB9"], biru: ["#FFFFFF", "#2563EB"], merah: ["#E8453C", "#FFFFFF"], tosca: ["#0E9F9A", "#FFFFFF"], emoji: ["transparent", "#000"] };
// ketuk stiker ucapan = ganti warna (seperti IG)
const PUTAR = ["hijau", "emas", "putih", "gelap", "tosca", "merah"];
const HARI = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"];
export const EMOJI = ["🤲", "📖", "🕌", "🌙", "⭐", "✨", "❤️", "💚", "👍", "👏", "🙏", "😊", "🥰", "😂", "🎉", "🏆", "🥇", "💯", "🔥", "🌿", "🌸", "☀️", "🌧️", "📚", "✍️", "🎓", "⚽", "🍽️", "🧕", "🕋", "📿", "💪"];
export const stikerKelompok = () => { const T = L.today(), d = new Date(T + "T12:00:00");
  return [
    ["Ucapan", ["Barakallah", "MasyaAllah", "Alhamdulillah", "Aamiin", "Bismillah", "Subhanallah", "Allahu Akbar", "Astaghfirullah", "Insya Allah", "Jazakallah khairan", "Syukron", "Ahlan wa sahlan",
      "Barakallahu fiik", "Semangat hafalan!", "Selamat milad", "Selamat & sukses", "Lulus tasmi'", "Khatam!", "Jum'at Mubarak", "Ramadhan Kareem", "Eid Mubarak"].map((isi, i) => ({ isi, gaya: PUTAR[i % 4] }))],
    ["Info", [{ isi: "📍 Kampung Qur'an Al Muawanah", gaya: "ungu" }, { isi: "Kampung Qur'an Al Muawanah", gaya: "logo" }, { isi: "#MuawanahQu", gaya: "biru" }, { isi: "@muawanah.official", gaya: "ungu" },
      { isi: HARI[d.getDay()], gaya: "gelap" }, { isi: L.fmtHijriah(T), gaya: "gelap" }, { isi: L.fmtMasehi(T), gaya: "gelap" }, { isi: L.fmtJam ? L.fmtJam(L.kini()) : "", gaya: "gelap" }].filter(x => x.isi)],
    ["Emoji", EMOJI.map(isi => ({ isi, gaya: "emoji" }))],
  ]; };
const fontLapis = o => FONT[o.font || 0] || FONT[0];
const isiTampil = o => (o.jenis === "teks" && fontLapis(o)[3] ? String(o.isi).toUpperCase() : String(o.isi));

// gambar satu lapisan (teks / stiker) ke kanvas; ukuran = pecahan lebar foto
function gambarLapis(g, W, H, o, logo) {
  const emoji = o.gaya === "emoji", fs = o.uk * W * (emoji ? 1.6 : 1), baris = isiTampil(o).split("\n"), lh = fs * 1.25, [nm, fam, tb, , neon] = fontLapis(o);
  g.save(); g.translate(o.x * W, o.y * H); g.rotate(((o.rot || 0) * Math.PI) / 180); g.textBaseline = "middle";
  g.font = o.jenis === "stiker" ? `800 ${fs}px Inter, "Noto Sans Arabic", "Apple Color Emoji", "Noto Color Emoji", Arial, sans-serif` : `${tb} ${fs}px ${fam}`;
  const lebar = Math.max(...baris.map(t => g.measureText(t).width)), tinggi = baris.length * lh, px = fs * .55, py = fs * .32;
  const kotak = (bg, x0 = 0) => { g.fillStyle = bg; const w = lebar + px * 2 + x0, h = tinggi + py * 2, rr = Math.min(h / 2, fs * .7); g.beginPath();
    if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, rr); else g.rect(-w / 2, -h / 2, w, h); g.fill(); };
  const rata = o.jenis === "teks" ? o.rata || "center" : "center", xB = rata === "left" ? -lebar / 2 : rata === "right" ? lebar / 2 : 0; g.textAlign = rata;
  if (o.jenis === "stiker") {
    g.textAlign = "center";
    if (emoji) { baris.forEach((t, i) => g.fillText(t, 0, (i - (baris.length - 1) / 2) * lh)); g.restore(); return; }
    const [bg, fg] = GAYA[o.gaya] || GAYA.putih, ada = o.gaya === "logo" && logo, li = ada ? fs * 1.3 : 0;
    g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = fs * .3; g.shadowOffsetY = fs * .06; kotak(bg, ada ? li + fs * .3 : 0); g.shadowColor = "transparent";
    if (ada) g.drawImage(logo, -(lebar + li + fs * .3) / 2, -li / 2, li, li);
    g.fillStyle = fg; baris.forEach((t, i) => g.fillText(t, ada ? (li + fs * .3) / 2 : 0, (i - (baris.length - 1) / 2) * lh));
  } else {
    if (o.latar) kotak(o.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#FFFFFF");
    g.fillStyle = o.latar && o.warna === "#FFFFFF" ? "#FFFFFF" : o.warna;
    if (neon && !o.latar) { g.shadowColor = o.warna; g.shadowBlur = fs * .55; baris.forEach((t, i) => g.fillText(t, xB, (i - (baris.length - 1) / 2) * lh)); g.fillStyle = "#FFFFFF"; g.shadowBlur = fs * .2; }
    else if (!o.latar) { g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = fs * .18; }
    baris.forEach((t, i) => g.fillText(t, xB, (i - (baris.length - 1) / 2) * lh));
  }
  g.restore();
}
// coretan pena: {t: pena|stabilo|neon, w (pecahan lebar), c, p:[[x,y]…] (pecahan)}
export const PENA = [["pena", "Pena"], ["stabilo", "Stabilo"], ["neon", "Neon"]];
function gambarCoret(g, W, H, k) {
  if (!k.p.length) return; const w = k.w * W;
  const jalur = lebar => { g.lineWidth = lebar; g.beginPath(); k.p.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H))); if (k.p.length === 1) g.lineTo(k.p[0][0] * W + .1, k.p[0][1] * H); g.stroke(); };
  g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = k.c;
  if (k.t === "stabilo") { g.globalAlpha = .45; g.lineCap = "butt"; jalur(w * 2.4); }
  else if (k.t === "neon") { g.shadowColor = k.c; g.shadowBlur = w * 2; jalur(w * 1.1); g.shadowBlur = 0; g.strokeStyle = "#FFFFFF"; jalur(w * .45); }
  else jalur(w);
  g.restore();
}
// susun foto akhir: filter + coretan + semua lapisan → JPEG (≤ ±460 KB, batas aturan 600 KB)
async function susunFoto(src, filterI, lapis, coret = []) {
  const img = await muatGambar(src), logo = lapis.some(o => o.gaya === "logo") ? await muatGambar(APP_LOGO).catch(() => null) : null;
  try { if (document.fonts && document.fonts.load) await Promise.all(lapis.filter(o => o.jenis === "teks").map(o => document.fonts.load(`${fontLapis(o)[2]} 40px ${fontLapis(o)[1]}`).catch(() => { }))); } catch (e) { }
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  g.drawImage(img, 0, 0); olahPiksel(g, W, H, FILTER[filterI][1]); coret.forEach(k => gambarCoret(g, W, H, k)); lapis.forEach(o => gambarLapis(g, W, H, o, logo));
  let q = .86, out = c.toDataURL("image/jpeg", q); while (out.length > 460000 && q > .5) { q -= .08; out = c.toDataURL("image/jpeg", q); }
  return out;
}

// ---------- lapisan (tampilan saja; gestur diurus editor) ----------
function Lapis({ o, aktif, w, onTurun }) {
  const emoji = o.gaya === "emoji", fs = o.uk * w * (emoji ? 1.6 : 1), [, fam, tb, , neon] = fontLapis(o);
  const [bg, fg] = o.jenis === "stiker" ? GAYA[o.gaya] || GAYA.putih : [o.latar ? (o.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#fff") : "transparent", o.latar && o.warna === "#FFFFFF" ? "#fff" : o.warna];
  const gaya = `left:${o.x * 100}%;top:${o.y * 100}%;font-size:${fs}px;background:${bg};color:${neon && !o.latar ? "#fff" : fg};transform:translate(-50%,-50%) rotate(${o.rot || 0}deg);`
    + (o.jenis === "teks" ? `font-family:${fam};font-weight:${tb};text-align:${o.rata || "center"};` : "") + (neon && !o.latar ? `text-shadow:0 0 .12em #fff,0 0 .35em ${o.warna},0 0 .7em ${o.warna};` : "");
  return html`<div class=${"se-lapis" + (o.jenis === "stiker" ? " stiker" : "") + (emoji ? " emoji" : "") + (o.latar || (o.jenis === "stiker" && !emoji) ? " berlatar" : "") + (aktif ? " aktif" : "")} style=${gaya} onPointerDown=${onTurun}>
    ${o.gaya === "logo" ? html`<img src=${APP_LOGO} alt="" />` : null}<span>${isiTampil(o)}</span></div>`;
}

export function StoryEditor({ awal, onBatal, onSelesai }) {
  const [foto, setFoto] = useState(awal), [lapis, setLapis] = useState([]), [pilih, setPilih] = useState(-1), [edit, setEdit] = useState(null), [stiker, setStiker] = useState(false);
  const [tandai, setTandai] = useState([]), [panelTd, setPanelTd] = useState(false), [cari, setCari] = useState("");
  const [coret, setCoret] = useState([]), [gambar, setGambar] = useState(false), [pena, setPena] = useState({ t: "pena", c: "#FFFFFF", w: .012 });
  const [seret, setSeret] = useState(false), [diSampah, setDiSampah] = useState(false), [tanyaBatal, setTanyaBatal] = useState(false);
  const [fi, setFi] = useState(0), [pratinjau, setPratinjau] = useState(awal), [rasio, setRasio] = useState(9 / 16), [sibuk, setSibuk] = useState(""), wadah = useRef(null), [, segar] = useState(0);
  const refLapis = useRef(lapis); refLapis.current = lapis;
  const ges = useRef({ p: new Map(), i: -1, a: null, gerak: false });
  useEffect(() => { const f = () => segar(v => v + 1); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  // pratinjau filter (diperkecil agar cepat)
  useEffect(() => { let batal = false; (async () => { if (!foto) return; const img = await muatGambar(foto); setRasio(img.naturalWidth / img.naturalHeight);
    if (!FILTER[fi][1]) { setPratinjau(foto); return; } const s = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height); olahPiksel(g, c.width, c.height, FILTER[fi][1]);
    if (!batal) setPratinjau(c.toDataURL("image/jpeg", .85)); })().catch(() => { }); return () => { batal = true; }; }, [foto, fi]);
  const ubah = (i, p) => setLapis(l => l.map((o, k) => (k === i ? { ...o, ...p } : o)));
  // ---- gestur: 1 jari = geser, 2 jari = perbesar/perkecil + putar (seperti IG); seret ke tempat sampah = hapus ----
  const potret = () => { const g = ges.current, o = refLapis.current[g.i]; if (!o || !wadah.current) { g.a = null; return; } const r = wadah.current.getBoundingClientRect(), pts = [...g.p.values()];
    g.a = { r, o: { ...o }, pts: pts.map(p => ({ ...p })) };
    if (pts.length >= 2) { const [a, b] = pts; g.a.d = Math.hypot(b.x - a.x, b.y - a.y) || 1; g.a.sud = Math.atan2(b.y - a.y, b.x - a.x); g.a.c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } };
  const turun = (e, i) => { e.stopPropagation(); const g = ges.current; if (i != null) { if (g.p.size && g.i !== i) return; g.i = i; setPilih(i); } if (g.i < 0) return;
    if (g.p.size >= 2) return; g.p.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (g.p.size === 1) g.gerak = false; potret(); };
  useEffect(() => {
    const gerak = e => { const g = ges.current; if (!g.p.has(e.pointerId) || !g.a) return; g.p.set(e.pointerId, { x: e.clientX, y: e.clientY }); const a = g.a, pts = [...g.p.values()];
      if (pts.length >= 2 && a.d) { const [p, q] = pts, d = Math.hypot(q.x - p.x, q.y - p.y), sud = Math.atan2(q.y - p.y, q.x - p.x), c = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        g.gerak = true; ubah(g.i, { uk: Math.min(.45, Math.max(.02, a.o.uk * d / a.d)), rot: Math.round((a.o.rot || 0) + ((sud - a.sud) * 180) / Math.PI), x: Math.min(1, Math.max(0, a.o.x + (c.x - a.c.x) / a.r.width)), y: Math.min(1, Math.max(0, a.o.y + (c.y - a.c.y) / a.r.height)) }); return; }
      const s = a.pts[0], dx = e.clientX - s.x, dy = e.clientY - s.y; if (!g.gerak && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!g.gerak) { g.gerak = true; setSeret(true); }
      ubah(g.i, { x: Math.min(1, Math.max(0, a.o.x + dx / a.r.width)), y: Math.min(1, Math.max(0, a.o.y + dy / a.r.height)) });
      setDiSampah(e.clientY > innerHeight - 120 && Math.abs(e.clientX - innerWidth / 2) < 80); };
    const naik = e => { const g = ges.current; if (!g.p.has(e.pointerId)) return; g.p.delete(e.pointerId);
      if (g.p.size) { potret(); return; }
      const i = g.i, o = refLapis.current[i], sampah = e.clientY > innerHeight - 120 && Math.abs(e.clientX - innerWidth / 2) < 80 && g.gerak && g.a && g.a.pts.length;
      g.a = null; setSeret(false); setDiSampah(false);
      if (!o) return;
      if (sampah) { setLapis(l => l.filter((_, k) => k !== i)); setPilih(-1); g.i = -1; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { } return; }
      if (!g.gerak) { if (o.jenis === "teks") setEdit({ i, isi: o.isi, warna: o.warna, latar: o.latar, uk: o.uk, font: o.font || 0, rata: o.rata || "center" });
        else if (PUTAR.includes(o.gaya)) ubah(i, { gaya: PUTAR[(PUTAR.indexOf(o.gaya) + 1) % PUTAR.length] }); } };
    addEventListener("pointermove", gerak); addEventListener("pointerup", naik); addEventListener("pointercancel", naik);
    return () => { removeEventListener("pointermove", gerak); removeEventListener("pointerup", naik); removeEventListener("pointercancel", naik); };
  }, []);
  // ---- pena ----
  const coretan = useRef(null);
  const penaTurun = e => { e.stopPropagation(); const r = wadah.current.getBoundingClientRect(); e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    coretan.current = { r, id: e.pointerId }; setCoret(c => [...c, { ...pena, p: [[(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]] }]); };
  const penaGerak = e => { const k = coretan.current; if (!k || k.id !== e.pointerId) return; const pt = [(e.clientX - k.r.left) / k.r.width, (e.clientY - k.r.top) / k.r.height];
    setCoret(c => { const a = c.slice(), t = a[a.length - 1]; a[a.length - 1] = { ...t, p: [...t.p, pt] }; return a; }); };
  const penaNaik = () => { coretan.current = null; };
  const tambahTeks = () => { setPilih(-1); setEdit({ i: -1, isi: "", warna: "#FFFFFF", latar: false, uk: .075, font: 0, rata: "center" }); };
  const simpanTeks = () => { const e = edit; setEdit(null); const t = e.isi.trim(), p = { isi: t, warna: e.warna, latar: e.latar, uk: e.uk, font: e.font, rata: e.rata };
    if (e.i >= 0) { if (!t) { setLapis(l => l.filter((_, k) => k !== e.i)); return; } ubah(e.i, p); return; }
    if (t) setLapis(l => [...l, { jenis: "teks", ...p, x: .5, y: .4, rot: 0 }]); };
  const tambahStiker = s => { setLapis(l => [...l, { jenis: "stiker", isi: s.isi, gaya: s.gaya, uk: s.gaya === "emoji" ? .09 : .055, x: .5, y: .5, rot: 0 }]); setStiker(false); setCari(""); };
  const kirim = async untuk => {
    if (sibuk || tolakKasar(lapis.map(o => o.isi || "").join(" "))) return; setSibuk(untuk);
    try { const hasil = await susunFoto(foto, fi, lapis, coret), ringkas = lapis.filter(o => o.gaya !== "emoji").map(o => o.isi).join(" · ").slice(0, 200); await onSelesai(hasil, ringkas, untuk, tandai); }
    catch (e) { toast(e.message || "Story gagal dibuat.", "err"); }
    setSibuk("");
  };
  const batal = () => (lapis.length || coret.length ? setTanyaBatal(true) : onBatal());
  const lebarW = wadah.current ? wadah.current.clientWidth : 360, R = 1000 / rasio, priv = !!(nav.user && (get("profil", nav.user.id) || {}).privatKabar);
  const o = pilih >= 0 ? lapis[pilih] : null, q = cari.trim().toLowerCase();
  return html`<div class=${"se" + (seret ? " seret" : "") + (gambar ? " gambar" : "")} onPointerDown=${() => setPilih(-1)}>
    <div class="se-kanvas" onPointerDown=${e => { if (ges.current.p.size) turun(e); }}><div class="se-foto" ref=${wadah} style=${`aspect-ratio:${rasio}`}>
      <img src=${pratinjau} alt="Pratinjau story" draggable="false" />
      <svg class="se-coret" viewBox=${`0 0 1000 ${R}`} preserveAspectRatio="none" aria-hidden="true"><defs><filter id="se-neon" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        ${coret.map(k => { const d = k.p.map(([x, y], i) => `${i ? "L" : "M"}${(x * 1000).toFixed(1)} ${(y * R).toFixed(1)}`).join("") + (k.p.length === 1 ? "l.1 0" : ""), w = k.w * 1000;
          return k.t === "neon" ? html`<g><path d=${d} stroke=${k.c} stroke-width=${w * 1.6} fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#se-neon)" /><path d=${d} stroke=${k.c} stroke-width=${w * 1.1} fill="none" stroke-linecap="round" stroke-linejoin="round" /><path d=${d} stroke="#fff" stroke-width=${w * .45} fill="none" stroke-linecap="round" stroke-linejoin="round" /></g>`
            : html`<path d=${d} stroke=${k.c} stroke-width=${k.t === "stabilo" ? w * 2.4 : w} opacity=${k.t === "stabilo" ? .45 : 1} fill="none" stroke-linecap=${k.t === "stabilo" ? "butt" : "round"} stroke-linejoin="round" />`; })}</svg>
      ${lapis.map((o, i) => html`<${Lapis} key=${i} o=${o} w=${lebarW} aktif=${pilih === i} onTurun=${e => turun(e, i)} />`)}
      ${gambar ? html`<div class="se-kertas" onPointerDown=${penaTurun} onPointerMove=${penaGerak} onPointerUp=${penaNaik} onPointerCancel=${penaNaik}></div>` : null}
    </div></div>
    ${gambar ? html`<div class="se-pena-atas" onPointerDown=${e => e.stopPropagation()}>
        <button type="button" class="se-ib" aria-label="Urungkan" disabled=${!coret.length} onClick=${() => setCoret(c => c.slice(0, -1))}><${Icon} n="undo" s=${22} w=${2.2} /></button>
        <div class="se-pena-jenis">${PENA.map(([k, t]) => html`<button type="button" class=${pena.t === k ? "on" : ""} onClick=${() => setPena({ ...pena, t: k })}>${t}</button>`)}</div>
        <button type="button" class="se-selesai" onClick=${() => setGambar(false)}>Selesai</button></div>
      <input type="range" class="se-ukur" min="0.004" max="0.04" step="0.001" value=${pena.w} aria-label="Tebal pena" onPointerDown=${e => e.stopPropagation()} onInput=${e => setPena({ ...pena, w: +e.target.value })} />
      <div class="se-warna se-warna-pena" onPointerDown=${e => e.stopPropagation()}>${WARNA.map(w => html`<button type="button" aria-label=${"Warna " + w} class=${pena.c === w ? "on" : ""} style=${`background:${w}`} onClick=${() => setPena({ ...pena, c: w })}></button>`)}</div>`
    : html`<button type="button" class="se-ib se-tutup" aria-label="Tutup" onPointerDown=${e => e.stopPropagation()} onClick=${batal}><${Icon} n="x" s=${26} w=${2.2} /></button>
    <div class="se-alat" onPointerDown=${e => e.stopPropagation()}>
      <button type="button" class="se-ib" aria-label="Tambah teks" onClick=${tambahTeks}><span class="se-aa">Aa</span></button>
      <button type="button" class="se-ib" aria-label="Stiker" onClick=${() => setStiker(true)}><${Icon} n="stiker" s=${25} w=${2} /></button>
      <button type="button" class="se-ib" aria-label="Gambar" onClick=${() => { setPilih(-1); setGambar(true); }}><${Icon} n="pen" s=${23} w=${2} /></button>
      <button type="button" class=${"se-ib" + (fi ? " on" : "")} aria-label=${"Filter: " + FILTER[fi][0]} onClick=${() => setFi(v => (v + 1) % FILTER.length)}><${Icon} n="sparkle" s=${24} w=${2} /></button>
      <button type="button" class=${"se-ib" + (tandai.length ? " on" : "")} aria-label="Tandai santri" onClick=${() => setPanelTd(true)}><${Icon} n="user" s=${24} w=${2} />${tandai.length ? html`<i class="se-n">${tandai.length}</i>` : null}</button>
      <label class="se-ib" aria-label="Ganti foto"><${Icon} n="camera" s=${24} w=${2} /><input type="file" accept="image/*" hidden onChange=${async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) try { setFoto(await kecilkan(f)); } catch (er) { toast(er.message, "err"); } }} /></label>
    </div>
    ${o && !seret ? html`<input type="range" class="se-ukur" min="0.02" max="0.45" step="0.005" value=${o.uk} aria-label="Ukuran" onPointerDown=${e => e.stopPropagation()} onInput=${e => ubah(pilih, { uk: +e.target.value })} />` : null}
    ${tandai.length ? html`<span class="se-tandai" onPointerDown=${e => e.stopPropagation()} onClick=${() => setPanelTd(true)}><${Icon} n="user" s=${13} w=${2.6} />${TD.ringkasTandai(tandai)}</span>` : null}
    ${fi ? html`<span class="se-filter">${FILTER[fi][0]}</span>` : null}
    ${/* v5.87: akun privat di Kabar → story hanya untuk ustadz (wali tidak menerima datanya sama sekali) */ ""}
    <div class=${"se-bawah" + (priv ? " privat" : "")} onPointerDown=${e => e.stopPropagation()}>
      ${priv ? html`<span class="se-privat"><${Icon} n="lock" s=${14} w=${2.4} />Akun Anda disembunyikan dari wali</span>` : html`<button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("semua")}><${FotoAv} src=${nav.user ? fotoUser({ kind: "staff", id: nav.user.id }) : ""} nama=${(me() || {}).nama || ""} size=${28} /><b>${sibuk === "semua" ? "Mengunggah…" : "Cerita Anda"}</b></button>`}
      <button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("staf")}><span class="se-bintang"><${Icon} n="star" s=${15} w=${2.6} /></span><b>${sibuk === "staf" ? "Mengunggah…" : "Hanya Ustadz"}</b></button>
      <button type="button" class="se-kirim" aria-label=${priv ? "Bagikan ke ustadz" : "Bagikan ke semua akun"} disabled=${!!sibuk} onClick=${() => kirim(priv ? "staf" : "semua")}><${Icon} n="right" s=${26} w=${2.6} /></button>
    </div>`}
    ${seret ? html`<span class=${"se-sampah" + (diSampah ? " on" : "")} aria-hidden="true"><${Icon} n="trash" s=${24} w=${2.2} /></span>` : null}
    ${panelTd ? html`<div class="se-panel" onPointerDown=${e => { e.stopPropagation(); if (e.target === e.currentTarget) setPanelTd(false); }}><div class="se-panel-isi se-panel-td"><i class="se-pegangan"></i><b>Tandai santri</b>
      <${TD.PilihSantri} pilih=${tandai} onUbah=${setTandai} gelap=${true} /><button type="button" class="se-selesai tdn-ok" onClick=${() => setPanelTd(false)}>Selesai</button></div></div>` : null}
    ${edit ? html`<div class="se-edit" onPointerDown=${e => e.stopPropagation()}>
      <header><button type="button" class="se-ib" aria-label=${"Rata " + edit.rata} onClick=${() => setEdit({ ...edit, rata: { center: "left", left: "right", right: "center" }[edit.rata] })}><${Icon} n=${{ center: "alignC", left: "alignL", right: "alignR" }[edit.rata]} s=${22} w=${2.2} /></button>
        <button type="button" class=${"se-ib" + (edit.latar ? " on" : "")} aria-label="Latar teks" onClick=${() => setEdit({ ...edit, latar: !edit.latar })}><span class="se-aa kotak">A</span></button>
        <button type="button" class="se-selesai" onClick=${simpanTeks}>Selesai</button></header>
      <input type="range" class="se-ukur" min="0.04" max="0.16" step="0.005" value=${edit.uk} aria-label="Ukuran huruf" onInput=${e => setEdit({ ...edit, uk: +e.target.value })} />
      <textarea autofocus rows="3" maxlength="120" placeholder="Ketik di sini…" value=${edit.isi} onInput=${e => setEdit({ ...edit, isi: e.target.value })}
        style=${(() => { const [, fam, tb, up, neon] = FONT[edit.font]; return `font-size:${Math.min(40, edit.uk * lebarW)}px;font-family:${fam};font-weight:${tb};text-transform:${up ? "uppercase" : "none"};text-align:${edit.rata};color:${neon && !edit.latar ? "#fff" : edit.latar && edit.warna === "#FFFFFF" ? "#fff" : edit.warna};background:${edit.latar ? (edit.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#fff") : "transparent"};${neon && !edit.latar ? `text-shadow:0 0 .35em ${edit.warna},0 0 .7em ${edit.warna}` : ""}`; })()}></textarea>
      <div class="se-font">${FONT.map(([t, fam, tb], k) => html`<button type="button" class=${edit.font === k ? "on" : ""} style=${`font-family:${fam};font-weight:${tb}`} onClick=${() => setEdit({ ...edit, font: k })}>${t}</button>`)}</div>
      <div class="se-warna">${WARNA.map(w => html`<button type="button" aria-label=${"Warna " + w} class=${edit.warna === w ? "on" : ""} style=${`background:${w}`} onClick=${() => setEdit({ ...edit, warna: w })}></button>`)}</div>
    </div>` : null}
    ${stiker ? html`<div class="se-panel" onPointerDown=${e => { e.stopPropagation(); if (e.target === e.currentTarget) { setStiker(false); setCari(""); } }}><div class="se-panel-isi se-panel-stiker"><i class="se-pegangan"></i>
      <label class="se-cari"><${Icon} n="search" s=${17} /><input type="search" placeholder="Cari stiker" value=${cari} onInput=${e => setCari(e.target.value)} /></label>
      <div class="se-stiker-gulir">${stikerKelompok().map(([judul, isi]) => { const ada = isi.filter(s => !q || s.isi.toLowerCase().includes(q)); return ada.length ? html`<b class="se-stiker-j">${judul}</b>
        <div class=${"se-stiker" + (judul === "Emoji" ? " emoji" : "")}>${ada.map(s => { const [bg, fg] = GAYA[s.gaya]; return html`<button type="button" style=${s.gaya === "emoji" ? "" : `background:${bg};color:${fg}`} onClick=${() => tambahStiker(s)}>${s.gaya === "logo" ? html`<img src=${APP_LOGO} alt="" />` : null}${s.isi}</button>`; })}</div>` : null; })}</div></div></div>` : null}
    ${tanyaBatal ? html`<div class="se-panel" onPointerDown=${e => { e.stopPropagation(); if (e.target === e.currentTarget) setTanyaBatal(false); }}><div class="se-panel-isi se-tanya"><b>Buang story ini?</b><p>Teks, stiker, dan coretan yang sudah dibuat akan hilang.</p>
      <button type="button" class="se-buang" onClick=${onBatal}>Buang</button><button type="button" class="se-lanjut" onClick=${() => setTanyaBatal(false)}>Lanjut mengedit</button></div></div>` : null}
  </div>`;
}

// ---------- foto diperkecil (dipakai story & album) ----------
export async function kecilkan(file, batas = 460000) {
  if (!/^image\//.test(file.type)) throw new Error("Pilih berkas foto.");
  const url = URL.createObjectURL(file);
  try {
    const img = await muatGambar(url); let maks = 1080, q = .78, hasil = "";
    for (let k = 0; k < 7; k++) { const s = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      hasil = c.toDataURL("image/jpeg", q); if (hasil.length < batas) break; q -= .07; maks -= 100; }
    return hasil;
  } finally { URL.revokeObjectURL(url); }
}

// ======================= POSTING FOTO / ALBUM (khusus Admin) =======================
// mk_album/<id> {oleh, teks ≤ 2200, n, ts}; mk_albumFoto/<id>_<i> {album, i, foto (JPEG ≤ ±460 KB), ts}
export const MAKS_FOTO = 10;
export function AlbumBaru({ awal = [] }) {
  useApp();
  const [tandai, setTandai] = useState([]), [panelTd, setPanelTd] = useState(false);
  const [foto, setFoto] = useState(awal), [teks, setTeks] = useState(""), [ke, setKe] = useState(0), [sibuk, setSibuk] = useState(false), geser = useRef(null);
  const m = nav.user && nav.user.kind === "staff" && me(), admin = !!m && m.roles.includes("admin");
  if (!admin) return html`<div class="wrap"><${Empty} t="Posting kabar hanya bisa dibuat oleh Admin." icon="lock" /></div>`;
  const tambah = async files => { const l = [...files].slice(0, MAKS_FOTO - foto.length); if (!l.length) return; try { const h = []; for (const f of l) h.push(await kecilkan(f)); setFoto(v => [...v, ...h]); } catch (e) { toast(e.message, "err"); } };
  const keFoto = i => { const el = geser.current; if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" }); };
  const bagikan = async () => {
    if (!foto.length || sibuk) return; setSibuk(true);
    const id = uid("al"), ts = L.kini();
    // Blaze: foto diunggah bersamaan ke Storage; yang gagal tetap disimpan sebagai data URL (cara lama)
    const url = await Promise.all(foto.map((f, i) => L.blazeAktif() && unggahBerkas(`album/${id}_${i}.jpg`, f, "image/jpeg")));
    let ok = true; for (let i = 0; i < foto.length && ok; i++) ok = !!(await put("albumFoto", id + "_" + i, { album: id, i, foto: url[i] || foto[i], ts }));
    if (ok) ok = !!(await put("album", id, { oleh: nav.user.id, teks: teks.trim().slice(0, 2200), n: foto.length, ts, ...(tandai.length ? { santri: tandai } : {}) }));
    setSibuk(false); if (ok) { toast("Posting dibagikan ke Kabar"); nav.back(); }
  };
  return html`<div class="ab">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Batal" onClick=${() => nav.back()}><${Icon} n="x" s=${26} w=${2.2} /></button><b>Posting baru</b>
      <button type="button" class="ab-bagi" disabled=${!foto.length || sibuk} onClick=${bagikan}>${sibuk ? "Mengunggah…" : "Bagikan"}</button></header>
    ${foto.length ? html`<div class="ab-media"><div class="ab-geser" ref=${geser} onScroll=${e => setKe(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        ${foto.map((f, i) => html`<img key=${i} src=${f} alt=${"Foto " + (i + 1)} />`)}</div>
        ${foto.length > 1 ? html`<span class="al-hit">${ke + 1}/${foto.length}</span>` : null}</div>
      <div class="ab-thumb">${foto.map((f, i) => html`<span class=${"ab-t" + (i === ke ? " on" : "")}><img src=${f} alt="" onClick=${() => keFoto(i)} /><button type="button" aria-label=${"Hapus foto " + (i + 1)} onClick=${() => { setFoto(v => v.filter((_, k) => k !== i)); setKe(0); }}><${Icon} n="x" s=${12} w=${3} /></button></span>`)}
        ${foto.length < MAKS_FOTO ? html`<label class="ab-t ab-tambah" aria-label="Tambah foto"><${Icon} n="plus" s=${24} /><input type="file" accept="image/*" multiple hidden onChange=${e => { const f = e.target.files; tambah(f); e.target.value = ""; }} /></label>` : null}</div>`
      : html`<label class="ab-kosong"><${Icon} n="camera" s=${40} /><b>Pilih foto kegiatan</b><small>Bisa beberapa foto sekaligus (maks. ${MAKS_FOTO})</small><input type="file" accept="image/*" multiple hidden onChange=${e => { const f = e.target.files; tambah(f); e.target.value = ""; }} /></label>`}
    <div class="ab-cap"><${FotoAv} src=${APP_LOGO} nama="muawanah.official" size=${36} /><textarea rows="4" maxlength="2200" placeholder="Tulis keterangan…" value=${teks} onInput=${e => setTeks(e.target.value)}></textarea></div>
    <button type="button" class="ab-tandai" onClick=${() => setPanelTd(true)}><${Icon} n="user" s=${19} /><span><b>Tandai santri</b><small>${tandai.length ? TD.ringkasTandai(tandai) : "Wali santri yang ditandai mendapat kabar"}</small></span><${Icon} n="chev" s=${18} /></button>
    <${Sheet} open=${panelTd} onClose=${() => setPanelTd(false)} title="Tandai santri"><${TD.PilihSantri} pilih=${tandai} onUbah=${setTandai} /><div style="margin-top:12px"><${Btn} onClick=${() => setPanelTd(false)}>Selesai</${Btn}></div></${Sheet}>
    <p class="ab-info"><${Icon} n="users" s=${16} /> Tampil di Kabar untuk semua akun MuawanahQu (ustadz & wali), atas nama muawanah.official.</p>
  </div>`;
}
// tampilan album di posting: geser kiri-kanan + penanda titik + "1/5"
export function AlbumMedia({ fotos, onKetuk }) {
  const [ke, setKe] = useState(0);
  if (!fotos.length) return html`<div class="al-kosong" role="status" aria-label="Memuat foto"><span class="kr"><span class="kr-i"><i></i></span></span></div>`;
  return html`<div class="al">
    <div class="al-geser" onScroll=${e => setKe(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} onClick=${onKetuk}>${fotos.map((f, i) => html`<img key=${i} src=${f} alt=${"Foto " + (i + 1)} loading=${i ? "lazy" : "eager"} />`)}</div>
    ${fotos.length > 1 ? html`<span class="al-hit">${ke + 1}/${fotos.length}</span><span class="al-titik">${fotos.map((_, i) => html`<i class=${i === ke ? "on" : ""}></i>`)}</span>` : null}</div>`;
}
