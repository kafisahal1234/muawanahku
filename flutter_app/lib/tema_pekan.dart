// Garis besar pelajaran sepekan untuk orang tua (src/tema_pekan.js; permintaan pemilik 31 Des 2026: "garis besarnya aja, jangan terlalu rinci").
// - Sekali sepekan, baru tampil sesudah pekannya selesai (mulai Sabtu). Satu baris per mapel, isinya nama bab dari silabus.
// - Tidak pernah tampil: tulisan bebas guru, catatan kelas, tanggal pertemuan, jumlah, ketercapaian, ketertinggalan.
// - Awalnya mati; dinyalakan Wadir Kurikulum di menu Silabus (kalender/setelan.temaWali).
// - Akun wali tidak mengunduh silabus, jadi nama babnya ditulis di jurnal (absenKelas.tema) saat guru menyimpan.
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'gaya_wali.dart';
import 'material.dart';
import 'tema.dart';

final _nomor = RegExp(r'^(bab|unit|bagian|tema|modul|chapter|pelajaran)\s+(ke-?\s*)?([ivxl]+|\d{1,2}|[a-z])\b[\s.:)–—-]*', caseSensitive: false);

/// Butir silabus yang dipilih guru menjadi tema besar tanpa nomor bab; bab kosong atau hanya bernomor = judul materinya.
List<String> temaDari(List<Dok> butir, Iterable<String> ids) {
  final o = <String>[];
  for (final b in butir) {
    if (!ids.contains('${b['id']}')) continue;
    final n = '${b['bab'] ?? ''}'.replaceFirst(_nomor, '').trim(), x = (n.length > 2 ? n : '${b['materi'] ?? ''}').trim(), t = x.length > 80 ? x.substring(0, 80) : x;
    if (t.isNotEmpty && !o.any((y) => y.toLowerCase() == t.toLowerCase())) o.add(t);
  }
  return o;
}

bool get temaNyala => L.kalender['setelan']?['temaWali'] == true;

/// Pekan terakhir yang sudah selesai: Senin sampai Ahad; Sabtu dan Ahad sudah menampilkan pekan yang baru lewat.
({String dari, String sampai, String jumat}) pekanSelesai([String? tgl]) {
  final t = tgl ?? L.today(), h = DateTime.parse(t).weekday, senin = L.addDays(t, 1 - h), a = h >= 6 ? senin : L.addDays(senin, -7);
  return (dari: a, sampai: L.addDays(a, 6), jumat: L.addDays(a, 4));
}

({String dari, String jumat, List<({String mapel, List<String> tema})> baris}) temaPekan(Object? sid, [String? tgl]) {
  final w = pekanSelesai(tgl), m = <String, List<String>>{};
  for (final d in L.all('absenKelas')) {
    final t = '${d['tanggal']}', tema = (d['tema'] as List?) ?? const [];
    if (t.compareTo(w.dari) < 0 || t.compareTo(w.sampai) > 0 || tema.isEmpty || (d['status'] as Map?)?['$sid'] == null) continue;
    final l = m['${d['mapel']}'] ??= [];
    for (final x in tema) {
      if (!l.any((y) => y.toLowerCase() == '$x'.toLowerCase())) l.add('$x');
    }
  }
  return (dari: w.dari, jumat: w.jumat, baris: [for (final e in mapelBawaan.entries) if (m[e.key] case final l?) (mapel: e.value, tema: l.take(3).toList())]);
}

/// Kartu di tab Ananda; kosong bila sakelarnya mati atau belum ada datanya.
class KartuTema extends StatelessWidget {
  const KartuTema({super.key, required this.sid});
  final Object? sid;

  @override
  Widget build(BuildContext context) {
    if (!temaNyala) return const SizedBox.shrink();
    final r = temaPekan(sid);
    if (r.baris.isEmpty) return const SizedBox.shrink();
    return KartuWali(key: const Key('pelajaran-sepekan'), label: '${L.fmtShort(r.dari)} – ${L.fmtShort(r.jumat)}', judul: 'Pelajaran sepekan', ikon: 'bookopen', nada: 'green', anak: [
      for (final (i, b) in r.baris.indexed)
        Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: i == 0 ? null : const BoxDecoration(border: Border(top: BorderSide(color: Warna.garisTipis))),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(flex: 5, child: Text(b.mapel, style: const TextStyle(fontSize: 14, height: 1.4, color: Warna.redup))),
            const SizedBox(width: 12),
            Expanded(flex: 8, child: Text(b.tema.join(', '), style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w700))),
          ]),
        ),
      const Padding(padding: EdgeInsets.only(top: 8), child: Text('Garis besarnya saja, diperbarui sekali sepekan. Materi bisa berubah menyesuaikan kondisi kelas.', style: catatanWali)),
    ]);
  }
}

/// Sakelar Wadir Kurikulum di bawah layar Silabus.
class SakelarTema extends StatelessWidget {
  const SakelarTema({super.key});

  @override
  Widget build(BuildContext context) {
    final on = temaNyala;
    return Kartu(anak: [
      BarisCentang(
        key: const Key('tema-wali'),
        teks: 'Tampilkan garis besar pelajaran ke orang tua',
        ket: 'Sekali sepekan sesudah pekannya selesai, satu baris per mapel, misalnya “Fiqih: Thaharah”. Diambil dari materi silabus yang dipilih guru di jurnal. Tulisan guru, catatan kelas, dan ketertinggalan tidak ikut tampil.',
        on: on,
        ketuk: () => simpan(context, () => Simpan.tulis('kalender', 'setelan', {'temaWali': !on}, gabung: true, ket: on ? 'Garis besar pelajaran untuk orang tua dimatikan' : 'Garis besar pelajaran untuk orang tua dinyalakan', catatBaru: true), on ? 'Tidak lagi tampil untuk orang tua' : 'Orang tua bisa melihat garis besarnya'),
      ),
    ]);
  }
}
