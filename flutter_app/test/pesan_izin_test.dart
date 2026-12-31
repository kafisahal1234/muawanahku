// Pesan izin wali harus sama huruf demi huruf dengan izin-wali-wa.md dan test/pesan_izin.mjs di web.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/pesan_izin.dart';

void main() {
  final awal = (((jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map)['data'] as Map)['santriEdit'] as Map).map((k, v) => MapEntry('$k', (v as Map).cast<String, dynamic>()));
  void staf(List<Dok> l) => Toko.i.isiUji({'santriEdit': awal, 'staffEdit': {for (final g in l) '${g['id']}': g}});
  Dok st(String id, [Dok o = const {}]) => {'id': id, 'nama': id, 'roles': ['wadir_kesantrian'], 'pendek': 'Ust. $id', 'hp': '081200000000', ...o};
  String? siapa(List<Dok> l, String p) {
    staf(l);
    return pilihKesantrian(p)?['id'] as String?;
  }

  test('tujuan mengikuti pondok santri, tidak pernah pondok lain', () {
    final a = st('A', {'pondok': '29'}), b = st('B', {'pondok': '21'}), u = st('U');
    expect([siapa([u, b, a], '29'), siapa([u, b, a], '21')], ['A', 'B']);
    expect([siapa([{...a, 'hp': ''}, b, u], '29'), siapa([{...a, 'hp': ''}, b], '29')], ['U', null]);
    expect(siapa([{...a, 'tampilWali': false}], '29'), isNull);
  });

  test('sebutan, dan sakit di kolom alasan', () {
    expect([for (final x in ['Ust. Yudistira', 'Ustdzh. Khanza', 'Ustadzah Aminah', 'Yudistira']) sebutan({'pendek': x}).nama], ['Ustadz Yudistira', 'Ustadzah Khanza', 'Ustadzah Aminah', 'Bapak/Ibu Yudistira']);
    expect([tulisAlasan(true, ' demam\n tinggi '), tulisAlasan(false, 'Acara keluarga'), tulisAlasan(true, 'x' * 400).length], ['Sakit: demam tinggi', 'Acara keluarga', 300]);
    expect([for (final x in ['Sakit: demam', 'sakit : demam', 'Acara keluarga', 'Sakit gigi', '']) bacaAlasan(x)], [(sebab: 'sakit', isi: 'demam'), (sebab: 'sakit', isi: 'demam'), (sebab: 'biasa', isi: 'Acara keluarga'), (sebab: 'biasa', isi: 'Sakit gigi'), (sebab: 'biasa', isi: '')]);
    expect([alasanUntukSurat('Sakit: demam', 'sakit'), alasanUntukSurat('Sakit: demam', 'biasa'), alasanUntukSurat('Acara keluarga', 'sakit')], ['demam', 'Sakit', 'Acara keluarga']);
  });

  final acuan = (jsonDecode(File('test/acuan_izin.json').readAsStringSync()) as Map).cast<String, String>();
  final asr = L.daftarAsrama.firstWhere((a) => a['nama'] == 'Sultan Hasanudin'), s = <String, dynamic>{'id': 'x', 'nama': 'Hasan Hakim', 'kelas': '8', 'asrama': asr['id']}, kes = st('K', {'pendek': 'Ust. Yudistira', 'pondok': '29'});
  String tulis(Dok s, {String jenis = 'Perpulangan', bool sakit = false, String keluar = '2027-01-08T16:00', String kembali = '2027-01-10T17:00', String alasan = 'acara keluarga', String penjemput = 'Bapak Ahmad (ayah)'}) =>
      pesanAjuan(s, kes, jenis: jenis, sakit: sakit, keluar: keluar, kembali: kembali, alasan: alasan, penjemput: penjemput);
  test('empat contoh pesan sama huruf demi huruf dengan web', () {
    expect({
      'Pulang, izin biasa': tulis(s),
      'Pulang, sakit': tulis(s, sakit: true, alasan: 'demam sejak kemarin'),
      'Keluar': tulis(s, jenis: 'Keluar', keluar: '2027-01-09T08:00', kembali: '2027-01-09T11:00', alasan: 'membuat paspor'),
      'Jenguk': tulis(s, jenis: 'Jenguk', keluar: '2027-01-10T09:00', alasan: 'mengantar kebutuhan ananda'),
    }, acuan);
  });
  test('yang kosong tidak ditulis, pondok mengikuti kelas', () {
    final t = tulis({...s, 'asrama': '', 'kelas': '9A'}, penjemput: ' ');
    expect((t.contains('(Kelas 9A)'), t.contains('Penjemput'), t.contains('Pondok 21')), (true, false, true));
  });
}
