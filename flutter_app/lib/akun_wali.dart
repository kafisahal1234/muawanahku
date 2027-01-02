// Username dan sandi wali santri: NIS + nama panggilan + tanggal lahir (lahirSantri, kodeHitung, petaKodeWali di src/logic.js).
import 'dart:math';

import 'data.dart';

/// Tanggal lahir; santri tanpa tanggal lahir memakai tanggal contoh yang sama dengan web.
({String tgl, bool contoh}) lahirSantri(Dok s) {
  if (ada(s['lahir'])) return (tgl: '${s['lahir']}', contoh: false);
  final n = max(1, int.tryParse('${s['id']}'.replaceAll(RegExp(r'\D'), '')) ?? 1), th = s['kelas'] == '7' ? 2013 : s['kelas'] == '8' ? 2012 : 2011;
  return (tgl: '$th-${'${n * 5 % 12 + 1}'.padLeft(2, '0')}-${'${n * 7 % 28 + 1}'.padLeft(2, '0')}', contoh: true);
}

const _aksen = {'á': 'a', 'à': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a', 'ā': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'ē': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i', 'ī': 'i', 'ó': 'o', 'ò': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o', 'ō': 'o', 'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ū': 'u', 'ç': 'c', 'ñ': 'n', 'ḥ': 'h', 'ṣ': 's', 'ṭ': 't', 'ḍ': 'd', 'ẓ': 'z'};
String hurufKode(Object? x) => '${x ?? ''}'.toLowerCase().split('').map((c) => _aksen[c] ?? c).join().replaceAll(RegExp(r'[^a-z]'), '');
String tebakPanggilan(Object? nama) => '${nama ?? ''}'.trim().split(RegExp(r'\s+')).firstWhere((x) => !RegExp(r'^(m\.?|muh\.?|moh\.?|muhammad|muhamad|mohammad|ahmad)$', caseSensitive: false).hasMatch(x), orElse: () => '');
String kodeHitung(Dok s) {
  final dasar = [hurufKode(s['panggilan']), hurufKode(tebakPanggilan(s['nama'])), hurufKode(s['wali']), 'santri'].firstWhere((x) => x.isNotEmpty), t = lahirSantri(s).tgl.split('-');
  return '$dasar${t[2]}${t[1]}${t[0].substring(t[0].length - 2)}';
}

bool kodeFormatBaru(Object? k) => RegExp(r'[a-z]\d{9}$').hasMatch('${k ?? ''}');
bool _kodeFormatLama(Object? k) => RegExp(r'(^|\D)\d{8}$').hasMatch('${k ?? ''}');
String acak3() => '${Random.secure().nextInt(1000)}'.padLeft(3, '0');
String kodeAkses(Dok s) => ada(s['kode']) && (kodeFormatBaru(s['kode']) || !_kodeFormatLama(s['kode'])) ? '${s['kode']}' : kodeHitung(s);
String nisSantri(Dok s) => '${s['nis'] ?? ''}'.replaceAll(RegExp(r'\D'), '');

/// Kunci masuk wali di server (mk_kodeWali): kode akses, dan NIS + sandi.
List<String> kunciWali(Dok s) => [kodeAkses(s), if (nisSantri(s).isNotEmpty) '${nisSantri(s)}${kodeHitung(s)}'];

/// Data ringkas santri yang boleh dilihat semua akun (mk_santriRingkas).
Dok ringkasSantri(Dok s) => {
      for (final k in const ['nama', 'panggilan', 'kelas', 'asrama', 'halaqah', 'ayah']) if (ada(s[k])) k: '${s[k]}',
      if (!lahirSantri(s).contoh) 'milad': lahirSantri(s).tgl.substring(5, 10),
    };
