// Tarik ke bawah untuk memperbarui (seperti aplikasi bank): saat layar sudah di paling atas,
// geser jari ke bawah → muncul putaran di bagian atas → lepas → data disegarkan.
import { S, sambungUlang, toast, segarkanTampilan } from "./store.js";
import { gulirEl } from "./gulir.js";
import { nav } from "./ui.js";

const BATAS = 70, TAHAN = 58, MAKS = 120;
// Tarik berlaku di Beranda dan layar yang isinya dibaca (daftar, rekap, kabar). Layar isian sengaja tidak ikut,
// supaya ketikan atau centang yang belum disimpan tidak terganggu.
const TAB_BACA = new Set(["home", "kabarTab", "kabar", "jadwal", "riwayat", "hafalan", "ananda"]);
const LAYAR_BACA = new Set(("tahfidz setorList manzilList tasmiList ujianList progres tahsinList rekapTahsin asramaSaya khidmahRiwayat rekapKhidmah hafalanBulan " +
  "mapel absenGuru absenGuruRekap laporanMapel absenKelasPilih jurnalPilih nilaiPilih rekapKelasPilih rekapKelas silabus papanKelengkapan papanRinci kurikulum kinerjaGuru rekapKehadiran rekapNilai rankingPrestasi rekapIzinGuru " +
  "kesantrian izinView bapView histori rekapIzin rekapPelanggaran rekapMotd pengelolaan kinerjaTahfidz rekapHalaqah peringkat rekapTasmi bawahKkm hariIni kinerja kinerjaAll alpaBeruntun pantauan " +
  "yyTahfidz yyKurikulum yyKesantrian yySdm santri raporList rekap waliRekap rekapDetail rekapTahfidz rekapMapel rekapAsrama rekapKesantrian laporan laporanBaca laporanBagian " +
  "kabar kabarSemua kabarProfil kabarAktivitas kabarPost kabarTamu kotakNotif izinAjuan dokumen artikel jadwalSaya riwayatSaya").split(" "));
const bolehDiSini = () => (nav.top ? LAYAR_BACA.has(nav.top.screen) : TAB_BACA.has(nav.tab));
const BUILD = typeof __BUILD__ !== "undefined" ? __BUILD__ : "";
const DILEWATI = "input,textarea,select,[contenteditable],.foto-lb,.pad-box,.sheet,.modal,[role=dialog],.no-tarik,.bnav,.hscroll,.chips,.tbl-wrap,.scroll-x,.seg,[data-tanpa-tarik],.sv,.sn,.qr-pager,.ig-ks-bg,.sb-track";

let ind, y0 = 0, x0 = 0, tarik = 0, aktif = false, terkunci = false, sibuk = false;

function indikator() {
  if (ind && document.body.contains(ind)) return ind;
  ind = document.createElement("div"); ind.className = "ptr"; ind.setAttribute("aria-hidden", "true");
  // tanda ۞ (rub' al-hizb) seperti di mushaf: dua persegi bersilang + titik emas
  ind.innerHTML = '<span class="ptr-sp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">' +
    '<rect x="5.5" y="5.5" width="13" height="13"/><rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="3" fill="#F2C14E" stroke="none"/></svg></span>';
  document.body.appendChild(ind); return ind;
}
const isi = () => document.querySelector(".app > .scr");
// Bagian kepala (salam/judul) tetap di tempat; yang turun hanya kartu ke bawah. Ruang hijau di bawah kepala memanjang.
let kepala = null, padAsli = 0, celahAsli = 0;
function siapkan() {
  const s = isi(); kepala = null;
  if (!s) return;
  const k = s.querySelector(".ht, .sub-h, .appbar, .ig-top, .qr-top, .kb-top");
  if (k && k.getBoundingClientRect().top < 40) {
    kepala = k; padAsli = parseFloat(getComputedStyle(k).paddingBottom) || 0;
    const isiAkhir = k.querySelector(".ht-sub") || k.querySelector(".ht-row") || k.lastElementChild;
    const r = k.getBoundingClientRect(), dasar = isiAkhir ? isiAkhir.getBoundingClientRect().bottom : r.bottom;
    const nx = k.nextElementSibling, atasKartu = nx ? Math.min(nx.getBoundingClientRect().top, r.bottom) : r.bottom;
    celahAsli = { dasar, atasKartu: Math.max(dasar, atasKartu) };
  }
}
function atur(px, halus) {
  const s = isi(), i = indikator(), tr = "cubic-bezier(.2,.8,.2,1)";
  if (kepala) {
    kepala.style.transition = halus ? `padding-bottom .28s ${tr}` : "none";
    if (px) kepala.style.setProperty("padding-bottom", padAsli + px + "px", "important"); else kepala.style.removeProperty("padding-bottom");
    i.classList.add("tanpa-pita");
    i.style.setProperty("--y", (celahAsli.dasar + celahAsli.atasKartu + px) / 2 + "px");
  } else {
    if (s) { s.style.transition = halus ? `transform .28s ${tr}` : "none"; s.style.transform = px ? `translateY(${px}px)` : ""; }
    i.classList.remove("tanpa-pita");
    i.style.setProperty("--y", "calc(env(safe-area-inset-top, 0px) + " + px / 2 + "px)");
  }
  i.style.transition = halus ? "opacity .2s" : "none";
  i.style.setProperty("--t", px + "px");
  i.style.opacity = px > 0 ? 1 : 0;
  const sp = i.firstChild; if (sp) sp.style.opacity = sibuk ? 1 : Math.min(1, px / BATAS); if (sp && !sibuk) sp.style.transform = `rotate(${px * 3}deg) scale(${Math.min(1, .5 + px / BATAS / 2)})`;
}
async function segarkan() {
  sibuk = true; indikator().classList.add("putar"); atur(TAHAN, true);
  const mulai = Date.now();
  try {
    // muat ulang untuk versi baru hanya dari tab; di layar lanjutan orang akan terlempar ke Beranda
    if (!nav.top && navigator.onLine && /^https?:$/.test(location.protocol) && BUILD) {
      const r = await fetch("./index.html?cek=" + Date.now(), { cache: "no-store" });
      if (r.ok && !(await r.text()).includes(BUILD)) { location.reload(); return; }   // ada versi aplikasi baru (index.html memuat <meta name="mq-build">)
    }
  } catch (e) { }
  try { if (S.terputus) await sambungUlang(); } catch (e) { }
  await new Promise(r => setTimeout(r, Math.max(0, 900 - (Date.now() - mulai))));
  try { segarkanTampilan(); } catch (e) { }
  if (!navigator.onLine) toast("Tidak ada sinyal. Data yang tampil dari HP.", "err");
  atur(0, true); setTimeout(() => { indikator().classList.remove("putar"); sibuk = false; }, 300);
}

export function pasangTarik() {
  if (!("ontouchstart" in window)) return;
  document.addEventListener("touchstart", e => {
    if (sibuk || e.touches.length !== 1) return;
    const g = gulirEl(), t = e.target;
    // 29 Des 2026: berlaku juga di layar daftar dan bacaan (menggantikan v5.28 yang hanya Beranda)
    aktif = bolehDiSini() && !!g && g.scrollTop <= 0 && !document.querySelector(".app.nonav") && !!isi() && !(t.closest && t.closest(DILEWATI));
    if (aktif) { siapkan(); document.addEventListener("touchmove", gerak, { passive: false }); }
    terkunci = false; tarik = 0; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX;
  }, { passive: true });
  // pendengar penahan hanya hidup selama tarikan dari puncak halaman; gulir biasa tidak pernah menunggu kode aplikasi
  function gerak(e) {
    if (!aktif || sibuk) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!terkunci) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || gulirEl().scrollTop > 0) { aktif = false; document.removeEventListener("touchmove", gerak); return; }
      terkunci = true;
    }
    if (e.cancelable) e.preventDefault();
    tarik = Math.min(MAKS, Math.max(0, dy) * .5);
    atur(tarik, false);
  }
  const lepas = () => {
    document.removeEventListener("touchmove", gerak);
    if (!aktif) return; aktif = false;
    if (!terkunci) return;
    if (tarik >= BATAS) segarkan(); else atur(0, true);
  };
  document.addEventListener("touchend", lepas, { passive: true });
  document.addEventListener("touchcancel", lepas, { passive: true });
}
