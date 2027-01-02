// Pembaca kitab: sampul, daftar isi, halaman Arab dengan terjemah, stabilo per kata, pena, tanda, catatan, dan lapor salah ketik.
import 'dart:async';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'coretan_kitab.dart';
import 'daftar_lompat.dart';
import 'data.dart' show Data, Simpan;
import 'layar_belajar_kitab.dart';
import 'layar_dzikir.dart';
import 'layar_fasal_kitab.dart';
import 'layar_kitab.dart';
import 'layar_quran.dart';
import 'layar_tafsir.dart';
import 'layar_tajwid.dart' show LayarBabTajwid;
import 'maktabah.dart';
import 'kembali.dart';
import 'material.dart';
import 'quran.dart' show WarnaQuran, angkaArab;
import 'rujukan.dart';
import 'teks_kitab.dart';

const labelTerjemahAI = 'Terjemahan disusun dengan bantuan AI, bisa keliru. Rujuk teks Arabnya dan tanyakan gurumu.';

/// Membuka kitab [k] di halaman bernomor [n]; tanpa [n] melanjutkan bacaan terakhir atau mulai dari sampul.
/// [kutip] = bagian yang dirujuk: halamannya digulir ke kata itu dan diberi stabilo sementara, seperti di web.
void bukaKitab(BuildContext context, String k, {int? n, List<int> terbuka = const [], int? blok, Kutipan kutip = const Kutipan()}) {
  final akhir = AturKitab.riwayat.where((x) => x.k == k).firstOrNull;
  buka(context, LayarBacaKitab(k: k, n: n ?? akhir?.n, terbuka: terbuka, blok: blok, kutip: kutip));
}

class LayarBacaKitab extends StatefulWidget {
  const LayarBacaKitab({super.key, required this.k, this.n, this.terbuka = const [], this.blok, this.kutip = const Kutipan(), this.dariSampul = false});
  final String k;
  final int? n, blok;
  final List<int> terbuka;
  final Kutipan kutip;
  final bool dariSampul;
  @override
  State<LayarBacaKitab> createState() => _LayarBacaKitabState();
}

class _LayarBacaKitabState extends State<LayarBacaKitab> {
  /// [hal] halaman yang tampil (mengikuti cetakan bila ada), [asli] satuan fasal atau babnya.
  List<HalamanKitab> hal = const [], asli = const [];
  ({int i, List<Tanda> l})? _rujuk;
  final _kunciRujuk = GlobalKey();
  final _lompat = PengaturLompat();
  final _terbuka = <int, bool>{}, _hrk = <int, bool>{};
  final _urung = <(int, int?, Object?)>[];
  int kini = 0;
  bool siapAwal = false;

  /// Alat coretan: '' = membaca, 'stabilo', atau 'pena'.
  String alat = '';
  String mode = 'pakai';
  static int _wS = 0, _wP = 0, _tb = 1;
  double? _cubit;
  final _jari = <int, Offset>{};
  double _jarakAwal = 0;
  int _ukAwal = 100;

  @override
  void initState() {
    super.initState();
    Coretan.masuk.addListener(_segar);
  }

  @override
  void dispose() {
    Coretan.masuk.removeListener(_segar);
    Coretan.tutup(widget.k);
    super.dispose();
  }

  void _segar() {
    _urung.clear();
    if (mounted) setState(() {});
  }

  Kitab? get m => Maktabah.cari(widget.k);

  Future<void> _muat() async {
    asli = await Maktabah.buka(widget.k);
    hal = await Maktabah.halaman(widget.k);
    if (!siapAwal) {
      siapAwal = true;
      final t = Maktabah.letak(hal, asli, widget.n, widget.blok);
      kini = widget.n == null ? 0 : t.i;
      if (widget.n != null && (widget.blok != null || !widget.kutip.kosong)) _rujuk = cariRujukan(hal, t.i, t.blok, widget.kutip);
      if (_rujuk case final r?) {
        kini = r.i;
        _terbuka[r.i] = true;
        _keRujukan(0);
      }
      for (final (j, h) in hal.indexed) {
        if (widget.terbuka.contains(h.n) || h.di.any((u) => widget.terbuka.contains(u.n))) _terbuka[j] = true;
      }
      if (widget.blok != null) _terbuka[kini] = true;
      if (widget.n != null) AturKitab.catatAkhir(widget.k, hal[kini].n, hal[kini].judul);
    }
    unawaited(Coretan.buka(widget.k));
  }

  /// Gulir ke kata yang diberi stabilo; halamannya sendiri sudah tampil lebih dulu.
  void _keRujukan(int coba) => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final c = _kunciRujuk.currentContext;
        if (c == null) {
          if (coba < 30) _keRujukan(coba + 1);
          return;
        }
        Scrollable.ensureVisible(c, alignment: .22);
      });

  void _ke(int i) {
    _lompat.ke(i);
    setState(() => kini = i);
  }

  void _tampak(int i) {
    AturKitab.catatAkhir(widget.k, hal[i].n, hal[i].judul);
    if (i != kini) setState(() => kini = i);
  }

  void _terjemah(int i, bool ya) {
    if (!ya && AturKitab.semuaTerjemah) AturKitab.atur({'terj': 0});
    setState(() => _terbuka[i] = ya);
    WidgetsBinding.instance.addPostFrameCallback((_) => _lompat.ke(i, dekat: true));
  }

  Future<void> _tulisCatatan(int i) async {
    final c = TextEditingController(text: AturKitab.catatan(widget.k, i)), ada = c.text.isNotEmpty;
    final v = await lembar<String>(context, 'Catatan saya', (c2, set) => [
          Text('Halaman: ${hal[i].judul}. ${Coretan.keterangan(widget.k)}', style: const TextStyle(fontSize: 13, height: 1.4)),
          const SizedBox(height: 10),
          TextField(key: const Key('isi-catatan'), controller: c, minLines: 4, maxLines: 8, maxLength: 1000, decoration: const InputDecoration(hintText: 'Tulis faedah, keterangan guru, atau pertanyaan…', border: OutlineInputBorder())),
          Row(children: [
            Expanded(child: OutlinedButton(onPressed: () => Navigator.pop(c2, ada ? '' : null), child: Text(ada ? 'Hapus' : 'Batal'))),
            const SizedBox(width: 10),
            Expanded(child: FilledButton(key: const Key('simpan-catatan'), onPressed: () => Navigator.pop(c2, c.text), child: const Text('Simpan'))),
          ]),
        ]);
    if (v != null) await AturKitab.simpanCatatan(widget.k, i, v);
  }

  Future<void> _lapor(int i) async {
    if (Coretan.pelaku.isEmpty) return pesan(context, 'Masuk dengan akun pondok untuk melaporkan salah ketik');
    await buka(context, LayarLaporKitab(m: m!, i: i, h: hal[i]));
  }

  // ---------- coretan ----------
  void _catatUrung(int i, int? j) => _urung.add((i, j, j == null ? AturKitab.pena(widget.k, i) : AturKitab.stabilo(widget.k, i, j)));
  void _kembalikan() {
    if (_urung.isEmpty) return;
    final (i, j, isi) = _urung.removeLast();
    j == null ? AturKitab.simpanPena(widget.k, i, isi! as List<Garis>) : AturKitab.gantiStabilo(widget.k, i, j, isi! as Map<int, int>);
    setState(() {});
  }

  void _pilihAlat(String a) {
    setState(() {
      alat = a;
      mode = 'pakai';
    });
    pesan(context, a == 'stabilo' ? 'Seret jari di atas kata untuk memberi stabilo. Ketuk Geser untuk menggulir.' : 'Tulis atau coret dengan jari. Ketuk Geser untuk menggulir.');
  }

  // cubit dua jari = ukuran huruf
  void _turun(PointerDownEvent e) {
    _jari[e.pointer] = e.position;
    if (_jari.length == 2) {
      final l = _jari.values.toList();
      _jarakAwal = (l[0] - l[1]).distance;
      _ukAwal = AturKitab.ukuran;
    }
  }

  void _gerak(PointerMoveEvent e) {
    if (!_jari.containsKey(e.pointer)) return;
    _jari[e.pointer] = e.position;
    if (_jari.length != 2 || alat.isNotEmpty || _jarakAwal < 40) return;
    final l = _jari.values.toList(), r = (l[0] - l[1]).distance / _jarakAwal;
    if ((r - 1).abs() > .08 || _cubit != null) setState(() => _cubit = (_ukAwal * r / 10).round().clamp(7, 24) * 10);
  }

  void _naik(PointerEvent e) {
    _jari.remove(e.pointer);
    if (_cubit case final u?) {
      _cubit = null;
      AturKitab.atur({'uk': u.toInt()});
    }
  }

  Widget _halaman(BuildContext context, WarnaQuran w, int i) {
    final h = hal[i], k = widget.k, tr = AturKitab.semuaTerjemah || (_terbuka[i] ?? false), hk = !h.tanpaHarakat && (_hrk[i] ?? AturKitab.harakat);
    final uk = (_cubit ?? AturKitab.ukuran) / 100, coret = alat == 'stabilo' && mode != 'geser', pena = alat == 'pena' && mode != 'geser';
    final belajar = AturKitab.targetBelajar(k) > 0 && h.selesai.isNotEmpty, dibaca = belajar && h.selesai.every((n) => AturKitab.sudahDibaca(k, n));
    final bag = dibaca ? BagianKitab.dari(asli).where((b) => h.selesai.contains(b.hal.last.n) && b.hal.every((x) => AturKitab.sudahDibaca(k, x.n))).firstOrNull : null;
    final catat = AturKitab.catatan(k, i), garis = AturKitab.pena(k, i), tanda = AturKitab.ditandai(k, i);
    // selebar buku cetak di tablet, tidak melebar sampai tepi layar
    final lebar = MediaQuery.sizeOf(context).width, tepi = lebar > 780 ? (lebar - 760) / 2 : 6.0, dalam = lebar >= 600 ? 40.0 : 18.0;
    return Container(
      key: Key('hal-$i'),
      margin: EdgeInsets.fromLTRB(tepi, 5, tepi, 5),
      decoration: BoxDecoration(color: w.gelap ? const Color(0xFF1E1E1E) : Colors.white, boxShadow: w.gelap ? null : const [BoxShadow(color: Color(0x1F0B3A2A), blurRadius: 5, offset: Offset(0, 1))]),
      child: Stack(children: [
        Padding(
          padding: EdgeInsets.fromLTRB(dalam, 4, dalam, 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            // kepala halaman seperti cetakan: nama kitab di kanan, bab di kiri, lalu garis
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
              child: Row(textDirection: TextDirection.rtl, children: [
                ConstrainedBox(constraints: BoxConstraints(maxWidth: (lebar - 2 * tepi - 2 * dalam) * .46), child: kepalaKecil(tanpaHarakat(m!.ar), w)),
                const SizedBox(width: 14),
                Expanded(child: kepalaKecil(tanpaHarakat(h.kepala.isNotEmpty ? h.kepala : h.babAr.isNotEmpty ? h.babAr : h.bab), w, ujung: true)),
                IconButton(
                  key: Key('tanda-$i'),
                  tooltip: tanda ? 'Hapus tanda halaman' : 'Tandai halaman',
                  visualDensity: VisualDensity.compact,
                  onPressed: () {
                    AturKitab.gantiTanda(k, i);
                    pesan(context, tanda ? 'Tanda dihapus' : 'Halaman ditandai');
                  },
                  icon: Icon(tanda ? Icons.bookmark : Icons.bookmark_outline, size: 22, color: tanda ? WarnaQuran.emas : w.redup),
                ),
              ]),
            ),
            if (!h.lanjutan) _judul(h, w, tr, hk, uk),
            if (tr)
              for (final t in h.pengantar) Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Text(t, style: TextStyle(fontSize: 14.5, height: 1.55, color: w.redup))),
            for (final (j, b) in h.blok.indexed) ...[
              if (h.kepalaDi(j, asli) case final u?) ...[
                const SizedBox(height: 8),
                _judul(u, w, tr, hk, uk),
                if (tr)
                  for (final t in u.pengantar) Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Text(t, style: TextStyle(fontSize: 14.5, height: 1.55, color: w.redup))),
              ] else if (j > 0 && b.bait == null && b.arab.startsWith('(') && !b.arab.startsWith('(('))
                GarisPutus(w.garis),
              _blok(b, i, j, w, tr, hk, uk, coret),
            ],
            if (tr && !h.polos) Padding(padding: const EdgeInsets.only(top: 12), child: Text(labelTerjemahAI, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.45, color: w.redup))),
            if (h.sumber.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(h.sumber, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.45, color: w.redup))),
            if (catat.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Material(
                  color: WarnaQuran.emas.withValues(alpha: .14),
                  borderRadius: BorderRadius.circular(12),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: () => _tulisCatatan(i),
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Catatan saya', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: w.sorot)),
                        const SizedBox(height: 4),
                        Text(catat, style: TextStyle(fontSize: 14, height: 1.5, color: w.tinta)),
                      ]),
                    ),
                  ),
                ),
              ),
            Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Text.rich(TextSpan(children: [const TextSpan(text: '-  '), TextSpan(text: angkaArab(h.cetak > 0 ? h.cetak : i + 1), style: const TextStyle(fontFamily: 'Naskh', fontSize: 16)), const TextSpan(text: '  -')]), textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: w.redup))),
            if (alat.isEmpty) ...[
              Row(children: [
                if (!h.polos) Expanded(child: FilledButton.tonal(key: Key('terjemah-$i'), onPressed: () => _terjemah(i, !tr), child: Text(tr ? 'Teks Arab saja' : 'Terjemahkan'))),
                if (!h.polos && !tr && !h.tanpaHarakat) const SizedBox(width: 10),
                if (!h.tanpaHarakat && (h.polos || !tr)) Expanded(child: OutlinedButton(key: Key('harakat-$i'), onPressed: () => setState(() => _hrk[i] = !hk), child: Text(hk ? 'Tanpa harakat' : 'Beri harakat'))),
              ]),
              if (belajar)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: OutlinedButton.icon(key: Key('selesai-$i'), onPressed: () => _selesaiBaca(i, !dibaca), icon: Icon(dibaca ? Icons.check_circle : Icons.check_circle_outline, size: 20), label: Text(dibaca ? 'Sudah dibaca' : 'Selesai dibaca')),
                ),
              if (bag != null)
                ListTile(contentPadding: EdgeInsets.zero, title: Text('Kuis ${bag.judul}'), subtitle: const Text('Bagian ini sudah selesai dibaca'), trailing: const Icon(Icons.chevron_right), onTap: () => buka(context, LayarKuisKitab(k: k, id: bag.id))),
              Wrap(alignment: WrapAlignment.center, spacing: 4, children: [
                for (final u in h.fasal)
                  if (u.jelas case final x?) TextButton(key: Key('jelas-${x.n}'), onPressed: () => buka(context, LayarFasalKitab(k: x.k, n: x.n)), child: Text(h.fasal.length > 1 ? 'Penjelasan lengkap: ${u.judul}' : 'Penjelasan lengkap', textAlign: TextAlign.center)),
                for (final u in h.fasal)
                  if (u.tajwid.isNotEmpty) TextButton(onPressed: () => buka(context, LayarBabTajwid(id: u.tajwid)), child: Text(h.fasal.length > 1 ? 'Pelajaran Tajwid: ${u.judul}' : 'Pelajaran Tajwid', textAlign: TextAlign.center)),
                if (h.kait case final x?) TextButton(onPressed: () => bukaKitab(context, x.k, n: x.n), child: Text(x.t)),
                if (h.dzikir case final x?) TextButton(onPressed: () => buka(context, LayarBacaDzikir(k: x.k, s: x.s, i: x.i)), child: const Text('Buka di Dzikir & Doa')),
                if (h.surah > 0) TextButton(onPressed: () => bukaBacaan(context, h.surah), child: const Text("Baca di Al-Qur'an")),
                if (h.surah > 0) TextButton(onPressed: () => buka(context, LayarTafsirAyat(s: h.surah)), child: const Text('Tafsir Kemenag')),
                TextButton(key: Key('catat-$i'), onPressed: () => _tulisCatatan(i), child: Text(catat.isEmpty ? 'Tulis catatan' : 'Ubah catatan')),
                TextButton(key: Key('lapor-$i'), onPressed: () => _lapor(i), child: const Text('Laporkan salah ketik')),
              ]),
            ],
          ]),
        ),
        if (garis.isNotEmpty || pena)
          Positioned.fill(
            child: LapisPena(
              garis: garis,
              gelap: w.gelap,
              warna: _wP,
              tebal: tebalPena[_tb].$2,
              simpan: pena && mode == 'pakai'
                  ? (g) {
                      _catatUrung(i, null);
                      AturKitab.simpanPena(k, i, [...garis, g]);
                    }
                  : null,
              hapus: pena && mode == 'hapus'
                  ? (x) {
                      _catatUrung(i, null);
                      AturKitab.simpanPena(k, i, [...garis]..removeAt(x));
                    }
                  : null,
            ),
          ),
      ]),
    );
  }

  void _selesaiBaca(int i, bool ya) {
    for (final n in hal[i].selesai) {
      AturKitab.tandaiDibaca(widget.k, n, ya);
    }
    if (!ya) return;
    final r = RingkasBelajar.dari(widget.k, asli);
    if (r.tamat || r.hariIni.length == r.target) pesan(context, r.tamat ? 'Alhamdulillah, seluruh kitab sudah dibaca' : 'Target hari ini selesai');
  }

  /// Judul bab dan fasal diapit dua garis tipis yang memudar di ujungnya, seperti kitab cetak.
  Widget _judul(HalamanKitab h, WarnaQuran w, bool tr, bool hk, double uk) {
    Widget ar(String t, Color c, [double besar = 21]) => Text(hk ? t : tanpaHarakat(t), textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: besar * uk, height: 1.6, fontWeight: FontWeight.w700, color: c));
    Widget id(String t, Color c) => Padding(padding: const EdgeInsets.only(top: 2, bottom: 4), child: Text(t, textAlign: TextAlign.center, style: TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w600, color: c)));
    final tampilId = tr || h.polos, emas = w.gelap ? const Color(0xFFE2C79A) : const Color(0xFF7A5A1E);
    if (h.jenis.isNotEmpty && (h.awalBab || h.jenis == 'tutup')) {
      final a = h.judulAr.isNotEmpty ? h.judulAr : h.babAr, umum = RegExp(r'^(pembukaan|penutup|muqaddimah|mukadimah)$', caseSensitive: false).hasMatch(h.judul);
      return JudulBergaris([
        Text(h.jenis == 'buka' ? 'Pembukaan' : 'Penutup', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: WarnaQuran.emas)),
        if (a.isNotEmpty) ar(a, emas),
        if (tampilId && !umum) id(h.judul, w.tinta),
      ]);
    }
    final sama = h.bab == h.judul, arSama = tanpaHarakat(h.judulAr) == tanpaHarakat(h.babAr), bab = h.awalBab && (h.babAr.isNotEmpty || tampilId);
    final fasal = [
      if (!(bab && sama)) ...[
        if (h.judulAr.isNotEmpty && !(h.awalBab && h.babAr.isNotEmpty && arSama)) ar(h.judulAr, emas),
        if (tampilId) id(h.judul, w.tinta),
      ],
    ];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (bab) JudulBergaris(ganda: true, [if (h.babAr.isNotEmpty) ar(h.babAr, w.gelap ? const Color(0xFF7FD9B4) : WarnaQuran.hijau, 25), if (tampilId) id(h.bab, w.tinta)]),
      if (fasal.isNotEmpty) JudulBergaris(fasal),
    ]);
  }

  Widget _blok(BlokKitab b, int i, int j, WarnaQuran w, bool tr, bool hk, double uk, bool coret) {
    final k = widget.k, st = AturKitab.stabilo(k, i, j), ukuran = 22.0 * uk;
    final ruj = _rujuk != null && _rujuk!.i == i ? _rujuk!.l.where((x) => x.j == j).firstOrNull : null, awalRuj = ruj != null && identical(ruj, _rujuk!.l.first);
    Widget teks(PotongArab p, {TextAlign rata = TextAlign.justify, double? besar}) => TeksKitab(
          key: awalRuj && ruj.a >= p.mulai && ruj.a < p.mulai + p.kata.length ? _kunciRujuk : null,
          isi: p,
          w: w,
          ukuran: besar ?? ukuran,
          harakat: hk,
          tebal: b.matan,
          stabilo: st,
          rata: rata,
          rujuk: ruj == null ? null : (ruj.a, ruj.b),
          warnaGeser: _wS,
          geser: coret && mode == 'pakai'
              ? (a, z) {
                  _catatUrung(i, j);
                  AturKitab.beriStabilo(k, i, j, a, z, _wS);
                }
              : null,
          hapus: coret && mode == 'hapus'
              ? (x) {
                  if (st[x] == null) return;
                  _catatUrung(i, j);
                  AturKitab.hapusStabilo(k, i, j, x);
                }
              : null,
        );
    /// Terjemah; bagian yang dirujuk ikut ditandai.
    TextSpan arti(String t, int mulai, int n) {
      final x = ruj == null ? null : tandaTerjemah(t, widget.kutip, ruj, mulai, n);
      if (x == null) return TextSpan(text: t);
      final k = kataArab(t);
      return TextSpan(children: [
        if (x.$1 > 0) TextSpan(text: '${k.take(x.$1).join(' ')} '),
        TextSpan(text: k.sublist(x.$1, x.$2 + 1).join(' '), style: const TextStyle(backgroundColor: Color(0xFFFFE27A), color: Color(0xFF111111))),
        if (x.$2 + 1 < k.length) TextSpan(text: ' ${k.skip(x.$2 + 1).join(' ')}'),
      ]);
    }

    Widget latin(String t, {String nomor = '', int mulai = 0, int n = 1}) => Padding(
          padding: const EdgeInsets.only(top: 2, bottom: 10),
          child: Text.rich(TextSpan(children: [if (nomor.isNotEmpty) TextSpan(text: '$nomor. ', style: const TextStyle(fontWeight: FontWeight.w700)), arti(t, mulai, n)]), style: TextStyle(fontSize: (15 * uk).clamp(13, 24), height: 1.6, color: w.tinta)),
        );
    final anak = <Widget>[if (b.tutup) Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Row(children: [Expanded(child: Divider(color: w.garis)), const Padding(padding: EdgeInsets.symmetric(horizontal: 10), child: Text('Penutup kitab', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: WarnaQuran.emas))), Expanded(child: Divider(color: w.garis))]))];
    if (b.bait case final s?) {
      // satu bait dua larik: huruf dikecilkan bila lariknya tidak muat sebaris
      anak.add(LayoutBuilder(
        builder: (context, kotak) {
          double lebar(String t) => (TextPainter(text: TextSpan(text: hk ? t : tanpaHarakat(t), style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 20)), textDirection: TextDirection.rtl)..layout()).width / 20;
          final a = lebar(s[0]), z = lebar(s.length > 1 ? s[1] : ''), max = a > z ? a : z, ada = kotak.maxWidth - (b.syair ? 0 : 30);
          final dua = ada >= 520 || max * 15 * uk <= (ada - 14) / 2, besar = (dua ? (ada - 14) / 2 / (max + .6) : ada / (max + .6)).clamp(11.0, 21 * uk);
          final p1 = PotongArab(kataArab(s[0]), 0, 0), p2 = PotongArab(kataArab(s.length > 1 ? s[1] : ''), kataArab(s[0]).length, 0);
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(textDirection: TextDirection.rtl, crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (!b.syair) SizedBox(width: 30, child: Padding(padding: const EdgeInsets.only(top: 8), child: Text(angkaArab(b.nomor), textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: const TextStyle(fontFamily: 'Naskh', fontSize: 14, color: WarnaQuran.emas)))),
              if (dua) ...[Expanded(child: teks(p1, rata: TextAlign.center, besar: besar)), const SizedBox(width: 14), Expanded(child: teks(p2, rata: TextAlign.center, besar: besar))] else Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [teks(p1, rata: TextAlign.right, besar: besar), teks(p2, rata: TextAlign.left, besar: besar)])),
            ]),
          );
        },
      ));
      if (tr && b.terjemah.isNotEmpty) anak.add(latin(b.terjemah, nomor: b.nomor > 0 ? '${b.nomor}' : '', n: kataArab(b.arab).length));
    } else if (tr && b.terjemah.isNotEmpty) {
      var mulai = 0, dalam = 0;
      for (final (x, (a, t)) in b.pasang.indexed) {
        for (final p in PotongArab.dari(a, mulai: mulai, dalam: dalam, judul: x == 0 ? b.kataJudul : null)) {
          anak.add(teks(p));
        }
        final n = kataArab(a).length;
        if (t.isNotEmpty) anak.add(latin(t, mulai: mulai, n: n));
        mulai += n;
        dalam = sisaKurung(a, dalam);
      }
    } else {
      for (final p in PotongArab.dari(b.arab, judul: b.kataJudul)) {
        anak.add(teks(p));
      }
      anak.add(const SizedBox(height: 6));
    }
    if (tr && b.jelas.isNotEmpty) anak.add(Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(b.jelas, style: TextStyle(fontSize: 14, height: 1.55, color: w.redup))));
    if (tr && b.ringkas.isNotEmpty) {
      anak.add(Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Text.rich(TextSpan(children: [const TextSpan(text: 'Ringkasan penjelasan (bukan syarah Syekh Nawawi)\n', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: b.ringkas)]), style: TextStyle(fontSize: 14, height: 1.55, color: w.redup)),
      ));
    }
    final isi = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: anak);
    return b.matan ? Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: isi) : isi;
  }

  Widget _bawah(BuildContext context, WarnaQuran w) {
    final h = hal[kini], posisi = h.cetak > 0 ? 'Hal. ${h.cetak} / ${hal.last.cetak}' : '${kini + 1} / ${hal.length}', bawah = MediaQuery.paddingOf(context).bottom;
    if (alat.isEmpty) {
      final uk = AturKitab.ukuran;
      return Container(
        decoration: BoxDecoration(color: w.kepala, border: Border(top: BorderSide(color: w.garis))),
        padding: EdgeInsets.fromLTRB(6, 2, 6, 2 + bawah),
        child: Row(children: [
          SizedBox(
            width: 96,
            child: Align(
              alignment: Alignment.centerLeft,
              heightFactor: 1,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                child: IconButton.filled(key: const Key('alat-pena'), tooltip: 'Coret dengan pena', onPressed: () => _pilihAlat('pena'), style: IconButton.styleFrom(fixedSize: const Size(48, 48), backgroundColor: WarnaQuran.hijau, foregroundColor: Colors.white), icon: const Icon(Icons.draw_outlined, size: 23)),
              ),
            ),
          ),
          Expanded(child: Text(_cubit != null ? 'Huruf ${_cubit!.toInt()}%' : posisi, textAlign: TextAlign.center, maxLines: 1, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: w.redup))),
          IconButton(tooltip: 'Perkecil huruf', onPressed: uk <= 70 ? null : () => AturKitab.atur({'uk': (uk - 20).clamp(70, 240)}), icon: const Text('A-', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
          IconButton(key: const Key('huruf-besar'), tooltip: 'Perbesar huruf', onPressed: uk >= 240 ? null : () => AturKitab.atur({'uk': (uk + 20).clamp(70, 240)}), icon: const Text('A+', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700))),
        ]),
      );
    }
    final stb = alat == 'stabilo', warna = stb ? _wS : _wP;
    Widget tombol(String id, IconData ikon, String t, VoidCallback? f) => Expanded(
          child: InkWell(
            key: Key('mode-$id'),
            borderRadius: BorderRadius.circular(12),
            onTap: f,
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 7),
              decoration: BoxDecoration(color: mode == id ? w.isi : null, borderRadius: BorderRadius.circular(12)),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Icon(ikon, size: 22, color: f == null ? w.garis : mode == id || id == 'selesai' ? (w.gelap ? const Color(0xFF5CC79F) : WarnaQuran.hijau) : w.tinta),
                Text(t, maxLines: 1, textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.15), style: TextStyle(fontSize: 11.5, color: f == null ? w.redup : w.tinta)),
              ]),
            ),
          ),
        );
    void ganti(String x) => setState(() => mode = x);
    return Container(
      decoration: BoxDecoration(color: w.kepala, border: Border(top: BorderSide(color: w.garis))),
      padding: EdgeInsets.fromLTRB(8, 8, 8, 4 + bawah),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        if (mode != 'geser')
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            for (final (n, (nama, c)) in (stb ? warnaStabilo : warnaPena).indexed)
              Semantics(
                button: true,
                label: nama,
                selected: warna == n,
                child: InkResponse(
                  key: Key('warna-$n'),
                  onTap: () => setState(() {
                    stb ? _wS = n : _wP = n;
                    if (mode == 'hapus') mode = 'pakai';
                  }),
                  child: Padding(
                    padding: const EdgeInsets.all(7),
                    child: Container(width: 30, height: 30, decoration: BoxDecoration(color: c, shape: BoxShape.circle, border: Border.all(color: warna == n ? w.tinta : w.garis, width: warna == n ? 2.5 : 1))),
                  ),
                ),
              ),
          ]),
        if (!stb && mode == 'pakai')
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: SegmentedButton<int>(showSelectedIcon: false, segments: [for (final (n, (t, _)) in tebalPena.indexed) ButtonSegment(value: n, label: Text(t))], selected: {_tb}, onSelectionChanged: (v) => setState(() => _tb = v.first)),
          ),
        Row(children: [
          tombol('geser', Icons.pan_tool_alt_outlined, 'Geser', () => ganti('geser')),
          tombol('pakai', stb ? Icons.border_color_outlined : Icons.draw_outlined, stb ? 'Stabilo' : 'Pena', () => ganti('pakai')),
          tombol('hapus', Icons.auto_fix_normal_outlined, 'Hapus', () => ganti('hapus')),
          tombol('urung', Icons.undo, 'Urung', _urung.isEmpty ? null : _kembalikan),
          tombol('selesai', Icons.check, 'Selesai', () => setState(() => alat = '')),
        ]),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: m?.judul ?? 'Kitab',
        pemuat: _muat,
        sudah: () => false,
        sub: hal.isEmpty ? null : '${hal.length} halaman',
        gantiTema: false,
        aksi: [
          IconButton(key: const Key('alat-stabilo'), tooltip: 'Stabilo', visualDensity: VisualDensity.compact, onPressed: () => hal.isEmpty ? null : alat == 'stabilo' ? setState(() => alat = '') : _pilihAlat('stabilo'), icon: const Icon(Icons.border_color_outlined)),
          IconButton(
            visualDensity: VisualDensity.compact,
            key: const Key('cari-kitab'),
            tooltip: 'Cari di kitab ini',
            onPressed: () async {
              if (hal.isEmpty) return;
              final i = await buka<int>(context, LayarCariKitab(k: widget.k, hal: hal));
              if (i != null) _ke(i);
            },
            icon: const Icon(Icons.search),
          ),
          Builder(builder: (context) => IconButton(visualDensity: VisualDensity.compact, key: const Key('atur-kitab'), tooltip: 'Pengaturan baca', onPressed: () => aturBaca(context), icon: const Icon(Icons.text_fields))),
          IconButton(
            visualDensity: VisualDensity.compact,
            key: const Key('isi-kitab'),
            tooltip: 'Daftar isi',
            onPressed: () async {
              if (hal.isEmpty) return;
              final i = await buka<int>(context, LayarIsiKitab(k: widget.k, hal: hal, asli: asli, kini: kini));
              if (i != null) _ke(i);
            },
            icon: const Icon(Icons.format_list_bulleted),
          ),
        ],
        isi: (context, w) => Listener(
          onPointerDown: _turun,
          onPointerMove: _gerak,
          onPointerUp: _naik,
          onPointerCancel: _naik,
          child: DaftarLompat(
            jumlah: hal.length,
            awal: kini,
            dariKepala: widget.dariSampul || widget.n == null,
            diam: alat.isNotEmpty && mode != 'geser' || _cubit != null,
            pengatur: _lompat,
            tampak: _tampak,
            kepala: BagianDepan(m: m!, hal: hal, asli: asli, w: w, ke: _ke),
            kaki: Padding(
              padding: EdgeInsets.fromLTRB(16, 20, 16, 40 + MediaQuery.paddingOf(context).bottom),
              child: Column(children: [
                const Text('تَمَّتْ بِحَمْدِ اللهِ', textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'Naskh', fontSize: 24, color: WarnaQuran.emas)),
                Text('Selesai · ${m!.judul}', style: TextStyle(color: w.redup)),
                TextButton(onPressed: () => buka(context, LayarInfoKitab(k: widget.k)), child: const Text('Info kitab & kitab terkait')),
              ]),
            ),
            bangun: (context, i) => _halaman(context, w, i),
          ),
        ),
        bawah: (c, w) => _bawah(c, w),
      );
}

Widget kepalaKecil(String t, WarnaQuran w, {bool ujung = false}) => Text(t, textAlign: ujung ? TextAlign.left : TextAlign.right, textDirection: TextDirection.rtl, maxLines: 1, overflow: TextOverflow.ellipsis, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', fontSize: 13, color: w.redup));

/// Isi judul di antara dua garis emas yang memudar ke tepi. [ganda] untuk awal kitab atau bab: garis kedua yang lebih tipis.
class JudulBergaris extends StatelessWidget {
  const JudulBergaris(this.anak, {super.key, this.ganda = false});
  final List<Widget> anak;
  final bool ganda;

  static Widget _garis(double tebal) => Container(
        height: tebal,
        decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0x00B98F3E), Color(0xFFB98F3E), Color(0xFFB98F3E), Color(0x00B98F3E)], stops: [0, .18, .82, 1])),
      );

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 9),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _garis(1.6),
          if (ganda) Padding(padding: const EdgeInsets.only(top: 3), child: _garis(.7)),
          const SizedBox(height: 7),
          ...anak,
          const SizedBox(height: 7),
          if (ganda) Padding(padding: const EdgeInsets.only(bottom: 3), child: _garis(.7)),
          _garis(1.6),
        ]),
      );
}

/// Pemisah antarbagian: garis putus-putus tipis.
class GarisPutus extends StatelessWidget {
  const GarisPutus(this.warna, {super.key});
  final Color warna;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 9), child: CustomPaint(size: const Size(double.infinity, 1), painter: _Putus(warna)));
}

class _Putus extends CustomPainter {
  const _Putus(this.warna);
  final Color warna;
  @override
  void paint(Canvas canvas, Size size) {
    final cat = Paint()..color = warna;
    for (var x = 0.0; x < size.width; x += 7) {
      canvas.drawRect(Rect.fromLTWH(x, 0, 4, 1), cat);
    }
  }

  @override
  bool shouldRepaint(_Putus lama) => lama.warna != warna;
}

/// Bagian depan seperti buku cetak: sampul, halaman judul, kata pengantar, daftar isi.
class BagianDepan extends StatefulWidget {
  const BagianDepan({super.key, required this.m, required this.hal, required this.asli, required this.w, required this.ke});
  final Kitab m;
  final List<HalamanKitab> hal, asli;
  final WarnaQuran w;
  final ValueChanged<int> ke;
  @override
  State<BagianDepan> createState() => _BagianDepanState();
}

/// Nomor yang tertulis di halaman: nomor cetakannya, atau urutannya.
String nomorHal(List<HalamanKitab> hal, int i) => '${hal[i].di.isNotEmpty ? hal[i].cetak : i + 1}';

/// Bab dan nomor urut halaman yang memulai fasalnya.
List<({String judul, String ar, List<int> isi})> babKitab(List<HalamanKitab> hal) {
  final m = <String, ({String judul, String ar, List<int> isi})>{};
  for (final (i, h) in hal.indexed) {
    if (!h.lanjutan) (m[h.bab] ??= (judul: h.bab, ar: h.babAr, isi: [])).isi.add(i);
  }
  return m.values.toList();
}

class _BagianDepanState extends State<BagianDepan> {
  late final bab = babKitab(widget.asli);

  /// Daftar isi per fasal; ketukannya menuju halaman tempat fasal itu dimulai.
  int _hal(int x) => identical(widget.hal, widget.asli) ? x : Maktabah.letak(widget.hal, widget.asli, widget.asli[x].n, 0).i;
  void _ke(int x) => widget.ke(_hal(x));
  String terbuka = '';
  bool semua = false;

  @override
  Widget build(BuildContext context) {
    final m = widget.m, w = widget.w, p = Maktabah.pengarang[m.pengarang], g = Maktabah.pengantar(m.k), letak = g?['b'] != null && m.k == 'aqidah' ? 'penutup' : 'pembukaan';
    final satu = bab.length == 1, batas = satu ? 40 : 20, tampil = satu ? const <({String judul, String ar, List<int> isi})>[] : semua || bab.length <= 24 ? bab : bab.sublist(0, batas);
    Widget kotak(List<Widget> anak) => Container(
          margin: const EdgeInsets.fromLTRB(8, 6, 8, 6),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(color: w.gelap ? const Color(0xFF1E1E1E) : Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: w.garis)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: anak),
        );
    Widget kepala(String t, String ar) => Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(children: [
            Expanded(child: Text(t, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: w.tinta))),
            Text(ar, textDirection: TextDirection.rtl, style: const TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 19, color: WarnaQuran.emas)),
          ]),
        );
    Widget para(String t) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(t, style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta)));
    Widget anakIsi(int i) => InkWell(
          onTap: () => _ke(i),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
            child: Row(children: [Expanded(child: Text(widget.asli[i].judul, style: TextStyle(fontSize: 14.5, height: 1.35, color: w.tinta))), const SizedBox(width: 10), Text(nomorHal(widget.hal, _hal(i)), style: TextStyle(fontSize: 13, color: w.redup))]),
          ),
        );
    final ket = [
      ('Jenis karya', [m.jenis, if (m.mazhab.isNotEmpty) 'mazhab ${m.mazhab}'].where((x) => x.isNotEmpty).join(', ')),
      ('Tentang kitab', m.hubungan),
      ('Pengarang wafat', [p?.wafat ?? '', p?.asal ?? ''].where((x) => x.isNotEmpty).join(', ')),
      ('Halaman', m.cetakan),
      ('Sumber teks', m.sumber),
    ];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 22),
        child: Column(children: [
          SampulKitab(m, lebar: 210),
          const SizedBox(height: 18),
          FilledButton.icon(key: const Key('mulai-baca'), onPressed: () => widget.ke(0), icon: const Icon(Icons.menu_book_outlined, size: 20), label: const Text('Mulai baca')),
        ]),
      ),
      kotak([
        Text(m.lengkapArab.isNotEmpty ? m.lengkapArab : m.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 25, height: 1.7, fontWeight: FontWeight.w700, color: w.tinta)),
        Text(m.lengkapLatin.isNotEmpty ? m.lengkapLatin : m.judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w600, color: w.tinta)),
        if (m.kenal.isNotEmpty) Text('Dikenal sebagai ${m.kenal}', textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup)),
        if (p != null) ...[
          const SizedBox(height: 14),
          const Text('تأليف', textAlign: TextAlign.center, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 15, color: WarnaQuran.emas)),
          Text(p.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 19, height: 1.6, color: w.tinta)),
          Text(p.nama, textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, color: w.redup)),
        ],
        const SizedBox(height: 14),
        for (final (a, b) in ket)
          if (b.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [SizedBox(width: 118, child: Text(a, style: TextStyle(fontSize: 13.5, color: w.redup))), Expanded(child: Text(b, style: TextStyle(fontSize: 14, height: 1.4, color: w.tinta)))]),
            ),
      ]),
      if (g != null)
        kotak([
          kepala('Kata pengantar', 'تَمْهِيْدٌ'),
          para('${g['a']}'),
          if (g['b'] != null) para('${g['b']}'),
          if (g['q'] != null)
            Container(
              padding: const EdgeInsets.fromLTRB(12, 4, 0, 4),
              margin: const EdgeInsets.only(bottom: 10),
              decoration: const BoxDecoration(border: Border(left: BorderSide(color: WarnaQuran.emas, width: 3))),
              child: Text('${g['q']}\n${p != null ? p.nama.replaceAll(RegExp(r'\s*\(.*$'), '') : m.judul}, $letak', style: TextStyle(fontSize: 14.5, height: 1.6, fontStyle: FontStyle.italic, color: w.tinta)),
            ),
          Text('${g['b'] != null ? 'Alasan penulisan diringkas dari $letak kitab ini. ' : ''}${m.src == 'teks' && g['q'] == null ? 'Isi kitab ditampilkan dalam teks Arab tanpa terjemah.' : 'Terjemahnya disusun dengan bantuan AI.'} Bila ada yang belum jelas, tanyakan kepada guru.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)),
        ]),
      kotak([
        kepala('Daftar isi', 'الفهرس'),
        if (satu) for (final i in semua ? bab[0].isi : bab[0].isi.take(batas)) anakIsi(i),
        for (final b in tampil) ...[
          InkWell(
            onTap: () => b.isi.length > 1 ? setState(() => terbuka = terbuka == b.judul ? '' : b.judul) : _ke(b.isi.first),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    if (b.ar.isNotEmpty) Text(b.ar, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 18, height: 1.6, color: w.sorot)),
                    Text(b.judul, style: TextStyle(fontSize: 15, height: 1.35, fontWeight: FontWeight.w600, color: w.tinta)),
                  ]),
                ),
                const SizedBox(width: 8),
                Text(nomorHal(widget.hal, _hal(b.isi.first)), style: TextStyle(fontSize: 13, color: w.redup)),
                if (b.isi.length > 1) Icon(terbuka == b.judul ? Icons.expand_less : Icons.expand_more, color: w.redup),
              ]),
            ),
          ),
          if (terbuka == b.judul) for (final i in b.isi) Padding(padding: const EdgeInsets.only(left: 12), child: anakIsi(i)),
          Divider(height: 1, color: w.garis),
        ],
        if (!semua && (satu ? bab[0].isi.length > batas : tampil.length < bab.length)) TextButton(onPressed: () => setState(() => semua = true), child: Text('Tampilkan semua (${satu ? bab[0].isi.length : bab.length})')),
      ]),
    ]);
  }
}

Future<void> aturBaca(BuildContext context) => lembar<void>(context, 'Pengaturan baca', (c, set) {
      void ubah(Map<String, Object?> o) {
        AturKitab.atur(o);
        set(() {});
      }

      Widget label(String t) => Padding(padding: const EdgeInsets.only(top: 14, bottom: 6), child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)));
      Widget pilih<T extends Object>(List<(T, String)> l, T nilai, void Function(T) f) => SegmentedButton<T>(showSelectedIcon: false, segments: [for (final (v, t) in l) ButtonSegment(value: v, label: Text(t, textAlign: TextAlign.center))], selected: {nilai}, onSelectionChanged: (v) => f(v.first));
      final uk = AturKitab.ukuran;
      return [
        const Text('Berlaku untuk semua kitab.', style: TextStyle(fontSize: 13)),
        const SizedBox(height: 10),
        Text(
          AturKitab.harakat ? 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ' : 'بسم الله الرحمن الرحيم',
          textAlign: TextAlign.center,
          textDirection: TextDirection.rtl,
          textScaler: TextScaler.noScaling,
          style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 22 * uk / 100, height: 1.9),
        ),
        label('Ukuran huruf'),
        Row(children: [
          Expanded(child: TanpaGeserKembali(child: Slider(value: uk.toDouble(), min: 70, max: 240, divisions: 17, onChanged: (v) => ubah({'uk': v.round()})))),
          SizedBox(width: 52, child: Text('$uk%', textAlign: TextAlign.end, style: const TextStyle(fontWeight: FontWeight.w700))),
        ]),
        label('Harakat'),
        pilih([(1, 'Dengan harakat'), (0, 'Tanpa harakat')], AturKitab.harakat ? 1 : 0, (v) => ubah({'harakat': v})),
        label('Jenis huruf'),
        pilih([('naskh', 'Naskh'), ('lpmq', 'Kemenag'), ('amiri', 'Amiri')], AturKitab.huruf, (v) => ubah({'huruf': v})),
        label('Terjemah'),
        pilih([(0, 'Per halaman'), (1, 'Tampilkan semua')], AturKitab.semuaTerjemah ? 1 : 0, (v) => ubah({'terj': v})),
        label('Tampilan'),
        pilih([('ikut', 'Ikut HP'), ('terang', 'Terang'), ('gelap', 'Gelap')], AturKitab.tema ?? 'ikut', (v) {
          AturKitab.gantiTema(v == 'ikut' ? null : v);
          set(() {});
        }),
        const SizedBox(height: 14),
        TextButton(onPressed: () => ubah({'uk': 100, 'harakat': 1, 'huruf': 'naskh', 'terj': 0}), child: const Text('Kembalikan ke bawaan')),
      ];
    });

/// Daftar isi, tanda, stabilo, catatan, coretan, dan laporan. Mengembalikan nomor urut halaman yang dipilih.
class LayarIsiKitab extends StatefulWidget {
  const LayarIsiKitab({super.key, required this.k, required this.hal, required this.asli, required this.kini});
  final String k;
  final List<HalamanKitab> hal, asli;
  final int kini;
  @override
  State<LayarIsiKitab> createState() => _LayarIsiKitabState();
}

class _LayarIsiKitabState extends State<LayarIsiKitab> {
  static const _urutTab = ['isi', 'tanda', 'stabilo', 'lain'];
  String tab = 'isi', q = '';

  /// Stabilo per kata menjadi potongan berurutan sewarna.
  List<({int i, int warna, String teks})> _stabilo() {
    final l = <({int i, int warna, String teks})>[];
    for (final (i, j) in AturKitab.berStabilo(widget.k)) {
      if (i >= widget.hal.length || j >= widget.hal[i].blok.length) continue;
      final kata = kataArab(widget.hal[i].blok[j].arab), m = AturKitab.stabilo(widget.k, i, j), no = m.keys.toList()..sort();
      var t = <String>[], c = -1, lalu = -5;
      void tutup() {
        if (t.isNotEmpty) l.add((i: i, warna: c, teks: tanpaHarakat(t.join(' '))));
        t = [];
      }

      for (final x in no) {
        if (x >= kata.length) continue;
        if (x != lalu + 1 || m[x] != c) tutup();
        t.add(kata[x]);
        c = m[x]!;
        lalu = x;
      }
      tutup();
    }
    return l;
  }

  @override
  Widget build(BuildContext context) {
    final k = widget.k, hal = widget.hal, asli = widget.asli, cetak = !identical(hal, asli);
    int letak(int x) => cetak ? Maktabah.letak(hal, asli, asli[x].n, 0).i : x;
    return KerangkaKitab(
      judul: Maktabah.cari(k)?.judul ?? 'Daftar isi',
      isi: (context, w) {
        Widget baris(int i, {String? judul, String sub = '', Color? titik, bool arab = false, int? urut}) => ListTile(
              key: Key('isi-${urut ?? i}'),
              dense: true,
              selected: i == widget.kini,
              leading: SizedBox(width: 38, child: Text(angkaArab(int.parse(nomorHal(hal, i))), textAlign: TextAlign.center, style: const TextStyle(fontFamily: 'Naskh', fontSize: 16, color: WarnaQuran.emas))),
              title: Text(judul ?? hal[i].judul, textDirection: arab ? TextDirection.rtl : null, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: arab ? 18 : 15, height: arab ? 1.6 : 1.35, fontFamily: arab ? 'Naskh' : null, color: w.tinta)),
              subtitle: sub.isEmpty ? null : Text(sub, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: w.redup)),
              trailing: titik != null ? Container(width: 16, height: 16, decoration: BoxDecoration(color: titik, shape: BoxShape.circle)) : AturKitab.ditandai(k, i) ? const Icon(Icons.bookmark, size: 18, color: WarnaQuran.emas) : null,
              onTap: () => Navigator.pop(context, i),
            );
        Widget kepala(String t) => Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 4), child: Text(t, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: w.sorot)));
        Widget kosong(String t) => Padding(padding: const EdgeInsets.fromLTRB(16, 10, 16, 10), child: Text(t, style: TextStyle(height: 1.5, color: w.redup)));
        final tanda = AturKitab.tanda(k).where((i) => i < hal.length).toList(), stb = _stabilo(), catat = AturKitab.berCatatan(k).where((i) => i < hal.length), pena = AturKitab.berPena(k).where((i) => i < hal.length), lap = AturKitab.laporan(k);
        final butir = <Widget Function()>[];
        switch (tab) {
          case 'isi':
            final n = normLatin(q);
            for (final b in babKitab(asli)) {
              final l = [for (final i in b.isi) if (n.isEmpty || normLatin(asli[i].judul).contains(n) || normLatin(b.judul).contains(n) || nomorHal(hal, letak(i)) == q.trim()) i];
              if (l.isEmpty) continue;
              butir.add(() => kepala(b.judul));
              for (final i in l) {
                butir.add(() => baris(letak(i), judul: asli[i].judul, urut: i));
              }
            }
            if (butir.isEmpty) butir.add(() => kosong('Tidak ditemukan.'));
          case 'tanda':
            for (final i in tanda) {
              butir.add(() => baris(i));
            }
            if (tanda.isEmpty) butir.add(() => kosong('Belum ada halaman yang ditandai. Ketuk ikon penanda di pojok halaman.'));
          case 'stabilo':
            for (final x in stb) {
              butir.add(() => baris(x.i, judul: x.teks, arab: true, titik: warnaStabilo[x.warna % warnaStabilo.length].$2));
            }
            if (stb.isEmpty) butir.add(() => kosong('Belum ada stabilo. Ketuk tombol stabilo di bawah halaman, lalu seret jari di atas kata.'));
          default:
            butir.add(() => kepala('Catatan saya'));
            for (final i in catat) {
              butir.add(() => baris(i, sub: AturKitab.catatan(k, i)));
            }
            if (catat.isEmpty) butir.add(() => kosong('Belum ada. Ketuk "Tulis catatan" di bawah halaman.'));
            butir.add(() => kepala('Coretan pena'));
            for (final i in pena) {
              butir.add(() => baris(i, sub: '${AturKitab.pena(k, i).length} coretan'));
            }
            if (pena.isEmpty) butir.add(() => kosong('Belum ada. Ketuk tombol pena di bawah halaman.'));
            butir.add(() => kepala('Laporan salah ketik yang saya kirim'));
            for (final x in lap) {
              if (x.i < hal.length) butir.add(() => baris(x.i, judul: x.kata.isEmpty ? null : x.kata.join(' '), arab: x.kata.isNotEmpty, sub: x.teks));
            }
            if (lap.isEmpty) butir.add(() => kosong('Belum ada. Ketuk ikon bendera di pojok halaman bila menemukan salah ketik.'));
        }
        return Column(children: [
          SizedBox(
            height: 48,
            child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12), children: [
              for (final (v, t) in [('isi', 'Daftar isi'), ('tanda', 'Ditandai (${tanda.length})'), ('stabilo', 'Stabilo (${stb.length})'), ('lain', 'Lainnya')])
                Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(key: Key('tab-$v'), showCheckmark: false, label: Text(t), selected: tab == v, onSelected: (_) => setState(() => tab = v))),
            ]),
          ),
          if (tab == 'isi' && asli.length > 60) Padding(padding: const EdgeInsets.fromLTRB(14, 6, 14, 4), child: KotakCariKitab(contoh: 'Cari judul atau nomor', w: w, ubah: (v) => setState(() => q = v))),
          if (tab != 'isi') Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 0), child: Text(Coretan.keterangan(k), style: TextStyle(fontSize: 12.5, height: 1.4, color: w.redup))),
          Expanded(child: GeserTab(ke: _urutTab.indexOf(tab), banyak: 4, pindah: (i) => setState(() => tab = _urutTab[i]), child: ListView.builder(padding: EdgeInsets.only(bottom: 24 + MediaQuery.paddingOf(context).bottom), itemCount: butir.length, itemBuilder: (_, i) => butir[i]()))),
        ]);
      },
    );
  }
}

class LayarCariKitab extends StatefulWidget {
  const LayarCariKitab({super.key, required this.k, required this.hal});
  final String k;
  final List<HalamanKitab> hal;
  @override
  State<LayarCariKitab> createState() => _LayarCariKitabState();
}

class _LayarCariKitabState extends State<LayarCariKitab> {
  Timer? _jeda;
  String q = '', _dicari = '';
  List<({int i, int j, String ar, String tr})> hasil = const [];

  @override
  void dispose() {
    _jeda?.cancel();
    super.dispose();
  }

  void _ubah(String v) {
    _jeda?.cancel();
    _jeda = Timer(const Duration(milliseconds: 220), () async {
      final k = _dicari = v.trim();
      final h = k.length < 2 ? const <({int i, int j, String ar, String tr})>[] : await Maktabah.cariBelakang(widget.hal, k);
      if (!mounted || k != _dicari) return;
      setState(() {
        q = k;
        hasil = h;
      });
    });
  }

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Cari di kitab ini',
        isi: (context, w) => Column(children: [
          Padding(padding: const EdgeInsets.fromLTRB(14, 6, 14, 4), child: KotakCariKitab(contoh: 'Ketik ibarat Arab atau kata Indonesia', w: w, ubah: _ubah, langsung: true)),
          Padding(padding: const EdgeInsets.fromLTRB(16, 4, 16, 6), child: Text(q.length < 2 ? 'Huruf Arab boleh tanpa harakat.' : hasil.isEmpty ? 'Tidak ditemukan.' : hasil.length >= 80 ? '80 hasil pertama' : '${hasil.length} hasil', style: TextStyle(fontSize: 13, color: w.redup))),
          Expanded(
            child: ListView.separated(
              itemCount: hasil.length,
              separatorBuilder: (_, __) => Divider(height: 1, color: w.garis),
              itemBuilder: (context, x) {
                final r = hasil[x], h = widget.hal[r.i];
                return ListTile(
                  key: Key('hasil-$x'),
                  title: Text('${angkaArab(int.parse(nomorHal(widget.hal, r.i)))}  ${h.judul}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: w.sorot)),
                  subtitle: r.ar.isNotEmpty
                      ? Text(r.ar, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'Naskh', fontSize: 19, height: 1.7, color: w.tinta))
                      : Text(r.tr, style: TextStyle(fontSize: 14, height: 1.45, color: w.tinta)),
                  onTap: () => Navigator.pop(context, r.i),
                );
              },
            ),
          ),
        ]),
      );
}

/// Laporan salah ketik: pilih kata yang salah, lalu tulis perbaikannya. Dibaca pengelola kitab (mk_koreksiKitab).
class LayarLaporKitab extends StatefulWidget {
  const LayarLaporKitab({super.key, required this.m, required this.i, required this.h});
  final Kitab m;
  final int i;
  final HalamanKitab h;
  @override
  State<LayarLaporKitab> createState() => _LayarLaporKitabState();
}

class _LayarLaporKitabState extends State<LayarLaporKitab> {
  final pilih = <(int, int)>{};
  final c = TextEditingController();
  int langkah = 1;
  bool kirim = false;
  late final kata = [for (final b in widget.h.blok) kataArab(b.arab)];

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  List<String> get dipilih => [for (final (j, l) in kata.indexed) for (final (x, t) in l.indexed) if (pilih.contains((j, x))) t];

  Future<void> _kirim() async {
    final t = c.text.trim(), p = Coretan.pelaku, ts = DateTime.now().millisecondsSinceEpoch, a = Data.aktif;
    if (t.isEmpty && pilih.isEmpty) return pesan(context, 'Tulis apa yang salah');
    if (p.isEmpty || a == null) return pesan(context, 'Masuk dengan akun pondok untuk mengirim laporan');
    String potong(String s, int n) => s.length > n ? s.substring(0, n) : s;
    final daftar = [for (final x in dipilih.take(30)) potong(x, 60)];
    setState(() => kirim = true);
    final ok = await simpan(
      context,
      () => Simpan.tulis('koreksiKitab', '${widget.m.k}_${widget.h.n}_${potong(p.replaceAll(RegExp(r'[^\w-]'), ''), 30)}_${ts.toRadixString(36)}', {
        'k': widget.m.k, 'judul': potong(widget.m.judul, 120), 'hal': widget.i + 1, 'n': widget.h.n, 'kata': daftar, 'teks': potong(t, 600), 'oleh': p, 'nama': potong(a.wali ? 'Wali santri' : a.nama, 80), 'ts': ts,
      }),
      'Laporan terkirim. Jazakallah khairan',
    );
    if (!mounted) return;
    if (!ok) return setState(() => kirim = false);
    await AturKitab.catatLaporan(widget.m.k, widget.i, daftar, potong(t, 600));
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: langkah == 1 ? 'Laporkan salah ketik' : 'Apa yang salah?',
        isi: (context, w) => ListView(padding: EdgeInsets.fromLTRB(16, 6, 16, 24 + MediaQuery.paddingOf(context).bottom), children: [
          if (langkah == 1) ...[
            Text('Ketuk kata yang salah di halaman ini (boleh lebih dari satu).', style: TextStyle(height: 1.5, color: w.redup)),
            const SizedBox(height: 10),
            for (final (j, l) in kata.indexed)
              Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: Wrap(textDirection: TextDirection.rtl, spacing: 2, children: [
                  for (final (x, t) in l.indexed)
                    InkWell(
                      key: Key('kata-$j-$x'),
                      borderRadius: BorderRadius.circular(8),
                      onTap: () => setState(() => pilih.contains((j, x)) ? pilih.remove((j, x)) : pilih.add((j, x))),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5),
                        decoration: BoxDecoration(color: pilih.contains((j, x)) ? const Color(0xFFFFE073) : null, borderRadius: BorderRadius.circular(8)),
                        child: Text(t, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', fontSize: 23, height: 1.8, color: pilih.contains((j, x)) ? const Color(0xFF16181D) : w.tinta)),
                      ),
                    ),
                ]),
              ),
            FilledButton(key: const Key('lapor-lanjut'), onPressed: pilih.isEmpty ? null : () => setState(() => langkah = 2), child: Text(pilih.isEmpty ? 'Lanjut' : 'Lanjut (${pilih.length})')),
            TextButton(onPressed: () => setState(() => langkah = 2), child: const Text('Tidak tahu lafaz pastinya, langsung tulis laporan', textAlign: TextAlign.center)),
          ] else ...[
            Text('${widget.m.judul} · hlm ${widget.h.di.isEmpty ? widget.i + 1 : widget.h.cetak}', style: TextStyle(color: w.redup)),
            if (dipilih.isNotEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(dipilih.join(' '), textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'Naskh', fontSize: 23, height: 1.8, color: w.sorot))),
            const SizedBox(height: 8),
            TextField(key: const Key('isi-lapor'), controller: c, minLines: 4, maxLines: 8, maxLength: 600, decoration: const InputDecoration(hintText: 'Tulis kenapa salah, atau tulis lafaz yang benar (mis. seharusnya: …)', border: OutlineInputBorder())),
            const SizedBox(height: 8),
            FilledButton(key: const Key('kirim-lapor'), onPressed: kirim ? null : _kirim, child: Text(kirim ? 'Mengirim…' : 'Kirim laporan')),
            TextButton(onPressed: () => setState(() => langkah = 1), child: const Text('Kembali')),
            Text('Laporan dibaca pengelola kitab pondok (Admin, Mudir, Wadir). Perbaikan dilakukan setelah dicek ustadz.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)),
          ],
        ]),
      );
}
