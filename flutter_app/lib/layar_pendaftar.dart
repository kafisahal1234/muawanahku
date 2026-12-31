// Pendaftar santri baru (web: src/psb_admin.js): isian, bukti transfer, dan alur Admin dari cek bayar sampai diterima.
// Data pribadi calon santri: hanya Admin dan Akun Server, tidak disimpan di HP, dan tidak dikirim ke AI dari aplikasi ini.
// Hasil baca bukti yang sudah dibuat di web (kolom baca) hanya ditampilkan.
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'infaq.dart' show rupiah;
import 'karya.dart' show kirimBerkas;
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show gambarSimpan, isiGambar;
import 'layar_pdf.dart' show LayarPdf;
import 'layar_profil.dart' show KotakCari;
import 'material.dart';
import 'peran.dart';
import 'poster_tamu.dart' show Psb;
import 'teks_utuh.dart';
import 'tema.dart';
import 'unduh.dart';

const statusPendaftar = {'baru': ('Perlu dicek', 'gold'), 'bayar': ('Sudah bayar', 'blue'), 'terima': ('Diterima', 'green'), 'batal': ('Tidak lanjut', 'red')};

/// Isian formulir (ISIAN di src/psb_data.js), urut seperti formulirnya.
const isianPendaftar = {
  'nama': 'Nama lengkap', 'panggilan': 'Nama panggilan', 'sekolah': 'Asal sekolah', 'tempat': 'Tempat lahir', 'lahir': 'Tanggal lahir', //
  'prov': 'Provinsi', 'kab': 'Kabupaten/kota', 'kec': 'Kecamatan', 'desa': 'Desa/kelurahan', 'alamat': 'Jalan, RT/RW, nomor rumah', //
  'ayah': 'Nama ayah kandung', 'kerjaAyah': 'Pekerjaan ayah', 'hpAyah': 'Nomor HP ayah', 'ibu': 'Nama ibu kandung', 'kerjaIbu': 'Pekerjaan ibu', 'hpIbu': 'Nomor HP ibu', //
  'rekomendasi': 'Yang merekomendasikan',
};
const berkasPendaftar = {'bukti': 'Bukti transfer'};

bool get bolehPendaftar => !(Data.aktif?.wali ?? true) && akunTinggi(L.peranSaya);
String nomorPendaftar(Dok x) => '${x['jenjang']}-${'${x['id']}'.padRight(5).substring(0, 5).trim().toUpperCase()}';
(String, String) _status(Dok x) => statusPendaftar[x['status']] ?? statusPendaftar['baru']!;
bool _ada(Dok x, String k) => x['berkas'] is List && (x['berkas'] as List).contains(k);

Map<String, dynamic> isiPendaftar(Dok x) {
  try {
    return switch (jsonDecode('${x['isi'] ?? '{}'}')) { final Map m => m.cast<String, dynamic>(), _ => const {} };
  } on FormatException {
    return const {};
  }
}

String _rapi(Object? s) => '${s ?? ''}'.toUpperCase().replaceAll(RegExp('[^A-Z0-9]'), '');

/// Hasil baca bukti dari web dicocokkan dengan biaya, rekening, tanggal, dan bukti pendaftar lain; null = belum dibaca.
List<(bool, String)>? cocokkanBukti(Dok x) {
  if (x['baca'] is! Map) return null;
  final b = x['baca'] as Map, ref = _rapi(b['ref']), kirim = L.tglWib(x['ts']), jml = angka(b['jml']) ?? 0, tgl = '${b['tgl'] ?? ''}';
  final dobel = ref.isNotEmpty && L.all('pendaftar').any((y) => y['id'] != x['id'] && y['baca'] is Map && _rapi((y['baca'] as Map)['ref']) == ref);
  final tuju = RegExp('HARTATI|SUYOKO').hasMatch(_rapi(b['terima'])) || _rapi(b['rek']) == Psb.rekening, sah = b['sah'] == true;
  return [
    (sah, sah ? 'Transfer berhasil' : 'Bukan bukti transfer yang berhasil'),
    (jml == Psb.biaya, jml > 0 ? 'Jumlah ${rupiah(jml)}' : 'Jumlah tidak terbaca'),
    (tuju, ada(b['terima']) || ada(b['rek']) ? 'Tujuan ${[b['terima'], b['rek']].where(ada).join(', ')}' : 'Penerima tidak terbaca'),
    (tgl.isNotEmpty && tgl.compareTo(L.addDays(kirim, -30)) >= 0 && tgl.compareTo(L.addDays(kirim, 1)) <= 0, tgl.isEmpty ? 'Tanggal tidak terbaca' : 'Tanggal ${L.fmtTgl(tgl)}'),
    (!dobel, dobel ? 'Nomor transaksi ${b['ref']} sudah dipakai pendaftar lain' : ref.isEmpty ? 'Nomor transaksi tidak tertulis' : 'Nomor transaksi ${b['ref']}'),
  ];
}

Widget? _tandaBukti(Dok x) => x['status'] != 'baru'
    ? null
    : !_ada(x, 'bukti')
        ? const Pil('Belum ada bukti', nada: 'red')
        : switch (cocokkanBukti(x)) { null => const Pil('Ada bukti', nada: 'blue'), final c when c.every((y) => y.$1) => const Pil('Bukti cocok'), _ => const Pil('Bukti berbeda', nada: 'red') };

/// Pesan WhatsApp untuk orang tua; tetap dikirim Admin sendiri dari WhatsApp.
String pesanPendaftar(Dok x, String jenis) {
  final siapa = '${x['nama']} (${nomorPendaftar(x)})', ke = "${x['jenjang']} Kampung Qur'an Al-Muawanah";
  const buka = "Assalamu'alaikum, Bapak/Ibu.", tutup = 'Jazakumullahu khairan.';
  return switch (jenis) {
    'bayar' => '$buka Biaya pendaftaran $siapa ke $ke sebesar ${rupiah(Psb.biaya)} sudah kami terima. Kabar berikutnya kami sampaikan lewat WhatsApp ini. $tutup',
    'belum' => '$buka Formulir pendaftaran $siapa ke $ke sudah masuk, tetapi transfer ${rupiah(Psb.biaya)} belum kami temukan di rekening ${Psb.bank} ${Psb.rekening} atas nama ${Psb.atasNama}. Mohon kirimkan bukti transfernya di sini. $tutup',
    'terima' => '$buka Alhamdulillah, $siapa diterima sebagai santri baru $ke tahun ajaran ${Psb.tahun}. Langkah berikutnya kami kabarkan lewat WhatsApp ini. $tutup',
    _ => '$buka Kami dari panitia pendaftaran $ke, mengenai pendaftaran $siapa.',
  };
}

class LayarPendaftar extends StatefulWidget {
  const LayarPendaftar({super.key});

  @override
  State<LayarPendaftar> createState() => _LayarPendaftarState();
}

class _LayarPendaftarState extends State<LayarPendaftar> {
  String j = 'semua', k = '', q = '';
  int n = 60;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pendaftar Santri Baru',
        bantuan: 'pendaftarAdmin',
        sub: () => 'Tahun ajaran ${Psb.tahun}',
        kol: [if (bolehPendaftar) 'pendaftar'],
        bawah: () => bolehPendaftar ? DeretPilih<String>(diKepala: true, isi: const [('semua', 'Semua'), ('SMA', 'SMA'), ('SMP', 'SMP')], nilai: j, pilih: (v) => setState(() { j = v; n = 60; })) : null,
        isi: (context) {
          if (!bolehPendaftar) return const [Keadaan('Halaman ini hanya untuk Admin.', ikon: Icons.lock_outline)];
          final semua = [...L.all('pendaftar')]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0)), cari = q.trim().toLowerCase();
          final jenjang = [for (final x in semua) if (j == 'semua' || x['jenjang'] == j) x];
          final l = [for (final x in jenjang) if ((k.isEmpty || x['status'] == k) && (cari.isEmpty || '${x['nama']} ${nomorPendaftar(x)} ${x['hp']}'.toLowerCase().contains(cari))) x];
          return [
            Row(children: [
              for (final (i, e) in statusPendaftar.entries.indexed) ...[
                if (i > 0) const SizedBox(width: 8),
                Expanded(child: _saring(e.key, e.value.$1, jenjang.where((x) => x['status'] == e.key).length)),
              ],
            ]),
            const SizedBox(height: 12),
            KotakCari(petunjuk: 'Cari nama atau nomor', ubah: (v) => setState(() { q = v; n = 60; })),
            if (l.isEmpty)
              Keadaan(semua.isEmpty ? 'Belum ada pendaftar. Yang mengisi formulir langsung muncul di sini.' : 'Tidak ada di bagian ini.', ikon: Icons.assignment_ind_outlined)
            else
              Kartu(anak: [
                for (final x in l.take(n))
                  BarisDaftar(
                    key: Key('daftar-${x['id']}'),
                    judul: '${x['nama']}',
                    ket: ['${nomorPendaftar(x)}, ${L.fmtShort(L.tglWib(x['ts']))}', if (ada(isiPendaftar(x)['sekolah'])) '${isiPendaftar(x)['sekolah']}'].join('\n'),
                    kanan: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [Pil(_status(x).$1, nada: _status(x).$2), if (_tandaBukti(x) case final t?) ...[const SizedBox(height: 4), t]]),
                    ketuk: () => buka<void>(context, LayarRinciPendaftar(id: '${x['id']}')),
                  ),
              ]),
            if (l.length > n) TextButton(onPressed: () => setState(() => n += 100), child: const Text('Tampilkan lagi')),
            if (l.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: TombolUtama(
                  key: const Key('pendaftar-excel'),
                  teks: 'Unduh Excel',
                  ikon: Icons.download_outlined,
                  garis: true,
                  ketuk: () => unduhExcel(context, 'Pendaftar Santri Baru', () => [
                        BagianTabel('Pendaftar', ['Nomor', 'Tanggal daftar', 'Jenjang', 'Status', ...isianPendaftar.values, 'Berkas', 'Catatan Admin'], [
                          for (final x in l)
                            if (isiPendaftar(x) case final i)
                              [nomorPendaftar(x), L.tglWib(x['ts']), x['jenjang'], _status(x).$1, for (final m in isianPendaftar.keys) '${i[m] ?? ''}', [for (final b in berkasPendaftar.entries) if (_ada(x, b.key)) b.value].join(', '), x['catatan'] ?? '']
                        ])
                      ]),
                ),
              ),
            const LabelBagian('Tautan formulir'),
            Kartu(anak: [
              for (final MapEntry(key: a, value: u) in Psb.daftar.entries)
                BarisDaftar(
                  judul: 'Formulir $a',
                  ket: u.replaceFirst('https://', ''),
                  ikon: Icons.link,
                  kanan: IconButton(
                    tooltip: 'Salin tautan formulir $a',
                    icon: const Icon(Icons.copy, size: 20),
                    onPressed: () async {
                      await Clipboard.setData(ClipboardData(text: u));
                      if (context.mounted) pesan(context, 'Tautan disalin');
                    },
                  ),
                  ketuk: () => bukaTautan(context, u),
                ),
            ]),
          ];
        },
      );

  Widget _saring(String s, String t, int jml) {
    final kini = k == s;
    return Semantics(
      button: true,
      selected: kini,
      child: Material(
        color: kini ? Warna.hijauMuda : Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: kini ? Warna.hijau : Warna.rel)),
        child: InkWell(
          key: Key('saring-$s'),
          borderRadius: BorderRadius.circular(14),
          onTap: () => setState(() { k = kini ? '' : s; n = 60; }),
          child: Container(
            constraints: const BoxConstraints(minHeight: 66),
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Text('$jml', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700)),
              TeksUtuh(t, gaya: const TextStyle(fontSize: 12, height: 1.2, color: Warna.redup)),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Satu pendaftar, satu langkah tiap kali: menekan tombolnya memindah status sekaligus membuka WhatsApp orang tua.
class LayarRinciPendaftar extends StatefulWidget {
  const LayarRinciPendaftar({super.key, required this.id});
  final String id;

  @override
  State<LayarRinciPendaftar> createState() => _LayarRinciPendaftarState();
}

class _LayarRinciPendaftarState extends State<LayarRinciPendaftar> {
  static const _tahap = [('baru', 'Cek bayar'), ('bayar', 'Keputusan'), ('terima', 'Selesai')];
  int pilih = 0;
  String? catatan;
  final _berkas = <String, Future<Dok?>>{};

  Dok? get _x => L.get('pendaftar', widget.id);

  // aturan database: Admin hanya boleh mengubah status, catatan, dan ubah
  Future<bool> _simpan(Map<String, dynamic> o, String berhasil) =>
      simpan(context, () => Simpan.tulis('pendaftar', widget.id, {...o, 'ubah': DateTime.now().millisecondsSinceEpoch}, gabung: true), berhasil);
  Future<void> _pindah(String s) => _simpan({'status': s}, 'Status: ${statusPendaftar[s]!.$1}');

  Future<void> _hapus(Dok x) async {
    if (!await tanya(context, 'Hapus pendaftar ini?', 'Isian, bukti, dan berkasnya terhapus dan tidak bisa dikembalikan.', 'Hapus') || !mounted) return;
    final ok = await simpan(context, () async {
      for (final k in (x['berkas'] as List?) ?? const []) {
        await Simpan.buang('pendaftarBerkas', '${widget.id}_$k');
      }
      await Simpan.buang('pendaftar', widget.id);
    }, 'Pendaftar dihapus');
    if (ok && mounted) Navigator.pop(context);
  }

  Widget _gambarBerkas(Dok x, String k, String label) => FutureBuilder<Dok?>(
        key: ValueKey('berkas-$k'),
        future: _berkas[k] ??= Data.satu('pendaftarBerkas', '${widget.id}_$k'),
        builder: (context, s) {
          if (s.connectionState != ConnectionState.done) return Catatan('Memuat ${label.toLowerCase()}…');
          final isi = '${s.data?['isi'] ?? ''}', pdf = isi.startsWith('data:application/pdf;base64,'), nama = '${nomorPendaftar(x)} $label.${pdf ? 'pdf' : 'jpg'}';
          Uint8List? b;
          try {
            b = pdf ? base64Decode(isi.split(',').last) : isi.startsWith('data:image/jpeg;base64,') ? isiGambar(isi) : null;
          } on FormatException {
            b = null;
          }
          if (b == null) return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Catatan('$label belum bisa dimuat.'), TextButton(onPressed: () => setState(() => _berkas.remove(k)), child: const Text('Muat lagi'))]);
          final bita = b;
          return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (!pdf)
              Semantics(
                button: true,
                label: '$label, ketuk untuk memperbesar',
                excludeSemantics: true,
                child: GestureDetector(
                  onTap: () => showDialog<void>(context: context, builder: (d) => GestureDetector(onTap: () => Navigator.pop(d), child: InteractiveViewer(maxScale: 5, child: Center(child: Image.memory(bita))))),
                  child: ClipRRect(borderRadius: BorderRadius.circular(14), child: SizedBox(width: double.infinity, child: gambarSimpan(isi, tinggi: 240, label: label))),
                ),
              ),
            Wrap(spacing: 4, children: [
              if (pdf) TextButton.icon(onPressed: () => buka<void>(context, LayarPdf(judul: label, isi: () async => bita, namaBerkas: nama)), icon: const Icon(Icons.picture_as_pdf_outlined), label: Text('Buka $label (PDF)')),
              TextButton.icon(onPressed: () => simpan(context, () => kirimBerkas(context, bita, nama, pdf ? 'application/pdf' : 'image/jpeg')), icon: const Icon(Icons.download_outlined), label: const Text('Unduh')),
            ]),
            if (k == 'bukti')
              if (cocokkanBukti(x) case final c?) ...[
                for (final (ok, t) in c)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Icon(ok ? Icons.check : Icons.close, size: 19, color: ok ? Warna.selesai : Warna.merah), const SizedBox(width: 8), Expanded(child: Text(t, style: const TextStyle(fontSize: 14)))]),
                  ),
                const SizedBox(height: 6),
                Catatan('Dibaca AI dari gambar. Pastikan juga uangnya ada di rekening ${Psb.bank}.'),
              ],
          ]);
        },
      );

  @override
  Widget build(BuildContext context) => LayarData(
        judul: '${_x?['nama'] ?? 'Pendaftar'}',
        bantuan: 'pendaftarAdmin',
        sub: () => switch (_x) { final Dok x => '${nomorPendaftar(x)}, ${L.fmtDT(x['ts'])}', _ => '' },
        kol: [if (bolehPendaftar) 'pendaftar'],
        isi: (context) {
          final x = _x;
          if (!bolehPendaftar || x == null) return const [Keadaan('Pendaftar ini sudah tidak ada.', ikon: Icons.assignment_ind_outlined)];
          final isi = isiPendaftar(x), hp = [for (final (t, k) in const [('Ayah', 'hpAyah'), ('Ibu', 'hpIbu')]) if (waNomor(isi[k]).isNotEmpty) (t, '${isi[k]}')];
          final p = pilih < hp.length ? pilih : 0, siapa = hp.isEmpty ? 'orang tua' : hp[p].$1.toLowerCase(), no = hp.isEmpty ? '${x['hp'] ?? ''}' : hp[p].$2, adaWa = waNomor(no).isNotEmpty;
          final st = statusPendaftar.containsKey(x['status']) ? '${x['status']}' : 'baru', langkah = _tahap.indexWhere((t) => t.$1 == st), cat = catatan ?? '${x['catatan'] ?? ''}';
          final berkas = [for (final b in berkasPendaftar.entries) if (_ada(x, b.key)) _gambarBerkas(x, b.key, b.value)];
          // [ke] = status baru; WhatsApp dibuka hanya bila statusnya tersimpan
          Widget wa(String jenis, String teks, {String ke = '', bool utama = false}) => !adaWa && ke.isEmpty
              ? const SizedBox.shrink()
              : Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: TombolUtama(
                    key: Key('wa-$jenis'),
                    teks: teks,
                    ikon: adaWa ? Icons.chat_outlined : Icons.check,
                    garis: !utama,
                    ketuk: () async {
                      if (ke.isNotEmpty && !await _simpan({'status': ke}, 'Status: ${statusPendaftar[ke]!.$1}')) return;
                      if (adaWa && context.mounted) await bukaWa(context, no, pesanPendaftar(x, jenis));
                    },
                  ),
                );
          Widget balik(String teks, String s) => TextButton(key: Key('ke-$s'), onPressed: () => _pindah(s), child: Text(teks));
          return [
            if (st != 'batal')
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Row(children: [
                  for (final (i, (_, t)) in _tahap.indexed) ...[
                    if (i > 0) const SizedBox(width: 6),
                    Expanded(
                      child: Semantics(
                        selected: i == langkah,
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Container(height: 5, decoration: BoxDecoration(color: i <= langkah ? Warna.hijau : Warna.rel, borderRadius: BorderRadius.circular(3))),
                          const SizedBox(height: 6),
                          Text(t, style: TextStyle(fontSize: 13, fontWeight: i == langkah ? FontWeight.w700 : FontWeight.w500, color: i == langkah ? Warna.tinta : Warna.redup)),
                        ]),
                      ),
                    ),
                  ],
                ]),
              ),
            ...switch (st) {
              'bayar' => [
                  Kartu(judul: 'Diterima di pondok?', anak: [
                    const Text('Pembayarannya sudah beres. Tekan setelah pondok memutuskan.'),
                    wa('terima', 'Diterima, kabari $siapa', ke: 'terima', utama: true),
                    const SizedBox(height: 8),
                    TombolUtama(key: const Key('batal-daftar'), teks: 'Tidak lanjut', ikon: Icons.close, garis: true, ketuk: () => _pindah('batal')),
                    balik('Kembali ke cek bayar', 'baru'),
                  ]),
                ],
              'terima' => [
                  Kartu(judul: 'Selesai', anak: [const Text('Sudah diterima. Tidak ada lagi yang perlu dikerjakan di sini.'), wa('terima', 'Kirim lagi kabarnya'), balik('Kembali ke keputusan', 'bayar')]),
                ],
              'batal' => [
                  Kartu(judul: 'Tidak lanjut', anak: [const Text('Pendaftaran ini dihentikan. Datanya masih tersimpan.'), balik('Buka lagi pendaftarannya', 'baru')]),
                ],
              _ => [
                  Kartu(judul: 'Sudah masuk uangnya?', anak: [
                    Text('${_ada(x, 'bukti') ? 'Lihat buktinya, lalu cocokkan' : 'Bukti belum diunggah. Cocokkan'} dengan ${rupiah(Psb.biaya)} yang masuk di rekening ${Psb.bank}.'),
                    const SizedBox(height: 10),
                    ...berkas,
                    wa('bayar', 'Sudah masuk, kabari $siapa', ke: 'bayar', utama: true),
                    wa('belum', 'Belum masuk, tanyakan'),
                  ]),
                ],
            },
            if (hp.length > 1) ...[
              const LabelBagian('WhatsApp dikirim ke'),
              Padding(padding: const EdgeInsets.only(bottom: 12), child: DeretPilih<int>(isi: [for (final (i, h) in hp.indexed) (i, h.$1)], nilai: p, pilih: (v) => setState(() => pilih = v))),
            ],
            if (st != 'baru' && berkas.isNotEmpty) Kartu(anak: berkas),
            Kartu(judul: 'Isian formulir', anak: [
              for (final e in isianPendaftar.entries)
                if (ada(isi[e.key])) BarisNilai(e.value, e.key == 'lahir' ? L.fmtTgl('${isi[e.key]}') : '${isi[e.key]}'),
              wa('umum', 'Tulis pesan lain ke $siapa'),
            ]),
            IsianTeks(key: const Key('catatan-daftar'), label: 'Catatan Admin', contoh: 'Boleh kosong', baris: 3, maks: 500, nilai: cat, ubah: (v) => setState(() => catatan = v)),
            if (cat.trim() != '${x['catatan'] ?? ''}')
              Padding(padding: const EdgeInsets.only(top: 8), child: TombolUtama(key: const Key('simpan-catatan'), teks: 'Simpan catatan', ketuk: () => _simpan({'catatan': cat.trim()}, 'Catatan disimpan'))),
            const SizedBox(height: 12),
            TombolUtama(key: const Key('hapus-daftar'), teks: 'Hapus pendaftar', ikon: Icons.delete_outline, garis: true, merah: true, ketuk: () => _hapus(x)),
          ];
        },
      );
}
