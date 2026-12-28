// Penyusun permainan Games Islami (src/kuis_game.js, kuis_game2.js, kuis_kilat.js, kuis_sambung.js).
// Isinya tidak dikarang: teks ayat mushaf Kemenag, data surah, Asmaul Husna, soal benar/salah kuis, dan rukun dari Safinatun Najah serta Matan Abi Syuja'.
import 'dart:math';

import 'package:flutter/foundation.dart' show mergeSort;

import 'kuis.dart';
import 'quran_meta.dart';

typedef Permainan = ({String id, String n, String ket, int w});
const daftarPermainan = <Permainan>[
  (id: 'sambung', n: 'Sambung Ayat', ket: 'Hafalan per surah, 3 level', w: 0xFF7A3B8F),
  (id: 'kilat', n: 'Kilat 60 Detik', ket: 'Jawab sebanyak-banyaknya', w: 0xFFC2371F),
  (id: 'susun', n: 'Susun Ayat', ket: 'Susun kata menjadi ayat', w: 0xFF1F5E93),
  (id: 'jejak', n: 'Jejak Ayat', ket: 'Tarik jari mengikuti ayat', w: 0xFF8A5A12),
  (id: 'panen', n: 'Panen Buah', ket: 'Petik yang sesuai', w: 0xFF2F7A3E),
  (id: 'simak', n: 'Simak Qari', ket: 'Dengar, lalu tebak', w: 0xFFA03A5C),
  (id: 'tebak', n: 'Tebak Surah', ket: 'Dari beberapa kata saja', w: 0xFF5B4A9E),
  (id: 'kartu', n: 'Kartu Pasangan', ket: 'Balik kartu, cari artinya', w: 0xFF0E6B5D),
  (id: 'geser', n: 'Benar atau Salah', ket: 'Geser kartu kanan atau kiri', w: 0xFFA24A24),
];
Permainan permainanDari(String id) => daftarPermainan.firstWhere((x) => x.id == id);

/// Satu permainan tiap hari menjadi pilihan hari ini: poinnya 2 kali lipat.
String permainanHariIni(String tgl) => daftarPermainan[DateTime.parse('${tgl}T00:00:00Z').millisecondsSinceEpoch ~/ 86400000 % daftarPermainan.length].id;

const maksTingkat = 5;
int tingkatMain(String g) => (((((MainKuis.data['g'] as Map?) ?? const {})[g] as Map?)?['tk'] as num?) ?? 1).toInt().clamp(1, maksTingkat);

List<int> _rentang(int a, int b) => [for (var i = a; i <= b; i++) i];
List<T> _acakR<T>(Iterable<T> l, Acak r) => acakDaftar(l, (r() * 1e9).floor());
final _hurufArab = RegExp('[\u0621-\u064A\u0671]'), _bukanHuruf = RegExp('[^\u0621-\u064A\u0671]'), _alif = RegExp('[\u0622\u0623\u0625\u0671]'), _waqaf = RegExp('[\u06D6-\u06DC\u06DD\u06DE\u0615\u08D6-\u08DE\\s]+');

/// Kata = potongan berspasi; tanda waqaf yang berdiri sendiri ikut kata sebelumnya.
List<String> kataAyat(String t) {
  final a = <String>[];
  for (final w in t.split(' ')) {
    if (a.isNotEmpty && !_hurufArab.hasMatch(w)) {
      a.last += ' $w';
    } else {
      a.add(w);
    }
  }
  return a;
}

String polosKata(String w) => w.replaceAll(_bukanHuruf, '');
String _polos(String w) => polosKata(w).replaceAll(_alif, '\u0627');
String _bersih(String w) => w.replaceAll(_waqaf, '');

class AyatMain {
  AyatMain(this.s, this.a, this.t) : k = kataAyat(t);
  final int s, a;
  final String t;
  final List<String> k;
}

const _panjang = [(3, 4), (4, 5), (5, 6), (6, 8), (7, 12)];
final _surahTk = [[1, ..._rentang(105, 114)], [1, ..._rentang(97, 114)], _rentang(91, 114), _rentang(84, 114), _rentang(78, 114)];
List<AyatMain> _semuaAyat(Iterable<int> set) => [for (final s in set) for (final (i, t) in (IsiKuis.pendek[s] ?? const <String>[]).indexed) AyatMain(s, i + 1, t)];
String? _sebelum(AyatMain x) => x.a > 1 ? IsiKuis.pendek[x.s]![x.a - 2] : null;

// ---------- Susun Ayat ----------
class SoalSusun {
  const SoalSusun(this.x, this.acak);
  final AyatMain x;
  final List<(String, int)> acak;
  String? get lalu => _sebelum(x);
}

List<SoalSusun> buatSusun(int tk, Acak r) {
  final (lo, hi) = _panjang[tk - 1];
  final c = [for (final x in _acakR(_semuaAyat(_surahTk[tk - 1]), r)) if (x.k.length >= lo && x.k.length <= hi && x.k.toSet().length >= 3) x], out = <AyatMain>[];
  for (final x in c) {
    if (out.length < 5 && !out.any((y) => y.t == x.t || (y.s == x.s && c.length > 25))) out.add(x);
  }
  mergeSort(out, compare: (a, b) => a.k.length - b.k.length);
  return [
    for (final x in out)
      () {
        late List<(String, int)> u;
        for (var i = 0; i < 9; i++) {
          u = _acakR([for (final (j, w) in x.k.indexed) (w, j)], r);
          if (u.indexed.any((y) => y.$2.$1 != x.k[y.$1])) break;
        }
        return SoalSusun(x, u);
      }()
  ];
}

// ---------- Tebak Surah ----------
class SoalTebak {
  const SoalTebak(this.x, this.opsi);
  final AyatMain x;
  final List<int> opsi;
}

List<SoalTebak> buatTebak(int tk, Acak r) {
  final set = _surahTk[tk - 1], semua = _semuaAyat([..._rentang(78, 114), 1]), jml = <String, Set<int>>{}, gab = <int, String>{}, out = <SoalTebak>[];
  for (final x in semua) {
    (jml[x.t] ??= {}).add(x.s);
    gab[x.s] = '${gab[x.s] ?? ''} ${x.t}';
  }
  for (final x in _acakR([for (final x in semua) if (set.contains(x.s) && x.k.length >= 4 && jml[x.t]!.length == 1) x], r)) {
    if (out.length >= 5 || out.any((y) => y.x.s == x.s)) continue;
    final awal = x.k.take(2).join(' '), sl = _acakR([for (final s in set) if (s != x.s && !(gab[s] ?? '').contains(awal)) s], r).take(3).toList();
    if (sl.length == 3) out.add(SoalTebak(x, _acakR([x.s, ...sl], r)));
  }
  return out;
}

// ---------- Kartu Pasangan ----------
typedef KartuMain = ({int i, String t, String ar, bool arti});

class SoalKartu {
  const SoalKartu(this.jenis, this.pas, this.kartu);
  final String jenis;
  final List<(String, String, String)> pas; // nama, arti, Arab
  final List<KartuMain> kartu;
}

SoalKartu buatKartu(int tk, Acak r) {
  String arti(int s) => daftarSurah[s - 1].arti;
  final pas = tk.isOdd
      ? [
          for (final s in pengecoh<int>(r, tk == 1 ? _rentang(99, 114) : tk == 3 ? _rentang(78, 114) : _rentang(2, 77), (s, o) => arti(s).length <= 24 && !o.any((y) => mirip(arti(y), arti(s)) || arti(y) == arti(s)), 6)) (namaSurah(s), arti(s), '')
        ]
      : [for (final x in pengecoh<List>(r, IsiKuis.asma.sublist(tk == 2 ? 0 : 33, tk == 2 ? 40 : 99), (c, o) => '${c[2]}'.length <= 26 && !o.any((y) => mirip('${y[2]}', '${c[2]}')), 6)) ('${x[0]}', '${x[2]}', '${x[1]}')];
  return SoalKartu(tk.isOdd ? 'Nama surah dan artinya' : 'Asmaul Husna dan artinya', pas, _acakR([for (final (i, p) in pas.indexed) ...[(i: i, t: p.$1, ar: p.$3, arti: false), (i: i, t: p.$2, ar: '', arti: true)]], r));
}

// ---------- Benar atau Salah ----------
class SoalGeser {
  const SoalGeser(this.t, this.y, this.j, this.s, {this.kunci, this.ar, this.sr});
  final String t, j, s;
  final bool y;
  final String? kunci, ar;
  final int? sr;
}

List<SoalGeser> buatGeser(int tk, Acak r, {required String mode, Map lihat = const {}}) {
  final tema = temaMode(mode == 'balita' ? 'anak' : mode).toSet();
  final bank = [
    for (final e in IsiKuis.bank.entries)
      if (tema.contains(e.key))
        for (final (i, l) in e.value.indexed)
          for (final (j, q) in l.indexed)
            if (q['k'] == 'b') (q: q, kunci: '${e.key}${i + 1}.$j', z: ((lihat['${e.key}${i + 1}.$j'] ?? 0) as num) + r() * .9)
  ];
  mergeSort(bank, compare: (a, b) => a.z.compareTo(b.z));
  final out = [for (final x in bank.take(5)) SoalGeser('${x.q['t']}', x.q['y'] == 1 || x.q['y'] == true, '${x.q['j'] ?? ''}', '${x.q['s'] ?? ''}', kunci: x.kunci)];
  final set = tk < 3 ? [1, ..._rentang(93, 114)] : [1, 2, 12, 18, 36, 55, 56, 67, ..._rentang(78, 114)];
  for (final jn in _acakR(const ['arti', 'ayat', 'jenis'], r)) {
    final s = ambil(r, [for (final v in set) if (!out.any((o) => o.sr == v)) v]), x = daftarSurah[s - 1], y = r() < .5, nm = 'Surah ${namaSurah(s)}';
    if (jn == 'arti') {
      final lain = ambil(r, [for (final v in set) if (!mirip(daftarSurah[v - 1].arti, x.arti) && daftarSurah[v - 1].arti != x.arti) v]);
      out.add(SoalGeser('$nm artinya "${y ? x.arti : daftarSurah[lain - 1].arti}".', y, '$nm artinya "${x.arti}".', mushafKemenag, sr: s));
    } else if (jn == 'ayat') {
      final b = y ? x.ayat : max(3, x.ayat + ambil(r, const [-2, -1, 1, 2, 3]));
      out.add(SoalGeser('$nm terdiri dari ${b == x.ayat && !y ? x.ayat + 1 : b} ayat.', y, '$nm terdiri dari ${x.ayat} ayat.', mushafKemenag, sr: s));
    } else {
      out.add(SoalGeser('$nm termasuk surah ${y ? x.jenis : x.jenis == 'Makkiyah' ? 'Madaniyah' : 'Makkiyah'}.', y, '$nm termasuk surah ${x.jenis}.', mushafKemenag, sr: s));
    }
  }
  final a = pengecoh<List>(r, IsiKuis.asma, (c, o) => !o.any((y) => mirip('${y[2]}', '${c[2]}')), 4);
  for (var i = 0; i < a.length; i += 2) {
    final c = a[i], y = r() < .5;
    out.add(SoalGeser('${c[0]} berarti "${y ? c[2] : a[i + 1][2]}".', y, '${c[0]} berarti "${c[2]}".', 'Asmaul Husna, HR. At-Tirmidzi', ar: '${c[1]}'));
  }
  return _acakR(out, r);
}

// ---------- Jejak Ayat ----------
const kolomJejak = 3;
const _baris = [3, 3, 4, 4, 5], _jangka = [(3, 4), (4, 5), (5, 6), (6, 8), (7, 9)];
bool _sebelah(int a, int b) => (a % kolomJejak - b % kolomJejak).abs() + (a ~/ kolomJejak - b ~/ kolomJejak).abs() == 1;

/// Jalan acak dari petak ke petak yang bersebelahan tanpa menyilang.
List<int> _jalur(int n, int petak, Acak r) {
  for (var k = 0; k < 400; k++) {
    final j = [(r() * petak).floor()];
    while (j.length < n) {
      final c = [for (var x = 0; x < petak; x++) if (!j.contains(x) && _sebelah(x, j.last)) x];
      if (c.isEmpty) break;
      j.add(c[(r() * c.length).floor()]);
    }
    if (j.length == n) return j;
  }
  return [for (var i = 0; i < n; i++) i ~/ kolomJejak * kolomJejak + ((i ~/ kolomJejak).isOdd ? kolomJejak - 1 - i % kolomJejak : i % kolomJejak)];
}

class SoalJejak {
  const SoalJejak(this.x, this.isi, this.j, this.baris);
  final AyatMain x;
  final List<String> isi;
  final List<int> j; // petak tiap kata
  final int baris;
}

List<SoalJejak> buatJejak(int tk, Acak r) {
  final (lo, hi) = _jangka[tk - 1];
  final baris = _baris[tk - 1], petak = baris * kolomJejak, semua = _semuaAyat(_surahTk[tk - 1]), out = <SoalJejak>[];
  final c = [for (final x in _acakR(semua, r)) if (x.k.length >= lo && x.k.length <= hi && x.k.map(_polos).toSet().length == x.k.length && x.k.every((w) => _polos(w).length <= 11)) x];
  for (final x in c) {
    if (out.length >= 5 || out.any((y) => y.x.t == x.t || (y.x.s == x.s && c.length > 25))) continue;
    final j = _jalur(x.k.length, petak, r), ada = x.k.map(_polos).toSet(), isi = List.filled(petak, ''), lain = <String>[];
    for (final y in _acakR(semua, r)) {
      if (y.t != x.t) {
        for (final w in y.k) {
          final p = _polos(w);
          if (!ada.contains(p) && p.length > 1 && p.length <= 9 && lain.length < petak) {
            ada.add(p);
            lain.add(w);
          }
        }
      }
      if (lain.length >= petak) break;
    }
    for (final (i, p) in j.indexed) {
      isi[p] = x.k[i];
    }
    final u = _acakR(lain, r);
    for (var i = 0; i < petak; i++) {
      if (isi[i].isEmpty && u.isNotEmpty) isi[i] = u.removeLast();
    }
    if (isi.every((w) => w.isNotEmpty)) out.add(SoalJejak(x, isi, j, baris));
  }
  mergeSort(out, compare: (a, b) => a.x.k.length - b.x.k.length);
  return out;
}

// ---------- Panen Buah ----------
class SoalPanen {
  const SoalPanen(this.t, this.buah, this.s, this.buka, {this.ar = false, this.kata = false});
  final String t, s;
  final List<(String, bool)> buah;
  final (String, Map<String, Object>) buka;
  final bool ar, kata;
}

const _islam = ['Syahadat', 'Sholat', 'Zakat', 'Puasa Ramadhan', 'Haji'], _iman = ['Malaikat', 'Kitab-kitab Allah', 'Para rasul', 'Hari akhir', 'Takdir'];
const _fWudhu = ['Niat', 'Membasuh wajah', 'Membasuh tangan sampai siku', 'Mengusap sebagian kepala', 'Membasuh kaki sampai mata kaki', 'Tertib'];
const _sWudhu = ['Membaca basmalah', 'Berkumur', 'Memasukkan air ke hidung', 'Mengusap kedua telinga', 'Menyela jari tangan dan kaki', 'Mendahulukan yang kanan'];
const _rSholat = ['Niat', 'Takbiratul ihram', 'Membaca Al-Fatihah', "Ruku'", "I'tidal", 'Sujud', 'Tasyahhud akhir', 'Salam pertama', 'Tertib'];
const _sSholat = ['Tasyahhud awal', 'Qunut Shubuh', 'Doa iftitah', "Ta'awudz", 'Mengucap amin', "Tasbih saat ruku'", 'Salam kedua', 'Surah setelah Al-Fatihah'];
const _kebun = <(int, String, List<String>, List<String>, String, (String, Map<String, Object>))>[
  (1, 'Petik yang termasuk rukun Islam', _islam, _iman, 'Safinatun Najah, fasal rukun Islam dan rukun iman', ('kitab', {'k': 'safinah', 'n': 1})),
  (1, 'Petik yang termasuk rukun iman', _iman, _islam, 'Safinatun Najah, fasal rukun iman dan rukun Islam', ('kitab', {'k': 'safinah', 'n': 2})),
  (2, 'Petik fardhu wudhu', _fWudhu, _sWudhu, "Matan Abi Syuja', fardhu dan sunnah wudhu", ('kitab', {'k': 'safinah', 'n': 6})),
  (2, 'Petik sunnah wudhu', _sWudhu, _fWudhu, "Matan Abi Syuja', fardhu dan sunnah wudhu", ('kitab', {'k': 'abisyuja', 'n': 5})),
  (3, 'Petik rukun sholat', _rSholat, _sSholat, "Matan Abi Syuja', rukun dan sunnah sholat", ('kitab', {'k': 'safinah', 'n': 24})),
  (3, 'Petik sunnah sholat', _sSholat, _rSholat, "Matan Abi Syuja', rukun dan sunnah sholat", ('kitab', {'k': 'abisyuja', 'n': 18})),
];
const _huruf = [
  (1, 'Petik huruf qalqalah', 'قطبجد', 'sifat'), (2, 'Petik huruf tenggorokan (halq)', 'ءهعحغخ', 'makhraj'), (2, 'Petik huruf dua bibir', 'فبمو', 'makhraj'), (3, "Petik huruf tebal (isti'la)", 'خصضغطقظ', 'sifat'),
  (4, 'Petik huruf idgham bighunnah', 'ينمو', 'nun'), (4, 'Petik huruf hams (napas mengalir)', 'فحثهشخصسكت', 'sifat'), (5, "Petik huruf ikhfa' haqiqi", 'تثجدذزسشصضطظفقك', 'nun'), (5, 'Petik huruf syamsiyah', 'طثصرتضذندسظزشل', 'alif-lam'),
];
const _abjad = 'ءبتثجحخدذرزسشصضطظعغفقكلمنوهي';
final _lafal = RegExp(r'لله$');

List<SoalPanen> buatPanen(int tk, Acak r) {
  SoalPanen? jadi(String t, List<String> y, List<String> no, String s, (String, Map<String, Object>) buka, {bool ar = false, bool kata = false}) {
    final m = min(y.length, 3 + (r() * 3).floor()), a = _acakR(y, r).take(m).toList(), b = _acakR(no, r).take(9 - m).toList();
    return a.length + b.length == 9 ? SoalPanen(t, _acakR([for (final v in a) (v, true), for (final v in b) (v, false)], r), s, buka, ar: ar, kata: kata) : null;
  }

  List<T> boleh<T>(List<T> l, int Function(T) no) {
    final c = [for (final x in l) if (no(x) <= tk) x], d = [for (final x in c) if (no(x) >= tk - 1) x];
    return _acakR(d.isEmpty ? c : d, r);
  }

  final juz30 = _rentang(78, 114);
  SoalPanen? kebun() {
    final (_, t, y, no, s, b) = boleh(_kebun, (x) => x.$1).first;
    return jadi(t, y, no, s, b);
  }

  SoalPanen? huruf() {
    final (_, t, h, bab) = boleh(_huruf, (x) => x.$1).first;
    final y = h.split('');
    return jadi(t, y, [for (final c in _abjad.split('')) if (!y.contains(c)) c], 'Pelajaran Tajwid, Muqaddimah Al-Jazariyah', ('tajwid', {'id': bab}), ar: true);
  }

  SoalPanen? kata() {
    final s = _acakR(tk == 1 ? [1, 112, 113, 114, 108] : tk < 4 ? [1, ..._rentang(103, 111)] : _rentang(87, 102), r).first, isi = <String, String>{}, luar = <String, String>{}, ini = _semuaAyat([s]);
    final semua = {for (final x in ini) for (final w in x.k) _polos(w)};
    for (final x in ini) {
      for (final w in x.k) {
        final p = _polos(w);
        if (p.length > 2 && p.length <= 9 && !_lafal.hasMatch(p)) isi[p] = _bersih(w);
      }
    }
    for (final x in _acakR(_semuaAyat([for (final v in _surahTk[tk - 1]) if (v != s) v]), r).take(14)) {
      for (final w in x.k) {
        final p = _polos(w);
        if (p.length > 2 && p.length <= 9 && !_lafal.hasMatch(p) && !semua.contains(p)) luar[p] = _bersih(w);
      }
    }
    return jadi('Petik kata yang ada dalam Surah ${namaSurah(s)}', isi.values.toList(), luar.values.toList(), mushafKemenag, ('ayat', {'s': s, 'a': 1}), ar: true, kata: true);
  }

  SoalPanen? surah() {
    final v = (r() * 3).floor();
    List<String> nm(Iterable<int> l) => l.map(namaSurah).toList();
    const q = ('quran', <String, Object>{});
    if (tk < 3 || v == 0) return jadi('Petik surah di Juz 30', nm(juz30), nm(const [2, 3, 12, 14, 18, 19, 24, 31, 36, 44, 47, 55, 56, 62, 67, 71, 73, 76]), mushafKemenag, q);
    if (v == 1) {
      final c = [for (final s in _rentang(47, 114)) if (daftarSurah[s - 1].nama.length < 14) s];
      return jadi('Petik surah Madaniyah', nm(c.where((s) => daftarSurah[s - 1].jenis == 'Madaniyah')), nm(c.where((s) => daftarSurah[s - 1].jenis == 'Makkiyah')), mushafKemenag, q);
    }
    return jadi('Petik surah yang ayatnya kurang dari 8', nm([...juz30, 1].where((s) => daftarSurah[s - 1].ayat < 8)), nm(juz30.where((s) => daftarSurah[s - 1].ayat >= 8)), mushafKemenag, q);
  }

  return [
    for (final f in _acakR([kebun, huruf, kata, surah], r))
      () {
        for (var i = 0; i < 30; i++) {
          final q = f();
          if (q != null) return q;
        }
        return null;
      }()
  ].nonNulls.toList();
}

// ---------- Simak Qari ----------
typedef OpsiSimak = ({String t, bool ar, bool ok});

class SoalSimak {
  const SoalSimak(this.x, this.jenis, this.opsi);
  final AyatMain x;
  final String jenis; // ayat, surah, lanjut
  final List<OpsiSimak> opsi;
}

const _macamSimak = [['ayat', 'ayat', 'surah'], ['surah', 'ayat', 'surah'], ['surah', 'lanjut', 'ayat'], ['lanjut', 'surah', 'lanjut'], ['lanjut', 'lanjut', 'surah']];
List<SoalSimak> buatSimak(int tk, Acak r) {
  final set = _surahTk[tk - 1], semua = _semuaAyat([1, ..._rentang(78, 114)]), jml = <String, int>{}, out = <SoalSimak>[];
  for (final x in semua) {
    jml[x.t] = (jml[x.t] ?? 0) + 1;
  }
  for (final x in _acakR([for (final x in semua) if (set.contains(x.s) && jml[x.t] == 1 && x.k.length >= 2 && x.k.length <= 14 && !(x.s == 1 && x.a == 1)) x], r)) {
    if (out.length >= 5) break;
    if (out.any((y) => y.x.s == x.s)) continue;
    final jn = _macamSimak[tk - 1][out.length % 3];
    List<OpsiSimak> opsi;
    if (jn == 'surah') {
      opsi = [(t: namaSurah(x.s), ar: false, ok: true), for (final v in _acakR(set.where((v) => v != x.s), r).take(3)) (t: namaSurah(v), ar: false, ok: false)];
    } else {
      final b = jn == 'ayat' ? x : semua.where((y) => y.s == x.s && y.a == x.a + 1).firstOrNull;
      if (b == null || b.k.length > 9) continue;
      final pakai = {b.t, x.t}, dekat = _acakR([for (final y in semua) if (set.contains(y.s) && y.k.length <= 9 && (y.k.length - b.k.length).abs() <= 3) y], r), l = <String>[];
      if (jn == 'lanjut') mergeSort(dekat, compare: (p, q) => (q.s == x.s ? 1 : 0) - (p.s == x.s ? 1 : 0));
      for (final y in dekat) {
        if (l.length < 3 && pakai.add(y.t)) l.add(y.t);
      }
      if (l.length < 3) continue;
      opsi = [(t: b.t, ar: true, ok: true), for (final t in l) (t: t, ar: true, ok: false)];
    }
    out.add(SoalSimak(x, jn, _acakR(opsi, r)));
  }
  return out;
}

// ---------- Kilat 60 Detik ----------
bool _ringkas(SoalKuis q) => (q.k == 'b' || (q.k == 'p' && q.opsi.every((o) => o.t.length <= 34))) && q.t.length < 84 && q.kutip == null && q.lt == null && !(q.ar != null && !q.tengah);
List<SoalKuis> buatKilat(int tk, Acak r, {required String mode, Map lihat = const {}}) {
  final l = <SoalKuis>[], ada = <String>{};
  for (var k = 1; k <= min(5, tk + 1); k++) {
    for (final t in temaMode(mode)) {
      l.addAll(susunSoal(t, k, (r() * 1e9).floor(), mode: mode, lihat: lihat));
    }
  }
  return acakDaftar([for (final q in l) if (_ringkas(q) && ada.add(q.kunci)) q], (r() * 1e9).floor()).take(90).toList();
}

const targetKilat = [6, 11, 16]; // jawaban benar untuk 1, 2, 3 bintang

// ---------- Sambung Ayat ----------
const _minBagian = 45;
int juzDari(int s, int a) {
  var j = 1;
  for (final (i, (x, y)) in awalJuz.indexed) {
    if (s > x || (s == x && a >= y)) j = i + 1;
  }
  return j;
}

/// Teks satu surah menurut mushaf Kemenag.
typedef TeksSurah = List<String> Function(int s);
final _bg = <int, List<(int, int)>>{};

/// Bagian sebuah surah: (ayat awal, ayat akhir). Batasnya tetap karena bintang disimpan menurut nomor bagian.
List<(int, int)> bagianSurah(TeksSurah teks, int s) => _bg[s] ??= () {
      final l = [for (final t in teks(s)) kataAyat(t).length], total = l.fold(0, (a, x) => a + x), out = <(int, int)>[];
      if (total <= _minBagian * 1.7) return [(1, l.length)];
      var awal = 1, n = 0, sisa = total;
      for (final (i, k) in l.indexed) {
        n += k;
        sisa -= k;
        if (n >= _minBagian && sisa >= _minBagian * .6) {
          out.add((awal, i + 1));
          awal = i + 2;
          n = 0;
        }
      }
      if (awal <= l.length) out.add((awal, l.length));
      return out;
    }();

class AyatSambung {
  AyatSambung(this.a, this.k);
  final int a;
  final List<String> k;
  List<List<String>> o = const []; // pilihan tiap kata
  int g0 = 0, g1 = 0; // potongan yang disembunyikan di level 3
}

List<(String, String)> _unik(Iterable<String> l) {
  final m = <String, String>{for (final w in l) polosKata(w): w};
  return [for (final e in m.entries) (e.key, e.value)];
}

({List<AyatSambung> ayat, int jml}) susunSambung(TeksSurah teks, int s, int i, int benih) {
  final r = pengacak(benih), (a, z) = bagianSurah(teks, s)[i], t = teks(s), ayat = [for (var n = a; n <= z; n++) AyatSambung(n, kataAyat(t[n - 1]))];
  final kata = [for (final x in ayat) ...x.k], unik = _unik([...kata, for (final x in t.take(12)) ...kataAyat(x), for (final x in teks(1)) ...kataAyat(x), for (final x in teks(114)) ...kataAyat(x)]);
  for (final x in ayat) {
    x.o = [
      for (final (n, w) in x.k.indexed)
        () {
          final p = polosKata(w), dekat = _unik(x.k.skip(n + 1).take(3)).where((y) => y.$1 != p).toList(), ada = {p}, sl = <String>[];
          for (final (q, y) in [..._acakR(dekat, r).take(2), ..._acakR(unik, r)]) {
            if (sl.length < 3 && q.isNotEmpty && ada.add(q)) sl.add(y);
          }
          return _acakR([w, ...sl], r);
        }()
    ];
  }
  for (final x in ayat) {
    final n = x.k.length, pj = (n * .35 + .5).floor().clamp(1, 4);
    x.g0 = n <= pj ? 0 : (r() * (n - pj + 1)).floor();
    x.g1 = min(n, x.g0 + pj);
  }
  return (ayat: ayat, jml: kata.length);
}

int bintangSambung(int s, int i, int m) => (((MainKuis.data['sm'] as Map?)?['$s.$i.$m'] as num?) ?? 0).toInt();

/// Gambar kecil tiap permainan (GambarGame di web), 120 x 64.
const gambarPermainan = {
  'sambung': '''<rect x="22" y="5" width="76" height="54" rx="9" fill="#FFF8E7" /><rect x="72" y="14" width="18" height="6" rx="3" fill="#7A3B8F" /><rect x="50" y="14" width="18" height="6" rx="3" fill="#7A3B8F" /><rect x="30" y="14" width="16" height="6" rx="3" fill="#7A3B8F" /><rect x="64" y="28" width="26" height="6" rx="3" fill="#7A3B8F" /><g><rect x="30" y="25" width="30" height="12" rx="5" fill="#F3BE52" /></g><g fill="#D9C3E2"><rect x="58" y="44" width="32" height="6" rx="3" /><rect x="32" y="44" width="22" height="6" rx="3" /></g>''',
  'kilat': '''<circle cx="60" cy="34" r="25" fill="#fff" /><rect x="54" y="2" width="12" height="8" rx="3" fill="#FFD166" /><circle cx="60" cy="34" r="19" fill="#FFE4DC" /><path d="M65 18L51 37h9l-4 14 14-19h-9z" fill="#F08A1C" stroke="#F08A1C" stroke-width="2" stroke-linejoin="round" /><g stroke="#FFD166" stroke-width="4.500" stroke-linecap="round"><path d="M14 24h12M8 36h14M16 48h10" /><path d="M94 24h12M98 36h14M94 48h10" /></g>''',
  'susun': '''<rect x="72" y="12" width="34" height="17" rx="6" fill="#FFD166" /><rect x="80" y="18.5" width="18" height="4" rx="2" fill="#fff" opacity=".85" /><rect x="36" y="12" width="32" height="17" rx="6" fill="#7FC8F8" /><rect x="43" y="18.5" width="18" height="4" rx="2" fill="#fff" opacity=".85" /><rect x="8" y="12" width="24" height="17" rx="6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".8" /><rect x="22" y="40" width="30" height="17" rx="6" fill="#8EE3B5" /><rect x="28" y="46.5" width="18" height="4" rx="2" fill="#fff" opacity=".85" /><rect x="58" y="40" width="38" height="17" rx="6" fill="#FFA69E" /><rect x="66" y="46.5" width="22" height="4" rx="2" fill="#fff" opacity=".85" />''',
  'jejak': '''<path d="M24 16h36v32h38" stroke="#FFE08A" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" /><rect x="10" y="7" width="28" height="18" rx="7" fill="#fff" /><rect x="46" y="7" width="28" height="18" rx="7" fill="#fff" /><rect x="82" y="7" width="28" height="18" rx="7" fill="#fff" fill-opacity=".35" /><rect x="10" y="39" width="28" height="18" rx="7" fill="#fff" fill-opacity=".35" /><rect x="46" y="39" width="28" height="18" rx="7" fill="#fff" /><rect x="82" y="39" width="28" height="18" rx="7" fill="#fff" /><g><circle cx="96" cy="48" r="6" fill="#4A3110" /><circle cx="102" cy="48" r="5" fill="#F6B92C" /></g>''',
  'panen': '''<ellipse cx="60" cy="26" rx="46" ry="23" fill="#6DBB68" /><g><circle cx="34" cy="26" r="9" fill="#F0B429" /></g><g><circle cx="60" cy="20" r="9" fill="#E4572E" /></g><g><circle cx="86" cy="28" r="9" fill="#F0B429" /></g><path d="M36 46h48l-6 15H42z" fill="#E0A95B" />''',
  'simak': '''<rect x="51" y="8" width="18" height="30" rx="9" fill="#fff" /><path d="M43 29a17 17 0 0 0 34 0M60 46v10M50 57h20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" /><g stroke="#FFD166" stroke-width="4.500" stroke-linecap="round"><path d="M30 22v18" /><path d="M20 27v8" /><path d="M90 22v18" /><path d="M100 27v8" /></g>''',
  'tebak': '''<path d="M60 17C48 9 30 8 16 12v38c14-4 32-3 44 5 12-8 30-9 44-5V12C90 8 72 9 60 17z" fill="#FFF8E7" /><path d="M60 17v38" stroke="#D9C9A0" stroke-width="2" /><g fill="#5B4A9E"><rect x="70" y="20" width="25" height="4" rx="2" /><rect x="80" y="29" width="15" height="4" rx="2" /></g><g fill="#D8CFF1"><rect x="68" y="38" width="27" height="4" rx="2" /><rect x="25" y="20" width="26" height="4" rx="2" /><rect x="25" y="29" width="26" height="4" rx="2" /><rect x="25" y="38" width="26" height="4" rx="2" /></g>''',
  'kartu': '''<g><rect x="26" y="8" width="34" height="46" rx="8" fill="#F3BE52" transform="rotate(-10 43 31)" /><path d="M43 20l3 7.5 7.5 3-7.5 3-3 7.5-3-7.5-7.5-3 7.5-3z" fill="#B98420" transform="rotate(-10 43 31)" /></g><g><rect x="60" y="9" width="34" height="46" rx="8" fill="#fff" transform="rotate(9 77 32)" /><g transform="rotate(9 77 32)" fill="#0E6B5D"><rect x="68" y="24" width="18" height="4" rx="2" /><rect x="71" y="33" width="12" height="4" rx="2" /></g></g>''',
  'geser': '''<rect x="34" y="13" width="52" height="42" rx="9" fill="#fff" opacity=".45" transform="rotate(-6 60 34)" /><g><rect x="34" y="11" width="52" height="42" rx="9" fill="#fff" transform="rotate(7 60 32)" /><path d="M50 33l7 7 14-15" stroke="#2A9D63" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round" /></g><path d="M18 26l-7 7 7 7M102 26l7 7-7 7" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9" />''',
};
