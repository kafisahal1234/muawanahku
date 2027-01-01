// Membuka semua layar menu dengan data contoh, di ukuran HP kecil dan huruf besar. Tanpa server: yang diperiksa susunan
// layar (tidak ada yang tumpah atau gagal dibuat) untuk beberapa peran.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/layar_biodata_asrama.dart';
import 'package:muawanahqu/layar_ceklis.dart' show LayarRiwayatCeklis;
import 'package:muawanahqu/kinerja.dart';
import 'package:muawanahqu/laporan.dart';
import 'package:muawanahqu/layar_hari_ini.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_kinerja.dart';
import 'package:muawanahqu/layar_kurikulum.dart';
import 'package:muawanahqu/laporan_mapel.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_rapat.dart';
import 'package:muawanahqu/layar_master.dart';
import 'package:muawanahqu/layar_nilai.dart';
import 'package:muawanahqu/layar_pantauan.dart';
import 'package:muawanahqu/layar_pengelolaan.dart';
import 'package:muawanahqu/layar_profil.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_santri.dart';
import 'package:muawanahqu/layar_sehat.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/layar_tahsin.dart';
import 'package:muawanahqu/layar_tahun.dart';
import 'package:muawanahqu/layar_ujian.dart';
import 'package:muawanahqu/layar_wali.dart' show LayarBiodataAnanda;
import 'package:muawanahqu/layar_yayasan.dart';
import 'package:muawanahqu/pantau.dart';
import 'package:muawanahqu/riwayat.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<void> tampil(WidgetTester t, Widget w, {double huruf = 1, Size ukuran = const Size(360, 780)}) async {
  t.view.physicalSize = ukuran;
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(MaterialApp(theme: temaAplikasi(), home: MediaQuery(data: MediaQueryData(size: ukuran, textScaler: TextScaler.linear(huruf), disableAnimations: true), child: w)));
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
    final kosong = {for (final k in ['jadwal', 'silabus', 'libur', 'nilaiTahfidz', 'rencana', 'mutLibur', 'izinAju', 'cekSehat', 'rekapPimpinan', 'prestasi', 'raporCatatan', 'log', 'kinerja', 'kesehatan', 'khidmah', 'ttd', 'akun', 'profil', 'slide', 'alumni', 'arsip', 'infaq', 'infaqTampil', 'tamu', 'ulasan', 'hadir', 'pakai', 'laporIsi', 'story', 'kabarKomen', 'simakRumah']) k: <String, Dok>{}};
    Toko.i.isiUji({
      ...kosong,
      ...data,
      'izinAju': {'a1': {'santri': santri.first, 'jenis': 'Perpulangan', 'status': 'menunggu', 'keluar': '2027-02-12T03:00:00.000Z', 'kembali': '2027-02-14T10:00:00.000Z', 'alasan': 'Acara keluarga', 'ts': 1}},
      'cekSehat': {'${santri.first}_2027-02': {'santri': santri.first, 'bulan': '2027-02', 'tanggal': '2027-02-05', 'bb': 40, 'tb': 150.5, 'tdSis': 125, 'tdDia': 82, 'keluhan': ['pusing']}, '${santri.first}_2027-01': {'santri': santri.first, 'bulan': '2027-01', 'tanggal': '2027-01-05', 'bb': 43, 'tb': 150, 'keluhan': ['pusing']}},
      'slide': {'sl1': {'urut': 1, 'tipe': 'polos', 'judul': 'Penerimaan santri baru', 'aktif': true, 'ts': 1}, 'sl2': {'urut': 2, 'tipe': 'polos', 'judul': 'Milad pondok', 'aktif': false, 'ts': 2}},
      'infaq': {'i1': {'nama': 'Contoh', 'jml': 50000, 'ts': 1802400000000, 'peran': 'tamu', 'status': 'baru', 'hp': '081200000000', 'ket': 'Semoga berkah'}, 'i2': {'nama': '', 'jml': 100000, 'ts': 1802400000000, 'peran': 'wali', 'status': 'masuk'}},
      'tamu': {'u1': {'nama': 'Tamu contoh', 'gol': 'dewasa', 'email': 'tamu@contoh.id', 'ts': 1802400000000, 'terakhir': 1802400000000}},
      'ulasan': {'u1': {'nama': 'Tamu contoh', 'bintang': 5, 'teks': 'Bagus dan mudah dipakai', 'jenis': 'tamu', 'versi': '20.9', 'status': 'tunggu', 'ts': 1802400000000, 'ubah': 1802400000000}},
      'laporIsi': {'komentar_k1__x': {'jenis': 'komentar', 'target': 'k1', 'isi': 'Isi contoh', 'alasan': 'Lainnya', 'oleh': 'yudistira', 'nama': 'Contoh', 'ts': 1802400000000}},
      'pakai': {'yudistira_2027-02': {'pelaku': 'yudistira', 'jenis': 'staff', 'bln': '2027-02', 'ts': 1, 'h': {'10': {'d': 300, 'b': 2}}}},
      'log': {'l1': {'aksi': 'ubah', 'col': 'izin', 'id': 'x', 'ket': 'Surat izin contoh', 'oleh': 'yudistira', 'ts': 1802400000000, 'beda': [{'k': 'alasan', 'a': 'Sakit', 'b': 'Acara keluarga'}], 'nBeda': 1}},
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
        'Rekap Ceklis Musyrif': const LayarRekapCeklis(),
        'Riwayat Ceklis': const LayarRiwayatCeklis(),
        'Biodata Santri': const LayarBiodataAsrama(),
        'Ringkasan ke Wali': const LayarKirimRingkas(),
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
        'Izin & Pelanggaran, izin': const LayarIzinPelanggaran(),
        'Izin & Pelanggaran, pelanggaran': const LayarIzinPelanggaran(tab: 'pelanggaran'),
        'Cek Kesehatan': const LayarCekSehat(),
        'Isi kesehatan': LayarIsiSehat(sid: santri.first, bulan: '2027-02'),
        'Hari Ini': const LayarHariIni(),
        'Laporan': const LayarLaporan(),
        'Rapat': const LayarRapat(),
        for (final x in daftarTerbit().take(4)) 'Laporan ${x.id}': LayarLaporan(jenis: x.jenis, ref: x.rg.dari),
        for (final (m, k) in Data.aktif!.ajar.take(2)) 'Laporan $m $k': LayarLaporanKelas(mapel: m, kelas: k),
        'Kinerja': const LayarKinerja(),
        'Rapor': const LayarRapor(),
        for (final s in santri) 'Rapor $s': LayarRaporSantri(sid: s),
        'Kalender': const LayarKalender(),
        'Kurikulum': const LayarKurikulum(),
        'Pantau kurikulum': const LayarKurikulum(pantauSaja: true),
        'Jam Pelajaran': const LayarJadwal(tab: 'jam'),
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
        'Ubah halaqah': LayarHalaqahEdit(id: '${data['santriEdit']![santri.first]!['halaqah']}'),
        'Peringkat': const LayarPeringkat(),
        'Tasmi': const LayarPeringkat(tab: 'tasmi'),
        'Di bawah KKM': const LayarBawahKkm(),
        'Pantauan Santri': const LayarPantauan(),
        'Alpa': const LayarAlpa(),
        for (var i = 0; i < 4; i++) 'Yayasan $i': LayarYayasan(menu: i),
        for (final s in santri) 'Santri $s': LayarSantri(sid: s),
        'Tim': const LayarTim(),
        'Profil ustadz': const LayarProfilStaf(id: 'yudistira'),
        for (final s in santri) 'Profil $s': LayarProfilSantri(id: s),
        if (Data.aktif!.peran.contains('admin')) ...{
          'Data Master': const LayarMaster(),
          for (final (_, l) in menuMaster()) for (final m in l) for (final (t, f) in m.isi) 'Master $t': f(),
          'Tambah santri': const LayarSantriEdit(),
          'Ubah santri': LayarSantriEdit(id: santri.first),
          'Tambah akun': const LayarAkunEdit(),
          'Ubah akun': const LayarAkunEdit(id: 'yudistira'),
          'Arsip rinci': LayarArsipRinci(sid: santri.first),
        },
      };

  for (final akun in ['yudistira', 'syamsul', 'hidayat', 'kaafi', 'khanza']) {
    testWidgets('semua layar bisa dibuka oleh $akun', (t) async {
      final gagal = <String>[];
      final lama = FlutterError.onError;
      String nama = '';
      FlutterError.onError = (d) => gagal.add('$nama: ${d.exceptionAsString().split('\n').first} ${d.stack.toString().split('\n').where((l) => l.contains('package:muawanahqu')).take(2).join(' | ')} ${d.toString(minLevel: DiagnosticLevel.debug).split('\n').where((l) => l.contains('/lib/') || l.contains('creator:')).take(2).join().trim()}');
      // pengaturan galat bawaan harus kembali walau ada yang gagal; kalau tidak, uji berikutnya ikut macet
      try {
      for (final h in akun == 'yudistira' ? const [1.0, 1.5] : const [1.0]) {
        masuk(akun);
        for (final e in layar().entries) {
          nama = '${e.key} (huruf $h)';
          await tampil(t, e.value, huruf: h);
          final gulir = find.byType(Scrollable);
          if (gulir.evaluate().isNotEmpty) {
            for (var i = 0; i < 4; i++) {
              await t.dragFrom(const Offset(180, 600), const Offset(0, -500));
              await t.pump(const Duration(milliseconds: 60));
            }
          }
          await t.pumpWidget(const SizedBox());
        }
      }
      } catch (e, s) {
        gagal.add('$nama: $e ${s.toString().split('\n').where((l) => l.contains('_test.dart') || l.contains('package:muawanahqu')).take(2).join(' | ')}');
      } finally {
        FlutterError.onError = lama;
      }
      expect(gagal.toSet().take(40).join('\n'), '');
    });
  }

  testWidgets('hak lihat: Mudir hanya rekap, tanpa nama di pelanggaran dan kesehatan', (t) async {
    masuk('syamsul');
    await tampil(t, const LayarRekapPelanggaran(), ukuran: const Size(400, 6000));
    for (var i = 0; i < 6; i++) {
      await t.pump(const Duration(milliseconds: 60));
    }
    expect(find.textContaining('rekap angkanya saja'), findsOneWidget);
    for (final b in L.all('bap')) {
      expect(find.textContaining('${L.santri(b['santri'])?['nama']}'), findsNothing);
    }
    expect(find.text('Poin tertinggi'), findsNothing);
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarCekSehat());
    expect(find.textContaining('rekap'), findsWidgets);
    expect(find.text('${data['santriEdit']![santri.first]!['nama']}'), findsNothing);
  });

  testWidgets('rapat evaluasi: keputusan tersimpan, hanya Mudir dan Wadir', (t) async {
    masuk('syamsul');
    await tampil(t, const LayarRapat(), ukuran: const Size(400, 9000));
    for (var i = 0; i < 12; i++) {
      await t.pump(const Duration(milliseconds: 60));
    }
    expect(find.text('Kemajuan silabus'), findsOneWidget);
    await t.enterText(find.descendant(of: find.byKey(const Key('keputusan-0')), matching: find.byType(TextField)), 'Wali dipanggil bersama musyrif');
    await t.pump();
    await t.tap(find.byKey(const Key('rapat-simpan')));
    await t.pump(const Duration(seconds: 1));
    final x = L.all('rapat').single;
    expect(((x['keputusan'] as List).single as Map)['teks'], 'Wali dipanggil bersama musyrif');
    expect(x['id'], '${x['pondok']}_${L.today().substring(0, 7)}');
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
    masuk('khanza');
    expect(bolehRapat, isFalse);
  });

  testWidgets('biodata santri hanya dibuka musyrif asramanya', (t) async {
    final a = L.daftarAsrama.firstWhere((x) => x['musyrif'] != null), m = '${a['musyrif']}';
    final milik = data['santriEdit']!.entries.where((e) => e.value['asrama'] == a['id']).firstOrNull, lain = data['santriEdit']!.entries.where((e) => e.value['asrama'] != a['id']).firstOrNull;
    masuk(m);
    if (Data.aktif!.peran.contains('admin')) return;
    if (milik != null) {
      await tampil(t, LayarBiodataAnanda(santri: milik.key));
      expect(find.textContaining('bukan anggota'), findsNothing);
      await t.pumpWidget(const SizedBox());
    }
    if (lain != null) {
      await tampil(t, LayarBiodataAnanda(santri: lain.key));
      expect(find.textContaining('bukan anggota asrama Anda'), findsOneWidget);
    }
  });
}
