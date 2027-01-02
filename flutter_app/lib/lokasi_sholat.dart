// Lokasi jadwal sholat: dipilih orangnya atau mengikuti HP. Disimpan di HP saja, tidak dikirim ke server (sama dengan src/s_sholat.js).
import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

import 'adzan.dart';
import 'atur_sholat.dart';
import 'hp.dart';
import 'waktu.dart';
import 'wilayah.dart';

const _kunci = 'muawanahqu:lokasi-sholat:v2';

/// Bertambah tiap lokasinya berganti, supaya layar yang terbuka ikut segar.
final lokasiBerganti = ValueNotifier(0);

/// Lokasi belum bisa dipakai; isinya kalimat untuk pengguna.
class GagalLokasi implements Exception {
  const GagalLokasi(this.pesan);
  final String pesan;
}

@visibleForTesting
Future<({double lat, double lng})> Function()? posisiUji;

bool get pernahPilihLokasi => Hp.peta(_kunci)['lat'] is num;

/// Memasang lokasi pilihan yang tersimpan di HP (dipanggil saat aplikasi dibuka).
Future<void> pasangLokasi() async {
  await Hp.siap();
  pasangAturSholat();
  final d = Hp.peta(_kunci);
  if (d['lat'] is! num || d['lng'] is! num || !const [7, 8, 9].contains(d['zona'])) return;
  lokasiSholat = (id: '${d['id']}', nama: '${d['nama']}', pendek: '${d['pendek'] ?? d['nama']}', lat: (d['lat']! as num).toDouble(), lng: (d['lng']! as num).toDouble(), zona: (d['zona']! as num).toInt(), tinggi: (d['tinggi'] as num? ?? 30).toDouble());
}

Future<void> simpanLokasi(LokasiSholat l, {int? ts}) async {
  lokasiSholat = l;
  await Hp.tulis(_kunci, {'id': l.id, 'nama': l.nama, 'pendek': l.pendek, 'lat': l.lat, 'lng': l.lng, 'zona': l.zona, 'tinggi': l.tinggi, 'ts': ts ?? DateTime.now().millisecondsSinceEpoch, 'v': 3});
  lokasiBerganti.value++;
  await Adzan.pasang();
}

/// Nama tempat, zona waktu, dan ketinggian diambil dari kecamatan terdekat.
Future<LokasiSholat> _jadi(double lat, double lng) async {
  final w = Wilayah.terdekat(await Wilayah.muat(), lat, lng);
  if (w == null) throw const GagalLokasi('Lokasi di luar Indonesia belum didukung. Pilih kota.');
  return (id: 'gps', nama: w.nama, pendek: w.pendek, lat: lat, lng: lng, zona: w.zona, tinggi: w.tinggi);
}

/// Membaca posisi HP lalu memakainya. [tanya] = boleh memunculkan pertanyaan izin.
/// [hemat] = cukup dari jaringan, untuk pembaruan di latar belakang.
Future<void> pakaiLokasiHp({bool tanya = true, bool hemat = false}) async {
  double bulat(double x) => double.parse(x.toStringAsFixed(4));
  final uji = posisiUji;
  if (uji != null) {
    final p = await uji();
    return simpanLokasi(await _jadi(bulat(p.lat), bulat(p.lng)));
  }
  if (!await Geolocator.isLocationServiceEnabled()) throw const GagalLokasi('Lokasi HP belum aktif. Nyalakan dulu, atau cari kecamatan.');
  var izin = await Geolocator.checkPermission();
  if (izin == LocationPermission.denied && tanya) izin = await Geolocator.requestPermission();
  if (izin == LocationPermission.denied || izin == LocationPermission.deniedForever) throw const GagalLokasi('Izin lokasi ditolak. Izinkan di pengaturan HP, atau cari kecamatan.');
  Position? p;
  try {
    p = await Geolocator.getCurrentPosition(locationSettings: LocationSettings(accuracy: hemat ? LocationAccuracy.medium : LocationAccuracy.high, timeLimit: const Duration(seconds: 15)));
  } catch (_) {
    // di dalam gedung satelitnya sering tidak tertangkap: cukup yang terakhir diketahui HP, paling lama satu jam lalu
    p = await Geolocator.getLastKnownPosition();
    if (p != null && DateTime.now().difference(p.timestamp).inMinutes > 60) p = null;
  }
  if (p == null) throw const GagalLokasi('Lokasi belum ditemukan. Nyalakan GPS lalu coba lagi, atau cari kecamatan.');
  await simpanLokasi(await _jadi(bulat(p.latitude), bulat(p.longitude)));
}

bool _jalan = false;

/// Yang memakai lokasi HP: diperbarui sendiri saat aplikasi dibuka, paling cepat tiap 30 menit, tanpa pernah menanyakan izin.
/// Yang dipilih sendiri, atau yang mematikan "Ikuti lokasi HP", tidak pernah diubah.
Future<void> segarkanLokasi({bool hemat = false}) async {
  final d = Hp.peta(_kunci);
  if (d['id'] != 'gps' || _jalan) return;
  _jalan = true;
  try {
    final ts = (d['ts'] as num? ?? 0).toInt();
    if (d['v'] != 3) await simpanLokasi(await _jadi(lokasiSholat.lat, lokasiSholat.lng), ts: ts); // simpanan lama: nama kecamatannya dulu dari titik tengah kecamatan
    if (aturSholat.ikut && DateTime.now().millisecondsSinceEpoch - ts > 30 * 60000) await pakaiLokasiHp(tanya: false, hemat: hemat);
  } catch (e) {
    debugPrint('lokasi: ${e.runtimeType}');
  } finally {
    _jalan = false;
  }
}

/// Tamu ditanya izin lokasi sekali, sesudah izin notifikasinya dijawab, supaya pengingatnya sesuai tempatnya. Ditolak = tetap Metro dan tidak ditanya lagi.
Future<void> tanyaLokasiTamu() async {
  if (kIsWeb || const String.fromEnvironment('EMULATOR') != '' || pernahPilihLokasi || !Adzan.nyala || Hp.teks('mq:lokasi-tanya') == '1') return;
  if (!(await Adzan.keadaan()).notif) return; // dua pertanyaan izin tidak boleh bersamaan; dicoba lagi saat aplikasi dibuka berikutnya
  await Hp.tulis('mq:lokasi-tanya', '1');
  try {
    await pakaiLokasiHp();
  } catch (e) {
    debugPrint('lokasi: ${e.runtimeType}');
  }
}
