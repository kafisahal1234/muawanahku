// "Dari mana angka ini?" (src/rincian_nilai.js): isi lembar yang terbuka saat nilai kehadiran atau Mutaba'ah diketuk. Tidak ada hitungan
// baru di sini, semua angka dari L.kehadiranHalaqah, L.kehadiranKelas, dan L.mutPersen.
import 'aturan_nilai.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart' show urutStabil;
import 'kehadiran.dart';
import 'mutabaah.dart' show butirRapor;

/// [j]: halaqah, kelas, atau mut. [sid] = satu santri; [list] = sekelompok. [hari] = semua sesi hari itu digabung (kartu "hari ini").
/// [mapel]: satu id, beberapa id, atau {santri: ids}; kosong = semua mapel.
class AsalNilai {
  const AsalNilai(this.j, this.rg, {this.sid, this.list = const [], this.hari = false, this.mapel});
  final String j;
  final Rentang rg;
  final Object? sid, mapel;
  final List<Map<String, dynamic>> list;
  final bool hari;
  AsalNilai untuk(Object? s) => AsalNilai(j, rg, sid: s, mapel: mapel);
  String get satuan => j == 'kelas' ? 'pertemuan' : 'halaqah';

  /// Kehadiran satu santri; persennya mengikuti cara merata-rata mapel pada periode itu.
  (Hadir, int?) hadir(Object? s) {
    if (j == 'halaqah') {
      final k = L.kehadiranHalaqah(s, rg);
      return (k, k.pct);
    }
    final m = mapel is Map ? (mapel as Map)[s] ?? const [] : mapel;
    if (m is! Iterable) {
      final k = L.kehadiranKelas(s, m as String?, rg);
      return (k, k.pct);
    }
    final l = [for (final x in m) L.kehadiranKelas(s, '$x', rg)];
    return (Hadir.jumlah(l), L.pctGabung(l, rg));
  }
}

const judulAsal = {'halaqah': 'Kehadiran halaqah', 'kelas': 'Kehadiran kelas', 'mut': "Mutaba'ah"};
const _warna = {'H': 'hijau', 'T': 'ungu', 'I': 'emas', 'S': 'biru', 'A': 'merah'};

/// (nama, jumlah, keterangan, warna)
typedef BarisAsal = (String, String, String, String);
typedef IsiAsal = ({int? nilai, List<BarisAsal> baris, List<String> cara, List<(String, List<(String, int)>)> butir});

String _ribu(num n) => fmtAngka((n * 100).round() / 100, 2);

IsiAsal isiHadir(Hadir k, int? pct, String sat) {
  final lama = k.lama > 0 && k.lama == k.tot, campur = k.lama > 0 && !lama;
  double? bobot(String s) => lama ? (s == 'H' || s == 'T' ? 1 : 0) : bobotStatus[s];
  final cara = <String>[
    if (k.tot == 0)
      'Belum ada $sat yang diabsen.'
    else if (k.bagi == 0)
      'Semua $sat yang diabsen tidak dihitung, jadi belum ada nilainya.'
    else if (campur)
      'Jumlah nilainya ${_ribu(k.dapat * 100)}, dibagi ${k.bagi} $sat, hasilnya $pct%.'
    else
      '${[for (final s in ['H', 'T', 'I', 'A', if (lama) 'S']) if (k[s] > 0 && bobot(s) != null) '${k[s]} × ${(bobot(s)! * 100).round()}'].join(' + ')}, dibagi ${k.bagi} $sat, hasilnya $pct%.',
    if (campur) 'Mulai $mulaiBaru: $ketBobot. Sebelum itu hanya hadir yang dihitung 100.',
    if (!k.cukup) 'Data belum cukup: lebih dari separuhnya sakit, jadi angka ini belum mewakili.',
  ];
  return (
    nilai: pct,
    baris: [
      for (final s in const ['H', 'T', 'I', 'S', 'A'])
        if (s == 'H' || k[s] > 0) (namaStatus[s]!, '${k[s]}', campur ? '' : bobot(s) == null ? 'tidak dihitung' : 'nilai ${(bobot(s)! * 100).round()}', _warna[s]!),
      if (k.kosong > 0) ('Belum diabsen', '${k.kosong}', 'tidak dihitung', 'mut'),
    ],
    cara: cara,
    butir: const [],
  );
}

/// Nilai Mutaba'ah yang ditampilkan sebagai satu angka.
int? nilaiMut(({int? ibadah, int? adab}) m) => m.ibadah == null ? null : ((m.ibadah! + (m.adab ?? 0)) / 2 + .5).floor();

IsiAsal isiMut(Object? sid, Rentang rg) {
  final s = L.santri(sid)!, m = L.mutPersen(s, rg), b = L.mutPerButir(s, rg), baru = hitunganBaru(rg.sampai), hq = {for (final i in ibadahDariHalaqah.keys) butirIbadah[i]};
  List<(String, int)> kurang(Iterable<(String, int?)> l) => urutStabil([for (final (n, v) in l) if (v != null && v < 100) (n, v)], (x, y) => x.$2.compareTo(y.$2));
  return (
    nilai: nilaiMut((ibadah: m.ibadah, adab: m.adab)),
    baris: [
      ('Ibadah', m.ibadah == null ? '–' : '${m.ibadah}%', m.ibadah == null ? '' : '${_ribu(m.nIbadah.$1)} dari ${m.nIbadah.$2} dikerjakan', 'hijau'),
      ('Adab', m.adab == null ? '–' : '${m.adab}%', m.adab == null ? '' : '${m.nAdab.$1} dari ${m.nAdab.$2} terpenuhi', 'hijau'),
      ('Hari yang diisi musyrif', '${m.isi}', 'dari ${m.hari} hari', 'mut'),
      if (m.dikecualikan > 0) ('Hari izin, sakit, atau berhalangan', '${m.dikecualikan}', 'tidak dihitung', 'mut'),
    ],
    cara: [
      if (m.potong == 1 && L.mutKurang((hari: m.hari, isi: m.isi)).isNotEmpty) 'Data belum lengkap: musyrif belum mengisi semua hari. Nilainya tidak dikurangi karena itu.',
      if (m.potong < 1) 'Hari yang diisi kurang dari 80%, jadi nilainya dikurangi ${((1 - m.potong) * 100).round()}%.',
      if (baru) 'Halaqah sudah dinilai di Kehadiran halaqah, jadi tidak dihitung lagi di Ibadah.',
    ],
    butir: [
      ('Ibadah yang belum penuh', kurang(butirRapor(b.ibadah).where((x) => !baru || !hq.contains(x.$1)))),
      ('Adab yang belum penuh', kurang([for (final (i, n) in butirAdab.indexed) (n, b.adab[i])])),
    ],
  );
}

IsiAsal isiAsal(AsalNilai x) {
  if (x.j == 'mut') return isiMut(x.sid, x.rg);
  final (k, pct) = x.hadir(x.sid);
  return isiHadir(k, pct, x.satuan);
}

/// Sekelompok santri: angka, jumlah tiap status, dan nilai tiap santri dari yang paling rendah.
({String angka, List<BarisAsal> baris, List<String> cara, List<({Object? sid, String nama, String ket, int nilai})> santri}) isiKelompok(AsalNilai x) {
  final mut = x.j == 'mut', l = <({Object? sid, String nama, String ket, int? nilai})>[], jml = <Hadir>[], ib = <int?>[], ad = <int?>[];
  for (final s in x.list) {
    final id = s['id'], nm = '${s['nama']}';
    if (mut) {
      final m = L.mutPersen(s, x.rg);
      if (m.ibadah != null) {
        ib.add(m.ibadah);
        ad.add(m.adab);
      }
      l.add((sid: id, nama: nm, ket: 'Ibadah ${m.ibadah}% · Adab ${m.adab}%', nilai: nilaiMut((ibadah: m.ibadah, adab: m.adab))));
    } else {
      final (k, pct) = x.hadir(id);
      jml.add(k);
      l.add((sid: id, nama: nm, ket: k.teks(x.satuan), nilai: pct));
    }
  }
  final ada = [for (final o in l) if (o.nilai != null) (sid: o.sid, nama: o.nama, ket: o.ket, nilai: o.nilai!)], tot = Hadir.jumlah(jml);
  final hr = x.hari ? isiHadir(tot, tot.pct, x.satuan) : null, v = mut ? rata(ib) : x.hari ? tot.pct : rata([for (final o in ada) o.nilai]);
  return (
    angka: v == null ? 'Belum ada nilai' : mut ? 'Ibadah $v% · Adab ${rata(ad)}%' : '$v%',
    baris: mut ? const [] : isiHadir(tot, null, x.satuan).baris,
    cara: [
      hr != null ? hr.cara.first : 'Rata-rata dari nilai ${ada.length} santri${ada.length < l.length ? '. ${l.length - ada.length} santri belum ada nilainya' : ''}.',
      if (!mut && !x.hari) 'Nilai tiap santri: ${hitunganBaru(x.rg.sampai) ? ketBobot : 'hadir dibagi yang diabsen'}.',
    ],
    santri: urutStabil(ada, (a, b) => a.nilai != b.nilai ? a.nilai.compareTo(b.nilai) : a.nama.toLowerCase().compareTo(b.nama.toLowerCase())),
  );
}
