// Laporan Ziyadah Hafalan Al-Qur'an: satu lembar per halaqah, dari dan sampai surah mana, dengan tanda tangan (src/s_hafalanbulan.js).
import 'package:flutter/material.dart' show BuildContext;
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import 'dart:typed_data';

import 'data.dart';
import 'data_web.dart' show namaSurah;
import 'beranda.dart' show pondokSantri;
import 'tahfidz.dart' show ayatPadaBaris;
import 'unduh.dart';

const _tinta = PdfColor.fromInt(0xFF18191F), _hijau = PdfColor.fromInt(0xFF0B6B43), _kencana = PdfColor.fromInt(0xFFE5A848), _abu = PdfColor.fromInt(0xFF505A64);

String jumlahTeks(int baris) => baris == 0 ? '—' : [if (baris >= 15) '${baris ~/ 15} Halaman', if (baris % 15 > 0) '${baris % 15} Baris'].join(' ');

String titikAyat(int juz, int baris) {
  final (s, a) = ayatPadaBaris(juz, baris < 1 ? 1 : baris);
  return '${namaSurah[s - 1]} : $a';
}

int _i(Object? v) => (angka(v) ?? 0).toInt();

typedef BarisZiyadah = ({String juz, String jumlah, String dari, String sampai, String ket, int baris});

BarisZiyadah ziyadahLaporan(Dok s, String dari, String sampai, int target) {
  bool dlm(Dok r) => '${r['tanggal']}'.compareTo(dari) >= 0 && '${r['tanggal']}'.compareTo(sampai) <= 0;
  final rec = [for (final r in L.setoranSantri(s['id'])) if (dlm(r)) r];
  final z = [for (final r in rec) if (r['jenis'] == 'ziyadah' && r['lulus'] == true && _i(r['sesudah']) > _i(r['sebelum'])) r]
    ..sort((a, b) => '${a['tanggal']}${a['ts'] ?? 0}'.compareTo('${b['tanggal']}${b['ts'] ?? 0}'));
  final tasmi = [for (final r in rec) if (r['jenis'] == 'tasmi' && r['lulus'] == true) r['juz']], ket = <String>[];
  if (L.iqra(s)) {
    final t = L.tahsinStatus(s), th = [for (final r in L.tahsinRiwayat(s['id'])) if (dlm(r) && r['jenis'] == 'baca') r];
    final hal = th.fold<int>(0, (n, r) => n + (r['dari'] != null ? (_i(r['sampai']) - _i(r['dari']) + 1).clamp(1, 99999) : 0));
    return (juz: 'Tahsin', jumlah: hal > 0 ? "$hal Halaman Iqro'" : '—', dari: '—', sampai: '—', ket: t?.jilid != null ? "Tahsin Iqro' ${t!.jilid}${t.hal > 0 ? ' hal. ${t.hal}' : ''}" : 'Tahsin', baris: 0);
  }
  if (tasmi.isNotEmpty) {
    ket.add("Lulus tasmi' Juz ${tasmi.join(', ')}");
  } else if (L.hafal(s).belumTasmi.isNotEmpty) {
    ket.add('Siap ujian kenaikan juz');
  }
  if (z.isEmpty) return (juz: '—', jumlah: '—', dari: '—', sampai: '—', ket: ket.isEmpty ? 'Belum ada ziyadah' : ket.join(' · '), baris: 0);
  final baris = z.fold<int>(0, (n, r) => n + L.barisBaruSetoran(r)), a = z.first, b = z.last;
  if (target > 0 && baris >= target) ket.add('Target tercapai');
  return (
    juz: {for (final r in z) 'Juz ${r['juz']}'}.join(', '),
    jumlah: jumlahTeks(baris),
    dari: titikAyat(_i(a['juz']), _i(a['sebelum']) + 1),
    sampai: titikAyat(_i(b['juz']), _i(b['sesudah'])),
    ket: ket.join(' · '),
    baris: baris,
  );
}

Future<void> unduhLaporanZiyadah(BuildContext context, List<Dok> hqs, Rentang rg, String jenis) {
  final sm = 'Semester ${L.semesterKini(rg.dari).nama} ${L.tp}', periode = switch (jenis) { 'bulanan' => rg.label, 'mid' => 'Tengah $sm', _ => sm };
  final judul = "Laporan ${switch (jenis) { 'bulanan' => 'Bulanan', 'mid' => 'Tengah Semester', _ => 'Semester' }} Ziyadah Hafalan Al-Qur'an";
  return unduhPdf(context, '$judul - ${hqs.length == 1 ? '${hqs.first['nama']} - ' : ''}$periode', () => laporanZiyadahPdf(hqs, rg, judul, periode));
}

Future<Uint8List> laporanZiyadahPdf(List<Dok> hqs, Rentang rg, String judul, String periode) async {
  final alat = await AlatPdf.siap(), rh = L.rentangHitung(rg), doc = pw.Document(theme: alat.tema, title: judul);
  final wadir = [for (final s in L.daftarStaf) if (L.peran(s).contains('wadir_tahfidz')) s].firstOrNull, akhir = DateTime.parse('${rh.kosong ? L.today() : rh.sampai}T00:00:00Z');
  final ttdWadir = wadir == null ? null : await gambarTtd('${wadir['id']}');
  pw.Text t(String x, double u, {PdfColor w = _tinta, bool tebal = false, pw.TextAlign? rata}) =>
      pw.Text(x, textAlign: rata, style: pw.TextStyle(fontSize: u, color: w, fontWeight: tebal ? pw.FontWeight.bold : pw.FontWeight.normal));
  for (final h in hqs) {
    final g = L.staf(h['guru']), list = [...L.santriHalaqahId(h['id'])]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
    final tg = L.targetBaris(rg, L.pondokHalaqahDok(h) ?? (list.isEmpty ? null : pondokSantri(list.first)));
    final data = [for (final s in list) (s, rh.kosong ? (juz: '—', jumlah: '—', dari: '—', sampai: '—', ket: '', baris: 0) : ziyadahLaporan(s, rh.dari, rh.sampai, tg.baris))];
    final quran = [for (final (_, z) in data) if (z.juz != 'Tahsin') z], tot = quran.fold<int>(0, (n, z) => n + z.baris), capai = quran.where((z) => z.baris >= tg.baris).length;
    final info = [('Pengampu', '${g?['nama'] ?? '—'}'), ('Periode', periode), ('Halaqah', '${h['nama']}'.replaceFirst(RegExp(r'^Halaqah\s*'), '')), ('Jumlah santri', '${list.length} santri')];
    final ttdGuru = g == null ? null : await gambarTtd('${g['id']}');
    pw.Widget sel((String, String) x) => pw.Expanded(
          child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [pw.SizedBox(width: 24 * mm, child: t(x.$1, 9, w: _abu)), t(':  ', 9), pw.Expanded(child: t(x.$2, 9, tebal: true))]),
        );
    doc.addPage(pw.MultiPage(
      maxPages: 200,
      pageTheme: const pw.PageTheme(pageFormat: PdfPageFormat.a4, margin: pw.EdgeInsets.fromLTRB(14 * mm, 0, 14 * mm, 6 * mm)),
      header: (_) => pw.Container(height: 34 * mm, alignment: pw.Alignment.topCenter, child: pw.Image(alat.kop, height: 30 * mm)),
      footer: (c) => pw.Container(
        margin: const pw.EdgeInsets.only(top: 8),
        padding: const pw.EdgeInsets.only(top: 4),
        decoration: const pw.BoxDecoration(border: pw.Border(top: pw.BorderSide(color: _kencana, width: 2))),
        child: pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [t("Kampung Qur'an Al Muawanah · $judul", 7, w: _abu), t('Halaman ${c.pageNumber} dari ${c.pagesCount}', 7, w: _abu)]),
      ),
      build: (_) => [
        pw.Center(child: t(judul.toUpperCase(), 13, tebal: true, rata: pw.TextAlign.center)),
        pw.Center(child: pw.Container(margin: const pw.EdgeInsets.only(top: 4, bottom: 10), width: 30 * mm, height: 1.2 * mm, color: _kencana)),
        for (var i = 0; i < info.length; i += 2) pw.Padding(padding: const pw.EdgeInsets.only(bottom: 3), child: pw.Row(children: [sel(info[i]), pw.SizedBox(width: 8), sel(info[i + 1])])),
        pw.SizedBox(height: 6),
        if (data.isEmpty)
          t('Belum ada santri di halaqah ini.', 9, w: _abu)
        else
          pw.TableHelper.fromTextArray(
            headers: const ['No', 'Nama Santri', 'Juz Ziyadah', 'Jumlah Ziyadah', 'Dari', 'Sampai', 'Keterangan'],
            data: [for (final (i, (s, z)) in data.indexed) ['${i + 1}', '${s['nama']}', z.juz, z.jumlah, z.dari, z.sampai, z.ket]],
            border: pw.TableBorder.all(color: const PdfColor.fromInt(0xFF87988F), width: .5),
            headerStyle: pw.TextStyle(fontSize: 8.2, color: PdfColors.white, fontWeight: pw.FontWeight.bold),
            headerDecoration: const pw.BoxDecoration(color: _hijau),
            headerAlignment: pw.Alignment.centerLeft,
            cellStyle: const pw.TextStyle(fontSize: 8.2, color: _tinta),
            cellPadding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 5),
            cellAlignment: pw.Alignment.centerLeft,
            cellAlignments: const {0: pw.Alignment.center},
            oddRowDecoration: const pw.BoxDecoration(color: PdfColor.fromInt(0xFFF4F9F6)),
            columnWidths: const {0: pw.FixedColumnWidth(9 * mm), 1: pw.FixedColumnWidth(37 * mm), 2: pw.FixedColumnWidth(17 * mm), 3: pw.FixedColumnWidth(27 * mm), 4: pw.FixedColumnWidth(28 * mm), 5: pw.FixedColumnWidth(28 * mm), 6: pw.FlexColumnWidth()},
            textStyleBuilder: (i, d, r) => r > 0 && (i == 1 || i == 6 && RegExp('lulus|siap|tercapai', caseSensitive: false).hasMatch('$d'))
                ? pw.TextStyle(fontSize: 8.2, color: i == 6 ? _hijau : _tinta, fontWeight: pw.FontWeight.bold)
                : null,
          ),
        if (quran.isNotEmpty)
          pw.Padding(
            padding: const pw.EdgeInsets.only(top: 8),
            child: t('Total ziyadah: ${jumlahTeks(tot)} · rata-rata ${fmtAngka(tot / 15 / quran.length)} halaman per santri · target ${fmtAngka(tg.hal)} halaman (${tg.hari} hari aktif) per santri, tercapai oleh $capai dari ${quran.length} santri.', 8.2, w: _abu),
          ),
        pw.Padding(
          padding: const pw.EdgeInsets.only(top: 14),
          child: pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
            wadir != null && wadir['id'] != g?['id'] ? kotakTtd(gambar: ttdWadir, nama: '${wadir['nama']}', jabatan: 'Wadir Tahfidz', atas: 'Mengetahui,') : pw.SizedBox(width: 70 * mm),
            kotakTtd(gambar: ttdGuru, nama: '${g?['nama'] ?? '( ............................ )'}', jabatan: 'Pengampu Halaqah', atas: tempatTanggal(akhir)),
          ]),
        ),
      ],
    ));
  }
  return doc.save();
}
