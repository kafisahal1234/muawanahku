// Membuka semua layar menu dengan data contoh, di ukuran HP kecil dan huruf besar. Tanpa server: yang diperiksa susunan
// layar (tidak ada yang tumpah atau gagal dibuat) untuk beberapa peran.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/kinerja.dart';
import 'package:muawanahqu/laporan.dart';
import 'package:muawanahqu/layar_hari_ini.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_kinerja.dart';
import 'package:muawanahqu/layar_kurikulum.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_nilai.dart';
import 'package:muawanahqu/layar_pantauan.dart';
import 'package:muawanahqu/layar_pengelolaan.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_santri.dart';
import 'package:muawanahqu/layar_sehat.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/layar_tahsin.dart';
import 'package:muawanahqu/layar_ujian.dart';
import 'package:muawanahqu/layar_yayasan.dart';
import 'package:muawanahqu/pantau.dart';
import 'package:muawanahqu/riwayat.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<void> tampil(WidgetTester t, Widget w, {double huruf = 1}) async {
  t.view.physicalSize = const Size(360, 780);
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: MediaQuery(data: MediaQueryData(size: const Size(360, 780), textScaler: TextScaler.linear(huruf), disableAnimations: true), child: w)));
  for (var i = 0; i < 6; i++) {
    await t.pump(const Duration(milliseconds: 60));
  }
}

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final santri = data['santriEdit']!.keys.toList(), hari = (j['hasil'] as Map)['hari'] as String;
  final bap = data['bap']!.keys.first, izin = data['izin']!.keys.first;

  void masuk(String id) {
    final s = data['staffEdit']![id]!;
    Data.aktif = Pengguna(
      id: id, wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: [for (final r in s['roles'] as List) '$r'], pondok: s['pondok'] as String?, mudirPondok: s['mudirPondok'] as String?,
      ajar: [for (final a in (s['ajar'] as List?) ?? const []) ('${(a as List)[0]}', '${a[1]}')],
    );
  }

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    pasangKinerja();
    L.tglUji = hari;
    final kosong = {for (final k in ['jadwal', 'silabus', 'libur', 'nilaiTahfidz', 'rencana', 'mutLibur', 'izinAju', 'cekSehat', 'rekapPimpinan', 'prestasi', 'raporCatatan', 'log', 'kinerja', 'kesehatan', 'khidmah', 'ttd']) k: <String, Dok>{}};
    Toko.i.isiUji({
      ...kosong,
      ...data,
      'izinAju': {'a1': {'santri': santri.first, 'jenis': 'Perpulangan', 'status': 'menunggu', 'keluar': '2027-02-12T03:00:00.000Z', 'kembali': '2027-02-14T10:00:00.000Z', 'alasan': 'Acara keluarga', 'ts': 1}},
      'cekSehat': {'${santri.first}_2027-02': {'santri': santri.first, 'bulan': '2027-02', 'tanggal': '2027-02-05', 'bb': 40, 'tb': 150.5, 'tdSis': 125, 'tdDia': 82, 'keluhan': ['pusing']}, '${santri.first}_2027-01': {'santri': santri.first, 'bulan': '2027-01', 'tanggal': '2027-01-05', 'bb': 43, 'tb': 150, 'keluhan': ['pusing']}},
      'prestasi': {'p1': {'santri': santri.first, 'tanggal': '2027-01-20', 'lomba': "Musabaqah Hifdzil Qur'an", 'capaian': 'Juara 1', 'tingkat': 'Kabupaten/Kota', 'rapor': true, 'ts': 2}},
    });
  });

  Map<String, Widget> layar() => {
        'Tahsin': const LayarTahsin(),
        for (final s in santri) 'Isi tahsin $s': LayarTahsinIsi(sid: s),
        'Rekap Tahsin': const LayarRekapTahsin(),
        "Ujian Iqro'": const LayarUjianIqra(),
        'Pantau Hafalan': const LayarPantauHafalan(),
        'Nilai ujian': LayarUjianTahfidz(halaqah: '${data['santriEdit']![santri.first]!['halaqah']}'),
        'Isi nilai ujian': LayarUjianIsi(sid: santri.first, jenis: 'smt'),
        'Rekap Tahfidz': const LayarRekapTahfidz(),
        'Rekap Mapel': const LayarRekapMapel(),
        'Rekap Mapel saya': const LayarRekapMapel(milikSaya: true),
        'Rekap Asrama': const LayarRekapAsrama(),
        'Rekap Kesantrian': const LayarRekapKesantrian(),
        for (final m in modulRiwayat.keys) 'Riwayat $m': LayarRiwayatModul(modul: m),
        'Ubah absen': LayarUbahAbsen(col: 'absenHalaqah', id: data['absenHalaqah']!.keys.first),
        'Ubah absen kelas': LayarUbahAbsen(col: 'absenKelas', id: data['absenKelas']!.keys.first),
        'Silabus': const LayarSilabus(),
        'Silabus IT 8': const LayarSilabusEdit(mapel: 'it', kelas: '8'),
        'Pilih nilai': const LayarNilaiPilih(mapel: 'it'),
        'Nilai IT 8': const LayarNilaiMapel(mapel: 'it', kelas: '8'),
        'Kesantrian': const LayarKesantrian(),
        'Surat Izin': const LayarSuratIzin(),
        'Ubah izin': LayarSuratIzin(edit: izin),
        'Izin': LayarIzinSantri(id: izin),
        'Catat Kembali': const LayarCatatKembali(),
        'Pengajuan': const LayarPengajuanIzin(),
        'Form BAP': const LayarFormBap(),
        'Ubah BAP': LayarFormBap(edit: bap),
        'BAP': LayarBap(id: bap),
        'Histori': const LayarHistori(),
        'Histori santri': LayarHistoriSantri(sid: santri.first),
        'Rekap Izin': const LayarRekapIzin(),
        'Rekap Pelanggaran': const LayarRekapPelanggaran(),
        'Prestasi': const LayarPrestasi(),
        'Cek Kesehatan': const LayarCekSehat(),
        'Isi kesehatan': LayarIsiSehat(sid: santri.first, bulan: '2027-02'),
        'Hari Ini': const LayarHariIni(),
        'Laporan': const LayarLaporan(),
        for (final x in daftarTerbit().take(4)) 'Baca ${x.id}': LayarBacaLaporan(lap: x),
        for (final x in daftarTerbit().skip(1).take(2)) for (var i = 0; i < susunLaporan(x.jenis, x.rg).length; i++) 'Bagian ${x.id} $i': LayarBagianLaporan(lap: x, awal: i),
        'Kinerja': const LayarKinerja(),
        'Rapor': const LayarRapor(),
        for (final s in santri) 'Rapor $s': LayarRaporSantri(sid: s),
        'Kalender': const LayarKalender(),
        'Kurikulum': const LayarKurikulum(),
        'Pantau kurikulum': const LayarKurikulum(pantauSaja: true),
        'Jam Pelajaran': const LayarJamPelajaran(),
        'Jadwal': const LayarJadwal(),
        'Jadwal dilihat': const LayarJadwal(lihatSaja: true),
        'Pengampu': const LayarJadwal(tab: 'pengampu'),
        'Papan': const LayarPapan(),
        for (final j in ['bulanan', 'semester']) 'Papan IT 8 $j': LayarPapanRinci(mapel: 'it', kelas: '8', jenis: j),
        'Rekap Nilai': const LayarRekapNilai(),
        'Ranking': const LayarRanking(),
        'Rekap izin guru': const LayarRekapIzinGuru(),
        'Pengelolaan': const LayarPengelolaan(),
        'Pantau tahfidz': const LayarPengelolaan(pantauSaja: true),
        'Progres': const LayarProgres(),
        'Data awal': const LayarDataAwal(),
        'Target': const LayarTargetHafalan(),
        'Halaqah': const LayarHalaqah(),
        'Ubah halaqah': LayarHalaqahEdit(id: data['halaqahEdit']!.keys.first),
        'Peringkat': const LayarPeringkat(),
        'Tasmi': const LayarPeringkat(tab: 'tasmi'),
        'Di bawah KKM': const LayarBawahKkm(),
        'Pantauan Santri': const LayarPantauan(),
        'Alpa': const LayarAlpa(),
        for (var i = 0; i < 4; i++) 'Yayasan $i': LayarYayasan(menu: i),
        for (final s in santri) 'Santri $s': LayarSantri(sid: s),
      };

  for (final akun in ['yudistira', 'syamsul', 'hidayat', 'kaafi']) {
    testWidgets('semua layar bisa dibuka oleh $akun', (t) async {
      final gagal = <String>[];
      final lama = FlutterError.onError;
      String nama = '';
      FlutterError.onError = (d) => gagal.add('$nama: ${d.exceptionAsString().split('\n').first} ${d.stack.toString().split('\n').where((l) => l.contains('package:muawanahqu')).take(2).join(' | ')} ${d.toString().split('\n').where((l) => l.contains('/lib/')).take(1).join()}');
      for (final h in akun == 'yudistira' ? const [1.0, 1.5] : const [1.0]) {
        masuk(akun);
        for (final e in layar().entries) {
          nama = '${e.key} (huruf $h)';
          await tampil(t, e.value, huruf: h);
          final gulir = find.byType(Scrollable);
          if (gulir.evaluate().isNotEmpty) {
            for (var i = 0; i < 4; i++) {
              await t.drag(find.byType(ListView).first, const Offset(0, -700), warnIfMissed: false);
              await t.pump(const Duration(milliseconds: 60));
            }
          }
          await t.pumpWidget(const SizedBox());
        }
      }
      FlutterError.onError = lama;
      expect(gagal.toSet().take(40).join('\n'), '');
    });
  }

  testWidgets('hak lihat: Mudir hanya rekap, tanpa nama di pelanggaran dan kesehatan', (t) async {
    masuk('syamsul');
    await tampil(t, const LayarRekapPelanggaran());
    expect(find.textContaining('rekap angkanya saja'), findsOneWidget);
    expect(find.text('Poin tertinggi'), findsNothing);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarCekSehat());
    expect(find.textContaining('rekap'), findsWidgets);
    expect(find.text('${data['santriEdit']![santri.first]!['nama']}'), findsNothing);
  });
}
