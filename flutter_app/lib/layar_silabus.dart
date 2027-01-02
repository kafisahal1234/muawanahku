// Silabus per mapel, kelas, dan semester: daftar, peta kelas, susun, ajukan, periksa, dan pilihan materi di Jurnal
// (src/silabus.js). Tiap perubahan langsung tersimpan.

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'jejak.dart' show samaIsi;
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_silabus_unggah.dart';
import 'material.dart';
import 'pilih_berkas.dart';
import 'silabus.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'teks_utuh.dart';
import 'tema_pekan.dart' show SakelarTema;

const kolSilabus = ['santriEdit', 'staffEdit', 'kalender', 'jadwal', 'silabus', 'absenKelas'];

const capaiJurnal = [('tuntas', 'Tuntas'), ('sebagian', 'Sebagian'), ('ulang', 'Diulang')];
const _artiCapai = {'tuntas': 'Materi sudah selesai diajarkan.', 'sebagian': 'Belum selesai, dilanjutkan pertemuan berikutnya.', 'ulang': 'Santri belum paham, materi akan diajarkan lagi.'};

const _emas = Color(0xFFD9A02B);
String _mapel(String id) => mapelBawaan[id] ?? id;
String _rentang(String a, String b) => a.substring(0, 7) == b.substring(0, 7) ? '${int.parse(a.substring(8))}–${L.fmtShort(b)}' : '${L.fmtShort(a)} – ${L.fmtShort(b)}';
Color _warna(String nada) => warnaNada(nada).$2;

Widget _pilihSemester(String nilai, void Function(String) pilih, {bool tetap = false}) =>
    DeretPilih<String>(diKepala: true, tetap: tetap, isi: const [('ganjil', 'Semester Ganjil'), ('genap', 'Semester Genap')], nilai: nilai, pilih: pilih);

/// Baris ringkas kemajuan satu kelas: dipakai di Mapel, Jurnal, Papan Kelengkapan, dan daftar silabus.
class KartuProgres extends StatelessWidget {
  const KartuProgres({super.key, required this.mapel, required this.kelas, this.judul, this.sub, this.smt, this.ketuk});
  final String mapel, kelas;
  final String? judul, sub, smt;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) {
    final p = progresSilabus(mapel, kelas, smt: smt), setuju = p.status == 'disetujui';
    final (kata, nada) = p.nada;
    final kanan = setuju ? '${p.selesai} dari ${p.total} tuntas' : p.total > 0 && p.status != 'draf' ? '${p.total} materi' : '';
    return Semantics(
      button: ketuk != null,
      child: InkWell(
        onTap: ketuk,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 13, horizontal: 2),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(judul ?? 'Kelas $kelas', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, height: 1.35)),
                if (ada(sub)) Text(sub!, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                const SizedBox(height: 4),
                Row(children: [
                  Expanded(child: Text(kata, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: _warna(nada)))),
                  if (kanan.isNotEmpty) Text(kanan, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                ]),
                if (setuju) ...[const SizedBox(height: 4), Batang(p.pct ?? 0, nada: nada == 'red' ? 'red' : 'green')],
              ]),
            ),
            if (ketuk != null) const Padding(padding: EdgeInsets.only(left: 8), child: Icon(Icons.chevron_right, size: 20, color: Warna.redup)),
          ]),
        ),
      ),
    );
  }
}

// ---------- Daftar silabus ----------
class LayarSilabus extends StatefulWidget {
  const LayarSilabus({super.key, this.mapel});
  final String? mapel; // null = semua mapel yang diampu atau dipantau

  @override
  State<LayarSilabus> createState() => _LayarSilabusState();
}

class _LayarSilabusState extends State<LayarSilabus> {
  String? _smt;
  String get smt => _smt ?? smtKerja();

  void _buka(Pasangan p) => buka<void>(context, LayarSilabusEdit(mapel: p.mapel, kelas: p.kelas, smt: smt));

  List<Widget> _baris(List<Pasangan> l, String Function(Pasangan) judul, [String Function(Pasangan)? sub]) => [
        for (final (i, p) in l.indexed) ...[
          if (i > 0) const Divider(height: 1, color: Warna.garisTipis),
          KartuProgres(key: Key('silabus-${p.mapel}-${p.kelas}'), mapel: p.mapel, kelas: p.kelas, smt: smt, judul: judul(p), sub: sub?.call(p), ketuk: () => _buka(p)),
        ],
      ];

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Silabus',
        bantuan: 'silabus',
        kol: kolSilabus,
        sub: () => '${widget.mapel == null ? 'Tahun' : '${_mapel(widget.mapel!)}, tahun'} ajaran ${L.tp}',
        bawah: () => _pilihSemester(smt, (v) => setState(() => _smt = v)),
        isi: (context) {
          final lp = lingkupPondok(), semua = [for (final p in pasangan()) if (widget.mapel == null || p.mapel == widget.mapel) p];
          final saya = [for (final p in semua) if (mengampu(p.mapel, p.kelas)) p], pantau = [if (widget.mapel == null) for (final p in semua) if (lp.contains(pondokKelas(p.kelas))) p];
          String status(Pasangan p) => progresSilabus(p.mapel, p.kelas, smt: smt).status;
          final periksa = [for (final p in pantau) if (status(p) == 'diajukan') p];
          return [
            if (periksa.isNotEmpty)
              Kartu(key: const Key('silabus-periksa'), judul: 'Perlu Anda periksa', kanan: Pil('${periksa.length}', nada: 'gold'), anak: _baris(periksa, (p) => '${_mapel(p.mapel)} kelas ${p.kelas}', (p) => '${guruPasangan(p.mapel, p.kelas, p.guru)?['pendek'] ?? ''}')),
            if (saya.isNotEmpty) Kartu(judul: 'Kelas yang Anda ajar', anak: _baris(saya, (p) => '${widget.mapel == null ? '${_mapel(p.mapel)} kelas' : 'Kelas'} ${p.kelas}')),
            if (pantau.isNotEmpty)
              Kartu(judul: 'Semua kelas', kanan: Text('${pantau.where((p) => status(p) == 'disetujui').length} dari ${pantau.length} disetujui', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
                _PetaKelas(pantau, smt, _buka),
                const SizedBox(height: 12),
                const Catatan('Persen = materi yang sudah tuntas. Merah = tertinggal dari rencana. Ketuk kotak untuk membuka silabusnya.'),
              ]),
            if (widget.mapel == null && L.peranSaya.contains('wadir_kurikulum')) const SakelarTema(),
            if (saya.isEmpty && pantau.isEmpty) const Keadaan('Belum ada mapel yang Anda ampu atau pantau.', ikon: Icons.description_outlined),
          ];
        },
      );
}

/// Tabel mapel × kelas: satu kotak satu silabus.
class _PetaKelas extends StatelessWidget {
  const _PetaKelas(this.info, this.smt, this.ketuk);
  final List<Pasangan> info;
  final String smt;
  final void Function(Pasangan) ketuk;

  @override
  Widget build(BuildContext context) {
    final kelas = {for (final p in info) p.kelas}.toList(), mapel = [for (final m in mapelBawaan.keys) if (info.any((p) => p.mapel == m)) m];
    Widget baris(Widget awal, List<Widget> sel) => Padding(
          padding: const EdgeInsets.only(bottom: 6),
          child: Row(children: [
            Expanded(flex: 12, child: awal),
            for (final s in sel) ...[const SizedBox(width: 6), Expanded(flex: 10, child: s)],
          ]),
        );
    return Column(children: [
      baris(const Text('Mapel', style: TextStyle(fontSize: 13, color: Warna.redup)), [for (final k in kelas) Text(k, textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))]),
      for (final m in mapel)
        baris(TeksUtuh(_mapel(m), rata: TextAlign.start, baris: 3, gaya: const TextStyle(fontSize: 13.5, height: 1.25)), [
          for (final k in kelas)
            if (info.where((p) => p.mapel == m && p.kelas == k).firstOrNull case final x?) _sel(x) else const SizedBox(height: 58),
        ]),
    ]);
  }

  Widget _sel(Pasangan x) {
    final p = progresSilabus(x.mapel, x.kelas, smt: smt);
    final (teks, nada) = switch (p.status) {
      'belum' => ('Belum', ''),
      'draf' => ('Draf', 'muted'),
      'diajukan' => ('Periksa', 'gold'),
      'revisi' => ('Revisi', 'red'),
      _ => ('${p.pct}%', p.tertinggal > 0 ? 'red' : 'green'),
    };
    final (dasar, tinta, _) = warnaNada(nada);
    final ket = p.status == 'disetujui' ? '${p.selesai}/${p.total}' : p.total > 0 ? '${p.total} materi' : '';
    return Semantics(
      button: true,
      label: '${_mapel(x.mapel)} kelas ${x.kelas}: ${p.nada.$1}',
      excludeSemantics: true,
      child: Material(
        color: nada.isEmpty ? Colors.transparent : dasar,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: nada.isEmpty ? const BorderSide(color: Warna.rel, width: 1.5) : BorderSide.none),
        child: InkWell(
          key: Key('peta-${x.mapel}-${x.kelas}'),
          borderRadius: BorderRadius.circular(12),
          onTap: () => ketuk(x),
          child: SizedBox(
            height: 58,
            child: Center(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Text(teks, style: TextStyle(fontSize: 14, fontWeight: nada.isEmpty ? FontWeight.w500 : FontWeight.w700, color: nada.isEmpty ? Warna.redup : tinta)),
                  if (ket.isNotEmpty) Text(ket, style: TextStyle(fontSize: 11.5, color: tinta)),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ---------- Susun / lihat satu silabus ----------
class LayarSilabusEdit extends StatefulWidget {
  const LayarSilabusEdit({super.key, required this.mapel, required this.kelas, this.smt});
  final String mapel, kelas;
  final String? smt;

  @override
  State<LayarSilabusEdit> createState() => _LayarSilabusEditState();
}

class _LayarSilabusEditState extends State<LayarSilabusEdit> {
  late String smt = widget.smt ?? smtKerja();
  bool semua = false; // pekan lama yang sudah tuntas ikut tampil
  bool baruMasuk = false; // baru kembali dari unggah: sebutkan langkah berikutnya
  String get mapel => widget.mapel;
  String get kelas => widget.kelas;
  String get id => silabusId(mapel, kelas, smt);
  ProgresSilabus get p => progresSilabus(mapel, kelas, smt: smt);
  bool get setuju => bolehSetujui(kelas);
  bool get boleh => bolehUbahSilabus(mapel, kelas);
  bool get sendiri => mengampu(mapel, kelas);
  String get nama => '${_mapel(mapel)} kelas $kelas';

  Future<bool> _simpan(String kabar, {List<Dok> Function(List<Dok>)? ubah, String? statusBaru, bool tetap = false, Dok? catatan}) {
    final lama = statusSilabus(L.get('silabus', id)), doc = susunSilabus(mapel, kelas, smt, ubah: ubah, statusBaru: statusBaru, tetap: tetap, catatan: catatan);
    final ulang = lama == 'disetujui' && doc['status'] == 'diajukan';
    return simpan(context, () => Simpan.tulis('silabus', id, doc), ulang ? 'Tersimpan dan diajukan lagi untuk disetujui' : kabar);
  }

  // ---- materi
  void _butir([Dok? lama, String? bab]) {
    final baru = lama == null, bt = p.butir;
    final x = <String, dynamic>{...?lama, if (baru) ...{'id': idBaru('b'), 'bab': bab ?? (bt.isEmpty ? '' : '${bt.last['bab'] ?? ''}'), 'materi': '', 'tujuan': '', 'jp': 1, 'pekan': ''}};
    var yakinHapus = false;
    Future<void> kirim(BuildContext c, {bool lagi = false}) async {
      final pekan = int.tryParse('${x['pekan']}') ?? 0;
      final y = {...x, 'materi': '${x['materi']}'.trim(), 'bab': '${x['bab'] ?? ''}'.trim(), 'tujuan': '${x['tujuan'] ?? ''}'.trim(), 'jp': (int.tryParse('${x['jp']}') ?? 1).clamp(1, 20), 'pekan': pekan > 0 ? pekan : ''};
      if (!ada(y['selesai'])) y.remove('selesai');
      final tanda = !baru && samaIsi({...lama}..remove('selesai'), {...y}..remove('selesai'));
      final ok = await _simpan(baru ? 'Materi ditambahkan' : 'Materi disimpan', tetap: tanda, ubah: (l) => baru ? [...l, y] : [for (final b in l) b['id'] == y['id'] ? y : b]);
      if (!ok || !c.mounted) return;
      Navigator.pop(c);
      if (lagi && mounted) _butir(null, '${y['bab']}');
    }

    Future<void> geser(StateSetter set, int d) async {
      final ok = await _simpan(d < 0 ? 'Materi dinaikkan' : 'Materi diturunkan', ubah: (l) {
        final i = l.indexWhere((b) => b['id'] == x['id']), j = i + d;
        if (i < 0 || j < 0 || j >= l.length) return l;
        final n = [...l];
        return n..[i] = l[j]..[j] = l[i];
      });
      if (ok && mounted) set(() {});
    }

    lembar<void>(context, baru ? 'Materi baru' : 'Ubah materi', (c, set) {
      final kosong = '${x['materi']}'.trim().isEmpty, i = p.butir.indexWhere((b) => b['id'] == x['id']), pekan = p.pekan;
      return [
        IsianTeks(key: const Key('butir-materi'), label: 'Materi', contoh: 'Misal: Tata cara wudhu', nilai: '${x['materi'] ?? ''}', ubah: (v) => set(() => x['materi'] = v)),
        IsianTeks(label: 'Bab (boleh kosong)', contoh: 'Misal: Bab 2 Thaharah', nilai: '${x['bab'] ?? ''}', ubah: (v) => x['bab'] = v),
        IsianTeks(key: const Key('butir-jp'), label: 'Butuh berapa pertemuan', angka: true, nilai: '${x['jp'] ?? 1}', ubah: (v) => x['jp'] = v),
        const Text('Mulai pekan', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        DropdownButtonFormField<int>(
          key: const Key('butir-pekan'),
          initialValue: pekan.any((w) => '${w.n}' == '${x['pekan']}') ? int.parse('${x['pekan']}') : 0,
          isExpanded: true,
          decoration: hiasIsian(),
          items: [
            const DropdownMenuItem(value: 0, child: Text('Otomatis')),
            for (final w in pekan) DropdownMenuItem(value: w.n, enabled: w.temu.isNotEmpty, child: Text('${w.n}: ${_rentang(w.dari, w.sampai)}${w.temu.isEmpty ? ' (libur)' : ''}', style: TextStyle(color: w.temu.isEmpty ? Warna.redup : null))),
          ],
          onChanged: (v) => x['pekan'] = v == null || v == 0 ? '' : v,
        ),
        const SizedBox(height: 14),
        IsianTeks(label: 'Tujuan pembelajaran (boleh kosong)', baris: 2, contoh: 'Misal: santri mampu mempraktikkan wudhu dengan benar', nilai: '${x['tujuan'] ?? ''}', ubah: (v) => x['tujuan'] = v),
        if (!baru && p.kini > 0)
          BarisCentang(key: const Key('butir-selesai'), teks: 'Sudah diajarkan', ket: 'Centang bila materinya selesai tetapi tidak tercatat di jurnal.', on: ada(x['selesai']), ketuk: () => set(() => x['selesai'] = ada(x['selesai']) ? '' : L.today())),
        if (p.status == 'disetujui' && !setuju) const Perhatian('Silabus ini sudah disetujui. Bila materinya diubah, silabus diajukan lagi untuk diperiksa.'),
        const SizedBox(height: 6),
        TombolUtama(key: const Key('butir-simpan'), teks: 'Simpan', ketuk: kosong ? null : () => kirim(c)),
        const SizedBox(height: 8),
        if (baru)
          TombolUtama(key: const Key('butir-lagi'), teks: 'Simpan, tambah lagi', ikon: Icons.add, garis: true, ketuk: kosong ? null : () => kirim(c, lagi: true))
        else ...[
          Row(children: [
            Expanded(child: TextButton.icon(onPressed: i > 0 ? () => geser(set, -1) : null, icon: const Icon(Icons.arrow_upward, size: 18), label: const Text('Naikkan'))),
            Expanded(child: TextButton.icon(onPressed: i < p.butir.length - 1 ? () => geser(set, 1) : null, icon: const Icon(Icons.arrow_downward, size: 18), label: const Text('Turunkan'))),
          ]),
          TombolUtama(
            key: const Key('butir-hapus'),
            teks: yakinHapus ? 'Yakin hapus?' : 'Hapus materi',
            ikon: Icons.delete_outline,
            garis: !yakinHapus,
            merah: true,
            ketuk: () async {
              if (!yakinHapus) return set(() => yakinHapus = true);
              if (await _simpan('Materi dihapus', ubah: (l) => [for (final b in l) if (b['id'] != x['id']) b]) && c.mounted) Navigator.pop(c);
            },
          ),
        ],
      ];
    });
  }

  void _tempel() {
    var teks = '', cara = 'tambah';
    lembar<void>(context, 'Tempel dari Excel atau Word', (c, set) {
      final h = uraiTempel(teks);
      return [
        const Catatan('Satu baris menjadi satu materi. Dari Excel, urutan kolomnya: Bab, Materi, Tujuan, Jumlah pertemuan, Pekan. Kolom yang tidak ada boleh dikosongkan.'),
        IsianTeks(key: const Key('tempel'), label: 'Daftar materi', baris: 7, contoh: 'Macam-macam air\nTata cara wudhu\nTayammum', nilai: teks, ubah: (v) => set(() => teks = v)),
        if (p.butir.isNotEmpty) ...[DeretPilih(isi: const [('tambah', 'Tambahkan di bawah'), ('ganti', 'Ganti semua')], nilai: cara, pilih: (v) => set(() => cara = v)), const SizedBox(height: 8)],
        for (final b in h.take(5)) BarisDaftar(judul: '${b['materi']}', ket: '${ada(b['bab']) ? '${b['bab']}, ' : ''}${b['jp']} pertemuan'),
        if (h.length > 5) Catatan('dan ${h.length - 5} materi lagi'),
        const SizedBox(height: 8),
        TombolUtama(
          key: const Key('tempel-masuk'),
          teks: h.isEmpty ? 'Masukkan' : 'Masukkan ${h.length} materi',
          ketuk: h.isEmpty
              ? null
              : () async {
                  if (await _simpan('${h.length} materi dimasukkan', ubah: (l) => cara == 'ganti' ? gantiButir(l, h) : [...l, ...h]) && c.mounted) Navigator.pop(c);
                },
        ),
      ];
    });
  }

  void _salin() => lembar<void>(context, 'Salin dari kelas lain', (c, _) {
        final l = sumberSalin(mapel, kelas, smt);
        return [
          if (l.isEmpty) Keadaan('Belum ada silabus ${_mapel(mapel)} di kelas lain.', ikon: Icons.description_outlined) else Catatan('Materinya disalin ke $nama. Setelah itu bisa diubah tanpa memengaruhi kelas asalnya.'),
          for (final s in l)
            MulaiDari(Icons.description_outlined, 'Kelas ${s['kelas']}, semester ${semesterInfo('${s['smt']}').nama}', '${butirDari(s).length} materi, tahun ajaran ${'${s['tp'] ?? ''}'.replaceAll('-', '/')}', () async {
              final b = butirDari(s);
              if (await _simpan('${b.length} materi disalin dari kelas ${s['kelas']}', ubah: (x) => [...x, ...salinButir(b, s['smt'] == smt)]) && c.mounted) Navigator.pop(c);
            }, key: Key('salin-${s['kelas']}-${s['smt']}')),
        ];
      });

  List<Widget> _cara([BuildContext? c]) {
    VoidCallback lalu(void Function() f) => () {
          if (c != null) Navigator.pop(c);
          f();
        };
    return [
      MulaiDari(Icons.upload_file_outlined, 'Unggah berkas silabus', 'Word, Excel, atau PDF. Isinya dibaca, lalu Anda periksa dulu.', lalu(_unggah), key: const Key('cara-unggah')),
      MulaiDari(Icons.edit_outlined, 'Ketik satu per satu', 'Tulis materi, jumlah pertemuan, dan tujuannya', lalu(_butir), key: const Key('cara-ketik')),
      MulaiDari(Icons.content_paste, 'Tempel dari Excel atau Word', 'Satu baris menjadi satu materi', lalu(_tempel), key: const Key('cara-tempel')),
      MulaiDari(Icons.layers_outlined, 'Salin dari kelas lain', 'Silabus ${_mapel(mapel)} yang sudah ada', lalu(_salin), key: const Key('cara-salin')),
    ];
  }

  /// Berkas langsung dipilih di sini, lalu dibaca dan diperiksa di layar berikutnya.
  Future<void> _unggah() async {
    try {
      final f = await PilihBerkas.ambil('silabus');
      if (f == null || !mounted) return;
      final h = await buka<String>(context, LayarSilabusUnggah(mapel: mapel, kelas: kelas, smt: smt, berkas: f));
      if (!mounted) return;
      if (h == 'masuk') setState(() => baruMasuk = true);
      if (h == 'ketik') _butir();
      if (h == 'tempel') _tempel();
    } catch (e) {
      debugPrint('pilih silabus: $e');
      if (mounted) pesan(context, 'Berkasnya belum bisa dibuka. Coba pilih lagi.');
    }
  }

  void _revisi() {
    var teks = '';
    lembar<void>(context, 'Minta revisi', (c, set) => [
          IsianTeks(key: const Key('revisi'), label: 'Apa yang perlu diperbaiki?', baris: 4, maks: 500, contoh: 'Misal: praktik wudhu cukup 2 pertemuan, tambahkan materi tayammum', nilai: teks, ubah: (v) => set(() => teks = v)),
          TombolUtama(
            key: const Key('revisi-kirim'),
            teks: 'Kirim catatan',
            ikon: Icons.send_outlined,
            ketuk: teks.trim().isEmpty
                ? null
                : () async {
                    final cat = <String, dynamic>{'teks': teks.trim(), 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch};
                    if (await _simpan('Catatan revisi terkirim ke guru', statusBaru: 'revisi', catatan: cat) && c.mounted) Navigator.pop(c);
                  },
          ),
        ]);
  }

  /// Pesan WhatsApp yang pas dengan keadaannya: penyetuju ke guru, atau guru ke Wadir Kurikulum.
  (Object?, String)? _kabari(ProgresSilabus p) {
    String kirim(String isi) => "Assalamu'alaikum warahmatullahi wabarakatuh.\n$isi\nJazakallahu khairan.";
    final g = guruPasangan(mapel, kelas), judul = 'silabus *$nama* semester ${semesterInfo(smt).nama}';
    if (p.status == 'revisi' && setuju && !sendiri && g != null && waNomor(g['hp']).isNotEmpty) {
      return (g['hp'], kirim('Afwan ${L.pendek(g['id'])}, $judul perlu sedikit perbaikan:\n\n${(p.sil?['catatan'] as Map?)?['teks'] ?? ''}\n\nSilakan dibuka di aplikasi MuawanahQu, menu Silabus.'));
    }
    if (p.status != 'diajukan' || !sendiri || setuju) return null;
    final w = L.daftarStaf.where((s) => L.peran(s).contains('wadir_kurikulum') && s['id'] != Data.aktif!.id).firstOrNull;
    return w == null || waNomor(w['hp']).isEmpty ? null : (w['hp'], kirim('Afwan ${L.pendek(w['id'])}, $judul sudah saya ajukan di aplikasi MuawanahQu. Mohon diperiksa.'));
  }

  Widget? _aksi() {
    final s = p.status;
    if (p.butir.isEmpty) return null;
    if (setuju && (s == 'diajukan' || ((s == 'draf' || s == 'revisi') && sendiri))) {
      return Row(children: [
        if (!sendiri) ...[
          Expanded(child: TombolUtama(key: const Key('silabus-revisi'), teks: 'Minta revisi', ikon: Icons.edit_outlined, garis: true, ketuk: () async => _revisi())),
          const SizedBox(width: 10),
        ],
        Expanded(child: TombolUtama(key: const Key('silabus-setuju'), teks: sendiri ? 'Setujui silabus' : 'Setujui', ketuk: () => _simpan('Silabus disetujui', statusBaru: 'disetujui'))),
      ]);
    }
    if (!sendiri || (s != 'draf' && s != 'revisi')) return null;
    return TombolUtama(key: const Key('silabus-ajukan'), teks: s == 'revisi' ? 'Ajukan lagi' : 'Ajukan untuk disetujui', ikon: Icons.send_outlined, ketuk: () => _simpan('Silabus diajukan', statusBaru: 'diajukan'));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: nama,
        bantuan: 'silabusEdit',
        kol: kolSilabus,
        kunciIsi: const Key('silabus-isi'),
        sub: () => guruPasangan(mapel, kelas) == null ? 'Belum ada pengampu' : L.pendek(guruPasangan(mapel, kelas)!['id']),
        bawah: () => _pilihSemester(smt, (v) => setState(() {
              smt = v;
              semua = baruMasuk = false;
            }), tetap: true),
        aksi: _aksi,
        isi: _isi,
      );

  List<Widget> _isi(BuildContext context) {
    final p = this.p, bt = p.butir, acc = p.sil?['setuju'] as Map?, cat = p.sil?['catatan'] as Map?, wa = _kabari(p);
    // panduan untuk guru yang belum pernah menyusun silabus; hilang sendiri setelah silabus pertamanya ada
    final pertama = sendiri && !L.all('silabus').any((d) => butirDari(d).isNotEmpty && (d['dibuat'] ?? d['oleh']) == Data.aktif!.id);
    final ket = switch (p.status) {
      'belum' => boleh ? '' : 'Guru pengampu belum menyusun silabus semester ini.',
      'draf' => boleh ? 'Tersimpan otomatis. Ketuk materi untuk mengubah pekan atau jumlah pertemuannya. Bila sudah lengkap, ${setuju ? 'setujui silabusnya' : 'ajukan'} lewat tombol di bawah.' : 'Guru masih menyusun silabus ini.',
      'revisi' => sendiri ? 'Perbaiki sesuai catatan di bawah, lalu ajukan lagi.' : 'Menunggu perbaikan dari guru.',
      'diajukan' => setuju ? 'Periksa urutan materi dan jumlah pertemuannya, lalu setujui atau minta revisi.' : 'Sudah diajukan. Menunggu diperiksa Wadir Kurikulum.',
      _ => '${acc == null ? '' : 'Disetujui ${L.pendek(acc['oleh'])}, ${L.fmtTgl(L.tglWib(acc['ts']), false)}. '}Pilih materinya saat mengisi jurnal, kemajuannya terhitung sendiri.',
    };
    return [
      if (baruMasuk && bt.isNotEmpty && sendiri && (p.status == 'draf' || p.status == 'revisi'))
        Container(
          key: const Key('silabus-lanjut'),
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: warnaNada('green').$1, borderRadius: BorderRadius.circular(16)),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Icon(Icons.check_circle_outline, size: 21, color: _warna('green')),
            const SizedBox(width: 10),
            Expanded(child: Text('Materinya sudah masuk. Langkah berikutnya: ${setuju ? 'setujui silabusnya' : 'ajukan ke Wadir Kurikulum'} lewat tombol di bawah.', style: const TextStyle(fontSize: 14.5, height: 1.5, fontWeight: FontWeight.w600))),
          ]),
        ),
      if (bt.isNotEmpty) _PitaSemester(p),
      if (!pertama || bt.isNotEmpty)
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 14, 4, 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            _Alur(p.status),
            if (ket.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(ket, style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup))),
            if (cat != null && (p.status == 'revisi' || p.status == 'diajukan'))
              Container(
                key: const Key('silabus-catatan'),
                width: double.infinity,
                margin: const EdgeInsets.only(top: 12),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(color: warnaNada('gold').$1, borderRadius: BorderRadius.circular(14)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Catatan ${L.pendek(cat['oleh'])}', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: _warna('gold'))),
                  const SizedBox(height: 3),
                  Text('${cat['teks'] ?? ''}', style: const TextStyle(fontSize: 14.5, height: 1.5)),
                ]),
              ),
            if (wa != null) TextButton.icon(onPressed: () => bukaWa(context, wa.$1, wa.$2), icon: const Icon(Icons.chat_outlined, size: 19), label: const Text('Kabari lewat WhatsApp')),
            if (setuju && !sendiri && p.status == 'disetujui') TextButton(key: const Key('silabus-revisi'), onPressed: _revisi, child: const Text('Minta revisi')),
          ]),
        ),
      if (bt.isEmpty)
        if (!boleh)
          const Keadaan('Belum ada materi.', ikon: Icons.description_outlined)
        else ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 6, 4, 14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Mulai menyusun materi', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text('Ada ${p.temu} pertemuan di semester ${semesterInfo(smt).nama}, libur Kalender sudah dikurangi. Materi dibagi ke pekannya otomatis.', style: const TextStyle(fontSize: 14.5, height: 1.55, color: Warna.redup)),
              if (pertama) ...[
                const SizedBox(height: 14),
                for (final (i, (j, t)) in [
                  ('Masukkan materinya', 'Unggah berkas silabus yang sudah ada, atau ketik judul materinya. Bab dan tujuan boleh kosong.'),
                  ('Periksa pekannya', 'Ketuk materi yang butuh lebih dari 1 pertemuan, lalu ubah jumlahnya.'),
                  (setuju ? 'Setujui silabusnya' : 'Ajukan ke Wadir Kurikulum', 'Setelah disetujui, tinggal pilih materinya saat mengisi jurnal.'),
                ].indexed)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      _Bulat('${i + 1}', dasar: warnaNada('green').$1, tinta: _warna('green')),
                      const SizedBox(width: 12),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(j, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)), Text(t, style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))])),
                    ]),
                  ),
                const Text('Pilih cara memasukkan materi', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
              ],
            ]),
          ),
          ..._cara(),
        ]
      else ...[
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Rencana materi', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                Text('${bt.length} materi, butuh ${p.jp} dari ${p.temu} pertemuan', style: const TextStyle(fontSize: 13, color: Warna.redup)),
              ]),
            ),
            if (boleh)
              FilledButton.tonalIcon(
                key: const Key('tambah-materi'),
                onPressed: () => lembar<void>(context, 'Tambah materi', (c, _) => _cara(c)),
                icon: const Icon(Icons.add, size: 19),
                label: const Text('Tambah'),
                style: FilledButton.styleFrom(minimumSize: const Size(0, 44)),
              ),
          ]),
        ),
        if (p.jp > p.temu) Perhatian('Materi membutuhkan ${p.jp} pertemuan, padahal hanya ada ${p.temu}. Gabungkan atau kurangi sebagian.'),
        if (p.luar >= 2) Perhatian('${p.luar} jurnal berisi materi yang tidak ada di silabus, jadi tidak ikut dihitung di sini. Tidak apa-apa bila memang variasi atau tambahan.'),
        ..._garisWaktu(p),
        if (boleh && bt.any((b) => ada(b['pekan'])))
          TextButton(key: const Key('bagi-ulang'), onPressed: () => _simpan('Pekan dibagi ulang menurut Kalender', ubah: (l) => [for (final b in l) {...b, 'pekan': ''}]), child: const Text('Bagi ulang semua pekan otomatis')),
      ],
    ];
  }

  // ---- garis waktu: pekan (tanggal asli) lalu materi yang mulai pada pekan itu
  List<Widget> _garisWaktu(ProgresSilabus p) {
    final mulai = <int, List<int>>{};
    for (final (i, r) in p.jadwal.indexed) {
      (mulai[r.pekan] ??= []).add(i);
    }
    final baris = <_Pekan>[];
    for (final w in p.pekan) {
      final isi = mulai[w.n];
      if (isi != null) {
        baris.add(_Pekan(w, isi: isi));
      } else if (w.temu.isEmpty) {
        final a = baris.lastOrNull;
        if (a != null && a.libur != null && a.akhir.n == w.n - 1) {
          a.akhir = w;
          a.libur!.addAll(w.libur);
        } else {
          baris.add(_Pekan(w, libur: w.libur.isEmpty ? {'Tidak ada pertemuan'} : {...w.libur}));
        }
      } else if (w.n == p.kini) {
        baris.add(_Pekan(w, lanjut: [for (final (i, b) in p.butir.indexed) if (p.jadwal[i].dari.compareTo(w.sampai) <= 0 && p.jadwal[i].sampai.compareTo(w.dari) >= 0) '${b['materi']}']));
      }
    }
    // tanpa pekan sama sekali (Kalender kosong): semua materi tetap terlihat
    if (p.pekan.isEmpty) return [for (final i in Iterable<int>.generate(p.butir.length)) _materi(p, i)];
    bool beres(_Pekan x) => x.w.n < p.kini && (x.isi ?? const []).every((i) => p.tuntas.contains('${p.butir[i]['id']}'));
    var n = 0;
    while (n < baris.length && beres(baris[n])) {
      n++;
    }
    final lipat = !semua && n > 2 ? n : 0;
    return [
      if (lipat > 0)
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: FilledButton.tonalIcon(key: const Key('pekan-lama'), onPressed: () => setState(() => semua = true), icon: const Icon(Icons.check, size: 17), label: Text('Tampilkan ${baris.take(lipat).where((x) => x.isi != null).length} pekan yang sudah tuntas'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(44))),
        ),
      for (final (i, x) in baris.indexed) if (i >= lipat) _pekan(p, x, i == baris.length - 1),
    ];
  }

  Widget _pekan(ProgresSilabus p, _Pekan x, bool akhir) {
    final kini = x.libur == null && x.w.n == p.kini;
    return Stack(children: [
      if (!akhir) Positioned(left: 9, top: 20, bottom: 0, child: Container(width: 2, color: Warna.rel)),
      Positioned(
        left: 5,
        top: 6,
        child: Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: kini ? _emas : x.libur != null ? Colors.transparent : const Color(0xFF8FB3A1),
            border: x.libur != null ? Border.all(color: const Color(0xFF8FB3A1), width: 2) : null,
            boxShadow: kini ? [BoxShadow(color: warnaNada('gold').$1, spreadRadius: 4)] : null,
          ),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 0, 18),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Text(x.libur != null ? 'Libur' : 'Pekan ${x.w.n}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
            Text(_rentang(x.w.dari, x.akhir.sampai), style: const TextStyle(fontSize: 13, color: Warna.redup)),
            if (kini) Text('Pekan ini', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: _warna('gold'))),
          ]),
          if (x.isi == null)
            Text(x.libur != null ? x.libur!.join(', ') : x.lanjut.isEmpty ? 'Tidak ada materi baru. Bisa dipakai mengulang.' : 'Melanjutkan ${x.lanjut.join(', ')}', style: const TextStyle(fontSize: 14, color: Warna.redup))
          else ...[const SizedBox(height: 8), for (final i in x.isi!) _materi(p, i)],
        ]),
      ),
    ]);
  }

  Widget _materi(ProgresSilabus p, int i) {
    final b = p.butir[i], id = '${b['id']}', ok = p.tuntas.contains(id), telat = p.telat.contains(id), sebagian = !ok && p.pernah.contains(id);
    final (dasar, tinta, _) = warnaNada(telat ? 'red' : sebagian ? 'gold' : 'green');
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: const BorderSide(color: Warna.rel)),
        child: InkWell(
          key: Key('materi-$i'),
          borderRadius: BorderRadius.circular(14),
          onTap: boleh ? () => _butir(b) : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              _Bulat(ok ? null : '${i + 1}', dasar: ok ? WarnaDasar.hijau : dasar, tinta: ok ? Colors.white : tinta),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (ada(b['bab'])) Text('${b['bab']}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  Text('${b['materi']}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, height: 1.35)),
                  if (ada(b['tujuan'])) Text('${b['tujuan']}', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
                  const SizedBox(height: 3),
                  Text('${b['jp'] ?? 1} pertemuan${ok ? '' : telat ? ', tertinggal dari rencana' : sebagian ? ', baru sebagian' : ''}', style: TextStyle(fontSize: 12.5, color: !ok && (telat || sebagian) ? tinta : Warna.redup)),
                ]),
              ),
              if (boleh) const Padding(padding: EdgeInsets.only(left: 8, top: 4), child: Icon(Icons.edit_outlined, size: 17, color: Warna.redup)),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Pekan {
  _Pekan(this.w, {this.isi, this.libur, this.lanjut = const []}) : akhir = w;
  final Pekan w;
  Pekan akhir;
  final List<int>? isi;
  final Set<String>? libur;
  final List<String> lanjut;
}

class _Bulat extends StatelessWidget {
  const _Bulat(this.teks, {required this.dasar, required this.tinta});
  final String? teks; // null = centang
  final Color dasar, tinta;

  @override
  Widget build(BuildContext context) => Container(
        width: 28,
        height: 28,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(9)),
        child: teks == null ? Icon(Icons.check, size: 17, color: tinta) : Text(teks!, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: tinta)),
      );
}

class MulaiDari extends StatelessWidget {
  const MulaiDari(this.ikon, this.judul, this.ket, this.ketuk, {super.key});
  final IconData ikon;
  final String judul, ket;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Material(
          color: Warna.kartu,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Warna.rel)),
          child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: BarisDaftar(judul: judul, ket: ket, ikon: ikon, ketuk: ketuk)),
        ),
      );
}

/// Tiga langkah: disusun guru, diperiksa, disetujui.
class _Alur extends StatelessWidget {
  const _Alur(this.status);
  final String status;

  @override
  Widget build(BuildContext context) {
    final ke = switch (status) { 'diajukan' => 1, 'disetujui' => 3, _ => 0 };
    return Row(children: [
      for (final (i, t) in const ['Disusun guru', 'Diperiksa', 'Disetujui'].indexed)
        Expanded(
          child: Column(children: [
            Row(children: [
              Expanded(child: Container(height: 2, color: i == 0 ? Colors.transparent : i <= ke ? Warna.hijau : Warna.rel)),
              Container(
                width: 28,
                height: 28,
                margin: const EdgeInsets.symmetric(horizontal: 4),
                alignment: Alignment.center,
                decoration: BoxDecoration(shape: BoxShape.circle, color: i < ke ? WarnaDasar.hijau : i == ke ? warnaNada('gold').$1 : Warna.kartu, border: Border.all(width: 2, color: i < ke ? WarnaDasar.hijau : i == ke ? _emas : Warna.rel)),
                child: i < ke ? const Icon(Icons.check, size: 15, color: Colors.white) : Text('${i + 1}', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: i == ke ? _warna('gold') : Warna.redup)),
              ),
              Expanded(child: Container(height: 2, color: i == 2 ? Colors.transparent : i < ke ? Warna.hijau : Warna.rel)),
            ]),
            const SizedBox(height: 5),
            Text(t, textAlign: TextAlign.center, style: TextStyle(fontSize: 13, fontWeight: i == ke ? FontWeight.w700 : FontWeight.w400, color: i == ke ? Warna.tinta : Warna.redup)),
          ]),
        ),
    ]);
  }
}

/// Pita semester: satu kotak satu pekan.
class _PitaSemester extends StatelessWidget {
  const _PitaSemester(this.p);
  final ProgresSilabus p;

  String _keadaan(Pekan w) {
    if (w.temu.isEmpty) return 'libur';
    final ids = [for (final (i, r) in p.jadwal.indexed) if (r.sampai.isNotEmpty && r.dari.compareTo(w.sampai) <= 0 && r.sampai.compareTo(w.dari) >= 0) '${p.butir[i]['id']}'];
    return ids.isEmpty ? 'kosong' : ids.any(p.telat.contains) ? 'telat' : ids.every(p.tuntas.contains) ? 'tuntas' : 'isi';
  }

  @override
  Widget build(BuildContext context) {
    final sm = semesterInfo(p.smt), w = p.kini > 0 && p.kini <= p.pekan.length ? p.pekan[p.kini - 1] : null, st = [for (final x in p.pekan) _keadaan(x)];
    String bulan(Pekan x) => L.fmtShort(x.dari).split(' ').last;
    Widget ket(String t, Color? warna) => Row(mainAxisSize: MainAxisSize.min, children: [
          SizedBox(width: 10, height: 10, child: ClipRRect(borderRadius: BorderRadius.circular(3), child: warna == null ? const CustomPaint(painter: _Arsir()) : ColoredBox(color: warna))),
          const SizedBox(width: 6),
          Text(t, style: const TextStyle(fontSize: 13, color: Color(0xFFEAF6F0))),
        ]);
    return Container(
      margin: const EdgeInsets.only(bottom: 4),
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
      decoration: BoxDecoration(color: const Color(0xFF08482E), borderRadius: BorderRadius.circular(20)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(p.kini == 0 ? 'Mulai ${L.fmtTgl(sm.mulai)}' : w != null ? 'Pekan ${p.kini} dari ${p.pekan.length}, ${_rentang(w.dari, w.sampai)}' : 'Semester ${sm.nama} sudah selesai', style: const TextStyle(fontSize: 13.5, color: Color(0xFFCBE5D8))),
        const SizedBox(height: 2),
        Text(p.status == 'disetujui' ? p.nada.$1 : '${p.total} materi untuk ${p.temu} pertemuan', style: const TextStyle(fontSize: 21, height: 1.25, fontWeight: FontWeight.w700, color: Colors.white)),
        const SizedBox(height: 16),
        ExcludeSemantics(
          child: SizedBox(
            height: 46,
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              for (final (i, x) in p.pekan.indexed)
                Expanded(
                  child: Stack(clipBehavior: Clip.none, children: [
                    Container(
                      height: 26,
                      margin: const EdgeInsets.symmetric(horizontal: 1),
                      clipBehavior: Clip.antiAlias,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(4),
                        color: switch (st[i]) { 'tuntas' => const Color(0xFF7FE0AE), 'telat' => const Color(0xFFFF9F8A), 'isi' => const Color(0x5CFFFFFF), 'libur' => null, _ => const Color(0x33FFFFFF) },
                      ),
                      foregroundDecoration: x.n == p.kini ? BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFFF2C14E), width: 2)) : null,
                      child: st[i] == 'libur' ? const SizedBox.expand(child: CustomPaint(painter: _Arsir())) : null,
                    ),
                    if (i == 0 || bulan(p.pekan[i - 1]) != bulan(x))
                      Positioned(left: 1, top: 31, child: Text(bulan(x), softWrap: false, overflow: TextOverflow.visible, style: const TextStyle(fontSize: 11.5, height: 1, color: Color(0xFFCBE5D8)))),
                  ]),
                ),
            ]),
          ),
        ),
        const SizedBox(height: 8),
        Wrap(spacing: 16, runSpacing: 4, children: [
          ket('Tuntas ${p.selesai} dari ${p.total}', const Color(0xFF7FE0AE)),
          if (p.tertinggal > 0) ket('Tertinggal ${p.tertinggal}', const Color(0xFFFF9F8A)),
          if (st.contains('libur')) ket('Pekan libur', null),
        ]),
      ]),
    );
  }
}

class _Arsir extends CustomPainter {
  const _Arsir();
  @override
  void paint(Canvas canvas, Size size) {
    final cat = Paint()
      ..color = const Color(0x80FFFFFF)
      ..strokeWidth = 1.6;
    for (var x = 0.0; x < size.width + size.height; x += 5) {
      canvas.drawLine(Offset(x, 0), Offset(x - size.height, size.height), cat);
    }
  }

  @override
  bool shouldRepaint(_Arsir lama) => false;
}

// ---------- Pilih materi di Jurnal ----------
/// [pilih]: id materi → tuntas, sebagian, atau ulang. Materi rencana sekarang tampil dulu; sisanya dibuka bila perlu.
class PilihButir extends StatefulWidget {
  const PilihButir({super.key, required this.mapel, required this.kelas, required this.tanggal, required this.pilih, required this.ubah});
  final String mapel, kelas, tanggal;
  final Map<String, String> pilih;
  final void Function(Map<String, String>) ubah;

  @override
  State<PilihButir> createState() => _PilihButirState();
}

class _PilihButirState extends State<PilihButir> {
  bool semua = false;
  Set<String>? tetap;

  @override
  Widget build(BuildContext context) {
    final p = progresSilabus(widget.mapel, widget.kelas, smt: smtKode(widget.tanggal)), butir = p.butir, pilih = widget.pilih, batas = L.addDays(widget.tanggal, 6);
    tetap ??= () {
      final belum = [for (final (i, b) in butir.indexed) if (!p.tuntas.contains('${b['id']}')) (i, '${b['id']}')];
      final dekat = [for (final (i, id) in belum) if (p.pernah.contains(id) || p.jadwal[i].dari.compareTo(batas) <= 0) id].take(5).toList();
      return {...(dekat.length >= 3 ? dekat : [for (final (_, id) in belum.take(3)) id]), ...pilih.keys};
    }();
    final tampil = [for (final b in butir) if (semua || tetap!.contains('${b['id']}') || pilih.containsKey('${b['id']}')) b], sisa = butir.length - tampil.length;
    void ketuk(Dok b) {
      final id = '${b['id']}', o = {...pilih};
      // materi yang butuh beberapa pertemuan: pertemuan awalnya ditawarkan "Sebagian"
      if (o.remove(id) == null) o[id] = (p.kali[id] ?? 0) + 1 < (angka(b['jp']) ?? 1) ? 'sebagian' : 'tuntas';
      widget.ubah(o);
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      for (final b in tampil) _satu(b, p, ketuk),
      if (sisa > 0 || semua) TextButton(key: const Key('butir-semua'), onPressed: () => setState(() => semua = !semua), child: Text(semua ? 'Tampilkan yang dekat saja' : 'Pilih materi lain ($sisa)')),
    ]);
  }

  Widget _satu(Dok b, ProgresSilabus p, void Function(Dok) ketuk) {
    final id = '${b['id']}', on = widget.pilih[id], n = p.kali[id] ?? 0;
    final ket = [if (ada(b['bab'])) '${b['bab']}', if (on == null && p.tuntas.contains(id)) 'Sudah tuntas' else if (on == null && n > 0) 'Sudah $n dari ${b['jp'] ?? 1} pertemuan'].join(' · ');
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.fromLTRB(12, 2, 12, 2),
      decoration: BoxDecoration(color: on == null ? null : warnaNada('green').$1, borderRadius: BorderRadius.circular(14), border: Border.all(color: on == null ? Warna.rel : const Color(0xFF12925A), width: 1.5)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        BarisCentang(key: Key('butir-$id'), teks: '${b['materi']}', ket: ket, on: on != null, ketuk: () => ketuk(b)),
        if (on != null) ...[
          DeretPilih<String>(key: Key('capai-$id'), isi: capaiJurnal, nilai: on, pilih: (v) => widget.ubah({...widget.pilih, id: v})),
          Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(_artiCapai[on] ?? '', style: const TextStyle(fontSize: 13, color: Warna.redup))),
        ],
      ]),
    );
  }
}
