// Kabar Pondok — kabar resmi & momen positif untuk semua akun, gaya portal berita yang ramah:
// Barakallah (suka), komentar, bagikan. Sumber kabar tetap di koleksi asalnya (setoran, pengumuman, profil);
// reaksi di mk_kabarReaksi (id = <idKabar>__<pelaku>), komentar di mk_kabarKomen.
// Pelaku: staf = id staf, wali = "w_<idSantri>". Admin & Mudir boleh menyematkan / menghapus komentar siapa pun.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm, Empty } from "./ui.js";
import { S, all, get, put, del, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me, FotoAv, fotoUser, fotoSantri } from "./common.js";
import { ymdWib } from "./waktu.js";
import { APP_LOGO } from "./logo_app.js";

const amanUrl = v => { const u = String(v || "").trim(); return u.startsWith("https://") ? u : ""; };
const tglKabar = ms => ymdWib(ms);
const fotoAnggota = (kind, id) => (kind === "santri" ? fotoSantri(id) : fotoUser({ kind: "staff", id }));
// Kabar percobaan sebelum tanggal ini tidak ditampilkan (data sumber tidak dihapus)
const MULAI = new Date("2026-11-29T13:00:00+07:00").getTime();

// ---------------- daftar kabar (dihitung dari data, disimpan sementara per versi data) ----------------
let _cache = { v: -1, t: "", l: [] };
export function kabarItems() {
  const T = L.today();
  if (_cache.v === S.ver && _cache.t === T) return _cache.l;
  const items = [], santri = L.santriList(), byId = new Map(santri.map(x => [x.id, x])), halaqah = id => ((L.HALAQAH || []).find(x => x.id === id) || {}).nama || "Belum tercatat";
  const waktuDari = r => Number(r.ts) || new Date((r.tanggal || T) + "T12:00:00+07:00").getTime();
  all("setoran").forEach(r => {
    const s = byId.get(r.santri); if (!s || r.lulus !== true) return;
    const dasar = { foto: fotoAnggota("santri", s.id), sid: s.id, nama: s.nama, ayah: s.ayah || "", kelas: s.kelas || "—", asrama: L.asramaAman(s.asrama).nama, halaqah: halaqah(s.halaqah), totalHafalan: L.fmtJumlah(L.hafalan(s)), waktu: waktuDari(r) };
    if (r.jenis === "tasmi") items.push({ ...dasar, id: "tasmi-" + r.id, tipe: "tasmi", label: "Tasmi' lulus", rubrik: "Prestasi Tahfidz",
      judul: `MasyaAllah! ${s.nama} lulus Tasmi' Juz ${r.juz || "—"}`,
      isi: `${s.nama} (kelas ${s.kelas}, Asrama ${dasar.asrama}) telah menyelesaikan Tasmi' Juz ${r.juz || "—"} dan dinyatakan lulus${r.nilai != null ? ` dengan nilai ${r.nilai}` : ""}. Mari ikut mendoakan agar Allah menjaga hafalannya dan memudahkan langkah berikutnya.`,
      juz: r.juz || "—", penguji: r.penguji || "Belum tercatat", nilai: r.nilai, catatan: r.catatan || "", poster: amanUrl(r.poster || r.lampiran) });
    else if (r.jenis === "ziyadah" && r.juz && Number(r.sesudah) >= L.juzLines(r.juz) && Number(r.sebelum) < L.juzLines(r.juz)) items.push({ ...dasar, id: "khatam-" + r.id, tipe: "khatam", label: "Selesai juz", rubrik: "Prestasi Tahfidz",
      judul: `Alhamdulillah! ${s.nama} menyelesaikan hafalan Juz ${r.juz}`,
      isi: `${s.nama} telah menuntaskan seluruh hafalan Juz ${r.juz}. Semoga Allah memudahkan untuk menjaga hafalannya dan melanjutkan ke Tasmi'.`, juz: r.juz });
  });
  const milad = (a, kind, tgl) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || tgl.slice(5, 10) !== T.slice(5, 10)) return;
    items.push({ id: `milad-${kind}-${a.id}-${T}`, tipe: "milad", label: "Milad hari ini", rubrik: "Keluarga Besar", nama: a.nama, foto: fotoAnggota(kind, a.id), sid: kind === "santri" ? a.id : null,
      judul: `Hari ini milad ${a.nama}`, isi: `Keluarga besar Al Muawanah bersyukur atas bertambahnya usia ${a.nama}. Semoga Allah memberi umur yang berkah, kesehatan, dan istiqamah dalam kebaikan.`,
      detail: kind === "santri" ? `Santri kelas ${a.kelas}` : "Ustadz/staf Al Muawanah", kelas: kind === "santri" ? a.kelas : "", asrama: kind === "santri" ? L.asramaAman(a.asrama).nama : "", waktu: new Date(T + "T06:00:00+07:00").getTime() });
  };
  santri.forEach(s => { const lh = L.lahirSantri(s); if (!lh.contoh) milad(s, "santri", lh.tgl); });
  L.staffAktif().filter(g => g.id !== "admin" && !(L.akunOv(g.username) || {}).nonaktif).forEach(g => milad(g, "staff", String((get("profil", g.id) || {}).tglLahir || g.tglLahir || g.lahir || "")));
  all("pengumuman").filter(p => p.judul && !p.hapus).forEach(p => {
    const tipe = ["resmi", "kegiatan", "pengingat"].includes(p.kategori) ? p.kategori : "pengumuman";
    items.push({ id: "peng-" + p.id, tipe, label: { resmi: "Informasi resmi", pengumuman: "Pengumuman", kegiatan: "Kegiatan", pengingat: "Pengingat" }[tipe], rubrik: "Informasi Pondok",
      judul: p.judul, nama: "Kampung Qur'an Al Muawanah", isi: p.isi || "", waktu: Number(p.ts) || 0, poster: amanUrl(p.poster || p.lampiran), link: amanUrl(p.link), pengumuman: true });
  });
  if (L.parseYmd(T).getDay() === 5) items.push({ id: "kahfi-" + T, tipe: "pengingat", label: "Pengingat Jumat", rubrik: "Pengingat Ibadah", nama: "Pengingat ibadah",
    judul: "Jumat berkah: jangan lupa membaca Surah Al-Kahfi", isi: "Hari Jumat adalah kesempatan memperbanyak amal saleh. Luangkan waktu membaca Surah Al-Kahfi dan perbanyak shalawat kepada Nabi Muhammad ﷺ.", waktu: new Date(T + "T05:00:00+07:00").getTime() });
  const l = items.filter(x => Number(x.waktu) >= MULAI).sort((a, b) => b.waktu - a.waktu);
  _cache = { v: S.ver, t: T, l }; return l;
}
export const KATEGORI = [["semua", "Semua"], ["tasmi", "Tasmi'"], ["khatam", "Selesai Juz"], ["milad", "Milad"], ["resmi", "Resmi"], ["pengumuman", "Pengumuman"], ["kegiatan", "Kegiatan"], ["pengingat", "Pengingat"]];

// ---------------- pelaku, reaksi, komentar ----------------
export const pelaku = () => { const u = nav.user; return !u ? "" : u.kind === "wali" ? "w_" + u.id : u.id; };
const PERAN = [["yayasan", "Yayasan"], ["mudir", "Mudir"], ["wadir_tahfidz", "Wadir"], ["wadir_kurikulum", "Wadir"], ["wadir_kesantrian", "Wadir"], ["admin", "Admin"]];
export function infoPelaku(o) {
  if (String(o).startsWith("w_")) { const s = L.santriById(o.slice(2)); return { nama: "Wali " + (s ? s.panggilan || s.nama.split(" ")[0] : "santri"), peran: "Wali", foto: s ? fotoSantri(s.id) : null, wali: true }; }
  const st = L.staffById(o); const r = st ? (PERAN.find(([k]) => st.roles.includes(k)) || [0, "Ustadz"])[1] : "Ustadz";
  return { nama: st ? st.pendek || st.nama : "Pengguna", peran: r, foto: fotoUser({ kind: "staff", id: o }) };
}
const moderator = () => { const m = me(); return !!m && m.roles.some(r => r === "admin" || r === "mudir"); };
export const reaksiKabar = id => all("kabarReaksi").filter(r => r.kabar === id).sort((a, b) => (b.ts || 0) - (a.ts || 0));
export const komenKabar = id => all("kabarKomen").filter(c => c.kabar === id).sort((a, b) => (b.sematkan ? 1 : 0) - (a.sematkan ? 1 : 0) || (a.ts || 0) - (b.ts || 0));
export async function toggleBarakallah(id, paksa) {
  const p = pelaku(); if (!p) return;
  const k = id + "__" + p, ada = !!get("kabarReaksi", k);
  if (ada && paksa) return; // ketuk dua kali poster hanya menambah
  if (ada) await del("kabarReaksi", k); else await put("kabarReaksi", k, { kabar: id, oleh: p, ts: Date.now() });
}
const TAUTAN = /(https?:\/\/|www\.|\.(com|id|net|org|co|xyz|ly|me)\b)/i;
export async function kirimKomen(id, teks) {
  const t = String(teks || "").replace(/\s+/g, " ").trim();
  if (!t) return false;
  if (t.length > 300) { toast("Komentar maksimal 300 huruf.", "err"); return false; }
  if (TAUTAN.test(t)) { toast("Komentar tidak boleh berisi tautan.", "err"); return false; }
  return put("kabarKomen", uid("k"), { kabar: id, oleh: pelaku(), teks: t, ts: Date.now() });
}

// ---------------- poster (sementara; desain poster baru menyusul) ----------------
export function Poster({ x, kecil }) {
  if (x.poster) return html`<img class="kp-poster" src=${x.poster} alt=${"Poster " + x.judul} loading="lazy" />`;
  return html`<div class=${"kp-art-poster " + x.tipe + (kecil ? " compact" : "")}>
    <span class="kp-art-orn" aria-hidden="true"></span>
    ${x.tipe === "tasmi" && !kecil ? html`<span class="kp-art-brand-row"><span>YAYASAN WAKAF<b>HARTATI SUYOKO</b></span><span>KAMPUNG QUR'AN<b>AL MU'AWANAH</b></span></span>` : !kecil ? html`<span class="kp-art-brand">KAMPUNG QUR'AN <b>AL MU'AWANAH</b></span>` : null}
    ${x.tipe === "tasmi" ? html`<span class="kp-art-arabic">الحمد لله رب العالمين</span>` : null}
    ${x.foto ? html`<${FotoAv} src=${x.foto} nama=${x.nama} size=${kecil ? 76 : 184} cls="kp-art-avatar" />` : html`<span class="kp-art-mark"><${Icon} n=${x.tipe === "milad" ? "gift" : x.tipe === "pengingat" ? "moon" : x.pengumuman ? "megaphone" : "award"} s=${kecil ? 25 : 42} /></span>`}
    <b class="kp-art-name">${x.tipe === "pengingat" ? "Kampung Qur'an Al Muawanah" : x.nama || "Keluarga Besar Al Muawanah"}</b>
    <strong>${x.tipe === "tasmi" ? "SELAMAT TASMI'" : x.tipe === "khatam" ? "JUZ SELESAI" : x.tipe === "milad" ? "SELAMAT MILAD" : x.tipe === "pengingat" ? "JUMAT BERKAH" : "KABAR PONDOK"}</strong>
    <span class="kp-art-sub">${x.tipe === "tasmi" || x.tipe === "khatam" ? "JUZ " + x.juz : x.tipe === "milad" ? "Barakallah fii umrik" : x.tipe === "pengingat" ? "Surah Al-Kahfi" : x.judul}</span>
  </div>`;
}

// ---------------- bagikan ----------------
const tautanKabar = id => location.origin + location.pathname + "#buka=" + encodeURIComponent(JSON.stringify({ s: "kabar", p: { id } }));
const teksBagi = x => `${x.judul}\n\n${x.isi}\n\n— Kabar Pondok · Kampung Qur'an Al Muawanah\n${tautanKabar(x.id)}`;
export function BagikanSheet({ x, onClose }) {
  if (!x) return null;
  const wa = () => { window.open("https://wa.me/?text=" + encodeURIComponent(teksBagi(x)), "_blank", "noopener"); onClose(); };
  const salin = async () => { try { await navigator.clipboard.writeText(teksBagi(x)); toast("Teks kabar disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } onClose(); };
  const lain = async () => { try { await navigator.share({ title: x.judul, text: teksBagi(x) }); } catch (e) { } onClose(); };
  return html`<${Sheet} open=${true} title="Bagikan kabar" onClose=${onClose}>
    <div class="kb-share">
      <button type="button" onClick=${wa}><span style="background:#25D366"><${Icon} n="chat" s=${24} /></span>WhatsApp</button>
      ${navigator.share ? html`<button type="button" onClick=${lain}><span style="background:linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)"><${Icon} n="share" s=${24} /></span>Aplikasi lain</button>` : null}
      <button type="button" onClick=${salin}><span style="background:#5E7266"><${Icon} n="copy" s=${24} /></span>Salin teks</button>
    </div>
    <p class="small" style="margin:6px 4px 0">Tautan hanya bisa dibuka oleh akun MuawanahQu yang sudah masuk.</p></${Sheet}>`;
}

// ---------------- baris aksi (Barakallah · Komentar · Bagikan) ----------------
function Aksi({ x, onKomen, onBagi, besar }) {
  const r = reaksiKabar(x.id), saya = r.some(y => y.oleh === pelaku()), nk = komenKabar(x.id).length;
  const [pop, setPop] = useState(false);
  const suka = async e => { e.stopPropagation(); if (!saya) { setPop(true); setTimeout(() => setPop(false), 500); } await toggleBarakallah(x.id); };
  return html`<div class=${"kb-aksi" + (besar ? " besar" : "")}>
    <button type="button" class=${"kb-btn" + (saya ? " on" : "") + (pop ? " pop" : "")} aria-pressed=${saya} onClick=${suka}><${Icon} n="heart" s=${20} w=${2.2} /><span>Barakallah</span>${r.length ? html`<b>${r.length}</b>` : null}</button>
    <button type="button" class="kb-btn" onClick=${e => { e.stopPropagation(); onKomen(); }}><${Icon} n="chat" s=${20} w=${2.2} /><span>Komentar</span>${nk ? html`<b>${nk}</b>` : null}</button>
    <button type="button" class="kb-btn" onClick=${e => { e.stopPropagation(); onBagi(); }}><${Icon} n="share" s=${20} w=${2.2} /><span>Bagikan</span></button>
  </div>`;
}
function TeksSuka({ id, onLihat }) {
  const r = reaksiKabar(id); if (!r.length) return null;
  const saya = r.find(y => y.oleh === pelaku()), lain = r.filter(y => y !== saya), nama = [saya ? "Anda" : null, ...lain.slice(0, saya ? 1 : 2).map(y => infoPelaku(y.oleh).nama)].filter(Boolean);
  const sisa = r.length - nama.length;
  return html`<button type="button" class="kb-suka" onClick=${onLihat}><span class="kb-suka-ic"><${Icon} n="heart" s=${12} w=${3} /></span>Barakallah dari <b>${nama.join(", ")}</b>${sisa > 0 ? html` dan <b>${sisa} lainnya</b>` : null}</button>`;
}
function DaftarSuka({ id, onClose }) {
  const r = reaksiKabar(id);
  return html`<${Sheet} open=${true} title=${`Barakallah · ${r.length}`} onClose=${onClose}>
    <div class="kb-likers">${r.map(y => { const p = infoPelaku(y.oleh); return html`<div class="kb-liker"><${FotoAv} src=${p.foto} nama=${p.nama} size=${40} /><span><b>${p.nama}</b><small>${p.peran}</small></span><${Icon} n="heart" s=${16} c="#E0245E" /></div>`; })}</div></${Sheet}>`;
}

// ---------------- kartu di Beranda (lebar, geser ke samping) ----------------
function KartuBeranda({ x }) {
  const r = reaksiKabar(x.id).length, k = komenKabar(x.id).length;
  return html`<button type="button" class="kb-card" onClick=${() => nav.go("kabar", { id: x.id })} aria-label=${x.judul}>
    <div class=${"kb-card-media kp-media " + x.tipe}><${Poster} x=${x} kecil=${true} /><span class="kb-chip">${x.label}</span></div>
    <div class="kb-card-body"><small>${x.rubrik} · ${waktuRelatif(x.waktu)}</small><b>${x.judul}</b>
      <span class="kb-card-foot"><span><${Icon} n="heart" s=${15} w=${2.4} /> ${r}</span><span><${Icon} n="chat" s=${15} w=${2.4} /> ${k}</span><em>Baca <${Icon} n="right" s=${13} w=${2.6} /></em></span></div>
  </button>`;
}
export function waktuRelatif(ms) {
  const d = (L.kini() - ms) / 60e3; if (d < 1) return "baru saja"; if (d < 60) return Math.floor(d) + " menit lalu"; if (d < 1440) return Math.floor(d / 60) + " jam lalu";
  const h = Math.round((L.parseYmd(L.today()) - L.parseYmd(tglKabar(ms))) / 864e5); return h === 1 ? "kemarin" : h < 7 ? h + " hari lalu" : L.fmtTgl(tglKabar(ms));
}
const Kategori = ({ items, aktif, onPilih }) => html`<div class="kp-filter-track" role="group" aria-label="Pilih kategori kabar">
  ${KATEGORI.map(([k, lab]) => { const n = k === "semua" ? items.length : items.filter(x => x.tipe === k).length; return k === "semua" || n ? html`<button type="button" class=${"kp-filter" + (aktif === k ? " active" : "")} aria-pressed=${aktif === k} onClick=${() => onPilih(k)}>${lab}<span>${n}</span></button>` : null; })}</div>`;
export function KabarPondok() {
  const [kat, setKat] = useState("semua"), semua = kabarItems(), batas = L.kini() - 7 * 864e5;
  const tampil = (kat === "semua" ? semua : semua.filter(x => x.tipe === kat)).filter(x => !["tasmi", "khatam"].includes(x.tipe) || x.waktu >= batas).slice(0, 8);
  return html`<section class="kp-section kb-sec" aria-label="Kabar Pondok">
    <header class="kp-heading"><div><small>KELUARGA BESAR AL MUAWANAH</small><h2>Kabar Pondok</h2></div>
      <button type="button" class="kp-all-btn" onClick=${() => nav.go("kabarSemua", { kat })}>Lihat semua <${Icon} n="right" s=${15} /></button></header>
    <${Kategori} items=${semua} aktif=${kat} onPilih=${setKat} />
    ${tampil.length ? html`<div class="kp-track kb-track" aria-label="Geser untuk kabar lainnya">${tampil.map(x => html`<${KartuBeranda} key=${x.id} x=${x} />`)}</div>`
      : html`<div class="kp-empty"><span><${Icon} n="megaphone" s=${24} /></span><b>Belum ada kabar terbaru</b><small>Kabar tasmi', selesai juz, milad, dan pengumuman tampil di sini.</small></div>`}
  </section>`;
}

// ---------------- daftar semua kabar (gulir ke bawah) ----------------
export function KabarSemua({ kat: awal = "semua" }) {
  useApp();
  const [kat, setKat] = useState(awal), [n, setN] = useState(15), [bagi, setBagi] = useState(null), semua = kabarItems();
  const l = kat === "semua" ? semua : semua.filter(x => x.tipe === kat);
  return html`<div class="kb-page">
    <header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b><span class="kb-ib"></span></header>
    <div class="kb-feed-filter"><${Kategori} items=${semua} aktif=${kat} onPilih=${k => { setKat(k); setN(15); }} /></div>
    <div class="kb-feed">${l.length ? l.slice(0, n).map(x => html`<article key=${x.id} class="kb-post" onClick=${() => nav.go("kabar", { id: x.id })}>
        <header class="kb-src"><span class="kb-logo"><img src=${APP_LOGO} alt="" /></span><span><b>Kampung Qur'an Al Muawanah <i class="kb-cek">✓</i></b><small>${x.rubrik} · ${waktuRelatif(x.waktu)}</small></span></header>
        <h3>${x.judul}</h3>
        <div class=${"kb-post-media kp-media " + x.tipe}><${Poster} x=${x} /></div>
        <p class="kb-ringkas">${x.isi}</p>
        <${TeksSuka} id=${x.id} onLihat=${e => { e && e.stopPropagation && e.stopPropagation(); nav.go("kabar", { id: x.id }); }} />
        <${Aksi} x=${x} onKomen=${() => nav.go("kabar", { id: x.id, komen: true })} onBagi=${() => setBagi(x)} />
      </article>`) : html`<${Empty} t="Belum ada kabar pada kategori ini." icon="megaphone" />`}
      ${l.length > n ? html`<button type="button" class="kb-more" onClick=${() => setN(n + 15)}>Muat kabar sebelumnya</button>` : null}</div>
    <${BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
  </div>`;
}

// ---------------- baca satu kabar ----------------
const EMOJI = ["🤲", "💚", "🌟", "👏", "📖", "🎉"];
export function KabarBaca({ id, komen }) {
  useApp();
  const x = kabarItems().find(k => k.id === id);
  const [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false), [bagi, setBagi] = useState(false), [suka, setSuka] = useState(false), [hapus, setHapus] = useState(null), [hati, setHati] = useState(false);
  const komRef = useRef(null), inRef = useRef(null), ketuk = useRef(0);
  useEffect(() => { if (komen && komRef.current) setTimeout(() => { komRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); inRef.current && inRef.current.focus(); }, 350); }, []);
  if (!x) return html`<div class="kb-page"><header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b><span class="kb-ib"></span></header>
    <div class="wrap"><${Empty} t="Kabar ini sudah tidak tersedia." icon="megaphone" /></div></div>`;
  const km = komenKabar(id), mod = moderator(), saya = pelaku(), sayaInfo = infoPelaku(saya);
  const ketukPoster = () => { const t = Date.now(); if (t - ketuk.current < 320) { setHati(true); setTimeout(() => setHati(false), 800); toggleBarakallah(id, true); ketuk.current = 0; } else ketuk.current = t; };
  const kirimKu = async () => { if (kirim) return; setKirim(true); if (await kirimKomen(id, teks)) setTeks(""); setKirim(false); };
  const sematkan = c => put("kabarKomen", c.id, { ...c, sematkan: !c.sematkan, id: undefined });
  const fakta = [["Nama santri", x.nama], ["Bin", x.ayah], ["Kelas", x.kelas], ["Asrama", x.asrama], ["Halaqah", x.halaqah], [x.tipe === "tasmi" ? "Tasmi' juz" : "Juz yang diselesaikan", x.juz ? "Juz " + x.juz : ""], ["Total hafalan", x.totalHafalan], ["Penguji", x.penguji], ["Nilai", x.nilai != null ? String(x.nilai) : ""]].filter(([, v]) => v && v !== "—");
  return html`<div class="kb-page kb-baca">
    <header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b>
      <button type="button" class="kb-ib" aria-label="Bagikan" onClick=${() => setBagi(true)}><${Icon} n="share" s=${22} /></button></header>
    <article class="kb-art">
      <p class="kb-meta"><b>${x.rubrik}</b> · ${L.fmtMasehi(tglKabar(x.waktu))}${x.tipe !== "milad" && x.tipe !== "pengingat" ? " · " + L.fmtJam(x.waktu) + " WIB" : ""}</p>
      <h1>${x.judul}</h1>
      <div class="kb-src"><span class="kb-logo"><img src=${APP_LOGO} alt="" /></span><span><b>Kampung Qur'an Al Muawanah <i class="kb-cek">✓</i></b><small>${waktuRelatif(x.waktu)}</small></span></div>
      <div class=${"kb-hero kp-article-hero " + x.tipe} onClick=${ketukPoster}><${Poster} x=${x} />${hati ? html`<span class="kb-hati" aria-hidden="true"><${Icon} n="heart" s=${96} w=${1.5} /></span>` : null}</div>
      <p class="kb-tip">Ketuk dua kali poster untuk memberi Barakallah</p>
      <${Aksi} x=${x} besar=${true} onKomen=${() => { komRef.current && komRef.current.scrollIntoView({ behavior: "smooth" }); setTimeout(() => inRef.current && inRef.current.focus(), 400); }} onBagi=${() => setBagi(true)} />
      <${TeksSuka} id=${id} onLihat=${() => setSuka(true)} />
      <div class="kb-isi">
        ${String(x.isi || "").split(/\n+/).filter(Boolean).map(p => html`<p>${p}</p>`)}
        ${(x.tipe === "tasmi" || x.tipe === "khatam") && fakta.length ? html`<h2>Rincian capaian</h2><dl class="kb-fakta">${fakta.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : null}
        ${x.catatan ? html`<h2>Catatan penguji</h2><p>${x.catatan}</p>` : null}
        ${x.tipe === "tasmi" || x.tipe === "khatam" ? html`<p class="kp-prayer">بَارَكَ اللّٰهُ فِيْ حِفْظِهِ وَزَادَهُ عِلْمًا وَعَمَلًا</p>` : x.tipe === "milad" ? html`<p class="kp-prayer">بَارَكَ اللّٰهُ فِيْ عُمُرِكَ</p>` : null}
        ${x.link ? html`<a class="kp-link" href=${x.link} target="_blank" rel="noopener noreferrer">Buka tautan informasi <${Icon} n="external" s=${16} /></a>` : null}
        ${x.sid && nav.user && nav.user.kind === "staff" ? html`<button type="button" class="kp-link" onClick=${() => nav.go("profilAkun", { jenis: "santri", id: x.sid })}>Lihat profil santri <${Icon} n="right" s=${16} /></button>` : null}
      </div>
    </article>
    <section class="kb-komen" ref=${komRef} aria-label="Komentar">
      <h2>Komentar <span>${km.length}</span></h2>
      ${km.length ? km.map(c => { const p = infoPelaku(c.oleh), milik = c.oleh === saya; return html`<div key=${c.id} class=${"kb-c" + (c.sematkan ? " pin" : "")}>
          <${FotoAv} src=${p.foto} nama=${p.nama} size=${38} />
          <div class="kb-c-isi"><div class="kb-c-bubble"><b>${p.nama}</b><span class=${"kb-peran " + (p.wali ? "wali" : p.peran === "Ustadz" ? "" : "pim")}>${p.peran}</span><p>${c.teks}</p></div>
            <small>${waktuRelatif(c.ts)}${c.sematkan ? " · disematkan" : ""}
              ${mod ? html`<button type="button" onClick=${() => sematkan(c)}>${c.sematkan ? "Lepas sematan" : "Sematkan"}</button>` : null}
              ${milik || mod ? html`<button type="button" class="hapus" onClick=${() => setHapus(c)}>Hapus</button>` : null}</small></div></div>`; })
        : html`<p class="kb-kosong">Belum ada komentar. Jadilah yang pertama mendoakan 🤲</p>`}
    </section>
    <div class="kb-tulis">
      <div class="kb-emoji">${EMOJI.map(e => html`<button type="button" aria-label=${"Tambah " + e} onClick=${() => { setTeks((teks + " " + e).trim()); inRef.current && inRef.current.focus(); }}>${e}</button>`)}</div>
      <div class="kb-tulis-row"><${FotoAv} src=${sayaInfo.foto} nama=${sayaInfo.nama} size=${34} />
        <textarea ref=${inRef} rows="1" maxlength="300" placeholder="Tulis ucapan atau doa…" value=${teks} onInput=${e => { setTeks(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(110, e.target.scrollHeight) + "px"; }}></textarea>
        <button type="button" class="kb-kirim" disabled=${!teks.trim() || kirim} onClick=${kirimKu}>Kirim</button></div>
      ${teks.length > 240 ? html`<small class="kb-sisa">${300 - teks.length} huruf lagi</small>` : null}
    </div>
    ${bagi ? html`<${BagikanSheet} x=${x} onClose=${() => setBagi(false)} />` : null}
    ${suka ? html`<${DaftarSuka} id=${id} onClose=${() => setSuka(false)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus komentar ini?" text=${hapus ? `"${hapus.teks.slice(0, 80)}"` : ""} yes="Hapus" onYes=${async () => { const c = hapus; setHapus(null); await del("kabarKomen", c.id); toast("Komentar dihapus"); }} onNo=${() => setHapus(null)} />
  </div>`;
}
