// Akhir tahun (Admin): kenaikan kelas, tutup tahun pelajaran, arsip santri, dan mengeluarkan santri
// (src/naik_kelas.js, src/arsip.js). Tidak ada catatan yang dihapus: setoran, absen, dan nilai tetap di tempatnya.
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_kalender.dart';
import 'layar_kurikulum.dart' show kelasSemua, tingkatKelas;
import 'layar_profil.dart' show KotakCari;
import 'layar_rapor.dart';
import 'material.dart';
import 'pilih_santri.dart' show IsianPilihan;
import 'tema.dart';
import 'waktu.dart';
import 'unduh.dart';

const _kolArsip = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'target', 'tahsin', 'tahsinAwal', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izin', 'bap', 'nilaiMapel', 'nilaiTahfidz', 'raporCatatan', 'prestasi', 'alumni'];
const namaKeluar = {'lulus': 'Lulus', 'pindah': 'Pindah', 'berhenti': 'Berhenti', 'salah': 'Salah input'};
const _lulus = 'lulus', _hariBatal = 30;
const _sem = [('g', 'Ganjil', 'ganjilMulai', 'ganjilSelesai'), ('n', 'Genap', 'genapMulai', 'genapSelesai')];

String tahunIni() => L.st('ganjilMulai').substring(0, 4);
String namaTahun(String th) => '$th/${int.parse(th) + 1}';
String idArsip(String th, Object? sid) => '${th}__$sid';
Map<String, dynamic> _tercatat() => ((L.get('kalender', 'setelan')?['arsip'] as Map?) ?? const {}).cast<String, dynamic>();
bool sudahDiarsip() => _tercatat()[tahunIni()] != null;
String _hari(num ts) => ymd(DateTime.fromMillisecondsSinceEpoch(ts.toInt(), isUtc: true).add(const Duration(hours: 7)));
bool get _admin => L.peranSaya.contains('admin');
bool get bolehBacaArsip => L.peranSaya.any(const ['admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains);
Set<String> _pondokKu() {
  final r = L.peranSaya, a = Data.aktif!;
  if (r.any(const ['admin', 'wadir_tahfidz', 'wadir_kurikulum'].contains)) return const {'29', '21'};
  return {...?L.mudirPondok(r, a.mudirPondok), if (r.contains('wadir_kesantrian') && a.pondok != null) a.pondok!};
}

bool _naikTahunIni(Dok? d) => (d?['naik'] as Map?)?['ts'] is num && _hari((d!['naik'] as Map)['ts'] as num).compareTo(L.st('genapMulai')) >= 0;
String _hasilNaik(Dok? d) => !_naikTahunIni(d) ? '' : d!['hapus'] == true ? 'Lulus' : d['kelas'] == (d['naik'] as Map)['kelas'] ? 'Tetap di kelas ${d['kelas']}' : 'Naik ke kelas ${d['kelas']}';

/// Santri tahun ini dengan kelas sebelum naik, termasuk yang sudah lulus lewat kenaikan kelas.
List<Dok> _peserta() => [
      for (final d in L.all('santriEdit'))
        if (d['hapus'] != true || (d['keluar'] == null && _naikTahunIni(d))) _sebelumNaik(d)
    ];
Dok _sebelumNaik(Dok d) => _naikTahunIni(d) ? {...d, for (final k in const ['kelas', 'asrama', 'halaqah']) k: (d['naik'] as Map)[k]} : d;

int? _rata(Iterable<num?> l) {
  final v = l.whereType<num>().toList();
  return v.isEmpty ? null : (v.reduce((a, b) => a + b) / v.length).round();
}

Map<String, dynamic> _semester(Dok s, String selesai) => L.denganSemester(selesai, () {
      final id = s['id'], rg = L.periodeRange('semester'), rh = L.rentangHitung(rg), uj = L.get('nilaiTahfidz', '$id${L.akhiranSemester()}'), c = L.capaianJuz(s), m = L.mutPersen(s, rg), iz = L.izinDalam(id, rg);
      final bap = [for (final b in L.all('bap')) if (b['santri'] == id && L.dalam(b['tanggal'], rh)) b];
      final mapel = [for (final x in L.mapelKelas('${s['kelas']}')) {'m': mapelBawaan[x] ?? x, 'n': L.nilaiAkhir(id, x)?.akhir?.round()}];
      Iterable<num?> nilai(String k) => ((uj?[k] as Map?) ?? const {}).values.map(angka);
      String cat(String j) {
        final t = '${L.get('raporCatatan', '${id}_$j${L.akhiranSemester()}')?['teks'] ?? ''}';
        return t.length > 600 ? t.substring(0, 600) : t;
      }

      return {
        'baru': double.parse(c.juz.toStringAsFixed(2)), 'target': c.target, 'mapel': mapel, 'rata': _rata([for (final x in mapel) x['n'] as num?]), 'ujMid': _rata(nilai('mid')), 'ujSmt': _rata(nilai('smt')),
        'hq': L.kehadiranHalaqah(id, rg).pct, 'kls': L.kehadiranKelas(id, null, rg).pct, 'ibadah': m.ibadah, 'adab': m.adab, 'izin': iz.n, 'telat': iz.telat, 'bap': bap.length, 'poin': bap.fold<num>(0, (n, b) => n + (angka(b['poin']) ?? 0)), 'catMid': cat('mid'), 'catSmt': cat('smt'),
      };
    });

/// Ringkasan satu santri selama tahun pelajaran ini (dibekukan di mk_arsip).
Map<String, dynamic> susunArsip(Dok s0, [String hasil = '']) => L.intip(s0, () {
      final s = L.santri(s0['id'])!, th = tahunIni(), a = L.asrama(s['asrama']), hq = L.halaqah(s['halaqah']), h = L.hafal(s), t = L.today();
      String isi(Object? v) => '${v ?? ''}';
      final prestasi = [for (final p in L.all('prestasi')) if (p['santri'] == s['id'] && '${p['tanggal']}'.compareTo(L.st('ganjilMulai')) >= 0) p]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
      return {
        'th': th, 'tp': namaTahun(th), 'santri': s['id'], 'nama': s['nama'], 'panggilan': isi(s['panggilan']), 'nis': isi(s['nis']), 'lahir': isi(s['lahir']), 'ayah': isi(s['ayah']), 'kelas': isi(s['kelas']), 'pondok': L.pondokSantriDok(s),
        'asrama': isi(a?['nama']), 'waliAsrama': isi(L.staf(a?['musyrif'])?['nama']), 'halaqah': isi(hq?['nama']), 'guru': isi(L.staf(hq?['guru'])?['nama']),
        'hafalan': h.jumlah, 'juz': [...h.selesai], 'jumlah': double.parse(L.juzPosisi(h).toStringAsFixed(2)), 'tasmi': h.selesai.where((j) => !h.belumTasmi.contains(j)).length,
        'sem': {for (final (k, _, m, b) in _sem) if (t.compareTo(L.st(m)) >= 0) k: _semester(s, L.st(b))},
        'prestasi': [for (final p in prestasi.take(12)) {'t': p['tanggal'], 'l': isi(p['lomba']), 'c': isi(p['capaian']), 'k': isi(p['tingkat'])}],
        'hasil': hasil, 'ts': DateTime.now().millisecondsSinceEpoch, 'oleh': Data.aktif!.id,
      };
    });

Future<void> _catatHasil(Object? sid, String hasil) async {
  final id = idArsip(tahunIni(), sid);
  if (sudahDiarsip() && await Data.satu('arsip', id) != null) await Simpan.tulis('arsip', id, {'hasil': hasil}, gabung: true);
}

class _Jalan extends StatelessWidget {
  const _Jalan(this.n, this.m);
  final int n, m;

  @override
  Widget build(BuildContext context) => Kartu(anak: [
        Text(m == 0 ? 'Menyiapkan catatan…' : '$n dari $m santri', style: const TextStyle(fontWeight: FontWeight.w700)),
        const SizedBox(height: 10),
        LinearProgressIndicator(value: m == 0 ? null : n / m, minHeight: 8, borderRadius: BorderRadius.circular(6)),
        const SizedBox(height: 8),
        const Text('Sedang menyimpan, jangan tutup aplikasi.', style: TextStyle(fontSize: 13, color: Warna.redup)),
      ]);
}

const _khususAdmin = [Keadaan('Halaman ini hanya untuk Admin.', ikon: Icons.lock_outline)];

// ================= KENAIKAN KELAS =================
typedef Rencana2 = ({String kelas, String asrama, String halaqah, List<String> kurang});

/// Usulan awal hanya yang pasti: kelas 7 ke 8, kelas 9 lulus. Kelas 9A/9B dan asrama Pondok 21 dipilih Admin.
Rencana2 rencanaNaik(Dok s, Map<String, String>? pilih) {
  final tk = tingkatKelas(s['kelas']), kelas = pilih?['kelas'] ?? (tk == '7' ? '8' : tk == '8' ? '' : tk == '9' ? _lulus : '${s['kelas']}');
  final asrama = pilih?['asrama'] ?? '${s['asrama'] ?? ''}', halaqah = pilih?['halaqah'] ?? '${s['halaqah'] ?? ''}';
  if (kelas == _lulus) return (kelas: kelas, asrama: asrama, halaqah: halaqah, kurang: const []);
  return (kelas: kelas, asrama: asrama, halaqah: halaqah, kurang: [
    if (kelas.isEmpty) 'kelas',
    if ((kelas.isNotEmpty ? (L.asrama(asrama)?['pondok']) != pondokKelas(kelas) : (pilih?['asrama']) == null)) 'asrama',
    if (L.halaqah(halaqah) == null) 'halaqah',
  ]);
}

class LayarNaikKelas extends StatefulWidget {
  const LayarNaikKelas({super.key});

  @override
  State<LayarNaikKelas> createState() => _LayarNaikKelasState();
}

class _LayarNaikKelasState extends State<LayarNaikKelas> {
  static const _kunci = 'mq:naik-kelas';
  Map<String, Map<String, String>> pilih = {};
  final cek = <String>{};
  String tab = '7';
  (int, int)? proses;

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance().then((p) {
      final t = p.getString(_kunci);
      if (t == null || !mounted) return;
      setState(() => pilih = {for (final e in (jsonDecode(t) as Map).entries) '${e.key}': (e.value as Map).map((k, v) => MapEntry('$k', '$v'))});
    }).catchError((_) {});
  }

  Future<void> _ingat(Map<String, Map<String, String>> o) async {
    setState(() => pilih = o);
    final p = await SharedPreferences.getInstance();
    o.isEmpty ? await p.remove(_kunci) : await p.setString(_kunci, jsonEncode(o));
  }

  Rencana2 _r(Dok s) => rencanaNaik(s, pilih[s['id']]);
  String _nm(String k) => k == _lulus ? 'Lulus' : 'Kelas $k';

  /// Kenaikan terakhir yang masih bisa dibatalkan.
  ({int ts, List<Dok> l})? get _terakhir {
    final l = [for (final d in L.all('santriEdit')) if ((d['naik'] as Map?)?['ts'] is num) d];
    if (l.isEmpty) return null;
    int t(Dok d) => ((d['naik'] as Map)['ts'] as num).toInt();
    final ts = l.map(t).reduce((a, b) => a > b ? a : b);
    return L.kini() - ts > _hariBatal * 864e5 ? null : (ts: ts, l: [for (final d in l) if (t(d) == ts) d]);
  }

  Future<void> _jalankan(List<Dok> semua) async {
    final ts = L.kini(), lulus = _hari(ts).substring(0, 4);
    var gagal = 0;
    setState(() => proses = (0, semua.length));
    for (final (i, s) in semua.indexed) {
      final r = _r(s), id = '${s['id']}', naik = {'ts': ts, 'kelas': s['kelas'] ?? '', 'asrama': s['asrama'] ?? '', 'halaqah': s['halaqah'] ?? ''};
      try {
        if (r.kelas == _lulus) {
          await Simpan.tulis('alumni', 'al_$id', {'nama': s['nama'], 'nis': s['nis'] ?? '', 'lulus': lulus, 'kelas': s['kelas'], 'hafalan': L.hafal(s).jumlah, 'lanjut': '', 'kota': '', 'hp': '', 'catatan': '', 'santri': id, 'naik': ts, 'ts': ts});
          await Simpan.tulis('santriEdit', id, {'hapus': true, 'naik': naik}, gabung: true);
          await Simpan.selaraskanSantri(id, kunciLama: kunciWali(s), kunciBaru: const []);
        } else {
          final baru = {'kelas': r.kelas, 'asrama': r.asrama, 'halaqah': r.halaqah, 'naik': naik};
          await Simpan.tulis('santriEdit', id, baru, gabung: true);
          await Simpan.selaraskanSantri(id, kunciLama: kunciWali(s), kunciBaru: kunciWali(s), ringkas: ringkasSantri({...s, ...baru}));
        }
        await _catatHasil(id, r.kelas == _lulus ? 'Lulus' : r.kelas == s['kelas'] ? 'Tetap di kelas ${r.kelas}' : 'Naik ke kelas ${r.kelas}');
      } catch (e) {
        debugPrint('naik $id: $e');
        gagal++;
      }
      if (!mounted) return;
      setState(() => proses = (i + 1, semua.length));
    }
    await simpan(context, () => Simpan.catat('ubah', 'santriEdit', 'naik-kelas', 'Kenaikan kelas dijalankan untuk ${semua.length - gagal} santri'));
    if (!mounted) return;
    setState(() => proses = null);
    if (gagal > 0) return pesan(context, '$gagal santri belum tersimpan. Batalkan lalu jalankan lagi.');
    await _ingat({});
    if (mounted) pesan(context, 'Kenaikan kelas selesai');
  }

  Future<void> _batalkan(({int ts, List<Dok> l}) x) async {
    var gagal = 0;
    setState(() => proses = (0, x.l.length));
    for (final (i, d) in x.l.indexed) {
      final id = '${d['id']}', n = d['naik'] as Map, semula = {'kelas': n['kelas'], 'asrama': n['asrama'], 'halaqah': n['halaqah']};
      try {
        await Simpan.tulis('santriEdit', id, {...semula, 'naik': Simpan.hapusKolom, 'hapus': Simpan.hapusKolom}, gabung: true);
        final s = {...d, ...semula};
        await Simpan.selaraskanSantri(id, kunciLama: const [], kunciBaru: kunciWali(s), ringkas: ringkasSantri(s));
        if (d['hapus'] == true && L.get('alumni', 'al_$id')?['naik'] == x.ts) await Simpan.buang('alumni', 'al_$id');
        await _catatHasil(id, '');
      } catch (e) {
        debugPrint('batal naik $id: $e');
        gagal++;
      }
      if (!mounted) return;
      setState(() => proses = (i + 1, x.l.length));
    }
    await simpan(context, () => Simpan.catat('ubah', 'santriEdit', 'naik-kelas', 'Kenaikan kelas dibatalkan untuk ${x.l.length - gagal} santri'));
    if (!mounted) return;
    setState(() => proses = null);
    pesan(context, gagal > 0 ? '$gagal santri belum kembali. Tekan Batalkan sekali lagi.' : 'Semua santri kembali ke kelas sebelumnya');
  }

  Future<void> _atur(List<Dok> l) {
    final satu = l.length == 1, tk = tingkatKelas(l.first['kelas']);
    String sama(String Function(Rencana2) f) => l.every((s) => f(_r(s)) == f(_r(l.first))) ? f(_r(l.first)) : '';
    var kelas = sama((r) => r.kelas), asrama = sama((r) => r.asrama), halaqah = sama((r) => r.halaqah);
    final opsi = [for (final k in kelasSemua) if (tingkatKelas(k) == tk || int.parse(tingkatKelas(k)) == int.parse(tk) + 1) k, if (tk == '9') _lulus];
    return lembar<void>(context, satu ? '${l.first['nama']}' : 'Atur ${l.length} santri', (c, set) {
      final asr = kelas.isEmpty || kelas == _lulus ? const <Dok>[] : [for (final a in L.daftarAsrama) if (a['pondok'] == pondokKelas(kelas)) a], sah = asr.any((a) => a['id'] == asrama) ? asrama : '';
      return [
        const Text('Tahun depan', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        PilihPil<String>(isi: [for (final k in opsi) (k, k == _lulus ? 'Lulus' : tingkatKelas(k) == tk ? 'Tetap di $k' : 'Kelas $k')], nilai: kelas, pilih: (v) => set(() => kelas = v)),
        const SizedBox(height: 12),
        if (asr.isNotEmpty) ...[
          IsianPilihan(label: 'Asrama (Pondok ${pondokKelas(kelas)})', nilai: sah, contoh: satu ? 'Pilih asrama' : 'Tidak diubah', isi: [for (final a in asr) ('${a['id']}', '${a['nama']}', L.pendek(a['musyrif']))], pilih: (v) => set(() => asrama = v)),
          IsianPilihan(label: 'Halaqah', nilai: halaqah, contoh: satu ? 'Pilih halaqah' : 'Tidak diubah', isi: [for (final h in L.daftarHalaqah) ('${h['id']}', '${h['nama']}', '${L.staf(h['guru'])?['nama'] ?? ''}')], pilih: (v) => set(() => halaqah = v)),
        ],
        TombolUtama(
          teks: 'Simpan pilihan',
          ketuk: () async {
            if (kelas.isEmpty) return pesan(context, 'Pilih kelasnya dulu.');
            final ubah = {'kelas': kelas, if (kelas != _lulus && sah.isNotEmpty) 'asrama': sah, if (kelas != _lulus && halaqah.isNotEmpty) 'halaqah': halaqah};
            Navigator.pop(c);
            cek.clear();
            await _ingat({...pilih, for (final s in l) '${s['id']}': {...?pilih[s['id']], ...ubah}});
          },
        ),
      ];
    });
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kenaikan Kelas',
        bantuan: 'naikKelas',
        kol: _kolArsip,
        bawah: () => !_admin || proses != null || _terakhir != null ? null : DeretPilih<String>(diKepala: true, tetap: true, isi: const [('7', 'Kelas 7'), ('8', 'Kelas 8'), ('9', 'Kelas 9')], nilai: tab, pilih: (v) => setState(() { tab = v; cek.clear(); })),
        isi: (context) {
          if (!_admin) return _khususAdmin;
          if (proses case final (int, int) p) return [_Jalan(p.$1, p.$2)];
          final lalu = _terakhir, dini = L.today().compareTo(L.st('genapSelesai')) < 0;
          if (lalu != null) {
            return [
              Kartu(judul: 'Kenaikan kelas ${L.fmtTgl(_hari(lalu.ts), false)}', anak: [
                Text('${lalu.l.length} santri sudah dipindah. Bisa dibatalkan sampai ${L.fmtTgl(L.addDays(_hari(lalu.ts), _hariBatal), false)}.', style: const TextStyle(color: Warna.redup)),
                const SizedBox(height: 12),
                TombolUtama(
                  teks: 'Batalkan',
                  ikon: Icons.undo,
                  garis: true,
                  merah: true,
                  ketuk: () async {
                    if (await tanya(context, 'Batalkan kenaikan kelas?', '${lalu.l.length} santri kembali ke kelas, asrama, dan halaqah sebelumnya. Yang sudah lulus aktif lagi dan dihapus dari Data Alumni.', 'Batalkan kenaikan')) await _batalkan(lalu);
                  },
                ),
              ]),
            ];
          }
          final semua = L.daftarSantri, isi = [for (final s in semua) if (tingkatKelas(s['kelas']) == tab) s]..sort((a, b) => a['kelas'] != b['kelas'] ? '${a['kelas']}'.compareTo('${b['kelas']}') : '${a['nama']}'.compareTo('${b['nama']}'));
          final belum = semua.where((s) => _r(s).kurang.isNotEmpty).length, tj = <String, int>{};
          for (final s in semua) {
            final r = _r(s);
            if (r.kurang.isEmpty) tj.update(r.kelas == _lulus ? 'Lulus, masuk Data Alumni' : '${_nm('${s['kelas']}')} ke ${_nm(r.kelas)}', (n) => n + 1, ifAbsent: () => 1);
          }
          return [
            if (dini) Perhatian('Semester genap baru selesai ${L.fmtTgl(L.st('genapSelesai'), false)}. Pilihannya boleh disiapkan dulu, tetapi jalankan setelah rapor genap dicetak, karena rapor menulis kelas terbaru santri.'),
            if (!dini && !sudahDiarsip()) const Perhatian('Arsip tahun ini belum disimpan. Simpan dulu di Tutup Tahun.'),
            Kartu(anak: [
              Row(children: [
                Checkbox(value: cek.isEmpty ? false : cek.length == isi.length ? true : null, tristate: true, onChanged: (_) => setState(() => cek.length == isi.length ? cek.clear() : cek.addAll([for (final s in isi) '${s['id']}']))),
                Expanded(child: Text(cek.isEmpty ? 'Pilih semua' : '${cek.length} dipilih', style: const TextStyle(fontWeight: FontWeight.w600))),
                FilledButton.tonal(onPressed: cek.isEmpty ? null : () => _atur([for (final s in isi) if (cek.contains(s['id'])) s]), child: const Text('Atur')),
              ]),
              if (isi.isEmpty) Keadaan('Belum ada santri kelas $tab.', ikon: Icons.group_outlined),
              for (final s in isi)
                () {
                  final r = _r(s), id = '${s['id']}';
                  final target = r.kurang.isNotEmpty ? 'Pilih ${r.kurang.join(' dan ')}' : r.kelas == _lulus ? 'Lulus, jadi alumni' : r.kelas == s['kelas'] ? 'Tetap ${_nm(r.kelas)}' : 'Ke ${_nm(r.kelas)}, ${L.asrama(r.asrama)?['nama'] ?? ''}, ${L.halaqah(r.halaqah)?['nama'] ?? ''}';
                  return BarisDaftar(
                    key: Key('naik-$id'),
                    depan: Checkbox(value: cek.contains(id), semanticLabel: 'Pilih ${s['nama']}', onChanged: (_) => setState(() => cek.contains(id) ? cek.remove(id) : cek.add(id))),
                    judul: '${s['nama']}',
                    ket: '${_nm('${s['kelas']}')}, ${L.asrama(s['asrama'])?['nama'] ?? 'tanpa asrama'}',
                    bawah: Text(target, style: TextStyle(fontSize: 13, height: 1.35, fontWeight: FontWeight.w600, color: r.kurang.isNotEmpty ? Warna.merah : hijauTeks)),
                    ketuk: () => _atur([s]),
                  );
                }(),
            ]),
            Kartu(judul: 'Ringkasan', anak: [
              for (final e in tj.entries) BarisNilai(e.key, '${e.value} santri'),
              if (belum > 0) BarisNilai('Belum lengkap', '$belum santri', nada: 'red'),
              const SizedBox(height: 10),
              TombolUtama(
                teks: 'Jalankan kenaikan kelas',
                ketuk: belum > 0 || semua.isEmpty
                    ? null
                    : () async {
                        final t = '${sudahDiarsip() ? '' : 'Arsip tahun ini belum disimpan. Sebaiknya simpan dulu di Tutup Tahun. '}${tj.entries.map((e) => '${e.key}: ${e.value} santri').join('. ')}. ${dini ? 'Semester genap belum selesai: pastikan rapor sudah dicetak. ' : ''}Akun wali santri yang lulus ditutup. Masih bisa dibatalkan selama $_hariBatal hari.';
                        if (await tanya(context, 'Jalankan kenaikan kelas?', t, 'Jalankan')) await _jalankan(semua);
                      },
              ),
              if (belum > 0) const Text('Lengkapi dulu semua santri di ketiga tab.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
          ];
        },
      );
}

// ================= TUTUP TAHUN =================
class LayarTutupTahun extends StatefulWidget {
  const LayarTutupTahun({super.key});

  @override
  State<LayarTutupTahun> createState() => _LayarTutupTahunState();
}

class _LayarTutupTahunState extends State<LayarTutupTahun> {
  (int, int)? proses;
  bool buka1 = false;

  List<(Dok, List<String>)> get _kurang => L.ingat('ttpKurang', () => [
        for (final s in L.daftarSantri)
          if ([for (final (_, n, m, b) in _sem) if (L.today().compareTo(L.st(m)) >= 0 && L.denganSemester(L.st(b), () => L.kurangRapor(s['id']).isNotEmpty)) n] case final k when k.isNotEmpty) (s, k)
      ]);

  Future<void> _simpanArsip() async {
    final l = _peserta(), th = tahunIni();
    var gagal = 0, n = 0;
    setState(() => proses = (0, l.length));
    for (final s in l) {
      await Future<void>.delayed(Duration.zero);
      try {
        final id = idArsip(th, s['id']);
        await Simpan.tulis('arsip', id, susunArsip(s, _hasilNaik(L.get('santriEdit', '${s['id']}'))));
      } catch (e) {
        debugPrint('arsip: $e');
        gagal++;
      }
      n++;
      if (!mounted) return;
      setState(() => proses = (n, l.length));
      if (gagal >= 3 && gagal == n) break; // ditolak server: jangan diteruskan
    }
    if (gagal > 0) {
      setState(() => proses = null);
      return pesan(context, gagal == n ? 'Arsip belum bisa disimpan. Periksa internet lalu coba lagi.' : '$gagal santri belum tersimpan. Tekan simpan sekali lagi.');
    }
    await simpan(context, () async {
      await Simpan.tulis('kalender', 'setelan', {'arsip': {th: {'ts': DateTime.now().millisecondsSinceEpoch, 'n': n, 'oleh': Data.aktif!.id}}}, gabung: true);
      await Simpan.catat('tambah', 'arsip', th, 'Arsip tahun pelajaran ${namaTahun(th)} disimpan ($n santri)');
    }, 'Arsip $n santri tersimpan');
    if (mounted) setState(() => proses = null);
  }

  Widget _langkah(int n, String t, String ket, bool ok, List<Widget> anak) => Kartu(anak: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          CircleAvatar(radius: 16, backgroundColor: ok ? WarnaDasar.hijau : Warna.hijauMuda, child: ok ? const Icon(Icons.check, size: 18, color: Colors.white, semanticLabel: 'Selesai') : Text('$n', style: const TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau))),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)), Text(ket, style: const TextStyle(fontSize: 13, color: Warna.redup))])),
        ]),
        if (anak.isNotEmpty) const SizedBox(height: 12),
        ...anak,
      ]);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tutup Tahun Pelajaran',
        bantuan: 'tutupTahun',
        sub: () => namaTahun(tahunIni()),
        kol: _kolArsip,
        isi: (context) {
          if (!_admin) return _khususAdmin;
          if (proses case final (int, int) p) return [_Jalan(p.$1, p.$2)];
          final th = tahunIni(), kr = _kurang, ars = _tercatat()[th] as Map?, naik = L.all('santriEdit').where(_naikTahunIni).length;
          return [
            if (L.today().compareTo(L.st('genapSelesai')) < 0) Perhatian('Semester genap baru selesai ${L.fmtTgl(L.st('genapSelesai'), false)}. Kerjakan urutan ini setelah tanggal itu.'),
            _langkah(1, 'Lengkapi nilai rapor', kr.isEmpty ? 'Nilai semua santri sudah lengkap.' : 'Nilai ${kr.length} dari ${L.daftarSantri.length} santri belum lengkap.', kr.isEmpty, [
              if (buka1) for (final (s, k) in kr.take(80)) BarisDaftar(judul: '${s['nama']}', ket: 'Kelas ${s['kelas']}, semester ${k.join(' dan ').toLowerCase()}', ketuk: () => buka<void>(context, LayarRaporSantri(sid: '${s['id']}'))),
              if (kr.isNotEmpty) TextButton(onPressed: () => setState(() => buka1 = !buka1), child: Text(buka1 ? 'Tutup daftar' : 'Lihat santrinya')),
            ]),
            _langkah(2, 'Simpan arsip', ars != null ? '${ars['n']} santri tersimpan ${L.fmtTgl(_hari(ars['ts'] as num), false)}.' : 'Hafalan, nilai, kehadiran, ibadah, izin, dan prestasi tiap santri disimpan apa adanya tahun ini.', ars != null, [
              TombolUtama(teks: ars != null ? 'Perbarui arsip' : 'Simpan arsip', ikon: Icons.inventory_2_outlined, garis: ars != null, ketuk: _simpanArsip),
              if (ars != null) ...[TextButton(onPressed: () => buka<void>(context, LayarArsip(th: th)), child: const Text('Lihat arsip dan unduh Excel')), const Text('Nilai berubah setelah arsip disimpan? Tekan Perbarui arsip.', style: TextStyle(fontSize: 12.5, color: Warna.redup))],
            ]),
            _langkah(3, 'Kenaikan kelas', naik > 0 ? '$naik santri sudah dipindah. Yang lulus masuk Data Alumni.' : 'Cetak dulu rapor genap, karena rapor menulis kelas terbaru santri.', naik > 0, [TombolUtama(teks: 'Buka Kenaikan Kelas', ikon: Icons.trending_up, garis: ars == null || naik > 0, ketuk: () => buka<void>(context, const LayarNaikKelas()))]),
            _langkah(4, 'Isi tanggal tahun baru', 'Ubah tanggal semester di Kalender menjadi tahun ${namaTahun('${int.parse(th) + 1}')}. Setelah itu nilai dan rapor mulai dari awal.', false, [TombolUtama(teks: 'Buka Kalender', ikon: Icons.calendar_month_outlined, garis: ars == null || naik == 0, ketuk: () => buka<void>(context, const LayarKalender()))]),
            const Catatan('Tidak ada data yang dihapus. Setoran, absen, dan nilai lama tetap tersimpan.'),
          ];
        },
      );
}

// ================= ARSIP SANTRI =================
String _jenisKeluar(Dok d) => d['keluar'] is Map ? '${(d['keluar'] as Map)['jenis']}' : d['naik'] != null ? 'lulus' : 'lain';
String _tglKeluar(Dok d) => d['keluar'] is Map && ada((d['keluar'] as Map)['tgl']) ? '${(d['keluar'] as Map)['tgl']}' : (d['naik'] as Map?)?['ts'] is num ? _hari((d['naik'] as Map)['ts'] as num) : '';
String _labelKeluar(String j) => namaKeluar[j] ?? 'Dikeluarkan';
String _nadaKeluar(String j) => j == 'lulus' ? 'green' : j == 'pindah' ? 'blue' : 'gold';

class LayarArsip extends StatefulWidget {
  const LayarArsip({super.key, this.th});
  final String? th;

  @override
  State<LayarArsip> createState() => _LayarArsipState();
}

class _LayarArsipState extends State<LayarArsip> {
  String? tab, th;
  String q = '', kelas = '', jenis = '';
  final _isi = <String, Future<List<Dok>>>{};

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Arsip Santri',
        bantuan: 'arsipSantri',
        kol: _kolArsip,
        isi: (context) {
          if (!bolehBacaArsip) return const [Keadaan('Arsip dibuka oleh Admin, Mudir, dan para Wadir.', ikon: Icons.lock_outline)];
          final tahun = _tercatat().keys.toList()..sort((a, b) => b.compareTo(a));
          final t = th ??= widget.th ?? tahun.firstOrNull, tb = tab ??= t == null ? 'keluar' : 'tahun', pk = _pondokKu(), k = q.trim().toLowerCase();
          bool cocok(Dok x) => k.isEmpty || '${x['nama']} ${x['nis'] ?? ''} ${x['panggilan'] ?? ''}'.toLowerCase().contains(k);
          final kel = [for (final d in L.all('santriEdit')) if (d['hapus'] == true && ada(d['nama']) && pk.contains(L.pondokSantriDok(d))) d]..sort((a, b) => _tglKeluar(b) != _tglKeluar(a) ? _tglKeluar(b).compareTo(_tglKeluar(a)) : '${a['nama']}'.compareTo('${b['nama']}'));
          final jn = {for (final d in kel) _jenisKeluar(d)};
          return [
            DeretPilih<String>(geser: true, isi: const [('tahun', 'Per tahun'), ('keluar', 'Santri keluar')], nilai: tb, pilih: (v) => setState(() => tab = v)),
            const SizedBox(height: 12),
            if (tb == 'tahun' && t == null) Kartu(anak: [const Keadaan('Belum ada tahun pelajaran yang diarsipkan.', ikon: Icons.inventory_2_outlined), if (_admin) TombolUtama(teks: 'Buka Tutup Tahun Pelajaran', ikon: null, garis: true, ketuk: () => buka<void>(context, const LayarTutupTahun()))]) else KotakCari(petunjuk: 'Cari nama atau NIS', ubah: (v) => setState(() => q = v)),
            if (tb == 'tahun' && t != null) ...[
              if (tahun.length > 1) IsianPilihan(label: 'Tahun pelajaran', nilai: t, isi: [for (final x in tahun) (x, namaTahun(x), '')], pilih: (v) => setState(() { th = v; kelas = ''; })),
              FutureBuilder<List<Dok>>(
                future: _isi[t] ??= Data.cari('arsip', 'th', [t]),
                builder: (context, x) {
                  if (x.hasError) return Keadaan('Arsip belum bisa dibaca. Periksa internet.', ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: () => setState(() {
                    _isi.remove(t);
                  }));
                  if (!x.hasData) return const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
                  final isi = [for (final a in x.data!) if (pk.contains('${a['pondok']}')) a], kls = {for (final a in isi) '${a['kelas']}'}.toList()..sort();
                  final l = [for (final a in isi) if (cocok(a) && (kelas.isEmpty || a['kelas'] == kelas)) a]..sort((a, b) => a['kelas'] != b['kelas'] ? '${a['kelas']}'.compareTo('${b['kelas']}') : '${a['nama']}'.compareTo('${b['nama']}'));
                  return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    if (kls.length > 1) ...[PilihPil<String>(isi: [('', 'Semua'), for (final c in kls) (c, 'Kelas $c')], nilai: kelas, pilih: (v) => setState(() => kelas = v)), const SizedBox(height: 12)],
                    Kartu(judul: '${l.length} santri', anak: [
                      if (l.isEmpty) const Keadaan('Santri tidak ditemukan.', ikon: Icons.group_outlined),
                      for (final a in l) BarisDaftar(judul: '${a['nama']}', ket: 'Kelas ${a['kelas']}, ${a['hafalan']}${ada(a['hasil']) ? ', ${'${a['hasil']}'.toLowerCase()}' : ''}', ketuk: () => buka<void>(context, LayarArsipRinci(sid: '${a['santri']}', th: t))),
                      if (l.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: TombolUtama(key: const Key('arsip-excel'), garis: true, teks: 'Unduh Excel', ikon: Icons.download_outlined, ketuk: () => unduhExcel(context, 'Arsip santri ${namaTahun(t)}${kelas.isEmpty ? '' : ' kelas $kelas'}', () => lembarArsip(l)))),
                    ]),
                  ]);
                },
              ),
            ],
            if (tb == 'keluar') ...[
              if (jn.length > 1) ...[PilihPil<String>(isi: [('', 'Semua'), for (final j in jn) (j, _labelKeluar(j))], nilai: jenis, pilih: (v) => setState(() => jenis = v)), const SizedBox(height: 12)],
              Kartu(judul: '${kel.length} santri keluar', anak: [
                if (kel.isEmpty) const Keadaan('Belum ada santri yang lulus, pindah, atau berhenti.', ikon: Icons.group_outlined),
                for (final d in kel)
                  if (cocok(d) && (jenis.isEmpty || _jenisKeluar(d) == jenis))
                    BarisDaftar(judul: '${d['nama']}', ket: ['Kelas ${d['kelas'] ?? '—'}', if (_tglKeluar(d).isNotEmpty) L.fmtTgl(_tglKeluar(d), false), if (ada((d['keluar'] as Map?)?['tujuan'])) '${(d['keluar'] as Map)['tujuan']}'].join(', '), kanan: Pil(_labelKeluar(_jenisKeluar(d)), nada: _nadaKeluar(_jenisKeluar(d))), ketuk: () => buka<void>(context, LayarArsipRinci(sid: '${d['id']}'))),
              ]),
              if (_admin && kel.isEmpty) const Catatan('Mengeluarkan santri: Data Master, Santri, ketuk namanya, lalu Keluarkan.'),
            ],
          ];
        },
      );
}

List<BagianTabel> lembarArsip(List<Dok> l) {
  const k3 = ['NIS', 'Nama', 'Kelas'];
  List<Object?> id(Dok a) => [a['nis'], a['nama'], a['kelas']];
  Map? sem(Dok a, String k) => (a['sem'] as Map?)?[k] as Map?;
  Object? bulat(Object? v) => angka(v)?.round();
  final ada2 = [for (final (k, n, _, _) in _sem) if (l.any((a) => sem(a, k) != null)) (k, n)];
  final mp = {for (final a in l) for (final (k, _) in ada2) for (final m in (sem(a, k)?['mapel'] as List?) ?? const []) '${(m as Map)['m']}'};
  Object? nilai(Map x, String m) {
    for (final y in (x['mapel'] as List?) ?? const []) {
      if ('${(y as Map)['m']}' == m) return y['n'];
    }
    return null;
  }

  return [
    BagianTabel('Santri', const [...k3, 'Pondok', 'Asrama', 'Wali asrama', 'Halaqah', 'Guru halaqah', 'Total hafalan', 'Jumlah juz', "Tasmi' lulus (juz)", 'Hasil akhir tahun'], [
      for (final a in l) [...id(a), 'Pondok ${a['pondok']}', a['asrama'], a['waliAsrama'], a['halaqah'], a['guru'], a['hafalan'], a['jumlah'], a['tasmi'], a['hasil']]
    ]),
    for (final (k, n) in ada2)
      BagianTabel('Semester $n', [...k3, 'Hafalan baru (juz)', 'Ujian tahfidz tengah', 'Ujian tahfidz akhir', 'Hadir halaqah (%)', 'Hadir kelas (%)', 'Ibadah (%)', 'Adab (%)', 'Izin', 'Terlambat kembali', 'Pelanggaran', 'Rata-rata mapel', ...mp], [
        for (final a in l)
          if (sem(a, k) case final Map x)
            [...id(a), x['baru'], x['ujMid'], x['ujSmt'], bulat(x['hq']), bulat(x['kls']), bulat(x['ibadah']), bulat(x['adab']), x['izin'], x['telat'], x['bap'], x['rata'], for (final m in mp) nilai(x, m)]
      ]),
  ];
}

Future<void> _unduhRingkasan(BuildContext context, Dok a, String keluar) {
  final sem = ((a['sem'] as Map?) ?? const {}), ada2 = [for (final (k, n, _, _) in _sem) if (sem[k] case final Map x) (n, x)];
  String nl(Object? v) => angka(v) == null ? '—' : '${angka(v)} (${L.predikat(angka(v)).h})';
  String p(Object? v) => angka(v) == null ? '—' : '${angka(v)!.round()}%';
  List<Object?> b(String t, String Function(Map) f) => [t, for (final (_, x) in ada2) f(x)];
  final mp = {for (final (_, x) in ada2) for (final m in (x['mapel'] as List?) ?? const []) '${(m as Map)['m']}'}, kol = ['Aspek', for (final (n, _) in ada2) n];
  final juz = [for (final j in (a['juz'] as List?) ?? const []) j as num]..sort();
  return unduhPdf(
    context,
    'Ringkasan ${a['nama']} ${a['tp']}',
    () => tabelKePdf(judul: 'Ringkasan santri', sub: 'Tahun pelajaran ${a['tp']}', oleh: [if (keluar.isNotEmpty) keluar else if (ada(a['hasil'])) '${a['hasil']}', tempatTanggal()].join(' · '), bagian: [
      BagianTabel('Data santri', const ['Keterangan', 'Isi'], [
        ['Nama', a['nama']], ['NIS', a['nis'] ?? '-'], ['Kelas', '${a['kelas']}, Pondok ${a['pondok']}'], ['Asrama', a['asrama']], ['Wali asrama', a['waliAsrama'] ?? '-'], ['Guru halaqah', a['guru'] ?? '-'],
      ]),
      BagianTabel("Hafalan Al-Qur'an", const ['Keterangan', 'Isi'], [
        ['Total hafalan', a['hafalan']], ['Juz yang sudah selesai', juz.isEmpty ? '—' : juz.join(', ')], ["Lulus tasmi'", '${a['tasmi']} juz'],
      ]),
      BagianTabel('Per semester', kol, [
        b('Hafalan baru', (x) => '${fmtAngka(angka(x['baru']) ?? 0, 2)} dari ${fmtAngka(angka(x['target']) ?? 0)} juz'),
        b('Ujian tahfidz tengah semester', (x) => nl(x['ujMid'])),
        b('Ujian tahfidz akhir semester', (x) => nl(x['ujSmt'])),
        b('Kehadiran halaqah', (x) => p(x['hq'])),
        b('Kehadiran kelas', (x) => p(x['kls'])),
        b('Ibadah harian', (x) => p(x['ibadah'])),
        b('Adab', (x) => p(x['adab'])),
        b('Izin keluar', (x) => '${x['izin']} kali'),
        b('Pelanggaran', (x) => angka(x['bap']) == 0 ? 'Tidak ada' : '${x['bap']} catatan'),
      ]),
      BagianTabel('Nilai mata pelajaran', kol, [
        for (final m in mp) b(m, (x) => nl([for (final y in (x['mapel'] as List?) ?? const []) if ('${(y as Map)['m']}' == m) y['n']].firstOrNull)),
        b('Rata-rata', (x) => nl(x['rata'])),
      ]),
      if (((a['prestasi'] as List?) ?? const []).isNotEmpty) BagianTabel('Prestasi', const ['Lomba', 'Capaian', 'Tingkat'], [for (final x in a['prestasi'] as List) [(x as Map)['l'], x['c'], x['k']]]),
    ]),
  );
}

class LayarArsipRinci extends StatefulWidget {
  const LayarArsipRinci({super.key, required this.sid, this.th});
  final String sid;
  final String? th;

  @override
  State<LayarArsipRinci> createState() => _LayarArsipRinciState();
}

class _LayarArsipRinciState extends State<LayarArsipRinci> {
  Map<String, Dok>? isi;
  String? th;
  bool mulai = false;

  Future<void> _muat() async {
    mulai = true;
    final d = L.get('santriEdit', widget.sid), tahun = {if (widget.th != null) widget.th!, ..._tercatat().keys, if (ada((d?['keluar'] as Map?)?['th'])) '${(d!['keluar'] as Map)['th']}', tahunIni()}, o = <String, Dok>{};
    try {
      for (final t in tahun) {
        final x = await Data.satu('arsip', idArsip(t, widget.sid));
        if (x != null) o[t] = x;
      }
    } catch (e) {
      debugPrint('arsip: $e');
    }
    if (mounted) setState(() { isi = o; th = o.containsKey(widget.th) ? widget.th : (o.keys.toList()..sort()).lastOrNull; });
  }

  Future<void> _aktifkan(Dok d) async {
    final id = widget.sid;
    if (!await tanya(context, 'Aktifkan lagi?', '${d['nama']} kembali ke daftar santri kelas ${d['kelas'] ?? '—'} dan akun walinya bisa dipakai lagi.', 'Aktifkan') || !mounted) return;
    final ok = await simpan(context, () async {
      await Simpan.tulis('santriEdit', id, {'hapus': Simpan.hapusKolom, 'keluar': Simpan.hapusKolom, 'naik': Simpan.hapusKolom}, gabung: true);
      await Simpan.selaraskanSantri(id, kunciLama: const [], kunciBaru: kunciWali(d), ringkas: ringkasSantri(d));
      // data alumni yang dibuat otomatis ikut ditarik; yang ditulis sendiri oleh Admin dibiarkan
      for (final a in [for (final a in L.all('alumni')) if (a['santri'] == id && (a['naik'] != null || a['keluar'] != null)) a]) {
        await Simpan.buang('alumni', '${a['id']}');
      }
      await Simpan.catat('ubah', 'santriEdit', id, '${d['nama']} diaktifkan lagi');
    }, '${d['nama']} aktif lagi. Periksa kelas dan asramanya di Data Santri.');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'arsipRinci', judul: 'Arsip santri',
        kol: _kolArsip,
        isi: (context) {
          final d = L.get('santriEdit', widget.sid);
          if (d == null || !bolehBacaArsip || !_pondokKu().contains(L.pondokSantriDok(d))) return const [Keadaan('Arsip santri ini tidak bisa dibuka dari akun Anda.', ikon: Icons.lock_outline)];
          if (!mulai) _muat();
          final a = isi?[th], keluar = d['hapus'] == true, k = (d['keluar'] as Map?) ?? const {}, sem = ((a?['sem'] as Map?) ?? const {}).cast<String, dynamic>();
          String nl(Object? v) => angka(v) == null ? '—' : '${angka(v)} (${L.predikat(angka(v)).h})';
          String p(Object? v) => angka(v) == null ? '—' : '${angka(v)!.round()}%';
          return [
            Padding(padding: const EdgeInsets.fromLTRB(4, 0, 4, 12), child: Text('${a?['nama'] ?? d['nama']}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700))),
            if (keluar)
              Kartu(anak: [
                Text('${_labelKeluar(_jenisKeluar(d))}${_tglKeluar(d).isEmpty ? '' : ' pada ${L.fmtTgl(_tglKeluar(d), false)}'}${ada(k['tujuan']) ? ', ke ${k['tujuan']}' : ''}', style: const TextStyle(fontWeight: FontWeight.w700)),
                if (ada(k['alasan'])) Text('${k['alasan']}', style: const TextStyle(color: Warna.redup)),
                if (_admin) ...[const SizedBox(height: 12), TombolUtama(teks: 'Aktifkan lagi', ikon: Icons.undo, garis: true, ketuk: () => _aktifkan(d))],
              ]),
            if ((isi?.length ?? 0) > 1) IsianPilihan(label: 'Tahun pelajaran', nilai: th ?? '', isi: [for (final t in isi!.keys) (t, namaTahun(t), 'Kelas ${isi![t]!['kelas']}')], pilih: (v) => setState(() => th = v)),
            if (isi == null) const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator())) else if (a == null) ...[
              const Keadaan('Belum ada arsip untuk santri ini.', ikon: Icons.inventory_2_outlined),
              if (_admin && keluar && _tglKeluar(d).compareTo(L.st('ganjilMulai')) >= 0)
                TombolUtama(teks: 'Susun dari catatan tahun ini', ketuk: () async {
                  if (await simpan(context, () => Simpan.tulis('arsip', idArsip(tahunIni(), widget.sid), susunArsip(_sebelumNaik(d), _labelKeluar(_jenisKeluar(d)))), 'Catatan tersimpan di arsip')) await _muat();
                }),
            ] else ...[
              Kartu(judul: 'Data santri', kanan: Text('${a['tp']}', style: const TextStyle(color: Warna.redup)), anak: [
                for (final (t, v) in [('Kelas', a['kelas']), ('NIS', a['nis']), ('Asrama', '${a['asrama']}, Pondok ${a['pondok']}'), ('Wali asrama', a['waliAsrama']), ('Halaqah', a['halaqah']), ('Guru halaqah', a['guru']), ('Nama ayah', a['ayah']), ('Hasil akhir tahun', a['hasil'])]) if (ada(v)) BarisNilai(t, '$v'),
              ]),
              Kartu(judul: 'Hafalan', anak: [
                Text('${a['hafalan']}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Warna.hijau)),
                Text("Lulus tasmi' ${a['tasmi']} juz${((a['juz'] as List?) ?? const []).isEmpty ? '' : '. Juz selesai: ${([...a['juz'] as List]..sort((x, y) => (x as num).compareTo(y as num))).join(', ')}'}", style: const TextStyle(fontSize: 13, color: Warna.redup)),
              ]),
              if (((a['prestasi'] as List?) ?? const []).isNotEmpty) Kartu(judul: 'Prestasi', anak: [for (final x in a['prestasi'] as List) BarisNilai('${(x as Map)['l']}', [x['c'], x['k']].where(ada).join(', '))]),
              for (final (kode, nama, _, _) in _sem)
                if (sem[kode] case final Map x) ...[
                  Kartu(judul: 'Semester $nama', anak: [
                    BarisNilai('Hafalan baru', '${fmtAngka(angka(x['baru']) ?? 0, 2)} dari ${fmtAngka(angka(x['target']) ?? 0)} juz'),
                    BarisNilai('Ujian tahfidz tengah semester', nl(x['ujMid'])),
                    BarisNilai('Ujian tahfidz akhir semester', nl(x['ujSmt'])),
                    BarisNilai('Kehadiran halaqah', p(x['hq'])),
                    BarisNilai('Kehadiran kelas', p(x['kls'])),
                    BarisNilai('Ibadah harian', p(x['ibadah'])),
                    BarisNilai('Adab', p(x['adab'])),
                    BarisNilai('Izin keluar', '${x['izin']} kali'),
                    BarisNilai('Pelanggaran', angka(x['bap']) == 0 ? 'Tidak ada' : '${x['bap']} catatan'),
                    for (final m in (x['mapel'] as List?) ?? const []) BarisNilai('${(m as Map)['m']}', nl(m['n'])),
                    BarisNilai('Rata-rata mapel', nl(x['rata'])),
                    if (ada(x['catSmt']) || ada(x['catMid'])) ...[const SizedBox(height: 8), const Text('Catatan wali asrama', style: TextStyle(fontWeight: FontWeight.w600)), Text('${ada(x['catSmt']) ? x['catSmt'] : x['catMid']}')],
                  ]),
                ],
              TombolUtama(key: const Key('arsip-pdf'), garis: true, teks: 'Unduh ringkasan (PDF)', ikon: Icons.download_outlined, ketuk: () => _unduhRingkasan(context, a, keluar ? '${_labelKeluar(_jenisKeluar(d))}${_tglKeluar(d).isEmpty ? '' : ' pada ${L.fmtTgl(_tglKeluar(d), false)}'}' : '')),
              const SizedBox(height: 10),
            ],
          ];
        },
      );
}

// ================= KELUARKAN SANTRI =================
Future<bool?> lembarKeluarkan(BuildContext layar, String sid) async {
  try {
    await Toko.i.siapkan(_kolArsip);
  } catch (_) {
    if (layar.mounted) pesan(layar, 'Data belum lengkap. Periksa internet lalu coba lagi.');
    return null;
  }
  if (!layar.mounted) return null;
  final s = L.santri(sid)!;
  var jenis = '', tgl = L.today(), tujuan = '', alasan = '';
  return lembar<bool>(layar, 'Keluarkan ${s['nama']}', (c, set) => [
        const Text('Kenapa keluar?', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        PilihPil<String>(isi: const [('pindah', 'Pindah sekolah'), ('lulus', 'Lulus'), ('berhenti', 'Berhenti'), ('salah', 'Salah input')], nilai: jenis, pilih: (v) => set(() => jenis = v)),
        const SizedBox(height: 12),
        if (jenis.isNotEmpty && jenis != 'salah') ...[
          IsianTanggal(label: 'Tanggal keluar', nilai: tgl, sampai: L.today(), ubah: (v) => set(() => tgl = v)),
          if (jenis != 'berhenti') IsianTeks(label: jenis == 'lulus' ? 'Melanjutkan ke (boleh kosong)' : 'Pindah ke (boleh kosong)', contoh: 'Nama sekolah atau pondok', maks: 100, nilai: tujuan, ubah: (v) => tujuan = v),
          IsianTeks(label: 'Keterangan (boleh kosong)', baris: 2, maks: 300, nilai: alasan, ubah: (v) => alasan = v),
        ],
        Text('${jenis == 'salah' ? 'Untuk data dobel atau salah ketik. Tidak dibuatkan arsip.' : 'Catatan tahun ini disimpan di Arsip Santri.${jenis == 'lulus' ? ' Namanya juga masuk Data Alumni.' : ''}'} Akun walinya ditutup. Bisa diaktifkan lagi kapan saja.', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
        const SizedBox(height: 12),
        TombolUtama(
          key: const Key('keluarkan'),
          teks: 'Keluarkan',
          ikon: Icons.logout,
          merah: true,
          ketuk: jenis.isEmpty
              ? null
              : () async {
                  final salah = jenis == 'salah', ts = DateTime.now().millisecondsSinceEpoch, th = tahunIni(), hafalan = L.hafal(s).jumlah;
                  final ok = await simpan(layar, () async {
                    if (!salah) await Simpan.tulis('arsip', idArsip(th, sid), susunArsip(L.get('santriEdit', sid)!, _labelKeluar(jenis)));
                    await Simpan.tulis('santriEdit', sid, {'hapus': true, 'keluar': {'jenis': jenis, 'tgl': salah ? L.today() : tgl, 'tujuan': tujuan.trim(), 'alasan': alasan.trim(), 'th': th, 'ts': ts, 'oleh': Data.aktif!.id}}, gabung: true);
                    await Simpan.selaraskanSantri(sid, kunciLama: kunciWali(s), kunciBaru: const []);
                    if (jenis == 'lulus' && !L.all('alumni').any((a) => a['santri'] == sid)) {
                      await Simpan.tulis('alumni', 'al_$sid', {'nama': s['nama'], 'nis': s['nis'] ?? '', 'lulus': tgl.substring(0, 4), 'kelas': s['kelas'] ?? '', 'hafalan': hafalan, 'lanjut': tujuan.trim(), 'kota': '', 'hp': '', 'catatan': '', 'santri': sid, 'keluar': ts, 'ts': ts});
                    }
                    await Simpan.catat('hapus', 'santriEdit', sid, '${s['nama']} dikeluarkan (${_labelKeluar(jenis).toLowerCase()}), akun walinya ditutup');
                  }, salah ? '${s['nama']} dikeluarkan dari daftar' : '${s['nama']} dipindah ke Arsip Santri');
                  if (ok && c.mounted) Navigator.pop(c, true);
                },
        ),
      ]);
}
