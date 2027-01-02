// Asisten AI: mati sebelum didaftarkan, alat membaca data menurut hak akun, dan percakapan mengalir. Server Gemini diganti tiruan.
import 'dart:convert';
import 'dart:io';

import 'package:firebase_ai/firebase_ai.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/ai.dart';
import 'package:muawanahqu/ai_alat.dart';
import 'package:muawanahqu/ai_konteks.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_asisten.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/obrolan.dart';
import 'package:muawanahqu/pendaftaran.dart';
import 'package:muawanahqu/simpanan.dart';
import 'package:muawanahqu/teks_ai.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

GenerateContentResponse _r(List<Part> p) => GenerateContentResponse([Candidate(Content.model(p), null, null, null, null)], null);

void main() {
  final d = <String, Map<String, Dok>>{};
  Pengguna akun(String id, {List<String>? peran}) {
    final s = d['staffEdit']![id] ?? const <String, dynamic>{}, r = peran ?? [for (final x in s['roles'] as List) '$x'];
    return Data.aktif = Pengguna(id: id, wali: false, nama: '${s['nama'] ?? 'Contoh'}', keterangan: '', menu: menuStaf(r, true), tab: const ['Beranda', 'Akun'], peran: r, ajar: [for (final a in (s['ajar'] as List?) ?? const []) ('${(a as List)[0]}', '${a[1]}')]);
  }

  String punya(String peran) => d['staffEdit']!.entries.firstWhere((e) => (e.value['roles'] as List).contains(peran)).key;

  setUpAll(() {
    final j = jsonDecode(File(Platform.environment['ISI'] ?? '../test/contoh/seed.json').readAsStringSync()) as Map<String, dynamic>;
    for (final e in j.entries) {
      if (e.value is Map) d[e.key] = {for (final x in (e.value as Map).entries) if (x.value is Map) '${x.key}': (x.value as Map).cast<String, dynamic>()};
    }
  });

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Pendaftaran.uji = (appIdAndroid: 'a', appIdIos: 'i', kunciAndroid: 'k', kunciIos: 'k', googleServer: '', googleIos: '', pushIos: false, ai: true);
    final kol = <String>{};
    for (final r in namaPeran.keys) {
      akun('syamsul', peran: [r]);
      kol.addAll(kolAlat());
    }
    Toko.i.isiUji({for (final k in {...kol, 'log', 'umpanAI', 'aiJatah'}) k: {...?d[k]}});
    Ai.ulangUji();
    Obrolan.i.ulangUji();
    for (final k in [Obrolan.kunci, for (final x in d['staffEdit']!.keys) 'mk_ai_jatah_$x']) {
      await Hp.tulis(k, null);
    }
  });
  tearDown(() {
    Pendaftaran.uji = null;
    Data.aktif = null;
    Ai.ulangUji();
  });

  test('belum didaftarkan: tidak ada menunya; wali tidak pernah', () {
    akun(punya('mudir'));
    expect((Ai.ada, menuStaf(['mudir'], false).any((m) => m.label == 'Asisten AI')), (true, true));
    Pendaftaran.uji = null;
    expect((Ai.ada, menuStaf(['mudir'], false).any((m) => m.label == 'Asisten AI')), (false, false));
    expect(menuWali().any((m) => m.label == 'Asisten AI'), isFalse);
  });

  test('semua alat berjalan untuk tiap peran, hasilnya JSON yang ringkas', () async {
    for (final p in ['mudir', 'admin', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'guru_tahfidz', 'guru_mapel', 'musyrif']) {
      final id = d['staffEdit']!.entries.firstWhere((e) => (e.value['roles'] as List?)?.contains(p) ?? false).key;
      akun(id, peran: [p]);
      final s = (L.lingkup().isEmpty ? L.daftarSantri : L.lingkup()).first['nama'];
      for (final (n, _, _, isian) in alatSaya()) {
        final arg = <String, dynamic>{if (isian.containsKey('!santri')) 'santri': s, if (n == 'peringkat') 'ukuran': 'ziyadah', if (n == 'evaluasi') 'bidang': 'tahfidz', 'periode': 'semester'};
        final h = await jalankanAlat(n, arg);
        expect('${h['galat'] ?? ''}', isNot(contains('belum bisa dibaca')), reason: '$p $n');
        expect(jsonEncode(h).length, lessThan(16000), reason: '$p $n');
      }
      for (final b in ['mutabaah', 'kesantrian', 'kbm', 'kinerja_guru']) {
        expect((await jalankanAlat('evaluasi', {'bidang': b}))['galat'], isNull, reason: '$p $b');
      }
    }
  });

  test('hak akses: Yayasan tanpa nama, guru hanya santrinya, BAP dan biodata terbatas', () async {
    final santri = d['santriEdit']!.values.firstWhere((s) => s['hapus'] != true)['nama'];
    akun(punya('mudir'), peran: ['yayasan']);
    expect((await jalankanAlat('cari_data', {}))['galat'], contains('Yayasan'));
    expect(alatSaya().map((x) => x.$1), isNot(contains('rincian_santri')));
    final teks = jsonEncode([await jalankanAlat('ringkasan_pondok', {}), await jalankanAlat('struktur_pondok', {}), await jalankanAlat('jadwal', {})]);
    for (final x in [...L.daftarSantri, ...L.daftarStaf.where((g) => g['id'] != 'admin')]) {
      expect(teks, isNot(contains('"${x['nama']}"')));
    }

    akun('ugi', peran: ['guru_tahfidz']);
    final boleh = {for (final s in L.lingkup()) s['nama']}, semua = (await jalankanAlat('cari_data', {'maks': 200}))['santri'] as List;
    expect([for (final s in semua) if (s is Map && s['nama'] != null && !boleh.contains(s['nama'])) s['nama']], isEmpty);
    final luar = L.daftarSantri.where((s) => !boleh.contains(s['nama'])).first;
    expect((await jalankanAlat('rincian_santri', {'santri': luar['nama']}))['galat'], contains('tidak ditemukan'));
    expect((await jalankanAlat('izin_pelanggaran', {}))['pelanggaran'], isA<String>());
    expect((await jalankanAlat('riwayat_perubahan', {}))['galat'], contains('pimpinan'));

    akun(punya('mudir'), peran: ['mudir']); // Mudir hanya rekapan: rincian BAP dipegang Wadir
    expect((await jalankanAlat('izin_pelanggaran', {}))['pelanggaran'], isA<String>());
    expect(jsonEncode(await jalankanAlat('rincian_santri', {'santri': santri})), isNot(contains('total_poin')));
  });

  test('bekal: ada pengingat agama, menu akun, tanpa data santri', () {
    akun(punya('mudir'));
    final s = sistemAi();
    expect(s, allOf(contains('Bukan fatwa'), contains('Menu akun ini'), contains('KETERANGAN AKUN')));
    for (final x in L.daftarSantri) {
      expect(s, isNot(contains('${x['nama']}')));
    }
    expect(s, isNot(contains(r'${')));
  });

  test('mesin: alat dipanggil lalu dijawab, model penuh dilewati, tanda model dikembalikan', () async {
    akun(punya('mudir'));
    final model = <String>[], isiTerakhir = <Content>[];
    const panggil = FunctionCall.forTest('ringkasan_pondok', {}, id: 'x1', thoughtSignature: 'tanda');
    Ai.alirUji = (m, s, isi, {required alat, required bolehAlat, pikir}) async* {
      model.add(m);
      if (m == modelAi.first) throw ServerException('429 RESOURCE_EXHAUSTED retry in 30s');
      if (isi.length == 1) {
        yield _r([panggil]);
      } else {
        isiTerakhir.addAll(isi);
        yield _r([TextPart('Santri ada ')]);
        yield _r([TextPart('**banyak**.')]);
      }
    };
    final alir = <String>[], tahap = <String>[];
    Future<String> tanya() => Ai.tanya(sistem: 's', riwayat: const [], soal: 'berapa santri?', teks: alir.add, tahap: tahap.add, henti: () => false);
    expect(await tanya(), 'Santri ada **banyak**.');
    expect(alir, ['Santri ada ', 'Santri ada **banyak**.']);
    expect(tahap.first, 'Menghitung ringkasan pondok…');
    expect([for (final c in isiTerakhir) c.role], ['user', 'model', 'function']);
    expect(identical(isiTerakhir[1].parts.first, panggil), isTrue);
    expect('${(isiTerakhir[2].parts.first as FunctionResponse).response['hasil']}', contains('jumlah_santri'));
    expect(model, [modelAi[0], modelAi[1], modelAi[1]]);
    isiTerakhir.clear();
    await tanya();
    expect(model.skip(3), everyElement(modelAi[1])); // yang penuh tidak dicoba lagi
  });

  test('mesin: alat yang diminta terus dihentikan sesudah empat putaran', () async {
    akun(punya('mudir'));
    var n = 0;
    Ai.alirUji = (m, s, isi, {required alat, required bolehAlat, pikir}) async* {
      n++;
      yield _r([bolehAlat ? const FunctionCall('struktur_pondok', {}) : const TextPart('Selesai.')]);
    };
    expect(await Ai.tanya(sistem: '', riwayat: const [], soal: 'x', teks: (_) {}, tahap: (_) {}, henti: () => false), 'Selesai.');
    expect(n, 5);
  });

  test('riwayat di HP: tersimpan per akun, tetapi yang memuat pelanggaran atau biodata tidak', () async {
    final a = punya('mudir');
    akun(a);
    final o = Obrolan.i..muat();
    var pilih = "struktur_pondok";
    Ai.alirUji = (m, s, isi, {required alat, required bolehAlat, pikir}) async* {
      yield _r([isi.last.role == 'function' || !alat ? const TextPart("Jawaban") : FunctionCall(pilih, {'santri': L.daftarSantri.first['nama']})]);
    };
    await o.tanya('Berapa kelas di pondok?');
    expect((o.pesan.length, o.pesan.last.teks, Ai.sisa), (2, 'Jawaban', jatahAi - 1));
    expect(Hp.teks(Obrolan.kunci), contains('Berapa kelas'));
    o.baru();
    pilih = "biodata_santri";
    await o.tanya('Siapa ayah santri ini?');
    expect(o.riwayat.length, 2);
    expect(Hp.teks(Obrolan.kunci), allOf(contains('Berapa kelas'), isNot(contains('Siapa ayah'))));
    akun(d['staffEdit']!.keys.firstWhere((x) => x != a), peran: ['musyrif']);
    o.muat();
    expect([...o.pesan, ...o.riwayat], isEmpty);
    Simpanan.folderUji = Directory.systemTemp.createTempSync('ai');
    await Data.keluar();
    Simpanan.folderUji = null;
    expect(Hp.teks(Obrolan.kunci), isNull);
  });

  test('tulisan AI: tabel, butir, tebal, dan salinan polos', () {
    const t = '## Ringkas\n**Tiga** hal:\n- satu\n  - dalam\n2. dua\n| Nama | Juz |\n|---|:-:|\n| A | 1 |\n| B |\n---\n_Bukan fatwa._ snake_case_x';
    final b = blokAi(t);
    expect([for (final x in b) x.jenis], ['judul', 'teks', 'butir', 'butir', 'nomor', 'tabel', 'garis', 'teks']);
    expect(b[3].dalam, isTrue);
    expect(b[5].tabel, [['Nama', 'Juz'], ['A', '1'], ['B', '']]);
    expect(teksPolosAi(t), allOf(contains('Tiga hal:'), contains('• satu'), contains('Nama · Juz'), contains('Bukan fatwa. snake_case_x'), isNot(contains('**'))));
  });

  testWidgets('layar: saran diketuk, dijawab, dinilai; jatah habis terkunci', (t) async {
    akun(punya('mudir'));
    Ai.alirUji = (m, s, isi, {required alat, required bolehAlat, pikir}) async* {
      yield _r([const TextPart('Jawaban **tebal**\n| Nama | Juz |\n|---|---|\n| Santri | 3 |')]);
    };
    await tampil(t, const LayarAsisten());
    await jalan(t);
    expect(find.textContaining('Ada yang bisa dibantu'), findsOneWidget);
    await t.tap(find.byKey(const Key('saran-0')));
    await jalan(t);
    expect(find.textContaining('tebal', findRichText: true), findsWidgets);
    expect(find.textContaining('Sisa ${jatahAi - 1} dari'), findsOneWidget);
    for (var i = 0; i < 5 && Obrolan.i.sibuk; i++) {
      // jawaban tiruan selesai lewat waktu sungguhan
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
      await jalan(t);
    }
    await t.ensureVisible(find.byTooltip('Jawaban membantu'));
    await jalan(t);
    await t.tap(find.byTooltip('Jawaban membantu'));
    await jalan(t);
    expect(find.textContaining('Terima kasih'), findsOneWidget);
    expect(L.all('umpanAI').single['nilai'], 'naik');
    await t.runAsync(() => Hp.tulis('mk_ai_jatah_${Data.aktif!.id}', {'t': Ai.hariJatah(), 'n': jatahAi}));
    Obrolan.i.baru();
    await jalan(t);
    expect(find.textContaining('Jatah hari ini habis'), findsWidgets);
    await t.tap(find.byKey(const Key('saran-0')));
    await jalan(t);
    expect(Obrolan.i.pesan, isEmpty);
    await t.pump(const Duration(seconds: 6));
  });
}
