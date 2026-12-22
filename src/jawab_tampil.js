// v8.97 Tampilan jawaban yang tersusun (susun_jawab.js), dipakai di Tanya Kitab dan halaman soal: inti → langkah bernomor →
// boleh / tidak boleh → contoh → 4 mazhab → praktik di Indonesia → arti istilah. Tombol salin, WhatsApp, dan PDF juga di sini.
import { useState, useMemo, useEffect } from "preact/hooks";
import { html, Icon, Sheet } from "./ui.js";
import { toast } from "./store.js";
import { inlineAI, TeksAI } from "./s_ai.js";
import { MAZHAB } from "./fiqih_peta.js";
import { susunJawab, pecahJawab, teksWa } from "./susun_jawab.js";
import { jawabanPdf } from "./pdf_jawab.js";
import { simpanFile } from "./pdf.js";

const titik = s => String(s || "").replace(/ ?((?:\[S\d\d?\])+)([.,;:])/g, "$2 $1");
const warnaMz = n => (MAZHAB.find(m => m[1] === n) || [])[2];
function Isi({ b, tulis, tautan }) {
  const nama = b.isi.every(x => x.k), urut = !nama && b.isi.some(x => x.no), btr = x => x.no || x.btr;
  if (nama) return html`<dl class=${"sj-dl sj-" + b.jenis}>${b.isi.map(x => { const u = tautan && tautan(x.k, x.t), w = b.jenis === "mazhab" ? warnaMz(x.k) : null; return html`<div style=${w ? `--w:${w}` : undefined}><dt>${tulis(x.k)}</dt><dd>${tulis(x.t)}${u ? html` <a href=${u} target="_blank" rel="noopener">Baca sumbernya</a>` : null}</dd></div>`; })}</dl>`;
  // paragraf dan butir bisa bergantian: yang berurutan jenisnya sama digabung jadi satu daftar
  const kel = []; b.isi.forEach(x => { const j = x.tabel ? "tabel" : btr(x) ? (x.no ? "ol" : "ul") : "p", a = kel[kel.length - 1]; if (a && a.j === j && j !== "tabel") a.l.push(x); else if (a && x.anak && a.l) a.l.push(x); else kel.push({ j, l: [x] }); });
  return kel.map(k => k.j === "tabel" ? html`<${TeksAI} t=${k.l[0].tabel} />` : k.j === "p" ? k.l.map(x => html`<p>${tulis(x.t)}</p>`)
    : k.j === "ol" ? html`<ol class="sj-langkah">${k.l.map(x => html`<li class=${x.anak ? "anak" : ""}>${x.no ? html`<i aria-hidden="true">${x.no}</i>` : null}<span>${tulis(x.t)}</span></li>`)}</ol>`
      : html`<ul class="sj-butir">${k.l.map(x => html`<li class=${x.anak ? "anak" : ""}>${b.jenis === "ya" || b.jenis === "bukan" ? html`<${Icon} n=${b.jenis === "ya" ? "check" : "x"} s=${16} w=${2.8} />` : null}<span>${tulis(x.t)}</span></li>`)}</ul>`);
}
// rujuk(no) → tombol rujukan. tanpa = jenis bagian yang ditampilkan di tempat lain. sisip = isi tepat di bawah inti (teks Arab doa)
export function SusunJawab({ t, rujuk, tanpa, tautan, kutipan, alir, sisip }) {
  const l = useMemo(() => pecahJawab(titik(t)).map(p => ({ ...p, s: susunJawab(p.t, { kutipan, alir }) })), [t, kutipan, alir]), tulis = s => inlineAI(s, rujuk);
  return html`<div class="sj">${l.map((p, i) => html`<div class="sj-1" key=${i}>
    ${p.tanya ? html`<h3 class="sj-tanya">${p.tanya}</h3>` : null}
    ${p.s.inti ? html`<p class="tq-inti">${tulis(p.s.inti)}</p>` : null}${i ? null : sisip}
    ${p.s.bagian.filter(b => !(tanpa || []).includes(b.jenis)).map((b, j) => html`<section class=${"sj-b j-" + b.jenis} key=${j}>${b.j ? html`<h4>${b.j}</h4>` : null}<${Isi} b=${b} tulis=${tulis} tautan=${b.jenis === "indo" ? tautan : null} /></section>`)}</div>`)}</div>`;
}

// ---------- salin · WhatsApp · PDF ----------
async function salin(t) { try { await navigator.clipboard.writeText(t); toast("Jawaban disalin"); } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); } }
const kirimWa = t => window.open("https://wa.me/?text=" + encodeURIComponent(t.length > 3400 ? t.slice(0, 3300).replace(/\s+\S*$/, "") + " …\n\n_Tanya Kitab, MuawanahQu_" : t), "_blank", "noopener");
// data: { tanya, t, sumber: [{sb, jd, ar, tr, latin, sumber}], kutipan, bab }. isi rujukan ditulis "Kitab, bagian"
export const namaRujukan = s => `${s.sb}${s.jd ? ", " + s.jd : ""}`;
export function LembarPdf({ data, tutup }) {
  const [st, setSt] = useState({ siap: null, galat: "" }), [ke, setKe] = useState(0);
  useEffect(() => { if (!data) return; let hidup = true; setSt({ siap: null, galat: "" });
    jawabanPdf(data).then(f => hidup && setSt({ siap: f, galat: "" })).catch(e => hidup && setSt({ siap: null, galat: (e && e.message && e.message.length < 120 && e.message) || "PDF gagal dibuat. Coba lagi." })); return () => { hidup = false; }; }, [data, ke]);
  const f = st.siap, bisaKirim = f && navigator.canShare && navigator.canShare({ files: [f.file] });
  const simpan = async () => { await simpanFile(f.nama, f.blob); tutup(); };
  const kirim = async () => { try { await navigator.share({ files: [f.file], title: data.tanya }); tutup(); } catch (e) { if (!e || e.name !== "AbortError") toast("Tidak bisa mengirim dari HP ini. Simpan dulu PDF-nya.", "err"); } };
  return html`<${Sheet} open=${!!data} title="Jawaban jadi PDF" onClose=${tutup}>${data ? html`<div class="tk-pdf"><p class="tk-pdf-j">${data.tanya}</p>
    ${st.galat ? html`<p class="galat">${st.galat}</p><button type="button" class="utama" onClick=${() => setKe(x => x + 1)}>Coba lagi</button>` : html`
      <p class="tk-pdf-k" aria-live="polite">${f ? `${f.halaman} halaman, ${f.blob.size > 1e6 ? (f.blob.size / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(f.blob.size / 1024)) + " KB"}` : "Menyusun PDF…"}</p>
      <button type="button" class="utama" disabled=${!f} onClick=${simpan}><${Icon} n="download" s=${18} />Simpan PDF</button>
      ${bisaKirim || !f ? html`<button type="button" disabled=${!f} onClick=${kirim}><${Icon} n="send" s=${18} />Kirim PDF</button>` : null}`}</div>` : null}</${Sheet}>`;
}
export const TombolJawab = ({ data, onPdf }) => { const wa = () => teksWa(data.tanya, data.t, (data.sumber || []).map(namaRujukan), { kutipan: data.kutipan });
  return html`<button type="button" onClick=${() => salin(wa().replace(/^[_*](.*)[_*]$/gm, "$1").replace(/\*([^*\n]+)\*/g, "$1"))}><${Icon} n="copy" s=${17} />Salin</button>
    <button type="button" onClick=${() => kirimWa(wa())}><${Icon} n="chat" s=${17} />WhatsApp</button>
    <button type="button" onClick=${() => onPdf(data)}><${Icon} n="file" s=${17} />PDF</button>`; };
