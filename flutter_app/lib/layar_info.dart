// Info Pondok (src/dokumen.js), Pengumuman (src/s_admin.js), dan Data Alumni (src/alumni.js).
import 'dart:convert';
import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'jpeg.dart';
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show gambarSimpan;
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
const kategoriDokumen = ['Aturan santri', 'SOP & panduan ustadz', 'Kurikulum', 'Surat keputusan', 'Formulir', 'Lainnya'];
const _gayaDokumen = <String, (IconData, String)>{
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
  final t = '${d['isi'] ?? ''}'.replaceAll(RegExp(r'\s+'), ' ').trim();
  return t.isEmpty ? 'Ketuk untuk membaca' : (t.length > 130 ? '${t.substring(0, 130).replaceFirst(RegExp(r'\s\S*$'), '')}…' : t);
}

/// Teks dirapikan menjadi judul (h), butir (li), nomor (ol), dan paragraf (p); baris pecah dari PDF disambung (IsiRapi di web).
List<(String, String, String)> isiRapi(String teks) {
  final blok = <(String, String, String)>[];
  String? para;
  void tutup() {
    if (para != null) blok.add(('p', para!, ''));
    para = null;
  }

  for (final mentah in teks.replaceAll('\r', '').split('\n')) {
    final b = mentah.trim();
    if (b.isEmpty) {
      tutup();
      continue;
    }
    final butir = RegExp(r'^[-•*●▪◦–]\s+(.*)').firstMatch(b);
    if (butir != null) {
      tutup();
      blok.add(('li', butir[1]!, ''));
      continue;
    }
    final no = RegExp(r'^(\d{1,2}|[a-zA-Z])[.)]\s+(.*)').firstMatch(b);
    if (no != null && (RegExp(r'\d').hasMatch(no[1]!) || b.length < 200)) {
      tutup();
      blok.add(('ol', no[2]!, no[1]!));
      continue;
    }
    final huruf = b.replaceAll(RegExp('[^A-Za-z]'), '');
    if (b.length <= 80 &&
        !RegExp(r'[.,;]$').hasMatch(b) &&
        ((huruf.length >= 3 && huruf == huruf.toUpperCase()) || b.endsWith(':') || RegExp(r'^(BAB|Bab|Pasal|Bagian)\s+([IVXLC]+|\d+|[A-Z])\b').hasMatch(b))) {
      tutup();
      blok.add(('h', b.replaceFirst(RegExp(r':$'), ''), ''));
      continue;
    }
    if (para != null && !RegExp('[.:;!?"”)]\$').hasMatch(para!)) {
      para = '$para $b';
    } else {
      tutup();
      para = b;
    }
  }
  tutup();
  return blok;
}

class LayarDokumen extends StatefulWidget {
  const LayarDokumen({super.key});

  @override
  State<LayarDokumen> createState() => _LayarDokumenState();
}

class _LayarDokumenState extends State<LayarDokumen> {
  String q = '', kat = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Info Pondok',
        bantuan: 'dokumen',
        sub: () => _wali ? 'Aturan dan informasi untuk santri dan wali' : 'Aturan, SOP, dan informasi pondok',
        kol: const ['dokumen'],
        isi: (context) {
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
      );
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

class LayarBacaDokumen extends StatelessWidget {
  const LayarBacaDokumen({super.key, required this.id});
  final String id;

  Future<void> _asli(BuildContext context, Dok d) async {
    try {
      final f = await Data.satu('dokumenFile', id), t = '${f?['file'] ?? ''}', i = t.indexOf('base64,');
      if (i < 0) throw const FormatException('kosong');
      final berkas = File('${(await getTemporaryDirectory()).path}/${'${d['namaFile'] ?? 'Dokumen.pdf'}'.replaceAll(RegExp(r'[^\w .()-]'), '_')}');
      await berkas.writeAsBytes(base64Decode(t.substring(i + 7)));
      if (!context.mounted) return;
      final kotak = context.findRenderObject() as RenderBox?;
      await SharePlus.instance.share(ShareParams(files: [XFile(berkas.path, mimeType: 'application/pdf')], sharePositionOrigin: kotak == null ? null : kotak.localToGlobal(Offset.zero) & kotak.size));
    } catch (x) {
      debugPrint('pdf: $x');
      if (context.mounted) pesan(context, 'Berkas belum bisa dibuka. Periksa internet lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Informasi',
        sub: () => '${L.get('dokumen', id)?['kategori'] ?? ''}',
        kol: const ['dokumen'],
        kanan: bolehKelolaDokumen ? IconButton(tooltip: 'Ubah', color: Colors.white, icon: const Icon(Icons.edit_outlined), onPressed: () => buka<void>(context, LayarUbahDokumen(id: id))) : null,
        isi: (context) {
          final d = L.get('dokumen', id);
          if (d == null || (_wali && d['untuk'] != 'semua')) return const [Keadaan('Informasi tidak ditemukan.', ikon: Icons.menu_book_outlined)];
          const isi = TextStyle(fontSize: 15.5, height: 1.65);
          return [
            Kartu(anak: [
              Text('${d['judul']}', style: const TextStyle(fontSize: 20, height: 1.35, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Text('${d['ts'] != null ? 'Diperbarui ${L.fmtTgl(L.tglWib(d['ts']), false)}' : ''}${!_wali ? (d['untuk'] == 'semua' ? ' · Untuk ustadz, staf, dan wali' : ' · Khusus ustadz dan staf') : ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              const SizedBox(height: 6),
              for (final (k, t, n) in isiRapi('${d['isi'] ?? ''}'))
                switch (k) {
                  'h' => Padding(padding: const EdgeInsets.only(top: 16), child: Text(t, style: const TextStyle(fontSize: 16.5, height: 1.4, fontWeight: FontWeight.w700, color: Warna.hijau))),
                  'li' || 'ol' => Padding(padding: const EdgeInsets.only(top: 8), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [ConstrainedBox(constraints: const BoxConstraints(minWidth: 24), child: Text(k == 'li' ? '•' : '$n.', style: isi.copyWith(color: Warna.hijau, fontWeight: FontWeight.w700))), Expanded(child: Text(t, style: isi))])),
                  _ => Padding(padding: const EdgeInsets.only(top: 10), child: Text(t, style: isi)),
                },
            ]),
            if (ada(d['namaFile'])) ...[TombolUtama(teks: 'Buka berkas PDF', ikon: Icons.picture_as_pdf_outlined, garis: true, ketuk: () => _asli(context, d)), const SizedBox(height: 10)],
            if (bolehKelolaDokumen)
              TombolUtama(
                key: const Key('hapus-dokumen'),
                teks: 'Hapus',
                ikon: Icons.delete_outline,
                garis: true,
                merah: true,
                ketuk: () async {
                  if (!await tanya(context, 'Hapus informasi ini?', '${d['judul']}', 'Hapus') || !context.mounted) return;
                  final ok = await simpan(context, () async {
                    if (ada(d['namaFile'])) await Simpan.buang('dokumenFile', id);
                    await Simpan.hapus('dokumen', id, ket: 'Dokumen ${d['judul']}');
                  }, 'Dihapus');
                  if (ok && context.mounted) Navigator.pop(context);
                },
              ),
          ];
        },
      );
}

class LayarUbahDokumen extends StatefulWidget {
  const LayarUbahDokumen({super.key, this.id});
  final String? id;

  @override
  State<LayarUbahDokumen> createState() => _LayarUbahDokumenState();
}

class _LayarUbahDokumenState extends State<LayarUbahDokumen> {
  late final Dok? e = widget.id == null ? null : L.get('dokumen', widget.id!);
  late String judul = '${e?['judul'] ?? ''}', kategori = '${e?['kategori'] ?? kategoriDokumen.first}', untuk = e?['untuk'] == 'semua' ? 'semua' : 'staf', isi = '${e?['isi'] ?? ''}';

  BerkasPilihan? pdf;
  int isian = 0; // menggambar ulang kotak isian sesudah judul terisi sendiri dari nama berkas

  Future<void> _pilihPdf() async {
    try {
      final b = await PilihBerkas.ambil('pdf');
      if (b == null || !mounted) return;
      if (b.isi.length < 5 || String.fromCharCodes(b.isi.take(4)) != '%PDF') return pesan(context, 'Pilih berkas PDF.');
      if (b.isi.length > maksPdf) return pesan(context, 'Berkas ${ukuranTeks(b.isi.length)}, paling besar ${ukuranTeks(maksPdf)}. Perkecil dulu PDF-nya.');
      setState(() {
        pdf = b;
        if (judul.trim().isEmpty) {
          judul = b.nama.replaceFirst(RegExp(r'\.pdf$', caseSensitive: false), '');
          isian++;
        }
      });
    } catch (x) {
      debugPrint('pilih pdf: $x');
      if (mounted) pesan(context, 'Berkas tidak bisa dibaca.');
    }
  }

  Future<void> _simpan() async {
    if (judul.trim().isEmpty) return pesan(context, 'Isi judul dokumen.');
    if (isi.trim().isEmpty && !ada(e?['namaFile']) && pdf == null) return pesan(context, 'Isi teks dokumen atau pilih berkas PDF.');
    final id = widget.id ?? idBaru('dk'), b = pdf;
    final ok = await simpan(context, () async {
      // berkas PDF ikut hak baca yang sama dengan keterangannya
      if (b != null) {
        await Simpan.tulis('dokumenFile', id, {'file': 'data:application/pdf;base64,${base64Encode(b.isi)}', 'untuk': untuk});
      } else if (ada(e?['namaFile']) && untuk != e?['untuk']) {
        await Simpan.tulis('dokumenFile', id, {'untuk': untuk}, gabung: true);
      }
      await Simpan.tulis('dokumen', id, {'judul': judul.trim(), 'kategori': kategori, 'untuk': untuk, 'isi': isi, if (b != null) ...{'namaFile': b.nama.length > 120 ? b.nama.substring(0, 120) : b.nama, 'ukuran': b.isi.length} else if (ada(e?['namaFile'])) ...{'namaFile': e!['namaFile'], 'ukuran': e!['ukuran'] ?? 0}, 'oleh': Data.aktif!.id, 'ts': _kini()}, ket: 'Dokumen ${judul.trim()}');
    }, 'Dokumen disimpan');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.id == null ? 'Dokumen baru' : 'Ubah dokumen',
        kol: const ['dokumen'],
        aksi: () => TombolUtama(key: const Key('simpan-dokumen'), teks: 'Simpan', ketuk: _simpan),
        isi: (context) => !bolehKelolaDokumen
            ? const [Keadaan('Dikelola Admin dan pimpinan.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  BarisDaftar(
                    key: const Key('pdf-dokumen'),
                    judul: pdf?.nama ?? (ada(e?['namaFile']) ? '${e!['namaFile']}' : 'Pilih berkas PDF'),
                    sub: pdf != null ? '${ukuranTeks(pdf!.isi.length)}, belum disimpan' : ada(e?['namaFile']) ? 'Ketuk untuk mengganti berkasnya' : 'Boleh kosong. Paling besar ${ukuranTeks(maksPdf)}.',
                    ikon: Icons.picture_as_pdf_outlined,
                    ketuk: _pilihPdf,
                  ),
                ]),
                Kartu(key: ValueKey(isian), anak: [
                  IsianTeks(key: const Key('judul-dokumen'), label: 'Judul', nilai: judul, maks: 150, contoh: 'Mis. Tata Tertib Santri 2026/2027', ubah: (v) => judul = v),
                  IsianPilihan(label: 'Kategori', nilai: kategori, isi: [for (final c in kategoriDokumen) (c, c, '')], pilih: (v) => setState(() => kategori = v)),
                  IsianPilihan(label: 'Siapa yang bisa membaca', nilai: untuk, isi: const [('staf', 'Khusus ustadz dan staf', ''), ('semua', 'Ustadz, staf, santri, dan wali', '')], pilih: (v) => setState(() => untuk = v)),
                  IsianTeks(key: const Key('isi-dokumen'), label: 'Isi teks', nilai: isi, baris: 10, maks: 60000, petunjuk: 'Baris berawalan tanda hubung atau nomor tampil sebagai daftar.', ubah: (v) => isi = v),
                ]),
                const Catatan('Isi teks dipakai untuk pencarian. Kalau dokumennya hanya PDF, tulis ringkasannya di Isi teks.'),
              ],
      );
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
    if (!await tanya(context, 'Kirim pengumuman?', '"${judul.trim()}" tampil di semua akun, termasuk wali.', 'Kirim') || !mounted) return;
    final d = {'judul': judul.trim(), 'isi': isi.trim(), 'lampiran': '', 'link': link.trim(), 'poster': poster.trim(), 'oleh': Data.aktif!.id, 'ts': _kini()};
    if (!await simpan(context, () => Simpan.tulis('pengumuman', idBaru('p'), d), 'Pengumuman terkirim ke semua akun') || !mounted) return;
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
                IsianTeks(key: ValueKey('pj-$ke'), label: 'Judul', nilai: judul, maks: 90, contoh: 'Misal: Jadwal perpulangan akhir semester', ubah: (v) => judul = v),
                IsianTeks(key: ValueKey('pi-$ke'), label: 'Isi', nilai: isi, baris: 5, maks: 4000, ubah: (v) => isi = v),
                IsianTeks(key: ValueKey('pl-$ke'), label: 'Tautan informasi (boleh kosong)', nilai: link, contoh: 'https://', petunjuk: 'Tautan pendaftaran, dokumen, atau halaman resmi.', ubah: (v) => link = v),
                IsianTeks(key: ValueKey('pp-$ke'), label: 'Tautan gambar poster (boleh kosong)', nilai: poster, contoh: 'https://', ubah: (v) => poster = v),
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
    final ok = await simpan(context, () => Simpan.tulis('alumni', widget.id ?? idBaru('al'), d, ket: 'Alumni ${f['nama']!.trim()}', catatBaru: true), widget.id == null ? 'Alumni ditambahkan' : 'Data alumni disimpan');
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
    if (await simpan(context, () => Simpan.tulis('alumniKabar', idBaru('ak'), d), 'Kabar alumni tampil di Kabar Pondok') && mounted) Navigator.pop(context);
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
