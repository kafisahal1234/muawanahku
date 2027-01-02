// Jadwal sholat — dihitung di perangkat, parameter Kemenag RI (sama dengan yang dipakai Lembaga Falakiyah NU):
// Subuh: matahari −20°, Isya: −18°, Asar: bayangan = 1× tinggi benda + bayangan saat zawal (Syafi'i),
// Terbit: piringan atas di ufuk (−0,833°), Maghrib: idem + kerendahan ufuk sesuai ketinggian tempat, Dhuha: +4,5°,
// ihtiyath (pengaman) +2 menit dibulatkan ke atas (Zuhur +3 menit, Terbit −2 menit dibulatkan ke bawah), Imsak = Subuh − 10.
// Dicocokkan dengan jadwal resmi Bimas Islam Kemenag Kota Metro (13 Mar 2026, 14 Mar 2024) & Jakarta (Des 2026): tepat ke menit.
// Posisi matahari memakai rumus Meeus (ketelitian < 1 menit).
export const LOKASI_PONDOK = { id: "pondok", nama: "Pondok · Metro, Lampung", pendek: "Metro, Lampung", lat: -5.1131, lng: 105.3067, zona: 7, tinggi: 50 };
export const URUTAN = ["Imsak", "Subuh", "Terbit", "Dhuha", "Zuhur", "Ashar", "Maghrib", "Isya"];
export const WAJIB = ["Subuh", "Zuhur", "Ashar", "Maghrib", "Isya"];
// Sudut matahari untuk Subuh dan Isya yang bisa dipilih di Pengaturan waktu sholat (v29.10). Yang pertama bawaannya; yang lain hanya sudutnya, ihtiyath tetap sama.
// Sumber: Munas Tarjih XXXI Muhammadiyah (Subuh 18), praytimes.org/docs/methods (Liga Muslim Dunia, Mesir). Sama dengan flutter_app/lib/waktu.dart.
export const METODE = [
  ["kemenag", "Kemenag RI", 20, 18, "Jadwal resmi Indonesia"],
  ["tarjih", "Subuh 18°", 18, 18, "Sudut Subuh menurut putusan Tarjih Muhammadiyah"],
  ["mwl", "Liga Muslim Dunia", 18, 17, "Umum dipakai di Eropa dan Timur Jauh"],
  ["mesir", "Mesir", 19.5, 17.5, "Otoritas Survei Mesir"],
];
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

// posisi matahari pada hari Julian jd → deklinasi (rad) & persamaan waktu (menit)
function matahari(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T) + Math.sin(rad(3 * M)) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(om));
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(rad(om));
  const dek = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lam)));
  const y = Math.tan(rad(eps / 2)) ** 2;
  const eqt = 4 * deg(y * Math.sin(2 * rad(L0)) - 2 * e * Math.sin(rad(M)) + 4 * e * y * Math.sin(rad(M)) * Math.cos(2 * rad(L0)) - 0.5 * y * y * Math.sin(4 * rad(L0)) - 1.25 * e * e * Math.sin(2 * rad(M)));
  return { dek, eqt };
}
// y,m,d = tanggal sipil; hasil dalam jam desimal waktu daerah (zona)
export function hitungWaktu(y, m, d, lok) {
  const jd0 = Date.UTC(y, m - 1, d) / 864e5 + 2440587.5; // 00.00 UT
  // dua kali iterasi: hitung matahari pada perkiraan waktu kejadian
  const jam = (h0, pagi, perkiraan) => {
    let t = perkiraan;
    for (let i = 0; i < 3; i++) {
      const { dek, eqt } = matahari(jd0 + (t - lok.zona) / 24);
      const transit = 12 + lok.zona - lok.lng / 15 - eqt / 60;
      if (h0 === null) { t = transit; continue; }
      const c = (Math.sin(rad(h0)) - Math.sin(rad(lok.lat)) * Math.sin(dek)) / (Math.cos(rad(lok.lat)) * Math.cos(dek));
      const H = deg(Math.acos(Math.max(-1, Math.min(1, c)))) / 15;
      t = pagi ? transit - H : transit + H;
    }
    return t;
  };
  const zuhur = jam(null, false, 12);
  const [, , sSubuh, sIsya] = METODE.find(x => x[0] === (lok.hit || {}).metode) || METODE[0];
  const { dek } = matahari(jd0 + (zuhur - lok.zona) / 24);
  const hAsar = deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(lok.lat) - dek))))); // tinggi matahari saat Asar (positif)
  return { Subuh: jam(-sSubuh, true, 4.5), Terbit: jam(-0.8333, true, 6), Dhuha: jam(4.5, true, 6.5), Zuhur: zuhur, Ashar: jam(hAsar, false, 15), Maghrib: jam(-0.8333 - 0.0347 * Math.sqrt(Math.max(0, lok.tinggi == null ? 30 : lok.tinggi)), false, 18), Isya: jam(-sIsya, false, 19) };
}
const keMenit = (j, naik) => (naik ? Math.ceil : Math.floor)(j * 60 - 1e-6);
// Jadwal dalam menit sejak 00.00 waktu daerah. lok.hit = { metode, koreksi: { Subuh: menit, … } } bila orangnya mengatur sendiri; tanpa itu jadwal Kemenag.
export function jadwalMenit(ymd, lok = LOKASI_PONDOK) {
  const [y, m, d] = ymd.split("-").map(Number), w = hitungWaktu(y, m, d, lok), o = {};
  ["Subuh", "Dhuha", "Ashar", "Maghrib", "Isya"].forEach(k => (o[k] = keMenit(w[k] + 2 / 60, true)));
  o.Zuhur = keMenit(w.Zuhur + 3 / 60, true);
  const kor = (lok.hit || {}).koreksi; if (kor) WAJIB.forEach(k => (o[k] += kor[k] || 0));
  o.Terbit = keMenit(w.Terbit - 2 / 60, false); o.Imsak = o.Subuh - 10;
  return o;
}
export const fmtMenit = n => String(Math.floor(n / 60) % 24).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
export const zonaNama = z => (z === 9 ? "WIT" : z === 8 ? "WITA" : "WIB");
