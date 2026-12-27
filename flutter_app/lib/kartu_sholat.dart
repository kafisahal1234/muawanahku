// Kotak sholat Beranda. Ukuran dan warnanya disalin dari gaya web (.ks.ks3) — jangan diubah tanpa permintaan Kafi.
import 'dart:async';

import 'package:flutter/material.dart';

import 'data.dart';
import 'waktu.dart';

const _abu = Color(0xFF566B60);

class KartuSholat extends StatefulWidget {
  const KartuSholat({super.key, required this.buka});
  final VoidCallback buka;

  @override
  State<KartuSholat> createState() => _KartuSholatState();
}

class _KartuSholatState extends State<KartuSholat> {
  Timer? jam;

  @override
  void initState() {
    super.initState();
    jam = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    jam?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final n = Data.sekarangJalan();
    final s = statusSholat(n);
    const kecil = TextStyle(fontSize: 12.5, color: _abu, fontWeight: FontWeight.w600);
    return Semantics(
      button: true,
      label: 'Sholat berikutnya ${s.nama} pukul ${s.jam}. Buka jadwal sholat',
      child: Container(
        decoration: const BoxDecoration(
          borderRadius: BorderRadius.all(Radius.circular(24)),
          boxShadow: [BoxShadow(color: Color(0x40084A2A), blurRadius: 24, offset: Offset(0, 12), spreadRadius: -12)],
        ),
        child: Material(
          color: Colors.transparent,
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: const Color(0xBFE2A93B), width: 3),
              color: Colors.white,
              gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF4FAF6)]),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(24),
              onTap: widget.buka,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(15, 11, 15, 10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
                    Text(fmtMasehi(n), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Color(0xFF14261C))),
                    Text(fmtHijriah(n), style: kecil),
                  ]),
                  const SizedBox(height: 6),
                  const _Garis(),
                  const SizedBox(height: 6),
                  Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Menuju ${s.nama}${s.besok ? ' · besok' : ''} · Metro', maxLines: 1, overflow: TextOverflow.ellipsis, style: kecil),
                        Text.rich(TextSpan(children: [
                          TextSpan(text: s.jam, style: const TextStyle(fontSize: 32, height: 1.1, fontWeight: FontWeight.w700, letterSpacing: -0.6, color: Color(0xFF0A4F33), fontFeatures: [FontFeature.tabularFigures()])),
                          const TextSpan(text: '  WIB', style: kecil),
                        ])),
                      ]),
                    ),
                    Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      const Text('lagi', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: _abu)),
                      Text(sisaTeks(s.sisa), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Color(0xFFB7791F), fontFeatures: [FontFeature.tabularFigures()])),
                      const SizedBox(height: 4),
                    ]),
                  ]),
                  const SizedBox(height: 7),
                  _Jejak(s.jalan),
                  const SizedBox(height: 7),
                  Wrap(alignment: WrapAlignment.spaceBetween, spacing: 10, children: [
                    Text('${s.sebelum} ${s.jamSebelum}', style: kecil),
                    const Text('Jadwal lengkap ›', style: TextStyle(fontSize: 12.5, color: Color(0xFF0B6B43), fontWeight: FontWeight.w700)),
                  ]),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

String sisaTeks(Duration d) {
  String d2(int x) => x.toString().padLeft(2, '0');
  return '−${d2(d.inHours)}:${d2(d.inMinutes % 60)}:${d2(d.inSeconds % 60)}';
}

class _Garis extends StatelessWidget {
  const _Garis();
  @override
  Widget build(BuildContext context) => const SizedBox(
        height: 1,
        child: DecoratedBox(
          decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x00DCE8E1), Color(0xFFDCE8E1), Color(0xFFDCE8E1), Color(0x00DCE8E1)], stops: [0, .15, .85, 1])),
        ),
      );
}

class _Jejak extends StatelessWidget {
  const _Jejak(this.nilai);
  final double nilai;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          height: 6,
          decoration: BoxDecoration(color: const Color(0xFFE3EEE7), borderRadius: BorderRadius.circular(6)),
          alignment: Alignment.centerLeft,
          child: FractionallySizedBox(
            widthFactor: nilai,
            heightFactor: 1,
            child: const DecoratedBox(
              decoration: BoxDecoration(borderRadius: BorderRadius.all(Radius.circular(6)), gradient: LinearGradient(colors: [Color(0xFF0E8A55), Color(0xFFF2C14E)])),
            ),
          ),
        ),
      );
}

/// Lembar "Jadwal sholat" hari ini.
Future<void> bukaJadwalSholat(BuildContext context) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (context) {
        final n = Data.sekarangJalan();
        final s = statusSholat(n);
        final j = jadwalSholat(n);
        final menitKini = n.hour * 60 + n.minute;
        final jam = s.sisa.inHours, menit = s.sisa.inMinutes % 60;
        return SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const Text('Jadwal sholat', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              Text('Metro, Lampung · ${fmtMasehi(n)}', style: const TextStyle(fontSize: 13.5, color: _abu)),
              const SizedBox(height: 8),
              for (var i = 0; i < wajib.length; i++)
                Builder(builder: (context) {
                  final nx = !s.besok && wajib[i] == s.nama;
                  final warna = nx ? const Color(0xFF8F5F00) : (j[i] <= menitKini ? _abu : const Color(0xFF16261D));
                  final gaya = TextStyle(fontSize: 17, color: warna, fontWeight: nx ? FontWeight.w700 : FontWeight.w500, fontFeatures: const [FontFeature.tabularFigures()]);
                  return Container(
                    constraints: const BoxConstraints(minHeight: 52),
                    decoration: const BoxDecoration(border: Border(top: BorderSide(color: Color(0xFFE3EAE5)))),
                    child: Row(children: [
                      Expanded(child: Text(nx ? '${wajib[i]}, ${jam > 0 ? '$jam jam ' : ''}$menit menit lagi' : wajib[i], style: gaya)),
                      Text(jamTeks(j[i]), style: gaya),
                    ]),
                  );
                }),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => Navigator.of(context).pop(),
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFFE5F5EC), foregroundColor: const Color(0xFF0B5D3B), minimumSize: const Size.fromHeight(50)),
                child: const Text('Tutup', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ]),
          ),
        );
      },
    );
