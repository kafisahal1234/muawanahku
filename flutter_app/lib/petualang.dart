// Petualangan Games Islami: 14 perhentian, Cerita Pilihan, Pilah Kartu, simulasi, Tangga Juara, tantangan 7 hari, praktik ibadah, dan misi nyata
// (src/petualang.js, arena_tangga.js, kuis_praktik.js). Isinya di hp/petualang, persis dari web; kemajuannya di HP bersama kemajuan kuis.
import 'berkas.dart';
import 'data.dart';
import 'kuis.dart';

typedef Tujuan = (String, Map<String, Object>);
Tujuan? _tujuan(Object? x) => x is List ? ('${x[0]}', Map<String, Object>.from(x[1] as Map)) : null;
int _warna(Object? x) => int.parse('FF${'$x'.substring(1)}', radix: 16);

/// Satu permainan yang dimainkan langkah demi langkah.
class Lakon {
  Lakon(this.j, Map x)
      : id = '${x['id']}',
        n = '${x['n']}',
        w = _warna(x['w']),
        gb = '${x['gb']}',
        ket = '${x['ket'] ?? ''}',
        tk = '${x['tk'] ?? ''}',
        kaver = x['kaver'] as Map?,
        umum = x['umum'] == 1,
        l = [for (final y in (x['l'] as List?) ?? [x]) j == 'pilah' ? {...(y as Map), 'k': 'pilah', 'u': 'Seret tiap kartu ke keranjang yang benar.'} : y as Map],
        s = [for (final y in (x['s'] as List?) ?? const []) (t: '${(y as Map)['t']}', buka: _tujuan(y['buka'])!)];
  Lakon.simulasi(this.id, this.n, this.w, this.gb, Lakon dari, String k)
      : j = 'sim',
        ket = '',
        tk = '',
        kaver = null,
        umum = dari.umum,
        s = dari.s,
        l = [dari.l.firstWhere((x) => x['k'] == k)];
  final String j, id, n, gb, ket, tk; // tk: kunci video dan artikel terkait
  final int w;
  final bool umum;
  final Map? kaver;
  final List<Map> l;
  final List<({String t, Tujuan buka})> s;

  int get bintang => Petualang.bintang(j, id);
}

typedef LangkahPraktik = ({String g, String n, String ar, String j});
typedef ModulPraktik = ({String id, String n, String ket, String catatan, int w, int fasal, bool depan, bool debu, List<LangkahPraktik> l});
typedef MisiNyata = ({String id, String t, String b, Tujuan? buka});
typedef TantanganTujuh = ({String id, String n, String ket, String gb, int w, ({String t, Tujuan buka}) s, (String, Tujuan)? buka});
typedef AnakTangga = ({int no, int b, String j, String id, int l, String nama, String macam, String gb, int w});
typedef Babak = ({String n, String k, int w});

const poinPraktik = {'tonton': 10, 'urut': 20, 'praktik': 30}, poinMisi = 10, poinJalan = 30, hadiahBabak = 50, poinTantangan = 10, poinTujuh = 50;

abstract final class Petualang {
  static const _alamat = 'hp/petualang';
  static List<Lakon> peta = const [], cerita = const [], pilah = const [], simulasi = const [];
  static Map<String, String> tokoh = const {};
  static List<ModulPraktik> praktik = const [];
  static List<MisiNyata> misi = const [];
  static List<TantanganTujuh> tantangan = const [];
  static List<Babak> babak = const [];
  static List<AnakTangga> tangga = const [];
  static List<(String, List<String>)> kelompok = const []; // tab Belajar
  static Map<String, List<(String, String)>> kataLk = const {}; // kata kunci lembar kerja: (kata, petunjuk)
  static List<({String id, String n, String gb, int w, Map g})> lembarUmum = const []; // lembar kerja bertema umum untuk balita dan anak
  static bool get siap => peta.isNotEmpty;

  static Future<void> muat() async {
    if (siap) return;
    final d = await Berkas.json<Map>(_alamat), bl = await Berkas.json<Map>('hp/belajar');
    if (siap) return;
    kelompok = [for (final x in (bl['kelompok'] as List).cast<List>()) ('${x[0]}', [for (final y in x[1] as List) '$y'])];
    kataLk = {for (final e in (bl['kata'] as Map).entries) '${e.key}': [for (final y in (e.value as List).cast<List>()) ('${y[0]}', '${y[1]}')]};
    lembarUmum = [for (final x in (bl['umum'] as List? ?? const []).cast<Map>()) (id: '${x['id']}', n: '${x['n']}', gb: '${x['gb']}', w: _warna(x['w']), g: x['g'] as Map)];
    List<Lakon> lakon(String k) => [for (final x in d[k] as List) Lakon(k, x as Map)];
    final p = lakon('peta');
    cerita = lakon('cerita');
    pilah = lakon('pilah');
    Lakon dari(String id) => p.firstWhere((x) => x.id == id);
    simulasi = [
      Lakon.simulasi('wudhu', 'Simulasi wudhu', 0xFF1C7FA6, 'air', dari('wudhu'), 'wudhu'),
      Lakon.simulasi('matahari', 'Cari waktu sholat', 0xFFB4530E, 'matahari', dari('waktu'), 'matahari'),
      Lakon.simulasi('sujud', 'Tujuh anggota sujud', 0xFF2F6B8F, 'masjid', dari('gerakan'), 'sujud'),
    ];
    tokoh = Map<String, String>.from(d['tokoh'] as Map);
    praktik = [
      for (final m in (d['praktik'] as List).cast<Map>())
        (
          id: '${m['id']}',
          n: '${m['n']}',
          ket: '${m['ket']}',
          catatan: '${m['catatan'] ?? ''}',
          w: _warna(m['w']),
          fasal: (m['fasal'] as num).toInt(),
          depan: m['depan'] == 1,
          debu: m['debu'] == 1,
          l: [for (final x in (m['langkah'] as List).cast<Map>()) (g: '${x['g']}', n: '${x['n']}', ar: '${x['ar']}', j: '${x['j']}')],
        )
    ];
    misi = [for (final x in (d['misi'] as List).cast<Map>()) (id: '${x['id']}', t: '${x['t']}', b: '${x['b'] ?? ''}', buka: _tujuan(x['buka']))];
    tantangan = [
      for (final x in (d['tantangan'] as List).cast<Map>())
        (
          id: '${x['id']}',
          n: '${x['n']}',
          ket: '${x['ket']}',
          gb: '${x['gb']}',
          w: _warna(x['w']),
          s: (t: '${(x['s'] as Map)['t']}', buka: _tujuan((x['s'] as Map)['buka'])!),
          buka: x['buka'] is List ? ('${(x['buka'] as List)[0]}', _tujuan((x['buka'] as List)[1])!) : null,
        )
    ];
    final bb = (d['babak'] as List).cast<Map>();
    babak = [for (final b in bb) (n: '${b['n']}', k: '${b['k']}', w: _warna(b['w']))];
    peta = p;
    tangga = [
      for (final (bi, b) in bb.indexed)
        for (final (i, x) in (b['l'] as List).cast<List>().indexed) _anak(bi, bi * 6 + i + 1, '${x[0]}', '${x[1]}', x.length > 2 ? (x[2] as num).toInt() : 0, _warna(b['w']))
    ];
  }

  static AnakTangga _anak(int b, int no, String j, String id, int lv, int w) {
    if (j == 'kuis') {
      final t = temaDari(id);
      return (no: no, b: b, j: j, id: id, l: lv, nama: '${t.n}: ${t.lv[lv - 1]}', macam: 'Kuis', gb: 'bintang', w: w);
    }
    final x = cari(j, id);
    return (no: no, b: b, j: j, id: id, l: 0, nama: x.n, macam: const {'peta': 'Petualangan', 'cerita': 'Cerita', 'pilah': 'Pilah kartu', 'sim': 'Simulasi'}[j]!, gb: x.gb, w: w);
  }

  static List<Lakon> daftar(String j) => switch (j) { 'peta' => peta, 'cerita' => cerita, 'sim' => simulasi, _ => pilah };
  static Lakon cari(String j, String id) => daftar(j).firstWhere((x) => x.id == id);

  // ---------- kemajuan ----------
  static Map _m(String k) => (MainKuis.data[k] as Map?) ?? const {};
  static int bintang(String j, String id) => ((_m('pt')['$j.$id'] as num?) ?? 0).toInt();
  static int get selesaiPeta => peta.where((p) => p.bintang > 0).length;

  /// Perhentian berikutnya; null bila semuanya selesai.
  static Lakon? get perhentian => peta.where((p) => p.bintang == 0).firstOrNull;

  /// Mencatat satu permainan selesai: bintang dari jumlah keliru, poin penuh hanya pertama kali.
  static ({int b, int poin, String naik, bool misi}) selesai(Lakon m, int salah) {
    final b = salah == 0 ? 3 : salah <= 2 ? 2 : 1, lama = m.bintang, poin = lama > 0 ? 5 : (m.l.length > 2 ? 20 : 10) + b * 5;
    MainKuis.data['pt'] = {..._m('pt'), '${m.j}.${m.id}': lama > b ? lama : b};
    MainKuis.catatMisi('g');
    final naik = MainKuis.catatMain(poin);
    return (b: b, poin: poin, naik: naik, misi: MainKuis.klaimMisi());
  }

  // ---------- Tangga Juara ----------
  static int bintangTangga(AnakTangga x) => x.j == 'kuis' ? MainKuis.bintang(x.id, x.l) : bintang(x.j, x.id);
  static bool sudah(AnakTangga x) => bintangTangga(x) > 0;
  static AnakTangga? get tanggaKini => tangga.where((x) => !sudah(x)).firstOrNull;
  static bool terbuka(AnakTangga x) => x.no == 1 || sudah(tangga[x.no - 2]);
  static int get jumlahTangga => tangga.where(sudah).length;

  /// Anak tangga berikutnya bila permainan yang baru selesai bagian dari tangga.
  static AnakTangga? sesudah(String j, String id) {
    final i = tangga.indexWhere((x) => x.j == j && x.id == id);
    return i < 0 ? null : tangga.skip(i + 1).where((x) => !sudah(x)).firstOrNull;
  }

  /// Hadiah sekali untuk setiap babak yang tuntas; mengembalikan nama babaknya.
  static List<String> klaimBabak() {
    final ada = [...((MainKuis.data['tgb'] as List?) ?? const [])], baru = <String>[];
    for (final (i, b) in babak.indexed) {
      if (ada.contains(i) || !tangga.where((x) => x.b == i).every(sudah)) continue;
      ada.add(i);
      baru.add(b.n);
      MainKuis.data['tgb'] = [...ada];
      MainKuis.catatMain(hadiahBabak);
    }
    return baru;
  }

  // ---------- tantangan 7 hari ----------
  static ({TantanganTujuh t, List<String> h})? get tujuh {
    final d = MainKuis.data['tt'] as Map?, t = d == null ? null : tantangan.where((x) => x.id == d['id']).firstOrNull;
    return t == null ? null : (t: t, h: [for (final x in (d!['h'] as List?) ?? const []) '$x']);
  }

  static List<String> get tujuhSelesai => [for (final x in (MainKuis.data['ttOk'] as List?) ?? const []) '$x'];
  static void mulaiTujuh(String? id) {
    MainKuis.data['tt'] = id == null ? null : {'id': id, 'h': <String>[]};
    MainKuis.simpan();
  }

  /// Menandai hari ini; true bila tujuh hari genap.
  static bool tandaiTujuh() {
    final x = tujuh, k = L.today();
    if (x == null || x.h.contains(k) || x.h.length >= 7) return false;
    final h = [...x.h, k], genap = h.length == 7;
    MainKuis.data['tt'] = {'id': x.t.id, 'h': h};
    if (genap) MainKuis.data['ttOk'] = {...tujuhSelesai, x.t.id}.toList();
    MainKuis.catatMain(poinTantangan + (genap ? poinTujuh : 0));
    return genap;
  }

  /// 1 bila tantangan yang berjalan belum ditandai hari ini.
  static int get sisaTujuh {
    final d = MainKuis.data['tt'] as Map?, h = (d?['h'] as List?) ?? const [];
    return d != null && h.length < 7 && !h.contains(L.today()) ? 1 : 0;
  }

  // ---------- praktik ibadah ----------
  static List<ModulPraktik> get modul => const {'balita', 'anak'}.contains(MainKuis.mode) ? [for (final m in praktik) if (m.id != 'jenazah') m] : praktik;
  static ModulPraktik modulDari(String id) => praktik.firstWhere((m) => m.id == id);
  static bool sudahPraktik(String id, String k) => (_m('prak')[id] as Map?)?[k] == 1;

  /// Poin tahap ini, hanya pertama kali.
  static int tandaiPraktik(String id, String k) {
    if (sudahPraktik(id, k)) return 0;
    MainKuis.data['prak'] = {..._m('prak'), id: {...((_m('prak')[id] as Map?) ?? const {}), k: 1}};
    MainKuis.catatMain(poinPraktik[k]!);
    return poinPraktik[k]!;
  }

  // ---------- misi nyata dan jalan hari ini ----------
  static int get _hariKe => DateTime.parse('${L.today()}T00:00:00Z').millisecondsSinceEpoch ~/ 86400000;
  static List<MisiNyata> get misiHariIni => acakDaftar(misi, _hariKe * 7919 + 17).take(3).toList();
  static List<String> get misiSudah => _m('nyata')['t'] == L.today() ? [for (final x in (_m('nyata')['ids'] as List?) ?? const []) '$x'] : const [];
  static void tandaiMisi(String id) {
    if (misiSudah.contains(id)) return;
    MainKuis.data['nyata'] = {'t': L.today(), 'ids': [...misiSudah, id]};
    MainKuis.catatMain(poinMisi);
  }

  static Map<String, Object?> get _jalan {
    final j = _m('jalan');
    if (j['t'] == L.today()) return Map<String, Object?>.from(j);
    final l = modul;
    return {'t': L.today(), 'm': j.isEmpty ? 'wudhu' : l[_hariKe % l.length].id};
  }

  static ModulPraktik get modulHariIni => modulDari('${_jalan['m']}');
  static bool jalan(String k) => _jalan[k] == 1;
  static void tandaiJalan(String k) {
    MainKuis.data['jalan'] = {..._jalan, k: 1};
    MainKuis.simpan();
    if (k == 'belajar') tandaiPraktik('${_jalan['m']}', 'tonton');
  }

  /// Empat langkah: belajar, cek, main, misi nyata.
  static List<bool> get langkahJalan => [jalan('belajar'), jalan('cek'), MainKuis.nilaiMisi('g') > 0 || MainKuis.nilaiMisi('l') > 0, misiSudah.isNotEmpty];

  /// Hadiah sekali sehari saat keempat langkah selesai.
  static bool klaimJalan() {
    if (jalan('ok') || langkahJalan.contains(false)) return false;
    tandaiJalan('ok');
    MainKuis.catatMain(poinJalan);
    return true;
  }
}
