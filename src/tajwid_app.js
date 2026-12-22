// v6.88–6.90 Tajwid = "aplikasi dalam aplikasi". v6.90 (keputusan pengguna 15 Des 2026): isi seperti BUKU PELAJARAN tajwid —
// daftar isi bab bernomor, tiap bab dibaca seperti satu bab buku (pendahuluan, subbab bernomor: pengertian bahasa & istilah,
// huruf, cara membaca, contoh ayat, perhatian, latihan singkat, rangkuman, latihan bab). Permainan tanpa waktu/nyawa/bunyi,
// tanpa suara huruf dari HP (suara HP sering salah); suara hanya bacaan qari (everyayah).
// Layar: tajwid (tab Beranda · Pelajaran · Latihan · Saya), tajwidBab {id, fokus}, tajwidMateri {bab, i} (= bab, langsung ke subbab),
// tajwidUji, tajwidMain {g}. Kemajuan, poin, skor di HP saja (mq:tj-materi, mq:tj-bab, mq:tj-xp, mq:bt-skor:*).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Seg, Kerangka, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { HURUF, MAKHRAJ, WARNA_MAKHRAJ, TEMA, temaById } from "./buku_peta.js";
import { BAB, LABEL_HUKUM, KELOMPOK_HUKUM, materiDari, babById, rinci } from "./tajwid_kurikulum.js";
import { CONTOH } from "./tajwid_contoh.js";
import { SOAL } from "./tajwid_soal.js";
import { PetaMakhraj, diamkan, tambahXP, infoXP, namaLevel, POIN_LEVEL, simpanSkor, skorTerbaik, VideoDaftar, subHuruf, KREDIT_PETA } from "./tajwid_alat.js";
import { MenuBuku, RakPdf, Lanjutkan, PenandaDaftar, IsiTab, Kemajuan, TAB, PENGANTAR, sudah, namaPendek, normal, TemaBaris, bukaRujukan, daftarBuku } from "./buku_pdf.js";
import { kelompokAyat, putarContoh } from "./quran.js";
import { SURAH } from "./quran_meta.js";
import { daftarVideo, KartuV } from "./video.js";
import { PosisiMulut, gambarMateri, LatihRekam } from "./tajwid_gambar.js";
import { cariMateri, kataCari } from "./tajwid_cari.js";
import { KartuKitab, cariKitab, BarisFasal, muatKitab, unitBait, pasangPembukaTajwid } from "./kitab_baca.js";
import { LS, acak, getar, Kepala, useArab, AyatSorot, isiKata, catatHarian, harian, TARGET, targetTercapai, Pemburu, Sortir, Harakat, namaAyat } from "./tajwid_game.js";

// v8.43 dalil Jazariyah dibuka di e-book (bait demi bait) — cadangan: halaman PDF
pasangPembukaTajwid(id => nav.go("tajwidBab", { id }));
const noBait = t => { const m = /(\d+)/.exec(t || ""); return m ? +m[1] : null; };
function bukaDalil(bait, hal) { const no = noBait(bait), n = no != null ? unitBait("jazariyah", no) : null;
  if (n != null) return nav.go("kitabFasal", { k: "jazariyah", n, b: no });
  muatKitab().then(() => { const n2 = no != null ? unitBait("jazariyah", no) : null; n2 != null ? nav.go("kitabFasal", { k: "jazariyah", n: n2, b: no }) : hal ? bukaRujukan(["jazariyah", hal]) : null; }); }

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
const TABS = [["beranda", "Beranda", "home"], ["jalur", "Pelajaran", "bookopen"], ["iqra", "Iqra", "book"], ["main", "Latihan", "target"], ["saya", "Saya", "award"]]; // v8.45: Buku Iqra digabung ke Tajwid
const TAB_LAMA = { belajar: "beranda", buku: "jalur" };
function Sambut({ tutup }) {
  return html`<${Sheet} open=${true} title="Belajar Tajwid" onClose=${tutup}>
    <div class="tjsb">
      <p>Materi disusun seperti buku pelajaran tajwid, berurutan mengikuti Muqaddimah Al-Jazariyah.</p>
      <div class="tjsb-l">
        <span><i dir="rtl">١</i><b>Pelajaran</b><small>15 bab. Tiap subbab berisi pengertian, huruf, cara membaca, contoh ayat, dan kesalahan yang perlu dihindari.</small></span>
        <span><i dir="rtl">٢</i><b>Latihan</b><small>Soal dengan ayat asli: mencari hukum di ayat, mengelompokkan hukum, dan menghitung harakat. Tanpa batas waktu.</small></span>
        <span><i dir="rtl">٣</i><b>Kemajuan</b><small>Bab yang sudah dibaca, nilai latihan, dan target harian tersimpan di HP ini.</small></span>
      </div>
      <p class="small">Contoh bacaan memakai suara qari. Pelafalan huruf tetap dipelajari langsung dari guru (talaqqi).</p>
      <button type="button" class="bt-mulai" onClick=${tutup}>Mulai</button>
    </div></${Sheet}>`;
}
export function TajwidApp({ tab: tabAwal } = {}) {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const [tab, setTab0] = useState(() => { const v = tabAwal || LS.baca("mq:tja-tab", "beranda"); return TAB_LAMA[v] || (TABS.some(t => t[0] === v) ? v : "beranda"); });
  const [sambut, setSambut] = useState(() => !LS.baca("mq:tj-sambut", false));
  const setTab = t => { setTab0(t); LS.tulis("mq:tja-tab", t); try { window.scrollTo(0, 0); } catch (e) { } };
  useEffect(() => { muatKitab(); return () => diamkan(); }, []);
  const x = infoXP(), j = TABS.find(t => t[0] === tab);
  return html`<div class="tja">
    <${Kepala} judul=${tab === "beranda" ? "Tajwid" : tab === "iqra" ? "Buku Iqra" : j[1]} sub=${`${namaLevel(x.level)} · level ${x.level}${x.runtun > 1 ? ` · 🔥 ${x.runtun} hari` : ""}`} onPoin=${() => setTab("saya")} />
    <div class="tja-isi" key=${tab}>
      ${tab === "beranda" ? html`<${TabBeranda} tamu=${tamu} keTab=${setTab} />` : tab === "jalur" ? html`<${TabPelajaran} tamu=${tamu} />` : tab === "iqra" ? html`<${MenuBuku} menu="iqra" tanam />` : tab === "main" ? html`<${TabMain} />` : html`<${TabSaya} />`}
    </div>
    <nav class="tja-nav n5" role="tablist">${TABS.map(([id, t, ic]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${tab === id ? "on" : ""} onClick=${() => setTab(id)}>
      <${Icon} n=${ic} s=${22} w=${2.1} /><span>${t}</span></button>`)}</nav>
    ${sambut && tab !== "iqra" ? html`<${Sambut} tutup=${() => { LS.tulis("mq:tj-sambut", true); setSambut(false); }} />` : null}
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
  const materi = n ? cariMateri(q) : null, vs = n ? kataCari(q) : null, bait = n ? cariKitab("jazariyah", vs).slice(0, 6) : [];
  return html`<div class="wrap tjbr">
    <div class="tjbr-sapa"><b>${SAPA()}</b><small>${x.xp ? `${x.xp} poin terkumpul. Lanjutkan sedikit demi sedikit.` : "Mulai dari Bab 1, atau cari materi yang ingin dipelajari."}</small></div>
    <label class="bt-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Cari materi: ikhfa', qalqalah, mad …" />
      ${q ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label>
    ${materi ? html`${materi.length + bait.length ? html`${materi.length ? html`<p class="bt-label">Pelajaran</p>` : null}<div class="bt-kartu">${materi.map(z => html`<button type="button" class="bt-baris" onClick=${() => nav.go("tajwidMateri", { bab: z.b.id, i: z.i })}>
        <span class="bt-no kecil" style=${`--w:${z.b.warna}`}>${BAB.indexOf(z.b) + 1}</span><span class="bt-tx"><b>${z.m.judul}</b><small>${z.b.judul}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>
      ${bait.length ? html`<p class="bt-label">Di kitab Muqaddimah Al-Jazariyah</p><div class="bt-kartu">${bait.map(o => html`<${BarisFasal} k="jazariyah" o=${o} vs=${vs} />`)}</div>` : null}`
      : html`<p class="bt-pet">Tidak ditemukan. Coba kata lain, mis. "idgham", "dengung", atau "huruf tebal".</p>`}` : html`
    <${KartuLanjut} />
    <${KartuKitab} k="jazariyah" />
    <${TargetHarian} />
    <p class="bt-label">Latihan</p>
    <div class="tjbr-main">${PERMAINAN.slice(0, 3).map(p => html`<button type="button" style=${`--w:${p.warna}`} onClick=${p.buka}><span dir="rtl">${p.ic}</span><b>${p.judul}</b><small>${p.tingkat}</small></button>`)}</div>
    <p class="bt-label">Peta makhraj</p>
    <${PetaInteraktif} />
    <div class="tjbr-pintas">
      <button type="button" onClick=${() => keTab("jalur")}><span class="ic"><svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span><b>Daftar isi</b><small>15 bab tajwid</small></button>
      <button type="button" onClick=${() => tamu ? toast("Buku PDF khusus akun pondok.", "info") : (LS.tulis("mq:tjp-seg", "buku"), keTab("jalur"))}><span class="ic"><svg viewBox="0 0 24 24"><path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span><b>Buku tajwid</b><small>${tamu ? "Khusus akun pondok" : "Kitab & slide asli"}</small></button>
    </div>`}
  </div>`;
}

// ---------- Tab Pelajaran: jalur bab · huruf & topik · buku ----------
function TabPelajaran({ tamu }) {
  const SEG = [["bab", "Daftar isi"], ["topik", "Per huruf"], ["buku", "Buku"]];
  const [seg, setSeg0] = useState(() => { const v = LS.baca("mq:tjp-seg", "bab"); return SEG.some(s => s[0] === v) ? v : "bab"; });
  const setSeg = v => { setSeg0(v); LS.tulis("mq:tjp-seg", v); };
  return html`<div>
    <div class="wrap tjp-seg"><${Seg} items=${SEG} value=${seg} onChange=${setSeg} /></div>
    ${seg === "bab" ? html`<${TabJalur} />` : seg === "topik" ? html`<${TabTopik} tamu=${tamu} />` : html`<${TabBuku} tamu=${tamu} />`}
  </div>`;
}

// ---------- Daftar isi (seperti buku pelajaran) ----------
function TabJalur() {
  const lanjut = babBerikut();
  return html`<div class="wrap tjdi">
    <p class="tjj-pet">Susunan bab mengikuti kitab Muqaddimah Al-Jazariyah karya Imam Ibnul Jazari. Baca berurutan dari Bab 1, atau buka bab mana saja.</p>
    <${KartuKitab} k="jazariyah" />
    <p class="bt-label">Pelajaran tajwid (15 bab)</p>
    ${BAB.map((b, i) => { const st = statusBab(b), kini = lanjut && lanjut.b && lanjut.b.id === b.id;
      return html`<div key=${b.id} class=${"tjdi-bab" + (st.selesai ? " selesai" : "") + (kini ? " kini" : "")} style=${`--w:${b.warna}`}>
        <button type="button" class="tjdi-h" onClick=${() => nav.go("tajwidBab", { id: b.id })}>
          <span class="tjdi-no"><small>Bab</small><b>${i + 1}</b></span>
          <span class="tjdi-t"><b>${b.judul}</b><span dir="rtl">${b.ar}</span><i>${st.selesai ? "Selesai ✓" : kini ? (st.mulai ? "Sedang dipelajari" : "Mulai di sini") : `${st.n} subbab`}${st.lulus ? " · latihan lulus" : ""}</i></span>
          <${Icon} n="right" s=${18} c="#9AB0A5" /></button>
        <ol class="tjdi-sub">${b.materi.map((m, j) => html`<li><button type="button" onClick=${() => nav.go("tajwidBab", { id: b.id, fokus: j })}>
          <span class="tjdi-sn">${i + 1}.${j + 1}</span><span>${m.judul}</span>${sudahMateri(b.id, m.id) ? html`<${Icon} n="check" s=${14} w=${3} c="#0E9F7E" />` : null}</button></li>`)}
          <li><button type="button" class="uji" onClick=${() => nav.go("tajwidUji", { bab: b.id })}><span class="tjdi-sn"><${Icon} n="award" s=${14} /></span><span>Latihan Bab ${i + 1}</span>${st.lulus ? html`<${Icon} n="check" s=${14} w=${3} c="#0E9F7E" />` : null}</button></li></ol>
      </div>`; })}
  </div>`;
}

// ---------- Bab: dibaca seperti satu bab buku pelajaran ----------
const AR_HURUF = new Map(HURUF.map(h => [h.ar, h]));
function DaftarContoh({ id }) {
  const siap = useArab(), l = CONTOH[id] || [], [k, setK] = useState(0), [latih, setLatih] = useState(null);
  if (!l.length) return null;
  const tampil = [0, 1, 2].map(j => l[(k * 3 + j) % l.length]).filter((c, j, a) => a.indexOf(c) === j);
  return html`<div class="tjbk-box contoh"><p class="tjbk-bl">Contoh dalam Al-Qur'an</p>
    ${tampil.map((c, j) => { const kunci = c[0] + ":" + c[1]; return html`<div class="tjbk-ct">${siap ? html`<${AyatSorot} c=${c} kecil />` : html`<${Kerangka} n=${1} jenis="teks" />`}
      <div class="tjbk-ct-k"><small>QS. ${namaAyat(c[0], c[1])}</small><button type="button" onClick=${() => putarContoh(c[0], c[1])}><${Icon} n="volume" s=${15} />Dengarkan</button>
        <button type="button" class=${"praktik" + (latih === kunci ? " on" : "")} onClick=${() => setLatih(latih === kunci ? null : kunci)}><${Icon} n="mic" s=${15} />Praktik</button></div>
      ${latih === kunci ? html`<${LatihRekam} s=${c[0]} a=${c[1]} putar=${putarContoh} />` : null}</div>`; })}
    ${l.length > 3 ? html`<button type="button" class="tjbk-lain" onClick=${() => setK(k + 1)}><${Icon} n="repeat" s=${15} />Contoh lain</button>` : null}
  </div>`;
}
function Subbab({ b, m, i, no, tamu }) {
  const r = rinci(b.id, m.id), gm = gambarMateri(b.id, m.id), tm = m.tema && temaById(m.tema), ref = useRef(null), [coba, setCoba] = useState(false), bank = m.contoh ? contohBank(m.contoh) : [];
  useEffect(() => { // ditandai dipelajari setelah akhir subbab terlihat
    const el = ref.current; if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tandaiMateri(b.id, m.id); io.disconnect(); } }, { threshold: 1 });
    io.observe(el); return () => io.disconnect();
  }, [b.id, m.id]);
  const hurufTopik = h => { const hh = AR_HURUF.get(h); return hh && !tamu ? () => nav.go("bukuTopik", { id: hh.id }) : null; };
  return html`<section class="tjbk-sub" id=${"sb-" + i}>
    <h3><span>${no}.${i + 1}</span>${m.judul}</h3>
    ${m.ar ? html`<p class="tjbk-ar" dir="rtl">${m.ar}</p>` : null}
    <div class="tjbk-box def"><p class="tjbk-bl">Pengertian</p>
      ${r.bahasa ? html`<p><b>Bahasa:</b> ${r.bahasa}</p>` : null}
      <p>${r.bahasa ? html`<b>Istilah:</b> ` : null}${m.inti}</p></div>
    ${gm ? html`<${PosisiMulut} t=${gm.t} d=${gm.d} cat=${gm.cat} judul=${m.anim === "peta" ? "Gambar letak makhraj" : "Posisi mulut & lidah"} />`
      : m.anim === "peta" ? html`<div class="tjbk-peta"><${PetaMakhraj} aktif=${m.makhraj} /><small>${KREDIT_PETA}</small></div>` : null}
    ${m.anim === "rumus" && m.rumus ? html`<${Rumus} r=${m.rumus} />` : null}
    ${m.anim === "pantul" ? html`<${Pantul} h="قْ" />` : null}
    ${m.anim === "dengung" ? html`<${Dengung} />` : null}
    ${m.ketukan ? html`<${Ketukan} n=${m.ketukan} />` : null}
    ${m.huruf ? html`<div class="tjbk-box"><p class="tjbk-bl">Hurufnya (${[...m.huruf].length})</p><div class="tjbk-hr" dir="rtl">${[...m.huruf].map(h => { const hh = AR_HURUF.get(h), go = hurufTopik(h);
        return html`<button type="button" disabled=${!go} style=${hh ? `--w:${WARNA_MAKHRAJ[hh.makhraj]}` : ""} onClick=${go}>${h}</button>`; })}</div></div>` : null}
    ${m.poin && m.poin.length ? html`<div class="tjbk-box"><p class="tjbk-bl">Penjelasan</p><ul>${m.poin.map(p => html`<li>${p}</li>`)}</ul></div>` : null}
    ${r.cara ? html`<div class="tjbk-box cara"><p class="tjbk-bl">Cara membaca</p><ol>${r.cara.map(p => html`<li>${p}</li>`)}</ol></div>` : null}
    ${m.contoh ? html`<${DaftarContoh} id=${m.contoh} />` : null}
    ${r.awas ? html`<div class="tjbk-box awas"><p class="tjbk-bl">Perhatikan — kesalahan yang sering terjadi</p><ul>${r.awas.map(p => html`<li>${p}</li>`)}</ul></div>` : null}
    ${m.lihat === "quranTajwid" ? html`<button type="button" class="tjb-dalil" onClick=${() => nav.go("quranTajwid")}><${Icon} n="quran" s=${20} /><span class="bt-tx"><b>Lihat tanda waqaf di mushaf</b><small>Panduan tajwid Al-Qur'an · tab Waqaf</small></span><${Icon} n="right" s=${16} /></button>` : null}
    <div class="tjbk-kaki">
      ${m.bait && noBait(m.bait) ? html`<button type="button" onClick=${() => bukaDalil(m.bait, b.hal)}><${Icon} n="book" s=${15} />Dalil: ${m.bait}</button>` : null}
      ${tm && !tamu ? html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: tm.id })}><${Icon} n="bookopen" s=${15} />Baca di buku</button>` : null}
      ${bank.length ? html`<button type="button" class=${coba ? "on" : ""} onClick=${() => setCoba(!coba)}><${Icon} n="target" s=${15} />Latihan singkat</button>` : null}</div>
    ${coba ? html`<${CobaTemukan} bank=${bank} judul=${m.judul} />` : null}
    ${m.tema ? html`<${VideoDaftar} tema=${m.tema} />` : null}
    <${VideoSubbab} b=${b.id} m=${m} />
    <i class="tjbk-akhir" ref=${ref}></i>
  </section>`;
}

// v8.34 Video praktik per bab: dari kategori Video Islami "Tajwid & Tahsin" (channel tajwid), dicocokkan dengan judul video
const KATA_VIDEO = { pengantar: /tajwid|tahsin|cara membaca|belajar (membaca|baca)/i, makhraj: /makhraj|makharij|pelafalan huruf|huruf hijaiyah/i, sifat: /sifat(ul)? huruf/i,
  tafkhim: /tafkhim|tarqiq|tebal|tipis|\bra\b|huruf ra/i, "idgham-huruf": /idgham|idgam|mutamatsilain|mutajanisain|mutaqaribain/i, dhad: /dhad|dlad|zha|dho/i,
  ghunnah: /ghunnah|gunnah|musyaddadah|tasydid/i, mim: /mim (mati|sukun)|syafawi|mimi/i, nun: /nun (mati|sukun)|tanwin|izhar|idzhar|ikhfa|iqlab|idgham/i,
  "alif-lam": /alif lam|qamariyah|syamsiyah/i, mad: /\bmad\b|panjang pendek|harakat/i, waqaf: /waqaf|wakaf|ibtida|berhenti/i, maqthu: /maqthu|maushul/i, ta: /ta'? marbuthah|ta'? ta'?nits|ha'?\s?ta'?nits/i, hamzah: /hamzah|washal/i };
// v8.37 video guru tajwid per subbab: judul video memuat nama hukum/huruf subbab itu (maks. 4, beragam channel dulu)
const KATA_MATERI = { jauf: /jauf|huruf mad/i, halq: /halq|tenggorokan|huruf (ain|'ain|ha|kha|ghain|hamzah)|ع|ح|غ|خ/i, lisan: /lisan|lidah|huruf (qaf|kaf|jim|syin|dhad|dlod|lam|nun|ra|tha|dal|ta|shad|sin|zay|tsa|dzal|zha)/i,
  syafatain: /syafatain|bibir|huruf (fa|ba|mim|wau|waw)/i, khaisyum: /khaisyum|ghunnah|dengung/i, jahr: /jahr|hams/i, syiddah: /syiddah|rakhawah|tawassuth/i, istila: /isti'?la|istifal/i,
  ithbaq: /ithbaq|infitah/i, "qalqalah-sughra": /qalqalah|qolqolah/i, "qalqalah-kubra": /qalqalah|qolqolah/i, "ra-tebal": /\bra\b|huruf ra|tafkhim/i, "ra-tipis": /\bra\b|huruf ra|tarqiq/i,
  "jalalah-tebal": /lafa[dz]h? (allah|jalalah)/i, "jalalah-tipis": /lafa[dz]h? (allah|jalalah)/i, mutamatsilain: /mutamatsilain|mitslain|mutamas/i, mutajanisain: /mutajanisain/i, mutaqaribain: /mutaqaribain/i,
  beda: /dhad|dlod|zha|dho|ض|ظ/i, ghunnah: /ghunnah|gunnah|musyaddad/i, "ikhfa-syafawi": /ikhfa'?\s?syafawi/i, "idgham-mimi": /idgh?a?m (mimi|mitsl)/i, "izhar-syafawi": /i[dz]h?har syafawi/i,
  "izhar-halqi": /i[dz]h?har( halqi)?/i, "idgham-bighunnah": /idgh?[ao]m bi ?gh?unnah/i, "idgham-bilaghunnah": /idgh?[ao]m bila ?gh?unnah/i, iqlab: /iqlab/i, ikhfa: /ikhfa'?( haqiqi)?\b/i,
  "lam-qamariyah": /qamariyah|qomariyah/i, "lam-syamsiyah": /syamsiyah/i, "mad-thabii": /mad (thabi|asli)/i, "mad-wajib": /mad wajib/i, "mad-jaiz": /mad jaiz/i, "mad-lazim": /mad lazim/i,
  "mad-aridh": /mad 'ari?dh?|aridh/i, "mad-lin": /mad lin/i, "mad-iwadh": /mad 'iwadh|iwadh/i, "shilah-qashirah": /shilah|silah/i, "shilah-thawilah": /shilah|silah/i, cara: /waqaf|wakaf/i, tanda: /tanda waqaf|waqaf/i,
  ibtida: /ibtida/i, maqthu: /maqthu|maushul/i, "ta-marbuthah": /ta'? marbuthah/i, "ta-maftuhah": /ta'? maftuhah/i, "hamzah-washal": /hamzah washal|washal/i, lahn: /lahn|kesalahan membaca/i };
function VideoSubbab({ m }) {
  const re = KATA_MATERI[m.id]; if (!re) return null;
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)), dipakai = new Set(), hasil = [];
  for (const v of l) if (!dipakai.has(v.s) && hasil.length < 4) { dipakai.add(v.s); hasil.push(v); }
  for (const v of l) if (hasil.length < 4 && !hasil.includes(v)) hasil.push(v);
  if (!hasil.length) return null;
  return html`<div class="tjbk-box vid"><p class="tjbk-bl">Belajar langsung dari guru tajwid</p><div class="vd-rak">${hasil.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div></div>`;
}
function VideoPraktik({ id }) {
  const re = KATA_VIDEO[id]; if (!re) return null;
  const l = daftarVideo().filter(v => v.k === "tajwid" && re.test(v.j)).slice(0, 6);
  if (!l.length) return null;
  return html`<div class="tjbk-box"><p class="tjbk-bl">Video praktik</p><div class="vd-rak">${l.map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
    <p class="small muted" style="margin:6px 0 0">Dari channel tajwid di Video Islami. Bacaan tetap dibimbing ustadz (talaqqi).</p></div>`;
}
export function TajwidBab({ id, fokus }) {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu";
  const b = babById(id);
  useEffect(() => { if (b) LS.tulis("mq:tj-akhir", { b: b.id, m: (b.materi[fokus || 0] || b.materi[0]).id }); }, [id]);
  useEffect(() => { // buka langsung di subbab yang dipilih
    if (fokus == null) { try { window.scrollTo(0, 0); } catch (e) { } return; }
    const t = setTimeout(() => { const el = document.getElementById("sb-" + fokus); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76); }, 60);
    return () => clearTimeout(t);
  }, [id, fokus]);
  useEffect(() => () => diamkan(), []);
  if (!b) return html`<div class="tja"><${Kepala} judul="Bab" /><div class="wrap"><p>Bab tidak ditemukan.</p></div></div>`;
  const no = BAB.indexOf(b) + 1, st = statusBab(b), r = hasilBab()[b.id], seb = BAB[no - 2], ses = BAB[no];
  return html`<div class="tja"><${Kepala} judul=${`Bab ${no}`} sub=${b.judul} />
    <div class="wrap tjbk" key=${b.id}>
      <header class="tjbk-sampul" style=${`--w:${b.warna}`}><small>Bab ${no}</small><b>${b.judul}</b><span dir="rtl">${b.ar}</span></header>
      <div class="tjbk-box pend"><p class="tjbk-bl">Pendahuluan</p><p>${b.ket}</p>
        <p>Setelah mempelajari bab ini, kamu dapat memahami dan mempraktikkan: ${b.materi.map(m => m.judul).join(", ")}.</p>
        ${b.hal ? html`<p class="tjbk-dalil">Pembahasan ini ada dalam Muqaddimah Al-Jazariyah, ${b.bait}. <button type="button" onClick=${() => bukaDalil(b.bait, b.hal)}>Baca baitnya</button></p>` : null}</div>
      <nav class="tjbk-isi"><p class="tjbk-bl">Isi bab</p>${b.materi.map((m, i) => html`<button type="button" onClick=${() => { const el = document.getElementById("sb-" + i); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: "smooth" }); }}>
        <span>${no}.${i + 1}</span>${m.judul}${sudahMateri(b.id, m.id) ? html`<${Icon} n="check" s=${14} w=${3} c="#0E9F7E" />` : null}</button>`)}</nav>
      ${b.materi.map((m, i) => html`<${Subbab} key=${m.id} b=${b} m=${m} i=${i} no=${no} tamu=${tamu} />`)}
      ${b.materi.length > 1 ? html`<div class="tjbk-box rangkum"><p class="tjbk-bl">Rangkuman Bab ${no}</p>
        <table><tbody>${b.materi.map(m => html`<tr><th>${m.judul}</th><td>${m.inti.split(/(?<=\.)\s/)[0]}</td></tr>`)}</tbody></table></div>` : null}
      <${VideoPraktik} id=${b.id} />
      <button type="button" class="tjb-uji" style=${`--w:${b.warna}`} onClick=${() => nav.go("tajwidUji", { bab: b.id })}>
        <span class="tjb-uji-ic"><${Icon} n="award" s=${24} /></span><span class="bt-tx"><b>Latihan Bab ${no}</b><small>${r ? `Nilai terbaik ${r.best}/${r.n}${lulusBab(b.id) ? " — lulus" : " — lulus bila ≥ 70%"}` : "Kerjakan soal-soal untuk menguji pemahaman bab ini."}</small></span><${Icon} n="right" s=${18} /></button>
      <div class="bt-antar">
        ${seb ? html`<button type="button" onClick=${() => nav.replace("tajwidBab", { id: seb.id })}><${Icon} n="left" s=${16} /><span><small>Bab ${no - 1}</small><b>${seb.judul}</b></span></button>` : html`<span></span>`}
        ${ses ? html`<button type="button" class="kn" onClick=${() => nav.replace("tajwidBab", { id: ses.id })}><span><small>Bab ${no + 1}</small><b>${ses.judul}</b></span><${Icon} n="right" s=${16} /></button>` : null}</div>
    </div></div>`;
}
export const TajwidMateri = ({ bab, i = 0 }) => html`<${TajwidBab} id=${bab} fokus=${i} />`;

// ---------- animasi kecil ----------
const Ketukan = ({ n }) => { const [a, b] = String(n).split("–").map(Number), maks = b || a;
  return html`<div class="tjk" style=${`--n:${maks}`} aria-label=${`Panjang ${n} harakat`}>${Array.from({ length: maks }, (_, i) => html`<i class=${i < a ? "wajib" : "boleh"} style=${`--i:${i}`}></i>`)}<b>${n} harakat</b></div>`; };
const Rumus = ({ r }) => html`<div class="tjr"><span class="tjr-a" dir="rtl">${r[0]}</span><i>+</i><span class="tjr-b" dir="rtl">${r[1]}</span><i>→</i><span class="tjr-c">${r[2]}</span></div>`;
const Dengung = () => html`<div class="tjd" aria-hidden="true"><svg viewBox="0 0 200 40"><path d="M0 20 Q12.5 4 25 20 T50 20 T75 20 T100 20 T125 20 T150 20 T175 20 T200 20 T225 20 T250 20" /></svg><b>dengung dari hidung</b></div>`;
const Pantul = ({ h }) => html`<div class="tjp2"><span dir="rtl">${h}</span><b>memantul</b></div>`;

// ---------- Latihan singkat di akhir subbab: ketuk kata di ayat ----------
function contohBank(id) { const a = (SOAL[id] || []).slice(0, 6); return a.length ? a : (CONTOH[id] || []); }
function CobaTemukan({ bank, judul }) {
  const siap = useArab(), [n, setN] = useState(0), [st, setSt] = useState({ salah: 0, ok: false, gi: -1 });
  const c = bank[n % bank.length], [s, a, rng] = c, target = new Set(rng.map(r => r[0])), buka = st.ok || st.salah >= 2;
  const ketuk = gi => { if (buka) return; if (target.has(gi)) { setSt({ ...st, ok: true, gi }); getar(12); catatHarian("benar"); } else { setSt({ ...st, salah: st.salah + 1, gi }); getar([30, 40, 30]); } };
  const g = siap ? kelompokAyat(s, a) : [];
  return html`<div class="tjct">
    <p class="tjct-t">Ketuk kata yang dibaca <b>${judul}</b>:</p>
    <div class=${"tjh-ayat" + (st.salah && !buka ? " goyang" : "")} key=${n + "-" + st.salah}>
      ${siap ? html`<div class="tjh-kata" dir="rtl">${g.map((w, gi) => html`<button type="button" class=${"tjh-k" + (buka && target.has(gi) ? " benar" : "") + (!st.ok && st.gi === gi ? " salah" : "")} onClick=${() => ketuk(gi)}>${buka ? isiKata(w, rng.filter(x => x[0] === gi)) : w}</button>`)}</div>` : html`<${Kerangka} n=${2} jenis="teks" />`}
      <small class="tjh-sumber">QS. ${namaAyat(s, a)}</small></div>
    ${st.ok || st.salah ? html`<div class=${"bl-umpan " + (st.ok ? "ok" : "no")}><b>${st.ok ? "Benar" : buka ? "Jawabannya ditandai hijau" : "Belum tepat, coba sekali lagi"}</b></div>` : null}
    <div class="tjc-b"><button type="button" onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${17} />Dengarkan qari</button>
      ${bank.length > 1 ? html`<button type="button" onClick=${() => { setN(n + 1); setSt({ salah: 0, ok: false, gi: -1 }); }}><${Icon} n="repeat" s=${16} />Ayat lain</button>` : null}</div>
  </div>`;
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
  const pilih = k => { if (jawab != null) return; setJawab(k); const ok = k === q.benar; getar(ok ? 12 : [30, 40, 30]); if (ok) { setSkor(x => x + 1); tambahXP(5); catatHarian("benar"); } };
  const lanjut = () => { const n = i + 1; setJawab(null); setI(n); if (n >= soal.length) simpan(skor, soal.length); };
  if (!soal.length) return html`<div class="tja"><${Kepala} judul=${judul} /><div class="wrap"><p class="small">Belum ada soal.</p></div></div>`;
  return html`<div class="tja bl"><${Kepala} judul=${judul} sub=${selesai ? "Hasil" : `Soal ${i + 1} dari ${soal.length}`} />
    <div class="wrap">${selesai ? html`<div class="bl-hasil">
        <div class="bl-skor"><b>${skor}</b><span>dari ${soal.length}</span></div>
        <p class="bl-pesan">${skor / soal.length >= 0.7 ? "Lulus. Lanjutkan ke bab berikutnya." : "Belum lulus (minimal 70%). Baca ulang babnya, lalu coba lagi."}</p>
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
  const [z, setZ] = useState("halq"), [sub, setSub] = useState(null), [diam, setDiam] = useState(false);
  useEffect(() => { if (diam) return; const t = setInterval(() => setZ(v => ZONA[(ZONA.indexOf(v) + 1) % ZONA.length]), 3200); return () => clearInterval(t); }, [diam]);
  const pilih = k => { setDiam(true); setZ(k); setSub(null); };
  const hs = z === "jauf" ? [{ ar: "ا", id: "h-alif" }, { ar: "و", id: "h-waw" }, { ar: "ي", id: "h-ya" }] : HURUF.filter(h => h.makhraj === z);
  const HALQ = [["halq1", "Pangkal (aqshal halq)", "ءه"], ["halq2", "Tengah (wasathul halq)", "عح"], ["halq3", "Ujung (adnal halq)", "غخ"]];
  const tamu = !nav.user || nav.user.kind === "tamu";
  const buka = id => tamu ? null : () => nav.go("bukuTopik", { id });
  return html`<div class="tjpi" style=${`--w:${WARNA_MAKHRAJ[z]}`}>
    <div class="tjpi-g"><${PetaMakhraj} aktif=${z} sub=${sub} onPilih=${pilih} /></div>
    <div class="tjpi-t"><small>Ketuk bagian gambar</small><b><span dir="rtl">${MAKHRAJ[z][1]}</span> ${MAKHRAJ[z][0]}</b><p>${MAKHRAJ[z][2]}</p>
      ${z === "halq" ? html`<div class="tjpi-sub">${HALQ.map(([k, t, h]) => html`<button type="button" class=${sub === k ? "on" : ""} onClick=${() => { setDiam(true); setSub(sub === k ? null : k); }}><span dir="rtl">${[...h].join(" ")}</span><small>${t}</small></button>`)}</div>`
        : html`<div class="tjpi-h" dir="rtl">${hs.map(h => html`<button type="button" disabled=${tamu} onClick=${buka(h.id)}>${h.ar}</button>`)}</div>`}</div>
    <div class="tjpi-z">${ZONA.map(k => html`<button type="button" class=${k === z ? "on" : ""} style=${`--w:${WARNA_MAKHRAJ[k]}`} onClick=${() => pilih(k)}>${MAKHRAJ[k][0].replace(/^A[ls]-|^Asy-/, "")}</button>`)}</div>
    <small class="tjpi-kredit">${KREDIT_PETA}</small>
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
  { id: "buru", judul: "Cari Hukum di Ayat", ket: "Ketuk kata di ayat yang dibaca dengan hukum tertentu.", ic: "أَيْنَ", warna: "#B6533F", tingkat: "Menengah", buka: () => nav.go("tajwidMain", { g: "buru" }), skor: "buru" },
  { id: "sortir", judul: "Kelompokkan Hukum", ket: "Bedakan hukum yang mirip: nun, mim, alif lam, qalqalah & ra', mad.", ic: "حُكْم", warna: "#0E7C66", tingkat: "Menengah", buka: () => nav.go("tajwidMain", { g: "sortir" }), skor: "sortir" },
  { id: "harakat", judul: "Berapa Harakat?", ket: "Tentukan panjang bacaan mad: 2, 4–5, atau 6.", ic: "مَدّ", warna: "#2E6FA3", tingkat: "Dasar", buka: () => nav.go("tajwidMain", { g: "harakat" }), skor: "harakat" },
  { id: "hukum", judul: "Kuis Hukum Bacaan", ket: "Hukum apa bagian ayat yang ditandai? Semua jenis hukum.", ic: "سُؤَال", warna: "#7553A8", tingkat: "Lanjut", buka: () => nav.go("tajwidMain", { g: "hukum" }), skor: "hukum" },
];
const DASAR = [
  { judul: "Tebak Makhraj", ic: "مَخْرَج", buka: () => nav.go("bukuLatihan", { mode: "makhraj" }), skor: "makhraj" },
  { judul: "Kenali Huruf", ic: "أ ب ت", buka: () => nav.go("bukuLatihan", { mode: "huruf" }), skor: "huruf" },
];
const teksSkor = (p, r) => r ? `Nilai terbaik ${r.best}/${r.n}` : "Belum dikerjakan";
function TabMain() {
  return html`<div class="wrap">
    <p class="tjj-pet">Latihan memakai ayat asli Al-Qur'an. Setiap latihan 10 soal, tanpa batas waktu.</p>
    <div class="tjl-list">${PERMAINAN.map(p => { const r = skorTerbaik(p.skor);
      return html`<button type="button" class="tjl" style=${`--w:${p.warna}`} onClick=${p.buka}>
        <span class="tjl-ic" dir="rtl">${p.ic}</span>
        <span class="tjl-t"><b>${p.judul}</b><small>${p.ket}</small><i><em>${p.tingkat}</em>${teksSkor(p, r)}</i></span>
        <${Icon} n="right" s=${18} c="#9AB0A5" /></button>`; })}</div>
    <p class="bt-label">Latihan dasar huruf</p>
    <div class="tjmn-dasar">${DASAR.map(d => { const r = skorTerbaik(d.skor); return html`<button type="button" onClick=${d.buka}><span dir="rtl">${d.ic}</span><b>${d.judul}</b><small>${r ? `${r.best}/10` : "10 soal"}</small></button>`; })}</div>
  </div>`;
}

// ---------- Tab Buku ----------
function TabBuku({ tamu }) {
  if (tamu) return html`<div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Buku PDF khusus akun pondok. Masuk dengan akun ustadz atau wali untuk membaca.</span></div></div>`;
  return html`<div class="wrap tja-buku"><${Lanjutkan} menu="tajwid" /><p class="bt-label">Buku tajwid</p><${RakPdf} menu="tajwid" /><${PenandaDaftar} menu="tajwid" />
    <p class="bt-catat">Buku ditampilkan dari aslinya. Sekali dibuka, halaman tersimpan di HP dan bisa dibaca tanpa internet.</p></div>`;
}

// ---------- Tab Saya ----------
const terbaik = k => (skorTerbaik(k) || {}).best || 0;
const LENCANA = [
  ["Langkah pertama", "Mempelajari subbab pertama", () => Object.keys(materiDibaca()).length > 0, "١"],
  ["Ahli makhraj", "Lulus latihan Bab Makharijul Huruf", () => lulusBab("makhraj"), "مخرج"],
  ["Hukum nun", "Lulus latihan Bab Nun Sukun & Tanwin", () => lulusBab("nun"), "ن"],
  ["Hukum mad", "Lulus latihan Bab Hukum Mad", () => lulusBab("mad"), "مد"],
  ["Teliti membaca", "Cari Hukum di Ayat 10/10", () => terbaik("buru") >= 10, "أين"],
  ["Tepat membedakan", "Kelompokkan Hukum 10/10", () => terbaik("sortir") >= 10, "حكم"],
  ["Istiqamah", "Belajar 7 hari berturut-turut", () => infoXP().runtun >= 7, "٧"],
  ["Khatam pelajaran", "Menyelesaikan semua bab", () => BAB.every(b => statusBab(b).selesai), "١٥"],
];
function TabSaya() {
  const x = infoXP(), totalMateri = BAB.reduce((s, b) => s + b.materi.length, 0), dibaca = Object.keys(materiDibaca()).length, lulus = BAB.filter(b => lulusBab(b.id)).length;
  return html`<div class="wrap">
    <div class="tjs-lv"><span class="tjs-bintang"><b>${x.level}</b><small>Level</small></span>
      <div class="bt-tx"><b>${namaLevel(x.level)}</b><small>${x.xp} poin · ${POIN_LEVEL - x.sisa} poin lagi ke level ${x.level + 1}</small>
        <i class="tjs-bar"><i style=${`transform:scaleX(${x.sisa / POIN_LEVEL})`}></i></i></div></div>
    <div class="tjs-angka"><span><b>${x.runtun || 0}</b><small>hari berturut-turut</small></span><span><b>${dibaca}/${totalMateri}</b><small>materi dibaca</small></span><span><b>${lulus}/${BAB.length}</b><small>bab lulus uji</small></span></div>
    <p class="bt-label">Lencana</p>
    <div class="tjs-lencana">${LENCANA.map(([j, k, f, ic]) => { const ok = f(); return html`<div class=${"tjs-l" + (ok ? " ok" : "")}><span dir="rtl" class="ar">${ic}</span><b>${j}</b><small>${k}</small></div>`; })}</div>
    <p class="bt-label">Nilai latihan</p>
    <div class="bt-kartu">${PERMAINAN.map(p => { const r = skorTerbaik(p.skor); return html`<button type="button" class="bt-baris" onClick=${p.buka}><span class="tjg-ic kecil" style=${`--w:${p.warna}`} dir="auto">${p.ic}</span>
      <span class="bt-tx"><b>${p.judul}</b><small>${r ? `${teksSkor(p, r)} · terakhir ${r.last}/${r.n}` : "Belum dikerjakan"}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>
    <p class="bt-catat">Poin, lencana, dan kemajuan tersimpan di HP ini saja.</p>
  </div>`;
}

// ---------- Permainan ----------
export function TajwidMain({ g }) {
  useApp();
  if (g === "buru") return html`<${Pemburu} />`;
  if (g === "sortir") return html`<${Sortir} />`;
  if (g === "harakat") return html`<${Harakat} />`;
  if (g === "hukum") return html`<${Kuis} judul="Kuis Hukum Bacaan" sub="Ayat asli — boleh didengarkan dulu" buat=${soalHukum}
    simpan=${(s, n) => { simpanSkor("hukum", s, n); catatHarian("main"); }} />`;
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
