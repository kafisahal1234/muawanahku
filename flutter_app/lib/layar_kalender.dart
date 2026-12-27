// Kalender Akademik: hari aktif, semester, tanggal Hijriah, jam pengingat, libur pondok, dan libur nasional
// (Kalender, EditLibur, TanggalHijriah, JamPengingat di src/s_rekap.js).
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'waktu.dart';

const _namaHari = <(int, String)>[(1, 'Sen'), (2, 'Sel'), (3, 'Rab'), (4, 'Kam'), (5, 'Jum'), (6, 'Sab')];
const _sesi = ['Shubuh', 'Dhuha', 'Malam'];
bool get bolehKalender => Data.aktif!.peran.any(const ['admin', 'mudir', 'wadir_kurikulum'].contains);

/// Libur pondok urut tanggal mulai (tanpa dokumen setelan).
List<Dok> daftarLibur() => [for (final e in L.kalender.entries) if (e.key != 'setelan') e.value]..sort((a, b) => '${a['mulai']}'.compareTo('${b['mulai']}'));

List<String> _teks(Object? v) => [for (final x in (v as List?) ?? const []) '$x'];

String teksLiburSebagian(Dok l) {
  final h = _teks(l['halaqah']), j = _teks(l['jam']);
  final b = [
    if (h.isNotEmpty) h.length == 3 ? 'semua halaqah' : 'halaqah ${h.join(' & ')}',
    if (j.isNotEmpty) j.length >= jamBawaan.length ? 'KBM mapel' : 'KBM ${j.map((x) => jamBawaan[x]?.$1 ?? x).join(' & ')}',
    if (l['mutabaah'] == true) "mutaba'ah & ceklis musyrif",
  ];
  return b.isEmpty ? 'Belum dipilih' : 'Libur ${b.join(', ')}';
}

int _jumlahHari(String a, String b) => L.hariAntara(a, b) + 1;

String _ketLibur(Dok l) {
  final hari = [for (final d in (l['hari'] as List?) ?? const []) _namaHari.where((x) => x.$1 == d).firstOrNull?.$2 ?? ''];
  final jenis = switch (l['jenis']) { 'kbm' => 'libur KBM saja', 'atur' => '${teksLiburSebagian(l)}${hari.isEmpty ? '' : ' (${hari.join(', ')})'}', _ => 'semua kegiatan libur' };
  return '${ada(l['pondok']) ? 'Pondok ${l['pondok']}' : 'Semua pondok'} · ${L.fmtTgl('${l['mulai']}', false)} – ${L.fmtTgl('${l['selesai']}', false)} · ${_jumlahHari('${l['mulai']}', '${l['selesai']}')} hari · $jenis';
}

class LayarKalender extends StatefulWidget {
  const LayarKalender({super.key});

  @override
  State<LayarKalender> createState() => _LayarKalenderState();
}

class _LayarKalenderState extends State<LayarKalender> {
  Map<String, String>? f; // tanggal semester yang sedang diubah
  Map<String, String>? jam; // jam pengingat yang sedang diubah
  late String th = L.today().substring(0, 4);

  static const _tgl = <(String, String)>[
    ('ganjilMulai', 'Ganjil mulai'), ('ganjilMid', 'Akhir mid ganjil'), ('ganjilSelesai', 'Ganjil selesai'),
    ('genapMulai', 'Genap mulai'), ('genapMid', 'Akhir mid genap'), ('genapSelesai', 'Genap selesai'), ('mulaiPakai', 'Mulai pakai aplikasi'),
  ];

  Dok get _st => L.kalender['setelan'] ?? const {};
  String _jamH(String s) => '${(_st['jamHalaqah'] as Map?)?[s] ?? setelanBawaan[s]}';
  String get _mut => '${_st['jamMutabaah'] ?? setelanBawaan['jamMutabaah']}';
  String get _tunda => '${_st['kbmTunda'] ?? 15}';

  Future<void> _simpanSemester() async {
    final lama = L.st('ganjilMulai').substring(0, 4);
    // pindah tahun pelajaran sebelum arsip disimpan: diingatkan sekali
    if (f!['ganjilMulai']!.substring(0, 4) != lama && (_st['arsip'] as Map?)?[lama] == null) {
      if (!await tanya(context, 'Arsip belum disimpan', 'Setelah tanggalnya diganti, ringkasan tahun ${L.tp} tidak bisa disusun lagi. Admin menyimpannya di Data Master, Tutup Tahun.', 'Tetap ganti') || !mounted) return;
    }
    if (await simpan(context, () => Simpan.tulis('kalender', 'setelan', {...f!}, gabung: true, ket: 'Ubah tanggal semester', catatBaru: true), 'Kalender akademik disimpan') && mounted) setState(() => f = null);
  }

  Future<void> _simpanJam() async {
    String rapi(String v) => v.trim().replaceFirst(':', '.');
    final sah = RegExp(r'^([01]?\d|2[0-3])\.[0-5]\d$');
    if ([..._sesi, 'mut'].any((k) => !sah.hasMatch(rapi(jam![k]!)))) return pesan(context, 'Tulis jam dengan format 05.15');
    final isi = {
      'jamHalaqah': {for (final s in _sesi) s: rapi(jam![s]!)},
      'jamMutabaah': rapi(jam!['mut']!),
      'kbmTunda': (int.tryParse(jam!['tunda']!) ?? 0).clamp(0, 60),
    };
    if (await simpan(context, () => Simpan.tulis('kalender', 'setelan', isi, gabung: true, ket: 'Ubah jam pengingat', catatBaru: true), 'Jam pengingat disimpan') && mounted) setState(() => jam = null);
  }

  Future<void> _geser(int y, int m, int n) async {
    final a = awalBulanHijri(y, m);
    if (a == null) return;
    final baru = n == 0 ? a.dasar : L.addDays(a.tgl, n);
    if (L.hariAntara(a.dasar, baru).abs() > 2) return pesan(context, 'Koreksi paling banyak 2 hari dari tabel.');
    await simpan(context, () => Simpan.tulis('kalender', 'setelan', {'hijriAwal': {'$y-$m': baru == a.dasar ? Simpan.hapusKolom : baru}}, gabung: true, ket: 'Awal ${bulanHijriah[m - 1]} $y H: ${L.fmtTgl(baru)}', catatBaru: true), 'Tanggal Hijriah diperbarui di semua akun');
  }

  Future<void> _abaikan(String tgl) async {
    final ab = _teks(_st['abaikan']);
    await simpan(context, () => Simpan.tulis('kalender', 'setelan', {'abaikan': ab.contains(tgl) ? [for (final x in ab) if (x != tgl) x] : [...ab, tgl]}, gabung: true), ab.contains(tgl) ? 'Ditandai libur' : 'Ditandai tetap masuk');
  }

  Widget _tombolUbah(VoidCallback f, String kunci, [String teks = 'Ubah']) => TextButton(key: Key(kunci), onPressed: f, child: Text(teks));

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kalender Akademik',
        bantuan: 'kalender',
        sub: () => 'Tahun pelajaran ${L.tp}',
        kol: const ['kalender'],
        isi: (context) {
          final bisa = bolehKalender, bisaJam = bisa || Data.aktif!.peran.contains('wadir_tahfidz');
          final t = L.today(), hari = DateTime.parse('${t}T00:00:00Z'), h = hijriah(hari), lb = daftarLibur(), ab = _teks(_st['abaikan']);
          return [
            const Kartu(judul: 'Hari aktif', anak: [
              BarisNilai('KBM mapel', 'Senin – Jumat'),
              BarisNilai('Halaqah', 'Senin – Sabtu (Sabtu Shubuh, khusus manzil)'),
              BarisNilai("Mutaba'ah", 'Senin – Jumat'),
              BarisNilai('Tidak dihitung', 'Ahad, libur nasional, libur pondok'),
            ]),
            Kartu(
              judul: 'Semester & mulai pakai',
              kanan: bisa && f == null ? _tombolUbah(() => setState(() => f = {for (final (k, _) in _tgl) k: L.st(k)}), 'ubah-semester') : null,
              anak: f == null
                  ? [
                      BarisNilai('Semester ganjil', '${L.fmtTgl(L.st('ganjilMulai'), false)} – ${L.fmtTgl(L.st('ganjilSelesai'), false)}'),
                      BarisNilai('Mid ganjil sampai', L.fmtTgl(L.st('ganjilMid'), false)),
                      BarisNilai('Semester genap', '${L.fmtTgl(L.st('genapMulai'), false)} – ${L.fmtTgl(L.st('genapSelesai'), false)}'),
                      BarisNilai('Mid genap sampai', L.fmtTgl(L.st('genapMid'), false)),
                      BarisNilai('Mulai pakai aplikasi', L.fmtTgl(L.st('mulaiPakai'), false)),
                    ]
                  : [
                      for (final (k, label) in _tgl) IsianTanggal(label: label, nilai: f![k]!, ubah: (v) => setState(() => f![k] = v)),
                      const Catatan('Rekap hanya menghitung hari sejak aplikasi mulai dipakai, supaya hari sebelum ada aplikasi tidak dihitung 0.'),
                      TombolUtama(teks: 'Simpan', ketuk: _simpanSemester),
                      const SizedBox(height: 8),
                      TombolUtama(teks: 'Batal', garis: true, ikon: null, ketuk: () async => setState(() => f = null)),
                    ],
            ),
            if (h != null)
              Kartu(judul: 'Tanggal Hijriah', anak: [
                Text(fmtMasehi(hari), style: const TextStyle(fontSize: 14, color: Warna.redup)),
                Text(fmtHijriah(hari), style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Warna.hijau)),
                for (final (y, m, label) in [(h.y, h.m, 'Bulan ini'), h.m == 12 ? (h.y + 1, 1, 'Bulan depan') : (h.y, h.m + 1, 'Bulan depan')])
                  if (awalBulanHijri(y, m) case final a?) ...[
                    const Divider(height: 22),
                    Text('$label · 1 ${bulanHijriah[m - 1]} $y H jatuh pada', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                    Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [Text(L.fmtTgl(a.tgl), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)), if (a.koreksi) const Pil('dikoreksi', nada: 'gold')]),
                    if (bisa)
                      Wrap(spacing: 8, children: [
                        OutlinedButton(onPressed: () => _geser(y, m, -1), child: const Text('Mundur 1 hari')),
                        if (a.koreksi) OutlinedButton(onPressed: () => _geser(y, m, 0), child: const Text('Sesuai tabel')),
                        OutlinedButton(onPressed: () => _geser(y, m, 1), child: const Text('Maju 1 hari')),
                      ]),
                  ],
                const SizedBox(height: 8),
                const Text('Dihitung dengan kalender Ummul Qura dan berganti tengah malam WIB, sama di semua akun. Bila keputusan sidang isbat Kemenag berbeda, geser awal bulannya di sini.', style: TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
              ]),
            Kartu(
              judul: 'Jam pengingat notifikasi',
              kanan: bisaJam && jam == null ? _tombolUbah(() => setState(() => jam = {for (final s in _sesi) s: _jamH(s), 'mut': _mut, 'tunda': _tunda}), 'ubah-jam') : null,
              anak: jam == null
                  ? [
                      BarisNilai('Halaqah Shubuh · Dhuha · Malam', _sesi.map(_jamH).join(' · ')),
                      BarisNilai('KBM (bila belum diabsen)', '$_tunda menit setelah jam masuk'),
                      BarisNilai("Mutaba'ah", _mut),
                      const SizedBox(height: 6),
                      const Text('Notifikasi dikirim ke HP ustadz yang mengaktifkan notifikasi, hanya bila input belum diisi.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
                    ]
                  : [
                      for (final s in _sesi) IsianTeks(key: Key('jam-$s'), label: 'Halaqah $s', nilai: jam![s]!, contoh: '05.15', ubah: (v) => jam![s] = v),
                      IsianTeks(key: const Key('jam-mut'), label: "Mutaba'ah", nilai: jam!['mut']!, contoh: '20.30', ubah: (v) => jam!['mut'] = v),
                      IsianTeks(key: const Key('jam-tunda'), label: 'KBM: pengingat absen setelah jam masuk (menit)', nilai: jam!['tunda']!, angka: true, ubah: (v) => jam!['tunda'] = v),
                      TombolUtama(teks: 'Simpan', ketuk: _simpanJam),
                      const SizedBox(height: 8),
                      TombolUtama(teks: 'Batal', garis: true, ikon: null, ketuk: () async => setState(() => jam = null)),
                    ],
            ),
            Kartu(
              judul: 'Libur & jadwal khusus',
              kanan: bisa ? _tombolUbah(() => lembarLibur(context, null), 'tambah-libur', 'Tambah') : null,
              anak: lb.isEmpty
                  ? const [Keadaan('Belum ada libur pondok. Tambahkan libur panjang (misal libur semester) agar tidak masuk rekap.', ikon: Icons.event_busy_outlined)]
                  : [for (final l in lb) BarisDaftar(key: Key('libur-${l['id']}'), judul: '${l['nama']}', ket: _ketLibur(l), ikon: Icons.event_outlined, ketuk: bisa ? () => lembarLibur(context, l) : null)],
            ),
            Kartu(judul: 'Libur nasional & cuti bersama', anak: [
              PilihPil<String>(isi: const [('2026', '2026'), ('2027', '2027')], nilai: th, pilih: (v) => setState(() => th = v)),
              const SizedBox(height: 6),
              const Text('Sesuai SKB 3 Menteri. Pada tanggal ini KBM dan halaqah tidak dihitung. Jika pondok tetap berkegiatan, ketuk untuk menandai "tetap masuk".', style: TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
              for (final e in liburNasional.entries)
                if (e.key.startsWith(th))
                  BarisDaftar(key: Key('nas-${e.key}'), judul: e.value, ket: L.fmtTgl(e.key), kanan: Pil(ab.contains(e.key) ? 'Tetap masuk' : 'Libur', nada: ab.contains(e.key) ? 'green' : 'red'), ketuk: bisa ? () => _abaikan(e.key) : null),
            ]),
          ];
        },
      );
}

/// Pil yang bisa dipilih lebih dari satu; urutan hasil mengikuti urutan pilihan.
class PilihBanyak<T> extends StatelessWidget {
  const PilihBanyak({super.key, required this.isi, required this.nilai, required this.ubah});
  final List<(T, String)> isi;
  final List<T> nilai;
  final void Function(List<T>) ubah;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Wrap(spacing: 8, children: [
          for (final (v, t) in isi)
            FilterChip(
              key: Key('banyak-$v'),
              label: Text(t),
              selected: nilai.contains(v),
              onSelected: (_) => ubah([for (final (x, _) in isi) if (x == v ? !nilai.contains(v) : nilai.contains(x)) x]),
              selectedColor: Warna.hijauMuda,
              checkmarkColor: Warna.hijau,
              backgroundColor: Colors.white,
              side: BorderSide(color: nilai.contains(v) ? Warna.hijau : Warna.rel),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
        ]),
      );
}

Widget judulIsian(String t, [String? ket]) => Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text.rich(TextSpan(text: t, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700), children: [if (ket != null) TextSpan(text: '\n$ket', style: const TextStyle(fontWeight: FontWeight.w400, fontSize: 12.5, color: Warna.redup))])),
    );

/// Tambah atau ubah satu libur pondok.
Future<void> lembarLibur(BuildContext layar, Dok? e) {
  final f = <String, dynamic>{'nama': '', 'mulai': L.today(), 'selesai': L.today(), 'jenis': 'atur', 'pondok': '', 'hari': <int>[], 'halaqah': <String>[], 'jam': <String>[], 'mutabaah': false};
  if (e != null) {
    f.addAll({
      'nama': '${e['nama']}', 'mulai': '${e['mulai']}', 'selesai': '${e['selesai']}', 'jenis': '${e['jenis'] ?? 'pondok'}', 'pondok': '${e['pondok'] ?? ''}',
      'hari': [for (final x in (e['hari'] as List?) ?? const []) (x as num).toInt()], 'halaqah': _teks(e['halaqah']), 'jam': _teks(e['jam']), 'mutabaah': e['mutabaah'] == true,
    });
  }
  return lembar<void>(layar, e == null ? 'Tambah libur' : 'Ubah libur', (c, set) {
    void u(String k, Object v) => set(() => f[k] = v);
    final atur = f['jenis'] == 'atur', urut = '${f['selesai']}'.compareTo('${f['mulai']}') >= 0, hari = f['hari'] as List<int>;
    final kena = urut ? [for (var t = '${f['mulai']}'; t.compareTo('${f['selesai']}') <= 0; t = L.addDays(t, 1)) if (!atur || hari.isEmpty || hari.contains(L.hariDari(t))) t].length : 0;
    final isiAtur = (f['halaqah'] as List).isNotEmpty || (f['jam'] as List).isNotEmpty || f['mutabaah'] == true;
    final ok = '${f['nama']}'.trim().isNotEmpty && urut && (!atur || isiAtur);
    final w = L.weekStart(L.today()), lewat = L.today().compareTo(L.addDays(w, 4)) > 0, pekan = lewat ? L.addDays(w, 7) : w;
    void rentang(String a, String b) => set(() => f..['mulai'] = a..['selesai'] = b);
    return [
      judulIsian('Berlaku untuk'),
      DeretPilih<String>(isi: const [('', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: '${f['pondok']}', pilih: (v) => u('pondok', v)),
      const SizedBox(height: 14),
      judulIsian('Jenis libur'),
      DeretPilih<String>(isi: const [('atur', 'Sebagian'), ('kbm', 'KBM saja'), ('pondok', 'Semua libur')], nilai: '${f['jenis']}', pilih: (v) => u('jenis', v)),
      const SizedBox(height: 8),
      Catatan(atur ? 'Pilih kegiatan yang libur, misalnya saat UAS: Halaqah Dhuha libur, KBM jam 1 diganti ujian.' : f['jenis'] == 'kbm' ? 'Semua jam KBM mapel libur; halaqah & asrama tetap berjalan.' : "Semua kegiatan libur (santri pulang): halaqah, KBM, mutaba'ah."),
      IsianTeks(key: const Key('libur-nama'), label: 'Nama / keterangan', nilai: '${f['nama']}', contoh: atur ? 'Misal: UAS Ganjil' : 'Misal: Libur akhir semester ganjil', ubah: (v) => u('nama', v)),
      Wrap(spacing: 8, children: [
        ActionChip(label: const Text('Hari ini'), onPressed: () => rentang(L.today(), L.today())),
        ActionChip(label: const Text('Besok'), onPressed: () => rentang(L.addDays(L.today(), 1), L.addDays(L.today(), 1))),
        ActionChip(label: Text('Senin–Jumat ${lewat ? 'depan' : 'ini'}'), onPressed: () => rentang(pekan, L.addDays(pekan, 4))),
      ]),
      const SizedBox(height: 8),
      IsianTanggal(label: 'Mulai', nilai: '${f['mulai']}', ubah: (v) => u('mulai', v)),
      IsianTanggal(label: 'Selesai', nilai: '${f['selesai']}', ubah: (v) => u('selesai', v)),
      if (atur) ...[
        judulIsian('Berlaku pada hari', 'Kosongkan = setiap hari dalam rentang tanggal'),
        PilihBanyak<int>(isi: _namaHari, nilai: hari, ubah: (v) => u('hari', v)),
        judulIsian('Halaqah yang libur'),
        PilihBanyak<String>(isi: [for (final s in _sesi) (s, s)], nilai: f['halaqah'] as List<String>, ubah: (v) => u('halaqah', v)),
        judulIsian('KBM mapel yang libur'),
        PilihBanyak<String>(isi: [for (final j in jamBawaan.entries) (j.key, '${j.value.$1} · ${L.teksJam(j.key)}')], nilai: f['jam'] as List<String>, ubah: (v) => u('jam', v)),
        SwitchListTile(contentPadding: EdgeInsets.zero, title: const Text("Mutaba'ah & ceklis musyrif libur", style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)), subtitle: const Text('Tidak diisi dan tidak dihitung di rekap'), value: f['mutabaah'] == true, onChanged: (v) => u('mutabaah', v)),
        Text('${teksLiburSebagian(f)}${kena > 0 ? ' · $kena hari' : ''}', style: const TextStyle(fontWeight: FontWeight.w600, color: Warna.hijau)),
        const SizedBox(height: 8),
      ],
      Catatan(!urut ? 'Tanggal selesai harus sama atau setelah tanggal mulai.' : atur ? 'Kegiatan yang libur tidak muncul di absen, tidak dihitung di rekap, dan tidak dikirim pengingat.' : "$kena hari tidak dihitung di rekap ${f['jenis'] == 'kbm' ? 'KBM' : "halaqah, mutaba'ah, dan KBM"}."),
      TombolUtama(
        teks: 'Simpan & beri tahu',
        ketuk: !ok
            ? null
            : () async {
                final p = '${f['pondok']}', nama = '${f['nama']}'.trim();
                final d = <String, dynamic>{
                  'nama': nama, 'mulai': f['mulai'], 'selesai': f['selesai'], 'jenis': f['jenis'], 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch,
                  if (p.isNotEmpty) 'pondok': p,
                  if (atur) ...{'hari': hari, 'halaqah': f['halaqah'], 'jam': f['jam'], 'mutabaah': f['mutabaah']},
                };
                if (await simpan(layar, () => Simpan.tulis('kalender', e == null ? idBaru('lb') : '${e['id']}', d, ket: 'Libur pondok: $nama', catatBaru: true), e == null ? 'Libur disimpan. Pemberitahuan dikirim ke HP ustadz & wali${p.isEmpty ? '' : ' Pondok $p'}.' : 'Libur diperbarui. Rekap otomatis menyesuaikan.') && c.mounted) Navigator.pop(c);
              },
      ),
      if (e != null) ...[
        const SizedBox(height: 8),
        TombolUtama(
          teks: 'Hapus libur',
          ikon: Icons.delete_outline,
          garis: true,
          merah: true,
          ketuk: () async {
            if (!await tanya(c, 'Hapus libur ini?', 'Hari-hari ini akan kembali dihitung sebagai hari aktif di rekap.', 'Hapus') || !layar.mounted) return;
            if (await simpan(layar, () => Simpan.hapus('kalender', '${e['id']}', ket: 'Libur pondok: ${e['nama']}'), 'Libur dihapus') && c.mounted) Navigator.pop(c);
          },
        ),
      ],
    ];
  });
}
