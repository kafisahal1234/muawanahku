// Saran & survei wali, sisi pimpinan: Admin dan Mudir (src/saran.js). Hasil survei tidak pernah menampilkan nama.

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_wali.dart' show statusSaran, surveiAktif;
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unduh.dart';

bool get bolehSaran => !Data.aktif!.wali && L.peranSaya.any(const ['admin', 'mudir'].contains);

/// Mudir satu pondok hanya melihat saran dan jawaban dari pondoknya.
List<String> _pondokKu() => (L.peranSaya.contains('admin') ? null : L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok)) ?? const ['29', '21'];
bool _dalam(Object? sid) {
  final s = L.santri(sid);
  return s == null || _pondokKu().contains(L.pondokSantriDok(s));
}

int _ts(Dok d) => (angka(d['ts']) ?? 0).toInt();
List<Dok> saranMasuk() => bolehSaran ? ([for (final x in L.all('saran')) if (_dalam(x['santri'])) x]..sort((a, b) => _ts(b).compareTo(_ts(a)))) : const [];
int _kini() => DateTime.now().millisecondsSinceEpoch;
Map<String, dynamic> _tanpaId(Dok d) => {for (final e in d.entries) if (e.key != 'id') e.key: e.value};
String _dari(Dok x, [bool kelas = false]) => switch (L.santri(x['santri'])) { final s? => 'Wali ${s['nama']}${kelas ? ', Kelas ${s['kelas']}' : ''}', _ => 'Wali santri' };

class LayarSaranPimpinan extends StatefulWidget {
  const LayarSaranPimpinan({super.key, this.tab = 'saran'});
  final String tab;

  @override
  State<LayarSaranPimpinan> createState() => _LayarSaranPimpinanState();
}

class _LayarSaranPimpinanState extends State<LayarSaranPimpinan> {
  late String tab = widget.tab;
  String f = 'buka';

  Future<void> _lihat(Dok x) async {
    // dibuka = sudah dibaca; gagal menandai tidak menghalangi membaca
    if (x['status'] == 'baru') Simpan.tulis('saran', '${x['id']}', {'status': 'dibaca'}, gabung: true).catchError((Object _) {});
    await buka<void>(context, LayarBacaSaran(id: '${x['id']}'));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Saran & survei wali',
        bantuan: 'saranWali',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit', 'saran', 'survei'],
        bawah: () {
          final n = saranMasuk().where((x) => x['status'] == 'baru').length;
          return DeretPilih<String>(diKepala: true, isi: [('saran', 'Saran${n > 0 ? ' ($n baru)' : ''}'), ('survei', 'Survei')], nilai: tab, pilih: (v) => setState(() => tab = v));
        },
        isi: (context) {
          if (!bolehSaran) return const [Keadaan('Hanya untuk Mudir dan Admin.', ikon: Icons.lock_outline)];
          if (tab == 'saran') {
            final l = [for (final x in saranMasuk()) if ((x['status'] == 'selesai') == (f == 'selesai')) x];
            return [
              DeretPilih<String>(isi: const [('buka', 'Perlu dibaca'), ('selesai', 'Selesai')], nilai: f, pilih: (v) => setState(() => f = v)),
              const SizedBox(height: 12),
              if (l.isEmpty)
                Keadaan(f == 'buka' ? 'Tidak ada saran yang menunggu.' : 'Belum ada saran yang selesai.', ikon: Icons.chat_outlined)
              else
                Kartu(anak: [
                  for (final x in l)
                    BarisDaftar(
                      key: Key('saran-${x['id']}'),
                      judul: '${x['kat']}',
                      ket: '${'${x['teks']}'.length > 110 ? '${'${x['teks']}'.substring(0, 110)}…' : x['teks']}\n${_dari(x)}, ${L.fmtTgl(L.tglWib(x['ts']))}',
                      kanan: x['status'] == 'baru' ? const Pil('Baru', nada: 'blue') : null,
                      ketuk: () => _lihat(x),
                    ),
                ]),
            ];
          }
          final sv = [for (final v in L.all('survei')) if (!ada(v['pondok']) || _pondokKu().contains(v['pondok'])) v]..sort((a, b) => _ts(b).compareTo(_ts(a)));
          return [
            TombolUtama(key: const Key('buat-survei'), teks: 'Buat survei', ikon: Icons.add, ketuk: () => buka<void>(context, const LayarBuatSurvei())),
            const SizedBox(height: 12),
            if (sv.isEmpty)
              const Keadaan('Belum ada survei. Buat pertanyaan singkat, wali mengisinya dari Beranda.', ikon: Icons.assignment_outlined)
            else
              Kartu(anak: [
                for (final v in sv)
                  BarisDaftar(
                    judul: '${v['judul']}',
                    ket: '${(v['soal'] as List?)?.length ?? 0} pertanyaan, ${ada(v['pondok']) ? 'Pondok ${v['pondok']}' : 'semua wali'}',
                    kanan: Pil(surveiAktif(v) ? 'Berjalan' : 'Ditutup', nada: surveiAktif(v) ? 'green' : 'muted'),
                    ketuk: () => buka<void>(context, LayarSurveiHasil(id: '${v['id']}')),
                  ),
              ]),
          ];
        },
      );
}

class LayarBacaSaran extends StatefulWidget {
  const LayarBacaSaran({super.key, required this.id});
  final String id;

  @override
  State<LayarBacaSaran> createState() => _LayarBacaSaranState();
}

class _LayarBacaSaranState extends State<LayarBacaSaran> {
  String? balas;

  Future<void> _ubah(Map<String, dynamic> d, String teks) async {
    if (await simpan(context, () => Simpan.tulis('saran', widget.id, d, gabung: true), teks) && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Saran wali',
        kol: const ['santriEdit', 'staffEdit', 'saran'],
        isi: (context) {
          final x = L.get('saran', widget.id);
          if (!bolehSaran || x == null || !_dalam(x['santri'])) return const [Keadaan('Saran ini sudah tidak ada.', ikon: Icons.chat_outlined)];
          final lama = x['balas'] is Map ? '${(x['balas'] as Map)['teks'] ?? ''}' : '', st = statusSaran[x['status']] ?? statusSaran['baru']!;
          return [
            Kartu(judul: '${x['kat']}', kanan: Pil(x['status'] == 'baru' ? 'Baru' : st.$1, nada: st.$2), anak: [
              Text('${_dari(x, true)}, ${L.fmtTgl(L.tglWib(x['ts']))}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              const SizedBox(height: 8),
              Text('${x['teks']}', style: const TextStyle(fontSize: 15.5, height: 1.55)),
            ]),
            Kartu(anak: [
              IsianTeks(key: const Key('balas-saran'), label: 'Tanggapan untuk wali (boleh kosong)', nilai: balas ?? lama, baris: 4, maks: 500, contoh: 'Satu tanggapan singkat', ubah: (v) => balas = v),
              TombolUtama(
                key: const Key('kirim-balas'),
                teks: lama.isEmpty ? 'Kirim tanggapan' : 'Perbarui tanggapan',
                ikon: Icons.send_outlined,
                ketuk: () async {
                  final t = (balas ?? lama).trim();
                  if (t.isEmpty) return pesan(context, 'Tulis tanggapannya dulu.');
                  await _ubah({'status': 'selesai', 'balas': {'oleh': Data.aktif!.id, 'teks': t, 'ts': _kini()}}, 'Tanggapan terkirim ke wali');
                },
              ),
            ]),
            if (x['status'] != 'selesai')
              TombolUtama(teks: 'Tandai selesai', garis: true, ketuk: () => _ubah({'status': 'selesai'}, 'Ditandai selesai'))
            else
              TombolUtama(teks: 'Buka lagi', ikon: Icons.undo, garis: true, ketuk: () => _ubah({'status': 'dibaca'}, 'Dibuka lagi')),
            const SizedBox(height: 10),
            TombolUtama(
              teks: 'Hapus',
              ikon: Icons.delete_outline,
              garis: true,
              merah: true,
              ketuk: () async {
                if (!await tanya(context, 'Hapus saran ini?', 'Saran dan tanggapannya hilang untuk semua, termasuk wali.', 'Hapus') || !context.mounted) return;
                if (await simpan(context, () => Simpan.hapus('saran', widget.id, ket: 'Saran wali'), 'Saran dihapus') && context.mounted) Navigator.pop(context);
              },
            ),
          ];
        },
      );
}

class _Soal {
  _Soal(this.teks, this.jenis);
  final kunci = UniqueKey();
  String teks, jenis, pilihan = '';
}

class LayarBuatSurvei extends StatefulWidget {
  const LayarBuatSurvei({super.key});

  @override
  State<LayarBuatSurvei> createState() => _LayarBuatSurveiState();
}

class _LayarBuatSurveiState extends State<LayarBuatSurvei> {
  String judul = '', ket = '', sampai = L.addDays(L.today(), 14);
  late String pondok = _pondokKu().length == 1 ? _pondokKu().first : '';
  final soal = [_Soal('Bagaimana pelayanan pondok menurut Ayah/Bunda?', 'bintang'), _Soal('Apa yang perlu kami perbaiki?', 'isian')];

  Future<void> _kirim() async {
    final q = [
      for (final s in soal)
        if (s.teks.trim().isNotEmpty) {'t': s.teks.trim(), 'j': s.jenis, if (s.jenis == 'pilih') 'o': [for (final o in s.pilihan.split('\n')) if (o.trim().isNotEmpty) o.trim()].take(8).toList()},
    ];
    if (judul.trim().isEmpty) return pesan(context, 'Judul survei belum diisi.');
    if (q.isEmpty) return pesan(context, 'Tulis minimal satu pertanyaan.');
    if (q.any((x) => x['j'] == 'pilih' && (x['o'] as List).length < 2)) return pesan(context, 'Pertanyaan pilihan perlu minimal 2 pilihan.');
    final d = {'judul': judul.trim(), 'ket': ket.trim(), 'pondok': pondok, 'sampai': sampai, 'soal': q, 'oleh': Data.aktif!.id, 'ts': _kini()};
    if (await simpan(context, () => Simpan.tulis('survei', idBaru('sv'), d), 'Survei tampil di Beranda wali') && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Buat survei',
        bantuan: 'saranWali',
        kol: const ['survei'],
        aksi: () => TombolUtama(key: const Key('kirim-survei'), teks: 'Kirim ke wali', ikon: Icons.send_outlined, ketuk: _kirim),
        isi: (context) => !bolehSaran
            ? const [Keadaan('Hanya untuk Mudir dan Admin.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  IsianTeks(key: const Key('judul-survei'), label: 'Judul', nilai: judul, maks: 80, contoh: 'Misal: Kepuasan wali semester ganjil', ubah: (v) => judul = v),
                  IsianTeks(label: 'Pengantar (boleh kosong)', nilai: ket, baris: 3, maks: 300, ubah: (v) => ket = v),
                  if (_pondokKu().length > 1) ...[
                    const Text('Untuk wali', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 6),
                    DeretPilih<String>(isi: const [('', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: pondok, pilih: (v) => setState(() => pondok = v)),
                    const SizedBox(height: 14),
                  ],
                  IsianTanggal(label: 'Dibuka sampai', nilai: sampai, dari: L.today(), ubah: (v) => setState(() => sampai = v)),
                ]),
                for (final (i, s) in soal.indexed)
                  Kartu(
                    key: s.kunci,
                    judul: 'Pertanyaan ${i + 1}',
                    kanan: soal.length > 1 ? IconButton(tooltip: 'Hapus pertanyaan ${i + 1}', onPressed: () => setState(() => soal.removeAt(i)), icon: const Icon(Icons.close, size: 20)) : null,
                    anak: [
                      IsianTeks(label: 'Tulis pertanyaannya', nilai: s.teks, baris: 2, maks: 200, ubah: (v) => s.teks = v),
                      DeretPilih<String>(isi: const [('bintang', 'Bintang'), ('pilih', 'Pilihan'), ('isian', 'Isian')], nilai: s.jenis, pilih: (v) => setState(() => s.jenis = v)),
                      if (s.jenis == 'pilih') ...[
                        const SizedBox(height: 14),
                        IsianTeks(label: 'Pilihan jawaban, satu per baris', nilai: s.pilihan, baris: 3, contoh: 'Sudah baik\nPerlu diperbaiki', ubah: (v) => s.pilihan = v),
                      ],
                    ],
                  ),
                if (soal.length < 10) TombolUtama(teks: 'Tambah pertanyaan', ikon: Icons.add, garis: true, ketuk: () async => setState(() => soal.add(_Soal('', 'bintang')))),
              ],
      );
}

class LayarSurveiHasil extends StatelessWidget {
  const LayarSurveiHasil({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'surveiHasil', judul: 'Hasil survei',
        sub: () => '${L.get('survei', id)?['judul'] ?? ''}',
        kol: const ['santriEdit', 'asramaEdit', 'survei', 'surveiJawab'],
        isi: (context) {
          final v = L.get('survei', id);
          if (!bolehSaran || v == null) return const [Keadaan('Survei tidak ditemukan.')];
          final jw = [for (final x in L.all('surveiJawab')) if (x['survei'] == id && _dalam(x['santri'])) x], jalan = surveiAktif(v);
          final sasaran = L.daftarSantri.where((s) => (!ada(v['pondok']) || L.pondokSantriDok(s) == v['pondok']) && _pondokKu().contains(L.pondokSantriDok(s))).length;
          List<Object> nilai(int i) => [
                for (final x in jw)
                  if (x['j'] case final List l when i < l.length && l[i] != null && l[i] != '') l[i] as Object,
              ];
          Widget batang(String t, int c, int n) => Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [Expanded(child: Text(t, style: const TextStyle(fontSize: 13.5))), Text('$c', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))]),
                  const SizedBox(height: 4),
                  Batang(c * 100 / n),
                ]),
              );
          return [
            Kartu(anak: [
              DeretAngka([
                ('Sudah mengisi', '${jw.length}', 'dari $sasaran wali', null),
                (jalan ? 'Dibuka sampai' : 'Status', jalan ? (ada(v['sampai']) ? L.fmtShort('${v['sampai']}') : 'Tanpa batas') : 'Ditutup', null, null),
              ]),
            ]),
            for (final (i, q) in ((v['soal'] as List?) ?? const []).indexed)
              if (q is Map)
                Kartu(anak: [
                  Text('${i + 1}. ${q['t']}', style: const TextStyle(fontSize: 15.5, height: 1.45, fontWeight: FontWeight.w600)),
                  if (nilai(i) case final n) ...[
                    if (n.isEmpty) const Catatan('Belum ada jawaban.') else
                    if (q['j'] == 'isian')
                      for (final t in n.take(60)) Container(width: double.infinity, margin: const EdgeInsets.only(top: 8), padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(12)), child: Text('$t', style: const TextStyle(fontSize: 14, height: 1.5)))
                    else ...[
                      if (q['j'] == 'bintang') Padding(padding: const EdgeInsets.only(top: 6), child: Text('${fmtAngka(n.fold<num>(0, (a, b) => a + (angka(b) ?? 0)) / n.length)} dari 5', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Warna.hijau))),
                      for (final o in q['j'] == 'bintang' ? const [5, 4, 3, 2, 1] : (q['o'] as List? ?? const [])) batang(q['j'] == 'bintang' ? '$o bintang' : '$o', n.where((x) => x == o).length, n.length),
                    ],
                  ],
                ]),
            TombolUtama(
              teks: jalan ? 'Tutup survei' : 'Buka lagi 7 hari',
              ikon: jalan ? Icons.lock_outline : Icons.lock_open,
              garis: true,
              ketuk: () async => simpan(context, () => Simpan.tulis('survei', id, {..._tanpaId(v), 'tutup': jalan, if (!jalan) 'sampai': L.addDays(L.today(), 7)}), jalan ? 'Survei ditutup' : 'Survei dibuka lagi 7 hari'),
            ),
            const SizedBox(height: 10),
            TombolUtama(
              teks: 'Hapus',
              ikon: Icons.delete_outline,
              garis: true,
              merah: true,
              ketuk: () async {
                if (!await tanya(context, 'Hapus survei?', 'Pertanyaan dan semua jawabannya dihapus.', 'Hapus') || !context.mounted) return;
                final ok = await simpan(context, () async {
                  for (final x in jw) {
                    await Simpan.buang('surveiJawab', '${x['id']}');
                  }
                  await Simpan.hapus('survei', id, ket: 'Survei ${v['judul']}');
                }, 'Survei dihapus');
                if (ok && context.mounted) Navigator.pop(context);
              },
            ),
            const SizedBox(height: 8),
            if (jw.isNotEmpty)
              TombolUtama(
                key: const Key('survei-excel'),
                garis: true,
                teks: 'Unduh jawaban (Excel)',
                ikon: Icons.download_outlined,
                ketuk: () => unduhExcel(context, 'Survei ${v['judul']}', () {
                  final soal = [for (final q in (v['soal'] as List?) ?? const []) if (q is Map) '${q['t']}'];
                  return [
                    BagianTabel('Jawaban', ['No', 'Tanggal', ...soal], [
                      for (final (n, x) in jw.indexed) [n + 1, L.tglWib(x['ts']), for (var i = 0; i < soal.length; i++) if (x['j'] case final List l when i < l.length) l[i] else '']
                    ])
                  ];
                }),
              ),
          ];
        },
      );
}
