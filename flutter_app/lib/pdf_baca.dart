// Pembaca PDF kecil tanpa pustaka tambahan: tulisan beserta letaknya, garis tabel, dan apakah halamannya berisi gambar.
// Dipakai silabus_berkas.dart. Cara menyusun tulisannya mengikuti pdf.js (getTextContent, getOperatorList), jadi hasilnya sama dengan web.
// Tidak menggambar halaman. PDF hasil scan tidak bisa dibaca karena isinya gambar.
import 'dart:convert';
import 'dart:io' show ZLibDecoder;
import 'dart:math';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:pdf/pdf.dart' show PdfDocument, PdfFont;

import 'pdf_huruf.dart';

class PdfTerkunci implements Exception {}

class PdfRusak implements Exception {
  PdfRusak(this.sebab);
  final String sebab;
  @override
  String toString() => 'PDF rusak: $sebab';
}

/// Sepotong tulisan: x awal, x2 akhir, y garis dasar, h tinggi huruf; sp = diikuti spasi, sa = diawali spasi.
class TulisanPdf {
  TulisanPdf(this.t, this.x, this.x2, this.y, this.h, {this.sp = false, this.sa = false});
  final String t;
  final double x, x2, y, h;
  bool sp;
  final bool sa;
}

/// Garis lurus: p = letaknya (y untuk mendatar, x untuk tegak), a sampai b = rentangnya.
typedef GarisPdf = ({double p, double a, double b});

class HalamanPdf {
  final tulisan = <TulisanPdf>[];
  final datar = <GarisPdf>[], tegak = <GarisPdf>[];
  bool gambar = false;
}

// ---------- benda PDF ----------
class _Nama {
  const _Nama(this.n);
  final String n;
}

class _Kata {
  const _Kata(this.n);
  final String n; // perintah atau kata kunci
}

class _Rujuk {
  const _Rujuk(this.no, this.gen);
  final int no, gen;
}

typedef _Kamus = Map<String, Object?>;

class _Alir {
  _Alir(this.d, this.isi, {this.no = 0, this.gen = 0});
  final _Kamus d;
  Uint8List isi;
  final int no, gen;
  Uint8List? jadi;
}

bool _spasi(int c) => c == 32 || c == 10 || c == 13 || c == 9 || c == 12 || c == 0;
bool _batas(int c) => _spasi(c) || c == 40 || c == 41 || c == 60 || c == 62 || c == 91 || c == 93 || c == 123 || c == 125 || c == 47 || c == 37;
int _heks(int c) => c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;

const _habis = _Kata('\u0000'), _tutupLarik = _Kata(']'), _tutupKamus = _Kata('>>');

class _Baca {
  _Baca(this.b, [this.i = 0]);
  final Uint8List b;
  int i;

  void lewatSpasi() {
    while (i < b.length) {
      if (b[i] == 37) {
        while (i < b.length && b[i] != 10 && b[i] != 13) {
          i++;
        }
      } else if (_spasi(b[i])) {
        i++;
      } else {
        return;
      }
    }
  }

  /// [rujuk]: "12 0 R" dibaca sebagai rujukan (di badan berkas, bukan di isi halaman).
  Object? baca({bool rujuk = false, int dalam = 0}) {
    lewatSpasi();
    if (i >= b.length || dalam > 60) return _habis;
    final c = b[i];
    if (c == 47) return _nama();
    if (c == 40) return _teks();
    if (c == 91) {
      i++;
      final l = <Object?>[];
      while (true) {
        final x = baca(rujuk: rujuk, dalam: dalam + 1);
        if (identical(x, _tutupLarik) || identical(x, _habis)) return l;
        if (!identical(x, _tutupKamus)) l.add(x);
      }
    }
    if (c == 93) {
      i++;
      return _tutupLarik;
    }
    if (c == 60) {
      if (i + 1 < b.length && b[i + 1] == 60) {
        i += 2;
        final d = <String, Object?>{};
        while (true) {
          final k = baca(rujuk: rujuk, dalam: dalam + 1);
          if (identical(k, _tutupKamus) || identical(k, _habis)) return d;
          if (k is! _Nama) continue;
          final v = baca(rujuk: rujuk, dalam: dalam + 1);
          if (identical(v, _tutupKamus) || identical(v, _habis)) return d;
          d[k.n] = v;
        }
      }
      return _teksHeks();
    }
    if (c == 62) {
      final dua = i + 1 < b.length && b[i + 1] == 62;
      i += dua ? 2 : 1;
      return dua ? _tutupKamus : baca(rujuk: rujuk, dalam: dalam + 1);
    }
    if (c == 41 || c == 123 || c == 125) {
      i++;
      return _Kata(String.fromCharCode(c));
    }
    if ((c >= 48 && c <= 57) || c == 43 || c == 45 || c == 46) {
      final n = _angka();
      if (rujuk && n is int && n >= 0) {
        final simpan = i;
        lewatSpasi();
        final g = _bulat();
        if (g != null) {
          lewatSpasi();
          if (i < b.length && b[i] == 82 && (i + 1 >= b.length || _batas(b[i + 1]))) {
            i++;
            return _Rujuk(n, g);
          }
        }
        i = simpan;
      }
      return n;
    }
    final a = i;
    while (i < b.length && !_batas(b[i])) {
      i++;
    }
    if (i == a) {
      i++;
      return baca(rujuk: rujuk, dalam: dalam + 1);
    }
    final k = String.fromCharCodes(b, a, i);
    return switch (k) { 'true' => true, 'false' => false, 'null' => null, _ => _Kata(k) };
  }

  int? _bulat() {
    final a = i;
    var n = 0;
    while (i < b.length && b[i] >= 48 && b[i] <= 57) {
      n = n * 10 + b[i++] - 48;
    }
    return i == a ? null : n;
  }

  num _angka() {
    final a = i;
    var minus = false, titik = -1, ada = false;
    var n = 0.0;
    while (i < b.length && (b[i] == 43 || b[i] == 45)) {
      if (b[i++] == 45) minus = true;
    }
    for (; i < b.length; i++) {
      final c = b[i];
      if (c >= 48 && c <= 57) {
        ada = true;
        n = n * 10 + c - 48;
        if (titik >= 0) titik++;
      } else if (c == 46 && titik < 0) {
        titik = 0;
      } else if (c != 45) {
        break; // "12-3" yang keliru dibaca 123, sama dengan pembaca lain
      }
    }
    if (i == a) i++;
    if (!ada) return 0;
    if (titik > 0) return (minus ? -n : n) / pow(10, titik);
    return n.abs() < 1e15 ? (minus ? -n : n).toInt() : 0;
  }

  _Nama _nama() {
    i++;
    final o = StringBuffer();
    while (i < b.length && !_batas(b[i])) {
      if (b[i] == 35 && i + 2 < b.length && _heks(b[i + 1]) >= 0 && _heks(b[i + 2]) >= 0) {
        o.writeCharCode(_heks(b[i + 1]) * 16 + _heks(b[i + 2]));
        i += 3;
      } else {
        o.writeCharCode(b[i++]);
      }
    }
    return _Nama('$o');
  }

  Uint8List _teks() {
    i++;
    final o = BytesBuilder(copy: false);
    var dalam = 1;
    while (i < b.length) {
      var c = b[i++];
      if (c == 40) dalam++;
      if (c == 41 && --dalam == 0) break;
      if (c != 92) {
        if (c == 13) {
          if (i < b.length && b[i] == 10) i++;
          c = 10;
        }
        o.addByte(c);
        continue;
      }
      if (i >= b.length) break;
      c = b[i++];
      if (c >= 48 && c <= 55) {
        var n = c - 48;
        for (var k = 0; k < 2 && i < b.length && b[i] >= 48 && b[i] <= 55; k++) {
          n = n * 8 + b[i++] - 48;
        }
        o.addByte(n & 255);
      } else if (c == 13) {
        if (i < b.length && b[i] == 10) i++;
      } else if (c != 10) {
        o.addByte(switch (c) { 110 => 10, 114 => 13, 116 => 9, 98 => 8, 102 => 12, _ => c });
      }
    }
    return o.takeBytes();
  }

  Uint8List _teksHeks() {
    i++;
    final o = BytesBuilder(copy: false);
    var tinggi = -1;
    while (i < b.length && b[i] != 62) {
      final h = _heks(b[i++]);
      if (h < 0) continue;
      if (tinggi < 0) {
        tinggi = h;
      } else {
        o.addByte(tinggi * 16 + h);
        tinggi = -1;
      }
    }
    i++;
    if (tinggi >= 0) o.addByte(tinggi * 16);
    return o.takeBytes();
  }
}

int _cari(Uint8List b, String kata, int dari, [int? sampai]) {
  final k = kata.codeUnits, z = min(sampai ?? b.length, b.length) - k.length;
  for (var i = max(0, dari); i <= z; i++) {
    var j = 0;
    while (j < k.length && b[i + j] == k[j]) {
      j++;
    }
    if (j == k.length) return i;
  }
  return -1;
}

int _cariAkhir(Uint8List b, String kata) {
  final k = kata.codeUnits;
  for (var i = b.length - k.length; i >= 0; i--) {
    var j = 0;
    while (j < k.length && b[i + j] == k[j]) {
      j++;
    }
    if (j == k.length) return i;
  }
  return -1;
}

double _d(Object? x) => x is num ? x.toDouble() : 0;

// ---------- berkas ----------
class BukaPdf {
  BukaPdf(this._b) {
    if (_cari(_b, '%PDF', 0, 1024) < 0) throw PdfRusak('bukan PDF');
    _awal = _cari(_b, '%PDF', 0, 1024);
    try {
      _bacaTabel();
      _siapkanKunci();
      _hal = _halaman();
    } on PdfTerkunci {
      rethrow;
    } catch (_) {
      _hal = const [];
    }
    if (_hal.isEmpty) {
      // tabel isinya rusak atau tidak lengkap: semua benda dicari sendiri dari awal berkas
      _susunUlang();
      _siapkanKunci();
      _hal = _halaman();
    }
    if (_hal.isEmpty) throw PdfRusak('tidak ada halaman');
  }

  final Uint8List _b;
  int _awal = 0;
  _Kamus _ekor = {};
  final _letak = <int, (int, int)>{}; // no → (letak, gen); letak negatif = di dalam benda majemuk
  final _dalam = <int, (int, int)>{}; // no → (benda majemuk, urutan)
  final _isi = <int, Object?>{};
  final _majemuk = <int, List<Object?>>{};
  final _huruf = <Object, _Huruf>{};
  _Kunci? _kunci;
  late List<_Kamus> _hal;

  int get jumlah => _hal.length;

  Object? _a(Object? x) {
    for (var n = 0; x is _Rujuk && n < 20; n++) {
      x = _ambil(x.no);
    }
    return x is _Rujuk ? null : x;
  }

  _Kamus? _kamus(Object? x) => switch (_a(x)) { final _Kamus k => k, final _Alir s => s.d, _ => null };
  List<Object?>? _larik(Object? x) => switch (_a(x)) { final List<Object?> l when l is! Uint8List => l, _ => null };
  String? _namaDari(Object? x) => switch (_a(x)) { final _Nama n => n.n, _ => null };

  Object? _ambil(int no) {
    if (_isi.containsKey(no)) return _isi[no];
    _isi[no] = null; // rujukan melingkar berhenti di sini
    final l = _letak[no];
    Object? v;
    if (l != null) {
      v = _bendaDi(l.$1, no);
    } else if (_dalam[no] case final d?) {
      final m = _bukaMajemuk(d.$1);
      v = d.$2 < m.length ? m[d.$2] : null;
    }
    return _isi[no] = v;
  }

  Object? _bendaDi(int di, int no) {
    final r = _Baca(_b, di), n = r.baca(), g = r.baca(), o = r.baca();
    if (n is! int || g is! int || o is! _Kata || o.n != 'obj' || (no >= 0 && n != no)) throw PdfRusak('benda $no');
    final v = r.baca(rujuk: true);
    if (v is! _Kamus) return v is _Kata ? null : v;
    r.lewatSpasi();
    if (_cari(_b, 'stream', r.i, r.i + 6) != r.i) return v;
    var a = r.i + 6;
    if (a < _b.length && _b[a] == 13) a++;
    if (a < _b.length && _b[a] == 10) a++;
    final p = _a(v['Length']);
    var z = -1;
    if (p is int && p >= 0 && a + p <= _b.length) {
      final e = _cari(_b, 'endstream', a + p, a + p + 14);
      if (e >= 0) z = a + p;
    }
    if (z < 0) {
      final e = _cari(_b, 'endstream', a);
      z = e < 0 ? _b.length : e;
      if (z > a && _b[z - 1] == 10) z--;
      if (z > a && _b[z - 1] == 13) z--;
    }
    return _Alir(v, Uint8List.sublistView(_b, a, z), no: n, gen: g);
  }

  List<Object?> _bukaMajemuk(int no) => _majemuk[no] ??= () {
        final s = _a(_Rujuk(no, 0));
        if (s is! _Alir) return const <Object?>[];
        final b = _buka(s), n = _a(s.d['N']), awal = _a(s.d['First']);
        if (n is! int || awal is! int) return const <Object?>[];
        final r = _Baca(b), letak = <int>[];
        for (var i = 0; i < n; i++) {
          r.baca();
          final l = r.baca();
          if (l is! int) break;
          letak.add(l);
        }
        return [for (final l in letak) switch (_Baca(b, awal + l).baca(rujuk: true)) { _Kata() => null, final v => v }];
      }();

  void _bacaTabel() {
    final s = _cariAkhir(_b, 'startxref');
    if (s < 0) throw PdfRusak('startxref');
    final a = _Baca(_b, s + 9).baca();
    if (a is! int) throw PdfRusak('startxref');
    final sudah = <int>{}, antre = <int>[a];
    while (antre.isNotEmpty) {
      final di = antre.removeAt(0) + _awal;
      if (di < 0 || di >= _b.length || !sudah.add(di)) continue;
      final r = _Baca(_b, di)..lewatSpasi();
      _Kamus d;
      if (_cari(_b, 'xref', r.i, r.i + 4) == r.i) {
        r.i += 4;
        while (true) {
          final m = r.baca();
          if (m is _Kata && m.n == 'trailer') break;
          final n = r.baca();
          if (m is! int || n is! int) throw PdfRusak('xref');
          for (var k = 0; k < n; k++) {
            final l = r.baca(), g = r.baca(), j = r.baca();
            if (l is! int || g is! int || j is! _Kata) throw PdfRusak('xref');
            if (j.n == 'n' && l > 0 && !_dalam.containsKey(m + k)) _letak.putIfAbsent(m + k, () => (l + _awal, g));
          }
        }
        final e = r.baca(rujuk: true);
        if (e is! _Kamus) throw PdfRusak('trailer');
        d = e;
      } else {
        final s = _bendaDi(r.i, -1);
        if (s is! _Alir) throw PdfRusak('xref');
        d = s.d;
        final b = _buka(s, kunci: false), w = [for (final x in _larik(d['W']) ?? const []) x is int ? x : 0], idx = _larik(d['Index']) ?? [0, _a(d['Size'])];
        if (w.length < 3) throw PdfRusak('xref');
        var i = 0;
        int ambil(int n, int bila) {
          if (n == 0) return bila;
          var v = 0;
          for (var k = 0; k < n; k++) {
            v = v * 256 + b[i++];
          }
          return v;
        }

        for (var q = 0; q + 1 < idx.length; q += 2) {
          final m = idx[q], n = idx[q + 1];
          if (m is! int || n is! int) break;
          for (var k = 0; k < n && i + w[0] + w[1] + w[2] <= b.length; k++) {
            final j = ambil(w[0], 1), x = ambil(w[1], 0), y = ambil(w[2], 0), no = m + k;
            if (_letak.containsKey(no) || _dalam.containsKey(no)) continue;
            if (j == 1) _letak[no] = (x + _awal, y);
            if (j == 2) _dalam[no] = (x, y);
          }
        }
      }
      for (final e in d.entries) {
        _ekor.putIfAbsent(e.key, () => e.value);
      }
      if (d['XRefStm'] case final int x) antre.add(x);
      if (d['Prev'] case final int x) antre.add(x);
    }
  }

  void _susunUlang() {
    _letak.clear();
    _dalam.clear();
    _isi.clear();
    _majemuk.clear();
    final ekor = <String, Object?>{};
    // "12 0 obj" di mana pun; yang belakangan menang karena itu perubahan terakhir
    for (var i = _cari(_b, ' obj', 0); i >= 0; i = _cari(_b, ' obj', i + 4)) {
      var g = i;
      while (g > 0 && _b[g - 1] >= 48 && _b[g - 1] <= 57) {
        g--;
      }
      if (g == i || g == 0 || !_spasi(_b[g - 1])) continue;
      var n = g;
      while (n > 0 && _spasi(_b[n - 1])) {
        n--;
      }
      final z = n;
      while (n > 0 && _b[n - 1] >= 48 && _b[n - 1] <= 57) {
        n--;
      }
      if (n == z) continue;
      _letak[int.parse(String.fromCharCodes(_b, n, z))] = (n, int.parse(String.fromCharCodes(_b, g, i)));
    }
    for (var i = _cari(_b, 'trailer', 0); i >= 0; i = _cari(_b, 'trailer', i + 7)) {
      if (_Baca(_b, i + 7).baca(rujuk: true) case final _Kamus d) ekor.addAll(d);
    }
    for (final no in _letak.keys.toList()) {
      Object? v;
      try {
        v = _ambil(no);
      } catch (_) {
        _isi[no] = null;
      }
      if (v is _Alir && v.d['Type'] is _Nama) {
        final t = (v.d['Type'] as _Nama).n;
        if (t == 'XRef') v.d.forEach((k, x) => k == 'Root' || k == 'Encrypt' || k == 'ID' ? ekor[k] = x : null);
        if (t == 'ObjStm') {
          try {
            final b = _buka(v), n = _a(v.d['N']);
            final r = _Baca(b);
            for (var k = 0; n is int && k < n; k++) {
              final x = r.baca();
              r.baca();
              if (x is int && !_letak.containsKey(x)) _dalam[x] = (no, k);
            }
          } catch (_) {}
        }
      }
      if (v is _Kamus && v['Type'] is _Nama && (v['Type'] as _Nama).n == 'Catalog') ekor['Root'] = _Rujuk(no, 0);
    }
    _isi.removeWhere((_, v) => v == null);
    _ekor = ekor;
  }

  List<_Kamus> _halaman() {
    final akar = _kamus(_ekor['Root']), hasil = <_Kamus>[], sudah = <Object>{};
    void turun(Object? x, _Kamus warisan, int dalam) {
      final d = _kamus(x);
      if (d == null || dalam > 40 || !sudah.add(identityHashCode(d))) return;
      final w = {...warisan, for (final k in const ['Resources', 'MediaBox', 'CropBox']) if (d.containsKey(k)) k: d[k]};
      final anak = _larik(d['Kids']);
      if (anak != null && _namaDari(d['Type']) != 'Page') {
        for (final a in anak) {
          turun(a, w, dalam + 1);
        }
      } else {
        hasil.add({...w, ...d});
      }
    }

    if (akar != null) turun(akar['Pages'], const {}, 0);
    return hasil;
  }

  // ---------- kunci (PDF yang hanya dibatasi izinnya tetap terbuka tanpa kata sandi) ----------
  void _siapkanKunci() {
    _kunci = null;
    final e = _kamus(_ekor['Encrypt']);
    if (e == null) return;
    // rujukan di dalam berkas terkunci: kamusnya sendiri tidak dikunci
    _kunci = _Kunci.buat({for (final x in e.entries) x.key: _a(x.value)}, _larik(_ekor['ID'])?.firstOrNull, _kamus);
    if (_kunci == null) throw PdfTerkunci();
    _isi.removeWhere((k, _) => _dalam.containsKey(k));
    _majemuk.clear();
  }

  Uint8List _buka(_Alir s, {bool kunci = true}) {
    if (s.jadi != null) return s.jadi!;
    var b = s.isi;
    final f0 = _a(s.d['Filter'] ?? s.d['F']), p0 = _a(s.d['DecodeParms'] ?? s.d['DP']);
    final f = [for (final x in f0 is List ? f0 : [if (f0 != null) f0]) _namaDari(x) ?? ''], p = p0 is List ? p0 : [p0];
    if (kunci && _kunci != null && s.no > 0 && _namaDari(s.d['Type']) != 'XRef' && !f.contains('Crypt')) b = _kunci!.buka(b, s.no, s.gen);
    for (final (i, n) in f.indexed) {
      final q = i < p.length ? _kamus(p[i]) : null;
      switch (n) {
        case 'FlateDecode' || 'Fl':
          b = _duga(_kempis(b), q);
        case 'LZWDecode' || 'LZW':
          b = _duga(_lzw(b, _a(q?['EarlyChange']) == 0 ? 0 : 1), q);
        case 'ASCII85Decode' || 'A85':
          b = _a85(b);
        case 'ASCIIHexDecode' || 'AHx':
          b = (_Baca(Uint8List.fromList([60, ...b, 62]))).baca() as Uint8List;
        case 'RunLengthDecode' || 'RL':
          b = _runtun(b);
        case 'Crypt':
          break;
        default:
          throw PdfRusak('saringan $n'); // gambar: tidak dibaca
      }
    }
    return s.jadi = b;
  }

  static Uint8List _kempis(Uint8List b) {
    Uint8List coba(Uint8List x, bool mentah) {
      final o = BytesBuilder();
      // isi yang terpotong tetap diambil sebanyak yang terbaca
      try {
        final masuk = ZLibDecoder(raw: mentah).startChunkedConversion(_Tampung(o));
        for (var i = 0; i < x.length; i += 1024) {
          masuk.add(Uint8List.sublistView(x, i, min(i + 1024, x.length)));
          if (o.length > 60000000) throw PdfRusak('isi terlalu besar');
        }
        masuk.close();
      } on PdfRusak {
        rethrow;
      } catch (_) {}
      return o.takeBytes();
    }

    var a = 0;
    while (a < b.length && _spasi(b[a]) && a < 4) {
      a++; // baris baru yang ikut terbawa
    }
    final h = coba(b, false);
    if (h.isNotEmpty || b.length < 3) return h;
    final h2 = a > 0 ? coba(Uint8List.sublistView(b, a), false) : h;
    return h2.isNotEmpty ? h2 : coba(Uint8List.sublistView(b, 2), true);
  }

  Uint8List _duga(Uint8List b, _Kamus? q) {
    final j = _a(q?['Predictor']) ?? 1;
    if (j is! int || j < 2) return b;
    int n(String k, int bila) => switch (_a(q?[k])) { final int v => v, _ => bila };
    final warna = n('Colors', 1), bit = n('BitsPerComponent', 8), kolom = n('Columns', 1), titik = max(1, warna * bit ~/ 8), lebar = (warna * bit * kolom + 7) ~/ 8;
    if (lebar <= 0) return b;
    if (j == 2) {
      final o = Uint8List.fromList(b);
      if (bit == 8) {
        for (var r = 0; r < o.length; r += lebar) {
          for (var i = titik; i < lebar && r + i < o.length; i++) {
            o[r + i] = o[r + i] + o[r + i - titik];
          }
        }
      }
      return o;
    }
    final baris = (b.length + lebar) ~/ (lebar + 1), o = Uint8List(baris * lebar);
    for (var r = 0; r < baris; r++) {
      final s = r * (lebar + 1), t = r * lebar, cara = b[s];
      for (var i = 0; i < lebar && s + 1 + i < b.length; i++) {
        final kiri = i >= titik ? o[t + i - titik] : 0, atas = r > 0 ? o[t + i - lebar] : 0, serong = i >= titik && r > 0 ? o[t + i - lebar - titik] : 0;
        final d = switch (cara) {
          1 => kiri,
          2 => atas,
          3 => (kiri + atas) >> 1,
          4 => () {
              final e = kiri + atas - serong, x = (e - kiri).abs(), y = (e - atas).abs(), z = (e - serong).abs();
              return x <= y && x <= z ? kiri : y <= z ? atas : serong;
            }(),
          _ => 0,
        };
        o[t + i] = b[s + 1 + i] + d;
      }
    }
    return o;
  }

  static Uint8List _lzw(Uint8List b, int awal) {
    final o = BytesBuilder(copy: false);
    var tabel = [for (var i = 0; i < 258; i++) Uint8List.fromList([if (i < 256) i])], lebar = 9, sisa = 0, bit = 0;
    Uint8List? lalu;
    for (final x in b) {
      sisa = (sisa << 8 | x) & 0xffffff;
      bit += 8;
      if (bit < lebar) continue;
      final k = sisa >> (bit - lebar) & ((1 << lebar) - 1);
      bit -= lebar;
      if (k == 257) break;
      if (k == 256) {
        tabel = tabel.sublist(0, 258);
        lebar = 9;
        lalu = null;
        continue;
      }
      if (k > tabel.length || (k == tabel.length && lalu == null)) break;
      final kini = k < tabel.length ? tabel[k] : Uint8List.fromList([...lalu!, lalu[0]]);
      o.add(kini);
      if (lalu != null && tabel.length < 4096) tabel.add(Uint8List.fromList([...lalu, kini[0]]));
      lalu = kini;
      final n = tabel.length + awal;
      lebar = n >= 2048 ? 12 : n >= 1024 ? 11 : n >= 512 ? 10 : 9;
    }
    return o.takeBytes();
  }

  static Uint8List _a85(Uint8List b) {
    final o = BytesBuilder(copy: false), g = <int>[];
    void keluar(int n) {
      var v = 0;
      for (final x in g) {
        v = v * 85 + x;
      }
      for (var k = 0; k < n; k++) {
        o.addByte(v >> (24 - 8 * k) & 255);
      }
      g.clear();
    }

    for (final c in b) {
      if (c == 126) break;
      if (c == 122 && g.isEmpty) {
        o.add(const [0, 0, 0, 0]);
      } else if (c >= 33 && c <= 117) {
        g.add(c - 33);
        if (g.length == 5) keluar(4);
      }
    }
    if (g.length > 1) {
      final n = g.length - 1;
      while (g.length < 5) {
        g.add(84);
      }
      keluar(n);
    }
    return o.takeBytes();
  }

  static Uint8List _runtun(Uint8List b) {
    final o = BytesBuilder();
    for (var i = 0; i < b.length;) {
      final n = b[i++];
      if (n == 128) break;
      if (n < 128) {
        o.add(Uint8List.sublistView(b, i, min(i + n + 1, b.length)));
        i += n + 1;
      } else if (i < b.length) {
        o.add(List.filled(257 - n, b[i++]));
      }
    }
    return o.takeBytes();
  }

  // ---------- halaman ----------
  HalamanPdf halaman(int i) {
    final d = _hal[i], h = HalamanPdf(), isi = _a(d['Contents']);
    final k = [for (final x in _larik(d['CropBox'] ?? d['MediaBox']) ?? const []) _d(_a(x))];
    final kotak = k.length == 4 && k[0] != k[2] && k[1] != k[3] ? [min(k[0], k[2]), min(k[1], k[3]), max(k[0], k[2]), max(k[1], k[3])] : [0.0, 0.0, 612.0, 792.0];
    final b = BytesBuilder();
    for (final s in isi is List ? isi : [isi]) {
      if (_a(s) case final _Alir a) {
        try {
          b
            ..add(_buka(a))
            ..addByte(10);
        } on PdfRusak {
          continue;
        }
      }
    }
    _Isi(this, h, kotak).jalan(b.takeBytes(), _kamus(d['Resources']) ?? const {}, _Gaya(), 0);
    return h;
  }

  _Huruf _hurufDari(Object? r) => _huruf[r is _Rujuk ? r.no : identityHashCode(r)] ??= _Huruf.buat(this, _kamus(r) ?? const {});
}

class _Tampung extends ByteConversionSink {
  _Tampung(this.o);
  final BytesBuilder o;
  @override
  void add(List<int> x) => o.add(x);
  @override
  void close() {}
}

// ---------- huruf ----------
class _Aksara {
  const _Aksara(this.kode, this.lebar, this.teks, this.spasi);
  final int kode;
  final double lebar;
  final String teks;
  final bool spasi; // kode satu bita 32: ikut jarak antarkata
}

class _Huruf {
  _Huruf(this.nama, this.dua, this.lebar, this.bawaan, this.peta, this.dasar, this.skala, this.cid, this.panjang);
  final String nama;
  final bool dua; // huruf gabungan: kodenya dua bita (atau menurut [panjang])
  final Map<int, double> lebar;
  final double bawaan, skala;
  final Map<int, String> peta;
  final String Function(int) dasar;
  final int Function(int)? cid;
  final List<(int, int, int)> panjang; // (bita, dari, sampai)
  final _ingat = <int, _Aksara>{};

  static _Huruf buat(BukaPdf f, _Kamus d) {
    final jenis = f._namaDari(d['Subtype']) ?? '', nama = f._namaDari(d['BaseFont']) ?? '${identityHashCode(d)}';
    final peta = <int, String>{}, panjang = <(int, int, int)>[];
    if (f._a(d['ToUnicode']) case final _Alir s) _PetaKode.baca(f._buka(s), huruf: peta);
    if (jenis == 'Type0') {
      final a = f._kamus(f._larik(d['DescendantFonts'])?.firstOrNull) ?? const {}, w = <int, double>{}, l = f._larik(a['W']) ?? const [];
      for (var i = 0; i + 1 < l.length;) {
        final m = f._a(l[i]), n = f._a(l[i + 1]);
        if (m is! int) break;
        if (n is List) {
          for (final (k, x) in n.indexed) {
            w[m + k] = _d(f._a(x));
          }
          i += 2;
        } else {
          final x = i + 2 < l.length ? _d(f._a(l[i + 2])) : 0.0;
          for (var k = m; n is int && k <= n && k - m < 70000; k++) {
            w[k] = x;
          }
          i += 3;
        }
      }
      Map<int, int>? cid;
      List<(int, int, int)>? rentang;
      if (f._a(d['Encoding']) case final _Alir s) _PetaKode.baca(f._buka(s), cid: cid = {}, rentang: rentang = [], panjang: panjang);
      final dw = f._a(a['DW']);
      return _Huruf(nama, true, w, dw is num ? dw.toDouble() : 1000, peta, (_) => '', .001, cid == null ? null : (c) => cid![c] ?? rentang!.where((r) => c >= r.$1 && c <= r.$2).map((r) => r.$3 + c - r.$1).firstOrNull ?? 0, panjang);
    }
    // huruf biasa: satu bita, namanya dari susunan kode dan perubahannya
    final e = f._a(d['Encoding']), ek = f._kamus(e), dasarNama = e is _Nama ? e.n : f._namaDari(ek?['BaseEncoding']);
    final sifat = f._kamus(d['FontDescriptor']), tanda = f._a(sifat?['Flags']), simbol = tanda is int && tanda & 4 != 0;
    final atas = dasarNama == 'MacRomanEncoding' ? kodeMac : dasarNama == 'WinAnsiEncoding' || jenis == 'TrueType' || (dasarNama == null && ek == null && simbol) ? kodeWin : kodeStandar;
    final beda = <int, String>{};
    var k = 0;
    for (final x in f._larik(ek?['Differences']) ?? const []) {
      final v = f._a(x);
      if (v is int) k = v;
      if (v is _Nama) beda[k++] = _dariNama(v.n);
    }
    String dasar(int c) {
      if (beda[c] case final x?) return x;
      if (c < 32) return '';
      if (c < 128) return identical(atas, kodeStandar) && c == 39 ? '\u2019' : identical(atas, kodeStandar) && c == 96 ? '\u2018' : String.fromCharCode(c);
      return c > 255 || atas.codeUnitAt(c - 128) == 0 ? '' : atas[c - 128];
    }

    final w = <int, double>{}, l = f._larik(d['Widths']), m = f._a(d['FirstChar']);
    if (l != null) {
      for (final (i, x) in l.indexed) {
        w[(m is int ? m : 0) + i] = _d(f._a(x));
      }
    } else {
      final h = _bawaan(nama);
      for (var c = 32; c < 256; c++) {
        final u = dasar(c);
        w[c] = 1000 * h.glyphMetrics(u.isEmpty || u.codeUnitAt(0) > 255 ? c : u.codeUnitAt(0)).advanceWidth;
      }
    }
    final hilang = f._a(sifat?['MissingWidth']), skala = jenis == 'Type3' ? _d(f._a((f._larik(d['FontMatrix']) ?? const [.001]).first)) : .001;
    return _Huruf(nama, false, w, hilang is num ? hilang.toDouble() : 0, peta, dasar, skala, null, panjang);
  }

  static PdfFont _bawaan(String n) {
    final d = PdfDocument(), t = n.toLowerCase(), tebal = t.contains('bold'), miring = t.contains('italic') || t.contains('oblique');
    if (t.contains('courier')) return tebal ? PdfFont.courierBold(d) : PdfFont.courier(d);
    if (t.contains('times') || t.contains('serif') && !t.contains('sans')) return tebal ? (miring ? PdfFont.timesBoldItalic(d) : PdfFont.timesBold(d)) : (miring ? PdfFont.timesItalic(d) : PdfFont.times(d));
    return tebal ? PdfFont.helveticaBold(d) : PdfFont.helvetica(d);
  }

  static String _dariNama(String n) {
    if (n == '.notdef') return '';
    final c = namaHuruf[n];
    if (c != null) return String.fromCharCode(c);
    if (n.length == 1) return n;
    final m = RegExp(r'^(?:uni|u)([0-9A-Fa-f]{4,6})').firstMatch(n);
    if (m != null) {
      final v = int.parse(n.startsWith('uni') ? m[1]!.substring(0, 4) : m[1]!, radix: 16);
      return v > 0x10ffff || (v >= 0xd800 && v < 0xe000) ? '' : String.fromCharCode(v);
    }
    final t = n.indexOf('.');
    return t > 0 ? _dariNama(n.substring(0, t)) : '';
  }

  List<_Aksara> urai(Uint8List b) {
    final o = <_Aksara>[];
    for (var i = 0; i < b.length;) {
      var n = dua ? 2 : 1, c = 0;
      if (panjang.isNotEmpty) {
        n = 0;
        for (var k = 1, v = 0; k <= 4 && i + k <= b.length; k++) {
          v = v << 8 | b[i + k - 1];
          if (panjang.any((r) => r.$1 == k && v >= r.$2 && v <= r.$3)) {
            n = k;
            break;
          }
        }
        if (n == 0) n = panjang.first.$1;
      }
      for (var k = 0; k < n && i + k < b.length; k++) {
        c = c << 8 | b[i + k];
      }
      i += n;
      o.add(_ingat[c * 8 + n] ??= () {
        var t = peta[c] ?? dasar(c);
        if (t.length > 1 && _kananKiri(t)) t = String.fromCharCodes(t.runes.toList().reversed); // satu gambar berisi dua huruf Arab (لا): urutan tampilnya dibalik dulu
        return _Aksara(c, lebar[cid == null ? c : cid!(c)] ?? bawaan, t, n == 1 && c == 32);
      }());
    }
    return o;
  }
}

bool _kananKiri(String t) => t.runes.every((c) => (c >= 0x590 && c <= 0x8ff) || (c >= 0xfb1d && c <= 0xfefc));

/// Isi CMap: kode huruf menjadi tulisan (ToUnicode) atau menjadi nomor huruf (Encoding).
class _PetaKode {
  static int _n(Uint8List b) => b.fold(0, (a, x) => a << 8 | x);
  static String _t(Uint8List b) => b.length == 1 ? String.fromCharCode(b[0]) : String.fromCharCodes([for (var i = 0; i + 1 < b.length; i += 2) b[i] << 8 | b[i + 1]]);

  static void baca(Uint8List b, {Map<int, String>? huruf, Map<int, int>? cid, List<(int, int, int)>? rentang, List<(int, int, int)>? panjang}) {
    final r = _Baca(b);
    var x = <Object?>[];
    while (true) {
      final v = r.baca();
      if (identical(v, _habis)) return;
      if (v is! _Kata) {
        x.add(v);
        continue;
      }
      switch (v.n) {
        case 'endcodespacerange':
          for (var i = 0; i + 1 < x.length; i += 2) {
            if (x[i] case final Uint8List a) panjang?.add((a.length, _n(a), _n(x[i + 1]! as Uint8List)));
          }
        case 'endbfchar':
          for (var i = 0; i + 1 < x.length; i += 2) {
            if (x[i] case final Uint8List a) if (x[i + 1] case final Uint8List t) huruf?[_n(a)] = _t(t);
          }
        case 'endbfrange':
          for (var i = 0; i + 2 < x.length; i += 3) {
            if (x[i] is! Uint8List || x[i + 1] is! Uint8List) continue;
            final a = _n(x[i]! as Uint8List), z = _n(x[i + 1]! as Uint8List), t = x[i + 2];
            if (t is Uint8List) {
              final s = _t(t);
              if (s.isEmpty) continue;
              for (var k = a; k <= z && k - a < 65536; k++) {
                huruf?[k] = s.substring(0, s.length - 1) + String.fromCharCode((s.codeUnitAt(s.length - 1) + k - a) & 0xffff);
              }
            } else if (t is List) {
              for (final (k, s) in t.indexed) {
                if (s is Uint8List) huruf?[a + k] = _t(s);
              }
            }
          }
        case 'endcidchar':
          for (var i = 0; i + 1 < x.length; i += 2) {
            if (x[i] case final Uint8List a) if (x[i + 1] case final int n) cid?[_n(a)] = n;
          }
        case 'endcidrange':
          for (var i = 0; i + 2 < x.length; i += 3) {
            if (x[i] case final Uint8List a) if (x[i + 1] case final Uint8List z) if (x[i + 2] case final int n) rentang?.add((_n(a), _n(z), n));
          }
      }
      x = [];
    }
  }
}

// ---------- isi halaman ----------
typedef _M = List<double>;
_M _kali(_M a, _M b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
double _panjang(double a, double b) => sqrt(a * a + b * b);

class _Gaya {
  _M m = const [1, 0, 0, 1, 0, 0], t = const [1, 0, 0, 1, 0, 0], tb = const [1, 0, 0, 1, 0, 0];
  double jarakHuruf = 0, jarakKata = 0, skala = 1, turun = 0, naik = 0, besar = 0;
  _Huruf? huruf;
  _Gaya salin() => _Gaya()
    ..m = m
    ..t = t
    ..tb = tb
    ..jarakHuruf = jarakHuruf
    ..jarakKata = jarakKata
    ..skala = skala
    ..turun = turun
    ..naik = naik
    ..besar = besar
    ..huruf = huruf;
  _M get letak => _kali(m, _kali(t, [besar * skala, 0, 0, besar, 0, naik]));
  void geser(double x) => t = _kali(t, [1, 0, 0, 1, x, 0]);
  void baris(double x, double y) => t = tb = _kali(tb, [1, 0, 0, 1, x, y]);
}

final _reSpasi = RegExp(r'^\s$'), _reTempel = RegExp(r'^\p{Mn}+$', unicode: true), _reGaib = RegExp(r'^\p{Cf}+$', unicode: true);

class _Isi {
  _Isi(this.f, this.h, this.kotak);
  final BukaPdf f;
  final HalamanPdf h;
  final List<double> kotak;

  void jalan(Uint8List b, _Kamus bahan, _Gaya g0, int dalam) {
    var g = g0;
    final tumpuk = <_Gaya>[], r = _Baca(b), s = _Susun(this);
    var a = <Object?>[];
    final jalur = <(int, List<double>)>[]; // 0 pindah, 1 garis, 2 lengkung, 4 tutup
    double n(int i) => i < a.length ? _d(a[i]) : 0;
    void tulis(Object? x) {
      if (x is Uint8List && g.huruf != null) s.tulis(g, x, 0);
    }

    while (true) {
      final v = r.baca();
      if (identical(v, _habis)) break;
      if (v is! _Kata) {
        if (a.length < 64) a.add(v);
        continue;
      }
      switch (v.n) {
        case 'q':
          tumpuk.add(g.salin());
        case 'Q':
          if (tumpuk.isNotEmpty) g = tumpuk.removeLast();
        case 'cm':
          g.m = _kali(g.m, [for (var i = 0; i < 6; i++) n(i)]);
        case 'BT':
          g.t = g.tb = const [1, 0, 0, 1, 0, 0];
        case 'Tf':
          if (a.length > 1 && a[0] is _Nama) {
            g.huruf = switch (f._kamus(bahan['Font'])?[(a[0]! as _Nama).n]) { null => f._hurufDari(const <String, Object?>{}), final x => f._hurufDari(x) };
            g.besar = n(1);
          }
        case 'Td':
          g.baris(n(0), n(1));
        case 'TD':
          g.turun = -n(1);
          g.baris(n(0), n(1));
        case 'Tm':
          g.t = g.tb = [for (var i = 0; i < 6; i++) n(i)];
          s.ubahSkala(g);
        case 'T*':
          g.baris(0, -g.turun);
        case 'Tc':
          g.jarakHuruf = n(0);
        case 'Tw':
          g.jarakKata = n(0);
        case 'Tz':
          g.skala = n(0) / 100;
        case 'TL':
          g.turun = n(0);
        case 'Ts':
          g.naik = n(0);
        case 'Tj':
          tulis(a.firstOrNull);
        case "'":
          g.baris(0, -g.turun);
          tulis(a.firstOrNull);
        case '"':
          g
            ..jarakKata = n(0)
            ..jarakHuruf = n(1)
            ..baris(0, -g.turun);
          tulis(a.lastOrNull);
        case 'TJ':
          if (g.huruf == null || a.isEmpty || a[0] is! List) break;
          var gabung = BytesBuilder(copy: false);
          for (final x in a[0]! as List<Object?>) {
            if (x is Uint8List) gabung.add(x);
            if (x is num && x != 0) s.tulis(g, gabung.takeBytes(), -x * g.besar / 1000);
          }
          if (gabung.isNotEmpty) s.tulis(g, gabung.takeBytes(), 0);
        case 'gs':
          final x = f._larik(f._kamus(f._kamus(bahan['ExtGState'])?[a.firstOrNull is _Nama ? (a.first! as _Nama).n : ''])?['Font']);
          if (x != null && x.length > 1) {
            s.tutup();
            g
              ..huruf = f._hurufDari(x[0])
              ..besar = _d(f._a(x[1]));
          }
        case 'BMC' || 'BDC' || 'EMC':
          s.tutup();
        case 'Do':
          s.tutup();
          final x = a.firstOrNull is _Nama ? f._a(f._kamus(bahan['XObject'])?[(a.first! as _Nama).n]) : null;
          if (x is! _Alir) break;
          final jenis = f._namaDari(x.d['Subtype']);
          if (jenis == 'Image') h.gambar = true;
          if (jenis != 'Form' || dalam > 8) break;
          final m = f._larik(x.d['Matrix']), g2 = g.salin();
          if (m != null && m.length == 6) g2.m = _kali(g.m, [for (final y in m) _d(f._a(y))]);
          try {
            jalan(f._buka(x), f._kamus(x.d['Resources']) ?? bahan, g2, dalam + 1);
          } on PdfRusak {
            break;
          }
        case 'BI':
          h.gambar = true;
          while (true) {
            final y = r.baca();
            if (identical(y, _habis) || (y is _Kata && y.n == 'ID')) break;
          }
          for (r.i++; r.i + 2 < b.length; r.i++) {
            if (b[r.i] == 69 && b[r.i + 1] == 73 && _spasi(b[r.i - 1]) && (r.i + 2 >= b.length || _spasi(b[r.i + 2]))) break;
          }
          r.i += 2;
        case 'm':
          jalur.add((0, [n(0), n(1)]));
        case 'l':
          jalur.add((1, [n(0), n(1)]));
        case 'c' || 'v' || 'y':
          jalur.add((2, const []));
        case 'h':
          jalur.add((4, const []));
        case 're':
          final x = n(0), y = n(1), x2 = x + n(2), y2 = y + n(3);
          jalur
            ..add((0, [x, y]))
            ..addAll(n(2) == 0 || n(3) == 0 ? [(1, [x2, y2])] : [(1, [x2, y]), (1, [x2, y2]), (1, [x, y2])])
            ..add((4, const []));
        case 'S' || 's' || 'f' || 'F' || 'f*' || 'B' || 'B*' || 'b' || 'b*' || 'n':
          if (v.n != 'n') _garis(jalur, g.m, gores: !const ['f', 'F', 'f*'].contains(v.n), isi: v.n != 'S' && v.n != 's');
          jalur.clear();
      }
      a = [];
    }
    s.tutup();
  }

  // garis tabel: goresan, atau kotak isi yang sangat tipis (cara Word menulis garis tabel)
  void _garis(List<(int, List<double>)> jalur, _M m, {required bool gores, required bool isi}) {
    void tambah(double x1, double y1, double x2, double y2) {
      final dx = (x2 - x1).abs(), dy = (y2 - y1).abs();
      if (dy <= 1.6 && dx >= 4) {
        h.datar.add((p: (y1 + y2) / 2, a: min(x1, x2), b: max(x1, x2)));
      } else if (dx <= 1.6 && dy >= 4) {
        h.tegak.add((p: (x1 + x2) / 2, a: min(y1, y2), b: max(y1, y2)));
      }
    }

    var sub = <(double, double)>[];
    void tutup() {
      if (sub.length > 1) {
        final x1 = sub.map((p) => p.$1).reduce(min), x2 = sub.map((p) => p.$1).reduce(max), y1 = sub.map((p) => p.$2).reduce(min), y2 = sub.map((p) => p.$2).reduce(max);
        if (isi && (x2 - x1 <= 2.6 || y2 - y1 <= 2.6)) {
          x2 - x1 > y2 - y1 ? tambah(x1, (y1 + y2) / 2, x2, (y1 + y2) / 2) : tambah((x1 + x2) / 2, y1, (x1 + x2) / 2, y2);
        } else if (gores) {
          for (var k = 1; k < sub.length; k++) {
            tambah(sub[k - 1].$1, sub[k - 1].$2, sub[k].$1, sub[k].$2);
          }
        }
      }
      sub = [];
    }

    for (final (j, p) in jalur) {
      if (j == 0) tutup();
      if (j < 2) sub.add((m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]));
      if (j == 2) sub = [];
      if (j == 4 && sub.isNotEmpty) sub.add(sub.first);
    }
    tutup();
  }
}

/// Menyusun huruf menjadi potongan tulisan. Jarak kecil = spasi di dalam potongan, jarak besar atau mundur = potongan baru.
class _Susun {
  _Susun(this.p);
  final _Isi p;
  final StringBuffer _t = StringBuffer();
  bool ada = false;
  _M? lalu, letak;
  double naikLalu = 0, lebar = 0, lebarTotal = 0, tinggi = 0, skala = 0, spasiAwal = double.infinity, spasiAkhir = double.negativeInfinity, bukanSpasi = double.negativeInfinity, mundur = double.negativeInfinity;
  double? besar;
  String? nama;
  final _akhir = [' ', ' '];
  int _ke = 0;

  bool _catat(String c) {
    final n = (_ke + 1) % 2, perlu = _akhir[_ke] != ' ' && _akhir[n] == ' ';
    _akhir[_ke] = c;
    _ke = n;
    return perlu;
  }

  bool get _perluSpasi => _akhir[_ke] != ' ' && _akhir[(_ke + 1) % 2] == ' ';
  void _ulang() {
    _akhir[0] = _akhir[1] = ' ';
    _ke = 0;
  }

  void _spasi() {
    if (p.h.tulisan.isNotEmpty) p.h.tulisan.last.sp = true;
  }

  double _skala(_Gaya g) => _panjang(g.m[0], g.m[1]) * _panjang(g.tb[0], g.tb[1]);

  void ubahSkala(_Gaya g) {
    if (!ada) return;
    final s = _skala(g);
    if (s == skala) return;
    lebarTotal += lebar * skala;
    lebar = 0;
    skala = s;
  }

  void tutup() {
    if (!ada) return;
    lebarTotal += lebar * skala;
    ada = false;
    final mentah = _t.toString(), m = letak!;
    _t.clear();
    final t = _urutTampil(_biasa(mentah)), w = lebarTotal.abs(), l = p.h.tulisan;
    if (t.trim().isEmpty) {
      if (t.isNotEmpty && l.isNotEmpty) l.last.sp = true;
      return;
    }
    if (m[1].abs() > m[0].abs()) return; // tulisan tegak
    final tg = _panjang(m[2], m[3]);
    l.add(TulisanPdf(t, m[4], m[4] + w, m[5], tg == 0 ? 10 : tg, sp: RegExp(r'\s$').hasMatch(t), sa: RegExp(r'^\s').hasMatch(t)));
  }

  /// false = hurufnya di luar halaman.
  bool _banding(_Gaya g, double c) {
    final t = g.letak, k = p.kotak;
    var x = t[4], y = t[5];
    if (x + c < k[0] || x > k[2] || y < k[1] || y > k[3]) return false;
    final l = lalu;
    if (l == null) return true;
    var lx = l[4], ly = l[5];
    if (lx == x && ly == y) return true;
    if (!(t[0] > 0 && t[1] == 0 && t[2] == 0)) {
      (double, double) putar(double x, double y, _M a) {
        final n = _panjang(a[0], a[1]);
        return n == 0 ? (x, y) : ((a[0] * x + a[1] * y) / n, (a[2] * x + a[3] * y) / n);
      }

      (x, y) = t[0] < 0 && t[1] == 0 && t[2] == 0 ? (-x, -y) : putar(x, y, t);
      (lx, ly) = t[0] < 0 && t[1] == 0 && t[2] == 0 ? (-lx, -ly) : putar(lx, ly, l);
    }
    final o = skala == 0 ? 0.0 : (x - lx) / skala, d = y - ly, arah = (lebar != 0 ? lebar : lebarTotal).sign, naik = g.naik - naikLalu, u = naik == 0 || g.besar == 0 ? d : d - t[3] / g.besar * naik;
    if (o < arah * mundur) {
      _ulang();
      tutup();
      return true;
    }
    if (u.abs() > tinggi) {
      _ulang();
      tutup();
      return true;
    }
    if (o <= arah * bukanSpasi) _ulang();
    if (o <= arah * jarakMin) {
      if (_perluSpasi) {
        _ulang();
        tutup();
        _spasi();
      } else {
        lebar += o;
      }
    } else if (arah * spasiAwal <= o && o <= arah * spasiAkhir) {
      if (ada) {
        _ulang();
        _t.write(' ');
      }
      if (_t.isEmpty) {
        _ulang();
        _spasi();
      } else {
        lebar += o;
      }
    } else {
      tutup();
      _ulang();
      _spasi();
    }
    if (d.abs() > .25 * tinggi) tutup();
    return true;
  }

  double jarakMin = double.infinity;

  void tulis(_Gaya g, Uint8List b, double tambahan) {
    final f = g.huruf!;
    if (besar != null && (besar != g.besar || nama != f.nama)) tutup();
    besar = g.besar;
    nama = f.nama;
    if (b.isEmpty) {
      final e = g.jarakHuruf + tambahan;
      if (e != 0) g.geser(e * g.skala);
      return;
    }
    final l = f.urai(b), r = f.skala * g.besar;
    for (final (i, a) in l.indexed) {
      if (_reGaib.hasMatch(a.teks)) continue;
      var e = g.jarakHuruf + (i + 1 == l.length ? tambahan : 0) + (a.spasi ? g.jarakKata : 0), c = a.lebar * r;
      if (_reSpasi.hasMatch(a.teks)) {
        g.geser((e + c) * g.skala);
        _catat(' ');
        continue;
      }
      final tempel = _reTempel.hasMatch(a.teks);
      if (!tempel && !_banding(g, c)) {
        g.geser(c * g.skala);
        continue;
      }
      if (!ada) {
        letak = g.letak;
        lebar = lebarTotal = 0;
        tinggi = _panjang(letak![2], letak![3]);
        skala = _skala(g);
        jarakMin = spasiAwal = .102 * g.besar;
        bukanSpasi = .03 * g.besar;
        mundur = -.2 * g.besar;
        spasiAkhir = .6 * g.besar;
        ada = true;
      }
      if (tempel) c = 0;
      c *= g.skala;
      g.geser(c);
      lebar += c;
      if (c != 0) {
        lalu = g.letak;
        naikLalu = g.naik;
      }
      if (_catat(a.teks)) _t.write(' ');
      _t.write(a.teks);
      if (e != 0) g.geser(e * g.skala);
    }
  }
}

/// Ligatur dan bentuk sambung Arab menjadi huruf biasa. Masih dalam urutan tampil, jadi yang berisi dua huruf Arab dibalik.
String _biasa(String t) {
  if (!t.codeUnits.any((c) => c == 0xa0 || (c >= 0x2000 && c <= 0x200a) || c == 0x202f || c >= 0xfb00)) return t;
  final o = StringBuffer();
  for (final c in t.runes) {
    final b = c == 0xa0 || (c >= 0x2000 && c <= 0x200a) || c == 0x202f ? ' ' : bentukSambung[c];
    if (b == null) {
      o.writeCharCode(c);
    } else {
      o.write(b.length > 1 && _kananKiri(b) ? String.fromCharCodes(b.codeUnits.reversed.toList()) : b);
    }
  }
  return '$o';
}

// ---------- urutan huruf Arab (algoritma dua arah, seperti pdf.js) ----------
String _jenis(int c) {
  if (c <= 0xff) {
    if (c >= 48 && c <= 57 || c == 0xb2 || c == 0xb3 || c == 0xb9) return 'EN';
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c == 0xaa || c == 0xb5 || c == 0xba || (c >= 0xc0 && c != 0xd7 && c != 0xf7)) return 'L';
    if (c == 32 || c == 12) return 'WS';
    if (c == 9 || c == 11 || c == 31) return 'S';
    if (c == 43 || c == 45) return 'ES';
    if (c == 44 || c == 46 || c == 47 || c == 58 || c == 0xa0) return 'CS';
    if (c == 35 || c == 36 || c == 37 || (c >= 0xa2 && c <= 0xa5) || c == 0xb0 || c == 0xb1) return 'ET';
    if (c == 10 || c == 13 || (c >= 28 && c <= 30) || c == 0x85) return 'B';
    return c < 32 || (c >= 127 && c < 160) || c == 0xad ? 'BN' : 'ON';
  }
  if (c >= 0x590 && c <= 0x5f4) return 'R';
  if (c >= 0x600 && c <= 0x6ff) {
    if (c <= 0x605 || (c >= 0x660 && c <= 0x669) || c == 0x66b || c == 0x66c || c == 0x6dd) return 'AN';
    if (c == 0x609 || c == 0x60a || c == 0x66a) return 'ET';
    if (c == 0x60c) return 'CS';
    if (c == 0x606 || c == 0x607 || c == 0x60e || c == 0x60f || c == 0x6de || c == 0x6e9) return 'ON';
    if ((c >= 0x610 && c <= 0x61a) || (c >= 0x64b && c <= 0x65f) || c == 0x670 || (c >= 0x6d6 && c <= 0x6e4) || c == 0x6e7 || c == 0x6e8 || (c >= 0x6ea && c <= 0x6ed)) return c == 0x6e5 || c == 0x6e6 ? 'AL' : 'NSM';
    if (c >= 0x6f0 && c <= 0x6f9) return 'EN';
    return 'AL';
  }
  return (c >= 0x700 && c <= 0x8ac) || (c >= 0xfb50 && c <= 0xfdff) || (c >= 0xfe70 && c <= 0xfeff) ? 'AL' : 'L';
}

String _urutTampil(String s) {
  final n = s.length, h = s.split(''), j = [for (final c in s.codeUnits) _jenis(c)], arab = j.where((x) => x == 'R' || x == 'AL' || x == 'AN').length;
  if (arab == 0) return s;
  final dasar = arab / n < .3 && n > 4 ? 0 : 1, awal = dasar == 1 ? 'R' : 'L', t = List.filled(n, dasar);
  var l = awal;
  for (var i = 0; i < n; i++) {
    j[i] == 'NSM' ? j[i] = l : l = j[i];
  }
  l = awal;
  for (var i = 0; i < n; i++) {
    if (j[i] == 'EN') {
      if (l == 'AL') j[i] = 'AN';
    } else if (j[i] == 'R' || j[i] == 'L' || j[i] == 'AL') {
      l = j[i];
    }
  }
  for (var i = 0; i < n; i++) {
    if (j[i] == 'AL') j[i] = 'R';
  }
  for (var i = 1; i < n - 1; i++) {
    if (j[i] == 'ES' && j[i - 1] == 'EN' && j[i + 1] == 'EN') j[i] = 'EN';
    if (j[i] == 'CS' && (j[i - 1] == 'EN' || j[i - 1] == 'AN') && j[i + 1] == j[i - 1]) j[i] = j[i - 1];
  }
  for (var i = 0; i < n; i++) {
    if (j[i] != 'EN') continue;
    for (var k = i - 1; k >= 0 && j[k] == 'ET'; k--) {
      j[k] = 'EN';
    }
    for (var k = i + 1; k < n && j[k] == 'ET'; k++) {
      j[k] = 'EN';
    }
  }
  for (var i = 0; i < n; i++) {
    if (const ['WS', 'ES', 'ET', 'CS'].contains(j[i])) j[i] = 'ON';
  }
  l = awal;
  for (var i = 0; i < n; i++) {
    if (j[i] == 'EN') {
      if (l == 'L') j[i] = 'L';
    } else if (j[i] == 'R' || j[i] == 'L') {
      l = j[i];
    }
  }
  String? tepi(String x) => x == 'L' ? 'L' : x == 'R' || x == 'EN' || x == 'AN' ? 'R' : null;
  for (var i = 0; i < n; i++) {
    if (j[i] != 'ON') continue;
    var z = i + 1;
    while (z < n && j[z] == 'ON') {
      z++;
    }
    String cari(Iterable<int> di) => di.map((k) => tepi(j[k])).nonNulls.firstOrNull ?? awal;
    final a = cari([for (var k = i - 1; k >= 0; k--) k]), b = cari([for (var k = z; k < n; k++) k]);
    if (a == b) j.fillRange(i, z, a);
    i = z - 1;
  }
  for (var i = 0; i < n; i++) {
    if (j[i] == 'ON') j[i] = awal;
    if (t[i].isEven) {
      t[i] += j[i] == 'R' ? 1 : j[i] == 'AN' || j[i] == 'EN' ? 2 : 0;
    } else if (j[i] == 'L' || j[i] == 'AN' || j[i] == 'EN') {
      t[i]++;
    }
  }
  final tinggi = t.reduce(max), rendah = t.where((x) => x.isOdd).fold(99, min);
  for (var d = tinggi; d >= rendah; d--) {
    for (var i = 0; i < n; i++) {
      if (t[i] < d) continue;
      var z = i;
      while (z < n && t[z] >= d) {
        z++;
      }
      h.setRange(i, z, h.sublist(i, z).reversed.toList());
      i = z;
    }
  }
  return h.join().replaceAll(RegExp('[<>]'), '');
}

// ---------- kunci ----------
class _Kunci {
  _Kunci(this.k, this.cara);
  final Uint8List k;
  final String cara; // RC4, AESV2, AESV3, atau Identity

  static const _isian = [0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08, 0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A];

  /// null = butuh kata sandi.
  static _Kunci? buat(_Kamus e, Object? id, _Kamus? Function(Object?) kamus) {
    final v = e['V'], r = e['R'], o = e['O'], u = e['U'], p = e['P'], id0 = id is Uint8List ? id : Uint8List(0);
    if (v is! int || r is! int || o is! Uint8List || u is! Uint8List || p is! num) return null;
    var cara = 'RC4', panjang = v == 1 ? 5 : ((e['Length'] is int ? e['Length']! as int : 40) ~/ 8).clamp(5, 32);
    if (v >= 4) {
      final n = e['StmF'] is _Nama ? (e['StmF']! as _Nama).n : 'Identity', cf = kamus(kamus(e['CF'])?[n]);
      cara = n == 'Identity' ? n : switch (cf?['CFM']) { _Nama(n: 'AESV2') => 'AESV2', _Nama(n: 'AESV3') => 'AESV3', _ => 'RC4' };
      if (v == 4) panjang = 16;
    }
    if (v >= 5) {
      final ue = e['UE'];
      if (ue is! Uint8List || u.length < 48) return null;
      Uint8List cincang(List<int> garam) => r == 5 ? Uint8List.fromList(sha256.convert(garam).bytes) : _cincang6(garam);
      if (!_sama(cincang(u.sublist(32, 40)), u, 32)) return null;
      return _Kunci(_Aes(cincang(u.sublist(40, 48))).bukaCbc(Uint8List.fromList(ue.sublist(0, 32)), Uint8List(16)), cara);
    }
    final pi = p.toInt();
    var k = md5.convert([..._isian, ...o.take(32), pi & 255, pi >> 8 & 255, pi >> 16 & 255, pi >> 24 & 255, ...id0, if (r >= 4 && e['EncryptMetadata'] == false) ...const [255, 255, 255, 255]]).bytes.sublist(0, min(16, panjang));
    if (r >= 3) {
      for (var i = 0; i < 50; i++) {
        k = md5.convert(k).bytes.sublist(0, min(16, panjang));
      }
    }
    Uint8List cek;
    if (r == 2) {
      cek = _rc4(k, Uint8List.fromList(_isian));
    } else {
      cek = Uint8List.fromList(md5.convert([..._isian, ...id0]).bytes);
      for (var i = 0; i < 20; i++) {
        cek = _rc4([for (final x in k) x ^ i], cek);
      }
    }
    return _sama(cek, u, r == 2 ? 32 : 16) ? _Kunci(Uint8List.fromList(k), cara) : null;
  }

  static bool _sama(List<int> a, List<int> b, int n) => a.length >= n && b.length >= n && [for (var i = 0; i < n; i++) i].every((i) => a[i] == b[i]);

  Uint8List buka(Uint8List b, int no, int gen) {
    if (cara == 'Identity') return b;
    var kk = k;
    if (cara != 'AESV3') {
      final x = md5.convert([...k, no & 255, no >> 8 & 255, no >> 16 & 255, gen & 255, gen >> 8 & 255, if (cara == 'AESV2') ...const [0x73, 0x41, 0x6C, 0x54]]).bytes;
      kk = Uint8List.fromList(x.sublist(0, min(k.length + 5, 16)));
    }
    if (cara == 'RC4') return _rc4(kk, b);
    if (b.length < 32) return Uint8List(0);
    final o = _Aes(kk).bukaCbc(Uint8List.sublistView(b, 16, b.length - b.length % 16), Uint8List.sublistView(b, 0, 16)), sisa = o.last;
    return sisa >= 1 && sisa <= 16 ? Uint8List.sublistView(o, 0, o.length - sisa) : o;
  }

  static Uint8List _rc4(List<int> k, Uint8List b) {
    final s = [for (var i = 0; i < 256; i++) i], o = Uint8List(b.length);
    for (var i = 0, j = 0; i < 256; i++) {
      j = (j + s[i] + k[i % k.length]) & 255;
      final t = s[i];
      s[i] = s[j];
      s[j] = t;
    }
    for (var n = 0, i = 0, j = 0; n < b.length; n++) {
      i = (i + 1) & 255;
      j = (j + s[i]) & 255;
      final t = s[i];
      s[i] = s[j];
      s[j] = t;
      o[n] = b[n] ^ s[(s[i] + s[j]) & 255];
    }
    return o;
  }

  // algoritma 2.B (PDF 2.0) untuk kata sandi kosong
  static Uint8List _cincang6(List<int> garam) {
    var k = Uint8List.fromList(sha256.convert(garam).bytes);
    for (var i = 0, akhir = 0; i < 64 || akhir > i - 32; i++) {
      final k1 = Uint8List.fromList([for (var n = 0; n < 64; n++) ...k]);
      final e = _Aes(Uint8List.sublistView(k, 0, 16)).kunciCbc(k1, Uint8List.sublistView(k, 16, 32));
      final sisa = e.take(16).fold(0, (a, x) => a + x) % 3;
      k = Uint8List.fromList((sisa == 0 ? sha256 : sisa == 1 ? sha384 : sha512).convert(e).bytes);
      akhir = e.last;
    }
    return Uint8List.sublistView(k, 0, 32);
  }
}

class _Aes {
  _Aes(Uint8List k) : _n = k.length ~/ 4 + 6 {
    final nk = k.length ~/ 4, w = Uint8List(16 * (_n + 1))..setAll(0, k);
    var rc = 1;
    for (var i = nk; i < 4 * (_n + 1); i++) {
      var t = [for (var j = 0; j < 4; j++) w[4 * i - 4 + j]];
      if (i % nk == 0) {
        t = [_s[t[1]] ^ rc, _s[t[2]], _s[t[3]], _s[t[0]]];
        rc = _x2(rc);
      } else if (nk > 6 && i % nk == 4) {
        t = [for (final x in t) _s[x]];
      }
      for (var j = 0; j < 4; j++) {
        w[4 * i + j] = w[4 * (i - nk) + j] ^ t[j];
      }
    }
    _w = w;
  }

  final int _n;
  late final Uint8List _w;
  static final Uint8List _s = _kotakS(), _si = () {
    final o = Uint8List(256);
    for (var i = 0; i < 256; i++) {
      o[_s[i]] = i;
    }
    return o;
  }();
  static int _x2(int a) => (a << 1 ^ (a & 128 != 0 ? 0x11b : 0)) & 255;
  static int _k(int a, int b) {
    var r = 0;
    for (var x = a, y = b; y > 0; y >>= 1, x = _x2(x)) {
      if (y & 1 == 1) r ^= x;
    }
    return r;
  }

  static final _k9 = Uint8List.fromList([for (var i = 0; i < 256; i++) _k(i, 9)]), _k11 = Uint8List.fromList([for (var i = 0; i < 256; i++) _k(i, 11)]), _k13 = Uint8List.fromList([for (var i = 0; i < 256; i++) _k(i, 13)]), _k14 = Uint8List.fromList([for (var i = 0; i < 256; i++) _k(i, 14)]);

  static Uint8List _kotakS() {
    final s = Uint8List(256);
    var p = 1, q = 1;
    do {
      p = p ^ _x2(p);
      q ^= q << 1;
      q ^= q << 2;
      q ^= q << 4;
      q &= 255;
      if (q & 128 != 0) q ^= 9;
      int putar(int n) => (q << n | q >> (8 - n)) & 255;
      s[p] = q ^ putar(1) ^ putar(2) ^ putar(3) ^ putar(4) ^ 0x63;
    } while (p != 1);
    s[0] = 0x63;
    return s;
  }

  void _tambah(Uint8List b, int r) {
    for (var i = 0; i < 16; i++) {
      b[i] ^= _w[16 * r + i];
    }
  }

  Uint8List _satuBuka(Uint8List b) {
    _tambah(b, _n);
    for (var r = _n - 1; r >= 0; r--) {
      final t = Uint8List(16);
      for (var c = 0; c < 4; c++) {
        for (var i = 0; i < 4; i++) {
          t[(c + i) % 4 * 4 + i] = _si[b[c * 4 + i]];
        }
      }
      b.setAll(0, t);
      _tambah(b, r);
      if (r == 0) break;
      for (var c = 0; c < 16; c += 4) {
        final x = b[c], y = b[c + 1], z = b[c + 2], v = b[c + 3];
        b[c] = _k14[x] ^ _k11[y] ^ _k13[z] ^ _k9[v];
        b[c + 1] = _k9[x] ^ _k14[y] ^ _k11[z] ^ _k13[v];
        b[c + 2] = _k13[x] ^ _k9[y] ^ _k14[z] ^ _k11[v];
        b[c + 3] = _k11[x] ^ _k13[y] ^ _k9[z] ^ _k14[v];
      }
    }
    return b;
  }

  Uint8List _satuKunci(Uint8List b) {
    _tambah(b, 0);
    for (var r = 1; r <= _n; r++) {
      final t = Uint8List(16);
      for (var c = 0; c < 4; c++) {
        for (var i = 0; i < 4; i++) {
          t[c * 4 + i] = _s[b[(c + i) % 4 * 4 + i]];
        }
      }
      if (r < _n) {
        for (var c = 0; c < 16; c += 4) {
          final x = t[c], y = t[c + 1], z = t[c + 2], v = t[c + 3], a = x ^ y ^ z ^ v;
          t[c] = x ^ a ^ _x2(x ^ y);
          t[c + 1] = y ^ a ^ _x2(y ^ z);
          t[c + 2] = z ^ a ^ _x2(z ^ v);
          t[c + 3] = v ^ a ^ _x2(v ^ x);
        }
      }
      b.setAll(0, t);
      _tambah(b, r);
    }
    return b;
  }

  Uint8List bukaCbc(Uint8List b, Uint8List awal) {
    final o = Uint8List(b.length);
    for (var i = 0; i + 16 <= b.length; i += 16) {
      final x = _satuBuka(Uint8List.fromList(Uint8List.sublistView(b, i, i + 16)));
      for (var k = 0; k < 16; k++) {
        o[i + k] = x[k] ^ (i == 0 ? awal[k] : b[i - 16 + k]);
      }
    }
    return o;
  }

  Uint8List kunciCbc(Uint8List b, Uint8List awal) {
    final o = Uint8List(b.length);
    for (var i = 0; i + 16 <= b.length; i += 16) {
      o.setAll(i, _satuKunci(Uint8List.fromList([for (var k = 0; k < 16; k++) b[i + k] ^ (i == 0 ? awal[k] : o[i - 16 + k])])));
    }
    return o;
  }
}
