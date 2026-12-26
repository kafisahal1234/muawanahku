import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:url_launcher/url_launcher.dart';

import 'data.dart';
import 'layar_absen.dart';
import 'data_web.dart';
import 'menu.dart';
import 'waktu.dart';

const hijau = Color(0xFF126B49);
const emas = Color(0xFFE2B55A);
const _latar = Color(0xFFF3F6F4);
const _tinta = Color(0xFF16261D);
const _redup = Color(0xFF5E7266);

final tema = ThemeData(
  colorScheme: ColorScheme.fromSeed(seedColor: hijau, primary: hijau, surface: Colors.white),
  scaffoldBackgroundColor: _latar,
);

const _web = 'https://login.muawanahqu.com/';

Widget _logo(double s) => Container(
      width: s,
      height: s,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(s * 0.28)),
      padding: EdgeInsets.all(s * 0.05),
      child: Image.asset('assets/logo.png'),
    );

BoxDecoration _kartu({Color? garis}) => BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(22),
      border: garis == null ? null : Border.all(color: garis, width: 2),
      boxShadow: const [BoxShadow(color: Color(0x26083C23), blurRadius: 20, offset: Offset(0, 8))],
    );

class LayarMasuk extends StatefulWidget {
  const LayarMasuk({super.key, required this.sibuk, required this.galat, required this.masuk});
  final bool sibuk;
  final String galat;
  final Future<void> Function(String, String) masuk;

  @override
  State<LayarMasuk> createState() => _LayarMasukState();
}

class _LayarMasukState extends State<LayarMasuk> {
  final username = TextEditingController(), sandi = TextEditingController();
  bool lihat = false;

  @override
  void dispose() {
    username.dispose();
    sandi.dispose();
    super.dispose();
  }

  void _kirim() {
    if (!widget.sibuk) widget.masuk(username.text, sandi.text);
  }

  InputDecoration _isian(String label, IconData ikon, {Widget? akhir}) => InputDecoration(
        labelText: label,
        prefixIcon: Icon(ikon),
        suffixIcon: akhir,
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
      );

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Scaffold(
          body: ListView(padding: EdgeInsets.zero, children: [
            Container(
              padding: EdgeInsets.fromLTRB(20, MediaQuery.paddingOf(context).top + 40, 20, 40),
              decoration: const BoxDecoration(color: hijau, borderRadius: BorderRadius.vertical(bottom: Radius.circular(30))),
              child: Column(children: [
                _logo(92),
                const SizedBox(height: 14),
                const Text('MuawanahQu', style: TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700)),
                const Text('Kampung Qur\'an Al Muawanah', style: TextStyle(color: Color(0xFFCFE6D9))),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                TextField(key: const Key('username'), controller: username, autocorrect: false, enableSuggestions: false,
                    textInputAction: TextInputAction.next, decoration: _isian('Username', Icons.person_outline)),
                const SizedBox(height: 12),
                TextField(key: const Key('sandi'), controller: sandi, obscureText: !lihat, autocorrect: false, enableSuggestions: false,
                    onSubmitted: (_) => _kirim(),
                    decoration: _isian('Kata sandi', Icons.lock_outline,
                        akhir: IconButton(tooltip: 'Lihat kata sandi', icon: Icon(lihat ? Icons.visibility_off : Icons.visibility), onPressed: () => setState(() => lihat = !lihat)))),
                if (widget.galat.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(widget.galat, style: const TextStyle(color: Color(0xFFB3261E)))),
                const SizedBox(height: 14),
                FilledButton(
                  key: const Key('masuk'),
                  onPressed: widget.sibuk ? null : _kirim,
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                  child: Text(widget.sibuk ? 'Memeriksa…' : 'Masuk', style: const TextStyle(fontSize: 16)),
                ),
                const SizedBox(height: 12),
                const Text('Versi coba. Akun dan datanya sama dengan yang di web.', textAlign: TextAlign.center, style: TextStyle(color: _redup, fontSize: 12)),
              ]),
            ),
          ]),
        ),
      );
}

class LayarUtama extends StatefulWidget {
  const LayarUtama({super.key, required this.p, required this.keluar});
  final Pengguna p;
  final Future<void> Function() keluar;

  @override
  State<LayarUtama> createState() => _LayarUtamaState();
}

class _LayarUtamaState extends State<LayarUtama> {
  String tab = 'Beranda';
  bool semua = false;

  static const _ikonTab = {
    'Beranda': Icons.home_outlined, 'Jadwal': Icons.calendar_month_outlined, 'Cari': Icons.search, 'Kabar': Icons.camera_alt_outlined,
    'Riwayat': Icons.access_time, 'Akun': Icons.person_outline, 'Tim': Icons.group_outlined, 'Kalender': Icons.event_outlined,
    'Pantauan': Icons.visibility_outlined, 'Data Master': Icons.grid_view, 'Daftar Akun': Icons.group_outlined,
    'Hafalan': Icons.menu_book_outlined, 'Ananda': Icons.favorite_border,
  };

  void _belum(String nama) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarBelumDipindah(nama: nama)));

  void _buka(String menu) {
    if (!widget.p.wali && (menu == 'Tahfidz' || menu == 'Halaqah Saya')) {
      Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarTahfidz(idGuru: widget.p.id)));
    } else {
      _belum(menu);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.p;
    return AnnotatedRegion(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        extendBody: true,
        body: ListView(padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom + 96), children: tab == 'Akun' ? _akun(p) : _beranda(p)),
        bottomNavigationBar: _bawah(p),
      ),
    );
  }

  Widget _bawah(Pengguna p) => SafeArea(
        child: Container(
          margin: const EdgeInsets.fromLTRB(12, 0, 12, 10),
          padding: const EdgeInsets.all(5),
          decoration: BoxDecoration(color: const Color(0xF7FAFCFB), borderRadius: BorderRadius.circular(34), border: Border.all(color: const Color(0xFFE3EAE5)),
              boxShadow: const [BoxShadow(color: Color(0x33083C23), blurRadius: 24, offset: Offset(0, 10))]),
          child: Row(children: [
            for (final t in p.tab)
              Expanded(
                child: InkWell(
                  key: Key('tab-$t'),
                  borderRadius: BorderRadius.circular(28),
                  onTap: () => t == 'Beranda' || t == 'Akun' ? setState(() => tab = t) : _belum(t),
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    decoration: BoxDecoration(color: tab == t ? const Color(0xFFDCEDE4) : null, borderRadius: BorderRadius.circular(28)),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Icon(_ikonTab[t], size: 23, color: tab == t ? const Color(0xFF0B5D3B) : const Color(0xFF34463C)),
                      Text(t, maxLines: 1, overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: tab == t ? const Color(0xFF0B5D3B) : const Color(0xFF34463C))),
                    ]),
                  ),
                ),
              ),
          ]),
        ),
      );

  Widget _tombolKepala(IconData ikon, String nama) => Padding(
        padding: const EdgeInsets.only(left: 8),
        child: IconButton(
          tooltip: nama,
          onPressed: () => _belum(nama),
          style: IconButton.styleFrom(backgroundColor: const Color(0x33FFFFFF), fixedSize: const Size(46, 46)),
          icon: Icon(ikon, color: Colors.white),
        ),
      );

  Widget _kepala(Pengguna p) => Row(children: [
        _logo(46),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Assalamu\'alaikum', style: TextStyle(color: Color(0xFFEAF6EF), fontSize: 13, fontWeight: FontWeight.w600)),
            Text(p.nama, key: const Key('nama'), maxLines: 1, overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
          ]),
        ),
        if (p.wali) _tombolKepala(Icons.search, 'Cari'),
        _tombolKepala(Icons.notifications_none, 'Notifikasi'),
      ]);

  List<Widget> _beranda(Pengguna p) {
    final ringkas = p.menu.length > 8 && !semua;
    final tampil = ringkas ? [...p.menu.take(7), const Menu('Lainnya', 'lainnya', 'emerald')] : p.menu;
    return [
      Stack(children: [
        Positioned(
          left: 0, right: 0, top: 0, height: MediaQuery.paddingOf(context).top + 148,
          child: const DecoratedBox(decoration: BoxDecoration(color: hijau, borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)))),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(12, MediaQuery.paddingOf(context).top + 12, 12, 0),
          child: Column(children: [_kepala(p), const SizedBox(height: 12), KartuSholat(buka: () => _belum('Jadwal Sholat'))]),
        ),
      ]),
      Container(
        margin: const EdgeInsets.fromLTRB(12, 20, 12, 0),
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 16),
        decoration: _kartu(),
        child: LayoutBuilder(builder: (context, batas) {
          final lebar = batas.maxWidth / 4;
          return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Padding(padding: EdgeInsets.only(left: 4, bottom: 12), child: Text('Menu', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: _tinta))),
            Wrap(runSpacing: 16, children: [
              for (final m in tampil)
                SizedBox(width: lebar, child: _ubin(m, () => m.label == 'Lainnya' ? setState(() => semua = true) : _buka(m.label))),
            ]),
          ]);
        }),
      ),
    ];
  }

  Widget _ubin(Menu m, VoidCallback ketuk) => InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: ketuk,
        child: Column(children: [
          Container(
            width: 60,
            height: 60,
            decoration: BoxDecoration(color: Color(warnaMuda[m.warna]!), borderRadius: BorderRadius.circular(18)),
            alignment: Alignment.center,
            child: SvgPicture.string(ikonSvg['${m.ikon}:${m.warna}']!, width: 34, height: 34),
          ),
          const SizedBox(height: 7),
          Text(m.label, textAlign: TextAlign.center, maxLines: 2, style: const TextStyle(fontSize: 13, height: 1.2, fontWeight: FontWeight.w600, color: _tinta)),
        ]),
      );

  List<Widget> _akun(Pengguna p) => [
        Container(
          padding: EdgeInsets.fromLTRB(12, MediaQuery.paddingOf(context).top + 12, 12, 24),
          decoration: const BoxDecoration(color: hijau, borderRadius: BorderRadius.vertical(bottom: Radius.circular(30))),
          child: _kepala(p),
        ),
        Container(
          margin: const EdgeInsets.all(12),
          padding: const EdgeInsets.all(16),
          decoration: _kartu(),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(p.nama, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
            Text(p.keterangan, style: const TextStyle(color: _redup)),
            const SizedBox(height: 16),
            OutlinedButton(key: const Key('keluar'), onPressed: widget.keluar, child: const Text('Keluar')),
          ]),
        ),
      ];
}

/// Kartu waktu sholat Beranda, sama susunannya dengan web.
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
    final n = sekarangWib();
    final s = statusSholat(n);
    String d2(int x) => x.toString().padLeft(2, '0');
    final sisa = '−${d2(s.sisa.inHours)}:${d2(s.sisa.inMinutes % 60)}:${d2(s.sisa.inSeconds % 60)}';
    const kecil = TextStyle(fontSize: 12.5, color: _redup, fontWeight: FontWeight.w600);
    return InkWell(
      onTap: widget.buka,
      child: Container(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 11),
        decoration: _kartu(garis: emas),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Text(fmtMasehi(n), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: _tinta))),
            Text(fmtHijriah(n), style: kecil),
          ]),
          const Divider(height: 16),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Menuju ${s.nama}${s.besok ? ' · besok' : ''} · Metro', style: kecil),
                Text.rich(TextSpan(children: [
                  TextSpan(text: s.jam, style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800, color: Color(0xFF0B4A31))),
                  const TextSpan(text: '  WIB', style: kecil),
                ])),
              ]),
            ),
            Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
              const Text('lagi', style: kecil),
              Text(sisa, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFFB7790A), fontFeatures: [FontFeature.tabularFigures()])),
            ]),
          ]),
          const SizedBox(height: 8),
          ClipRRect(borderRadius: BorderRadius.circular(3), child: LinearProgressIndicator(value: s.jalan, minHeight: 6, color: const Color(0xFF4F9E5B), backgroundColor: const Color(0xFFE3EAE5))),
          const SizedBox(height: 7),
          Row(children: [
            Expanded(child: Text('${s.sebelum} ${s.jamSebelum}', style: kecil)),
            const Text('Jadwal lengkap ›', style: TextStyle(fontSize: 12.5, color: hijau, fontWeight: FontWeight.w700)),
          ]),
        ]),
      ),
    );
  }
}

class LayarBelumDipindah extends StatelessWidget {
  const LayarBelumDipindah({super.key, required this.nama});
  final String nama;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(nama), backgroundColor: hijau, foregroundColor: Colors.white),
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const Text('Menu ini belum dipindahkan ke aplikasi ini. Untuk sekarang pakai versi web.'),
            const SizedBox(height: 16),
            FilledButton(onPressed: () => launchUrl(Uri.parse(_web), mode: LaunchMode.externalApplication), child: const Text('Buka MuawanahQu web')),
          ]),
        ),
      );
}
