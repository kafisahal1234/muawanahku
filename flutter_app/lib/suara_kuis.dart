// Suara Games Islami (src/kuis_suara.js): bunyi permainan, musik, suara orang (rekaman), dan bacaan ayat.
// Berkasnya diunduh sendiri saat pertama dipakai lalu tersimpan di HP. Tanpa internet: diam, permainannya tetap jalan.
import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:audio_session/audio_session.dart';
import 'package:flutter/services.dart';
import 'package:just_audio/just_audio.dart';

import 'alat_layar.dart';
import 'berkas.dart';
import 'hp.dart';
import 'kembali.dart';
import 'material.dart';
import 'murottal.dart';
import 'tema.dart';

/// Sidik teks: nama berkas rekaman suara orang, sama dengan web.
String sidikKata(String t) {
  final s = t.toLowerCase().replaceAll(RegExp('[^a-z0-9]+'), ' ').trim();
  var a = 5381, b = 52711;
  for (final c in s.codeUnits) {
    a = ((a * 33) ^ c) & 0xFFFFFFFF;
    b = (b * 31 + c) & 0xFFFFFFFF;
  }
  return a.toRadixString(36) + (b % 46656).toRadixString(36);
}

String idTokoh(String s, String t) => sidikKata('v $s $t');

const _bawaan = <String, Object?>{'on': 1, 'musik': 1, 'bicara': 1, 'efek': 1, 'ayat': 1, 'vMusik': 0.6, 'vBicara': 1.0, 'vEfek': 0.8};
const _keras = <String, double>{'ketuk': .55, 'pilih': .8, 'batal': .7, 'salah': .7, 'kurang': .7, 'tingkat': 1, 'kartu': .6, 'geser': .6, 'daun': .7, 'lebah': .6, 'siram': .6, 'runtun': .95, 'letus': .95, 'kata': .8, 'petik': .85, 'bintang': .85};

abstract final class SuaraKuis {
  static const _kunci = 'mq:kuis-suara', _asal = 'https://login.muawanahqu.com/suara/';
  static final berubah = ValueNotifier(0);

  /// Ayat yang sedang dibacakan qari.
  static final ayatMain = ValueNotifier<(int, int)?>(null);

  static bool get _uji => Berkas.uji;

  // ---------- pilihan ----------
  static Map<String, Object?> get pilihan => {..._bawaan, ...Hp.peta(_kunci)};
  static bool nyala(String k) => pilihan[k] == 1 || pilihan[k] == true;
  static bool aktif(String k) => nyala('on') && nyala(k);
  static double volume(String k) => ((pilihan[k] as num?) ?? 1).toDouble().clamp(0, 1).toDouble();
  static void atur(Map<String, Object?> x) {
    Hp.tulis(_kunci, {...pilihan, ...x});
    if (!aktif('ayat')) hentiAyat();
    if (!aktif('bicara')) hentiBicara();
    _aturMusik();
    berubah.value++;
  }

  static bool get _tenang => ayatMain.value != null || Murottal.kini.value.main;

  // ---------- berkas ----------
  static final _jalan = <String, Future<String?>>{};
  static Future<String?> _ambil(String f) => _jalan[f] ??= () async {
        final b = File('${(await Berkas.folder('suara-kuis')).path}/${f.replaceAll('/', '_')}');
        if (!b.existsSync()) await Berkas.unduh(Uri.parse('$_asal$f'), b);
        return b.path;
      }().then<String?>((x) => x).catchError((Object e) {
        _jalan.remove(f);
        return null;
      });

  /// Menyiapkan pemutar untuk diputar dari awal. Pemutar yang suaranya sudah habis masih menganggap dirinya berputar: tanpa dijeda
  /// dulu, `play()` langsung selesai, sehingga musik kembali di tengah kalimat dan kalimat berikutnya memotong yang sekarang.
  static Future<void> _dariAwal(AudioPlayer p, Future<Object?> Function()? muat, double v) async {
    if (p.playing) await p.pause();
    if (muat != null) {
      await muat();
    } else {
      await p.seek(Duration.zero);
    }
    await p.setVolume(v);
  }

  static Future<void>? _sesi;
  static Future<void> _siapkanSesi() => _sesi ??= AudioSession.instance.then((s) => s.configure(const AudioSessionConfiguration.music())).catchError((Object e) => debugPrint('sesi suara: $e'));

  // ---------- bunyi ----------
  // tiap bunyi yang sering dipakai tetap siap di pemutarnya sendiri, jadi ketukan langsung terdengar; paling banyak enam
  static final _efek = <String, AudioPlayer>{};
  static const _semuaEfek = ['ketuk', 'pilih', 'benar0', 'salah', 'benar1', 'benar2', 'benar3', 'benar4', 'batal', 'kata', 'petik', 'bintang', 'lulus1', 'lulus2', 'lulus3', 'kurang', 'tingkat', 'runtun', 'kartu', 'geser', 'daun', 'lebah', 'siram', 'letus'];

  /// [i] memilih nada untuk bunyi bertingkat (benar beruntun, bintang ke-n).
  static Future<void> bunyi(String n, [int i = 0, int jedaMs = 0]) async {
    if (_uji || !aktif('efek') || _tenang) return;
    final (f, v) = switch (n) { 'benar' => ('benar${(i - 1).clamp(0, 4)}', .9), 'lulus' => ('lulus${i.clamp(1, 3)}', 1.0), _ => (n, _keras[n] ?? .7) };
    if (const {'lulus', 'tingkat', 'kurang'}.contains(n)) _redamMusik(jedaMs + 3200);
    final jam = Stopwatch()..start(), b = await _ambil('efek/$f.mp3');
    if (b == null || _tenang) return;
    if (jam.elapsedMilliseconds > 500 + jedaMs) return; // bunyi yang terlambat lebih baik tidak ada
    try {
      final lama = _efek.remove(f), p = lama ?? AudioPlayer(handleInterruptions: false, handleAudioSessionActivation: false);
      _efek[f] = p; // yang baru dipakai pindah ke belakang
      if (_efek.length > 6) unawaited(_efek.remove(_efek.keys.first)!.dispose());
      await _dariAwal(p, lama == null ? () => p.setFilePath(b) : null, v * volume('vEfek'));
      final sisa = jedaMs - jam.elapsedMilliseconds;
      if (sisa > 0) await Future<void>.delayed(Duration(milliseconds: sisa));
      if (!_latar) unawaited(p.play());
    } catch (e) {
      debugPrint('bunyi $n: $e');
    }
  }

  // ---------- musik: "rumah" (menu), "main" (sedang bermain), "adik" (balita) ----------
  static final _mau = <(Object, String)>[];
  static AudioPlayer? _musik;
  static String _lagu = '';
  static bool _latar = false;

  static void mulaiLayar(Object tanda, String lagu) {
    _mau
      ..removeWhere((x) => x.$1 == tanda)
      ..add((tanda, lagu));
    _aturMusik();
    unawaited(_muatKata());
    unawaited(_siapkanEfek());
  }

  static bool _sudahSiap = false;

  /// Bunyi permainan diunduh lebih dulu satu per satu, supaya yang pertama pun langsung terdengar.
  static Future<void> _siapkanEfek() async {
    if (_uji || _sudahSiap || !aktif('efek')) return;
    _sudahSiap = true;
    for (final x in _semuaEfek) {
      if (await _ambil('efek/$x.mp3') == null) {
        _sudahSiap = false; // tanpa sinyal: dicoba lagi di layar permainan berikutnya
        return;
      }
    }
  }

  static void akhiriLayar(Object tanda) {
    _mau.removeWhere((x) => x.$1 == tanda);
    // sebentar ditunggu: layar kuis berikutnya memakai musik yang sama
    Timer(const Duration(milliseconds: 300), () {
      _aturMusik();
      if (_mau.isEmpty) {
        hentiAyat();
        hentiBicara();
      }
    });
  }

  static void latar(bool v) {
    if (_latar == v) return;
    _latar = v;
    if (v) {
      hentiAyat();
      hentiBicara();
    }
    _aturMusik();
  }

  // Musik diam penuh selama ada yang berbicara, dan baru kembali sesaat sesudah kalimat terakhir supaya tidak putus-putus.
  static int _rangkaian = 0; // beberapa kalimat berurutan: musik tetap diam di sela-selanya
  static DateTime _diam = DateTime(2000), _redam = DateTime(2000);
  static Timer? _kembali, _pudar;
  static double _v = 0;

  static void _tahanMusik(int ms) {
    final a = DateTime.now().add(Duration(milliseconds: ms));
    if (a.isAfter(_diam)) _diam = a;
    _aturMusik();
  }

  /// Musik dipelankan saat ada bunyi kemenangan.
  static void _redamMusik(int ms) {
    final a = DateTime.now().add(Duration(milliseconds: ms));
    if (a.isAfter(_redam)) _redam = a;
    _aturMusik();
  }

  /// Naik perlahan, turun cepat; tidak pernah melompat.
  static void _keVolume(double v) {
    _pudar?.cancel();
    final p = _musik;
    if (p == null || (v - _v).abs() < .005) return;
    final langkah = v < _v ? .12 : .025;
    _pudar = Timer.periodic(const Duration(milliseconds: 30), (t) {
      _v = v < _v ? max(v, _v - langkah) : min(v, _v + langkah);
      p.setVolume(_v);
      if (_v == v) t.cancel();
    });
  }

  static const _putaran = {'rumah': 128 * 60 / 116, 'main': 128 * 60 / 136, 'adik': 128 * 60 / 104}; // detik, sama dengan web
  static String _dimuat = '';

  static Future<void> _aturMusik() async {
    if (_uji) return;
    final l = _mau.isEmpty ? '' : _mau.last.$2;
    if (l.isEmpty || !aktif('musik') || _tenang || _latar) {
      _lagu = '';
      _pudar?.cancel();
      _v = 0;
      try {
        await _musik?.pause();
      } catch (_) {}
      return;
    }
    final kini = DateTime.now(), diam = _bicara || _rangkaian > 0 || kini.isBefore(_diam), redam = kini.isBefore(_redam);
    _kembali?.cancel();
    final tunggu = [if (kini.isBefore(_diam)) _diam, if (redam) _redam];
    if (tunggu.isNotEmpty) _kembali = Timer(tunggu.reduce((a, b) => a.isBefore(b) ? a : b).difference(kini) + const Duration(milliseconds: 20), _aturMusik);
    final v = (const {'rumah': .42, 'main': .3, 'adik': .4}[l]! * 1.4 * volume('vMusik') * (diam ? 0 : redam ? .35 : 1)).clamp(0, 1).toDouble();
    try {
      if (_lagu == l) return _keVolume(v);
      _lagu = l;
      final b = await _ambil('musik/$l.mp3');
      if (_lagu != l) return;
      if (b == null) {
        _lagu = '';
        return;
      }
      await _siapkanSesi();
      final p = _musik ??= AudioPlayer();
      if (_dimuat != l) {
        await p.pause();
        _dimuat = '';
        // hanya bagian lagunya yang diulang; senyap di awal dan akhir berkas membuat musik terdengar tersendat setiap putaran
        await p.setAudioSource(ClippingAudioSource(start: const Duration(milliseconds: 300), end: Duration(milliseconds: 300 + (_putaran[l]! * 1000).round()), child: AudioSource.file(b)));
        await p.setLoopMode(LoopMode.one);
        _dimuat = l;
      }
      if (_lagu != l) return;
      await p.setVolume(_v = 0);
      unawaited(p.play());
      unawaited(_aturMusik()); // keadaan bisa berubah selama memuat
    } catch (e) {
      _lagu = _dimuat = '';
      debugPrint('musik: $e');
    }
  }

  // ---------- suara orang ----------
  static Map<String, Object?>? _kata;
  static Future<void>? _muat;
  static final _jadwal = <String, List<String>>{}, _akhir = <String, String>{};
  static AudioPlayer? _orang;
  static bool _bicara = false;
  static int _no = 0;

  static Future<void> _muatKata() => _uji || _kata != null ? Future.value() : _muat ??= () async {
        try {
          final l = ((await Berkas.json<Map>('suara/kata.json'))['l'] as Map).cast<String, Object?>();
          for (final e in l.entries) {
            final k = (e.value as Map?)?['k'];
            if (k is String) (_jadwal[k] ??= []).add(e.key);
          }
          _kata = l;
          berubah.value++;
        } catch (e) {
          debugPrint('kata: $e');
        } finally {
          _muat = null;
        }
      }();

  /// Kalimat ini ada rekamannya.
  static bool ada(String? t) => t != null && (_kata?.containsKey(sidikKata(t)) ?? false);
  static bool get _boleh => !_uji && aktif('bicara') && !_tenang && !_latar;

  static void hentiBicara() {
    _no++;
    if (!_bicara) return;
    _bicara = false;
    _orang?.pause();
    _tahanMusik(400);
  }

  static Future<bool> _putarKata(String id, int jedaMs) async {
    hentiBicara();
    final no = ++_no, b = await _ambil('kata/$id.mp3');
    if (b == null || no != _no || !_boleh) return false;
    if (jedaMs > 0) await Future<void>.delayed(Duration(milliseconds: jedaMs));
    if (no != _no || !_boleh) return false;
    try {
      final p = _orang ??= AudioPlayer();
      _bicara = true;
      unawaited(_aturMusik());
      await _siapkanSesi();
      await _dariAwal(p, () => p.setFilePath(b), volume('vBicara'));
      if (no != _no || !_boleh) return false;
      await p.play(); // selesai saat kalimatnya habis atau dijeda
      return no == _no;
    } catch (e) {
      debugPrint('bicara: $e');
      return false;
    } finally {
      if (no == _no) {
        _bicara = false;
        _tahanMusik(650);
      }
    }
  }

  /// Mengucapkan satu kalimat yang ada rekamannya; selesai saat kalimatnya habis.
  static Future<bool> bicara(String? t, [int jedaMs = 0]) async => t != null && _boleh && ada(t) ? _putarKata(sidikKata(t), jedaMs) : false;

  /// Membacakan beberapa kalimat berurutan; yang belum ada rekamannya dilewati. Hasilnya fungsi untuk menghentikan.
  static VoidCallback urut(List<String> l, [int tundaMs = 0]) {
    hentiBicara();
    var mati = false;
    Future<void> jalan() async {
      await _muatKata();
      if (tundaMs > 0) await Future<void>.delayed(Duration(milliseconds: tundaMs));
      final id = [for (final x in l) if (ada(x)) sidikKata(x)];
      _rangkaian++;
      try {
        for (final (i, x) in id.indexed) {
          if (mati || !_boleh) return;
          if (i + 1 < id.length) unawaited(_ambil('kata/${id[i + 1]}.mp3')); // yang berikutnya disiapkan dulu
          await _putarKata(x, 120);
        }
      } finally {
        _rangkaian--;
        _tahanMusik(300);
      }
    }

    if (_boleh) unawaited(jalan());
    return () {
      mati = true;
      hentiBicara();
    };
  }

  /// Membacakan dialog cerita baris demi baris dengan suara tiap tokoh. [kini] dipanggil saat baris mulai, lalu -1 saat selesai.
  /// Tanpa rekaman, teksnya tetap berganti dengan jeda yang cukup untuk dibaca. Hasilnya fungsi untuk menghentikan.
  static VoidCallback dialog(List<(String, String)> l, void Function(int) kini) {
    hentiBicara();
    var mati = false, menahan = false;
    Timer? t;
    void lepas() {
      if (menahan) {
        menahan = false;
        _rangkaian--;
        _tahanMusik(650);
      }
    }

    Future<void> baris(int i) async {
      if (mati) return;
      if (i >= l.length) {
        lepas();
        return kini(-1);
      }
      kini(i);
      final (s, x) = l[i];
      final id = idTokoh(s, x);
      if (l.elementAtOrNull(i + 1) case (final s2, final x2)) {
        if (_boleh && (_kata?.containsKey(idTokoh(s2, x2)) ?? false)) unawaited(_ambil('kata/${idTokoh(s2, x2)}.mp3'));
      }
      final ada = _boleh && (_kata?.containsKey(id) ?? false) && await _putarKata(id, 50);
      if (!mati) t = Timer(Duration(milliseconds: ada ? 260 : 700 + x.length * 55), () => baris(i + 1));
    }

    unawaited(_muatKata().then((_) {
      if (!mati && _boleh && l.any((x) => _kata?.containsKey(idTokoh(x.$1, x.$2)) ?? false)) {
        menahan = true;
        _rangkaian++;
      }
      return baris(0);
    }));
    return () {
      mati = true;
      t?.cancel();
      lepas();
      hentiBicara();
    };
  }

  /// Sorakan acak dari satu kelompok (benar, runtun, salah, mulai, menang, selesai, gagal, naik, lagi, surah).
  static void sorak(String k, [int jedaMs = 0]) {
    final l = _jadwal[k];
    if (l == null || !_boleh) return;
    final p = [for (final x in l) if (x != _akhir[k]) x], id = (p.isEmpty ? l : p)[Random().nextInt(p.isEmpty ? l.length : p.length)];
    _akhir[k] = id;
    unawaited(_putarKata(id, jedaMs));
  }

  static void sorakBenar(int run) {
    if (run >= 3 && run.isOdd) {
      sorak('runtun', 300);
    } else if (run == 1 || Random().nextDouble() < .6) {
      sorak('benar', 250);
    }
  }

  static void semangat() => sorak('salah', 300);

  // ---------- bacaan qari ----------
  static AudioPlayer? _qari;
  static int _noQ = 0;
  static Timer? _nanti;

  static void hentiAyat() {
    _noQ++;
    _nanti?.cancel();
    if (ayatMain.value == null) return;
    ayatMain.value = null;
    _qari?.pause();
    _tahanMusik(650);
  }

  /// Membacakan satu ayat; false bila tidak ada sinyal.
  static Future<bool> bacaAyat(int s, int a) async {
    hentiAyat();
    hentiBicara();
    if (_uji) return false;
    if (Murottal.kini.value.main) Murottal.jeda();
    final no = ++_noQ;
    ayatMain.value = (s, a);
    unawaited(_aturMusik());
    try {
      await SuaraHp.siapkan();
      final b = SuaraHp.berkas(qoriKini.id, nomorAyat(s, a)), p = _qari ??= AudioPlayer();
      await _siapkanSesi();
      await _dariAwal(p, () => b != null ? p.setFilePath(b) : p.setUrl('${alamatSuara(qoriKini, s, a)}'), 1);
      if (no != _noQ) return true;
      await p.play();
      if (no == _noQ) hentiAyat();
      return true;
    } catch (e) {
      debugPrint('ayat: $e');
      if (no == _noQ) hentiAyat();
      return false;
    }
  }

  /// Otomatis setelah menjawab, bila pilihannya menyala.
  static void bacaNanti(int s, int a, [int ms = 850]) {
    if (_uji || !aktif('ayat') || Murottal.kini.value.main) return;
    _nanti?.cancel();
    _nanti = Timer(Duration(milliseconds: ms), () => bacaAyat(s, a));
  }

  static void getar([bool kuat = false]) => kuat ? HapticFeedback.mediumImpact() : HapticFeedback.lightImpact();
}

/// Dipasang di setiap layar permainan: musik mulai saat layarnya tampil dan berhenti saat tertutup layar lain.
class SuasanaKuis extends StatefulWidget {
  const SuasanaKuis({super.key, required this.lagu, required this.child});
  final String lagu;
  final Widget child;

  @override
  State<SuasanaKuis> createState() => _SuasanaKuisState();
}

class _SuasanaKuisState extends State<SuasanaKuis> with WidgetsBindingObserver {
  bool tampil = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  void _atur(bool v) {
    if (v) {
      SuaraKuis.mulaiLayar(this, widget.lagu);
    } else if (tampil) {
      SuaraKuis.akhiriLayar(this);
    }
    tampil = v;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final v = TickerMode.of(context); // false = tertutup penuh oleh layar lain
    if (v != tampil) _atur(v);
  }

  @override
  void didUpdateWidget(SuasanaKuis lama) {
    super.didUpdateWidget(lama);
    if (lama.lagu != widget.lagu && tampil) _atur(true);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState s) => SuaraKuis.latar(s != AppLifecycleState.resumed);

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _atur(false);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// Tombol pengeras suara di kepala layar permainan.
class TombolSuaraKuis extends StatelessWidget {
  const TombolSuaraKuis({super.key, this.warna = Colors.white});
  final Color warna;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: SuaraKuis.berubah,
        builder: (context, _, __) => IconButton(
          key: const Key('kuis-suara'),
          tooltip: SuaraKuis.nyala('on') ? 'Atur suara' : 'Suara mati, atur suara',
          onPressed: () {
            SuaraKuis.bunyi('ketuk');
            aturSuaraKuis(context);
          },
          icon: Icon(SuaraKuis.nyala('on') ? Icons.volume_up_outlined : Icons.volume_off_outlined, color: warna),
        ),
      );
}

const _saklar = [
  ('musik', 'Musik', 'Lagu riang, berhenti sendiri saat ada yang dibacakan', 'vMusik'),
  ('bicara', 'Suara orang', 'Membacakan soal, bercerita, dan bersorak', 'vBicara'),
  ('efek', 'Bunyi permainan', 'Ketukan, lonceng, terompet, dan tepuk tangan', 'vEfek'),
  ('ayat', 'Bacaan ayat otomatis', 'Dibacakan qari setelah menjawab. Perlu sinyal, kecuali sudah diunduh', ''),
];

Future<void> aturSuaraKuis(BuildContext context) => lembar<void>(context, 'Suara permainan', (c, set) {
      Widget saklar(String k, String n, String ket, bool on, void Function(bool) f) => SwitchListTile(
            key: Key('suara-$k'),
            contentPadding: EdgeInsets.zero,
            value: on,
            onChanged: (v) => set(() => f(v)),
            title: Text(n, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            subtitle: Text(ket, style: const TextStyle(fontSize: 13, color: Warna.redup)),
          );
      return [
        saklar('on', 'Semua suara', SuaraKuis.nyala('on') ? 'Matikan untuk main tanpa suara' : 'Sekarang tanpa suara', SuaraKuis.nyala('on'), (v) {
          SuaraKuis.atur({'on': v ? 1 : 0});
          if (v) SuaraKuis.bunyi('bintang');
        }),
        for (final (k, n, ket, v) in _saklar) ...[
          saklar(k, n, ket, SuaraKuis.aktif(k), (x) {
            SuaraKuis.atur(SuaraKuis.nyala('on') ? {k: x ? 1 : 0} : {'on': 1, for (final s in _saklar) s.$1: s.$1 == k ? 1 : 0});
            if (k == 'bicara') {
              SuaraKuis.sorak('mulai');
            } else {
              SuaraKuis.bunyi('pilih');
            }
          }),
          if (v.isNotEmpty && SuaraKuis.aktif(k))
            Row(children: [
              const Text('Pelan', style: TextStyle(fontSize: 13, color: Warna.redup)),
              Expanded(
                child: TanpaGeserKembali(child: Slider(
                  value: SuaraKuis.volume(v),
                  divisions: 20,
                  semanticFormatterCallback: (x) => '${(x * 100).round()} persen',
                  onChanged: (x) => set(() => SuaraKuis.atur({v: x})),
                  onChangeEnd: (_) => k == 'bicara' ? SuaraKuis.sorak('benar') : k == 'efek' ? SuaraKuis.bunyi('bintang') : null,
                )),
              ),
              SizedBox(width: 44, child: Text('${(SuaraKuis.volume(v) * 100).round()}%', textAlign: TextAlign.right, style: const TextStyle(fontWeight: FontWeight.w700))),
            ]),
        ],
        const Catatan('Keras-pelan keseluruhan tetap mengikuti tombol volume HP. Bunyinya diunduh sekali saat pertama dipakai, lalu tersimpan di HP.'),
      ];
    });

/// Membacakan soal; hanya tampil bila ada rekamannya.
class TombolBacakan extends StatelessWidget {
  const TombolBacakan(this.teks, {super.key});
  final String teks;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: SuaraKuis.berubah,
        builder: (context, _, __) => !SuaraKuis.ada(teks)
            ? const SizedBox.shrink()
            : Padding(
                padding: const EdgeInsets.only(top: 8),
                child: TextButton.icon(
                  onPressed: () {
                    if (!SuaraKuis.nyala('on')) {
                      SuaraKuis.atur({'on': 1, 'musik': 0, 'efek': 0, 'ayat': 0, 'bicara': 1});
                    } else if (!SuaraKuis.nyala('bicara')) {
                      SuaraKuis.atur({'bicara': 1});
                    }
                    SuaraKuis.bicara(teks);
                  },
                  icon: const Icon(Icons.volume_up_outlined, size: 19),
                  label: const Text('Bacakan'),
                  style: TextButton.styleFrom(foregroundColor: Colors.white, backgroundColor: const Color(0x2EFFFFFF), minimumSize: const Size(0, 44), padding: const EdgeInsets.symmetric(horizontal: 16), textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                ),
              ),
      );
}

/// Mendengarkan satu ayat dari qari pilihan.
class TombolAyat extends StatefulWidget {
  const TombolAyat(this.s, this.a, {super.key, this.label = 'Dengarkan'});
  final int s, a;
  final String label;

  @override
  State<TombolAyat> createState() => _TombolAyatState();
}

class _TombolAyatState extends State<TombolAyat> {
  bool gagal = false;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: SuaraKuis.ayatMain,
        builder: (context, v, _) {
          final main = v == (widget.s, widget.a);
          return OutlinedButton.icon(
            onPressed: () async {
              setState(() => gagal = false);
              if (main) return SuaraKuis.hentiAyat();
              final jadi = await SuaraKuis.bacaAyat(widget.s, widget.a);
              if (!jadi && mounted) setState(() => gagal = true);
            },
            icon: Icon(main ? Icons.stop : Icons.volume_up_outlined, size: 20),
            label: Text(main ? 'Hentikan' : gagal ? 'Perlu sinyal' : widget.label),
            style: OutlinedButton.styleFrom(minimumSize: const Size(0, 46), backgroundColor: Warna.kartu, foregroundColor: Warna.hijau, textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
          );
        },
      );
}
