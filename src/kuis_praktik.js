// Kuis: Praktik (tonton peraga → susun urutan → praktikkan sendiri), Jalan Hari Ini (dipandu 4 langkah), dan misi nyata harian.
// Keputusan pengguna 24 Des 2026: isi Kuis jangan hanya pertanyaan; lebih bervariasi dan dipandu.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import * as L from "./logic.js";
import { muatPaket, paket } from "./paket.js";
import { pasangHuruf } from "./quran.js";
import { rng, acak, hariKe } from "./hariini.js";
import { data, simpan, catatMain, misi, getar, Kepala, Panggung, Bintang3 } from "./kuis_dasar.js";
import { bunyi, bicara, hentiBicara, pilihan, TombolBacakan } from "./kuis_suara.js";
import { Lebah } from "./kebun.js";
import { idGol } from "./kuis_gol.js";
import { GAME, bukaGame, gameHariIni } from "./kuis_game.js";
import { PENGINGAT } from "./pengingat.js";
import { PeragaSholat, PeragaDepan } from "./peraga.js";
import { MODUL, modul, susunLangkah, MISI_NYATA } from "./praktik_isi.js";

export const POIN_PRAKTIK = { tonton: 10, urut: 20, praktik: 30 }, POIN_MISI = 10, POIN_JALAN = 30;
const prak = id => { const d = data(); d.prak = d.prak || {}; return d.prak[id] || {}; };
const tandai = (id, k) => { const d = data(), lama = prak(id); if (lama[k]) return 0; d.prak[id] = { ...lama, [k]: 1 }; catatMain(POIN_PRAKTIK[k]); simpan(); return POIN_PRAKTIK[k]; };
function useSafinah() {
  const [k, setK] = useState(() => paket("kitab")), [err, setErr] = useState("");
  useEffect(() => { if (k) return; let hidup = true; muatPaket("kitab").then(v => hidup && setK(v)).catch(e => hidup && setErr(e.message || "Belum bisa dimuat.")); return () => { hidup = false; }; }, []);
  return { F: k && (n => k.safinah.fasal.find(f => f.n === n)), err };
}
const Peraga = ({ m, x }) => (m.depan ? html`<${PeragaDepan} sorot=${x.g} debu=${m.debu} label=${x.n} />` : html`<${PeragaSholat} pose=${x.g} label=${x.n} />`);
const Bingkai = ({ judul, w, kanan, children, atas }) => html`<div class="kl qz pk" style=${`--kw:${w}`}><${Panggung} judul=${judul} kanan=${kanan}>${atas}</${Panggung}><div class="wrap qz-isi">${children}</div></div>`;
const Sumber = ({ m }) => html`<p class="qz-ingat">Sumber: Safinatun Najah, fasal ${m.fasal}. ${PENGINGAT.singkat}</p><button type="button" class="kl-kedua" onClick=${() => nav.go("kitabFasal", { k: "safinah", n: m.fasal })}>Baca fasalnya di kitab</button>`;
export const Pemandu = ({ children }) => html`<div class="pk-pandu"><${Lebah} s=${30} /><p>${children}</p></div>`;

// ---------- pilih praktik ----------
const daftarModul = () => (["balita", "anak"].includes(idGol()) ? MODUL.filter(m => m.id !== "jenazah") : MODUL);
function Pilih() {
  return html`<${Bingkai} judul="Praktik" w="#0E6B5D" atas=${html`<div class="pk-intro"><${PeragaSholat} pose="takbir" label="Peraga takbir" /><p>Lihat gerakannya, susun urutannya, lalu kerjakan sendiri.</p></div>`}>
    <div class="pk-modul">${daftarModul().map(m => { const p = prak(m.id), n = ["tonton", "urut", "praktik"].filter(k => p[k]).length; return html`<button type="button" key=${m.id} style=${`--kw:${m.w}`} onClick=${() => { bunyi("pilih"); nav.go("kuisPraktik", { id: m.id }); }}><span><b>${m.n}</b><small>${m.ket}</small></span><em aria-label=${`${n} dari 3 tahap selesai`}>${[0, 1, 2].map(i => html`<i key=${i} class=${i < n ? "on" : ""}></i>`)}</em></button>`; })}</div></${Bingkai}>`;
}

// ---------- tonton: peraga berjalan sendiri ----------
function Tonton({ m, l, selesai }) {
  const [i, setI] = useState(0), [jalan, setJalan] = useState(true), x = l[i], akhir = i === l.length - 1;
  useEffect(() => { const p = pilihan(); if (p.on && p.bicara && jalan) bicara(x.n + ". " + x.j, true); return () => hentiBicara(); }, [i, jalan]);
  useEffect(() => { if (!jalan) return; const t = setTimeout(() => { if (akhir) { setJalan(false); selesai(); } else setI(i + 1); }, Math.min(22000, 3500 + x.j.length * 75)); return () => clearTimeout(t); }, [i, jalan]);
  const ke = n => { setJalan(false); setI(n); if (n === l.length - 1) selesai(); };
  return html`<div class="pk-layar"><${Peraga} m=${m} x=${x} /></div>
    <div class="pk-garis" role="img" aria-label=${`Langkah ${i + 1} dari ${l.length}`}>${l.map((_, k) => html`<i key=${k} class=${k <= i ? "on" : ""}></i>`)}</div>
    <div class="pk-teks" key=${i} aria-live="polite"><h2>${x.n}</h2><p class="kl-ar kecil" dir="rtl">${x.ar}</p><p>${x.j}</p></div>
    <div class="pk-kendali"><button type="button" aria-label="Langkah sebelumnya" disabled=${!i} onClick=${() => ke(i - 1)}><${Icon} n="left" s=${24} /></button>
      <button type="button" class="utama" onClick=${() => { bunyi("ketuk"); if (!jalan && akhir) setI(0); setJalan(!jalan); }}>${jalan ? "Jeda" : akhir ? "Putar ulang" : "Putar"}</button>
      <button type="button" aria-label="Langkah berikutnya" disabled=${akhir} onClick=${() => ke(i + 1)}><${Icon} n="right" s=${24} /></button></div>`;
}
// ---------- susun urutan ----------
function Urut({ m, l, selesai }) {
  const [acakan] = useState(() => { const a = acak(l.map((_, i) => i), Date.now() & 0x7fffffff); return a.every((v, i) => v === i) ? a.reverse() : a; });
  const [n, setN] = useState(0), [keliru, setKeliru] = useState(0), [goyang, setGoyang] = useState(-1), habis = n === l.length;
  // butir bernama sama (mis. "Takbir") boleh ditukar: yang dicocokkan namanya
  const [dipakai, setDipakai] = useState([]);
  const ketuk = k => { if (dipakai.includes(k)) return; if (l[k].n !== l[n].n) { setKeliru(keliru + 1); setGoyang(k); bunyi("salah"); getar(20); setTimeout(() => setGoyang(-1), 420); return; } bunyi("kata", n + 1); getar(10); setDipakai([...dipakai, k]); setN(n + 1); if (n + 1 === l.length) { bunyi("lulus", 3, 0.2); selesai(); } };
  const bt = keliru === 0 ? 3 : keliru <= 2 ? 2 : 1;
  return html`<div class="pk-layar kecil"><${Peraga} m=${m} x=${l[Math.max(0, n - 1)]} /></div>
    <${Pemandu}>${habis ? (keliru ? `Selesai dengan ${keliru} kali keliru.` : "MasyaAllah, urutannya tepat semua.") : n ? `Setelah "${l[n - 1].n}", apa berikutnya?` : "Ketuk langkah yang paling pertama."}</${Pemandu}>
    ${habis ? html`<${Bintang3} b=${bt} />` : null}
    <ol class="pk-jadi">${l.slice(0, n).map((x, i) => html`<li key=${i}>${x.n}</li>`)}</ol>
    <div class="pk-pilih">${acakan.filter(k => !dipakai.includes(k)).map(k => html`<button type="button" key=${k} class=${"kl-op" + (goyang === k ? " goyang" : "")} onClick=${() => ketuk(k)}><span>${l[k].n}</span></button>`)}</div>`;
}
// ---------- praktikkan sendiri ----------
function Praktikkan({ m, l, selesai }) {
  const [i, setI] = useState(0), habis = i === l.length, x = l[Math.min(i, l.length - 1)];
  useEffect(() => () => hentiBicara(), []);
  if (habis) return html`<div class="pk-layar"><${Peraga} m=${m} x=${l[l.length - 1]} /></div><${Pemandu}>Alhamdulillah, semua langkah sudah kamu kerjakan. Supaya yakin, tunjukkan juga kepada guru atau orang tuamu.</${Pemandu}>
    <button type="button" class="kl-kedua" onClick=${() => setI(0)}>Ulangi dari awal</button>`;
  return html`<${Pemandu}>${i === 0 ? "Berdirilah di tempat yang cukup, taruh HP di depanmu, lalu ikuti pelan-pelan." : i === l.length - 1 ? "Ini langkah terakhir." : `Langkah ${i + 1} dari ${l.length}. Kerjakan dulu, baru lanjut.`}</${Pemandu}>
    <div class="pk-layar"><${Peraga} m=${m} x=${x} /></div>
    <div class="pk-teks" key=${i}><h2>${x.n}</h2><p class="kl-ar kecil" dir="rtl">${x.ar}</p><p>${x.j}</p><${TombolBacakan} t=${x.n} panjang=${x.n + ". " + x.j} /></div>
    <button type="button" class="kl-lanjut" onClick=${() => { bunyi("benar", i); getar(12); setI(i + 1); if (i + 1 === l.length) selesai(); window.scrollTo(0, 0); }}>Sudah saya lakukan</button>
    ${i ? html`<button type="button" class="kl-kedua" onClick=${() => setI(i - 1)}>Kembali satu langkah</button>` : null}`;
}
const TAHAP = [["tonton", "Tonton", Tonton], ["urut", "Susun urutan", Urut], ["praktik", "Praktikkan", Praktikkan]];
function Modul({ m }) {
  const { F, err } = useSafinah(), [tab, setTab] = useState(() => (TAHAP.find(([k]) => !prak(m.id)[k]) || TAHAP[0])[0]), [dapat, setDapat] = useState(0), [ulang, setUlang] = useState(0);
  pasangHuruf();
  const l = F && susunLangkah(m, F(m.fasal)), T = TAHAP.find(x => x[0] === tab)[2];
  const selesai = () => { const p = tandai(m.id, tab); if (p) setDapat(p); };
  return html`<${Bingkai} judul=${m.n} w=${m.w} atas=${html`<div class="pk-tab" role="group" aria-label="Tahap praktik">${TAHAP.map(([k, n]) => html`<button type="button" key=${k} class=${tab === k ? "on" : ""} aria-pressed=${tab === k} onClick=${() => { bunyi("ketuk"); setTab(k); setDapat(0); setUlang(ulang + 1); }}>${prak(m.id)[k] ? html`<${Icon} n="check" s=${15} w=${3} />` : null}${n}</button>`)}</div>`}>
    ${!l ? (err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`) : html`<${T} m=${m} l=${l} selesai=${selesai} key=${tab + ulang} />
    ${dapat ? html`<p class="kl-naik" role="status">+${dapat} poin</p>` : null}${m.catatan ? html`<p class="pk-catatan">${m.catatan}</p>` : null}<${Sumber} m=${m} />`}</${Bingkai}>`;
}
export function KuisPraktik({ id }) { useApp(); const m = modul(id); return m ? html`<${Modul} m=${m} key=${m.id} />` : html`<${Pilih} />`; }

// ---------- misi nyata ----------
const misiHariIni = () => acak(MISI_NYATA, hariKe() * 7919 + 17).slice(0, 3);
const sudahMisi = () => { const d = data(), k = L.today(); if (!d.nyata || d.nyata.t !== k) d.nyata = { t: k, ids: [] }; return d.nyata.ids; };
export function MisiNyata({ segar }) {
  const [, u] = useState(0), sudah = sudahMisi();
  const tandaiMisi = id => { if (sudah.includes(id)) return; sudah.push(id); bunyi("benar", sudah.length); getar(12); catatMain(POIN_MISI); simpan(); u(x => x + 1); if (segar) segar(); };
  return html`<section class="pk-misi"><h2>Misi di dunia nyata</h2><p>Kerjakan dulu, baru tandai. Jujur ya, Allah Maha Melihat.</p><ul>${misiHariIni().map(x => { const ok = sudah.includes(x.id); return html`<li key=${x.id} class=${ok ? "ok" : ""}><span>${x.t}${x.buka ? html`<button type="button" class="kl-tautan" onClick=${() => nav.go(x.buka[0], x.buka[1])}>${x.b}</button>` : null}</span><button type="button" class="pk-centang" disabled=${ok} aria-label=${ok ? `Sudah: ${x.t}` : `Tandai selesai: ${x.t}`} onClick=${() => tandaiMisi(x.id)}>${ok ? html`<${Icon} n="check" s=${20} w=${3.2} />` : "+" + POIN_MISI}</button></li>`; })}</ul></section>`;
}

// ---------- Jalan Hari Ini ----------
const modulHariIni = () => { const l = daftarModul(); return l[hariKe() % l.length]; };
const jalanKini = () => { const d = data(), k = L.today(); if (!d.jalan || d.jalan.t !== k) d.jalan = { t: k, m: d.jalan ? modulHariIni().id : "wudhu" }; return d.jalan; };
export function statusJalan() {
  const j = jalanKini(), x = misi();
  const s = [!!j.belajar, !!j.cek, x.g > 0 || x.l > 0, sudahMisi().length > 0]; // permainan atau level apa pun hari ini dihitung
  return { j, s, n: s.filter(Boolean).length, m: modul(j.m) };
}
function Cek({ l, selesai }) {
  const [soal] = useState(() => { const r = rng(hariKe() * 31 + l.length), calon = acak(l.map((_, i) => i).slice(0, -1), Math.floor(r() * 1e9)).filter((i, k, a) => a.findIndex(j => l[j].n === l[i].n) === k).slice(0, 2);
    return calon.map(i => { const benar = l[i + 1].n, lain = acak([...new Set(l.map(x => x.n))].filter(n => n !== benar && n !== l[i].n), Math.floor(r() * 1e9)).slice(0, 2); return { t: `Setelah "${l[i].n}", apa berikutnya?`, benar, opsi: acak([benar, ...lain], Math.floor(r() * 1e9)) }; }); });
  const [i, setI] = useState(0), [pilih, setPilih] = useState(""), q = soal[i];
  const jawab = o => { if (pilih === q.benar) return; setPilih(o); if (o === q.benar) { bunyi("benar", i + 1); getar(12); } else { bunyi("salah"); getar(20); } };
  return html`<div class="pk-cek"><h3>${q.t}</h3><div class="kl-ops">${q.opsi.map(o => html`<button type="button" key=${o} class=${"kl-op" + (pilih === o ? (o === q.benar ? " benar" : " salah") : "")} onClick=${() => jawab(o)}><span>${o}</span></button>`)}</div>
    ${pilih === q.benar ? html`<button type="button" class="kl-lanjut" onClick=${() => { if (i < soal.length - 1) { setI(i + 1); setPilih(""); } else selesai(); }}>${i < soal.length - 1 ? "Lanjut" : "Selesai cek"}</button>` : pilih ? html`<p class="pk-coba">Belum tepat, coba sekali lagi.</p>` : null}</div>`;
}
const SAPA = ["Kita mulai dengan melihat gerakannya. Santai saja, sebentar kok.", "Bagus. Sekarang dua pertanyaan kecil, boleh diulang sampai benar.", "Saatnya main. Pilih satu permainan atau satu level kuis.", "Terakhir, bawa ke dunia nyata. Cukup satu misi.", "Alhamdulillah, jalan hari ini selesai. Besok ada yang baru."];
export function KuisJalan() {
  useApp(); pasangHuruf(); const { F, err } = useSafinah(), [, u] = useState(0), segar = () => u(x => x + 1);
  const { j, s, n, m } = statusJalan(), kini = s.indexOf(false), [buka, setBuka] = useState(""), gh = GAME.find(g => g.id === gameHariIni());
  useEffect(() => { if (n === 4 && !j.ok) { j.ok = 1; catatMain(POIN_JALAN); simpan(); bunyi("lulus", 3); segar(); } }, [n]);
  const l = F && susunLangkah(m, F(m.fasal));
  const beres = k => { j[k] = 1; simpan(); setBuka(""); bunyi("lulus", 2); if (k === "belajar") tandai(m.id, "tonton"); segar(); };
  // fungsi biasa, bukan komponen: supaya Tonton dan Cek di dalamnya tidak dipasang ulang setiap layar digambar
  const pos = (i, judul, ket, children) => html`<li class=${s[i] ? "ok" : i === kini ? "kini" : ""}><i aria-hidden="true">${s[i] ? html`<${Icon} n="check" s=${18} w=${3.2} />` : i + 1}</i><div><b>${judul}</b><small>${ket}</small>${children}</div></li>`;
  return html`<${Bingkai} judul="Jalan hari ini" w=${m.w} atas=${html`<div class="pk-intro"><${Pemandu}>${SAPA[kini < 0 ? 4 : kini]}</${Pemandu}></div>`}>
    <ol class="pk-jalan">
      ${pos(0, "Pelajari: " + m.n, "Tonton peraganya sampai selesai", html`${buka === "belajar" && l ? html`<${Tonton} m=${m} l=${l} selesai=${() => { j.tuntas = 1; segar(); }} />${j.tuntas ? html`<button type="button" class="kl-lanjut" onClick=${() => beres("belajar")}>Sudah paham</button>` : null}` : html`<button type="button" class=${s[0] ? "kl-kedua" : "kl-lanjut"} onClick=${() => setBuka("belajar")}>${s[0] ? "Tonton lagi" : "Mulai"}</button>`}${err ? html`<p class="kl-kosong">${err}</p>` : null}`)}
      ${pos(1, "Cek pemahaman", "Dua pertanyaan tentang urutannya", s[1] ? null : buka === "cek" && l ? html`<${Cek} l=${l} selesai=${() => beres("cek")} />` : s[0] ? html`<button type="button" class="kl-lanjut" onClick=${() => setBuka("cek")}>Jawab</button>` : null)}
      ${pos(2, "Main sebentar", "Pilihan hari ini: " + gh.n + ", poinnya 2 kali lipat", s[2] ? null : html`<button type="button" class=${kini === 2 ? "kl-lanjut" : "kl-kedua"} onClick=${() => bukaGame(gh.id)}>Main ${gh.n}</button>`)}
      ${pos(3, "Satu misi nyata", "Pilih salah satu di bawah", null)}
    </ol>
    <${MisiNyata} segar=${segar} />
    ${j.ok ? html`<p class="kl-naik misi">Jalan hari ini selesai: <b>+${POIN_JALAN} poin</b></p>` : null}
    <p class="qz-ingat">${PENGINGAT.singkat}</p></${Bingkai}>`;
}
// pintu di Beranda kuis
export function PintuJalan() {
  const { n, m } = statusJalan();
  return html`<button type="button" class="pk-pintu jalan" onClick=${() => { bunyi("pilih"); nav.go("kuisJalan", {}); }}><span><b>${n === 4 ? "Jalan hari ini selesai" : "Jalan hari ini"}</b><small>${n === 4 ? "Besok ada pelajaran dan misi baru" : `Dipandu 4 langkah: belajar ${m.n.toLowerCase()}, main, misi`}</small></span><em aria-label=${`${n} dari 4 langkah`}>${[0, 1, 2, 3].map(i => html`<i key=${i} class=${i < n ? "on" : ""}></i>`)}</em></button>`;
}
export const PintuPraktik = () => html`<button type="button" class="pk-pintu praktik" onClick=${() => { bunyi("pilih"); nav.go("kuisPraktik", {}); }}><${PeragaSholat} pose="ruku" label="" /><span><b>Praktik ibadah</b><small>Wudhu, tayammum, sholat: tonton, susun, kerjakan</small></span></button>`;
