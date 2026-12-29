// v9.9 Tampilan jawaban yang tersusun (susun_jawab.js), dipakai di Tanya Kitab dan halaman soal: inti → langkah bernomor →
// boleh / tidak boleh → contoh → 4 mazhab → praktik di Indonesia → arti istilah. Tombol salin, WhatsApp, dan PDF juga di sini.
import { useState, useMemo, useEffect } from "preact/hooks";
import { html, Icon, Sheet, nav } from "./ui.js";
import { toast } from "./store.js";
import { inlineAI, TeksAI } from "./s_ai.js";
import { MAZHAB } from "./fiqih_peta.js";
import { susunJawab, pecahJawab, teksWa, vonisInti, kitabSumber, namaRujukan } from "./susun_jawab.js";
export { namaRujukan };
import { PENGINGAT, isiPengingat, mintaCek } from "./pengingat.js";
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
const IKON_B = { ya: "check", bukan: "x", contoh: "star", mazhab: "list", indo: "info", istilah: "book", simpul: "check", fokus: "search" };
// kotak kesimpulan berwarna: vonis singkat, inti jawaban, dan kitab yang jadi dasarnya (bisa diketuk)
function Kesimpulan({ inti, tulis, sumber, label, onSumber }) {
  const v = inti ? vonisInti(inti) : null, k = kitabSumber(sumber);
  return html`<section class=${"sj-inti" + (v ? " n-" + v.nada : "")}>
    <header><i aria-hidden="true"><${Icon} n=${v && v.nada === "tidak" ? "x" : inti ? "check" : "book"} s=${15} w=${3} /></i><b>${inti ? label : "Kutipan dari kitab"}</b>${v ? html`<span class="sj-vonis">${v.t}</span>` : null}</header>
    ${inti ? html`<p class="tq-inti">${tulis(inti)}</p>` : null}
    ${k.length ? html`<footer><small>Dasarnya dari ${k.length > 1 ? k.length + " kitab" : "kitab"}</small>${k.map(s => (onSumber ? html`<button type="button" onClick=${() => onSumber(s)} key=${s.sb}><${Icon} n="bookopen" s=${13} />${s.sb}</button>` : html`<span key=${s.sb}><${Icon} n="bookopen" s=${13} />${s.sb}</span>`))}</footer>` : null}
  </section>`;
}
// rujuk(no) → tombol rujukan. tanpa = jenis bagian yang ditampilkan di tempat lain. sisip = isi tepat di bawah inti (teks Arab doa)
// dalil = daftar dalilnya: jawaban tunggal yang punya penjelasan → dua tab (Penjelasan · Dalil), selain itu dalil di bawahnya
export function SusunJawab({ t, rujuk, tanpa, tautan, kutipan, alir, sisip, sumber, onSumber, dalil }) {
  const l = useMemo(() => pecahJawab(titik(t)).map(p => ({ ...p, s: susunJawab(p.t, { kutipan, alir }) })), [t, kutipan, alir]), tulis = s => inlineAI(s, rujuk);
  const [tab, setTab] = useState("isi"), ada = p => p.s.bagian.filter(b => !(tanpa || []).includes(b.jenis)), dua = !!dalil && !alir && !kutipan && !sisip && l.length === 1 && !!l[0].s.inti && ada(l[0]).length > 0;
  const nDalil = (sumber || []).length;
  return html`<div class=${"sj" + (kutipan ? " kutip" : "")}>${l.map((p, i) => html`<div class="sj-1" key=${i}>
    ${p.tanya ? html`<h3 class="sj-tanya">${p.tanya}</h3>` : null}
    ${p.s.inti || (kutipan && !i) ? html`<${Kesimpulan} inti=${p.s.inti} tulis=${tulis} sumber=${l.length > 1 || alir ? null : sumber} onSumber=${onSumber} label=${p.s.bagian.some(b => b.jenis === "simpul") ? "Jawaban singkat" : "Kesimpulan"} />` : null}${i ? null : sisip}
    ${dua ? html`<div class="sj-tab" role="tablist" aria-label="Isi jawaban">${[["isi", "Penjelasan"], ["dalil", "Dalil"]].map(([id, nama]) => html`<button type="button" role="tab" key=${id} aria-selected=${tab === id} onClick=${() => setTab(id)}>${nama}${id === "dalil" ? html`<em>${nDalil}</em>` : null}</button>`)}</div>` : null}
    ${ada(p).length ? html`<div class="sj-lembar" hidden=${dua && tab !== "isi"}>${ada(p).map((b, j) => html`<section class=${"sj-b j-" + b.jenis} key=${j}>${b.j ? html`<h4><i aria-hidden="true"><${Icon} n=${IKON_B[b.jenis] || (b.isi.some(x => x.no) ? "list" : "bookopen")} s=${13} w=${2.6} /></i>${b.j}</h4>` : null}<${Isi} b=${b} tulis=${tulis} tautan=${b.jenis === "indo" ? tautan : null} /></section>`)}</div>` : null}</div>`)}
    ${dalil && !alir ? html`<div class="sj-dalil" hidden=${dua && tab !== "dalil"}>${dalil}</div>` : null}</div>`;
}

// ---------- salin · WhatsApp · PDF ----------
async function salin(t) { try { await navigator.clipboard.writeText(t); toast("Jawaban disalin beserta teks Arabnya"); return true; } catch (e) { toast("Tidak bisa menyalin di HP ini.", "err"); return false; } }
// pesan berteks Arab bisa sangat panjang untuk alamat wa.me → lewat lembar bagikan HP (pilih WhatsApp), teksnya utuh
async function kirimWa(t) {
  const q = encodeURIComponent(t);
  if (q.length > 16000 && navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  window.open("https://wa.me/?text=" + q, "_blank", "noopener");
}
// data: { tanya, t, sumber: [{sb, jd, ar, arti, tr, latin, sumber}], kutipan, doa, bab }
export function LembarPdf({ data, tutup }) {
  const [st, setSt] = useState({ siap: null, galat: "" }), [ke, setKe] = useState(0);
  useEffect(() => { if (!data) return; let hidup = true; setSt({ siap: null, galat: "" });
    jawabanPdf(data).then(f => hidup && setSt({ siap: f, galat: "" })).catch(e => hidup && setSt({ siap: null, galat: (e && e.message && e.message.length < 120 && e.message) || "PDF gagal dibuat. Coba lagi." })); return () => { hidup = false; }; }, [data, ke]);
  const f = st.siap, bisaKirim = f && navigator.canShare && navigator.canShare({ files: [f.file] });
  const simpan = async () => { await simpanFile(f.nama, f.blob); tutup(); };
  const kirim = async () => { try { await navigator.share({ files: [f.file], title: data.tanya }); tutup(); } catch (e) { if (!e || e.name !== "AbortError") toast("Tidak bisa mengirim dari HP ini. Simpan dulu PDF-nya.", "err"); } };
  const ukuran = f ? (f.blob.size > 1e6 ? (f.blob.size / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(f.blob.size / 1024)) + " KB") : "";
  return html`<${Sheet} open=${!!data} title="Jawaban jadi PDF" onClose=${tutup}>${data ? html`<div class="tk-pdf">
    <div class=${"tk-pdf-kartu" + (f ? "" : " susun")}><i aria-hidden="true">PDF</i><span><b class="tk-pdf-j">${data.tanya}</b><small class="tk-pdf-k" aria-live="polite">${st.galat ? "Gagal dibuat" : f ? `${f.halaman} halaman · ${ukuran} · teks Arab dan dalil ikut` : "Menyusun PDF…"}</small></span></div>
    ${st.galat ? html`<p class="galat">${st.galat}</p><button type="button" class="utama" onClick=${() => setKe(x => x + 1)}>Coba lagi</button>` : html`
      ${bisaKirim || !f ? html`<button type="button" class="utama wa" disabled=${!f} onClick=${kirim}><${Icon} n="send" s=${18} />Kirim ke WhatsApp atau lainnya</button>` : null}
      <button type="button" class=${bisaKirim || !f ? "" : "utama"} disabled=${!f} onClick=${simpan}><${Icon} n="download" s=${18} />Simpan PDF</button>`}</div>` : null}</${Sheet}>`;
}
export function TombolJawab({ data, onPdf }) {
  const [tersalin, setTersalin] = useState(false);
  const wa = () => teksWa(data.tanya, data.t, data.sumber || [], { kutipan: data.kutipan, doa: data.doa });
  const keSalin = async () => { if (await salin(wa().replace(/^_([^\n]*)_$/gm, "$1").replace(/^> /gm, "").replace(/\*([^*\n]+)\*/g, "$1"))) { setTersalin(true); setTimeout(() => setTersalin(false), 1800); } };
  return html`<div class="tk-bagi" role="group" aria-label="Bagikan jawaban">
    <button type="button" class="wa" onClick=${() => kirimWa(wa())}><i><${Icon} n="chat" s=${18} w=${2.3} /></i><span>WhatsApp</span></button>
    <button type="button" class="pdf" onClick=${() => onPdf(data)}><i><${Icon} n="file" s=${18} w=${2.3} /></i><span>PDF</span></button>
    <button type="button" class=${"salin" + (tersalin ? " ok" : "")} onClick=${keSalin}><i><${Icon} n=${tersalin ? "check" : "copy"} s=${18} w=${2.3} /></i><span>${tersalin ? "Tersalin" : "Salin"}</span></button></div>`;
}
// pengingat "bukan fatwa": selalu tampil (tidak bisa ditutup). data = jawabannya, untuk dikirim minta dicek ustadz
export function Pengingat({ data }) {
  const cek = () => kirimWa(mintaCek(teksWa(data.tanya, data.t, data.sumber || [], { kutipan: data.kutipan, doa: data.doa })));
  return html`<aside class="sj-ingat" role="note"><i aria-hidden="true"><${Icon} n="info" s=${17} w=${2.4} /></i><div><b>${PENGINGAT.judul}</b><p>${isiPengingat(data && (data.sumber || []))}</p>${data ? html`<button type="button" onClick=${cek}>Kirim untuk dicek</button>` : null}</div></aside>`;
}
// strip pendek di atas jawaban, supaya terbaca sebelum isinya
export const PengingatAtas = () => html`<p class="sj-ingat-atas"><${Icon} n="info" s=${15} w=${2.6} /><span><b>${PENGINGAT.judul}:</b> bukan fatwa, catatannya di bawah.</span></p>`;
// wajib dibaca sekali per akun di HP ini, sebelum membaca jawaban agama
const kunciPaham = () => "mq:paham-bukan-fatwa:" + (nav.user ? nav.user.kind + ":" + (nav.user.id || "") : "tamu");
const sudahPaham = k => { try { return localStorage.getItem(k) === "1"; } catch (e) { return false; } };
export function WajibPaham() {
  const k = kunciPaham(), [, segar] = useState(0), [lewat, setLewat] = useState("");
  if (lewat === k || sudahPaham(k)) return null;
  const paham = () => { try { localStorage.setItem(k, "1"); } catch (e) { } setLewat(k); segar(x => x + 1); };
  return html`<div class="sj-wajib" role="alertdialog" aria-modal="true" aria-labelledby="sj-wajib-j"><div>
    <i aria-hidden="true"><${Icon} n="info" s=${24} w=${2.4} /></i><h2 id="sj-wajib-j">Sebelum membaca jawaban</h2>
    <p>${PENGINGAT.isi}</p>
    <button type="button" class="utama" onClick=${paham}>Saya sudah baca dan paham</button>
    <button type="button" onClick=${() => nav.back()}>Kembali</button></div></div>`;
}
