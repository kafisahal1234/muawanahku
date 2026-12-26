// Santri di atas kotak masuk: mengintip lalu muncul dan melambai, melirik saat username diketik,
// menutup mata saat kata sandi diisi, mengintip saat kata sandi ditampilkan, sedih bila gagal, tertawa bila berhasil atau diketuk.
// Selama didiamkan ekspresi dan ucapannya berganti sendiri (AKSI), lalu ia turun dan mengintip lagi dari awal; begitu ada yang diketik, ikut ketikan lagi.
// Hiasan saja; cara masuk tidak berubah. Gambarnya dari pemilik, dipotong menjadi lapisan oleh tools/santri_masuk/.
// Letak memakai koordinat gambar asli (lebar 1162); tepi kotak di y = 860, kepala diperbesar lewat CSS.
import { html } from "htm/preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { DI_APP_IOS } from "./sidik.js";
const L = 1162, T = 860, D = "tamu/santri/", V = "?v=3", NAMA = ["badan", "leher", "kepala", "kedip", "senang", "sedih", "mata", "iris", "tutup", "sapa", "kaget", "mikir", "kerling", "malu"];
// Satu putaran: MASUK (mengintip, muncul, melambai) → beberapa AKSI acak → PULANG (pamit, turun) → MASUK lagi. [gerak, lama ms, ucapan]
const MASUK = [["ngintip", 1900, ["Eh, ada siapa ya?", "Ssst… ada yang datang!", "Masih di sini, kan?"]], ["datang", 2700, ["Assalamu'alaikum!", "Ahlan wa sahlan!"]]];
const PULANG = [["pamit", 1500, ["Sebentar ya…", "Aku sembunyi dulu!"]], ["turun", 700, [""]]];
const AKSI = [
  [["tutup", 1300, ["Cilukk…"]], ["intip", 1100, ["Ciluuuk…"]], ["geli", 1500, ["Baaa! Hehehe"]]],
  [["kaget", 2200, ["Masya Allah, ada tamu!", "Eh, kaget aku!"]], ["malu", 1900, ["Hehe, jadi malu"]]],
  [["mikir", 3000, ["Hmm… tadi mau apa ya?", "Hmm… sudah muroja'ah belum ya?", "Hmm… sandinya apa ya?"]], ["kerling", 1700, ["Oh iya, ingat!"]]],
  [["malu", 2500, ["Malu ah, dilihat terus", "Hehe… jangan dilihat terus"]]],
  [["kerling", 2200, ["Semangat ya!", "Yuk, masuk!"]]],
  [["joget", 2800, ["Yuk, masuk! Yuk!", "Senangnya hari ini!"]]],
  [["sedih", 2800, ["Kok belum masuk juga?", "Jangan lama-lama ya…"]], ["kerling", 1700, ["Hehe, bercanda!"]]],
  [["kantuk", 3600, ["Hoaaam… ngantuk", "Zzz… eh, tidak tidur kok!"]]],
], JEDA = 1500, BANYAK = 4;
// ucapan saat orangnya sedang berbuat sesuatu
const UCAP = { baca0: ["Siapa namanya?", "Tulis username-nya ya"], baca: ["Hmm, siapa ya ini?", "Oh, aku kenal!"], tutup: ["Aku tidak lihat, kok!", "Aman, aku tutup mata"], intip: ["Eh, kelihatan sedikit…"], sedih: ["Yah, belum bisa. Coba lagi ya!"], senang: ["Alhamdulillah, berhasil!"], geli: ["Hihihi, geli!", "Hahaha, sudah, sudah!", "Eh, jangan dicolek!"] };
const acak = a => a[Math.floor(Math.random() * a.length)];
const tenang = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const letak = (x0, y0, x1, y1) => `left:${x0 / L * 100}%;top:${y0 / T * 100}%;width:${(x1 - x0) / L * 100}%;height:${(y1 - y0) / T * 100}%`;
let siap = false, muat = null, tampil = 0;
// sudah tampil beberapa saat → boleh tertawa sebentar sebelum pindah; yang masuk cepat (sandi terisi otomatis) langsung lewat tanpa jeda
export const santriSiap = () => tampil > 0 && Date.now() - tampil > 2500;
const muatGambar = () => muat || (muat = Promise.all(NAMA.map(n => new Promise((ok, no) => { const g = new Image(); g.onload = ok; g.onerror = no; g.src = D + n + ".webp" + V; }))).then(() => { siap = true; }, e => { muat = null; throw e; }));
// bukaan kedua mata (clip-path, bukan mask: mask-image diblokir bila aplikasi dibuka dari berkas)
const BUKA = "clip-path:polygon(39.6% 71.3%,38.0% 73.8%,34.1% 74.5%,30.0% 75.2%,25.5% 75.9%,21.3% 74.8%,17.4% 72.0%,14.1% 68.1%,11.5% 63.1%,9.7% 58.9%,8.8% 55.4%,9.4% 49.7%,11.5% 41.9%,13.7% 35.5%,16.1% 30.6%,18.8% 27.0%,21.8% 24.9%,25.0% 24.5%,28.6% 26.0%,31.6% 30.6%,34.0% 38.4%,36.1% 47.9%,37.9% 59.2%,39.1% 67.0%,39.6% 71.3%,60.5% 65.2%,62.3% 56.7%,64.1% 48.9%,65.9% 41.8%,67.8% 35.8%,69.9% 30.9%,72.3% 27.7%,75.0% 26.3%,77.7% 27.7%,80.3% 31.9%,82.9% 37.2%,85.3% 43.6%,87.4% 50.3%,89.1% 57.4%,89.0% 63.1%,86.9% 67.3%,84.4% 71.2%,81.4% 74.8%,78.1% 76.9%,74.5% 77.6%,70.5% 77.2%,66.0% 75.8%,62.7% 73.7%,60.7% 70.9%,60.5% 65.2%);";
const U = n => `url(${D}${n}.webp${V})`, IRIS = `background-image:${U("iris")};`, MATA = `background-image:${U("mata")};`;
const G = ({ n, k, c }) => html`<img class=${c || ""} src=${D + n + ".webp" + V} style=${letak(...k)} alt="" draggable=${false} />`;
// Keyboard HP terbuka: halaman masuk dipaskan ke ruang yang tersisa di atas keyboard (kelas "ketik"), santri mengecil supaya tetap utuh terlihat.
// iPhone tidak mengecilkan halaman saat keyboard muncul, tetapi mendorongnya ke atas; karena itu ukurannya diambil dari visualViewport.
const SISA = 60; // latar kotak diteruskan ke balik keyboard yang tembus pandang
export function useKeyboardMasuk(ref) {
  useEffect(() => {
    const vv = window.visualViewport, el = ref.current; if (!vv || !el) return;
    // iPhone (Layar Utama atau aplikasi): elemen "fixed" kadang berhenti ±59px di atas tepi bawah layar, jadi tampak pita. Kelas "utuh" memakai tinggi layar penuh.
    const sisa = el.parentElement.offsetHeight - el.offsetHeight; if ((navigator.standalone === true || DI_APP_IOS) && sisa > 20 && sisa < 90) el.classList.add("utuh");
    let penuh = vv.height, lebar = vv.width, id = 0;
    const lepas = () => { el.classList.remove("ketik"); el.style.top = el.style.height = el.style.bottom = ""; el.style.removeProperty("--wk"); };
    const ukur = () => { id = 0;
      if (Math.abs(vv.width - lebar) > 40) { lebar = vv.width; penuh = vv.height; } penuh = Math.max(penuh, vv.height);
      const a = document.activeElement, isi = a && el.contains(a) && a.matches("input");
      if (!isi || vv.scale > 1.05 || penuh - vv.height < 120 || el.classList.contains("pc")) return lepas();
      el.classList.add("ketik"); el.style.top = vv.offsetTop + "px"; el.style.bottom = "auto"; el.style.height = vv.height + SISA + "px";
      const hero = el.querySelector(".l3-hero"), aman = parseFloat(getComputedStyle(hero).paddingTop) || 0; // garis jam di atas layar
      el.style.setProperty("--wk", Math.round(Math.max(90, Math.min(290, (hero.clientHeight - 26 - aman) / .86))) + "px"); };
    const nanti = () => { if (!id) id = requestAnimationFrame(ukur); };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(nanti); if (ro) ro.observe(el.querySelector(".l3-panel")); // kotak bertambah tinggi saat ada pesan salah
    vv.addEventListener("resize", nanti); vv.addEventListener("scroll", nanti); el.addEventListener("focusin", nanti); el.addEventListener("focusout", nanti);
    return () => { cancelAnimationFrame(id); if (ro) ro.disconnect(); vv.removeEventListener("resize", nanti); vv.removeEventListener("scroll", nanti); el.removeEventListener("focusin", nanti); el.removeEventListener("focusout", nanti); };
  }, []);
}
export function SantriMasuk({ gerak = "diam", huruf = 0 }) {
  const [ada, setAda] = useState(siap), [main, setMain] = useState(["ngintip", ""]), jam = useRef(0), [ketuk, setKetuk] = useState(0), jamKetuk = useRef(0); // main = gerak sendiri selama belum ada yang diketik
  const urut = useRef([]), ke = useRef(0), [ikut, setIkut] = useState(null), ucap = useRef(["", ""]); // ikut = mata mengikuti jari atau tetikus
  const lanjut = () => { jam.current = setTimeout(() => {
    if (++ke.current > BANYAK) { ke.current = 0; return putar([...PULANG, ...MASUK]); }
    if (!urut.current.length) urut.current = AKSI.map((a, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    putar(AKSI[urut.current.shift()]); }, JEDA); };
  const putar = langkah => { clearTimeout(jam.current); const [m, ...sisa] = langkah; setMain([m[0], acak(m[2])]); jam.current = setTimeout(() => { if (sisa.length) putar(sisa); else { setMain(["", ""]); if (!tenang()) lanjut(); } }, m[1]); };
  useEffect(() => { let id = 0, habis = 0;
    const pindah = e => { if (id) return; id = requestAnimationFrame(() => { id = 0; const w = document.querySelector(".sm-wajah"); if (!w) return; const b = w.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / 170, y = (e.clientY - b.top - b.height * .6) / 170, p = v => Math.max(-1, Math.min(1, v)).toFixed(2);
      setIkut([p(x), p(y)]); clearTimeout(habis); habis = setTimeout(() => setIkut(null), 1600); }); };
    addEventListener("pointermove", pindah); addEventListener("pointerdown", pindah);
    return () => { cancelAnimationFrame(id); clearTimeout(habis); removeEventListener("pointermove", pindah); removeEventListener("pointerdown", pindah); }; }, []);
  useEffect(() => { let hidup = true; muatGambar().then(() => hidup && setAda(true), () => { }); return () => { hidup = false; clearTimeout(jam.current); clearTimeout(jamKetuk.current); }; }, []);
  useEffect(() => { if (ada) { tampil = Date.now(); putar(tenang() ? MASUK.slice(1) : MASUK); } return () => { tampil = 0; }; }, [ada]);
  if (!ada) return null;   // gambar gagal dimuat: halaman masuk tetap seperti biasa
  const colek = ketuk > 0 && gerak !== "senang", k = colek ? "geli" : gerak === "diam" ? main[0] || "diam" : gerak;
  const mata = k === "diam" && ikut, lx = k === "baca" ? Math.min(1, huruf / 16) * 2 - 1 : mata ? ikut[0] : 0, ly = ["baca", "intip"].includes(k) ? 1 : mata ? ikut[1] : 0;
  const kunci = colek ? "geli" + ketuk : gerak === "baca" ? "baca" + (huruf ? "" : 0) : gerak; // ucapan berganti hanya saat keadaannya berganti
  if (ucap.current[0] !== kunci) ucap.current = [kunci, UCAP[kunci.replace(/^(geli)\d+$/, "$1")] ? acak(UCAP[kunci.replace(/^(geli)\d+$/, "$1")]) : ""];
  const kata = colek || gerak !== "diam" ? ucap.current[1] : main[1];
  return html`<div class=${"sm " + k + (mata ? " ikut" : "")} aria-hidden="true" style=${`--lx:${(+lx).toFixed(2)};--ly:${ly}`}>
    ${kata ? html`<div class="sm-kata" key=${k + kata} data-asli><span>${kata}</span></div>` : null}
    <div class="sm-tubuh"><div class="sm-muncul"><div class="sm-napas">
      <${G} n="leher" k=${[470, 440, 690, 635]} />
      <div class="sm-besar"><div class="sm-kepala" onClick=${() => { setKetuk(n => Math.abs(n) + 1); clearTimeout(jamKetuk.current); jamKetuk.current = setTimeout(() => setKetuk(n => -n), 1500); }}><${G} n="kepala" k=${[400, 25, 760, 505]} c="sm-wajah" />
        <div class="sm-mata" style=${MATA + BUKA + letak(472, 278, 700, 326)}><i style=${IRIS + "left:16.4%"}></i><i style=${IRIS + "left:65.9%"}></i></div>
        <${G} n="kedip" k=${[462, 262, 710, 338]} c="sm-kedip" /><${G} n="sedih" k=${[456, 216, 712, 482]} c="sm-sedih" /><${G} n="senang" k=${[456, 216, 712, 482]} c="sm-senang" />${["kaget", "mikir", "kerling", "malu"].map(n => html`<${G} n=${n} k=${[456, 216, 712, 482]} c=${"sm-raut r-" + n} />`)}<b class="sm-air"></b><b class="sm-air dua"></b></div></div>
      <${G} n="badan" k=${[0, 470, 1162, 1130]} /></div></div>
      <${G} n="tutup" k=${[-38, 78, 735, 1109]} c="sm-tgn smki" /><${G} n="tutup" k=${[429, 78, 1202, 1109]} c="sm-tgn smka" /><${G} n="sapa" k=${[735, 225, 1407, 1121]} c="sm-sapa" /></div></div>`;
}
