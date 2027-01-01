// Hari Ini (pimpinan): keadaan pondok hari ini, yang perlu ditindak paling atas (src/hari_ini.js). Hanya membaca data.

import 'lembar_rincian.dart';
import 'asal_nilai.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart' show mapelNama;
import 'gaya.dart';
import 'kesantrian.dart' show ajuanIzin, aksesBap, panggilan;
import 'layar_kesantrian.dart' show LayarPengajuanIzin, LayarRekapIzin, LayarRekapPelanggaran;
import 'layar_kinerja.dart' show LayarKinerja;
import 'layar_kurikulum.dart' show LayarKurikulum, LayarRekapIzinGuru;
import 'layar_pantauan.dart' show LayarPantauan;
import 'layar_santri.dart' show LayarAlpa;
import 'layar_sehat.dart' show LayarCekSehat;
import 'layar_laporan.dart' show kolEvaluasi;
import 'material.dart';
import 'sehat.dart';
import 'tema.dart';

typedef KeadaanHari = ({bool perlu, String judul, String angka, String ket, Widget? tujuan, AsalNilai? asal});

/// Pondok yang dilihat akun pimpinan ini.
List<String> pondokPimpinan() {
  final a = Data.aktif!, r = a.peran;
  if (r.any(const ['wadir_tahfidz', 'wadir_kurikulum'].contains)) return const ['29', '21'];
  return {...?L.mudirPondok(r, a.mudirPondok), if (r.contains('wadir_kesantrian') && a.pondok != null) a.pondok!}.toList();
}

int _menit(Object? j) {
  final m = RegExp(r'(\d{1,2})[.:](\d{2})').firstMatch('${j ?? ''}');
  return m == null ? 9999 : int.parse(m[1]!) * 60 + int.parse(m[2]!);
}

String _sebut(Iterable<String> l, [int n = 3]) => '${l.take(n).join(', ')}${l.length > n ? ', dan ${l.length - n} lainnya' : ''}';

/// "Lengkap", "Jurnal belum", "Belum absen", atau "Izin" untuk satu jam pelajaran.
String statusJam(Dok j, String t) {
  final d = L.get('absenKelas', '${j['id']}_$t');
  if (d == null) return L.all('izinGuru').any((i) => i['guru'] == j['guru'] && i['tanggal'] == t) ? 'Izin' : 'Belum absen';
  return ada(d['materi']) ? 'Lengkap' : 'Jurnal belum';
}

List<KeadaanHari> keadaanHariIni(List<String> pd) {
  final tgl = L.today(), w = DateTime.fromMillisecondsSinceEpoch(L.kini(), isUtc: true).add(const Duration(hours: 7)), kini = w.hour * 60 + w.minute, out = <KeadaanHari>[];
  final jam = {...setelanBawaan, ...?(L.kalender['setelan']?['jamHalaqah'] as Map?)}, l = {for (final s in L.daftarSantri) if (pd.contains(L.pondokSantriDok(s))) s['id']: s};
  void tambah(bool perlu, String t, Object n, String s, [Widget? go, AsalNilai? asal]) => out.add((perlu: perlu, judul: t, angka: '$n', ket: s, tujuan: go, asal: asal));
  String nm(Object? id) => panggilan(l[id]!);
  // halaqah yang sesinya sudah mulai
  var wajib = 0, kosong = 0;
  final belum = <String, List<String>>{};
  for (final h in L.daftarHalaqah) {
    if (!pd.contains(L.pondokHalaqahDok(h)) && !L.santriHalaqahId(h['id']).any((s) => l.containsKey(s['id']))) continue;
    for (final se in L.sesiJalan(tgl, L.pondokHalaqahDok(h))) {
      if (_menit(jam[se]) > kini) continue;
      wajib++;
      if (L.get('absenHalaqah', '${h['id']}_${tgl}_$se') == null) {
        kosong++;
        (belum[L.pendek(h['guru'])] ??= []).add(se);
      }
    }
  }
  final hd = L.hadirHari(tgl, l.values);
  if (kosong > 0) tambah(true, 'Absen halaqah belum diisi', kosong, _sebut(belum.entries.map((e) => '${e.key} (${e.value.join(', ')})')), const LayarKinerja());
  if (hd.pct != null) tambah(false, 'Kehadiran halaqah', '${hd.pct}%', '${hd.h + hd.t} dari ${hd.tot} absen tercatat hadir, ${wajib - kosong} dari $wajib absen terisi', null, AsalNilai('halaqah', L.periodeRange('harian', tgl), list: [...l.values], hari: true));
  // kelas yang sudah mulai
  final jd = [for (final j in L.jadwalPada(tgl)) if (pd.contains(pondokKelas('${j['kelas']}')) && _menit(jamBawaan[j['jam']]?.$2) <= kini) j], kb = [for (final j in jd) if (statusJam(j, tgl) != 'Lengkap') j];
  if (kb.isNotEmpty) {
    tambah(true, 'Kelas belum lengkap', kb.length, _sebut(kb.map((j) => '${mapelNama('${j['mapel']}')} ${j['kelas']} (${statusJam(j, tgl).toLowerCase()})'), 2), LayarKurikulum(pantauSaja: !L.peranSaya.contains('wadir_kurikulum')));
  } else if (jd.isNotEmpty) {
    tambah(false, 'Kelas', jd.length, 'Semua absen dan jurnal lengkap');
  }
  // santri
  final iz = [for (final i in L.izinAktif()) if (l.containsKey(i['santri'])) i], telat = [for (final i in iz) if (L.terlambat(i)) i], tunggu = [for (final i in iz) if (L.belumDicatat(i)) i], biasa = [for (final i in iz) if (!L.lewatBatas(i)) i];
  if (telat.isNotEmpty) tambah(true, 'Belum kembali dari izin', telat.length, _sebut(telat.map((i) => nm(i['santri']))), const LayarRekapIzin());
  if (tunggu.isNotEmpty) tambah(true, 'Belum dicatat kembali', tunggu.length, _sebut(tunggu.map((i) => nm(i['santri']))), const LayarRekapIzin());
  if (!Data.aktif!.peran.every((r) => r == 'yayasan')) {
    final aj = [for (final a in ajuanIzin()) if (a['status'] == 'menunggu' && l.containsKey(a['santri'])) a];
    if (aj.isNotEmpty) tambah(true, 'Pengajuan izin wali menunggu', aj.length, _sebut(aj.map((a) => nm(a['santri']))), const LayarPengajuanIzin());
  }
  if (biasa.isNotEmpty) tambah(false, 'Sedang izin di luar', biasa.length, _sebut(biasa.map((i) => nm(i['santri']))), const LayarRekapIzin());
  final al = [for (final s in l.values) if (L.alpaBeruntun(s) case final a when a.n >= 2) (s: s, n: a.n)]..sort((a, b) => b.n != a.n ? b.n - a.n : '${a.s['nama']}'.compareTo('${b.s['nama']}'));
  if (al.isNotEmpty) tambah(true, 'Alpa berturut-turut', al.length, _sebut(al.map((x) => '${panggilan(x.s)} ${x.n} hari')), const LayarAlpa());
  if (bolehLihatSehat) {
    final b = bulanIni(), rs = rekapSehat([for (final s in santriSehat()) if (l.containsKey(s['id'])) s], b), merah = [for (final x in rs.ditandai) if (x.nada == 'merah') x], kuning = [for (final x in rs.ditandai) if (x.nada != 'merah') x];
    final total = rs.baris.length, sisa = L.hariAntara(tgl, akhirBulan(b));
    if (merah.isNotEmpty) tambah(true, 'Cek kesehatan: perlu diperiksa tenaga kesehatan', merah.length, _sebut(merah.map((x) => panggilan(x.s))), const LayarCekSehat(tab: 'rekap'));
    if (kuning.isNotEmpty) tambah(false, 'Cek kesehatan: perlu dicek ulang', kuning.length, _sebut(kuning.map((x) => panggilan(x.s))), const LayarCekSehat(tab: 'rekap'));
    if (total > 0 && rs.belum.isNotEmpty && sisa <= 5) {
      tambah(true, 'Cek kesehatan ${labelBulan(b)} belum lengkap', rs.belum.length, '${rs.dicek.length} dari $total santri sudah dicek, ${sisa > 0 ? '$sisa hari lagi' : 'hari terakhir'}', const LayarCekSehat());
    } else if (total > 0 && rs.dicek.isNotEmpty) {
      tambah(false, 'Cek kesehatan ${labelBulan(b)}', '${persen(rs.dicek.length, total)}%', '${rs.dicek.length} dari $total santri sudah dicek', const LayarCekSehat());
    }
  } else if (rekapSehatSaja) {
    final r = sehatBulan(pd, bulanIni());
    if (r.ada && r.merah > 0) tambah(true, 'Cek kesehatan: perlu diperiksa tenaga kesehatan', r.merah, 'Namanya ada di Wadir Kesantrian dan wali asrama', const LayarCekSehat());
  }
  if (aksesBap) {
    final bap = [for (final b in L.all('bap')) if (b['tanggal'] == tgl && l.containsKey(b['santri'])) b];
    if (bap.isNotEmpty) tambah(true, 'Pelanggaran hari ini', bap.length, _sebut(bap.map((b) => nm(b['santri']))), const LayarRekapPelanggaran());
  } else {
    final r = bapRentang(pd, tgl, tgl), n = r.ringan + r.sedang + r.berat;
    if (n > 0) tambah(true, 'Pelanggaran hari ini', n, 'Rinciannya di Wadir Kesantrian', const LayarPantauan());
  }
  // ustadz
  final ig = [for (final i in L.all('izinGuru')) if (i['tanggal'] == tgl) i], guruHari = {for (final j in L.jadwalPada(tgl)) j['guru']};
  bool tanpa(Dok i) => !ada(i['pengganti']) && (guruHari.contains(i['guru']) || (L.halaqahDari(i['guru']) != null && L.sesiJalan(tgl, L.halaqahDari(i['guru'])!['pondok'] as String?).isNotEmpty));
  final a = ig.where(tanpa), b = ig.where((i) => !tanpa(i));
  if (a.isNotEmpty) tambah(true, 'Ustadz izin tanpa pengganti', a.length, _sebut(a.map((i) => L.pendek(i['guru']))), const LayarRekapIzinGuru());
  if (b.isNotEmpty) tambah(false, 'Ustadz izin', b.length, _sebut(b.map((i) => '${L.pendek(i['guru'])}${ada(i['pengganti']) ? ' diganti ${L.pendek(i['pengganti'])}' : ''}')), const LayarRekapIzinGuru());
  // hafalan
  final st = [for (final x in L.all('setoran')) if (x['tanggal'] == tgl && l.containsKey(x['santri']) && x['lulus'] == true) x], z = st.where((x) => x['jenis'] == 'ziyadah'), ts = st.where((x) => x['jenis'] == 'tasmi');
  if (z.isNotEmpty) tambah(false, 'Setoran hafalan baru', {for (final x in z) x['santri']}.length, 'Santri, seluruhnya ${L.fmtHal(z.fold(0, (n, x) => n + L.barisBaruSetoran(x)) / 15)}');
  if (ts.isNotEmpty) tambah(false, "Lulus tasmi'", ts.length, _sebut(ts.map((x) => '${nm(x['santri'])} Juz ${x['juz']}')));
  // mutaba'ah setelah jamnya
  if (_menit(L.st('jamMutabaah')) <= kini) {
    final as = [for (final x in L.daftarAsrama) if (pd.contains(x['pondok']) && L.hariAktif(tgl, 'mutabaah', '${x['pondok']}')) x];
    final kr = [
      for (final x in as)
        if (L.santriAsrama(x['id']).where((s) => L.get('mutabaah', '${s['id']}_$tgl') == null && L.alasanTidakDinilai(s, tgl) == null).length case final n when n > 0) (x['nama'], n)
    ];
    if (kr.isNotEmpty) {
      tambah(true, "Mutaba'ah belum lengkap", kr.length, 'Asrama ${_sebut(kr.map((x) => '${x.$1} (${x.$2} santri)'), 2)}');
    } else if (as.isNotEmpty) {
      tambah(false, "Mutaba'ah", as.length, 'Semua asrama sudah mengisi');
    }
  }
  return out;
}

class LayarHariIni extends StatefulWidget {
  const LayarHariIni({super.key});

  @override
  State<LayarHariIni> createState() => _LayarHariIniState();
}

class _LayarHariIniState extends State<LayarHariIni> {
  String p = 'all';

  @override
  Widget build(BuildContext context) {
    final semua = pondokPimpinan();
    return LayarData(
      judul: 'Keadaan pondok hari ini',
      bantuan: 'hariIni',
      sub: () => '${L.fmtTgl(L.today())}, pukul ${L.fmtJam(L.kini())}',
      kol: [...kolEvaluasi(), 'izinAju', if (bolehLihatSehat) 'cekSehat'],
      kunciIsi: const Key('hari-ini-isi'),
      bawah: () => semua.length > 1 ? DeretPilih<String>(diKepala: true, isi: const [('all', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: p, pilih: (v) => setState(() => p = v)) : null,
      isi: (context) {
        final l = keadaanHariIni(p == 'all' ? semua : [p]), perlu = [for (final x in l) if (x.perlu) x], baik = [for (final x in l) if (!x.perlu) x];
        if (l.isEmpty) return const [Keadaan('Belum ada kegiatan yang tercatat hari ini.', ikon: Icons.calendar_today_outlined)];
        return [
          Kartu(judul: perlu.isEmpty ? 'Tidak ada yang perlu ditindak' : 'Perlu ditindak', anak: [
            if (perlu.isEmpty) const Text('Semua yang sudah waktunya diisi telah lengkap.', style: TextStyle(color: Warna.redup)),
            for (final x in perlu) _Baris(x),
          ]),
          if (baik.isNotEmpty) Kartu(judul: 'Keadaan pondok', anak: [for (final x in baik) _Baris(x)]),
        ];
      },
    );
  }
}

class _Baris extends StatelessWidget {
  const _Baris(this.x);
  final KeadaanHari x;

  @override
  Widget build(BuildContext context) {
    final (dasar, warna, _) = warnaNada(x.perlu ? 'red' : 'green');
    return InkWell(
      onTap: x.asal != null ? () => bukaRincian(context, x.asal!) : x.tujuan == null ? null : () => buka<void>(context, x.tujuan!),
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Container(
            constraints: const BoxConstraints(minWidth: 50, minHeight: 44),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            alignment: Alignment.center,
            decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(13)),
            child: Text(x.angka, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: warna)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(x.judul, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
              Text(x.ket, style: const TextStyle(fontSize: 12.5, height: 1.35, color: Warna.redup)),
            ]),
          ),
          if (x.tujuan != null || x.asal != null) const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
        ]),
      ),
    );
  }
}
