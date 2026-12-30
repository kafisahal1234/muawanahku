// Menu Mapel: absen kelas dan jurnal mengajar (src/s_mapel.js).
import 'package:flutter/services.dart';

import 'absen.dart';
import 'alat_layar.dart' show Catatan, DenganToko;
import 'bagian.dart';
import 'beranda.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_izin_guru.dart';
import 'layar_nilai.dart';
import 'layar_rekap.dart';
import 'layar_silabus.dart';
import 'material.dart';
import 'silabus.dart';
import 'lembar_absen.dart';
import 'mutabaah.dart';
import 'tema.dart';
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

  Widget badan(List<Widget> Function(Mapel) isi, {Key? kunci}) => m == null && galat.isEmpty
      ? const Center(child: CircularProgressIndicator())
      : ListView(key: kunci, padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + ruangBawah(context)), children: [
          if (galat.isNotEmpty) Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat) else ...kartuTerpotong(isi(m!)),
        ]);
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
    final tgl = ymd(Data.sekarang());
    final slot = m.slot(tgl);
    Dok? d(Dok j) => m.absen['${j['id']}_$tgl'];
    final absen = slot.where((j) => d(j) != null).length;
    final jurnal = slot.where((j) => '${d(j)?['materi'] ?? ''}'.isNotEmpty).length;
    final kosong = m.pertemuan(tgl).where((x) => '${x['materi'] ?? ''}'.isEmpty).length;
    final semuaLibur = m.kelas.isNotEmpty && m.kelas.every((k) => m.libur(tgl, k) != null);
    return [
      Kartu(judul: 'Jadwal mengajar hari ini', anak: [
        Text('$absen dari ${slot.length} absen · $jurnal dari ${slot.length} jurnal', style: const TextStyle(color: Warna.redup, fontSize: 13)),
        if (slot.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text(semuaLibur ? '${m.libur(tgl, m.kelas.first)} · tidak ada KBM hari ini.' : 'Tidak ada jadwal ${m.nama} hari ini.'),
          ),
        for (final j in slot)
          _Baris(
            key: Key('jadwal-${j['id']}'),
            judul: '${m.nama} · ${j['kelas']}',
            ket: '${_jamNama(j['jam'])} ${jamBawaan[j['jam']]?.$2 ?? ''} · ${m.santriKelas('${j['kelas']}').length} santri',
            pil: d(j) == null ? const Pil('Isi absen', nada: 'blue') : ('${d(j)!['materi'] ?? ''}'.isEmpty ? const Pil('Isi jurnal', nada: 'gold') : const Pil('Selesai')),
            ketuk: () => buka(d(j) != null && '${d(j)!['materi'] ?? ''}'.isEmpty
                ? LayarJurnal(mapel: m.id, jid: '${j['id']}', kelas: '${j['kelas']}', tanggal: tgl)
                : LayarAbsenKelas(mapel: m.id, jid: '${j['id']}', kelas: '${j['kelas']}', tanggal: tgl)),
          ),
        if (!semuaLibur)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: OutlinedButton.icon(onPressed: () => buka(LayarPilihKelas(mapel: m.id)), icon: const Icon(Icons.add), label: const Text('Absen di luar jadwal'), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48))),
          ),
      ]),
      Kartu(judul: 'Menu', anak: [
        DeretUbin(anak: [
          Ubin(label: 'Absen Kelas', ikon: 'checksq', warna: 'blue', ketuk: () => buka(LayarPilihKelas(mapel: m.id))),
          Ubin(label: 'Jurnal Mengajar', ikon: 'bookopen', warna: 'green', angka: kosong, ketuk: () => buka(LayarJurnalPilih(mapel: m.id))),
          for (final (t, i, w) in const [
            ('Silabus', 'file', 'indigo'),
            ('Input Nilai', 'edit', 'orange'),
            ('Rekap Kelas', 'chart', 'teal'),
            ('Izin Guru', 'briefcase', 'slate'),
          ])
            Ubin(
              key: Key('mapel-$t'),
              label: t,
              ikon: i,
              warna: w,
              ketuk: () => buka(switch (t) {
                'Silabus' => LayarSilabus(mapel: m.id),
                'Input Nilai' => LayarNilaiPilih(mapel: m.id),
                'Rekap Kelas' => const LayarRekapMapel(milikSaya: true),
                _ => const LayarIzinGuru(),
              }),
            ),
        ]),
      ]),
      if (m.kelas.isNotEmpty)
        DenganToko(
          kol: kolSilabus,
          isi: (_) => Kartu(judul: 'Silabus kelas Anda', kanan: jumlahRevisi(m.id) == 0 ? null : Pil('${jumlahRevisi(m.id)} perlu diperbaiki', nada: 'red'), anak: [
            for (final k in m.kelas) KartuProgres(mapel: m.id, kelas: k, ketuk: () => buka(LayarSilabusEdit(mapel: m.id, kelas: k))),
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

  String _awal(String sid) {
    final hariIni = ymd(Data.sekarang());
    if (izinPadaTanggal(sid, widget.tanggal, m!.izin.values, hariIni)) return 'I';
    return sakitPadaTanggal(sid, widget.tanggal, m!.sakit.values) ? 'S' : 'H';
  }

  @override
  void sesudahMuat() {
    final lama = ada?['status'] as Map?;
    status
      ..clear()
      ..addEntries([for (final s in m!.santriKelas(widget.kelas)) MapEntry(s.id, '${lama?[s.id] ?? _awal(s.id)}')]);
  }

  Future<void> _simpan() async {
    setState(() => menyimpan = true);
    final ubah = koreksi;
    try {
      final masuk = Antrean.masuk;
      await DataMapel.simpanAbsen(widget.jid, widget.kelas, widget.mapel, widget.tanggal, Map.of(status),
          lama: ubah ? ada : null, ket: 'Absen kelas ${widget.kelas} ${m!.nama} ${widget.tanggal}');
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
    Widget hitung() => Wrap(spacing: 6, runSpacing: 6, children: [
          for (final (k, nada) in const [('H', 'green'), ('S', 'blue'), ('I', 'gold'), ('A', 'red')]) Pil('${namaStatus[k]} ${status.values.where((v) => v == k).length}', nada: nada),
        ]);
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
            if (status[s.id] != 'H')
              Padding(padding: const EdgeInsets.only(top: 10), child: Text('${s.nama} · ${namaStatus[status[s.id]] ?? '-'}', style: TextStyle(color: warnaAbsen[status[s.id]], fontWeight: FontWeight.w700))),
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
          TextButton.icon(key: const Key('kelas-ubah'), onPressed: () => setState(() => koreksi = true), icon: const Icon(Icons.edit_outlined), label: const Text('Koreksi absen')),
      ];
    }
    return [
      Padding(padding: const EdgeInsets.only(bottom: 10), child: hitung()),
      Kartu(judul: '${santri.length} santri', anak: [
        if (santri.isEmpty) const Text('Belum ada santri di kelas ini.'),
        for (final s in santri)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(s.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
              const SizedBox(height: 4),
              Wrap(spacing: 8, children: [
                for (final k in statusAbsen)
                  ChoiceChip(
                    key: Key('kelas-${s.id}-$k'),
                    label: Text(namaStatus[k]!),
                    selected: status[s.id] == k,
                    showCheckmark: false,
                    selectedColor: warnaAbsen[k],
                    labelStyle: TextStyle(fontWeight: FontWeight.w700, color: status[s.id] == k ? Colors.white : Warna.tinta),
                    onSelected: (_) => setState(() => status[s.id] = k),
                  ),
              ]),
            ]),
          ),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final bisa = m != null && galat.isEmpty && (ada == null || koreksi) && status.isNotEmpty && (ada != null || m!.libur(widget.tanggal, widget.kelas) == null);
    final tidak = status.values.where((v) => v != 'H').length;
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
                  label: Text(koreksi ? 'Simpan perubahan' : 'Simpan absen · ${status.length - tidak} hadir${tidak > 0 ? ', $tidak tidak' : ''}', textAlign: TextAlign.center),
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
    materi.text = dipilih.isEmpty ? '${d['materi'] ?? ''}' : (butir.isEmpty ? '${d['materi'] ?? ''}' : '${d['materiLain'] ?? ''}');
    target.text = '${d['target'] ?? ''}';
    metode.text = '${d['metode'] ?? ''}';
    catatan.text = '${d['catatanKelas'] ?? ''}';
  }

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
    final dipilih = b.isEmpty ? per.keys.toList() : [for (final x in b) if (per.containsKey('${x['id']}')) '${x['id']}'];
    final capaiPer = {for (final x in dipilih) x: per[x]!}, gabung = susunMateri(b, dipilih, materi.text);
    if (gabung.isEmpty) return pesan(context, b.isEmpty ? 'Materi wajib diisi' : 'Pilih materi dari silabus atau tulis materinya');
    setState(() => menyimpan = true);
    final masuk = Antrean.masuk;
    try {
      await DataMapel.simpanJurnal(widget.jid, widget.kelas, widget.tanggal, {
        'materi': gabung,
        'target': target.text.trim(),
        'materiLain': materi.text.trim(),
        'silabus': dipilih,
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
              Kartu(judul: 'Materi yang diajarkan', anak: [
                PilihButir(mapel: m.id, kelas: widget.kelas, tanggal: widget.tanggal, pilih: per, ubah: (v) => setState(() => per..clear()..addAll(v))),
              ]),
          ]);
        },
      ),
      Kartu(judul: 'Jurnal mengajar', anak: [
        _isian(const Key('jurnal-materi'), materi, b.isEmpty ? 'Materi yang diajarkan' : 'Materi di luar silabus (boleh kosong)', 'Misal: Descriptive text'),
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
