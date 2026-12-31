// Berkas silabus (Word, Excel, PDF, CSV, TXT) menjadi "blok" untuk silabus_baca.dart (src/silabus_berkas.js).
// Semuanya dibaca di HP ini: tanpa AI, dan berkasnya tidak dikirim atau disimpan (keputusan pemilik 31 Des 2026: "cukup isinya aja").
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

import 'package:archive/archive.dart';
import 'package:xml/xml.dart';

import 'excel_lama.dart';
import 'impor.dart' show parseCsv;
import 'pdf_baca.dart';
import 'silabus_baca.dart';

/// Galat yang dipahami guru: judul dan jalan keluarnya.
class GalatSilabus implements Exception {
  const GalatSilabus(this.judul, this.saran);
  final String judul, saran;
  @override
  String toString() => '$judul. $saran';
}

/// [sebagian] = banyaknya halaman yang berupa gambar; [terpotong] = berkasnya lebih dari 60 halaman.
typedef BerkasSilabus = ({String nama, int sebagian, bool terpotong, List<Blok> blok});

const _maksHal = 60, _maksBaris = 3000;
const _simpanUlang = 'Buka berkasnya di Word, pilih Simpan Sebagai, lalu pilih jenis Word (.docx). Setelah itu unggah lagi.';
const _pdfRusak = GalatSilabus('PDF ini tidak bisa dibuka', 'Berkasnya mungkin rusak atau belum selesai diunduh. Coba unduh atau simpan ulang, lalu pilih lagi.');
const _wordRusak = GalatSilabus('Word ini tidak bisa dibuka', 'Berkasnya mungkin rusak. $_simpanUlang');
const _excelRusak = GalatSilabus('Excel ini tidak bisa dibuka', 'Berkasnya mungkin rusak atau terkunci kata sandi. Simpan ulang sebagai .xlsx, lalu pilih lagi.');
const _kosong = GalatSilabus('Berkas ini kosong', 'Tidak ada tulisan yang bisa dibaca di dalamnya. Pastikan berkasnya benar, lalu pilih lagi.');

String _rapi(String? t) => (t ?? '').replaceAll(RegExp('[ \t\u00a0]+'), ' ').trim();
RegExp _re(String p) => RegExp(p, caseSensitive: false);

/// Urutan yang tidak berubah untuk nilai yang sama (sort bawaan Dart tidak menjaminnya).
List<T> _urut<T>(Iterable<T> l, int Function(T, T) f) {
  final x = l.indexed.toList()..sort((a, b) => switch (f(a.$2, b.$2)) { 0 => a.$1 - b.$1, final n => n });
  return [for (final (_, v) in x) v];
}

// ---------- XML ----------
Iterable<XmlElement> _semua(XmlNode n, String nama) => n.descendants.whereType<XmlElement>().where((e) => e.name.local == nama);
Iterable<XmlElement> _anak(XmlNode? n, String nama) => n == null ? const [] : n.children.whereType<XmlElement>().where((e) => e.name.local == nama);
XmlElement? _satu(XmlNode? n, String nama) => _anak(n, nama).firstOrNull;
String? _sifat(XmlElement? e, [String n = 'val']) => e?.attributes.where((a) => a.name.local == n).firstOrNull?.value;
XmlDocument? _xml(Archive z, String nama) {
  final f = z.findFile(nama);
  if (f == null) return null;
  if (f.size > 40000000) throw const FormatException('terlalu besar');
  return XmlDocument.parse(utf8.decode(f.content as List<int>, allowMalformed: true));
}

// ---------- Word ----------
// Susunan yang sama dengan hasil mammoth di web: p, h1–h6, ul/ol/li, table; '' = tulisan, br = ganti baris.
class _El {
  _El(this.tag, [this.teks = '']);
  final String tag, teks;
  final anak = <_El>[];
  int turun = 1, samping = 1; // rowspan, colspan
  String get semuaTeks => tag == '' ? teks : tag == 'br' ? '\n' : anak.map((a) => a.semuaTeks).join();
}

class _Word {
  _Word(this.z);
  final Archive z;
  int gambar = 0;
  final _judul = <String, int>{}, _polaGaya = <String, bool>{};
  final _nomor = <String, Map<String, bool>>{}; // numId → tingkat → bernomor
  final _numDariGaya = <String, (String, String)>{};

  List<_El> baca() {
    final d = _xml(z, 'word/document.xml'), gaya = _xml(z, 'word/styles.xml'), daftar = _xml(z, 'word/numbering.xml'), badan = d == null ? null : _semua(d, 'body').firstOrNull;
    if (badan == null) throw const FormatException('document.xml');
    for (final s in gaya == null ? const <XmlElement>[] : _semua(gaya, 'style')) {
      final id = _sifat(s, 'styleId') ?? '', m = _re(r'^heading ([1-6])$').firstMatch(_sifat(_satu(s, 'name')) ?? '');
      if (m != null) _judul[id] = int.parse(m[1]!);
      final np = _satu(_satu(s, 'pPr'), 'numPr'), n = _sifat(_satu(np, 'numId'));
      if (n != null) _numDariGaya[id] = (n, _sifat(_satu(np, 'ilvl')) ?? '0');
    }
    if (daftar != null) {
      final pola = <String, Map<String, bool>>{};
      for (final a in _semua(daftar, 'abstractNum')) {
        pola[_sifat(a, 'abstractNumId') ?? ''] = {
          for (final l in _anak(a, 'lvl'))
            _sifat(l, 'ilvl') ?? '0': () {
              final urut = _sifat(_satu(l, 'numFmt')) != 'bullet', g = _sifat(_satu(l, 'pStyle'));
              if (g != null) _polaGaya[g] = urut;
              return urut;
            }(),
        };
      }
      for (final n in _semua(daftar, 'num')) {
        _nomor[_sifat(n, 'numId') ?? ''] = pola[_sifat(_satu(n, 'abstractNumId')) ?? ''] ?? const {};
      }
    }
    return _isi(badan);
  }

  List<_El> _isi(XmlElement induk) {
    final hasil = <_El>[];
    final daftar = <_El>[]; // daftar yang sedang terbuka, dari luar ke dalam
    void satu(XmlElement e) {
      switch (e.name.local) {
        case 'p':
          final sifat = _satu(e, 'pPr'), id = _sifat(_satu(sifat, 'pStyle')) ?? '', lain = <XmlElement>[], isi = _tulisan(e, lain);
          final np = _satu(sifat, 'numPr'), nid = _sifat(_satu(np, 'numId')), tk = _sifat(_satu(np, 'ilvl'));
          final h = _judul[id] ?? int.tryParse(RegExp(r'^Heading([1-6])$').firstMatch(id)?.group(1) ?? '');
          int? tingkat;
          bool? urut;
          if (nid != null) {
            tingkat = int.tryParse(tk ?? '0') ?? 0;
            urut = _nomor[nid]?['$tingkat'];
          } else if (_polaGaya[id] case final u?) {
            (tingkat, urut) = (0, u);
          } else if (_numDariGaya[id] case (final n, final l)) {
            tingkat = int.tryParse(l) ?? 0;
            urut = _nomor[n]?[l];
          }
          if (isi.any((x) => x.tag == 'br' || x.teks.isNotEmpty)) {
            if (h == null && urut != null && tingkat != null && tingkat < 5) {
              final tag = urut ? 'ol' : 'ul';
              if (daftar.length > tingkat + 1) daftar.length = tingkat + 1;
              while (daftar.length <= tingkat) {
                final baru = _El(daftar.length == tingkat ? tag : 'ul');
                if (daftar.isEmpty) {
                  hasil.add(baru);
                } else {
                  if (daftar.last.anak.isEmpty) daftar.last.anak.add(_El('li'));
                  daftar.last.anak.last.anak.add(baru);
                }
                daftar.add(baru);
              }
              if (daftar.last.tag != tag) {
                daftar.removeLast();
                final baru = _El(tag);
                daftar.isEmpty ? hasil.add(baru) : daftar.last.anak.last.anak.add(baru);
                daftar.add(baru);
              }
              daftar.last.anak.add(_El('li')..anak.addAll(isi));
            } else {
              daftar.clear();
              hasil.add(_El(h == null ? 'p' : 'h$h')..anak.addAll(isi));
            }
          }
          for (final x in lain) {
            daftar.clear();
            hasil.addAll(_isi(x)); // kotak tulisan yang menempel di paragraf ini
          }
        case 'tbl':
          daftar.clear();
          final t = _tabel(e);
          if (t.anak.isNotEmpty) hasil.add(t);
        case 'sdt' || 'sdtContent' || 'ins' || 'smartTag' || 'customXml' || 'moveTo':
          e.childElements.forEach(satu);
        case 'AlternateContent':
          _anak(e, 'Fallback').expand((x) => x.childElements).forEach(satu);
      }
    }

    induk.childElements.forEach(satu);
    return hasil;
  }

  List<_El> _tulisan(XmlElement p, List<XmlElement> kotak) {
    final o = <_El>[];
    void jalan(XmlElement e) {
      switch (e.name.local) {
        case 't':
          o.add(_El('', e.innerText));
        case 'tab':
          o.add(_El('', '\t'));
        case 'noBreakHyphen':
          o.add(_El('', '\u2011'));
        case 'br':
          if (const [null, 'textWrapping'].contains(_sifat(e, 'type'))) o.add(_El('br'));
        case 'txbxContent':
          kotak.add(e);
        case 'blip' || 'imagedata':
          gambar++;
        case 'pPr' || 'rPr' || 'del' || 'moveFrom' || 'instrText' || 'Choice':
          break;
        default:
          e.childElements.forEach(jalan);
      }
    }

    p.childElements.forEach(jalan);
    return o;
  }

  _El _tabel(XmlElement e) {
    final t = _El('table'), atas = <int, _El>{}; // kolom → sel yang digabung ke bawah
    void baris(XmlElement r) {
      if (r.name.local == 'sdt' || r.name.local == 'sdtContent') return r.childElements.forEach(baris);
      if (r.name.local != 'tr') return;
      final b = _El('tr');
      var k = 0;
      void sel(XmlElement c) {
        if (c.name.local == 'sdt' || c.name.local == 'sdtContent') return c.childElements.forEach(sel);
        if (c.name.local != 'tc') return;
        final s = _satu(c, 'tcPr'), v = _satu(s, 'vMerge'), n = max(1, int.tryParse(_sifat(_satu(s, 'gridSpan')) ?? '') ?? 1);
        if (v != null && _sifat(v) != 'restart' && atas[k] != null) {
          atas[k]!.turun++;
        } else {
          final x = _El('td')
            ..samping = n
            ..anak.addAll(_isi(c));
          atas[k] = x;
          b.anak.add(x);
        }
        k += n;
      }

      r.childElements.forEach(sel);
      t.anak.add(b);
    }

    e.childElements.forEach(baris);
    return t;
  }
}

String _teksSel(_El td) {
  final out = <String>[];
  void jalan(_El el, String awalan) {
    var buf = '';
    void tutup() {
      if (_rapi(buf).isNotEmpty) out.add(awalan + _rapi(buf));
      buf = '';
    }

    for (final n in el.anak) {
      switch (n.tag) {
        case '':
          buf += n.teks;
        case 'br':
          tutup();
        case 'ul' || 'ol':
          tutup();
          for (final (i, li) in n.anak.indexed) {
            jalan(li, n.tag == 'ol' ? '${i + 1}. ' : '• ');
          }
        case 'table':
          tutup();
          void dalam(_El x) {
            if (x.tag == 'td' && _rapi(x.semuaTeks).isNotEmpty) out.add(_rapi(x.semuaTeks));
            x.anak.forEach(dalam);
          }
          dalam(n);
        default:
          tutup();
          jalan(n, awalan);
      }
    }
    tutup();
  }

  jalan(td, '');
  return out.join('\n');
}

/// Tabel Word menjadi kotak penuh; sel gabungan = objek yang sama.
List<List<Sel?>> _kotakTabel(_El t) {
  final n = t.anak.length, g = List.generate(n, (_) => <int, Sel>{});
  for (final (i, r) in t.anak.indexed) {
    var k = 0;
    for (final c in r.anak) {
      while (g[i][k] != null) {
        k++;
      }
      final s = Sel(_teksSel(c));
      for (var y = i; y < min(n, i + c.turun); y++) {
        for (var x = 0; x < c.samping; x++) {
          g[y][k + x] = s;
        }
      }
      k += c.samping;
    }
  }
  final lebar = g.expand((r) => r.keys).fold(-1, max) + 1;
  return [for (final r in g) [for (var k = 0; k < lebar; k++) r[k]]];
}

List<Blok> _blokWord(List<_El> isi) {
  final out = <Blok>[];
  List<BarisTeks>? teks;
  void tulis(String t, int lv, String tp) {
    for (final x in t.split('\n')) {
      if (_rapi(x).isEmpty) continue;
      if (teks == null) out.add(Blok.teks(teks = []));
      teks!.add((t: _rapi(x), lv: lv, tp: tp));
    }
  }

  void daftar(_El el, int lv) {
    for (final li in el.anak) {
      bool dalam(_El x) => x.tag == 'ul' || x.tag == 'ol';
      tulis(_rapi([for (final x in li.anak) if (!dalam(x) && x.tag != 'table') x.semuaTeks].join().replaceAll('\n', ' ')), lv, el.tag);
      li.anak.where(dalam).forEach((x) => daftar(x, lv + 1));
    }
  }

  for (final n in isi) {
    if (n.tag == 'table') {
      final b = _kotakTabel(n);
      if (b.isNotEmpty) {
        out.add(Blok.tabel(b));
        teks = null;
      }
    } else if (n.tag == 'ul' || n.tag == 'ol') {
      daftar(n, 0);
    } else {
      tulis(n.semuaTeks, 0, n.tag);
    }
  }
  return out;
}

// ---------- Excel ----------
List<Blok> _blokLembar(List<LembarExcel> buku) {
  final out = <Blok>[];
  for (final l in buku) {
    if (l.sembunyi || l.sel.isEmpty) continue;
    final r0 = l.sel.keys.map((k) => k.$1).reduce(min), r1 = min(l.sel.keys.map((k) => k.$1).reduce(max), r0 + _maksBaris), c0 = l.sel.keys.map((k) => k.$2).reduce(min), c1 = min(l.sel.keys.map((k) => k.$2).reduce(max), c0 + 60);
    final isi = {for (final e in l.sel.entries) if (e.value.trim().isNotEmpty) e.key: Sel(e.value)};
    for (final (a, b, c, d) in l.gabung) {
      final s = isi[(a, b)];
      if (s == null) continue;
      for (var r = a; r <= min(c, r1); r++) {
        for (var k = b; k <= min(d, c0 + 60); k++) {
          isi[(r, k)] = s;
        }
      }
    }
    final lebar = max(c1, isi.keys.map((k) => k.$2).fold(c0, max));
    final baris = [for (var r = r0; r <= r1; r++) [for (var c = c0; c <= lebar; c++) isi[(r, c)]]].where((b) => b.any((s) => s != null)).toList();
    if (baris.isNotEmpty) out.add(Blok.tabel(baris, nama: l.nama));
  }
  return out;
}

int _kolomKe(String alamat) => alamat.codeUnits.takeWhile((c) => c >= 65 && c <= 90).fold(0, (a, c) => a * 26 + c - 64) - 1;
int _barisKe(String alamat) => (int.tryParse(alamat.replaceAll(RegExp('[^0-9]'), '')) ?? 0) - 1;

List<LembarExcel> _xlsx(Archive z) {
  final buku = _xml(z, 'xl/workbook.xml'), hub = _xml(z, 'xl/_rels/workbook.xml.rels'), kata = _xml(z, 'xl/sharedStrings.xml'), gaya = _xml(z, 'xl/styles.xml');
  if (buku == null || hub == null) throw const FormatException('workbook.xml');
  final alamat = {for (final r in _semua(hub, 'Relationship')) r.getAttribute('Id'): r.getAttribute('Target') ?? ''};
  String teks(XmlElement s) => _semua(s, 't').where((t) => (t.parent! as XmlElement).name.local != 'rPh').map((t) => t.innerText).join();
  final bersama = [if (kata != null) for (final s in _semua(kata, 'si')) teks(s)];
  final format = {if (gaya != null) for (final f in _semua(gaya, 'numFmt')) int.tryParse(f.getAttribute('numFmtId') ?? '') ?? -1: f.getAttribute('formatCode') ?? ''};
  final corak = [if (gaya != null) for (final x in _semua(gaya, 'cellXfs').expand((c) => _anak(c, 'xf'))) int.tryParse(x.getAttribute('numFmtId') ?? '') ?? 0];
  final mulai1904 = const ['1', 'true'].contains(_semua(buku, 'workbookPr').firstOrNull?.getAttribute('date1904'));
  final out = <LembarExcel>[];
  for (final s in _semua(buku, 'sheet')) {
    final t = alamat[_sifat(s, 'id')] ?? '', d = _xml(z, t.startsWith('/') ? t.substring(1) : 'xl/$t');
    if (d == null) continue;
    final l = LembarExcel(s.getAttribute('name') ?? '', sembunyi: const ['hidden', 'veryHidden'].contains(s.getAttribute('state')));
    var r = -1;
    for (final b in _semua(d, 'row')) {
      r = (int.tryParse(b.getAttribute('r') ?? '') ?? r + 2) - 1;
      var k = -1;
      for (final c in _anak(b, 'c')) {
        final a = c.getAttribute('r');
        k = a == null ? k + 1 : _kolomKe(a);
        final v = _satu(c, 'v')?.innerText, jenis = c.getAttribute('t');
        String? isi;
        if (jenis == 's') {
          isi = bersama.elementAtOrNull(int.tryParse(v ?? '') ?? -1);
        } else if (jenis == 'inlineStr') {
          isi = teks(c);
        } else if (jenis == 'b') {
          isi = v == '1' ? 'TRUE' : 'FALSE';
        } else if (jenis == 'str' || jenis == 'e' || jenis == 'd') {
          isi = v;
        } else if (v != null) {
          final n = double.tryParse(v), f = corak.elementAtOrNull(int.tryParse(c.getAttribute('s') ?? '') ?? 0) ?? 0;
          isi = n == null ? v : angkaExcel(n, format[f] ?? formatBawaan[f] ?? 'General', mulai1904: mulai1904);
        }
        if (isi != null && isi.isNotEmpty) l.sel[(r, k)] = isi;
      }
    }
    for (final m in _semua(d, 'mergeCell')) {
      final a = (m.getAttribute('ref') ?? '').split(':');
      if (a.length == 2) l.gabung.add((_barisKe(a[0]), _kolomKe(a[0]), _barisKe(a[1]), _kolomKe(a[1])));
    }
    out.add(l);
  }
  return out;
}

List<LembarExcel> _ods(Archive z) {
  final d = _xml(z, 'content.xml');
  if (d == null) throw const FormatException('content.xml');
  final sembunyi = {for (final g in _semua(d, 'style')) if (_semua(g, 'table-properties').any((x) => _sifat(x, 'display') == 'false')) _sifat(g, 'name')};
  final out = <LembarExcel>[];
  for (final t in _semua(d, 'table').where((e) => e.name.prefix == 'table')) {
    final l = LembarExcel(_sifat(t, 'name') ?? '', sembunyi: sembunyi.contains(_sifat(t, 'style-name')));
    var r = 0;
    int kali(XmlElement e, String n) => int.tryParse(_sifat(e, n) ?? '') ?? 1;
    for (final b in _semua(t, 'table-row')) {
      final n = kali(b, 'number-rows-repeated');
      if (r > 20000) break;
      var k = 0;
      for (final c in b.childElements.where((e) => e.name.local == 'table-cell' || e.name.local == 'covered-table-cell')) {
        final m = kali(c, 'number-columns-repeated'), isi = _anak(c, 'p').map((p) => p.descendants.map((x) => x is XmlText ? x.value : x is XmlElement && x.name.local == 's' ? ' ' * kali(x, 'c') : '').join()).join('\n');
        if (isi.isNotEmpty) {
          for (var i = 0; i < min(n, _maksBaris); i++) {
            for (var j = 0; j < min(m, 60); j++) {
              l.sel[(r + i, k + j)] = isi;
            }
          }
          final a = kali(c, 'number-rows-spanned'), s = kali(c, 'number-columns-spanned');
          if (a > 1 || s > 1) l.gabung.add((r, k, r + a - 1, k + s - 1));
        }
        k += m;
      }
      r += n;
    }
    out.add(l);
  }
  return out;
}

// ---------- PDF ----------
typedef _Ruas = ({double p, double a, double b});

List<_Ruas> _satukan(List<GarisPdf> l) {
  final g = <(double, List<GarisPdf>)>[];
  for (final s in _urut(l, (a, b) => a.p != b.p ? a.p.compareTo(b.p) : a.a.compareTo(b.a))) {
    g.isNotEmpty && s.p - g.last.$1 <= 2 ? g.last.$2.add(s) : g.add((s.p, [s]));
  }
  return [
    for (final (_, x) in g)
      () {
        final p = x.fold(0.0, (a, s) => a + s.p) / x.length, o = <_Ruas>[];
        for (final s in _urut(x, (a, b) => a.a.compareTo(b.a))) {
          o.isNotEmpty && s.a <= o.last.b + 3 ? o.last = (p: p, a: o.last.a, b: max(o.last.b, s.b)) : o.add((p: p, a: s.a, b: s.b));
        }
        return o;
      }(),
  ].expand((x) => x).toList();
}

class _Temu {
  _Temu(int n) : _i = [for (var i = 0; i < n; i++) i];
  final List<int> _i;
  int cari(int i) => _i[i] == i ? i : _i[i] = cari(_i[i]);
  void gabung(int a, int b) => _i[cari(a)] = cari(b);
}

typedef _Petak = ({List<double> xs, List<double> ys, List<_Ruas> h, List<_Ruas> v});

/// Kelompok garis yang saling bersentuhan = satu tabel.
List<_Petak> _petakTabel(HalamanPdf hal) {
  final h = _satukan(hal.datar), v = _satukan(hal.tegak), t = _Temu(h.length + v.length);
  if (h.length * v.length > 4000000) return const []; // gambar garis yang rumit, bukan tabel
  for (final (i, a) in h.indexed) {
    for (final (j, b) in v.indexed) {
      if (b.p >= a.a - 3 && b.p <= a.b + 3 && a.p >= b.a - 3 && a.p <= b.b + 3) t.gabung(i, h.length + j);
    }
  }
  final g = <int, (List<_Ruas>, List<_Ruas>)>{};
  for (var i = 0; i < h.length + v.length; i++) {
    final x = g[t.cari(i)] ??= ([], []);
    i < h.length ? x.$1.add(h[i]) : x.$2.add(v[i - h.length]);
  }
  List<double> garis(Iterable<double> l, double tol) {
    final o = <double>[];
    for (final x in l.toList()..sort()) {
      if (o.isEmpty || x - o.last > tol) o.add(x);
    }
    return o;
  }

  final o = <_Petak>[];
  for (final (hh, vv) in g.values) {
    if (hh.length < 2 || vv.isEmpty) continue;
    final xs = garis([...vv.map((s) => s.p), hh.map((s) => s.a).reduce(min), hh.map((s) => s.b).reduce(max)], 5), ys = garis(hh.map((s) => s.p), 3).reversed.toList();
    if (xs.length > 2 && ys.length > 2) o.add((xs: xs, ys: ys, h: hh, v: vv));
  }
  return _urut(o, (a, b) => b.ys[0].compareTo(a.ys[0]));
}

String _sambungBaris(List<TulisanPdf> l) {
  final t = l.map((x) => x.t).join(), arab = RegExp('[\u0590-\u08ff\ufb1d-\ufefc]').allMatches(t).length > t.replaceAll(RegExp(r'\s'), '').length / 2;
  final u = _urut(l, (a, b) => arab ? b.x.compareTo(a.x) : a.x.compareTo(b.x)), o = StringBuffer();
  for (final (i, x) in u.indexed) {
    final p = i > 0 ? u[i - 1] : null, jarak = p == null ? 0.0 : arab ? p.x - x.x2 : x.x - p.x2;
    if (p != null && (p.sp || x.sa || jarak > x.h * .16)) o.write(' ');
    o.write(x.t);
  }
  return _rapi('$o');
}

typedef _Baris = ({double y, double h, double x, double x2, String t, List<TulisanPdf> l});
List<_Baris> _kelompokBaris(List<TulisanPdf> l) {
  final b = <(double, List<TulisanPdf>)>[];
  for (final x in _urut(l, (a, c) => a.y != c.y ? c.y.compareTo(a.y) : a.x.compareTo(c.x))) {
    final a = b.where((z) => (z.$1 - x.y).abs() < max(2, x.h * .4)).firstOrNull;
    a != null ? a.$2.add(x) : b.add((x.y, [x]));
  }
  return [
    for (final (y, z) in _urut(b, (a, c) => c.$1.compareTo(a.$1)))
      (y: y, h: z.map((x) => x.h).reduce(max), x: z.map((x) => x.x).reduce(min), x2: z.map((x) => x.x2).reduce(max), t: _sambungBaris(z), l: z),
  ];
}

final _awalButir = RegExp(r'^(?:[-–—•▪●○◦*➢➤✓✔]|\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|\d{1,2}\.\d{1,2}\.?)\s+'); // "3.1 Memahami" = kompetensi baru
final _hurufKecil = RegExp(r'^\p{Ll}', unicode: true), _sambungKata = RegExp(r'[A-Za-z]-$');

/// Tulisan satu sel: baris yang putus karena lebar kolom disambung, baris yang sengaja diganti tetap terpisah.
String _teksKotak(List<TulisanPdf> l, double kanan) {
  final b = _kelompokBaris(l), berbutir = b.any((x) => _awalButir.hasMatch(x.t));
  var o = '';
  for (final (i, x) in b.indexed) {
    if (i == 0) {
      o = x.t;
      continue;
    }
    final p = b[i - 1], kata = x.t.split(' ')[0], lebar = (x.x2 - x.x) / max(1, x.t.length) * (kata.length + 1), kecil = _hurufKecil.hasMatch(x.t);
    final muat = !kecil && p.x2 + lebar < kanan - 10, jauh = p.y - x.y > x.h * 2.1;
    o += (_awalButir.hasMatch(x.t) || jauh || (!berbutir && muat) ? '\n' : _sambungKata.hasMatch(o) && kecil ? '' : ' ') + x.t;
  }
  return o;
}

({List<TulisanPdf> sisa, double atas, List<List<Sel?>> baris}) _isiPetak(_Petak T, List<TulisanPdf> tulisan) {
  final xs = T.xs, ys = T.ys, R = ys.length - 1, C = xs.length - 1, t = _Temu(R * C);
  bool adaV(double x, double y) => T.v.any((s) => (s.p - x).abs() <= 5 && s.a <= y && s.b >= y);
  bool adaH(double y, double x) => T.h.any((s) => (s.p - y).abs() <= 3 && s.a <= x && s.b >= x);
  for (var r = 0; r < R; r++) {
    for (var c = 0; c < C; c++) {
      final y = (ys[r] + ys[r + 1]) / 2, x = (xs[c] + xs[c + 1]) / 2;
      if (c + 1 < C && !adaV(xs[c + 1], y)) t.gabung(r * C + c + 1, r * C + c);
      if (r + 1 < R && !adaH(ys[r + 1], x)) t.gabung((r + 1) * C + c, r * C + c);
    }
  }
  final isi = <int, List<TulisanPdf>>{}, kanan = <int, double>{}, sisa = <TulisanPdf>[], sel = <int, Sel>{};
  for (var r = 0; r < R; r++) {
    for (var c = 0; c < C; c++) {
      kanan.update(t.cari(r * C + c), (v) => max(v, xs[c + 1]), ifAbsent: () => xs[c + 1]);
    }
  }
  for (final it in tulisan) {
    final x = (it.x + it.x2) / 2, y = it.y + it.h * .3;
    var c = -1, r = -1;
    if (x > xs[0] && x < xs[C]) c = xs.indexed.where((e) => e.$1 < C && x >= e.$2 && x < xs[e.$1 + 1]).firstOrNull?.$1 ?? -1;
    if (y < ys[0] && y > ys[R]) r = ys.indexed.where((e) => e.$1 < R && y <= e.$2 && y > ys[e.$1 + 1]).firstOrNull?.$1 ?? -1;
    c < 0 || r < 0 ? sisa.add(it) : (isi[t.cari(r * C + c)] ??= []).add(it);
  }
  Sel ambil(int k) => sel[k] ??= Sel(isi[k] == null ? '' : _teksKotak(isi[k]!, kanan[k]!));
  return (sisa: sisa, atas: ys[0], baris: [for (var r = 0; r < R; r++) [for (var c = 0; c < C; c++) ambil(t.cari(r * C + c))]].where((b) => b.any((s) => s.t.isNotEmpty)).toList());
}

/// Tabel tanpa garis: kolomnya dari letak judul; hanya dipakai bila judul kolomnya jelas.
({List<_Baris> sebelum, List<List<Sel?>> baris})? _tanpaGaris(List<_Baris> baris) {
  List<({double x, String t})> pecah(_Baris b) {
    final o = <(double, double, List<TulisanPdf>)>[];
    for (final x in _urut(b.l, (a, c) => a.x.compareTo(c.x))) {
      if (o.isNotEmpty && x.x - o.last.$2 < x.h * .9) {
        o.last = (o.last.$1, max(o.last.$2, x.x2), o.last.$3..add(x));
      } else {
        o.add((x.x, x.x2, [x]));
      }
    }
    return [for (final z in o) (x: z.$1, t: _sambungBaris(z.$3))];
  }

  final judul = _re(r'^(no\.?|pekan|minggu|pertemuan|bab|materi|tujuan|alokasi|waktu|jp|topik|pokok bahasan|sub materi|kompetensi|tema|keterangan|ket\.?|kegiatan)\b');
  final i = baris.indexWhere((b) {
    final p = pecah(b);
    return p.length >= 2 && p.where((x) => judul.hasMatch(x.t)).length >= 2 && p.any((x) => _re('materi|topik|bahasan|tujuan').hasMatch(x.t));
  });
  if (i < 0) return null;
  final kol = pecah(baris[i]), out = [[for (final k in kol) Sel(k.t)]];
  var lalu = baris[i], jarak = 0.0;
  for (var r = i + 1; r < baris.length; r++) {
    final b = List.filled(kol.length, '');
    for (final x in pecah(baris[r])) {
      final k = max(0, kol.lastIndexWhere((c) => x.x >= c.x - 8));
      b[k] = _rapi('${b[k]} ${x.t}');
    }
    final d = lalu.y - baris[r].y;
    if (r == i + 2) jarak = d;
    if (out.length > 1 && b[0].isEmpty && b.where((t) => t.isNotEmpty).length < kol.length && d <= max(jarak, baris[r].h * 1.7)) {
      for (final (k, t) in b.indexed) {
        if (t.isNotEmpty) out.last[k].t = _rapi('${out.last[k].t} $t');
      }
    } else {
      out.add([for (final t in b) Sel(t)]);
    }
    lalu = baris[r];
  }
  return out.length > 2 ? (sebelum: baris.sublist(0, i), baris: out) : null;
}

final _butirDok = RegExp(r'^([-•*●▪◦–➢✓]\s|\(?(\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)]\s)'), _judulDok = RegExp(r'^(BAB|PASAL|BAGIAN|Bab|Pasal|Bagian)\s+([IVXLC]+|\d+|[A-Z]|KE\w+|Ke\w+)\b');

/// Baris semua halaman menjadi paragraf: baris yang penuh sampai tepi kanan = kalimatnya bersambung (susunHalaman di src/dok_ebook.js).
String _susunHalaman(List<List<_Baris>> hal) {
  String polos(String t) => t.replaceAll(RegExp(r'\d+'), '#').toLowerCase();
  bool kapital(String t) {
    final h = t.replaceAll(RegExp('[^A-Za-z]'), '');
    return h.length >= 3 && h == h.toUpperCase();
  }

  List<_Baris> tepi(List<_Baris> b) => [...b.take(3), ...b.skip(max(0, b.length - 3))];
  // kop dan kaki yang berulang di banyak halaman, dan nomor halaman
  final hit = <String, int>{};
  for (final b in hal) {
    for (final k in {for (final x in tepi(b)) polos(x.t)}) {
      hit.update(k, (v) => v + 1, ifAbsent: () => 1);
    }
  }
  bool ulang(_Baris b) => hal.length >= 3 && !_judulDok.hasMatch(b.t) && !_butirDok.hasMatch(b.t) && (hit[polos(b.t)] ?? 0) >= max(3, hal.length * .6);
  bool nomor(String t) => RegExp(r'^(-\s*)?\d{1,3}(\s*-)?$').hasMatch(t) || _re(r'^(hal(aman)?\.?|page)\s*\d+(\s*(dari|of|\/)\s*\d+)?$').hasMatch(t);
  var out = '';
  ({String t, bool penuh})? lalu;
  for (final b in hal) {
    final ujung = tepi(b), l = [for (final x in b) if (!(ujung.contains(x) && (ulang(x) || nomor(x.t)))) x];
    if (l.isEmpty) continue;
    final kanan = l.map((x) => x.x2).reduce(max), kiri = l.map((x) => x.x).reduce(min), batas = kiri + (kanan - kiri) * .84;
    for (final (i, x) in l.indexed) {
      final a = i > 0 ? l[i - 1] : null, jarak = a == null ? 0.0 : a.y - x.y;
      final penuh = a != null ? a.x2 >= batas : lalu != null && lalu.penuh && !RegExp(r'[.:;!?]$').hasMatch(lalu.t);
      final jdl = _judulDok.hasMatch(x.t) && x.t.length <= 80;
      final sambung = penuh && !jdl && !_butirDok.hasMatch(x.t) && !(lalu != null && _judulDok.hasMatch(lalu.t) && lalu.t.length <= 80) && (a == null || (jarak > 0 && jarak < x.h * 2.3)) && kapital(x.t) == kapital(lalu?.t ?? x.t);
      if (out.isEmpty) {
        out = x.t;
      } else if (sambung) {
        out += (_sambungKata.hasMatch(out) && RegExp('^[a-z]').hasMatch(x.t) ? '' : ' ') + x.t;
      } else {
        out += (jdl || (a != null && jarak > x.h * 2.3) ? '\n\n' : '\n') + x.t;
      }
      lalu = (t: x.t, penuh: x.x2 >= batas);
    }
  }
  return out.trim();
}

({List<Blok> blok, int sebagian, bool terpotong}) _blokPdf(Uint8List u8) {
  final BukaPdf f;
  try {
    f = BukaPdf(u8);
  } on PdfTerkunci {
    throw const GalatSilabus('PDF ini terkunci kata sandi', 'Simpan ulang tanpa kata sandi, atau unggah berkas Word aslinya.');
  } catch (_) {
    throw _pdfRusak;
  }
  final n = min(f.jumlah, _maksHal), hal = <({List<({double atas, List<List<Sel?>> baris})> T, List<_Baris> baris})>[];
  var huruf = 0, bergambar = 0;
  for (var i = 0; i < n; i++) {
    final h = f.halaman(i), nh = h.tulisan.fold(0, (a, x) => a + x.t.trim().length);
    huruf += nh;
    if (nh < 25 && h.gambar) bergambar++;
    var sisa = h.tulisan;
    final T = <({double atas, List<List<Sel?>> baris})>[];
    for (final p in _petakTabel(h)) {
      final r = _isiPetak(p, sisa);
      sisa = r.sisa;
      if (r.baris.isNotEmpty) T.add((atas: r.atas, baris: r.baris));
    }
    hal.add((T: T, baris: _kelompokBaris(sisa)));
  }
  if (huruf < 25 * max(1, n) && bergambar > 0) throw const GalatSilabus('PDF ini hasil scan', 'Isinya berupa gambar, jadi tulisannya belum bisa dibaca. Unggah berkas Word atau Excel aslinya, atau ketik materinya.');
  // kop dan nomor halaman yang berulang di luar tabel dibuang
  final hit = <String, int>{}, nomorHal = _re(r'^(-\s*)?(hal(aman)?\.?\s*)?\d{1,3}(\s*(dari|of|\/)\s*\d+)?(\s*-)?$');
  String pol(String t) => t.replaceAll(RegExp(r'\d+'), '#').toLowerCase();
  for (final h in hal) {
    for (final k in {for (final b in h.baris) pol(b.t)}) {
      hit.update(k, (v) => v + 1, ifAbsent: () => 1);
    }
  }
  for (final h in hal) {
    h.baris.removeWhere((b) => (n >= 3 && hit[pol(b.t)]! >= n * .6) || nomorHal.hasMatch(b.t));
  }
  final blok = <Blok>[];
  void teks(Iterable<String> l) {
    final x = [for (final t in l) (t: t, lv: 0, tp: '')];
    if (x.isNotEmpty) blok.add(Blok.teks(x));
  }

  if (hal.any((h) => h.T.isNotEmpty)) {
    for (final h in hal) {
      var a = h.baris;
      for (final t in h.T) {
        teks(a.where((b) => b.y > t.atas).map((b) => b.t));
        a = [for (final b in a) if (b.y <= t.atas) b];
        blok.add(Blok.tabel(t.baris, lunak: true));
      }
      teks(a.map((b) => b.t));
    }
  } else {
    final tg = [for (final h in hal) _tanpaGaris(h.baris)];
    if (tg.any((x) => x != null)) {
      for (final (i, h) in hal.indexed) {
        if (tg[i] case final x?) {
          teks(x.sebelum.map((b) => b.t));
          blok.add(Blok.tabel(x.baris, lunak: true, tebak: true));
        } else {
          teks(h.baris.map((b) => b.t));
        }
      }
    } else {
      teks(_susunHalaman([for (final h in hal) h.baris]).replaceAllMapped(_re(r' ((?:Tujuan(?: pembelajaran)?|Indikator|Alokasi(?: waktu)?|Waktu|Pekan|Pertemuan)\s*:)'), (m) => '\n${m[1]}').split('\n').where((t) => t.trim().isNotEmpty));
    }
  }
  return (blok: blok, sebagian: bergambar, terpotong: f.jumlah > n);
}

// ---------- pintu utama ----------
/// Dipanggil lewat `compute`, jadi layar tidak berhenti saat berkasnya besar.
BerkasSilabus bacaSilabus((String, Uint8List) masuk) {
  final (nama, u8) = masuk;
  final ext = nama.split('.').last.toLowerCase();
  BerkasSilabus jadi(List<Blok> blok, {int sebagian = 0, bool terpotong = false}) => (nama: nama, sebagian: sebagian, terpotong: terpotong, blok: blok);
  if (u8.isEmpty) throw _kosong;
  if (u8.length > 25000000) throw const GalatSilabus('Berkas terlalu besar', 'Paling besar 25 MB. Hapus gambar di dalamnya atau pisahkan berkasnya.');
  if (RegExp(r'^(jpe?g|png|webp|heic|heif|gif|bmp)$').hasMatch(ext)) throw const GalatSilabus('Foto belum bisa dibaca', 'Unggah berkas Word, Excel, atau PDF aslinya. Bila hanya ada fotonya, ketik materinya satu per satu.');
  final ole = u8.length > 8 && u8[0] == 0xd0 && u8[1] == 0xcf, zip = u8.length > 4 && u8[0] == 0x50 && u8[1] == 0x4b;
  if (latin1.decode(Uint8List.sublistView(u8, 0, min(1024, u8.length))).contains('%PDF')) {
    final r = _blokPdf(u8);
    return jadi(r.blok, sebagian: r.sebagian, terpotong: r.terpotong);
  }
  if (ext == 'pdf') throw _pdfRusak;
  if (ext == 'doc') throw const GalatSilabus('Format Word lama (.doc) belum bisa dibaca', _simpanUlang);
  if (ext == 'docx' && ole) throw const GalatSilabus('Word ini terkunci atau berformat lama', 'Buka di Word, hapus kata sandinya, lalu simpan ulang sebagai .docx.');
  if (const ['xlsx', 'xlsm', 'xls', 'ods'].contains(ext)) {
    final List<Blok> blok;
    try {
      if (ole) {
        blok = _blokLembar(bacaXls(u8));
      } else if (zip) {
        final z = ZipDecoder().decodeBytes(u8);
        blok = _blokLembar(z.findFile('xl/workbook.xml') != null ? _xlsx(z) : _ods(z));
      } else {
        throw const FormatException('bukan Excel');
      }
    } catch (_) {
      throw _excelRusak;
    }
    if (blok.isEmpty) throw _kosong;
    return jadi(blok);
  }
  if (ext == 'docx') {
    if (!zip) throw _wordRusak;
    final List<Blok> blok;
    final _Word w;
    try {
      w = _Word(ZipDecoder().decodeBytes(u8));
      blok = _blokWord(w.baca());
    } catch (_) {
      throw _wordRusak;
    }
    if (blok.isEmpty) throw w.gambar > 0 ? const GalatSilabus('Isi Word ini berupa gambar', 'Tulisannya belum bisa dibaca. Unggah berkas aslinya yang bisa diketik, atau ketik materinya.') : _kosong;
    return jadi(blok);
  }
  if (const ['csv', 'tsv', 'txt'].contains(ext)) {
    final t = utf8.decode(u8, allowMalformed: true).replaceFirst('\uFEFF', ''), b = [for (final x in t.split(RegExp(r'\r?\n'))) if (x.trim().isNotEmpty) x];
    if (b.isEmpty) throw _kosong;
    if (ext != 'txt' || b.where((x) => RegExp(r'\t|\|').hasMatch(x)).length > b.length * .6) {
      final r = b.where((x) => x.contains('|')).length > b.length * .6
          ? [for (final x in b) x.replaceAll(RegExp(r'^\||\|$'), '').split('|').map(_rapi).toList()].where((x) => !x.every((y) => RegExp(r'^:?-+:?$').hasMatch(y))).toList()
          : parseCsv(t);
      final n = r.map((x) => x.length).fold(0, max);
      return jadi([Blok.tabel([for (final x in r) [for (var k = 0; k < n; k++) k < x.length && x[k].isNotEmpty ? Sel(x[k]) : null]])]);
    }
    return jadi([Blok.teks([for (final x in b) (t: x, lv: 0, tp: '')])]);
  }
  throw const GalatSilabus('Jenis berkas ini belum bisa dibaca', 'Yang bisa dibaca: Word (.docx), Excel, dan PDF yang bukan hasil scan.');
}
