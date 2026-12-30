// Fiqih & Kitab: kotak tanya, soal harian, topik, kitab, dan jawaban tersimpan (mazhab Syafi'i, dengan perbandingan 4 mazhab).
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart' show Data;
import 'fiqih.dart';
import 'layar_baca_kitab.dart';
import 'layar_asisten.dart' show alasanTurun;
import 'layar_belajar_kitab.dart' show AjakBelajar;
import 'jejak_kitab.dart';
import 'layar_cetak.dart';
import 'layar_kitab.dart';
import 'layar_pdf.dart' show RakBukuPdf;
import 'layar_quran.dart' show TabMengambang;
import 'maktabah.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'gambar_tajwid.dart' show gayaArab;
import 'quran.dart' show WarnaQuran;
import 'suara_tanya.dart';
import 'tema.dart' show Warna, gerak;
import 'tahfidz.dart' show idBaru;
import 'tanya.dart';
import 'terkait.dart';
import 'rujukan.dart';

const pengingatFatwa =
    'Jawaban ini disusun dari kitab dengan bantuan AI, dan dalilnya dapat Anda periksa langsung. Ini bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham, seperti guru, ustadz, ulama, atau kiai yang Anda percaya. Semoga bermanfaat.';
const pengingatTanpaKitab =
    'Jawaban ini disusun dengan bantuan AI dan tidak merujuk kitab di aplikasi. Ini bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham, seperti guru, ustadz, ulama, atau kiai yang Anda percaya. Semoga bermanfaat.';

void bukaSoal(BuildContext context, SoalFiqih s) => buka(context, LayarSoalFiqih(id: s.id));

Widget labelFiqih(String t, WarnaQuran w, {String sub = ''}) => Padding(
      padding: const EdgeInsets.fromLTRB(0, 22, 0, 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(t, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: w.tinta)),
        if (sub.isNotEmpty) Text(sub, style: TextStyle(fontSize: 13, height: 1.4, color: w.redup)),
      ]),
    );

Widget wadahFiqih(WarnaQuran w, List<Widget> anak) => Material(
      color: w.isi,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: w.garis)),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [for (final (i, x) in anak.indexed) ...[if (i > 0) Divider(height: 1, color: w.garis), x]]),
    );

class TitikMazhab extends StatelessWidget {
  const TitikMazhab({super.key});
  @override
  Widget build(BuildContext context) => Semantics(
        label: 'Ulama berbeda pendapat',
        child: Row(mainAxisSize: MainAxisSize.min, children: [for (final (_, __, c) in Fiqih.mazhab) Container(width: 7, height: 7, margin: const EdgeInsets.only(left: 2), decoration: BoxDecoration(color: c, shape: BoxShape.circle))]),
      );
}

/// Tautan hijau dengan panah di ujung daftar.
class TautanLanjut extends StatelessWidget {
  const TautanLanjut({super.key, required this.teks, required this.ketuk, required this.w});
  final String teks;
  final VoidCallback ketuk;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => Align(
        alignment: Alignment.centerLeft,
        child: InkWell(
          borderRadius: BorderRadius.circular(8),
          onTap: ketuk,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 46),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              const SizedBox(width: 4),
              Flexible(child: Text(teks, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tautan))),
              const SizedBox(width: 6),
              Icon(Icons.chevron_right, size: 17, color: w.tautan),
              const SizedBox(width: 6),
            ]),
          ),
        ),
      );
}

/// Tanda soal seperti di kitab soal-jawab pesantren.
class TandaSoal extends StatelessWidget {
  const TandaSoal({super.key, this.jawab = false});
  final bool jawab;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: SizedBox(
          width: 26,
          child: Text(jawab ? 'ج' : 'س', textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 25, height: 1.1, color: jawab ? (Theme.of(context).brightness == Brightness.dark ? const Color(0xFF7FD3AE) : WarnaQuran.hijau) : (Theme.of(context).brightness == Brightness.dark ? const Color(0xFFF0928C) : const Color(0xFFA3262A)))),
        ),
      );
}

class BarisSoal extends StatelessWidget {
  const BarisSoal(this.s, {super.key, required this.w, this.cuplik = false, this.ganti = false, this.ketuk});
  final VoidCallback? ketuk;
  final SoalFiqih s;
  final WarnaQuran w;
  final bool cuplik, ganti;

  @override
  Widget build(BuildContext context) => InkWell(
        key: Key('soal-${s.id}'),
        onTap: ketuk ?? () => ganti ? Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarSoalFiqih(id: s.id))) : bukaSoal(context, s),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 13),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const TandaSoal(),
            const SizedBox(width: 9),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(s.tanya, style: TextStyle(fontSize: 15, height: 1.35, fontWeight: FontWeight.w600, color: w.tinta)),
                if (cuplik && s.ringkas.isNotEmpty) Text(s.ringkas, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, height: 1.4, color: w.redup)),
              ]),
            ),
            if (s.beda) const Padding(padding: EdgeInsets.only(left: 8), child: TitikMazhab()),
            Icon(Icons.chevron_right, size: 18, color: w.redup),
          ]),
        ),
      );
}

class KerangkaFiqih extends StatelessWidget {
  const KerangkaFiqih({super.key, required this.judul, required this.isi, this.aksi = const [], this.bawah, this.pemuat, this.sudah, this.sub});
  final String judul;
  final String? sub;
  final List<Widget> aksi;
  final Widget Function(BuildContext, WarnaQuran) isi;
  final Widget? Function(BuildContext, WarnaQuran)? bawah;
  final Future<void> Function()? pemuat;
  final bool Function()? sudah;

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: judul,
        pemuat: pemuat ?? Fiqih.muat,
        sudah: sudah ?? () => Fiqih.siap,
        sub: sub,
        aksi: aksi,
        isi: isi,
        bawah: bawah,
      );
}

// ---------- kotak tanya ----------
/// Pengingat "Untuk diketahui" di bawah jawaban agama, sama dengan web.
class KotakIngat extends StatelessWidget {
  const KotakIngat({super.key, required this.w, this.isi = pengingatFatwa});
  final WarnaQuran w;
  final String isi;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.fromLTRB(14, 13, 14, 13),
        decoration: BoxDecoration(color: w.gelap ? const Color(0xFF13291F) : const Color(0xFFE6F4EC), borderRadius: BorderRadius.circular(16), border: Border.all(color: w.tautan.withValues(alpha: .2))),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(width: 28, height: 28, alignment: Alignment.center, decoration: BoxDecoration(color: WarnaQuran.hijau, borderRadius: BorderRadius.circular(9)), child: const Icon(Icons.info_outline, size: 17, color: Colors.white)),
          const SizedBox(width: 11),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Untuk diketahui', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: w.tinta)),
              const SizedBox(height: 3),
              Text(isi, style: TextStyle(fontSize: 13.5, height: 1.5, color: w.tinta)),
            ]),
          ),
        ]),
      );
}

class KotakTanya extends StatefulWidget {
  const KotakTanya({super.key, required this.w, required this.kirim, this.ketik, this.contoh = 'Misalnya: lupa rakaat sholat, harus bagaimana?', this.sebaris = false});
  /// true = batang bulat di bawah layar Tanya Kitab.
  final bool sebaris;
  final WarnaQuran w;
  final ValueChanged<String> kirim;
  final ValueChanged<String>? ketik;
  final String contoh;
  @override
  State<KotakTanya> createState() => _KotakTanyaState();
}

class _KotakTanyaState extends State<KotakTanya> {
  final c = TextEditingController(), fokus = FocusNode();

  @override
  void dispose() {
    fokus.dispose();
    c.dispose();
    super.dispose();
  }

  void _kirim() {
    final t = c.text.trim();
    if (t.isEmpty) return;
    FocusScope.of(context).unfocus();
    c.clear();
    widget.ketik?.call('');
    setState(() {});
    widget.kirim(t);
  }

  Future<void> _suara() async {
    FocusScope.of(context).unfocus();
    final h = await tanyaSuara(context);
    if (h == null || !mounted) return;
    // kotak yang sudah berisi tulisan: ucapannya disambung ke tulisan itu
    setState(() => c.text = [c.text.trim(), h.$1].where((x) => x.isNotEmpty).join(' '));
    if (h.$2) return _kirim();
    widget.ketik?.call(c.text);
    fokus.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final w = widget.w, kosong = c.text.trim().isEmpty;
    Widget tombol(String k, String t, IconData ikon, VoidCallback? f, Color dasar, Color warna) => IconButton(
          key: Key(k),
          tooltip: t,
          onPressed: f,
          icon: Icon(ikon, size: 21, color: warna),
          style: IconButton.styleFrom(backgroundColor: dasar, disabledBackgroundColor: dasar.withValues(alpha: .45), fixedSize: const Size.square(44), minimumSize: const Size.square(44), tapTargetSize: MaterialTapTargetSize.shrinkWrap, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(widget.sebaris ? 22 : 15))),
        );
    if (widget.sebaris) {
      return Container(
        padding: const EdgeInsets.fromLTRB(16, 5, 5, 5),
        decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(28), border: Border.all(color: w.gelap ? const Color(0xFF33473E) : const Color(0xFFCFDDD5)), boxShadow: w.gelap ? null : const [BoxShadow(color: Color(0x2407402A), blurRadius: 16, spreadRadius: -6, offset: Offset(0, 6))]),
        child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Expanded(
            child: TextField(
              key: const Key('isi-tanya'),
              controller: c,
              focusNode: fokus,
              minLines: 1,
              maxLines: 4,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _kirim(),
              onChanged: (_) => setState(() {}),
              style: TextStyle(fontSize: 16, height: 1.4, color: w.tinta),
              decoration: InputDecoration(hintText: widget.contoh, hintStyle: TextStyle(color: w.redup), border: InputBorder.none, contentPadding: const EdgeInsets.symmetric(vertical: 11)),
            ),
          ),
          const SizedBox(width: 6),
          kosong ? tombol('suara-tanya-buka', 'Ucapkan pertanyaan', Icons.mic, _suara, const Color(0xFFF3D488), const Color(0xFF0A4A33)) : tombol('kirim-tanya', 'Tanyakan', Icons.send, _kirim, WarnaQuran.hijau, Colors.white),
        ]),
      );
    }
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 13, 7, 7),
      decoration: BoxDecoration(
        color: w.isi,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: w.gelap ? const Color(0xFF33473E) : const Color(0xFFB9CFC4)),
        boxShadow: w.gelap ? null : const [BoxShadow(color: Color(0x2E07402A), blurRadius: 18, spreadRadius: -8, offset: Offset(0, 10))],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
        TextField(
          key: const Key('isi-tanya'),
          controller: c,
          focusNode: fokus,
          minLines: 2,
          maxLines: 5,
          textInputAction: TextInputAction.send,
          onSubmitted: (_) => _kirim(),
          onChanged: (v) {
            setState(() {});
            widget.ketik?.call(v);
          },
          style: TextStyle(fontSize: 16.5, height: 1.45, color: w.tinta),
          decoration: InputDecoration(hintText: widget.contoh, hintMaxLines: 2, hintStyle: TextStyle(color: w.redup.withValues(alpha: .85)), border: InputBorder.none, contentPadding: const EdgeInsets.only(right: 9)),
        ),
        const SizedBox(height: 6),
        Row(mainAxisSize: MainAxisSize.min, children: [
          tombol('suara-tanya-buka', 'Tanya dengan suara', Icons.mic_none_rounded, _suara, w.gelap ? const Color(0xFFE3B94F) : const Color(0xFFF3D488), const Color(0xFF0A4A33)),
          const SizedBox(width: 7),
          tombol('kirim-tanya', 'Tanyakan', Icons.send_rounded, kosong ? null : _kirim, const Color(0xFF0B6B43), Colors.white),
        ]),
      ]),
    );
  }
}

/// Lima soal hari ini atau dari satu topik; "Soal lainnya" menampilkan lima berikutnya.
class PilihSoal extends StatefulWidget {
  const PilihSoal({super.key, required this.w, required this.pilih, this.topik = '', this.ganti});
  final WarnaQuran w;
  final String topik;
  final ValueChanged<String>? ganti;
  final ValueChanged<SoalFiqih> pilih;
  @override
  State<PilihSoal> createState() => _PilihSoalState();
}

/// Urutan topik di bawah kotak tanya, sama dengan web; topik baru menyusul di belakang.
List<String> get _urutTopik {
  const u = ['sholat', 'thaharah', 'adabquran', 'tafsir', 'tajwid', 'adabilmu', 'hati', 'aqidah', 'sirah', 'puasa', 'muamalah', 'nikah', 'makanan', 'zakat', 'jenazah', 'haji', 'waris', 'ushul', 'hadits', 'lughah', 'qadha', 'jinayat'];
  final ada = [for (final (_, l) in Fiqih.kelompok) ...l];
  return [...u.where(ada.contains), ...ada.where((x) => !u.contains(x))];
}

class _PilihSoalState extends State<PilihSoal> {
  late String topik = widget.topik;
  int ke = 0;

  @override
  Widget build(BuildContext context) {
    final w = widget.w, l = Fiqih.putar(Data.sekarang(), topik, ke);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      SizedBox(
        height: 46,
        child: ListView(scrollDirection: Axis.horizontal, clipBehavior: Clip.none, children: [
          for (final (id, t) in [('', 'Hari ini'), for (final x in _urutTopik) (x, Fiqih.topikDari(x)?.judul ?? x)])
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: ChoiceChip(
                key: Key('chip-$id'),
                showCheckmark: false,
                label: Text(t),
                selected: topik == id,
                onSelected: (_) {
                  setState(() {
                    topik = id;
                    ke = 0;
                  });
                  widget.ganti?.call(id);
                },
              ),
            ),
        ]),
      ),
      const SizedBox(height: 6),
      wadahFiqih(w, [for (final s in l) BarisSoal(s, w: w, ketuk: () => widget.pilih(s))]),
      if (topik.isEmpty || Fiqih.soalTopik(topik).length > 5) TextButton.icon(key: const Key('soal-lain'), onPressed: () => setState(() => ke++), icon: const Icon(Icons.repeat, size: 18), style: TextButton.styleFrom(alignment: Alignment.centerLeft, foregroundColor: w.tautan), label: const Text('Soal lainnya')),
    ]);
  }
}

// ---------- utama ----------
class LayarFiqih extends StatefulWidget {
  const LayarFiqih({super.key, this.tab});
  final int? tab;
  @override
  State<LayarFiqih> createState() => _LayarFiqihState();
}

class _LayarFiqihState extends State<LayarFiqih> {
  static int _tab = 0;
  late int tab = widget.tab ?? _tab;
  String q = '', topik = '';
  List<SoalFiqih> hasil = const [];
  Timer? _jeda;

  @override
  void initState() {
    super.initState();
    Fiqih.berubah.addListener(_segar);
  }

  void _segar() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _jeda?.cancel();
    Fiqih.berubah.removeListener(_segar);
    super.dispose();
  }

  void _ketik(String v) {
    _jeda?.cancel();
    if (v.trim().length < 3) return setState(() {
        q = v;
        hasil = const [];
      });
    _jeda = Timer(const Duration(milliseconds: 220), () {
      if (mounted) setState(() {
          q = v;
          hasil = Fiqih.cariSoal(v);
        });
    });
  }

  double _bawah(BuildContext context) => 24 + MediaQuery.paddingOf(context).bottom;

  void _tanya(String t) => buka(context, LayarTanyaKitab(awal: t));

  Widget _beranda(WarnaQuran w) {
    final n = q.trim(), kunci = normLatin(n);
    final kitab = n.length < 3 ? const <Kitab>[] : [for (final m in Maktabah.kitab) if (normLatin('${m.judul} ${m.lengkapLatin} ${Maktabah.namaPengarang(m.pengarang)}').contains(kunci)) m].take(4).toList();
    final ist = n.length < 3 ? const <MapEntry<String, (String, String)>>[] : [for (final e in Fiqih.istilah.entries) if (normLatin(e.value.$1).contains(kunci)) e].take(6).toList();
    final lalu = Fiqih.pertanyaan.firstOrNull;
    return ListView(key: const PageStorageKey('fq-beranda'), padding: EdgeInsets.fromLTRB(12, 24, 12, _bawah(context)), children: [
      Text('Apa yang ingin Anda tanyakan?', style: TextStyle(fontSize: 26, height: 1.2, letterSpacing: -.7, fontWeight: FontWeight.w800, color: w.tinta)),
      const SizedBox(height: 12),
      KotakTanya(w: w, kirim: _tanya, ketik: _ketik),
      if (n.length >= 3) ...[
        if (hasil.isNotEmpty) ...[labelFiqih('Sudah ada jawabannya', w), wadahFiqih(w, [for (final s in hasil.take(8)) BarisSoal(s, w: w, cuplik: true)])],
        if (kitab.isNotEmpty) ...[labelFiqih('Kitab', w), wadahFiqih(w, [for (final m in kitab) BarisKitab(m, w: w)])],
        if (ist.isNotEmpty) ...[labelFiqih('Istilah', w), Wrap(spacing: 8, runSpacing: 2, children: [for (final e in ist) ActionChip(label: Text(e.value.$1), onPressed: () => lihatIstilah(context, e.key))])],
        if (hasil.isEmpty && kitab.isEmpty && ist.isEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 4), child: Text('Tidak ada judul yang cocok dengan "$n". Ketuk tombol kirim agar dicarikan soal dan bagian kitab yang paling dekat.', style: TextStyle(height: 1.5, color: w.redup))),
      ] else ...[
        if (lalu != null)
          ListTile(
            contentPadding: const EdgeInsets.symmetric(horizontal: 4),
            leading: Icon(Icons.history, color: w.redup),
            title: Text(lalu.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14.5, color: w.tinta)),
            trailing: const Text('Lanjutkan', style: TextStyle(fontWeight: FontWeight.w700, color: WarnaQuran.hijau)),
            onTap: () => buka(context, const LayarTanyaKitab()),
          ),
        labelFiqih('Sudah ada jawabannya', w),
        PilihSoal(w: w, topik: topik, ganti: (id) => setState(() => topik = id), pilih: (s) => bukaSoal(context, s)),
        TautanLanjut(
          key: const Key('semua-soal'),
          w: w,
          ketuk: () => topik.isEmpty ? setState(() => _tab = tab = 1) : buka(context, LayarTopikFiqih(id: topik)),
          teks: topik.isEmpty ? 'Semua ${Fiqih.soal.length} pertanyaan' : 'Semua ${Fiqih.soalTopik(topik).length} pertanyaan ${Fiqih.topikDari(topik)?.judul ?? ''}',
        ),
        labelFiqih('Baca kitabnya', w),
        const AjakBelajar(),
        const SizedBox(height: 14),
        SizedBox(
          height: 150 + MediaQuery.textScalerOf(context).scale(52),
          child: ListView(scrollDirection: Axis.horizontal, physics: const FisikaPas(116), children: [for (final m in Maktabah.kitab) if (m.bisaDibaca) Padding(padding: const EdgeInsets.only(right: 12), child: KartuKitab(m, w: w))]),
        ),
        TautanLanjut(w: w, teks: 'Semua kitab', ketuk: () => setState(() => _tab = tab = 2)),
      ],
      Padding(padding: const EdgeInsets.only(top: 14), child: KotakIngat(w: w)),
    ]);
  }

  Widget _topik(WarnaQuran w) => ListView(key: const PageStorageKey('fq-topik'), padding: EdgeInsets.fromLTRB(12, 0, 12, _bawah(context)), children: [
        for (final (j, l) in Fiqih.kelompok) ...[
          labelFiqih(j, w),
          wadahFiqih(w, [
            for (final id in l)
              if (Fiqih.topikDari(id) case final b?)
                ListTile(
                  key: Key('topik-$id'),
                  title: Text(b.judul, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta)),
                  subtitle: Text([if (Fiqih.soalTopik(id).length case final n when n > 0) '$n pertanyaan', if (b.fasal.fold(0, (a, x) => a + x.isi.length) case final n when n > 0) '$n fasal kitab'].join(', '), style: TextStyle(fontSize: 13, color: w.redup)),
                  trailing: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 130), child: Text(b.ar, maxLines: 1, overflow: TextOverflow.ellipsis, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 23, color: w.arab))),
                  onTap: () => buka(context, LayarTopikFiqih(id: id)),
                ),
          ]),
        ],
        labelFiqih('Cara membaca jawaban', w),
        Text("Jawaban mengikuti mazhab Syafi'i, mazhab yang diajarkan di pondok.", style: TextStyle(height: 1.5, color: w.tinta)),
        const SizedBox(height: 8),
        Row(children: [const TitikMazhab(), const SizedBox(width: 10), Expanded(child: Text('Empat warna: Hanafi, Maliki, Syafi\'i, Hanbali. Bila tampil, berarti ulama berbeda pendapat.', style: TextStyle(height: 1.5, color: w.tinta)))]),
      ]);

  Widget _kitab(WarnaQuran w) => ListView(key: const PageStorageKey('fq-kitab'), padding: EdgeInsets.fromLTRB(12, 18, 12, _bawah(context)), children: [
        IsiMaktabah(w: w),
        RakBukuPdf(menu: 'fiqih', w: w, judul: 'Kitab berupa foto'),
        labelFiqih('Peran tiap kitab', w),
        for (final (j, t, c) in Fiqih.peran)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 4),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 10, height: 10, margin: const EdgeInsets.only(top: 6, right: 12), decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
              Expanded(child: Text.rich(TextSpan(children: [TextSpan(text: '$j. ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: t)]), style: TextStyle(fontSize: 14, height: 1.5, color: w.tinta))),
            ]),
          ),
      ]);

  Widget _simpan(WarnaQuran w) {
    final s = Fiqih.simpanan, r = Fiqih.riwayat, t = Fiqih.pertanyaan;
    Widget kosong(String x) => Padding(padding: const EdgeInsets.symmetric(horizontal: 4), child: Text(x, style: TextStyle(height: 1.5, color: w.redup)));
    return ListView(key: const PageStorageKey('fq-simpan'), padding: EdgeInsets.fromLTRB(12, 0, 12, _bawah(context)), children: [
      labelFiqih('Jawaban tersimpan', w),
      if (s.isEmpty) kosong('Belum ada. Ketuk ikon simpan di halaman jawaban agar mudah dibuka lagi.') else wadahFiqih(w, [
        for (final x in s)
          GeserBuang(
            key: ValueKey('buang-${x.id}'),
            buang: () {
              Fiqih.gantiSimpan(x.id);
              pesanUrung(context, 'Dihapus dari simpanan', () => Fiqih.gantiSimpan(x.id));
            },
            child: BarisSoal(x, w: w),
          ),
      ]),
      labelFiqih('Pertanyaan saya', w),
      if (t.isEmpty)
        kosong('Pertanyaan yang Anda tulis akan tersimpan di sini, hanya di HP ini.')
      else
        wadahFiqih(w, [
          for (final (x, id) in t.take(8))
            ListTile(
              leading: const TandaSoal(),
              title: Text(x, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, color: w.tinta)),
              trailing: Icon(Icons.chevron_right, color: w.redup),
              onTap: () => Fiqih.cari(id) == null ? _tanya(x) : bukaSoal(context, Fiqih.cari(id)!),
            ),
        ]),
      if (r.isNotEmpty) ...[labelFiqih('Terakhir dibaca', w), wadahFiqih(w, [for (final x in r.take(8)) BarisSoal(x, w: w)])],
    ]);
  }

  @override
  Widget build(BuildContext context) => KerangkaFiqih(
        judul: const ['Fiqih & Kitab', 'Topik', 'Kitab', 'Tersimpan'][tab],
        pemuat: () async {
          await Fiqih.muat();
          unawaited(Tanya.muat().catchError((Object e) => debugPrint('tanya: $e')));
        },
        isi: (context, w) => GeserTab(ke: tab, banyak: 4, pindah: (i) => setState(() => _tab = tab = i), child: switch (tab) { 1 => _topik(w), 2 => _kitab(w), 3 => _simpan(w), _ => _beranda(w) }),
        sub: [
          "Mazhab Syafi'i",
          if (Fiqih.siap) '${Fiqih.soal.length} pertanyaan dari ${Fiqih.kelompok.fold(0, (a, x) => a + x.$2.length)} topik' else '',
          'Maktabah pondok',
          ''
        ][tab],
        bawah: (context, w) => TabMengambang(
          w: w,
          aktif: '$tab',
          utama: 'tanya',
          isi: const [('0', 'home', 'Beranda'), ('1', 'bookopen', 'Topik'), ('tanya', 'chat', 'Tanya'), ('2', 'book', 'Kitab'), ('3', 'bookmark', 'Tersimpan')],
          pilih: (k) => k == 'tanya' ? buka<void>(context, const LayarTanyaKitab()) : setState(() => _tab = tab = int.parse(k)),
        ),
      );
}

Future<void> lihatIstilah(BuildContext context, String k) {
  final it = Fiqih.istilah[k];
  if (it == null) return Future.value();
  final l = [for (final s in Fiqih.soal) if (s.istilah.contains(k)) s].take(5).toList();
  return lembar<void>(context, it.$1, (c, set) => [
        Text(it.$2, style: const TextStyle(fontSize: 15.5, height: 1.6)),
        if (l.isNotEmpty) ...[
          const Padding(padding: EdgeInsets.only(top: 16, bottom: 4), child: Text('Dipakai di', style: TextStyle(fontWeight: FontWeight.w700))),
          for (final s in l)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(s.tanya, style: const TextStyle(fontSize: 14.5)),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                Navigator.pop(c);
                bukaSoal(context, s);
              },
            ),
        ],
      ]);
}

// ---------- satu topik ----------
class LayarTopikFiqih extends StatefulWidget {
  const LayarTopikFiqih({super.key, required this.id, this.sub = ''});
  final String id, sub;
  @override
  State<LayarTopikFiqih> createState() => _LayarTopikFiqihState();
}

class _LayarTopikFiqihState extends State<LayarTopikFiqih> {
  late String sub = widget.sub;
  String terbuka = '';
  bool semua = false;

  Widget _ruj(BuildContext context, List<RujukKitab> l, WarnaQuran w) => wadahFiqih(w, [for (final r in l) BarisRujuk(r, w: w)]);

  @override
  Widget build(BuildContext context) => KerangkaFiqih(
        judul: Fiqih.topikDari(widget.id)?.judul ?? 'Topik',
        isi: (context, w) {
          final b = Fiqih.topikDari(widget.id);
          if (b == null) return const Center(child: Keadaan('Topik tidak ditemukan.'));
          final ms = Fiqih.soalTopik(b.id), subs = {for (final s in ms) s.sub}.toList(), tampil = subs.contains(sub) ? [sub] : subs, urut = [for (final (_, l) in Fiqih.kelompok) ...l], i = urut.indexOf(b.id);
          final butir = <Widget Function()>[
            () => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(children: [
                    Text(b.ar, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 28, height: 1.6, color: w.sorot)),
                    if (b.ket.isNotEmpty) Text(b.ket, textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup)),
                  ]),
                ),
            if (subs.length > 1)
              () => SizedBox(
                    height: 46,
                    child: ListView(scrollDirection: Axis.horizontal, children: [
                      for (final x in ['', ...subs]) Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(showCheckmark: false, label: Text(x.isEmpty ? 'Semua (${ms.length})' : x), selected: (subs.contains(sub) ? sub : '') == x, onSelected: (_) => setState(() => sub = x))),
                    ]),
                  ),
          ];
          for (final x in tampil) {
            if (tampil.length > 1) butir.add(() => labelFiqih(x.isEmpty ? 'Lainnya' : x, w));
            for (final s in ms) {
              if (s.sub == x) butir.add(() => Padding(padding: const EdgeInsets.only(bottom: 8), child: Material(color: w.isi, borderRadius: BorderRadius.circular(16), clipBehavior: Clip.antiAlias, child: BarisSoal(s, w: w, cuplik: true))));
            }
          }
          if (b.fasal.isNotEmpty) {
            butir.add(() => labelFiqih('Fasal di kitab', w, sub: 'Arab berharakat dan terjemah'));
            for (final (no, f) in b.fasal.indexed) {
              final k = '${f.k}$no', on = terbuka == k, l = semua ? f.isi : f.isi.take(8).toList();
              butir.add(() => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Material(
                      color: w.isi,
                      borderRadius: BorderRadius.circular(16),
                      clipBehavior: Clip.antiAlias,
                      child: Column(children: [
                        ListTile(
                          key: Key('fasal-$k'),
                          leading: SampulKitab(Maktabah.cari(f.k)!, lebar: 34),
                          title: Text(f.nama, style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)),
                          subtitle: Text('${f.isi.length} fasal', style: TextStyle(color: w.redup)),
                          trailing: Icon(on ? Icons.expand_less : Icons.expand_more, color: w.redup),
                          onTap: () => setState(() {
                            terbuka = on ? '' : k;
                            semua = false;
                          }),
                        ),
                        if (on) ...[
                          for (final (n, j) in l) ListTile(dense: true, title: Text(j, style: TextStyle(fontSize: 14.5, color: w.tinta)), trailing: Icon(Icons.chevron_right, size: 20, color: w.redup), onTap: () => bukaKitab(context, f.k, n: n, terbuka: [n])),
                          if (l.length < f.isi.length) TextButton(onPressed: () => setState(() => semua = true), child: Text('Tampilkan semua ${f.isi.length} fasal')),
                        ],
                      ]),
                    ),
                  ));
            }
          }
          if (b.teks.isNotEmpty) {
            butir
              ..add(() => labelFiqih('Kitab besar', w, sub: 'Teks Arab lengkap'))
              ..add(() => wadahFiqih(w, [for (final x in b.teks) BarisKitab(Maktabah.cari(x.k)!, w: w, sub: x.judul, ketuk: () => bukaKitab(context, x.k, n: x.n))]));
          }
          if (b.baca.isNotEmpty) {
            butir
              ..add(() => labelFiqih('Baca di e-book', w))
              ..add(() => _ruj(context, b.baca, w));
          }
          if (b.banding.isNotEmpty) {
            butir
              ..add(() => labelFiqih('Perbandingan mazhab', w))
              ..add(() => _ruj(context, b.banding, w));
          }
          if (b.pokok.isNotEmpty) {
            butir.add(() => labelFiqih('Pokok bahasan di kitab', w));
            for (final (t, l) in b.pokok) {
              butir.add(() => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 5, horizontal: 4),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(t, style: TextStyle(fontSize: 14.5, height: 1.4, fontWeight: FontWeight.w600, color: w.tinta)),
                      Wrap(spacing: 8, children: [for (final r in l) ActionChip(label: Text(r.judul), onPressed: () => bukaKitab(context, r.k, n: r.n, terbuka: [r.n], kutip: Kutipan(tepat: r.tepat)))]),
                    ]),
                  ));
            }
          }
          butir.add(() => Padding(
                padding: const EdgeInsets.only(top: 18),
                child: Row(children: [
                  for (final (j, ikon) in [(i - 1, Icons.chevron_left), (i + 1, Icons.chevron_right)])
                    Expanded(
                      child: j < 0 || j >= urut.length
                          ? const SizedBox.shrink()
                          : TextButton(onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarTopikFiqih(id: urut[j]))), child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [if (j < i) Icon(ikon), Flexible(child: Text(Fiqih.topikDari(urut[j])!.judul, textAlign: TextAlign.center)), if (j > i) Icon(ikon)])),
                    ),
                ]),
              ));
          return ListView.builder(padding: EdgeInsets.fromLTRB(14, 0, 14, 28 + MediaQuery.paddingOf(context).bottom), itemCount: butir.length, itemBuilder: (_, x) => butir[x]());
        },
      );
}

class BarisRujuk extends StatelessWidget {
  const BarisRujuk(this.r, {super.key, required this.w});
  final RujukKitab r;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) => ListTile(
        leading: Icon(Icons.menu_book_outlined, color: w.sorot),
        title: Text(r.judul, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
        subtitle: Text(r.bagian.isEmpty ? 'Buka bab ini' : r.bagian, style: TextStyle(fontSize: 13, color: w.redup)),
        trailing: Icon(Icons.chevron_right, color: w.redup),
        onTap: () => bukaKitab(context, r.k, n: r.n, terbuka: [r.n], kutip: Kutipan(tepat: r.tepat)),
      );
}

// ---------- jawaban ----------
/// Teks jawaban: **tebal** dan tanda rujukan [S1] dibuang tandanya.
TextSpan teksJawab(String t) {
  final x = t.replaceAll(RegExp(r'\s*\[S\d+\]'), ''), l = <TextSpan>[];
  var i = 0;
  for (final m in RegExp(r'\*\*(.+?)\*\*').allMatches(x)) {
    if (m.start > i) l.add(TextSpan(text: x.substring(i, m.start)));
    l.add(TextSpan(text: m[1], style: const TextStyle(fontWeight: FontWeight.w700)));
    i = m.end;
  }
  if (i < x.length) l.add(TextSpan(text: x.substring(i)));
  return TextSpan(children: l);
}

const _nadaVonis = {'ya': Color(0xFF1F7A5C), 'tidak': Color(0xFFB3402E), 'awas': Color(0xFF9A6A12)};

class IsiJawaban extends StatelessWidget {
  const IsiJawaban({super.key, required this.s, required this.j, required this.w, this.bagian = ''});
  final String bagian; // 'inti' = kesimpulan saja, 'isi' = penjelasannya saja, kosong = semua
  final SoalFiqih s;
  final JawabanFiqih j;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) {
    final gaya = TextStyle(fontSize: 15.5, height: 1.6, color: w.tinta), v = s.vonis, nada = v == null ? WarnaQuran.hijau : _nadaVonis[v.$1] ?? WarnaQuran.hijau, terang = w.gelap ? Color.lerp(nada, Colors.white, .45)! : nada;
    final kitab = {for (final d in j.dasar) d.kitab};
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (j.inti.isNotEmpty && bagian != 'isi')
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: nada.withValues(alpha: w.gelap ? .22 : .1), borderRadius: BorderRadius.circular(18)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Wrap(spacing: 10, crossAxisAlignment: WrapCrossAlignment.center, children: [
              Text('Kesimpulan', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: terang)),
              if (v != null) Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2), decoration: BoxDecoration(color: nada, borderRadius: BorderRadius.circular(8)), child: Text(v.$2, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.white))),
            ]),
            const SizedBox(height: 8),
            Text.rich(teksJawab(j.inti), style: gaya.copyWith(fontSize: 16.5, fontWeight: FontWeight.w600)),
            if (kitab.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Dasarnya dari ${kitab.join(', ')}', style: TextStyle(fontSize: 13, height: 1.4, color: w.redup))),
          ]),
        ),
      for (final b in j.bagian)
        if (bagian != 'inti' && b.jenis != 'mazhab' && b.jenis != 'indo') ...[
          if (b.judul.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 18, bottom: 6), child: Text(b.judul, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: w.sorot))) else const SizedBox(height: 14),
          for (final x in b.isi)
            Padding(
              padding: EdgeInsets.only(bottom: 7, left: x.anak ? 22 : 0),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (x.no > 0)
                  Container(width: 24, height: 24, margin: const EdgeInsets.only(right: 10, top: 1), alignment: Alignment.center, decoration: BoxDecoration(color: w.isi, shape: BoxShape.circle), child: Text('${x.no}', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: w.tinta)))
                else if (x.btr || x.k.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(right: 10, top: 3),
                    child: b.jenis == 'ya' ? const Icon(Icons.check, size: 18, color: Color(0xFF2E9B6E)) : b.jenis == 'bukan' ? const Icon(Icons.close, size: 18, color: Color(0xFFD0563F)) : Padding(padding: const EdgeInsets.fromLTRB(5, 6, 5, 0), child: Container(width: 6, height: 6, decoration: const BoxDecoration(color: WarnaQuran.emas, shape: BoxShape.circle))),
                  ),
                Expanded(child: Text.rich(TextSpan(children: [if (x.k.isNotEmpty) TextSpan(text: '${polosJawab(x.k)}: ', style: const TextStyle(fontWeight: FontWeight.w700)), teksJawab(x.t)]), style: gaya)),
              ]),
            ),
        ],
    ]);
  }
}

/// Jawaban ringkas di Tanya Kitab: Penjelasan dan Dalil dalam dua tab.
class JawabanBertab extends StatefulWidget {
  const JawabanBertab({super.key, required this.s, required this.j, required this.w});
  final SoalFiqih s;
  final JawabanFiqih j;
  final WarnaQuran w;
  @override
  State<JawabanBertab> createState() => _JawabanBertabState();
}

class _JawabanBertabState extends State<JawabanBertab> {
  bool dalil = false;

  @override
  Widget build(BuildContext context) {
    final j = widget.j, w = widget.w, l = [...j.dasar, ...j.luas], isi = j.bagian.any((b) => b.jenis != 'mazhab' && b.jenis != 'indo'), dua = isi && l.isNotEmpty && j.inti.isNotEmpty;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (!dua) IsiJawaban(s: widget.s, j: j, w: w) else ...[
        IsiJawaban(s: widget.s, j: j, w: w, bagian: 'inti'),
        const SizedBox(height: 12),
        Row(children: [
          for (final (v, t) in [(false, 'Penjelasan'), (true, 'Dalil (${l.length})')])
            Expanded(
              child: Semantics(
                selected: dalil == v,
                child: InkWell(
                  key: Key('tab-$v'),
                  onTap: () => setState(() => dalil = v),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 46),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(width: dalil == v ? 3 : 1, color: dalil == v ? WarnaQuran.hijau : w.garis))),
                    child: Text(t, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: dalil == v ? w.sorot : w.redup)),
                  ),
                ),
              ),
            ),
        ]),
        if (!dalil) IsiJawaban(s: widget.s, j: j, w: w, bagian: 'isi'),
      ],
      if (!dua || dalil) ...[const SizedBox(height: 14), for (final d in l) KartuDalil(d, w: w)] else const SizedBox(height: 10),
    ]);
  }
}

/// Dari mana jawaban di Tanya Kitab, dan tempat menilainya. Penilaian masuk ke Umpan Balik yang dibaca pimpinan (src/s_tanya.js).
class AsalJawaban extends StatefulWidget {
  const AsalJawaban({super.key, required this.tanya, required this.s, required this.j, required this.w});
  final String tanya;
  final SoalFiqih s;
  final JawabanFiqih j;
  final WarnaQuran w;
  @override
  State<AsalJawaban> createState() => _AsalJawabanState();
}

class _AsalJawabanState extends State<AsalJawaban> {
  String nilai = '';

  Future<void> _nilai(String v) async {
    var alasan = '', catatan = '';
    if (v == 'turun') {
      final ya = await lembar<bool>(context, 'Apa yang kurang dari jawaban ini?', (c, set) => [
            PilihPil<String>(isi: [for (final a in alasanTurun) (a, a)], nilai: alasan, pilih: (x) => set(() => alasan = alasan == x ? '' : x)),
            IsianTeks(label: 'Jawaban yang benar (boleh kosong)', nilai: catatan, ubah: (x) => catatan = x, baris: 3, maks: 1000),
            TombolUtama(key: const Key('kirim-umpan'), teks: 'Kirim ke tim pengelola', ikon: Icons.send_outlined, ketuk: () async => Navigator.pop(c, true)),
          ]);
      if (ya != true || !mounted) return;
    }
    final a = Data.aktif!, isi = pesanJawab(widget.s, widget.j);
    String potong(String t, int n) => t.length > n ? t.substring(0, n) : t;
    try {
      await Data.tulisLangsung('umpanAI', idBaru('u'), {
        'nilai': v, 'tanya': potong('[Tanya Kitab] ${widget.tanya}', 1500), 'jawab': potong(isi, 4000), 'alasan': alasan, 'catatan': potong(catatan, 1000), //
        'oleh': a.wali ? 'w:${a.id.replaceFirst('w_', '')}' : a.id, 'peran': a.wali ? 'wali' : 'staf', 'ts': Data.sekarang().millisecondsSinceEpoch, 'selesai': v == 'naik',
      });
      if (!mounted) return;
      setState(() => nilai = v);
      pesan(context, v == 'naik' ? 'Terima kasih atas masukannya' : 'Terima kasih, masukan dikirim ke pengelola');
    } catch (e) {
      debugPrint('umpan: $e');
      if (mounted) pesan(context, 'Masukan belum terkirim. Periksa internet lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final w = widget.w, j = widget.j, l = [...j.dasar, ...j.luas], n = l.length + (j.kutip == null ? 0 : 1), sumber = {for (final d in l) d.kitab, if (j.kutip case final k?) k.ruj.firstOrNull?.judul ?? 'Teks kitab'}.length;
    Widget butir(String judul, String isi) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text.rich(TextSpan(children: [TextSpan(text: '$judul\n', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: isi)]), style: TextStyle(fontSize: 13.5, height: 1.5, color: w.tinta)),
        );
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (n > 0)
          wadahFiqih(w, [
            ExpansionTile(
              key: const Key('asal-jawaban'),
              shape: const Border(),
              leading: Icon(Icons.check_circle_outline, color: w.sorot),
              title: Text('Dari mana jawaban ini?', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
              subtitle: Text('$n rujukan dari $sumber sumber', style: TextStyle(fontSize: 13, color: w.redup)),
              childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 6),
              expandedCrossAxisAlignment: CrossAxisAlignment.start,
              children: [
                butir('Penyusun', 'Diambil dari bank tanya jawab di aplikasi, disusun dengan bantuan AI.'),
                butir('Teks Arab dalil', 'Diambil langsung dari teks di aplikasi, bukan ditulis AI.'),
                butir('Terjemah', 'Disusun dengan bantuan AI, cocokkan dengan teks Arabnya.'),
                butir('Batasnya', pengingatFatwa),
              ],
            ),
          ]),
        if (Data.aktif != null)
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            Expanded(child: Text(nilai.isEmpty ? 'Apakah jawabannya tepat?' : 'Terima kasih atas masukannya', style: TextStyle(fontSize: 13, color: w.redup))),
            IconButton(key: const Key('nilai-naik'), tooltip: 'Jawaban membantu', onPressed: nilai.isEmpty ? () => _nilai('naik') : null, icon: Icon(nilai == 'naik' ? Icons.thumb_up : Icons.thumb_up_outlined, size: 20)),
            IconButton(key: const Key('nilai-turun'), tooltip: 'Jawaban kurang tepat', onPressed: nilai.isEmpty ? () => _nilai('turun') : null, icon: Icon(nilai == 'turun' ? Icons.thumb_down : Icons.thumb_down_outlined, size: 20)),
          ]),
      ]),
    );
  }
}

class KartuDalil extends StatelessWidget {
  const KartuDalil(this.d, {super.key, required this.w});
  final DalilKitab d;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(18)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            if (Maktabah.cari(d.k) case final m?) ...[SampulKitab(m, lebar: 38), const SizedBox(width: 12)],
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(d.kitab, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: w.tinta)), Text(d.judul, style: TextStyle(fontSize: 13, height: 1.35, color: w.redup))])),
          ]),
          if (d.ar.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(d.ar, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 21.0 * AturKitab.ukuran / 100, height: 1.95, color: w.tinta))),
          if (d.tr.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(d.tr, style: TextStyle(fontSize: 14.5, height: 1.6, color: w.tinta))),
          if (d.sumber.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(d.sumber, style: TextStyle(fontSize: 12.5, height: 1.4, color: w.redup))),
          Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () => bukaKitab(context, d.k, n: d.n, blok: d.b, terbuka: [d.n], kutip: Kutipan(ar: d.ar, tr: d.tr)), child: Text('Baca di ${d.kitab}'))),
        ]),
      );
}

/// Jawaban menjadi pesan WhatsApp, lengkap dengan teks Arab dan artinya (src/susun_jawab.js teksWa).
String pesanJawab(SoalFiqih s, JawabanFiqih j) {
  const garis = '━━━━━━━━━━━━';
  String arti(String t) {
    final x = t.replaceAll(RegExp(r'\s*\n+\s*'), ' ').trim();
    return x.length > 600 ? '${x.substring(0, 600).replaceFirst(RegExp(r'\s+\S*$'), '')} …' : x;
  }

  var muat = 3500;
  final dalil = <String>[];
  for (final (i, d) in [...j.dasar, ...j.luas, if (j.kutip case final k?) (kitab: k.ruj.firstOrNull?.judul ?? 'Teks kitab', judul: k.ruj.firstOrNull?.bagian ?? '', k: '', n: 0, b: 0, ar: k.ar, tr: k.tr, sumber: '')].indexed) {
    final kepala = '*${i + 1}. ${d.kitab}${d.judul.isEmpty ? '' : ', ${d.judul}'}*';
    if (d.ar.isNotEmpty && (muat >= d.ar.length || muat == 3500)) {
      muat -= d.ar.length;
      dalil.add([kepala, d.ar.trim(), if (d.tr.isNotEmpty) '_${arti(d.tr).replaceAll('_', ' ')}_'].join('\n'));
    } else {
      dalil.add(kepala);
    }
  }
  return [
    '*TANYA KITAB* · MuawanahQu',
    garis,
    '*${s.tanya}*',
    if (j.inti.isNotEmpty) '*Kesimpulan*\n> ${polosJawab(j.inti)}',
    for (final b in j.bagian) '${b.judul.isEmpty ? '' : '▌*${b.judul}*\n'}${b.isi.map((x) => '${x.no > 0 ? '${x.no}. ' : x.btr || x.k.isNotEmpty ? '• ' : ''}${x.k.isEmpty ? '' : '*${polosJawab(x.k)}:* '}${polosJawab(x.t)}').join('\n')}',
    if (dalil.isNotEmpty) '$garis\n*Dalil dari kitab*',
    ...dalil,
    garis,
    '_${dalil.isEmpty ? pengingatTanpaKitab : pengingatFatwa}_\nlogin.muawanahqu.com',
  ].join('\n\n');
}

/// Jawaban sebagai bahan PDF: teks ringan yang sama dengan web (src/susun_jawab.js) dan dalilnya.
Map<String, Object?> dataPdfJawab(SoalFiqih s, JawabanFiqih j) => {
      'tanya': s.tanya,
      'topik': Fiqih.topikDari(s.bab)?.judul ?? '',
      't': [
        if (j.inti.isNotEmpty) '**${j.inti.replaceAll('**', '')}**',
        for (final b in j.bagian)
          [
            if (b.judul.isNotEmpty) '**${b.judul}**',
            for (final x in b.isi) '${x.anak ? '  ' : ''}${x.no > 0 ? '${x.no}. ' : x.btr || x.k.isNotEmpty ? '- ' : ''}${x.k.isEmpty ? '' : '${x.k}: '}${x.t}',
          ].join('\n'),
      ].join('\n\n'),
      'sumber': [
        for (final d in [...j.dasar, ...j.luas]) {'sb': d.kitab, 'jd': d.judul, 'ar': d.ar, 'tr': d.tr, 'sumber': d.sumber},
        if (j.kutip case final k?) {'sb': k.ruj.firstOrNull?.judul ?? 'Teks kitab', 'jd': k.ruj.firstOrNull?.bagian ?? '', 'ar': k.ar, 'tr': k.tr},
        for (final r in j.rujukan)
          if (j.kutip == null || !j.kutip!.ruj.any((k) => k.judul == r.judul && k.bagian == r.bagian)) {'sb': r.judul, 'jd': r.bagian},
      ],
    };

class LayarSoalFiqih extends StatefulWidget {
  const LayarSoalFiqih({super.key, required this.id});
  final String id;
  @override
  State<LayarSoalFiqih> createState() => _LayarSoalFiqihState();
}

class _LayarSoalFiqihState extends State<LayarSoalFiqih> {
  JawabanFiqih? j;

  Future<void> _muat() async {
    await Fiqih.muat();
    unawaited(Tanya.muat().catchError((Object e) => debugPrint('tanya: $e')));
    final s = Fiqih.cari(widget.id);
    if (s == null) return;
    j = await Fiqih.jawaban(s);
    Fiqih.catat(s.id);
    if (!Fiqih.sudahPaham) WidgetsBinding.instance.addPostFrameCallback((_) => _wajibPaham());
  }

  /// Wajib dibaca sekali per akun di HP ini sebelum membaca jawaban agama.
  Future<void> _wajibPaham() async {
    if (!mounted || Fiqih.sudahPaham) return;
    final ya = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (c) => AlertDialog(
        title: const Text('Sebelum membaca jawaban'),
        content: const SingleChildScrollView(child: Text(pengingatFatwa, style: TextStyle(height: 1.55))),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Kembali')),
          FilledButton(key: const Key('paham'), onPressed: () => Navigator.pop(c, true), child: const Text('Saya sudah baca dan paham')),
        ],
      ),
    );
    if (ya == true) {
      await Fiqih.paham();
    } else if (mounted) {
      await Navigator.of(context).maybePop();
    }
  }

  Widget _tombol(IconData i, String t, VoidCallback f) => Expanded(child: TextButton.icon(onPressed: f, icon: Icon(i, size: 19), label: Text(t, maxLines: 1, overflow: TextOverflow.ellipsis)));

  @override
  Widget build(BuildContext context) => KerangkaFiqih(
        judul: Fiqih.topikDari(Fiqih.cari(widget.id)?.bab ?? '')?.judul ?? 'Tanya jawab',
        pemuat: _muat,
        sudah: () => false,
        aksi: [
          ListenableBuilder(
            listenable: Fiqih.berubah,
            builder: (context, _) {
              final on = Fiqih.tersimpan(widget.id);
              return IconButton(
                key: const Key('simpan-soal'),
                tooltip: on ? 'Hapus dari simpanan' : 'Simpan jawaban',
                onPressed: () => pesan(context, Fiqih.gantiSimpan(widget.id) ? 'Disimpan di HP' : 'Dihapus dari simpanan'),
                icon: Icon(on ? Icons.bookmark : Icons.bookmark_outline),
              );
            },
          ),
        ],
        isi: (context, w) {
          final s = Fiqih.cari(widget.id), j = this.j;
          if (s == null || j == null) return const Center(child: Keadaan('Soal tidak ditemukan.'));
          final tanpaDalil = j.dasar.isEmpty && j.kutip == null && j.rujukan.isEmpty, ingat = tanpaDalil ? pengingatTanpaKitab : pengingatFatwa, tajwid = s.bab == 'tajwid';
          return ListView(padding: EdgeInsets.fromLTRB(16, 8, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Padding(padding: EdgeInsets.only(top: 2), child: TandaSoal()),
              const SizedBox(width: 12),
              Expanded(child: Text(s.tanya, key: const Key('judul-soal'), style: TextStyle(fontSize: 20, height: 1.35, fontWeight: FontWeight.w700, color: w.tinta))),
            ]),
            Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Text('Bukan fatwa, catatannya di bawah.', style: TextStyle(fontSize: 13, color: w.redup))),
            IsiJawaban(s: s, j: j, w: w),
            const SizedBox(height: 8),
            Row(children: [
              _tombol(Icons.share_outlined, 'Bagikan', () => SharePlus.instance.share(ShareParams(text: pesanJawab(s, j)))),
              _tombol(Icons.picture_as_pdf_outlined, 'PDF', () => bukaCetak(context, 'Jawaban jadi PDF', Cetakan.jawab(dataPdfJawab(s, j)), sub: 'Teks Arab dan dalil ikut')),
              _tombol(Icons.copy_outlined, 'Salin', () async {
                await Clipboard.setData(ClipboardData(text: pesanJawab(s, j).replaceAllMapped(RegExp(r'^_([^\n]*)_$', multiLine: true), (m) => m[1]!).replaceAll(RegExp('^> ', multiLine: true), '').replaceAllMapped(RegExp(r'\*([^*\n]+)\*'), (m) => m[1]!)));
                if (context.mounted) pesan(context, 'Jawaban disalin beserta teks Arabnya');
              }),
            ]),
            Container(
              margin: const EdgeInsets.only(top: 6),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: WarnaQuran.emas.withValues(alpha: .14), borderRadius: BorderRadius.circular(16)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Untuk diketahui', style: TextStyle(fontWeight: FontWeight.w700, color: w.sorot)),
                const SizedBox(height: 4),
                Text(ingat, style: TextStyle(fontSize: 13.5, height: 1.55, color: w.tinta)),
                TextButton(
                  style: TextButton.styleFrom(padding: EdgeInsets.zero),
                  onPressed: () => SharePlus.instance.share(ShareParams(text: "Assalamu'alaikum. Mohon dicek, apakah jawaban dari aplikasi ini sudah benar?\n\n${pesanJawab(s, j)}")),
                  child: const Text('Kirim untuk dicek'),
                ),
              ]),
            ),
            if (j.dasar.isNotEmpty) ...[labelFiqih('Dasarnya di kitab', w), for (final d in j.dasar) KartuDalil(d, w: w)],
            if (j.luas.isNotEmpty) ...[labelFiqih('Penjelasan di kitab lain', w), for (final d in j.luas) KartuDalil(d, w: w)],
            if (j.kutip case final k?) ...[
              labelFiqih('Teks di kitab', w),
              Text(k.ar, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 22.0 * AturKitab.ukuran / 100, height: 1.95, color: w.tinta)),
              const SizedBox(height: 8),
              Text('Artinya: ${k.tr}', style: TextStyle(fontSize: 14.5, height: 1.6, color: w.tinta)),
              if (k.ruj.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: wadahFiqih(w, [for (final r in k.ruj) BarisRujuk(r, w: w)])),
            ],
            if (j.rujukan.isNotEmpty) ...[labelFiqih("Rujukan mazhab Syafi'i", w), wadahFiqih(w, [for (final r in j.rujukan) BarisRujuk(r, w: w)])],
            if (j.mazhab.isNotEmpty || j.vonis.length > 1) ...[
              labelFiqih('Perbandingan 4 mazhab', w, sub: s.beda ? 'Ulama berbeda pendapat dalam masalah ini' : ''),
              for (final (k, nama, c) in Fiqih.mazhab)
                if ((j.mazhab[k] ?? j.vonis[k]) case final t?)
                  Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(16)),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
                        Container(width: 10, height: 10, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
                        Text(nama, style: TextStyle(fontWeight: FontWeight.w700, color: w.tinta)),
                        if (j.mazhab[k] != null && j.vonis[k] != null) Text(j.vonis[k]!, style: TextStyle(fontWeight: FontWeight.w600, color: w.sorot)),
                      ]),
                      const SizedBox(height: 5),
                      Text(t, style: TextStyle(fontSize: 14.5, height: 1.55, color: w.tinta)),
                    ]),
                  ),
              if (j.banding.isNotEmpty) wadahFiqih(w, [for (final r in j.banding) BarisRujuk(r, w: w)]),
            ],
            if (j.indo.isNotEmpty) ...[
              labelFiqih(tajwid ? 'Menurut buku Kemenag' : 'Praktik di Indonesia', w),
              wadahFiqih(w, [
                for (final (o, t, u) in j.indo)
                  ListTile(
                    title: Text(o, style: TextStyle(fontWeight: FontWeight.w700, color: w.tinta)),
                    subtitle: Text(t, style: TextStyle(fontSize: 14, height: 1.5, color: w.tinta)),
                    trailing: u.isEmpty ? null : Icon(Icons.open_in_new, size: 18, color: w.redup),
                    onTap: u.isEmpty ? null : () => bukaTautan(context, u),
                  ),
              ]),
            ],
            Terkait(id: s.id, kategori: tajwid ? 'tajwid' : 'fiqih'),
            labelFiqih('Pertanyaan terkait', w),
            wadahFiqih(w, [for (final x in Fiqih.terkait(j)) BarisSoal(x, w: w, ganti: true)]),
            const SizedBox(height: 14),
            OutlinedButton.icon(key: const Key('tanya-lanjut'), onPressed: () => buka(context, const LayarTanyaKitab()), icon: const Icon(Icons.chat_bubble_outline, size: 20), label: const Text('Tanyakan hal lain')),
          ]);
        },
      );
}

// ---------- tanya kitab ----------
/// Pertanyaan bebas dicocokkan dengan bank soal. Yang jelas cocok langsung dijawab, yang belum pasti ditawarkan pilihannya.
class LayarTanyaKitab extends StatefulWidget {
  const LayarTanyaKitab({super.key, this.awal});
  final String? awal;
  @override
  State<LayarTanyaKitab> createState() => _LayarTanyaKitabState();
}

typedef _Giliran = ({String tanya, SoalFiqih? soal, JawabanFiqih? jawab, List<SoalFiqih> pilihan, bool kira, List<({Kitab m, HalamanKitab h, String tr})> kutip});

class _LayarTanyaKitabState extends State<LayarTanyaKitab> {
  final giliran = <_Giliran>[];
  ({String tanya, List<String> kata, List<DalilKitab> dapat})? cari; // sedang dicari: kitabnya terbuka di layar
  bool get sibuk => cari != null;
  _Giliran? segar; // jawaban yang baru jadi, bagiannya muncul berurutan
  final gulir = ScrollController(), akhir = GlobalKey(), kiniCari = GlobalKey();

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    await Fiqih.muat();
    await Tanya.muat();
    if (widget.awal case final t? when giliran.isEmpty && cari == null) WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? _jawab(t) : null);
  }

  /// Kalimat di kitab yang sudah tersimpan di HP, bila bank soal belum membahasnya.
  Future<List<({Kitab m, HalamanKitab h, String tr})>> _diKitab(String t) async {
    final kata = [for (final x in Tanya.makna(Tanya.perbaiki(t).kata)) if (!x.r) normLatin(x.a)].where((x) => x.length > 3).toList(), l = <({Kitab m, HalamanKitab h, String tr})>[];
    if (kata.isEmpty) return l;
    final ada = await Maktabah.tersimpan();
    for (final m in Maktabah.kitab) {
      if (!ada.contains(m.k) || m.src == 'teks') continue;
      final hal = await Maktabah.buka(m.k);
      for (final (i, t) in await Maktabah.cariTerjemah(hal, kata, maks: 5 - l.length)) {
        l.add((m: m, h: hal[i], tr: t.length > 320 ? '${t.substring(0, 320)}…' : t));
      }
      if (l.length >= 5) return l;
    }
    return l;
  }

  /// Pertanyaan yang pernah ditulis di HP ini: ketuk untuk membuka lagi, silang untuk menghapus.
  Future<void> _riwayat() async {
    final x = await lembar<(String, String)>(context, 'Pertanyaan saya', (c, segar) => [
          if (Fiqih.pertanyaan.isEmpty)
            const Keadaan('Pertanyaan Anda akan tersimpan di sini, hanya di HP ini.', ikon: Icons.history)
          else ...[
            for (final p in Fiqih.pertanyaan)
              BarisDaftar(
                key: Key('riwayat-${p.$1}'),
                polos: true,
                panah: false,
                judul: p.$1,
                kanan: IconButton(tooltip: 'Hapus: ${p.$1}', icon: const Icon(Icons.close, size: 18, color: Warna.redup), onPressed: () => segar(() => Fiqih.hapusPertanyaan(p.$1))),
                ketuk: () => Navigator.pop(c, p),
              ),
            TextButton(key: const Key('riwayat-hapus-semua'), onPressed: () async { if (await tanya(c, 'Hapus semua pertanyaan?', 'Daftar pertanyaan dihapus dari HP ini.', 'Hapus')) segar(() => Fiqih.hapusPertanyaan()); }, child: const Text('Hapus semua')),
          ],
        ]);
    if (x != null && mounted) await _jawab(x.$1, baru: Fiqih.cari(x.$2));
    if (mounted) setState(() {});
  }

  Future<void> _suara() async {
    final h = await tanyaSuara(context);
    if (h != null && h.$1.isNotEmpty && mounted) await _jawab(h.$1);
  }

  /// [pilih] = soal yang dipilih dari tawaran, menggantikan giliran terakhir; [baru] = soal yang ditanyakan sebagai giliran baru.
  Future<void> _jawab(String t, {SoalFiqih? pilih, SoalFiqih? baru}) async {
    if (sibuk) return;
    final mulai = Stopwatch()..start(), tenang = MediaQuery.disableAnimationsOf(context);
    setState(() => cari = (tanya: t, kata: Tanya.kataDicari(t), dapat: const []));
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (kiniCari.currentContext case final c? when giliran.isNotEmpty) Scrollable.ensureVisible(c, duration: gerak(c, 280), curve: Curves.easeOut);
    });
    _Giliran? jadi;
    try {
      await WidgetsBinding.instance.endOfFrame; // pertanyaan dan kitabnya tampil dulu, baru mencari
      final tentu = pilih ?? baru, l = tentu != null ? const <CocokSoal>[] : Tanya.cari(t, maks: 6), pasti = tentu ?? (l.isNotEmpty && (Tanya.tegas(l.first) || Tanya.tepat(l) || Tanya.kira(l)) ? Fiqih.cari(l.first.id) : null);
      final pilihan = pasti != null ? const <SoalFiqih>[] : [for (final x in l) if (Tanya.dekat(x)) if (Fiqih.cari(x.id) case final s?) s];
      final jw = pasti == null ? null : await Fiqih.jawaban(pasti);
      final kutip = pasti == null && pilihan.isEmpty ? await _diKitab(t) : const <({Kitab m, HalamanKitab h, String tr})>[];
      if (!mounted) return;
      if (jw != null) setState(() => cari = (tanya: t, kata: cari!.kata, dapat: [...jw.dasar, ...jw.luas]));
      // sama dengan web: kitab yang menjadi jawabannya terbuka sebentar sebelum jawabannya tampil
      final sisa = (pilihan.isNotEmpty ? JejakKitab.lamaPilihan : JejakKitab.lama) - mulai.elapsed;
      if (!tenang && !sisa.isNegative) await Future<void>.delayed(sisa);
      if (pilih != null && giliran.isNotEmpty) giliran.removeLast();
      giliran.add(jadi = (tanya: t, soal: pasti, jawab: jw, pilihan: pilihan, kira: pasti != null && tentu == null && !Tanya.tegas(l.first), kutip: kutip));
      Fiqih.catatPertanyaan(t, pasti?.id ?? '');
    } finally {
      cari = null;
      segar = jadi;
      if (mounted) setState(() {});
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!gulir.hasClients || giliran.length < 2) return;
        // pertanyaan baru naik ke atas layar, jadi jawabannya terbaca dari awal
        gulir.jumpTo(gulir.position.maxScrollExtent);
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (akhir.currentContext case final c?) Scrollable.ensureVisible(c);
        });
      });
    }
  }

  Widget _pertanyaan(String t) => Align(
        alignment: Alignment.centerRight,
        child: Container(
          margin: const EdgeInsets.only(left: 40, top: 12, bottom: 12),
          padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
          decoration: const BoxDecoration(color: WarnaQuran.hijau, borderRadius: BorderRadius.only(topLeft: Radius.circular(18), topRight: Radius.circular(18), bottomLeft: Radius.circular(18), bottomRight: Radius.circular(5))),
          child: Text(t, style: const TextStyle(fontSize: 15.5, height: 1.45, color: Colors.white)),
        ),
      );

  List<Widget> _isiGiliran(_Giliran g, WarnaQuran w) => [
        if (g.soal case final s?) ...[
          if (g.kira) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text('Dipahami sebagai: ${s.tanya}', style: TextStyle(fontSize: 13.5, height: 1.45, color: w.redup))),
          JawabanBertab(key: ValueKey('jawab-${giliran.indexOf(g)}'), s: s, j: g.jawab!, w: w),
          OutlinedButton(key: const Key('jawaban-lengkap'), onPressed: () => bukaSoal(context, s), child: const Text('Buka jawaban lengkap')),
          AsalJawaban(key: ValueKey('asal-${giliran.indexOf(g)}'), tanya: g.tanya, s: s, j: g.jawab!, w: w),
          if (identical(g, giliran.last)) ...[
            labelFiqih(g.kira ? 'Atau yang ini?' : 'Lanjut bertanya', w),
            wadahFiqih(w, [for (final x in Fiqih.terkait(g.jawab!, 3)) BarisSoal(x, w: w, ketuk: () => _jawab(x.tanya, baru: x))]),
            labelFiqih('Pelajari lebih jauh', w),
            wadahFiqih(w, [
              if (Fiqih.topikDari(s.bab) case final b?)
                ListTile(
                  key: const Key('kait-topik'),
                  leading: Icon(Icons.layers_outlined, color: w.sorot),
                  title: Text(s.sub.isEmpty ? b.judul : s.sub, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
                  subtitle: Text('${Fiqih.soalTopik(b.id).where((x) => s.sub.isEmpty || x.sub == s.sub).length} pertanyaan di topik ${b.judul}', style: TextStyle(fontSize: 13, color: w.redup)),
                  trailing: Icon(Icons.chevron_right, color: w.redup),
                  onTap: () => buka(context, LayarTopikFiqih(id: b.id, sub: s.sub)),
                ),
              if (g.jawab!.mazhab.isNotEmpty)
                ListTile(
                  leading: Icon(Icons.format_list_bulleted, color: w.sorot),
                  title: Text('Pendapat 4 mazhab', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
                  subtitle: Text('Perbandingan lengkap soal ini', style: TextStyle(fontSize: 13, color: w.redup)),
                  trailing: Icon(Icons.chevron_right, color: w.redup),
                  onTap: () => bukaSoal(context, s),
                ),
            ]),
          ],
        ] else if (g.pilihan.isNotEmpty) ...[
          Text('Pilih yang Anda maksud', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: w.tinta)),
          const SizedBox(height: 8),
          wadahFiqih(w, [for (final s in g.pilihan) ListTile(key: Key('pilih-${s.id}'), leading: const TandaSoal(), title: Text(s.tanya, style: TextStyle(color: w.tinta)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => _jawab(g.tanya, pilih: s))]),
        ] else ...[
          Text(g.kutip.isEmpty ? 'Belum ada jawabannya di kitab aplikasi. Coba tulis dengan kata lain, atau tanyakan kepada ustadz.' : 'Belum ada soal yang sama. Ini bagian kitab yang paling dekat:', style: TextStyle(fontSize: 15, height: 1.5, color: w.tinta)),
          const SizedBox(height: 8),
          for (final k in g.kutip)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: wadahFiqih(w, [ListTile(title: Text('${k.m.judul}, ${k.h.judul}', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: w.sorot)), subtitle: Text(k.tr, style: TextStyle(height: 1.5, color: w.tinta)), onTap: () => bukaKitab(context, k.m.k, n: k.h.n, terbuka: [k.h.n], kutip: Kutipan(tr: k.tr)))]),
            ),
        ],
      ];

  @override
  Widget build(BuildContext context) => KerangkaFiqih(
        judul: 'Tanya Kitab',
        sub: 'Dijawab dari kitab',
        aksi: [IconButton(key: const Key('tanya-riwayat'), tooltip: 'Pertanyaan saya', icon: const Icon(Icons.history), onPressed: _riwayat)],
        pemuat: _muat,
        sudah: () => false,
        isi: (context, w) => ListView(controller: gulir, padding: EdgeInsets.fromLTRB(16, 20, 16, 20 + MediaQuery.paddingOf(context).bottom), children: [
          if (giliran.isEmpty && cari == null) ...[
            Text('فَسْـَٔلُوْٓا اَهْلَ الذِّكْرِ اِنْ كُنْتُمْ لَا تَعْلَمُوْنَ', textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 23, height: 1.9, color: w.tautan)),
            Text('Bertanyalah kepada orang-orang yang mempunyai pengetahuan jika kamu tidak mengetahui.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.5, color: w.redup)),
            Text('QS. An-Nahl: 43', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.6, color: w.redup)),
            const SizedBox(height: 14),
            Text('Mau tanya apa hari ini?', style: TextStyle(fontSize: 22, height: 1.3, letterSpacing: -.4, fontWeight: FontWeight.w800, color: w.tinta)),
            if (Fiqih.pertanyaan.isNotEmpty) ...[
              labelFiqih('Pertanyaan saya', w),
              wadahFiqih(w, [for (final (x, _) in Fiqih.pertanyaan.take(6)) ListTile(leading: const TandaSoal(), title: Text(x, style: TextStyle(color: w.tinta)), onTap: () => _jawab(x))]),
            ],
            const SizedBox(height: 10),
            Material(
              color: WarnaQuran.hijau,
              borderRadius: BorderRadius.circular(24),
              child: InkWell(
                key: const Key('tanya-suara'),
                borderRadius: BorderRadius.circular(24),
                onTap: _suara,
                child: const Padding(
                  padding: EdgeInsets.all(14),
                  child: Row(children: [
                    CircleAvatar(radius: 30, backgroundColor: Color(0xFFF3D488), child: Icon(Icons.mic, size: 26, color: Color(0xFF0A4A33))),
                    SizedBox(width: 14),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Tanya dengan suara', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Colors.white)),
                        Text('Ketuk, lalu ucapkan pertanyaannya', style: TextStyle(fontSize: 13.5, height: 1.5, color: Color(0xFFD5EADF))),
                      ]),
                    ),
                  ]),
                ),
              ),
            ),
            labelFiqih('Atau pilih yang sering ditanyakan', w),
            PilihSoal(w: w, pilih: (s) => _jawab(s.tanya, baru: s)),
          ],
          for (final g in giliran) Column(key: identical(g, giliran.last) ? akhir : null, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            _pertanyaan(g.tanya),
            for (final (i, x) in _isiGiliran(g, w).indexed) identical(g, segar) ? Muncul(urut: i, child: x) : x,
          ]),
          if (cari case final c?) Column(key: kiniCari, crossAxisAlignment: CrossAxisAlignment.stretch, children: [_pertanyaan(c.tanya), JejakKitab(kata: c.kata, dapat: c.dapat, w: w)]),
          Padding(padding: const EdgeInsets.only(top: 14), child: KotakIngat(w: w)),
        ]),
        bawah: (context, w) => DecoratedBox(
          decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [w.kertas.withValues(alpha: 0), w.kertas], stops: const [0, .16])),
          child: Padding(
            padding: EdgeInsets.fromLTRB(12, 14, 12, 10 + (MediaQuery.viewInsetsOf(context).bottom > 0 ? 0 : MediaQuery.paddingOf(context).bottom)),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              KotakTanya(w: w, kirim: _jawab, contoh: 'Tulis pertanyaan Anda', sebaris: true),
              const SizedBox(height: 5),
              Text('Dijawab dari bank tanya jawab dan kutipan kitab. Bukan fatwa.', textAlign: TextAlign.center, style: TextStyle(fontSize: 11.5, height: 1.4, color: w.redup)),
            ]),
          ),
        ),
      );
}
