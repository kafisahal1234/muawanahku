// Tab Akun: profil, keamanan, tampilan, informasi, dan penyimpanan (src/s_home.js Akun, s_profil.js, s_system.js, penyimpanan.js, ulasan.js).

import 'alat_layar.dart';
import 'gerak_tampil.dart' show BayanganIsi;
import 'antrean.dart';
import 'bagian.dart';
import 'bekal.dart';
import 'berkas.dart';
import 'data.dart';
import 'data_web.dart';
import 'email_sandi.dart';
import 'lupa_sandi.dart';
import 'gaya.dart';
import 'google_masuk.dart';
import 'layar_google.dart';
import 'hp.dart';
import 'infaq_kabar.dart' show LayarInfaq;
import 'kunci.dart';
import 'kabar.dart';
import 'layar_kabar.dart' show LayarAkunSembunyi;
import 'layar_bantuan.dart';
import 'layar_info.dart' show LayarPengumuman;
import 'layar_profil.dart' show FotoAkun, TombolFoto, hpTampil, jabatanStaf;
import 'layar_quran.dart' show LayarAturQuran;
import 'layar_situs.dart' show DaftarSekali, LayarLogPerubahan, waktuRelatif;
import 'layar_ttd.dart';
import 'layar_unduh.dart';
import 'layar_wali.dart' show LayarBiodataAnanda, LayarKontakUstadz, LayarSaran, ananda;
import 'logika.dart' show sidik, sidikCocok;
import 'lembar_bahasa.dart';
import 'material.dart';
import 'peran.dart';
import 'murottal.dart';
import 'riwayat.dart';
import 'tema.dart';
import 'pembaruan.dart';

const versiHp = Pembaruan.nomorIni == 0 ? 'HP 1.0' : 'HP 1.0.${Pembaruan.nomorIni}', peranTtd = {'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian', 'musyrif'};
const _kolSaya = ['staffEdit', 'asramaEdit', 'halaqahEdit', 'santriEdit'];
Dok? get _saya => L.staf(Data.aktif!.id);

class IsiAkun extends StatefulWidget {
  const IsiAkun({super.key, required this.p, required this.keluar, required this.buka});
  final Pengguna p;
  final VoidCallback keluar;
  final void Function(String) buka;
  @override
  State<IsiAkun> createState() => _IsiAkunState();
}

class _IsiAkunState extends State<IsiAkun> {
  Dok? pr;
  bool sibuk = false;

  @override
  void initState() {
    super.initState();
    if (!widget.p.wali) _muat();
  }

  Future<void> _muat() async {
    try {
      final d = await Data.satu('profil', widget.p.id);
      if (mounted) setState(() => pr = d ?? const {});
    } catch (e) {
      debugPrint('profil: $e');
    }
  }

  Future<void> _privat(bool v) async {
    setState(() => sibuk = true);
    final ok = await simpan(context, () => Simpan.tulis('profil', widget.p.id, {'privatKabar': v}, gabung: true), v ? 'Akun Anda disembunyikan dari wali di Kabar' : 'Akun Anda tampil lagi untuk wali di Kabar');
    if (mounted) {
      setState(() {
        sibuk = false;
        if (ok) pr = {...?pr, 'privatKabar': v};
      });
    }
  }

  Future<void> _keluar() async {
    final n = Antrean.isi.length;
    final ket = n > 0 ? '$n isian yang belum terkirim tetap aman di HP ini dan terkirim saat Anda masuk lagi. ' : '';
    if (await tanya(context, 'Keluar dari akun?', '${ket}Untuk masuk lagi, Anda perlu kata sandi dan internet.', 'Keluar')) widget.keluar();
  }

  void _ukuran() => lembar<void>(context, 'Ukuran huruf', (c, set) => [
        for (final (k, t, ket, z) in ukuranHuruf)
          BarisDaftar(
            key: Key('huruf-$k'),
            depan: SizedBox(width: 40, child: Text('Aa', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 17 * z, fontWeight: FontWeight.w700, color: Warna.hijau))),
            judul: t,
            ket: ket,
            kanan: AturHuruf.nilai.value == k ? const Icon(Icons.check, color: Warna.selesai) : null,
            ketuk: () => set(() => AturHuruf.atur(k)),
          ),
        const Catatan('Berlaku di HP ini saja. Cocok untuk Ayah/Bunda atau ustadz yang ingin tulisan lebih besar.'),
      ]);

  void _tema() => lembar<void>(context, 'Tema', (c, _) => [
        for (final (k, i, t, ket) in pilihanTema)
          BarisDaftar(
            key: Key('tema-$k'),
            ikon: i,
            judul: t,
            ket: ket,
            kanan: Tema.pilihan.value == k ? const Icon(Icons.check, color: Warna.selesai) : null,
            ketuk: () {
              Navigator.pop(c);
              final lama = Tema.gelap;
              Tema.tabAwal = 'Akun';
              Tema.atur(k); // seluruh layar dibuat ulang bila warnanya berganti
              if (Tema.gelap == lama) Tema.tabAwal = 'Beranda';
              if (mounted) setState(() {});
            },
          ),
        const Catatan('Berlaku di HP ini saja.'),
      ]);

  @override
  Widget build(BuildContext context) {
    final p = widget.p, peran = p.peran, privat = pr?['privatKabar'] == true;
    void ke(Widget w) => buka<void>(context, w).then((_) => mounted ? setState(() {}) : null);
    BarisMenu b(IconData i, String t, String? ket, VoidCallback f, String nada, [String? kunci]) => BarisMenu(key: kunci == null ? null : Key(kunci), ikon: i, judul: t, ket: ket, ketuk: f, nada: nada);
    final sidik = Kunci.aktif() ? 'Aktif di HP ini' : 'Dengan wajah atau sidik jari';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      KepalaAkun(keluar: _keluar),
      Padding(
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 24),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Kartu(anak: [
            Row(children: [
              FotoAkun(id: p.wali ? 's_${p.id.substring(2)}' : p.id, nama: p.nama.replaceFirst(RegExp(r'^(Ust\.|Ustadz)\s*'), ''), ukuran: 58, lihat: true, cincin: const Color(0xCCE2A93B)),
              const SizedBox(width: 13),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(p.wali ? 'Wali ${p.nama}' : p.nama, key: const Key('nama-akun'), style: const TextStyle(fontSize: 16.5, height: 1.4, fontWeight: FontWeight.w700)), Text(p.keterangan, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup))])),
            ]),
          ]),
          // Admin: Data Infaq dan Riwayat perubahan cukup di Data Master (web v21.4)
          if (p.umum && !akunTinggi(peran)) GrupBaris([b(Icons.favorite_border, 'Infaq Pengembangan MuawanahQu', 'Sukarela, lewat QRIS', () => ke(LayarInfaq(wali: p.wali)), 'green')]),
          const LabelBagian('Akun saya'),
          GrupBaris([
            if (p.wali)
              b(Icons.person_outline, 'Profil Ananda', 'Biodata ananda', () => ke(const LayarBiodataAnanda()), 'green', 'akun-profil')
            else ...[
              b(Icons.person_outline, 'Profil', pr == null || pr!.isEmpty ? 'Lengkapi biodata dan foto profil' : 'Biodata dan foto profil', () => ke(const LayarProfilSaya()), 'green', 'akun-profil'),
              b(Icons.lock_outline, 'Keamanan', 'Username dan kata sandi', () => ke(const LayarKeamanan()), 'blue', 'akun-keamanan'),
            ],
            if (Google.ada && !peran.contains('server')) b(Icons.person_add_alt, 'Akun Google', 'Gmail yang tercatat untuk akun ini', () => ke(const LayarAkunGoogle()), 'blue', 'akun-google'),
            b(Icons.fingerprint, 'Kunci aplikasi', sidik, () => ke(const LayarKunci()), p.wali ? 'blue' : 'teal', 'akun-kunci'),
            if (p.wali) ...[
              b(Icons.chat_outlined, 'Hubungi ustadz', 'Wali Asrama, para Wadir, Mudir, Admin', () => ke(const LayarKontakUstadz()), 'teal'),
              b(Icons.edit_outlined, 'Saran untuk pondok', 'Dibaca langsung oleh Mudir dan Admin', () => ke(const LayarSaran()), 'green', 'akun-saran'),
            ],
            if (!p.wali && !p.tab.contains('Riwayat') && peran.any((r) => r != 'yayasan' && r != 'admin' && r != 'server')) b(Icons.history, 'Riwayat input saya', 'Absen, setoran, dan catatan yang Anda input', () => ke(const LayarRiwayatSaya()), 'slate', 'akun-riwayat'),
            if (peran.any(peranTtd.contains)) b(Icons.draw_outlined, 'Tanda Tangan', 'Dipakai otomatis di rapor dan surat', () => ke(const LayarTtd()), 'purple', 'akun-ttd'),
          ]),
          if (!p.wali) ...[
            const LabelBagian('Kabar'),
            GrupBaris([
              BarisMenu(
                ikon: privat ? Icons.lock_outline : Icons.visibility_outlined,
                nada: privat ? 'slate' : 'green',
                judul: 'Sembunyikan dari wali',
                ket: privat ? 'Wali tidak melihat jabatan dan story Anda di Kabar.' : 'Wali bisa melihat jabatan dan story Anda di Kabar.',
                kanan: Switch(value: privat, onChanged: sibuk || pr == null ? null : _privat),
              ),
            ]),
          ],
          if (KabarData.akunSembunyi.isNotEmpty) GrupBaris([b(Icons.visibility_off_outlined, 'Akun yang disembunyikan', '${KabarData.akunSembunyi.length} akun, komentar dan story-nya tidak tampil', () => ke(const LayarAkunSembunyi()), 'slate')]),
          if (!p.wali && !p.konten && !hanyaPengurus(peran, mengajar: p.ajar.isNotEmpty))
            GrupBaris([
              b(Icons.assignment_outlined, 'Riwayat perubahan data', 'Siapa mengubah data apa dan kapan', () => ke(const LayarLogPerubahan()), 'gold'),
              if (!akunTinggi(peran) && bolehUnduhData()) b(Icons.download_outlined, 'Unduh data ke Excel', 'Santri, hafalan, nilai, dan lainnya', () => ke(const LayarUnduhData()), 'green', 'akun-unduh'),
            ]),
          const LabelBagian('Tampilan & bahasa'),
          GrupBaris([
            b(Tema.gelap ? Icons.dark_mode_outlined : Icons.light_mode_outlined, 'Tema', pilihanTema.firstWhere((x) => x.$1 == Tema.pilihan.value, orElse: () => pilihanTema.first).$3, _tema, 'green', 'akun-tema'),
            ValueListenableBuilder(valueListenable: AturHuruf.nilai, builder: (_, v, __) => b(Icons.visibility_outlined, 'Ukuran huruf', ukuranHuruf.firstWhere((u) => u.$1 == v, orElse: () => ukuranHuruf.first).$2, _ukuran, 'green', 'akun-huruf')),
            b(Icons.language, 'Bahasa', namaBahasa(), () => lembarBahasa(context, 'Akun'), 'teal', 'akun-bahasa'),
          ]),
          const LabelBagian('Informasi'),
          GrupBaris([
            b(Icons.menu_book_outlined, 'Info Pondok', p.wali ? 'Aturan dan informasi untuk santri' : 'Aturan, SOP, dan informasi pondok', () => widget.buka('Info Pondok'), 'slate', 'akun-dokumen'),
            b(Icons.campaign_outlined, 'Pengumuman', 'Dari Admin dan Mudir', () => ke(const LayarPengumuman()), 'gold', 'akun-pengumuman'),
            if (BarisPembaruan.ada) BarisPembaruan(bangun: (ket, ketuk) => b(Icons.system_update_outlined, 'Pembaruan aplikasi', ket, ketuk, 'green', 'akun-pembaruan')),
            b(Icons.help_outline, 'Bantuan', 'Kontak Tim IT dan pertanyaan umum', () => ke(const LayarBantuan()), 'teal', 'akun-bantuan'),
            b(Icons.grid_view, 'Lainnya', 'Penilaian, yang baru, penyimpanan, privasi, tentang', () => ke(const LayarAkunLainnya()), 'slate', 'akun-lainnya'),
          ]),
          GrupBaris([BarisMenu(key: const Key('keluar'), ikon: Icons.logout, nada: 'red', judul: 'Keluar', ketuk: _keluar)]),
          const SizedBox(height: 4),
          const Text("MuawanahQu $versiHp · Pondok Tahfidz Modern Kampung Qur'an Al\u00A0Muawanah", textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, height: 1.5, color: Warna.redup)),
        ]),
      ),
    ]);
  }
}

/// Kepala tab Akun: judul besar dan tombol Keluar.
class KepalaAkun extends StatelessWidget {
  const KepalaAkun({super.key, required this.keluar});
  final VoidCallback keluar;
  @override
  Widget build(BuildContext context) => DalamTab(
        child: Kepala(
          judul: 'Akun',
          kanan: Padding(
            padding: const EdgeInsets.only(right: 6),
            child: TextButton.icon(
              onPressed: keluar,
              style: TextButton.styleFrom(backgroundColor: const Color(0xFFFFF3F1), foregroundColor: const Color(0xFFB42318), side: const BorderSide(color: Color(0xFFF3C9C4)), shape: const StadiumBorder(), padding: const EdgeInsets.symmetric(horizontal: 14), minimumSize: const Size(0, 36)),
              icon: const Icon(Icons.logout, size: 18, color: Color(0xFFB42318)),
              label: const Text('Keluar', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Color(0xFFB42318))),
            ),
          ),
        ),
      );
}

class LayarAkunLainnya extends StatelessWidget {
  const LayarAkunLainnya({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Lainnya',
        kol: const [],
        isi: (context) => [
          GrupBaris([
            for (final (i, t, k, w, n) in <(IconData, String, String?, Widget, String)>[
              (Icons.sd_storage_outlined, 'Penyimpanan HP', 'Kosongkan isi dan suara yang tersimpan', const LayarPenyimpanan(), 'blue'),
              (Icons.star_outline, 'Beri penilaian', 'Bintang 1 sampai 5 dan ulasan', const LayarUlasan(), 'gold'),
              (Icons.auto_awesome_outlined, 'Yang baru di aplikasi', 'Ringkasan setiap pembaruan', const LayarYangBaru(), 'green'),
              (Icons.shield_outlined, 'Kebijakan Privasi', null, const LayarPrivasi(), 'purple'),
              (Icons.info_outline, 'Tentang aplikasi', versiHp, const LayarTentang(), 'slate'),
              (Icons.person_remove_outlined, 'Hapus akun', 'Kirim permintaan ke Admin', const LayarHapusAkun(), 'red'),
            ])
              BarisMenu(ikon: i, judul: t, ket: k, nada: n, ketuk: () => buka<void>(context, w)),
          ]),
        ],
      );
}

// ---------- profil sendiri ----------
const _bio = [
  ('tempatLahir', 'Tempat lahir'), ('tglLahir', 'Tanggal lahir'), ('jk', 'Jenis kelamin'), ('hp', 'No. HP / WhatsApp'), ('email', 'Email'), ('alamat', 'Alamat'), ('pendidikan', 'Pendidikan terakhir'), //
  ('hafalan', "Hafalan Al-Qur'an"), ('mulaiTugas', 'Mulai bertugas di pondok'), ('hobi', 'Hobi'), ('motto', 'Motto hidup'),
];

int? umurDari(Object? t) {
  if (!ada(t)) return null;
  final a = '$t'.split('-').map(int.parse).toList(), n = L.today().split('-').map(int.parse).toList();
  return n[0] - a[0] - (n[1] < a[1] || (n[1] == a[1] && n[2] < a[2]) ? 1 : 0);
}

String _nilaiBio(String k, Object? v) => !ada(v)
    ? 'Belum diisi'
    : switch (k) {
        'tglLahir' => '${L.fmtTgl('$v', false)}, ${umurDari(v)} tahun',
        'mulaiTugas' => L.fmtTgl('$v', false),
        'jk' => v == 'L' ? 'Laki-laki' : 'Perempuan',
        'hp' => hpTampil(v),
        _ => '$v',
      };

class LayarProfilSaya extends StatefulWidget {
  const LayarProfilSaya({super.key});
  @override
  State<LayarProfilSaya> createState() => _LayarProfilSayaState();
}

class _LayarProfilSayaState extends State<LayarProfilSaya> {
  int ke = 0;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Profil',
        bantuan: 'profil',
        kol: _kolSaya,
        sub: () => 'Biodata diri',
        kunciIsi: const Key('profil-saya'),
        isi: (context) => [
          DaftarSekali(
            key: ValueKey(ke),
            muat: () async => [await Data.satu('profil', Data.aktif!.id) ?? <String, dynamic>{}],
            isi: (context, l, segar) {
              final s = _saya, pr = l.first;
              if (s == null) return const [Keadaan('Data akun belum bisa dibaca.')];
              final n = _bio.where((b) => ada(pr[b.$1])).length, a = L.asramaDari(s['id']), h = L.daftarHalaqah.where((h) => h['guru'] == s['id']).firstOrNull;
              return [
                Kartu(anak: [
                  SizedBox(
                    width: double.infinity,
                    child: Column(children: [
                      FotoAkun(id: '${s['id']}', nama: '${s['nama']}', ukuran: 96, lihat: true, foto: pr['foto'] as String?),
                      TombolFoto(id: '${s['id']}', foto: ada(pr['foto']), selesai: () => setState(() => ke++)),
                      Text('${s['nama']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                      Text(jabatanStaf(s).join(', '), textAlign: TextAlign.center, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
                    ]),
                  ),
                  const SizedBox(height: 10),
                  Batang(n / _bio.length * 100),
                  Text('Biodata terisi $n dari ${_bio.length}', style: const TextStyle(fontSize: 12.5, height: 1.8, color: Warna.redup)),
                ]),
                Kartu(judul: 'Identitas', anak: [
                  BarisNilai('Nama lengkap', '${s['nama']}'),
                  BarisNilai('Nama panggilan', '${s['pendek'] ?? ''}'),
                  if (a != null) BarisNilai('Wali asrama', '${a['nama']}'),
                  if (h != null) BarisNilai('Halaqah', '${h['nama']}'),
                  if (L.ajar(s).isNotEmpty) BarisNilai('Mengajar', [for (final (m, k) in L.ajar(s)) '${mapelBawaan[m] ?? m} $k'].join(', ')),
                ]),
                Kartu(judul: 'Biodata', anak: [for (final (k, t) in _bio) BarisNilai(t, _nilaiBio(k, pr[k]))]),
                TombolUtama(key: const Key('ubah-profil'), teks: 'Ubah profil', ikon: Icons.edit_outlined, ketuk: () async {
                  await buka<void>(context, LayarUbahProfil(pr: pr));
                  if (mounted) setState(() => ke++);
                }),
              ];
            },
          ),
        ],
      );
}

class LayarUbahProfil extends StatefulWidget {
  const LayarUbahProfil({super.key, required this.pr});
  final Dok pr;
  @override
  State<LayarUbahProfil> createState() => _LayarUbahProfilState();
}

class _LayarUbahProfilState extends State<LayarUbahProfil> {
  late final f = {for (final (k, _) in _bio) k: '${widget.pr[k] ?? ''}', 'nama': '${_saya?['nama'] ?? ''}', 'pendek': '${_saya?['pendek'] ?? ''}'};
  static const _contoh = {'tempatLahir': 'Metro', 'hp': '08xx', 'email': 'nama@email.com', 'alamat': 'Alamat tinggal', 'pendidikan': 'S1 Pendidikan', 'hafalan': '30 juz', 'hobi': 'Membaca'};

  Future<void> _simpan() async {
    final s = _saya!, id = '${s['id']}', nama = f['nama']!.trim(), pendek = f['pendek']!.trim().isEmpty ? '${s['pendek'] ?? ''}' : f['pendek']!.trim();
    if (nama.isEmpty) return pesan(context, 'Nama lengkap wajib diisi.');
    final ok = await simpan(context, () async {
      await Simpan.tulis('profil', id, {for (final (k, _) in _bio) k: f[k]!.trim(), 'ts': DateTime.now().millisecondsSinceEpoch}, gabung: true);
      if (nama != s['nama'] || pendek != s['pendek']) await Simpan.tulis('staffEdit', id, {'nama': nama, 'pendek': pendek}, gabung: true);
      await Simpan.catat('ubah', 'profil', id, 'Profil $nama diperbarui');
    }, 'Profil tersimpan');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ubah profil',
        kol: _kolSaya,
        sub: () => 'Biodata diri',
        isi: (context) => [
          Kartu(judul: 'Identitas', anak: [
            IsianTeks(key: const Key('profil-nama'), label: 'Nama lengkap dengan gelar', nilai: f['nama']!, ubah: (v) => f['nama'] = v),
            IsianTeks(label: 'Nama panggilan', nilai: f['pendek']!, petunjuk: 'Tampil di jadwal, absen, dan Beranda', ubah: (v) => f['pendek'] = v),
          ]),
          Kartu(judul: 'Biodata', anak: [
            for (final (k, t) in _bio)
              if (k == 'jk') ...[
                Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                DeretPilih<String>(isi: const [('L', 'Laki-laki'), ('P', 'Perempuan')], nilai: f[k]!, pilih: (v) => setState(() => f[k] = v)),
                const SizedBox(height: 14),
              ] else if (k == 'tglLahir' || k == 'mulaiTugas')
                IsianTanggal(label: t, nilai: f[k]!, dari: '1940-01-01', sampai: L.today(), ubah: (v) => setState(() => f[k] = v))
              else
                IsianTeks(key: Key('profil-$k'), label: t, nilai: f[k]!, baris: k == 'alamat' || k == 'motto' ? 2 : 1, contoh: _contoh[k], ubah: (v) => f[k] = v),
          ]),
        ],
        aksi: () => TombolUtama(key: const Key('simpan-profil'), teks: 'Simpan profil', ketuk: _simpan),
      );
}

// ---------- keamanan ----------
class LayarKeamanan extends StatefulWidget {
  const LayarKeamanan({super.key});
  @override
  State<LayarKeamanan> createState() => _LayarKeamananState();
}

class _LayarKeamananState extends State<LayarKeamanan> {
  int ke = 0;
  String get u => '${_saya?['username'] ?? ''}';

  Future<void> _email(Dok ov) async {
    var email = '${ov['email'] ?? ''}', pw = '', galat = '', info = '';
    await lembar<void>(context, ada(ov['email']) ? 'Ganti email pemulihan' : 'Pasang email pemulihan', (c, set) => [
          if (info.isNotEmpty) ...[
            Text(info, style: const TextStyle(fontSize: 14.5, height: 1.5)),
            const SizedBox(height: 14),
            TombolUtama(teks: 'Mengerti', ketuk: () async => Navigator.pop(c)),
          ] else ...[
            IsianTeks(label: 'Email aktif', nilai: email, contoh: 'nama@gmail.com', ubah: (v) => email = v),
            IsianSandi(label: 'Kata sandi saat ini', petunjuk: 'Sandi akun MuawanahQu, bukan sandi email', ubah: (v) => pw = v),
            if (galat.isNotEmpty) Perhatian(galat),
            TombolUtama(teks: 'Simpan email', ketuk: () async {
              final e = email.trim().toLowerCase(), h = ov['hash'] ?? _saya?['sandiHash'];
              void salah(String t) => set(() => galat = t);
              if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$').hasMatch(e)) return salah('Format email tidak benar.');
              if (h != sidikCocok(sidik('$u:$pw'), ov['kuat'] == true)) return salah('Kata sandi salah. Isi sandi akun MuawanahQu, bukan sandi email.');
              if (pw.length < 6) return salah('Kata sandi Anda terlalu pendek untuk email pemulihan. Ubah dulu kata sandi (minimal 8 karakter, huruf dan angka).');
              try {
                final tunggu = await EmailSandi.pasang(e, pw);
                await Simpan.tulis('akun', u, {'email': e, 'emailTs': DateTime.now().millisecondsSinceEpoch, 'menungguReset': tunggu ? true : Simpan.hapusKolom}, gabung: true);
                await Simpan.catat('ubah', 'akun', u, 'Email pemulihan dipasang');
                if (!c.mounted) return;
                if (tunggu) return set(() => info = 'Email $e sudah pernah terdaftar. Kami kirim tautan ke email itu: buka dan ikuti sampai selesai, supaya email itu terbukti milik Anda. Sandi masuk aplikasi tidak berubah.');
                Navigator.pop(c);
                if (mounted) pesan(context, 'Email pemulihan terpasang. Buka email Anda untuk verifikasi.');
              } catch (x) {
                debugPrint('email: $x');
                salah(EmailSandi.pesan(x));
              }
            }),
            const Catatan('Email verifikasi akan dikirim. Email hanya dipakai untuk mengatur ulang kata sandi.'),
          ],
        ]);
    if (mounted) setState(() => ke++);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Keamanan',
        bantuan: 'keamanan',
        kol: _kolSaya,
        sub: () => 'Username, kata sandi, email pemulihan',
        isi: (context) => [
          DaftarSekali(
            key: ValueKey(ke),
            muat: () async {
              final ov = await Data.satu('akun', u) ?? <String, dynamic>{};
              return [ov, {'pasti': ada(ov['email']) ? await SandiEmail.pasti() : null}];
            },
            isi: (context, l, segar) {
              final ov = l.first, email = ada(ov['email']), pasti = l.last['pasti'] as bool?, belum = pasti == false || (pasti == null && ov['menungguReset'] == true);
              return [
                Kartu(judul: 'Akun masuk', anak: [
                  BarisNilai('Username', u),
                  const BarisNilai('Kata sandi', '••••••••'),
                  BarisNilai('Terakhir diubah', ada(ov['hash']) && ada(ov['diubah']) ? L.fmtDT(ov['diubah']) : 'Belum pernah (sandi awal)'),
                ]),
                TombolUtama(key: const Key('ubah-sandi'), teks: 'Ubah kata sandi', ikon: Icons.lock_outline, ketuk: () async {
                  await buka<void>(context, LayarUbahSandi(u: u, ov: ov));
                  if (mounted) setState(() => ke++);
                }),
                const SizedBox(height: 14),
                Kartu(judul: 'Email pemulihan', anak: [
                  BarisNilai('Email', email ? '${ov['email']}' : 'Belum dipasang'),
                  if (email) BarisNilai('Status', belum ? 'Belum diverifikasi' : pasti == true ? 'Aktif' : 'Terpasang', nada: belum ? 'gold' : 'green'),
                ]),
                TombolUtama(teks: email ? 'Ganti email' : 'Pasang email pemulihan', ikon: Icons.mail_outline, garis: true, ketuk: () => _email(ov)),
                const SizedBox(height: 12),
                if (email)
                  TextButton(
                      onPressed: () async {
                        if (!await tanya(context, 'Lepas email pemulihan?', 'Setelah dilepas, lupa kata sandi hanya bisa direset oleh Admin.', 'Lepas') || !context.mounted) return;
                        if (await simpan(context, () async {
                          await Simpan.tulis('akun', u, {'email': Simpan.hapusKolom, 'menungguReset': Simpan.hapusKolom}, gabung: true);
                          await Simpan.catat('ubah', 'akun', u, 'Email pemulihan dilepas');
                        }, 'Email pemulihan dilepas')) {
                          await segar();
                        }
                      },
                      child: const Text('Lepas email')),
                Petunjuk(pasti == false ? 'Email ini belum diverifikasi, jadi belum bisa dipakai saat lupa kata sandi. Buka email verifikasi yang kami kirim dan ketuk tautannya. Bila emailnya tidak ada, ketuk Ganti email dan isi email yang sama untuk mengirim ulang.' : email ? 'Jika lupa kata sandi, ketuk “Lupa kata sandi?” di halaman masuk lalu isi email ini. Tautan untuk membuat sandi baru dikirim ke sini.' : 'Pasang email agar bisa mengatur ulang kata sandi sendiri saat lupa. Tanpa email, sandi hanya bisa diatur ulang oleh Admin.'),
              ];
            },
          ),
        ],
      );
}

class IsianSandi extends StatefulWidget {
  const IsianSandi({super.key, required this.label, required this.ubah, this.petunjuk});
  final String label;
  final String? petunjuk;
  final ValueChanged<String> ubah;
  @override
  State<IsianSandi> createState() => _IsianSandiState();
}

class _IsianSandiState extends State<IsianSandi> {
  bool lihat = false;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: TextField(
          obscureText: !lihat,
          autocorrect: false,
          enableSuggestions: false,
          onChanged: widget.ubah,
          decoration: InputDecoration(labelText: widget.label, helperText: widget.petunjuk, helperMaxLines: 2, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)), suffixIcon: IconButton(tooltip: lihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi', onPressed: () => setState(() => lihat = !lihat), icon: Icon(lihat ? Icons.visibility_off_outlined : Icons.visibility_outlined))),
        ),
      );
}

class LayarUbahSandi extends StatefulWidget {
  const LayarUbahSandi({super.key, required this.u, required this.ov});
  final String u;
  final Dok ov;
  @override
  State<LayarUbahSandi> createState() => _LayarUbahSandiState();
}

class _LayarUbahSandiState extends State<LayarUbahSandi> {
  String lama = '', baru = '', ulang = '', galat = '';

  Future<void> _simpan() async {
    final u = widget.u, ov = widget.ov;
    void salah(String t) => setState(() => galat = t);
    if ((ov['hash'] ?? _saya?['sandiHash']) != sidikCocok(sidik('$u:$lama'), ov['kuat'] == true)) return salah('Kata sandi lama salah.');
    final kuat = ov['kuat'] == true, min = kuat ? 10 : 8;
    if (baru.length < min) return salah('Kata sandi baru minimal $min karakter.');
    if (!RegExp('[A-Za-z]').hasMatch(baru) || !RegExp(r'\d').hasMatch(baru)) return salah('Gunakan gabungan huruf dan angka.');
    if (baru != ulang) return salah('Ulangi kata sandi baru dengan benar.');
    setState(() => galat = '');
    // sandi di email pemulihan (Firebase) terpisah: diacak server setiap kali tautan Lupa kata sandi diminta, jadi tidak ikut diubah di sini
    if (!mounted) return;
    final h = sidik('$u:$baru');
    final ok = await simpan(context, () async {
      await Simpan.tulis('akun', u, {'hash': sidikCocok(h, kuat), 'diubah': DateTime.now().millisecondsSinceEpoch, 'menungguReset': Simpan.hapusKolom}, gabung: true);
      await Data.perbaruiSesi(u, h);
    }, 'Kata sandi berhasil diubah');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ubah kata sandi',
        kol: _kolSaya,
        sub: () => 'Username: ${widget.u}',
        isi: (context) => [
          Kartu(anak: [
            IsianSandi(key: const Key('sandi-lama'), label: 'Kata sandi lama', ubah: (v) => lama = v),
            IsianSandi(key: const Key('sandi-baru'), label: 'Kata sandi baru', petunjuk: 'Minimal ${widget.ov['kuat'] == true ? 10 : 8} karakter, gabungan huruf dan angka', ubah: (v) => baru = v),
            IsianSandi(key: const Key('sandi-ulang'), label: 'Ulangi kata sandi baru', ubah: (v) => ulang = v),
            if (galat.isNotEmpty) Perhatian(galat),
            TombolUtama(key: const Key('simpan-sandi'), teks: 'Simpan kata sandi', ketuk: _simpan),
          ]),
        ],
      );
}

class LayarKunci extends StatefulWidget {
  const LayarKunci({super.key});
  @override
  State<LayarKunci> createState() => _LayarKunciState();
}

class _LayarKunciState extends State<LayarKunci> {
  bool? bisa;

  @override
  void initState() {
    super.initState();
    Future.wait<Object?>([Hp.siap(), Kunci.didukung()]).then((l) => mounted ? setState(() => bisa = l[1] as bool) : null);
  }

  Future<void> _atur(bool v) async {
    if (!await Kunci.periksa()) return mounted ? pesan(context, 'Wajah atau sidik jari belum cocok. Coba lagi.') : null;
    await Kunci.atur(v);
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'sidikJari', judul: 'Kunci aplikasi',
        kol: const [],
        sub: () => 'Dengan wajah atau sidik jari',
        isi: (context) => [
          Kartu(anak: [
            SwitchListTile(
              key: const Key('saklar-kunci'),
              contentPadding: EdgeInsets.zero,
              value: bisa != null && Kunci.aktif(),
              onChanged: bisa == true ? _atur : null,
              title: const Text('Kunci MuawanahQu', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              subtitle: const Text('Minta wajah atau sidik jari setiap aplikasi dibuka, atau ditinggal lebih dari 5 menit', style: TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup)),
            ),
          ]),
          if (bisa == false) const Perhatian('HP ini belum bisa memakainya. Pasang dulu kunci layar dengan wajah atau sidik jari di Pengaturan HP.'),
          const Catatan('Wajah dan sidik jari Anda tetap di HP, tidak dikirim ke pondok. Siapa pun yang wajah atau sidik jarinya terdaftar di HP ini bisa membuka aplikasi.'),
        ],
      );
}

// ---------- riwayat input sendiri ----------
class LayarRiwayatSaya extends StatefulWidget {
  const LayarRiwayatSaya({super.key});
  @override
  State<LayarRiwayatSaya> createState() => _LayarRiwayatSayaState();
}

class _LayarRiwayatSayaState extends State<LayarRiwayatSaya> {
  static const _kol = ['setoran', 'tahsin', 'absenHalaqah', 'mutabaah', 'absenKelas', 'izin', 'bap', 'nilaiMapel', 'pengumuman', 'izinGuru'];
  int n = 40;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Riwayat',
        kol: const [...kolInduk, ..._kol],
        sub: () => 'Ketuk untuk mengubah atau menghapus',
        kunciIsi: const Key('riwayat-saya'),
        isi: (context) {
          final aku = Data.aktif!.id;
          num ts(Dok r) => (((r['diubah'] as Map?)?['ts'] ?? r['ts'] ?? 0) as num);
          final l = [for (final c in _kol) for (final r in L.all(c)) if (r['guru'] == aku || r['oleh'] == aku) (c, r)]..sort((a, b) => ts(b.$2).compareTo(ts(a.$2)));
          return [
            if (l.isEmpty) const Keadaan('Belum ada catatan. Coba isi absen atau setoran.', ikon: Icons.history),
            if (l.isNotEmpty)
              Kartu(anak: [
                for (final (c, r) in l.take(n))
                  if (entriRiwayat(c, r) case final e) BarisDaftar(ikon: e.ikon, judul: e.judul, ket: '${e.det}\n${L.fmtDT(ts(r))}', kanan: r['diubah'] is Map ? const Pil('Dikoreksi', nada: 'blue') : null, ketuk: () => lembarKoreksi(context, c, r)),
              ]),
            if (l.length > n) TextButton(onPressed: () => setState(() => n += 40), child: const Text('Tampilkan lebih banyak')),
          ];
        },
      );
}

// ---------- penyimpanan ----------
String ukuranMb(int b) => b < 1e6 ? '${(b / 1e3).ceil()} KB' : '${fmtAngka(b / 1e6)} MB';

class LayarPenyimpanan extends StatefulWidget {
  const LayarPenyimpanan({super.key});
  @override
  State<LayarPenyimpanan> createState() => _LayarPenyimpananState();
}

class _LayarPenyimpananState extends State<LayarPenyimpanan> {
  int? isi, suara;

  @override
  void initState() {
    super.initState();
    _hitung();
  }

  Future<void> _hitung() async {
    var a = 0, b = 0;
    try {
      a = await Berkas.besar();
      await SuaraHp.siapkan();
      b = daftarQori.fold(0, (n, q) => n + SuaraHp.hitung(q.id).byte);
    } catch (e) {
      debugPrint('penyimpanan: $e');
    }
    if (mounted) {
      setState(() {
        isi = a;
        suara = b;
      });
    }
  }

  Future<void> _hapus(String judul, String ket, Future<void> Function() f) async {
    if (!await tanya(context, judul, ket, 'Hapus') || !mounted) return;
    await simpan(context, f, 'Ruang HP sudah dikosongkan');
    await _hitung();
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'penyimpanan', judul: 'Penyimpanan HP',
        kol: const [],
        sub: () => 'Hanya berlaku di HP ini',
        isi: (context) => [
          if (isi == null)
            const BayanganIsi()
          else ...[
            Kartu(anak: [
              Text(ukuranMb(isi! + suara!), style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: Warna.hijau)),
              const Text('bisa dikosongkan', style: TextStyle(fontSize: 14, color: Warna.redup)),
              const SizedBox(height: 10),
              BarisDaftar(ikon: Icons.menu_book_outlined, judul: 'Isi aplikasi', ket: "Al-Qur'an, tafsir, kitab, pelajaran, dan suara Games", kanan: Text(isi == 0 ? 'Kosong' : ukuranMb(isi!)), ketuk: isi == 0 ? null : () => _hapus('Hapus isi yang tersimpan?', 'Tanpa isi ini, menunya hanya bisa dibuka bila ada internet.', Bekal.kosongkan)),
              ValueListenableBuilder(
                valueListenable: Bekal.status,
                builder: (context, x, _) => x.jeda
                    ? BarisDaftar(ikon: Icons.download_outlined, judul: 'Unduh lagi isi aplikasi', ket: 'Supaya semua menu bisa dipakai tanpa internet', ketuk: Bekal.lanjutkan)
                    : BarisDaftar(
                        ikon: Bekal.lengkap ? Icons.check_circle_outline : Icons.download_outlined,
                        judul: Bekal.lengkap ? 'Siap dipakai tanpa internet' : 'Menyiapkan isi tanpa internet',
                        ket: x.penuh
                            ? 'Ruang HP penuh. Kosongkan sebagian, lalu buka aplikasi lagi.'
                            : Bekal.lengkap
                                ? 'Semua isi sudah ada di HP, kecuali murottal'
                                : x.total == 0
                                    ? 'Berjalan sendiri saat ada internet'
                                    : '${ukuranMb(x.selesai)} dari ${ukuranMb(x.total)}, berjalan sendiri'),
              ),
              BarisDaftar(ikon: Icons.volume_up_outlined, judul: 'Suara murottal', ket: 'Ayat yang disimpan untuk didengar tanpa internet', kanan: Text(suara == 0 ? 'Kosong' : ukuranMb(suara!)), ketuk: suara == 0 ? null : () => _hapus('Hapus suara murottal?', 'Suaranya harus disimpan lagi agar bisa didengar tanpa internet.', () async {
                    for (final q in daftarQori) {
                      if (SuaraHp.hitung(q.id).n > 0) await SuaraHp.hapus(q.id);
                    }
                  })),
              const Catatan('Data pondok tidak ikut terhapus. Ketuk salah satu untuk mengosongkannya.'),
            ]),
            if (suara! > 0) TombolUtama(teks: 'Atur suara per juz', ikon: Icons.volume_up_outlined, garis: true, ketuk: () => buka<void>(context, const LayarAturQuran())),
          ],
        ],
      );
}

// ---------- penilaian ----------
class LayarUlasan extends StatefulWidget {
  const LayarUlasan({super.key, this.bintang = 0});
  final int bintang; // bintang yang sudah dipilih di Beranda tamu
  @override
  State<LayarUlasan> createState() => _LayarUlasanState();
}

class _LayarUlasanState extends State<LayarUlasan> {
  static const _sebut = ['', 'Kurang', 'Cukup', 'Lumayan', 'Bagus', 'Bagus sekali'], _jenis = {'staff': 'Ustadz', 'wali': 'Wali santri', 'tamu': 'Pengunjung'};
  Map<String, Object?> ku = const {};
  bool ubah = false;
  late int v = widget.bintang;
  String teks = '';

  @override
  void initState() {
    super.initState();
    Hp.siap().then((_) => mounted
        ? setState(() {
            ku = Hp.peta('mq:ulasan-ku');
            v = (ku['bintang'] as num?)?.toInt() ?? 0;
            teks = '${ku['teks'] ?? ''}';
            ubah = ku.isEmpty;
          })
        : null);
  }

  Widget _bintang(num n, {double s = 18, void Function(int)? pilih}) => Row(mainAxisSize: MainAxisSize.min, children: [
        for (var i = 1; i <= 5; i++)
          pilih == null
              ? Icon(i <= n.round() ? Icons.star_rounded : Icons.star_outline_rounded, size: s, color: Warna.emas)
              : IconButton(key: Key('bintang-$i'), tooltip: '$i bintang, ${_sebut[i]}', padding: EdgeInsets.zero, onPressed: () => pilih(i), icon: Icon(i <= n ? Icons.star_rounded : Icons.star_outline_rounded, size: s, color: Warna.emas)),
      ]);

  Future<void> _kirim() async {
    final p = Data.aktif, d = <String, dynamic>{'bintang': v, 'teks': teks.trim(), 'nama': p == null ? 'Tamu' : p.wali ? 'Wali santri' : p.nama.length > 60 ? p.nama.substring(0, 60) : p.nama, 'jenis': p == null ? 'tamu' : p.wali ? 'wali' : 'staff', 'versi': versiHp, 'status': 'tunggu', 'ts': DateTime.now().millisecondsSinceEpoch};
    if (!await simpan(context, () => Data.tulisUlasan(d), 'Terima kasih, penilaian Anda tersimpan')) return;
    await Hp.tulis('mq:ulasan-ku', d);
    if (mounted) {
      setState(() {
        ku = d;
        ubah = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Penilaian aplikasi',
        kol: const [],
        isi: (context) => [
          Kartu(anak: [
            Text(ubah ? 'Bagaimana aplikasi ini menurut Anda?' : 'Penilaian Anda', textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            Center(child: FittedBox(child: _bintang(v, s: ubah ? 40 : 28, pilih: ubah ? (x) => setState(() => v = x) : null))),
            if (ubah) ...[
              Text(v == 0 ? 'Ketuk bintangnya' : _sebut[v], textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, color: Warna.redup)),
              if (v > 0) ...[
                const SizedBox(height: 10),
                IsianTeks(label: 'Ulasan (boleh kosong)', nilai: teks, baris: 4, maks: 500, contoh: v >= 4 ? 'Apa yang paling Anda suka?' : 'Apa yang perlu kami perbaiki?', ubah: (t) => teks = t),
                TombolUtama(key: const Key('kirim-ulasan'), teks: 'Kirim penilaian', ketuk: _kirim),
                const Catatan('Ulasan tampil untuk semua orang setelah disetujui Admin.'),
              ],
            ] else ...[
              if (ada(ku['teks'])) Padding(padding: const EdgeInsets.only(top: 8), child: Text('${ku['teks']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, height: 1.5))),
              TextButton(onPressed: () => setState(() => ubah = true), child: const Text('Ubah penilaian')),
            ],
          ]),
          DaftarSekali(
            muat: () async => [await Data.satu('ulasanRingkas', 'ringkas') ?? <String, dynamic>{}],
            isi: (context, l, _) {
              final r = l.first, total = angka(r['n']) ?? 0, b = (r['b'] as List?) ?? const [], item = (r['item'] as List?) ?? const [];
              return [
                if (total == 0) const Keadaan('Belum ada penilaian. Jadilah yang pertama.', ikon: Icons.star_outline),
                if (total > 0)
                  Kartu(anak: [
                    Row(children: [
                      Column(children: [Text(fmtAngka(angka(r['rata']) ?? 0), style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w700)), _bintang(angka(r['rata']) ?? 0), Text('${fmtAngka(total)} penilaian', style: const TextStyle(fontSize: 12.5, color: Warna.redup))]),
                      const SizedBox(width: 18),
                      Expanded(child: Column(children: [for (var i = 5; i >= 1; i--) Row(children: [Text('$i', style: const TextStyle(fontSize: 12.5)), const SizedBox(width: 8), Expanded(child: Batang(b.length < i ? 0 : (angka(b[i - 1]) ?? 0) / total * 100, nada: 'gold'))])])),
                    ]),
                  ]),
                for (final x in item)
                  if (x is Map)
                    Kartu(anak: [
                      Text('${x['n']}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                      Text([if (_jenis[x['j']] != null && _jenis[x['j']] != x['n']) _jenis[x['j']]!, waktuRelatif(x['ts'])].join(', '), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                      _bintang(angka(x['b']) ?? 0, s: 16),
                      if (ada(x['t'])) Text('${x['t']}', style: const TextStyle(fontSize: 14.5, height: 1.5)),
                      if (ada(x['r'])) Container(width: double.infinity, margin: const EdgeInsets.only(top: 8), padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(14)), child: Text('Tim IT Pondok\n${x['r']}', style: const TextStyle(fontSize: 14, height: 1.5))),
                    ]),
              ];
            },
          ),
        ],
      );
}

// ---------- hapus akun ----------
class LayarHapusAkun extends StatefulWidget {
  const LayarHapusAkun({super.key});
  @override
  State<LayarHapusAkun> createState() => _LayarHapusAkunState();
}

class _LayarHapusAkunState extends State<LayarHapusAkun> {
  String alasan = '';
  bool terkirim = false;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Hapus akun',
        kol: const ['santriEdit', 'staffEdit'],
        isi: (context) {
          final p = Data.aktif!, s = p.wali ? ananda : _saya, u = '${s?[p.wali ? 'nis' : 'username'] ?? ''}', nama = p.wali ? 'Wali ${s?['nama']}' : '${s?['nama']}';
          return [
            const Kartu(anak: [Text('Anda bisa meminta akun ini dihapus. Setelah diproses Admin, akun tidak bisa dipakai masuk lagi.\n\nCatatan pendidikan santri (hafalan, absensi, nilai, rapor) adalah arsip resmi pondok dan tetap disimpan sesuai ketentuan pondok. Permintaan penghapusan data santri bisa diajukan wali kepada pondok.', style: TextStyle(fontSize: 14.5, height: 1.55))]),
            if (terkirim)
              const Perhatian('Permintaan sudah dikirim dan sedang menunggu Admin.')
            else
              Kartu(anak: [
                IsianTeks(label: 'Alasan (boleh kosong)', nilai: alasan, baris: 3, maks: 500, ubah: (v) => alasan = v),
                TombolUtama(teks: 'Kirim permintaan hapus akun', ikon: Icons.person_remove_outlined, merah: true, ketuk: () async {
                  if (!await tanya(context, 'Kirim permintaan hapus akun?', 'Admin akan menonaktifkan akun ini. Anda tidak bisa masuk lagi setelah diproses.', 'Kirim') || !context.mounted) return;
                  if (await simpan(context, () => Simpan.baru('hapusAkun', 'h', {'username': u, 'nama': nama, 'alasan': alasan.trim(), 'status': 'menunggu', 'ts': DateTime.now().millisecondsSinceEpoch}), 'Permintaan terkirim ke Admin') && mounted) setState(() => terkirim = true);
                }),
              ]),
          ];
        },
      );
}
