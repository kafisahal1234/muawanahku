// Aturan pondok yang dipakai banyak menu (kalender, semester, kehadiran, nilai, hafalan, tahsin, izin, mutaba'ah).
// Terjemahan src/logic.js dengan nama yang sama; hasilnya dibandingkan dengan kode web di test/acuan_web.dart.
part of 'data.dart';

num? angka(Object? v) => v is num ? v : (v is String && v.trim().isNotEmpty ? num.tryParse(v.trim()) : null);
int _i(Object? v, [int d = 0]) => angka(v)?.toInt() ?? d;
int bulat(num x) => (x + 0.5).floor();
bool ada(Object? v) => v != null && v != '';
String _s(Object? v) => v == null ? '' : '$v';
int? persen(num a, num b) => b == 0 ? null : bulat(a / b * 100);
int? rata(Iterable<Object?> xs) {
  final v = [for (final x in xs) if (angka(x) != null) angka(x)!];
  return v.isEmpty ? null : bulat(v.reduce((a, b) => a + b) / v.length);
}

/// 1234.5 → "1.234,5" (paling banyak [desimal] angka di belakang koma).
String fmtAngka(num v, [int desimal = 1]) {
  var t = v.toStringAsFixed(desimal);
  if (t.contains('.')) t = t.replaceFirst(RegExp(r'\.?0+$'), '');
  final p = t.split('.');
  final b = p[0].replaceAllMapped(RegExp(r'(\d)(?=(\d{3})+$)'), (m) => '${m[1]}.');
  return p.length > 1 ? '$b,${p[1]}' : b;
}

typedef Rentang = ({String dari, String sampai, String label});
typedef Semester = ({String nama, String mulai, String mid, String selesai});

typedef Nilai = ({num? pj, num? uts, num? uas, int? pas, int? rataAspek, int? hadir, int? akhir, Map<int, num?> aspek});

class Tahsin {
  String tingkat = 'iqra', ket = '';
  int? jilid;
  int hal = 0;
  bool siapUjian = false, gagal = false;
  Dok? terakhir, awalSem;
  List lulus = const [];
  bool get quran => tingkat == 'quran';
  String get label => quran ? "Al-Qur'an${ket.isEmpty ? '' : ' · $ket'}" : (jilid != null ? "Iqro' $jilid${hal > 0 ? ' · hal. $hal' : ''}" : 'Tingkat belum diatur');
  String get pendek => quran ? "Lulus Iqro'" : (jilid != null ? "Iqro' $jilid" : 'Belum diatur');
  int get pct => quran ? 100 : (jilid != null ? min(100, bulat(((jilid! - 1) * L.iqraHal + min(hal, L.iqraHal)) / (6 * L.iqraHal) * 100)) : 0);
  static int _pos(int j, int h) => (max(1, j) - 1) * L.iqraHal + min(h, L.iqraHal);
  int? get halSemester => awalSem != null && _i(awalSem!['jilid']) > 0 ? max(0, (quran ? 6 * L.iqraHal : _pos(jilid ?? 1, hal)) - _pos(_i(awalSem!['jilid']), _i(awalSem!['hal']))) : null;
}

abstract final class L {
  static const iqraHal = 32, kkmNilai = 65, bulanAktif = 5, pekanPerBulan = 4;
  static const namaHari = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  static const namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  static const namaPeran = {'yayasan': 'Yayasan', 'mudir': 'Mudir', 'wadir_tahfidz': 'Wadir Tahfidz', 'wadir_kurikulum': 'Wadir Kurikulum', 'wadir_kesantrian': 'Wadir Kesantrian', 'guru_tahfidz': 'Guru Tahfidz', 'musyrif': 'Wali Asrama', 'guru_mapel': 'Guru Mapel', 'admin': 'Admin', 'petugas_kesehatan': 'Petugas Kesehatan', 'server': 'Akun Server'};

  // ---- simpanan hitungan: dikosongkan setiap data berubah
  static final _simpan = <String, Object?>{};
  static String _tglSimpan = '';
  static void segarkan() => _simpan.clear();
  /// Simpan sementara hasil hitungan sampai data berubah.
  static T ingat<T>(String k, T Function() f) => _ingat(k, f);
  static T _ingat<T>(String k, T Function() f) {
    final t = today();
    if (t != _tglSimpan) {
      _simpan.clear();
      _tglSimpan = t;
    }
    if (_simpan.containsKey(k)) return _simpan[k] as T;
    final r = f();
    _simpan[k] = r;
    return r;
  }

  static Toko get _t => Toko.i;
  static Dok? get(String kol, String id) => _t.dok(kol, id);
  static Iterable<Dok> all(String kol) => _t.semua(kol);

  // ---------------- tanggal ----------------
  static String? tglUji;
  static String today() => tglUji ?? ymd(Data.sekarang());
  /// waktu sekarang dalam milidetik (jam pondok saat uji)
  static int kini() => tglUji != null ? DateTime.parse('${tglUji}T10:00:00+07:00').millisecondsSinceEpoch : Data.sekarang().millisecondsSinceEpoch - 7 * 3600000;
  static final _hr = <String, int>{};
  static int hariDari(String t) => _hr[t] ??= DateTime.parse('${t}T00:00:00Z').weekday % 7;
  static final _tb = <String, String>{};
  static String addDays(String t, int n) => _tb['$t|$n'] ??= tambahHari(t, n);
  static String weekStart(String t) => addDays(t, -((hariDari(t) + 6) % 7));
  static int hariAntara(String a, String b) => DateTime.parse('${b}T00:00:00Z').difference(DateTime.parse('${a}T00:00:00Z')).inDays;
  static String fmtTgl(String t, [bool hari = true]) {
    final d = DateTime.tryParse('${t}T00:00:00Z');
    if (d == null) return t;
    return hari ? tglRingkas(d) : '${tglPendek(d)} ${d.year}';
  }

  static String fmtShort(String t) {
    final d = DateTime.tryParse('${t}T00:00:00Z');
    return d == null ? t : tglPendek(d);
  }

  /// milidetik dari angka, ISO, atau "YYYY-MM-DDTHH:mm" (jam pondok)
  static int? waktu(Object? x) => waktuMs(x);

  static DateTime _wib(int ms) => DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).add(const Duration(hours: 7));
  static String tglWib(Object? x) {
    final w = waktu(x);
    return w == null ? '' : ymd(_wib(w));
  }

  static String fmtDT(Object? x) {
    final w = waktu(x);
    if (w == null) return '—';
    final d = _wib(w);
    return '${tglPendek(d)} · ${'${d.hour}'.padLeft(2, '0')}.${'${d.minute}'.padLeft(2, '0')}';
  }

  static String fmtJam(Object? x) {
    final w = waktu(x);
    return w == null ? '' : '${'${_wib(w).hour}'.padLeft(2, '0')}.${'${_wib(w).minute}'.padLeft(2, '0')}';
  }

  // ---------------- data induk ----------------
  static List<Dok> get daftarStaf => _ingat('staf', () => [for (final s in all('staffEdit')) if (s['hapus'] != true && !akunSistem(peran(s))) s]);
  static Dok? staf(Object? id) => get('staffEdit', '$id');
  static String pendek(Object? id) => _s(staf(id)?['pendek'] ?? staf(id)?['nama'] ?? '(akun tidak ditemukan)');
  static List<String> peran(Dok? s) => [for (final r in (s?['roles'] as List?) ?? const []) '$r'];
  /// Yang diampu: yang tertulis di akunnya dan yang diajar menurut jadwal (bila jadwalnya sudah dimuat).
  static List<(String, String)> ajar(Dok? s) => {...ajarAkun(s), if (s?['id'] != null && _t.sudahSiap('jadwal')) ...ajarDariJadwal(jadwalAll, s!['id'])}.toList();
  static List<(String, String)> ajarAkun(Dok? s) => [for (final a in (s?['ajar'] as List?) ?? const []) if (a is List && a.length > 1) ('${a[0]}', '${a[1]}')];
  static Dok get saya => {...?staf(Data.aktif?.id), 'id': Data.aktif?.id, 'roles': Data.aktif?.peran ?? const []};
  static List<String> get peranSaya => Data.aktif?.peran ?? const [];

  static List<Dok> get daftarAsrama => _ingat('asrama', () => gabungMaster(asramaBawaan, _t['asramaEdit']));
  static Dok? asrama(Object? id) => daftarAsrama.where((a) => a['id'] == id).firstOrNull;
  static Dok? asramaDari(Object? stafId) => daftarAsrama.where((a) => a['musyrif'] == stafId).firstOrNull;
  static List<Dok> get daftarHalaqah => _ingat('halaqah', () => [
        for (final h in gabungMaster(halaqahBawaan, _t['halaqahEdit']))
          {...h, if (h['namaTetap'] != true && _s(staf(h['guru'])?['pendek']).isNotEmpty) 'nama': 'Halaqah ${staf(h['guru'])!['pendek']}'}
      ]);
  static Dok? halaqah(Object? id) => daftarHalaqah.where((a) => a['id'] == id).firstOrNull;
  static Dok? halaqahDari(Object? stafId) => daftarHalaqah.where((a) => a['guru'] == stafId).firstOrNull;
  static String? pondokHalaqahDok(Dok? h) => h == null ? null : pondokHalaqah(h, daftarAsrama);
  static String pondokSantriDok(Dok s) => pondokSantri(s);

  static List<Dok> get daftarSantri => _ingat('santri', () {
        final hq = {for (final h in daftarHalaqah) h['id']};
        final l = <Dok>[
          for (final s in [for (final x in all('santriEdit')) if (x['id'] != _intip?['id']) x, if (_intip != null) _intip!])
            if (s['hapus'] != true)
              {
                ...s,
                'nama': ada(s['nama']) ? '${s['nama']}' : '(tanpa nama)',
                'kelas': _s(s['kelas']),
                if (!hq.contains(s['halaqah'])) 'halaqah': halaqahDari(asrama(s['asrama'])?['musyrif'])?['id'],
              }
        ];
        return l..sort((a, b) => '${a['nama']}'.toLowerCase().compareTo('${b['nama']}'.toLowerCase()));
      });
  static Dok? _intip;

  /// Menghitung [f] seolah data santri ini berisi [s] (mis. kelas sebelum naik), tanpa mengubah apa pun.
  static T intip<T>(Dok s, T Function() f) {
    final lama = {..._simpan};
    _intip = {...s}..remove('hapus');
    _simpan.clear();
    try {
      return f();
    } finally {
      _intip = null;
      _simpan
        ..clear()
        ..addAll(lama);
    }
  }

  static Dok? santri(Object? id) => _ingat('petaSantri', () => {for (final s in daftarSantri) s['id']: s})[id];
  static String namaSantri(Object? id) => _s(santri(id)?['nama'] ?? '(santri sudah dihapus)');
  static List<Dok> santriKelas(String k) => [for (final s in daftarSantri) if (s['kelas'] == k) s];
  static List<Dok> santriAsrama(Object? a) => [for (final s in daftarSantri) if (s['asrama'] == a) s];
  static List<Dok> santriHalaqahId(Object? h) => [for (final s in daftarSantri) if (s['halaqah'] == h) s];

  static List<String>? mudirPondok(List<String> r, Object? p) => r.contains('mudir') ? (ada(p) ? ['$p'] : const ['29', '21']) : null;

  /// Santri yang boleh dilihat akun ini (santriScope).
  static List<Santri> lingkupSantri() => [for (final s in lingkup()) Santri('${s['id']}', '${s['nama']}', '${s['kelas']}', s)];
  static List<Dok> lingkup() {
    final a = Data.aktif;
    if (a == null) return const [];
    final r = a.peran;
    if (r.contains('wadir_tahfidz') || r.contains('wadir_kurikulum') || r.contains('admin')) return daftarSantri;
    final mp = mudirPondok(r, a.mudirPondok), as = r.contains('musyrif') ? (asramaDari(a.id)?['id']) : null, hq = r.contains('guru_tahfidz') ? (halaqahDari(a.id)?['id']) : null;
    return [
      for (final s in daftarSantri)
        if ((mp != null && mp.contains(pondokSantri(s))) ||
            (r.contains('wadir_kesantrian') && pondokSantri(s) == a.pondok) ||
            (as != null && s['asrama'] == as) ||
            (hq != null && s['halaqah'] == hq) ||
            (r.contains('guru_mapel') && a.ajar.any((x) => x.$2 == s['kelas'])))
          s
    ];
  }

  // ---------------- kalender ----------------
  static Map<String, Dok> get kalender => _t['kalender'];
  static String st(String k) {
    final v = kalender['setelan']?[k];
    return ada(v) ? '$v' : (setelanBawaan[k] ?? '');
  }

  static String get tp {
    final th = int.tryParse(st('ganjilMulai').split('-').first);
    return th == null ? '2026/2027' : '$th/${th + 1}';
  }

  static List<(String, Dok)> libur(String t, [String? p]) => _ingat('lb|$t|$p', () => liburPada(t, p, kalender));
  static String namaLibur(String t, (String, Dok) l) => _s(l.$2['nama'] ?? liburNasional[t] ?? 'Libur');
  /// "Semua libur" dari Kalender: menutup semua isian harian.
  static (String, Dok)? liburTotal(String t, [String? p]) => libur(t, p).where((l) => l.$1 == 'pondok').firstOrNull;
  static (String, Dok)? liburKbm(String t, [String? p]) => libur(t, p).where((l) => const ['pondok', 'nasional', 'cuti', 'kbm'].contains(l.$1)).firstOrNull;
  static Set<String> _sebagian(String t, String? p, String k) => {for (final l in libur(t, p)) if (l.$1 == 'atur') for (final x in (l.$2[k] as List?) ?? const []) '$x'};

  static bool hariAktif(String t, String jenis, [String? p]) => _ingat('ha|$t|$jenis|$p', () {
        final d = hariDari(t), lb = libur(t, p);
        bool jenisAda(List<String> j) => lb.any((l) => j.contains(l.$1));
        if (jenisAda(const ['pondok'])) return false;
        if (jenis == 'asrama') return true;
        if (jenis == 'mutabaah') return d >= 1 && d <= 5 && !lb.any((l) => l.$1 == 'atur' && l.$2['mutabaah'] == true);
        if (jenisAda(const ['nasional', 'cuti'])) return false;
        if (jenis == 'kbm') return d >= 1 && d <= 5 && !jenisAda(const ['kbm']) && !jamBawaan.keys.every(_sebagian(t, p, 'jam').contains);
        if (jenis == 'halaqah' && d >= 1) return (d == 6 ? const ['Shubuh'] : sesiHalaqah).any((s) => !_sebagian(t, p, 'halaqah').contains(s));
        return d >= 1 && d <= 6;
      });
  static List<String> sesiHari(String t, [String? p]) {
    final d = hariDari(t);
    return [for (final s in d == 0 ? const <String>[] : d == 6 ? const ['Shubuh'] : sesiHalaqah) if (!_sebagian(t, p, 'halaqah').contains(s)) s];
  }

  static List<String> sesiJalan(String t, [String? p]) => hariAktif(t, 'halaqah', p) ? sesiHari(t, p) : const [];
  static bool adaHalaqahPada(String t, [String? p]) => sesiJalan(t, p).isNotEmpty;
  static String sesiKini() {
    final ss = sesiHari(today());
    if (ss.length <= 1) return 'Shubuh';
    final j = Data.sekarang().hour;
    return j < 7 ? 'Shubuh' : j < 15 ? 'Dhuha' : 'Malam';
  }

  static ({String dari, String sampai, bool kosong}) rentangHitung(Rentang rg) {
    final m = st('mulaiPakai'), t = today();
    final a = rg.dari.compareTo(m) < 0 ? m : rg.dari, b = rg.sampai.compareTo(t) > 0 ? t : rg.sampai;
    return (dari: a, sampai: b, kosong: a.compareTo(b) > 0);
  }

  static bool dalam(Object? t, ({String dari, String sampai, bool kosong}) r) => !r.kosong && ada(t) && '$t'.compareTo(r.dari) >= 0 && '$t'.compareTo(r.sampai) <= 0;
  static List<String> hariAktifDalam(Rentang rg, String jenis, [String? p]) => _ingat('had|${rg.dari}|${rg.sampai}|$jenis|$p', () {
        final r = rentangHitung(rg);
        return [if (!r.kosong) for (var t = r.dari; t.compareTo(r.sampai) <= 0; t = addDays(t, 1)) if (hariAktif(t, jenis, p)) t];
      });

  static String? _refSem;
  static T denganSemester<T>(String? ref, T Function() f) {
    final lama = _refSem;
    _refSem = ref;
    try {
      return f();
    } finally {
      _refSem = lama;
    }
  }

  static Semester semesterKini([String? t]) => (t ?? _refSem ?? today()).compareTo(st('genapMulai')) >= 0
      ? (nama: 'Genap', mulai: st('genapMulai'), mid: st('genapMid'), selesai: st('genapSelesai'))
      : (nama: 'Ganjil', mulai: st('ganjilMulai'), mid: st('ganjilMid'), selesai: st('ganjilSelesai'));
  static String kodeSemester([String? t]) => '${st('ganjilMulai').split('-').first}${semesterKini(t).nama == 'Genap' ? 2 : 1}';
  static String akhiranSemester([String? t]) {
    final k = kodeSemester(t);
    return k == '20261' ? '' : '~$k';
  }

  static String labelSemester([String? t]) => '${semesterKini(t).nama} $tp';
  static Rentang periodeRange(String jenis, [String? ref0]) {
    final ref = ref0 ?? _refSem ?? today(), sm = semesterKini(ref), d = DateTime.parse('${ref}T00:00:00Z');
    switch (jenis) {
      case 'harian':
        return (dari: ref, sampai: ref, label: fmtTgl(ref));
      case 'pekanan':
        final w = weekStart(ref);
        return (dari: w, sampai: addDays(w, 6), label: 'Pekan ${fmtShort(w)} – ${fmtShort(addDays(w, 6))}');
      case 'bulanan':
        return (dari: ymd(DateTime.utc(d.year, d.month)), sampai: ymd(DateTime.utc(d.year, d.month + 1, 0)), label: '${namaBulan[d.month - 1]} ${d.year}');
      case 'mid':
        return (dari: sm.mulai, sampai: sm.mid, label: 'Tengah semester ${sm.nama.toLowerCase()}');
      case 'semester':
        return (dari: sm.mulai, sampai: sm.selesai, label: 'Semester ${sm.nama.toLowerCase()} $tp');
    }
    return (dari: st('ganjilMulai'), sampai: st('genapSelesai'), label: 'Tahun pelajaran $tp');
  }

  static String geserPeriode(String jenis, String ref, int n) {
    if (jenis == 'harian') return addDays(ref, n);
    if (jenis == 'pekanan') return addDays(ref, 7 * n);
    if (jenis == 'bulanan') {
      final d = DateTime.parse('${ref}T00:00:00Z');
      return ymd(DateTime.utc(d.year, d.month + n));
    }
    return ref;
  }

  /// Tanggal awal bulan yang bisa dipilih di laporan: bulan ini lalu mundur sampai aplikasi mulai dipakai.
  static List<String> bulanPilihan([int n = 7]) {
    final m = st('mulaiPakai'), out = <String>[];
    for (var b = '${today().substring(0, 7)}-01', i = 0; i < n; i++, b = geserPeriode('bulanan', b, -1)) {
      if (i > 0 && periodeRange('bulanan', b).sampai.compareTo(m) < 0) break;
      out.add(b);
    }
    return out;
  }

  static const _kolIsi = {'halaqah': ['absenHalaqah'], 'kbm': ['absenKelas'], 'asrama': ['mutabaah']};

  /// Laporan dibuka di bulan terakhir yang sudah ada isiannya, supaya awal bulan atau masa libur tidak tampil kosong.
  static String bulanTerisi([String? fokus]) => _ingat('bt|$fokus', () {
        final isi = {for (final k in _kolIsi[fokus] ?? const ['absenHalaqah', 'absenKelas', 'mutabaah']) for (final d in all(k)) if (ada(d['tanggal'])) '${d['tanggal']}'.substring(0, 7)};
        return bulanPilihan().where((b) => isi.contains(b.substring(0, 7))).firstOrNull ?? today();
      });

  static Rentang get rgSemester => periodeRange('semester');

  // ---------------- jadwal & absen ----------------
  /// Termasuk jadwal lama yang sudah diganti, untuk membaca catatan yang sudah lewat.
  static List<Dok> get jadwalSemua => _ingat('jadwal', () => susunJadwal(_t['jadwal']));
  /// Jadwal yang dipakai sekarang.
  static List<Dok> get jadwalAll => _ingat('jadwalKini', () => jadwalSemua.where(jadwalKini).toList());
  static Dok? jadwalId(Object? id) => _jadwalId['$id'];
  static List<Dok> jadwalPada(String t) => _ingat('jh|$t', () {
        if (liburKbm(t) != null) return const <Dok>[];
        final h = namaHari[hariDari(t)], lj = _sebagian(t, null, 'jam');
        final umum = hariAktif(t, 'kbm');
        bool boleh(Dok j) {
          final p = pondokKelas('${j['kelas']}');
          if (lj.contains(j['jam'])) return false;
          return !(umum && !hariAktif(t, 'kbm', p)) && !_sebagian(t, p, 'jam').contains(j['jam']);
        }

        return [for (final j in jadwalSemua) if (j['hari'] == h && berlakuPada(j, t) && boleh(j)) j];
      });
  static List<String> mapelKelas(String k) => _ingat('mk|$k', () {
        final sm = semesterKini();
        bool semesterIni(Dok j) => _s(j['dari']).compareTo(sm.selesai) <= 0 && (_s(j['sampai']).isEmpty || _s(j['sampai']).compareTo(sm.mulai) >= 0);
        return {for (final j in jadwalSemua) if (j['kelas'] == k && semesterIni(j) && mapelBawaan.containsKey(j['mapel'])) '${j['mapel']}'}.toList();
      });
  /// Guru di jadwal dulu, baru yang tertulis di akunnya.
  static Dok? pengampu(String mapel, String kelas) =>
      jadwalAll.where((j) => j['mapel'] == mapel && j['kelas'] == kelas).map((j) => daftarStaf.where((s) => s['id'] == j['guru']).firstOrNull).nonNulls.firstOrNull ??
      daftarStaf.where((s) => ajarAkun(s).contains((mapel, kelas))).firstOrNull;

  // ---------------- surat izin & status absen (lib/kehadiran.dart) ----------------
  static SuratIzin get surat => _ingat('surat', () => SuratIzin(_t['izin']));
  static String jamSesi(String se) => jamSesiDi(kalender, se);
  static String get jamKini => fmtJam(kini());
  /// Jam mulai pelajaran sebuah jadwal; jadwal yang sudah tidak ada: jam kini (hari ini) atau jam pelajaran pertama.
  static String jamJadwal(Object? jid, String t) => _jadwalId['$jid']?['mulai'] ?? (t.compareTo(today()) >= 0 ? jamKini : '10.15');
  static Map<String, Dok> get _jadwalId => _ingat('jid', () => {for (final j in jadwalSemua) '${j['id']}': j});
  /// Santri sedang di luar pondok menurut surat izin saat ini.
  static Dok? suratKini(Object? sid) => surat.pada(sid, today(), jamKini);

  static Map<String, List<Dok>> get _absenHalaqahTgl => _ingat('ihq', () {
        final m = <String, List<Dok>>{};
        for (final d in all('absenHalaqah')) {
          final p = '${d['id']}'.split('_');
          final se = d['sesi'] ?? p.last, t = d['tanggal'] ?? (p.length > 1 ? p[p.length - 2] : '');
          (m['$t|$se'] ??= []).add(d);
        }
        return m;
      });
  /// Dokumen absen yang memuat santri itu: halaqahnya sekarang, halaqah lamanya, atau (belum ada isiannya) halaqahnya sekarang.
  static Dok? absenSesi(Dok s, String t, String se) {
    final d = get('absenHalaqah', '${s['halaqah']}_${t}_$se');
    if (ada((d?['status'] as Map?)?[s['id']])) return d;
    for (final x in _absenHalaqahTgl['$t|$se'] ?? const <Dok>[]) {
      if (ada((x['status'] as Map?)?[s['id']])) return x;
    }
    return d;
  }

  /// H, T, S, I, A, atau null = belum diabsen. Surat izin menang atas isian ustadz.
  static String? statusHalaqah(Dok s, String t, String se) => surat.status(absenSesi(s, t, se), s['id'], t, jamSesi(se));
  static String? statusKelas(Object? sid, Dok j, String t) => surat.status(get('absenKelas', '${j['id']}_$t'), sid, t, '${j['mulai'] ?? '12.00'}');

  /// Pertemuan kelas yang memuat santri itu: (jadwal, tanggal, dokumen).
  static Map<String, List<(String, String, Dok)>> get _absenKelasSantri => _ingat('ikl', () {
        final m = <String, List<(String, String, Dok)>>{};
        for (final d in all('absenKelas')) {
          final id = '${d['id']}';
          final t = _s(d['tanggal'] ?? id.substring(max(0, id.length - 10))), j = _s(d['jadwal'] ?? id.substring(0, max(0, id.length - 11)));
          for (final k in ((d['status'] as Map?) ?? const {}).keys) {
            (m['$k'] ??= []).add((j, t, d));
          }
        }
        return m;
      });

  static Hadir kehadiranHalaqah(Object? sid, [Rentang? rg0]) {
    final rg = rg0 ?? rgSemester;
    return _ingat('kh|$sid|${rg.dari}|${rg.sampai}', () {
      final c = Hadir(), s = santri(sid);
      if (s == null) return c;
      final p = pondokSantri(s), hari = hariAktifDalam(rg, 'halaqah', p);
      c.hari = hari.length;
      for (final t in hari) {
        for (final se in sesiHari(t, p)) {
          c.sesi++;
          if (statusHalaqah(s, t, se) case final v?) c.tambah(v, t);
        }
      }
      return c;
    });
  }

  /// Kehadiran halaqah satu hari untuk sekelompok santri (kartu "hari ini" pimpinan).
  static Hadir hadirHari(String t, Iterable<Dok> l) {
    final c = Hadir();
    for (final s in l) {
      for (final se in sesiJalan(t, pondokSantri(s))) {
        c.sesi++;
        if (statusHalaqah(s, t, se) case final v?) c.tambah(v, t);
      }
    }
    return c;
  }

  static Hadir kehadiranKelas(Object? sid, [String? mapel, Rentang? rg0]) {
    final rg = rg0 ?? rgSemester;
    return _ingat('kk|$sid|$mapel|${rg.dari}|${rg.sampai}', () {
      final c = Hadir(), s = santri(sid);
      if (s == null) return c;
      void hitung(String? v, String t) {
        c.sesi++;
        if (v != null) c.tambah(v, t);
      }

      for (final t in hariAktifDalam(rg, 'kbm')) {
        for (final j in jadwalPada(t)) {
          if (j['kelas'] == s['kelas'] && (mapel == null || j['mapel'] == mapel)) hitung(statusKelas(sid, j, t), t);
        }
      }
      final r = rentangHitung(rg);
      for (final (jid, t, d) in _absenKelasSantri['$sid'] ?? const <(String, String, Dok)>[]) {
        final j = _jadwalId[jid];
        if (j == null || j['kelas'] == s['kelas'] || (mapel != null && j['mapel'] != mapel) || !dalam(t, r) || !hariAktif(t, 'kbm')) continue;
        hitung(surat.status(d, sid, t, '${j['mulai']}'), t);
      }
      return c;
    });
  }

  /// Beberapa mapel sekaligus: semua pertemuan dijumlah dulu, baru dibagi. Periode lama: rata-rata persen tiap mapel.
  static int? pctGabung(Iterable<Hadir> l, Rentang rg) => hitunganBaru(rg.sampai) ? Hadir.jumlah(l).pct : rata([for (final k in l) k.pct]);
  static int? hadirMapel(Object? sid, Iterable<String> ids, Rentang rg) => pctGabung([for (final m in ids) kehadiranKelas(sid, m, rg)], rg);

  static ({int sesi, int isi, int? pct}) kinerjaHalaqah(Object? hid, Rentang rg) => _ingat('kinh|$hid|${rg.dari}|${rg.sampai}', () {
        final p = pondokHalaqahDok(halaqah(hid));
        var sesi = 0, isi = 0;
        for (final t in hariAktifDalam(rg, 'halaqah', p)) {
          for (final se in sesiHari(t, p)) {
            sesi++;
            if (get('absenHalaqah', '${hid}_${t}_$se') != null) isi++;
          }
        }
        return (sesi: sesi, isi: isi, pct: persen(isi, sesi));
      });

  static ({int sesi, int absen, int jurnal, int? pct, int? pctJ}) kinerjaMapel(Object? guru, Rentang rg, {String? kelas, String? mapel}) => _ingat('kinm|$guru|$kelas|$mapel|${rg.dari}|${rg.sampai}', () {
        var sesi = 0, absen = 0, jurnal = 0;
        for (final t in hariAktifDalam(rg, 'kbm')) {
          for (final j in jadwalPada(t)) {
            if ((guru != null && j['guru'] != guru) || (kelas != null && j['kelas'] != kelas) || (mapel != null && j['mapel'] != mapel)) continue;
            sesi++;
            final d = get('absenKelas', '${j['id']}_$t');
            if (d != null) {
              absen++;
              if (ada(d['materi'])) jurnal++;
            }
          }
        }
        return (sesi: sesi, absen: absen, jurnal: jurnal, pct: persen(absen, sesi), pctJ: persen(jurnal, sesi));
      });

  /// "96 dari 120 sesi diabsen · data belum lengkap" (kurang dari 80%).
  static ({String teks, String pendek, bool kurang}) lengkapAbsen(int isi, int sesi, [String sat = 'sesi']) {
    final kurang = sesi > 0 && isi / sesi < 0.8;
    if (sesi == 0) return (teks: '', pendek: '', kurang: false);
    return (teks: '$isi dari $sesi $sat diabsen${kurang ? ' · data belum lengkap' : ''}', pendek: '$isi/$sesi diabsen${kurang ? ', belum lengkap' : ''}', kurang: kurang);
  }

  // ---------------- nilai mapel ----------------
  static List<String> aspek(String mapel) => aspekMapel[mapel] ?? const [];
  static String aspekPendek(String t) => t.split(RegExp(r' \(| / | dan ')).first.trim();
  static String nilaiKey(String mapel, String kelas) => '${mapel}_$kelas${akhiranSemester()}';
  static ({String h, String t, String nada}) predikat(num? v) => v == null
      ? (h: '—', t: 'Belum ada nilai', nada: 'muted')
      : v >= 90
          ? (h: 'A', t: 'Istimewa', nada: 'green')
          : v >= 80
              ? (h: 'B', t: 'Baik', nada: 'blue')
              : v >= kkmNilai
                  ? (h: 'C', t: 'Cukup', nada: 'gold')
                  : (h: 'D', t: 'Perlu bimbingan', nada: 'red');

  /// Kelas yang belum pernah diabsen: bagian kehadiran tidak dihitung (50% dan 35% dibagi 85%). Semester lama tetap dianggap hadir 100.
  static ({int? pas, int? rataAspek, int? akhir}) rumusNilai({Object? pj, Object? uts, Object? uas, Iterable<Object?> aspek = const [], int? hadir}) {
    final x = [angka(pj), angka(uts), angka(uas)];
    final pas = x.any((v) => v != null) ? bulat((x[0] ?? 0) * 0.3 + (x[1] ?? 0) * 0.3 + (x[2] ?? 0) * 0.4) : null;
    final ra = rata(aspek), tanpa = hadir == null && hitunganBaru(rgSemester.sampai);
    return (pas: pas, rataAspek: ra, akhir: pas != null && ra != null ? bulat((pas * 0.5 + ra * 0.35 + (tanpa ? 0 : hadir ?? 100) * 0.15) / (tanpa ? 1 - 0.15 : 1)) : null);
  }

  /// Nilai dari kelas lama (santri pindah kelas): {projek, pts, pas, aspek}.
  static ({num? pj, num? uts, num? uas, Map<int, num?> aspek}) nilaiMapelLama(Object? sid, String mapel, String kelasKini) {
    final sem = akhiranSemester();
    final l = <Dok>[];
    for (final d in all('nilaiMapel')) {
      final id = '${d['id']}'.split('~'), akh = id.length > 1 ? '~${id[1]}' : '';
      final pos = id[0].lastIndexOf('_'), k = _s(d['kelas'] ?? id[0].substring(pos + 1)), mp = _s(d['mapel'] ?? (pos > 0 ? id[0].substring(0, pos) : ''));
      if (akh == sem && mp == mapel && k != kelasKini) l.add(d);
    }
    l.sort((a, b) => _i(b['ts']).compareTo(_i(a['ts'])));
    num? f(String k) => l.map((d) => angka((d[k] as Map?)?[sid])).where((v) => v != null).firstOrNull;
    final asp = <int, num?>{};
    for (final d in l) {
      for (final e in _aspekSantri(d, sid).entries) {
        if (e.value != null) asp[e.key] ??= e.value;
      }
    }
    return (pj: f('projek'), uts: f('pts'), uas: f('pas'), aspek: asp);
  }

  static Map<int, num?> _aspekSantri(Dok? d, Object? sid) {
    final a = (d?['aspek'] as Map?)?[sid];
    if (a is Map) return {for (final e in a.entries) _i(e.key): angka(e.value)};
    if (a is List) return {for (final (i, v) in a.indexed) i: angka(v)};
    return const {};
  }

  static ({num? pj, num? uts, num? uas, Map<int, num?> aspek})? nilaiMentah(Object? sid, String mapel) => _ingat('nm|$sid|$mapel|${akhiranSemester()}', () {
        final s = santri(sid);
        if (s == null) return null;
        final n = get('nilaiMapel', nilaiKey(mapel, '${s['kelas']}'));
        num? f(String k) => angka((n?[k] as Map?)?[sid]);
        final asp = {..._aspekSantri(n, sid)}, o = nilaiMapelLama(sid, mapel, '${s['kelas']}');
        o.aspek.forEach((i, v) => asp[i] ??= v);
        return (pj: f('projek') ?? o.pj, uts: f('pts') ?? o.uts, uas: f('pas') ?? o.uas, aspek: asp);
      });

  static Nilai? nilaiAkhir(Object? sid, String mapel) => _ingat('na|$sid|$mapel|${akhiranSemester()}', () {
        final x = nilaiMentah(sid, mapel);
        if (x == null) return null;
        final kh = kehadiranKelas(sid, mapel).pct;
        final r = rumusNilai(pj: x.pj, uts: x.uts, uas: x.uas, aspek: [for (var i = 0; i < aspek(mapel).length; i++) x.aspek[i]], hadir: kh);
        return (pj: x.pj, uts: x.uts, uas: x.uas, pas: r.pas, rataAspek: r.rataAspek, hadir: kh, akhir: r.akhir, aspek: x.aspek);
      });

  static List<String> kurangNilai(Object? sid, String mapel, [String periode = 'smt']) {
    final x = nilaiMentah(sid, mapel);
    if (x == null) return const [];
    if (periode == 'mid') return x.uts != null ? const [] : const ['UTS'];
    final a = aspek(mapel), ka = [for (final (i, t) in a.indexed) if (x.aspek[i] == null) aspekPendek(t)];
    if (x.pj == null && x.uts == null && x.uas == null && ka.length == a.length) return const ['belum dinilai sama sekali'];
    return [if (x.pj == null) 'projek', if (x.uts == null) 'UTS', if (x.uas == null) 'UAS', if (ka.isNotEmpty) ka.length == a.length ? 'aspek' : ka.join(', ')];
  }

  static bool nilaiKosong(Object? sid, String mapel) => kurangNilai(sid, mapel).firstOrNull == 'belum dinilai sama sekali';
  static bool nilaiLengkap(Object? sid, String mapel) => !kurangNilai(sid, mapel).any(const ['projek', 'UTS', 'UAS', 'aspek', 'belum dinilai sama sekali'].contains);
  static List<({String id, String nama, List<String> kurang})> kurangRapor(Object? sid, [String periode = 'smt']) => [
        for (final m in mapelKelas(_s(santri(sid)?['kelas'])))
          if (kurangNilai(sid, m, periode).isNotEmpty) (id: m, nama: mapelBawaan[m]!, kurang: kurangNilai(sid, m, periode))
      ];

  static List<({String id, String nama, String tgl, int dinilai, int? rata, Map nilai})> projekDalam(String mapel, String kelas, Rentang rg) {
    final d = get('nilaiMapel', nilaiKey(mapel, kelas)), r = rentangHitung(rg);
    return [
      for (final p in (d?['projekList'] as List?) ?? const [])
        if (dalam(p['tgl'] ?? tglWib(d!['ts']), r))
          () {
            final n = ((d!['projekNilai'] as Map?)?[p['id']] as Map?) ?? const {}, v = [for (final x in n.values) if (angka(x) != null) x];
            return (id: '${p['id']}', nama: '${p['nama']}', tgl: '${p['tgl'] ?? tglWib(d['ts'])}', dinilai: v.length, rata: rata(v), nilai: n);
          }()
    ];
  }

  // ---------------- hafalan ----------------
  static Dok? dataAwal(Dok s) => get('dataAwal', '${s['id']}') ?? (s['awal'] as Map?)?.cast<String, dynamic>();
  static Map<String, List<Dok>> get _setoran => _ingat('set', () {
        final m = <String, List<Dok>>{};
        for (final r in all('setoran')) {
          (m['${r['santri']}'] ??= []).add(r);
        }
        for (final l in m.values) {
          l.sort((a, b) => _i(a['ts']).compareTo(_i(b['ts'])));
        }
        return m;
      });
  static List<Dok> setoranSantri(Object? sid) => _setoran['$sid'] ?? const [];
  static Hafalan hafal(Dok s) {
    if (_refSem != null && semesterKini().selesai.compareTo(today()) < 0) return hafalanPada(s, semesterKini().selesai);
    return _ingat('hf|${s['id']}', () => hafalan(dataAwal(s), setoranSantri(s['id'])));
  }

  static Hafalan hafalanPada(Dok s, String t) => t.compareTo(today()) >= 0
      ? _ingat('hf|${s['id']}', () => hafalan(dataAwal(s), setoranSantri(s['id'])))
      : _ingat('hf|${s['id']}|$t', () => hafalan(dataAwal(s), [for (final r in setoranSantri(s['id'])) if (!ada(r['tanggal']) || '${r['tanggal']}'.compareTo(t) <= 0) r]));

  static int barisTotal(Hafalan h) => h.selesai.fold(0, (a, j) => a + juzBaris(j)) + (h.khatam ? 0 : h.baris);
  static double juzPosisi(Hafalan h) => h.selesai.length + (h.khatam ? 0 : min(1, h.baris / juzBaris(h.aktif)));
  static Hafalan posisiDariHal(num v0) {
    final v = max(0, v0), penuh = min(urutanJuz.length, v ~/ 20);
    if (penuh >= urutanJuz.length) return Hafalan([...urutanJuz], urutanJuz.last, 0, true, const []);
    final j = urutanJuz[penuh];
    return Hafalan(urutanJuz.sublist(0, penuh), j, min(juzBaris(j), bulat((v - penuh * 20) * 15)), false, const []);
  }

  /// Posisi di awal semester. [awalSem] = halaman hafalan awal semester yang diisi di data awal.
  static ({Hafalan h, bool dataAwal, num? awalSem}) _posisiAwal(Dok s) {
    final aw = dataAwal(s) ?? const <String, dynamic>{}, sm = semesterKini();
    if (kodeSemester() == '20261' || (aw['awalSemHal'] != null && ada(aw['tgl']) && '${aw['tgl']}'.compareTo(sm.mulai) >= 0)) {
      return (h: hafalan(dataAwal(s), const []), dataAwal: true, awalSem: angka(aw['awalSemHal']));
    }
    return (h: hafalanPada(s, addDays(sm.mulai, -1)), dataAwal: false, awalSem: null);
  }

  static double halSemester(Dok s) {
    final aw = _posisiAwal(s), h = hafal(s);
    return max(0, barisTotal(h) - barisTotal(aw.awalSem != null ? posisiDariHal(aw.awalSem!) : aw.h)) / 15;
  }

  static ({int baris, List<int> juzBaru, int setor}) capaianSemester(Dok s) {
    final aw = _posisiAwal(s), h = hafal(s), sm = semesterKini();
    return (
      baris: bulat(halSemester(s) * 15),
      juzBaru: [for (final j in h.selesai) if (!aw.h.selesai.contains(j)) j],
      setor: setoranSantri(s['id']).where((r) => r['jenis'] == 'ziyadah' && r['lulus'] == true && (aw.dataAwal || ('${r['tanggal']}'.compareTo(sm.mulai) >= 0 && '${r['tanggal']}'.compareTo(sm.selesai) <= 0))).length,
    );
  }

  static num get targetSemester {
    final t = get('target', 'semester');
    final j = angka(t?['juz']);
    return t?['v2'] == true && j != null && j > 0 ? j : 2;
  }

  static bool _hariZiyadah(String t, String? p) {
    final d = hariDari(t);
    return d >= 1 && d <= 5 && hariAktif(t, 'halaqah', p);
  }

  static double targetHarian(String? p, [String? t0]) {
    final t = t0 ?? today(), sm = semesterKini(t);
    if (t.compareTo(sm.mulai) < 0 || t.compareTo(sm.selesai) > 0) return 0;
    final n = _ingat('hzs|${sm.mulai}|${sm.selesai}|$p', () {
      var n = 0;
      for (var x = sm.mulai; x.compareTo(sm.selesai) <= 0; x = addDays(x, 1)) {
        if (_hariZiyadah(x, p)) n++;
      }
      return n;
    });
    return n == 0 ? 0 : targetSemester * 20 * 15 / n;
  }

  static ({int baris, double hal, int hari}) targetBaris(Rentang rg, String? p) => _ingat('tb|${rg.dari}|${rg.sampai}|$p', () {
        final r = rentangHitung(rg);
        var b = 0.0, hari = 0;
        if (!r.kosong) {
          for (var t = r.dari; t.compareTo(r.sampai) <= 0; t = addDays(t, 1)) {
            if (!_hariZiyadah(t, p)) continue;
            final x = targetHarian(p, t);
            if (x == 0) continue;
            hari++;
            b += x;
          }
        }
        return (baris: bulat(b), hal: bulat(b / 15 * 10) / 10, hari: hari);
      });
  static double targetHal(String jenis) {
    final sem = targetSemester * 20.0, bln = sem / bulanAktif, pk = bln / pekanPerBulan;
    return {'harian': pk / 5, 'pekanan': pk, 'bulanan': bln, 'mid': sem / 2, 'semester': sem, 'tahunan': sem * 2}[jenis] ?? pk;
  }

  static String fmtHal(num h) {
    final n = bulat(h * 10), r = n / 10;
    return r >= 20 ? '${fmtAngka(((n + 1) ~/ 2) / 100, 2)} juz' : '${fmtAngka(r)} hal';
  }

  static ({double juz, num target, int pct, bool tercapai, double kurang}) capaianJuz(Dok s) => _ingat('cj|${s['id']}|${akhiranSemester()}', () {
        final aw = _posisiAwal(s), h = hafal(s);
        double prog(Hafalan x, int j) => x.selesai.contains(j) ? 1 : (!x.khatam && j == x.aktif ? min(1, x.baris / juzBaris(j)) : 0);
        final juz = aw.awalSem != null ? max(0.0, juzPosisi(h) - juzPosisi(posisiDariHal(aw.awalSem!))) : urutanJuz.fold(0.0, (x, j) => x + max(0, prog(h, j) - prog(aw.h, j)));
        final t = targetSemester;
        return (juz: bulat(juz * 100) / 100, target: t, pct: min(100, bulat(juz / t * 100)), tercapai: juz >= t, kurang: max(0, bulat((t - juz) * 10) / 10));
      });

  /// Baris baru dari satu setoran ziyadah (yang sudah pernah tercapai tidak dihitung lagi).
  static int barisBaruSetoran(Dok r) {
    if (r['jenis'] != 'ziyadah' || r['lulus'] != true) return 0;
    final m = _ingat('bb|${r['santri']}', () {
      final m = <Object?, int>{}, maks = <int, int>{};
      for (final x in setoranSantri(r['santri'])) {
        final juz = _i(x['juz']);
        if (x['jenis'] != 'ziyadah' || x['lulus'] != true || juz == 0) continue;
        final atas = min(juzBaris(juz), _i(x['sesudah'])), dari = max(maks[juz] ?? 0, _i(x['sebelum']));
        m[x['id']] = max(0, atas - dari);
        maks[juz] = max(maks[juz] ?? 0, atas);
      }
      return m;
    });
    return m[r['id']] ?? max(0, _i(r['sesudah']) - _i(r['sebelum']));
  }

  static ({int baris, int setor, int hari, List<int> tasmi}) hafalanDalam(Object? sid, Rentang rg) {
    final r = rentangHitung(rg), l = [for (final x in setoranSantri(sid)) if (dalam(x['tanggal'], r)) x];
    final z = [for (final x in l) if (x['jenis'] == 'ziyadah' && x['lulus'] == true) x];
    return (baris: z.fold(0, (n, x) => n + barisBaruSetoran(x)), setor: z.length, hari: {for (final x in z) x['tanggal']}.length, tasmi: [for (final x in l) if (x['jenis'] == 'tasmi' && x['lulus'] == true) _i(x['juz'])]);
  }

  static ({Hadir kh, int zBaris, int zHari, int zSetor, int muro, int muroHal, int? muroNilai, int manzil, int? manzilNilai, List<int> tasmiLulus, int tasmiUji, int tahsin, int tahsinHal}) tahfidzDalam(Object? sid, Rentang rg) =>
      _ingat('td|$sid|${rg.dari}|${rg.sampai}', () {
        final r = rentangHitung(rg), l = [for (final x in setoranSantri(sid)) if (dalam(x['tanggal'], r)) x];
        List<Dok> j(String k) => [for (final x in l) if (x['jenis'] == k) x];
        final z = [for (final x in j('ziyadah')) if (x['lulus'] == true) x], m = j('murojaah'), n = j('manzil'), t = j('tasmi');
        final th = [for (final x in tahsinRiwayat(sid)) if (x['jenis'] == 'baca' && dalam(x['tanggal'], r)) x];
        return (
          kh: kehadiranHalaqah(sid, rg),
          zBaris: z.fold(0, (a, x) => a + barisBaruSetoran(x)),
          zHari: {for (final x in z) x['tanggal']}.length,
          zSetor: z.length,
          muro: m.length,
          muroHal: m.fold(0, (a, x) => a + max(1, _i(x['halSampai']) - _i(x['halDari']) + 1)),
          muroNilai: rata([for (final x in m) x['nilai']]),
          manzil: n.length,
          manzilNilai: rata([for (final x in n) x['nilai']]),
          tasmiLulus: [for (final x in t) if (x['lulus'] == true) _i(x['juz'])],
          tasmiUji: t.length,
          tahsin: th.length,
          tahsinHal: th.fold(0, (a, x) => a + (x['dari'] != null ? max(1, _i(x['sampai']) - _i(x['dari']) + 1) : 0)),
        );
      });

  static List<({int juz, String? tgl, int hari})> murojaahJuz(Dok s) {
    final akhir = <int, String>{};
    for (final r in setoranSantri(s['id'])) {
      final j = _i(r['juz']), t = _s(r['tanggal']);
      if (const ['murojaah', 'manzil', 'tasmi'].contains(r['jenis']) && j > 0 && t.isNotEmpty && t.compareTo(akhir[j] ?? '') > 0) akhir[j] = t;
    }
    final l = [for (final (n, j) in hafal(s).selesai.indexed) (n: n, juz: j, tgl: akhir[j], hari: hariAntara(akhir[j] ?? st('mulaiPakai'), today()))]
      ..sort((a, b) => (a.tgl == null) != (b.tgl == null) ? (a.tgl == null ? -1 : 1) : a.hari != b.hari ? b.hari - a.hari : a.n - b.n);
    return [for (final x in l) (juz: x.juz, tgl: x.tgl, hari: x.hari)];
  }

  static List<({String nama, int n})> salahSantri(Object? sid, [String? dari]) {
    final o = <String, int>{};
    for (final r in setoranSantri(sid)) {
      if (dari != null && '${r['tanggal']}'.compareTo(dari) < 0) continue;
      for (final k in (r['salahJenis'] as List?) ?? const []) {
        o['$k'] = (o['$k'] ?? 0) + 1;
      }
    }
    final l = [for (final (i, (k, t)) in jenisSalah.indexed) if ((o[k] ?? 0) > 0) (i: i, nama: t, n: o[k]!)]..sort((a, b) => a.n != b.n ? b.n - a.n : a.i - b.i);
    return [for (final x in l) (nama: x.nama, n: x.n)];
  }

  static ({int n, String? dari}) alpaBeruntun(Dok s, [int batas = 21]) {
    final kelas = <String, List<String>>{};
    for (final (jid, t, d) in _absenKelasSantri['${s['id']}'] ?? const <(String, String, Dok)>[]) {
      if (surat.status(d, s['id'], t, jamJadwal(jid, t)) case final v?) (kelas[t] ??= []).add(v);
    }
    var n = 0;
    String? dari;
    final p = pondokSantri(s);
    for (var i = 0, t = today(); i < batas && t.compareTo(st('mulaiPakai')) >= 0; i++, t = addDays(t, -1)) {
      final v = [for (final se in sesiHari(t, p)) if (statusHalaqah(s, t, se) != null) statusHalaqah(s, t, se)!, ...?kelas[t]];
      if (v.isEmpty) continue;
      if (!v.every((x) => x == 'A')) break;
      n++;
      dari = t;
    }
    return (n: n, dari: dari);
  }

  /// Surah Juz 29/30 yang sudah utuh pada posisi [baris].
  static List<int> surahUtuh(int j, int baris) => [for (final e in (surahAkhirBaris[j] ?? const <int, int>{}).entries) if (e.value <= baris) e.key];

  /// Materi nilai Mid/Semester: [(juz, [(kunci, nama)])].
  static List<(int, List<(String, String)>)> materiUjian(Dok s, String jenis) {
    final sm = semesterKini(), h = hafalanPada(s, jenis == 'mid' ? sm.mid : sm.selesai);
    return [
      for (final j in urutanJuz)
        ...() {
          final penuh = h.selesai.contains(j), b = penuh ? juzBaris(j) : (!h.khatam && j == h.aktif ? h.baris : 0);
          if (b == 0) return const <(int, List<(String, String)>)>[];
          if (j >= 29) {
            final su = surahUtuh(j, b);
            return [if (su.isNotEmpty) (j, [for (final n in su) ('$j:$n', namaSurah[n - 1])])];
          }
          return [(j, [('j$j', penuh ? 'Juz $j (1 juz penuh)' : 'Juz $j (${fmtHal(b / 15)})')])];
        }()
    ];
  }

  static String idUjian(Object? sid) => '$sid${akhiranSemester()}';

  // ---------------- tahsin ----------------
  static Map<String, List<Dok>> get _tahsin => _ingat('tahsin', () {
        final m = <String, List<Dok>>{};
        for (final r in all('tahsin')) {
          (m['${r['santri']}'] ??= []).add(r);
        }
        for (final l in m.values) {
          l.sort((a, b) => _i(a['ts']).compareTo(_i(b['ts'])));
        }
        return m;
      });
  static List<Dok> tahsinRiwayat(Object? sid) => _tahsin['$sid'] ?? const [];
  static Dok? tahsinAwal(Dok s) {
    final o = get('tahsinAwal', '${s['id']}');
    if (o != null) return o['hapus'] == true ? null : o;
    return (s['tahsin'] as Map?)?.cast<String, dynamic>();
  }

  static Tahsin? tahsinStatus(Dok s) => _ingat('ths|${s['id']}', () => tahsinTanpa(s, null));

  /// Status tahsin tanpa satu catatan (dipakai saat catatan itu sedang dikoreksi).
  static Tahsin? tahsinTanpa(Dok s, String? tanpa) {
        final aw = tahsinAwal(s), rec = [for (final r in tahsinRiwayat(s['id'])) if (r['id'] != tanpa) r];
        if (aw == null && rec.isEmpty) return null;
        final x = Tahsin()
          ..tingkat = _s(aw?['tingkat']).isEmpty ? 'iqra' : '${aw!['tingkat']}'
          ..jilid = aw != null ? (_i(aw['jilid']) > 0 ? _i(aw['jilid']) : null) : 1
          ..hal = _i(aw?['hal'])
          ..siapUjian = aw?['ujian'] != null && aw!['ujian'] != false && aw['ujian'] != ''
          ..ket = _s(aw?['ket']);
        var lantai = 0;
        for (final r in rec) {
          if (_i(aw?['ts']) > 0 && _i(r['ts']) > 0 && _i(r['ts']) < _i(aw!['ts'])) continue;
          x.terakhir = r;
          final j = _i(r['jilid']);
          switch (r['jenis']) {
            case 'baca':
              if (r['tingkat'] == 'quran') {
                x.tingkat = 'quran';
                if (ada(r['posisi'])) x.ket = '${r['posisi']}';
                continue;
              }
              if (j > 0 && j < lantai) continue;
              x.tingkat = 'iqra';
              if (j > 0) x.jilid = j;
              if (r['nilai'] != 'U') x.hal = max(j == x.jilid ? x.hal : 0, _i(r['sampai']));
              if (r['siap'] == true || x.hal >= iqraHal) x.siapUjian = true;
            case 'ajukan':
              x.siapUjian = true;
              x.gagal = false;
            case 'ujian':
              if (r['lulus'] == true) {
                x.gagal = false;
                x.siapUjian = false;
                final jj = j > 0 ? j : (x.jilid ?? 0);
                lantai = max(lantai, jj + 1);
                if (jj >= 6) {
                  x.tingkat = 'quran';
                  x.ket = '';
                } else {
                  x.jilid = jj + 1;
                  x.hal = 0;
                }
              } else {
                x.gagal = true;
                x.siapUjian = true;
              }
          }
        }
        x
          ..awalSem = (aw?['awalSem'] as Map?)?.cast<String, dynamic>()
          ..lulus = (aw?['lulus'] as List?) ?? const [];
        return x;
  }
  static bool iqra(Dok s) => tahsinStatus(s)?.quran == false;

  // ---------------- kesantrian ----------------
  static List<Dok> izinAktif([Object? sid]) => [for (final i in all('izin')) if (i['status'] == 'aktif' && (sid == null || i['santri'] == sid)) i];
  /// Rincian sakit tidak pernah tampil atau diminta di aplikasi HP (pemilik 31 Des 2026 08.04: "catatan kesehatan aja bukan catatan sakit apa dll");
  /// yang tersimpan dari web tetap utuh dan dibaca di web. null = cukup kata "Sakit".
  static String? alasanSurat(Dok i) => i['sebab'] == 'sakit' ? null : _s(i['alasan']);

  /// Yang boleh membuka surat izin sakit: wali asrama santri itu, Kesantrian, Mudir, Admin, penulisnya, dan orang tuanya.
  static bool bolehSurat(Dok i) {
    final u = Data.aktif;
    if (i['sebab'] != 'sakit' || u == null) return u != null;
    if (u.wali) return 'w_${i['santri']}' == u.id;
    return i['oleh'] == u.id || asrama(santri(i['santri'])?['asrama'])?['musyrif'] == u.id || u.peran.any(const {'admin', 'mudir', 'wadir_kesantrian'}.contains);
  }

  /// "Sakit", "Izin biasa: acara keluarga", atau alasannya saja pada surat lama.
  static String karenaSurat(Dok i) {
    if (i['jenis'] == 'Skorsing') return ada(i['alasan']) ? '${i['alasan']}' : 'Skorsing';
    final al = alasanSurat(i) ?? '', k = i['sebab'] == 'sakit' ? 'Sakit' : ada(i['sebab']) ? 'Izin biasa' : '';
    return k.isEmpty ? (al.isEmpty ? 'Izin' : al) : al.isEmpty ? k : '$k: $al';
  }

  /// Kelonggaran Kesantrian mencatat kembali (pemilik 31 Des 2026): baru dihitung terlambat sehari sesudah batasnya.
  static const longgarKembali = 24 * 3600000;
  static bool _lewat(Dok i, int ms) => i['status'] == 'aktif' && (waktu(i['kembali']) ?? 1 << 52) + ms < kini();
  static bool lewatBatas(Dok i) => _lewat(i, 0);
  static bool terlambat(Dok i) => _lewat(i, longgarKembali);
  static bool belumDicatat(Dok i) => lewatBatas(i) && !terlambat(i);
  static ({int n, int telat, List<Dok> list}) izinDalam(Object? sid, Rentang rg) {
    final r = rentangHitung(rg), l = [for (final i in all('izin')) if (i['santri'] == sid && i['jenis'] != 'Skorsing' && dalam(tglWib(i['keluar']), r)) i];
    return (n: l.length, telat: l.where((i) => i['telat'] == true || terlambat(i)).length, list: l);
  }

  static int poinBap(Object? sid) => all('bap').where((b) => b['santri'] == sid).fold(0, (n, b) => n + _i(b['poin']));
  static ({int ringan, int sedang, int berat, int poinRingan, int poinSB, List<Dok> bap}) pelanggaranDalam(Object? sid, Rentang rg) {
    final r = rentangHitung(rg);
    var ri = 0, se = 0, be = 0, pr = 0, ps = 0;
    final l = [for (final b in all('bap')) if (b['santri'] == sid && dalam(b['tanggal'], r)) b];
    for (final b in l) {
      switch (_s(b['tingkat'] ?? 'Sedang').toLowerCase()) {
        case 'ringan':
          ri++;
          pr += _i(b['poin']);
        case 'berat':
          be++;
          ps += _i(b['poin']);
        default:
          se++;
          ps += _i(b['poin']);
      }
    }
    return (ringan: ri, sedang: se, berat: be, poinRingan: pr, poinSB: ps, bap: l);
  }

  static bool izinPadaTgl(Object? sid, String t) => izinPadaTanggal('$sid', t, _ingat('izinS', () {
        final m = <String, List<Dok>>{};
        for (final i in all('izin')) {
          (m['${i['santri']}'] ??= []).add({...i, 'keluar': tglWib(i['keluar']), 'kembali': tglWib(i['kembali']), 'kembaliAktual': tglWib(i['kembaliAktual'])});
        }
        return m;
      })['$sid'] ?? const [], today());

  // ---------------- mutaba'ah ----------------
  /// Akun ini ditunjuk menggantikan ustadz [guru] hari ini (digantikan di src/logic.js).
  static bool menggantikan(String guru) => all('izinGuru').any((i) => i['guru'] == guru && i['pengganti'] == Data.aktif?.id && i['guru'] != i['pengganti'] && i['tanggal'] == today());

  static bool asramaTidakDinilai(Dok a, String t) => mutTidakDinilai(a, t, _t['mutLibur'], all('izinGuru')) != null;
  static String? alasanTidakDinilai(Dok s, String t) {
    final a = asrama(s['asrama']);
    final b = a == null ? null : mutTidakDinilai(a, t, _t['mutLibur'], all('izinGuru'));
    if (b != null) return b.alasan;
    if (suratPenuh(s, t) case final i?) return ketSurat(i);
    return izinPadaTgl(s['id'], t) ? 'Santri sedang izin' : null;
  }

  static ({List<String> semua, List<String> dinilai}) hariMutSantri(Dok s, Rentang rg) => _ingat('hm|${s['id']}|${rg.dari}|${rg.sampai}', () {
        final semua = hariAktifDalam(rg, 'mutabaah', pondokSantri(s));
        return (semua: semua, dinilai: [for (final t in semua) if (get('mutabaah', '${s['id']}_$t') != null || alasanTidakDinilai(s, t) == null) t]);
      });
  static List<(String, int)> ibadah(String t, String? p, [Dok? d]) => _ingat('ib|$t|$p|${malamBerlaku(t, d)}', () => ibadahHari(t, p, kalender, catatan: d));

  /// Surat yang menutup jam sebuah butir (butir halaqah = jam sesinya).
  static Dok? suratButir(Dok s, String t, int i) => suratButirPada(surat, s['id'], t, i, jamSesi);
  /// Pulang sehari penuh: tidak perlu diisi.
  static Dok? suratPenuh(Dok s, String t) => suratPenuhPada(surat, s['id'], t);

  /// Nilai tiap butir ibadah satu hari: (nama, indeks, nilai 0..1, status absen halaqah). [d] null = hari pulang yang tidak diisi.
  static List<ButirNilai> nilaiIbadah(Dok s, String t, Dok? d) =>
      nilaiButir(s['id'], t, d, butir: ibadah(t, pondokSantri(s), d), surat: surat, jamSesi: jamSesi, status: (se) => statusHalaqah(s, t, se));

  static ({int? ibadah, int? adab, int hari, int isi, int kosong, int dikecualikan, int menyusul, double potong, (double, int) nIbadah, (int, int) nAdab}) mutPersen(Dok s, [Rentang? rg0]) {
    final rg = rg0 ?? rgSemester;
    return _ingat('mp|${s['id']}|${rg.dari}|${rg.sampai}', () {
      final h = hariMutSantri(s, rg);
      if (h.dinilai.isEmpty) return (ibadah: null, adab: null, hari: 0, isi: 0, kosong: 0, dikecualikan: h.semua.length, menyusul: 0, potong: 1.0, nIbadah: (0.0, 0), nAdab: (0, 0));
      var ib = 0.0, ad = 0, isi = 0, sus = 0, nIb = 0, nAd = 0;
      // halaqah sudah dinilai di Kehadiran halaqah: tidak ikut persen Ibadah sejak aturan baru
      void tambah(String t, Dok? d) {
        for (final x in nilaiIbadah(s, t, d)) {
          if (t.compareTo(absenMulai) >= 0 && ibadahDariHalaqah.containsKey(x.i)) continue;
          nIb++;
          ib += x.nilai;
        }
      }

      for (final t in h.semua) {
        final d = get('mutabaah', '${s['id']}_$t'), penuh = suratPenuh(s, t) != null;
        if (d == null) {
          if (penuh) tambah(t, null);
          continue;
        }
        isi++;
        if (d['menyusul'] == true) sus++;
        tambah(t, d);
        if (!penuh) {
          ad += ((d['adab'] as List?) ?? const []).length;
          nAd += butirAdab.length;
        }
      }
      var pi = isi == 0 ? null : persen(ib, nIb), pa = isi == 0 ? null : persen(ad, nAd);
      final rasio = isi / h.dinilai.length, f = rasio < 0.8 && !hitunganBaru(rg.sampai) ? max(0.6, rasio / 0.8) : 1.0;
      if (f < 1) {
        if (pi != null) pi = bulat(pi * f);
        if (pa != null) pa = bulat(pa * f);
      }
      return (ibadah: pi, adab: pa, hari: h.dinilai.length, isi: isi, kosong: h.dinilai.length - isi, dikecualikan: h.semua.length - h.dinilai.length, menyusul: sus, potong: f, nIbadah: (ib, nIb), nAdab: (ad, nAd));
    });
  }

  /// Musyrif mengisi kurang dari 80% hari: ditulis di samping nilai, nilainya sendiri tidak dikurangi.
  static String mutKurang(({int hari, int isi}) m) => m.hari > 0 && m.isi / m.hari < 0.8 ? ' · data belum lengkap' : '';

  static ({int target, int isi, int? pct, int menyusul, int dikecualikan}) kinerjaMut(Object? aid, Rentang rg) => _ingat('kmut|$aid|${rg.dari}|${rg.sampai}', () {
        var isi = 0, target = 0, sus = 0, dik = 0;
        for (final s in santriAsrama(aid)) {
          final h = hariMutSantri(s, rg);
          target += h.dinilai.length;
          dik += h.semua.length - h.dinilai.length;
          for (final t in h.dinilai) {
            final d = get('mutabaah', '${s['id']}_$t');
            if (d != null) {
              isi++;
              if (d['menyusul'] == true) sus++;
            }
          }
        }
        return (target: target, isi: isi, pct: persen(isi, target), menyusul: sus, dikecualikan: dik);
      });
  /// Capaian tiap butir mutaba'ah, dari hari yang terisi saja.
  static ({int hari, int isi, List<int?> ibadah, List<int?> adab}) mutPerButir(Dok s, Rentang rg) => _ingat('mb|${s['id']}|${rg.dari}|${rg.sampai}', () {
        final h = hariMutSantri(s, rg);
        final docs = [for (final t in h.dinilai) if (get('mutabaah', '${s['id']}_$t') case final d?) (t, d)];
        final jl = [for (final _ in butirIbadah) [0.0, 0.0]];
        for (final (t, d) in <(String, Dok?)>[...docs, if (docs.isNotEmpty) for (final t in h.semua) if (get('mutabaah', '${s['id']}_$t') == null && suratPenuh(s, t) != null) (t, null)]) {
          for (final x in nilaiIbadah(s, t, d)) {
            jl[x.i][0] += x.nilai;
            jl[x.i][1]++;
          }
        }
        final da = [for (final (t, d) in docs) if (suratPenuh(s, t) == null) d];
        return (
          hari: h.dinilai.length,
          isi: docs.length,
          ibadah: [for (final x in jl) persen(x[0], x[1])],
          adab: [for (var i = 0; i < butirAdab.length; i++) persen(da.where((d) => ((d['adab'] as List?) ?? const []).any((y) => _i(y, -1) == i)).length, da.length)],
        );
      });

  static ({String h, String t, String nada}) predikatMut(num? v) => v == null
      ? (h: '—', t: 'Belum ada data', nada: 'muted')
      : v >= 90
          ? (h: 'A', t: 'Istimewa', nada: 'green')
          : v >= 75
              ? (h: 'B', t: 'Baik', nada: 'blue')
              : v >= 60
                  ? (h: 'C', t: 'Cukup', nada: 'gold')
                  : (h: 'D', t: 'Perlu bimbingan', nada: 'red');
}
