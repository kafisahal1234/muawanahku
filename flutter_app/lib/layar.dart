import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import 'beranda.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'infaq.dart';
import 'infaq_kabar.dart';
import 'isi_beranda.dart';
import 'kartu_beranda.dart';
import 'layar_absen.dart';
import 'kartu_sholat.dart';
import 'kepala_beranda.dart';
import 'layar_asrama.dart';
import 'layar_atur.dart';
import 'layar_ceklis.dart';
import 'layar_cari.dart' show LayarCari;
import 'layar_info.dart';
import 'kabar.dart';
import 'kuis.dart' show KuisBersama, MainKuis;
import 'harian.dart' show putaranKuis;
import 'layar_kuis.dart';
import 'layar_kabar.dart';
import 'layar_kalender.dart';
import 'layar_kesantrian.dart';
import 'layar_akun.dart' show IsiAkun, LayarRiwayatSaya;
import 'layar_artikel.dart';
import 'layar_fiqih.dart';
import 'layar_video.dart';
import 'layar_wali.dart';
import 'layar_mapel.dart';
import 'layar_master.dart';
import 'layar_mutabaah.dart';
import 'layar_notif.dart' show LayarKotak;
import 'layar_dzikir.dart';
import 'layar_hari_ini.dart';
import 'layar_kinerja.dart';
import 'layar_kurikulum.dart';
import 'layar_laporan.dart';
import 'layar_pantauan.dart';
import 'layar_pengelolaan.dart';
import 'layar_profil.dart';
import 'layar_quran.dart';
import 'layar_rapor.dart';
import 'layar_santri.dart';
import 'layar_saran.dart';
import 'layar_sehat.dart';
import 'layar_setoran.dart';
import 'layar_sholat.dart';
import 'layar_tajwid.dart';
import 'layar_suara.dart';
import 'layar_tafsir.dart';
import 'layar_tahsin.dart';
import 'layar_yayasan.dart';
import 'lembar_absen.dart';
import 'tema.dart';
import 'menu.dart';



const _web = 'https://login.muawanahqu.com/';

class LayarMasuk extends StatefulWidget {
  const LayarMasuk({super.key, required this.sibuk, required this.galat, required this.masuk, this.kembali});
  final VoidCallback? kembali; // ke Beranda tamu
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

  late bool buka = widget.kembali != null;

  InputDecoration _isian(String petunjuk, IconData ikon, {Widget? akhir}) {
    final tepi = OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Wg(0xFFDCE5DF)));
    return InputDecoration(
      hintText: petunjuk,
      prefixIcon: Icon(ikon, color: const Wt(0xFF5E7266), size: 21),
      suffixIcon: akhir,
      filled: true,
      fillColor: const Wl(0xFFF2F6F3),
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
        decoration: const BoxDecoration(color: Wl(0xFFF9FCFA), borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Center(child: Container(width: 40, height: 5, decoration: BoxDecoration(color: const Wl(0xFFC9D3CD), borderRadius: BorderRadius.circular(3)))),
          Row(children: [
            const Expanded(child: Text('Masuk', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
            IconButton(key: const Key('tutup-masuk'), tooltip: 'Tutup', onPressed: widget.kembali ?? () => setState(() => buka = false), icon: const Icon(Icons.close)),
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
              decoration: BoxDecoration(color: const Wl(0xFFFDE5E2), borderRadius: BorderRadius.circular(12)),
              child: Text(widget.galat, style: const TextStyle(color: Wt(0xFF8F2018), fontSize: 13, fontWeight: FontWeight.w700)),
            ),
          const SizedBox(height: 12),
          _tombolMasuk(const Key('masuk'), widget.sibuk ? null : _kirim, widget.sibuk ? 'Memeriksa…' : 'Masuk'),
        ]),
      );

  @override
  Widget build(BuildContext context) => PopScope(
      canPop: widget.kembali == null,
      onPopInvokedWithResult: (sudah, _) => sudah ? null : widget.kembali?.call(),
      child: AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Scaffold(
          backgroundColor: Warna.kartu,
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
                    logoAplikasi(60),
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
      ));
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


  IsiBeranda? isi;
  String galatBeranda = '';
  List<String>? urutan; // susunan menu pilihan pengguna (tersimpan di HP ini)
  bool tugasSemua = false;

  @override
  void initState() {
    super.initState();
    tab = Tema.tabAwal;
    Tema.tabAwal = 'Beranda';
    if (widget.p.wali) {
      bacaUrutan(widget.p.id).then((u) => mounted ? setState(() => urutan = u) : null);
      Data.muatKartu(widget.p.id).then((k) => mounted ? setState(() => kartu = k) : null);
      return;
    }
    BacaLaporan.i
      ..addListener(_segar)
      ..muat();
    _muatBeranda();
  }

  void _segar() {
    if (mounted) setState(() {});
  }

  ({int? skor, List<Map<String, dynamic>> video, List<Map<String, dynamic>> artikel})? kartu;

  bool kabarBaru = false;

  Future<void> _muatBeranda() async {
    KabarData.adaBaru().then((v) {
      if (mounted && v != kabarBaru) setState(() => kabarBaru = v);
    });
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
    final r = widget.p.peran, yayasan = r.contains('yayasan') && !r.contains('mudir'), hanyaMudir = r.contains('mudir');
    final yy = yayasan && !widget.p.wali ? const ['Tahfidz', 'Kurikulum', 'Kesantrian', 'Ustadz & Guru'].indexOf(menu) : -1;
    if (yy >= 0) {
      _pergi(LayarYayasan(menu: yy));
    } else if (!widget.p.wali && menu == 'Tahfidz' && r.contains('mudir')) {
      _pergi(const LayarPengelolaan(pantauSaja: true));
    } else if (!widget.p.wali && menu == 'Pengelolaan Tahfidz') {
      _pergi(const LayarPengelolaan());
    } else if (!widget.p.wali && menu == 'Kurikulum') {
      _pergi(LayarKurikulum(pantauSaja: hanyaMudir && !r.contains('wadir_kurikulum')));
    } else if (!widget.p.wali && menu == 'Data Master') {
      _pergi(const LayarMaster());
    } else if (!widget.p.wali && menu == 'Tim') {
      _pergi(const LayarTim());
    } else if (!widget.p.wali && menu == 'Daftar Akun') {
      _pergi(const LayarDaftarAkun());
    } else if (!widget.p.wali && menu == 'Kalender') {
      _pergi(const LayarKalender());
    } else if (!widget.p.wali && (menu == 'Pantauan Santri' || menu == 'Pantauan')) {
      _pergi(const LayarPantauan());
    } else if (!widget.p.wali && (menu == 'Tahfidz' || menu == 'Halaqah Saya')) {
      _pergi(LayarTahfidz(idGuru: widget.p.id, namaGuru: widget.p.nama));
    } else if (!widget.p.wali && _mapelDari(menu) != null) {
      _pergi(LayarMapel(mapel: _mapelDari(menu)!));
    } else if (!widget.p.wali && menu == 'Asrama Saya') {
      _pergi(const LayarAsrama());
    } else if (!widget.p.wali && menu == 'Kesantrian') {
      _pergi(const LayarKesantrian());
    } else if (!widget.p.wali && menu == 'Hari Ini') {
      _pergi(const LayarHariIni());
    } else if (!widget.p.wali && menu == 'Laporan') {
      _pergi(const LayarLaporan());
    } else if (!widget.p.wali && menu == 'Kinerja') {
      _pergi(const LayarKinerja());
    } else if (!widget.p.wali && menu == 'Rapor') {
      _pergi(const LayarRapor());
    } else if (!widget.p.wali && menu == 'Cek Kesehatan') {
      _pergi(const LayarCekSehat());
    } else if (!widget.p.wali && menu == 'Ujian Iqro\'') {
      _pergi(const LayarUjianIqra());
    } else if (widget.p.wali && menu == 'Izin') {
      _pergi(const LayarIzinWali());
    } else if (widget.p.wali && menu == 'Hafalan') {
      _pergi(const LayarHafalanAnanda());
    } else if (widget.p.wali && menu == 'Ananda') {
      _pergi(const LayarAnanda());
    } else if (!widget.p.wali && menu == 'Saran & Survei Wali') {
      _pergi(const LayarSaranPimpinan());
    } else if (!widget.p.wali && menu == 'Data Alumni') {
      _pergi(const LayarAlumni());
    } else if (menu == 'Kabar') {
      _pergi(const LayarKabar()).then((_) => mounted ? setState(() => kabarBaru = false) : null);
    } else if (menu == 'Cari') {
      _pergi(LayarCari(bukaMenu: _buka));
    } else if (!widget.p.wali && menu == 'Riwayat') {
      _pergi(const LayarRiwayatSaya());
    } else if (menu == 'Notifikasi') {
      _pergi(const LayarKotak());
    } else if (menu == 'Info Pondok') {
      _pergi(const LayarDokumen());
    } else if (menu == 'Al-Qur\'an') {
      _pergi(const LayarQuran());
    } else if (menu == 'Tafsir' || menu == 'Terjemah & Tafsir') {
      _pergi(const LayarCariTafsir());
    } else if (menu == 'Dzikir & Doa') {
      _pergi(const LayarDzikir());
    } else if (menu == 'Fiqih & Kitab') {
      _pergi(DenganAjakan(wali: widget.p.wali, child: const LayarFiqih()));
    } else if (menu == 'Tajwid & Iqra') {
      _pergi(DenganAjakan(wali: widget.p.wali, child: const LayarTajwid()));
    } else if (menu == 'Jadwal Sholat') {
      _pergi(const LayarSholat());
    } else if (menu == 'Video Islami' || menu == 'Video') {
      _pergi(const LayarVideo());
    } else if (menu == 'Artikel Islami' || menu == 'Artikel') {
      _pergi(const LayarArtikel());
    } else if (menu == 'Games Islami') {
      // Games mode Balita dan Anak-anak: tanpa ajakan infaq
      _pergi(const {'balita', 'anak'}.contains(MainKuis.mode) ? const LayarKuis() : DenganAjakan(wali: widget.p.wali, child: const LayarKuis()));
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

  bool membukaAbsen = false;

  /// Lembar absen langsung dari Beranda. Sudah diisi atau gagal dimuat: buka layar absen biasa.
  Future<void> _absenCepat(String sesi, {required bool sudah}) async {
    final p = widget.p;
    void layar() => _pergi(LayarAbsen(idGuru: p.id, namaGuru: p.nama, sesiAwal: sesi));
    if (sudah) return layar();
    if (membukaAbsen) return;
    membukaAbsen = true;
    try {
      final h = await Data.muatHalaqah(p.id);
      if (!mounted) return;
      if (h == null || !h.sesi.contains(sesi) || h.santri.isEmpty || await Data.absenTersimpan(h, sesi) != null) return layar();
      if (!mounted) return;
      final baru = await showModalBottomSheet<bool>(context: context, isScrollControlled: true, builder: (_) => LembarAbsen(h: h, sesi: sesi));
      if (baru == null || !mounted) return;
      if (baru) HapticFeedback.mediumImpact();
      ScaffoldMessenger.of(context)
        ..clearSnackBars()
        ..showSnackBar(SnackBar(
          duration: const Duration(milliseconds: 4500),
          content: Row(children: [
            Icon(baru ? Icons.check_circle : Icons.info_outline, color: const Color(0xFFF7D78C)),
            const SizedBox(width: 10),
            Expanded(child: Text(baru ? 'Absen $sesi tersimpan' : 'Absen $sesi sudah diisi lebih dulu. Isian Anda tidak disimpan.')),
          ]),
          action: SnackBarAction(label: 'Lihat', onPressed: layar),
          persist: false,
        ));
      await _muatBeranda();
    } catch (e) {
      debugPrint('absen cepat: $e');
      if (mounted) layar();
    } finally {
      membukaAbsen = false;
    }
  }

  /// "Mapel IT" → id mapel yang diampu dengan nama itu.
  String? _mapelDari(String menu) {
    for (final (m, _) in widget.p.ajar) {
      final nama = (mapelBawaan[m] ?? m).replaceFirst('Pendidikan ', '').replaceFirst('Bahasa ', 'B. ');
      if (menu == 'Mapel $nama') return m;
    }
    return null;
  }

  void _tugas(Tugas t) {
    final p = widget.p;
    if (t.tujuan.startsWith('absen:')) {
      _absenCepat(t.tujuan.substring(6), sudah: t.ok);
    } else if (t.tujuan == 'ziyadah' || t.tujuan == 'tasmi') {
      _pergi(DaftarSetor(jenis: t.tujuan, idGuru: p.id, namaGuru: p.nama));
    } else if (t.tujuan == 'Mutaba\'ah') {
      _pergi(const LayarMutabaah());
    } else if (t.tujuan == 'Absen kelas' && p.ajar.isNotEmpty) {
      _pergi(LayarMapel(mapel: p.ajar.first.$1));
    } else if (t.tujuan == 'Ceklis musyrif') {
      _pergi(const LayarCeklis());
    } else if (t.tujuan == 'Alpa berturut-turut') {
      _pergi(const LayarAlpa());
    } else if (t.tujuan == 'Kinerja tahfidz') {
      _pergi(const LayarKinerja());
    } else if (t.tujuan == 'Rekap izin guru') {
      _pergi(const LayarRekapIzinGuru());
    } else {
      _buka(t.tujuan);
    }
  }

  final gulir = ScrollController();
  bool ringkasKepala = false;

  @override
  void dispose() {
    BacaLaporan.i.removeListener(_segar);
    gulir.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.p;
    final beranda = tab != 'Akun';
    return AnnotatedRegion(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        backgroundColor: Warna.kartu,
        body: Stack(children: [
          NotificationListener<ScrollUpdateNotification>(
            onNotification: (n) {
              if (n.metrics.axis != Axis.vertical) return false;
              final r = beranda && n.metrics.pixels > 130;
              if (r != ringkasKepala) setState(() => ringkasKepala = r);
              return false;
            },
            child: RefreshIndicator(
              onRefresh: () async {
                if (!p.wali) await _muatBeranda();
              },
              child: ListView(
                key: const Key('beranda'),
                controller: gulir,
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.only(bottom: 16),
                children: beranda ? _beranda(p) : _akun(p),
              ),
            ),
          ),
          Positioned(left: 0, right: 0, top: 0, child: BilahRingkas(
              tampil: beranda && ringkasKepala,
              buka: () => gulir.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut),
            )),
        ]),
        bottomNavigationBar: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (beranda) PitaPemberi(buka: _infaq),
          if (beranda && !p.wali && isi != null && isi!.tugas.isNotEmpty) BilahTugas(tugas: isi!.tugas, kini: Data.sekarang(), ketuk: _tugas),
          const MurottalKecil(),
          TabBawah(tab: p.tab, aktif: tab, pilih: _pilihTab, titik: kabarBaru ? 'Kabar' : ''),
        ]),
      ),
    );
  }

  void _pilihTab(String t) {
    if (t != 'Beranda' && t != 'Akun') return const ['Hafalan', 'Ananda', 'Pantauan', 'Kalender', 'Data Master', 'Tim', 'Daftar Akun', 'Cari', 'Riwayat', 'Kabar'].contains(t) ? _buka(t) : _belum(t);
    setState(() {
      tab = t;
      ringkasKepala = false;
    });
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  void _infaq() => _pergi(LayarInfaq(wali: widget.p.wali));

  List<Laporan> get _laporanBaru => [for (final x in isi?.laporan ?? const <Laporan>[]) if (!BacaLaporan.i.sudah(x.jenis, x.label)) x];

  List<Widget> _beranda(Pengguna p) {
    final utama = _utama;
    final lain = [for (final m in p.menu) if (!utama.contains(m)) m];
    final ringkas = lain.isNotEmpty && !semua;
    final tampil = ringkas ? [...utama, const Menu('Lainnya', 'lainnya', 'emerald')] : [...utama, ...lain];
    int satu(Menu m) => m.label == 'Laporan' ? _laporanBaru.length : isi?.lencana[m.label] ?? 0;
    int angka(Menu m) => m.label == 'Lainnya' ? lain.fold(0, (n, x) => n + satu(x)) : satu(m);
    return [
      Stack(children: [
        Positioned(left: 0, right: 0, top: 0, child: LatarKepala(tinggi: MediaQuery.paddingOf(context).top + 108)),
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          BarisKepala(p: p, buka: _buka),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: KartuSholat(buka: () => _pergi(const LayarSholat()))),
        ]),
      ]),
      BagianMenu(
        tampil: tampil,
        angka: angka,
        ketuk: (m) => m.label == 'Lainnya' ? setState(() => semua = true) : _buka(m.label),
        atur: _atur,
      ),
      pemisahBagian,
      SpandukInfaq(buka: _infaq),
      if (p.wali) ...[
        pemisahBagian,
        KartuAnanda(keTab: _pilihTab),
        MomenAnanda(sid: p.id.substring(2), nama: p.nama.split(' ').first),
        pemisahBagian,
        KartuHariIni(buka: _buka),
        pemisahBagian,
        KartuKuis(skor: KuisBersama.hasil(putaranKuis(Data.sekarang()).putaran)?.skor ?? kartu?.skor, buka: () => _pergi(const LayarKuisBersama())),
        if (kartu != null && (kartu!.video.isNotEmpty || kartu!.artikel.isNotEmpty)) ...[
          pemisahBagian,
          KartuKajian(video: kartu!.video, artikel: kartu!.artikel, buka: _buka),
        ],
      ] else ...[
        pemisahBagian,
        if (isi != null && isi!.tugas.isNotEmpty) ...[
          BagianTugas(
            tugas: isi!.tugas,
            kini: Data.sekarang(),
            semua: tugasSemua,
            lihat: () => setState(() => tugasSemua = !tugasSemua),
            ketuk: _tugas,
            keadaan: p.peran.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains) ? () => _buka('Hari Ini') : null,
          ),
          pemisahBagian,
        ],
        if (isi == null)
          Padding(
            padding: const EdgeInsets.all(16),
            child: galatBeranda.isEmpty
                ? const Center(child: CircularProgressIndicator(semanticsLabel: 'Memuat tugas hari ini'))
                : Column(children: [Text(galatBeranda, textAlign: TextAlign.center), const SizedBox(height: 8), FilledButton.tonal(onPressed: _muatBeranda, child: const Text('Coba lagi'))]),
          ),
        KartuHariIni(buka: _buka),
        pemisahBagian,
        KartuKuis(skor: KuisBersama.hasil(putaranKuis(Data.sekarang()).putaran)?.skor ?? kartu?.skor, buka: () => _pergi(const LayarKuisBersama())),
        if (_laporanBaru.isNotEmpty) KartuLaporan(laporan: _laporanBaru, buka: () => _buka('Laporan')),
        if (kartu != null && (kartu!.video.isNotEmpty || kartu!.artikel.isNotEmpty)) ...[
          pemisahBagian,
          KartuKajian(video: kartu!.video, artikel: kartu!.artikel, buka: _buka),
        ],
      ],
    ];
  }

  List<Widget> _akun(Pengguna p) => [
        Container(
          padding: const EdgeInsets.only(bottom: 12),
          decoration: const BoxDecoration(color: hijau, borderRadius: BorderRadius.vertical(bottom: Radius.circular(30))),
          child: BarisKepala(p: p, buka: _buka),
        ),
        IsiAkun(p: p, keluar: widget.keluar, buka: _buka),
      ];
}

class LayarBelumDipindah extends StatelessWidget {
  const LayarBelumDipindah({super.key, required this.nama});
  final String nama;

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Kepala(judul: nama),
          Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const Text('Menu ini belum dipindahkan ke aplikasi ini. Untuk sekarang pakai versi web.'),
            const SizedBox(height: 16),
            FilledButton(onPressed: () => launchUrl(Uri.parse(_web), mode: LaunchMode.externalApplication), child: const Text('Buka MuawanahQu web')),
          ]),
        ),
        ]),
      );
}

