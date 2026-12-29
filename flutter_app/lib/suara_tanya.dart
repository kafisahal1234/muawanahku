// Bertanya dengan suara: ucapan tampil saat itu juga, diperiksa dulu, baru ditanyakan (src/suara_tanya.js).
import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_to_text.dart';

const _papan = 'Anda juga bisa memakai tombol mic di papan ketik HP: ketuk kolom pertanyaan, lalu tekan gambar mic di papan ketik.';
const _sebab = {
  'tanpa-mesin': ('Mic belum didukung di sini', _papan),
  'izin': ('Mic belum diizinkan', 'Buka pengaturan HP, izinkan Mikrofon untuk MuawanahQu, lalu coba lagi. $_papan'),
  'internet': ('Butuh internet', 'Mengubah suara menjadi tulisan memerlukan internet. Periksa sinyal lalu coba lagi.'),
  'diam': ('Belum terdengar', 'Dekatkan HP, lalu ucapkan pertanyaannya dengan jelas.'),
};

/// Galat dari HP → salah satu sebab di atas.
String sebabSuara(String galat) => galat.contains('permission') ? 'izin' : galat.contains('network') || galat.contains('server') ? 'internet' : 'diam';

String rapiUcapan(String t) {
  final x = t.replaceAll(RegExp(r'\s+'), ' ').trim();
  return x.isEmpty ? '' : x[0].toUpperCase() + x.substring(1);
}

/// Lembar mic. Hasilnya (teks, langsung): langsung = tanyakan sekarang; selain itu tulisannya masuk ke kolom pertanyaan untuk diubah.
Future<(String, bool)?> tanyaSuara(BuildContext context) =>
    showModalBottomSheet<(String, bool)>(context: context, isScrollControlled: true, useSafeArea: true, builder: (_) => const LembarSuara());

class LembarSuara extends StatefulWidget {
  const LembarSuara({super.key});
  @override
  State<LembarSuara> createState() => _LembarSuaraState();
}

class _LembarSuaraState extends State<LembarSuara> with SingleTickerProviderStateMixin {
  final mesin = SpeechToText();
  late final denyut = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
  String keadaan = 'dengar', teks = '', sebab = '';
  bool siap = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _mulai());
  }

  @override
  void dispose() {
    denyut.dispose();
    if (siap) mesin.cancel().catchError((Object _) {});
    super.dispose();
  }

  void _atur(VoidCallback f) {
    if (!mounted) return;
    setState(f);
    if (keadaan == 'dengar' && !MediaQuery.disableAnimationsOf(context)) {
      denyut.repeat();
    } else {
      denyut.stop();
    }
  }

  void _selesai() {
    if (keadaan != 'dengar') return;
    _atur(() {
      keadaan = teks.isEmpty ? 'galat' : 'selesai';
      if (teks.isEmpty && sebab.isEmpty) sebab = 'diam';
    });
  }

  Future<void> _mulai() async {
    _atur(() {
      keadaan = 'dengar';
      teks = sebab = '';
    });
    try {
      siap = siap ||
          await mesin.initialize(
            onStatus: (s) {
              if (s == 'done' || s == 'doneNoResult') _selesai();
            },
            onError: (e) {
              sebab = sebabSuara(e.errorMsg);
              _selesai();
            },
          );
      if (!mounted) return;
      if (!siap) {
        return _atur(() {
          keadaan = 'galat';
          sebab = sebab == 'izin' ? sebab : 'tanpa-mesin';
        });
      }
      await mesin.listen(onResult: (h) => _atur(() => teks = rapiUcapan(h.recognizedWords)), localeId: 'id_ID');
    } catch (e) {
      debugPrint('suara: $e');
      _atur(() {
        keadaan = 'galat';
        sebab = 'tanpa-mesin';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme, dengar = keadaan == 'dengar', galat = keadaan == 'galat' ? _sebab[sebab] : null, buntu = sebab == 'tanpa-mesin';
    const besar = TextStyle(fontSize: 21, height: 1.4, fontWeight: FontWeight.w700);
    final kecil = TextStyle(fontSize: 14.5, height: 1.5, color: skema.onSurfaceVariant);
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        const Text('Tanya dengan suara', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
        const SizedBox(height: 18),
        Semantics(
          liveRegion: true,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 110),
            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Text(galat?.$1 ?? (teks.isEmpty ? 'Ucapkan pertanyaan Anda' : teks), key: const Key('suara-teks'), textAlign: TextAlign.center, style: besar),
              if (galat != null || teks.isEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(galat?.$2 ?? 'Misalnya: apa saja yang membatalkan wudhu?', textAlign: TextAlign.center, style: kecil)),
            ]),
          ),
        ),
        if (!buntu) ...[
          const SizedBox(height: 14),
          SizedBox(
            width: 132,
            height: 132,
            child: AnimatedBuilder(
              animation: denyut,
              builder: (context, anak) => Stack(alignment: Alignment.center, children: [
                if (dengar)
                  for (final d in const [0.0, .5])
                    () {
                      final v = (denyut.value + d) % 1;
                      return Container(width: 78 + 54 * v, height: 78 + 54 * v, decoration: BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF0B6B43).withValues(alpha: .26 * (1 - v))));
                    }(),
                anak!,
              ]),
              child: Semantics(
                button: true,
                label: dengar ? 'Selesai bicara' : 'Bicara lagi',
                child: Material(
                  color: const Color(0xFF0B6B43),
                  shape: const CircleBorder(),
                  child: InkWell(
                    key: const Key('suara-mic'),
                    customBorder: const CircleBorder(),
                    onTap: dengar ? () => siap ? mesin.stop() : null : _mulai,
                    child: SizedBox(width: 78, height: 78, child: Icon(dengar ? Icons.stop_rounded : Icons.mic, size: 34, color: Colors.white)),
                  ),
                ),
              ),
            ),
          ),
          Text(dengar ? 'Mendengarkan. Ketuk bila sudah selesai.' : 'Ketuk untuk bicara lagi', style: kecil),
        ],
        if (keadaan == 'selesai')
          Padding(
            padding: const EdgeInsets.only(top: 20),
            child: Row(children: [
              Expanded(child: OutlinedButton(key: const Key('suara-ubah'), onPressed: () => Navigator.pop(context, (teks, false)), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Ubah tulisannya', textAlign: TextAlign.center))),
              const SizedBox(width: 10),
              Expanded(child: FilledButton(key: const Key('suara-tanya'), onPressed: () => Navigator.pop(context, (teks, true)), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Tanyakan'))),
            ]),
          )
        else if (galat != null)
          Padding(padding: const EdgeInsets.only(top: 20), child: FilledButton.tonal(key: const Key('suara-ketik'), onPressed: () => Navigator.pop(context, ('', false)), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Ketik saja'))),
      ]),
    );
  }
}
