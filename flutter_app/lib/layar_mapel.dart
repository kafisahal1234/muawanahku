// Menu Mapel: absen kelas dan jurnal mengajar (src/s_mapel.js).
import 'package:flutter/services.dart';

import 'absen.dart';
import 'alat_layar.dart' show Catatan, DenganToko, MenuBaris, barisMenu, hiasIsian;
import 'bagian.dart';
import 'beranda.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_izin_guru.dart';
import 'layar_nilai.dart';
import 'laporan_mapel.dart';
import 'layar_silabus.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'silabus.dart';
import 'baris_absen.dart';
import 'tema.dart';
import 'tema_pekan.dart' show temaDari;
import 'waktu.dart';
import 'layar_antrean.dart';

String _tglTeks(String t) => tglRingkas(DateTime.parse('${t}T00:00:00Z'));
String _jamNama(Object? id) => jamBawaan[id]?.$1 ?? 'di luar jadwal';

/// Pemuat bersama untuk layar-layar mapel.
mixin _Muat<T extends StatefulWidget> on State<T> {
  Mapel? m;
  String galat = '';
  String get idMapel;

  Future<void> muat() async {
    try {
      m = await DataMapel.muat(idMapel);
      galat = '';
      sesudahMuat();
    } catch (e) {
      debugPrint('mapel: $e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  void sesudahMuat() {}

  @override
  void initState() {
    super.initState();
    muat();
  }

  Future<void> buka(Widget layar) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => layar));
    if (mounted) muat();
  }

  Widget badan(List<Widget> Function(Mapel) isi, {Key? kunci}) => GantiHalus(
      siap: m != null || galat.isNotEmpty,
      isi: () => ListView(key: kunci, padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + ruangBawah(context)), children: [
          if (galat.isNotEmpty) Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat) else ...kartuTerpotong(isi(m!)),
        ]));
}

class _Baris extends StatelessWidget {
  const _Baris({super.key, required this.judul, required this.ket, this.pil, required this.ketuk});
  final String judul, ket;
  final Widget? pil;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: ketuk,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 56),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                  Text(ket, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                ]),
              ),
              if (pil != null) pil!,
              const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
            ]),
          ),
        ),
      );
}

class LayarMapel extends StatefulWidget {
  const LayarMapel({super.key, required this.mapel});
  final String mapel;

  @override
  State<LayarMapel> createState() => _LayarMapelState();
}

class _LayarMapelState extends State<LayarMapel> with _Muat {
  @override
  String get idMapel => widget.mapel;

  List<Widget> _isi(Mapel m) {
    final tgl = ymd(Data.sekarang()), slot = m.slot(tgl), semuaLibur = m.kelas.isNotEmpty && m.kelas.every((k) => m.libur(tgl, k) != null);
    Dok? d(Dok j) => m.absen['${j['id']}_$tgl'];
    return [
      Kartu(judul: 'Hari ini, ${L.namaHari[L.hariDari(tgl)]}', anak: [
        if (slot.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Text(semuaLibur ? '${m.libur(tgl, m.kelas.first)}. Tidak ada pelajaran hari ini.' : 'Tidak ada jadwal ${m.nama} hari ini.', style: const TextStyle(color: Warna.redup)),
          ),
        for (final j in slot)
          _Baris(
            key: Key('jadwal-${j['id']}'),
            judul: 'Kelas ${j['kelas']}',
            ket: '${_jamNama(j['jam'])}, ${L.teksJam(j['jam'])}',
            pil: d(j) == null ? const Pil('Isi absen', nada: 'blue') : ('${d(j)!['materi'] ?? ''}'.isEmpty ? const Pil('Isi jurnal', nada: 'gold') : const Pil('Selesai')),
            ketuk: () => buka(d(j) != null && '${d(j)!['materi'] ?? ''}'.isEmpty
                ? LayarJurnal(mapel: m.id, jid: '${j['id']}', kelas: '${j['kelas']}', tanggal: tgl)
                : LayarAbsenKelas(mapel: m.id, jid: '${j['id']}', kelas: '${j['kelas']}', tanggal: tgl)),
          ),
        if (!semuaLibur) Center(child: TextButton(key: const Key('mapel-luar'), onPressed: () => buka(LayarPilihKelas(mapel: m.id)), child: const Text('Absen di luar jadwal', style: TextStyle(fontWeight: FontWeight.w700)))),
      ]),
      DenganToko(
        kol: const [...kolSilabus, 'absenKelas', 'izinGuru'],
        isi: (_) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          KartuIsian(judul: 'Belum selesai', buka: buka, isi: kurangPertemuan(Data.aktif!.id, (dari: L.addDays(tgl, -14), sampai: L.addDays(tgl, -1), label: ''), mapel: m.id)),
          Kartu(judul: 'Kelas saya', anak: [
            if (m.kelas.isEmpty) const Text('Akun ini belum mengampu kelas untuk mapel ini.'),
            for (final k in m.kelas) _KelasSaya(m: m, kelas: k, buka: buka),
          ]),
          MenuBaris([
            barisMenu('Jurnal yang sudah diisi', () => buka(LayarJurnalPilih(mapel: m.id))),
            barisMenu('Semua silabus', () => buka(LayarSilabus(mapel: m.id)), ket: jumlahRevisi(m.id) == 0 ? '' : '${jumlahRevisi(m.id)} perlu diperbaiki'),
            barisMenu('Izin tidak mengajar', () => buka(const LayarIzinGuru())),
          ]),
        ]),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          Kepala(bantuan: 'mapel', judul: 'Mapel ${mapelBawaan[widget.mapel] ?? widget.mapel}', sub: '${Data.aktif!.nama}${m == null ? '' : ' · Kelas ${m!.kelas.join(', ')}'}'),
          const BarStatus(['santriEdit', 'absenKelas', 'jadwal', 'kalender', 'izin', 'silabus']),
          Expanded(child: badan(_isi)),
        ]),
      );
}

/// Satu kelas dengan tiga pintu: nilai, silabus, dan laporannya.
class _KelasSaya extends StatelessWidget {
  const _KelasSaya({required this.m, required this.kelas, required this.buka});
  final Mapel m;
  final String kelas;
  final void Function(Widget) buka;

  @override
  Widget build(BuildContext context) {
    final (kata, nada) = progresSilabus(m.id, kelas).nada;
    final merah = nada == 'red';
    Widget tombol(String t, Widget Function() ke, [bool awas = false]) => Expanded(
          child: OutlinedButton(
            key: Key('mapel-$t-$kelas'),
            onPressed: () => buka(ke()),
            style: OutlinedButton.styleFrom(minimumSize: const Size(0, 44), padding: const EdgeInsets.symmetric(horizontal: 4), foregroundColor: awas ? WarnaDasar.merah : null, side: awas ? const BorderSide(color: WarnaDasar.merah) : null),
            child: Text(t, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
          ),
        );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text('Kelas $kelas', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
          Text('${m.santriKelas(kelas).length} santri', style: const TextStyle(fontSize: 13, color: Warna.redup)),
        ]),
        const SizedBox(height: 6),
        Row(children: [
          tombol('Nilai', () => LayarNilaiMapel(mapel: m.id, kelas: kelas)),
          const SizedBox(width: 8),
          tombol('Silabus', () => LayarSilabusEdit(mapel: m.id, kelas: kelas), merah),
          const SizedBox(width: 8),
          tombol('Laporan', () => LayarLaporanKelas(mapel: m.id, kelas: kelas)),
        ]),
        if (merah) Padding(padding: const EdgeInsets.only(top: 4), child: Text('Silabus: ${kata.toLowerCase()}', style: const TextStyle(fontSize: 13, color: WarnaDasar.merah, fontWeight: FontWeight.w600))),
      ]),
    );
  }
}

class LayarPilihKelas extends StatefulWidget {
  const LayarPilihKelas({super.key, required this.mapel});
  final String mapel;

  @override
  State<LayarPilihKelas> createState() => _LayarPilihKelasState();
}

class _LayarPilihKelasState extends State<LayarPilihKelas> with _Muat {
  @override
  String get idMapel => widget.mapel;

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          Kepala(bantuan: 'absenKelasPilih', judul: 'Pilih kelas', sub: 'Absen kelas ${mapelBawaan[widget.mapel] ?? widget.mapel}'),
          const BarStatus(['santriEdit', 'absenKelas', 'jadwal', 'kalender', 'izin', 'silabus']),
          Expanded(
            child: badan((m) => [
                  Kartu(anak: [
                    if (m.kelas.isEmpty) const Text('Akun ini belum mengampu kelas untuk mapel ini.'),
                    for (final k in m.kelas)
                      _Baris(
                        key: Key('kelas-$k'),
                        judul: 'Kelas $k',
                        ket: '${m.santriKelas(k).length} santri',
                        ketuk: () => buka(LayarAbsenKelas(mapel: m.id, jid: 'luar-${m.id}-$k', kelas: k, tanggal: ymd(Data.sekarang()))),
                      ),
                  ]),
                ]),
          ),
        ]),
      );
}

class LayarAbsenKelas extends StatefulWidget {
  const LayarAbsenKelas({super.key, required this.mapel, required this.jid, required this.kelas, required this.tanggal});
  final String mapel, jid, kelas, tanggal;

  @override
  State<LayarAbsenKelas> createState() => _LayarAbsenKelasState();
}

class _LayarAbsenKelasState extends State<LayarAbsenKelas> with _Muat {
  final status = <String, String>{};
  bool koreksi = false, menyimpan = false;

  @override
  String get idMapel => widget.mapel;

  Dok? get ada => m?.absen['${widget.jid}_${widget.tanggal}'];

  List<String> get opsi => opsiAbsen(widget.tanggal);
  String get _jam => DataMapel.jamJadwal(m!, widget.jid, widget.tanggal);
  Dok? _kunci(String sid) => m!.surat.pada(sid, widget.tanggal, _jam);

  @override
  void sesudahMuat() {
    status
      ..clear()
      ..addEntries([for (final s in m!.santriKelas(widget.kelas)) MapEntry(s.id, statusSurat(_kunci(s.id)) ?? m!.surat.isian(ada, s.id) ?? (ada == null || koreksi ? m!.surat.awal(s.id, widget.tanggal, _jam) : '-'))]);
  }

  Future<void> _simpan() async {
    setState(() => menyimpan = true);
    final ubah = koreksi;
    try {
      final masuk = Antrean.masuk;
      await DataMapel.simpanAbsen(widget.jid, widget.kelas, widget.mapel, widget.tanggal, Map.of(status),
          lama: ubah ? ada : null, surat: m!.surat, jam: _jam, ket: 'Absen kelas ${widget.kelas} ${m!.nama} ${widget.tanggal}');
      HapticFeedback.mediumImpact();
      koreksi = false;
      await muat();
      if (mounted) {
        pesan(context, kabarSimpan(ubah ? 'Absen kelas diperbarui' : 'Absen kelas tersimpan, jurnal bisa diisi di menu Jurnal Mengajar', masuk));
      }
    } catch (e) {
      debugPrint('absen kelas: $e');
      if (e is IsianBentrok) await muat();
      if (mounted) pesan(context, kabarGagal(e));
    }
    if (mounted) setState(() => menyimpan = false);
  }

  List<Widget> _isi(Mapel m) {
    final santri = m.santriKelas(widget.kelas);
    final d = ada;
    final libur = d == null ? m.libur(widget.tanggal, widget.kelas) : null;
    if (libur != null) return [Keadaan('$libur. Tidak ada KBM, jadi absen kelas tidak diisi.', ikon: Icons.event_busy_outlined)];
    Widget hitung() => HitungAbsen(status.values, opsi);
    if (d != null && !koreksi) {
      final ts = DateTime.fromMillisecondsSinceEpoch((d['ts'] as num?)?.toInt() ?? 0, isUtc: true).add(const Duration(hours: 7));
      final materi = '${d['materi'] ?? ''}';
      return [
        KartuSelesai(
          key: const Key('kelas-sudah'),
          judul: 'Absen kelas ${widget.kelas} sudah diisi',
          ket: 'Diisi ${m.staf[d['guru']]?['pendek'] ?? 'Ustadz'} pukul ${jamTeks(ts.hour * 60 + ts.minute)}',
        ),
        Kartu(anak: [
          hitung(),
          for (final s in santri)
            if (namaStatus[status[s.id]] != null && status[s.id] != 'H')
              Padding(padding: const EdgeInsets.only(top: 10), child: Text('${s.nama} · ${_kunci(s.id) == null ? namaStatus[status[s.id]] : ketSurat(_kunci(s.id))}', style: TextStyle(color: warnaNada(nadaAbsen[status[s.id]]!).$2, fontWeight: FontWeight.w700))),
        ]),
        Kartu(judul: 'Jurnal mengajar', anak: [
          Text(materi.isEmpty ? 'Materi belum diisi' : materi),
          if ('${d['target'] ?? ''}'.isNotEmpty) Text('Target: ${d['target']}', style: const TextStyle(color: Warna.redup)),
          const SizedBox(height: 8),
          FilledButton.tonal(
            key: const Key('isi-jurnal'),
            onPressed: () => buka(LayarJurnal(mapel: m.id, jid: widget.jid, kelas: widget.kelas, tanggal: widget.tanggal)),
            child: Text(materi.isEmpty ? 'Isi jurnal' : 'Ubah jurnal'),
          ),
        ]),
        if (Data.bolehUbah(d))
          TextButton.icon(key: const Key('kelas-ubah'), onPressed: () => setState(() {
              koreksi = true;
              sesudahMuat();
            }), icon: const Icon(Icons.edit_outlined), label: const Text('Koreksi absen')),
      ];
    }
    return [
      if (d == null) PetunjukAbsen(telat: opsi.contains('T')),
      Padding(padding: const EdgeInsets.only(bottom: 10), child: hitung()),
      Kartu(judul: '${santri.length} santri', anak: [
        if (santri.isEmpty) const Text('Belum ada santri di kelas ini.'),
        for (final s in santri)
          BarisAbsen(awalan: 'kelas-', id: s.id, nama: s.nama, nilai: status[s.id], opsi: opsi, kunci: ketSurat(_kunci(s.id)), ubah: (v) => setState(() => status[s.id] = v)),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final bisa = m != null && galat.isEmpty && (ada == null || koreksi) && status.isNotEmpty && (ada != null || m!.libur(widget.tanggal, widget.kelas) == null);
    return Scaffold(
      body: Column(children: [
        Kepala(bantuan: 'absenKelas', judul: '${koreksi ? 'Koreksi ' : ''}Absen Kelas ${widget.kelas}', sub: '${mapelBawaan[widget.mapel] ?? widget.mapel} · ${_tglTeks(widget.tanggal)}'),
        const BarStatus(['santriEdit', 'absenKelas', 'jadwal', 'kalender', 'izin', 'silabus']),
        Expanded(child: badan(_isi)),
      ]),
      bottomNavigationBar: !bisa
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: FilledButton.icon(
                  key: const Key('kelas-simpan'),
                  onPressed: menyimpan ? null : _simpan,
                  icon: const Icon(Icons.check, size: 19),
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                  label: Text(koreksi ? 'Simpan perubahan' : labelSimpanAbsen('Simpan absen', status.values), textAlign: TextAlign.center),
                ),
              ),
            ),
    );
  }
}

class LayarJurnalPilih extends StatefulWidget {
  const LayarJurnalPilih({super.key, required this.mapel});
  final String mapel;

  @override
  State<LayarJurnalPilih> createState() => _LayarJurnalPilihState();
}

class _LayarJurnalPilihState extends State<LayarJurnalPilih> with _Muat {
  @override
  String get idMapel => widget.mapel;

  List<Widget> _isi(Mapel m) {
    final tgl = ymd(Data.sekarang());
    final semua = m.pertemuan(tgl);
    final kosong = [for (final d in semua) if ('${d['materi'] ?? ''}'.isEmpty) d];
    final isi = [for (final d in semua) if ('${d['materi'] ?? ''}'.isNotEmpty) d];
    final belumAbsen = [for (final j in m.slot(tgl)) if (m.absen['${j['id']}_$tgl'] == null) j];
    Widget baris(Dok d) {
      final jam = jadwalHari('${d['tanggal']}', m.jadwal, m.kalender).where((j) => j['id'] == d['jadwal']).firstOrNull?['jam'];
      final materi = '${d['materi'] ?? ''}';
      return _Baris(
        key: Key('jurnal-${d['jadwal']}_${d['tanggal']}'),
        judul: 'Kelas ${d['kelas']}',
        ket: '${_tglTeks('${d['tanggal']}')} · ${_jamNama(jam)}${materi.isEmpty ? '' : ' · $materi'}',
        pil: materi.isEmpty ? const Pil('Isi jurnal', nada: 'gold') : const Pil('Terisi'),
        ketuk: () => buka(LayarJurnal(mapel: m.id, jid: '${d['jadwal']}', kelas: '${d['kelas']}', tanggal: '${d['tanggal']}')),
      );
    }

    return [
      Kartu(judul: 'Belum diisi (${kosong.length})', anak: [
        if (kosong.isEmpty) const Text('Semua jurnal sudah diisi.'),
        for (final d in kosong) baris(d),
      ]),
      if (belumAbsen.isNotEmpty)
        Kartu(judul: 'Jadwal hari ini: absen dulu', anak: [
          const Text('Jurnal diisi setelah absen kelas pada pertemuan tersebut.', style: TextStyle(color: Warna.redup, fontSize: 13)),
          for (final j in belumAbsen)
            _Baris(
              judul: 'Kelas ${j['kelas']}',
              ket: '${_jamNama(j['jam'])} ${jamBawaan[j['jam']]?.$2 ?? ''}',
              pil: const Pil('Isi absen', nada: 'blue'),
              ketuk: () => buka(LayarAbsenKelas(mapel: m.id, jid: '${j['id']}', kelas: '${j['kelas']}', tanggal: tgl)),
            ),
        ]),
      if (isi.isNotEmpty) Kartu(judul: 'Sudah diisi (${isi.length})', anak: [for (final d in isi) baris(d)]),
    ];
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          Kepala(bantuan: 'jurnalPilih', judul: 'Jurnal Mengajar', sub: '${mapelBawaan[widget.mapel] ?? widget.mapel} · 14 hari terakhir'),
          const BarStatus(['santriEdit', 'absenKelas', 'jadwal', 'kalender', 'izin', 'silabus']),
          Expanded(child: badan(_isi)),
        ]),
      );
}

class LayarJurnal extends StatefulWidget {
  const LayarJurnal({super.key, required this.mapel, required this.jid, required this.kelas, required this.tanggal});
  final String mapel, jid, kelas, tanggal;

  @override
  State<LayarJurnal> createState() => _LayarJurnalState();
}

class _LayarJurnalState extends State<LayarJurnal> with _Muat {
  final materi = TextEditingController(), target = TextEditingController(), metode = TextEditingController(), catatan = TextEditingController();
  final per = <String, String>{}; // id materi silabus → ketercapaiannya
  bool menyimpan = false, terisi = false;

  @override
  String get idMapel => widget.mapel;

  Dok? get ada => m?.absen['${widget.jid}_${widget.tanggal}'];
  List<Map<String, dynamic>> get butir => [
        for (final b in (m?.silabus[m!.idSilabus(widget.kelas, widget.tanggal)]?['butir'] as List?) ?? const []) (b as Map).cast<String, dynamic>()
      ];

  @override
  void sesudahMuat() {
    final d = ada;
    if (d == null || terisi) return; // jangan menimpa ketikan yang sedang berjalan
    terisi = true;
    final dipilih = [for (final x in (d['silabus'] as List?) ?? const []) '$x'], capai = (d['capaiPer'] as Map?) ?? const {};
    String isi(Object? a, Object? b) => '${a ?? ''}'.isNotEmpty ? '$a' : '${b ?? ''}'.isNotEmpty ? '$b' : 'tuntas';
    per.addAll({for (final x in dipilih) x: isi(capai[x], d['capai'])});
    materi.text = _awalTulis(d, dipilih);
    target.text = '${d['target'] ?? ''}';
    metode.text = '${d['metode'] ?? ''}';
    catatan.text = '${d['catatanKelas'] ?? ''}';
  }

  /// Tulisan sendiri; materi yang dulu dipilih tetapi sudah tidak ada di silabus pindah ke sini, tidak hilang dari jurnal.
  String _awalTulis(Dok d, List<String> dipilih) {
    final b = butir, semua = '${d['materi'] ?? ''}', ids = {for (final x in b) '${x['id']}'};
    if (dipilih.isEmpty || b.isEmpty) return semua;
    if (dipilih.every(ids.contains)) return '${d['materiLain'] ?? ''}';
    final t = [for (final x in b) if (dipilih.contains('${x['id']}')) '${x['materi']}'].fold(semua, (a, x) => a.replaceFirst(x, ''));
    return t.split(';').map((x) => x.trim()).where((x) => x.isNotEmpty).join('; ');
  }

  String get _tulis => materi.text.replaceAll(RegExp(r'\s*\n+\s*'), '; ').trim();
  List<String> _pilihan(List<Dok> b) => b.isEmpty ? per.keys.toList() : [for (final x in b) if (per.containsKey('${x['id']}')) '${x['id']}'];

  @override
  void dispose() {
    materi.dispose();
    target.dispose();
    metode.dispose();
    catatan.dispose();
    super.dispose();
  }

  Future<void> _simpan() async {
    final b = butir;
    final dipilih = _pilihan(b), tulis = _tulis;
    final capaiPer = {for (final x in dipilih) x: per[x]!}, gabung = susunMateri(b, dipilih, tulis);
    if (gabung.isEmpty) return pesan(context, b.isEmpty ? 'Materi wajib diisi' : 'Pilih dari silabus atau tulis sendiri materinya');
    setState(() => menyimpan = true);
    final masuk = Antrean.masuk;
    try {
      await DataMapel.simpanJurnal(widget.jid, widget.kelas, widget.tanggal, {
        'materi': gabung,
        'target': target.text.trim(),
        'materiLain': tulis,
        'silabus': dipilih,
        'tema': temaDari(b, dipilih),
        'capaiPer': capaiPer,
        'capai': ringkasCapai(capaiPer),
        'metode': metode.text.trim(),
        'catatanKelas': catatan.text.trim(),
      }, cur: ada!, ket: 'Jurnal kelas ${widget.kelas} ${m!.nama} ${widget.tanggal}');
      HapticFeedback.mediumImpact();
      if (!mounted) return;
      pesan(context, kabarSimpan('Jurnal tersimpan', masuk));
      Navigator.of(context).pop();
    } catch (e) {
      debugPrint('jurnal: $e');
      if (mounted) {
        pesan(context, kabarGagal(e));
        setState(() => menyimpan = false);
      }
    }
  }

  /// Dua cara yang sejajar: pilih dari silabus, tulis sendiri, atau keduanya.
  Widget _kartuMateri(Mapel m, List<Dok> b) {
    final dipilih = _pilihan(b), tulis = _tulis, gabung = susunMateri(b, dipilih, tulis);
    // yang ditulis sendiri ternyata ada di silabus: diberi tahu, supaya kemajuan silabus tidak berubah diam-diam
    final kembar = b.where((x) => !dipilih.contains('${x['id']}') && tulis.split(';').any((t) => samaMateri(t, x['materi']))).firstOrNull;
    const kecil = TextStyle(fontSize: 13, height: 1.45, color: Warna.redup), judul = TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700);
    return Kartu(judul: 'Materi yang diajarkan', anak: [
      const Text('Pilih dari silabus, tulis sendiri, atau keduanya.', style: kecil),
      const SizedBox(height: 12),
      Row(children: [const Expanded(child: Text('Dari silabus', style: judul)), if (dipilih.isNotEmpty) Text('${dipilih.length} dipilih', style: kecil)]),
      const SizedBox(height: 8),
      PilihButir(mapel: m.id, kelas: widget.kelas, tanggal: widget.tanggal, pilih: per, ubah: (v) => setState(() => per..clear()..addAll(v))),
      const SizedBox(height: 10),
      const Text('Tulis sendiri', style: judul),
      const SizedBox(height: 8),
      TextField(key: const Key('jurnal-materi'), controller: materi, minLines: 2, maxLines: 4, inputFormatters: [LengthLimitingTextInputFormatter(300)], onChanged: (_) => setState(() {}), decoration: hiasIsian('Misal: latihan soal, variasi, atau materi tambahan')),
      const SizedBox(height: 6),
      if (kembar == null)
        const Text('Tercatat di jurnal, tetapi tidak menambah kemajuan silabus.', style: kecil)
      else ...[
        Text('“${kembar['materi']}” ada di silabus${dipilih.isEmpty ? ', jadi ikut dihitung tuntas.' : '. Pilih dari silabus supaya ikut dihitung.'}', style: kecil),
        TextButton(
          key: const Key('jurnal-pindah'),
          style: TextButton.styleFrom(padding: EdgeInsets.zero),
          onPressed: () => setState(() {
            per['${kembar['id']}'] = 'tuntas';
            materi.text = [for (final t in tulis.split(';')) if (!samaMateri(t, kembar['materi'])) t.trim()].join('; ');
          }),
          child: const Text('Pindahkan ke pilihan silabus'),
        ),
      ],
      if (dipilih.isNotEmpty && tulis.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text.rich(TextSpan(text: 'Tercatat: ', children: [TextSpan(text: gabung, style: const TextStyle(fontWeight: FontWeight.w700))]), style: kecil)),
    ]);
  }

  Widget _isian(Key k, TextEditingController c, String label, String contoh, {int baris = 1, int? maks}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: TextField(
          key: k,
          controller: c,
          minLines: baris,
          maxLines: baris == 1 ? 1 : 4,
          inputFormatters: [if (maks != null) LengthLimitingTextInputFormatter(maks)],
          decoration: InputDecoration(labelText: label, hintText: contoh, border: OutlineInputBorder(borderRadius: BorderRadius.circular(12))),
        ),
      );

  List<Widget> _isi(Mapel m) {
    if (ada == null) {
      return [
        Keadaan('Absen kelas untuk pertemuan ini belum diisi. Isi absen dulu, lalu jurnal.',
            aksi: 'Isi absen kelas', ketuk: () => buka(LayarAbsenKelas(mapel: m.id, jid: widget.jid, kelas: widget.kelas, tanggal: widget.tanggal))),
      ];
    }
    final b = butir;
    return [
      DenganToko(
        kol: kolSilabus,
        isi: (_) {
          void silabus() => buka(LayarSilabusEdit(mapel: m.id, kelas: widget.kelas, smt: smtKode(widget.tanggal)));
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Kartu(anak: [KartuProgres(mapel: m.id, kelas: widget.kelas, smt: smtKode(widget.tanggal), judul: 'Silabus kelas ${widget.kelas}', ketuk: silabus)]),
            if (b.isEmpty) ...[
              const Catatan('Silabus semester ini belum berisi materi.'),
              if (bolehUbahSilabus(m.id, widget.kelas)) Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: silabus, child: const Text('Buat silabus'))),
            ] else
              _kartuMateri(m, b),
          ]);
        },
      ),
      Kartu(judul: 'Jurnal mengajar', anak: [
        if (b.isEmpty) _isian(const Key('jurnal-materi'), materi, 'Materi yang diajarkan', 'Misal: Descriptive text'),
        _isian(const Key('jurnal-target'), target, 'Target untuk siswa', 'Misal: siswa mampu menyusun 1 paragraf', baris: 2),
        _isian(const Key('jurnal-metode'), metode, 'Metode (boleh kosong)', 'Misal: praktik, diskusi', maks: 80),
        _isian(const Key('jurnal-catatan'), catatan, 'Catatan kelas (boleh kosong, tanpa nama santri)', 'Keadaan kelas secara umum', maks: 160),
      ]),
      FilledButton.icon(
        key: const Key('jurnal-simpan'),
        onPressed: menyimpan ? null : _simpan,
        icon: const Icon(Icons.check, size: 19),
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
        label: Text('${ada?['materi'] ?? ''}'.isEmpty ? 'Simpan jurnal' : 'Simpan perubahan'),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          Kepala(bantuan: 'jurnalKelas', judul: 'Jurnal Kelas ${widget.kelas}', sub: '${mapelBawaan[widget.mapel] ?? widget.mapel} · ${_tglTeks(widget.tanggal)}'),
          const BarStatus(['santriEdit', 'absenKelas', 'jadwal', 'kalender', 'izin', 'silabus']),
          Expanded(child: badan(_isi, kunci: const Key('jurnal-daftar'))),
        ]),
      );
}
