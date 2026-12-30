// Membuka aplikasi tanpa akun (src/publik.js, tamu_id.js): kabar umum, suka satu per HP, dan nama tamu untuk Games Islami.
import 'dart:async';

import 'package:flutter/foundation.dart';

import 'data.dart';
import 'hp.dart';
import 'kabar.dart';
import 'menu.dart';

const idTamu = 'tamu';

/// Urutan menu Beranda tamu di web (v23.4): 7 pertama tampil, sisanya di Lainnya.
const menuTamu = [
  Menu("Al-Qur'an", 'quranI', 'teal'), Menu('Dzikir & Doa', 'doaI', 'teal'), Menu('Tajwid', 'tajwidI', 'teal'), Menu('Fiqih', 'fiqihI', 'teal'),
  Menu('Kitab', 'maktabahI', 'teal'), Menu('Games Islami', 'bintang', 'gold'), Menu('Infaq', 'hati', 'coral'), Menu('Kamus Bahasa', 'kamusI', 'coral'), Menu('Jadwal Sholat', 'jamI', 'teal'),
  Menu('Tafsir', 'tafsirI', 'teal'), Menu('Tanya Kitab', 'obrolan', 'teal'), Menu('Hadits', 'iqra', 'teal'), Menu('Video', 'videoI', 'teal'), Menu('Artikel', 'artikelI', 'teal'),
];

/// Nama tamu ditanya sekali per HP, hanya untuk Games Islami. Nama lengkapnya tidak pernah tampil ke umum.
abstract final class NamaTamu {
  static const kunci = 'mq:tamu-id', kunciKirim = 'mq:tamu-kirim', _k = kunci;
  static String get nama => '${Hp.peta(_k)['nama'] ?? ''}';
  static bool sah(String n) => RegExp(r'\p{L}.*\p{L}', unicode: true).hasMatch(n);

  static Future<void> simpan(String n) async {
    await catat(n);
    unawaited(kirim(segera: true));
  }

  static Future<void> catat(String n) => Hp.tulis(_k, {'nama': rapi(n), 'gol': 'dewasa', 'ts': Hp.peta(_k)['ts'] ?? DateTime.now().millisecondsSinceEpoch});

  static String rapi(String n) {
    final x = n.replaceAll(RegExp(r'\s+'), ' ').trim();
    return x.length > 40 ? x.substring(0, 40) : x;
  }

  /// Dikirim paling banyak sekali sehari, supaya Admin tahu kapan terakhir dibuka.
  static Future<void> kirim({bool segera = false}) async {
    final d = Hp.peta(_k), email = '${Hp.peta('mq:tamu-akun')['email'] ?? ''}';
    if (nama.isEmpty) return;
    final hari = '${L.today()}|$nama|$email';
    if (!segera && Hp.teks(kunciKirim) == hari) return;
    try {
      await Data.tulisTamu({'nama': nama, 'gol': '${d['gol'] ?? 'dewasa'}', if (email.isNotEmpty) 'email': email.length > 120 ? email.substring(0, 120) : email, 'ts': d['ts'] ?? L.kini(), 'terakhir': DateTime.now().millisecondsSinceEpoch});
      await Hp.tulis(kunciKirim, hari);
    } catch (e) {
      debugPrint('nama tamu: $e'); // dicoba lagi saat aplikasi dibuka berikutnya
    }
  }
}

typedef KabarUmum = ({Kabar x, Dok d});

/// Kabar yang boleh dibaca siapa saja, disalin dari akun Admin ke mk_publik. Tidak ada data pondok lain yang dibaca.
class KabarTamu extends ChangeNotifier {
  KabarTamu._();
  static final i = KabarTamu._();
  static const _ks = 'mq:suka-tamu';

  StreamSubscription<List<Dok>>? _sub;
  List<Dok> _l = const [];
  int batas = 0;
  bool siap = false, galat = false;

  void ikuti(int n) {
    if (n <= batas) return;
    batas = n;
    _sub?.cancel();
    _sub = Data.publik(n).listen((l) {
      _l = l;
      siap = true;
      galat = false;
      notifyListeners();
    }, onError: (Object e) {
      debugPrint('kabar umum: $e');
      siap = galat = true;
      batas = 0; // boleh dicoba lagi
      notifyListeners();
    });
  }

  void ulangi() {
    batas = 0;
    siap = galat = false;
    notifyListeners();
    ikuti(8);
  }

  void tutup() {
    _sub?.cancel();
    _sub = null;
    batas = 0;
    siap = galat = false;
    _l = const [];
  }

  bool get lagi => _l.length >= batas && batas > 0;

  static Kabar dari(Dok d) {
    String t(String k) => ada(d[k]) ? '${d[k]}' : '';
    final tipe = t('tipe'), link = t('link'), poster = t('poster');
    bool https(String s) => s.startsWith('https://');
    return Kabar(
      id: '${d['id']}', tipe: tipe, label: t('label'), rubrik: t('rubrik'), judul: t('judul'), isi: t('isi'), waktu: (angka(d['waktu']) ?? 0).toInt(),
      nama: t('nama'), ayah: t('ayah'), juz: t('juz'), catatan: t('catatan'), link: https(link) ? link : '', poster: https(poster) ? poster : '', tglLabel: t('tglLabel'),
      staf: ada(d['fotoRef']) ? 'publik:${d['fotoRef']}' : null,
      foto: [for (final f in (d['fotos'] as List?) ?? const []) '$f'],
      resmi: d['pengumuman'] == true || const {'resmi', 'kegiatan', 'pengumuman'}.contains(tipe),
      fakta: [
        for (final (k, n) in const [('kelas', 'Kelas'), ('asrama', 'Asrama'), ('halaqah', 'Halaqah'), ('penguji', 'Penguji'), ('nilai', 'Nilai')])
          if (t(k).isNotEmpty && t(k) != '—' && t(k) != 'Belum tercatat') (n, t(k)),
      ],
    );
  }

  /// Salinan umum ditambah pengingat ibadah yang dihitung di HP.
  List<KabarUmum> get semua => [
        for (final x in KabarData.semua) if (x.ingat != null) (x: x, d: const <String, dynamic>{}),
        for (final d in _l) if (KabarData.tampil('${d['id']}', '')) (x: dari(d), d: d),
      ]..sort((a, b) => b.x.waktu.compareTo(a.x.waktu));

  // ---------- suka: satu per HP ----------
  bool suka(String id) => Hp.peta(_ks)[id] != null;
  final _sibuk = <String>{};

  static int jumlahSuka(Dok d, bool saya) {
    final n = ((angka(d['nSuka']) ?? 0) + ((angka(d['nTamu']) ?? 0) < 0 ? 0 : angka(d['nTamu']) ?? 0)).toInt();
    return saya && n < 1 ? 1 : n;
  }

  Future<bool> gantiSuka(String id, bool ya) async {
    if (_sibuk.contains(id) || suka(id) == ya) return true;
    Future<void> tandai(bool v) async {
      await Hp.tulis(_ks, {for (final e in Hp.peta(_ks).entries) if (e.key != id) e.key: e.value, if (v) id: DateTime.now().millisecondsSinceEpoch});
      notifyListeners();
    }

    _sibuk.add(id);
    await tandai(ya);
    try {
      await Data.sukaTamu(id, ya);
      return true;
    } catch (e) {
      debugPrint('suka tamu: $e');
      // catatan di HP pernah terhapus padahal sudah suka: cukup ditandai
      if ('$e'.contains('permission-denied')) return true;
      await tandai(!ya);
      return false;
    } finally {
      _sibuk.remove(id);
    }
  }
}
