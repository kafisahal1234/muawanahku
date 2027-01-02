// Pemutar murottal dengan mesin suara tiruan: urutan ayat, pengulangan, jeda tanpa suara, dan berhenti sendiri.
// ignore_for_file: depend_on_referenced_packages
import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:just_audio_platform_interface/just_audio_platform_interface.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/murottal.dart';
import 'package:muawanahqu/quran.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _Mesin extends JustAudioPlatform {
  static late _Tiruan pemutar;
  @override
  Future<AudioPlayerPlatform> init(InitRequest request) async => pemutar = _Tiruan(request.id);
  @override
  Future<DisposePlayerResponse> disposePlayer(DisposePlayerRequest request) async => DisposePlayerResponse();
  @override
  Future<DisposeAllPlayersResponse> disposeAllPlayers(DisposeAllPlayersRequest request) async => DisposeAllPlayersResponse();
}

class _Tiruan extends AudioPlayerPlatform {
  _Tiruan(super.id);
  final _acara = StreamController<PlaybackEventMessage>.broadcast();
  int indeks = 0, n = 0;
  double suara = 1;
  LoopModeMessage ulang = LoopModeMessage.off;
  void _kirim(ProcessingStateMessage s) => _acara.add(PlaybackEventMessage(processingState: s, updateTime: DateTime.now(), updatePosition: Duration.zero, bufferedPosition: Duration.zero, duration: const Duration(seconds: 3), icyMetadata: null, currentIndex: indeks, androidAudioSessionId: null));

  /// Suara yang sedang diputar habis.
  void habis() {
    if (ulang == LoopModeMessage.one) return _kirim(ProcessingStateMessage.ready);
    if (indeks + 1 >= n && ulang == LoopModeMessage.off) return _kirim(ProcessingStateMessage.completed);
    indeks = (indeks + 1) % n;
    _kirim(ProcessingStateMessage.ready);
  }

  @override
  Stream<PlaybackEventMessage> get playbackEventMessageStream => _acara.stream;
  @override
  Stream<PlayerDataMessage> get playerDataMessageStream => const Stream.empty();
  @override
  Future<LoadResponse> load(LoadRequest r) async {
    n = (r.audioSourceMessage as ConcatenatingAudioSourceMessage).children.length;
    indeks = r.initialIndex ?? 0;
    _kirim(ProcessingStateMessage.ready);
    return LoadResponse(duration: const Duration(seconds: 3));
  }

  @override
  Future<SeekResponse> seek(SeekRequest r) async {
    indeks = r.index ?? indeks;
    _kirim(ProcessingStateMessage.ready);
    return SeekResponse();
  }

  @override
  Future<SetVolumeResponse> setVolume(SetVolumeRequest r) async {
    suara = r.volume;
    return SetVolumeResponse();
  }

  @override
  Future<SetLoopModeResponse> setLoopMode(SetLoopModeRequest r) async {
    ulang = r.loopMode;
    return SetLoopModeResponse();
  }

  @override
  Future<PlayResponse> play(PlayRequest r) async => PlayResponse();
  @override
  Future<PauseResponse> pause(PauseRequest r) async => PauseResponse();
  @override
  Future<SetSpeedResponse> setSpeed(SetSpeedRequest r) async => SetSpeedResponse();
  @override
  Future<SetPitchResponse> setPitch(SetPitchRequest r) async => SetPitchResponse();
  @override
  Future<SetSkipSilenceResponse> setSkipSilence(SetSkipSilenceRequest r) async => SetSkipSilenceResponse();
  @override
  Future<SetShuffleModeResponse> setShuffleMode(SetShuffleModeRequest r) async => SetShuffleModeResponse();
  @override
  Future<SetShuffleOrderResponse> setShuffleOrder(SetShuffleOrderRequest r) async => SetShuffleOrderResponse();
  @override
  Future<SetAutomaticallyWaitsToMinimizeStallingResponse> setAutomaticallyWaitsToMinimizeStalling(SetAutomaticallyWaitsToMinimizeStallingRequest r) async => SetAutomaticallyWaitsToMinimizeStallingResponse();
  @override
  Future<SetCanUseNetworkResourcesForLiveStreamingWhilePausedResponse> setCanUseNetworkResourcesForLiveStreamingWhilePaused(SetCanUseNetworkResourcesForLiveStreamingWhilePausedRequest r) async => SetCanUseNetworkResourcesForLiveStreamingWhilePausedResponse();
  @override
  Future<SetPreferredPeakBitRateResponse> setPreferredPeakBitRate(SetPreferredPeakBitRateRequest r) async => SetPreferredPeakBitRateResponse();
  @override
  Future<SetAllowsExternalPlaybackResponse> setAllowsExternalPlayback(SetAllowsExternalPlaybackRequest r) async => SetAllowsExternalPlaybackResponse();
  @override
  Future<SetAndroidAudioAttributesResponse> setAndroidAudioAttributes(SetAndroidAudioAttributesRequest r) async => SetAndroidAudioAttributesResponse();
  @override
  Future<DisposeResponse> dispose(DisposeRequest r) async => DisposeResponse();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  Future<void> tunggu([int ms = 40]) => Future<void>.delayed(Duration(milliseconds: ms));
  String kini() {
    final m = Murottal.kini.value;
    if (m.s == 0) return 'henti';
    expect(_Mesin.pemutar.suara, m.jeda ? 0 : 1, reason: 'hanya jeda yang tanpa suara');
    return m.basmalah ? 'b' : '${m.a}${m.ke > 1 ? '#${m.ke}' : ''}${m.jeda ? '-' : ''}';
  }

  Future<List<String>> jalan(Map<String, Object?> atur, int s, int a, int n) async {
    Murottal.berhenti();
    await AturQuran.tulis({'murAyat': null, 'murJeda': null, 'murLingkup': null, 'murBagian': null, 'murDari': null, 'murSampai': null, ...atur});
    await Murottal.putar(s, a);
    await tunggu();
    final r = [kini()];
    while (r.length < n && r.last != 'henti') {
      _Mesin.pemutar.habis();
      await tunggu();
      r.add(kini());
    }
    return r;
  }

  setUpAll(() async {
    SharedPreferences.setMockInitialValues({});
    final d = Directory.systemTemp.createTempSync('murottal');
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(const MethodChannel('plugins.flutter.io/path_provider'), (_) async => d.path);
    JustAudioPlatform.instance = _Mesin();
    Berkas.folderUji = d;
  });

  test('urutan yang benar-benar diputar', () async {
    expect(await jalan({}, 108, 2, 4), ['2', '3', 'b', '1']);
    expect(await jalan({'murAyat': 2, 'murLingkup': 'surah'}, 108, 2, 9), ['2', '2#2', '3', '3#2', 'henti']);
    expect(await jalan({'murJeda': 'ayat', 'murLingkup': 'surah'}, 108, 1, 9), ['b', '1', '1-', '2', '2-', '3', 'henti']);
    expect(await jalan({'murLingkup': 'pilih', 'murDari': [108, 1], 'murSampai': [108, 2], 'murBagian': 2}, 108, 1, 9), ['b', '1', '2', 'b', '1', '2', 'henti']);
    expect(await jalan({'murAyat': 0, 'murJeda': 'ayat'}, 108, 1, 6), ['b', '1', '1-', '1', '1-', '1']);
  });

  test('jeda 2 detik: ayat pendek tetap sunyi sampai waktunya, lalu lanjut sendiri', () async {
    expect(await jalan({'murJeda': '2'}, 108, 1, 3), ['b', '1', '1-']);
    _Mesin.pemutar.habis();
    await tunggu();
    expect(kini(), '1-');
    await tunggu(2100);
    expect(kini(), '2');
    // dijeda saat jeda setelah ayat, lalu dilanjutkan: langsung ke ayat berikutnya
    _Mesin.pemutar.habis();
    await tunggu();
    expect(kini(), '2-');
    Murottal.jeda();
    await tunggu(2100);
    expect(kini(), '2-');
    Murottal.lanjutkan();
    await tunggu();
    expect(kini(), '3');
  });
}
