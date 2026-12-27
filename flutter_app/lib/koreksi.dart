// Aturan koreksi setoran, mengikuti src/s_koreksi.js dan src/jejak.js.
import 'absen.dart';
import 'tahfidz.dart';

/// Ziyadah dan tasmi' hanya boleh dikoreksi bila setoran terakhir santri itu, supaya urutan hafalan tidak rusak.
bool setoranTerakhir(Dok r, List<Dok> setoran) {
  if (r['jenis'] != 'ziyadah' && r['jenis'] != 'tasmi') return true;
  final l = urutWaktu(setoran.where((x) => x['jenis'] == 'ziyadah' || x['jenis'] == 'tasmi'));
  return l.isEmpty || l.last['id'] == r['id'];
}

String _urut(Object? v) {
  if (v is Map) return '{${(v.keys.map((k) => '$k').toList()..sort()).map((k) => '$k:${_urut(v[k])}').join(',')}}';
  if (v is List) return '[${v.map(_urut).join(',')}]';
  return '$v';
}

/// Isi dokumen di server masih sama dengan yang sedang dilihat?
bool sidikIsi(Dok server, Dok dilihat) => _urut(server) == _urut({...dilihat}..remove('id'));

final _buang = RegExp(r'^(ts|id|ubah|diubah|oleh|guru)$');
String _teks(Object? v) {
  if (v == null || v == '' || (v is List && v.isEmpty)) return '';
  if (v is bool) return v ? 'ya' : 'tidak';
  if (v is List) return v.join(', ');
  final t = '$v';
  return t.length > 160 ? '${t.substring(0, 158)}…' : t;
}

/// Perubahan per kolom: [{k, a: sebelum, b: sesudah}].
List<Map<String, String>> bedaSetoran(Dok lama, Dok baru) => [
      for (final k in {...lama.keys, ...baru.keys})
        if (!_buang.hasMatch(k) && _teks(lama[k]) != _teks(baru[k])) {'k': k, 'a': _teks(lama[k]), 'b': _teks(baru[k])}
    ];

/// Salinan data yang dihapus, disimpan di riwayat perubahan.
Map<String, dynamic> salinanHapus(Dok d) => {
      for (final e in d.entries)
        if (e.key != 'id' && e.key != 'ubah') e.key: e.value
    };
