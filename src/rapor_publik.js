// v6.55 Ringkasan rapor untuk website latihan presentasi santri (kafisahal1234.github.io/panduan-rapor).
// Keputusan pengguna 10 Des 2026: website itu umum (tanpa kode akses), santri memilih namanya sendiri lalu melihat
// nilai rapor, mutaba'ah, dan hafalan sesuai isi presentasi. Website HANYA MEMBACA; tidak bisa masuk aplikasi/database lain.
//   mk_raporPublik/<kunci>      = { k: kelas, d: JSON ringkas (panggilan, nilai mapel, hafalan, mutaba'ah), ts } — dibaca siapa pun
//   mk_raporPublikIndeks/indeks = sidik tiap dokumen (hanya staf) → yang ditulis hanya yang berubah
// Disusun HP staf mana pun yang membuka aplikasi, sebatas lingkup perannya (v6.57, lihat lingkup()).
// Tanpa nama lengkap, NIS, tanggal lahir, catatan wali asrama, atau pelanggaran. Angka memakai rumus yang SAMA dengan rapor cetak.
import { S, get } from "./store.js";
import { nav } from "./ui.js";
import * as L from "./logic.js";
import { DATA } from "./data.js";
import { bacaDoc, tulisDoc, hapusDoc } from "./cloud.js";

const MAPEL = [["fiqih", "Fiqih"], ["it", "IT"], ["bing", "Bahasa Inggris"], ["karakter", "Pendidikan Karakter"]];
const fmtHalaman = hal => { const p = Math.max(0, Math.round(hal)), j = Math.floor(p / 20), h = p % 20; return h ? `${j} juz ${h} hal.` : `${j} juz`; };
const tahunAjar = sem => { const y = Number(String(sem.mulai || "").slice(0, 4)) || new Date().getFullYear(), a = sem.nama === "Ganjil" ? y : y - 1; return `${a}/${a + 1}`; };
const rata = a => { const x = a.filter(v => v != null && !isNaN(v)).map(Number); return x.length ? Math.round(x.reduce((p, q) => p + q, 0) / x.length) : null; };

function satuSantri(s, nama) {
  const rg = L.rgSemester(), h = L.hafalan(s), sem = L.semesterKini();
  const m = MAPEL.map(([id, n]) => { const na = L.nilaiAkhir(s.id, id) || {}; return [n, na.akhir ?? null, na.akhir == null ? "" : L.predikat(na.akhir).h]; });
  const hk = rata(MAPEL.map(([id]) => L.kehadiranKelas(s.id, id, rg).pct)), hh = L.kehadiranHalaqah(s.id, rg).pct;
  const nT = get("nilaiTahfidz", s.id) || {}, ambilN = o => Object.values(o || {}).filter(x => x !== "" && x != null).map(Number), nt = ambilN(nT.smt).length ? ambilN(nT.smt) : ambilN(nT.mid); // nilai ujian tahfidz akhir semester (belum ada → tengah semester)
  const baru = L.halSemester(s), kini = L.halPosisi(h), cj = L.capaianJuz(s);
  const mb = L.mutPerButir(s.id, rg), pm = (items, p) => items.map((x, i) => [x.replace(/ atau /, " & "), p[i] == null ? "" : L.predikatMut(p[i]).h]);
  return {
    p: nama, k: s.kelas, sem: `${sem.nama} ${tahunAjar(sem)}`,
    m, r: rata(m.map(x => x[1])), hk, hh,
    t: { awal: fmtHalaman(kini - baru), kini: h.khatam ? "30 juz (khatam)" : fmtHalaman(kini), baru: L.fmtHal(baru), target: cj.target, pct: cj.pct,
      nilai: rata(nt) == null ? null : L.predikatTahfidz(rata(nt)).t + " (" + L.predikatTahfidz(rata(nt)).a + ")", tasmi: DATA.urutanJuz.filter(j => L.juzTasmiLulus(h).includes(j)).join(", ") },
    ib: pm(DATA.ibadah, mb.ibadah || []), ad: pm(DATA.adab, mb.adab || []),
  };
}

// nama tampil = panggilan; bila kembar di kelas yang sama, ditambah huruf awal nama kedua
// dihitung bertahap (8 santri lalu memberi jeda) agar HP tidak tersendat
const jeda = () => new Promise(r => setTimeout(r, 30));
export function bangunRaporPublik() { const o = {}; susun(o, L.santriList()); return o; }
async function bangunBertahap(cocok) { const semua = L.santriList(), l = cocok ? semua.filter(cocok) : semua, o = {}; for (let i = 0; i < l.length; i += 8) { susun(o, l.slice(i, i + 8), semua); await jeda(); } return o; }
function susun(out, bagian, semua) {
  const l = semua || bagian, hitung = {};
  l.forEach(s => { const k = s.kelas + "|" + (s.panggilan || "").toLowerCase(); hitung[k] = (hitung[k] || 0) + 1; });
  bagian.forEach(s => { const pg = s.panggilan || String(s.nama || "").split(/\s+/)[0] || "Santri", kmb = hitung[s.kelas + "|" + pg.toLowerCase()] > 1;
    const kedua = String(s.nama || "").split(/\s+/)[1]; const nama = kmb && kedua ? `${pg} ${kedua[0].toUpperCase()}.` : pg;
    try { out["r" + L.hashTeks("rp:" + s.id)] = { k: String(s.kelas), d: JSON.stringify(satuSantri(s, nama)) }; } catch (e) { console.warn("Ringkasan rapor dilewati", s.id, e); } });
}

// v6.57 (keputusan pengguna): siapa pun yang membuka aplikasi ikut memperbarui, sebatas lingkup perannya:
// Admin, Yayasan, Mudir umum, Wadir Tahfidz & Kurikulum = semua santri; Mudir pondok & Wadir Kesantrian = santri pondoknya;
// wali asrama = asramanya; guru halaqah = halaqahnya; guru mapel = kelas yang diajar. Gabungan bila banyak peran.
function lingkup(st) {
  if (!st) return null; const r = st.roles || [];
  if (r.some(x => ["admin", "yayasan", "wadir_tahfidz", "wadir_kurikulum"].includes(x)) || (r.includes("mudir") && !st.mudirPondok)) return { cocok: null };
  const pd = new Set(), as = L.asramaOf(st.id), hq = L.halaqahOf(st.id), kl = new Set((st.ajar || []).map(([, k]) => k));
  if (r.includes("mudir") && st.mudirPondok) pd.add(String(st.mudirPondok));
  if (r.includes("wadir_kesantrian") && st.pondok) pd.add(String(st.pondok));
  if (!pd.size && !as && !hq && !kl.size) return null;
  return { cocok: s => pd.has(L.pondokOfSantri(s)) || (as && s.asrama === as.id) || (hq && s.halaqah === hq.id) || kl.has(s.kelas) };
}

let _sibuk = false, _tAkhir = 0;
export async function selaraskanRaporPublik() {
  if (_sibuk || !S.ready || !S.cloud || !S.sesi || S.sesi.jenis !== "staff" || S.terputus || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  const st = nav.user && nav.user.kind === "staff" ? L.staffById(nav.user.id) : null, lk = lingkup(st); if (!lk) return;
  if (!Object.keys(S.data.santriEdit || {}).length || Date.now() - _tAkhir < 300000) return; // paling sering 5 menit sekali
  _sibuk = true; _tAkhir = Date.now();
  try {
    const items = await bangunBertahap(lk.cocok), h = {}; Object.entries(items).forEach(([id, x]) => { h[id] = L.hashTeks(x.k + x.d); });
    const sig = L.hashTeks(JSON.stringify(h)); let lama = ""; try { lama = localStorage.getItem("mq:rp-sig:" + st.id) || ""; } catch (e) { }
    if (sig === lama) return;
    const idx = (await bacaDoc("raporPublikIndeks", "indeks", true)) || {}, ih = idx.h || {};
    for (const [id, x] of Object.entries(items)) if (ih[id] !== h[id]) await tulisDoc("raporPublik", id, { ...x, ts: Date.now() });
    // menghapus santri yang sudah tidak ada hanya dari akun berlingkup semua santri; data belum lengkap terbaca (>30% hilang) → jangan menghapus
    const nL = Object.keys(ih).length, nB = Object.keys(h).length, boleh = !lk.cocok && !(nL > 10 && nB < nL * 0.7);
    if (boleh) for (const id of Object.keys(ih)) if (!(id in h)) await hapusDoc("raporPublik", id);
    await tulisDoc("raporPublikIndeks", "indeks", { h: boleh ? h : { ...ih, ...h }, ts: Date.now() });
    try { localStorage.setItem("mq:rp-sig:" + st.id, sig); } catch (e) { }
  } catch (e) { console.warn("Ringkasan rapor belum terkirim:", e && (e.code || e.message)); }
  finally { _sibuk = false; }
}
// uji lokal: hanya di localhost
try { if (typeof location !== "undefined" && (location.protocol === "file:" || /^(localhost|127\.)/.test(location.hostname))) window.__raporPublik = bangunRaporPublik; } catch (e) { }
