// Dokumen pondok menjadi ebook (src/dok_ebook.js): susunan tampilan, daftar isi, dan pembagian dokumen panjang. Kata-katanya tidak diubah.
// Teks PDF dibaca kode web yang sama lewat uji/cetak/baca.js (lihat BacaTeksPdf di layar_pdf.dart); Word dibaca `teksWord` di impor.dart.

const maksIsiDokumen = 60000; // batas aturan database per dokumen

/// Satu bagian ebook. [jenis]: hm = judul bab, h = judul atau pasal, js = nama bab atau pasal di bawahnya, li = butir, ol = bernomor, p = paragraf.
typedef Blok = (String jenis, String teks, String no);
typedef IsiDaftar = ({int i, String t, String s, bool utama});

final _judul = RegExp(r'^(BAB|PASAL|BAGIAN|Bab|Pasal|Bagian)\s+([IVXLC]+|\d+|[A-Z]|KE\w+|Ke\w+)\b');
final _bab = RegExp(r'^bab\b', caseSensitive: false), _akhirKalimat = RegExp('[.:;!?"”)]\$'), _kecil = RegExp('^[a-z]');
bool _kapital(String t) {
  final h = t.replaceAll(RegExp('[^A-Za-z]'), '');
  return h.length >= 3 && h == h.toUpperCase();
}

bool _namaJudul(String b) =>
    b.length <= 80 &&
    !RegExp(r'[.,;:]$').hasMatch(b) &&
    b.split(' ').every((w) => w.length <= 3 || RegExp('^[^a-z]').hasMatch(w) || const {'dalam', 'untuk', 'dengan', 'pada', 'atau', 'serta', 'oleh', 'dari', 'kepada', 'antara', 'tentang'}.contains(w));

List<Blok> susunBlok(String t) {
  final blok = <Blok>[], baris = [for (final x in t.replaceAll('\r', '').split('\n')) x.trim()];
  var para = '';
  void tutup() {
    if (para.isNotEmpty) blok.add(('p', para, ''));
    para = '';
  }

  for (final (i, b) in baris.indexed) {
    if (b.isEmpty) {
      tutup();
      continue;
    }
    void taruh(Blok x) {
      tutup();
      blok.add(x);
    }

    RegExpMatch? cocok(String r) => RegExp(r).firstMatch(b);
    if (cocok(r'^#{1,4}\s+(.*)') case final m?) {
      taruh((_bab.hasMatch(m[1]!) ? 'hm' : 'h', m[1]!, ''));
      continue;
    }
    if (cocok(r'^[-•*●▪◦–➢✓]\s+(.*)') case final m?) {
      taruh(('li', m[1]!, ''));
      continue;
    }
    if (cocok(r'^\((\d{1,2}|[a-z])\)\s+(.*)') case final m?) {
      taruh(('ol', m[2]!, '(${m[1]})'));
      continue;
    }
    final no = cocok(r'^(\d{1,2}|[a-zA-Z])[.)]\s+(.*)');
    if (no != null && (RegExp(r'\d').hasMatch(no[1]!) || b.length < 200)) {
      taruh(('ol', no[2]!, '${no[1]}.'));
      continue;
    }
    final pendek = b.length <= 80 && !RegExp(r'[.,;]$').hasMatch(b), polos = b.replaceFirst(RegExp(r':$'), '');
    if (pendek && _judul.hasMatch(b)) {
      taruh((_bab.hasMatch(b) ? 'hm' : 'h', polos, ''));
      continue;
    }
    if (para.isEmpty && blok.isNotEmpty) {
      final (j, a, _) = blok.last;
      final sesudah = baris.skip(i + 1).firstWhere((x) => x.isNotEmpty, orElse: () => '');
      if ((j == 'h' || j == 'hm') && _judul.hasMatch(a) && !RegExp(r'[a-z]{3,}.*\s.*[a-z]{3,}').hasMatch(a.replaceFirst(_judul, '')) && _namaJudul(b) && !_kecil.hasMatch(sesudah)) {
        blok.add(('js', b, ''));
        continue;
      }
    }
    if (pendek && (_kapital(b) || b.endsWith(':'))) {
      taruh(('h', polos, ''));
      continue;
    }
    if (para.isNotEmpty && !_akhirKalimat.hasMatch(para)) {
      para = '$para $b';
    } else {
      tutup();
      para = b;
    }
  }
  tutup();
  return blok;
}

/// Bab dan pasal beserta namanya; dokumen tanpa bab memakai judul biasa. Kurang dari tiga judul: tanpa daftar isi.
List<IsiDaftar> daftarIsiEbook(List<Blok> blok) {
  final l = <IsiDaftar>[
    for (final (i, (j, t, _)) in blok.indexed)
      if (j == 'h' || j == 'hm') (i: i, t: t, s: i + 1 < blok.length && blok[i + 1].$1 == 'js' ? blok[i + 1].$2 : '', utama: j == 'hm' || !_judul.hasMatch(t)),
  ];
  return l.length >= 3 ? l : const [];
}

/// Dokumen panjang dibagi di awal bab, supaya tidak ada isi yang terpotong diam-diam.
List<String> bagiIsi(String t, [int maks = maksIsiDokumen]) {
  final hasil = <String>[];
  var s = t;
  while (s.length > maks) {
    final p = s.substring(0, maks), batas = maks * .3;
    final bab = RegExp(r'\n(?=(?:# )?(?:BAB|Bab)\s)').allMatches(p).fold(0, (a, m) => m.start > a ? m.start : a);
    var i = bab > batas ? bab : p.lastIndexOf('\n\n');
    if (i < batas) i = p.lastIndexOf('\n');
    if (i < batas) i = p.lastIndexOf(' ');
    if (i <= 0) i = maks;
    hasil.add(s.substring(0, i).trim());
    s = s.substring(i).trim();
  }
  return hasil..add(s);
}
