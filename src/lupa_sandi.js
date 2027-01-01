// Lupa kata sandi lewat email pemulihan (v28.9, permintaan pengguna 1 Jan 2027: kotak kosong untuk email, tautan dikirim ke email itu, baru sandinya diganti).
// Kata sandi masuk disimpan sebagai sidik di database pondok, jadi yang menggantinya server (functions/src/sandi.mjs), sesudah orangnya
// masuk ke Firebase dengan sandi yang ia buat lewat tautan di emailnya. Halaman ini tidak pernah memberi tahu apakah sebuah email terpasang.
import { useState, useEffect } from "preact/hooks";
import { html, Icon, Btn, Field, Sheet, PassInput } from "./ui.js";
import { S, toast } from "./store.js";
import * as L from "./logic.js";
import { fbMasuk, pesanAuth, salahSandi } from "./cloud.js";
import { siapkan, kirim, bangunkan } from "./sidik.js";

const KOL = "sandiMinta", LS = "mq:lupa-sandi", BERLAKU = 60 * 60e3, JEDA = 60;
const PESAN = { sering: "Terlalu banyak percobaan. Coba lagi satu jam lagi.", email: "Format email tidak benar.", basi: "Tautannya sudah kedaluwarsa atau sudah dipakai. Kirim tautan baru, lalu buat sandinya lagi.",
  rusak: "Email ini belum terbukti milik Anda. Buka tautan terbaru di email, buat sandi baru, lalu coba lagi.", akun: "Akun ini tidak aktif. Hubungi Admin pondok.", server: "Server sedang bermasalah. Coba lagi sebentar.", sesi: "Sesi berakhir. Masuk lagi." };
const BELUM = "Lupa kata sandi lewat email belum dibuka. Hubungi Admin pondok untuk mereset kata sandi.";
const minta = async (aksi, isi) => { try { return await kirim(await siapkan(aksi), isi, KOL, PESAN); } catch (e) { if (e && e.kode === "aturan") e.message = BELUM; throw e; } };
const emailSah = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const menunggu = () => { try { const x = JSON.parse(localStorage.getItem(LS) || "null"); return x && x.email && Date.now() - x.ts < BERLAKU ? x : null; } catch (e) { return null; } };
const catat = x => { try { x ? localStorage.setItem(LS, JSON.stringify(x)) : localStorage.removeItem(LS); } catch (e) { } };
export const sandiKuat = (p, min = 8) => p.length >= min && /[A-Za-z]/.test(p) && /\d/.test(p);
const LEMAH = n => `Sandi baru harus minimal ${n} karakter, gabungan huruf dan angka. Kirim tautan lagi, lalu buat sandi yang lebih kuat.`;

// Sandi yang dibuat lewat tautan dijadikan sandi masuk aplikasi. Hasil: { u } | { pilih: [{u, nama}] } bila satu email dipakai beberapa akun
export async function pakaiSandiBaru(email, sandi, pilihan) {
  const user = await fbMasuk(email, sandi), token = await user.getIdToken(true), { akun } = await minta("cari", { token });
  const a = pilihan ? akun.find(x => x.u === pilihan) : akun.length === 1 ? akun[0] : null;
  if (!a) { if (pilihan) throw Object.assign(new Error(PESAN.akun), { kode: "akun" }); return { pilih: akun }; }
  if (!sandiKuat(sandi, a.min)) throw Object.assign(new Error(LEMAH(a.min)), { kode: "lemah" });
  await minta("ganti", { token, u: a.u, h: await L.sha(a.u + ":" + sandi) }); catat(null); return { u: a.u };
}
// dipanggil layar masuk: username dan sandi baru diketik langsung di kotak masuk sesudah membuka tautannya
export async function cobaSandiBaru(username, sandi) {
  const m = menunggu(); if (!m || !S.cloud) return false;
  try { return !!(await pakaiSandiBaru(m.email, sandi, String(username || "").trim().toLowerCase())).u; } catch (e) { return false; }
}
// Keamanan: true/false = email sudah/belum dibuktikan, null = belum bisa diketahui
export function useEmailPasti(email) {
  const [x, setX] = useState(null);
  useEffect(() => { let hidup = true; setX(null); if (email && S.cloud) minta("status").then(h => hidup && setX(!!h.pasti)).catch(() => { }); return () => { hidup = false; }; }, [email]);
  return x;
}

export function LupaSandi({ onClose, masuk }) {
  const awal = menunggu(), [email, setEmail] = useState(awal ? awal.email : ""), [kirimTs, setKirimTs] = useState(awal ? awal.ts : 0), [sandi, setSandi] = useState(""), [pilih, setPilih] = useState(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [kini, setKini] = useState(Date.now());
  useEffect(() => { bangunkan(KOL); }, []);
  useEffect(() => { if (!kirimTs) return; const t = setInterval(() => setKini(Date.now()), 1000); return () => clearInterval(t); }, [kirimTs]);
  const sisa = kirimTs ? Math.max(0, JEDA - Math.floor((kini - kirimTs) / 1000)) : 0;
  const jalan = async f => { if (busy) return; setErr(""); setBusy(true); try { await f(); } catch (e) { setErr(e && e.kode ? e.message : salahSandi(e) ? "Sandi itu belum cocok. Buka tautan di email, buat sandi baru, lalu ketik sandi yang sama di sini." : pesanAuth(e)); } setBusy(false); };
  const kirimTautan = () => jalan(async () => {
    const e = email.trim().toLowerCase(); if (!emailSah(e)) throw Object.assign(new Error(PESAN.email), { kode: "email" });
    await minta("minta", { email: e }); const ts = Date.now(); catat({ email: e, ts }); setEmail(e); setKini(ts); setKirimTs(ts); setSandi(""); setPilih(null);
  });
  const selesai = u => jalan(async () => {
    const r = await pakaiSandiBaru(email, sandi, u); if (r.pilih) return setPilih(r.pilih);
    toast(`Kata sandi sudah diganti. Username Anda: ${r.u}`); await masuk(r.u, sandi); onClose();
  });
  const salah = err ? html`<div class="note red" role="alert"><${Icon} n="alert" s=${18} />${err}</div>` : null;
  const bantu = html`<p class="small mt8">Belum pernah memasang email? Hubungi Admin pondok. Sandi akun wali santri juga dari Admin pondok.</p>`;
  return html`<${Sheet} open=${true} title="Lupa kata sandi" onClose=${onClose}>${!kirimTs ? html`<form onSubmit=${e => { e.preventDefault(); kirimTautan(); }}>
      <p class="small" style="margin-top:0">Isi email pemulihan yang terpasang di akun Anda. Kami kirim tautan ke email itu untuk membuat kata sandi baru.</p>
      <${Field} label="Email pemulihan"><input class="in" type="email" inputmode="email" autocomplete="email" autocapitalize="none" value=${email} placeholder="nama@gmail.com" onInput=${e => { setEmail(e.target.value); setErr(""); }} /></${Field}>
      ${salah}<${Btn} type="submit" disabled=${busy || !email.trim()}>${busy ? "Mengirim…" : "Kirim tautan"}</${Btn}>${bantu}</form>`
    : pilih ? html`<p class="small" style="margin-top:0">Email ini dipakai beberapa akun. Pilih akun yang sandinya diganti.</p>${salah}
      <div class="btn-stack">${pilih.map(a => html`<${Btn} key=${a.u} kind="ghost" disabled=${busy} onClick=${() => selesai(a.u)}>${a.nama} (${a.u})</${Btn}>`)}</div>`
    : html`<div class="lupa-kirim"><span class="lupa-ic"><${Icon} n="mail" s=${26} w=${2.4} /></span><b>Periksa email Anda</b><small data-asli>${email}</small></div>
      <ol class="lupa-langkah"><li>Buka email yang kami kirim, lalu ketuk tautannya. Periksa juga folder Spam.</li><li>Buat kata sandi baru: minimal 10 karakter, huruf dan angka.</li><li>Kembali ke sini dan ketik sandi baru itu.</li></ol>
      <${Field} label="Kata sandi baru"><${PassInput} autocomplete="new-password" label="kata sandi baru" value=${sandi} onInput=${e => { setSandi(e.target.value); setErr(""); }} /></${Field}>
      ${salah}<${Btn} disabled=${busy || !sandi} onClick=${() => selesai()}>${busy ? "Memeriksa…" : "Masuk dengan sandi baru"}</${Btn}>
      <div class="lupa-bawah"><button type="button" class="link" disabled=${busy || sisa > 0} onClick=${kirimTautan}>${sisa > 0 ? `Kirim lagi (${sisa} detik)` : "Kirim lagi"}</button><button type="button" class="link" onClick=${() => { catat(null); setKirimTs(0); setErr(""); }}>Ganti email</button></div>
      <p class="small mt8">Email tidak datang? Mungkin belum terpasang atau belum diverifikasi di akun Anda. Hubungi Admin pondok.</p>`}</${Sheet}>`;
}
