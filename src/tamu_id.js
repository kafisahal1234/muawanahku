// v9.32 Identitas tamu (permintaan pengguna 23 Des 2026), v9.36: sebelum membuka menu Kuis, tamu menulis nama, sekali saja per HP. v9.49: umur tidak ditanyakan lagi (keputusan pengguna); `gol` hanya diisi nilai tetap karena aturan database masih memintanya.
// - Hanya layar di PERLU (Kuis) yang menunggu nama. Penjaganya dipasang di nav.go (pasangPenjaga).
// - HP: `mq:tamu-id` {nama, gol, ts}. Server: mk_tamu/<uid anonim> {nama, gol, email?, ts, terakhir}, hanya dibaca pemiliknya dan Admin.
//   Nama lengkap tamu JANGAN ditampilkan ke umum (banyak yang masih anak-anak); papan juara hanya memuat nama depan.
// - "Simpan permanen": akun Google/email milik tamu (bukan akun pondok) → mk_tamuSimpan/<uid akun> = salinan kemajuan di HP (kunci DIBAWA),
//   dikembalikan saat masuk di HP lain. Hanya ditawarkan bila cara masuknya sudah dinyalakan di Firebase Console.
import { useState, useEffect } from "preact/hooks";
import { html, nav, pasangPenjaga, Icon, Sheet, Btn, Confirm, useApp } from "./ui.js";
import { S, toast, segarkanTampilan } from "./store.js";
import { tulisDoc, hapusDoc, uidSaya, akunTamu } from "./cloud.js";
import { gabungTamu } from "./tamu_gabung.js";
import { caraMasuk, caraKini, googleAda, LogoGoogle, LembarPenuhGoogle, useSetelan, berlaku, batal } from "./google_akun.js";

// id sama dengan golongan kuis
export const GOL = [["anak", "Anak-anak"], ["remaja", "Remaja"], ["dewasa", "Dewasa"]];
const KI = "mq:tamu-id", KA = "mq:tamu-akun", KT = "mq:tamu-tutup", HARI = 864e5;
const baca = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const tamuKah = () => !!nav.user && nav.user.kind === "tamu";
let _id; // disimpan juga di memori: bila penyimpanan HP ditolak (mode samaran), formulir tidak muncul berulang
const isi = () => { if (_id === undefined) { const d = baca(KI); _id = d && d.nama && GOL.some(g => g[0] === d.gol) ? d : null; } return _id; };
export const identitasTamu = () => { const d = isi(); return d ? { nama: d.nama, gol: d.gol } : null; };

// ---------- penjaga menu ----------
// v9.36 (permintaan pengguna 23 Des 2026): nama hanya diminta di menu Kuis; menu lain langsung terbuka
const PERLU = new Set(["kuis", "kuisTema", "kuisMain", "kuisGame", "kuisSambung", "kuisBalita", "kuisKeluarga", "kuisPraktik", "kuisJalan", "kuisPeta", "kuisLangkah", "kuisCerita", "kuisPilah", "giMain", "giFilm", "giKarya", "kuisRuang", "kuisRak", "kuisPermainan", "kuisMateri"]);
let lembar = null; // {jenis: "isi"|"ubah"|"simpan"|"ambil"|"hapus", lanjut}
const buka = o => { lembar = o; segarkanTampilan(); };
export const mintaIdentitas = lanjut => buka({ jenis: "isi", lanjut });
export const ubahIdentitas = () => buka({ jenis: "ubah" });
pasangPenjaga((layar, p) => { if (!tamuKah() || !PERLU.has(layar) || isi()) return false; mintaIdentitas(() => nav.go(layar, p)); return true; });

// ---------- server ----------
let _jalan = false, _kirim = "";
async function kirimId(segera) {
  const d = isi(), u = uidSaya(); if (!d || !S.cloud || !u || _jalan) return;
  const a = baca(KA), kunci = [u, d.nama, d.gol, (a && a.email) || "", Math.floor((Date.now() + 252e5) / HARI)].join("|");
  if (!segera && (_kirim === kunci || localStorage.getItem("mq:tamu-kirim") === kunci)) return;
  _jalan = true; _kirim = kunci;
  try { const o = { nama: d.nama, gol: d.gol, ts: d.ts || Date.now(), terakhir: Date.now() }; if (a && a.email) o.email = a.email.slice(0, 120); await tulisDoc("tamu", u, o); try { localStorage.setItem("mq:tamu-kirim", kunci); } catch (e) { } }
  catch (e) { if (!e || e.code !== "permission-denied") _kirim = ""; } // aturan database belum memuat mk_tamu: dicoba lagi saat aplikasi dibuka berikutnya
  _jalan = false;
}

// ---------- simpan permanen ----------
const DIBAWA = /^mq:(quran$|dzikir|tasbih$|tj-(xp|hari|materi|bab|akhir)|bt-|fq-(riwayat|simpan)|kb-(baca|akhir):?|mk-(stb|pena|tanda|catat|belajar|akhir|simpan|geser)|kuis|artikel(Simpan|Dibaca|Minat)$|video(Simpan|Pos)$)/;
const punyaTamu = k => DIBAWA.test(k) && !k.includes("@") && !/^mq:(kuis:(?!tamu)|kuis[^:]+:|kuis-antre)/.test(k); // kunci berakhiran akun lain di HP yang sama tidak ikut
const kumpul = () => { const o = {}; try { Object.keys(localStorage).filter(punyaTamu).sort().forEach(k => { o[k] = localStorage.getItem(k); }); } catch (e) { }
  if (JSON.stringify(o).length > 700000) Object.keys(o).forEach(k => { if (k.startsWith("mq:mk-pena")) delete o[k]; }); return o; };
const pasangIsi = teks => { let s = {}; try { s = JSON.parse(teks) || {}; } catch (e) { } const g = gabungTamu(s, kumpul()); let n = 0; Object.entries(g).forEach(([k, v]) => { if (!punyaTamu(k) || typeof v !== "string" || localStorage.getItem(k) === v) return; try { localStorage.setItem(k, v); n++; } catch (e) { } }); return n; };
let _sinkron = false;
// ambil bila ditulis HP lain sejak terakhir, lalu kirim bila ada yang berubah. true = isi di HP ini bertambah
async function sinkron(T) {
  if (_sinkron) return false; _sinkron = true;
  try {
    const a = baca(KA) || {}, hp = uidSaya() || "hp", d = await T.baca(); let n = 0;
    if (d && (d.hp !== hp || !a.t) && d.ts > (a.t || 0)) n = pasangIsi(d.isi);
    if (d && !isi()) { _id = { nama: d.nama, gol: d.gol, ts: Date.now() }; tulis(KI, _id); }
    if (!isi() && T.saya) { const nm = String(T.saya.displayName || (T.saya.email || "").split("@")[0]).replace(/\s+/g, " ").trim().slice(0, 40); if (nm.length > 1) { _id = { nama: nm, gol: "dewasa", ts: Date.now() }; tulis(KI, _id); } } // nama diambil dari akun Google
    const k = isi(), teks = JSON.stringify(kumpul()); let ts = d ? d.ts : 0;
    if (k && (!d || d.isi !== teks || d.nama !== k.nama || d.gol !== k.gol)) { ts = Date.now(); await T.tulis({ nama: k.nama, gol: k.gol, isi: teks, hp, ts }); }
    tulis(KA, { email: (T.saya && T.saya.email) || a.email || "", t: ts }); return n > 0;
  } finally { _sinkron = false; }
}
const latar = () => { const a = baca(KA); if (!a || !tamuKah() || !S.cloud || navigator.onLine === false) return;
  akunTamu().then(T => { if (!T.saya) { tulis(KA, null); segarkanTampilan(); return; } return sinkron(T); }).catch(() => { }); };
let _mulai = false;
export function mulaiTamu() { // dipanggil saat tamu tersambung ke database
  if (!S.cloud || !tamuKah()) return; kirimId(); if (_mulai) return; _mulai = true;
  setTimeout(latar, 4000); setInterval(() => { if (!document.hidden) latar(); }, 5 * 6e4); document.addEventListener("visibilitychange", () => { if (document.hidden) latar(); });
  caraMasuk();
}
const cara = () => caraKini() || {}, bisaSimpan = () => !!(cara().google || cara().email);
const JUDUL_SIMPAN = () => (cara().google ? "Masuk dengan Google" : "Simpan permanen");
export const tersimpan = () => { const a = baca(KA); return a ? a.email || "akun Anda" : ""; };

// layar masuk: akun Google yang dipilih belum tertaut ke akun pondok, dan orangnya memilih lanjut sebagai tamu
let _proses = false;
export async function tamuDariGoogle(kred) {
  _proses = true; try { const T = await akunTamu(); await T.googleDari(kred); const baru = await sinkron(T); kirimId(true); segarkanTampilan(); toast("Masuk sebagai tamu"); if (baru) setTimeout(() => location.reload(), 1200); }
  catch (e) { toast("Akun Google belum tersimpan. Coba lagi.", "err"); }
  _proses = false; segarkanTampilan();
}
// ---------- tamu wajib masuk dengan Google (keputusan pengguna 29 Des 2026) ----------
// Yang tetap terbuka: layar masuk akun pondok dan kebijakan privasi. Di aplikasi iPhone (Google menolak) dan sebelum aturan database dipasang: tidak ditahan.
const TERBUKA = new Set(["masuk", "privasi"]);
export function WajibTamu() {
  useApp(); const s = useSetelan();
  return tamuKah() && !_proses && berlaku(s) && googleAda() && !baca(KA) && !(nav.top && TERBUKA.has(nav.top.screen)) ? html`<${LayarTamu} />` : null;
}
function LayarTamu() {
  const [T, setT] = useState(null), [sibuk, setSibuk] = useState(false), [err, setErr] = useState(""); useEffect(() => { akunTamu().then(setT).catch(e => setErr(pesan(e))); }, []);
  const pilih = async () => { if (!T || sibuk) return; setErr(""); setSibuk(true);
    try { await T.google(); const baru = await sinkron(T); kirimId(true); segarkanTampilan(); if (baru) setTimeout(() => location.reload(), 600); } catch (e) { if (!batal(e)) setErr(pesan(e)); setSibuk(false); } };
  return html`<${LembarPenuhGoogle} judul="Masuk dengan Google" teks="Pilih akun Google Anda untuk membuka MuawanahQu. Cukup sekali di perangkat ini. Untuk anak, minta bantuan orang tua." kecil="Nama dan email Anda tercatat di Daftar Tamu, yang hanya dilihat Admin pondok." err=${err} sibuk=${sibuk} siap=${!!T} onPilih=${pilih}>
    <button type="button" class="sd-keluar" onClick=${() => nav.go("masuk")}>Punya akun pondok? Masuk</button>
    <button type="button" class="sd-keluar" onClick=${() => nav.go("privasi")}>Kebijakan Privasi</button></${LembarPenuhGoogle}>`;
}
// ---------- tampilan ----------
export function LembarTamu() {
  useApp(); if (!lembar || !tamuKah()) return null; const o = lembar, tutup = () => { if (lembar === o) buka(null); };
  // satu lembar untuk semua isi: mengganti lembar dengan lembar lain merusak riwayat tombol kembali HP
  const id = o.jenis === "isi" || o.jenis === "ubah";
  return html`<${Sheet} open=${true} title=${{ isi: "Kenalan dulu", ubah: "Data Anda", ambil: "Ambil data saya", simpan: JUDUL_SIMPAN(), hapus: "Hapus akun dan data" }[o.jenis]} onClose=${tutup}>${id ? html`<${FormId} key=${o.jenis} o=${o} />` : html`<${FormSimpan} key="simpan" o=${o} />`}</${Sheet}>`;
}
function FormId({ o }) {
  const d = isi() || {}, ubah = o.jenis === "ubah", [nama, setNama] = useState(d.nama || ""), [coba, setCoba] = useState(false), [hapus, setHapus] = useState(false);
  const n = nama.replace(/\s+/g, " ").trim(), salahNama = !/\p{L}.*\p{L}/u.test(n);
  const simpan = e => { e.preventDefault(); if (salahNama) { setCoba(true); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    _id = { nama: n.slice(0, 40), gol: d.gol || "dewasa", ts: d.ts || Date.now() }; tulis(KI, _id); kirimId(true); if (ubah) latar(); buka(null);
    if (ubah) toast("Data Anda diperbarui"); else if (o.lanjut) setTimeout(o.lanjut, 60); }; // jeda: entri riwayat lembar dilepas dulu
  return html`<form class="ti" onSubmit=${simpan} novalidate>
    ${ubah ? null : html`<p class="ti-p">Nama dipakai di Kuis. Cukup sekali di perangkat ini.</p>`}
    <label class="ti-l" for="ti-nama">Nama</label><input id="ti-nama" class="in" maxlength="40" autocomplete="name" autocapitalize="words" enterkeyhint="done" value=${nama} aria-invalid=${coba && salahNama} onInput=${e => setNama(e.target.value)} />
    ${coba && salahNama ? html`<p class="ti-e" role="alert">Tulis nama Anda, minimal dua huruf.</p>` : null}
    <${Btn} type="submit">${ubah ? "Simpan" : "Lanjut"}</${Btn}>
    <p class="ti-k">Nama depan dan poinmu tampil di papan juara Kuis, bisa disembunyikan. Selain itu, namamu hanya dilihat Admin pondok.</p>
    ${ubah ? html`<button type="button" class="ti-t merah" onClick=${() => setHapus(true)}>Hapus data saya</button>`
      : html`<div class="ti-b">${bisaSimpan() ? html`<button type="button" class="ti-t" onClick=${() => buka({ jenis: cara().google ? "simpan" : "ambil", lanjut: o.lanjut })}>${cara().google ? "Masuk dengan Google" : "Pernah menyimpan data? Ambil kembali"}</button>` : null}<button type="button" class="ti-t" onClick=${() => { buka(null); setTimeout(() => nav.go("masuk"), 60); }}>Punya akun pondok? Masuk</button></div>`}
  </form><${Confirm} open=${hapus} danger title="Hapus data Anda?" text=${baca(KA) ? "Akun tamu Anda beserta nama dan simpanannya dihapus dari server. Catatan di perangkat ini tetap ada." : "Nama Anda di server dihapus. Catatan di perangkat ini tetap ada."} yes="Hapus" onNo=${() => setHapus(false)} onYes=${async () => { setHapus(false); if (S.cloud && baca(KA)) buka({ jenis: "hapus" }); else await hapusSemua(); }} />`;
}
let _saatHapus = null; export const padaHapusTamu = f => { _saatHapus = f; };
async function hapusSemua(T) {
  try { const u = uidSaya(); if (S.cloud) { if (!u || navigator.onLine === false) throw new Error("luring"); if (T) await T.hapus(); await hapusDoc("tamu", u); if (_saatHapus) _saatHapus(); }
    _id = null; _kirim = ""; [KI, KA, "mq:tamu-kirim"].forEach(k => localStorage.removeItem(k)); buka(null); toast("Data Anda sudah dihapus"); }
  catch (e) { toast("Belum bisa dihapus. Periksa internet lalu coba lagi.", "err"); }
}
const PESAN = [[/wrong-password|invalid-credential|invalid-login/, "Email atau kata sandi salah."], [/user-not-found/, "Email ini belum pernah menyimpan data."], [/weak-password/, "Kata sandi minimal 6 huruf atau angka."], [/invalid-email|missing-email/, "Penulisan email belum benar."],
  [/popup-blocked/, "Jendela Google tertahan browser. Izinkan jendela baru, atau pakai email."], [/operation-not-allowed|unauthorized-domain/, "Cara ini belum dibuka pondok. Coba cara lain."], [/too-many/, "Terlalu banyak percobaan. Tunggu beberapa menit."], [/network|offline|timeout/, "Internet terputus. Periksa lalu coba lagi."]];
const pesan = e => { const c = String((e && (e.code || e.message)) || ""); return (PESAN.find(x => x[0].test(c)) || [, "Belum berhasil. Coba lagi sebentar."])[1]; };
function FormSimpan({ o }) {
  const hps = o.jenis === "hapus", ambil = o.jenis === "ambil" || hps, [T, setT] = useState(null), [email, setEmail] = useState(""), [sandi, setSandi] = useState(""), [sibuk, setSibuk] = useState(false), [err, setErr] = useState(""), c = cara();
  useEffect(() => { akunTamu().then(setT).catch(e => setErr(pesan(e))); }, []); // disiapkan dulu supaya jendela Google langsung terbuka saat diketuk (iPhone menahan yang terlambat)
  const jalan = async f => { if (!T || sibuk) return; setErr(""); setSibuk(true);
    try { await f();
      if (hps) { const a = baca(KA) || {}; if (T.saya.email !== a.email) { setErr("Akun ini bukan yang dipakai di perangkat ini."); setSibuk(false); return; } await hapusSemua(T); setSibuk(false); return; }
      const lama = await T.baca();
      if (ambil && !lama) { await T.keluar(); setErr("Belum ada data yang tersimpan di akun ini."); setSibuk(false); return; }
      const baru = await sinkron(T); kirimId(true); buka(null);
      if (lama && baru) { toast("Data Anda sudah kembali"); setTimeout(() => location.reload(), 1200); } // layar yang sudah dimuat membaca catatan baru dari awal
      else { toast("Tersimpan permanen"); if (o.lanjut) setTimeout(o.lanjut, 60); } }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(String(e && e.code))) setErr(pesan(e)); setSibuk(false); } };
  const lewatEmail = e => { e.preventDefault(); const m = email.trim(); jalan(async () => { if (ambil) return T.masuk(m, sandi); try { await T.daftar(m, sandi); } catch (x) { if (!/email-already/.test(String(x && x.code))) throw x; await T.masuk(m, sandi); } }); };
  const lupa = async () => { if (!email.trim()) { setErr("Tulis emailnya dulu."); return; } try { await T.lupa(email.trim()); setErr(""); toast("Tautan ganti kata sandi dikirim ke email"); } catch (e) { setErr(pesan(e)); } };
  return html`<form class="ti" onSubmit=${lewatEmail} novalidate>
    <p class="ti-p">${hps ? `Untuk memastikan, masuk sekali lagi dengan ${tersimpan()}.` : ambil ? "Masuk dengan akun yang dulu dipakai menyimpan. Penanda, catatan, dan kemajuan belajar Anda kembali ke perangkat ini." : "Penanda, catatan, dan kemajuan belajar Anda tetap ada saat ganti HP. Untuk anak, minta bantuan orang tua."}</p>
    ${o.jenis === "simpan" ? html`<p class="ti-p">Nama dan email Anda tercatat di Daftar Tamu, yang hanya dilihat Admin pondok.</p>` : null}
    ${c.google ? html`<button type="button" class="ti-g" disabled=${!T || sibuk} onClick=${() => jalan(T.google)}><${LogoGoogle} />Pakai akun Google</button>` : null}
    ${c.google && c.email ? html`<p class="ti-atau">atau dengan email</p>` : null}
    ${c.email ? html`<label class="ti-l" for="ti-em">Email</label><input id="ti-em" class="in" type="email" inputmode="email" autocomplete="email" value=${email} onInput=${e => setEmail(e.target.value)} />
      <label class="ti-l" for="ti-sd">${ambil ? "Kata sandi" : "Buat kata sandi"}</label><input id="ti-sd" class="in" type="password" autocomplete=${ambil ? "current-password" : "new-password"} value=${sandi} onInput=${e => setSandi(e.target.value)} />
      <${Btn} type="submit" disabled=${!T || sibuk}>${sibuk ? "Sebentar…" : hps ? "Hapus akun dan data" : ambil ? "Ambil data" : "Simpan"}</${Btn}>${ambil ? html`<button type="button" class="ti-t" onClick=${lupa}>Lupa kata sandi</button>` : null}` : null}
    ${err ? html`<p class="ti-e" role="alert">${err}</p>` : null}</form>`;
}
// ajakan di Beranda tamu: setelah namanya ada, bisa ditutup 30 hari
export function AjakSimpan() {
  useApp(); if ((!isi() && !cara().google) || !bisaSimpan() || baca(KA) || (baca(KT) || 0) > Date.now() - 30 * HARI) return null;
  return html`<section class="ps-ajak"><span class="ti-ic">${cara().google ? html`<${LogoGoogle} />` : html`<${Icon} n="shield" s=${26} w=${2} />`}</span><div><b>${JUDUL_SIMPAN()}</b><small>Kemajuan Anda tetap ada saat ganti HP</small></div>
    <button type="button" class="ps-b" onClick=${() => buka({ jenis: "simpan" })}>${cara().google ? "Masuk" : "Simpan"}</button><button type="button" class="ps-x" aria-label="Tutup" onClick=${() => { tulis(KT, Date.now()); segarkanTampilan(); }}><${Icon} n="x" s=${18} /></button></section>`;
}
// bagian "Data Anda" di tab Pondok
export function DataTamu() {
  useApp(); const d = isi(), a = tersimpan(); if (!d) return bisaSimpan() && !a ? html`<div class="tmp-l"><button type="button" class="tm-baris" onClick=${() => buka({ jenis: cara().google ? "simpan" : "ambil" })}><${Icon} n=${cara().google ? "user" : "download"} s=${18} /><span>${cara().google ? "Masuk dengan Google" : "Ambil data yang pernah disimpan"}</span><${Icon} n="right" s=${16} /></button></div>` : null;
  return html`<div class="tmp-l"><button type="button" class="tm-baris" onClick=${ubahIdentitas}><${Icon} n="user" s=${18} /><span>${d.nama}</span><${Icon} n="edit" s=${16} /></button>
    ${a ? html`<p class="ti-sudah"><${Icon} n="check" s=${18} w=${2.4} /><span>Tersimpan permanen di ${a}</span></p>` : bisaSimpan() ? html`<button type="button" class="tm-baris" onClick=${() => buka({ jenis: "simpan" })}><${Icon} n="shield" s=${18} /><span>${JUDUL_SIMPAN()}</span><${Icon} n="right" s=${16} /></button>` : null}</div>`;
}
