// Data Dzikir & Doa: menggabungkan bacaan aplikasi dengan doa yang dikutip dari kitab, mencari dengan kalimat sehari-hari,
// dan menyimpan hitungan di HP. Aturannya sama dengan src/dzikir.js dan src/dzikir_cari.js; teks bacaan tidak diubah.
import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'cari_teks.dart';
import 'data.dart' show Data;
import 'data_dzikir.dart';
import 'hp.dart';

typedef Butir = Map<String, Object?>;

String teksDari(Object? x) => x == null ? '' : '$x';
int ulangDari(Butir it) => (it['ulang'] as num?)?.toInt() ?? 1;

class SubKoleksi {
  SubKoleksi(this.id, this.judul, this.ket, this.isi);
  final String id, judul, ket;
  final List<Butir> isi;
}

class Koleksi {
  Koleksi(this.id, this.judul, {this.isi = const [], this.sub = const [], this.rujuk = '', this.rujukKitab = ''});
  final String id, judul, rujuk, rujukKitab;
  final List<Butir> isi;
  final List<SubKoleksi> sub;
}

/// Satu bacaan beserta tempatnya.
typedef Bacaan = ({String k, String s, int i, Butir it, String grup});

/// Sekumpulan bacaan yang dibaca berurutan.
typedef SetBacaan = ({Koleksi ko, SubKoleksi? sub, List<Butir> isi, String kunci, String judul});

String kunciBacaan(String k, String s, int i) => '$k/$s/$i';

abstract final class Dzikir {
  static List<Koleksi> koleksi = const [];
  static List<SubKoleksi> _kitab = const [];
  static Map<String, String> pindah = const {};
  static bool get siap => koleksi.isNotEmpty;

  static Future<void> muat() async {
    await Hp.siap();
    if (siap) return;
    final h = await Future.wait([Berkas.json<Map>('dzikir/dzikir.json'), Berkas.json<Map>('dzikir/kitab.json')]);
    if (!siap) _gabung(h[0], h[1]);
  }

  static Butir _butir(Object? x) => Butir.from(x as Map);
  static List<SubKoleksi> _sub(Object? l) => [
        for (final x in l as List? ?? const [])
          SubKoleksi(teksDari((x as Map)['id']), teksDari(x['judul']), teksDari(x['ket']), [for (final b in x['isi'] as List? ?? const []) _butir(b)]),
      ];

  static void _gabung(Map d, Map kt) {
    final ko = [
      for (final x in d['koleksi'] as List)
        Koleksi(teksDari((x as Map)['id']), teksDari(x['judul']), isi: [for (final b in x['isi'] as List? ?? const []) _butir(b)], sub: _sub(x['sub']), rujuk: teksDari(x['rujuk']), rujukKitab: x['id'] == 'doa' ? teksDari(kt['rujuk']) : ''),
    ];
    final doa = ko.firstWhere((k) => k.id == 'doa').sub, kitab = _sub(kt['sub']), peta = <String, String>{};
    for (final g in kitab) {
      for (final (i, it) in g.isi.indexed) {
        final judul = teksDari(it['judul']);
        var diganti = '';
        for (final z in doaDobel['${g.id}/$judul'] ?? const <String>[]) {
          final p = z.indexOf('/'), sid = z.substring(0, p), jd = z.substring(p + 1);
          final t = doa.where((x) => x.id == sid).firstOrNull;
          final j = t == null ? -1 : t.isi.indexWhere((y) => y['judul'] == jd);
          if (j < 0) continue;
          final lama = Butir.from(t!.isi[j])..removeWhere((k, _) => const ['ayat', 'quran', 'sumber'].contains(k));
          t.isi[j] = {...lama, for (final k in const ['arab', 'latin', 'arti', 'sumber', 'kitab', 'lengkap']) k: it[k]};
          if (diganti.isEmpty) diganti = 'doa/$sid/$j';
        }
        if (diganti.isEmpty) {
          final nabi = g.id == 'nabi' ? pindahNabi.entries.where((e) => e.value.contains(judul)).firstOrNull?.key : null;
          final ke = nabi ?? pindahKitab[g.id];
          final t = doa.where((x) => x.id == ke).firstOrNull ?? doa.first;
          diganti = 'doa/${t.id}/${t.isi.length}';
          t.isi.add(it);
        }
        peta['kitab/${g.id}/$i'] = diganti;
      }
    }
    for (final x in kt['tambah'] as List? ?? const []) {
      final ke = teksDari((x as Map)['ke']), isi = _butir(x['isi']);
      if (ke.startsWith('koleksi:')) {
        ko.where((k) => k.id == ke.substring(8)).firstOrNull?.isi.add(isi);
      } else {
        (doa.where((s) => s.id == ke).firstOrNull ?? doa.first).isi.add(isi);
      }
    }
    if (kt['wirid'] != null) ko.add(Koleksi('wirid-kitab', 'Wirid dari kitab', sub: _sub(kt['wirid']), rujuk: teksDari(kt['rujuk'])));
    if (kt['kalam'] != null) ko.add(Koleksi('kalam', 'Kalam ulama', sub: _sub(kt['kalam']), rujuk: teksDari(kt['rujuk'])));
    _kitab = kitab;
    pindah = peta;
    koleksi = ko;
    _indeks = null;
  }

  static Koleksi? ko(String id) => koleksi.where((k) => k.id == id).firstOrNull;

  static SetBacaan? set(String k, [String s = '']) {
    final kol = k == 'kitab' ? Koleksi('kitab', 'Doa dari Kitab', sub: _kitab) : ko(k);
    if (kol == null) return null;
    final sub = s.isEmpty ? null : kol.sub.where((x) => x.id == s).firstOrNull;
    final judul = sub == null ? kol.judul : k == 'matsurat' ? "Ma'tsurat ${sub.judul.replaceFirst(' · ', ' ')}" : k == 'arbain' ? "Arba'in · ${sub.judul}" : sub.judul;
    return (ko: kol, sub: sub, isi: sub?.isi ?? kol.isi, kunci: sub == null ? k : '$k/${sub.id}', judul: judul);
  }

  static List<Bacaan> semua([List<Koleksi>? dari]) => [
        for (final k in dari ?? koleksi)
          for (final (s, isi, jd) in k.sub.isEmpty ? [('', k.isi, k.judul)] : [for (final x in k.sub) (x.id, x.isi, x.judul)])
            for (final (i, it) in isi.indexed)
              (k: k.id, s: s, i: i, it: it, grup: k.id == 'matsurat' ? "Al-Ma'tsurat ${jd.replaceFirst(' · ', ' ')}" : k.id == 'arbain' ? "Hadits Arba'in" : jd),
      ];

  static String judul(Butir it, String k) => k == 'asmaul-husna' ? '${teksDari(it['latin'])}${teksDari(it['arti']).isEmpty ? '' : ' · ${it['arti']}'}' : teksDari(it['judul']);

  // ---------- cari ----------
  static List<_Isi>? _indeks;
  static Set<String> _kata = {};

  static final _bukanArab = RegExp('[^\u0621-\u064a\u0671]');
  static String _arab(String t) => t.replaceAll(_bukanArab, '').replaceAll(RegExp('[\u0623\u0625\u0622\u0671]'), '\u0627').replaceAll('\u0649', '\u064a').replaceAll('\u0629', '\u0647');
  static String _rapat(String t) => lipatEjaan(t).replaceAll(' ', '').replaceAll('o', 'a').replaceAll('e', 'i').replaceAll('w', 'u').replaceAll('y', 'i').replaceAllMapped(RegExp(r'(.)\1+'), (m) => m[1]!);

  static List<_Isi> _buatIndeks(List<Bacaan> l) {
    final kata = <String>{};
    final hasil = [
      for (final x in l)
        () {
          final it = x.it, ayat = [for (final a in it['ayat'] as List? ?? const []) a as Map];
          final f = [
            lipatEjaan(judul(it, x.k)),
            lipatEjaan(x.grup),
            lipatEjaan('${teksDari(it['latin'])} ${teksDari(it['arti'])} ${ayat.map((a) => teksDari(a['arti'])).join(' ')}'),
            lipatEjaan([for (final k in const ['fadh', 'cara', 'ket']) if (teksDari(it[k]).isNotEmpty) teksDari(it[k])].join(' ')),
            lipatEjaan('${teksDari(it['kunci'])} ${kunciJudulDoa[it['judul']] ?? ''}'),
          ];
          for (final j in const [0, 1, 2, 4]) {
            kata.addAll(f[j].split(' ').where((w) => w.length > 3));
          }
          return _Isi(x, f, _arab(teksDari(it['arab']).isNotEmpty ? teksDari(it['arab']) : ayat.map((a) => teksDari(a['arab'])).join(' ')), _rapat(teksDari(it['latin'])));
        }(),
    ];
    _kata = {..._kata, ...kata};
    return hasil;
  }

  static List<String> _searti(String w) => {for (final g in kataSearti) if (g.contains(w)) ...g}.where((x) => x != w).toList();

  static final _akhiran = RegExp(r'(nya|ku|mu|kah|lah)$');
  static bool _ada(String t, String w, bool ketik) => (ketik && w.length >= 3 && (t.startsWith(w) || t.contains(' $w'))) || memuat(t, w);

  static String? _betul(String w) {
    if (w.length < 4) return null;
    String? baik;
    var nilai = w.length < 6 ? .95 : 1.4;
    for (final k in _kata) {
      if ((k.length - w.length).abs() > 2) continue;
      final j = jarakKata(w, k, nilai);
      if (j < nilai) {
        nilai = j;
        baik = k;
      }
    }
    return baik;
  }

  /// Hasil pencarian: yang judul atau kategorinya kena, yang berkaitan, dan kata kunci setelah dibetulkan.
  static ({List<Bacaan> cocok, List<Bacaan> terkait, String dibetulkan}) cari(String q, [List<Bacaan>? di]) {
    final data = di != null ? _buatIndeks(di) : _indeks ??= _buatIndeks(semua());
    ({List<Bacaan> cocok, List<Bacaan> terkait, String dibetulkan}) lafaz(Iterable<_Isi> l) {
      final sudah = <String>{};
      return (cocok: [for (final d in l) if (sudah.add(d.ar)) d.x].take(40).toList(), terkait: const [], dibetulkan: '');
    }

    final qa = _arab(q);
    if (qa.length >= 3) return lafaz(data.where((d) => d.ar.contains(qa)));
    final qr = _rapat(q), ql = lipatEjaan(q);
    if (qr.length >= 6 && ql.contains(' ') && !ql.split(' ').every((w) => kataPengantar.contains(w) || _searti(w).isNotEmpty)) {
      final l = data.where((d) => d.lt.contains(qr)).toList();
      if (l.isNotEmpty) return lafaz(l);
    }
    final kataSemua = ql.split(' ').where((w) => w.isNotEmpty).toList();
    final inti = kataSemua.where((w) => !kataPengantar.contains(w)).toList();
    final kata = [for (final w in inti.isEmpty ? kataSemua : inti) w.length > 4 && _akhiran.hasMatch(w) && !_kata.contains(w) ? w.replaceFirst(_akhiran, '') : w];
    if (kata.isEmpty) return (cocok: const [], terkait: const [], dibetulkan: '');
    final ganti = <String, String>{};
    final kelompok = [
      for (final (i, w) in kata.indexed)
        () {
          final ketik = i == kata.length - 1;
          var pokok = w;
          if (_searti(w).isEmpty && !data.any((d) => d.f.any((t) => _ada(t, w, ketik)))) {
            final b = _betul(w);
            if (b != null) {
              pokok = b;
              ganti[w] = b;
            }
          }
          return (w: pokok, lain: _searti(pokok), ketik: ketik);
        }(),
    ];
    const bobot = [20.0, 9.0, 4.0, 1.5, 12.0];
    var nilai = <({Bacaan x, double total, int kena, int kuat, int urut})>[];
    for (final (no, d) in data.indexed) {
      var total = 0.0, kena = 0, kuat = 0;
      for (final g in kelompok) {
        var terbaik = 0.0, di2 = 9;
        for (final (j, t) in d.f.indexed) {
          if (bobot[j] > terbaik && _ada(t, g.w, g.ketik)) {
            terbaik = bobot[j];
            di2 = j;
          }
        }
        for (final s in g.lain) {
          for (final (j, t) in d.f.indexed) {
            final v = bobot[j] * .45;
            if (v > terbaik && memuat(t, s)) {
              terbaik = v;
              di2 = 5;
            }
          }
        }
        if (terbaik > 0) {
          kena++;
          total += terbaik;
          if (di2 <= 1 || di2 == 4) kuat++;
        }
      }
      if (kena == 0) continue;
      if (d.x.k == 'kalam') total *= .5;
      if (kelompok.length > 1 && d.f[0].contains(kata.join(' '))) total += 25;
      nilai.add((x: d.x, total: total, kena: kena, kuat: kuat, urut: no));
    }
    nilai.sort((a, b) => b.kena != a.kena ? b.kena - a.kena : b.total != a.total ? b.total.compareTo(a.total) : a.urut - b.urut);
    // lafaz yang sama di beberapa kategori tampil sekali, yang dari kitab didahulukan
    final pakai = <String, ({Bacaan x, double total, int kena, int kuat, int urut})>{};
    for (final n in nilai) {
      final s0 = teksDari(n.x.it['arab']).replaceAll(RegExp('[^\u0621-\u064a]'), ''), s = s0.isEmpty ? '${n.x.k}${n.x.s}${n.x.i}' : s0, lama = pakai[s];
      if (lama == null) {
        pakai[s] = n;
      } else if (n.x.it['kitab'] != null && lama.x.it['kitab'] == null) {
        pakai[s] = (x: n.x, total: lama.total, kena: lama.kena, kuat: lama.kuat, urut: lama.urut);
      }
    }
    nilai = pakai.values.toList();
    final penuh = nilai.isEmpty ? 0 : nilai.first.kena;
    final cocok = nilai.where((n) => n.kena == penuh && n.kuat == n.kena).take(30).toList();
    final terkait = nilai.where((n) => !cocok.contains(n) && (n.total >= 2.5 || cocok.isEmpty)).take(cocok.isEmpty ? 45 : 30);
    return (cocok: [for (final n in cocok) n.x], terkait: [for (final n in terkait) n.x], dibetulkan: ganti.isEmpty ? '' : kata.map((w) => ganti[w] ?? w).join(' '));
  }

  /// Potongan arti di sekitar kata yang dicari.
  static String cuplik(Butir it, String q) {
    final t = teksDari(it['arti']).isNotEmpty ? teksDari(it['arti']) : [for (final a in it['ayat'] as List? ?? const []) teksDari((a as Map)['arti'])].join(' ');
    if (t.isEmpty) return '';
    final rendah = t.toLowerCase();
    final w = q.toLowerCase().split(RegExp(r'\s+')).where((x) => x.length > 2 && !kataPengantar.contains(x) && rendah.contains(x)).firstOrNull;
    final i = w == null ? 0 : rendah.indexOf(w), a = i > 28 ? i - 28 : 0, spasi = a == 0 ? 0 : t.indexOf(' ', a) + 1;
    return '${a > 0 ? '…' : ''}${t.substring(spasi, (a + 90).clamp(spasi, t.length)).trim()}${t.length > a + 90 ? '…' : ''}';
  }
}

class _Isi {
  _Isi(this.x, this.f, this.ar, this.lt);
  final Bacaan x;
  final List<String> f;
  final String ar, lt;
}

/// Hitungan hari ini, simpanan, posisi terakhir, dan pilihan tampilan (kunci sama dengan web).
abstract final class AturDzikir {
  static final berubah = ValueNotifier(0);

  static Map<String, Object?> _hari() {
    final t = Data.sekarang(), tgl = '${t.year}-${t.month}-${t.day}', d = Hp.peta('mq:dzikir');
    return d['tgl'] == tgl ? d : {'tgl': tgl, 'selesai': <Object?>[], 'hit': <String, Object?>{}};
  }

  static Map<String, int> hitungan(String kunci) => {
        for (final e in ((_hari()['hit'] as Map?)?[kunci] as Map? ?? const {}).entries) '${e.key}': (e.value as num).toInt(),
      };
  static bool selesai(String kunci) => (_hari()['selesai'] as List? ?? const []).contains(kunci);

  static Future<void> hitung(String kunci, int i, int n) async {
    final d = _hari(), hit = Map<String, Object?>.from(d['hit'] as Map? ?? {});
    hit[kunci] = {...hitungan(kunci), '$i': n};
    await _tulis('mq:dzikir', {...d, 'hit': hit});
  }

  static Future<void> tandaiSelesai(String kunci) async {
    final d = _hari();
    await _tulis('mq:dzikir', {...d, 'selesai': {...d['selesai'] as List? ?? const [], kunci}.toList()});
  }

  static int dibaca(SetBacaan x) {
    if (selesai(x.kunci)) return x.isi.length;
    final h = hitungan(x.kunci);
    return [for (final (i, it) in x.isi.indexed) if ((h['$i'] ?? 0) >= ulangDari(it)) i].length;
  }

  static List<String> get simpanan {
    final l = Hp.teks('mq:dzikir.simpan') ?? '';
    return l.isEmpty ? const [] : l.split('\n');
  }

  static Future<void> gantiSimpan(String k) => _tulis('mq:dzikir.simpan', (simpanan.contains(k) ? simpanan.where((x) => x != k) : [k, ...simpanan]).join('\n'));

  static ({String k, String s, int i})? get akhir {
    final d = Hp.peta('mq:dzikir.akhir');
    return d['k'] is String ? (k: d['k']! as String, s: teksDari(d['s']), i: (d['i'] as num?)?.toInt() ?? 0) : null;
  }

  static Future<void> catatAkhir(String kunci) {
    final p = kunci.split('/');
    return _tulis('mq:dzikir.akhir', {'k': p[0], 's': p[1], 'i': int.parse(p[2])});
  }

  static Map<String, Object?> get _atur => Hp.peta('mq:dzikir.atur');
  static double get ukuran => (_atur['uk'] as num? ?? 30).toDouble();
  static bool pilihan(String k) => _atur[k] as bool? ?? k != 'daftar';
  static Future<void> atur(Map<String, Object?> o) => _tulis('mq:dzikir.atur', {..._atur, ...o});

  static String? get tema => Hp.teks('mq:dzikir.tema');
  static Future<void> gantiTema(String? t) => _tulis('mq:dzikir.tema', t);

  static ({int n, int t, int total, bool getar, bool suara}) get tasbih {
    final d = Hp.peta('mq:tasbih');
    int a(String k, int b) => (d[k] as num?)?.toInt() ?? b;
    return (n: a('n', 0), t: a('t', 33), total: a('total', 0), getar: d['getar'] != false, suara: d['suara'] != false);
  }

  static Future<void> aturTasbih(Map<String, Object?> o) => _tulis('mq:tasbih', {...Hp.peta('mq:tasbih'), ...o});

  static Future<void> _tulis(String k, Object? isi) async {
    await Hp.siap();
    final j = Hp.tulis(k, isi);
    berubah.value++;
    await j;
  }
}
