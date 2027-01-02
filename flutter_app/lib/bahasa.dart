// Bahasa antarmuka: Indonesia (bawaan), English, dan العربية (src/i18n.js). Teks yang dikenal kamus diterjemahkan saat ditampilkan;
// nama orang, ayat, isi kitab, dan tulisan pengguna tidak ada di kamus sehingga tampil apa adanya. Tata letak tidak dibalik.
// Kamusnya (hp/kamus) diunduh sekali, hanya bila bahasanya diganti.
import 'package:flutter/material.dart' as m;

import 'berkas.dart';
import 'hp.dart';

const pilihanBahasa = [('id', 'Bahasa Indonesia'), ('en', 'English'), ('ar', 'العربية')];

abstract final class Bahasa {
  /// Bahasa yang sedang tampil. Berganti sesudah kamusnya siap.
  static final kini = m.ValueNotifier('id');
  static Map? _d;
  static int _i = 0; // 0 Inggris, 1 Arab
  static final _ingat = <String, String?>{};
  static List<(RegExp, String, String)> _pola = const [];

  static Future<void> muat() async {
    await Hp.siap();
    final b = Hp.teks('mk_bahasa') ?? 'id';
    if (b != 'id') await atur(b, simpan: false).catchError((Object e) => m.debugPrint('bahasa: $e'));
  }

  /// Gagal (belum ada internet) = GagalMuat; bahasa lama tetap dipakai.
  static Future<void> atur(String b, {bool simpan = true}) async {
    if (b != 'id') pasang(await Berkas.json<Map>('hp/kamus'), b);
    _ingat.clear();
    _i = b == 'ar' ? 1 : 0;
    if (simpan) await Hp.tulis('mk_bahasa', b == 'id' ? null : b);
    kini.value = b;
  }

  static void pasang(Map d, String b) {
    _d = d;
    _ingat.clear();
    _i = b == 'ar' ? 1 : 0;
    _pola = [for (final x in (d['pola'] as List).cast<List>()) (RegExp('${x[0]}', caseSensitive: x[1] != 1), '${x[2]}', '${x[3]}')];
  }

  static final _huruf = RegExp('[A-Za-z]');

  /// Terjemahan [teks], atau teks itu sendiri bila tidak dikenal.
  static String terjemah(String teks) {
    if (kini.value == 'id') return teks;
    return cari(teks) ?? teks;
  }

  static String? cari(String teks) {
    if (_d == null || teks.length > 400) return null;
    if (_ingat.containsKey(teks)) return _ingat[teks];
    if (_ingat.length > 4000) _ingat.clear();
    return _ingat[teks] = _cari(teks);
  }

  static String? _cari(String teks) {
    final k = teks.trim();
    if (k.isEmpty || k.length > 220 || !_huruf.hasMatch(k)) return null;
    var t = _dasar(k);
    if (t == null) {
      final u = RegExp(r'^(.*?)([:.…]|\s·)$').firstMatch(k);
      if (u != null && u[1]!.isNotEmpty) {
        final x = _dasar(u[1]!.trim());
        if (x != null) t = '$x${u[2]}';
      }
    }
    t ??= _pecah(k);
    if (t == null && k.contains('\n')) {
      // tulisan beberapa baris: tiap baris sendiri
      var ada = false;
      final l = [
        for (final b in k.split('\n'))
          () {
            final x = b.trim().isEmpty ? null : _cari(b);
            if (x != null) ada = true;
            return x ?? b;
          }()
      ];
      if (ada) t = l.join('\n');
    }
    if (t == null) return null;
    return teks.replaceFirst(k, _i == 1 ? '\u2068$t\u2069' : t);
  }

  static String? _kamus(String k) {
    final v = (_d!['k'] as Map)[k] as List?;
    return v == null || v.length <= _i || '${v[_i]}'.isEmpty ? null : '${v[_i]}';
  }

  static String? _satuan(String k) {
    final v = (_d!['satuan'] as Map)[k] as List?;
    return v == null ? null : '${v[_i]}';
  }

  static String _bln(String k) => '${((_d!['bulan'] as Map)[k] as List)[_i]}';
  static String _hari(String k) => '${((_d!['hari'] as Map)[k] as List)[_i]}';
  static String _panjang(String k) => '${(_d![_i == 1 ? 'ar' : 'en'] as List)[((_d!['panjang'] as Map)[k] as num).toInt()]}';

  static const _b = 'Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Agt|Sep|Okt|Nov|Des', _bp = 'Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember';
  static final _rTgl = RegExp('^(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Ahad)(, ?)(\\d{1,2}) ($_b)( \\d{4})?\$'), _rBln = RegExp('^(, ?)(\\d{1,2}) ($_b)( \\d{4})?\$');
  static final _rJam = RegExp('^(\\d{1,2}) ($_b)( \\d{4})?( \\d{2}[.:]\\d{2})?\$'), _rBt = RegExp('^($_bp) (\\d{4})\$'), _rTp = RegExp('^(\\d{1,2}) ($_bp) (\\d{4})\$');
  static final _rAngka = RegExp(r'^([#+−-]?[\d.,]+%?|\d+[–-]\d+) (.+)$'), _rUjung = RegExp(r'^(.+?) ([\d.,]+%?)$'), _rKurung = RegExp(r'^([^·]+?) \((\d+(?: [a-z]+)?)\)$'), _rTanda = RegExp(r'^(.*?)([:.])$');

  static String? _dasar(String k) {
    if ((_d!['k'] as Map).containsKey(k)) return _kamus(k);
    if (_rTgl.firstMatch(k) case final x?) return _i == 1 ? '${_hari(x[1]!)}، ${x[3]} ${_bln(x[4]!)}${x[5] ?? ''}' : '${_hari(x[1]!)}${x[2]}${x[3]} ${_bln(x[4]!)}${x[5] ?? ''}';
    if (_rBln.firstMatch(k) case final x?) return '${_i == 1 ? '، ' : x[1]}${x[2]} ${_bln(x[3]!)}${x[4] ?? ''}';
    if (_rJam.firstMatch(k) case final x?) return '${x[1]} ${_bln(x[2]!)}${x[3] ?? ''}${x[4] ?? ''}';
    if (_rBt.firstMatch(k) case final x?) return '${_panjang(x[1]!)} ${x[2]}';
    if (_rTp.firstMatch(k) case final x?) return '${x[1]} ${_panjang(x[2]!)} ${x[3]}';
    for (final (re, en, ar) in _pola) {
      final p = re.firstMatch(k);
      if (p == null) continue;
      return (_i == 1 ? ar : en).replaceAllMapped(RegExp(r'\$(\d)'), (n) {
        final x = p[int.parse(n[1]!)] ?? '', tk = (_d!['tingkat'] as Map)[x.toLowerCase()] as List?;
        if (tk != null) return '${tk[_i]}';
        return x.length > 2 ? _kamus(x) ?? _satuan(x) ?? x : x;
      });
    }
    if (_rAngka.firstMatch(k) case final a?) {
      final s = _satuan(a[2]!) ?? _kamus(a[2]!);
      if (s != null) return '${a[1]} $s';
    }
    if (_rUjung.firstMatch(k) case final z?) {
      final r = _kamus(z[1]!);
      if (r != null) return '$r ${z[2]}';
    }
    if (_rKurung.firstMatch(k) case final kr?) {
      final x = _dasar(kr[1]!) ?? _pecah(kr[1]!);
      if (x != null) return '$x (${_dasar(kr[2]!) ?? kr[2]})';
    }
    if (k[0] == k[0].toLowerCase()) {
      final v = _kamus(k[0].toUpperCase() + k.substring(1));
      if (v != null && v.isNotEmpty) return _i == 0 ? v[0].toLowerCase() + v.substring(1) : v;
    }
    return null;
  }

  static String? _pecah(String k) {
    final kk = k.startsWith('· ') ? k.substring(2) : k, depan = kk == k ? '' : '· ';
    if (depan.isNotEmpty) {
      final d = _dasar(kk);
      if (d != null) return '$depan$d';
    }
    for (final pisah in const [' · ', ' — ', ' → ']) {
      if (!kk.contains(pisah)) continue;
      var ada = false;
      final l = [
        for (final x in kk.split(pisah))
          () {
            final y = x.trim(), u = _rTanda.firstMatch(y), z = _dasar(y) ?? (u == null || u[1]!.isEmpty ? null : _dasar(u[1]!) == null ? null : '${_dasar(u[1]!)}${u[2]}');
            if (z != null) ada = true;
            return z ?? y;
          }()
      ];
      if (ada) return '$depan${l.join(pisah)}';
    }
    return null;
  }
}

/// Teks isian, petunjuk, dan label yang bukan widget [Text].
String tj(String t) => Bahasa.terjemah(t);

m.InlineSpan _rentang(m.InlineSpan s) => s is! m.TextSpan
    ? s
    : m.TextSpan(text: s.text == null ? null : tj(s.text!), children: s.children == null ? null : [for (final x in s.children!) _rentang(x)], style: s.style, recognizer: s.recognizer, mouseCursor: s.mouseCursor, onEnter: s.onEnter, onExit: s.onExit, semanticsLabel: s.semanticsLabel, locale: s.locale, spellOut: s.spellOut);

/// Pengganti Text bawaan di seluruh aplikasi (lihat material.dart): tampil dalam bahasa yang dipilih.
class Text extends m.StatelessWidget {
  const Text(String this.data, {super.key, this.style, this.strutStyle, this.textAlign, this.textDirection, this.locale, this.softWrap, this.overflow, this.textScaler, this.maxLines, this.semanticsLabel, this.textWidthBasis, this.textHeightBehavior, this.selectionColor}) : textSpan = null;
  const Text.rich(m.InlineSpan this.textSpan, {super.key, this.style, this.strutStyle, this.textAlign, this.textDirection, this.locale, this.softWrap, this.overflow, this.textScaler, this.maxLines, this.semanticsLabel, this.textWidthBasis, this.textHeightBehavior, this.selectionColor}) : data = null;

  final String? data, semanticsLabel;
  final m.InlineSpan? textSpan;
  final m.TextStyle? style;
  final m.StrutStyle? strutStyle;
  final m.TextAlign? textAlign;
  final m.TextDirection? textDirection;
  final m.Locale? locale;
  final bool? softWrap;
  final m.TextOverflow? overflow;
  final m.TextScaler? textScaler;
  final int? maxLines;
  final m.TextWidthBasis? textWidthBasis;
  final m.TextHeightBehavior? textHeightBehavior;
  final m.Color? selectionColor;

  @override
  m.Widget build(m.BuildContext context) {
    final asli = Bahasa.kini.value == 'id';
    return textSpan == null
        ? m.Text(asli ? data! : tj(data!), style: style, strutStyle: strutStyle, textAlign: textAlign, textDirection: textDirection, locale: locale, softWrap: softWrap, overflow: overflow, textScaler: textScaler, maxLines: maxLines, semanticsLabel: semanticsLabel == null || asli ? semanticsLabel : tj(semanticsLabel!), textWidthBasis: textWidthBasis, textHeightBehavior: textHeightBehavior, selectionColor: selectionColor)
        : m.Text.rich(asli ? textSpan! : _rentang(textSpan!), style: style, strutStyle: strutStyle, textAlign: textAlign, textDirection: textDirection, locale: locale, softWrap: softWrap, overflow: overflow, textScaler: textScaler, maxLines: maxLines, semanticsLabel: semanticsLabel, textWidthBasis: textWidthBasis, textHeightBehavior: textHeightBehavior, selectionColor: selectionColor);
  }
}

/// Pengganti InputDecoration bawaan: label dan petunjuk isian ikut bahasa yang dipilih.
class InputDecoration extends m.InputDecoration {
  const InputDecoration({
    super.border,
    super.contentPadding,
    super.counterStyle,
    super.counterText,
    super.enabledBorder,
    super.errorText,
    super.fillColor,
    super.filled,
    super.focusedBorder,
    super.helperMaxLines,
    super.helperText,
    super.hintMaxLines,
    super.hintStyle,
    super.hintText,
    super.isDense,
    super.labelText,
    super.prefixIcon,
    super.prefixText,
    super.suffixIcon,
  });

  static String? _t(String? t) => t == null ? null : tj(t);

  @override
  String? get hintText => _t(super.hintText);
  @override
  String? get labelText => _t(super.labelText);
  @override
  String? get helperText => _t(super.helperText);
  @override
  String? get errorText => _t(super.errorText);
}
