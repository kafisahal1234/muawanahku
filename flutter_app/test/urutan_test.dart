// Susunan menu yang sudah tersimpan di HP tetap penuh sesudah beberapa menu melebur menjadi "Kitab" dan "Tajwid".
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/layar_atur.dart';
import 'package:muawanahqu/tamu.dart';

void main() {
  test('nama menu lama diganti dan tempat kosong diisi menu bawaan', () {
    final bawaan = [for (final m in menuTamu) m.label];
    expect(rapikanUrutan(['Fiqih', 'Kitab', 'Hadits', 'Tajwid & Iqra', 'Infaq'], bawaan), ['Kitab', 'Tajwid', 'Infaq', "Al-Qur'an", 'Dzikir & Doa']);
    expect(rapikanUrutan(['Infaq', 'Kitab'], bawaan), ['Infaq', 'Kitab']);
  });
}
