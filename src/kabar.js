// Kabar Pondok — kabar resmi & momen positif untuk semua akun, gaya portal berita yang ramah:
// Barakallah (suka), komentar, bagikan. Sumber kabar tetap di koleksi asalnya (setoran, pengumuman, profil);
// reaksi di mk_kabarReaksi (id = <idKabar>__<pelaku>), komentar di mk_kabarKomen.
// Pelaku: staf = id staf, wali = "w_<idSantri>". Admin & Mudir boleh menyematkan / menghapus komentar siapa pun.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm, Empty, Field, Btn, Kerangka, TahanKembali } from "./ui.js";
import { S, all, get, put, del, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me, FotoAv, fotoUser, fotoSantri } from "./common.js";
import { ymdWib } from "./waktu.js";
import { APP_LOGO } from "./logo_app.js";
import { PosterSvg, posterJPG, doaMilad } from "./poster.js";
import { jadwalMenit, LOKASI_PONDOK } from "./sholat.js";
import * as SE from "./story_edit.js";
import { tolakKasar, tampilIsi, LaporSheet, sembunyikanAkun, akunSembunyi, pengurusKabar } from "./lapor_isi.js";
import { unggahBerkas, hapusBerkas, diStorage } from "./cloud.js";
import { potongVideo, kecilkanVideo } from "./potong_video.js";
import { PilihanPotong, pengambilBingkai } from "./pilih_potong.js";

const amanUrl = v => { const u = String(v || "").trim(); return u.startsWith("https://") ? u : ""; };
const tglKabar = ms => ymdWib(ms);
const fotoAnggota = (kind, id) => (kind === "santri" ? fotoSantri(id) : fotoUser({ kind: "staff", id }));
// foto poster setengah badan tanpa latar (dibuat saat unggah, src/potong.js)
const badanAnggota = (kind, id) => { const p = get("profil", kind === "santri" ? "s_" + id : id) || {}; return p.fotoBadan && p.fotoMasker ? { fotoBadan: p.fotoBadan, fotoMasker: p.fotoMasker } : {}; };
// Kabar percobaan sebelum tanggal ini tidak ditampilkan (data sumber tidak dihapus)
const MULAI = new Date("2026-10-01T00:00:00+07:00").getTime(); // v6.46 (keputusan pengguna): kabar mulai 1 Oktober 2026
// Masa simpan (v5.75, keputusan pengguna): SEMUA posting kabar tampil 2,5 tahun (913 hari), terbaru paling atas; setelah itu tidak tampil lagi (Barakallah, komentar & album dihapus server)
export const HARI_SIMPAN = 913;

// ---------------- daftar kabar (dihitung dari data, disimpan sementara per versi data) ----------------
let _cache = { v: -1, t: "", l: [] };
const kembar = new Map(); // id posting kembar → id posting yang tampil (tautan/notifikasi lama tetap sampai)
// v5.74: Al-Kahfi tampil Kamis 18.00 – Jum'at 23.59; dzikir pagi 10 menit sebelum Shubuh – 09.00, petang 10 menit sebelum Ashar – Maghrib
function waktuPengingat() {
  const T = L.today(), jm = jadwalMenit(T, LOKASI_PONDOK), w = L.wib(), mnt = w.j * 60 + w.mn, hr = L.hariDari(T);
  const kahfi = hr === 5 || (hr === 4 && mnt >= 18 * 60), dzPagi = mnt >= jm.Subuh - 10 && mnt < 9 * 60, dzPetang = mnt >= jm.Ashar - 10 && mnt < jm.Maghrib;
  return { T, jm, mnt, hr, kahfi, dzPagi, dzPetang, slot: T + (kahfi ? "k" : "") + (dzPagi ? "p" : "") + (dzPetang ? "s" : "") };
}
try { if (typeof self !== "undefined" && self.__MQ_EMU) self.__mqKabar = () => kabarItems(); } catch (e) { } // uji emulator saja
export const slotPengingat = () => waktuPengingat().slot;
// akun wali tidak mengunduh setoran harian santri lain (v28.7), jadi jumlah hafalan santri lain tidak ditulis daripada keliru
const milikKu = sid => { const m = nav.user; return !m || m.kind !== "wali" || m.id === sid; };
export function kabarItems() {
  const { T, jm, hr, kahfi, dzPagi, dzPetang, slot } = waktuPengingat();
  if (_cache.v === S.ver && _cache.t === slot) return _cache.l;
  const items = [], santri = L.santriList(), byId = new Map(santri.map(x => [x.id, x])), halaqah = id => ((L.HALAQAH || []).find(x => x.id === id) || {}).nama || "Belum tercatat";
  const waktuDari = r => Number(r.ts) || new Date((r.tanggal || T) + "T12:00:00+07:00").getTime();
  [...all("setoran"), ...L.prestasiLama()].forEach(r => { // v5.97: + tasmi'/selesai juz lama dari titik awal hafalan
    if (r.lulus !== true || !(r.jenis === "tasmi" || (r.jenis === "ziyadah" && r.juz && Number(r.sesudah) >= L.juzLines(r.juz) && Number(r.sebelum) < L.juzLines(r.juz)))) return; // v6.50: saring dulu (ribuan setoran)
    const s = byId.get(r.santri); if (!s) return;
    const dasar = { foto: fotoAnggota("santri", s.id), ...badanAnggota("santri", s.id), sid: s.id, nama: s.nama, ayah: s.ayah || "", kelas: s.kelas || "—", asrama: L.asramaAman(s.asrama).nama, halaqah: halaqah(s.halaqah), totalHafalan: milikKu(s.id) ? L.fmtJumlah(L.hafalan(s)) : "", waktu: waktuDari(r) };
    if (r.jenis === "tasmi") items.push({ ...dasar, id: "tasmi-" + r.id, tipe: "tasmi", label: "Tasmi' lulus", rubrik: "Prestasi Tahfidz",
      judul: `MasyaAllah! ${s.nama} lulus Tasmi' Juz ${r.juz || "—"}`,
      isi: `${s.nama} (kelas ${s.kelas}, Asrama ${dasar.asrama}) telah menyelesaikan Tasmi' Juz ${r.juz || "—"} dan dinyatakan lulus${r.nilai != null ? ` dengan nilai ${r.nilai}` : ""}. Mari ikut mendoakan agar Allah menjaga hafalannya dan memudahkan langkah berikutnya.`,
      juz: r.juz || "—", penguji: r.penguji || "Belum tercatat", nilai: r.nilai, catatan: r.catatan || "", poster: amanUrl(r.poster || r.lampiran) });
    else if (r.jenis === "ziyadah" && r.juz && Number(r.sesudah) >= L.juzLines(r.juz) && Number(r.sebelum) < L.juzLines(r.juz)) items.push({ ...dasar, id: "khatam-" + r.id, tipe: "khatam", label: "Selesai juz", rubrik: "Prestasi Tahfidz",
      judul: `Alhamdulillah! ${s.nama} menyelesaikan hafalan Juz ${r.juz}`,
      isi: `${s.nama} telah menuntaskan seluruh hafalan Juz ${r.juz}. Semoga Allah memudahkan untuk menjaga hafalannya dan melanjutkan ke Tasmi'.`, juz: r.juz });
  });
  // v8.96 satu santri satu juz = satu posting "selesai juz": ujung juz yang tercatat dua kali hanya tampil yang pertama (data setoran tidak diubah)
  const juzSatu = new Map(); kembar.clear();
  items.sort((a, b) => a.waktu - b.waktu);
  for (let i = 0; i < items.length; i++) { const x = items[i]; if (x.tipe !== "khatam") continue; const k = x.sid + "|" + x.juz; if (juzSatu.has(k)) { kembar.set(x.id, juzSatu.get(k)); items.splice(i--, 1); } else juzSatu.set(k, x.id); }
  // v6.2 (keputusan pengguna): posting milad TIDAK hilang setelah harinya — setiap milad sejak Kabar dimulai tetap tampil (masa simpan 2,5 tahun)
  // selama masih santri/ustadz aktif (santri lulus/dihapus → postingnya ikut tidak tampil). id tetap per tanggal milad agar Barakallah & komentar tidak hilang.
  const mulaiYmd = ymdWib(MULAI), batasYmd = L.addDays(T, -HARI_SIMPAN);
  const milad = (a, kind, tgl, lahirTh) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) return; const md = tgl.slice(5, 10);
    for (let y = Number(mulaiYmd.slice(0, 4)); y <= Number(T.slice(0, 4)); y++) {
      const D = `${y}-${md}`, dt = new Date(D + "T06:00:00+07:00"); if (isNaN(dt) || ymdWib(dt.getTime()) !== D || D < mulaiYmd || D > T || D < batasYmd) continue;
      const kini = D === T, umur = /^\d{4}$/.test(lahirTh || "") ? y - Number(lahirTh) : 0;
      items.push({ id: `milad-${kind}-${a.id}-${D}`, tipe: "milad", label: kini ? "Milad hari ini" : "Milad", rubrik: "Keluarga Besar", nama: a.nama, ayah: kind === "santri" ? a.ayah || "" : "", foto: fotoAnggota(kind, a.id), ...badanAnggota(kind, a.id), sid: kind === "santri" ? a.id : null,
        judul: kini ? `Hari ini milad ${a.nama}` : `Milad ${a.nama}`, isi: `Barakallahu fii umrik, ${a.nama}. ${doaMilad(kind, a.nama)}`,
        umur: kind === "santri" && umur > 0 && umur < 110 ? umur : 0, detail: kind === "santri" ? `Santri kelas ${a.kelas}` : "Ustadz/staf Al Muawanah", kelas: kind === "santri" ? a.kelas : "", asrama: kind === "santri" ? L.asramaAman(a.asrama).nama : "", waktu: dt.getTime(), tglMilad: D });
    }
  };
  const wl = nav.user && nav.user.kind === "wali" ? nav.user.id : "";
  santri.forEach(s => { const md = L.miladSantri(s); if (md) milad({ ...s }, "santri", "2000-" + md, s.lahir && (!wl || wl === s.id) ? String(s.lahir).slice(0, 4) : ""); }); // umur di poster hanya untuk santri (poster ustadz tanpa umur): dilihat staf, dan wali hanya untuk anaknya (tahun lahir bagian kata sandi wali; tidak ikut ke tamu)
  L.staffAktif().filter(g => g.id !== "admin" && !L.akunNonaktif(g)).forEach(g => { const t = String((get("profil", g.id) || {}).tglLahir || g.tglLahir || g.lahir || ""); milad(g, "staff", t, t.slice(0, 4)); });
  all("pengumuman").filter(p => p.judul && !p.hapus).forEach(p => {
    const tipe = ["resmi", "kegiatan", "pengingat"].includes(p.kategori) ? p.kategori : "pengumuman";
    items.push({ id: "peng-" + p.id, tipe, label: { resmi: "Informasi resmi", pengumuman: "Pengumuman", kegiatan: "Kegiatan", pengingat: "Pengingat" }[tipe], rubrik: "Informasi Pondok",
      judul: p.judul, nama: "Kampung Qur'an Al Muawanah", isi: p.isi || "", waktu: Number(p.ts) || 0, poster: amanUrl(p.poster || p.lampiran), link: amanUrl(p.link), pengumuman: true });
  });
  // v5.46 posting foto/album dari Admin (mk_album + mk_albumFoto)
  const fotoAlbum = {}; all("albumFoto").forEach(f => { (fotoAlbum[f.album] = fotoAlbum[f.album] || []).push(f); });
  all("album").forEach(a => { const fs = (fotoAlbum[a.id] || []).sort((x, y) => x.i - y.i).map(f => f.foto).filter(Boolean); if (!fs.length) return;
    const t = String(a.teks || "").trim(), baris1 = t.split("\n")[0].slice(0, 90);
    items.push({ id: "album-" + a.id, tipe: "album", albumId: a.id, label: "Album", rubrik: fs.length > 1 ? `Album kegiatan · ${fs.length} foto` : "Foto kegiatan", nama: "Kampung Qur'an Al Muawanah",
      judul: baris1 || "Kegiatan pondok", isi: t.slice(baris1.length).trim(), waktu: Number(a.ts) || 0, fotos: fs }); });
  // v8.97 kabar alumni (Admin, dari Data Alumni): dengan foto = posting foto, tanpa foto = poster informasi
  all("alumniKabar").forEach(a => { if (!a.judul) return;
    items.push({ id: "alumni-" + a.id, ...(a.foto ? { tipe: "album", fotos: [a.foto] } : { tipe: "kegiatan", pengumuman: true }), label: "Kabar alumni", rubrik: a.lulus ? `Alumni, lulus ${a.lulus}` : "Alumni", nama: "Kampung Qur'an Al Muawanah", judul: a.judul, isi: a.isi || "", waktu: Number(a.ts) || 0, alumniKabar: true, publik: !!a.publik }); });
  const tglLabel = L.fmtMasehi(T) + " • " + L.fmtHijriah(T), jamKe = m => new Date(T + "T" + String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0") + ":00+07:00").getTime();
  const ingat = (jenis, judul, isi, waktu) => items.push({ id: jenis + "-" + T, tipe: "pengingat", jenisPengingat: jenis, label: "Pengingat", rubrik: "Pengingat Ibadah", nama: "Pengingat ibadah", judul, isi, waktu, tglLabel });
  if (kahfi) { const J = hr === 5 ? T : L.addDays(T, 1), K = L.addDays(J, -1);
    items.push({ id: "kahfi-" + J, tipe: "pengingat", jenisPengingat: "kahfi", label: "Pengingat", rubrik: "Pengingat Ibadah", nama: "Pengingat ibadah", judul: "Jum'at berkah: jangan lupa membaca Surah Al-Kahfi",
      isi: "Luangkan waktu membaca Surah Al-Kahfi dan perbanyak shalawat kepada Rasulullah.", waktu: hr === 5 ? jamKe(jm.Subuh) : new Date(K + "T18:00:00+07:00").getTime(), tglLabel: L.fmtMasehi(J) + " • " + L.fmtHijriah(J) }); }
  if (dzPagi) ingat("dzpagi", "Waktunya dzikir pagi", "Awali hari dengan dzikir pagi Al-Ma'tsurat, dari selepas Subuh hingga waktu Dhuha.", jamKe(jm.Subuh - 10) + 1);
  if (dzPetang) ingat("dzpetang", "Waktunya dzikir petang", "Tutup hari dengan dzikir petang Al-Ma'tsurat, dari selepas Ashar hingga Maghrib.", jamKe(jm.Ashar - 10));
  items.forEach(x => { if (x.pengumuman && !x.tglLabel) x.tglLabel = L.fmtMasehi(tglKabar(x.waktu)) + " • " + L.fmtHijriah(tglKabar(x.waktu)); });
  // masa tampil: semua posting 2,5 tahun; pengingat Jum'at (Kamis 18.00–Jum'at 23.59) & dzikir (10 menit sebelum Shubuh/Ashar)
  const batas = Math.max(MULAI, L.kini() - HARI_SIMPAN * 864e5), l = items.filter(x => Number(x.waktu) >= batas).sort((a, b) => b.waktu - a.waktu);
  _cache = { v: S.ver, t: slot, l }; return l;
}

// ---------------- pelaku, reaksi, komentar ----------------
export const pelaku = () => { const u = nav.user; return !u || u.kind === "tamu" ? "" : u.kind === "wali" ? "w_" + u.id : u.id; };
const PERAN = [["yayasan", "Yayasan"], ["mudir", "Mudir"], ["wadir_tahfidz", "Wadir"], ["wadir_kurikulum", "Wadir"], ["wadir_kesantrian", "Wadir"], ["admin", "Admin"], ["server", "Akun Server"]];
export function infoPelaku(o) {
  // v5.74: wali memakai NAMA LENGKAP santri (panggilan bisa kembar) + kelas; ketuk nama/foto → lembar profil ringkas
  if (String(o).startsWith("w_")) { const s = L.santriById(o.slice(2)); return { nama: "Wali " + (s ? s.nama : "santri"), peran: s ? `Wali santri · Kelas ${s.kelas}` : "Wali santri", foto: s ? fotoSantri(s.id) : null, wali: true, santri: s || null }; }
  const st = L.staffById(o); const r = st ? (PERAN.find(([k]) => st.roles.includes(k)) || [0, "Ustadz"])[1] : "Ustadz";
  return { nama: st ? st.pendek || st.nama : "Pengguna", peran: r, foto: fotoUser({ kind: "staff", id: o }), staf: st || null };
}
export const adminKabar = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && m.roles.includes("admin"); };
async function hapusAlbum(id) { const fs = all("albumFoto").filter(f => f.album === id); for (const f of fs) { await del("albumFoto", f.id); hapusBerkas(f.foto); } await del("album", id); toast("Posting dihapus"); }
const moderator = () => { const m = me(); return !!m && m.roles.some(r => r === "server" || r === "admin" || r === "mudir"); };
export const reaksiKabar = id => all("kabarReaksi").filter(r => r.kabar === id).sort((a, b) => (b.ts || 0) - (a.ts || 0));
export const komenKabar = id => all("kabarKomen").filter(c => c.kabar === id && tampilIsi(c.id, c.oleh)).sort((a, b) => (b.sematkan ? 1 : 0) - (a.sematkan ? 1 : 0) || (a.ts || 0) - (b.ts || 0));
export async function toggleBarakallah(id, paksa) {
  const p = pelaku(); if (!p) return;
  const k = id + "__" + p, ada = !!get("kabarReaksi", k);
  if (ada && paksa) return; // ketuk dua kali poster hanya menambah
  if (ada) await del("kabarReaksi", k); else await put("kabarReaksi", k, { kabar: id, oleh: p, ts: Date.now() });
}
const TAUTAN = /(https?:\/\/|www\.|\.(com|id|net|org|co|xyz|ly|me)\b)/i;
// ❤ komentar: mk_komenSuka (id = <komen>__<pelaku>)
export const sukaKomen = cid => all("komenSuka").filter(x => x.komen === cid);
export async function toggleSukaKomen(cid) { const p = pelaku(); if (!p) return; const k = cid + "__" + p; return get("komenSuka", k) ? del("komenSuka", k) : put("komenSuka", k, { komen: cid, oleh: p, ts: Date.now() }); }
export async function kirimKomen(id, teks, balas) {
  const t = String(teks || "").replace(/\s+/g, " ").trim();
  if (!t) return false;
  if (t.length > 300) { toast("Komentar maksimal 300 huruf.", "err"); return false; }
  if (TAUTAN.test(t)) { toast("Komentar tidak boleh berisi tautan.", "err"); return false; }
  if (tolakKasar(t)) return false;
  return put("kabarKomen", uid("k"), balas ? { kabar: id, oleh: pelaku(), teks: t, ts: Date.now(), balas } : { kabar: id, oleh: pelaku(), teks: t, ts: Date.now() });
}

// ---------------- poster ----------------
// Poster unggahan Admin (tautan https) dipakai bila ada; selain itu poster otomatis (src/poster.js)
export const Poster = ({ x }) => (x.tipe === "album" ? html`<span class="al-sampul"><img src=${x.fotos[0]} alt=${x.judul} loading="lazy" />${x.fotos.length > 1 ? html`<i class="al-ikon" aria-label="Album"><${Icon} n="layers" s=${16} w=${2.4} /></i>` : null}</span>` : x.poster ? html`<img class="kp-poster poster-img" src=${x.poster} alt=${"Poster " + x.judul} loading="lazy" />` : html`<${PosterSvg} x=${x} />`);

// ---------------- bagikan ----------------
// v8.91 tautan pendek: siapa pun yang membukanya langsung sampai di posting itu (tanpa akun juga bisa)
// v8.94 posting yang sudah punya halaman sendiri (kabar-daftar.json, dibuat tools/kabar/halaman.py saat rilis) memakai alamat /kabar-<id>
// → di WhatsApp dll. yang muncul poster & judul posting itu. Yang belum punya tetap memakai tautan lama (logo aplikasi).
const HAL = { l: {}, t: 0 };
export function siapkanTautan() {
  if (HAL.t > Date.now() - 180000 || !/^https?:$/.test(location.protocol)) return; HAL.t = Date.now();
  fetch("kabar-daftar.json?cek=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(d => { if (d) HAL.l = d; else HAL.t = 0; }).catch(() => { HAL.t = 0; });
}
const tautanKabar = id => { const p = location.origin + location.pathname.replace(/[^/]*$/, ""); return HAL.l[id] ? p + "kabar-" + id : p + "#kabar=" + encodeURIComponent(id); };
const teksBagi = x => `${x.judul}\n\n${x.isi}\n\n— Kabar Pondok · Kampung Qur'an Al Muawanah\n${tautanKabar(x.id)}`;
const namaFile = x => ("poster-" + x.judul.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "kabar-pondok") + ".jpg";
// v5.45 jumlah Bagikan & Simpan: satu catatan per akun per kabar per jenis (mk_kabarAksi, id <kabar>__<pelaku>__<jenis>)
export const aksiKabar = (id, jenis) => all("kabarAksi").filter(a => a.kabar === id && a.jenis === jenis);
function catatAksi(id, jenis) { const p = pelaku(), k = id + "__" + p + "__" + jenis; if (!p || get("kabarAksi", k)) return; put("kabarAksi", k, { kabar: id, oleh: p, jenis, ts: Date.now() }); }
function hapusAksi(id, jenis) { const k = id + "__" + pelaku() + "__" + jenis; if (get("kabarAksi", k)) del("kabarAksi", k); }
const angkaPendek = v => (v >= 1000 ? (v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " rb" : String(v));
export function BagikanSheet({ x, onClose }) {
  const [sibuk, setSibuk] = useState("");
  useEffect(siapkanTautan, []);
  if (!x) return null;
  const berkas = async () => new File([x.tipe === "album" ? await (await fetch(x.fotos[0])).blob() : await posterJPG(x.id)], namaFile(x), { type: "image/jpeg" });
  const kirimPoster = async () => {
    setSibuk("kirim");
    try { const f = await berkas();
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: x.judul, text: x.judul + "\n\n— Kabar Pondok · Kampung Qur'an Al Muawanah" }); catatAksi(x.id, "bagi"); onClose(); }
      else { unduh(f); catatAksi(x.id, "bagi"); toast("Poster disimpan. Kirim lewat WhatsApp dari galeri/unduhan."); onClose(); }
    } catch (e) { if (e && e.name !== "AbortError") toast(e.message || "Poster gagal dibuat.", "err"); }
    setSibuk("");
  };
  const simpan = async () => { setSibuk("simpan"); try { unduh(await berkas()); catatAksi(x.id, "bagi"); toast("Poster disimpan ke HP (foto JPG)"); onClose(); } catch (e) { toast(e.message || "Poster gagal dibuat.", "err"); } setSibuk(""); };
  const wa = () => { catatAksi(x.id, "bagi"); window.open("https://wa.me/?text=" + encodeURIComponent(teksBagi(x)), "_blank", "noopener"); onClose(); };
  const salin = async () => { try { await navigator.clipboard.writeText(teksBagi(x)); catatAksi(x.id, "bagi"); toast("Teks kabar disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } onClose(); };
  const kirimTautan = async () => { const url = tautanKabar(x.id); try { if (navigator.share) { await navigator.share({ title: x.judul, text: x.judul, url }); onClose(); return; } } catch (e) { if (e && e.name === "AbortError") return; } salinTautan(); };
  const salinTautan = async () => { try { await navigator.clipboard.writeText(tautanKabar(x.id)); toast("Tautan disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } onClose(); };
  const B = (fn, warna, ic, t, k) => html`<button type="button" disabled=${!!sibuk} onClick=${fn}><span style=${"background:" + warna}><${Icon} n=${ic} s=${24} /></span>${sibuk === k ? "Menyiapkan…" : t}</button>`;
  return html`<${Sheet} open=${true} title="Bagikan kabar" onClose=${onClose}>
    ${!pelaku() ? html`<div class="kb-share">
      ${B(kirimTautan, "#0E6B5D", "share", "Kirim tautan", "tautan")}
      ${B(wa, "#1FA855", "chat", "WhatsApp", "wa")}
      ${B(salinTautan, "#5E7266", "copy", "Salin tautan", "salin")}
      ${B(kirimPoster, "#2E6DA4", "image", "Kirim poster", "kirim")}
      ${B(simpan, "#B58322", "download", "Unduh poster", "simpan")}
    </div>` : html`<div class="kb-share">
      ${B(kirimPoster, "#0B5D3B", "share", "Kirim poster", "kirim")}
      ${B(simpan, "#B58322", "download", "Simpan poster", "simpan")}
      ${B(wa, "#25D366", "chat", "Teks ke WA", "wa")}
      ${B(salin, "#5E7266", "copy", "Salin teks", "salin")}
    </div>`}
    <p class="small" style="margin:6px 4px 0">${!pelaku() ? "Siapa pun yang membuka tautannya langsung sampai di kabar ini, tanpa perlu akun." : "\"Kirim poster\" membuka WhatsApp, Instagram, atau aplikasi lain di HP dengan gambar poster. Tautan di teks bisa dibuka siapa saja, juga tanpa akun."}</p></${Sheet}>`;
}
export async function unduhPoster(x) { unduh(new File([x.tipe === "album" ? await (await fetch(x.fotos[0])).blob() : await posterJPG(x.id)], namaFile(x), { type: "image/jpeg" })); }
function unduh(f) { const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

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
  return html`<button type="button" class="kb-suka" onClick=${e => { e.stopPropagation(); onLihat(); }}><span class="kb-suka-ic"><${Icon} n="heart" s=${12} w=${3} /></span><span>Barakallah dari <b>${nama.join(", ")}</b>${sisa > 0 ? html` dan <b>${sisa} lainnya</b>` : null}</span></button>`;
}
function DaftarSuka({ id, onClose }) {
  const r = reaksiKabar(id);
  return html`<${Sheet} open=${true} title=${`Barakallah · ${r.length}`} onClose=${onClose}>
    <div class="kb-likers">${r.map(y => { const p = infoPelaku(y.oleh); return html`<div class="kb-liker kpf-tap" role="button" tabindex="0" onClick=${e => bukaProfil(y.oleh, e)}><${FotoAv} src=${p.foto} nama=${p.nama} size=${40} /><span><b>${p.nama}</b><small>${p.peran}</small></span><${Icon} n="heart" s=${16} c="#E0245E" /></div>`; })}</div></${Sheet}>`;
}
export function waktuRelatif(ms) {
  const d = (L.kini() - ms) / 60e3; if (d < 1) return "baru saja"; if (d < 60) return Math.floor(d) + " menit lalu"; if (d < 1440) return Math.floor(d / 60) + " jam lalu";
  const h = Math.round((L.parseYmd(L.today()) - L.parseYmd(tglKabar(ms))) / 864e5); return h === 1 ? "kemarin" : h < 7 ? h + " hari lalu" : L.fmtTgl(tglKabar(ms));
}

// ---------------- Beranda: kartu poster, geser ke samping (terbaru paling kiri) ----------------
// Beranda: kabar terbaru di paling atas, digulir ke bawah seperti Instagram
const DI_BERANDA = 5;
export function KabarPondok() {
  const l = kabarItems(), [bagi, setBagi] = useState(null), [suka, setSuka] = useState(null), [komen, setKomen] = useState(null);
  return html`<section class="kb-sec kb-sec-feed ig-di-beranda" aria-label="Kabar Pondok">
    <header class="kb-head"><h2>Kabar Pondok</h2></header>
    ${l.length ? html`<div class="ig-feed">${l.slice(0, DI_BERANDA).map(x => html`<${PostIG} key=${x.id} x=${x} onBagi=${setBagi} onSuka=${setSuka} onKomen=${setKomen} />`)}</div>
      ${l.length > DI_BERANDA ? html`<button type="button" class="kb-more kb-head-all" onClick=${() => nav.go("kabarSemua")}>Lihat kabar sebelumnya</button>` : null}`
      : html`<div class="kb-kosong-sec"><${Icon} n="megaphone" s=${22} /><span><b>Belum ada kabar</b><small>Tasmi', selesai juz, milad, dan pengumuman tampil di sini.</small></span></div>`}
    <${BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
    ${suka ? html`<${DaftarSuka} id=${suka} onClose=${() => setSuka(null)} />` : null}
    ${komen ? html`<${KomenSheet} id=${komen} onClose=${() => setKomen(null)} />` : null}
  </section>`;
}

// ---------------- semua kabar: satu linimasa, terbaru di atas (≤ 2,5 tahun) ----------------
export function KabarSemua() {
  useApp();
  const [n, setN] = useState(10), [bagi, setBagi] = useState(null), [suka, setSuka] = useState(null), [komen, setKomen] = useState(null), l = kabarItems();
  return html`<div class="kb-page">
    <header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b><span class="kb-ib"></span></header>
    <div class="ig-feed">${l.length ? l.slice(0, n).map(x => html`<${PostIG} key=${x.id} x=${x} onBagi=${setBagi} onSuka=${setSuka} onKomen=${setKomen} />`)
      : html`<div class="kb-kosong-sec"><${Icon} n="megaphone" s=${22} /><span><b>Belum ada kabar</b></span></div>`}
      ${l.length > n ? html`<button type="button" class="kb-more" onClick=${() => setN(n + 10)}>Muat kabar sebelumnya</button>` : null}</div>
    <${BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
    ${suka ? html`<${DaftarSuka} id=${suka} onClose=${() => setSuka(null)} />` : null}
    ${komen ? html`<${KomenSheet} id=${komen} onClose=${() => setKomen(null)} />` : null}
  </div>`;
}

// ---------------- baca satu kabar ----------------
const EMOJI = ["🤲", "💚", "🌟", "👏", "📖", "🎉"];
export function KabarBaca({ id: idAsal, komen }) {
  useApp();
  const semua = kabarItems(), id = kembar.get(idAsal) || idAsal, x = semua.find(k => k.id === id);
  const [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false), [bagi, setBagi] = useState(false), [suka, setSuka] = useState(false), [lapor, setLapor] = useState(null), [hapus, setHapus] = useState(null), [hati, setHati] = useState(false), [fokus, setFokus] = useState(false), [bukaBalas, setBukaBalas] = useState({});
  const komRef = useRef(null), inRef = useRef(null), ketuk = useRef(0);
  useEffect(() => { if (komen && komRef.current) setTimeout(() => { komRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); inRef.current && inRef.current.focus(); }, 350); }, []);
  if (!x) return html`<div class="kb-page"><header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b><span class="kb-ib"></span></header>
    <div class="wrap"><${Empty} t="Kabar ini sudah tidak tersedia (lebih dari 2,5 tahun)." icon="megaphone" /></div></div>`;
  const km = komenKabar(id), mod = moderator(), saya = pelaku(), sayaInfo = infoPelaku(saya);
  const ketukPoster = () => { const t = Date.now(); if (t - ketuk.current < 320) { setHati(true); setTimeout(() => setHati(false), 800); toggleBarakallah(id, true); ketuk.current = 0; } else ketuk.current = t; };
  const idKm = new Set(km.map(c => c.id)), indukKm = c => !c.balas || !idKm.has(c.balas);
  const barisKomen = (c, anak) => { const p = infoPelaku(c.oleh), milik = c.oleh === saya; return html`<div key=${c.id} class=${"kb-c" + (c.sematkan ? " pin" : "") + (anak ? " balasan" : "")}>
        <span class="kpf-tap" onClick=${e => bukaProfil(c.oleh, e)}><${FotoAv} src=${p.foto} nama=${p.nama} size=${anak ? 28 : 38} /></span>
        <div class="kb-c-isi"><div class="kb-c-bubble"><b class="kpf-tap" onClick=${e => bukaProfil(c.oleh, e)}>${p.nama}</b><span class=${"kb-peran " + (p.wali ? "wali" : p.peran === "Ustadz" ? "" : "pim")}>${p.peran}</span><p>${c.teks}</p></div>
          <small>${waktuRelatif(c.ts)}${c.sematkan ? " · disematkan" : ""}
            ${mod ? html`<button type="button" onClick=${() => sematkan(c)}>${c.sematkan ? "Lepas sematan" : "Sematkan"}</button>` : null}
            ${milik || mod ? html`<button type="button" class="hapus" onClick=${() => setHapus(c)}>Hapus</button>` : html`<button type="button" onClick=${() => setLapor(c)}>Laporkan</button>`}</small></div></div>`; }
  const kirimKu = async () => { if (kirim) return; setKirim(true); if (await kirimKomen(id, teks)) { setTeks(""); if (inRef.current) inRef.current.style.height = ""; } setKirim(false); };
  const sematkan = c => put("kabarKomen", c.id, { ...c, sematkan: !c.sematkan, id: undefined });
  const fakta = [["Nama santri", x.nama], ["Bin", x.ayah], ["Kelas", x.kelas], ["Asrama", x.asrama], ["Halaqah", x.halaqah], [x.tipe === "tasmi" ? "Tasmi' juz" : "Juz yang diselesaikan", x.juz ? "Juz " + x.juz : ""], ["Total hafalan", x.totalHafalan], ["Penguji", x.penguji], ["Nilai", x.nilai != null ? String(x.nilai) : ""]].filter(([, v]) => v && v !== "—" && v !== "Belum tercatat");
  const keKomen = () => { komRef.current && komRef.current.scrollIntoView({ behavior: "smooth" }); setTimeout(() => inRef.current && inRef.current.focus(), 400); };
  return html`<div class="kb-page kb-baca">
    <header class="kb-top"><button type="button" class="kb-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Kabar Pondok</b>
      <button type="button" class="kb-ib" aria-label="Bagikan" onClick=${() => setBagi(true)}><${Icon} n="share" s=${22} /></button></header>
    <article class="kb-art">
      <p class="kb-meta"><b>${x.rubrik}</b> · ${L.fmtMasehi(tglKabar(x.waktu))}${x.tipe !== "milad" && x.tipe !== "pengingat" ? " · " + L.fmtJam(x.waktu) + " WIB" : ""}</p>
      <h1>${x.judul}</h1>
      <div class="kb-src"><span class="kb-logo"><img src=${APP_LOGO} alt="" /></span><span><b>Kampung Qur'an Al Muawanah <i class="kb-cek">✓</i></b><small>${waktuRelatif(x.waktu)}</small></span></div>
      <div class="kb-hero" onClick=${ketukPoster}><${Poster} x=${x} />${hati ? html`<span class="kb-hati" aria-hidden="true"><${Icon} n="heart" s=${110} w=${1.5} /></span>` : null}</div>
      <${Aksi} x=${x} besar=${true} onKomen=${keKomen} onBagi=${() => setBagi(true)} />
      <${TeksSuka} id=${id} onLihat=${() => setSuka(true)} />
      <div class="kb-isi">
        ${String(x.isi || "").split(/\n+/).filter(Boolean).map(p => html`<p>${p}</p>`)}
        ${(x.tipe === "tasmi" || x.tipe === "khatam") && fakta.length ? html`<h2>Rincian capaian</h2><dl class="kb-fakta">${fakta.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : null}
        ${x.catatan ? html`<h2>Catatan penguji</h2><p>${x.catatan}</p>` : null}
        ${x.link ? html`<a class="kp-link" href=${x.link} target="_blank" rel="noopener noreferrer">Buka tautan informasi <${Icon} n="external" s=${16} /></a>` : null}
        ${x.sid && nav.user && nav.user.kind === "staff" ? html`<button type="button" class="kp-link" onClick=${() => nav.go("profilAkun", { jenis: "santri", id: x.sid })}>Lihat profil santri <${Icon} n="right" s=${16} /></button>` : null}
      </div>
    </article>
    <section class="kb-komen" ref=${komRef} aria-label="Komentar">
      <h2>Komentar <span>${km.length}</span></h2>
      ${km.length ? km.filter(indukKm).map(c => { const a = km.filter(y => y.balas === c.id), buka = !!bukaBalas[c.id];
          return html`<div key=${c.id}>${barisKomen(c)}${buka ? a.map(b => barisKomen(b, true)) : null}${a.length ? html`<${BarisBalasan} n=${a.length} buka=${buka} onKlik=${() => setBukaBalas(o => ({ ...o, [c.id]: !buka }))} />` : null}</div>`; })
        : html`<p class="kb-kosong">Belum ada komentar. Jadilah yang pertama mendoakan 🤲</p>`}
    </section>
    <div class=${"kb-tulis" + (fokus || teks ? " aktif" : "")}>
      ${fokus || teks ? html`<div class="kb-emoji">${EMOJI.map(e => html`<button type="button" aria-label=${"Tambah " + e} onMouseDown=${ev => ev.preventDefault()} onClick=${() => { setTeks((teks + " " + e).trim()); inRef.current && inRef.current.focus(); }}>${e}</button>`)}</div>` : null}
      <div class="kb-tulis-row"><${FotoAv} src=${sayaInfo.foto} nama=${sayaInfo.nama} size=${34} />
        <textarea ref=${inRef} rows="1" maxlength="300" placeholder="Tulis ucapan atau doa…" value=${teks} onFocus=${() => setFokus(true)} onBlur=${() => setTimeout(() => setFokus(false), 150)}
          onInput=${e => { setTeks(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(110, e.target.scrollHeight) + "px"; }}></textarea>
        <button type="button" class="kb-kirim" disabled=${!teks.trim() || kirim} onMouseDown=${ev => ev.preventDefault()} onClick=${kirimKu}>Kirim</button></div>
      ${teks.length > 240 ? html`<small class="kb-sisa">${300 - teks.length} huruf lagi</small>` : null}
    </div>
    ${bagi ? html`<${BagikanSheet} x=${x} onClose=${() => setBagi(false)} />` : null}
    ${suka ? html`<${DaftarSuka} id=${id} onClose=${() => setSuka(false)} />` : null}
    ${lapor ? html`<${LaporSheet} x=${{ jenis: "komentar", target: lapor.id, kabar: id, isi: lapor.teks, dari: lapor.oleh }} onClose=${() => setLapor(null)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus komentar ini?" text=${hapus ? `"${hapus.teks.slice(0, 80)}"` : ""} yes="Hapus" onYes=${async () => { const c = hapus; setHapus(null); await del("kabarKomen", c.id); toast("Komentar dihapus"); }} onNo=${() => setHapus(null)} />
  </div>`;
}

// ======================= STORY PONDOK (foto, 24 jam) =======================
// mk_story {oleh: idStaf, foto: dataURL JPEG ≤ ±450 KB, teks ≤ 200, untuk: "semua"|"staf", ts, exp}; hanya ustadz/staf yang mengunggah.
// mk_storyLihat/<idStory>__<pelaku> {story, oleh, ts, suka} — siapa melihat & memberi ❤ (dibaca pemilik story).
// Wali hanya mendengar story untuk "semua" (store.js). Server menghapus story kedaluwarsa (tools/notif/kirim.mjs).
export const STORY_JAM = 24;
const storyAktif = () => { const n = L.kini(), wali = !nav.user || nav.user.kind !== "staff"; return all("story").filter(x => x.foto && (x.exp || 0) > n && (!wali || x.untuk === "semua")).sort((a, b) => a.ts - b.ts); };
const sudahLihat = id => !!get("storyLihat", id + "__" + pelaku());
export function grupStory() {
  const w = String(pelaku()).startsWith("w_"), g = new Map(); storyAktif().forEach(x => { if ((w && privatKabar(x.oleh)) || !tampilIsi(x.id, x.oleh)) return; if (!g.has(x.oleh)) g.set(x.oleh, []); g.get(x.oleh).push(x); });
  const saya = pelaku();
  return [...g.entries()].map(([oleh, l]) => ({ oleh, l, baru: l.some(x => !sudahLihat(x.id)) || oleh === saya, ts: l[l.length - 1].ts }))
    .sort((a, b) => (a.oleh === saya ? -1 : b.oleh === saya ? 1 : 0) || (b.baru - a.baru) || b.ts - a.ts);
}
let draftFoto = null;
// v6.91 video Story (paket Blaze): MP4 ≤ 30 dtk & ≤ 30 MB (v8.5; lebih besar → dikecilkan otomatis), dengan suara, diunggah langsung ke Storage (bukan data URL)
export const MAKS_VIDEO_STORY = 30 * 1024 * 1024, MAKS_DETIK_STORY = 30;
// v6.94 (keputusan pengguna): batas unggah video Story per akun per hari (hemat biaya Storage/Blaze) — foto tidak dibatasi (tidak pakai Storage)
export const JATAH_VIDEO_STORY = 2;
const kunciJatahVideo = () => "mq:video-story-jatah:" + (nav.user ? nav.user.id : "x");
function jatahVideoTerpakai() { try { const o = JSON.parse(localStorage.getItem(kunciJatahVideo()) || "{}"); return o.t === ymdWib(L.kini()) ? o.n || 0 : 0; } catch (e) { return 0; } }
export const sisaJatahVideoStory = () => Math.max(0, JATAH_VIDEO_STORY - jatahVideoTerpakai());
function pakaiJatahVideo() { try { localStorage.setItem(kunciJatahVideo(), JSON.stringify({ t: ymdWib(L.kini()), n: jatahVideoTerpakai() + 1 })); } catch (e) { } }
async function ukurDurasiVideo(file) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((ok, no) => { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => ok(v.duration); v.onerror = () => no(new Error("Video tidak bisa diputar. Gunakan MP4 (H.264).")); v.src = url; });
  } finally { URL.revokeObjectURL(url); }
}
async function periksaVideoStory(file, lebih = .5) {
  if (file.size > MAKS_VIDEO_STORY) throw new Error(`Video ${Math.round(file.size / 1024 / 1024)} MB, terlalu besar. Maksimal ${Math.round(MAKS_VIDEO_STORY / 1024 / 1024)} MB.`);
  const url = URL.createObjectURL(file);
  try {
    const m = await new Promise((ok, no) => { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => ok({ d: v.duration }); v.onerror = () => no(new Error("Video tidak bisa diputar. Gunakan MP4 (H.264).")); v.src = url; });
    if (m.d > MAKS_DETIK_STORY + lebih) throw new Error(`Video ${Math.round(m.d)} detik, terlalu panjang. Maksimal ${MAKS_DETIK_STORY} detik.`);
    return { tipe: "video", file, url, durasi: Math.min(MAKS_DETIK_STORY, Math.max(1, m.d)) };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}
// v6.95: video >30 detik (Admin/staf) → layar potong (geser pilih bagian, seperti WA/IG) sebelum diperiksa lagi
let draftPotong = null;
const MAKS_VIDEO_ASLI = 300 * 1024 * 1024;
async function kecilkanFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Foto tidak bisa dibaca.")); i.src = url; });
    let maks = 1080, q = .76, hasil = "";
    for (let k = 0; k < 6; k++) {
      const s = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      hasil = c.toDataURL("image/jpeg", q); if (hasil.length < 460000) break; q -= .08; maks -= 120;
    }
    return hasil;
  } finally { URL.revokeObjectURL(url); }
}
const PilihFoto = ({ onPilih, children, cls }) => html`<label class=${cls}>${children}<input type="file" accept="image/*,video/mp4" hidden onChange=${async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    if (/^video\//.test(f.type)) {
      if (!L.blazeAktif()) return toast("Video Story perlu fitur Blaze dinyalakan dulu (lonceng, lalu tombol gerigi).", "err");
      if (sisaJatahVideoStory() <= 0) return toast(`Jatah ${JATAH_VIDEO_STORY} video Story hari ini sudah habis. Besok bisa unggah lagi (foto tetap bebas).`, "err");
      if (f.size > MAKS_VIDEO_ASLI) return toast(`Video ${Math.round(f.size / 1024 / 1024)} MB, terlalu besar untuk dipotong. Gunakan video ≤ ${Math.round(MAKS_VIDEO_ASLI / 1024 / 1024)} MB.`, "err");
      // semua video lewat layar potong, juga yang pendek (permintaan pemilik 1 Jan 2027)
      const durasi = await ukurDurasiVideo(f);
      if (!(durasi > 0 && durasi < Infinity)) return toast("Video ini tidak bisa dipotong. Gunakan MP4 lain.", "err");
      draftPotong = { file: f, durasi }; nav.go("storyPotong");
    }
    else if (/^image\//.test(f.type)) onPilih(await kecilkanFoto(f));
    else toast("Pilih foto atau video (MP4).", "err");
  } catch (er) { toast(er.message, "err"); } }} /></label>`;
// v6.95: layar potong video Story (≤30 detik, seperti WA/IG). Sejak 1 Jan 2027 sama dengan aplikasi HP: gambar isi video, bagian terpilih diputar berulang
const jamVideo = d => `${Math.floor(d / 60)}:${String(Math.floor(d) % 60).padStart(2, "0")}`;
export function StoryPotongBaru() {
  const d = draftPotong;
  const [url] = useState(() => d ? URL.createObjectURL(d.file) : ""), [p] = useState(() => new PilihanPotong(d ? d.durasi : 1, MAKS_DETIK_STORY));
  const [, segar] = useState(0), gambar = () => segar(n => n + 1);
  const [sibuk, setSibuk] = useState(false), [progres, setProgres] = useState(0), [tahap, setTahap] = useState(""), [jeda, setJeda] = useState(false);
  const filmRef = useRef(null), vidRef = useRef(null), jarumRef = useRef(null), seret = useRef(false), bingkai = useRef(new Map()), ambil = useRef(null), hidup = useRef(true);
  const px = () => filmRef.current.clientWidth / p.tampak, jarak = p.tampak / 8;
  const cari = t => { const v = vidRef.current; if (v) v.currentTime = t; };
  useEffect(() => { hidup.current = true; if (!d) return; ambil.current = pengambilBingkai(url, d.durasi, (i, g) => { bingkai.current.set(i, g); gambar(); }); return () => { hidup.current = false; ambil.current.tutup(); URL.revokeObjectURL(url); }; }, [url]);
  const nomor = []; for (let i = Math.floor(p.awal / jarak); i < Math.min(Math.ceil((p.awal + p.tampak) / jarak - 1e-6), Math.ceil(p.durasi / jarak - 1e-6)); i++) nomor.push(i);
  useEffect(() => { if (ambil.current) ambil.current.minta(nomor, jarak); }, [nomor[0], nomor.length]);
  useEffect(() => { // hanya bagian yang dipilih yang diputar, dengan jarum penunjuk
    let id; const jalan = () => {
      id = requestAnimationFrame(jalan); const v = vidRef.current, j = jarumRef.current; if (!v || !j || !filmRef.current) return;
      if (!seret.current && !v.seeking && (v.currentTime >= p.akhir - .03 || v.currentTime < p.mulai - .7 || v.ended)) { cari(p.mulai); if (v.ended) v.play().catch(() => { }); }
      j.style.opacity = seret.current ? 0 : 1; j.style.transform = `translateX(${(Math.max(p.mulai, Math.min(p.akhir, v.currentTime)) - p.awal) * px()}px)`;
    }; id = requestAnimationFrame(jalan); return () => cancelAnimationFrame(id);
  }, []);
  const keluar = () => { draftPotong = null; nav.back(); };
  if (!d) return html`<div class="wrap"><${Empty} t="Pilih video dulu." icon="camera" /></div>`;
  const pegang = (sisi, e) => {
    if (sibuk) return;
    const el = e.currentTarget, v = vidRef.current; let x = e.clientX; const putar = v && !v.paused;
    try { el.setPointerCapture(e.pointerId); } catch (er) { }
    seret.current = true; if (v) v.pause();
    const gerak = ev => {
      const dt = (ev.clientX - x) / px(); x = ev.clientX;
      if (sisi === "kiri") p.kiri(p.mulai + dt); else if (sisi === "kanan") p.kanan(p.akhir + dt); else p.geser(dt);
      cari(sisi === "kanan" ? Math.max(p.mulai, p.akhir - .05) : p.mulai); gambar();
    };
    const lepas = () => {
      el.removeEventListener("pointermove", gerak); el.removeEventListener("pointerup", lepas); el.removeEventListener("pointercancel", lepas);
      seret.current = false; cari(p.mulai); if (putar && v) v.play().catch(() => { });
    };
    el.addEventListener("pointermove", gerak); el.addEventListener("pointerup", lepas); el.addEventListener("pointercancel", lepas);
  };
  const tombol = (ubah, e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k || sibuk) return; e.preventDefault(); ubah(k); cari(p.mulai); gambar(); };
  const besar = d.file.size > MAKS_VIDEO_STORY, dipotong = p.mulai > .1 || p.akhir < p.durasi - .1;
  const perluPotong = dipotong && !(p.durasi <= MAKS_DETIK_STORY + .5 && p.mulai === 0 && p.akhir >= MAKS_DETIK_STORY);
  const potong = async () => {
    if (sibuk) return;
    setSibuk(true); setProgres(0); if (vidRef.current) vidRef.current.pause();
    try {
      let hasil = d.file;
      if (perluPotong) { setTahap("Memotong video…"); hasil = await potongVideo(d.file, p.mulai, p.akhir, setProgres); }
      // v8.5: masih > 30 MB → dikecilkan otomatis
      if (hasil.size > MAKS_VIDEO_STORY) { setProgres(0); setTahap("Mengecilkan video… (±1–3 menit, jangan tutup aplikasi)"); hasil = await kecilkanVideo(hasil, MAKS_VIDEO_STORY, setProgres); }
      // potongan mulai dari gambar utuh terdekat, jadi hasilnya bisa lebih panjang beberapa detik
      const info = await periksaVideoStory(hasil, perluPotong ? 5 : .5);
      if (!hidup.current) return URL.revokeObjectURL(info.url); // layarnya sudah ditutup
      draftFoto = info; draftPotong = null; nav.replace("storyBaru");
    } catch (e) { if (hidup.current) { toast(e.message || "Video gagal dipotong.", "err"); setSibuk(false); } }
  };
  const pc = t => (t - p.awal) / p.tampak * 100, a = pc(p.mulai), b = pc(p.akhir);
  return html`<div class="se sv-potong">
    <button type="button" class="se-ib se-tutup" aria-label="Tutup" onClick=${keluar} disabled=${sibuk}><${Icon} n="x" s=${26} w=${2.2} /></button>
    <div class="sp-kanvas"><video ref=${vidRef} class="sp-video" src=${url} playsInline muted autoplay onPlay=${() => setJeda(false)} onPause=${() => setJeda(true)}></video>
      <button type="button" class=${"sp-putar" + (jeda && !seret.current && !sibuk ? "" : " main")} aria-label=${jeda ? "Putar video" : "Jeda video"} disabled=${sibuk} onClick=${() => { const v = vidRef.current; if (v.paused) v.play().catch(() => { }); else v.pause(); }}><span><${Icon} n="play" s=${30} w=${2.2} /></span></button></div>
    <div class="sp-bawah" onPointerDown=${e => e.stopPropagation()}>
      <div class="sp-angka"><span>${jamVideo(p.mulai)}</span><b>${p.lama.toFixed(1).replace(".", ",")} detik dipilih</b><span>${jamVideo(p.akhir)}</span></div>
      <div class=${"sp-track" + (sibuk ? " diam" : "")} data-diam>
        <div class="sp-film" ref=${filmRef} onPointerDown=${e => pegang("tengah", e)}>
          ${nomor.map(i => bingkai.current.has(i) ? html`<img key=${i} alt="" draggable=${false} src=${bingkai.current.get(i)} style=${`left:${(i * jarak - p.awal) / p.tampak * 100}%`} />` : null)}
          <div class="sp-luar kiri" style=${`width:${Math.max(0, a)}%`}></div>
          <div class="sp-luar kanan" style=${`width:${Math.max(0, 100 - b)}%`}></div>
          <div class="sp-pilih" style=${`left:${a}%;width:${b - a}%`}></div>
          <i class="sp-jarum" ref=${jarumRef}></i>
        </div>
        <div class="sp-rel">
          <div class="sp-pegangan kiri" role="slider" tabindex="0" aria-label="Awal potongan" aria-valuemin="0" aria-valuemax=${Math.round(p.durasi)} aria-valuenow=${Math.round(p.mulai)} aria-valuetext=${jamVideo(p.mulai)} style=${`left:${a}%`} onPointerDown=${e => pegang("kiri", e)} onKeyDown=${e => tombol(k => p.kiri(p.mulai + k), e)}></div>
          <div class="sp-pegangan kanan" role="slider" tabindex="0" aria-label="Akhir potongan" aria-valuemin="0" aria-valuemax=${Math.round(p.durasi)} aria-valuenow=${Math.round(p.akhir)} aria-valuetext=${jamVideo(p.akhir)} style=${`left:${b}%`} onPointerDown=${e => pegang("kanan", e)} onKeyDown=${e => tombol(k => p.kanan(p.akhir + k), e)}></div>
        </div>
      </div>
      <small class="sp-ket">${p.durasi > p.tampak ? "Geser gambar untuk mencari bagiannya, tarik garis kuning untuk memotong." : "Tarik garis kuning untuk memotong."} Paling lama ${MAKS_DETIK_STORY} detik.${besar && !perluPotong ? ` Video ${Math.round(d.file.size / 1048576)} MB akan dikecilkan sendiri.` : ""}</small>
      ${sibuk ? html`<div class="sp-proses"><div class="sp-bar"><i style=${`width:${Math.round(progres * 100)}%`}></i></div><small>${tahap || "Memproses video…"} ${Math.round(progres * 100)}%</small></div>`
        : html`<button type="button" class="se-tujuan sp-lanjut" onClick=${potong}><b>${perluPotong ? "Potong dan lanjut" : "Lanjut"}</b></button>`}
    </div>
  </div>`;
}
export function StoryBar({ ig } = {}) {
  const staf = nav.user && nav.user.kind === "staff", g = grupStory(), saya = pelaku(), punyaSaya = g.find(x => x.oleh === saya);
  if (!staf && !g.length) return null;
  const mulai = oleh => nav.go("story", { oleh });
  return html`<section class=${"sb" + (ig ? " sb-ig" : "")} aria-label="Story Pondok">
    ${ig ? null : html`<header class="sb-h"><b>Story Pondok</b><small>${g.length ? "24 jam terakhir" : "Bagikan foto kegiatan hari ini"}</small></header>`}
    <div class="sb-track">
      ${staf ? (punyaSaya ? html`<button type="button" class="sb-it" onClick=${() => mulai(saya)}><span class="sb-ring"><${FotoAv} src=${infoPelaku(saya).foto} nama=${infoPelaku(saya).nama} size=${80} /></span><small>Story Anda</small></button>
          <${PilihFoto} cls="sb-it sb-tambah" onPilih=${d => { draftFoto = d; nav.go("storyBaru"); }}><span class="sb-ring kosong"><${Icon} n="plus" s=${26} w=${2.6} /></span><small>Tambah</small></${PilihFoto}>`
        : html`<${PilihFoto} cls="sb-it sb-tambah" onPilih=${d => { draftFoto = d; nav.go("storyBaru"); }}><span class="sb-ring kosong"><${FotoAv} src=${infoPelaku(saya).foto} nama=${infoPelaku(saya).nama} size=${80} /><em><${Icon} n="plus" s=${14} w=${3} /></em></span><small>Story Anda</small></${PilihFoto}>`) : null}
      ${g.filter(x => x.oleh !== saya).map(x => { const p = infoPelaku(x.oleh); return html`<button type="button" class="sb-it" onClick=${() => mulai(x.oleh)}><span class=${"sb-ring" + (x.baru ? "" : " lihat")}><${FotoAv} src=${p.foto} nama=${p.nama} size=${80} /></span><small>${p.nama}</small></button>`; })}
    </div></section>`;
}
export function StoryBaru() {
  useApp();
  if (!nav.user || nav.user.kind !== "staff") return html`<div class="wrap"><${Empty} t="Story hanya bisa diunggah oleh akun ustadz/staf." icon="lock" /></div>`;
  if (!draftFoto) return html`<div class="wrap"><${Empty} t="Pilih foto atau video dulu dari tombol Story Anda." icon="camera" /></div>`;
  if (draftFoto.tipe === "video") return html`<${StoryVideoBaru} />`;
  return html`<${SE.StoryEditor} awal=${draftFoto} onBatal=${() => { draftFoto = null; nav.back(); }} onSelesai=${async (foto, teks, untuk, santri) => {
    // Blaze: foto diunggah ke Storage (dokumen hanya memuat alamat); gagal/belum aktif → tetap data URL seperti dulu
    const id = uid("st"), url = L.blazeAktif() && await unggahBerkas(`story/${id}.jpg`, foto, "image/jpeg", { oleh: pelaku(), untuk: untuk === "staf" ? "staf" : "semua" });
    const ts = L.kini(), exp = ts + STORY_JAM * 3600e3; if (await put("story", id, { oleh: pelaku(), foto: url || foto, teks, untuk, ts, exp, ...(L.blazeAktif() ? { hapusPada: exp + 3600e3 } : {}), ...(santri && santri.length ? { santri } : {}) })) { draftFoto = null; toast(untuk === "staf" ? "Story dibagikan untuk ustadz" : "Story dibagikan"); nav.back(); } }} />`;
}
// v6.91: video Story TANPA editor (stiker/teks/filter) — hanya pratinjau + keterangan singkat, seperti Slide Beranda
function StoryVideoBaru() {
  const d = draftFoto, [teks, setTeks] = useState(""), [sibuk, setSibuk] = useState("");
  const priv = !!(nav.user && (get("profil", nav.user.id) || {}).privatKabar);
  const keluar = () => { try { URL.revokeObjectURL(d.url); } catch (e) { } draftFoto = null; nav.back(); };
  const kirim = async untuk => {
    if (sibuk || tolakKasar(teks)) return;
    if (sisaJatahVideoStory() <= 0) return toast(`Jatah ${JATAH_VIDEO_STORY} video Story hari ini sudah habis. Besok bisa unggah lagi.`, "err");
    setSibuk(untuk);
    try {
      const id = uid("st"), url = await unggahBerkas(`story/${id}.mp4`, d.file, "video/mp4", { oleh: pelaku(), untuk: untuk === "staf" ? "staf" : "semua" });
      if (!url) { toast("Unggah video gagal. Periksa internet lalu coba lagi.", "err"); setSibuk(""); return; }
      const ts = L.kini(), exp = ts + STORY_JAM * 3600e3;
      if (await put("story", id, { oleh: pelaku(), foto: url, tipe: "video", teks: teks.trim().slice(0, 200), untuk, ts, exp, hapusPada: exp + 3600e3 })) {
        pakaiJatahVideo();
        try { URL.revokeObjectURL(d.url); } catch (e) { } draftFoto = null; toast(untuk === "staf" ? "Story dibagikan untuk ustadz" : "Story dibagikan"); nav.back();
      }
    } catch (e) { toast(e.message || "Story gagal dibuat.", "err"); }
    setSibuk("");
  };
  return html`<div class="se sv-vb">
    <button type="button" class="se-ib se-tutup" aria-label="Tutup" onClick=${keluar}><${Icon} n="x" s=${26} w=${2.2} /></button>
    <div class="sv-vb-kanvas"><video class="sv-vb-video" src=${d.url} controls playsinline></video></div>
    <div class="sv-vb-bawah" onPointerDown=${e => e.stopPropagation()}>
      <textarea class="sv-vb-teks" maxlength="200" placeholder="Tulis keterangan (opsional)…" value=${teks} onInput=${e => setTeks(e.target.value)}></textarea>
      <small class="sv-vb-jatah">Sisa ${sisaJatahVideoStory()} dari ${JATAH_VIDEO_STORY} unggah video hari ini</small>
      <div class="se-bawah">
        ${priv ? html`<span class="se-privat"><${Icon} n="lock" s=${14} w=${2.4} />Akun Anda disembunyikan dari wali</span>`
          : html`<button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("semua")}><b>${sibuk === "semua" ? "Mengunggah…" : "Cerita Anda"}</b></button>`}
        <button type="button" class="se-tujuan" disabled=${!!sibuk} onClick=${() => kirim("staf")}><span class="se-bintang"><${Icon} n="star" s=${15} w=${2.6} /></span><b>${sibuk === "staf" ? "Mengunggah…" : "Hanya Ustadz"}</b></button>
      </div>
    </div>
  </div>`;
}
// v5.87 akun ustadz privat di Kabar: story-nya & jabatannya tidak tampil untuk wali
export const privatKabar = id => !!id && !String(id).startsWith("w_") && !!(get("profil", id) || {}).privatKabar;
// v6.33 (keputusan pengguna): fitur pesan/chat di Kabar dihapus — story hanya bisa diberi ❤ (Barakallah), tanpa balasan pesan
export function StoryLihat({ oleh }) {
  useApp();
  const daftar = grupStory(), gi = daftar.findIndex(x => x.oleh === oleh), grup = daftar[gi];
  const [i, setI] = useState(() => { const l = grup ? grup.l : []; const k = l.findIndex(x => !sudahLihat(x.id)); return k < 0 ? 0 : k; });
  const [jeda, setJeda] = useState(false), [penonton, setPenonton] = useState(false), [hapus, setHapus] = useState(false), [lapor, setLapor] = useState(false), [soro, setSoro] = useState(null), tekan = useRef(0), keluar = useRef(false), geser = useRef({ pindah: false }), akar = useRef(null);
  const [vdur, setVdur] = useState(5), [bisu, setBisu] = useState(false), [vmuat, setVmuat] = useState(true), vidRef = useRef(null);
  const x = grup && grup.l[Math.min(i, grup.l.length - 1)], saya = pelaku(), milik = x && x.oleh === saya;
  useEffect(() => { document.body.classList.add("sv-buka"); return () => document.body.classList.remove("sv-buka"); }, []);
  useEffect(() => { setVdur(5); setBisu(false); setVmuat(true); }, [x && x.id]);
  useEffect(() => { if (x && !milik && !sudahLihat(x.id)) { const ts = Date.now(); put("storyLihat", x.id + "__" + saya, { story: x.id, oleh: saya, ts, suka: false, ...(L.blazeAktif() ? { hapusPada: ts + 2 * 864e5 } : {}) }); } }, [x && x.id]);
  if (!grup || !x) { if (!keluar.current) { keluar.current = true; setTimeout(() => nav.back(), 0); } return null; }
  const p = infoPelaku(x.oleh), lihat = all("storyLihat").filter(v => v.story === x.id), lk = get("storyLihat", x.id + "__" + saya);
  const maju = () => { if (i < grup.l.length - 1) setI(i + 1); else { const nx = daftar[gi + 1]; if (nx && nx.oleh !== saya) nav.replace("story", { oleh: nx.oleh }); else nav.back(); } };
  const mundur = () => { if (i > 0) setI(i - 1); else { const pv = daftar[gi - 1]; if (pv && gi > 0) nav.replace("story", { oleh: pv.oleh }); } };
  const ketuk = e => { if (geser.current.pindah || Date.now() - tekan.current > 350) return; const r = e.currentTarget.getBoundingClientRect(); (e.clientX - r.left < r.width * 0.3 ? mundur : maju)(); };
  // gestur seperti Instagram: geser ke bawah = tutup, kiri/kanan = story orang berikutnya/sebelumnya, ke atas (story sendiri) = siapa yang melihat
  const lompat = arah => { const g2 = daftar[gi + arah]; if (g2 && !(arah > 0 && g2.oleh === saya)) nav.replace("story", { oleh: g2.oleh }); else if (arah > 0) nav.back(); };
  const sentuhMulai = e => { const t = e.touches[0]; geser.current = { x: t.clientX, y: t.clientY, dx: 0, dy: 0, pindah: false }; };
  const sentuhGerak = e => { const g = geser.current, t = e.touches[0]; if (!g) return; g.dx = t.clientX - g.x; g.dy = t.clientY - g.y;
    if (Math.abs(g.dx) > 10 || Math.abs(g.dy) > 10) g.pindah = true;
    const el = akar.current; if (el && g.dy > 0 && g.dy > Math.abs(g.dx)) { el.style.transition = "none"; el.style.transform = `translateY(${g.dy}px) scale(${Math.max(.86, 1 - g.dy / 1600)})`; el.style.borderRadius = "18px"; } };
  const sentuhLepas = () => { const g = geser.current, el = akar.current; if (!g) return; setJeda(false);
    if (el) { el.style.transition = "transform .2s ease"; }
    if (g.dy > 110 && g.dy > Math.abs(g.dx)) { if (el) el.style.transform = "translateY(100%)"; setTimeout(() => nav.back(), 170); }
    else { if (el) { el.style.transform = ""; el.style.borderRadius = ""; }
      if (Math.abs(g.dx) > 70 && Math.abs(g.dx) > Math.abs(g.dy)) lompat(g.dx < 0 ? 1 : -1);
      else if (g.dy < -70 && milik) setPenonton(true); }
    setTimeout(() => { geser.current = { pindah: false }; }, 30); };
  const suka = () => { const ts = lk ? lk.ts : Date.now(); return put("storyLihat", x.id + "__" + saya, { story: x.id, oleh: saya, ts, suka: !(lk && lk.suka), ...(L.blazeAktif() || (lk && lk.hapusPada) ? { hapusPada: ts + 2 * 864e5 } : {}) }); };
  const henti = jeda || penonton || hapus || lapor || !!soro;
  useEffect(() => {
    const v = vidRef.current; if (!v || x.tipe !== "video") return;
    if (henti) { v.pause(); return; }
    v.muted = bisu; const pr = v.play(); if (pr && pr.catch) pr.catch(() => { if (!bisu) { setBisu(true); v.muted = true; v.play().catch(() => { }); } });
  }, [henti, x && x.id, bisu]);
  return html`<div class="sv" ref=${akar}>
    ${x.tipe === "video"
      ? html`<video ref=${vidRef} class="sv-foto" src=${x.foto} playsInline onEnded=${maju} onLoadedMetadata=${e => setVdur(Math.min(MAKS_DETIK_STORY, Math.max(1, e.target.duration || 5)))} onPlaying=${() => setVmuat(false)} onWaiting=${() => setVmuat(true)} onCanPlay=${() => setVmuat(false)}></video>`
      : html`<img class="sv-foto" src=${x.foto} alt=${x.teks || "Story " + p.nama} />`}
    ${x.tipe === "video" && vmuat ? html`<div class="sv-muat"><i class="sv-spin"></i></div>` : null}
    <div class="sv-gelap"></div>
    <div class="sv-bar">${grup.l.map((s, k) => html`<i key=${s.id + k}>${k < i ? html`<b class="penuh"></b>` : k === i ? html`<b key=${x.id} class=${"jalan" + (henti ? " jeda" : "")} style=${x.tipe === "video" ? `animation-duration:${vdur}s` : ""} onAnimationEnd=${x.tipe === "video" ? undefined : maju}></b>` : null}</i>`)}</div>
    <header class="sv-h"><${FotoAv} src=${p.foto} nama=${p.nama} size=${36} /><b>${p.nama}<small>${waktuRelatif(x.ts)}${x.untuk === "staf" ? " · hanya ustadz" : ""}</small></b>
      ${x.tipe === "video" ? html`<button type="button" class=${"sv-ib" + (bisu ? " sv-bisu" : "")} aria-label=${bisu ? "Nyalakan suara" : "Matikan suara"} onClick=${e => { e.stopPropagation(); setBisu(b => !b); }}><${Icon} n="volume" s=${20} /></button>` : null}
      ${adminKabar() && x.tipe !== "video" ? html`<button type="button" class="sv-ib" aria-label="Jadikan sorotan" onClick=${e => { e.stopPropagation(); setSoro(x); }}><${Icon} n="bookmark2" s=${21} /></button>` : null}
      ${milik || moderator() ? html`<button type="button" class="sv-ib" aria-label="Hapus story" onClick=${() => setHapus(true)}><${Icon} n="trash" s=${20} /></button>` : html`<button type="button" class="sv-ib" aria-label="Laporkan story" onClick=${e => { e.stopPropagation(); setLapor(true); }}><${Icon} n="flag" s=${20} /></button>`}
      <button type="button" class="sv-ib" aria-label="Tutup" onClick=${() => nav.back()}><${Icon} n="x" s=${26} /></button></header>
    <div class="sv-ketuk" onPointerDown=${() => { tekan.current = Date.now(); setJeda(true); }} onPointerUp=${() => setJeda(false)} onPointerLeave=${() => setJeda(false)} onClick=${ketuk}
      onTouchStart=${sentuhMulai} onTouchMove=${sentuhGerak} onTouchEnd=${sentuhLepas} onTouchCancel=${sentuhLepas}></div>
    ${x.teks ? html`<p class="sv-teks">${x.teks}</p>` : null}
    ${lapor ? html`<${LaporSheet} x=${{ jenis: "story", target: x.id, isi: x.teks, dari: x.oleh }} onClose=${() => setLapor(false)} />` : null}
    ${soro ? html`<${SorotanSheet} x=${soro} onClose=${() => setSoro(null)} />` : null}
    <footer class=${"sv-f" + (milik ? "" : " sv-f-suka")}>${milik ? html`<button type="button" class="sv-aktivitas" onClick=${() => setPenonton(true)}><${Icon} n="up" s=${16} w=${2.4} />
        ${lihat.length ? html`<span class="sv-tumpuk">${[...lihat].sort((a, b) => b.ts - a.ts).slice(0, 3).map(v => { const q = infoPelaku(v.oleh); return html`<${FotoAv} key=${v.oleh} src=${q.foto} nama=${q.nama} size=${26} />`; })}</span>` : null}
        <span><b>Aktivitas</b><small>${lihat.length ? `Dilihat ${lihat.length} orang` : "Belum ada yang melihat"}${lihat.some(v => v.suka) ? ` · ${lihat.filter(v => v.suka).length} ❤` : ""}</small></span></button>`
      : html`<button type="button" class=${"sv-suka" + (lk && lk.suka ? " on" : "")} aria-pressed=${!!(lk && lk.suka)} aria-label="Barakallah" onClick=${suka}><${Icon} n="heart" s=${28} w=${2} /></button>`}</footer>
    ${penonton ? html`<${Sheet} open=${true} title=${`Aktivitas · dilihat ${lihat.length} orang`} onClose=${() => setPenonton(false)}><p class="sv-audiens"><${Icon} n=${x.untuk === "staf" ? "lock" : "users"} s=${16} /> ${x.untuk === "staf" ? "Hanya bisa dilihat akun ustadz/staf" : "Bisa dilihat semua akun: ustadz, staf, dan wali santri"}</p><div class="kb-likers">${lihat.sort((a, b) => (b.suka ? 1 : 0) - (a.suka ? 1 : 0) || b.ts - a.ts).map(v => { const q = infoPelaku(v.oleh); return html`<div class="kb-liker"><${FotoAv} src=${q.foto} nama=${q.nama} size=${40} /><span><b>${q.nama}</b><small>${q.peran} · ${waktuRelatif(v.ts)}</small></span>${v.suka ? html`<${Icon} n="heart" s=${16} c="#E0245E" />` : null}</div>`; })}${!lihat.length ? html`<p class="small">Belum ada yang melihat.</p>` : null}</div></${Sheet}>` : null}
    <${Confirm} open=${hapus} danger title="Hapus story ini?" text="Story akan hilang dari semua akun." yes="Hapus" onYes=${async () => { setHapus(false); await del("story", x.id); hapusBerkas(x.foto); toast("Story dihapus"); if (grup.l.length > 1) setI(Math.max(0, i - 1)); }} onNo=${() => setHapus(false)} />
  </div>`;
}


// ======================= TAB KABAR — gaya Instagram (v5.22) =======================
// Kepala (judul + tombol unggah story untuk ustadz), baris Story, lalu linimasa posting penuh lebar.
// Lembar komentar gaya Instagram (muncul dari bawah di atas linimasa; tidak pindah halaman)
// Lembar bawah yang bisa ditarik: ke bawah = tutup, ke atas = layar penuh (seperti Instagram)
function useTarikLembar(onClose, gulirRef) {
  const lembar = useRef(null), latar = useRef(null), seret = useRef(null), [penuh, setPenuh] = useState(false), [tutup, setTutup] = useState(false);
  // tutup papan ketik dulu: di iPhone, kolom yang masih aktif saat lembar hilang membuat tinggi layar tidak kembali (tab bawah melayang)
  const tutupHalus = () => { if (tutup) return; const a = document.activeElement; if (a && a.blur && lembar.current && lembar.current.contains(a)) a.blur(); setTutup(true); const el = lembar.current; if (el) { el.style.transition = "transform .22s cubic-bezier(.4,0,1,1)"; el.style.transform = "translateY(105%)"; } setTimeout(onClose, 210); };
  const mulai = e => { const g = gulirRef && gulirRef.current, dariList = g && g.contains(e.target); if (dariList && g.scrollTop > 2) return;
    seret.current = { y: e.touches[0].clientY, dy: 0, t: Date.now(), dariList }; };
  const gerak = e => { const s = seret.current; if (!s) return; const dy = e.touches[0].clientY - s.y;
    if (s.dariList && dy < 0 && !s.jalan) { seret.current = null; return; } // gulir daftar ke atas seperti biasa
    if (!s.jalan && Math.abs(dy) < 6) return; s.jalan = true; s.dy = dy; const el = lembar.current; el.style.transition = "none";
    el.style.transform = `translateY(${dy > 0 ? dy : Math.max(dy * .4, -60)}px)`; if (latar.current) latar.current.style.opacity = String(Math.max(.2, 1 - Math.max(0, dy) / 500));
    if (e.cancelable) e.preventDefault(); };
  const lepas = () => { const s = seret.current; seret.current = null; if (!s || !s.jalan) return; const el = lembar.current, v = s.dy / Math.max(1, Date.now() - s.t);
    if (latar.current) latar.current.style.opacity = ""; el.style.transition = "transform .24s cubic-bezier(.2,.9,.3,1)";
    if (s.dy > 120 || v > .55) return tutupHalus(); if (s.dy < -40) setPenuh(true); el.style.transform = ""; };
  return { lembar, latar, penuh, tutup, tutupHalus, seret: { onTouchStart: mulai, onTouchMove: gerak, onTouchEnd: lepas, onTouchCancel: lepas } };
}
// Lembar komentar gaya Instagram: balas, ❤ komentar, sematkan (Admin/Mudir), tarik ke bawah untuk menutup
// v27.1: balasan tertutup dulu di semua lembar komentar (akun dan tamu); baris ini membukanya, lalu pindah ke bawah balasan untuk menutup
export const BarisBalasan = ({ n, buka, onKlik }) => html`<button type="button" class="ig-km-lihat" aria-expanded=${buka} onClick=${onKlik}><i></i>${buka ? "Sembunyikan balasan" : `Lihat ${n} balasan lainnya`}</button>`;
function KomenSheet({ id, onClose }) {
  useApp();
  const [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false), [lapor, setLapor] = useState(null), [hapus, setHapus] = useState(null), [balas, setBalas] = useState(null), [bukaBalas, setBukaBalas] = useState({}), inRef = useRef(null), listRef = useRef(null);
  const tl = useTarikLembar(onClose, listRef);
  const kol = "kabarKomen", semua = komenKabar(id), adaInduk = new Set(semua.map(c => c.id)), induk = semua.filter(c => !c.balas || !adaInduk.has(c.balas));
  const anak = cid => semua.filter(c => c.balas === cid).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const mod = moderator(), saya = pelaku(), sayaInfo = infoPelaku(saya);
  useEffect(() => { const esc = e => e.key === "Escape" && tl.tutupHalus(); addEventListener("keydown", esc); document.body.classList.add("ig-kunci");
    return () => { removeEventListener("keydown", esc); document.body.classList.remove("ig-kunci"); const a = document.activeElement; if (a && a.blur && a.closest && a.closest(".ig-ks")) a.blur(); window.dispatchEvent(new Event("mq-rapikan")); }; }, []);
  const kirimKu = async () => { if (kirim || !teks.trim()) return; setKirim(true); const b = balas;
    if (await kirimKomen(id, teks, b ? b.induk : null)) { setTeks(""); setBalas(null); if (b) setBukaBalas(o => ({ ...o, [b.induk]: true })); else setTimeout(() => listRef.current && (listRef.current.scrollTop = listRef.current.scrollHeight), 80); }
    setKirim(false); };
  const mulaiBalas = (c, indukId) => { const n = infoPelaku(c.oleh).nama; setBalas({ induk: indukId, nama: n }); setTeks(t => (t.startsWith("@") ? "" : t) ? `@${n} ${t}` : `@${n} `);
    setTimeout(() => { const el = inRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 30); };
  const sematkan = c => put("kabarKomen", c.id, { ...c, sematkan: !c.sematkan, id: undefined });
  const Komen = ({ c, indukId, kecil }) => { const p = infoPelaku(c.oleh), milik = c.oleh === saya, sk = sukaKomen(c.id), aku = sk.some(x => x.oleh === saya);
    return html`<div key=${c.id} class=${"ig-km" + (c.sematkan ? " pin" : "") + (kecil ? " balasan" : "")}><span class="kpf-tap" onClick=${e => bukaProfil(c.oleh, e)}><${FotoAv} src=${p.foto} nama=${p.nama} size=${kecil ? 26 : 34} /></span>
      <div class="ig-km-t"><p><b class="kpf-tap" onClick=${e => bukaProfil(c.oleh, e)}>${p.nama}</b> <span class="ig-km-w">${waktuRelatif(c.ts)}${c.sematkan ? " · disematkan" : ""}</span></p><p class="ig-km-isi">${c.teks}</p>
        <span class="ig-km-a">${sk.length ? html`<span>${sk.length} suka</span>` : null}<button type="button" onClick=${() => mulaiBalas(c, indukId)}>Balas</button>${mod && !kecil ? html`<button type="button" onClick=${() => sematkan(c)}>${c.sematkan ? "Lepas sematan" : "Sematkan"}</button>` : null}${milik || mod ? html`<button type="button" onClick=${() => setHapus(c)}>Hapus</button>` : html`<button type="button" onClick=${() => setLapor(c)}>Laporkan</button>`}</span></div>
      <button type="button" class=${"ig-km-suka" + (aku ? " on" : "")} aria-pressed=${aku} aria-label="Suka komentar" onClick=${() => toggleSukaKomen(c.id)}><${Icon} n="heart" s=${14} w=${2.2} /></button></div>`; };
  return html`<div class=${"ig-ks-bg" + (tl.tutup ? " tutup" : "")} ref=${tl.latar} onClick=${e => e.target === e.currentTarget && tl.tutupHalus()}>
    <section class=${"ig-ks" + (tl.penuh ? " penuh" : "")} ref=${tl.lembar} role="dialog" aria-modal="true" aria-label="Komentar" ...${tl.seret}><${TahanKembali} onBack=${tl.tutupHalus} />
      <header class="ig-ks-h"><i class="ig-ks-pegang"></i><b>Komentar</b></header>
      <div class="ig-ks-list" ref=${listRef}>${induk.length ? induk.map(c => { const a = anak(c.id), buka = !!bukaBalas[c.id];
        return html`<div key=${c.id} class="ig-kt">${Komen({ c, indukId: c.id })}
          ${buka ? a.map(b => Komen({ c: b, indukId: c.id, kecil: true })) : null}
          ${a.length ? html`<${BarisBalasan} n=${a.length} buka=${buka} onKlik=${() => setBukaBalas(o => ({ ...o, [c.id]: !buka }))} />` : null}</div>`; })
        : html`<div class="ig-ks-kosong"><b>Belum ada komentar</b><span>Mulai percakapan dengan doa terbaik 🤲</span></div>`}</div>
      ${balas ? html`<div class="ig-ks-balas"><span>Membalas <b>${balas.nama}</b></span><button type="button" aria-label="Batal membalas" onClick=${() => { setBalas(null); setTeks(t => t.replace(/^@\S+(\s\S+)?\s/, "")); }}><${Icon} n="x" s=${16} /></button></div>` : null}
      <div class="ig-ks-emoji">${EMOJI.map(e => html`<button type="button" aria-label=${"Tambah " + e} onMouseDown=${ev => ev.preventDefault()} onClick=${() => { setTeks((teks + e).trim()); inRef.current && inRef.current.focus(); }}>${e}</button>`)}</div>
      <div class="ig-ks-in"><${FotoAv} src=${sayaInfo.foto} nama=${sayaInfo.nama} size=${34} />
        <input ref=${inRef} maxlength="300" placeholder=${balas ? `Balas ${balas.nama}…` : "Tambahkan komentar…"} value=${teks} onInput=${e => setTeks(e.target.value)} onKeyDown=${e => e.key === "Enter" && kirimKu()} />
        <button type="button" class="ig-ks-kirim" disabled=${!teks.trim() || kirim} onMouseDown=${ev => ev.preventDefault()} onClick=${kirimKu}>Kirim</button></div>
    </section>
    ${lapor ? html`<${LaporSheet} x=${{ jenis: "komentar", target: lapor.id, kabar: id, isi: lapor.teks, dari: lapor.oleh }} onClose=${() => setLapor(null)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus komentar ini?" text=${hapus ? `"${hapus.teks.slice(0, 80)}"` : ""} yes="Hapus" onYes=${async () => { const c = hapus; setHapus(null); await del(kol, c.id); toast("Komentar dihapus"); }} onNo=${() => setHapus(null)} />
  </div>`;
}
// Postingan tersimpan (bookmark) — disimpan di perangkat ini saja
const SIMPAN = "mq:kabarSimpan";
export const daftarSimpan = () => { try { return JSON.parse(localStorage.getItem(SIMPAN) || "[]"); } catch (e) { return []; } };
function toggleSimpan(id) { const l = daftarSimpan(), ada = l.includes(id); if (ada) hapusAksi(id, "simpan"); else catatAksi(id, "simpan"); try { localStorage.setItem(SIMPAN, JSON.stringify(ada ? l.filter(x => x !== id) : [id, ...l].slice(0, 200))); } catch (e) { }
  toast(ada ? "Dihapus dari Tersimpan" : "Disimpan · lihat di profil muawanah.official"); window.dispatchEvent(new Event("mq-simpan")); }
function useSimpan() { const [, set] = useState(0); useEffect(() => { const f = () => set(v => v + 1); addEventListener("mq-simpan", f); return () => removeEventListener("mq-simpan", f); }, []); return daftarSimpan(); }
// Satu posting gaya Instagram: ketuk dua kali = Barakallah; keterangan "selengkapnya" terbuka di tempat; komentar lewat lembar bawah
function PostIG({ x, onBagi, onSuka, onKomen }) {
  const r = reaksiKabar(x.id), saya = r.some(y => y.oleh === pelaku()), k = komenKabar(x.id), [hati, setHati] = useState(false), [buka, setBuka] = useState(false), [pop, setPop] = useState(false), ketuk = useRef(0), [hapusAl, setHapusAl] = useState(false), tersimpan = useSimpan().includes(x.id), nBagi = aksiKabar(x.id, "bagi").length, nSimpan = aksiKabar(x.id, "simpan").length;
  const sukai = async () => { setPop(true); setTimeout(() => setPop(false), 360); if (!saya) { setHati(true); setTimeout(() => setHati(false), 750); } await toggleBarakallah(x.id); };
  const dua = () => { const n = Date.now(); if (n - ketuk.current < 320) { ketuk.current = 0; setHati(true); setTimeout(() => setHati(false), 750); if (!saya) toggleBarakallah(x.id, true); } else ketuk.current = n; };
  const nama = saya ? "Anda" : r[0] ? infoPelaku(r[0].oleh).nama : "";
  const fakta = [["Kelas", x.kelas], ["Asrama", x.asrama], ["Halaqah", x.halaqah], ["Penguji", x.penguji], ["Nilai", x.nilai != null ? String(x.nilai) : ""]].filter(([, v]) => v && v !== "—" && v !== "Belum tercatat");
  return html`<article class="ig-post" data-id=${x.id}>
    <header class="ig-h"><button type="button" class="ig-h-prof" aria-label="Lihat profil muawanah.official" onClick=${() => nav.go("kabarProfil")}><span class="ig-av"><img src=${APP_LOGO} alt="" /></span><span class="ig-nm"><b>muawanah.official</b><small>${x.rubrik}</small></span></button><span class="ig-wkt">${waktuRelatif(x.waktu)}</span>${x.albumId && adminKabar() ? html`<button type="button" class="ig-ib" aria-label="Hapus posting" onClick=${() => setHapusAl(true)}><${Icon} n="trash" s=${20} /></button>` : null}</header>
    ${hapusAl ? html`<${Confirm} open=${true} danger title="Hapus posting ini?" text="Foto & keterangan hilang dari Kabar semua akun." yes="Hapus" onYes=${async () => { setHapusAl(false); await hapusAlbum(x.albumId); }} onNo=${() => setHapusAl(false)} />` : null}
    <div class="ig-media" onClick=${dua}>${x.tipe === "album" ? html`<${SE.AlbumMedia} fotos=${x.fotos} />` : html`<${Poster} x=${x} />`}${hati ? html`<span class="ig-hati" aria-hidden="true"><${Icon} n="heart" s=${96} w=${1.5} /></span>` : null}</div>
    <div class="ig-aksi">
      <button type="button" class=${"ig-ib" + (saya ? " on" : "") + (pop ? " pop" : "")} aria-pressed=${saya} aria-label=${"Barakallah · " + r.length} onClick=${sukai}><${Icon} n="heart" s=${26} w=${2} />${r.length ? html`<b class="ig-n">${angkaPendek(r.length)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Komentar · " + k.length} onClick=${() => onKomen(x.id)}><${Icon} n="chat" s=${25} w=${2} />${k.length ? html`<b class="ig-n">${angkaPendek(k.length)}</b>` : null}</button>
      <button type="button" class="ig-ib" aria-label=${"Bagikan · " + nBagi} onClick=${() => onBagi(x)}><${Icon} n="send" s=${24} w=${2} />${nBagi ? html`<b class="ig-n">${angkaPendek(nBagi)}</b>` : null}</button>
      <button type="button" class=${"ig-ib ig-simpan" + (tersimpan ? " on" : "")} aria-pressed=${tersimpan} aria-label=${(tersimpan ? "Hapus dari Tersimpan" : "Simpan") + " · " + nSimpan} onClick=${() => toggleSimpan(x.id)}>${nSimpan ? html`<b class="ig-n">${angkaPendek(nSimpan)}</b>` : null}<${Icon} n="bookmark2" s=${24} w=${2} /></button>
    </div>
    ${r.length ? html`<button type="button" class="ig-likes" onClick=${() => onSuka(x.id)}>${r.length > 1 ? html`Disukai <b>${nama}</b> dan <b>${r.length - 1} lainnya</b>` : html`Disukai <b>${nama}</b>`}</button>` : null}
    <div class=${"ig-cap" + (buka ? " buka" : "")}><b>muawanah.official</b> ${x.judul}. ${buka ? html`<span class="ig-isi">${x.isi}</span>${fakta.length ? html`<span class="ig-fakta">${fakta.map(([a, v]) => html`<span>${a}: <b>${v}</b></span>`)}</span>` : null}${x.catatan ? html`<span class="ig-isi">Catatan penguji: ${x.catatan}</span>` : null}`
      : html`<span class="ig-isi">${String(x.isi || "").slice(0, 70).replace(/\s+\S*$/, "")}… </span><button type="button" class="ig-more" onClick=${() => setBuka(true)}>selengkapnya</button>`}</div>
    <button type="button" class="ig-komen" onClick=${() => onKomen(x.id)}>${k.length ? `Lihat semua ${k.length} komentar` : "Tambahkan komentar…"}</button>
  </article>`;
}
// Profil muawanah.official: jumlah postingan/story/Barakallah, grid 3 kolom, tab Tersimpan (seperti profil Instagram)
export function KabarProfil() {
  useApp();
  const l = kabarItems(), simpan = useSimpan(), [tab, setTab] = useState("post"), [n, setN] = useState(12), ujung = useRef(null);
  const daftar = tab === "post" ? l : simpan.map(id => l.find(x => x.id === id)).filter(Boolean);
  const totalSuka = l.reduce((a, x) => a + reaksiKabar(x.id).length, 0), story = grupStory().reduce((a, g) => a + g.l.length, 0);
  useEffect(() => { const el = ujung.current; if (!el || !("IntersectionObserver" in window)) return; const o = new IntersectionObserver(e => { if (e[0].isIntersecting) setN(v => v + 12); }, { rootMargin: "500px" }); o.observe(el); return () => o.disconnect(); }, [daftar.length, tab]);
  const angka = v => v >= 1000 ? (v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " rb" : v.toLocaleString("id-ID");
  return html`<div class="ig ig-prof">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button><b>muawanah.official</b><span class="ig-top-r"></span></header>
    <section class="igp-atas"><span class=${"igp-av" + (story ? " ada-story" : "")} onClick=${() => { const g = grupStory()[0]; g && nav.go("story", { oleh: g.oleh }); }}><img src=${APP_LOGO} alt="" /></span>
      <div class="igp-angka"><span><b>${angka(l.length)}</b>postingan</span><span><b>${angka(story)}</b>story aktif</span><span><b>${angka(totalSuka)}</b>Barakallah</span></div></section>
    <div class="igp-bio"><b>Pondok Tahfidz Modern Kampung Qur'an Al Muawanah</b><span>Kabar resmi pondok: tasmi', khatam juz, milad santri, dan pengumuman. Ketuk ❤ untuk Barakallah 🤲</span></div>
    <${SorotanBaris} />
    <nav class="igp-tab" role="tablist"><button type="button" role="tab" aria-selected=${tab === "post"} class=${tab === "post" ? "on" : ""} aria-label="Postingan" onClick=${() => { setTab("post"); setN(12); }}><${Icon} n="igGrid" s=${22} /></button>
      <button type="button" role="tab" aria-selected=${tab === "simpan"} class=${tab === "simpan" ? "on" : ""} aria-label="Tersimpan" onClick=${() => { setTab("simpan"); setN(12); }}><${Icon} n="bookmark2" s=${22} /></button></nav>
    ${daftar.length ? html`<div class="igp-grid">${daftar.slice(0, n).map(x => { const k = komenKabar(x.id).length, r = reaksiKabar(x.id).length;
        return html`<button type="button" key=${x.id} class="igp-sel" aria-label=${x.judul} onClick=${() => nav.go("kabarPost", { id: x.id })}><${Poster} x=${x} /><span class="igp-info"><${Icon} n="heart" s=${14} /> ${r} <${Icon} n="chat" s=${14} /> ${k}</span></button>`; })}</div>
        ${daftar.length > n ? html`<div ref=${ujung} class="ig-muat"><${Kerangka} n=${1} jenis="post" /></div>` : null}`
      : html`<div class="igp-kosong"><span><${Icon} n=${tab === "post" ? "igGrid" : "bookmark2"} s=${34} /></span><b>${tab === "post" ? "Belum ada postingan" : "Belum ada yang disimpan"}</b><small>${tab === "post" ? "Kabar pondok tampil di sini." : "Ketuk ikon simpan di bawah postingan untuk menyimpannya di sini."}</small></div>`}
  </div>`;
}
// ---------- v5.48 SOROTAN STORY (seperti highlight IG; dipilih Admin, tampil permanen di profil pondok) ----------
// mk_sorotan/<id> { foto (JPEG ≤600 KB), teks ≤200, judul ≤24, oleh, ts }
async function jadikanSorotan(x, judul) {
  judul = String(judul || "").trim().slice(0, 24); if (!judul) return false;
  // story di Storage dihapus otomatis setelah 2 hari → sorotan memakai salinan berkasnya sendiri
  const id = uid("so"); let foto = x.foto;
  if (diStorage(foto)) { foto = await unggahBerkas(`sorotan/${id}.jpg`, x.foto, "image/jpeg"); if (!foto) { toast("Gagal menyalin foto story. Periksa internet lalu coba lagi.", "err"); return false; } }
  const ok = await put("sorotan", id, { foto, teks: String(x.teks || "").slice(0, 200), judul, oleh: nav.user.id, ts: Date.now() }); if (ok) toast("Disimpan ke Sorotan profil pondok"); return ok;
}
function SorotanSheet({ x, onClose }) {
  const ada = [...new Set(all("sorotan").map(y => y.judul))], pilihan = [...new Set([...ada, "Kegiatan", "Tasmi'", "Khataman", "Prestasi", "Ramadhan"])].slice(0, 8);
  const [j, setJ] = useState(ada[0] || "Kegiatan");
  return html`<${Sheet} open=${true} title="Simpan ke Sorotan" onClose=${onClose}>
    <p class="small" style="margin:0 0 10px">Foto story ini tampil permanen di profil pondok, dikelompokkan per judul.</p>
    <div class="so-pilih">${pilihan.map(t => html`<button type="button" class=${t === j ? "on" : ""} onClick=${() => setJ(t)}>${t}</button>`)}</div>
    <${Field} label="Judul sorotan"><input class="in" maxlength="24" value=${j} onInput=${e => setJ(e.target.value)} /></${Field}>
    <${Btn} icon="check" disabled=${!j.trim()} onClick=${async () => { if (await jadikanSorotan(x, j)) onClose(); }}>Simpan ke Sorotan</${Btn}></${Sheet}>`;
}
function SorotanBaris() {
  useApp(); const [buka, setBuka] = useState(null), [hapus, setHapus] = useState(null);
  const l = all("sorotan").sort((a, b) => b.ts - a.ts), grup = []; l.forEach(x => { const g = grup.find(y => y.judul === x.judul); if (g) g.l.push(x); else grup.push({ judul: x.judul, l: [x] }); });
  if (!grup.length) return adminKabar() ? html`<p class="so-info">Sorotan: buka story lalu ketuk ikon simpan di atasnya agar tampil permanen di sini.</p>` : null;
  const g = buka && grup.find(y => y.judul === buka.judul), x = g ? g.l[Math.min(buka.i, g.l.length - 1)] : null;
  return html`<div class="so-baris">${grup.map(y => html`<button type="button" class="so-it" onClick=${() => setBuka({ judul: y.judul, i: 0 })}><span class="so-ring"><img src=${y.l[0].foto} alt="" loading="lazy" /></span><small>${y.judul}</small></button>`)}</div>
    ${x ? html`<div class="so-lihat" onClick=${() => (buka.i < g.l.length - 1 ? setBuka({ ...buka, i: buka.i + 1 }) : setBuka(null))}>
      <div class="sv-bar">${g.l.map((_, k) => html`<i key=${k}>${k <= buka.i ? html`<b class="penuh"></b>` : null}</i>`)}</div>
      <header class="sv-h"><b>${g.judul}<small>Sorotan · ${L.fmtTgl(L.ymd(new Date(x.ts)))}</small></b>
        ${adminKabar() ? html`<button type="button" class="sv-ib" aria-label="Hapus dari sorotan" onClick=${e => { e.stopPropagation(); setHapus(x); }}><${Icon} n="trash" s=${20} /></button>` : null}
        <button type="button" class="sv-ib" aria-label="Tutup" onClick=${e => { e.stopPropagation(); setBuka(null); }}><${Icon} n="x" s=${26} /></button></header>
      <img class="so-foto" src=${x.foto} alt=${x.teks || g.judul} />${x.teks ? html`<p class="sv-teks">${x.teks}</p>` : null}</div>` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus dari sorotan?" text="Foto ini tidak lagi tampil di profil pondok." yes="Hapus" onYes=${async () => { const h = hapus; setHapus(null); setBuka(null); if (await del("sorotan", h.id)) { hapusBerkas(h.foto); toast("Dihapus dari sorotan"); } }} onNo=${() => setHapus(null)} />`;
}

// Satu postingan (dibuka dari grid profil)
export function KabarPost({ id }) {
  useApp();
  const x = kabarItems().find(y => y.id === id), [bagi, setBagi] = useState(null), [suka, setSuka] = useState(null), [komen, setKomen] = useState(null);
  return html`<div class="ig">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button><b>Postingan</b><span class="ig-top-r"></span></header>
    ${x ? html`<${PostIG} x=${x} onBagi=${setBagi} onSuka=${setSuka} onKomen=${setKomen} />` : html`<div class="wrap"><${Empty} t="Kabar ini sudah tidak tersedia." /></div>`}
    <${BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
    ${suka ? html`<${DaftarSuka} id=${suka} onClose=${() => setSuka(null)} />` : null}
    ${komen ? html`<${KomenSheet} id=${komen} onClose=${() => setKomen(null)} />` : null}
  </div>`;
}
// v26.4 saringan Kabar: Ananda hanya untuk wali; pengingat ibadah tetap di Semua
const SARING = [["", "Semua"], ["ananda", "Ananda"], ["prestasi", "Prestasi"], ["kegiatan", "Kegiatan"], ["umum", "Pengumuman"], ["milad", "Milad"]];
const JENIS_SARING = { prestasi: ["tasmi", "khatam"], kegiatan: ["album", "kegiatan"], umum: ["resmi", "pengumuman"], milad: ["milad"] };
export const saringKabar = (l, k) => (!k ? l : k === "ananda" ? l.filter(x => x.sid && x.sid === nav.user.id) : l.filter(x => JENIS_SARING[k].includes(x.tipe)));
const KOSONG_SARING = { ananda: ["Belum ada kabar Ananda", "Selesai juz, tasmi', dan milad Ananda tampil di sini."], prestasi: ["Belum ada kabar prestasi", "Selesai juz dan tasmi' tampil di sini."], kegiatan: ["Belum ada kabar kegiatan", "Foto kegiatan pondok tampil di sini."], umum: ["Belum ada pengumuman", "Pengumuman resmi pondok tampil di sini."], milad: ["Belum ada kabar milad", "Milad santri dan ustadz tampil di sini."] };
export function SaringKabar({ v, set }) {
  const wali = nav.user && nav.user.kind === "wali";
  return html`<div class="ar-chips ig-saring" role="tablist" aria-label="Saring kabar">${SARING.filter(([k]) => k !== "ananda" || wali).map(([k, t]) => html`<button type="button" role="tab" aria-selected=${v === k} class=${v === k ? "on" : ""} onClick=${() => set(k)}>${t}</button>`)}</div>`;
}
export const KosongSaring = ({ k }) => html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>${KOSONG_SARING[k][0]}</b><small>${KOSONG_SARING[k][1]}</small></span></div>`;
export function KabarTab() {
  useApp(); useEffect(() => { tandaiKabarDilihat(); return tandaiKabarDilihat; }, []);
  const [buat, setBuat] = useState(false);
  const [sar, setSar] = useState(""), l = saringKabar(kabarItems(), sar), [n, setN] = useState(5), [bagi, setBagi] = useState(null), [suka, setSuka] = useState(null), [komen, setKomen] = useState(null), ujung = useRef(null);
  useEffect(() => { const el = ujung.current; if (!el || !("IntersectionObserver" in window)) return; const o = new IntersectionObserver(e => { if (e[0].isIntersecting) setN(v => v + 4); }, { rootMargin: "600px" }); o.observe(el); return () => o.disconnect(); }, [l.length]);
  return html`<div class="ig">
    <header class="ig-top"><b>Kabar Pondok</b><span class="ig-top-r">${nav.user && nav.user.kind === "staff" ? html`<button type="button" class="ig-ib" aria-label=${adminKabar() ? "Buat" : "Buat story"} onClick=${() => { if (adminKabar()) setBuat(true); else { const i = document.querySelector(".sb-tambah input"); i ? i.click() : null; } }}><${Icon} n="plus" s=${26} w=${2.2} /></button>` : null}
      <button type="button" class="ig-ib" aria-label="Jelajah" onClick=${() => nav.go("kabarJelajah")}><${Icon} n="search" s=${24} w=${2.1} /></button>
      ${(() => { const b = aktivitasBaru(); return html`<button type="button" class="ig-ib ig-dm" aria-label=${"Aktivitas" + (b ? ` (${b} baru)` : "")} onClick=${() => nav.go("kabarAktivitas")}><${Icon} n="heart" s=${25} w=${2} />${b ? html`<i class="ig-titik"></i>` : null}</button>`; })()}
</span></header>
    <${StoryBar} ig=${true} />
    <${SaringKabar} v=${sar} set=${k => { if (k === sar) return; setSar(k); setN(5); window.scrollTo(0, 0); }} />
    <div class="ig-feed">${l.length ? l.slice(0, n).map(x => html`<${PostIG} key=${x.id} x=${x} onBagi=${setBagi} onSuka=${setSuka} onKomen=${setKomen} />`)
      : sar ? html`<${KosongSaring} k=${sar} />` : html`<div class="kb-kosong-sec"><${Icon} n="kabar" s=${22} /><span><b>Belum ada kabar</b><small>Tasmi', selesai juz, milad, dan pengumuman tampil di sini.</small></span></div>`}
      ${l.length > n ? html`<div ref=${ujung} class="ig-muat"><${Kerangka} n=${1} jenis="post" /></div>` : l.length ? html`<p class="ig-habis">Anda sudah melihat semua kabar</p>` : null}</div>
    <${BagikanSheet} x=${bagi} onClose=${() => setBagi(null)} />
    ${suka ? html`<${DaftarSuka} id=${suka} onClose=${() => setSuka(null)} />` : null}
    ${komen ? html`<${KomenSheet} id=${komen} onClose=${() => setKomen(null)} />` : null}
    <${Sheet} open=${buat} title="Buat" onClose=${() => setBuat(false)}><div class="kb-buat">
      <button type="button" onClick=${() => { setBuat(false); setTimeout(() => { const i = document.querySelector(".sb-tambah input"); i && i.click(); }, 50); }}><span><${Icon} n="camera" s=${24} /></span><b>Story</b><small>Foto 24 jam · semua ustadz/staf</small></button>
      <button type="button" onClick=${() => { setBuat(false); nav.go("albumBaru"); }}><span><${Icon} n="igGrid" s=${24} /></span><b>Posting foto / album</b><small>Tampil di Kabar · khusus Admin</small></button></div></${Sheet}>
  </div>`;
}

// ---------------- v5.45: Jelajah, Aktivitas, tanda kabar baru ----------------
const kunciAkun = k => k + ":" + pelaku();
const bacaWaktu = k => { try { return +localStorage.getItem(kunciAkun(k)) || 0; } catch (e) { return 0; } };
const tulisWaktu = k => { try { localStorage.setItem(kunciAkun(k), String(Date.now())); } catch (e) { } window.dispatchEvent(new Event("mq-kabar-lihat")); };
export const tandaiKabarDilihat = () => tulisWaktu("mq:kabarLihat");
let _kb = { v: -1, l: [] };
const kabarCepat = () => { if (_kb.v !== S.ver) _kb = { v: S.ver, l: kabarItems() }; return _kb.l; };
// titik merah di tab Kabar: ada story orang lain yang belum dilihat, atau posting yang lebih baru dari kunjungan terakhir
export function kabarAdaBaru() {
  if (!nav.user) return false;
  const saya = pelaku(); if (grupStory().some(g => g.oleh !== saya && g.baru)) return true;
  const l = kabarCepat(), t = bacaWaktu("mq:kabarLihat"); return !!l[0] && (l[0].waktu || 0) > t;
}
// Aktivitas untuk saya: balasan & ❤ pada komentar saya, ❤ pada story saya
function aktivitasSaya() {
  const saya = pelaku(), batas = Date.now() - 30 * 864e5, out = [];
  const milikku = new Set(all("kabarKomen").filter(c => c.oleh === saya).map(c => c.id));
  all("kabarKomen").forEach(c => { if (c.balas && milikku.has(c.balas) && c.oleh !== saya && (c.ts || 0) > batas) out.push({ ts: c.ts, oleh: c.oleh, teks: "membalas komentar Anda: " + c.teks, kabar: c.kabar }); });
  all("komenSuka").forEach(x => { if (milikku.has(x.komen) && x.oleh !== saya && (x.ts || 0) > batas) { const c = get("kabarKomen", x.komen); out.push({ ts: x.ts, oleh: x.oleh, teks: "menyukai komentar Anda" + (c ? ": " + c.teks : ""), kabar: c && c.kabar }); } });
  all("storyLihat").forEach(v => { const st = get("story", v.story); if (st && st.oleh === saya && v.suka && v.oleh !== saya) out.push({ ts: v.ts, oleh: v.oleh, teks: "menyukai story Anda", story: saya }); });
  return out.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 60);
}
function aktivitasSemua() {
  const batas = Date.now() - 14 * 864e5;
  const r = all("kabarReaksi").filter(x => (x.ts || 0) > batas).map(x => ({ ts: x.ts, oleh: x.oleh, teks: "memberi Barakallah", kabar: x.kabar }));
  const k = all("kabarKomen").filter(x => (x.ts || 0) > batas).map(x => ({ ts: x.ts, oleh: x.oleh, teks: (x.balas ? "membalas: " : "berkomentar: ") + x.teks, kabar: x.kabar }));
  return [...r, ...k].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 80);
}
export const aktivitasBaru = () => { const t = bacaWaktu("mq:aktLihat"); return aktivitasSaya().filter(a => (a.ts || 0) > t).length; };

export function KabarAktivitas() {
  useApp();
  const [tab, setTab] = useState("saya"), t0 = useRef(bacaWaktu("mq:aktLihat"));
  useEffect(() => { tulisWaktu("mq:aktLihat"); }, []);
  const l = tab === "saya" ? aktivitasSaya() : aktivitasSemua(), judulKabar = {}; kabarCepat().forEach(x => { judulKabar[x.id] = x; });
  const baru = l.filter(a => tab === "saya" && (a.ts || 0) > t0.current), lama = l.filter(a => !baru.includes(a));
  const Baris = a => { const p = infoPelaku(a.oleh), kb = a.kabar && judulKabar[a.kabar];
    return html`<button type="button" class="ia-row" onClick=${() => (a.story ? nav.go("story", { oleh: a.story }) : kb ? nav.go("kabarPost", { id: a.kabar }) : null)}>
      <${FotoAv} src=${p.foto} nama=${p.nama} size=${44} /><span class="ia-t"><b>${p.nama}</b> ${a.teks} <small>${waktuRelatif(a.ts)}</small></span>
      ${kb ? html`<span class="ia-thumb"><${Poster} x=${kb} /></span>` : null}</button>`; };
  return html`<div class="ig">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button><b>Aktivitas</b><span class="ig-top-r"></span></header>
    <nav class="ia-tab" role="tablist"><button type="button" role="tab" aria-selected=${tab === "saya"} class=${tab === "saya" ? "on" : ""} onClick=${() => setTab("saya")}>Untuk Anda</button>
      <button type="button" role="tab" aria-selected=${tab === "semua"} class=${tab === "semua" ? "on" : ""} onClick=${() => setTab("semua")}>Semua kabar</button></nav>
    ${pengurusKabar() ? html`<button type="button" class="ia-lapor" onClick=${() => nav.go("laporanIsi")}><${Icon} n="flag" s=${19} /><b>Laporan konten</b><${Icon} n="right" s=${17} /></button>` : null}
    ${l.length ? html`${baru.length ? html`<p class="ia-sek">Baru</p>${baru.map(Baris)}` : null}${lama.length ? html`<p class="ia-sek">${tab === "saya" ? "Sebelumnya" : "14 hari terakhir"}</p>${lama.map(Baris)}` : null}`
      : html`<div class="igp-kosong"><span><${Icon} n="heart" s=${34} /></span><b>${tab === "saya" ? "Belum ada aktivitas untuk Anda" : "Belum ada aktivitas"}</b><small>${tab === "saya" ? "Balasan & ❤ pada komentar atau story Anda tampil di sini." : "Barakallah & komentar 14 hari terakhir tampil di sini."}</small></div>`}
  </div>`;
}

export function KabarJelajah() {
  useApp();
  const [q, setQ] = useState(""), [n, setN] = useState(30), ujung = useRef(null), kata = q.trim().toLowerCase();
  const l = kabarCepat().filter(x => !kata || (x.judul + " " + (x.isi || "") + " " + (x.rubrik || "")).toLowerCase().includes(kata));
  useEffect(() => { const el = ujung.current; if (!el || !("IntersectionObserver" in window)) return; const o = new IntersectionObserver(e => { if (e[0].isIntersecting) setN(v => v + 24); }, { rootMargin: "500px" }); o.observe(el); return () => o.disconnect(); }, [l.length]);
  return html`<div class="ig ig-prof">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button>
      <label class="ij-cari"><${Icon} n="search" s=${18} /><input type="search" placeholder="Cari kabar, nama santri, juz…" value=${q} onInput=${e => { setQ(e.target.value); setN(30); }} /></label></header>
    ${l.length ? html`<div class="igp-grid">${l.slice(0, n).map(x => { const k = komenKabar(x.id).length, r = reaksiKabar(x.id).length;
        return html`<button type="button" key=${x.id} class="igp-sel" aria-label=${x.judul} onClick=${() => nav.go("kabarPost", { id: x.id })}><${Poster} x=${x} /><span class="igp-info"><${Icon} n="heart" s=${14} /> ${r} <${Icon} n="chat" s=${14} /> ${k}</span></button>`; })}</div>
        ${l.length > n ? html`<div ref=${ujung} class="ig-muat"><${Kerangka} n=${1} jenis="post" /></div>` : null}`
      : html`<div class="igp-kosong"><span><${Icon} n="search" s=${34} /></span><b>Tidak ada kabar yang cocok</b><small>Coba kata lain, misalnya nama santri atau "juz 30".</small></div>`}
  </div>`;
}

// ---------------- v5.74 profil ringkas akun (ketuk nama/foto di Kabar, komentar, story, pesan) ----------------
let _bukaProf = null;
export const bukaProfil = (o, e) => { if (e) e.stopPropagation(); if (_bukaProf && o) _bukaProf(o); };
export function ProfilKabarHost() {
  const [o, setO] = useState(null); _bukaProf = setO;
  if (!o) return null;
  const p = infoPelaku(o), saya = pelaku(), staf = nav.user && nav.user.kind === "staff", tutup = () => setO(null);
  const tertutup = String(saya).startsWith("w_") && privatKabar(o);
  const s = p.santri, st = p.staf, baris = [];
  if (s) { const a = L.asramaAman(s.asrama); baris.push(["Wali dari", s.nama], ["Kelas", s.kelas], ["Asrama", a.nama], ["Pondok", "Pondok " + L.pondokOfSantri(s)]); }
  if (st && !tertutup) { baris.push(["Nama lengkap", st.nama]); const j = (st.roles || []).map(r => L.ROLE_LABEL[r]).filter(Boolean); if (j.length) baris.push(["Jabatan", [...new Set(j)].join(", ")]); }
  const pergi = (scr, prm) => { tutup(); nav.go(scr, prm); };
  return html`<${Sheet} open=${true} title="Profil" onClose=${tutup}>
    <div class="kpf"><${FotoAv} src=${p.foto} nama=${p.nama} size=${72} /><b>${p.nama}</b><span class="kpf-peran">${p.peran}</span></div>
    ${baris.length ? html`<div class="kpf-rows">${baris.map(([k, v]) => html`<div class="kv"><span>${k}</span><b>${v}</b></div>`)}</div>` : null}
    <div class="kpf-btn">      ${staf && s ? html`<button type="button" class="btn full ghost" onClick=${() => pergi("profilAkun", { jenis: "santri", id: s.id })}>Lihat profil santri</button>` : null}
      ${staf && st ? html`<button type="button" class="btn full ghost" onClick=${() => pergi("profilAkun", { jenis: "guru", id: st.id })}>Lihat profil lengkap</button>` : null}
      ${saya && o !== saya && !pengurusKabar() ? html`<button type="button" class="btn full ghost" onClick=${() => { tutup(); sembunyikanAkun(o, !akunSembunyi().includes(o)); }}>${akunSembunyi().includes(o) ? "Tampilkan lagi komentar dan story akun ini" : "Sembunyikan komentar dan story akun ini"}</button>` : null}</div></${Sheet}>`;
}
