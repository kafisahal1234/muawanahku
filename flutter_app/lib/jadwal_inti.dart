// Jadwal mengajar: jam ditulis di tiap pelajarannya (mulai, selesai), tidak lagi paten Jam 1 dan Jam 2. Sama dengan src/jadwal_inti.js web v29.7;
// bentuk data mk_jadwal dan daftar jam (mk_kalender/setelan.jamKbm, jamKbmHari) dijelaskan di sana.
import 'absen.dart';
import 'data_web.dart';

const hariKbm = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

/// Bagian hari untuk "Libur sebagian" di Kalender: pelajaran sebelum 12.00 = pagi, selain itu siang.
const paruhKbm = {'j1': ('pagi', 'mulai sebelum 12.00'), 'j2': ('siang', 'mulai 12.00 ke atas')};
String paruhHari(String mulai) => mulai.compareTo('12.00') < 0 ? 'j1' : 'j2';

/// "7", "715", "1015", "10:15", "10.15" menjadi "10.15"; selain jam = "".
String rapikanJam(Object? v) {
  final t = '${v ?? ''}'.trim(), m = RegExp(r'^(\d{1,2})(?:\s*[.:,\s]\s*(\d{1,2}))?$').firstMatch(t) ?? RegExp(r'^(\d{1,2})(\d{2})$').firstMatch(t);
  if (m == null) return '';
  final j = int.parse(m[1]!), mn = m[2] == null ? 0 : m[2]!.length == 1 ? int.parse(m[2]!) * 10 : int.parse(m[2]!);
  return j < 24 && mn < 60 ? '${'$j'.padLeft(2, '0')}.${'$mn'.padLeft(2, '0')}' : '';
}

String teksJam(Map? j) => '${j?['mulai'] ?? ''}'.isEmpty ? '' : '${j!['mulai']}–${j['selesai']}';
int urutJam(Map a, Map b) {
  final c = '${a['mulai']}'.compareTo('${b['mulai']}');
  return c != 0 ? c : '${a['selesai']}'.compareTo('${b['selesai']}');
}

int urutJadwal(Map a, Map b) {
  final c = urutJam(a, b);
  return c != 0 ? c : '${a['kelas']}'.compareTo('${b['kelas']}');
}

/// Semua jadwal, termasuk yang sudah diganti (ber-`sampai`), dengan jam mulai dan selesai yang sudah lengkap.
List<Dok> susunJadwal(Map<String, Dok> edit) {
  final bawaan = {for (final j in jadwalBawaan) j['id']}, hasil = <Dok>[];
  for (final j in <Dok>[
    for (final b in jadwalBawaan) {...b, ...?edit[b['id']], 'id': b['id']},
    for (final e in edit.entries) if (!bawaan.contains(e.key)) {...e.value, 'id': e.key},
  ]) {
    if ((j['hapus'] == true && '${j['sampai'] ?? ''}'.isEmpty) || !hariKbm.contains(j['hari'])) continue;
    var mulai = rapikanJam(j['mulai']), selesai = rapikanJam(j['selesai']);
    if (mulai.isEmpty) mulai = jamBawaan[j['jam']]?.$2 ?? '';
    if (selesai.isEmpty) selesai = jamSelesai[j['jam']] ?? '';
    if (mulai.isNotEmpty && selesai.isNotEmpty) hasil.add({...j, 'mulai': mulai, 'selesai': selesai, 'jam': paruhHari(mulai)});
  }
  return hasil;
}

bool jadwalKini(Dok j) => '${j['sampai'] ?? ''}'.isEmpty;
bool berlakuPada(Dok j, String t) {
  final d = '${j['dari'] ?? ''}', s = '${j['sampai'] ?? ''}';
  return (d.isEmpty || d.compareTo(t) <= 0) && (s.isEmpty || s.compareTo(t) >= 0);
}

/// Pasangan mapel dan kelas yang diajar seorang guru menurut jadwal yang berlaku.
List<(String, String)> ajarDariJadwal(Iterable<Dok> kini, Object? guru) => {for (final j in kini) if (j['guru'] == guru) ('${j['mapel']}', '${j['kelas']}')}.toList();

/// Dua pelajaran bertabrakan: hari sama, jamnya bersinggungan, dan kelas atau gurunya sama.
bool tabrak(Map a, Map b) =>
    a['hari'] == b['hari'] && '${a['mulai']}'.compareTo('${b['selesai']}') < 0 && '${b['mulai']}'.compareTo('${a['selesai']}') < 0 && (a['kelas'] == b['kelas'] || a['guru'] == b['guru']);

// ---------------- Jam 1, Jam 2, dan seterusnya (baris tabel jadwal) ----------------
bool hariJamKhusus(Dok? setelan, String hari) => (setelan?['jamKbmHari'] as Map?)?[hari] is List;

/// Daftar jam umum ([hari] kosong) atau jam hari itu: {nama, mulai, selesai}. Belum pernah disusun = dua jam bawaan.
List<Dok> daftarJam(Dok? setelan, [String hari = '']) {
  final s = hariJamKhusus(setelan, hari) ? (setelan!['jamKbmHari'] as Map)[hari] : setelan?['jamKbm'];
  final l = <Dok>[
    if (s is List) ...[for (final j in s) if (j is Map && '${j['mulai'] ?? ''}'.isNotEmpty && '${j['selesai'] ?? ''}'.isNotEmpty) {'mulai': '${j['mulai']}', 'selesai': '${j['selesai']}'}]
    else ...[for (final j in jamBawaan.entries) {'mulai': j.value.$2, 'selesai': jamSelesai[j.key]}],
  ]..sort(urutJam);
  return [for (final (i, j) in l.indexed) {...j, 'nama': 'Jam ${i + 1}'}];
}

/// Daftar jam hari itu dan jam pelajaran yang belum masuk daftar (nama kosong), supaya tidak ada pelajaran yang tersembunyi.
List<Dok> barisJam(Dok? setelan, Iterable<Dok> kini, String hari) {
  final m = {for (final x in daftarJam(setelan, hari)) teksJam(x): x};
  for (final j in kini) {
    if (j['hari'] == hari) m.putIfAbsent(teksJam(j), () => {'mulai': j['mulai'], 'selesai': j['selesai'], 'nama': ''});
  }
  return m.values.toList()..sort(urutJam);
}
