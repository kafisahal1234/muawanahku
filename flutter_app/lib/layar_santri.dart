// Halaman satu santri: hafalan, kehadiran, nilai, dan catatan, dengan tombol kabar ke wali
// (SantriDetail di src/s_santri.js, KontakWali di src/s_wa.js, src/lencana.js, src/simak.js, KartuPantau).
import 'lembar_rincian.dart';
import 'asal_nilai.dart';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart' show rootBundle;
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'gaya_wali.dart' show KartuWali;
import 'kesantrian.dart';
import 'layar_bap.dart';
import 'layar_kesantrian.dart';
import 'layar_koreksi.dart';
import 'layar_tahsin.dart';
import 'material.dart';
import 'pantau.dart';
import 'panel.dart';
import 'riwayat.dart';
import 'tahfidz.dart';
import 'tema.dart';

const kolSantri = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'target', 'tahsin', 'tahsinAwal', 'rencana', 'absenHalaqah', 'absenKelas', 'izin', 'izinGuru', 'mutabaah', 'mutLibur', 'nilaiMapel', 'prestasi', 'bap', 'simakRumah'];

/// Hari setor hafalan baru berturut-turut terbanyak (Sabtu, Ahad, dan hari libur halaqah tidak memutus).
int istiqamah(Dok s) {
  final p = L.pondokSantriDok(s), tgl = {for (final r in L.setoranSantri(s['id'])) if (r['jenis'] == 'ziyadah' && r['lulus'] == true && ada(r['tanggal'])) '${r['tanggal']}'}.toList()..sort();
  var best = 0, cur = 0;
  String? lalu;
  for (final t in tgl) {
    var ok = lalu != null;
    for (var d = L.addDays(lalu ?? t, 1); ok && d.compareTo(t) < 0; d = L.addDays(d, 1)) {
      final w = L.hariDari(d);
      if (w != 0 && w != 6 && L.adaHalaqahPada(d, p)) ok = false;
    }
    cur = ok ? cur + 1 : 1;
    best = max(best, cur);
    lalu = t;
  }
  return best;
}

typedef Lencana = ({String judul, String ket, IconData ikon, Color warna, bool dapat, String kurang});
List<Lencana> lencanaSantri(Dok s) {
  const juzL = [(1, 'Juz Pertama'), (3, '3 Juz'), (5, '5 Juz'), (10, '10 Juz'), (15, '15 Juz'), (20, '20 Juz'), (30, 'Hafidz 30 Juz')];
  const hj = Wt(0xFF0B6B3E), em = Wt(0xFF9A6406);
  final h = L.hafal(s), n = h.selesai.length, tasmi = h.selesai.where((j) => !h.belumTasmi.contains(j)).length, c = L.capaianJuz(s), ist = istiqamah(s), setor = L.setoranSantri(s['id']).where((r) => r['jenis'] == 'ziyadah' && r['lulus'] == true).length;
  final berikut = juzL.indexWhere((x) => n < x.$1);
  return [
    for (final (i, (j, t)) in juzL.indexed) if (n >= j || i == berikut) (judul: t, ket: "Hafal $j juz Al-Qur'an", ikon: Icons.workspace_premium, warna: j >= 30 ? em : hj, dapat: n >= j, kurang: '$n/$j juz'),
    (judul: "Tasmi' Perdana", ket: "Lulus ujian tasmi' satu juz penuh", ikon: Icons.star, warna: const Wt(0xFF0F766E), dapat: tasmi >= 1, kurang: "Belum tasmi'"),
    (judul: 'Target Semester', ket: 'Mencapai target ${fmtAngka(c.target)} juz semester ini', ikon: Icons.track_changes, warna: em, dapat: c.tercapai, kurang: '${c.pct}% dari target'),
    (judul: 'Istiqamah 10 Hari', ket: 'Setor hafalan baru 10 hari belajar berturut-turut', ikon: Icons.repeat, warna: const Wt(0xFF1D4ED8), dapat: ist >= 10, kurang: 'Terbaik $ist/10 hari'),
    (judul: '50 Setoran', ket: '50 kali setoran hafalan baru lulus', ikon: Icons.check, warna: const Wt(0xFF6D28D9), dapat: setor >= 50, kurang: '$setor/50 setoran'),
  ];
}

class KartuLencana extends StatelessWidget {
  const KartuLencana(this.s, {super.key});
  final Dok s;

  @override
  Widget build(BuildContext context) {
    final l = lencanaSantri(s), n = l.where((x) => x.dapat).length;
    Widget satu(Lencana x) => Material(
          color: x.dapat ? const Wl(0xFFFAFCFB) : const Wl(0xFFF4F6F5),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Wg(0xFFE6EEE9))),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () => lembar<void>(context, x.judul, (c, _) => [
                  Text('${x.ket}.', style: const TextStyle(fontSize: 15)),
                  const SizedBox(height: 8),
                  Text(x.dapat ? 'Alhamdulillah, sudah diraih ${panggilan(s)}.' : 'Belum diraih · ${x.kurang}', style: const TextStyle(color: Warna.redup)),
                  if (x.dapat) ...[const SizedBox(height: 16), TombolUtama(teks: 'Bagikan ke WhatsApp', ikon: Icons.share_outlined, ketuk: () => bagikanLencana(c, s, x))],
                ]),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
              child: Column(children: [
                Container(
                  width: 44,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(shape: BoxShape.circle, color: x.dapat ? null : const Color(0xFFB5C2BB), gradient: x.dapat ? LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color.lerp(x.warna, Colors.white, .28)!, x.warna]) : null),
                  child: Icon(x.dapat ? x.ikon : Icons.lock_outline, size: 22, color: Colors.white),
                ),
                const SizedBox(height: 5),
                Text(x.judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.25, fontWeight: FontWeight.w700, color: x.dapat ? null : const Wt(0xFF55665D))),
                const SizedBox(height: 4),
                Text(x.dapat ? 'Diraih' : x.kurang, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12, height: 1.3, color: Wt(0xFF53655C))),
              ]),
            ),
          ),
        );
    return KartuWali(sudut: 20, anak: [
      const Text('Lencana pencapaian', style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700)),
      Text(n > 0 ? '$n lencana diraih' : 'Belum ada lencana', style: const TextStyle(fontSize: 13, height: 1.4, color: Wt(0xFF4F6158))),
      const SizedBox(height: 10),
      for (var i = 0; i < l.length; i += 3)
        Padding(
          padding: EdgeInsets.only(top: i == 0 ? 0 : 8),
          child: IntrinsicHeight(
            child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (var k = i; k < i + 3; k++) ...[if (k > i) const SizedBox(width: 8), Expanded(child: k < l.length ? satu(l[k]) : const SizedBox())],
            ]),
          ),
        ),
    ]);
  }
}

String pesanLencana(Dok s, Lencana x) => "Alhamdulillah, ${s['nama']} meraih lencana \"${x.judul}\": ${x.ket}. Barakallahu fiik 🤲\n\nMuawanahQu, Kampung Qur'an Al Muawanah";

Future<void> bagikanLencana(BuildContext context, Dok s, Lencana x) async {
  try {
    final f = File('${(await getTemporaryDirectory()).path}/Lencana.png');
    await f.writeAsBytes(await gambarLencana(s, x), flush: true);
    await SharePlus.instance.share(ShareParams(files: [XFile(f.path, mimeType: 'image/png')], text: pesanLencana(s, x)));
  } catch (e) {
    debugPrint('lencana: $e');
    if (context.mounted) pesan(context, 'Gambar belum bisa dibuat. Coba lagi.');
  }
}

/// Gambar 1080×1350 untuk WhatsApp: medali, nama lencana, dan nama santri (gambarLencana di src/lencana.js).
Future<Uint8List> gambarLencana(Dok s, Lencana x) async {
  const w = 1080.0, h = 1350.0, pusat = Offset(540, 590), emasMuda = Color(0xFFF3D58A);
  final warna = Color(x.warna.toARGB32()), rekam = ui.PictureRecorder(), c = Canvas(rekam);
  void teks(String t, double besar, FontWeight tebal, Color warna, double y, {int baris = 1}) {
    final p = TextPainter(text: TextSpan(text: t, style: TextStyle(fontFamily: 'Inter', fontSize: besar, height: 1.2, fontWeight: tebal, color: warna)), textDirection: TextDirection.ltr, textAlign: TextAlign.center, maxLines: baris, ellipsis: '…')..layout(minWidth: 900, maxWidth: 900);
    p.paint(c, Offset(90, y));
    p.dispose();
  }

  c.drawRect(const Rect.fromLTWH(0, 0, w, h), Paint()..shader = ui.Gradient.linear(Offset.zero, const Offset(0, h), const [Color(0xFF0B5D3B), Color(0xFF05301F)]));
  c.drawRect(const Rect.fromLTWH(48, 48, 984, 1254), Paint()..color = const Color(0x8CE8BE5A)..style = PaintingStyle.stroke..strokeWidth = 6);
  final kodek = await ui.instantiateImageCodec((await rootBundle.load('assets/logo.png')).buffer.asUint8List(), targetWidth: 280), logo = (await kodek.getNextFrame()).image;
  c.drawImageRect(logo, Rect.fromLTWH(0, 0, logo.width.toDouble(), logo.height.toDouble()), const Rect.fromLTWH(470, 100, 140, 140), Paint()..filterQuality = FilterQuality.high);
  teks("Kampung Qur'an Al Muawanah", 34, FontWeight.w600, emasMuda, 268);
  c.drawCircle(pusat, 210, Paint()..shader = ui.Gradient.radial(pusat, 210, [Color.lerp(warna, Colors.white, .28)!, warna]));
  c.drawCircle(pusat, 210, Paint()..color = emasMuda..style = PaintingStyle.stroke..strokeWidth = 14);
  c.drawCircle(pusat, 180, Paint()..color = const Color(0x80FFFFFF)..style = PaintingStyle.stroke..strokeWidth = 3);
  final angkaBesar = RegExp(r'\d+').firstMatch(x.judul)?[0] ?? (x.judul.startsWith('Juz Pertama') ? '1' : null);
  if (angkaBesar != null) {
    teks(angkaBesar, 150, FontWeight.w800, Colors.white, 500);
  } else {
    final p = TextPainter(text: TextSpan(text: String.fromCharCode(x.ikon.codePoint), style: TextStyle(fontFamily: x.ikon.fontFamily, package: x.ikon.fontPackage, fontSize: 210, color: Colors.white)), textDirection: TextDirection.ltr)..layout();
    p.paint(c, pusat - Offset(p.width / 2, p.height / 2));
  }
  teks(x.judul, 72, FontWeight.w800, Colors.white, 850);
  teks(x.ket, 38, FontWeight.w500, const Color(0xD9FFFFFF), 948, baris: 2);
  teks('${s['nama']}', 50, FontWeight.w700, emasMuda, 1062);
  teks('Kelas ${s['kelas']} · Barakallahu fiik', 34, FontWeight.w500, const Color(0xBFFFFFFF), 1132);
  teks('www.muawanahqu.com', 28, FontWeight.w500, const Color(0x8CFFFFFF), 1222);
  final g = await rekam.endRecording().toImage(w.toInt(), h.toInt()), b = await g.toByteData(format: ui.ImageByteFormat.png);
  g.dispose();
  logo.dispose();
  return b!.buffer.asUint8List();
}

bool bolehKodeWali(Dok s) => L.peranSaya.any(const ['admin', 'mudir', 'wadir_kesantrian', 'wadir_tahfidz', 'wadir_kurikulum'].contains) || L.asrama(s['asrama'])?['musyrif'] == Data.aktif!.id || L.halaqah(s['halaqah'])?['guru'] == Data.aktif!.id;

String pesanKode(Dok s) => "${salamWali(s)}\n\nBerikut cara masuk aplikasi *MuawanahQu* untuk memantau hafalan, kehadiran, dan kabar ananda ${panggilan(s)} di pondok:\n\nUsername: *${nisSantri(s).isEmpty ? '-' : nisSantri(s)}*\nKata sandi: *${kodeHitung(s)}* (nama panggilan + tanggal lahir)\n\nCara masuk:\n1. Buka https://login.muawanahqu.com\n2. Isi username dan kata sandi di atas, lalu *Masuk*\n\nMohon tidak dibagikan ke orang lain.$penutupWali";
String pesanSetoran(Dok s) {
  final h = L.hafal(s), z = [for (final r in L.setoranSantri(s['id'])) if (r['jenis'] == 'ziyadah') '${r['tanggal']}']..sort();
  return '${salamWali(s)}\n\nKami ingin mengabarkan bahwa ananda ${panggilan(s)} ${z.isEmpty ? 'belum menyetorkan hafalan baru' : 'belum menyetorkan hafalan baru sejak ${L.fmtTgl(z.last)}'}. Hafalan saat ini: ${h.selesai.length} juz selesai${h.khatam ? '' : ', sedang Juz ${h.aktif}'}.\nMohon doa dan dukungan Ayah/Bunda agar ananda kembali semangat menambah dan menjaga hafalannya.$penutupWali';
}

class KontakWali extends StatelessWidget {
  const KontakWali(this.s, {super.key});
  final Dok s;

  @override
  Widget build(BuildContext context) {
    final no = waNomor(s['hpWali']), kabar = L.peranSaya.contains('admin') || L.asramaDari(Data.aktif!.id)?['id'] == s['asrama'];
    void kirim(String t) => bukaWa(context, no, t);
    if (no.isEmpty) return const Kartu(judul: 'Wali santri', anak: [Text('Nomor WA Bunda/Wali belum diisi. Diisi Admin di Data Master, Santri.', style: TextStyle(fontSize: 13, color: Warna.redup))]);
    return Kartu(judul: 'Wali santri', kanan: const Pil('WhatsApp'), anak: [
      Text('No. WA Bunda/Wali: ${s['hpWali']}', style: const TextStyle(fontSize: 13.5)),
      const SizedBox(height: 10),
      TombolUtama(teks: 'Chat wali', ikon: Icons.chat_outlined, ketuk: () async => kirim('${salamWali(s)}\n\n')),
      if (kabar) ...[
        const SizedBox(height: 8),
        TombolUtama(
          teks: 'Kirim kabar',
          ikon: Icons.send_outlined,
          garis: true,
          ketuk: () => lembar<void>(context, 'Kirim kabar ke wali', (c, _) => [
                const Catatan('Pilih pesan. WhatsApp terbuka dengan teks siap kirim; bisa diubah dulu sebelum dikirim.'),
                if (bolehKodeWali(s)) BarisDaftar(judul: 'Cara masuk aplikasi', ket: 'NIS ${nisSantri(s).isEmpty ? '—' : nisSantri(s)} · sandi ${kodeHitung(s)}', ikon: Icons.lock_outline, ketuk: () => kirim(pesanKode(s))),
                BarisDaftar(judul: 'Setoran hafalan tertinggal', ket: 'Kabar belum setor hafalan baru', ikon: Icons.menu_book_outlined, ketuk: () => kirim(pesanSetoran(s))),
                BarisDaftar(judul: 'Pesan bebas', ket: 'Hanya salam pembuka', ikon: Icons.chat_outlined, ketuk: () => kirim('${salamWali(s)}\n\n')),
              ]),
        ),
      ],
    ]);
  }
}

class KartuHafalan extends StatelessWidget {
  const KartuHafalan(this.s, {super.key});
  final Dok s;

  @override
  Widget build(BuildContext context) {
    final h = L.hafal(s), c = L.capaianJuz(s);
    return Kartu(judul: 'Hafalan', anak: [
      Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Flexible(flex: 0, child: ConstrainedBox(constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .5), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Total hafalan', style: TextStyle(fontSize: 13, color: Warna.redup, fontWeight: FontWeight.w600)),
          Text.rich(TextSpan(children: [
            TextSpan(text: '${h.selesai.length}', style: const TextStyle(fontSize: 34, height: 1.15, fontWeight: FontWeight.w800)),
            TextSpan(text: ' juz${h.baris >= 15 ? ' ${h.baris ~/ 15} hal.' : ''}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          ]), style: const TextStyle(color: Warna.hijau)),
        ]))),
        const SizedBox(width: 14),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(h.selesai.isEmpty ? 'Belum ada juz selesai' : 'Juz selesai', style: const TextStyle(fontSize: 13, color: Warna.redup, fontWeight: FontWeight.w600)),
            if (h.selesai.isNotEmpty) Text(h.selesai.join(' · '), textAlign: TextAlign.right, style: const TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w700)),
          ]),
        ),
      ]),
      const SizedBox(height: 12),
      Text(h.khatam ? 'Khatam 30 juz' : 'Sedang menghafal Juz ${h.aktif} · hal. ${max(1, (h.baris / 15).ceil())} dari ${juzHalaman(h.aktif)}', style: const TextStyle(fontSize: 13)),
      const SizedBox(height: 6),
      Batang(h.baris / h.total * 100),
      const SizedBox(height: 14),
      Container(
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(12, 9, 12, 9),
        decoration: BoxDecoration(color: const Wl(0xFFF0F6F2), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Wg(0xFFD3E3D9))),
        child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 8, runSpacing: 6, children: [
          Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Hafalan baru semester ini', style: TextStyle(fontSize: 13, color: Warna.redup, fontWeight: FontWeight.w600)),
            Text.rich(TextSpan(children: [
              TextSpan(text: fmtAngka(c.juz, 2), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Warna.hijau)),
              TextSpan(text: ' / ${fmtAngka(c.target)} juz', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
            ])),
          ]),
          Pil(c.tercapai ? 'Target tercapai' : 'Kurang ${fmtAngka(c.kurang, 2)} juz', nada: c.tercapai ? 'green' : 'gold'),
        ]),
      ),
      const SizedBox(height: 8),
      Batang(c.pct, nada: c.tercapai ? 'green' : 'gold'),
      if (h.siapTasmi) Padding(padding: const EdgeInsets.only(top: 8), child: Pil("Juz ${h.aktif} selesai · menunggu tasmi'", nada: 'gold')),
      if (h.khatam && L.setoranSantri(s['id']).any((r) => r['jenis'] == 'tasmi' && r['lulus'] == true)) ...[
        const SizedBox(height: 10),
        TombolUtama(teks: 'Cetak piagam khatam', ikon: Icons.workspace_premium_outlined, garis: true, ketuk: () async => layarPiagam?.call(context, '${s['id']}', null)),
      ],
    ]);
  }
}

class LayarSantri extends StatefulWidget {
  const LayarSantri({super.key, required this.sid});
  final String sid;

  @override
  State<LayarSantri> createState() => _LayarSantriState();
}

class _LayarSantriState extends State<LayarSantri> {
  String tab = 'hafalan', periode = 'bulanan';
  int n = 12;

  @override
  Widget build(BuildContext context) {
    final nilai = !L.peranSaya.every((r) => r == 'admin');
    return LayarData(
      judul: Toko.i.sudahSiap('santriEdit') ? '${L.santri(widget.sid)?['nama'] ?? 'Santri'}' : 'Santri',
      bantuan: 'santri',
      sub: () {
        final s = L.santri(widget.sid);
        return s == null ? '' : 'Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'tanpa asrama'} · ${L.halaqah(s['halaqah'])?['nama'] ?? 'tanpa halaqah'}';
      },
      kol: kolSantri,
      bawah: () => DeretPilih<String>(diKepala: true, isi: [('hafalan', 'Hafalan'), ('hadir', 'Kehadiran'), if (nilai) ('nilai', 'Nilai'), ('catatan', 'Catatan')], nilai: tab, pilih: (v) => setState(() => tab = v)),
      isi: (context) {
        final s = L.santri(widget.sid);
        if (s == null) return const [Keadaan('Santri tidak ditemukan.')];
        return [
          KontakWali(s),
          ...switch (tab) { 'hafalan' => _hafalan(s), 'hadir' => [_hadir(s)], 'nilai' => [_nilai(s)], _ => _catatan(s) },
        ];
      },
    );
  }

  List<Widget> _hafalan(Dok s) {
    final guru = L.halaqah(s['halaqah'])?['guru'] == Data.aktif!.id, l = L.setoranSantri(s['id']).reversed.toList();
    return [
      KartuTahsin(s, aksi: guru && L.tahsinStatus(s) != null ? Padding(padding: const EdgeInsets.only(top: 10), child: TombolUtama(teks: 'Catat bacaan tahsin', ikon: Icons.auto_stories_outlined, garis: true, ketuk: () => buka<void>(context, LayarTahsinIsi(sid: '${s['id']}')))) : null),
      KartuHafalan(s),
      if (!L.iqra(s)) _pantau(s),
      _simak(s),
      KartuLencana(s),
      Kartu(judul: 'Riwayat setoran', anak: [
        if (l.isEmpty) const Keadaan('Belum ada setoran.', ikon: Icons.menu_book_outlined),
        for (final r in l.take(n))
          () {
            final e = entriRiwayat('setoran', r);
            return BarisDaftar(judul: e.judul.split(' · ').first, ket: '${L.fmtTgl('${r['tanggal']}')} · ${e.det}', ikon: e.ikon, kanan: r['nilai'] == null ? null : Pil('${r['nilai']}', nada: r['lulus'] == true ? 'green' : 'red'), ketuk: () => lembarKoreksi(context, 'setoran', r));
          }(),
        if (l.length > n) TextButton(onPressed: () => setState(() => n += 30), child: const Text('Tampilkan lebih banyak')),
      ]),
    ];
  }

  Widget _pantau(Dok s) {
    final r = rencanaSantri(s), al = L.alpaBeruntun(s), lama = [for (final x in L.murojaahJuz(s)) if (x.hari >= 14) x].take(4), sl = L.salahSantri(s['id'], L.addDays(L.today(), -30));
    if (r == null && lama.isEmpty && sl.isEmpty && al.n < 2) return const SizedBox.shrink();
    final boleh = L.halaqah(s['halaqah'])?['guru'] == Data.aktif!.id || L.peranSaya.any(const ['wadir_tahfidz', 'mudir'].contains);
    return Kartu(judul: 'Pantauan hafalan', kanan: r != null && boleh ? TextButton(onPressed: () => buka<void>(context, LayarRencana(santri: santriHafalan(s), rencana: r)), child: const Text('Ubah rencana')) : null, anak: [
      if (al.n >= 2) Perhatian('Alpa ${al.n} hari berturut-turut sejak ${L.fmtShort(al.dari!)}'),
      if (r != null) ...[const Text('Rencana pekan ini', style: TextStyle(fontWeight: FontWeight.w700)), IsiRencana(r)],
      if (lama.isNotEmpty) ...[
        _sub('Paling lama tidak diulang'),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final x in lama)
            Container(
              padding: const EdgeInsets.fromLTRB(11, 7, 11, 7),
              decoration: BoxDecoration(color: x.hari >= 30 && x.tgl != null ? const Wl(0xFFFBEFD5) : const Wl(0xFFEDF1EF), borderRadius: BorderRadius.circular(12)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Juz ${x.juz}', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
                Text(x.tgl == null ? 'belum tercatat' : lamaTeks(x.hari), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              ]),
            ),
        ]),
      ],
      if (sl.isNotEmpty) ...[_sub('Kesalahan 30 hari terakhir'), Text(sl.map((x) => '${x.nama} ${x.n} kali').join(', '), style: const TextStyle(fontSize: 14, height: 1.45, color: Warna.redup))],
    ]);
  }

  Widget _sub(String t) => Padding(padding: const EdgeInsets.only(top: 14, bottom: 6), child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)));

  Widget _simak(Dok s) {
    final l = [for (final x in L.all('simakRumah')) if (x['santri'] == s['id']) x]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0));
    if (l.isEmpty) return const SizedBox.shrink();
    const hasil = {'lancar': ('Lancar', 'green'), 'ragu': ('Masih ragu', 'gold'), 'ulang': ('Perlu diulang', 'red')};
    return Kartu(judul: 'Simak hafalan di rumah', anak: [
      for (final x in l.take(5))
        () {
          final (t, nada) = hasil[x['hasil']] ?? hasil['lancar']!;
          return BarisDaftar(judul: 'Juz ${x['juz']} · hal. ${x['dari']}${x['sampai'] != x['dari'] ? '–${x['sampai']}' : ''}', ket: '${L.fmtTgl('${x['tanggal']}', false)} · disimak ${x['penyimak'] ?? 'wali'}${ada(x['catatan']) ? ' · "${x['catatan']}"' : ''}', kanan: Pil(t, nada: nada));
        }(),
    ]);
  }

  Widget _hadir(Dok s) {
    final rg = L.periodeRange(periode), kh = L.kehadiranHalaqah(s['id'], rg), kk = L.kehadiranKelas(s['id'], null, rg), m = L.mutPersen(s, rg), wali = Data.aktif?.wali ?? false;
    String sub(Hadir k) {
      final lain = k.tot > k.h ? ' · ${k.teks().replaceFirst(RegExp(r'^dari \d+ sesi(, | · )'), '')}' : '';
      return k.sesi == 0 ? 'belum ada hari aktif' : wali ? '${k.sesi} sesi${k.kosong > 0 ? ' · ${k.kosong} belum diabsen' : ''}$lain' : '${L.lengkapAbsen(k.tot, k.sesi).teks}$lain';
    }

    return Kartu(judul: "Kehadiran & mutaba'ah", anak: [
      DeretPilih<String>(isi: const [('pekanan', 'Pekan'), ('bulanan', 'Bulan'), ('mid', 'Mid'), ('semester', 'Semester'), ('tahunan', 'Tahun')], nilai: periode, pilih: (v) => setState(() => periode = v)),
      const SizedBox(height: 6),
      Text(rg.label, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
      const SizedBox(height: 12),
      BarisNilai('Halaqah', '${teksPersen(kh.pct)}\n${sub(kh)}', ketuk: kh.tot == 0 ? null : () => bukaRincian(context, AsalNilai('halaqah', rg, sid: s['id']))),
      BarisNilai('Kelas', '${teksPersen(kk.pct)}\n${sub(kk)}', ketuk: kk.tot == 0 ? null : () => bukaRincian(context, AsalNilai('kelas', rg, sid: s['id']))),
      BarisNilai("Mutaba'ah", '${m.ibadah == null ? '—' : '${((m.ibadah! + (m.adab ?? m.ibadah!)) / 2).round()}%'}\n${m.hari == 0 ? 'belum ada hari aktif' : 'diinput ${m.isi}/${m.hari} hari${wali ? '' : L.mutKurang((hari: m.hari, isi: m.isi))}'}', ketuk: m.isi == 0 ? null : () => bukaRincian(context, AsalNilai('mut', rg, sid: s['id']))),
    ]);
  }

  Widget _nilai(Dok s) => Kartu(judul: 'Nilai mapel', anak: [
        for (final m in mapelBawaan.entries)
          () {
            final v = L.nilaiAkhir(s['id'], m.key), p = L.predikat(v?.akhir);
            String t(num? x) => x == null ? '—' : fmtAngka(x);
            return BarisDaftar(judul: m.value, ket: 'Projek ${t(v?.pj)} · UTS ${t(v?.uts)} · UAS ${t(v?.uas)} · PAS ${t(v?.pas)} · hadir ${teksPersen(v?.hadir)}', kanan: v?.akhir == null ? const Text('—') : Pil('${v!.akhir} · ${p.h}', nada: p.nada));
          }(),
      ]);

  List<Widget> _catatan(Dok s) {
    int ts(Dok x) => (angka(x['ts']) ?? 0).toInt();
    final iz = [for (final i in L.all('izin')) if (i['santri'] == s['id']) i]..sort((a, b) => ts(b) - ts(a)), boleh = bolehBap(s);
    final bp = boleh ? ([for (final b in L.all('bap')) if (b['santri'] == s['id']) b]..sort((a, b) => ts(b) - ts(a))) : const <Dok>[], pr = [for (final p in L.all('prestasi')) if (p['santri'] == s['id']) p]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
    return [
      if (pr.isNotEmpty) Kartu(judul: 'Prestasi', anak: [for (final p in pr) BarisDaftar(judul: '${p['capaian']}, ${p['lomba']}', ket: '${p['tingkat']} · ${L.fmtTgl('${p['tanggal']}')}', ikon: Icons.emoji_events_outlined)]),
      Kartu(judul: 'Izin & catatan', kanan: boleh ? Pil('${poinSantri(s['id'])} poin', nada: poinSantri(s['id']) > 0 ? 'red' : 'green') : null, anak: [
        if (!boleh) const Text('Catatan pelanggaran hanya bisa dibuka para Wadir dan wali asrama santri ini.', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
        if (iz.isEmpty && bp.isEmpty) const Keadaan('Tidak ada izin atau catatan pelanggaran.', ikon: Icons.check),
        for (final i in iz) BarisDaftar(judul: i['jenis'] == 'Skorsing' ? 'Skorsing' : 'Izin ${i['jenis']}', ket: '${L.fmtDT(i['keluar'])} → ${L.fmtDT(i['kembali'])} · ${L.karenaSurat(i)}', ikon: Icons.door_front_door_outlined, kanan: Pil(i['status'] == 'aktif' ? (L.terlambat(i) ? 'Terlambat' : L.lewatBatas(i) ? 'Belum dicatat' : 'Aktif') : 'Kembali', nada: i['status'] == 'aktif' ? 'gold' : 'green'), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}'))),
        for (final b in bp) BarisDaftar(judul: namaPelanggaran(b), ket: '${L.fmtTgl('${b['tanggal']}')} · ${b['tingkat'] ?? ''}', ikon: Icons.assignment_outlined, kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
      ]),
    ];
  }
}

/// Santri yang alpa dua hari atau lebih berturut-turut, menurut lingkup akun (src/catatan_santri.js).
class LayarAlpa extends StatelessWidget {
  const LayarAlpa({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'alpaBeruntun', judul: 'Alpa Berturut-turut',
        sub: () => 'Dua hari atau lebih',
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'absenHalaqah', 'absenKelas', 'jadwal'],
        isi: (_) {
          final a = Data.aktif!, r = a.peran, asr = L.asramaDari(a.id)?['id'], pd = {...?L.mudirPondok(r, a.mudirPondok), if (r.contains('wadir_kesantrian') && a.pondok != null) a.pondok!};
          final l = [
            for (final s in L.daftarSantri)
              if (r.contains('wadir_tahfidz') || r.contains('wadir_kurikulum') || pd.contains(L.pondokSantriDok(s)) || (asr != null && s['asrama'] == asr))
                if (L.alpaBeruntun(s) case final x when x.n >= 2) (s: s, n: x.n, dari: x.dari!)
          ]..sort((x, y) => x.n != y.n ? y.n - x.n : '${x.s['nama']}'.compareTo('${y.s['nama']}'));
          return [
            Kartu(judul: '${l.length} santri', anak: [
              if (l.isEmpty) const Keadaan('Tidak ada santri yang alpa berturut-turut.', ikon: Icons.check),
              for (final x in l) BarisDaftar(judul: '${x.s['nama']}', ket: 'Kelas ${x.s['kelas']} · Asrama ${L.asrama(x.s['asrama'])?['nama'] ?? '—'}\nSejak ${L.fmtTgl(x.dari)}', kanan: Pil('${x.n} hari', nada: 'red'), ketuk: () => buka<void>(context, LayarSantri(sid: '${x.s['id']}'))),
            ]),
            const Catatan('Dihitung dari absen halaqah dan kelas. Hari yang belum diabsen dilewati.'),
          ];
        },
      );
}
