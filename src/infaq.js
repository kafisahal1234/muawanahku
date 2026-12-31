// Infaq pengembangan aplikasi (sukarela) lewat QRIS statis milik MuawanahQu (GoPay Merchant). Gambarnya aset_tamu/qris-infaq.png, dipotong dari kartu asli tanpa mengubah kodenya.
// Uang masuk langsung ke pemilik QRIS dan aplikasi tidak mengetahuinya: pemberi mengirim konfirmasi (nama dan nomor HP boleh kosong), Admin mencocokkannya di infaq_admin.js.
// Tampil untuk ustadz, wali, dan tamu (permintaan pengguna 25 Des 2026); tidak di aplikasi toko (aturan pembayaran Google Play dan App Store).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Section, Empty, Sheet, Field, Kerangka, Logo, inisial } from "./ui.js";
import { S, all, put, toast, uid, segarkanTampilan } from "./store.js";
import { waNomor } from "./logic.js";
import { compressImage } from "./common.js";
import { tulisDoc, uidSaya, dengarTerbaru } from "./cloud.js";
import { idGol, sudahPilih } from "./kuis_gol.js";
import { ymdWib, fmtMasehi } from "./waktu.js";
import { dariToko, diIos } from "./dalam_android.js";

export const MIN = 10000, PILIHAN = [20000, 50000, 100000, 150000, 200000, 250000];
const GAMBAR = "tamu/qris-infaq.png", NAMA = "QRIS Infaq MuawanahQu.png", IOS = /iPhone|iPad/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const tglBulan = ymd => fmtMasehi(ymd).split(", ")[1]; // 29 Desember 2026
export const rp = n => "Rp" + Number(n || 0).toLocaleString("id-ID");
// kotak rupiah: hanya angka, titik ribuan dipasang sendiri
export const angkaInput = e => { const v = e.target.value.replace(/\D/g, "").slice(0, 8), t = v ? Number(v).toLocaleString("id-ID") : ""; e.target.value = t; return t; };
export const infaqTampil = () => !dariToko() && !diIos() && !!nav.user;
const tutupToko = kepala => html`${kepala}<div class="wrap"><${Card}><${Empty} t="Menu infaq tidak tersedia di sini." icon="heart" /></${Card}></div>`;
const tamu = () => !!nav.user && nav.user.kind === "tamu";
// tamu tidak memakai antrean akun: langsung ke database, atau gagal dengan pesan
const simpanDi = async (kol, id, d) => { if (!tamu() || (LOKAL && !S.cloud)) return put(kol, id, d);
  try { if (!S.cloud || !uidSaya()) throw 0; await tulisDoc(kol, id, d); return true; } catch (e) { toast("Konfirmasi belum terkirim. Periksa sinyal, lalu coba lagi.", "err"); return false; } };

// isian disimpan di HP selama membayar: pindah ke aplikasi bank bisa membuat halaman ini dimuat ulang (paling lama 1 hari)
const LS_DRAF = "mq:infaq-draf", simpanDraf = d => { try { d ? localStorage.setItem(LS_DRAF, JSON.stringify(d)) : localStorage.removeItem(LS_DRAF); } catch (e) { } };
const bacaDraf = () => { try { const d = JSON.parse(localStorage.getItem(LS_DRAF) || "null"); return d && d.f && Date.now() - d.ts < 864e5 ? d : null; } catch (e) { return null; } };

// ---------- halaman pembuka (permintaan pemilik 29 Des 2026): tujuan, dua tombol, dan riwayat; nominal diisi di layar infaqIsi ----------
// Yang pembayarannya belum selesai (ada draf) langsung ke langkah bayar. Kembali dari layar isian ke sini tetap menampilkan pembuka.
const dibuka = new WeakSet();
export function Infaq() {
  const [bayar] = useState(() => { const t = nav.top; if (t && dibuka.has(t)) return false; if (bacaDraf()) return true; if (t) dibuka.add(t); return false; });
  return bayar ? html`<${InfaqIsi} />` : html`<${Pembuka} />`;
}
function Pembuka() {
  useApp(); const [n, setN] = useState(20), kepala = html`<${SubHeader} title="Infaq" />`; if (!infaqTampil()) return tutupToko(kepala);
  const l = S.ready ? pemberi() : [];
  return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-buka"><div class="inf-nama"><${Logo} s=${56} /><h2>Infaq Pengembangan MuawanahQu</h2></div>
      <p>Khusus untuk merawat dan mengembangkan aplikasi MuawanahQu: biaya server, perbaikan, dan fitur baru.</p><p><b>Insyaallah jadi amal jariyah:</b> setiap hafalan yang dicatat dan ibadah yang terbantu, semoga pahalanya mengalir untuk Anda.</p>
      <${Btn} onClick=${() => nav.go("infaqIsi")}>Infaq sekarang</${Btn}><${Btn} kind="outline" icon="koran" onClick=${() => nav.go("infaqKabar")}>Lihat kabar terbaru</${Btn}></div></${Card}>
    <${Card}><div class="inf-rw-h"><h3>Riwayat Infaq</h3>${l.length ? html`<small>Terbaru</small>` : null}</div>
      ${!S.ready || (S.cloud && !_siap) ? html`<${Kerangka} n=${3} />` : !l.length ? html`<${Empty} t=${LOKAL || S.cloud ? "Belum ada infaq yang tercatat. Infaq Anda bisa menjadi yang pertama." : "Riwayat belum bisa dimuat. Periksa sinyal, lalu coba lagi."} icon="heart" />`
        : html`<ul class="inf-rw">${l.slice(0, n).map(x => html`<li key=${x.id}><span class="inf-in" aria-hidden="true">${inisial(x.nama)}</span><span><b data-asli>${x.nama}</b><span>Berinfaq sebesar ${rp(x.jml)}</span><small>${tglBulan(ymdWib(x.ts))}</small></span></li>`)}</ul>`}
      ${l.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 30)}>Tampilkan lagi</${Btn}>` : null}</${Card}></div>`;
}
export function InfaqIsi() {
  const [draf] = useState(bacaDraf), [teks, setTeks] = useState(draf ? draf.teks : ""), [tahap, setTahap] = useState(draf ? "bayar" : "pilih"), [gagal, setGagal] = useState(false), [bukti, setBukti] = useState(""), [berkas, setBerkas] = useState(null), [f, setF] = useState(draf ? draf.f : { nama: "", sembunyi: false, hp: "", email: "" }), [sibuk, setSibuk] = useState(false);
  const nominal = Number(teks.replace(/\D/g, "")), sah = nominal >= MIN, kepala = html`<${SubHeader} title="Infaq Pengembangan MuawanahQu" />`;
  // berkas disiapkan lebih dulu: lembar bagikan iPhone hanya boleh dibuka langsung dari ketukan
  useEffect(() => { let hidup = true; fetch(GAMBAR).then(r => (r.ok ? r.blob() : null)).then(b => { if (hidup && b && typeof File === "function") setBerkas(new File([b], NAMA, { type: "image/png" })); }).catch(() => { }); return () => { hidup = false; }; }, []);
  const ke = t => { setTahap(t); scrollTo(0, 0); };
  const simpan = async () => {
    if (IOS && berkas && navigator.canShare && navigator.canShare({ files: [berkas] })) { try { await navigator.share({ files: [berkas] }); } catch (e) { if (!e || e.name !== "AbortError") toast("Belum bisa disimpan. Tekan lama gambarnya, lalu pilih Simpan.", "err"); } return; }
    const a = document.createElement("a"), u = berkas ? URL.createObjectURL(berkas) : GAMBAR; a.href = u; a.download = NAMA; document.body.appendChild(a); a.click(); a.remove(); if (berkas) setTimeout(() => URL.revokeObjectURL(u), 30000); toast("Gambar QRIS disimpan");
  };
  const kirim = async () => {
    setSibuk(true); const id = uid("inf"), ok = (!bukti || await simpanDi("infaqBukti", id, { foto: bukti, ts: Date.now() })) && await simpanDi("infaq", id, { bukti: !!bukti, nama: f.nama.trim().slice(0, 60), sembunyi: !!f.sembunyi, hp: f.hp.trim().slice(0, 20), email: f.email.trim().slice(0, 120), ket: "", jml: nominal, ts: Date.now(), peran: nav.user.kind === "wali" || tamu() ? nav.user.kind : "staff", status: "baru" });
    setSibuk(false); if (ok) selesai(); else setGagal(true);
  }, isi = k => e => setF({ ...f, [k]: e.target.value }), selesai = () => { simpanDraf(null); ke("selesai"); };
  const pilihBukti = async e => { const b = e.target.files && e.target.files[0]; e.target.value = ""; if (!b) return; try { const d = await compressImage(b, 1400, 0.75); if (d.length > 580000) throw 0; setBukti(d); } catch (x) { toast("Gambar ini belum bisa dibaca. Coba tangkapan layar yang lain.", "err"); } };
  const lanjut = () => {
    if (f.nama.trim().length < 2) return toast("Tulis nama Anda dulu.", "err"); if (f.hp.trim() && !waNomor(f.hp)) return toast("Nomor HP belum benar. Contoh: 0812 3456 7890", "err"); if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return toast("Alamat email belum benar.", "err");
    simpanDraf({ teks, f, ts: Date.now() }); ke("bayar");
  };
  if (!infaqTampil()) return tutupToko(kepala);
  if (tahap === "selesai") return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-hasil"><span class="inf-ic"><${Icon} n="heart" s=${32} /></span><h3>Jazakumullahu khairan</h3><p>Semoga Allah menerimanya dan melapangkan rezeki Anda.</p></div></${Card}><${Btn} onClick=${() => nav.back()}>Selesai</${Btn}></div>`;
  if (tahap === "bayar") return html`${kepala}<div class="wrap inf"><${Card}><div class="inf-hasil"><small>Infaq Anda</small><b class="inf-besar">${rp(nominal)}</b></div>
      <img class="inf-qris" src=${GAMBAR} width="1080" height="1235" alt="Kode QRIS atas nama MuawanahQu" /><div class="mt12"><${Btn} icon="download" onClick=${simpan}>Simpan gambar QRIS</${Btn}></div></${Card}>
    <${Section} t="Cara membayar" /><${Card}><ol class="inf-cara"><li>Ketuk <b>Simpan gambar QRIS</b>. Bila memakai HP lain, langsung pindai kodenya.</li><li>Buka aplikasi bank atau dompet digital, lalu pilih menu bayar atau pindai QRIS.</li><li>Pilih ikon galeri, lalu ambil gambar QRIS tadi.</li><li>Pastikan nama penerimanya <b>MuawanahQu</b>.</li><li>Ketik nominal <b>${rp(nominal)}</b>, lalu bayar.</li></ol></${Card}>
    <${Section} t="Bukti pembayaran" /><${Card}><p class="inf-ket" style="margin:0 0 10px">Unggah buktinya agar lebih cepat diterima. Hanya dilihat pengelola aplikasi.</p>
      ${bukti ? html`<img class="inf-bukti" src=${bukti} alt="Bukti pembayaran" />` : null}<label class="btn outline full pilih-berkas"><${Icon} n="upload" s=${19} />${bukti ? "Ganti gambar" : "Pilih gambar"}<input type="file" accept="image/*" class="sr-only" onChange=${pilihBukti} /></label></${Card}>
    <${Btn} disabled=${sibuk} onClick=${kirim}>${sibuk ? "Mengirim…" : bukti ? "Kirim bukti" : "Saya sudah berinfaq"}</${Btn}>${gagal ? html`<button type="button" class="link inf-ganti" onClick=${selesai}>Tutup tanpa mengirim</button>` : null}<button type="button" class="link inf-ganti" onClick=${() => { simpanDraf(null); ke("pilih"); }}>Ubah isian</button></div>`;
  return html`${kepala}<div class="wrap inf"><${Section} t="Nominal infaq" /><label class=${"inf-isi" + (teks && !sah ? " kurang" : "")}><span>Rp</span><input inputmode="numeric" autocomplete="off" placeholder="Ketik nominal" aria-label="Nominal infaq" value=${teks} onInput=${e => setTeks(angkaInput(e))} /></label>
    <p class="inf-min">Minimal ${rp(MIN)}, atau pilih di bawah ini.</p>
    <div class="inf-pilih" role="group" aria-label="Pilih nominal">${PILIHAN.map(x => html`<button type="button" key=${x} class=${nominal === x ? "on" : ""} aria-pressed=${nominal === x} onClick=${() => setTeks(x.toLocaleString("id-ID"))}>${x.toLocaleString("id-ID")}</button>`)}</div>
    <${Section} t="Atas nama" /><${Card}><${Field} label=${html`Nama <i class="inf-wajib">*</i>`}><input class="in" maxlength="60" autocomplete="name" placeholder="Tulis nama" value=${f.nama} onInput=${isi("nama")} /></${Field}>
      <label class="inf-cek"><input type="checkbox" checked=${f.sembunyi} onChange=${e => setF({ ...f, sembunyi: e.target.checked })} /><span>Sembunyikan nama saya</span></label>
      ${f.sembunyi ? html`<p class="inf-ket">Tertulis Hamba Allah. Nama asli hanya dilihat pengelola aplikasi.</p>` : null}</${Card}>
    <${Section} t="Kontak (boleh kosong)" /><${Card}><${Field} label="Nomor HP"><input class="in" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="Tulis nomor HP" value=${f.hp} onInput=${isi("hp")} /></${Field}>
      <${Field} label="Email"><input class="in" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="Tulis email" value=${f.email} onInput=${isi("email")} /></${Field}><p class="inf-ket">Hanya dilihat pengelola aplikasi.</p></${Card}>
    <${Btn} disabled=${!sah} onClick=${lanjut}>Lanjut Pembayaran</${Btn}>
    <p class="fab-note">Berapa pun nilainya, jazakumullahu khairan.</p></div>`;
}

// ---------- supaya mudah ditemukan (permintaan pengguna 25 Des 2026) ----------
// Beranda (tamu dan akun): banner yang selalu tampil, tanpa tombol tutup (permintaan pemilik 29 Des 2026). Games, Kitab, Tajwid: pop-up saat menunya dibuka, paling banyak 3 kali sehari untuk ketiganya.
export const LOKAL = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
export function KartuInfaq() {
  if (!infaqTampil()) return null;
  return html`<div class="inf-sek"><button type="button" class="inf-banner" onClick=${() => nav.go("infaq")}><span class="inf-bt"><b>Milik kita bersama, mari jaga bersama</b><small>Yuk, infaq untuk MuawanahQu</small><i>Mulai ${rp(MIN)}</i></span><img src="tamu/banner-infaq.webp" width="450" height="396" alt="" decoding="async" /></button></div>`;
}
// ---------- infaq terbaru: mk_infaqTampil/<id> {nama, jml, ts}, ditulis Admin saat uangnya ditandai masuk (infaq_admin.js); untuk ustadz, wali, dan tamu ----------
export const TANPA_NAMA = "Hamba Allah";
let _dengar = null, _untuk = "", _siap = false; // _siap: riwayatnya sudah dijawab server
function pemberi() {
  if (!nav.user) return [];
  const k = nav.user.kind + ":" + nav.user.id;
  if (S.cloud && _untuk !== k) { if (_dengar) _dengar(); _untuk = k; _siap = false; S.data.infaqTampil = {}; _dengar = dengarTerbaru("infaqTampil", "ts", 50, (d, e) => { _siap = true; if (e || !d) return segarkanTampilan(); S.data.infaqTampil = Object.fromEntries(d.map(x => [x.id, x])); segarkanTampilan(); }); }
  return all("infaqTampil").sort((a, b) => b.ts - a.ts);
}
// Kapsul kecil di atas tab bawah (pilihan pemilik 30 Des 2026): paling banyak 3 infaq terbaru, tampil bersamaan sebagai kapsul terpisah begitu aplikasi dibuka, hilang sendiri 7 detik,
// tanpa tombol X. Digeser = semuanya ditutup, ditekan = halaman Infaq. Hanya infaq yang umurnya paling lama 7 hari sejak didonasikan, sekali tiap aplikasi dibuka.
const LAMA = 7000, BANYAK = 3, PEKAN = 7 * 864e5; let sudahTampil = false, geserTadi = false; // geserTadi: klik yang menyusul geseran pendek tidak membuka halaman
const sepekan = () => pemberi().filter(y => Date.now() - y.ts <= PEKAN).slice(0, BANYAK);
const tenang = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
function KapsulInfaq() {
  useApp(); const [l, setL] = useState([]), el = useRef(null), jari = useRef(null), waktu = useRef(0), tampil = l.length > 0, boleh = !nav.top && !nav.splash, siap = boleh && !sudahTampil && S.ready && infaqTampil() && sepekan().length > 0;
  useEffect(() => {
    if (!siap) return; let w;
    const mulai = () => { if (document.hidden || document.querySelector(".sheet-bg,.pd-bg,.fm")) { w = setTimeout(mulai, 1500); return; } sudahTampil = true; setL(sepekan()); };
    w = setTimeout(mulai, 700); return () => clearTimeout(w);
  }, [siap]);
  // mengecil dan memudar, atau meneruskan arah geseran jari
  const tutup = arah => { clearTimeout(waktu.current); const e = el.current, k = () => setL([]); if (!e || !e.animate || tenang()) return k();
    const a = e.animate([{ transform: e.style.transform || "none", opacity: 1 }, { transform: arah ? `translate3d(${arah[0]}px,${arah[1]}px,0)` : "scale(.82)", opacity: 0 }], { duration: arah ? 180 : 260, easing: arah ? "ease-out" : "cubic-bezier(.4,0,1,1)", fill: "forwards" }); a.onfinish = k; setTimeout(k, 400); };
  const hitung = () => { clearTimeout(waktu.current); waktu.current = setTimeout(() => tutup(), LAMA); };
  useEffect(() => { if (!tampil) return; hitung(); return () => clearTimeout(waktu.current); }, [tampil]);
  useEffect(() => { if (tampil && !boleh) setL([]); }, [boleh]);
  if (!tampil || !boleh) return null;
  const turun = e => { jari.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, geser: false }; clearTimeout(waktu.current); };
  const gerak = e => { const g = jari.current; if (!g) return; g.dx = e.clientX - g.x; g.dy = Math.max(0, e.clientY - g.y); if (!g.geser && Math.hypot(g.dx, g.dy) > 8) { g.geser = true; try { el.current.setPointerCapture(e.pointerId); } catch (z) { } } if (g.geser) el.current.style.transform = `translate3d(${g.dx}px,${g.dy}px,0)`; };
  const lepas = e => { const g = jari.current; jari.current = null; if (!g) return; if (g.geser) { geserTadi = true; setTimeout(() => { geserTadi = false; }, 60); }
    if (e.type === "pointerup" && Math.max(Math.abs(g.dx), g.dy) > 44) return tutup(Math.abs(g.dx) > g.dy ? [Math.sign(g.dx) * 260, 0] : [0, 90]); el.current.style.transform = ""; hitung(); };
  return html`<div class="inf-kapsul" role="status" data-tanpa-tarik><div ref=${el} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${lepas} onPointerCancel=${lepas}>
    ${l.map(x => html`<button type="button" key=${x.id} onClick=${() => { if (geserTadi) return; setL([]); nav.go("infaq"); }}><i aria-hidden="true"><${Icon} n="heart" s=${12} /></i><b data-asli>${x.nama}</b><span>infaq</span><em>${rp(x.jml)}</em></button>`)}</div></div>`;
}
const LS_KALI = "mq:infaq-kali", MAKS = 3; // jumlah pop-up hari ini di perangkat ini: "2026-12-25:2"
const kaliIni = () => { try { const [h, n] = (localStorage.getItem(LS_KALI) || "").split(":"); return h === ymdWib() ? Number(n) || 0 : 0; } catch (e) { return MAKS; } };
// menu tamu memisahkan Fiqih dan Kitab (`maktabah`)
const MENU = ["kuis", "fiqih", "tajwid"], sudah = new WeakSet(); // satu kali tiap menu dibuka; kembali dari halaman di dalamnya tidak dihitung membuka lagi
const kecil = () => { const g = idGol(); return !sudahPilih() || g === "balita" || g === "anak"; }; // Games mode Balita dan Anak-anak: tanpa ajakan
export const LembarInfaq = () => html`<${KapsulInfaq} /><${Ajakan} />`;
function Ajakan() {
  useApp(); const [buka, setBuka] = useState(false), t = nav.top, boleh = !!t && (MENU.includes(t.screen) || (t.screen === "maktabah" && tamu() && nav.depth === 1)) && !sudah.has(t) && kaliIni() < MAKS && infaqTampil() && !(t.screen === "kuis" && kecil()) && (!LOKAL || window.__ujiInfaq);
  useEffect(() => {
    if (!boleh) return; const w = setTimeout(() => { if (nav.top !== t || document.querySelector(".sheet-bg,.pd-bg")) return; sudah.add(t); try { localStorage.setItem(LS_KALI, ymdWib() + ":" + (kaliIni() + 1)); } catch (e) { } setBuka(true); }, 700);
    return () => clearTimeout(w);
  }, [boleh, t]);
  if (!buka) return null; const tutup = () => setBuka(false);
  return html`<${Sheet} open=${true} title="MuawanahQu milik kita bersama" onClose=${tutup}><div class="inf-ajak"><span class="inf-ic"><${Icon} n="heart" s=${28} /></span>
    <p>Kita pakai bersama, mari kita jaga bersama. Sedikit dari Anda, insyaallah jadi amal jariyah.</p>
    <${Btn} onClick=${() => { tutup(); nav.go("infaq"); }}>Infaq sekarang</${Btn}><button type="button" class="link inf-ganti" onClick=${tutup}>Nanti saja</button></div></${Sheet}>`;
}
