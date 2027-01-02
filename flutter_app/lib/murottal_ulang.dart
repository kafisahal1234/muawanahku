// Aturan pengulangan murottal: berapa kali tiap ayat, jeda setelah ayat, bagian yang diputar, dan berapa kali bagian itu diulang.
// Hitungan murni, artinya sama dengan src/murottal_ulang.js di web. Ubah keduanya bersamaan. Uji: test/murottal_ulang_test.dart
import 'dart:math' as math;

import 'quran.dart';

const pilihanKali = [(1, '1x'), (2, '2x'), (3, '3x'), (5, '5x'), (0, 'Terus')]; // 0 = terus sampai dihentikan
const pilihanJeda = [('0', 'Tidak ada'), ('2', '2 detik'), ('5', '5 detik'), ('ayat', 'Sepanjang ayat')];
const pilihanLingkup = [('terus', 'Lanjut terus'), ('surah', 'Satu surah'), ('pilih', 'Pilih ayat')];

int _urut(Ayat x) => x.$1 * 1000 + x.$2;
T _pilihan<T>(List<(T, String)> daftar, Object? v) => daftar.any((x) => x.$1 == v) ? v as T : daftar.first.$1;
Ayat? _ayat(Object? x) => x is List && x.length == 2 && x[0] is num && x[1] is num && x[0] >= 1 && x[0] <= 114 && x[1] >= 1 && x[1] <= jumlahAyat((x[0] as num).toInt()) ? ((x[0] as num).toInt(), (x[1] as num).toInt()) : null;
List<int> _simpan(Ayat x) => [x.$1, x.$2];

/// Satu bacaan di daftar putar. [ke] = bacaan ke berapa; [sunyi] = jeda, ayat yang sama diputar tanpa suara.
typedef ButirPutar = ({int a, bool basmalah, int ke, bool sunyi});

class AturanMurottal {
  const AturanMurottal({this.ayat = 1, this.jeda = '0', this.lingkup = 'terus', this.bagian = 1, this.dari, this.sampai});
  final int ayat, bagian;
  final String jeda, lingkup;
  final Ayat? dari, sampai;

  /// Dari simpanan di HP; nilai yang rusak atau kosong kembali ke bawaan.
  factory AturanMurottal.dariSimpanan(Object? Function(String) baca) {
    final d = _ayat(baca('murDari')), s = _ayat(baca('murSampai')), ada = d != null && s != null && _urut(d) <= _urut(s), l = _pilihan(pilihanLingkup, baca('murLingkup'));
    return AturanMurottal(
      ayat: _pilihan(pilihanKali, baca('murAyat')),
      jeda: _pilihan(pilihanJeda, baca('murJeda')),
      bagian: _pilihan(pilihanKali, baca('murBagian')),
      lingkup: l == 'pilih' && !ada ? 'terus' : l,
      dari: ada ? d : null,
      sampai: ada ? s : null,
    );
  }
  static AturanMurottal get kini => AturanMurottal.dariSimpanan(AturQuran.baca);

  /// Berubah bila ada pengaturan yang memengaruhi daftar putar.
  String get sidik => '$ayat|$jeda|$lingkup|$bagian|$dari|$sampai';

  bool didalam(int s, int a) => lingkup == 'pilih' && _urut((s, a)) >= _urut(dari!) && _urut((s, a)) <= _urut(sampai!);

  /// Batas yang berlaku untuk ayat ini, atau null (lanjut terus). Ayat di luar pilihan = lanjut terus.
  (Ayat, Ayat)? batas(int s, int a) => lingkup == 'surah' ? ((s, 1), (s, jumlahAyat(s))) : didalam(s, a) ? (dari!, sampai!) : null;

  /// Sesudah ayat s:a selesai (semua ulangannya): ayat berikutnya dan putaran bagiannya, atau null bila sudah selesai.
  ({int s, int a, int putaran})? sesudah(int s, int a, int putaran) {
    final b = batas(s, a);
    if (b != null && b.$2 == (s, a)) return bagian == 0 || putaran < bagian ? (s: b.$1.$1, a: b.$1.$2, putaran: putaran + 1) : null;
    final n = ayatSesudah(s, a);
    return n == null ? null : (s: n.$1, a: n.$2, putaran: putaran);
  }

  /// Daftar putar satu surah mulai ayat [a]. [ulang] = daftar ini diulang sendiri terus-menerus (pilihan "Terus" untuk tiap ayat).
  /// Tanpa pengulangan dan jeda: seluruh surah, supaya mundur dan maju tidak menyusun ulang.
  ({List<ButirPutar> isi, int awal, bool ulang}) susun(int s, int a, int putaran, {required bool basmalah}) {
    const baca = (a: 1, basmalah: true, ke: 1, sunyi: false);
    if (ayat == 0) {
      if (basmalah) return (isi: const [baca], awal: 0, ulang: false);
      return (isi: [(a: a, basmalah: false, ke: 1, sunyi: false), if (jeda != '0') (a: a, basmalah: false, ke: 1, sunyi: true)], awal: 0, ulang: true);
    }
    final b = batas(s, a), akhir = b != null && b.$2.$1 == s ? b.$2.$2 : jumlahAyat(s), polos = ayat == 1 && jeda == '0';
    final mulai = polos ? 1 : a, sampai = polos ? akhir : math.min(akhir, a + 39);
    final isi = <ButirPutar>[
      if (mulai == 1 && adaBasmalah(s) && (polos || basmalah)) baca,
      for (var x = mulai; x <= sampai; x++)
        for (var k = 1; k <= ayat; k++) ...[
          (a: x, basmalah: false, ke: k, sunyi: false),
          if (jeda != '0' && !(x == sampai && k == ayat && sesudah(s, x, putaran) == null)) (a: x, basmalah: false, ke: k, sunyi: true),
        ],
    ];
    return (isi: isi, awal: cari(isi, a, basmalah: basmalah), ulang: false);
  }

  static int cari(List<ButirPutar> isi, int a, {required bool basmalah}) {
    final b = basmalah ? isi.indexWhere((x) => x.basmalah) : -1;
    return b >= 0 ? b : isi.indexWhere((x) => x.a == a && !x.basmalah && !x.sunyi);
  }

  /// Tombol Putar: bila surah yang dibuka termasuk pilihan ayat, mulai dari ayat awal pilihan itu.
  Ayat mulaiDari(Ayat x) => lingkup == 'pilih' && x.$1 >= dari!.$1 && x.$1 <= sampai!.$1 ? dari! : x;

  /// Usulan awal "Pilih ayat": lima ayat mulai dari yang sedang dibaca.
  static Map<String, Object?> usulan(Ayat x) => {'murDari': _simpan(x), 'murSampai': [x.$1, math.min(jumlahAyat(x.$1), x.$2 + 4)]};

  /// Mengganti salah satu ujung; ujung lainnya ikut bila jadi terbalik.
  Map<String, Object?> gantiUjung(bool awal, Ayat x) {
    var d = awal ? x : dari ?? x, s = awal ? sampai ?? x : x;
    if (_urut(d) > _urut(s)) d = s = x;
    return {'murDari': _simpan(d), 'murSampai': _simpan(s)};
  }

  String get teksBagian => dari!.$1 == sampai!.$1 ? '${dari!.$2}–${sampai!.$2}' : '${namaSurah(dari!.$1)} ${dari!.$2} – ${namaSurah(sampai!.$1)} ${sampai!.$2}';
}
