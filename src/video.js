// v8.6 Video Islami (keputusan pengguna 18 Des 2026: seperti bagian Video NU Online, letak di Beranda tepat di atas
// Artikel Islami). Daftar video terbaru dari channel YouTube lembaga resmi (NU Online, Suara Muhammadiyah TV, Tebuireng,
// Pondok Lirboyo, Sidogiri TV) diambil server (tools/artikel/video.mjs → mk_video/daftar). Admin bisa menambah video
// (tempel tautan YouTube) & menyembunyikan video → mk_video/manual {item, sembunyi, ts}. Video diputar dari
// youtube-nocookie hanya saat diketuk (tidak memutar sendiri, hemat kuota). Semua akun & tamu, tanpa notifikasi.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, useSinyal, Icon, SubHeader, Btn, Kerangka, Sheet, Field, Confirm } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dengarDoc, fbSiap, tulisDoc } from "./cloud.js";
import { KAT, NAMA_KAT, warnaKat, tgl, Pemuat, bolehTambahArtikel, useLengket } from "./artikel.js";

export const SUMBER_V = { nu: "NU Online", smtv: "Suara Muhammadiyah TV", tbi: "Tebuireng", lirboyo: "Pondok Lirboyo", sidogiri: "Sidogiri TV", uah: "Ustadz Adi Hidayat", uas: "Ustadz Abdul Somad", gusbaha: "Gus Baha · Santri Gayeng", khalid: "Ustadz Khalid Basalamah", gontor: "Gontor TV", gontor2: "Gontor TV", halimah: "Ustadzah Halimah Alaydrus", hanan: "Ustadz Hanan Attaki", aisah: "dr. Aisah Dahlan", qs: "Quraish Shihab", buya: "Buya Yahya · Al-Bahjah TV", admin: "Pilihan pondok" };
export const namaSumber = v => v.sn || SUMBER_V[v.s] || "YouTube";
const sampul = i => `https://i.ytimg.com/vi/${i}/mqdefault.jpg`, sampulBesar = i => `https://i.ytimg.com/vi/${i}/hqdefault.jpg`;

// ---------- data: dua dokumen, disimpan juga di HP agar langsung tampil ----------
const V = { l: null, m: { item: [], sembunyi: [] }, mulai: false, siap: false, g: null };
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function mulai() {
  if (V.mulai) return; V.mulai = true;
  const c = baca("mq:video", null); if (c && Array.isArray(c.item)) V.l = c.item;
  const cm = baca("mq:videoManual", null); if (cm) V.m = { item: cm.item || [], sembunyi: cm.sembunyi || [] };
  let coba = 0;
  const pasang = () => {
    if (!fbSiap()) { if (++coba < 40) setTimeout(pasang, 1500); else { V.siap = true; segarkanTampilan(); } return; }
    dengarDoc("video", "daftar", (d, e) => { V.siap = true; if (!e && d && Array.isArray(d.item)) { V.l = d.item; V.g = null; try { localStorage.setItem("mq:video", JSON.stringify({ item: d.item })); } catch (x) { } } segarkanTampilan(); });
    dengarDoc("video", "manual", (d, e) => { if (e) return; V.m = { item: (d && d.item) || [], sembunyi: (d && d.sembunyi) || [] }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (x) { } segarkanTampilan(); });
  };
  pasang();
  setTimeout(() => { if (!V.siap) { V.siap = true; segarkanTampilan(); } }, 9000);
}
export function daftarVideo() {
  mulai(); const l = V.l || [];
  if (!V.g || V.g.l !== l || V.g.m !== V.m) {
    const sem = new Set(V.m.sembunyi), ada = new Set();
    const v = [...V.m.item, ...l].filter(x => !sem.has(x.i) && !ada.has(x.i) && ada.add(x.i)).sort((a, b) => b.t - a.t);
    V.g = { l, m: V.m, v };
  }
  return V.g.v;
}
const sedangMuat = () => !V.l && !V.siap;
async function simpanManual(m) {
  const v = { item: m.item.slice(0, 200), sembunyi: m.sembunyi.slice(-400), ts: Date.now() };
  if (fbSiap()) await tulisDoc("video", "manual", v);
  V.m = { item: v.item, sembunyi: v.sembunyi }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (e) { } segarkanTampilan();
}
// id video dari tautan YouTube (watch?v=, youtu.be/, shorts/, embed/, live/)
export function idYoutube(u) {
  const s = String(u || "").trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m && /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)/.test((s.match(/^https?:\/\/([^/]+)/) || [])[1] || "") ? m[1] : "";
}

// ---------- kartu & bagian Beranda ----------
function KartuV({ v, lebar }) {
  return html`<button type="button" class=${"vd-k" + (lebar ? " lebar" : "")} onClick=${() => nav.go("videoTonton", { i: v.i })}>
    <span class="vd-img"><img src=${sampul(v.i)} alt="" loading="lazy" referrerpolicy="no-referrer" onError=${e => { e.currentTarget.style.visibility = "hidden"; }} /><i class="vd-play"><${Icon} n="play" s=${18} w=${2.6} /></i></span>
    <span class="vd-t"><small><i class="ar-dot" style=${`background:${warnaKat(v.k)}`}></i>${NAMA_KAT[v.k] || "Kajian"}</small><b>${v.j}</b><time>${namaSumber(v)} · ${tgl(v.t)}</time></span></button>`;
}
// Beranda: 10 terbaru tapi maks. 2 per channel dulu, agar satu channel yang rajin unggah tidak memenuhi rak
function campur(l, n = 10, per = 2) {
  const hit = {}, a = [], sisa = [];
  for (const v of l) ((hit[v.s] = (hit[v.s] || 0) + 1) <= per ? a : sisa).push(v);
  return a.concat(sisa).slice(0, n);
}
export function VideoBeranda() {
  useApp();
  const l = daftarVideo();
  if (sedangMuat()) return html`<section class="card vd-sec"><div class="ar-sec-h"><h3>Video Islami</h3></div><${Kerangka} n=${2} /></section>`;
  if (!l.length) return null;
  return html`<section class="card vd-sec" aria-label="Video Islami">
    <div class="ar-sec-h"><h3>Video Islami</h3><button type="button" class="link" onClick=${() => nav.go("video")}>Lihat semua</button></div>
    <div class="vd-rak">${campur(l).map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
  </section>`;
}

// ---------- layar semua video ----------
function TambahVideo({ open, onClose }) {
  const [u, setU] = useState(""), [j, setJ] = useState(""), [k, setK] = useState("hikmah"), [sn, setSn] = useState(""), [sibuk, setSibuk] = useState(false);
  const id = idYoutube(u);
  const isiOtomatis = async url => {
    const i = idYoutube(url); if (!i || j) return;
    try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + i)); if (r.ok) { const d = await r.json(); if (d.title) setJ(String(d.title).slice(0, 160)); if (d.author_name) setSn(String(d.author_name).slice(0, 60)); } } catch (e) { }
  };
  const kirim = async () => {
    if (!id) { toast("Tempel tautan video YouTube"); return; }
    if (j.trim().length < 5) { toast("Tulis judul video"); return; }
    if (daftarVideo().some(x => x.i === id)) { toast("Video ini sudah ada"); return; }
    setSibuk(true);
    try {
      await simpanManual({ item: [{ i: id, j: j.trim().slice(0, 160), s: "admin", ...(sn.trim() ? { sn: sn.trim().slice(0, 60) } : {}), k, t: Date.now(), m: 1 }, ...V.m.item], sembunyi: V.m.sembunyi.filter(x => x !== id) });
      toast("Video ditambahkan", "ok"); setU(""); setJ(""); setSn(""); onClose();
    } catch (e) { toast("Gagal menyimpan. Periksa sinyal lalu coba lagi."); }
    setSibuk(false);
  };
  return html`<${Sheet} open=${open} title="Tambah video" onClose=${onClose}>
    <p class="small" style="margin:0 2px 12px">Tempel tautan video YouTube. Pilih video dari lembaga Islam terpercaya.</p>
    <${Field} label="Tautan YouTube" hint=${u.trim() && !id ? "Tautan belum dikenali sebagai video YouTube." : ""}><input class="in" type="url" inputmode="url" value=${u} onInput=${e => { setU(e.target.value); isiOtomatis(e.target.value); }} placeholder="https://youtu.be/…" /></${Field}>
    ${id ? html`<img class="vd-pra" src=${sampul(id)} alt="" referrerpolicy="no-referrer" />` : null}
    <${Field} label="Judul video"><input class="in" value=${j} maxlength="160" onInput=${e => setJ(e.target.value)} /></${Field}>
    <${Field} label="Nama channel (boleh kosong)"><input class="in" value=${sn} maxlength="60" onInput=${e => setSn(e.target.value)} placeholder="Pilihan pondok" /></${Field}>
    <${Field} label="Kategori"><select class="in" value=${k} onChange=${e => setK(e.target.value)}>${KAT.filter(x => x[0]).map(([v, n]) => html`<option value=${v}>${n}</option>`)}</select></${Field}>
    <${Btn} onClick=${kirim} disabled=${sibuk}>${sibuk ? "Menyimpan…" : "Tambahkan"}</${Btn}>
  </${Sheet}>`;
}
export function VideoSemua() {
  useApp(); const lk = useLengket();
  const [k, setK] = useState(""), [n, setN] = useState(16), [tambah, setTambah] = useState(false);
  const semua = daftarVideo(), jml = {}; semua.forEach(v => (jml[v.k] = (jml[v.k] || 0) + 1));
  const l = semua.filter(v => !k || v.k === k), tampil = l.slice(0, n);
  const chip = KAT.filter(([id]) => !id || jml[id] || id === k);
  return html`<${SubHeader} title="Video Islami" sub="Dari lembaga Islam resmi" right=${bolehTambahArtikel() ? html`<button type="button" class="sub-ib" aria-label="Tambah video" onClick=${() => setTambah(true)}><${Icon} n="plus" s=${22} /></button>` : null} />
    <div class="wrap ar-wrap">
      <div class="ar-chips lengket" ref=${lk} role="tablist">${chip.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${k === id} class=${k === id ? "on" : ""} onClick=${() => { setK(id); setN(16); }}>${id ? html`<i class="ar-dot" style=${`background:${warnaKat(id)}`}></i>` : null}${id ? t : "Terbaru"}</button>`)}</div>
      ${sedangMuat() ? html`<div class="card"><${Kerangka} n=${4} /></div>`
        : !l.length ? html`<div class="card ar-kosong-k"><${Icon} n="play" s=${28} c="#9AB0A5" /><p>Belum ada video. Video baru diambil otomatis tiap 3 jam.</p></div>`
        : html`<div class="vd-ytlist feed">${tampil.map(v => html`<${KartuYT} v=${v} key=${v.i} />`)}</div>${l.length > tampil.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 16)} />` : null}`}
      <p class="ar-catatan">Video milik channel YouTube lembaga sumbernya dan diputar dari YouTube. Iklan YouTube kadang muncul.</p>
      ${bolehTambahArtikel() ? html`<${TambahVideo} open=${tambah} onClose=${() => setTambah(false)} />` : null}
    </div>`;
}

// ---------- layar tonton ----------
async function bagikan(v) {
  const u = "https://youtu.be/" + v.i;
  try { if (navigator.share) { await navigator.share({ title: v.j, text: `${v.j} (${namaSumber(v)})`, url: u }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(`${v.j}\n${u}`); toast("Tautan disalin"); } catch (e) { toast("Tautan: " + u); }
}
// v8.18 layar tonton gaya YouTube: pemutar menempel di atas saat daftar digulir, putar otomatis video berikutnya,
// Simpan (di HP), saring "Berikutnya" per channel/kategori, daftar ringkas (sampul kiri, judul kanan)
const SIMPAN_V = "mq:videoSimpan", AUTO_V = "mq:videoAuto";
const bacaL = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
export const videoTersimpan = () => bacaL(SIMPAN_V, []);
function aturSimpanV(v) {
  const l = videoTersimpan(), ada = l.some(x => x.i === v.i), baru = ada ? l.filter(x => x.i !== v.i) : [{ ...v }, ...l].slice(0, 100);
  try { localStorage.setItem(SIMPAN_V, JSON.stringify(baru)); } catch (e) { }
  toast(ada ? "Dihapus dari Tersimpan" : "Video disimpan"); segarkanTampilan();
}
const inisial = t => String(t || "?").replace(/^(Ustadz|Ust\.|Pondok|Buya|Gus)\s+/i, "").trim().charAt(0).toUpperCase();
function KartuYT({ v }) {
  const buka = () => nav.top && nav.top.screen === "videoTonton" ? nav.replace("videoTonton", { i: v.i }) : nav.go("videoTonton", { i: v.i });
  return html`<button type="button" class="vd-yt" onClick=${buka}>
    <span class="vd-yt-img"><img src=${sampulBesar(v.i)} alt="" loading="lazy" referrerpolicy="no-referrer" onError=${e => { e.currentTarget.style.visibility = "hidden"; }} /></span>
    <span class="vd-yt-b"><span class="vd-ch-av kecil" style=${`background:${warnaKat(v.k)}`}>${inisial(namaSumber(v))}</span>
      <span class="vd-yt-t"><b>${v.j}</b><small>${namaSumber(v)} · ${NAMA_KAT[v.k] || "Kajian"} · ${tgl(v.t)}</small></span></span></button>`;
}
function BarisV({ v, aktif }) {
  return html`<button type="button" class=${"vd-b" + (aktif ? " on" : "")} onClick=${() => nav.replace ? nav.replace("videoTonton", { i: v.i }) : nav.go("videoTonton", { i: v.i })}>
    <span class="vd-b-img"><img src=${sampul(v.i)} alt="" loading="lazy" referrerpolicy="no-referrer" onError=${e => { e.currentTarget.style.visibility = "hidden"; }} /></span>
    <span class="vd-b-t"><b>${v.j}</b><small>${namaSumber(v)}</small><time>${NAMA_KAT[v.k] || "Kajian"} · ${tgl(v.t)}</time></span></button>`;
}
export function VideoTonton({ i }) {
  useApp();
  const [hapus, setHapus] = useState(false), [saring, setSaring] = useState("semua"), [auto, setAuto] = useState(() => bacaL(AUTO_V, true)), [buka, setBuka] = useState(false);
  const atas = useRef(null);
  const semua = daftarVideo(), v = semua.find(x => x.i === i) || videoTersimpan().find(x => x.i === i);
  const lainSemua = v ? semua.filter(x => x.i !== i) : [];
  const urut = l => l.sort((a, b) => (b.s === v.s) - (a.s === v.s) || (b.k === v.k) - (a.k === v.k) || b.t - a.t);
  const daftar = !v ? [] : saring === "channel" ? lainSemua.filter(x => x.s === v.s && (x.sn || "") === (v.sn || "")) : saring === "kat" ? lainSemua.filter(x => x.k === v.k) : saring === "simpan" ? videoTersimpan().filter(x => x.i !== i) : urut(lainSemua.slice());
  const berikut = v ? urut(lainSemua.slice())[0] : null;
  // kepala layar tetap di atas → pemutar menempel tepat di bawahnya
  useEffect(() => {
    const el = atas.current; if (!el) return;
    // v8.21 seperti YouTube: tanpa kepala hijau, video di paling atas; pita saringan menempel tepat di bawah video
    const ukur = () => { el.style.top = "0px"; const sr = document.querySelector(".vd-saring"); if (sr) sr.style.top = el.offsetHeight + "px"; };
    ukur(); const t = setTimeout(ukur, 300); addEventListener("resize", ukur); return () => { clearTimeout(t); removeEventListener("resize", ukur); };
  }, [i]);
  useEffect(() => { if (v) putarVideo(v, auto); }, [v && v.i]);
  useEffect(() => { PV.auto = auto; PV.berikut = berikut; }, [auto, berikut && berikut.i]);
  if (!v) return html`<${SubHeader} title="Video" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Video ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("video")}>Lihat video lain</${Btn}></div>`}</div>`;
  const admin = bolehTambahArtikel(), simpan = videoTersimpan().some(x => x.i === v.i), adaSimpan = videoTersimpan().some(x => x.i !== i);
  // v8.26: Kembali selalu ke daftar Video Islami (bukan ke Beranda); video lanjut di pemutar mini
  const keDaftar = () => { const st = nav.stack || [], lalu = st[st.length - 2]; if (lalu && lalu.screen === "video") nav.back(); else nav.replace("video", {}); };
  const chip = [["semua", "Semua"], ["channel", "Dari " + namaSumber(v).split(" · ")[0]], ["kat", NAMA_KAT[v.k] || "Kategori sama"], ...(adaSimpan ? [["simpan", "Tersimpan"]] : [])];
  return html`
    <div class="vd-tonton">
      <div class="vd-atas" ref=${atas}><div class="vd-bar-atas"><button type="button" class="vd-ba-b" onClick=${keDaftar}><${Icon} n="left" s=${20} w=${2.4} />Kembali</button><b class="vd-ba-j">Video Islami</b><button type="button" class="vd-ba-b" onClick=${() => { tutupVideo(); nav.back(); }}>Tutup<${Icon} n="x" s=${18} w=${2.4} /></button></div><div class="vd-pemutar vd-tempat"></div></div>
      <div class="vd-info">
        <button type="button" class=${"vd-judul" + (buka ? " buka" : "")} onClick=${() => setBuka(x => !x)}>${v.j}</button>
        <p class="vd-meta">${NAMA_KAT[v.k] || "Kajian"} · ${tgl(v.t)}</p>
        <div class="vd-ch"><span class="vd-ch-av" style=${`background:${warnaKat(v.k)}`}>${inisial(namaSumber(v))}</span><span class="vd-ch-n"><b>${namaSumber(v)}</b><small>Channel YouTube</small></span>
          <button type="button" class="vd-ch-b" onClick=${() => { setSaring("channel"); }}>Video lainnya</button></div>
        <div class="vd-aksi">
          <button type="button" class=${simpan ? "on" : ""} onClick=${() => aturSimpanV(v)}><${Icon} n=${simpan ? "bookmark2" : "bookmark"} s=${17} />${simpan ? "Tersimpan" : "Simpan"}</button>
          <button type="button" onClick=${() => bagikan(v)}><${Icon} n="share" s=${17} />Bagikan</button>
          <button type="button" class=${auto ? "on" : ""} onClick=${() => { const n = !auto; setAuto(n); try { localStorage.setItem(AUTO_V, JSON.stringify(n)); } catch (e) { } toast(n ? "Putar otomatis menyala" : "Putar otomatis mati"); }}><${Icon} n="repeat" s=${17} />Putar otomatis</button>
          <button type="button" onClick=${() => { try { window.open("https://www.youtube.com/watch?v=" + v.i, "_blank", "noopener,noreferrer"); } catch (e) { } }}><${Icon} n="globe" s=${17} />YouTube</button>
          ${admin ? html`<button type="button" onClick=${() => setHapus(true)}><${Icon} n="trash" s=${17} />${v.m ? "Hapus" : "Sembunyikan"}</button>` : null}
        </div>
        ${admin ? html`<${Confirm} open=${hapus} title=${v.m ? "Hapus video ini dari daftar?" : "Sembunyikan video ini?"} text="Video tidak lagi tampil untuk semua akun." yes=${v.m ? "Hapus" : "Sembunyikan"} danger onYes=${async () => { setHapus(false); try { await simpanManual(v.m ? { item: V.m.item.filter(x => x.i !== v.i), sembunyi: V.m.sembunyi } : { item: V.m.item, sembunyi: [...V.m.sembunyi, v.i] }); toast("Video disembunyikan"); nav.back(); } catch (e) { toast("Gagal menyimpan"); } }} onNo=${() => setHapus(false)} />` : null}
      </div>
      <div class="vd-lanjut">
        <div class="vd-saring" role="tablist">${chip.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${saring === id} class=${saring === id ? "on" : ""} onClick=${() => setSaring(id)}>${t}</button>`)}</div>
        ${auto && berikut && saring === "semua" ? html`<p class="vd-next">Berikutnya diputar otomatis</p>` : null}
        ${daftar.length ? html`<div class="vd-ytlist">${daftar.slice(0, 30).map(x => html`<${KartuYT} v=${x} key=${x.i} />`)}</div>` : html`<p class="vd-kosong">Belum ada video lain di sini.</p>`}
      </div>
    </div>`;
}

// ---------- v8.18 satu pemutar untuk seluruh aplikasi (seperti YouTube) ----------
// iframe dibuat sekali dan TIDAK dipindah di DOM (memindah = video mulai ulang): di layar tonton ia ditempatkan
// tepat di atas kotak .vd-tempat; di layar lain ia mengecil jadi pemutar mini di pojok kanan bawah dan tetap berputar.
export const PV = { v: null, auto: true, berikut: null, main: true };
export function putarVideo(v, auto) { if (!PV.v || PV.v.i !== v.i) { PV.v = { ...v }; PV.main = true; } PV.auto = auto; segarkanTampilan(); }
export function tutupVideo() { PV.v = null; PV.berikut = null; segarkanTampilan(); }
const perintah = (el, func) => { try { el && el.contentWindow && el.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*"); } catch (e) { } };
export function PemutarGlobal({ tab }) {
  useApp();
  const ifr = useRef(null), kotak = useRef(null), [, ulang] = useState(0), sinyal = useSinyal();
  const v = PV.v, top = nav.top, layarTonton = !!(top && top.screen === "videoTonton" && v && top.params && top.params.i === v.i);
  const masuk = !!(nav.user && nav.user.kind);
  // ikuti letak kotak .vd-tempat di layar tonton
  useEffect(() => {
    if (!layarTonton) return;
    let raf = 0;
    const pas = () => { raf = 0; const el = kotak.current, t = document.querySelector(".vd-tempat"); if (!el || !t) return; const r = t.getBoundingClientRect(); el.style.top = r.top + "px"; el.style.left = r.left + "px"; el.style.width = r.width + "px"; el.style.height = r.height + "px"; };
    const minta = () => { if (!raf) raf = requestAnimationFrame(pas); };
    pas(); const t1 = setTimeout(pas, 60), t2 = setTimeout(pas, 320);
    addEventListener("scroll", minta, { passive: true, capture: true }); addEventListener("resize", minta);
    return () => { clearTimeout(t1); clearTimeout(t2); if (raf) cancelAnimationFrame(raf); removeEventListener("scroll", minta, true); removeEventListener("resize", minta); };
  }, [layarTonton, v && v.i]);
  // kabar status dari YouTube: selesai → putar otomatis berikutnya; main/jeda untuk tombol mini
  useEffect(() => {
    const terima = e => {
      if (!/youtube(-nocookie)?\.com$/.test(String(e.origin).replace(/^https?:\/\//, ""))) return;
      let d = e.data; try { if (typeof d === "string") d = JSON.parse(d); } catch (x) { return; }
      const st = d && (d.event === "onStateChange" ? d.info : d.event === "infoDelivery" && d.info && "playerState" in d.info ? d.info.playerState : null);
      if (st == null) return;
      if (st === 1 || st === 2) { const m = st === 1; if (m !== PV.main) { PV.main = m; ulang(x => x + 1); } }
      if (st === 0 && PV.auto && PV.berikut) {
        const b = PV.berikut; PV.v = { ...b }; PV.main = true; PV.berikut = null;
        if (nav.top && nav.top.screen === "videoTonton") nav.replace("videoTonton", { i: b.i }); else segarkanTampilan();
      }
    };
    addEventListener("message", terima); return () => removeEventListener("message", terima);
  }, []);
  useEffect(() => { if (!masuk && PV.v) tutupVideo(); }, [masuk]);
  if (!v || !masuk) return null;
  const dengarkan = () => { try { const w = ifr.current && ifr.current.contentWindow; if (!w) return; w.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); w.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" }), "*"); } catch (e) { } };
  const asal = (() => { try { return encodeURIComponent(location.origin); } catch (e) { return ""; } })();
  const mini = !layarTonton;
  return html`<div class=${"vd-glob" + (mini ? " mini" : "")} ref=${kotak} style=${mini ? posMini() : "top:-999px"}>
    <div class="vd-glob-v"><iframe ref=${ifr} key=${v.i} onLoad=${dengarkan} src=${`https://www.youtube-nocookie.com/embed/${v.i}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1${asal ? "&origin=" + asal : ""}`} title=${v.j} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
      ${!sinyal ? html`<div class="vd-luring"><${Icon} n="wifioff" s=${mini ? 22 : 30} w=${2.2} />${mini ? null : html`<b>Tanpa sinyal</b><small>Video butuh internet. Akan lanjut sendiri saat sinyal kembali.</small>`}</div>` : null}
      ${mini ? html`<div class="vd-glob-geser" onPointerDown=${e => mulaiGeser(e, kotak.current, () => nav.go("videoTonton", { i: v.i }))}></div>
        <button type="button" class="vd-glob-ib kiri" aria-label=${PV.main ? "Jeda" : "Putar"} onClick=${() => { const m = !PV.main; perintah(ifr.current, m ? "playVideo" : "pauseVideo"); PV.main = m; ulang(x => x + 1); }}><${Icon} n=${PV.main ? "pause" : "play"} s=${22} /></button>
        <button type="button" class="vd-glob-ib kanan" aria-label="Tutup video" onClick=${tutupVideo}><${Icon} n="x" s=${22} /></button>` : null}</div>
  </div>`;
}
// v8.19 jendela mini bisa digeser ke mana saja (seperti YouTube); dilepas → menempel ke tepi kiri/kanan terdekat,
// tinggi bebas (tetap di dalam layar); posisi diingat di HP. Ketuk (tanpa geser) = buka layar video.
const POS_V = "mq:videoMiniPos";
const lebarMini = () => Math.round(Math.min(innerWidth * .5, 320));
function batasPos(x, y, w, h) {
  const atas = 8 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0) + 40, bawah = innerHeight - h - 96;
  return [Math.max(8, Math.min(innerWidth - w - 8, x)), Math.max(atas, Math.min(Math.max(atas, bawah), y))];
}
function posMini() {
  const w = lebarMini(), h = Math.round(w * 9 / 16); let p = bacaL(POS_V, null);
  const sisi = p && p.s === "kiri" ? 8 : innerWidth - w - 8, y = p && typeof p.y === "number" ? p.y * innerHeight : innerHeight - h - 104;
  const [bx, by] = batasPos(sisi, y, w, h);
  return `width:${w}px;height:${h}px;transform:translate3d(${bx}px,${by}px,0)`;
}
function mulaiGeser(e, el, ketuk) {
  if (!el) return; e.preventDefault();
  const w = el.offsetWidth, h = el.offsetHeight, m = new DOMMatrix(getComputedStyle(el).transform);
  const x0 = m.m41, y0 = m.m42, sx = e.clientX, sy = e.clientY; let x = x0, y = y0, gerak = false, raf = 0;
  const gambar = () => { raf = 0; el.style.transform = `translate3d(${x}px,${y}px,0)`; };
  const pindah = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (!gerak && Math.hypot(dx, dy) < 8) return; if (!gerak) { gerak = true; el.classList.add("seret"); } [x, y] = batasPos(x0 + dx, y0 + dy, w, h); if (!raf) raf = requestAnimationFrame(gambar); };
  const lepas = () => {
    removeEventListener("pointermove", pindah); removeEventListener("pointerup", lepas); removeEventListener("pointercancel", lepas);
    if (raf) cancelAnimationFrame(raf); el.classList.remove("seret");
    if (!gerak) { ketuk(); return; }
    const kiri = x + w / 2 < innerWidth / 2, [bx, by] = batasPos(kiri ? 8 : innerWidth - w - 8, y, w, h);
    el.classList.add("tempel"); el.style.transform = `translate3d(${bx}px,${by}px,0)`; setTimeout(() => el.classList.remove("tempel"), 260);
    try { localStorage.setItem(POS_V, JSON.stringify({ s: kiri ? "kiri" : "kanan", y: by / innerHeight })); } catch (x) { }
  };
  addEventListener("pointermove", pindah); addEventListener("pointerup", lepas); addEventListener("pointercancel", lepas);
}
