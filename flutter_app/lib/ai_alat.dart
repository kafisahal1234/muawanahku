// Alat Asisten AI: membaca data pondok menurut hak akun yang sedang masuk (src/ai_alat.js). Semuanya HANYA membaca.
//   - Yayasan saja: angka per pondok tanpa nama; Mudir satu pondok: evaluasi pondoknya saja.
//   - Kinerja ustadz lain dan riwayat perubahan: pimpinan. Rincian BAP: Wadir dan wali asrama santri itu. Biodata: pimpinan dan wali asramanya.
//   - Guru: hanya santri yang dibimbingnya, karena hanya itu yang dimuat aplikasi HP (toko.dart).
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart' show debugPrint;

import 'akun_wali.dart' show lahirSantri;
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart';
import 'jadwal_inti.dart';
import 'kesantrian.dart' show aksesBap, namaPelanggaran, namaTindakan;
import 'laporan.dart';
import 'layar_akun.dart' show umurDari;
import 'layar_info.dart' show dokumenTerlihat;
import 'layar_kalender.dart' show teksLiburSebagian;
import 'layar_laporan.dart' show kolEvaluasi;
import 'layar_situs.dart' show bolehLihatJejak;
import 'riwayat.dart' show bacaBeda, namaPelaku;
import 'tahfidz.dart' show Hafalan;

const _pimpinanAi = ['wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'mudir', 'yayasan'];
const _alatYayasan = {'ringkasan_pondok', 'struktur_pondok', 'kalender', 'pengumuman', 'pengetahuan_pondok', 'laporan_berkala', 'jadwal'};

List<String> get _peran => Data.aktif?.peran ?? const [];
bool get _pimpinan => _peran.any(_pimpinanAi.contains);
bool get yayasanSaja => _peran.isNotEmpty && _peran.every((r) => r == 'yayasan');
bool _asramaku(Dok s) => L.asrama(s['asrama'])?['musyrif'] == Data.aktif!.id;
bool _bioBoleh(Dok s) => _peran.any((r) => r == 'admin' || (r != 'yayasan' && _pimpinanAi.contains(r))) || _asramaku(s);
bool _bapBoleh(Dok s) => aksesBap && ((_pimpinan && !yayasanSaja) || _asramaku(s));

/// Santri yang boleh dan bisa dibaca akun ini di HP.
List<Dok> get _santri => _pimpinan || _peran.contains('admin') ? L.daftarSantri : L.lingkup();

List<String> kolAlat() => {...kolEvaluasi(), 'pengumuman', 'dokumen', 'nilaiTahfidz', 'raporCatatan'}.toList();

String _norm(Object? s) => '${s ?? ''}'.toLowerCase().replaceAll(RegExp(r'[^a-z0-9 ]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
String? _p(num? v) => v == null ? null : '$v%';
bool _isi(Object? v) => v != null && v != '';
double _juz(Hafalan h) => ((h.khatam ? 30 : L.juzPosisi(h)) * 100).round() / 100;

({String jenis, Rentang rg}) bacaPeriode(Object? p) {
  final t = L.today(), s = _isi(p) ? '$p'.trim().toLowerCase() : 'bulan_ini';
  if (RegExp(r'^(\d{4}-\d{2}-\d{2})\s*(?:\.\.|s/d|sampai|-|–)\s*(\d{4}-\d{2}-\d{2})$').firstMatch(s) case final m?) {
    return (jenis: 'rentang', rg: (dari: m[1]!, sampai: m[2]!, label: '${L.fmtShort(m[1]!)} – ${L.fmtShort(m[2]!)}'));
  }
  if (RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(s)) return (jenis: 'harian', rg: L.periodeRange('harian', s));
  if (RegExp(r'^\d{4}-\d{2}$').hasMatch(s)) return (jenis: 'bulanan', rg: L.periodeRange('bulanan', '$s-01'));
  final (jenis, ref) = switch (s) {
    'hari_ini' => ('harian', t),
    'kemarin' => ('harian', L.addDays(t, -1)),
    'pekan_ini' => ('pekanan', t),
    'pekan_lalu' => ('pekanan', L.addDays(t, -7)),
    'bulan_lalu' => ('bulanan', L.addDays(L.periodeRange('bulanan', t).dari, -1)),
    'mid' => ('mid', t),
    'semester' => ('semester', t),
    'tahun' || 'tahunan' => ('tahunan', t),
    _ => ('bulanan', t),
  };
  return (jenis: jenis, rg: L.periodeRange(jenis, ref));
}

String _label(Rentang rg) {
  final rh = L.rentangHitung(rg);
  return '${rg.label}${rh.kosong ? ' (belum ada hari yang dihitung)' : ' (${rh.dari} s/d ${rh.sampai})'}';
}

List<Dok> _cariSantri(Object? q, [List<Dok>? dari]) {
  final l = dari ?? _santri, n = _norm(q);
  if (n.isEmpty) return const [];
  final id = l.where((s) => s['id'] == q || '${s['nis']}' == '$q').firstOrNull;
  if (id != null) return [id];
  final pas = [for (final s in l) if (_norm(s['nama']) == n || _norm(s['panggilan']) == n) s];
  if (pas.isNotEmpty) return pas;
  final kata = n.split(' ');
  return [for (final s in l) if (_norm('${s['nama']} ${s['panggilan'] ?? ''}') case final h when kata.every(h.contains)) s];
}

({Dok? s, Dok galat}) _satu(Object? q) {
  final h = _cariSantri(q);
  if (h.length == 1) return (s: h.first, galat: const {});
  if (h.isEmpty) return (s: null, galat: {'galat': 'Santri "$q" tidak ditemukan${_pimpinan ? '' : ' di antara santri yang dibimbing akun ini'}. Pakai cari_data untuk mencari dengan kata lain.'});
  return (s: null, galat: {'galat': 'Ada beberapa santri yang cocok; sebutkan yang mana.', 'kandidat': [for (final s in h.take(12)) _ringkas(s)]});
}

List<Dok> _cariStaf(Object? q) {
  final n = _norm(q).replaceFirst(RegExp(r'^(ust|ustadz|ustadzah|ustdzh|ustz)\s+'), '');
  return n.isEmpty ? const [] : [for (final g in _stafAktif) if (_norm('${g['nama']} ${g['pendek'] ?? ''} ${g['id']}').contains(n)) g];
}

List<Dok> get _stafAktif => [for (final g in L.daftarStaf) if (g['id'] != 'admin' && g['nonaktif'] != true) g];
String _jabatan(Dok g) => [for (final r in L.peran(g)) L.namaPeran[r] ?? r].join(', ');

Dok _ringkas(Dok s) {
  final h = L.hafal(s);
  return {'nama': s['nama'], 'panggilan': s['panggilan'], 'kelas': s['kelas'], 'pondok': L.pondokSantriDok(s), 'asrama': namaAsrama(s['asrama']), 'halaqah': namaHalaqah(s), 'total_hafalan': h.jumlah, 'juz_aktif': h.khatam ? 'khatam' : h.aktif};
}

/// Saringan pondok, kelas, halaqah, dan asrama.
List<Dok> _lingkup(Dok a) {
  var l = _santri;
  if (_isi(a['pondok'])) l = [for (final s in l) if (L.pondokSantriDok(s) == '${a['pondok']}') s];
  if (_isi(a['kelas'])) l = [for (final s in l) if (_norm(s['kelas']) == _norm(a['kelas'])) s];
  if (_isi(a['halaqah'])) {
    final n = _norm(a['halaqah']).replaceFirst('halaqah ', ''), ok = {for (final h in L.daftarHalaqah) if (_norm(h['nama']).contains(n) || _norm(L.staf(h['guru'])?['nama']).contains(n)) h['id']};
    l = [for (final s in l) if (ok.contains(s['halaqah'])) s];
  }
  if (_isi(a['asrama'])) {
    final n = _norm(a['asrama']).replaceFirst('asrama ', ''), ok = {for (final h in L.daftarAsrama) if (_norm(h['nama']).contains(n) || _norm(L.staf(h['musyrif'])?['nama']).contains(n)) h['id']};
    l = [for (final s in l) if (ok.contains(s['asrama'])) s];
  }
  return l;
}

List<Dok> _pilihSantri(Dok a) => _isi(a['santri']) ? _cariSantri(a['santri']) : _lingkup(a);

Dok _kemas(Ev ev, [int maks = 30]) => {
      'judul': ev.judul, 'periode_lalu': ev.laluLabel, //
      'angka': [for (final r in ev.ringkas) {'aspek': r.label, 'nilai': r.teks, 'periode_lalu': r.lalu, if (r.laluLabel != null) 'dibanding': r.laluLabel, 'keterangan': _isi(r.ket) ? r.ket : null}],
      'kesimpulan': ev.kesimpulan,
      'perlu_tindak_lanjut': [for (final p in ev.perhatian.take(maks)) {'nama': p.nama, 'keterangan': p.sub, 'masalah': p.isu}],
      'jumlah_perlu_tindak_lanjut': ev.perhatian.length,
      'kabar_baik': [for (final p in ev.baik.take(15)) {'nama': p.nama, 'capaian': p.t}],
      'cara_hitung': ev.catatan,
    };

const _kunciBio = ['panggilan', 'nis', 'nisn', 'jk', 'tempatLahir', 'lahir', 'anakKe', 'asalSekolah', 'ayah', 'pekerjaanAyah', 'hpAyah', 'ibu', 'pekerjaanIbu', 'hpIbu', 'namaWali', 'hpWali', 'alamat', 'hobi', 'cita'];
Dok _bio(Dok s) => {for (final k in _kunciBio) if (_isi(s[k])) k: s[k], if (s['tambahan'] case final Map m) for (final e in m.entries) if (_isi(e.value)) '${e.key}': e.value};
String? _tahsin(Dok s) => L.tahsinStatus(s)?.label;

Dok _setoran(Dok x) => {
      'tanggal': x['tanggal'], 'jenis': x['jenis'], 'juz': x['juz'], //
      'baris': x['jenis'] == 'ziyadah' ? max(0, (angka(x['sesudah']) ?? 0) - (angka(x['sebelum']) ?? 0)) : null,
      'halaman': x['jenis'] == 'murojaah' ? '${x['halDari']}-${x['halSampai']}' : null,
      'nilai': x['nilai'], 'lulus': x['lulus'] != false,
    };

Dok? _nilai(Object? sid, String m) => switch (L.nilaiAkhir(sid, m)) { null => null, final n => {'uts': n.uts, 'uas': n.uas, 'pas': n.pas, 'aspek': n.rataAspek, 'hadir': n.hadir, 'akhir': n.akhir} };
int _maks(Object? v, int bawaan, int batas) => (angka(v)?.toInt() ?? bawaan).clamp(1, batas);

final _alat = <String, Dok Function(Dok)>{
  'rincian_santri': (a) {
    final r = _satu(a['santri']), s = r.s;
    if (s == null) return r.galat;
    final (:jenis, :rg) = bacaPeriode(a['periode']);
    final t = TahfidzSantri(s, rg), m = L.mutPersen(s, rg), b = L.mutPerButir(s, rg), iz = L.izinDalam(s['id'], rg), pl = L.pelanggaranDalam(s['id'], rg), c = L.capaianJuz(s), pondok = L.pondokSantriDok(s);
    final lewat = [for (final (n, i) in L.ibadah(L.today(), pondok)) if (i < b.ibadah.length && b.ibadah[i] != null && b.ibadah[i]! < 100) (n, b.ibadah[i]!)]..sort((x, y) => x.$2.compareTo(y.$2));
    return {
      'santri': _ringkas(s), 'periode': _label(rg), //
      'tahfidz': {
        'tahsin': _tahsin(s), 'capaian_target_semester': '${fmtAngka(c.juz)} dari ${c.target} juz (${c.pct}%)', //
        'kehadiran_halaqah': _p(t.x.kh.pct), 'hadir': t.x.kh.h, 'terlambat': t.x.kh.t, 'sakit': t.x.kh.s, 'izin': t.x.kh.i, 'alpa': t.x.kh.a,
        'ziyadah_periode': L.fmtHal(t.x.zBaris / 15), 'target_periode': t.iq ? null : L.fmtHal(t.tg / 15), 'hari_hadir': t.hadir, 'hari_tidak_setor_ziyadah': t.iq ? null : t.tanpaZ, 'hari_tanpa_murojaah': t.iq ? null : t.tanpaM,
        'murojaah_halaman': t.x.muroHal, 'ziyadah_diulang': t.ulang, 'manzil': t.x.manzil, 'tasmi_lulus_juz': t.x.tasmiLulus,
        'setoran_terakhir': [for (final x in L.setoranSantri(s['id']).reversed.take(12)) _setoran(x)],
      },
      'mutabaah': {'ibadah': _p(m.ibadah), 'adab': _p(m.adab), 'hari_diisi': m.isi, 'hari_kosong': m.kosong, 'sering_terlewat': [for (final (n, v) in lewat.take(5)) '$n ($v% terlaksana)']},
      'kelas': [
        for (final mp in mapelBawaan.keys)
          if ((L.kehadiranKelas(s['id'], mp, rg), _nilai(s['id'], mp)) case (final k, final n) when k.tot > 0 || n?['akhir'] != null) {'mapel': mapelNama(mp), 'kehadiran': _p(k.pct), 'alpa': k.a, 'pertemuan_diabsen': k.tot, 'nilai': n}
      ],
      'kesantrian': {
        'izin_keluar': iz.n, 'terlambat_kembali': iz.telat, 'sedang_izin': L.izinAktif(s['id']).isNotEmpty, //
        if (aksesBap) 'pelanggaran': {'ringan': pl.ringan, 'sedang': pl.sedang, 'berat': pl.berat, 'poin_periode': pl.poinRingan + pl.poinSB, 'total_poin': L.poinBap(s['id'])},
        'rincian_bap': _bapBoleh(s) ? [for (final x in pl.bap) {'tanggal': x['tanggal'], 'pelanggaran': namaPelanggaran(x), 'tingkat': x['tingkat'], 'poin': x['poin'], 'tindakan': namaTindakan(x['tindakan'])}] : 'hanya untuk Wadir dan wali asrama santri ini',
      },
    };
  },
  'evaluasi': (a) {
    final mp = L.mudirPondok(_peran, Data.aktif!.mudirPondok);
    if (mp?.length == 1 && !_peran.any(const ['wadir_tahfidz', 'wadir_kurikulum'].contains)) a = {...a, 'pondok': mp!.first};
    final (:jenis, :rg) = bacaPeriode(a['periode']);
    final ss = _lingkup(a), pondok = _isi(a['pondok']) ? '${a['pondok']}' : null;
    String? catatan;
    Ev Function(Rentang) f;
    switch (a['bidang']) {
      case 'tahfidz':
        f = (x) => evTahfidz(ss, x);
      case 'mutabaah':
        f = (x) => evAsrama(ss, x);
      case 'kesantrian':
        f = (x) => evKesantrian(ss, x, rinciBap: _pimpinan && aksesBap);
      case 'kbm':
        var l = {for (final j in L.jadwalAll) if (mapelBawaan.containsKey(j['mapel'])) ('${j['mapel']}', '${j['kelas']}')}.toList();
        if (!_pimpinan) l = [for (final x in l) if (Data.aktif!.ajar.contains(x)) x];
        if (_isi(a['kelas'])) l = [for (final x in l) if (_norm(x.$2) == _norm(a['kelas'])) x];
        if (pondok != null) l = [for (final x in l) if (pondokKelas(x.$2) == pondok) x];
        if (_isi(a['mapel'])) l = [for (final x in l) if (_norm(mapelNama(x.$1)).contains(_norm(a['mapel']))) x];
        f = (x) => evMapel(l, x, nilai: const ['mid', 'semester', 'tahunan'].contains(jenis) || a['dengan_nilai'] == true);
      case 'kinerja_guru':
        var l = _pimpinan ? _stafAktif : [for (final g in _stafAktif) if (g['id'] == Data.aktif!.id) g];
        if (!_pimpinan) catatan = 'Akun ini hanya boleh melihat kinerjanya sendiri.';
        if (_isi(a['guru'])) l = [for (final g in _cariStaf(a['guru'])) if (l.contains(g)) g];
        if (pondok != null) l = [for (final g in l) if (pondokStaf(g).contains(pondok)) g];
        f = (x) => evKinerja(l, x);
      default:
        return {'galat': 'bidang harus salah satu: tahfidz, mutabaah, kesantrian, kbm, kinerja_guru'};
    }
    return {'periode': _label(rg), 'lingkup': {'santri': ss.length, 'pondok': pondok ?? 'semua', 'kelas': a['kelas'], 'halaqah': a['halaqah'], 'asrama': a['asrama']}, ..._kemas(denganLalu(f, jenis, rg), _maks(a['maks'], 30, 60)), if (catatan != null) 'catatan_akses': catatan};
  },
  'riwayat_setoran': (a) {
    final rg = bacaPeriode(a['periode'] ?? 'pekan_ini').rg, r = L.rentangHitung(rg);
    final l = [for (final s in _pilihSantri(a)) for (final x in L.setoranSantri(s['id'])) if (L.dalam(x['tanggal'], r) && (!_isi(a['jenis']) || x['jenis'] == a['jenis'])) {'santri': s['nama'], ..._setoran(x), 'guru': L.staf(x['guru'])?['nama']}]
      ..sort((x, y) => '${y['tanggal']}'.compareTo('${x['tanggal']}'));
    return {'periode': _label(rg), 'jumlah': l.length, 'dipotong': l.length > 150, 'setoran': l.take(150).toList()};
  },
  'absensi': (a) {
    final rg = bacaPeriode(a['periode'] ?? 'pekan_ini').rg, r = L.rentangHitung(rg);
    if (r.kosong) return {'galat': 'Periode belum berjalan.'};
    final ss = _pilihSantri(a).take(40), hari = [for (var t = r.dari; t.compareTo(r.sampai) <= 0; t = L.addDays(t, 1)) t];
    if (a['jenis'] == 'kelas') {
      return {
        'periode': _label(rg), 'kode': 'T=terlambat (tetap masuk), S=sakit, I=izin, A=alpa (hanya yang bukan hadir tepat waktu ditampilkan)', //
        'absen': [
          for (final s in ss)
            {
              'santri': s['nama'], 'kelas': s['kelas'], //
              'catatan': [for (final t in hari) for (final j in L.jadwalPada(t)) if (j['kelas'] == s['kelas']) if (L.statusKelas(s['id'], j, t) case final v? when v != 'H') '$t ${mapelNama('${j['mapel']}')}: $v'],
            }
        ],
      };
    }
    return {
      'periode': _label(rg), 'kode': 'T=terlambat (tetap ikut halaqah), S=sakit, I=izin, A=alpa (hanya sesi yang bukan hadir tepat waktu atau belum diabsen yang ditampilkan)', //
      'absen': [
        for (final s in ss)
          {
            'santri': s['nama'], 'halaqah': namaHalaqah(s), //
            'catatan': [for (final t in hari) for (final se in L.sesiJalan(t, L.pondokSantriDok(s))) if (L.statusHalaqah(s, t, se) case final v when v != 'H') '$t $se: ${v ?? 'belum diabsen guru'}'],
          }
      ],
    };
  },
  'data_guru': (a) {
    final l = _isi(a['nama']) ? _cariStaf(a['nama']) : _stafAktif;
    return {
      'jumlah': l.length, //
      'guru': [
        for (final g in l.take(60))
          {
            'nama': g['nama'], 'jabatan': _jabatan(g), 'pondok': pondokStaf(g).join(', '), //
            'halaqah': [for (final h in L.daftarHalaqah) if (h['guru'] == g['id']) '${h['nama']} (${L.santriHalaqahId(h['id']).length} santri)'],
            'asrama_binaan': [for (final h in L.daftarAsrama) if (h['musyrif'] == g['id']) h['nama']],
            'mengajar': [for (final (m, k) in L.ajar(g)) '${mapelNama(m)} $k'],
          }
      ],
      'catatan': _pimpinan ? 'Untuk kinerja pakai evaluasi bidang kinerja_guru.' : 'Kinerja guru lain hanya bisa dilihat pimpinan.',
    };
  },
  'jadwal': (a) {
    final guru = _isi(a['guru']) ? {for (final g in _cariStaf(a['guru'])) g['id']} : null;
    final l = [for (final j in L.jadwalAll) if ((!_isi(a['hari']) || _norm(j['hari']) == _norm(a['hari'])) && (!_isi(a['kelas']) || _norm(j['kelas']) == _norm(a['kelas'])) && (guru == null || guru.contains(j['guru']))) j];
    return {'jumlah': l.length, 'jadwal': [for (final j in l.take(120)) {'hari': j['hari'], 'jam': teksJam(j), 'mapel': mapelNama('${j['mapel']}'), 'kelas': j['kelas'], if (!yayasanSaja) 'guru': L.staf(j['guru'])?['nama']}]};
  },
  'nilai': (a) {
    final ajar = _pimpinan || _peran.contains('admin') ? null : Data.aktif!.ajar;
    final mps = [for (final m in mapelBawaan.keys) if (!_isi(a['mapel']) || _norm(mapelNama(m)).contains(_norm(a['mapel']))) m];
    final ss = [for (final s in _santri) if (!_isi(a['kelas']) || _norm(s['kelas']) == _norm(a['kelas'])) s];
    return {
      'kkm': L.kkmNilai, 'rumus': 'PAS = 30% projek + 30% UTS + 40% UAS; nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran', //
      if (ajar != null) 'catatan_akses': 'Akun guru hanya melihat nilai mapel dan kelas yang diampunya.',
      'nilai': [
        for (final s in ss.take(60))
          {'santri': s['nama'], 'kelas': s['kelas'], 'mapel': {for (final m in mps) if (ajar == null || ajar.contains((m, '${s['kelas']}')) || _asramaku(s)) mapelNama(m): _nilai(s['id'], m)}}
      ],
    };
  },
  'izin_pelanggaran': (a) {
    final rg = bacaPeriode(a['periode']).rg, r = L.rentangHitung(rg), ss = {for (final s in _pilihSantri(a)) s['id']: s};
    return {
      'periode': _label(rg), 'izin_aktif_sekarang': L.izinAktif().where((i) => ss.containsKey(i['santri'])).length, //
      'izin': [for (final i in L.all('izin')) if (ss.containsKey(i['santri']) && L.dalam(L.tglWib(i['keluar']), r)) {'santri': ss[i['santri']]!['nama'], 'jenis': i['jenis'], 'keluar': L.fmtDT(i['keluar']), 'kembali': L.fmtDT(i['kembali']), 'status': i['status'], 'terlambat': i['telat'] == true || L.terlambat(i), 'alasan': L.karenaSurat(i)}],
      'pelanggaran': aksesBap ? [for (final b in L.all('bap')) if (ss[b['santri']] case final s? when L.dalam(b['tanggal'], r) && _bapBoleh(s)) {'santri': s['nama'], 'tanggal': b['tanggal'], 'pelanggaran': namaPelanggaran(b), 'tingkat': b['tingkat'], 'poin': b['poin']}] : 'Rincian pelanggaran hanya untuk Wadir dan wali asrama.',
    };
  },
  'ulang_tahun': (a) {
    final n = _maks(a['hari'], 30, 366), hari = {for (var i = n; i >= 0; i--) L.addDays(L.today(), i).substring(5): i}, hasil = <Dok>[];
    void tambah(Object? nama, String status, Object? lahir) {
      if (!RegExp(r'^\d{4}-\d{2}-\d{2}').hasMatch('$lahir')) return;
      final i = hari['$lahir'.substring(5, 10)];
      if (i == null) return;
      final t = L.addDays(L.today(), i);
      hasil.add({'nama': nama, 'status': status, 'tanggal': L.fmtTgl(t, false), 'hari_lagi': i, 'usia_ke': int.parse(t.substring(0, 4)) - int.parse('$lahir'.substring(0, 4))});
    }

    if (a['siapa'] != 'guru') {
      for (final s in _santri) {
        if (lahirSantri(s) case (:final tgl, contoh: false)) tambah(s['nama'], 'santri kelas ${s['kelas']}', tgl);
      }
    }
    if (a['siapa'] != 'santri') {
      for (final g in _stafAktif) {
        tambah(g['nama'], 'ustadz/staf', g['tglLahir'] ?? g['lahir']);
      }
    }
    hasil.sort((x, y) => (x['hari_lagi'] as int).compareTo(y['hari_lagi'] as int));
    return {'rentang': 'hari ini s.d. $n hari ke depan', 'jumlah': hasil.length, 'milad': hasil.take(80).toList(), 'catatan': 'hari_lagi 0 = hari ini. Ustadz yang tanggal lahirnya hanya diisi di Profil tidak ikut terhitung di aplikasi HP.'};
  },
  'cari_data': (a) {
    var l = _isi(a['nama_berisi']) ? _cariSantri(a['nama_berisi'], _lingkup(a)) : _lingkup(a);
    int? umur(Dok s) => lahirSantri(s).contoh ? null : umurDari(lahirSantri(s).tgl);
    void saring(String k, bool Function(Dok, Object v) f) {
      if (a[k] case final v? when v != '') l = [for (final s in l) if (f(s, v)) s];
    }

    num n(Object v) => angka(v) ?? 0;
    saring('jk', (s, v) => _norm(s['jk']).startsWith(_norm(v).padRight(1).substring(0, 1).trim()));
    saring('bulan_lahir', (s, v) => !lahirSantri(s).contoh && int.tryParse(lahirSantri(s).tgl.padRight(7).substring(5, 7)) == n(v));
    saring('umur_min', (s, v) => (umur(s) ?? -1) >= n(v));
    saring('umur_max', (s, v) => (umur(s) ?? 999) <= n(v));
    saring('hafalan_min', (s, v) => _juz(L.hafal(s)) >= n(v));
    saring('hafalan_max', (s, v) => _juz(L.hafal(s)) <= n(v));
    saring('khatam', (s, v) => L.hafal(s).khatam == (v == true));
    saring('masih_tahsin', (s, v) => L.iqra(s) == (v == true));
    saring('sedang_izin', (s, v) => L.izinAktif(s['id']).isNotEmpty == (v == true));
    if (aksesBap) saring('poin_min', (s, v) => L.poinBap(s['id']) >= n(v));
    saring('teks_biodata', (s, v) => _bioBoleh(s) && _norm(_bio(s).values.join(' ')).contains(_norm(v)));
    final Comparable Function(Dok) f = switch (a['urut']) { 'hafalan' => (s) => _juz(L.hafal(s)), 'poin' when aksesBap => (s) => L.poinBap(s['id']), 'umur' => (s) => umur(s) ?? -1, 'kelas' => (s) => '${s['kelas']}${s['nama']}', _ => (s) => '${s['nama']}' };
    final turun = _isi(a['arah']) ? a['arah'] == 'turun' : const ['hafalan', 'poin', 'umur'].contains(a['urut']);
    l = [...l]..sort((x, y) => f(x).compareTo(f(y)) * (turun ? -1 : 1));
    final kolom = '${a['kolom'] ?? ''}'.split(RegExp(r'[,\s]+')).where((x) => x.isNotEmpty), maks = _maks(a['maks'], 60, 200);
    return {
      'jumlah': l.length, 'dipotong': l.length > maks, 'kolom_biodata_tersedia': [..._kunciBio, 'tahsin'].join(', '), //
      'santri': [
        for (final s in l.take(maks))
          {
            ..._ringkas(s), 'jenis_kelamin': s['jk'], 'umur': umur(s), 'hafalan_juz': _juz(L.hafal(s)), 'sedang_izin': L.izinAktif(s['id']).isNotEmpty, //
            if (aksesBap) 'poin_pelanggaran': L.poinBap(s['id']),
            if (kolom.contains('tahsin')) 'tahsin': _tahsin(s),
            if (_bioBoleh(s)) for (final k in kolom) if (_bio(s)[k] case final v?) k: v,
          }
      ],
    };
  },
  'peringkat': (a) {
    final rg = bacaPeriode(a['periode']).rg, uk = '${a['ukuran'] ?? 'ziyadah'}', mps = [for (final m in mapelBawaan.keys) if (!_isi(a['mapel']) || _norm(mapelNama(m)).contains(_norm(a['mapel']))) m];
    num? rt(Iterable<num?> l) => switch ([for (final v in l) if (v != null) v]) { final x when x.isEmpty => null, final x => (x.reduce((p, q) => p + q) / x.length * 10).round() / 10 };
    num? tf(Dok s, num Function(TahfidzSantri) g) => switch (TahfidzSantri(s, rg)) { final t when t.iq => null, final t => g(t) };
    final (num? Function(Dok)? f, String sat) = switch (uk) {
      'ziyadah' => ((s) => tf(s, (t) => (t.x.zBaris / 15 * 10).round() / 10), 'halaman'),
      'murojaah' => ((s) => tf(s, (t) => t.x.muroHal), 'halaman'),
      'hafalan_total' => ((s) => _juz(L.hafal(s)), 'juz'),
      'kehadiran_halaqah' => ((s) => L.kehadiranHalaqah(s['id'], rg).pct, '%'),
      'alpa_halaqah' => ((s) => L.kehadiranHalaqah(s['id'], rg).a, 'sesi'),
      'hari_tidak_setor' => ((s) => tf(s, (t) => t.tanpaZ), 'hari'),
      'ibadah' => ((s) => L.mutPersen(s, rg).ibadah, '%'),
      'adab' => ((s) => L.mutPersen(s, rg).adab, '%'),
      'poin_pelanggaran' when aksesBap => ((s) => switch (L.pelanggaranDalam(s['id'], rg)) { final p => p.poinRingan + p.poinSB }, 'poin'),
      'izin_keluar' => ((s) => L.izinDalam(s['id'], rg).n, 'kali'),
      'nilai_mapel' => ((s) => rt([for (final m in mps) L.nilaiAkhir(s['id'], m)?.akhir]), 'nilai'),
      'kehadiran_kelas' => ((s) => rt([for (final m in mps) L.kehadiranKelas(s['id'], m, rg).pct]), '%'),
      _ => (null, ''),
    };
    if (f == null) return {'galat': 'ukuran: ziyadah, murojaah, hafalan_total, kehadiran_halaqah, alpa_halaqah, hari_tidak_setor, ibadah, adab, izin_keluar, nilai_mapel, kehadiran_kelas${aksesBap ? ', poin_pelanggaran' : ''}'};
    final turun = a['arah'] != 'naik', r = [for (final s in _lingkup(a)) if (f(s) case final v?) (s, v)]..sort((x, y) => x.$2.compareTo(y.$2) * (turun ? -1 : 1));
    return {
      'ukuran': uk, 'satuan': sat, 'periode': _label(rg), 'urutan': turun ? 'terbesar dulu' : 'terkecil dulu', 'jumlah_dinilai': r.length, 'rata_rata': rt([for (final x in r) x.$2]), //
      'peringkat': [for (final (i, (s, v)) in r.take(_maks(a['maks'], 20, 100)).indexed) {'no': i + 1, 'nama': s['nama'], 'kelas': s['kelas'], 'halaqah': namaHalaqah(s), 'asrama': namaAsrama(s['asrama']), 'nilai': v}],
    };
  },
  'biodata_santri': (a) {
    final r = _satu(a['santri']), s = r.s;
    if (s == null) return r.galat;
    final uj = L.get('nilaiTahfidz', L.idUjian(s['id'])), l = lahirSantri(s);
    return {
      'santri': _ringkas(s), 'biodata': _bioBoleh(s) ? _bio(s) : 'Biodata (No. HP orang tua, alamat) hanya untuk pimpinan dan wali asrama santri ini.', //
      'umur': l.contoh ? null : umurDari(l.tgl), 'wali_asrama': L.staf(L.asrama(s['asrama'])?['musyrif'])?['nama'], 'guru_halaqah': L.staf(L.halaqah(s['halaqah'])?['guru'])?['nama'], 'tahsin': _tahsin(s),
      'nilai_ujian_tahfidz': uj == null ? null : {for (final e in uj.entries) if (!const ['id', 'santri', 'ts', 'sem', 'oleh'].contains(e.key)) e.key: e.value},
      'catatan_rapor': [for (final c in L.all('raporCatatan')) if (c['santri'] == s['id']) {'periode': c['periode'], 'catatan': c['teks'], 'oleh': L.pendek(c['oleh'])}],
    };
  },
  'mutabaah_harian': (a) {
    final r = _satu(a['santri']), s = r.s;
    if (s == null) return r.galat;
    final rg = bacaPeriode(a['periode'] ?? 'pekan_ini').rg, semua = L.hariMutSantri(s, rg).semua;
    return {
      'santri': s['nama'], 'periode': _label(rg), //
      'hari': [
        for (final t in semua.skip(max(0, semua.length - 31)))
          if (L.all('mutabaah').where((d) => d['santri'] == s['id'] && d['tanggal'] == t).firstOrNull case final d?)
            {
              'tanggal': t, 'menyusul': d['menyusul'] == true, //
              'ibadah_terlewat': [for (final x in L.nilaiIbadah(s, t, d)) if (x.nilai == 0) x.nama],
              'adab_terlewat': [for (final (i, n) in butirAdab.indexed) if (!((d['adab'] as List?)?.contains(i) ?? false)) n],
            }
          else
            {'tanggal': t, 'status': 'belum diisi'}
      ],
    };
  },
  'tahsin': (a) {
    final l = [for (final s in _pilihSantri(a)) if (L.tahsinStatus(s) case final t?) (s, t)];
    return {'jumlah_santri_tahsin': l.where((x) => !x.$2.quran).length, 'santri': [for (final (s, t) in l.take(80)) {'nama': s['nama'], 'kelas': s['kelas'], 'posisi': t.label, 'siap_ujian': t.siapUjian, 'terakhir': t.terakhir?['tanggal']}]};
  },
  'ringkasan_pondok': (_) {
    if (!_pimpinan && !_peran.contains('admin')) return {'galat': 'Ringkasan seluruh pondok hanya untuk pimpinan. Pakai evaluasi atau cari_data untuk santri yang dibimbing akun ini.'};
    final ss = L.daftarSantri, hj = [for (final s in ss) _juz(L.hafal(s))], t = L.today(), smt = L.semesterKini();
    Map<String, int> grup(String Function(Dok) f) {
      final o = <String, int>{};
      for (final s in ss) {
        o.update(f(s), (n) => n + 1, ifAbsent: () => 1);
      }
      return o;
    }

    final peran = <String, int>{};
    for (final g in _stafAktif) {
      for (final r in L.peran(g)) {
        peran.update(L.namaPeran[r] ?? r, (n) => n + 1, ifAbsent: () => 1);
      }
    }
    return {
      'tanggal': L.fmtTgl(t), 'jumlah_santri': ss.length, 'per_pondok': grup((s) => 'Pondok ${L.pondokSantriDok(s)}'), 'per_kelas': grup((s) => 'Kelas ${s['kelas']}'), 'per_asrama': grup((s) => namaAsrama(s['asrama'])), 'per_halaqah': grup(namaHalaqah), //
      'hafalan': {
        'rata_rata_juz': hj.isEmpty ? 0 : (hj.reduce((a, b) => a + b) / hj.length * 100).round() / 100, 'tertinggi_juz': hj.fold<double>(0, max), //
        'khatam': ss.where((s) => L.hafal(s).khatam).length, 'masih_tahsin': ss.where(L.iqra).length, 'target_semester_juz': L.targetSemester,
      },
      'sedang_izin_sekarang': yayasanSaja ? L.izinAktif().length : [for (final i in L.izinAktif()) L.namaSantri(i['santri'])], 'jumlah_ustadz_staf': _stafAktif.length, 'per_jabatan': peran,
      'semester': {'nama': smt.nama, 'mulai': smt.mulai, 'mid': smt.mid, 'selesai': smt.selesai}, 'libur_hari_ini': [for (final l in L.libur(t)) L.namaLibur(t, l)],
    };
  },
  'struktur_pondok': (_) => {
        'pondok': {'29': 'kelas 7 dan 8', '21': 'kelas 9A dan 9B'}, //
        'halaqah': [for (final h in L.daftarHalaqah) {'nama': h['nama'], if (!yayasanSaja) 'guru': L.staf(h['guru'])?['nama'], 'pondok': L.pondokHalaqahDok(h), 'jumlah_santri': L.santriHalaqahId(h['id']).length}],
        'asrama': [for (final h in L.daftarAsrama) {'nama': h['nama'], if (!yayasanSaja) 'wali_asrama': L.staf(h['musyrif'])?['nama'], 'pondok': h['pondok'], 'jumlah_santri': L.santriAsrama(h['id']).length}],
        'mapel': [for (final m in mapelBawaan.keys) {'nama': mapelNama(m), 'aspek': L.aspek(m)}], 'jam_kbm': {for (final j in L.jadwalAll) teksJam(j)}.toList()..sort(),
        'kkm': L.kkmNilai, 'target_hafalan_semester_juz': L.targetSemester, 'butir_ibadah_mutabaah': butirIbadah, 'butir_adab_mutabaah': butirAdab,
        'daftar_pelanggaran': [for (final (_, n, t, p) in pelanggaranBawaan) {'nama': n, 'tingkat': t, 'poin': p}],
      },
  'kalender': (a) {
    final rg = bacaPeriode(a['periode']).rg, t = L.today(), sampai = L.addDays(rg.sampai.compareTo(t) > 0 ? rg.sampai : t, (angka(a['tambah_hari'])?.toInt() ?? 0).clamp(0, 366)), smt = L.semesterKini();
    return {
      'rentang': '${rg.dari} s/d $sampai', //
      'hari_libur_atau_jadwal_khusus': [
        for (var d = rg.dari; d.compareTo(sampai) <= 0; d = L.addDays(d, 1))
          if (L.libur(d) case final l when l.isNotEmpty) {'tanggal': L.fmtTgl(d), 'libur': [for (final x in l) '${L.namaLibur(d, x)}${x.$1 == 'atur' ? ' (${teksLiburSebagian(x.$2)})' : x.$1 == 'kbm' ? ' (KBM saja)' : ''}']}
      ],
      'semester': {'nama': smt.nama, 'mulai': smt.mulai, 'mid': smt.mid, 'selesai': smt.selesai},
      'catatan': "Sabtu setelah 10.00 dan Ahad bebas (tanpa mutaba'ah dan ceklis musyrif); Sabtu pagi tetap halaqah Shubuh (manzil).",
    };
  },
  'pengumuman': (a) {
    final l = [for (final p in L.all('pengumuman')) if (p['hapus'] != true) p]..sort((x, y) => (angka(y['ts']) ?? 0).compareTo(angka(x['ts']) ?? 0));
    return {'pengumuman': [for (final p in l.take(_maks(a['maks'], 10, 30))) {'judul': p['judul'], 'isi': _potong(p['isi'], 1500), 'tanggal': ada(p['ts']) ? L.fmtDT(p['ts']) : null, 'oleh': L.pendek(p['oleh'])}]};
  },
  'izin_ustadz': (a) {
    final rg = bacaPeriode(a['periode']).rg, guru = _isi(a['guru']) ? {for (final g in _cariStaf(a['guru'])) g['id']} : null;
    final l = [for (final i in L.all('izinGuru')) if (i['hapus'] != true && '${i['tanggal']}'.compareTo(rg.dari) >= 0 && '${i['tanggal']}'.compareTo(rg.sampai) <= 0 && (_pimpinan || i['guru'] == Data.aktif!.id) && (guru == null || guru.contains(i['guru']))) i]
      ..sort((x, y) => '${x['tanggal']}'.compareTo('${y['tanggal']}'));
    return {'periode': _label(rg), 'jumlah': l.length, 'izin': [for (final i in l) {'ustadz': L.staf(i['guru'])?['nama'], 'tanggal': i['tanggal'], 'jenis': i['jenis'], 'alasan': i['alasan']}], if (!_pimpinan) 'catatan_akses': 'Hanya izin milik akun ini.'};
  },
  'ceklis_musyrif': (a) {
    final rg = bacaPeriode(a['periode'] ?? 'pekan_ini').rg;
    if (L.rentangHitung(rg).kosong) return {'galat': 'Periode belum berjalan.'};
    return {
      'periode': _label(rg), //
      'asrama': [
        for (final x in L.daftarAsrama)
          if (_isi(x['musyrif']) && (_pimpinan || x['musyrif'] == Data.aktif!.id))
            if (L.hariAktifDalam(rg, 'mutabaah', '${x['pondok']}') case final hari) {'asrama': x['nama'], 'wali_asrama': L.staf(x['musyrif'])?['nama'], 'hari_wajib': hari.length, 'tanggal_kosong': [for (final t in hari) if (L.get('khidmah', '${x['musyrif']}_$t') == null) t], 'terlaksana': _p(rekapKhidmah(x['musyrif'], rg).pct)}
      ],
    };
  },
  'pengetahuan_pondok': (a) {
    final p = L.kalender['setelan']?['pengetahuan'], teks = [if (p is Map) for (final k in ['umum', 'staf']) if (_isi(p[k])) '${p[k]}'.trim()].join('\n\n');
    final dk = dokumenTerlihat(), kata = _norm(a['cari']).split(' ').where((x) => x.length > 2);
    int cocok(Dok d) => switch (_norm('${d['judul']} ${d['kategori']} ${d['isi']}')) { final t => kata.where(t.contains).length };
    final l = kata.isEmpty ? dk.take(2).toList() : ([for (final d in dk) if (cocok(d) > 0) d]..sort((x, y) => cocok(y).compareTo(cocok(x))));
    if (teks.isEmpty && dk.isEmpty) return {'galat': 'Belum ada Pengetahuan Pondok maupun Dokumen Pondok yang diisi.'};
    return {'isi': teks.isEmpty ? null : _potong(teks, 12000), 'daftar_dokumen': [for (final d in dk.take(40)) '${d['judul']} (${d['kategori']})'], 'dokumen': [for (final d in l.take(3)) {'judul': d['judul'], 'isi': _potong(d['isi'], 6000)}]};
  },
  'laporan_berkala': (a) {
    final l = [for (final x in daftarTerbit()) if (!_isi(a['jenis']) || x.jenis == a['jenis']) x];
    if (l.isEmpty) return {'galat': 'Belum ada laporan yang terbit.'};
    final x = l[(angka(a['ke'])?.toInt() ?? 0).clamp(0, l.length - 1)];
    return {'laporan': '${x.judul} ${x.label}', 'bagian': [for (final b in susunLaporan(x.jenis, x.rg)) {'lingkup': b.lingkup, ..._kemas(b.hitung(), 8)}], 'tersedia': [for (final y in l.take(8)) '${y.jenis}: ${y.label}']};
  },
};

String _potong(Object? t, int n) => '${t ?? ''}'.length > n ? '$t'.substring(0, n) : '${t ?? ''}';

Future<Dok> _riwayatPerubahan(Dok a) async {
  if (!_peran.any(const ['admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains)) return {'galat': 'Hanya untuk Admin dan pimpinan.'};
  final rg = bacaPeriode(a['periode'] ?? 'pekan_ini').rg, n = _norm(a['kata']), boleh = bolehLihatJejak();
  final l = [
    for (final x in await Data.terbaru('log', 'ts', 300))
      if (boleh(x) && L.tglWib(x['ts']).compareTo(rg.dari) >= 0 && L.tglWib(x['ts']).compareTo(rg.sampai) <= 0 && (n.isEmpty || _norm('${x['ket'] ?? ''} ${x['col'] ?? ''}').contains(n))) x
  ];
  return {
    'periode': _label(rg), 'jumlah': l.length, 'catatan': 'Diambil dari 300 perubahan terakhir.', //
    'perubahan': [
      for (final x in l.take(80))
        {
          'waktu': L.fmtDT(x['ts']), 'oleh': namaPelaku(x['oleh']), 'aksi': x['aksi'], 'keterangan': x['ket'], //
          if (x['beda'] case final List b when b.isNotEmpty) 'rincian': [for (final y in b.take(8)) if (bacaBeda(x, y as Map) case final r) '${r.label}: ${r.dari} → ${r.ke}'],
        }
    ],
  };
}

/// Hasil yang sangat panjang dipangkas supaya jawaban cepat dan hemat jatah; AI diberi tahu jumlah aslinya.
Object? _pangkas(Object? x, int n) => switch (x) {
      final List l => [for (final y in l.take(n)) _pangkas(y, n), if (l.length > n) {'_catatan': '${l.length - n} baris lainnya tidak ditampilkan; persempit pertanyaan (kelas, halaqah, atau periode) bila perlu'}],
      final Map m => {for (final e in m.entries) '${e.key}': _pangkas(e.value, n)},
      final num v => v.isFinite ? v : null,
      final String? s => s,
      final bool b => b,
      _ => '$x',
    };

/// Jawaban terakhir memakai data yang tidak boleh tersimpan di HP (pelanggaran, izin, biodata): percakapannya tidak ditulis ke HP.
bool bacaanRahasia = false;
const _alatRahasia = {'rincian_santri', 'izin_pelanggaran', 'izin_ustadz', 'biodata_santri', 'riwayat_perubahan', 'laporan_berkala', 'cari_data', 'pengetahuan_pondok'};
bool _rahasia(String nama, Dok a) => _alatRahasia.contains(nama) || (nama == 'evaluasi' && a['bidang'] == 'kesantrian') || (nama == 'peringkat' && const ['poin_pelanggaran', 'izin_keluar'].contains(a['ukuran']));

Future<Dok> jalankanAlat(String nama, Dok args) async {
  if (_rahasia(nama, args)) bacaanRahasia = true;
  if (yayasanSaja && !_alatYayasan.contains(nama)) return {'galat': 'Untuk akun Yayasan, Asisten AI hanya memberi angka per pondok tanpa nama santri atau ustadz. Pakai ringkasan_pondok atau laporan_berkala.'};
  final f = _alat[nama];
  if (f == null && nama != 'riwayat_perubahan') return {'galat': 'Alat tidak dikenal.'};
  try {
    await Toko.i.siapkan(kolAlat());
    final r = f == null ? await _riwayatPerubahan(args) : f(args);
    for (final n in const [200, 40, 20, 10, 5]) {
      final h = (_pangkas(r, n) as Map).cast<String, dynamic>();
      if (n == 5 || jsonEncode(h).length <= 8000) return h;
    }
    return const {};
  } catch (e) {
    debugPrint('alat $nama: $e');
    return {'galat': 'Data ini belum bisa dibaca. Coba dengan periode atau lingkup lain.'};
  }
}

const _per = 'Periode: hari_ini, kemarin, pekan_ini, pekan_lalu, bulan_ini, bulan_lalu, mid, semester, tahun, YYYY-MM (satu bulan), YYYY-MM-DD, atau YYYY-MM-DD..YYYY-MM-DD.';
const _saring = {'pondok': '"29" (kelas 7 dan 8) atau "21" (kelas 9A dan 9B)', 'kelas': '7, 8, 9A, atau 9B', 'halaqah': 'nama halaqah atau nama guru halaqah', 'asrama': 'nama asrama atau nama wali asrama'};

/// (nama, keterangan untuk AI, tulisan yang tampil selama membaca, isian; nama isian yang diawali '!' wajib, '#' angka, '?' ya/tidak)
const daftarAlat = <(String, String, String, Map<String, String>)>[
  ('rincian_santri', "Rincian lengkap SATU santri lintas modul: hafalan dan capaian target, kehadiran halaqah, hari tidak setor ziyadah, murojaah, setoran terakhir, mutaba'ah, kehadiran dan nilai tiap mapel, izin, pelanggaran.", 'Membaca catatan santri…', {'!santri': 'nama atau NIS santri', 'periode': _per}),
  ('evaluasi', 'Evaluasi siap pakai (angka, perbandingan dengan periode lalu, kesimpulan, daftar perlu tindak lanjut, kabar baik) untuk satu bidang dan lingkup.', 'Menghitung evaluasi…', {'!bidang': 'tahfidz, mutabaah, kesantrian, kbm, atau kinerja_guru', 'periode': _per, ..._saring, 'mapel': 'nama mapel (untuk kbm)', 'guru': 'nama guru (untuk kinerja_guru)', '?dengan_nilai': 'sertakan nilai akhir (kbm)', '#maks': 'jumlah maksimal daftar perlu tindak lanjut, bawaan 30'}),
  ('riwayat_setoran', 'Daftar setoran hafalan (ziyadah, murojaah, manzil, tasmi) dalam periode, untuk satu santri atau satu lingkup.', 'Membaca riwayat setoran…', {'santri': 'nama santri', 'jenis': 'ziyadah, murojaah, manzil, atau tasmi', 'periode': _per, ..._saring}),
  ('absensi', 'Catatan ketidakhadiran per sesi (halaqah) atau per pertemuan (kelas) beserta tanggalnya, termasuk sesi yang belum diabsen guru.', 'Membaca absensi…', {'jenis': 'halaqah atau kelas', 'santri': 'nama santri', 'periode': _per, ..._saring}),
  ('data_guru', 'Daftar ustadz: jabatan, pondok, halaqah, asrama binaan, mapel yang diajar.', 'Membaca data ustadz…', {'nama': 'nama guru (opsional)'}),
  ('jadwal', 'Jadwal mengajar (KBM) per hari, kelas, atau guru.', 'Membaca jadwal…', {'hari': 'Senin sampai Jumat', 'kelas': '7, 8, 9A, 9B', 'guru': 'nama guru'}),
  ('nilai', 'Nilai mapel per santri (UTS, UAS, PAS, rata aspek, kehadiran, nilai akhir).', 'Membaca nilai…', {'kelas': '7, 8, 9A, 9B', 'mapel': 'nama mapel'}),
  ('izin_pelanggaran', 'Daftar izin keluar dan pelanggaran (BAP) dalam periode.', 'Membaca izin dan pelanggaran…', {'santri': 'nama santri', 'periode': _per, ..._saring}),
  ('ulang_tahun', 'Siapa yang milad hari ini dan dalam beberapa hari ke depan (santri dan ustadz), urut dari yang terdekat. Satu kali panggil sudah lengkap.', 'Membaca tanggal milad…', {'#hari': 'berapa hari ke depan, bawaan 30', 'siapa': 'santri, guru, atau semua (bawaan)'}),
  ('cari_data', 'PENCARIAN BEBAS santri dengan saringan apa saja lalu diurutkan. Pakai untuk mencari santri dan untuk pertanyaan yang tidak cocok dengan alat lain.', 'Mencari di database…', {..._saring, 'nama_berisi': 'potongan nama, panggilan, atau NIS', 'jk': 'L atau P', '#bulan_lahir': '1-12', '#umur_min': 'umur minimal (tahun)', '#umur_max': 'umur maksimal', '#hafalan_min': 'hafalan minimal (juz)', '#hafalan_max': 'hafalan maksimal (juz)', '?khatam': 'true = sudah khatam 30 juz', '?masih_tahsin': "true = masih Iqro'/tahsin", '?sedang_izin': 'true = sedang izin keluar sekarang', '#poin_min': 'total poin pelanggaran minimal', 'teks_biodata': 'kata yang dicari di biodata, misalnya nama kota, sekolah, pekerjaan', 'kolom': 'kolom biodata tambahan dipisah koma, misalnya alamat,ayah,hpWali,asalSekolah,cita,tahsin', 'urut': 'hafalan, poin, umur, nama, atau kelas', 'arah': 'naik atau turun', '#maks': 'jumlah maksimal baris, bawaan 60'}),
  ('peringkat', 'Peringkat santri dalam satu lingkup dan periode menurut satu ukuran, beserta rata-ratanya.', 'Menyusun peringkat…', {'!ukuran': 'ziyadah, murojaah, hafalan_total, kehadiran_halaqah, alpa_halaqah, hari_tidak_setor, ibadah, adab, poin_pelanggaran, izin_keluar, nilai_mapel, kehadiran_kelas', 'periode': _per, ..._saring, 'mapel': 'nama mapel (untuk nilai_mapel dan kehadiran_kelas)', 'arah': 'turun = terbesar dulu (bawaan), naik = terkecil dulu', '#maks': 'bawaan 20'}),
  ('biodata_santri', 'Biodata satu santri: identitas, orang tua, alamat, wali asrama, guru halaqah, posisi tahsin, nilai ujian tahfidz, catatan rapor.', 'Membaca biodata…', {'!santri': 'nama atau NIS santri'}),
  ('mutabaah_harian', "Mutaba'ah per hari satu santri: tanggal belum diisi, butir ibadah dan adab yang terlewat tiap hari.", "Membaca mutaba'ah harian…", {'!santri': 'nama santri', 'periode': _per}),
  ('tahsin', "Posisi tahsin/Iqro' santri (jilid, halaman, siap ujian) untuk satu santri atau satu lingkup.", 'Membaca data tahsin…', {'santri': 'nama santri', ..._saring}),
  ('ringkasan_pondok', 'Gambaran umum pondok saat ini: jumlah santri per pondok, kelas, asrama, dan halaqah, rata-rata dan tertinggi hafalan, santri yang sedang izin, jumlah ustadz per jabatan, semester berjalan, libur hari ini.', 'Menghitung ringkasan pondok…', {}),
  ('struktur_pondok', "Struktur dan aturan baku: daftar halaqah, asrama, mapel dan aspek nilai, jam KBM, KKM, target hafalan, butir ibadah dan adab mutaba'ah, daftar pelanggaran beserta poinnya.", 'Membaca struktur pondok…', {}),
  ('kalender', 'Hari libur dan jadwal khusus dalam periode, serta tanggal semester dan mid.', 'Membaca kalender…', {'periode': _per, '#tambah_hari': 'tambahan hari ke depan setelah periode, misalnya 30'}),
  ('pengumuman', 'Pengumuman pondok terbaru.', 'Membaca pengumuman…', {'#maks': 'bawaan 10'}),
  ('izin_ustadz', 'Izin atau ketidakhadiran ustadz (sakit, izin, dinas) dalam periode.', 'Membaca izin ustadz…', {'guru': 'nama ustadz (opsional)', 'periode': _per}),
  ('ceklis_musyrif', 'Kelengkapan ceklis harian wali asrama per asrama dalam periode: tanggal yang kosong dan persen terlaksana.', 'Membaca ceklis wali asrama…', {'periode': _per}),
  ('riwayat_perubahan', 'Catatan siapa mengubah atau menghapus data apa dalam periode.', 'Membaca riwayat perubahan…', {'periode': _per, 'kata': 'kata kunci (opsional)'}),
  ('pengetahuan_pondok', 'Pengetahuan pondok yang ditulis Admin dan Dokumen Pondok (tata tertib, SOP, surat keputusan, kurikulum). WAJIB dipanggil untuk pertanyaan tentang aturan, prosedur, biaya, profil pondok, atau hal yang tidak ada di data santri.', 'Membaca pengetahuan pondok…', {'cari': 'kata kunci topik atau judul dokumen (boleh kosong)'}),
  ('laporan_berkala', 'Isi Laporan Berkala yang sudah terbit untuk akun ini (pekanan tiap Sabtu 10.00, bulanan, mid, semester, tahunan).', 'Membuka laporan berkala…', {'jenis': 'pekanan, bulanan, mid, semester, atau tahunan', '#ke': '0 = terbaru, 1 = sebelumnya, dan seterusnya'}),
];

/// Alat yang ditawarkan ke AI untuk akun ini.
List<(String, String, String, Map<String, String>)> alatSaya() => [for (final x in daftarAlat) if (!yayasanSaja || _alatYayasan.contains(x.$1)) x];
