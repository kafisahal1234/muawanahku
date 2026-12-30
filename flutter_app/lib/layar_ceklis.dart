// Ceklis Musyrif harian (src/s_khidmah.js): tersimpan otomatis setiap dicentang, rapel paling lambat 3 hari.
import 'package:flutter/services.dart';

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'beranda.dart';
import 'data.dart';
import 'evaluasi.dart' show penghitungCeklis, rekapKhidmah;
import 'gaya.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'mutabaah.dart';
import 'waktu.dart';
import 'tema.dart';
import 'layar_antrean.dart';

/// Hitungan ceklis satu hari; null = hari itu tidak ada ceklis (libur).
({List<(String, List<ButirCeklis>)> kelompok, Set<String> selesai, Set<String> cek, Set<String> otomatis, Set<String> belumOtomatis, int total, int persen})? hitungCeklis(Asrama a, String tgl, [Set<String>? pilihan]) {
  if (!mutabaahAktif(tgl, a.pondok, a.kalender)) return null;
  final saya = Data.aktif!.id;
  final sesi = sesiAktif(DateTime.parse('${tgl}T00:00:00Z'), a.pondok, a.kalender).sesi;
  final kelompok = susunCeklis(tgl, sesi, true);
  final dok = a.khidmah['${saya}_$tgl'];
  final cek = pilihan ?? {for (final x in (dok?['cek'] as List?) ?? const []) '$x'};
  final otomatis = <String>{}, belum = <String>{}, selesai = <String>{};
  final hq = a.halaqahSaya;
  final anggota = {for (final e in a.halaqahSantri.entries) if (e.value == hq) e.key};
  final hariIni = ymd(Data.sekarang());
  var total = 0;
  for (final (_, butir) in kelompok) {
    for (final b in butir) {
      for (final u in b.unit) {
        total++;
        bool? o;
        if (b.sumber == 'halaqah' && hq != null) o = a.absenHalaqah.containsKey('${hq}_${tgl}_${u.split(':')[1]}');
        if (b.sumber == 'setoran' && hq != null) o = a.setoran.values.any((x) => x['tanggal'] == tgl && (x['guru'] == saya || anggota.contains(x['santri'])));
        if (b.sumber == 'mutabaah') {
          o = a.santri.every((s) =>
              a.mutabaah.containsKey('${s.id}_$tgl') ||
              mutTidakDinilai(a.dok, tgl, a.mutLibur, a.izinGuru.values) != null ||
              suratPenuhPada(a.surat, s.id, tgl) != null ||
              izinPadaTanggal(s.id, tgl, a.izin.values, hariIni) ||
              sakitPadaTanggal(s.id, tgl, a.sakit.values));
        }
        if (o == true) otomatis.add(u);
        if (o == false) belum.add(u);
        if (o == true || (!b.wajibOtomatis && cek.contains(u))) selesai.add(u);
      }
    }
  }
  return (kelompok: kelompok, selesai: selesai, cek: cek, otomatis: otomatis, belumOtomatis: belum, total: total, persen: total == 0 ? 0 : (selesai.length * 100 / total).round());
}

class LayarCeklis extends StatefulWidget {
  const LayarCeklis({super.key, this.tgl});
  final String? tgl; // hari ini atau hari yang masih boleh diisi menyusul

  @override
  State<LayarCeklis> createState() => _LayarCeklisState();
}

class _LayarCeklisState extends State<LayarCeklis> {
  Asrama? a;
  bool memuat = true;
  String galat = '', status = '';
  late String tgl = widget.tgl ?? ymd(Data.sekarang());
  Set<String> cek = {};
  Future<void> antre = Future.value();

  String get _hariIni => ymd(Data.sekarang());
  String _kunci(String t) => '${Data.aktif!.id}_$t';

  @override
  void initState() {
    super.initState();
    _muat();
  }

  Future<void> _muat() async {
    try {
      a = await DataAsrama.muat();
      galat = '';
      _pilih(tgl);
    } catch (e) {
      debugPrint('ceklis: $e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  void _pilih(String t) {
    tgl = t;
    status = '';
    cek = {for (final x in (a?.khidmah[_kunci(t)]?['cek'] as List?) ?? const []) '$x'};
  }

  void _atur(Iterable<String> unit, bool on) {
    HapticFeedback.selectionClick();
    setState(() {
      on ? cek.addAll(unit) : cek.removeAll(unit);
      status = 'Menyimpan…';
    });
    final x = a!;
    final t = tgl;
    final isi = cek.toList();
    // simpan berurutan supaya centang cepat tidak saling menimpa
    antre = antre.then((_) async {
      final masuk = Antrean.masuk;
      try {
        x.khidmah[_kunci(t)] = await DataAsrama.simpanCeklis(x.id, t, isi, x.khidmah[_kunci(t)], menyusul: t.compareTo(_hariIni) < 0);
        if (mounted && t == tgl) setState(() => status = Antrean.masuk > masuk ? 'Tersimpan di HP, dikirim saat ada sinyal' : 'Tersimpan');
      } catch (e) {
        debugPrint('simpan ceklis: $e');
        if (mounted) setState(() => status = 'Belum tersimpan. Periksa internet, lalu centang lagi.');
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final x = a;
    final hari = x == null ? <String>[] : [_hariIni, ...tanggalRapel(_hariIni, x.pondok, x.kalender, batas: 3)];
    final h = x == null ? null : hitungCeklis(x, tgl, cek);
    final tanggal = DateTime.parse('${tgl}T00:00:00Z');
    return Scaffold(
      body: Column(children: [
        Kepala(judul: 'Ceklis Musyrif', bantuan: 'khidmah', sub: '${x == null ? '' : 'Asrama ${x.nama} · '}${tglRingkas(tanggal)}'),
        const BarStatus(['khidmah', 'kalender', 'setoran', 'absenHalaqah']),
        Expanded(
          child: memuat
              ? const KerangkaMuat()
              : ListView(key: const Key('ceklis-daftar'), padding: EdgeInsets.fromLTRB(12, 12, 12, 16 + ruangBawah(context)), children: [
                  if (galat.isNotEmpty)
                    Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
                  else if (x == null)
                    const Keadaan('Akun ini belum memegang asrama.')
                  else ...[
                    if (hari.length > 1)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Wrap(spacing: 8, children: [
                          for (final t in hari.reversed)
                            ChoiceChip(
                              label: Text(t == _hariIni ? 'Hari ini' : tglRingkas(DateTime.parse('${t}T00:00:00Z'))),
                              selected: t == tgl,
                              onSelected: (_) => setState(() => _pilih(t)),
                            ),
                        ]),
                      ),
                    if (h == null)
                      const Keadaan('Hari ini libur. Tidak ada ceklis musyrif.', ikon: Icons.event_busy_outlined)
                    else ...[
                      Kartu(anak: [
                        Row(children: [
                          SizedBox(
                            width: 64,
                            height: 64,
                            child: Stack(fit: StackFit.expand, children: [
                              TweenAnimationBuilder<double>(
                                tween: Tween(end: h.persen / 100),
                                duration: gerak(context, 400),
                                builder: (_, v, __) => CircularProgressIndicator(value: v, strokeWidth: 7, color: Warna.selesai, backgroundColor: Warna.garisTipis, semanticsLabel: 'Ceklis ${h.persen}%'),
                              ),
                              Center(child: Text('${h.persen}%', textScaler: TextScaler.noScaling, style: const TextStyle(fontWeight: FontWeight.w700))),
                            ]),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text('${h.selesai.length} dari ${h.total} terlaksana', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                              Text(
                                h.persen >= 100 ? 'MasyaAllah, ceklis hari ini lengkap.' : (tgl != _hariIni ? 'Isi menyusul. Tersimpan otomatis setiap dicentang.' : 'Centang setiap tugas begitu selesai. Tersimpan otomatis.'),
                                style: const TextStyle(fontSize: 13, color: Warna.redup),
                              ),
                              if (status.isNotEmpty)
                                Semantics(liveRegion: true, child: Text(status, key: const Key('ceklis-status'), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: status.startsWith('Belum') ? Warna.lewat : Warna.hijau))),
                            ]),
                          ),
                        ]),
                      ]),
                      for (final (judul, butir) in h.kelompok)
                        () {
                          final bebas = [for (final b in butir) if (!b.wajibOtomatis) for (final u in b.unit) if (!h.otomatis.contains(u)) u];
                          final semua = bebas.isNotEmpty && bebas.every(cek.contains);
                          return Kartu(
                            judul: judul,
                            kanan: bebas.isEmpty ? null : TextButton(onPressed: () => _atur(bebas, !semua), child: Text(semua ? 'Kosongkan' : 'Centang semua')),
                            anak: [
                              for (final b in butir)
                                if (b.unit.length == 1 && !b.unit.first.contains(':'))
                                  BarisCentang(
                                    key: Key('ceklis-${b.id}'),
                                    teks: b.teks,
                                    ket: b.ket,
                                    on: h.selesai.contains(b.unit.first),
                                    terkunci: h.otomatis.contains(b.unit.first) || b.wajibOtomatis,
                                    tanda: b.sumber == null ? null : (h.otomatis.contains(b.unit.first) ? 'Otomatis' : (h.belumOtomatis.contains(b.unit.first) ? 'Belum tercatat' : 'Manual')),
                                    ketuk: () => _atur(b.unit, !cek.contains(b.unit.first)),
                                  )
                                else
                                  Padding(
                                    padding: const EdgeInsets.symmetric(vertical: 8),
                                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                      Text(b.teks, style: const TextStyle(fontSize: 14.5, height: 1.35)),
                                      Wrap(spacing: 8, children: [
                                        for (final u in b.unit)
                                          FilterChip(
                                            key: Key('ceklis-$u'),
                                            label: Text(u.split(':').last),
                                            selected: h.selesai.contains(u),
                                            onSelected: h.otomatis.contains(u) || b.wajibOtomatis ? null : (v) => _atur([u], v),
                                          ),
                                      ]),
                                    ]),
                                  ),
                            ],
                          );
                        }(),
                    ],
                    if (widget.tgl == null) TombolUtama(key: const Key('ceklis-riwayat'), teks: 'Riwayat dan rekap saya', ikon: Icons.insights_outlined, garis: true, ketuk: () => buka<void>(context, const LayarRiwayatCeklis())),
                  ],
                ]),
        ),
      ]),
    );
  }
}

/// Riwayat satu musyrif: rekap periode, butir yang paling sering terlewat, dan 14 hari terakhir (KhidmahRiwayat di web).
class LayarRiwayatCeklis extends StatefulWidget {
  const LayarRiwayatCeklis({super.key});

  @override
  State<LayarRiwayatCeklis> createState() => _LayarRiwayatCeklisState();
}

class _LayarRiwayatCeklisState extends State<LayarRiwayatCeklis> {
  String per = 'bulanan';
  static String _nada(int? v) => v == null ? 'muted' : v >= 90 ? 'green' : v >= 75 ? 'blue' : v >= 60 ? 'gold' : 'red';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Riwayat Ceklis',
        bantuan: 'khidmahRiwayat',
        sub: () => L.pendek(Data.aktif!.id),
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'khidmah', 'setoran', 'absenHalaqah', 'mutabaah', 'mutLibur', 'izinGuru', 'izin', 'sakit'],
        kunciIsi: const Key('riwayat-ceklis'),
        isi: (context) {
          final id = Data.aktif!.id, a = L.asramaDari(id);
          if (a == null) return const [Keadaan('Akun ini belum memegang asrama.')];
          final p = '${a['pondok']}', rg = L.periodeRange(per), r = rekapKhidmah(id, rg), hitung = penghitungCeklis(id), kini = L.today();
          final teks = {for (final (_, l) in susunCeklis('2027-01-11', const ['Shubuh', 'Dhuha', 'Malam'], true)) for (final b in l) b.id: b.teks};
          final lemah = [for (final e in r.butir.entries) if (e.value.$1 > 0) (teks[e.key] ?? e.key, (e.value.$2 * 100 / e.value.$1).round())]..sort((x, y) => x.$2.compareTo(y.$2));
          final hari = [for (var i = 0; i < 14; i++) L.addDays(kini, -i)].where((t) => L.hariAktif(t, 'mutabaah', p) && t.compareTo(L.st('mulaiPakai')) >= 0);
          return [
            DeretPilih<String>(geser: true, isi: const [('pekanan', 'Pekanan'), ('bulanan', 'Bulanan'), ('semester', 'Semester')], nilai: per, pilih: (v) => setState(() => per = v)),
            const SizedBox(height: 12),
            Kartu(anak: [
              DeretAngka([
                ('Terlaksana', r.pct == null ? '—' : '${r.pct}%', rg.label, _nada(r.pct) == 'red' ? 'red' : null),
                ('Hari diisi', '${r.hariIsi}/${r.hari}', null, null),
                ('Tidak dinilai', '${r.dikecualikan}', 'izin', null),
              ]),
            ]),
            if (lemah.isNotEmpty) Kartu(judul: 'Perlu ditingkatkan', anak: [for (final (t, v) in lemah.take(4)) BarisDaftar(judul: t, ikon: Icons.trending_up, kanan: Pil('$v%', nada: _nada(v)))]),
            Kartu(judul: '14 hari terakhir', anak: [
              for (final t in hari)
                () {
                  final h = hitung(t), ok = h.butir.where((x) => x.$2).length, n = h.butir.length, v = n == 0 ? null : (ok * 100 / n).round();
                  return BarisDaftar(
                    judul: L.fmtTgl(t),
                    ket: h.doc != null ? '$ok/$n terlaksana${h.doc!['menyusul'] == true ? ' · menyusul' : ''}' : ok > 0 ? '$ok/$n dari data otomatis' : 'Belum diisi',
                    ikon: Icons.event_available_outlined,
                    kanan: Pil(v == null ? '—' : '$v%', nada: _nada(v)),
                    ketuk: t.compareTo(L.addDays(kini, -3)) < 0 ? null : () => buka<void>(context, LayarCeklis(tgl: t)),
                  );
                }(),
            ]),
          ];
        },
      );
}
