// v8.59 Layar Tanya Kitab: bertanya bebas (ketik/bicara), dijawab AI dari kitab di aplikasi lengkap dengan rujukan & teks Arabnya.
// Layar: tanyaKitab {q, t}. Percakapan tetap berjalan walau layar ditinggal membuka kitab, disimpan di HP per akun (mq:tk-chat:<akun>).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Confirm } from "./ui.js";
import { toast, uid } from "./store.js";
import { Kepala } from "./tajwid_game.js";
import { useTemaKitab, TombolTema } from "./tema_kitab.js";
import { muatKitab, kitabSiap } from "./kitab_baca.js";
import { muatDzikir } from "./dzikir.js";
import { muatTerjemah, muatTafsir, pasangHuruf } from "./quran.js";
import { paket } from "./paket.js";
import { ngobrolAI, aiKitab, siapkanAI, sisaJatah, pakaiJatah } from "./ai.js";
import { TeksAI, teksPolos } from "./s_ai.js";
import { kirimUmpan, UmpanTurun } from "./s_pengetahuan.js";
import { susunBertahap, tanyaKitabAI, jawabLokal, buangRujukan, labelSumber } from "./tanya_kitab.js";
import { fmtTgl } from "./logic.js";

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const akun = () => (nav.user ? nav.user.kind + ":" + nav.user.id : "x");
const kunci = () => "mq:tk-chat:" + akun();
export const riwayatTanya = () => LS.baca(kunci(), []);
const simpanRiwayat = l => { l = l.slice(0, 20); while (l.length && !LS.tulis(kunci(), l)) l = l.slice(0, -1); if (!l.length) LS.tulis(kunci(), []); };
const luring = () => typeof navigator !== "undefined" && navigator.onLine === false;

// ---------- bank ilmu (disusun sekali per pembukaan aplikasi) ----------
let _bank = null, _janji = null;
export function siapkanBank() {
  if (_bank) return Promise.resolve(_bank);
  return (_janji = _janji || (async () => {
    const [, dzikir, terjemah] = await Promise.all([muatKitab(), muatDzikir().catch(() => null), muatTerjemah().catch(() => null)]);
    if (!kitabSiap("safinah")) throw new Error("Kitab belum bisa dimuat. Periksa internet lalu coba lagi.");
    const ix = await susunBertahap({ kitab: paket("kitab"), dzikir, terjemah });
    if (dzikir && terjemah) _bank = ix; // belum lengkap → disusun lagi lain kali
    return ix;
  })().finally(() => { _janji = null; }));
}

// ---------- percakapan (di luar layar, agar tidak putus saat membuka kitab) ----------
const C = { akun: "", id: null, msgs: [], sibuk: false, tahap: "", stop: false, ke: 0 };
const pendengar = new Set(); const segar = () => pendengar.forEach(f => f());
const cekAkun = () => { if (C.akun !== akun()) { C.ke++; Object.assign(C, { akun: akun(), id: null, msgs: [], sibuk: false, tahap: "", stop: false }); } };
function simpan() {
  const isi = C.msgs.filter(m => !m.alir); if (!C.id || !isi.length) return;
  simpanRiwayat([{ id: C.id, judul: (isi.find(m => m.r === "u") || {}).t || "Pertanyaan", ts: Date.now(), msgs: isi.slice(-24) }, ...riwayatTanya().filter(c => c.id !== C.id)]);
}
const baru = () => { C.stop = true; C.ke++; Object.assign(C, { id: null, msgs: [], sibuk: false, tahap: "" }); segar(); };
const bukaPercakapan = id => { const c = riwayatTanya().find(x => x.id === id); if (!c) return; C.stop = true; C.ke++; Object.assign(C, { id, msgs: c.msgs, sibuk: false, tahap: "" }); segar(); };
async function kirimTanya(teks) {
  const t = String(teks || "").trim().slice(0, 1200); if (!t || C.sibuk) return;
  cekAkun(); const giliran = ++C.ke, masih = () => giliran === C.ke;
  if (!C.id) C.id = uid("t");
  const lama = C.msgs.filter(m => !m.err).map(m => ({ r: m.r, t: m.t })), idA = uid("m"), pakaiAI = aiKitab() && !luring() && sisaJatah() > 0;
  Object.assign(C, { stop: false, sibuk: true, tahap: "Mencari di kitab…", msgs: [...C.msgs, { id: uid("m"), r: "u", t }, { id: idA, r: "a", t: "", alir: 1 }] }); segar();
  const isi = o => { C.msgs = C.msgs.map(m => (m.id === idA ? { ...m, ...o } : m)); segar(); };
  let hasil;
  try {
    const ix = await siapkanBank(); if (!masih()) return;
    let sebab = !aiKitab() ? "Jawaban AI belum tersedia di sini." : luring() ? "Sedang tanpa sinyal." : sisaJatah() <= 0 ? "Jatah jawaban AI hari ini sudah habis." : "";
    if (pakaiAI) {
      try {
        C.tahap = "Membaca kitab…"; segar();
        const h = await tanyaKitabAI({ ix, tanya: t, riwayat: lama, ngobrol: ngobrolAI, muatTafsir, berhenti: () => C.stop || !masih(), onTahap: s => { if (masih()) { C.tahap = s; segar(); } }, onTeks: s => { if (masih()) isi({ t: s }); } });
        if (!masih()) return;
        if (C.stop) hasil = { ...h, t: h.t || "_Jawaban dihentikan._", status: h.t ? h.status : "henti", henti: 1 };
        else if (h.t) hasil = h; else throw new Error("kosong");
        pakaiJatah();
      } catch (e) { if (!masih()) return; if (C.stop) hasil = { t: "_Jawaban dihentikan._", status: "henti", sumber: [], lanjut: [], henti: 1 }; else sebab = "Jawaban AI sedang terganggu."; }
    }
    if (!hasil) hasil = { ...jawabLokal(ix, t), sebab };
  } catch (e) { if (!masih()) return; hasil = { t: (e && e.message) || "Kitab belum bisa dibuka. Coba lagi.", err: 1, sumber: [], lanjut: [] }; }
  C.sibuk = false; C.tahap = ""; isi({ ...hasil, alir: undefined }); simpan();
}
export const tanyakan = q => nav.go("tanyaKitab", q ? { q, t: Date.now() } : {});
let _ditanya = 0;

// ---------- tampilan ----------
const CONTOH = [["Fiqih", "Sudah wudhu lalu salaman dengan sepupu lawan jenis, apakah wudhunya batal?"], ["Sholat", "Saya lupa sudah tiga atau empat rakaat. Apa yang harus dilakukan?"], ["Belajar", "Kenapa hafalan mudah hilang, dan bagaimana menguatkannya?"],
  ["Muamalah", "Menemukan uang di jalan, boleh dipakai atau tidak?"], ["Tajwid", "Apa bedanya ikhfa' dan idgham? Beri cara membacanya."], ["Hati", "Sudah taubat tetapi mengulangi dosa yang sama. Apakah taubatnya diterima?"]];
export const CONTOH_TANYA = CONTOH.map(x => x[1]);
const STATUS = { langsung: ["check", "Dibahas di kitab"], penerapan: ["bookopen", "Penerapan dari kaidah kitab"], "tidak-ada": ["info", "Belum dibahas di kitab aplikasi"], "tanpa-rujukan": ["info", "Tanpa rujukan kitab, pastikan ke ustadz"], kutipan: ["book", "Kutipan kitab terdekat"] };
const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
const bukaSumber = s => nav.go(s.buka[0], s.buka[1]);
const teksBagi = (tanya, m) => `${tanya}\n\n${teksPolos(buangRujukan(m.t))}${m.sumber.length ? "\n\nRujukan:\n" + m.sumber.map((s, i) => `${i + 1}. ${labelSumber(s)}`).join("\n") : ""}\n\nTanya Kitab, MuawanahQu`;
async function salin(t) { try { await navigator.clipboard.writeText(t); toast("Jawaban disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } }
async function bagi(t) { try { if (navigator.share) return await navigator.share({ text: t }); } catch (e) { if (e && e.name === "AbortError") return; } salin(t); }

function IsiSumber({ s, penuh }) {
  return html`${s.ar ? html`<p class="tk-ar" dir="rtl">${s.ar}</p>` : null}${s.latin ? html`<p class="tk-latin">${s.latin}</p>` : null}
    ${penuh || s.arti || s.jn === "doa" ? html`<p class=${"tk-tr" + (penuh ? "" : " pendek")}>${s.arti || s.tr}</p>` : html`<p class="tk-tr pendek">${s.tr}</p>`}`;
}
function Jawaban({ m, tanya, akhir, onUmpan, onRujuk }) {
  if (m.err) return html`<div class="tk-j galat"><p>${m.t}</p><button type="button" class="fq-btn2" onClick=${() => { C.msgs = C.msgs.slice(0, -2); kirimTanya(tanya); }}>Coba lagi</button></div>`;
  const st = STATUS[m.lokal && m.status !== "tidak-ada" ? "kutipan" : m.status], utama = (m.sumber || []).find(s => s.ar), rujuk = n => (m.sumber || [])[n - 1] ? html`<button type="button" class="tk-no" aria-label=${"Rujukan " + n + ": " + labelSumber(m.sumber[n - 1])} onClick=${() => onRujuk(m.sumber[n - 1])}>${n}</button>` : m.alir ? html`<span class="tk-no">${n}</span>` : null;
  const lewat = m.status === "tidak-ada" || m.status === "umum" || m.henti;
  return html`<article class="tk-j" aria-busy=${!!m.alir}>
    ${!m.alir && st ? html`<p class=${"tk-st s-" + m.status}><${Icon} n=${st[0]} s=${14} w=${2.4} />${st[1]}</p>` : null}
    ${m.lokal ? html`<p class="tk-lokal">${m.sebab} Ini kutipan yang paling dekat, belum dirangkum. Cocokkan dengan kitabnya.</p>` : null}
    <${TeksAI} t=${m.t} rujuk=${rujuk} />
    ${m.alir ? null : html`
      ${utama && !lewat ? html`<section class="tk-kitab"><header><b>Teks kitabnya</b><small>${labelSumber(utama)}</small></header><${IsiSumber} s=${utama} />
        <button type="button" class="tk-buka" onClick=${() => bukaSumber(utama)}><${Icon} n="bookopen" s=${16} />${utama.jn === "masalah" ? "Baca pembahasannya" : utama.jn === "quran" ? "Baca tafsirnya" : utama.jn === "doa" ? "Buka doanya" : "Baca di kitab"}</button></section>` : null}
      ${(m.sumber || []).length ? html`<div class="tk-ruj"><b>Rujukan</b><ol>${m.sumber.map((s, i) => html`<li><button type="button" onClick=${() => onRujuk(s)}><span class="tk-no" aria-hidden="true">${i + 1}</span><span><b>${s.sb}</b><small>${s.jd}</small></span><${Icon} n="right" s=${15} /></button></li>`)}</ol></div>` : null}
      <div class="tk-aksi"><button type="button" onClick=${() => salin(teksBagi(tanya, m))}><${Icon} n="copy" s=${16} />Salin</button><button type="button" onClick=${() => bagi(teksBagi(tanya, m))}><${Icon} n="share" s=${16} />Bagikan</button>
        ${m.lokal || m.henti ? null : html`<span class="tk-um"><button type="button" class=${m.umpan === "naik" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban membantu" onClick=${() => onUmpan(m, "naik")}><${Icon} n="jempol" s=${17} /></button><button type="button" class=${m.umpan === "turun" ? "on" : ""} disabled=${!!m.umpan} aria-label="Jawaban kurang tepat" onClick=${() => onUmpan(m, "turun")}><${Icon} n="jempolTurun" s=${17} /></button></span>`}</div>
      ${akhir && (m.lanjut || []).length ? html`<div class="tk-lanjut"><b>Lanjut bertanya</b>${m.lanjut.map(q => html`<button type="button" onClick=${() => kirimTanya(q)}><span>${q}</span><${Icon} n="right" s=${15} /></button>`)}</div>` : null}`}
  </article>`;
}
function LembarRiwayat({ tutup }) {
  const [, ulang] = useState(0), [hapus, setHapus] = useState(null), l = riwayatTanya();
  const lakukan = () => { simpanRiwayat(hapus === "semua" ? [] : l.filter(c => c.id !== hapus)); if (hapus === "semua" || hapus === C.id) baru(); setHapus(null); ulang(x => x + 1); };
  return html`<${Sheet} open title="Pertanyaan saya" onClose=${tutup}>
    ${l.length ? html`<div class="tk-riw">${l.map(c => html`<div><button type="button" class=${c.id === C.id ? "on" : ""} onClick=${() => { bukaPercakapan(c.id); tutup(); }}><b>${c.judul}</b><small>${fmtTgl(new Date(c.ts + 7 * 36e5).toISOString().slice(0, 10))}</small></button>
      <button type="button" class="tk-hapus" aria-label=${"Hapus: " + c.judul} onClick=${() => setHapus(c.id)}><${Icon} n="trash" s=${17} /></button></div>`)}</div>
      <button type="button" class="fq-btn2" onClick=${() => setHapus("semua")}>Hapus semua</button>` : html`<p class="fq-kosong">Pertanyaan Anda akan tersimpan di sini, hanya di HP ini.</p>`}
    ${hapus ? html`<${Confirm} open title="Hapus pertanyaan?" text="Pertanyaan dan jawabannya dihapus dari HP ini." onYes=${lakukan} onNo=${() => setHapus(null)} />` : null}</${Sheet}>`;
}
export function TanyaKitab({ q: q0, t: t0 } = {}) {
  useApp(); useTemaKitab(); cekAkun();
  const [, gambar] = useState(0), [q, setQ] = useState(""), [riw, setRiw] = useState(false), [ruj, setRuj] = useState(null), [turun, setTurun] = useState(null), [dengar, setDengar] = useState(false);
  const inp = useRef(null), rec = useRef(null), akhirU = useRef(null), nU = C.msgs.filter(m => m.r === "u").length, awalU = useRef(nU);
  const tamu = !nav.user || nav.user.kind === "tamu", ai = aiKitab(), sisa = sisaJatah();
  useEffect(() => { const f = () => gambar(x => x + 1); pendengar.add(f); pasangHuruf(); if (!tamu) { if (ai) siapkanAI(); siapkanBank().catch(() => { }); }
    return () => { pendengar.delete(f); if (rec.current) try { rec.current.stop(); } catch (e) { } }; }, []);
  useEffect(() => { if (q0 && t0 && t0 !== _ditanya && !tamu) { _ditanya = t0; baru(); kirimTanya(q0); } }, [t0]);
  // pertanyaan baru naik ke atas layar, jawaban terbaca dari awal (layar tidak mengejar teks yang mengalir)
  useEffect(() => { if (nU > awalU.current && akhirU.current) akhirU.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); awalU.current = nU; }, [nU]);
  useEffect(() => { const el = inp.current; if (el) { el.style.height = "auto"; el.style.height = Math.min(132, el.scrollHeight) + "px"; } }, [q]);
  const kirim = () => { const t = q.trim(); if (!t || C.sibuk) return; if (dengar && rec.current) try { rec.current.stop(); } catch (e) { } setQ(""); if (inp.current && matchMedia("(pointer:coarse)").matches) inp.current.blur(); kirimTanya(t); };
  const mic = () => { if (dengar && rec.current) { try { rec.current.stop(); } catch (e) { } return; }
    const r = new SR(); rec.current = r; r.lang = "id-ID"; r.interimResults = true; const d = q ? q.trim() + " " : "";
    r.onresult = e => setQ(d + [...e.results].map(x => x[0].transcript).join("")); r.onerror = e => { if (e.error !== "aborted" && e.error !== "no-speech") toast("Mikrofon tidak bisa dipakai.", "err"); }; r.onend = () => setDengar(false);
    try { r.start(); setDengar(true); } catch (e) { toast("Mikrofon tidak bisa dipakai.", "err"); } };
  const tandai = (m, n) => { C.msgs = C.msgs.map(x => (x.id === m.id ? { ...x, umpan: n } : x)); simpan(); segar(); };
  const tanyaUntuk = i => { for (let j = i - 1; j >= 0; j--) if (C.msgs[j].r === "u") return C.msgs[j].t; return ""; };
  const lapor = (m, o) => Promise.resolve(kirimUmpan({ tanya: "[Tanya Kitab] " + tanyaUntuk(C.msgs.findIndex(x => x.id === m.id)), jawab: buangRujukan(m.t), ...o })).catch(() => { });
  const umpan = (m, n) => { if (n === "turun") return setTurun(m); tandai(m, "naik"); lapor(m, { nilai: "naik" }); toast("Terima kasih atas masukannya"); };
  if (tamu) return html`<div class="tja fq tk"><${Kepala} judul="Tanya Kitab" kanan=${html`<${TombolTema} />`} /><div class="wrap"><div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Tanya Kitab khusus akun pondok. Masuk dengan akun ustadz atau wali.</span></div></div></div>`;
  const kosong = !C.msgs.length, kanan = html`<span class="fq-kp"><${TombolTema} kelas="sempit" /><button type="button" class="tja-ib kecil" aria-label="Pertanyaan saya" onClick=${() => setRiw(true)}><${Icon} n="clock" s=${19} /></button>
    ${kosong ? null : html`<button type="button" class="tja-ib kecil" aria-label="Pertanyaan baru" onClick=${baru}><${Icon} n="newchat" s=${19} /></button>`}</span>`;
  const iu = C.msgs.map(m => m.r).lastIndexOf("u");
  return html`<div class="tja fq tk"><${Kepala} judul="Tanya Kitab" sub="Dijawab dari kitab pondok" kanan=${kanan} />
    <div class="wrap tk-isi">
      ${kosong ? html`<section class="tk-awal"><p class="tk-ayat" dir="rtl">فَسْـَٔلُوْٓا اَهْلَ الذِّكْرِ اِنْ كُنْتُمْ لَا تَعْلَمُوْنَ</p><p class="tk-ayat-tr">Bertanyalah kepada orang-orang yang mempunyai pengetahuan jika kamu tidak mengetahui. <small>QS. An-Nahl: 43</small></p>
        <h2>Tulis pertanyaan dengan bahasa sehari-hari</h2><p class="tk-ket">Jawaban disusun dari Safinah, Abi Syuja', Fathul Qarib, Bulughul Maram, Riyadhus Shalihin, Ta'lim, Jalalain, dan kitab lain di aplikasi.</p>
        <div class="tk-contoh">${CONTOH.map(([j, t]) => html`<button type="button" onClick=${() => kirimTanya(t)}><small>${j}</small><span>${t}</span></button>`)}</div></section>`
      : html`<div class="tk-alur" aria-live="polite">${C.msgs.map((m, i) => m.r === "u" ? html`<h2 class="tk-q" key=${m.id} ref=${i === iu ? akhirU : null}>${m.t}</h2>`
        : html`<div class=${"tk-bungkus" + (i === C.msgs.length - 1 ? " akhir" : "")} key=${m.id}>${m.t ? html`<${Jawaban} m=${m} tanya=${tanyaUntuk(i)} akhir=${i === C.msgs.length - 1} onUmpan=${umpan} onRujuk=${setRuj} />` : null}
          ${m.alir ? html`<p class="tk-tunggu"><i></i>${m.t && !/…$/.test(C.tahap) ? "" : m.t ? "Menulis jawaban…" : C.tahap}</p>` : null}</div>`)}</div>`}
    </div>
    <div class="chat-dock tk-dock"><form class="chat-bar" onSubmit=${e => { e.preventDefault(); kirim(); }}>
      <textarea ref=${inp} rows="1" class="in" value=${q} maxlength="1200" aria-label="Tulis pertanyaan" placeholder=${dengar ? "Mendengarkan…" : kosong ? "Tulis pertanyaan Anda" : "Tanya lagi atau minta diperjelas"} onInput=${e => setQ(e.target.value)}
        onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); kirim(); } }}></textarea>
      ${C.sibuk ? html`<button type="button" class="chat-send stop" aria-label="Hentikan jawaban" onClick=${() => { C.stop = true; }}><${Icon} n="stop" s=${18} w=${2.6} /></button>`
        : !q.trim() && SR ? html`<button type="button" class=${"chat-send mic" + (dengar ? " on" : "")} aria-label=${dengar ? "Berhenti mendengarkan" : "Bicara"} onClick=${mic}><${Icon} n="mic" s=${21} /></button>`
        : html`<button type="submit" class="chat-send" aria-label="Kirim pertanyaan" disabled=${!q.trim()}><${Icon} n="send" s=${21} /></button>`}</form>
      <p class="tk-jatah">${!ai ? "Dijawab dengan kutipan kitab" : sisa ? `Sisa ${sisa} jawaban AI hari ini. Bisa keliru, pastikan ke ustadz.` : "Jatah AI habis. Pertanyaan tetap dijawab dengan kutipan kitab."}</p></div>
    ${riw ? html`<${LembarRiwayat} tutup=${() => setRiw(false)} />` : null}
    <${Sheet} open=${!!ruj} title=${ruj ? ruj.sb : ""} onClose=${() => setRuj(null)}>${ruj ? html`<div class="tk-lembar"><b>${ruj.jd}</b>${ruj.sumber ? html`<small>${ruj.sumber}</small>` : null}<${IsiSumber} s=${ruj} penuh />
      <button type="button" class="fq-btn" onClick=${() => { const s = ruj; setRuj(null); setTimeout(() => bukaSumber(s), 30); }}>Baca di ${ruj.jn === "quran" ? "Terjemah & Tafsir" : ruj.jn === "doa" ? "Dzikir & Doa" : ruj.jn === "masalah" ? "Fiqih" : ruj.jn === "istilah" ? "menu Fiqih" : ruj.sb === "Pelajaran Tajwid" ? "Tajwid" : "kitab"}</button></div>` : null}</${Sheet}>
    <${UmpanTurun} open=${!!turun} onClose=${() => setTurun(null)} onKirim=${(alasan, catatan) => { const m = turun; setTurun(null); tandai(m, "turun"); lapor(m, { nilai: "turun", alasan, catatan }); toast("Terima kasih, masukan dikirim ke pengelola"); }} />
  </div>`;
}
