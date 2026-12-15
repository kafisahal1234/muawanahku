// v6.88 Tajwid = "aplikasi dalam aplikasi" (keputusan pengguna 15 Des 2026: kontrol bebas, seru, ada permainan, latihan, contoh
// pengucapan, animasi; hukum bacaan lengkap dari izhar sampai semuanya; sistem terencana dari awal mengikuti urutan Jazariyah,
// tetapi bisa dibuka dari bagian mana pun).
// Layar: tajwid (tab Jalur · Belajar · Main · Buku · Saya), tajwidBab, tajwidMateri, tajwidUji, tajwidMain {g}.
// Kemajuan, poin, dan skor disimpan di HP saja (mq:tj-materi, mq:tj-bab, mq:tj-xp, mq:bt-skor:*).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Seg, Kerangka, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { HURUF, MAKHRAJ, WARNA_MAKHRAJ, TEMA, temaById } from "./buku_peta.js";
import { BAB, LABEL_HUKUM, KELOMPOK_HUKUM, materiDari, babById } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { SOAL } from "./tajwid_soal.js";
import { PetaMakhraj, ucap, diamkan, tambahXP, infoXP, namaLevel, POIN_LEVEL, simpanSkor, skorTerbaik, VideoDaftar, useSuaraArab, PESAN_TANPA_SUARA } from "./tajwid_alat.js";
import { RakPdf, Lanjutkan, PenandaDaftar, IsiTab, Kemajuan, TAB, PENGANTAR, sudah, namaPendek, normal, TemaBaris, bukaRujukan, daftarBuku } from "./buku_pdf.js";
import { kelompokAyat, putarContoh } from "./quran.js";
import { SURAH } from "./quran_meta.js";
import { LS, acak, getar, Kepala, useArab, AyatSorot, isiKata, catatHarian, harian, TARGET, targetTercapai, Konfeti, bunyi, TombolBunyi, Pemburu, Sortir, Harakat } from "./tajwid_game.js";

// ---------- kemajuan jalur belajar ----------
const materiDibaca = () => LS.baca("mq:tj-materi", {});
const sudahMateri = (b, m) => !!materiDibaca()[b + "/" + m];
function tandaiMateri(b, m) { const o = materiDibaca(), k = b + "/" + m; if (!o[k]) { o[k] = Date.now(); LS.tulis("mq:tj-materi", o); tambahXP(5); catatHarian("baca"); } LS.tulis("mq:tj-akhir", { b, m }); }
const hasilBab = () => LS.baca("mq:tj-bab", {});
const lulusBab = id => { const r = hasilBab()[id]; return !!r && r.best / r.n >= 0.7; };
function statusBab(b) {
  const n = b.materi.length, dibaca = b.materi.filter(m => sudahMateri(b.id, m.id)).length;
  return { n, dibaca, lulus: lulusBab(b.id), selesai: dibaca === n && lulusBab(b.id), mulai: dibaca > 0 };
}
function babBerikut() {
  const a = LS.baca("mq:tj-akhir", null);
  for (const b of BAB) { const st = statusBab(b); if (!st.selesai) { const m = b.materi.find(x => !sudahMateri(b.id, x.id)); return { b, m, i: m ? b.materi.indexOf(m) : -1 }; } }
  return a ? { b: babById(a.b), m: null, i: -1 } : null;
}
const persenJalur = () => { let t = 0, s = 0; for (const b of BAB) { const st = statusBab(b); t += st.n + 1; s += st.dibaca + (st.lulus ? 1 : 0); } return t ? s / t : 0; };

// ---------- aplikasi Tajwid: 4 tab ----------
const TABS = [["beranda", "Beranda", "home"], ["jalur", "Pelajaran", "bookopen"], ["main", "Main", "play"], ["saya", "Saya", "award"]];
const TAB_LAMA = { belajar: "beranda", buku: "jalur" };
function Sambut({ tutup }) {
  return html`<${Sheet} open=${true} title="Ahlan wa sahlan 👋" onClose=${tutup}>
    <div class="tjsb">
      <p>Di sini kita belajar tajwid pelan-pelan, sambil bermain.</p>
      <div class="tjsb-l">
        <span><i>📘</i><b>Pelajaran</b><small>15 bab berurutan seperti Muqaddimah Al-Jazariyah. Tiap materi pendek: penjelasan, contoh ayat, lalu cek singkat.</small></span>
        <span><i>🎮</i><b>Main</b><small>Permainan dengan ayat asli: berburu hukum tajwid, sortir kilat, hitung harakat.</small></span>
        <span><i>⭐</i><b>Poin & target harian</b><small>Kumpulkan poin, naik level, dan raih lencana.</small></span>
      </div>
      <p class="small">Boleh mulai dari awal, atau langsung buka materi mana saja yang ingin dipelajari.</p>
      <button type="button" class="bt-mulai besar" onClick=${tutup}><${Icon} n="play" s=${20} />Mulai belajar</button>
    </div></${Sheet}>`;
}
export function TajwidApp() {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const [tab, setTab0] = useState(() => { const v = LS.baca("mq:tja-tab", "beranda"); return TAB_LAMA[v] || (TABS.some(t => t[0] === v) ? v : "beranda"); });
  const [sambut, setSambut] = useState(() => !LS.baca("mq:tj-sambut", false));
  const setTab = t => { setTab0(t); LS.tulis("mq:tja-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  useEffect(() => () => diamkan(), []);
  const x = infoXP(), j = TABS.find(t => t[0] === tab);
  return html`<div class="tja">
    <${Kepala} judul=${tab === "beranda" ? "Tajwid" : j[1]} sub=${`${namaLevel(x.level)} · level ${x.level}${x.runtun > 1 ? ` · 🔥 ${x.runtun} hari` : ""}`} onPoin=${() => setTab("saya")} />
    <div class="tja-isi" key=${tab}>
      ${tab === "beranda" ? html`<${TabBeranda} tamu=${tamu} keTab=${setTab} />` : tab === "jalur" ? html`<${TabPelajaran} tamu=${tamu} />` : tab === "main" ? html`<${TabMain} />` : html`<${TabSaya} />`}
    </div>
    <nav class="tja-nav n4" role="tablist">${TABS.map(([id, t, ic]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${tab === id ? "on" : ""} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${22} w=${2.1} /><span>${t}</span></button>`)}</nav>
    ${sambut ? html`<${Sambut} tutup=${() => { LS.tulis("mq:tj-sambut", true); setSambut(false); }} />` : null}
  </div>`;
}

// ---------- Beranda Tajwid ----------
const SAPA = () => { const h = new Date(Date.now() + 7 * 3600e3).getUTCHours(); return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam"; };
function KartuLanjut() {
  const l = babBerikut(), p = persenJalur();
  if (!l || !l.b) return html`<div class="tjbr-lanjut selesai"><b>Semua bab sudah selesai 🎓</b><small>Ulangi kapan saja dari tab Pelajaran.</small></div>`;
  const no = BAB.indexOf(l.b) + 1, buka = () => l.m ? nav.go("tajwidMateri", { bab: l.b.id, i: l.i }) : nav.go("tajwidUji", { bab: l.b.id });
  const baru = p === 0;
  return html`<button type="button" class="tjbr-lanjut" style=${`--w:${l.b.warna}`} onClick=${buka}>
    <span class="tjbr-cincin" style=${`--p:${Math.round(p * 100)}`}><b>${Math.round(p * 100)}%</b></span>
    <span class="tjbr-tx"><small>${baru ? "Mulai dari sini" : "Lanjutkan belajar"} · Bab ${no}</small><b>${l.m ? l.m.judul : "Uji bab " + l.b.judul}</b><i>${l.b.judul}</i></span>
    <span class="tjbr-go"><${Icon} n="play" s=${20} /></span></button>`;
}
function TargetHarian() {
  const o = harian(), ok = targetTercapai(o);
  return html`<div class=${"tjth" + (ok ? " ok" : "")}>
    <div class="tjth-h"><b>${ok ? "Target hari ini tercapai 🎉" : "Target hari ini"}</b><small>${ok ? "+20 poin sudah masuk" : "Selesaikan untuk +20 poin"}</small></div>
    <div class="tjth-l">${TARGET.map(([k, t, n, ic]) => { const v = Math.min(n, o[k] || 0), s = v >= n;
      return html`<span class=${s ? "s" : ""}><i style=${`--p:${Math.round(v / n * 100)}`}>${s ? html`<${Icon} n="check" s=${16} w=${3} />` : html`<${Icon} n=${ic} s=${16} />`}</i><b>${t}</b><small>${v}/${n}</small></span>`; })}</div>
  </div>`;
}
function TabBeranda({ tamu, keTab }) {
  const [q, setQ] = useState(""), n = normal(q), x = infoXP();
  const materi = n ? BAB.flatMap(b => b.materi.map((m, i) => ({ b, m, i }))).filter(z => normal(z.m.judul + " " + z.m.inti + " " + z.b.judul).includes(n) || (z.m.ar && z.m.ar.includes(q.trim()))).slice(0, 20) : null;
  return html`<div class="wrap tjbr">
    <div class="tjbr-sapa"><b>${SAPA()} 👋</b><small>${x.xp ? `Kamu sudah punya ${x.xp} poin. Lanjutkan, sedikit demi sedikit!` : "Mau belajar apa hari ini? Pilih saja yang kamu suka."}</small></div>
    <label class="bt-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Cari materi: ikhfa', qalqalah, mad …" />
      ${q ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label>
    ${materi ? html`${materi.length ? html`<div class="bt-kartu">${materi.map(z => html`<button type="button" class="bt-baris" onClick=${() => nav.go("tajwidMateri", { bab: z.b.id, i: z.i })}>
        <span class="bt-no kecil" style=${`--w:${z.b.warna}`}>${BAB.indexOf(z.b) + 1}</span><span class="bt-tx"><b>${z.m.judul}</b><small>${z.b.judul}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>`
      : html`<p class="bt-pet">Tidak ditemukan. Coba kata lain, mis. "idgham" atau "ra".</p>`}` : html`
    <${KartuLanjut} />
    <${TargetHarian} />
    <p class="bt-label">Main sekarang</p>
    <div class="tjbr-main">${PERMAINAN.slice(0, 3).map(p => html`<button type="button" style=${`--w:${p.warna}`} onClick=${p.buka}><span>${p.ic}</span><b>${p.judul}</b><small>${p.tingkat}</small></button>`)}</div>
    <p class="bt-label">Peta makhraj</p>
    <${PetaInteraktif} />
    <div class="tjbr-pintas">
      <button type="button" onClick=${() => keTab("jalur")}><span>📘</span><b>Semua pelajaran</b><small>15 bab tajwid</small></button>
      <button type="button" onClick=${() => tamu ? toast("Buku PDF khusus akun pondok.", "info") : (LS.tulis("mq:tjp-seg", "buku"), keTab("jalur"))}><span>📚</span><b>Buku tajwid</b><small>${tamu ? "Khusus akun pondok" : "Kitab & slide asli"}</small></button>
    </div>`}
  </div>`;
}

// ---------- Tab Pelajaran: jalur bab · huruf & topik · buku ----------
function TabPelajaran({ tamu }) {
  const SEG = [["bab", "15 Bab"], ["topik", "Per huruf"], ["buku", "Buku"]];
  const [seg, setSeg0] = useState(() => { const v = LS.baca("mq:tjp-seg", "bab"); return SEG.some(s => s[0] === v) ? v : "bab"; });
  const setSeg = v => { setSeg0(v); LS.tulis("mq:tjp-seg", v); };
  return html`<div>
    <div class="wrap tjp-seg"><${Seg} items=${SEG} value=${seg} onChange=${setSeg} /></div>
    ${seg === "bab" ? html`<${TabJalur} />` : seg === "topik" ? html`<${TabTopik} tamu=${tamu} />` : html`<${TabBuku} tamu=${tamu} />`}
  </div>`;
}

// ---------- Tab Jalur: urutan Jazariyah ----------
function TabJalur() {
  const lanjut = babBerikut();
  return html`<div class="wrap tjj">
    <p class="tjj-pet">Urutan mengikuti kitab Muqaddimah Al-Jazariyah. Mulai dari bab 1, atau ketuk bab mana saja.</p>
    <ol class="tjj-jalur">${BAB.map((b, i) => { const st = statusBab(b), kini = lanjut && lanjut.b && lanjut.b.id === b.id;
      return html`<li key=${b.id} class=${"tjj-node z" + (i % 4) + (st.selesai ? " selesai" : "") + (kini ? " kini" : "")} style=${`--w:${b.warna}`}>
        <button type="button" onClick=${() => nav.go("tajwidBab", { id: b.id })}>
          <span class="tjj-bulat">${st.selesai ? html`<${Icon} n="check" s=${24} w=${3} />` : html`<b>${i + 1}</b>`}
            ${st.dibaca || st.lulus ? html`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" pathLength="100" style=${`stroke-dasharray:${Math.round(((st.dibaca + (st.lulus ? 1 : 0)) / (st.n + 1)) * 100)} 100`} /></svg>` : null}</span>
          <span class="tjj-t">${kini ? html`<em>${st.mulai ? "Lanjutkan di sini" : "Mulai di sini"}</em>` : null}<b>${b.judul}</b><span dir="rtl" class="tjj-ar">${b.ar}</span>
            <i>${st.selesai ? "Selesai ✓" : `${st.n} materi${st.dibaca ? ` · ${st.dibaca} dipelajari` : ""}`}</i></span>
        </button></li>`; })}</ol>
  </div>`;
}

// ---------- Bab ----------
export function TajwidBab({ id }) {
  useApp();
  const b = babById(id);
  if (!b) return html`<div class="tja"><${Kepala} judul="Bab" /><div class="wrap"><p>Bab tidak ditemukan.</p></div></div>`;
  const st = statusBab(b), r = hasilBab()[b.id], idx = BAB.indexOf(b), seb = BAB[idx - 1], ses = BAB[idx + 1];
  const pertama = b.materi.findIndex(m => !sudahMateri(b.id, m.id));
  return html`<div class="tja"><${Kepala} judul=${b.judul} sub=${`Bab ${idx + 1} · ${b.bait}`} />
    <div class="wrap">
      <div class="tjb-hero" style=${`--w:${b.warna}`}><span dir="rtl">${b.ar}</span><p>${b.ket}</p>
        <div class="tjb-stat"><span><b>${st.dibaca}/${st.n}</b> materi</span><span><b>${r ? `${r.best}/${r.n}` : "–"}</b> uji bab</span></div></div>
      <button type="button" class="bt-mulai" onClick=${() => nav.go("tajwidMateri", { bab: b.id, i: Math.max(0, pertama) })}><${Icon} n="bookopen" s=${19} />${st.dibaca ? (pertama < 0 ? "Ulangi materi" : "Lanjutkan materi") : "Mulai belajar"}</button>
      <p class="bt-label">Materi</p>
      <div class="bt-kartu">${b.materi.map((m, i) => html`<button type="button" class=${"bt-baris" + (sudahMateri(b.id, m.id) ? " sudah" : "")} onClick=${() => nav.go("tajwidMateri", { bab: b.id, i })}>
        <span class="bt-no kecil" style=${`--w:${b.warna}`}>${i + 1}</span><span class="bt-tx"><b>${m.judul}</b><small>${m.inti}</small></span>
        ${sudahMateri(b.id, m.id) ? html`<span class="bt-cek"><${Icon} n="check" s=${13} w=${3} /></span>` : null}<${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>
      <button type="button" class="tjb-uji" style=${`--w:${b.warna}`} onClick=${() => nav.go("tajwidUji", { bab: b.id })}>
        <span class="tjb-uji-ic"><${Icon} n="award" s=${24} /></span><span class="bt-tx"><b>Uji bab</b><small>${r ? `Nilai terbaik ${r.best}/${r.n}${lulusBab(b.id) ? " — lulus" : " — lulus bila ≥ 70%"}` : "Jawab soal-soal singkat untuk menyelesaikan bab ini."}</small></span><${Icon} n="right" s=${18} /></button>
      ${b.hal ? html`<button type="button" class="tjb-dalil" onClick=${() => bukaRujukan(["jazariyah", b.hal])}><span dir="rtl">الْمُقَدِّمَةُ الْجَزَرِيَّةُ</span><span class="bt-tx"><b>Baca dalilnya</b><small>Muqaddimah Al-Jazariyah · ${b.bait}</small></span><${Icon} n="external" s=${16} /></button>` : null}
      <div class="bt-antar">
        ${seb ? html`<button type="button" onClick=${() => nav.replace("tajwidBab", { id: seb.id })}><${Icon} n="left" s=${16} /><span><small>Bab sebelumnya</small><b>${seb.judul}</b></span></button>` : html`<span></span>`}
        ${ses ? html`<button type="button" class="kn" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><span><small>Bab berikutnya</small><b>${ses.judul}</b></span><${Icon} n="right" s=${16} /></button>` : null}</div>
    </div></div>`;
}

// ---------- animasi kecil ----------
const Ketukan = ({ n }) => { const [a, b] = String(n).split("–").map(Number), maks = b || a;
  return html`<div class="tjk" style=${`--n:${maks}`} aria-label=${`Panjang ${n} harakat`}>${Array.from({ length: maks }, (_, i) => html`<i class=${i < a ? "wajib" : "boleh"} style=${`--i:${i}`}></i>`)}<b>${n} harakat</b></div>`; };
const Rumus = ({ r }) => html`<div class="tjr"><span class="tjr-a" dir="rtl">${r[0]}</span><i>+</i><span class="tjr-b" dir="rtl">${r[1]}</span><i>→</i><span class="tjr-c">${r[2]}</span></div>`;
const Dengung = () => html`<div class="tjd" aria-hidden="true"><svg viewBox="0 0 200 40"><path d="M0 20 Q12.5 4 25 20 T50 20 T75 20 T100 20 T125 20 T150 20 T175 20 T200 20 T225 20 T250 20" /></svg><b>dengung dari hidung</b></div>`;
const Pantul = ({ h }) => html`<div class="tjp2"><span dir="rtl">${h}</span><b>memantul</b></div>`;

// ---------- contoh ayat dengan bagian yang disorot ----------
function ContohAyat({ id }) {
  const siap = useArab(), l = CONTOH[id] || [], [k, setK] = useState(0);
  if (!l.length) return null;
  const c = l[k % l.length], [s, a] = c;
  return html`<div class="tjc">
    <div class="tjc-h"><b>Contoh dalam Al-Qur'an</b><small>${SURAH[s - 1][0]} : ${a}</small></div>
    ${siap ? html`<${AyatSorot} c=${c} />` : html`<${Kerangka} n=${1} jenis="teks" />`}
    <div class="tjc-b"><button type="button" onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${17} />Dengarkan qari</button>
      ${l.length > 1 ? html`<button type="button" onClick=${() => setK(k + 1)}><${Icon} n="repeat" s=${16} />Contoh lain (${(k % l.length) + 1}/${l.length})</button>` : null}</div>
  </div>`;
}

// ---------- Materi ----------
const AR_HURUF = new Map(HURUF.map(h => [h.ar, h]));
export function TajwidMateri({ bab, i = 0 }) {
  useApp(); useSuaraArab();
  const b = babById(bab), m = b && b.materi[i];
  const [lk, setLk] = useState(0), [jwb, setJwb] = useState(null);
  useEffect(() => { setLk(0); setJwb(null); if (m) LS.tulis("mq:tj-akhir", { b: b.id, m: m.id }); try { window.scrollTo(0, 0); } catch (e) { } }, [bab, i]);
  useEffect(() => () => diamkan(), []);
  const cek = m ? soalMateri(m) : null;
  if (!m) return html`<div class="tja"><${Kepala} judul="Materi" /><div class="wrap"><p>Materi tidak ditemukan.</p></div></div>`;
  const ses = b.materi[i + 1], tm = m.tema && temaById(m.tema), bank = m.contoh ? contohBank(m.contoh) : [];
  const L = [["kenal", "Kenali"]];
  if ((m.poin && m.poin.length) || m.huruf) L.push(["rinci", "Rinciannya"]);
  if (bank.length) L.push(["coba", "Coba temukan"]);
  if (cek) L.push(["cek", "Cek singkat"]);
  L.push(["selesai", "Selesai"]);
  const k = Math.min(lk, L.length - 1), id = L[k][0];
  const ke = n => { setLk(n); try { window.scrollTo(0, 0); } catch (e) { } if (L[n] && L[n][0] === "selesai") { tandaiMateri(b.id, m.id); bunyi("menang"); } };
  const bunyiHuruf = h => ucap(h === "ا" ? "بَا" : h === "ء" ? "أَ" : h + "َ");
  const bolehLanjut = id !== "cek" || jwb != null;
  return html`<div class="tja"><${Kepala} judul=${m.judul} sub=${`Materi ${i + 1}/${b.materi.length} · ${b.judul}`} />
    <div class="tjm-lk"><div class="tjm-seg">${L.map((x, n) => html`<i class=${n < k ? "s" : n === k ? "on" : ""}></i>`)}</div><small>Langkah ${k + 1} dari ${L.length} · <b>${L[k][1]}</b></small></div>
    <div class="wrap tjm" key=${bab + i + id}>
      ${id === "kenal" ? html`
        <div class="tjm-hero" style=${`--w:${b.warna}`}>${m.ar ? html`<span class="tjm-ar" dir="rtl">${m.ar}</span>` : null}<b>${m.judul}</b></div>
        ${m.anim === "peta" ? html`<div class="tjm-peta"><${PetaMakhraj} aktif=${m.makhraj} /></div>` : null}
        ${m.anim === "rumus" && m.rumus ? html`<${Rumus} r=${m.rumus} />` : null}
        ${m.anim === "pantul" ? html`<${Pantul} h="قْ" />` : null}
        ${m.anim === "dengung" ? html`<${Dengung} />` : null}
        ${m.ketukan ? html`<${Ketukan} n=${m.ketukan} />` : null}
        <p class="tjm-inti besar">${m.inti}</p>`
      : id === "rinci" ? html`
        ${m.poin ? html`<ul class="tjm-poin">${m.poin.map(p => html`<li>${p}</li>`)}</ul>` : null}
        ${m.huruf ? html`<div class="tjm-huruf"><small>Hurufnya — ketuk untuk mendengar</small><div dir="rtl">${[...m.huruf].map(h => { const hh = AR_HURUF.get(h);
            return html`<button type="button" style=${hh ? `--w:${WARNA_MAKHRAJ[hh.makhraj]}` : ""} onClick=${() => bunyiHuruf(h)}>${h}</button>`; })}</div></div>` : null}
        ${m.lihat === "quranTajwid" ? html`<button type="button" class="tjb-dalil" onClick=${() => nav.go("quranTajwid")}><${Icon} n="quran" s=${20} /><span class="bt-tx"><b>Lihat tanda waqaf di mushaf</b><small>Panduan tajwid Al-Qur'an · tab Waqaf</small></span><${Icon} n="right" s=${16} /></button>` : null}`
      : id === "coba" ? html`<${CobaTemukan} bank=${bank} judul=${m.judul} hukum=${m.contoh} />`
      : id === "cek" ? html`<${CekSingkat} q=${cek} jwb=${jwb} setJwb=${setJwb} />`
      : html`<div class="tjm-selesai"><${Konfeti} /><span class="tjm-cek"><${Icon} n="check" s=${40} w=${3} /></span><b>Materi selesai!</b><small>+5 poin · ${m.judul}</small></div>
        <div class="tjm-rujuk">
          ${m.bait && b.hal ? html`<button type="button" onClick=${() => bukaRujukan(["jazariyah", b.hal])}><span dir="rtl">الْجَزَرِيَّة</span><span class="bt-tx"><b>Lihat dalilnya</b><small>${m.bait} — Al-Jazariyah</small></span></button>` : null}
          ${tm ? html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: tm.id })}><${Icon} n="book" s=${18} /><span class="bt-tx"><b>Baca di buku</b><small>${tm.judul}</small></span></button>` : null}</div>
        ${m.tema ? html`<${VideoDaftar} tema=${m.tema} />` : null}`}
    </div>
    <div class="tjm-bawah">
      ${k > 0 ? html`<button type="button" class="tjm-kembali" onClick=${() => ke(k - 1)} aria-label="Langkah sebelumnya"><${Icon} n="left" s=${20} /></button>` : null}
      ${id !== "selesai" ? html`<button type="button" class="tjm-lanjut" disabled=${!bolehLanjut} onClick=${() => ke(k + 1)}>${id === "cek" && jwb == null ? "Pilih jawaban dulu" : L[k + 1][0] === "selesai" ? "Selesaikan materi" : "Lanjut"}<${Icon} n="right" s=${20} /></button>`
        : ses ? html`<button type="button" class="tjm-lanjut" onClick=${() => nav.replace("tajwidMateri", { bab, i: i + 1 })}><span><small>Materi berikutnya</small>${ses.judul}</span><${Icon} n="right" s=${20} /></button>`
        : html`<button type="button" class="tjm-lanjut uji" onClick=${() => nav.replace("tajwidUji", { bab })}><span><small>Semua materi bab ini selesai</small>Uji bab ini</span><${Icon} n="award" s=${20} /></button>`}
    </div></div>`;
}
// contoh untuk "coba temukan": bank permainan (semua kemunculan digabung) dulu, cadangan contoh materi
function contohBank(id) { const a = (SOAL[id] || []).slice(0, 6); return a.length ? a : (CONTOH[id] || []); }
const _soalM = {};
function soalMateri(m) {
  if (_soalM[m.id]) return _soalM[m.id];
  let q = null;
  if (m.contoh) {
    const kel = KELOMPOK_HUKUM.find(g => g.includes(m.contoh)) || [], lain = acak(kel.filter(x => x !== m.contoh && (CONTOH[x] || []).length)).slice(0, 2);
    const l = CONTOH[m.contoh] || [];
    if (lain.length && l.length) { const pil = acak([m.contoh, ...lain]); q = { m: m.id, t: "Bagian yang ditandai dibaca …", ayat: l[l.length > 1 ? 1 : 0], p: pil.map(x => LABEL_HUKUM[x]), benar: pil.indexOf(m.contoh) }; }
  } else if (m.ketukan && /^\d/.test(m.ketukan)) {
    const pil = acak(["2", "4–5", "6", m.ketukan].filter((v, i, a) => a.indexOf(v) === i)).slice(0, 3); if (!pil.includes(m.ketukan)) pil[0] = m.ketukan;
    q = { m: m.id, t: `${m.judul} dibaca panjang berapa harakat?`, p: pil.map(x => x + " harakat"), benar: pil.indexOf(m.ketukan) };
  }
  _soalM[m.id] = q; return q;
}
function CobaTemukan({ bank, judul, hukum }) {
  const siap = useArab(), [n, setN] = useState(0), [st, setSt] = useState({ salah: 0, ok: false, gi: -1 });
  const c = bank[n % bank.length], [s, a, rng] = c, target = new Set(rng.map(r => r[0])), buka = st.ok || st.salah >= 2;
  const ketuk = gi => { if (buka) return; if (target.has(gi)) { setSt({ ...st, ok: true, gi }); bunyi("ok"); getar(12); catatHarian("benar"); } else { setSt({ ...st, salah: st.salah + 1, gi }); bunyi("no"); getar([30, 40, 30]); } };
  const g = siap ? kelompokAyat(s, a) : [];
  return html`<div class="tjct">
    <div class="tjh-misi"><small>Coba temukan</small><b>Ketuk kata yang dibaca ${judul}</b></div>
    <div class=${"tjh-ayat" + (st.salah && !buka ? " goyang" : "")} key=${n + "-" + st.salah}>
      ${siap ? html`<div class="tjh-kata" dir="rtl">${g.map((w, gi) => html`<button type="button" class=${"tjh-k" + (buka && target.has(gi) ? " benar" : "") + (!st.ok && st.gi === gi ? " salah" : "")} onClick=${() => ketuk(gi)}>${buka ? isiKata(w, rng.filter(x => x[0] === gi)) : w}</button>`)}</div>` : html`<${Kerangka} n=${2} jenis="teks" />`}
      <small class="tjh-sumber">${SURAH[s - 1][0]} : ${a}</small></div>
    <div class=${"bl-umpan " + (st.ok ? "ok" : buka ? "no" : st.salah ? "no" : "info")}><b>${st.ok ? "Benar! Masya Allah 🎉" : buka ? "Ini dia jawabannya" : st.salah ? "Belum tepat, coba sekali lagi" : "Petunjuk"}</b>
      <p>${buka ? "Bagian yang ditandai kuning adalah " + judul + "." : (materiDari(hukum)[1] || {}).inti}</p></div>
    <div class="tjc-b"><button type="button" onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${17} />Dengarkan qari</button>
      ${bank.length > 1 ? html`<button type="button" onClick=${() => { setN(n + 1); setSt({ salah: 0, ok: false, gi: -1 }); }}><${Icon} n="repeat" s=${16} />Ayat lain</button>` : null}</div>
  </div>`;
}
function CekSingkat({ q, jwb, setJwb }) {
  const siap = useArab();
  const pilih = k => { if (jwb != null) return; setJwb(k); const ok = k === q.benar; bunyi(ok ? "ok" : "no"); getar(ok ? 12 : [30, 40, 30]); if (ok) { tambahXP(5); catatHarian("benar"); } };
  return html`<div class="bl-tanya teks"><small>Cek singkat — satu soal saja</small><b>${q.t}</b>
      ${q.ayat ? (siap ? html`<${AyatSorot} c=${q.ayat} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`) : null}</div>
    <div class="bl-pilih mk">${q.p.map((t, k) => { const st = jwb == null ? "" : k === q.benar ? " benar" : k === jwb ? " salah" : " redup";
      return html`<button type="button" class=${st} onClick=${() => pilih(k)}><b>${t}</b>${jwb != null && k === q.benar ? html`<${Icon} n="check" s=${18} w=${3} />` : jwb === k ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`; })}</div>
    ${jwb != null ? html`<div class=${"bl-umpan " + (jwb === q.benar ? "ok" : "no")}><b>${jwb === q.benar ? "Benar! +5 poin" : "Belum tepat — tidak apa-apa"}</b><p>${jwb === q.benar ? "Lanjutkan untuk menyelesaikan materi." : "Jawaban yang benar ditandai hijau. Ulangi langkah sebelumnya bila perlu."}</p></div>` : null}`;
}

// ---------- soal: dari daftar soal bab + contoh ayat otomatis ----------
function soalBab(b) {
  const manual = (b.soal || []).map(([t, p, k, j]) => { const o = acak(p.map((x, i) => [x, i === k])); return { t, p: o.map(x => x[0]), benar: o.findIndex(x => x[1]), j }; });
  const ids = b.materi.filter(m => m.contoh && (CONTOH[m.contoh] || []).length).map(m => m.contoh), otomatis = [];
  if (ids.length >= 2) for (const id of acak(ids).concat(acak(ids)).slice(0, 6)) {
    const c = acak(CONTOH[id])[0], lain = acak(ids.filter(x => x !== id)).slice(0, 3), pil = acak([id, ...lain]);
    otomatis.push({ t: "Bagian yang ditandai dibaca dengan hukum …", ayat: c, p: pil.map(x => LABEL_HUKUM[x]), benar: pil.indexOf(id), j: (materiDari(id)[1] || {}).inti, hukum: id });
  }
  return acak(manual.concat(otomatis)).slice(0, 8);
}
function Kuis({ judul, sub, buat, simpan, ujung }) {
  const siap = useArab(), [soal, setSoal] = useState(buat), [i, setI] = useState(0), [jawab, setJawab] = useState(null), [skor, setSkor] = useState(0);
  const selesai = i >= soal.length, q = soal[i];
  const pilih = k => { if (jawab != null) return; setJawab(k); const ok = k === q.benar; getar(ok ? 12 : [30, 40, 30]); bunyi(ok ? "ok" : "no"); if (ok) { setSkor(x => x + 1); tambahXP(10); catatHarian("benar"); } };
  const lanjut = () => { const n = i + 1; setJawab(null); setI(n); if (n >= soal.length) simpan(skor, soal.length); };
  if (!soal.length) return html`<div class="tja"><${Kepala} judul=${judul} /><div class="wrap"><p class="small">Belum ada soal.</p></div></div>`;
  return html`<div class="tja bl"><${Kepala} judul=${judul} sub=${selesai ? "Hasil" : `Soal ${i + 1} dari ${soal.length}`} />
    <div class="wrap">${selesai ? html`<div class="bl-hasil">
        ${skor / soal.length >= 0.7 ? html`<${Konfeti} />` : null}
        <div class="bl-skor"><b>${skor}</b><span>dari ${soal.length}</span></div>
        <p class="bl-pesan">${skor / soal.length >= 0.7 ? "Alhamdulillah, lulus!" : "Belum lulus. Ulangi materinya lalu coba lagi."}</p>
        ${ujung || null}
        <button type="button" class="bt-mulai" onClick=${() => { setSoal(buat()); setI(0); setJawab(null); setSkor(0); }}><${Icon} n="undo" s=${18} />Ulangi dengan soal baru</button>
        <button type="button" class="bl-kembali" onClick=${() => nav.back()}>Kembali</button></div>`
      : html`<div class="bl-bar"><i style=${`transform:scaleX(${(i + (jawab != null ? 1 : 0)) / soal.length})`}></i></div>
        <div class="bl-tanya teks"><small>${sub || "Pilih jawaban yang benar"}</small><b>${q.t}</b>
          ${q.ayat ? (siap ? html`<${AyatSorot} c=${q.ayat} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`) : null}
          ${q.ayat ? html`<button type="button" class="bl-dengar" onClick=${() => putarContoh(q.ayat[0], q.ayat[1])}><${Icon} n="volume" s=${16} />${SURAH[q.ayat[0] - 1][0]} : ${q.ayat[1]}</button>` : null}</div>
        <div class="bl-pilih mk">${q.p.map((t, k) => { const st = jawab == null ? "" : k === q.benar ? " benar" : k === jawab ? " salah" : " redup";
          return html`<button type="button" class=${st} onClick=${() => pilih(k)}><b>${t}</b>${jawab != null && k === q.benar ? html`<${Icon} n="check" s=${18} w=${3} />` : jawab === k ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`; })}</div>
        ${jawab != null ? html`<div class=${"bl-umpan " + (jawab === q.benar ? "ok" : "no")}><b>${jawab === q.benar ? "Benar" : "Belum tepat"}</b>${q.j ? html`<p>${q.j}</p>` : null}</div>
          <button type="button" class="bt-mulai" onClick=${lanjut}>${i + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil"}<${Icon} n="right" s=${18} /></button>` : null}`}
    </div></div>`;
}
export function TajwidUji({ bab }) {
  useApp();
  const b = babById(bab);
  if (!b) return null;
  const simpan = (skor, n) => { const o = hasilBab(), r = o[b.id]; o[b.id] = { best: Math.max(skor, (r && r.best) || 0), n, ts: Date.now() }; LS.tulis("mq:tj-bab", o); if (skor / n >= 0.7) tambahXP(25); };
  const idx = BAB.indexOf(b), ses = BAB[idx + 1];
  return html`<${Kuis} judul=${"Uji: " + b.judul} buat=${() => soalBab(b)} simpan=${simpan}
    ujung=${ses ? html`<button type="button" class="tjb-dalil" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><span class="bt-tx"><b>Bab berikutnya</b><small>${ses.judul}</small></span><${Icon} n="right" s=${16} /></button>` : null} />`;
}

// ---------- Tab Belajar: peta makhraj interaktif + topik ----------
const ZONA = Object.keys(MAKHRAJ);
function PetaInteraktif() {
  const [z, setZ] = useState("lisan"), [diam, setDiam] = useState(false);
  useEffect(() => { if (diam) return; const t = setInterval(() => setZ(v => ZONA[(ZONA.indexOf(v) + 1) % ZONA.length]), 2600); return () => clearInterval(t); }, [diam]);
  const pilih = k => { setDiam(true); setZ(k); };
  const hs = z === "jauf" ? [{ ar: "ا", id: "h-alif", nama: "Alif" }, { ar: "و", id: "h-waw", nama: "Waw" }, { ar: "ي", id: "h-ya", nama: "Ya" }] : HURUF.filter(h => h.makhraj === z);
  return html`<div class="tjpi" style=${`--w:${WARNA_MAKHRAJ[z]}`}>
    <div class="tjpi-g"><${PetaMakhraj} aktif=${z} onPilih=${pilih} /></div>
    <div class="tjpi-t"><small>Peta makhraj · ketuk bagiannya</small><b><span dir="rtl">${MAKHRAJ[z][1]}</span> ${MAKHRAJ[z][0]}</b><p>${MAKHRAJ[z][2]}</p>
      <div class="tjpi-h" dir="rtl">${hs.map(h => html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: h.id })}>${h.ar}</button>`)}</div></div>
    <div class="tjpi-z">${ZONA.map(k => html`<button type="button" class=${k === z ? "on" : ""} style=${`--w:${WARNA_MAKHRAJ[k]}`} onClick=${() => pilih(k)}>${MAKHRAJ[k][0].replace(/^A[ls]-|^Asy-/, "")}</button>`)}</div>
  </div>`;
}
function TabTopik({ tamu }) {
  const tabs = TAB.tajwid;
  const [tab, setTab0] = useState(() => { const v = LS.baca("mq:bt-tab:tajwid", ""); return tabs.some(x => x[0] === v) ? v : tabs[0][0]; });
  const setTab = v => { setTab0(v); LS.tulis("mq:bt-tab:tajwid", v); };
  return html`<div class="wrap">
    <p class="bt-pet">Pelajari langsung dari halaman buku, per huruf, makhraj, atau hukum bacaan.</p>
    <div class="bt-tab"><${Seg} items=${tabs} value=${tab} onChange=${setTab} /></div>
    <p class="bt-pet">${PENGANTAR[tab]}</p>
    <${Kemajuan} tab=${tab} />
    <${IsiTab} tab=${tab} />
  </div>`;
}

// ---------- Tab Main ----------
const PERMAINAN = [
  { id: "buru", judul: "Pemburu Tajwid", ket: "Ketuk kata di ayat yang dibaca dengan hukum tertentu. Waktu makin singkat!", ic: "🎯", warna: "#E8604C", tingkat: "Menantang", buka: () => nav.go("tajwidMain", { g: "buru" }), skor: "buru", satuan: "poin" },
  { id: "sortir", judul: "Sortir Kilat", ket: "Kata jatuh dari atas — masukkan ke keranjang hukum yang benar.", ic: "🧺", warna: "#0E7C66", tingkat: "Seru", buka: () => nav.go("tajwidMain", { g: "sortir" }), skor: "sortir", satuan: "poin" },
  { id: "harakat", judul: "Berapa Harakat?", ket: "Bacaan panjang: 2, 4–5, atau 6 ketukan?", ic: "مدّ", warna: "#3E7CB1", tingkat: "Seru", buka: () => nav.go("tajwidMain", { g: "harakat" }), skor: "harakat", satuan: "poin" },
  { id: "kilat", judul: "Kilat Makhraj", ket: "60 detik! Tebak tempat keluar huruf secepatnya.", ic: "⚡", warna: "#D98A2B", tingkat: "Cepat", buka: () => nav.go("tajwidMain", { g: "kilat" }), skor: "kilat", satuan: "poin" },
  { id: "hukum", judul: "Kuis Hukum Bacaan", ket: "10 soal ayat asli — hukum apa bagian yang ditandai?", ic: "حكم", warna: "#8A5CC2", tingkat: "Latihan", buka: () => nav.go("tajwidMain", { g: "hukum" }), skor: "hukum", satuan: "/10" },
  { id: "pasang", judul: "Pasangkan Huruf", ket: "Buka kartu, cocokkan huruf dengan namanya.", ic: "🃏", warna: "#2F8F86", tingkat: "Santai", buka: () => nav.go("tajwidMain", { g: "pasang" }), skor: "pasang", satuan: "langkah" },
];
const DASAR = [
  { judul: "Tebak Makhraj", ic: "مخرج", buka: () => nav.go("bukuLatihan", { mode: "makhraj" }), skor: "makhraj" },
  { judul: "Kenali Huruf", ic: "أبت", buka: () => nav.go("bukuLatihan", { mode: "huruf" }), skor: "huruf" },
  { judul: "Dengar & Tebak", ic: "🔊", buka: () => nav.go("bukuLatihan", { mode: "dengar" }), skor: "dengar" },
];
const teksSkor = (p, r) => r ? `Terbaik ${r.best}${p.satuan.startsWith("/") ? p.satuan : " " + p.satuan}` : "Belum dimainkan";
function TabMain() {
  const [u, ...lain] = PERMAINAN, ru = skorTerbaik(u.skor);
  return html`<div class="wrap">
    <button type="button" class="tjmn-hero" style=${`--w:${u.warna}`} onClick=${u.buka}>
      <span class="tjmn-ic">${u.ic}</span><span class="tjmn-t"><small>Unggulan · ${u.tingkat}</small><b>${u.judul}</b><span>${u.ket}</span><i>${teksSkor(u, ru)}</i></span>
      <span class="tjmn-go"><${Icon} n="play" s=${22} /></span></button>
    <div class="tjg-grid">${lain.map(p => { const r = skorTerbaik(p.skor);
      return html`<button type="button" class="tjg" style=${`--w:${p.warna}`} onClick=${p.buka}>
        <span class="tjg-top"><span class="tjg-ic" dir="auto">${p.ic}</span><em>${p.tingkat}</em></span><b>${p.judul}</b><small>${p.ket}</small>
        <i>${teksSkor(p, r)}</i></button>`; })}</div>
    <p class="bt-label">Latihan dasar huruf</p>
    <div class="tjmn-dasar">${DASAR.map(d => { const r = skorTerbaik(d.skor); return html`<button type="button" onClick=${d.buka}><span dir="auto">${d.ic}</span><b>${d.judul}</b><small>${r ? `${r.best}/10` : "10 soal"}</small></button>`; })}</div>
  </div>`;
}

// ---------- Tab Buku ----------
function TabBuku({ tamu }) {
  if (tamu) return html`<div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Buku PDF khusus akun pondok. Masuk dengan akun ustadz atau wali untuk membaca.</span></div></div>`;
  return html`<div class="wrap tja-buku"><${Lanjutkan} menu="tajwid" /><p class="bt-label">Buku tajwid</p><${RakPdf} menu="tajwid" /><${PenandaDaftar} menu="tajwid" />
    <p class="bt-catat">Buku ditampilkan dari aslinya. Sekali dibuka, halaman tersimpan di HP dan bisa dibaca tanpa internet.</p></div>`;
}

// ---------- Tab Saya ----------
const LENCANA = [
  ["Langkah pertama", "Membaca materi pertama", () => Object.keys(materiDibaca()).length > 0, "🌱"],
  ["Ahli makhraj", "Lulus uji bab Makharijul Huruf", () => lulusBab("makhraj"), "👄"],
  ["Penjaga nun", "Lulus uji bab Nun Sukun & Tanwin", () => lulusBab("nun"), "ن"],
  ["Pemanjang mad", "Lulus uji bab Hukum Mad", () => lulusBab("mad"), "ـٓ"],
  ["Secepat kilat", "Kilat Makhraj ≥ 150 poin", () => ((skorTerbaik("kilat") || {}).best || 0) >= 150, "⚡"],
  ["Sempurna", "Kuis Hukum Bacaan 10/10", () => ((skorTerbaik("hukum") || {}).best || 0) >= 10, "🏆"],
  ["Pemburu ulung", "Pemburu Tajwid ≥ 180 poin", () => ((skorTerbaik("buru") || {}).best || 0) >= 180, "🎯"],
  ["Tangan kilat", "Sortir Kilat ≥ 220 poin", () => ((skorTerbaik("sortir") || {}).best || 0) >= 220, "🧺"],
  ["Penghitung harakat", "Berapa Harakat? ≥ 160 poin", () => ((skorTerbaik("harakat") || {}).best || 0) >= 160, "🥁"],
  ["Istiqamah", "Belajar 7 hari berturut-turut", () => infoXP().runtun >= 7, "🔥"],
  ["Tamat jalur", "Menyelesaikan semua bab", () => BAB.every(b => statusBab(b).selesai), "🎓"],
];
function TabSaya() {
  const x = infoXP(), totalMateri = BAB.reduce((s, b) => s + b.materi.length, 0), dibaca = Object.keys(materiDibaca()).length, lulus = BAB.filter(b => lulusBab(b.id)).length;
  return html`<div class="wrap">
    <div class="tjs-lv"><span class="tjs-bintang"><b>${x.level}</b><small>Level</small></span>
      <div class="bt-tx"><b>${namaLevel(x.level)}</b><small>${x.xp} poin · ${POIN_LEVEL - x.sisa} poin lagi ke level ${x.level + 1}</small>
        <i class="tjs-bar"><i style=${`transform:scaleX(${x.sisa / POIN_LEVEL})`}></i></i></div></div>
    <div class="tjs-angka"><span><b>${x.runtun || 0}</b><small>hari berturut-turut</small></span><span><b>${dibaca}/${totalMateri}</b><small>materi dibaca</small></span><span><b>${lulus}/${BAB.length}</b><small>bab lulus uji</small></span></div>
    <p class="bt-label">Lencana</p>
    <div class="tjs-lencana">${LENCANA.map(([j, k, f, ic]) => { const ok = f(); return html`<div class=${"tjs-l" + (ok ? " ok" : "")}><span dir="auto">${ic}</span><b>${j}</b><small>${k}</small></div>`; })}</div>
    <p class="bt-label">Skor terbaik</p>
    <div class="bt-kartu">${PERMAINAN.map(p => { const r = skorTerbaik(p.skor); return html`<button type="button" class="bt-baris" onClick=${p.buka}><span class="tjg-ic kecil" style=${`--w:${p.warna}`} dir="auto">${p.ic}</span>
      <span class="bt-tx"><b>${p.judul}</b><small>${r ? `${teksSkor(p, r)} · terakhir ${r.last}` : "Belum dimainkan"}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>
    <p class="bt-catat">Poin, lencana, dan kemajuan tersimpan di HP ini saja.</p>
  </div>`;
}

// ---------- Permainan ----------
export function TajwidMain({ g }) {
  useApp();
  if (g === "buru") return html`<${Pemburu} />`;
  if (g === "sortir") return html`<${Sortir} />`;
  if (g === "harakat") return html`<${Harakat} />`;
  if (g === "kilat") return html`<${Kilat} />`;
  if (g === "pasang") return html`<${Pasang} />`;
  if (g === "hukum") return html`<${Kuis} judul="Kuis Hukum Bacaan" sub="Ayat asli — dengarkan bila perlu" buat=${soalHukum}
    simpan=${(s, n) => { const baru = simpanSkor("hukum", s, n); catatHarian("main"); if (baru) toast("Rekor baru! 🎉", "ok"); }} />`;
  return null;
}
function soalHukum() {
  const out = [];
  for (const kel of acak(KELOMPOK_HUKUM.concat(KELOMPOK_HUKUM))) {
    if (out.length >= 10) break;
    const ada = kel.filter(id => (CONTOH[id] || []).length), id = acak(ada)[0]; if (!id) continue;
    const c = acak(CONTOH[id])[0], lain = acak(ada.filter(x => x !== id)).slice(0, 3), pil = acak([id, ...lain]);
    out.push({ t: "Hukum bacaan pada bagian yang ditandai adalah …", ayat: c, p: pil.map(x => LABEL_HUKUM[x]), benar: pil.indexOf(id), j: (materiDari(id)[1] || {}).inti });
  }
  return out;
}
// Kilat Makhraj: 60 detik
function Kilat() {
  const [fase, setFase] = useState("siap"), [h, setH] = useState(null), [skor, setSkor] = useState(0), [combo, setCombo] = useState(0), [sisa, setSisa] = useState(60), [efek, setEfek] = useState(null), [benar, setBenar] = useState(0);
  const akhirRef = useRef(0), skorRef = useRef(0);
  const baru = prev => { let x; do { x = HURUF[Math.floor(Math.random() * HURUF.length)]; } while (prev && x.id === prev.id); setH(x); };
  const mulai = () => { setSkor(0); skorRef.current = 0; setCombo(0); setBenar(0); setEfek(null); akhirRef.current = Date.now() + 60000; setSisa(60); setFase("main"); baru(null); };
  useEffect(() => {
    if (fase !== "main") return;
    const t = setInterval(() => { const s = Math.max(0, (akhirRef.current - Date.now()) / 1000); setSisa(s); if (s <= 0) { clearInterval(t); setFase("akhir"); const rek = simpanSkor("kilat", skorRef.current, 60); catatHarian("main"); bunyi("menang"); tambahXP(Math.round(skorRef.current / 10)); if (rek && skorRef.current) toast("Rekor baru! 🎉", "ok"); } }, 100);
    return () => clearInterval(t);
  }, [fase]);
  const jawab = k => {
    if (fase !== "main" || !h) return;
    if (k === h.makhraj) { const c = combo + 1, tambah = 10 + Math.min(c - 1, 10) * 2; skorRef.current += tambah; setSkor(skorRef.current); setCombo(c); setBenar(b => b + 1); setEfek({ ok: 1, z: k, t: "+" + tambah, n: Date.now() }); getar(10); bunyi(c > 2 ? "combo" : "ok"); catatHarian("benar"); baru(h); }
    else { setCombo(0); akhirRef.current -= 3000; setEfek({ ok: 0, z: h.makhraj, t: "−3 detik", n: Date.now() }); getar([30, 40, 30]); bunyi("no"); }
  };
  const best = (skorTerbaik("kilat") || {}).best || 0;
  return html`<div class="tja tjk-g"><${Kepala} judul="Kilat Makhraj" sub=${fase === "main" ? `Kombo ×${combo}` : "60 detik"} kanan=${html`<${TombolBunyi} />`} />
    <div class="wrap">
      ${fase === "siap" ? html`<div class="tjk-awal"><span class="tjk-awal-ic">⚡</span><b>Siap?</b><p>Huruf muncul satu per satu. Ketuk tempat keluarnya secepat mungkin. Jawaban benar beruntun memberi kombo; salah mengurangi 3 detik.</p>
          <button type="button" class="bt-mulai" onClick=${mulai}><${Icon} n="right" s=${18} />Mulai</button></div>`
      : fase === "akhir" ? html`<div class="bl-hasil"><div class="bl-skor"><b>${skor}</b><span>poin</span></div><p class="bl-pesan">${benar} huruf benar · terbaik ${Math.max(best, skor)}</p>
          <button type="button" class="bt-mulai" onClick=${mulai}><${Icon} n="undo" s=${18} />Main lagi</button><button type="button" class="bl-kembali" onClick=${() => nav.back()}>Kembali</button></div>`
      : html`<div class="tjk-bar"><i style=${`transform:scaleX(${sisa / 60})`} class=${sisa < 10 ? "akhir" : ""}></i></div>
        <div class="tjk-info"><span><b>${Math.ceil(sisa)}</b> detik</span><span><b>${skor}</b> poin</span></div>
        <div class=${"tjk-kartu" + (efek && !efek.ok ? " goyang" : "")} key=${efek ? efek.n : 0}>
          <span class="tjk-huruf" dir="rtl" key=${h && h.id}>${h && h.ar}</span>
          <div class="tjk-peta"><${PetaMakhraj} aktif=${efek ? efek.z : null} kecil /></div>
          ${efek ? html`<b class=${"tjk-efek " + (efek.ok ? "ok" : "no")}>${efek.t}</b>` : null}</div>
        <div class="tjk-pilih">${ZONA.map(k => html`<button type="button" style=${`--w:${WARNA_MAKHRAJ[k]}`} onClick=${() => jawab(k)}><span dir="rtl">${MAKHRAJ[k][1]}</span><b>${MAKHRAJ[k][0]}</b></button>`)}</div>`}
    </div></div>`;
}
// Pasangkan huruf (permainan memori)
function Pasang() {
  const buat = () => { const pil = acak(HURUF.filter(h => h.id !== "h-haa")).slice(0, 6); return acak(pil.flatMap(h => [{ id: h.id, k: "ar", t: h.ar, h }, { id: h.id, k: "nm", t: namaPendek(h.nama), h }])).map((c, i) => ({ ...c, i })); };
  const [kartu, setKartu] = useState(buat), [buka, setBuka] = useState([]), [cocok, setCocok] = useState([]), [langkah, setLangkah] = useState(0), [mulai, setMulai] = useState(Date.now()), [akhir, setAkhir] = useState(null);
  const ketuk = c => {
    if (akhir || buka.length >= 2 || buka.includes(c.i) || cocok.includes(c.id)) return;
    if (c.k === "ar") ucap(c.t + "َ", 0.7, true); getar(8);
    const b = [...buka, c.i]; setBuka(b);
    if (b.length === 2) {
      setLangkah(n => n + 1); const [x, y] = b.map(i => kartu[i]);
      if (x.id === y.id && x.k !== y.k) setTimeout(() => { const cc = [...cocok, x.id]; setCocok(cc); setBuka([]); getar(15); bunyi("ok");
          if (cc.length === 6) { const ld = langkah + 1; setAkhir(Date.now()); tambahXP(40); catatHarian("main"); bunyi("menang"); if (simpanSkor("pasang", ld, 6, true)) toast("Rekor baru! 🎉", "ok"); } }, 350);
      else setTimeout(() => setBuka([]), 850);
    }
  };
  const ulang = () => { setKartu(buat()); setBuka([]); setCocok([]); setLangkah(0); setMulai(Date.now()); setAkhir(null); };
  return html`<div class="tja"><${Kepala} judul="Pasangkan Huruf" sub=${`${langkah} langkah · ${cocok.length}/6 pasangan`} />
    <div class="wrap">
      ${akhir ? html`<div class="bl-hasil"><div class="bl-skor"><b>${langkah}</b><span>langkah</span></div><p class="bl-pesan">Selesai dalam ${Math.round((akhir - mulai) / 1000)} detik. ${langkah <= 8 ? "Luar biasa!" : "Coba lebih sedikit langkah!"}</p>
          <button type="button" class="bt-mulai" onClick=${ulang}><${Icon} n="undo" s=${18} />Main lagi</button><button type="button" class="bl-kembali" onClick=${() => nav.back()}>Kembali</button></div>`
      : html`<p class="tjj-pet">Buka dua kartu. Pasangkan huruf Arab dengan nama latinnya.</p>
        <div class="tjpg">${kartu.map(c => { const t = buka.includes(c.i) || cocok.includes(c.id);
          return html`<button type="button" class=${"tjpg-k" + (t ? " buka" : "") + (cocok.includes(c.id) ? " cocok" : "")} onClick=${() => ketuk(c)} aria-label=${t ? c.t : "Kartu tertutup"}>
            <span class="tjpg-in"><span class="tjpg-bl">؟</span><span class=${"tjpg-dp " + c.k} style=${`--w:${WARNA_MAKHRAJ[c.h.makhraj]}`} dir=${c.k === "ar" ? "rtl" : "ltr"}>${c.t}</span></span></button>`; })}</div>`}
    </div></div>`;
}
