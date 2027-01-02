// Murottal: diputar per ayat berurutan supaya sorotan ayat selalu tepat, lanjut antar-surah, dan tetap berbunyi saat HP
// terkunci. Ayat yang sudah disimpan diputar dari HP, sisanya dialirkan dari internet. Menyimpan suara selalu pilihan
// pengguna (per surah, per juz, atau semua), tidak pernah otomatis.
import 'dart:async';
import 'dart:io';

import 'package:audio_service/audio_service.dart';
import 'package:audio_session/audio_session.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:just_audio/just_audio.dart';
import 'package:path_provider/path_provider.dart';

import 'berkas.dart';
import 'hp.dart';
import 'murottal_ulang.dart';
import 'quran.dart';
import 'quran_meta.dart';

typedef Qori = ({String id, String nama, String ket, String folder, String? islamic, String quranCom, int mb});

const daftarQori = <Qori>[
  (id: 'alafasy', nama: 'Mishary Rasyid Alafasy', ket: '', folder: 'Alafasy_64kbps', islamic: 'ar.alafasy', quranCom: 'Alafasy', mb: 560),
  (id: 'ghamdi', nama: "Sa'ad Al-Ghamidi", ket: '', folder: 'Ghamadi_40kbps', islamic: null, quranCom: 'Ghamadi', mb: 290),
  (id: 'husary', nama: 'Mahmoud Khalil Al-Husary', ket: 'Pelan & tartil, cocok untuk menghafal', folder: 'Husary_64kbps', islamic: 'ar.husary', quranCom: 'Husary', mb: 710),
];

Qori get qoriKini => daftarQori.firstWhere((q) => q.id == AturQuran.qori, orElse: () => daftarQori.first);
Qori qoriId(String id) => daftarQori.firstWhere((q) => q.id == id);

final List<int> _awal = [
  0,
  ...() {
    var n = 0;
    return [for (final s in daftarSurah) n += s.ayat];
  }(),
];
final int totalAyat = _awal.last;
int nomorAyat(int s, int a) => _awal[s - 1] + a;
Ayat ayatNomor(int n) {
  var s = 1;
  while (_awal[s] < n) {
    s++;
  }
  return (s, n - _awal[s - 1]);
}

(int, int) rentangSurah(int s) => (nomorAyat(s, 1), nomorAyat(s, jumlahAyat(s)));
(int, int) rentangJuz(int j) => (nomorAyat(awalJuz[j - 1].$1, awalJuz[j - 1].$2), j < 30 ? nomorAyat(awalJuz[j].$1, awalJuz[j].$2) - 1 : totalAyat);

String _tiga(int n) => '$n'.padLeft(3, '0');
List<Uri> _sumber(Qori q, int s, int a) => [
      Uri.parse('https://everyayah.com/data/${q.folder}/${_tiga(s)}${_tiga(a)}.mp3'),
      if (q.islamic != null) Uri.parse('https://cdn.islamic.network/quran/audio/64/${q.islamic}/${nomorAyat(s, a)}.mp3'),
      Uri.parse('https://verses.quran.com/${q.quranCom}/mp3/${_tiga(s)}${_tiga(a)}.mp3'),
    ];

Uri alamatSuara(Qori q, int s, int a) => _sumber(q, s, a).first;

String mb(num byte) {
  final x = byte / 1e6;
  return x >= 1000 ? '${(x / 1000).toStringAsFixed(1).replaceAll('.', ',')} GB' : x < 1 && x > 0 ? '1 MB' : '${x.round()} MB';
}

// ---------- suara tersimpan di HP ----------

typedef StatusUnduh = ({bool jalan, String qori, int dari, int sampai, int selesai, int total, int byte, String galat});

abstract final class SuaraHp {
  static const _diam = (jalan: false, qori: '', dari: 0, sampai: 0, selesai: 0, total: 0, byte: 0, galat: '');
  static final status = ValueNotifier<StatusUnduh>(_diam);

  /// Berubah setiap kali daftar suara tersimpan berubah.
  static final berubah = ValueNotifier(0);
  static final _ada = <String, Map<int, int>>{};
  static final _jalur = <String, String>{};
  static bool _batal = false;

  static Future<void> siapkan() async {
    for (final q in daftarQori) {
      if (_ada.containsKey(q.id)) continue;
      final d = await Berkas.folder('murottal/${q.id}'), isi = <int, int>{};
      await for (final f in d.list()) {
        final n = int.tryParse(f.path.split('/').last.replaceAll('.mp3', ''));
        if (n != null && f is File) isi[n] = await f.length();
      }
      _jalur[q.id] = d.path;
      _ada[q.id] = isi;
    }
    berubah.value++;
  }

  static bool siap(String q) => _ada.containsKey(q);
  static String? berkas(String q, int n) => _ada[q]?.containsKey(n) ?? false ? '${_jalur[q]}/$n.mp3' : null;

  static ({int n, int total, int byte}) hitung(String q, [int dari = 1, int? sampai]) {
    final akhir = sampai ?? totalAyat, m = _ada[q] ?? const <int, int>{};
    var n = 0, b = 0;
    m.forEach((k, v) {
      if (k >= dari && k <= akhir) {
        n++;
        b += v;
      }
    });
    return (n: n, total: akhir - dari + 1, byte: b);
  }

  static bool lengkap(String q, (int, int) r) {
    final h = hitung(q, r.$1, r.$2);
    return h.n == h.total;
  }

  static int surahLengkap(String q) {
    final m = _ada[q];
    if (m == null || m.isEmpty) return 0;
    return [for (var s = 1; s <= 114; s++) if (lengkap(q, rentangSurah(s))) s].length;
  }

  static void jeda() => _batal = true;

  /// Menyimpan ayat nomor [dari] sampai [sampai]. Yang sudah ada tidak diunduh lagi. True bila selesai semua.
  static Future<bool> unduh(Qori q, int dari, int sampai) async {
    if (status.value.jalan) return false;
    await siapkan();
    final milik = _ada[q.id]!;
    final antre = [
      if (!milik.containsKey(1)) 1, // basmalah dipakai di awal hampir semua surah
      for (var n = dari; n <= sampai; n++)
        if (n != 1 && !milik.containsKey(n)) n,
    ];
    _batal = false;
    var i = 0, selesai = 0, byte = 0, galat = '';
    void kabar(bool jalan) => status.value = (jalan: jalan, qori: q.id, dari: dari, sampai: sampai, selesai: selesai, total: antre.length, byte: byte, galat: galat);
    kabar(true);
    Future<void> pekerja() async {
      while (i < antre.length && !_batal && galat.isEmpty) {
        final n = antre[i++], f = File('${_jalur[q.id]}/$n.mp3');
        final (s, a) = ayatNomor(n);
        var b = 0;
        for (final u in _sumber(q, s, a)) {
          try {
            b = await Berkas.unduh(u, f);
            break;
          } catch (_) {/* coba sumber berikutnya */}
        }
        if (b == 0) {
          galat = 'Unduhan terputus. Periksa internet lalu tekan lanjutkan; yang sudah tersimpan tidak diulang.';
          return;
        }
        milik[n] = b;
        selesai++;
        byte += b;
        kabar(true);
      }
    }

    await Future.wait([for (var k = 0; k < 4; k++) pekerja()]);
    kabar(false);
    berubah.value++;
    return galat.isEmpty && !_batal;
  }

  static Future<void> hapus(String q, [int dari = 1, int? sampai]) async {
    final milik = _ada[q] ?? {}, akhir = sampai ?? totalAyat;
    for (final n in milik.keys.where((n) => n >= dari && n <= akhir).toList()) {
      // basmalah tetap dipakai surah lain yang masih tersimpan
      if (n == 1 && akhir < totalAyat && milik.keys.any((k) => k > akhir)) continue;
      final f = File('${_jalur[q]}/$n.mp3');
      if (f.existsSync()) await f.delete();
      milik.remove(n);
    }
    berubah.value++;
  }
}

// ---------- pemutar ----------

typedef StatusMurottal = ({int s, int a, bool basmalah, bool main, bool muat, bool lokal, bool tutup, int ke, bool jeda});

class _Kendali extends BaseAudioHandler {
  @override
  Future<void> play() async => Murottal.lanjutkan();
  @override
  Future<void> pause() async => Murottal.jeda();
  @override
  Future<void> stop() async => Murottal.berhenti();
  @override
  Future<void> skipToNext() async => Murottal.geser(1);
  @override
  Future<void> skipToPrevious() async => Murottal.geser(-1);
}

abstract final class Murottal {
  static const _kosong = (s: 0, a: 0, basmalah: false, main: false, muat: false, lokal: false, tutup: false, ke: 1, jeda: false);
  static final kini = ValueNotifier<StatusMurottal>(_kosong);

  /// Kalimat galat terakhir, ditampilkan layar yang sedang terbuka.
  static final galat = ValueNotifier('');

  /// Jumlah layar Al-Qur'an yang sedang terbuka.
  static final layar = ValueNotifier(0);

  static AudioPlayer? _p;
  static _Kendali? _k;
  static List<ButirPutar> _isi = const [];
  static List<bool> _lokal = const [];
  static int _surah = 0, _minta = 0, _putaran = 1;
  static String _qori = '', _sidik = '';
  static bool _ulang = false;
  static Timer? _jeda;
  static int _jedaDi = -1;

  static Future<AudioPlayer> _pemutar() async {
    if (_p != null) return _p!;
    final p = _p = AudioPlayer();
    try {
      await (await AudioSession.instance).configure(const AudioSessionConfiguration.music());
      _k = await AudioService.init(
        builder: _Kendali.new,
        config: const AudioServiceConfig(androidNotificationChannelId: 'com.muawanahqu.app.murottal', androidNotificationChannelName: 'Murottal', androidNotificationIcon: 'drawable/ic_notif', androidNotificationOngoing: true),
      );
    } catch (e) {
      debugPrint('kendali murottal: $e');
    }
    unawaited(_siapkanGambar());
    p.currentIndexStream.listen(_ikuti);
    p.playerStateStream.listen((x) {
      if (_surah == 0) return;
      final muat = x.processingState == ProcessingState.loading || x.processingState == ProcessingState.buffering;
      _kabar(main: x.playing && x.processingState != ProcessingState.completed, muat: x.playing && muat);
      if (x.processingState == ProcessingState.completed && x.playing) _berikut();
    });
    // bilah waktu di panel notifikasi mengikuti ayat yang sedang dibaca
    p.durationStream.listen((_) => _media());
    p.positionDiscontinuityStream.listen((_) => _media());
    p.errorStream.listen((e) {
      debugPrint('murottal: $e');
      if (_surah != 0) _gagal();
    });
    return p;
  }

  /// Logo pondok untuk kendali di panel notifikasi dan layar kunci (harus berupa berkas).
  static Uri? _gambar;
  static Future<void> _siapkanGambar() async {
    try {
      final f = File('${(await getApplicationSupportDirectory()).path}/murottal-gambar.png');
      // di Android tulisan surah menimpa gambar ini, jadi latarnya hijau dengan logo samar; iPhone menampilkannya terpisah
      if (!f.existsSync()) await f.writeAsBytes((await rootBundle.load(Platform.isIOS ? 'assets/logo.png' : 'assets/murottal.png')).buffer.asUint8List(), flush: true);
      _gambar = f.uri;
      _media();
    } catch (e) {
      debugPrint('gambar murottal: $e');
    }
  }

  static const _henti = MediaControl(androidIcon: 'drawable/audio_service_stop', label: 'Hentikan', action: MediaAction.stop);

  static void _gagal() {
    _kabar(main: false, muat: false);
    galat.value = 'Suara qori belum bisa diputar. Periksa internet, atau simpan suaranya dulu di Pengaturan Al-Qur\'an.';
  }

  static void _ikuti(int? i) {
    if (i == null || _surah == 0 || i >= _isi.length) return;
    final k = kini.value, x = _isi[i];
    kini.value = (s: _surah, a: x.a, basmalah: x.basmalah, main: k.main, muat: k.muat, lokal: _lokal[i], tutup: k.tutup, ke: x.ke, jeda: x.sunyi);
    _sunyikan(i);
    _media();
  }

  static LoopMode get _putarDasar => !_ulang ? LoopMode.off : _isi.length == 1 ? LoopMode.one : LoopMode.all;

  // Jeda setelah ayat: ayat yang sama berjalan tanpa suara, jadi pemutar tetap hidup saat HP terkunci. "Sepanjang ayat" habis
  // dengan sendirinya; jeda berdetik mengulang ayat itu sampai waktunya lewat.
  static void _sunyikan(int i) {
    if (i == _jedaDi) return; // kabar berulang dari jeda yang sama: waktunya tidak dihitung dari awal
    _jeda?.cancel();
    _jeda = null;
    final x = _isi[i];
    _jedaDi = x.sunyi ? i : -1;
    final p = _p!;
    unawaited(p.setVolume(x.sunyi ? 0 : 1));
    final detik = x.sunyi ? int.tryParse(AturanMurottal.kini.jeda) ?? 0 : 0;
    final mode = detik > 0 ? LoopMode.one : _putarDasar;
    if (p.loopMode != mode) unawaited(p.setLoopMode(mode));
    if (detik > 0) _jeda = Timer(Duration(seconds: detik), _akhiriJeda);
  }

  static Future<void> _akhiriJeda() async {
    _jeda?.cancel();
    _jeda = null;
    final p = _p, i = p?.currentIndex;
    if (p == null || i == null || i >= _isi.length || !_isi[i].sunyi) return;
    if (i + 1 < _isi.length || _ulang) {
      await p.seek(Duration.zero, index: (i + 1) % _isi.length);
    } else {
      _berikut();
    }
  }

  static void _kabar({bool? main, bool? muat}) {
    final k = kini.value;
    kini.value = (s: k.s, a: k.a, basmalah: k.basmalah, main: main ?? k.main, muat: muat ?? k.muat, lokal: k.lokal, tutup: k.tutup, ke: k.ke, jeda: k.jeda);
    _media();
  }

  static void _media() {
    final k = kini.value, h = _k;
    if (h == null) return;
    if (k.s > 0) {
      h.mediaItem.add(MediaItem(id: '${k.s}:${k.a}', title: '${namaSurah(k.s)} · ${k.basmalah ? 'Basmalah' : 'ayat ${k.a}'}', artist: qoriKini.nama, album: "Al-Qur'an · MuawanahQu", duration: _p?.duration, artUri: _gambar));
    }
    h.playbackState.add(PlaybackState(
      controls: [MediaControl.skipToPrevious, k.main ? MediaControl.pause : MediaControl.play, MediaControl.skipToNext, _henti],
      androidCompactActionIndices: const [0, 1, 2],
      processingState: k.s == 0 ? AudioProcessingState.idle : k.muat ? AudioProcessingState.buffering : AudioProcessingState.ready,
      playing: k.main,
      updatePosition: _p?.position ?? Duration.zero,
    ));
  }

  /// Putar mulai surah [s] ayat [a]. Ayat 1 didahului basmalah.
  static Future<void> putar(int s, [int a = 1]) {
    final k = kini.value;
    return _putar(s, a, k.s == s || AturanMurottal.kini.didalam(s, a) ? _putaran : 1, a == 1 && adaBasmalah(s));
  }

  static Future<void> _putar(int s, int a, int putaran, bool basmalah) async {
    final no = ++_minta, q = qoriKini, st = AturanMurottal.kini;
    galat.value = '';
    _jeda?.cancel();
    _putaran = putaran;
    final p = await _pemutar();
    if (no != _minta) return;
    if (_surah == s && _qori == q.id && _sidik == st.sidik && !_ulang && _isi.isNotEmpty) {
      final i = AturanMurottal.cari(_isi, a, basmalah: basmalah);
      if (i >= 0) {
        final x = _isi[i];
        kini.value = (s: s, a: a, basmalah: x.basmalah, main: true, muat: false, lokal: _lokal[i], tutup: false, ke: 1, jeda: false);
        await p.seek(Duration.zero, index: i);
        _sunyikan(i);
        unawaited(p.play());
        return;
      }
    }
    kini.value = (s: s, a: a, basmalah: basmalah, main: true, muat: true, lokal: false, tutup: false, ke: 1, jeda: false);
    await SuaraHp.siapkan();
    if (no != _minta) return;
    int nomor(ButirPutar x) => x.basmalah ? 1 : nomorAyat(s, x.a);
    AudioSource sumber(ButirPutar x) {
      final f = SuaraHp.berkas(q.id, nomor(x));
      return f != null ? AudioSource.file(f) : AudioSource.uri(_sumber(q, x.basmalah ? 1 : s, x.a).first);
    }

    final d = st.susun(s, a, putaran, basmalah: basmalah);
    _surah = 0; // kabar dari daftar lama diabaikan selama berganti
    try {
      _isi = d.isi;
      _jedaDi = -1;
      _lokal = [for (final x in d.isi) SuaraHp.berkas(q.id, nomor(x)) != null];
      _ulang = d.ulang;
      _qori = q.id;
      _sidik = st.sidik;
      _surah = s;
      await p.setVolume(1);
      await p.setLoopMode(_putarDasar);
      await p.setAudioSources([for (final x in d.isi) sumber(x)], initialIndex: d.awal);
      if (no != _minta) return;
      unawaited(p.play());
      unawaited(Hp.tulis('mq:murottal-pos', {'s': s, 'a': a, 'q': q.id}));
    } on PlayerInterruptedException {
      return;
    } catch (e) {
      debugPrint('murottal: $e');
      if (no == _minta) {
        _isi = const [];
        _gagal();
      }
    }
  }

  // daftar putar habis: lanjut, ulangi bagiannya, atau selesai
  static void _berikut() {
    if (_isi.isEmpty) return;
    final x = _isi.last, s = _surah;
    if (x.basmalah) {
      _putar(s, 1, _putaran, false);
      return;
    }
    final n = AturanMurottal.kini.sesudah(s, x.a, _putaran);
    if (n == null) {
      berhenti();
    } else {
      _putar(n.s, n.a, n.putaran, n.a == 1 && adaBasmalah(n.s));
    }
  }

  /// Dipanggil setelah Pengaturan Murottal ditutup: yang sedang berbunyi mengikuti pengaturan baru.
  static void terapkanAturan() {
    final k = kini.value, st = AturanMurottal.kini;
    if (k.s == 0 || _sidik == st.sidik) return;
    _putaran = 1;
    final (s, a) = st.lingkup == 'pilih' && !st.didalam(k.s, k.a) ? st.dari! : (k.s, k.a);
    if (k.main || k.muat) {
      _putar(s, a, 1, false);
    } else {
      berhenti();
    }
  }

  static void jeda() {
    _jeda?.cancel();
    _p?.pause();
    _kabar(main: false, muat: false);
  }

  static void lanjutkan() {
    final k = kini.value;
    if (k.s == 0) return;
    if (_isi.isEmpty) {
      putar(k.s, k.a);
    } else {
      _p?.play();
      if (k.jeda) _akhiriJeda(); // dijeda saat jeda setelah ayat: langsung ke bacaan berikutnya
    }
  }

  static void geser(int arah) {
    final k = kini.value;
    if (k.s == 0) return;
    final n = arah > 0 ? ayatSesudah(k.s, k.a) : ayatSebelum(k.s, k.a);
    if (n != null) putar(n.$1, n.$2);
  }

  static void berhenti({bool tutup = false}) {
    _minta++;
    _jeda?.cancel();
    _putaran = 1;
    _surah = 0;
    _isi = const [];
    _p?.stop();
    kini.value = (s: 0, a: 0, basmalah: false, main: false, muat: false, lokal: false, tutup: tutup, ke: 1, jeda: false);
    _media();
  }

  static void bukaBar() {
    final k = kini.value;
    if (k.tutup) kini.value = (s: k.s, a: k.a, basmalah: k.basmalah, main: k.main, muat: k.muat, lokal: k.lokal, tutup: false, ke: k.ke, jeda: k.jeda);
  }

  static Future<void> gantiQori(String id) async {
    await AturQuran.tulis({'qori': id});
    final k = kini.value;
    if (k.s > 0 && (k.main || k.muat)) {
      await putar(k.s, k.a);
    } else if (k.s > 0) {
      berhenti();
    }
  }
}
