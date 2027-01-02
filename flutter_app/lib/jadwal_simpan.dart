// Menyimpan jadwal mengajar dan daftar jam, beserta lembar isiannya (src/jadwal.js web v29.7).
import 'dart:convert';

import 'alat_layar.dart';
import 'data.dart';
import 'data_web.dart';
import 'jadwal_inti.dart';
import 'material.dart';
import 'pilih_santri.dart';
import 'tema.dart';

bool get bolehAturJadwal => L.peranSaya.contains('wadir_kurikulum');
Dok? get _setelan => L.kalender['setelan'];
List<Dok> jamHari([String hari = '']) => daftarJam(_setelan, hari);
List<Dok> barisHari(String hari) => barisJam(_setelan, L.jadwalAll, hari);
bool jamKhusus(String hari) => hari.isNotEmpty && hariJamKhusus(_setelan, hari);

List<Dok> bentrok(Map slot, [Object? kecuali, Iterable<Dok>? daftar]) => [for (final j in daftar ?? L.jadwalAll) if (j['id'] != kecuali && tabrak(j, slot)) j];
String namaBentrok(Dok b) => '${L.pendek(b['guru'])}, ${mapelBawaan[b['mapel']] ?? b['mapel']} kelas ${b['kelas']}, ${b['hari']} ${teksJam(b)}';
String teksBentrok(Iterable<Dok> l) => l.map(namaBentrok).toSet().take(4).join('; ');

Dok _bersih(Map j) => {
      for (final k in const ['hari', 'kelas', 'mapel', 'guru', 'mulai', 'selesai']) k: j[k],
      'jam': paruhHari('${j['mulai']}'),
      if ('${j['dari'] ?? ''}'.isNotEmpty) 'dari': j['dari'],
    };
String _ket(Map j) => 'Jadwal ${j['hari']} ${teksJam(j)} kelas ${j['kelas']}';

/// Tanggal terakhir jadwal ini benar-benar berjalan; hari ini ikut bila sudah diabsen. null = belum pernah.
Future<String?> _terakhirJalan(Dok j) async {
  final t = L.today(), hari = '${j['hari']}', id = '${j['id']}', batas = [if ('${j['dari'] ?? ''}'.isNotEmpty) '${j['dari']}', L.st('mulaiPakai'), L.addDays(t, -200)].reduce((a, b) => a.compareTo(b) > 0 ? a : b);
  final sudah = L.namaHari[L.hariDari(t)] == hari && (L.get('absenKelas', '${id}_$t') != null || await Data.adaDiServer('absenKelas', '${id}_$t') || await Data.adaDiServer('absenGuru', '${t}_$id'));
  for (var x = sudah ? t : L.addDays(t, -1); x.compareTo(batas) >= 0; x = L.addDays(x, -1)) {
    if (L.namaHari[L.hariDari(x)] == hari && L.jadwalPada(x).any((y) => y['id'] == id)) return x;
  }
  return null;
}

Future<void> _akhiri(Dok j, String? sampai) => Simpan.tulis('jadwal', '${j['id']}', {..._bersih(j), 'hapus': true, if (sampai != null) 'sampai': sampai}, ket: _ket(j));

/// [cur] = pelajaran yang diubah (null = tambah). Yang sudah pernah berjalan disimpan sebagai jadwal lama dan perubahannya menjadi jadwal
/// baru mulai hari ini (besok bila hari ini sudah diabsen), sehingga rekap dan nilai sebelumnya tidak berubah.
Future<void> simpanJadwal(Dok? cur, Map<String, dynamic> slot) async {
  final t = L.today();
  if (cur == null) return Simpan.baru('jadwal', 'jw', _bersih({...slot, 'dari': t}), ket: _ket(slot), catatBaru: true);
  final baru = _bersih({...cur, ...slot});
  if (jsonEncode(baru) == jsonEncode(_bersih(cur))) return;
  final akhir = await _terakhirJalan(cur);
  if (akhir == null) return Simpan.tulis('jadwal', '${cur['id']}', baru, ket: _ket(baru));
  await Simpan.sekali('jw', {'_kol': 'jadwal', '_asal': cur['id'], ...baru}, (id) async {
    await Simpan.tulis('jadwal', id, {...baru, 'dari': akhir == t ? L.addDays(t, 1) : t}, ket: _ket(baru), catatBaru: true);
    try {
      await _akhiri(cur, akhir);
    } catch (_) {
      await Simpan.buang('jadwal', id).catchError((Object _) {}); // jangan sampai dua-duanya berlaku
      rethrow;
    }
  });
}

Future<void> hapusJadwal(Dok j) async => _akhiri(j, await _terakhirJalan(j));

/// Satu kotak di tabel: pelajaran dan gurunya. Jamnya mengikuti baris tabel; saat mengubah bisa dipindah ke jam lain di hari itu.
Future<void> lembarPelajaran(BuildContext layar, {required String hari, required String kelas, required Dok jam, Dok? cur}) {
  var mapel = '${cur?['mapel'] ?? ''}', guru = '${cur?['guru'] ?? ''}', pakai = jam;
  final brs = barisHari(hari);
  String nama(Dok x) => '${x['nama']}'.isEmpty ? teksJam(x) : '${x['nama']}';
  return lembar<void>(layar, '$hari · ${nama(jam)} · Kelas $kelas', (c, set) {
    final g = guru.isNotEmpty ? guru : (mapel.isEmpty ? '' : '${L.pengampu(mapel, kelas)?['id'] ?? ''}');
    final slot = <String, dynamic>{'hari': hari, 'kelas': kelas, 'mapel': mapel, 'guru': g, 'mulai': pakai['mulai'], 'selesai': pakai['selesai']}, bt = bentrok(slot, cur?['id']);
    Future<void> jalan(Future<void> Function() f, String kabar) async {
      if (await simpan(layar, f, kabar) && c.mounted) Navigator.pop(c);
    }

    return [
      if (cur == null)
        Padding(padding: const EdgeInsets.only(bottom: 12), child: Text('Pukul ${jam['mulai']} sampai ${jam['selesai']}', style: const TextStyle(fontSize: 14, color: Warna.redup)))
      else
        IsianPilihan(label: 'Jam', nilai: teksJam(pakai), isi: [for (final x in brs) (teksJam(x), nama(x), '${x['nama']}'.isEmpty ? '' : teksJam(x))], pilih: (v) => set(() => pakai = brs.firstWhere((x) => teksJam(x) == v))),
      IsianPilihan(label: 'Mata pelajaran', nilai: mapel, isi: [for (final m in mapelBawaan.entries) (m.key, m.value, '')], pilih: (v) => set(() { mapel = v; guru = ''; })),
      IsianPilihan(label: 'Guru', nilai: g, isi: [for (final s in L.daftarStaf) if (s['nonaktif'] != true && L.peran(s).contains('guru_mapel') || s['id'] == g) ('${s['id']}', '${s['nama']}', '')], pilih: (v) => set(() => guru = v)),
      if (bt.isNotEmpty) Perhatian('Bentrok dengan ${teksBentrok(bt)}.'),
      TombolUtama(teks: 'Simpan', ketuk: mapel.isEmpty || g.isEmpty || bt.isNotEmpty ? null : () => jalan(() => simpanJadwal(cur, slot), cur == null ? 'Pelajaran ditambahkan' : 'Jadwal diperbarui')),
      if (cur != null) ...[const SizedBox(height: 8), TombolUtama(teks: 'Kosongkan', garis: true, merah: true, ikon: Icons.close, ketuk: () => jalan(() => hapusJadwal(cur), 'Jadwal dikosongkan'))],
    ];
  });
}

// ---------------- tab Jam: hari "" = jam umum, selain itu jam khusus hari itu ----------------
List<String> _hariKena(String hari) => hari.isNotEmpty ? [hari] : [for (final h in hariKbm) if (!jamKhusus(h)) h];

/// Pelajaran yang jamnya ikut pindah; [ganti] = jam lama → jam baru.
class RencanaJam {
  RencanaJam(String hari, Map<String, Dok> ganti) {
    final kena = _hariKena(hari), semua = L.jadwalAll;
    Dok slot(Dok j) => kena.contains(j['hari']) && ganti.containsKey(teksJam(j)) ? {...j, 'mulai': ganti[teksJam(j)]!['mulai'], 'selesai': ganti[teksJam(j)]!['selesai']} : j;
    final kelak = [for (final j in semua) slot(j)];
    for (final (i, j) in semua.indexed) {
      if (identical(kelak[i], j)) continue;
      pindah.add((j, kelak[i]));
      tabrakan.addAll(bentrok(kelak[i], j['id'], kelak));
    }
  }
  final pindah = <(Dok, Dok)>[];
  final tabrakan = <Dok>[];
}

Future<void> _terapkan(Map<String, dynamic> isi, RencanaJam r, String ket) async {
  await Simpan.tulis('kalender', 'setelan', isi, gabung: true, ket: ket);
  for (final (j, s) in r.pindah) {
    await simpanJadwal(j, {'mulai': s['mulai'], 'selesai': s['selesai']});
  }
}

Map<String, dynamic> _isiSetelan(String hari, List<Dok> l) {
  final x = [for (final j in l) {'mulai': j['mulai'], 'selesai': j['selesai']}];
  return hari.isEmpty ? {'jamKbm': x} : {'jamKbmHari': {hari: x}};
}

/// Jam pelajaran yang belum masuk daftar, misalnya dari impor.
List<Dok> jamBelumMasuk(String hari) => ({for (final h in _hariKena(hari)) for (final x in barisHari(h)) if ('${x['nama']}'.isEmpty) teksJam(x): x}.values.toList())..sort(urutJam);
Future<void> masukkanJam(String hari, List<Dok> l) => Simpan.tulis('kalender', 'setelan', _isiSetelan(hari, [...jamHari(hari), ...l]..sort(urutJam)), gabung: true, ket: 'Daftar jam pelajaran');

/// Kembali ke jam umum: Jam 1 hari itu menjadi Jam 1 umum, dan seterusnya.
RencanaJam rencanaUmum(String hari) {
  final u = jamHari();
  return RencanaJam(hari, {for (final (i, x) in jamHari(hari).indexed) if (i < u.length && teksJam(u[i]) != teksJam(x)) teksJam(x): u[i]});
}

Future<void> kembaliUmum(String hari, RencanaJam r) => _terapkan({'jamKbmHari': {hari: Simpan.hapusKolom}}, r, 'Jam pelajaran $hari');

/// Kotak jam yang membuka pemilih jam; nilai "HH.MM" atau kosong.
class IsianJam extends StatelessWidget {
  const IsianJam({super.key, required this.label, required this.nilai, required this.ubah, this.contoh = 'Pilih jam', this.awal = '07.30'});
  final String label, nilai, contoh, awal; // awal = jam yang ditawarkan saat masih kosong
  final void Function(String) ubah;

  @override
  Widget build(BuildContext context) => TombolIsian(teks: nilai.isEmpty ? contoh : nilai, kosong: nilai.isEmpty, ikon: Icons.schedule, ketuk: () async {
        final a = nilai.isEmpty ? awal : nilai;
        final p = await showTimePicker(context: context, initialTime: TimeOfDay(hour: int.parse(a.substring(0, 2)), minute: int.parse(a.substring(3))), helpText: label, builder: (k, w) => MediaQuery(data: MediaQuery.of(k).copyWith(alwaysUse24HourFormat: true), child: w!));
        if (p != null && context.mounted) ubah('${'${p.hour}'.padLeft(2, '0')}.${'${p.minute}'.padLeft(2, '0')}');
      });
}

class _BarisAtur {
  _BarisAtur(this.asal, this.mulai, this.selesai);
  final String asal;
  String mulai, selesai;
  String get galat => mulai.isEmpty || selesai.isEmpty ? 'Lengkapi jam mulai dan selesai' : selesai.compareTo(mulai) <= 0 ? 'Jam selesai harus sesudah jam mulai' : '';
}

/// Menyusun Jam 1, Jam 2, dan seterusnya sekaligus. Pelajaran yang memakai jam yang diganti ikut pindah; jam yang dihapus tidak
/// menghapus pelajarannya.
Future<void> lembarDaftarJam(BuildContext layar, String hari) {
  final b = [for (final j in jamHari(hari)) _BarisAtur(teksJam(j), '${j['mulai']}', '${j['selesai']}')], kena = _hariKena('');
  return lembar<void>(layar, hari.isEmpty ? 'Atur jam umum' : 'Jam khusus $hari', (c, set) {
    final galat = b.map((r) => r.galat).where((x) => x.isNotEmpty).firstOrNull ?? '', baru = <Dok>[for (final r in b) {'asal': r.asal, 'mulai': r.mulai, 'selesai': r.selesai}]..sort(urutJam);
    final dobel = galat.isEmpty && {for (final x in baru) teksJam(x)}.length < baru.length;
    final r = RencanaJam(hari, {if (galat.isEmpty) for (final x in baru) if (x['asal'] != '' && x['asal'] != teksJam(x)) '${x['asal']}': x});
    Widget jam(int i, bool mulai) {
      final x = b[i];
      return Expanded(
        child: IsianJam(key: Key('jam-${i + 1}-${mulai ? 'mulai' : 'selesai'}'), label: 'Jam ${i + 1} ${mulai ? 'mulai' : 'selesai'}', contoh: mulai ? 'Mulai' : 'Selesai', nilai: mulai ? x.mulai : x.selesai, awal: x.mulai.isEmpty ? '07.30' : x.mulai, ubah: (t) => set(() => mulai ? x.mulai = t : x.selesai = t)),
      );
    }

    return [
      Text(hari.isNotEmpty ? 'Hanya berlaku hari $hari.' : kena.length == hariKbm.length ? 'Berlaku Senin sampai Jumat.' : kena.isNotEmpty ? 'Berlaku hari ${kena.join(', ')}.' : 'Semua hari sudah punya jam khusus.', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
      const SizedBox(height: 10),
      for (final (i, _) in b.indexed)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Row(children: [
              Expanded(child: Text('Jam ${i + 1}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
              IconButton(key: Key('hapus-jam-${i + 1}'), tooltip: 'Hapus Jam ${i + 1}', icon: const Icon(Icons.close, size: 20, color: Warna.redup), onPressed: () => set(() => b.removeAt(i))),
            ]),
            Row(children: [jam(i, true), const SizedBox(width: 8), jam(i, false)]),
          ]),
        ),
      Align(alignment: Alignment.centerLeft, child: TextButton.icon(key: const Key('tambah-jam'), icon: const Icon(Icons.add, size: 20), label: const Text('Tambah jam'), onPressed: () => set(() => b.add(_BarisAtur('', b.isEmpty ? '' : b.last.selesai, ''))))),
      if (dobel || galat.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(dobel ? 'Ada dua jam yang sama persis' : galat, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Warna.lewat))),
      if (r.tabrakan.isNotEmpty) Perhatian('Bentrok dengan ${teksBentrok(r.tabrakan)}.'),
      Catatan('${r.pindah.isEmpty ? 'Pelajaran yang memakai jam yang diganti ikut berubah.' : '${r.pindah.length} pelajaran yang memakai jam ini ikut berubah.'} Jam yang dihapus tidak menghapus pelajarannya.'),
      TombolUtama(
        teks: 'Simpan',
        ketuk: galat.isNotEmpty || dobel || r.tabrakan.isNotEmpty
            ? null
            : () async {
                if (await simpan(layar, () => _terapkan(_isiSetelan(hari, baru), r, hari.isEmpty ? 'Jam pelajaran umum' : 'Jam pelajaran $hari'), r.pindah.isEmpty ? 'Jam pelajaran disimpan' : 'Jam disimpan, ${r.pindah.length} pelajaran mengikuti') && c.mounted) Navigator.pop(c);
              },
      ),
    ];
  });
}
