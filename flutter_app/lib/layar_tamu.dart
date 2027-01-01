// Aplikasi dibuka tanpa akun (src/publik.js): Beranda, Al-Qur'an, Kabar, Pondok, dan Pengaturan. Masuk wali atau ustadz lewat tab Pondok.
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:share_plus/share_plus.dart';

import 'adzan.dart';
import 'pembaruan.dart';
import 'geser.dart';
import 'adegan.dart' show GambarSitus;
import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart' show ribuan;
import 'data.dart';
import 'fiqih.dart';
import 'gerak_tampil.dart';
import 'gaya.dart';
import 'infaq.dart';
import 'infaq_kabar.dart';
import 'kabar_infaq.dart';
import 'isi_beranda.dart';
import 'kabar.dart';
import 'kartu_beranda.dart';
import 'kartu_sholat.dart';
import 'kepala_beranda.dart' show BilahRingkas, LatarJam;
import 'kuis.dart';
import 'kunci.dart' show AturHuruf, ukuranHuruf;
import 'layar_bahasa.dart' show LayarBahasa;
import 'layar_akun.dart' show LayarUlasan, versiHp;
import 'layar_artikel.dart';
import 'layar_atur.dart';
import 'layar_bantuan.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'layar_cari.dart';
import 'layar_dzikir.dart';
import 'layar_fiqih.dart';
import 'layar_google.dart' show logoGoogle;
import 'layar_kabar.dart' show bagikanKabar, lembarLapor;
import 'layar_kitab.dart';
import 'layar_kuis.dart';
import 'layar_quran.dart';
import 'layar_sholat.dart';
import 'layar_simpan_tamu.dart';
import 'layar_situs.dart' show waktuRelatif;
import 'layar_suara.dart' show MurottalKecil;
import 'layar_tafsir.dart';
import 'layar_tajwid.dart';
import 'layar_video.dart';
import 'lembar_bahasa.dart';
import 'nav_kecil.dart';
import 'material.dart';
import 'menu.dart';
import 'menu_lainnya.dart';
import 'poster.dart';
import 'poster_tamu.dart';
import 'tamu.dart';
import 'tamu_simpan.dart';
import 'tema.dart';
import 'lokasi_sholat.dart' show tanyaLokasiTamu;
import 'waktu.dart' show lokasiSholat;

const _akunPondok = 'muawanah.official', _merahHati = Color(0xFFE0245E);

// Lambang merek yang sama dengan web (src/ikon_sosmed.js).
const _ikonInstagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#fff" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>';
const _ikonTiktok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#fff" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>';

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
        if (ubah && NamaTamu.nama.isNotEmpty)
          TextButton(
            key: const Key('hapus-data-tamu'),
            onPressed: () async {
              if (await hapusDataTamu(c) && c.mounted) Navigator.pop(c, true);
            },
            style: TextButton.styleFrom(foregroundColor: Warna.merah),
            child: const Text('Hapus data saya'),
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

class _LayarUtamaTamuState extends State<LayarUtamaTamu> with WidgetsBindingObserver {
  String tab = 'Beranda';
  bool ringkas = false, lewatPoster = false;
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
    SimpanTamu.berubah.addListener(_segar);
    if (SimpanTamu.ada && !Data.contoh) {
      WidgetsBinding.instance.addObserver(this);
      _simpan = [Timer(const Duration(seconds: 4), SimpanTamu.latar), Timer.periodic(const Duration(minutes: 5), (_) => SimpanTamu.latar())];
    }
    _muat();
    if (!Data.contoh) Future<void>.delayed(const Duration(milliseconds: 3500), () => mounted ? Pembaruan.kabari(context) : null);
    if (!Data.contoh) Adzan.tanyaTamu().then((_) => tanyaLokasiTamu());
  }

  List<Timer> _simpan = const [];
  void _segar() => mounted ? setState(() {}) : null;

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) SimpanTamu.latar();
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
    SimpanTamu.berubah.removeListener(_segar);
    WidgetsBinding.instance.removeObserver(this);
    for (final t in _simpan) {
      t.cancel();
    }
    gulir.dispose();
    super.dispose();
  }

  List<Menu> get _utama {
    final u = [for (final l in urutan ?? const <String>[]) ...menuTamu.where((m) => m.label == l)];
    return u.isEmpty ? menuTamu.take(maksMenu(context, menuTamu.length)).toList() : u;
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
      case 'Kamus Bahasa':
        pergi(const LayarBahasa());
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
    setState(() {
      tab = t;
      ringkas = lewatPoster = false;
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

  TextStyle get _judulTamu => gayaJudulBagian.copyWith(color: WarnaTamu.tinta);

  Widget _judul(String t, [String? aksi, VoidCallback? ketuk]) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 8, 6),
        child: Row(children: [
          Expanded(child: Text(t, style: _judulTamu.copyWith(letterSpacing: -.25))),
          if (aksi != null)
            TextButton(
              onPressed: ketuk,
              style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8), minimumSize: const Size(48, 44), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Text(aksi, style: TextStyle(fontSize: 14, letterSpacing: 0, fontWeight: FontWeight.w700, color: WarnaTamu.teks)),
                const SizedBox(width: 2),
                ikonGarisSvg('right', 15, WarnaTamu.teks),
              ]),
            )
          else
            const SizedBox(height: 44),
        ]),
      );

  List<Widget> _beranda() {
    final utama = _utama, lain = [for (final m in menuTamu) if (!utama.contains(m)) m], ringkasMenu = lain.isNotEmpty;
    final hari = Fiqih.siap ? Fiqih.harian(Data.sekarang(), n: 4) : const <SoalFiqih>[];
    final kabar = [for (final k in KabarTamu.i.semua) if (k.x.ingat == null) k].take(8).toList();
    return [
      PosterGeser(admin: slide, keProfil: () => _pilih('Pondok')),
      Transform.translate(
        offset: const Offset(0, -20),
        child: Container(
          decoration: BoxDecoration(color: WarnaTamu.dasar, borderRadius: const BorderRadius.vertical(top: Radius.circular(22))),
          padding: const EdgeInsets.fromLTRB(16, 13, 16, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Padding(padding: const EdgeInsets.only(bottom: 10), child: Text("Kampung Qur'an Al\u00A0Muawanah", key: const Key('nama-pondok'), style: TextStyle(fontSize: 20, height: 1.3, letterSpacing: -.3, fontWeight: FontWeight.w700, color: WarnaTamu.tinta))),
            KartuSholat(buka: () => _buka('Jadwal Sholat')),
          ]),
        ),
      ),
      Transform.translate(
        offset: const Offset(0, -20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          BagianMenu(
            tampil: ringkasMenu ? [...utama, const Menu('Lainnya', 'lainnya', 'emerald')] : [...utama, ...lain],
            angka: (_) => 0,
            ketuk: (m) => m.label == 'Lainnya' ? bukaLainnya(context, menu: lain, angka: (_) => 0, ketuk: (x) => _buka(x.label)) : _buka(m.label),
            atur: _atur,
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: Material(
              color: WarnaTamu.kartu,
              borderRadius: BorderRadius.circular(25),
              child: InkWell(
                key: const Key('cari-tamu'),
                borderRadius: BorderRadius.circular(25),
                onTap: () => buka<void>(context, LayarCari(bukaMenu: _buka)),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 50),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                    child: Row(children: [
                      ikonGarisSvg('search', 20, WarnaTamu.teks),
                      const SizedBox(width: 11),
                      Expanded(child: Text('Cari surah, doa, kitab, atau pertanyaan', style: TextStyle(fontSize: 14.5, height: 1.3, letterSpacing: 0, color: WarnaTamu.redup))),
                    ]),
                  ),
                ),
              ),
            ),
          ),
          pemisahBagian,
          SpandukInfaq(buka: () => _buka('Infaq')),
          const AjakSimpanTamu(),
          ColoredBox(color: WarnaTamu.muda, child: const KartuHariIni()),
      if (hari.isNotEmpty) ...[
        _judul('Sering ditanyakan', 'Tanya sendiri', () => _buka('Tanya Kitab')),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
          child: _kotak([
            for (final s in hari)
              InkWell(
                key: Key('soal-${s.id}'),
                onTap: () => buka<void>(context, LayarSoalFiqih(id: s.id)),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(11, 13, 12, 13),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const ExcludeSemantics(child: SizedBox(width: 24, child: Text('س', textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Amiri', fontSize: 25, height: 1, color: Wt(0xFFA3262A))))),
                    const SizedBox(width: 10),
                    Expanded(child: Text(s.tanya, style: TextStyle(fontSize: 15, height: 1.45, letterSpacing: 0, fontWeight: FontWeight.w600, color: WarnaTamu.tinta))),
                    const SizedBox(width: 10),
                    Padding(padding: const EdgeInsets.only(top: 3), child: ikonGarisSvg('right', 16, WarnaTamu.redup)),
                  ]),
                ),
              ),
          ]),
        ),
      ],
      if (kabar.isNotEmpty) ...[
        pemisahBagian,
        _judul('Kabar pondok', 'Semua kabar', () => _pilih('Kabar')),
        SizedBox(
          height: 190 + MediaQuery.textScalerOf(context).scale(74),
          child: ListView.separated(
            key: const Key('rak-kabar'),
            physics: const FisikaPas(160),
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
                  Flexible(child: Text(kabar[i].x.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14, height: 1.3, fontWeight: FontWeight.w700, color: WarnaTamu.tinta))),
                  const SizedBox(height: 2),
                  Text(waktuRelatif(kabar[i].x.waktu), style: TextStyle(fontSize: 12.5, color: WarnaTamu.redup)),
                ]),
              ),
            ),
          ),
        ),
      ],
      if (kajian != null && (kajian!.video.isNotEmpty || kajian!.artikel.isNotEmpty)) ...[pemisahBagian, KartuKajian(video: kajian!.video, artikel: kajian!.artikel, buka: _buka)],
          Container(
            margin: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            padding: const EdgeInsets.fromLTRB(14, 17, 14, 12),
            decoration: BoxDecoration(color: WarnaTamu.kartu, borderRadius: BorderRadius.circular(22)),
            child: Column(children: [
              Text('Bagaimana aplikasi ini menurut Anda?', textAlign: TextAlign.center, style: TextStyle(fontSize: 17, height: 1.35, fontWeight: FontWeight.w800, color: WarnaTamu.tinta)),
              const SizedBox(height: 6),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                for (var b = 1; b <= 5; b++) IconButton(tooltip: '$b bintang', onPressed: () => buka<void>(context, LayarUlasan(bintang: b)), icon: ikonGarisSvg('star', 34, const Color(0xFFE6A11E))),
              ]),
            ]),
          ),
        ]),
      ),
    ];
  }

  /// Kotak putih bersudut 20 dengan garis tipis antarbaris.
  Widget _kotak(List<Widget> anak, {EdgeInsets isi = EdgeInsets.zero}) => Material(
        color: WarnaTamu.kartu,
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: isi,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (final (i, x) in anak.indexed) ...[if (i > 0) Divider(height: 1, thickness: 1, color: WarnaTamu.garis), x]]),
        ),
      );

  // ---------- Pondok ----------
  List<Widget> _pondok() {
    final s = Psb.status(), redup = TextStyle(fontSize: 14.5, height: 1.5, color: WarnaTamu.redup), isi = TextStyle(fontSize: 14.5, height: 1.55, color: WarnaTamu.tinta);
    final poster = Psb.posterGelombang[s.kini] ?? Psb.posterUmum;
    Widget kolom(String a, String b) => Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(a, style: TextStyle(fontSize: 13, height: 1.4, color: WarnaTamu.redup)),
            const SizedBox(height: 2),
            Text(b, style: TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w700, color: WarnaTamu.tinta)),
          ]),
        );
    Widget tautan(String merek, List<Color> warna, String nama, String akun, String alamat) => InkWell(
          onTap: () => bukaTautan(context, alamat),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: Row(children: [
              Container(
                width: 38,
                height: 38,
                alignment: Alignment.center,
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), gradient: LinearGradient(begin: Alignment.bottomLeft, end: Alignment.topRight, colors: warna)),
                child: SvgPicture.string(merek, width: 19, height: 19),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(nama, style: TextStyle(fontSize: 14.5, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w700, color: WarnaTamu.tinta)),
                  Text(akun, style: TextStyle(fontSize: 12.5, height: 1.4, color: WarnaTamu.redup)),
                ]),
              ),
              ikonGarisSvg('right', 18, WarnaTamu.redup),
            ]),
          ),
        );
    return [
      SizedBox(
        height: 230 + MediaQuery.paddingOf(context).top,
        child: Image.asset('assets/gedung.webp', fit: BoxFit.cover, semanticLabel: 'Gedung pondok'),
      ),
      Transform.translate(
        offset: const Offset(0, -20),
        child: Container(
          decoration: BoxDecoration(color: WarnaTamu.dasar, borderRadius: const BorderRadius.vertical(top: Radius.circular(22))),
          padding: const EdgeInsets.fromLTRB(16, 18, 16, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text("Kampung Qur'an Al\u00A0Muawanah", style: TextStyle(fontSize: 20, height: 1.2, letterSpacing: -.3, fontWeight: FontWeight.w700, color: WarnaTamu.tinta)),
            const SizedBox(height: 4),
            Text('Pondok tahfidz modern di Metro, Lampung', style: redup.copyWith(height: 1.4)),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 16),
              decoration: BoxDecoration(color: WarnaTamu.kartu, borderRadius: BorderRadius.circular(20)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('Wali santri atau ustadz?', style: TextStyle(fontSize: 18, height: 1.3, letterSpacing: -.27, fontWeight: FontWeight.w700, color: WarnaTamu.tinta)),
                const SizedBox(height: 5),
                Text('Masuk dengan username dan kata sandi dari pondok. Wali bisa melihat hafalan, kehadiran, dan rekap ananda.', style: redup),
                const SizedBox(height: 14),
                TombolUtama(key: const Key('tamu-masuk'), teks: 'Masuk Wali / Ustadz', ikon: null, ketuk: () async => widget.masuk()),
              ]),
            ),
            const SizedBox(height: 22),
            Text("Pondok tahfidz khusus putra tingkat SMP dan SMA yang memadukan hafalan Al-Qur'an, pembinaan adab di asrama, dan pelajaran sekolah.", style: isi.copyWith(fontSize: 15.5, height: 1.6)),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: WarnaTamu.garis))),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                kolom('Pondok 29', 'Kelas 7 dan 8'),
                const SizedBox(width: 10),
                kolom('Pondok 21', 'Kelas 9'),
                const SizedBox(width: 10),
                kolom('Target hafalan', '2 juz tiap semester'),
              ]),
            ),
            const SizedBox(height: 23),
            Text('Penerimaan santri baru${Psb.tayang() ? ' ${Psb.tahun}' : ''}', style: _judulTamu.copyWith(letterSpacing: -.25)),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: WarnaTamu.kartu, borderRadius: BorderRadius.circular(20)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                if (Psb.tayang()) ...[
                  for (final g in Psb.gelombang)
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: WarnaTamu.garis))),
                      child: Row(children: [
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text('Gelombang ${g.n}', style: TextStyle(fontSize: 15, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w700, color: WarnaTamu.tinta)),
                            Text('${g.t.$1} ${g.t.$2}${g.ket.isEmpty ? '' : ', ${g.ket}'}', style: TextStyle(fontSize: 14, height: 1.4, color: WarnaTamu.redup)),
                            if (g.n == s.kini && Psb.info[g.n] != null) ...[
                              const SizedBox(height: 4),
                              Text(Psb.info[g.n]!, style: TextStyle(fontSize: 14, height: 1.45, fontWeight: FontWeight.w600, color: WarnaTamu.tinta)),
                            ],
                          ]),
                        ),
                        if (g.n == s.kini)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                            decoration: BoxDecoration(color: WarnaTamu.tombol, borderRadius: BorderRadius.circular(99)),
                            child: const Text('Sedang dibuka', style: TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w700, color: Colors.white)),
                          ),
                      ]),
                    ),
                  const SizedBox(height: 12),
                  for (var b = 0; b < poster.length; b += 2) ...[
                    Row(children: [
                      for (final (i, (f, t)) in poster.skip(b).take(2).indexed) ...[
                        if (i > 0) const SizedBox(width: 10),
                        Expanded(
                          child: Semantics(
                            button: true,
                            label: '$t, ketuk untuk memperbesar',
                            excludeSemantics: true,
                            child: InkWell(
                              onTap: () => buka<void>(context, _LihatPoster('tamu/$f.webp', t)),
                              child: ClipRRect(borderRadius: BorderRadius.circular(12), child: AspectRatio(aspectRatio: poster == Psb.posterUmum ? .75 : .8, child: GambarSitus('tamu/$f.webp', fit: BoxFit.cover, ganti: ColoredBox(color: WarnaTamu.muda, child: const SizedBox.expand())))),
                            ),
                          ),
                        ),
                      ],
                    ]),
                    SizedBox(height: b + 2 < poster.length ? 10 : 12),
                  ],
                ],
                Text('Program dan rincian biaya ada di website pondok. Alamat: Jl. Dewi Sartika 29, Banjarsari, Metro Utara, Kota Metro.', style: isi),
                const SizedBox(height: 12),
                if (Psb.aktif && Psb.tayang())
                  for (final MapEntry(key: j, value: u) in Psb.daftar.entries) ...[
                    TombolUtama(key: Key('daftar-$j'), teks: 'Daftar $j', ikon: null, ketuk: () => bukaTautan(context, u)),
                    const SizedBox(height: 8),
                  ],
                TombolUtama(teks: 'Buka website pondok', ikon: null, garis: true, ketuk: () => bukaTautan(context, Psb.web)),
              ]),
            ),
            const SizedBox(height: 32),
            Text('Ikuti pondok', style: _judulTamu.copyWith(letterSpacing: -.25)),
            const SizedBox(height: 10),
            _kotak(isi: const EdgeInsets.symmetric(horizontal: 14, vertical: 4), [
              tautan(_ikonInstagram, const [Color(0xFFF58529), Color(0xFFDD2A7B), Color(0xFF8134AF)], 'Instagram', '@muawanah.official', 'https://www.instagram.com/muawanah.official'),
              tautan(_ikonTiktok, const [Color(0xFF111111), Color(0xFF111111)], 'TikTok', '@muawanah.id', 'https://www.tiktok.com/@muawanah.id'),
            ]),
          ]),
        ),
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
    final teks = TextStyle(fontSize: 15.5, height: 1.35, letterSpacing: 0, color: WarnaTamu.tinta), kecil = TextStyle(fontSize: 14, height: 1.4, letterSpacing: 0, color: WarnaTamu.redup);
    Widget b(String i, String t, VoidCallback ketuk, [String? nilai, String? ket]) => InkWell(
          onTap: ketuk,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 54),
            child: Row(children: [
              ikonGarisSvg(i, 22, WarnaTamu.teks),
              const SizedBox(width: 14),
              Expanded(child: ket == null ? Text(t, style: teks) : Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [Text(t, style: teks), Text(ket, style: kecil.copyWith(fontSize: 13, height: 1.35))])),
              if (nilai != null) ...[const SizedBox(width: 12), ConstrainedBox(constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .36), child: Text(nilai, textAlign: TextAlign.right, style: kecil))],
              const SizedBox(width: 14),
              ikonGarisSvg('right', 18, WarnaTamu.redup),
            ]),
          ),
        );
    Widget bagian(String judul, List<Widget> baris, {String? kanan}) => Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Container(
            decoration: BoxDecoration(color: WarnaTamu.kartu, borderRadius: BorderRadius.circular(20)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 2),
                child: Row(children: [Expanded(child: Text(judul, style: _judulTamu.copyWith(height: 1.3, letterSpacing: -.25))), if (kanan != null) Text(kanan, style: kecil.copyWith(fontSize: 13.5))]),
              ),
              _kotak(isi: const EdgeInsets.fromLTRB(16, 0, 16, 6), baris),
            ]),
          ),
        );
    final nama = NamaTamu.nama;
    return [
      Container(
        width: double.infinity,
        decoration: BoxDecoration(gradient: LinearGradient(begin: const Alignment(-.5, -1), end: const Alignment(.5, 1), colors: [WarnaTamu.u2, WarnaTamu.u]), borderRadius: const BorderRadius.vertical(bottom: Radius.circular(26))),
        padding: EdgeInsets.fromLTRB(18, MediaQuery.paddingOf(context).top + 22, 18, 18),
        child: const Text('Pengaturan', style: TextStyle(fontSize: 27, height: 1.2, letterSpacing: -.67, fontWeight: FontWeight.w700, color: Colors.white)),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: WarnaTamu.kartu, borderRadius: BorderRadius.circular(20)),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                width: 58,
                height: 58,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: WarnaTamu.u, shape: BoxShape.circle),
                child: Text((nama.isEmpty ? 'T' : nama.characters.first).toUpperCase(), textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: Colors.white)),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const SizedBox(height: 2),
                  Text(nama.isEmpty ? 'Tamu' : nama, style: _judulTamu.copyWith(height: 1.3, letterSpacing: -.25)),
                  const SizedBox(height: 2),
                  Text(SimpanTamu.tertaut ? SimpanTamu.email : nama.isEmpty ? 'Nama belum diisi' : 'Data tersimpan di HP ini saja', style: kecil.copyWith(height: 1.45)),
                  const SizedBox(height: 11),
                  OutlinedButton(
                    key: const Key('ubah-nama'),
                    onPressed: () async {
                      if (await _lembarNama(context, ubah: true) == true && mounted) setState(() {});
                    },
                    style: OutlinedButton.styleFrom(minimumSize: const Size(48, 44), tapTargetSize: MaterialTapTargetSize.shrinkWrap, padding: const EdgeInsets.symmetric(horizontal: 15), foregroundColor: WarnaTamu.tinta, side: BorderSide(color: WarnaTamu.garis), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
                    child: Text(nama.isEmpty ? 'Isi nama' : 'Ubah data', style: const TextStyle(fontSize: 14.5, letterSpacing: 0, fontWeight: FontWeight.w600)),
                  ),
                  if (SimpanTamu.ada && !SimpanTamu.tertaut) ...[
                    const SizedBox(height: 8),
                    OutlinedButton(
                      key: const Key('simpan-permanen'),
                      onPressed: () => lembarSimpanTamu(context),
                      style: OutlinedButton.styleFrom(minimumSize: const Size(48, 44), tapTargetSize: MaterialTapTargetSize.shrinkWrap, padding: const EdgeInsets.symmetric(horizontal: 15), foregroundColor: WarnaTamu.tinta, side: BorderSide(color: WarnaTamu.garis), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [logoGoogle(18), const SizedBox(width: 8), const Flexible(child: Text('Masuk dengan Google', style: TextStyle(fontSize: 14.5, letterSpacing: 0, fontWeight: FontWeight.w600)))]),
                    ),
                    const SizedBox(height: 8),
                    Text('Tidak wajib. Gunanya supaya nama dan kemajuan Anda tetap ada saat ganti HP.', style: kecil.copyWith(height: 1.45)),
                  ],
                ]),
              ),
            ]),
          ),
          bagian('Umum', [
            b('moon', 'Tampilan', _tema, const {'gelap': 'Gelap', 'sistem': 'Ikuti HP'}[Tema.pilihan.value] ?? 'Terang'),
            ValueListenableBuilder(valueListenable: AturHuruf.nilai, builder: (_, v, __) => b('alignL', 'Ukuran huruf', _huruf, ukuranHuruf.firstWhere((u) => u.$1 == v, orElse: () => ukuranHuruf.first).$2)),
            b('globe', 'Bahasa', () => lembarBahasa(context, 'Pengaturan'), namaBahasa()),
            b('grid', 'Susunan menu Beranda', _atur),
            b('bookmark', 'Ayat yang disimpan', () => buka<void>(context, const LayarAyatTersimpan())),
          ]),
          bagian('Ibadah', [
            b('bookopen', "Al-Qur'an", () => buka<void>(context, const LayarAturQuran())),
            b('pin', 'Lokasi waktu sholat', () async {
              await buka<void>(context, const LayarSholat());
              if (mounted) setState(() {});
            }, lokasiSholat.pendek.split(',').first),
            if (Adzan.ada)
              b('bell', 'Suara adzan', () async {
                await buka<void>(context, const LayarAdzan());
                if (mounted) setState(() {});
              }),
            ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 55),
              child: MergeSemantics(
                child: Row(children: [
                  ikonGarisSvg('bell', 22, WarnaTamu.teks),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Pengingat waktu sholat', style: teks), Text(ketPengingat(), style: kecil.copyWith(fontSize: 13, height: 1.35))]),
                    ),
                  ),
                  Switch(
                    key: const Key('pengingat-tamu'),
                    value: pengingatSholat,
                    activeTrackColor: WarnaTamu.tombol,
                    activeThumbColor: Colors.white,
                    inactiveThumbColor: Colors.white,
                    inactiveTrackColor: const Color(0xFF8A9A9C),
                    trackOutlineColor: const WidgetStatePropertyAll(Colors.transparent),
                    onChanged: (v) => aturPengingatSholat(v).then((_) => mounted ? setState(() {}) : null),
                  ),
                ]),
              ),
            ),
          ]),
          bagian('Tentang aplikasi', kanan: 'Versi $versiHp', [
            if (BarisPembaruan.ada) BarisPembaruan(bangun: (ket, ketuk) => b('repeat', 'Pembaruan aplikasi', ketuk, null, ket)),
            b('share', 'Bagikan aplikasi',
                () => SharePlus.instance.share(ShareParams(text: "MuawanahQu: Al-Qur'an, dzikir, jadwal sholat, kitab, dan Games Islami dalam satu aplikasi.\nhttps://login.muawanahqu.com"))),
            b('star', 'Beri penilaian dan masukan', () => buka<void>(context, const LayarUlasan())),
            b('globe', 'Ikuti media sosial pondok', () {
              _pilih('Pondok');
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (gulir.hasClients) gulir.animateTo(gulir.position.maxScrollExtent, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
              });
            }),
            b('shield', 'Kebijakan Privasi', () => buka<void>(context, const LayarPrivasi())),
            b('info', 'Tentang MuawanahQu', () => buka<void>(context, const LayarTentang())),
          ]),
        ]),
      ),
    ];
  }

  // ---------- Kabar ----------
  List<Widget> _kabar() {
    final k = KabarTamu.i, l = k.semua;
    return [
      Padding(
        padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 8, 8, 6),
        child: const Text('Kabar Pondok', style: TextStyle(fontFamily: 'Georgia', fontFamilyFallback: ['Noto Serif', 'serif'], fontSize: 24, height: 1.4, letterSpacing: -.48, fontStyle: FontStyle.italic, fontWeight: FontWeight.w700, color: Warna.tinta)),
      ),
      if (!k.siap)
        const BayanganIsi()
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
  Widget build(BuildContext context) {
    final dasar = tab == 'Kabar' ? Warna.kartu : WarnaTamu.dasar, tema = Theme.of(context);
    return Nuansa(
      child: Theme(
        data: tema.copyWith(filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(backgroundColor: WarnaTamu.tombol, foregroundColor: Colors.white))),
        child: ListenableBuilder(
          listenable: KabarTamu.i,
          builder: (context, _) => AnnotatedRegion(
            value: (tab == 'Kabar' && !Tema.gelap ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light).copyWith(statusBarColor: Colors.transparent),
            child: Scaffold(
              backgroundColor: dasar,
              extendBody: true, // isi lewat di belakang tab bawah yang mengambang
              body: PudarGanti(kunci: tab, child: tab == "Al-Qur'an" ? const LayarQuran(diTab: true) : Builder(builder: _isi)),
              bottomNavigationBar: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                const MurottalKecil(),
                NavKecil(child: TabBawah(tab: LayarUtamaTamu.tab, aktif: tab, pilih: _pilih)),
              ]),
            ),
          ),
        ),
      ),
    );
  }

  Widget _isi(BuildContext context) => Stack(children: [
        NotificationListener<ScrollUpdateNotification>(
          onNotification: (n) {
            if (n.metrics.axis != Axis.vertical) return false;
            final r = tab == 'Beranda' && n.metrics.pixels > 330;
            final lewat = tab == 'Beranda' && n.metrics.pixels > MediaQuery.sizeOf(context).width * .47 - 20;
            if (r != ringkas || lewat != lewatPoster) {
              setState(() {
                ringkas = r;
                lewatPoster = lewat;
              });
            }
            if (tab == 'Kabar' && n.metrics.extentAfter < 700 && KabarTamu.i.lagi && KabarTamu.i.siap) KabarTamu.i.ikuti(KabarTamu.i.batas + 6);
            return false;
          },
          child: RefreshIndicator(
            onRefresh: _muat,
            child: ListView(
              key: Key('tamu-$tab'),
              controller: gulir,
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom + 12),
              children: switch (tab) { 'Kabar' => _kabar(), 'Pondok' => _pondok(), 'Pengaturan' => _pengaturan(), _ => _beranda() },
            ),
          ),
        ),
        if (tab == 'Beranda') Positioned(left: 0, right: 0, top: 0, child: LatarJam(tampil: lewatPoster)),
        Positioned(left: 0, right: 0, top: 0, child: BilahRingkas(tampil: tab == 'Beranda' && ringkas, buka: () => gulir.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut))),
        if (tab == 'Beranda') KabarInfaq(buka: () => _buka('Infaq')),
      ]);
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
                return ListView(padding: EdgeInsets.only(bottom: 24 + ruangBawah(context)), children: [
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
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
          child: Row(children: [
            Container(
              width: 34,
              height: 34,
              padding: const EdgeInsets.all(2),
              decoration: const BoxDecoration(shape: BoxShape.circle, gradient: SweepGradient(colors: [Color(0xFFFEDA75), Color(0xFFFA7E1E), Color(0xFFD62976), Color(0xFF962FBF), Color(0xFFFEDA75)])),
              child: Container(decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle), padding: const EdgeInsets.all(2), child: ClipOval(child: Image.asset('assets/logo.png'))),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text(_akunPondok, style: TextStyle(fontSize: 14, height: 1.2, letterSpacing: 0, fontWeight: FontWeight.w700)),
                if (x.rubrik.isNotEmpty) Text(x.rubrik, style: const TextStyle(fontSize: 12, height: 1.2, color: Warna.redup)),
              ]),
            ),
            const SizedBox(width: 10),
            Text(waktuRelatif(x.waktu), style: const TextStyle(fontSize: 12, color: Warna.redup)),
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
          padding: EdgeInsets.fromLTRB(14, ingat ? 5 : 0, 14, 0),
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
