// Pilihan harian kartu "Hari ini", sama dengan src/hariini.js: sama di semua HP dan berganti tiap hari.

/// Pengacak src/acak.js (hitungan 32 bit).
double Function() _rng(int benih) {
  var t = benih & 0xFFFFFFFF;
  return () {
    t = (t + 0x6D2B79F5) & 0xFFFFFFFF;
    var r = ((t ^ (t >>> 15)) * (1 | t)) & 0xFFFFFFFF;
    r = (r ^ ((r + (((r ^ (r >>> 7)) * (61 | r)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF;
    return ((r ^ (r >>> 14)) & 0xFFFFFFFF) / 4294967296;
  };
}

/// Nomor bahan yang tampil pada [tgl] dari [n] bahan.
int pilihHarian(DateTime tgl, int n, int garam) {
  final h = DateTime.utc(tgl.year, tgl.month, tgl.day).millisecondsSinceEpoch ~/ 86400000;
  final a = [for (var i = 0; i < n; i++) i];
  final r = _rng((h ~/ n) * 7919 + garam);
  for (var i = a.length - 1; i > 0; i--) {
    final j = (r() * (i + 1)).floor();
    final x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a[h % n];
}

/// Kartu kuis: putaran soal mulai Senin, Rabu, dan Jum'at.
({String putaran, String sampai, String baru}) putaranKuis(DateTime tgl) {
  final g = tgl.weekday - 1;
  final awal = const [0, 0, 2, 2, 4, 4, 4][g];
  final m = DateTime.utc(tgl.year, tgl.month, tgl.day).subtract(Duration(days: g - awal));
  final (sampai, baru) = const {0: ('Selasa', 'Rabu'), 2: ("Kamis", "Jum'at"), 4: ('Ahad', 'Senin')}[awal]!;
  return (putaran: '${m.year}-${m.month.toString().padLeft(2, '0')}-${m.day.toString().padLeft(2, '0')}', sampai: sampai, baru: baru);
}
