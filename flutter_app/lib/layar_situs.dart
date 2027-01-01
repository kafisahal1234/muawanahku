// Data Master bagian tamu & aplikasi: poster tamu, slogan, daftar tamu, ulasan, data infaq, pantauan, riwayat perubahan,
// dan laporan konten (src/beranda_atur.js, slogan.js, tamu_admin.js, ulasan.js, infaq_admin.js, pantauan_aplikasi.js, s_koreksi.js, lapor_isi.js).
import 'dart:convert';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart' show FieldValue;
import 'package:video_player/video_player.dart';

import 'alat_layar.dart';
import 'gerak_tampil.dart' show BayanganIsi;
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'infaq.dart' show rupiah;
import 'infaq_kabar.dart' show LayarInfaqPakai;
import 'kabar.dart' show KabarData;
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show isiGambar;
import 'layar_info.dart' show ambilGambar;
import 'layar_profil.dart';
import 'material.dart';
import 'peran.dart';
import 'pilih_berkas.dart';
import 'poster_tamu.dart';
import 'pilih_santri.dart' show IsianPilihan;
import 'riwayat.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unduh.dart';

const _induk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender'];

/// "5 menit lalu", "kemarin", atau tanggal (waktuRelatif di web).
String waktuRelatif(Object? ts) {
  final t = L.waktu(ts);
  if (t == null) return '';
  final m = (L.kini() - t) ~/ 60000;
  if (m < 1) return 'baru saja';
  if (m < 60) return '$m menit lalu';
  if (m < 24 * 60) return '${m ~/ 60} jam lalu';
  if (m < 48 * 60) return 'kemarin';
  if (m < 7 * 24 * 60) return '${m ~/ (24 * 60)} hari lalu';
  return L.fmtTgl(L.tglWib(t), false);
}

/// Daftar yang dibaca sekali saat layar dibuka, dengan tarik untuk memuat ulang lewat tombol.
class DaftarSekali extends StatefulWidget {
  const DaftarSekali({super.key, required this.muat, required this.isi});
  final Future<List<Dok>> Function() muat;
  final List<Widget> Function(BuildContext, List<Dok>, Future<void> Function() segar) isi;

  @override
  State<DaftarSekali> createState() => _DaftarSekaliState();
}

class _DaftarSekaliState extends State<DaftarSekali> {
  List<Dok>? l;
  bool galat = false;

  @override
  void initState() {
    super.initState();
    _muat();
  }

  Future<void> _muat() async {
    try {
      final x = await widget.muat();
      if (mounted) setState(() { l = x; galat = false; });
    } catch (e) {
      debugPrint('daftar: $e');
      if (mounted) setState(() => galat = true);
    }
  }

  @override
  Widget build(BuildContext context) => galat
      ? Keadaan('Daftar belum bisa dibuka. Periksa internet.', ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
      : l == null
          ? const BayanganIsi()
          : Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: widget.isi(context, l!, _muat));
}

// ================= POSTER TAMU =================
const _tipePoster = {'foto': 'Foto pondok', 'poster': 'Poster', 'video': 'Video', 'polos': 'Tulisan saja'};
(String, String) statusPoster(Dok s) {
  final t = L.today();
  if (s['aktif'] != true) return ('Dimatikan', 'muted');
  if (ada(s['mulai']) && '${s['mulai']}'.compareTo(t) > 0) return ('Terjadwal', 'blue');
  if (ada(s['akhir']) && '${s['akhir']}'.compareTo(t) < 0) return ('Sudah berakhir', 'gold');
  return ('Tampil', 'green');
}

class LayarPosterTamu extends StatelessWidget {
  const LayarPosterTamu({super.key});

  Map<String, dynamic> _isi(Dok s, [Map<String, dynamic> ubah = const {}]) => {
        for (final k in const ['tipe', 'kecil', 'arab', 'judul', 'ket', 'link', 'tombol', 'foto', 'mode', 'mulai', 'akhir']) k: s[k] ?? (k == 'mode' ? 'pas' : k == 'tipe' ? 'polos' : ''),
        'urut': (angka(s['urut']) ?? 1).toInt(),
        'aktif': s['aktif'] == true,
        'ts': DateTime.now().millisecondsSinceEpoch,
        ...ubah,
        'oleh': Data.aktif!.id,
      };

  /// Gambar JPEG yang dikecilkan, atau video MP4 pendek (kecilkan & bacaVideo di src/beranda_atur.js).
  Future<String?> _media(BuildContext c, bool video) async {
    if (!video) return ambilGambar(c, 'Gambar poster');
    try {
      final b = await PilihBerkas.ambil('mp4');
      if (b == null || !c.mounted) return null;
      if (b.isi.length > maksVideo) {
        pesan(c, 'Video ${ukuranTeks(b.isi.length)}, terlalu besar. Paling besar ${ukuranTeks(maksVideo)}, sekitar 10 detik tanpa suara.');
        return null;
      }
      final v = VideoPlayerController.file(File(b.jalur));
      try {
        await v.initialize();
        if (v.value.duration.inMilliseconds > maksDetikVideo * 1000 + 500) {
          if (c.mounted) pesan(c, 'Video ${v.value.duration.inSeconds} detik, terlalu panjang. Paling lama $maksDetikVideo detik.');
          return null;
        }
      } finally {
        await v.dispose();
      }
      return 'data:video/mp4;base64,${base64Encode(b.isi)}';
    } catch (x) {
      debugPrint('video poster: $x');
      if (c.mounted) pesan(c, 'Video tidak bisa diputar. Gunakan MP4.');
      return null;
    }
  }

  Future<void> _ubah(BuildContext layar, Dok s) {
    final f = _isi(s), baru = s['id'] == null, id = '${s['id'] ?? idBaru('sl')}';
    return lembar<void>(layar, baru ? 'Tambah poster' : 'Ubah poster', (c, set) {
      Widget t(String k, String l, int m, {String? contoh}) => IsianTeks(label: l, nilai: '${f[k]}', maks: m, contoh: contoh, ubah: (v) => f[k] = v);
      final video = f['tipe'] == 'video', gambar = isiGambar(f['foto']);
      return [
        IsianPilihan(
          label: 'Jenis',
          nilai: '${f['tipe']}',
          isi: [for (final e in _tipePoster.entries) (e.key, e.value, '')],
          pilih: (v) => set(() {
            if (v == 'polos' || (v == 'video') != video) f['foto'] = '';
            f['tipe'] = v;
          }),
        ),
        if (f['tipe'] != 'polos') ...[
          if (gambar != null) ClipRRect(borderRadius: BorderRadius.circular(14), child: AspectRatio(aspectRatio: 16 / 9, child: Image.memory(gambar, fit: f['mode'] == 'potong' ? BoxFit.cover : BoxFit.contain, gaplessPlayback: true))),
          const SizedBox(height: 8),
          TombolUtama(
            key: const Key('poster-berkas'),
            teks: video ? (ada(f['foto']) ? 'Ganti video' : 'Pilih video') : (ada(f['foto']) ? 'Ganti gambar' : 'Pilih gambar'),
            ikon: video ? Icons.movie_outlined : Icons.image_outlined,
            garis: true,
            ketuk: () async {
              final m = await _media(c, video);
              if (m != null && c.mounted) set(() => f['foto'] = m);
            },
          ),
          Catatan(video ? 'MP4 mendatar 16:9, paling lama $maksDetikVideo detik dan ${ukuranTeks(maksVideo)}, tanpa suara.' : 'Gambar mendatar 16:9 paling pas. Otomatis dikecilkan.'),
        ],
        if (f['tipe'] == 'poster' || video) IsianPilihan(label: 'Cara menampilkan', nilai: '${f['mode']}', isi: const [('pas', 'Pas lebar', ''), ('potong', 'Potong tengah', '')], pilih: (v) => set(() => f['mode'] = v)),
        t('kecil', 'Baris kecil (boleh kosong)', 60, contoh: 'Contoh: HR. Bukhari'),
        t('judul', 'Judul (boleh kosong)', 120, contoh: 'Tulisan utama'),
        t('arab', 'Teks Arab (boleh kosong)', 300),
        t('ket', 'Keterangan (boleh kosong)', 120, contoh: 'Tulisan pendek di bawah judul'),
        t('link', 'Tautan (boleh kosong)', 300, contoh: 'https://…'),
        IsianTanggal(label: 'Mulai tayang', nilai: '${f['mulai']}', ubah: (v) => set(() => f['mulai'] = v)),
        IsianTanggal(label: 'Berakhir', nilai: '${f['akhir']}', petunjuk: 'Kosong berarti tayang terus sampai dimatikan', ubah: (v) => set(() => f['akhir'] = v)),
        TombolUtama(
          teks: 'Simpan',
          ketuk: () async {
            final link = '${f['link']}'.trim();
            if (f['tipe'] != 'polos' && !ada(f['foto'])) return pesan(layar, video ? 'Pilih video dulu.' : 'Pilih gambar dulu.');
            if (f['tipe'] == 'polos' && !['kecil', 'arab', 'judul', 'ket'].any((k) => '${f[k]}'.trim().isNotEmpty)) return pesan(layar, 'Isi tulisan dulu.');
            if (link.isNotEmpty && !link.startsWith('https://')) return pesan(layar, 'Tautan harus diawali https://');
            if (ada(f['mulai']) && ada(f['akhir']) && '${f['akhir']}'.compareTo('${f['mulai']}') < 0) return pesan(layar, 'Tanggal akhir sebelum tanggal mulai.');
            if (await simpan(layar, () => Simpan.tulis('slide', id, _isi(s, {...f, 'link': link})), baru ? 'Ditambahkan' : 'Disimpan') && c.mounted) Navigator.pop(c);
          },
        ),
        if (!baru) const SizedBox(height: 8),
        if (!baru) TombolUtama(
          teks: 'Hapus poster',
          ikon: Icons.delete_outline,
          garis: true,
          merah: true,
          ketuk: () async {
            if (!await tanya(layar, 'Hapus poster?', 'Poster ini hilang dari halaman tamu.', 'Hapus') || !layar.mounted) return;
            if (await simpan(layar, () => Simpan.hapus('slide', '${s['id']}', ket: 'Poster tamu ${s['judul'] ?? ''}'), 'Dihapus') && c.mounted) Navigator.pop(c);
          },
        ),
      ];
    });
  }

  static const _bawaan = {
    'gelombang': ('Spanduk gelombang pendaftaran', 'Tampil paling depan selama gelombangnya dibuka, lalu hilang sendiri.'),
    'kenali': ('Gedung dan motto pondok', 'Selalu tampil, di depan poster lainnya.'),
    'psb': ('Penerimaan Santri Baru ${Psb.tahun}', 'Diganti sendiri bila Anda menayangkan poster atau video PSB yang baru.'),
    'jadwal': ('Jadwal PSB ${Psb.tahun}', 'Gelombang dan sisa hari dihitung sendiri.'),
  };
  static const _sebab = {'psb': 'Poster PSB lama, sudah digantikan poster PSB bawaan. Nyalakan untuk memakainya lagi.', 'penuh': 'Paling banyak $maksPoster poster yang tampil.'};

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Poster Beranda Tamu',
        bantuan: 'berandaAtur',
        kol: const [..._induk, 'slide'],
        sub: () => '${susunPoster(L.all('slide').toList()).tampil.length} poster tampil',
        isi: (context) {
          // susunan yang sama dengan halaman tamu, jadi yang terlihat di sini = yang dilihat tamu
          final db = [...L.all('slide')]..sort(urutPoster), isi = db.where((s) => !posterLama(s)).length, boleh = Data.aktif!.konten;
          final (:tampil, :lewat) = susunPoster(db);
          Dok? sebelah(int n, int arah) => n + arah < 0 || n + arah >= tampil.length || tampil[n + arah]['bawaan'] != null ? null : tampil[n + arah];
          // tukar tempat; ts tidak diubah karena menentukan poster PSB mana yang lebih baru
          Future<void> tukar(Dok s, Dok t) => simpan(context, () async {
                final l = [...db], a = l.indexWhere((x) => x['id'] == s['id']), b = l.indexWhere((x) => x['id'] == t['id']);
                l[a] = db[b];
                l[b] = db[a];
                for (final (n, x) in l.indexed) {
                  if (angka(x['urut']) != n + 1) await Simpan.tulis('slide', '${x['id']}', _isi(x, {'urut': n + 1, 'ts': x['ts'] ?? 0}));
                }
              }, 'Urutan disimpan');
          String nama(Dok s) => ada(s['judul']) ? '${s['judul']}' : ada(s['kecil']) ? '${s['kecil']}' : _tipePoster[s['tipe']] ?? 'Poster';
          String ket(Dok s) => [
                _tipePoster[s['tipe']] ?? 'Poster',
                if (ada(s['link'])) 'ada tautan',
                if (ada(s['mulai']) || ada(s['akhir'])) '${ada(s['mulai']) ? L.fmtTgl('${s['mulai']}', false) : '…'} – ${ada(s['akhir']) ? L.fmtTgl('${s['akhir']}', false) : '…'}',
              ].join(' · ');
          Widget aksi(Dok s, int? n, bool nyala) {
            final naik = n == null ? null : sebelah(n, -1), turun = n == null ? null : sebelah(n, 1);
            return Row(children: [
              if (naik != null || turun != null) ...[
                IconButton(tooltip: 'Naikkan', onPressed: naik == null ? null : () => tukar(s, naik), icon: const Icon(Icons.arrow_upward)),
                IconButton(tooltip: 'Turunkan', onPressed: turun == null ? null : () => tukar(s, turun), icon: const Icon(Icons.arrow_downward)),
              ],
              IconButton(tooltip: 'Ubah', onPressed: () => _ubah(context, s), icon: const Icon(Icons.edit_outlined)),
              const Spacer(),
              Switch.adaptive(key: Key('nyala-${s['id']}'), value: nyala, onChanged: (v) => simpan(context, () => Simpan.tulis('slide', '${s['id']}', _isi(s, {'aktif': v})), v ? 'Poster ditayangkan' : 'Poster dimatikan')),
            ]);
          }

          const tebal = TextStyle(fontWeight: FontWeight.w700), kecil = TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup);
          return [
            const Catatan('Daftar ini sama dengan yang dilihat siapa saja tanpa akun, urut dari atas. Beranda ustadz dan wali tidak berubah.'),
            if (boleh)
              isi >= maksPoster
                  ? const Catatan('Sudah $maksPoster poster (batas). Hapus atau ubah salah satu untuk menggantinya.')
                  : Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: TombolUtama(
                        key: const Key('tambah-poster'),
                        teks: 'Tambah poster',
                        ikon: Icons.add,
                        ketuk: () => _ubah(context, {'tipe': 'poster', 'aktif': true, 'urut': db.fold<int>(0, (n, s) => switch (angka(s['urut'])?.toInt()) { final int u when u > n => u, _ => n }) + 1}),
                      ),
                    )
            else
              const Catatan('Hanya Admin yang bisa mengubah.'),
            const LabelBagian('Yang tampil sekarang'),
            for (final (n, s) in tampil.indexed)
              Kartu(key: ValueKey('tampil-${s['id']}'), anak: [
                PratinjauPoster(s, key: ValueKey('${s['id']}-${s['ts']}')),
                const SizedBox(height: 10),
                Text('${n + 1}. ${_bawaan[s['bawaan']]?.$1 ?? nama(s)}', style: tebal),
                if (_bawaan[s['bawaan']] case final b?) ...[Text(b.$2, style: kecil), const SizedBox(height: 6), const Align(alignment: Alignment.centerLeft, child: Pil('Bawaan aplikasi', nada: 'muted'))] else ...[Text(ket(s), style: kecil), if (boleh) aksi(s, n, true)],
              ]),
            if (lewat.isNotEmpty) const LabelBagian('Tersimpan, tidak tampil'),
            for (final (:s, :sebab) in lewat)
              Kartu(key: ValueKey('lewat-${s['id']}'), anak: [
                Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(width: 72, height: 48, clipBehavior: Clip.antiAlias, alignment: Alignment.center, decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(12)), child: s['tipe'] == 'video' ? const Icon(Icons.play_circle_outline, color: Warna.hijau) : switch (gambarFoto(s['foto'] as String?)) { final ImageProvider g => Image(image: g, fit: BoxFit.cover, width: 72, height: 48, errorBuilder: (_, __, ___) => const Icon(Icons.image_outlined, color: Warna.hijau)), _ => const Text('Aa', style: TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau)) }),
                  const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(nama(s), style: tebal), Text(ket(s), style: kecil), const SizedBox(height: 4), if (sebab == 'status') Pil(statusPoster(s).$1, nada: statusPoster(s).$2) else Text(_sebab[sebab]!, style: kecil)])),
                ]),
                if (boleh) aksi(s, null, sebab == 'status' && s['aktif'] == true),
              ]),
            const Catatan('Halaman tamu ikut berubah setelah aplikasi web dibuka oleh pengelolanya.'),
          ];
        },
      );
}

// ================= SLOGAN =================
// Hanya yang memang tampil (web v26.6): motto resmi di poster pertama tamu, dan kalimat budaya kerja di menu Kinerja.
// Entri lama jenis pondok, dalil, atau untuk wali dibiarkan di database tetapi tidak ditampilkan.
const mottoPondok = "Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri";
const _sloganAwal = [
  'Bekerja sebagai ibadah, bergerak sebagai tim, berkembang sebagai lembaga.',
  'Jangan bertanya "ini tugas siapa?" Bertanyalah, "apa yang bisa saya bantu agar tujuan pondok tercapai?"',
  'Budaya kerja adalah kebiasaan nyata setiap hari, bahkan ketika tidak ada yang mengawasi.',
  'Jangan hanya mengulang pekerjaan yang sama setiap hari, belajarlah agar menghasilkan kualitas lebih baik.',
  'Jangan hanya menggugurkan kewajiban. Pastikan amanah ditunaikan dengan kualitas terbaik dan memberikan manfaat.',
];

bool _sloganDipakai(Dok x) => ada(x['t']) && x['j'] == 'budaya' && x['u'] != 'wali';
List<Dok> _sloganTersimpan() => switch (L.kalender['setelan']?['slogan']) { final List l => [for (final x in l) if (x is Map) x.cast<String, dynamic>()], _ => const [] };

List<Dok> daftarSlogan() {
  final l = [for (final x in _sloganTersimpan()) if (_sloganDipakai(x)) x];
  return l.isNotEmpty ? l : [for (final (i, t) in _sloganAwal.indexed) {'id': 'kerja${i + 1}', 't': t, 's': 'Budaya Kerja', 'j': 'budaya', 'u': 'staf', 'on': true}];
}

/// Kalimat hari ini di menu Kinerja, bergantian tiap hari; semua disembunyikan = tidak ada.
Dok? sloganHariIni() {
  final l = [for (final x in daftarSlogan()) if (x['on'] != false) x];
  return l.isEmpty ? null : l[DateTime.parse('${L.today()}T00:00:00Z').millisecondsSinceEpoch ~/ 864e5 % l.length];
}

class LayarSlogan extends StatelessWidget {
  const LayarSlogan({super.key});

  Future<bool> _simpan(BuildContext c, List<Dok> l, String pesan) =>
      simpan(c, () => Simpan.tulis('kalender', 'setelan', {'slogan': [for (final x in _sloganTersimpan()) if (!_sloganDipakai(x)) x, ...l]}, gabung: true), pesan);

  Future<void> _form(BuildContext layar, Dok awal) {
    final f = {...awal};
    return lembar<void>(layar, ada(awal['id']) ? 'Ubah kalimat' : 'Tambah kalimat', (c, set) => [
          IsianTeks(key: const Key('slogan-t'), label: 'Kalimat', baris: 3, maks: 160, contoh: 'Contoh: Bekerja sebagai ibadah, bergerak sebagai tim.', nilai: '${f['t'] ?? ''}', ubah: (v) => f['t'] = v),
          IsianTeks(label: 'Sumber (boleh kosong)', maks: 60, contoh: 'Budaya Kerja', nilai: '${f['s'] ?? ''}', ubah: (v) => f['s'] = v),
          const SizedBox(height: 14),
          TombolUtama(
            key: const Key('slogan-simpan'),
            teks: 'Simpan',
            ketuk: () async {
              final t = '${f['t'] ?? ''}'.trim();
              if (t.isEmpty) return pesan(layar, 'Tulis kalimatnya dulu.');
              final x = {...f, 't': t, 's': '${f['s'] ?? ''}'.trim(), 'on': f['on'] != false, 'id': ada(f['id']) ? f['id'] : idBaru('sg')}, l = daftarSlogan(), i = l.indexWhere((o) => o['id'] == x['id']);
              i >= 0 ? l[i] = x : l.add(x);
              if (await _simpan(layar, l, 'Tersimpan') && c.mounted) Navigator.pop(c);
            },
          ),
        ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Slogan',
        bantuan: 'sloganAdmin',
        sub: () => 'Yang tampil di aplikasi',
        kol: _induk,
        aksi: () => TombolUtama(teks: 'Tambah kalimat', ikon: Icons.add, ketuk: () => _form(context, const {'t': '', 's': '', 'j': 'budaya', 'u': 'staf', 'on': true})),
        isi: (context) {
          final l = daftarSlogan(), kini = sloganHariIni()?['id'];
          return [
            const Kartu(judul: 'Motto pondok', anak: [Text(mottoPondok, style: TextStyle(fontSize: 15, height: 1.45)), SizedBox(height: 6), Text('Tampil di poster pertama halaman tamu.', style: TextStyle(fontSize: 12.5, color: Warna.redup))]),
            const Kartu(judul: 'Kalimat di menu Kinerja', anak: [Text('Tampil untuk ustadz, satu kalimat per hari bergantian.', style: TextStyle(fontSize: 14, color: Warna.redup))]),
            for (final (i, x) in l.indexed)
              Opacity(
                opacity: x['on'] == false ? .55 : 1,
                child: Kartu(anak: [
                  InkWell(onTap: () => _form(context, x), child: SizedBox(width: double.infinity, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${x['t']}', style: const TextStyle(fontSize: 15, height: 1.45)), const SizedBox(height: 4), Text([if (ada(x['s'])) '${x['s']}', if (x['id'] == kini) 'Tampil hari ini', if (x['on'] == false) 'Disembunyikan'].join(' · '), style: const TextStyle(fontSize: 12.5, color: Warna.redup))]))),
                  Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                    IconButton(tooltip: 'Naik', onPressed: i == 0 ? null : () => _simpan(context, [...l]..insert(i - 1, l[i])..removeAt(i + 1), 'Urutan disimpan'), icon: const Icon(Icons.arrow_upward, size: 20)),
                    IconButton(tooltip: 'Turun', onPressed: i == l.length - 1 ? null : () => _simpan(context, [...l]..removeAt(i)..insert(i + 1, l[i]), 'Urutan disimpan'), icon: const Icon(Icons.arrow_downward, size: 20)),
                    IconButton(tooltip: x['on'] == false ? 'Tampilkan' : 'Sembunyikan', onPressed: () => _simpan(context, [for (final o in l) o['id'] == x['id'] ? {...o, 'on': o['on'] == false} : o], x['on'] == false ? 'Ditampilkan' : 'Disembunyikan'), icon: Icon(x['on'] == false ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20)),
                    IconButton(tooltip: 'Hapus', onPressed: () async { if (await tanya(context, 'Hapus kalimat ini?', '${x['t']}', 'Hapus') && context.mounted) await _simpan(context, [for (final o in l) if (o['id'] != x['id']) o], 'Kalimat dihapus'); }, icon: const Icon(Icons.delete_outline, size: 20)),
                  ]),
                ]),
              ),
          ];
        },
      );
}

// ================= DAFTAR TAMU =================
class LayarTamu extends StatefulWidget {
  const LayarTamu({super.key});

  @override
  State<LayarTamu> createState() => _LayarTamuState();
}

class _LayarTamuState extends State<LayarTamu> {
  String q = '';
  int n = 60;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Daftar Tamu',
        bantuan: 'daftarTamu',
        kol: _induk,
        isi: (_) => [
          DaftarSekali(
            muat: () => Data.terbaru('tamu', 'terakhir', 500),
            isi: (context, semua, segar) {
              final k = q.trim().toLowerCase(), l = [for (final x in semua) if (k.isEmpty || '${x['nama']} ${x['email'] ?? ''}'.toLowerCase().contains(k)) x], pekan = semua.where((x) => (angka(x['terakhir']) ?? 0) > L.kini() - 7 * 864e5).length;
              return [
                if (semua.isEmpty) const Keadaan('Belum ada tamu yang mengisi nama.', ikon: Icons.group_outlined) else ...[
                  DeretAngka([('Tamu', '${semua.length}${semua.length >= 500 ? '+' : ''}', null, 'green'), ('Membuka 7 hari ini', '$pekan', null, 'blue')]),
                  const SizedBox(height: 12),
                  KotakCari(petunjuk: 'Cari nama atau email', ubah: (v) => setState(() { q = v; n = 60; })),
                  Kartu(anak: [
                    if (l.isEmpty) const Text('Tidak ada yang cocok.', style: TextStyle(color: Warna.redup)),
                    for (final x in l.take(n))
                      BarisDaftar(
                        judul: '${x['nama']}',
                        ket: [if (ada(x['email'])) '${x['email']}', waktuRelatif(x['terakhir'])].join('\n'),
                        kanan: IconButton(
                          tooltip: 'Hapus ${x['nama']}',
                          icon: const Icon(Icons.delete_outline, size: 20),
                          onPressed: () async {
                            if (!await tanya(context, 'Hapus tamu ini?', '${x['nama']} dihapus dari daftar. Bila membuka aplikasi lagi dari perangkat yang sama, namanya tercatat kembali.', 'Hapus') || !context.mounted) return;
                            if (await simpan(context, () => Simpan.buang('tamu', '${x['id']}'), 'Sudah dihapus')) await segar();
                          },
                        ),
                      ),
                    if (l.length > n) TextButton(onPressed: () => setState(() => n += 100), child: const Text('Tampilkan lagi')),
                  ]),
                  TombolUtama(key: const Key('tamu-excel'), garis: true, teks: 'Unduh Excel', ikon: Icons.download_outlined, ketuk: () => unduhExcel(context, 'Daftar tamu', () => [BagianTabel('Tamu', const ['Nama', 'Email', 'Pertama', 'Terakhir'], [for (final x in l) [x['nama'], x['email'], if (ada(x['ts'])) L.tglWib(x['ts']) else '', L.tglWib(x['terakhir'])]])])),
                ],
              ];
            },
          ),
        ],
      );
}

// ================= ULASAN =================
const _jenisAkun = {'staff': 'Ustadz', 'wali': 'Wali santri', 'tamu': 'Pengunjung'};

class Bintang extends StatelessWidget {
  const Bintang(this.n, {super.key, this.ukuran = 18});
  final num n;
  final double ukuran;

  @override
  Widget build(BuildContext context) => Semantics(
        label: '$n dari 5 bintang',
        child: Row(mainAxisSize: MainAxisSize.min, children: [for (var i = 1; i <= 5; i++) Icon(i <= n.round() ? Icons.star_rounded : Icons.star_outline_rounded, size: ukuran, color: const Wt(0xFFE0A21B))]),
      );
}

class LayarUlasanAdmin extends StatefulWidget {
  const LayarUlasanAdmin({super.key});

  @override
  State<LayarUlasanAdmin> createState() => _LayarUlasanAdminState();
}

class _LayarUlasanAdminState extends State<LayarUlasanAdmin> {
  String tab = 'tunggu';

  Future<bool> _atur(BuildContext c, Dok x, Map<String, dynamic> d) => simpan(c, () => Simpan.tulis('ulasan', '${x['id']}', {...d, 'ubah': FieldValue.serverTimestamp()}, gabung: true), 'Tersimpan. Tampil di aplikasi dalam beberapa menit.');

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ulasan Pengguna',
        bantuan: 'ulasanAdmin',
        kol: _induk,
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('tunggu', 'Menunggu'), ('tampil', 'Tampil'), ('sembunyi', 'Disembunyikan')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (_) => [
          DaftarSekali(
            muat: () => Data.terbaru('ulasan', 'ubah', 300),
            isi: (context, semua, segar) {
              final isi = [for (final x in semua) if ('${x['teks'] ?? ''}'.trim().isNotEmpty) x], l = [for (final x in isi) if (x['status'] == tab) x], bt = [for (final x in semua) angka(x['bintang'])].whereType<num>().toList();
              return [
                DeretAngka([('Penilaian', '${semua.length}', null, 'green'), ('Rata-rata', bt.isEmpty ? '—' : fmtAngka(bt.reduce((a, b) => a + b) / bt.length), null, 'gold'), ('Hanya bintang', '${semua.length - isi.length}', null, 'muted')]),
                const SizedBox(height: 12),
                if (l.isEmpty) Keadaan(tab == 'tunggu' ? 'Tidak ada ulasan yang menunggu.' : tab == 'tampil' ? 'Belum ada ulasan yang ditampilkan.' : 'Tidak ada ulasan yang disembunyikan.', ikon: Icons.star_border),
                for (final x in l)
                  Kartu(anak: [
                    Text('${x['nama']}', style: const TextStyle(fontWeight: FontWeight.w700)),
                    Text('${_jenisAkun[x['jenis']] ?? ''} · ${waktuRelatif(x['ts'])} · ${x['versi'] ?? ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                    const SizedBox(height: 6),
                    Bintang(angka(x['bintang']) ?? 0),
                    const SizedBox(height: 6),
                    Text('${x['teks']}', style: const TextStyle(height: 1.45)),
                    if (ada(x['balas'])) Catatan('Tim IT Pondok: ${x['balas']}'),
                    const SizedBox(height: 8),
                    Wrap(spacing: 8, runSpacing: 4, children: [
                      if (x['status'] != 'tampil') FilledButton.tonal(onPressed: () async { if (await _atur(context, x, {'status': 'tampil'})) await segar(); }, child: const Text('Tampilkan')),
                      if (x['status'] != 'sembunyi') OutlinedButton(onPressed: () async { if (await _atur(context, x, {'status': 'sembunyi'})) await segar(); }, child: const Text('Sembunyikan')),
                      TextButton(
                        onPressed: () {
                          var t = '${x['balas'] ?? ''}';
                          lembar<void>(context, 'Balasan', (c, _) => [
                                IsianTeks(label: 'Balasan', baris: 3, maks: 500, nilai: t, ubah: (v) => t = v),
                                TombolUtama(teks: 'Simpan & tampilkan', ketuk: () async { if (await _atur(context, x, {'status': 'tampil', 'balas': t.trim()})) { if (c.mounted) Navigator.pop(c); await segar(); } }),
                              ]);
                        },
                        child: Text(ada(x['balas']) ? 'Ubah balasan' : 'Balas'),
                      ),
                    ]),
                  ]),
              ];
            },
          ),
        ],
      );
}

// ================= DATA INFAQ =================
const _statusInfaq = {'baru': ('Perlu dicek', 'gold'), 'masuk': ('Masuk', 'green'), 'tidak': ('Tidak masuk', 'red')}, _dariInfaq = {'wali': 'Wali santri', 'staff': 'Ustadz', 'tamu': 'Tamu', 'admin': 'Dicatat Admin'};
const _tanpaNama = 'Hamba Allah';
num jumlahInfaq(Iterable<Dok> l) => l.where((x) => x['status'] == 'masuk').fold<num>(0, (n, x) => n + (angka(x['jml']) ?? 0));

class LayarInfaqAdmin extends StatefulWidget {
  const LayarInfaqAdmin({super.key});

  @override
  State<LayarInfaqAdmin> createState() => _LayarInfaqAdminState();
}

class _LayarInfaqAdminState extends State<LayarInfaqAdmin> {
  String tab = 'semua';
  int n = 60;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Data Infaq',
        bantuan: 'infaqAdmin',
        sub: () => 'Pemberi, konfirmasi, dan pendapatan',
        kol: const [..._induk, 'infaq'],
        bawah: () => DeretPilih<String>(diKepala: true, isi: [('semua', 'Semua'), ('baru', switch (L.all('infaq').where((x) => x['status'] == 'baru').length) { 0 => 'Perlu dicek', final c => 'Perlu dicek ($c)' }), ('masuk', 'Masuk')], nilai: tab, pilih: (v) => setState(() { tab = v; n = 60; })),
        aksi: () => TombolUtama(teks: 'Catat infaq', ikon: Icons.add, garis: true, ketuk: () => _ubah(context, null)),
        isi: (context) {
          final semua = [...L.all('infaq')]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0)), ini = L.today().substring(0, 7), l = [for (final x in semua) if (tab == 'semua' || x['status'] == tab) x]..sort((a, b) => (a['status'] == 'baru' ? 0 : 1) - (b['status'] == 'baru' ? 0 : 1));
          final antre = [for (final x in l) if (x['status'] == 'baru') x], lain = [for (final x in l) if (x['status'] != 'baru') x], bulan = {for (final x in lain.take(n)) L.tglWib(x['ts']).substring(0, 7)};
          Widget baris(Dok x) => BarisDaftar(
                judul: ada(x['nama']) ? '${x['nama']}' : _tanpaNama,
                ket: [[L.fmtShort(L.tglWib(x['ts'])), if (_dariInfaq[x['peran']] != null) _dariInfaq[x['peran']]!, if (ada(x['hp'])) '${x['hp']}'].join(' · '), if (x['sembunyi'] == true) 'Nama disembunyikan', if (ada(x['ket'])) '${x['ket']}'].join('\n'),
                kanan: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [Text(rupiah(angka(x['jml']) ?? 0), style: const TextStyle(fontWeight: FontWeight.w700)), const SizedBox(height: 4), Pil(x['status'] == 'baru' && x['bukti'] == true ? 'Ada bukti' : _statusInfaq[x['status']]?.$1 ?? '', nada: x['status'] == 'baru' && x['bukti'] == true ? 'blue' : _statusInfaq[x['status']]?.$2 ?? 'gold')]),
                ketuk: () => _ubah(context, x),
              );
          return [
            Kartu(judul: 'Pendapatan', anak: [
              BarisNilai('Bulan ini', rupiah(jumlahInfaq(semua.where((x) => L.tglWib(x['ts']).startsWith(ini))))),
              BarisNilai('Seluruhnya', rupiah(jumlahInfaq(semua))),
              const Text('Yang dihitung hanya yang sudah ditandai masuk. Cocokkan dulu dengan riwayat di aplikasi GoPay Merchant. Sesudah ditandai masuk, namanya muncul sebentar di layar ustadz, wali, dan tamu.', style: TextStyle(fontSize: 12.5, color: Warna.redup, height: 1.4)),
              const SizedBox(height: 12),
              TombolUtama(key: const Key('infaq-pakai'), teks: 'Catat pemakaian dana', ikon: Icons.newspaper_outlined, garis: true, ketuk: () => buka<void>(context, const LayarInfaqPakai())),
            ]),
            if (l.isEmpty) Keadaan(tab == 'semua' ? 'Belum ada konfirmasi. Nama pemberi muncul di sini setelah mereka mengirim bukti.' : 'Tidak ada di bagian ini.', ikon: Icons.favorite_border),
            if (antre.isNotEmpty) Kartu(judul: 'Menunggu konfirmasi (${antre.length})', anak: [for (final x in antre) baris(x)]),
            for (final b in bulan) Kartu(judul: '${L.namaBulan[int.parse(b.substring(5)) - 1]} ${b.substring(0, 4)}', anak: [for (final x in lain.take(n)) if (L.tglWib(x['ts']).startsWith(b)) baris(x)]),
            if (lain.length > n) TextButton(onPressed: () => setState(() => n += 100), child: const Text('Tampilkan lagi')),
            if (semua.isNotEmpty)
              TombolUtama(key: const Key('infaq-excel'), garis: true, teks: 'Unduh Excel', ikon: Icons.download_outlined, ketuk: () => unduhExcel(context, 'Infaq MuawanahQu', () => [
                BagianTabel('Infaq', const ['Tanggal', 'Nama', 'Nama disembunyikan', 'Nomor HP', 'Email', 'Dari', 'Jumlah', 'Status', 'Pesan'], [
                  for (final x in semua) [L.tglWib(x['ts']), ada(x['nama']) ? x['nama'] : _tanpaNama, x['sembunyi'] == true ? 'Ya' : '', x['hp'], x['email'], _dariInfaq[x['peran']], angka(x['jml']) ?? 0, _statusInfaq[x['status']]?.$1, x['ket']]
                ])
              ])),
          ];
        },
      );

  Future<void> _tampilkan(String id, Map<String, dynamic>? d) => d != null && d['status'] == 'masuk' ? Simpan.tulis('infaqTampil', id, {'nama': d['sembunyi'] == true || !ada(d['nama']) ? _tanpaNama : d['nama'], 'jml': d['jml'], 'ts': d['ts']}) : Simpan.buang('infaqTampil', id);

  Future<void> _ubah(BuildContext layar, Dok? x) {
    final f = {...?x}, baru = x == null, bukti = x?['bukti'] == true ? Data.satu('infaqBukti', '${x!['id']}') : null;
    var tgl = baru ? L.today() : L.tglWib(x['ts']), jml = baru ? '' : '${angka(x['jml'])?.toInt() ?? ''}';
    final nomor = idBaru('inf');
    return lembar<void>(layar, baru ? 'Catat infaq' : (ada(x['nama']) ? '${x['nama']}' : _tanpaNama), (c, set) {
      Future<void> simpanInfaq(String status, String berhasil) async {
        final n = int.tryParse(jml.replaceAll(RegExp(r'\D'), '')) ?? 0, hp = '${f['hp'] ?? ''}'.trim();
        if (n <= 0) return pesan(layar, 'Isi jumlahnya dulu.');
        if (hp.isNotEmpty && waNomor(hp).isEmpty) return pesan(layar, 'Nomor HP belum benar. Contoh: 0812 3456 7890');
        final id = baru ? nomor : '${x['id']}', ts = !baru && L.tglWib(x['ts']) == tgl ? x['ts'] : DateTime.parse('${tgl}T12:00:00+07:00').millisecondsSinceEpoch;
        final d = <String, dynamic>{'nama': '${f['nama'] ?? ''}'.trim(), 'sembunyi': f['sembunyi'] == true, 'email': '${f['email'] ?? ''}'.trim(), 'hp': hp, 'ket': '${f['ket'] ?? ''}'.trim(), 'jml': n, 'ts': ts, 'peran': f['peran'] ?? 'admin', 'status': status, if (x?['bukti'] == true) 'bukti': true, if (x?['baca'] != null) 'baca': x!['baca']};
        final ok = await simpan(layar, () async {
          await Simpan.tulis('infaq', id, d);
          if (status == 'masuk' || x?['status'] == 'masuk') await _tampilkan(id, d);
        }, berhasil);
        if (ok && c.mounted) Navigator.pop(c);
      }

      return [
        if (baru) const Catatan('Untuk infaq yang uangnya sudah masuk tetapi pemberinya tidak mengirim konfirmasi.') else Align(alignment: Alignment.centerLeft, child: Padding(padding: const EdgeInsets.only(bottom: 10), child: Pil('${_statusInfaq[x['status']]?.$1 ?? ''} · ${L.fmtDT(x['ts'])}', nada: _statusInfaq[x['status']]?.$2 ?? 'gold'))),
        if (bukti != null)
          FutureBuilder<Dok?>(
            future: bukti,
            builder: (_, b) => switch (gambarFoto(b.data?['foto'] as String?)) {
              final ImageProvider g => Padding(padding: const EdgeInsets.only(bottom: 12), child: GestureDetector(onTap: () => showDialog<void>(context: c, builder: (d) => GestureDetector(onTap: () => Navigator.pop(d), child: InteractiveViewer(child: Center(child: Image(image: g))))), child: ClipRRect(borderRadius: BorderRadius.circular(14), child: Image(image: g, height: 180, width: double.infinity, fit: BoxFit.cover, semanticLabel: 'Bukti pembayaran, ketuk untuk memperbesar')))),
              _ => Catatan(b.connectionState == ConnectionState.done ? 'Gambar bukti belum bisa dimuat.' : 'Memuat bukti…'),
            },
          ),
        IsianTeks(key: const Key('infaq-jml'), label: 'Jumlah (Rp)', angka: true, nilai: jml, ubah: (v) => jml = v),
        IsianTeks(label: 'Nama', contoh: _tanpaNama, maks: 60, nilai: '${f['nama'] ?? ''}', ubah: (v) => f['nama'] = v),
        SwitchListTile.adaptive(contentPadding: EdgeInsets.zero, title: const Text('Sembunyikan nama di Beranda', style: TextStyle(fontSize: 14)), value: f['sembunyi'] == true, onChanged: (v) => set(() => f['sembunyi'] = v)),
        IsianTeks(label: 'Nomor HP', contoh: 'Boleh kosong', angka: true, maks: 20, nilai: '${f['hp'] ?? ''}', ubah: (v) => f['hp'] = v),
        IsianTeks(label: 'Email', contoh: 'Boleh kosong', maks: 120, nilai: '${f['email'] ?? ''}', ubah: (v) => f['email'] = v),
        IsianTanggal(label: 'Tanggal', nilai: tgl, sampai: L.today(), ubah: (v) => set(() => tgl = v)),
        IsianTeks(label: 'Doa atau pesan', contoh: 'Boleh kosong', baris: 2, maks: 200, nilai: '${f['ket'] ?? ''}', ubah: (v) => f['ket'] = v),
        TombolUtama(key: const Key('infaq-simpan'), teks: baru || x['status'] == 'masuk' ? 'Simpan' : 'Uang sudah masuk', ketuk: () => simpanInfaq('masuk', baru || x['status'] == 'masuk' ? 'Tersimpan' : 'Ditandai masuk')),
        if (!baru) ...[
          const SizedBox(height: 8),
          x['status'] == 'tidak' ? TombolUtama(teks: 'Cek lagi', ikon: Icons.undo, garis: true, ketuk: () => simpanInfaq('baru', 'Dikembalikan ke Perlu dicek')) : TombolUtama(teks: 'Tidak masuk', ikon: Icons.close, garis: true, ketuk: () => simpanInfaq('tidak', 'Ditandai tidak masuk')),
          if (waNomor(f['hp']).isNotEmpty) ...[const SizedBox(height: 8), TombolUtama(teks: 'Kirim terima kasih', ikon: Icons.chat_outlined, garis: true, ketuk: () => bukaWa(layar, f['hp'], "Assalamu'alaikum${ada(x['nama']) ? ' ${x['nama']}' : ''}. Jazakumullahu khairan atas infaq Anda untuk pengembangan MuawanahQu. Semoga Allah menerimanya."))],
          const SizedBox(height: 8),
          TombolUtama(
            teks: 'Hapus',
            ikon: Icons.delete_outline,
            garis: true,
            merah: true,
            ketuk: () async {
              if (!await tanya(layar, 'Hapus catatan ini?', 'Catatan infaq hilang dari daftar dan tidak bisa dikembalikan.', 'Hapus') || !layar.mounted) return;
              final ok = await simpan(layar, () async {
                await Simpan.buang('infaq', '${x['id']}');
                if (x['status'] == 'masuk') await _tampilkan('${x['id']}', null);
                if (x['bukti'] == true) await Simpan.buang('infaqBukti', '${x['id']}');
              }, 'Dihapus');
              if (ok && c.mounted) Navigator.pop(c);
            },
          ),
        ],
      ];
    });
  }
}

// ================= RIWAYAT PERUBAHAN =================
const _bidang = {
  'santri': ('Santri & akun', {'santriEdit', 'staffEdit', 'akun', 'profil', 'ttd', 'alumni', 'asramaEdit', 'halaqahEdit'}),
  'tahfidz': ('Tahfidz', {'setoran', 'tahsin', 'tahsinAwal', 'dataAwal', 'target', 'absenHalaqah', 'nilaiTahfidz'}),
  'mapel': ('Mapel & jadwal', {'absenKelas', 'nilaiMapel', 'jadwal', 'izinGuru', 'silabus'}),
  'asrama': ('Asrama & kesantrian', {'mutabaah', 'motd', 'mutLibur', 'izin', 'bap', 'raporCatatan', 'kesehatan', 'prestasi'}),
  'info': ('Kalender & info', {'kalender', 'pengumuman', 'dokumen', 'slide'}),
};
String _bidangCol(Object? c) => _bidang.entries.where((e) => e.value.$2.contains(c)).firstOrNull?.key ?? 'info';

/// Hak lihat riwayat orang lain: Admin & Mudir umum semua; Mudir pondok pondoknya; Wadir bidangnya.
String namaBidangJejak(Object? c) => _bidang[_bidangCol(c)]!.$1;
bool Function(Dok) bolehLihatJejak() => L.peranSaya.any(const ['server', 'admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains) ? _bolehLihat() : (_) => false;
bool Function(Dok) _bolehLihat() {
  final a = Data.aktif!, r = a.peran, mp = L.mudirPondok(r, a.mudirPondok);
  if (akunTinggi(r) || (mp != null && mp.length > 1)) return (_) => true;
  final cols = {
    if (r.contains('wadir_tahfidz')) ...{..._bidang['tahfidz']!.$2, 'halaqahEdit', 'santriEdit'},
    if (r.contains('wadir_kurikulum')) ...{..._bidang['mapel']!.$2, ..._bidang['info']!.$2},
  }, kes = r.contains('wadir_kesantrian') ? {..._bidang['asrama']!.$2, 'asramaEdit', 'santriEdit'} : const <String>{};
  return (x) => (mp != null && mp.contains(x['pondok'])) || cols.contains(x['col']) || (kes.contains(x['col']) && (a.pondok == null || x['pondok'] == a.pondok));
}

class LayarLogPerubahan extends StatefulWidget {
  const LayarLogPerubahan({super.key});

  @override
  State<LayarLogPerubahan> createState() => _LayarLogPerubahanState();
}

class _LayarLogPerubahanState extends State<LayarLogPerubahan> {
  late final awas = L.peranSaya.any(const ['server', 'admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains);
  late String f = awas ? 'semua' : 'saya';
  String q = '', bidang = '';
  int n = 60;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Riwayat perubahan',
        bantuan: 'logUbah',
        sub: () => f == 'semua' ? 'Siapa mengubah data apa dan kapan' : 'Yang menyangkut akun ini',
        kol: _induk,
        bawah: () => DeretPilih<String>(diKepala: true, isi: [if (awas) ('semua', 'Semua akun'), ('saya', 'Oleh saya'), ('lain', 'Saya dikoreksi')], nilai: f, pilih: (v) => setState(() { f = v; n = 60; })),
        isi: (_) => Data.aktif!.akunSaja ? const [Keadaan('Riwayat perubahan hanya dibuka Akun Server.', ikon: Icons.lock_outline)] : [
          KotakCari(petunjuk: 'Cari nama santri, ustadz, atau isi data', ubah: (v) => setState(() => q = v)),
          PilihPil<String>(isi: [('', 'Semua data'), for (final e in _bidang.entries) (e.key, e.value.$1)], nilai: bidang, pilih: (v) => setState(() => bidang = v)),
          const SizedBox(height: 12),
          DaftarSekali(
            muat: () => Data.terbaru('log', 'ts', 600),
            isi: (context, semua, _) {
              final aku = Data.aktif!.id, lihat = awas ? _bolehLihat() : (Dok _) => false, k = q.trim().toLowerCase();
              bool milik(Dok x) => x['oleh'] != aku && (x['pemilik'] == aku || (x['data'] is Map && [(x['data'] as Map)['guru'], (x['data'] as Map)['oleh'], (x['data'] as Map)['pencatat']].contains(aku)));
              final l = [
                for (final x in semua)
                  if ((f == 'semua' ? lihat(x) || x['oleh'] == aku || milik(x) : f == 'lain' ? milik(x) : x['oleh'] == aku) && (bidang.isEmpty || _bidangCol(x['col']) == bidang))
                    if (k.isEmpty || '${x['ket']} ${namaPelaku(x['oleh'])} ${ada(x['santri']) ? L.namaSantri(x['santri']) : ''}'.toLowerCase().contains(k)) x
              ];
              final hari = <String, List<Dok>>{};
              for (final x in l.take(n)) {
                (hari[L.tglWib(x['ts'])] ??= []).add(x);
              }
              return [
                if (l.isEmpty) Keadaan(q.isNotEmpty || bidang.isNotEmpty ? 'Tidak ada perubahan yang cocok.' : f == 'lain' ? 'Belum ada input Anda yang dikoreksi akun lain.' : 'Belum ada perubahan data yang tercatat.', ikon: Icons.assignment_outlined),
                for (final e in hari.entries)
                  Kartu(judul: e.key == L.today() ? 'Hari ini' : L.fmtTgl(e.key), anak: [
                    for (final x in e.value)
                      BarisDaftar(
                        judul: '${x['oleh'] == aku ? 'Anda' : namaPelaku(x['oleh'])} ${const {'hapus': 'menghapus', 'tambah': 'menambah'}[x['aksi']] ?? 'mengubah'} ${ada(x['ket']) ? x['ket'] : x['col']}',
                        ket: L.fmtJam(x['ts']),
                        ikon: x['aksi'] == 'hapus' ? Icons.delete_outline : x['aksi'] == 'tambah' ? Icons.add : Icons.edit_outlined,
                        ketuk: () => lembarJejak(context, x),
                      ),
                  ]),
                if (l.length > n) TextButton(onPressed: () => setState(() => n += 60), child: const Text('Tampilkan lebih banyak')),
                if (semua.length >= 600) const Catatan('Menampilkan 600 perubahan terakhir. Yang lebih lama ada di web.'),
              ];
            },
          ),
        ],
      );
}

// ================= LAPORAN KONTEN =================
class LayarLaporanKonten extends StatelessWidget {
  const LayarLaporanKonten({super.key});

  static const _sebut = {'story': 'Story', 'komentar': 'Komentar', 'nama': 'Nama di peringkat kuis'};
  String _dari(Object? o) => !ada(o) ? 'Tidak diketahui' : '$o'.startsWith('w_') ? 'Wali ${L.namaSantri('$o'.substring(2))}' : L.pendek(o);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Laporan konten',
        bantuan: 'laporanIsi',
        kol: const [..._induk, 'story', 'kabarKomen'],
        isi: (_) => [
          if (!KabarData.pengurus)
            const Keadaan('Halaman ini khusus Akun Server dan Mudir.', ikon: Icons.lock_outline)
          else
            DaftarSekali(
              muat: () => Data.terbaru('laporIsi', 'ts', 200),
              isi: (context, l, segar) {
                final grup = <String, List<Dok>>{};
                for (final d in l) {
                  (grup['${d['jenis']}_${d['target']}'] ??= []).add(d);
                }
                Future<void> selesai(List<Dok> g, bool hapus) async {
                  final d = g.first, target = '${d['target']}';
                  if (hapus && !await tanya(context, d['jenis'] == 'nama' ? 'Hapus nama ini dari papan?' : d['jenis'] == 'story' ? 'Hapus story ini?' : 'Hapus komentar ini?', d['jenis'] == 'nama' ? 'Nama dan poinnya hilang dari papan. Bila ia main lagi, namanya bisa muncul kembali.' : 'Hilang untuk semua akun dan tidak bisa dikembalikan.', 'Hapus')) return;
                  if (!context.mounted) return;
                  final ok = await simpan(context, () async {
                    if (hapus && d['jenis'] == 'nama') {
                      final p = target.split('.');
                      await Simpan.buang(p.first == 'pondok' ? 'papanPondok' : 'papanUmum', p.skip(1).join('.'));
                    } else if (hapus) {
                      await Simpan.buang(d['jenis'] == 'story' ? 'story' : 'kabarKomen', target);
                    }
                    for (final x in g) {
                      await Simpan.buang('laporIsi', '${x['id']}');
                    }
                  }, hapus ? 'Isi dihapus dan laporan selesai' : 'Laporan ditutup, isinya tetap tampil');
                  if (ok) await segar();
                }

                return [
                  if (grup.isEmpty) const Keadaan('Belum ada komentar, story, atau nama yang dilaporkan.', ikon: Icons.check_circle_outline),
                  for (final g in grup.values)
                    Kartu(anak: [
                      Text(g.first['jenis'] == 'nama' ? 'Papan kuis' : _dari(g.first['dari']), style: const TextStyle(fontWeight: FontWeight.w700)),
                      Text('${_sebut[g.first['jenis']] ?? 'Komentar'}, dilaporkan ${waktuRelatif(g.first['ts'])}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                      if (ada(g.first['isi'])) Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text('${g.first['isi']}')),
                      for (final d in g) Text('• ${d['alasan']} dari ${d['nama']}', style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 10),
                      if (g.first['jenis'] == 'nama' || L.get(g.first['jenis'] == 'story' ? 'story' : 'kabarKomen', '${g.first['target']}') != null)
                        Row(children: [Expanded(child: OutlinedButton(onPressed: () => selesai(g, false), child: const Text('Biarkan'))), const SizedBox(width: 10), Expanded(child: FilledButton(style: FilledButton.styleFrom(backgroundColor: WarnaDasar.merah), onPressed: () => selesai(g, true), child: const Text('Hapus')))])
                      else ...[const Text('Isinya sudah tidak ada.', style: TextStyle(color: Warna.redup)), OutlinedButton(onPressed: () => selesai(g, false), child: const Text('Tutup laporan'))],
                    ]),
                ];
              },
            ),
        ],
      );
}
