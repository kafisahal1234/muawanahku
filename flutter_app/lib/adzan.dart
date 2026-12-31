// Suara adzan saat masuk waktu sholat, juga ketika aplikasi ditutup (permintaan pemilik 31 Des 2026: "Tambahkan adzan"). Awalnya mati.
// Jadwalnya dihitung di sini dengan waktu.dart, lalu diserahkan ke Android untuk 60 hari (uji/adzan/Adzan.kt); diperpanjang tiap aplikasi dibuka.
// Senyap, getar, dan Jangan Ganggu dihormati, dan selalu ada tombol Hentikan di notifikasinya. iPhone belum.
import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'gaya.dart';
import 'hp.dart';
import 'material.dart';
import 'push.dart';
import 'tema.dart';
import 'waktu.dart';

abstract final class Adzan {
  static const saluran = MethodChannel('muawanahqu/adzan'), _kunci = 'mq:suara-adzan', hari = 60;
  @visibleForTesting
  static bool uji = false;
  static bool get ada => uji || _rekaman;
  static bool _rekaman = false;

  /// Sesudah layar pertama tergambar: apakah rekamannya ada di aplikasi ini, lalu jadwal 60 hari berikutnya dipasang.
  static Future<void> siap() async {
    if (!Platform.isAndroid || Platform.environment.containsKey('FLUTTER_TEST')) return;
    try {
      _rekaman = (await saluran.invokeMethod<Map<Object?, Object?>>('keadaan'))?['rekaman'] == true;
    } catch (e) {
      debugPrint('adzan: $e');
    }
    if (nyala) await pasang();
  }

  /// Pengingat masuk waktu yang dimatikan ikut mematikan adzannya (adzan.md, sama dengan web).
  static bool get nyala => ada && pengingatSholat && Hp.peta(_kunci)['nyala'] == true;

  /// Waktu yang dipilih; bawaannya kelima waktu.
  static Set<String> get waktu => {...(Hp.peta(_kunci)['waktu'] as List? ?? wajib).cast<String>()};
  static bool untuk(String k) => nyala && waktu.contains(k);

  static Future<void> atur({bool? nyala, Set<String>? waktu}) async {
    final sebelum = Adzan.nyala;
    if (nyala == true && !pengingatSholat) await Hp.tulis('mq:adzan', '1');
    await Hp.tulis(_kunci, {'nyala': nyala ?? sebelum, 'waktu': [for (final k in wajib) if ((waktu ?? Adzan.waktu).contains(k)) k]});
    await pasang();
    if (Adzan.nyala != sebelum) unawaited(Push.segarkan()); // supaya pengirim tahu HP ini sudah memberi tahu waktu sholat sendiri
  }

  /// "milidetik:ke:adzan" untuk [hari] hari sejak [sejak], dipisah koma. Waktu yang tidak dipilih tetap diberi tahu tanpa adzan.
  static String jadwal(DateTime sejak, {LokasiSholat? lokasi, Set<String>? waktu, int hari = Adzan.hari}) {
    final l = lokasi ?? lokasiSholat, pilih = waktu ?? Adzan.waktu, awal = sejak.toUtc().add(Duration(hours: l.zona)), mulai = sejak.millisecondsSinceEpoch, out = <String>[];
    for (var h = 0; h < hari; h++) {
      final d = DateTime.utc(awal.year, awal.month, awal.day + h), j = jadwalSholat(d, l);
      for (final (i, k) in wajib.indexed) {
        final w = d.millisecondsSinceEpoch + (j[i] - l.zona * 60) * 60000;
        if (w > mulai) out.add('$w:$i:${pilih.contains(k) ? 1 : 0}');
      }
    }
    return out.join(',');
  }

  static Future<T?> _minta<T>(String nama, [Map<String, Object?>? isi]) async {
    if (!ada) return null;
    try {
      return await saluran.invokeMethod<T>(nama, isi);
    } catch (e) {
      debugPrint('adzan: $e');
      return null;
    }
  }

  /// Dipanggil saat aplikasi dibuka, dan tiap pilihan atau lokasinya berganti.
  static Future<void> pasang() => _minta<void>('atur', {'jadwal': nyala ? jadwal(DateTime.now()) : '', 'tempat': lokasiSholat.id == 'gps' ? 'Menurut lokasi HP' : '${lokasiSholat.pendek} dan sekitarnya'});

  static Future<KeadaanAdzan> keadaan() async {
    final x = await _minta<Map<Object?, Object?>>('keadaan') ?? const {};
    return (notif: x['notif'] != false, tepat: x['tepat'] != false, suara: x['suara'] != false, berbunyi: x['berbunyi'] == true);
  }

  static Future<bool> coba(int ke) async => await _minta<bool>('coba', {'ke': ke}) ?? false;
  static Future<void> henti() => _minta<void>('henti');
  static Future<void> izinNotif({bool tanya = true}) => _minta<void>('izinNotif', {'tanya': tanya});
  static Future<void> izinTepat() => _minta<void>('izinTepat');
}

/// Pilihan lama "Pengingat masuk waktu" (mq:adzan), awalnya menyala.
bool get pengingatSholat => Hp.teks('mq:adzan') != '0';
Future<void> aturPengingatSholat(bool v) async {
  await Hp.tulis('mq:adzan', v ? '1' : '0');
  if (Hp.peta(Adzan._kunci)['nyala'] == true) await Adzan.pasang();
}

typedef KeadaanAdzan = ({bool notif, bool tepat, bool suara, bool berbunyi});

/// Baris pembuka pengaturannya; dipakai di Jadwal Sholat, Notifikasi, dan Pengaturan tamu.
String ketAdzan() => !Adzan.nyala ? 'Mati' : Adzan.waktu.length == wajib.length ? 'Menyala, lima waktu' : Adzan.waktu.isEmpty ? 'Tidak ada waktu yang dipilih' : Adzan.waktu.join(', ');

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

  Future<void> _nyalakan(bool v) async {
    await Adzan.atur(nyala: v);
    if (v && !s.notif) await _izin();
    if (!v) await Adzan.henti();
    await _cek();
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
  Widget build(BuildContext context) {
    final j = jadwalSholat(jamLokasi(DateTime.now().toUtc().add(const Duration(hours: 7)))), nyala = Adzan.nyala, pilih = Adzan.waktu;
    return LayarData(
      judul: 'Suara adzan',
      sub: () => lokasiSholat.pendek,
      kol: const [],
      isi: (context) => [
        if (nyala && !s.notif) Perhatian('Notifikasi belum diizinkan, jadi adzan belum bisa berbunyi.', aksi: 'Izinkan notifikasi', ketuk: _izin),
        if (nyala && s.notif && !s.tepat) Perhatian('Izin alarm belum ada, jadi adzan belum bisa berbunyi tepat waktu saat aplikasi ditutup.', aksi: 'Izinkan alarm', ketuk: Adzan.izinTepat),
        Kartu(anak: [
          BarisMenu(
            ikon: Icons.volume_up_outlined,
            nada: nyala ? 'green' : 'slate',
            judul: 'Suara adzan',
            ket: nyala ? 'Berbunyi walau aplikasi ditutup' : 'Mati',
            kanan: Switch(key: const Key('adzan-nyala'), value: nyala, onChanged: _nyalakan),
          ),
        ]),
        if (nyala) ...[
          Kartu(judul: 'Waktu yang diberi adzan', anak: [
            for (final (i, k) in wajib.indexed)
              SwitchListTile(
                key: Key('adzan-$k'),
                contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                title: Text(k, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
                subtitle: Text('${jamTeks(j[i])} ${namaZona(lokasiSholat.zona)}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
                value: pilih.contains(k),
                onChanged: (v) async {
                  await Adzan.atur(waktu: v ? {...pilih, k} : ({...pilih}..remove(k)));
                  if (mounted) setState(() {});
                },
              ),
          ]),
          if (s.berbunyi)
            TombolUtama(key: const Key('adzan-henti'), teks: 'Hentikan adzan', ikon: Icons.stop, garis: true, ketuk: () => _coba(1))
          else ...[
            TombolUtama(key: const Key('adzan-coba'), teks: 'Dengar adzan', ikon: Icons.play_arrow, garis: true, ketuk: () => _coba(1)),
            const SizedBox(height: 8),
            TombolUtama(key: const Key('adzan-coba-subuh'), teks: 'Dengar adzan Subuh', ikon: Icons.play_arrow, garis: true, ketuk: () => _coba(0)),
          ],
          const SizedBox(height: 12),
        ],
        const Catatan('Kerasnya mengikuti nada dering HP. Adzan tidak berbunyi saat HP senyap, getar, Jangan Ganggu, atau sedang menelepon. Untuk menghentikannya, tekan Hentikan adzan di notifikasi.'),
        const Catatan('Muadzin: Ahmed Khalaf (CC BY 4.0). Volumenya disamakan dan jeda di ujungnya dibuang.'),
      ],
    );
  }
}
