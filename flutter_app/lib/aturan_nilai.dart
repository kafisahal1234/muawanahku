// Satu tempat untuk PENJELASAN hitungan nilai (src/aturan_nilai.js): halaman "Cara nilai dihitung", catatan rekap, dan rincian nilai.
// Angka bobot dan contohnya dihitung dari lib/kehadiran.dart, jadi tidak bisa berbeda dengan hitungannya.
import 'gaya.dart' show tglPendek;
import 'kehadiran.dart';

final String mulaiBaru = () {
  final d = DateTime.parse('${absenMulai}T00:00:00Z');
  return '${tglPendek(d)} ${d.year}';
}();
final ketHadir = 'Mulai $mulaiBaru: $ketBobot. Yang belum diabsen dan hari libur tidak dihitung.';
final ketMut = 'Mutaba\'ah dihitung dari hari yang diisi. Mulai $mulaiBaru nilai tidak dikurangi bila musyrif lupa mengisi, cukup ditulis "data belum lengkap", dan halaqah dinilai di Kehadiran halaqah saja.';
