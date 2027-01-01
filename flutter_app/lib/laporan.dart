// Laporan Berkala: jadwal terbit (src/terbit.js) dan isi menurut peran akun (src/laporan.js, angka Yayasan di src/s_yayasan.js).
import 'data.dart';
import 'evaluasi.dart';

typedef LaporanTerbit = ({String id, String jenis, Rentang rg, String terbit, String judul, String label});

/// Semua laporan yang sudah terbit (pukul 10.00), terbaru di atas.
List<LaporanTerbit> daftarTerbit() => L.ingat('terbit', () {
      final awal = L.st('mulaiPakai'), t = L.today(), jam = DateTime.fromMillisecondsSinceEpoch(L.kini(), isUtc: true).add(const Duration(hours: 7)).hour, hasil = <LaporanTerbit>[];
      void tambah(String jenis, String ref, String tgl) {
        if (tgl.compareTo(t) > 0 || (tgl == t && jam < 10) || tgl.compareTo(awal) < 0) return;
        final rg = L.periodeRange(jenis, ref);
        if (L.rentangHitung(rg).kosong) return;
        if (jenis == 'pekanan' && !const ['halaqah', 'kbm', 'mutabaah'].any((j) => L.hariAktifDalam(rg, j).isNotEmpty)) return;
        hasil.add((id: '$jenis:${rg.dari}', jenis: jenis, rg: rg, terbit: tgl, judul: 'Laporan ${jenisLabel[jenis]}', label: rg.label));
      }

      for (var w = L.weekStart(t), i = 0; i < 12; i++, w = L.addDays(w, -7)) {
        tambah('pekanan', w, L.addDays(w, 5));
      }
      for (var b = '${t.substring(0, 7)}-01', i = 0; i < 6; i++, b = L.geserPeriode('bulanan', b, -1)) {
        final akhir = L.periodeRange('bulanan', b).sampai;
        tambah('bulanan', b, int.parse(akhir.substring(8)) < 29 ? akhir : '${b.substring(0, 7)}-29');
      }
      for (final (a, m, s) in const [('ganjilMulai', 'ganjilMid', 'ganjilSelesai'), ('genapMulai', 'genapMid', 'genapSelesai')]) {
        if (ada(L.st(m))) tambah('mid', L.st(a), L.st(m));
        if (ada(L.st(s))) tambah('semester', L.st(a), L.st(s));
      }
      if (ada(L.st('genapSelesai'))) tambah('tahunan', L.st('ganjilMulai'), L.st('genapSelesai'));
      return urutStabil(hasil, (a, b) => b.terbit != a.terbit ? b.terbit.compareTo(a.terbit) : a.jenis.compareTo(b.jenis));
    });

const kelompokLaporan = {'yayasan': 'Garis besar pondok', 'tahfidz': 'Tahfidz', 'asrama': "Mutaba'ah asrama", 'kesantrian': 'Kesantrian', 'kbm': 'Kurikulum & mapel', 'kinerja': 'Kinerja ustadz'};

/// Layar rincian satu bagian: (layar, id halaqah atau asrama). Bagian yang membuka layar yang sama ditulis satu baris di Laporan.
typedef BukaLaporan = (String, Object?);
typedef BagianLaporan = ({String judul, String lingkup, String kelompok, BukaLaporan buka, Ev Function() hitung});

List<(String, String)> pasanganMapel([String? pondok]) {
  final l = {for (final j in L.jadwalSemua) ('${j['mapel']}', '${j['kelas']}')}.where((x) => pondok == null || pondokKelas(x.$2) == pondok).toList();
  return l..sort((a, b) => '${a.$2}${a.$1}'.compareTo('${b.$2}${b.$1}'));
}

List<Dok> _santriPondok(String p) => [for (final s in L.daftarSantri) if (L.pondokSantriDok(s) == p) s];
bool _punyaTugas(Dok g) => L.halaqahDari(g['id']) != null || L.asramaDari(g['id']) != null || L.ajar(g).isNotEmpty;

typedef BidangPondok = ({String kelompok, BukaLaporan buka, String judul, String lingkup, Ev Function(Rentang) hitung});

/// Lima bidang satu pondok (Laporan Mudir dan Rapat Evaluasi).
List<BidangPondok> bidangPondok(String p, {bool nilai = false, String lk = ''}) => [
      (kelompok: 'tahfidz', buka: ('tahfidz', null), judul: 'Tahfidz$lk', lingkup: 'Seluruh halaqah Pondok $p', hitung: (x) => evTahfidz(_santriPondok(p), x, halaqah: [for (final h in L.daftarHalaqah) if (L.pondokHalaqahDok(h) == p) h['id']])),
      (kelompok: 'kbm', buka: ('kbm', null), judul: 'KBM & nilai$lk', lingkup: 'Seluruh kelas Pondok $p', hitung: (x) => evMapel(pasanganMapel(p), x, nilai: nilai)),
      (kelompok: 'asrama', buka: ('asrama', null), judul: "Mutaba'ah$lk", lingkup: 'Seluruh asrama Pondok $p', hitung: (x) => evAsrama(_santriPondok(p), x, asrama: [for (final b in L.daftarAsrama) if (b['pondok'] == p) b])),
      (kelompok: 'kesantrian', buka: ('kesantrian', null), judul: 'Kesantrian$lk', lingkup: 'Seluruh santri Pondok $p', hitung: (x) => evKesantrian(_santriPondok(p), x)),
      (kelompok: 'kinerja', buka: ('ustadz', null), judul: 'Kinerja ustadz$lk', lingkup: 'Seluruh ustadz Pondok $p', hitung: (x) => evKinerja([for (final g in L.daftarStaf) if (g['id'] != 'admin' && pondokStaf(g).contains(p) && _punyaTugas(g)) g], x)),
    ];

/// Isi laporan untuk akun yang sedang masuk; tiap bagian dihitung saat diminta.
List<BagianLaporan> susunLaporan(String jenis, Rentang rg) {
  final a = Data.aktif!, r = a.peran, saya = L.saya, mp = L.mudirPondok(r, a.mudirPondok), hasil = <BagianLaporan>[], nilai = const ['mid', 'semester', 'tahunan'].contains(jenis);
  void ev(String kelompok, String judul, String lingkup, BukaLaporan buka, Ev Function(Rentang) f) => hasil.add((
        judul: judul,
        lingkup: lingkup,
        kelompok: kelompok,
        buka: buka,
        hitung: () => L.ingat('lap|${a.id}|$jenis|${rg.dari}|$judul', () => denganLalu(f, jenis, rg)
          ..judul = judul
          ..lingkup = lingkup
          ..kelompok = kelompok),
      ));
  if (r.contains('yayasan')) {
    for (final (i, j) in const ['Tahfidz', 'Kurikulum', 'Kesantrian', 'Ustadz & guru'].indexed) {
      hasil.add((judul: j, lingkup: 'Pondok 29 (kelas 7–8) dibanding Pondok 21 (kelas 9A–9B)', kelompok: 'yayasan', buka: ('yayasan', i), hitung: () => evYayasan(i, jenis, rg)));
    }
    if (r.every((x) => x == 'yayasan' || x == 'admin' || x == 'server')) return hasil;
  }
  for (final h in L.daftarHalaqah.where((h) => h['guru'] == a.id)) {
    ev('tahfidz', 'Halaqah ${'${h['nama']}'.replaceFirst(RegExp(r'^Halaqah\s*', caseSensitive: false), '')}', 'Halaqah yang Anda ampu', ('tahfidz', h['id']), (x) => evTahfidz(L.santriHalaqahId(h['id']), x, halaqah: [h['id']]));
  }
  for (final b in L.daftarAsrama.where((b) => b['musyrif'] == a.id)) {
    ev('asrama', "Mutaba'ah Asrama ${b['nama']}", 'Asrama binaan Anda', ('asrama', b['id']), (x) => evAsrama(L.santriAsrama(b['id']), x, asrama: [b]));
    ev('kesantrian', 'Izin & pelanggaran Asrama ${b['nama']}', 'Asrama binaan Anda', ('kesantrian', b['id']), (x) => evKesantrian(L.santriAsrama(b['id']), x));
  }
  if (a.ajar.isNotEmpty) ev('kbm', 'Kelas yang Anda ajar', a.ajar.map((x) => '${mapelNama(x.$1)} ${x.$2}').join(', '), ('mapel', null), (x) => evMapel(a.ajar, x, nilai: nilai));
  for (final p in mp ?? const <String>[]) {
    for (final x in bidangPondok(p, nilai: nilai, lk: mp!.length > 1 ? ' · Pondok $p' : '')) {
      ev(x.kelompok, x.judul, x.lingkup, x.buka, x.hitung);
    }
  }
  if (mp == null && r.contains('wadir_tahfidz')) {
    ev('tahfidz', 'Tahfidz seluruh halaqah', '${L.daftarHalaqah.length} halaqah', ('tahfidz', null), (x) => evTahfidz(L.daftarSantri, x, halaqah: [for (final h in L.daftarHalaqah) h['id']]));
    ev('kinerja', 'Kinerja guru halaqah', 'Absen halaqah per sesi', ('ustadz', null), (x) => evKinerja([for (final g in L.daftarStaf) if (L.halaqahDari(g['id']) != null) g], x));
  }
  if (mp == null && r.contains('wadir_kurikulum')) {
    ev('kbm', 'KBM & nilai seluruh kelas', 'Semua mapel dan kelas', ('kbm', null), (x) => evMapel(pasanganMapel(), x, nilai: nilai));
    ev('kinerja', 'Kinerja guru mapel', 'Absen & jurnal per pertemuan', ('ustadz', null), (x) => evKinerja([for (final g in L.daftarStaf) if (L.ajar(g).isNotEmpty || L.jadwalSemua.any((j) => j['guru'] == g['id'])) g], x));
  }
  if (mp == null && r.contains('wadir_kesantrian')) {
    final p = a.pondok, ss = p == null ? L.daftarSantri : _santriPondok(p), as = [for (final b in L.daftarAsrama) if (p == null || b['pondok'] == p) b], lk = p == null ? '' : ' Pondok $p';
    ev('asrama', "Mutaba'ah seluruh asrama$lk", '${as.length} asrama', ('asrama', null), (x) => evAsrama(ss, x, asrama: as));
    ev('kesantrian', 'Kesantrian$lk', '${ss.length} santri', ('kesantrian', null), (x) => evKesantrian(ss, x));
    ev('kinerja', 'Kinerja wali asrama$lk', "Mutaba'ah & ceklis musyrif", ('ustadz', null), (x) => evKinerja([for (final g in L.daftarStaf) if (as.any((b) => b['musyrif'] == g['id'])) g], x));
  }
  if (!r.any(const ['wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'mudir', 'yayasan'].contains) && _punyaTugas(saya)) ev('kinerja', 'Kinerja saya', 'Input yang menjadi tugas Anda', ('kinerja', null), (x) => evKinerja([saya], x));
  return hasil;
}

// ---------------- Yayasan: garis besar per pondok, tanpa nama ----------------
typedef _Angka = Map<String, num?>;
_Angka _tahfidz(String p, Rentang rg) => L.ingat('yy|t|$p|${rg.dari}|${rg.sampai}', () {
      final ss = _santriPondok(p), ev = evTahfidz(ss, rg, halaqah: [for (final h in L.daftarHalaqah) if (L.pondokHalaqahDok(h) == p) h['id']]), baru = [for (final s in ss) L.hafalanDalam(s['id'], rg)], c = [for (final s in ss) L.capaianJuz(s)];
      return {'hadir': ev.angkaDari('kh'), 'absenGuru': ev.angkaDari('ag'), 'hafalanBaru': baru.fold<int>(0, (n, x) => n + x.baris) / 300, 'capaian': rata([for (final x in c) x.pct]), 'tercapai': c.where((x) => x.tercapai).length, 'tasmi': baru.fold<int>(0, (n, x) => n + x.tasmi.length), 'santri': ss.length};
    });
_Angka _kurikulum(String p, Rentang rg) => L.ingat('yy|k|$p|${rg.dari}|${rg.sampai}', () {
      final ev = evMapel(pasanganMapel(p), rg), r = L.rentangHitung(rg), g = {for (final s in L.daftarStaf) if (pondokStaf(s).contains(p)) s['id']};
      return {'kbm': ev.angkaDari('tl'), 'jurnal': ev.angkaDari('ju'), 'hadir': ev.angkaDari('kh'), 'izin': L.all('izinGuru').where((i) => g.contains(i['guru']) && L.dalam(i['tanggal'], r)).length};
    });
_Angka _kesantrian(String p, Rentang rg) => L.ingat('yy|s|$p|${rg.dari}|${rg.sampai}', () {
      final ss = _santriPondok(p), ev = evKesantrian(ss, rg, rinciBap: false), m = [for (final s in ss) L.mutPersen(s, rg)], ids = {for (final s in ss) s['id']};
      return {'ibadah': rata([for (final x in m) x.ibadah]), 'adab': rata([for (final x in m) x.adab]), 'izin': ev.angkaDari('iz'), 'telat': ev.angkaDari('tl'), 'pel': ev.angkaDari('pl'), 'luar': L.izinAktif().where((i) => ids.contains(i['santri'])).length};
    });
_Angka _sdm(String p, Rentang rg) => {'absen': _tahfidz(p, rg)['absenGuru'], 'total': L.daftarStaf.where((s) => s['id'] != 'admin' && pondokStaf(s).contains(p)).length};

/// Evaluasi menu Yayasan ke-[i] (0 Tahfidz, 1 Kurikulum, 2 Kesantrian, 3 Ustadz & guru).
Ev evYayasan(int i, String jenis, Rentang rg) => L.ingat('yyev|$i|$jenis|${rg.dari}', () => _yayasan(i, const ['Tahfidz', 'Kurikulum', 'Kesantrian', 'Ustadz & guru'][i], jenis, rg));

Ev _yayasan(int i, String judul, String jenis, Rentang rg) {
  final rl = rgSebelum(jenis, rg), lb = laluLabel[jenis] ?? 'periode lalu', f = [_tahfidz, _kurikulum, _kesantrian, _sdm][i];
  final a = f('29', rg), b = f('21', rg), al = rl == null ? null : f('29', rl), bl = rl == null ? null : f('21', rl);
  String p(num? v) => v == null ? '—' : '$v%';
  String n(num? v) => '${v ?? 0}';
  String d(num? v) => v == null ? '—' : fmtAngka(v);
  BandingEv br(String t, String k, [String Function(num?)? g, bool rendah = false]) => BandingEv(t, a[k], b[k], al?[k], bl?[k], g ?? p, rendahBaik: rendah);
  final (baris, nm) = switch (i) {
    0 => ([br('Kehadiran halaqah', 'hadir'), br('Hafalan baru (juz)', 'hafalanBaru', d), br('Rata-rata capaian target semester', 'capaian'), br("Lulus tasmi' (juz)", 'tasmi', n)], 'Kehadiran halaqah'),
    1 => ([br('KBM terlaksana', 'kbm'), br('Jurnal terisi', 'jurnal'), br('Kehadiran kelas', 'hadir'), br('Izin guru', 'izin', n, true)], 'Keterlaksanaan KBM'),
    2 => ([br("Ibadah (mutaba'ah)", 'ibadah'), br("Adab (mutaba'ah)", 'adab'), br('Izin keluar', 'izin', n, true), br('Terlambat kembali', 'telat', n, true), br('Pelanggaran', 'pel', n, true)], 'Ibadah'),
    _ => ([br('Absen halaqah oleh guru', 'absen'), br('Jumlah ustadz', 'total', n)], 'Absen halaqah oleh guru'),
  };
  final ev = Ev('yy_$i', judul)
    ..lingkup = 'Pondok 29 (kelas 7–8) dibanding Pondok 21 (kelas 9A–9B)'
    ..kelompok = 'yayasan'
    ..banding = baris
    ..laluLabel = lb
    ..kol = const ['Aspek', 'Pondok 29', 'Pondok 21']
    ..baris = [for (final x in baris) [x.t, x.f(x.v29), x.f(x.v21)]]
    ..catatan = 'Garis besar per pondok tanpa nama santri atau ustadz.';
  final x = baris.first, k = ev.kesimpulan;
  if (x.v29 != null && x.v21 != null && x.v29 != x.v21) {
    final p29 = x.rendahBaik ? x.v29! < x.v21! : x.v29! > x.v21!;
    k.add('$nm lebih baik di Pondok ${p29 ? '29' : '21'} (${x.f(p29 ? x.v29 : x.v21)} dibanding ${x.f(p29 ? x.v21 : x.v29)}).');
  }
  for (final (pd, v, l) in [('29', x.v29, x.lalu29), ('21', x.v21, x.lalu21)]) {
    if (v != null && l != null && v != l) k.add('${x.t} Pondok $pd ${v > l ? 'naik' : 'turun'} dari ${x.f(l)} $lb.');
  }
  switch (i) {
    case 0:
      k
        ..add('Hafalan baru: Pondok 29 ${d(a['hafalanBaru'])} juz, Pondok 21 ${d(b['hafalanBaru'])} juz.')
        ..add('Santri yang sudah mencapai target semester: Pondok 29 ${a['tercapai']} dari ${a['santri']}, Pondok 21 ${b['tercapai']} dari ${b['santri']}.');
    case 1:
      k.add('Kehadiran kelas: Pondok 29 ${p(a['hadir'])}, Pondok 21 ${p(b['hadir'])}.');
    case 2:
      k
        ..add('Pelanggaran: Pondok 29 ${n(a['pel'])}, Pondok 21 ${n(b['pel'])}.')
        ..add('Saat ini di luar pondok: Pondok 29 ${a['luar']} santri, Pondok 21 ${b['luar']} santri.');
  }
  return ev;
}
