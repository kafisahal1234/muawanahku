// v9.36 Pemain kuis (permintaan pengguna 23 Des 2026): satu HP atau satu akun bisa dipakai beberapa nama untuk kuis dan permainan.
// Setiap nama punya poin, bintang, dan kebunnya sendiri. Disimpan di HP (mq:kuis-pemain[:<akun>]) → {aktif, l: {id: nama}}.
// Pemain utama ber-id "" memakai kunci lama (kemajuan yang sudah ada tidak hilang); papan juara Kuis bersama hanya menghitung pemain utama.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Btn, Confirm } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import * as L from "./logic.js";
import { pelaku } from "./kabar.js";
import { identitasTamu } from "./tamu_id.js";
import { kataKasar } from "./lapor_isi.js";

export const MAKS_PEMAIN = 5;
const akhiran = () => (pelaku() ? ":" + pelaku() : "");
const kDaftar = () => "mq:kuis-pemain" + akhiran();
const _mem = {}; // bila penyimpanan HP ditolak (mode samaran)
const baca = () => { const k = kDaftar(); let o = null; try { o = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { } o = o || _mem[k] || {}; return { aktif: o.aktif && o.l && o.l[o.aktif] ? o.aktif : "", l: { ...(o.l || {}) } }; };
let _versi = 0; // naik setiap ganti/hapus pemain supaya kemajuan dibaca ulang
const tulis = o => { const k = kDaftar(); _mem[k] = o; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { } _versi++; segarkanTampilan(); };

export const versiPemain = () => _versi;
export const idPemain = () => baca().aktif;
export const kunciMain = (id = idPemain()) => "mq:kuis-main" + akhiran() + (id ? "#" + id : "");
const namaAkun = () => {
  const u = nav.user; if (!u || u.kind === "tamu") return (identitasTamu() || {}).nama || "";
  const x = u.kind === "wali" ? L.santriById(u.id) : L.staffById(u.id);
  return (x && (x.panggilan || x.nama)) || "";
};
const namaDari = (o, id) => o.l[id] || (id ? "Pemain" : namaAkun() || "Saya");
export const namaPemain = () => { const o = baca(); return namaDari(o, o.aktif); };
export const daftarPemain = () => { const o = baca(), ids = ["", ...Object.keys(o.l).filter(Boolean).sort()];
  return ids.map(id => { let p = 0; try { p = (JSON.parse(localStorage.getItem(kunciMain(id)) || "{}").poin) || 0; } catch (e) { } return { id, nama: namaDari(o, id), poin: p, aktif: id === o.aktif }; }); };

const rapi = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 24);
export const pilihPemain = id => { const o = baca(); tulis({ ...o, aktif: id }); };
/** mengembalikan pesan galat, atau "" bila berhasil */
export function simpanNama(id, teks) {
  const n = rapi(teks), o = baca();
  if (!/\p{L}.*\p{L}/u.test(n)) return "Tulis namanya, minimal dua huruf.";
  if (/\d{5,}/.test(n.replace(/[ .-]/g, ""))) return "Jangan menulis nomor HP.";
  if (kataKasar(n)) return "Pilih nama yang baik.";
  if (daftarPemain().some(x => x.id !== id && x.nama.toLocaleLowerCase("id") === n.toLocaleLowerCase("id"))) return "Nama ini sudah ada.";
  if (id === null) { if (daftarPemain().length >= MAKS_PEMAIN) return `Paling banyak ${MAKS_PEMAIN} nama.`; id = "p" + Date.now().toString(36); o.aktif = id; }
  o.l[id] = n; tulis(o); return "";
}
const buangKemajuan = id => { try { localStorage.removeItem(kunciMain(id)); if (id) localStorage.removeItem("mq:kuis-gol" + akhiran() + "#" + id);
  const awal = "mq:kuis:" + (pelaku() || "tamu") + (id ? "#" + id : "") + ":"; Object.keys(localStorage).filter(k => k.startsWith(awal)).forEach(k => localStorage.removeItem(k)); } catch (e) { } };
let _buang = null; export const padaBuangPemain = f => { _buang = f; };
export function hapusPemain(id) { if (!id) return; if (_buang) _buang(id); buangKemajuan(id); const o = baca(); delete o.l[id]; if (o.aktif === id) o.aktif = ""; tulis(o); }
export function ulangPemain() { try { localStorage.removeItem(kunciMain()); } catch (e) { } _versi++; segarkanTampilan(); }

export function LembarPemain({ open, onClose }) {
  useApp(); const [form, setForm] = useState(null), [teks, setTeks] = useState(""), [err, setErr] = useState(""), [tanya, setTanya] = useState(null);
  if (!open) return null;
  const l = daftarPemain(), kini = l.find(x => x.aktif) || l[0];
  const isiForm = (id, awal) => { setForm({ id }); setTeks(awal); setErr(""); };
  const tutup = () => { setForm(null); onClose(); };
  const simpan = e => { e.preventDefault(); const g = simpanNama(form.id, teks); if (g) { setErr(g); return; } if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); setForm(null); };
  return html`<${Sheet} open=${true} title="Siapa yang main?" onClose=${tutup}><div class="pmn">
    <ul class="pmn-l">${l.map(x => html`<li key=${x.id || "utama"} class=${x.aktif ? "on" : ""}>
      <button type="button" class="pmn-p" aria-pressed=${x.aktif} onClick=${() => { pilihPemain(x.id); setForm(null); }}><i aria-hidden="true">${x.aktif ? html`<${Icon} n="check" s=${16} w=${3} />` : null}</i><span><b>${x.nama}</b><small>${x.poin.toLocaleString("id-ID")} poin</small></span></button>
      <button type="button" class="pmn-k" aria-label=${"Ubah nama " + x.nama} onClick=${() => isiForm(x.id, x.nama)}><${Icon} n="edit" s=${18} /></button>
      ${x.id ? html`<button type="button" class="pmn-k" aria-label=${"Hapus " + x.nama} onClick=${() => setTanya({ jenis: "hapus", x })}><${Icon} n="trash" s=${18} /></button>` : null}</li>`)}</ul>
    ${form ? html`<form class="ti" onSubmit=${simpan} novalidate><label class="ti-l" for="pmn-nama">${form.id === null ? "Nama baru" : "Ubah nama"}</label><input id="pmn-nama" class="in" maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="done" value=${teks} onInput=${e => setTeks(e.target.value)} />
      ${err ? html`<p class="ti-e" role="alert">${err}</p>` : null}<${Btn} type="submit">Simpan</${Btn}></form>`
      : l.length < MAKS_PEMAIN ? html`<${Btn} onClick=${() => isiForm(null, "")}>Tambah nama</${Btn}>` : html`<p class="pmn-c">Sudah ${MAKS_PEMAIN} nama. Hapus satu untuk menambah.</p>`}
    <p class="pmn-c">Tiap nama punya poin dan bintang sendiri, tersimpan di HP ini. Papan juara Kuis bersama hanya menghitung nama pertama.</p>
    <button type="button" class="ti-t merah" onClick=${() => setTanya({ jenis: "ulang", x: kini })}>Ulang dari awal untuk ${kini.nama}</button></div></${Sheet}>
    <${Confirm} open=${!!tanya} danger title=${tanya && tanya.jenis === "hapus" ? "Hapus nama ini?" : "Ulang dari awal?"} text=${tanya ? `Poin dan bintang ${tanya.x.nama} di HP ini dihapus.` : ""} yes=${tanya && tanya.jenis === "hapus" ? "Hapus" : "Ulang"} onNo=${() => setTanya(null)} onYes=${() => { const t = tanya; setTanya(null); if (t.jenis === "hapus") hapusPemain(t.x.id); else ulangPemain(); }} />`;
}
