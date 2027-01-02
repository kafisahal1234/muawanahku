// Tab Kabar: linimasa posting, Barakallah, komentar, bagikan, profil muawanah.official, aktivitas, jelajah (src/kabar.js).
import 'dart:io';

import 'package:flutter/foundation.dart' show consolidateHttpClientResponseBytes;
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'kabar.dart';
import 'layar_bap.dart' show gambarSimpan, isiGambar;
import 'layar_buat_story.dart';
import 'layar_profil.dart' show FotoAkun, KotakCari, LayarProfilSantri, LayarProfilStaf;
import 'layar_situs.dart' show LayarLaporanKonten, waktuRelatif;
import 'layar_story.dart';
import 'layar_video.dart' show DeretKategori;
import 'gerak_tampil.dart';
import 'material.dart';
import 'poster.dart';
import 'tema.dart';

const _akunPondok = 'muawanah.official', _merahHati = Color(0xFFE0245E);

/// Latar Kabar: putih, dan hitam penuh pada mode gelap seperti di web.
Color get dasarKabar => Tema.gelap ? const Color(0xFF000000) : Colors.white;

/// Memuat dan mengikuti data Kabar, lalu menggambar [isi] setiap kali datanya berubah.
class GerbangKabar extends StatefulWidget {
  const GerbangKabar({super.key, required this.judul, required this.isi, this.kanan, this.bantuan, this.utama = false});
  final bool utama; // tab Kabar: kepala putih bertulisan miring seperti web
  final String judul;
  final String? bantuan;
  final Widget Function(BuildContext)? kanan;
  final Widget Function(BuildContext) isi;

  @override
  State<GerbangKabar> createState() => _GerbangKabarState();
}

class _GerbangKabarState extends State<GerbangKabar> {
  bool siap = false, galat = false;

  Future<void> muat([bool ulang = false]) async {
    if (galat) setState(() => galat = false);
    try {
      await Future.wait([Toko.i.siapkan(kolKabar), KabarData.muat(ulang: ulang)]);
      siap = true;
    } catch (e) {
      debugPrint('kabar: $e');
      galat = !siap;
    }
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    muat();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Toko.i,
        builder: (context, _) => Scaffold(
          backgroundColor: dasarKabar,
          body: Column(children: [
            if (widget.utama) _KepalaKabar(judul: widget.judul, kanan: siap ? widget.kanan?.call(context) : null) else Kepala(judul: widget.judul, bantuan: widget.bantuan, kanan: siap ? widget.kanan?.call(context) : null),
            Expanded(
              child: siap
                  ? RefreshIndicator(onRefresh: () => muat(true), child: widget.isi(context))
                  : galat
                      ? ListView(padding: EdgeInsets.fromLTRB(14, 14, 14, 14 + ruangBawah(context)), children: [Keadaan('Kabar belum bisa dimuat. Periksa internet lalu coba lagi.', ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat)])
                      : const KerangkaMuat(),
            ),
          ]),
        ),
      );
}

class _KepalaKabar extends StatelessWidget {
  const _KepalaKabar({required this.judul, this.kanan});
  final String judul;
  final Widget? kanan;

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: Theme.of(context).brightness == Brightness.dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Container(
          color: dasarKabar,
          padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 8, 6, 6),
          child: Row(children: [
            Expanded(
              child: Semantics(
                header: true,
                child: Text(judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontFamily: 'Georgia', fontFamilyFallback: ['Noto Serif', 'serif'], fontSize: 23, height: 1.9, letterSpacing: -.4, fontStyle: FontStyle.italic, fontWeight: FontWeight.w700, color: Warna.tinta)),
              ),
            ),
            if (kanan != null) kanan!,
          ]),
        ),
      );
}

Widget _ikonKepala(String label, IconData i, VoidCallback ketuk, {bool titik = false, Key? kunci}) => IconButton(
      key: kunci,
      tooltip: label,
      onPressed: ketuk,
      icon: Badge(isLabelVisible: titik, smallSize: 9, backgroundColor: _merahHati, child: Icon(i, color: Warna.tinta, size: 25)),
    );

/// Menjalankan satu simpanan kecil (Barakallah, simpan, suka) tanpa pesan bila berhasil.
Future<void> _coba(BuildContext context, Future<void> Function() f) => simpan(context, f);

/// Saringan Kabar (web v26.4): Ananda hanya untuk wali; pengingat ibadah tetap di Semua.
const saringanKabar = [('', 'Semua'), ('ananda', 'Ananda'), ('prestasi', 'Prestasi'), ('kegiatan', 'Kegiatan'), ('umum', 'Pengumuman'), ('milad', 'Milad')];
const _jenisSaring = {'prestasi': {'tasmi', 'khatam'}, 'kegiatan': {'album', 'kegiatan'}, 'umum': {'resmi', 'pengumuman'}, 'milad': {'milad'}};
const _kosongSaring = {
  '': "Belum ada kabar. Tasmi', selesai juz, milad, dan pengumuman tampil di sini.",
  'ananda': "Belum ada kabar Ananda. Selesai juz, tasmi', dan milad Ananda tampil di sini.",
  'prestasi': "Belum ada kabar prestasi. Selesai juz dan tasmi' tampil di sini.",
  'kegiatan': 'Belum ada kabar kegiatan. Foto kegiatan pondok tampil di sini.',
  'umum': 'Belum ada pengumuman. Pengumuman resmi pondok tampil di sini.',
  'milad': 'Belum ada kabar milad. Milad santri dan ustadz tampil di sini.',
};
List<Kabar> saringKabar(List<Kabar> l, String k) => k.isEmpty
    ? l
    : k == 'ananda'
        ? [for (final x in l) if (KabarData.wali && x.sid != null && 'w_${x.sid}' == KabarData.saya) x]
        : [for (final x in l) if (_jenisSaring[k]!.contains(x.tipe)) x];

class LayarKabar extends StatefulWidget {
  const LayarKabar({super.key});

  @override
  State<LayarKabar> createState() => _LayarKabarState();
}

class _LayarKabarState extends State<LayarKabar> {
  String saring = '';
  final _gulir = ScrollController();

  @override
  void dispose() {
    _gulir.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    KabarData.tandaiDilihat();
  }

  Future<void> _tambah() async {
    if (!KabarData.admin) return buatStory(context);
    final p = await lembar<String>(context, 'Buat', (c, _) => [
          BarisDaftar(judul: 'Story', ket: 'Foto atau video 24 jam, semua ustadz dan staf', ikon: Icons.photo_camera_outlined, ketuk: () => Navigator.pop(c, 'story')),
          BarisDaftar(judul: 'Posting foto atau album', ket: 'Tampil di Kabar, khusus Admin', ikon: Icons.grid_on_outlined, ketuk: () => Navigator.pop(c, 'album')),
        ]);
    if (!mounted || p == null) return;
    if (p == 'story') return buatStory(context);
    await buka<void>(context, const LayarAlbumBaru());
  }

  @override
  Widget build(BuildContext context) => GerbangKabar(
        judul: 'Kabar Pondok',
        utama: true,
        kanan: (context) => Row(mainAxisSize: MainAxisSize.min, children: [
          if (!KabarData.wali) _ikonKepala('Buat', Icons.add, _tambah, kunci: const Key('kabar-buat')),
          _ikonKepala('Jelajah', Icons.search, () => buka<void>(context, const LayarJelajahKabar()), kunci: const Key('kabar-jelajah')),
          _ikonKepala('Aktivitas', Icons.favorite_border, () => buka<void>(context, const LayarAktivitasKabar()), titik: KabarData.aktivitasBaru > 0, kunci: const Key('kabar-aktivitas')),
        ]),
        isi: (context) {
          final l = saringKabar(KabarData.semua, saring), pil = [for (final e in saringanKabar) if (e.$1 != 'ananda' || KabarData.wali) e];
          void pilih(String v) {
            if (v == saring) return;
            setState(() => saring = v);
            if (_gulir.hasClients) _gulir.jumpTo(0);
          }

          final daftar = ListView.builder(
            key: const PageStorageKey('linimasa'),
            controller: _gulir,
            physics: const AlwaysScrollableScrollPhysics(),
            itemCount: l.length + 2,
            itemBuilder: (context, i) => i == 0
                ? Column(children: [const BarisStory(), DeretKategori(isi: pil, nilai: saring, pilih: pilih), const SizedBox(height: 6)])
                : i <= l.length
                    ? KartuKabar(key: ValueKey(l[i - 1].id), x: l[i - 1])
                    : l.isEmpty
                        ? Padding(padding: const EdgeInsets.all(14), child: Keadaan(_kosongSaring[saring]!, ikon: Icons.campaign_outlined))
                        : const Padding(padding: EdgeInsets.symmetric(vertical: 28), child: Text('Anda sudah melihat semua kabar', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: Warna.redup))),
          );
          return GeserTab(ke: pil.indexWhere((e) => e.$1 == saring), banyak: pil.length, pindah: (i) => pilih(pil[i].$1), child: daftar);
        },
      );
}

String _pendek(int n) => n >= 1000 ? '${(n / 1000).toStringAsFixed(1).replaceFirst('.0', '').replaceFirst('.', ',')} rb' : '$n';

/// Satu posting: ketuk dua kali = Barakallah, komentar lewat lembar bawah.
class KartuKabar extends StatefulWidget {
  const KartuKabar({super.key, required this.x});
  final Kabar x;

  @override
  State<KartuKabar> createState() => _KartuKabarState();
}

class _KartuKabarState extends State<KartuKabar> with SingleTickerProviderStateMixin {
  bool terbuka = false;
  int hal = 0;
  late final _hati = AnimationController(vsync: this, duration: const Duration(milliseconds: 750));
  Kabar get x => widget.x;

  @override
  void dispose() {
    _hati.dispose();
    super.dispose();
  }

  void _dua() {
    HapticFeedback.lightImpact();
    if (!MediaQuery.disableAnimationsOf(context)) _hati.forward(from: 0);
    _coba(context, () => KabarData.barakallah(x.id, paksa: true));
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
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 180),
                transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                child: Icon(i, key: ValueKey(i.codePoint), size: 26, color: warna ?? Warna.tinta),
              ),
              if (n > 0) Padding(padding: const EdgeInsets.only(left: 5, right: 4), child: Text(_pendek(n), style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
            ]),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final r = KabarData.reaksi(x.id), k = KabarData.komentar(x.id), suka = KabarData.disukai(x.id), simpan_ = KabarData.tersimpan(x.id);
    final nama = suka ? 'Anda' : r.isEmpty ? '' : KabarData.pelaku(r.first['oleh']).nama;
    final potong = x.isi.length > 70 ? '${x.isi.substring(0, 70).replaceFirst(RegExp(r'\s+\S*$'), '')}… ' : '${x.isi} ';
    const tebal = TextStyle(fontWeight: FontWeight.w700);
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(
            child: InkWell(
              onTap: () => buka<void>(context, const LayarProfilKabar()),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 9, 8, 9),
                child: Row(children: [
                  const _Logo(34, cincin: true),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      const Text(_akunPondok, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                      Text(x.rubrik, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                    ]),
                  ),
                  Padding(padding: const EdgeInsets.only(left: 8, right: 4), child: Text(waktuRelatif(x.waktu), style: const TextStyle(fontSize: 12, color: Warna.redup))),
                ]),
              ),
            ),
          ),
          if (x.album != null && KabarData.admin)
            IconButton(
              tooltip: 'Hapus posting',
              icon: const Icon(Icons.delete_outline),
              onPressed: () async {
                if (await tanya(context, 'Hapus posting ini?', 'Foto dan keterangannya hilang dari Kabar semua akun.', 'Hapus') && context.mounted) {
                  await simpan(context, () => KabarData.hapusAlbum(x.album!), 'Posting dihapus');
                }
              },
            ),
        ]),
        GestureDetector(
          onDoubleTap: _dua,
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
                    child: Transform.scale(scale: Curves.elasticOut.transform((v * 1.6).clamp(0, 1)), child: const Icon(Icons.favorite, size: 104, color: Colors.white, shadows: [Shadow(blurRadius: 18, color: Color(0x66000000))])),
                  );
                },
              ),
            ),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6),
          child: Row(children: [
            Expanded(
              child: Wrap(children: [
                _aksi('Barakallah', suka ? Icons.favorite : Icons.favorite_border, r.length, () => _coba(context, () => KabarData.barakallah(x.id)), warna: suka ? _merahHati : null, kunci: Key('suka-${x.id}')),
                _aksi('Komentar', Icons.chat_outlined, k.length, () => bukaKomentar(context, x.id), kunci: Key('komen-${x.id}')),
                _aksi('Bagikan', Icons.send_outlined, KabarData.aksi(x.id, 'bagi'), () => bagikanKabar(context, x), kunci: Key('bagi-${x.id}')),
              ]),
            ),
            _aksi(simpan_ ? 'Hapus dari Tersimpan' : 'Simpan', simpan_ ? Icons.bookmark : Icons.bookmark_border, KabarData.aksi(x.id, 'simpan'), () async {
              final ada = simpan_;
              if (await simpan(context, () => KabarData.gantiSimpan(x.id)) && context.mounted) pesan(context, ada ? 'Dihapus dari Tersimpan' : 'Disimpan. Lihat di profil $_akunPondok');
            }, kunci: Key('simpan-${x.id}')),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (r.isNotEmpty)
              InkWell(
                onTap: () => _yangSuka(context, x.id),
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Text.rich(TextSpan(children: [const TextSpan(text: 'Disukai '), TextSpan(text: nama, style: tebal), if (r.length > 1) ...[const TextSpan(text: ' dan '), TextSpan(text: '${r.length - 1} lainnya', style: tebal)]]), style: const TextStyle(fontSize: 14)),
                ),
              ),
            InkWell(
              onTap: terbuka ? null : () => setState(() => terbuka = true),
              child: Text.rich(
                TextSpan(children: [
                  const TextSpan(text: '$_akunPondok ', style: tebal),
                  TextSpan(text: '${x.judul}${RegExp(r'[.!?]$').hasMatch(x.judul) ? '' : '.'} '),
                  if (!terbuka && (x.isi.isNotEmpty || x.fakta.isNotEmpty)) ...[TextSpan(text: potong), const TextSpan(text: 'selengkapnya', style: TextStyle(color: Warna.redup))],
                  if (terbuka) TextSpan(text: x.isi),
                ]),
                key: Key('isi-${x.id}'),
                style: const TextStyle(fontSize: 14.5, height: 1.45),
              ),
            ),
            if (terbuka) ...[
              if (x.fakta.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Wrap(spacing: 14, runSpacing: 4, children: [
                    for (final (a, v) in x.fakta) Text.rich(TextSpan(children: [TextSpan(text: '$a: ', style: const TextStyle(color: Warna.redup)), TextSpan(text: v, style: tebal)]), style: const TextStyle(fontSize: 13.5)),
                  ]),
                ),
              if (x.catatan.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Catatan penguji: ${x.catatan}', style: const TextStyle(fontSize: 14, height: 1.4))),
              if (x.link.isNotEmpty) TextButton.icon(style: TextButton.styleFrom(padding: EdgeInsets.zero), onPressed: () => bukaTautan(context, x.link), icon: const Icon(Icons.open_in_new, size: 18), label: const Text('Buka tautan')),
            ],
            InkWell(
              onTap: () => bukaKomentar(context, x.id),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text(k.isEmpty ? 'Tambahkan komentar…' : 'Lihat semua ${k.length} komentar', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
              ),
            ),
          ]),
        ),
      ]),
    );
  }
}

class _Logo extends StatelessWidget {
  const _Logo(this.ukuran, {this.cincin = false});
  final bool cincin;
  final double ukuran;

  @override
  Widget build(BuildContext context) {
    final logo = Container(
      width: cincin ? null : ukuran,
      height: cincin ? null : ukuran,
      padding: EdgeInsets.all(ukuran * .1),
      decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white, border: cincin ? null : Border.all(color: Warna.rel)),
      child: Image.asset('assets/logo.png', fit: BoxFit.contain, excludeFromSemantics: true),
    );
    if (!cincin) return logo;
    return Container(
      width: ukuran,
      height: ukuran,
      padding: const EdgeInsets.all(2),
      decoration: const BoxDecoration(shape: BoxShape.circle, gradient: SweepGradient(transform: GradientRotation(-1.5708), colors: [Color(0xFFFEDA75), Color(0xFFFA7E1E), Color(0xFFD62976), Color(0xFF962FBF), Color(0xFFFEDA75)])),
      child: Container(padding: const EdgeInsets.all(2), decoration: const BoxDecoration(shape: BoxShape.circle, color: Warna.kartu), child: logo),
    );
  }
}

void _yangSuka(BuildContext context, String id) => lembar<void>(context, 'Barakallah', (c, _) => [
      for (final r in KabarData.reaksi(id))
        if (KabarData.pelaku(r['oleh']) case final p)
          BarisDaftar(depan: FotoAkun(id: p.idFoto, nama: p.nama, ukuran: 40), judul: p.nama, ket: '${p.peran} · ${waktuRelatif(r['ts'])}', kanan: const Icon(Icons.favorite, size: 17, color: _merahHati), ketuk: () => lembarProfil(c, '${r['oleh']}')),
    ]);

/// Profil ringkas akun: ketuk nama atau foto di Kabar.
Future<void> lembarProfil(BuildContext context, String o) {
  final p = KabarData.pelaku(o), s = p.santri, st = p.staf, tutup = KabarData.wali && KabarData.privat(o), staf = !KabarData.wali;
  final baris = [
    if (s != null) ...[('Wali dari', '${s['nama']}'), if (ada(s['kelas'])) ('Kelas', '${s['kelas']}'), if (L.asrama(s['asrama']) != null) ('Asrama', '${L.asrama(s['asrama'])!['nama']}')],
    if (st != null && !tutup) ...[('Nama lengkap', '${st['nama']}'), ('Jabatan', {for (final r in L.peran(st)) L.namaPeran[r] ?? r}.join(', '))],
  ];
  final bisaSembunyi = o != KabarData.saya && !KabarData.pengurus, sembunyi = KabarData.akunSembunyi.contains(o);
  return lembar<void>(context, 'Profil', (c, _) => [
        Center(child: FotoAkun(id: p.idFoto, nama: p.nama, ukuran: 76)),
        const SizedBox(height: 10),
        Text(p.nama, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
        if (!tutup) Text(p.peran, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
        const SizedBox(height: 12),
        for (final (a, v) in baris) if (v.isNotEmpty) BarisNilai(a, v),
        const SizedBox(height: 10),
        if (staf && s != null) TombolUtama(teks: 'Lihat profil santri', garis: true, ketuk: () => buka<void>(c, LayarProfilSantri(id: '${s['id']}'))),
        if (staf && st != null) TombolUtama(teks: 'Lihat profil lengkap', garis: true, ketuk: () => buka<void>(c, LayarProfilStaf(id: '${st['id']}'))),
        if (bisaSembunyi) ...[
          const SizedBox(height: 8),
          TombolUtama(
            teks: sembunyi ? 'Tampilkan lagi komentar dan story akun ini' : 'Sembunyikan komentar dan story akun ini',
            garis: true,
            ketuk: () async {
              await KabarData.sembunyikan(o, !sembunyi);
              Toko.i.segarkan();
              if (!c.mounted) return;
              Navigator.pop(c);
              if (context.mounted) pesan(context, sembunyi ? 'Akun ini tampil lagi' : 'Komentar dan story akun ini tidak tampil lagi di HP ini');
            },
          ),
        ],
      ]);
}

// ---------- bagikan ----------
Future<void> bagikanKabar(BuildContext context, Kabar x) => lembar<void>(context, 'Bagikan kabar', (c, _) {
      final tautan = 'https://login.muawanahqu.com/#kabar=${Uri.encodeComponent(x.id)}', teks = "${x.judul}\n\n${x.isi}\n\n— Kabar Pondok · Kampung Qur'an Al\u00A0Muawanah\n$tautan";
      void catat() => (Data.aktif == null ? Future<void>.value() : KabarData.catatAksi(x.id, 'bagi')).catchError((Object e) => debugPrint('bagi: $e'));
      return [
        BarisDaftar(
          key: const Key('bagi-poster'),
          judul: x.tipe == 'album' ? 'Kirim atau simpan foto' : 'Kirim atau simpan poster',
          ket: 'Ke WhatsApp, Instagram, atau galeri HP',
          ikon: Icons.image_outlined,
          ketuk: () async {
            try {
              Uint8List b;
              if (x.tipe == 'album') {
                final f = (x.album == null ? await fotoRef(x.foto) : await KabarData.fotoAlbum(x.album!)).first;
                b = isiGambar(f) ?? await unduhGambar(f);
              } else {
                b = await gambarPoster(x);
              }
              final f = File('${(await getTemporaryDirectory()).path}/kabar-pondok.jpg');
              await f.writeAsBytes(b, flush: true);
              await SharePlus.instance.share(ShareParams(files: [XFile(f.path, mimeType: 'image/jpeg')], text: "${x.judul}\n\n— Kabar Pondok · Kampung Qur'an Al\u00A0Muawanah"));
              catat();
              if (c.mounted) Navigator.pop(c);
            } catch (e) {
              debugPrint('bagikan: $e');
              if (c.mounted) Navigator.pop(c);
              if (context.mounted) pesan(context, 'Gambarnya belum bisa dibuat. Coba lagi sebentar.');
            }
          },
        ),
        BarisDaftar(
          judul: 'Kirim teksnya ke WhatsApp',
          ikon: Icons.chat_outlined,
          ketuk: () async {
            final ok = await launchUrl(Uri.parse('https://wa.me/?text=${Uri.encodeComponent(teks)}'), mode: LaunchMode.externalApplication).catchError((_) => false);
            if (ok) catat();
            if (c.mounted) Navigator.pop(c);
            if (!ok && context.mounted) pesan(context, 'WhatsApp belum bisa dibuka di HP ini.');
          },
        ),
        BarisDaftar(
          judul: 'Salin teks kabar',
          ikon: Icons.copy,
          ketuk: () async {
            await Clipboard.setData(ClipboardData(text: teks));
            catat();
            if (c.mounted) Navigator.pop(c);
            if (context.mounted) pesan(context, 'Teks kabar disalin');
          },
        ),
      ];
    });

Future<Uint8List> unduhGambar(String alamat) async {
  final h = HttpClient()..connectionTimeout = const Duration(seconds: 15);
  try {
    final r = await (await h.getUrl(Uri.parse(alamat))).close();
    if (r.statusCode != 200) throw HttpException('${r.statusCode}');
    return await consolidateHttpClientResponseBytes(r);
  } finally {
    h.close();
  }
}

// ---------- komentar ----------
Future<void> bukaKomentar(BuildContext context, String id) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => LembarKomentar(id: id),
    );

const _emoji = ['🤲', '💚', '🌟', '👏', '📖', '🎉'];

class LembarKomentar extends StatefulWidget {
  const LembarKomentar({super.key, required this.id});
  final String id;

  @override
  State<LembarKomentar> createState() => _LembarKomentarState();
}

class _LembarKomentarState extends State<LembarKomentar> {
  final _c = TextEditingController(), _fokus = FocusNode();
  final terbuka = <String, bool>{};
  ({String induk, String nama})? balas;
  bool sibuk = false;

  @override
  void dispose() {
    _c.dispose();
    _fokus.dispose();
    super.dispose();
  }

  Future<void> _kirim() async {
    final t = _c.text.replaceAll(RegExp(r'\s+'), ' ').trim(), b = balas;
    if (t.isEmpty || sibuk) return;
    final tolak = KabarData.tolakKomentar(t);
    if (tolak != null) return _beritahu(tolak);
    setState(() => sibuk = true);
    try {
      await KabarData.kirimKomentar(widget.id, t, b?.induk);
      _c.clear();
      balas = null;
      if (b != null) terbuka[b.induk] = true;
    } catch (e) {
      debugPrint('komentar: $e');
      _beritahu('Komentar belum terkirim. Periksa internet, lalu coba lagi.');
    }
    if (mounted) setState(() => sibuk = false);
  }

  /// Pesan di atas lembar, karena pesan biasa tertutup lembar ini.
  void _beritahu(String t) {
    if (mounted) showDialog<void>(context: context, builder: (c) => AlertDialog(content: Text(t), actions: [TextButton(onPressed: () => Navigator.pop(c), child: const Text('Mengerti'))]));
  }

  Widget _satu(Dok c, String induk, {bool kecil = false}) {
    final p = KabarData.pelaku(c['oleh']), id = '${c['id']}', suka = KabarData.sukaKomentar(id), aku = suka.any((x) => x['oleh'] == KabarData.saya), milik = c['oleh'] == KabarData.saya;
    Widget b(String t, VoidCallback f, [Key? k]) => InkWell(key: k, onTap: f, child: Padding(padding: const EdgeInsets.fromLTRB(0, 8, 16, 8), child: Text(t, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Warna.redup))));
    return Container(
      key: Key('komentar-$id'),
      color: c['sematkan'] == true ? Warna.hijauMuda : null,
      padding: EdgeInsets.fromLTRB(kecil ? 54 : 14, 8, 4, 0),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        InkWell(customBorder: const CircleBorder(), onTap: () => lembarProfil(context, '${c['oleh']}'), child: FotoAkun(id: p.idFoto, nama: p.nama, ukuran: kecil ? 28 : 36)),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text.rich(TextSpan(children: [TextSpan(text: p.nama, style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: '  ${waktuRelatif(c['ts'])}${c['sematkan'] == true ? ' · disematkan' : ''}', style: const TextStyle(fontSize: 12, color: Warna.redup))]), style: const TextStyle(fontSize: 13.5)),
            const SizedBox(height: 2),
            Text('${c['teks']}', style: const TextStyle(fontSize: 14.5, height: 1.4)),
            Wrap(children: [
              if (suka.isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(0, 8, 16, 8), child: Text('${suka.length} suka', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
              b('Balas', () {
                setState(() {
                  balas = (induk: induk, nama: p.nama);
                  _c.text = '@${p.nama} ';
                  _c.selection = TextSelection.collapsed(offset: _c.text.length);
                });
                _fokus.requestFocus();
              }, Key('balas-$id')),
              if (KabarData.pengurus && !kecil) b(c['sematkan'] == true ? 'Lepas sematan' : 'Sematkan', () => _coba(context, () => Simpan.tulis('kabarKomen', id, {'sematkan': c['sematkan'] != true}, gabung: true)), Key('sematkan-$id')),
              if (milik || KabarData.pengurus)
                b('Hapus', () async {
                  if (await tanya(context, 'Hapus komentar ini?', '"${c['teks']}"', 'Hapus') && mounted) await _coba(context, () => Simpan.buang('kabarKomen', id));
                }, Key('hapus-$id'))
              else
                b('Laporkan', () => lembarLapor(context, jenis: 'komentar', target: id, kabar: widget.id, isi: '${c['teks']}', dari: '${c['oleh']}'), Key('lapor-$id')),
            ]),
          ]),
        ),
        IconButton(tooltip: aku ? 'Batal suka' : 'Suka komentar', onPressed: () => _coba(context, () => KabarData.gantiSukaKomentar(id)), icon: Icon(aku ? Icons.favorite : Icons.favorite_border, size: 17, color: aku ? _merahHati : Warna.redup)),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: SizedBox(
          height: MediaQuery.sizeOf(context).height * .74 - (MediaQuery.viewInsetsOf(context).bottom > 0 ? MediaQuery.sizeOf(context).height * .2 : 0),
          child: Column(children: [
            const Text('Komentar', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            const Divider(height: 18),
            Expanded(
              child: ListenableBuilder(
                listenable: Toko.i,
                builder: (context, _) {
                  final semua = KabarData.komentar(widget.id), ada_ = {for (final c in semua) '${c['id']}'}, induk = [for (final c in semua) if (!ada_.contains('${c['balas']}')) c];
                  if (induk.isEmpty) {
                    return const Center(
                      child: Padding(
                        padding: EdgeInsets.all(20),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [Text('Belum ada komentar', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)), SizedBox(height: 4), Text('Mulai percakapan dengan doa terbaik 🤲', textAlign: TextAlign.center, style: TextStyle(color: Warna.redup))]),
                      ),
                    );
                  }
                  return ListView(padding: EdgeInsets.only(bottom: 12 + ruangBawah(context)), children: [
                    for (final c in induk) ...[
                      _satu(c, '${c['id']}'),
                      if ([for (final a in semua) if (a['balas'] == c['id']) a] case final anak when anak.isNotEmpty) ...[
                        // balasan tertutup dulu; tombolnya pindah ke bawah balasan sesudah dibuka
                        if (terbuka['${c['id']}'] ?? false) for (final a in anak) _satu(a, '${c['id']}', kecil: true),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: Padding(
                            padding: const EdgeInsets.only(left: 46),
                            child: TextButton(key: Key('balasan-${c['id']}'), onPressed: () => setState(() => terbuka['${c['id']}'] = !(terbuka['${c['id']}'] ?? false)), child: Text(terbuka['${c['id']}'] ?? false ? 'Sembunyikan balasan' : 'Lihat ${anak.length} balasan lainnya')),
                          ),
                        ),
                      ],
                    ],
                  ]);
                },
              ),
            ),
            if (balas != null)
              Container(
                color: Warna.latar,
                padding: const EdgeInsets.only(left: 14),
                child: Row(children: [
                  Expanded(child: Text('Membalas ${balas!.nama}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Warna.redup))),
                  IconButton(tooltip: 'Batal membalas', onPressed: () => setState(() {
                        balas = null;
                        _c.clear();
                      }), icon: const Icon(Icons.close, size: 18)),
                ]),
              ),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Row(children: [
                for (final e in _emoji)
                  IconButton(tooltip: 'Tambah $e', onPressed: () => setState(() => _c.text = '${_c.text}$e'), icon: Text(e, style: const TextStyle(fontSize: 22), textScaler: TextScaler.noScaling)),
              ]),
            ),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 0, 6, 8),
                child: Row(children: [
                  Expanded(
                    child: TextField(
                      key: const Key('tulis-komentar'),
                      controller: _c,
                      focusNode: _fokus,
                      maxLength: 300,
                      minLines: 1,
                      maxLines: 3,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: hiasIsian(balas == null ? 'Tambahkan komentar…' : 'Balas ${balas!.nama}…').copyWith(counterText: ''),
                    ),
                  ),
                  TextButton(key: const Key('kirim-komentar'), onPressed: sibuk ? null : _kirim, child: const Text('Kirim', style: TextStyle(fontWeight: FontWeight.w700))),
                ]),
              ),
            ),
          ]),
        ),
      );
}

// ---------- lapor ----------
const _alasan = ['Kata kasar atau menghina', 'Tidak pantas dilihat santri', 'Fitnah atau berita bohong', 'Memuat data pribadi', 'Iklan atau penipuan', 'Lainnya'];

/// true = sudah dilaporkan atau akunnya disembunyikan.
Future<bool> lembarLapor(BuildContext context, {required String jenis, required String target, String kabar = '', String isi = '', required String dari}) async {
  String? alasan;
  final sebut = switch (jenis) { 'story' => 'Story', 'nama' => 'Nama', _ => 'Komentar' };
  final jadi = await lembar<String>(context, 'Laporkan ${sebut.toLowerCase()}', (c, set) => [
        if (isi.isNotEmpty) Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.circular(12)), child: Text(isi)),
        for (final a in _alasan)
          BarisDaftar(key: Key('alasan-$a'), judul: a, ikon: alasan == a ? Icons.radio_button_checked : Icons.radio_button_off, ketuk: () => set(() => alasan = a)),
        const SizedBox(height: 10),
        FilledButton(
          key: const Key('kirim-lapor'),
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
          onPressed: alasan == null
              ? null
              : () async {
                  final ok = await simpan(c, () => KabarData.lapor(jenis: jenis, target: target, kabar: kabar, isi: isi, dari: dari, alasan: alasan!));
                  if (ok && c.mounted) Navigator.pop(c, 'Laporan terkirim ke Admin dan Mudir');
                },
          child: const Text('Kirim laporan'),
        ),
        const SizedBox(height: 8),
        if (dari.isNotEmpty)
          TombolUtama(teks: 'Sembunyikan akun ini', garis: true, ketuk: () async {
            await KabarData.sembunyikan(dari, true);
            if (c.mounted) Navigator.pop(c, 'Komentar dan story akun ini tidak tampil lagi di HP ini');
          }),
        const SizedBox(height: 10),
        Catatan('Dibaca Admin dan Mudir, paling lambat 24 jam. $sebut ini langsung tidak tampil lagi di HP Anda.'),
      ]);
  if (jadi == null) return false;
  Toko.i.segarkan();
  if (context.mounted) pesan(context, jadi);
  return true;
}

class LayarAkunSembunyi extends StatelessWidget {
  const LayarAkunSembunyi({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Akun yang disembunyikan',
        kol: const ['staffEdit', 'santriRingkas', 'santriEdit'],
        isi: (context) {
          final l = KabarData.akunSembunyi;
          if (l.isEmpty) return const [Keadaan('Tidak ada akun yang disembunyikan.', ikon: Icons.people_outline)];
          return [
            Kartu(anak: [
              for (final o in l)
                BarisDaftar(
                  depan: FotoAkun(id: KabarData.pelaku(o).idFoto, nama: KabarData.pelaku(o).nama, ukuran: 40),
                  judul: KabarData.pelaku(o).nama,
                  kanan: TextButton(
                    onPressed: () async {
                      await KabarData.sembunyikan(o, false);
                      Toko.i.segarkan();
                    },
                    child: const Text('Tampilkan lagi'),
                  ),
                ),
            ]),
          ];
        },
      );
}

// ---------- profil muawanah.official ----------
class _KisiKabar extends StatelessWidget {
  const _KisiKabar(this.l);
  final List<Kabar> l;

  @override
  Widget build(BuildContext context) => SliverGrid.builder(
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, mainAxisSpacing: 2, crossAxisSpacing: 2, childAspectRatio: 4 / 5),
        itemCount: l.length,
        itemBuilder: (context, i) {
          final x = l[i], r = KabarData.reaksi(x.id).length, k = KabarData.komentar(x.id).length;
          return Semantics(
            button: true,
            label: x.judul,
            child: InkWell(
              key: Key('sel-${x.id}'),
              onTap: () => buka<void>(context, LayarKabarSatu(id: x.id)),
              child: Stack(fit: StackFit.expand, children: [
                ExcludeSemantics(child: SampulKabar(x: x)),
                if (r + k > 0)
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 0,
                    child: Container(
                      padding: const EdgeInsets.fromLTRB(6, 12, 6, 4),
                      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0x99000000)])),
                      child: MediaQuery.withNoTextScaling(
                        child: Row(children: [
                          const Icon(Icons.favorite, size: 13, color: Colors.white),
                          Text(' $r  ', style: const TextStyle(fontSize: 11.5, color: Colors.white, fontWeight: FontWeight.w600)),
                          const Icon(Icons.mode_comment, size: 13, color: Colors.white),
                          Text(' $k', style: const TextStyle(fontSize: 11.5, color: Colors.white, fontWeight: FontWeight.w600)),
                        ]),
                      ),
                    ),
                  ),
              ]),
            ),
          );
        },
      );
}

class LayarProfilKabar extends StatefulWidget {
  const LayarProfilKabar({super.key});

  @override
  State<LayarProfilKabar> createState() => _LayarProfilKabarState();
}

class _LayarProfilKabarState extends State<LayarProfilKabar> {
  bool tersimpan = false;

  @override
  Widget build(BuildContext context) => GerbangKabar(
        judul: _akunPondok,
        isi: (context) {
          final l = KabarData.semua, story = KabarData.story, tampil = tersimpan ? KabarData.daftarSimpan : l;
          Widget angka(int n, String t) => Expanded(child: Column(children: [FittedBox(child: Text(_pendek(n), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700))), Text(t, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, color: Warna.redup))]));
          Widget tab(IconData i, String label, bool nilai) => Expanded(
                child: InkWell(
                  key: Key('tab-$label'),
                  onTap: () => setState(() => tersimpan = nilai),
                  child: Container(
                    height: 50,
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(width: 2, color: tersimpan == nilai ? Warna.tinta : Warna.garisTipis))),
                    child: Icon(i, semanticLabel: label, color: tersimpan == nilai ? Warna.tinta : Warna.redup),
                  ),
                ),
              );
          return CustomScrollView(physics: const AlwaysScrollableScrollPhysics(), slivers: [
            SliverToBoxAdapter(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(14, 16, 14, 10),
                  child: Row(children: [
                    InkWell(
                      customBorder: const CircleBorder(),
                      onTap: story.isEmpty ? null : () => buka<void>(context, LayarStory(oleh: story.first.oleh)),
                      child: Container(padding: const EdgeInsets.all(3), decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(width: 3, color: story.isEmpty ? Colors.transparent : Warna.emas)), child: const _Logo(74)),
                    ),
                    const SizedBox(width: 8),
                    angka(l.length, 'postingan'),
                    angka(story.fold(0, (n, g) => n + g.l.length), 'story aktif'),
                    angka(l.fold(0, (n, x) => n + KabarData.reaksi(x.id).length), 'Barakallah'),
                  ]),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 14),
                  child: Text.rich(
                    TextSpan(children: [
                      TextSpan(text: "Pondok Tahfidz Modern Kampung Qur'an Al\u00A0Muawanah\n", style: TextStyle(fontWeight: FontWeight.w700)),
                      TextSpan(text: "Kabar resmi pondok: tasmi', khatam juz, milad santri, dan pengumuman. Ketuk hati untuk Barakallah 🤲"),
                    ]),
                    style: TextStyle(fontSize: 14, height: 1.45),
                  ),
                ),
                const BarisSorotan(),
                const SizedBox(height: 8),
                Row(children: [tab(Icons.grid_on, 'Postingan', false), tab(Icons.bookmark_border, 'Tersimpan', true)]),
              ]),
            ),
            if (tampil.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Keadaan(tersimpan ? 'Belum ada yang disimpan. Ketuk ikon simpan di bawah postingan untuk menyimpannya di sini.' : 'Belum ada postingan. Kabar pondok tampil di sini.', ikon: tersimpan ? Icons.bookmark_border : Icons.grid_on),
                ),
              )
            else
              _KisiKabar(tampil),
          ]);
        },
      );
}

class LayarKabarSatu extends StatelessWidget {
  const LayarKabarSatu({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => GerbangKabar(
        judul: 'Postingan',
        isi: (context) => ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
          switch (KabarData.cari(id)) {
            final Kabar x => KartuKabar(x: x),
            _ => const Padding(padding: EdgeInsets.all(14), child: Keadaan('Kabar ini sudah tidak tersedia.', ikon: Icons.campaign_outlined)),
          },
        ]),
      );
}

class LayarJelajahKabar extends StatefulWidget {
  const LayarJelajahKabar({super.key});

  @override
  State<LayarJelajahKabar> createState() => _LayarJelajahKabarState();
}

class _LayarJelajahKabarState extends State<LayarJelajahKabar> {
  String q = '';

  @override
  Widget build(BuildContext context) => GerbangKabar(
        judul: 'Jelajah',
        isi: (context) {
          final k = q.trim().toLowerCase(), l = [for (final x in KabarData.semua) if (k.isEmpty || '${x.judul} ${x.isi} ${x.rubrik}'.toLowerCase().contains(k)) x];
          return CustomScrollView(physics: const AlwaysScrollableScrollPhysics(), slivers: [
            SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.fromLTRB(12, 12, 12, 0), child: KotakCari(petunjuk: 'Cari kabar, nama santri, juz…', ubah: (v) => setState(() => q = v)))),
            if (l.isEmpty)
              const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.all(14), child: Keadaan('Tidak ada kabar yang cocok. Coba kata lain, misalnya nama santri atau "juz 30".', ikon: Icons.search_off)))
            else
              _KisiKabar(l),
          ]);
        },
      );
}

class LayarAktivitasKabar extends StatefulWidget {
  const LayarAktivitasKabar({super.key});

  @override
  State<LayarAktivitasKabar> createState() => _LayarAktivitasKabarState();
}

class _LayarAktivitasKabarState extends State<LayarAktivitasKabar> {
  final dulu = KabarData.aktivitasDilihat;
  bool semua = false;

  @override
  void initState() {
    super.initState();
    KabarData.tandaiAktivitas();
  }

  @override
  Widget build(BuildContext context) => GerbangKabar(
        judul: 'Aktivitas',
        bantuan: 'kabarAktivitas',
        isi: (context) {
          final l = (semua ? KabarData.aktivitasSemua() : KabarData.aktivitasSaya()).take(80).toList(), baru = [for (final a in l) if (!semua && a.ts > dulu) a], lama = [for (final a in l) if (semua || a.ts <= dulu) a];
          Widget baris(({int ts, String oleh, String teks, String? kabar, bool story}) a) {
            final p = KabarData.pelaku(a.oleh), x = a.kabar == null ? null : KabarData.cari(a.kabar!);
            return InkWell(
              onTap: a.story ? () => buka<void>(context, LayarStory(oleh: KabarData.saya)) : x == null ? null : () => buka<void>(context, LayarKabarSatu(id: x.id)),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(children: [
                  FotoAkun(id: p.idFoto, nama: p.nama, ukuran: 44),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text.rich(TextSpan(children: [TextSpan(text: '${p.nama} ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: '${a.teks} '), TextSpan(text: waktuRelatif(a.ts), style: const TextStyle(fontSize: 12.5, color: Warna.redup))]), style: const TextStyle(fontSize: 14, height: 1.35)),
                  ),
                  if (x != null) Padding(padding: const EdgeInsets.only(left: 10), child: SizedBox(width: 44, child: ExcludeSemantics(child: SampulKabar(x: x)))),
                ]),
              ),
            );
          }

          Widget sekat(String t) => Padding(padding: const EdgeInsets.only(top: 12, bottom: 2), child: Text(t, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)));
          return ListView(physics: const AlwaysScrollableScrollPhysics(), padding: EdgeInsets.fromLTRB(14, 12, 14, 24 + ruangBawah(context)), children: [
            PilihPil(isi: const [('saya', 'Untuk Anda'), ('semua', 'Semua kabar')], nilai: semua ? 'semua' : 'saya', pilih: (v) => setState(() => semua = v == 'semua')),
            if (KabarData.pengurus) BarisDaftar(judul: 'Laporan konten', ket: 'Komentar dan story yang dilaporkan', ikon: Icons.flag_outlined, ketuk: () => buka<void>(context, const LayarLaporanKonten())),
            if (l.isEmpty) Keadaan(semua ? 'Belum ada aktivitas. Barakallah dan komentar 14 hari terakhir tampil di sini.' : 'Belum ada aktivitas untuk Anda. Balasan dan suka pada komentar atau story Anda tampil di sini.', ikon: Icons.favorite_border),
            if (baru.isNotEmpty) sekat('Baru'),
            for (final a in baru) baris(a),
            if (lama.isNotEmpty) sekat(semua ? '14 hari terakhir' : 'Sebelumnya'),
            for (final a in lama) baris(a),
          ]);
        },
      );
}

// ---------- Beranda wali: foto dan story yang menandai ananda ----------
class MomenAnanda extends StatefulWidget {
  const MomenAnanda({super.key, required this.sid, required this.nama});
  final String sid, nama;

  @override
  State<MomenAnanda> createState() => _MomenAnandaState();
}

class _MomenAnandaState extends State<MomenAnanda> {
  @override
  void initState() {
    super.initState();
    Toko.i.siapkan(const ['story', 'album', 'staffEdit']).catchError((Object e) => debugPrint('momen: $e'));
  }

  String _hari(int ts) {
    final d = (L.kini() - ts) ~/ 86400000;
    return d < 1 ? 'Hari ini' : d == 1 ? 'Kemarin' : '$d hari lalu';
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Toko.i,
        builder: (context, _) {
          final l = KabarData.momen(widget.sid);
          if (l.isEmpty) return const SizedBox();
          return Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 0, 14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Momen ${widget.nama}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              const Text('Foto kegiatan yang menandai ananda', style: TextStyle(fontSize: 13, color: Warna.redup)),
              const SizedBox(height: 10),
              SizedBox(
                height: 190,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  physics: const FisikaPas(152),
                  itemCount: l.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, i) {
                    final m = l[i], x = Kabar(id: 'album-${m.id}', tipe: 'album', album: m.id, label: '', rubrik: '', judul: 'Foto kegiatan', isi: '', waktu: m.ts);
                    return Semantics(
                      button: true,
                      label: '${m.jenis == 'story' ? 'Story' : 'Foto kegiatan'}, ${_hari(m.ts)}',
                      child: InkWell(
                        onTap: () => buka<void>(context, m.jenis == 'story' ? LayarStory(oleh: m.oleh) : LayarKabarSatu(id: x.id)),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: SizedBox(
                            width: 142,
                            child: Stack(fit: StackFit.expand, children: [
                              if (m.jenis == 'story') m.foto.startsWith('data:') || !m.foto.contains('.mp4') ? gambarSimpan(m.foto, fit: BoxFit.cover) : const ColoredBox(color: WarnaDasar.dok, child: Icon(Icons.play_circle_outline, color: Colors.white, size: 40)) else SampulKabar(x: x),
                              Positioned(
                                left: 0,
                                right: 0,
                                bottom: 0,
                                child: Container(
                                  padding: const EdgeInsets.fromLTRB(10, 22, 10, 8),
                                  decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xB3000000)])),
                                  child: Text('${m.jenis == 'story' ? 'Story' : m.n > 1 ? '${m.n} foto' : 'Foto'} · ${_hari(m.ts)}', style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600)),
                                ),
                              ),
                            ]),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ]),
          );
        },
      );
}
