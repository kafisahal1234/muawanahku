// Hitungan silabus dan Papan Kelengkapan, mengikuti src/silabus_hitung.js dan src/silabus.js.
// Alur: guru menyusun (draf), mengajukan, lalu Wadir Kurikulum atau Mudir menyetujui atau minta revisi dengan catatan.
import 'dart:math';

import 'absen.dart';
import 'data.dart';
import 'data_web.dart';
import 'tahfidz.dart' show idBaru;

int _i(Object? v, [int d = 0]) => angka(v)?.toInt() ?? d;

// ---------- semester dan kunci ----------
String get tpKode => L.tp.replaceAll('/', '-');
String smtKode([String? t]) => L.semesterKini(t ?? L.today()).nama.toLowerCase();
({String nama, String mulai, String selesai}) semesterInfo(String smt) =>
    smt == 'genap' ? (nama: 'Genap', mulai: L.st('genapMulai'), selesai: L.st('genapSelesai')) : (nama: 'Ganjil', mulai: L.st('ganjilMulai'), selesai: L.st('ganjilSelesai'));

/// Semester yang dibuka lebih dulu: begitu semester ganjil selesai (masa libur), silabus genap sudah bisa disusun.
String smtKerja([String? t0]) {
  final t = t0 ?? L.today(), akhir = L.st('ganjilSelesai');
  return smtKode(t) == 'ganjil' && t.compareTo(akhir.isEmpty ? '9999' : akhir) > 0 ? 'genap' : smtKode(t);
}

String silabusId(String mapel, String kelas, [String? smt]) => '${tpKode}_${smt ?? smtKerja()}_${mapel}_$kelas';
Dok? silabusDari(String mapel, String kelas, [String? tgl]) => L.get('silabus', silabusId(mapel, kelas, smtKode(tgl)));
List<Dok> butirDari(Dok? sil) => [for (final b in (sil?['butir'] as List?) ?? const []) (b as Map).cast<String, dynamic>()];

/// belum, draf, diajukan, revisi, atau disetujui. Dokumen lama (tanpa v) berstatus draf sudah menunggu persetujuan.
String statusSilabus(Dok? s) {
  if (s == null || butirDari(s).isEmpty) return 'belum';
  if (s['status'] == 'draf' && !ada(s['v'])) return 'diajukan';
  return ada(s['status']) ? '${s['status']}' : 'draf';
}

/// Pondok yang boleh dipantau dan disetujui akun ini.
List<String> lingkupPondok() {
  final r = L.peranSaya;
  if (r.contains('wadir_kurikulum')) return const ['29', '21'];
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

/// Silabus yang menunggu diperiksa akun ini.
int jumlahPeriksa() => pasangan().where((p) => bolehSetujui(p.kelas) && statusSilabus(L.get('silabus', silabusId(p.mapel, p.kelas))) == 'diajukan').length;

/// Silabus akun ini yang perlu diperbaiki.
int jumlahRevisi([String? mapel]) => (Data.aktif?.ajar ?? const []).where((x) => (mapel == null || x.$1 == mapel) && statusSilabus(L.get('silabus', silabusId(x.$1, x.$2))) == 'revisi').length;

// ---------- pekan semester menurut Kalender ----------
typedef Pekan = ({int n, String dari, String sampai, List<String> temu, List<String> libur});

/// Tiap pekan: tanggal pertemuannya dan nama libur yang membuat pekan itu kosong.
List<Pekan> pekanSilabus(String mapel, String kelas, String smt) => L.ingat('slb-pk|$mapel|$kelas|$smt', () {
      final sm = semesterInfo(smt), out = <Pekan>[];
      if (sm.mulai.isEmpty || sm.selesai.isEmpty) return out;
      final p = pondokKelas(kelas), adaJadwal = L.jadwalSemua.any((j) => j['mapel'] == mapel && j['kelas'] == kelas);
      var n = 1;
      for (var a = sm.mulai; a.compareTo(sm.selesai) <= 0; a = L.addDays(a, 7), n++) {
        final akhir = L.addDays(a, 6), b = akhir.compareTo(sm.selesai) > 0 ? sm.selesai : akhir;
        final temu = <String>[], libur = <String>{};
        String? aktif;
        for (var t = a; t.compareTo(b) <= 0; t = L.addDays(t, 1)) {
          if (adaJadwal) {
            for (final j in L.jadwalPada(t)) {
              if (j['mapel'] == mapel && j['kelas'] == kelas) temu.add(t);
            }
          } else if (aktif == null && L.hariAktif(t, 'kbm', p)) {
            aktif = t;
          }
          final d = L.hariDari(t);
          if (d < 1 || d > 5) continue;
          for (final l in L.libur(t, p)) {
            if (!(l.$1 == 'atur' && ((l.$2['jam'] as List?) ?? const []).isEmpty)) libur.add(L.namaLibur(t, l));
          }
        }
        if (!adaJadwal && aktif != null) temu.add(aktif); // belum ada jadwal: dianggap satu pertemuan sepekan
        out.add((n: n, dari: a, sampai: b, temu: temu, libur: libur.toList()));
      }
      return out;
    });

int pekanKini(List<Pekan> pekan, String tgl) => pekan.isEmpty || tgl.compareTo(pekan.first.dari) < 0 ? 0 : (pekan.where((p) => tgl.compareTo(p.sampai) <= 0).firstOrNull?.n ?? pekan.length + 1);

typedef RencanaButir = ({int pekan, String dari, String sampai});

/// Rencana tiap materi: pekan dan tanggal pertemuan pertama serta terakhirnya. Materi tanpa pekan dibagi ke pertemuan
/// yang tersisa menurut jumlah pertemuannya; materi yang pekannya ditetapkan guru menjadi patokan.
List<RencanaButir> susunRencana(List<Dok> butir, List<Pekan> pekan) {
  final temu = [for (final p in pekan) for (final t in p.temu) (t: t, n: p.n)], m = temu.length;
  int tetap(Dok b) => _i(b['pekan']);
  if (m == 0) return [for (final b in butir) (pekan: max(1, tetap(b)), dari: '', sampai: '')];
  int jp(Dok b) => max(1, _i(b['jp'], 1));
  int idx(int n) {
    final i = temu.indexWhere((x) => x.n >= n);
    return i < 0 ? m - 1 : i;
  }

  final out = <RencanaButir>[];
  void isi(int a0, int z0) {
    final a = max(0, min(m - 1, a0)), z = max(a, min(m - 1, z0));
    out.add((pekan: temu[a].n, dari: temu[a].t, sampai: temu[z].t));
  }

  var i = 0, pos = 0;
  while (i < butir.length) {
    if (tetap(butir[i]) > 0) {
      pos = idx(tetap(butir[i]));
      isi(pos, pos + jp(butir[i]) - 1);
      pos += jp(butir[i]);
      i++;
      continue;
    }
    var j = i;
    while (j < butir.length && tetap(butir[j]) == 0) {
      j++;
    }
    final akhir = max(pos + 1, j < butir.length ? idx(tetap(butir[j])) : m), ruang = akhir - pos;
    final tot = butir.sublist(i, j).fold<int>(0, (a, b) => a + jp(b));
    var kum = 0;
    for (; i < j; i++) {
      final a = pos + kum * ruang ~/ tot;
      kum += jp(butir[i]);
      isi(a, pos + (kum * ruang / tot).ceil() - 1);
    }
    pos = akhir;
  }
  return out;
}

// ---------- kemajuan ----------
String _polos(Object? t) => '${t ?? ''}'.toLowerCase().replaceAll(RegExp(r'[^\p{L}\p{N}]+', unicode: true), ' ').trim();

class ProgresSilabus {
  Dok? sil;
  List<Dok> butir = const [];
  String status = 'belum', smt = '';
  int selesai = 0, sebagian = 0, rencana = 0, luar = 0, kini = 0, temu = 0, jp = 0;
  int? pct, rencanaPct;
  Set<String> tuntas = {}, pernah = {}, telat = {};
  Map<String, int> kali = {}; // berapa pertemuan materi itu sudah diajarkan
  List<RencanaButir> jadwal = const [];
  List<Pekan> pekan = const [];
  int get total => butir.length;
  int get tertinggal => telat.length;

  /// Satu kalimat keadaan dan nadanya.
  (String, String) get nada => switch (status) {
        'belum' => ('Belum disusun', 'muted'),
        'draf' => ('$total materi, belum diajukan', 'muted'),
        'diajukan' => ('Menunggu pemeriksaan', 'gold'),
        'revisi' => ('Perlu diperbaiki', 'red'),
        _ when (pct ?? 0) >= 100 => ('Semua materi tuntas', 'green'),
        _ when tertinggal > 0 => ('Tertinggal $tertinggal materi', 'red'),
        _ => (kini > 0 ? 'Sesuai rencana' : 'Siap dimulai', 'green'),
      };
}

ProgresSilabus progresSilabus(String mapel, String kelas, {String? smt, String? tgl}) {
  final s = smt ?? smtKerja(), t = tgl ?? L.today();
  return L.ingat('slb-pg|$mapel|$kelas|$s|$t', () => _hitung(mapel, kelas, s, t));
}

/// Ringkasan banyak kelas pada satu tanggal (Rapat Evaluasi, laporan KBM). Hanya silabus yang disetujui yang dinilai tertinggal.
typedef RingkasSilabus = ({List<({String mapel, String kelas, ProgresSilabus p})> baris, int setuju, int tunggu, int belum, int? pct, int rencana, int telat});
RingkasSilabus ringkasSilabus(List<(String, String)> pasang, [String? tgl0]) {
  final tgl = tgl0 ?? L.today(), smt = smtKode(tgl), l = [for (final (m, k) in pasang) (mapel: m, kelas: k, p: progresSilabus(m, k, smt: smt, tgl: tgl))], jalan = l.where((r) => r.p.status == 'disetujui');
  int n(String s) => l.where((r) => r.p.status == s).length;
  final rencana = jalan.fold(0, (a, r) => a + r.p.rencana), telat = jalan.fold(0, (a, r) => a + r.p.tertinggal);
  return (baris: l, setuju: n('disetujui'), tunggu: n('diajukan'), belum: n('belum'), pct: rencana == 0 ? null : ((rencana - telat) / rencana * 100).round(), rencana: rencana, telat: telat);
}

ProgresSilabus _hitung(String mapel, String kelas, String smt, String tgl) {
  final sil = L.get('silabus', silabusId(mapel, kelas, smt)), butir = butirDari(sil), sm = semesterInfo(smt), pekan = pekanSilabus(mapel, kelas, smt), n = butir.length;
  final p = ProgresSilabus()
    ..sil = sil
    ..butir = butir
    ..status = statusSilabus(sil)
    ..smt = smt
    ..pekan = pekan
    ..kini = pekanKini(pekan, tgl)
    ..jadwal = susunRencana(butir, pekan)
    ..temu = pekan.fold(0, (a, x) => a + x.temu.length)
    ..jp = butir.fold(0, (a, b) => a + max(1, _i(b['jp'], 1)));
  if (n == 0) return p;
  final ids = {for (final b in butir) '${b['id']}'}, nama = {for (final b in butir) _polos(b['materi']): '${b['id']}'};
  for (final b in butir) {
    if (ada(b['selesai']) && '${b['selesai']}'.compareTo(tgl) <= 0) {
      p.tuntas.add('${b['id']}');
      p.pernah.add('${b['id']}');
    }
  }
  final sampai = sm.selesai.isNotEmpty && sm.selesai.compareTo(tgl) < 0 ? sm.selesai : tgl;
  for (final d in L.all('absenKelas')) {
    if (d['mapel'] != mapel || d['kelas'] != kelas || !ada(d['materi'])) continue;
    final t = '${d['tanggal']}';
    if (t.compareTo(sm.mulai) < 0 || t.compareTo(sampai) > 0) continue;
    final pakai = [for (final id in (d['silabus'] as List?) ?? const []) if (ids.contains('$id')) '$id'], per = (d['capaiPer'] as Map?) ?? const {};
    if (pakai.isEmpty) {
      // materi yang diketik sendiri tetap dihitung bila namanya sama dengan materi di silabus
      for (final x in '${d['materi']}'.split(RegExp(r'[;\n]'))) {
        final id = nama[_polos(x)];
        if (id != null && !pakai.contains(id)) pakai.add(id);
      }
    }
    if (pakai.isEmpty) p.luar++;
    for (final id in pakai) {
      p.pernah.add(id);
      p.kali[id] = (p.kali[id] ?? 0) + 1;
      final c = ada(per[id]) ? per[id] : d['capai'];
      if (!ada(c) || c == 'tuntas') p.tuntas.add(id);
    }
  }
  // materi yang rencananya lewat sebelum aplikasi dipakai tidak disebut tertinggal
  final mulai = L.st('mulaiPakai');
  for (final (i, b) in butir.indexed) {
    final r = p.jadwal[i];
    if (r.sampai.isEmpty || r.sampai.compareTo(tgl) >= 0 || r.sampai.compareTo(mulai) < 0) continue;
    p.rencana++;
    if (!p.tuntas.contains('${b['id']}')) p.telat.add('${b['id']}');
  }
  return p
    ..selesai = p.tuntas.length
    ..sebagian = p.pernah.difference(p.tuntas).length
    ..pct = persen(p.tuntas.length, n)
    ..rencanaPct = persen(p.rencana, n);
}

// ---------- tempel, salin, status ----------
/// Satu baris = satu materi; boleh "Bab | Materi | Tujuan | Pertemuan | Pekan" (pemisah | atau Tab dari Excel).
List<Dok> uraiTempel(String teks) {
  final out = <Dok>[];
  for (final baris in teks.split(RegExp(r'\r?\n'))) {
    final b = baris.replaceAll(RegExp(r'^ +| +$'), '').replaceFirst(RegExp(r'^\s*(\d{1,3}[.)]\s+|[-•*]\s+)'), '');
    if (b.trim().isEmpty) continue;
    final p = [for (final x in b.contains('|') ? b.split('|') : b.split('\t')) x.trim()];
    if (p.length > 1 && RegExp(r'^bab\b', caseSensitive: false).hasMatch(p[0]) && p[1].toLowerCase().startsWith('materi')) continue; // baris judul tabel
    String k(int i) => i < p.length ? p[i] : '';
    int awal(String s) => int.tryParse(RegExp(r'^\d+').stringMatch(s) ?? '') ?? 0;
    final bab = p.length == 1 ? '' : k(0), materi = p.length == 1 ? k(0) : k(1);
    if (materi.isEmpty) continue;
    out.add({'id': idBaru('b'), 'bab': bab, 'materi': materi, 'tujuan': k(2), 'jp': max(1, min(20, awal(k(3)))), 'pekan': awal(k(4)) > 0 ? awal(k(4)) : ''});
  }
  return out;
}

/// Ganti semua: materi yang namanya tetap mempertahankan id-nya, jadi kemajuannya tidak hilang.
List<Dok> gantiButir(List<Dok> lama, List<Dok> baru) {
  final sisa = [...lama];
  return [
    for (final b in baru)
      () {
        final i = sisa.indexWhere((x) => _polos(x['materi']) == _polos(b['materi']));
        if (i < 0) return b;
        final x = sisa.removeAt(i);
        return {...b, 'id': x['id'], if (ada(x['selesai'])) 'selesai': x['selesai']};
      }(),
  ];
}

bool samaMateri(Object? a, Object? b) => _polos(a).isNotEmpty && _polos(a) == _polos(b);

/// Unggah berkas: materi yang sudah ada di silabus tidak ditambahkan dua kali.
List<Dok> materiBaru(List<Dok> lama, List<Dok> baru) {
  String k(Dok b) => '${_polos(b['bab'])}|${_polos(b['materi'])}';
  final ada = {for (final b in lama) k(b)};
  return [for (final b in baru) if (!ada.contains(k(b))) b];
}

/// Materi yang sudah tercatat di jurnal tetapi tidak ada di daftar pengganti (kemajuannya tidak terhitung lagi).
List<Dok> kemajuanHilang(List<Dok> lama, List<Dok> baru, Set<String> pernah) {
  final n = [for (final b in baru) _polos(b['materi'])];
  return [for (final b in lama) if (!n.remove(_polos(b['materi'])) && pernah.contains('${b['id']}')) b];
}

/// Lama satu pertemuan (menit) mapel dan kelas itu di jadwal; null bila tidak ada jadwal atau lamanya berbeda-beda.
int? lamaPertemuan(String mapel, String kelas) {
  int? mnt(String? t) => t == null || t.length < 5 ? null : int.parse(t.substring(0, 2)) * 60 + int.parse(t.substring(3, 5));
  final l = {for (final j in L.jadwalSemua) if (j['mapel'] == mapel && j['kelas'] == kelas) if ((mnt(jamBawaan[j['jam']]?.$2), mnt(jamSelesai[j['jam']])) case (final a?, final b?)) b - a};
  return l.length == 1 && l.first > 0 ? l.first : null;
}

/// Salinan untuk kelas lain: id baru, tanpa tanda selesai; pekan hanya ikut bila semesternya sama.
List<Dok> salinButir(List<Dok> butir, bool samaSmt) =>
    [for (final b in butir) {'id': idBaru('b'), 'bab': b['bab'] ?? '', 'materi': b['materi'], 'tujuan': b['tujuan'] ?? '', 'jp': b['jp'] ?? 1, 'pekan': samaSmt ? b['pekan'] ?? '' : ''}];

/// Silabus mapel yang sama di kelas atau semester lain yang ada isinya.
List<Dok> sumberSalin(String mapel, String kelas, String smt) => [
      for (final s in L.all('silabus'))
        if (s['mapel'] == mapel && butirDari(s).isNotEmpty && !(s['kelas'] == kelas && s['smt'] == smt && s['tp'] == tpKode)) s
    ]..sort((a, b) {
        final x = (b['smt'] == smt ? 1 : 0) - (a['smt'] == smt ? 1 : 0), y = '${b['tp']}'.compareTo('${a['tp']}');
        return x != 0 ? x : y != 0 ? y : '${a['kelas']}'.compareTo('${b['kelas']}');
      });

/// Status sesudah isi diubah: yang sudah disetujui diperiksa lagi bila yang mengubah bukan penyetuju.
String statusUbah(Dok? sil, bool penyetuju) {
  final s = statusSilabus(sil), x = s == 'belum' ? 'draf' : s;
  return x == 'disetujui' && !penyetuju ? 'diajukan' : x;
}

/// Dokumen silabus yang siap disimpan. [ubah] menerima isi terbaru supaya perubahan orang lain tidak tertimpa.
/// [statusBaru] = diajukan, disetujui, atau revisi; [tetap] = hanya tanda "sudah diajarkan" yang berubah.
Dok susunSilabus(String mapel, String kelas, String smt, {List<Dok> Function(List<Dok>)? ubah, String? statusBaru, bool tetap = false, Dok? catatan}) {
  final cur = L.get('silabus', silabusId(mapel, kelas, smt)), lama = butirDari(cur), butir = ubah == null ? lama : ubah(lama);
  final saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch;
  final status = butir.isEmpty ? 'draf' : statusBaru ?? (tetap ? statusSilabus(cur) : statusUbah(cur, bolehSetujui(kelas)));
  final cat = catatan ?? (cur?['catatan'] as Map?);
  return {
    'mapel': mapel, 'kelas': kelas, 'tp': tpKode, 'smt': smt, 'v': 2, 'butir': butir, 'status': status, 'oleh': saya, 'ts': kini,
    'dibuat': cur?['dibuat'] ?? cur?['oleh'] ?? saya,
    if (status == 'disetujui') 'setuju': (statusBaru == null ? cur!['setuju'] : null) ?? {'oleh': saya, 'ts': kini},
    if ((status == 'revisi' || status == 'diajukan') && cat != null) 'catatan': cat,
  };
}

// ---------- jurnal ----------
String susunMateri(List<Dok> butir, Iterable<String> pilih, String lain) => [for (final b in butir) if (pilih.contains('${b['id']}')) '${b['materi']}', if (lain.trim().isNotEmpty) lain.trim()].join('; ');
String ringkasCapai(Map<String, String> per) => per.isEmpty ? '' : per.values.toSet().length == 1 ? per.values.first : 'sebagian';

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
      ..pg = progresSilabus(x.p.mapel, x.p.kelas, smt: smtKode())
      ..guru = guruPasangan(x.p.mapel, x.p.kelas, x.p.guru);
    x.pN = wajib.isNotEmpty && ss.isNotEmpty ? persen(wajib.fold(0, (a, k) => a + x.n[k]!), wajib.length * ss.length) : null;
    x.masalah = [
      if (x.absen < x.sesi) 'Absen kelas: ${x.sesi - x.absen} pertemuan belum diisi',
      if (x.absen > x.jurnal) 'Jurnal mengajar: ${x.absen - x.jurnal} pertemuan belum diisi',
      for (final k in wajib) if (ss.length > x.n[k]!) 'Nilai ${kompNilai[k]}: ${ss.length - x.n[k]!} santri belum dinilai',
      ...switch (x.pg.status) {
        'belum' => const ['Silabus semester ini belum disusun'],
        'revisi' => const ['Silabus perlu diperbaiki sesuai catatan'],
        'draf' => const ['Silabus belum diajukan'],
        _ => [if (x.pg.tertinggal > 0) 'Silabus: tertinggal ${x.pg.tertinggal} materi dari rencana'],
      },
    ];
  }
  return o.values.toList();
}
