// v9.47 Main bersama keluarga: 2 sampai 4 orang bergantian di satu HP, tiap pemain memilih soal Anak, Remaja, atau Dewasa.
// Yang dihitung adalah hasil bersama (tidak ada yang kalah). Nama pemain hanya disimpan di HP ini (mq:kuis-keluarga).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { pasangHuruf } from "./quran.js";
import { useKuis } from "./kuis_rupa.js";
import { bunyi, bicara, sorakBenar, semangat, hentiAyat } from "./kuis_suara.js";
import { catatMain, klaimMisi, catatMisi, getar, puji, Panggung, Rayakan } from "./kuis_dasar.js";
import { Pohon } from "./kebun.js";
import { GOL, rapikanNama } from "./kuis_gol.js";
import { GambarGol } from "./kuis_papan.js";
import { BarisJuara } from "./kuis_juara.js";
import { susunSoal, TanyaSoal, JawabSoal, useBacakan } from "./kuis_level.js";

const KUNCI = "mq:kuis-keluarga", SOAL = 4, WARNA = ["#0E6B5D", "#B5476B", "#2F7FC1", "#A2561C"];
const AWAL = [{ n: "Ayah", g: "dewasa" }, { n: "Ibu", g: "dewasa" }, { n: "Kakak", g: "remaja" }, { n: "Adik", g: "anak" }];
const baca = () => { try { const l = JSON.parse(localStorage.getItem(KUNCI) || "null"); if (Array.isArray(l) && l.length >= 2 && l.length <= 4 && l.every(x => x && typeof x.n === "string" && GOL.some(g => g.id === x.g))) return l; } catch (e) { } return AWAL.map(x => ({ ...x })); };
let _k = null; // permainan yang sedang berjalan

export function KuisKeluarga() {
  useApp(); pasangHuruf(); const { H, err } = useKuis(), [, u] = useState(0), segar = () => u(n => n + 1);
  useEffect(() => { window.scrollTo(0, 0); }, [_k && _k.i, _k && _k.fase]);
  if (!H) return html`<div class="kl qz" style="--kw:#2F6F8F"><${Panggung} judul="Main bersama keluarga" /><div class="wrap qz-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  return !_k ? html`<${Siapkan} H=${H} segar=${segar} />` : _k.fase === "hasil" ? html`<${Hasil} k=${_k} segar=${segar} />` : _k.fase === "giliran" ? html`<${Giliran} k=${_k} segar=${segar} />` : html`<${Main} k=${_k} segar=${segar} key=${_k.i} />`;
}
function Siapkan({ H, segar }) {
  const [l, setL] = useState(baca), ubah = (i, x) => setL(l.map((p, j) => (j === i ? { ...p, ...x } : p)));
  const mulai = () => {
    const p = l.map((x, i) => ({ g: x.g, n: rapikanNama(x.n) || `Pemain ${i + 1}`, w: WARNA[i], ok: 0 })); try { localStorage.setItem(KUNCI, JSON.stringify(p.map(({ n, g }) => ({ n, g })))); } catch (e) { }
    const pakai = new Set(), sd = Date.now() & 0x7fffffff, per = p.map((x, i) => { const c = [...susunSoal(H, "campur", 0, sd + i * 977, x.g, SOAL + 3), ...susunSoal(H, "campur", 0, sd + i * 977 + 31, x.g, SOAL + 3)], q = []; c.forEach(y => { if (q.length < SOAL && !pakai.has(y.kunci)) { pakai.add(y.kunci); q.push(y); } }); return q; });
    const urut = []; for (let r = 0; r < SOAL; r++) p.forEach((_, i) => { if (per[i][r]) urut.push({ p: i, q: per[i][r] }); });
    _k = { p, urut, i: 0, jw: [], poin: 0, fase: "giliran" }; bunyi("pilih"); segar(); };
  return html`<div class="kl qz" style="--kw:#2F6F8F"><${Panggung} judul="Main bersama keluarga"><div class="qz-sapa"><h2>Siapa saja yang main?</h2><p>HP diberikan bergantian. Tiap orang menjawab ${SOAL} soal pilihannya: Anak, Remaja, atau Dewasa.</p></div></${Panggung}>
    <div class="wrap qz-isi"><div class="qk-l">${l.map((x, i) => html`<div class="qk-p" key=${i} style=${`--kw:${WARNA[i]}`}><div class="a"><${GambarGol} g=${x.g} s=${44} /><input type="text" value=${x.n} maxlength="14" autocomplete="off" aria-label=${`Nama pemain ${i + 1}`} onInput=${e => ubah(i, { n: e.currentTarget.value })} />${l.length > 2 ? html`<button type="button" class="x" aria-label=${`Hapus ${x.n || "pemain"}`} onClick=${() => setL(l.filter((_, j) => j !== i))}><${Icon} n="x" s=${20} w=${2.4} /></button>` : null}</div>
        <div class="qz-seg" role="group" aria-label=${`Soal untuk ${x.n}`}>${GOL.map(g => html`<button type="button" key=${g.id} class=${x.g === g.id ? "on" : ""} aria-pressed=${x.g === g.id} onClick=${() => ubah(i, { g: g.id })}>${g.n}</button>`)}</div></div>`)}</div>
      ${l.length < 4 ? html`<button type="button" class="kl-kedua" onClick=${() => setL([...l, AWAL.find(a => !l.some(x => x.n === a.n)) || { n: "", g: "anak" }])}>Tambah pemain</button>` : null}
      <button type="button" class="kl-lanjut" onClick=${mulai}>Mulai main</button><p class="qz-ket">Nama hanya disimpan di HP ini.</p></div></div>`;
}
const berhenti = segar => () => { hentiAyat(); _k = null; segar(); };
const ruas = k => k.urut.map((_, i) => { const j = k.jw[i]; return j ? (j.ok ? "ok" : "no") : i === k.i ? "kini" : ""; });
function Giliran({ k, segar }) {
  const p = k.p[k.urut[k.i].p]; useEffect(() => { const w = setTimeout(() => bicara("Giliran berikutnya!"), 350); return () => clearTimeout(w); }, [k.i]);
  return html`<div class="kl qz qk-g" style=${`--kw:${p.w}`}><${Panggung} judul="Main bersama keluarga" onBack=${berhenti(segar)} ruas=${ruas(k)} label=${`Soal ${k.i + 1} dari ${k.urut.length}`}><div class="qk-giliran"><${GambarGol} g=${p.g} s=${120} /><p>Giliran</p><h2>${p.n}</h2><button type="button" class="qz-kuning" onClick=${() => { bunyi("ketuk"); k.fase = "main"; segar(); }}>Siap</button></div></${Panggung}></div>`;
}
function Main({ k, segar }) {
  const { p: ip, q } = k.urut[k.i], p = k.p[ip], jw = k.jw[k.i]; useBacakan(jw ? null : q, p.g === "anak");
  const jawab = j => { if (k.jw[k.i]) return; k.jw[k.i] = j; if (j.ok) { p.ok++; k.poin += 10; getar(12); bunyi("benar", Math.min(5, p.ok)); if (!(q.sebut && bicara(q.sebut, false, 0.35))) sorakBenar(1); } else { getar(20); bunyi("salah"); semangat(); } segar(); };
  const lanjut = () => { hentiAyat(); bunyi("ketuk"); if (k.i < k.urut.length - 1) { k.i++; k.fase = "giliran"; } else { const n = k.jw.filter(j => j.ok).length, t = k.urut.length; k.fase = "hasil"; k.naik = catatMain(k.poin); catatMisi("g"); klaimMisi(); k.h = { b: n >= t * 0.85 ? 3 : n >= t * 0.6 ? 2 : 1 }; } segar(); };
  return html`<div class="kl kl-m qz" style=${`--kw:${p.w}`}><${Panggung} judul=${`Giliran ${p.n}`} onBack=${berhenti(segar)} ruas=${ruas(k)} label=${`Soal ${k.i + 1} dari ${k.urut.length}`}><${TanyaSoal} q=${q} jw=${jw} /></${Panggung}>
    <div class="wrap qz-isi qz-jawab"><${JawabSoal} q=${q} jw=${jw} onJawab=${jawab} /></div>
    ${jw ? html`<div class=${"kl-kaki" + (jw.ok ? " ok" : "")} role="status"><div><p class="kl-kaki-j"><b>${jw.ok ? puji(k.i, 1) : "Belum tepat"}</b>${jw.ok ? html`<span>+10 poin</span>` : null}</p>${q.j ? html`<p>${q.j}</p>` : !jw.ok && q.k === "p" ? html`<p>Jawabannya ditandai hijau.</p>` : null}<small>${q.s}</small><button type="button" class="kl-lanjut" onClick=${lanjut}>${k.i < k.urut.length - 1 ? "Giliran berikutnya" : "Lihat hasil"}</button></div></div>` : null}</div>`;
}
function Hasil({ k, segar }) {
  const n = k.jw.filter(j => j.ok).length, t = k.urut.length, per = i => k.urut.filter(x => x.p === i).length;
  return html`<div class="kl qz kl-hs" style="--kw:#2F6F8F"><${Panggung} judul="Hasil keluarga" onBack=${berhenti(segar)} kelas="hasil"><${Rayakan} h=${k.h} tingkat=${k.naik} /><div class="qk-hasil"><div class="qz-tumbuh"><${Pohon} t="rukun" bt=${[3, 3, k.h.b, k.h.b, k.h.b]} kelas="besar" /></div><h2>${n} dari ${t} benar</h2><p>${n === t ? "MasyaAllah, semua soal terjawab benar." : "Dikerjakan bersama-sama. Alhamdulillah."} +${k.poin} poin</p></div></${Panggung}>
    <div class="wrap qz-isi"><ul class="qk-skor">${k.p.map((p, i) => html`<li key=${i} style=${`--kw:${p.w}`}><${GambarGol} g=${p.g} s=${40} /><b>${p.n}</b><span aria-label=${`${p.ok} dari ${per(i)} benar`}>${Array.from({ length: per(i) }, (_, j) => html`<i key=${j} class=${j < p.ok ? "on" : ""}></i>`)}</span><em>${p.ok}/${per(i)}</em></li>`)}</ul>
      <${BarisJuara} /><button type="button" class="kl-lanjut" onClick=${berhenti(segar)}>Main lagi</button><button type="button" class="kl-kedua" onClick=${() => { _k = null; nav.back(); }}>Kembali ke kuis</button></div></div>`;
}
