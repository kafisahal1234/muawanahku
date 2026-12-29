// Masuk dengan akun Google (permintaan pengguna 29 Des 2026: tamu, ustadz, dan wali, supaya terdata dan terlihat Admin). Pilihan saja,
// tidak pernah diwajibkan (kewajiban v22.9 dibatalkan pengguna di hari yang sama: merepotkan). Ustadz & wali menautkan dulu dari akun yang sedang masuk; server memeriksa tokennya (functions/src/google.mjs).
// Tamu: lihat "Simpan permanen" di tamu_id.js (mk_tamu.email). Hanya tampil bila Google sudah dinyalakan di Firebase Console.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Sheet, Confirm, Kerangka } from "./ui.js";
import { S, toast, pakaiSesiServer, segarkanTampilan } from "./store.js";
import { pelaku } from "./kabar.js";
import { dengarDoc, hapusDoc, uidPerangkat, akunGoogle, caraMasukTamu } from "./cloud.js";
import { siapkan, kirim, bangunkan, tandaSandi, AjakSidik, DI_APP_IOS } from "./sidik.js";

const KOL = "googleMinta", KC = "mq:cara-masuk", KT = "mq:google-tutup", KI = "mq:google-ikat", HARI = 864e5;
const baca = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

// ---------- cara masuk yang menyala di Firebase: diperiksa sekali sehari (belum menyala: sekali sejam) ----------
let _cara, _tanya = null;
export const caraKini = () => { if (_cara === undefined) { const c = baca(KC); _cara = c && c.t > Date.now() - (c.google || c.email ? HARI : HARI / 24) ? c : null; } return _cara; };
export function caraMasuk() {
  if (caraKini()) return Promise.resolve(_cara);
  if (!_tanya) _tanya = caraMasukTamu().then(c => { _cara = { ...c, t: Date.now() }; tulis(KC, _cara); segarkanTampilan(); return _cara; }).catch(() => null).finally(() => { _tanya = null; });
  return _tanya;
}
export const googleAda = () => !!S.cloud && !!(caraKini() || {}).google;

export const LogoGoogle = () => html`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.500v2.900h3.700c2.200-2 3.400-5 3.400-8.500z"/><path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3A11.500 11.500 0 0 0 12 23.500z"/><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400z"/><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100z"/></svg>`;

const PESAN = { sandi: "Kata sandi akun ini sudah diganti. Masuk sekali dengan kata sandi yang baru, lalu tautkan lagi akun Google-nya di menu Akun.", asing: "Akun Google ini belum tersambung ke akun pondok.",
  rusak: "Akun Google belum bisa dikenali. Coba sekali lagi, atau masuk dengan kata sandi.", basi: "Waktunya habis. Pilih akun Google sekali lagi." };
export const batal = e => /popup-closed|cancelled-popup|user-cancelled/.test(String(e && e.code));
const pesan = e => { const c = String((e && e.code) || ""); if (e && e.kode) return e.message;
  if (/popup-blocked/.test(c)) return "Jendela Google tertahan browser. Izinkan jendela baru, lalu coba lagi.";
  if (/operation-not-allowed|unauthorized-domain/.test(c)) return "Masuk dengan Google belum dibuka oleh Admin pondok.";
  if (/network|offline/.test(c)) return "Internet terputus. Periksa lalu coba lagi."; return "Belum berhasil dengan Google. Coba lagi. Bila tetap gagal, buka login.muawanahqu.com lewat Chrome atau Safari."; };
const minta = async (aksi, isi) => kirim(await siapkan(aksi), isi, KOL, PESAN);

// Google disiapkan sebelum tombolnya diketuk, supaya jendelanya terbuka langsung (iPhone menahan yang terlambat)
function useGoogle() {
  const [ambil, setAmbil] = useState(null), ada = googleAda();
  useEffect(() => { if (S.cloud) caraMasuk(); }, [S.cloud]);
  useEffect(() => { let hidup = true; if (ada) akunGoogle().then(f => hidup && setAmbil(() => f)).catch(() => { }); return () => { hidup = false; }; }, [ada]);
  return { ada, ambil };
}

// ---------- layar masuk ----------
let _tunda = null; // akun Google yang dipilih sebelum masuk dengan kata sandi: ditautkan begitu masuk (hanya di memori, paling lama 10 menit)
const tunda = () => { if (_tunda && Date.now() - _tunda.ts > 10 * 60e3) _tunda = null; return _tunda; };
export function useMasukGoogle({ selesai, setErr }) {
  const { ada, ambil } = useGoogle(), [sibuk, setSibuk] = useState(false), [lembar, setLembar] = useState(null);
  const masuk = async (g, pemilik) => {
    const h = await minta("masuk", { token: g.token, ...(pemilik ? { pemilik } : {}) });
    if (h.pilih) { setLembar({ jenis: "pilih", g, l: h.pilih }); setSibuk(false); return; }
    await pakaiSesiServer(); setLembar(null); _tunda = null;
    selesai(h.pemilik.startsWith("w_") ? { kind: "wali", id: h.pemilik.slice(2) } : { kind: "staff", id: h.pemilik });
  };
  const jalan = async f => { if (sibuk) return; setErr(""); setSibuk(true); let g; try { await f(x => (g = x)); } catch (e) { setSibuk(false); if (e && e.kode === "asing" && g) { setLembar({ jenis: "baru", g }); return; } setLembar(null); if (!batal(e)) setErr(pesan(e)); } };
  const mulai = () => ambil && jalan(async catat => { const p = ambil(); bangunkan(KOL); const g = await p; catat(g); await masuk(g); });
  return { ada, siap: !!ambil, sibuk, mulai, lembar, tutup: () => setLembar(null), pilih: id => jalan(() => masuk(lembar.g, id)),
    tautkanNanti: () => { _tunda = { ...lembar.g, ts: Date.now() }; setLembar(null); }, email: (tunda() || {}).email, batalTaut: () => { _tunda = null; segarkanTampilan(); } };
}
export const TombolGoogle = ({ g, mati }) => (g.ada ? html`<button type="button" class="ti-g l3-google" disabled=${mati || g.sibuk || !g.siap} onClick=${g.mulai}><${LogoGoogle} />${g.sibuk ? "Memeriksa…" : "Masuk dengan Google"}</button>` : null);
export const CatatanTaut = ({ g }) => (g.email ? html`<p class="gg-tunda"><span><b data-asli>${g.email}</b> akan ditautkan setelah Anda masuk.</span><button type="button" class="link" onClick=${g.batalTaut}>Batal</button></p>` : null);
export function LembarGoogle({ g, onTamu }) {
  const o = g.lembar; if (!o) return null;
  return html`<${Sheet} open=${true} title=${o.jenis === "pilih" ? "Pilih akun" : "Akun Google belum tertaut"} onClose=${g.tutup}><div class="gg-lembar">
    ${o.jenis === "pilih" ? html`<p><b data-asli>${o.g.email}</b> tertaut ke beberapa akun pondok.</p><div class="group">${o.l.map(x => html`<button type="button" class="menu-row" key=${x.pemilik} disabled=${g.sibuk} onClick=${() => g.pilih(x.pemilik)}><span class="mr-ic green"><${Icon} n="user" s=${20} /></span><span class="mr-t" data-asli>${x.nama}</span><${Icon} n="right" s=${18} /></button>`)}</div>`
      : html`<p><b data-asli>${o.g.email}</b> belum tertaut ke akun pondok mana pun.</p>
        <${Btn} onClick=${g.tautkanNanti}>Saya punya akun pondok</${Btn}><p class="small">Masuk sekali dengan username dan kata sandi dari pondok. Setelah itu cukup dengan Google.</p>
        <${Btn} kind="ghost" onClick=${() => { const k = o.g.kredensial; g.tutup(); setTimeout(() => onTamu(k), 60); }}>Lanjut sebagai tamu</${Btn}><p class="small">Nama dan email Google Anda tercatat di Daftar Tamu, yang hanya dilihat Admin pondok.</p>`}</div></${Sheet}>`;
}

// ---------- tautan akun ini ----------
const catatIkat = () => { const t = tandaSandi(); if (t) tulis(KI, { ...(baca(KI) || {}), [pelaku()]: t }); };
async function tautkan(g) { const h = await minta("tautkan", { token: g.token }); catatIkat(); return h; }
export async function sambungTertunda() {
  const g = tunda(); if (!g || !S.cloud) return; _tunda = null;
  try { await tautkan(g); toast("Akun Google sudah tertaut"); } catch (e) { toast("Akun Google belum tertaut. Coba lagi dari menu Akun.", "err"); }
}
// kata sandi berganti dan HP ini sudah masuk dengan sandi baru → tautan yang dibuat dari HP ini tetap berlaku
let _ikat = "";
export async function selaraskanGoogle() {
  const p = pelaku(), t = tandaSandi(), l = baca(KI) || {}; if (!p || !t || !l[p] || l[p] === t || _ikat === t || !S.cloud || navigator.onLine === false) return;
  _ikat = t; try { await minta("ikat"); catatIkat(); } catch (e) { }
}
// undefined = memuat, null = belum tertaut, false = aturan database belum dipasang
function useTautan() {
  const p = pelaku(), [d, setD] = useState(undefined);
  useEffect(() => { if (!p || !S.cloud || !S.ready) return;
    // aturan database lama membolehkan staf membaca koleksi yang belum dikenal (hasilnya kosong), jadi ditanyakan dulu lewat kotak permintaan HP ini yang di aturan lama tertutup
    let a = () => { }, b = () => { }, hidup = true;
    a = dengarDoc(`${KOL}/${uidPerangkat()}/m`, "cek", (x, e) => { if (!hidup) return; b(); if (e) setD(false); else b = dengarDoc("google", p, (y, e2) => hidup && setD(e2 ? false : y)); });
    return () => { hidup = false; a(); b(); }; }, [p, S.cloud, S.ready]);
  return d;
}
export function AkunGoogle() {
  useApp(); const d = useTautan(), { ada, ambil } = useGoogle(), [sibuk, setSibuk] = useState(false), [err, setErr] = useState(""), [lepas, setLepas] = useState(false), taut = !!(d && d.email), wali = nav.user.kind === "wali";
  const mulai = async () => { if (sibuk || !ambil) return; setErr(""); setSibuk(true); try { const p = ambil(); bangunkan(KOL); await tautkan(await p); toast("Akun Google sudah tertaut"); } catch (e) { if (!batal(e)) setErr(pesan(e)); } setSibuk(false); };
  const cabut = async () => { setLepas(false); try { await hapusDoc("google", pelaku()); toast("Akun Google sudah dilepas"); } catch (e) { toast("Belum bisa dilepas. Periksa internet, lalu coba lagi.", "err"); } };
  const ket = taut ? "Lain kali, ketuk “Masuk dengan Google” di halaman masuk." : DI_APP_IOS ? "Belum bisa dipakai di dalam aplikasi iPhone. Buka login.muawanahqu.com di Safari untuk menautkannya." : !ada ? "Belum bisa dipakai. Admin perlu menyalakan masuk dengan Google dulu." : d === false ? "Belum bisa dipakai. Admin perlu memasang aturan database terbaru dulu." : "Tautkan sekali, lalu masuk tanpa mengetik kata sandi.";
  return html`<${SubHeader} title="Akun Google" sub="Masuk tanpa mengetik kata sandi" /><div class="wrap sd">
    ${d === undefined && S.cloud ? html`<${Card}><${Kerangka} n=${2} /></${Card}>` : html`<section class="sd-atas"><span class="sd-ik gg-ik"><${LogoGoogle} /></span><div class="gg-t"><h2 data-asli=${taut}>${taut ? d.email : "Belum tertaut"}</h2><p>${ket}</p></div></section>`}
    ${err ? html`<div class="note red" role="alert"><${Icon} n="alert" s=${18} />${err}</div>` : null}
    ${ada && d !== undefined && d !== false ? html`<button type="button" class="ti-g gg-b" disabled=${sibuk || !ambil} onClick=${mulai}><${LogoGoogle} />${sibuk ? "Menunggu…" : taut ? "Ganti akun Google" : "Tautkan akun Google"}</button>` : null}
    ${taut ? html`<button type="button" class="ti-t merah gg-lepas" onClick=${() => setLepas(true)}>Lepas akun Google</button>` : null}
    <ul class="sd-ket"><li>Username dan kata sandi dari pondok tetap bisa dipakai.</li><li>Pondok hanya menyimpan nama dan email Google Anda, dan hanya Admin yang melihatnya.</li>
      ${wali ? html`<li>Punya lebih dari satu ananda di pondok? Akun Google yang sama boleh ditautkan ke tiap akunnya.</li>` : html`<li>Bila Admin mengganti kata sandi Anda, tautkan lagi setelah masuk dengan sandi baru.</li>`}</ul>
    <${Confirm} open=${lepas} danger title="Lepas akun Google?" text="Masuk dengan Google tidak bisa dipakai lagi sampai ditautkan kembali." yes="Lepas" onYes=${cabut} onNo=${() => setLepas(false)} /></div>`;
}

// ---------- ajakan di Beranda: satu kartu saja, Google dulu lalu Face ID / sidik jari ----------
export function AjakMasuk() {
  useApp(); const [tutup, setTutup] = useState(() => Number(baca(KT) || 0) > Date.now()), [tahu, setTahu] = useState(() => !!caraKini()), d = useTautan();
  useEffect(() => { let hidup = true; if (S.cloud && !tahu) caraMasuk().then(() => hidup && setTahu(true)); return () => { hidup = false; }; }, [S.cloud]);
  if (!S.cloud || !S.ready || !tahu) return null;
  if (tutup || !googleAda() || d || d === false) return html`<${AjakSidik} />`;
  if (d === undefined) return null;
  return html`<div class="ajak-notif sd-ajak gg-ajak" role="button" tabIndex="0" onClick=${() => nav.go("akunGoogle")} onKeyDown=${e => { if (e.key === "Enter") nav.go("akunGoogle"); }}>
    <span class="an-ic"><${LogoGoogle} /></span><span class="an-t"><b>Tautkan akun Google</b><small>Lain kali masuk tanpa mengetik kata sandi.</small></span>
    <button type="button" class="an-x" aria-label="Nanti saja" onClick=${e => { e.stopPropagation(); tulis(KT, Date.now() + 30 * HARI); setTutup(true); }}><${Icon} n="x" s=${16} /></button></div>`;
}
