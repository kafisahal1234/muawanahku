// v18.3 Lembar kerja cetak: rak pilihan dan lembar pratinjau. PDF disusun dulu dan dilihat di sini; baru tersimpan ketika tombol Simpan ditekan,
// dan layar yang sedang dibuka tidak berpindah (permintaan pengguna 25 Des 2026).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { bunyi } from "./kuis_suara.js";
import { Adegan } from "./adegan.js";
import { muatPaket } from "./paket.js";
import { GOL, idGol } from "./kuis_gol.js";
import { htmlKePdf, simpanFile } from "./pdf.js";
import { UMUM } from "./lk_kata.js";
import { dokumenCetak, jumlahHalaman, adeganTopik } from "./lk_cetak.js";

/** pratinjau dan simpan. p = topik, lk = isi lembar kerja topik itu */
export function LembarCetak({ p, lk, tutup }) {
  const pil = p && p.umum ? GOL.slice(0, 2) : GOL, awal = () => (pil.some(g => g.id === idGol()) ? idGol() : "anak");
  const [m, setM] = useState(awal), [kunci, setKunci] = useState(false), [hal, setHal] = useState([]), [n, setN] = useState(0), [blob, setBlob] = useState(null), [galat, setGalat] = useState(""), [simpanan, setSimpanan] = useState(false), [ulang, setUlang] = useState(0), rel = useRef(null);
  useEffect(() => { if (!p) return; let hidup = true; setHal([]); setBlob(null); setGalat(""); setSimpanan(false); setN(jumlahHalaman(p, m, lk) + (kunci ? 2 : 0)); if (rel.current) rel.current.scrollLeft = 0;
    (async () => { await muatPaket("kuis"); const d = await dokumenCetak(p, m, lk, kunci); if (!hidup) return; setN(d.n); const l = [];
      const b = await htmlKePdf(d.html, ".h", { jpeg: 0.88, tiap: c => { if (!hidup) return false; const k = document.createElement("canvas"); k.width = 620; k.height = 877; k.getContext("2d").drawImage(c, 0, 0, 620, 877); l.push(k.toDataURL("image/jpeg", 0.8)); setHal([...l]); } });
      if (hidup && b) setBlob(b); })().catch(e => hidup && setGalat((e && e.message && e.message.length < 120 && e.message) || "Lembar kerja belum bisa dibuat. Coba lagi."));
    return () => { hidup = false; }; }, [p, m, kunci, ulang]);
  if (!p) return null;
  const nama = `Lembar Kerja ${p.n} (${pil.find(g => g.id === m).n})${kunci ? " dengan kunci" : ""}.pdf`, berkas = blob && typeof File === "function" ? new File([blob], nama, { type: "application/pdf" }) : null, bisaKirim = berkas && navigator.canShare && navigator.canShare({ files: [berkas] });
  const simpan = async () => { bunyi("pilih"); await simpanFile(nama, blob); setSimpanan(true); };
  const kirim = async () => { try { await navigator.share({ files: [berkas], title: nama }); } catch (e) { if (!e || e.name !== "AbortError") toast("Belum bisa dikirim dari HP ini. Simpan dulu PDF-nya.", "err"); } };
  return html`<${Sheet} open=${true} title=${p.n} onClose=${tutup}><div class="lc">
    <div class="lc-mode" role="group" aria-label="Pilih versi">${pil.map(g => html`<button type="button" key=${g.id} class=${m === g.id ? "on" : ""} style=${`--wm:${g.w}`} aria-pressed=${m === g.id} onClick=${() => { if (m !== g.id) { bunyi("ketuk"); setM(g.id); } }}>${g.n}</button>`)}</div>
    <div class="lc-rel" ref=${rel} data-tanpa-tarik aria-label="Pratinjau halaman">${Array.from({ length: Math.max(n, hal.length) }, (_, i) => html`<figure key=${m + kunci + i} class=${hal[i] ? "ada" : ""}>${hal[i] ? html`<img src=${hal[i]} alt=${`Halaman ${i + 1}`} draggable=${false} />` : html`<span>${i + 1}</span>`}</figure>`)}</div>
    <p class="lc-ket" aria-live="polite">${galat || (blob ? `${n} halaman, ${(blob.size / 1e6).toFixed(1).replace(".", ",")} MB. Geser untuk melihat semuanya.` : `Menyusun halaman ${Math.min(n, hal.length + 1)} dari ${n}`)}</p>
    ${m === "balita" ? null : html`<label class="lc-kunci"><input type="checkbox" checked=${kunci} onChange=${e => setKunci(e.currentTarget.checked)} /><span>Sertakan kunci jawaban</span></label>`}
    ${galat ? html`<button type="button" class="utama" onClick=${() => setUlang(ulang + 1)}>Coba lagi</button>` : html`<button type="button" class="utama" disabled=${!blob} onClick=${simpan}><${Icon} n=${simpanan ? "check" : "download"} s=${19} w=${2.4} />${simpanan ? "Simpan lagi" : "Simpan PDF"}</button>${bisaKirim ? html`<button type="button" onClick=${kirim}><${Icon} n="send" s=${18} />Kirim</button>` : null}`}</div></${Sheet}>`;
}
const Kartu = ({ p, buka }) => html`<button type="button" style=${`--kw:${p.w}`} aria-label=${"Lembar kerja " + p.n} onClick=${() => { bunyi("pilih"); buka(p); }}><span class="lm" aria-hidden="true"><${Adegan} g=${adeganTopik(p)} /><b>${p.n}</b></span></button>`;
/** rak sampul lembar kerja: tema umum untuk balita dan anak, lalu topik (topik = [p], lkDari = p → isi lembar kerja) */
export function RakCetak({ m, topik = [], lkDari }) {
  const [p, setP] = useState(null), l = m === "balita" || m === "anak" ? [...UMUM, ...topik] : topik;
  return html`<section class="lc-rak"><h2 class="qz-j">Lembar kerja untuk dicetak</h2><div class="rl">${l.map(x => html`<${Kartu} key=${x.id} p=${x} buka=${setP} />`)}</div>${p ? html`<${LembarCetak} p=${p} lk=${p.umum ? null : lkDari(p)} tutup=${() => setP(null)} />` : null}</section>`;
}
