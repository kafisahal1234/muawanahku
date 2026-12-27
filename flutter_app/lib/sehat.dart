// Cek kesehatan bulanan: IMT menurut umur, tanda penyaringan, lingkup akun (src/sehat_data.js), dan rekap angka untuk
// Mudir & Yayasan (src/rekap_pimpinan.js). Tanda = hasil penyaringan sederhana, bukan diagnosis.
import 'dart:math';

import 'data.dart';
import 'data_web.dart';
import 'jejak.dart' show samaIsi;
import 'kesantrian.dart';

const peranSehat = ['admin', 'wadir_kesantrian', 'musyrif', 'petugas_kesehatan'];
const keluhanSehat = {'pusing': 'Pusing', 'perut': 'Sakit perut/maag', 'batuk': 'Batuk lebih dari 2 pekan', 'sesak': 'Sesak napas', 'tidur': 'Sulit tidur', 'lelah': 'Mudah lelah', 'lain': 'Lainnya'};
const tandaSehat = <String, (String, String, String)>{
  'bbTurun': ('Berat turun', 'Berat badan turun dibanding bulan lalu', 'merah'),
  'imtSangatKurus': ('Sangat kurus', 'IMT sangat kurus untuk umurnya', 'merah'),
  'imtKurus': ('Kurus', 'IMT kurus untuk umurnya', 'kuning'),
  'imtGemuk': ('Gemuk', 'IMT gemuk untuk umurnya (berisiko lebih)', 'kuning'),
  'imtObesitas': ('Obesitas', 'IMT obesitas untuk umurnya', 'merah'),
  'tdSangatTinggi': ('Tensi tinggi', 'Tekanan darah tinggi, segera periksa ke tenaga kesehatan', 'merah'),
  'tdTinggi': ('Tensi agak tinggi', 'Tekanan darah agak tinggi, perlu dicek ulang', 'kuning'),
  'tdRendah': ('Tensi rendah', 'Tekanan darah rendah, perlu dicek ulang', 'kuning'),
  'gdsTinggi': ('Gula tinggi', 'Gula darah tinggi, segera periksa ke tenaga kesehatan', 'merah'),
  'gdsAgakTinggi': ('Gula agak tinggi', 'Gula darah puasa agak tinggi, perlu dicek ulang', 'kuning'),
  'gdsRendah': ('Gula rendah', 'Gula darah rendah, segera periksa ke tenaga kesehatan', 'merah'),
  'keluhanUlang': ('Keluhan berulang', 'Keluhan yang sama 2 bulan berturut-turut', 'kuning'),
};
const kategoriImtNama = {'sangatKurus': ('Sangat kurus', 'merah'), 'kurus': ('Kurus', 'kuning'), 'normal': ('Normal', 'hijau'), 'gemuk': ('Gemuk (berisiko lebih)', 'kuning'), 'obesitas': ('Obesitas', 'merah')};
const catatanTanda = 'Tanda ini hasil penyaringan sederhana, bukan diagnosis. Keputusan tetap pada tenaga kesehatan.';

String bulanIni() => L.today().substring(0, 7);
String bulanGeser(String b, int n) {
  final d = DateTime.utc(int.parse(b.substring(0, 4)), int.parse(b.substring(5)) + n);
  return '${d.year}-${'${d.month}'.padLeft(2, '0')}';
}

String akhirBulan(String b) => L.addDays('${bulanGeser(b, 1)}-01', -1);
String labelBulan(String b) => '${L.namaBulan[int.parse(b.substring(5)) - 1]} ${b.substring(0, 4)}';
Dok? cekSehat(Object? sid, String b) => L.get('cekSehat', '${sid}_$b');

double? angkaSehat(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}'.trim().replaceAll(',', '.'));
double? imtDari(double? bb, double? tb) => bb != null && tb != null && bb > 0 && tb > 0 ? bb / pow(tb / 100, 2) : null;
String fmt1(num? v) => v == null ? '—' : ((v * 10).round() / 10).toStringAsFixed(1).replaceAll('.', ',');
String fmtSehat(num? v) {
  if (v == null) return '—';
  final x = (v * 10).round() / 10;
  return (x == x.toInt() ? '${x.toInt()}' : '$x').replaceAll('.', ',');
}

String teksTensi(Dok? r) => angkaSehat(r?['tdSis']) != null && angkaSehat(r?['tdDia']) != null ? '${fmtSehat(angkaSehat(r!['tdSis']))}/${fmtSehat(angkaSehat(r['tdDia']))}' : '—';
String teksGula(Dok? r) => angkaSehat(r?['gds']) == null ? '—' : '${fmtSehat(angkaSehat(r!['gds']))} mg/dL (${r['gdsJenis'] == 'puasa' ? 'puasa' : 'sewaktu'})';
String teksKeluhan(Dok r) => [
      for (final k in (r['keluhan'] as List?) ?? const []) if (k != 'lain') keluhanSehat[k] ?? '$k',
      if (((r['keluhan'] as List?) ?? const []).contains('lain')) ada(r['keluhanLain']) ? '${r['keluhanLain']}' : 'Lainnya',
    ].join(', ');

({String? kode, String label}) kategoriImt(double? imt, Dok? s, String tgl) {
  if (imt == null) return (kode: null, label: 'IMT belum bisa dihitung');
  final lahir = DateTime.tryParse('${s?['lahir'] ?? ''}T00:00:00Z'), t = DateTime.tryParse('${tgl}T00:00:00Z');
  if (lahir == null || t == null || t.isBefore(lahir)) return (kode: null, label: 'kategori belum bisa dihitung (tanggal lahir belum diisi)');
  final u = t.difference(lahir).inDays / 30.4375, jk = RegExp(r'^(perempuan|putri|wanita|akhwat|pr?$|p\b)').hasMatch('${s?['jk'] ?? ''}'.trim().toLowerCase()) ? 'P' : 'L', tb = lmsWho[jk]!;
  if (u < tb.first.$1 || u > tb.last.$1) return (kode: null, label: 'kategori belum bisa dihitung untuk umur ini');
  var i = 0;
  while (i < tb.length - 1 && tb[i + 1].$1 <= u) {
    i++;
  }
  final a = tb[i], b = i + 1 < tb.length ? tb[i + 1] : a, f = b.$1 == a.$1 ? 0.0 : (u - a.$1) / (b.$1 - a.$1);
  final l = a.$2 + (b.$2 - a.$2) * f, m = a.$3 + (b.$3 - a.$3) * f, sd = a.$4 + (b.$4 - a.$4) * f;
  final z = l.abs() < 1e-9 ? log(imt / m) / sd : (pow(imt / m, l) - 1) / (l * sd);
  final kode = z < -3 ? 'sangatKurus' : z < -2 ? 'kurus' : z > 2 ? 'obesitas' : z > 1 ? 'gemuk' : 'normal';
  return (kode: kode, label: kategoriImtNama[kode]!.$1);
}

String _tglCek(Dok r) => ada(r['tanggal']) ? '${r['tanggal']}' : akhirBulan('${r['bulan']}');
({String? kode, String label}) kategoriCek(Dok r) => kategoriImt(imtDari(angkaSehat(r['bb']), angkaSehat(r['tb'])), L.santri(r['santri']), _tglCek(r));

bool _keluhanSama(Dok r, Dok? lalu) {
  if (lalu == null) return false;
  final a = {for (final k in (lalu['keluhan'] as List?) ?? const []) '$k'}, b = {for (final k in (r['keluhan'] as List?) ?? const []) '$k'};
  if (b.any((k) => k != 'lain' && a.contains(k))) return true;
  String bersih(Object? v) => '${v ?? ''}'.trim().toLowerCase().replaceAll(RegExp(r'\s+'), ' ');
  return a.contains('lain') && b.contains('lain') && bersih(r['keluhanLain']).isNotEmpty && bersih(r['keluhanLain']) == bersih(lalu['keluhanLain']);
}

List<String> hitungTanda(Dok r, Dok? lalu, Dok? s) {
  final bb = angkaSehat(r['bb']), bl = angkaSehat(lalu?['bb']), k = kategoriImt(imtDari(bb, angkaSehat(r['tb'])), s, _tglCek(r)).kode;
  final sis = angkaSehat(r['tdSis']), dia = angkaSehat(r['tdDia']), g = angkaSehat(r['gds']), puasa = r['gdsJenis'] == 'puasa';
  bool lebih(double? x, num n) => x != null && x >= n;
  bool kurang(double? x, num n) => x != null && x < n;
  return [
    if (bb != null && bl != null && bl > 0 && (bl - bb >= 2 || (bl - bb) / bl >= .05)) 'bbTurun',
    if (const {'sangatKurus': 'imtSangatKurus', 'kurus': 'imtKurus', 'gemuk': 'imtGemuk', 'obesitas': 'imtObesitas'}[k] case final t?) t,
    if (lebih(sis, 140) || lebih(dia, 90)) 'tdSangatTinggi' else if (lebih(sis, 120) || lebih(dia, 80)) 'tdTinggi' else if (kurang(sis, 90) || kurang(dia, 60)) 'tdRendah',
    if (kurang(g, 70)) 'gdsRendah' else if (lebih(g, puasa ? 126 : 200)) 'gdsTinggi' else if (puasa && lebih(g, 100)) 'gdsAgakTinggi',
    if (_keluhanSama(r, lalu)) 'keluhanUlang',
  ];
}

List<String> tandaCek(Dok r) => hitungTanda(r, cekSehat(r['santri'], bulanGeser('${r['bulan']}', -1)), L.santri(r['santri']));
String nadaTanda(List<String> l) => l.any((k) => tandaSehat[k]?.$3 == 'merah') ? 'merah' : l.isEmpty ? '' : 'kuning';
int _skor(List<String> l) => l.fold(0, (n, k) => n + (tandaSehat[k]?.$3 == 'merah' ? 3 : 1));

// ---------------- lingkup ----------------
bool get bolehLihatSehat => Data.aktif!.peran.any(peranSehat.contains);
bool get rekapSehatSaja => !bolehLihatSehat && Data.aktif!.peran.any(const ['mudir', 'yayasan'].contains);
bool bolehIsiSehat(Dok s) {
  final a = Data.aktif!, r = a.peran;
  if (r.contains('admin') || r.contains('petugas_kesehatan')) return true;
  if (r.contains('wadir_kesantrian') && (a.pondok == null || L.pondokSantriDok(s) == a.pondok)) return true;
  final asr = r.contains('musyrif') ? L.asramaDari(a.id) : null;
  return asr != null && s['asrama'] == asr['id'];
}

/// Santri yang dipegang akun ini; sama dengan yang boleh diisi.
List<Dok> santriSehat() => bolehLihatSehat ? [for (final s in L.daftarSantri) if (bolehIsiSehat(s)) s] : const [];

typedef BarisSehat = ({Dok s, Dok? r, List<String> t, String? kat, String nada});
({String b, List<BarisSehat> baris, List<BarisSehat> dicek, List<BarisSehat> belum, List<BarisSehat> ditandai, Map<String, int> tanda, Map<String, int> kat}) rekapSehat(List<Dok> list, String b) {
  final baris = <BarisSehat>[
    for (final s in list)
      () {
        final r = cekSehat(s['id'], b), t = r == null ? const <String>[] : tandaCek(r);
        return (s: s, r: r, t: t, kat: r == null ? null : kategoriCek(r).kode, nada: nadaTanda(t));
      }()
  ];
  final dicek = [for (final x in baris) if (x.r != null) x], tanda = <String, int>{}, kat = <String, int>{};
  for (final x in dicek) {
    for (final k in x.t) {
      tanda[k] = (tanda[k] ?? 0) + 1;
    }
    kat[x.kat ?? 'tak'] = (kat[x.kat ?? 'tak'] ?? 0) + 1;
  }
  final ditandai = [for (final x in dicek) if (x.t.isNotEmpty) x]..sort((a, c) => _skor(c.t) != _skor(a.t) ? _skor(c.t) - _skor(a.t) : '${a.s['nama']}'.compareTo('${c.s['nama']}'));
  return (b: b, baris: baris, dicek: dicek, belum: [for (final x in baris) if (x.r == null) x], ditandai: ditandai, tanda: tanda, kat: kat);
}

// ---------------- rekap angka untuk Mudir & Yayasan (mk_rekapPimpinan) ----------------
Map<String, dynamic> _susunRekap(String p, String b) {
  final ss = [for (final s in L.daftarSantri) if (L.pondokSantriDok(s) == p) s], asr = {for (final s in ss) s['id']: ada(s['asrama']) ? '${s['asrama']}' : '-'};
  final out = <String, dynamic>{'pondok': p, 'bulan': b};
  if (aksesBap) {
    final hari = <String, List<int>>{}, asrama = <String, List<int>>{}, orang = <Object?>{};
    for (final x in L.all('bap')) {
      if (!asr.containsKey(x['santri']) || !'${x['tanggal'] ?? ''}'.startsWith(b)) continue;
      final t = '${x['tingkat'] ?? 'Sedang'}'.toLowerCase(), poin = ((x['poin'] as num?) ?? 0).toInt();
      final h = hari['${x['tanggal']}'] ??= [0, 0, 0, 0], a = asrama[asr[x['santri']]!] ??= [0, 0];
      h[t == 'ringan' ? 0 : t == 'berat' ? 2 : 1]++;
      h[3] += poin;
      a[0]++;
      a[1] += poin;
      orang.add(x['santri']);
    }
    out['bap'] = {'hari': hari, 'asrama': asrama, 'santri': orang.length};
    var dekat = 0, p50 = 0;
    if (b.compareTo(bulanIni()) <= 0) {
      final t = akhirBulan(b).compareTo(L.today()) < 0 ? akhirBulan(b) : L.today();
      for (final s in ss) {
        final po = poinSantri(s['id'], t), batas = po > 0 ? ambangPoin.reversed.where((a) => a.$1 > po).firstOrNull?.$1 : null;
        if (batas != null && batas - po <= 10) dekat++;
        if (po >= 50) p50++;
      }
    }
    out['akhir'] = {'spDekat': dekat, 'p50': p50};
  }
  if (bolehLihatSehat) {
    final rk = rekapSehat(ss, b), asrama = <String, List<int>>{};
    for (final x in rk.baris) {
      final a = asrama[asr[x.s['id']]!] ??= [0, 0];
      a[1]++;
      if (x.r != null) a[0]++;
    }
    out['sehat'] = {'total': ss.length, 'dicek': rk.dicek.length, 'merah': rk.ditandai.where((x) => x.nada == 'merah').length, 'kuning': rk.ditandai.where((x) => x.nada == 'kuning').length, 'tanda': rk.tanda, 'kat': rk.kat, 'asrama': asrama};
  }
  return out;
}

/// Perbarui rekap pimpinan sesudah BAP atau cek kesehatan berubah: bulan itu sampai bulan ini.
/// Gagal menulis rekap tidak membatalkan data yang sudah tersimpan; web ikut melengkapinya.
Future<void> perbaruiRekapPimpinan(Object? sid, String bulan) async {
  final s = L.santri(sid);
  if (s == null || !Data.aktif!.peran.any(peranSehat.contains) || !RegExp(r'^\d{4}-\d{2}$').hasMatch(bulan)) return;
  final p = L.pondokSantriDok(s);
  await Toko.i.siapkan(const ['rekapPimpinan', 'bap', 'cekSehat']);
  for (var b = bulan, n = 0; b.compareTo(bulanIni()) <= 0 && n < 24; b = bulanGeser(b, 1), n++) {
    final isi = _susunRekap(p, b), lama = L.get('rekapPimpinan', '${p}_$b');
    if (lama != null && const ['bap', 'akhir', 'sehat'].every((k) => isi[k] == null || samaIsi(isi[k], lama[k]))) continue;
    await Simpan.tulis('rekapPimpinan', '${p}_$b', {...isi, 'ts': DateTime.now().millisecondsSinceEpoch}, gabung: true);
  }
}

({int total, int dicek, int merah, int kuning, Map<String, int> tanda, Map<String, int> kat, bool ada}) sehatBulan(List<String> pondok, String b) {
  var total = 0, dicek = 0, merah = 0, kuning = 0, adaData = false;
  final tanda = <String, int>{}, kat = <String, int>{};
  for (final p in pondok) {
    final r = L.get('rekapPimpinan', '${p}_$b')?['sehat'] as Map?;
    if (r == null) continue;
    adaData = true;
    int n(Object? v) => ((v as num?) ?? 0).toInt();
    total += n(r['total']);
    dicek += n(r['dicek']);
    merah += n(r['merah']);
    kuning += n(r['kuning']);
    for (final (k, m) in [('tanda', tanda), ('kat', kat)]) {
      for (final e in ((r[k] as Map?) ?? const {}).entries) {
        m['${e.key}'] = (m['${e.key}'] ?? 0) + n(e.value);
      }
    }
  }
  return (total: total, dicek: dicek, merah: merah, kuning: kuning, tanda: tanda, kat: kat, ada: adaData);
}

/// Jumlah BAP dalam rentang dari rekap pimpinan (tanpa nama santri).
({int ringan, int sedang, int berat, int poin}) bapRentang(List<String> pondok, String dari, String sampai) {
  final o = [0, 0, 0, 0];
  for (var b = dari.substring(0, 7), n = 0; b.compareTo(sampai.substring(0, 7)) <= 0 && n < 36; b = bulanGeser(b, 1), n++) {
    for (final p in pondok) {
      final h = (L.get('rekapPimpinan', '${p}_$b')?['bap'] as Map?)?['hari'] as Map?;
      for (final e in (h ?? const {}).entries) {
        if ('${e.key}'.compareTo(dari) < 0 || '${e.key}'.compareTo(sampai) > 0) continue;
        for (var i = 0; i < 4; i++) {
          o[i] += (((e.value as List)[i] as num?) ?? 0).toInt();
        }
      }
    }
  }
  return (ringan: o[0], sedang: o[1], berat: o[2], poin: o[3]);
}
