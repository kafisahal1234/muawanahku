// Layar masuk (src/s_home.js Login): santri di atas kotak isian, akun terakhir diingat, lupa kata sandi, dan lanjut tanpa akun.
import 'dart:async';
import 'dart:math';

import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'data.dart';
import 'hp.dart';
import 'kepala_beranda.dart' show logoAplikasi;
import 'layar_bantuan.dart' show LayarPrivasi;
import 'layar_google.dart' show MasukGoogle;
import 'layar_profil.dart' show inisial;
import 'logika.dart';
import 'material.dart';
import 'santri_masuk.dart';
import 'tema.dart';

/// Akun yang terakhir masuk di HP ini. Hanya username atau NIS dan nama ustadz, tidak pernah kata sandinya.
class AkunTerakhir {
  static const _kunci = 'mk_akun_terakhir';

  static ({String u, String nama})? get baca {
    final x = Hp.peta(_kunci), u = '${x['u'] ?? ''}';
    return u.isEmpty ? null : (u: u, nama: '${x['nama'] ?? ''}');
  }

  static Future<void> ingat(String username, String sandi, Pengguna p) async {
    final j = jenisMasuk(username, sandi);
    if (j == Jenis.kode || j == Jenis.kosong) return; // kode akses sekaligus kata sandi: jangan disimpan
    await Hp.tulis(_kunci, {'u': j == Jenis.nis ? nisBersih(username) : username.trim().toLowerCase(), 'nama': p.wali ? '' : p.nama});
  }

  static Future<void> lupakan() => Hp.tulis(_kunci, null);

  /// Yang tampil hanya sebagian: sya•••• atau ••••029.
  static String samar(String u) {
    final n = min(3, u.length ~/ 2);
    return RegExp(r'^\d+$').hasMatch(u) ? '••••${u.substring(u.length - n)}' : '${u.substring(0, n)}••••';
  }
}

/// Lima kali salah berturut-turut: tunggu 60 detik.
class BatasCoba {
  static int salah = 0;
  static DateTime? sampai;

  static int get sisa {
    final d = sampai?.difference(DateTime.now()).inMilliseconds ?? 0;
    return d <= 0 ? 0 : (d / 1000).ceil();
  }

  /// true bila percobaan ini membuat layar terkunci.
  static bool catat() {
    if (++salah < 5) return false;
    salah = 0;
    sampai = DateTime.now().add(const Duration(seconds: 60));
    return true;
  }

  static void ulang() {
    salah = 0;
    sampai = null;
  }
}

class LayarMasuk extends StatefulWidget {
  const LayarMasuk({super.key, required this.sibuk, required this.galat, required this.masuk, this.masukGoogle, this.berhasil = false, this.kembali});
  final VoidCallback? kembali; // ke Beranda tamu
  final bool sibuk, berhasil;
  final String galat;
  final Future<void> Function(String, String) masuk;
  final Future<void> Function()? masukGoogle; // sesinya sudah ditulis server

  @override
  State<LayarMasuk> createState() => _LayarMasukState();
}

class _LayarMasukState extends State<LayarMasuk> with SingleTickerProviderStateMixin {
  ({String u, String nama})? akhir = AkunTerakhir.baca;
  late final username = TextEditingController(text: akhir?.u ?? ''), sandi = TextEditingController();
  final fUser = FocusNode(), fSandi = FocusNode();
  late final _goyang = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  late String galat = widget.galat;
  bool lihat = false;

  @override
  void initState() {
    super.initState();
    fUser.addListener(_segar);
    fSandi.addListener(_segar);
  }

  void _segar() => mounted ? setState(() {}) : null;

  @override
  void didUpdateWidget(LayarMasuk lama) {
    super.didUpdateWidget(lama);
    if (widget.berhasil) BatasCoba.ulang();
    if (lama.sibuk && !widget.sibuk && widget.galat.isNotEmpty) {
      galat = widget.galat;
      if (RegExp('salah|tidak dikenal').hasMatch(galat) && BatasCoba.catat()) galat = '5 kali salah. Demi keamanan, coba lagi 60 detik lagi.';
      _goyangkan();
    }
  }

  void _goyangkan() {
    HapticFeedback.mediumImpact();
    if (!MediaQuery.disableAnimationsOf(context)) _goyang.forward(from: 0);
  }

  @override
  void dispose() {
    username.dispose();
    sandi.dispose();
    fUser.dispose();
    fSandi.dispose();
    _goyang.dispose();
    super.dispose();
  }

  void _kirim() {
    if (widget.sibuk || widget.berhasil) return;
    if (BatasCoba.sisa > 0) {
      setState(() => galat = 'Terlalu banyak percobaan. Coba lagi dalam ${BatasCoba.sisa} detik.');
      return _goyangkan();
    }
    setState(() => galat = '');
    widget.masuk(username.text, sandi.text);
  }

  void _ketik(String _) => setState(() => galat = '');

  void _gantiAkun() {
    AkunTerakhir.lupakan();
    username.clear();
    sandi.clear();
    setState(() {
      akhir = null;
      galat = '';
    });
  }

  InputDecoration _isian(String petunjuk, IconData ikon, {Widget? akhir}) {
    final tepi = OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Wg(0xFFDCE5DF)));
    return InputDecoration(
      hintText: petunjuk,
      prefixIcon: Icon(ikon, color: const Wt(0xFF5E7266), size: 21),
      suffixIcon: akhir,
      filled: true,
      fillColor: const Wl(0xFFF2F6F3),
      contentPadding: const EdgeInsets.symmetric(vertical: 15),
      border: tepi,
      enabledBorder: tepi,
    );
  }

  String get _gerak => widget.berhasil
      ? 'senang'
      : galat.isNotEmpty
          ? 'sedih'
          : fUser.hasFocus
              ? 'baca'
              : lihat && sandi.text.isNotEmpty
                  ? 'intip'
                  : fSandi.hasFocus
                      ? 'tutup'
                      : 'diam';

  Widget _gedung(BuildContext context) => LayoutBuilder(builder: (context, k) {
        final aman = MediaQuery.paddingOf(context).top, lega = k.maxHeight - aman, sapaan = lega > 330;
        final w = ((lega - (sapaan ? 176 : 10)) / .86).clamp(84.0, 210.0);
        return Stack(clipBehavior: Clip.none, fit: StackFit.expand, children: [
          Positioned(left: 0, right: 0, top: 0, bottom: -26, child: Image.asset('assets/gedung.webp', fit: BoxFit.cover, alignment: const Alignment(.2, 1), excludeFromSemantics: true)),
          const Positioned(
            left: 0,
            right: 0,
            top: 0,
            bottom: -26,
            child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.center, colors: [Color(0xD90B3D2E), Color(0x000B3D2E)]))),
          ),
          if (sapaan)
            Positioned(
              left: 16,
              right: 16,
              top: aman + 18,
              child: MediaQuery.withClampedTextScaling(
                maxScaleFactor: 1.15,
                child: Column(children: [
                  logoAplikasi(60),
                  const SizedBox(height: 10),
                  const _Sapa(),
                  const Text("Kampung Qur'an Al\u00A0Muawanah", textAlign: TextAlign.center, style: TextStyle(color: Color(0xFFF2D48A), fontSize: 14, fontWeight: FontWeight.w700)),
                ]),
              ),
            ),
          Positioned(left: 0, right: 0, bottom: -1, child: Center(child: SantriMasuk(gerak: _gerak, huruf: username.text.length, lebar: w))),
          if (widget.kembali != null)
            Positioned(
              left: 6,
              top: aman + 6,
              child: IconButton(
                key: const Key('tutup-masuk'),
                tooltip: 'Kembali',
                onPressed: widget.kembali,
                style: IconButton.styleFrom(backgroundColor: const Color(0x6606281F)),
                icon: const Icon(Icons.arrow_back, color: Colors.white),
              ),
            ),
        ]);
      });

  Widget _akun(({String u, String nama}) a) => Row(children: [
        CircleAvatar(
          radius: 22,
          backgroundColor: Warna.hijauMuda,
          child: a.nama.isEmpty ? const Icon(Icons.person_outline, color: Warna.hijau) : Text(inisial(a.nama), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Warna.hijau)),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(a.nama.isEmpty ? 'Wali santri' : a.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            Text(AkunTerakhir.samar(a.u), style: const TextStyle(fontSize: 13, color: Warna.redup)),
          ]),
        ),
        TextButton(key: const Key('ganti-akun'), onPressed: widget.sibuk ? null : _gantiAkun, child: const Text('Ganti akun')),
      ]);

  Widget _lembar(BuildContext context) => Container(
        padding: EdgeInsets.fromLTRB(20, 20, 20, 6 + MediaQuery.paddingOf(context).bottom),
        decoration: const BoxDecoration(
          color: Wl(0xFFF9FCFA),
          borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
          boxShadow: [BoxShadow(color: Color(0x5904281A), blurRadius: 30, offset: Offset(0, -10), spreadRadius: -14)],
        ),
        child: SingleChildScrollView(
          child: AutofillGroup(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              if (akhir != null)
                _akun(akhir!)
              else
                TextField(
                  key: const Key('username'),
                  controller: username,
                  focusNode: fUser,
                  autocorrect: false,
                  enableSuggestions: false,
                  autofillHints: const [AutofillHints.username],
                  textInputAction: TextInputAction.next,
                  onChanged: _ketik,
                  decoration: _isian('Username', Icons.person_outline),
                ),
              const SizedBox(height: 12),
              TextField(
                key: const Key('sandi'),
                controller: sandi,
                focusNode: fSandi,
                obscureText: !lihat,
                autocorrect: false,
                enableSuggestions: false,
                autofillHints: const [AutofillHints.password],
                onChanged: _ketik,
                onSubmitted: (_) => _kirim(),
                decoration: _isian(jenisMasuk(username.text, sandi.text) == Jenis.kode ? 'Tidak perlu diisi' : 'Kata sandi', Icons.lock_outline,
                    akhir: IconButton(
                        tooltip: lihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi',
                        icon: Icon(lihat ? Icons.visibility_off_outlined : Icons.visibility_outlined),
                        onPressed: () => setState(() => lihat = !lihat))),
              ),
              if (galat.isNotEmpty)
                Semantics(
                  liveRegion: true,
                  child: Container(
                    margin: const EdgeInsets.only(top: 12),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: const Wl(0xFFFDE5E2), borderRadius: BorderRadius.circular(12)),
                    child: Text(galat, style: const TextStyle(color: Wt(0xFF8F2018), fontSize: 13.5, fontWeight: FontWeight.w700)),
                  ),
                ),
              const SizedBox(height: 12),
              FilledButton(
                key: const Key('masuk'),
                onPressed: widget.sibuk ? null : _kirim,
                style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                child: Text(widget.sibuk ? 'Memeriksa…' : 'Masuk', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              ),
              if (widget.masukGoogle != null) MasukGoogle(masuk: widget.masukGoogle!, galat: (g) => setState(() => galat = g), mati: widget.sibuk || widget.berhasil, tamu: widget.kembali),
              Wrap(alignment: WrapAlignment.center, spacing: 16, children: [
                TextButton(key: const Key('lupa-sandi'), onPressed: () => _lupa(context), child: const Text('Lupa kata sandi?')),
                if (widget.kembali != null) TextButton(key: const Key('tanpa-akun'), onPressed: widget.kembali, child: const Text('Lanjut tanpa akun')),
              ]),
              TextButton(
                onPressed: () => buka<void>(context, const LayarPrivasi()),
                child: const Text('Kebijakan Privasi', style: TextStyle(fontSize: 13, color: Warna.redup)),
              ),
            ]),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) => PopScope(
        canPop: widget.kembali == null,
        onPopInvokedWithResult: (sudah, _) => sudah ? null : widget.kembali?.call(),
        child: AnnotatedRegion(
          value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
          child: Scaffold(
            backgroundColor: Warna.kartu,
            body: LayoutBuilder(
              builder: (context, k) => Column(children: [
                Expanded(child: _gedung(context)),
                ConstrainedBox(
                  // kotak isian boleh digulir; santri selalu mendapat ruang di atasnya
                  constraints: BoxConstraints(maxHeight: max(150, k.maxHeight - MediaQuery.paddingOf(context).top - 90)),
                  child: AnimatedBuilder(
                    animation: _goyang,
                    builder: (_, a) => Transform.translate(offset: Offset(sin(_goyang.value * pi * 5) * 8 * (1 - _goyang.value), 0), child: a),
                    child: _lembar(context),
                  ),
                ),
              ]),
            ),
          ),
        ),
      );
}

Future<void> _lupa(BuildContext context) => lembar<void>(context, 'Lupa kata sandi', (c, _) => [
      const Text('Demi keamanan, kata sandi direset oleh Admin pondok. Hubungi Admin, lalu ganti sendiri di tab Akun, bagian Keamanan.', style: TextStyle(fontSize: 15.5, height: 1.5)),
      const SizedBox(height: 10),
      const Catatan('Wali santri: tanyakan username dan kata sandinya ke wali asrama.'),
      TombolUtama(teks: 'Mengerti', ketuk: () async => Navigator.pop(c)),
    ]);

/// Tiga salam bergantian.
class _Sapa extends StatefulWidget {
  const _Sapa();

  @override
  State<_Sapa> createState() => _SapaState();
}

class _SapaState extends State<_Sapa> {
  static const _teks = ["Assalamu'alaikum", 'Ahlan wa sahlan', 'Selamat datang'];
  Timer? _jam;
  int i = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_jam == null && !MediaQuery.disableAnimationsOf(context)) _jam = Timer.periodic(const Duration(seconds: 4), (_) => setState(() => i = (i + 1) % _teks.length));
  }

  @override
  void dispose() {
    _jam?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
        duration: gerak(context, 500),
        transitionBuilder: (anak, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(0, .3), end: Offset.zero).animate(CurvedAnimation(parent: a, curve: Curves.easeOut)), child: anak)),
        child: Text(_teks[i], key: ValueKey(i), textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 27, fontWeight: FontWeight.w700)),
      );
}
