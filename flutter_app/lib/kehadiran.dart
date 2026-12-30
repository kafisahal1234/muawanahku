// Satu aturan kehadiran untuk absen halaqah, absen kelas, dan butir halaqah di Mutaba'ah: status, bobot, dan surat izin dari
// Kesantrian. Sama dengan src/logic.js (BOBOT_ABSEN, statusAbsen, suratPada, hitungAbsen). Hanya hitungan, tanpa database.
import 'absen.dart' show Dok;

/// Bobot dan aturan baru berlaku untuk catatan mulai tanggal ini; catatan sebelumnya memakai hitungan lama.
const absenMulai = '2027-01-04';

/// null = tidak dihitung sama sekali.
const bobotStatus = <String, double?>{'H': 1, 'T': .8, 'I': .5, 'S': null, 'A': 0};
const namaStatus = {'H': 'Hadir', 'T': 'Terlambat', 'S': 'Sakit', 'I': 'Izin', 'A': 'Alpa'};
const _urutKet = ['H', 'T', 'I', 'S', 'A'];

double? bobotAbsen(String v, String tgl) => tgl.compareTo(absenMulai) < 0 ? (v == 'H' || v == 'T' ? 1 : 0) : bobotStatus[v];

/// Tombol yang tampil di absen pada [tgl].
List<String> opsiAbsen(String tgl) => tgl.compareTo(absenMulai) < 0 ? const ['H', 'S', 'I', 'A'] : const ['H', 'T', 'S', 'I', 'A'];

/// "hadir 100, terlambat 80, izin 50, sakit tidak dihitung, alpa 0"
String get ketBobot => [for (final k in _urutKet) bobotStatus[k] == null ? '${namaStatus[k]!.toLowerCase()} tidak dihitung' : '${namaStatus[k]!.toLowerCase()} ${nilaiStatus(k)}'].join(', ');
int nilaiStatus(String k) => (bobotStatus[k]! * 100).round();

/// Periode yang memakai cara baru untuk merata-rata dan nilai mapel.
bool hitunganBaru(String sampai) => sampai.compareTo(absenMulai) >= 0;

/// milidetik dari angka, ISO, atau "YYYY-MM-DDTHH:mm" (jam pondok)
int? waktuMs(Object? x) {
  if (x is num) return x.toInt();
  final t = x == null ? '' : '$x';
  if (t.isEmpty) return null;
  final d = DateTime.tryParse(t);
  if (d == null) return null;
  return d.isUtc ? d.millisecondsSinceEpoch : DateTime.utc(d.year, d.month, d.day, d.hour, d.minute, d.second).millisecondsSinceEpoch - 7 * 3600000;
}

int _jamWib(String tgl, String jam) {
  final p = jam.split(RegExp('[.:]'));
  return DateTime.parse('${tgl}T00:00:00Z').millisecondsSinceEpoch + ((int.tryParse(p[0]) ?? 12) - 7) * 3600000 + (p.length > 1 ? int.tryParse(p[1]) ?? 0 : 0) * 60000;
}

/// Terlambat tersimpan sebagai status "H" ditambah `telat.<santri> = true`, supaya aplikasi lama membacanya hadir.
String? statusMentah(Dok? d, Object? sid) {
  final v = (d?['status'] as Map?)?[sid];
  if (v == null || v == '') return null;
  return v == 'H' && (d!['telat'] as Map?)?[sid] == true ? 'T' : '$v';
}

/// Isian layar ({santri: H/T/S/I/A}) menjadi bentuk yang disimpan.
({Map<String, String> status, Map<String, bool> telat}) statusSimpan(Map<String, String> st) =>
    (status: {for (final e in st.entries) e.key: e.value == 'T' ? 'H' : e.value}, telat: {for (final e in st.entries) if (e.value == 'T') e.key: true});

String? statusSurat(Dok? i) => i == null ? null : (i['sebab'] == 'sakit' ? 'S' : 'I');
String ketSurat(Dok? i) {
  if (i == null) return '';
  if (i['jenis'] == 'Skorsing') return 'Skorsing';
  final keluar = i['jenis'] == 'Keluar';
  return i['sebab'] == 'sakit' ? (keluar ? 'Sakit, izin keluar' : 'Sakit, izin pulang') : (keluar ? 'Izin keluar' : 'Izin pulang');
}

typedef _Masa = ({Dok i, int a, int b});

/// Surat izin (mk_izin) yang mengisi dan mengunci absen, dari jam keluar sampai dicatat kembali.
class SuratIzin {
  SuratIzin(Map<String, Dok> izin) {
    for (final e in izin.entries) {
      _id.add(e.key);
      final i = e.value, a = waktuMs(i['keluar']);
      if (i['santri'] == null || a == null) continue;
      final aktual = waktuMs(i['kembaliAktual']);
      final _Masa m = (i: {...i, 'id': e.key}, a: a, b: aktual ?? (i['status'] == 'aktif' ? 1 << 52 : waktuMs(i['kembali']) ?? a));
      final l = _m['${i['santri']}'] ??= [];
      i['sebab'] == 'sakit' ? l.insert(0, m) : l.add(m); // dua surat bertumpuk: yang sakit menang
    }
  }
  static final kosong = SuratIzin(const {});
  final _m = <String, List<_Masa>>{};
  final _id = <String>{};

  /// Surat yang menutup jam itu; null = tidak ada.
  Dok? pada(Object? sid, String tgl, String jam) {
    if (tgl.compareTo(absenMulai) < 0) return null;
    final l = _m['$sid'];
    if (l == null) return null;
    final t = _jamWib(tgl, jam);
    for (final x in l) {
      if (x.a <= t && t < x.b) return x.i;
    }
    return null;
  }

  /// Isian awal absen baru. Sebelum aturan baru: izin yang mencakup tanggalnya terisi "I" dan masih bisa diubah.
  String awal(Object? sid, String tgl, String jam) {
    if (tgl.compareTo(absenMulai) >= 0) return statusSurat(pada(sid, tgl, jam)) ?? 'H';
    final hari = DateTime.parse('${tgl}T00:00:00Z').millisecondsSinceEpoch - 7 * 3600000;
    return (_m['$sid'] ?? const <_Masa>[]).any((x) => x.a < hari + 86400000 && x.b >= hari) ? 'I' : 'H';
  }

  /// Isian yang ditulis dari surat gugur bila suratnya sudah dihapus atau tidak lagi menutup sesi itu.
  bool _gugur(Dok? d, Object? sid) {
    final id = (d?['surat'] as Map?)?[sid];
    return id is String && id.isNotEmpty && _id.isNotEmpty;
  }

  /// Isian yang tersimpan (dipanggil sesudah [pada] diperiksa).
  String? isian(Dok? d, Object? sid) => _gugur(d, sid) ? null : statusMentah(d, sid);

  /// Status satu sesi yang sudah diabsen: surat menang atas isian ustadz. [d] null = belum diabsen, tidak dihitung.
  String? status(Dok? d, Object? sid, String tgl, String jam) => d == null ? null : statusSurat(pada(sid, tgl, jam)) ?? isian(d, sid);

  /// Tanda yang disimpan bila isian [v] berasal dari surat, bukan dari ustadz.
  String? tanda(Dok? d, Object? sid, String v, String tgl, String jam) {
    final i = pada(sid, tgl, jam), t = (d?['surat'] as Map?)?[sid];
    return i != null && v == statusSurat(i) && (statusMentah(d, sid) == null || (t is String && t.isNotEmpty)) ? '${i['id']}' : null;
  }
}

/// Hasil hitungan kehadiran: jumlah bobot dibagi pertemuan yang diabsen dan berbobot, langsung dari catatan harian.
class Hadir {
  int h = 0, t = 0, s = 0, i = 0, a = 0, sesi = 0, hari = 0;
  int bagi = 0, lama = 0; // bagi = yang masuk pembagi; lama = yang tanggalnya sebelum aturan baru
  double dapat = 0;
  int get tot => h + t + s + i + a; // yang sudah diabsen
  int get kosong => sesi - tot;
  int? get pct => bagi == 0 ? null : (dapat / bagi * 100 + 0.5).floor();

  /// false bila lebih dari separuh yang diabsen tidak ikut dihitung (sakit lama).
  bool get cukup => tot == 0 || bagi * 2 >= tot;
  int operator [](String k) => switch (k) { 'H' => h, 'T' => t, 'S' => s, 'I' => i, 'A' => a, _ => 0 };

  void tambah(String v, String tgl) {
    switch (v) {
      case 'H':
        h++;
      case 'T':
        t++;
      case 'S':
        s++;
      case 'I':
        i++;
      case 'A':
        a++;
      default:
        return;
    }
    if (tgl.compareTo(absenMulai) < 0) lama++;
    if (bobotAbsen(v, tgl) case final b?) {
      dapat += b;
      bagi++;
    }
  }

  static Hadir jumlah(Iterable<Hadir> l) {
    final o = Hadir();
    for (final x in l) {
      o
        ..h += x.h
        ..t += x.t
        ..s += x.s
        ..i += x.i
        ..a += x.a
        ..sesi += x.sesi
        ..bagi += x.bagi
        ..lama += x.lama
        ..dapat += x.dapat;
    }
    return o;
  }

  /// "dari 20 halaqah, 1 terlambat, 2 izin, 1 sakit"
  String teks([String satuan = 'sesi']) => tot == 0
      ? ''
      : [
            'dari $tot $satuan',
            for (final k in _urutKet.skip(1)) if (this[k] > 0) '${this[k]} ${namaStatus[k]!.toLowerCase()}'
          ].join(', ') +
          (cukup ? '' : ' · data belum cukup');
}
