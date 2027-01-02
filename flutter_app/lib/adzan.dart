// Pengingat 15 menit sebelum sholat (Kafi 1 Jan 2027), waktu sholat, dan suara adzan, juga ketika aplikasi ditutup (Android). Keputusan pemilik 31 Des 2026: suaranya kosong sampai Admin memilih,
// lalu berlaku untuk semua akun dan tamu. Sejak 2 Jan 2027 tiap orang memilih mati, notifikasi biasa, atau adzan untuk tiap waktu (atur_sholat.dart, layar_atur_sholat.dart).
// Rekamannya dua berkas di penyimpanan pondok, adzan/subuh dan adzan/biasa (sama dengan src/adzan.js di web); diunduh sendiri lalu diputar dari HP.
// Jadwalnya dihitung di sini dengan waktu.dart, lalu diserahkan ke Android untuk 60 hari (uji/adzan/Adzan.kt); diperpanjang tiap aplikasi dibuka.
// Senyap, getar, dan Jangan Ganggu dihormati, dan selalu ada tombol Hentikan di notifikasinya. iPhone belum.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';

import 'atur_sholat.dart';
import 'berkas.dart';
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
  static bool untuk(String k) => nyala && aturSholat.waktu[k] == suaraAdzan && punya(jenisUntuk(k));

  /// Pilihan yang hanya bisa dipenuhi alarm Android.
  static bool get diHp => _hp;

  /// Lokasi diperbarui saat aplikasi ditutup: hanya Android, dan tidak di versi Play Store (izinnya perlu pernyataan khusus di Google Play).
  static bool get bisaLatar => _hp && !const bool.fromEnvironment('TOKO_HP');

  static Future<File> berkas(String jenis) async => File('${(await Berkas.folder('adzan')).path}/$jenis');

  /// Sesudah layar pertama tergambar dan tiap akun berganti: jadwal 60 hari dipasang, lalu rekaman pilihan Admin dicocokkan.
  static Future<void> siap({bool tamu = true}) async {
    _tamu = tamu;
    if (!_hp) return;
    await Hp.tulis('mq:adzan-akun', tamu ? null : '1');
    final sebelum = nyala;
    _tepat = (await keadaan()).tepat;
    await pasang();
    await pasangLatar();
    await segarkan();
    if (nyala != sebelum) unawaited(Push.segarkan());
  }

  /// Mesin kecil tanpa layar (lokasiLatar di main.dart): keadaan terakhir dibaca dari simpanan supaya jadwalnya sama dengan saat aplikasi terbuka.
  static Future<void> siapLatar() async {
    _tamu = Hp.teks('mq:adzan-akun') != '1';
    _tepat = (await keadaan()).tepat;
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

  /// Nomor tiap waktu untuk Adzan.kt: 0 sampai 4 = [wajib], sesudahnya yang hanya diberitahukan bila diminta.
  static const nomor = [...wajib, 'Imsak', 'Terbit', 'Dhuha'];

  /// "milidetik:ke:jenis:jam" untuk [hari] hari sejak [sejak], dipisah koma. Jenis 1 = masuk waktu dengan adzan, 0 = masuk waktu tanpa adzan
  /// (rekamannya belum ada, atau yang dipilih notifikasi biasa), 2 = pengingat [jelang] menit sebelumnya.
  static String jadwal(DateTime sejak, {LokasiSholat? lokasi, Set<String>? bersuara, int hari = Adzan.hari}) {
    final l = lokasi ?? lokasiSholat, a = aturSholat, pilih = bersuara ?? {for (final k in wajib) if (a.waktu[k] == suaraAdzan && punya(jenisUntuk(k))) k};
    final awal = sejak.toUtc().add(Duration(hours: l.zona)), mulai = sejak.millisecondsSinceEpoch, out = <(int, String)>[];
    for (var h = 0; h < hari; h++) {
      final d = DateTime.utc(awal.year, awal.month, awal.day + h), j = jadwalLengkap(d, l);
      for (final (i, k) in nomor.indexed) {
        if (a.waktu[k] == mati) continue;
        final w = d.millisecondsSinceEpoch + (j[k]! - l.zona * 60) * 60000, jam = '${jamTeks(j[k]!)} ${namaZona(l.zona)}', awalan = w - jelang * 60000;
        if (a.jelang && i < wajib.length && awalan > mulai) out.add((awalan, '$i:2:$jam'));
        if (w > mulai) out.add((w, '$i:${pilih.contains(k) ? 1 : 0}:$jam'));
      }
    }
    out.sort((x, y) => x.$1.compareTo(y.$1));
    return out.map((x) => '${x.$1}:${x.$2}').join(',');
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
    return (notif: x['notif'] != false, tepat: x['tepat'] != false, suara: x['suara'] != false, berbunyi: x['berbunyi'] == true, hemat: x['hemat'] == true, latar: x['latar'] == true);
  }

  static Future<bool> coba(int ke) async => await _minta<bool>('coba', {'ke': ke}) ?? false;
  static Future<void> henti() => _minta<void>('henti');
  static Future<void> izinNotif({bool tanya = true}) => _minta<void>('izinNotif', {'tanya': tanya});
  static Future<void> izinTepat() => _minta<void>('izinTepat');
  static Future<void> izinBaterai() => _minta<void>('izinBaterai');
  static Future<void> izinLatar({bool tanya = true}) => _minta<void>('izinLatar', {'tanya': tanya});

  /// Menjadwalkan atau membatalkan pembaruan lokasi saat aplikasi ditutup (uji/adzan/LokasiLatar.kt).
  static Future<void> pasangLatar() => _minta<void>('latar', {'nyala': bisaLatar && aturSholat.ikut && aturSholat.latar});

  /// Tamu tidak pernah ditanyai izin notifikasi oleh push, jadi ditanyakan di sini, sekali saja.
  static Future<void> tanyaTamu() async {
    if (!_hp || _emulator || !nyala || Hp.teks('mq:adzan-tanya') == '1') return;
    await Hp.tulis('mq:adzan-tanya', '1');
    if (!(await keadaan()).notif) await izinNotif();
  }
}

/// "Pengingat waktu sholat" (mq:adzan), awalnya menyala. Saklar utama: mematikannya mematikan semua waktu.
bool get pengingatSholat => Hp.teks('mq:adzan') != '0';
Future<void> aturPengingatSholat(bool v) async {
  await Hp.tulis('mq:adzan', v ? '1' : '0');
  if (!v) await Adzan.henti();
  await Adzan.pasang();
  unawaited(Push.segarkan()); // supaya server berhenti atau mulai lagi mengirim waktu sholat ke HP ini
}

/// Menyimpan pilihan di Pengaturan atau Notifikasi waktu sholat, lalu jadwal di HP ini dipasang ulang.
Future<void> ubahAturSholat(Map<String, Object?> d) async {
  await tulisAturSholat(d);
  await Adzan.pasang();
  await Adzan.pasangLatar();
  if (d.containsKey('waktu') || d.containsKey('jelang')) unawaited(Push.segarkan());
}

/// Ringkasan pilihan pemberitahuan, kalimatnya sama dengan ketNotif di src/s_sholat.js.
String ketPengingat() {
  final a = aturSholat, n = [for (final k in urutanSholat) if (a.waktu[k] != mati) k];
  if (!pengingatSholat || n.isEmpty) return 'Mati';
  return (n.length == urutanSholat.length ? 'Semua waktu' : n.length == wajib.length && wajib.every(n.contains) ? 'Lima waktu' : n.join(', ')) + (a.jelang && wajib.any(n.contains) ? ', juga 15 menit sebelumnya' : '');
}

typedef KeadaanAdzan = ({bool notif, bool tepat, bool suara, bool berbunyi, bool hemat, bool latar});
