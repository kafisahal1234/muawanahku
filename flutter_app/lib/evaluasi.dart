// Mesin evaluasi: satu sumber angka untuk Laporan Berkala, evaluasi di layar Rekap, dan Kinerja (src/evaluasi.js,
// rekapKhidmah di src/s_khidmah.js). Hanya membaca data. Hasilnya dicocokkan dengan web di test/aturan_test.dart.
import 'dart:math';

import 'beranda.dart' show butirCeklis;
import 'asal_nilai.dart';
import 'aturan_nilai.dart';
import 'data.dart';
import 'data_web.dart';
import 'kesantrian.dart' show aksesBap, ambangPoin;
import 'sehat.dart' show bapRentang, bulanGeser;
import 'silabus.dart' show RingkasSilabus, ringkasSilabus;

/// Satu angka ringkas; [lalu] diisi dari periode sebelumnya.
class AngkaEv {
  AngkaEv(this.k, this.label, this.v, this.teks, {this.sat = '', this.satLalu = '', this.ket = '', this.nada = '', this.naikBaik = true, this.asal});
  final AsalNilai? asal; // ketuk angkanya untuk melihat isinya
  final String k, label, teks, sat, satLalu, ket, nada;
  final num? v;
  final bool naikBaik;
  num? lalu;
  String? laluLabel;
}

/// Satu butir "perlu ditindak" atau "kabar baik".
class ButirEv {
  ButirEv({this.id, required this.jenis, required this.nama, this.sub = '', this.isu = const [], this.t = '', this.skor = 0, this.pj, this.pondok, this.wadir, this.subjek});
  final String? id, pj, pondok, wadir, subjek;
  final String jenis, nama, sub, t;
  final List<String> isu;
  final num skor;
}

/// Baris perbandingan dua pondok (Yayasan).
class BandingEv {
  BandingEv(this.t, this.v29, this.v21, this.lalu29, this.lalu21, this.f, {this.rendahBaik = false});
  final String t;
  final num? v29, v21, lalu29, lalu21;
  final String Function(num?) f;
  final bool rendahBaik;
}

class Ev {
  Ev(this.kunci, this.judul, {this.kosong = false, List<AngkaEv>? ringkas}) : ringkas = ringkas ?? [];
  final String kunci;
  String judul, lingkup = '', kelompok = '', catatan = '';
  String? labelPerhatian, labelBaik, laluLabel, kunciPeriode, jenisPeriode;
  bool kosong;
  final List<AngkaEv> ringkas;
  final kesimpulan = <String>[];
  var perhatian = <ButirEv>[], baik = <ButirEv>[];
  List<BandingEv>? banding;

  /// Kemajuan silabus sampai akhir periode (hanya bidang KBM).
  RingkasSilabus? silabus;
  List<String> kol = const [];
  List<List<Object?>> baris = const [];
  ({String? kunci, String label, List<ButirEv> butir})? perhatianLalu;
  List<KesantrianSantri> data = const [];
  num? angkaDari(String k) => ringkas.where((r) => r.k == k).firstOrNull?.v;
}

typedef KesantrianSantri = ({Dok s, int ringan, int sedang, int berat, int poin, int total, int poinAkhir, int izin, int telat, List<Dok> izinList, List<Dok> bap, int sakit, int sakitLama});

/// Urut tanpa mengubah susunan yang nilainya sama (sort Dart tidak menjaminnya).
List<T> urutStabil<T>(Iterable<T> l, int Function(T, T) f) {
  final x = l.indexed.toList()..sort((a, b) => f(a.$2, b.$2) != 0 ? f(a.$2, b.$2) : a.$1 - b.$1);
  return [for (final e in x) e.$2];
}

int _jml<T>(Iterable<T> xs, num? Function(T) f) => xs.fold<num>(0, (n, x) => n + (f(x) ?? 0)).toInt();
String _p(num? v) => v == null ? '—' : '$v%';
String _hal(num baris) => L.fmtHal(baris / 15);
String nadaPct(num? v) => v == null ? 'mut' : v >= 90 ? 'hijau' : v >= 75 ? 'biru' : v >= 60 ? 'emas' : 'merah';
String _nmPendek(String n) => n.split(' ').take(2).join(' ');
String _daftar(List<(String, String)> xs, [int n = 3]) => '${xs.take(n).map((x) => '${_nmPendek(x.$1)} (${x.$2})').join(', ')}${xs.length > n ? ', dan ${xs.length - n} lainnya' : ''}';
String mapelNama(String m) => mapelBawaan[m] ?? m;
String namaHalaqah(Dok s) => '${L.halaqah(s['halaqah'])?['nama'] ?? 'Belum ada halaqah'}';
String namaAsrama(Object? id) => '${L.asrama(id)?['nama'] ?? 'Belum ada asrama'}';
String? _guruHalaqah(Dok s) => L.halaqah(s['halaqah'])?['guru'] as String?;
String? _musyrif(Dok s) => L.asrama(s['asrama'])?['musyrif'] as String?;

/// Pondok tempat seorang ustadz bertugas (L.pondokStaff).
List<String> pondokStaf(Dok? g) {
  if (g == null) return const [];
  final r = L.peran(g);
  return {
    if (L.asramaDari(g['id']) case final a?) '${a['pondok']}',
    if (L.halaqahDari(g['id'])?['pondok'] case final p?) '$p',
    for (final (_, k) in L.ajar(g)) pondokKelas(k),
    if (ada(g['pondok']) && r.contains('wadir_kesantrian')) '${g['pondok']}',
    if (ada(g['mudirPondok']) && r.contains('mudir')) '${g['mudirPondok']}',
  }.toList();
}

String? wadirUntuk(String peran, String? pondok) {
  final l = [for (final s in L.daftarStaf) if (L.peran(s).contains(peran)) s];
  final x = peran == 'wadir_kesantrian' && pondok != null ? l.where((s) => s['pondok'] == pondok).firstOrNull : null;
  return (x ?? l.firstOrNull)?['id'] as String?;
}

// ---------------- periode & pembanding ----------------
const jenisLabel = {'harian': 'Harian', 'pekanan': 'Pekanan', 'bulanan': 'Bulanan', 'mid': 'Tengah Semester', 'semester': 'Semester', 'tahunan': 'Tahunan'};
const laluLabel = {'harian': 'kemarin', 'pekanan': 'pekan lalu', 'bulanan': 'bulan lalu', 'mid': 'mid semester lalu', 'semester': 'semester lalu'};

Rentang? rgSebelum(String jenis, Rentang rg) {
  if (jenis == 'tahunan') return null;
  final p = L.periodeRange(jenis, L.addDays(rg.dari, -1));
  return p.dari == rg.dari || L.rentangHitung(p).kosong ? null : p;
}

const _jumlah = {'zi', 'tz', 'mu', 'iz', 'tl', 'pl', 'po'};

/// Selama periode berjalan, angka jumlah dibanding potongan periode lalu yang sama panjang.
Rentang? _rgSebanding(Rentang rg, Rentang? rl) {
  final t = L.today();
  if (rl == null || rg.sampai.compareTo(t) <= 0 || rg.dari.compareTo(t) > 0) return null;
  final s = L.addDays(rl.dari, L.hariAntara(rg.dari, t));
  return s.compareTo(rl.sampai) >= 0 ? null : (dari: rl.dari, sampai: s, label: '${L.fmtShort(rl.dari)} – ${L.fmtShort(s)}');
}

String? selisihTeks(AngkaEv r, [String label = 'periode lalu']) {
  if (r.lalu == null || r.v == null) return null;
  final l = r.laluLabel ?? label, d = bulat((r.v! - r.lalu!) * 10) / 10;
  if (d == 0) return 'sama dengan $l';
  return '${d > 0 ? 'naik' : 'turun'} ${fmtAngka(d.abs())}${r.sat == '%' ? ' poin' : r.satLalu} dari $l';
}

bool? selisihBaik(AngkaEv r) => r.lalu == null || r.v == null || r.v == r.lalu ? null : (r.v! > r.lalu!) == r.naikBaik;
String kunciPeriode(String jenis, Rentang rg) => '$jenis-${rg.dari}';

/// Hitung satu evaluasi lalu bandingkan dengan periode sebelumnya.
Ev denganLalu(Ev Function(Rentang) fn, String jenis, Rentang rg) {
  final ev = fn(rg), rl = rgSebelum(jenis, rg);
  ev
    ..jenisPeriode = jenis
    ..kunciPeriode = kunciPeriode(jenis, rg);
  if (rl == null) return ev;
  final lb = laluLabel[jenis] ?? 'periode lalu', rs = _rgSebanding(rg, rl), evL = fn(rl);
  Ev? potong;
  if (rs != null) {
    final rh = L.rentangHitung(rs);
    if (!rh.kosong && rh.dari == rs.dari) potong = fn(rs);
  }
  for (final r in ev.ringkas) {
    final jumlah = r.sat != '%' && _jumlah.contains(r.k);
    if (jumlah && rs != null && potong == null) continue;
    final sumber = potong != null && jumlah ? potong : evL, l = sumber.angkaDari(r.k);
    if (l != null && r.v != null) {
      r.lalu = l;
      if (potong != null && jumlah) r.laluLabel = '${rs!.label} ($lb, hari yang sama)';
    }
  }
  ev
    ..laluLabel = lb
    ..perhatianLalu = (kunci: kunciPeriode(jenis, rl), label: lb, butir: evL.perhatian);
  return ev;
}

/// Vonis satu kalimat di atas setiap evaluasi.
({String nada, String t})? vonis(Ev ev) {
  if (ev.banding != null) return null;
  if (ev.kosong) return (nada: 'mut', t: 'Belum ada data pada periode ini.');
  String kecil(String s) => s.split(' ').map((k) => k.length > 1 && k == k.toUpperCase() ? k : k.toLowerCase()).join(' ');
  List<String> lb(String n) => [for (final x in ev.ringkas) if (x.nada == n) kecil(x.label)];
  final m = lb('merah'), e = lb('emas'), n = ev.perhatian.length, t = n > 0 ? ' $n hal perlu ditindak.' : '';
  if (m.isNotEmpty) return (nada: 'merah', t: 'Perlu perhatian: ${m.join(', ')}.$t');
  if (e.isNotEmpty) return (nada: 'emas', t: 'Cukup baik. Perlu ditingkatkan: ${e.join(', ')}.$t');
  return (nada: 'hijau', t: 'Alhamdulillah, secara umum baik.$t');
}

// ---------------- tahfidz ----------------
class TahfidzSantri {
  TahfidzSantri(this.s, this.rg)
      : x = L.tahfidzDalam(s['id'], rg),
        iq = L.iqra(s) {
    final p = L.pondokSantriDok(s), hari = [for (final t in L.hariAktifDalam(rg, 'halaqah', p)) if (L.hariDari(t) != 6) t];
    final z = <String, int>{}, m = <String, int>{}, u = <String, int>{};
    for (final r in L.setoranSantri(s['id'])) {
      final t = '${r['tanggal']}';
      if (r['jenis'] == 'ziyadah') {
        z[t] = (z[t] ?? 0) + 1;
        if (r['lulus'] != true) u[t] = (u[t] ?? 0) + 1;
      } else if (r['jenis'] == 'murojaah') {
        m[t] = (m[t] ?? 0) + 1;
      }
    }
    final th = {for (final r in L.tahsinRiwayat(s['id'])) if (r['jenis'] == 'baca') '${r['tanggal']}'};
    for (final t in hari) {
      final setor = z.containsKey(t) || m.containsKey(t);
      if (!setor && !L.sesiHari(t, p).any((se) => const {'H', 'T'}.contains(L.statusHalaqah(s, t, se)))) continue;
      hadir++;
      ulang += u[t] ?? 0;
      if (iq) {
        if (!th.contains(t)) tanpaT++;
        continue;
      }
      if (!z.containsKey(t)) tanpaZ++;
      if (!m.containsKey(t)) tanpaM++;
    }
    tg = L.targetBaris(rg, p).baris;
  }
  final Dok s;
  final Rentang rg;
  final bool iq;
  final ({Hadir kh, int zBaris, int zHari, int zSetor, int muro, int muroHal, int? muroNilai, int manzil, int? manzilNilai, List<int> tasmiLulus, int tasmiUji, int tahsin, int tahsinHal}) x;
  int hadir = 0, tanpaZ = 0, tanpaM = 0, tanpaT = 0, ulang = 0, tg = 0;
  bool get capai => !iq && tg > 0 && x.zBaris >= tg;
  int? get pctTarget => !iq && tg > 0 ? min(999, bulat(x.zBaris / tg * 100)) : null;
}

Ev evTahfidz(List<Dok> list, Rentang rg, {List<Object?>? halaqah}) {
  final d = [for (final s in list) TahfidzSantri(s, rg)], q = [for (final o in d) if (!o.iq) o], iqro = [for (final o in d) if (o.iq) o];
  String tgT(String p) {
    final t = L.targetBaris(rg, p);
    return 'target ${fmtAngka(t.hal)} halaman (${t.hari} hari aktif)';
  }

  final pq = {for (final o in q) L.pondokSantriDok(o.s)}.toList(), tgTeks = pq.length == 1 ? tgT(pq.first) : pq.map((p) => 'Pondok $p ${tgT(p)}').join('; ');
  final kh = rata([for (final o in d) o.x.kh.pct]), baris = _jml(q, (o) => o.x.zBaris), capai = q.where((o) => o.capai).length;
  final tz = _jml(q, (o) => o.tanpaZ), tm = _jml(q, (o) => o.tanpaM), alpa = _jml(d, (o) => o.x.kh.a), muro = _jml(q, (o) => o.x.muroHal), tasmi = _jml(d, (o) => o.x.tasmiLulus.length);
  final hqs = halaqah ?? {for (final s in list) if (ada(s['halaqah'])) s['halaqah']}.toList(), kin = [for (final h in hqs) L.kinerjaHalaqah(h, rg)];
  final nIsi = _jml(kin, (k) => k.isi), nSesi = _jml(kin, (k) => k.sesi), absenGuru = persen(nIsi, nSesi), lk = L.lengkapAbsen(nIsi, nSesi);
  final ev = Ev('tahfidz', 'Tahfidz', kosong: !d.any((o) => o.hadir > 0 || o.x.kh.tot > 0), ringkas: [
    AngkaEv('kh', 'Kehadiran halaqah', asal: AsalNilai('halaqah', rg, list: list), kh, _p(kh), sat: '%', ket: lk.teks, nada: nadaPct(kh)),
    if (q.isNotEmpty) ...[
      AngkaEv('zi', 'Ziyadah', bulat(baris / 15 * 10) / 10, _hal(baris), satLalu: ' hal', ket: '$capai/${q.length} santri capai target', nada: capai / q.length >= 0.75 ? 'hijau' : capai > 0 ? 'emas' : 'merah'),
      AngkaEv('tz', 'Tidak setor ziyadah', tz, '$tz×', satLalu: '×', naikBaik: false, ket: 'hari hadir tanpa ziyadah', nada: tz > 0 ? 'merah' : 'hijau'),
      AngkaEv('mu', 'Murojaah', muro, '$muro hal', satLalu: ' hal', ket: '$tm× hari tanpa murojaah', nada: 'biru'),
    ],
    if (absenGuru != null) AngkaEv('ag', 'Absen guru terisi', absenGuru, _p(absenGuru), sat: '%', nada: nadaPct(absenGuru)),
  ]);
  bool jarangMuro(TahfidzSantri o) => o.tanpaM >= 2 && o.tanpaM / max(1, o.hadir) >= 0.4;
  for (final o in d) {
    final isu = <String>[], sub = 'Kelas ${o.s['kelas']} · ${namaHalaqah(o.s)}', tgH = _hal(o.tg);
    var skor = 0;
    if (o.x.kh.a > 0) {
      isu.add('Alpa ${o.x.kh.a} sesi');
      skor += o.x.kh.a * 3;
    }
    if (!o.iq) {
      if (o.tanpaZ >= 2 || (o.hadir >= 3 && o.tanpaZ / o.hadir >= 0.3)) {
        isu.add('${o.tanpaZ}× tidak setor ziyadah');
        skor += o.tanpaZ * 2;
      }
      if (jarangMuro(o)) {
        isu.add('${o.tanpaM}× tidak murojaah');
        skor += o.tanpaM;
      }
      if (o.tg > 0 && o.x.zBaris < o.tg / 2) {
        isu.add(o.x.zBaris > 0 ? 'Ziyadah ${_hal(o.x.zBaris)} dari target $tgH' : 'Belum ada ziyadah (target $tgH)');
        skor += 3;
      }
      if (o.ulang >= 2) {
        isu.add('Ziyadah diulang ${o.ulang}×');
        skor += o.ulang;
      }
    } else if (o.tanpaT >= 2) {
      isu.add("${o.tanpaT}× tidak membaca Iqro'");
      skor += o.tanpaT * 2;
    }
    if (isu.isNotEmpty) ev.perhatian.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: sub, isu: isu, skor: skor, pj: _guruHalaqah(o.s), pondok: L.pondokSantriDok(o.s)));
    final bk = [
      if (o.capai) 'Ziyadah ${_hal(o.x.zBaris)}, target tercapai',
      if (o.x.tasmiLulus.isNotEmpty) "Lulus tasmi' juz ${o.x.tasmiLulus.join(', ')}",
      if (!o.iq && o.hadir >= 3 && o.tanpaZ == 0 && o.x.kh.a == 0) 'Setor ziyadah setiap hari hadir',
    ];
    if (bk.isNotEmpty) ev.baik.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: sub, t: bk.join(' · '), skor: bk.length * 10 + o.x.zBaris / 15));
  }
  _urutkan(ev);
  final k = ev.kesimpulan;
  if (ev.kosong) {
    k.add('Belum ada absen maupun setoran yang tercatat pada periode ini.');
  } else {
    k.add('Kehadiran halaqah ${_p(kh)}${alpa > 0 ? ', dengan $alpa sesi alpa' : ', tanpa alpa'}.');
    if (q.isNotEmpty) k.add('$capai dari ${q.length} santri mencapai target ziyadah periode ini ($tgTeks); total hafalan baru ${_hal(baris)}.');
    final ts = urutStabil(q.where((o) => o.tanpaZ >= 2), (a, b) => b.tanpaZ - a.tanpaZ);
    if (ts.isNotEmpty) {
      k.add('${ts.length} santri tidak setor ziyadah 2 hari atau lebih: ${_daftar([for (final o in ts) ('${o.s['nama']}', '${o.tanpaZ}×')])}.');
    } else if (q.isNotEmpty) {
      k.add('Tidak ada santri yang tidak setor ziyadah 2 hari atau lebih.');
    }
    final jr = q.where(jarangMuro).length;
    if (jr > 0) k.add('$jr santri jarang murojaah (lebih dari 40% hari hadir tanpa murojaah).');
    if (iqro.isNotEmpty) k.add("${iqro.length} santri masih Iqro'; ${iqro.where((o) => o.tanpaT >= 2).length} di antaranya tidak membaca 2 hari atau lebih.");
    if (absenGuru != null && absenGuru < 90) k.add('Absen halaqah oleh guru baru terisi $absenGuru% sesi (${lk.teks}). Sesi yang belum diabsen tidak ikut dihitung, jadi persen kehadiran santri hanya menggambarkan sesi yang sudah diabsen.');
    if (tasmi > 0) k.add("Alhamdulillah, $tasmi juz lulus tasmi' pada periode ini.");
  }
  ev
    ..kol = const ['Santri', 'Kelas', 'Halaqah', 'Hadir', 'Alpa', 'Ziyadah', 'Target', 'Tidak setor', 'Tidak murojaah', 'Murojaah', 'Diulang', "Tasmi'"]
    ..baris = [
      for (final o in d)
        [o.s['nama'], o.s['kelas'], namaHalaqah(o.s), _p(o.x.kh.pct), o.x.kh.a, o.iq ? "Iqro'" : _hal(o.x.zBaris), o.iq ? '—' : _hal(o.tg), o.iq ? "${o.tanpaT}× (Iqro')" : '${o.tanpaZ}×', o.iq ? '—' : '${o.tanpaM}×', o.iq ? '—' : '${o.x.muroHal} hal', o.ulang, o.x.tasmiLulus.isEmpty ? '—' : 'Juz ${o.x.tasmiLulus.join(', ')}']
    ]
    ..catatan = '$ketHadir Jumlah sesi yang sudah diabsen ditulis di sampingnya, dan "data belum lengkap" bila kurang dari 80%. Tidak setor = hari halaqah Senin–Jumat ketika santri hadir tetapi tidak ada setoran ziyadah/murojaah. Hari santri sakit, izin, atau alpa tidak dihitung di sini (alpa dicatat tersendiri). Target = target semester dibagi rata ke hari halaqah aktif Senin–Jumat (libur tidak dihitung), sebanyak hari aktif yang sudah berjalan. 15 baris = 1 halaman; Juz 30 = 23 halaman, juz lain 20 halaman.';
  return ev;
}

void _urutkan(Ev ev) {
  ev
    ..perhatian = urutStabil(ev.perhatian, (a, b) => b.skor.compareTo(a.skor))
    ..baik = urutStabil(ev.baik, (a, b) => b.skor.compareTo(a.skor));
}

// ---------------- mutaba'ah asrama ----------------
String singkatIbadah(String n) => n.replaceFirst(RegExp('^Sholat '), '').replaceFirst(' takbiratul ihram bersama imam', ' berjamaah').replaceFirst(' 2 rakaat sebelum Shubuh', 'Qabliyah Shubuh');
({List<(String, int)> sering, int? nilai, int? ibadah, int? adab, int isi, int kosong}) mutSantri(Dok s, Rentang rg) {
  final m = L.mutPersen(s, rg), luput = <String, int>{};
  for (final t in L.hariMutSantri(s, rg).dinilai) {
    final d = L.get('mutabaah', '${s['id']}_$t');
    if (d == null) continue;
    for (final x in L.nilaiIbadah(s, t, d)) {
      if (x.nilai == 0) luput[x.nama] = (luput[x.nama] ?? 0) + 1;
    }
  }
  return (sering: urutStabil([for (final e in luput.entries) (e.key, e.value)], (a, b) => b.$2 - a.$2), nilai: m.ibadah == null ? null : bulat((m.ibadah! + m.adab!) / 2), ibadah: m.ibadah, adab: m.adab, isi: m.isi, kosong: m.kosong);
}

Ev evAsrama(List<Dok> list, Rentang rg, {List<Dok>? asrama}) {
  final d = [for (final s in list) (s: s, m: mutSantri(s, rg))], ib = rata([for (final o in d) o.m.ibadah]), ad = rata([for (final o in d) o.m.adab]);
  final asr = asrama ?? [for (final a in {for (final s in list) s['asrama']}) if (L.asrama(a) case final x?) x], ku = [for (final a in asr) L.kinerjaMut(a['id'], rg)];
  final terisi = persen(_jml(ku, (k) => k.isi), _jml(ku, (k) => k.target)), luput = <String, int>{};
  for (final o in d) {
    for (final (n, c) in o.m.sering) {
      luput[n] = (luput[n] ?? 0) + c;
    }
  }
  final rh = L.rentangHitung(rg), rg2 = rh.kosong ? null : (dari: L.addDays(rh.sampai, -13), sampai: rh.sampai, label: ''), dua = <(String, String)>[];
  final seringAll = urutStabil([for (final e in luput.entries) (e.key, e.value)], (a, b) => b.$2 - a.$2).take(3);
  final ev = Ev('asrama', "Mutaba'ah asrama", kosong: _jml(d, (o) => o.m.isi) == 0, ringkas: [
    AngkaEv('ib', 'Ibadah', asal: AsalNilai('mut', rg, list: list), ib, _p(ib), sat: '%', nada: nadaPct(ib)),
    AngkaEv('ad', 'Adab', asal: AsalNilai('mut', rg, list: list), ad, _p(ad), sat: '%', nada: nadaPct(ad)),
    AngkaEv('mt', "Mutaba'ah terisi", terisi, _p(terisi), sat: '%', nada: nadaPct(terisi)),
  ]);
  for (final o in d) {
    final isu = <String>[], m = o.m, sub = 'Kelas ${o.s['kelas']} · Asrama ${namaAsrama(o.s['asrama'])}';
    num skor = 0;
    if (m.ibadah != null && m.ibadah! < 75) {
      isu.add('Ibadah ${m.ibadah}%');
      skor += (75 - m.ibadah!) / 5;
    }
    if (m.adab != null && m.adab! < 75) {
      isu.add('Adab ${m.adab}%');
      skor += (75 - m.adab!) / 5;
    }
    final top = [for (final x in m.sering) if (m.isi > 0 && x.$2 / m.isi >= 0.5) x].take(2);
    if (top.isNotEmpty) {
      isu.add('Sering terlewat: ${top.map((x) => '${singkatIbadah(x.$1)} ${x.$2}×').join(', ')}');
      skor += top.length;
    }
    if (rg2 != null) {
      final m2 = L.mutPersen(o.s, rg2), n2 = rata([m2.ibadah, m2.adab]);
      if (m2.isi >= 3 && n2 != null && n2 < 60) {
        isu.add("Mutaba'ah 2 pekan terakhir $n2%");
        skor += 4;
        dua.add(('${o.s['nama']}', '$n2%'));
      }
    }
    if (isu.isNotEmpty) ev.perhatian.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: sub, isu: isu, skor: skor, pj: _musyrif(o.s), pondok: L.pondokSantriDok(o.s)));
    if (m.nilai != null && m.nilai! >= 95 && m.isi >= 3) ev.baik.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: sub, t: 'Ibadah ${m.ibadah}% · adab ${m.adab}%', skor: m.nilai!));
  }
  _urutkan(ev);
  final k = ev.kesimpulan;
  if (ev.kosong) {
    k.add("Belum ada mutaba'ah yang diisi pada periode ini.");
  } else {
    k.add('Rata-rata ibadah ${_p(ib)} dan adab ${_p(ad)} (${L.predikatMut(rata([ib, ad])).t.toLowerCase()}).');
    if (seringAll.isNotEmpty) k.add('Amalan yang paling sering terlewat: ${seringAll.map((x) => '${singkatIbadah(x.$1)} (${x.$2}×)').join(', ')}.');
    final rendah = d.where((o) => o.m.ibadah != null && o.m.ibadah! < 75).length;
    k.add(rendah > 0 ? '$rendah santri ibadahnya di bawah 75%.' : 'Semua santri ibadahnya 75% ke atas.');
    if (dua.isNotEmpty) k.add("${dua.length} santri mutaba'ahnya di bawah 60% selama 2 pekan terakhir: ${_daftar(dua)}.");
    if (terisi != null && terisi < 90) k.add("Mutaba'ah baru terisi $terisi% dari hari yang harus diisi. Nilai dihitung dari hari yang diisi${hitunganBaru(rg.sampai) ? ' dan tidak dikurangi karena musyrif lupa mengisi' : '; bila hari terisi seorang santri kurang dari 80%, nilai ibadah dan adabnya dipotong sebanding (paling banyak 40%)'}.");
  }
  ev
    ..kol = const ['Santri', 'Kelas', 'Asrama', 'Ibadah', 'Adab', 'Hari diisi', 'Hari kosong', 'Sering terlewat']
    ..baris = [
      for (final o in d) [o.s['nama'], o.s['kelas'], namaAsrama(o.s['asrama']), _p(o.m.ibadah), _p(o.m.adab), o.m.isi, o.m.kosong, o.m.sering.isEmpty ? '—' : o.m.sering.take(2).map((x) => '${singkatIbadah(x.$1)} ${x.$2}×').join(', ')]
    ]
    ..catatan = "$ketMut Dinilai Senin–Jumat. Hari wali asrama berhalangan atau santri izin tidak dihitung. Sering terlewat = amalan yang tidak dicentang pada setengah atau lebih dari hari yang diisi.";
  return ev;
}

// ---------------- kesantrian ----------------
const _suratPendek = {'sp1': 'SP-1', 'sp2': 'SP-2', 'sp3': 'SP-3', 'kembali': 'Dikembalikan kepada orang tua'};

Ev evKesantrian(List<Dok> list, Rentang rg, {bool rinciBap = true}) {
  final rh = L.rentangHitung(rg), kes = <Object?, List<Dok>>{}, tanpaBap = !aksesBap;
  if (!rh.kosong) {
    for (final k in L.all('kesehatan')) {
      if (ada(k['santri']) && ada(k['mulai']) && '${k['mulai']}'.compareTo(rh.sampai) <= 0) (kes[k['santri']] ??= []).add(k);
    }
  }
  final d = <KesantrianSantri>[
    for (final s in list)
      () {
        final pl = L.pelanggaranDalam(s['id'], rg), iz = L.izinDalam(s['id'], rg), ks = kes[s['id']] ?? const <Dok>[], total = tanpaBap ? 0 : L.poinBap(s['id']);
        final lama = [
          for (final k in ks)
            if (!ada(k['sembuh']) || '${k['sembuh']}'.compareTo(rh.sampai) > 0)
              if (L.hariAntara('${k['mulai']}', rh.sampai) case final h when h > 7) h
        ];
        final akhir = rh.kosong
            ? 0
            : rh.sampai.compareTo(L.today()) >= 0
                ? total
                : L.all('bap').where((b) => b['santri'] == s['id'] && (!ada(b['tanggal']) || '${b['tanggal']}'.compareTo(rh.sampai) <= 0)).fold(0, (n, b) => n + (angka(b['poin'])?.toInt() ?? 0));
        return (
          s: s,
          ringan: tanpaBap ? 0 : pl.ringan,
          sedang: tanpaBap ? 0 : pl.sedang,
          berat: tanpaBap ? 0 : pl.berat,
          poin: tanpaBap ? 0 : pl.poinRingan + pl.poinSB,
          total: total,
          poinAkhir: tanpaBap ? 0 : akhir,
          izin: iz.n,
          telat: iz.telat,
          izinList: iz.list,
          bap: tanpaBap ? const <Dok>[] : pl.bap,
          sakit: ks.where((k) => '${k['mulai']}'.compareTo(rh.dari) >= 0).length,
          sakitLama: lama.isEmpty ? 0 : lama.reduce(max),
        );
      }()
  ];
  int n(KesantrianSantri o) => o.ringan + o.sedang + o.berat;
  final izin = _jml(d, (o) => o.izin), telat = _jml(d, (o) => o.telat);
  var pel = _jml(d, n), sb = _jml(d, (o) => o.sedang + o.berat), poin = _jml(d, (o) => o.poin), nRekap = 0, spDekat = 0;
  if (tanpaBap && !rh.kosong) {
    final pd = {for (final s in list) L.pondokSantriDok(s)}.toList(), rb = bapRentang(pd, rh.dari, rh.sampai);
    nRekap = rb.ringan + rb.sedang + rb.berat;
    pel += nRekap;
    sb += rb.sedang + rb.berat;
    poin += rb.poin;
    for (final p in pd) {
      for (var b = rh.sampai.substring(0, 7), i = 0; i < 3; b = bulanGeser(b, -1), i++) {
        final a = L.get('rekapPimpinan', '${p}_$b')?['akhir'] as Map?;
        if (a == null) continue;
        spDekat += angka(a['spDekat'])?.toInt() ?? 0;
        break;
      }
    }
  }
  final ids = {for (final s in list) s['id']}, aktif = [for (final i in L.izinAktif()) if (ids.contains(i['santri'])) i], belum = aktif.where(L.terlambat).length;
  final nSakit = d.where((o) => o.sakit >= 3).length, nLama = d.where((o) => o.sakitLama > 0).length, nSp = <(String, String)>[];
  final ev = Ev('kesantrian', 'Izin & pelanggaran', kosong: izin == 0 && pel == 0 && !d.any((o) => o.sakit > 0 || o.sakitLama > 0), ringkas: [
    AngkaEv('iz', 'Izin keluar', izin, '$izin×', satLalu: '×', naikBaik: false, nada: 'biru'),
    AngkaEv('tl', 'Terlambat kembali', telat, '$telat×', satLalu: '×', naikBaik: false, nada: telat > 0 ? 'merah' : 'hijau'),
    AngkaEv('pl', 'Pelanggaran', pel, '$pel', naikBaik: false, ket: sb > 0 ? '$sb sedang/berat' : 'semua ringan', nada: sb > 0 ? 'merah' : pel > 0 ? 'emas' : 'hijau'),
    AngkaEv('po', 'Poin baru', poin, '$poin', satLalu: ' poin', naikBaik: false, nada: poin > 0 ? 'merah' : 'hijau'),
  ]);
  for (final o in d) {
    final isu = <String>[];
    var skor = 0;
    void tambah(String t, int s) {
      isu.add(t);
      skor += s;
    }

    if (o.telat > 0) tambah('Terlambat kembali ${o.telat}×${o.telat >= 2 ? ' (berulang)' : ''}', o.telat * 3 + (o.telat >= 2 ? 4 : 0));
    if (o.berat > 0) tambah('${o.berat} pelanggaran berat', o.berat * 8);
    if (o.sedang > 0) tambah('${o.sedang} pelanggaran sedang', o.sedang * 4);
    if (o.ringan > 0) tambah('${o.ringan} pelanggaran ringan', o.ringan);
    if (rinciBap && o.bap.isNotEmpty) tambah([for (final b in o.bap) if (ada(b['pelanggaranNama']) || ada(b['pelanggaran'])) '${ada(b['pelanggaranNama']) ? b['pelanggaranNama'] : b['pelanggaran']}'].take(3).join(', '), 0);
    if (o.izin >= 3) tambah('Izin ${o.izin}× dalam periode ini', 1);
    if (!tanpaBap && o.total >= 50) tambah('Total poin ${o.total}', 2);
    final ab = !tanpaBap && o.poinAkhir > 0 ? urutStabil(ambangPoin.where((a) => a.$1 > o.poinAkhir), (a, b) => a.$1 - b.$1).firstOrNull : null;
    if (ab != null && ab.$1 - o.poinAkhir <= 10) {
      tambah('Poin ${o.poinAkhir}, ${ab.$1 - o.poinAkhir} lagi menuju ${_suratPendek[ab.$2] ?? ab.$2}', 3);
      nSp.add(('${o.s['nama']}', '${o.poinAkhir} poin'));
    }
    if (o.sakit >= 3) tambah('Sakit ${o.sakit}× dalam periode ini', 3);
    if (o.sakitLama > 0) tambah('Sakit ${o.sakitLama} hari, belum sembuh', 5);
    if (isu.isNotEmpty) ev.perhatian.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: 'Kelas ${o.s['kelas']} · Asrama ${namaAsrama(o.s['asrama'])}', isu: isu, skor: skor, pj: _musyrif(o.s), pondok: L.pondokSantriDok(o.s)));
  }
  if (d.isNotEmpty && d.every((o) => n(o) == 0 && o.telat == 0) && nRekap == 0) ev.baik.add(ButirEv(jenis: 'grup', nama: 'Semua santri', sub: '${d.length} santri', t: 'Tidak ada pelanggaran maupun keterlambatan'));
  _urutkan(ev);
  final k = ev.kesimpulan
    ..add('$izin izin keluar${telat > 0 ? ', $telat di antaranya terlambat kembali' : ', semuanya kembali tepat waktu'}.')
    ..add(pel > 0 ? '$pel pelanggaran tercatat${tanpaBap ? '' : ' dari ${d.where((o) => n(o) > 0).length} santri'}${sb > 0 ? ', $sb di antaranya sedang/berat' : ''}.' : 'Alhamdulillah, tidak ada pelanggaran tercatat.');
  if (belum > 0) k.add('Saat ini $belum santri melewati batas waktu izin dan belum kembali.');
  if (aktif.isNotEmpty) k.add('${aktif.length} santri sedang izin di luar pondok.');
  if (spDekat > 0) k.add('$spDekat santri poinnya tinggal 10 atau kurang dari batas surat peringatan berikutnya. Namanya ada di akun Wadir Kesantrian.');
  if (nSp.isNotEmpty) k.add('${nSp.length} santri poinnya tinggal 10 atau kurang dari batas surat peringatan berikutnya: ${_daftar(nSp)}.');
  if (nSakit > 0 || nLama > 0) k.add('${[if (nSakit > 0) '$nSakit santri sakit 3 kali atau lebih pada periode ini', if (nLama > 0) '$nLama santri sakit lebih dari 7 hari dan belum sembuh'].join('; ')}.');
  if (!tanpaBap) {
    ev
      ..kol = const ['Santri', 'Kelas', 'Asrama', 'Izin', 'Terlambat', 'Ringan', 'Sedang', 'Berat', 'Poin periode', 'Total poin']
      ..baris = [
        for (final o in urutStabil(d.where((o) => n(o) > 0 || o.izin > 0 || o.total > 0), (a, b) => b.poin != a.poin ? b.poin - a.poin : b.izin - a.izin)) [o.s['nama'], o.s['kelas'], namaAsrama(o.s['asrama']), o.izin, o.telat, o.ringan, o.sedang, o.berat, o.poin, o.total]
      ];
  }
  return ev
    ..data = d
    ..catatan = 'Pelanggaran berasal dari BAP Kesantrian. Izin dihitung dari tanggal keluar. Total poin = akumulasi sejak awal pemakaian aplikasi. Batas surat peringatan: 25, 50, 75, dan 100 poin. Sakit dihitung dari catatan Kesehatan Santri (tanggal mulai sakit).${tanpaBap ? ' Rincian BAP dan nama santri dipegang para Wadir; angka BAP di sini berasal dari rekap otomatis per pondok.' : ''}';
}

// ---------------- mapel ----------------
class _SantriMapel {
  _SantriMapel(this.s);
  final Dok s;
  final alpa = <(String, int)>[], bawah = <(String, int)>[], kh = <Hadir>[], pj = <String?>[], mps = <String>[]; // mps = mapel yang diikutinya
  int belum = 0;
}

Ev evMapel(List<(String, String)> pasang, Rentang rg, {bool nilai = false}) => L.denganSemester(rg.sampai.compareTo(L.today()) < 0 ? rg.sampai : L.today(), () => _evMapel(pasang, rg, nilai));
Ev _evMapel(List<(String, String)> pasang, Rentang rg, bool nilai) {
  final per = [
    for (final (m, k) in pasang)
      () {
        final g = (L.jadwalSemua.where((j) => j['mapel'] == m && j['kelas'] == k).firstOrNull?['guru'] ?? L.pengampu(m, k)?['id']) as String?;
        return (m: m, k: k, g: g, kj: L.kinerjaMapel(g, rg, kelas: k), ss: L.santriKelas(k));
      }()
  ];
  final santri = <Object?, _SantriMapel>{}, bawahP = <String, int>{}, belumP = <String, int>{};
  for (final p in per) {
    for (final s in p.ss) {
      final kh = L.kehadiranKelas(s['id'], p.m, rg), na = nilai ? L.nilaiAkhir(s['id'], p.m) : null, kunci = '${p.m}|${p.k}', lengkap = na != null && L.nilaiLengkap(s['id'], p.m);
      final o = santri[s['id']] ??= _SantriMapel(s);
      if (kh.a > 0) {
        o.alpa.add((mapelNama(p.m), kh.a));
        o.pj.add(p.g);
      }
      o.mps.add(p.m);
      if (kh.pct != null) o.kh.add(kh);
      if (lengkap && na.akhir != null && na.akhir! < L.kkmNilai) {
        o.bawah.add((mapelNama(p.m), na.akhir!));
        o.pj.add(p.g);
        bawahP[kunci] = (bawahP[kunci] ?? 0) + 1;
      }
      if (na != null && !lengkap) {
        o.belum++;
        belumP[kunci] = (belumP[kunci] ?? 0) + 1;
      }
    }
  }
  final sv = santri.values, sesi = _jml(per, (p) => p.kj.sesi), absen = _jml(per, (p) => p.kj.absen), jur = _jml(per, (p) => p.kj.jurnal), khAll = rata([for (final o in sv) L.pctGabung(o.kh, rg)]);
  int alpaN(_SantriMapel o) => _jml(o.alpa, (a) => a.$2);
  final alpa = _jml(sv, alpaN), bawahN = _jml(sv, (o) => o.bawah.length), belumN = _jml(sv, (o) => o.belum), lk = L.lengkapAbsen(absen, sesi, 'pertemuan'), pa = persen(absen, sesi), pj = persen(jur, sesi);
  final sl = ringkasSilabus(pasang, rg.sampai.compareTo(L.today()) < 0 ? rg.sampai : L.today()), slDari = {for (final r in sl.baris) '${r.mapel}|${r.kelas}': r.p};
  final ev = Ev('mapel', 'Mapel & KBM', kosong: absen == 0, ringkas: [
    AngkaEv('kh', 'Kehadiran kelas', asal: AsalNilai('kelas', rg, list: [for (final o in sv) o.s], mapel: {for (final o in sv) o.s['id']: o.mps}), khAll, _p(khAll), sat: '%', ket: lk.teks, nada: nadaPct(khAll)),
    AngkaEv('tl', 'Pertemuan terlaksana', pa, _p(pa), sat: '%', ket: '$absen dari $sesi', nada: nadaPct(pa)),
    AngkaEv('ju', 'Jurnal terisi', pj, _p(pj), sat: '%', nada: nadaPct(pj)),
    if (sl.pct != null) AngkaEv('sl', 'Materi sesuai silabus', sl.pct, _p(sl.pct), sat: '%', ket: sl.telat > 0 ? '${sl.telat} materi tertinggal' : '${sl.rencana} materi tepat waktu', nada: nadaPct(sl.pct)),
    if (nilai) AngkaEv('kk', 'Nilai di bawah KKM', bawahN, '$bawahN', naikBaik: false, ket: belumN > 0 ? '$belumN nilai belum lengkap' : '', nada: bawahN > 0 ? 'merah' : 'hijau'),
  ])
    ..silabus = sl;
  for (final o in sv) {
    final isu = [for (final (m, n) in o.alpa) 'Alpa $n× di $m', for (final (m, v) in o.bawah) '$m $v (di bawah KKM)'];
    if (isu.isNotEmpty) ev.perhatian.add(ButirEv(id: '${o.s['id']}', jenis: 'santri', nama: '${o.s['nama']}', sub: 'Kelas ${o.s['kelas']}', isu: isu, skor: alpaN(o) * 2 + o.bawah.length * 3, pj: o.pj.whereType<String>().firstOrNull, pondok: L.pondokSantriDok(o.s)));
  }
  for (final p in per) {
    final kurang = p.kj.sesi - p.kj.absen, jk = p.kj.absen - p.kj.jurnal, bw = bawahP['${p.m}|${p.k}'] ?? 0, bl = belumP['${p.m}|${p.k}'] ?? 0, nm = '${L.staf(p.g)?['nama'] ?? ''}', sp = slDari['${p.m}|${p.k}'], ts = sp != null && sp.status == 'disetujui' ? sp.tertinggal : 0;
    final isu = [if (kurang > 0) '$kurang pertemuan belum diabsen', if (jk > 0) '$jk jurnal kosong', if (bw > 0) '$bw dari ${p.ss.length} santri nilai akhir di bawah KKM ${L.kkmNilai}', if (bl > 0) '$bl santri nilainya belum lengkap', if (ts > 0) '$ts materi silabus tertinggal dari rencana'];
    if (isu.isNotEmpty && (kurang >= 2 || jk >= 2 || bw >= 3 || ts >= 2)) ev.perhatian.add(ButirEv(id: p.g, jenis: 'kelas', subjek: '${p.m}-${p.k}', nama: '${mapelNama(p.m)} · Kelas ${p.k}', sub: nm.isEmpty ? 'Belum ada pengampu' : nm, isu: isu, skor: kurang * 2 + jk + bw * 3 + ts, pj: p.g, pondok: pondokKelas(p.k)));
    if (p.kj.sesi >= 2 && p.kj.absen == p.kj.sesi && p.kj.jurnal == p.kj.sesi) ev.baik.add(ButirEv(id: p.g, jenis: 'kelas', nama: '${mapelNama(p.m)} · Kelas ${p.k}', sub: nm, t: 'Semua pertemuan terlaksana dan jurnal lengkap'));
  }
  _urutkan(ev);
  final k = ev.kesimpulan;
  if (ev.kosong) {
    k.add('Belum ada pertemuan yang diabsen pada periode ini.');
  } else {
    k
      ..add('$absen dari $sesi pertemuan terjadwal sudah terlaksana (${_p(pa)}); jurnal terisi ${_p(pj)}.')
      ..add('Kehadiran santri di kelas ${_p(khAll)}${alpa > 0 ? ', dengan $alpa kali alpa' : ', tanpa alpa'}${sesi > 0 ? ' (${lk.teks})' : ''}.');
    final sering = urutStabil([for (final o in sv) if (alpaN(o) >= 2) o], (a, b) => alpaN(b) - alpaN(a));
    if (sering.isNotEmpty) k.add('Santri yang alpa 2 kali atau lebih: ${_daftar([for (final o in sering) ('${o.s['nama']}', '${alpaN(o)}×')])}.');
    if (sl.baris.any((r) => r.p.total > 0)) k.add('Silabus: ${sl.setuju} dari ${sl.baris.length} sudah disetujui${sl.belum > 0 ? ', ${sl.belum} belum disusun' : ''}${sl.telat > 0 ? '; ${sl.telat} materi tertinggal dari rencana' : ''}.');
    if (nilai) {
      if (bawahN > 0) {
        final top = urutStabil(bawahP.entries, (a, b) => b.value - a.value).take(3).map((e) => '${mapelNama(e.key.split('|').first)} Kelas ${e.key.split('|').last} (${e.value})');
        k.add('$bawahN nilai akhir yang sudah lengkap masih di bawah KKM ${L.kkmNilai}, terbanyak di ${top.join(', ')}.');
      } else {
        k.add('Semua nilai akhir yang sudah lengkap mencapai KKM ${L.kkmNilai}.');
      }
      if (belumN > 0) k.add('$belumN nilai belum lengkap (projek, UTS, UAS, atau aspek belum diisi), jadi belum dihitung di bawah KKM atau tidak.');
    }
  }
  return ev
    ..kol = ['Mapel', 'Kelas', 'Pengampu', 'Terlaksana', 'Jurnal', 'Kehadiran santri', 'Alpa', if (nilai) 'Di bawah KKM']
    ..baris = [
      for (final p in per)
        () {
          final ks = [for (final s in p.ss) L.kehadiranKelas(s['id'], p.m, rg)], bl = belumP['${p.m}|${p.k}'] ?? 0;
          return <Object?>[mapelNama(p.m), p.k, L.staf(p.g)?['nama'] ?? '—', '${p.kj.absen}/${p.kj.sesi}', '${p.kj.jurnal}/${p.kj.sesi}', _p(rata([for (final x in ks) x.pct])), _jml(ks, (x) => x.a), if (nilai) '${bawahP['${p.m}|${p.k}'] ?? 0}/${p.ss.length}${bl > 0 ? ' ($bl belum lengkap)' : ''}'];
        }()
    ]
    ..catatan = 'Terlaksana = pertemuan yang sudah diabsen dibanding jadwal pada hari KBM aktif. $ketHadir Jumlah pertemuan yang sudah diabsen ditulis di sampingnya, dan "data belum lengkap" bila kurang dari 80%.${nilai ? ' Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran; KKM ${L.kkmNilai}. Hanya nilai yang lengkap (projek, UTS, UAS, dan minimal satu aspek) yang dihitung di bawah KKM; yang lain ditulis "belum lengkap".' : ''}';
}

// ---------------- ceklis musyrif ----------------
typedef RekapKhidmah = ({int hari, int hariIsi, int dikecualikan, int? pct, Map<String, (int, int)> butir});

/// Ceklis seorang ustadz pada satu hari: dokumennya, lalu tiap butir dan terlaksana atau tidak (hasilKhidmah di web).
({Dok? doc, List<(String, bool)> butir}) Function(String) penghitungCeklis(Object? gid) {
  final a = L.asramaDari(gid), p = a?['pondok'] as String?, hq = L.halaqahDari(gid);
  final anak = {if (hq != null) for (final s in L.santriHalaqahId(hq['id'])) s['id']}, warga = a == null ? const <Dok>[] : L.santriAsrama(a['id']);
  final setor = hq == null ? const <Object?>{} : {for (final r in L.all('setoran')) if (r['guru'] == gid || anak.contains(r['santri'])) r['tanggal']};
  return (t) {
    final doc = L.get('khidmah', '${gid}_$t'), cek = {for (final x in (doc?['cek'] as List?) ?? const []) '$x'};
    return (
      doc: doc,
      butir: [
        for (final MapEntry(key: id, value: (sumber, wajib)) in butirCeklis(t, L.sesiJalan(t, p), true).entries)
          (
            id,
            (!wajib && cek.contains(id)) ||
                switch (sumber) {
                  'halaqah' => hq != null && L.get('absenHalaqah', '${hq['id']}_${t}_${id.split(':').last}') != null,
                  'setoran' => setor.contains(t),
                  'mutabaah' => a != null && warga.every((s) => L.get('mutabaah', '${s['id']}_$t') != null || L.alasanTidakDinilai(s, t) != null),
                  _ => false,
                }
          ),
      ],
    );
  };
}

/// Rekap Ceklis Musyrif seorang ustadz: butir → (berlaku, terlaksana).
RekapKhidmah rekapKhidmah(Object? gid, Rentang rg) {
  final hari = L.hariAktifDalam(rg, 'mutabaah', L.asramaDari(gid)?['pondok'] as String?), hitung = penghitungCeklis(gid);
  final izin = {for (final i in L.all('izinGuru')) if (i['guru'] == gid) i['tanggal']}, butir = <String, (int, int)>{};
  var total = 0, isi = 0, hariIsi = 0, dik = 0;
  for (final t in hari) {
    if (izin.contains(t) && L.get('khidmah', '${gid}_$t') == null) {
      dik++;
      continue;
    }
    final h = hitung(t);
    if (h.doc != null) hariIsi++;
    for (final (id, ok) in h.butir) {
      final k = id.split(':').first;
      final (n, y) = butir[k] ?? (0, 0);
      total++;
      if (ok) isi++;
      butir[k] = (n + 1, y + (ok ? 1 : 0));
    }
  }
  return (hari: hari.length - dik, hariIsi: hariIsi, dikecualikan: dik, pct: persen(isi, total), butir: butir);
}

// ---------------- kinerja guru ----------------
typedef TugasStaf = ({String t, int? v, String ket, String bidang});
({List<TugasStaf> tugas, int izin, int? skor}) kinerjaStaf(Dok g, Rentang rg) {
  final id = g['id'], tugas = <TugasStaf>[];
  for (final h in L.daftarHalaqah.where((h) => h['guru'] == id)) {
    final k = L.kinerjaHalaqah(h['id'], rg);
    if (k.sesi > 0) tugas.add((t: 'Absen ${h['nama']}', v: k.pct, ket: '${k.isi}/${k.sesi} sesi', bidang: 'wadir_tahfidz'));
  }
  if (L.ajar(g).isNotEmpty || L.jadwalSemua.any((j) => j['guru'] == id)) {
    final k = L.kinerjaMapel(id, rg);
    if (k.sesi > 0) {
      tugas
        ..add((t: 'KBM terlaksana', v: k.pct, ket: '${k.absen}/${k.sesi} pertemuan', bidang: 'wadir_kurikulum'))
        ..add((t: 'Jurnal mengajar', v: k.pctJ, ket: '${k.jurnal}/${k.sesi}', bidang: 'wadir_kurikulum'));
    }
  }
  for (final a in L.daftarAsrama.where((a) => a['musyrif'] == id)) {
    final k = L.kinerjaMut(a['id'], rg), c = rekapKhidmah(id, rg);
    if (k.target > 0) tugas.add((t: "Mutaba'ah ${a['nama']}", v: k.pct, ket: '${k.isi}/${k.target} santri-hari', bidang: 'wadir_kesantrian'));
    if (c.pct != null) tugas.add((t: 'Ceklis musyrif', v: c.pct, ket: '${c.hariIsi}/${c.hari} hari', bidang: 'wadir_kesantrian'));
  }
  final r = L.rentangHitung(rg);
  return (tugas: tugas, izin: L.all('izinGuru').where((i) => i['guru'] == id && L.dalam(i['tanggal'], r)).length, skor: rata([for (final x in tugas) x.v]));
}

/// Nilai kinerja bulanan (dipasang kinerja.dart).
int? Function(Dok g, String ym)? nilaiKinerja;

Ev evKinerja(List<Dok> staf, Rentang rg) {
  final d = [
    for (final g in staf)
      if (kinerjaStaf(g, rg) case final k when k.tugas.isNotEmpty || k.izin > 0) (g: g, k: k)
  ];
  final sk = rata([for (final x in d) x.k.skor]), izin = _jml(d, (x) => x.k.izin), n90 = d.where((x) => (x.k.skor ?? 0) >= 90).length;
  final ev = Ev('kinerja', 'Kinerja guru', kosong: d.isEmpty, ringkas: [
    AngkaEv('sk', 'Rata-rata tugas terisi', sk, _p(sk), sat: '%', nada: nadaPct(sk)),
    AngkaEv('pn', 'Guru 90% ke atas', n90, '$n90/${d.length}', satLalu: ' guru', nada: 'hijau'),
    AngkaEv('iz', 'Izin guru', izin, '$izin×', satLalu: '×', naikBaik: false, nada: 'biru'),
  ]);
  for (final (:g, :k) in d) {
    final kurang = [for (final t in k.tugas) if (t.v != null && t.v! < 80) t];
    if (kurang.isNotEmpty) {
      final w = urutStabil(kurang, (a, b) => a.v! - b.v!).first.bidang, pd = pondokStaf(g).firstOrNull;
      ev.perhatian.add(ButirEv(id: '${g['id']}', jenis: 'guru', nama: '${g['nama']}', sub: L.peran(g).map((r) => L.namaPeran[r] ?? r).join(', '), isu: [for (final t in kurang) '${t.t} ${t.v}% (${t.ket})'], skor: _jml(kurang, (t) => 100 - t.v!), pj: wadirUntuk(w, pd), pondok: pd, wadir: w));
    }
    if (k.tugas.isNotEmpty && k.tugas.every((t) => (t.v ?? 0) >= 95)) ev.baik.add(ButirEv(id: '${g['id']}', jenis: 'guru', nama: '${g['nama']}', sub: k.tugas.map((t) => t.t).join(' · '), t: 'Semua tugas terisi 95% ke atas', skor: k.skor ?? 0));
  }
  _urutkan(ev);
  final k = ev.kesimpulan;
  if (ev.kosong) {
    k.add('Belum ada tugas guru yang bisa dinilai pada periode ini.');
  } else {
    k.add('Rata-rata tugas input guru terisi ${_p(sk)}; ${ev.baik.length} guru menyelesaikan semua tugasnya 95% ke atas.');
    if (ev.perhatian.isNotEmpty) k.add('${ev.perhatian.length} guru masih di bawah 80% pada salah satu tugas: ${_daftar([for (final p in ev.perhatian) (p.nama, RegExp(r'(\d+%)$').firstMatch(p.isu.first.split(' (').first)?[1] ?? '')])}.');
    if (izin > 0) k.add('$izin izin guru tercatat pada periode ini.');
  }
  ev
    ..kol = ['Guru', 'Tugas', 'Terisi', 'Keterangan', 'Izin']
    ..baris = [
      for (final x in d)
        for (final (i, t) in (x.k.tugas.isEmpty ? const <TugasStaf>[(t: '—', v: null, ket: '', bidang: '')] : x.k.tugas).indexed) [i > 0 ? '' : x.g['nama'], t.t, _p(t.v), t.ket, i > 0 ? '' : x.k.izin]
    ];
  final ym = rg.dari.substring(0, 7), bulanan = rg.dari.endsWith('-01') && L.addDays(rg.sampai, 1).endsWith('-01') && rg.sampai.startsWith(ym);
  if (nilaiKinerja != null && bulanan && d.isNotEmpty) {
    final nk = [for (final x in d) nilaiKinerja!(x.g, ym)], rt = rata(nk);
    if (rt != null) {
      ev.ringkas.insert(1, AngkaEv('nk', 'Nilai kinerja (budaya kerja)', rt, '$rt', nada: rt >= 80 ? 'hijau' : rt >= 65 ? 'emas' : 'merah'));
      k.add('Rata-rata nilai kinerja budaya kerja $rt (rincian per ustadz di menu Kinerja).');
      ev.kol = [...ev.kol, 'Nilai kinerja'];
      var i = -1;
      ev.baris = [
        for (final r in ev.baris) [...r, r.first == '' ? '' : nk[++i] ?? '']
      ];
    }
  }
  return ev..catatan = "Terisi = input yang dikerjakan dibanding yang seharusnya pada hari aktif (absen halaqah per sesi, absen & jurnal per pertemuan, mutaba'ah per santri per hari, ceklis musyrif per hari).";
}

// ---------------- wali santri ----------------
Ev evAnanda(Dok s, Rentang rg) {
  final t = TahfidzSantri(s, rg), m = mutSantri(s, rg), iz = L.izinDalam(s['id'], rg), kk = L.kehadiranKelas(s['id'], null, rg), h = L.hafal(s), nm = ada(s['panggilan']) ? '${s['panggilan']}' : '${s['nama']}'.split(' ').first;
  final ev = Ev('ananda', 'Perkembangan ananda', kosong: t.hadir == 0 && m.isi == 0 && kk.tot == 0, ringkas: [
    AngkaEv('zi', 'Hafalan baru', bulat(t.x.zBaris / 15 * 10) / 10, t.iq ? "Iqro'" : _hal(t.x.zBaris), satLalu: ' hal', ket: t.iq ? '' : 'target ${_hal(t.tg)}', nada: t.capai ? 'hijau' : 'emas'),
    AngkaEv('kh', 'Hadir halaqah', asal: AsalNilai('halaqah', rg, sid: s['id']), t.x.kh.pct, _p(t.x.kh.pct), sat: '%', nada: nadaPct(t.x.kh.pct)),
    AngkaEv('ib', 'Ibadah', asal: AsalNilai('mut', rg, sid: s['id']), m.ibadah, _p(m.ibadah), sat: '%', nada: nadaPct(m.ibadah)),
    AngkaEv('kk', 'Hadir kelas', asal: AsalNilai('kelas', rg, sid: s['id']), kk.pct, _p(kk.pct), sat: '%', nada: nadaPct(kk.pct)),
  ]);
  final k = ev.kesimpulan;
  if (ev.kosong) {
    k.add('Belum ada catatan pada periode ini.');
  } else {
    k.add(t.iq ? "$nm sedang belajar Iqro'. Total hafalan saat ini ${h.jumlah}." : '$nm menambah hafalan ${_hal(t.x.zBaris)} (target ${_hal(t.tg)}). Total hafalan saat ini ${h.jumlah}${h.khatam ? '' : ', sedang Juz ${h.aktif}'}.');
    if (!t.iq && t.tanpaZ > 0) k.add('Ada ${t.tanpaZ} hari $nm hadir halaqah tetapi belum setor hafalan baru.');
    if (m.ibadah != null) k.add("Mutaba'ah ibadah ${_p(m.ibadah)} dan adab ${_p(m.adab)}.${m.sering.isNotEmpty && m.isi > 0 && m.sering.first.$2 / m.isi >= 0.5 ? ' Yang paling sering terlewat: ${singkatIbadah(m.sering.first.$1)}.' : ''}");
    if (iz.n > 0) k.add('${iz.n} kali izin keluar${iz.telat > 0 ? ', ${iz.telat} kali terlambat kembali' : ''}.');
  }
  void baik(String x) => ev.baik.add(ButirEv(id: '${s['id']}', jenis: 'santri', nama: nm, t: x));
  if (t.capai) baik('Target hafalan periode ini tercapai');
  if (t.x.tasmiLulus.isNotEmpty) baik("Lulus tasmi' juz ${t.x.tasmiLulus.join(', ')}");
  if ((m.nilai ?? 0) >= 90) baik('Ibadah dan adab sangat baik');
  final isu = [
    if (t.x.kh.a > 0) 'Tidak hadir halaqah tanpa keterangan ${t.x.kh.a} kali',
    if (!t.iq && t.tg > 0 && t.x.zBaris < t.tg / 2) 'Hafalan baru masih di bawah setengah target',
    if (m.ibadah != null && m.ibadah! < 75) 'Ibadah harian perlu dikuatkan',
    if (kk.a > 0) 'Tidak hadir di kelas tanpa keterangan ${kk.a}×',
  ];
  if (isu.isNotEmpty && !ev.kosong) ev.perhatian.add(ButirEv(id: '${s['id']}', jenis: 'santri', nama: nm, sub: 'Mohon doa dan dukungan dari rumah', isu: isu, skor: 1));
  return ev
    ..labelPerhatian = 'Perlu perhatian bersama'
    ..labelBaik = 'Alhamdulillah'
    ..catatan = 'Ringkasan otomatis dari catatan ustadz di aplikasi. Untuk penjelasan lebih lanjut silakan menghubungi wali asrama.';
}
