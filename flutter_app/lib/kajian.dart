// Artikel dan Video Islami: daftar dari server ditambah pilihan Admin (mk_artikel, mk_video), tanda dibaca, simpanan, dan posisi tonton di HP ini.
import 'dart:ui' show Color;

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'cari_teks.dart' show hurufDasar;
import 'data.dart';
import 'hp.dart';

String _t(Object? x) => x == null ? '' : '$x';
int _n(Object? x) => (x as num?)?.toInt() ?? 0;

/// Kategori bersama untuk artikel dan video, urut seperti di web.
const kategoriKajian = {
  'ibadah': 'Ibadah', 'fiqih': 'Fiqih', 'doa': 'Doa & Dzikir', 'quran': "Al-Qur'an & Hadits", 'tajwid': 'Tajwid & Tahsin', 'muamalah': 'Muamalah',
  'pesantren': 'Pesantren & Pendidikan', 'keluarga': 'Keluarga & Anak', 'hikmah': 'Hikmah', 'sirah': 'Sirah & Sejarah', 'khutbah': 'Khutbah',
};
const ketKategori = {
  'tajwid': "Belajar membaca Al-Qur'an dengan benar: makhraj, hukum bacaan, dan tahsin", 'ibadah': 'Shalat, puasa, zakat, haji, dan tata cara ibadah', 'fiqih': 'Hukum dan tanya jawab masalah agama sehari-hari',
  'doa': 'Doa, dzikir, wirid, dan shalawat', 'quran': 'Tafsir, kandungan ayat, dan hadits', 'muamalah': 'Jual beli, utang, riba, wakaf, waris, dan ekonomi syariah', 'pesantren': 'Santri, pondok, guru dan murid, menuntut ilmu',
  'keluarga': 'Orang tua, mendidik anak, pernikahan, dan rumah tangga', 'hikmah': 'Akhlak, tasawuf, dan renungan', 'sirah': 'Kisah Nabi, sahabat, ulama, dan sejarah Islam', 'khutbah': 'Naskah khutbah dan kultum',
};
const _palet = {
  'ibadah': (0xFF0F4F4A, 0xFF1B7A70), 'doa': (0xFF0E4A30, 0xFF1D7449), 'quran': (0xFF55381A, 0xFF8A6430), 'hikmah': (0xFF22335E, 0xFF3B5395), 'khutbah': (0xFF5A2230, 0xFF8C3849), 'keluarga': (0xFF552A4B, 0xFF87487A),
  'tajwid': (0xFF1E4E5C, 0xFF2F7A8C), 'pesantren': (0xFF1F4E3D, 0xFF2F7A5C), 'muamalah': (0xFF5A4410, 0xFF8E6C1E), 'fiqih': (0xFF1E4A5C, 0xFF2E7390), 'sirah': (0xFF4A2E1E, 0xFF7A4E32),
};
Color warnaKajian(String k) => Color((_palet[k] ?? _palet['hikmah']!).$2);
Color warnaKajianTua(String k) => Color((_palet[k] ?? _palet['hikmah']!).$1);

const _situs = {
  'kmg': ('Kemenag', 'kemenag.go.id'), 'md': ('Muhammadiyah', 'muhammadiyah.or.id'), 'sm': ('Suara Muhammadiyah', 'suaramuhammadiyah.id'), 'tarjih': ('Majelis Tarjih Muhammadiyah', 'tarjih.or.id'),
  'pwmu': ('PWMU Muhammadiyah Jatim', 'pwmu.co'), 'nu': ('NU Online', 'nu.or.id'), 'tbi': ('Tebuireng Online', 'tebuireng.online'), 'lirboyo': ('Pondok Lirboyo', 'lirboyo.net'), 'mui': ('MUI', 'mui.or.id'),
  'dmi': ('Dewan Masjid Indonesia', 'dmi.or.id'), 'nujateng': ('NU Jawa Tengah', 'nujateng.com'), 'sidogiri': ('Pondok Sidogiri', 'sidogiri.net'), 'muijatim': ('MUI Jawa Timur', 'muijatim.or.id'), 'halalmui': ('LPPOM MUI', 'halalmui.org'),
};

/// Lembaga pemilik sebuah tautan (termasuk subdomain). Kosong bila bukan situs lembaga resmi di daftar.
String sumberTautan(String u) {
  final x = Uri.tryParse(u.trim());
  if (x == null || (x.scheme != 'https' && x.scheme != 'http')) return '';
  final h = x.host.toLowerCase().replaceFirst(RegExp(r'^www\.'), '');
  return _situs.entries.where((e) => h == e.value.$2 || h.endsWith('.${e.value.$2}')).firstOrNull?.key ?? '';
}

String namaSitus(String s) => _situs[s]?.$1 ?? (s.isEmpty ? 'Sumber' : s);

String tglKajian(int t) {
  if (t <= 0) return '';
  final kini = DateTime.now().millisecondsSinceEpoch, beda = (kini + 25200000) ~/ 86400000 - (t + 25200000) ~/ 86400000;
  if (beda == 0) return (kini - t) >= 3600000 ? '${(kini - t) ~/ 3600000} jam lalu' : 'Baru saja';
  if (beda == 1) return 'Kemarin';
  final w = DateTime.fromMillisecondsSinceEpoch(t + 25200000, isUtc: true);
  return '${w.day} ${const ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][w.month - 1]} ${w.year}';
}

bool get kelolaKajian => Data.aktif?.konten ?? false;

/// Simpanan kecil berbentuk daftar di HP.
List<Map> _daftar(String k) {
  final ada = <Object?>{}; // gabungan dari dua HP bisa memuat isi yang sama dua kali
  return [for (final x in Hp.peta(k)['l'] as List? ?? const []) if (ada.add((x as Map)['i'])) x];
}
final kajianBerubah = ValueNotifier(0);

/// Isi HP berubah dari luar (simpanan tamu dari HP lain): dibaca ulang.
void segarkanKajian() {
  VideoIslami._pos = null;
  kajianBerubah.value++;
}
void _tulis(String k, Object? isi) {
  Hp.tulis(k, isi);
  kajianBerubah.value++;
}

Future<void> _simpanManual(String kol, Map<String, dynamic> isi) => FirebaseFirestore.instance.collection('mk_$kol').doc('manual').set({...isi, 'ts': DateTime.now().millisecondsSinceEpoch});

// ---------- artikel ----------
class Artikel {
  Artikel(this.m)
      : i = _t(m['i']),
        judul = _t(m['j']),
        alamat = _t(m['u']),
        sumber = _t(m['s']),
        kategori = _t(m['k']),
        gambar = _t(m['g']),
        waktu = _n(m['t']),
        manual = m['m'] == 1;
  final Map m;
  final String i, judul, alamat, sumber, kategori, gambar;
  final int waktu;
  final bool manual;
  String get asal => [namaSitus(sumber), tglKajian(waktu)].where((x) => x.isNotEmpty).join(' · ');
  String get host => Uri.tryParse(alamat)?.host.replaceFirst(RegExp(r'^www\.'), '') ?? '';
  String get namaKategori => kategoriKajian[kategori] ?? 'Artikel';
  bool get baru => waktu > DateTime.now().millisecondsSinceEpoch - 86400000 && !ArtikelIslami.dibaca(i);
}

typedef FotoSampul = ({String berkas, String oleh, String lisensi, String sumber});

abstract final class ArtikelIslami {
  static List<Artikel> _l = const [];
  static int _versi = -1;
  static Map<String, List<FotoSampul>> foto = const {};
  static List<(String, String, RegExp)> _fiqih = const [];

  /// Soal di menu Fiqih yang dibahas judul artikel atau video ini.
  static List<(String, String)> fiqih(String judul) => [for (final (id, t, re) in _fiqih) if (re.hasMatch(judul)) (id, t)].take(2).toList();

  /// Foto sampul bawaan dan kreditnya; tanpa internet sampul memakai warna kategorinya.
  static Future<void> muatFoto() async {
    await Hp.siap();
    if (foto.isNotEmpty) return;
    try {
      final d = await Berkas.json<Map>('hp/kajian');
      foto = {for (final e in (d['foto'] as Map).entries) _t(e.key): [for (final x in e.value as List) (berkas: _t((x as List)[0]), oleh: _t(x[1]), lisensi: _t(x[2]), sumber: _t(x[3]))]};
      _fiqih = [for (final x in d['fiqih'] as List) (_t((x as List)[0]), _t(x[1]), RegExp(_t(x[2]), caseSensitive: false))];
      kajianBerubah.value++;
    } catch (e) {
      debugPrint('kajian: $e');
    }
  }

  static String _polos(String u) => u.replaceFirst(RegExp(r'^https?://(www\.)?'), '').replaceFirst(RegExp(r'/$'), '');
  static List<Artikel> get semua {
    if (_versi == Toko.i.versi) return _l;
    _versi = Toko.i.versi;
    List<Artikel> isi(String d) => [for (final x in Toko.i.dok('artikel', d)?['item'] as List? ?? const []) if (x is Map && _t(x['u']).startsWith('http')) Artikel(x)];
    final l = isi('daftar'), ada = {for (final a in l) _polos(a.alamat)};
    return _l = [...l, for (final a in isi('manual')) if (!ada.contains(_polos(a.alamat))) a]..sort((a, b) => b.waktu - a.waktu);
  }

  static Artikel? cari(String i) => semua.where((a) => a.i == i).firstOrNull ?? tersimpan.where((a) => a.i == i).firstOrNull;
  static Map<String, int> hitung(Iterable<Artikel> l) {
    final o = <String, int>{};
    for (final a in l) {
      o[a.kategori] = (o[a.kategori] ?? 0) + 1;
    }
    return o;
  }

  static int _acak(String s) {
    var h = 2166136261;
    for (final c in s.codeUnits) {
      h = ((h ^ c) * 16777619) & 0xFFFFFFFF;
    }
    return h;
  }

  static FotoSampul? fotoDari(Artikel a) {
    final l = foto[a.kategori] ?? foto['hikmah'];
    if (l == null || l.isEmpty) return null;
    final p = [for (final x in semua) if (x.kategori == a.kategori) x.i].indexOf(a.i);
    return l[(p < 0 ? _acak('${a.i}f') : p + _acak(a.kategori) % l.length) % l.length];
  }

  static String alamatFoto(FotoSampul f) => 'artikel/${f.berkas}.webp';

  // tanda di HP ini
  static bool dibaca(String i) => Hp.peta('mq:artikelDibaca').containsKey(i);
  static void tandaiDibaca(Artikel a) {
    final o = Hp.peta('mq:artikelDibaca');
    if (o.containsKey(a.i)) return;
    o[a.i] = DateTime.now().millisecondsSinceEpoch;
    if (o.length > 500) (o.keys.toList()..sort((x, y) => _n(o[x]) - _n(o[y]))).take(o.length - 500).forEach(o.remove);
    final m = Hp.peta('mq:artikelMinat')..update(a.kategori, (v) => _n(v) + 1, ifAbsent: () => 1);
    Hp.tulis('mq:artikelMinat', m);
    _tulis('mq:artikelDibaca', o);
  }

  /// Dua kategori yang paling sering dibaca, setelah ada tiga artikel dibaca.
  static List<String> get minat {
    final m = Hp.peta('mq:artikelMinat');
    if (m.values.fold(0, (a, b) => a + _n(b)) < 3) return const [];
    return (m.keys.where(kategoriKajian.containsKey).toList()..sort((a, b) => _n(m[b]) - _n(m[a]))).take(2).toList();
  }

  static List<Artikel> untukAnda({int n = 4, Set<String> kecuali = const {}}) {
    final k = minat;
    return k.isEmpty ? const [] : [for (final a in semua) if (k.contains(a.kategori) && !dibaca(a.i) && !kecuali.contains(a.i)) a].take(n).toList();
  }

  static List<Artikel> get tersimpan => [for (final x in _daftar('mq:artikelSimpan')) Artikel(x)];
  static bool disimpan(String i) => _daftar('mq:artikelSimpan').any((x) => x['i'] == i);
  static bool gantiSimpan(Artikel a) {
    final l = _daftar('mq:artikelSimpan'), ada = l.any((x) => x['i'] == a.i);
    _tulis('mq:artikelSimpan', {'l': ada ? [for (final x in l) if (x['i'] != a.i) x] : [a.m, ...l].take(100).toList()});
    return !ada;
  }

  static final _stop = {...'yang dan dari untuk dengan dalam pada atau karena agar bagi oleh juga akan adalah sebagai tentang kepada para serta antara menjadi bukan hanya lebih telah sudah masih bisa dapat harus ketika saat setelah sebelum hingga sampai begini begitu inilah itulah berikut simak cara hukum makna arti sebuah seorang kita kami mereka anda tidak jangan apakah bagaimana mengapa kenapa doa bacaan lengkap latin artinya beserta sehari hari'.split(' ')};
  static Set<String> _kata(String t) => {for (final w in hurufDasar(t).replaceAll(RegExp("['’]"), '').split(RegExp(r'[^a-z0-9]+'))) if (w.length >= 4 && !_stop.contains(w)) w};
  static List<Artikel> terkait(Artikel a, [int n = 6]) {
    final k = _kata(a.judul), l = [
      for (final x in semua)
        if (x.i != a.i) (x, _kata(x.judul).intersection(k).length * 2 + (x.kategori == a.kategori ? 1 : 0) + (x.sumber != a.sumber ? .4 : 0)),
    ].where((x) => x.$2 >= 1).toList()
      ..sort((p, q) => q.$2 != p.$2 ? q.$2.compareTo(p.$2) : q.$1.waktu - p.$1.waktu);
    return [for (final x in l.take(n)) x.$1];
  }

  /// Pesan bila isian belum benar; kosong bila tersimpan.
  static Future<String> tambah(String u, String j, String k) async {
    final url = u.trim().replaceFirst(RegExp('^http://'), 'https://'), judul = j.trim().replaceAll(RegExp(r'\s+'), ' '), s = sumberTautan(url);
    if (s.isEmpty) return 'Tautan harus dari situs lembaga resmi di daftar.';
    if (judul.length < 8) return 'Tulis judul artikel.';
    if (semua.any((a) => _polos(a.alamat) == _polos(url))) return 'Artikel ini sudah ada di daftar.';
    final m = {'i': 'm${_acak(url).toRadixString(36)}', 'j': judul.length > 200 ? judul.substring(0, 200) : judul, 'u': url, 's': s, 'k': k, 't': DateTime.now().millisecondsSinceEpoch, 'm': 1};
    await _simpanManual('artikel', {'item': [m, ...?Toko.i.dok('artikel', 'manual')?['item'] as List?].take(300).toList()});
    return '';
  }

  static Future<void> hapus(String i) => _simpanManual('artikel', {'item': [for (final x in Toko.i.dok('artikel', 'manual')?['item'] as List? ?? const []) if ((x as Map)['i'] != i) x]});
}

// ---------- video ----------
const _channel = {
  'arirkm': 'Ari RKM · Kelas Tajwid', 'maqdis': 'Metode Maqdis', 'ambya': 'Ambya Abu Fathin', 'akademitahsin': 'Akademi Tahsin', 'tajwidpemula': 'Belajar Tajwid Pemula',
  'yassar': 'Yassar Qur\'an Academy', 'metodeummi': 'Belajar Ngaji Metode Ummi', 'ngajisyafii': 'Ngaji Mazhab Syafi\'i', 'nawawi': 'Ma\'had Imam An-Nawawi',
  'tjfiqih': 'Tanya Jawab Fiqih Syafi\'i', 'nu': 'NU Online', 'smtv': 'Suara Muhammadiyah TV', 'tbi': 'Tebuireng', 'lirboyo': 'Pondok Lirboyo', 'sidogiri': 'Sidogiri TV',
  'uah': 'Ustadz Adi Hidayat', 'uas': 'Ustadz Abdul Somad', 'gusbaha': 'Gus Baha · Santri Gayeng', 'khalid': 'Ustadz Khalid Basalamah', 'gontor': 'Gontor TV', 'gontor2': 'Gontor TV',
  'halimah': 'Ustadzah Halimah Alaydrus', 'hanan': 'Ustadz Hanan Attaki', 'aisah': 'dr. Aisah Dahlan', 'radiotajwid': 'Radio Tajwid', 'rumahtajwid': 'Rumah Tajwid',
  'udaridwan': 'Uda Ridwan Channel', 'hardi': 'Ustadz Hardi Damri, Lc.', 'aisar': 'Aisar TV · Ust. Abu Hamid Fauzi', 'ayotahsin': 'Ayo Tahsin', 'ahsantv': 'Ahsan TV · Talaqqi',
  'ngajilagi': 'Ngaji Lagi Indonesia', 'tilawati': 'Tilawati Pusat', 'ummi': 'Ummi Foundation', 'wafa': 'Wafa Indonesia', 'ayman': 'Syaikh Ayman Suwaid', 'qs': 'Quraish Shihab',
  'buya': 'Buya Yahya · Al-Bahjah TV', 'oemarmita': 'Ustadz Oemar Mita', 'fatihkarim': 'Ustadz Fatih Karim · Cinta Quran TV', 'admin': 'Pilihan pondok',
};

class Video {
  Video(this.m)
      : i = _t(m['i']),
        judul = _t(m['j']),
        sumber = _t(m['s']),
        kategori = _t(m['k']),
        waktu = _n(m['t']),
        manual = m['m'] == 1,
        detik = _n(m['d']),
        langsung = m['l'] == 1 || m['l'] == true,
        pilihan = m['p'] == 1 || m['p'] == true;
  final Map m;
  final String i, judul, sumber, kategori;
  final int waktu;
  final bool manual, pilihan, langsung;

  /// Panjang video dalam detik; 0 bila belum diketahui (web v26.2).
  final int detik;

  /// Dipakai di sudut sampul: yang belum punya data memakai catatan pernah ditonton.
  int get lama => detik > 0 ? detik : VideoIslami.posisi(i)?.d ?? 0;

  /// Penyaring ustadz atau channel: channel yang punya dua sumber dihitung satu.
  String get kunciChannel => sumber == 'admin' ? 'sn:${_t(m['sn'])}' : sumber.replaceFirst(RegExp(r'2$'), '');
  String get channel => _t(m['sn']).isNotEmpty ? _t(m['sn']) : _channel[sumber] ?? 'YouTube';
  String get asal => [channel, tglKajian(waktu)].where((x) => x.isNotEmpty).join(' · ');
  String get namaKategori => kategoriKajian[kategori] ?? 'Kajian';
  String get sampul => 'https://i.ytimg.com/vi/$i/mqdefault.jpg';
  String get sampulBesar => 'https://i.ytimg.com/vi/$i/hqdefault.jpg';
  String get alamat => 'https://www.youtube.com/watch?v=$i';
  bool get baru => waktu > DateTime.now().millisecondsSinceEpoch - 86400000 && VideoIslami.posisi(i) == null;
}

/// 754 → "12:34", 3661 → "1:01:01".
String jamVideo(int d) {
  String dua(int n) => '$n'.padLeft(2, '0');
  return d >= 3600 ? '${d ~/ 3600}:${dua(d % 3600 ~/ 60)}:${dua(d % 60)}' : '${d ~/ 60}:${dua(d % 60)}';
}

/// "12 menit" atau "1 jam 5 menit".
String panjangVideo(int d) {
  final m = (d / 60).round() < 1 ? 1 : (d / 60).round();
  return m < 60 ? '$m menit' : '${m ~/ 60} jam${m % 60 > 0 ? ' ${m % 60} menit' : ''}';
}

/// Nama channel yang berupa orang; sisanya pondok, lembaga, dan kelas.
bool channelOrang(String n) => RegExp(r'^(Ustadz|Ustadzah|Buya|Gus|dr\.|Quraish|Uda|Ari|Ambya)(?=\s)').hasMatch(n);

typedef BagianSeri = ({Video v, int n});

/// Id video dari tautan YouTube. Kosong bila bukan.
String idYoutube(String u) {
  final x = Uri.tryParse(u.trim());
  if (x == null || !RegExp(r'(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$').hasMatch(x.host)) return '';
  return RegExp(r'(?:youtu\.be/|[?&]v=|/shorts/|/embed/|/live/)([\w-]{11})').firstMatch(u)?[1] ?? '';
}

abstract final class VideoIslami {
  /// Video yang disembunyikan Admin tidak tampil di mana pun.
  static bool disembunyikan(String i) => (Toko.i.dok('video', 'manual')?['sembunyi'] as List? ?? const []).contains(i);
  static List<Video> _l = const [];
  static Map<String, List<BagianSeri>> _seri = const {};
  static int _versi = -1;

  static List<Video> get semua {
    if (_versi == Toko.i.versi) return _l;
    _versi = Toko.i.versi;
    final man = Toko.i.dok('video', 'manual'), buang = {for (final x in man?['sembunyi'] as List? ?? const []) _t(x)}, ada = <String>{};
    _l = [
      for (final x in [...?man?['item'] as List?, ...?Toko.i.dok('video', 'daftar')?['item'] as List?])
        if (x is Map && RegExp(r'^[\w-]{11}$').hasMatch(_t(x['i'])) && !buang.contains(_t(x['i'])) && ada.add(_t(x['i']))) Video(x),
    ]..sort((a, b) => b.waktu - a.waktu);
    _seri = _susunSeri(_l);
    return _l;
  }

  static final _pola = RegExp(r'(?:^|[\s\-–—|:,(\[])(?:part|bagian|bag\.?|eps?\.?|episode|seri|sesi|pertemuan(?:\s*ke)?|kajian\s*ke|jilid|vol\.?)\s*[-#:.]?\s*(?:ke[-\s]?)?(\d{1,3})\b[)\]]?|\s#(\d{1,3})\b', caseSensitive: false);

  /// "Kajian Fiqih Shalat Part 2: Rukun" → (2, "kajian fiqih shalat").
  static (int, String)? nomorSeri(String j) {
    final m = _pola.firstMatch(j);
    if (m == null) return null;
    String bersih(String t) => t.toLowerCase().replaceAll(RegExp('[^a-z0-9\u00C0-\u024F\\s]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
    var dasar = bersih(j.substring(0, m.start));
    if (dasar.length < 8) dasar = bersih(j.replaceFirst(m[0]!, ' '));
    return dasar.length >= 6 ? (int.parse(m[1] ?? m[2]!), dasar) : null;
  }

  static Map<String, List<BagianSeri>> _susunSeri(List<Video> l) {
    final g = <String, List<BagianSeri>>{};
    for (final v in l) {
      if (nomorSeri(v.judul) case (final n, final d)) (g['${v.channel}|$d'] ??= []).add((v: v, n: n));
    }
    return {
      for (final a in g.values)
        if (a.length > 1)
          for (final x in a..sort((p, q) => p.n != q.n ? p.n - q.n : p.v.waktu - q.v.waktu)) x.v.i: a,
    };
  }

  static List<BagianSeri>? seri(String i) => semua.isEmpty ? null : _seri[i];
  static List<Video> get pilihan => [for (final v in semua) if (v.pilihan) v];
  static Video? cari(String i) => [...semua, ...tersimpan, ...riwayat].where((v) => v.i == i).firstOrNull;

  /// Video kategori Tajwid & Tahsin yang judulnya cocok, beragam channel dulu.
  static List<Video> tajwid(RegExp re, [int n = 6]) {
    final l = [for (final v in semua) if (v.kategori == 'tajwid' && re.hasMatch(v.judul)) v], ada = <String>{}, a = [for (final v in l) if (ada.add(v.sumber)) v];
    return [...a, for (final v in l) if (!a.contains(v)) v].take(n).toList();
  }

  // posisi tonton: {p: detik, d: durasi, t: waktu, v: data video}
  static Map<String, Object?>? _pos;
  static Map<String, Object?> get _posisi => _pos ??= Hp.peta('mq:videoPos');
  static ({int p, int d})? posisi(String i) => _posisi[i] is Map ? (p: _n((_posisi[i] as Map)['p']), d: _n((_posisi[i] as Map)['d'])) : null;
  static void catat(Video v, double p, double d, {bool selesai = false}) {
    if (d <= 0) return;
    final o = _posisi, lama = posisi(v.i);
    o[v.i] = {'p': selesai ? d.round() : p.round(), 'd': d.round(), 't': DateTime.now().millisecondsSinceEpoch, 'v': {for (final k in const ['i', 'j', 's', 'k', 't', 'sn', 'd', 'l']) if (v.m[k] != null) k: v.m[k]}};
    if (o.length > 80) (o.keys.toList()..sort((a, b) => _n((o[a] as Map)['t']) - _n((o[b] as Map)['t']))).take(o.length - 80).forEach(o.remove);
    Hp.tulis('mq:videoPos', o);
    if (lama == null || selesai || (lama.p - p).abs() > 20) kajianBerubah.value++;
  }

  static double persen(String i) => switch (posisi(i)) { (:final p, :final d) when d > 0 => (p / d).clamp(0, 1).toDouble(), _ => 0 };
  static bool selesai(String i) => persen(i) >= .92;
  static int lanjutDetik(String i) => switch (posisi(i)) { (:final p, :final d) when p > 15 && p < d - 30 => p, _ => 0 };
  static List<Map> get _urut => [for (final x in _posisi.values) x as Map]..sort((a, b) => _n(b['t']) - _n(a['t']));
  static List<Video> get riwayat => [for (final x in _urut) Video(x['v'] as Map)];
  static List<Video> get lanjutkan => [for (final x in _urut) if (_n(x['d']) > 0 && _n(x['p']) / _n(x['d']) > .03 && _n(x['p']) / _n(x['d']) < .92) Video(x['v'] as Map)];
  static void hapusRiwayat() {
    _pos = {};
    _tulis('mq:videoPos', null);
  }

  static List<Video> get tersimpan => [for (final x in _daftar('mq:videoSimpan')) Video(x)];
  static bool disimpan(String i) => _daftar('mq:videoSimpan').any((x) => x['i'] == i);
  static bool gantiSimpan(Video v) {
    final l = _daftar('mq:videoSimpan'), ada = l.any((x) => x['i'] == v.i);
    _tulis('mq:videoSimpan', {'l': ada ? [for (final x in l) if (x['i'] != v.i) x] : [v.m, ...l].take(100).toList()});
    return !ada;
  }

  static bool get otomatis => Hp.teks('mq:videoAuto') != '0';
  static void aturOtomatis(bool v) => _tulis('mq:videoAuto', v ? '1' : '0');

  // pilihan Admin
  static Map<String, dynamic> get _man => {'item': [...?Toko.i.dok('video', 'manual')?['item'] as List?], 'sembunyi': [...?Toko.i.dok('video', 'manual')?['sembunyi'] as List?]};
  static Future<void> _simpan(List item, List buang) => _simpanManual('video', {'item': item.take(200).toList(), 'sembunyi': buang.length > 400 ? buang.sublist(buang.length - 400) : buang});
  static Future<String> tambah(String u, String j, String channel, String k) async {
    final id = idYoutube(u), judul = j.trim();
    if (id.isEmpty) return 'Tempel tautan video YouTube.';
    if (judul.length < 5) return 'Tulis judul video.';
    if (semua.any((v) => v.i == id)) return 'Video ini sudah ada.';
    final m = _man;
    await _simpan([{'i': id, 'j': judul.length > 160 ? judul.substring(0, 160) : judul, 's': 'admin', if (channel.trim().isNotEmpty) 'sn': channel.trim(), 'k': k, 't': DateTime.now().millisecondsSinceEpoch, 'm': 1}, ...m['item'] as List], [for (final x in m['sembunyi'] as List) if (x != id) x]);
    return '';
  }

  static Future<void> gantiPilihan(Video v) async {
    final m = _man, l = m['item'] as List, ada = l.any((x) => (x as Map)['i'] == v.i);
    final bawaan = (Toko.i.dok('video', 'daftar')?['item'] as List? ?? const []).any((x) => x is Map && x['i'] == v.i && (x['p'] == 1 || x['p'] == true));
    final baru = v.pilihan
        // pilihan bawaan server dilepas dengan p: 0, supaya tidak muncul lagi dari daftar otomatis
        ? [if (bawaan) {...v.m, 'p': 0}, for (final x in l) if ((x as Map)['i'] != v.i) x else if (!bawaan && x['m'] == 1) {...x}..remove('p')]
        : ada
            ? [for (final x in l) (x as Map)['i'] == v.i ? {...x, 'p': 1} : x]
            : [{...v.m, 'p': 1}, ...l];
    await _simpan(baru, m['sembunyi'] as List);
  }

  static Future<void> buang(Video v) {
    final m = _man;
    return _simpan([for (final x in m['item'] as List) if ((x as Map)['i'] != v.i) x], [...m['sembunyi'] as List, if (!v.manual) v.i]);
  }
}
