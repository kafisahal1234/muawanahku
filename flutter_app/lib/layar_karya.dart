// Karyaku: rak karya anak di HP ini, lembar simpan PDF atau gambar, dan buku PDF bersampul (src/gi_karya.js).
import 'dart:async';
import 'dart:typed_data';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'hp.dart';
import 'karya.dart';
import 'kuis.dart';
import 'layar_gi.dart' show ketGi;
import 'material.dart';
import 'pdf_gambar.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const _warnaKarya = Color(0xFFC2542B);

Future<void> bukaLembarKarya(BuildContext context, List<Karya> l, {bool buku = false, bool bisaHapus = false}) =>
    lembar<void>(context, buku ? 'Buku karyaku' : l.first.j, (c, _) => [_LembarKarya(l, buku: buku, bisaHapus: bisaHapus)]);

class _LembarKarya extends StatefulWidget {
  const _LembarKarya(this.l, {required this.buku, required this.bisaHapus});
  final List<Karya> l;
  final bool buku, bisaHapus;

  @override
  State<_LembarKarya> createState() => _LembarKaryaState();
}

class _LembarKaryaState extends State<_LembarKarya> {
  static const _kunci = 'karya:nama';
  late final _nama = TextEditingController(text: Hp.teks(_kunci) ?? PapanKuis.namaDepan);
  String bk = 'galeri';
  List<Uint8List> hal = [];
  Uint8List? pdf;
  String galat = '';
  bool tanyaHapus = false;
  int _ke = 0;
  Timer? _tunda;

  @override
  void initState() {
    super.initState();
    _susun();
  }

  @override
  void dispose() {
    _ke++;
    _tunda?.cancel();
    _nama.dispose();
    super.dispose();
  }

  Future<void> _susun() async {
    final no = ++_ke, h = <Uint8List>[];
    setState(() {
      pdf = null;
      galat = '';
      if (hal.length != widget.l.length + (widget.buku ? 1 : 0)) hal = [];
    });
    try {
      final l = await halamanPdf(widget.l, bk, _nama.text.trim(), buku: widget.buku, tiap: (j) {
        if (no != _ke || !mounted) return false;
        h.add(j);
        setState(() => hal = [...h]);
        return true;
      });
      if (l != null && no == _ke && mounted) setState(() => pdf = pdfDariGambar(l));
    } catch (e) {
      debugPrint('pdf karya: $e');
      if (no == _ke && mounted) setState(() => galat = 'PDF belum bisa dibuat. Coba lagi.');
    }
  }

  Future<void> _kirim(Uint8List isi, String nama, String jenis) async {
    SuaraKuis.bunyi('pilih');
    try {
      await kirimBerkas(context, isi, nama, jenis);
    } catch (e) {
      debugPrint('kirim karya: $e');
      if (mounted) setState(() => galat = 'Belum bisa dikirim dari HP ini.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = widget.l, n = l.length + (widget.buku ? 1 : 0), nama = widget.buku ? 'Buku Karyaku' : namaBerkas(l.first.j);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(
        height: 300,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          physics: const FisikaPas(224),
          padding: EdgeInsets.symmetric(horizontal: n == 1 ? (MediaQuery.sizeOf(context).width - 36 - 212).clamp(0, 900) / 2 : 0),
          itemCount: n,
          separatorBuilder: (_, __) => const SizedBox(width: 12),
          itemBuilder: (_, i) => Container(
            width: 212,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: const Color(0xFFFFFFFF), borderRadius: BorderRadius.circular(6), border: Border.all(color: const Color(0x22000000))),
            child: i < hal.length ? Image.memory(hal[i], width: 212, height: 300, cacheWidth: 496, fit: BoxFit.fill, gaplessPlayback: true, semanticLabel: 'Halaman ${i + 1}') : Text('${i + 1}', style: const TextStyle(fontSize: 26, color: Color(0xFF8794A0))),
          ),
        ),
      ),
      const SizedBox(height: 14),
      Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
        for (final (id, t, w) in bingkaiKarya)
          ChoiceChip(
            key: Key('bingkai-$id'),
            label: Text(t),
            avatar: CircleAvatar(backgroundColor: Color(w)),
            selected: bk == id,
            onSelected: (_) {
              if (bk == id) return;
              SuaraKuis.bunyi('ketuk');
              bk = id;
              hal = [];
              _susun();
            },
          ),
      ]),
      const SizedBox(height: 14),
      TextField(
        key: const Key('karya-nama'),
        controller: _nama,
        maxLength: 24,
        decoration: const InputDecoration(labelText: 'Nama di karya', hintText: 'Boleh dikosongkan', counterText: ''),
        onChanged: (v) {
          Hp.tulis(_kunci, v.trim());
          _tunda?.cancel();
          _tunda = Timer(const Duration(milliseconds: 600), _susun);
        },
      ),
      if (galat.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(galat, style: const TextStyle(color: Warna.merah, fontWeight: FontWeight.w600))),
      const SizedBox(height: 14),
      FilledButton.icon(key: const Key('karya-pdf'), onPressed: pdf == null ? null : () => _kirim(pdf!, '$nama.pdf', 'application/pdf'), icon: const Icon(Icons.download_rounded), label: Text(pdf == null ? 'Menyiapkan PDF' : 'Simpan atau kirim PDF'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54))),
      if (!widget.buku) ...[
        const SizedBox(height: 8),
        OutlinedButton.icon(onPressed: () => _kirim(l.first.g, '$nama.jpg', 'image/jpeg'), icon: const Icon(Icons.image_outlined), label: const Text('Simpan atau kirim gambar'), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52))),
      ],
      if (widget.bisaHapus && !widget.buku)
        TextButton(
          key: const Key('karya-hapus'),
          onPressed: () async {
            if (!tanyaHapus) return setState(() => tanyaHapus = true);
            await Karyaku.hapus(l.first);
            if (context.mounted) Navigator.pop(context);
          },
          style: TextButton.styleFrom(foregroundColor: Warna.merah, minimumSize: const Size.fromHeight(50)),
          child: Text(tanyaHapus ? 'Ketuk sekali lagi untuk menghapus' : 'Hapus karya ini'),
        ),
    ]);
  }
}

// ---------- rak dan layar ----------
/// Daftar karya yang ikut berubah saat ada karya baru atau dihapus.
class _Karyanya extends StatefulWidget {
  const _Karyanya(this.isi);
  final Widget Function(BuildContext, List<Karya>) isi;

  @override
  State<_Karyanya> createState() => _KaryanyaState();
}

class _KaryanyaState extends State<_Karyanya> {
  List<Karya>? l;

  @override
  void initState() {
    super.initState();
    Karyaku.berubah.addListener(_muat);
    _muat();
  }

  @override
  void dispose() {
    Karyaku.berubah.removeListener(_muat);
    super.dispose();
  }

  Future<void> _muat() async {
    final x = await Karyaku.semua();
    if (mounted) setState(() => l = [...x]);
  }

  @override
  Widget build(BuildContext context) => l == null ? const SizedBox.shrink() : widget.isi(context, l!);
}

Widget _keping(Karya k, int i, VoidCallback ketuk, {bool pilih = false}) => Transform.rotate(
      angle: const [-.025, .02, -.012, .028][i % 4],
      child: TekanKuis(
        key: Key('karya-${k.id}'),
        label: k.j,
        ketuk: ketuk,
        child: Container(
          padding: const EdgeInsets.fromLTRB(7, 7, 7, 18),
          foregroundDecoration: pilih ? BoxDecoration(border: Border.all(color: kuningTua, width: 5), borderRadius: BorderRadius.circular(4)) : null,
          decoration: BoxDecoration(color: const Color(0xFFFFFFFF), borderRadius: BorderRadius.circular(4), boxShadow: const [BoxShadow(color: Color(0x33141E28), blurRadius: 10, offset: Offset(0, 5))]),
          child: AspectRatio(aspectRatio: 1, child: Image.memory(k.g, fit: BoxFit.cover, alignment: Alignment.topCenter, cacheWidth: 420, gaplessPlayback: true)),
        ),
      ),
    );

/// Potongan di ruang Gambar dan tulis: muncul setelah ada karya.
class RakKarya extends StatelessWidget {
  const RakKarya({super.key});

  @override
  Widget build(BuildContext context) => _Karyanya((context, l) {
        if (l.isEmpty) return const SizedBox.shrink();
        void ke() {
          SuaraKuis.bunyi('pilih');
          buka<void>(context, const LayarKarya());
        }

        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            const Expanded(child: Text('Karyaku', style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800))),
            TextButton(key: const Key('karya-semua'), onPressed: ke, child: const Text('Lihat semua')),
          ]),
          SizedBox(
            height: 168,
            child: ListView.separated(scrollDirection: Axis.horizontal, physics: const FisikaPas(140), clipBehavior: Clip.none, padding: const EdgeInsets.fromLTRB(4, 8, 4, 16), itemCount: l.length.clamp(0, 8), separatorBuilder: (_, __) => const SizedBox(width: 14), itemBuilder: (_, i) => SizedBox(width: 126, child: _keping(l[i], i, ke))),
          ),
        ]);
      });
}

class LayarKarya extends StatefulWidget {
  const LayarKarya({super.key});

  @override
  State<LayarKarya> createState() => _LayarKaryaState();
}

class _LayarKaryaState extends State<LayarKarya> {
  Set<String>? pilih;

  @override
  Widget build(BuildContext context) => _Karyanya((context, l) {
        final p = pilih;
        return RangkaKuis(
          judul: 'Karyaku',
          warna: _warnaKarya,
          lagu: 'rumah',
          atas: Text(p != null ? 'Pilih karya yang masuk ke buku.' : 'Semua gambar dan tulisanmu, tersimpan di HP ini.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w600)),
          isi: [
            if (l.isEmpty) ...[
              ketGi('Belum ada karya. Gambar, warnai, atau tulis sesuatu, lalu tekan Selesai.'),
              TombolKuis('Mulai berkarya', ketuk: () => Navigator.pop(context)),
            ] else ...[
              if (p == null)
                TombolKuis('Jadikan buku PDF', key: const Key('karya-buku'), ikon: Icons.menu_book_rounded, ketuk: () {
                  SuaraKuis.bunyi('pilih');
                  setState(() => pilih = {for (final k in l.take(20)) k.id});
                })
              else ...[
                TombolKuis('Buat dari ${p.length} karya', key: const Key('karya-buat'), ketuk: p.isEmpty ? null : () {
                  SuaraKuis.bunyi('pilih');
                  bukaLembarKarya(context, [for (final k in l.reversed) if (p.contains(k.id)) k], buku: true);
                }),
                TextButton(onPressed: () => setState(() => pilih = null), child: const Text('Batal')),
              ],
              const SizedBox(height: 16),
              for (var i = 0; i < l.length; i += 2)
                Padding(
                  padding: const EdgeInsets.only(bottom: 18),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, spacing: 16, children: [
                    for (var j = i; j < i + 2; j++)
                      Expanded(
                        child: j >= l.length
                            ? const SizedBox.shrink()
                            : _keping(l[j], j, () {
                                SuaraKuis.bunyi('ketuk');
                                if (p == null) {
                                  bukaLembarKarya(context, [l[j]], bisaHapus: true);
                                } else {
                                  setState(() => p.contains(l[j].id) ? p.remove(l[j].id) : p.add(l[j].id));
                                }
                              }, pilih: p?.contains(l[j].id) ?? false),
                      ),
                  ]),
                ),
            ],
          ],
        );
      });
}
