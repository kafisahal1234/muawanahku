// Warna tajwid, dihitung dari teks Mushaf Kemenag dengan aturan yang sama persis dengan src/tajwid.js.
// Teks tidak diubah, hanya dipotong menjadi bagian berwarna. Diuji sama dengan web untuk seluruh 6.236 ayat.

/// Potongan kata: teks dan jenis hukumnya ('' = biasa).
typedef Potong = ({String t, String k});

const jenisTajwid = {
  'gn': 'Ghunnah / idgham bighunnah / idgham mimi',
  'ik': "Ikhfa' / ikhfa' syafawi",
  'iq': 'Iqlab',
  'ib': 'Idgham bilaghunnah / mutamatsilain / mutajanisain / mutaqaribain',
  'ql': 'Qalqalah',
  'mw': 'Mad wajib muttashil',
  'mj': 'Mad jaiz munfashil',
  'ml': 'Mad lazim',
  'bs': 'Tidak dibaca',
};

final _tanda = RegExp('[\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]');
final _waqaf = RegExp('[\u06d6-\u06dc\u06de\u06e9]');
final _tanwin = RegExp('[\u064b\u064c\u064d\u08f0-\u08f2]');
final _hidup = RegExp('[\u064e\u064f\u0650\u064b-\u064d\u0656\u0657]');
// Mushaf Standar Indonesia membedakan dua tanda mad: garis tebal U+06E4 = wajib dan lazim, garis biasa U+0653 = jaiz munfashil.
final _mad = RegExp('[\u0653\u06e4]');
const _madJaiz = '\u0653', _saktah = '\u06dc';
final _hamzahKecil = RegExp('[\u0654\u0655]');
final _spasi = RegExp(r'\s');
final _akhirPanjang = RegExp('[\u064b\u0670]');
const _sukun = '\u0652', _syaddah = '\u0651', _alif = '\u0627', _nun = '\u0646', _mim = '\u0645', _lam = '\u0644', _ba = '\u0628';
const _hamzah = {'\u0621', '\u0623', '\u0625', '\u0624', '\u0626', '\u0622'};
const _pasang = {'\u0637\u062a', '\u062a\u0637', '\u062f\u062a', '\u062a\u062f', '\u062b\u0630', '\u0630\u0638', '\u0628\u0645', '\u0644\u0631', '\u0642\u0643'};
const _ikhfa = {'\u062a', '\u062b', '\u062c', '\u062f', '\u0630', '\u0632', '\u0633', '\u0634', '\u0635', '\u0636', '\u0637', '\u0638', '\u0641', '\u0642', '\u0643'};
const _idghamG = {'\u064a', '\u0646', '\u0645', '\u0648'}, _idghamL = {'\u0644', '\u0631'};
const _qalqalah = {'\u0642', '\u0637', '\u0628', '\u062c', '\u062f'};
const _panjang = {'\u0627', '\u0649', '\u0648'}, _hurufMad = {'\u0627', '\u0648', '\u0649', '\u064a'}, _yaWau = {'\u0649', '\u0648', '\u064a'};

class _Huruf {
  _Huruf(this.g, this.kata, this.i0, this.b) : i1 = i0 + 1;
  final int g, kata, i0;
  final String b;
  int i1, iw = 0;
  String m = '', k = '';

  bool get hidup => _hidup.hasMatch(m) || _tanwin.hasMatch(m);
  bool get sukun => m.contains(_sukun);
  bool get syaddah => m.contains(_syaddah);
  bool get kosong => m.replaceFirst(_waqaf, '').isEmpty;
  bool get bisu => kosong && _panjang.contains(b);
  bool hamzah(bool awal) => _hamzah.contains(b) || _hamzahKecil.hasMatch(m) || (b == _alif && (awal ? hidup : _hidup.hasMatch(m)));
}

List<_Huruf> _pecah(List<String> kelompok) {
  final l = <_Huruf>[];
  for (var gi = 0; gi < kelompok.length; gi++) {
    final ch = kelompok[gi];
    var kata = 0;
    for (var i = 0; i < ch.length; i++) {
      final c = ch[i];
      if (_spasi.hasMatch(c)) {
        kata++;
        continue;
      }
      if (c == '\u06d5') continue; // tanda di teks Kemenag, bukan huruf
      if (_tanda.hasMatch(c)) {
        if (l.isNotEmpty && l.last.g == gi && l.last.i1 == i) {
          l.last
            ..m += c
            ..i1 = i + 1;
        }
        continue;
      }
      l.add(_Huruf(gi, gi * 100 + kata, i, c));
    }
  }
  for (final x in l) {
    var j = x.i1 - x.i0;
    while (j > 1 && _waqaf.hasMatch(kelompok[x.g][x.i0 + j - 1])) {
      j--;
    }
    x.iw = x.i0 + j;
  }
  return l;
}

({_Huruf x, int j, bool beda})? _berikut(List<_Huruf> l, int i) {
  for (var j = i + 1; j < l.length; j++) {
    final x = l[j], awalKata = x.kata != l[j - 1].kata;
    if (awalKata && x.b == _alif && x.kosong) return null;
    if (!awalKata && x.bisu) continue;
    return (x: x, j: j, beda: x.kata != l[i].kata);
  }
  return null;
}

void _tandai(List<_Huruf> l, int i, String k, [bool ikutBisu = false]) {
  if (l[i].k.isEmpty) l[i].k = k;
  if (!ikutBisu) return;
  for (var j = i + 1; j < l.length && l[j].kata == l[i].kata && l[j].bisu; j++) {
    if (l[j].k.isEmpty) l[j].k = k;
  }
}

List<List<Potong>> warnaiAyat(List<String> kelompok, {bool muqathaah = false, bool akhirAyat = true}) {
  final l = _pecah(kelompok);
  var akhir = l.length - 1;
  while (akhir > 0 && l[akhir].bisu) {
    akhir--;
  }
  for (var i = 0; i < l.length; i++) {
    final x = l[i], n = _berikut(l, i), akhirKata = i == l.length - 1 || l[i + 1].kata != x.kata;
    if (_mad.hasMatch(x.m)) {
      if (muqathaah && x.g == 0) {
        x.k = 'ml'; // huruf pembuka surah: hanya yang bertanda mad yang 6 harakat
        continue;
      }
      var k = 'mj';
      if (!x.m.contains(_madJaiz)) {
        var j = i + 1;
        while (j < l.length && l[j].kata == x.kata && l[j].b == _alif && !l[j].hidup) {
          j++;
        }
        final y = j < l.length && (l[j].kata == x.kata || l[j].syaddah) ? l[j] : null; // huruf sesudah huruf mad (56:51 tertulis berspasi)
        final lamWashal = y != null && y.b == _lam && y.m.isEmpty;
        k = !_hamzahKecil.hasMatch(x.m) && y != null && !y.hamzah(false) && (lamWashal || y.syaddah || y.sukun) ? 'ml' : 'mw';
      }
      _tandai(l, i, k);
      if (x.hidup) {
        // tanda mad tertulis di huruf sebelum alif
        if (i + 2 < l.length && l[i + 1].kata == x.kata && l[i + 1].b == _alif && l[i + 1].m.isEmpty && l[i + 2].kata == x.kata) l[i + 1].k = k;
      } else if (_hurufMad.contains(x.b) && !x.m.contains('\u0670') && i > 0 && l[i - 1].kata == x.kata && !l[i - 1].bisu) {
        _tandai(l, i - 1, k);
      }
      continue;
    }
    if (akhirAyat && i == akhir) {
      if (_qalqalah.contains(x.b) && !_akhirPanjang.hasMatch(x.m) && i == l.length - 1) {
        _tandai(l, i, 'ql'); // tanwin fathah atau diikuti alif dibaca panjang, tidak memantul
      } else if ((x.b == _nun || x.b == _mim) && x.syaddah) {
        _tandai(l, i, 'gn');
      }
      continue;
    }
    if ((x.b == _nun || x.b == _mim) && x.syaddah) {
      _tandai(l, i, 'gn');
      continue;
    }
    final iqlab = x.m.contains('\u06e2');
    final nunMati = x.b == _nun && (x.sukun || (!x.hidup && !x.syaddah && akhirKata) || iqlab);
    if (nunMati || _tanwin.hasMatch(x.m)) {
      if (n == null || (n.x.g != x.g && kelompok[n.x.g].startsWith(_saktah))) continue; // saktah: nun tetap jelas
      final b = n.x.b;
      if (iqlab || b == _ba) {
        _tandai(l, i, 'iq', true);
      } else if (_idghamG.contains(b) && n.beda) {
        _tandai(l, i, 'gn', true);
        if (!_mad.hasMatch(n.x.m) || n.x.syaddah) _tandai(l, n.j, 'gn');
      } else if (_idghamL.contains(b) && n.beda) {
        _tandai(l, i, 'ib', true);
        _tandai(l, n.j, 'ib');
      } else if (_ikhfa.contains(b)) {
        _tandai(l, i, 'ik', true);
      }
      continue;
    }
    if (x.b == _mim && (x.sukun || (!x.hidup && akhirKata))) {
      if (n == null) continue;
      if (n.x.b == _mim) {
        _tandai(l, i, 'gn');
        _tandai(l, n.j, 'gn');
      } else if (n.x.b == _ba) {
        _tandai(l, i, 'ik');
      }
      continue;
    }
    if (x.b != _nun && x.b != _mim && x.sukun && i + 1 < l.length) {
      final y = l[i + 1];
      if (y.syaddah && (y.b == x.b || _pasang.contains(x.b + y.b))) {
        _tandai(l, i, 'ib');
        _tandai(l, i + 1, 'ib');
        continue;
      }
    }
    if (_qalqalah.contains(x.b) && x.sukun) _tandai(l, i, 'ql');
  }
  for (var i = 0; i < l.length; i++) {
    final x = l[i];
    if (x.k.isNotEmpty || !x.kosong || (muqathaah && x.g == 0)) continue;
    final awal = i == 0 || l[i - 1].kata != x.kata;
    if (x.b == _alif) {
      final y = i + 1 < l.length && l[i + 1].kata == x.kata ? l[i + 1] : null, washal = y != null && (y.sukun || y.syaddah || (y.b == _lam && y.m.isEmpty));
      if (awal || washal || !l[i - 1].m.contains('\u064e') || _tanwin.hasMatch(l[i - 1].m)) x.k = 'bs';
    } else if (_yaWau.contains(x.b) && !awal) {
      x.k = 'bs';
    } else if (x.b == _lam && !awal && i + 1 < l.length && l[i + 1].kata == x.kata && l[i + 1].syaddah) {
      x.k = 'bs';
    }
  }
  final hasil = <List<Potong>>[];
  for (var gi = 0; gi < kelompok.length; gi++) {
    final g = kelompok[gi], keluar = <Potong>[];
    var pos = 0;
    void tambah(String t, String k) {
      if (t.isEmpty) return;
      if (keluar.isNotEmpty && keluar.last.k == k) {
        keluar.last = (t: keluar.last.t + t, k: k);
      } else {
        keluar.add((t: t, k: k));
      }
    }

    for (final x in l) {
      if (x.g != gi || x.k.isEmpty) continue;
      tambah(g.substring(pos, x.i0), '');
      tambah(g.substring(x.i0, x.iw), x.k);
      pos = x.iw;
    }
    tambah(g.substring(pos), '');
    hasil.add(keluar);
  }
  return hasil;
}

const _muqathaah = {2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68};
bool pembukaSurah(int s, int a) => (a == 1 && _muqathaah.contains(s)) || (s == 42 && a == 2);
