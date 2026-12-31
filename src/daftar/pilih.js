// Panel pilihan formulir (permintaan pemilik 31 Des 2026): bukan pilihan bawaan HP, sekali ketuk langsung terpilih dan tertutup, daftar panjang bisa dicari.
import { useState, useEffect, useRef } from "preact/hooks";
import { html } from "htm/preact";
import { hariIni } from "../psb_data.js";

const Garis = ({ d, s = 20 }) => html`<svg viewBox="0 0 24 24" width=${s} height=${s} aria-hidden="true"><path d=${d} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>`;
const IK = {
  bawah: "M6 9l6 6 6-6", kalender: "M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1zM4 10.5h16M8.5 3.5V7M15.5 3.5V7", cek: "M5 12.5l4.5 4.5L19 7.5", cari: "M11 18a7 7 0 100-14 7 7 0 000 14zM16.2 16.2L20 20", tutup: "M6 6l12 12M18 6L6 18", kiri: "M15 5l-7 7 7 7",
  orang: "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c.8-3.8 3.800-6 7.500-6s6.700 2.200 7.500 6", peta: "M12 21.500s7-6.200 7-11.500a7 7 0 10-14 0c0 5.300 7 11.500 7 11.500zM12 12.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z", bintang: "M12 4l2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z", kartu: "M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM3 10.500h18M7 14.500h3", unggah: "M12 16V5m0 0L7.500 9.500M12 5l4.500 4.500M5 19h14", kirim: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
};
export const Ikon = ({ n, s }) => html`<${Garis} d=${IK[n]} s=${s} />`;

function Lembar({ judul, tinggi, onTutup, children }) {
  const r = useRef(null);
  useEffect(() => { const d = r.current, g = document.documentElement.style; d.showModal(); g.overflow = "hidden"; return () => { g.overflow = ""; if (d.open) d.close(); }; }, []);
  return html`<dialog ref=${r} class=${"lbr" + (tinggi ? " tinggi" : "")} aria-label=${judul} onClose=${onTutup} onClick=${e => { if (e.target === r.current) onTutup(); }}><div class="lbr-i"><div class="lbr-k"><h2 tabindex="-1" autofocus>${judul}</h2><button type="button" class="bulat" aria-label="Tutup" onClick=${onTutup}><${Ikon} n="tutup" /></button></div>${children}</div></dialog>`;
}
const Tombol = ({ id, lab, teks, kosong, ikon = "bawah", mati, galat, onBuka }) => html`<button type="button" id=${id} class=${"pl" + (teks ? "" : " kosong")} aria-haspopup="dialog" aria-label=${`${lab}: ${teks || kosong}`} aria-invalid=${galat ? "true" : null} disabled=${mati} onClick=${onBuka}><span>${(teks || kosong).replace(/^Kabupaten /, "Kab. ")}</span><${Ikon} n=${ikon} /></button>`;

const polos = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function PilihDaftar({ id, lab, daftar, v, kosong, mati, galat, onPilih }) {
  const [buka, setBuka] = useState(false), [q, setQ] = useState(""), panjang = daftar.length > 10, c = polos(q);
  const l = !c ? daftar : daftar.filter(x => polos(x).includes(c)).sort((a, b) => polos(b).startsWith(c) - polos(a).startsWith(c)), tutup = () => { setBuka(false); setQ(""); };
  return html`<${Tombol} id=${id} lab=${lab} teks=${v} kosong=${kosong || `Pilih ${lab.toLowerCase()}`} mati=${mati} galat=${galat} onBuka=${() => setBuka(true)} />
    ${buka ? html`<${Lembar} judul=${lab} tinggi=${panjang} onTutup=${tutup}>${panjang ? html`<label class="cari"><${Ikon} n="cari" /><input type="search" enterkeyhint="done" autocomplete="off" aria-label=${"Cari " + lab.toLowerCase()} placeholder=${"Cari " + lab.toLowerCase()} value=${q} onInput=${e => setQ(e.target.value)} onKeyDown=${e => { if (e.key !== "Enter") return; e.preventDefault(); if (c && l.length) { onPilih(l[0]); tutup(); } }} /></label>` : null}
      <div class="dft">${l.map(x => html`<button type="button" key=${x} class=${x === v ? "kini" : ""} aria-pressed=${x === v} onClick=${() => { onPilih(x); tutup(); }}><span>${x}</span>${x === v ? html`<${Ikon} n="cek" />` : null}</button>`)}${l.length ? null : html`<p class="nihil">Tidak ditemukan. Coba tulis sebagian namanya saja.</p>`}</div></${Lembar}>` : null}`;
}

// tanggal lahir: tahun, bulan, lalu tanggal. Tiga ketukan, langsung tersimpan.
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], TH = Number(hariIni().slice(0, 4)), dua = n => String(n).padStart(2, "0");
export const teksTanggal = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ""); return m ? `${Number(m[3])} ${BULAN[m[2] - 1]} ${m[1]}` : ""; };
export function PilihTanggal({ id, lab, v, galat, onPilih }) {
  const [buka, setBuka] = useState(false), [th, setTh] = useState(0), [bl, setBl] = useState(0), lama = teksTanggal(v) ? v.split("-").map(Number) : [0, 0, 0];
  const mulai = () => { setTh(0); setBl(0); setBuka(true); }, tahap = !th ? 0 : !bl ? 1 : 2;
  const isi = [Array.from({ length: 16 }, (_, i) => TH - 23 + i).map(y => [y, y, y === lama[0], () => setTh(y)]), BULAN.map((b, i) => [i + 1, b, i + 1 === lama[1], () => setBl(i + 1)]),
    th && bl ? Array.from({ length: new Date(th, bl, 0).getDate() }, (_, i) => [i + 1, i + 1, th === lama[0] && bl === lama[1] && i + 1 === lama[2], () => { onPilih(`${th}-${dua(bl)}-${dua(i + 1)}`); setBuka(false); }]) : []][tahap];
  return html`<${Tombol} id=${id} lab=${lab} teks=${teksTanggal(v)} kosong="Pilih tanggal" ikon="kalender" galat=${galat} onBuka=${mulai} />
    ${buka ? html`<${Lembar} judul=${lab} onTutup=${() => setBuka(false)}><div class="tahap">${[["Tahun", th, () => { setTh(0); setBl(0); }], ["Bulan", bl && BULAN[bl - 1], () => setBl(0)], ["Tanggal", 0, null]].map(([t, x, f], i) => html`<button type="button" key=${t} class=${i === tahap ? "kini" : x ? "lewat" : ""} aria-current=${i === tahap ? "step" : null} disabled=${!x} onClick=${f}>${x || t}</button>`)}</div>
      <p class="tanya">${["Tahun berapa lahirnya?", "Bulan apa?", "Tanggal berapa?"][tahap]}</p><div class=${"kisi k" + tahap}>${isi.map(([a, b, pas, f]) => html`<button type="button" key=${tahap + "-" + a} class=${pas ? "kini" : ""} aria-pressed=${pas} onClick=${f}>${b}</button>`)}</div></${Lembar}>` : null}`;
}
