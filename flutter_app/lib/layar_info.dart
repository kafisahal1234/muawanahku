// Info Pondok (src/dokumen.js), Pengumuman (src/s_admin.js), dan Data Alumni (src/alumni.js).
import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/foundation.dart' show compute;
import 'package:image_picker/image_picker.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart' show GagalMuat;
import 'daftar_lompat.dart';
import 'data.dart';
import 'ebook.dart';
import 'gaya.dart';
import 'gerak_tampil.dart' show KerangkaMuat;
import 'impor.dart' show GagalBaca, teksWord;
import 'jpeg.dart';
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show gambarSimpan;
import 'layar_pdf.dart';
import 'layar_profil.dart' show KotakCari;
import 'layar_tahun.dart' show LayarArsip, LayarArsipRinci, bolehBacaArsip;
import 'material.dart';
import 'pilih_berkas.dart';
import 'pilih_santri.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'layar_unduh.dart' show lembarAlumni;
import 'unduh.dart';

bool get _wali => Data.aktif!.wali;
int _ts(Dok d) => (angka(d['ts']) ?? 0).toInt();
int _kini() => DateTime.now().millisecondsSinceEpoch;
int _baruDulu(Dok a, Dok b) => _ts(b).compareTo(_ts(a));

/// Foto dari kamera atau galeri menjadi teks gambar; null bila batal atau tidak terbaca.
Future<String?> ambilGambar(BuildContext context, String judul) async {
  final asal = await lembar<ImageSource>(context, judul, (c, _) => [
        BarisDaftar(judul: 'Ambil foto', ikon: Icons.photo_camera_outlined, ketuk: () => Navigator.pop(c, ImageSource.camera)),
        BarisDaftar(judul: 'Pilih dari galeri', ikon: Icons.photo_library_outlined, ketuk: () => Navigator.pop(c, ImageSource.gallery)),
      ]);
  if (asal == null) return null;
  try {
    final f = await ImagePicker().pickImage(source: asal, maxWidth: 1080, maxHeight: 1080, imageQuality: 70);
    if (f == null) return null;
    final b = await f.readAsBytes();
    return await fotoUntukSimpan(b);
  } catch (x) {
    debugPrint('foto: $x');
    if (context.mounted) pesan(context, 'Foto tidak bisa dibaca.');
  }
  return null;
}

/// Pilihan yang bisa digeser menyamping (chips di web).
class _Saring extends StatelessWidget {
  const _Saring({required this.isi, required this.nilai, required this.pilih});
  final List<(String, String)> isi;
  final String nilai;
  final void Function(String) pilih;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(children: [
            for (final (k, t) in isi)
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(label: Text(t), selected: k == nilai, onSelected: (_) => pilih(k), materialTapTargetSize: MaterialTapTargetSize.padded),
              ),
          ]),
        ),
      );
}

// ================= INFO PONDOK =================
const kategoriDokumen = ['AD/ART', 'Aturan santri', 'SOP & panduan ustadz', 'Kurikulum', 'Surat keputusan', 'Formulir', 'Lainnya'];
const _gayaDokumen = <String, (IconData, String)>{
  'AD/ART': (Icons.menu_book_outlined, 'green'),
  'Aturan santri': (Icons.shield_outlined, 'red'),
  'SOP & panduan ustadz': (Icons.assignment_outlined, 'blue'),
  'Kurikulum': (Icons.menu_book_outlined, 'green'),
  'Surat keputusan': (Icons.draw_outlined, 'gold'),
  'Formulir': (Icons.check_box_outlined, 'green'),
  'Lainnya': (Icons.info_outline, 'muted'),
};
bool get bolehKelolaDokumen => !_wali && L.peranSaya.any(const ['admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains);

/// Wali hanya melihat dokumen untuk semua.
List<Dok> dokumenTerlihat() => [for (final d in L.all('dokumen')) if (!_wali || d['untuk'] == 'semua') d]..sort(_baruDulu);

String cuplikDokumen(Dok d) {
  final t = '${d['isi'] ?? ''}'.replaceAll(RegExp(r'^#+ ', multiLine: true), '').replaceAll(RegExp(r'\s+'), ' ').trim();
  return t.isEmpty ? 'Ketuk untuk membaca' : (t.length > 130 ? '${t.substring(0, 130).replaceFirst(RegExp(r'\s\S*$'), '')}…' : t);
}

/// Berkas asli dokumen lama, diunduh hanya saat diperlukan; tiga yang terakhir diingat.
final _berkasAsli = <String, Future<Uint8List>>{};
Future<Uint8List> _asli(String id) {
  if (_berkasAsli.length > 3) _berkasAsli.remove(_berkasAsli.keys.first);
  return _berkasAsli[id] ??= () async {
    try {
      final f = await Data.satu('dokumenFile', id), t = '${f?['file'] ?? ''}', i = t.indexOf('base64,');
      if (i < 0) throw const GagalMuat('Berkasnya belum bisa dimuat. Periksa internet lalu coba lagi.');
      return base64Decode(t.substring(i + 7));
    } catch (_) {
      unawaited(Future(() => _berkasAsli.remove(id)));
      rethrow;
    }
  }();
}

bool _adaIsi(Dok d) => '${d['isi'] ?? ''}'.trim().isNotEmpty;

/// Dokumen PDF lama menjadi ebook (ebookDari di src/dokumen.js). Akun pengelola menyimpan teksnya untuk semua, berkas aslinya tidak
/// dihapus. Kosong = belum utuh terbaca (mis. hasil pindai), jadi yang dibuka berkas aslinya.
final _ebook = <String, Future<String>>{};
Future<String> ebookDari(Dok d, BacaTeksPdfState pembaca) {
  final id = '${d['id']}', k = '$id:${d['ts']}';
  return _ebook[k] ??= () async {
    try {
      final r = await pembaca.baca(await _asli(id));
      if (r.teks.isEmpty || r.kurang.isNotEmpty) return '';
      final kini = L.get('dokumen', id);
      if (bolehKelolaDokumen && r.teks.length <= maksIsiDokumen && kini != null && !_adaIsi(kini) && kini['ts'] == d['ts']) {
        await Simpan.tulis('dokumen', id, {'judul': d['judul'], 'kategori': d['kategori'], 'untuk': d['untuk'], 'isi': r.teks, 'namaFile': d['namaFile'], 'ukuran': d['ukuran'] ?? 0, 'oleh': Data.aktif!.id, 'ts': d['ts']}, ket: 'Dokumen ${d['judul']}');
      }
      return r.teks;
    } catch (x) {
      debugPrint('ebook: ${x.runtimeType}');
      unawaited(Future(() => _ebook.remove(k))); // boleh dicoba lagi saat dibuka berikutnya
      return '';
    }
  }();
}

class LayarDokumen extends StatefulWidget {
  const LayarDokumen({super.key});

  @override
  State<LayarDokumen> createState() => _LayarDokumenState();
}

class _LayarDokumenState extends State<LayarDokumen> {
  String q = '', kat = '';
  final _pembaca = GlobalKey<BacaTeksPdfState>();
  final _dicoba = <String>{};
  bool _jalan = false;

  /// PDF lama diubah sendiri menjadi ebook, satu per satu, selama pengelola membuka daftar ini.
  Future<void> _ubahSemua() async {
    if (_jalan || !bolehKelolaDokumen) return;
    _jalan = true;
    try {
      for (final d in L.all('dokumen').where((x) => ada(x['namaFile']) && !_adaIsi(x) && _dicoba.add('${x['id']}')).toList()) {
        final p = _pembaca.currentState;
        if (p == null || !mounted) return;
        await ebookDari(d, p);
      }
    } finally {
      _jalan = false;
    }
  }

  @override
  Widget build(BuildContext context) => BacaTeksPdf(key: _pembaca, child: LayarData(
        judul: 'Info Pondok',
        bantuan: 'dokumen',
        sub: () => _wali ? 'Aturan dan informasi untuk santri dan wali' : 'Aturan, SOP, dan informasi pondok',
        kol: const ['dokumen'],
        isi: (context) {
          WidgetsBinding.instance.addPostFrameCallback((_) => _ubahSemua());
          final semua = dokumenTerlihat(), k = q.trim().toLowerCase(), ada_ = [for (final c in kategoriDokumen) if (semua.any((d) => d['kategori'] == c)) c];
          final l = [for (final d in semua) if ((kat.isEmpty || d['kategori'] == kat) && (k.isEmpty || '${d['judul']} ${d['kategori']} ${d['isi'] ?? ''}'.toLowerCase().contains(k))) d];
          return [
            if (bolehKelolaDokumen) ...[TombolUtama(key: const Key('dokumen-baru'), teks: 'Tambah dokumen', ikon: Icons.add, ketuk: () => buka<void>(context, const LayarUbahDokumen())), const SizedBox(height: 12)],
            KotakCari(petunjuk: 'Cari informasi pondok', ubah: (v) => setState(() => q = v)),
            if (ada_.length > 1) _Saring(isi: [('', 'Semua'), for (final c in ada_) (c, c)], nilai: kat, pilih: (v) => setState(() => kat = v)),
            if (l.isEmpty)
              Keadaan(semua.isNotEmpty ? 'Tidak ada informasi yang cocok.' : bolehKelolaDokumen ? 'Belum ada isi. Tambahkan aturan santri, SOP, atau informasi pondok lainnya.' : 'Belum ada informasi.', ikon: Icons.menu_book_outlined)
            else
              for (final d in l) _KartuDokumen(d),
            if (!_wali) const Catatan('Yang bertanda "juga untuk wali" terlihat di akun wali.'),
          ];
        },
      ));
}

class _KartuDokumen extends StatelessWidget {
  const _KartuDokumen(this.d);
  final Dok d;

  @override
  Widget build(BuildContext context) {
    final (ikon, nada) = _gayaDokumen[d['kategori']] ?? _gayaDokumen['Lainnya']!;
    final w = warnaNada(nada);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: garis)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('dokumen-${d['id']}'),
          onTap: () => buka<void>(context, LayarBacaDokumen(id: '${d['id']}')),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 42, height: 42, decoration: BoxDecoration(color: w.$1, borderRadius: BorderRadius.circular(13)), child: Icon(ikon, size: 22, color: w.$2)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${d['kategori'] ?? 'Lainnya'}${!_wali && d['untuk'] == 'semua' ? ' · juga untuk wali' : ''}', style: const TextStyle(fontSize: 12, color: Warna.redup)),
                  Text('${d['judul']}', style: const TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 3),
                  Text(cuplikDokumen(d), maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup)),
                ]),
              ),
              const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
            ]),
          ),
        ),
      ),
    );
  }
}

class LayarBacaDokumen extends StatefulWidget {
  const LayarBacaDokumen({super.key, required this.id});
  final String id;

  @override
  State<LayarBacaDokumen> createState() => _LayarBacaDokumenState();
}

class _LayarBacaDokumenState extends State<LayarBacaDokumen> {
  final _pembaca = GlobalKey<BacaTeksPdfState>(), _lompat = PengaturLompat();
  String? _terbaca; // teks dari PDF lama; null = sedang disiapkan
  bool _minta = false, _bukaIsi = false;
  String _teks = '';
  List<Blok> _blok = const [];
  List<IsiDaftar> _isi = const [];

  Future<void> _siapkan(Dok d) async {
    final t = await ebookDari(d, _pembaca.currentState!);
    if (mounted) setState(() => _terbaca = t);
  }

  Future<void> _hapus(Dok d) async {
    if (!await tanya(context, 'Hapus informasi ini?', '${d['judul']}', 'Hapus') || !mounted) return;
    final ok = await simpan(context, () async {
      if (ada(d['namaFile'])) await Simpan.buang('dokumenFile', widget.id);
      await Simpan.hapus('dokumen', widget.id, ket: 'Dokumen ${d['judul']}');
    }, 'Dihapus');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => BacaTeksPdf(
        key: _pembaca,
        child: LayarData(
          judul: 'Info Pondok',
          sub: () => '${L.get('dokumen', widget.id)?['kategori'] ?? ''}',
          kol: const ['dokumen'],
          kanan: bolehKelolaDokumen ? IconButton(tooltip: 'Ubah', color: Colors.white, icon: const Icon(Icons.edit_outlined), onPressed: () => buka<void>(context, LayarUbahDokumen(id: widget.id))) : null,
          isi: (_) => const [Keadaan('Informasi tidak ditemukan.', ikon: Icons.menu_book_outlined)],
          penuh: (context) {
            final d = L.get('dokumen', widget.id);
            if (d == null || (_wali && d['untuk'] != 'semua')) return null;
            final berkas = ada(d['namaFile']);
            if (!_adaIsi(d) && berkas && !_minta) {
              _minta = true;
              WidgetsBinding.instance.addPostFrameCallback((_) => _siapkan(d));
            }
            final t = _adaIsi(d) ? '${d['isi']}' : berkas ? _terbaca : '';
            if ((t ?? '') != _teks) {
              _teks = t ?? '';
              _blok = susunBlok(_teks);
              _isi = daftarIsiEbook(_blok);
            }
            return ColoredBox(
              color: Warna.kartu,
              child: DaftarLompat(
                jumlah: _blok.isEmpty ? 1 : _blok.length,
                dariKepala: true,
                pengatur: _lompat,
                kepala: _kepala(d),
                bangun: (c, i) => _blok.isNotEmpty
                    ? BarisEbook(_blok[i], sebelum: i == 0 ? '' : _blok[i - 1].$1)
                    : t == null
                        ? const Column(children: [Catatan('Menyiapkan ebook…'), SizedBox(height: 320, child: KerangkaMuat())])
                        : const SizedBox(),
                kaki: _kaki(d, berkas, t),
              ),
            );
          },
        ),
      );

  Widget _kepala(Dok d) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 6),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('${d['judul']}', style: const TextStyle(fontSize: 23, height: 1.25, letterSpacing: -.2, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          Text('${d['ts'] != null ? 'Diperbarui ${L.fmtTgl(L.tglWib(d['ts']), false)}' : ''}${!_wali ? (d['untuk'] == 'semua' ? ' · Untuk ustadz, staf, dan wali' : ' · Khusus ustadz dan staf') : ''}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
          if (_isi.isNotEmpty) ...[const SizedBox(height: 14), _daftarIsi()],
          const SizedBox(height: 8),
        ]),
      );

  Widget _daftarIsi() => Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: garis)),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Semantics(
            expanded: _bukaIsi,
            child: InkWell(
              key: const Key('ebook-isi'),
              onTap: () => setState(() => _bukaIsi = !_bukaIsi),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 12, 14),
                child: Row(children: [
                  const Icon(Icons.format_list_bulleted, size: 20, color: Warna.hijau),
                  const SizedBox(width: 10),
                  const Expanded(child: Text('Daftar isi', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
                  Text('${_isi.length} judul', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  const SizedBox(width: 6),
                  AnimatedRotation(turns: _bukaIsi ? .25 : 0, duration: gerak(context, 180), child: const Icon(Icons.chevron_right, size: 20, color: Warna.redup)),
                ]),
              ),
            ),
          ),
          if (_bukaIsi) ...[
            const Divider(height: 1, color: garis),
            for (final x in _isi)
              InkWell(
                key: Key('ebook-ke-${x.i}'),
                onTap: () => _lompat.ke(x.i),
                child: Padding(
                  padding: EdgeInsets.fromLTRB(x.utama ? 16 : 32, 11, 16, 11),
                  child: Text.rich(TextSpan(children: [
                    TextSpan(text: x.t, style: TextStyle(fontWeight: x.utama ? FontWeight.w800 : FontWeight.w600, color: x.utama ? Warna.hijau : null)),
                    if (x.s.isNotEmpty) TextSpan(text: '  ${x.s}', style: const TextStyle(color: Warna.redup)),
                  ]), style: const TextStyle(fontSize: 14.5, height: 1.4)),
                ),
              ),
            const SizedBox(height: 6),
          ],
        ]),
      );

  Widget _kaki(Dok d, bool berkas, String? t) => Padding(
        padding: EdgeInsets.fromLTRB(18, 20, 18, 28 + ruangBawah(context)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (berkas && t != null && (t.isEmpty || bolehKelolaDokumen)) ...[
            if (t.isEmpty) const Padding(padding: EdgeInsets.only(bottom: 12), child: Catatan('Dokumen ini masih berupa gambar halaman.')),
            TombolUtama(teks: t.isEmpty ? 'Buka halamannya' : 'Cocokkan dengan berkas asli', ikon: Icons.picture_as_pdf_outlined, garis: true, ketuk: () => buka<void>(context, LayarPdf(judul: '${d['judul']}', isi: () => _asli(widget.id), namaBerkas: '${d['namaFile']}'))),
            const SizedBox(height: 10),
          ],
          if (bolehKelolaDokumen) TombolUtama(key: const Key('hapus-dokumen'), teks: 'Hapus', ikon: Icons.delete_outline, garis: true, merah: true, ketuk: () => _hapus(d)),
        ]),
      );
}

/// Satu bagian bacaan ebook (.dk2-isi di web).
class BarisEbook extends StatelessWidget {
  const BarisEbook(this.b, {super.key, this.sebelum = ''});
  final Blok b;
  final String sebelum; // jenis bagian di atasnya

  @override
  Widget build(BuildContext context) {
    final (k, t, no) = b;
    const isi = TextStyle(fontSize: 16, height: 1.7);
    Widget bernomor(String tanda, double lebar) => Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          ConstrainedBox(constraints: BoxConstraints(minWidth: lebar), child: Text(tanda, style: isi.copyWith(color: Warna.hijau, fontWeight: FontWeight.w700))),
          Expanded(child: Text(t, style: isi)),
        ]);
    final (double atas, double bawah, Widget w) = switch (k) {
      'hm' => (sebelum.isEmpty ? 4.0 : 26.0, 6.0, Semantics(header: true, child: Text(t, textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w800, color: Warna.hijau)))),
      'h' => (sebelum.isEmpty ? 2.0 : 16.0, 8.0, Semantics(header: true, child: Text(t, style: const TextStyle(fontSize: 16.5, height: 1.35, fontWeight: FontWeight.w800, color: Warna.hijau)))),
      'js' => (0.0, sebelum == 'hm' ? 16.0 : 10.0, Text(t, textAlign: sebelum == 'hm' ? TextAlign.center : null, style: isi.copyWith(height: 1.45, fontWeight: FontWeight.w700))),
      'li' => (0.0, 8.0, bernomor('•', 24)),
      'ol' => (0.0, 8.0, bernomor(no, no.length > 2 ? 36 : 26)),
      _ => (0.0, 12.0, Text(t, style: isi)),
    };
    return Padding(padding: EdgeInsets.fromLTRB(18, atas, 18, bawah), child: Align(alignment: Alignment.topCenter, child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 780), child: SizedBox(width: double.infinity, child: w))));
  }
}

class LayarUbahDokumen extends StatefulWidget {
  const LayarUbahDokumen({super.key, this.id});
  final String? id;

  @override
  State<LayarUbahDokumen> createState() => _LayarUbahDokumenState();
}

class _LayarUbahDokumenState extends State<LayarUbahDokumen> {
  late final Dok? e = widget.id == null ? null : L.get('dokumen', widget.id!);
  late String judul = '${e?['judul'] ?? ''}', kategori = '${e?['kategori'] ?? 'Aturan santri'}', untuk = e?['untuk'] == 'semua' ? 'semua' : 'staf', isi = '${e?['isi'] ?? ''}';

  final _pembaca = GlobalKey<BacaTeksPdfState>();
  String berkas = '', tahap = ''; // nama berkas yang sudah menjadi ebook, dan keterangan selama membacanya
  List<int> kurang = const [];

  void _keterangan(String t) {
    if (mounted) setState(() => tahap = t);
  }

  Future<void> _pilih() async {
    if (tahap.isNotEmpty) return;
    try {
      final b = await PilihBerkas.ambil('dokumen');
      if (b == null || !mounted) return;
      if (b.isi.length > maksDokumen) return pesan(context, 'Berkas ${ukuranTeks(b.isi.length)}, paling besar 25 MB.');
      _keterangan('Membaca berkas…');
      final ext = b.nama.split('.').last.toLowerCase(), pdf = b.isi.length > 4 && String.fromCharCodes(b.isi.take(4)) == '%PDF';
      final TeksPdf r;
      if (pdf) {
        r = await _pembaca.currentState!.baca(b.isi, tahap: _keterangan);
      } else if (ext == 'docx') {
        _keterangan('Membaca isi Word…');
        r = (teks: await compute(teksWord, b.isi), kurang: const <int>[]);
      } else if (ext == 'txt') {
        r = (teks: utf8.decode(b.isi, allowMalformed: true).replaceFirst('\uFEFF', '').trim(), kurang: const <int>[]);
      } else {
        throw const GagalBaca('Pilih berkas PDF atau Word (.docx).');
      }
      if (!mounted) return;
      if (r.teks.isEmpty) throw GagalBaca(r.kurang.isEmpty ? 'Isi berkas tidak terbaca. Coba berkas Word aslinya, atau ketik isinya di kolom isi.' : 'PDF ini hasil pindai, jadi tulisannya tidak terbaca di HP. Pakai berkas Word aslinya, atau tambahkan lewat web.');
      setState(() {
        berkas = b.nama;
        kurang = r.kurang;
        isi = r.teks;
        if (judul.trim().isEmpty) {
          final n = b.nama.replaceFirst(RegExp(r'\.\w+$'), '').replaceAll(RegExp('_+'), ' ').trim();
          judul = n.length > 150 ? n.substring(0, 150) : n;
        }
        if (widget.id == null && RegExp(r'anggaran\s+(dasar|rumah\s+tangga)', caseSensitive: false).hasMatch(r.teks.substring(0, r.teks.length > 1500 ? 1500 : r.teks.length))) kategori = 'AD/ART';
      });
    } catch (x) {
      debugPrint('pilih dokumen: ${x.runtimeType}');
      if (mounted) pesan(context, x is GagalBaca ? x.pesan : x is GagalMuat ? x.pesan : 'Berkas tidak bisa dibaca.');
    } finally {
      _keterangan('');
    }
  }

  final _nomor = <String>[]; // nomor tiap bagian, tetap sama bila Simpan diulang

  Future<void> _simpan() async {
    final j = judul.trim(), t = isi.trim(), lama = ada(e?['namaFile']);
    if (tahap.isNotEmpty) return pesan(context, 'Tunggu sampai berkasnya selesai dibaca.');
    if (j.isEmpty) return pesan(context, 'Isi judul dokumen.');
    if (t.isEmpty && !lama) return pesan(context, 'Pilih berkas atau tulis isinya.');
    final bagian = bagiIsi(t), ts = _kini();
    while (_nomor.length < bagian.length) {
      _nomor.add(idBaru('dk'));
    }
    final ok = await simpan(context, () async {
      // bagian 1 disimpan terakhir, jadi paling atas di daftar
      for (var i = bagian.length - 1; i >= 0; i--) {
        final asal = i == 0 && widget.id != null, nama = bagian.length > 1 ? '${j.length > 135 ? j.substring(0, 135) : j} (bagian ${i + 1})' : j;
        if (asal && lama && untuk != e?['untuk']) await Simpan.tulis('dokumenFile', widget.id!, {'untuk': untuk}, gabung: true); // berkas lamanya ikut hak baca yang sama
        await Simpan.tulis('dokumen', asal ? widget.id! : _nomor[i], {'judul': nama, 'kategori': kategori, 'untuk': untuk, 'isi': bagian[i], if (asal && lama) ...{'namaFile': e!['namaFile'], 'ukuran': e!['ukuran'] ?? 0}, 'oleh': Data.aktif!.id, 'ts': ts + bagian.length - 1 - i}, ket: 'Dokumen $nama');
      }
    }, bagian.length > 1 ? 'Tersimpan menjadi ${bagian.length} bagian' : 'Dokumen disimpan');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => BacaTeksPdf(key: _pembaca, child: LayarData(
        judul: widget.id == null ? 'Dokumen baru' : 'Ubah dokumen',
        kol: const ['dokumen'],
        aksi: () => !bolehKelolaDokumen ? null : TombolUtama(key: const Key('simpan-dokumen'), teks: 'Simpan', ketuk: _simpan),
        isi: (context) => !bolehKelolaDokumen
            ? const [Keadaan('Dikelola Admin dan pimpinan.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  BarisDaftar(
                    key: const Key('berkas-dokumen'),
                    judul: berkas.isNotEmpty ? berkas : widget.id != null ? 'Ganti isi dari berkas' : 'Pilih berkas',
                    ket: tahap.isNotEmpty ? tahap : berkas.isNotEmpty ? 'Sudah menjadi ebook' : 'PDF atau Word, langsung diubah menjadi ebook',
                    ikon: Icons.upload_file_outlined,
                    kanan: tahap.isEmpty ? null : const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.4)),
                    panah: tahap.isEmpty,
                    ketuk: _pilih,
                  ),
                  if (kurang.isNotEmpty) Perhatian('Halaman ${kurang.join(', ')} berupa gambar dan belum terbaca. Lengkapi di kolom Isi.'),
                ]),
                Kartu(anak: [
                  IsianTeks(key: const Key('judul-dokumen'), label: 'Judul', nilai: judul, maks: 150, contoh: 'Mis. AD/ART Pondok, Tata Tertib Santri', ubah: (v) => judul = v),
                  IsianPilihan(label: 'Kategori', nilai: kategori, isi: [for (final c in kategoriDokumen) (c, c, '')], pilih: (v) => setState(() => kategori = v)),
                  IsianPilihan(label: 'Siapa yang bisa membaca', nilai: untuk, isi: const [('staf', 'Khusus ustadz dan staf', ''), ('semua', 'Ustadz, staf, santri, dan wali', '')], pilih: (v) => setState(() => untuk = v)),
                  IsianTeks(key: const Key('isi-dokumen'), label: 'Isi', nilai: isi, baris: 10, petunjuk: 'Bab dan Pasal di awal baris otomatis menjadi judul dan daftar isi.', ubah: (v) => isi = v),
                ]),
              ],
      ));
}

// ================= PENGUMUMAN =================
bool get bolehPengumuman => !_wali && L.peranSaya.any(const ['admin', 'mudir'].contains);

class LayarPengumuman extends StatefulWidget {
  const LayarPengumuman({super.key});

  @override
  State<LayarPengumuman> createState() => _LayarPengumumanState();
}

class _LayarPengumumanState extends State<LayarPengumuman> {
  int ke = 0;
  String judul = '', isi = '', link = '', poster = '';

  Future<void> _kirim() async {
    if (judul.trim().isEmpty) return pesan(context, 'Judulnya belum diisi.');
    for (final u in [link, poster]) {
      if (u.trim().isNotEmpty && Uri.tryParse(u.trim())?.scheme != 'https') return pesan(context, 'Tautan diawali https://');
    }
    final d = {'judul': judul.trim(), 'isi': isi.trim(), 'lampiran': '', 'link': link.trim(), 'poster': poster.trim(), 'oleh': Data.aktif!.id, 'ts': _kini()};
    if (!await simpan(context, () => Simpan.baru('pengumuman', 'p', d), 'Pengumuman terkirim ke semua akun') || !mounted) return;
    setState(() {
      ke++;
      judul = isi = link = poster = '';
    });
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengumuman',
        bantuan: bolehPengumuman ? 'pengumuman' : null,
        sub: () => bolehPengumuman ? 'Tampil di semua akun' : 'Dari Admin dan Mudir',
        kol: const ['staffEdit', 'pengumuman'],
        isi: (context) {
          final l = [for (final p in L.all('pengumuman')) if (p['hapus'] != true) p]..sort(_baruDulu);
          return [
            if (bolehPengumuman)
              Kartu(judul: 'Buat pengumuman', anak: [
                IsianTeks(key: ValueKey('pj-$ke'), label: 'Judul', nilai: judul, maks: 90, contoh: 'Misal: Jadwal perpulangan santri', ubah: (v) => judul = v),
                IsianTeks(key: ValueKey('pi-$ke'), label: 'Isi', nilai: isi, baris: 4, maks: 4000, contoh: 'Tulis isi pengumuman', ubah: (v) => isi = v),
                IsianTeks(key: ValueKey('pl-$ke'), label: 'Tautan informasi (opsional)', nilai: link, contoh: 'https://', petunjuk: 'Tautan pendaftaran, dokumen, atau halaman resmi.', ubah: (v) => link = v),
                IsianTeks(key: ValueKey('pp-$ke'), label: 'Tautan gambar poster (opsional)', nilai: poster, contoh: 'https://', ubah: (v) => poster = v),
                TombolUtama(key: const Key('kirim-pengumuman'), teks: 'Kirim pengumuman', ikon: Icons.campaign_outlined, ketuk: _kirim),
              ]),
            Kartu(judul: 'Semua pengumuman', anak: [
              if (l.isEmpty) const Keadaan('Belum ada pengumuman.', ikon: Icons.campaign_outlined),
              for (final p in l)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Icon(Icons.campaign_outlined, color: Warna.hijau),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('${p['judul']}', style: const TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w700)),
                        Text('${ada(p['oleh']) ? L.pendek(p['oleh']) : 'Pondok'} · ${L.fmtTgl(L.tglWib(p['ts']))}${ada(p['lampiran']) ? ' · ${p['lampiran']}' : ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                        if (ada(p['isi'])) Padding(padding: const EdgeInsets.only(top: 6), child: Text('${p['isi']}', style: const TextStyle(fontSize: 14, height: 1.55))),
                        if (ada(p['link'])) TextButton.icon(onPressed: () => bukaTautan(context, '${p['link']}'), icon: const Icon(Icons.open_in_new, size: 18), label: const Text('Buka tautan')),
                      ]),
                    ),
                    if (bolehPengumuman)
                      IconButton(
                        key: Key('hapus-${p['id']}'),
                        tooltip: 'Hapus pengumuman ${p['judul']}',
                        icon: const Icon(Icons.close, size: 20, color: Warna.redup),
                        onPressed: () async {
                          if (await tanya(context, 'Hapus pengumuman?', '${p['judul']}', 'Hapus') && context.mounted) await simpan(context, () => Simpan.hapus('pengumuman', '${p['id']}', ket: 'Pengumuman ${p['judul']}'), 'Pengumuman dihapus');
                        },
                      ),
                  ]),
                ),
            ]),
          ];
        },
      );
}

// ================= DATA ALUMNI =================
bool get _admin => !_wali && L.peranSaya.contains('admin');
List<Dok> kabarAlumni([Object? id]) => [for (final k in L.all('alumniKabar')) if (id == null || k['alumni'] == id) k]..sort(_baruDulu);
String _tanyaKabar(Dok a) =>
    "Assalamu'alaikum warahmatullahi wabarakatuh.\n\nKepada ${a['nama']}${ada(a['lulus']) ? ', alumni ${a['lulus']}' : ''}, bagaimana kabarnya? Kami dari Kampung Qur'an Al Muawanah ingin memperbarui data alumni. Mohon dibalas:\n1. Sekolah, pondok, atau kegiatan sekarang\n2. Kota tempat tinggal\n3. Kabar yang ingin dibagikan (boleh dengan foto)\n\nJazakumullahu khairan.";

class LayarAlumni extends StatefulWidget {
  const LayarAlumni({super.key, this.q = ''});
  final String q;

  @override
  State<LayarAlumni> createState() => _LayarAlumniState();
}

class _LayarAlumniState extends State<LayarAlumni> {
  late String q = widget.q;
  String ang = '', saring = '';

  Future<void> _dariSantri() async {
    final sudah = {for (final a in L.all('alumni')) a['santri']};
    final id = await pilihSantri(context, [for (final s in L.daftarSantri) if (!sudah.contains(s['id'])) s]);
    final s = id == null ? null : L.santri(id);
    if (s == null || !mounted) return;
    await buka<void>(context, LayarUbahAlumni(awal: {'nama': s['nama'], 'nis': s['nis'], 'kelas': s['kelas'], 'hafalan': L.hafal(s).jumlah, 'santri': s['id']}));
  }

  void _bacaKabar(Dok x) => lembar<void>(context, '${x['judul']}', (c, _) => [
        if (ada(x['foto'])) Padding(padding: const EdgeInsets.only(bottom: 12), child: ClipRRect(borderRadius: BorderRadius.circular(16), child: gambarSimpan(x['foto'], label: 'Foto kabar'))),
        Text([if (ada(x['nama'])) '${x['nama']}', L.fmtTgl(L.tglWib(x['ts']))].join(', '), style: const TextStyle(fontSize: 13, color: Warna.redup)),
        const SizedBox(height: 8),
        Text('${x['isi'] ?? ''}', style: const TextStyle(fontSize: 15, height: 1.6)),
      ]);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Data Alumni',
        bantuan: 'alumni',
        sub: () => '${L.all('alumni').length} alumni',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit', 'dataAwal', 'setoran', 'alumni', 'alumniKabar'],
        isi: (context) {
          final semua = [...L.all('alumni')], tahun = {for (final a in semua) '${a['lulus']}'}.toList()..sort((a, b) => b.compareTo(a));
          final kota = {for (final a in semua) if (ada(a['kota'])) '${a['kota']}'.trim().toLowerCase()}.length, studi = semua.where((a) => ada(a['lanjut'])).length, k = q.trim().toLowerCase();
          final l = [
            for (final a in semua)
              if ((ang.isEmpty || '${a['lulus']}' == ang) && (saring.isEmpty || !ada(a['lanjut'])) && (k.isEmpty || '${a['nama']} ${a['nis'] ?? ''} ${a['lulus']} ${a['lanjut'] ?? ''} ${a['kota'] ?? ''}'.toLowerCase().contains(k))) a,
          ]..sort((a, b) => '${b['lulus']}' != '${a['lulus']}' ? '${b['lulus']}'.compareTo('${a['lulus']}') : '${a['nama']}'.compareTo('${b['nama']}'));
          final kb = kabarAlumni().take(5).toList(), angkatan = <String, List<Dok>>{};
          for (final a in l) {
            (angkatan['${a['lulus']}'] ??= []).add(a);
          }
          return [
            if (semua.isNotEmpty)
              Kartu(anak: [
                DeretAngka([('Alumni', '${semua.length}', '${tahun.length} angkatan', null), ('Tercatat studinya', '$studi', studi < semua.length ? '${semua.length - studi} belum ada kabar' : 'semua tercatat', null), ('Kota', '$kota', 'domisili', null)]),
              ]),
            KotakCari(petunjuk: 'Cari nama, angkatan, studi lanjut, kota', ubah: (v) => setState(() => q = v)),
            if (semua.isNotEmpty)
              _Saring(
                isi: [('', 'Semua'), for (final t in tahun) (t, t), if (studi < semua.length) ('kosong', 'Belum ada kabar')],
                nilai: saring.isNotEmpty ? saring : ang,
                pilih: (v) => setState(() {
                  saring = v == 'kosong' ? v : '';
                  ang = v == 'kosong' ? '' : v;
                }),
              ),
            if (_admin) ...[
              TombolUtama(key: const Key('alumni-baru'), teks: 'Tambah alumni', ikon: Icons.add, ketuk: () => buka<void>(context, const LayarUbahAlumni())),
              const SizedBox(height: 10),
              TombolUtama(teks: 'Ambil dari santri', ikon: Icons.group_outlined, garis: true, ketuk: _dariSantri),
              const SizedBox(height: 10),
              if (semua.isNotEmpty) ...[TombolUtama(key: const Key('alumni-excel'), garis: true, teks: 'Unduh Excel', ikon: Icons.download_outlined, ketuk: () => unduhExcel(context, 'Data alumni', lembarAlumni)), const SizedBox(height: 10), TombolUtama(teks: 'Tulis kabar alumni', ikon: Icons.newspaper_outlined, garis: true, ketuk: () => buka<void>(context, const LayarKabarAlumni())), const SizedBox(height: 10)],
            ],
            if (bolehBacaArsip) ...[TombolUtama(teks: 'Arsip santri lulus dan pindah', ikon: Icons.description_outlined, garis: true, ketuk: () => buka<void>(context, const LayarArsip())), const SizedBox(height: 12)],
            if (kb.isNotEmpty && k.isEmpty && ang.isEmpty && saring.isEmpty)
              Kartu(judul: 'Kabar alumni', anak: [
                for (final x in kb)
                  Row(children: [
                    Expanded(
                      child: BarisDaftar(
                        judul: '${x['judul']}',
                        ket: [if (ada(x['nama'])) '${x['nama']}', L.fmtShort(L.tglWib(x['ts']))].join(', '),
                        ikon: Icons.newspaper_outlined,
                        depan: ada(x['foto']) ? ClipRRect(borderRadius: BorderRadius.circular(12), child: SizedBox(width: 52, height: 52, child: gambarSimpan(x['foto'], fit: BoxFit.cover, label: ''))) : null,
                        ketuk: () => _bacaKabar(x),
                      ),
                    ),
                    if (_admin)
                      IconButton(
                        tooltip: 'Hapus kabar ${x['judul']}',
                        icon: const Icon(Icons.delete_outline, size: 20, color: Warna.redup),
                        onPressed: () async {
                          if (await tanya(context, 'Hapus kabar ini?', 'Kabar hilang dari Kabar Pondok semua akun.', 'Hapus') && context.mounted) await simpan(context, () => Simpan.hapus('alumniKabar', '${x['id']}', ket: 'Kabar alumni ${x['judul']}'), 'Kabar alumni dihapus');
                        },
                      ),
                  ]),
              ]),
            if (l.isEmpty)
              Keadaan(semua.isNotEmpty ? 'Alumni tidak ditemukan.' : _admin ? 'Belum ada data alumni. Tambahkan manual atau dari santri aktif.' : 'Belum ada data alumni.', ikon: Icons.group_outlined),
            for (final e in angkatan.entries) ...[
              Padding(padding: const EdgeInsets.fromLTRB(4, 8, 4, 8), child: Text('Lulus ${e.key} · ${e.value.length} alumni', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
              for (final a in e.value) _kartu(a),
            ],
          ];
        },
      );

  Widget _kartu(Dok a) {
    final n = kabarAlumni(a['id']).length, wa = waNomor(a['hp']).isNotEmpty;
    return Kartu(
      judul: '${a['nama']}',
      kanan: _admin ? IconButton(key: Key('ubah-${a['id']}'), tooltip: 'Ubah ${a['nama']}', icon: const Icon(Icons.edit_outlined, size: 20), onPressed: () => buka<void>(context, LayarUbahAlumni(id: '${a['id']}'))) : null,
      anak: [
        if ([if (ada(a['nis'])) 'NIS ${a['nis']}', if (ada(a['kelas'])) 'Kelas ${a['kelas']}', if (n > 0) '$n kabar'] case final x when x.isNotEmpty) Text(x.join(' · '), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
        if (ada(a['hafalan'])) BarisNilai('Hafalan saat lulus', '${a['hafalan']}'),
        if (ada(a['lanjut'])) BarisNilai('Studi / kegiatan', '${a['lanjut']}'),
        if (ada(a['kota'])) BarisNilai('Domisili', '${a['kota']}'),
        if (ada(a['catatan'])) Catatan('${a['catatan']}'),
        if (wa || _admin)
          Wrap(spacing: 4, children: [
            if (wa) TextButton.icon(onPressed: () => bukaWa(context, a['hp'], _tanyaKabar(a)), icon: const Icon(Icons.chat_outlined, size: 18), label: const Text('Tanya kabar')),
            if (_admin) TextButton.icon(onPressed: () => buka<void>(context, LayarKabarAlumni(alumni: '${a['id']}')), icon: const Icon(Icons.newspaper_outlined, size: 18), label: const Text('Tulis kabar')),
            if (_admin && ada(a['santri'])) TextButton.icon(onPressed: () => buka<void>(context, LayarArsipRinci(sid: '${a['santri']}')), icon: const Icon(Icons.description_outlined, size: 18), label: const Text('Arsip')),
          ]),
      ],
    );
  }
}

class LayarUbahAlumni extends StatefulWidget {
  const LayarUbahAlumni({super.key, this.id, this.awal = const {}});
  final String? id;
  final Dok awal;

  @override
  State<LayarUbahAlumni> createState() => _LayarUbahAlumniState();
}

class _LayarUbahAlumniState extends State<LayarUbahAlumni> {
  static const _kolom = [
    ('nama', 'Nama lengkap', 'Nama alumni', 80), ('lulus', 'Tahun lulus', '2026', 4), ('nis', 'NIS', 'Boleh kosong', 20), ('kelas', 'Kelas terakhir', '9A', 10), ('hafalan', 'Hafalan saat lulus', 'Misal: 8 juz', 40), //
    ('lanjut', 'Studi lanjut atau kegiatan', 'Misal: MA, kuliah, mondok', 100), ('kota', 'Domisili', 'Kota', 40), ('hp', 'No. WhatsApp', 'Boleh kosong', 20), ('catatan', 'Catatan', '', 300),
  ];
  late final Dok a = widget.id == null ? widget.awal : (L.get('alumni', widget.id!) ?? const {});
  late final f = {for (final (k, _, __, ___) in _kolom) k: '${a[k] ?? (k == 'lulus' ? L.today().substring(0, 4) : '')}'};

  Future<void> _simpan() async {
    if (f['nama']!.trim().isEmpty || f['lulus']!.trim().isEmpty) return pesan(context, 'Nama dan tahun lulus wajib diisi.');
    final d = {for (final e in f.entries) e.key: e.value.trim(), if (ada(a['santri'])) 'santri': a['santri'], 'ts': _kini()};
    final ok = await simpan(context, () => Simpan.baru('alumni', 'al', d, id: widget.id, ket: 'Alumni ${f['nama']!.trim()}', catatBaru: true), widget.id == null ? 'Alumni ditambahkan' : 'Data alumni disimpan');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.id == null ? 'Tambah alumni' : 'Ubah data alumni',
        kol: const ['alumni'],
        aksi: () => TombolUtama(key: const Key('simpan-alumni'), teks: 'Simpan', ketuk: _simpan),
        isi: (context) => !_admin
            ? const [Keadaan('Data alumni dikelola Admin.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  for (final (k, l, c, m) in _kolom) IsianTeks(key: Key('al-$k'), label: l, nilai: f[k]!, contoh: c, maks: m, angka: k == 'lulus' || k == 'hp', baris: k == 'catatan' ? 3 : 1, ubah: (v) => f[k] = v),
                ]),
                if (widget.id != null)
                  TombolUtama(
                    teks: 'Hapus dari Data Alumni',
                    ikon: Icons.delete_outline,
                    garis: true,
                    merah: true,
                    ketuk: () async {
                      if (!await tanya(context, 'Hapus data alumni?', '${a['nama']} dihapus dari Data Alumni.', 'Hapus') || !context.mounted) return;
                      if (await simpan(context, () => Simpan.hapus('alumni', widget.id!, ket: 'Alumni ${a['nama']}'), 'Data alumni dihapus') && context.mounted) Navigator.pop(context);
                    },
                  ),
              ],
      );
}

class LayarKabarAlumni extends StatefulWidget {
  const LayarKabarAlumni({super.key, this.alumni = ''});
  final String alumni;

  @override
  State<LayarKabarAlumni> createState() => _LayarKabarAlumniState();
}

class _LayarKabarAlumniState extends State<LayarKabarAlumni> {
  late String alumni = widget.alumni;
  String judul = '', isi = '', foto = '';
  bool publik = false;

  Future<void> _simpan() async {
    if (judul.trim().isEmpty) return pesan(context, 'Judul kabar belum diisi.');
    final a = alumni.isEmpty ? null : L.get('alumni', alumni);
    final d = {'alumni': alumni, 'nama': '${a?['nama'] ?? ''}', 'lulus': '${a?['lulus'] ?? ''}', 'judul': judul.trim(), 'isi': isi.trim(), if (foto.isNotEmpty) 'foto': foto, 'publik': publik, 'ts': _kini(), 'oleh': Data.aktif!.id};
    if (await simpan(context, () => Simpan.baru('alumniKabar', 'ak', d), 'Kabar alumni tampil di Kabar Pondok') && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tulis kabar alumni',
        kol: const ['alumni'],
        aksi: () => TombolUtama(key: const Key('simpan-kabar-alumni'), teks: 'Bagikan ke Kabar', ikon: Icons.send_outlined, ketuk: _simpan),
        isi: (context) => !_admin
            ? const [Keadaan('Kabar alumni ditulis Admin.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  IsianPilihan(label: 'Tentang alumni', nilai: alumni, isi: [('', 'Umum, semua alumni', ''), for (final a in [...L.all('alumni')]..sort((x, y) => '${x['nama']}'.compareTo('${y['nama']}'))) ('${a['id']}', '${a['nama']}', 'Lulus ${a['lulus']}')], pilih: (v) => setState(() => alumni = v)),
                  IsianTeks(key: const Key('judul-kabar-alumni'), label: 'Judul', nilai: judul, maks: 90, contoh: 'Misal: Lulus seleksi kuliah di Madinah', ubah: (v) => judul = v),
                  IsianTeks(label: 'Isi kabar', nilai: isi, baris: 5, maks: 1500, ubah: (v) => isi = v),
                  if (foto.isNotEmpty) ...[
                    ClipRRect(borderRadius: BorderRadius.circular(16), child: gambarSimpan(foto, label: 'Foto kabar')),
                    TextButton.icon(onPressed: () => setState(() => foto = ''), icon: const Icon(Icons.close, size: 18), label: const Text('Hapus foto')),
                  ] else
                    TombolIsian(teks: 'Tambah foto (boleh kosong)', ikon: Icons.photo_camera_outlined, ketuk: () async {
                      final x = await ambilGambar(context, 'Foto kabar');
                      if (x != null && mounted) setState(() => foto = x);
                    }),
                  const SizedBox(height: 8),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    value: publik,
                    onChanged: (v) => setState(() => publik = v),
                    title: const Text('Tampilkan juga untuk tamu', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                    subtitle: const Text('Tanpa ini, hanya akun pondok yang melihat. Pastikan alumni mengizinkan.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
                  ),
                ]),
              ],
      );
}
