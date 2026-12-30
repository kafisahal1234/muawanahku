// Aturan mutaba'ah dan Ceklis Musyrif, mengikuti src/logic.js dan src/s_khidmah.js. Hanya hitungan, tanpa database.
import 'absen.dart';
import 'beranda.dart';
import 'data_web.dart';

const rapelHari = 7;
const alasanTidakDinilaiPilihan = ['Wali asrama sakit', 'Wali asrama izin/pulang', 'Kegiatan pondok', 'Lainnya'];

DateTime _utc(String t) => DateTime.parse('${t}T00:00:00Z');
int _hari(String t) => _utc(t).weekday % 7; // 0 = Ahad

/// Tanggal (WIB) dari isian "2027-01-10T08:00", ISO, atau milidetik.
String tanggalDari(Object? x) {
  if (x is num) return ymd2(DateTime.fromMillisecondsSinceEpoch(x.toInt(), isUtc: true).add(const Duration(hours: 7)));
  final s = '${x ?? ''}';
  return s.length >= 10 ? s.substring(0, 10) : '';
}

/// "Halaqah Malam" selalu di ujung daftar (indeks tersimpan di catatan), tetapi tampil sesudah Ba'diyah Isya. Berlaku sejak [malamMulai], dan
/// hanya pada catatan yang formulirnya sudah memuatnya (`butir` = jumlah butir di formulir pengisi), jadi nilai catatan lama tidak turun.
const malamMulai = '2026-12-31';
final ibMalam = butirIbadah.indexOf('Halaqah Malam');
final urutIbadah = () {
  final u = [for (var i = 0; i < butirIbadah.length; i++) if (i != ibMalam) i];
  return u..insert(butirIbadah.indexOf("Sholat Ba'diyah Isya") + 1, ibMalam);
}();
bool malamBerlaku(String tgl, [Dok? d]) =>
    tgl.compareTo(malamMulai) >= 0 && (d == null || ((d['butir'] as num?) ?? 0) > ibMalam || ((d['ibadah'] as List?) ?? const []).any((x) => x is num && x.toInt() == ibMalam));

/// Butir untuk rapor: (teks, nilai) menurut urutan tampil; Halaqah Malam baru muncul bila sudah ada catatannya di periode itu.
List<(String, int?)> butirRapor(List<int?> nilai) => [for (final i in urutIbadah) if (i != ibMalam || (i < nilai.length && nilai[i] != null)) (butirIbadah[i], i < nilai.length ? nilai[i] : null)];

/// Butir ibadah yang berlaku pada [tgl]: (teks, indeks). Indeks sama dengan data web. [catatan] = isian hari itu; kosong = formulir baru.
List<(String, int)> ibadahHari(String tgl, String? pondok, Map<String, Dok> kalender, {Dok? catatan}) {
  final puasa = butirIbadah.indexWhere((t) => t.toLowerCase().startsWith('puasa sunnah'));
  final wd = _hari(tgl);
  final sesi = sesiAktif(_utc(tgl), pondok, kalender).sesi;
  final libur = {for (final e in ibadahDariHalaqah.entries) if (!sesi.contains(e.value)) e.key};
  return [
    for (final i in urutIbadah)
      if ((i != puasa || wd == 1 || wd == 4) && (i != ibMalam || malamBerlaku(tgl, catatan)) && !libur.contains(i)) (i == puasa ? (wd == 1 ? 'Puasa sunnah Senin' : 'Puasa sunnah Kamis') : butirIbadah[i], i)
  ];
}

/// Butir yang terisi dari absen halaqah: true hadir, false tidak, null belum diabsen.
Map<int, bool?> mutOtomatis(String sid, String? halaqah, String tgl, Map<String, Dok> absenHalaqah) => {
      for (final e in ibadahDariHalaqah.entries)
        e.key: () {
          final d = absenHalaqah['${halaqah}_${tgl}_${e.value}'];
          final v = (d?['status'] as Map?)?[sid];
          if (v != null) return v == 'H';
          return d != null ? false : null;
        }()
    };

/// Alasan hari asrama tidak dinilai (tanda manual, atau wali asrama izin); null = dinilai.
({bool manual, String alasan, String ket})? mutTidakDinilai(Dok asrama, String tgl, Map<String, Dok> mutLibur, Iterable<Dok> izinGuru) {
  final m = mutLibur['${asrama['id']}_$tgl'];
  if (m != null) return (manual: true, alasan: '${m['alasan'] ?? ''}', ket: '${m['ket'] ?? ''}');
  final iz = izinGuru.where((i) => i['guru'] == asrama['musyrif'] && i['tanggal'] == tgl).firstOrNull;
  if (iz == null) return null;
  return (manual: false, alasan: 'Wali asrama ${'${iz['jenis'] ?? 'izin'}'.toLowerCase()} (Izin Guru)', ket: '');
}

bool izinPadaTanggal(String sid, String tgl, Iterable<Dok> izin, String hariIni) => izin.any((i) {
      if (i['santri'] != sid) return false;
      final a = tanggalDari(i['keluar']);
      if (a.isEmpty) return false;
      var b = tanggalDari(i['kembaliAktual']);
      if (b.isEmpty) {
        b = tanggalDari(i['kembali']);
        if (b.isEmpty) b = a;
        if (i['status'] == 'aktif' && b.compareTo(hariIni) < 0) b = hariIni;
      }
      return a.compareTo(tgl) <= 0 && tgl.compareTo(b) <= 0;
    });

bool sakitPadaTanggal(String sid, String tgl, Iterable<Dok> sakit) =>
    sakit.any((x) => x['santri'] == sid && '${x['mulai']}'.compareTo(tgl) <= 0 && ('${x['sembuh'] ?? ''}'.isEmpty || '${x['sembuh']}'.compareTo(tgl) > 0));

/// Hari aktif sebelum [hariIni] yang masih boleh diisi menyusul.
List<String> tanggalRapel(String hariIni, String? pondok, Map<String, Dok> kalender, {int batas = rapelHari}) {
  final mulai = '${kalender['setelan']?['mulaiPakai'] ?? setelanBawaan['mulaiPakai']}';
  return [
    for (var i = 1; i <= batas; i++)
      if (tambahTanggal(hariIni, -i).compareTo(mulai) >= 0 && mutabaahAktif(tambahTanggal(hariIni, -i), pondok, kalender)) tambahTanggal(hariIni, -i)
  ];
}

String tambahTanggal(String t, int n) => ymd2(_utc(t).add(Duration(days: n)));

/// Satu butir ceklis pada suatu hari: unit = pilihan per waktu (atau satu).
class ButirCeklis {
  ButirCeklis(this.id, this.teks, this.ket, this.unit, this.sumber, this.wajibOtomatis);
  final String id, teks, ket;
  final List<String> unit; // "hadir:Shubuh" atau "bangun"
  final String? sumber; // halaqah | setoran | mutabaah
  final bool wajibOtomatis;
}

/// Butir yang berlaku pada [tgl], dikelompokkan seperti web.
List<(String, List<ButirCeklis>)> susunCeklis(String tgl, List<String> sesi, bool mutabaah) {
  final berlaku = butirCeklis(tgl, sesi, mutabaah);
  return [
    for (final (judul, butir) in kelompokCeklis)
      (
        judul,
        [
          for (final (id, teks, ket) in butir)
            if (berlaku.keys.any((k) => k == id || k.startsWith('$id:')))
              () {
                final unit = [for (final k in berlaku.keys) if (k == id || k.startsWith('$id:')) k];
                final (sumber, wajib) = berlaku[unit.first]!;
                return ButirCeklis(id, teks, ket, unit, sumber, wajib);
              }()
        ]
      )
  ].where((g) => g.$2.isNotEmpty).toList();
}
