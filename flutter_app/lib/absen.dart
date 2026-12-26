// Aturan absen halaqah, mengikuti src/logic.js (halaqah, santri, libur, sesi, isian awal) dan src/s_tahfidz.js.
import 'data_web.dart';

const sesiHalaqah = ['Shubuh', 'Dhuha', 'Malam'];
const statusAbsen = ['H', 'S', 'I', 'A'];
const namaStatus = {'H': 'Hadir', 'S': 'Sakit', 'I': 'Izin', 'A': 'Alpa'};

typedef Dok = Map<String, dynamic>;

/// Data bawaan web ditimpa isian Admin (mk_halaqahEdit / mk_asramaEdit); yang dihapus dibuang.
List<Dok> gabungMaster(List<Map<String, Object>> bawaan, Map<String, Dok> edit) {
  final hasil = <Dok>[
    for (final b in bawaan) {...b, ...?edit[b['id']]},
    for (final e in edit.entries)
      if (!bawaan.any((b) => b['id'] == e.key)) {'id': e.key, ...e.value},
  ];
  return [for (final h in hasil) if (h['hapus'] != true) h];
}

class Santri {
  const Santri(this.id, this.nama, this.kelas, [this.data = const {}]);
  final String id, nama, kelas;
  final Dok data; // isi mk_santriEdit (hafalan awal, tahsin)
}

/// Santri sebuah halaqah. Santri tanpa halaqah yang sah ikut halaqah musyrif asramanya (sama dengan susunSantri()).
List<Santri> santriHalaqah(String hid, Map<String, Dok> santriEdit, List<Dok> halaqah, List<Dok> asrama) {
  String? halaqahAsrama(Object? aid) {
    final a = asrama.where((x) => x['id'] == aid).firstOrNull;
    if (a == null) return null;
    return halaqah.where((h) => h['guru'] == a['musyrif']).firstOrNull?['id'] as String?;
  }

  final hasil = <Santri>[];
  for (final e in santriEdit.entries) {
    final s = e.value;
    if (s['hapus'] == true) continue;
    var h = s['halaqah'];
    if (h == null || !halaqah.any((x) => x['id'] == h)) h = halaqahAsrama(s['asrama']);
    if (h != hid) continue;
    hasil.add(Santri(e.key, '${s['nama'] ?? '(tanpa nama)'}', '${s['kelas'] ?? ''}', s));
  }
  hasil.sort((a, b) => a.nama.toLowerCase().compareTo(b.nama.toLowerCase()));
  return hasil;
}

String? pondokHalaqah(Dok halaqah, List<Dok> asrama) =>
    halaqah['pondok'] as String? ?? asrama.where((a) => a['musyrif'] == halaqah['guru']).firstOrNull?['pondok'] as String?;

/// Sesi yang berjalan pada [tgl] untuk satu pondok. Kosong = tidak ada halaqah; [alasan] menjelaskan kenapa.
({List<String> sesi, String alasan}) sesiAktif(DateTime tgl, String? pondok, Map<String, Dok> kalender) {
  final ymd = '${tgl.year}-${tgl.month.toString().padLeft(2, '0')}-${tgl.day.toString().padLeft(2, '0')}';
  final hari = tgl.weekday % 7; // 0 = Ahad, sama dengan web
  if (hari == 0) return (sesi: const [], alasan: 'Hari Ahad tidak ada halaqah.');
  final abaikan = (kalender['setelan']?['abaikan'] as List?) ?? const [];
  if (liburNasional.containsKey(ymd) && !abaikan.contains(ymd)) return (sesi: const [], alasan: 'Halaqah libur: ${liburNasional[ymd]}.');
  final tutup = <String>{};
  for (final e in kalender.entries) {
    final l = e.value;
    if (e.key == 'setelan') continue;
    final p = l['pondok'] as String?;
    if (p != null && p.isNotEmpty && p != pondok) continue;
    if (ymd.compareTo('${l['mulai']}') < 0 || ymd.compareTo('${l['selesai']}') > 0) continue;
    final jenis = (l['jenis'] as String?) ?? 'pondok';
    if (jenis == 'pondok' || jenis == 'nasional' || jenis == 'cuti') return (sesi: const [], alasan: 'Halaqah libur: ${l['nama'] ?? 'Libur'}.');
    if (jenis == 'atur') {
      final hariLibur = (l['hari'] as List?) ?? const [];
      if (hariLibur.isNotEmpty && !hariLibur.contains(hari)) continue;
      tutup.addAll(((l['halaqah'] as List?) ?? const []).whereType<String>());
    }
  }
  final sesi = [for (final s in hari == 6 ? const ['Shubuh'] : sesiHalaqah) if (!tutup.contains(s)) s];
  return (sesi: sesi, alasan: sesi.isEmpty ? 'Halaqah libur hari ini.' : '');
}

String sesiSekarang(List<String> aktif, int jam) {
  final s = jam < 7 ? 'Shubuh' : (jam < 15 ? 'Dhuha' : 'Malam');
  return aktif.contains(s) ? s : aktif.first;
}

/// Santri yang izinnya masih berlaku dan sudah dimulai terisi "I" otomatis; selain itu "H".
Set<String> sedangIzin(Iterable<Dok> izin, String ymd) {
  final hasil = <String>{};
  for (final i in izin) {
    if (i['status'] != 'aktif') continue;
    final k = i['keluar'];
    if (k != null && k != '') {
      final t = k is num ? DateTime.fromMillisecondsSinceEpoch(k.toInt(), isUtc: true) : DateTime.tryParse('$k')?.toUtc();
      if (t != null) {
        final w = t.add(const Duration(hours: 7));
        final keluar = '${w.year}-${w.month.toString().padLeft(2, '0')}-${w.day.toString().padLeft(2, '0')}';
        if (keluar.compareTo(ymd) > 0) continue;
      }
    }
    hasil.add('${i['santri']}');
  }
  return hasil;
}
