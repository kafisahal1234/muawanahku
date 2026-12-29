// v8.50 Coretan di pembaca kitab Maktabah (permintaan pengguna 22 Des 2026, contoh: Mujadid Turats):
// - Stabilo per kata (seret di atas kata) dengan 5 warna; Pena (garis/coretan bebas) 6 warna × 3 ketebalan.
// - Bilah alat: Geser (menggulir halaman) · Stabilo/Pena · Hapus · Urung · Selesai.
// - Bendera = laporkan salah ketik: ketuk kata yang salah → tulis perbaikan → mk_koreksiKitab (dibaca pengelola).
// Disimpan di HP lalu ikut akun (coret_akun.js): mq:mk-stb:<k> {"i-j": {w: warna}}, mq:mk-pena:<k> {i: [{c, w, W, p:[[x,y]]}]}, mq:mk-lapor:<k> (riwayat laporan).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, SubHeader, Confirm, Empty, Kerangka } from "./ui.js";
import { S, toast } from "./store.js";
import { dengarTerbaru, tulisDoc, hapusDoc } from "./cloud.js";
import { me } from "./common.js";

export const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const hapusHarakat = t => (t || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

export const WARNA_STB = [["Kuning", "#FFE073"], ["Hijau", "#B4E7A8"], ["Merah muda", "#F9B5CF"], ["Biru", "#A8D7FF"], ["Oranye", "#FFC47E"]];
export const WARNA_RUJUK = "#FFD43B"; // stabilo sementara untuk bagian yang dirujuk (tanda_rujuk.js), tidak disimpan
const warnaHl = c => (c === "r" ? WARNA_RUJUK : WARNA_STB[c][1]);
export const WARNA_PENA = [["Hitam", "#16181D"], ["Merah", "#E03A3A"], ["Biru", "#2F6BDE"], ["Hijau", "#24974A"], ["Ungu", "#8A4CD6"], ["Oranye", "#F08A1C"]];
export const TEBAL = [["Tipis", 2], ["Sedang", 4], ["Tebal", 7]];

// pecah teks menjadi kata (indeks tetap sama dengan/tanpa harakat)
export function pecahKata(t, mulai = 0) {
  let i = mulai;
  return (t || "").split(/(\s+)/).filter(x => x !== "").map(x => (/^\s+$/.test(x) ? { s: x } : { w: x, i: i++ }));
}
export const jumlahKata = t => pecahKata(t).filter(x => x.w != null).length;
export const sisaKurung = t => Math.max(0, ((t || "").match(/[(﴿]/g) || []).length - ((t || "").match(/[)﴾]/g) || []).length);

function potongMatan(s, dalam0) {
  const out = []; let dalam = dalam0, biasa = "", matan = "";
  const tutup = () => { if (biasa) { out.push(biasa); biasa = ""; } if (matan) { out.push(html`<span class="mk-matan">${matan}</span>`); matan = ""; } };
  pecahKata(s).forEach(x => {
    if (x.s != null) { if (matan) matan += x.s; else biasa += x.s; return; }
    const tebal = dalam > 0 || /[(﴿]/.test(x.w);
    dalam = Math.max(0, dalam + (x.w.match(/[(﴿]/g) || []).length - (x.w.match(/[)﴾]/g) || []).length);
    if (tebal) { if (!matan) tutup(); matan += x.w; }
    else { if (matan) { const sp = (matan.match(/\s+$/) || [""])[0]; if (sp) matan = matan.slice(0, -sp.length); tutup(); biasa = sp; } biasa += x.w; }
  });
  tutup(); return out;
}
// teks Arab per kata: matan dalam kurung tebal, stabilo per kata
// v8.70 rapat = tanpa alat coretan & tanpa stabilo: teks ditulis utuh (hanya matan yang dibungkus), bukan satu elemen per kata.
// Satu halaman syarah bisa ratusan kata; ini membuat kitab jauh lebih cepat dibuka di HP.
export function KataAr({ t, atur, warna, mulai = 0, dalam0 = 0, rapat }) {
  const s = atur.harakat ? t : hapusHarakat(t);
  if (rapat && !(warna && Object.keys(warna).length)) return potongMatan(s, dalam0);
  const tok = pecahKata(s, mulai), c = i => (warna ? warna[i] : undefined);
  let dalam = dalam0;
  return tok.map((x, n) => {
    if (x.s != null) {
      const a = tok[n - 1], b = tok[n + 1], ca = a && c(a.i), cb = b && c(b.i);
      return ca != null && ca === cb ? html`<span class="mk-ws" style=${"--hl:" + warnaHl(ca)}>${x.s}</span>` : x.s;
    }
    const tebal = dalam > 0 || /[(﴿]/.test(x.w);
    dalam = Math.max(0, dalam + (x.w.match(/[(﴿]/g) || []).length - (x.w.match(/[)﴾]/g) || []).length);
    const w = c(x.i);
    return html`<span class=${"mk-w" + (tebal ? " mk-matan" : "") + (w != null ? " hl" : "") + (w === "r" ? " rj" : "")} data-w=${x.i} style=${w != null ? "--hl:" + warnaHl(w) : null}>${x.w}</span>`;
  });
}

// lapisan coretan pena di atas satu halaman
const jalur = (p, s) => {
  if (!p.length) return "";
  const q = p.map(([x, y]) => [x * s, y * s]);
  if (q.length < 3) return "M" + q.map(a => a.join(" ")).join("L") + (q.length === 1 ? "l.1 .1" : "");
  let d = "M" + q[0].join(" ");
  for (let i = 1; i < q.length - 1; i++) { const m = [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2]; d += `Q${q[i][0]} ${q[i][1]} ${m[0]} ${m[1]}`; }
  return d + "L" + q[q.length - 1].join(" ");
};
export function LapisPena({ garis, lw, kini }) {
  const l = [...(garis || []), ...(kini ? [kini] : [])];
  if (!l.length) return null;
  return html`<svg class="mk-pena" aria-hidden="true">${l.map(g => { const s = lw && g.W ? lw / g.W : 1;
    return html`<path d=${jalur(g.p, s)} stroke=${WARNA_PENA[g.c] ? WARNA_PENA[g.c][1] : "#16181D"} stroke-width=${g.w * s} fill="none" stroke-linecap="round" stroke-linejoin="round" />`; })}</svg>`;
}

// bilah alat bawah
export function BilahAlat({ alat, mode, setMode, warna, setWarna, tebal, setTebal, bisaUrung, urung, selesai }) {
  const stb = alat === "stabilo", daftar = stb ? WARNA_STB : WARNA_PENA;
  const tombol = (id, ikon, label, f, kelas = "") => html`<button type="button" class=${"mk-ab-t" + (mode === id ? " on" : "") + kelas} onClick=${f || (() => setMode(id))}><${Icon} n=${ikon} s=${23} w=${1.9} /><span>${label}</span></button>`;
  return html`<div class="mk-ab" role="toolbar" aria-label=${stb ? "Alat stabilo" : "Alat pena"}>
    ${mode !== "geser" ? html`<div class="mk-ab-w">${daftar.map(([n, c], i) => html`<button type="button" class=${"mk-ab-c" + (warna === i ? " on" : "")} style=${"--c:" + c} aria-label=${n} onClick=${() => { setWarna(i); if (mode === "hapus") setMode("pakai"); }}></button>`)}</div>` : null}
    ${!stb && mode === "pakai" ? html`<div class="mk-ab-tb">${TEBAL.map(([n, w], i) => html`<button type="button" class=${tebal === i ? "on" : ""} onClick=${() => setTebal(i)}><i style=${`width:${w + 6}px;height:${w + 6}px`}></i>${n}</button>`)}</div>` : null}
    <div class="mk-ab-r">
      ${tombol("geser", "tangan", "Geser")}
      ${tombol("pakai", stb ? "stabilo" : "pen", stb ? "Stabilo" : "Pena")}
      ${tombol("hapus", "penghapus", "Hapus")}
      <button type="button" class="mk-ab-t" disabled=${!bisaUrung} onClick=${urung}><${Icon} n="urung" s=${23} w=${1.9} /><span>Urung</span></button>
      <button type="button" class="mk-ab-t ok" onClick=${selesai}><${Icon} n="check" s=${23} w=${2.2} /><span>Selesai</span></button>
    </div></div>`;
}

// ---------- laporkan salah ketik ----------
const namaSaya = () => { const u = nav.user; if (!u) return ""; if (u.kind === "staff") { const m = me(); return (m && (m.nama || m.panggilan)) || "Ustadz"; } return u.kind === "wali" ? "Wali santri" : ""; };
export const pelakuSaya = () => { const u = nav.user; return !u || u.kind === "tamu" ? "" : u.kind === "wali" ? "w_" + u.id : u.id; };
export function LembarLapor({ m, k, h, i, tutup }) {
  const [pilih, setPilih] = useState({}), [langkah, setLangkah] = useState(1), [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false);
  const blok = h.blok.map(b => (b.ar ? [b.ar] : b.bait || [])).flat();
  const semua = []; blok.forEach((t, bi) => pecahKata(t).forEach(x => { if (x.w != null) semua.push({ id: bi + ":" + x.i, w: x.w }); }));
  const dipilih = semua.filter(x => pilih[x.id]).map(x => x.w);
  const kirimLaporan = async () => {
    if (!teks.trim() && !dipilih.length) { toast("Tulis apa yang salah", "info"); return; }
    if (!pelakuSaya()) { toast("Masuk dengan akun pondok untuk mengirim laporan", "info"); return; }
    setKirim(true);
    const d = { k, judul: m.judul.slice(0, 120), hal: i + 1, n: h.n, kata: dipilih.slice(0, 30).map(x => x.slice(0, 60)), teks: teks.trim().slice(0, 600), oleh: pelakuSaya(), nama: namaSaya().slice(0, 80), ts: Date.now() };
    const id = k + "_" + h.n + "_" + d.oleh.replace(/[^\w-]/g, "").slice(0, 30) + "_" + d.ts.toString(36);
    try {
      if (S.cloud) await tulisDoc("koreksiKitab", id, d);
      else { const l = LS.baca("mq:koreksi-lokal", []); l.unshift({ id, ...d }); LS.tulis("mq:koreksi-lokal", l.slice(0, 100)); }
      const r = LS.baca("mq:mk-lapor:" + k, []); r.unshift({ i, kata: d.kata, teks: d.teks, ts: d.ts }); LS.tulis("mq:mk-lapor:" + k, r.slice(0, 50));
      toast("Laporan terkirim. Jazakallah khairan", "ok"); tutup();
    } catch (e) { setKirim(false); toast("Gagal mengirim. Periksa sinyal lalu coba lagi", "error"); }
  };
  if (langkah === 1) return html`<${Sheet} open=${true} title="Laporkan salah ketik" onClose=${tutup}><div class="mk-lp">
    <p class="mk-atur-ket">Ketuk kata yang salah di halaman ini (boleh lebih dari satu). Kata yang dipilih berwarna kuning.</p>
    <div class="mk-lp-teks" dir="rtl">${blok.map((t, bi) => html`<p>${pecahKata(t).map(x => x.w == null ? x.s
      : html`<button type="button" class=${"mk-lp-w" + (pilih[bi + ":" + x.i] ? " on" : "")} onClick=${() => setPilih({ ...pilih, [bi + ":" + x.i]: !pilih[bi + ":" + x.i] })}>${x.w}</button>`)}</p>`)}</div>
    <div class="mk-aksi2"><button type="button" class="mk-tb2 abu" onClick=${tutup}>Batal</button><button type="button" class="mk-tb2 biru-p" disabled=${!dipilih.length} onClick=${() => setLangkah(2)}>Lanjut${dipilih.length ? ` (${dipilih.length})` : ""}</button></div>
    <button type="button" class="mk-lp-langsung" onClick=${() => setLangkah(2)}>Tidak tahu lafaz pastinya, langsung tulis laporan</button></div></${Sheet}>`;
  return html`<${Sheet} open=${true} title="Apa yang salah?" onClose=${tutup}><div class="mk-lp">
    <p class="mk-atur-ket">${m.judul} · hlm ${i + 1}</p>
    ${dipilih.length ? html`<div class="mk-lp-pilih" dir="rtl">${dipilih.join(" ")}</div>` : null}
    <textarea rows="4" maxlength="600" value=${teks} onInput=${e => setTeks(e.target.value)} placeholder="Tulis kenapa salah, atau tulis lafaz yang benar (mis. seharusnya: …)"></textarea>
    <div class="mk-aksi2"><button type="button" class="mk-tb2 abu" onClick=${() => setLangkah(1)}>Kembali</button><button type="button" class="mk-tb2 biru-p" disabled=${kirim} onClick=${kirimLaporan}>${kirim ? "Mengirim…" : "Kirim laporan"}</button></div>
    <p class="mk-lp-cat">Laporan dibaca pengelola kitab pondok (Admin, Mudir, Wadir). Perbaikan dilakukan setelah dicek ustadz.</p></div></${Sheet}>`;
}

// ---------- layar pengelola: laporan salah ketik ----------
const waktu = ms => { const m = (Date.now() - ms) / 60e3; return m < 1 ? "baru saja" : m < 60 ? Math.floor(m) + " menit lalu" : m < 1440 ? Math.floor(m / 60) + " jam lalu" : Math.floor(m / 1440) + " hari lalu"; };
export function KoreksiKitab() {
  useApp();
  const [l, setL] = useState(null), [hapus, setHapus] = useState(null);
  useEffect(() => {
    if (!S.cloud) { setL(LS.baca("mq:koreksi-lokal", [])); return; }
    return dengarTerbaru("koreksiKitab", "ts", 300, (d, e) => setL(e ? [] : d || []));
  }, []);
  const selesai = async d => {
    try { if (S.cloud) await hapusDoc("koreksiKitab", d.id); else LS.tulis("mq:koreksi-lokal", LS.baca("mq:koreksi-lokal", []).filter(x => x.id !== d.id)); }
    catch (e) { toast("Gagal menghapus", "error"); return; }
    setL((l || []).filter(x => x.id !== d.id)); setHapus(null); toast("Ditandai selesai", "ok");
  };
  const urut = (l || []).slice().sort((a, b) => b.ts - a.ts);
  return html`<div class="scr"><${SubHeader} title="Laporan salah ketik" sub=${l ? (urut.length ? `${urut.length} laporan` : "Tidak ada laporan") : "Memuat…"} />
    <div class="wrap mk-ko">
      <p class="mk-atur-ket">Dikirim pembaca dari tombol bendera di halaman kitab. Cek di cetakan asli, perbaiki teksnya, lalu tandai selesai.</p>
      ${!l ? html`<${Kerangka} n=${3} />` : !urut.length ? html`<${Empty} icon="flag" t="Belum ada laporan salah ketik." />`
        : urut.map(d => html`<div class="card mk-ko-k">
          <div class="mk-ko-a"><b>${d.judul}</b><span>hlm ${d.hal} · ${waktu(d.ts)}</span></div>
          ${(d.kata || []).length ? html`<div class="mk-lp-pilih" dir="rtl">${d.kata.join(" ")}</div>` : null}
          ${d.teks ? html`<p class="mk-ko-t">${d.teks}</p>` : null}
          <p class="mk-ko-o">Pelapor: ${d.nama || d.oleh}</p>
          <div class="mk-aksi2"><button type="button" class="mk-tb2 biru" onClick=${() => nav.go("maktabahBaca", { k: d.k, n: d.n })}>Buka halaman</button>
            <button type="button" class="mk-tb2 hijau" onClick=${() => setHapus(d)}>Selesai</button></div></div>`)}
    </div>
    ${hapus ? html`<${Confirm} open=${true} title="Tandai selesai?" msg="Laporan ini dihapus dari daftar." ok="Selesai" onOk=${() => selesai(hapus)} onCancel=${() => setHapus(null)} />` : null}</div>`;
}
export const angka = angkaArab;
