// "Rencana pekan ini" di input ziyadah, mengikuti usulanRencana()/rencanaPekan() di src/pantau_hafalan.js.
import 'dart:math';

import 'absen.dart';
import 'beranda.dart';
import 'data_web.dart';
import 'tahfidz.dart';

class Rencana {
  Rencana(this.baris, this.murojaah, this.dapat, this.sudah, {this.pekan = '', this.usulan = 0, this.diatur = false, this.pilihan = const []});
  final String pekan;
  final int usulan; // usulan otomatis (baris)
  final bool diatur; // sudah diubah ustadz
  final List<(int, int?)> pilihan; // juz hafal: (juz, hari sejak diulang; null = belum tercatat), terlama dulu
  final int baris, dapat; // target dan capaian ziyadah pekan ini
  final List<int> murojaah;
  final Set<int> sudah;
  double get bagian => baris == 0 ? 1 : min(1, dapat / baris);
}

int _int(Object? v, [int d = 0]) => v is num ? v.toInt() : int.tryParse('$v') ?? d;

/// "1 juz 2 hal." seperti fmtBaris() di web.
String fmtBaris(int n) {
  if (n == 0) return '0 baris';
  final hal = n ~/ 15, sisa = n % 15, juz = hal ~/ 20, h2 = hal % 20;
  final out = [if (juz > 0) '$juz juz', if (h2 > 0) '$h2 hal.', if (sisa > 0 && juz == 0) '$sisa baris'].join(' ');
  return out.isEmpty ? '$n baris' : out;
}

double _posisi(List<int> selesai, int aktif, int baris, bool khatam) => selesai.length + (khatam ? 0 : min(1, baris / juzBaris(aktif)));

double _posisiDariHalaman(num v) {
  final penuh = min(urutanJuz.length, max(0, v) ~/ 20);
  if (penuh >= urutanJuz.length) return urutanJuz.length.toDouble();
  final j = urutanJuz[penuh];
  return penuh + min(1, min(juzBaris(j), ((max(0, v) - penuh * 20) * 15).round()) / juzBaris(j));
}

/// Baris baru sebuah pekan: ziyadah lulus, bagian yang sudah pernah dihitung tidak dihitung lagi.
int barisBaru(List<Dok> setoran, String dari, String sampai) {
  final maks = <int, int>{};
  var n = 0;
  for (final r in setoran) {
    if (r['jenis'] != 'ziyadah' || r['lulus'] != true) continue;
    final juz = _int(r['juz']);
    if (juz == 0) continue;
    final atas = min(juzBaris(juz), _int(r['sesudah'])), bawah = max(maks[juz] ?? 0, _int(r['sebelum']));
    maks[juz] = max(maks[juz] ?? 0, atas);
    if ('${r['tanggal']}'.compareTo(dari) >= 0 && '${r['tanggal']}'.compareTo(sampai) <= 0) n += max(0, atas - bawah);
  }
  return n;
}

/// [hariIni] "YYYY-MM-DD"; [target] = mk_target/semester; [isian] = mk_rencana pekan ini (bila ustadz sudah mengubahnya).
/// null = tidak ditampilkan (khatam, atau pekan ini tidak ada hari setoran).
Rencana? rencanaPekan(Dok? awal, List<Dok> setoran, String hariIni, String? pondok, Map<String, Dok> kalender, Dok? target, Dok? isian) {
  final h = hafalan(awal, setoran);
  if (h.khatam) return null;
  String st(String k) => '${kalender['setelan']?[k] ?? setelanBawaan[k]}';
  bool hariHalaqah(String t) {
    final d = DateTime.parse('${t}T00:00:00Z').weekday % 7;
    return d != 6 && !liburPada(t, pondok, kalender).any((l) => const ['pondok', 'nasional', 'cuti'].contains(l.$1)) && adaHalaqah(t, pondok, kalender);
  }

  int hari(String dari, String sampai, {bool seninJumat = false}) {
    var n = 0;
    for (var t = dari; t.compareTo(sampai) <= 0; t = tambahHari(t, 1)) {
      if (seninJumat && DateTime.parse('${t}T00:00:00Z').weekday > 5) continue;
      if (hariHalaqah(t)) n++;
    }
    return n;
  }

  final wk = awalPekan(hariIni);
  final aktifPekan = hari(wk, tambahHari(wk, 4));
  if (aktifPekan == 0) return null;
  final genap = hariIni.compareTo(st('genapMulai')) >= 0;
  final mulai = st(genap ? 'genapMulai' : 'ganjilMulai'), selesai = st(genap ? 'genapSelesai' : 'ganjilSelesai');
  final tg = target != null && target['v2'] == true && _int(target['juz']) > 0 ? _int(target['juz']) : 2;

  // capaian semester ini (juz)
  final aw = awal ?? const <String, dynamic>{};
  final kode = '${int.parse(st('ganjilMulai').substring(0, 4))}${genap ? 2 : 1}';
  final dariAwal = kode == '20261' || (aw['awalSemHal'] != null && '${aw['tgl'] ?? ''}'.compareTo(mulai) >= 0);
  double capaian;
  if (dariAwal && aw['awalSemHal'] is num) {
    capaian = max(0, _posisi(h.selesai, h.aktif, h.baris, h.khatam) - _posisiDariHalaman(aw['awalSemHal'] as num));
  } else {
    // posisi awal = data awal (bila dicatat semester ini) atau hafalan sampai sehari sebelum semester
    final dulu = dariAwal
        ? hafalan(awal, const [])
        : hafalan(awal, [for (final r in setoran) if ('${r['tanggal']}'.compareTo(tambahHari(mulai, -1)) <= 0) r]);
    double bagian(Hafalan x, int j) => x.selesai.contains(j) ? 1 : (!x.khatam && j == x.aktif ? min(1, x.baris / juzBaris(j)) : 0);
    capaian = urutanJuz.fold(0.0, (n, j) => n + max(0, bagian(h, j) - bagian(dulu, j)));
  }
  capaian = (capaian * 100).round() / 100;

  final sisaHari = hari(hariIni, selesai);
  final pekan = max(1.0, sisaHari / 5);
  final hariSemester = hari(mulai, selesai, seninJumat: true);
  final harian = hariIni.compareTo(mulai) >= 0 && hariIni.compareTo(selesai) <= 0 && hariSemester > 0 ? tg * 300 / hariSemester : 0.0;
  final dasar = harian > 0 ? harian * 5 : (tg * 20 / 5 / 4) * 15;
  var b = capaian >= tg ? dasar : ((tg - capaian) * juzBaris(h.aktif)) / pekan;
  b = min(dasar * 2, max(dasar / 2, b)) * (aktifPekan / 5);

  // juz murojaah: yang paling lama tidak diulang
  final akhir = <int, String>{};
  for (final r in setoran) {
    final j = _int(r['juz']), t = '${r['tanggal'] ?? ''}';
    if (const ['murojaah', 'manzil', 'tasmi'].contains(r['jenis']) && j > 0 && t.isNotEmpty && t.compareTo(akhir[j] ?? '') > 0) akhir[j] = t;
  }
  int jeda(String t) => DateTime.parse('${hariIni}T00:00:00Z').difference(DateTime.parse('${t}T00:00:00Z')).inDays;
  final ulang = [for (final (i, j) in h.selesai.indexed) (i, j, akhir[j] == null, jeda(akhir[j] ?? st('mulaiPakai')))]
    ..sort((x, y) => x.$3 != y.$3 ? (x.$3 ? -1 : 1) : (x.$4 != y.$4 ? y.$4 - x.$4 : x.$1 - y.$1));

  final baris = isian != null ? _int(isian['baris']) : (b / 5).round() * 5;
  final murojaah = isian != null ? [for (final j in (isian['murojaah'] as List?) ?? const []) _int(j)] : [for (final x in ulang.take(2)) x.$2];
  final sudah = {for (final r in setoran) if ((r['jenis'] == 'murojaah' || r['jenis'] == 'tasmi') && '${r['tanggal']}'.compareTo(wk) >= 0) _int(r['juz'])};
  return Rencana(baris, murojaah, barisBaru(setoran, wk, tambahHari(wk, 6)), sudah,
      pekan: wk, usulan: (b / 5).round() * 5, diatur: isian != null, pilihan: [for (final x in ulang) (x.$2, x.$3 ? null : x.$4)]);
}
