// Pilihan waktu sholat tiap orang: pemberitahuan per waktu, pengingat 15 menit, cara menghitung, lokasi ikut HP. Disimpan di HP saja.
// Kunci dan isinya sama dengan src/sholat_atur.js di web; `latar` (lokasi diperbarui saat aplikasi ditutup) hanya ada di aplikasi HP.
import 'hp.dart';
import 'waktu.dart';

const mati = 0, notifBiasa = 1, suaraAdzan = 2;

typedef AturSholat = ({Map<String, int> waktu, bool jelang, bool ikut, bool latar, bool otomatis, String metode, Map<String, int> koreksi});

/// Bawaan: lima waktu dengan adzan (bila rekamannya sudah dipasang pondok), yang lain mati.
int _bawaan(String k) => wajib.contains(k) ? suaraAdzan : mati;

AturSholat rapikanAtur(Map<String, Object?> d) {
  final w = d['waktu'], kor = d['koreksi'];
  int mode(String k) {
    final v = w is Map ? w[k] : null;
    return v == mati || v == notifBiasa || (v == suaraAdzan && wajib.contains(k)) ? v as int : _bawaan(k);
  }

  return (
    waktu: {for (final k in urutanSholat) k: mode(k)},
    jelang: d['jelang'] != false,
    ikut: d['ikut'] != false,
    latar: d['latar'] == true,
    otomatis: d['otomatis'] != false,
    metode: metodeSholat.any((m) => m.$1 == d['metode']) ? '${d['metode']}' : metodeSholat.first.$1,
    koreksi: {for (final k in wajib) k: (kor is Map && kor[k] is num ? (kor[k] as num).round() : 0).clamp(-10, 10)},
  );
}

const _kunci = 'mq:sholat-atur';
AturSholat get aturSholat => rapikanAtur(Hp.peta(_kunci));

/// Memasang cara menghitung yang tersimpan; dipanggil sebelum jadwal pertama dihitung.
void pasangAturSholat() {
  final a = aturSholat;
  hitunganSholat = a.otomatis ? hitunganKemenag : (metode: a.metode, koreksi: a.koreksi);
}

Future<void> tulisAturSholat(Map<String, Object?> ubah) async {
  final a = aturSholat;
  await Hp.tulis(_kunci, {'waktu': a.waktu, 'jelang': a.jelang, 'ikut': a.ikut, 'latar': a.latar, 'otomatis': a.otomatis, 'metode': a.metode, 'koreksi': a.koreksi, ...ubah});
  pasangAturSholat();
}

/// Ditulis di alamat notifikasi HP ini untuk pengirim di server: lepas = tidak usah dikirim, tambah = Imsak, Terbit, Dhuha yang diminta.
Map<String, List<String>> sholatUntukServer(bool nyala) {
  final a = aturSholat;
  if (!nyala) return {'lepas': ['jelang', ...wajib], 'tambah': const []};
  return {
    'lepas': [if (!a.jelang) 'jelang', for (final k in wajib) if (a.waktu[k] == mati) k],
    'tambah': [for (final k in urutanSholat) if (!wajib.contains(k) && a.waktu[k] != mati) k],
  };
}
