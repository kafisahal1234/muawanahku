// Kinerja Ustadz: nilai bulanan dari 15 perilaku budaya kerja, seluruhnya dari input yang sudah ada
// (hitungan di src/kinerja.js, aturan di src/kinerja_data.js).
import 'data.dart';
import 'data_mapel.dart' show pondokKelas;
import 'evaluasi.dart';

const porosKinerja = [('Amanah', 'Niat & integritas kerja'), ('Kolaboratif', 'Kebersamaan & kepemimpinan'), ('Bertumbuh', 'Profesionalisme & perbaikan')];
const perilakuKinerja = <({String id, String nama, String ket, int poros})>[
  (id: 'ikhlas', nama: 'Ikhlas', ket: 'Meluruskan niat dan bekerja sebagai ibadah', poros: 0),
  (id: 'disiplin', nama: 'Disiplin', ket: 'Tepat waktu, konsisten, dan taat aturan', poros: 0),
  (id: 'sop', nama: 'Taat SOP', ket: 'Bekerja sesuai standar dan prosedur', poros: 0),
  (id: 'tuntas', nama: 'Tuntas', ket: 'Menyelesaikan tugas dan bertanggung jawab atas hasil', poros: 0),
  (id: 'dampak', nama: 'Berdampak', ket: 'Menghasilkan manfaat nyata bagi santri dan lembaga', poros: 0),
  (id: 'tim', nama: 'Kerja Tim', ket: 'Saling mendukung untuk mencapai tujuan bersama', poros: 1),
  (id: 'ukhuwah', nama: 'Ukhuwah', ket: 'Menjaga persaudaraan, lisan, dan kehormatan rekan', poros: 1),
  (id: 'empati', nama: 'Empati', ket: 'Peka, peduli, dan ringan tangan membantu', poros: 1),
  (id: 'komando', nama: 'Satu Komando', ket: 'Selaras dengan keputusan dan arah pimpinan', poros: 1),
  (id: 'belajar', nama: 'Semangat Belajar', ket: 'Aktif meningkatkan ilmu dan keterampilan', poros: 1),
  (id: 'masukan', nama: 'Terbuka Masukan', ket: 'Menerima kritik tanpa sikap defensif', poros: 2),
  (id: 'target', nama: 'Berorientasi Target', ket: 'Memiliki sasaran kerja yang jelas dan terukur', poros: 2),
  (id: 'monev', nama: 'Monev', ket: 'Memantau, mengukur, dan mengevaluasi pekerjaan', poros: 2),
  (id: 'solutif', nama: 'Solutif', ket: 'Tidak berhenti pada keluhan, tetapi mencari solusi', poros: 2),
  (id: 'perbaikan', nama: 'Perbaikan Berkelanjutan', ket: 'Menindaklanjuti evaluasi menjadi perubahan nyata', poros: 2),
];

bool _punya(Dok g, String r) => L.peran(g).contains(r);
int? _klip(num? v, [int a = 0, int b = 100]) => v?.clamp(a, b).toInt();
String bulanSebelum(String ym) => L.addDays('$ym-01', -1).substring(0, 7);
String namaBulanTahun(String ym) => '${L.namaBulan[int.parse(ym.substring(5)) - 1]} ${ym.substring(0, 4)}';

// ---------------- siapa melihat siapa ----------------
bool bisaMenilai(Dok p, Dok x) {
  if (p['id'] == x['id'] || _punya(x, 'yayasan')) return false;
  if (_punya(x, 'mudir')) return _punya(p, 'yayasan') || (_punya(p, 'mudir') && !ada(p['mudirPondok']) && ada(x['mudirPondok']));
  final ps = pondokStaf(x);
  if (_punya(p, 'mudir')) return !ada(p['mudirPondok']) || ps.isEmpty || ps.contains(p['mudirPondok']);
  if (_punya(p, 'admin')) return true;
  if (L.peran(x).any((r) => r.startsWith('wadir_'))) return false;
  if (_punya(p, 'wadir_tahfidz') && _punya(x, 'guru_tahfidz')) return true;
  if (_punya(p, 'wadir_kesantrian') && _punya(x, 'musyrif') && (!ada(p['pondok']) || L.asramaDari(x['id'])?['pondok'] == p['pondok'])) return true;
  return _punya(p, 'wadir_kurikulum') && _punya(x, 'guru_mapel');
}

List<Dok> stafDinilai() => [for (final g in L.daftarStaf) if (g['nonaktif'] != true && !_punya(g, 'yayasan') && !(L.peran(g).isNotEmpty && L.peran(g).every((r) => r == 'petugas_kesehatan'))) g];
bool lihatSemuaKinerja(Dok s) => _punya(s, 'yayasan') || _punya(s, 'admin') || (_punya(s, 'mudir') && !ada(s['mudirPondok']));
List<Dok> kinerjaTerlihat(Dok s) => lihatSemuaKinerja(s) ? stafDinilai() : [for (final x in stafDinilai()) if (bisaMenilai(s, x)) x];
List<Dok> apresiasiKe(Object? id) => [for (final a in L.all('kinerjaApresiasi')) if (a['ke'] == id) a]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0));

// ---------------- hitungan ----------------
typedef HasilKinerja = ({Dok g, String ym, int? total, int? dasar, int? lalu, List<int?> poros, Map<String, (int, String)?> hasil, int otomatis});

Map<String, (int?, int?)> _bidang(Dok g, Rentang rg) {
  final mp = L.mudirPondok(L.peran(g), g['mudirPondok']), pk = mp ?? (_punya(g, 'wadir_kesantrian') && ada(g['pondok']) ? ['${g['pondok']}'] : const ['29', '21']);
  final ss = [for (final s in L.daftarSantri) if (pk.contains(L.pondokSantriDok(s))) s], out = <String, (int?, int?)>{}, mudir = _punya(g, 'mudir');
  if (mudir || _punya(g, 'wadir_tahfidz')) {
    out['tahfidz'] = (
      rata([for (final h in L.daftarHalaqah) if (pk.contains(L.pondokHalaqahDok(h))) L.kinerjaHalaqah(h['id'], rg).pct]),
      rata([for (final s in ss) _klip(TahfidzSantri(s, rg).pctTarget)]),
    );
  }
  if (mudir || _punya(g, 'wadir_kesantrian')) {
    out['kesantrian'] = (
      rata([for (final s in ss) if (L.mutPersen(s, rg) case final m) rata([m.ibadah, m.adab])]),
      rata([for (final a in L.daftarAsrama) if (ada(a['musyrif']) && pk.contains(a['pondok'])) rekapKhidmah(a['musyrif'], rg).pct]),
    );
  }
  if (mudir || _punya(g, 'wadir_kurikulum')) {
    final ms = [for (final k in {for (final j in L.jadwalSemua) '${j['kelas']}'}) if (pk.contains(pondokKelas(k))) L.kinerjaMapel(null, rg, kelas: k)];
    final sesi = ms.fold(0, (n, m) => n + m.sesi);
    out['kurikulum'] = (persen(ms.fold(0, (n, m) => n + m.absen), sesi), persen(ms.fold(0, (n, m) => n + m.jurnal), sesi));
  }
  return out;
}

HasilKinerja? nilaiKinerjaStaf(Dok g, String ym, {bool tanpaTren = false}) => L.ingat('kinerja|${g['id']}|$ym|$tanpaTren', () => _hitung(g, ym, tanpaTren));

HasilKinerja? _hitung(Dok g, String ym, bool tanpaTren) {
  final rg = L.periodeRange('bulanan', '$ym-01');
  if (L.rentangHitung(rg).kosong) return null;
  final id = g['id'], ks = kinerjaStaf(g, rg), asr = L.asramaDari(id), hq = _punya(g, 'guru_tahfidz') ? L.halaqahDari(id) : null;
  int? tugas(String t) => ks.tugas.where((x) => x.t == t).firstOrNull?.v;
  int? awalan(String t) => rata([for (final x in ks.tugas) if (x.t.startsWith(t)) x.v]);
  final kh = _punya(g, 'musyrif') && asr != null ? rekapKhidmah(id, rg) : null;
  int? butir(List<String> l) => kh == null ? null : rata([for (final k in l) if (kh.butir[k] case (final n, final ok) when n > 0) ok / n * 100]);
  final bd = L.peran(g).any(const ['mudir', 'wadir_tahfidz', 'wadir_kesantrian', 'wadir_kurikulum'].contains) ? _bidang(g, rg) : const <String, (int?, int?)>{};
  final ts = hq == null ? const <TahfidzSantri>[] : [for (final s in L.santriHalaqahId(hq['id'])) TahfidzSantri(s, rg)];
  final ibadah = asr != null && _punya(g, 'musyrif') ? rata([for (final s in L.santriAsrama(asr['id'])) if (L.mutPersen(s, rg) case final m) rata([m.ibadah, m.adab])]) : null;
  final bDampak = rata([for (final x in bd.values) x.$1]), bTarget = rata([for (final x in bd.values) x.$2]), semuaTugas = rata([for (final t in ks.tugas) t.v]), jurnal = tugas('Jurnal mengajar');
  final ceklis = kh != null && kh.hari > 0 ? persen(kh.hariIsi, kh.hari) : null;
  final v = <String, (int?, String)>{
    if (kh != null) 'ikhlas': (butir(['amal', 'dzikir']), 'Ceklis musyrif · amal pribadi'),
    'disiplin': (rata([awalan('Absen '), tugas('KBM terlaksana'), butir(['bangun', 'hadir', 'takbir', 'rehat']), ceklis]), kh != null ? 'Ceklis musyrif · absen tepat hari' : 'Absen halaqah / kelas'),
    'sop': (kh != null ? butir(['aman', 'bersih1', 'bersih2', 'kamar', 'apel']) : semuaTugas, kh != null ? 'Ceklis musyrif · aman, piket, kamar' : 'Kelengkapan input'),
    'tuntas': (rata([awalan("Mutaba'ah "), butir(['catat']), jurnal]), 'Input aplikasi'),
    'dampak': (rata([ibadah, rata([for (final t in ts) t.x.kh.pct]), bDampak]), bDampak != null ? 'Capaian bidang' : 'Capaian santri'),
    if (kh != null) 'empati': (butir(['malam', 'simak']), 'Ceklis musyrif · sharing & menyimak santri'),
    if (kh != null) 'belajar': (butir(['literasi']), 'Ceklis musyrif · literasi'),
    'target': (rata([rata([for (final t in ts) _klip(t.pctTarget)]), bTarget]), bTarget != null ? 'Target bidang' : 'Target hafalan santri'),
    'monev': (bTarget != null ? rata([bDampak, bTarget]) : semuaTugas, bTarget != null ? 'Pemantauan bidang' : 'Kelengkapan input'),
  };
  final hasil = <String, (int, String)?>{
    for (final p in perilakuKinerja) if (p.id != 'perbaikan') p.id: v[p.id]?.$1 == null ? null : (_klip(v[p.id]!.$1)!, v[p.id]!.$2)
  };
  int? rt() => rata([for (final x in hasil.values) x?.$1]);
  final dasar = rt(), lalu = tanpaTren ? null : nilaiKinerjaStaf(g, bulanSebelum(ym), tanpaTren: true)?.dasar;
  hasil['perbaikan'] = lalu == null || dasar == null ? (85, 'Belum ada bulan lalu · Baik') : (_klip(85 + (dasar - lalu) * 3, 50, 100)!, 'Dibanding ${namaBulanTahun(bulanSebelum(ym))}');
  return (
    g: g,
    ym: ym,
    total: rt(),
    dasar: dasar,
    lalu: lalu,
    poros: [for (var i = 0; i < 3; i++) rata([for (final p in perilakuKinerja) if (p.poros == i) hasil[p.id]?.$1])],
    hasil: hasil,
    otomatis: hasil.values.whereType<(int, String)>().length,
  );
}

/// Dipasang sekali saat aplikasi mulai, supaya laporan bulanan memuat nilai kinerja.
void pasangKinerja() => nilaiKinerja = (g, ym) => nilaiKinerjaStaf(g, ym)?.total;
