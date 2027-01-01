import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import 'beranda.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'infaq.dart';
import 'kabar_infaq.dart';
import 'infaq_kabar.dart';
import 'isi_beranda.dart';
import 'kartu_beranda.dart';
import 'layar_bahasa.dart' show LayarBahasa;
import 'layar_absen.dart';
import 'kartu_sholat.dart';
import 'kepala_beranda.dart';
import 'layar_asisten.dart';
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
import 'layar_bantuan.dart' show ajakYangBaru;
import 'pembaruan.dart';
import 'layar_akun.dart' show IsiAkun, LayarRiwayatSaya;
import 'layar_artikel.dart';
import 'layar_fiqih.dart';
import 'layar_video.dart';
import 'layar_wali.dart';
import 'layar_mapel.dart';
import 'waktu.dart' show ymd;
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
import 'layar_situs.dart' show LayarInfaqAdmin;
import 'layar_tajwid.dart';
import 'layar_suara.dart';
import 'layar_tafsir.dart';
import 'layar_tahsin.dart';
import 'layar_yayasan.dart';
import 'lembar_absen.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'bagian_kuis.dart' show Mekar;
import 'hp.dart';
import 'tema.dart';
import 'menu.dart';
import 'nav_kecil.dart';
import 'menu_lainnya.dart';
import 'antrean.dart';
import 'bagian.dart' show pesan;
import 'layar_antrean.dart';
import 'sambungan.dart';



const _web = 'https://login.muawanahqu.com/';


class LayarUtama extends StatefulWidget {
  const LayarUtama({super.key, required this.p, required this.keluar});
  final Pengguna p;
  final Future<void> Function() keluar;

  @override
  State<LayarUtama> createState() => _LayarUtamaState();
}

class _LayarUtamaState extends State<LayarUtama> {
  String tab = 'Beranda';


  IsiBeranda? isi;
  String galatBeranda = '';
  List<String>? urutan; // susunan menu pilihan pengguna (tersimpan di HP ini)
  bool tugasSemua = false;
  late final _tugasLalu = int.tryParse(Hp.teks('mq:tugasLalu') ?? '') ?? 4; // untuk menyiapkan tempat "Tugas hari ini" sebelum dibaca

  @override
  void initState() {
    super.initState();
    tab = Tema.tabAwal;
    Tema.tabAwal = 'Beranda';
    if (!Data.contoh) {
      Future<void>.delayed(const Duration(milliseconds: 2500), () {
        if (mounted) ajakYangBaru(context).then((_) => mounted ? Pembaruan.kabari(context) : null);
      });
    }
    if (widget.p.wali) {
      bacaUrutan(widget.p.id, widget.p.menu).then((u) => mounted ? setState(() => urutan = u) : null);
      Data.muatKartu(widget.p.id).then((k) => mounted ? setState(() => kartu = k) : null);
      return;
    }
    BacaLaporan.i
      ..addListener(_segar)
      ..muat();
    _muatBeranda();
    Sambungan.pulih.addListener(_muatBeranda);
    Antrean.terkirim.addListener(_kabarTerkirim);
  }

  /// Isian yang sempat menunggu sinyal sudah sampai.
  void _kabarTerkirim() {
    final n = Antrean.terkirim.value - terkirim;
    terkirim = Antrean.terkirim.value;
    if (!mounted || n < 1) return;
    pesan(context, '$n isian yang menunggu sudah terkirim');
    _muatBeranda();
  }

  int terkirim = Antrean.terkirim.value;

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
      final u = await bacaUrutan(widget.p.id, widget.p.menu);
      if (mounted) setState(() => urutan = u);
      final x = await Data.muatBeranda(widget.p);
      if (mounted) {
        setState(() {
          isi = x;
          galatBeranda = '';
        });
        Hp.tulis('mq:tugasLalu', '${x.tugas.length}');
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
    final maks = maksMenu(context, semua.length);
    final pilih = [for (final l in urutan ?? const <String>[]) ...semua.where((m) => m.label == l)];
    return (pilih.isEmpty ? semua : pilih).take(maks).toList();
  }

  /// Tab selain Beranda dan Akun tampil di tempatnya, dengan tab bawah tetap terlihat.
  Widget? _layarTab(String t) => switch (t) {
        'Kabar' => const LayarKabar(),
        'Cari' => LayarCari(bukaMenu: _buka),
        'Riwayat' when !widget.p.wali => const LayarRiwayatSaya(),
        'Hafalan' when widget.p.wali => const LayarHafalanAnanda(),
        'Ananda' when widget.p.wali => const LayarAnanda(),
        'Pantauan' when !widget.p.wali => widget.p.sistem ? const LayarPantauServer() : const LayarPantauan(),
        'Kalender' when !widget.p.wali => const LayarKalender(),
        'Data Master' when !widget.p.wali => const LayarMaster(),
        'Tim' when !widget.p.wali => const LayarTim(),
        'Daftar Akun' when !widget.p.wali => const LayarDaftarAkun(),
        _ => null,
      };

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
    } else if (!widget.p.wali && menu == 'Asisten AI') {
      _pergi(LayarAsisten(bukaMenu: _buka));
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
    } else if (menu == 'Kamus Bahasa') {
      _pergi(const LayarBahasa());
    } else if (menu == 'Kitab') {
      _pergi(DenganAjakan(wali: widget.p.wali, child: const LayarFiqih()));
    } else if (menu == 'Tajwid') {
      _pergi(DenganAjakan(wali: widget.p.wali, child: const LayarTajwid()));
    } else if (menu == 'Akun Admin') {
      _pergi(const LayarAkunAdmin());
    } else if (menu == 'Pantauan Aplikasi') {
      _pergi(const LayarPantauServer());
    } else if (const {'Poster & Slogan', 'Suara Adzan', 'Tamu & Ulasan', 'Koreksi Kitab'}.contains(menu)) {
      if (!bukaKonten(context, menu)) _belum(menu);
    } else if (menu == 'Infaq') {
      // pengelola langsung ke data pemberi, bukan halaman membayar
      widget.p.konten ? _pergi(const LayarInfaqAdmin()) : _infaq();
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
      final hasil = await showModalBottomSheet<HasilKirim>(context: context, isScrollControlled: true, builder: (_) => LembarAbsen(h: h, sesi: sesi));
      if (hasil == null || !mounted) return;
      final baru = hasil == HasilKirim.terkirim || hasil == HasilKirim.antre, teks = pesanAbsen(h, sesi, hasil);
      if (baru) HapticFeedback.mediumImpact();
      ScaffoldMessenger.of(context)
        ..clearSnackBars()
        ..showSnackBar(SnackBar(
          duration: const Duration(milliseconds: 4500),
          content: Row(children: [
            Icon(baru ? Icons.check_circle : Icons.info_outline, color: const Color(0xFFF7D78C)),
            const SizedBox(width: 10),
            Expanded(child: Text(teks)),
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
    } else if (t.tujuan.startsWith('ganti')) {
      // tugas ustadz lain yang digantikan hari ini: dibuka langsung ke halaqah atau kelasnya
      final x = t.tujuan.split(':'), hari = ymd(Data.sekarang());
      _pergi(switch (x[0]) {
        'gantiabsen' => LayarAbsen(idGuru: p.id, namaGuru: p.nama, halaqah: x[1], sesiAwal: x[2]),
        'gantihalaqah' => LayarTahfidz(idGuru: p.id, namaGuru: p.nama, halaqah: x[1]),
        'gantijurnal' => LayarJurnal(mapel: x[3], jid: x[1], kelas: x[2], tanggal: hari),
        _ => LayarAbsenKelas(mapel: x[3], jid: x[1], kelas: x[2], tanggal: hari),
      });
    } else if (t.tujuan == 'Mutaba\'ah') {
      _pergi(const LayarMutabaah());
    } else if (t.tujuan.startsWith('kelas:')) {
      final x = t.tujuan.split(':');
      _pergi(LayarAbsenKelas(mapel: x[3], jid: x[1], kelas: x[2], tanggal: ymd(Data.sekarang())));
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
    Sambungan.pulih.removeListener(_muatBeranda);
    Antrean.terkirim.removeListener(_kabarTerkirim);
    gulir.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.p;
    final beranda = tab == 'Beranda', layarTab = _layarTab(tab), mengetik = layarTab != null && MediaQuery.viewInsetsOf(context).bottom > 0;
    return PopScope(
      canPop: tab == 'Beranda',
      onPopInvokedWithResult: (sudah, _) {
        if (!sudah) _pilihTab('Beranda');
      },
      child: AnnotatedRegion(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        backgroundColor: Tema.gelap ? const Color(0xFF111B16) : beranda ? Colors.white : const Color(0xFFF3F6F4),
        extendBody: true, // isi lewat di belakang tab bawah yang mengambang
        body: PudarGanti(kunci: tab, child: layarTab != null ? DalamTab(child: KeyedSubtree(key: ValueKey('isi-$tab'), child: layarTab)) : Builder(builder: (context) => Stack(children: [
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
                padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom + 12),
                children: beranda ? _beranda(p) : _akun(p),
              ),
            ),
          ),
          if (beranda) const Positioned(left: 0, right: 0, top: 0, child: LatarJam()),
          Positioned(left: 0, right: 0, top: 0, child: BilahRingkas(
              tampil: beranda && ringkasKepala,
              buka: () => gulir.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut),
            )),
          if (beranda && p.umum) KabarInfaq(buka: _infaq),
        ]))),
        bottomNavigationBar: mengetik ? null : Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (beranda && !p.wali && isi != null && isi!.tugas.isNotEmpty) NavKecil(child: BilahTugas(tugas: isi!.tugas, kini: Data.sekarang(), ketuk: _tugas)),
          const MurottalKecil(),
          NavKecil(child: TabBawah(tab: p.tab, aktif: tab, pilih: _pilihTab, titik: kabarBaru && tab != 'Kabar' ? 'Kabar' : '')),
        ]),
      ),
    ));
  }

  void _pilihTab(String t) {
    if (t != 'Beranda' && t != 'Akun' && _layarTab(t) == null) return _belum(t);
    if (t == tab && t == 'Kabar') KabarData.muat(ulang: true);
    if (t == 'Beranda' && tab != 'Beranda' && !widget.p.wali) _muatBeranda();
    if (t == 'Kabar') kabarBaru = false;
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
    final ringkas = lain.isNotEmpty, pimpinan = p.peran.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains);
    final tampil = ringkas ? [...utama, const Menu('Lainnya', 'lainnya', 'emerald')] : [...utama, ...lain];
    int satu(Menu m) => m.label == 'Laporan' ? _laporanBaru.length : isi?.lencana[m.label] ?? 0;
    int angka(Menu m) => m.label == 'Lainnya' ? lain.fold(0, (n, x) => n + satu(x)) : satu(m);
    return [
      Stack(children: [
        Positioned(left: 0, right: 0, top: 0, child: LatarKepala(tinggi: MediaQuery.paddingOf(context).top + 112)),
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          BarisKepala(p: p, buka: _buka),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: KartuSholat(buka: () => _pergi(const LayarSholat()))),
        ]),
      ]),
      BagianMenu(
        tampil: tampil,
        angka: angka,
        ketuk: (m) => m.label == 'Lainnya' ? bukaLainnya(context, menu: lain, angka: satu, ketuk: (x) => _buka(x.label)) : _buka(m.label),
        atur: _atur,
      ),
      pemisahBagian,
      if (p.umum) SpandukInfaq(buka: _infaq),
      if (p.wali) ...[
        pemisahBagian,
        KartuAnanda(keTab: _pilihTab),
        MomenAnanda(sid: p.id.substring(2), nama: p.nama.split(' ').first),
        pemisahBagian,
        const KartuHariIni(),
        pemisahBagian,
        KartuKuis(skor: KuisBersama.hasil(putaranKuis(Data.sekarang()).putaran)?.skor ?? kartu?.skor, buka: () => _pergi(const LayarKuisBersama())),
        if (kartu != null && (kartu!.video.isNotEmpty || kartu!.artikel.isNotEmpty)) ...[
          pemisahBagian,
          KartuKajian(video: kartu!.video, artikel: kartu!.artikel, buka: _buka),
        ],
      ] else ...[
        const BarStatus(['staffEdit', 'santriEdit', 'halaqahEdit', 'kalender', 'izin', 'setoran', 'absenHalaqah', 'absenKelas', 'mutabaah'], tepi: EdgeInsets.fromLTRB(16, 12, 16, 0)),
        pemisahBagian,
        // tempatnya disiapkan sejak awal, lalu tugasnya memudar masuk: kartu di bawahnya tidak terdorong
        Mekar(
          child: AnimatedSwitcher(
            duration: gerak(context, 260),
            layoutBuilder: (kini, lama) => Stack(alignment: Alignment.topCenter, children: [for (final w in lama) Positioned(top: 0, left: 0, right: 0, child: w), if (kini != null) kini]),
            child: isi == null
                ? galatBeranda.isEmpty
                    ? (_tugasLalu == 0 ? const SizedBox(key: ValueKey('kosong'), width: double.infinity) : Column(key: const ValueKey('bayangan'), children: [BayanganTugas(banyak: _tugasLalu), pemisahBagian]))
                    : Padding(
                        key: const ValueKey('galat'),
                        padding: const EdgeInsets.all(16),
                        child: Column(children: [Text(galatBeranda, textAlign: TextAlign.center), const SizedBox(height: 8), FilledButton.tonal(onPressed: _muatBeranda, child: const Text('Coba lagi'))]),
                      )
                : isi!.tugas.isEmpty
                    ? pimpinan
                        ? Column(key: const ValueKey('keadaan'), children: [BarisKeadaan(buka: () => _buka('Hari Ini')), pemisahBagian])
                        : const SizedBox(key: ValueKey('kosong'), width: double.infinity)
                    : Column(key: const ValueKey('isi'), children: [
                        BagianTugas(
            tugas: isi!.tugas,
            kini: Data.sekarang(),
            semua: tugasSemua,
            lihat: () => setState(() => tugasSemua = !tugasSemua),
            ketuk: _tugas,
            keadaan: pimpinan ? () => _buka('Hari Ini') : null,
          ),
                        pemisahBagian,
                      ]),
          ),
        ),
        const KartuHariIni(),
        if (p.umum) ...[
          pemisahBagian,
          KartuKuis(skor: KuisBersama.hasil(putaranKuis(Data.sekarang()).putaran)?.skor ?? kartu?.skor, buka: () => _pergi(const LayarKuisBersama())),
        ],
        if (_laporanBaru.isNotEmpty) KartuLaporan(laporan: _laporanBaru, buka: () => _pergi(LayarSatuLaporan(jenis: _laporanBaru.first.jenis, label: _laporanBaru.first.label))),
        if (p.umum && kartu != null && (kartu!.video.isNotEmpty || kartu!.artikel.isNotEmpty)) ...[
          pemisahBagian,
          KartuKajian(video: kartu!.video, artikel: kartu!.artikel, buka: _buka),
        ],
      ],
    ];
  }

  List<Widget> _akun(Pengguna p) => [IsiAkun(p: p, keluar: widget.keluar, buka: _buka)];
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

