// Isian mutaba'ah ibadah & adab per santri, isi menyusul, dan hari tidak dinilai (src/s_asrama.js).
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'absen.dart';
import 'bagian.dart';
import 'beranda.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'mutabaah.dart';
import 'waktu.dart';
import 'tema.dart';

class LayarMutabaah extends StatefulWidget {
  const LayarMutabaah({super.key, this.tanggal});
  final String? tanggal; // isi menyusul

  @override
  State<LayarMutabaah> createState() => _LayarMutabaahState();
}

class _LayarMutabaahState extends State<LayarMutabaah> {
  Asrama? a;
  bool memuat = true, menyimpan = false, ubah = false;
  String galat = '', sid = '';
  late String tgl = widget.tanggal ?? ymd(Data.sekarang());
  final ib = <int>{}, ad = <int>{};
  final gulir = ScrollController();

  String get _hariIni => ymd(Data.sekarang());

  @override
  void initState() {
    super.initState();
    _muat();
  }

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    try {
      a = await DataAsrama.muat();
      galat = '';
      final x = a;
      if (x != null && x.santri.isNotEmpty) {
        if (!x.santri.any((s) => s.id == sid)) sid = (_perlu(x).firstOrNull ?? x.santri.first).id;
        _isiForm();
      }
    } catch (e) {
      debugPrint('mutabaah: $e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  String? _alasan(Asrama a, String id, String t) {
    final td = mutTidakDinilai(a.dok, t, a.mutLibur, a.izinGuru.values);
    if (td != null) return td.alasan;
    if (izinPadaTanggal(id, t, a.izin.values, _hariIni)) return 'Santri sedang izin';
    return sakitPadaTanggal(id, t, a.sakit.values) ? 'Santri sakit' : null;
  }

  Dok? _ada(String id, String t) => a!.mutabaah['${id}_$t'];
  List<Santri> _perlu(Asrama x, [String? t]) => [for (final s in x.santri) if (x.mutabaah['${s.id}_${t ?? tgl}'] == null && _alasan(x, s.id, t ?? tgl) == null) s];

  void _isiForm() {
    final ex = _ada(sid, tgl);
    ib
      ..clear()
      ..addAll([for (final i in (ex?['ibadah'] as List?) ?? const []) (i as num).toInt()]);
    ad
      ..clear()
      ..addAll([for (final i in (ex?['adab'] as List?) ?? const []) (i as num).toInt()]);
  }

  void _pilih(String id) {
    setState(() {
      sid = id;
      ubah = false;
      _isiForm();
    });
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  Santri get _santri => a!.santri.firstWhere((s) => s.id == sid);
  String _panggilan(Santri s) => '${s.data['panggilan'] ?? s.nama.split(' ').first}';

  /// Indeks ibadah yang tercentang: pilihan ustadz ditimpa isian otomatis dari absen halaqah.
  Set<int> _ibadahJadi(List<(String, int)> berlaku, Map<int, bool?> auto) {
    final hasil = {...ib};
    auto.forEach((i, v) {
      if (v == true) hasil.add(i);
      if (v == false) hasil.remove(i);
    });
    final ada = {for (final b in berlaku) b.$2};
    return hasil.intersection(ada);
  }

  Future<void> _simpan(List<(String, int)> berlaku, Map<int, bool?> auto) async {
    if (menyimpan) return;
    setState(() => menyimpan = true);
    final s = _santri;
    final lama = _ada(sid, tgl);
    try {
      final baru = await DataAsrama.simpanMutabaah(s, tgl, _ibadahJadi(berlaku, auto).toList()..sort(), ad.toList()..sort(), lama, menyusul: lama == null && tgl.compareTo(_hariIni) < 0);
      HapticFeedback.mediumImpact();
      await _muat();
      if (!mounted) return;
      pesan(context, !baru ? 'Sudah diisi lebih dulu. Isian Anda tidak disimpan.' : (lama == null ? 'Mutaba\'ah ${_panggilan(s)} tersimpan' : 'Mutaba\'ah diperbarui'));
      ubah = false;
      if (baru && lama == null) {
        final y0 = a!;
        final sisa = _perlu(y0);
        final i = y0.santri.indexWhere((y) => y.id == s.id);
        final berikut = [...y0.santri.skip(i + 1), ...y0.santri.take(i < 0 ? 0 : i)].where((y) => sisa.any((z) => z.id == y.id)).firstOrNull;
        if (berikut != null) _pilih(berikut.id);
      }
    } catch (e) {
      debugPrint('simpan mutabaah: $e');
      if (mounted) pesan(context, 'Belum tersimpan. Periksa internet lalu coba lagi.');
    }
    if (mounted) setState(() => menyimpan = false);
  }

  Future<void> _hapus() async {
    final s = _santri;
    final lama = _ada(sid, tgl);
    if (lama == null || !await yakin(context, 'Hapus mutaba\'ah?', 'Isian ${s.nama} untuk ${_tglTeks(tgl)} dihapus. Tercatat di riwayat perubahan.', 'Hapus')) return;
    try {
      await DataAsrama.hapusMutabaah(s, tgl, lama);
      await _muat();
      if (mounted) pesan(context, 'Mutaba\'ah dihapus');
    } catch (e) {
      debugPrint('hapus mutabaah: $e');
      if (mounted) pesan(context, 'Belum terhapus. Periksa internet lalu coba lagi.');
    }
  }

  String _tglTeks(String t) => tglRingkas(DateTime.parse('${t}T00:00:00Z'));

  Future<void> _tandai(Asrama x, String t) async {
    var alasan = alasanTidakDinilaiPilihan.first;
    final ket = TextEditingController();
    final ya = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, atur) => Padding(
          padding: EdgeInsets.fromLTRB(16, 0, 16, 16 + MediaQuery.viewInsetsOf(context).bottom),
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const Text('Tandai tidak dinilai', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text('${_tglTeks(t)}. Santri yang belum diisi pada hari ini tidak akan mengurangi nilai. Yang sudah diisi tetap dihitung.'),
              const SizedBox(height: 10),
              Wrap(spacing: 8, children: [for (final p in alasanTidakDinilaiPilihan) ChoiceChip(label: Text(p), selected: alasan == p, onSelected: (_) => atur(() => alasan = p))]),
              const SizedBox(height: 8),
              TextField(
                controller: ket,
                onChanged: (_) => atur(() {}),
                decoration: InputDecoration(labelText: alasan == 'Lainnya' ? 'Keterangan (wajib)' : 'Keterangan (boleh kosong)', border: const OutlineInputBorder()),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: alasan == 'Lainnya' && ket.text.trim().isEmpty ? null : () => Navigator.of(context).pop(true),
                style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
                child: const Text('Simpan tanda'),
              ),
            ]),
          ),
        ),
      ),
    );
    final catatan = ket.text.trim();
    if (ya != true) return;
    try {
      await DataAsrama.tandaiTidakDinilai(x.id, t, alasan, catatan);
      await _muat();
      if (mounted) pesan(context, '${_tglTeks(t)} ditandai tidak dinilai');
    } catch (e) {
      debugPrint('tandai: $e');
      if (mounted) pesan(context, 'Belum tersimpan. Periksa internet lalu coba lagi.');
    }
  }

  Future<void> _lembarRapel(Asrama x) async {
    final hari = [_hariIni, ...tanggalRapel(_hariIni, x.pondok, x.kalender)].where((t) => mutabaahAktif(t, x.pondok, x.kalender)).toList();
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (lembar) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.8),
        child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(16, 0, 16, 24), children: [
          const Text('Isi menyusul', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const Text('Mutaba\'ah yang terlewat bisa diisi paling lambat $rapelHari hari. Kalau wali asrama berhalangan, tandai hari itu tidak dinilai supaya santri tidak dirugikan.',
              style: TextStyle(fontSize: 13, color: Warna.redup)),
          for (final t in hari)
            () {
              final td = mutTidakDinilai(x.dok, t, x.mutLibur, x.izinGuru.values);
              final belum = _perlu(x, t).length;
              return Container(
                padding: const EdgeInsets.symmetric(vertical: 10),
                decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${_tglTeks(t)}${t == _hariIni ? ' · hari ini' : ''}', style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(td != null ? 'Tidak dinilai · ${td.alasan}' : (belum > 0 ? '$belum santri belum diisi' : 'Lengkap'), style: const TextStyle(fontSize: 13, color: Warna.redup)),
                  Wrap(spacing: 8, children: [
                    if (belum > 0 && t != tgl)
                      TextButton(
                        onPressed: () {
                          Navigator.of(lembar).pop();
                          setState(() {
                            tgl = t;
                            sid = (_perlu(x, t).firstOrNull ?? x.santri.first).id;
                            ubah = false;
                            _isiForm();
                          });
                        },
                        child: const Text('Isi'),
                      ),
                    if (td == null && belum > 0)
                      TextButton(
                        onPressed: () {
                          Navigator.of(lembar).pop();
                          _tandai(x, t);
                        },
                        child: const Text('Tidak dinilai'),
                      ),
                  ]),
                ]),
              );
            }(),
        ]),
      ),
    );
  }

  Widget _pilihSantri(Asrama x) => SizedBox(
        height: 52 * MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.4).scale(1),
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12), children: [
          for (final s in x.santri)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: ChoiceChip(
                key: Key('mut-${s.id}'),
                label: Text('${_ada(s.id, tgl) != null ? '✓ ' : (_alasan(x, s.id, tgl) != null ? '– ' : '')}${_panggilan(s)}'),
                selected: s.id == sid,
                showCheckmark: false,
                onSelected: (_) => _pilih(s.id),
              ),
            ),
        ]),
      );

  List<Widget> _form(Asrama x, Dok? ex) {
    final s = _santri;
    final berlaku = ibadahHari(tgl, pondokSantri({'kelas': s.kelas}), x.kalender);
    final auto = mutOtomatis(sid, x.halaqahSantri[sid], tgl, x.absenHalaqah);
    final jadi = _ibadahJadi(berlaku, auto);
    final bebas = [for (final (_, i) in berlaku) if (auto[i] == null) i];
    final semuaIb = bebas.isNotEmpty && bebas.every(jadi.contains);
    final lewat = ex == null ? _alasan(x, sid, tgl) : null;
    final belumLain = _perlu(x).where((y) => y.id != sid).toList();
    Widget centangSemua(bool semua, VoidCallback? tekan) => TextButton(onPressed: tekan, child: Text(semua ? 'Kosongkan' : 'Centang semua'));
    return [
      if (lewat != null)
        Kartu(anak: [
          Text('${_panggilan(s)} boleh dilewati', style: const TextStyle(fontWeight: FontWeight.w700)),
          Text('$lewat. Kalau tidak diisi, hari ini tidak mengurangi nilainya.', style: const TextStyle(color: Warna.redup)),
          if (belumLain.isNotEmpty) TextButton(onPressed: () => _pilih(belumLain.first.id), child: const Text('Lewati')),
        ]),
      Kartu(anak: [
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(s.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              Text('Kelas ${s.kelas}', style: const TextStyle(color: Warna.redup, fontSize: 13)),
            ]),
          ),
          Pil('${jadi.length + ad.length} dari ${berlaku.length + butirAdab.length}', nada: 'gold'),
        ]),
      ]),
      Kartu(judul: 'Ibadah', kanan: centangSemua(semuaIb, bebas.isEmpty ? null : () => setState(() => semuaIb ? ib.removeAll(bebas) : ib.addAll(bebas))), anak: [
        for (final (t, i) in berlaku)
          BarisCentang(
            key: Key('ibadah-$i'),
            teks: t,
            on: jadi.contains(i),
            terkunci: auto[i] != null,
            tanda: ibadahDariHalaqah.containsKey(i) ? (auto[i] != null ? 'Dari absen halaqah' : 'Belum diabsen') : null,
            ketuk: () => setState(() => ib.contains(i) ? ib.remove(i) : ib.add(i)),
          ),
      ]),
      Kartu(
        judul: 'Adab',
        kanan: centangSemua(ad.length == butirAdab.length, () => setState(() => ad.length == butirAdab.length ? ad.clear() : ad.addAll([for (var i = 0; i < butirAdab.length; i++) i]))),
        anak: [
          for (var i = 0; i < butirAdab.length; i++)
            BarisCentang(key: Key('adab-$i'), teks: butirAdab[i], on: ad.contains(i), ketuk: () => setState(() => ad.contains(i) ? ad.remove(i) : ad.add(i))),
        ],
      ),
    ];
  }

  List<Widget> _sudah(Asrama x, Dok ex) {
    final s = _santri;
    final berlaku = ibadahHari(tgl, pondokSantri({'kelas': s.kelas}), x.kalender);
    final ada = {for (final i in (ex['ibadah'] as List?) ?? const []) (i as num).toInt()};
    final adab = {for (final i in (ex['adab'] as List?) ?? const []) (i as num).toInt()};
    final kurang = [
      for (final (t, i) in berlaku) if (!ada.contains(i)) ('Ibadah', t),
      for (var i = 0; i < butirAdab.length; i++) if (!adab.contains(i)) ('Adab', butirAdab[i]),
    ];
    final ts = DateTime.fromMillisecondsSinceEpoch((ex['ts'] as num?)?.toInt() ?? 0, isUtc: true).add(const Duration(hours: 7));
    final belumLain = _perlu(x).where((y) => y.id != sid).toList();
    return [
      KartuSelesai(
        key: const Key('mut-sudah'),
        judul: 'Mutaba\'ah ${_panggilan(s)} sudah diisi',
        ket: 'Diisi ${x.namaStaf(ex['guru'])} pukul ${ts.hour.toString().padLeft(2, '0')}.${ts.minute.toString().padLeft(2, '0')}${ex['menyusul'] == true ? ' · diisi menyusul' : ''}',
      ),
      Kartu(anak: [
        Wrap(spacing: 6, children: [
          Pil('Ibadah ${berlaku.where((b) => ada.contains(b.$2)).length}/${berlaku.length}'),
          Pil('Adab ${adab.length}/${butirAdab.length}', nada: 'blue'),
        ]),
        const SizedBox(height: 8),
        if (kurang.isEmpty) const Text('Semua ibadah dan adab terlaksana.') else const Text('Belum dilaksanakan', style: TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau)),
        for (final (j, t) in kurang)
          Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Text('$t  ·  $j')),
      ]),
      if (belumLain.isNotEmpty)
        FilledButton(
          onPressed: () => _pilih(belumLain.first.id),
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
          child: Text('Isi santri berikutnya · ${belumLain.length} belum'),
        )
      else
        const Center(child: Text('Semua santri asrama sudah diisi.', style: TextStyle(color: Warna.redup))),
      if (Data.bolehUbah(ex))
        Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
          TextButton.icon(key: const Key('mut-ubah'), onPressed: () => setState(() => ubah = true), icon: const Icon(Icons.edit_outlined), label: const Text('Ubah')),
          TextButton.icon(key: const Key('mut-hapus'), onPressed: _hapus, icon: const Icon(Icons.delete_outline, color: Warna.lewat), label: const Text('Hapus', style: TextStyle(color: Warna.lewat))),
        ]),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final x = a;
    final ada = !memuat && galat.isEmpty && x != null && x.santri.isNotEmpty;
    String? tutup;
    if (ada) {
      final lampau = tgl.compareTo(_hariIni) < 0;
      if (!mutabaahAktif(tgl, x.pondok, x.kalender)) {
        tutup = 'Tidak ada isian mutaba\'ah untuk ${_tglTeks(tgl)}. Pengisian berjalan Senin–Jumat di luar hari libur, dan hari libur tidak mengurangi nilai santri.';
      } else if (lampau && !tanggalRapel(_hariIni, x.pondok, x.kalender).contains(tgl)) {
        tutup = 'Batas isi menyusul sudah lewat (paling lambat $rapelHari hari).';
      }
    }
    final ex = ada ? _ada(sid, tgl) : null;
    final isiForm = ada && tutup == null && (ex == null || ubah);
    final td = ada ? mutTidakDinilai(x.dok, tgl, x.mutLibur, x.izinGuru.values) : null;
    return Scaffold(
      body: Column(children: [
        Kepala(
          judul: ubah ? 'Koreksi Mutaba\'ah' : (tgl.compareTo(_hariIni) < 0 ? 'Mutaba\'ah · Menyusul' : 'Mutaba\'ah'),
          bantuan: 'mutabaah',
          sub: x == null ? null : 'Asrama ${x.nama} · ${_tglTeks(tgl)} · ${x.santri.where((s) => _ada(s.id, tgl) != null).length}/${x.santri.length} sudah diisi',
        ),
        if (ada && tutup == null) Padding(padding: const EdgeInsets.only(top: 8), child: _pilihSantri(x)),
        Expanded(
          child: memuat
              ? const Center(child: CircularProgressIndicator())
              : ListView(controller: gulir, key: const Key('mut-daftar'), padding: const EdgeInsets.fromLTRB(12, 10, 12, 12), children: [
                  if (galat.isNotEmpty)
                    Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
                  else if (x == null || x.santri.isEmpty)
                    const Keadaan('Akun ini belum memegang asrama.')
                  else ...[
                    if (td != null)
                      Kartu(anak: [
                        const Text('Hari ini tidak dinilai', style: TextStyle(fontWeight: FontWeight.w700)),
                        Text('${td.alasan}${td.ket.isEmpty ? '' : ' · ${td.ket}'}. Santri yang tidak diisi tidak mengurangi nilai.', style: const TextStyle(color: Warna.redup)),
                        if (td.manual)
                          TextButton(
                            onPressed: () async {
                              await DataAsrama.batalTidakDinilai(x.id, tgl);
                              await _muat();
                            },
                            child: const Text('Batalkan tanda'),
                          ),
                      ]),
                    OutlinedButton.icon(
                      onPressed: () => _lembarRapel(x),
                      style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
                      icon: const Icon(Icons.calendar_today_outlined, size: 18),
                      label: const Text('Isi menyusul / hari tidak dinilai'),
                    ),
                    const SizedBox(height: 10),
                    if (tutup != null) Keadaan(tutup, ikon: Icons.event_busy_outlined) else if (ex != null && !ubah) ..._sudah(x, ex) else ..._form(x, ex),
                  ],
                ]),
        ),
      ]),
      bottomNavigationBar: !isiForm
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: FilledButton.icon(
                  key: const Key('mut-simpan'),
                  onPressed: menyimpan
                      ? null
                      : () {
                          final s = _santri;
                          _simpan(ibadahHari(tgl, pondokSantri({'kelas': s.kelas}), x.kalender), mutOtomatis(sid, x.halaqahSantri[sid], tgl, x.absenHalaqah));
                        },
                  icon: const Icon(Icons.check, size: 19),
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                  label: Text(ex != null ? 'Simpan perubahan' : 'Simpan · santri berikutnya', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
                ),
              ),
            ),
    );
  }
}
