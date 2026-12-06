// v5.46 Editor Story gaya Instagram (pratinjau sebelum unggah) + Posting foto/album Kabar (khusus Admin).
// Story: foto penuh layar, alat di kanan (Aa teks · stiker · filter), geser untuk memindahkan, ketuk untuk mengubah;
// bawah: "Cerita Anda" (semua akun) · "Hanya Ustadz" · tombol kirim. Teks, stiker & filter DIGAMBAR ke dalam foto
// (kanvas) saat dibagikan → bentuk data story tidak berubah (mk_story {oleh, foto, teks, untuk, ts, exp}).
// Tanpa musik/fitur berbayar (keputusan pengguna).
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

// ---------- stiker & warna teks ----------
const WARNA = ["#FFFFFF", "#111111", "#F6C445", "#22B573", "#E8453C", "#3B82F6", "#F06BA3"];
const stikerDaftar = () => { const T = L.today(); return [
  { isi: "Barakallah", gaya: "hijau" }, { isi: "MasyaAllah", gaya: "emas" }, { isi: "Alhamdulillah", gaya: "putih" }, { isi: "Aamiin", gaya: "hijau" },
  { isi: "Jazakallah khairan", gaya: "putih" }, { isi: "Bismillah", gaya: "emas" }, { isi: L.fmtHijriah(T), gaya: "gelap" }, { isi: L.fmtMasehi(T), gaya: "gelap" },
  { isi: L.fmtJam ? L.fmtJam(L.kini()) : "", gaya: "gelap" }, { isi: "Kampung Qur'an Al Muawanah", gaya: "logo" }].filter(x => x.isi); };
const GAYA = { hijau: ["#0B5D3B", "#FFFFFF"], emas: ["#F2B12B", "#3B2A00"], putih: ["#FFFFFF", "#0B5D3B"], gelap: ["rgba(0,0,0,.55)", "#FFFFFF"], logo: ["#FFFFFF", "#0B5D3B"] };

// gambar satu lapisan (teks / stiker) ke kanvas; ukuran = pecahan lebar foto
function gambarLapis(g, W, H, o, logo) {
  const fs = o.uk * W, baris = String(o.isi).split("\n"), lh = fs * 1.25;
  g.save(); g.translate(o.x * W, o.y * H); g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `${o.jenis === "stiker" ? 800 : 700} ${fs}px Inter, "Noto Sans Arabic", Arial, sans-serif`;
  const lebar = Math.max(...baris.map(t => g.measureText(t).width)), tinggi = baris.length * lh, px = fs * .55, py = fs * .32;
  const kotak = (bg, x0 = 0) => { g.fillStyle = bg; const w = lebar + px * 2 + x0, h = tinggi + py * 2, rr = Math.min(h / 2, fs * .7); g.beginPath();
    if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, rr); else g.rect(-w / 2, -h / 2, w, h); g.fill(); };
  if (o.jenis === "stiker") {
    const [bg, fg] = GAYA[o.gaya] || GAYA.putih, ada = o.gaya === "logo" && logo, li = ada ? fs * 1.3 : 0;
    kotak(bg, ada ? li + fs * .3 : 0);
    if (ada) g.drawImage(logo, -(lebar + li + fs * .3) / 2, -li / 2, li, li);
    g.fillStyle = fg; baris.forEach((t, i) => g.fillText(t, ada ? (li + fs * .3) / 2 : 0, (i - (baris.length - 1) / 2) * lh));
  } else {
    if (o.latar) kotak(o.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#FFFFFF");
    g.fillStyle = o.latar && o.warna === "#FFFFFF" ? "#FFFFFF" : o.warna;
    if (!o.latar) { g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = fs * .18; }
    baris.forEach((t, i) => g.fillText(t, 0, (i - (baris.length - 1) / 2) * lh));
  }
  g.restore();
}
// susun foto akhir: filter + semua lapisan → JPEG (≤ ±460 KB, batas aturan 600 KB)
async function susunFoto(src, filterI, lapis) {
  const img = await muatGambar(src), logo = lapis.some(o => o.gaya === "logo") ? await muatGambar(APP_LOGO).catch(() => null) : null;
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  g.drawImage(img, 0, 0); olahPiksel(g, W, H, FILTER[filterI][1]); lapis.forEach(o => gambarLapis(g, W, H, o, logo));
  let q = .86, out = c.toDataURL("image/jpeg", q); while (out.length > 460000 && q > .5) { q -= .08; out = c.toDataURL("image/jpeg", q); }
  return out;
}

// ---------- lapisan yang bisa digeser ----------
function Lapis({ o, aktif, onPilih, onGeser, onUbah, onHapus, wadah }) {
  const mulai = useRef(null);
  const turun = e => { e.stopPropagation(); onPilih(); const r = wadah.current.getBoundingClientRect(); mulai.current = { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, w: r.width, h: r.height, gerak: false }; e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); };
  const gerak = e => { const m = mulai.current; if (!m) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (Math.abs(dx) + Math.abs(dy) > 4) m.gerak = true;
    onGeser(Math.min(.97, Math.max(.03, m.ox + dx / m.w)), Math.min(.97, Math.max(.03, m.oy + dy / m.h))); };
  const naik = () => { const m = mulai.current; mulai.current = null; if (m && !m.gerak && o.jenis === "teks") onUbah(); };
  const w = wadah.current ? wadah.current.clientWidth : 360, fs = o.uk * w, [bg, fg] = o.jenis === "stiker" ? GAYA[o.gaya] || GAYA.putih : [o.latar ? (o.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#fff") : "transparent", o.latar && o.warna === "#FFFFFF" ? "#fff" : o.warna];
  return html`<div class=${"se-lapis" + (o.jenis === "stiker" ? " stiker" : "") + (o.latar || o.jenis === "stiker" ? " berlatar" : "") + (aktif ? " aktif" : "")} style=${`left:${o.x * 100}%;top:${o.y * 100}%;font-size:${fs}px;background:${bg};color:${fg}`}
    onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${naik} onPointerCancel=${naik}>
    ${o.gaya === "logo" ? html`<img src=${APP_LOGO} alt="" />` : null}<span>${o.isi}</span>
    ${aktif ? html`<button type="button" class="se-hapus" aria-label="Hapus" onPointerDown=${e => e.stopPropagation()} onClick=${e => { e.stopPropagation(); onHapus(); }}><${Icon} n="x" s=${14} w=${3} /></button>` : null}</div>`;
}

export function StoryEditor({ awal, onBatal, onSelesai }) {
  const [foto, setFoto] = useState(awal), [lapis, setLapis] = useState([]), [pilih, setPilih] = useState(-1), [edit, setEdit] = useState(null), [stiker, setStiker] = useState(false);
  const [tandai, setTandai] = useState([]), [panelTd, setPanelTd] = useState(false);
  const [fi, setFi] = useState(0), [pratinjau, setPratinjau] = useState(awal), [rasio, setRasio] = useState(9 / 16), [sibuk, setSibuk] = useState(""), wadah = useRef(null), [, segar] = useState(0);
  useEffect(() => { const f = () => segar(v => v + 1); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  // pratinjau filter (diperkecil agar cepat)
  useEffect(() => { let batal = false; (async () => { if (!foto) return; const img = await muatGambar(foto); setRasio(img.naturalWidth / img.naturalHeight);
    if (!FILTER[fi][1]) { setPratinjau(foto); return; } const s = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height); olahPiksel(g, c.width, c.height, FILTER[fi][1]);
    if (!batal) setPratinjau(c.toDataURL("image/jpeg", .85)); })().catch(() => { }); return () => { batal = true; }; }, [foto, fi]);
  const ubah = (i, p) => setLapis(l => l.map((o, k) => (k === i ? { ...o, ...p } : o)));
  const tambahTeks = () => { setPilih(-1); setEdit({ i: -1, isi: "", warna: "#FFFFFF", latar: false, uk: .075 }); };
  const simpanTeks = () => { const e = edit; setEdit(null); const t = e.isi.trim(); if (e.i >= 0) { if (!t) { setLapis(l => l.filter((_, k) => k !== e.i)); return; } ubah(e.i, { isi: t, warna: e.warna, latar: e.latar, uk: e.uk }); return; }
    if (t) setLapis(l => [...l, { jenis: "teks", isi: t, warna: e.warna, latar: e.latar, uk: e.uk, x: .5, y: .4 }]); };
  const kirim = async untuk => {
    if (sibuk) return; setSibuk(untuk);
    try { const hasil = await susunFoto(foto, fi, lapis), ringkas = lapis.map(o => o.isi).join(" · ").slice(0, 200); await onSelesai(hasil, ringkas, untuk, tandai); }
    catch (e) { toast(e.message || "Story gagal dibuat.", "err"); }
    setSibuk("");
  };
  const lebarW = wadah.current ? wadah.current.clientWidth : 360;
  return html`<div class="se" onPointerDown=${() => setPilih(-1)}>
    <div class="se-kanvas"><div class="se-foto" ref=${wadah} style=${`aspect-ratio:${rasio}`}>
      <img src=${pratinjau} alt="Pratinjau story" draggable="false" />
      ${lapis.map((o, i) => html`<${Lapis} key=${i} o=${o} wadah=${wadah} aktif=${pilih === i} onPilih=${() => setPilih(i)} onGeser=${(x, y) => ubah(i, { x, y })}
        onUbah=${() => setEdit({ i, isi: o.isi, warna: o.warna, latar: o.latar, uk: o.uk })} onHapus=${() => { setLapis(l => l.filter((_, k) => k !== i)); setPilih(-1); }} />`)}
    </div></div>
    <button type="button" class="se-ib se-tutup" aria-label="Batal" onClick=${onBatal}><${Icon} n="x" s=${26} w=${2.2} /></button>
    <div class="se-alat" onPointerDown=${e => e.stopPropagation()}>
      <button type="button" class="se-ib" aria-label="Tambah teks" onClick=${tambahTeks}><span class="se-aa">Aa</span></button>
      <button type="button" class="se-ib" aria-label="Stiker" onClick=${() => setStiker(true)}><${Icon} n="stiker" s=${25} w=${2} /></button>
      <button type="button" class=${"se-ib" + (fi ? " on" : "")} aria-label=${"Filter: " + FILTER[fi][0]} onClick=${() => setFi(v => (v + 1) % FILTER.length)}><${Icon} n="sparkle" s=${24} w=${2} /></button>
      <button type="button" class=${"se-ib" + (tandai.length ? " on" : "")} aria-label="Tandai santri" onClick=${() => setPanelTd(true)}><${Icon} n="user" s=${24} w=${2} />${tandai.length ? html`<i class="se-n">${tandai.length}</i>` : null}</button>
      <label class="se-ib" aria-label="Ganti foto"><${Icon} n="camera" s=${24} w=${2} /><input type="file" accept="image/*" hidden onChange=${async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) try { setFoto(await kecilkan(f)); } catch (er) { toast(er.message, "err"); } }} /></label>
    </div>
    ${tandai.length ? html`<span class="se-tandai" onPointerDown=${e => e.stopPropagation()} onClick=${() => setPanelTd(true)}><${Icon} n="user" s=${13} w=${2.6} />${TD.ringkasTandai(tandai)}</span>` : null}
    ${panelTd ? html`<div class="se-panel" onPointerDown=${e => { e.stopPropagation(); if (e.target === e.currentTarget) setPanelTd(false); }}><div class="se-panel-isi se-panel-td"><i class="se-pegangan"></i><b>Tandai santri</b>
      <${TD.PilihSantri} pilih=${tandai} onUbah=${setTandai} gelap=${true} /><button type="button" class="se-selesai tdn-ok" onClick=${() => setPanelTd(false)}>Selesai</button></div></div>` : null}
    ${fi ? html`<span class="se-filter">${FILTER[fi][0]}</span>` : null}
    ${/* v5.87: akun privat di Kabar → story hanya untuk ustadz (wali tidak menerima datanya sama sekali) */ ""}
    ${(() => { const priv = !!(nav.user && (get("profil", nav.user.id) || {}).privatKabar); return html`<div class=${"se-bawah" + (priv ? " privat" : "")} onPointerDown=${e => e.stopPropagation()}>
      ${priv ? html`<span class="se-privat"><${Icon} n="lock" s=${14} w=${2.4} />Akun Anda disembunyikan dari wali</span>` : html`<button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("semua")}><${FotoAv} src=${nav.user ? fotoUser({ kind: "staff", id: nav.user.id }) : ""} nama=${(me() || {}).nama || ""} size=${28} /><b>${sibuk === "semua" ? "Mengunggah…" : "Cerita Anda"}</b></button>`}
      <button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("staf")}><span class="se-bintang"><${Icon} n="star" s=${15} w=${2.6} /></span><b>${sibuk === "staf" ? "Mengunggah…" : "Hanya Ustadz"}</b></button>
      <button type="button" class="se-kirim" aria-label=${priv ? "Bagikan ke ustadz" : "Bagikan ke semua akun"} disabled=${!!sibuk} onClick=${() => kirim(priv ? "staf" : "semua")}><${Icon} n="right" s=${26} w=${2.6} /></button>
    </div>`; })()}
    ${edit ? html`<div class="se-edit" onPointerDown=${e => e.stopPropagation()}>
      <header><button type="button" class=${"se-ib" + (edit.latar ? " on" : "")} aria-label="Latar teks" onClick=${() => setEdit({ ...edit, latar: !edit.latar })}><span class="se-aa kotak">A</span></button><button type="button" class="se-selesai" onClick=${simpanTeks}>Selesai</button></header>
      <input type="range" class="se-uk" min="0.04" max="0.16" step="0.005" value=${edit.uk} aria-label="Ukuran huruf" onInput=${e => setEdit({ ...edit, uk: +e.target.value })} />
      <textarea autofocus rows="3" maxlength="120" placeholder="Ketik di sini…" value=${edit.isi} onInput=${e => setEdit({ ...edit, isi: e.target.value })}
        style=${`font-size:${Math.min(40, edit.uk * lebarW)}px;color:${edit.latar && edit.warna === "#FFFFFF" ? "#fff" : edit.warna};background:${edit.latar ? (edit.warna === "#FFFFFF" ? "rgba(0,0,0,.55)" : "#fff") : "transparent"}`}></textarea>
      <div class="se-warna">${WARNA.map(w => html`<button type="button" aria-label=${"Warna " + w} class=${edit.warna === w ? "on" : ""} style=${`background:${w}`} onClick=${() => setEdit({ ...edit, warna: w })}></button>`)}</div>
    </div>` : null}
    ${stiker ? html`<div class="se-panel" onPointerDown=${e => { e.stopPropagation(); if (e.target === e.currentTarget) setStiker(false); }}><div class="se-panel-isi"><i class="se-pegangan"></i><b>Stiker</b>
      <div class="se-stiker">${stikerDaftar().map(s => { const [bg, fg] = GAYA[s.gaya]; return html`<button type="button" style=${`background:${bg};color:${fg}`} onClick=${() => { setLapis(l => [...l, { jenis: "stiker", isi: s.isi, gaya: s.gaya, uk: .055, x: .5, y: .62 }]); setStiker(false); }}>${s.gaya === "logo" ? html`<img src=${APP_LOGO} alt="" />` : null}${s.isi}</button>`; })}</div></div></div>` : null}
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
  if (!fotos.length) return html`<div class="al-kosong">Memuat foto…</div>`;
  return html`<div class="al">
    <div class="al-geser" onScroll=${e => setKe(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} onClick=${onKetuk}>${fotos.map((f, i) => html`<img key=${i} src=${f} alt=${"Foto " + (i + 1)} loading=${i ? "lazy" : "eager"} />`)}</div>
    ${fotos.length > 1 ? html`<span class="al-hit">${ke + 1}/${fotos.length}</span><span class="al-titik">${fotos.map((_, i) => html`<i class=${i === ke ? "on" : ""}></i>`)}</span>` : null}</div>`;
}
