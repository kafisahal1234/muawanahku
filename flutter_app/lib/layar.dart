import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:url_launcher/url_launcher.dart';

import 'beranda.dart';
import 'data.dart';
import 'gaya.dart';
import 'kartu_beranda.dart';
import 'layar_absen.dart';
import 'layar_atur.dart';
import 'layar_setoran.dart';
import 'data_web.dart';
import 'menu.dart';
import 'waktu.dart';

const _latar = latar;
const _tinta = tinta;
const _redup = redup;

final tema = ThemeData(
  fontFamily: 'Inter',
  colorScheme: ColorScheme.fromSeed(seedColor: hijau, primary: hijau, surface: Colors.white),
  scaffoldBackgroundColor: _latar,
  textTheme: const TextTheme(bodyMedium: TextStyle(color: tinta, fontSize: 15.5)),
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

  bool buka = false;

  InputDecoration _isian(String petunjuk, IconData ikon, {Widget? akhir}) {
    final tepi = OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFDCE5DF)));
    return InputDecoration(
      hintText: petunjuk,
      prefixIcon: Icon(ikon, color: const Color(0xFF5E7266), size: 21),
      suffixIcon: akhir,
      filled: true,
      fillColor: const Color(0xFFF2F6F3),
      contentPadding: const EdgeInsets.symmetric(vertical: 16),
      border: tepi,
      enabledBorder: tepi,
    );
  }

  Widget _tombolMasuk(Key? key, VoidCallback? ketuk, String teks) => FilledButton(
        key: key,
        onPressed: ketuk,
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
        child: Text(teks, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
      );

  Widget _lembar(BuildContext context) => Container(
        padding: EdgeInsets.fromLTRB(20, 10, 20, 16 + MediaQuery.paddingOf(context).bottom),
        decoration: const BoxDecoration(color: Color(0xFFF9FCFA), borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Center(child: Container(width: 40, height: 5, decoration: BoxDecoration(color: const Color(0xFFC9D3CD), borderRadius: BorderRadius.circular(3)))),
          Row(children: [
            const Expanded(child: Text('Masuk', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
            IconButton(tooltip: 'Tutup', onPressed: () => setState(() => buka = false), icon: const Icon(Icons.close)),
          ]),
          const SizedBox(height: 4),
          TextField(key: const Key('username'), controller: username, autocorrect: false, enableSuggestions: false,
              textInputAction: TextInputAction.next, decoration: _isian('Username', Icons.person_outline)),
          const SizedBox(height: 12),
          TextField(key: const Key('sandi'), controller: sandi, obscureText: !lihat, autocorrect: false, enableSuggestions: false,
              onSubmitted: (_) => _kirim(),
              decoration: _isian('Kata sandi', Icons.lock_outline,
                  akhir: IconButton(tooltip: 'Lihat kata sandi', icon: Icon(lihat ? Icons.visibility_off_outlined : Icons.visibility_outlined), onPressed: () => setState(() => lihat = !lihat)))),
          if (widget.galat.isNotEmpty)
            Container(
              margin: const EdgeInsets.only(top: 12),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: const Color(0xFFFDE5E2), borderRadius: BorderRadius.circular(12)),
              child: Text(widget.galat, style: const TextStyle(color: Color(0xFF8F2018), fontSize: 13, fontWeight: FontWeight.w700)),
            ),
          const SizedBox(height: 12),
          _tombolMasuk(const Key('masuk'), widget.sibuk ? null : _kirim, widget.sibuk ? 'Memeriksa…' : 'Masuk'),
        ]),
      );

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Scaffold(
          backgroundColor: Colors.white,
          body: Column(children: [
            Expanded(
              child: Stack(fit: StackFit.expand, children: [
                Image.asset('assets/gedung.webp', fit: BoxFit.cover, alignment: Alignment.bottomCenter),
                const DecoratedBox(
                  decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.center, colors: [Color(0xCC0B3D2E), Color(0x000B3D2E)])),
                ),
                if (buka) const ColoredBox(color: Color(0x66000000)),
                SafeArea(
                  child: Column(children: [
                    const SizedBox(height: 20),
                    _logo(60),
                    const SizedBox(height: 16),
                    const Text('Assalamu\'alaikum', style: TextStyle(color: Colors.white, fontSize: 27, fontWeight: FontWeight.w700)),
                    const Text('Kampung Qur\'an Al Muawanah', style: TextStyle(color: Color(0xFFF2D48A), fontSize: 14, fontWeight: FontWeight.w700)),
                  ]),
                ),
              ]),
            ),
            if (buka)
              _lembar(context)
            else
              SafeArea(
                top: false,
                child: Padding(padding: const EdgeInsets.fromLTRB(20, 16, 20, 20), child: _tombolMasuk(const Key('buka'), () => setState(() => buka = true), 'Masuk')),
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
    'Beranda': 'home', 'Jadwal': 'calendar', 'Cari': 'search', 'Kabar': 'kabar', 'Riwayat': 'clock', 'Akun': 'user', 'Tim': 'users',
    'Kalender': 'calendar', 'Pantauan': 'eye', 'Data Master': 'grid', 'Daftar Akun': 'users', 'Hafalan': 'bookopen', 'Ananda': 'heart',
  };

  IsiBeranda? isi;
  String galatBeranda = '';
  List<String>? urutan; // susunan menu pilihan pengguna (tersimpan di HP ini)
  bool tugasSemua = false;

  @override
  void initState() {
    super.initState();
    if (!widget.p.wali) _muatBeranda();
  }

  ({int? skor, List<Map<String, dynamic>> video, List<Map<String, dynamic>> artikel})? kartu;

  Future<void> _muatBeranda() async {
    Data.muatKartu(widget.p.id).then((k) {
      if (mounted) setState(() => kartu = k);
    });
    try {
      final u = await bacaUrutan(widget.p.id);
      if (mounted) setState(() => urutan = u);
      final x = await Data.muatBeranda(widget.p);
      if (mounted) {
        setState(() {
          isi = x;
          galatBeranda = '';
        });
      }
    } catch (e) {
      debugPrint('beranda: $e');
      if (mounted) setState(() => galatBeranda = 'Tugas hari ini belum bisa dimuat. Periksa internet.');
    }
  }

  /// Sesudah kembali dari layar lain, angka dan tugas dibaca ulang.
  Future<void> _pergi(Widget layar) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => layar));
    if (mounted && !widget.p.wali) await _muatBeranda();
  }

  /// 7 menu + "Lainnya"; urutannya bisa diatur, sama dengan menuBeranda() di web.
  List<Menu> get _utama {
    final semua = widget.p.menu;
    final maks = semua.length <= 8 ? semua.length : 7;
    final pilih = [for (final l in urutan ?? const <String>[]) ...semua.where((m) => m.label == l)];
    return (pilih.isEmpty ? semua : pilih).take(maks).toList();
  }

  void _belum(String nama) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarBelumDipindah(nama: nama)));

  void _buka(String menu) {
    if (!widget.p.wali && (menu == 'Tahfidz' || menu == 'Halaqah Saya')) {
      _pergi(LayarTahfidz(idGuru: widget.p.id, namaGuru: widget.p.nama));
    } else {
      _belum(menu);
    }
  }

  Future<void> _atur() async {
    final hasil = await Navigator.of(context).push(MaterialPageRoute<List<String>>(builder: (_) => LayarAtur(semua: widget.p.menu, utama: _utama)));
    if (hasil == null) return;
    await simpanUrutan(widget.p.id, hasil);
    if (mounted) setState(() => urutan = hasil);
  }

  void _tugas(Tugas t) {
    final p = widget.p;
    if (t.tujuan.startsWith('absen:')) {
      _pergi(LayarAbsen(idGuru: p.id, namaGuru: p.nama, sesiAwal: t.tujuan.substring(6)));
    } else if (t.tujuan == 'ziyadah' || t.tujuan == 'tasmi') {
      _pergi(DaftarSetor(jenis: t.tujuan, idGuru: p.id, namaGuru: p.nama));
    } else {
      _belum(t.tujuan);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.p;
    return AnnotatedRegion(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        extendBody: true,
        body: ListView(key: const Key('beranda'), padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom + 96), children: tab == 'Akun' ? _akun(p) : _beranda(p)),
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
                      SvgPicture.string(ikonTab(_ikonTab[t]!), width: 23, height: 23,
                          colorFilter: ColorFilter.mode(tab == t ? const Color(0xFF0B5D3B) : const Color(0xFF34463C), BlendMode.srcIn)),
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
          style: IconButton.styleFrom(backgroundColor: const Color(0x33FFFFFF), fixedSize: const Size(42, 42)),
          icon: Icon(ikon, color: Colors.white),
        ),
      );

  Widget _kepala(Pengguna p) => Row(children: [
        _logo(44),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Assalamu\'alaikum', style: TextStyle(color: Color(0xFFEAF6EF), fontSize: 12.5, fontWeight: FontWeight.w600)),
            Text(p.nama, key: const Key('nama'), maxLines: 1, overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: Colors.white, fontSize: 14.5, fontWeight: FontWeight.w700)),
          ]),
        ),
        if (p.wali) _tombolKepala(Icons.search, 'Cari'),
        _tombolKepala(Icons.notifications_none, 'Notifikasi'),
      ]);

  List<Widget> _beranda(Pengguna p) {
    final utama = _utama;
    final lain = [for (final m in p.menu) if (!utama.contains(m)) m];
    final ringkas = lain.isNotEmpty && !semua;
    final tampil = ringkas ? [...utama, const Menu('Lainnya', 'lainnya', 'emerald')] : [...utama, ...lain];
    int angka(Menu m) => m.label == 'Lainnya' ? lain.fold(0, (n, x) => n + (isi?.lencana[x.label] ?? 0)) : (isi?.lencana[m.label] ?? 0);
    return [
      Stack(children: [
        Positioned(
          left: 0, right: 0, top: 0, height: MediaQuery.paddingOf(context).top + 130,
          child: const DecoratedBox(decoration: BoxDecoration(color: hijau, borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)))),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(12, MediaQuery.paddingOf(context).top + 6, 12, 0),
          child: Column(children: [_kepala(p), const SizedBox(height: 10), KartuSholat(buka: () => _belum('Jadwal Sholat'))]),
        ),
      ]),
      Container(
        margin: const EdgeInsets.fromLTRB(12, 20, 12, 0),
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 16),
        decoration: _kartu(),
        child: LayoutBuilder(builder: (context, batas) {
          final lebar = batas.maxWidth / 4;
          return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(
              padding: const EdgeInsets.only(left: 4, bottom: 12),
              child: Row(children: [
                const Expanded(child: Text('Menu', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: _tinta))),
                if (!p.wali)
                  InkWell(
                    key: const Key('atur'),
                    onTap: _atur,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Row(children: [
                        SvgPicture.string(ikonTab('sliders'), width: 15, height: 15, colorFilter: const ColorFilter.mode(hijau, BlendMode.srcIn)),
                        const SizedBox(width: 5),
                        const Text('Atur', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: hijau)),
                      ]),
                    ),
                  ),
              ]),
            ),
            Wrap(runSpacing: 16, children: [
              for (final m in tampil)
                SizedBox(width: lebar, child: _ubin(m, () => m.label == 'Lainnya' ? setState(() => semua = true) : _buka(m.label), angka(m))),
            ]),
          ]);
        }),
      ),
      if (!p.wali) ...[
        if (isi != null && isi!.tugas.isNotEmpty)
          KartuTugas(
            tugas: isi!.tugas,
            kini: Data.sekarang(),
            semua: tugasSemua,
            lihat: () => setState(() => tugasSemua = !tugasSemua),
            ketuk: _tugas,
            keadaan: p.peran.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains) ? () => _belum('Hari Ini') : null,
          ),
        KartuHariIni(buka: _belum),
        KartuKuis(skor: kartu?.skor, buka: () => _belum('Games Islami')),
        if (isi != null && isi!.laporan.isNotEmpty) _kartuLaporan(isi!.laporan),
        if (kartu != null && (kartu!.video.isNotEmpty || kartu!.artikel.isNotEmpty)) KartuKajian(video: kartu!.video, artikel: kartu!.artikel, buka: _belum),
        if (isi == null)
          Padding(
            padding: const EdgeInsets.all(16),
            child: galatBeranda.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : Column(children: [Text(galatBeranda), TextButton(onPressed: _muatBeranda, child: const Text('Coba lagi'))]),
          ),
      ],
    ];
  }

  Widget _kartuLaporan(List<Laporan> l) => InkWell(
        onTap: () => _belum('Laporan'),
        child: Container(
          margin: const EdgeInsets.fromLTRB(12, 13, 12, 0),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), gradient: const LinearGradient(colors: [Color(0xFF07402A), Color(0xFF0E6B45)])),
          child: Row(children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(color: const Color(0x22FFFFFF), borderRadius: BorderRadius.circular(12)),
              child: const Icon(Icons.calendar_today_outlined, size: 19, color: Color(0xFFF2C14E)),
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${l.first.judul} · terbit', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFFF2C14E))),
                Text(l.first.label, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: Colors.white)),
              ]),
            ),
            if (l.length > 1)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                decoration: BoxDecoration(color: const Color(0xFFF2C14E), borderRadius: BorderRadius.circular(10)),
                child: Text('${l.length} baru', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFF3B2A00))),
              ),
            const SizedBox(width: 8),
            const Icon(Icons.chevron_right, size: 20, color: Colors.white),
          ]),
        ),
      );

  Widget _ubin(Menu m, VoidCallback ketuk, int angka) => InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: ketuk,
        child: Column(children: [
          Stack(clipBehavior: Clip.none, children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(color: Color(warnaMuda[m.warna]!), borderRadius: BorderRadius.circular(18)),
              alignment: Alignment.center,
              child: SvgPicture.string(ikonSvg['${m.ikon}:${m.warna}']!, width: 34, height: 34),
            ),
            if (angka > 0)
              Positioned(
                top: -5,
                right: -6,
                child: Container(
                  key: Key('angka-${m.label}'),
                  constraints: const BoxConstraints(minWidth: 21),
                  height: 20,
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: const Color(0xFFD42E22), borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.white, width: 2)),
                  child: Text('${angka > 99 ? '99+' : angka}', style: const TextStyle(fontSize: 11, height: 1, fontWeight: FontWeight.w700, color: Colors.white)),
                ),
              ),
          ]),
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
    final n = Data.sekarangJalan();
    final s = statusSholat(n);
    String d2(int x) => x.toString().padLeft(2, '0');
    final sisa = '−${d2(s.sisa.inHours)}:${d2(s.sisa.inMinutes % 60)}:${d2(s.sisa.inSeconds % 60)}';
    const kecil = TextStyle(fontSize: 12.5, color: _redup, fontWeight: FontWeight.w600);
    return InkWell(
      onTap: widget.buka,
      child: Container(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 9),
        decoration: _kartu(garis: emas),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Text(fmtMasehi(n), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: _tinta))),
            Text(fmtHijriah(n), style: kecil),
          ]),
          const Divider(height: 12),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Menuju ${s.nama}${s.besok ? ' · besok' : ''} · Metro', style: kecil),
                Text.rich(TextSpan(children: [
                  TextSpan(text: s.jam, style: const TextStyle(fontSize: 30, height: 1.15, fontWeight: FontWeight.w800, color: Color(0xFF0B4A31))),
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

String ikonTab(String n) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${ikonGaris[n]}" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/// "Tugas hari ini": yang belum selesai didahulukan, 4 baris pertama lalu "Lihat semua".
class KartuTugas extends StatelessWidget {
  const KartuTugas({super.key, required this.tugas, required this.kini, required this.semua, required this.lihat, required this.ketuk, this.keadaan});
  final List<Tugas> tugas;
  final DateTime kini;
  final bool semua;
  final VoidCallback lihat;
  final void Function(Tugas) ketuk;
  final VoidCallback? keadaan;

  @override
  Widget build(BuildContext context) {
    final wajib = [for (final t in tugas) if (!t.info) t];
    final n = wajib.where((t) => t.ok).length;
    final urut = [...tugas.where((t) => !t.ok), ...tugas.where((t) => t.ok)];
    final beres = wajib.isNotEmpty && n == wajib.length;
    const pemisah = Color(0xFFEEF3F0);
    return Container(
      key: const Key('tugas'),
      margin: const EdgeInsets.fromLTRB(12, 13, 12, 0),
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      decoration: _kartu(garis: beres ? const Color(0xFFBFE3CF) : null),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(child: Text(beres ? 'Tugas hari ini beres' : 'Tugas hari ini', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color(0xFF0B3B26)))),
          Text('$n dari ${wajib.length} selesai', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF5B6F64))),
        ]),
        const SizedBox(height: 11),
        Row(children: [
          for (var i = 0; i < wajib.length; i++)
            Expanded(
              child: Container(
                height: 5,
                margin: EdgeInsets.only(left: i == 0 ? 0 : 4),
                decoration: BoxDecoration(color: i < n ? const Color(0xFF16A063) : const Color(0xFFE3ECE7), borderRadius: BorderRadius.circular(3)),
              ),
            ),
        ]),
        const SizedBox(height: 6),
        for (final (i, t) in (semua ? urut : urut.take(4).toList()).indexed) _baris(t, i > 0 ? pemisah : null),
        if (urut.length > 4)
          InkWell(
            key: const Key('tugas-semua'),
            onTap: lihat,
            child: Container(
              height: 44,
              alignment: Alignment.center,
              decoration: const BoxDecoration(border: Border(top: BorderSide(color: pemisah))),
              child: Text(semua ? 'Ringkas  ˄' : 'Lihat semua (${urut.length})  ˅', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: Color(0xFF0B6B3E))),
            ),
          ),
        if (keadaan != null)
          InkWell(
            onTap: keadaan,
            child: Container(
              height: 46,
              decoration: const BoxDecoration(border: Border(top: BorderSide(color: Color(0xFFE1EAE4)))),
              child: const Row(children: [
                Expanded(child: Text('Keadaan pondok hari ini', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF0B5D3B)))),
                Icon(Icons.chevron_right, size: 18, color: Color(0xFF0B5D3B)),
              ]),
            ),
          ),
      ]),
    );
  }

  Widget _baris(Tugas t, Color? garis) {
    int menit(String j) {
      final m = RegExp(r'(\d{1,2})[.:](\d{2})').firstMatch(j);
      return m == null ? 9999 : int.parse(m[1]!) * 60 + int.parse(m[2]!);
    }

    final lewat = !t.ok && !t.info && menit(t.jam) <= kini.hour * 60 + kini.minute;
    return InkWell(
      onTap: () => ketuk(t),
      child: Container(
        constraints: const BoxConstraints(minHeight: 56),
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 2),
        decoration: garis == null ? null : BoxDecoration(border: Border(top: BorderSide(color: garis))),
        child: Row(children: [
          Container(
            width: 24,
            height: 24,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: t.ok ? const Color(0xFF16A063) : (t.info ? const Color(0xFFFFF4DA) : null),
              border: Border.all(width: 2, color: t.ok ? const Color(0xFF16A063) : (t.info ? const Color(0xFFE2B04A) : const Color(0xFFB9CCC1))),
            ),
            child: t.ok
                ? const Icon(Icons.check, size: 15, color: Colors.white)
                : (t.info ? const Icon(Icons.star_border, size: 14, color: Color(0xFFB07A0A)) : null),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t.t, style: TextStyle(fontSize: 15, height: 1.3, fontWeight: t.ok ? FontWeight.w600 : FontWeight.w700, color: t.ok ? const Color(0xFF6B7F74) : const Color(0xFF10291D))),
              const SizedBox(height: 2),
              Text(t.s, style: const TextStyle(fontSize: 12.5, color: Color(0xFF5B6F64))),
            ]),
          ),
          if (menit(t.jam) < 1440)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: lewat ? const Color(0xFFFDECEA) : const Color(0xFFF1F5F2), borderRadius: BorderRadius.circular(8)),
              child: Text(t.jam, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: lewat ? const Color(0xFFB3261E) : const Color(0xFF5B6F64))),
            ),
        ]),
      ),
    );
  }
}
