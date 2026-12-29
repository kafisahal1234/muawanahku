// Ziyadah, murojaah, manzil, dan tasmi', susunannya mengikuti src/s_tahfidz.js. Koreksi tetap lewat web.
import 'package:flutter/services.dart';

import 'absen.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_koreksi.dart';
import 'material.dart';
import 'rencana.dart';
import 'tahfidz.dart';
import 'waktu.dart';
import 'tema.dart';

const judulSetor = {'ziyadah': 'Ziyadah', 'murojaah': 'Murojaah', 'manzil': 'Manzil', 'tasmi': 'Tasmi\''};

String get hariIni => ymd(Data.sekarang());
DateTime _tgl(String s) => DateTime.parse('${s}T00:00:00Z');
String tglPanjang(String s) => tglRingkas(_tgl(s));
String _tglPendek(String s) => tglPendek(_tgl(s));

/// Alasan layar ini tertutup hari ini; null = terbuka.
String? tertutup(Tahfidz t, String jenis) {
  final h = t.halaqah, k = h.kalender;
  final libur = liburTotal(hariIni, h.pondok, k);
  if (libur != null) return '$libur · semua kegiatan libur, jadi isian ini ditutup.';
  if (jenis == 'ziyadah' && tanggalZiyadah(hariIni, h.pondok, k).isEmpty) return 'Tidak ada halaqah hari ini, jadi tidak ada ziyadah.';
  if (jenis == 'murojaah' && (sabtu(hariIni) || !adaHalaqah(hariIni, h.pondok, k))) {
    return sabtu(hariIni) ? 'Hari Sabtu khusus manzil, tidak ada murojaah.' : 'Tidak ada halaqah hari ini, jadi tidak ada murojaah.';
  }
  return null;
}

Widget _pil(Dok? r) => r == null
    ? const Pil('Belum', nada: 'muted')
    : r['lulus'] == true
        ? Pil('Lulus · ${r['nilai']}')
        : Pil('Ulang · ${r['nilai']}', nada: 'red');

String inisial(String n) => n.trim().split(RegExp(r'\s+')).take(2).map((k) => k.isEmpty ? '' : k[0]).join().toUpperCase();

class Baris extends StatelessWidget {
  const Baris({super.key, required this.nama, required this.sub, this.kanan, this.ketuk});
  final String nama, sub;
  final Widget? kanan;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: ketuk,
        child: Container(
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Wg(0xFFEEF2EF)))),
          child: Row(children: [
            CircleAvatar(radius: 20, backgroundColor: const Wl(0xFFEAF3EE), child: Text(inisial(nama), style: const TextStyle(color: hijauTeks, fontSize: 14, fontWeight: FontWeight.w700))),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(nama, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                Text(sub, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: redup)),
              ]),
            ),
            if (kanan != null) kanan!,
            if (ketuk != null) const Icon(Icons.chevron_right, size: 18, color: Color(0xFF9AB0A5)),
          ]),
        ),
      );
}

/// Dasar layar yang memuat data tahfidz halaqah.
mixin _Muat<W extends StatefulWidget> on State<W> {
  Tahfidz? t;
  String galat = '';
  bool memuat = true;
  String get idGuru;
  String? get halaqah => null; // halaqah ustadz yang sedang digantikan
  String? get santriIni => null;
  void sesudahMuat() {}

  Future<void> muat() async {
    try {
      t = await Data.muatTahfidz(idGuru, halaqah: halaqah, sid: santriIni);
      galat = t == null ? 'Akun ini belum memegang halaqah. Kalau Anda menggantikan ustadz lain, tugasnya ada di Beranda pada Tugas hari ini.' : '';
      if (t != null) sesudahMuat();
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  @override
  void initState() {
    super.initState();
    muat();
  }

  Widget kerangka(String judul, String? sub, List<Widget> Function() isi, {Widget? bawahKepala, Widget? tombol, String? bantuan}) => Scaffold(
        body: Column(children: [
          Kepala(judul: judul, sub: sub, bawah: bawahKepala, bantuan: bantuan),
          Expanded(
            child: memuat
                ? const Center(child: CircularProgressIndicator())
                : ListView(padding: const EdgeInsets.fromLTRB(12, 14, 12, 12), children: galat.isNotEmpty ? [Kartu(anak: [Text(galat)])] : isi()),
          ),
        ]),
        bottomNavigationBar: tombol == null ? null : SafeArea(child: Padding(padding: const EdgeInsets.fromLTRB(12, 10, 12, 10), child: tombol)),
      );
}

class DaftarSetor extends StatefulWidget {
  const DaftarSetor({super.key, required this.jenis, required this.idGuru, required this.namaGuru, this.halaqah});
  final String jenis, idGuru, namaGuru;
  final String? halaqah;

  @override
  State<DaftarSetor> createState() => _DaftarSetorState();
}

class _DaftarSetorState extends State<DaftarSetor> with _Muat<DaftarSetor> {
  String? tanggal;
  @override
  String get idGuru => widget.idGuru;
  @override
  String? get halaqah => widget.halaqah;

  Future<void> _buka(SantriHafalan s, {int? juz, String? pekan}) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => InputSetor(jenis: widget.jenis, idGuru: widget.idGuru, namaGuru: widget.namaGuru, sid: s.santri.id, tanggal: tanggal, juz: juz, pekan: pekan)));
    if (mounted) muat();
  }

  @override
  Widget build(BuildContext context) {
    final j = widget.jenis, x = t;
    final judul = judulSetor[j]!;
    if (x == null || tertutup(x, j) != null) {
      return kerangka(judul, x == null ? null : tglPanjang(hariIni), () => [Kartu(anak: [Text(tertutup(x!, j)!)])]);
    }
    final pilih = j == 'ziyadah' ? tanggalZiyadah(hariIni, x.halaqah.pondok, x.halaqah.kalender) : <String>[hariIni];
    final tgl = pilih.contains(tanggal) ? tanggal! : pilih.first;
    tanggal = tgl;
    if (j == 'manzil') return _manzil(x);
    if (j == 'tasmi') return _tasmi(x);

    Dok? terakhir(SantriHafalan s) => s.setoran.where((r) => r['jenis'] == j && r['tanggal'] == tgl).lastOrNull;
    bool selesai(SantriHafalan s) {
      final r = terakhir(s);
      return r != null && (j == 'murojaah' || r['lulus'] != false);
    }

    final iqra = [if (j == 'ziyadah') for (final s in x.santri) if (s.iqra && s.h.selesai.isEmpty && s.h.baris == 0 && !s.setoran.any((r) => r['jenis'] == 'ziyadah')) s];
    final data = [for (final s in x.santri) if (!iqra.contains(s)) s];
    final belum = [for (final s in data) if (!selesai(s)) s];
    final sudah = [for (final s in data) if (selesai(s)) s];
    return kerangka(
      tgl == hariIni ? judul : '$judul susulan',
      '${x.halaqah.nama} · ${tglPanjang(tgl)} · ${sudah.length}/${x.santri.length} sudah setor',
      () => [
        Kartu(judul: 'Belum setor (${belum.length})', anak: [
          if (belum.isEmpty) Text('Semua santri sudah setor ${judul.toLowerCase()}. Alhamdulillah.'),
          for (final s in belum)
            Baris(
              key: Key('santri-${s.santri.id}'),
              nama: s.santri.nama,
              sub: j == 'ziyadah' ? posLabel(s.h.aktif, s.h.baris) : 'Hafal ${s.h.jumlah}',
              kanan: terakhir(s) != null
                  ? _pil(terakhir(s))
                  : (j == 'ziyadah' && kunciZiyadah(s.h, s.setoran, tgl, hariIni)?.sudah == false ? const Pil('Terkunci', nada: 'gold') : _pil(null)),
              ketuk: () => _buka(s),
            ),
        ]),
        if (sudah.isNotEmpty)
          Kartu(judul: 'Sudah setor (${sudah.length})', anak: [
            for (final s in sudah)
              Baris(
                key: Key('sudah-${s.santri.id}'),
                nama: s.santri.nama,
                sub: j == 'ziyadah'
                    ? '${terakhir(s)!['baris']} baris · ${posLabel((terakhir(s)!['juz'] as num).toInt(), (terakhir(s)!['sesudah'] as num).toInt())}'
                    : 'Juz ${terakhir(s)!['juz']}',
                kanan: _pil(terakhir(s)),
                ketuk: () => _buka(s),
              ),
            const Padding(padding: EdgeInsets.only(top: 8), child: Text('Salah input? Ketuk nama santri, lalu pilih di Riwayat.', style: TextStyle(fontSize: 13, color: redup))),
          ]),
        if (iqra.isNotEmpty)
          Kartu(judul: 'Masih belajar Iqro\' (${iqra.length})', anak: [
            for (final s in iqra) Baris(nama: s.santri.nama, sub: 'Hafalan ${s.h.jumlah}', ketuk: () => _buka(s)),
          ]),
      ],
      bantuan: 'setorList',
      bawahKepala: pilih.length > 1 ? Pilihan(nilai: tgl, butir: {for (final p in pilih) p: p == hariIni ? 'Hari ini' : (p == tambahHari(hariIni, -1) ? 'Kemarin' : _tglPendek(p))}, ganti: (v) => setState(() => tanggal = v)) : null,
    );
  }

  Widget _manzil(Tahfidz x) {
    final wk = awalPekan(hariIni), lalu = tambahHari(wk, -7);
    final baris = <Widget>[];
    for (final s in x.santri) {
      for (final (pekan, wajib) in [(lalu, true), (wk, false)]) {
        final m = manzilPekan(s.setoran, pekan);
        if (m == null || (wajib && m.lulus)) continue;
        baris.add(Baris(
          key: Key('santri-${s.santri.id}'),
          nama: s.santri.nama,
          sub: 'Juz ${m.juz} · ${rentangAyat(m.juz, m.dari, m.sampai)} · ${m.baris} baris',
          kanan: m.lulus
              ? Pil('Lulus ${m.nilai}')
              : m.setor.isNotEmpty
                  ? Pil('Ulang ${m.nilai}', nada: 'red')
                  : Pil(wajib ? 'Pekan lalu' : 'Setor', nada: wajib ? 'red' : 'gold'),
          ketuk: () => _buka(s, pekan: pekan),
        ));
      }
    }
    return kerangka(bantuan: 'manzilList', 'Manzil', 'Pekan ${_tglPendek(wk)} – ${_tglPendek(tambahHari(wk, 5))} · rekap ziyadah Senin–Jumat', () => [
          const Padding(padding: EdgeInsets.only(bottom: 10), child: Text('Rentang manzil otomatis dari ziyadah Senin–Jumat. Belum lulus = ziyadah pekan depan terkunci.', style: TextStyle(fontSize: 13, color: redup))),
          Kartu(judul: 'Daftar manzil', anak: baris.isEmpty ? [const Text('Belum ada ziyadah pekan ini, jadi belum ada manzil.')] : baris),
        ]);
  }

  Widget _tasmi(Tahfidz x) {
    final siap = [for (final s in x.santri) if (s.h.siapTasmi) s];
    final tunda = [for (final s in x.santri) if (s.h.belumTasmi.isNotEmpty) s];
    return kerangka(bantuan: 'tasmiList', 'Tasmi\'', 'Halaqah ${widget.namaGuru} · ${siap.length} santri siap tasmi\'', () => [
          Kartu(judul: 'Siap tasmi\'', anak: [
            if (siap.isEmpty) const Text('Belum ada santri yang menyelesaikan juz. Coba input ziyadah sampai akhir juz.'),
            for (final s in siap)
              Baris(key: Key('santri-${s.santri.id}'), nama: s.santri.nama, sub: 'Selesai Juz ${s.h.aktif} · ${s.h.total} dari ${s.h.total} baris', kanan: const Pil('Siap', nada: 'gold'), ketuk: () => _buka(s)),
          ]),
          if (tunda.isNotEmpty)
            Kartu(judul: 'Belum tasmi\' (dilewati)', anak: [
              for (final s in tunda)
                Baris(nama: s.santri.nama, sub: 'Juz ${s.h.belumTasmi.join(', ')} belum ditasmi\'', kanan: const Pil('Susulan', nada: 'blue'), ketuk: () => _buka(s, juz: s.h.belumTasmi.first)),
            ]),
          RiwayatSetoran(
            judul: 'Riwayat tasmi\' halaqah · ketuk untuk koreksi',
            kosong: 'Belum ada tasmi\'.',
            baris: [
              for (final (s, r) in ([for (final s in x.santri) for (final r in s.setoran) if (r['jenis'] == 'tasmi') (s, r)]..sort((a, b) => ((b.$2['ts'] as num?) ?? 0).compareTo((a.$2['ts'] as num?) ?? 0))).take(15))
                (s.santri.nama, 'Juz ${r['juz']} · ${tglPanjang('${r['tanggal']}')}', r, () async {
                  await bukaKoreksi(context, s, r, idGuru: widget.idGuru, namaGuru: widget.namaGuru);
                  if (mounted) await muat();
                })
            ],
          ),
        ]);
  }
}

/// Deret pilihan di kepala hijau.
class Pilihan extends StatelessWidget {
  const Pilihan({super.key, required this.nilai, required this.butir, required this.ganti});
  final String nilai;
  final Map<String, String> butir;
  final ValueChanged<String> ganti;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.fromLTRB(12, 4, 12, 8),
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(color: hijauTua, borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          for (final e in butir.entries)
            Expanded(
              child: InkWell(
                onTap: () => ganti(e.key),
                child: Container(
                  height: 38,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: e.key == nilai ? Warna.kartu : null, borderRadius: BorderRadius.circular(9)),
                  child: Text(e.value, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: e.key == nilai ? hijauTeks : const Color(0xFFD7EBDF))),
                ),
              ),
            ),
        ]),
      );
}

/// Tombol − angka + seperti di web; angkanya bisa diketik.
class Penghitung extends StatefulWidget {
  const Penghitung({super.key, required this.nilai, required this.min, required this.maks, required this.ganti, this.ringkas = false});
  final bool ringkas; // dua berdampingan
  final int nilai, min, maks;
  final ValueChanged<int> ganti;

  @override
  State<Penghitung> createState() => _PenghitungState();
}

class _PenghitungState extends State<Penghitung> {
  late final isian = TextEditingController(text: '${widget.nilai}');

  @override
  void didUpdateWidget(Penghitung lama) {
    super.didUpdateWidget(lama);
    if ((int.tryParse(isian.text) ?? 0) != widget.nilai) isian.text = '${widget.nilai}';
  }

  @override
  void dispose() {
    isian.dispose();
    super.dispose();
  }

  Widget _tombol(IconData ikon, String nama, int tambah) => Material(
        color: const Wl(0xFFE3F2E9),
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () => widget.ganti((widget.nilai + tambah).clamp(widget.min, widget.maks)),
          child: SizedBox(width: widget.ringkas ? 44 : 50, height: widget.ringkas ? 48 : 52, child: Icon(ikon, color: hijauTeks, semanticLabel: nama)),
        ),
      );

  @override
  Widget build(BuildContext context) => Row(children: [
        _tombol(Icons.remove, 'Kurangi', -1),
        SizedBox(width: widget.ringkas ? 5 : 8),
        Expanded(
          child: TextField(
            controller: isian,
            textAlign: TextAlign.center,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Wt(0xFF0B3D27)),
            decoration: InputDecoration(
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 12),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Wg(0xFFCFE0D6), width: 2)),
              focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: emas, width: 2)),
            ),
            onChanged: (v) => widget.ganti((int.tryParse(v) ?? widget.min).clamp(widget.min, widget.maks)),
          ),
        ),
        SizedBox(width: widget.ringkas ? 5 : 8),
        _tombol(Icons.add, 'Tambah', 1),
      ]);
}

class InputSetor extends StatefulWidget {
  const InputSetor({super.key, required this.jenis, required this.idGuru, required this.namaGuru, required this.sid, this.tanggal, this.juz, this.pekan, this.edit});
  final Dok? edit; // setoran yang sedang dikoreksi
  final String jenis, idGuru, namaGuru, sid;
  final String? tanggal, pekan;
  final int? juz;

  @override
  State<InputSetor> createState() => _InputSetorState();
}

class _InputSetorState extends State<InputSetor> with _Muat<InputSetor> {
  int baris = 0, salah = 0, dari = 1, sampai = 5;
  int? juz;
  final salahJenis = <String>[];
  late final penguji = TextEditingController(text: widget.namaGuru);
  final catatan = TextEditingController();
  bool menyimpan = false;

  @override
  String get idGuru => widget.idGuru;
  @override
  String? get santriIni => widget.sid;

  Dok? get ed => widget.edit;

  @override
  void initState() {
    super.initState();
    final e = ed;
    if (e == null) return;
    int angka(String k, [int d = 0]) => (e[k] as num?)?.toInt() ?? d;
    baris = angka('baris');
    salah = angka('salah');
    salahJenis.addAll([...?(e['salahJenis'] as List?)?.map((x) => '$x')]);
    juz = angka('juz');
    dari = angka('halDari', 1);
    sampai = angka('halSampai', 5);
    if (e['penguji'] != null) penguji.text = '${e['penguji']}';
    catatan.text = '${e['catatan'] ?? ''}';
  }

  @override
  void dispose() {
    penguji.dispose();
    catatan.dispose();
    super.dispose();
  }

  SantriHafalan? get s => t?.santri.where((x) => x.santri.id == widget.sid).firstOrNull;

  Future<Rencana?>? _rencana;

  Widget _kartuRencana(SantriHafalan x) => FutureBuilder<Rencana?>(
        future: _rencana ??= x.iqra ? Future.value() : Data.muatRencana(t!.halaqah, x),
        builder: (context, isi) {
          final r = isi.data;
          if (r == null) return const SizedBox.shrink();
          return Kartu(judul: 'Rencana pekan ini', kanan: TextButton(
            key: const Key('ubah-rencana'),
            style: TextButton.styleFrom(minimumSize: const Size(44, 30), padding: EdgeInsets.zero),
            onPressed: () async {
              await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarRencana(santri: x, rencana: r)));
              if (mounted) setState(() => _rencana = null);
            },
            child: const Text('Ubah', style: TextStyle(fontWeight: FontWeight.w700)),
          ), anak: [
            Row(children: [
              const Expanded(child: Text('Ziyadah', style: TextStyle(fontSize: 13.5, color: redup))),
              Text.rich(TextSpan(children: [
                TextSpan(text: fmtBaris(r.dapat), style: const TextStyle(fontWeight: FontWeight.w700, color: tinta)),
                TextSpan(text: ' dari ${fmtBaris(r.baris)}', style: const TextStyle(fontSize: 13, color: redup)),
              ]), style: const TextStyle(fontSize: 13.5)),
            ]),
            const SizedBox(height: 7),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(value: r.bagian, minHeight: 7, color: r.bagian >= 1 ? const Wt(0xFF16A063) : const Color(0xFFD9A441), backgroundColor: const Wl(0xFFE3ECE7)),
            ),
            if (r.murojaah.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Wrap(spacing: 7, runSpacing: 7, crossAxisAlignment: WrapCrossAlignment.center, children: [
                  const Text('Murojaah', style: TextStyle(fontSize: 13.5, color: redup)),
                  for (final j in r.murojaah)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                      decoration: BoxDecoration(color: r.sudah.contains(j) ? const Wl(0xFFE3F4EA) : const Wl(0xFFEEF2F0), borderRadius: BorderRadius.circular(9)),
                      child: Text('${r.sudah.contains(j) ? '✓ ' : ''}Juz $j', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: r.sudah.contains(j) ? const Wt(0xFF0B6B43) : const Wt(0xFF35473D))),
                    ),
                ]),
              ),
          ]);
        },
      );

  Widget _kepalaSantri(SantriHafalan s) => Kartu(anak: [
        Row(children: [
          CircleAvatar(radius: 24, backgroundColor: const Wl(0xFFEAF3EE), child: Text(inisial(s.santri.nama), style: const TextStyle(color: hijauTeks, fontWeight: FontWeight.w700))),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(s.santri.nama, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
              Text('Kelas ${s.santri.kelas} · total hafalan ${s.h.jumlah}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: redup)),
            ]),
          ),
          Pil('Juz ${s.h.aktif}', nada: 'gold'),
        ]),
      ]);

  Widget _cepat(String teks, VoidCallback ketuk) => InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: ketuk,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: const Wg(0xFFC9D7CE), width: 1.5)),
          child: Text(teks, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: tinta)),
        ),
      );
  Widget _label(String x) => Padding(padding: const EdgeInsets.only(top: 6, bottom: 6), child: Text(x, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)));
  Widget _kecil(String x) => Padding(padding: const EdgeInsets.only(top: 6), child: Text(x, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: redup)));
  Widget _kv(String a, String b) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Text(a, style: const TextStyle(fontSize: 14, color: redup)),
          const SizedBox(width: 12),
          Expanded(child: Text(b, textAlign: TextAlign.right, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
        ]),
      );
  Widget _kunci(String x) => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: const Wl(0xFFFBEFD5), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [const Icon(Icons.lock_outline, size: 20, color: Wt(0xFF6E4700)), const SizedBox(width: 10), Expanded(child: Text(x, style: const TextStyle(color: Wt(0xFF6E4700), fontWeight: FontWeight.w600)))]),
      );

  List<Widget> _penilaian(String keterangan, bool lulus) => [
        _label('Jumlah kesalahan'),
        Penghitung(key: const Key('salah'), nilai: salah, min: 0, maks: 34, ganti: (v) => setState(() => salah = v)),
        if (salah > 0) ...[
          _label('Jenis kesalahan (boleh lebih dari satu)'),
          Wrap(spacing: 6, children: [
            for (final (k, n) in jenisSalah)
              FilterChip(label: Text(n), selected: salahJenis.contains(k), onSelected: (v) => setState(() => v ? salahJenis.add(k) : salahJenis.remove(k))),
          ]),
        ],
        Container(
          margin: const EdgeInsets.only(top: 10),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: lulus ? const [Color(0xFF0E8F52), Color(0xFF0B5D3B)] : const [Color(0xFFD9473C), Color(0xFFA8231B)]),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Row(children: [
            Expanded(child: Text(keterangan, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFFE3F5EA)))),
            Text('${nilaiDari(salah)}', key: const Key('nilai'), style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w700, color: Colors.white)),
          ]),
        ),
      ];

  Future<void> _simpan(String awalan, Map<String, dynamic> isi, bool Function(Hafalan, List<Dok>) boleh, String pesan) async {
    setState(() => menyimpan = true);
    final tampil = ScaffoldMessenger.of(context);
    var hasil = pesan;
    var tutup = false;
    try {
      tutup = await Data.simpanSetoran(s!, awalan, {
        ...isi,
        'salah': salah,
        if (salah > 0 && salahJenis.isNotEmpty) 'salahJenis': [...salahJenis],
        'nilai': nilaiDari(salah),
        'lulus': nilaiDari(salah) >= kkm,
        'guru': widget.idGuru,
      }, boleh);
      if (!tutup) {
        hasil = 'Data santri ini sudah berubah (mungkin diisi lewat web). Isian Anda tidak disimpan.';
        await muat();
      }
    } catch (e) {
      debugPrint('$e');
      hasil = 'Belum tersimpan. Periksa internet lalu coba lagi.';
    }
    if (!mounted) return;
    setState(() => menyimpan = false);
    tampil.showSnackBar(SnackBar(content: Text(hasil), behavior: SnackBarBehavior.floating));
    if (tutup) Navigator.of(context).pop();
  }

  Future<void> _ubah(Map<String, dynamic> isi, String ket, String pesan) async {
    setState(() => menyimpan = true);
    final tampil = ScaffoldMessenger.of(context);
    final e = ed!;
    var hasil = pesan;
    var tutup = false;
    try {
      tutup = await Data.koreksiSetoran(s!, e, {
        ...isi,
        'santri': e['santri'],
        'salah': salah,
        if (salah > 0 && salahJenis.isNotEmpty) 'salahJenis': [...salahJenis],
        'nilai': nilaiDari(salah),
        'lulus': nilaiDari(salah) >= kkm,
        'guru': e['guru'],
        'ts': e['ts'],
        'diubah': {'oleh': widget.idGuru, 'ts': DateTime.now().millisecondsSinceEpoch},
      }, ket);
      if (!tutup) hasil = 'Data ini sudah berubah atau ada setoran yang lebih baru. Koreksi tidak disimpan.';
    } catch (x) {
      debugPrint('$x');
      hasil = 'Belum tersimpan. Periksa internet lalu coba lagi.';
    }
    if (!mounted) return;
    setState(() => menyimpan = false);
    tampil.showSnackBar(SnackBar(content: Text(hasil), behavior: SnackBarBehavior.floating));
    if (tutup) Navigator.of(context).pop();
  }

  Future<void> _lewati(SantriHafalan x, int? nx) async {
    final z = x.h.aktif;
    final ya = await tanyaYa(context, 'Lewati tasmi\' Juz $z?',
        'Santri bisa lanjut ziyadah Juz ${nx ?? 'berikutnya'}. Juz $z tetap tercatat "belum tasmi\'" dan bisa ditasmi\' kapan saja dari menu Tasmi\'.', 'Ya, lewati dulu');
    if (!ya || !mounted) return;
    final tampil = ScaffoldMessenger.of(context);
    var tutup = false;
    var hasil = 'Juz $z dilewati dulu';
    try {
      tutup = await Data.lewatiTasmi(x, hariIni, widget.idGuru, 'Lewati tasmi\' ${x.santri.nama} Juz $z');
      if (!tutup) hasil = 'Data santri ini sudah berubah. Buka lagi layarnya.';
    } catch (e) {
      debugPrint('$e');
      hasil = 'Belum tersimpan. Periksa internet lalu coba lagi.';
    }
    if (!mounted) return;
    tampil.showSnackBar(SnackBar(content: Text(hasil), behavior: SnackBarBehavior.floating));
    if (tutup) Navigator.of(context).pop();
  }

  /// Koreksi dibuka dari riwayat, lalu data dibaca ulang.
  Future<void> _koreksi(SantriHafalan x, Dok r) async {
    await bukaKoreksi(context, x, r, idGuru: widget.idGuru, namaGuru: widget.namaGuru);
    if (mounted) await muat();
  }

  Widget _riwayat(SantriHafalan x, String jenis) => RiwayatSetoran(
        judul: 'Riwayat $jenis · ketuk untuk koreksi',
        kosong: jenis == 'ziyadah' ? 'Belum ada setoran ziyadah.' : 'Belum ada murojaah.',
        baris: [
          for (final r in x.setoran.where((r) => r['jenis'] == jenis).toList().reversed.take(6))
            (
              jenis == 'ziyadah' ? '${r['baris']} baris · ${_tglPendek('${r['tanggal']}')}' : 'Juz ${r['juz']} · hal. ${r['halDari']}–${r['halSampai']}',
              jenis == 'ziyadah' ? posLabel((r['juz'] as num).toInt(), (r['sesudah'] as num).toInt()) : tglPanjang('${r['tanggal']}'),
              r,
              () => _koreksi(x, r),
            )
        ],
      );

  Widget _tombol(String teks, VoidCallback? ketuk) => FilledButton.icon(
        key: const Key('simpan'),
        onPressed: menyimpan ? null : ketuk,
        icon: const Icon(Icons.check, size: 19),
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
        label: Text(teks, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
      );

  @override
  Widget build(BuildContext context) {
    final judul = widget.jenis == 'manzil' ? 'Setor Manzil' : widget.jenis == 'tasmi' ? 'Tasmi\'' : '${ed != null ? 'Koreksi' : 'Input'} ${judulSetor[widget.jenis]}';
    final x = s;
    if (x == null || (ed == null && tertutup(t!, widget.jenis) != null)) {
      return kerangka(judul, null, () => [Kartu(anak: [Text(t == null ? galat : tertutup(t!, widget.jenis) ?? 'Santri tidak ditemukan.')])]);
    }
    return switch (widget.jenis) { 'ziyadah' => _ziyadah(x), 'murojaah' => _murojaah(x), 'manzil' => _manzil(x), _ => _tasmi(x) };
  }

  Widget _ziyadah(SantriHafalan x) {
    // saat koreksi, posisi dihitung tanpa setoran yang dikoreksi
    final h = ed == null ? x.h : hafalan(x.awal, [for (final r in x.setoran) if (r['id'] != ed!['id']) r]), k = t!.halaqah.kalender;
    final pilih = ed != null ? const <String>[] : tanggalZiyadah(hariIni, t!.halaqah.pondok, k);
    final tgl = ed != null ? '${ed!['tanggal']}' : (pilih.contains(widget.tanggal) ? widget.tanggal! : pilih.first);
    final susul = ed == null && tgl != hariIni;
    final kunci = ed != null ? null : kunciZiyadah(h, x.setoran, tgl, hariIni);
    final sisa = h.total - h.baris;
    final n = baris.clamp(0, sisa);
    final lulus = nilaiDari(salah) >= kkm;
    final sesi = susul ? 'Susulan' : namaSesiSekarang(hariIni, Data.sekarang().hour, k);
    Future<void> simpan() async {
      final ya = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Simpan setoran?'),
          content: Text('${x.santri.nama}: $n baris, $salah kesalahan, nilai ${nilaiDari(salah)}.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Batal')),
            FilledButton(key: const Key('ya'), onPressed: () => Navigator.pop(c, true), child: const Text('Simpan')),
          ],
        ),
      );
      if (ya != true) return;
      if (ed != null) {
        await _ubah(
          {'jenis': 'ziyadah', 'tanggal': tgl, 'sesi': ed!['sesi'], 'juz': h.aktif, 'sebelum': h.baris, 'sesudah': lulus ? h.baris + n : h.baris, 'baris': n},
          'Koreksi ziyadah ${x.santri.nama}: ${ed!['baris']}→$n baris, salah ${ed!['salah']}→$salah',
          'Tersimpan. Posisi baru ${posLabel(h.aktif, lulus ? h.baris + n : h.baris)}',
        );
        return;
      }
      await _simpan(
        'z',
        {'jenis': 'ziyadah', 'tanggal': tgl, 'sesi': sesi, 'juz': h.aktif, 'sebelum': h.baris, 'sesudah': lulus ? h.baris + n : h.baris, 'baris': n, if (susul) 'susulan': true, if (susul) 'oleh': widget.idGuru},
        (baru, daftar) => baru.aktif == h.aktif && baru.baris == h.baris && kunciZiyadah(baru, daftar, tgl, hariIni) == null,
        !lulus ? 'Nilai ${nilaiDari(salah)}, di bawah KKM. Tercatat belum lulus.' : h.baris + n >= h.total ? 'Juz ${h.aktif} selesai! Nama santri masuk menu Tasmi\'.' : 'Tersimpan. Posisi baru ${posLabel(h.aktif, h.baris + n)}',
      );
    }

    return kerangka(
      bantuan: 'ziyadah',
      ed != null ? 'Koreksi Ziyadah' : (susul ? 'Ziyadah Susulan' : 'Input Ziyadah'),
      ed != null ? 'Setoran ${tglPanjang(tgl)} · ${ed!['sesi'] ?? ''}' : '${widget.namaGuru} · ${susul ? 'untuk ${_tglPendek(tgl)}' : '$sesi · ${tglPanjang(hariIni)}'}',
      () => [
        _kepalaSantri(x),
          _kartuRencana(x),
        if (kunci != null)
          _kunci(kunci.alasan)
        else ...[
          Kartu(judul: susul ? 'Setoran susulan · ${_tglPendek(tgl)}' : 'Setoran hari ini', anak: [
            _kv('Posisi terakhir', posLabel(h.aktif, h.baris)),
            _label('Jumlah baris ziyadah'),
            Penghitung(key: const Key('baris'), nilai: n, min: 0, maks: sisa, ganti: (v) => setState(() => baris = v)),
            const SizedBox(height: 8),
            Wrap(spacing: 6, runSpacing: 6, children: [
              for (final q in const [5, 10, 15, 30, 50])
                if (q <= sisa) _cepat('$q baris', () => setState(() => baris = q)),
              _cepat('Sampai akhir juz', () => setState(() => baris = sisa)),
            ]),
            _kecil('Ketik langsung angkanya. Sisa Juz ${h.aktif}: $sisa baris (1 halaman = 15 baris).'),
            Container(
              margin: const EdgeInsets.only(top: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Wl(0xFFEAF3EE), borderRadius: BorderRadius.circular(12)),
              child: Row(children: [
                const Text('Posisi baru', style: TextStyle(fontSize: 13)),
                Expanded(child: Text(n > 0 ? (lulus ? posLabel(h.aktif, h.baris + n) : 'Tidak maju') : '—', textAlign: TextAlign.right, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: hijauTeks))),
              ]),
            ),
            if (n > 0) _kecil('Hafalan: ${rentangAyat(h.aktif, h.baris + 1, h.baris + n)}'),
          ]),
          Kartu(judul: 'Penilaian', kanan: const Text('tiap salah −3', style: TextStyle(fontSize: 12.5, color: redup)), anak: _penilaian('Nilai · KKM $kkm\n${lulus ? 'Lulus, posisi maju' : susul ? 'Di bawah KKM, posisi tidak maju' : 'Di bawah KKM, ulang hari ini'}', lulus)),
        ],
        if (ed == null) _riwayat(x, 'ziyadah'),
      ],
      tombol: kunci != null ? null : _tombol('Simpan setoran', n > 0 ? simpan : null),
    );
  }

  Widget _murojaah(SantriHafalan x) {
    final h = x.h;
    final opsi = [...h.selesai, if (h.baris > 0) h.aktif];
    final z = opsi.contains(juz) ? juz! : (opsi.firstOrNull ?? h.aktif);
    final maks = juzHalaman(z), d = dari.clamp(1, maks), sp = sampai.clamp(d, maks);
    final lulus = nilaiDari(salah) >= kkm;
    final sesi = namaSesiSekarang(hariIni, Data.sekarang().hour, t!.halaqah.kalender);
    return kerangka(
      bantuan: 'murojaah',
      ed != null ? 'Koreksi Murojaah' : 'Input Murojaah',
      ed != null ? 'Setoran ${tglPanjang('${ed!['tanggal']}')}' : '${widget.namaGuru} · ${tglPanjang(hariIni)}',
      () => [
        _kepalaSantri(x),
        if (opsi.isEmpty)
          const Kartu(anak: [Text('Santri belum punya hafalan lama untuk dimurojaah.')])
        else ...[
          Kartu(judul: 'Hafalan yang disetor', anak: [
            _label('Juz'),
            InputDecorator(
              decoration: InputDecoration(
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                filled: true,
                fillColor: const Wl(0xFFF7FAF8),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Wg(0xFFB9CCC1))),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<int>(value: z, isExpanded: true, items: [for (final j in opsi) DropdownMenuItem(value: j, child: Text('Juz $j'))], onChanged: (v) => setState(() {
                      juz = v;
                      dari = 1;
                      sampai = 5;
                    })),
              ),
            ),
            const SizedBox(height: 4),
            Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_label('Dari halaman'), Penghitung(ringkas: true, nilai: d, min: 1, maks: maks, ganti: (v) => setState(() => dari = v))])),
              const SizedBox(width: 10),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_label('Sampai halaman'), Penghitung(ringkas: true, nilai: sp, min: 1, maks: maks, ganti: (v) => setState(() => sampai = v))])),
            ]),
            _kecil('${sp - d + 1} halaman · ${rentangAyat(z, (d - 1) * 15 + 1, sp * 15)}'),
          ]),
          Kartu(judul: 'Penilaian', anak: _penilaian('Nilai · KKM $kkm', lulus)),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: _tombol('Simpan murojaah', () {
              final isi = {'jenis': 'murojaah', 'tanggal': ed?['tanggal'] ?? hariIni, 'sesi': ed?['sesi'] ?? sesi, 'juz': z, 'halDari': d, 'halSampai': sp};
              final pesan = lulus ? 'Murojaah tersimpan' : 'Nilai ${nilaiDari(salah)}, ulang murojaah';
              ed != null ? _ubah(isi, 'Koreksi murojaah ${x.santri.nama}', pesan) : _simpan('m', isi, (_, __) => true, pesan);
            }),
          ),
        ],
        if (ed == null) _riwayat(x, 'murojaah'),
      ],
    );
  }

  Widget _manzil(SantriHafalan x) {
    final wk = widget.pekan ?? awalPekan(hariIni);
    final m = manzilPekan(x.setoran, wk);
    final lulus = nilaiDari(salah) >= kkm;
    return kerangka(
      bantuan: 'manzil',
      'Setor Manzil',
      'Pekan ${_tglPendek(wk)} – ${_tglPendek(tambahHari(wk, 5))}',
      () => [
        if (m == null)
          const Kartu(anak: [Text('Tidak ada data manzil.')])
        else ...[
          _kepalaSantri(x),
          Kartu(judul: 'Rekap ziyadah pekan ini', anak: [
            _kv('Juz', '${m.juz}'),
            _kv('Surah dan ayat', rentangAyat(m.juz, m.dari, m.sampai)),
            _kv('Dari', posLabel(m.juz, m.dari)),
            _kv('Sampai', posLabel(m.juz, m.sampai)),
            _kv('Jumlah', '${m.baris} baris · ${m.hari} kali setor'),
          ]),
          if (m.lulus) const Kartu(anak: [Text('Manzil pekan ini sudah lulus.')]) else Kartu(judul: 'Penilaian', anak: _penilaian('Nilai · KKM $kkm\n${lulus ? 'Lulus, ziyadah terbuka' : 'Belum lulus, ziyadah terkunci'}', lulus)),
        ],
      ],
      tombol: m == null || m.lulus
          ? null
          : _tombol('Simpan manzil', () => _simpan('n', {'jenis': 'manzil', 'tanggal': hariIni, 'pekan': wk, 'juz': m.juz, 'dari': m.dari, 'sampai': m.sampai},
              (_, daftar) => manzilPekan(daftar, wk)?.lulus == false, lulus ? 'Manzil lulus, ziyadah pekan depan terbuka' : 'Nilai ${nilaiDari(salah)}, manzil diulang')),
    );
  }

  Widget _tasmi(SantriHafalan x) {
    final h = ed == null ? x.h : hafalan(x.awal, [for (final r in x.setoran) if (r['id'] != ed!['id']) r]);
    final pilihan = [if (h.siapTasmi) h.aktif, ...h.belumTasmi];
    final z = ed != null ? (ed!['juz'] as num).toInt() : pilihan.contains(juz) ? juz! : pilihan.contains(widget.juz) ? widget.juz! : (pilihan.firstOrNull ?? h.aktif);
    final susulan = z != h.aktif;
    final nx = urutanJuzBerikut(h);
    final lulus = nilaiDari(salah) >= kkm;
    return kerangka(
      bantuan: 'tasmi',
      ed != null ? 'Koreksi Tasmi\'' : 'Tasmi\'',
      'Juz $z · ${tglPanjang(ed != null ? '${ed!['tanggal']}' : hariIni)}',
      () => [
        _kepalaSantri(x),
        if (pilihan.isEmpty && ed == null)
          _kunci('Juz ${h.aktif} belum selesai (${h.baris} dari ${h.total} baris).')
        else ...[
          if (pilihan.length > 1 && ed == null)
            Kartu(judul: 'Juz yang ditasmi\'', anak: [
              Wrap(spacing: 6, children: [for (final j in pilihan) ChoiceChip(label: Text('Juz $j${j == h.aktif ? '' : ' (susulan)'}'), selected: j == z, onSelected: (_) => setState(() => juz = j))]),
            ]),
          _kunci(susulan ? 'Tasmi\' susulan Juz $z. Hafalan juz berikutnya tetap berjalan.' : 'Juz berikutnya terbuka setelah tasmi\' lulus, atau pilih "Lewati tasmi\' dulu".'),
          Kartu(judul: 'Nilai tasmi\'', anak: [
            ..._penilaian('Nilai otomatis: 100 − ($salah × 3)\n${lulus ? (susulan ? 'Lulus' : nx != null ? 'Lulus, lanjut Juz $nx' : 'Lulus, khatam') : 'Belum lulus, ulang'}', lulus),
            _label('Penguji'),
            TextField(controller: penguji),
            _label('Catatan'),
            TextField(controller: catatan, maxLines: 3, decoration: const InputDecoration(hintText: 'Misal: lancar, perhatikan mad')),
          ]),
          if (ed == null && !susulan && h.siapTasmi)
            OutlinedButton.icon(key: const Key('lewati'), onPressed: () => _lewati(x, nx), icon: const Icon(Icons.chevron_right), label: Text('Lewati tasmi\' dulu, lanjut Juz ${nx ?? 'berikutnya'}')),
        ],
      ],
      tombol: pilihan.isEmpty && ed == null
          ? null
          : _tombol('Simpan nilai tasmi\'', () => ed != null
              ? _ubah({'jenis': 'tasmi', 'tanggal': ed!['tanggal'], 'juz': z, 'penguji': penguji.text, 'catatan': catatan.text}, 'Koreksi tasmi\' ${x.santri.nama} Juz $z', 'Koreksi tasmi\' tersimpan')
              : _simpan('t', {'jenis': 'tasmi', 'tanggal': hariIni, 'juz': z, 'penguji': penguji.text, 'catatan': catatan.text},
              (baru, _) => (baru.siapTasmi && baru.aktif == z) || baru.belumTasmi.contains(z),
              lulus ? (susulan ? 'Lulus! Tasmi\' Juz $z tercatat' : nx != null ? 'Lulus! Lanjut ke Juz $nx' : 'Lulus! Khatam 30 juz') : 'Nilai ${nilaiDari(salah)}, tasmi\' diulang')),
    );
  }
}
