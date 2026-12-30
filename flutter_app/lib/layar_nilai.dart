// Input nilai mapel: projek, tengah semester, dan akhir semester (NilaiPilih & NilaiMapel di src/s_mapel.js).

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'jejak.dart';
import 'material.dart';
import 'tema.dart';

const kolNilai = ['santriEdit', 'staffEdit', 'kalender', 'jadwal', 'nilaiMapel', 'absenKelas'];

class LayarNilaiPilih extends StatelessWidget {
  const LayarNilaiPilih({super.key, required this.mapel});
  final String mapel;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Input Nilai',
        sub: () => mapelBawaan[mapel] ?? mapel,
        bantuan: 'nilaiPilih',
        kol: kolNilai,
        isi: (context) => [
          Kartu(anak: [
            for (final (m, k) in Data.aktif!.ajar)
              if (m == mapel)
                () {
                  final ss = L.santriKelas(k), kurang = ss.where((s) => L.kurangNilai(s['id'], mapel).isNotEmpty).length;
                  final kosong = ss.isNotEmpty && ss.every((s) => L.nilaiKosong(s['id'], mapel));
                  return BarisDaftar(
                    key: Key('nilai-$k'),
                    judul: 'Kelas $k',
                    ket: ss.isEmpty ? 'Belum ada santri' : '${ss.length} santri',
                    ikon: Icons.edit_note,
                    kanan: Pil(ss.isEmpty ? '—' : kosong ? 'Belum diisi' : kurang > 0 ? '$kurang belum lengkap' : 'Lengkap', nada: kurang == 0 ? 'green' : kosong ? 'muted' : 'red'),
                    ketuk: () => buka(context, LayarNilaiMapel(mapel: mapel, kelas: k)),
                  );
                }(),
          ]),
          const Catatan('Nilai yang tidak diisi dihitung 0 di rapor. Pastikan semua sudah lengkap sebelum rapor dicetak.'),
        ],
      );
}

class LayarNilaiMapel extends StatefulWidget {
  const LayarNilaiMapel({super.key, required this.mapel, required this.kelas});
  final String mapel, kelas;

  @override
  State<LayarNilaiMapel> createState() => _LayarNilaiMapelState();
}

class _Projek {
  _Projek(this.id, this.nama, this.tgl);
  final String id;
  String nama, tgl;
}

class _LayarNilaiMapelState extends State<LayarNilaiMapel> {
  String tab = 'projek';
  bool saring = false, siap = false, sibuk = false;
  int tsBuka = 0;
  Dok bukaan = const {}; // isi saat layar dibuka, untuk mengirim hanya kotak yang berubah
  final projek = <_Projek>[];
  final nProjek = <String, Map<String, num?>>{};
  final uts = <String, num?>{}, uas = <String, num?>{};
  final aspek = <String, Map<int, num?>>{};
  final lama = <String, num?>{}; // rata-rata projek dari kelas lama
  String? pilih;

  String get kunci => L.nilaiKey(widget.mapel, widget.kelas);
  List<Dok> get santri => L.santriKelas(widget.kelas);
  List<String> get daftarAspek => L.aspek(widget.mapel);

  void _muat() {
    siap = true;
    final ex = L.get('nilaiMapel', kunci) ?? const <String, dynamic>{};
    tsBuka = (angka(ex['ts']) ?? 0).toInt();
    bukaan = {for (final k in const ['projekList', 'projekNilai', 'projek', 'pts', 'pas', 'aspek']) k: ex[k]};
    projek.clear();
    nProjek.clear();
    uts.clear();
    uas.clear();
    aspek.clear();
    lama.clear();
    final pl = (ex['projekList'] as List?) ?? const [];
    projek.addAll(pl.isEmpty ? [_Projek('p1', 'Projek 1', '')] : [for (final p in pl) _Projek('${p['id']}', '${p['nama']}', '${p['tgl'] ?? ''}')]);
    final pn = (ex['projekNilai'] as Map?) ?? (ex['projek'] is Map ? {'p1': ex['projek']} : const {});
    for (final e in pn.entries) {
      nProjek['${e.key}'] = {for (final v in ((e.value as Map?) ?? const {}).entries) '${v.key}': angka(v.value)};
    }
    pilih = projek.firstOrNull?.id;
    for (final s in santri) {
      final id = '${s['id']}', o = L.nilaiMapelLama(id, widget.mapel, widget.kelas);
      uts[id] = angka((ex['pts'] as Map?)?[id]) ?? o.uts;
      uas[id] = angka((ex['pas'] as Map?)?[id]) ?? o.uas;
      lama[id] = o.pj;
      final a = (ex['aspek'] as Map?)?[id];
      aspek[id] = {
        for (var i = 0; i < daftarAspek.length; i++) i: angka(a is Map ? a['$i'] : (a is List && i < a.length ? a[i] : null)) ?? o.aspek[i],
      };
    }
  }

  int? rataProjek(String id) => rata([for (final p in projek) nProjek[p.id]?[id]]);
  num? nilaiProjek(String id) => rataProjek(id) ?? lama[id];
  ({int? pas, int? rataAspek, int? akhir}) hitung(String id) =>
      L.rumusNilai(pj: nilaiProjek(id), uts: uts[id], uas: uas[id], aspek: [for (var i = 0; i < daftarAspek.length; i++) aspek[id]?[i]], hadir: L.kehadiranKelas(id, widget.mapel).pct);
  bool kurangAkhir(String id) => uas[id] == null || [for (var i = 0; i < daftarAspek.length; i++) aspek[id]?[i]].any((v) => v == null);
  bool kurangTab(String id) => tab == 'projek' ? (pilih != null && nProjek[pilih]?[id] == null) : tab == 'uts' ? uts[id] == null : kurangAkhir(id);

  /// Hanya kotak yang berubah; dua guru yang mengisi kelas yang sama tidak saling menghapus nilai.
  Map<String, dynamic> _tambal() {
    final o = <String, dynamic>{};
    final ids = [for (final s in santri) '${s['id']}'];
    Map<String, dynamic> beda(Object? awal, num? Function(String) kini) {
      final a = awal is Map ? awal : const {};
      return {
        for (final id in ids)
          if (angka(a[id]) != kini(id)) id: kini(id) ?? Simpan.hapusKolom,
      };
    }

    final pl = [for (final p in projek) {'id': p.id, 'nama': p.nama, 'tgl': p.tgl.isEmpty ? L.today() : p.tgl}];
    if (!samaIsi(bukaan['projekList'], pl)) o['projekList'] = pl;
    final awalPn = (bukaan['projekNilai'] as Map?) ?? const {};
    final pn = <String, dynamic>{
      for (final p in projek)
        if (beda(awalPn[p.id], (id) => nProjek[p.id]?[id]).isNotEmpty) p.id: beda(awalPn[p.id], (id) => nProjek[p.id]?[id]),
      for (final k in awalPn.keys) if (!projek.any((p) => p.id == k)) '$k': Simpan.hapusKolom,
    };
    if (pn.isNotEmpty) o['projekNilai'] = pn;
    for (final (k, f) in <(String, num? Function(String))>[('projek', nilaiProjek), ('pts', (id) => uts[id]), ('pas', (id) => uas[id])]) {
      final b = beda(bukaan[k], f);
      if (b.isNotEmpty) o[k] = b;
    }
    final asp = <String, dynamic>{};
    for (final id in ids) {
      final a = (bukaan['aspek'] as Map?)?[id];
      final b = <String, dynamic>{
        for (var i = 0; i < daftarAspek.length; i++)
          if (angka(a is Map ? a['$i'] : null) != aspek[id]?[i]) '$i': aspek[id]?[i] ?? Simpan.hapusKolom,
      };
      if (b.isNotEmpty) asp[id] = b;
    }
    if (asp.isNotEmpty) o['aspek'] = asp;
    return o;
  }

  Future<void> _simpan() async {
    sibuk = true;
    final ok = await simpan(
        context,
        () => Simpan.tulis('nilaiMapel', kunci,
            {'mapel': widget.mapel, 'kelas': widget.kelas, 'sem': L.kodeSemester(), ..._tambal(), 'guru': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch},
            gabung: true, ket: 'Nilai ${mapelBawaan[widget.mapel]} · ${widget.kelas} · Nilai projek, UTS, UAS & aspek'),
        'Nilai tersimpan');
    sibuk = false;
    if (ok && mounted) Navigator.of(context).pop();
  }

  void _ubahProjek([_Projek? lamaP]) {
    final maks = projek.fold(0, (a, p) => a > (int.tryParse(p.id.substring(1)) ?? 0) ? a : (int.tryParse(p.id.substring(1)) ?? 0));
    final x = _Projek(lamaP?.id ?? 'p${maks + 1}', lamaP?.nama ?? 'Projek ${projek.length + 1}', lamaP?.tgl ?? L.today());
    lembar<void>(context, lamaP == null ? 'Tambah projek' : 'Ubah projek', (c, set) => [
          IsianTeks(key: const Key('projek-nama'), label: 'Nama projek', contoh: 'Misal: Poster tata cara wudhu', nilai: x.nama, ubah: (v) => set(() => x.nama = v)),
          IsianTanggal(label: 'Tanggal projek', petunjuk: 'Dipakai untuk rekap projek per bulan', nilai: x.tgl, ubah: (v) => set(() => x.tgl = v)),
          TombolUtama(
            key: const Key('projek-simpan'),
            teks: lamaP == null ? 'Tambah' : 'Simpan',
            ketuk: x.nama.trim().isEmpty
                ? null
                : () async {
                    setState(() {
                      x.nama = x.nama.trim();
                      if (lamaP == null) {
                        projek.add(x);
                      } else {
                        lamaP
                          ..nama = x.nama
                          ..tgl = x.tgl;
                      }
                      pilih = x.id;
                    });
                    Navigator.pop(c);
                  },
          ),
          if (lamaP != null) ...[
            const SizedBox(height: 8),
            TombolUtama(
              teks: 'Hapus projek',
              ikon: Icons.delete_outline,
              garis: true,
              merah: true,
              ketuk: () async {
                setState(() {
                  projek.remove(lamaP);
                  nProjek.remove(lamaP.id);
                  pilih = projek.firstOrNull?.id;
                });
                Navigator.pop(c);
              },
            ),
            const SizedBox(height: 8),
            const Catatan('Menghapus projek juga menghapus nilainya. Perubahan tersimpan setelah menekan Simpan nilai.'),
          ],
        ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Nilai ${mapelBawaan[widget.mapel] ?? widget.mapel} · ${widget.kelas}',
        bantuan: 'nilaiMapel',
        kol: kolNilai,
        kunciIsi: PageStorageKey('nilai-$tab'),
        sub: () => '${santri.length} santri',
        bawah: () {
          if (!siap) _muat();
          final ids = [for (final s in santri) '${s['id']}'];
          return DeretPilih(
            diKepala: true,
            tetap: true,
            nilai: tab,
            pilih: (v) => setState(() {
              tab = v;
              saring = false;
            }),
            isi: const [('projek', 'Projek'), ('uts', 'Tengah Smt'), ('akhir', 'Akhir Smt')],
            lencana: {'projek': ids.where((id) => nilaiProjek(id) == null).length, 'uts': ids.where((id) => uts[id] == null).length, 'akhir': ids.where(kurangAkhir).length},
          );
        },
        aksi: () => TombolUtama(key: const Key('nilai-simpan'), teks: 'Simpan nilai', ketuk: _simpan),
        isi: _isi,
      );

  List<Widget> _isi(BuildContext context) {
    final semua = santri, cur = projek.where((p) => p.id == pilih).firstOrNull;
    final kurang = semua.where((s) => kurangTab('${s['id']}')).length;
    final tampil = saring ? semua.where((s) => kurangTab('${s['id']}')).toList() : semua;
    final ts = (angka(L.get('nilaiMapel', kunci)?['ts']) ?? 0).toInt();
    return [
      if (!sibuk && ts != tsBuka)
        Perhatian('Nilai sudah diubah orang lain sejak layar dibuka. Saat disimpan, hanya kotak yang Anda ubah yang ditulis; nilai lain tetap.', aksi: 'Muat ulang isian terbaru', ketuk: () => setState(_muat)),
      Catatan(switch (tab) {
        'projek' => 'Nilai projek = rata-rata projek yang dikerjakan santri. Belum ada nilai projek sama sekali = 0.',
        'uts' => 'Nilai UTS tampil di rapor tengah semester. Yang tidak diisi dihitung 0.',
        _ => 'PAS dan nilai akhir dihitung otomatis (rumus di tombol ?). Kosong = 0 · KKM ${L.kkmNilai}.',
      }),
      if (tab == 'projek')
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Wrap(spacing: 8, children: [
            for (final p in projek)
              InputChip(
                key: Key('projek-${p.id}'),
                label: Text('${p.nama}${p.tgl.isEmpty ? '' : ' · ${L.fmtShort(p.tgl)}'}'),
                selected: p.id == pilih,
                showCheckmark: false,
                avatar: p.id == pilih ? const Icon(Icons.edit_outlined, size: 17) : null,
                onPressed: () => p.id == pilih ? _ubahProjek(p) : setState(() => pilih = p.id),
              ),
            ActionChip(key: const Key('projek-tambah'), avatar: const Icon(Icons.add, size: 18), label: const Text('Projek'), onPressed: _ubahProjek),
          ]),
        ),
      if (tab == 'projek' && cur == null) const Keadaan('Belum ada projek. Ketuk tombol Projek.') else ...[
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Pil(kurang > 0 ? '$kurang santri belum diisi' : 'Semua sudah diisi', nada: kurang > 0 ? 'red' : 'green'),
            if (kurang > 0 || saring) OutlinedButton(key: const Key('nilai-saring'), style: OutlinedButton.styleFrom(foregroundColor: Warna.hijau, side: const BorderSide(color: Warna.hijau), visualDensity: VisualDensity.compact), onPressed: () => setState(() => saring = !saring), child: Text(saring ? 'Tampilkan semua' : 'Hanya yang belum')),
          ]),
        ),
        if (tampil.isEmpty) Keadaan(semua.isEmpty ? 'Belum ada santri di kelas ini.' : 'Semua sudah diisi di tab ini.', ikon: Icons.check_circle_outline),
        if (tampil.isNotEmpty)
          if (tab == 'akhir') for (final s in tampil) Builder(key: Key('akhir-${s['id']}'), builder: (_) => _kartuAkhir(s)) else Kartu(judul: tab == 'projek' ? cur!.nama : 'Nilai UTS', kanan: Text('${semua.length - kurang}/${semua.length} dinilai', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Warna.redup)), anak: [for (final s in tampil) Builder(key: Key('satu-$tab-${s['id']}'), builder: (_) => _barisSatu(s, cur))]),
      ],
    ];
  }

  Color _warna(num? v) => v == null || v < L.kkmNilai ? Warna.lewat : Warna.hijau;

  Widget _barisSatu(Dok s, _Projek? cur) {
    final id = '${s['id']}', kh = L.kehadiranKelas(id, widget.mapel).pct;
    return Padding(
      key: Key('n-$tab-$id'),
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${s['nama']}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
            if (tab == 'projek')
              Text('Rata projek ${nilaiProjek(id) ?? 0}', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _warna(nilaiProjek(id))))
            else
              Text('Hadir ${kh == null ? '–' : '$kh%'}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
          ]),
        ),
        const SizedBox(width: 10),
        KotakAngka(
          key: Key('k-$tab-${cur?.id ?? ''}-$id'),
          label: '${tab == 'projek' ? cur!.nama : 'UTS'} ${s['nama']}',
          nilai: tab == 'projek' ? (nProjek[cur!.id]?[id]) : uts[id],
          ubah: (v) => setState(() {
            if (tab == 'projek') {
              (nProjek[cur!.id] ??= {})[id] = v;
            } else {
              uts[id] = v;
            }
          }),
        ),
      ]),
    );
  }

  Widget _kartuAkhir(Dok s) {
    final id = '${s['id']}', h = hitung(id);
    return Kartu(key: Key('a-$id'), anak: [
      Text('${s['nama']}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
      const SizedBox(height: 2),
      Text.rich(TextSpan(style: const TextStyle(fontSize: 13, color: Warna.redup), children: [
        TextSpan(text: 'Projek ${nilaiProjek(id) ?? 0} · PAS ${h.pas ?? '–'} · Nilai akhir '),
        TextSpan(text: '${h.akhir ?? '–'}', style: TextStyle(fontWeight: FontWeight.w700, color: h.akhir == null ? Warna.redup : _warna(h.akhir))),
      ])),
      const SizedBox(height: 12),
      Wrap(spacing: 12, runSpacing: 12, children: [
        _kolom('UAS', KotakAngka(key: Key('k-uas-$id'), label: 'UAS ${s['nama']}', nilai: uas[id], ubah: (v) => setState(() => uas[id] = v))),
        for (final (i, t) in daftarAspek.indexed)
          _kolom(L.aspekPendek(t), KotakAngka(key: Key('k-aspek$i-$id'), label: '$t ${s['nama']}', nilai: aspek[id]?[i], ubah: (v) => setState(() => (aspek[id] ??= {})[i] = v))),
      ]),
    ]);
  }

  Widget _kolom(String t, Widget isi) => Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(t, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Warna.redup)),
        const SizedBox(height: 4),
        isi,
      ]);
}
