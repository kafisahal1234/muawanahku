// Panduan warna tajwid dan tanda waqaf, dengan contoh ayat dari mushaf dan suara qori.
import 'package:flutter/material.dart';

import 'bagian.dart';
import 'layar_quran.dart';
import 'murottal.dart';
import 'panduan_tajwid.dart';
import 'quran.dart';
import 'suara_kecil.dart';

Color warnaHukum(String k) => switch (k) {
      'gn' => const Color(0xFFC736B8),
      'ik' || 'mj' || 'md' || 'wl' => const Color(0xFF3C8E1C),
      'iq' => const Color(0xFF5A68E0),
      'ib' => const Color(0xFF70777E),
      'ql' || 'wb' => const Color(0xFF2F6BE6),
      'mw' => const Color(0xFF07849A),
      'ml' || 'wm' => const Color(0xFFD33A2C),
      _ => const Color(0xFF1E4A3C),
    };

/// Memutar contoh satu ayat dengan suara qori pilihan.
Future<void> putarContohAyat(BuildContext context, int s, int a) async {
  final f = SuaraHp.berkas(qoriKini.id, nomorAyat(s, a));
  final jadi = f != null ? await SuaraKecil.putarBerkas(f) : await SuaraKecil.putar(alamatSuara(qoriKini, s, a));
  if (!jadi && context.mounted) pesan(context, 'Suara contoh butuh internet.');
}

class LayarPanduanTajwid extends StatefulWidget {
  const LayarPanduanTajwid({super.key});
  @override
  State<LayarPanduanTajwid> createState() => _LayarPanduanTajwidState();
}

class _LayarPanduanTajwidState extends State<LayarPanduanTajwid> {
  String tab = 'dasar';

  @override
  void dispose() {
    SuaraKecil.henti();
    super.dispose();
  }

  List<InlineSpan> _teks(ContohTajwid c, WarnaQuran w) {
    if (c.tanda.isNotEmpty) {
      final p = Quran.teks(c.s, c.a).split(c.tanda);
      return [
        for (final (i, x) in p.indexed) ...[
          TextSpan(text: x),
          if (i < p.length - 1) TextSpan(text: c.tanda, style: const TextStyle(color: Color(0xFFD33A2C))),
        ],
      ];
    }
    final t = Quran.tajwid(c.s, c.a);
    return [
      for (final k in t.sublist(c.dari, c.sampai == 0 ? t.length : c.sampai)) ...[
        for (final x in k) TextSpan(text: x.t, style: x.k.isEmpty ? null : TextStyle(color: w.tajwid(x.k))),
        const TextSpan(text: ' '),
      ],
    ];
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Panduan Tajwid',
        isi: (context, w) => Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
            child: SegmentedButton<String>(
              showSelectedIcon: false,
              expandedInsets: EdgeInsets.zero,
              segments: const [ButtonSegment(value: 'dasar', label: Text('Dasar')), ButtonSegment(value: 'mad', label: Text('Mad')), ButtonSegment(value: 'waqaf', label: Text('Waqaf'))],
              selected: {tab},
              onSelectionChanged: (v) => setState(() => tab = v.first),
            ),
          ),
          Expanded(
            child: ListView(key: ValueKey(tab), padding: const EdgeInsets.fromLTRB(16, 4, 16, 32), children: [
              if (tab != 'waqaf') Padding(padding: const EdgeInsets.only(bottom: 10), child: Text('Nyalakan warna tajwid di Pengaturan Al-Qur\'an agar warna ini tampil di mushaf.', style: TextStyle(fontSize: 13.5, color: w.redup))),
              for (final h in panduanTajwid[tab]!)
                Container(
                  margin: const EdgeInsets.only(bottom: 14),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(18)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                      decoration: BoxDecoration(color: warnaHukum(h.warna), borderRadius: BorderRadius.circular(20)),
                      child: Text(h.judul, style: const TextStyle(color: Colors.white, fontSize: 14.5, fontWeight: FontWeight.w700)),
                    ),
                    const SizedBox(height: 8),
                    for (final p in h.isi) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(p, style: const TextStyle(fontSize: 14.5, height: 1.5))),
                    for (final c in h.contoh)
                      Row(children: [
                        IconButton(tooltip: 'Dengarkan ${namaSurah(c.s)} ayat ${c.a}', onPressed: () => putarContohAyat(context, c.s, c.a), icon: const Icon(Icons.volume_up_outlined, color: WarnaQuran.tombol)),
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                            Text.rich(TextSpan(children: _teks(c, w)), textDirection: TextDirection.rtl, textAlign: TextAlign.right, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: 24, height: 1.9, color: w.tinta)),
                            Text('${namaSurah(c.s)} : ${c.a}', style: TextStyle(fontSize: 12.5, color: w.redup)),
                          ]),
                        ),
                      ]),
                  ]),
                ),
              Text('Warna tajwid dihitung otomatis dari teks Mushaf Standar Indonesia untuk hukum-hukum dasar. Untuk belajar tajwid lengkap, tetap talaqqi dengan ustadz.', style: TextStyle(fontSize: 13, height: 1.5, color: w.redup)),
            ]),
          ),
        ]),
      );
}
