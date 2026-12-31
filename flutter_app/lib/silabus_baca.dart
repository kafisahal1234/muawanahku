// Pembaca silabus tanpa AI dan tanpa jaringan: isi berkas menjadi daftar materi yang masih harus diperiksa guru (src/silabus_baca.js).
// Yang tidak dikenali tidak ditebak: barisnya diberi tanda atau masuk "lompat" supaya guru melihatnya sendiri.
// Aturan dan hasilnya sama dengan web; dibandingkan oleh test/silabus_berkas_test.dart.
import 'dart:math';

/// Satu sel tabel. Sel gabungan memakai objek yang sama di semua kotaknya.
class Sel {
  Sel(this.t);
  String t;
}

typedef BarisTeks = ({String t, int lv, String tp});

/// Potongan berkas: tabel, atau baris-baris tulisan. [lunak] = baris putus karena lebar kolom (PDF), [tebak] = kolomnya diperkirakan.
class Blok {
  Blok.tabel(this.baris, {this.nama = '', this.lunak = false, this.tebak = false}) : teks = null;
  Blok.teks(List<BarisTeks> this.teks) : baris = const [], nama = '', lunak = false, tebak = false;
  final List<List<Sel?>> baris;
  final List<BarisTeks>? teks;
  final String nama;
  final bool lunak, tebak;
}

RegExp _re(String p, {bool i = true}) => RegExp(p, caseSensitive: !i);
RegExp _ru(String p) => RegExp(p, unicode: true);

const _angkaArab = '٠١٢٣٤٥٦٧٨٩';
String _angka(String t) => t.replaceAllMapped(RegExp('[٠-٩]'), (m) => '${_angkaArab.indexOf(m[0]!)}');
final _reSpasi = RegExp('[\u00a0\u2007\u202f]'), _reGaib = RegExp('[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00ad]'), _reRapat = RegExp(r'[ \t]+'), _rePolos = _ru(r'[^\p{L}\p{N}\p{M}]+');
String bersih(String? t) => (t ?? '').replaceAll(_reSpasi, ' ').replaceAll(_reGaib, '').replaceAll(_reRapat, ' ').trim();
String _polos(String? t) => bersih(t).toLowerCase().replaceAll(_rePolos, ' ').trim();
String _datar(String? t) => bersih(t?.replaceAll('\n', ' '));
String _potong(String t, int n) => t.length > n ? t.substring(0, n) : t;

int _romawi(String t) {
  final s = t.toLowerCase();
  if (!RegExp(r'^[ivxl]+$').hasMatch(s)) return 0;
  const n = {'i': 1, 'v': 5, 'x': 10, 'l': 50};
  var o = 0;
  for (var i = 0; i < s.length; i++) {
    final a = n[s[i]]!, b = i + 1 < s.length ? n[s[i + 1]]! : 0;
    o += a < b ? -a : a;
  }
  return o;
}

// ---------- mengenali kolom dari judulnya ----------
// "sub" = rincian materi: bila ada bersama kolom materi lain, yang rinci menjadi materi dan yang besar menjadi bab.
final _pola = <(String, int, RegExp)>[
  ('no', 10, _re(r'^(no|nomor|nomer|number|رقم|الرقم)$', i: false)),
  ('smt', 10, _re(r'^(semester|smt|الفصل)$', i: false)),
  ('temu', 10, _re(r'^(pertemuan|pert|tatap muka|tm|meeting|الحصة|اللقاء)( ke)?$', i: false)),
  ('pekan', 10, _re(r'^(pekan|minggu|mgg|week|الأسبوع)( ke| efektif)?$', i: false)),
  ('waktu', 11, _re(r'^(jumlah|jml|banyak|alokasi|total) (pertemuan|tatap muka|tm|jp|jam|waktu|jam pelajaran)', i: false)),
  ('waktu', 10, _re(r'^(alokasi( waktu)?|jp|jpl|jam pelajaran|jam|waktu|durasi|time allocation|عدد الحصص|الحصص|الزمن)( jp| jam| menit| pertemuan)?$', i: false)),
  ('waktu', 6, _re(r'\b(alokasi|jp|jam pelajaran)\b', i: false)),
  ('tujuan', 10, _re(r'\btujuan\b|^tp$|^atp$|learning (objective|goal)|الأهداف|الهدف', i: false)),
  ('tujuan', 8, _re(r'kompetensi dasar|^kd( |$)|^sub ?cpmk', i: false)),
  ('tujuan', 7, _re(r'indikator|^ikt?p$', i: false)),
  ('tujuan', 5, _re(r'capaian|^cp$|^cpmk$|kemampuan akhir', i: false)),
  ('sub', 10, _re(r'^sub ?(materi|pokok bahasan|topik|tema|bab|bahasan|unit)|^(uraian|rincian|isi|cakupan|detail) (materi|pembelajaran|pokok)', i: false)),
  ('materi', 10, _re(r'^materi( pokok| pembelajaran| ajar| pelajaran| esensial| inti| ajaran)*$|^(judul|nama|daftar) materi$|^materi (yang )?', i: false)),
  ('materi', 9, _re(r'\bmateri\b|pokok bahasan|bahan (kajian|ajar)|^topik|^topic|^pembahasan$|^judul( pelajaran)?$|الموضوع|المادة|الدرس', i: false)),
  ('materi', 5, _re(r'^tema\b|^pelajaran$|ruang lingkup|^konten$', i: false)),
  ('bab', 10, _re(r'^(bab|unit|chapter|modul|nama bab|judul bab|bab ke|الباب|الوحدة)$', i: false)),
  ('bab', 7, _re(r'^(tema|elemen|domain|aspek|kitab|bagian)\b', i: false)),
  ('bab', 4, _re(r'standar kompetensi|^sk$', i: false)),
  ('lain', 9, _re(r'kegiatan|metode|strategi|model|media|penilaian|asesmen|evaluasi|sumber|referensi|profil|keterangan|^ket$|bulan|tanggal|kompetensi inti|^ki$|teknik|instrumen|paraf|catatan|kelas', i: false)),
];
// judul yang terpotong di kolom sempit PDF ("Komp etensi Das ar") dikenali tanpa spasinya
final _rapat = <(String, int, RegExp)>[
  ('sub', 10, RegExp(r'^sub(materi|pokokbahasan|topik)')),
  ('materi', 9, RegExp(r'materi(pokok|pembelajaran|ajar)|pokokbahasan|^materi$')),
  ('waktu', 10, RegExp(r'alokasiwaktu|jampelajaran|^alokasi$')),
  ('tujuan', 10, RegExp(r'tujuanpembelajaran|^tujuan$')),
  ('tujuan', 8, RegExp(r'kompetensidasar')),
  ('tujuan', 5, RegExp(r'capaianpembelajaran')),
  ('lain', 9, RegExp(r'kegiatan|penilaian|sumberbelajar|keterangan|asesmen')),
  ('temu', 10, RegExp(r'^pertemuan(ke)?$')),
  ('pekan', 10, RegExp(r'^(pekan|minggu)(ke)?$')),
];

/// Bidang yang mungkin untuk satu judul kolom, yang paling cocok lebih dulu.
List<(String, int)> kenaliJudul(String? teks) {
  final s = _polos(teks);
  if (s.isEmpty || s.length > 60) return const [];
  final k = [for (final (i, (f, w, p)) in _pola.indexed) if (p.hasMatch(s)) (i, f, w)]..sort((a, b) => a.$3 != b.$3 ? b.$3 - a.$3 : a.$1 - b.$1);
  if (k.isNotEmpty) return [for (final (_, f, w) in k) (f, w)];
  final t = s.replaceAll(' ', '');
  return [for (final (f, w, p) in _rapat) if (p.hasMatch(t)) (f, w)].take(1).toList();
}

const bidangSilabus = [('materi', 'Materi'), ('bab', 'Bab'), ('tujuan', 'Tujuan'), ('waktu', 'Alokasi waktu'), ('temu', 'Pertemuan ke'), ('pekan', 'Pekan')];

Map<String, int> petaKolom(List<String> judul) {
  final peta = <String, int>{}, dipakai = <int>{}, calon = [for (final t in judul) kenaliJudul(t)];
  (int, int)? terbaik(String f) {
    (int, int)? b;
    for (final (i, k) in calon.indexed) {
      if (dipakai.contains(i)) continue;
      final x = k.where((y) => y.$1 == f).firstOrNull;
      if (x == null || (k[0].$2 > x.$2 && k[0].$1 != 'lain' && k[0].$1 != f)) continue;
      if (b == null || x.$2 > b.$2) b = (i, x.$2);
    }
    return b;
  }

  void ambil(String f, (int, int)? b) {
    if (b == null) return;
    peta[f] = b.$1;
    dipakai.add(b.$1);
  }

  for (final f in const ['no', 'smt', 'waktu', 'temu', 'pekan']) {
    ambil(f, terbaik(f));
  }
  final sub = terbaik('sub');
  ambil('materi', sub);
  final besar = terbaik('materi'), bab = terbaik('bab');
  if (sub != null) {
    ambil('bab', bab != null && bab.$2 >= 10 ? bab : besar ?? bab);
  } else {
    ambil('materi', besar);
    ambil('bab', terbaik('bab'));
  }
  ambil('tujuan', terbaik('tujuan'));
  return peta;
}

// ---------- isi sel ----------
final _butir = RegExp(r'^\s*(?:[-–—•▪●○◦*➢➤✓✔]|\(?\d{1,2}[.)]|\(?[a-zA-Z][.)])\s+');
typedef IsiSel = ({String kepala, List<String> isi});

/// Satu sel menjadi daftar isinya: yang bernomor atau berbutir = isi sendiri.
IsiSel uraiSel(String? t) {
  final out = <(String, bool)>[];
  var ada = false;
  for (final x in (t ?? '').split(RegExp(r'\n+'))) {
    final b = bersih(x);
    if (b.isEmpty) continue;
    final m = _butir.firstMatch(b), isi = m == null ? b : b.substring(m.end).trim();
    if (m != null) ada = true;
    if (isi.isNotEmpty) out.add((isi, m != null));
  }
  bool arab(String x) => RegExp('[\u0600-\u06ff]').hasMatch(x);
  bool latin(String x) => _re('[a-z]').hasMatch(x);
  if (!ada && out.length == 2 && arab(out[0].$1) != arab(out[1].$1) && latin(out[0].$1) != latin(out[1].$1)) return (kepala: '', isi: [out.map((x) => x.$1).join(' ')]); // judul dua bahasa
  final kepala = ada && out.length > 1 && !out[0].$2 && out.skip(1).every((x) => x.$2) ? out.removeAt(0).$1.replaceFirst(RegExp(r'\s*:$'), '') : '';
  return (kepala: kepala, isi: [for (final x in out) x.$1.replaceFirst(RegExp(r'[;,]$'), '')]);
}

String _gabungIsi(IsiSel u) => '${u.kepala.isEmpty ? '' : '${u.kepala}${u.isi.isEmpty ? '' : ': '}'}${u.isi.join(', ')}';

/// Alokasi waktu: n satuan s (jp, temu, pekan, atau angka saja), t = tulisan aslinya.
typedef Waktu = ({int n, String s, String t});
Waktu? uraiWaktu(String? teks, [String judul = '']) {
  final t = bersih(teks).replaceAll('\n', ' '), s = _angka(t).toLowerCase().replaceAll('×', 'x');
  if (s.isEmpty || !RegExp(r'\d').hasMatch(s)) return null;
  int g(RegExpMatch m, int i) => int.parse(m[i]!);
  RegExpMatch? m;
  if ((m = RegExp(r'(\d{1,2})\s*(?:x\s*|kali\s*)?(?:pertemuan|tatap muka|tm\b|pert\b)').firstMatch(s)) != null) return (n: g(m!, 1), s: 'temu', t: t);
  if ((m = RegExp(r'(\d{1,2})\s*x\s*\(?\s*(\d{1,2})\s*(?:x|jp|jam)').firstMatch(s)) != null) return (n: g(m!, 1) * g(m, 2), s: 'jp', t: t);
  if ((m = RegExp(r"(\d{1,2})\s*x\s*\d{2,3}\s*(?:menit|mnt|min|'|’)?").firstMatch(s)) != null) return (n: g(m!, 1), s: 'jp', t: t);
  final jp = RegExp(r'(\d{1,3})\s*(?:x\s*)?(?:jp|jam|jpl|حص)').allMatches(s);
  if (jp.isNotEmpty) return (n: jp.fold(0, (a, x) => a + g(x, 1)), s: 'jp', t: t);
  if ((m = RegExp(r'(\d{1,2})\s*(?:pekan|minggu)').firstMatch(s)) != null) return (n: g(m!, 1), s: 'pekan', t: t);
  if ((m = RegExp(r'^(\d{1,3})$').firstMatch(s)) != null) {
    final n = g(m!, 1), st = _re(r'pertemuan|tatap muka|\btm\b').hasMatch(judul) ? 'temu' : _re(r'\bjp|jam|menit').hasMatch(judul) ? 'jp' : 'angka';
    return (n: n, s: st, t: st == 'jp' ? '$n JP' : st == 'temu' ? '$n pertemuan' : t);
  }
  return null;
}

final _bulan = _re(r'jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec|muharram|safar|rabi|jumad|rajab|sya|ramad|syaw|dzul');
typedef Nomor = ({int a, int b});

/// "3", "Pekan 3", "3-4", atau "III". Tanggal dan nama bulan bukan nomor pekan.
Nomor? uraiNomor(String? teks) {
  final t = _angka(bersih(teks)).toLowerCase().replaceAll('\n', ' ');
  if (t.isEmpty || _bulan.hasMatch(t) || RegExp(r'\d{4}|\d+/\d+/').hasMatch(t)) return null;
  final s = t.replaceFirst(RegExp(r'^(pekan|minggu|week|pertemuan|pert|tatap muka|tm|ke)[\s.:-]*(ke[\s.:-]*)?'), '').trim();
  if (!RegExp(r'^(\d{1,2}|[ivx]+)(?:\s*(?:-|–|—|s\/d|s\.d\.?|sd|sampai|dan|&|,|\+)\s*(\d{1,2}|[ivx]+))*$').hasMatch(s)) return null;
  final semua = [for (final m in RegExp(r'\d{1,2}|[ivx]+').allMatches(s)) switch (int.tryParse(m[0]!) ?? 0) { 0 => _romawi(m[0]!), final n => n }].where((x) => x > 0).toList();
  if (semua.isEmpty) return null;
  final a = semua.reduce(min), b = semua.reduce(max);
  return a > 60 || b > 60 ? null : (a: a, b: b);
}

final _smt = _re(r'\b(?:semester|smt)\b(?:[\s.:=]*(?:(?:VIII|VII|IX|[7-9])\s?[A-D]?\s*[\/,-]\s*)?(satu|dua|ii|i|1|2)\b|[^\n]{0,24}?\b(ganjil|gasal|genap)\b)');
String semesterDari(String? t) {
  final s = t ?? '';
  if (_re(r'ganjil\s*(\/|dan|&)\s*genap|(1|i)\s*(dan|&)\s*(2|ii)\b').hasMatch(s)) return '';
  final m = _smt.firstMatch(s) ?? _re(r'^\s*(ganjil|gasal|genap)()\s*$').firstMatch(s), g = m?.group(2) ?? '', k = g.isNotEmpty ? g : m?.group(1);
  return k == null ? '' : _re('genap|dua|ii|2').hasMatch(k) ? 'genap' : 'ganjil';
}

typedef KelasBerkas = ({int n, String h});
KelasBerkas? kelasDari(String? t) {
  final m = _re(r'\b(?:kelas|kls)\b[^\n:]{0,24}?[\s:]*\b(VIII|VII|IX|XII|XI|X|[7-9]|1[0-2])\s?([A-D])?\b').firstMatch(t ?? '');
  return m == null ? null : (n: int.tryParse(m[1]!) ?? _romawi(m[1]!), h: (m[2] ?? '').toUpperCase());
}

// ---------- tabel ----------
Sel? _di(List<Sel?> r, int? k) => k == null || k < 0 || k >= r.length ? null : r[k];
bool _isi(Sel? s) => s != null && bersih(s.t).isNotEmpty;
List<Sel> _unik(List<Sel?> r) {
  final o = <Sel>[];
  for (final s in r) {
    if (_isi(s) && !o.any((x) => identical(x, s))) o.add(s!);
  }
  return o;
}

bool _mirip(List<Sel?> a, List<Sel?> b) => a.length == b.length && [for (var i = 0; i < a.length; i++) i].every((i) => _polos(a[i]?.t) == _polos(b[i]?.t));

/// Baris di bawah judul yang ternyata sudah isi (kolom yang tidak digabung berisi kalimat panjang).
bool _sudahIsi(List<Sel?> r, List<Sel?> atas) => r.indexed.any((e) => e.$2 != null && !identical(e.$2, _di(atas, e.$1)) && bersih(e.$2!.t).length > 45);

typedef _Judul = ({int i, int z, List<({String t, String akhir})> judul});
_Judul? _cariJudul(List<List<Sel?>> baris) {
  for (var i = 0; i < min(baris.length, 60); i++) {
    final u = _unik(baris[i]);
    if (u.length < 2) continue;
    final kenal = [for (final s in u) ...kenaliJudul(s.t).take(1)], inti = kenal.where((k) => RegExp('materi|sub|tujuan|bab').hasMatch(k.$1));
    if (inti.isEmpty || kenal.length < 2 || kenal.length < u.length * .4) continue;
    // judul bertingkat: baris berikutnya masih memuat sel judul yang digabung ke bawah
    var z = i;
    while (z + 1 < baris.length && z - i < 2 && baris[z + 1].indexed.any((e) => e.$2 != null && identical(e.$2, _di(baris[i], e.$1)) && _isi(e.$2)) && !_sudahIsi(baris[z + 1], baris[i])) {
      z++;
    }
    return (
      i: i,
      z: z,
      judul: [
        for (var k = 0; k < baris[i].length; k++)
          () {
            final d = <Sel>[];
            for (var r = i; r <= z; r++) {
              final x = _di(baris[r], k);
              if (_isi(x) && !d.any((y) => identical(y, x))) d.add(x!);
            }
            return (t: d.map((x) => _datar(x.t)).join(' '), akhir: d.isEmpty ? '' : _datar(d.last.t));
          }(),
      ],
    );
  }
  return null;
}

final _ujian = _re(r"^(ulangan|penilaian|asesmen|sumatif|formatif|ujian|uts|uas|pts|pas|pat|sts|sas|remedial|pengayaan|libur|cadangan|review|murojaah|muraja'?ah)\b");
bool _jumlah(String t) => _re(r'^(jumlah|total|sub ?total)\b').hasMatch(t) || _re(r'^(jumlah|total)$').hasMatch(t.replaceAll(' ', ''));
final _babKepala = _re(r'^(bab|unit|bagian|tema|modul|chapter|elemen|الباب|باب)\b');

typedef Kolom = ({int k, String judul, String contoh});
typedef _Lanjut = ({List<List<Sel?>> isi, String smt});

/// Satu bagian berkas yang bisa dipilih guru: tabel, atau daftar bernomor.
class Bagian {
  Bagian(this.id, {this.nama = '', this.daftar = false});
  final String id;
  String nama, lembar = '', smt = '';
  final bool daftar;
  // tabel
  bool lunak = false, tebak = false, kenal = false, duga = false;
  List<String> judul = const [];
  List<Kolom> kolom = const [];
  Map<String, int> peta = const {};
  List<List<Sel?>> isi = const [], _kepala = const [], _atas = const [];
  final _lanjut = <_Lanjut>[];
  KelasBerkas? kelas;
  // daftar
  List<_Simpul> _pucuk = const [];
  List<({int d, int n, String contoh})> tingkat = const [];
  int awal = 1;
  bool polosan = false;
  int get jumlah => _pucuk.length;
}

Bagian _bacaTabel(Blok b, int no, String smt, KelasBerkas? kelas) {
  final kj = _cariJudul(b.baris), lebar = b.baris.map((r) => r.length).reduce(max), b0 = b.baris.first;
  // judul kolomnya ada tetapi tidak dikenal: namanya tetap ditawarkan, guru yang memilih kolomnya
  final duga = kj == null && b.baris.length > 2 && b0.length > 1 && _unik(b0).length == b0.length && b0.every((s) => bersih(s!.t).length < 40 && _ru(r'\p{L}{2}').hasMatch(s.t));
  final judul = duga
      ? [for (final s in b0) _datar(s!.t)]
      : kj != null
          ? [
              for (final x in kj.judul)
                () {
                  final k = kenaliJudul(x.akhir).firstOrNull, g = kenaliJudul(x.t).firstOrNull;
                  return k != null && (g == null || k.$2 >= g.$2) ? x.akhir : x.t;
                }(),
            ]
          : List.filled(lebar, '');
  String jd(int k) => k < judul.length ? judul[k] : '';
  // kolom yang sebenarnya satu (digabung ke samping dari judul sampai isi) atau kosong tidak ditawarkan
  final isi = b.baris.sublist(kj != null ? kj.z + 1 : duga ? 1 : 0), kolom = <Kolom>[];
  for (var k = 0; k < lebar; k++) {
    final ada = [for (final r in isi) if (_isi(_di(r, k))) _di(r, k)!], kembar = k > 0 && isi.isNotEmpty && isi.every((r) => identical(_di(r, k), _di(r, k - 1))) && jd(k) == jd(k - 1);
    if (kembar || (ada.isEmpty && jd(k).isEmpty)) continue;
    final c = ada.where((s) => bersih(s.t).length > 2).firstOrNull ?? ada.firstOrNull;
    kolom.add((k: k, judul: jd(k), contoh: c == null ? '' : _potong(bersih(c.t.replaceAllMapped(RegExp(r'(^|\n)\s*[-–•▪●*]\s*'), (m) => m[1]!).replaceAll('\n', ', ')), 60)));
  }
  final peta = {for (final e in petaKolom([for (final c in kolom) c.judul]).entries) e.key: kolom[e.value].k};
  // kolom "Pertemuan" berisi urutan (1, 2, 3) atau jumlah (2, 2, 4)?
  if (peta['temu'] case final k? when !RegExp(r' ke$').hasMatch(_polos(jd(k)))) {
    final v = <Nomor>[];
    for (final (i, r) in isi.indexed) {
      final s = _di(r, k);
      if (s == null || (i > 0 && identical(s, _di(isi[i - 1], k)))) continue;
      final n = uraiNomor(s.t);
      if (n != null) v.add(n);
    }
    if (v.length > 1 && v.indexed.any((e) => e.$1 > 0 && e.$2.a <= v[e.$1 - 1].a)) {
      peta.putIfAbsent('waktu', () => k);
      peta.remove('temu');
    }
  }
  if (peta['waktu'] case final k?) {
    final v = <Sel>{for (final r in isi) if (_isi(_di(r, k))) _di(r, k)!};
    if (v.isNotEmpty && v.where((s) => uraiWaktu(s.t, jd(k)) != null).length < v.length * .3) peta.remove('waktu');
  }
  if (kj == null && !peta.containsKey('materi')) {
    final teks = [for (final c in kolom) if (isi.where((r) => _di(r, c.k) != null && _ru(r'\p{L}{3}').hasMatch(_di(r, c.k)!.t)).length > isi.length * .5) c];
    if (teks.length == 1) peta['materi'] = teks[0].k;
  }
  return Bagian('t$no', nama: b.nama)
    ..lunak = b.lunak
    ..tebak = b.tebak
    ..kenal = kj != null
    ..judul = judul
    ..kolom = kolom
    ..peta = peta
    ..isi = isi
    .._kepala = kj != null ? b.baris.sublist(kj.i, kj.z + 1) : duga ? [b0] : const []
    ..duga = duga
    .._atas = kj != null ? b.baris.sublist(0, kj.i) : const []
    ..smt = smt
    ..kelas = kelas;
}

typedef Lompat = ({String t, String sebab});

class _Mentah {
  _Mentah({required this.bab, required this.teks, required this.tujuan, required this.waktu, required this.temu, this.pekan, this.smt = '', this.rincian});
  String bab, teks, smt;
  final List<String> tujuan;
  final List<Waktu> waktu;
  final List<Nomor> temu;
  Nomor? pekan;
  String? pekanTeks, waktuTeks;
  final List<String>? rincian;
  final tanda = <String>{};
  List<_Mentah>? bagi;
  int kunci = 0;
  Sel? sel, selTj, selW, selTm, selPk, selBab;
}

List<_Mentah> _butirTabel(Bagian T, Map<String, int> P, List<List<Sel?>> isi, String smt0, List<Lompat> lompat) {
  final out = <_Mentah>[], kecil = _ru(r'^\p{Ll}');
  Sel? sel(List<Sel?> r, String f) => _di(r, P[f]);
  String tx(Sel? s) => _datar(s?.t);
  final judulWaktu = P['waktu'] == null || P['waktu']! >= T.judul.length ? '' : T.judul[P['waktu']!];
  List<String> isiTj(Sel s) {
    final x = uraiSel(s.t);
    return [if (x.kepala.isNotEmpty) x.kepala, ...x.isi];
  }

  // kalimat yang terpotong halaman PDF disambung, bukan dianggap tujuan baru
  void sambungTujuan(_Mentah o, List<String> x) {
    if (T.lunak && o.tujuan.isNotEmpty && x.isNotEmpty && kecil.hasMatch(x[0])) {
      o.tujuan.last += ' ${x.removeAt(0)}';
      o.tanda.add('potong');
    }
    o.tujuan.addAll(x);
  }

  var bab = '', smt = smt0, babKepala = false;
  _Mentah? akhir;
  for (final r in isi) {
    final u = _unik(r);
    if (u.isEmpty) continue;
    if (T._kepala.any((k) => _mirip(k, r))) continue; // judul yang diulang di halaman berikutnya
    final semua = [for (final s in u) tx(s)];
    if (u.length > 2 && semua.indexed.every((e) => RegExp('^\\(?${e.$1 + 1}\\)?\$').hasMatch(e.$2))) continue; // baris nomor kolom (1) (2) (3)
    final m = sel(r, 'materi'), mt = tx(m), s1 = semua[0], tunggal = u.length == 1, lebarPenuh = tunggal && r.where((s) => identical(s, u[0])).length > 1, sendiri = tunggal && !identical(u[0], m);
    final hanyaMateri = tunggal && identical(u[0], m) && !lebarPenuh;
    if (lebarPenuh || sendiri || (tunggal && _babKepala.hasMatch(mt))) {
      final sm = semesterDari(s1);
      if (sm.isNotEmpty) {
        smt = sm;
        akhir = null;
        bab = '';
        if (s1.length < 40) continue;
      }
      if (_jumlah(s1)) {
        lompat.add((t: s1, sebab: 'jumlah'));
        continue;
      }
      if (sendiri && !lebarPenuh && identical(u[0], sel(r, 'tujuan')) && akhir != null) {
        sambungTujuan(akhir, isiTj(u[0]));
        continue;
      }
      if (sm.isEmpty && s1.length <= 120 && !(sendiri && !lebarPenuh && P['bab'] == null && RegExp(r'^\d+$').hasMatch(s1))) {
        bab = s1;
        babKepala = true;
        akhir = null;
      }
      continue;
    }
    if (semua.any(_jumlah) && (_jumlah(mt) || mt.isEmpty || identical(m, u.where((s) => _jumlah(tx(s))).firstOrNull))) {
      lompat.add((t: _potong(semua.join(' '), 120), sebab: 'jumlah'));
      continue;
    }
    final sSmt = tx(sel(r, 'smt'));
    if (sSmt.isNotEmpty) {
      final x = semesterDari('semester $sSmt');
      if (x.isNotEmpty) smt = x;
    }
    final sb = sel(r, 'bab'), sbT = tx(sb), sama = akhir != null && m != null && identical(m, akhir.sel);
    var babBaru = false;
    if (sbT.isNotEmpty && (akhir == null || !identical(sb, akhir.selBab))) {
      babBaru = _polos(sbT) != _polos(bab);
      bab = _gabungIsi(uraiSel(sb!.t));
      babKepala = false;
    }
    final tj = sel(r, 'tujuan'), w = sel(r, 'waktu'), pk = sel(r, 'pekan'), tm = sel(r, 'temu'), nomor = tx(sel(r, 'no'));
    // lanjutan materi yang sama: sel materinya digabung ke bawah, atau barisnya terpotong halaman
    final potong = T.lunak && akhir != null && mt.isNotEmpty && P['no'] != null && nomor.isEmpty && !babBaru && (kecil.hasMatch(mt) || _unik([w, pk, tm]).isEmpty);
    if (akhir != null && (sama || potong || (mt.isEmpty && !babBaru && nomor.isEmpty))) {
      if (potong) {
        akhir.teks += '${_butir.hasMatch(m!.t) ? '\n' : ' '}${m.t}';
        akhir.tanda.add('potong');
      }
      if (tj != null && !identical(tj, akhir.selTj) && tx(tj).isNotEmpty) {
        sambungTujuan(akhir, isiTj(tj));
        akhir.selTj = tj;
      }
      if (w != null && !identical(w, akhir.selW) && tx(w).isNotEmpty) {
        final x = uraiWaktu(w.t, judulWaktu);
        if (x != null) akhir.waktu.add(x);
        akhir.selW = w;
      }
      if (tm != null && !identical(tm, akhir.selTm) && tx(tm).isNotEmpty) {
        final x = uraiNomor(tm.t);
        if (x != null) akhir.temu.add(x);
        akhir.selTm = tm;
      }
      if (pk != null && !identical(pk, akhir.selPk) && tx(pk).isNotEmpty) {
        final x = uraiNomor(pk.t), p = akhir.pekan;
        if (x != null && p != null) akhir.pekan = (a: p.a, b: max(p.b, x.b));
        akhir.selPk = pk;
      }
      continue;
    }
    if (mt.isEmpty && tx(tj).isEmpty) {
      lompat.add((t: _potong(semua.join(' '), 160), sebab: 'tanpa materi'));
      continue;
    }
    final o = _Mentah(bab: bab, teks: m?.t ?? '', tujuan: tx(tj).isEmpty ? [] : isiTj(tj!), waktu: [], temu: [], pekan: pk == null ? null : uraiNomor(pk.t), smt: smt)
      ..sel = m
      ..selTj = tj
      ..selW = w
      ..selTm = tm
      ..selPk = pk
      ..selBab = sb;
    if (tx(pk).isNotEmpty && o.pekan == null) o.pekanTeks = tx(pk);
    if (w != null && tx(w).isNotEmpty) {
      final lalu = out.where((x) => identical(x.selW, w)).firstOrNull;
      if (lalu != null) {
        o.bagi = (lalu.bagi ??= [lalu])..add(o);
      } else {
        final x = uraiWaktu(w.t, judulWaktu);
        x == null ? o.waktuTeks = tx(w) : o.waktu.add(x);
      }
    }
    if (tx(tm).isNotEmpty) {
      final x = uraiNomor(tm!.t);
      if (x != null) o.temu.add(x);
    }
    if (tx(tj).isNotEmpty && out.isNotEmpty && identical(out.last.selTj, tj)) o.tanda.add('tujuanSama');
    if (hanyaMateri && !babKepala && kenaliJudul(mt).isNotEmpty) continue;
    out.add(o);
    akhir = o;
  }
  return out;
}

// ---------- daftar tanpa tabel ----------
final _luar = _re(r'^(identitas|kompetensi inti|kompetensi dasar|capaian|tujuan|metode|model|strategi|media|alat|sumber|penilaian|asesmen|evaluasi|langkah|kegiatan|alokasi waktu|daftar pustaka|referensi|pengesahan|mengetahui|profil|latar belakang|pendahuluan|kata pengantar|penutup|visi|misi|catatan|target)\b');
final _dalam = _re(r'^(daftar |rincian |uraian |ruang lingkup |cakupan |sebaran )?(materi|pokok bahasan|silabus|topik)( (pokok|pembelajaran|pelajaran|ajar|esensial|semester.*|satu semester))*\s*:?$');
final _meta = _re(r'^(satuan pendidikan|nama( sekolah| guru| pondok)?|sekolah|madrasah|pondok|mata pelajaran|mapel|kelas( ?\/ ?semester)?|semester|fase|tahun( pelajaran| ajaran)?|guru( mapel| pengampu)?|penyusun|pengampu|kurikulum|hari|tanggal|kitab( rujukan)?)\s*[:=]');
final _label = [
  ('tujuan', _re(r'^(tujuan( pembelajaran)?|tp|indikator|target)\s*[:=]\s*(.+)$')),
  ('waktu', _re(r'^(alokasi( waktu)?|waktu|jp|jumlah pertemuan|pertemuan)\s*[:=]\s*(.+)$')),
  ('pekan', _re(r'^(pekan|minggu)(\s*ke)?\s*[:=]\s*(.+)$')),
];
final _penanda = [
  ('bab', _re(r'^((?:bab|unit|bagian|tema|modul|chapter|pelajaran|الباب|باب)\s+(?:ke-?\s*)?(?:[ivxl]+|\d{1,2}|[A-Z]))\b[\s.:)–—-]*(.*)$')),
  ('temu', _re(r'^(?:pertemuan|pert\.?)\s*(?:ke)?[\s.-]*(\d{1,2}(?:\s*(?:-|–|s\/d|sd|dan|&|,)\s*\d{1,2})?)\s*[:.)–—-]*\s*(.*)$')),
  ('pekan', _re(r'^(?:pekan|minggu|week)\s*(?:ke)?[\s.-]*(\d{1,2}(?:\s*(?:-|–|s\/d|sd|dan|&|,)\s*\d{1,2})?)\s*[:.)–—-]*\s*(.*)$')),
  ('des', RegExp(r'^(\d{1,2}(?:\.\d{1,2})+)\.?\s+(.*)$')),
  ('num', RegExp(r'^(\d{1,3})\.\s*(?=\D)(.*)$')),
  ('ro', RegExp(r'^([IVX]{1,5})[.)]\s+(.*)$')),
  ('AZ', RegExp(r'^([A-Z])[.)]\s+(.*)$')),
  ('az', RegExp(r'^([a-z])\.\s+(.*)$')),
  ('num)', RegExp(r'^(\d{1,3})\)\s*(.*)$')),
  ('az)', RegExp(r'^([a-z])\)\s*(.*)$')),
  ('(n)', RegExp(r'^\((\d{1,3})\)\s*(.*)$')),
  ('(a)', RegExp(r'^\(([a-z])\)\s*(.*)$')),
  ('•', RegExp(r'^([-–—•▪●○◦*➢➤✓✔])\s+(.*)$')),
];

class _Simpul {
  _Simpul(this.jenis, this.t, {this.smt = '', List<Nomor>? temu, this.pekan}) : temu = temu ?? [];
  final String jenis, smt;
  String t;
  final anak = <_Simpul>[];
  final tujuan = <String>[];
  final waktu = <Waktu>[];
  final List<Nomor> temu;
  Nomor? pekan;
}

Bagian _bacaDaftar(List<Blok> blok, List<Lompat> lompat) {
  final akar = _Simpul('', ''), tumpuk = [akar], biasa = <({String t, String smt})>[], judulH = RegExp(r'^h\d$');
  var smt = '', hurufLalu = '';
  _Simpul? tunggu;
  _Simpul pasang(_Simpul n) {
    final jenis = n.jenis;
    var i = tumpuk.indexWhere((x) => x.jenis == jenis);
    if (jenis == 'bab' || jenis == 'h1') i = 1;
    if (i > 0) {
      if (tumpuk.length > i) tumpuk.length = i;
    } else if (judulH.hasMatch(jenis)) {
      while (tumpuk.length > 1 && !(judulH.hasMatch(tumpuk.last.jenis) && tumpuk.last.jenis.compareTo(jenis) < 0) && tumpuk.last.jenis != 'bab') {
        tumpuk.removeLast();
      }
    }
    tumpuk.last.anak.add(n);
    tumpuk.add(n);
    return n;
  }

  void satu(BarisTeks x) {
    final t = bersih(x.t), tp = x.tp;
    if (t.isEmpty || _meta.hasMatch(t)) return;
    final sm = semesterDari(t);
    if (sm.isNotEmpty && t.length < 60) {
      smt = sm;
      tumpuk.length = 1;
      return;
    }
    if (!identical(tumpuk.last, akar)) {
      for (final (f, re) in _label) {
        final m = re.firstMatch(t);
        if (m == null) continue;
        final n = tumpuk.last;
        if (f == 'tujuan') {
          n.tujuan.add(m[3]!);
        } else if (f == 'waktu') {
          final w = uraiWaktu(m[3], m[1]!);
          if (w != null) n.waktu.add(w);
        } else {
          n.pekan = uraiNomor(m[3]);
        }
        return;
      }
    }
    var jenis = '', isi = t, sambung = false;
    List<Nomor>? temu;
    Nomor? pekan;
    for (final (k, re) in _penanda) {
      final m = re.firstMatch(t);
      if (m == null) continue;
      isi = m[2]!;
      jenis = k;
      if (k == 'bab') {
        sambung = isi.isEmpty;
        isi = bersih('${m[1]} $isi');
      } else if (k == 'temu' || k == 'pekan') {
        final r = uraiNomor(m[1]);
        k == 'temu' ? temu = [if (r != null) r] : pekan = r;
        sambung = isi.isEmpty;
      } else if (k == 'ro' && RegExp(r'^[IVX]$').hasMatch(m[1]!) && hurufLalu.isNotEmpty && m[1]!.codeUnitAt(0) == hurufLalu.codeUnitAt(0) + 1) {
        hurufLalu = m[1]!;
        jenis = 'AZ'; // C, D: huruf, bukan angka Romawi
      } else if (k == 'AZ') {
        hurufLalu = m[1]!;
      } else if (k == 'ro') {
        hurufLalu = '';
      }
      break;
    }
    if (jenis == 'des') jenis = 'des${RegExp(r'^[\d.]+').stringMatch(t)!.replaceFirst(RegExp(r'\.$'), '').split('.').length}';
    if (jenis.isEmpty && judulH.hasMatch(tp)) jenis = tp;
    if (jenis.isEmpty && (tp == 'ol' || tp == 'ul')) jenis = '$tp${x.lv}';
    if (jenis.isEmpty) {
      if (tunggu != null) {
        tunggu!.t = bersih('${tunggu!.t} $t');
        tunggu = null;
      } else if (t.length <= 160) {
        biasa.add((t: t, smt: smt));
      } else {
        lompat.add((t: _potong(t, 160), sebab: 'paragraf'));
      }
      return;
    }
    if (isi.isEmpty && !sambung) return;
    final n = pasang(_Simpul(jenis, isi, smt: smt, temu: temu, pekan: pekan));
    tunggu = sambung ? n : null;
  }

  for (final b in blok) {
    b.teks?.forEach(satu);
  }
  var pucuk = akar.anak;
  List<_Simpul> cari(List<_Simpul> l) => [for (final n in l) ...(_dalam.hasMatch(n.t) && n.anak.isNotEmpty ? [n] : cari(n.anak))];
  final dalam = cari(pucuk);
  if (dalam.isNotEmpty) {
    pucuk = [for (final n in dalam) ...n.anak];
  } else {
    for (final n in pucuk) {
      if (_luar.hasMatch(n.t)) lompat.add((t: '${n.t}${n.anak.isEmpty ? '' : ' (${n.anak.length} isi)'}', sebab: 'bukan materi'));
    }
    pucuk = [for (final n in pucuk) if (!_luar.hasMatch(n.t)) n];
  }
  var polosan = false;
  bool jd(String t) => (_re(r'^(materi|silabus|program|rencana|daftar)\b').hasMatch(t) && (kelasDari(t) != null || semesterDari(t).isNotEmpty)) || _re(r'^(assalamu|wassalam|bismillah|mengetahui|dengan hormat|metro,)').hasMatch(t);
  if (pucuk.isEmpty && biasa.length >= 3) {
    polosan = true;
    for (final b in biasa) {
      if (jd(b.t)) lompat.add((t: b.t, sebab: 'bukan daftar'));
    }
    pucuk = [for (final b in biasa) if (!(_dalam.hasMatch(b.t) || _luar.hasMatch(b.t) || jd(b.t))) _Simpul('p', b.t, smt: b.smt)];
  } else {
    for (final b in biasa) {
      lompat.add((t: b.t, sebab: 'bukan daftar'));
    }
  }
  final tingkat = <({int d, int n, String contoh})>[];
  void hitung(List<_Simpul> l, int d) {
    for (final n in l) {
      if (tingkat.length <= d) tingkat.add((d: d + 1, n: 0, contoh: n.t));
      tingkat[d] = (d: d + 1, n: tingkat[d].n + 1, contoh: tingkat[d].contoh);
      hitung(n.anak, d + 1);
    }
  }

  hitung(pucuk, 0);
  return Bagian('d', daftar: true)
    .._pucuk = pucuk
    ..tingkat = tingkat
    ..awal = tingkat.length > 1 && (pucuk.where((n) => n.anak.isNotEmpty).length * 2 >= pucuk.length || pucuk.any((n) => n.jenis == 'bab')) ? 2 : 1
    ..polosan = polosan;
}

List<_Mentah> _butirDaftar(Bagian D, int tk) {
  final out = <_Mentah>[];
  List<String> turun(_Simpul n) => [for (final a in n.anak) ...[a.t, ...turun(a)]];
  List<T> kumpul<T>(_Simpul n, List<T> Function(_Simpul) f) => [...f(n), for (final a in n.anak) ...kumpul(a, f)];
  void jalan(List<_Simpul> l, int d, String bab) {
    for (final n in l) {
      if (d < tk && n.anak.isNotEmpty) {
        jalan(n.anak, d + 1, n.t);
        continue;
      }
      out.add(_Mentah(bab: bab, teks: n.t, rincian: turun(n), tujuan: kumpul(n, (x) => x.tujuan), waktu: kumpul(n, (x) => x.waktu), temu: n.temu, pekan: n.pekan, smt: n.smt)..tanda.addAll([if (D.polosan) 'polos']));
    }
  }

  jalan(D._pucuk, 1, '');
  return out;
}

// ---------- pintu utama ----------
/// Isi berkas yang sudah dikenali, belum menjadi materi: hanya bagian-bagian yang bisa dipilih. [jenis] = tabel, daftar, atau kosong.
class IsiSilabus {
  IsiSilabus(this.jenis, this.bagian, this.lompat, this.kelas, this.smt, this.mapel);
  final String jenis, smt, mapel;
  final List<Bagian> bagian;
  final List<Lompat> lompat;
  final KelasBerkas? kelas;
}

IsiSilabus bacaBlok(List<Blok> blok0) {
  final lompat = <Lompat>[], T = <Bagian>[];
  KelasBerkas? kls;
  var smt = '', judulAtas = '', mapel = '';
  void cariMapel(String t) {
    final m = _re(r'\b(?:mata pelajaran|mapel)\b\s*[:=]?\s*([^\n|]{3,40})').firstMatch(t);
    if (m != null && mapel.isEmpty) mapel = bersih(m[1]!.replaceFirst(RegExp(r'^[:=\s]+'), ''));
  }

  void keterangan(String t) {
    cariMapel(t);
    final s = semesterDari(t), k = kelasDari(t);
    if (s.isNotEmpty) smt = s;
    if (k != null) kls = k;
  }

  // tabel yang isinya hanya satu kolom sebenarnya tulisan biasa
  final blok = [
    for (final b in blok0)
      () {
        if (b.teks != null) return b;
        final pakai = {for (final r in b.baris) for (final (k, s) in r.indexed) if (_isi(s)) k};
        return pakai.length == 1 ? Blok.teks([for (final r in b.baris) for (final s in _unik(r).take(1)) for (final t in s.t.split('\n')) (t: t, lv: 0, tp: '')]) : b;
      }(),
  ];
  String gabung(List<Sel?> r) => [for (final s in _unik(r)) _datar(s.t)].join(' ');
  for (final (i, b) in blok.indexed) {
    if (b.teks != null) {
      for (final x in b.teks!) {
        final t = bersih(x.t);
        if (t.isEmpty) continue;
        keterangan(t);
        if (t.length < 80) judulAtas = t;
      }
      continue;
    }
    if (b.baris.isEmpty) continue;
    final nm = b.nama, sn = semesterDari(nm), x = _bacaTabel(b, i, sn.isNotEmpty ? sn : smt, kelasDari(nm) ?? kelasDari('kelas $nm') ?? kls);
    for (final r in x._atas) {
      final t = gabung(r), s = semesterDari(t), k = kelasDari(t);
      if (s.isNotEmpty) x.smt = s;
      if (k != null) x.kelas = k;
    }
    if (!x.kenal) b.baris.map(gabung).forEach(keterangan);
    x.lembar = nm;
    final a = T.lastOrNull;
    String tanda(Bagian y) => y.judul.map(_polos).join('|');
    // sambungan tabel sebelumnya (halaman baru): judul sama, atau tanpa judul dengan jumlah kolom sama
    if (a != null && a.kenal && nm.isEmpty && a.lembar.isEmpty && a.kelas == x.kelas && (x.kenal ? tanda(x) == tanda(a) : x.judul.length == a.judul.length)) {
      a._lanjut.add((isi: x.isi, smt: x.smt.isNotEmpty ? x.smt : a.smt));
      continue;
    }
    x.nama = nm.isNotEmpty ? nm : judulAtas.isNotEmpty && (semesterDari(judulAtas).isNotEmpty || kelasDari(judulAtas) != null) ? judulAtas : '';
    T.add(x);
  }
  IsiSilabus hasil(String jenis, List<Bagian> l, [List<Lompat>? lp]) => IsiSilabus(jenis, l, lp ?? lompat, kls, smt, mapel);
  final kenal = [for (final t in T) if (t.kenal) t];
  if (kenal.isEmpty) {
    final D = _bacaDaftar(blok, lompat), kasar = [for (final t in T) if (t.isi.length >= 2 && t.kolom.length >= 2 && t.isi.any((r) => _unik(r).any((s) => _ru(r'\p{L}{4}').hasMatch(s.t)))) t];
    if (D.jumlah >= 2 && !(kasar.isNotEmpty && D.polosan)) return hasil('daftar', [D]);
    if (kasar.isNotEmpty) return hasil('tabel', kasar, []);
    if (D.jumlah > 0 && !(D.polosan && D.jumlah < 2)) return hasil('daftar', [D]);
    return hasil('kosong', []);
  }
  return IsiSilabus('tabel', kenal, lompat, kenal[0].kelas ?? kls, smt.isNotEmpty ? smt : kenal[0].smt, mapel);
}

/// Bagian yang dipilih lebih dulu: yang kelasnya cocok; bila tidak ada keterangan kelas, tabel dengan judul kolom yang sama.
List<String> pilihAwal(IsiSilabus hasil, String kelas) {
  final n = int.tryParse(RegExp(r'^\d+').stringMatch(kelas) ?? ''), h = kelas.replaceAll(RegExp(r'\d'), ''), B = hasil.bagian;
  if (B.length < 2) return [for (final b in B) b.id];
  final cocok = [for (final b in B) if (b.kelas != null && b.kelas!.n == n && (b.kelas!.h.isEmpty || h.isEmpty || b.kelas!.h == h)) b.id];
  if (cocok.isNotEmpty) return cocok;
  var besar = B[0];
  for (final b in B) {
    if (b.isi.length > besar.isi.length) besar = b;
  }
  String tanda(Bagian b) => b.judul.map(_polos).join('|');
  return {for (final b in B) if (b.lembar.isEmpty && b.kelas == null && tanda(b) == tanda(besar)) b.id, besar.id}.toList();
}

/// Jawaban guru di layar Periksa isinya. [jpPer]: 0 = belum dijawab, -1 = lewati. [smt]: ganjil, genap, atau semua.
class OpsiSilabus {
  OpsiSilabus({this.pakai, Map<String, Map<String, int>>? peta, this.jpPer = 0, this.otomatis = false, this.smt = '', this.pecah = false, Set<int>? pecahBaris, this.tingkat = 0, this.jumlahPekan = 30})
      : peta = peta ?? {},
        pecahBaris = pecahBaris ?? {};
  List<String>? pakai;
  final Map<String, Map<String, int>> peta;
  int jpPer, tingkat, jumlahPekan;
  bool otomatis, pecah;
  String smt;
  Set<int> pecahBaris;
  Map<String, int> petaDari(Bagian b) => peta[b.id] ?? b.peta;
}

/// Satu materi hasil bacaan, sebelum diperbaiki guru. [pekan] 0 = otomatis; [pasti] = false bila jumlah pertemuannya menunggu jawaban JP.
class ButirBaca {
  ButirBaca(this.kunci, {this.bab = '', this.materi = '', this.tujuan = '', this.jp = 1, this.pekan = 0, this.asli = '', this.pasti = true, this.rincian = const [], this.pekanAsli = '', this.induk, this.pecahan = 0, Set<String>? tanda}) : tanda = tanda ?? {};
  final String kunci;
  String bab, materi, tujuan;
  int jp, pekan;
  final String asli, pekanAsli;
  final bool pasti;
  final List<String> rincian;
  final int? induk;
  final int pecahan;
  Set<String> tanda;
  ButirBaca salin({String? bab, String? materi, String? tujuan, int? jp, int? pekan, Set<String>? tanda}) =>
      ButirBaca(kunci, bab: bab ?? this.bab, materi: materi ?? this.materi, tujuan: tujuan ?? this.tujuan, jp: jp ?? this.jp, pekan: pekan ?? this.pekan, asli: asli, pasti: pasti, rincian: rincian, pekanAsli: pekanAsli, induk: induk, pecahan: pecahan, tanda: tanda ?? {...this.tanda});
}

typedef SusunanSilabus = ({List<ButirBaca> butir, List<Lompat> lompat, bool dua, int ganjil, int genap, String smtBerkas, int pekanAda, bool pekanBisa, bool pekanDipakai, bool tanyaJp, String satuan, String contohWaktu, int nPecah, List<String> waktu});

/// Perkiraan JP tiap pertemuan, sama dengan saranJp di src/silabus_baca.js: yang tertulis di berkas ("3 x (2 x 40 menit)"),
/// lalu [lama] satu pertemuan di jadwal (menit) dibagi lama 1 JP (40 bila tidak ditulis). null = guru ditanya.
({int jp, bool kira, int lama, int satu})? saranJp(SusunanSilabus s, int? lama) {
  if (s.satuan != 'jp' || s.waktu.isEmpty) return null;
  final tulis = <int>{}, menit = <int>{};
  for (final t in s.waktu) {
    final x = _angka(t).toLowerCase().replaceAll('×', 'x');
    final p = RegExp(r'(\d{1,2})\s*x\s*\(?\s*(\d{1,2})\s*(?:x|jp|jam)').firstMatch(x);
    if (p != null && int.parse(p[2]!) > 0) tulis.add(int.parse(p[2]!));
    final m = p == null && !RegExp(r'\d{1,2}\s*x\s*\d{2,3}').hasMatch(x) ? null : RegExp(r"x\s*(\d{2,3})\s*(?:menit|mnt|min|'|’|\)|$)").firstMatch(x), n = m == null ? 0 : int.parse(m[1]!);
    if (n >= 25 && n <= 60) menit.add(n);
  }
  final satu = menit.length == 1 ? menit.first : 40;
  if (tulis.length == 1 && tulis.first <= 6) return (jp: tulis.first, kira: false, lama: lama ?? 0, satu: satu);
  return lama == null || lama < 25 ? null : (jp: (lama ~/ satu).clamp(1, 6), kira: true, lama: lama, satu: satu);
}

SusunanSilabus susunMateriBerkas(IsiSilabus hasil, OpsiSilabus opsi) {
  final lompat = [...hasil.lompat], mentah = <_Mentah>[];
  for (final b in hasil.bagian) {
    if (opsi.pakai != null && !opsi.pakai!.contains(b.id)) continue;
    if (b.daftar) {
      mentah.addAll(_butirDaftar(b, opsi.tingkat > 0 ? opsi.tingkat : b.awal));
      continue;
    }
    final peta = opsi.petaDari(b);
    if (!peta.containsKey('materi')) continue;
    if ({b.smt, for (final x in b._lanjut) x.smt}.length > 1) {
      mentah.addAll(_butirTabel(b, peta, b.isi, b.smt, lompat));
      for (final x in b._lanjut) {
        mentah.addAll(_butirTabel(b, peta, x.isi, x.smt, lompat));
      }
      continue;
    }
    final o = _butirTabel(b, peta, [...b.isi, for (final x in b._lanjut) ...x.isi], b.smt, lompat);
    if (b.duga) lompat.add((t: b.judul.join(' '), sebab: 'judul kolom'));
    for (final x in o) {
      if (b.tebak) x.tanda.add('tebak');
      if (b.lunak && RegExp('[\u0600-\u06ff]').hasMatch(x.bab + x.teks + x.tujuan.join(','))) x.tanda.add('arabPdf');
    }
    mentah.addAll(o);
  }
  final smtAda = {for (final m in mentah) if (m.smt.isNotEmpty) m.smt}, dua = smtAda.length > 1;
  for (final (i, m) in mentah.indexed) {
    m.kunci = i;
  }
  final L = dua && opsi.smt.isNotEmpty && opsi.smt != 'semua' ? [for (final m in mentah) if (m.smt.isEmpty || m.smt == opsi.smt) m] : mentah;
  // pekan di berkas hanya dipakai bila urut dan masih di dalam semester
  final pk = [for (final m in L) if (m.pekan != null) m.pekan!], urut = pk.indexed.every((e) => e.$1 == 0 || e.$2.a >= pk[e.$1 - 1].a);
  final bisa = pk.isNotEmpty && urut && pk.every((p) => p.a <= opsi.jumlahPekan) && (pk.length < 2 || pk.last.a > pk.first.a), pakaiPekan = bisa && !opsi.otomatis;
  final waktu = [for (final m in L) ...m.waktu], satuan = {for (final w in waktu) w.s}, per = opsi.jpPer;
  var nPecah = 0;
  final butir = <ButirBaca>[];
  int bagian(int jp, int k, int i) => max(1, jp ~/ k + (i < jp % k ? 1 : 0));
  String rentang(Nomor x) => x.a == x.b ? '${x.a}' : '${x.a}–${x.b}';
  for (final m in L) {
    final u = m.rincian != null ? (kepala: '', isi: [m.teks]) : uraiSel(m.teks), banyak = u.isi.length > 1, tanda = {...m.tanda};
    if (banyak) nPecah++;
    var jp = 1, asli = m.waktu.map((w) => w.t).join(' + '), pasti = true;
    if (m.bagi != null) {
      final w0 = m.bagi![0].waktu.firstOrNull;
      if (w0 != null) {
        final tot = _keTemu([w0], per), k = m.bagi!.length;
        jp = tot > 0 ? bagian(tot, k, m.bagi!.indexOf(m)) : 1;
        asli = '${w0.t} untuk $k materi';
        tanda.add('waktuBersama');
        if (tot == 0) pasti = false;
      }
    } else if (m.waktu.isNotEmpty) {
      final n = _keTemu(m.waktu, per);
      n > 0 ? jp = n : pasti = false;
      if (m.waktu.any((w) => w.s == 'pekan')) tanda.add('waktuPekan');
    } else if (m.temu.isNotEmpty) {
      jp = m.temu.fold(0, (a, x) => a + x.b - x.a + 1);
      asli = 'pertemuan ke ${m.temu.map(rentang).join(', ')}';
    }
    if (m.waktuTeks != null) {
      tanda.add('waktuAsing');
      asli = m.waktuTeks!;
    }
    if (jp > 20) {
      jp = 20;
      tanda.add('jpBesar');
    }
    final bab = _potong(m.bab, 120), pekan = pakaiPekan && m.pekan != null ? m.pekan!.a : 0;
    ButirBaca buat(String kunci, String bab, String materi, int jp, int pekan, Set<String> tanda, {int? induk, int pecahan = 0}) =>
        ButirBaca(kunci, bab: bab, materi: materi, tujuan: _potong(m.tujuan.join('; '), 1200), jp: jp, pekan: pekan, asli: asli, pasti: pasti, rincian: m.rincian ?? const [], pekanAsli: m.pekan != null ? rentang(m.pekan!) : m.pekanTeks ?? '', induk: induk, pecahan: pecahan, tanda: tanda);
    if (banyak && (opsi.pecah || opsi.pecahBaris.contains(m.kunci))) {
      for (final (i, t) in u.isi.indexed) {
        butir.add(buat('${m.kunci}.$i', bab.isNotEmpty ? bab : u.kepala, u.kepala.isNotEmpty && bab.isNotEmpty ? '${u.kepala}: $t' : t, bagian(jp, u.isi.length, i), i > 0 ? 0 : pekan, {...tanda, if (m.waktu.isNotEmpty || m.temu.isNotEmpty) 'waktuBagi'}));
      }
    } else {
      butir.add(buat('${m.kunci}', bab, _gabungIsi(u), jp, pekan, tanda, induk: m.kunci, pecahan: banyak ? u.isi.length : 0));
    }
  }
  final lihat = <String>{};
  for (final b in butir) {
    b.materi = b.materi.replaceFirst(RegExp(r'\s*[:;,]$'), '');
    if (b.materi.isEmpty) {
      b.tanda.add('kosong');
      continue;
    }
    if (b.materi.length > 160) b.tanda.add('panjang');
    if (_ujian.hasMatch(b.materi)) b.tanda.add('ujian');
    if (!lihat.add(_polos('${b.bab} ${b.materi}'))) b.tanda.add('kembar');
    if (b.materi.length < 3 || !_ru(r'\p{L}').hasMatch(b.materi)) b.tanda.add('pendek');
  }
  return (
    butir: butir,
    lompat: lompat,
    dua: dua,
    ganjil: mentah.where((m) => m.smt == 'ganjil').length,
    genap: mentah.where((m) => m.smt == 'genap').length,
    smtBerkas: dua ? '' : smtAda.firstOrNull ?? hasil.smt,
    pekanAda: pk.length,
    pekanBisa: bisa,
    pekanDipakai: pakaiPekan,
    tanyaJp: satuan.contains('jp') || satuan.contains('angka'),
    satuan: satuan.contains('jp') ? 'jp' : satuan.contains('angka') ? 'angka' : '',
    contohWaktu: waktu.where((w) => w.s == 'jp' || w.s == 'angka').firstOrNull?.t ?? '',
    nPecah: nPecah,
    waktu: [for (final w in waktu) if (w.s == 'jp' && !satuan.contains('angka')) w.t], // bercampur angka tanpa satuan = ditanyakan
  );
}

/// Jumlah pertemuan; 0 = belum bisa dipastikan (satuannya JP dan guru belum menjawab).
int _keTemu(List<Waktu> l, int per) {
  var n = 0;
  for (final w in l) {
    if (w.s == 'temu') {
      n += w.n;
    } else if (w.s == 'pekan' || per == -1) {
      n += 1;
    } else if (per == 0) {
      return 0;
    } else {
      n += max(1, (w.n / per).ceil());
    }
  }
  return n;
}

const artiTanda = {
  'kosong': 'Materinya kosong di berkas. Isi atau hapus baris ini.',
  'panjang': 'Tulisannya panjang, mungkin bukan judul materi.',
  'pendek': 'Tulisannya sangat pendek, mungkin salah baca.',
  'ujian': 'Sepertinya jadwal ujian atau libur, bukan materi. Hapus bila tidak perlu.',
  'kembar': 'Materi yang sama sudah ada di atas.',
  'potong': 'Barisnya terpotong halaman lalu disambung. Cocokkan dengan berkasnya.',
  'tebak': 'Tabelnya tanpa garis, jadi kolomnya diperkirakan dari jaraknya.',
  'polos': 'Berkas tidak bernomor, jadi tiap baris dianggap satu materi.',
  'waktuBersama': 'Di berkas, waktunya ditulis sekali untuk beberapa materi, lalu dibagi rata.',
  'arabPdf': 'Tulisan Arab dari PDF bisa salah susunan hurufnya. Cocokkan, atau unggah berkas Word-nya.',
  'waktuBagi': 'Pertemuannya dibagi rata dari satu baris yang dipecah.',
  'waktuPekan': 'Waktunya ditulis dalam pekan. Isi sendiri jumlah pertemuannya.',
  'waktuAsing': 'Alokasi waktunya tidak terbaca. Isi sendiri jumlah pertemuannya.',
  'jpBesar': 'Lebih dari 20 pertemuan. Periksa lagi angkanya.',
};
bool tandaPenting(String t) => t != 'tujuanSama' && t != 'polos' && t != 'tebak';
