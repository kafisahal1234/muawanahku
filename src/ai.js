// Mesin AI aplikasi.
// - Di GitHub Pages: Gemini lewat Firebase AI Logic (tanpa kunci rahasia di kode; kuota gratis paket Spark).
// - Di artifact Claude: Claude lewat kapabilitas "sample".
// Semua fitur AI memanggil tanyaAI(); hasil AI selalu ditampilkan dulu untuk diperiksa sebelum disimpan.
import { S } from "./store.js";
import { nav } from "./ui.js";
import { ymdWib as L_today, kini } from "./waktu.js";
import { catatAI, catatTanya } from "./pakai.js";
import { firebaseApp, V, imp, bacaDoc, tulisDoc } from "./cloud.js";
import { KONFIG_GRATIS, KUNCI_SITUS_GRATIS } from "./ai_gratis.js";

// Urutan: cepat dulu. 3.6 Flash (pikir minimal) → 3.5 Flash-Lite (tercepat) → 3.8 Flash → 2.5 Flash
const MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash"];
const MODEL_RINGAN = "gemini-3.5-flash-lite";
const LS = "mk_ai_model_v2";
// Jalur gratis (Tanya Kitab): proyek kedua tanpa penagihan. Jatah dan model pilihannya dicatat terpisah dari proyek utama.
const MODELS_GRATIS = [...MODELS, "gemini-3.5-flash", "gemini-3.1-flash-lite"];
export const adaGratis = () => !!(KONFIG_GRATIS.apiKey && KONFIG_GRATIS.projectId && KONFIG_GRATIS.appId && KUNCI_SITUS_GRATIS);
let _gratis = null;
function instansiGratis(ai) {
  if (!_gratis) _gratis = (async () => {
    const [{ initializeApp }, ac] = await Promise.all(["app", "app-check"].map(m => imp(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`)));
    const app = initializeApp(KONFIG_GRATIS, "gratis");
    const cek = ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(KUNCI_SITUS_GRATIS), isTokenAutoRefreshEnabled: true });
    ac.getToken(cek, false).catch(() => { }); // tanda pengaman diambil sekarang, bukan saat pertanyaan pertama dikirim
    return ai.getAI(app, { backend: new ai.GoogleAIBackend() });
  })().catch(e => { _gratis = null; throw e; });
  return _gratis;
}
let sampleP = null, aiMod = null;
// Kecepatan: model Gemini Flash bawaannya "berpikir" tingkat MEDIUM sebelum menjawab (bisa belasan detik).
// Tanya-jawab & ringkasan cukup tingkat LOW; Gemini 2.5 Flash berpikirnya dimatikan. Impor data (JSON) tetap bawaan agar teliti.
const LS_TOLAK = "mk_ai_pikir_tolak";
const ditolak = m => { try { return (localStorage.getItem(LS_TOLAK) || "").split(",").includes(m); } catch (e) { return false; } };
const catatTolak = m => { try { const l = (localStorage.getItem(LS_TOLAK) || "").split(",").filter(Boolean); if (!l.includes(m)) localStorage.setItem(LS_TOLAK, [...l, m].join(",")); } catch (e) { } };
function cfgPikir(ai, m) {
  if (ditolak(m)) return null;
  const TL = ai.ThinkingLevel || {};
  if (m === "gemini-2.5-flash") return { thinkingBudget: 0 };
  // 3.7/3.8 Flash menolak MINIMAL (galat) → pakai LOW; 3.5/3.6 Flash & Flash-Lite mendukung MINIMAL
  if (/^gemini-3\.[78]-flash$/.test(m)) return { thinkingLevel: TL.LOW || "LOW" };
  if (/^gemini-3\.\d+-flash(-lite)?$/.test(m)) return { thinkingLevel: TL.MINIMAL || "MINIMAL" }; // pikir minimal = jawaban jauh lebih cepat
  return null;
}
const galatPikir = e => /think/i.test(String(e && e.message)) && /\b400\b|INVALID_ARGUMENT|not supported|invalid/i.test(String(e && e.message));
// Muat SDK AI lebih awal (saat layar Asisten dibuka) supaya pertanyaan pertama tidak menunggu unduhan
// v6.4: dipanggil sekali beberapa detik setelah aplikasi siap (HP luang, bersinyal, bukan hemat data) → pertanyaan pertama tidak menunggu unduhan SDK
export function panaskanAI() {
  try { const c = navigator.connection; if (navigator.onLine === false || (c && (c.saveData || /2g/.test(c.effectiveType || "")))) return; } catch (e) { }
  const jalan = () => { siapkanAI(); if (aiMod) aiMod.then(ai => { try { const app = firebaseApp(); if (app && !_inst) _inst = ai.getAI(app, { backend: new ai.GoogleAIBackend() }); } catch (e) { } }).catch(() => { }); };
  if (typeof requestIdleCallback === "function") requestIdleCallback(jalan, { timeout: 8000 }); else setTimeout(jalan, 3000);
}
let _inst = null;
const instansi = (ai, app) => _inst || (_inst = ai.getAI(app, { backend: new ai.GoogleAIBackend() }));
// Tanya Kitab: sambungannya disiapkan saat layar dibuka, jadi pertanyaan pertama tidak menunggu
export function siapkanAIKitab() { siapkanAI(); if (aiMod && adaGratis()) aiMod.then(instansiGratis).catch(() => { }); }
export function siapkanAI() { try { if (!aiMod && firebaseApp() && !(typeof window !== "undefined" && window.__AI_MOCK)) aiMod = imp(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`); } catch (e) { } }

export function aiMesin() {
  if (typeof window !== "undefined" && window.__AI_MOCK) return "mock";
  if (S.mode === "db" && !S.cloud) return "claude";
  if (firebaseApp()) return "gemini";
  return null;
}
// v6.22 (keputusan pengguna): Asisten AI hanya untuk akun ustadz/staf — wali & tamu tidak memakai AI (hemat kuota gratis)
export const aiAda = () => !!aiMesin() && !!nav.user && nav.user.kind === "staff";
// v6.22: jatah pertanyaan Asisten AI per akun per hari (disimpan di HP)
export const JATAH_AI = 15;
// v8.59 Tanya Kitab boleh dipakai wali juga (keputusan pengguna 22 Des 2026): wali 5 pertanyaan/hari, ustadz ikut jatah 15 bersama Asisten AI
export const JATAH_WALI = 5;
export const aiKitab = () => !!aiMesin() && !!nav.user && (nav.user.kind === "staff" || nav.user.kind === "wali");
export const batasJatah = () => (nav.user && nav.user.kind === "wali" ? JATAH_WALI : JATAH_AI);
const kunciJatah = () => "mq:ai-jatah:" + (nav.user ? nav.user.id : "x");
export function jatahTerpakai() { try { const o = JSON.parse(localStorage.getItem(kunciJatah()) || "{}"); return o.t === L_today() ? o.n || 0 : 0; } catch (e) { return 0; } }
export const sisaJatah = () => Math.max(0, batasJatah() - jatahTerpakai());
const simpanJatah = n => { try { localStorage.setItem(kunciJatah(), JSON.stringify({ t: L_today(), n })); } catch (e) { } };
// v8.97 hitungan jatah juga disimpan di server (mk_aiJatah/<pelaku>_<hari ke-n WIB>), jadi tidak kembali penuh saat ganti HP atau
// data aplikasi dihapus. Server tidak terjangkau / aturan belum dipasang → hitungan di HP yang dipakai.
const hariJatah = () => Math.floor((kini() + 252e5) / 864e5), idJatah = () => (nav.user.kind === "wali" ? "w_" : "") + nav.user.id + "_" + hariJatah();
export async function cekJatah() {
  if (S.cloud && nav.user && nav.user.kind !== "tamu") try {
    const d = await Promise.race([bacaDoc("aiJatah", idJatah(), true), new Promise((_, x) => setTimeout(() => x(new Error("lambat")), 1500))]);
    if (d && d.n > jatahTerpakai()) simpanJatah(d.n);
  } catch (e) { }
  return sisaJatah();
}
export function pakaiJatah() {
  const n = jatahTerpakai() + 1; simpanJatah(n);
  if (!S.cloud || !nav.user || nav.user.kind === "tamu") return;
  const id = idJatah(), hari = hariJatah();
  (async () => { const d = await bacaDoc("aiJatah", id, true), m = ((d && d.n) || 0) + 1; if (m <= batasJatah()) await tulisDoc("aiJatah", id, { n: m, hari }); })().catch(() => { });
}
export const aiNama = () => ({ claude: "Claude", gemini: "Gemini", mock: "AI" }[aiMesin()] || "AI");

function bersihJSON(t) {
  let s = String(t || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(s); } catch (e) { }
  const a = s.indexOf("{"), b = s.indexOf("["), i = a < 0 ? b : b < 0 ? a : Math.min(a, b);
  const j = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (i >= 0 && j > i) { try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { } }
  throw new Error("Jawaban AI tidak terbaca. Coba ulangi.");
}

// v6.6 model yang kena batas (429) didinginkan sebentar → tidak dicoba lagi (hemat kuota & lebih cepat)
const LS_DINGIN = "mq:ai-dingin";
const bacaDingin = (k = LS_DINGIN) => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } };
const jedaDari = e => { const m = String((e && e.message) || e || ""), a = m.match(/retry(?:Delay)?["\s:]*(?:in\s*)?"?([\d.]+)\s*s/i); return a ? Math.min(90, Math.ceil(Number(a[1]))) : 60; };
function dinginkan(m, e, k = LS_DINGIN) { const d = bacaDingin(k); d[m] = Date.now() + jedaDari(e) * 1e3; try { localStorage.setItem(k, JSON.stringify(d)); } catch (x) { } }
const kuotaPenuh = e => /\b429\b|quota|RESOURCE_EXHAUSTED/i.test(String((e && (e.message || e.code)) || e || ""));
function pesanGalat(e) {
  const m = String((e && (e.message || e.code)) || e || ""), st = (m.match(/\[(\d{3})/) || [])[1] || "";
  const kode = st ? ` (kode ${st})` : "";
  if (e && e.batas) return m;
  if (/app-check|appCheck|APP_CHECK/i.test(m)) return `AI ditolak pemeriksaan keamanan${kode}. Tutup lalu buka lagi aplikasi. Bila tetap begini, Admin perlu mendaftarkan alamat ${typeof location !== "undefined" ? location.hostname : "aplikasi"} di reCAPTCHA (kunci App Check).`;
  if (typeof navigator !== "undefined" && navigator.onLine === false || /Failed to fetch|NetworkError|network/i.test(m)) return "Asisten AI butuh internet. Sambungkan HP ke internet lalu coba lagi — menu lain tetap bisa dipakai tanpa sinyal.";
  if (/app ?check|appcheck|UNAUTHENTICATED/i.test(m) || st === "401") return `AI ditolak pemeriksaan keamanan${kode}. Tutup lalu buka lagi aplikasi. Bila tetap begini, Admin perlu mendaftarkan alamat ${typeof location !== "undefined" ? location.hostname : "aplikasi"} di reCAPTCHA (kunci App Check).`;
  if (/api-not-enabled|SERVICE_DISABLED|has not been used|is disabled/i.test(m)) return "AI belum diaktifkan di Firebase" + kode + ". Admin perlu membuka Firebase → AI Logic → Get started (pilih Gemini Developer API).";
  if (/429|quota|RESOURCE_EXHAUSTED/i.test(m)) return "Jatah AI sedang habis atau belum aktif (dipakai bersama semua akun). Coba lagi nanti. Bila terus begini, Admin perlu memeriksa jatah dan saldo di Google AI Studio.";
  if (/not_granted/i.test(m)) return "Izin memakai AI belum diberikan.";
  if (st === "403") return "AI ditolak server" + kode + ": " + m.replace(/^.*\]\s*/, "").slice(0, 160);
  if (/Failed to fetch|NetworkError|network|offline/i.test(m)) return "Tidak tersambung ke internet. Periksa koneksi lalu coba lagi.";
  if (/blocked|SAFETY/i.test(m)) return "AI menolak memproses isi ini. Coba ubah kata-katanya.";
  return (m.replace(/https?:\/\/\S+/g, "").slice(0, 200)) || "AI gagal menjawab.";
}

async function viaClaude({ teks, sistem, gambar, json }) {
  if (!sampleP) sampleP = Promise.resolve(window.claude && window.claude.use ? window.claude.use("sample") : null).catch(() => null);
  const sample = await sampleP;
  if (!sample) throw new Error("AI tidak tersedia di tampilan ini.");
  const input = (sistem ? sistem + "\n\n" : "") + teks;
  let imgs = (gambar || []).map(g => g.blob).filter(Boolean);
  if (imgs.length) { try { const lim = await sample.limits(); if (!lim || !lim.images) imgs = []; } catch (e) { imgs = []; } }
  const opts = { modelTier: json ? "default" : "quick", ...(imgs.length ? { images: imgs } : {}) };
  if (json) { const v = await sample.json(input, opts); return typeof v === "string" ? bersihJSON(v) : v; }
  const r = await sample(input, opts); return r.text;
}

async function viaGemini({ teks, sistem, berkas, json }) {
  const app = firebaseApp(); if (!app) throw new Error("Database belum tersambung, AI belum bisa dipakai.");
  if (!aiMod) aiMod = imp(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
  const ai = await aiMod, inst = instansi(ai, app);
  const suka = localStorage.getItem(LS), urut = suka ? [suka, ...MODELS.filter(m => m !== suka)] : MODELS;
  const parts = [{ text: teks }, ...(berkas || []).map(b => ({ inlineData: { mimeType: b.mime, data: b.b64 } }))];
  let akhir = null;
  for (const m of urut) {
    const pk = json ? null : cfgPikir(ai, m);
    for (const pakai of pk ? [true, false] : [false]) {
      try {
        const gc = json ? { responseMimeType: "application/json", temperature: 0.1 } : { temperature: 0.5, ...(pakai ? { thinkingConfig: pk } : {}) };
        const model = ai.getGenerativeModel(inst, { model: m, ...(sistem ? { systemInstruction: sistem } : {}), generationConfig: gc });
        const r = await model.generateContent(parts); catatAI(m, r.response.usageMetadata);
        try { localStorage.setItem(LS, m); } catch (e) { }
        const t = r.response.text();
        return json ? bersihJSON(t) : t.trim();
      } catch (e) {
        akhir = e;
        if (pakai && galatPikir(e)) { catatTolak(m); continue; } // model menolak pengaturan berpikir → ulangi tanpa pengaturan
        if (/\b404\b|not found|is not supported|NOT_FOUND|unknown model|deprecated|retired/i.test(String(e && e.message))) break;
        if (kuotaPenuh(e)) { dinginkan(m, e); break; } // batas per model → coba model berikutnya (kuotanya terpisah)
        throw e;
      }
    }
  }
  throw akhir || new Error("Model AI tidak ditemukan.");
}

// Batas pertanyaan AI per akun per hari (paket Blaze: pemakaian Gemini bisa ditagih). Disimpan di HP; batas keras
// tetap diatur di Firebase Console (AI Logic → batas per pengguna) + App Check.
export const BATAS_AI = { staff: 100, wali: 30 };
const LS_HARI = "mq:ai-hari";
function hitungAI() {
  const jenis = S.sesi && S.sesi.jenis === "wali" ? "wali" : "staff", akun = (S.sesi && (S.sesi.sid || S.sesi.kode || S.sesi.u)) || "-";
  const hari = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  let d = {}; try { d = JSON.parse(localStorage.getItem(LS_HARI) || "{}"); } catch (e) { }
  if (d.t !== hari) d = { t: hari };
  const n = d[akun] || 0;
  if (n >= BATAS_AI[jenis]) throw Object.assign(new Error(`Batas ${BATAS_AI[jenis]} pertanyaan AI hari ini sudah tercapai. Silakan lanjutkan besok.`), { batas: true });
  catatTanya(); d[akun] = n + 1; try { localStorage.setItem(LS_HARI, JSON.stringify(d)); } catch (e) { }
}
// berkas: [{ mime, b64, blob? }] — dokumen/gambar yang ikut dibaca AI
export async function tanyaAI({ teks, sistem = "", berkas = [], json = false }) {
  const mesin = aiMesin();
  try {
    if (mesin === "mock") { const v = await window.__AI_MOCK({ teks, sistem, berkas, json }); return json && typeof v === "string" ? bersihJSON(v) : v; }
    if (mesin === "claude") return await viaClaude({ teks, sistem, gambar: berkas.filter(b => /^image\//.test(b.mime)), json });
    if (mesin === "gemini") { hitungAI(); return await viaGemini({ teks, sistem, berkas, json }); }
    throw new Error("AI hanya tersedia saat aplikasi tersambung ke database (versi online).");
  } catch (e) { console.warn("AI gagal", e); const err = new Error(pesanGalat(e)); err.asli = e; throw err; }
}

// ---------- Percakapan bergaya Gemini: multi-giliran, jawaban mengalir (streaming), bisa dihentikan ----------
// riwayat: [{ r: "u" | "a", t }] (tanpa pesan galat); berkas: lampiran giliran ini; onTeks(teksSejauhIni); berhenti() → true untuk menghentikan
async function chatGemini({ sistem, riwayat, teks, berkas, onTeks, berhenti, alat, onTahap, cepat, suhu = 0.6, gratis }) {
  const app = firebaseApp(); if (!app) throw new Error("Database belum tersambung, AI belum bisa dipakai.");
  if (!aiMod) aiMod = imp(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
  const ai = await aiMod, inst = gratis ? await instansiGratis(ai) : instansi(ai, app);
  const daftar = gratis ? MODELS_GRATIS : MODELS, kLS = gratis ? LS + "_gratis" : LS, kDingin = gratis ? LS_DINGIN + "-gratis" : LS_DINGIN;
  const contents = [];
  riwayat.forEach(x => { const role = x.r === "u" ? "user" : "model", last = contents[contents.length - 1]; if (last && last.role === role) last.parts[0].text += "\n\n" + x.t; else contents.push({ role, parts: [{ text: x.t }] }); });
  while (contents.length && contents[0].role !== "user") contents.shift();
  const parts = [{ text: teks }, ...(berkas || []).map(b => ({ inlineData: { mimeType: b.mime, data: b.b64 } }))], last = contents[contents.length - 1];
  if (last && last.role === "user") last.parts.push(...parts); else contents.push({ role: "user", parts });
  const suka = localStorage.getItem(kLS), urutBiasa = suka ? [suka, ...daftar.filter(m => m !== suka)] : daftar;
  // v6.4: pertanyaan umum (menulis, cara pakai, sapaan) → model teringan dulu tanpa alat database = jawaban mulai jauh lebih cepat
  const urutAwal = cepat ? [MODEL_RINGAN, ...urutBiasa.filter(m => m !== MODEL_RINGAN)] : urutBiasa;
  // v6.6: lewati model yang baru kena batas; bila semua sedang dingin, tunggu yang paling cepat pulih (maks. 25 dtk) lalu coba sekali
  const dg = bacaDingin(kDingin), kini = Date.now();
  let urut = urutAwal.filter(m => !(dg[m] > kini));
  if (!urut.length) {
    const m0 = urutAwal.reduce((a, b) => (dg[a] <= dg[b] ? a : b)), tunggu = Math.ceil((dg[m0] - kini) / 1e3);
    if (tunggu > (alat && alat.tunggu != null ? alat.tunggu : 25)) throw Object.assign(new Error(`Antrean AI pondok sedang penuh. Coba lagi sekitar ${tunggu} detik lagi.`), { batas: true });
    for (let t = tunggu; t > 0; t--) { onTahap && onTahap(`Antrean AI penuh, mencoba lagi dalam ${t} detik…`); if (berhenti && berhenti()) return ""; await new Promise(z => setTimeout(z, 1000)); }
    urut = [m0];
  }
  let akhir = null, penuh = false; // penuh = model sebelumnya hanya kena batas sementara → jangan jadikan model cadangan sebagai pilihan tetap
  const ingat = m => { if (!penuh) try { localStorage.setItem(kLS, m); } catch (e) { } };
  for (const m of urut) {
    const pk = cfgPikir(ai, m);
    for (const pakai of pk ? [true, false] : [false]) {
      let out = "";
      try {
        const gc = { temperature: suhu, ...(pakai ? { thinkingConfig: pk } : {}) };
        if (alat) {
          // Alat (function calling): AI boleh membaca database sendiri, beberapa putaran, lalu menjawab
          const model = ai.getGenerativeModel(inst, { model: m, ...(sistem ? { systemInstruction: sistem } : {}), generationConfig: gc, tools: alat.deklarasi(ai) });
          const chat = model.startChat({ history: contents.slice(0, -1) });
          let kirim = contents[contents.length - 1].parts;
          for (let putaran = 0, maks = alat.maks || 4; putaran < maks; putaran++) {
            const r = await chat.sendMessageStream(kirim);
            for await (const ch of r.stream) { if (berhenti && berhenti()) break; let d = ""; try { d = ch.text(); } catch (e) { } if (d) { out += d; onTeks && onTeks(out); } }
            if (berhenti && berhenti()) break;
            const resp = await r.response; catatAI(m, resp.usageMetadata); const calls = (resp.functionCalls && resp.functionCalls()) || [];
            if (!calls.length) { kirim = null; break; }
            if (alat.hanyaAkhir) out = ""; // kalimat pembuka sebelum membuka kitab lain bukan bagian jawaban
            kirim = [];
            onTahap && onTahap(alat.tahap[calls[0].name] || "Membaca data…"); await new Promise(z => setTimeout(z, 0));
            const hasilAlat = await Promise.all(calls.map(c => alat.jalankan(c.name, c.args))); // v6.4: beberapa alat dijalankan bersamaan
            calls.forEach((c, k) => kirim.push({ functionResponse: { ...(c.id ? { id: c.id } : {}), name: c.name, response: { hasil: hasilAlat[k] + (putaran === maks - 2 ? "\n\n(Bahan sudah cukup. Jangan memanggil alat lagi, tulis jawabannya sekarang.)" : "") } } }));
            onTahap && onTahap("Menyusun jawaban…");
          }
          // v8.70: masih meminta alat setelah 4 putaran → minta jawaban akhir tanpa alat (dulu jawabannya kosong)
          if (!out.trim() && kirim && !(berhenti && berhenti())) {
            const r = await ai.getGenerativeModel(inst, { model: m, ...(sistem ? { systemInstruction: sistem } : {}), generationConfig: gc, tools: alat.deklarasi(ai), toolConfig: { functionCallingConfig: { mode: "NONE" } } })
              .generateContentStream({ contents: [...await chat.getHistory(), { role: "function", parts: kirim }] });
            for await (const ch of r.stream) { if (berhenti && berhenti()) break; let d = ""; try { d = ch.text(); } catch (e) { } if (d) { out += d; onTeks && onTeks(out); } }
            r.response.then(x => catatAI(m, x.usageMetadata)).catch(() => { });
          }
          ingat(m);
          return out.trim();
        }
        const model = ai.getGenerativeModel(inst, { model: m, ...(sistem ? { systemInstruction: sistem } : {}), generationConfig: gc });
        const r = await model.generateContentStream({ contents });
        for await (const ch of r.stream) { if (berhenti && berhenti()) break; let d = ""; try { d = ch.text(); } catch (e) { } if (d) { out += d; onTeks && onTeks(out); } }
            r.response.then(x => catatAI(m, x.usageMetadata)).catch(() => { });
        if (!cepat) ingat(m);
        return out.trim();
      } catch (e) {
        akhir = e;
        if (out) return out.trim();
        if (pakai && galatPikir(e)) { catatTolak(m); continue; }
        if (/\b404\b|not found|is not supported|NOT_FOUND|unknown model|deprecated|retired/i.test(String(e && e.message))) break;
        if (kuotaPenuh(e)) { dinginkan(m, e, kDingin); penuh = true; break; } // batas per model → coba model berikutnya (kuotanya terpisah); v8.70: diistirahatkan dulu
        throw e;
      }
    }
  }
  throw akhir || new Error("Model AI tidak ditemukan.");
}
export async function ngobrolAI({ sistem = "", riwayat = [], teks, berkas = [], onTeks, berhenti, alat, onTahap, cepat, suhu, gratis }) {
  const mesin = aiMesin();
  try {
    if (mesin === "gemini") {
      hitungAI();
      const pakaiGratis = !!gratis && adaGratis();
      // Alat database dipakai bila tidak pernah ditolak server; bila gagal, ulangi tanpa alat (konteks data tetap ada)
      const LS_ALAT = "mk_ai_alat_tolak", tolak = (() => { try { return Number(localStorage.getItem(LS_ALAT) || 0) > Date.now(); } catch (e) { return false; } })();
      if (alat && !tolak) {
        try { return await chatGemini({ sistem, riwayat, teks, berkas, onTeks, berhenti, alat, onTahap, suhu, gratis: pakaiGratis }); }
        catch (e) { if (kuotaPenuh(e)) throw e; const g = String(e && e.message); if (/\b400\b|INVALID_ARGUMENT/i.test(g) && /function|tool/i.test(g)) try { localStorage.setItem(LS_ALAT, String(Date.now() + 36e5)); } catch (x) { } console.warn("AI dengan alat gagal, ulang tanpa alat", e); }
      }
      return await chatGemini({ sistem, riwayat, teks, berkas, onTeks, berhenti, suhu, cepat: cepat || !alat, gratis: pakaiGratis });
    }
    const datar = riwayat.length ? `Percakapan sebelumnya:\n${riwayat.map(x => `${x.r === "u" ? "Pengguna" : "Asisten"}: ${x.t}`).join("\n")}\n\n` : "";
    let t;
    if (mesin === "mock") t = await window.__AI_MOCK({ teks: datar + "Pertanyaan: " + teks, sistem, berkas, json: false, alat, onTeks });
    else if (mesin === "claude") t = await viaClaude({ teks: datar + "Pertanyaan: " + teks, sistem, gambar: berkas.filter(b => /^image\//.test(b.mime)) });
    else throw new Error("AI hanya tersedia saat aplikasi tersambung ke database (versi online).");
    onTeks && onTeks(t); return t;
  } catch (e) { console.warn("AI gagal", e); const err = new Error(pesanGalat(e)); err.asli = e; throw err; }
}

export const SISTEM_DASAR = "Kamu asisten aplikasi MuawanahQu milik Pondok Tahfidz Modern Kampung Qur'an Al Muawanah (Lampung). Jawab dalam Bahasa Indonesia yang baik, santun, dan ringkas. Jangan mengarang data yang tidak diberikan.";
