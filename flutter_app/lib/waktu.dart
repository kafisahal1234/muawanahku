// Jam pondok (WIB), tanggal Hijriah, dan jadwal sholat: salinan hitungan src/waktu.js dan src/sholat.js (parameter Kemenag RI).
import 'dart:math';

import 'data_web.dart';

/// Jam dinding WIB saat ini (disimpan sebagai UTC agar tidak terpengaruh zona waktu HP).
DateTime sekarangWib() => DateTime.now().toUtc().add(const Duration(hours: 7));

String ymd(DateTime d) => '${d.year}-${_p2(d.month)}-${_p2(d.day)}';
String _p2(int n) => n.toString().padLeft(2, '0');

const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];
const _bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

String fmtMasehi(DateTime d) => '${_hari[d.weekday - 1]}, ${d.day} ${_bulan[d.month - 1]} ${d.year}';

/// Koreksi awal bulan (keputusan sidang isbat) dari kalender/setelan.hijriAwal: "tahun-bulan" → tanggal Masehi.
Map koreksiHijri = const {};
void pasangKoreksiHijri(Object? v) => koreksiHijri = v is Map ? v : const {};

(DateTime, bool) _awalHijri(int i) {
  final (t, m, y) = awalHijriah[i];
  final dasar = DateTime.parse('${t}T00:00:00Z'), k = '${koreksiHijri['$y-$m'] ?? ''}';
  if (RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(k)) {
    final v = DateTime.parse('${k}T00:00:00Z');
    if (v.difference(dasar).inDays.abs() <= 3) return (v, true);
  }
  return (dasar, false);
}

({int d, int m, int y})? hijriah(DateTime d) {
  final hari = DateTime.utc(d.year, d.month, d.day);
  for (var i = awalHijriah.length - 2; i >= 0; i--) {
    final (awal, _) = _awalHijri(i);
    if (!hari.isBefore(awal)) {
      final selisih = hari.difference(awal).inDays;
      return selisih >= 32 ? null : (d: selisih + 1, m: awalHijriah[i].$2, y: awalHijriah[i].$3);
    }
  }
  return null;
}

String fmtHijriah(DateTime d) {
  final h = hijriah(d);
  return h == null ? '' : '${h.d} ${bulanHijriah[h.m - 1]} ${h.y} H';
}

/// Awal bulan Hijriah menurut tabel dan koreksi, untuk layar Kalender.
({String tgl, bool koreksi, String dasar})? awalBulanHijri(int y, int m) {
  final i = awalHijriah.indexWhere((x) => x.$2 == m && x.$3 == y);
  if (i < 0) return null;
  final (t, k) = _awalHijri(i);
  return (tgl: ymd(t), koreksi: k, dasar: awalHijriah[i].$1);
}

const wajib = ['Subuh', 'Zuhur', 'Ashar', 'Maghrib', 'Isya'];

/// Tempat perhitungan jadwal sholat. Disimpan di HP saja.
typedef LokasiSholat = ({String id, String nama, String pendek, double lat, double lng, int zona, double tinggi});
const LokasiSholat lokasiPondok = (id: 'pondok', nama: 'Pondok · Metro, Lampung', pendek: 'Metro, Lampung', lat: -5.1131, lng: 105.3067, zona: 7, tinggi: 50);
const daftarLokasi = <LokasiSholat>[
  lokasiPondok,
  (id: 'bandar-lampung', nama: 'Bandar Lampung', pendek: 'Bandar Lampung', lat: -5.3971, lng: 105.2668, zona: 7, tinggi: 100),
  (id: 'jakarta', nama: 'Jakarta', pendek: 'Jakarta', lat: -6.1862, lng: 106.8349, zona: 7, tinggi: 8),
  (id: 'palembang', nama: 'Palembang', pendek: 'Palembang', lat: -2.9761, lng: 104.7754, zona: 7, tinggi: 8),
  (id: 'bandung', nama: 'Bandung', pendek: 'Bandung', lat: -6.9175, lng: 107.6191, zona: 7, tinggi: 768),
  (id: 'yogyakarta', nama: 'Yogyakarta', pendek: 'Yogyakarta', lat: -7.7956, lng: 110.3695, zona: 7, tinggi: 114),
  (id: 'surabaya', nama: 'Surabaya', pendek: 'Surabaya', lat: -7.2575, lng: 112.7521, zona: 7, tinggi: 5),
  (id: 'denpasar', nama: 'Denpasar', pendek: 'Denpasar', lat: -8.6705, lng: 115.2126, zona: 8, tinggi: 4),
  (id: 'makassar', nama: 'Makassar', pendek: 'Makassar', lat: -5.1477, lng: 119.4327, zona: 8, tinggi: 5),
  (id: 'jayapura', nama: 'Jayapura', pendek: 'Jayapura', lat: -2.5337, lng: 140.7181, zona: 9, tinggi: 10),
];
LokasiSholat lokasiSholat = lokasiPondok;
String namaZona(int z) => z == 9 ? 'WIT' : z == 8 ? 'WITA' : 'WIB';

double _rad(double d) => d * pi / 180;
double _deg(double r) => r * 180 / pi;

(double, double) _matahari(double jd) {
  final t = (jd - 2451545) / 36525;
  final l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)).remainder(360);
  final m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  final e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  final c = sin(_rad(m)) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(_rad(2 * m)) * (0.019993 - 0.000101 * t) + sin(_rad(3 * m)) * 0.000289;
  final om = 125.04 - 1934.136 * t, lam = l0 + c - 0.00569 - 0.00478 * sin(_rad(om));
  final eps = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(_rad(om));
  final dek = asin(sin(_rad(eps)) * sin(_rad(lam)));
  final y = pow(tan(_rad(eps / 2)), 2).toDouble();
  final eqt = 4 * _deg(y * sin(2 * _rad(l0)) - 2 * e * sin(_rad(m)) + 4 * e * y * sin(_rad(m)) * cos(2 * _rad(l0)) - 0.5 * y * y * sin(4 * _rad(l0)) - 1.25 * e * e * sin(2 * _rad(m)));
  return (dek, eqt);
}

/// Sudut matahari untuk Subuh dan Isya yang bisa dipilih, sama dengan METODE di src/sholat.js: kunci, nama, sudut Subuh, sudut Isya, keterangan.
const metodeSholat = [
  ('kemenag', 'Kemenag RI', 20.0, 18.0, 'Jadwal resmi Indonesia'),
  ('tarjih', 'Subuh 18°', 18.0, 18.0, 'Sudut Subuh menurut putusan Tarjih Muhammadiyah'),
  ('mwl', 'Liga Muslim Dunia', 18.0, 17.0, 'Umum dipakai di Eropa dan Timur Jauh'),
  ('mesir', 'Mesir', 19.5, 17.5, 'Otoritas Survei Mesir'),
];

/// Cara menghitung pilihan orangnya (lib/atur_sholat.dart). Kemenag tanpa koreksi bila Pengaturan otomatis menyala.
typedef HitunganSholat = ({String metode, Map<String, int> koreksi});
const HitunganSholat hitunganKemenag = (metode: 'kemenag', koreksi: {});
HitunganSholat hitunganSholat = hitunganKemenag;

const urutanSholat = ['Imsak', 'Subuh', 'Terbit', 'Dhuha', 'Zuhur', 'Ashar', 'Maghrib', 'Isya'];

/// Menit sejak 00.00 waktu daerah, urut seperti [wajib].
List<int> jadwalSholat(DateTime tgl, [LokasiSholat? lok]) {
  final j = jadwalLengkap(tgl, lok);
  return [for (final k in wajib) j[k]!];
}

/// Menit sejak 00.00 waktu daerah untuk semua [urutanSholat].
Map<String, int> jadwalLengkap(DateTime tgl, [LokasiSholat? lok, HitunganSholat? cara]) {
  final hit = cara ?? hitunganSholat, sudut = metodeSholat.firstWhere((m) => m.$1 == hit.metode, orElse: () => metodeSholat.first), l = lok ?? lokasiSholat, zona = l.zona.toDouble(), lat = l.lat, lng = l.lng;
  final jd0 = DateTime.utc(tgl.year, tgl.month, tgl.day).millisecondsSinceEpoch / 864e5 + 2440587.5;
  double jam(double? h0, bool pagi, double perkiraan) {
    var t = perkiraan;
    for (var i = 0; i < 3; i++) {
      final (dek, eqt) = _matahari(jd0 + (t - zona) / 24);
      final transit = 12 + zona - lng / 15 - eqt / 60;
      if (h0 == null) {
        t = transit;
        continue;
      }
      final c = (sin(_rad(h0)) - sin(_rad(lat)) * sin(dek)) / (cos(_rad(lat)) * cos(dek));
      final h = _deg(acos(c.clamp(-1.0, 1.0))) / 15;
      t = pagi ? transit - h : transit + h;
    }
    return t;
  }

  final zuhur = jam(null, false, 12);
  final (dek, _) = _matahari(jd0 + (zuhur - zona) / 24);
  final asar = _deg(atan(1 / (1 + tan((_rad(lat) - dek).abs()))));
  int naik(double j) => (j * 60 - 1e-6).ceil();
  const aman = 2 / 60;
  final subuh = naik(jam(-sudut.$3, true, 4.5) + aman) + (hit.koreksi['Subuh'] ?? 0);
  return {
    'Imsak': subuh - 10,
    'Subuh': subuh,
    'Terbit': ((jam(-0.8333, true, 6) - aman) * 60 - 1e-6).floor(),
    'Dhuha': naik(jam(4.5, true, 6.5) + aman),
    'Zuhur': naik(zuhur + 3 / 60) + (hit.koreksi['Zuhur'] ?? 0),
    'Ashar': naik(jam(asar, false, 15) + aman) + (hit.koreksi['Ashar'] ?? 0),
    'Maghrib': naik(jam(-0.8333 - 0.0347 * sqrt(l.tinggi), false, 18) + aman) + (hit.koreksi['Maghrib'] ?? 0),
    'Isya': naik(jam(-sudut.$4, false, 19) + aman) + (hit.koreksi['Isya'] ?? 0),
  };
}

DateTime jamLokasi(DateTime wib) => wib.add(Duration(hours: lokasiSholat.zona - 7));

String jamTeks(int menit) => '${_p2(menit ~/ 60 % 24)}.${_p2(menit % 60)}';

class StatusSholat {
  StatusSholat(this.nama, this.jam, this.sisa, this.besok, this.sebelum, this.jamSebelum, this.jalan);
  final String nama, jam, sebelum, jamSebelum;
  final Duration sisa;
  final bool besok;
  final double jalan; // 0..1 dari sholat sebelumnya
}

/// [wib] = jam dinding WIB; hasilnya dalam waktu daerah lokasi terpilih.
StatusSholat statusSholat(DateTime wib) {
  final n = jamLokasi(wib);
  final j = jadwalSholat(n);
  final detik = n.hour * 3600 + n.minute * 60 + n.second;
  var i = j.indexWhere((m) => m * 60 > detik);
  final besok = i < 0;
  if (besok) i = 0;
  final menitNx = besok ? jadwalSholat(n.add(const Duration(days: 1)))[0] + 1440 : j[i];
  final iSblm = besok || i == 0 ? 4 : i - 1;
  final mulai = besok || i == 0 ? j[4] - (besok ? 0 : 1440) : j[iSblm];
  final sisa = menitNx * 60 - detik;
  final jalan = (1 - sisa / max(1, (menitNx - mulai) * 60)).clamp(0.0, 1.0).toDouble();
  return StatusSholat(wajib[i], jamTeks(menitNx % 1440), Duration(seconds: sisa), besok, wajib[iSblm], jamTeks(j[iSblm]), jalan);
}
