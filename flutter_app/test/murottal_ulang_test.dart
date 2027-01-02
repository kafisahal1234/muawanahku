// Aturan pengulangan murottal: hasil yang sama dengan test/murottal_ulang.mjs di web.
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/murottal_ulang.dart';
import 'package:muawanahqu/quran.dart';

/// Memutar daftar demi daftar sampai selesai (atau [n] bacaan). Basmalah "b", jeda "-".
String putar(AturanMurottal st, int s, int a, {int n = 400}) {
  final r = <String>[];
  ({int s, int a, int putaran})? x = (s: s, a: a, putaran: 1);
  var bas = a == 1 && adaBasmalah(s);
  while (x != null && r.length < n) {
    final d = st.susun(x.s, x.a, x.putaran, basmalah: bas);
    for (final b in [...d.isi.skip(d.awal), if (d.ulang) ...[...d.isi, ...d.isi, ...d.isi]]) {
      if (r.length < n) r.add(b.basmalah ? 'b' : b.sunyi ? '-' : '${x.s}:${b.a}');
    }
    if (d.ulang) break;
    if (d.isi.last.basmalah) {
      bas = false;
      continue;
    }
    x = st.sesudah(x.s, d.isi.last.a, x.putaran);
    bas = x != null && x.a == 1 && adaBasmalah(x.s);
  }
  return r.join(' ');
}

void main() {
  const pilih = AturanMurottal(lingkup: 'pilih', dari: (4, 1), sampai: (4, 2));
  AturanMurottal p({int ayat = 1, int bagian = 1, Ayat dari = (4, 1), Ayat sampai = (4, 2)}) => AturanMurottal(lingkup: 'pilih', ayat: ayat, bagian: bagian, dari: dari, sampai: sampai);

  test('urutan putar', () {
    expect(putar(const AturanMurottal(), 108, 3, n: 4), '108:3 b 109:1 109:2');
    expect(putar(const AturanMurottal(), 114, 5), '114:5 114:6');
    expect(putar(const AturanMurottal(ayat: 2), 114, 5), '114:5 114:5 114:6 114:6');
    expect(putar(const AturanMurottal(ayat: 0), 2, 255, n: 3), '2:255 2:255 2:255');
    expect(putar(const AturanMurottal(ayat: 0), 108, 1, n: 3), 'b 108:1 108:1');
    expect(putar(const AturanMurottal(lingkup: 'surah', bagian: 2), 108, 3), '108:3 b 108:1 108:2 108:3');
    expect(putar(const AturanMurottal(lingkup: 'surah', jeda: 'ayat'), 108, 2), '108:2 - 108:3');
    expect(putar(p(ayat: 2, bagian: 2), 4, 2), '4:2 4:2 b 4:1 4:1 4:2 4:2');
    expect(putar(p(dari: (112, 4), sampai: (113, 1), bagian: 2), 112, 4), '112:4 b 113:1 112:4 b 113:1');
    expect(putar(p(bagian: 0), 4, 2, n: 4), '4:2 b 4:1 4:2');
    expect(putar(pilih, 4, 50, n: 3), '4:50 4:51 4:52');
  });
  test('surah panjang dengan pengulangan disambung tanpa ayat terlewat', () {
    final r = putar(const AturanMurottal(ayat: 2, lingkup: 'surah'), 2, 1, n: 900).split(' ');
    expect(r, ['b', for (var a = 1; a <= 286; a++) ...['2:$a', '2:$a']]);
  });
  test('simpanan rusak, usulan, ujung terbalik, tombol Putar', () {
    final x = AturanMurottal.dariSimpanan((k) => {'murAyat': 9, 'murJeda': 'x', 'murLingkup': 'pilih', 'murDari': [4, 999]}[k]);
    expect((x.ayat, x.jeda, x.lingkup), (1, '0', 'terus'));
    expect(AturanMurottal.usulan((108, 2)), {'murDari': [108, 2], 'murSampai': [108, 3]});
    expect(pilih.gantiUjung(true, (4, 9)), {'murDari': [4, 9], 'murSampai': [4, 9]});
    expect((pilih.mulaiDari((4, 77)), pilih.mulaiDari((36, 1))), ((4, 1), (36, 1)));
    expect(pilih.teksBagian, '1–2');
  });
}
