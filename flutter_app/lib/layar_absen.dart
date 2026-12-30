// Menu Tahfidz dan Absen Halaqah, susunannya mengikuti src/s_tahfidz.js.

import 'absen.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_setoran.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'waktu.dart';
import 'layar_izin_guru.dart';
import 'layar_rekap.dart';
import 'layar_tahsin.dart';
import 'layar_ujian.dart';
import 'riwayat.dart';
import 'tema.dart';
import 'tahfidz.dart';
import 'alat_layar.dart';
import 'layar_antrean.dart';
import 'sambungan.dart';

/// Jam WIB "05.30" dari cap waktu milidetik.
String _jam(int? ms) {
  if (ms == null) return '';
  final w = DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).add(const Duration(hours: 7));
  return '${w.hour.toString().padLeft(2, '0')}.${w.minute.toString().padLeft(2, '0')}';
}

class LayarTahfidz extends StatefulWidget {
  const LayarTahfidz({super.key, required this.idGuru, required this.namaGuru, this.halaqah});
  final String idGuru, namaGuru;
  final String? halaqah; // halaqah ustadz yang sedang digantikan

  @override
  State<LayarTahfidz> createState() => _LayarTahfidzState();
}

class _LayarTahfidzState extends State<LayarTahfidz> {
  Halaqah? h;
  Tahfidz? data;
  Set<String> terisi = {};
  String galat = '';
  bool memuat = true;

  @override
  void initState() {
    super.initState();
    _muat();
    Sambungan.pulih.addListener(_ulang);
  }

  @override
  void dispose() {
    Sambungan.pulih.removeListener(_ulang);
    super.dispose();
  }

  void _ulang() {
    if (mounted) _muat();
  }

  Future<void> _muat() async {
    try {
      data = await Data.muatTahfidz(widget.idGuru, halaqah: widget.halaqah);
      h = data?.halaqah;
      final x = h;
      if (x != null) {
        final ada = <String>{};
        for (final s in x.sesi) {
          if (await Data.absenTersimpan(x, s) != null) ada.add(s);
        }
        terisi = ada;
      }
      galat = '';
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _buka(Widget layar) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => layar));
    if (mounted) _muat();
  }

  static const _menu = [
    ('Absen Halaqah', 'checksq', 'emerald'),
    ('Ziyadah', 'bookopen', 'blue'),
    ('Murojaah', 'repeat', 'teal'),
    ("Tahsin (Iqro')", 'iqro', 'emerald'),
    ('Manzil', 'layers', 'indigo'),
    ('Tasmi\'', 'mic', 'orange'),
    ('Nilai Mid/Smt', 'award', 'gold'),
    ('Rekap Halaqah', 'chart', 'teal'),
    ('Izin Guru', 'briefcase', 'slate'),
  ];

  int _tanda(String nama) {
    final d = data;
    if (d == null) return 0;
    final hari = ymd(Data.sekarang()), jalan = h?.sesi.isNotEmpty ?? false, sabtu = Data.sekarang().weekday == 6;
    return switch (nama) {
      'Ziyadah' when jalan && !sabtu => d.santri.where((s) => !s.iqra && !s.h.khatam && !s.setoran.any((r) => r['jenis'] == 'ziyadah' && r['tanggal'] == hari && r['lulus'] == true)).length,
      "Tasmi'" when jalan => d.santri.where((s) => s.h.siapTasmi).length,
      _ => 0,
    };
  }

  Widget _ubin((String, String, String) m) => Ubin(
        label: m.$1,
        ikon: m.$2,
        warna: m.$3,
        angka: _tanda(m.$1),
        ketuk: () {
          final jenis = const {'Ziyadah': 'ziyadah', 'Murojaah': 'murojaah', 'Manzil': 'manzil', "Tasmi'": 'tasmi'}[m.$1];
          _buka(jenis != null
              ? DaftarSetor(jenis: jenis, idGuru: widget.idGuru, namaGuru: widget.namaGuru, halaqah: widget.halaqah)
              : switch (m.$1) {
                  'Absen Halaqah' => LayarAbsen(idGuru: widget.idGuru, namaGuru: widget.namaGuru, halaqah: widget.halaqah),
                  "Tahsin (Iqro')" => LayarTahsin(halaqah: widget.halaqah),
                  'Nilai Mid/Smt' => LayarUjianTahfidz(halaqah: h?.id ?? ''),
                  'Rekap Halaqah' => LayarRekapTahfidz(halaqah: h?.id),
                  _ => const LayarIzinGuru(),
                });
        },
      );

  Widget _angka(Tahfidz d) {
    final hari = ymd(Data.sekarang());
    bool setor(SantriHafalan s, String j) => s.setoran.any((r) => r['jenis'] == j && r['tanggal'] == hari && (j != 'ziyadah' || r['lulus'] == true));
    final hafal = [for (final s in d.santri) if (!s.iqra) s];
    return DeretAngka([
      ('Ziyadah', '${hafal.where((s) => setor(s, 'ziyadah')).length}/${hafal.length}', null, null),
      ('Murojaah', '${d.santri.where((s) => setor(s, 'murojaah')).length}/${d.santri.length}', null, null),
      ('Siap tasmi\'', '${d.santri.where((s) => s.h.siapTasmi).length}', null, null),
    ]);
  }

  bool get _sabtu => Data.sekarang().weekday == 6;

  /// Kartu paling bawah: santri yang belum setor ziyadah, atau arahan hari Sabtu.
  Widget? _belum(Tahfidz d) {
    if (h!.sesi.isEmpty) return null;
    if (_sabtu) {
      return Kartu(judul: 'Sabtu · khusus manzil', anak: [
        const Text('Hari Sabtu halaqah hanya Shubuh dan khusus setoran manzil. Tidak ada ziyadah dan murojaah.', style: TextStyle(fontSize: 13, height: 1.45, color: redup)),
        const SizedBox(height: 10),
        TombolUtama(teks: 'Buka Manzil', ikon: Icons.layers_outlined, ketuk: () => _buka(DaftarSetor(jenis: 'manzil', idGuru: widget.idGuru, namaGuru: widget.namaGuru, halaqah: widget.halaqah))),
      ]);
    }
    final hari = ymd(Data.sekarang());
    final l = [for (final s in d.santri) if (!s.iqra && !s.h.khatam && !s.setoran.any((r) => r['jenis'] == 'ziyadah' && r['tanggal'] == hari && r['lulus'] == true)) s];
    void semua() => _buka(DaftarSetor(jenis: 'ziyadah', idGuru: widget.idGuru, namaGuru: widget.namaGuru, halaqah: widget.halaqah));
    return Kartu(
      judul: 'Belum setor ziyadah · ${l.length}',
      kanan: l.length > 4 ? InkWell(onTap: semua, child: const Padding(padding: EdgeInsets.symmetric(vertical: 4), child: Text('Lihat semua', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: hijauTeks)))) : null,
      anak: [
        if (l.isEmpty) const Keadaan('Alhamdulillah, semua santri sudah setor ziyadah hari ini.', ikon: Icons.check),
        for (final s in l.take(4))
          BarisDaftar(
            key: Key('belum-${s.santri.id}'),
            judul: s.santri.nama,
            ket: posLabel(s.h.aktif, s.h.baris),
            kanan: kunciZiyadah(s.h, s.setoran, hari, hari)?.sudah == false ? const Pil('Terkunci', nada: 'gold') : const Pil('Input'),
            ketuk: () => _buka(InputSetor(jenis: 'ziyadah', idGuru: widget.idGuru, namaGuru: widget.namaGuru, sid: s.santri.id, tanggal: hari)),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final x = h;
    return Scaffold(
      body: Column(children: [
        Kepala(judul: 'Tahfidz', bantuan: 'tahfidz', sub: x == null ? null : '${x.nama} · ${x.santri.length} santri'),
        const BarStatus(kolTahfidz),
        Expanded(
          child: ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 12 + ruangBawah(context)), children: [
            if (galat.isNotEmpty) Kartu(anak: [Text(galat), TextButton(onPressed: _muat, child: const Text('Coba lagi'))]),
            if (!memuat && x != null)
              Kartu(anak: [
                if (data != null) ...[_angka(data!), const SizedBox(height: 10)],
                Wrap(spacing: 6, runSpacing: 6, children: [
                  if (x.sesi.isEmpty) Pil(x.alasanLibur, nada: 'muted'),
                  for (final s in x.sesi) Pil('${terisi.contains(s) ? '✓ ' : ''}Absen $s', nada: terisi.contains(s) ? 'green' : 'muted'),
                  if (_sabtu && x.sesi.isNotEmpty) const Pil('Sabtu: Shubuh, khusus manzil', nada: 'gold'),
                ]),
              ]),
            Kartu(judul: 'Menu Tahfidz', anak: [
              DeretUbin(anak: [
                for (final m in _menu)
                  if (m.$1 != "Tahsin (Iqro')" || (data?.santri.any((s) => s.iqra) ?? false)) _ubin(m),
              ]),
            ]),
            if (!memuat && data != null) _belum(data!) ?? const SizedBox(),
          ]),
        ),
      ]),
    );
  }
}

class LayarAbsen extends StatefulWidget {
  const LayarAbsen({super.key, required this.idGuru, required this.namaGuru, this.sesiAwal, this.halaqah});
  final String idGuru, namaGuru;
  final String? halaqah; // halaqah ustadz yang sedang digantikan
  final String? sesiAwal; // dibuka dari "Tugas hari ini"

  @override
  State<LayarAbsen> createState() => _LayarAbsenState();
}

class _LayarAbsenState extends State<LayarAbsen> {
  Halaqah? h;
  String sesi = '', galat = '';
  bool memuat = true, menyimpan = false, semua = false;
  Absen? tersimpan;
  final terisi = <String>{};
  final status = <String, String>{};

  @override
  void initState() {
    super.initState();
    _muat();
    Antrean.terkirim.addListener(_ulang);
  }

  @override
  void dispose() {
    Antrean.terkirim.removeListener(_ulang);
    super.dispose();
  }

  /// Yang menunggu sudah terkirim: keterangannya diperbarui. Isian yang sedang dikerjakan tidak diganggu.
  void _ulang() {
    if (mounted && tersimpan != null) _gantiSesi(sesi);
  }

  int? tsLama; // absen yang belum terkirim sedang diperbaiki

  Future<void> _muat() async {
    setState(() {
      memuat = true;
      galat = '';
    });
    try {
      h = await Data.muatHalaqah(widget.idGuru, halaqah: widget.halaqah);
      final x = h;
      if (x != null && x.sesi.isNotEmpty) {
        terisi.clear();
        for (final s in x.sesi) {
          if (await Data.absenTersimpan(x, s) != null) terisi.add(s);
        }
        final a = widget.sesiAwal;
        await _muatSesi(a != null && x.sesi.contains(a) ? a : sesiSekarang(x.sesi, Data.sekarang().hour));
      }
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _muatSesi(String s) async {
    final x = h!;
    final ada = await Data.absenTersimpan(x, s);
    sesi = s;
    semua = false;
    tersimpan = ada;
    tsLama = null;
    if (ada != null) terisi.add(s);
    status
      ..clear()
      ..addEntries([for (final a in x.santri) MapEntry(a.id, ada != null ? (ada.status[a.id] ?? '-') : (x.izin.contains(a.id) ? 'I' : 'H'))]);
  }

  Future<void> _gantiSesi(String s) async {
    setState(() => memuat = true);
    try {
      await _muatSesi(s);
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _simpan() async {
    setState(() => menyimpan = true);
    String pesan;
    try {
      pesan = pesanAbsen(h!, sesi, await Data.simpanAbsen(h!, sesi, Map.of(status), ts: tsLama));
      await _muatSesi(sesi);
    } catch (e) {
      debugPrint('$e');
      pesan = 'Belum tersimpan. Periksa internet lalu coba lagi.';
    }
    if (!mounted) return;
    setState(() => menyimpan = false);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(pesan), behavior: SnackBarBehavior.floating));
  }

  Widget _pilihSesi(List<String> daftar) => Container(
        margin: const EdgeInsets.fromLTRB(12, 2, 12, 6),
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(color: hijauTua, borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          for (final s in daftar)
            Expanded(
              child: InkWell(
                key: Key('sesi-$s'),
                onTap: () => _gantiSesi(s),
                child: Container(
                  height: 38,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: s == sesi ? Warna.kartu : null, borderRadius: BorderRadius.circular(9)),
                  child: Text('${terisi.contains(s) ? '✓ ' : ''}$s',
                      style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: s == sesi ? hijauTeks : const Color(0xFFD7EBDF))),
                ),
              ),
            ),
        ]),
      );

  Widget _hitung() => Wrap(spacing: 6, children: [
        for (final (k, nada) in const [('H', 'green'), ('S', 'blue'), ('I', 'gold'), ('A', 'red')])
          Pil('${namaStatus[k]} ${status.values.where((v) => v == k).length}', nada: nada),
      ]);

  Widget _baris(Halaqah x, Santri a) {
    const warna = {'H': Color(0xFF0B7A48), 'S': Color(0xFF2A6FDB), 'I': Color(0xFFB7790A), 'A': Color(0xFFD23B2B)};
    final s = status[a.id]!;
    return Container(
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Wg(0xFFEEF2EF)))),
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(children: [
        Expanded(
          child: InkWell(
            onTap: () => setState(() => status[a.id] = s == 'H' ? 'A' : 'H'),
            child: Padding(
              padding: const EdgeInsets.only(left: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(a.nama, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, height: 1.25)),
                Text.rich(TextSpan(children: [
                  TextSpan(text: namaStatus[s], style: TextStyle(color: warna[s], fontWeight: FontWeight.w700)),
                  if (x.izin.contains(a.id)) const TextSpan(text: ' · sedang izin'),
                ]), style: const TextStyle(fontSize: 12.5, color: Wt(0xFF5B6F64))),
              ]),
            ),
          ),
        ),
        for (final k in statusAbsen)
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: InkWell(
              key: Key('${a.id}-$k'),
              onTap: () => setState(() => status[a.id] = k),
              borderRadius: BorderRadius.circular(12),
              child: Container(
                width: 40,
                height: 42,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: s == k ? warna[k] : Warna.kartu,
                  borderRadius: BorderRadius.circular(12),
                  border: s == k ? null : Border.all(color: const Wg(0xFFC2D3C9)),
                  boxShadow: s == k ? [BoxShadow(color: warna[k]!.withAlpha(90), blurRadius: 8, offset: const Offset(0, 3))] : null,
                ),
                child: Text(k, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: s == k ? Colors.white : const Wt(0xFF2C4237))),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _petunjuk() => Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(color: const Wl(0xFFE8F5EE), borderRadius: BorderRadius.circular(12)),
        child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(Icons.check, size: 16, color: Wt(0xFF0B5D3B)),
          SizedBox(width: 10),
          Expanded(
            child: Text.rich(TextSpan(children: [
              TextSpan(text: 'Semua sudah '),
              TextSpan(text: 'Hadir', style: TextStyle(fontWeight: FontWeight.w700)),
              TextSpan(text: '. Ketuk nama santri yang tidak hadir, pilih S / I bila sakit atau izin.'),
            ]), style: TextStyle(fontSize: 13.5, color: Wt(0xFF0B5D3B), height: 1.4)),
          ),
        ]),
      );

  /// Tampilan "sudah diisi", sama susunannya dengan AbsenSelesai di web.
  List<Widget> _selesai(Halaqah x) {
    final lain = [for (final a in x.santri) if (status[a.id] != 'H' && namaStatus[status[a.id]] != null) a];
    final tampil = semua ? x.santri : lain;
    return [
      Container(
        key: const Key('sudah'),
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(gradient: const LinearGradient(colors: [hijau, Color(0xFF0E8A57)]), borderRadius: BorderRadius.circular(20)),
        child: Row(children: [
          CircleAvatar(radius: 23, backgroundColor: const Color(0x33FFFFFF), child: Icon(tersimpan!.menunggu ? Icons.schedule : Icons.check, color: Colors.white, size: 28)),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(tersimpan!.menunggu ? 'Absen $sesi menunggu dikirim' : 'Absen $sesi sudah diisi', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
              Text(tersimpan!.menunggu ? 'Tersimpan di HP ini pukul ${_jam(tersimpan!.ts)}. Terkirim sendiri saat ada sinyal.' : 'Diisi ${tersimpan!.guru == x.idGuru ? widget.namaGuru : 'guru lain'} pukul ${_jam(tersimpan!.ts)}',
                  style: const TextStyle(color: Color(0xFFD7F0E3), fontSize: 13.5)),
            ]),
          ),
        ]),
      ),
      Kartu(anak: [
        _hitung(),
        const SizedBox(height: 10),
        if (lain.isNotEmpty && !semua)
          Text('Tidak hadir / catatan (${lain.length})', style: const TextStyle(color: hijauTeks, fontSize: 13, fontWeight: FontWeight.w700))
        else if (!semua)
          Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Center(child: Text(x.santri.every((a) => status[a.id] == 'H') ? 'Semua santri hadir.' : 'Tidak ada yang sakit, izin, atau alpa.', style: const TextStyle(fontSize: 14)))),
        for (final a in tampil)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(children: [
              CircleAvatar(radius: 20, backgroundColor: const Wl(0xFFEAF3EE), child: Text(_inisial(a.nama), style: const TextStyle(color: hijauTeks, fontSize: 14, fontWeight: FontWeight.w700))),
              const SizedBox(width: 12),
              Expanded(child: Text(a.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
              if (namaStatus[status[a.id]] != null)
                Pil(namaStatus[status[a.id]]!, nada: const {'H': 'green', 'S': 'blue', 'I': 'gold', 'A': 'red'}[status[a.id]]!),
            ]),
          ),
        if (!semua) TextButton(onPressed: () => setState(() => semua = true), child: const Text('Lihat semua santri', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700))),
      ]),
      Center(
        child: TextButton(
          key: const Key('koreksi-absen'),
          onPressed: () async {
            if (tersimpan!.menunggu) {
              return setState(() {
                tsLama = tersimpan!.ts;
                tersimpan = null;
              });
            }
            await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarUbahAbsen(col: 'absenHalaqah', id: '${x.id}_${ymd(x.tanggal)}_$sesi')));
            if (mounted) _gantiSesi(sesi);
          },
          child: const Text('Salah input? Ubah absen ini', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        ),
      ),
    ];
  }

  static String _inisial(String n) => n.trim().split(RegExp(r'\s+')).take(2).map((k) => k.isEmpty ? '' : k[0]).join().toUpperCase();

  @override
  Widget build(BuildContext context) {
    final x = h;
    final ada = !memuat && galat.isEmpty && x != null && x.sesi.isNotEmpty;
    final bisaIsi = ada && x.santri.isNotEmpty && tersimpan == null;
    final hadir = status.values.where((v) => v == 'H').length;
    final tidak = status.length - hadir;
    Widget pesan(String teks, {bool ulang = false}) => Kartu(anak: [
          Text(teks),
          if (ulang) Padding(padding: const EdgeInsets.only(top: 12), child: FilledButton(onPressed: _muat, child: const Text('Coba lagi'))),
        ]);
    return Scaffold(
      body: Column(children: [
        Kepala(
          judul: 'Absen Halaqah',
          bantuan: 'absenHalaqah',
          sub: '${widget.halaqah == null ? widget.namaGuru : x?.nama ?? ''} · ${tglRingkas(x?.tanggal ?? Data.sekarang())}',
          bawah: x != null && x.sesi.length > 1 ? _pilihSesi(x.sesi) : null,
        ),
        const BarStatus(['staffEdit', 'santriEdit', 'halaqahEdit', 'kalender', 'izin', 'absenHalaqah']),
        Expanded(
          child: memuat
              ? const KerangkaMuat()
              : ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 12 + ruangBawah(context)), children: [
                  if (galat.isNotEmpty)
                    pesan(galat, ulang: true)
                  else if (x == null)
                    pesan('Akun ini belum memegang halaqah. Kalau Anda menggantikan ustadz lain, tugasnya ada di Beranda pada Tugas hari ini.')
                  else if (x.sesi.isEmpty)
                    pesan(x.alasanLibur)
                  else if (tersimpan != null)
                    ..._selesai(x)
                  else
                    Kartu(
                      judul: '${x.santri.length} santri',
                      kanan: InkWell(
                        onTap: () => setState(() {
                          for (final a in x.santri) {
                            status[a.id] = x.izin.contains(a.id) ? 'I' : 'H';
                          }
                        }),
                        child: const Padding(padding: EdgeInsets.symmetric(vertical: 8, horizontal: 4), child: Text('Semua hadir', style: TextStyle(color: hijauTeks, fontSize: 13, fontWeight: FontWeight.w700))),
                      ),
                      anak: [_petunjuk(), _hitung(), for (final a in x.santri) _baris(x, a)],
                    ),
                ]),
        ),
      ]),
      bottomNavigationBar: !bisaIsi
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: FilledButton.icon(
                  key: const Key('simpan'),
                  onPressed: menyimpan ? null : _simpan,
                  icon: const Icon(Icons.check, size: 19),
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                  label: Text('Simpan absen $sesi · $hadir hadir${tidak > 0 ? ', $tidak tidak' : ''}', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
                ),
              ),
            ),
    );
  }
}
