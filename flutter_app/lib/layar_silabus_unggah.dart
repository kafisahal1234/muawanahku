// Unggah berkas silabus: dibaca di HP (silabus_berkas.dart), dikenali (silabus_baca.dart), diperiksa guru di layar ini, baru masuk ke silabus
// (src/silabus_unggah.js). Berkas aslinya tidak disimpan dan tidak dikirim ke mana pun. Paling banyak satu pertanyaan yang wajib dijawab;
// pilihan yang sudah punya jawaban ada di "Cara membaca".
import 'dart:math';

import 'package:flutter/foundation.dart' show Uint8List, compute;

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_silabus.dart' show MulaiDari, kolSilabus;
import 'material.dart';
import 'pilih_berkas.dart';
import 'silabus.dart';
import 'silabus_baca.dart';
import 'silabus_berkas.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

typedef _Bacaan = ({BerkasSilabus berkas, IsiSilabus isi});
_Bacaan _baca((String, Uint8List) x) {
  final b = bacaSilabus(x), h = bacaBlok(b.blok);
  if (h.jenis == 'kosong') throw const GalatSilabus('Daftar materinya tidak ditemukan', 'Tulisannya terbaca, tetapi tidak ada tabel atau daftar yang berisi materi. Pastikan ini berkas silabus, atau tempel daftar materinya.');
  return (berkas: b, isi: h);
}

/// Perubahan guru di atas satu baris hasil bacaan.
class _Ubah {
  String? bab, materi, tujuan;
  int? jp, pekan;
  bool dilihat = false;
  List<String> gabung = const [];
}

/// Hasil saat ditutup: 'masuk' (materinya sudah disimpan), 'ketik', atau 'tempel'.
class LayarSilabusUnggah extends StatefulWidget {
  const LayarSilabusUnggah({super.key, required this.mapel, required this.kelas, required this.smt, required this.berkas});
  final String mapel, kelas, smt;
  final BerkasPilihan berkas;

  @override
  State<LayarSilabusUnggah> createState() => _LayarSilabusUnggahState();
}

class _LayarSilabusUnggahState extends State<LayarSilabusUnggah> {
  bool membaca = true, saring = false, buka = false;
  GalatSilabus? galat;
  _Bacaan? H;
  OpsiSilabus o = OpsiSilabus();
  String mode = 'tambah', _nama = '';
  final ubah = <String, _Ubah>{}, hapus = <String>{}, sisip = <ButirBaca>[], masuk = <String>{};
  final _kTanya = GlobalKey(), _kDaftar = GlobalKey();
  SusunanSilabus? _susun;

  String get mapel => widget.mapel;
  String get kelas => widget.kelas;
  String get smt => widget.smt;
  String get nm => '${mapelBawaan[mapel] ?? mapel} kelas $kelas';
  ProgresSilabus get p => progresSilabus(mapel, kelas, smt: smt);

  @override
  void initState() {
    super.initState();
    _mulai(widget.berkas);
  }

  Future<void> _mulai(BerkasPilihan f) async {
    setState(() {
      membaca = true;
      galat = null;
      H = null;
      _nama = f.nama;
    });
    try {
      final x = await compute(_baca, (f.nama, f.isi));
      if (!mounted) return;
      o = OpsiSilabus(pakai: pilihAwal(x.isi, kelas), smt: smt, jumlahPekan: p.pekan.isEmpty ? 25 : p.pekan.length);
      ubah.clear();
      hapus.clear();
      sisip.clear();
      masuk.clear();
      saring = buka = false;
      mode = 'tambah';
      H = x;
      _hitung();
    } catch (e) {
      if (e is! GalatSilabus) debugPrint('silabus_unggah: $e');
      galat = e is GalatSilabus ? e : const GalatSilabus('Berkasnya belum bisa dibaca', 'Simpan ulang berkasnya sebagai Word (.docx), lalu pilih lagi.');
    }
    if (mounted) setState(() => membaca = false);
  }

  Future<void> _ganti() async {
    try {
      final f = await PilihBerkas.ambil('silabus');
      if (f != null && mounted) await _mulai(f);
    } catch (e) {
      debugPrint('pilih silabus: $e');
      if (mounted) pesan(context, 'Berkasnya belum bisa dibuka. Coba pilih lagi.');
    }
  }

  void _hitung() => _susun = susunMateriBerkas(H!.isi, o);

  void _atur(VoidCallback f, {bool ulang = false}) {
    if (ulang && (ubah.isNotEmpty || hapus.isNotEmpty)) pesan(context, 'Daftar disusun ulang dari berkas');
    setState(() {
      f();
      if (ulang) {
        ubah.clear();
        hapus.clear();
      }
      _hitung();
    });
  }

  /// Hasil bacaan ditambah perubahan guru.
  List<ButirBaca> _baris() {
    final asal = {for (final b in _susun!.butir) b.kunci: b};
    ButirBaca jadi(ButirBaca b) {
      final u = ubah[b.kunci];
      if (u == null) return b;
      final materi = u.materi ?? b.materi, jp = u.jp ?? min(20, u.gabung.fold<int>(b.jp, (a, k) => a + (asal[k]?.jp ?? 0)));
      final tanda = u.dilihat ? {if (materi.isEmpty) 'kosong'} : {for (final t in b.tanda) if (t != 'kosong' || materi.isEmpty) t};
      return b.salin(bab: u.bab, materi: materi, tujuan: u.tujuan, jp: jp, pekan: u.pekan, tanda: tanda);
    }

    return [for (final b in [..._susun!.butir, ...sisip]) if (!hapus.contains(b.kunci)) jadi(b)];
  }

  /// Menggulir sampai bagian itu terlihat, juga bila belum tergambar.
  Future<void> _ke(GlobalKey k) async {
    await WidgetsBinding.instance.endOfFrame;
    if (!mounted) return;
    final g = PrimaryScrollController.maybeOf(k.currentContext ?? context), c = g != null && g.hasClients ? g : null;
    if (k.currentContext == null && c != null) {
      c.jumpTo(0);
      await WidgetsBinding.instance.endOfFrame;
      for (var i = 0; i < 12 && k.currentContext == null && c.hasClients && c.offset < c.position.maxScrollExtent; i++) {
        c.jumpTo(min(c.offset + 350, c.position.maxScrollExtent));
        await WidgetsBinding.instance.endOfFrame;
      }
    }
    final x = k.currentContext;
    if (x != null && x.mounted) await Scrollable.ensureVisible(x, alignment: .05, duration: gerak(x, 260), curve: Curves.easeOutCubic);
  }

  // ---------- kolom ----------
  List<Bagian> get _tabel => [for (final b in H!.isi.bagian) if (!b.daftar && o.pakai!.contains(b.id)) b];
  bool get _tanpaMateri => _tabel.any((b) => !o.petaDari(b).containsKey('materi'));
  String _namaKol(Bagian b, int? k) {
    final i = b.kolom.indexWhere((c) => c.k == k);
    return i < 0 ? '' : b.kolom[i].judul.isNotEmpty ? b.kolom[i].judul : 'Kolom ${i + 1}';
  }

  void _gantiKolom(Bagian b, String f, int? k) => _atur(() {
        final peta = {...o.petaDari(b)}, dulu = peta[f];
        if (k != null) {
          for (final x in [...peta.keys]) {
            if (x == f || peta[x] != k) continue;
            dulu != null ? peta[x] = dulu : peta.remove(x);
          }
        }
        k == null ? peta.remove(f) : peta[f] = k;
        o.peta[b.id] = peta;
      }, ulang: true);

  void _lembarKolom(Bagian b) => lembar<void>(context, 'Kolom yang dipakai', (c, set) => [
        const Catatan('Bila isinya tertukar, pilih kolom yang benar. Kolom yang sudah dipakai akan bertukar tempat.'),
        for (final (f, t) in bidangSilabus) ...[
          Text(t, style: gayaLabelIsian),
          const SizedBox(height: 6),
          DropdownButtonFormField<int>(
            key: ValueKey('kolom-$f-${o.petaDari(b)[f]}'),
            initialValue: o.petaDari(b)[f] ?? -1,
            isExpanded: true,
            decoration: hiasIsian().copyWith(helperText: switch (b.kolom.where((x) => x.k == o.petaDari(b)[f]).firstOrNull?.contoh) { final String x when x.isNotEmpty => 'Contoh: $x', _ => null }, helperMaxLines: 2),
            items: [
              if (f != 'materi') const DropdownMenuItem(value: -1, child: Text('Tidak ada')),
              for (final (i, x) in b.kolom.indexed) DropdownMenuItem(value: x.k, child: Text(x.judul.isEmpty ? 'Kolom ${i + 1}' : x.judul, overflow: TextOverflow.ellipsis)),
            ],
            onChanged: (v) {
              if (v == null || (f == 'materi' && v < 0)) return;
              _gantiKolom(b, f, v < 0 ? null : v);
              set(() {});
            },
          ),
          const SizedBox(height: 14),
        ],
        TombolUtama(teks: 'Selesai', ketuk: () async => Navigator.pop(c)),
      ]);

  // ---------- perbaiki satu materi ----------
  void _perbaiki(ButirBaca b) {
    var bab = b.bab, materi = b.materi, tujuan = b.tujuan, jp = '${b.jp}', pekan = b.pekan;
    final baris = _baris(), i = baris.indexWhere((x) => x.kunci == b.kunci), pk = p.pekan;
    lembar<void>(context, 'Perbaiki materi', (c, set) {
      void tutup(VoidCallback f, [String? kabar]) {
        Navigator.pop(c);
        setState(f);
        if (kabar != null) pesan(context, kabar);
      }

      void simpanUbah() {
        final u = ubah[b.kunci] ??= _Ubah();
        u
          ..bab = bab.trim()
          ..materi = materi.trim().replaceAll('\n', ' ')
          ..tujuan = tujuan.trim()
          ..dilihat = true;
        if (jp.trim() != '${b.jp}') u.jp = (int.tryParse(jp.trim()) ?? 1).clamp(1, 20);
        if (pekan != b.pekan) u.pekan = pekan;
      }

      final lanjut = saring ? [for (final x in baris) if (x.kunci != b.kunci && x.tanda.any(tandaPenting)) x] : const <ButirBaca>[];
      final sesudah = lanjut.where((x) => baris.indexOf(x) > i).firstOrNull ?? lanjut.firstOrNull;
      return [
        for (final t in b.tanda.where(tandaPenting)) Perhatian(artiTanda[t]!),
        IsianTeks(key: const Key('slu-materi'), label: 'Materi', baris: 2, nilai: materi, ubah: (v) => set(() => materi = v)),
        IsianTeks(label: 'Bab (boleh kosong)', nilai: bab, ubah: (v) => bab = v),
        IsianTeks(key: const Key('slu-jp-isi'), label: 'Butuh berapa pertemuan', angka: true, nilai: jp, petunjuk: b.asli.isEmpty ? null : 'Di berkas: ${b.asli}', ubah: (v) => jp = v),
        const Text('Mulai pekan', style: gayaLabelIsian),
        const SizedBox(height: 6),
        DropdownButtonFormField<int>(
          initialValue: pk.any((w) => w.n == pekan) ? pekan : 0,
          isExpanded: true,
          decoration: hiasIsian().copyWith(helperText: b.pekanAsli.isEmpty ? null : 'Di berkas: ${b.pekanAsli}'),
          items: [
            const DropdownMenuItem(value: 0, child: Text('Otomatis')),
            for (final w in pk) DropdownMenuItem(value: w.n, enabled: w.temu.isNotEmpty, child: Text('Pekan ${w.n}, ${L.fmtShort(w.dari)}${w.temu.isEmpty ? ' (libur)' : ''}', style: TextStyle(color: w.temu.isEmpty ? Warna.redup : null))),
          ],
          onChanged: (v) => pekan = v ?? 0,
        ),
        const SizedBox(height: 14),
        IsianTeks(label: 'Tujuan pembelajaran (boleh kosong)', baris: 3, nilai: tujuan, ubah: (v) => tujuan = v),
        TombolUtama(
          key: const Key('slu-selesai'),
          teks: sesudah == null ? 'Selesai' : 'Selesai, lihat berikutnya',
          ketuk: materi.trim().isEmpty
              ? null
              : () async {
                  tutup(simpanUbah);
                  if (sesudah != null) _perbaiki(_baris().firstWhere((x) => x.kunci == sesudah.kunci, orElse: () => sesudah));
                },
        ),
        const SizedBox(height: 8),
        Wrap(alignment: WrapAlignment.spaceEvenly, children: [
          TextButton.icon(
            key: const Key('slu-gabung'),
            onPressed: i <= 0
                ? null
                : () => tutup(() {
                      final a = baris[i - 1], u = ubah[a.kunci] ??= _Ubah(), sen = ubah[b.kunci], tetap = u.jp != null || sen?.jp != null;
                      u
                        ..materi = [a.materi, materi.trim()].where((x) => x.isNotEmpty).join(', ')
                        ..tujuan = [a.tujuan, tujuan.trim()].where((x) => x.isNotEmpty).join('; ')
                        ..dilihat = true;
                      tetap ? u.jp = min(20, a.jp + (int.tryParse(jp) ?? 1)) : u.gabung = [...u.gabung, b.kunci, ...?sen?.gabung];
                      hapus.add(b.kunci);
                    }, 'Digabung dengan materi di atasnya'),
            icon: const Icon(Icons.arrow_upward, size: 18),
            label: const Text('Gabung ke atas'),
          ),
          if (b.pecahan > 1 && b.induk != null)
            TextButton.icon(
              key: const Key('slu-pecah'),
              onPressed: () => tutup(() {
                ubah.remove(b.kunci);
                o.pecahBaris = {...o.pecahBaris, b.induk!};
                _hitung();
              }),
              icon: const Icon(Icons.layers_outlined, size: 18),
              label: Text('Pecah jadi ${b.pecahan}'),
            ),
          TextButton.icon(key: const Key('slu-hapus'), onPressed: () => tutup(() => hapus.add(b.kunci)), style: TextButton.styleFrom(foregroundColor: Warna.merah), icon: const Icon(Icons.delete_outline, size: 18), label: const Text('Hapus')),
        ]),
      ];
    });
  }

  // ---------- simpan ----------
  Future<void> _simpan(List<ButirBaca> baris, bool jpBelum, List<Dok> baru) async {
    if (_tanpaMateri) return _ke(_kTanya);
    if (jpBelum) {
      pesan(context, 'Pilih dulu satu pertemuan berapa JP');
      return _ke(_kTanya);
    }
    final kosong = baris.where((b) => b.materi.isEmpty).length;
    if (kosong > 0) {
      setState(() => saring = true);
      pesan(context, '$kosong baris belum ada materinya. Isi atau hapus dulu.');
      return _ke(_kDaftar);
    }
    if (baru.isEmpty) return;
    final isi = [for (final b in baru) {...b, 'id': idBaru('b')}], id = silabusId(mapel, kelas, smt), lama = statusSilabus(L.get('silabus', id));
    final doc = susunSilabus(mapel, kelas, smt, ubah: (l) => mode == 'ganti' ? gantiButir(l, isi) : [...l, ...materiBaru(l, isi)]);
    final ulang = lama == 'disetujui' && doc['status'] == 'diajukan', n = isi.length;
    if (await simpan(context, () => Simpan.tulis('silabus', id, doc), ulang ? 'Tersimpan dan diajukan lagi untuk disetujui' : mode == 'ganti' ? 'Silabus diganti, $n materi' : '$n materi masuk ke silabus') && mounted) Navigator.pop(context, 'masuk');
  }

  Dok _dok(ButirBaca b) => {'bab': b.bab.trim(), 'materi': b.materi.trim(), 'tujuan': b.tujuan.trim(), 'jp': b.jp.clamp(1, 20), 'pekan': b.pekan > 0 ? b.pekan : ''};

  // ---------- tampilan ----------
  Widget _tanya(String judul, String? ket, List<Widget> anak, {bool wajib = false}) => Container(
        width: double.infinity,
        margin: EdgeInsets.only(bottom: wajib ? 12 : 18),
        padding: wajib ? const EdgeInsets.all(14) : EdgeInsets.zero,
        decoration: wajib ? BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFD9A02B), width: 1.5)) : null,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(judul, style: const TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w700)),
          if (ket != null) Text(ket, style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup)),
          const SizedBox(height: 9),
          ...anak,
        ]),
      );

  Widget _tanyaJp(SusunanSilabus s, int jp, {required bool wajib, String asal = ''}) => _tanya(
        s.satuan == 'jp' ? 'Satu pertemuan berapa JP?' : wajib ? 'Angka “${s.contohWaktu}” di berkas artinya apa?' : 'Arti angka “${s.contohWaktu}” di berkas',
        s.satuan != 'jp'
            ? 'Pilih jumlah pertemuan bila itu banyaknya pertemuan, atau berapa JP untuk satu pertemuan.'
            : wajib ? 'Misal satu pertemuan 2 JP, maka “${s.contohWaktu}” di berkas dihitung per 2 JP.' : '$asal${jp > 0 ? 'Contoh: 4 JP menjadi ${(4 / jp).ceil()} pertemuan.' : 'Semua materi diisi 1 pertemuan.'}',
        [
          Wrap(spacing: 8, runSpacing: 4, children: [
            for (final (k, t) in [(1, s.satuan == 'jp' ? '1 JP' : 'Jumlah pertemuan'), (2, '2 JP'), (3, '3 JP'), (4, '4 JP'), if (jp > 4) (jp, '$jp JP'), (-1, 'Isi 1 pertemuan semua')])
              ChoiceChip(key: Key('slu-jp-$k'), showCheckmark: false, label: Text(t), selected: jp == k, onSelected: (_) => _atur(() => o.jpPer = k)),
          ]),
        ],
        wajib: wajib,
      );

  Widget _pilihKolomMateri(Bagian b) => _tanya(
        'Kolom mana yang berisi materi?',
        'Judul kolomnya tidak dikenal, jadi pilih sendiri.',
        [
          for (final (i, c) in b.kolom.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Material(
                color: Colors.transparent,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: const BorderSide(color: Warna.rel)),
                child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: BarisDaftar(key: Key('slu-kolom-$i'), ikon: Icons.view_column_outlined, judul: c.judul.isEmpty ? 'Kolom ${i + 1}' : c.judul, ket: c.contoh, ketuk: () => _gantiKolom(b, 'materi', c.k))),
              ),
            ),
        ],
        wajib: true,
      );

  /// Pilihan yang sudah punya jawaban, dengan ringkasan satu kalimat.
  Widget _caraMembaca(SusunanSilabus s, int jp, ({int jp, bool kira, int lama, int satu})? kira, KelasBerkas? kb) {
    final B = H!.isi.bagian, d = B.where((b) => b.daftar).firstOrNull, smtKini = s.dua ? o.smt : s.smtBerkas, T = _tabel;
    final sebut = [
      if (kb != null) 'kelas ${kb.n}${kb.h}',
      if (smtKini == 'semua') 'dua semester' else if (smtKini.isNotEmpty) 'semester ${semesterInfo(smtKini).nama}',
      if (s.tanyaJp && jp > 0) (s.satuan == 'angka' && jp == 1 ? 'angka = jumlah pertemuan' : '1 pertemuan = $jp JP${kira?.kira == true ? ' (perkiraan)' : ''}') else if (s.tanyaJp && jp < 0) 'semua 1 pertemuan',
      if (T.isNotEmpty) 'materi dari kolom ${_namaKol(T.first, o.petaDari(T.first)['materi'])}' else if (d != null) 'materi dari daftar bernomor',
    ].join(', ');
    final isi = <Widget>[
      if (B.length > 1)
        _tanya('Bagian mana yang dipakai?', 'Berkas ini berisi beberapa tabel.', [
          Wrap(spacing: 8, runSpacing: 4, children: [
            for (final (i, b) in B.indexed)
              FilterChip(
                key: Key('slu-bagian-$i'),
                label: Text(_ringkas(b.nama.isEmpty ? 'Tabel ${i + 1}' : b.nama, 34)),
                selected: o.pakai!.contains(b.id),
                onSelected: (v) {
                  final l = v ? [...o.pakai!, b.id] : [for (final x in o.pakai!) if (x != b.id) x];
                  if (l.isNotEmpty) _atur(() => o.pakai = l, ulang: true);
                },
              ),
          ]),
        ]),
      if (s.dua) _tanya('Semester yang dimasukkan', 'Berkas ini berisi dua semester.', [DeretPilih<String>(isi: [('ganjil', 'Ganjil (${s.ganjil})'), ('genap', 'Genap (${s.genap})'), ('semua', 'Semua')], nilai: o.smt, pilih: (v) => _atur(() => o.smt = v))]),
      if (s.tanyaJp && jp != 0) _tanyaJp(s, jp, wajib: false, asal: kira == null ? '' : kira.kira ? 'Perkiraan dari jadwal: satu pertemuan ${kira.lama} menit, 1 JP ${kira.satu} menit. ' : 'Tertulis di berkas. '),
      if (s.pekanAda > 0)
        if (s.pekanBisa)
          _tanya('Pekan tiap materi', 'Otomatis = dibagi menurut Kalender, pekan libur dilewati.', [DeretPilih<bool>(isi: const [(false, 'Menurut berkas'), (true, 'Otomatis')], nilai: o.otomatis, pilih: (v) => _atur(() => o.otomatis = v))])
        else
          const Catatan('Nomor pekan di berkas tidak urut atau melebihi satu semester, jadi pekannya dibagi otomatis menurut Kalender.'),
      if (s.nPecah > 0 || o.pecah)
        _tanya('${s.nPecah} baris berisi beberapa materi', 'Dipecah = tiap butir menjadi materi sendiri dan bisa ditandai satu per satu di jurnal.', [
          DeretPilih<bool>(isi: const [(false, 'Tetap satu baris'), (true, 'Dipecah')], nilai: o.pecah, pilih: (v) => _atur(() {
            o.pecah = v;
            o.pecahBaris = {};
          }, ulang: true)),
        ]),
      if (d != null && d.tingkat.length > 1)
        _tanya('Yang menjadi materi', 'Contoh: ${_ringkas(d.tingkat[(o.tingkat > 0 ? o.tingkat : d.awal) - 1].contoh, 60)}', [
          DeretPilih<int>(isi: [for (final t in d.tingkat.take(3)) (t.d, '${const ['Judul besar', 'Isinya', 'Rinciannya'][t.d - 1]} (${t.n})')], nilai: o.tingkat > 0 ? o.tingkat : d.awal, pilih: (v) => _atur(() => o.tingkat = v, ulang: true)),
        ]),
      for (final (i, b) in T.indexed)
        if (T.indexWhere((x) => x.judul.join('|') == b.judul.join('|')) == i)
          BarisDaftar(key: Key('slu-ubah-kolom-$i'), ikon: Icons.view_column_outlined, judul: 'Kolom yang dipakai', ket: [for (final (f, t) in bidangSilabus) if (o.petaDari(b)[f] case final int k) '$t: ${_namaKol(b, k)}'].join(', '), ketuk: () => _lembarKolom(b)),
    ];
    if (isi.isEmpty) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: garis)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(
          button: true,
          expanded: buka,
          child: InkWell(
            key: const Key('slu-cara'),
            borderRadius: BorderRadius.circular(16),
            onTap: () => setState(() => buka = !buka),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Cara membaca', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    if (sebut.isNotEmpty) Text('${sebut[0].toUpperCase()}${sebut.substring(1)}', style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup)),
                  ]),
                ),
                const SizedBox(width: 8),
                AnimatedRotation(turns: buka ? .5 : 0, duration: gerak(context, 180), child: const Icon(Icons.expand_more, color: Warna.redup)),
              ]),
            ),
          ),
        ),
        if (buka) Padding(padding: const EdgeInsets.fromLTRB(14, 4, 14, 0), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: isi)),
      ]),
    );
  }

  static String _ringkas(String t, int n) => t.length > n ? '${t.substring(0, n - 1).trim()}…' : t;

  Widget _materi(ButirBaca b, int no, bool jpAda) {
    final penting = [for (final t in b.tanda) if (tandaPenting(t)) t], kosong = b.materi.isEmpty;
    final (alas, tinta, _) = warnaNada(kosong ? 'red' : penting.isNotEmpty ? 'gold' : 'green');
    final temu = jpAda || b.pasti ? '${b.jp} pertemuan' : 'Tertulis ${b.asli}';
    final asli = jpAda && b.asli.isNotEmpty && b.asli != '${b.jp} pertemuan' && b.asli != '${b.jp}' ? ' (di berkas: ${b.asli})' : '';
    const kecil = TextStyle(fontSize: 13, height: 1.45, color: Warna.redup);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: penting.isEmpty ? garis : const Color(0xFFD9A02B))),
        child: InkWell(
          key: Key('slu-${b.kunci}'),
          borderRadius: BorderRadius.circular(14),
          onTap: () => _perbaiki(b),
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 28, height: 28, alignment: Alignment.center, decoration: BoxDecoration(color: alas, shape: BoxShape.circle), child: FittedBox(child: Text('$no', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: tinta)))),
              const SizedBox(width: 11),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(kosong ? '(materi kosong)' : b.materi, style: const TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w700)),
                  if (b.tujuan.isNotEmpty) Text(b.tujuan, maxLines: 2, overflow: TextOverflow.ellipsis, style: kecil),
                  if (b.rincian.isNotEmpty) Text('Rincian di berkas, tidak ikut masuk: ${b.rincian.join(', ')}', maxLines: 3, overflow: TextOverflow.ellipsis, style: kecil),
                  Text('$temu$asli${b.pekan > 0 ? ', mulai pekan ${b.pekan}' : ''}', style: kecil),
                  for (final t in penting) Text(artiTanda[t]!, style: TextStyle(fontSize: 13, height: 1.45, fontWeight: FontWeight.w600, color: warnaNada(t == 'kosong' ? 'red' : 'gold').$2)),
                ]),
              ),
              const Padding(padding: EdgeInsets.only(left: 6, top: 4), child: Icon(Icons.edit_outlined, size: 18, color: Warna.redup)),
            ]),
          ),
        ),
      ),
    );
  }

  List<Widget> _isiGalat(GalatSilabus g) => [
        Kartu(anak: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(Icons.error_outline, color: Warna.merah),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(g.judul, style: const TextStyle(fontSize: 16.5, height: 1.4, fontWeight: FontWeight.w700)), const SizedBox(height: 3), Text(g.saran, style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup))])),
          ]),
          const SizedBox(height: 14),
          TombolUtama(key: const Key('slu-lain'), teks: 'Pilih berkas lain', ikon: Icons.upload_file_outlined, ketuk: _ganti),
        ]),
        const Padding(padding: EdgeInsets.fromLTRB(4, 8, 4, 10), child: Text('Atau masukkan dengan cara lain', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700))),
        MulaiDari(Icons.content_paste, 'Tempel dari Excel atau Word', 'Satu baris menjadi satu materi', () => Navigator.pop(context, 'tempel'), key: const Key('slu-tempel')),
        MulaiDari(Icons.edit_outlined, 'Ketik satu per satu', 'Tulis materi, jumlah pertemuan, dan tujuannya', () => Navigator.pop(context, 'ketik'), key: const Key('slu-ketik')),
      ];

  @override
  Widget build(BuildContext context) {
    if (membaca || H == null) {
      return LayarData(
        judul: 'Unggah silabus',
        bantuan: 'silabusUnggah',
        kol: kolSilabus,
        sub: () => '$nm, semester ${semesterInfo(smt).nama}',
        isi: (_) => membaca
            ? [
                Semantics(
                  liveRegion: true,
                  child: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 90, horizontal: 20),
                    child: Column(children: [
                      CircularProgressIndicator(),
                      SizedBox(height: 20),
                      Text('Membaca isi berkas', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                      SizedBox(height: 4),
                      Text('Dibaca langsung di HP ini.', style: TextStyle(fontSize: 14, color: Warna.redup)),
                    ]),
                  ),
                ),
              ]
            : _isiGalat(galat!),
      );
    }
    final s = _susun!, isi = H!.isi, kira = o.jpPer == 0 ? saranJp(s, lamaPertemuan(mapel, kelas)) : null;
    if (kira != null) {
      // perkiraan dipakai untuk menghitung, tetapi pilihan guru tetap tercatat kosong
      o.jpPer = kira.jp;
      _hitung();
      o.jpPer = 0;
    }
    final sus = _susun!, jpKini = o.jpPer != 0 ? o.jpPer : kira?.jp ?? 0, jpAda = !sus.tanyaJp || jpKini != 0, tanpaMateri = _tanpaMateri;
    final baris = _baris(), T = _tabel, perlu = [for (final b in baris) if (b.tanda.any(tandaPenting)) b], lama = p.butir, butuh = baris.fold(0, (a, b) => a + b.jp);
    if (perlu.isEmpty) saring = false;
    final kb = T.length == 1 && T[0].kelas != null ? T[0].kelas : isi.kelas, n = int.tryParse(RegExp(r'^\d+').stringMatch(kelas) ?? ''), huruf = kelas.replaceAll(RegExp(r'\d'), '');
    final mLain = isi.mapel.isEmpty ? null : mapelBawaan.entries.where((e) => e.key != mapel && e.value.toLowerCase() == isi.mapel.toLowerCase()).firstOrNull;
    final beda = [
      if (mLain != null) mLain.value,
      if (kb != null && (kb.n != n || (kb.h.isNotEmpty && huruf.isNotEmpty && kb.h != huruf))) 'kelas ${kb.n}${kb.h}',
      if (sus.smtBerkas.isNotEmpty && sus.smtBerkas != smt) 'semester ${semesterInfo(sus.smtBerkas).nama}',
    ];
    final calon = [for (final b in baris) if (b.materi.isNotEmpty) _dok(b)], baru = mode == 'tambah' ? materiBaru(lama, calon) : calon, hilang = mode == 'ganti' ? kemajuanHilang(lama, calon, p.pernah) : const <Dok>[];
    final adaKosong = baris.any((b) => b.materi.isEmpty), tampil = saring ? perlu : baris;
    String? babLalu;
    return LayarData(
      judul: 'Periksa isinya',
      bantuan: 'silabusUnggah',
      kol: kolSilabus,
      kunciIsi: const Key('slu-isi'),
      sub: () => '$nm, semester ${semesterInfo(smt).nama}',
      aksi: () => TombolUtama(
        key: const Key('slu-masuk'),
        ikon: tanpaMateri || !jpAda ? null : Icons.check,
        teks: tanpaMateri ? 'Pilih dulu kolom materinya' : !jpAda ? 'Pilih dulu JP per pertemuan' : mode == 'ganti' ? 'Ganti dengan ${baru.length} materi' : baru.isNotEmpty ? 'Masukkan ${baru.length} materi' : 'Semua sudah ada di silabus',
        ketuk: !tanpaMateri && baru.isEmpty && !adaKosong ? null : () => _simpan(baris, !jpAda, baru),
      ),
      isi: (_) => [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 0, 0, 10),
          child: Row(children: [
            const Icon(Icons.description_outlined, size: 20, color: Warna.redup),
            const SizedBox(width: 10),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(_nama, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)), const Text('Berkasnya tidak disimpan, hanya materinya.', style: TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup))])),
            TextButton(key: const Key('slu-ganti'), onPressed: _ganti, child: const Text('Ganti')),
          ]),
        ),
        if (!tanpaMateri)
          Container(
            padding: const EdgeInsets.all(16),
            margin: const EdgeInsets.only(bottom: 12),
            decoration: BoxDecoration(color: warnaNada('green').$1, borderRadius: BorderRadius.circular(18)),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${baris.length} materi terbaca', style: const TextStyle(fontSize: 20, height: 1.3, fontWeight: FontWeight.w800)),
                  if (jpAda) Text('Butuh $butuh dari ${p.temu} pertemuan', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
                ]),
              ),
              if (perlu.isNotEmpty)
                FilledButton.tonal(
                  key: const Key('slu-saring'),
                  onPressed: () {
                    setState(() => saring = !saring);
                    if (saring) _ke(_kDaftar);
                  },
                  style: FilledButton.styleFrom(minimumSize: const Size(0, 42), padding: const EdgeInsets.symmetric(horizontal: 14), backgroundColor: warnaNada('gold').$1, foregroundColor: warnaNada('gold').$2),
                  child: Text(saring ? 'Tampilkan semua' : '${perlu.length} perlu dilihat'),
                ),
            ]),
          ),
        if (beda.isNotEmpty) Perhatian('Berkas ini tertulis untuk ${beda.join(', ')}, sedangkan Anda sedang mengisi $nm semester ${semesterInfo(smt).nama}. Pastikan berkasnya benar.'),
        if (H!.berkas.sebagian > 0) Perhatian('${H!.berkas.sebagian} halaman berupa gambar dan tidak terbaca. Tambahkan materinya sendiri setelah ini.'),
        if (H!.berkas.terpotong) const Perhatian('Hanya 60 halaman pertama yang dibaca.'),
        for (final t in const ['polos', 'tebak']) if (baris.any((b) => b.tanda.contains(t))) Perhatian(artiTanda[t]!),
        if (!tanpaMateri && jpAda && butuh > p.temu) Perhatian('Materi membutuhkan $butuh pertemuan, padahal hanya ada ${p.temu}. Masih bisa disimpan, lalu dikurangi atau digabung.'),
        if (lama.isNotEmpty && statusSilabus(p.sil) == 'disetujui' && !bolehSetujui(kelas)) const Perhatian('Silabus ini sudah disetujui. Setelah diubah, silabus diajukan lagi untuk diperiksa.'),
        if (tanpaMateri) KeyedSubtree(key: _kTanya, child: _pilihKolomMateri(T.firstWhere((b) => !o.petaDari(b).containsKey('materi')))) else if (!jpAda) KeyedSubtree(key: _kTanya, child: _tanyaJp(sus, 0, wajib: true)),
        if (lama.isNotEmpty && !tanpaMateri)
          Kartu(anak: [
            _tanya('Silabus ini sudah berisi ${lama.length} materi', mode == 'ganti' ? 'Materi yang namanya sama tetap membawa kemajuannya dari jurnal.' : 'Yang dari berkas ditaruh di bawahnya.', [
              DeretPilih<String>(isi: const [('tambah', 'Tambahkan'), ('ganti', 'Ganti semua')], nilai: mode, pilih: (v) => setState(() => mode = v)),
              if (mode == 'tambah' && calon.length > baru.length) Padding(padding: const EdgeInsets.only(top: 10), child: Text('${calon.length - baru.length} materi sudah ada di silabus, jadi tidak dimasukkan lagi.', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup))),
              if (hilang.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text('${hilang.length} materi yang sudah diajarkan tidak ada di berkas ini, jadi kemajuannya tidak dihitung lagi: ${hilang.take(4).map((b) => b['materi']).join(', ')}${hilang.length > 4 ? ', dan lainnya' : ''}.', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.merah))),
            ]),
          ]),
        if (!tanpaMateri) ...[
          _caraMembaca(sus, jpKini, kira, kb),
          Padding(key: _kDaftar, padding: const EdgeInsets.fromLTRB(4, 4, 4, 10), child: Row(children: [Expanded(child: Text(saring ? '${perlu.length} materi perlu dilihat' : 'Daftar materi', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))), const Text('Ketuk untuk memperbaiki', style: TextStyle(fontSize: 12.5, color: Warna.redup))])),
          for (final b in tampil) ...[
            if (b.bab != babLalu && (babLalu = b.bab).isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(4, 8, 4, 8), child: Text(b.bab, style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w700, color: Warna.hijau))),
            _materi(b, baris.indexOf(b) + 1, jpAda),
          ],
          if (baris.isEmpty) const Keadaan('Tidak ada materi di bagian ini. Pilih bagian, semester, atau kolom yang lain.', ikon: Icons.description_outlined),
          if (hapus.isNotEmpty) TextButton(key: const Key('slu-kembalikan'), onPressed: () => setState(() { hapus.clear(); ubah.clear(); }), child: const Text('Kembalikan semua seperti di berkas')),
          if (sus.lompat.isNotEmpty)
            Theme(
              data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
              child: ExpansionTile(
                key: const Key('slu-lompat'),
                tilePadding: const EdgeInsets.symmetric(horizontal: 4),
                title: Text('${sus.lompat.length} baris di berkas tidak dimasukkan', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                children: [
                  for (final (i, x) in sus.lompat.take(40).indexed)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Row(children: [
                        Expanded(child: Text(x.t, style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))),
                        if (masuk.contains('$i${x.t}'))
                          const Padding(padding: EdgeInsets.all(12), child: Text('Dimasukkan', style: TextStyle(fontSize: 13)))
                        else
                          TextButton(
                            onPressed: () => setState(() {
                              sisip.add(ButirBaca('s$i-${sisip.length}', materi: x.t.replaceFirst(RegExp(r'^[-•\d.)\s]+'), '')));
                              masuk.add('$i${x.t}');
                            }),
                            child: const Text('Masukkan'),
                          ),
                      ]),
                    ),
                ],
              ),
            ),
        ],
      ],
    );
  }
}
