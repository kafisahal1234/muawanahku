// Halaman "Cara nilai dihitung" (src/cara_nilai.js). Teksnya sama persis dengan web: lib/cara_nilai_web.dart dibuat dari src/aturan_nilai.js.
import 'cara_nilai_web.dart';
import 'data.dart';
import 'gaya.dart';
import 'lembar_rincian.dart';
import 'material.dart';
import 'tema.dart';

const _pimpinan = {'admin', 'yayasan', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'};

/// Bagian untuk akun ini, yang paling sesuai lebih dulu.
List<String> bagianUntuk(Pengguna? u) {
  if (u?.wali ?? false) return const ['wali'];
  final r = u?.peran ?? const [];
  return [if (r.any(_pimpinan.contains)) 'pimpinan', for (final x in const ['guru_tahfidz', 'guru_mapel', 'musyrif', 'wadir_kesantrian']) if (r.contains(x)) x];
}

/// Tautan ke halaman ini. [tutup] = menutup lembar yang sedang terbuka lebih dulu.
class TombolCaraNilai extends StatelessWidget {
  const TombolCaraNilai({super.key, this.tutup = false});
  final bool tutup;
  @override
  Widget build(BuildContext context) => Align(
        alignment: Alignment.centerLeft,
        child: TextButton(
          style: TextButton.styleFrom(padding: EdgeInsets.zero),
          onPressed: () {
            final nav = Navigator.of(context);
            if (tutup) nav.pop();
            nav.push(MaterialPageRoute<void>(builder: (_) => const LayarCaraNilai()));
          },
          child: const Row(mainAxisSize: MainAxisSize.min, children: [Flexible(child: Text('Cara nilai dihitung')), Icon(Icons.chevron_right, size: 18)]),
        ),
      );
}

class LayarCaraNilai extends StatefulWidget {
  const LayarCaraNilai({super.key});
  @override
  State<LayarCaraNilai> createState() => _LayarCaraNilaiState();
}

class _LayarCaraNilaiState extends State<LayarCaraNilai> {
  String terbuka = '';

  Widget _butir((String, List<String>, String?) x, {bool garis = true}) => Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: garis ? const BoxDecoration(border: Border(top: BorderSide(color: Warna.garisTipis))) : null,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(x.$1, style: const TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w700)),
          for (final t in x.$2) Padding(padding: const EdgeInsets.only(top: 4), child: Text(t, style: const TextStyle(fontSize: 14.5, height: 1.5))),
          if (x.$3 case final c?)
            Container(
              margin: const EdgeInsets.only(top: 10),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(color: const Wl(0xFFEEF6F1), borderRadius: BorderRadius.circular(12)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Contoh', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Wt(0xFF0B6B43))),
                Text(c, style: const TextStyle(fontSize: 14.5, height: 1.5)),
              ]),
            ),
        ]),
      );

  Widget _bagian(String k, bool wali) {
    final (t, l) = bagianCara[k]!;
    return Kartu(key: Key('cara-$k'), judul: wali ? null : t, anak: [for (final (i, x) in l.indexed) _butir(x, garis: i > 0)]);
  }

  @override
  Widget build(BuildContext context) {
    final u = Data.aktif, wali = u?.wali ?? false, punya = bagianUntuk(u), lain = wali ? const <String>[] : [for (final k in bagianCara.keys) if (!punya.contains(k)) k];
    return Scaffold(
      body: Column(children: [
        Kepala(judul: 'Cara nilai dihitung', sub: wali ? 'Penjelasan singkat untuk orang tua' : "Kehadiran, Mutaba'ah, dan nilai mapel", bantuan: 'caraNilai'),
        Expanded(
          child: ListView(key: const Key('cara-nilai'), padding: EdgeInsets.fromLTRB(12, 14, 12, 12 + ruangBawah(context)), children: [
            Kartu(anak: [
              for (final t in pembukaCara[wali]!) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(t, style: const TextStyle(fontSize: 15, height: 1.5))),
              for (final (i, (t, v, w)) in daftarNilaiCara.indexed) BarisTitik(t, v, warna: w, tebal: RegExp(r'^\d').hasMatch(v), garis: i > 0),
              _butir(umumCara[wali]!),
            ]),
            for (final k in punya) _bagian(k, wali),
            if (lain.isNotEmpty) ...[
              const Padding(padding: EdgeInsets.fromLTRB(4, 8, 4, 8), child: Text('Bagian lain', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
              for (final k in lain) ...[
                Semantics(
                  expanded: terbuka == k,
                  child: Kartu(anak: [
                    InkWell(
                      key: Key('buka-$k'),
                      onTap: () => setState(() => terbuka = terbuka == k ? '' : k),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 52),
                        child: Row(children: [
                          Expanded(child: Text(bagianCara[k]!.$1, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
                          Icon(terbuka == k ? Icons.expand_less : Icons.expand_more, size: 20, color: Warna.redup),
                        ]),
                      ),
                    ),
                  ]),
                ),
                if (terbuka == k) _bagian(k, wali),
              ],
            ],
            Padding(padding: const EdgeInsets.fromLTRB(4, 4, 4, 0), child: Text(penutupCara[wali]!, style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup))),
          ]),
        ),
      ]),
    );
  }
}
