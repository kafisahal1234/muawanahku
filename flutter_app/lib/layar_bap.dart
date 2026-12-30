// Berita acara pelanggaran: formulir dengan saran tindakan, foto bukti, tanda tangan, dan rinciannya (src/s_kesantrian.js).
import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/gestures.dart';
import 'package:image_picker/image_picker.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_cetak.dart';
import 'kesantrian.dart';
import 'material.dart';
import 'memori.dart';
import 'pilih_santri.dart';
import 'riwayat.dart';
import 'sehat.dart' show perbaruiRekapPimpinan;
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

const _kol = [...kolInduk, 'izin', 'bap'];

/// Gambar "data:image/…;base64,…" menjadi isi berkasnya; null bila bukan gambar tersimpan.
Uint8List? isiGambar(Object? v) => bitaGambar('${v ?? ''}');

Widget gambarSimpan(Object? v, {double? tinggi, BoxFit fit = BoxFit.contain, String label = 'Foto'}) {
  final b = isiGambar(v), t = '${v ?? ''}';
  if (b != null) return Image.memory(b, height: tinggi, fit: fit, gaplessPlayback: true, semanticLabel: label);
  return t.startsWith('https://') ? Image.network(t, height: tinggi, fit: fit, semanticLabel: label, errorBuilder: (c, e, s) => const Text('Gambar belum bisa dimuat')) : const SizedBox.shrink();
}

class LayarFormBap extends StatefulWidget {
  const LayarFormBap({super.key, this.edit});
  final String? edit;

  @override
  State<LayarFormBap> createState() => _LayarFormBapState();
}

class _LayarFormBapState extends State<LayarFormBap> {
  bool siap = false;
  String santri = '', tanggal = L.today(), tempat = '', pel = '', kronologi = '', saksi = '', sanksi = '', foto = '', ttdSantri = '', ttdPetugas = '', tindakan = '', mulai = L.today();
  int hari = 7;

  Dok? get e => widget.edit == null ? null : L.get('bap', widget.edit!);
  (String, String, String, int)? get jenis => pelanggaranBawaan.where((x) => x.$1 == pel).firstOrNull;

  void _awal() {
    if (siap) return;
    siap = true;
    final r = e;
    if (r == null) return;
    String s(String k) => '${r[k] ?? ''}';
    final t = petaTindakan(r['tindakan']);
    santri = s('santri');
    tanggal = s('tanggal');
    tempat = s('tempat');
    pel = s('pelanggaran');
    kronologi = s('kronologi');
    saksi = s('saksi');
    sanksi = s('sanksi');
    foto = s('foto');
    ttdSantri = s('ttdSantri');
    ttdPetugas = s('ttdPetugas');
    tindakan = '${t?['jenis'] ?? 'teguran'}';
    hari = ((t?['hari'] as num?) ?? 7).toInt();
    mulai = '${t?['mulai'] ?? tanggal}';
  }

  Future<void> _ambilFoto() async {
    final asal = await lembar<ImageSource>(context, 'Foto bukti', (c, _) => [
          BarisDaftar(judul: 'Ambil foto', ikon: Icons.photo_camera_outlined, ketuk: () => Navigator.pop(c, ImageSource.camera)),
          BarisDaftar(judul: 'Pilih dari galeri', ikon: Icons.photo_library_outlined, ketuk: () => Navigator.pop(c, ImageSource.gallery)),
        ]);
    if (asal == null) return;
    try {
      final f = await ImagePicker().pickImage(source: asal, maxWidth: 900, maxHeight: 900, imageQuality: 60);
      if (f == null) return;
      final b = await f.readAsBytes();
      if (!mounted) return;
      if (b.length > 300000) return pesan(context, 'Foto terlalu besar. Pilih foto lain.');
      setState(() => foto = 'data:image/jpeg;base64,${base64Encode(b)}');
    } catch (x) {
      debugPrint('foto: $x');
      if (mounted) pesan(context, 'Foto tidak bisa dibaca.');
    }
  }

  late final _nomor = idBaru('b'), _nomorIzin = idBaru('i'); // tetap sama bila Simpan diulang

  Future<void> _simpan(String jt) async {
    final s = L.santri(santri), p = jenis, r = e, saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch;
    if (s == null) return pesan(context, 'Pilih santrinya dulu.');
    if (p == null) return pesan(context, 'Pilih jenis pelanggarannya dulu.');
    if (kronologi.trim().isEmpty) return pesan(context, 'Tulis kronologinya dulu.');
    final t = {'jenis': jt, if (jt == 'skorsing') 'hari': hari, if (jt == 'skorsing' || jt == 'kembali') 'mulai': mulai};
    if (!await tanya(context, r != null ? 'Simpan perubahan BAP?' : 'Simpan BAP?', '${s['nama']}: ${p.$2} (${p.$4} poin). Tindakan: ${namaTindakan(t)}.', 'Simpan') || !mounted) return;
    final id = widget.edit ?? _nomor, lama = [for (final i in L.all('izin')) if (i['bap'] == id) i];
    final isi = <String, dynamic>{
      'santri': santri, 'tanggal': tanggal, 'tempat': tempat.trim(), 'pelanggaran': p.$1, 'pelanggaranNama': p.$2, 'tingkat': p.$3, 'poin': p.$4, 'kronologi': kronologi.trim(), 'saksi': saksi.trim(), 'sanksi': sanksi.trim(),
      'foto': foto, 'ttdSantri': ttdSantri, 'ttdPetugas': ttdPetugas, 'tindakan': t,
      if (r != null) ...{'oleh': r['oleh'], 'ts': r['ts'], 'diubah': {'oleh': saya, 'ts': kini}} else ...{'oleh': saya, 'ts': kini},
    };
    final ok = await simpan(context, () async {
      await Simpan.tulis('bap', id, isi, ket: 'BAP ${s['nama']} · ${p.$2}');
      // skorsing otomatis tampil di daftar izin, Catat Kembali, dan akun wali; ikut berubah atau hilang saat BAP dikoreksi
      if (jt == 'skorsing') {
        final iz = {'santri': santri, 'jenis': 'Skorsing', 'alasan': 'Skorsing $hari hari · ${p.$2}', 'keluar': keIso('${mulai}T${wibKini().substring(11)}'), 'kembali': selesaiSkorsing(mulai, hari), 'penjemput': ada(s['ayah']) ? 'Bapak ${s['ayah']} (ayah)' : 'Wali santri', 'bap': id};
        await (lama.isNotEmpty ? Simpan.tulis('izin', '${lama.first['id']}', iz, gabung: true, ket: 'Skorsing ${s['nama']}') : Simpan.tulis('izin', _nomorIzin, {...iz, 'status': 'aktif', 'oleh': saya, 'ts': kini + 1}));
      } else {
        for (final i in lama) {
          await Simpan.hapus('izin', '${i['id']}', ket: 'Status skorsing (tindakan BAP diubah)');
        }
      }
    }, r != null ? 'BAP diperbarui' : 'BAP tersimpan · ${p.$4} poin');
    if (!ok) return;
    perbaruiRekapPimpinan(santri, (r != null && '${r['tanggal']}'.compareTo(tanggal) < 0 ? '${r['tanggal']}' : tanggal).substring(0, 7)).catchError((Object x) => debugPrint('rekap: $x'));
    if (!mounted) return;
    r != null ? Navigator.pop(context) : Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarBap(id: id)));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.edit != null ? 'Ubah BAP' : 'Form BAP',
        bantuan: 'formBap',
        kol: const [..._kol, 'cekSehat', 'rekapPimpinan'],
        sub: () => 'Berita acara pelanggaran · Pondok ${pondokSaya()}',
        kunciIsi: const Key('bap-form'),
        aksi: () {
          _awal();
          return TombolUtama(teks: widget.edit != null ? 'Simpan perubahan' : 'Simpan BAP', ketuk: () => _simpan(_jt()));
        },
        isi: (context) {
          _awal();
          final p = jenis, s = santri.isEmpty ? null : L.santri(santri), jt = _jt(), pd = e == null ? pondokSaya() : L.pondokSantriDok(L.santri(e!['santri']) ?? const {});
          final saran = s != null && p != null && widget.edit == null ? saranTindakan(santri, p.$3, p.$4) : null, surat = tindakanId(jt).surat;
          return [
            Kartu(judul: 'Santri', anak: [
              IsianSantri(list: [for (final x in L.daftarSantri) if (L.pondokSantriDok(x) == pd) x], nilai: santri, pilih: (v) => setState(() => santri = v)),
              if (s != null) Text('${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'} · total poin saat ini ${poinSantri(santri)}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
            ]),
            Kartu(judul: 'Kejadian', anak: [
              DuaKolom(
                IsianTanggal(label: 'Tanggal', nilai: tanggal, sampai: L.today(), ubah: (v) => setState(() => tanggal = v)),
                IsianTeks(label: 'Tempat', nilai: tempat, contoh: 'Kamar 3', ubah: (v) => tempat = v),
                kiri: 3,
                kanan: 2,
              ),
              IsianPilihan(key: const Key('jenis-pelanggaran'), label: 'Jenis pelanggaran', nilai: pel, contoh: 'Pilih pelanggaran', isi: [for (final x in pelanggaranBawaan) if (x.$3 != 'Ringan' || x.$1 == pel) (x.$1, x.$2, '${x.$3} · ${x.$4} poin')], pilih: (v) => setState(() => pel = v)),
              IsianTeks(key: const Key('kronologi'), label: 'Kronologi', nilai: kronologi, baris: 4, contoh: 'Ceritakan singkat kejadiannya', ubah: (v) => kronologi = v),
              IsianTeks(label: 'Saksi', nilai: saksi, contoh: 'Misal: wali asrama', ubah: (v) => saksi = v),
            ]),
            Kartu(judul: 'Tindakan', kanan: saran == null ? null : Pil('Total ${saran.total} poin', nada: 'red'), anak: [
              if (saran != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Material(
                    color: jt == saran.jenis ? Warna.hijauMuda : const Wl(0xFFFFF6E3),
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      key: const Key('saran-tindakan'),
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => setState(() {
                        tindakan = saran.jenis;
                        if (saran.hari > 0) hari = saran.hari;
                      }),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(children: [
                          Icon(jt == saran.jenis ? Icons.check_circle : Icons.lightbulb_outline, color: jt == saran.jenis ? Warna.hijau : const Wt(0xFF8F5F00)),
                          const SizedBox(width: 10),
                          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Saran sistem: ${namaTindakan({'jenis': saran.jenis, 'hari': saran.hari})}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)), Text(saran.alasan, style: const TextStyle(fontSize: 12.5, color: Warna.redup))])),
                        ]),
                      ),
                    ),
                  ),
                )
              else if (widget.edit == null)
                const Catatan('Pilih santri dan jenis pelanggaran, sistem akan menyarankan tindakan sesuai poin dan riwayat SP.'),
              IsianPilihan(label: 'Jenis tindakan', nilai: jt, isi: [for (final t in daftarTindakan) (t.id, t.nama, '')], pilih: (v) => setState(() => tindakan = v)),
              if (jt == 'skorsing') IsianPilihan(label: 'Lama skorsing', nilai: '$hari', isi: [for (final n in {1, 2, 3, 5, 7, 10, 14, 21, 30, hari}.toList()..sort()) ('$n', '$n hari', '')], pilih: (v) => setState(() => hari = int.parse(v))),
              if (jt == 'skorsing' || jt == 'kembali') IsianTanggal(label: jt == 'skorsing' ? 'Mulai' : 'Berlaku sejak', nilai: mulai, ubah: (v) => setState(() => mulai = v)),
              IsianTeks(label: 'Keterangan tindakan', nilai: sanksi, baris: 2, contoh: 'Misal: HP disita sampai perpulangan, membersihkan masjid 3 hari', ubah: (v) => sanksi = v),
              if (p != null) Text('Surat otomatis: Berita Acara, Pemberitahuan ke wali${surat == 'sp' ? ', Surat Peringatan' : surat == 'skorsing' ? ', Surat Keputusan Skorsing' : surat == 'kembali' ? ', Surat Pengembalian Santri' : ''}.', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
            Kartu(judul: 'Bukti dan tanda tangan', anak: [
              if (foto.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: ClipRRect(borderRadius: BorderRadius.circular(14), child: gambarSimpan(foto, tinggi: 200, fit: BoxFit.cover, label: 'Foto bukti'))),
              TombolUtama(teks: foto.isEmpty ? 'Ambil / pilih foto' : 'Ganti foto', ikon: Icons.photo_camera_outlined, garis: true, ketuk: _ambilFoto),
              const SizedBox(height: 14),
              TandaTangan(label: 'Santri', nilai: ttdSantri, ubah: (v) => ttdSantri = v),
              TandaTangan(label: 'Petugas', nilai: ttdPetugas, ubah: (v) => ttdPetugas = v),
            ]),
          ];
        },
      );

  String _jt() {
    if (tindakan.isNotEmpty) return tindakan;
    final p = jenis;
    return santri.isEmpty || p == null ? 'teguran' : saranTindakan(santri, p.$3, p.$4).jenis;
  }
}

/// Kotak tanda tangan; hasil gambar PNG hitam tembus pandang.
class TandaTangan extends StatefulWidget {
  const TandaTangan({super.key, required this.label, required this.nilai, required this.ubah});
  final String label, nilai;
  final void Function(String) ubah;

  @override
  State<TandaTangan> createState() => _TandaTanganState();
}

class _TandaTanganState extends State<TandaTangan> {
  final garisTtd = <List<Offset>>[];
  late String lama = widget.nilai;
  Size ukuran = Size.zero;

  static void _lukis(Canvas c, List<List<Offset>> g) {
    final k = Paint()
      ..color = const Color(0xFF000000)
      ..strokeWidth = 2.2
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    for (final l in g) {
      if (l.length == 1) c.drawCircle(l.first, 1.1, Paint()..color = const Color(0xFF000000));
      final p = Path()..moveTo(l.first.dx, l.first.dy);
      for (final o in l.skip(1)) {
        p.lineTo(o.dx, o.dy);
      }
      c.drawPath(p, k);
    }
  }

  Future<void> _jadiGambar() async {
    if (garisTtd.isEmpty || ukuran.isEmpty) return;
    final r = ui.PictureRecorder(), c = Canvas(r)..scale(2);
    _lukis(c, garisTtd);
    final g = await r.endRecording().toImage((ukuran.width * 2).round(), (ukuran.height * 2).round());
    final b = await g.toByteData(format: ui.ImageByteFormat.png);
    if (b != null) widget.ubah('data:image/png;base64,${base64Encode(b.buffer.asUint8List())}');
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text('Tanda tangan ${widget.label.toLowerCase()}', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
            TextButton(
              onPressed: () {
                setState(() {
                  garisTtd.clear();
                  lama = '';
                });
                widget.ubah('');
              },
              child: const Text('Hapus'),
            ),
          ]),
          Container(
            height: 130,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(14), border: Border.all(color: Warna.rel)),
            child: LayoutBuilder(builder: (context, b) {
              ukuran = b.biggest;
              // Pengenal gerak "eager": goresan tidak direbut guliran layar
              return RawGestureDetector(
                gestures: {
                  _GeserSegera: GestureRecognizerFactoryWithHandlers<_GeserSegera>(_GeserSegera.new, (g) {
                    g
                      ..onStart = (d) {
                        setState(() {
                          lama = '';
                          garisTtd.add([d.localPosition]);
                        });
                      }
                      ..onUpdate = (d) {
                        setState(() => garisTtd.last.add(d.localPosition));
                      }
                      ..onEnd = (_) {
                        _jadiGambar();
                      };
                  }),
                },
                child: Stack(fit: StackFit.expand, children: [
                  if (lama.isNotEmpty) gambarSimpan(lama, label: 'Tanda tangan ${widget.label}'),
                  CustomPaint(painter: _LukisTtd([...garisTtd], _lukis)),
                ]),
              );
            }),
          ),
        ]),
      );
}

class _GeserSegera extends PanGestureRecognizer {
  @override
  void addAllowedPointer(PointerDownEvent event) {
    super.addAllowedPointer(event);
    resolve(GestureDisposition.accepted);
  }
}

class _LukisTtd extends CustomPainter {
  _LukisTtd(this.g, this.lukis);
  final List<List<Offset>> g;
  final void Function(Canvas, List<List<Offset>>) lukis;

  @override
  void paint(Canvas canvas, Size size) => lukis(canvas, g);
  @override
  bool shouldRepaint(_LukisTtd lama) => true;
}

class LayarBap extends StatelessWidget {
  const LayarBap({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Berita Acara Pelanggaran',
        kol: _kol,
        sub: () => L.get('bap', id) == null ? '' : L.fmtTgl('${L.get('bap', id)!['tanggal']}'),
        kunciIsi: const Key('bap-isi'),
        isi: (context) {
          final b = L.get('bap', id), s = L.santri(b?['santri']), wali = Data.aktif!.wali;
          if (b == null || s == null || !(wali || bolehBap(s))) return const [Keadaan('Data tidak ditemukan.')];
          Widget ttd(String l, Object? v) => Expanded(child: Column(children: [SizedBox(height: 70, child: gambarSimpan(v, tinggi: 70, label: 'Tanda tangan $l')), const Divider(), Text(l, style: const TextStyle(fontSize: 12.5, color: Warna.redup))]));
          return [
            Kartu(pita: true, anak: [
              const Center(child: Text('BERITA ACARA PELANGGARAN', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, letterSpacing: .3))),
              Center(child: Text('No. ${nomorBap(b)} · Pondok ${L.pondokSantriDok(s)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
              const Divider(height: 24),
              BarisNilai('Santri', '${s['nama']} · ${s['kelas']}'),
              BarisNilai('Asrama', '${L.asrama(s['asrama'])?['nama'] ?? '—'}'),
              BarisNilai('Tanggal / tempat', '${L.fmtTgl('${b['tanggal']}')} · ${ada(b['tempat']) ? b['tempat'] : '—'}'),
              BarisNilai('Pelanggaran', [if (ada(b['pelanggaranNama']) || ada(b['pelanggaran'])) namaPelanggaran(b), if (ada(b['tingkat'])) '${b['tingkat']}', '${b['poin'] ?? 0} poin'].join(' · '), nada: 'red'),
              BarisNilai('Saksi', ada(b['saksi']) ? '${b['saksi']}' : '—'),
              BarisNilai('Tindakan', '${namaTindakan(b['tindakan'])}${ada(b['sanksi']) ? ' · ${b['sanksi']}' : ''}'),
              const SizedBox(height: 8),
              const Text('Kronologi', style: TextStyle(fontSize: 13.5, color: Warna.redup)),
              Text('${b['kronologi'] ?? ''}', style: const TextStyle(fontSize: 14.5, height: 1.5)),
              if (ada(b['foto'])) Padding(padding: const EdgeInsets.only(top: 12), child: ClipRRect(borderRadius: BorderRadius.circular(14), child: gambarSimpan(b['foto'], label: 'Foto bukti'))),
              const SizedBox(height: 14),
              Row(children: [ttd('Santri', b['ttdSantri']), const SizedBox(width: 16), ttd('Petugas', b['ttdPetugas'])]),
              Text('Dicatat oleh ${L.pendek(b['oleh'])}${b['diubah'] != null ? ' · dikoreksi ${L.pendek((b['diubah'] as Map)['oleh'])}' : ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
            if (!wali) ...[
            Kartu(judul: 'Surat otomatis', kanan: Pil('${suratUntukBap(b).length} surat', nada: 'gold'), anak: [
              for (final (k, n, t) in suratUntukBap(b)) BarisDaftar(judul: n, ket: '$t · No. ${nomorBap(b, k == 'bap' ? 'BAP' : k == 'pemberitahuan' ? 'PP' : k == 'sp' ? 'SP-${tindakanId(petaTindakan(b['tindakan'])?['jenis']).ke}' : k == 'skorsing' ? 'SKR' : 'PSO')}', ikon: Icons.description_outlined, key: Key('surat-$k'), ketuk: () => bukaCetak(context, n, Cetakan.surat(k, id, '${s['id']}'), sub: '${s['nama']}')),
            ]),
            if (ada(s['hpWali'])) TombolUtama(teks: 'Kabari wali lewat WhatsApp', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, s['hpWali'], pesanBap(s, b))) else const Catatan(tanpaWa),
            const SizedBox(height: 10),
            TombolKoreksi(col: 'bap', rec: b, label: 'Ubah / hapus BAP ini'),
            ],
          ];
        },
      );
}
