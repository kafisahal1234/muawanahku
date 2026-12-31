// Video Islami: daftar per kategori, lanjutkan menonton, pilihan pondok, dan layar tonton dengan video berikutnya.
import 'package:share_plus/share_plus.dart';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'kajian.dart';
import 'layar_fiqih.dart' show LayarSoalFiqih;
import 'material.dart';
import 'pemutar_video.dart';
import 'tema.dart';

Future<void> bukaVideo(BuildContext context, Video v, {List<Video> titip = const []}) => Navigator.of(context).push(MaterialPageRoute<void>(settings: RouteSettings(name: 'tonton', arguments: v.i), builder: (_) => LayarTonton(v: v, titip: titip)));

const _warnaChannel = {'oemarmita': 0xFF4A5A8C, 'fatihkarim': 0xFF9A4B3C, 'nu': 0xFF0F7A4A, 'smtv': 0xFF1D5FA8, 'tbi': 0xFF0E6B5C, 'lirboyo': 0xFF7A5A12, 'sidogiri': 0xFF1F6E3B, 'uah': 0xFF8A3A2E, 'uas': 0xFF2E4F86, 'gusbaha': 0xFF556B1E, 'khalid': 0xFF5E3F86, 'gontor': 0xFF1A5A85, 'gontor2': 0xFF1A5A85, 'halimah': 0xFF94406F, 'hanan': 0xFF2C6F92, 'aisah': 0xFFA35322, 'qs': 0xFF3D6B2F, 'buya': 0xFF00796B};
const _cadangan = [0xFF1F6E5A, 0xFF3A5A9A, 0xFF8A4A2A, 0xFF6A3F86, 0xFF2F7A3A, 0xFF8A3A5A];
Color warnaChannel(Video v) => Color(_warnaChannel[v.sumber] ?? _cadangan[v.channel.codeUnits.fold(7, (h, c) => (h * 31 + c) & 0xFFFFFFFF) % _cadangan.length]);

class LogoChannel extends StatelessWidget {
  const LogoChannel(this.v, {super.key, this.besar = 36});
  final Video v;
  final double besar;
  @override
  Widget build(BuildContext context) {
    final n = v.channel.replaceFirst(RegExp(r'^(Ustadz(ah)?|Ust\.|Pondok|Buya|Gus|dr\.)\s+', caseSensitive: false), '');
    return ExcludeSemantics(child: Container(width: besar, height: besar, alignment: Alignment.center, decoration: BoxDecoration(color: warnaChannel(v), shape: BoxShape.circle), child: Text(n.isEmpty ? '?' : n[0].toUpperCase(), textScaler: TextScaler.noScaling, style: TextStyle(fontSize: besar * .44, fontWeight: FontWeight.w700, color: Colors.white))));
  }
}

class SampulVideo extends StatelessWidget {
  const SampulVideo(this.v, {super.key, this.besar = false, this.seri = 0});
  final Video v;
  final bool besar;
  final int seri;

  @override
  Widget build(BuildContext context) {
    final p = VideoIslami.persen(v.i), selesai = p >= .92;
    Widget tanda(IconData? i, String t, {Color warna = const Color(0xCC000000)}) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
          decoration: BoxDecoration(color: warna, borderRadius: BorderRadius.circular(7)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [if (i != null) ...[Icon(i, size: 12, color: Colors.white), const SizedBox(width: 3)], Text(t, textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Colors.white))]),
        );
    return AspectRatio(
      aspectRatio: 16 / 9,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(besar ? 16 : 12),
        child: Stack(fit: StackFit.expand, children: [
          const ColoredBox(color: Color(0xFF16241E)),
          Image.network(besar ? v.sampulBesar : v.sampul, fit: BoxFit.cover, excludeFromSemantics: true, errorBuilder: (_, __, ___) => const SizedBox.shrink()),
          Center(child: Container(width: besar ? 48 : 34, height: besar ? 48 : 34, decoration: const BoxDecoration(color: Color(0x99000000), shape: BoxShape.circle), child: Icon(Icons.play_arrow_rounded, color: Colors.white, size: besar ? 30 : 22))),
          Positioned(
            left: 7,
            top: 7,
            child: selesai
                ? tanda(Icons.check, 'Sudah ditonton')
                : p > .02
                    ? tanda(null, 'Lanjutkan')
                    : v.pilihan
                        ? tanda(Icons.star, 'Pilihan Pondok', warna: const Color(0xE6A87A12))
                        : const SizedBox.shrink(),
          ),
          if (seri > 1 || v.lama > 0)
            Positioned(
              right: 7,
              bottom: 9,
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                if (seri > 1) tanda(Icons.playlist_play, 'Seri, $seri video'),
                if (seri > 1 && v.lama > 0) const SizedBox(width: 5),
                if (v.lama > 0) tanda(null, jamVideo(v.lama)),
              ]),
            ),
          if (p > .02) Align(alignment: Alignment.bottomLeft, child: FractionallySizedBox(widthFactor: p, child: Container(height: 4, color: Warna.emas))),
        ]),
      ),
    );
  }
}

/// Kartu kecil untuk baris yang digeser ke samping dan daftar video terkait.
class KartuVideo extends StatelessWidget {
  const KartuVideo(this.v, {super.key, this.lebar = 220, this.tinta = Warna.tinta, this.redup = Warna.redup, this.ketuk});
  final Video v;
  final double lebar;
  final Color tinta, redup;
  final VoidCallback? ketuk;
  @override
  Widget build(BuildContext context) => SizedBox(
        width: lebar,
        child: InkWell(
          key: Key('video-${v.i}'),
          borderRadius: BorderRadius.circular(12),
          onTap: ketuk ?? () => bukaVideo(context, v),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SampulVideo(v),
            const SizedBox(height: 7),
            Text(v.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14, height: 1.3, fontWeight: FontWeight.w600, color: tinta)),
            Text(v.asal, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12.5, height: 1.4, color: redup)),
          ]),
        ),
      );
}

class RakVideo extends StatelessWidget {
  const RakVideo(this.l, {super.key, this.tinta = Warna.tinta, this.redup = Warna.redup});
  final List<Video> l;
  final Color tinta, redup;
  @override
  Widget build(BuildContext context) => SizedBox(
        height: 134 + MediaQuery.textScalerOf(context).scale(58),
        child: ListView.separated(scrollDirection: Axis.horizontal, physics: const FisikaPas(232), itemCount: l.length, separatorBuilder: (_, __) => const SizedBox(width: 12), itemBuilder: (_, i) => KartuVideo(l[i], tinta: tinta, redup: redup)),
      );
}

/// Kartu selebar layar di daftar, dan baris ringkas (gambar kiri) di bawah pemutar.
class BarisVideo extends StatelessWidget {
  const BarisVideo(this.v, {super.key, required this.ketuk, this.ringkas = false, this.nomor = 0, this.aktif = false});
  final Video v;
  final VoidCallback? ketuk;
  final bool ringkas, aktif;
  final int nomor;

  @override
  Widget build(BuildContext context) {
    final sudah = VideoIslami.selesai(v.i) && !aktif;
    final teks = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      if (nomor > 0) Text('${aktif ? 'Sedang diputar, ' : ''}Bagian $nomor', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.hijau)),
      Text(v.judul, maxLines: ringkas ? 3 : 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: ringkas ? 14.5 : 15.5, height: 1.35, fontWeight: FontWeight.w600, color: sudah ? Warna.redup : Warna.tinta)),
      const SizedBox(height: 2),
      Text.rich(TextSpan(children: [TextSpan(text: v.asal), if (v.baru) const TextSpan(text: '  Baru', style: TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau))]), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
    ]);
    return Material(
      color: aktif ? Warna.hijauMuda : Colors.transparent,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        key: Key('baris-${v.i}'),
        borderRadius: BorderRadius.circular(16),
        onTap: aktif ? null : ketuk,
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: 8, horizontal: aktif ? 8 : 0),
          child: ringkas
              ? Row(crossAxisAlignment: CrossAxisAlignment.start, children: [SizedBox(width: 148, child: SampulVideo(v)), const SizedBox(width: 12), Expanded(child: teks)])
              : Column(children: [
                  SampulVideo(v, besar: true, seri: VideoIslami.seri(v.i)?.length ?? 0),
                  const SizedBox(height: 10),
                  Row(crossAxisAlignment: CrossAxisAlignment.start, children: [LogoChannel(v), const SizedBox(width: 11), Expanded(child: teks)]),
                ]),
        ),
      ),
    );
  }
}

/// Deret pilihan kategori yang digeser ke samping.
class DeretKategori extends StatelessWidget {
  const DeretKategori({super.key, required this.isi, required this.nilai, required this.pilih});
  final List<(String, String)> isi;
  final String nilai;
  final ValueChanged<String> pilih;
  @override
  Widget build(BuildContext context) => SizedBox(
        height: 48,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12), children: [
          for (final (id, t) in isi)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                key: Key('kat-$id'),
                showCheckmark: false,
                avatar: kategoriKajian.containsKey(id) ? Center(child: Container(width: 9, height: 9, decoration: BoxDecoration(color: warnaKajian(id), shape: BoxShape.circle))) : null,
                label: Text(t),
                selected: nilai == id,
                onSelected: (_) => pilih(id),
              ),
            ),
        ]),
      );
}

class KotakCari extends StatefulWidget {
  const KotakCari({super.key, required this.contoh, required this.ubah});
  final String contoh;
  final ValueChanged<String> ubah;
  @override
  State<KotakCari> createState() => _KotakCariState();
}

class _KotakCariState extends State<KotakCari> {
  final c = TextEditingController();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TextField(
        key: const Key('cari-kajian'),
        controller: c,
        onChanged: (v) {
          setState(() {});
          widget.ubah(v);
        },
        decoration: InputDecoration(
          hintText: widget.contoh,
          prefixIcon: const Icon(Icons.search),
          suffixIcon: c.text.isEmpty
              ? null
              : IconButton(
                  tooltip: 'Hapus pencarian',
                  icon: const Icon(Icons.close),
                  onPressed: () {
                    c.clear();
                    setState(() {});
                    widget.ubah('');
                  }),
          filled: true,
          fillColor: Warna.kartu,
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Warna.garisTipis)),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Warna.garisTipis)),
        ),
      );
}

/// Kerangka daftar kajian: kepala, isian cari dan kategori yang tetap di atas, lalu daftar panjang yang dibangun seperlunya.
class KerangkaKajian extends StatefulWidget {
  const KerangkaKajian({super.key, required this.judul, required this.kol, required this.atas, required this.butir, this.kanan, this.kunci});
  final String judul, kol;
  final Widget Function(BuildContext) atas;
  final List<Widget Function(BuildContext)> Function(BuildContext) butir;
  final Widget? kanan;
  final Object? kunci;
  @override
  State<KerangkaKajian> createState() => _KerangkaKajianState();
}

class _KerangkaKajianState extends State<KerangkaKajian> {
  bool siap = false;
  String galat = '';

  @override
  void initState() {
    super.initState();
    muat();
  }

  Future<void> muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    ArtikelIslami.muatFoto();
    try {
      await Toko.i.siapkan([widget.kol]);
      siap = true;
    } catch (e) {
      debugPrint('${widget.kol}: $e');
      galat = 'Daftar belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Listenable.merge([Toko.i, kajianBerubah]),
        builder: (context, _) {
          final l = siap ? widget.butir(context) : const <Widget Function(BuildContext)>[];
          return Scaffold(
            body: Column(children: [
              Kepala(judul: widget.judul, sub: 'Dari lembaga Islam resmi', kanan: widget.kanan),
              if (siap) widget.atas(context),
              Expanded(
                child: galat.isNotEmpty
                    ? ListView(padding: const EdgeInsets.all(14), children: [Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat)])
                    : !siap
                        ? const Center(child: CircularProgressIndicator())
                        : ListView.builder(
                            key: ValueKey(widget.kunci),
                            padding: EdgeInsets.fromLTRB(14, 6, 14, 24 + MediaQuery.paddingOf(context).bottom),
                            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                            itemCount: l.length,
                            itemBuilder: (c, i) => l[i](c),
                          ),
              ),
            ]),
          );
        },
      );
}

class LayarVideo extends StatefulWidget {
  const LayarVideo({super.key, this.kategori = ''});
  final String kategori;
  @override
  State<LayarVideo> createState() => _LayarVideoState();
}

class _LayarVideoState extends State<LayarVideo> {
  late String k = widget.kategori;
  String q = '', ch = ''; // ch: hanya dari satu ustadz atau channel

  void _pilihChannel() {
    final hitung = <String, ({Video v, int n})>{};
    for (final v in VideoIslami.semua) {
      hitung[v.kunciChannel] = (v: hitung[v.kunciChannel]?.v ?? v, n: (hitung[v.kunciChannel]?.n ?? 0) + 1);
    }
    final l = hitung.entries.toList()..sort((a, b) => a.value.v.channel.toLowerCase().compareTo(b.value.v.channel.toLowerCase()));
    void pakai(BuildContext x, String kunci) {
      Navigator.pop(x);
      setState(() {
        ch = kunci;
        k = '';
      });
    }

    lembar<void>(context, 'Pilih ustadz atau channel', (x, _) => [
          BarisDaftar(key: const Key('channel-semua'), judul: 'Semua channel', ket: '${VideoIslami.semua.length} video', ikon: Icons.groups_outlined, kanan: ch.isEmpty ? const Icon(Icons.check, color: Warna.hijau) : null, ketuk: () => pakai(x, '')),
          for (final (t, orang) in const [('Ustadz dan ustadzah', true), ('Pondok, lembaga, dan kelas', false)])
            if ([for (final e in l) if (channelOrang(e.value.v.channel) == orang) e] case final g when g.isNotEmpty) ...[
              LabelBagian(t),
              for (final e in g)
                BarisDaftar(key: Key('channel-${e.key}'), depan: LogoChannel(e.value.v), judul: e.value.v.channel, ket: '${e.value.n} video', kanan: ch == e.key ? const Icon(Icons.check, color: Warna.hijau) : null, ketuk: () => pakai(x, e.key)),
            ],
        ]);
  }

  bool _cocok(Video v, String q) {
    final t = '${v.judul} ${v.channel} ${v.namaKategori}'.toLowerCase();
    return q.split(RegExp(r'\s+')).every(t.contains);
  }

  Widget _judul(String t, [Widget? kanan]) => Padding(padding: const EdgeInsets.only(top: 14, bottom: 8), child: Row(children: [Expanded(child: Text(t, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700))), if (kanan != null) kanan]));

  Future<void> _hapusRiwayat() async {
    if (!await tanya(context, 'Hapus riwayat tonton?', 'Daftar video yang pernah ditonton dan posisi terakhirnya di HP ini dihapus.', 'Hapus')) return;
    VideoIslami.hapusRiwayat();
    if (mounted) setState(() => k = '');
  }

  void _tambah() {
    var u = '', j = '', c = '', kat = 'hikmah';
    lembar<void>(context, 'Tambah video', (x, set) => [
          const Text('Tempel tautan video YouTube. Pilih video dari lembaga Islam terpercaya.', style: TextStyle(color: Warna.redup, height: 1.5)),
          const SizedBox(height: 12),
          IsianTeks(label: 'Tautan YouTube', nilai: u, contoh: 'https://youtu.be/…', ubah: (v) => set(() => u = v), petunjuk: u.trim().isNotEmpty && idYoutube(u).isEmpty ? 'Tautan belum dikenali sebagai video YouTube.' : null),
          IsianTeks(label: 'Judul video', nilai: j, maks: 160, ubah: (v) => j = v),
          IsianTeks(label: 'Nama channel (boleh kosong)', nilai: c, maks: 60, ubah: (v) => c = v),
          PilihPil<String>(isi: [for (final e in kategoriKajian.entries) (e.key, e.value)], nilai: kat, pilih: (v) => set(() => kat = v)),
          const SizedBox(height: 14),
          TombolUtama(
            teks: 'Tambahkan',
            ketuk: () async {
              String p;
              try {
                p = await VideoIslami.tambah(u, j, c, kat);
              } catch (e) {
                debugPrint('$e');
                p = 'Gagal menyimpan. Periksa sinyal lalu coba lagi.';
              }
              if (!x.mounted) return;
              if (p.isEmpty) Navigator.pop(x);
              pesan(context, p.isEmpty ? 'Video ditambahkan' : p);
            },
          ),
        ]);
  }

  @override
  Widget build(BuildContext context) => KerangkaKajian(
        judul: 'Video Islami',
        kol: 'video',
        kunci: '$k|$ch',
        kanan: kelolaKajian ? IconButton(tooltip: 'Tambah video', onPressed: _tambah, icon: const Icon(Icons.add, color: Colors.white)) : null,
        atas: (context) {
          final ada = {for (final v in VideoIslami.semua) if (ch.isEmpty || v.kunciChannel == ch) v.kategori}, dari = VideoIslami.semua.where((v) => v.kunciChannel == ch).firstOrNull;
          return Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(14, 12, 14, 6), child: KotakCari(contoh: 'Cari judul, ustadz, atau tema', ubah: (v) => setState(() => q = v))),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 4),
              child: Row(children: [
                Expanded(
                  child: OutlinedButton(
                    key: const Key('pilih-channel'),
                    onPressed: _pilihChannel,
                    style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48), padding: const EdgeInsets.symmetric(horizontal: 12), backgroundColor: ch.isEmpty ? Warna.kartu : Warna.hijauMuda, foregroundColor: Warna.tinta, side: const BorderSide(color: Warna.garisTipis), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                    child: Row(children: [
                      if (ch.isNotEmpty && dari != null) LogoChannel(dari, besar: 26) else const Icon(Icons.groups_outlined, size: 20, color: Warna.hijau),
                      const SizedBox(width: 10),
                      Expanded(child: Text(ch.isNotEmpty && dari != null ? dari.channel : 'Pilih ustadz atau channel', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600))),
                      const Icon(Icons.keyboard_arrow_down, size: 20, color: Warna.redup),
                    ]),
                  ),
                ),
                if (ch.isNotEmpty) IconButton(key: const Key('channel-hapus'), tooltip: 'Tampilkan semua channel', onPressed: () => setState(() => ch = ''), icon: const Icon(Icons.close)),
              ]),
            ),
            DeretKategori(
              nilai: k,
              pilih: (v) => setState(() => k = v),
              isi: [('', 'Terbaru'), for (final e in kategoriKajian.entries) if (ada.contains(e.key) || e.key == k) (e.key, e.value), if (VideoIslami.tersimpan.isNotEmpty || k == 'simpan') ('simpan', 'Tersimpan'), if (VideoIslami.riwayat.isNotEmpty || k == 'riwayat') ('riwayat', 'Riwayat')],
            ),
          ]);
        },
        butir: (context) {
          final n = q.trim().toLowerCase(), semua = VideoIslami.semua;
          Video kini(Video x) => semua.where((v) => v.i == x.i).firstOrNull ?? x;
          final sumber = k == 'simpan' ? VideoIslami.tersimpan : k == 'riwayat' ? VideoIslami.riwayat.map(kini).toList() : semua;
          final l = [for (final v in sumber) if ((k.isEmpty || k == 'simpan' || k == 'riwayat' || v.kategori == k) && (ch.isEmpty || v.kunciChannel == ch) && (n.isEmpty || _cocok(v, n))) v];
          final awal = k.isEmpty && n.isEmpty && ch.isEmpty, lanjut = awal ? VideoIslami.lanjutkan.take(8).map(kini).toList() : const <Video>[], pilih = awal ? VideoIslami.pilihan : const <Video>[];
          return [
            if (lanjut.isNotEmpty) ...[(_) => _judul('Lanjutkan menonton'), (_) => RakVideo(lanjut)],
            if (pilih.isNotEmpty) ...[(_) => _judul('Pilihan Pondok'), (_) => RakVideo(pilih)],
            if (lanjut.isNotEmpty || pilih.isNotEmpty) (_) => _judul('Terbaru'),
            if (k == 'riwayat' && l.isNotEmpty) (_) => _judul('${l.length} video pernah ditonton di HP ini', TextButton(onPressed: _hapusRiwayat, child: const Text('Hapus riwayat'))),
            if (l.isEmpty)
              (_) => Keadaan(
                    k == 'simpan'
                        ? 'Belum ada video tersimpan. Ketuk Simpan di bawah video.'
                        : k == 'riwayat'
                            ? 'Belum ada video yang ditonton.'
                            : n.isNotEmpty
                                ? 'Tidak ada video yang cocok dengan "${q.trim()}".'
                                : ch.isNotEmpty
                                    ? 'Belum ada video dari channel ini di bagian ini.'
                                    : 'Belum ada video. Video baru diambil otomatis tiap 3 jam.',
                    ikon: n.isEmpty ? Icons.play_circle_outline : Icons.search,
                  ),
            for (final v in l) (c) => BarisVideo(v, ketuk: () => bukaVideo(c, v)),
            (_) => const Padding(padding: EdgeInsets.only(top: 14), child: Text('Video milik channel YouTube lembaga sumbernya dan diputar dari YouTube. Iklan YouTube kadang muncul.', style: TextStyle(fontSize: 12.5, height: 1.5, color: Warna.redup))),
          ];
        },
      );
}

/// Soal di menu Fiqih yang dibahas judul artikel atau video ini.
class FiqihDariJudul extends StatelessWidget {
  const FiqihDariJudul(this.judul, {super.key});
  final String judul;
  @override
  Widget build(BuildContext context) => Column(children: [
        for (final (id, t) in ArtikelIslami.fiqih(judul))
          Padding(padding: const EdgeInsets.only(top: 10), child: Kartu(anak: [BarisDaftar(judul: t, ket: 'Pelajari di menu Fiqih', ikon: Icons.menu_book_outlined, ketuk: () => buka(context, LayarSoalFiqih(id: id)))])),
      ]);
}

// ---------- layar tonton ----------
class LayarTonton extends StatefulWidget {
  const LayarTonton({super.key, required this.v, this.titip = const []});
  final Video v;

  /// Video pilihan untuk satu pertanyaan (dibuka dari jawaban): hanya ini yang diputar bergantian.
  final List<Video> titip;
  @override
  State<LayarTonton> createState() => _LayarTontonState();
}

class _LayarTontonState extends State<LayarTonton> {
  late Video v = widget.v;
  late String saring = VideoIslami.seri(v.i) != null ? 'seri' : 'semua';
  bool penuh = false;
  final gulir = ScrollController();

  @override
  void initState() {
    super.initState();
    PemutarVideo.pindah = _ganti;
    WidgetsBinding.instance.addPostFrameCallback((_) => PemutarVideo.putar(v));
    ArtikelIslami.muatFoto();
    Toko.i.siapkan(const ['video']).catchError((Object e) => debugPrint('video: $e'));
  }

  @override
  void dispose() {
    if (PemutarVideo.pindah == _ganti) PemutarVideo.pindah = null;
    gulir.dispose();
    super.dispose();
  }

  void _ganti(Video x) {
    if (!mounted) return;
    setState(() {
      v = x;
      penuh = false;
      if (saring == 'seri' && VideoIslami.seri(x.i) == null) saring = 'semua';
    });
    if (gulir.hasClients) gulir.jumpTo(0);
    WidgetsBinding.instance.addPostFrameCallback((_) => PemutarVideo.putar(x));
  }

  List<Video> _urut(Iterable<Video> l) => l.toList()
    ..sort((a, b) {
      int n(bool x) => x ? 1 : 0;
      for (final d in [n(VideoIslami.selesai(a.i)) - n(VideoIslami.selesai(b.i)), n(b.sumber == v.sumber) - n(a.sumber == v.sumber), n(b.kategori == v.kategori) - n(a.kategori == v.kategori)]) {
        if (d != 0) return d;
      }
      return b.waktu - a.waktu;
    });

  Widget _aksi(IconData i, String t, VoidCallback f, {bool on = false}) => Expanded(
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: f,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Column(children: [
              Icon(i, size: 23, color: on ? Warna.hijau : Warna.tinta),
              const SizedBox(height: 4),
              Text(t, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: on ? Warna.hijau : Warna.redup)),
            ]),
          ),
        ),
      );

  Future<void> _kelola(Future<void> Function() f, String jadi) async {
    try {
      await f();
      if (mounted) pesan(context, jadi);
    } catch (e) {
      debugPrint('$e');
      if (mounted) pesan(context, 'Gagal menyimpan. Periksa sinyal lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Listenable.merge([Toko.i, kajianBerubah]),
        builder: (context, _) {
          final semua = VideoIslami.semua, seri = VideoIslami.seri(v.i), kini = semua.where((x) => x.i == v.i).firstOrNull ?? v, posisi = seri?.indexWhere((x) => x.v.i == v.i) ?? -1;
          final lain = [for (final x in semua) if (x.i != v.i) x], jalan = widget.titip.isNotEmpty ? [for (final x in widget.titip) if (x.i != v.i) x] : lain;
          final daftar = switch (saring) {
            'seri' when seri != null => [for (final x in seri) x.v],
            'channel' => [for (final x in lain) if (x.channel == v.channel) x],
            'kat' => [for (final x in lain) if (x.kategori == v.kategori) x],
            'simpan' => [for (final x in VideoIslami.tersimpan) if (x.i != v.i) x],
            _ => _urut(jalan),
          };
          final berikut = seri != null && posisi >= 0 && posisi + 1 < seri.length ? seri[posisi + 1].v : _urut(jalan.where((x) => !(seri?.any((y) => y.v.i == x.i) ?? false))).firstOrNull;
          PemutarVideo.berikut = berikut;
          final simpan = VideoIslami.disimpan(v.i), auto = VideoIslami.otomatis;
          return Scaffold(
            backgroundColor: Warna.kartu,
            body: SafeArea(
              child: Column(children: [
                SizedBox(
                  height: 48,
                  child: Row(children: [
                    IconButton(key: const Key('kembali'), tooltip: 'Kembali, video tetap diputar kecil', onPressed: () => Navigator.maybePop(context), icon: const Icon(Icons.keyboard_arrow_down, size: 28)),
                    const Expanded(child: Text('Video Islami', textAlign: TextAlign.center, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700))),
                    IconButton(
                      key: const Key('tutup-video'),
                      tooltip: 'Tutup video',
                      onPressed: () {
                        PemutarVideo.tutup();
                        Navigator.maybePop(context);
                      },
                      icon: const Icon(Icons.close),
                    ),
                  ]),
                ),
                const TempatVideo(),
                Expanded(
                  child: ListView(controller: gulir, padding: EdgeInsets.fromLTRB(16, 14, 16, 28 + ruangBawah(context)), children: [
                    if (posisi >= 0) Padding(padding: const EdgeInsets.only(bottom: 4), child: Text('Bagian ${seri![posisi].n} dari ${seri.length} video', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.hijau))),
                    GestureDetector(onTap: () => setState(() => penuh = !penuh), child: Text(v.judul, key: const Key('judul-video'), maxLines: penuh ? null : 2, overflow: penuh ? null : TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, height: 1.35, fontWeight: FontWeight.w700))),
                    const SizedBox(height: 4),
                    Text([v.namaKategori, if (v.lama > 0) panjangVideo(v.lama), tglKajian(v.waktu), if (kini.pilihan) 'Pilihan Pondok'].where((x) => x.isNotEmpty).join(', '), style: const TextStyle(fontSize: 13, color: Warna.redup)),
                    const SizedBox(height: 12),
                    Row(children: [
                      LogoChannel(v, besar: 42),
                      const SizedBox(width: 12),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(v.channel, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)), const Text('Channel YouTube', style: TextStyle(fontSize: 12.5, color: Warna.redup))])),
                      Flexible(child: TextButton(onPressed: () => setState(() => saring = 'channel'), child: const Text('Video lainnya', textAlign: TextAlign.center))),
                    ]),
                    FiqihDariJudul(v.judul),
                    const SizedBox(height: 8),
                    Row(children: [
                      _aksi(simpan ? Icons.bookmark : Icons.bookmark_outline, simpan ? 'Tersimpan' : 'Simpan', () => pesan(context, VideoIslami.gantiSimpan(kini) ? 'Video disimpan' : 'Dihapus dari Tersimpan'), on: simpan),
                      _aksi(Icons.share_outlined, 'Bagikan', () => SharePlus.instance.share(ShareParams(text: '${v.judul} (${v.channel})\nhttps://youtu.be/${v.i}'))),
                      _aksi(Icons.repeat, 'Otomatis', () {
                        VideoIslami.aturOtomatis(!auto);
                        pesan(context, auto ? 'Putar otomatis mati' : 'Video berikutnya diputar otomatis');
                      }, on: auto),
                      _aksi(Icons.open_in_new, 'YouTube', () => bukaTautan(context, v.alamat)),
                      if (kelolaKajian) ...[
                        _aksi(kini.pilihan ? Icons.star : Icons.star_outline, kini.pilihan ? 'Dipilih' : 'Pilihkan', () => _kelola(() => VideoIslami.gantiPilihan(kini), kini.pilihan ? 'Dilepas dari Pilihan Pondok' : 'Masuk Pilihan Pondok'), on: kini.pilihan),
                        _aksi(Icons.delete_outline, kini.manual ? 'Hapus' : 'Sembunyi', () async {
                          if (!await tanya(context, kini.manual ? 'Hapus video ini dari daftar?' : 'Sembunyikan video ini?', 'Video tidak lagi tampil untuk semua akun.', kini.manual ? 'Hapus' : 'Sembunyikan')) return;
                          await _kelola(() => VideoIslami.buang(kini), 'Video tidak lagi tampil');
                        }),
                      ],
                    ]),
                    const Divider(height: 24, color: Warna.garisTipis),
                    SizedBox(
                      height: 46,
                      child: ListView(scrollDirection: Axis.horizontal, children: [
                        for (final (id, t) in [if (seri != null) ('seri', 'Seri ini (${seri.length})'), ('semua', 'Terkait'), ('channel', 'Dari ${v.channel.split(' · ').first}'), ('kat', v.namaKategori), if (VideoIslami.tersimpan.any((x) => x.i != v.i)) ('simpan', 'Tersimpan')])
                          Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(showCheckmark: false, label: Text(t), selected: saring == id, onSelected: (_) => setState(() => saring = id))),
                      ]),
                    ),
                    if (auto && berikut != null) Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text('Berikutnya: ${berikut.judul}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, height: 1.4, color: Warna.redup))),
                    if (daftar.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 20), child: Text('Belum ada video lain di sini.', style: TextStyle(color: Warna.redup))),
                    for (final x in daftar.take(30)) BarisVideo(x, ringkas: true, aktif: x.i == v.i, nomor: saring == 'seri' && seri != null ? seri.firstWhere((y) => y.v.i == x.i).n : 0, ketuk: () => _ganti(x)),
                  ]),
                ),
              ]),
            ),
          );
        },
      );
}
