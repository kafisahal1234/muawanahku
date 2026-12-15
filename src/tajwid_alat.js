// v6.88 Alat Tajwid (keputusan pengguna: "tajwid kaya aplikasi dalam aplikasi — kontrol bebas, seru, ada games, latihan,
// contoh pengucapan, animasi"). Isi di sini karya sendiri:
// • PetaMakhraj — gambar potongan kepala (SVG buatan sendiri, bukan gambar anatomi orang lain) dengan 5 daerah makhraj yang bisa
//   diketuk; daerah aktif berdenyut dan aliran udara bergerak dari tenggorokan ke tempat keluarnya.
// • Suara contoh — memakai suara bahasa Arab bawaan HP (Text-to-Speech). Bukan suara qari; hanya bantuan mengenal bunyi.
// • Poin & runtunan belajar — di HP saja (mq:tj-xp).
import { useState, useEffect } from "preact/hooks";
import { html, nav, Icon, Sheet, Field, Btn } from "./ui.js";
import { S, put, toast, uid } from "./store.js";
import { me } from "./common.js";
import { MAKHRAJ, WARNA_MAKHRAJ } from "./buku_peta.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

// ---------- nama huruf dalam bahasa Arab (untuk suara contoh) ----------
export const NAMA_AR = {
  "h-hamzah": "همزة", "h-alif": "ألف", "h-ba": "باء", "h-ta": "تاء", "h-tsa": "ثاء", "h-jim": "جيم", "h-ha": "حاء", "h-kha": "خاء", "h-dal": "دال",
  "h-dzal": "ذال", "h-ra": "راء", "h-zay": "زاي", "h-sin": "سين", "h-syin": "شين", "h-shad": "صاد", "h-dhad": "ضاد", "h-tha": "طاء", "h-zha": "ظاء",
  "h-ain": "عين", "h-ghain": "غين", "h-fa": "فاء", "h-qaf": "قاف", "h-kaf": "كاف", "h-lam": "لام", "h-mim": "ميم", "h-nun": "نون", "h-waw": "واو",
  "h-haa": "هاء", "h-ya": "ياء",
};
// bunyi latihan per huruf: berharakat fathah, kasrah, dhammah, lalu sukun didahului hamzah (cara lazim melatih makhraj)
export function bunyiHuruf(h) {
  if (h.id === "h-alif") return [["Fathah panjang", "بَا"], ["Kasrah panjang", "بِي"], ["Dhammah panjang", "بُو"]];
  const b = h.id === "h-hamzah" ? "أ" : h.ar;
  return [["Fathah", b + "َ"], ["Kasrah", h.id === "h-hamzah" ? "إِ" : b + "ِ"], ["Dhammah", b + "ُ"], ["Sukun", "أَ" + (h.id === "h-hamzah" ? "ءْ" : b + "ْ")]];
}

// ---------- suara bahasa Arab bawaan HP ----------
const adaTTS = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
export function suaraArab() {
  if (!adaTTS()) return null;
  try { const v = speechSynthesis.getVoices() || []; return v.find(x => /^ar(-|_|$)/i.test(x.lang) && /SA|EG|AE|JO|KW|QA/i.test(x.lang)) || v.find(x => /^ar/i.test(x.lang)) || null; } catch (e) { return null; }
}
export function useSuaraArab() {
  const [v, setV] = useState(() => suaraArab());
  useEffect(() => {
    if (!adaTTS()) return;
    const f = () => setV(suaraArab());
    try { speechSynthesis.addEventListener("voiceschanged", f); } catch (e) { }
    f(); const t = setTimeout(f, 800);
    return () => { clearTimeout(t); try { speechSynthesis.removeEventListener("voiceschanged", f); } catch (e) { } };
  }, []);
  return v;
}
export const PESAN_TANPA_SUARA = "Suara bahasa Arab belum ada di HP ini. Pasang lewat Pengaturan HP → Text-to-speech / Konten Lisan → Suara → Arab.";
export function ucap(teks, cepat = 0.7, diam = false) {
  const v = suaraArab();
  if (!v) { if (!diam) toast(PESAN_TANPA_SUARA, "info"); return false; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks); u.voice = v; u.lang = v.lang; u.rate = cepat; u.pitch = 1; speechSynthesis.speak(u); return true; }
  catch (e) { return false; }
}
export const diamkan = () => { try { adaTTS() && speechSynthesis.cancel(); } catch (e) { } };

// ---------- poin & runtunan belajar (di HP saja) ----------
const KXP = "mq:tj-xp";
const hariIni = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); };
const kemarin = t => { const d = new Date(t + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
export const POIN_LEVEL = 150;
export function infoXP() {
  const o = LS.baca(KXP, { xp: 0, akhir: "", runtun: 0 }), h = hariIni();
  const runtun = o.akhir === h || o.akhir === kemarin(h) ? o.runtun || 0 : 0;
  const level = Math.floor((o.xp || 0) / POIN_LEVEL) + 1, sisa = (o.xp || 0) % POIN_LEVEL;
  return { xp: o.xp || 0, level, sisa, runtun, hariIni: o.akhir === h };
}
export function tambahXP(n) {
  if (!n) return;
  const o = LS.baca(KXP, { xp: 0, akhir: "", runtun: 0 }), h = hariIni();
  if (o.akhir !== h) { o.runtun = o.akhir === kemarin(h) ? (o.runtun || 0) + 1 : 1; o.akhir = h; }
  o.xp = (o.xp || 0) + n; LS.tulis(KXP, o);
}
export const NAMA_LEVEL = ["Pemula", "Pelajar", "Santri tekun", "Penghafal makhraj", "Ahli lafal", "Mutqin"];
export const namaLevel = lv => NAMA_LEVEL[Math.min(NAMA_LEVEL.length - 1, lv - 1)];

// ---------- skor terbaik per permainan ----------
export const skorTerbaik = mode => LS.baca("mq:bt-skor:" + mode, null);
export function simpanSkor(mode, nilai, n, lebihKecilLebihBaik) {
  const r = skorTerbaik(mode), lama = r && r.best;
  const best = lama == null ? nilai : lebihKecilLebihBaik ? Math.min(lama, nilai) : Math.max(lama, nilai);
  LS.tulis("mq:bt-skor:" + mode, { best, n, last: nilai, ts: Date.now() });
  return lama == null || best !== lama;
}

// ---------- Peta makhraj (SVG animasi) ----------
// Potongan kepala menghadap kanan (gambar sederhana buatan sendiri). Daerah: khaisyum (rongga hidung), jauf (rongga mulut),
// halq (tenggorokan), lisan (lidah), syafatain (dua bibir).
const DAERAH = {
  khaisyum: "M118 84 C138 72 176 72 205 90 C186 99 146 99 120 94 Z",
  jauf: "M126 104 C150 96 182 100 197 110 C182 116 150 118 128 114 Z",
  halq: "M108 102 C104 132 110 166 114 198 L134 198 C128 166 124 132 128 106 Z",
  lisan: "M128 117 C150 106 180 108 196 117 C192 130 160 140 134 140 C128 134 126 126 128 117 Z",
  syafatain: "M199 110 C206 110 210 114 209 120 C210 126 206 132 199 132 C203 126 203 116 199 110 Z",
};
const ALIR = {
  khaisyum: "M122 196 C118 160 116 124 124 104 C138 90 170 84 204 90",
  jauf: "M122 196 C118 160 116 124 128 110 C150 104 180 106 205 116",
  halq: "M122 196 C118 170 116 140 117 118",
  lisan: "M122 196 C118 160 116 124 130 118 C150 112 176 114 196 120",
  syafatain: "M122 196 C118 160 116 124 130 114 C152 108 182 110 206 120",
};
export function PetaMakhraj({ aktif, onPilih, kecil }) {
  return html`<svg class=${"pmk" + (kecil ? " kecil" : "")} viewBox="68 12 156 192" role="img" aria-label=${aktif ? "Letak makhraj " + MAKHRAJ[aktif][0] : "Peta makhraj"}>
    <path class="pmk-kepala" d="M150 18 C176 20 191 38 193 58 L196 72 L214 96 L199 104 C201 108 205 112 205 116 L211 121 L205 127 C201 136 197 146 190 151 C180 157 166 157 156 159 L152 200 L96 200 C98 170 100 140 98 118 C74 92 82 20 150 18 Z" />
    <path class="pmk-langit" d="M120 100 C146 92 180 96 199 106" />
    <rect class="pmk-gigi" x="196" y="108" width="5" height="10" rx="1.5" /><rect class="pmk-gigi" x="195" y="122" width="5" height="9" rx="1.5" />
    ${Object.entries(DAERAH).map(([k, d]) => html`<path key=${k} class=${"pmk-d" + (aktif === k ? " on" : "")} style=${`--w:${WARNA_MAKHRAJ[k]}`} d=${d}
      onClick=${onPilih ? () => onPilih(k) : null} role=${onPilih ? "button" : null} aria-label=${onPilih ? MAKHRAJ[k][0] : null} />`)}
    ${aktif ? html`<path key=${"alir-" + aktif} class="pmk-alir" d=${ALIR[aktif]} style=${`--w:${WARNA_MAKHRAJ[aktif]}`} />` : null}
  </svg>`;
}

// ---------- kartu "Dengarkan bunyinya" (halaman topik huruf) ----------
export function KartuBunyi({ h }) {
  const v = useSuaraArab(), l = bunyiHuruf(h);
  useEffect(() => () => diamkan(), []);
  return html`<div class="tjb">
    <div class="tjb-h"><b>Dengarkan bunyinya</b><small>${v ? "Suara contoh dari HP — tetap talaqqi dengan ustadz." : "Suara Arab belum ada di HP ini."}</small></div>
    <div class="tjb-l">
      <button type="button" class="tjb-nama" onClick=${() => ucap(NAMA_AR[h.id] || h.ar, 0.8)}><span dir="rtl">${NAMA_AR[h.id] || h.ar}</span><small>Nama huruf</small></button>
      ${l.map(([lb, t]) => html`<button type="button" onClick=${() => ucap(t)}><span dir="rtl">${t}</span><small>${lb}</small></button>`)}</div></div>`;
}

// ---------- video pengajaran per topik (tautan YouTube yang ditambahkan pengelola) ----------
// Disimpan di kalender/setelan.bukuVideo = {idTopik: [{id, url, judul, oleh, ts}]}. Video baru dimuat saat diketuk (youtube-nocookie).
export const idYoutube = u => { const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i.exec(u || ""); return m ? m[1] : null; };
export function KotakVideo({ v }) {
  const [main, setMain] = useState(false), id = idYoutube(v.url);
  if (!id) return null;
  return html`<div class="tjv">
    ${main ? html`<iframe src=${`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`} title=${v.judul || "Video"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
      : html`<button type="button" class="tjv-sampul" onClick=${() => setMain(true)} aria-label=${"Putar video " + (v.judul || "")}>
          <img src=${`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" /><i class="tjv-play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></i></button>`}
    ${v.judul ? html`<p class="tjv-j">${v.judul}</p>` : null}</div>`;
}

const PENGELOLA = ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum"];
const bolehKelola = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && (m.roles || []).some(r => PENGELOLA.includes(r)); };
const setelan = () => (S.data.kalender || {}).setelan || {};
export const videoTopik = tema => ((setelan().bukuVideo || {})[tema] || []);
export function VideoDaftar({ tema, judul = "Video pengajaran" }) {
  const [baru, setBaru] = useState(null), l = videoTopik(tema), kelola = bolehKelola();
  if (!l.length && !kelola) return null;
  const simpan = async () => {
    const url = (baru.url || "").trim(); if (!idYoutube(url)) return toast("Tempel tautan YouTube yang benar (youtube.com/watch?v=… atau youtu.be/…).", "err");
    const semua = { ...(setelan().bukuVideo || {}) }; semua[tema] = [...(semua[tema] || []), { id: uid("vd"), url, judul: (baru.judul || "").trim().slice(0, 100), oleh: me().id, ts: Date.now() }];
    if (await put("kalender", "setelan", { ...setelan(), bukuVideo: semua })) { setBaru(null); toast("Video ditambahkan"); }
  };
  const hapus = async v => { const semua = { ...(setelan().bukuVideo || {}) }; semua[tema] = (semua[tema] || []).filter(x => x.id !== v.id); if (await put("kalender", "setelan", { ...setelan(), bukuVideo: semua })) toast("Video dihapus"); };
  return html`<section class="tjv-daftar"><p class="bt-label">${judul}</p>
    ${l.map(v => html`<div class="tjv-item" key=${v.id}><${KotakVideo} v=${v} />${kelola ? html`<button type="button" class="tjv-hapus" onClick=${() => hapus(v)}><${Icon} n="trash" s=${15} />Hapus</button>` : null}</div>`)}
    ${kelola ? html`<button type="button" class="bp-tambah" onClick=${() => setBaru({ url: "", judul: "" })}><${Icon} n="plus" s=${16} w=${2.6} />Tambah video YouTube</button>` : null}
    <${Sheet} open=${!!baru} title="Tambah video" onClose=${() => setBaru(null)}>${baru ? html`<div class="bp-baru">
      <${Field} label="Tautan YouTube"><input class="in" value=${baru.url} placeholder="https://youtu.be/…" onInput=${e => setBaru({ ...baru, url: e.target.value })} /></${Field}>
      <${Field} label="Judul (boleh kosong)"><input class="in" value=${baru.judul} maxlength="100" onInput=${e => setBaru({ ...baru, judul: e.target.value })} /></${Field}>
      <${Btn} icon="plus" onClick=${simpan}>Simpan</${Btn}>
      <p class="small muted">Saran: rekam ustadz pondok mencontohkan bacaan, unggah ke YouTube (boleh "Tidak publik"), lalu tempel tautannya di sini.</p></div>` : null}</${Sheet}>
  </section>`;
}
