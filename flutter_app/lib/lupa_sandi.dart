// Lupa kata sandi lewat email pemulihan (src/lupa_sandi.js, functions/src/sandi.mjs): isi email, buka tautan yang dikirim Firebase, lalu sandi
// yang dibuat di sana dijadikan sandi masuk oleh server. Layar ini tidak pernah memberi tahu apakah sebuah email terpasang di akun.
import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

import 'alat_layar.dart';
import 'bagian.dart' show pesan;
import 'data.dart';
import 'email_sandi.dart';
import 'hp.dart';
import 'logika.dart' show sidik;
import 'layar_akun.dart' show IsianSandi;
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

class GagalSandi implements Exception {
  GagalSandi(this.pesan);
  final String pesan;
  @override
  String toString() => pesan;
}

abstract final class SandiEmail {
  static const _kunci = 'mq:lupa-sandi';
  static const _pesan = {
    'sering': 'Terlalu banyak percobaan. Coba lagi satu jam lagi.',
    'email': 'Format email tidak benar.',
    'basi': 'Tautannya sudah kedaluwarsa atau sudah dipakai. Kirim tautan baru, lalu buat sandinya lagi.',
    'rusak': 'Email ini belum terbukti milik Anda. Buka tautan terbaru di email, buat sandi baru, lalu coba lagi.',
    'akun': 'Akun ini tidak aktif. Hubungi Admin pondok.',
  };

  @visibleForTesting
  static Future<Dok> Function(Dok permintaan)? serverUji;
  @visibleForTesting
  static Future<String> Function(String email, String sandi)? buktiUji;

  static Future<Dok> _minta(String aksi, [Dok isi = const {}]) async {
    final Dok h;
    try {
      final d = <String, dynamic>{'aksi': aksi, 'ts': DateTime.now().millisecondsSinceEpoch, ...isi};
      h = serverUji != null ? await serverUji!(d) : await Data.mintaServer('sandiMinta', idBaru('s'), d);
    } on TimeoutException {
      throw GagalSandi('Server belum menjawab. Coba lagi.');
    } on FirebaseException catch (e) {
      throw GagalSandi(e.code == 'permission-denied' ? 'Lupa kata sandi lewat email belum dibuka. Hubungi Admin pondok untuk mereset kata sandi.' : 'Internet lambat. Coba lagi sebentar.');
    }
    if (h['ok'] == true) return h;
    throw GagalSandi(_pesan[h['kode']] ?? 'Server sedang bermasalah. Coba lagi sebentar.');
  }

  /// Email yang tautannya baru dikirim dari HP ini (berlaku satu jam, sama dengan tautannya).
  static ({String email, int ts})? get menunggu {
    final x = Hp.peta(_kunci), ts = (x['ts'] as num?)?.toInt() ?? 0;
    return '${x['email'] ?? ''}'.isNotEmpty && DateTime.now().millisecondsSinceEpoch - ts < 3600000 ? (email: '${x['email']}', ts: ts) : null;
  }

  static Future<void> lupakan() => Hp.tulis(_kunci, null);

  static Future<String> kirim(String email) async {
    final e = email.trim().toLowerCase();
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$').hasMatch(e)) throw GagalSandi(_pesan['email']!);
    await _minta('minta', {'email': e});
    await Hp.tulis(_kunci, {'email': e, 'ts': DateTime.now().millisecondsSinceEpoch});
    return e;
  }

  /// Hasil: username yang sandinya diganti, atau daftar akun bila satu email dipakai beberapa akun.
  static Future<({String? u, List<Dok> pilih})> pakai(String email, String sandi, [String? pilihan]) async {
    final String token;
    try {
      token = await (buktiUji ?? EmailSandi.bukti)(email, sandi);
    } catch (e) {
      throw GagalSandi(EmailSandi.sandiSalah(e) ? 'Sandi itu belum cocok. Buka tautan di email, buat sandi baru, lalu ketik sandi yang sama di sini.' : EmailSandi.pesan(e));
    }
    final akun = [for (final x in (await _minta('cari', {'token': token}))['akun'] as List? ?? const []) (x as Map).cast<String, dynamic>()];
    final a = pilihan != null ? akun.where((x) => x['u'] == pilihan).firstOrNull : akun.length == 1 ? akun.first : null;
    if (a == null) {
      if (pilihan != null) throw GagalSandi(_pesan['akun']!);
      return (u: null, pilih: akun);
    }
    final u = '${a['u']}', min = (a['min'] as num?)?.toInt() ?? 8;
    if (sandi.length < min || !RegExp('[A-Za-z]').hasMatch(sandi) || !RegExp(r'\d').hasMatch(sandi)) {
      throw GagalSandi('Sandi baru harus minimal $min karakter, gabungan huruf dan angka. Kirim tautan lagi, lalu buat sandi yang lebih kuat.');
    }
    await _minta('ganti', {'token': token, 'u': u, 'h': sidik('$u:$sandi')});
    await lupakan();
    return (u: u, pilih: const <Dok>[]);
  }

  /// Sandi baru diketik langsung di kotak masuk sesudah membuka tautannya.
  static Future<bool> coba(String username, String sandi) async {
    final m = menunggu;
    if (m == null) return false;
    try {
      return (await pakai(m.email, sandi, username.trim().toLowerCase())).u != null;
    } catch (e) {
      debugPrint('sandi: $e');
      return false;
    }
  }

  /// Keamanan: email akun yang sedang masuk sudah dibuktikan atau belum; null = belum bisa diketahui.
  static Future<bool?> pasti() async {
    if (serverUji == null && Data.contoh) return null;
    try {
      return (await _minta('status').timeout(const Duration(seconds: 6)))['pasti'] == true;
    } catch (e) {
      debugPrint('sandi: $e');
      return null;
    }
  }
}

Future<void> lembarLupaSandi(BuildContext context, {required Future<void> Function(String, String) masuk}) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => _LupaSandi(masuk: masuk),
    );

class _LupaSandi extends StatefulWidget {
  const _LupaSandi({required this.masuk});
  final Future<void> Function(String, String) masuk;
  @override
  State<_LupaSandi> createState() => _LupaSandiState();
}

class _LupaSandiState extends State<_LupaSandi> {
  late final email = TextEditingController(text: SandiEmail.menunggu?.email ?? '');
  late int ts = SandiEmail.menunggu?.ts ?? 0;
  String sandi = '', galat = '';
  List<Dok> pilih = const [];
  Timer? _jam;

  @override
  void initState() {
    super.initState();
    _jam = Timer.periodic(const Duration(seconds: 1), (_) => ts > 0 && mounted ? setState(() {}) : null);
  }

  @override
  void dispose() {
    _jam?.cancel();
    email.dispose();
    super.dispose();
  }

  int get _sisa => (60 - (DateTime.now().millisecondsSinceEpoch - ts) ~/ 1000).clamp(0, 60);

  Future<void> _jalan(Future<void> Function() f) async {
    setState(() => galat = '');
    try {
      await f();
    } catch (e) {
      if (mounted) setState(() => galat = e is GagalSandi ? e.pesan : 'Belum berhasil. Coba lagi sebentar lagi.');
    }
  }

  Future<void> _kirim() => _jalan(() async {
        final e = await SandiEmail.kirim(email.text);
        if (!mounted) return;
        setState(() {
          email.text = e;
          ts = DateTime.now().millisecondsSinceEpoch;
          sandi = '';
          pilih = const [];
        });
      });

  Future<void> _selesai([String? u]) => _jalan(() async {
        final r = await SandiEmail.pakai(email.text, sandi, u);
        if (!mounted) return;
        if (r.u == null) return setState(() => pilih = r.pilih);
        pesan(context, 'Kata sandi sudah diganti. Username Anda: ${r.u}');
        Navigator.pop(context);
        unawaited(widget.masuk(r.u!, sandi));
      });

  List<Widget> get _isi {
    final salah = [if (galat.isNotEmpty) Perhatian(galat)];
    if (ts == 0) {
      return [
        const Text('Isi email pemulihan yang terpasang di akun Anda. Kami kirim tautan ke email itu untuk membuat kata sandi baru.', style: TextStyle(fontSize: 15, height: 1.5)),
        const SizedBox(height: 14),
        TextField(
          key: const Key('lupa-email'),
          controller: email,
          keyboardType: TextInputType.emailAddress,
          autocorrect: false,
          autofillHints: const [AutofillHints.email],
          decoration: InputDecoration(labelText: 'Email pemulihan', hintText: 'nama@gmail.com', border: OutlineInputBorder(borderRadius: BorderRadius.circular(14))),
        ),
        const SizedBox(height: 14),
        ...salah,
        TombolUtama(key: const Key('lupa-kirim'), teks: 'Kirim tautan', ikon: Icons.mail_outline, ketuk: _kirim),
        const Catatan('Belum pernah memasang email? Hubungi Admin pondok. Sandi akun wali santri juga dari Admin pondok.'),
      ];
    }
    if (pilih.isNotEmpty) {
      return [
        const Text('Email ini dipakai beberapa akun. Pilih akun yang sandinya diganti.', style: TextStyle(fontSize: 15, height: 1.5)),
        const SizedBox(height: 12),
        ...salah,
        for (final a in pilih) ...[TombolUtama(teks: '${a['nama']} (${a['u']})', garis: true, ketuk: () => _selesai('${a['u']}')), const SizedBox(height: 8)],
      ];
    }
    const langkah = ['Buka email yang kami kirim, lalu ketuk tautannya. Periksa juga folder Spam.', 'Buat kata sandi baru: minimal 10 karakter, huruf dan angka.', 'Kembali ke sini dan ketik sandi baru itu.'];
    return [
      const Text('Periksa email Anda', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
      Text(email.text, style: const TextStyle(fontSize: 14, color: Warna.redup)),
      const SizedBox(height: 10),
      for (final (i, t) in langkah.indexed)
        Padding(
          padding: const EdgeInsets.only(bottom: 6),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 22, child: Text('${i + 1}.', style: const TextStyle(fontSize: 14.5, height: 1.5))),
            Expanded(child: Text(t, style: const TextStyle(fontSize: 14.5, height: 1.5))),
          ]),
        ),
      const SizedBox(height: 8),
      IsianSandi(key: const Key('lupa-sandi-baru'), label: 'Kata sandi baru', ubah: (v) => sandi = v),
      ...salah,
      TombolUtama(key: const Key('lupa-masuk'), teks: 'Masuk dengan sandi baru', ketuk: () async => sandi.isEmpty ? setState(() => galat = 'Isi kata sandi baru Anda.') : await _selesai()),
      Wrap(alignment: WrapAlignment.spaceBetween, children: [
        TextButton(key: const Key('lupa-lagi'), onPressed: _sisa > 0 ? null : _kirim, child: Text(_sisa > 0 ? 'Kirim lagi ($_sisa detik)' : 'Kirim lagi')),
        TextButton(
            onPressed: () {
              SandiEmail.lupakan();
              setState(() {
                ts = 0;
                galat = '';
              });
            },
            child: const Text('Ganti email')),
      ]),
      const Catatan('Email tidak datang? Mungkin belum terpasang atau belum diverifikasi di akun Anda. Hubungi Admin pondok.'),
    ];
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [const KepalaLembar('Lupa kata sandi'), ..._isi]),
        ),
      );
}
