// Unduh data ke Excel untuk Admin, Mudir, dan Wadir (UnduhData di src/excel.js). Tidak pernah memuat kata sandi atau kode masuk wali.

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_profil.dart' show biodata;
import 'layar_situs.dart' show bolehLihatJejak, namaBidangJejak;
import 'material.dart';
import 'panel.dart';
import 'riwayat.dart' show bacaBeda, namaPelaku;
import 'beranda.dart' show pondokSantri;
import 'tahfidz.dart' show posLabel;
import 'unduh.dart';

typedef LingkupUnduh = ({bool semua, bool admin, List<String> ps, List<String> pb, bool tahfidz, bool mapel, bool santun});

/// Admin: data santri, ustadz, alumni, dan riwayat. Lembar hafalan, nilai, dan kesantrian menurut peran Mudir atau Wadir.
LingkupUnduh? lingkupUnduh() {
  final a = Data.aktif;
  if (a == null || a.wali) return null;
  final r = a.peran, mp = L.mudirPondok(r, a.mudirPondok), admin = r.contains('admin'), mudir = r.contains('mudir');
  final t = r.contains('wadir_tahfidz'), k = r.contains('wadir_kurikulum'), s = r.contains('wadir_kesantrian');
  if (!admin && !mudir && !t && !k && !s) return null;
  final pb = mudir && mp != null && mp.isNotEmpty ? mp : s && !mudir && !t && !k && a.pondok != null ? [a.pondok!] : const ['29', '21'];
  return (semua: admin || mudir, admin: admin, ps: admin ? const ['29', '21'] : pb, pb: pb, tahfidz: mudir || t, mapel: mudir || k, santun: mudir || s);
}

bool bolehUnduhData() => lingkupUnduh() != null;

List<Dok> _santri(List<String> p) => [for (final s in L.daftarSantri) if (p.contains(pondokSantri(s))) s]
  ..sort((a, b) => '${a['kelas']}'.compareTo('${b['kelas']}') != 0 ? '${a['kelas']}'.compareTo('${b['kelas']}') : '${a['nama']}'.compareTo('${b['nama']}'));
const _k3 = ['NIS', 'Nama', 'Kelas'];
List<Object?> _id3(Dok s) => [s['nis'], s['nama'], s['kelas']];
String _nmMapel(String m) => mapelBawaan[m] ?? m;
String _p(num? v) => v == null ? '' : '$v%';

List<BagianTabel> lembarAlumni() => [
      BagianTabel('Alumni', const ['Nama', 'NIS', 'Tahun lulus', 'Kelas terakhir', 'Hafalan saat lulus', 'Studi / kegiatan', 'Domisili', 'No. WhatsApp', 'Catatan'], [
        for (final a in [...L.all('alumni')]..sort((a, b) => '${b['lulus']}'.compareTo('${a['lulus']}') != 0 ? '${b['lulus']}'.compareTo('${a['lulus']}') : '${a['nama']}'.compareTo('${b['nama']}')))
          [a['nama'], a['nis'], a['lulus'], a['kelas'], a['hafalan'], a['lanjut'], a['kota'], a['hp'], a['catatan']]
      ])
    ];

const _jenis = {'ziyadah': 'Ziyadah', 'murojaah': 'Murojaah', 'manzil': 'Manzil', 'tasmi': "Tasmi'", 'lewatiTasmi': "Tasmi' dilewati"};

typedef DataUnduh = ({String kunci, IconData ikon, String judul, String ket, bool berkala, List<BagianTabel> Function(LingkupUnduh k, Rentang rg, List<Dok> log) isi});

List<DataUnduh> daftarUnduh(LingkupUnduh k) => [
      (
        kunci: 'santri', ikon: Icons.group_outlined, judul: 'Data santri', ket: 'Identitas, kelas, asrama, halaqah, orang tua', berkala: false, //
        isi: (k, _, __) => [
              BagianTabel('Santri', ['Nama', 'Kelas', 'Pondok', 'Asrama', 'Halaqah', ...biodata.values], [
                for (final s in _santri(k.ps)) [s['nama'], s['kelas'], 'Pondok ${pondokSantri(s)}', L.asrama(s['asrama'])?['nama'], L.halaqah(s['halaqah'])?['nama'], for (final b in biodata.keys) s[b]]
              ])
            ],
      ),
      if (k.semua)
        (
          kunci: 'ustadz', ikon: Icons.person_outline, judul: 'Data ustadz', ket: 'Nama, jabatan, dan tugas', berkala: false, //
          isi: (_, __, ___) => [
                BagianTabel('Ustadz', const ['Nama', 'Jabatan', 'Wali asrama', 'Halaqah', 'Mengajar'], [
                  for (final s in L.daftarStaf)
                    [
                      s['nama'], L.peran(s).map((r) => L.namaPeran[r] ?? r).join(', '), L.asramaDari('${s['id']}')?['nama'], L.halaqahDari('${s['id']}')?['nama'], //
                      {for (final j in L.jadwalSemua) if (j['guru'] == s['id']) '${_nmMapel('${j['mapel']}')} ${j['kelas']}'}.join(', '),
                    ]
                ])
              ],
        ),
      if (k.tahfidz) ...[
        (
          kunci: 'hafalan', ikon: Icons.menu_book_outlined, judul: 'Hafalan & ujian tahfidz', ket: 'Total hafalan dan nilai ujian tiap santri', berkala: false, //
          isi: (k, _, __) => [
                BagianTabel('Hafalan', const [..._k3, 'Halaqah', 'Total hafalan', 'Jumlah juz', 'Posisi', "Tasmi' lulus (juz)"], [
                  for (final s in _santri(k.pb))
                    () {
                      final h = L.hafal(s);
                      return <Object?>[..._id3(s), L.halaqah(s['halaqah'])?['nama'], h.jumlah, (L.juzPosisi(h) * 100).round() / 100, h.khatam ? '' : posLabel(h.aktif, h.baris), [for (final j in h.selesai) if (!h.belumTasmi.contains(j)) j].join(', ')];
                    }()
                ]),
                for (final (j, t) in const [('mid', 'Ujian tengah semester'), ('smt', 'Ujian akhir semester')])
                  if ([
                    for (final s in _santri(k.pb))
                      if (L.get('nilaiTahfidz', L.idUjian(s['id']))?[j] case final Map v)
                        for (final (juz, items) in L.materiUjian(s, j))
                          for (final (x, lab) in items)
                            if (angka(v[x]) != null) <Object?>[..._id3(s), juz >= 29 ? 'Juz $juz: $lab' : lab, angka(v[x])]
                  ] case final rows when rows.isNotEmpty)
                    BagianTabel(t, const [..._k3, 'Materi', 'Nilai'], rows),
              ],
        ),
        (
          kunci: 'setoran', ikon: Icons.fact_check_outlined, judul: 'Setoran hafalan', ket: "Ziyadah, murojaah, manzil, dan tasmi'", berkala: true, //
          isi: (k, rg, _) {
            final punya = {for (final s in _santri(k.pb)) '${s['id']}': s};
            final l = [for (final r in L.all('setoran')) if (punya['${r['santri']}'] != null && '${r['tanggal']}'.compareTo(rg.dari) >= 0 && '${r['tanggal']}'.compareTo(rg.sampai) <= 0) r]
              ..sort((a, b) => '${a['tanggal']}'.compareTo('${b['tanggal']}') != 0 ? '${a['tanggal']}'.compareTo('${b['tanggal']}') : (angka(a['ts']) ?? 0).compareTo(angka(b['ts']) ?? 0));
            return [
              BagianTabel('Setoran', const ['Tanggal', 'Sesi', ..._k3, 'Jenis', 'Juz', 'Dari', 'Sampai', 'Jumlah', 'Kesalahan', 'Nilai', 'Lulus', 'Guru'], [
                for (final r in l)
                  () {
                    final z = r['jenis'] == 'ziyadah';
                    return <Object?>[
                      r['tanggal'], r['sesi'], ..._id3(punya['${r['santri']}']!), _jenis[r['jenis']] ?? r['jenis'], r['juz'], //
                      z ? 'baris ${r['sebelum'] ?? 0}' : r['halDari'] ?? r['dari'], z ? 'baris ${r['sesudah'] ?? 0}' : r['halSampai'] ?? r['sampai'], //
                      z ? '${(angka(r['sesudah']) ?? 0) - (angka(r['sebelum']) ?? 0)} baris' : '', r['salah'], r['nilai'], r['lulus'] == null ? '' : r['lulus'] == true ? 'Ya' : 'Belum', L.staf(r['guru'])?['nama'],
                    ];
                  }()
              ])
            ];
          },
        ),
      ],
      if (k.tahfidz || k.mapel)
        (
          kunci: 'hadir', ikon: Icons.event_available_outlined, judul: 'Kehadiran santri', ket: 'Persentase halaqah dan kelas', berkala: true, //
          isi: (k, rg, _) => [
                BagianTabel('Kehadiran', const [..._k3, 'Halaqah: hadir', 'Terlambat', 'Sakit', 'Izin', 'Alpa', 'Kehadiran halaqah', 'Kehadiran kelas'], [
                  for (final s in _santri(k.pb))
                    () {
                      final h = L.kehadiranHalaqah(s['id'], rg), c = L.kehadiranKelas(s['id'], null, rg);
                      return <Object?>[..._id3(s), h.h, h.t, h.s, h.i, h.a, _p(h.pct), _p(c.pct)];
                    }()
                ])
              ],
        ),
      if (k.mapel)
        (
          kunci: 'nilai', ikon: Icons.workspace_premium_outlined, judul: 'Nilai mapel', ket: 'Nilai akhir tiap mapel dan komponennya', berkala: false, //
          isi: (k, _, __) {
            final l = _santri(k.pb), kelas = {for (final s in l) '${s['kelas']}'};
            return [
              for (final c in kelas)
                if (L.mapelKelas(c) case final mp when mp.isNotEmpty)
                  BagianTabel('Kelas $c', [..._k3, for (final m in mp) _nmMapel(m)], [for (final s in l) if ('${s['kelas']}' == c) [..._id3(s), for (final m in mp) L.nilaiAkhir(s['id'], m)?.akhir]]),
              BagianTabel('Rincian', const [..._k3, 'Mapel', 'Projek', 'UTS', 'UAS', 'PAS', 'Kehadiran', 'Nilai akhir'], [
                for (final s in l)
                  for (final m in L.mapelKelas('${s['kelas']}'))
                    if (L.nilaiAkhir(s['id'], m) case final n?) [..._id3(s), _nmMapel(m), n.pj, n.uts, n.uas, n.pas, _p(n.hadir), n.akhir]
              ]),
            ];
          },
        ),
      if (k.santun) ...[
        (
          kunci: 'mutabaah', ikon: Icons.home_outlined, judul: "Mutaba'ah asrama", ket: 'Ibadah dan adab tiap santri', berkala: true, //
          isi: (k, rg, _) => [
                BagianTabel("Mutaba'ah", const [..._k3, 'Asrama', 'Hari dinilai', 'Hari diisi', 'Ibadah', 'Adab'], [
                  for (final s in _santri(k.pb))
                    () {
                      final m = L.mutPersen(s, rg);
                      return <Object?>[..._id3(s), L.asrama(s['asrama'])?['nama'], m.hari, m.isi, _p(m.ibadah), _p(m.adab)];
                    }()
                ])
              ],
        ),
        (
          kunci: 'izin', ikon: Icons.logout, judul: 'Izin & pelanggaran', ket: 'Surat izin dan catatan BAP', berkala: true, //
          isi: (k, rg, _) {
            final punya = {for (final s in _santri(k.pb)) '${s['id']}': s};
            bool dlm(String t) => t.compareTo(rg.dari) >= 0 && t.compareTo(rg.sampai) <= 0;
            String jam(Object? v) => ada(v) ? L.fmtDT(v) : '';
            final iz = [for (final i in L.all('izin')) if (punya['${i['santri']}'] != null && ada(i['keluar']) && dlm(L.tglWib(i['keluar']))) i]..sort((a, b) => '${a['keluar']}'.compareTo('${b['keluar']}'));
            final bp = [for (final b in L.all('bap')) if (punya['${b['santri']}'] != null && dlm('${b['tanggal']}')) b]..sort((a, b) => '${a['tanggal']}'.compareTo('${b['tanggal']}'));
            return [
              BagianTabel('Izin', const [..._k3, 'Jenis', 'Keluar', 'Rencana kembali', 'Kembali', 'Terlambat', 'Keperluan'], [
                for (final i in iz) [..._id3(punya['${i['santri']}']!), i['jenis'], jam(i['keluar']), jam(i['kembali']), jam(i['kembaliAktual']), i['telat'] == true ? 'Ya' : '', ada(i['keperluan']) ? i['keperluan'] : L.karenaSurat(i)]
              ]),
              BagianTabel('Pelanggaran', const ['Tanggal', ..._k3, 'Pelanggaran', 'Tingkat', 'Poin', 'Tindakan'], [
                for (final b in bp) [b['tanggal'], ..._id3(punya['${b['santri']}']!), b['pelanggaranNama'], b['tingkat'], b['poin'], if (b['tindakan'] case final List t) t.join(', ') else b['tindakan']]
              ]),
            ];
          },
        ),
      ],
      if (k.semua) (kunci: 'alumni', ikon: Icons.school_outlined, judul: 'Data alumni', ket: 'Angkatan, studi lanjut, domisili, kontak', berkala: false, isi: (_, __, ___) => lembarAlumni()),
      if (!Data.aktif!.akunSaja)
      (
        kunci: 'riwayat', ikon: Icons.assignment_outlined, judul: 'Riwayat perubahan data', ket: 'Siapa mengubah apa dan kapan', berkala: true, //
        isi: (k, rg, log) {
          final boleh = bolehLihatJejak(), kini = L.periodeRange('semester', L.today()), sampai = rg.dari == kini.dari && rg.sampai == kini.sampai && L.today().compareTo(kini.sampai) > 0 ? L.today() : rg.sampai;
          return [
            BagianTabel('Riwayat', const ['Waktu', 'Oleh', 'Perbuatan', 'Bidang', 'Data', 'Rincian'], [
              for (final x in log)
                if (ada(x['ts']) && boleh(x) && L.tglWib(x['ts']).compareTo(rg.dari) >= 0 && L.tglWib(x['ts']).compareTo(sampai) <= 0)
                  () {
                    final t = [
                      for (final b in (x['beda'] as List?) ?? const [])
                        if (b is Map)
                          () {
                            final y = bacaBeda(x, b);
                            return '${y.label}: ${y.dari} menjadi ${y.ke}';
                          }()
                    ].join('; ');
                    return <Object?>[L.fmtDT(x['ts']), namaPelaku(x['oleh']), x['aksi'], namaBidangJejak(x['col']), x['ket'], t.length > 3000 ? t.substring(0, 3000) : t];
                  }()
            ])
          ];
        },
      ),
    ];

class LayarUnduhData extends StatefulWidget {
  const LayarUnduhData({super.key});

  @override
  State<LayarUnduhData> createState() => _LayarUnduhDataState();
}

class _LayarUnduhDataState extends State<LayarUnduhData> {
  final p = Periode()..jenis = 'semester';
  String proses = '';

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  Future<void> _unduh(DataUnduh d, LingkupUnduh k, Rentang rg) async {
    if (proses.isNotEmpty) return;
    setState(() => proses = d.kunci);
    var log = const <Dok>[];
    try {
      if (d.kunci == 'riwayat') log = await Data.terbaru('log', 'ts', 2000);
    } catch (_) {
      if (mounted) pesan(context, 'Riwayat belum bisa dimuat. Periksa internet lalu coba lagi.');
      if (mounted) setState(() => proses = '');
      return;
    }
    if (!mounted) return;
    await unduhExcel(context, '${d.judul}${k.ps.length == 1 ? ' Pondok ${k.ps.first}' : ''}${d.berkala ? ' - ${rg.label}' : ''}', () {
      final l = d.isi(k, rg, log);
      if (l.every((b) => b.rows.isEmpty)) throw GagalUnduh('Belum ada data untuk diunduh.');
      return l;
    });
    if (mounted) setState(() => proses = '');
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: p,
        builder: (context, _) {
          final k = lingkupUnduh();
          return LayarData(
            judul: 'Unduh ke Excel',
            bantuan: 'unduhData',
            sub: () => k == null || k.ps.length > 1 ? 'Semua pondok' : 'Pondok ${k.ps.first}',
            kunciIsi: const Key('unduh-isi'),
            kol: [
              'santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', //
              if (k?.semua ?? false) 'alumni',
              if (k?.tahfidz ?? false) ...['setoran', 'dataAwal', 'nilaiTahfidz'],
              if (k != null && (k.tahfidz || k.mapel)) ...['absenHalaqah', 'absenKelas', 'izin'],
              if (k?.mapel ?? false) 'nilaiMapel',
              if (k?.santun ?? false) ...['mutabaah', 'mutLibur', 'izinGuru', 'izin', 'bap'],
            ].toSet().toList(),
            isi: (_) {
              if (k == null) return const [Keadaan('Hanya untuk Admin, Mudir, dan Wadir.', ikon: Icons.lock_outline)];
              final l = daftarUnduh(k);
              Widget baris(DataUnduh d) => BarisDaftar(
                    key: Key('unduh-${d.kunci}'),
                    ikon: d.ikon,
                    judul: d.judul,
                    ket: proses == d.kunci ? 'Menyiapkan file…' : d.ket,
                    kanan: proses == d.kunci ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.4)) : const Icon(Icons.download_outlined, size: 20),
                    ketuk: proses.isEmpty ? () => _unduh(d, k, p.rg) : null,
                  );
              return [
                Kartu(judul: 'Data saat ini', anak: [for (final d in l) if (!d.berkala) baris(d)]),
                PilihPeriode(p: p),
                Kartu(judul: 'Catatan per periode', anak: [for (final d in l) if (d.berkala) baris(d)]),
                const Petunjuk('File berisi data pribadi santri. Simpan di tempat aman dan jangan dibagikan ke grup umum. Kata sandi tidak ikut diunduh.'),
              ];
            },
          );
        },
      );
}
