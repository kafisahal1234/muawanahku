// Hitungan silabus dan Papan Kelengkapan, mengikuti src/silabus.js.
import 'dart:math';

import 'absen.dart';
import 'data.dart';
import 'data_web.dart';
import 'tahfidz.dart' show idBaru;

int _i(Object? v, [int d = 0]) => angka(v)?.toInt() ?? d;

String get tpKode => L.tp.replaceAll('/', '-');
String smtKode([String? t]) => L.semesterKini(t ?? L.today()).nama.toLowerCase();
String silabusId(String mapel, String kelas, [String? t]) => '${tpKode}_${smtKode(t)}_${mapel}_$kelas';
Dok? silabusDari(String mapel, String kelas, [String? t]) => L.get('silabus', silabusId(mapel, kelas, t));
List<Dok> butirDari(Dok? sil) => [for (final b in (sil?['butir'] as List?) ?? const []) (b as Map).cast<String, dynamic>()];

/// Pondok yang boleh dipantau dan disetujui akun ini.
List<String> lingkupPondok() {
  final r = L.peranSaya;
  if (r.contains('wadir_kurikulum') || r.contains('admin')) return const ['29', '21'];
  return L.mudirPondok(r, Data.aktif?.mudirPondok) ?? const [];
}

bool bolehSetujui(String kelas) => lingkupPondok().contains(pondokKelas(kelas));
bool mengampu(String mapel, String kelas) => Data.aktif?.ajar.contains((mapel, kelas)) ?? false;
bool bolehUbahSilabus(String mapel, String kelas) => mengampu(mapel, kelas) || bolehSetujui(kelas);

const urutKelas = ['7', '8', '9A', '9B'];
typedef Pasangan = ({String mapel, String kelas, String guru});

/// Pasangan mapel dan kelas yang berjalan (jadwal + pengampu), urut kelas lalu mapel.
List<Pasangan> pasangan() {
  final m = <String, Pasangan>{};
  void tambah(String mp, String k, String g) {
    if (mapelBawaan.containsKey(mp)) m.putIfAbsent('$mp|$k', () => (mapel: mp, kelas: k, guru: g));
  }

  for (final j in L.jadwalSemua) {
    tambah('${j['mapel']}', '${j['kelas']}', '${j['guru']}');
  }
  for (final s in L.daftarStaf) {
    for (final (mp, k) in L.ajar(s)) {
      tambah(mp, k, '${s['id']}');
    }
  }
  int ik(String k) => urutKelas.contains(k) ? urutKelas.indexOf(k) : 99;
  final im = mapelBawaan.keys.toList();
  return m.values.toList()..sort((a, b) => ik(a.kelas) != ik(b.kelas) ? ik(a.kelas) - ik(b.kelas) : (a.kelas != b.kelas ? a.kelas.compareTo(b.kelas) : im.indexOf(a.mapel) - im.indexOf(b.mapel)));
}

Dok? guruPasangan(String mapel, String kelas, [String? guru]) => L.pengampu(mapel, kelas) ?? L.staf(guru ?? L.jadwalSemua.where((j) => j['mapel'] == mapel && j['kelas'] == kelas).firstOrNull?['guru']);

({int kini, int total, Semester sm}) pekanSemester([String? t0]) {
  final t = t0 ?? L.today(), sm = L.semesterKini(t);
  final total = max(1, L.hariAntara(sm.mulai, sm.selesai) ~/ 7 + 1);
  return (kini: t.compareTo(sm.mulai) < 0 ? 0 : min(total, L.hariAntara(sm.mulai, t) ~/ 7 + 1), total: total, sm: sm);
}

/// Pekan rencana satu butir: diisi guru, atau dibagi rata menurut urutan.
int rencanaButir(Dok b, int i, int n, int total) {
  final p = _i(b['pekan']);
  return p > 0 ? p : max(1, ((i + 1) * total / max(1, n)).ceil());
}

class ProgresSilabus {
  bool ada = false;
  String status = '';
  int total = 0, selesai = 0, sebagian = 0, rencana = 0, tertinggal = 0, pekan = 0, totalPekan = 1;
  int? pct, rencanaPct;
  Set<String> tuntas = {}, pernah = {};

  (String, String) get nada {
    if (!ada) return ('Belum ada silabus', 'muted');
    if (total == 0) return ('Silabus kosong', 'muted');
    if (tertinggal >= 2 && pct! < rencanaPct! - 10) return ('Tertinggal $tertinggal materi', 'red');
    if (status != 'disetujui') return ('Menunggu persetujuan', 'gold');
    return (pct! >= 100 ? 'Selesai' : 'Sesuai rencana', 'green');
  }
}

ProgresSilabus progresSilabus(String mapel, String kelas, [Rentang? rg]) {
  final sil = silabusDari(mapel, kelas), butir = butirDari(sil), pk = pekanSemester(), n = butir.length;
  final p = ProgresSilabus()
    ..ada = sil != null
    ..status = sil == null ? '' : '${sil['status'] ?? 'draf'}'
    ..total = n
    ..pekan = pk.kini
    ..totalPekan = pk.total;
  if (n == 0) return p;
  final dari = rg?.dari ?? pk.sm.mulai, sampai = rg?.sampai ?? pk.sm.selesai;
  final ids = {for (final b in butir) '${b['id']}'};
  for (final d in L.all('absenKelas')) {
    if (d['mapel'] != mapel || d['kelas'] != kelas || d['silabus'] is! List) continue;
    final t = '${d['tanggal']}';
    if (t.compareTo(dari) < 0 || t.compareTo(sampai) > 0) continue;
    for (final id in d['silabus'] as List) {
      if (!ids.contains(id)) continue;
      p.pernah.add('$id');
      if (!ada(d['capai']) || d['capai'] == 'tuntas') p.tuntas.add('$id');
    }
  }
  final jadwal = [for (final (i, b) in butir.indexed) rencanaButir(b, i, n, pk.total)];
  p
    ..selesai = p.tuntas.length
    ..sebagian = p.pernah.difference(p.tuntas).length
    ..pct = persen(p.tuntas.length, n)
    ..rencana = jadwal.where((x) => x <= pk.kini).length
    ..tertinggal = [for (final (i, b) in butir.indexed) if (jadwal[i] <= pk.kini && !p.tuntas.contains('${b['id']}')) b].length;
  p.rencanaPct = persen(p.rencana, n);
  return p;
}

/// Satu baris = satu materi; boleh "Bab | Materi | Tujuan | JP | Pekan" (pemisah | atau Tab dari Excel).
List<Dok> uraiTempel(String teks) {
  final out = <Dok>[];
  for (final baris in teks.split(RegExp(r'\r?\n'))) {
    final b = baris.trim().replaceFirst(RegExp(r'^(\d{1,3}[.)]\s+|[-•*]\s+)'), '');
    if (b.isEmpty) continue;
    final p = [for (final x in b.contains('|') ? b.split('|') : b.split('\t')) x.trim()];
    if (p.length > 1 && p[0].toLowerCase() == 'bab' && p[1].toLowerCase().startsWith('materi')) continue;
    String k(int i) => i < p.length ? p[i] : '';
    final bab = p.length == 1 ? '' : k(0), materi = p.length == 1 ? k(0) : k(1);
    if (materi.isEmpty) continue;
    int? angkaAwal(String s) => int.tryParse(RegExp(r'^\d+').stringMatch(s) ?? '');
    out.add({'id': idBaru('b'), 'bab': bab, 'materi': materi, 'tujuan': k(2), 'jp': max(1, min(20, angkaAwal(k(3)) ?? 1)), 'pekan': (angkaAwal(k(4)) ?? 0) > 0 ? angkaAwal(k(4)) : ''});
  }
  return out;
}

// ---------- Papan Kelengkapan ----------
const kompNilai = {'pj': 'Projek', 'uts': 'UTS', 'uas': 'UAS', 'aspek': 'Aspek rapor'};

/// Komponen nilai yang sudah waktunya diisi.
List<String> nilaiWajib([String? t0]) {
  final t = t0 ?? L.today(), sm = L.semesterKini(t);
  return [if (t.compareTo(L.addDays(sm.mid, -7)) >= 0) 'uts', if (t.compareTo(L.addDays(sm.selesai, -21)) >= 0) ...['pj', 'uas', 'aspek']];
}

class BarisPapan {
  BarisPapan(this.p);
  final Pasangan p;
  int sesi = 0, absen = 0, jurnal = 0, santri = 0;
  List<String> kosongAbsen = [], masalah = [];
  List<({String t, String jid})> kosongJurnal = [];
  Map<String, int> n = {};
  List<String> wajib = const [];
  int? pA, pJ, pN;
  late ProgresSilabus pg;
  Dok? guru;
}

bool adaKomp(Object? sid, String mapel, String k) {
  final y = L.nilaiMentah(sid, mapel);
  if (y == null) return false;
  final a = L.aspek(mapel);
  return switch (k) { 'pj' => y.pj != null, 'uts' => y.uts != null, 'uas' => y.uas != null, _ => a.isNotEmpty && [for (var i = 0; i < a.length; i++) y.aspek[i]].every((v) => v != null) };
}

List<BarisPapan> hitungPapan(List<Pasangan> pairs, Rentang rg) {
  final o = {for (final p in pairs) '${p.mapel}|${p.kelas}': BarisPapan(p)};
  for (final t in L.hariAktifDalam(rg, 'kbm')) {
    for (final j in L.jadwalPada(t)) {
      final x = o['${j['mapel']}|${j['kelas']}'];
      if (x == null) continue;
      x.sesi++;
      final d = L.get('absenKelas', '${j['id']}_$t');
      if (d == null) {
        x.kosongAbsen.add(t);
      } else {
        x.absen++;
        if (ada(d['materi'])) {
          x.jurnal++;
        } else {
          x.kosongJurnal.add((t: t, jid: '${j['id']}'));
        }
      }
    }
  }
  final wajib = nilaiWajib();
  for (final x in o.values) {
    final ss = L.santriKelas(x.p.kelas);
    x
      ..wajib = wajib
      ..santri = ss.length
      ..n = {for (final k in kompNilai.keys) k: ss.where((s) => adaKomp(s['id'], x.p.mapel, k)).length}
      ..pA = persen(x.absen, x.sesi)
      ..pJ = persen(x.jurnal, x.absen)
      ..pg = progresSilabus(x.p.mapel, x.p.kelas)
      ..guru = guruPasangan(x.p.mapel, x.p.kelas, x.p.guru);
    x.pN = wajib.isNotEmpty && ss.isNotEmpty ? persen(wajib.fold(0, (a, k) => a + x.n[k]!), wajib.length * ss.length) : null;
    x.masalah = [
      if (x.absen < x.sesi) 'Absen kelas: ${x.sesi - x.absen} pertemuan belum diisi',
      if (x.absen > x.jurnal) 'Jurnal mengajar: ${x.absen - x.jurnal} pertemuan belum diisi',
      for (final k in wajib) if (ss.length > x.n[k]!) 'Nilai ${kompNilai[k]}: ${ss.length - x.n[k]!} santri belum dinilai',
      if (x.pg.total == 0) 'Silabus semester ini belum dibuat'
      else if (x.pg.status != 'disetujui') 'Silabus belum disetujui'
      else if (x.pg.tertinggal >= 2 && x.pg.pct! < x.pg.rencanaPct! - 10) 'Silabus: tertinggal ${x.pg.tertinggal} materi dari rencana',
    ];
  }
  return o.values.toList();
}
