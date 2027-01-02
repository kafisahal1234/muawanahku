
import 'dart:async';

import 'adzan.dart';
import 'lokasi_sholat.dart';
import 'antrean.dart';
import 'bahasa.dart' show Bahasa;
import 'bekal.dart';
import 'catat.dart';
import 'data.dart';
import 'google_masuk.dart';
import 'hp.dart';
import 'layar.dart';
import 'kunci.dart';
import 'kinerja.dart' show pasangKinerja;
import 'layar_kesantrian.dart' show daftarkanLayarUbah;
import 'layar_sholat.dart';
import 'layar_masuk.dart';
import 'layar_notif.dart' show LayarRinciNotif, layarNotif;
import 'layar_tamu.dart';
import 'layar_video.dart';
import 'material.dart';
import 'memori.dart';
import 'pemutar_video.dart';
import 'lupa_sandi.dart' show SandiEmail;
import 'push.dart';
import 'sambungan.dart';
import 'tamu.dart' show KabarTamu;
import 'sambutan.dart';
import 'tema.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Memori.atur();
  await Data.mulai();
  await Hp.siap();
  Catat.pasangGalat();
  daftarkanLayarUbah();
  pasangKinerja();
  await pasangLokasi();
  await AturHuruf.muat();
  await Tema.muat();
  await Bahasa.muat();
  Adzan.saluran.setMethodCallHandler((p) async {
    if (p.method == 'segarkanLokasi') await segarkanLokasi(hemat: true); // aplikasinya masih hidup di belakang layar
  });
  runApp(const Aplikasi());
  WidgetsBinding.instance.addPostFrameCallback((_) => Adzan.siap().then((_) => segarkanLokasi()));
  Catat.mulai();
}

/// Dijalankan Android tanpa layar saat aplikasi ditutup (uji/adzan/LokasiLatar.kt), hanya bila orangnya menyalakan "Perbarui di latar belakang".
@pragma('vm:entry-point')
Future<void> lokasiLatar() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await pasangLokasi();
    await Adzan.siapLatar();
    await segarkanLokasi(hemat: true);
    await Adzan.pasang(); // sekalian memperpanjang jadwal 60 harinya
  } finally {
    await Adzan.saluran.invokeMethod<void>('latarSelesai');
  }
}

GlobalKey<NavigatorState> _navigasi = GlobalKey();

const _pernah = 'mk_pernah_masuk';

class Aplikasi extends StatefulWidget {
  const Aplikasi({super.key});

  @override
  State<Aplikasi> createState() => _AplikasiState();
}

class _AplikasiState extends State<Aplikasi> with WidgetsBindingObserver {
  bool memuat = true, sibuk = false, berhasil = false, diMasuk = false; // diMasuk: layar masuk dibuka dari Beranda tamu
  Pengguna? pengguna;
  String galat = '';

  /// Animasi sambutan yang sedang tampil: 'buka' saat aplikasi dibuka, 'masuk' sesudah masuk akun, null = tidak ada.
  String? sambutan = 'buka';
  bool bolehIsi = false; // layar di belakang sambutan baru dibangun sesudah gerakannya selesai
  Completer<void>? _gerakMasuk;

  void _sambutanDiam() {
    _gerakMasuk?.complete();
    _gerakMasuk = null;
    if (mounted && !bolehIsi) setState(() => bolehIsi = true);
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Tema.pilihan.addListener(_tema);
    Bahasa.kini.addListener(_bahasa);
    Tema.gelap = Tema.hitung(WidgetsBinding.instance.platformDispatcher.platformBrightness);
    Luring.akunBerubah = _akunBerubah;
    Push.diketuk.addListener(_bukaNotif);
    _lanjutkan();
  }

  /// Hasil pemeriksaan ulang sesudah sambungan pulih: akun dikeluarkan (null) atau perannya berubah.
  void _akunBerubah(Pengguna? baru) {
    if (!mounted || pengguna == null) return;
    PemutarVideo.tutup();
    Toko.i.tutup();
    _navigasi.currentState?.popUntil((r) => r.isFirst);
    setState(() {
      pengguna = baru;
      if (baru == null) {
        diMasuk = true;
        galat = 'Akun ini sudah dikeluarkan dari server. Silakan masuk lagi.';
      }
    });
    if (baru == null) Adzan.siap();
  }

  /// Notifikasi di layar HP diketuk: langsung ke halamannya. Bila akunnya belum masuk, ditunggu sampai masuk.
  void _bukaNotif() {
    final x = Push.diketuk.value;
    if (x == null || pengguna == null || memuat || !mounted) return;
    Push.diketuk.value = null;
    if (sambutan == 'buka') setState(() { sambutan = null; bolehIsi = true; }); // yang dituju notifikasinya, bukan pembukanya
    WidgetsBinding.instance.addPostFrameCallback((_) => _navigasi.currentState?.push(MaterialPageRoute<void>(builder: (_) => layarNotif(x) ?? LayarRinciNotif(x: x))));
  }

  /// Yang berjalan sendiri sesudah akun terbuka: alamat notifikasi HP dan tautan Google. Tidak pernah menahan layar.
  void _sesudahMasuk() {
    BekalData.mulai();
    _bukaNotif();
    Adzan.siap(tamu: false); // jadwal tamu berganti menjadi jadwal akun
    Push.mulai();
    Google.sesudahMasuk();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) {
      Bekal.istirahat();
      Catat.latar();
    }
    if (state == AppLifecycleState.resumed) {
      Bekal.mulai();
      Catat.tampil();
      unawaited(Adzan.lanjut());
      unawaited(segarkanLokasi());
    }
    if (state != AppLifecycleState.resumed || pengguna == null) return;
    BekalData.mulai();
    if (Sambungan.putus.value) {
      Sambungan.coba();
    } else if (Antrean.menunggu > 0) {
      Antrean.kirimSemua();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    Tema.pilihan.removeListener(_tema);
    Bahasa.kini.removeListener(_bahasa);
    Push.diketuk.removeListener(_bukaNotif);
    super.dispose();
  }

  @override
  void didChangePlatformBrightness() => _tema();

  /// Warna tetapan baru terbaca bila layarnya dibuat ulang, jadi seluruh pohon diganti (kunci MaterialApp).
  void _tema() {
    final g = Tema.hitung(WidgetsBinding.instance.platformDispatcher.platformBrightness);
    if (!mounted || g == Tema.gelap) return;
    setState(() {
      Tema.gelap = g;
      _navigasi = GlobalKey();
    });
  }

  void _bahasa() {
    if (mounted) setState(() => _navigasi = GlobalKey());
  }

  Future<void> _lanjutkan() async {
    try {
      pengguna = await Data.lanjutkan();
      Kunci.saatDibuka();
    } catch (_) {
      // HP yang pernah masuk akun jangan tampak seperti terkeluar: tetap di layar masuk dengan keterangannya
      await Hp.siap();
      if (Hp.teks(_pernah) == '1') {
        galat = 'Belum tersambung ke database pondok. Periksa internet lalu masuk lagi.';
        diMasuk = true;
      }
    }
    if (mounted) setState(() => memuat = false);
    Bekal.mulai();
    if (pengguna != null) _sesudahMasuk();
  }

  Future<void> _masuk(String u, String s) => _dengan(() async {
        Pengguna p;
        try {
          p = await Data.masuk(u, s);
        } on GagalMasuk {
          // sandi baru dari tautan Lupa kata sandi langsung diketik di kotak masuk
          if (!await SandiEmail.coba(u, s)) rethrow;
          p = await Data.masuk(u, s);
        }
        await AkunTerakhir.ingat(u, s, p);
        return p;
      });

  Future<void> _dengan(Future<Pengguna> Function() cara) async {
    setState(() {
      sibuk = true;
      galat = '';
    });
    try {
      KabarTamu.i.tutup();
      Toko.i.tutup(); // isi yang dibaca sebagai tamu tidak terbawa ke akun
      final p = await cara();
      if (mounted) setState(() => berhasil = true);
      await Future<void>.delayed(const Duration(milliseconds: 750)); // santrinya sempat tertawa
      if (mounted) {
        final c = _gerakMasuk = Completer<void>();
        setState(() => sambutan = 'masuk');
        await c.future;
      }
      pengguna = p;
      diMasuk = false;
      await Hp.tulis(_pernah, '1');
      _sesudahMasuk();
    } on GagalMasuk catch (e) {
      galat = e.pesan;
    } catch (e) {
      debugPrint('$e');
      galat = 'Gagal masuk. Coba lagi.';
    }
    if (mounted) setState(() => sibuk = berhasil = false);
  }

  Future<void> _keluar() async {
    PemutarVideo.tutup();
    await Data.keluar();
    await Hp.tulis(_pernah, null);
    _navigasi.currentState?.popUntil((r) => r.isFirst);
    if (mounted) setState(() => pengguna = null);
    Adzan.siap();
  }

  @override
  Widget build(BuildContext context) {
    final p = pengguna;
    return MaterialApp(
      key: ValueKey((Tema.gelap, Bahasa.kini.value)),
      navigatorKey: _navigasi,
      builder: (context, anak) => ValueListenableBuilder(
        valueListenable: AturHuruf.nilai,
        builder: (context, _, __) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(MediaQuery.textScalerOf(context).scale(1) * AturHuruf.kali)),
          child: Stack(children: [
            LapisKunci(keluar: _keluar, child: LapisVideo(child: anak!, buka: (v) => _navigasi.currentState?.push(MaterialPageRoute<void>(builder: (_) => LayarTonton(v: v))))),
            if (sambutan != null)
              Positioned.fill(
                child: Sambutan(key: ValueKey(sambutan), masuk: sambutan == 'masuk', siap: sambutan == 'masuk' ? pengguna != null : !memuat && bolehIsi, gerakHabis: _sambutanDiam, habis: () => setState(() => sambutan = null)),
              ),
          ]),
        ),
      ),
      title: 'MuawanahQu',
      debugShowCheckedModeBanner: false,
      theme: temaAplikasi(Tema.gelap),
      // tamu ⇄ layar masuk ⇄ akun: berganti dengan memudar, tidak meloncat
      home: AnimatedSwitcher(
        duration: Duration(milliseconds: WidgetsBinding.instance.platformDispatcher.accessibilityFeatures.disableAnimations || sambutan != null ? 0 : 240),
        child: KeyedSubtree(key: ValueKey(memuat || !bolehIsi ? 'latar' : p ?? diMasuk), child: _rumah(p)),
      ),
    );
  }

  Widget _rumah(Pengguna? p) => memuat || !bolehIsi
          ? Scaffold(backgroundColor: latarSambutan)
          : p == null
              ? diMasuk
                  ? LayarMasuk(
                      sibuk: sibuk,
                      berhasil: berhasil,
                      galat: galat,
                      masuk: _masuk,
                      kembali: () => setState(() {
                            diMasuk = false;
                            galat = '';
                          }))
                  : PengingatSholat(child: LayarUtamaTamu(masuk: () => setState(() => diMasuk = true)))
              : PengingatSholat(child: LayarUtama(key: ValueKey(p), p: p, keluar: _keluar));
}
