// Lembar "dari mana angka ini?" yang terbuka saat nilai kehadiran atau Mutaba'ah diketuk (RincianHost di src/rincian_nilai.js).
// Isinya dihitung lib/asal_nilai.dart.
import 'ai_alat.dart' show yayasanSaja;
import 'alat_layar.dart';
import 'asal_nilai.dart';
import 'data.dart';
import 'evaluasi.dart' show mapelNama;
import 'layar_cara_nilai.dart';
import 'material.dart';
import 'tema.dart';

const warnaTitik = {'hijau': Color(0xFF0B7A47), 'ungu': Color(0xFF6B4FC0), 'emas': Color(0xFFD79A1E), 'biru': Color(0xFF2A6FDB), 'merah': Color(0xFFC0352A)};

/// Wali hanya melihat rincian ananda sendiri.
/// [lagi] = nilai lain yang tampil di lembar yang sama (kehadiran halaqah lalu kelas).
void bukaRincian(BuildContext context, AsalNilai x, [List<AsalNilai> lagi = const []]) {
  final u = Data.aktif;
  if (u == null || (u.wali && 'w_${x.sid}' != u.id)) return;
  final mp = x.j == 'kelas' && x.mapel is String ? ' ${mapelNama('${x.mapel}')}' : '';
  Object? pilih;
  lembar<void>(context, lagi.isEmpty ? '${judulAsal[x.j]}$mp' : 'Kehadiran', (c, set) => [
        if (!u.wali && (x.sid ?? pilih) != null) ...[
          if (pilih != null)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(key: const Key('rincian-semua'), style: TextButton.styleFrom(padding: EdgeInsets.zero), onPressed: () => set(() => pilih = null), icon: const Icon(Icons.arrow_back, size: 17), label: const Text('Semua santri')),
            ),
          Text('${L.santri(x.sid ?? pilih)?['nama'] ?? ''}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
        ],
        if ((x.sid ?? pilih) case final sid?)
          for (final y in [x, ...lagi]) ...[if (lagi.isNotEmpty) _judul(judulAsal[y.j]!), _Satu(key: ValueKey('rincian-${y.j}-$sid'), x: y.untuk(sid))]
        else _Banyak(x: x, pilih: yayasanSaja ? null : (s) => set(() => pilih = s)),
        const TombolCaraNilai(key: Key('rincian-cara'), tutup: true),
      ]);
}

class _Angka extends StatelessWidget {
  const _Angka(this.t, this.label);
  final String t, label;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Wrap(crossAxisAlignment: WrapCrossAlignment.end, spacing: 10, children: [
          Text(t, style: TextStyle(fontSize: t.length > 8 ? 21 : 28, height: 1.25, fontWeight: FontWeight.w800, color: Warna.tinta, fontFeatures: const [FontFeature.tabularFigures()])),
          Padding(padding: const EdgeInsets.only(bottom: 4), child: Text(label, style: const TextStyle(fontSize: 13.5, color: Warna.redup))),
        ]),
      );
}

/// Tanda kecil bahwa sebuah angka bisa diketuk untuk melihat isinya.
class TandaAsal extends StatelessWidget {
  const TandaAsal({super.key, this.ukuran = 15});
  final double ukuran;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(left: 4, top: 4), child: Icon(Icons.info_outline, size: ukuran, color: Warna.redup, semanticLabel: 'lihat asal angkanya'));
}

/// Titik warna, nama, keterangan kecil, lalu angkanya di kanan.
class BarisTitik extends StatelessWidget {
  const BarisTitik(this.nama, this.nilai, {super.key, this.ket = '', this.warna = 'mut', this.tebal = true, this.garis = true});
  final String nama, nilai, ket, warna;
  final bool tebal, garis;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: garis ? const BoxDecoration(border: Border(top: BorderSide(color: Warna.garisTipis))) : null,
        child: Row(children: [
          Container(width: 10, height: 10, decoration: BoxDecoration(shape: BoxShape.circle, color: warnaTitik[warna] ?? const Color(0xFFA9B7AF))),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nama, style: const TextStyle(fontSize: 15, height: 1.3)),
              if (ket.isNotEmpty) Text(ket, style: const TextStyle(fontSize: 13, color: Warna.redup)),
            ]),
          ),
          const SizedBox(width: 10),
          ConstrainedBox(
            constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .4),
            child: Text(nilai, textAlign: TextAlign.right, style: TextStyle(fontSize: tebal ? 15 : 14, color: tebal ? Warna.tinta : Warna.redup, fontWeight: tebal ? FontWeight.w700 : FontWeight.w500, fontFeatures: const [FontFeature.tabularFigures()])),
          ),
        ]),
      );
}

Widget _cara(String t) => Padding(padding: const EdgeInsets.only(top: 8), child: Text(t, style: const TextStyle(fontSize: 14, height: 1.5)));
Widget _judul(String t) => Padding(padding: const EdgeInsets.only(top: 16, bottom: 4), child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)));

class _Satu extends StatefulWidget {
  const _Satu({super.key, required this.x});
  final AsalNilai x;
  @override
  State<_Satu> createState() => _SatuState();
}

class _SatuState extends State<_Satu> {
  late final o = isiAsal(widget.x);
  final semua = <String>{};
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _Angka(o.nilai == null ? 'Belum ada nilai' : '${o.nilai}%', widget.x.rg.label),
        for (final (i, (t, n, k, w)) in o.baris.indexed) BarisTitik(t, n, ket: k, warna: w, garis: i > 0),
        for (final t in o.cara) _cara(t),
        for (final (t, l) in o.butir)
          if (l.isNotEmpty) ...[
            _judul(t),
            for (final (n, v) in semua.contains(t) ? l : l.take(4))
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(children: [
                  Expanded(child: Text(n, style: const TextStyle(fontSize: 14, height: 1.35))),
                  const SizedBox(width: 10),
                  Text('$v%', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                ]),
              ),
            if (l.length > 4)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton(style: TextButton.styleFrom(padding: EdgeInsets.zero), onPressed: () => setState(() => semua.remove(t) ? null : semua.add(t)), child: Text(semua.contains(t) ? 'Ringkas' : 'Lihat semua (${l.length})')),
              ),
          ],
        const SizedBox(height: 8),
      ]);
}

class _Banyak extends StatefulWidget {
  const _Banyak({required this.x, required this.pilih});
  final AsalNilai x;
  final ValueChanged<Object?>? pilih; // null = Yayasan: jumlah saja, tanpa nama santri
  @override
  State<_Banyak> createState() => _BanyakState();
}

class _BanyakState extends State<_Banyak> {
  late final o = isiKelompok(widget.x);
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _Angka(o.angka, widget.x.rg.label),
        for (final (i, (t, n, k, w)) in o.baris.indexed) BarisTitik(t, n, ket: k, warna: w, garis: i > 0),
        for (final t in o.cara) _cara(t),
        if (widget.pilih != null && o.santri.isNotEmpty) ...[
          _judul('Per santri'),
          for (final s in o.santri)
            InkWell(
              key: Key('rincian-${s.sid}'),
              onTap: () => widget.pilih!(s.sid),
              child: Container(
                constraints: const BoxConstraints(minHeight: 52),
                padding: const EdgeInsets.symmetric(vertical: 8),
                decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(s.nama, style: const TextStyle(fontSize: 15, height: 1.3)),
                      if (s.ket.isNotEmpty) Text(s.ket, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                    ]),
                  ),
                  const SizedBox(width: 10),
                  Text('${s.nilai}%', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                  const Icon(Icons.chevron_right, size: 18, color: Warna.redup),
                ]),
              ),
            ),
        ],
        const SizedBox(height: 8),
      ]);
}
