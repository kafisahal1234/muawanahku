
import 'antrean.dart';
import 'bahasa.dart' show Bahasa;
import 'bekal.dart';
import 'catat.dart';
import 'data.dart';
import 'gaya.dart';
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
import 'push.dart';
import 'sambungan.dart';
import 'tamu.dart' show KabarTamu;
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
  runApp(const Aplikasi());
  Catat.mulai();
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
  }

  /// Notifikasi di layar HP diketuk: langsung ke halamannya. Bila akunnya belum masuk, ditunggu sampai masuk.
  void _bukaNotif() {
    final x = Push.diketuk.value;
    if (x == null || pengguna == null || memuat || !mounted) return;
    Push.diketuk.value = null;
    WidgetsBinding.instance.addPostFrameCallback((_) => _navigasi.currentState?.push(MaterialPageRoute<void>(builder: (_) => layarNotif(x) ?? LayarRinciNotif(x: x))));
  }

  /// Yang berjalan sendiri sesudah akun terbuka: alamat notifikasi HP dan tautan Google. Tidak pernah menahan layar.
  void _sesudahMasuk() {
    BekalData.mulai();
    _bukaNotif();
    Push.mulai();
    Google.sesudahMasuk().then((k) {
      final c = _navigasi.currentContext;
      if (k != null && c != null && c.mounted) ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(k)));
    });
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
        final p = await Data.masuk(u, s);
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
          child: LapisKunci(keluar: _keluar, child: LapisVideo(child: anak!, buka: (v) => _navigasi.currentState?.push(MaterialPageRoute<void>(builder: (_) => LayarTonton(v: v))))),
        ),
      ),
      title: 'MuawanahQu',
      debugShowCheckedModeBanner: false,
      theme: temaAplikasi(Tema.gelap),
      home: memuat
          ? Scaffold(backgroundColor: hijau, body: const Center(child: CircularProgressIndicator(color: emas)))
          : p == null
              ? diMasuk
                  ? LayarMasuk(
                      sibuk: sibuk,
                      berhasil: berhasil,
                      galat: galat,
                      masuk: _masuk,
                      masukGoogle: () => _dengan(Data.masukSesiServer),
                      kembali: () => setState(() {
                            diMasuk = false;
                            galat = '';
                          }))
                  : PengingatSholat(child: LayarUtamaTamu(masuk: () => setState(() => diMasuk = true)))
              : PengingatSholat(child: LayarUtama(key: ValueKey(p), p: p, keluar: _keluar)),
    );
  }
}
