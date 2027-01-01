// Games Islami: penyusun soal, kemajuan di HP, pemain, dan papan juara (src/kuis.js, kuis_level.js, kuis_anak.js, kuis_dasar.js, kuis_gol.js, kuis_pemain.js).
// Soal tidak dikarang: soal tulisan tangan dari tools/kuis, selebihnya disusun dari teks mushaf, data surah, Asmaul Husna, doa, dan huruf.
// Pengacaknya sama dengan web, jadi Kuis bersama berisi soal yang sama di semua HP.
import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'data.dart';
import 'hp.dart';
import 'kabar.dart' show KabarData, kataKasar;
import 'kesantrian.dart' show panggilan;
import 'quran_meta.dart';

// ---------- pengacak (src/acak.js, hitungan 32 bit) ----------
typedef Acak = double Function();

int _imul(int a, int b) {
  final al = a & 0xFFFF, ah = (a >>> 16) & 0xFFFF;
  return ((al * (b & 0xFFFFFFFF)) + (((ah * (b & 0xFFFF)) & 0xFFFF) << 16)) & 0xFFFFFFFF;
}

Acak pengacak(int benih) {
  var t = benih & 0xFFFFFFFF;
  return () {
    t = (t + 0x6D2B79F5) & 0xFFFFFFFF;
    var r = _imul(t ^ (t >>> 15), 1 | t);
    r = (r ^ ((r + _imul(r ^ (r >>> 7), 61 | r)) & 0xFFFFFFFF)) & 0xFFFFFFFF;
    return ((r ^ (r >>> 14)) & 0xFFFFFFFF) / 4294967296;
  };
}

int _benih(Acak r) => (r() * 1e9).floor();

List<T> acakDaftar<T>(Iterable<T> l, int benih) {
  final a = [...l], r = pengacak(benih);
  for (var i = a.length - 1; i > 0; i--) {
    final j = (r() * (i + 1)).floor(), x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}

T ambil<T>(Acak r, List<T> l) => l[(r() * l.length).floor()];

({List<T> opsi, int benar}) susunOpsi<T>(Acak r, T benar, List<T> salah) {
  final o = acakDaftar([benar, ...salah], _benih(r));
  return (opsi: o, benar: o.indexOf(benar));
}

int sidik(String s) {
  var h = 2166136261;
  for (final c in s.codeUnits) {
    h = _imul((h ^ c) & 0xFFFFFFFF, 16777619);
  }
  return h;
}

// ---------- pengecoh ----------
const _awal = ['meng', 'mem', 'men', 'me', 'peng', 'pem', 'pen', 'pe', 'ber', 'ter', 'ke', 'di', 'se'], _akhir = ['kan', 'nya', 'an', 'i'];
String _dasar(String w) {
  for (final p in _awal) {
    if (w.startsWith(p) && w.length - p.length >= 4) {
      w = w.substring(p.length);
      break;
    }
  }
  for (final x in _akhir) {
    if (w.endsWith(x) && w.length - x.length >= 4) {
      w = w.substring(0, w.length - x.length);
      break;
    }
  }
  return w;
}

const _umumKata = {'yang', 'maha', 'lagi', 'dan', 'segala', 'pemberi', 'memberi', 'atas', 'para', 'dari', 'penuh', 'sangat'};
final _bukanHuruf = RegExp(r'[^a-z\s]'), _spasi = RegExp(r'\s+');
List<String> _pangkal(String t) => [for (final w in t.toLowerCase().replaceAll(_bukanHuruf, ' ').split(_spasi)) if (w.length > 2 && !_umumKata.contains(w)) _dasar(w)];

/// Artinya berdekatan ("Berkuasa" dan "Kuasa"), jadi tidak boleh saling mengecoh.
bool mirip(String a, String b) {
  final x = _pangkal(a), y = _pangkal(b);
  return x.any((w) => y.any((v) => w == v || (w.length >= 4 && v.length >= 4 && (w.contains(v) || v.contains(w)))));
}

List<T> pengecoh<T>(Acak r, Iterable<T> calon, bool Function(T, List<T>) ok, [int n = 3]) {
  final o = <T>[];
  for (final c in acakDaftar(calon, _benih(r))) {
    if (o.length >= n) break;
    if (ok(c, o)) o.add(c);
  }
  return o;
}

// ---------- bentuk soal ----------
/// Gambar di soal atau pilihan: benda, bangun berwarna, sejumlah benda, campuran cat, atau pola.
class Rupa {
  const Rupa({this.gb, this.bg, this.hit, this.campur, this.pola});
  final String? gb;
  final (String, String)? bg, campur;
  final (String, int)? hit;
  final List<(String, String)>? pola;

  @override
  String toString() => gb != null ? 'gb:$gb' : bg != null ? 'bg:${bg!.$1},${bg!.$2}' : hit != null ? 'hit:${hit!.$1},${hit!.$2}' : campur != null ? 'campur:${campur!.$1},${campur!.$2}' : 'pola:${[for (final (a, b) in pola!) '$a,$b'].join(';')}';
}

class OpsiKuis {
  const OpsiKuis({this.t = '', this.ar, this.ark, this.rupa});
  final String t;
  final String? ar, ark;
  final Rupa? rupa;

  @override
  String toString() => [t, ar ?? '', ark ?? '', if (rupa != null) '$rupa'].join('~');
}

/// Satu soal. [k]: p pilih jawaban, b benar atau salah, u urutkan, m pasangkan.
class SoalKuis {
  SoalKuis(this.k, this.kunci, this.t,
      {this.ar, this.lt, this.kutip, this.ucap, this.sebut, this.j = '', this.s = '', this.opsi = const [], this.benar = 0, this.o = const [], this.pas = const [], this.gb, this.angka = false, this.rumus = false, this.tengah = false, this.diam = 0, this.buka});
  final String k, kunci, t, j, s;
  final String? ar, lt, kutip, ucap, sebut;
  final List<OpsiKuis> opsi;

  /// Nomor pilihan yang benar; untuk benar/salah: 1 = benar.
  final int benar;
  final List<String> o;
  final List<(String, String)> pas;
  final Rupa? gb;
  final bool angka, rumus, tengah;
  final int diam;
  final (String, Map<String, Object>)? buka;
  List<String> tampil = const [], kanan = const [];

  bool get lanjutan => kunci.startsWith('lj') && buka != null;
  String get jawaban => k == 'p' ? opsi[benar].ar ?? opsi[benar].t : k == 'b' ? (benar == 1 ? 'Benar' : 'Salah') : '';

  /// Ringkasan isi soal untuk dicocokkan dengan web.
  @visibleForTesting
  String get cap => [k, kunci, t, ar ?? '', lt ?? '', kutip ?? '', j, s, benar, opsi.join('|'), o.join('|'), [for (final (a, b) in pas) '$a=$b'].join('|'), tampil.join('|'), kanan.join('|'), gb ?? ''].join('#');
}

// ---------- isi ----------
abstract final class IsiKuis {
  static const _alamat = 'hp/kuis';
  static List<List> asma = const [], doa = const [];
  static Map<int, List<String>> pendek = const {};
  static Map<String, List<List<Map>>> bank = const {};
  /// Soal dari bank tanya jawab bersumber kitab (src/kuis_bank.js): [macam h/d/f, soal atau istilah, jawaban, penjelasan, nomor kitab, id bank].
  static List<List> soal = const [];
  static List<List<String>> pasang = const [];
  static List<String> kitab = const [];
  static Map<String, List<List<int>>> nomor = const {};
  static List<(String, String, String)> huruf = const [];
  static Map<String, String> gambar = const {};
  static bool get siap => asma.isNotEmpty;
  static Future<void>? _jalan;

  static Future<void> muat() => siap ? Future.value() : _jalan ??= _muat().whenComplete(() => _jalan = null);
  static Future<void> _muat() async {
    final d = await Berkas.json<Map>(_alamat);
    doa = [for (final x in d['doa'] as List) x as List];
    final kunci = [for (final k in (d['pendek'] as Map).keys) int.parse('$k')]..sort();
    pendek = {for (final k in kunci) k: [for (final x in d['pendek']['$k'] as List) '$x']};
    bank = {for (final e in (d['kuis'] as Map).entries) '${e.key}': [for (final l in e.value as List) [for (final q in l as List) q as Map]]};
    final b = d['bank'] as Map;
    soal = (b['soal'] as List).cast<List>();
    pasang = [for (final x in b['pasang'] as List) List<String>.from(x as List)];
    kitab = List<String>.from(b['kitab'] as List);
    nomor = {for (final e in (b['tema'] as Map).entries) '${e.key}': [for (final l in e.value as List) [for (final n in l as List) (n as num).toInt()]]};
    huruf = [for (final h in d['huruf'] as List) ('${h[0]}', '${h[1]}', '${h[2]}')];
    gambar = {for (final e in (d['gambar'] as Map).entries) '${e.key}': '${e.value}'};
    asma = [for (final x in d['asma'] as List) x as List];
    Berkas.lupakan(_alamat);
  }
}

const mushafKemenag = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
String namaSurah(int s) => daftarSurah[s - 1].nama;
List<int> _rentang(int a, int b) => [for (var i = a; i <= b; i++) i];
(String, Map<String, Object>) _keAyat(int s, int a) => ('ayat', {'s': s, 'a': a});
String _besar(String t) => t[0].toUpperCase() + t.substring(1);

// ---------- soal dari data aplikasi ----------
SoalKuis? _soalLanjut(Acak r, List<int>? hanya) {
  const maks = 110;
  final calon = <(int, int)>[];
  for (final e in IsiKuis.pendek.entries) {
    if (hanya != null && !hanya.contains(e.key)) continue;
    final a = e.value;
    bool unik(String t) => a.where((x) => x == t).length == 1;
    for (var n = 1; n < a.length; n++) {
      final t1 = a[n - 1], t2 = a[n];
      if (t1.length <= maks && t2.length <= maks && unik(t1) && unik(t2)) calon.add((e.key, n));
    }
  }
  for (var coba = 0; coba < 20; coba++) {
    final (s, n) = ambil(r, calon);
    final a = IsiKuis.pendek[s]!, benar = a[n];
    final lain = {for (final (i, t) in a.indexed) if (i != n && i != n - 1 && t.length <= maks && t != benar) t};
    final sl = pengecoh<String>(r, lain, (c, o) => !o.contains(c));
    if (sl.length < 3) continue;
    final (:opsi, benar: b) = susunOpsi(r, benar, sl);
    return SoalKuis('p', 'lj$s.$n', 'Apa lanjutan ayat ini? (${namaSurah(s)})',
        ar: a[n - 1], opsi: [for (final x in opsi) OpsiKuis(ar: x)], benar: b, s: 'QS. ${namaSurah(s)}: $n–${n + 1} · $mushafKemenag', buka: _keAyat(s, n));
  }
  return null;
}

final _dikenal = [1, 2, 3, 12, 18, 19, 36, 55, 56, 67, ..._rentang(78, 114)];
SoalKuis _soalSurah(Acak r, String sub, List<int>? hanya, {String? kunci, String s = mushafKemenag}) {
  final n = ambil(r, hanya ?? _dikenal), x = daftarSurah[n - 1];
  SoalKuis jadi(String t, List<OpsiKuis> opsi, int benar, {int? ke, String? sumber}) => SoalKuis('p', kunci == null ? '$sub$n' : '$kunci${ke ?? n}', t, opsi: opsi, benar: benar, s: sumber ?? s, buka: _keAyat(ke ?? n, 1));
  (List<OpsiKuis>, int) angka(int benar, int lo, int hi) {
    final c = [for (var v = benar - 6 > lo ? benar - 6 : lo; v <= (benar + 6 < hi ? benar + 6 : hi); v++) if (v != benar) v];
    final op = [benar, ...pengecoh<int>(r, c, (v, o) => !o.contains(v))]..sort();
    return ([for (final v in op) OpsiKuis(t: '$v')], op.indexOf(benar));
  }

  switch (sub) {
    case 'urut':
      final (o, b) = angka(n, 1, 114);
      return jadi("Surah ${x.nama} adalah surah ke-berapa dalam Al-Qur'an?", o, b);
    case 'ayat':
      final (o, b) = angka(x.ayat, 3, 286);
      return jadi('Berapa jumlah ayat surah ${x.nama}?', o, b);
    case 'jenis':
      return jadi('Surah ${x.nama} tergolong surah …', const [OpsiKuis(t: 'Makkiyah'), OpsiKuis(t: 'Madaniyah')], x.jenis == 'Makkiyah' ? 0 : 1, sumber: kunci == null ? '$s (keterangan surah)' : null);
    case 'juz':
      final awal = [for (final (j, y) in awalJuz.indexed) if (y.$2 == 1 && y.$1 > 1) (j + 1, y.$1)];
      final (j, sb) = ambil(r, awal);
      final sl = pengecoh<int>(r, {for (final y in awalJuz) if (y.$1 != sb) y.$1}, (v, o) => !o.contains(v));
      final (:opsi, :benar) = susunOpsi(r, sb, sl);
      return jadi('Juz $j diawali dengan surah …', [for (final v in opsi) OpsiKuis(t: namaSurah(v))], benar, ke: sb);
    default:
      String arti(int v) => daftarSurah[v - 1].arti;
      final sl = pengecoh<int>(r, [for (var v = 1; v <= 114; v++) if (v != n) v], (v, o) => !mirip(arti(v), x.arti) && arti(v) != x.arti && !o.any((u) => arti(u) == arti(v)));
      final (:opsi, :benar) = susunOpsi(r, n, sl);
      return jadi('Arti nama surah ${x.nama} adalah …', [for (final v in opsi) OpsiKuis(t: arti(v))], benar);
  }
}

/// Hari ke berapa sejak 1970 menurut tanggal pondok; untuk pilihan yang berganti tiap hari.
int get hariKeKuis => DateTime.parse('${L.today()}T00:00:00Z').millisecondsSinceEpoch ~/ 86400000;

// ---------- tema ----------
typedef TemaKuis = ({String id, String n, int w, List<String> lv});
const temaKuis = <TemaKuis>[
  (id: 'fiqih', n: 'Fiqih', w: 0xFF0E6B5D, lv: ['Air dan najis', 'Wudhu, mandi, tayammum', 'Sholat', 'Puasa, zakat, jenazah', 'Haji dan jual beli']),
  (id: 'quran', n: "Al-Qur'an", w: 0xFF2A5F9E, lv: ['Mengenal surah', 'Sambung ayat: surah pendek', 'Juz dan jumlah ayat', 'Sambung ayat: Al-Fajr sampai Al-Bayyinah', 'Sambung ayat: awal Juz 30']),
  (id: 'tajwid', n: 'Tajwid', w: 0xFF8A5520, lv: ['Tempat keluar huruf', 'Tebal, tipis, memantul', 'Nun dan mim', 'Panjang mad', 'Berhenti dan lainnya']),
  (id: 'adab', n: 'Adab & Akhlak', w: 0xFFA2433F, lv: ['Sehari-hari', 'Menuntut ilmu', "Bersama Al-Qur'an", 'Taubat dan sabar', 'Lebih dalam']),
  (id: 'asma', n: 'Asmaul Husna', w: 0xFF8F6708, lv: ['Nama 1 sampai 20', 'Nama 21 sampai 40', 'Nama 41 sampai 60', 'Nama 61 sampai 80', 'Nama 81 sampai 99']),
  (id: 'doa', n: 'Doa Harian', w: 0xFF5A4A9C, lv: ['Setiap hari', 'Rumah dan masjid', 'Cuaca, jalan, dan sakit', 'Ilmu dan perlindungan', 'Doa pilihan']),
  (id: 'rukun', n: 'Islam & Iman', w: 0xFF0E7490, lv: ['Rukun Islam', 'Rukun iman', 'Malaikat', 'Kitab, nabi, dan rasul', 'Lebih dalam']),
  (id: 'sholatku', n: 'Wudhu & Sholat', w: 0xFF2A5F9E, lv: ['Ayo berwudhu', 'Waktu sholat', 'Gerakan sholat', 'Di masjid', 'Puasa Ramadhan']),
  (id: 'adabku', n: 'Adab Anak Baik', w: 0xFFB0432B, lv: ['Makan, tidur, salam', 'Ayah, ibu, dan guru', 'Bersama teman', 'Sayang sesama', 'Belajar dan mengaji']),
  (id: 'hurufku', n: 'Huruf Hijaiyah', w: 0xFF7A3B8F, lv: ['Alif sampai Kha', 'Dal sampai Shad', 'Dhad sampai Qaf', 'Kaf sampai Ya', 'Semua huruf']),
  (id: 'surahku', n: 'Surah Pendek', w: 0xFF2F7A3E, lv: ['Al-Fatihah, Al-Ikhlas sampai An-Nas', 'Al-Kautsar sampai Al-Masad', "Al-Fil sampai Al-Ma'un", 'At-Takatsur sampai Al-Humazah', "Az-Zalzalah sampai Al-Qari'ah"]),
  (id: 'hitungku', n: 'Berhitung', w: 0xFFD2562B, lv: ['Hitung gambarnya', 'Penjumlahan', 'Pengurangan', 'Angka puluhan', 'Kali dan bagi']),
  (id: 'hewanku', n: 'Hewan & Alam', w: 0xFF2F8A4B, lv: ['Kenal hewan', 'Makanan dan suaranya', 'Rumah dan tubuhnya', 'Tumbuhan dan alam', 'Juara alam']),
  (id: 'warnaku', n: 'Warna & Bentuk', w: 0xFFB8407F, lv: ['Nama warna', 'Nama bentuk', 'Campur warna', 'Lanjutkan polanya', 'Sisi dan sudut']),
  (id: 'inggris', n: 'Bahasa Inggris', w: 0xFF2766B5, lv: ['Hewan', 'Makanan', 'Warna dan angka', 'Benda', 'Kalimat pendek']),
  (id: 'tahukah', n: 'Tahukah Kamu?', w: 0xFF6B4BB0, lv: ['Sehari-hari', 'Tubuhku dan sehat', 'Indonesia', 'Langit dan bumi', 'Penemu dan dunia']),
  (id: 'pergaulan', n: 'Pergaulan', w: 0xFFA03A5C, lv: ['Berteman', 'HP dan media sosial', 'Menjaga diri', 'Ibadah remaja', 'Hati dan cita-cita']),
  (id: 'harian', n: 'Kerja & Keluarga', w: 0xFF1F5E93, lv: ['Mencari nafkah', 'Jual beli dan utang', 'Suami, istri, anak', 'Zakat dan sedekah', 'Ibadah di tengah kesibukan']),
  (id: 'bekal', n: 'Bekal Hari Tua', w: 0xFF54683A, lv: ['Ibadah saat sakit dan lemah', 'Dzikir dan sholat malam', 'Orang tua dan kerabat', 'Takziah dan jenazah', 'Warisan dan wasiat']),
  (id: 'aqidah', n: 'Aqidah', w: 0xFF54408F, lv: ["Iman dan nabi", "Mengenal Allah", "Malaikat dan rasul", "Hari akhir", "Cabang iman"]),
  (id: 'sirahku', n: 'Sirah Nabi', w: 0xFFA65A1C, lv: ["Masa kecil dan muda", "Dakwah di Makkah", "Hijrah ke Madinah", "Peristiwa besar", "Sampai akhir hayat"]),
  (id: 'tafsirku', n: 'Makna Juz 30', w: 0xFF1F6F78, lv: ["Al-Fil sampai An-Nas", "Al-Qadr sampai Al-Humazah", "Al-Fajr sampai Al-'Alaq", "At-Takwir sampai Al-Ghasyiyah", "Tema dalam Juz 30"]),
  (id: 'ilmu', n: 'Ilmu Alat', w: 0xFF54683A, lv: ["Istilah hadits", "Dasar ushul fiqih", "Dalil dan ijtihad", "Nahwu dasar", "Nahwu dan sharaf"]),
];
const temaCampur = (id: 'campur', n: 'Campuran', w: 0xFF22495A, lv: <String>[]);
TemaKuis temaDari(String id) => temaKuis.where((t) => t.id == id).firstOrNull ?? temaCampur;

typedef Mode = ({String id, String n, int w});
const modeKuis = <Mode>[(id: 'anak', n: 'Anak-anak', w: 0xFF0E7490), (id: 'remaja', n: 'Remaja', w: 0xFF5B4A9E), (id: 'dewasa', n: 'Dewasa', w: 0xFF8A5520)];
const _seru = ('Seru dan pintar', ['hitungku', 'hewanku', 'warnaku', 'inggris', 'tahukah']);
const rakTema = <String, List<(String, List<String>)>>{
  'anak': [_seru, ('Islam untuk adik', ['sholatku', 'adabku', 'rukun', 'hurufku', 'surahku', 'sirahku', 'doa'])],
  'remaja': [('Keseharian', ['pergaulan', 'fiqih', 'adab', 'doa']), ('Kisah dan keyakinan', ['sirahku', 'aqidah']), ("Al-Qur'an dan ilmunya", ['quran', 'tafsirku', 'tajwid', 'asma', 'ilmu']), ('Pengetahuan umum', ['tahukah', 'inggris', 'hewanku'])],
  'dewasa': [('Keseharian', ['harian', 'fiqih', 'adab', 'doa', 'bekal']), ('Kisah dan keyakinan', ['sirahku', 'aqidah']), ("Al-Qur'an dan ilmunya", ['quran', 'tafsirku', 'tajwid', 'asma', 'ilmu']), ('Pengetahuan umum', ['tahukah'])],
};
List<String> temaMode(String m) => [for (final (_, l) in rakTema[m]!) ...l];
const temaUmum = ['hitungku', 'hewanku', 'warnaku', 'inggris', 'tahukah'];
const temaAwal = {'anak': 'hewanku', 'remaja': 'pergaulan', 'dewasa': 'harian'};

// ---------- soal bertingkat ----------
final _setSurah = [[1, 112, 113, 114], _rentang(108, 111), _rentang(105, 107), _rentang(102, 104), _rentang(99, 101)];
SoalKuis? _surahku(Acak r, int l) {
  final set = _setSurah[l - 1], v = r();
  if (v < 0.24) return _soalSurah(r, 'arti', set, kunci: 'sa');
  final q = _soalLanjut(r, set);
  if (q == null) return null;
  final s = q.buka!.$2['s'] as int;
  return SoalKuis('p', q.kunci, 'Apa lanjutannya? (${namaSurah(s)})', ar: q.ar, opsi: q.opsi, benar: q.benar, s: q.s, buka: q.buka);
}

final _kurung = RegExp(r'\s*\(.*\)'), _hamzahHa = RegExp(r"^ha'?$", caseSensitive: false), _idHa = RegExp(r'^h-haa?$');
String _nmHuruf((String, String, String) h) => h.$3.replaceFirst(_kurung, '');
SoalKuis _hurufku(Acak r, int l) {
  final hj = [for (final h in IsiKuis.huruf) if (h.$1 != 'h-hamzah') h], set = l == 5 ? hj : hj.sublist((l - 1) * 7, l * 7 > hj.length ? hj.length : l * 7), x = ambil(r, set), v = r();
  const s = 'Urutan huruf hijaiyah';
  final lain = pengecoh<(String, String, String)>(r, (l == 1 ? set : hj.take(l * 7)).where((h) => h != x), (h, o) => _nmHuruf(h).toLowerCase() != _nmHuruf(x).toLowerCase() && !_hamzahHa.hasMatch(_nmHuruf(h)) && !o.contains(h));
  if (v < 0.14) {
    final i = hj.indexOf(set[(r() * (set.length - 3)).floor()]), p = hj.sublist(i, i + 4);
    return SoalKuis('u', 'hu${x.$1}', 'Urutkan huruf hijaiyah', o: [for (final h in p) h.$2], j: 'Urutannya: ${p.map(_nmHuruf).join(', ')}.', s: s);
  }
  if (v < 0.28) {
    final p = acakDaftar(set.where((h) => !_idHa.hasMatch(h.$1)), _benih(r)).take(4).toList();
    return SoalKuis('m', 'hm${p[0].$1}', 'Pasangkan huruf dengan namanya', diam: 1, pas: [for (final h in p) (h.$2, _nmHuruf(h))], s: s);
  }
  final (:opsi, :benar) = susunOpsi(r, x, lain);
  if (v < 0.62 || _idHa.hasMatch(x.$1)) return SoalKuis('p', 'ha${x.$1}', 'Huruf apa ini?', diam: 2, ar: x.$2, tengah: true, opsi: [for (final h in opsi) OpsiKuis(t: _nmHuruf(h))], benar: benar, s: s);
  return SoalKuis('p', 'hn${x.$1}', 'Yang mana huruf ${_nmHuruf(x)}?', diam: 1, opsi: [for (final h in opsi) OpsiKuis(ar: h.$2)], benar: benar, s: s);
}

const _poolDoa = <List<(String, List<int>)>>[
  [('keseharian', [0, 1, 2, 3, 4, 6, 8, 9, 11, 12])],
  [('keseharian', [5, 7, 10, 13, 14, 15, 16, 17, 18, 20])],
  [('waktu', [0, 6, 7, 9, 10]), ('perjalanan', [2, 5, 6]), ('kesehatan', [1, 3, 4])],
  [('ilmu', [2, 5, 7, 8]), ('tolak-bala', [0, 3, 6, 8]), ('rezeki', [0, 2, 4])],
  [('diri', [0, 3, 5, 6, 8, 9]), ('mustajab', [2, 3, 6, 8, 9]), ('rumah-tangga', [0, 6]), ('baca-quran', [2])],
];
String _nmDoa(List d) => _besar('${d[2]}'.replaceFirst(RegExp('^Doa '), '').replaceAll(RegExp(r'\s*\([^)]*\)'), ''));
SoalKuis? _doaku(Acak r, int l) {
  final pool = [for (final (k, i) in _poolDoa[l - 1]) for (final d in IsiKuis.doa) if (d[0] == k && i.contains(d[1])) d], x = ambil(r, pool);
  final sl = pengecoh<List>(r, pool.where((d) => d != x), (c, o) => !mirip(_nmDoa(c), _nmDoa(x)) && !o.any((d) => _nmDoa(d) == _nmDoa(c)));
  if (sl.length < 3) return null;
  final (:opsi, :benar) = susunOpsi<List>(r, x, sl);
  final arti = r() < 0.4 && '${x[5]}'.length < 220;
  return SoalKuis('p', 'doa${x[0]}${x[1]}${arti ? 'a' : ''}', arti ? 'Arti ini milik bacaan yang mana?' : 'Ini bacaan untuk apa?',
      kutip: arti ? '${x[5]}' : null, ar: arti ? null : '${x[3]}', lt: arti ? null : '${x[4]}', opsi: [for (final d in opsi) OpsiKuis(t: _nmDoa(d))], benar: benar, j: arti ? '' : '${x[5]}'.length < 200 ? 'Artinya: ${x[5]}' : '', s: '${x[6]}', buka: ('doa', {'k': '${x[0]}', 'i': (x[1] as num).toInt()}));
}

SoalKuis? _asmaku(Acak r, int l) {
  final a = (l - 1) * 20, k = IsiKuis.asma.sublist(a, a + 20 > 99 ? 99 : a + 20), x = ambil(r, k), v = r();
  const s = 'Asmaul Husna, HR. At-Tirmidzi', b = ('asma', <String, Object>{});
  bool beda(List c, List<List> o) => !mirip('${c[2]}', '${x[2]}') && !o.any((y) => mirip('${y[2]}', '${c[2]}'));
  if (v < 0.24) {
    final p = [x, ...pengecoh<List>(r, k.where((c) => c != x), beda)];
    if (p.length < 4) return null;
    return SoalKuis('m', 'asm${x[0]}', 'Pasangkan nama Allah dengan artinya', pas: [for (final c in p) ('${c[0]}', '${c[2]}')], s: s, buka: b);
  }
  final sl = pengecoh<List>(r, k.where((c) => c != x), beda);
  if (sl.length < 3) return null;
  final (:opsi, :benar) = susunOpsi<List>(r, x, sl);
  return v < 0.62
      ? SoalKuis('p', 'asa${x[0]}', 'Apa arti ${x[0]}?', ar: '${x[1]}', tengah: true, opsi: [for (final c in opsi) OpsiKuis(t: '${c[2]}')], benar: benar, s: s, buka: b)
      : SoalKuis('p', 'asn${x[0]}', 'Nama Allah yang berarti "${x[2]}" adalah …', opsi: [for (final c in opsi) OpsiKuis(t: '${c[0]}', ark: '${c[1]}')], benar: benar, s: s, buka: b);
}

SoalKuis? _quranku(Acak r, int l) {
  if (l == 2 || l == 4 || l == 5) return _soalLanjut(r, l == 2 ? [1, ..._rentang(99, 114)] : l == 4 ? _rentang(89, 98) : _rentang(78, 88));
  final set = l == 1 ? [1, 2, 12, 18, 36, 55, 67, ..._rentang(93, 114)] : null, v = r();
  if (v < 0.2) {
    final p = acakDaftar(l == 1 ? _rentang(99, 114) : _rentang(78, 98), _benih(r)).take(4).toList()..sort();
    return SoalKuis('u', 'ur${p[0]}', 'Urutkan surah sesuai mushaf', o: p.map(namaSurah).toList(), j: 'Nomor surahnya: ${p.join(', ')}.', s: mushafKemenag, buka: _keAyat(p[0], 1));
  }
  if (l == 1 && v < 0.4) {
    String arti(int n) => daftarSurah[n - 1].arti;
    final u = pengecoh<int>(r, set!, (c, o) => !o.any((y) => mirip(arti(y), arti(c))), 4);
    return SoalKuis('m', 'ps${u[0]}', 'Pasangkan surah dengan arti namanya', pas: [for (final c in u) (namaSurah(c), arti(c))], s: mushafKemenag, buka: _keAyat(u[0], 1));
  }
  final jn = l == 1 ? (v < 0.75 ? 'arti' : 'urut') : v < 0.45 ? 'ayat' : v < 0.75 ? 'juz' : 'jenis';
  return _soalSurah(r, jn, set, kunci: jn);
}

// ---------- soal anak: berhitung, warna dan bentuk, bahasa Inggris ----------
int _bil(Acak r, int a, int b) => a + (r() * (b - a + 1)).floor();
const _bilangan = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
String _ucapHitung(int a, String op, int b) => '${_besar(_bilangan[a])} ${op == '+' ? 'tambah' : op == '−' ? 'kurang' : 'kali'} ${_bilangan[b]}, berapa?';
SoalKuis _soalAngka(Acak r, int n, String kunci, String t, {String? ucap, Rupa? gb, bool rumus = false, String j = '', int min = 0}) {
  final d = <int>{};
  for (var g = 0; d.length < 3 && g < 90; g++) {
    final x = n + _bil(r, -4, 5);
    if (x >= min && x != n) d.add(x);
  }
  final (:opsi, :benar) = susunOpsi(r, n, d.toList());
  return SoalKuis('p', kunci, t, ucap: ucap, gb: gb, rumus: rumus, angka: true, opsi: [for (final x in opsi) OpsiKuis(t: '$x')], benar: benar, j: j, s: 'Berhitung');
}

const _benda = ['apel', 'pisang', 'jeruk', 'stroberi', 'semangka', 'balon', 'ikan', 'bintang'];
SoalKuis _hitungku(Acak r, int l) {
  final v = r();
  if (l == 1) {
    if (v < 0.55) {
      final g = ambil(r, _benda), x = _bil(r, 2, 9);
      return _soalAngka(r, x, 'ht$g$x', 'Ada berapa $g?', gb: Rupa(hit: (g, x)), j: 'Ada $x $g.', min: 1);
    }
    if (v < 0.75) {
      final a = _bil(r, 1, 6), u = ['$a', '${a + 1}', '${a + 2}', '${a + 3}'];
      return SoalKuis('u', 'hu$a', 'Urutkan dari yang paling kecil', o: u, j: '${u.join(', ')}.', s: 'Berhitung');
    }
    final a = _bil(r, 1, 8);
    return _soalAngka(r, a + 1, 'hs$a', 'Setelah angka $a, angka berapa?', j: '$a, lalu ${a + 1}.', min: 1);
  }
  if (l == 2 || l == 3) {
    final op = l == 2 ? '+' : '−', a = l == 2 ? _bil(r, 1, 8) : _bil(r, 3, 10), b = l == 2 ? _bil(r, 1, 10 - a < 6 ? 10 - a : 6) : _bil(r, 1, a - 1), n = l == 2 ? a + b : a - b;
    if (v < 0.22) {
      final y = r() < 0.5, x = y ? n : n + (r() < 0.5 && n > 1 ? -1 : 1);
      return SoalKuis('b', 'hb$a$op$b', '$a $op $b = $x', rumus: true, benar: y ? 1 : 0, j: '$a $op $b = $n.', s: 'Berhitung');
    }
    return _soalAngka(r, n, 'hp$a$op$b', '$a $op $b = ?', ucap: _ucapHitung(a, op, b), rumus: true, j: '$a $op $b = $n.');
  }
  if (l == 4) {
    if (v < 0.3) {
      final s = <int>{};
      while (s.length < 4) {
        s.add(_bil(r, 11, 99));
      }
      final u = s.toList()..sort();
      return SoalKuis('u', 'hk${u[0]}', 'Urutkan dari yang paling kecil', o: [for (final x in u) '$x'], j: '${u.join(', ')}.', s: 'Berhitung');
    }
    final t = v < 0.65, a = _bil(r, 11, 40), b = _bil(r, 3, t ? 30 : a - 2 > 9 ? 9 : a - 2), n = t ? a + b : a - b, op = t ? '+' : '−';
    return _soalAngka(r, n, 'hq$a$t$b', '$a $op $b = ?', rumus: true, j: '$a $op $b = $n.');
  }
  final a = _bil(r, 2, 9), b = _bil(r, 2, 9);
  if (v < 0.25) return _soalAngka(r, a, 'hd$a.$b', '${a * b} : $b = ?', rumus: true, j: '$a × $b = ${a * b}, jadi ${a * b} : $b = $a.', min: 1);
  if (v < 0.5) {
    final g = ambil(r, _benda.sublist(0, 5)), k = _bil(r, 2, 5);
    return _soalAngka(r, a * k, 'hc$a$k', 'Ada $k kantong. Tiap kantong berisi $a $g. Semuanya berapa?', gb: Rupa(gb: g), j: '$k × $a = ${a * k}.', min: 1);
  }
  return _soalAngka(r, a * b, 'hx$a.$b', '$a × $b = ?', ucap: _ucapHitung(a, '×', b), rumus: true, j: '$a × $b = ${a * b}.', min: 1);
}

const namaWarna = ['merah', 'kuning', 'biru', 'hijau', 'jingga', 'ungu', 'merah muda', 'cokelat', 'hitam', 'putih'];
const namaBangun = ['lingkaran', 'segitiga', 'persegi', 'persegi panjang', 'bintang', 'hati', 'oval', 'belah ketupat', 'segi lima', 'segi enam'];
const campuranWarna = [('merah', 'kuning', 'jingga'), ('biru', 'kuning', 'hijau'), ('merah', 'biru', 'ungu'), ('merah', 'putih', 'merah muda'), ('hitam', 'putih', 'abu-abu')];
const _sisi = {'segitiga': 3, 'persegi': 4, 'persegi panjang': 4, 'segi lima': 5, 'segi enam': 6, 'belah ketupat': 4};
const _bentukMirip = [('oval', 'lingkaran'), ('persegi', 'persegi panjang'), ('persegi', 'belah ketupat'), ('segi lima', 'segi enam')];
List<T> _lain<T>(Acak r, Iterable<T> l, T? x, {int n = 3, bool Function(T)? tolak}) {
  final p = [for (final y in l) if (y != x && !(tolak?.call(y) ?? false)) y], o = <T>[];
  while (o.length < n && p.isNotEmpty) {
    o.add(p.removeAt((r() * p.length).floor()));
  }
  return o;
}

SoalKuis? _warnaku(Acak r, int l) {
  final v = r();
  const s = 'Warna dan bentuk';
  List<OpsiKuis> teks(List<String> o) => [for (final x in o) OpsiKuis(t: _besar(x))];
  if (l == 1) {
    final w = ambil(r, namaWarna), b = ambil(r, const ['lingkaran', 'bintang', 'hati', 'persegi']);
    final (:opsi, :benar) = susunOpsi(r, w, _lain(r, namaWarna, w, tolak: (y) => w == 'merah' && y == 'merah muda' || w == 'merah muda' && y == 'merah'));
    return v < 0.55
        ? SoalKuis('p', 'wc$w', 'Mana yang berwarna $w?', opsi: [for (final x in opsi) OpsiKuis(t: _besar(x), rupa: Rupa(bg: (b, x)))], benar: benar, s: s)
        : SoalKuis('p', 'wn$w', 'Ini warna apa?', gb: Rupa(bg: (b, w)), opsi: teks(opsi), benar: benar, j: 'Ini warna $w.', s: s);
  }
  if (l == 2 || (l == 5 && v < 0.35)) {
    final set = l == 2 ? namaBangun.sublist(0, 7) : namaBangun, x = ambil(r, set), w = ambil(r, namaWarna.sublist(0, 7));
    bool serupa(String y) => _bentukMirip.any((m) => (m.$1 == x || m.$2 == x) && (m.$1 == y || m.$2 == y));
    final (:opsi, :benar) = susunOpsi(r, x, _lain(r, set, x, tolak: l == 2 ? serupa : null));
    return v < (l == 2 ? 0.5 : 0.18)
        ? SoalKuis('p', 'bc$x', 'Mana bentuk $x?', opsi: [for (final y in opsi) OpsiKuis(t: _besar(y), rupa: Rupa(bg: (y, w)))], benar: benar, s: s)
        : SoalKuis('p', 'bn$x', 'Bentuk apa ini?', gb: Rupa(bg: (x, w)), opsi: teks(opsi), benar: benar, j: 'Ini bentuk $x.', s: s);
  }
  if (l == 3) {
    if (v < 0.62) {
      final (a, b, h) = ambil(r, campuranWarna);
      final (:opsi, :benar) = susunOpsi(r, h, _lain(r, [...namaWarna, 'abu-abu'], h, tolak: (y) => y == a || y == b));
      return SoalKuis('p', 'wx$h', 'Cat $a dicampur $b jadi warna apa?', gb: Rupa(campur: (a, b)), opsi: [for (final x in opsi) OpsiKuis(t: _besar(x), rupa: Rupa(bg: ('tetes', x)))], benar: benar, j: '${_besar(a)} dan $b menjadi $h.', s: s);
    }
    final (a, b, h) = ambil(r, campuranWarna);
    final y = r() < 0.5, x = y ? h : ambil(r, _lain(r, namaWarna.sublist(0, 7), h, n: 2, tolak: (z) => z == a || z == b));
    return SoalKuis('b', 'wy$h$y', '${_besar(a)} dicampur $b menjadi $x.', benar: y ? 1 : 0, gb: Rupa(campur: (a, b)), j: '${_besar(a)} dan $b menjadi $h.', s: s);
  }
  if (l == 4) {
    final jenis = ambil(r, const ['AB', 'ABC', 'AAB', 'ABB']), ws = _lain(r, namaWarna.sublist(0, 6), ''), bs = _lain(r, const ['lingkaran', 'segitiga', 'persegi', 'bintang', 'hati'], ''), sama = r() < 0.5;
    (String, String) isi(int i) => (sama ? bs[0] : bs[i], ws[i]);
    final kod = [for (final c in jenis.split('')) 'ABC'.indexOf(c)], n = jenis.length == 2 ? 5 : 5 + (r() * 2).floor(), pola = [for (var i = 0; i < n; i++) isi(kod[i % kod.length])], jw = isi(kod[n % kod.length]);
    final salah = <(String, String)>{for (var i = 0; i < 3; i++) if (isi(i) != jw) isi(i)}..add((bs[1], ws[0]) == jw ? (bs[1], ws[1]) : (bs[1], ws[0]));
    final unik = salah.where((x) => x != jw).take(3).toList();
    if (unik.length < 3) return null;
    final (:opsi, :benar) = susunOpsi(r, jw, unik);
    return SoalKuis('p', 'pl${jw.$1}|${jw.$2}$jenis', 'Lanjutannya apa?', gb: Rupa(pola: pola), opsi: [for (final x in opsi) OpsiKuis(t: '${_besar(x.$1)} ${x.$2}', rupa: Rupa(bg: x))], benar: benar, j: 'Perhatikan bagian yang berulang.', s: s);
  }
  final x = ambil(r, _sisi.keys.toList()), n = _sisi[x]!;
  if (v < 0.7) {
    final (:opsi, :benar) = susunOpsi(r, n, _lain(r, const [2, 3, 4, 5, 6, 8], n));
    return SoalKuis('p', 'ss$x', 'Berapa sisi bentuk $x?', gb: Rupa(bg: (x, 'biru')), angka: true, opsi: [for (final y in opsi) OpsiKuis(t: '$y')], benar: benar, j: '${_besar(x)} punya $n sisi.', s: s);
  }
  final (t, ya, tidak, gb) = ambil(r, const <(String, String, List<String>, Rupa?)>[
    ('Bola bentuknya apa?', 'Bulat', ['Segitiga', 'Kotak', 'Bintang'], Rupa(gb: 'bola')),
    ('Lingkaran punya berapa sudut?', 'Tidak punya', ['Satu', 'Tiga', 'Empat'], Rupa(bg: ('lingkaran', 'merah'))),
    ('Bentuk apa yang semua sisinya sama panjang dan sudutnya siku-siku?', 'Persegi', ['Oval', 'Segitiga', 'Lingkaran'], null),
  ]);
  final (:opsi, :benar) = susunOpsi(r, ya, tidak);
  return SoalKuis('p', 'sk$t', t, gb: gb, opsi: [for (final y in opsi) OpsiKuis(t: y)], benar: benar, s: s);
}

/// (Inggris, Indonesia, gambar; '' = warna; null = tanpa gambar)
const kataInggris = <List<(String, String, String?)>>[
  [('cat', 'kucing', 'kucing'), ('cow', 'sapi', 'sapi'), ('fish', 'ikan', 'ikan'), ('bird', 'burung', 'burung'), ('lion', 'singa', 'singa'), ('rabbit', 'kelinci', 'kelinci'), ('elephant', 'gajah', 'gajah'), ('monkey', 'monyet', 'monyet'), ('bee', 'lebah', 'lebah'), ('horse', 'kuda', 'kuda'), ('duck', 'bebek', 'bebek'), ('snake', 'ular', 'ular')],
  [('apple', 'apel', 'apel'), ('banana', 'pisang', 'pisang'), ('orange', 'jeruk', 'jeruk'), ('grapes', 'anggur', 'anggur'), ('bread', 'roti', 'roti'), ('milk', 'susu', 'susu'), ('egg', 'telur', 'telur'), ('rice', 'nasi', 'nasi'), ('water', 'air', 'air'), ('carrot', 'wortel', 'wortel'), ('mango', 'mangga', 'mangga'), ('honey', 'madu', 'madu')],
  [('red', 'merah', ''), ('blue', 'biru', ''), ('green', 'hijau', ''), ('yellow', 'kuning', ''), ('black', 'hitam', ''), ('white', 'putih', ''), ('pink', 'merah muda', ''), ('purple', 'ungu', ''), ('brown', 'cokelat', ''), ('one', 'satu', null), ('three', 'tiga', null), ('five', 'lima', null), ('seven', 'tujuh', null), ('ten', 'sepuluh', null)],
  [('book', 'buku', 'buku'), ('pencil', 'pensil', 'pensil'), ('house', 'rumah', 'rumah'), ('car', 'mobil', 'mobil'), ('bag', 'tas', 'tas'), ('chair', 'kursi', 'kursi'), ('ball', 'bola', 'bola'), ('shoes', 'sepatu', 'sepatu'), ('umbrella', 'payung', 'payung'), ('sun', 'matahari', 'matahari'), ('moon', 'bulan', 'bulan'), ('flower', 'bunga', 'bunga'), ('tree', 'pohon', 'pohon'), ('key', 'kunci', 'kunci')],
  [('Good morning', 'Selamat pagi', null), ('Good night', 'Selamat tidur', null), ('Thank you', 'Terima kasih', null), ('How are you?', 'Apa kabar?', null), ('I am happy', 'Saya senang', null), ('What is your name?', 'Siapa namamu?', null), ('Please help me', 'Tolong bantu saya', null), ('I am sorry', 'Maafkan saya', null), ('See you tomorrow', 'Sampai jumpa besok', null), ('I love my mother', 'Saya sayang ibu saya', null), ("Let's read a book", 'Ayo membaca buku', null), ('The water is cold', 'Airnya dingin', null)],
];
Rupa? _rupaIng((String, String, String?) x) => x.$3 == null ? null : x.$3!.isEmpty ? Rupa(bg: ('lingkaran', x.$2)) : Rupa(gb: x.$3);
SoalKuis _inggrisku(Acak r, int l) {
  final semua = kataInggris[l - 1], x = ambil(r, semua), v = r(), jenis = semua.where((y) => (y.$3 != null) == (x.$3 != null)), g = _rupaIng(x), j = '${_besar(x.$1)} artinya ${x.$2.toLowerCase()}.', en = 'en ${x.$1}';
  const s = 'Kosakata bahasa Inggris';
  if (v < 0.16) return SoalKuis('m', 'im${x.$1}', 'Pasangkan dengan artinya', pas: [for (final y in [x, ..._lain(r, jenis, x)]) (y.$1, y.$2)], s: s);
  final (:opsi, :benar) = susunOpsi(r, x, _lain(r, jenis, x));
  if (g != null && v < 0.55) return SoalKuis('p', 'ig${x.$1}', 'Apa bahasa Inggrisnya?', gb: g, opsi: [for (final y in opsi) OpsiKuis(t: y.$1)], benar: benar, j: j, s: s, sebut: en);
  if (g != null) return SoalKuis('p', 'ip${x.$1}', 'Mana "${x.$1}"?', ucap: en, opsi: [for (final y in opsi) OpsiKuis(t: y.$2, rupa: _rupaIng(y))], benar: benar, j: j, s: s, sebut: en);
  return v < 0.6
      ? SoalKuis('p', 'ia${x.$1}', 'Apa arti "${x.$1}"?', ucap: en, opsi: [for (final y in opsi) OpsiKuis(t: _besar(y.$2))], benar: benar, j: j, s: s, sebut: en)
      : SoalKuis('p', 'ii${x.$1}', 'Bahasa Inggrisnya "${x.$2}" apa?', opsi: [for (final y in opsi) OpsiKuis(t: y.$1)], benar: benar, j: j, s: s, sebut: en);
}

// ---------- soal dari bank tanya jawab (src/kuis_campur.js) ----------
String _kelas(String t) {
  final w = t.toLowerCase().replaceFirst(RegExp('^surat'), 'surah').split(' ');
  return w[0] != 'siapa' ? w[0] : w.length > 1 && RegExp('^(yang|orang|sahabat|istri|paman|kaum)').hasMatch(w[1]) ? 'siapa yang' : 'siapa';
}

bool _dekat(String a, String b) => b.length < a.length * 2.6 + 24 && a.length < b.length * 2.6 + 24;
List<List> _semuaBank(String t) => [for (final n in {for (final l in IsiKuis.nomor[t] ?? const <List<int>>[]) ...l}) IsiKuis.soal[n]];
List<List> calonBank(String t, int l) => [for (final n in (IsiKuis.nomor[t]?.elementAtOrNull(l - 1) ?? const <int>[])) IsiKuis.soal[n]];

/// Jawaban dan penjelasan = kalimat bank; pengecohnya jawaban soal sejenis yang kata dasarnya tidak beririsan.
(SoalKuis, bool)? _soalBank(List x, String t, Acak r, {bool salahBenar = false}) {
  final kunci = 'b:${x[5]}', s = IsiKuis.kitab[(x[4] as num).toInt()], buka = ('fiqih', <String, Object>{'id': '${x[5]}'}), tanya = '${x[1]}', j = '${x[3] ?? ''}';
  if (x[0] == 'h') {
    final n = (x[2] as num).toInt();
    return (SoalKuis('p', kunci, tanya, opsi: [for (final o in IsiKuis.pasang[n >> 1]) OpsiKuis(t: o)], benar: n & 1, j: j, s: s, buka: buka), true);
  }
  final jawab = '${x[2]}';
  if (x[0] == 'f') {
    final kand = [for (final y in _semuaBank(t)) if (!identical(y, x) && y[0] == 'f' && _kelas('${y[1]}') == _kelas(tanya) && _dekat(jawab, '${y[2]}')) y];
    final sl = pengecoh<List>(r, kand, (c, o) => !mirip('${c[2]}', jawab) && !mirip('${c[1]}', jawab) && !o.any((y) => mirip('${y[2]}', '${c[2]}')));
    if (sl.length < 2) return null;
    final (:opsi, :benar) = susunOpsi<List>(r, x, sl);
    return (SoalKuis('p', kunci, tanya, opsi: [for (final y in opsi) OpsiKuis(t: '${y[2]}')], benar: benar, j: j, s: s, buka: buka), false);
  }
  final kurung = RegExp(r'\s*\(.*?\)'), inti = tanya.replaceAll(kurung, '');
  final sl = pengecoh<List>(r, [for (final y in _semuaBank(t)) if (!identical(y, x) && y[0] == 'd') y], (c, o) => !mirip('${c[2]}', jawab) && !mirip('${c[1]}', tanya) && !o.any((y) => mirip('${y[1]}', '${c[1]}')));
  if (sl.length < 2) return null;
  final v = r(), sebut = mirip(inti, jawab), jl = '${_besar(inti)}: ${j.isEmpty ? '$jawab.' : j}';
  if (salahBenar || v < 0.25) {
    final y = r() < 0.5;
    return (SoalKuis('b', kunci, 'Apa itu $inti?', kutip: '${(y ? x : sl[0])[2]}', benar: y ? 1 : 0, j: jl, s: s, buka: buka), false);
  }
  final (:opsi, :benar) = susunOpsi<List>(r, x, sl);
  return v < 0.6 && !sebut
      ? (SoalKuis('p', kunci, 'Ini pengertian dari apa?', kutip: jawab, opsi: [for (final y in opsi) OpsiKuis(t: '${y[1]}'.replaceAll(kurung, ''))], benar: benar, j: jl, s: s, buka: buka), false)
      : (SoalKuis('p', kunci, 'Apa itu $inti?', opsi: [for (final y in opsi) OpsiKuis(t: '${y[2]}')], benar: benar, j: jl, s: s, buka: buka), false);
}

/// Soal benar atau salah dari pengertian, untuk permainan geser kartu.
List<SoalKuis> benarSalahBank(Iterable<String> tema, Acak r, int n) {
  final l = [for (final t in tema) for (final x in _semuaBank(t)) if (x[0] == 'd') (t, x)], ada = <String>{}, out = <SoalKuis>[];
  for (var i = 0; i < 40 && out.length < n && l.isNotEmpty; i++) {
    final (t, x) = ambil(r, l);
    if (!ada.add('${x[5]}')) continue;
    final q = _soalBank(x, t, r, salahBenar: true);
    if (q != null) out.add(SoalKuis('b', q.$1.kunci, '${_besar(q.$1.t.substring(8, q.$1.t.length - 1))}: ${q.$1.kutip}.', benar: q.$1.benar, j: q.$1.j, s: q.$1.s));
  }
  return out;
}

// ---------- soal pendek untuk permainan bergerak (src/seru_soal.js) ----------
final _arab = RegExp('[\u0600-\u06FF]');
bool _latin(String t) => t.isNotEmpty && !_arab.hasMatch(t);
const _temaPanjang = {'doa', 'asma', 'hurufku', 'surahku', 'quran'};
/// Tema yang hasilnya tidak perlu pengingat jawaban agama (src/seru_soal.js, kitabSoal).
const temaTanpaPengingat = {'doa', 'asma', 'hurufku', 'surahku', 'quran', ...temaPengetahuan};
const temaPengetahuan = {'hitungku', 'hewanku', 'warnaku', 'inggris', 'tahukah'};

Map<String, Object>? ringkasSoal(SoalKuis q, Acak r, [int maks = 30]) {
  final kutip = q.kutip ?? '', dasar = <String, Object>{'kunci': q.kunci, 'j': _latin(q.j) ? q.j : '', 's': q.s};
  if (q.k == 'b') {
    final t = kutip.isEmpty ? q.t : '${q.t} $kutip';
    if (!_latin(t) || q.ar != null || q.gb != null || t.length > 130) return null;
    return {...dasar, 't': q.t, 'kutip': kutip, 'opsi': const ['Benar', 'Salah'], 'benar': q.benar == 1 ? 0 : 1};
  }
  if (q.k != 'p' || q.ar != null || q.gb != null || q.opsi.any((o) => o.rupa != null || o.ar != null || !_latin(o.t) || o.t.length > maks)) return null;
  if (!_latin(q.t) || (kutip.isNotEmpty && !_latin(kutip)) || q.t.length + kutip.length > 150) return null;
  final lain = acakDaftar([for (var i = 0; i < q.opsi.length; i++) if (i != q.benar) i], _benih(r)).take(2).toList();
  final l = q.opsi.length == 2 ? const [0, 1] : acakDaftar([q.benar, ...lain], _benih(r));
  return {...dasar, 't': q.t, 'kutip': kutip, 'opsi': [for (final i in l) q.opsi[i].t], 'benar': l.indexOf(q.benar)};
}

/// [n] soal untuk [mode]; [tingkat] 1 sampai 5 naik bersama perjalanan.
List<Map<String, Object>> soalSeru(String mode, int tingkat, int n, int benih, {Map lihat = const {}}) {
  final r = pengacak(benih), tema = [for (final t in temaMode(mode)) if (!_temaPanjang.contains(t)) t], out = <Map<String, Object>>[], ada = <String>{};
  var dua = 0;
  for (var c = 0; c < 14 && out.length < n; c++) {
    for (final t in acakDaftar(tema, _benih(r))) {
      if (out.length >= n) break;
      final l = (tingkat - (r() * 3).floor()).clamp(1, 5);
      for (final q in _kumpul(t, l, r, 5, lihat)) {
        if (ada.contains('${q.kunci}${q.t}')) continue;
        final x = ringkasSoal(q, r);
        if (x == null) continue;
        final ganda = (x['opsi'] as List).length == 2;
        if (ganda && dua > out.length * 0.45 + 1) continue;
        ada.add('${q.kunci}${q.t}');
        if (ganda) dua++;
        out.add({...x, 'tema': t});
        break;
      }
    }
  }
  return out;
}

// ---------- menyusun satu level ----------
const soalSelevel = 6;
SoalKuis _dariBank(Map q, String kunci, Acak r) {
  OpsiKuis pil(String t) => t.startsWith('#') ? OpsiKuis(t: _besar(t.substring(1)), rupa: Rupa(gb: t.substring(1))) : OpsiKuis(t: t);
  final id = '${q['id']}', kf = q['kf'] as List?, k = '${q['k']}', t = '${q['t']}', j = '${q['j'] ?? ''}', s = '${q['s'] ?? ''}', gb = q['gb'] == null ? null : Rupa(gb: '${q['gb']}');
  final buka = id == 'umum' ? null : kf != null ? (kf[0] == 'safinah' ? 'fasal' : 'kitab', <String, Object>{'k': '${kf[0]}', 'n': (kf[1] as num).toInt()}) : ('fiqih', <String, Object>{'id': id});
  if (k == 'p') {
    final o = [for (final x in q['o'] as List) '$x'];
    final (:opsi, :benar) = susunOpsi(r, o.first, o.sublist(1));
    return SoalKuis('p', kunci, t, j: j, s: s, gb: gb, buka: buka, opsi: opsi.map(pil).toList(), benar: benar);
  }
  if (k == 'b') return SoalKuis('b', kunci, t, j: j, s: s, gb: gb, buka: buka, benar: q['y'] == 1 || q['y'] == true ? 1 : 0);
  if (k == 'u') return SoalKuis('u', kunci, t, j: j, s: s, gb: gb, buka: buka, o: [for (final x in q['o'] as List) '$x']);
  return SoalKuis('m', kunci, t, j: j, s: s, gb: gb, buka: buka, pas: [for (final x in q['o'] as List) ('${x[0]}', '${x[1]}')]);
}

List<SoalKuis> _kumpul(String t, int l, Acak r, int n, Map lihat) {
  final bank = IsiKuis.bank[t], calon = calonBank(t, l);
  if (bank != null || calon.isNotEmpty) {
    // yang paling jarang muncul didahulukan; satu soal urut atau pasang selalu ikut bila ada
    final urai = [for (final x in calon) _soalBank(x, t, r)].nonNulls.toList();
    double z(String k) => ((lihat[k] ?? 0) as num) + r() * 0.9;
    final c = [
      if (bank != null) for (final (i, q) in bank[l - 1].indexed) (q: q, jadi: null as SoalKuis?, dua: false, kunci: '$t$l.$i', z: z('$t$l.$i')),
      for (final (q, dua) in urai) (q: const {}, jadi: q as SoalKuis?, dua: dua, kunci: q.kunci, z: z(q.kunci)),
    ];
    mergeSort(c, compare: (a, b) => a.z.compareTo(b.z));
    final batas = (c.isEmpty ? 0 : c.first.z) + 1.5;
    final khusus = c.where((x) => (x.q['k'] == 'u' || x.q['k'] == 'm') && x.z < batas).firstOrNull, pilih = [if (khusus != null && n > 1) khusus];
    for (final x in c) {
      final id = x.q['id'];
      if (pilih.length < n && !pilih.contains(x) && !(x.dua && pilih.where((y) => y.dua).length > 2) && !(id != null && id != 'umum' && pilih.any((y) => y.q['id'] == id) && c.length > n + 2)) pilih.add(x);
    }
    for (final x in c) {
      if (pilih.length < n && !pilih.contains(x)) pilih.add(x);
    }
    return [for (final x in pilih) x.jadi ?? _dariBank(x.q, x.kunci, r)];
  }
  final SoalKuis? Function(Acak, int) buat = switch (t) { 'quran' => _quranku, 'asma' => _asmaku, 'surahku' => _surahku, 'hurufku' => _hurufku, 'hitungku' => _hitungku, 'warnaku' => _warnaku, 'inggris' => _inggrisku, _ => _doaku };
  final hasil = <SoalKuis>[], ada = <String>{}, macam = <String, int>{};
  for (var i = 0; i < 160 && hasil.length < n; i++) {
    final q = buat(r, l);
    if (q == null || ada.contains(q.kunci) || (lihat[q.kunci] != null && i < 60 && r() < 0.7)) continue;
    if ((q.k == 'u' || q.k == 'm') && (macam[q.k] = (macam[q.k] ?? 0) + 1) > 1) continue;
    ada.add(q.kunci);
    hasil.add(q);
  }
  return hasil;
}

List<String> _acakBeda(List<String> l, Acak r) {
  for (var i = 0; i < 9; i++) {
    final a = acakDaftar(l, _benih(r));
    if (!listEquals(a, l)) return a;
  }
  return l.reversed.toList();
}

/// Enam soal satu level; tema 'campur' mengambil satu soal dari tiap tema yang sudah terbuka.
List<SoalKuis> susunSoal(String t, int l, int benih, {required String mode, Map lihat = const {}, bool Function(String, int)? terbuka, int jumlah = soalSelevel}) {
  final r = pengacak(benih);
  List<SoalKuis> q;
  if (t == 'campur') {
    final tm = temaMode(mode), b = [for (final x in tm) for (var k = 1; k <= 5; k++) if (terbuka?.call(x, k) ?? k == 1) (x, k)];
    final pilih = acakDaftar(tm, _benih(r)).take(jumlah);
    q = [for (final id in pilih) ..._kumpul(id, ambil(r, b.where((x) => x.$1 == id).toList()).$2, r, 1, lihat).take(1)];
  } else {
    q = _kumpul(t, l, r, jumlah, lihat);
  }
  q = acakDaftar(q, _benih(r));
  final i = q.indexWhere((x) => x.k == 'p' || x.k == 'b');
  if (i > 0) q.insert(0, q.removeAt(i));
  for (final x in q) {
    if (x.k == 'u') x.tampil = _acakBeda(x.o, r);
    if (x.k == 'm') x.kanan = _acakBeda([for (final y in x.pas) y.$2], r);
  }
  return q;
}

int bintangDari(int benar, [int dari = soalSelevel]) => benar >= dari ? 3 : benar == dari - 1 ? 2 : benar == dari - 2 ? 1 : 0;

// ---------- pemain, mode, dan kemajuan di HP ----------
const kelasPangkat = {'perunggu': ('Perunggu', 0xFFB4703A, 0xFFF3C79B), 'perak': ('Perak', 0xFF6F7F8E, 0xFFE3EAF0), 'emas': ('Emas', 0xFFB8860B, 0xFFFFE08A), 'berlian': ('Berlian', 0xFF2B7FB8, 0xFFB9E6FF)};
const daftarPangkat = [(0, 'Pemula', 'perunggu'), (60, 'Penjelajah', 'perunggu'), (150, 'Rajin', 'perunggu'), (270, 'Tekun', 'perak'), (400, 'Terampil', 'perak'), (600, 'Cekatan', 'perak'), (900, 'Mahir', 'emas'), (1300, 'Cemerlang', 'emas'), (1800, 'Bintang Ilmu', 'berlian'), (2600, 'Teladan', 'berlian')];
typedef Pangkat = ({int no, String nama, String kelas, String? ke, int sisa, double isi});
Pangkat pangkatDari(int p) {
  final i = daftarPangkat.lastIndexWhere((x) => p >= x.$1), x = daftarPangkat[i], n = i + 1 < daftarPangkat.length ? daftarPangkat[i + 1] : null;
  return (no: i + 1, nama: x.$2, kelas: x.$3, ke: n?.$2, sisa: n == null ? 0 : n.$1 - p, isi: n == null ? 1 : (p - x.$1) / (n.$1 - x.$1));
}

const hadiahMisi = 30, maksPemain = 5;
const tugasHarian = [('l', 1, 'Lulus 1 level kuis'), ('g', 2, 'Selesaikan 2 permainan'), ('r', 3, 'Jawab benar 3 kali beruntun')];

abstract final class MainKuis {
  static final berubah = ValueNotifier(0);
  static Map<String, Object?>? _d;
  static String _k = '';

  static String get _akun => Data.aktif == null ? '' : ':${Data.aktif!.id}';
  static String get _kDaftar => 'mq:kuis-pemain$_akun';

  static ({String aktif, Map<String, String> l}) _pemain() {
    final o = Hp.peta(_kDaftar), l = {for (final e in ((o['l'] as Map?) ?? const {}).entries) '${e.key}': '${e.value}'}, a = '${o['aktif'] ?? ''}';
    return (aktif: l.containsKey(a) ? a : '', l: l);
  }

  static Future<void> _tulisPemain(String aktif, Map<String, String> l) async {
    final j = Hp.tulis(_kDaftar, {'aktif': aktif, 'l': l});
    _d = null;
    berubah.value++;
    await j;
  }

  static String get idPemain => _pemain().aktif;
  static String _kunci([String? id]) {
    final p = id ?? idPemain;
    return 'mq:kuis-main$_akun${p.isEmpty ? '' : '#$p'}';
  }

  static String get _namaAkun {
    final u = Data.aktif;
    if (u == null) return Hp.peta('mq:tamu-id')['nama'] as String? ?? 'Saya';
    final x = u.wali ? L.santri(u.id.substring(2)) : L.staf(u.id);
    return x == null ? u.nama : panggilan(x);
  }

  static String namaDari(String id) => _pemain().l[id] ?? (id.isEmpty ? _namaAkun : 'Pemain');
  static String get namaPemain => namaDari(idPemain);
  static List<({String id, String nama, int poin, bool aktif})> get daftar {
    final o = _pemain();
    return [for (final id in ['', ...o.l.keys.where((k) => k.isNotEmpty).toList()..sort()]) (id: id, nama: namaDari(id), poin: ((Hp.peta(_kunci(id))['poin'] as num?) ?? 0).toInt(), aktif: id == o.aktif)];
  }

  static Future<void> pilih(String id) => _tulisPemain(id, _pemain().l);

  /// Pesan galat, atau null bila tersimpan. [id] null = nama baru.
  static String? simpanNama(String? id, String teks) {
    final n = teks.replaceAll(_spasi, ' ').trim(), nama = n.length > 24 ? n.substring(0, 24) : n, o = _pemain(), l = {...o.l};
    var aktif = o.aktif;
    if (!RegExp(r'\p{L}.*\p{L}', unicode: true).hasMatch(nama)) return 'Tulis namanya, minimal dua huruf.';
    if (RegExp(r'\d{5,}').hasMatch(nama.replaceAll(RegExp('[ .-]'), ''))) return 'Jangan menulis nomor HP.';
    if (kataKasar(nama)) return 'Pilih nama yang baik.';
    if (daftar.any((x) => x.id != id && x.nama.toLowerCase() == nama.toLowerCase())) return 'Nama ini sudah ada.';
    if (id == null) {
      if (daftar.length >= maksPemain) return 'Paling banyak $maksPemain nama.';
      id = 'p${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}';
      aktif = id;
    }
    l[id] = nama;
    _tulisPemain(aktif, l);
    return null;
  }

  static Future<void> hapus(String id) async {
    if (id.isEmpty) return;
    final o = _pemain(), l = {...o.l}..remove(id);
    PapanKuis.buang(id);
    await Hp.tulis(_kunci(id), null);
    await Hp.tulis('mq:kuis-gol$_akun#$id', null);
    await _tulisPemain(o.aktif == id ? '' : o.aktif, l);
  }

  static Future<void> ulang() async {
    await Hp.tulis(_kunci(), null);
    _d = null;
    berubah.value++;
  }

  // mode (Anak-anak, Remaja, Dewasa)
  static String get _kMode => 'mq:kuis-gol$_akun${idPemain.isEmpty ? '' : '#$idPemain'}';
  static bool get sudahPilih => modeKuis.any((m) => m.id == Hp.teks(_kMode));
  static String get mode => sudahPilih ? Hp.teks(_kMode)! : 'anak';
  static void aturMode(String m) {
    Hp.tulis(_kMode, m);
    berubah.value++;
  }

  // kemajuan
  static Map<String, Object?> get data {
    final k = _kunci();
    if (_d == null || _k != k) {
      _k = k;
      _d = {'poin': 0, 'b': <String, Object?>{}, 'hari': {'t': '', 'n': 0}, 'lihat': <String, Object?>{}, 'akhir': '', 'g': <String, Object?>{}, ...Hp.peta(k)};
    }
    return _d!;
  }

  /// Isi HP berubah dari luar (simpanan tamu dari HP lain): dibaca ulang.
  static void segarkan() {
    _d = null;
    berubah.value++;
  }

  static void simpan() {
    Hp.tulis(_k, jsonEncode(_d));
    berubah.value++;
  }

  static int get poin => ((data['poin'] as num?) ?? 0).toInt();
  static int bintang(String t, int l) => ((((data['b'] as Map?)?[t] as Map?)?['$l'] as num?) ?? 0).toInt();
  static List<int> semuaBintang(String t) => [for (var l = 1; l <= 5; l++) bintang(t, l)];
  static bool terbuka(String t, int l) => l == 1 || bintang(t, l - 1) > 0;
  static int lulus(String t) => semuaBintang(t).where((b) => b > 0).length;

  /// Level berikutnya yang belum lulus; 0 bila semuanya lulus.
  static int berikut(String t) => semuaBintang(t).indexWhere((b) => b == 0) + 1;
  static void catatBintang(String t, int l, int b) {
    data['akhir'] = t;
    if (b <= bintang(t, l)) return;
    final semua = {...(data['b'] as Map)};
    semua[t] = {...((semua[t] as Map?) ?? const {}), '$l': b};
    data['b'] = semua;
  }

  static Map get lihat => (data['lihat'] as Map?) ?? const {};
  static void catatLihat(String kunci) {
    data['lihat'] = {...lihat, kunci: ((lihat[kunci] as num?) ?? 0) + 1};
    simpan();
  }

  static Map get _hari => (data['hari'] as Map?) ?? const {'t': '', 'n': 0};
  static int get beruntun {
    final k = L.today(), t = _hari['t'];
    return t == k || t == L.addDays(k, -1) ? ((_hari['n'] as num?) ?? 0).toInt() : 0;
  }

  static int get beruntunTerpanjang => [((data['maks'] as num?) ?? 0).toInt(), ((_hari['n'] as num?) ?? 0).toInt()].reduce((a, b) => a > b ? a : b);

  /// Tujuh hari terakhir sampai hari ini.
  static List<({String nama, bool main, bool kini})> get pekan {
    final k = L.today(), t = '${_hari['t']}', n = ((_hari['n'] as num?) ?? 0).toInt(), awal = t.isEmpty ? '' : L.addDays(t, 1 - n);
    return [
      for (var i = 6; i >= 0; i--)
        if (L.addDays(k, -i) case final x) (nama: i == 0 ? 'Hari ini' : const ['Ahad', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][L.hariDari(x)], main: t.isNotEmpty && x.compareTo(t) <= 0 && x.compareTo(awal) >= 0, kini: i == 0)
    ];
  }

  static int get poinPekan => (data['pk'] as Map?)?['w'] == L.weekStart(L.today()) ? (((data['pk'] as Map)['n'] as num?) ?? 0).toInt() : 0;

  /// Menambah poin dan hari main; mengembalikan nama pangkat baru bila naik.
  static String catatMain(int n) {
    final d = data, k = L.today(), dulu = pangkatDari(poin).nama, w = L.weekStart(k);
    final pekanIni = poinPekan;
    d['poin'] = poin + n;
    d['pk'] = {'w': w, 'n': pekanIni + n};
    if (_hari['t'] != k) d['hari'] = {'t': k, 'n': _hari['t'] == L.addDays(k, -1) ? ((_hari['n'] as num?) ?? 0) + 1 : 1};
    d['maks'] = beruntunTerpanjang;
    simpan();
    PapanKuis.kirimNanti();
    final kini = pangkatDari(poin).nama;
    return kini == dulu ? '' : kini;
  }

  // tugas hari ini
  static Map<String, Object?> get misi {
    final k = L.today(), m = data['misi'] as Map?;
    return m != null && m['t'] == k ? Map<String, Object?>.from(m) : {'t': k, 'l': 0, 'g': 0, 'r': 0, 'ok': 0};
  }

  static int nilaiMisi(String k) => ((misi[k] as num?) ?? 0).toInt();
  static bool get misiSelesai => nilaiMisi('ok') == 1;
  static int get sisaMisi => misiSelesai ? 0 : tugasHarian.where((t) => nilaiMisi(t.$1) < t.$2).length;
  static void catatMisi(String k, [int n = 0]) {
    final m = misi, lama = nilaiMisi(k);
    m[k] = k == 'r' ? (n > lama ? n : lama) : lama + 1;
    data['misi'] = m;
    simpan();
  }

  /// Dipanggil di akhir level atau permainan; true bila ketiga tugas baru saja lengkap.
  static bool klaimMisi() {
    if (misiSelesai || sisaMisi > 0) return false;
    data['misi'] = misi..['ok'] = 1;
    catatMain(hadiahMisi);
    return true;
  }
}

// ---------- papan juara (src/kuis_juara.js) ----------
typedef BarisJuara = ({String id, String nama, String peran, int n});

/// Umum: semua pemain, hanya nama depan. Pondok: akun ustadz dan wali saja.
abstract final class PapanKuis {
  static Timer? _t;
  static final _terkirim = <String>{};

  static String _bersih(String n) => kataKasar(n) || RegExp(r'\d{5,}').hasMatch(n) ? 'Peserta' : n;
  static String _potong(String s, int n) => s.length > n ? s.substring(0, n) : s;
  static String get namaDepan {
    final n = MainKuis.namaPemain.replaceFirst(RegExp(r'^(ustadz|ustadzah|ustdzh\.?|ust\.?|miss)\s+', caseSensitive: false), '').trim().split(_spasi).first;
    return _potong(_bersih(n.isEmpty ? 'Peserta' : n), 16);
  }

  static String _akhiran([String? id]) => (id ?? MainKuis.idPemain).isEmpty ? '' : '_${id ?? MainKuis.idPemain}';
  static String idSaya(bool pondok) => '${pondok ? Data.aktif?.id ?? '' : Data.uid}${_akhiran()}';

  /// Ikut papan umum: bawaannya ikut, tetapi baru dikirim sesudah pemberitahuannya tampil di layar.
  static bool get sembunyi => MainKuis.data['umum'] == false;
  static bool get ikut => !sembunyi && (MainKuis.data['umumTahu'] == 1 || MainKuis.data['umum'] == true);
  static bool get perluTahu => MainKuis.poin > 0 && !sembunyi && MainKuis.data['umumOke'] != 1;

  static void tahu() {
    if (MainKuis.data['umumTahu'] == 1) return;
    MainKuis.data['umumTahu'] = 1;
    MainKuis.simpan();
    kirimNanti();
  }

  static Future<void> aturIkut(bool v) async {
    MainKuis.data
      ..['umum'] = v
      ..['umumTahu'] = 1
      ..['umumOke'] = 1;
    MainKuis.simpan();
    _terkirim.clear();
    if (v) return kirim();
    await _buangDok('papanUmum', '${Data.uid}${_akhiran()}');
  }

  /// Tamu menghapus datanya: barisnya di papan umum ikut dihapus dan tidak dikirim lagi sebelum ia setuju lagi.
  static Future<void> lupakan() async {
    MainKuis.data
      ..remove('umum')
      ..remove('umumTahu');
    MainKuis.simpan();
    _terkirim.clear();
    await _buangDok('papanUmum', Data.uid);
  }

  static void kirimNanti() {
    _t?.cancel();
    _t = Timer(const Duration(milliseconds: 2500), kirim);
  }

  static Future<void> kirim() async {
    final p = Data.aktif, poin = MainKuis.poin > 1000000 ? 1000000 : MainKuis.poin;
    if (poin == 0) return;
    final w = L.weekStart(L.today()), pk = MainKuis.poinPekan > 100000 ? 100000 : MainKuis.poinPekan, urut = int.parse(w.replaceAll('-', '')) * 10000000 + pk, nama = _bersih(_potong(MainKuis.namaPemain, 24));
    final kunci = [p?.id, MainKuis.idPemain, nama, poin, urut, ikut].join('|');
    if (_terkirim.contains(kunci)) return;
    final d = {'poin': poin, 'pekan': w, 'urut': urut, 'ts': DateTime.now().millisecondsSinceEpoch};
    try {
      if (p != null) {
        // dua HP satu akun: angka yang lebih tinggi dipertahankan
        final lama = await Data.satu('papanPondok', '${p.id}${_akhiran()}'), a = ((lama?['poin'] as num?) ?? 0).toInt(), b = ((lama?['urut'] as num?) ?? 0).toInt();
        await Simpan.tulis('papanPondok', '${p.id}${_akhiran()}', {...d, 'poin': a > poin ? a : poin, 'urut': b > urut ? b : urut, 'nama': nama, 'peran': p.wali ? 'wali' : 'staff'});
      }
      if (ikut && Data.uid.isNotEmpty) await Simpan.tulis('papanUmum', '${Data.uid}${_akhiran()}', {...d, 'nama': namaDepan, 'peran': p == null ? 'tamu' : 'pondok'});
      _terkirim.add(kunci);
    } catch (e) {
      debugPrint('papan juara belum terkirim: $e');
    }
  }

  static Future<void> _buangDok(String kol, String id) => Simpan.buang(kol, id).catchError((Object e) => debugPrint('papan: $e'));

  /// Nama pemain dihapus dari HP: barisnya di papan ikut dihapus.
  static void buang(String id) {
    _buangDok('papanUmum', '${Data.uid}${_akhiran(id)}');
    if (Data.aktif != null) _buangDok('papanPondok', '${Data.aktif!.id}${_akhiran(id)}');
  }

  static Future<({List<BarisJuara> l, bool lagi})> baca({required bool pondok, required bool pekan, int batas = 100}) async {
    final w = L.weekStart(L.today()), kol = pondok ? 'papanPondok' : 'papanUmum', semua = await Data.terbaru(kol, pekan ? 'urut' : 'poin', batas);
    final l = [
      for (final r in semua)
        if ((!pekan || r['pekan'] == w) && KabarData.tampil('${pondok ? 'pondok' : 'umum'}.${r['id']}', ''))
          (id: '${r['id']}', nama: '${r['nama'] ?? 'Peserta'}', peran: '${r['peran'] ?? ''}', n: (((pekan ? r['urut'] : r['poin']) as num?) ?? 0).toInt() % (pekan ? 10000000 : 1000000000), ts: ((r['ts'] as num?) ?? 0).toInt())
    ].where((r) => r.n > 0).toList();
    mergeSort(l, compare: (a, b) => a.n != b.n ? b.n - a.n : a.ts - b.ts);
    return (l: [for (final r in l) (id: r.id, nama: r.nama, peran: r.peran, n: r.n)], lagi: semua.length >= batas && (!pekan || semua.last['pekan'] == w));
  }
}
