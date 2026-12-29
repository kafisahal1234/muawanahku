// Aplikasi dibuka tanpa akun (src/publik.js): Beranda, Al-Qur'an, Kabar, Pondok, dan Pengaturan. Masuk wali atau ustadz lewat tab Pondok.
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import 'adegan.dart' show GambarSitus;
import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart' show ribuan;
import 'data.dart';
import 'fiqih.dart';
import 'gaya.dart';
import 'infaq.dart';
import 'infaq_kabar.dart';
import 'isi_beranda.dart';
import 'kabar.dart';
import 'kartu_beranda.dart';
import 'kartu_sholat.dart';
import 'kepala_beranda.dart' show BilahRingkas;
import 'kuis.dart';
import 'kunci.dart' show AturHuruf, ukuranHuruf;
import 'layar_akun.dart' show LayarUlasan, versiHp;
import 'layar_artikel.dart';
import 'layar_atur.dart';
import 'layar_bantuan.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'layar_cari.dart';
import 'layar_dzikir.dart';
import 'layar_fiqih.dart';
import 'layar_kabar.dart' show bagikanKabar, lembarLapor;
import 'layar_kitab.dart';
import 'layar_kuis.dart';
import 'layar_quran.dart';
import 'layar_sholat.dart';
import 'layar_situs.dart' show waktuRelatif;
import 'layar_suara.dart' show MurottalKecil;
import 'layar_tafsir.dart';
import 'layar_tajwid.dart';
import 'layar_video.dart';
import 'lembar_bahasa.dart';
import 'material.dart';
import 'menu.dart';
import 'poster.dart';
import 'poster_tamu.dart';
import 'quran.dart' show WarnaQuran;
import 'tamu.dart';
import 'tema.dart';

const _akunPondok = 'muawanah.official', _merahHati = Color(0xFFE0245E);

/// Games Islami menanyakan nama lebih dulu, sekali per HP, hanya bila belum masuk akun.
Future<void> bukaGames(BuildContext context, Widget layar) async {
  if (Data.aktif == null && NamaTamu.nama.isEmpty) {
    if (await _lembarNama(context) != true || !context.mounted) return;
  }
  await buka<void>(context, layar);
}

Future<bool?> _lembarNama(BuildContext context, {bool ubah = false}) {
  var nama = NamaTamu.nama, salah = false;
  return lembar<bool>(context, ubah ? 'Data Anda' : 'Kenalan dulu', (c, set) => [
        IsianTeks(key: const Key('nama-tamu'), label: 'Nama', nilai: nama, maks: 40, contoh: 'Nama pemain', ubah: (v) => nama = v),
        if (salah) const Padding(padding: EdgeInsets.only(bottom: 8), child: Text('Tulis namanya dulu, minimal dua huruf.', style: TextStyle(fontSize: 13.5, color: Warna.merah))),
        const Catatan('Di papan juara hanya nama depan yang tampil. Nama lengkap hanya dibaca Admin pondok.'),
        TombolUtama(
          key: const Key('nama-tamu-simpan'),
          teks: ubah ? 'Simpan' : 'Mulai main',
          ketuk: () async {
            if (!NamaTamu.sah(nama)) return set(() => salah = true);
            await NamaTamu.simpan(nama);
            MainKuis.berubah.value++;
            if (c.mounted) Navigator.pop(c, true);
          },
        ),
      ]);
}

class LayarUtamaTamu extends StatefulWidget {
  const LayarUtamaTamu({super.key, required this.masuk});
  final VoidCallback masuk;

  static const tab = ['Beranda', "Al-Qur'an", 'Kabar', 'Pondok', 'Pengaturan'];

  @override
  State<LayarUtamaTamu> createState() => _LayarUtamaTamuState();
}

class _LayarUtamaTamuState extends State<LayarUtamaTamu> {
  String tab = 'Beranda';
  bool semua = false, ringkas = false;
  List<String>? urutan;
  List<Dok> slide = const [];
  ({int? skor, List<Map<String, dynamic>> video, List<Map<String, dynamic>> artikel})? kajian;
  final gulir = ScrollController();

  @override
  void initState() {
    super.initState();
    if (LayarUtamaTamu.tab.contains(Tema.tabAwal)) tab = Tema.tabAwal;
    Tema.tabAwal = 'Beranda';
    bacaUrutan(idTamu).then((u) => mounted ? setState(() => urutan = u) : null);
    KabarTamu.i.ikuti(8);
    NamaTamu.kirim();
    _muat();
  }

  Future<void> _muat() async {
    try {
      final l = [for (final x in ((await Data.satu('publik', 'slide-tamu'))?['l'] as List?) ?? const []) if (x is Map) x.cast<String, dynamic>()];
      if (mounted) setState(() => slide = l);
    } catch (e) {
      debugPrint('poster tamu: $e'); // poster bawaan tetap tampil
    }
    if (kajian == null && !Data.uji) {
      final k = await Data.muatKartu(idTamu);
      if (mounted) setState(() => kajian = k);
    }
    try {
      await Fiqih.muat();
      if (mounted) setState(() {});
    } catch (e) {
      debugPrint('soal: $e');
    }
  }

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  List<Menu> get _utama {
    final u = [for (final l in urutan ?? const <String>[]) ...menuTamu.where((m) => m.label == l)];
    return u.isEmpty ? menuTamu.take(7).toList() : u;
  }

  void _buka(String m) {
    void pergi(Widget w) => buka<void>(context, w);
    switch (m) {
      case "Al-Qur'an":
        pergi(const LayarQuran());
      case 'Dzikir & Doa':
        pergi(const LayarDzikir());
      case 'Tajwid':
        pergi(const DenganAjakan(wali: false, child: LayarTajwid()));
      case 'Fiqih':
        pergi(const LayarFiqih());
      case 'Kitab':
        pergi(const DenganAjakan(wali: false, child: LayarMaktabah()));
      case 'Games Islami':
        bukaGames(context, const {'balita', 'anak'}.contains(MainKuis.mode) ? const LayarKuis() : const DenganAjakan(wali: false, child: LayarKuis()));
      case 'Infaq':
        pergi(const LayarInfaq(wali: false));
      case 'Jadwal Sholat':
        pergi(const LayarSholat());
      case 'Tafsir' || 'Terjemah & Tafsir':
        pergi(const LayarTafsirAyat());
      case 'Tanya Kitab':
        pergi(const LayarTanyaKitab());
      case 'Hadits':
        pergi(const LayarInfoKitab(k: 'arbain'));
      case 'Video' || 'Video Islami':
        pergi(const LayarVideo());
      case 'Artikel' || 'Artikel Islami':
        pergi(const LayarArtikel());
    }
  }

  void _pilih(String t) {
    if (t == "Al-Qur'an") return _buka(t);
    setState(() {
      tab = t;
      ringkas = false;
    });
    if (gulir.hasClients) gulir.jumpTo(0);
    if (t == 'Kabar') KabarTamu.i.ikuti(8);
  }

  Future<void> _atur() async {
    final h = await Navigator.of(context).push(MaterialPageRoute<List<String>>(builder: (_) => LayarAtur(semua: menuTamu, utama: _utama)));
    if (h == null) return;
    await simpanUrutan(idTamu, h);
    if (mounted) setState(() => urutan = h);
  }

  Widget _judul(String t, [String? aksi, VoidCallback? ketuk]) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 8, 6),
        child: Row(children: [
          Expanded(child: Text(t, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
          if (aksi != null) TextButton(onPressed: ketuk, child: Text(aksi)) else const SizedBox(height: 48),
        ]),
      );

  List<Widget> _beranda() {
    final utama = _utama, lain = [for (final m in menuTamu) if (!utama.contains(m)) m], ringkasMenu = lain.isNotEmpty && !semua;
    final hari = Fiqih.siap ? Fiqih.harian(Data.sekarang(), n: 4) : const <SoalFiqih>[], w = Tema.gelap ? WarnaQuran.malam : WarnaQuran.terang;
    final kabar = [for (final k in KabarTamu.i.semua) if (k.x.ingat == null) k].take(8).toList();
    return [
      Stack(children: [
        PosterGeser(admin: slide, keProfil: () => _pilih('Pondok')),
        Positioned(
          right: 4,
          top: MediaQuery.paddingOf(context).top + 2,
          child: IconButton(
            key: const Key('tema-tamu'),
            tooltip: Tema.gelap ? 'Tampilan terang' : 'Tampilan gelap',
            style: IconButton.styleFrom(backgroundColor: const Color(0x8006281F), fixedSize: const Size(38, 38), minimumSize: const Size(38, 38), tapTargetSize: MaterialTapTargetSize.padded),
            onPressed: () => Tema.atur(Tema.gelap ? 'terang' : 'gelap'),
            icon: Icon(Tema.gelap ? Icons.light_mode_outlined : Icons.dark_mode_outlined, size: 20, color: Colors.white),
          ),
        ),
      ]),
      Transform.translate(
        offset: const Offset(0, -20),
        child: Container(
          decoration: const BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
          padding: const EdgeInsets.fromLTRB(12, 13, 12, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const Padding(padding: EdgeInsets.fromLTRB(4, 0, 4, 10), child: Text("Kampung Qur'an Al Muawanah", key: Key('nama-pondok'), style: TextStyle(fontSize: 20, height: 1.3, fontWeight: FontWeight.w700))),
            KartuSholat(buka: () => _buka('Jadwal Sholat')),
          ]),
        ),
      ),
      BagianMenu(
        tampil: ringkasMenu ? [...utama, const Menu('Lainnya', 'lainnya', 'emerald')] : [...utama, ...lain],
        angka: (_) => 0,
        ketuk: (m) => m.label == 'Lainnya' ? setState(() => semua = true) : _buka(m.label),
        atur: _atur,
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 14),
        child: Material(
          color: const Wl(0xFFF2F6F3),
          borderRadius: BorderRadius.circular(16),
          child: InkWell(
            key: const Key('cari-tamu'),
            borderRadius: BorderRadius.circular(16),
            onTap: () => buka<void>(context, LayarCari(bukaMenu: _buka)),
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 14, vertical: 14),
              child: Row(children: [Icon(Icons.search, size: 21, color: Warna.redup), SizedBox(width: 10), Expanded(child: Text('Cari surah, doa, kitab, atau pertanyaan', style: TextStyle(fontSize: 14.5, color: Warna.redup)))]),
            ),
          ),
        ),
      ),
      pemisahBagian,
      SpandukInfaq(buka: () => _buka('Infaq')),
      pemisahBagian,
      KartuHariIni(buka: _buka),
      if (hari.isNotEmpty) ...[
        pemisahBagian,
        _judul('Sering ditanyakan', 'Tanya sendiri', () => _buka('Tanya Kitab')),
        Padding(padding: const EdgeInsets.fromLTRB(12, 0, 12, 14), child: wadahFiqih(w, [for (final s in hari) BarisSoal(s, w: w, ketuk: () => buka<void>(context, LayarSoalFiqih(id: s.id)))])),
      ],
      if (kabar.isNotEmpty) ...[
        pemisahBagian,
        _judul('Kabar pondok', 'Semua kabar', () => _pilih('Kabar')),
        SizedBox(
          height: 190 + MediaQuery.textScalerOf(context).scale(74),
          child: ListView.separated(
            key: const Key('rak-kabar'),
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 2, 16, 14),
            itemCount: kabar.length,
            separatorBuilder: (_, __) => const SizedBox(width: 12),
            itemBuilder: (_, i) => SizedBox(
              width: 148,
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () => buka<void>(context, LayarSatuKabar(id: kabar[i].x.id, masuk: widget.masuk)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  ClipRRect(borderRadius: BorderRadius.circular(16), child: SizedBox(width: 148, height: 185, child: SampulKabar(x: kabar[i].x))),
                  const SizedBox(height: 6),
                  Flexible(child: Text(kabar[i].x.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, height: 1.25, fontWeight: FontWeight.w600))),
                  Text(waktuRelatif(kabar[i].x.waktu), style: const TextStyle(fontSize: 12, color: Warna.redup)),
                ]),
              ),
            ),
          ),
        ),
      ],
      if (kajian != null && (kajian!.video.isNotEmpty || kajian!.artikel.isNotEmpty)) ...[pemisahBagian, KartuKajian(video: kajian!.video, artikel: kajian!.artikel, buka: _buka)],
    ];
  }

  Widget _kepala(String t, [String ket = '']) => Container(
        width: double.infinity,
        decoration: const BoxDecoration(color: WarnaDasar.kepala, borderRadius: BorderRadius.vertical(bottom: Radius.circular(26))),
        padding: EdgeInsets.fromLTRB(18, MediaQuery.paddingOf(context).top + 16, 18, 20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t, style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w700, color: Colors.white)),
          if (ket.isNotEmpty) Text(ket, style: const TextStyle(fontSize: 14, color: Colors.white)),
        ]),
      );

  // ---------- Pondok ----------
  List<Widget> _pondok() {
    final s = Psb.status();
    Widget baris(String a, String b) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: Text(a, style: const TextStyle(fontSize: 14.5, color: Warna.redup))), const SizedBox(width: 10), Flexible(child: Text(b, textAlign: TextAlign.right, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)))]),
        );
    return [
      ClipRRect(
        borderRadius: const BorderRadius.vertical(bottom: Radius.circular(26)),
        child: SizedBox(
          height: 250,
          child: Stack(fit: StackFit.expand, children: [
            Image.asset('assets/gedung.webp', fit: BoxFit.cover, alignment: const Alignment(0, -.2), semanticLabel: 'Gedung pondok'),
            const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.center, end: Alignment.bottomCenter, colors: [Color(0x00053020), Color(0xEB053020)]))),
            const Positioned(
              left: 16,
              right: 16,
              bottom: 16,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text("Kampung Qur'an Al Muawanah", style: TextStyle(fontSize: 23, height: 1.2, fontWeight: FontWeight.w700, color: Colors.white)),
                SizedBox(height: 4),
                Text('Pondok tahfidz modern di Metro, Lampung', style: TextStyle(fontSize: 14.5, color: Colors.white)),
              ]),
            ),
          ]),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 8),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Kartu(judul: 'Wali santri atau ustadz?', anak: [
            const Text('Masuk dengan username dan kata sandi dari pondok. Wali bisa melihat hafalan, kehadiran, dan rekap ananda.', style: TextStyle(fontSize: 14.5, height: 1.5)),
            const SizedBox(height: 12),
            TombolUtama(key: const Key('tamu-masuk'), teks: 'Masuk Wali / Ustadz', ikon: Icons.login, ketuk: () async => widget.masuk()),
          ]),
          Kartu(anak: [
            const Text("Pondok tahfidz khusus putra tingkat SMP dan SMA yang memadukan hafalan Al-Qur'an, pembinaan adab di asrama, dan pelajaran sekolah.", style: TextStyle(fontSize: 14.5, height: 1.5)),
            const SizedBox(height: 8),
            baris('Pondok 29', 'Kelas 7 dan 8'),
            baris('Pondok 21', 'Kelas 9'),
            baris('Target hafalan', '2 juz tiap semester'),
          ]),
          Kartu(judul: 'Penerimaan santri baru${Psb.tayang() ? ' ${Psb.tahun}' : ''}', anak: [
            if (Psb.tayang()) ...[
              for (final g in Psb.gelombang)
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 9),
                  decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
                  child: Row(children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Gelombang ${g.n}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                        Text('${g.t.$1} ${g.t.$2}${g.ket.isEmpty ? '' : ', ${g.ket}'}', style: const TextStyle(fontSize: 14, color: Warna.redup)),
                      ]),
                    ),
                    if (g.n == s.kini) const Pil('Sedang dibuka', nada: 'green'),
                  ]),
                ),
              const SizedBox(height: 12),
              Row(children: [
                for (final (i, (f, t)) in const [('psb1', 'Poster penerimaan santri baru'), ('psb2', 'Poster jadwal dan informasi PSB')].indexed) ...[
                  if (i > 0) const SizedBox(width: 10),
                  Expanded(
                    child: Semantics(
                      button: true,
                      label: '$t, ketuk untuk memperbesar',
                      excludeSemantics: true,
                      child: InkWell(
                        onTap: () => buka<void>(context, _LihatPoster('tamu/$f.webp', t)),
                        child: ClipRRect(borderRadius: BorderRadius.circular(14), child: AspectRatio(aspectRatio: .72, child: GambarSitus('tamu/$f.webp', fit: BoxFit.cover, ganti: const ColoredBox(color: Warna.hijauMuda, child: SizedBox.expand())))),
                      ),
                    ),
                  ),
                ],
              ]),
              const SizedBox(height: 12),
            ],
            const Text('Program, rincian biaya, dan pendaftaran lewat WhatsApp ada di website PSB. Alamat: Jl. Dewi Sartika 29, Banjarsari, Metro Utara, Kota Metro.', style: TextStyle(fontSize: 14.5, height: 1.5)),
            const SizedBox(height: 12),
            TombolUtama(teks: 'Buka website pendaftaran', ikon: Icons.open_in_new, garis: true, ketuk: () => bukaTautan(context, Psb.web)),
          ]),
          Kartu(judul: 'Ikuti pondok', anak: [
            BarisDaftar(judul: 'Instagram', ket: '@muawanah.official', ikon: Icons.photo_camera_outlined, ketuk: () => bukaTautan(context, 'https://www.instagram.com/muawanah.official')),
            BarisDaftar(judul: 'TikTok', ket: '@muawanah.id', ikon: Icons.music_note_outlined, ketuk: () => bukaTautan(context, 'https://www.tiktok.com/@muawanah.id')),
          ]),
        ]),
      ),
    ];
  }

  // ---------- Pengaturan ----------
  void _tema() => lembar<void>(context, 'Tampilan', (c, _) => [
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
              Tema.tabAwal = 'Pengaturan';
              Tema.atur(k);
              if (Tema.gelap == lama) Tema.tabAwal = 'Beranda';
              if (mounted) setState(() {});
            },
          ),
      ]);

  void _huruf() => lembar<void>(context, 'Ukuran huruf', (c, set) => [
        for (final (k, t, ket, _) in ukuranHuruf)
          BarisDaftar(key: Key('huruf-$k'), judul: t, ket: ket, ikon: Icons.format_size, kanan: AturHuruf.nilai.value == k ? const Icon(Icons.check, color: Warna.selesai) : null, ketuk: () => set(() => AturHuruf.atur(k))),
      ]);

  List<Widget> _pengaturan() {
    Widget b(IconData i, String t, VoidCallback ketuk, [String? nilai]) => BarisDaftar(ikon: i, judul: t, ket: nilai, kanan: const Icon(Icons.chevron_right, color: Warna.redup), ketuk: ketuk);
    return [
      _kepala('Pengaturan'),
      Padding(
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 8),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (NamaTamu.nama.isNotEmpty)
            Kartu(anak: [b(Icons.person_outline, NamaTamu.nama, () async {
              if (await _lembarNama(context, ubah: true) == true && mounted) setState(() {});
            }, 'Nama untuk Games Islami')]),
          Kartu(judul: 'Umum', anak: [
            b(Icons.dark_mode_outlined, 'Tampilan', _tema, pilihanTema.firstWhere((x) => x.$1 == Tema.pilihan.value, orElse: () => pilihanTema.first).$3),
            ValueListenableBuilder(valueListenable: AturHuruf.nilai, builder: (_, v, __) => b(Icons.format_size, 'Ukuran huruf', _huruf, ukuranHuruf.firstWhere((u) => u.$1 == v, orElse: () => ukuranHuruf.first).$2)),
            b(Icons.language, 'Bahasa', () => lembarBahasa(context, 'Pengaturan'), namaBahasa()),
            b(Icons.grid_view_outlined, 'Susunan menu Beranda', _atur),
            b(Icons.bookmark_outline, 'Ayat yang disimpan', () => buka<void>(context, const LayarAyatTersimpan())),
          ]),
          Kartu(judul: 'Ibadah', anak: [
            b(Icons.menu_book_outlined, "Al-Qur'an", () => buka<void>(context, const LayarAturQuran())),
            b(Icons.location_on_outlined, 'Lokasi dan pengingat waktu sholat', () => _buka('Jadwal Sholat')),
          ]),
          Kartu(judul: 'Tentang aplikasi', anak: [
            b(Icons.share_outlined, 'Bagikan aplikasi',
                () => SharePlus.instance.share(ShareParams(text: "MuawanahQu: Al-Qur'an, dzikir, jadwal sholat, kitab, dan Games Islami dalam satu aplikasi.\nhttps://login.muawanahqu.com"))),
            b(Icons.star_outline, 'Beri penilaian dan masukan', () => buka<void>(context, const LayarUlasan())),
            b(Icons.public, 'Ikuti media sosial pondok', () {
              _pilih('Pondok');
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (gulir.hasClients) gulir.animateTo(gulir.position.maxScrollExtent, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
              });
            }),
            b(Icons.shield_outlined, 'Kebijakan Privasi', () => buka<void>(context, const LayarPrivasi())),
            b(Icons.info_outline, 'Tentang MuawanahQu', () => buka<void>(context, const LayarTentang()), 'Versi $versiHp'),
          ]),
        ]),
      ),
    ];
  }

  // ---------- Kabar ----------
  List<Widget> _kabar() {
    final k = KabarTamu.i, l = k.semua;
    return [
      _kepala('Kabar Pondok'),
      const SizedBox(height: 6),
      if (!k.siap)
        const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
      else if (k.galat)
        Padding(padding: const EdgeInsets.all(24), child: Column(children: [const Keadaan('Kabar belum bisa dimuat. Periksa internet lalu coba lagi.', ikon: Icons.wifi_off), TextButton(onPressed: k.ulangi, child: const Text('Coba lagi'))]))
      else if (l.isEmpty)
        const Padding(padding: EdgeInsets.all(24), child: Keadaan("Belum ada kabar. Tasmi', selesai juz, milad, dan pengumuman pondok tampil di sini.", ikon: Icons.newspaper_outlined)),
      for (final x in l) KartuKabarTamu(key: ValueKey(x.x.id), k: x, masuk: widget.masuk),
      if (k.siap && !k.galat && l.isNotEmpty)
        Padding(
          padding: const EdgeInsets.all(20),
          child: Center(child: k.lagi ? const CircularProgressIndicator() : const Text('Anda sudah melihat semua kabar', style: TextStyle(fontSize: 13.5, color: Warna.redup))),
        ),
    ];
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: KabarTamu.i,
        builder: (context, _) => AnnotatedRegion(
          value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
          child: Scaffold(
            backgroundColor: Warna.kartu,
            body: Stack(children: [
              NotificationListener<ScrollUpdateNotification>(
                onNotification: (n) {
                  if (n.metrics.axis != Axis.vertical) return false;
                  final r = tab == 'Beranda' && n.metrics.pixels > 330;
                  if (r != ringkas) setState(() => ringkas = r);
                  if (tab == 'Kabar' && n.metrics.extentAfter < 700 && KabarTamu.i.lagi && KabarTamu.i.siap) KabarTamu.i.ikuti(KabarTamu.i.batas + 6);
                  return false;
                },
                child: RefreshIndicator(
                  onRefresh: _muat,
                  child: ListView(
                    key: Key('tamu-$tab'),
                    controller: gulir,
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.only(bottom: 16),
                    children: switch (tab) { 'Kabar' => _kabar(), 'Pondok' => _pondok(), 'Pengaturan' => _pengaturan(), _ => _beranda() },
                  ),
                ),
              ),
              Positioned(left: 0, right: 0, top: 0, child: BilahRingkas(tampil: tab == 'Beranda' && ringkas, buka: () => gulir.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut))),
            ]),
            bottomNavigationBar: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              const MurottalKecil(),
              TabBawah(tab: LayarUtamaTamu.tab, aktif: tab, pilih: _pilih),
            ]),
          ),
        ),
      );
}

class _LihatPoster extends StatelessWidget {
  const _LihatPoster(this.alamat, this.nama);
  final String alamat, nama;
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white, title: Text(nama, style: const TextStyle(fontSize: 16))),
        body: InteractiveViewer(maxScale: 5, child: Center(child: GambarSitus(alamat, fit: BoxFit.contain, ganti: const Text('Poster belum termuat', style: TextStyle(color: Colors.white))))),
      );
}

/// Satu kabar dari rak Beranda, diikuti kabar lainnya.
class LayarSatuKabar extends StatelessWidget {
  const LayarSatuKabar({super.key, required this.id, required this.masuk});
  final String id;
  final VoidCallback masuk;

  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: Warna.kartu,
        body: Column(children: [
          const Kepala(judul: 'Kabar Pondok'),
          Expanded(
            child: ListenableBuilder(
              listenable: KabarTamu.i,
              builder: (context, _) {
                final l = [for (final k in KabarTamu.i.semua) if (k.x.ingat == null) k], ini = l.where((k) => k.x.id == id).firstOrNull;
                return ListView(padding: const EdgeInsets.only(bottom: 24), children: [
                  if (ini == null) const Padding(padding: EdgeInsets.all(24), child: Keadaan('Kabar ini belum bisa ditampilkan. Mungkin sudah dihapus.', ikon: Icons.newspaper_outlined)) else KartuKabarTamu(k: ini, masuk: masuk, terbuka: true),
                  const Padding(padding: EdgeInsets.fromLTRB(16, 8, 16, 4), child: Text('Kabar lainnya', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
                  for (final k in l.where((k) => k.x.id != id).take(5)) KartuKabarTamu(key: ValueKey(k.x.id), k: k, masuk: masuk),
                ]);
              },
            ),
          ),
        ]),
      );
}

Future<void> _ajakMasuk(BuildContext context, String apa, VoidCallback masuk) => lembar<void>(context, 'Khusus akun pondok', (c, _) => [
      Text('$apa hanya untuk ustadz dan wali santri yang sudah punya akun.', style: const TextStyle(fontSize: 15.5, height: 1.5)),
      const SizedBox(height: 6),
      const Text('Wali santri masuk dengan username dan kata sandi dari pondok.', style: TextStyle(fontSize: 14, color: Warna.redup)),
      const SizedBox(height: 14),
      TombolUtama(
        key: const Key('ajak-masuk'),
        teks: 'Masuk ke akun',
        ikon: Icons.login,
        ketuk: () async {
          Navigator.of(context).popUntil((r) => r.isFirst);
          masuk();
        },
      ),
      const SizedBox(height: 8),
      TextButton(onPressed: () => Navigator.pop(c), child: const Text('Nanti saja')),
    ]);

/// Komentar hanya dibaca; menulis perlu akun. Komentar yang dilaporkan hilang di HP ini.
Future<void> _komentar(BuildContext context, KabarUmum k, VoidCallback masuk) => lembar<void>(context, 'Komentar', (c, set) {
      final semua = [for (final x in (k.d['komen'] as List?) ?? const []) if (x is Map && KabarData.tampil('${x['id']}', '')) x]
        ..sort((a, b) => (b['p'] == true ? 1 : 0) != (a['p'] == true ? 1 : 0) ? (b['p'] == true ? 1 : 0) - (a['p'] == true ? 1 : 0) : (angka(a['ts']) ?? 0).compareTo(angka(b['ts']) ?? 0));
      final ids = {for (final x in semua) x['id']};
      Widget baris(Map x, bool anak) => Padding(
            padding: EdgeInsets.fromLTRB(anak ? 44 : 0, 6, 0, 6),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              CircleAvatar(radius: anak ? 13 : 17, backgroundColor: Warna.hijauMuda, child: Text('${x['n'] ?? '?'}'.characters.firstOrNull ?? '?', style: TextStyle(fontSize: anak ? 11 : 14, fontWeight: FontWeight.w700, color: Warna.hijau))),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text.rich(TextSpan(children: [
                    TextSpan(text: '${x['n']} ', style: const TextStyle(fontWeight: FontWeight.w700)),
                    TextSpan(text: '${waktuRelatif(x['ts'])}${x['p'] == true ? ', disematkan' : ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  ])),
                  Text('${x['t']}', style: const TextStyle(fontSize: 14.5, height: 1.4)),
                  Row(children: [
                    if ((angka(x['s']) ?? 0) > 0) Padding(padding: const EdgeInsets.only(right: 12), child: Text('${x['s']} suka', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
                    TextButton(
                      style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(48, 40)),
                      onPressed: () async {
                        if (await lembarLapor(c, jenis: 'komentar', target: '${x['id']}', kabar: k.x.id, isi: '${x['t']}', dari: '') && c.mounted) set(() {});
                      },
                      child: const Text('Laporkan', style: TextStyle(fontSize: 12.5)),
                    ),
                  ]),
                ]),
              ),
            ]),
          );
      return [
        if (semua.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 20), child: Text('Belum ada komentar', textAlign: TextAlign.center, style: TextStyle(color: Warna.redup))),
        for (final x in semua.where((x) => x['b'] == null || !ids.contains(x['b']))) ...[
          baris(x, false),
          for (final y in semua.where((y) => y['b'] == x['id'])) baris(y, true),
        ],
        const SizedBox(height: 10),
        TombolUtama(key: const Key('komen-masuk'), teks: 'Masuk untuk berkomentar', ikon: Icons.mode_comment_outlined, ketuk: () async {
          Navigator.pop(c);
          await _ajakMasuk(context, 'Menulis komentar', masuk);
        }),
      ];
    });

/// Satu kabar untuk tamu: suka, bagikan, dan baca komentar.
class KartuKabarTamu extends StatefulWidget {
  const KartuKabarTamu({super.key, required this.k, required this.masuk, this.terbuka = false});
  final KabarUmum k;
  final VoidCallback masuk;
  final bool terbuka;

  @override
  State<KartuKabarTamu> createState() => _KartuKabarTamuState();
}

class _KartuKabarTamuState extends State<KartuKabarTamu> with SingleTickerProviderStateMixin {
  late bool terbuka = widget.terbuka;
  int hal = 0;
  late final _hati = AnimationController(vsync: this, duration: const Duration(milliseconds: 750));

  @override
  void dispose() {
    _hati.dispose();
    super.dispose();
  }

  Future<void> _suka(bool ya) async {
    HapticFeedback.lightImpact();
    if (ya && !MediaQuery.disableAnimationsOf(context)) _hati.forward(from: 0);
    if (!await KabarTamu.i.gantiSuka(widget.k.x.id, ya) && mounted) pesan(context, 'Suka belum bisa disimpan. Coba lagi nanti.');
  }

  Widget _aksi(String label, IconData i, int n, VoidCallback ketuk, {Color? warna, Key? kunci}) => Semantics(
        button: true,
        label: '$label${n > 0 ? ', $n' : ''}',
        excludeSemantics: true,
        child: InkWell(
          key: kunci,
          onTap: ketuk,
          borderRadius: BorderRadius.circular(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
            child: Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(i, size: 26, color: warna ?? Warna.tinta),
              if (n > 0) Padding(padding: const EdgeInsets.only(left: 5, right: 4), child: Text(ribuan(n), style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
            ]),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final x = widget.k.x, d = widget.k.d, ingat = x.ingat != null, saya = KabarTamu.i.suka(x.id), n = KabarTamu.jumlahSuka(d, saya), nk = ((d['komen'] as List?) ?? const []).length;
    final nama = saya ? 'Anda' : '${((d['suka'] as List?) ?? const []).firstOrNull ?? ''}';
    const tebal = TextStyle(fontWeight: FontWeight.w700);
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 9, 14, 9),
          child: Row(children: [
            CircleAvatar(radius: 19, backgroundColor: Warna.hijauMuda, child: ClipOval(child: Image.asset('assets/logo.png', width: 34, height: 34))),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text(_akunPondok, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                Text([x.rubrik, waktuRelatif(x.waktu)].where((s) => s.isNotEmpty).join(', '), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              ]),
            ),
          ]),
        ),
        GestureDetector(
          onDoubleTap: ingat ? null : () => _suka(true),
          child: Stack(alignment: Alignment.center, children: [
            x.tipe == 'album'
                ? AspectRatio(
                    aspectRatio: 4 / 5,
                    child: FotoKabar(
                      x: x,
                      isi: (l) => Stack(children: [
                        PageView(onPageChanged: (i) => setState(() => hal = i), children: [for (final f in l) ColoredBox(color: const Color(0xFF0E1A13), child: gambarSimpan(f, label: x.judul))]),
                        if (l.length > 1)
                          Positioned(
                            top: 12,
                            right: 12,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(color: const Color(0x99000000), borderRadius: BorderRadius.circular(20)),
                              child: Text('${hal + 1}/${l.length}', style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600)),
                            ),
                          ),
                      ]),
                    ),
                  )
                : SampulKabar(x: x),
            IgnorePointer(
              child: AnimatedBuilder(
                animation: _hati,
                builder: (context, _) {
                  final v = _hati.value;
                  if (v == 0 || v == 1) return const SizedBox();
                  return Opacity(
                    opacity: v < .7 ? 1 : (1 - v) / .3,
                    child: Transform.scale(scale: Curves.elasticOut.transform((v * 1.6).clamp(0.0, 1.0)), child: const Icon(Icons.favorite, size: 104, color: Colors.white, shadows: [Shadow(blurRadius: 18, color: Color(0x66000000))])),
                  );
                },
              ),
            ),
          ]),
        ),
        if (!ingat)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Wrap(children: [
              _aksi('Suka', saya ? Icons.favorite : Icons.favorite_border, n, () => _suka(!saya), warna: saya ? _merahHati : null, kunci: Key('suka-${x.id}')),
              _aksi('Komentar', Icons.mode_comment_outlined, nk, () => _komentar(context, widget.k, widget.masuk), kunci: Key('komen-${x.id}')),
              _aksi('Bagikan', Icons.send_outlined, (angka(d['nBagi']) ?? 0).toInt(), () => bagikanKabar(context, x), kunci: Key('bagi-${x.id}')),
            ]),
          ),
        Padding(
          padding: EdgeInsets.fromLTRB(14, ingat ? 10 : 0, 14, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (!ingat && n > 0)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Text.rich(TextSpan(children: [
                  const TextSpan(text: 'Disukai '),
                  TextSpan(text: nama.isEmpty ? '$n orang' : nama, style: tebal),
                  if (nama.isNotEmpty && n > 1) ...[const TextSpan(text: ' dan '), TextSpan(text: '${n - 1} lainnya', style: tebal)],
                ])),
              ),
            InkWell(
              onTap: terbuka ? null : () => setState(() => terbuka = true),
              child: Text.rich(
                TextSpan(children: [
                  const TextSpan(text: '$_akunPondok ', style: tebal),
                  TextSpan(text: '${x.judul}${RegExp(r'[.!?]$').hasMatch(x.judul) ? '' : '.'} '),
                  if (terbuka || x.isi.length < 80) TextSpan(text: x.isi) else TextSpan(text: '${x.isi.substring(0, 70).replaceFirst(RegExp(r'\s+\S*$'), '')}… '),
                  if (!terbuka && (x.isi.length >= 80 || x.fakta.isNotEmpty)) const TextSpan(text: ' selengkapnya', style: TextStyle(color: Warna.redup)),
                ]),
                key: Key('isi-${x.id}'),
                style: const TextStyle(fontSize: 14.5, height: 1.45),
              ),
            ),
            if (terbuka && x.fakta.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Wrap(spacing: 14, runSpacing: 4, children: [
                  for (final (a, v) in x.fakta) Text.rich(TextSpan(children: [TextSpan(text: '$a: ', style: const TextStyle(color: Warna.redup)), TextSpan(text: v, style: tebal)]), style: const TextStyle(fontSize: 13.5)),
                ]),
              ),
            if (terbuka && x.catatan.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Catatan penguji: ${x.catatan}', style: const TextStyle(fontSize: 14, height: 1.4))),
            if (!ingat)
              InkWell(
                onTap: () => _komentar(context, widget.k, widget.masuk),
                child: Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(nk == 0 ? 'Belum ada komentar' : 'Lihat semua $nk komentar', style: const TextStyle(fontSize: 13.5, color: Warna.redup))),
              ),
          ]),
        ),
      ]),
    );
  }
}
