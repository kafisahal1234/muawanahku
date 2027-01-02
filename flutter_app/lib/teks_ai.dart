// Tulisan Asisten AI: Markdown ringan (judul, tebal, miring, butir, nomor, tabel, garis) menjadi tampilan, PDF, atau teks polos (TeksAI di src/s_ai.js).
import 'material.dart';
import 'tema.dart';

typedef BlokAi = ({String jenis, String teks, String tanda, bool dalam, List<List<String>> tabel});

BlokAi _b(String jenis, String teks, {String tanda = '', bool dalam = false, List<List<String>> tabel = const []}) => (jenis: jenis, teks: teks, tanda: tanda, dalam: dalam, tabel: tabel);
bool _tabel(String l) => l.length > 1 && l.startsWith('|') && l.endsWith('|');

List<BlokAi> blokAi(String t) {
  final baris = t.replaceAll('\r', '').split('\n'), h = <BlokAi>[];
  for (var i = 0; i < baris.length; i++) {
    final asli = baris[i], l = asli.trim(), dalam = asli.startsWith('  ');
    if (l.isEmpty || l.startsWith('```')) continue;
    if (_tabel(l)) {
      final r = <List<String>>[];
      for (; i < baris.length && _tabel(baris[i].trim()); i++) {
        final x = baris[i].trim();
        if (!RegExp(r'^\|[\s:|-]+\|$').hasMatch(x)) r.add([for (final c in x.substring(1, x.length - 1).split('|')) c.trim()]);
      }
      i--;
      if (r.isEmpty) continue;
      final n = r.first.length; // baris yang kolomnya kurang atau lebih tetap rata
      h.add(_b('tabel', '', tabel: [for (final x in r) [for (var k = 0; k < n; k++) k < x.length ? x[k] : '']]));
    } else if (RegExp(r'^#{1,6}\s+').firstMatch(l) case final m?) {
      h.add(_b('judul', l.substring(m.end).replaceAll('**', '')));
    } else if (RegExp(r'^(-{3,}|\*{3,})$').hasMatch(l)) {
      h.add(_b('garis', ''));
    } else if (RegExp(r'^[-•*]\s+').firstMatch(l) case final m?) {
      h.add(_b('butir', l.substring(m.end), dalam: dalam));
    } else if (RegExp(r'^(\d+)[.)]\s+').firstMatch(l) case final m?) {
      h.add(_b('nomor', l.substring(m.end), tanda: '${m[1]}.', dalam: dalam));
    } else {
      h.add(_b('teks', l));
    }
  }
  return h;
}

/// Penggal satu baris: (teks, tebal, miring).
List<(String, bool, bool)> penggalAi(String s) {
  final h = <(String, bool, bool)>[], re = RegExp(r'\*\*([^*]+)\*\*|`([^`]+)`|(?<![\w*])[*_]([^*_\s](?:[^*_]*[^*_\s])?)[*_](?![\w*])');
  var a = 0;
  for (final m in re.allMatches(s)) {
    if (m.start > a) h.add((s.substring(a, m.start), false, false));
    h.add((m[1] ?? m[2] ?? m[3]!, m[1] != null, m[3] != null));
    a = m.end;
  }
  if (a < s.length) h.add((s.substring(a), false, false));
  return h;
}

String polosAi(String s) => [for (final x in penggalAi(s)) x.$1].join();

/// Untuk Salin dan Bagikan, tanpa tanda Markdown.
String teksPolosAi(String t) => [
      for (final b in blokAi(t))
        switch (b.jenis) {
          'tabel' => [for (final r in b.tabel) [for (final x in r) polosAi(x)].join(' · ')].join('\n'),
          'garis' => '',
          'butir' => '${b.dalam ? '  ' : ''}• ${polosAi(b.teks)}',
          'nomor' => '${b.dalam ? '  ' : ''}${b.tanda} ${polosAi(b.teks)}',
          _ => polosAi(b.teks),
        }
    ].join('\n').trim();

class TeksAi extends StatelessWidget {
  const TeksAi(this.teks, {super.key});
  final String teks;

  static const _g = TextStyle(fontSize: 15, height: 1.55, color: Warna.tinta);

  Widget _baris(String t, [TextStyle g = _g]) => Text.rich(TextSpan(style: g, children: [
        for (final (x, tebal, miring) in penggalAi(t)) TextSpan(text: x, style: tebal || miring ? TextStyle(fontWeight: tebal ? FontWeight.w700 : null, fontStyle: miring ? FontStyle.italic : null) : null),
      ]));

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final b in blokAi(teks))
          switch (b.jenis) {
            'tabel' => Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Table(
                    defaultColumnWidth: const _Kolom(),
                    border: TableBorder.all(color: Warna.garisTipis, borderRadius: BorderRadius.circular(10)),
                    children: [
                      for (final (i, r) in b.tabel.indexed)
                        TableRow(
                          decoration: i == 0 ? const BoxDecoration(color: Wl(0xFFE7F2EC)) : null,
                          children: [for (final x in r) Padding(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8), child: _baris(x, _g.copyWith(fontSize: 13.5, height: 1.4, fontWeight: i == 0 ? FontWeight.w700 : null)))],
                        ),
                    ],
                  ),
                ),
              ),
            'garis' => const Divider(height: 20),
            'judul' => Padding(padding: const EdgeInsets.only(top: 8, bottom: 4), child: _baris(b.teks, _g.copyWith(fontSize: 16.5, height: 1.35, fontWeight: FontWeight.w700))),
            'butir' || 'nomor' => Padding(
                padding: EdgeInsets.only(left: b.dalam ? 18 : 0, bottom: 5),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  ConstrainedBox(constraints: const BoxConstraints(minWidth: 20), child: Text(b.jenis == 'butir' ? '•' : '${b.tanda} ', style: _g.copyWith(fontWeight: FontWeight.w700, color: Warna.hijau))),
                  Expanded(child: _baris(b.teks)),
                ]),
              ),
            _ => Padding(padding: const EdgeInsets.only(bottom: 8), child: _baris(b.teks)),
          },
      ]);
}

/// Selebar isinya, tetapi tulisan panjang turun ke baris berikutnya.
class _Kolom extends IntrinsicColumnWidth {
  const _Kolom();
  @override
  double maxIntrinsicWidth(Iterable<RenderBox> cells, double containerWidth) => super.maxIntrinsicWidth(cells, containerWidth).clamp(0, 220);
}
