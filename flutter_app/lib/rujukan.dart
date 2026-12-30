// Bagian kitab yang dirujuk diberi stabilo saat kitabnya dibuka dari sebuah tombol atau jawaban (src/tanda_rujuk.js di web).
// Yang ditandai hanya bagian yang memang ketemu di halaman itu; bila tidak ketemu, kitab dibuka tanpa stabilo daripada salah tanda.
import 'maktabah.dart';
import 'teks_kitab.dart' show kataArab;

/// Kutipan yang dicari: [ar] Arabnya, [tr] terjemahnya, [tepat] letak yang sudah ditulis tangan, [no] nomor haditsnya.
class Kutipan {
  const Kutipan({this.ar = '', this.tr = '', this.tepat = '', this.no});
  final String ar, tr, tepat;
  final int? no;
  bool get kosong => ar.isEmpty && tr.isEmpty && tepat.isEmpty && no == null;
}

/// Kata ke-[a] sampai ke-[b] di paragraf ke-[j].
typedef Tanda = ({int j, int a, int b});

final _bukanAr = RegExp('[^\u0621-\u064A\u0671]'), _bukanId = RegExp('[^a-z0-9]'), _ujung = RegExp(r'…$'), _akhirKalimat = RegExp(r'[.؟]["»)\]]*$'), _nomor = RegExp(r'^(\d+)(?:[–-](\d+))?\. ');
String _ar(String w) => w.replaceAll(_bukanAr, '').replaceAll('\u0640', '').replaceAll(RegExp('[\u0623\u0625\u0622\u0671]'), '\u0627').replaceAll('\u0649', '\u064a').replaceAll('\u0629', '\u0647').replaceAll('\u0624', '\u0648').replaceAll('\u0626', '\u064a');
String _id(String w) => w.toLowerCase().replaceAll(_bukanId, '');

List<(String, int)> _kunci(String t, String Function(String) f) => [
      for (final (i, w) in kataArab(t).indexed)
        if (f(w) case final x when x.isNotEmpty) (x, i),
    ];

/// Letak potongan [cari] di dalam [teks]: kata pertama, kata terakhir, dan nilainya (1 = sama persis).
(int, int, double)? letakKutipan(String teks, String cari, {bool arab = true}) {
  final f = arab ? _ar : _id, t = _kunci(teks, f), c = [for (final x in _kunci(cari, f)) x.$1], n = c.length;
  if (n == 0 || t.isEmpty) return null;
  for (var i = 0; i + n <= t.length; i++) {
    var j = 0;
    while (j < n && t[i + j].$1 == c[j]) {
      j++;
    }
    if (j == n) return (t[i].$2, t[i + n - 1].$2, 1);
  }
  if (n < 4) return null;
  // urutan kata yang sama paling panjang; selisih kecil dibolehkan (beda cetakan, terpotong di tengah)
  bool mirip(String a, String b) => a == b || (a.length > 3 && b.length > 3 && (a.endsWith(b) || b.endsWith(a) || a.startsWith(b) || b.startsWith(a)));
  (int, int, double, int)? baik;
  for (var i = 0; i < t.length; i++) {
    for (var s = 0; s < (n < 6 ? n : 6); s++) {
      if (!mirip(t[i].$1, c[s])) continue;
      var a = i, k = s, ok = 0, akhir = i;
      while (a < t.length && k < n) {
        if (mirip(t[a].$1, c[k])) {
          ok++;
          akhir = a;
          a++;
          k++;
          continue;
        }
        (int, int)? maju;
        for (var d = 1; d <= 6 && maju == null; d++) {
          for (var x = 0; x <= d; x++) {
            final y = d - x;
            if (a + x < t.length && k + y < n && mirip(t[a + x].$1, c[k + y]) && (t[a + x].$1.length > 2 || d < 3)) {
              maju = (x, y);
              break;
            }
          }
        }
        if (maju == null) break;
        a += maju.$1;
        k += maju.$2;
      }
      final rentang = akhir - i + 1, nilai = ok / (n > rentang ? n : rentang);
      if (baik == null || nilai > baik.$3) baik = (t[i].$2, t[akhir].$2, nilai, ok);
    }
  }
  return baik != null && baik.$3 >= .6 && baik.$4 >= 4 ? (baik.$1, baik.$2, baik.$3) : null;
}

/// "A …" = dari A sampai akhir kalimatnya, "A … B" = dari A sampai B; harus sama persis.
(int, int)? _tepat(String teks, String pola) {
  final p = [for (final x in pola.split('…')) x.trim()], t = kataArab(teks), r = letakKutipan(teks, p[0]);
  if (r == null || r.$3 < 1) return null;
  if (p.length < 2) return (r.$1, r.$2);
  if (p[1].isNotEmpty) {
    final s = letakKutipan(t.skip(r.$2 + 1).join(' '), p[1]);
    return s != null && s.$3 == 1 ? (r.$1, r.$2 + 1 + s.$2) : null;
  }
  var i = r.$2;
  while (i < t.length - 1 && !_akhirKalimat.hasMatch(t[i])) {
    i++;
  }
  return (r.$1, i);
}

(int, int, double)? _diBlok(BlokKitab b, Kutipan q) {
  final ar = b.arab;
  if (q.tepat.isNotEmpty) return switch (_tepat(ar, q.tepat)) { final r? => (r.$1, r.$2, 1), _ => null };
  if (q.ar.isNotEmpty) {
    if (letakKutipan(ar, q.ar.replaceAll(_ujung, '')) case final r?) return r;
  }
  if (q.tr.isNotEmpty && b.terjemah.isNotEmpty) {
    if (letakKutipan(b.terjemah, q.tr.replaceAll(_ujung, ''), arab: false) case final r?) {
      final z = _dariTerjemah(b, r.$1, r.$2);
      return (z.$1, z.$2, r.$3 * .95);
    }
  }
  return null;
}

/// Rentang kata terjemah menjadi rentang kata Arab, menurut pasangan paragraf yang tampil.
(int, int) _dariTerjemah(BlokKitab b, int t0, int t1) {
  final n = kataArab(b.arab).length;
  if (b.bait != null || b.arab.isEmpty) return (0, n - 1);
  var a = 0, t = 0, dari = -1, ke = n - 1;
  for (final (x, y) in b.pasang) {
    final na = kataArab(x).length, nt = kataArab(y).length;
    if (t + nt > t0 && t <= t1) {
      if (dari < 0) dari = a;
      ke = a + na - 1;
    }
    a += na;
    t += nt;
  }
  return (dari < 0 ? 0 : dari, ke);
}

/// Kutipan panjang yang di kitabnya beberapa paragraf berurutan: semua paragrafnya ditandai.
List<Tanda>? _sambung(HalamanKitab h, int? blok, String ar) {
  final c = [for (final x in _kunci(ar, _ar)) x.$1];
  if (c.length < 8) return null;
  for (var j0 = blok ?? 0; j0 <= (blok ?? h.blok.length - 2) && j0 < h.blok.length; j0++) {
    final t = _kunci(h.blok[j0].arab, _ar);
    var p = -1;
    for (var k = 0; k < t.length && p < 0; k++) {
      final sisa = t.length - k;
      if (sisa >= 3 && sisa < c.length && [for (var m = 0; m < sisa; m++) m].every((m) => t[k + m].$1 == c[m])) p = k;
    }
    if (p < 0) continue;
    final l = <Tanda>[(j: j0, a: t[p].$2, b: t.last.$2)];
    var k = t.length - p;
    for (var j = j0 + 1; k < c.length && j < h.blok.length; j++) {
      final u = _kunci(h.blok[j].arab, _ar);
      var m = 0;
      while (m < u.length && k < c.length && u[m].$1 == c[k]) {
        m++;
        k++;
      }
      if (m == 0) break;
      l.add((j: j, a: 0, b: u[m - 1].$2));
      if (m < u.length) break;
    }
    if (l.length > 1 && k >= c.length * .9) return l;
  }
  return null;
}

/// Halaman dan kata yang dirujuk. [i] halaman awal, [blok] paragrafnya bila sudah diketahui.
({int i, List<Tanda> l})? cariRujukan(List<HalamanKitab> hal, int i, int? blok, Kutipan q) {
  if (i < 0 || i >= hal.length) return null;
  final h = hal[i], ada = blok != null && blok >= 0 && blok < h.blok.length;
  final calon = [i];
  for (var x = i + 1; x < hal.length && x <= i + 6 && hal[x].lanjutan; x++) {
    calon.add(x); // halaman sambungan fasal yang sama
  }
  ({int i, List<Tanda> l}) penuh(int x, int j) => (i: x, l: [(j: j, a: 0, b: kataArab(hal[x].blok[j].arab).length - 1)]);
  if (q.ar.isNotEmpty || q.tr.isNotEmpty || q.tepat.isNotEmpty) {
    if (ada) {
      if (_diBlok(h.blok[blok], q) case final r?) return (i: i, l: [(j: blok, a: r.$1, b: r.$2)]);
    }
    if (q.ar.isNotEmpty) {
      if (_sambung(h, ada ? blok : null, q.ar) case final l?) return (i: i, l: l);
    }
    (int, int, int, int, double)? baik;
    cari:
    for (final x in calon) {
      for (final (j, b) in hal[x].blok.indexed) {
        final r = _diBlok(b, q);
        if (r == null || (baik != null && r.$3 <= baik.$5)) continue;
        baik = (x, j, r.$1, r.$2, r.$3);
        if (r.$3 == 1) break cari;
      }
    }
    if (baik != null) return (i: baik.$1, l: [(j: baik.$2, a: baik.$3, b: baik.$4)]);
  }
  if (ada) return penuh(i, blok);
  if (q.no case final no?) {
    for (final x in calon) {
      for (final (j, b) in hal[x].blok.indexed) {
        final m = _nomor.firstMatch(b.terjemah);
        if (m != null && no >= int.parse(m[1]!) && no <= int.parse(m[2] ?? m[1]!)) return penuh(x, j);
      }
    }
  }
  return null;
}

/// Kata terjemah yang ikut ditandai di satu paragraf layar yang kata Arabnya [mulai] sampai [mulai]+[n]-1.
(int, int)? tandaTerjemah(String tr, Kutipan q, Tanda r, int mulai, int n) {
  final a = r.a > mulai ? r.a : mulai, b = r.b < mulai + n - 1 ? r.b : mulai + n - 1;
  if (a > b) return null;
  if (q.tr.isNotEmpty) {
    if (letakKutipan(tr, q.tr.replaceAll(_ujung, ''), arab: false) case final x?) return (x.$1, x.$2);
  }
  return (b - a + 1) / n >= .5 ? (0, kataArab(tr).length - 1) : null; // sebagian kecil saja yang dirujuk: Arabnya saja
}
