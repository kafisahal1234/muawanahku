// Excel lama (.xls, BIFF8) dan cara Excel menampilkan angka, dipakai silabus_berkas.dart.
// Hanya isi sel, sel gabungan, dan lembar yang disembunyikan; rumus dibaca hasil terakhirnya.
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

class LembarExcel {
  LembarExcel(this.nama, {this.sembunyi = false});
  final String nama;
  final bool sembunyi;
  final sel = <(int, int), String>{}; // (baris, kolom) → tulisan seperti yang tampak
  final gabung = <(int, int, int, int)>[]; // baris awal, kolom awal, baris akhir, kolom akhir
}

// ---------- angka seperti yang tampak di Excel ----------
const formatBawaan = {1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 14: 'm/d/yy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'm/d/yy h:mm', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 45: 'mm:ss', 49: '@'};
const _bulan = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], _hari = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

String _umum(double n) {
  if (n == n.roundToDouble() && n.abs() < 1e11) return '${n.toInt()}';
  final t = n.toStringAsPrecision(max(1, min(10, 11 - (n.abs() < 1 ? 1 : 0))));
  return t.contains('e') ? t.toUpperCase() : t.contains('.') ? t.replaceFirst(RegExp(r'\.?0+$'), '') : t;
}

String angkaExcel(double n, String format, {bool mulai1904 = false}) {
  final bagian = <String>[''];
  var kutip = false;
  for (var i = 0; i < format.length; i++) {
    final c = format[i];
    if (c == '"') kutip = !kutip;
    if (c == ';' && !kutip) {
      bagian.add('');
    } else {
      bagian.last += c;
    }
  }
  var f = n < 0 && bagian.length > 1 ? bagian[1] : n == 0 && bagian.length > 2 ? bagian[2] : bagian[0];
  final minus = n < 0 && bagian.length < 2, a = n.abs();
  f = f.replaceAll(RegExp(r'\[(?!h+\]|m+\]|s+\])[^\]]*\]', caseSensitive: false), '');
  if (f.trim().isEmpty || RegExp(r'^\s*(general|@)\s*$', caseSensitive: false).hasMatch(f)) return _umum(n);
  // potongan: tulisan tetap, atau huruf format
  final p = <(bool, String)>[];
  for (var i = 0; i < f.length; i++) {
    final c = f[i];
    if (c == '"') {
      final z = f.indexOf('"', i + 1), e = z < 0 ? f.length : z;
      p.add((true, f.substring(i + 1, e)));
      i = e;
    } else if (c == r'\' && i + 1 < f.length) {
      p.add((true, f[++i]));
    } else if (c == '_' && i + 1 < f.length) {
      i++;
      p.add((true, ' '));
    } else if (c == '*' && i + 1 < f.length) {
      i++;
    } else {
      p.add((false, c));
    }
  }
  final polos = p.where((x) => !x.$1).map((x) => x.$2).join();
  if (RegExp('[ymdhs]', caseSensitive: false).hasMatch(polos.replaceAll(RegExp('general', caseSensitive: false), ''))) return _tanggal(a, p, mulai1904);
  if (!RegExp('[0#?]').hasMatch(polos)) return (minus ? '-' : '') + p.map((x) => x.$1 ? x.$2 : x.$2 == '@' ? _umum(a) : x.$2).join().replaceAll(RegExp('general', caseSensitive: false), _umum(a));
  final titik = polos.indexOf('.'), depan = titik < 0 ? polos : polos.substring(0, titik), belakang = titik < 0 ? '' : polos.substring(titik + 1);
  final nol = '0'.allMatches(depan).length, desimal = RegExp('[0#?]').allMatches(belakang).length, wajib = '0'.allMatches(belakang).length, ribuan = RegExp('[0#?],[0#?]').hasMatch(depan);
  final t = (a * pow(100, '%'.allMatches(polos).length)).toStringAsFixed(min(20, desimal)).split('.');
  var bulat = t[0] == '0' && nol == 0 ? '' : t[0].padLeft(nol, '0'), pecahan = t.length > 1 ? t[1] : '';
  while (pecahan.length > wajib && pecahan.endsWith('0')) {
    pecahan = pecahan.substring(0, pecahan.length - 1);
  }
  if (ribuan) bulat = bulat.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  final o = StringBuffer(minus ? '-' : '');
  var sudah = false;
  for (final (tetap, c) in p) {
    if (tetap || !RegExp('[0#?.,]').hasMatch(c)) {
      o.write(c);
    } else if (!sudah) {
      sudah = true;
      o.write(bulat + (pecahan.isEmpty ? '' : '.$pecahan'));
    }
  }
  return '$o';
}

String _tanggal(double n, List<(bool, String)> p, bool mulai1904) {
  final detik = (n * 86400).round(), d = DateTime.utc(mulai1904 ? 1904 : 1899, mulai1904 ? 1 : 12, mulai1904 ? 1 : (n < 60 ? 31 : 30)).add(Duration(seconds: detik)), polos = p.map((x) => x.$1 ? '\u0001' : x.$2).join().toLowerCase(), siang = polos.contains('am/pm') || polos.contains('a/p');
  final o = StringBuffer();
  var jam = false; // "m" sesudah jam = menit
  for (var i = 0; i < p.length; i++) {
    final c = p[i].$2.toLowerCase();
    if (p[i].$1 || !'ymdhsa'.contains(c)) {
      o.write(p[i].$2);
      continue;
    }
    if (c == 'a') {
      final pj = polos.startsWith('am/pm', i) ? 5 : polos.startsWith('a/p', i) ? 3 : 1;
      o.write(pj == 1 ? p[i].$2 : d.hour < 12 ? (pj == 5 ? 'AM' : 'A') : (pj == 5 ? 'PM' : 'P'));
      i += pj - 1;
      continue;
    }
    var k = 1;
    while (i + k < p.length && !p[i + k].$1 && p[i + k].$2.toLowerCase() == c) {
      k++;
    }
    final sisa = polos.substring(i + k).replaceFirst(RegExp('^[^ymdhs]*'), '');
    String dua(int v) => k > 1 ? '$v'.padLeft(2, '0') : '$v';
    o.write(switch (c) {
      'y' => k > 2 ? '${d.year}' : '${d.year % 100}'.padLeft(2, '0'),
      'm' when jam || sisa.startsWith('s') => dua(d.minute),
      'm' => k == 3 ? _bulan[d.month - 1].substring(0, 3) : k == 4 ? _bulan[d.month - 1] : k == 5 ? _bulan[d.month - 1][0] : dua(d.month),
      'd' => k == 3 ? _hari[d.weekday % 7].substring(0, 3) : k > 3 ? _hari[d.weekday % 7] : dua(d.day),
      'h' => dua(siang ? (d.hour + 11) % 12 + 1 : d.hour),
      _ => dua(d.second),
    });
    jam = c == 'h' || (jam && c != 'm');
    i += k - 1;
  }
  return '$o';
}

// ---------- wadah OLE ----------
Uint8List _alirBuku(Uint8List b) {
  final v = ByteData.sublistView(b);
  int u16(int i) => v.getUint16(i, Endian.little);
  int u32(int i) => v.getUint32(i, Endian.little);
  final besar = 1 << u16(0x1e), kecil = 1 << u16(0x20), batas = u32(0x38), fat = <int>[];
  void tambahFat(int s) {
    final a = (s + 1) * besar;
    for (var i = 0; i < besar && a + i + 4 <= b.length; i += 4) {
      fat.add(u32(a + i));
    }
  }

  for (var i = 0; i < 109; i++) {
    if (u32(0x4c + 4 * i) < 0xfffffffa) tambahFat(u32(0x4c + 4 * i));
  }
  for (var s = u32(0x44), n = 0; s < 0xfffffffa && n < 1000; n++) {
    final a = (s + 1) * besar;
    for (var i = 0; i < besar - 4; i += 4) {
      if (u32(a + i) < 0xfffffffa) tambahFat(u32(a + i));
    }
    s = u32(a + besar - 4);
  }
  Uint8List rantai(int awal, {List<int>? tabel, Uint8List? dari, int? ukuran}) {
    final o = BytesBuilder(copy: false), t = tabel ?? fat, u = dari == null ? besar : kecil, x = dari ?? b;
    for (var s = awal, n = 0; s < 0xfffffffa && s < t.length && n <= t.length; s = t[s], n++) {
      final a = dari == null ? (s + 1) * besar : s * kecil;
      if (a >= x.length) break;
      o.add(Uint8List.sublistView(x, a, min(a + u, x.length)));
    }
    final h = o.takeBytes();
    return ukuran != null && ukuran < h.length ? Uint8List.sublistView(h, 0, ukuran) : h;
  }

  final daftar = rantai(u32(0x30)), dv = ByteData.sublistView(daftar);
  Uint8List? isiKecil;
  for (final cari in const ['workbook', 'book']) {
    for (var i = 0; i + 128 <= daftar.length; i += 128) {
      final n = dv.getUint16(i + 64, Endian.little), nama = String.fromCharCodes([for (var k = 0; k < min(n - 2, 62); k += 2) dv.getUint16(i + k, Endian.little)]), awal = dv.getUint32(i + 116, Endian.little), ukuran = dv.getUint32(i + 120, Endian.little);
      if (i == 0) isiKecil = rantai(awal, ukuran: ukuran);
      if (nama.toLowerCase() != cari) continue;
      if (ukuran >= batas) return rantai(awal, ukuran: ukuran);
      final m = rantai(u32(0x3c)), mv = ByteData.sublistView(m);
      return rantai(awal, tabel: [for (var k = 0; k + 4 <= m.length; k += 4) mv.getUint32(k, Endian.little)], dari: isiKecil, ukuran: ukuran);
    }
  }
  throw const FormatException('tidak ada buku kerja');
}

typedef _Catatan = ({int jenis, int letak, Uint8List isi, List<Uint8List> sambungan});

List<LembarExcel> bacaXls(Uint8List berkas) {
  final b = _alirBuku(berkas), v = ByteData.sublistView(b), semua = <_Catatan>[];
  for (var i = 0; i + 4 <= b.length;) {
    final j = v.getUint16(i, Endian.little), n = v.getUint16(i + 2, Endian.little), isi = Uint8List.sublistView(b, min(i + 4, b.length), min(i + 4 + n, b.length));
    if (j == 0x3c && semua.isNotEmpty) {
      semua.last.sambungan.add(isi);
    } else {
      semua.add((jenis: j, letak: i, isi: isi, sambungan: []));
    }
    i += 4 + n;
  }
  int u16(Uint8List x, int i) => i + 2 <= x.length ? x[i] | x[i + 1] << 8 : 0;
  int u32(Uint8List x, int i) => u16(x, i) | u16(x, i + 2) << 16;
  double f64(Uint8List x, int i) => ByteData.sublistView(x).getFloat64(i, Endian.little);
  final lama = semua.isEmpty || u16(semua[0].isi, 0) < 0x600; // BIFF5: huruf satu bita
  String huruf(Uint8List x, int i, int n) {
    if (lama) return latin1.decode(Uint8List.sublistView(x, i, min(i + n, x.length)));
    final dua = x[i] & 1 == 1;
    return String.fromCharCodes([for (var k = 0; k < n && i + 1 + (dua ? 2 * k + 1 : k) < x.length; k++) dua ? u16(x, i + 1 + 2 * k) : x[i + 1 + k]]);
  }

  final bersama = <String>[], format = <int, String>{}, corak = <int>[], lembar = <int, LembarExcel>{}, urut = <LembarExcel>[];
  var mulai1904 = false;
  String angka(double n, int xf) {
    final f = corak.elementAtOrNull(xf) ?? 0;
    return angkaExcel(n, format[f] ?? formatBawaan[f] ?? 'General', mulai1904: mulai1904);
  }

  double rk(int x) {
    final s = x.toSigned(32);
    final n = x & 2 != 0 ? (s >> 2).toDouble() : (ByteData(8)..setUint32(4, x & 0xfffffffc, Endian.little)).getFloat64(0, Endian.little);
    return x & 1 != 0 ? n / 100 : n;
  }

  LembarExcel? l;
  (int, int)? tunggu; // rumus yang hasilnya tulisan ada di catatan berikutnya
  for (final c in semua) {
    final x = c.isi;
    switch (c.jenis) {
      case 0x2f:
        throw const FormatException('terkunci');
      case 0x809:
        l = lembar[c.letak] ?? l;
      case 0x0a:
        l = null;
      case 0x22:
        mulai1904 = u16(x, 0) == 1;
      case 0x85:
        final s = LembarExcel(huruf(x, 7, x[6]), sembunyi: x[4] & 3 != 0);
        if (x[5] == 0) urut.add(lembar[u32(x, 0)] = s);
      case 0x41e:
        format[u16(x, 0)] = lama ? huruf(x, 3, x[2]) : huruf(x, 4, u16(x, 2));
      case 0xe0:
        corak.add(u16(x, 2));
      case 0xfc:
        bersama.addAll(_tulisanBersama([x, ...c.sambungan]));
      case 0xfd:
        final t = bersama.elementAtOrNull(u32(x, 6));
        if (t != null) l?.sel[(u16(x, 0), u16(x, 2))] = t;
      case 0x204 || 0xd6:
        l?.sel[(u16(x, 0), u16(x, 2))] = huruf(x, 8, u16(x, 6));
      case 0x203:
        l?.sel[(u16(x, 0), u16(x, 2))] = angka(f64(x, 6), u16(x, 4));
      case 0x27e:
        l?.sel[(u16(x, 0), u16(x, 2))] = angka(rk(u32(x, 6)), u16(x, 4));
      case 0xbd:
        for (var i = 4, k = u16(x, 2); i + 8 <= x.length; i += 6, k++) {
          l?.sel[(u16(x, 0), k)] = angka(rk(u32(x, i + 2)), u16(x, i));
        }
      case 0x205:
        if (x.length > 7 && x[7] == 0) l?.sel[(u16(x, 0), u16(x, 2))] = x[6] == 1 ? 'TRUE' : 'FALSE';
      case 0x06:
        final di = (u16(x, 0), u16(x, 2));
        if (u16(x, 12) != 0xffff) {
          l?.sel[di] = angka(f64(x, 6), u16(x, 4));
        } else if (x[6] == 0) {
          tunggu = di;
        } else if (x[6] == 1) {
          l?.sel[di] = x[8] == 1 ? 'TRUE' : 'FALSE';
        }
      case 0x207:
        if (tunggu != null) l?.sel[tunggu] = huruf(x, 2, u16(x, 0));
        tunggu = null;
      case 0xe5:
        for (var i = 0; i < u16(x, 0); i++) {
          final a = 2 + 8 * i;
          l?.gabung.add((u16(x, a), u16(x, a + 4), u16(x, a + 2), u16(x, a + 6)));
        }
    }
  }
  return urut;
}

/// Tabel tulisan bersama; tulisannya bisa terpotong di batas catatan, dan sambungannya diawali satu bita penanda baru.
List<String> _tulisanBersama(List<Uint8List> p) {
  var ke = 0, i = 8;
  bool habis() {
    while (ke < p.length && i >= p[ke].length) {
      ke++;
      i = 0;
    }
    return ke >= p.length;
  }

  int satu() => habis() ? 0 : p[ke][i++];
  int dua() => satu() | satu() << 8;
  final n = p[0][4] | p[0][5] << 8 | p[0][6] << 16, out = <String>[];
  for (var q = 0; q < n && !habis(); q++) {
    final pj = dua();
    var tanda = satu();
    final gaya = tanda & 8 != 0 ? dua() : 0, asia = tanda & 4 != 0 ? dua() | dua() << 16 : 0, o = StringBuffer();
    for (var k = 0; k < pj; k++) {
      if (i >= p[ke].length) {
        if (habis()) break;
        tanda = satu();
      }
      o.writeCharCode(tanda & 1 == 1 ? dua() : satu());
    }
    for (var k = 0; k < gaya * 4 + asia; k++) {
      satu();
    }
    out.add('$o');
  }
  return out;
}
