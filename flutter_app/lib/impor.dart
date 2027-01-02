// Membaca dokumen untuk diimpor: Excel (.xlsx), Word (.docx), CSV, teks, dan pesan pendataan hafalan dari WhatsApp.
// Dibaca di HP ini, tanpa AI dan tanpa dikirim ke mana pun (src/berkas.js, src/baca_hafalan.js, dan pembaca lokal di src/s_ai.js).
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

import 'package:archive/archive.dart';
import 'package:xml/xml.dart';

import 'data.dart';
import 'data_web.dart';
import 'jadwal_inti.dart';
import 'tahfidz.dart' show juzBaris;

typedef Tabel = List<List<String>>;
typedef IsiDokumen = ({String teks, Tabel tabel});
typedef HafalanAwal = ({List<int> selesai, int aktif, int baris, int? awalSemHal, int? totalLapor});
typedef PosisiIqro = ({int jilid, int hal});
typedef TahsinAwal = ({int jilid, int hal, PosisiIqro? awalSem, List<int> lulus});
typedef BarisHafalan = ({String nama, String halaqah, String asrama, HafalanAwal? awal, TahsinAwal? tahsin, List<String> catatan});
typedef BarisJadwal = ({String hari, String mulai, String selesai, String kelas, String mapel, String guru, String asal});

/// Pesan yang layak dibaca orang, bukan galat sistem.
class GagalBaca implements Exception {
  const GagalBaca(this.pesan);
  final String pesan;
  @override
  String toString() => pesan;
}

const maksImpor = 25000000;

// ---------------- berkas ----------------
RegExp _re(String p) => RegExp(p, caseSensitive: false);

Tabel parseCsv(String t) {
  final baris1 = t.split(RegExp(r'\r?\n')).firstWhere((x) => x.trim().isNotEmpty, orElse: () => '');
  final sep = [for (final s in const ['\t', ';', ',']) (s, s.allMatches(baris1).length)].reduce((a, b) => b.$2 > a.$2 ? b : a);
  final d = sep.$2 > 0 ? sep.$1 : '\u0000', rows = <List<String>>[];
  var row = <String>[], cur = StringBuffer(), q = false;
  void kolom() { row.add(cur.toString().trim()); cur = StringBuffer(); }
  for (var i = 0; i < t.length; i++) {
    final c = t[i], lanjut = i + 1 < t.length ? t[i + 1] : '';
    if (q) {
      if (c != '"') {
        cur.write(c);
      } else if (lanjut == '"') {
        cur.write('"');
        i++;
      } else {
        q = false;
      }
    } else if (c == '"' && cur.isEmpty) {
      q = true;
    } else if (c == d) {
      kolom();
    } else if (c == '\n' || c == '\r') {
      if (c == '\r' && lanjut == '\n') i++;
      kolom();
      rows.add(row);
      row = [];
    } else {
      cur.write(c);
    }
  }
  if (cur.isNotEmpty || row.isNotEmpty) { kolom(); rows.add(row); }
  return [for (final r in rows) if (r.any((x) => x.isNotEmpty)) r];
}

String _tsv(Tabel t) => [for (final r in t) [for (final x in r) x.replaceAll(RegExp(r'\s+'), ' ').trim()].join('\t')].join('\n');

Iterable<XmlElement> _semua(XmlNode n, String nama) => n.descendants.whereType<XmlElement>().where((e) => e.name.local == nama);
Iterable<XmlElement> _anak(XmlNode n, String nama) => n.children.whereType<XmlElement>().where((e) => e.name.local == nama);

/// Teks isi berkas zip; dibatasi supaya berkas yang rusak atau sengaja dimampatkan berlebihan tidak menghabiskan memori HP.
XmlDocument? _xmlDari(Archive z, String nama) {
  final f = z.findFile(nama);
  if (f == null) return null;
  if (f.size > 40000000) throw const GagalBaca('Isi berkas terlalu besar. Bagi menjadi beberapa berkas.');
  return XmlDocument.parse(utf8.decode(f.content as List<int>, allowMalformed: true));
}

int _kolomKe(String alamat) => alamat.codeUnits.takeWhile((c) => c >= 65 && c <= 90).fold(0, (a, c) => a * 26 + c - 64) - 1;

IsiDokumen _bacaXlsx(Archive z) {
  final buku = _xmlDari(z, 'xl/workbook.xml'), hub = _xmlDari(z, 'xl/_rels/workbook.xml.rels'), kata = _xmlDari(z, 'xl/sharedStrings.xml');
  if (buku == null || hub == null) throw const GagalBaca('Berkas Excel ini tidak bisa dibaca. Simpan ulang sebagai .xlsx.');
  final alamat = {for (final r in _semua(hub, 'Relationship')) r.getAttribute('Id'): r.getAttribute('Target') ?? ''};
  final bersama = [if (kata != null) for (final s in _semua(kata, 'si')) _semua(s, 't').where((t) => (t.parent as XmlElement).name.local != 'rPh').map((t) => t.innerText).join()];
  Tabel? pertama;
  final teks = StringBuffer();
  for (final s in _semua(buku, 'sheet')) {
    final id = s.attributes.where((a) => a.name.local == 'id').firstOrNull?.value, t = alamat[id] ?? '';
    final lembar = _xmlDari(z, t.startsWith('/') ? t.substring(1) : 'xl/$t');
    if (lembar == null) continue;
    final rows = <List<String>>[];
    for (final r in _semua(lembar, 'row')) {
      final isi = <String>[];
      for (final c in _anak(r, 'c')) {
        final v = _anak(c, 'v').firstOrNull?.innerText ?? '', jenis = c.getAttribute('t'), ke = _kolomKe(c.getAttribute('r') ?? '');
        if (ke > 200) continue;
        while (isi.length < ke) {
          isi.add('');
        }
        isi.add((jenis == 's' ? bersama.elementAtOrNull(int.tryParse(v) ?? -1) ?? '' : jenis == 'inlineStr' ? _semua(c, 't').map((t) => t.innerText).join() : v).trim());
      }
      if (isi.any((x) => x.isNotEmpty)) rows.add(isi);
    }
    if (rows.isEmpty) continue;
    pertama ??= rows;
    teks.write('${_tsv(rows)}\n\n');
  }
  return (teks: '$teks', tabel: _rata(pertama ?? const []));
}

IsiDokumen _bacaDocx(Archive z) {
  final d = _xmlDari(z, 'word/document.xml');
  if (d == null) throw const GagalBaca('Berkas Word ini tidak bisa dibaca. Simpan ulang sebagai .docx.');
  String isi(XmlElement p) => p.descendants.whereType<XmlElement>().map((e) => switch (e.name.local) { 't' => e.innerText, 'tab' when e.parent is XmlElement && (e.parent! as XmlElement).name.local == 'r' => ' ', 'br' => '\n', _ => '' }).join();
  Tabel? pertama;
  final teks = StringBuffer(), badan = _semua(d, 'body').first;
  for (final e in badan.children.whereType<XmlElement>()) {
    if (e.name.local == 'p') teks.writeln(isi(e));
    if (e.name.local != 'tbl') continue;
    final rows = [for (final r in _anak(e, 'tr')) [for (final c in _anak(r, 'tc')) _semua(c, 'p').map(isi).join(' ').trim()]];
    pertama ??= rows;
    teks.write('${_tsv(rows)}\n\n');
  }
  return (teks: '$teks', tabel: _rata(pertama ?? const []));
}

/// Semua baris sama panjang, jadi kolom yang kosong di ujung tetap bisa ditanya.
Tabel _rata(Tabel t) {
  final n = t.fold(0, (a, r) => max(a, r.length));
  return [for (final r in t) [...r, for (var i = r.length; i < n; i++) '']];
}

IsiDokumen dariTeks(String t) => (teks: t, tabel: _rata(parseCsv(t)));

/// [b] = nama dan isi berkas. Dipanggil lewat `compute`, jadi layar tidak berhenti saat berkasnya besar.
IsiDokumen bacaDokumen((String, Uint8List) b) {
  final (nama, isi) = b;
  final ext = nama.split('.').last.toLowerCase();
  if (isi.length > maksImpor) throw const GagalBaca('Berkas terlalu besar (paling besar 25 MB).');
  if (const ['csv', 'txt', 'tsv'].contains(ext)) return dariTeks(utf8.decode(isi, allowMalformed: true).replaceFirst('\uFEFF', ''));
  if (const ['xlsx', 'xlsm', 'docx'].contains(ext)) {
    try {
      final z = ZipDecoder().decodeBytes(isi);
      return ext == 'docx' ? _bacaDocx(z) : _bacaXlsx(z);
    } on GagalBaca {
      rethrow;
    } catch (_) {
      throw const GagalBaca('Berkas ini rusak atau dikunci kata sandi, jadi tidak bisa dibaca.');
    }
  }
  if (const ['xls', 'ods', 'doc'].contains(ext)) throw GagalBaca('Berkas .$ext belum bisa dibaca. Simpan ulang sebagai ${ext == 'doc' ? '.docx' : '.xlsx'}.');
  throw const GagalBaca('PDF dan foto belum bisa dibaca di aplikasi ini. Pakai Excel, Word, CSV, atau tempel teksnya.');
}

// ---------------- Word menjadi ebook (teksHtml di src/dok_ebook.js) ----------------
/// Isi .docx sebagai teks ebook: judul berawalan "# ", daftar bernomor dan butir, serta tabel "a | b", urut seperti di berkasnya.
/// Dipanggil lewat `compute`.
String teksWord(Uint8List isi) {
  final XmlDocument? d, gaya, daftar;
  try {
    final z = ZipDecoder().decodeBytes(isi);
    d = _xmlDari(z, 'word/document.xml');
    gaya = _xmlDari(z, 'word/styles.xml');
    daftar = _xmlDari(z, 'word/numbering.xml');
  } on GagalBaca {
    rethrow;
  } catch (_) {
    throw const GagalBaca('Berkas ini rusak atau dikunci kata sandi, jadi tidak bisa dibaca.');
  }
  final badan = d == null ? null : _semua(d, 'body').firstOrNull;
  if (badan == null) throw const GagalBaca('Berkas Word ini tidak bisa dibaca. Simpan ulang sebagai .docx.');
  String? nilai(XmlElement? e, [String n = 'val']) => e?.attributes.where((a) => a.name.local == n).firstOrNull?.value;
  XmlElement? satu(XmlElement? e, String n) => e == null ? null : _anak(e, n).firstOrNull;

  final corak = {if (gaya != null) for (final s in _semua(gaya, 'style')) nilai(s, 'styleId'): s};
  // penomoran: nomor daftar -> tingkat -> bernomor atau butir
  final pola = {if (daftar != null) for (final a in _semua(daftar, 'abstractNum')) nilai(a, 'abstractNumId'): {for (final l in _anak(a, 'lvl')) nilai(l, 'ilvl'): nilai(satu(l, 'numFmt')) ?? 'decimal'}};
  final nomor = {if (daftar != null) for (final n in _semua(daftar, 'num')) nilai(n, 'numId'): pola[nilai(satu(n, 'abstractNumId'))]};

  String rapi(String t) => t.replaceAll(RegExp(r'\s+'), ' ').trim();
  String kata(XmlElement p) => p.descendants.whereType<XmlElement>().map((e) => switch (e.name.local) { 't' => e.innerText, 'tab' when (e.parent as XmlElement?)?.name.local == 'r' => ' ', 'br' || 'cr' => '\n', _ => '' }).join();

  final hasil = <String>[], hitung = <(bool, int)>[]; // tiap tingkat daftar: bernomor atau butir, dan nomor terakhirnya
  void paragraf(XmlElement p) {
    final sifat = satu(p, 'pPr'), t = kata(p);
    final rantai = <XmlElement>[]; // corak paragraf ini dan corak dasarnya
    for (var id = nilai(satu(sifat, 'pStyle')); corak[id] != null && rantai.length < 8; id = nilai(satu(rantai.last, 'basedOn'))) {
      rantai.add(corak[id]!);
    }
    if (rapi(t).isEmpty) return;
    if (rantai.any((s) => RegExp(r'^heading [1-6]$', caseSensitive: false).hasMatch(nilai(satu(s, 'name')) ?? ''))) {
      hitung.clear();
      hasil.addAll(['', '# ${rapi(t)}']);
      return;
    }
    final np = satu(sifat, 'numPr') ?? rantai.map((s) => satu(satu(s, 'pPr'), 'numPr')).nonNulls.firstOrNull;
    final tingkat = nilai(satu(np, 'ilvl')) ?? '0', jenis = nomor[nilai(satu(np, 'numId'))]?[tingkat];
    if (jenis == null) {
      hitung.clear();
      hasil.addAll([for (final x in t.split('\n')) if (rapi(x).isNotEmpty) rapi(x)]);
      return;
    }
    final k = int.parse(tingkat), urut = jenis != 'bullet';
    if (hitung.length > k + 1) hitung.removeRange(k + 1, hitung.length);
    while (hitung.length <= k) {
      hitung.add((urut, 0));
    }
    final n = hitung[k].$1 == urut ? hitung[k].$2 + 1 : 1;
    hitung[k] = (urut, n);
    hasil.add('${!urut ? '- ' : k.isOdd ? '${String.fromCharCode(96 + min(n, 26))}. ' : '$n. '}${rapi(t)}');
  }

  void isiDari(XmlElement induk) {
    for (final e in induk.children.whereType<XmlElement>()) {
      switch (e.name.local) {
        case 'p':
          paragraf(e);
        case 'tbl':
          hitung.clear();
          hasil.addAll(['', for (final r in _anak(e, 'tr')) [for (final c in _anak(r, 'tc')) rapi(_semua(c, 'p').map(kata).join(' '))].join(' | '), '']);
        case 'sdt' || 'sdtContent': // daftar isi otomatis dan kotak isian Word
          isiDari(e);
      }
    }
  }

  isiDari(badan);
  return hasil.join('\n').replaceAll(RegExp(r'\n{3,}'), '\n\n').trim();
}

// ---------------- mencocokkan nama ----------------
String _norm(String s) => s.toLowerCase().replaceAll(RegExp(r'\b(muhammad|muhamad|moh|muh|mohammad|m)\b\.?'), ' ').replaceAll(RegExp(r'[^a-z ]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();

double mirip(Object? a0, Object? b0) {
  final a = _norm('${a0 ?? ''}'), b = _norm('${b0 ?? ''}');
  if (a.isEmpty || b.isEmpty) return 0;
  if (a == b) return 1;
  Map<String, int> dua(String s) {
    final o = <String, int>{};
    for (var i = 0; i < s.length - 1; i++) {
      o.update(s.substring(i, i + 2), (v) => v + 1, ifAbsent: () => 1);
    }
    return o;
  }

  final x = dua(a), y = dua(b), sama = x.entries.fold(0, (n, e) => n + min(e.value, y[e.key] ?? 0));
  final ta = a.split(' '), tb = b.split(' ');
  return max(2 * sama / max(1, a.length + b.length - 2), ta.where(tb.contains).length / max(ta.length, tb.length));
}

({Dok? best, double sc}) cocokkan(String nama, Iterable<Dok> l) {
  Dok? best;
  var sc = 0.0;
  for (final s in l) {
    final v = mirip(nama, s['nama']);
    if (v > sc) { sc = v; best = s; }
  }
  return (best: best, sc: sc);
}

// ---------------- pendataan hafalan ----------------
String _bersih(String? t) => (t ?? '').replaceAll(RegExp('[*_~]'), '').replaceAll(RegExp(r'\s+'), ' ').trim();
bool _kosong(String? v) => v == null || v.isEmpty || _re(r'^(\?|-|–|…|\.\.\.|belum|tidak tahu)$').hasMatch(v.trim()) || _re(r'^(jilid|juz)\s*…').hasMatch(v.trim());
double _des(String s) => double.parse(s.replaceAll(',', '.'));

/// "9 Juz 13 Halaman", "7 Juz", "7" menjadi jumlah halaman.
int? keHalaman(String? v) {
  final t = _bersih(v).toLowerCase();
  if (_kosong(t)) return null;
  var m = RegExp(r'(\d+(?:[.,]\d+)?)\s*juz(?:\s*(\d+)\s*(?:hal|halaman|hlm))?').firstMatch(t);
  if (m != null) return bulat(_des(m[1]!) * 20 + (m[2] == null ? 0 : int.parse(m[2]!)));
  if (RegExp(r'^juz\s*(\d+)$').hasMatch(t)) return 20;
  m = RegExp(r'^(\d+(?:[.,]\d+)?)$').firstMatch(t);
  if (m != null) return bulat(_des(m[1]!) * 20);
  m = RegExp(r'(\d+)\s*(?:hal|halaman|hlm)').firstMatch(t);
  return m == null ? null : int.parse(m[1]!);
}

List<int> daftarJuz(String? v) {
  final out = <int>{};
  for (final m in _re(r'(\d{1,2})\s*(?:-|–|s\.?d\.?|sampai)\s*(\d{1,2})|(\d{1,2})').allMatches(v ?? '')) {
    if (m[3] != null) {
      out.add(int.parse(m[3]!));
    } else {
      final a = int.parse(m[1]!), b = int.parse(m[2]!);
      for (var j = min(a, b); j <= max(a, b); j++) {
        out.add(j);
      }
    }
  }
  return [for (final j in urutanJuz) if (out.contains(j)) j];
}

({int? juz, int? hal, int? baris, String? surah})? _posisi(String? v) {
  final t = _bersih(v).toLowerCase();
  if (_kosong(t)) return null;
  int? n(String p) => int.tryParse(RegExp(p).firstMatch(t)?[1] ?? '');
  return (juz: n(r'juz\s*(\d{1,2})'), hal: n(r'(?:hal|halaman|hlm)\.?\s*(\d{1,2})'), baris: n(r'baris\s*(\d{1,2})'), surah: RegExp(r"sur(?:at|ah)\s+([a-z' -]+)").firstMatch(t)?[1]?.trim());
}

PosisiIqro? keIqro(String? v) {
  final t = _bersih(v).toLowerCase();
  if (_kosong(t)) return null;
  final j = RegExp(r'jilid\s*(\d)').firstMatch(t) ?? RegExp(r'^(\d)\b').firstMatch(t), h = RegExp(r'(?:hal|halaman|hlm)\.?\s*(\d{1,2})').firstMatch(t);
  return j == null ? null : (jilid: min(6, int.parse(j[1]!)), hal: h == null ? 0 : min(32, int.parse(h[1]!)));
}

bool cocokFormat(String t) => _re(r"hafalan\s*awal\s*semester|iqro'?\s*sekarang|hafalan\s*sekarang").hasMatch(t);

final _kunci = <String, RegExp>{
  'awalSem': RegExp(r'^hafalan\s*awal\s*semester'),
  'total': RegExp(r'^total\s*hafalan'),
  'juz': RegExp(r'^juz\s*yang\s*sudah'),
  'sekarang': RegExp(r'^hafalan\s*sekarang'),
  'iqAwal': RegExp(r"^iqro'?\s*awal"),
  'iqNow': RegExp(r"^iqro'?\s*sekarang"),
  'iqLulus': RegExp(r'^jilid\s*yang\s*sudah\s*lulus'),
};

List<BarisHafalan> bacaFormatHafalan(String teks) {
  final hasil = <BarisHafalan>[];
  var hq = '', asr = '';
  ({String nama, String halaqah, String asrama, Map<String, String> f})? cur;
  void tutup() {
    if (cur != null) hasil.add(_olah(cur!.nama, cur!.halaqah, cur!.asrama, cur!.f));
    cur = null;
  }

  for (final raw in teks.split(RegExp(r'\r?\n'))) {
    final ln = _bersih(raw);
    if (ln.isEmpty) continue;
    var m = _re(r'^halaqah\s+(.+?)(?:\s+[—–-]\s+.*)?$').firstMatch(ln);
    if (m != null) { tutup(); hq = m[1]!.trim(); continue; }
    m = _re(r'^asrama\s*:\s*(.+)$').firstMatch(ln);
    if (m != null) { asr = m[1]!.trim(); continue; }
    m = RegExp(r'^(\d{1,3})\s*[.)]\s*(.+)$').firstMatch(ln);
    if (m != null && !m[2]!.contains(':')) {
      tutup();
      final kurung = RegExp(r'\s*\(([^)]*)\)\s*$').firstMatch(m[2]!);
      cur = (nama: (kurung == null ? m[2]! : m[2]!.substring(0, kurung.start)).trim(), halaqah: hq, asrama: (kurung?[1] ?? '').isEmpty ? asr : kurung![1]!, f: {});
      continue;
    }
    m = RegExp(r'^([^:]{3,40}):\s*(.*)$').firstMatch(ln);
    if (cur != null && m != null) {
      final k = m[1]!.toLowerCase().trim(), kk = _kunci.entries.where((e) => e.value.hasMatch(k)).firstOrNull;
      if (kk != null) cur!.f[kk.key] = m[2]!.trim();
      continue;
    }
    if (_re('^keterangan').hasMatch(ln)) tutup();
  }
  tutup();
  return [for (final r in hasil) if (r.nama.isNotEmpty && (r.awal != null || r.tahsin != null)) r];
}

/// "9 juz 13 hal"
String teksHal(num hal) {
  final j = hal ~/ 20, h = bulat(hal - j * 20);
  return '${j > 0 ? '$j juz' : ''}${h > 0 ? '${j > 0 ? ' ' : ''}$h hal' : j > 0 ? '' : '0 hal'}';
}

bool _ada(String? s) => s != null && s.isNotEmpty;

BarisHafalan _olah(String nama, String halaqah, String asrama, Map<String, String> f) {
  final cat = <String>[];
  BarisHafalan jadi({HafalanAwal? awal, TahsinAwal? tahsin}) => (nama: nama, halaqah: halaqah, asrama: asrama, awal: awal, tahsin: tahsin, catatan: cat);
  if (f['iqAwal'] != null || f['iqNow'] != null || f['iqLulus'] != null) {
    final now = keIqro(f['iqNow']), aw = keIqro(f['iqAwal']);
    final lulus = {for (final m in RegExp('[1-6]').allMatches(f['iqLulus'] ?? '')) int.parse(m[0]!)}.toList()..sort();
    if (now == null) { cat.add("Posisi Iqro' sekarang belum diisi"); return jadi(); }
    if (aw != null && (aw.jilid > now.jilid || (aw.jilid == now.jilid && aw.hal > now.hal))) cat.add('Posisi awal semester lebih jauh dari posisi sekarang');
    if (lulus.any((j) => j >= now.jilid)) cat.add('Jilid lulus (${lulus.join(', ')}) tidak sesuai dengan jilid sekarang ${now.jilid}');
    return jadi(tahsin: (jilid: now.jilid, hal: now.hal, awalSem: aw, lulus: lulus));
  }
  var sel = daftarJuz(f['juz']);
  final pos = _posisi(f['sekarang']), awalSem = keHalaman(f['awalSem']), total = keHalaman(f['total']), as = _bersih(f['awalSem']);
  if (_re(r'^juz\s*\d+$').hasMatch(as)) cat.add('Awal semester "$as" dibaca 1 juz');
  if (RegExp(r'^\d+(?:[.,]\d+)?$').hasMatch(as)) cat.add('Awal semester "$as" dibaca $as juz');
  if (sel.isEmpty && total != null) sel = urutanJuz.take(total ~/ 20).toList();
  int? aktif = pos?.juz;
  var baris = 0;
  if (pos != null) baris = pos.hal == null ? pos.baris ?? 0 : pos.baris == null ? pos.hal! * 15 : (pos.hal! - 1) * 15 + pos.baris!;
  if (_ada(pos?.surah) && pos!.hal == null) cat.add('Posisi ditulis nama surah ("${pos.surah}"), halaman perlu dicek');
  if (aktif != null && sel.contains(aktif)) {
    cat.add('Hafalan sekarang menyebut juz $aktif yang sudah selesai; dianggap mulai juz berikutnya');
    aktif = null;
    baris = 0;
  }
  if (aktif == null || aktif == 0) aktif = urutanJuz.where((j) => !sel.contains(j)).firstOrNull ?? 30;
  final posHal = sel.length * 20 + baris / 15;
  if (total != null && (total - posHal).abs() > 3) cat.add('Total tertulis ${teksHal(total)}, sedangkan juz & posisi menunjukkan ${teksHal(posHal)}');
  if (awalSem != null && awalSem > posHal + 1) cat.add('Hafalan awal semester lebih banyak dari hafalan sekarang');
  if (!_ada(f['sekarang']) && !_ada(f['juz']) && !_ada(f['total'])) { cat.add('Data hafalan belum diisi'); return jadi(); }
  return jadi(awal: _pas((selesai: sel, aktif: aktif, baris: baris, awalSemHal: awalSem, totalLapor: total), cat));
}

/// Juz dan baris yang tidak mungkin (mis. "Juz 45") dirapikan dan ditandai, supaya tidak tersimpan apa adanya.
HafalanAwal _pas(HafalanAwal a, List<String> cat) {
  final aktif = urutanJuz.contains(a.aktif) ? a.aktif : urutanJuz.where((j) => !a.selesai.contains(j)).firstOrNull ?? 30, baris = max(0, min(juzBaris(aktif), a.baris));
  if (aktif != a.aktif) cat.add('Juz ${a.aktif} tidak ada, perlu dicek');
  if (baris != a.baris) cat.add('Posisi melebihi panjang Juz $aktif, dibaca sampai akhir juz');
  return (selesai: a.selesai, aktif: aktif, baris: baris, awalSemHal: a.awalSemHal, totalLapor: a.totalLapor);
}

/// Tabel dengan judul kolom: Nama, Juz selesai, Jumlah juz, Juz sedang, Halaman, Baris.
List<BarisHafalan> hafalanDariTabel(Tabel t) {
  final hi = t.take(10).toList().indexWhere((r) => r.any((c) => _re('nama').hasMatch(c)));
  if (hi < 0) throw const GagalBaca('Kolom Nama tidak ditemukan. Pakai tabel dengan judul kolom, misalnya: Nama, Juz selesai, Juz sedang, Halaman.');
  int kol(String p) => t[hi].indexWhere((h) => RegExp(p).hasMatch(h.toLowerCase()));
  final cN = kol('nama'), cJ = kol('jumlah|total'), cA = kol('sedang|aktif|proses|berjalan'), cH = kol(r'halaman|hal\b'), cB = kol('baris'), cW = kol('awal');
  final cS = t[hi].indexWhere((h) => RegExp('selesai|sudah|hafal|juz yang').hasMatch(h.toLowerCase()) && !RegExp('jumlah|total|sedang|awal').hasMatch(h.toLowerCase()));
  num? n(List<String> r, int c) => c < 0 ? null : num.tryParse(RegExp(r'^\s*(\d+(?:[.,]\d+)?)').firstMatch(r[c])?[1]?.replaceAll(',', '.') ?? '');
  return [
    for (final r in t.skip(hi + 1))
      if (r[cN].trim().length > 2)
        () {
          var sel = cS < 0 ? <int>[] : daftarJuz(r[cS]), baris = 0;
          int? aktif = cA < 0 ? null : daftarJuz(r[cA]).firstOrNull;
          final jum = n(r, cJ), cat = <String>[];
          if (sel.isEmpty && jum != null && jum > 0) {
            final j = min(30, jum), penuh = (j + 1e-9).floor();
            sel = urutanJuz.take(penuh).toList();
            if (j - penuh > .01 && penuh < 30) { aktif = urutanJuz[penuh]; baris = bulat((j - penuh) * juzBaris(aktif)); }
          }
          if (aktif == null || sel.contains(aktif)) aktif = urutanJuz.where((j) => !sel.contains(j)).firstOrNull ?? 30;
          final b = n(r, cB), h = n(r, cH);
          if (b != null) { baris = bulat(b); } else if (h != null) { baris = bulat(h * 15); }
          return (nama: r[cN].trim(), halaqah: '', asrama: '', tahsin: null, catatan: cat, awal: _pas((selesai: sel, aktif: aktif, baris: baris, awalSemHal: cW < 0 ? null : keHalaman(r[cW]), totalLapor: null), cat));
        }(),
  ];
}

// ---------------- jadwal mengajar ----------------
String keHari(String v) {
  final t = v.trim().toLowerCase();
  return t.length < 3 ? '' : hariKbm.where((h) => h.toLowerCase().startsWith(t.replaceAll("'", '').substring(0, 3))).firstOrNull ?? '';
}

/// "10.15-11.45" dibaca apa adanya; "Jam 1" atau "ke-2" memakai daftar jam hari itu; yang hanya jam mulai dilengkapi dari daftar bila ada.
(String, String) keJam(String v, [List<Dok>? daftar]) {
  final d = daftar ?? daftarJam(null);
  String pecahan(double x) => rapikanJam('${(x * 1440).round() ~/ 60}.${'${(x * 1440).round() % 60}'.padLeft(2, '0')}'); // jam di Excel tersimpan sebagai pecahan hari
  final x = double.tryParse(v.trim());
  final a = x != null && x > 0 && x < 1 ? [pecahan(x)] : [for (final m in RegExp(r'\d{1,2}\s*[.:]\s*\d{2}').allMatches(v)) rapikanJam(m[0]!.replaceAll(RegExp(r'\s'), ''))];
  if (a.isNotEmpty) return (a[0], a.length > 1 ? a[1] : '${d.where((j) => j['mulai'] == a[0]).firstOrNull?['selesai'] ?? ''}');
  final n = int.tryParse(RegExp(r'^(?:j|jam)?\s*(?:ke-?)?\s*(\d{1,2})$', caseSensitive: false).firstMatch(v.trim())?[1] ?? '') ?? 0;
  return n < 1 || n > d.length ? ('', '') : ('${d[n - 1]['mulai']}', '${d[n - 1]['selesai']}');
}

String keKelas(String v, List<String> kelas) {
  final t = v.toUpperCase().replaceAll(RegExp(r'\s|KELAS|KLS'), '');
  return kelas.contains(t) ? t : '';
}

String keMapel(String v) {
  final t = v.trim().toLowerCase();
  if (t.isEmpty) return '';
  for (final m in mapelBawaan.entries) {
    if (m.key == t || m.value.toLowerCase() == t) return m.key;
  }
  if (RegExp('inggris|english').hasMatch(t)) return 'bing';
  if (RegExp(r'informatika|\btik\b|komputer').hasMatch(t)) return 'it';
  final kata = t.split(RegExp('[^a-z]+')).toSet();
  for (final m in mapelBawaan.entries) {
    if (kata.contains(m.key) || (m.value.length > 2 && t.contains(m.value.toLowerCase())) || kata.contains(m.value.toLowerCase().split(' ').last)) return m.key;
  }
  return '';
}

String keGuru(String v, Iterable<Dok> guru) {
  final t = v.trim();
  if (t.isEmpty) return '';
  for (final s in guru) {
    if (s['id'] == t) return t;
  }
  final c = cocokkan(t.replaceFirst(_re(r'^(ust(adz|dzah|zah)?|ustdzh)\.?\s*'), '').replaceFirst(RegExp(',.*'), ''), [
    for (final s in guru) {...s, 'nama': '${s['nama']}'.replaceFirst(RegExp(r'^Ust(dzh)?\.\s*'), '').replaceFirst(RegExp(',.*'), '')}
  ]);
  return c.sc >= .5 ? '${c.best!['id']}' : '';
}

List<BarisJadwal> jadwalDariTabel(Tabel t, {required List<String> kelas, required Iterable<Dok> guru, required String Function(String mapel, String kelas) pengampu, List<Dok> Function(String hari)? jamHari}) {
  final hi = t.take(10).toList().indexWhere((r) => r.any((c) => _re('hari').hasMatch(c)));
  if (hi < 0) throw const GagalBaca('Kolom Hari tidak ditemukan. Pakai tabel dengan judul kolom: Hari, Jam, Kelas, Mapel, Guru.');
  int kol(String p) => t[hi].indexWhere((h) => RegExp(p).hasMatch(h.toLowerCase()));
  final ch = kol('hari'), cj = kol('jam|waktu'), ck = kol('kelas'), cm = kol('mapel|pelajaran'), cg = kol('guru|pengajar|ustadz');
  if (ck < 0 || cm < 0) throw const GagalBaca('Kolom Kelas atau Mapel tidak ditemukan. Pakai judul kolom: Hari, Jam, Kelas, Mapel, Guru.');
  final hasil = <BarisJadwal>[];
  var hariTadi = '', jamTadi = ''; // sel hari dan jam yang digabung di Excel hanya terisi di baris pertamanya
  for (final r in t.skip(hi + 1)) {
    String s(int c) => c < 0 ? '' : r[c].trim();
    if (s(ch).isNotEmpty && s(ch) != hariTadi) { hariTadi = s(ch); jamTadi = ''; }
    if (s(cj).isNotEmpty) jamTadi = s(cj);
    if (hariTadi.isEmpty || s(ck).isEmpty || s(cm).isEmpty) continue;
    final k = keKelas(s(ck), kelas), m = keMapel(s(cm));
    var g = keGuru(s(cg), guru);
    if (g.isEmpty && m.isNotEmpty && k.isNotEmpty) g = pengampu(m, k);
    final hari = keHari(hariTadi);
    final (mulai, selesai) = keJam(jamTadi, jamHari?.call(hari));
    hasil.add((hari: hari, mulai: mulai, selesai: selesai, kelas: k, mapel: m, guru: g, asal: [hariTadi, jamTadi, s(ck), s(cm), s(cg)].where((x) => x.isNotEmpty).join(' · ')));
  }
  return hasil;
}
