// Permainan bergerak Games Islami: Lari, Ketapel, Gelembung, Menara (permintaan pemilik 1 Jan 2027: permainannya harus seru dan tidak "sekali buka sudah").
// Mesin dan permainannya ada di src/seru/ (paket terpisah). Layar ini mengurus soal, suara, rekor, poin, dan hasil.
// Tersimpan di data().seru["<game>.<mode>"] = { r: rekor, ke: sudah sampai tempat atau level ke berapa, n: berapa kali main }.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { paket, muatPaket } from "./paket.js";
import { useKuis } from "./kuis_rupa.js";
import { alamatAdegan } from "./adegan.js";
import { bunyi, bicara, hentiBicara, sorak, useSuasana } from "./kuis_suara.js";
import { data, simpan, catatMain, catatMisi, klaimMisi, getar, tenang, Bintang3, Panggung } from "./kuis_dasar.js";
import { soalSeru, kitabSoal } from "./seru_soal.js";
import { PENGINGAT } from "./pengingat.js";
import { segarkanTampilan } from "./store.js";
import { LETAK } from "./seru/letak.js";

export const SERU = {
  lari: { n: "Lari", k: "Pilih jalan yang benar", w: "#2E8B57", satuan: "Perjalanan" }, ketapel: { n: "Ketapel", k: "Bidik balon jawaban", w: "#C2571A", satuan: "Ronde" },
  gelembung: { n: "Gelembung", k: "Pecahkan warna yang sama", w: "#5B4A9E", satuan: "Level" }, menara: { n: "Menara", k: "Susun setinggi mungkin", w: "#1F7A8C", satuan: "Main ke" },
};
export const catatanSeru = (g, m) => ((data().seru || {})[g + "." + m] || { r: 0, ke: 0, n: 0 });
/** satu benda dari lembar gambar 3D, t = tinggi dalam piksel */
export const Benda = ({ n, t, kelas = "" }) => { const L = LETAK[n], s = t / L[3]; return html`<span class=${"srb " + kelas} aria-hidden="true" style=${`width:${Math.round(L[2] * s)}px;height:${Math.round(t)}px;background-image:url(${alamatAdegan("main")});background-size:${1024 * s}px auto;background-position:${-L[0] * s}px ${-L[1] * s}px`}></span>`; };
/** tokoh yang sedang berlari (empat gambar bergantian) */
export const Pelari = ({ tokoh = "adik", t = 120 }) => html`<span class="srp" aria-hidden="true" style=${`width:${Math.round(t * 193 / 379)}px;height:${t}px`}><i style=${`background-image:url(${alamatAdegan("lari_" + tokoh)})`}></i></span>`;
const TEMPAT = ["Kampung", "Kebun kurma", "Sore di taman", "Malam berbintang", "Tepi pantai"];
export const ketSeru = (g, c) => (g === "lari" ? TEMPAT[c.ke % 5] : g === "gelembung" ? `Level ${c.ke + 1}` : c.r ? `Rekor ${c.r.toLocaleString("id-ID")}` : SERU[g].k);

// bunyi permainan → bunyi yang sudah ada di kuis
const BUNYI = { geser: ["ketuk"], lompat: ["daun"], jejak: null, tersandung: ["letus"], soal: ["pilih"], rapi: i => ["kata", i], letak: ["ketuk"], pecah: i => ["petik", i + 1], lontar: ["geser"], mulai: ["pilih"], bintang: i => ["bintang", i], benar: i => ["benar", i || 1], lulus: () => ["lulus", 3], salah: ["salah"] };
const bunyikan = (n, i) => { const b = BUNYI[n]; if (b) bunyi(...(typeof b === "function" ? b(i) : b)); };

export function GiSeru({ g = "lari", m = "anak" }) {
  useApp(); useSuasana(m === "anak" ? "rumah" : "main"); const { H, err } = useKuis(), [P, setP] = useState(() => paket("seru")), [gagal, setGagal] = useState(""), [hasil, setHasil] = useState(null), [ulang, setUlang] = useState(0), wadah = useRef(null), X = SERU[g] || SERU.lari;
  useEffect(() => { if (P) return; let ada = true; muatPaket("seru").then(v => ada && setP(v)).catch(e => ada && setGagal(e.message || "Belum bisa dimuat.")); return () => { ada = false; }; }, []);
  useEffect(() => {
    if (!H || !P || !wadah.current) return; const kc = g + "." + m, c = catatanSeru(g, m), dasar = m === "anak" ? 1 : 2; let n = 0; setHasil(null);
    const R = P.pasang(wadah.current, P.G[g], {
      adik: m === "anak", ke: c.ke, rekor: c.r, langsung: ulang > 0, tenang: tenang(), tokoh: (data().seruT || "adik"), gambar: alamatAdegan, bunyi: bunyikan, getar, baca: t => bicara(t, m === "anak"),
      soal: j => soalSeru(H, m, dasar + Math.min(3, Math.floor((c.ke * 2 + n++) / 3)), j), keluar: () => nav.back(),
      jawab: (q, ok) => { const d = data(); d.lihat[q.kunci] = (d.lihat[q.kunci] || 0) + 1; simpan(); hentiBicara(); if (ok) catatMisi("r", 1); },
      selesai: h => {
        const d = data(); d.seru = d.seru || {}; const l = d.seru[kc] || { r: 0, ke: 0, n: 0 }, maju = g !== "gelembung" || h.menang, baru = h.skor > l.r, b = g === "gelembung" ? (!h.menang ? 0 : h.tembakan <= 24 ? 3 : h.tembakan <= 40 ? 2 : 1) : g === "menara" ? (h.lantai >= 30 ? 3 : h.lantai >= 15 ? 2 : h.lantai >= 5 ? 1 : 0) : h.benar >= h.dari ? 3 : h.benar >= h.dari * .7 ? 2 : h.benar ? 1 : 0;
        d.seru[kc] = { r: Math.max(l.r, h.skor), ke: l.ke + (maju ? 1 : 0), n: l.n + 1 }; simpan(); const poin = 5 + b * 3 + (baru && l.r ? 5 : 0), naik = catatMain(poin); catatMisi("g"); klaimMisi(); if (b) setTimeout(() => sorak(naik ? "naik" : "menang"), 500); setHasil({ ...h, b, baru: baru && l.r > 0, rekor: Math.max(l.r, h.skor), poin, maju });
      },
    });
    return () => { hentiBicara(); R.tutup(); };
  }, [H, P, g, m, ulang]);
  if (!H || !P) return html`<div class="kl qz qb gi" style=${`--kw:${X.w}`}><${Panggung} lagu="main" judul=${X.n} /><div class="wrap qz-isi">${err || gagal ? html`<p class="kl-kosong">${err || gagal}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  return html`<div class="sr-layar" style=${`--kw:${X.w}`}><div class="sr-wadah" ref=${wadah}></div>${hasil ? html`<${Hasil} h=${hasil} g=${g} lagi=${() => { bunyi("tingkat"); setHasil(null); setUlang(ulang + 1); }} />` : null}</div>`;
}
function Hasil({ h, g, lagi }) {
  const teks = g === "menara" ? `${h.lantai} lantai` : g === "gelembung" ? (h.menang ? `${h.tembakan} tembakan` : "Belum bersih") : `${h.benar} dari ${h.dari} benar`, k = (h.keliru || []).slice(0, 4), agama = k.some(q => !kitabSoal.has(q.tema)), b = useRef(null);
  useEffect(() => { if (b.current) b.current.focus({ preventScroll: true }); }, []);
  const lanjut = g === "lari" ? `Lanjut ke ${TEMPAT[catatanTempat(h)]}` : g === "ketapel" ? "Ronde berikutnya" : g === "gelembung" ? (h.menang ? `Level ${h.level + 1}` : "Coba lagi") : "Main lagi";
  return html`<div class="sr-hasil" role="dialog" aria-label="Hasil"><div class="kl qz sr-kartu" style=${`--kw:${SERU[g].w}`}><${Bintang3} b=${h.b} /><strong>${h.skor.toLocaleString("id-ID")}</strong>${h.baru ? html`<em>Rekor baru!</em>` : html`<small>Rekormu ${h.rekor.toLocaleString("id-ID")}</small>`}<p>${teks}, +${h.poin} poin</p>
    <button type="button" ref=${b} class="kl-lanjut" onClick=${lagi}><${Icon} n="play" s=${20} />${lanjut}</button><button type="button" class="kl-kedua" onClick=${() => nav.back()}>Pilih permainan lain</button>
    ${k.length ? html`<section><h3>Yang perlu diingat</h3>${k.map((q, i) => html`<div key=${i}><p>${q.kutip ? q.kutip : q.t}</p><b>${q.opsi[q.benar]}</b>${q.j ? html`<span>${q.j}</span>` : null}${q.s ? html`<small>${q.s}</small>` : null}</div>`)}${agama ? html`<p class="qz-ingat">${PENGINGAT.singkat}</p>` : null}</section>` : null}</div></div>`;
}
const catatanTempat = h => (TEMPAT.indexOf(h.tempat) + 1) % 5;
/** Beranda: satu ajakan besar lalu tiga permainan lain; yang besar bergantian tiap hari */
export function PintuSeru({ m }) {
  const buka = g => { bunyi("pilih"); nav.go("giSeru", { g, m }); }, urut = Object.keys(SERU), c = catatanSeru("lari", m), T = c.ke % 5, tk = data().seruT || "adik";
  return html`<div class="srg"><button type="button" class=${"utama t" + T} onClick=${() => buka("lari")}><span class="jalan" aria-hidden="true"></span><${Benda} n=${["pohon", "kurma", "pohon2", "lampu", "kurma"][T]} t=${112} kelas="h1" /><${Benda} n=${["rumah", "arab", "semak", "rumah2", "batu"][T]} t=${[74, 70, 40, 74, 34][T]} kelas="h2" /><${Pelari} tokoh=${tk} t=${138} /><span class="nm"><b>Lari</b><small>${c.n ? `${TEMPAT[T]}, rekor ${c.r.toLocaleString("id-ID")}` : "Lewati papan jawaban yang benar"}</small><i><${Icon} n="play" s=${18} />${c.n ? "Lanjut" : "Mulai"}</i></span></button>
    <div class="ganti" role="group" aria-label="Pilih pelari">${[["adik", "Putra"], ["putri", "Putri"]].map(([id, n]) => html`<button type="button" key=${id} aria-pressed=${tk === id} class=${tk === id ? "on" : ""} onClick=${() => { data().seruT = id; simpan(); bunyi("ketuk"); segarkanTampilan(); }}>${n}</button>`)}</div>
    ${urut.slice(1).map(g => html`<button type="button" key=${g} class=${"k g-" + g} style=${`--kw:${SERU[g].w}`} onClick=${() => buka(g)}><span class="gb">${g === "ketapel" ? html`<${Benda} n="balon0" t=${74} /><${Benda} n="ketapel" t=${62} />` : g === "gelembung" ? html`<${Benda} n="bola2" t=${36} /><${Benda} n="bola0" t=${36} /><${Benda} n="bola1" t=${36} /><${Benda} n="bola3" t=${36} /><${Benda} n="bola4" t=${36} />` : html`<i class="mn"><u></u><u></u><u></u><u></u></i>`}</span><b>${SERU[g].n}</b><small>${ketSeru(g, catatanSeru(g, m))}</small></button>`)}</div>`;
}
