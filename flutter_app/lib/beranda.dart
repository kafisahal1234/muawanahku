// Isi Beranda staf: angka merah di menu dan kartu "Tugas hari ini", mengikuti tilesFor() dan daftarTugas() di src/s_home.js.
import 'absen.dart';
import 'kehadiran.dart';
import 'data_web.dart';
import 'mutabaah.dart' show suratPenuhPada;
import 'tahfidz.dart';

class Tugas {
  Tugas(this.t, this.s, this.jam, {this.ok = false, this.info = false, required this.tujuan});
  final String t, s, jam, tujuan; // tujuan: absen:<sesi> | ziyadah | tasmi | <nama layar> | kelas:<jadwal>:<kelas>:<mapel> | ganti…: tugas ustadz yang digantikan
  final bool ok, info;
}

class Laporan {
  Laporan(this.jenis, this.label, this.terbit);
  final String jenis, label, terbit;
  String get judul => 'Laporan ${const {'pekanan': 'Pekanan', 'bulanan': 'Bulanan', 'mid': 'Tengah Semester', 'semester': 'Semester', 'tahunan': 'Tahunan'}[jenis]}';
}

class IsiBeranda {
  IsiBeranda(this.lencana, this.tugas, [this.laporan = const []]);
  final List<Laporan> laporan; // terbaru di atas
  final Map<String, int> lencana; // per label menu
  final List<Tugas> tugas;
}

/// Semua yang dibutuhkan untuk menghitung Beranda, sudah dibaca dari database.
class BahanBeranda {
  String id = '';
  List<String> peran = const [];
  String? pondok, mudirPondok;
  DateTime kini = DateTime.utc(2027);
  List<Dok> halaqah = const [], asrama = const [];
  Map<String, Dok> santri = {}, staf = {}, kalender = {}, setoran = {}, absenHalaqah = {}, absenKelas = {}, izinGuru = {}, izin = {}, jadwal = {}, sakit = {}, mutLibur = {}, mutabaah = {}, motd = {}, cekSehat = {}, dataAwal = {};
  Dok? khidmah;
  late final surat = SuratIzin(izin);
}

String _d2(int x) => x.toString().padLeft(2, '0');
String ymd2(DateTime d) => '${d.year}-${_d2(d.month)}-${_d2(d.day)}';
DateTime _utc(String t) => DateTime.parse('${t}T00:00:00Z');
int _hari(String t) => _utc(t).weekday % 7; // 0 = Ahad

/// Kelas 7–8 mondok di Pondok 29, lainnya 21.
String pondokSantri(Dok s) => (s['kelas'] == '7' || s['kelas'] == '8') ? '29' : '21';

/// Libur yang berlaku pada [tgl]: (jenis, data).
List<(String, Dok)> liburPada(String tgl, String? p, Map<String, Dok> kalender) {
  final out = <(String, Dok)>[];
  final abaikan = (kalender['setelan']?['abaikan'] as List?) ?? const [];
  if (liburNasional.containsKey(tgl) && !abaikan.contains(tgl)) out.add(('nasional', const {}));
  for (final e in kalender.entries) {
    if (e.key == 'setelan') continue;
    final l = e.value;
    final lp = l['pondok'] as String?;
    if (p != null && lp != null && lp.isNotEmpty && lp != p) continue;
    if (p == null && lp != null && lp.isNotEmpty) continue;
    if (tgl.compareTo('${l['mulai']}') < 0 || tgl.compareTo('${l['selesai']}') > 0) continue;
    final jenis = (l['jenis'] as String?) ?? 'pondok';
    final hari = (l['hari'] as List?) ?? const [];
    if (jenis == 'atur' && hari.isNotEmpty && !hari.contains(_hari(tgl))) continue;
    out.add((jenis, l));
  }
  return out;
}

bool mutabaahAktif(String tgl, String? p, Map<String, Dok> kalender) {
  final lb = liburPada(tgl, p, kalender);
  final d = _hari(tgl);
  return !lb.any((l) => l.$1 == 'pondok') && d >= 1 && d <= 5 && !lb.any((l) => l.$1 == 'atur' && l.$2['mutabaah'] == true);
}

/// Jadwal kelas pada [tgl] (data bawaan ditimpa mk_jadwal), tanpa yang diliburkan.
List<Dok> jadwalHari(String tgl, Map<String, Dok> edit, Map<String, Dok> kalender) {
  const nama = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  final lb = liburPada(tgl, null, kalender);
  if (lb.any((l) => const ['pondok', 'nasional', 'cuti', 'kbm'].contains(l.$1))) return const [];
  final jamLibur = {for (final l in lb) if (l.$1 == 'atur') ...((l.$2['jam'] as List?) ?? const [])};
  return [
    for (final j in gabungMaster(jadwalBawaan, edit))
      if (j['hari'] == nama[_hari(tgl)] && jamBawaan.containsKey(j['jam']) && !jamLibur.contains(j['jam'])) j
  ];
}

/// Butir Ceklis Musyrif yang berlaku pada [tgl]: id → cara terisi otomatis (null = dicentang sendiri). Mengikuti KHIDMAH di src/s_khidmah.js.
Map<String, (String?, bool)> butirCeklis(String tgl, List<String> sesi, bool mutabaah) {
  final out = <String, (String?, bool)>{};
  void add(String id, [String? auto, bool wajib = false]) => out[id] = (auto, wajib);
  for (final x in const ['bangun', 'aman', 'dzikir', 'bersih1', 'apel']) {
    add(x);
  }
  if (sesi.isNotEmpty) {
    for (final s in sesi) {
      add('hadir:$s', 'halaqah');
    }
    add('simak');
    if (_hari(tgl) != 6) add('catat', 'setoran', true);
    if (sesi.contains('Dhuha') || sesi.contains('Malam')) add('literasi');
    if (sesi.contains('Malam')) add('malam');
  }
  // sejak 31 Des 2026 hanya Takbiratul ihram, dengan Shubuh; hari sebelumnya tetap memakai daftar lama supaya nilainya tidak berubah
  final baru = tgl.compareTo('2026-12-31') >= 0;
  for (final w in const ['Shubuh', 'Dhuhur', 'Ashar', 'Maghrib', 'Isya']) {
    if (!baru) add('santri:$w');
  }
  for (final w in const ['Shubuh', 'Dhuhur', 'Ashar', 'Maghrib', 'Isya']) {
    if (baru || w != 'Shubuh') add('takbir:$w');
  }
  add('bersih2');
  add('kamar');
  if (mutabaah) add('mut', 'mutabaah', true);
  add('rehat');
  for (final x in const ['Qiyamul lail', 'Tilawah 1 juz', 'Istighfar 100×', 'Murajaah pribadi', 'Shalat Dhuha']) {
    add('amal:$x');
  }
  return out;
}

const _namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/// Laporan berkala yang terbit dalam 21 hari terakhir (src/terbit.js). Aplikasi belum punya layar Laporan, jadi semuanya terhitung belum dibaca.
List<Laporan> laporanBaru(DateTime kini, Map<String, Dok> kalender) {
  String st(String k) => '${kalender['setelan']?[k] ?? setelanBawaan[k] ?? ''}';
  final hariIni = ymd2(kini);
  final awal = st('mulaiPakai');
  final batas = tambahHari(hariIni, -21);
  final hasil = <Laporan>[];
  String pendek(String t) => '${_utc(t).day} ${_namaBulan[_utc(t).month - 1].substring(0, 3)}';
  void tambah(String jenis, String label, String dari, String sampai, String terbit) {
    // terbit pukul 10.00
    if (terbit.compareTo(hariIni) > 0 || (terbit == hariIni && kini.hour < 10)) return;
    if (terbit.compareTo(awal) < 0 || terbit.compareTo(batas) < 0) return;
    final d = dari.compareTo(awal) < 0 ? awal : dari;
    final s = sampai.compareTo(hariIni) > 0 ? hariIni : sampai;
    if (d.compareTo(s) > 0) return;
    if (jenis == 'pekanan') {
      var ada = false;
      for (var t = d; t.compareTo(s) <= 0 && !ada; t = tambahHari(t, 1)) {
        ada = adaHalaqah(t, null, kalender) || mutabaahAktif(t, null, kalender) || jadwalHari(t, const {}, kalender).isNotEmpty;
      }
      if (!ada) return;
    }
    hasil.add(Laporan(jenis, label, terbit));
  }

  var w = awalPekan(hariIni);
  for (var i = 0; i < 12; i++, w = tambahHari(w, -7)) {
    tambah('pekanan', 'Pekan ${pendek(w)} – ${pendek(tambahHari(w, 6))}', w, tambahHari(w, 6), tambahHari(w, 5));
  }
  for (var i = 0; i < 6; i++) {
    final m = DateTime.utc(kini.year, kini.month - i, 1);
    final akhir = DateTime.utc(m.year, m.month + 1, 0);
    tambah('bulanan', '${_namaBulan[m.month - 1]} ${m.year}', ymd2(m), ymd2(akhir), ymd2(DateTime.utc(m.year, m.month, akhir.day < 29 ? akhir.day : 29)));
  }
  final tahunAwal = int.tryParse(st('ganjilMulai').split('-').first) ?? kini.year;
  final tp = '$tahunAwal/${tahunAwal + 1}';
  for (final s in const [('ganjil', 'ganjilMulai', 'ganjilMid', 'ganjilSelesai'), ('genap', 'genapMulai', 'genapMid', 'genapSelesai')]) {
    tambah('mid', 'Tengah semester ${s.$1}', st(s.$2), st(s.$3), st(s.$3));
    tambah('semester', 'Semester ${s.$1} $tp', st(s.$2), st(s.$4), st(s.$4));
  }
  tambah('tahunan', 'Tahun pelajaran $tp', st('ganjilMulai'), st('genapSelesai'), st('genapSelesai'));
  return hasil..sort((a, b) => b.terbit != a.terbit ? b.terbit.compareTo(a.terbit) : a.jenis.compareTo(b.jenis));
}

IsiBeranda susunBeranda(BahanBeranda b) {
  final r = b.peran;
  final tgl = ymd2(b.kini);
  final lencana = <String, int>{};
  final out = <Tugas>[];
  void angka(String menu, int n) {
    if (n > 0) lencana[menu] = n;
  }

  String jamSetel(String sesi) => jamSesiDi(b.kalender, sesi);
  // santri yang sedang pulang tidak ditagih setoran
  bool pulang(Dok s) => b.surat.pada(s['id'], tgl, '${_d2(b.kini.hour)}.${_d2(b.kini.minute)}') != null;
  final santri = [
    for (final e in b.santri.entries)
      if (e.value['hapus'] != true) {...e.value, 'id': e.key}
  ];
  String? halaqahSantri(Dok s) {
    final h = s['halaqah'];
    if (h != null && b.halaqah.any((x) => x['id'] == h)) return '$h';
    final a = b.asrama.where((x) => x['id'] == s['asrama']).firstOrNull;
    return a == null ? null : b.halaqah.where((x) => x['guru'] == a['musyrif']).firstOrNull?['id'] as String?;
  }

  List<Dok> anggota(String hid) => [for (final s in santri) if (halaqahSantri(s) == hid) s];
  List<Dok> setoranDari(String sid) => urutWaktu(b.setoran.values.where((x) => x['santri'] == sid));
  Dok? awalDari(Dok s) => b.dataAwal[s['id']] ?? (s['awal'] as Map?)?.cast<String, dynamic>();
  bool sudahZiyadah(Dok s) => kunciZiyadah(hafalan(awalDari(s), setoranDari('${s['id']}')), setoranDari('${s['id']}'), tgl, tgl)?.sudah ?? false;
  String namaStaf(Object? id) => '${b.staf[id]?['pendek'] ?? b.staf[id]?['nama'] ?? 'Ustadz'}';
  final aktif = [for (final i in b.izin.values) if (i['status'] == 'aktif') i];
  Dok? santriId(Object? id) => b.santri[id];
  bool terlambat(Dok i) {
    final k = i['kembali'];
    if (k == null || k == '') return false;
    final t = k is num ? DateTime.fromMillisecondsSinceEpoch(k.toInt(), isUtc: true).add(const Duration(hours: 7)) : DateTime.tryParse('$k'.length > 19 ? '$k'.substring(0, 19) : '$k');
    if (t == null) return false;
    return DateTime.utc(t.year, t.month, t.day, t.hour, t.minute).isBefore(b.kini);
  }

  final hq = r.contains('guru_tahfidz') ? b.halaqah.where((h) => h['guru'] == b.id).firstOrNull : null;
  final asr = b.asrama.where((a) => a['musyrif'] == b.id).firstOrNull;

  // ---- halaqah sendiri
  if (hq != null) {
    final l = anggota('${hq['id']}');
    final pondok = pondokHalaqah(hq, b.asrama);
    final sesi = sesiAktif(_utc(tgl), pondok, b.kalender).sesi;
    for (final se in sesi) {
      out.add(Tugas('Absen halaqah $se', '${l.length} santri', jamSetel(se), ok: b.absenHalaqah.containsKey('${hq['id']}_${tgl}_$se'), tujuan: 'absen:$se'));
    }
    final belum = l.where((s) => !sudahZiyadah(s) && !pulang(s)).length;
    if (sesi.isNotEmpty && _hari(tgl) != 6) {
      out.add(Tugas('Setoran ziyadah', belum > 0 ? '${l.length - belum} dari ${l.length} santri sudah setor' : 'Semua ${l.length} santri sudah setor', jamSetel('Dhuha'), ok: belum == 0, tujuan: 'ziyadah'));
    }
    final siap = liburTotal(tgl, pondok, b.kalender) != null ? 0 : l.where((s) => hafalan(awalDari(s), setoranDari('${s['id']}')).siapTasmi).length;
    if (siap > 0) out.add(Tugas('$siap santri siap tasmi\'', 'Selesai satu juz', '99.99', info: true, tujuan: 'tasmi'));
    if (adaHalaqah(tgl, null, b.kalender) && _hari(tgl) != 6) angka(r.contains('mudir') || r.contains('wadir_tahfidz') ? 'Halaqah Saya' : 'Tahfidz', belum);
  }

  // ---- jadwal kelas
  final jadwal = jadwalHari(tgl, b.jadwal, b.kalender);
  String namaKelas(Dok j) => '${mapelBawaan[j['mapel']] ?? j['mapel']} ${j['kelas']}';
  String keadaan(Dok j) {
    final d = b.absenKelas['${j['id']}_$tgl'];
    if (d == null) return b.izinGuru.values.any((i) => i['guru'] == j['guru'] && i['tanggal'] == tgl) ? 'Izin' : 'Belum absen';
    return '${d['materi'] ?? ''}'.isNotEmpty ? 'Lengkap' : 'Jurnal belum';
  }

  if (r.contains('guru_mapel')) {
    for (final j in jadwal.where((j) => j['guru'] == b.id)) {
      final k = keadaan(j);
      out.add(Tugas(namaKelas(j), k == 'Lengkap' ? 'Absen & jurnal terisi' : k, jamBawaan[j['jam']]!.$2, ok: k == 'Lengkap', tujuan: 'kelas:${j['id']}:${j['kelas']}:${j['mapel']}'));
    }
  }

  // ---- menggantikan ustadz lain
  for (final i in b.izinGuru.values.where((i) => i['pengganti'] == b.id && i['guru'] != b.id && i['tanggal'] == tgl)) {
    final ket = 'Menggantikan ${namaStaf(i['guru'])}';
    final h = b.halaqah.where((x) => x['guru'] == i['guru']).firstOrNull;
    if (h != null) {
      final l = anggota('${h['id']}');
      final sesi = sesiAktif(_utc(tgl), pondokHalaqah(h, b.asrama), b.kalender).sesi;
      for (final se in sesi) {
        out.add(Tugas('Absen halaqah $se', ket, jamSetel(se), ok: b.absenHalaqah.containsKey('${h['id']}_${tgl}_$se'), tujuan: 'gantiabsen:${h['id']}:$se'));
      }
      if (sesi.isNotEmpty && _hari(tgl) != 6) {
        final belum = l.where((s) => !sudahZiyadah(s) && !pulang(s)).length;
        out.add(Tugas('Halaqah ${namaStaf(i['guru'])}', '$ket · ${l.length - belum} dari ${l.length} santri sudah setor', jamSetel('Dhuha'), ok: belum == 0, tujuan: 'gantihalaqah:${h['id']}'));
      }
    }
    for (final j in jadwal.where((j) => j['guru'] == i['guru'])) {
      final d = b.absenKelas['${j['id']}_$tgl'];
      final ok = '${d?['materi'] ?? ''}'.isNotEmpty;
      out.add(Tugas(namaKelas(j), '$ket · ${ok ? 'absen & jurnal terisi' : d != null ? 'jurnal belum' : 'belum absen'}', jamBawaan[j['jam']]!.$2, ok: ok, tujuan: '${d != null && !ok ? 'gantijurnal' : 'gantikelas'}:${j['id']}:${j['kelas']}:${j['mapel']}'));
    }
  }

  // ---- asrama
  if (asr != null) {
    final l = [for (final s in santri) if (s['asrama'] == asr['id']) s];
    final pondok = asr['pondok'] as String?;
    bool sakit(Object? sid) => b.sakit.values.any((x) => x['santri'] == sid && '${x['mulai']}'.compareTo(tgl) <= 0 && ('${x['sembuh'] ?? ''}'.isEmpty || '${x['sembuh']}'.compareTo(tgl) > 0));
    final tidakDinilai = b.mutLibur.containsKey('${asr['id']}_$tgl') || b.izinGuru.values.any((i) => i['guru'] == asr['musyrif'] && i['tanggal'] == tgl);
    final ids = {for (final s in l) s['id']};
    final izinAsrama = aktif.where((i) => ids.contains(i['santri'])).toList();
    final izinSantri = {for (final i in izinAsrama) i['santri']};
    bool terisi(Dok s) => b.mutabaah.containsKey('${s['id']}_$tgl') || tidakDinilai || izinSantri.contains(s['id']) || suratPenuhPada(b.surat, s['id'], tgl) != null || sakit(s['id']);
    final aktifMut = mutabaahAktif(tgl, pondok, b.kalender);
    if (aktifMut) {
      final belum = l.where((s) => !terisi(s)).length;
      out.add(Tugas('Mutaba\'ah santri', belum > 0 ? '${l.length - belum} dari ${l.length} santri terisi' : 'Semua ${l.length} santri terisi',
          '${b.kalender['setelan']?['jamMutabaah'] ?? setelanBawaan['jamMutabaah']}', ok: belum == 0, tujuan: 'Mutaba\'ah'));
      out.add(Tugas('Ceklis musyrif', 'Asrama ${asr['nama']}', '21.00', ok: b.khidmah != null, tujuan: 'Ceklis musyrif'));
    }
    if (r.contains('musyrif')) {
      var sisa = 0;
      if (aktifMut) {
        final sesi = sesiAktif(_utc(tgl), pondok, b.kalender).sesi;
        final h = b.halaqah.where((x) => x['guru'] == b.id).firstOrNull;
        final butir = butirCeklis(tgl, sesi, aktifMut);
        final cek = {...((b.khidmah?['cek'] as List?) ?? const [])};
        var selesai = 0;
        for (final e in butir.entries) {
          final (auto, wajib) = e.value;
          bool? o;
          if (auto == 'halaqah' && h != null) o = b.absenHalaqah.containsKey('${h['id']}_${tgl}_${e.key.split(':')[1]}');
          if (auto == 'setoran' && h != null) {
            final ids2 = {for (final s in anggota('${h['id']}')) s['id']};
            o = b.setoran.values.any((x) => x['tanggal'] == tgl && (x['guru'] == b.id || ids2.contains(x['santri'])));
          }
          if (auto == 'mutabaah') o = l.every(terisi);
          if (o == true || (!wajib && cek.contains(e.key))) selesai++;
        }
        sisa = butir.length - selesai;
      }
      angka('Asrama Saya', sisa + (r.contains('wadir_kesantrian') ? 0 : izinAsrama.length));
    }
  }

  // ---- cek kesehatan bulanan
  if (r.any(const ['musyrif', 'petugas_kesehatan', 'wadir_kesantrian'].contains)) {
    final semua = r.contains('petugas_kesehatan') || (r.contains('wadir_kesantrian') && (b.pondok ?? '').isEmpty);
    final lingkup = [
      for (final s in santri)
        if (semua || (r.contains('wadir_kesantrian') && pondokSantri(s) == b.pondok) || (r.contains('musyrif') && asr != null && s['asrama'] == asr['id'])) s
    ];
    final bulan = tgl.substring(0, 7);
    final dicek = lingkup.where((s) => b.cekSehat.values.any((c) => c['santri'] == s['id'] && c['bulan'] == bulan)).length;
    final belum = lingkup.length - dicek;
    final sisaHari = DateTime.utc(b.kini.year, b.kini.month + 1, 0).difference(DateTime.utc(b.kini.year, b.kini.month, b.kini.day)).inDays;
    if (lingkup.isNotEmpty && (belum > 0 || sisaHari <= 5)) {
      out.add(Tugas('Cek kesehatan ${_namaBulan[b.kini.month - 1]} ${b.kini.year}', belum > 0 ? '$dicek dari ${lingkup.length} santri sudah dicek' : 'Semua ${lingkup.length} santri sudah dicek', '97.00',
          ok: belum == 0, info: sisaHari > 5, tujuan: 'Cek Kesehatan'));
    }
  }

  // ---- yang perlu dipantau pimpinan
  final mp = r.contains('mudir') ? ((b.mudirPondok ?? '').isNotEmpty ? [b.mudirPondok!] : ['29', '21']) : const <String>[];
  bool diPondok(Object? sid, Iterable<String?> pd) {
    final s = santriId(sid);
    return s != null && pd.contains(pondokSantri(s));
  }

  if (r.contains('mudir')) angka('Pantauan Santri', aktif.where((i) => diPondok(i['santri'], mp)).length);
  if (r.contains('wadir_kesantrian')) angka('Kesantrian', aktif.where((i) => diPondok(i['santri'], [b.pondok])).length);
  final mpK = !r.contains('wadir_kurikulum') && r.contains('mudir') && (b.mudirPondok ?? '').isNotEmpty ? mp : null;
  final mpT = !r.contains('wadir_tahfidz') && r.contains('mudir') && (b.mudirPondok ?? '').isNotEmpty ? mp : null;
  if (r.contains('wadir_kurikulum') || r.contains('mudir')) {
    final jh = jadwal.where((j) => mpK == null || mpK.contains(j['kelas'] == '7' || j['kelas'] == '8' ? '29' : '21')).toList();
    final kurang = jh.where((j) => keadaan(j) != 'Lengkap').length;
    if (jh.isNotEmpty) out.add(Tugas(kurang > 0 ? '$kurang jadwal belum lengkap' : 'Jadwal kelas hari ini', kurang > 0 ? 'Absen atau jurnal kelas' : 'Semua absen & jurnal lengkap', '98.00', ok: kurang == 0, tujuan: 'Kurikulum'));
  }
  if (r.contains('wadir_kesantrian') || r.contains('mudir')) {
    final pk = {...mp, if (r.contains('wadir_kesantrian')) b.pondok};
    final n = aktif.where((i) => terlambat(i) && diPondok(i['santri'], pk)).length;
    out.add(Tugas(n > 0 ? '$n santri belum dicatat kembali' : 'Izin santri', n > 0 ? 'Izin melewati batas waktu' : 'Tidak ada yang terlambat kembali', '98.00', ok: n == 0, tujuan: r.contains('mudir') ? 'Pantauan Santri' : 'Kesantrian'));
  }
  // halaqah yang libur (juga bila hanya satu pondok) tidak ditagih
  final sesiKini = namaSesiSekarang(tgl, b.kini.hour, b.kalender);
  final berjalan = [for (final h in b.halaqah) if ((mpT == null || mpT.contains(pondokHalaqah(h, b.asrama))) && sesiAktif(_utc(tgl), pondokHalaqah(h, b.asrama), b.kalender).sesi.contains(sesiKini)) h];
  if ((r.contains('wadir_tahfidz') || r.contains('mudir')) && berjalan.isNotEmpty) {
    final sesi = sesiKini, bl = [for (final h in berjalan) if (!b.absenHalaqah.containsKey('${h['id']}_${tgl}_$sesi')) h];
    final nama = bl.take(3).map((h) => namaStaf(h['guru'])).join(' · ') + (bl.length > 3 ? ' …' : '');
    out.add(Tugas(bl.isNotEmpty ? '${bl.length} guru tahfidz belum absen $sesi' : 'Absen halaqah $sesi', nama.isEmpty ? 'Semua guru sudah absen' : nama, '98.00', ok: bl.isEmpty, tujuan: 'Kinerja tahfidz'));
  }
  // alpa berturut-turut (dua hari atau lebih, dalam 21 hari)
  if (r.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains) && r.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'musyrif'].contains)) {
    final pd = {...mp, if (r.contains('wadir_kesantrian') && (b.pondok ?? '').isNotEmpty) b.pondok};
    final mulai = '${b.kalender['setelan']?['mulaiPakai'] ?? setelanBawaan['mulaiPakai']}';
    final alpa = <(Dok, int)>[], jadwalId = {for (final j in gabungMaster(jadwalBawaan, b.jadwal)) '${j['id']}': j};
    for (final s in santri) {
      if (!(r.contains('wadir_tahfidz') || r.contains('wadir_kurikulum') || pd.contains(pondokSantri(s)) || (asr != null && s['asrama'] == asr['id']))) continue;
      var n = 0;
      var t = tgl;
      for (var i = 0; i < 21 && t.compareTo(mulai) >= 0; i++, t = tambahHari(t, -1)) {
        final hid = halaqahSantri(s);
        final v = [
          for (final se in sesiAktif(_utc(t), pondokSantri(s), b.kalender).sesi) b.surat.status(b.absenHalaqah['${hid}_${t}_$se'], s['id'], t, jamSetel(se)),
          for (final d in b.absenKelas.values)
            if (d['tanggal'] == t) b.surat.status(d, s['id'], t, jamBawaan[jadwalId['${d['jadwal']}']?['jam']]?.$2 ?? '10.15'),
        ].whereType<String>().toList();
        if (v.isEmpty) continue;
        if (v.every((x) => x == 'A')) {
          n++;
        } else {
          break;
        }
      }
      if (n >= 2) alpa.add((s, n));
    }
    alpa.sort((x, y) => y.$2 != x.$2 ? y.$2 - x.$2 : '${x.$1['nama']}'.compareTo('${y.$1['nama']}'));
    if (alpa.isNotEmpty) {
      out.add(Tugas('${alpa.length} santri alpa berturut-turut',
          alpa.take(2).map((x) => '${x.$1['panggilan'] ?? '${x.$1['nama']}'.split(' ').first} ${x.$2} hari').join(' · ') + (alpa.length > 2 ? ' …' : ''), '98.00', tujuan: 'Alpa berturut-turut'));
    }
  }
  if (r.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum'].contains)) {
    final iz = [
      for (final i in b.izinGuru.values)
        if (i['tanggal'] == tgl && '${i['pengganti'] ?? ''}'.isEmpty)
          if (jadwal.any((j) => j['guru'] == i['guru']) || b.halaqah.any((h) => h['guru'] == i['guru']))
            if (r.contains('mudir') || (r.contains('wadir_tahfidz') && b.halaqah.any((h) => h['guru'] == i['guru'])) || (r.contains('wadir_kurikulum') && ((b.staf[i['guru']]?['ajar'] as List?) ?? const []).isNotEmpty)) i
    ];
    if (iz.isNotEmpty) out.add(Tugas('${iz.length} ustadz izin belum ada pengganti', iz.take(3).map((i) => namaStaf(i['guru'])).join(' · '), '98.00', tujuan: 'Rekap izin guru'));
  }

  final hanyaPetugas = r.isNotEmpty && r.every((x) => x == 'petugas_kesehatan');
  final laporan = r.any((x) => x != 'admin' && x != 'server') && !hanyaPetugas ? laporanBaru(b.kini, b.kalender) : <Laporan>[];
  angka('Laporan', laporan.length);

  int menit(String j) {
    final m = RegExp(r'(\d{1,2})[.:](\d{2})').firstMatch(j);
    return m == null ? 9999 : int.parse(m[1]!) * 60 + int.parse(m[2]!);
  }

  final urut = out.asMap().entries.toList()
    ..sort((x, y) {
      final k = menit(x.value.jam).compareTo(menit(y.value.jam));
      return k != 0 ? k : x.key.compareTo(y.key);
    });
  return IsiBeranda(lencana, [for (final e in urut) e.value], laporan);
}
