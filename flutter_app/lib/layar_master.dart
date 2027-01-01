// Data Master (Admin): santri, akun guru, asrama, kelas (src/s_admin.js, src/s_gabung_admin.js).
import 'dart:convert';
import 'dart:math';

import 'package:image_picker/image_picker.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart' show pondokStaf;
import 'gaya.dart';
import 'kesantrian.dart' show waNomor;
import 'layar_atur_adzan.dart';
import 'layar_artikel.dart' show LayarArtikel;
import 'layar_kitab.dart' show LayarKoreksiKitab;
import 'layar_kurikulum.dart' show kelasSemua;
import 'layar_pendaftar.dart';
import 'layar_pengelolaan.dart';
import 'layar_profil.dart';
import 'layar_pemakaian.dart';
import 'layar_situs.dart';
import 'layar_tahun.dart';
import 'layar_unduh.dart';
import 'layar_video.dart' show LayarVideo;
import 'logika.dart' show sidik, sidikCocok;
import 'material.dart';
import 'peran.dart';
import 'pilih_santri.dart' show IsianPilihan;
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

typedef MenuMaster = ({IconData ikon, String nada, String judul, String ket, String cari, List<(String, Widget Function())> isi});

/// Isi aplikasi: dipegang Akun Server begitu akun itu aktif, sebelumnya Admin.
const _konten = {'Poster tamu', 'Slogan', 'Suara Adzan', 'Artikel Islami', 'Video Islami', 'Koreksi Kitab', 'Daftar tamu', 'Ulasan pengguna', 'Data Infaq', 'Pengguna', 'Galat', 'Biaya', 'Riwayat perubahan', 'Laporan konten'};

List<(String, List<MenuMaster>)> menuMaster() {
  final kt = Data.aktif?.konten ?? false, akunSaja = Data.aktif?.akunSaja ?? false;
  return [
    for (final (j, l) in _menuMaster(kt))
      if ([
        for (final m in l)
          if ([for (final x in m.isi) if ((kt || !_konten.contains(x.$1)) && !(akunSaja && x.$1 == 'Halaqah')) x] case final isi when isi.isNotEmpty)
            (ikon: m.ikon, nada: m.nada, judul: m.judul, ket: m.ket, cari: m.cari, isi: isi)
      ] case final baris when baris.isNotEmpty)
        (j, baris),
  ];
}

/// Satu isi langsung dibuka; lebih dari satu dipilih dulu di lembar.
void bukaMaster(BuildContext context, MenuMaster m) => m.isi.length == 1
    ? buka<void>(context, m.isi.first.$2())
    : lembar<void>(context, m.judul, (c, _) => [for (final (t, f) in m.isi) BarisDaftar(key: Key('master-$t'), judul: t, ikon: m.ikon, ketuk: () { Navigator.pop(c); buka<void>(context, f()); })]);

/// Menu Beranda Akun Server yang isinya sama dengan baris Data Master.
bool bukaKonten(BuildContext context, String judul) {
  final m = [for (final (_, l) in menuMaster()) for (final x in l) if (x.judul == judul) x].firstOrNull;
  if (m != null) bukaMaster(context, m);
  return m != null;
}

/// Tab Pantauan Akun Server (web: Pantauan & Riwayat).
class LayarPantauServer extends StatelessWidget {
  const LayarPantauServer({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pantauan & Riwayat',
        bantuan: 'pantau',
        sub: () => 'Pengguna, galat, biaya, riwayat, laporan',
        kol: const ['staffEdit'],
        isi: (context) => [
          GrupBaris([
            BarisMenu(key: const Key('pantau-pengguna'), judul: 'Pengguna', ket: 'Siapa saja yang membuka aplikasi', ikon: Icons.group_outlined, nada: 'green', ketuk: () => buka<void>(context, const LayarPantauPengguna())),
            BarisMenu(key: const Key('pantau-galat'), judul: 'Galat', ket: 'Kesalahan aplikasi di HP pengguna', ikon: Icons.warning_amber_rounded, nada: 'red', ketuk: () => buka<void>(context, const LayarPantauGalat())),
            BarisMenu(key: const Key('pantau-biaya'), judul: 'Biaya', ket: 'Tagihan Google, database, dan AI', ikon: Icons.bar_chart, nada: 'blue', ketuk: () => buka<void>(context, const LayarPantauBiaya())),
            BarisMenu(judul: 'Riwayat perubahan', ket: 'Siapa mengubah data apa dan kapan', ikon: Icons.history, nada: 'gold', ketuk: () => buka<void>(context, const LayarLogPerubahan())),
            BarisMenu(judul: 'Laporan konten', ket: 'Komentar dan story yang dilaporkan', ikon: Icons.flag_outlined, nada: 'purple', ketuk: () => buka<void>(context, const LayarLaporanKonten())),
          ]),
        ],
      );
}

List<(String, List<MenuMaster>)> _menuMaster(bool kt) => [
      ('Santri & akun', [
        (ikon: Icons.group_outlined, nada: 'green', judul: 'Santri', ket: 'Tambah, ubah, dan kode akses wali', cari: 'data santri wali kode kelas pindah keluarkan', isi: [('Santri', () => const LayarSantriAdmin())]),
        (ikon: Icons.assignment_ind_outlined, nada: 'gold', judul: 'Pendaftar Santri Baru', ket: 'Isian, bukti transfer, dan berkas', cari: 'psb ppdb pendaftaran formulir calon santri bukti transfer', isi: [('Pendaftar Santri Baru', () => const LayarPendaftar())]),
        (ikon: Icons.person_outline, nada: 'blue', judul: 'Akun', ket: 'Kelola guru dan daftar semua akun', cari: 'ustadz peran jabatan sandi username wali guru cara masuk', isi: [('Kelola guru', () => const LayarAkunAdmin()), ('Daftar akun', () => const LayarDaftarAkun()), if (!kt) ('Pemakaian akun', () => const LayarPemakaianAkun())]),
        (ikon: Icons.download_outlined, nada: 'slate', judul: 'Unduh ke Excel', ket: 'Santri, ustadz, alumni, dan lainnya', cari: 'xlsx ekspor data spreadsheet', isi: [('Unduh ke Excel', () => const LayarUnduhData())]),
        (ikon: Icons.event_repeat_outlined, nada: 'gold', judul: 'Akhir Tahun', ket: 'Naik kelas, tutup tahun, arsip', cari: 'naik lulus akhir tahun ajaran alumni pindah keluar', isi: [('Kenaikan kelas', () => const LayarNaikKelas()), ('Tutup tahun', () => const LayarTutupTahun()), ('Arsip santri', () => const LayarArsip())]),
      ]),
      ('Asrama & hafalan', [
        (ikon: Icons.home_outlined, nada: 'teal', judul: 'Asrama & Kelas', ket: 'Asrama, halaqah, dan kelas', cari: 'musyrif wali asrama guru tahfidz', isi: [('Asrama', () => const LayarAsramaAdmin()), ('Halaqah', () => const LayarHalaqah()), ('Kelas', () => const LayarKelasAdmin())]),
        (ikon: Icons.track_changes, nada: 'green', judul: 'Hafalan', ket: 'Data awal dan target hafalan', cari: 'juz sebelum masuk semester', isi: [('Data awal hafalan', () => const LayarDataAwal()), ('Target hafalan', () => const LayarTargetHafalan())]),
      ]),
      ('Tamu & aplikasi', [
        (ikon: Icons.image_outlined, nada: 'purple', judul: 'Poster & Slogan', ket: 'Poster halaman tamu dan slogan', cari: 'banner slide psb beranda motto kalimat motivasi penyemangat kinerja', isi: [('Poster tamu', () => const LayarPosterTamu()), ('Slogan', () => const LayarSlogan())]),
        (ikon: Icons.volume_up_outlined, nada: 'green', judul: 'Suara Adzan', ket: 'Rekaman untuk semua akun', cari: 'azan muadzin rekaman sholat subuh', isi: [('Suara Adzan', () => const LayarAturAdzan())]),
        (ikon: Icons.article_outlined, nada: 'teal', judul: 'Artikel Islami', ket: 'Tambah atau hapus tautan artikel', cari: 'tautan bacaan', isi: [('Artikel Islami', () => const LayarArtikel())]),
        (ikon: Icons.play_circle_outline, nada: 'blue', judul: 'Video Islami', ket: 'Tambah atau sembunyikan video', cari: 'tautan kajian', isi: [('Video Islami', () => const LayarVideo())]),
        (ikon: Icons.flag_outlined, nada: 'gold', judul: 'Koreksi Kitab', ket: 'Laporan salah ketik dari pembaca', cari: 'salah ketik harakat', isi: [('Koreksi Kitab', () => const LayarKoreksiKitab())]),
        (ikon: Icons.forum_outlined, nada: 'teal', judul: 'Tamu & Ulasan', ket: 'Daftar tamu dan penilaian aplikasi', cari: 'pengunjung bintang penilaian', isi: [('Daftar tamu', () => const LayarTamu()), ('Ulasan pengguna', () => const LayarUlasanAdmin())]),
        (ikon: Icons.favorite_border, nada: 'green', judul: 'Data Infaq', ket: 'Pemberi, konfirmasi, dan pendapatan', cari: 'donasi pendapatan qris pemberi uang', isi: [('Data Infaq', () => const LayarInfaqAdmin())]),
        (ikon: Icons.shield_outlined, nada: 'blue', judul: 'Pantauan & Riwayat', ket: 'Pengguna, galat, biaya, riwayat', cari: 'pengguna aktif galat biaya hp log siapa mengubah komentar story dilaporkan', isi: [('Pengguna', () => const LayarPantauPengguna()), ('Galat', () => const LayarPantauGalat()), ('Biaya', () => const LayarPantauBiaya()), ('Riwayat perubahan', () => const LayarLogPerubahan()), ('Laporan konten', () => const LayarLaporanKonten())]),
      ]),
    ];

class LayarMaster extends StatefulWidget {
  const LayarMaster({super.key});

  @override
  State<LayarMaster> createState() => _LayarMasterState();
}

class _LayarMasterState extends State<LayarMaster> {
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Data Master',
        bantuan: 'dataMaster',
        sub: () => 'Admin · ${Data.aktif!.nama}',
        kol: kolInduk2,
        isi: (context) {
          final x = q.trim().toLowerCase(), menu = menuMaster();
          final cocok = [for (final (_, l) in menu) for (final m in l) for (final (t, f) in m.isi) if ('${m.judul} $t ${m.cari}'.toLowerCase().contains(x)) (m: m, t: t, f: f)];
          return [
            Kartu(anak: [DeretAngka([('Santri', '${L.daftarSantri.length}', null, 'green'), ('Asrama', '${L.daftarAsrama.length}', null, 'blue'), ('Akun guru', '${L.daftarStaf.length}', null, 'gold')])]),
            KotakCari(petunjuk: 'Cari menu', ubah: (v) => setState(() => q = v)),
            if (x.isNotEmpty)
              Kartu(anak: [if (cocok.isEmpty) const Keadaan('Menu tidak ditemukan.'), for (final c in cocok) BarisDaftar(judul: c.t, ket: 'Di menu ${c.m.judul}', ikon: c.m.ikon, ketuk: () => buka<void>(context, c.f()))])
            else
              for (final (j, l) in menu) ...[LabelBagian(j), GrupBaris([for (final m in l) BarisMenu(key: Key('master-${m.judul}'), judul: m.judul, ket: m.ket, ikon: m.ikon, nada: m.nada, ketuk: () => bukaMaster(context, m))])],
            const Catatan('Impor dokumen dengan AI dipakai lewat web di komputer.'),
          ];
        },
      );
}

// ================= SANTRI =================
class LayarSantriAdmin extends StatefulWidget {
  const LayarSantriAdmin({super.key, this.asrama, this.kelas});
  final String? asrama, kelas;

  @override
  State<LayarSantriAdmin> createState() => _LayarSantriAdminState();
}

class _LayarSantriAdminState extends State<LayarSantriAdmin> {
  late String kelas = widget.kelas ?? 'all';
  String q = '';

  List<Dok> get _list => [for (final s in L.daftarSantri) if ((widget.asrama == null || s['asrama'] == widget.asrama) && (kelas == 'all' || s['kelas'] == kelas) && '${s['nama']}'.toLowerCase().contains(q.trim().toLowerCase())) s];

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Data Santri',
        bantuan: 'santriAdmin',
        sub: () => widget.asrama != null ? 'Asrama ${L.asrama(widget.asrama)?['nama'] ?? ''}' : '${_list.length} santri',
        kol: kolInduk2,
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('all', 'Semua'), ('7', 'Kls 7'), ('8', 'Kls 8'), ('9A', '9A'), ('9B', '9B')], nilai: kelas, pilih: (v) => setState(() => kelas = v)),
        aksi: () => TombolUtama(key: const Key('santri-baru'), teks: 'Tambah santri', ikon: Icons.add, ketuk: () => buka<void>(context, LayarSantriEdit(asrama: widget.asrama))),
        isi: (context) {
          final list = _list;
          Widget baris(Dok s) => BarisDaftar(
                key: Key('santri-${s['id']}'),
                depan: FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}'),
                judul: '${s['nama']}',
                ket: 'Kelas ${s['kelas']}${ada(s['panggilan']) ? ' · ${s['panggilan']}' : ''}${ada(s['hpWali']) ? ' · WA terisi' : ''}',
                ketuk: () => buka<void>(context, LayarSantriEdit(id: '${s['id']}')),
              );
          return [
            KotakCari(petunjuk: 'Cari nama santri', ubah: (v) => setState(() => q = v)),
            if (list.isEmpty) const Keadaan('Tidak ada santri yang cocok.', ikon: Icons.group_outlined),
            for (final p in const ['29', '21'])
              for (final a in [...L.daftarAsrama, null])
                if ([for (final s in list) if (L.pondokSantriDok(s) == p && L.asrama(s['asrama'])?['id'] == a?['id']) s] case final l when l.isNotEmpty) Kartu(judul: '${a == null ? 'Tanpa asrama' : 'Asrama ${a['nama']}'} (${l.length})', kanan: Pil('Pondok $p', nada: 'muted'), anak: [for (final s in l) baris(s)]),
          ];
        },
      );
}

class LayarSantriEdit extends StatefulWidget {
  const LayarSantriEdit({super.key, this.id, this.asrama});
  final String? id, asrama;

  @override
  State<LayarSantriEdit> createState() => _LayarSantriEditState();
}

class _LayarSantriEditState extends State<LayarSantriEdit> {
  late final String id = widget.id ?? idBaru('s');
  Dok? f;
  bool panggilanDitulis = false;
  String? foto;
  late final String akhir = kodeFormatBaru(_lama?['kode']) ? '${_lama!['kode']}'.substring('${_lama!['kode']}'.length - 3) : acak3();
  Dok? get _lama => widget.id == null ? null : L.get('santriEdit', id);

  void _siapkan() {
    if (f != null) return;
    final s = _lama;
    f = {'nama': '', 'kelas': '7', 'asrama': widget.asrama ?? 'a1', ...?s};
    panggilanDitulis = ada(s?['panggilan']);
    if (!panggilanDitulis) f!['panggilan'] = tebakPanggilan(f!['nama']);
    if ('${f!['hpWali'] ?? ''}'.startsWith('62')) f!['hpWali'] = '0${'${f!['hpWali']}'.substring(2)}';
  }

  String get _panggilan => ada(f!['panggilan']) && '${f!['panggilan']}'.trim().isNotEmpty ? '${f!['panggilan']}'.trim() : tebakPanggilan(f!['nama']);
  String get _kode => '${kodeHitung({...f!, 'panggilan': _panggilan})}$akhir';

  Future<void> _simpan() async {
    final d = f!, nama = '${d['nama']}'.trim(), hp = '${d['hpWali'] ?? ''}'.trim();
    if (nama.isEmpty) return pesan(context, 'Nama lengkap belum diisi.');
    if (hp.isNotEmpty && waNomor(hp).isEmpty) return pesan(context, 'No. WA wali belum benar. Contoh: 0812 3456 7890');
    final lahir = ada(d['lahir']), lama = _lama;
    if (lahir && L.daftarSantri.any((s) => s['id'] != id && kodeAkses(s) == _kode)) return pesan(context, 'Kode akses sama dengan santri lain. Bedakan nama panggilannya.');
    // halaqah ikut wali asrama yang baru, kecuali santri sengaja ditempatkan di halaqah lain
    final asal = L.halaqahDari(L.asrama(lama?['asrama'])?['musyrif'])?['id'], baru = L.halaqahDari(L.asrama(d['asrama'])?['musyrif'])?['id'];
    final hq = ada(d['halaqah']) && !(asal != null && d['halaqah'] == asal && d['asrama'] != lama?['asrama']) ? d['halaqah'] : baru;
    final isi = <String, dynamic>{
      ...?lama,
      'nama': nama,
      'panggilan': _panggilan,
      'kelas': d['kelas'],
      'asrama': d['asrama'],
      'nis': '${d['nis'] ?? ''}'.trim(),
      'hpWali': hp.replaceAll(RegExp(r'\D'), ''),
      'ayah': '${d['ayah'] ?? ''}'.trim(),
      'ibu': '${d['ibu'] ?? ''}'.trim(),
      if (lahir) 'lahir': d['lahir'],
      if (lahir) 'kode': _kode,
      if (lama == null) 'wali': '${hurufKode(_panggilan).isEmpty ? 'santri' : hurufKode(_panggilan)}${10 + Random().nextInt(89)}',
    }..remove('id');
    hq == null ? isi.remove('halaqah') : isi['halaqah'] = hq;
    if (!lahir) isi.remove('kode');
    final kunciLama = lama == null ? const <String>[] : kunciWali(lama), penuh = {...isi, 'id': id};
    final ok = await simpan(context, () async {
      await Simpan.tulis('santriEdit', id, isi, ket: lama == null ? 'Santri baru $nama' : 'Data santri $nama', catatBaru: true);
      await Simpan.selaraskanSantri(id, kunciLama: kunciLama, kunciBaru: kunciWali(penuh), ringkas: ringkasSantri(penuh));
      if (foto != null) {
        final p = {...?await Data.satu('profil', 's_$id')}..removeWhere((k, _) => const {'id', 'fotoBadan', 'fotoMasker', 'posterGagal'}.contains(k));
        await Simpan.tulis('profil', 's_$id', {...p, 'foto': foto, 'ts': DateTime.now().millisecondsSinceEpoch});
        await Data.fotoProfil('s_$id', ulang: true);
      }
    }, lama == null ? 'Santri ditambahkan${lahir ? '. Sandi wali: ${kodeHitung(penuh)}' : ''}' : 'Data santri diperbarui.');
    if (ok && mounted) Navigator.pop(context);
  }

  Future<void> _pilihFoto() async {
    try {
      final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 640, maxHeight: 640, imageQuality: 78);
      if (x == null) return;
      final b = await x.readAsBytes();
      if (b.length > 420000) return mounted ? pesan(context, 'Fotonya terlalu besar. Pilih foto lain.') : null;
      if (mounted) setState(() => foto = 'data:image/jpeg;base64,${base64Encode(b)}');
    } catch (_) {
      if (mounted) pesan(context, 'Foto belum bisa dibuka. Coba foto lain.');
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.id == null ? 'Tambah santri' : 'Ubah data santri',
        kol: kolInduk2,
        aksi: () => TombolUtama(key: const Key('simpan-santri'), teks: 'Simpan', ketuk: _simpan),
        isi: (context) {
          _siapkan();
          final d = f!, lahir = ada(d['lahir']), kembar = lahir ? L.daftarSantri.where((s) => s['id'] != id && kodeAkses(s) == _kode).firstOrNull : null;
          void isi(String k, Object? v) => setState(() => d[k] = v);
          Widget teks(String k, String label, {String? petunjuk, String? contoh, bool angka = false}) => IsianTeks(key: Key('isi-$k'), label: label, nilai: '${d[k] ?? ''}', petunjuk: petunjuk, contoh: contoh, angka: angka, ubah: (v) => isi(k, v));
          return [
            Kartu(anak: [
              Row(children: [
                FotoAkun(id: 's_$id', nama: '${d['nama']}', ukuran: 72, foto: foto, lihat: true),
                const SizedBox(width: 14),
                Expanded(child: TombolUtama(teks: 'Pilih foto', ikon: Icons.photo_camera_outlined, garis: true, ketuk: _pilihFoto)),
              ]),
              const SizedBox(height: 8),
              const Text('Pakai foto setengah badan yang jelas. Latar foto untuk poster kabar dihapus otomatis lewat web.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
            Kartu(judul: 'Data santri', anak: [
              IsianTeks(
                key: const Key('isi-nama'),
                label: 'Nama lengkap',
                nilai: '${d['nama']}',
                ubah: (v) => setState(() {
                  d['nama'] = v;
                  if (!panggilanDitulis) d['panggilan'] = tebakPanggilan(v);
                }),
              ),
              IsianTeks(
                key: ValueKey('isi-panggilan${panggilanDitulis ? '' : d['panggilan']}'),
                label: 'Nama panggilan',
                petunjuk: 'Dipakai untuk sandi wali. Contoh: Ahmad Fulan bin Fulan jadi Fulan',
                nilai: '${d['panggilan'] ?? ''}',
                ubah: (v) {
                  panggilanDitulis = true;
                  isi('panggilan', v);
                },
              ),
              teks('nis', 'NIS', petunjuk: 'Username wali, juga tampil di rapor', angka: true),
              IsianTanggal(label: 'Tanggal lahir', nilai: '${d['lahir'] ?? ''}', dari: '2005-01-01', sampai: L.today(), petunjuk: lahir ? 'Untuk sandi wali' : 'Belum diisi', ubah: (v) => isi('lahir', v)),
              teks('hpWali', 'No. WA wali', contoh: '0812 3456 7890', petunjuk: 'Nomor aktif Bunda/Wali. Biodata lain diisi wali di akunnya.', angka: true),
              teks('ayah', 'Nama ayah'),
              teks('ibu', 'Nama ibu'),
              if (lahir) BarisNilai('Masuk wali', 'NIS ${nisSantri(d).isEmpty ? '—' : nisSantri(d)}\nsandi ${kodeHitung({...d, 'panggilan': _panggilan})}'),
              if (kembar != null) Perhatian('Kode akses sudah dipakai ${kembar['nama']}. Bedakan nama panggilannya.'),
            ]),
            Kartu(judul: 'Penempatan', anak: [
              IsianPilihan(label: 'Kelas', nilai: '${d['kelas']}', isi: [for (final k in kelasSemua) (k, 'Kelas $k', '')], pilih: (v) => isi('kelas', v)),
              IsianPilihan(label: 'Asrama', nilai: '${d['asrama']}', isi: [for (final a in L.daftarAsrama) ('${a['id']}', '${a['nama']}', 'Pondok ${a['pondok']}')], pilih: (v) => isi('asrama', v)),
              IsianPilihan(label: 'Halaqah tahfidz', petunjuk: 'Bawaan ikut wali asrama; bisa dipindah ke halaqah guru lain', nilai: '${d['halaqah'] ?? ''}', isi: [('', 'Ikut halaqah asrama', ''), for (final h in L.daftarHalaqah) ('${h['id']}', '${h['nama']}', '')], pilih: (v) => isi('halaqah', v)),
              const Text('Saat santri pindah asrama, halaqah, atau kelas, datanya ikut pindah dan riwayat tetap tersimpan.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
            if (widget.id != null) TombolUtama(teks: 'Keluarkan santri', ikon: Icons.logout, garis: true, merah: true, ketuk: () async { if (await lembarKeluarkan(context, id) == true && context.mounted) Navigator.pop(context); }),
          ];
        },
      );
}

// ================= ASRAMA & KELAS =================
class LayarAsramaAdmin extends StatelessWidget {
  const LayarAsramaAdmin({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Asrama',
        bantuan: 'asramaAdmin',
        sub: () => '${L.daftarAsrama.length} asrama di 2 pondok',
        kol: kolInduk2,
        isi: (context) => [
          for (final p in const ['29', '21'])
            Kartu(judul: 'Pondok $p', anak: [
              for (final a in L.daftarAsrama)
                if (a['pondok'] == p) BarisDaftar(judul: '${a['nama']}', ket: '${L.staf(a['musyrif'])?['nama'] ?? 'Belum ada wali asrama'} · ${L.santriAsrama(a['id']).length} santri', ketuk: () => buka<void>(context, LayarSantriAdmin(asrama: '${a['id']}'))),
            ]),
          const Catatan('Wali asrama diganti di Data Master, Akun, Kelola guru: ketuk namanya lalu pilih asrama binaan.'),
        ],
      );
}

class LayarKelasAdmin extends StatelessWidget {
  const LayarKelasAdmin({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kelas',
        bantuan: 'kelasAdmin',
        sub: () => 'Semester ${L.semesterKini().nama.toLowerCase()} ${L.tp}',
        kol: const [...kolInduk2, 'kalender'],
        isi: (context) => [
          for (final p in const ['29', '21'])
            Kartu(judul: 'Pondok $p', anak: [for (final k in kelasSemua) if (pondokKelas(k) == p) BarisDaftar(judul: 'Kelas $k', ket: '${L.santriKelas(k).length} santri', ikon: Icons.grid_view_outlined, ketuk: () => buka<void>(context, LayarSantriAdmin(kelas: k)))]),
        ],
      );
}

// ================= AKUN GURU =================
String sandiReset(Dok s) {
  final w = '${ada(s['pendek']) ? s['pendek'] : s['nama'] ?? ''}'.replaceFirst(RegExp(r'^\s*(ust(adz|adzah|dzh|dz)?|ustazah|miss|mr|mrs|bu|pak)\.?\s+', caseSensitive: false), '').trim().split(RegExp(r'\s+')).first;
  return '${hurufKode(w).isNotEmpty ? hurufKode(w) : ada(s['username']) ? s['username'] : 'guru'}123';
}

class LayarAkunAdmin extends StatefulWidget {
  const LayarAkunAdmin({super.key});

  @override
  State<LayarAkunAdmin> createState() => _LayarAkunAdminState();
}

/// Sesudah Akun Server aktif, akun Admin dan Server hanya diatur Server.
bool _kunciAkun(Dok s) => serverAktif && !L.peranSaya.contains('server') && akunTinggi(L.peran(s));

class _LayarAkunAdminState extends State<LayarAkunAdmin> {
  bool get _server => L.peranSaya.contains('server');

  /// Selama Akun Server belum pernah masuk: Admin membuatnya di sini (web v25.9).
  Widget _kartuServer(BuildContext context, Dok? ada) => Kartu(judul: 'Akun Server', anak: [
        Text(ada != null ? 'Akun ${ada['username']} sudah dibuat dan aktif saat pertama kali dipakai masuk.' : 'Pemegang aplikasi: konten, pantauan, infaq, dan akun Admin. Begitu akun ini dipakai masuk, menu itu pindah dari Admin ke Akun Server.', style: const TextStyle(fontSize: 13.5, height: 1.5)),
        const SizedBox(height: 10),
        TombolUtama(key: const Key('akun-server'), teks: ada != null ? 'Ganti kata sandinya' : 'Buat Akun Server', ikon: ada != null ? Icons.lock_outline : Icons.shield_outlined, garis: true, ketuk: () => buka<void>(context, ada != null ? LayarAkunEdit(id: '${ada['id']}') : const LayarAkunEdit(peran: 'server'))),
      ]);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: _server ? 'Akun Admin' : 'Guru & Akun',
        bantuan: 'akunAdmin',
        sub: () => _server ? 'Membuat, mencabut, dan mengganti sandi Admin' : '${L.daftarStaf.length} akun guru dan pengurus aktif',
        kol: const [...kolInduk2, 'akun'],
        aksi: () => TombolUtama(key: const Key('akun-baru'), teks: _server ? 'Tambah akun Admin' : 'Tambah akun guru', ikon: Icons.add, ketuk: () => buka<void>(context, LayarAkunEdit(peran: _server ? 'admin' : 'guru_mapel'))),
        isi: (context) {
          final l = [for (final s in L.all('staffEdit')) if (_server || !akunSistem(L.peran(s))) s]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
          String pd(Dok s) => switch (pondokStaf(s)) { [final p] => p, _ => '' };
          bool dihapus(Dok s) => s['hapus'] == true || L.get('akun', '${s['username']}')?['hapus'] == true;
          return [
            Petunjuk('Ketuk akun untuk mengubah nama, username, peran, mapel yang diajar, atau asrama binaan. ${_server ? 'Untuk menjadikan ustadz sebagai Admin, buka akunnya lalu pilih peran Admin.' : serverAktif ? 'Akun Admin dibuat dan dihapus oleh Akun Server.' : 'Akun hanya dibuat dan dihapus oleh Admin.'}'),
            if (!_server && !serverAktif) _kartuServer(context, [for (final s in L.all('staffEdit')) if (L.peran(s).contains('server') && !dihapus(s)) s].firstOrNull),
            for (final (p, t) in _server ? const [('tinggi', 'Server dan Admin'), ('lain', 'Ustadz dan pengurus')] : const [('29', 'Pondok 29'), ('21', 'Pondok 21'), ('', 'Semua pondok')])
              if ([for (final s in l) if ((_server ? (akunTinggi(L.peran(s)) ? 'tinggi' : 'lain') : pd(s)) == p) s] case final x when x.isNotEmpty)
                Kartu(judul: '$t (${x.length})', anak: [
                  for (final s in x)
                    BarisDaftar(
                      key: Key('akun-${s['id']}'),
                      depan: FotoAkun(id: '${s['id']}', nama: '${s['nama']}'),
                      judul: '${s['nama']}',
                      ket: 'username ${s['username'] ?? '—'}${dihapus(s) ? ' · akun dihapus' : ''}',
                      bawah: Wrap(spacing: 6, runSpacing: 6, children: [for (final j in jabatanStaf(s)) Pil(j, nada: 'blue')]),
                      kanan: dihapus(s) && !_kunciAkun(s) ? TextButton(onPressed: () => _pulihkan(s), child: const Text('Pulihkan')) : null,
                      ketuk: dihapus(s) ? null : () => buka<void>(context, LayarAkunEdit(id: '${s['id']}')),
                    ),
                ]),
            if (!_server) const Kartu(judul: 'Akun wali santri', anak: [Text('Setiap santri punya satu akun wali. Username memakai NIS, kata sandi memakai nama panggilan dan tanggal lahir santri (tanggal, bulan, dua angka tahun). Contoh: Fulan, lahir 1 Januari 2012, sandinya fulan010112. Tanggal lahir dan NIS diisi di Data Santri. Akun wali otomatis tertutup saat santri dikeluarkan.', style: TextStyle(fontSize: 13.5, height: 1.5))]),
          ];
        },
      );

  Future<void> _pulihkan(Dok s) => simpan(context, () async {
        final u = '${s['username']}';
        await Simpan.tulis('akun', u, {'hapus': Simpan.hapusKolom, 'nonaktif': Simpan.hapusKolom}, gabung: true);
        await Simpan.tulis('staffEdit', '${s['id']}', {'hapus': Simpan.hapusKolom, 'nonaktif': Simpan.hapusKolom}, gabung: true);
        await Simpan.catat('ubah', 'akun', u, 'Akun ${s['nama']} dipulihkan');
      }, 'Akun dipulihkan');
}

const _peranBoleh = ['yayasan', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'guru_tahfidz', 'musyrif', 'guru_mapel', 'petugas_kesehatan', 'admin', 'server'];

class LayarAkunEdit extends StatefulWidget {
  const LayarAkunEdit({super.key, this.id, this.peran = 'guru_mapel'});
  final String? id;

  /// Peran awal akun yang baru dibuat.
  final String peran;

  @override
  State<LayarAkunEdit> createState() => _LayarAkunEditState();
}

class _LayarAkunEditState extends State<LayarAkunEdit> {
  late final String id = widget.id ?? idBaru('g').toLowerCase();
  Dok? f;
  Set<String> peran = {};
  Set<(String, String)> ajar = {};
  String asrama = '', sandi = '';
  Dok get _lama => L.get('staffEdit', id) ?? const {};
  bool get baru => widget.id == null;

  void _siapkan() {
    if (f != null) return;
    f = {'nama': '', 'pendek': '', 'username': '', 'pondok': '29', ..._lama};
    peran = baru ? {widget.peran} : L.peran(_lama).toSet();
    ajar = L.ajar(_lama).toSet();
    asrama = '${L.asramaDari(id)?['id'] ?? ''}';
    if ('${f!['hp'] ?? ''}'.startsWith('62')) f!['hp'] = '0${'${f!['hp']}'.substring(2)}';
  }

  String get _un => '${f!['username'] ?? ''}'.trim().toLowerCase();
  String get _bawaan => sandiReset(f!);
  bool get _ganti => !baru && _un != _lama['username'];
  Dok? get _asrLama => baru ? null : L.asramaDari(id);
  String get _asrBaru => peran.contains('musyrif') ? asrama : '';
  bool get _srv => peran.contains('server');
  bool get _jadiServer => _srv && !L.peran(_lama).contains('server');
  bool get _kunci => !baru && _kunciAkun(_lama);

  List<String> get _pilihanPeran {
    if (L.peranSaya.contains('server')) return _peranBoleh;
    if (_srv && !_kunci) return const ['server'];
    return [for (final r in _peranBoleh) if (r != 'server' && !(r == 'admin' && serverAktif)) r];
  }

  String? get _salah {
    final d = f!, saya = id == Data.aktif!.id;
    if ('${d['nama']}'.trim().isEmpty) return 'Nama wajib diisi.';
    if ('${d['hp'] ?? ''}'.trim().isNotEmpty && waNomor(d['hp']).isEmpty) return 'Nomor WhatsApp belum benar. Contoh: 0812 3456 7890';
    if (_srv && (_jadiServer || _ganti) && sandi.isEmpty) return 'Isi kata sandi untuk Akun Server.';
    if (_srv && sandi.isNotEmpty && (sandi.length < 10 || !sandi.contains(RegExp('[A-Za-z]')) || !sandi.contains(RegExp('[0-9]')))) return 'Kata sandi Akun Server minimal 10 karakter, gabungan huruf dan angka.';
    if (sandi.isNotEmpty && sandi.length < 6) return 'Kata sandi minimal 6 karakter.';
    if (!RegExp(r'^[a-z0-9]{3,20}$').hasMatch(_un)) return 'Username 3–20 huruf kecil/angka tanpa spasi.';
    if (L.all('staffEdit').any((s) => s['id'] != id && s['username'] == _un) || L.daftarSantri.any((s) => s['wali'] == _un)) return 'Username sudah dipakai.';
    if (peran.isEmpty) return 'Pilih minimal satu peran.';
    if (saya && L.peran(_lama).contains('admin') && !peran.contains('admin')) return 'Anda tidak bisa mencabut peran Admin dari akun sendiri.';
    if (saya && L.peran(_lama).contains('server') && !_srv) return 'Anda tidak bisa mencabut peran Server dari akun sendiri.';
    if (_asrLama != null && _asrBaru.isEmpty) return '${_asrLama!['nama']} akan tanpa wali asrama. Pilih asrama pengganti, atau tetapkan guru lain untuk ${_asrLama!['nama']} dulu.';
    return null;
  }

  /// Menulis sidik sandi baru; sesi HP ini ikut diperbarui bila akunnya sendiri.
  /// [kuat]: Akun Server disimpan sebagai sidik dari sidiknya (lihat [sidikCocok]). [tk]: penanda akun yang sandinya hanya diatur Server.
  Future<void> _tulisSandi(String u, String pw, {Dok? dari, bool kuat = false, String tk = ''}) async {
    final o = {...?dari}..removeWhere((k, _) => const {'id', 'email', 'menungguReset', 'kuat', 'tk'}.contains(k)), h = sidik('$u:$pw');
    await Simpan.tulis('akun', u, {...o, 'hash': sidikCocok(h, kuat), if (kuat) 'kuat': true, if (tk.isNotEmpty) 'tk': tk, 'diubah': DateTime.now().millisecondsSinceEpoch});
    if (id == Data.aktif!.id) await Data.perbaruiSesi(u, h);
  }

  Future<void> _kabariSandi(String u, String pw) => showDialog<void>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Kata sandi awal'),
          content: Text('Username $u, kata sandi awal $pw. Catat dan sampaikan langsung ke pemilik akun, lalu minta ia menggantinya di menu Akun. Sandi ini tidak bisa dilihat lagi setelah jendela ditutup.'),
          actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('Sudah dicatat'))],
        ),
      );

  Future<void> _simpan() async {
    final s = _salah;
    if (s != null) return pesan(context, s);
    if (_jadiServer) {
      final a = await Data.aturanServer();
      if (!mounted) return;
      if (a != 'siap') return pesan(context, a == 'lama' ? 'Aturan database terbaru belum dipasang di Firebase. Akun Server belum bisa dibuat.' : 'Periksa internet lalu coba lagi.');
    }
    final tk = _srv ? 'server' : peran.contains('admin') ? 'admin' : '';
    final d = f!, nama = '${d['nama']}'.trim(), pendek = '${d['pendek'] ?? ''}'.trim(), un = _un, unLama = '${_lama['username'] ?? ''}', ganti = _ganti;
    final isi = <String, dynamic>{
      ..._lama,
      'nama': nama,
      'pendek': pendek.isNotEmpty ? pendek : nama.split(',').first.split(' ').take(2).join(' '),
      'username': un,
      'roles': [for (final r in _peranBoleh) if (peran.contains(r)) r],
      'hp': waNomor(d['hp']),
      'tampilWali': d['tampilWali'] != false,
      'ajar': [if (peran.contains('guru_mapel')) for (final (m, k) in ajar) [m, k]],
      if (peran.contains('wadir_kesantrian')) 'pondok': d['pondok'] ?? '29',
      'mudirPondok': peran.contains('mudir') ? '${d['mudirPondok'] ?? ''}' : '',
    }..removeWhere((k, _) => const {'id', 'password', 'sandiHash'}.contains(k));
    final pw = sandi.isNotEmpty ? sandi : (baru || ganti ? sandiReset(isi) : null), pindah = _asrBaru.isNotEmpty && _asrBaru != _asrLama?['id'] ? L.asrama(_asrBaru) : null, asrLama = _asrLama, penggantinya = pindah == null ? null : L.staf(pindah['musyrif']);
    final ok = await simpan(context, () async {
      await Simpan.tulis('staffEdit', id, isi, ket: '${baru ? 'Akun baru' : 'Ubah akun'} $nama${ganti ? ' (username $unLama → $un)' : ''}${pindah == null ? '' : ' · asrama ${pindah['nama']}'}', catatBaru: true);
      if (pw != null) {
        await _tulisSandi(un, pw, dari: ganti ? L.get('akun', unLama) : null, kuat: _srv, tk: tk);
        if (ganti && unLama.isNotEmpty) await Simpan.buang('akun', unLama);
      } else if (L.peranSaya.contains('server') && '${L.get('akun', un)?['tk'] ?? ''}' != tk) {
        await Simpan.tulis('akun', un, {'tk': tk.isEmpty ? Simpan.hapusKolom : tk}, gabung: true);
      }
      if (pindah != null) {
        await Simpan.tulis('asramaEdit', '${pindah['id']}', {'musyrif': id}, gabung: true);
        if (asrLama != null && penggantinya != null) await Simpan.tulis('asramaEdit', '${asrLama['id']}', {'musyrif': penggantinya['id']}, gabung: true);
      }
    }, baru ? 'Akun dibuat' : 'Data akun disimpan');
    if (!ok || !mounted) return;
    if (pw != null && sandi.isEmpty) await _kabariSandi(un, pw);
    if (mounted) Navigator.pop(context);
  }

  Future<void> _reset() async {
    final u = '${_lama['username']}', pw = sandiReset(_lama);
    if (!await tanya(context, 'Reset kata sandi?', 'Kata sandi ${_lama['nama']} kembali ke sandi awal. Pemilik akun perlu masuk lagi.', 'Reset') || !mounted) return;
    final ok = await simpan(context, () async {
      final a = L.get('akun', u);
      await _tulisSandi(u, pw, dari: a, kuat: a?['kuat'] == true, tk: '${a?['tk'] ?? ''}');
      await Simpan.catat('ubah', 'akun', u, 'Reset sandi ${_lama['nama']}');
    }, 'Kata sandi direset');
    if (ok && mounted) await _kabariSandi(u, pw);
  }

  Future<void> _hapus() async {
    final u = '${_lama['username']}', nama = '${_lama['nama']}';
    if (!await tanya(context, 'Hapus akun ini?', '$nama ($u) tidak akan bisa masuk lagi. Data yang pernah dicatatnya tetap tersimpan. Admin bisa memulihkannya.', 'Hapus akun') || !mounted) return;
    final ok = await simpan(context, () async {
      final saya = {'hapus': true, 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch};
      await Simpan.tulis('akun', u, saya, gabung: true);
      await Simpan.tulis('staffEdit', id, {'hapus': true}, gabung: true);
      await Simpan.catat('hapus', 'akun', u, 'Akun $nama dihapus');
    }, 'Akun $u dihapus. Tidak bisa masuk lagi.');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: _srv ? (baru ? 'Buat Akun Server' : 'Ubah Akun Server') : baru ? 'Tambah akun guru' : 'Ubah akun guru',
        kol: const [...kolInduk2, 'akun'],
        aksi: () => TombolUtama(key: const Key('simpan-akun'), teks: 'Simpan', ketuk: _simpan),
        isi: (context) {
          _siapkan();
          final d = f!, salah = _salah, saya = id == Data.aktif!.id;
          void isi(String k, Object? v) => setState(() => d[k] = v);
          Widget pil(String t, bool nyala, void Function() f) => FilterChip(label: Text(t), selected: nyala, onSelected: (_) => setState(f));
          final pindah = _asrBaru.isNotEmpty && _asrBaru != _asrLama?['id'] ? L.asrama(_asrBaru) : null, ganti = pindah == null ? null : L.staf(pindah['musyrif']);
          return [
            Kartu(judul: 'Data', anak: [
              IsianTeks(key: const Key('isi-nama'), label: 'Nama lengkap dengan gelar', contoh: 'Ust. Nama Lengkap, S.Pd', nilai: '${d['nama']}', ubah: (v) => isi('nama', v)),
              DuaKolom(
                IsianTeks(key: const Key('isi-pendek'), label: 'Nama panggilan', contoh: 'Ust. Nama', nilai: '${d['pendek'] ?? ''}', ubah: (v) => isi('pendek', v)),
                _kunci ? BarisNilai('Username', _un) : IsianTeks(key: const Key('isi-username'), label: 'Username', nilai: '${d['username'] ?? ''}', ubah: (v) => isi('username', v.toLowerCase().replaceAll(' ', ''))),
              ),
              IsianTeks(key: const Key('isi-hp'), label: 'No. WhatsApp', contoh: '0812 3456 7890', angka: true, petunjuk: 'Yang tampil di akun wali hanya Admin Pondok, Mudir, para Wadir, dan Wali Asrama.', nilai: '${d['hp'] ?? ''}', ubah: (v) => isi('hp', v)),
              if (peran.any(const {'admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'musyrif'}.contains)) SwitchListTile.adaptive(contentPadding: EdgeInsets.zero, title: const Text('Tampilkan nomor ini di akun wali', style: TextStyle(fontSize: 14)), value: d['tampilWali'] != false, onChanged: (v) => isi('tampilWali', v)),
              if (_kunci) const Catatan('Akun ini juga memegang peran Admin. Username, kata sandi, dan peran Admin-nya diatur Akun Server.') else IsianTeks(key: const Key('isi-sandi'), label: baru ? 'Kata sandi' : 'Kata sandi baru', petunjuk: _srv ? 'Minimal 10 karakter, gabungan huruf dan angka. Simpan baik-baik: Admin tidak bisa meresetnya.' : baru ? 'Kosongkan untuk memakai sandi bawaan: $_bawaan' : _ganti ? 'Username berubah: bila dikosongkan, sandi menjadi $_bawaan' : 'Kosongkan bila tidak diganti', nilai: sandi, ubah: (v) => setState(() => sandi = v)),
            ]),
            Kartu(judul: 'Peran', anak: [
              Wrap(spacing: 8, runSpacing: 4, children: [for (final r in _pilihanPeran) pil(L.namaPeran[r]!, peran.contains(r), () => peran.contains(r) ? peran.remove(r) : peran.add(r))]),
              if (peran.contains('mudir')) ...[
                const SizedBox(height: 14),
                const Text('Mudir untuk', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                DeretPilih<String>(isi: const [('', 'Umum'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: '${d['mudirPondok'] ?? ''}', pilih: (v) => isi('mudirPondok', v)),
                const Text('Mudir umum melihat semua pondok. Mudir pondok hanya melihat rekap pondoknya.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
              ],
              if (peran.contains('wadir_kesantrian')) ...[
                const SizedBox(height: 14),
                const Text('Wadir kesantrian untuk', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                DeretPilih<String>(isi: const [('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: '${d['pondok'] ?? '29'}', pilih: (v) => isi('pondok', v)),
              ],
              if (peran.contains('musyrif')) ...[
                const SizedBox(height: 14),
                IsianPilihan(label: 'Asrama binaan', nilai: asrama, isi: [('', 'Belum ada', ''), for (final a in L.daftarAsrama) ('${a['id']}', '${a['nama']}', a['musyrif'] == id ? 'saat ini' : L.pendek(a['musyrif']))], pilih: (v) => setState(() => asrama = v)),
                if (pindah != null && ganti != null && ganti['id'] != id) Catatan(_asrLama != null ? 'Ditukar: ${L.pendek(ganti['id'])} pindah ke ${_asrLama!['nama']}.' : '${L.pendek(ganti['id'])} tidak lagi membina ${pindah['nama']}.'),
              ],
              if (peran.contains('guru_tahfidz') && !baru) BarisNilai('Halaqah tahfidz', '${L.halaqahDari(id)?['nama'] ?? 'Belum ada, buat di menu Halaqah'}'),
            ]),
            if (peran.contains('guru_mapel'))
              Kartu(judul: 'Mapel yang diajar', anak: [
                for (final m in mapelBawaan.entries) ...[
                  Text(m.value, style: const TextStyle(fontWeight: FontWeight.w600)),
                  Wrap(spacing: 8, children: [for (final k in kelasSemua) pil(k, ajar.contains((m.key, k)), () => ajar.contains((m.key, k)) ? ajar.remove((m.key, k)) : ajar.add((m.key, k)))]),
                  const SizedBox(height: 8),
                ],
                const Text('Jadwal mengajar disesuaikan di menu Kurikulum, Jadwal Mengajar.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
              ]),
            if (salah != null && '${d['nama']}'.isNotEmpty) Perhatian(salah),
            if (!baru && !_kunci) ...[
              if (!_srv) ...[TombolUtama(teks: 'Reset sandi', ikon: Icons.lock_reset, garis: true, ketuk: _reset), const SizedBox(height: 10)],
              if (!saya) ...[TombolUtama(teks: 'Hapus akun', ikon: Icons.delete_outline, garis: true, merah: true, ketuk: _hapus)],
            ],
          ];
        },
      );
}
