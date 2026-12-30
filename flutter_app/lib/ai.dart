// Mesin Asisten AI (src/ai.js): Gemini lewat Firebase AI Logic, tanpa kunci rahasia di aplikasi. Mati sampai aplikasi didaftarkan
// (Pendaftaran.ai). Model yang penuh atau sudah dihentikan dilewati, jawabannya mengalir, dan AI boleh membaca data lewat ai_alat.dart.
import 'dart:async';
import 'dart:convert';
import 'dart:math' show max;

import 'package:firebase_ai/firebase_ai.dart';
import 'package:firebase_app_check/firebase_app_check.dart';
import 'package:flutter/foundation.dart';

import 'ai_alat.dart';
import 'catat.dart';
import 'data.dart';
import 'hp.dart';
import 'pendaftaran.dart';

const modelAi = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
const modelRingan = 'gemini-3.5-flash-lite', jatahAi = 15, _putaranMaks = 4;

typedef GiliranAi = ({bool saya, String teks});

class GagalAi implements Exception {
  GagalAi(this.pesan);
  final String pesan;
  @override
  String toString() => pesan;
}

/// Mode pikir: tingkat paling ringan yang diterima modelnya, supaya jawaban cepat mulai.
ThinkingConfig? pikirAi(String m) => switch (m) {
      'gemini-2.5-flash' => ThinkingConfig.withThinkingBudget(0),
      'gemini-3.7-flash' || 'gemini-3.8-flash' => ThinkingConfig.withThinkingLevel(ThinkingLevel.low), // menolak "minimal"
      _ => ThinkingConfig.withThinkingLevel(ThinkingLevel.minimal),
    };

/// Satu permintaan ke server. Diganti tiruan saat uji.
typedef AlirAi = Stream<GenerateContentResponse> Function(String model, String sistem, List<Content> isi, {required bool alat, required bool bolehAlat, ThinkingConfig? pikir});

abstract final class Ai {
  static bool get ada => Pendaftaran.ai && Data.aktif != null && !Data.aktif!.wali;

  @visibleForTesting
  static AlirAi? alirUji;
  static FirebaseAI? _ai;
  static Future<FirebaseAI>? _siap;
  static final _dingin = <String, DateTime>{}, _tolakPikir = <String>{};
  static String? _suka;

  static Future<FirebaseAI> _sambung() async {
    await FirebaseAppCheck.instance.activate(providerAndroid: const AndroidPlayIntegrityProvider(), providerApple: const AppleAppAttestWithDeviceCheckFallbackProvider());
    return _ai = FirebaseAI.googleAI();
  }

  /// Disiapkan saat layarnya dibuka, jadi pertanyaan pertama tidak menunggu.
  static Future<void> siapkan() async {
    if (!ada || alirUji != null || _ai != null) return;
    try {
      await (_siap ??= _sambung());
    } catch (e) {
      _siap = null;
      debugPrint('ai: $e');
    }
  }

  static Schema _skema(String k, String ket) => switch (k[0]) { '#' => Schema.number(description: ket), '?' => Schema.boolean(description: ket), _ => Schema.string(description: ket) };
  static String _polos(String k) => k.replaceFirst(RegExp(r'^[!#?]'), '');

  static List<Tool> _daftarAlat() => [
        Tool.functionDeclarations([
          for (final (nama, ket, _, isian) in alatSaya())
            FunctionDeclaration(nama, ket, parameters: {for (final e in isian.entries) _polos(e.key): _skema(e.key, e.value)}, optionalParameters: [for (final k in isian.keys) if (k[0] != '!') _polos(k)]),
        ])
      ];

  static Stream<GenerateContentResponse> _alir(String model, String sistem, List<Content> isi, {required bool alat, required bool bolehAlat, ThinkingConfig? pikir}) async* {
    await siapkan();
    final ai = _ai;
    if (ai == null) throw GagalAi('Asisten AI belum tersambung. Periksa internet lalu coba lagi.');
    UsageMetadata? pakai;
    await for (final r in ai
        .generativeModel(
          model: model, //
          systemInstruction: Content.system(sistem),
          generationConfig: GenerationConfig(temperature: .6, thinkingConfig: pikir),
          tools: alat ? _daftarAlat() : null,
          toolConfig: alat && !bolehAlat ? ToolConfig(functionCallingConfig: FunctionCallingConfig.none()) : null,
        )
        .generateContentStream(isi)) {
      pakai = r.usageMetadata ?? pakai;
      yield r;
    }
    if (pakai != null) {
      final masuk = pakai.promptTokenCount ?? 0;
      Catat.ai(model, masuk, max(0, (pakai.totalTokenCount ?? masuk) - masuk));
    }
  }

  // ---------- jatah harian ----------
  static int hariJatah([int? ms]) => ((ms ?? Data.sekarang().millisecondsSinceEpoch) + 25200000) ~/ 86400000;
  static String get _kunci => 'mk_ai_jatah_${Data.aktif?.id}';
  static int get terpakai => switch (Hp.peta(_kunci)) { {'t': final t, 'n': final num n} when t == hariJatah() => n.toInt(), _ => 0 };
  static int get sisa => (jatahAi - terpakai).clamp(0, jatahAi);
  static Future<void> _catat(int n) => Hp.tulis(_kunci, {'t': hariJatah(), 'n': n});

  /// Hitungan server dipakai bila lebih besar, jadi jatahnya tidak penuh lagi saat ganti HP.
  static Future<int> cekJatah() async {
    try {
      final n = angka((await Data.satu('aiJatah', '${Data.aktif!.id}_${hariJatah()}').timeout(const Duration(milliseconds: 1500)))?['n']);
      if (n != null && n > terpakai) await _catat(n.toInt());
    } catch (_) {}
    return sisa;
  }

  static Future<void> pakaiJatah() async {
    await _catat(terpakai + 1);
    Catat.tanya();
    final h = hariJatah();
    Data.tambahJatahAi('${Data.aktif!.id}_$h', h, jatahAi).catchError((Object e) => debugPrint('jatah ai: $e'));
  }

  // ---------- percakapan ----------
  static bool _penuh(Object e) => RegExp(r'\b429\b|quota|RESOURCE_EXHAUSTED|exhausted', caseSensitive: false).hasMatch('$e');
  static bool _tiada(Object e) => RegExp(r'\b404\b|not found|is not supported|NOT_FOUND|unknown model|deprecated|retired', caseSensitive: false).hasMatch('$e');
  static bool _galatPikir(Object e) => RegExp('think', caseSensitive: false).hasMatch('$e');
  static int _jeda(Object e) => switch (RegExp(r'retry(?:Delay)?["\s:]*(?:in\s*)?"?([\d.]+)\s*s', caseSensitive: false).firstMatch('$e')) { final m? => double.parse(m[1]!).ceil().clamp(1, 90), _ => 60 };

  @visibleForTesting
  static void ulangUji() {
    _dingin.clear();
    _tolakPikir.clear();
    _suka = null;
    alirUji = null;
  }

  /// Bertanya. [teks] dipanggil dengan jawaban sejauh ini, [tahap] dengan yang sedang dikerjakan, [henti] = pengguna menghentikan.
  static Future<String> tanya({required String sistem, required List<GiliranAi> riwayat, required String soal, required void Function(String) teks, required void Function(String) tahap, required bool Function() henti, bool cepat = false}) async {
    final awal = <Content>[];
    void tambah(String peran, String t) {
      if (awal.isEmpty && peran == 'model') return;
      if (awal.isNotEmpty && awal.last.role == peran) {
        awal.last = Content(peran, [...awal.last.parts, TextPart(t)]);
      } else {
        awal.add(Content(peran, [TextPart(t)]));
      }
    }

    for (final x in riwayat) {
      tambah(x.saya ? 'user' : 'model', x.teks);
    }
    tambah('user', soal);

    final biasa = [if (_suka != null) _suka!, for (final m in modelAi) if (m != _suka) m];
    final urutan = cepat ? [modelRingan, for (final m in biasa) if (m != modelRingan) m] : biasa, kini = DateTime.now();
    var urut = [for (final m in urutan) if (!(_dingin[m]?.isAfter(kini) ?? false)) m];
    if (urut.isEmpty) {
      final m = urutan.reduce((a, b) => _dingin[a]!.isBefore(_dingin[b]!) ? a : b), t = _dingin[m]!.difference(kini).inSeconds + 1;
      if (t > 25) throw GagalAi('Antrean AI pondok sedang penuh. Coba lagi sekitar $t detik lagi.');
      for (var i = t; i > 0; i--) {
        if (henti()) return '';
        tahap('Antrean AI penuh, mencoba lagi dalam $i detik…');
        await Future<void>.delayed(const Duration(seconds: 1));
      }
      urut = [m];
    }
    Object? akhir;
    var pernahPenuh = false;
    for (final m in urut) {
      for (final pikir in [if (!_tolakPikir.contains(m)) pikirAi(m), null]) {
        final keluar = StringBuffer();
        try {
          await _satu(m, sistem, [...awal], pikir, !cepat, keluar, teks, tahap, henti);
          if (!cepat && !pernahPenuh) _suka = m;
          return keluar.toString().trim();
        } catch (e) {
          debugPrint('ai $m: $e');
          akhir = e;
          if ('$keluar'.trim().isNotEmpty) return '$keluar'.trim(); // sebagian jawaban sudah terbaca
          if (pikir != null && _galatPikir(e)) {
            _tolakPikir.add(m);
            continue;
          }
          if (_penuh(e)) {
            _dingin[m] = DateTime.now().add(Duration(seconds: _jeda(e)));
            pernahPenuh = true;
          } else if (!_tiada(e)) {
            throw e is GagalAi ? e : GagalAi(pesanGalatAi(e));
          }
          break;
        }
      }
    }
    throw GagalAi(pesanGalatAi(akhir ?? 'Model AI tidak ditemukan.'));
  }

  static Future<void> _satu(String model, String sistem, List<Content> isi, ThinkingConfig? pikir, bool alat, StringBuffer keluar, void Function(String) teks, void Function(String) tahap, bool Function() henti) async {
    for (var putaran = 0; putaran <= _putaranMaks; putaran++) {
      final bagian = <Part>[], panggil = <FunctionCall>[], bolehAlat = putaran < _putaranMaks;
      await for (final r in (alirUji ?? _alir)(model, sistem, isi, alat: alat, bolehAlat: bolehAlat, pikir: pikir).timeout(const Duration(seconds: 60))) {
        if (henti()) return;
        final t = r.text;
        if (t != null && t.isNotEmpty) {
          keluar.write(t);
          teks('$keluar');
        }
        panggil.addAll(r.functionCalls);
        bagian.addAll(r.candidates.firstOrNull?.content.parts ?? const []); // disimpan utuh: tanda pikir model wajib dikembalikan
      }
      if (henti() || panggil.isEmpty || !bolehAlat) return;
      tahap(daftarAlat.where((x) => x.$1 == panggil.first.name).firstOrNull?.$3 ?? 'Membaca data…');
      await Future<void>.delayed(Duration.zero); // tulisannya sempat tampil sebelum menghitung
      final hasil = [for (final c in panggil) FunctionResponse(c.name, {'hasil': jsonEncode(await jalankanAlat(c.name, {...c.args})), if (putaran == _putaranMaks - 1) 'catatan': 'Bahan sudah cukup. Jangan memanggil alat lagi, tulis jawabannya sekarang.'}, id: c.id)];
      isi
        ..add(Content('model', bagian))
        ..add(Content.functionResponses(hasil));
      if ('$keluar'.trim().isNotEmpty) keluar.write('\n\n');
      tahap('Menyusun jawaban…');
    }
  }
}

String pesanGalatAi(Object e) {
  final m = '$e';
  bool ada(String p) => RegExp(p, caseSensitive: false).hasMatch(m);
  if (e is GagalAi) return e.pesan;
  if (ada(r'app.?check|UNAUTHENTICATED|\b401\b')) return 'AI ditolak pemeriksaan keamanan. Tutup lalu buka lagi aplikasi. Bila tetap begini, beri tahu Admin.';
  if (e is TimeoutException || ada('SocketException|Failed host|ClientException|network|connection')) return 'Asisten AI butuh internet. Periksa sinyal lalu coba lagi. Menu lain tetap bisa dipakai.';
  if (ada('not enabled|SERVICE_DISABLED|has not been used|is disabled')) return 'AI belum diaktifkan di Firebase. Beri tahu Admin.';
  if (Ai._penuh(e)) return 'Jatah AI sedang habis (dipakai bersama semua akun). Coba lagi nanti.';
  if (ada('blocked|SAFETY')) return 'AI menolak memproses isi ini. Coba ubah kata-katanya.';
  return 'Asisten AI sedang tidak bisa menjawab. Coba lagi sebentar lagi.';
}
