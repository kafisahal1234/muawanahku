// v9.38, v9.49 Papan juara di menu Kuis (keputusan pengguna 23 Des 2026): "Umum" = SEMUA pemain, akun pondok dan tamu jadi satu, semua peringkat; "Pondok" = hanya akun ustadz & wali.
// - Umum: mk_papanUmum/<uid HP>[_<pemain>], dibaca siapa saja. Pemain ikut dengan sendirinya setelah diberi tahu (AjakPapan) dan bisa menyembunyikan namanya; hanya nama depan yang tampil (banyak pemain masih anak-anak).
//   Kunci dokumen memakai uid acak HP, bukan id akun atau id santri.
// - Pondok: mk_papanPondok/<pelaku>[_<pemain>], hanya dibaca akun pondok.
// - urut = <Senin pekan ini tanpa strip> × 10.000.000 + poin pekan ini → papan pekanan cukup satu kueri tanpa indeks tambahan.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Confirm } from "./ui.js";
import { S, toast, segarkanTampilan } from "./store.js";
import { tulisDoc, hapusDoc, transaksiDoc, dengarTerbaru, uidSaya } from "./cloud.js";
import * as L from "./logic.js";
import { pelaku } from "./kabar.js";
import { data, simpan, padaPoin, pekanKuis } from "./kuis_dasar.js";
import { namaPemain, idPemain, padaBuangPemain } from "./kuis_pemain.js";
import { padaHapusTamu, identitasTamu } from "./tamu_id.js";
import { LaporSheet, tampilIsi, kataKasar } from "./lapor_isi.js";
import { bunyi } from "./kuis_suara.js";

const akhiran = (id = idPemain()) => (id ? "_" + id : "");
const bersih = n => (kataKasar(n) || /\d{5,}/.test(n) ? "Peserta" : n); // v9.47 nama tidak pantas atau nomor HP tidak pernah dikirim ke papan
const namaDepan = n => bersih(String(n || "").replace(/^(ustadz|ustadzah|ustdzh\.?|ust\.?|miss)\s+/i, "").trim().split(/\s+/)[0] || "Peserta").slice(0, 16);
const dasar = d => { const w = pekanKuis(), pk = d.pk && d.pk.w === w ? d.pk.n : 0; return { poin: Math.min(1000000, d.poin || 0), pekan: w, urut: Number(w.replace(/-/g, "")) * 1e7 + Math.min(100000, pk), ts: Date.now() }; };

// ---------- kirim ----------
/** v9.49 ikut papan umum: bawaan ikut, tetapi baru dikirim setelah pemberitahuannya tampil di layar (d.umumTahu); d.umum === false = disembunyikan pemain */
const ikutUmum = d => d.umum !== false && !!(d.umumTahu || d.umum) && (!!pelaku() || !!identitasTamu());
let _t = 0; const _terkirim = {};
async function kirim() {
  if (!S.cloud || !nav.user) return; const d = data(), p = pelaku(), r = dasar(d); if (!r.poin) return;
  const kunci = JSON.stringify([p, idPemain(), namaPemain(), r.poin, r.urut, ikutUmum(d)]); if (_terkirim[kunci]) return;
  try {
    if (p) await transaksiDoc("papanPondok", p + akhiran(), lama => { const x = { ...r, nama: bersih(namaPemain().slice(0, 24)), peran: nav.user.kind === "wali" ? "wali" : "staff" };
      // dua HP satu akun: angka yang lebih tinggi dipertahankan
      return lama ? { ...x, poin: Math.max(x.poin, lama.poin || 0), urut: Math.max(x.urut, lama.urut || 0) } : x; });
    const u = uidSaya(); if (ikutUmum(d) && u) await tulisDoc("papanUmum", u + akhiran(), { ...r, nama: namaDepan(namaPemain()), peran: p ? "pondok" : "tamu" });
    _terkirim[kunci] = 1;
  } catch (e) { if (!e || e.code !== "permission-denied") console.warn("Papan juara belum terkirim", e && (e.code || e.message)); }
}
export const kirimNanti = () => { clearTimeout(_t); _t = setTimeout(kirim, 2500); };
padaPoin(kirimNanti);
const buangUmum = async id => { const u = uidSaya(); if (S.cloud && u) await hapusDoc("papanUmum", u + akhiran(id)).catch(() => { }); };
padaBuangPemain(id => { buangUmum(id); const p = pelaku(); if (S.cloud && p) hapusDoc("papanPondok", p + akhiran(id)).catch(() => { }); });
padaHapusTamu(() => { const d = data(); delete d.umum; delete d.umumTahu; simpan(); buangUmum(""); Object.keys(_terkirim).forEach(k => delete _terkirim[k]); });

// ---------- baca ----------
const uji = () => (typeof location !== "undefined" && location.hostname === "localhost" && window.__papan) || null; // baris papan contoh untuk pemeriksaan (hanya di localhost)
const LANGKAH = 100; // banyaknya peringkat yang dibaca sekali tampil
function useDaftar(papan, masa, n) {
  const [x, setX] = useState({ l: null, galat: false }), jenis = useRef("");
  useEffect(() => { if (jenis.current !== papan + masa) { jenis.current = papan + masa; setX({ l: null, galat: false }); } if (uji()) return void setX({ l: uji().slice(0, n), galat: false }); if (!S.cloud) return; // batas bertambah: daftar lama tetap tampil
    return dengarTerbaru(papan === "pondok" ? "papanPondok" : "papanUmum", masa === "pekan" ? "urut" : "poin", n, (l, e) => setX({ l: l || [], galat: !!e })); }, [papan, masa, n, S.cloud]);
  if (!x.l) return x;
  const w = pekanKuis(), l = x.l.filter(r => masa !== "pekan" || r.pekan === w).map(r => ({ ...r, n: masa === "pekan" ? r.urut % 1e7 : r.poin })).filter(r => r.n > 0 && tampilIsi(papan + "." + r.id, "")).sort((a, b) => b.n - a.n || a.ts - b.ts);
  const ujung = x.l[x.l.length - 1];
  return { l, galat: x.galat, lagi: x.l.length >= n && (masa !== "pekan" || ujung.pekan === w) };
}

// ---------- tampilan ----------
const WARNA = ["#0E6B5D", "#1F5E93", "#7A3B8F", "#A24A24", "#A03A5C", "#8A5A12"];
const Huruf = ({ r, s = "" }) => html`<span class=${"jr-h " + s} style=${`--c:${WARNA[[...r.nama].reduce((a, c) => a + c.charCodeAt(0), 0) % WARNA.length]}`} aria-hidden="true">${r.nama.charAt(0).toLocaleUpperCase("id")}</span>`;
const PERAN = { wali: "Wali", staff: "Ustadz", pondok: "Warga pondok", tamu: "" };
const Mahkota = () => html`<svg class="jr-mk" width="34" height="24" viewBox="0 0 34 24" aria-hidden="true"><path d="M3 21L1 5l9 7 7-11 7 11 9-7-2 16z" fill="#F6C54B" stroke="#8A5A05" stroke-width="2" stroke-linejoin="round" /></svg>`;
const angka = n => n.toLocaleString("id-ID");

export function TabJuara({ main }) {
  useApp(); const p = pelaku(), d = data(), [papan, setPapan] = useState("umum"), [masa, setMasa] = useState("pekan"), [hapus, setHapus] = useState(null), [lapor, setLapor] = useState(null), [batas, setBatas] = useState(LANGKAH);
  const { l, galat, lagi } = useDaftar(papan, masa, batas), u = uidSaya(), idSaya = papan === "pondok" ? p + akhiran() : (u || "") + akhiran();
  useEffect(() => { kirimNanti(); }, [idPemain(), d.poin]);
  const st = p && nav.user.kind === "staff" ? L.staffAman(nav.user.id) : null, admin = !!st && (st.roles || []).includes("admin");
  const ikut = v => { d.umum = v; d.umumTahu = 1; simpan(); Object.keys(_terkirim).forEach(k => delete _terkirim[k]); if (v) kirim(); else buangUmum(idPemain()); segarkanTampilan(); };
  const saya = l ? l.findIndex(r => r.id === idSaya) : -1, tiga = l ? l.slice(0, 3) : [], sisa = l ? l.slice(3) : [];
  const buang = r => admin ? html`<button type="button" class="jr-x" aria-label=${"Hapus " + r.nama + " dari papan"} onClick=${() => setHapus(r)}><${Icon} n="x" s=${15} /></button>` : r.id === idSaya ? null : html`<button type="button" class="jr-x lp" aria-label=${"Laporkan nama " + r.nama} onClick=${() => setLapor(r)}><${Icon} n="flag" s=${15} w=${2.1} /></button>`;
  const pilih = (label, nilai, set, items) => html`<div class="jr-pl" role="radiogroup" aria-label=${label} style=${`--n:${items.length};--i:${items.findIndex(x => x[0] === nilai)}`}><i aria-hidden="true"></i>${items.map(([k, t]) => html`<button type="button" key=${k} role="radio" aria-checked=${nilai === k} class=${nilai === k ? "on" : ""} onClick=${() => set(k)}>${t}</button>`)}</div>`;
  return html`<div class="wrap kl-isi jr">
    ${p ? pilih("Papan", papan, setPapan, [["umum", "Umum"], ["pondok", "Keluarga pondok"]]) : null}
    ${pilih("Masa", masa, setMasa, [["pekan", "Pekan ini"], ["semua", "Sepanjang waktu"]])}
    ${papan === "umum" && d.umum === false ? html`<section class="jr-ikut"><b>Namamu sedang disembunyikan</b><p>Tampilkan sebagai <strong>${namaDepan(namaPemain())}</strong> supaya peringkatmu terlihat.</p><button type="button" class="kl-lanjut" onClick=${() => ikut(true)}>Tampilkan namaku</button></section>` : papan === "umum" ? html`<${AjakPapan} />` : null}
    ${!S.cloud && !uji() ? html`<p class="jr-kosong">Papan juara tampil saat tersambung ke internet.</p>`
      : galat ? html`<p class="jr-kosong">Papan juara belum aktif. Admin perlu memperbarui aturan database.</p>`
      : !l ? html`<div class="jr-muat" aria-label="Memuat">${[0, 1, 2, 3].map(i => html`<i key=${i} style=${`--k:${i}`}></i>`)}</div>`
      : !l.length ? html`<div class="jr-kosong"><${Mahkota} /><p>Belum ada juara ${masa === "pekan" ? "pekan ini" : ""}. Jadilah yang pertama.</p><button type="button" class="kl-lanjut" onClick=${main}>Main sekarang</button></div>`
      : html`<div key=${papan + masa}><ol class="jr-podium">${[1, 0, 2].map(i => { const r = tiga[i]; return r ? html`<li key=${r.id} class=${"p" + (i + 1) + (r.id === idSaya ? " saya" : "")}>${i === 0 ? html`<${Mahkota} />` : null}<${Huruf} r=${r} s="besar" /><b>${r.nama}</b><small>${angka(r.n)}</small><span class="jr-tiang">${i + 1}</span>${buang(r)}</li>` : html`<li key=${"k" + i} class=${"kosong p" + (i + 1)}><span class="jr-tiang">${i + 1}</span></li>`; })}</ol>
        ${sisa.length ? html`<ol class="jr-l" start="4">${sisa.map((r, i) => html`<li key=${r.id} class=${r.id === idSaya ? "saya" : ""} style=${`--k:${Math.min(i, 8)}`}><em>${i + 4}</em><${Huruf} r=${r} /><span><b>${r.nama}</b>${PERAN[r.peran] ? html`<small>${PERAN[r.peran]}</small>` : null}</span><strong>${angka(r.n)}</strong>${buang(r)}</li>`)}</ol>` : null}${lagi ? html`<button type="button" class="kl-kedua jr-lagi" onClick=${() => setBatas(batas + LANGKAH)}>Tampilkan peringkat berikutnya</button>` : null}</div>`}
    ${l && l.length ? html`<div class="jr-saya" role="status">${saya >= 0 ? html`<em>#${saya + 1}</em><span><b>Peringkatmu</b><small>${saya ? `${angka(l[saya - 1].n - l[saya].n + 1)} poin lagi melewati ${l[saya - 1].nama}` : "Kamu di puncak. Pertahankan."}</small></span><strong>${angka(l[saya].n)}</strong>` : html`<span><b>${papan === "umum" && d.umum === false ? "Namamu disembunyikan" : "Kamu belum ada di papan ini"}</b><small>${papan === "umum" && d.umum === false ? "Poinmu tetap tersimpan di HP ini." : "Selesaikan satu permainan untuk masuk papan."}</small></span>`}</div>` : null}
    ${papan === "umum" && ikutUmum(d) ? html`<button type="button" class="jr-keluar" onClick=${() => ikut(false)}>Sembunyikan namaku dari papan umum</button>` : null}
    ${p ? null : html`<p class="jr-ket">Papan Pondok khusus akun ustadz dan wali santri.</p>`}
    ${lapor ? html`<${LaporSheet} x=${{ jenis: "nama", target: papan + "." + lapor.id, isi: lapor.nama, dari: "" }} onClose=${() => setLapor(null)} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus dari papan?" text=${hapus ? `${hapus.nama} dihapus dari papan juara ini.` : ""} yes="Hapus" onNo=${() => setHapus(null)} onYes=${async () => { const r = hapus; setHapus(null); try { await hapusDoc(papan === "pondok" ? "papanPondok" : "papanUmum", r.id); toast("Sudah dihapus"); } catch (e) { toast("Belum bisa dihapus.", "err"); } }} />
  </div>`;
}

// ---------- v9.47 pintu ke papan juara ----------
export const tabKuis = { v: "beranda" }; // tab terakhir layar utama kuis, diingat selama aplikasi terbuka
export const bukaJuara = () => { tabKuis.v = "juara"; nav.go("kuis"); }; // juga dari pencarian
/** v9.49 pemberitahuan sekali: nama depan pemain tampil di papan juara umum. Nama baru dikirim setelah kartu ini tampil. */
export function AjakPapan() {
  useApp(); const d = data(), nama = namaDepan(namaPemain()), perlu = S.cloud && d.poin > 0 && d.umum !== false && !d.umumOke;
  useEffect(() => { if (!perlu || d.umumTahu) return; d.umumTahu = 1; simpan(); kirimNanti(); }, [perlu, idPemain()]);
  if (!perlu) return null; const jawab = v => { d.umumOke = 1; if (!v) { d.umum = false; buangUmum(idPemain()); } simpan(); bunyi("ketuk"); segarkanTampilan(); };
  return html`<section class="jr-tahu"><p>Kamu masuk papan juara. Namamu tampil sebagai <b>${nama}</b>.</p><div><button type="button" onClick=${() => jawab(false)}>Sembunyikan</button><button type="button" class="ya" onClick=${() => jawab(true)}>Oke</button></div></section>`;
}
/** lima teratas pekan ini di Beranda kuis (hanya lima baris yang dibaca) */
export function CuplikanJuara({ onBuka }) {
  const { l } = useDaftar("umum", "pekan", 5), id = (uidSaya() || "") + akhiran(); if (!l || !l.length) return null;
  return html`<button type="button" class="qz-cuplik" onClick=${onBuka}><span class="jd"><b>Juara pekan ini</b><small>Semua peringkat</small></span>${l.map((r, i) => html`<span key=${r.id} class=${"b" + (r.id === id ? " saya" : "")}><i>${i + 1}</i><${Huruf} r=${r} /><b>${r.nama}</b><em>${angka(r.n)}</em></span>`)}</button>`;
}
/** di layar hasil: poin pekan ini dan pintu ke papan juara */
export function BarisJuara() {
  const d = data(), n = d.pk && d.pk.w === pekanKuis() ? d.pk.n : 0; if (!n) return null;
  return html`<button type="button" class="qz-baris" onClick=${() => { bunyi("ketuk"); bukaJuara(); }}><svg width="22" height="22" viewBox="0 0 34 34" aria-hidden="true"><path d="M7 7H3q0 9 7 10M27 7h4q0 9-7 10" fill="none" stroke="#C98A1B" stroke-width="3" /><path d="M8 4h18v9q0 9-9 9t-9-9z" fill="#F6B92C" /><path d="M15 21h4v5h-4zM9 25h16v6H9z" fill="#A9701A" /></svg><span><b>${angka(n)} poin</b> pekan ini</span><em>Papan juara</em></button><${AjakPapan} />`;
}
