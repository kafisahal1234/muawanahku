// Pengingat 15 menit sebelum sholat (Kafi 1 Jan 2027), waktu sholat, dan suara adzan, juga ketika aplikasi ditutup (Android). Keputusan pemilik 31 Des 2026: suaranya kosong sampai Admin memilih,
// lalu berlaku untuk semua akun dan tamu, tanpa pilihan per orang. Yang tidak ingin mendengar mematikan "Pengingat masuk waktu".
// Rekamannya dua berkas di penyimpanan pondok, adzan/subuh dan adzan/biasa (sama dengan src/adzan.js di web); diunduh sendiri lalu diputar dari HP.
// Jadwalnya dihitung di sini dengan waktu.dart, lalu diserahkan ke Android untuk 60 hari (uji/adzan/Adzan.kt); diperpanjang tiap aplikasi dibuka.
// Senyap, getar, dan Jangan Ganggu dihormati, dan selalu ada tombol Hentikan di notifikasinya. iPhone belum.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart';
import 'data.dart' show ada;
import 'gaya.dart';
import 'hp.dart';
import 'material.dart';
import 'push.dart';
import 'unggah.dart';
import 'waktu.dart';

/// Dua rekaman yang bisa dipilih Admin: nama berkas, judul, dan dipakai untuk apa.
const jenisAdzan = [('biasa', 'Adzan', 'Zuhur, Ashar, Maghrib, dan Isya'), ('subuh', 'Adzan Subuh', 'Dengan bacaan ash-shalatu khairum minan naum')];
String jenisUntuk(String waktu) => waktu == 'Subuh' ? 'subuh' : 'biasa';

abstract final class Adzan {
  static const saluran = MethodChannel('muawanahqu/adzan'), _kunci = 'mq:adzan-pondok', hari = 60, jelang = 15;
  static const _emulator = String.fromEnvironment('EMULATOR') != '';
  @visibleForTesting
  static bool uji = false;

  /// Tes: pengganti keterangan berkas di penyimpanan pondok (null = kosong) dan pengganti unduhannya.
  @visibleForTesting
  static Future<Map<String, Object?>?> Function(String jenis)? keteranganUji;
  @visibleForTesting
  static Future<void> Function(String jenis)? unduhUji;

  static bool get _hp => uji || (Platform.isAndroid && !Platform.environment.containsKey('FLUTTER_TEST'));

  /// Bertambah tiap rekaman pilihan Admin berganti, supaya layar yang terbuka ikut segar.
  static final berubah = ValueNotifier(0);

  /// Rekaman yang sudah tersimpan di HP ini: {biasa: {nama, ukuran, versi}, subuh: …}.
  static Map<String, Object?> get rekaman => Hp.peta(_kunci);
  static bool punya(String jenis) => rekaman[jenis] is Map;
  static bool get ada => _hp && rekaman.isNotEmpty;

  static bool _tepat = false; // izin alarm tepat waktu, dibaca tiap aplikasi dibuka
  static bool _tamu = true; // bukan Data.aktif: isinya tertinggal sesudah akun keluar

  /// HP ini memberi tahu waktu sholat sendiri. Tamu selalu, karena tidak mendapat kiriman server; akun begitu alarmnya diizinkan
  /// atau Admin memilih adzannya. Selain itu kiriman server yang memberi tahu (jadwal Metro), supaya tidak terlambat dan tidak dua kali.
  static bool get nyala => _hp && pengingatSholat && (_tamu || _tepat || ada);

  /// Server tidak perlu mengirim waktu sholat ke HP ini: sudah ditangani sendiri, atau pengingatnya dimatikan.
  static bool get tanpaKiriman => nyala || !pengingatSholat;
  static bool untuk(String k) => nyala && punya(jenisUntuk(k));

  static Future<File> berkas(String jenis) async => File('${(await Berkas.folder('adzan')).path}/$jenis');

  /// Sesudah layar pertama tergambar dan tiap akun berganti: jadwal 60 hari dipasang, lalu rekaman pilihan Admin dicocokkan.
  static Future<void> siap({bool tamu = true}) async {
    _tamu = tamu;
    if (!_hp) return;
    final sebelum = nyala;
    _tepat = (await keadaan()).tepat;
    await pasang();
    await segarkan();
    if (nyala != sebelum) unawaited(Push.segarkan());
  }

  /// Kembali ke aplikasi, mis. sesudah mengizinkan alarm di pengaturan HP.
  static Future<void> lanjut() async {
    if (_hp && (await keadaan()).tepat != _tepat) await siap(tamu: _tamu);
  }

  static Future<Map<String, Object?>?> _keterangan(String jenis) async {
    if (keteranganUji != null) return keteranganUji!(jenis);
    final h = HttpClient()..connectionTimeout = const Duration(seconds: 15);
    try {
      final j = await (await h.getUrl(Unggah.alamat('adzan/$jenis'))).close().timeout(const Duration(seconds: 20));
      if (j.statusCode == 404 || j.statusCode == 403) return null; // kosong, atau tempatnya belum disiapkan
      if (j.statusCode != 200) throw HttpException('status ${j.statusCode}');
      return (jsonDecode(await j.transform(utf8.decoder).join()) as Map).cast<String, Object?>();
    } finally {
      h.close(force: true);
    }
  }

  static Future<void>? _jalan;

  /// Menyamakan rekaman di HP dengan pilihan Admin. Tanpa internet yang lama tetap dipakai, dan dicoba lagi saat aplikasi dibuka.
  static Future<void> segarkan() => _jalan ??= _segarkan().whenComplete(() => _jalan = null);
  static Future<void> _segarkan() async {
    if (!_hp || (_emulator && keteranganUji == null)) return;
    final lama = rekaman, baru = {...lama}, sebelum = nyala;
    try {
      for (final (jenis, _, _) in jenisAdzan) {
        final d = await _keterangan(jenis), f = unduhUji == null ? await berkas(jenis) : null;
        if (d == null) {
          baru.remove(jenis);
          if (f != null && f.existsSync()) f.deleteSync();
          continue;
        }
        final versi = '${d['generation']}';
        if ((baru[jenis] as Map?)?['versi'] == versi && (f == null || f.existsSync())) continue;
        await (unduhUji?.call(jenis) ?? Berkas.unduh(Unggah.alamat('adzan/$jenis', isi: true, versi: versi), f!));
        baru[jenis] = {'versi': versi, 'nama': Uri.decodeComponent('${(d['metadata'] as Map?)?['nama'] ?? ''}'), 'ukuran': int.tryParse('${d['size']}') ?? 0};
      }
    } catch (e) {
      debugPrint('adzan: ${e.runtimeType}');
    }
    if (jsonEncode(lama) == jsonEncode(baru)) return;
    await Hp.tulis(_kunci, baru.isEmpty ? null : baru);
    berubah.value++;
    await pasang();
    if (nyala != sebelum) unawaited(Push.segarkan()); // supaya pengirim tahu HP ini sudah memberi tahu waktu sholat sendiri
  }

  /// "milidetik:ke:jenis:jam" untuk [hari] hari sejak [sejak], dipisah koma. Jenis 1 = masuk waktu dengan adzan, 0 = masuk waktu tanpa adzan
  /// (rekamannya belum ada), 2 = pengingat [jelang] menit sebelumnya.
  static String jadwal(DateTime sejak, {LokasiSholat? lokasi, Set<String>? bersuara, int hari = Adzan.hari}) {
    final l = lokasi ?? lokasiSholat, pilih = bersuara ?? {for (final k in wajib) if (punya(jenisUntuk(k))) k}, awal = sejak.toUtc().add(Duration(hours: l.zona)), mulai = sejak.millisecondsSinceEpoch, out = <String>[];
    for (var h = 0; h < hari; h++) {
      final d = DateTime.utc(awal.year, awal.month, awal.day + h), j = jadwalSholat(d, l);
      for (final (i, k) in wajib.indexed) {
        final w = d.millisecondsSinceEpoch + (j[i] - l.zona * 60) * 60000;
        final jam = '${jamTeks(j[i])} ${namaZona(l.zona)}', awalan = w - jelang * 60000;
        if (awalan > mulai) out.add('$awalan:$i:2:$jam');
        if (w > mulai) out.add('$w:$i:${pilih.contains(k) ? 1 : 0}:$jam');
      }
    }
    return out.join(',');
  }

  static Future<T?> _minta<T>(String nama, [Map<String, Object?>? isi]) async {
    if (!_hp) return null;
    try {
      return await saluran.invokeMethod<T>(nama, isi);
    } catch (e) {
      debugPrint('adzan: $e');
      return null;
    }
  }

  /// Dipanggil saat aplikasi dibuka, dan tiap pengingat, akun, rekaman, atau lokasinya berganti.
  static Future<void> pasang() => _minta<void>('atur', {'jadwal': nyala ? jadwal(DateTime.now()) : '', 'tempat': '${lokasiSholat.pendek} dan sekitarnya'});

  static Future<KeadaanAdzan> keadaan() async {
    final x = await _minta<Map<Object?, Object?>>('keadaan') ?? const {};
    return (notif: x['notif'] != false, tepat: x['tepat'] != false, suara: x['suara'] != false, berbunyi: x['berbunyi'] == true);
  }

  static Future<bool> coba(int ke) async => await _minta<bool>('coba', {'ke': ke}) ?? false;
  static Future<void> henti() => _minta<void>('henti');
  static Future<void> izinNotif({bool tanya = true}) => _minta<void>('izinNotif', {'tanya': tanya});
  static Future<void> izinTepat() => _minta<void>('izinTepat');

  /// Tamu tidak pernah ditanyai izin notifikasi oleh push, jadi ditanyakan di sini, sekali saja.
  static Future<void> tanyaTamu() async {
    if (!_hp || _emulator || !nyala || Hp.teks('mq:adzan-tanya') == '1') return;
    await Hp.tulis('mq:adzan-tanya', '1');
    if (!(await keadaan()).notif) await izinNotif();
  }
}

/// "Pengingat masuk waktu" (mq:adzan), awalnya menyala. Satu-satunya saklar: mematikannya ikut mematikan adzan.
bool get pengingatSholat => Hp.teks('mq:adzan') != '0';
Future<void> aturPengingatSholat(bool v) async {
  await Hp.tulis('mq:adzan', v ? '1' : '0');
  if (!v) await Adzan.henti();
  await Adzan.pasang();
  unawaited(Push.segarkan()); // supaya server berhenti atau mulai lagi mengirim waktu sholat ke HP ini
}

/// Keterangan di bawah saklar pengingat, sesuai yang benar-benar terjadi di HP ini.
String ketPengingat() => !pengingatSholat ? 'Mati, tidak ada pemberitahuan waktu sholat' : !Adzan._hp ? '15 menit sebelumnya dan saat masuk waktu, selama aplikasi terbuka' : Adzan.ada ? '15 menit sebelumnya, lalu adzan saat masuk waktu' : '15 menit sebelumnya dan saat masuk waktu';

typedef KeadaanAdzan = ({bool notif, bool tepat, bool suara, bool berbunyi});

/// Mendengarkan adzan pilihan Admin dan memastikan HP mengizinkannya berbunyi. Tidak ada pilihan per orang.
class LayarAdzan extends StatefulWidget {
  const LayarAdzan({super.key});
  @override
  State<LayarAdzan> createState() => _LayarAdzanState();
}

class _LayarAdzanState extends State<LayarAdzan> with WidgetsBindingObserver {
  KeadaanAdzan s = (notif: true, tepat: true, suara: true, berbunyi: false);
  bool pernahTanya = false;
  Timer? _t;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _cek();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _t?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _cek();
  }

  Future<void> _cek() async {
    final x = await Adzan.keadaan();
    if (!mounted) return;
    setState(() => s = x);
    _t?.cancel();
    if (x.berbunyi) _t = Timer(const Duration(seconds: 2), _cek); // tombolnya kembali sendiri begitu adzan selesai
  }

  Future<void> _izin() async {
    await Adzan.izinNotif(tanya: !pernahTanya);
    pernahTanya = true;
  }

  Future<void> _coba(int ke) async {
    if (s.berbunyi) {
      await Adzan.henti();
    } else if (!await Adzan.coba(ke) && mounted) {
      pesan(context, s.notif ? 'HP sedang senyap, getar, atau Jangan Ganggu, jadi adzan tidak berbunyi.' : 'Izinkan notifikasi dulu supaya adzan bisa berbunyi.');
    }
    await Future<void>.delayed(const Duration(milliseconds: 400));
    await _cek();
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Suara adzan',
        sub: () => lokasiSholat.pendek,
        kol: const [],
        isi: (context) => [
          if (!s.notif) Perhatian('Notifikasi belum diizinkan, jadi adzan belum bisa berbunyi.', aksi: 'Izinkan notifikasi', ketuk: _izin),
          if (s.notif && !s.tepat) Perhatian('Izin alarm belum ada, jadi adzan belum bisa berbunyi tepat waktu saat aplikasi ditutup.', aksi: 'Izinkan alarm', ketuk: Adzan.izinTepat),
          if (!pengingatSholat) const Perhatian('Pengingat masuk waktu sedang mati, jadi adzan tidak berbunyi. Nyalakan di Jadwal Sholat.'),
          Kartu(judul: 'Rekaman dari pondok', anak: [
            for (final (jenis, judul, ket) in jenisAdzan)
              if (Adzan.rekaman[jenis] case final Map r) BarisNilai(judul, ada(r['nama']) ? '${r['nama']}' : ket) else BarisNilai(judul, 'Belum ada, hanya pemberitahuan'),
          ]),
          if (s.berbunyi)
            TombolUtama(key: const Key('adzan-henti'), teks: 'Hentikan adzan', ikon: Icons.stop, garis: true, ketuk: () => _coba(1))
          else
            for (final (jenis, judul, _) in jenisAdzan)
              if (Adzan.punya(jenis))
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: TombolUtama(key: Key('adzan-coba-$jenis'), teks: 'Dengar ${judul.replaceFirst('A', 'a')}', ikon: Icons.play_arrow, garis: true, ketuk: () => _coba(jenis == 'subuh' ? 0 : 1)),
                ),
          const SizedBox(height: 8),
          const Catatan('Dipilih Admin untuk semua akun. Kerasnya mengikuti nada dering HP. Adzan tidak berbunyi saat HP senyap, getar, Jangan Ganggu, atau sedang menelepon. Untuk menghentikannya, tekan Hentikan adzan di notifikasi.'),
        ],
      );
}
