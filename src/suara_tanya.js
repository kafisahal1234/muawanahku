// v23.2 Bertanya dengan suara: lembar mic yang menampilkan ucapan saat itu juga. Tulisannya diperiksa dulu, baru ditanyakan
// (istilah fiqih sering salah dengar, dan jatah AI terbatas). Dipakai KotakTanya dan tombol besar di layar awal Tanya Kitab.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";

const mesin = () => (typeof window === "undefined" ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);
const PAPAN = "Anda juga bisa memakai tombol mic di papan ketik HP: ketuk kolom pertanyaan, lalu tekan gambar mic di papan ketik.";
const SEBAB = {
  "tanpa-mesin": ["Mic belum didukung di sini", PAPAN],
  "not-allowed": ["Mic belum diizinkan", "Buka setelan aplikasi atau browser, izinkan Mikrofon untuk MuawanahQu, lalu coba lagi. " + PAPAN],
  "service-not-allowed": ["Mic belum diizinkan", "Di iPhone, nyalakan Dikte lewat Pengaturan, Umum, Papan Ketik. " + PAPAN],
  "audio-capture": ["Mic tidak ditemukan", "Pastikan mic tidak sedang dipakai aplikasi lain, lalu coba lagi."],
  network: ["Butuh internet", "Mengubah suara menjadi tulisan memerlukan internet. Periksa sinyal lalu coba lagi."],
  "no-speech": ["Belum terdengar", "Dekatkan HP, lalu ucapkan pertanyaannya dengan jelas."],
};
const rapi = t => { t = t.replace(/\s+/g, " ").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

// s = null (tertutup) | { st: "dengar" | "selesai" | "galat", teks, sebab }
export function useSuara() {
  const [s, setS] = useState(null), rec = useRef(null), ke = useRef(0);
  const lepas = () => { ke.current++; const r = rec.current; rec.current = null; if (r) try { r.abort(); } catch (e) { } };
  useEffect(() => lepas, []);
  // dipanggil langsung dari ketukan: Safari menolak mic yang dinyalakan belakangan
  const mulai = () => {
    lepas(); const SR = mesin(), n = ke.current; if (!SR) return setS({ st: "galat", teks: "", sebab: "tanpa-mesin" });
    let teks = "", sebab = ""; const kini = () => n === ke.current;
    try {
      const r = new SR(); rec.current = r; r.lang = "id-ID"; r.interimResults = true;
      r.onresult = e => { if (!kini()) return; teks = [...e.results].map(x => x[0].transcript).join(" "); setS({ st: "dengar", teks: rapi(teks) }); };
      r.onerror = e => { sebab = e.error; };
      r.onend = () => { if (!kini()) return; rec.current = null; setS(teks.trim() ? { st: "selesai", teks: rapi(teks) } : { st: "galat", teks: "", sebab: SEBAB[sebab] ? sebab : "no-speech" }); };
      r.start(); setS({ st: "dengar", teks: "" });
    } catch (e) { setS({ st: "galat", teks: "", sebab: "audio-capture" }); }
  };
  return { s, mulai, berhenti: () => { if (rec.current) try { rec.current.stop(); } catch (e) { } }, tutup: () => { lepas(); setS(null); } };
}
// onTulis(teks) = tulisannya dipindah ke kolom pertanyaan untuk diubah
export function LembarSuara({ suara, onKirim, onTulis }) {
  const { s, mulai, berhenti, tutup } = suara; if (!s) return null;
  const dengar = s.st === "dengar", galat = s.st === "galat" && SEBAB[s.sebab], buntu = s.sebab === "tanpa-mesin", lalu = f => { const t = s.teks; tutup(); setTimeout(() => f(t), 40); };
  return html`<${Sheet} open title="Tanya dengan suara" onClose=${tutup}><div class=${"su su-" + s.st}>
    <div class="su-isi" aria-live="polite">${galat ? html`<b>${galat[0]}</b><p>${galat[1]}</p>` : s.teks ? html`<p class="su-teks">${s.teks}</p>` : html`<p class="su-ajak">Ucapkan pertanyaan Anda</p><p>Misalnya: apa saja yang membatalkan wudhu?</p>`}</div>
    ${buntu ? null : html`<button type="button" class="su-mic" aria-label=${dengar ? "Selesai bicara" : "Bicara lagi"} onClick=${dengar ? berhenti : mulai}><i></i><i></i><span><${Icon} n=${dengar ? "stop" : "mic"} s=${dengar ? 26 : 32} w=${2.2} /></span></button>
      <small>${dengar ? "Mendengarkan. Ketuk bila sudah selesai." : "Ketuk untuk bicara lagi"}</small>`}
    ${s.st === "selesai" ? html`<div class="su-aksi"><button type="button" onClick=${() => lalu(onTulis)}>Ubah tulisannya</button><button type="button" class="utama" onClick=${() => lalu(onKirim)}>Tanyakan</button></div>`
      : galat ? html`<div class="su-aksi"><button type="button" class=${buntu ? "utama" : ""} onClick=${() => lalu(onTulis)}>Ketik saja</button></div>` : null}
  </div></${Sheet}>`;
}
