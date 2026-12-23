// v9.30 Papan peringkat Kuis Islami untuk semua pengguna: ustadz, wali santri, dan tamu (keputusan pengguna 23 Des 2026).
// mk_papan/<Senin pekan | semua>/<golongan>/<idPemain> {nama (nama main, bukan nama lengkap), jenis, poin, ubah = jam server}. idPemain: akun = pelaku(), tamu = t_<uid anonim>.
// Poin yang didapat masuk antrean di HP (kuis_gol.js), dikirim paling sering tiap 20 detik dan paling banyak 400 sekali kirim (batas yang sama dijaga firestore.rules).
// Sebelum nama main dipilih, tidak ada yang dikirim. Tanpa database (mode contoh) papan disimpan di HP: mq:papan-lokal.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm, Kerangka, Btn, useSinyal } from "./ui.js";
import { S, toast } from "./store.js";
import { me } from "./common.js";
import { pelaku } from "./kabar.js";
import { tambahPapan, atasPapan, letakPapan, hapusPapan, uidSaya } from "./cloud.js";
import { GOL, gol, idGol, namaMain, setNama, usulNama, samaran, cekNama, rapikanNama, MAKS_NAMA, seninIni, antrean, simpanAntrean } from "./kuis_gol.js";
import { bunyi } from "./kuis_suara.js";
import { LaporSheet, tampilIsi } from "./lapor_isi.js";

const N = 20, JEDA = 20500, MAKS = 400, KL = "mq:papan-lokal", UMUR = 60000;
const JENIS = { staff: "Ustadz", wali: "Wali santri", tamu: "Tamu" };
const jenisKu = () => { const u = nav.user; return !u || u.kind === "tamu" ? "tamu" : u.kind === "wali" ? "wali" : "staff"; };
const idKu = () => pelaku() || (S.cloud ? (uidSaya() ? "t_" + uidSaya() : "") : "t_hp");
const angka = n => Number(n || 0).toLocaleString("id-ID");
const lokal = () => { try { return JSON.parse(localStorage.getItem(KL) || "{}") || {}; } catch (e) { return {}; } };
const daftarLokal = (w, g) => Object.entries((lokal()[w] || {})[g] || {}).map(([id, x]) => ({ id, g, ...x })).sort((a, b) => b.poin - a.poin);

let _simpan = {}, _akhir = 0, _jalan = null, _tahan = 0, _tunda = 0;
const ingat = (k, f) => { const x = _simpan[k]; if (x && Date.now() - x.t < UMUR) return x.p; const p = f(); _simpan[k] = { t: Date.now(), p }; p.catch(() => { delete _simpan[k]; }); return p; };
const atas = (w, g) => ingat("a" + w + g, async () => (S.cloud ? (await atasPapan(w, g, N)) || [] : daftarLokal(w, g).slice(0, N)));
const letak = (w, g) => ingat("l" + w + g + idKu(), async () => { const id = idKu(); if (!id) return null; if (S.cloud) return letakPapan(w, g, id); const l = daftarLokal(w, g), i = l.findIndex(x => x.id === id); return i < 0 ? null : { poin: l[i].poin, nama: l[i].nama, ke: l.filter(x => x.poin > l[i].poin).length + 1 }; });
async function tambah(w, g, poin) {
  const d = { nama: namaMain(), jenis: jenisKu() }, id = idKu(); if (!id) throw new Error("belum tersambung");
  if (S.cloud) return tambahPapan(w, g, id, d, poin);
  const p = lokal(); for (const k of [w, "semua"]) { const x = ((p[k] = p[k] || {})[g] = p[k][g] || {}); x[id] = { ...d, poin: ((x[id] || {}).poin || 0) + poin }; } localStorage.setItem(KL, JSON.stringify(p));
}
/** mengirim poin yang menunggu; dipanggil setelah selesai main dan saat menu kuis dibuka */
export function kirimPoin() {
  if (_jalan) return _jalan; const l = antrean(), g = idGol(), x = l.find(y => y.g === g && y.p > 0);
  if (!x || !namaMain() || navigator.onLine === false || Date.now() < _tahan) return Promise.resolve(false);
  const sisa = S.cloud ? _akhir + JEDA - Date.now() : 0; if (sisa > 0) { clearTimeout(_tunda); _tunda = setTimeout(kirimPoin, sisa + 200); return Promise.resolve(false); }
  const p = Math.min(MAKS, x.p), kurangi = () => simpanAntrean(antrean().map(y => (y.g === g && y.w === x.w ? { ...y, p: y.p - p } : y)));
  _jalan = tambah(x.w, g, p).then(() => { kurangi(); return true; }, e => {
    if (e && e.message === "timeout") kurangi(); // tulisannya sudah diantrekan Firestore dan terkirim sendiri; jangan dihitung dua kali
    else _tahan = Date.now() + (e && e.code === "permission-denied" ? 600000 : 30000); return false;
  }).then(ok => { _akhir = Date.now(); _jalan = null; if (ok) _simpan = {}; if (antrean().some(y => y.g === g && y.p > 0)) { clearTimeout(_tunda); _tunda = setTimeout(kirimPoin, JEDA + 200); } return ok; });
  return _jalan;
}

// ---------- nama main ----------
export function LembarNama({ open, onClose, onSimpan }) {
  const [n, setN] = useState(""), [salah, setSalah] = useState("");
  useEffect(() => { if (open) { setN(namaMain() || usulNama()); setSalah(""); } }, [open]);
  const simpan = () => { const s = cekNama(n); if (s) { setSalah(s); return; } setNama(n); bunyi("pilih"); onClose(); kirimPoin().then(() => onSimpan && onSimpan()); };
  return html`<${Sheet} open=${open} onClose=${onClose} title="Nama di papan peringkat"><div class="qz-nama"><label>Nama main<input class="in" value=${n} maxlength=${MAKS_NAMA} autocomplete="off" onInput=${e => { setN(rapikanNama(e.target.value)); setSalah(""); }} /></label>
    ${salah ? html`<p class="salah" role="alert">${salah}</p>` : null}<button type="button" class="qz-acak" onClick=${() => { setN(samaran()); setSalah(""); }}><${Icon} n="repeat" s=${17} w=${2.2} />Pilihkan nama lain</button>
    <p>Nama ini terlihat oleh semua pemain. Jangan memakai nama lengkap atau nomor HP.</p><${Btn} onClick=${simpan}>Simpan nama</${Btn}></div></${Sheet}>`;
}

// ---------- tampilan ----------
const WARNA = ["#0E7490", "#A2433F", "#2F7A3E", "#7A3B8F", "#8A5520", "#1F5E93", "#A03A5C", "#54683A"];
const Avatar = ({ x }) => html`<span class="qz-av" style=${`background:${WARNA[[...x.id].reduce((a, c) => a + c.charCodeAt(0), 0) % WARNA.length]}`} aria-hidden="true">${(x.nama || "?").trim().charAt(0).toUpperCase()}</span>`;
const Mahkota = ({ k }) => html`<svg class="qz-mahkota" width="34" height="26" viewBox="0 0 34 26" aria-hidden="true"><path d="M3 7l7 6 7-11 7 11 7-6-3 16H6z" fill=${["#F6B92C", "#B9C4CC", "#D08A4E"][k]} stroke=${["#A66F08", "#77858F", "#8A5226"][k]} stroke-width="2" stroke-linejoin="round" /></svg>`;
function usePapan(w, g) {
  const sinyal = useSinyal(), [d, setD] = useState(null), [segar, setSegar] = useState(0);
  useEffect(() => { let hidup = true; setD(null); const gs = g === "semua" ? GOL.map(x => x.id) : [g];
    kirimPoin().then(() => Promise.all([Promise.all(gs.map(x => atas(w, x))), g === "semua" ? null : letak(w, g).catch(() => null)])).then(([l, s]) => { if (!hidup) return; const u = l.flat().sort((a, b) => b.poin - a.poin).slice(0, N); let ke = 0; u.forEach((x, i) => { x.ke = i && u[i - 1].poin === x.poin ? ke : (ke = i + 1); }); setD({ l: u, s }); }).catch(e => hidup && setD({ galat: e && e.code === "permission-denied" ? "Papan peringkat belum dibuka. Poin Anda tersimpan di HP dan akan ikut dihitung." : "Papan peringkat belum bisa dimuat. Periksa sinyal, lalu coba lagi." }));
    return () => { hidup = false; }; }, [w, g, segar, sinyal, S.cloud ? 1 : 0]);
  return [d, () => { _simpan = {}; setSegar(x => x + 1); }];
}
let _w = "pekan", _g = "";
export function TabPeringkat() {
  useApp(); const [w, setW] = useState(_w), [g, setG] = useState(_g || idGol()), [nama, setNamaBuka] = useState(false), [hapus, setHapus] = useState(null), [lapor, setLapor] = useState(null), [d, muat] = usePapan(w === "pekan" ? seninIni() : "semua", g);
  const id = idKu(), kini = namaMain(), m = nav.user && nav.user.kind === "staff" && me(), admin = !!(m && (m.rolesAsli || m.roles || []).includes("admin")), pekan = w === "pekan" ? seninIni() : "semua", tj = x => [pekan, x.g, x.id].join("."), l = ((d && d.l) || []).filter(x => x.id === id || tampilIsi(tj(x), "")), ada = l.some(x => x.id === id), tiga = l.slice(0, 3), menunggu = antrean().filter(x => x.g === idGol()).reduce((a, x) => a + x.p, 0);
  const baris = x => html`<li key=${x.g + x.id} class=${x.id === id ? "saya" : ""}><b class="ke">${x.ke}</b><${Avatar} x=${x} /><span><b>${x.nama}</b><small>${x.id === id ? "Anda" : JENIS[x.jenis] || ""}${g === "semua" ? ` · ${(gol(x.g) || {}).n || ""}` : ""}</small></span><b class="poin">${angka(x.poin)}</b>${admin && x.id !== id ? html`<button type="button" aria-label=${"Hapus " + x.nama + " dari papan"} onClick=${() => setHapus(x)}><${Icon} n="x" s=${17} w=${2.4} /></button>` : !admin && x.id !== id ? html`<button type="button" class="lp" aria-label=${"Laporkan nama " + x.nama} onClick=${() => setLapor(x)}><${Icon} n="flag" s=${16} w=${2.1} /></button>` : null}</li>`;
  return html`<div class="qz-papan"><div class="qz-seg" role="tablist">${[["pekan", "Pekan ini"], ["semua", "Semua waktu"]].map(([k, n]) => html`<button type="button" role="tab" key=${k} aria-selected=${w === k} class=${w === k ? "on" : ""} onClick=${() => { bunyi("ketuk"); _w = k; setW(k); }}>${n}</button>`)}</div>
    <div class="qz-chips">${[...GOL.map(x => [x.id, x.n]), ["semua", "Semua"]].map(([k, n]) => html`<button type="button" key=${k} aria-pressed=${g === k} class=${g === k ? "on" : ""} onClick=${() => { bunyi("ketuk"); _g = k; setG(k); }}>${n}</button>`)}</div>
    ${!kini ? html`<section class="qz-ajak"><div><b>Ikut papan peringkat</b><small>${menunggu ? `${angka(menunggu)} poin Anda menunggu nama main.` : "Pilih nama main, lalu poin Anda ikut dihitung."}</small></div><button type="button" onClick=${() => setNamaBuka(true)}>Pilih nama</button></section>` : null}
    ${!d ? html`<${Kerangka} n=${5} />` : d.galat ? html`<div class="qz-kosong"><p>${d.galat}</p><button type="button" onClick=${muat}>Coba lagi</button></div>`
      : !l.length ? html`<div class="qz-kosong"><p>${w === "pekan" ? "Belum ada yang main pekan ini. Jadilah yang pertama." : "Belum ada pemain di sini."}</p></div>`
      : html`${tiga.length === 3 ? html`<div class="qz-podium">${[1, 0, 2].map(i => { const x = tiga[i]; return html`<div key=${i} role=${x.id === id ? null : "button"} tabindex=${x.id === id ? null : 0} aria-label=${x.id === id ? null : `${x.nama}, peringkat ${x.ke}. Laporkan nama`} onClick=${() => x.id !== id && (admin ? setHapus(x) : setLapor(x))} class=${"p" + (i + 1) + (x.id === id ? " saya" : "")}><${Mahkota} k=${i} /><${Avatar} x=${x} /><b>${x.nama}</b><small>${angka(x.poin)} poin</small><i>${x.ke}</i></div>`; })}</div>` : null}
        <ol class="qz-daftar">${(tiga.length === 3 && !admin ? l.slice(3) : l).map(baris)}</ol>
        ${d.s && !ada ? html`<ol class="qz-daftar diri">${baris({ ...d.s, id, g, jenis: jenisKu() })}</ol>` : null}`}
    ${kini ? html`<button type="button" class="qz-ubah" onClick=${() => setNamaBuka(true)}>Nama main Anda: <b>${kini}</b><span>Ubah</span></button>` : null}
    <p class="qz-ket">Poin dari semua level dan permainan dihitung. Papan pekan ini mulai lagi setiap Senin. Ada nama yang tidak pantas? Ketuk benderanya, atau ketuk pemain di podium.</p>
    <${LembarNama} open=${nama} onClose=${() => setNamaBuka(false)} onSimpan=${muat} />
    ${lapor ? html`<${LaporSheet} x=${{ jenis: "nama", target: tj(lapor), isi: lapor.nama, dari: "" }} onClose=${() => setLapor(null)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus dari papan?" text=${hapus ? `"${hapus.nama}" dihapus dari papan ini. Bila ia main lagi, namanya bisa muncul kembali.` : ""} yes="Hapus" onYes=${async () => { const x = hapus; setHapus(null); try { if (S.cloud) await hapusPapan(w === "pekan" ? seninIni() : "semua", x.g, x.id); toast("Sudah dihapus dari papan"); muat(); } catch (e) { toast("Belum bisa dihapus.", "err"); } }} onNo=${() => setHapus(null)} /></div>`;
}
/** tiga teratas pekan ini di Beranda kuis */
export function CuplikanPapan({ onBuka }) {
  const g = idGol(), [d] = usePapan(seninIni(), g), id = idKu(); if (!d || d.galat || !d.l.length) return null;
  return html`<button type="button" class="qz-cuplik" onClick=${onBuka}><span class="jd"><b>Peringkat pekan ini</b><small>${gol(g).n}</small></span>${d.l.slice(0, 3).map(x => html`<span key=${x.id} class=${"b" + (x.id === id ? " saya" : "")}><i>${x.ke}</i><${Avatar} x=${x} /><b>${x.nama}</b><em>${angka(x.poin)}</em></span>`)}${d.s && !d.l.slice(0, 3).some(x => x.id === id) ? html`<span class="b saya"><i>${d.s.ke}</i><${Avatar} x=${{ id, nama: d.s.nama }} /><b>Anda</b><em>${angka(d.s.poin)}</em></span>` : null}</button>`;
}
/** di layar hasil: mengirim poin, lalu menampilkan peringkat pekan ini */
export function BarisPeringkat() {
  const [d, setD] = useState(null), [nama, setNamaBuka] = useState(false), ada = !!namaMain(), muat = () => letak(seninIni(), idGol()).then(setD).catch(() => setD(null));
  useEffect(() => { if (!ada) return; let hidup = true; kirimPoin().then(() => hidup && muat()); return () => { hidup = false; }; }, []);
  if (!ada) return html`<section class="qz-ajak"><div><b>Masuk papan peringkat</b><small>Pilih nama main supaya poin ini ikut dihitung.</small></div><button type="button" onClick=${() => setNamaBuka(true)}>Pilih nama</button><${LembarNama} open=${nama} onClose=${() => setNamaBuka(false)} onSimpan=${muat} /></section>`;
  return d ? html`<p class="qz-baris"><svg width="22" height="22" viewBox="0 0 34 34" aria-hidden="true"><path d="M7 7H3q0 9 7 10M27 7h4q0 9-7 10" fill="none" stroke="#C98A1B" stroke-width="3" /><path d="M8 4h18v9q0 9-9 9t-9-9z" fill="#F6B92C" /><path d="M15 21h4v5h-4zM9 25h16v6H9z" fill="#A9701A" /></svg><span>Peringkat <b>${d.ke}</b> pekan ini di ${gol(idGol()).n}</span><em>${angka(d.poin)} poin</em></p>` : null;
}
