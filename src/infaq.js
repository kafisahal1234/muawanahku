// Infaq pengembangan aplikasi (sukarela) lewat QRIS statis milik MuawanahQu (GoPay Merchant). Gambarnya aset_tamu/qris-infaq.png, dipotong dari kartu asli tanpa mengubah kodenya.
// Uang masuk langsung ke pemilik QRIS; aplikasi tidak mengetahui dan tidak mencatat siapa yang membayar.
// Tampil untuk ustadz dan wali saja: tidak untuk tamu, dan tidak di aplikasi toko (aturan pembayaran Google Play dan App Store).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Section, Empty, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { idGol, sudahPilih } from "./kuis_gol.js";
import { ymdWib } from "./waktu.js";
import { dariToko, diIos } from "./dalam_android.js";

export const MIN = 10000, PILIHAN = [20000, 50000, 100000, 150000, 200000, 250000];
const GAMBAR = "tamu/qris-infaq.png", NAMA = "QRIS Infaq MuawanahQu.png", IOS = /iPhone|iPad/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const rp = n => "Rp" + Number(n || 0).toLocaleString("id-ID");
export const infaqTampil = () => !dariToko() && !diIos() && !!nav.user && nav.user.kind !== "tamu";

export function Infaq() {
  const [teks, setTeks] = useState(""), [tahap, setTahap] = useState("pilih"), [berkas, setBerkas] = useState(null);
  const nominal = Number(teks.replace(/\D/g, "")), sah = nominal >= MIN, kepala = html`<${SubHeader} title="Infaq Pengembangan MuawanahQu" />`;
  // berkas disiapkan lebih dulu: lembar bagikan iPhone hanya boleh dibuka langsung dari ketukan
  useEffect(() => { let hidup = true; fetch(GAMBAR).then(r => (r.ok ? r.blob() : null)).then(b => { if (hidup && b && typeof File === "function") setBerkas(new File([b], NAMA, { type: "image/png" })); }).catch(() => { }); return () => { hidup = false; }; }, []);
  const ke = t => { setTahap(t); scrollTo(0, 0); };
  const simpan = async () => {
    if (IOS && berkas && navigator.canShare && navigator.canShare({ files: [berkas] })) { try { await navigator.share({ files: [berkas] }); } catch (e) { if (!e || e.name !== "AbortError") toast("Belum bisa disimpan. Tekan lama gambarnya, lalu pilih Simpan.", "err"); } return; }
    const a = document.createElement("a"), u = berkas ? URL.createObjectURL(berkas) : GAMBAR; a.href = u; a.download = NAMA; document.body.appendChild(a); a.click(); a.remove(); if (berkas) setTimeout(() => URL.revokeObjectURL(u), 30000); toast("Gambar QRIS disimpan");
  };
  if (!infaqTampil()) return html`${kepala}<div class="wrap"><${Card}><${Empty} t="Menu infaq tidak tersedia di sini." icon="heart" /></${Card}></div>`;
  if (tahap === "selesai") return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-hasil"><span class="inf-ic"><${Icon} n="heart" s=${32} /></span><h3>Jazakumullahu khairan</h3><p>Semoga Allah menerima infaq Anda, melapangkan rezeki Anda, dan menjadikannya amal yang terus mengalir.</p></div></${Card}><${Btn} onClick=${() => nav.back()}>Selesai</${Btn}></div>`;
  if (tahap === "bayar") return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-hasil"><small>Infaq Anda</small><b class="inf-besar">${rp(nominal)}</b></div>
      <img class="inf-qris" src=${GAMBAR} width="1080" height="1235" alt="Kode QRIS atas nama MuawanahQu" /><div class="mt12"><${Btn} icon="download" onClick=${simpan}>Simpan gambar QRIS</${Btn}></div></${Card}>
    <${Section} t="Cara membayar" /><${Card}><ol class="inf-cara"><li>Ketuk <b>Simpan gambar QRIS</b>. Bila memakai HP lain, langsung pindai kodenya.</li><li>Buka aplikasi bank atau dompet digital, lalu pilih menu bayar atau pindai QRIS.</li><li>Pilih ikon galeri, lalu ambil gambar QRIS tadi.</li><li>Pastikan nama penerimanya <b>MuawanahQu</b>.</li><li>Ketik nominal <b>${rp(nominal)}</b>, lalu bayar.</li></ol></${Card}>
    <${Btn} kind="outline" onClick=${() => ke("selesai")}>Saya sudah berinfaq</${Btn}><button type="button" class="link inf-ganti" onClick=${() => ke("pilih")}>Ganti nominal</button></div>`;
  return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-awal"><span class="inf-ic"><${Icon} n="heart" s=${28} /></span><p>MuawanahQu tetap gratis untuk semua. Bila berkenan, infaq Anda membantu pengembangannya.</p></div></${Card}>
    <${Section} t="Nominal infaq" /><label class=${"inf-isi" + (teks && !sah ? " kurang" : "")}><span>Rp</span><input inputmode="numeric" autocomplete="off" placeholder="Ketik nominal" aria-label="Nominal infaq" value=${teks} onInput=${e => { const v = e.target.value.replace(/\D/g, "").slice(0, 8), t = v ? Number(v).toLocaleString("id-ID") : ""; e.target.value = t; setTeks(t); }} /></label>
    <p class="inf-min">Minimal ${rp(MIN)}, atau pilih di bawah ini.</p>
    <div class="inf-pilih" role="group" aria-label="Pilih nominal">${PILIHAN.map(x => html`<button type="button" key=${x} class=${nominal === x ? "on" : ""} aria-pressed=${nominal === x} onClick=${() => setTeks(x.toLocaleString("id-ID"))}>${x.toLocaleString("id-ID")}</button>`)}</div>
    <${Btn} disabled=${!sah} onClick=${() => ke("bayar")}>Lanjut Pembayaran</${Btn}>
    <p class="fab-note">Sukarela, tidak memengaruhi layanan atau penilaian santri.</p></div>`;
}

// ---------- supaya mudah ditemukan (permintaan pengguna 25 Des 2026) ----------
// Beranda: kartu di bawah Menu, bila ditutup muncul lagi besok. Games, Kitab, Tajwid: pop-up saat menunya dibuka, paling banyak 3 kali sehari untuk ketiganya.
const LS_HARI = "mq:infaq-tutup", LOKAL = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
const ditutupHariIni = () => { try { return localStorage.getItem(LS_HARI) === ymdWib(); } catch (e) { return false; } };
export function KartuInfaq() {
  const [tutup, setTutup] = useState(ditutupHariIni); if (tutup || !infaqTampil()) return null;
  return html`<div class="inf-kartu"><button type="button" class="inf-buka" onClick=${() => nav.go("infaq")}><span class="inf-ic"><${Icon} n="heart" s=${20} /></span><span><b>Bantu pengembangan MuawanahQu</b><small>Infaq sukarela lewat QRIS</small></span></button>
    <button type="button" class="inf-x" aria-label="Tutup, tampilkan lagi besok" onClick=${() => { try { localStorage.setItem(LS_HARI, ymdWib()); } catch (e) { } setTutup(true); }}><${Icon} n="x" s=${18} /></button></div>`;
}
const LS_KALI = "mq:infaq-kali", MAKS = 3; // jumlah pop-up hari ini di perangkat ini: "2026-12-25:2"
const kaliIni = () => { try { const [h, n] = (localStorage.getItem(LS_KALI) || "").split(":"); return h === ymdWib() ? Number(n) || 0 : 0; } catch (e) { return MAKS; } };
const MENU = ["kuis", "fiqih", "tajwid"], sudah = new WeakSet(); // satu kali tiap menu dibuka; kembali dari halaman di dalamnya tidak dihitung membuka lagi
const kecil = () => { const g = idGol(); return !sudahPilih() || g === "balita" || g === "anak"; }; // Games mode Balita dan Anak-anak: tanpa ajakan
export function LembarInfaq() {
  useApp(); const [buka, setBuka] = useState(false), t = nav.top, boleh = !!t && MENU.includes(t.screen) && !sudah.has(t) && kaliIni() < MAKS && infaqTampil() && !(t.screen === "kuis" && kecil()) && (!LOKAL || window.__ujiInfaq);
  useEffect(() => {
    if (!boleh) return; const w = setTimeout(() => { if (nav.top !== t || document.querySelector(".sheet-bg,.pd-bg")) return; sudah.add(t); try { localStorage.setItem(LS_KALI, ymdWib() + ":" + (kaliIni() + 1)); } catch (e) { } setBuka(true); }, 700);
    return () => clearTimeout(w);
  }, [boleh, t]);
  if (!buka) return null; const tutup = () => setBuka(false);
  return html`<${Sheet} open=${true} title="Bantu pengembangan MuawanahQu" onClose=${tutup}><div class="inf-ajak"><span class="inf-ic"><${Icon} n="heart" s=${28} /></span>
    <p>Aplikasi ini gratis untuk semua. Bila berkenan, infaq Anda membantu kami terus mengembangkannya.</p>
    <${Btn} onClick=${() => { tutup(); nav.go("infaq"); }}>Infaq sekarang</${Btn}><button type="button" class="link inf-ganti" onClick=${tutup}>Nanti saja</button></div></${Sheet}>`;
}
