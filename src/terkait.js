// Video & artikel terkait di bawah jawaban, halaman soal, dan info kitab. Tautannya dipilih per soal (tools/terkait),
// hanya judul dan alamat. Video diputar di layar tonton aplikasi, artikel dibuka di situsnya. Admin bisa menyembunyikan video.
import { useState, useEffect } from "preact/hooks";
import { html, nav, Icon, useSinyal } from "./ui.js";
import { muatPaket, paket } from "./paket.js";
import { titipVideo, videoTersembunyi, GambarYT, namaSumber } from "./video.js";
import { SUMBER } from "./artikel.js";

const SITUS = { "tafsiralquran.id": "Tafsir Al Quran", "bincangmuslimah.com": "Bincang Muslimah", "islampos.com": "Islampos", "islami.co": "Islami.co", "dalamislam.com": "DalamIslam", "ibtimes.id": "IBTimes", "muhammadiyah.or.id": "Muhammadiyah", "muijatim.or.id": "MUI Jawa Timur", "jaringansantri.com": "Jaringan Santri", "zakat.or.id": "Dompet Dhuafa", "dompetdhuafa.org": "Dompet Dhuafa", "sidogiri.net": "Pondok Sidogiri", "fatwatarjih.or.id": "Fatwa Tarjih Muhammadiyah", "nujateng.com": "NU Jawa Tengah", "dsnmui.or.id": "DSN-MUI", "halalmui.org": "LPPOM MUI", "suaramuhammadiyah.id": "Suara Muhammadiyah", "annur2.net": "Pondok An-Nur II", "nurulhayat.org": "Nurul Hayat", "mubadalah.id": "Mubadalah", "hidayatullah.or.id": "Hidayatullah" };
const situs = u => { const h = (String(u).split("/")[2] || "").replace(/^(www|web)\./, ""); return SITUS[h] || h; };
const lama = d => { const m = Math.max(1, Math.round(d / 60)); return m < 60 ? m + " menit" : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ""}`; };
export const siapkanTerkait = () => muatPaket("terkait").catch(() => null);
const dariPaket = (id, k) => { const P = paket("terkait"), x = P && id && P.TERKAIT[id]; if (!x) return { v: [], a: [] };
  return { v: x[0].map(([i, j, c, d]) => ({ i, j, s: "luar", sn: P.CHANNEL[c], k, t: 0, d })).filter(v => !videoTersembunyi(v.i)), a: x[1].map(([u, j]) => ({ u, j })) }; };

// id = id soal atau "kitab:<k>". video/artikel = tambahan dari daftar kajian aplikasi, mengisi tempat yang masih kosong
export function Terkait({ id, kategori = "fiqih", video = [], artikel = [], maks = 3, buka = 2 }) {
  const [, segar] = useState(0), [semua, setSemua] = useState(false), sinyal = useSinyal();
  useEffect(() => { let hidup = true; if (!paket("terkait")) siapkanTerkait().then(() => hidup && segar(x => x + 1)); return () => { hidup = false; }; }, []);
  useEffect(() => setSemua(false), [id]);
  if (!sinyal) return null; // tanpa internet keduanya tidak bisa dibuka
  const P = dariPaket(id, kategori), isi = (l, tambah, kunci) => [...l, ...tambah.filter(x => !l.some(y => y[kunci] === x[kunci]))].slice(0, maks);
  const v = isi(P.v, video, "i"), a = isi(P.a, artikel, "u"); if (!v.length && !a.length) return null;
  const nv = semua ? v.length : buka, na = semua ? a.length : buka, sisa = Math.max(0, v.length - nv) + Math.max(0, a.length - na);
  return html`<section class="tr"><h3>${v.length && a.length ? "Video dan artikel terkait" : v.length ? "Video terkait" : "Artikel terkait"}</h3>
    <div class=${"tr-isi" + (v.length && a.length ? " dua" : "")}>
      ${v.length ? html`<div class="tr-l">${v.slice(0, nv).map(x => html`<button type="button" class="tr-v" key=${x.i} onClick=${() => { titipVideo(v); nav.go("videoTonton", { i: x.i }); }}><span class="tr-g"><${GambarYT} i=${x.i} /><i aria-hidden="true"><${Icon} n="play" s=${15} w=${2.6} /></i></span><span class="tr-t"><b>${x.j}</b><small>${namaSumber(x)}${x.d ? ", " + lama(x.d) : ""}</small></span></button>`)}</div>` : null}
      ${a.length ? html`<div class="tr-l">${a.slice(0, na).map(x => html`<a class="tr-a" key=${x.u} href=${x.u} target="_blank" rel="noopener noreferrer"><span class="tr-t"><b>${x.j}</b><small>${x.s && SUMBER[x.s] ? SUMBER[x.s][0] || situs(x.u) : situs(x.u)}</small></span><${Icon} n="external" s=${16} /></a>`)}</div>` : null}
    </div>
    ${sisa ? html`<button type="button" class="tr-lagi" onClick=${() => setSemua(true)}>Tampilkan ${sisa} lagi</button>` : null}
    <p>Dari luar aplikasi, pendapatnya bisa berbeda dengan kitab yang dirujuk.</p></section>`;
}
