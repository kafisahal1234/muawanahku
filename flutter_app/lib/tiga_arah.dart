// Menggabungkan isian yang dibuat tanpa internet dengan isi server saat ini. Yang dibandingkan tiga: isi saat dibuka (dasar),
// isian ustadz, dan isi server. Hanya bagian yang benar-benar diubah yang ditulis; bagian yang juga diubah orang lain = bentrok.
typedef _Dok = Map<String, dynamic>;

/// Keterangan pencatatan, bukan isian: tidak pernah menjadi sebab bentrok.
const _keterangan = {'ts', 'guru', 'oleh', 'diubah', 'ubah'};

bool samaIsi(Object? a, Object? b) {
  if (a is num && b is num) return a == b;
  if (a is List && b is List) return a.length == b.length && [for (var i = 0; i < a.length; i++) i].every((i) => samaIsi(a[i], b[i]));
  if (a is Map && b is Map) return a.length == b.length && a.keys.every((k) => b.containsKey(k) && samaIsi(a[k], b[k]));
  return a == b;
}

class Ubahan {
  const Ubahan(this.jalur, this.dari, this.ke, {this.hapus = false});
  final List<String> jalur;
  final Object? dari, ke;
  final bool hapus;
}

/// Bagian yang berbeda dari [a] ke [b]. Peta ditelusuri ke dalam; daftar dan nilai dianggap satu bagian utuh.
List<Ubahan> beda(_Dok? a, _Dok b, [List<String> jalur = const []]) {
  final o = <Ubahan>[];
  for (final k in {...?a?.keys, ...b.keys}) {
    if (jalur.isEmpty && (k == 'id' || k == '_antre')) continue;
    final x = a?[k], y = b[k], j = [...jalur, k];
    if (!b.containsKey(k)) {
      o.add(Ubahan(j, x, null, hapus: true));
    } else if (y is Map && (x is Map || x == null && y.isNotEmpty)) {
      o.addAll(beda((x as Map?)?.cast<String, dynamic>(), y.cast<String, dynamic>(), j));
    } else if (!(a?.containsKey(k) ?? false) || !samaIsi(x, y)) {
      o.add(Ubahan(j, x, y));
    }
  }
  return o;
}

Object? diJalur(_Dok? d, List<String> jalur) {
  Object? v = d;
  for (final k in jalur) {
    if (v is! Map) return null;
    v = v[k];
  }
  return v;
}

/// Salinan [d] dengan [u] diterapkan.
_Dok terapkan(_Dok? d, Iterable<Ubahan> u) {
  final o = {...?d};
  for (final x in u) {
    var m = o;
    for (final k in x.jalur.take(x.jalur.length - 1)) {
      final a = m[k];
      m = m[k] = a is Map ? {...a.cast<String, dynamic>()} : <String, dynamic>{};
    }
    x.hapus ? m.remove(x.jalur.last) : m[x.jalur.last] = x.ke;
  }
  return o;
}

bool _adaJalur(_Dok d, List<String> jalur) {
  Object? v = d;
  for (final k in jalur) {
    if (v is! Map || !v.containsKey(k)) return false;
    v = v[k];
  }
  return true;
}

/// [dasar] dan [isian] dipangkas sampai tersisa bagian yang diubah saja, supaya yang tertulis di HP sesedikit mungkin.
/// [dulu] = pangkasan sebelumnya yang belum terkirim: perubahan keduanya disatukan, dasarnya tetap isi server yang pertama.
({_Dok awal, _Dok data}) pangkas(_Dok dasar, _Dok isian, [({_Dok awal, _Dok data})? dulu]) {
  final u = <String, Ubahan>{if (dulu != null) for (final x in beda(dulu.awal, dulu.data)) x.jalur.join('\u0000'): x};
  for (final x in beda(dasar, isian)) {
    final k = x.jalur.join('\u0000'), a = u[k];
    u[k] = a == null ? x : Ubahan(x.jalur, a.dari, x.ke, hapus: x.hapus);
  }
  return (awal: terapkan(null, u.values.where((x) => x.dari != null).map((x) => Ubahan(x.jalur, null, x.dari))), data: terapkan(null, u.values));
}

typedef HasilGabung = ({List<Ubahan> tulis, List<Ubahan> bentrok});

/// [dasar] null = catatan baru. [pernah] = isian sebelumnya di HP ini yang mungkin sudah sampai ke server.
/// [paksa] = ustadz memilih memakai isiannya sendiri.
HasilGabung gabungTiga(_Dok? dasar, _Dok isian, _Dok? server, {List<_Dok> pernah = const [], bool paksa = false}) {
  final tulis = <Ubahan>[], bentrok = <Ubahan>[];
  for (final u in beda(dasar, isian)) {
    final s = diJalur(server, u.jalur);
    if (server == null) {
      if (!u.hapus) tulis.add(u);
    } else if (samaIsi(s, u.ke)) {
      continue; // sudah sama
    } else if (_keterangan.contains(u.jalur.first)) {
      if (dasar != null || s == null) tulis.add(u); // catatan baru yang ternyata sudah ada: pencatat pertamanya tetap
    } else if (paksa || samaIsi(s, u.dari) || pernah.any((p) => _adaJalur(p, u.jalur) && samaIsi(s, diJalur(p, u.jalur)))) {
      tulis.add(u);
    } else {
      bentrok.add(Ubahan(u.jalur, s, u.ke, hapus: u.hapus));
    }
  }
  // hanya keterangan yang tersisa: isinya sudah sama, tidak ada yang perlu ditulis
  if (server != null && tulis.every((u) => _keterangan.contains(u.jalur.first))) tulis.clear();
  return (tulis: tulis, bentrok: bentrok);
}
