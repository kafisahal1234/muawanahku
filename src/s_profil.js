// Profil (biodata) & Keamanan untuk akun guru/pengurus. Nama tersinkron ke data guru di seluruh aplikasi.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Field, Section, Hint, Seg, Confirm, Sheet, PassInput, Pill, Empty } from "./ui.js";
import { fbSiap, fbDaftar, fbMasuk, fbVerifikasi, fbLupa, pesanAuth, salahSandi } from "./cloud.js";
import { S, get, put, toast } from "./store.js";
import * as L from "./logic.js";
import { me, FotoAv, FotoBesar, fotoPersegi, kunciFoto } from "./common.js";
import { siapkanFoto } from "./potong.js";
import { useEmailPasti } from "./lupa_sandi.js";
import { logUbah } from "./s_koreksi.js";
import { BIODATA } from "./biodata.js";

const BIO = [["tempatLahir", "Tempat lahir", "text", "Metro"], ["tglLahir", "Tanggal lahir", "date", ""], ["jk", "Jenis kelamin", "jk", ""], ["hp", "No. HP / WhatsApp", "tel", "08xx"],
  ["email", "Email", "email", "nama@email.com"], ["alamat", "Alamat", "area", "Alamat tinggal"], ["pendidikan", "Pendidikan terakhir", "text", "S1 Pendidikan …"],
  ["hafalan", "Hafalan Al-Qur'an", "text", "Misal: 30 juz / 10 juz"], ["mulaiTugas", "Mulai bertugas di pondok", "date", ""], ["hobi", "Hobi", "text", "Membaca, futsal, …"], ["motto", "Motto hidup", "area", ""]];
const umur = t => { if (!t) return null; const d = new Date(t), n = L.sekarangWib(); let u = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) u--; return u; };
const fmtNilai = (k, v) => (!v ? null : k === "tglLahir" || k === "mulaiTugas" ? L.fmtTgl(v, false) + (k === "tglLahir" && umur(v) != null ? ` · ${umur(v)} tahun` : "") : k === "jk" ? (v === "L" ? "Laki-laki" : "Perempuan") : v);

export function Profil() {
  useApp();
  const st = me(), pr = get("profil", st.id) || {}, [ed, setEd] = useState(false);
  const [f, setF] = useState(null);
  const mulai = () => { setF({ nama: st.nama, pendek: st.pendek, ...Object.fromEntries(BIO.map(([k]) => [k, pr[k] || ""])) }); setEd(true); };
  const simpan = async () => {
    if (!f.nama.trim()) return toast("Nama lengkap wajib diisi.", "err");
    const bio = Object.fromEntries(BIO.map(([k]) => [k, (f[k] || "").trim()]));
    // gabung dengan data profil lama agar foto profil (dan isian lain) tidak hilang
    const lama = get("profil", st.id) || {}; delete lama.id;
    let ok = await put("profil", st.id, { ...lama, ...bio, ts: Date.now() });
    if (ok && (f.nama.trim() !== st.nama || f.pendek.trim() !== st.pendek)) ok = await put("staffEdit", st.id, { ...((S.data.staffEdit || {})[st.id] || {}), nama: f.nama.trim(), pendek: f.pendek.trim() || st.pendek });
    if (ok) { logUbah("ubah", "profil", st.id, `Profil ${f.nama.trim()} diperbarui`); toast("Profil tersimpan"); setEd(false); }
  };
  const isi = BIO.filter(([k]) => pr[k]).length;
  if (ed) return html`<${SubHeader} title="Ubah profil" sub="Biodata diri" />
    <div class="wrap form-page">
      <${Section} t="Identitas" /><${Card}>
        <${Field} label="Nama lengkap dengan gelar"><input class="in" value=${f.nama} onInput=${e => setF({ ...f, nama: e.target.value })} /></${Field}>
        <${Field} label="Nama panggilan" hint="Tampil di jadwal, absen, dan beranda"><input class="in" value=${f.pendek} onInput=${e => setF({ ...f, pendek: e.target.value })} /></${Field}></${Card}>
      <${Section} t="Biodata" /><${Card}>${BIO.map(([k, lab, t, ph]) => html`<${Field} label=${lab}>${t === "area" ? html`<textarea class="in" rows="2" value=${f[k]} placeholder=${ph} onInput=${e => setF({ ...f, [k]: e.target.value })}></textarea>`
        : t === "jk" ? html`<${Seg} small items=${[["L", "Laki-laki"], ["P", "Perempuan"]]} value=${f[k]} onChange=${v => setF({ ...f, [k]: v })} />`
        : html`<input class="in" type=${t} inputmode=${t === "tel" ? "tel" : null} value=${f[k]} placeholder=${ph} onInput=${e => setF({ ...f, [k]: e.target.value })} />`}</${Field}>`)}</${Card}>
      <div class="sticky-act btn-stack"><${Btn} icon="check" onClick=${simpan}>Simpan profil</${Btn}><${Btn} kind="text" onClick=${() => setEd(false)}>Batal</${Btn}></div></div>`;
  return html`<${SubHeader} title="Profil" sub="Biodata diri" />
    <div class="wrap">
      <div class="prof-head"><${FotoEdit} nama=${st.pendek} /><b>${st.nama}</b><small>${st.roles.map(r => L.ROLE_LABEL[r]).join(" · ")}</small>
        <div class="prof-bar"><i style=${`width:${Math.round((isi / BIO.length) * 100)}%`}></i></div><small>Biodata terisi ${isi} dari ${BIO.length}</small></div>
      <${Section} t="Identitas" /><${Card} cls="kv-card"><div class="kv"><span>Nama lengkap</span><b>${st.nama}</b></div><div class="kv"><span>Nama panggilan</span><b>${st.pendek}</b></div>
        <div class="kv"><span>Peran</span><b>${st.roles.map(r => L.ROLE_LABEL[r]).join(", ")}</b></div>${L.asramaOf(st.id) ? html`<div class="kv"><span>Wali asrama</span><b>${L.asramaOf(st.id).nama}</b></div>` : null}
        ${L.halaqahOf(st.id) ? html`<div class="kv"><span>Halaqah</span><b>${L.halaqahOf(st.id).nama}</b></div>` : null}${st.ajar.length ? html`<div class="kv"><span>Mengajar</span><b>${st.ajar.map(([m, k]) => `${L.mapelById(m).nama} ${k}`).join(", ")}</b></div>` : null}</${Card}>
      <${Section} t="Biodata" /><${Card} cls="kv-card">${BIO.map(([k, lab]) => html`<div class="kv"><span>${lab}</span><b class=${pr[k] ? "" : "kosong"}>${fmtNilai(k, pr[k]) || "Belum diisi"}</b></div>`)}</${Card}>
      <${Btn} icon="edit" onClick=${mulai}>Ubah profil</${Btn}></div>`;
}

export function Keamanan() {
  useApp();
  const st = me(), ov = L.akunOv(st.username) || {}; const [ed, setEd] = useState(false); const [ask, setAsk] = useState(false); const pasti = useEmailPasti(ov.email);
  const lepas = async () => { setAsk(false); const o = { ...ov }; delete o.email; delete o.menungguReset; if (await put("akun", st.username, o)) { logUbah("ubah", "akun", st.username, "Email pemulihan dilepas"); toast("Email pemulihan dilepas"); } };
  return html`<${SubHeader} title="Keamanan" sub="Username, kata sandi, email pemulihan" />
    <div class="wrap"><${Section} t="Akun masuk" /><${Card} cls="kv-card">
      <div class="kv"><span>Username</span><b>${st.username}</b></div>
      <div class="kv"><span>Kata sandi</span><b>••••••••</b></div>
      <div class="kv"><span>Terakhir diubah</span><b>${ov.hash && ov.diubah ? L.fmtDT(new Date(ov.diubah).toISOString()) : "Belum pernah (sandi awal)"}</b></div></${Card}>
      <${Btn} icon="lock" onClick=${() => nav.go("ubahSandi")}>Ubah kata sandi</${Btn}>
      <${Section} t="Email pemulihan" /><${Card} cls="kv-card">
        <div class="kv"><span>Email</span><b>${ov.email || "Belum dipasang"}</b></div>
        ${ov.email ? html`<div class="kv"><span>Status</span><b>${pasti === false || (pasti === null && ov.menungguReset) ? html`<${Pill} t="Belum diverifikasi" tone="gold" />` : html`<${Pill} t=${pasti ? "Aktif" : "Terpasang"} />`}</b></div>` : null}</${Card}>
      <${Btn} kind=${ov.email ? "ghost" : "primary"} icon="mail" onClick=${() => setEd(true)}>${ov.email ? "Ganti email" : "Pasang email pemulihan"}</${Btn}>
      ${ov.email ? html`<div class="mt8"><${Btn} kind="ghost" onClick=${() => setAsk(true)}>Lepas email</${Btn}></div>` : null}
      <div class="mt12"><${Hint}>${ov.email ? (pasti === false ? "Email ini belum diverifikasi, jadi belum bisa dipakai saat lupa kata sandi. Buka email verifikasi yang kami kirim dan ketuk tautannya. Bila emailnya tidak ada, ketuk Ganti email dan isi email yang sama untuk mengirim ulang." : "Jika lupa kata sandi, ketuk “Lupa kata sandi?” di halaman masuk lalu isi email ini. Tautan untuk membuat sandi baru dikirim ke sini.") : "Pasang email agar bisa mengatur ulang kata sandi sendiri saat lupa. Tanpa email, reset sandi hanya bisa lewat Admin."}</${Hint}></div>
      ${ed ? html`<${PasangEmail} st=${st} ov=${ov} onClose=${() => setEd(false)} />` : null}
      <${Confirm} open=${ask} danger title="Lepas email pemulihan?" text="Setelah dilepas, lupa kata sandi hanya bisa direset oleh Admin." yes="Lepas" onYes=${lepas} onNo=${() => setAsk(false)} /></div>`;
}
function PasangEmail({ st, ov, onClose }) {
  const [email, setEmail] = useState(ov.email || ""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [info, setInfo] = useState("");
  const simpan = async () => {
    setErr(""); const e = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return setErr("Format email tidak benar.");
    const lain = L.staffDariEmail(e); if (lain && lain.username !== st.username) return setErr("Email ini sudah dipakai akun lain.");
    if (!(await L.cekSandi(st.username, pw, st))) return setErr("Kata sandi salah. Isi sandi akun MuawanahQu, bukan sandi email.");
    if (pw.length < 6) return setErr("Kata sandi Anda terlalu pendek untuk email pemulihan. Ubah dulu kata sandi (minimal 8 karakter, huruf dan angka).");
    if (!fbSiap()) return setErr("Butuh koneksi internet.");
    setBusy(true);
    let tunggu = false;
    try { await fbDaftar(e, pw); }
    catch (x) {
      if (!/email-already-in-use/.test(x.code || "")) { setBusy(false); return setErr(pesanAuth(x)); }
      try { await fbVerifikasi(await fbMasuk(e, pw)); } catch (y) { if (!salahSandi(y)) { setBusy(false); return setErr(pesanAuth(y)); } try { await fbLupa(e); tunggu = true; } catch (z) { setBusy(false); return setErr(pesanAuth(z)); } }
    }
    const o = { ...ov, email: e, emailTs: Date.now() }; if (tunggu) o.menungguReset = true; else delete o.menungguReset;
    await put("akun", st.username, o); logUbah("ubah", "akun", st.username, "Email pemulihan dipasang");
    setBusy(false);
    if (tunggu) setInfo(`Email ${e} sudah pernah terdaftar. Kami kirim tautan ke email itu: buka dan ikuti sampai selesai, supaya email itu terbukti milik Anda. Sandi masuk aplikasi tidak berubah.`);
    else { toast("Email pemulihan terpasang. Cek email untuk verifikasi."); onClose(); }
  };
  return html`<${Sheet} open=${true} title=${ov.email ? "Ganti email pemulihan" : "Pasang email pemulihan"} onClose=${onClose}>${info ? html`<p>${info}</p><${Btn} onClick=${onClose}>Mengerti</${Btn}>` : html`
    <${Field} label="Email aktif (Gmail, dsb.)"><input class="in" type="email" inputmode="email" autocomplete="email" autocapitalize="none" value=${email} placeholder="nama@gmail.com" onInput=${x => setEmail(x.target.value)} /></${Field}>
    <${Field} label="Kata sandi saat ini" hint="Sandi akun MuawanahQu, bukan sandi email"><${PassInput} value=${pw} onInput=${x => setPw(x.target.value)} /></${Field}>
    ${err ? html`<div class="note red"><${Icon} n="alert" s=${18} />${err}</div>` : null}
    <${Btn} disabled=${busy || !email || !pw} onClick=${simpan}>${busy ? "Menyimpan…" : "Simpan email"}</${Btn}>
    <p class="small mt8">Firebase akan mengirim email verifikasi. Email dipakai hanya untuk mengatur ulang kata sandi.</p>`}</${Sheet}>`;
}

// Foto profil: bisa ditambah/diganti oleh pemilik akun (guru maupun wali)
// v5.87: terkunci = hanya lihat (foto santri diatur Admin & wali asrama, bukan wali)
export function FotoEdit({ nama, size = 96, kunci, terkunci }) {
  useApp();
  const k = kunci || kunciFoto(nav.user), pr = get("profil", k) || {}, [busy, setBusy] = useState(false), [ask, setAsk] = useState(false);
  const pilih = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    if (!/^image\//.test(f.type)) return toast("Pilih file gambar (JPG/PNG).", "err");
    setBusy(true); try { const h = await siapkanFoto(f, 480), o = { ...pr, foto: h.foto, fotoTs: Date.now() }; delete o.fotoBadan; delete o.fotoMasker; delete o.posterGagal; if (h.fotoBadan) { o.fotoBadan = h.fotoBadan; o.fotoMasker = h.fotoMasker; }
      if (await put("profil", k, o)) toast((pr.foto ? "Foto profil diganti" : "Foto profil ditambahkan") + (h.fotoBadan ? " · latar dihapus untuk poster" : ""), h.fotoBadan ? "ok" : undefined); if (h.gagalPoster) setTimeout(() => toast("Latar foto belum bisa dihapus untuk poster: " + h.gagalPoster, "err"), 1600); } catch (x) { toast("Foto tidak bisa dibaca. Coba foto lain.", "err"); } setBusy(false); };
  const hapus = async () => { setAsk(false); const o = { ...pr }; delete o.foto; delete o.fotoBadan; delete o.fotoMasker; if (await put("profil", k, o)) toast("Foto profil dihapus"); };
  const [lihat, setLihat] = useState(false);
  if (terkunci) return html`<div class="foto-blk"><div class="foto-edit">${pr.foto ? html`<button type="button" class="foto-btn" aria-label="Lihat foto profil" onClick=${() => setLihat(true)}><${FotoAv} src=${pr.foto} nama=${nama} size=${size} /></button>` : html`<span class="foto-btn"><${FotoAv} nama=${nama} size=${size} /></span>`}</div>
    <small class="small foto-kunci"><${Icon} n="lock" s=${12} /> Foto diatur wali asrama</small>
    ${lihat && pr.foto ? html`<${FotoBesar} src=${pr.foto} nama=${nama} onClose=${() => setLihat(false)} />` : null}</div>`;
  return html`<div class="foto-blk"><div class="foto-edit">
      ${pr.foto ? html`<button type="button" class="foto-btn" aria-label="Lihat foto profil" onClick=${() => setLihat(true)}><${FotoAv} src=${pr.foto} nama=${nama} size=${size} /></button>`
        : html`<label class="foto-btn" aria-label="Tambah foto profil"><${FotoAv} nama=${nama} size=${size} /><input type="file" accept="image/*" onChange=${pilih} /></label>`}
      <label class="fe-btn" aria-label=${pr.foto ? "Ganti foto profil" : "Tambah foto profil"}>${busy ? "…" : html`<${Icon} n="camera" s=${16} w=${2.4} />`}<input type="file" accept="image/*" onChange=${pilih} /></label></div>
    <small class="small">${pr.foto ? html`Ketuk foto untuk memperbesar · <button class="link" style="min-height:32px" onClick=${() => setAsk(true)}>Hapus foto</button>` : "Ketuk untuk menambahkan foto profil"}</small>
    ${lihat && pr.foto ? html`<${FotoBesar} src=${pr.foto} nama=${nama} onClose=${() => setLihat(false)} />` : null}
    <${Confirm} open=${ask} danger title="Hapus foto profil?" text="Foto diganti inisial nama." yes="Hapus" onYes=${hapus} onNo=${() => setAsk(false)} /></div>`;
}

// Profil wali: biodata ananda diisi dan diperbarui oleh wali sendiri; yang terkunci hanya kode akses (dan penempatan kelas/asrama/halaqah oleh pondok)
const BIO_S = [["panggilan", "Nama panggilan", "text"], ["nis", "NIS", "text"], ["tempatLahir", "Tempat lahir", "text"], ["lahir", "Tanggal lahir", "date"], ["hobi", "Hobi", "text"], ["cita", "Cita-cita", "text"],
  ["alamat", "Alamat", "area"], ["ayah", "Nama ayah", "text"], ["ibu", "Nama ibu", "text"], ["hpWali", "No. HP wali", "tel"]];
// musyrif (wali asrama) boleh mengurus biodata & foto santri asramanya; Admin semua santri
export const bolehUrusSantri = (m, s) => !!m && !!s && ((m.roles || []).includes("admin") || L.ASRAMA.some(x => x.id === s.asrama && x.musyrif === m.id));
export function WaliProfil({ sid }) {
  useApp();
  const [ed, setEd] = useState(false), [f, setF] = useState(null);
  const staf = !!sid && nav.user.kind === "staff", s = L.santriById(staf ? sid : nav.user.id);
  if (!s || (staf && !bolehUrusSantri(me(), s))) return html`<${SubHeader} title="Biodata Santri" /><div class="wrap"><${Card}><${Empty} t="Santri ini bukan anggota asrama Anda." icon="lock" /></${Card}></div>`;
  const a = L.asramaAman(s.asrama);
  const val = k => (k === "lahir" ? (s.lahir ? L.fmtTgl(s.lahir, false) : null) : s[k]);
  // kolom biodata lain yang sudah terisi (dari impor admin) ikut tampil & bisa diubah wali; data tambahan hanya ditampilkan
  const LAIN = BIODATA.filter(([k]) => !BIO_S.some(([b]) => b === k) && s[k]).map(([k, l]) => [k, l, k.startsWith("hp") ? "tel" : "text"]), SEMUA = [...BIO_S, ...LAIN];
  const tambahan = Object.entries(s.tambahan || {}).filter(([, v]) => v);
  // data identitas (dasar kode akses & kontak resmi) hanya diubah Admin pondok
  const KUNCI = ["panggilan", "nis", "lahir", "hpWali"], BISA = SEMUA.filter(([k]) => !KUNCI.includes(k));
  const mulai = () => { setF(Object.fromEntries(BISA.map(([k]) => [k, s[k] || ""]))); setEd(true); };
  const simpan = async () => {
    const lama = (S.data.santriEdit || {})[s.id] || {}, baru = { ...lama, ...Object.fromEntries(BISA.map(([k]) => [k, String(f[k] || "").trim()])), ...(staf ? { diubahMusyrif: Date.now() } : { diubahWali: Date.now() }) };
    if (await put("santriEdit", s.id, baru)) { logUbah("ubah", "santriEdit", s.id, `Biodata ${baru.nama || s.nama} diperbarui oleh ${staf ? "musyrif " + (me() || {}).pendek : "wali"}`, lama); toast(staf ? "Biodata santri tersimpan" : "Biodata ananda tersimpan"); setEd(false); }
  };
  if (ed) return html`<${SubHeader} title=${staf ? "Ubah Biodata Santri" : "Ubah Biodata Ananda"} sub=${s.nama} />
    <div class="wrap form-page"><${Card} title="Diubah oleh Admin pondok" cls="kv-card">
        ${[["Nama lengkap", s.nama], ...SEMUA.filter(([k]) => KUNCI.includes(k)).map(([k, lab]) => [lab, val(k)])].map(([lab, v]) => html`<div class="kv"><span>${lab}</span><b class=${v ? "" : "kosong"}><${Icon} n="lock" s=${13} /> ${v || "Belum diisi"}</b></div>`)}
        <p class="small" style="margin:6px 0 0">Bila ada yang salah, hubungi Admin pondok untuk memperbaikinya.</p></${Card}>
      <${Card} title=${staf ? "Bisa diubah musyrif & wali" : "Bisa diubah wali"}>
      ${BISA.map(([k, lab, t]) => html`<${Field} label=${lab}>${t === "area" ? html`<textarea class="in" rows="2" value=${f[k]} onInput=${e => setF({ ...f, [k]: e.target.value })}></textarea>`
        : html`<input class="in" type=${t === "tel" ? "tel" : t} inputmode=${t === "tel" ? "tel" : null} value=${f[k]} onInput=${e => setF({ ...f, [k]: e.target.value })} />`}</${Field}>`)}</${Card}>
      <${Hint}>Masuk aplikasi: NIS <b>${L.nisBersih(s.nis) || "—"}</b>, kata sandi <b>${L.sandiWali(s)}</b>.</${Hint}>
      <div class="sticky-act btn-stack"><${Btn} icon="check" onClick=${simpan}>Simpan biodata</${Btn}><${Btn} kind="text" onClick=${() => setEd(false)}>Batal</${Btn}></div></div>`;
  const isi = BIO_S.filter(([k]) => s[k]).length;
  return html`<${SubHeader} title=${staf ? "Biodata Santri" : "Profil Ananda"} sub=${staf ? `Asrama ${a.nama} · diurus musyrif & wali` : "Data utama oleh pondok · pelengkap oleh wali"} />
    <div class="wrap"><div class="prof-head"><${FotoEdit} nama=${s.nama} kunci=${"s_" + s.id} terkunci=${!staf} /><b>${s.nama}</b><small>Kelas ${s.kelas} · Asrama ${a.nama} · ${L.namaHalaqah(s)}</small>
      <div class="prof-bar"><i style=${`width:${Math.round((isi / BIO_S.length) * 100)}%`}></i></div><small>Biodata terisi ${isi} dari ${BIO_S.length}</small></div>
      <${Section} t="Cara masuk aplikasi" /><${Card} cls="kv-card"><div class="kv"><span>Username (NIS)</span><b>${L.nisBersih(s.nis) || "NIS belum diisi Admin"}</b></div><div class="kv"><span>Kata sandi</span><b>${L.sandiWali(s)}</b></div><p class="small" style="margin:6px 0 0">${staf ? "Kata sandi = nama panggilan + tanggal lahir. Berikan hanya kepada wali santri ini." : "Kata sandi = nama panggilan + tanggal lahir ananda."}</p></${Card}>
      <${Section} t="Biodata" /><${Card} cls="kv-card"><div class="kv"><span>Nama lengkap <${Icon} n="lock" s=${12} /></span><b>${s.nama}</b></div>
        ${SEMUA.map(([k, lab]) => html`<div class="kv"><span>${lab}${KUNCI.includes(k) ? html` <${Icon} n="lock" s=${12} />` : null}</span><b class=${val(k) ? "" : "kosong"}>${val(k) || "Belum diisi"}</b></div>`)}</${Card}>
      ${tambahan.length ? html`<${Section} t="Data tambahan dari pondok" /><${Card} cls="kv-card">${tambahan.map(([l, v]) => html`<div class="kv"><span>${l}</span><b>${v}</b></div>`)}</${Card}>` : null}
      <p class="small" style="margin:2px 4px 10px"><${Icon} n="lock" s=${13} /> Nama lengkap, nama panggilan, NIS, tanggal lahir, dan No. HP wali hanya bisa diubah oleh Admin pondok.${staf ? null : html` <button class="link" onClick=${() => nav.go("kontakUstadz")}>Hubungi Admin</button>`}</p>
      <${Btn} icon="edit" onClick=${mulai}>${staf ? "Ubah biodata santri" : "Ubah biodata ananda"}</${Btn}>
      <p class="small center mt8">Kelas, asrama, dan halaqah ditentukan pondok.</p></div>`;
}

// Biodata santri satu asrama (untuk musyrif): foto, kelengkapan biodata, kode akses wali — hanya anggota asramanya
export function BiodataAsrama() {
  useApp();
  const m = me(), a = L.asramaOf(m.id), list = a ? L.santriAsrama(a.id) : [], [cari, setCari] = useState(""), q = cari.trim().toLowerCase();
  if (!a) return html`<${SubHeader} title="Biodata Santri" /><div class="wrap"><${Card}><${Empty} t="Akun ini belum memegang asrama." icon="moon" /></${Card}></div>`;
  const l = list.filter(s => !q || s.nama.toLowerCase().includes(q) || String(s.nis || "").includes(q)), lengkap = s => BIO_S.filter(([k]) => s[k]).length;
  return html`<${SubHeader} title="Biodata Santri" sub=${`Asrama ${a.nama} · ${list.length} santri`} />
    <div class="wrap"><${Hint}>Lengkapi biodata dan foto santri asrama Anda. Foto setengah badan dipakai juga untuk poster kabar (latar dihapus otomatis). Data identitas tetap diubah Admin.</${Hint}>
      <input class="in" type="search" placeholder="Cari nama / NIS…" value=${cari} onInput=${e => setCari(e.target.value)} style="margin:4px 0 10px" />
      <${Card}>${l.map(s => { const n = lengkap(s), pr = get("profil", "s_" + s.id) || {};
        return html`<button type="button" key=${s.id} class="row-btn bio-row" onClick=${() => nav.go("biodataSantri", { sid: s.id })}><${FotoAv} src=${pr.foto} nama=${s.nama} size=${44} />
          <span class="bio-t"><b>${s.nama}</b><small>Kelas ${s.kelas || "—"} · biodata ${n}/${BIO_S.length}${pr.fotoBadan ? " · foto poster ✓" : pr.foto ? "" : " · belum ada foto"}</small><small class="bio-kode">Masuk: NIS <b>${L.nisBersih(s.nis) || "—"}</b> · sandi <b>${L.sandiWali(s)}</b></small></span>
          <${Icon} n="right" s=${18} /></button>`; })}${!l.length ? html`<${Empty} t="Tidak ada santri yang cocok." />` : null}</${Card}></div>`;
}
