// Catatan perubahan per kolom, mengikuti src/jejak.js. Hanya hitungan, tanpa database.
import 'dart:convert';

import 'absen.dart';

const koleksiRahasia = {'kesehatan', 'bap', 'cekSehat'};
final _buang = RegExp(
    r'^(ts|id|ubah|diubah|diubahMusyrif|hash|sandiHash|kode|img|w|h|cara|hitam|foto|fotoBadan|fotoMasker|fotoBaru|posterGagal|file|poster|lampiran|sampul|token|vapid|v2|oleh|menungguReset|menyusul|butir|projek|tambahan)$');

bool _kosong(Object? v) => v == null || v == '' || (v is List && v.isEmpty) || (v is Map && v.isEmpty);
String _teks(Object? v) {
  if (_kosong(v)) return '';
  if (v is bool) return v ? 'ya' : 'tidak';
  if (v is List) {
    if (v.any((x) => x is Map || x is List)) return '${v.length} isi';
    final t = v.join(', ');
    return t.length > 160 ? t.substring(0, 160) : t;
  }
  final t = v is String || v is num ? '$v' : jsonEncode(v);
  if (t.startsWith('data:') || t.startsWith('https://firebasestorage')) return '(berkas)';
  return t.length > 160 ? '${t.substring(0, 158)}…' : t;
}

String _rapi(Object? v) {
  if (v is Map) return '{${(v.keys.map((k) => '$k').toList()..sort()).map((k) => '$k:${_rapi(v[k])}').join(',')}}';
  if (v is List) return '[${v.map(_rapi).join(',')}]';
  if (v is num && v == v.toInt()) return '${v.toInt()}';
  return '$v';
}

/// Isi dua nilai sama (urutan kunci tidak berpengaruh).
bool samaIsi(Object? a, Object? b) => _rapi(a) == _rapi(b);

List<Map<String, String>> bandingkan(Map? a, Map? b, String col, [String jalur = '', List<Map<String, String>>? hasil]) {
  final out = hasil ?? <Map<String, String>>[];
  for (final k in {...?a?.keys.map((k) => '$k'), ...?b?.keys.map((k) => '$k')}) {
    if (jalur.isEmpty && (_buang.hasMatch(k) || (k == 'guru' && col != 'halaqahEdit'))) continue;
    final x = a?[k], y = b?[k];
    if ((_kosong(x) && _kosong(y)) || samaIsi(x, y)) continue;
    final p = jalur.isEmpty ? k : '$jalur.$k';
    if ((x is Map || y is Map) && (x is Map || _kosong(x)) && (y is Map || _kosong(y)) && p.split('.').length < 4) {
      bandingkan(x is Map ? x : const {}, y is Map ? y : const {}, col, p, out);
    } else {
      final tx = _teks(x), ty = _teks(y);
      out.add({'k': p, 'a': tx, 'b': tx == ty ? '$ty (isi diubah)' : ty});
    }
  }
  return out;
}

/// Salinan data yang dihapus, tanpa gambar dan rahasia.
Map<String, dynamic>? salinanJejak(Dok d) {
  final o = {
    for (final e in d.entries)
      if (const ['ts', 'oleh', 'guru', 'diubah'].contains(e.key) || !_buang.hasMatch(e.key)) e.key: e.value
  };
  return jsonEncode(o).length < 40000 ? o : null;
}

String santriDariData(String col, String id, Map r) => r['santri'] is String && r['santri'] != ''
    ? '${r['santri']}'
    : const ['santriEdit', 'dataAwal', 'tahsinAwal'].contains(col)
        ? id
        : col == 'profil' && id.startsWith('s_')
            ? id.substring(2)
            : '';
