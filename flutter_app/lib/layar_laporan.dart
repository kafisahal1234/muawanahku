// Blok evaluasi (dipakai Laporan Berkala dan semua layar Rekap), status tindak lanjut, dan layar Laporan
// (src/s_laporan.js, src/tindak_lanjut.js).
import 'lembar_rincian.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'ai.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gerak_tampil.dart' show KerangkaMuat;
import 'layar_profil.dart' show LayarProfilSantri, LayarProfilStaf;
import 'evaluasi.dart';
import 'gaya.dart';
import 'kesantrian.dart' show aksesBap;
import 'laporan.dart';
import 'layar_asisten.dart';
import 'layar_rapat.dart';
import 'material.dart';
import 'pilih_santri.dart' show IsianPilihan;
import 'sehat.dart' show peranSehat;
import 'tema.dart';
import 'unduh.dart';

/// Koleksi yang dibaca evaluasi, menurut hak baca akun (sama dengan aturan database).
List<String> kolEvaluasi() => [
      'santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'target', 'nilaiMapel', 'silabus', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izin', 'izinGuru', 'khidmah', 'tindakLanjut',
      if (aksesBap) 'bap',
      if (Data.aktif!.peran.any(peranSehat.contains)) 'kesehatan',
      if (Data.aktif!.peran.any(const ['admin', 'mudir', 'yayasan', 'wadir_kesantrian', 'wadir_tahfidz', 'wadir_kurikulum', 'musyrif'].contains)) 'rekapPimpinan',
    ];

/// Menjalankan [tugas] satu per satu setelah layar tampil, supaya layar tidak tersendat. Hasil null = belum dihitung.
class HitungBertahap<T> extends StatefulWidget {
  const HitungBertahap({super.key, required this.tugas, required this.isi});
  final List<T Function()> tugas;
  final Widget Function(BuildContext, List<T?>) isi;

  @override
  State<HitungBertahap<T>> createState() => _HitungBertahapState<T>();
}

class _HitungBertahapState<T> extends State<HitungBertahap<T>> {
  int n = 0;

  @override
  void didUpdateWidget(HitungBertahap<T> lama) {
    super.didUpdateWidget(lama);
    if (widget.tugas.length < n) n = 0;
  }

  @override
  Widget build(BuildContext context) {
    if (n < widget.tugas.length) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() => n++);
      });
    }
    return widget.isi(context, [for (final (i, f) in widget.tugas.indexed) i < n ? f() : null]);
  }
}

Color _gg(int terang, int gelap) => Color(Tema.gelap ? gelap : terang);

const _warna = {'hijau': 'green', 'biru': 'blue', 'emas': 'gold', 'merah': 'red'};
String _nada(String n) => _warna[n] ?? 'muted';

/// Evaluasi yang dihitung sesaat setelah layar rekap tampil.
class EvaluasiRekap extends StatelessWidget {
  const EvaluasiRekap({super.key, required this.kunci, required this.jenis, required this.rg, required this.buat});
  final String kunci, jenis;
  final Rentang rg;
  final Ev Function(Rentang) buat;

  @override
  Widget build(BuildContext context) => HitungBertahap<Ev>(
        key: ValueKey('$kunci|$jenis|${rg.dari}'),
        tugas: [() => L.ingat('evr|$kunci|$jenis|${rg.dari}', () => denganLalu(buat, jenis, rg))],
        isi: (_, l) => l.first == null ? const Kartu(judul: 'Evaluasi', anak: [LinearProgressIndicator(minHeight: 3), SizedBox(height: 8), Text('Menghitung…', style: TextStyle(color: Warna.redup))]) : KartuEvaluasi(l.first!),
      );
}

/// Vonis, angka, kesimpulan, yang perlu ditindak, kabar baik, dan rincian.
class KartuEvaluasi extends StatefulWidget {
  const KartuEvaluasi(this.ev, {super.key, this.judul, this.daftar = true, this.rinci = true, this.kesimpulan = true, this.bawah = const []});
  final Ev ev;
  final String? judul;
  final bool daftar, rinci, kesimpulan;
  final List<Widget> bawah;

  @override
  State<KartuEvaluasi> createState() => _KartuEvaluasiState();
}

class _KartuEvaluasiState extends State<KartuEvaluasi> {
  bool semuaKes = false, buka = false;

  @override
  Widget build(BuildContext context) {
    final ev = widget.ev, v = vonis(ev), kes = semuaKes ? ev.kesimpulan : ev.kesimpulan.take(2);
    return Kartu(judul: widget.judul, anak: [
      if (v != null) Vonis(v.t, _nada(v.nada)),
      LaluTindak(ev),
      if (ev.banding != null)
        for (final b in ev.banding!) _Banding(b)
      else if (ev.ringkas.isNotEmpty)
        _KisiAngka(ev),
      if (widget.kesimpulan && ev.kesimpulan.isNotEmpty)
        Container(
          width: double.infinity,
          margin: const EdgeInsets.only(top: 12),
          padding: EdgeInsets.fromLTRB(14, 12, 14, ev.kesimpulan.length > 2 ? 4 : 8),
          decoration: BoxDecoration(color: _gg(0xFFFFF9EB, 0xFF2A2414), borderRadius: BorderRadius.circular(16), border: Border.all(color: _gg(0xFFF3E3BC, 0xFF4A3D1C))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Kesimpulan', style: TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w800, color: _gg(0xFF8A5E00, 0xFFF5C24E))),
            const SizedBox(height: 6),
            for (final t in kes)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Padding(padding: EdgeInsets.only(left: 2, top: 7, right: 8), child: SizedBox(width: 6, height: 6, child: DecoratedBox(decoration: BoxDecoration(color: Warna.emas, shape: BoxShape.circle)))),
                  Expanded(child: Text(t, style: TextStyle(fontSize: 14, height: 1.5, color: _gg(0xFF3B3423, 0xFFEFE4C8)))),
                ]),
              ),
            if (ev.kesimpulan.length > 2)
              InkWell(
                onTap: () => setState(() => semuaKes = !semuaKes),
                child: Container(constraints: const BoxConstraints(minHeight: 40), alignment: Alignment.centerLeft, child: Text(semuaKes ? 'Ringkas' : 'Selengkapnya (${ev.kesimpulan.length - 2} lagi)', style: TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w800, color: _gg(0xFF8A5A00, 0xFFF5C24E)))),
              ),
          ]),
        ),
      if (widget.daftar) ...[
        DaftarButir(ev: ev, perlu: true),
        DaftarButir(ev: ev, perlu: false, awal: 2),
        if (ev.perhatian.isEmpty && !ev.kosong && ev.banding == null)
          Padding(
            padding: const EdgeInsets.fromLTRB(2, 12, 2, 0),
            child: Row(children: [
              Icon(Icons.check_circle_outline, size: 17, color: _gg(0xFF0B7A45, 0xFF6FD7A0)),
              const SizedBox(width: 6),
              Expanded(child: Text('Tidak ada yang perlu ditindaklanjuti.', style: TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w700, color: _gg(0xFF0B7A45, 0xFF6FD7A0)))),
            ]),
          ),
      ],
      if (widget.rinci && ev.baris.isNotEmpty) ...[
        const SizedBox(height: 12),
        Material(
          color: _gg(0xFFF8FBF9, 0xFF1A2A22),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: _gg(0xFFCFE0D6, 0xFF26392F))),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => setState(() => buka = !buka),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              child: Row(children: [
                Icon(Icons.grid_view_outlined, size: 17, color: _gg(0xFF3E5A4C, 0xFFB9C9C0)),
                const SizedBox(width: 8),
                Expanded(child: Text(buka ? 'Tutup rincian' : 'Rincian lengkap (${ev.baris.length} baris)', style: TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w700, color: _gg(0xFF3E5A4C, 0xFFB9C9C0)))),
                AnimatedRotation(turns: buka ? .5 : 0, duration: gerak(context, 200), child: Icon(Icons.expand_more, size: 18, color: _gg(0xFF3E5A4C, 0xFFB9C9C0))),
              ]),
            ),
          ),
        ),
        if (buka) Padding(padding: const EdgeInsets.only(top: 8), child: TabelRinci(ev)),
      ],
      ...widget.bawah,
    ]);
  }
}

/// Kalimat penilaian berwarna di atas evaluasi (.evx-vonis di web).
class Vonis extends StatelessWidget {
  const Vonis(this.teks, this.nada, {super.key});
  final String teks, nada;

  @override
  Widget build(BuildContext context) {
    final (dasar, warna) = switch (nada) {
      'green' => (_gg(0xFFE3F5EB, 0xFF123524), _gg(0xFF0B6B3E, 0xFF7EE2B0)),
      'blue' => (_gg(0xFFE6EFFC, 0xFF16263F), _gg(0xFF1F4FA3, 0xFF9DBDFF)),
      'gold' => (_gg(0xFFFFF3D9, 0xFF33280F), _gg(0xFF8A5A00, 0xFFF5C24E)),
      'red' => (_gg(0xFFFDE7E3, 0xFF3A1A16), _gg(0xFFA72A1E, 0xFFFF9C8F)),
      _ => (_gg(0xFFEEF2F0, 0xFF1E2924), _gg(0xFF56685E, 0xFFA9BCB2)),
    };
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(16)),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(padding: const EdgeInsets.only(top: 1), child: Icon(nada == 'green' ? Icons.check_circle_outline : Icons.warning_amber_rounded, size: 19, color: warna)),
        const SizedBox(width: 10),
        Expanded(child: Text(teks, style: TextStyle(fontSize: 15, height: 1.45, fontWeight: FontWeight.w700, color: warna))),
      ]),
    );
  }
}

class _KisiAngka extends StatelessWidget {
  const _KisiAngka(this.ev);
  final Ev ev;

  @override
  Widget build(BuildContext context) {
    final l = ev.ringkas, n = l.length, satu = MediaQuery.textScalerOf(context).scale(12) > 17;
    // ganjil: yang lebar penuh adalah yang pertama bila tiga, selain itu yang terakhir (seperti web)
    final baris = <List<AngkaEv>>[];
    if (satu) {
      baris.addAll([for (final r in l) [r]]);
    } else {
      var i = 0;
      if (n == 3) baris.add([l[i++]]);
      while (i < n) {
        baris.add([l[i], if (i + 1 < n) l[i + 1]]);
        i += 2;
      }
    }
    return Column(children: [
      for (final (i, b) in baris.indexed)
        Padding(
          padding: EdgeInsets.only(top: i > 0 ? 8 : 0),
          child: IntrinsicHeight(
            child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (final (j, r) in b.indexed) ...[if (j > 0) const SizedBox(width: 8), Expanded(child: _kotak(context, r))],
            ]),
          ),
        ),
    ]);
  }

  Widget _kotak(BuildContext context, AngkaEv r) {
    final (titik, warna) = switch (_nada(r.nada)) {
      'green' => (const Color(0xFF1BA46A), _gg(0xFF0B7A45, 0xFF6FD7A0)),
      'blue' => (const Color(0xFF2E7BD8), _gg(0xFF1F5FC9, 0xFF8DB5FF)),
      'gold' => (const Color(0xFFE09A1F), _gg(0xFFB07A12, 0xFFF5C24E)),
      'red' => (const Color(0xFFD9483B), _gg(0xFFC2372A, 0xFFFF8A7C)),
      _ => (const Color(0xFFC9D6CE), Warna.tinta),
    };
    final (dasarTren, warnaTren) = switch (r.v == r.lalu ? null : selisihBaik(r)) { true => (const Color(0xFFDDF3E6), const Color(0xFF0B7A45)), false => (const Color(0xFFFDE5E1), const Color(0xFFB8322A)), _ => (const Color(0xFFECEFEE), const Color(0xFF5B6F64)) };
    final bisa = r.asal != null && r.v != null;
    final kotak = Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      decoration: BoxDecoration(color: _gg(0xFFF4F8F6, 0xFF1A2A22), borderRadius: BorderRadius.circular(16), border: Border.all(color: _gg(0xFFE7EFEA, 0xFF26392F))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: titik, shape: BoxShape.circle)),
          const SizedBox(width: 6),
          Expanded(child: Text(r.label, style: const TextStyle(fontSize: 12, height: 1.4, color: Warna.redup, fontWeight: FontWeight.w700))),
          if (bisa) const Icon(Icons.info_outline, size: 14, color: Warna.redup),
        ]),
        Text(r.teks, style: TextStyle(fontSize: 22, height: 1.3, letterSpacing: -.44, fontWeight: FontWeight.w800, color: warna, fontFeatures: const [FontFeature.tabularFigures()])),
        if (selisihTeks(r, ev.laluLabel ?? 'periode lalu') case final t?)
          Semantics(
            label: t,
            excludeSemantics: true,
            child: Container(
              margin: const EdgeInsets.only(top: 1),
              padding: const EdgeInsets.fromLTRB(5, 2, 7, 2),
              decoration: BoxDecoration(color: dasarTren, borderRadius: BorderRadius.circular(99)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                if (r.v == r.lalu) Icon(Icons.drag_handle, size: 13, color: warnaTren) else SizedBox(width: 14, height: 12, child: FittedBox(fit: BoxFit.none, child: Icon(r.v! > r.lalu! ? Icons.arrow_drop_up : Icons.arrow_drop_down, size: 21, color: warnaTren))),
                const SizedBox(width: 2),
                Flexible(child: Text(r.v == r.lalu ? 'tetap' : '${fmtAngka((bulat((r.v! - r.lalu!) * 10) / 10).abs())}${r.sat == '%' ? ' poin' : r.satLalu}', style: TextStyle(fontSize: 11.5, height: 1.4, fontWeight: FontWeight.w800, color: warnaTren))),
              ]),
            ),
          ),
        if (r.ket.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text(r.ket, style: const TextStyle(fontSize: 11.5, height: 1.3, color: Warna.redup))),
      ]),
    );
    return bisa ? InkWell(key: Key('asal-${r.k}'), borderRadius: BorderRadius.circular(16), onTap: () => bukaRincian(context, r.asal!), child: kotak) : kotak;
  }
}

class _Banding extends StatelessWidget {
  const _Banding(this.b);
  final BandingEv b;

  @override
  Widget build(BuildContext context) {
    final persen = RegExp(r'capaian|Kehadiran|Ibadah|Adab|terisi|terlaksana|Absen', caseSensitive: false).hasMatch(b.t) && b.f(1).endsWith('%');
    final maks = persen ? 100 : [b.v29 ?? 0, b.v21 ?? 0, 1].reduce((a, c) => a > c ? a : c);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(b.t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
        for (final (p, v, n) in [('29', b.v29, 'green'), ('21', b.v21, 'gold')])
          Row(children: [
            SizedBox(width: MediaQuery.textScalerOf(context).scale(78), child: Text('Pondok $p', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
            Expanded(child: Batang((v ?? 0) / maks * 100, nada: n)),
            const SizedBox(width: 10),
            Text(b.f(v), style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
          ]),
      ]),
    );
  }
}

/// Tabel rincian yang bisa digeser ke samping.
class TabelRinci extends StatelessWidget {
  const TabelRinci(this.ev, {super.key});
  final Ev ev;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: DataTable(
            headingRowHeight: 44,
            dataRowMinHeight: 40,
            dataRowMaxHeight: double.infinity,
            horizontalMargin: 6,
            columnSpacing: 18,
            columns: [for (final k in ev.kol) DataColumn(label: Text(k, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.redup)))],
            rows: [
              for (final r in ev.baris)
                DataRow(cells: [
                  for (final (i, x) in r.indexed) DataCell(ConstrainedBox(constraints: const BoxConstraints(maxWidth: 190), child: Text('$x', style: TextStyle(fontSize: 13.5, fontWeight: i == 0 ? FontWeight.w600 : FontWeight.w400)))),
                ]),
            ],
          ),
        ),
        if (ev.catatan.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(ev.catatan, style: const TextStyle(fontSize: 12, height: 1.45, color: Warna.redup))),
      ]);
}

// ---------------- tindak lanjut (mk_tindakLanjut) ----------------
const statusTindak = {'belum': ('Belum', 'red'), 'proses': ('Diproses', 'gold'), 'selesai': ('Selesai', 'green')};
const _bidangTindak = {'tahfidz': 'wadir_tahfidz', 'mapel': 'wadir_kurikulum', 'asrama': 'wadir_kesantrian', 'kesantrian': 'wadir_kesantrian', 'kinerja': ''};
String _subjek(ButirEv b) => b.subjek ?? b.id ?? b.nama;
String idTindak(String periode, String bidang, ButirEv b) => '${periode}_${bidang}_${_subjek(b)}_${b.jenis}'.replaceAll(RegExp(r'[/\s#?\[\].]+'), '-');
Dok? _dokTindak(String periode, String bidang, ButirEv b) => L.get('tindakLanjut', idTindak(periode, bidang, b));
String _status(Dok? d) => statusTindak.containsKey(d?['status']) ? '${d!['status']}' : 'belum';
bool _lewat(Dok? d) => d != null && _status(d) != 'selesai' && ada(d['tenggat']) && '${d['tenggat']}'.compareTo(L.today()) < 0;
bool get _yayasanSaja => Data.aktif!.peran.every((r) => r == 'yayasan');
bool _pakaiTindak(Ev ev) => !Data.aktif!.wali && ev.kunciPeriode != null && _bidangTindak.containsKey(ev.kunci);

bool bolehUbahTindak(String bidang, ButirEv b, Dok? d) {
  final a = Data.aktif!, r = a.peran, pj = d?['pj'] ?? b.pj, pd = b.pondok ?? d?['pondok'], mp = L.mudirPondok(r, a.mudirPondok);
  if (a.wali || _yayasanSaja) return false;
  if ((pj != null && pj == a.id) || (mp != null && (pd == null || mp.contains(pd)))) return true;
  final w = b.wadir ?? d?['wadir'] ?? _bidangTindak[bidang];
  return ada(w) && r.contains(w) && (w != 'wadir_kesantrian' || a.pondok == null || pd == null || a.pondok == pd);
}

class DaftarButir extends StatefulWidget {
  const DaftarButir({super.key, required this.ev, required this.perlu, this.awal = 3});
  final Ev ev;
  final bool perlu;
  final int awal;

  @override
  State<DaftarButir> createState() => _DaftarButirState();
}

class _DaftarButirState extends State<DaftarButir> {
  bool semua = false;

  @override
  Widget build(BuildContext context) {
    final ev = widget.ev, l = widget.perlu ? ev.perhatian : ev.baik;
    if (l.isEmpty) return const SizedBox();
    final tl = widget.perlu && _pakaiTindak(ev), nada = widget.perlu ? 'red' : 'green', selesai = tl ? l.where((b) => _status(_dokTindak(ev.kunciPeriode!, ev.kunci, b)) == 'selesai').length : 0;
    final tampil = semua ? l : l.take(widget.awal).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(2, 12, 2, 6),
        child: Wrap(spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: widget.perlu ? const Color(0xFFD9483B) : const Color(0xFF1BA46A), shape: BoxShape.circle)),
          Text(widget.perlu ? ev.labelPerhatian ?? 'Perlu ditindak' : ev.labelBaik ?? 'Kabar baik', style: const TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w800)),
          _hitung('${l.length}', nada),
          if (selesai > 0) _hitung('$selesai selesai', 'green'),
        ]),
      ),
      Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: _gg(0xFFEDF2EF, 0xFF22352B))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          for (final (i, b) in tampil.indexed) ...[if (i > 0) Container(height: 1, color: _gg(0xFFEEF3F0, 0xFF22352B)), BarisButir(b: b, bidang: ev.kunci, periode: tl && !_yayasanSaja ? ev.kunciPeriode : null)],
        ]),
      ),
      if (l.length > widget.awal) TextButton(onPressed: () => setState(() => semua = !semua), child: Text(semua ? 'Ringkas' : 'Lihat semua ${l.length}')),
    ]);
  }

  static Widget _hitung(String t, String nada) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1),
        decoration: BoxDecoration(color: nada == 'red' ? const Color(0xFFFDE5E1) : const Color(0xFFDDF3E6), borderRadius: BorderRadius.circular(99)),
        child: Text(t, style: TextStyle(fontSize: 11.5, height: 1.4, fontWeight: FontWeight.w800, color: nada == 'red' ? const Color(0xFFB8322A) : const Color(0xFF0B7A45))),
      );
}

class BarisButir extends StatelessWidget {
  const BarisButir({super.key, required this.b, required this.bidang, this.periode});
  final ButirEv b;
  final String bidang;
  final String? periode; // null = tanpa status tindak lanjut

  @override
  Widget build(BuildContext context) {
    final d = periode == null ? null : _dokTindak(periode!, bidang, b), pj = d?['pj'] ?? b.pj;
    final (t, n) = statusTindak[_status(d)]!;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: periode == null ? null : () => lembarTindak(context, periode!, bidang, b),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(b.nama, style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w800)),
                  if (b.sub.isNotEmpty) Text(b.sub, style: const TextStyle(fontSize: 12, height: 1.4, color: Warna.redup)),
                ]),
              ),
              if (periode != null) ...[
                const SizedBox(width: 8),
                ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .36),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Pil(_lewat(d) ? 'Lewat tenggat' : t, nada: _lewat(d) ? 'red' : n),
                    const SizedBox(height: 2),
                    Text(pj == null ? 'PJ belum ada' : 'PJ: ${L.pendek(pj)}', textAlign: TextAlign.right, style: const TextStyle(fontSize: 11, height: 1.25, color: Warna.redup)),
                  ]),
                ),
              ],
            ]),
            const SizedBox(height: 8),
            if (b.isu.any((x) => x.isNotEmpty))
              Wrap(spacing: 5, runSpacing: 5, children: [for (final x in b.isu) if (x.isNotEmpty) _Isu(x, _gg(0xFFFDEDEA, 0xFF3A1E1A), _gg(0xFFA8352B, 0xFFFFB4A8))])
            else if (b.t.isNotEmpty)
              _Isu(b.t, _gg(0xFFE5F5EC, 0xFF16352A), _gg(0xFF0B6B43, 0xFF8FE0B5)),
          ]),
        ),
      ),
    );
  }
}

class _Isu extends StatelessWidget {
  const _Isu(this.t, this.dasar, this.warna);
  final String t;
  final Color dasar, warna;

  @override
  Widget build(BuildContext context) => Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4), decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(9)), child: Text(t, style: TextStyle(fontSize: 12.5, color: warna, fontWeight: FontWeight.w600)));
}

Future<void> lembarTindak(BuildContext context, String periode, String bidang, ButirEv b) {
  final d = _dokTindak(periode, bidang, b), boleh = bolehUbahTindak(bidang, b, d);
  var status = _status(d), pj = '${d?['pj'] ?? b.pj ?? ''}', tenggat = '${d?['tenggat'] ?? L.addDays(L.today(), 7)}', catatan = '${d?['catatan'] ?? ''}';
  final staf = [for (final s in L.daftarStaf) if (s['id'] != 'admin') s]..sort((x, y) => x['id'] == b.pj ? -1 : y['id'] == b.pj ? 1 : '${x['nama']}'.compareTo('${y['nama']}'));
  return lembar<void>(
      context,
      'Tindak lanjut',
      (c, set) => [
            Text(b.nama, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            if (b.sub.isNotEmpty) Text(b.sub, style: const TextStyle(fontSize: 13, color: Warna.redup)),
            const SizedBox(height: 8),
            Wrap(spacing: 6, runSpacing: 6, children: [for (final x in b.isu) if (x.isNotEmpty) _Isu(x, const Wl(0xFFFDEFED), const Wt(0xFF8E2A20))]),
            const SizedBox(height: 14),
            if (boleh) ...[
              DeretPilih<String>(isi: [for (final e in statusTindak.entries) (e.key, e.value.$1)], nilai: status, pilih: (v) => set(() => status = v)),
              const SizedBox(height: 14),
              IsianPilihan(label: 'Penanggung jawab', nilai: pj, isi: [('', 'Belum ditentukan', ''), for (final s in staf) ('${s['id']}', '${s['nama']}', s['id'] == b.pj ? 'Disarankan' : '')], pilih: (v) => set(() => pj = v)),
              IsianTanggal(label: 'Tenggat', nilai: tenggat, ubah: (v) => set(() => tenggat = v)),
              IsianTeks(label: 'Catatan', nilai: catatan, baris: 2, maks: 200, contoh: 'Misal: sudah dipanggil, dibina, wali dihubungi', ubah: (v) => catatan = v),
              TombolUtama(
                teks: 'Simpan',
                ketuk: () async {
                  final saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch, ganti = d == null || d['status'] != status, isu = b.isu.join('; ');
                  final riwayat = [...((d?['riwayat'] as List?) ?? const []), if (ganti) {'status': status, 'oleh': saya, 'ts': kini}];
                  final ok = await simpan(
                      context,
                      () => Simpan.tulis('tindakLanjut', idTindak(periode, bidang, b), {
                            'bidang': bidang, 'subjek': _subjek(b), 'jenis': b.jenis, 'nama': b.nama, 'isu': isu.length > 300 ? isu.substring(0, 300) : isu, 'periode': periode,
                            'pondok': b.pondok ?? d?['pondok'], 'wadir': b.wadir ?? d?['wadir'], 'pj': pj.isEmpty ? null : pj, 'tenggat': tenggat, 'status': status,
                            'catatan': catatan.trim(), 'oleh': saya, 'ts': kini, 'riwayat': riwayat.length > 10 ? riwayat.sublist(riwayat.length - 10) : riwayat,
                          }, ket: 'Tindak lanjut ${b.nama}'),
                      status == 'selesai' ? 'Alhamdulillah, ditandai selesai' : 'Tindak lanjut tersimpan');
                  if (ok && c.mounted) Navigator.pop(c);
                },
              ),
            ] else ...[
              BarisNilai('Status', _lewat(d) ? 'Lewat tenggat' : statusTindak[status]!.$1),
              BarisNilai('Penanggung jawab', pj.isEmpty ? 'Belum ditentukan' : L.pendek(pj)),
              if (ada(d?['tenggat'])) BarisNilai('Tenggat', L.fmtTgl(tenggat, false)),
              if (catatan.isNotEmpty) Text(catatan),
              const Catatan('Yang bisa mengubah: penanggung jawab, Wadir bidang ini, Mudir, atau Admin.'),
            ],
            if (((d?['riwayat'] as List?) ?? const []).isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text('Riwayat', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
              for (final r in (d!['riwayat'] as List).reversed.take(5)) Text('${L.fmtDT((r as Map)['ts'])} · ${statusTindak[r['status']]?.$1 ?? 'Belum'} · ${L.pendek(r['oleh'])}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ],
            if (b.id != null && (b.jenis == 'santri' || b.jenis == 'guru')) Padding(padding: const EdgeInsets.only(top: 10), child: TextButton.icon(key: const Key('butir-profil'), onPressed: () => buka<void>(c, b.jenis == 'santri' ? LayarProfilSantri(id: b.id!) : LayarProfilStaf(id: b.id!)), icon: const Icon(Icons.person_outline), label: Text(b.jenis == 'santri' ? 'Buka profil santri' : 'Buka profil ustadz'))),
          ]);
}

/// "Tindak lanjut bulan lalu: X selesai, Y belum", hanya pada evaluasi bulanan.
class LaluTindak extends StatelessWidget {
  const LaluTindak(this.ev, {super.key});
  final Ev ev;

  @override
  Widget build(BuildContext context) {
    final pl = ev.perhatianLalu;
    if (!_pakaiTindak(ev) || pl == null || pl.butir.isEmpty || ev.jenisPeriode != 'bulanan') return const SizedBox();
    final sisa = [for (final b in pl.butir) if (_status(_dokTindak(pl.kunci!, ev.kunci, b)) != 'selesai') b], n = pl.butir.length - sisa.length;
    final beres = sisa.isEmpty, warna = beres ? _gg(0xFF0B6B43, 0xFF8FE0B5) : _gg(0xFF7A5200, 0xFFF5C24E);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: beres ? _gg(0xFFEEF9F2, 0xFF16352A) : _gg(0xFFFFF8E9, 0xFF2A2414),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: beres ? _gg(0xFFCBEBD8, 0xFF22533F) : _gg(0xFFF3D9A6, 0xFF4A3D1C))),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: _yayasanSaja
              ? null
              : () => lembar<void>(context, 'Belum selesai · ${pl.label}', (c, s) => [
                    if (sisa.isEmpty) Vonis('Semua tindak lanjut ${pl.label} sudah selesai.', 'green'),
                    for (final b in sisa) DenganToko(kol: const ['tindakLanjut'], isi: (_) => BarisButir(b: b, bidang: ev.kunci, periode: pl.kunci)),
                  ]),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
            child: Row(children: [
              Icon(Icons.check_box_outlined, size: 18, color: warna),
              const SizedBox(width: 8),
              Expanded(child: Text.rich(TextSpan(text: 'Tindak lanjut ${pl.label}: ', children: [TextSpan(text: '$n selesai, ${sisa.length} belum', style: const TextStyle(fontWeight: FontWeight.w800))]), style: TextStyle(fontSize: 13.5, height: 1.4, color: warna))),
              if (!_yayasanSaja) Icon(Icons.chevron_right, size: 18, color: warna),
            ]),
          ),
        ),
      ),
    );
  }
}

// ---------------- tanda sudah dibaca (per akun, di HP ini) ----------------
class BacaLaporan extends ChangeNotifier {
  BacaLaporan._();
  static final i = BacaLaporan._();
  Set<String> _l = {};
  String? _akun;
  String get _kunci => 'laporan-baca:${Data.aktif?.id}';

  Future<void> muat() async {
    if (_akun == Data.aktif?.id) return;
    _akun = Data.aktif?.id;
    _l = {...?(await SharedPreferences.getInstance()).getStringList(_kunci)};
    notifyListeners();
  }

  bool sudah(String jenis, String label) => _l.contains('$jenis|$label');
  Future<void> tandai(String jenis, String label) async {
    if (!_l.add('$jenis|$label')) return;
    notifyListeners();
    await (await SharedPreferences.getInstance()).setStringList(_kunci, _l.skip(_l.length > 80 ? _l.length - 80 : 0).toList());
  }
}

const _ikonJenis = {'pekanan': Icons.calendar_today_outlined, 'bulanan': Icons.bar_chart, 'mid': Icons.flag_outlined, 'semester': Icons.workspace_premium_outlined, 'tahunan': Icons.star_outline};
const _ikonKelompok = {'yayasan': Icons.bar_chart, 'tahfidz': Icons.menu_book_outlined, 'asrama': Icons.nightlight_outlined, 'kesantrian': Icons.shield_outlined, 'kbm': Icons.assignment_outlined, 'kinerja': Icons.groups_outlined};
String _rentang(Rentang rg) {
  final r = L.rentangHitung(rg);
  return r.kosong ? rg.label : '${L.fmtShort(r.dari)} – ${L.fmtShort(r.sampai)}';
}

// ---------------- daftar laporan ----------------
class LayarLaporan extends StatefulWidget {
  const LayarLaporan({super.key});

  @override
  State<LayarLaporan> createState() => _LayarLaporanState();
}

class _LayarLaporanState extends State<LayarLaporan> {
  String tab = 'semua';

  @override
  void initState() {
    super.initState();
    BacaLaporan.i.muat();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: BacaLaporan.i,
        builder: (context, _) => LayarData(
          judul: 'Laporan Berkala',
          bantuan: 'laporan',
          sub: () => 'Bahan evaluasi yang terbit otomatis',
          kol: const ['kalender'],
          kunciIsi: const Key('laporan-isi'),
          isi: (context) {
            final l = daftarTerbit(), pilih = [for (final x in l) if (tab == 'semua' || x.jenis == tab || (tab == 'lain' && !const ['pekanan', 'bulanan'].contains(x.jenis))) x];
            bool dibaca(LaporanTerbit x) => BacaLaporan.i.sudah(x.jenis, x.label);
            void bukaLap(LaporanTerbit x) => buka<void>(context, LayarBacaLaporan(lap: x));
            return [
              if (bolehRapat)
                GrupBaris([BarisMenu(key: const Key('rapat'), ikon: Icons.assignment_outlined, judul: 'Rapat Evaluasi Bulanan', ket: 'Angka utama tiap bidang, tindak lanjut, dan keputusan rapat', ketuk: () => buka<void>(context, const LayarRapat()))]),
              if (l.isEmpty) const Keadaan('Belum ada laporan yang terbit.', ikon: Icons.bar_chart) else _Terbaru(l.first, dibaca: dibaca(l.first), ketuk: () => bukaLap(l.first)),
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: _bingkai(18),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
                    child: Text.rich(
                      TextSpan(children: [
                        const WidgetSpan(alignment: PlaceholderAlignment.middle, child: Padding(padding: EdgeInsets.only(right: 4), child: Icon(Icons.schedule, size: 16, color: Warna.redup))),
                        const TextSpan(text: 'Laporan pekanan berikutnya: '),
                        TextSpan(text: '${L.fmtTgl(terbitBerikut())} pukul 10.00', style: const TextStyle(fontWeight: FontWeight.w700, color: Warna.tinta)),
                      ]),
                      style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup),
                    ),
                  ),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(children: [
                      for (final (i, (a, b)) in const [('Pekanan', 'Setiap Sabtu, 10.00'), ('Bulanan', 'Tanggal 29, 10.00'), ('Tengah semester', 'Saat mid semester'), ('Semester', 'Akhir semester'), ('Tahunan', 'Akhir tahun pelajaran')].indexed)
                        Container(
                          margin: EdgeInsets.only(left: i > 0 ? 6 : 0),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                          decoration: BoxDecoration(color: const Wl(0xFFF3F8F5), borderRadius: BorderRadius.circular(12)),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(a, style: const TextStyle(fontSize: 12.5, height: 1.3, fontWeight: FontWeight.w700, color: Warna.hijau)),
                            Text(b, style: const TextStyle(fontSize: 11.5, height: 1.3, color: Warna.redup)),
                          ]),
                        ),
                    ]),
                  ),
                ]),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: DeretPilih<String>(geser: true, isi: const [('semua', 'Semua'), ('pekanan', 'Pekanan'), ('bulanan', 'Bulanan'), ('lain', 'Semester')], nilai: tab, pilih: (v) => setState(() => tab = v)),
              ),
              Container(
                clipBehavior: Clip.antiAlias,
                decoration: _bingkai(20),
                child: Material(
                  type: MaterialType.transparency,
                  child: pilih.isEmpty
                      ? const Padding(padding: EdgeInsets.all(18), child: Text('Belum ada laporan jenis ini.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13.5, color: Warna.redup)))
                      : Column(children: [
                          for (final (i, x) in pilih.indexed) ...[
                            if (i > 0) Container(height: 1, color: Warna.garisTipis),
                            _BarisLaporan(x, key: Key('laporan-${x.id}'), baru: !dibaca(x), ketuk: () => bukaLap(x)),
                          ],
                        ]),
                ),
              ),
            ];
          },
        ),
      );
}

BoxDecoration _bingkai(double r) => BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(r), border: Border.all(color: Warna.garisTipis));

/// Kartu hijau laporan yang paling baru.
class _Terbaru extends StatelessWidget {
  const _Terbaru(this.x, {required this.dibaca, required this.ketuk});
  final LaporanTerbit x;
  final bool dibaca;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(24), gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF0A5636), Color(0xFF0E7A4C)])),
        child: Stack(children: [
          Positioned(right: -36, bottom: -46, child: Container(width: 150, height: 150, decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(width: 22, color: const Color(0x0FFFFFFF))))),
          Material(
            type: MaterialType.transparency,
            child: InkWell(
              key: const Key('laporan-terbaru'),
              onTap: ketuk,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(color: const Color(0xFFF5C24E), borderRadius: BorderRadius.circular(99)),
                    child: Text(dibaca ? 'Terbaru' : 'Baru terbit', style: const TextStyle(color: Color(0xFF4A3200), fontSize: 11.5, fontWeight: FontWeight.w700)),
                  ),
                  Text(x.judul, style: const TextStyle(color: Colors.white, fontSize: 21, height: 1.3, letterSpacing: -.4, fontWeight: FontWeight.w700)),
                  Text(x.label, style: const TextStyle(color: Color(0xFFD8F1E3), fontSize: 15, height: 1.4, fontWeight: FontWeight.w600)),
                  Text('Terbit ${L.fmtTgl(x.terbit)} pukul 10.00', style: const TextStyle(color: Color(0xCCFFFFFF), fontSize: 12.5, height: 1.4)),
                  Container(
                    margin: const EdgeInsets.only(top: 12),
                    padding: const EdgeInsets.fromLTRB(14, 9, 10, 9),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(99)),
                    child: const Row(mainAxisSize: MainAxisSize.min, children: [Text('Baca laporan', style: TextStyle(color: Color(0xFF0A5636), fontSize: 14, fontWeight: FontWeight.w700)), SizedBox(width: 4), Icon(Icons.chevron_right, color: Color(0xFF0A5636), size: 18)]),
                  ),
                ]),
              ),
            ),
          ),
        ]),
      );
}

class _BarisLaporan extends StatelessWidget {
  const _BarisLaporan(this.x, {super.key, required this.baru, required this.ketuk});
  final LaporanTerbit x;
  final bool baru;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) {
    final (d, w) = switch (x.jenis) { 'bulanan' => (const Wl(0xFFE8EEFD), const Wt(0xFF2C59C9)), 'mid' || 'semester' => (const Wl(0xFFFFF2D9), const Wt(0xFFA86E05)), 'tahunan' => (const Wl(0xFFF1EAFD), const Wt(0xFF6A3BD9)), _ => (const Wl(0xFFE6F4EC), const Wt(0xFF0B6B43)) };
    return InkWell(
      onTap: ketuk,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        child: Row(children: [
          Container(width: 38, height: 38, decoration: BoxDecoration(color: d, borderRadius: BorderRadius.circular(12)), child: Icon(_ikonJenis[x.jenis] ?? Icons.bar_chart, size: 19, color: w)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(x.label, style: const TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w700)),
              Text('${jenisLabel[x.jenis]} · terbit ${L.fmtShort(x.terbit)}', style: const TextStyle(fontSize: 12.5, height: 1.35, color: Warna.redup)),
            ]),
          ),
          if (baru)
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 8),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: const Color(0xFFC8301F), borderRadius: BorderRadius.circular(99)),
              child: const Text('Baru', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white)),
            ),
          const Icon(Icons.chevron_right, size: 17, color: Wt(0xFF9AB0A5)),
        ]),
      ),
    );
  }
}

/// Dari Beranda dan notifikasi: langsung ke isi satu laporan, bukan ke daftarnya. Kalender dimuat dulu karena
/// laporan yang terbit dihitung darinya; kalau laporannya tidak ada, daftarnya yang dibuka.
class LayarSatuLaporan extends StatefulWidget {
  const LayarSatuLaporan({super.key, this.id = '', this.jenis = '', this.label = ''});
  final String id, jenis, label;

  @override
  State<LayarSatuLaporan> createState() => _LayarSatuLaporanState();
}

class _LayarSatuLaporanState extends State<LayarSatuLaporan> {
  late final _siap = Toko.i.siapkan(const ['kalender']).catchError((Object e) => debugPrint('laporan: $e'));

  @override
  Widget build(BuildContext context) => FutureBuilder<void>(
        future: _siap,
        builder: (context, s) {
          if (s.connectionState != ConnectionState.done) return Scaffold(body: const KerangkaMuat());
          final x = daftarTerbit().where((l) => widget.id.isNotEmpty ? l.id == widget.id : l.jenis == widget.jenis && l.label == widget.label).firstOrNull;
          return x == null ? const LayarLaporan() : LayarBacaLaporan(lap: x);
        },
      );
}

// ---------------- baca satu laporan ----------------
class LayarBacaLaporan extends StatefulWidget {
  const LayarBacaLaporan({super.key, required this.lap});
  final LaporanTerbit lap;

  @override
  State<LayarBacaLaporan> createState() => _LayarBacaLaporanState();
}

class _LayarBacaLaporanState extends State<LayarBacaLaporan> {
  @override
  void initState() {
    super.initState();
    BacaLaporan.i.tandai(widget.lap.jenis, widget.lap.label);
  }

  @override
  Widget build(BuildContext context) {
    final lap = widget.lap;
    return LayarData(
      judul: lap.judul,
      bantuan: 'laporanBaca',
      sub: () => '${lap.label} · ${_rentang(lap.rg)}',
      kol: kolEvaluasi(),
      kunciIsi: const Key('laporan-baca'),
      isi: (context) {
        final b = susunLaporan(lap.jenis, lap.rg);
        if (b.isEmpty) return const [Keadaan('Akun ini belum memegang halaqah, asrama, atau kelas, jadi belum ada isi laporan.', ikon: Icons.bar_chart)];
        return [
          HitungBertahap<Ev>(
            tugas: [for (final x in b) x.hitung],
            isi: (context, evs) {
              final ok = [for (final e in evs) if (e != null) e], selesai = ok.length == b.length;
              return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Kartu(anak: [
                  if (!selesai) Padding(padding: const EdgeInsets.only(bottom: 10), child: LinearProgressIndicator(value: ok.length / b.length, minHeight: 3)),
                  DeretAngka([
                    ('bagian', '${b.length}', null, null),
                    ('tindak lanjut', selesai ? '${ok.fold(0, (n, e) => n + e.perhatian.length)}' : '…', null, ok.any((e) => e.perhatian.isNotEmpty) ? 'red' : null),
                    ('kabar baik', selesai ? '${ok.fold(0, (n, e) => n + e.baik.length)}' : '…', null, null),
                  ]),
                ]),
                for (final k in kelompokLaporan.entries)
                  if (b.any((x) => x.kelompok == k.key)) ...[
                    Padding(padding: const EdgeInsets.fromLTRB(4, 4, 4, 8), child: Text(k.value, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700))),
                    for (final (i, x) in b.indexed) if (x.kelompok == k.key) _Blok(x, evs[i], () => buka<void>(context, LayarBagianLaporan(lap: lap, awal: i))),
                  ],
                if (Ai.ada)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: TombolUtama(key: const Key('laporan-ai'), teks: 'Bahas dengan Asisten AI', ikon: Icons.auto_awesome_outlined, ketuk: selesai ? () => buka<void>(context, LayarAsisten(soal: 'Bahas ${lap.judul.toLowerCase()} ${lap.label}: apa 3 hal terpenting untuk dievaluasi dan langkah tindak lanjut yang paling tepat?')) : null),
                  ),
                TombolUtama(key: const Key('laporan-pdf'), garis: true, teks: 'Unduh semua bagian (PDF)', ikon: Icons.download_outlined, ketuk: selesai ? () => unduhLaporan(context, lap, ok) : null),
              ]);
            },
          ),
        ];
      },
    );
  }
}

class _Blok extends StatelessWidget {
  const _Blok(this.x, this.ev, this.ketuk);
  final BagianLaporan x;
  final Ev? ev;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) {
    final e = ev, v = e == null ? null : vonis(e);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: Warna.garisTipis)),
        child: InkWell(
          key: Key('bagian-${x.judul}'),
          borderRadius: BorderRadius.circular(18),
          onTap: e == null ? null : ketuk,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Container(width: 40, height: 40, decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(12)), child: Icon(_ikonKelompok[x.kelompok], size: 21, color: Warna.hijau)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(x.judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    if (x.lingkup.isNotEmpty) Text(x.lingkup, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  ]),
                ),
                const Icon(Icons.chevron_right, color: Warna.redup),
              ]),
              const SizedBox(height: 10),
              if (e == null)
                const Text('Menghitung…', style: TextStyle(fontSize: 13, color: Warna.redup))
              else ...[
                if (v != null) Text(v.t, style: TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w600, color: warnaNada(_nada(v.nada)).$2)) else if (e.kesimpulan.isNotEmpty) Text(e.kesimpulan.first, style: const TextStyle(fontSize: 13.5, height: 1.4)),
                if (e.ringkas.isNotEmpty) ...[const SizedBox(height: 10), DeretAngka([for (final r in e.ringkas.take(3)) (r.label, r.teks, null, _nada(r.nada))])],
              ],
            ]),
          ),
        ),
      ),
    );
  }
}

/// Satu bagian: Ringkasan, Tindak lanjut, Kabar baik, Rincian.
class LayarBagianLaporan extends StatefulWidget {
  const LayarBagianLaporan({super.key, required this.lap, required this.awal});
  final LaporanTerbit lap;
  final int awal;

  @override
  State<LayarBagianLaporan> createState() => _LayarBagianLaporanState();
}

class _LayarBagianLaporanState extends State<LayarBagianLaporan> {
  late int i = widget.awal;
  String tab = 'ringkas';

  @override
  Widget build(BuildContext context) {
    final lap = widget.lap;
    List<BagianLaporan> bagian() => susunLaporan(lap.jenis, lap.rg);
    return LayarData(
      key: ValueKey('$i-$tab'),
      judul: bagian()[i].judul,
      bantuan: 'laporanBagian',
      sub: () => '${lap.judul} · ${lap.label}',
      kol: kolEvaluasi(),
      kunciIsi: const Key('laporan-bagian'),
      bawah: () {
        final ev = bagian()[i].hitung();
        return ev.banding != null ? null : DeretPilih<String>(diKepala: true, isi: [('ringkas', 'Ringkasan'), ('perlu', 'Tindak lanjut ${ev.perhatian.length}'), ('baik', 'Kabar baik ${ev.baik.length}'), if (ev.baris.isNotEmpty) ('rinci', 'Rincian')], nilai: tab, pilih: (v) => setState(() => tab = v));
      },
      isi: (context) {
        final b = bagian(), ev = b[i].hitung();
        return [
          if (tab == 'ringkas') ...[
            Padding(padding: const EdgeInsets.fromLTRB(4, 0, 4, 10), child: Text('${b[i].lingkup.isEmpty ? '' : '${b[i].lingkup}\n'}${_rentang(lap.rg)}${ev.laluLabel == null ? '' : ' · dibanding ${ev.laluLabel}'}', style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup))),
            KartuEvaluasi(ev, daftar: false, rinci: ev.banding != null),
          ] else if (tab == 'perlu')
            Kartu(anak: [LaluTindak(ev), if (ev.perhatian.isEmpty) const Vonis('Tidak ada yang perlu ditindaklanjuti.', 'green') else DaftarButir(ev: ev, perlu: true, awal: 999)])
          else if (tab == 'baik')
            ev.baik.isEmpty ? const Keadaan('Belum ada catatan kabar baik pada periode ini.') : Kartu(anak: [DaftarButir(ev: ev, perlu: false, awal: 999)])
          else
            Kartu(anak: [TabelRinci(ev)]),
          TombolUtama(key: const Key('bagian-pdf'), garis: true, teks: 'Unduh bagian ini (PDF)', ikon: Icons.download_outlined, ketuk: () => unduhLaporan(context, lap, [ev], satu: true)),
          const SizedBox(height: 10),
          if (b.length > 1)
            Row(children: [
              for (final (j, t, ik) in [(i - 1, 'Sebelumnya', Icons.chevron_left), (i + 1, 'Berikutnya', Icons.chevron_right)])
                Expanded(
                  child: j < 0 || j >= b.length
                      ? const SizedBox()
                      : TextButton(
                          onPressed: () => setState(() {
                            i = j;
                            tab = 'ringkas';
                          }),
                          child: Column(children: [Icon(ik), Text(t, style: const TextStyle(fontSize: 12, color: Warna.redup)), Text(b[j].judul, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700))]),
                        ),
                ),
            ]),
        ];
      },
    );
  }
}

// ---------------- unduhan PDF ----------------
String statusTindakTeks(Ev ev, ButirEv b) => statusTindak[_status(_dokTindak(ev.kunciPeriode!, ev.kunci, b))]!.$1;
String pjTindak(Ev ev, ButirEv b) {
  final pj = _dokTindak(ev.kunciPeriode!, ev.kunci, b)?['pj'] ?? b.pj;
  return ada(pj) ? L.pendek(pj) : '';
}

bool pakaiTindak(Ev ev) => _pakaiTindak(ev);

/// Jumlah tindak lanjut periode lalu yang selesai dan belum; null bila tidak ada.
({int selesai, int belum})? laluTindak(Ev ev) {
  final pl = ev.perhatianLalu;
  if (!_pakaiTindak(ev) || pl == null || pl.kunci == null || pl.butir.isEmpty) return null;
  final n = pl.butir.where((b) => _status(_dokTindak(pl.kunci!, ev.kunci, b)) == 'selesai').length;
  return (selesai: n, belum: pl.butir.length - n);
}

/// Bagian laporan menjadi tabel; [rinci] menyertakan rincian per santri atau guru (untuk satu bagian).
List<BagianTabel> bagianPdf(List<Ev> evs, {bool rinci = false}) => [
      for (final b in evs) ...[
        BagianTabel(
          evs.length > 1 ? '${b.judul}${b.lingkup.isEmpty ? '' : ' · ${b.lingkup}'}' : 'Angka utama',
          b.banding != null ? const ['Aspek', 'Pondok 29', 'Pondok 21'] : ['Aspek', 'Nilai', b.laluLabel == null ? 'Keterangan' : 'Dibanding ${b.laluLabel}'],
          b.banding != null
              ? [for (final x in b.banding!) [x.t, x.f(x.v29), x.f(x.v21)]]
              : [for (final r in b.ringkas) [r.label, r.teks, [if (selisihTeks(r, b.laluLabel ?? 'periode lalu') case final t?) t, if (r.ket.isNotEmpty) r.ket].join(' · ')]],
        ),
        BagianTabel('Kesimpulan', const ['No', 'Kesimpulan'], [for (final (i, k) in b.kesimpulan.indexed) [i + 1, k]]),
        if (b.perhatian.isNotEmpty)
          BagianTabel('${b.labelPerhatian ?? 'Perlu tindak lanjut'} (${b.perhatian.length})', ['No', 'Nama', 'Keterangan', 'Catatan', if (_pakaiTindak(b) && !_yayasanSaja) 'Tindak lanjut'], [
            for (final (i, p) in b.perhatian.indexed)
              [i + 1, p.nama, p.sub, p.isu.join('; '), if (_pakaiTindak(b) && !_yayasanSaja) '${statusTindakTeks(b, p)}${pjTindak(b, p).isEmpty ? '' : ' · PJ ${pjTindak(b, p)}'}']
          ]),
        if (b.baik.isNotEmpty) BagianTabel('${b.labelBaik ?? 'Kabar baik'} (${b.baik.length})', const ['No', 'Nama', 'Keterangan', 'Capaian'], [for (final (i, p) in b.baik.indexed) [i + 1, p.nama, p.sub, p.t]]),
        if (rinci && b.baris.isNotEmpty) BagianTabel('Rincian lengkap', b.kol, b.baris),
      ],
    ];

Future<void> unduhLaporan(BuildContext context, LaporanTerbit lap, List<Ev> evs, {bool satu = false}) {
  final b0 = evs.first, judul = satu ? '${lap.judul} · ${b0.judul}' : lap.judul, a = Data.aktif!;
  return unduhPdf(
    context,
    '$judul - ${lap.label}'.replaceAll(' · ', ' - '),
    () => tabelKePdf(
      judul: judul,
      sub: '${satu && b0.lingkup.isNotEmpty ? '${b0.lingkup} · ' : ''}${lap.label} · ${_rentang(lap.rg)}',
      catatan: 'Laporan disusun otomatis oleh MuawanahQu dari data yang diinput para ustadz; angka mengikuti data terbaru saat diunduh.${satu && b0.catatan.isNotEmpty ? ' ${b0.catatan}' : ''}',
      oleh: 'Untuk ${a.wali ? 'wali santri' : a.nama}, dicetak ${L.fmtTgl(L.today())}',
      bagian: bagianPdf(evs, rinci: satu),
    ),
  );
}
