// v9.45 Masuk dengan Face ID / sidik jari (passkey) + kunci aplikasi. Semua akun: staf & wali.
// Wajah dan sidik jari diperiksa HP sendiri dan tidak pernah dikirim; server hanya memeriksa tanda tangan HP (functions/src/sidik.mjs).
// Di HP: mq:sidik = [{ pemilik (id staf | w_<santri>), kunci, nama, ts, ikat }] · mq:kunci-app = { <pemilik>: 1 }
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Section, Sheet, Confirm, Empty, Kerangka } from "./ui.js";
import { S, toast, siapDb, pakaiSesiServer, segarkanTampilan } from "./store.js";
import * as L from "./logic.js";
import { kini } from "./waktu.js";
import { namaHP } from "./galat.js";
import { pelaku } from "./kabar.js";
import { dengarTerbaru, dengarDoc, tulisDoc, hapusDoc, uidPerangkat } from "./cloud.js";

const LS = "mq:sidik", LS_KUNCI = "mq:kunci-app", LS_TUTUP = "mq:sidik-tutup", SS_BUKA = "mq:app-terbuka", JEDA_KUNCI = 5 * 60e3;
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
export const diHP = () => baca(LS, []);
const catatan = p => diHP().find(x => x.pemilik === p) || null;
const catat = (pemilik, kunci, nama, ikat) => tulis(LS, [{ pemilik, kunci, nama: nama || "", ts: Date.now(), ikat: ikat || "" }, ...diHP().filter(x => x.pemilik !== pemilik)].slice(0, 6));
const lupakan = p => { tulis(LS, diHP().filter(x => x.pemilik !== p)); const k = baca(LS_KUNCI, {}); delete k[p]; tulis(LS_KUNCI, k); };
export const namaAkun = () => { const u = nav.user; return u.kind === "wali" ? "Wali " + L.santriAman(u.id).nama : L.staffAman(u.id).nama; };
export const tandaSandi = () => String((S.sesi && S.sesi.h) || "").slice(0, 12); // hanya untuk tahu "kata sandi sudah berganti"

// ---------- akun terakhir di perangkat ini: layar masuk cukup meminta kata sandi ----------
// mq:akun-akhir = { u: username | NIS, nama } (nama hanya untuk staf; nama santri bagian kata sandi wali, jadi tidak disimpan). Kata sandi tidak pernah disimpan.
const LS_AKHIR = "mq:akun-akhir";
export const akunAkhir = () => { const x = baca(LS_AKHIR, null); return x && x.u ? x : null; };
// yang tampil hanya sebagian: sya•••• / ••••029 (angka depan NIS sama untuk semua santri, jadi yang tampil angka belakang)
export const samarkanAkun = u => { const t = String(u || ""), n = Math.min(3, Math.floor(t.length / 2)); return /^\d+$/.test(t) ? "••••" + t.slice(t.length - n) : t.slice(0, n) + "••••"; };
export const lupakanAkhir = () => { try { localStorage.removeItem(LS_AKHIR); } catch (e) { } };
export function ingatAkun() {
  const k = nav.user; if (!k || (k.kind !== "staff" && k.kind !== "wali")) return;
  const d = k.kind === "wali" ? L.santriById(k.id) : L.staffById(k.id), u = d && String((k.kind === "wali" ? d.nis : d.username) || "").trim(); if (!u) return;
  const b = { u, nama: k.kind === "wali" ? "" : namaAkun() }, a = akunAkhir(); if (!a || a.u !== b.u || a.nama !== b.nama) tulis(LS_AKHIR, b);
}

// ---------- alat di HP ini ----------
const UA = navigator.userAgent || "", IPAD = /iPad/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), IPHONE = /iPhone/.test(UA);
export const DI_APP_IOS = /MuawanahQuiOS/.test(UA);
const poni = () => Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) > 2; // iPhone tanpa tombol bulat = Face ID
export const CARA = IPHONE ? (poni() ? "Face ID" : "Touch ID") : IPAD ? "Face ID atau Touch ID" : /Macintosh/.test(UA) ? "Touch ID" : /Windows/.test(UA) ? "Windows Hello" : "sidik jari";
export const IKON = IPHONE && poni() ? "wajah" : "sidik";
let _ada = null; // null = belum diketahui
export const adaAlat = async () => { if (_ada === null) { try { _ada = !!(self.isSecureContext && self.PublicKeyCredential && navigator.credentials && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch (e) { _ada = false; } } return _ada; };
const useAlat = () => { const [a, setA] = useState(_ada); useEffect(() => { let hidup = true; adaAlat().then(x => hidup && setA(x)); return () => { hidup = false; }; }, []); return a; };

const b64 = b => { let s = ""; new Uint8Array(b).forEach(x => (s += String.fromCharCode(x))); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const dari64 = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const teks = s => new TextEncoder().encode(s);

// ---------- bicara dengan server ----------
const PESAN = { sandi: "Kata sandi akun ini sudah diganti. Masuk sekali dengan kata sandi yang baru, setelah itu ini bisa dipakai lagi.", asing: "HP ini belum terdaftar atau sudah dihapus dari akun. Masuk dengan kata sandi, lalu aktifkan lagi di menu Akun.",
  akun: "Akun ini sudah tidak aktif. Hubungi Admin pondok.", sesi: "Sesi berakhir. Masuk lagi dengan kata sandi, lalu coba lagi.", basi: "Waktunya habis. Coba sekali lagi.", rusak: "Tidak bisa dikenali. Coba sekali lagi, atau masuk dengan kata sandi.", server: "Server sedang bermasalah. Masuk dengan kata sandi dulu." };
const gagal = (pesan, kode) => Object.assign(new Error(pesan), { kode });
const idBaru = () => b64(crypto.getRandomValues(new Uint8Array(15)));
export async function siapkan(aksi) {
  if (navigator.onLine === false) throw gagal("Tidak ada internet. Coba lagi saat ada sinyal.", "luring");
  if (!(await siapDb()) || !uidPerangkat()) throw gagal("Belum tersambung ke database pondok. Periksa internet, lalu coba lagi.", "luring");
  const uid = uidPerangkat(), id = idBaru(), ts = Math.round(kini());
  // server menghitung tantangan yang sama: jawaban HP hanya berlaku untuk permintaan ini
  return { uid, id, ts, aksi, tantangan: new Uint8Array(await crypto.subtle.digest("SHA-256", teks(`mq-sidik|${aksi}|${uid}|${id}|${ts}`))) };
}
export async function kirim(m, isi = {}, kol = "sidikMinta", psn = PESAN) {
  const jalur = `${kol}/${m.uid}/m`;
  try { await tulisDoc(jalur, m.id, { aksi: m.aksi, ts: m.ts, ...isi }); }
  catch (e) { throw /permission/i.test(String(e && e.code)) ? gagal("Fitur ini belum dibuka oleh Admin pondok. Pakai kata sandi dulu.", "aturan") : gagal("Internet lambat. Coba lagi sebentar.", "luring"); }
  return new Promise((ok, tidak) => {
    let lepas = () => { }; const batas = setTimeout(() => { lepas(); tidak(gagal("Server belum menjawab. Coba lagi, atau pakai kata sandi.", "lama")); }, 25000);
    lepas = dengarDoc(jalur, m.id, d => { if (!d || !d.hasil) return; clearTimeout(batas); setTimeout(() => lepas(), 0); d.hasil.ok ? ok(d.hasil) : tidak(gagal(psn[d.hasil.kode] || PESAN[d.hasil.kode] || PESAN.server, d.hasil.kode)); });
  });
}
// server dibangunkan selagi pengguna memindai wajah/jari, supaya jawabannya cepat
export const bangunkan = async (kol = "sidikMinta") => { try { const uid = uidPerangkat(); if (uid) await tulisDoc(`${kol}/${uid}/m`, idBaru(), { aksi: "panas", ts: Math.round(kini()) }); } catch (e) { } };
// pesan untuk galat dari HP; "" = pengguna membatalkan sendiri
function pesanHP(e, masuk) {
  if (e && e.kode) return e.message; const n = e && e.name;
  if (DI_APP_IOS) return "Belum bisa dipakai di dalam aplikasi iPhone. Masuk dengan kata sandi, atau buka login.muawanahqu.com di Safari.";
  if (n === "NotAllowedError" || n === "AbortError") return masuk ? `Belum berhasil. Coba lagi, atau masuk dengan kata sandi. Bila baru pertama kali di HP ini, aktifkan dulu dari menu Akun.` : "Dibatalkan. Coba lagi bila sudah siap.";
  if (n === "SecurityError" || n === "NotSupportedError") return "Browser ini belum mendukung. Buka lewat Chrome atau Safari versi terbaru.";
  return "Belum berhasil. Coba lagi, atau pakai kata sandi.";
}

export async function aktifkan(lama = []) {
  const p = pelaku(), nama = namaAkun(), m = await siapkan("daftar"); bangunkan();
  let c;
  try {
    c = await navigator.credentials.create({ publicKey: { challenge: m.tantangan, rp: { id: location.hostname, name: "MuawanahQu" }, user: { id: teks(p), name: nama, displayName: nama },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], timeout: 90000, attestation: "none", excludeCredentials: lama.map(id => ({ type: "public-key", id: dari64(id) })),
      authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", requireResidentKey: true, userVerification: "required" } } });
  } catch (e) {
    // kunci akun ini sudah ada di HP (mis. ikut akun iCloud/Google dari HP lain): cukup dikenali lagi
    if (e && e.name === "InvalidStateError") { const id = await periksaDiHP(lama); await kirim(await siapkan("ikat"), { id }); catat(p, id, nama, tandaSandi()); return; }
    throw e;
  }
  const r = c.response; if (!r.getPublicKey || !r.getAuthenticatorData || !r.getPublicKey()) throw gagal("Browser ini belum mendukung. Perbarui HP atau browsernya dulu.", "lama-hp");
  const h = await kirim(m, { cd: b64(r.clientDataJSON), ad: b64(r.getAuthenticatorData()), pub: b64(r.getPublicKey()), hp: namaHP() });
  catat(p, h.kunci, nama, tandaSandi());
}
export async function masukSidik() {
  const m = await siapkan("masuk"); bangunkan();
  const c = await navigator.credentials.get({ publicKey: { challenge: m.tantangan, rpId: location.hostname, userVerification: "required", timeout: 90000 } }), r = c.response;
  const pemilik = r.userHandle ? new TextDecoder().decode(r.userHandle) : (diHP().find(x => x.kunci === c.id) || {}).pemilik; if (!pemilik) throw gagal(PESAN.asing, "asing");
  try { await kirim(m, { id: c.id, pemilik, cd: b64(r.clientDataJSON), ad: b64(r.authenticatorData), sig: b64(r.signature) }); }
  catch (e) {
    if (e.kode === "asing") { if ((catatan(pemilik) || {}).kunci === c.id) lupakan(pemilik); try { PublicKeyCredential.signalUnknownCredential && PublicKeyCredential.signalUnknownCredential({ rpId: location.hostname, credentialId: c.id }).catch(() => { }); } catch (x) { } }
    throw e;
  }
  const s = await pakaiSesiServer(); tandaiTerbuka();
  const u = s.jenis === "wali" ? { kind: "wali", id: pemilik.slice(2) } : { kind: "staff", id: pemilik };
  setTimeout(() => { try { if (nav.user && nav.user.id === u.id) { const n = namaAkun(); catat(pemilik, c.id, n.includes("(") ? (catatan(pemilik) || {}).nama : n, tandaSandi()); } } catch (e) { } }, 3000);
  return u;
}
// verifikasi di HP saja (kunci aplikasi): tidak perlu internet
async function periksaDiHP(ids) {
  const c = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, userVerification: "required", timeout: 60000, allowCredentials: ids.map(id => ({ type: "public-key", id: dari64(id), transports: ["internal"] })) } });
  if (!(new Uint8Array(c.response.authenticatorData)[32] & 4)) throw gagal(PESAN.rusak, "rusak"); return c.id;
}
// kata sandi berganti dan HP ini sudah masuk dengan sandi baru → kunci HP ini disambungkan lagi tanpa mengganggu pengguna
let _ikat = "";
export async function selaraskanSidik() {
  const p = pelaku(), c = p && catatan(p), t = tandaSandi(); if (!c || !t || !S.sesi.sid || c.ikat === t || _ikat === t || !S.cloud || navigator.onLine === false) return;
  _ikat = t; try { await kirim(await siapkan("ikat"), { id: c.kunci }); tulis(LS, diHP().map(x => (x.pemilik === p ? { ...x, ikat: t } : x))); } catch (e) { }
}
// dipakai layar Pemakaian Akun: HP yang dikeluarkan Admin tidak bisa masuk lagi dengan wajah/sidik jari
export function cabutHP(pemilik, uids) {
  return new Promise(ok => { let lepas = () => { }; const selesai = () => { setTimeout(() => lepas(), 0); ok(); }, t = setTimeout(selesai, 8000);
    lepas = dengarTerbaru(`sidik/${pemilik}/kunci`, "ts", 50, async d => { clearTimeout(t); for (const x of (d || []).filter(k => uids.includes(k.uid))) { try { await hapusDoc(`sidik/${pemilik}/kunci`, x.id); } catch (e) { } } selesai(); }); });
}
// daftar HP akun ini: undefined = memuat, null = aturan database belum dipasang
function useKunci() {
  const p = pelaku(), [l, setL] = useState(undefined);
  useEffect(() => (p && S.cloud ? dengarTerbaru(`sidik/${p}/kunci`, "ts", 20, (d, e) => setL(e ? null : d)) : undefined), [p, S.cloud]);
  return l;
}

// ---------- layar Akun → Face ID & sidik jari ----------
const kapan = ts => L.fmtShort(L.ymd(new Date(ts)));
const hpRingkas = s => String(s || "HP").split(" · ").slice(0, 2).join(", ");
export function SidikJari() {
  useApp(); const alat = useAlat(), l = useKunci(), p = pelaku(), [sibuk, setSibuk] = useState(false), [err, setErr] = useState(""), [hapus, setHapus] = useState(null), [, segar] = useState(0);
  const c = catatan(p), sini = c && (l || []).find(x => x.id === c.kunci), kunciApp = !!baca(LS_KUNCI, {})[p];
  const nyala = async () => { setErr(""); setSibuk(true); try { await aktifkan((l || []).map(x => x.id)); toast(`${CARA[0].toUpperCase() + CARA.slice(1)} aktif di perangkat ini`); } catch (e) { setErr(pesanHP(e)); } setSibuk(false); };
  const cabut = async x => { setHapus(null); try { await hapusDoc(`sidik/${p}/kunci`, x.id); if (c && c.kunci === x.id) lupakan(p); segar(n => n + 1); toast("Sudah dihapus dari akun"); } catch (e) { toast("Belum bisa dihapus. Periksa internet, lalu coba lagi.", "err"); } };
  const atur = async () => { setErr(""); const k = baca(LS_KUNCI, {}); if (k[p]) delete k[p]; else { try { await periksaDiHP([c.kunci]); } catch (e) { return setErr(pesanHP(e)); } k[p] = 1; tandaiTerbuka(); } tulis(LS_KUNCI, k); segar(n => n + 1); };
  const bisa = S.cloud && alat && l;
  return html`<${SubHeader} title="Face ID & sidik jari" sub="Masuk tanpa mengetik kata sandi" /><div class="wrap sd">
    <section class=${"sd-atas" + (sini ? " on" : "")}><span class="sd-ik"><${Icon} n=${IKON} s=${38} w=${1.7} /></span>
      <div><h2>${sini ? "Aktif di perangkat ini" : "Belum aktif di perangkat ini"}</h2>
      <p>${sini ? `Lain kali, ketuk “Masuk dengan ${CARA}” di halaman masuk.` : alat === false ? (DI_APP_IOS ? "Belum bisa dipakai di dalam aplikasi iPhone. Buka login.muawanahqu.com di Safari untuk memakainya." : "Perangkat atau browser ini belum mendukung. Pastikan kunci layar dengan wajah atau sidik jari sudah dipasang di pengaturan HP, lalu buka lewat Chrome atau Safari.") : l === null || !S.cloud ? "Belum bisa dipakai. Admin perlu memasang aturan database terbaru dulu." : `Aktifkan sekali, lalu masuk cukup dengan ${CARA}.`}</p></div></section>
    ${err ? html`<div class="note red" role="alert"><${Icon} n="alert" s=${18} />${err}</div>` : null}
    ${bisa && !sini ? html`<${Btn} icon=${IKON} disabled=${sibuk} onClick=${nyala}>${sibuk ? "Menunggu…" : `Aktifkan ${CARA}`}</${Btn}>` : null}
    ${sini ? html`<div class="group sd-kunci"><button type="button" class="menu-row" role="switch" aria-checked=${kunciApp} onClick=${atur}><span class="mr-ic blue"><${Icon} n="lock" s=${20} /></span><span class="mr-t">Kunci aplikasi<small>Minta ${CARA} setiap aplikasi dibuka atau ditinggal lebih dari 5 menit</small></span><i class=${"qr-tog" + (kunciApp ? " on" : "")} aria-hidden="true"><i></i></i></button></div>` : null}
    ${l === undefined && S.cloud ? html`<${Card}><${Kerangka} n=${2} /></${Card}>` : l && l.length ? html`<${Section} t="Perangkat yang terdaftar" /><${Card} cls="sd-daftar">${l.map(x => html`<div class="sd-hp" key=${x.id}><span><b>${hpRingkas(x.hp)}</b><small>${c && c.kunci === x.id ? "Perangkat ini, terakhir" : "Terakhir"} dipakai ${kapan(x.pakai || x.ts)}</small></span>
      <button type="button" class="link" onClick=${() => setHapus(x)}>Hapus</button></div>`)}</${Card}>` : null}
    <ul class="sd-ket"><li>Wajah dan sidik jari Anda tetap di perangkat, tidak dikirim ke pondok.</li><li>Kata sandi lama tetap bisa dipakai kapan saja.</li>
      <li>Siapa pun yang wajah atau sidik jarinya terdaftar di perangkat ini bisa masuk ke akun Anda.</li>${nav.user.kind === "staff" ? html`<li>Bila kata sandi diganti, perangkat lain perlu masuk sekali dengan sandi baru.</li>` : null}</ul>
    <${Confirm} open=${!!hapus} danger title="Hapus perangkat ini?" text=${hapus ? `${hpRingkas(hapus.hp)} tidak bisa lagi masuk dengan wajah atau sidik jari. Kata sandi tetap bisa dipakai.` : ""} yes="Hapus" onYes=${() => cabut(hapus)} onNo=${() => setHapus(null)} /></div>`;
}
export const statusSidik = () => (catatan(pelaku()) ? "Aktif di perangkat ini" : "Masuk tanpa mengetik kata sandi");

// ---------- ajakan di Beranda ----------
export function AjakSidik() {
  useApp(); const alat = useAlat(), p = pelaku(), [tutup, setTutup] = useState(() => Number(baca(LS_TUTUP, 0)) > Date.now());
  return tutup || !alat || !S.cloud || !S.ready || !p || catatan(p) ? null : html`<${AjakIsi} onTutup=${() => { tulis(LS_TUTUP, Date.now() + 30 * 864e5); setTutup(true); }} />`;
}
function AjakIsi({ onTutup }) {
  const l = useKunci(); if (!l) return null; // aturan database belum dipasang → jangan mengajak
  return html`<div class="ajak-notif sd-ajak" role="button" tabIndex="0" onClick=${() => nav.go("sidikJari")} onKeyDown=${e => { if (e.key === "Enter") nav.go("sidikJari"); }}>
    <span class="an-ic"><${Icon} n=${IKON} s=${23} /></span><span class="an-t"><b>Masuk dengan ${CARA}</b><small>Aktifkan sekali, tidak perlu mengetik kata sandi lagi di perangkat ini.</small></span>
    <button type="button" class="an-x" aria-label="Nanti saja" onClick=${e => { e.stopPropagation(); onTutup(); }}><${Icon} n="x" s=${16} /></button></div>`;
}

// ---------- layar masuk ----------
export function useMasukSidik({ selesai, setErr }) {
  const alat = useAlat(), [sibuk, setSibuk] = useState(false), l = diHP(), bisa = !!alat && !!S.cloud;
  const mulai = async () => { if (sibuk) return; setErr(""); setSibuk(true); try { selesai(await masukSidik()); } catch (e) { setErr(pesanHP(e, true)); setSibuk(false); } };
  return { bisa, ada: bisa && l.length > 0, sibuk, mulai };
}
// Tombol gambar muka / sidik jari di samping "Masuk". Belum aktif di perangkat ini → onBelum (lembar cara mengaktifkan).
export const TombolSidik = ({ sd, onBelum }) => html`<button type="button" class=${"l3-sidik" + (sd.sibuk ? " sibuk" : "")} disabled=${sd.sibuk} aria-label=${sd.sibuk ? "Memeriksa…" : `Masuk dengan ${CARA}`} title=${`Masuk dengan ${CARA}`} onClick=${sd.ada ? sd.mulai : onBelum}><${Icon} n=${IKON} s=${28} w=${1.9} /></button>`;
export const LembarSidik = ({ sd, onClose }) => html`<${Sheet} open title=${`Masuk dengan ${CARA}`} onClose=${onClose}><div class="sd-lembar">
  <p>Aktifkan dulu satu kali di perangkat ini:</p><ol><li>Masuk dengan kata sandi seperti biasa.</li><li>Buka menu <b>Akun</b>, lalu <b>Face ID & sidik jari</b>.</li><li>Ketuk <b>Aktifkan</b> dan ikuti petunjuk di layar.</li></ol>
  <p>Sudah pernah mengaktifkannya?</p><${Btn} icon=${IKON} onClick=${() => { onClose(); sd.mulai(); }}>Coba sekarang</${Btn}></div></${Sheet}>`;

// ---------- kunci aplikasi ----------
let _pergi = 0;
export function tandaiTerbuka() { try { sessionStorage.setItem(SS_BUKA, "1"); } catch (e) { } }
const wajib = () => { const u = nav.user; if (!u || u.kind === "tamu") return false; const p = pelaku(); return !!(baca(LS_KUNCI, {})[p] && catatan(p)); };
export const tertutup = () => { try { return wajib() && sessionStorage.getItem(SS_BUKA) !== "1"; } catch (e) { return false; } };
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { _pergi = Date.now(); return; }
  if (_pergi && Date.now() - _pergi > JEDA_KUNCI && wajib()) { try { sessionStorage.removeItem(SS_BUKA); } catch (e) { } segarkanTampilan(); } _pergi = 0;
});
export function KunciAplikasi() { useApp(); return tertutup() ? html`<${Penutup} />` : null; }
// isi di belakang lembar penuh tidak bisa disentuh atau dibaca pembaca layar
export function useTutupBelakang(ref) {
  useEffect(() => { const e = ref.current, p = e.parentNode, atur = v => { for (const x of p.children) if (x !== e && x.inert !== v) x.inert = v; }, m = new MutationObserver(() => atur(true)); // layar bisa digambar ulang selama terkunci
    atur(true); m.observe(p, { childList: true }); return () => { m.disconnect(); atur(false); }; }, []);
}
function Penutup() {
  const [err, setErr] = useState(""), [sibuk, setSibuk] = useState(false), [tanya, setTanya] = useState(false), ref = useRef();
  const buka = async oto => { setErr(""); setSibuk(true); try { await periksaDiHP([catatan(pelaku()).kunci]); tandaiTerbuka(); segarkanTampilan(); } catch (e) { if (!oto) setErr(pesanHP(e).replace("masuk dengan", "keluar lalu masuk dengan")); setSibuk(false); } };
  useTutupBelakang(ref); useEffect(() => { buka(true); }, []);
  return html`<div class="sd-tutup" ref=${ref} role="dialog" aria-modal="true" aria-label="Aplikasi terkunci"><span class="sd-ik"><${Icon} n=${IKON} s=${44} w=${1.6} /></span>
    <h2>MuawanahQu terkunci</h2><p data-asli>${catatan(pelaku()).nama}</p>${err ? html`<p class="sd-err" role="alert">${err}</p>` : null}
    <button type="button" class="sd-buka" disabled=${sibuk} onClick=${() => buka()}>${sibuk ? "Memeriksa…" : `Buka dengan ${CARA}`}</button>
    ${tanya ? html`<button type="button" class="sd-keluar" onClick=${async () => { await L.keluarAkun(); nav.setUser(null); }}>Ketuk sekali lagi untuk keluar</button>` : html`<button type="button" class="sd-keluar" onClick=${() => setTanya(true)}>Keluar, masuk dengan kata sandi</button>`}</div>`;
}
