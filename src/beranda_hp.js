// Beranda bergaya aplikasi HP (permintaan pemilik 27 Des 2026: "yang web menyesuaikan Flutter").
// Isinya: daftar tugas bergaris waktu, lembar absen cepat, dan kotak sholat ringkas yang menempel saat digulir.
// Tidak ada data atau aturan baru di sini: tugas dari daftarTugas (s_home.js), simpan absen dari simpanAbsenHalaqah (s_tahfidz.js).
// Kotak sholat ringkas dipasang di luar .scr (portal ke body) supaya tidak ikut bergeser saat pindah layar (lihat catatan v8.70 di transisi.js).
import { useEffect, useRef, useState } from "preact/hooks";
import { createPortal } from "preact/compat";
import { html, nav, useApp, Icon, Sheet } from "./ui.js";
import { get, toast } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { bacaLokasi, statusSholat, Mundur } from "./s_sholat.js";
import { simpanAbsenHalaqah } from "./s_tahfidz.js";

export const keMenit = j => { const m = String(j || "").match(/(\d{1,2})[.:](\d{2})/); return m ? +m[1] * 60 + +m[2] : 9999; };
const berjam = x => keMenit(x.jam) < 1440;
const kiniMenit = () => { const w = L.sekarangWib(); return w.getHours() * 60 + w.getMinutes(); };
// jam "lewat" dan "Sekarang" ikut berjalan walau layar tidak disentuh
function useMenit() { const [, setT] = useState(0); useEffect(() => { const i = setInterval(() => setT(Date.now()), 30000); return () => clearInterval(i); }, []); return kiniMenit(); }
// tugas wajib berjam paling awal yang belum selesai
const tugasBerikut = l => l.filter(x => !x.ok && !x.info && berjam(x)).sort((a, b) => keMenit(a.jam) - keMenit(b.jam))[0] || null;

// ---------- Tugas hari ini ----------
// Hanya yang belum selesai; semuanya beres = bagiannya hilang (pimpinan tetap punya baris Keadaan pondok). Tanpa bilah melayang di atas tab bawah.
export const tugasSisa = l => l.filter(x => !x.ok);
export function DaftarTugas({ l: semua, onTugas, bawah }) {
  const kini = useMenit(), [buka, setBuka] = useState(false), l = tugasSisa(semua);
  if (!l.length) return bawah ? html`<section class="tg-kartu" aria-label="Tugas hari ini">${bawah}</section>` : null;
  const n = l.filter(x => !x.info).length, jadi = tugasBerikut(l);
  // ringkas: 4 baris pertama; menurut jam, lalu yang tanpa jam di bawah garis
  const tampil = buka ? l : l.slice(0, 4), waktu = tampil.filter(berjam), tanpa = tampil.filter(x => !berjam(x));
  const baris = x => html`<li><button type="button" class=${"tg-row" + (x.info ? " info" : "") + (x === jadi ? " kini" : "")} onClick=${() => onTugas(x)}>
      <span class="tg-w">${berjam(x) ? html`<span class=${"tg-jam" + (!x.info && keMenit(x.jam) <= kini ? " lewat" : "")}>${x.jam}</span>` : null}</span>
      <span class="tg-cek" aria-hidden="true">${x.info ? html`<${Icon} n="star" s=${13} w=${2.4} />` : null}</span>
      <span class="tg-t"><b>${x.t}</b><small>${x.s}</small></span><${Icon} n="right" s=${18} /><span class="sr-only">${x.info ? "" : "Belum"}</span></button></li>`;
  return html`<section class="tg-kartu" aria-label="Tugas hari ini">
    <div class="tg-kepala"><b>Tugas hari ini</b>${n ? html`<span>${n} belum selesai</span>` : null}</div>
    ${waktu.length ? html`<ul class="tg-list tg-waktu">${waktu.map(baris)}</ul>` : null}
    ${tanpa.length ? html`<ul class="tg-list tg-tanpa">${tanpa.map(baris)}</ul>` : null}
    ${l.length > 4 ? html`<button type="button" class="tg-lagi" aria-expanded=${buka} onClick=${() => setBuka(!buka)}>${buka ? "Ringkas" : `Lihat semua (${l.length})`}<${Icon} n=${buka ? "up" : "down"} s=${16} w=${2.4} /></button>` : null}
    ${bawah || null}</section>`;
}

// ---------- lembar absen halaqah ----------
const SEMUA_ST = [["H", "Hadir"], ["T", "Terlambat"], ["S", "Sakit"], ["I", "Izin"], ["A", "Alpa"]], NAMA = Object.fromEntries(SEMUA_ST);
export function LembarAbsen({ sesi, onClose }) {
  useApp();
  const tgl = useRef(L.today()).current, STATUS = SEMUA_ST.filter(x => L.opsiAbsen(tgl).includes(x[0])), a = L.halaqahOf(me().id), list = a ? L.santriHalaqah(a.id) : [], sudah = a && get("absenHalaqah", L.halaqahKey(a.id, tgl, sesi));
  const jam = L.jamSesi(sesi), surat = s => L.suratPada(s.id, tgl, jam), awal = useRef(null); if (!awal.current) awal.current = Object.fromEntries(list.map(s => [s.id, L.absenAwal(s.id, tgl, jam)]));
  const [st, setSt] = useState(awal.current), [sibuk, setSibuk] = useState(false);
  const isi = s => st[s.id] || L.absenAwal(s.id, tgl, jam), rekap = STATUS.map(([k, t]) => [list.filter(s => isi(s) === k).length, t]).filter(x => x[0]).map(x => `${x[0]} ${x[1].toLowerCase()}`).join(", ");
  const simpan = async () => { if (sibuk) return; setSibuk(true); const ok = await simpanAbsenHalaqah({ a, tgl, sesi, list, st: Object.fromEntries(list.map(s => [s.id, isi(s)])), awal: awal.current });
    if (ok) { toast(`Absen ${sesi} tersimpan`); onClose(); } else setSibuk(false); }; // gagal: lembar tetap terbuka, isian tidak hilang
  if (sudah && !sibuk) return html`<${Sheet} open=${true} title=${`Absen halaqah ${sesi}`} onClose=${onClose}><p class="bb-ab-k">${`Absen ${sesi} sudah diisi`}</p>
    <button type="button" class="btn primary full" onClick=${() => { onClose(); nav.go("absenHalaqah", { sesi }); }}>Buka</button></${Sheet}>`;
  return html`<${Sheet} open=${true} title=${`Absen halaqah ${sesi}`} onClose=${onClose}><p class="bb-ab-k">${STATUS.length > 4 ? "Ketuk hanya santri yang terlambat (T) atau tidak hadir" : "Ketuk hanya santri yang tidak hadir"}</p>
    <ul class=${"bb-ab" + (STATUS.length > 4 ? " o5" : "")}>${list.map(s => { const v = isi(s), ket = L.absenKet(s.id, tgl, jam), kc = L.ketSurat(surat(s)); if (kc) return html`<li key=${s.id}><span class="bb-ab-n"><b>${s.nama}</b><small class=${"s-" + v}>${kc}</small></span><span class="ab9-k"><${Icon} n="lock" s=${15} />Terisi sendiri</span></li>`; return html`<li key=${s.id}><span class="bb-ab-n"><b>${s.nama}</b><small class=${"s-" + v}>${NAMA[v]}${ket && v !== "H" ? html`<span> · ${ket}</span>` : null}</small></span>
      <span class="bb-ab-s" role="group" aria-label=${"Kehadiran " + s.nama}>${STATUS.map(([k, t]) => html`<button type="button" class=${v === k ? "on s-" + k : ""} aria-pressed=${v === k} aria-label=${t} onClick=${() => setSt({ ...st, [s.id]: k })}>${k}</button>`)}</span></li>`; })}</ul>
    <div class="bb-ab-kaki"><button type="button" class="btn primary full" disabled=${sibuk || !list.length} onClick=${simpan}>${sibuk ? "Menyimpan…" : `Simpan · ${rekap}`}</button></div></${Sheet}>`;
}

// ---------- kotak sholat ringkas yang menempel di atas saat digulir ----------
// Kafi, 27 Des 2026: kotak putih bergaris emas seperti di Beranda umum itulah yang benar, bukan baris hijau polos. Bentuknya memakai gaya .tmb yang sama (publik.js).
export function KotakTempel() {
  const [on, setOn] = useState(false), tanda = useRef(null);
  useEffect(() => { const el = tanda.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(e => { const x = e[e.length - 1]; setOn(!x.isIntersecting && x.boundingClientRect.top < 0); }); io.observe(el); return () => io.disconnect(); }, []);
  const lok = bacaLokasi(), s = statusSholat(lok);
  return html`<i class="bb-tanda" ref=${tanda} aria-hidden="true"></i>${createPortal(html`<button type="button" class=${"tmb bb-tmb" + (on ? " on" : "")} tabindex=${on ? 0 : -1} aria-hidden=${!on} aria-label=${`${s.nx} pukul ${s.jamNx} ${s.zona}. Buka jadwal sholat`} onClick=${() => nav.go("sholat")}>
    <span class="tmb-k"><img src="tamu/lambang.webp?v=1" alt="" /><b>Kampung Qur'an <u>Al Muawanah</u></b><span><strong>${s.nx} ${s.jamNx.replace(":", ".")} ${s.zona}</strong><small><${Mundur} lok=${lok} /></small></span></span></button>`, document.body)}`;
}
