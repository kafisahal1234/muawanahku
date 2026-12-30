// Belajar kitab tiap hari: target baca harian dan kuis lima soal di tiap bagian (src/belajar_data.js, src/belajar_soal.js).
// Tanpa batas waktu dan tanpa hukuman bila terlewat.
import 'dart:async';
import 'dart:math' as math;

import 'alat_layar.dart';
import 'bagian.dart';
import 'coretan_kitab.dart';
import 'layar_baca_kitab.dart';
import 'layar_kitab.dart';
import 'maktabah.dart';
import 'material.dart';
import 'quran.dart' show WarnaQuran;

const pilihanTarget = [1, 2, 3, 5];
const nilaiLulus = 60;

/// Satu kuis = satu bagian berisi 3 sampai 12 halaman.
class BagianKitab {
  BagianKitab(this.id, this.judul, this.ke, this.dari_, this.hal);
  final int id, ke, dari_;
  final String judul;
  final List<HalamanKitab> hal;
  String get nama => ke > 0 ? '$judul ($ke dari $dari_)' : judul;

  static String _nama(List<HalamanKitab> l) {
    final n = {for (final h in l) h.bab}.toList(), p = [for (final x in n) x.split(' · ').first];
    return n.length == 1 ? n.first : n.length == 2 ? p.join(' dan ') : '${p.first} sampai ${p.last}';
  }

  static List<BagianKitab> dari(List<HalamanKitab> hal) {
    final bab = <List<HalamanKitab>>[], r = <List<HalamanKitab>>[];
    for (final h in hal) {
      bab.isNotEmpty && bab.last.first.bab == h.bab ? bab.last.add(h) : bab.add([h]);
    }
    var sisa = <HalamanKitab>[];
    for (final b in bab) {
      final x = [...sisa, ...b];
      sisa = [];
      x.length < 3 ? sisa = x : r.add(x);
    }
    if (sisa.isNotEmpty) r.isEmpty ? r.add(sisa) : r.last.addAll(sisa);
    return [
      for (final l in r)
        if (l.length > 12 ? (l.length / 10).ceil() : 1 case final n)
          for (var i = 0; i < n; i++)
            if (l.sublist((i * l.length / n).round(), ((i + 1) * l.length / n).round()) case final h) BagianKitab(h.first.nilaiDi, _nama(h), n > 1 ? i + 1 : 0, n, h),
    ];
  }
}

const _hari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Ahd'];
String _ymd(num ms) => DateTime.fromMillisecondsSinceEpoch(ms.toInt(), isUtc: true).add(const Duration(hours: 7)).toIso8601String().substring(0, 10);

/// Keadaan belajar satu kitab: hari ini, halaman berikutnya, dan tujuh hari terakhir.
class RingkasBelajar {
  RingkasBelajar._(this.target, this.sudah, this.hariIni, this.berikut, this.pekan);
  final int target, sudah;
  final List<HalamanKitab> hariIni, berikut;
  final List<({String hari, int n, bool ini})> pekan;
  bool get tamat => berikut.isEmpty;
  bool get sampai => target > 0 && (hariIni.length >= target || tamat);

  static RingkasBelajar dari(String k, List<HalamanKitab> hal) {
    final o = AturKitab.belajar(k), kini = DateTime.now().millisecondsSinceEpoch, ini = _ymd(kini), per = <String, int>{}, hariIni = <(num, HalamanKitab)>[];
    var sudah = 0;
    for (final h in hal) {
      final ts = o['b${h.n}'];
      if (ts is! num) continue;
      final d = _ymd(ts);
      sudah++;
      per[d] = (per[d] ?? 0) + 1;
      if (d == ini) hariIni.add((ts, h));
    }
    hariIni.sort((a, b) => a.$1.compareTo(b.$1));
    final i0 = math.max(0, hal.indexWhere((h) => h.n == o['m']));
    return RingkasBelajar._(
      AturKitab.targetBelajar(k),
      sudah,
      [for (final x in hariIni) x.$2],
      [for (final h in [...hal.skip(i0), ...hal.take(i0)]) if (o['b${h.n}'] == null) h],
      [for (var x = 6; x >= 0; x--) if (_ymd(kini - x * 864e5) case final d) (hari: _hari[DateTime.parse(d).weekday - 1], n: per[d] ?? 0, ini: x == 0)],
    );
  }
}

// ---------- soal ----------
typedef SoalKitab = ({String tanya, String arab, String kutip, List<String> pilihan, int benar, String jelas, int n});

final _acak = math.Random();
SoalKitab _susun(String t, List<String> o, {String arab = '', String kutip = '', String jelas = '', required int n}) {
  final p = [...o]..shuffle(_acak);
  return (tanya: t, arab: arab, kutip: kutip, pilihan: p, benar: p.indexOf(o.first), jelas: jelas, n: n);
}

const _biasa = {'yang', 'dengan', 'untuk', 'dari', 'pada', 'dalam', 'adalah', 'atau', 'karena', 'tidak', 'bila', 'maka', 'akan', 'juga', 'oleh', 'orang', 'seperti', 'kepada', 'mereka', 'allah', 'nabi', 'beliau', 'berkata', 'itulah', 'semua', 'lain', 'setiap', 'tersebut', 'telah', 'sudah', 'agar', 'kitab', 'bagian', 'fasal', 'tentang', 'hadits', 'surah', 'ayat', 'dan', 'ini', 'itu'};
Set<String> _kata(String t) => {for (final w in t.toLowerCase().replaceAll(RegExp(r'[^a-z\s]'), '').split(RegExp(r'\s+'))) if (w.length > 3 && !_biasa.contains(w)) w};
double _sama(String a, String b) {
  final x = _kata(a), y = _kata(b);
  return x.where(y.contains).length / math.max(1, math.min(x.length, y.length));
}

// dibaca santri dan wali: yang intim dan yang tentang membunuh tidak dijadikan soal
final _peka = RegExp("zakar|kemaluan|syahwat|setubuh|senggama|gauli|bersenang-senang|jima['’]|\\bzina|\\bmani\\b|bunuh|perangi", caseSensitive: false);
final _awalRapi = RegExp("^[\"'“‘(]?[A-Z]"), _akhirRapi = RegExp("[.!?;:,][\"'”’)]*\$"), _akhirUtuh = RegExp("[.!?][\"'”’)]*\$"), _buang = RegExp("…|\\[|\\?[\"'”’)]*\$|Catatan tim|Catatan, bukan isi|Al-'Iraqi|^(Diri|Ri)wayat ");
bool _rapi(String t) => !_peka.hasMatch(t) && _awalRapi.hasMatch(t) && _akhirRapi.hasMatch(t) && !_buang.hasMatch(t) && '('.allMatches(t).length == ')'.allMatches(t).length && RegExp('["“”]').allMatches(t).length.isEven;

typedef _Potong = ({String ar, String tr, int n, String j});
List<_Potong> _potongan(HalamanKitab h, bool longgar) => [
      for (final b in h.blok)
        for (final (a, t) in b.bait != null ? [(b.bait!.join(' ۞ '), b.terjemah)] : b.pasang)
          if ((a.replaceFirst(RegExp(r'^\([٠-٩\s\-–مُكَرَّر]+\)\s*'), ''), t.replaceFirst(RegExp(r'^\d+(–\d+)?( \(nomor sama\))?\.\s+'), '')) case (final ar, final tr))
            if (ar.split(RegExp(r'\s+')).length case final n when t.isNotEmpty && n >= 4)
              if (longgar ? n <= 40 && tr.length >= 24 && tr.length <= 260 && _rapi(tr) : n <= 22 && tr.length >= 24 && tr.length <= 150 && _rapi(tr) && _akhirUtuh.hasMatch(tr))
                (ar: ar.replaceFirst(RegExp(r'[،؛:]\s*$'), ''), tr: tr.replaceFirst(RegExp(r'[;:,]$'), ''), n: h.n, j: h.judul),
    ];

List<T> _beda<T>(Iterable<T> l, int n, bool Function(T, List<T>) cocok) {
  final o = <T>[];
  for (final x in l) {
    if (o.length >= n) break;
    if (cocok(x, o)) o.add(x);
  }
  return o;
}

SoalKitab? _soalArti(_Potong p, List<_Potong> semua) {
  final s = _beda([...semua]..shuffle(_acak), 3, (x, o) => x.tr != p.tr && x.tr.length > p.tr.length * .5 && x.tr.length < p.tr.length * 2 && _sama(x.tr, p.tr) < .34 && !o.any((y) => _sama(y.tr, x.tr) > .5));
  return s.length < 3 ? null : _susun('Apa arti kalimat ini?', [p.tr, for (final x in s) x.tr], arab: p.ar, jelas: 'Ada di bagian "${p.j}".', n: p.n);
}

SoalKitab? _soalTempat(_Potong p, BagianKitab bg, List<HalamanKitab> hal) {
  if (p.j.isEmpty || _sama(p.tr, p.j) == 0) return null;
  final l = [...([...bg.hal]..shuffle(_acak)), ...([for (final h in hal) if (!bg.hal.contains(h)) h]..shuffle(_acak))];
  final s = _beda(l, 3, (x, o) => x.n != p.n && x.judul.isNotEmpty && _sama(x.judul, p.tr) == 0 && _sama(x.judul, p.j) == 0 && !o.any((y) => _sama(y.judul, x.judul) > 0));
  return s.length < 3 ? null : _susun('Kalimat ini dibahas di bagian mana?', [p.j, for (final x in s) x.judul], kutip: p.tr, n: p.n);
}

/// Lima soal satu bagian: soal tulisan tangan, Kuis Islami yang dasarnya di bagian ini, lalu dari teks kitabnya sendiri.
List<SoalKitab> soalBagian(String k, BagianKitab bg, List<HalamanKitab> hal, {int jumlah = 5}) {
  final ns = {for (final h in bg.hal) h.n};
  final (tangan, bank) = Maktabah.soal(k);
  List<SoalKitab> dari(List<List> l) {
    final x = [
      for (final q in l)
        if (ns.contains(q[0]))
          if ([for (final y in q[2] as List) '$y'] case final o)
            q.length > 4 ? (tanya: '${q[1]}', arab: '', kutip: '', pilihan: const ['Benar', 'Salah'], benar: o.first == 'Benar' ? 0 : 1, jelas: '${q[3]}', n: (q[0] as num).toInt()) : _susun('${q[1]}', o, jelas: '${q[3]}', n: (q[0] as num).toInt()),
    ]..shuffle(_acak);
    // sebanyak mungkin halaman ikut terwakili
    final ada = <int>{}, tanya = <String>{}, a = <SoalKitab>[], b = <SoalKitab>[];
    for (final q in x) {
      if (tanya.add(q.tanya)) (ada.add(q.n) ? a : b).add(q);
    }
    return [...a, ...b];
  }

  final o = dari(tangan).take(jumlah).toList();
  if (o.length < jumlah) o.addAll(dari(bank).take(o.isEmpty ? 3 : jumlah - o.length).toList());
  final pakai = {for (final q in o) q.n}, sudah = <String>{};
  var teks = 0;
  for (final longgar in const [false, true]) {
    if (o.length >= jumlah) break;
    final l = [for (final h in bg.hal) ..._potongan(h, longgar)]..shuffle(_acak);
    final lain = l.length > 24 ? l : [...l, for (final h in ([for (final h in hal) if (!bg.hal.contains(h)) h]..shuffle(_acak)).take(14)) ..._potongan(h, longgar)];
    for (final putar in const [0, 1]) {
      for (final p in l) {
        if (o.length >= jumlah) break;
        if (putar == 0 && pakai.contains(p.n) || sudah.contains(p.tr)) continue;
        final q = teks.isOdd ? _soalTempat(p, bg, hal) ?? _soalArti(p, lain) : _soalArti(p, lain) ?? _soalTempat(p, bg, hal);
        if (q == null) continue;
        o.add(q);
        teks++;
        sudah.add(p.tr);
        pakai.add(p.n);
      }
    }
  }
  return o..shuffle(_acak);
}

// ---------- layar ----------
Widget _kotak(WarnaQuran w, List<Widget> anak) => Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Material(
        color: w.isi,
        borderRadius: BorderRadius.circular(18),
        clipBehavior: Clip.antiAlias,
        child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: anak)),
      ),
    );
Widget _jd(String t, WarnaQuran w) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(t, style: TextStyle(fontSize: 16.5, height: 1.35, fontWeight: FontWeight.w700, color: w.tinta)));

/// Baris kitab yang sedang dipelajari, atau satu ajakan bila belum ada. [hanya] = kitab yang boleh tampil di tempat itu.
class AjakBelajar extends StatelessWidget {
  const AjakBelajar({super.key, this.hanya});
  final List<String>? hanya;

  static List<Kitab> bisa([List<String>? hanya]) => [for (final m in Maktabah.kitab) if ((m.src == 'paket' || m.src == 'arbain') && m.bisaDibaca && (hanya == null || hanya.contains(m.k))) m];

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: AturKitab.berubah,
        builder: (context, _) {
          final w = WarnaQuran.dari(context, AturKitab.tema).gelap ? WarnaQuran.belajarMalam : WarnaQuran.belajar, l = [for (final m in bisa(hanya)) if (AturKitab.targetBelajar(m.k) > 0) m];
          return Material(
            color: w.isi,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: w.garis)),
            clipBehavior: Clip.antiAlias,
            child: Column(children: [
              for (final m in l.take(3)) BarisKitab(m, w: w, sub: 'Sedang dipelajari, ${AturKitab.targetBelajar(m.k)} ${m.satuan} sehari', ketuk: () => buka(context, LayarBelajarKitab(k: m.k))),
              if (l.isEmpty)
                ListTile(
                  key: const Key('ajak-belajar'),
                  leading: Container(width: 42, height: 42, decoration: BoxDecoration(color: w.gelap ? const Color(0xFF3A2E17) : const Color(0xFFFCEFD3), borderRadius: BorderRadius.circular(12)), child: Icon(Icons.track_changes, color: w.sorot, size: 21)),
                  title: Text('Belajar kitab tiap hari', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
                  subtitle: Text('Target baca harian dan kuis singkat tiap bagian', style: TextStyle(color: w.redup)),
                  trailing: Icon(Icons.chevron_right, color: w.redup),
                  onTap: () => buka(context, hanya?.length == 1 ? LayarBelajarKitab(k: hanya!.first) : const LayarPilihBelajar()),
                ),
            ]),
          );
        },
      );
}

class LayarPilihBelajar extends StatelessWidget {
  const LayarPilihBelajar({super.key});
  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Belajar kitab tiap hari',
        isi: (context, w) {
          final l = AjakBelajar.bisa();
          return ListView(padding: EdgeInsets.fromLTRB(14, 6, 14, 28 + MediaQuery.paddingOf(context).bottom), children: [
            Text('Pilih satu kitab, tentukan berapa banyak yang dibaca setiap hari, lalu uji pemahaman dengan kuis 5 soal di setiap bagian.', style: TextStyle(height: 1.55, color: w.redup)),
            const SizedBox(height: 14),
            Material(
              color: w.isi,
              borderRadius: BorderRadius.circular(18),
              clipBehavior: Clip.antiAlias,
              child: Column(children: [for (final m in l) BarisKitab(m, w: w, sub: AturKitab.targetBelajar(m.k) > 0 ? 'Sedang dipelajari' : m.jenis.isNotEmpty ? m.jenis : m.hubungan, ketuk: () => buka(context, LayarBelajarKitab(k: m.k)))]),
            ),
          ]);
        },
      );
}

class LayarBelajarKitab extends StatefulWidget {
  const LayarBelajarKitab({super.key, required this.k});
  final String k;
  @override
  State<LayarBelajarKitab> createState() => _LayarBelajarKitabState();
}

class _LayarBelajarKitabState extends State<LayarBelajarKitab> {
  List<HalamanKitab> hal = const [];
  int target = 1, dari = 0;
  bool atur = false;

  @override
  void initState() {
    super.initState();
    Coretan.masuk.addListener(_segar);
  }

  void _segar() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    Coretan.masuk.removeListener(_segar);
    Coretan.tutup(widget.k);
    super.dispose();
  }

  void _baca(List<HalamanKitab> l) => bukaKitab(context, widget.k, n: l.first.n, terbuka: [for (final h in l) h.n]);

  Widget _pilihTarget(int nilai, Kitab m, ValueChanged<int> f) => SegmentedButton<int>(showSelectedIcon: false, segments: [for (final t in pilihanTarget) ButtonSegment(value: t, label: Text('$t'))], selected: {if (pilihanTarget.contains(nilai)) nilai}, emptySelectionAllowed: true, onSelectionChanged: (v) => v.isEmpty ? null : f(v.first));

  @override
  Widget build(BuildContext context) {
    final k = widget.k, m = Maktabah.cari(k);
    return KerangkaKitab(
      judul: m?.judul ?? 'Belajar kitab',
      pemuat: () async {
        hal = await Maktabah.buka(k);
        unawaited(Coretan.buka(k));
      },
      sudah: () => false,
      isi: (context, w) {
        final km = Maktabah.cari(k)!, r = RingkasBelajar.dari(k, hal), akhir = AturKitab.riwayat.where((x) => x.k == k).firstOrNull, i = akhir == null ? -1 : hal.indexWhere((h) => h.n == akhir.n), sisa = math.max(0, r.target - r.hariIni.length);
        return ListView(padding: EdgeInsets.fromLTRB(14, 6, 14, 28 + MediaQuery.paddingOf(context).bottom), children: [
          if (r.target == 0)
            _kotak(w, [
              _jd('Berapa ${km.satuan} yang ingin dibaca setiap hari?', w),
              _pilihTarget(target, km, (v) => setState(() => target = v)),
              if (i > 0) ...[
                const SizedBox(height: 12),
                for (final (v, t) in [(0, 'Mulai dari awal kitab'), (i, 'Mulai dari terakhir dibaca')])
                  ListTile(contentPadding: EdgeInsets.zero, leading: Icon(dari == v ? Icons.radio_button_checked : Icons.radio_button_off, color: dari == v ? WarnaQuran.hijau : w.redup), title: Text(t, style: TextStyle(color: w.tinta)), subtitle: Text(hal[v].judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: w.redup)), onTap: () => setState(() => dari = v)),
              ],
              const SizedBox(height: 14),
              FilledButton(key: const Key('mulai-belajar'), onPressed: () => AturKitab.mulaiBelajar(k, target, hal[dari].n), child: const Text('Mulai belajar')),
              const SizedBox(height: 8),
              Text('Setiap selesai satu bagian ada kuis 5 soal dari isi kitabnya.', style: TextStyle(fontSize: 13, height: 1.45, color: w.redup)),
            ])
          else ...[
            _kotak(w, [
              _jd('Hari ini, ${math.min(r.hariIni.length, r.target)} dari ${r.target} ${km.satuan}', w),
              ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: r.target == 0 ? 0 : (r.hariIni.length / r.target).clamp(0, 1).toDouble(), minHeight: 7, color: WarnaQuran.emas, backgroundColor: w.garis)),
              const SizedBox(height: 14),
              if (r.tamat)
                Text('Alhamdulillah, seluruh kitab sudah dibaca. Kuis tiap bagian tetap bisa diulang.', style: TextStyle(height: 1.5, color: w.tinta))
              else if (r.sampai) ...[
                Text('Target hari ini selesai. Besok dilanjutkan dari ${r.berikut.first.judul}.', style: TextStyle(height: 1.5, color: w.tinta)),
                const SizedBox(height: 10),
                OutlinedButton(onPressed: () => _baca([r.berikut.first]), child: const Text('Baca satu lagi')),
              ] else ...[
                Text('Berikutnya', style: TextStyle(fontSize: 13, color: w.redup)),
                Text(r.berikut.first.judul, style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w600, color: w.tinta)),
                const SizedBox(height: 10),
                FilledButton.icon(key: const Key('baca-target'), onPressed: () => _baca(r.berikut.take(sisa).toList()), icon: const Icon(Icons.menu_book_outlined, size: 20), label: const Text('Baca')),
              ],
            ]),
            _kotak(w, [
              _jd('Tujuh hari terakhir', w),
              Row(children: [
                for (final d in r.pekan)
                  Expanded(
                    child: Semantics(
                      label: '${d.hari}: ${d.n} ${km.satuan}',
                      excludeSemantics: true,
                      child: Column(children: [
                        Container(
                          width: 34,
                          height: 34,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(shape: BoxShape.circle, color: d.n >= r.target ? WarnaQuran.hijau : d.n > 0 ? WarnaQuran.emas.withValues(alpha: .35) : w.garis, border: d.ini ? Border.all(color: w.sorot, width: 2) : null),
                          child: Text(d.n > 0 ? '${d.n}' : '', textScaler: TextScaler.noScaling, style: TextStyle(fontWeight: FontWeight.w700, color: d.n >= r.target ? Colors.white : w.tinta)),
                        ),
                        const SizedBox(height: 4),
                        Text(d.hari, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 12, fontWeight: d.ini ? FontWeight.w700 : null, color: w.redup)),
                      ]),
                    ),
                  ),
              ]),
            ]),
            _kotak(w, [
              Text('${r.sudah} dari ${hal.length} ${km.satuan} sudah dibaca', style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)),
              const SizedBox(height: 8),
              ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: r.sudah / hal.length, minHeight: 6, color: WarnaQuran.hijau, backgroundColor: w.garis)),
              if (atur) ...[
                const SizedBox(height: 12),
                _pilihTarget(r.target, km, (v) {
                  AturKitab.gantiTarget(k, v);
                  setState(() => atur = false);
                  pesan(context, 'Target menjadi $v ${km.satuan} sehari');
                }),
              ],
              Wrap(children: [
                TextButton(onPressed: () => setState(() => atur = !atur), child: Text(atur ? 'Batal' : 'Ubah target')),
                TextButton(
                  onPressed: () {
                    AturKitab.berhentiBelajar(k);
                    pesan(context, 'Target harian dihentikan. Bacaan dan nilai tetap tersimpan.');
                  },
                  child: const Text('Hentikan target'),
                ),
              ]),
            ]),
          ],
          _kotak(w, [
            _jd('Bagian dan kuis', w),
            for (final b in BagianKitab.dari(hal))
              if (b.hal.where((h) => AturKitab.sudahDibaca(k, h.n)).length case final s)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(children: [
                    Expanded(
                      child: InkWell(
                        onTap: () => _baca([b.hal.firstWhere((h) => !AturKitab.sudahDibaca(k, h.n), orElse: () => b.hal.first)]),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(b.nama, style: TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w600, color: w.tinta)),
                          Text(s == b.hal.length ? 'Sudah dibaca' : s > 0 ? '$s dari ${b.hal.length} ${km.satuan} dibaca' : '${b.hal.length} ${km.satuan}', style: TextStyle(fontSize: 13, color: w.redup)),
                        ]),
                      ),
                    ),
                    const SizedBox(width: 10),
                    if (AturKitab.nilaiKuis(k, b.id) case final v)
                      FilledButton.tonal(key: Key('kuis-${b.id}'), onPressed: () => buka(context, LayarKuisKitab(k: k, id: b.id)), child: Text(v == null ? 'Kuis' : 'Nilai $v')),
                  ]),
                ),
          ]),
          Text(Coretan.pelaku.isEmpty ? 'Tersimpan di perangkat ini saja. Masuk dengan akun pondok supaya tetap ada saat ganti HP.' : 'Target, bacaan, dan nilai kuis ikut akun Anda, jadi tetap ada saat ganti HP.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)),
        ]);
      },
    );
  }
}

// ---------- kuis ----------
class LayarKuisKitab extends StatefulWidget {
  const LayarKuisKitab({super.key, required this.k, required this.id});
  final String k;
  final int id;
  @override
  State<LayarKuisKitab> createState() => _LayarKuisKitabState();
}

class _LayarKuisKitabState extends State<LayarKuisKitab> {
  List<HalamanKitab> hal = const [];
  List<SoalKitab> soal = const [];
  BagianKitab? bagian;
  int i = 0;
  int? jawab;
  final salah = <int>[];

  void _mulai() {
    soal = bagian == null ? const [] : soalBagian(widget.k, bagian!, hal);
    i = 0;
    jawab = null;
    salah.clear();
  }

  void _lanjut() {
    setState(() {
      jawab = null;
      i++;
    });
    if (i >= soal.length) AturKitab.simpanNilai(widget.k, widget.id, ((soal.length - salah.length) * 100 / soal.length).round());
  }

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Kuis',
        pemuat: () async {
          hal = await Maktabah.buka(widget.k);
          bagian = BagianKitab.dari(hal).where((b) => b.id == widget.id).firstOrNull;
          _mulai();
        },
        sudah: () => false,
        isi: (context, w) {
          final m = Maktabah.cari(widget.k)!, aman = MediaQuery.paddingOf(context).bottom;
          if (soal.isEmpty) return const Center(child: Keadaan('Belum ada soal untuk bagian ini.', ikon: Icons.quiz_outlined));
          if (i >= soal.length) {
            final benar = soal.length - salah.length, p = benar * 100 / soal.length, perlu = [for (final n in salah.toSet()) ...hal.where((h) => h.n == n)];
            return ListView(padding: EdgeInsets.fromLTRB(16, 24, 16, 28 + aman), children: [
              Text('$benar dari ${soal.length}', key: const Key('skor'), textAlign: TextAlign.center, style: TextStyle(fontSize: 40, fontWeight: FontWeight.w700, color: w.sorot)),
              Text('jawaban benar', textAlign: TextAlign.center, style: TextStyle(color: w.redup)),
              const SizedBox(height: 14),
              Text(p >= 80 ? 'Alhamdulillah, bagian ini sudah dipahami.' : p >= nilaiLulus ? 'Sudah cukup baik. Baca lagi yang belum tepat.' : 'Baca lagi bagian ini, lalu coba kuisnya sekali lagi.', textAlign: TextAlign.center, style: TextStyle(fontSize: 15.5, height: 1.5, color: w.tinta)),
              const SizedBox(height: 18),
              if (perlu.isNotEmpty)
                _kotak(w, [
                  _jd('Perlu dibaca lagi', w),
                  for (final h in perlu) ListTile(contentPadding: EdgeInsets.zero, title: Text(h.judul, style: TextStyle(color: w.tinta)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => bukaKitab(context, widget.k, n: h.n, terbuka: [h.n])),
                ]),
              FilledButton(onPressed: () => Navigator.maybePop(context), child: const Text('Selesai')),
              TextButton(onPressed: () => setState(_mulai), child: const Text('Ulangi dengan soal baru')),
            ]);
          }
          final q = soal[i], j = jawab;
          return ListView(padding: EdgeInsets.fromLTRB(16, 8, 16, 28 + aman), children: [
            Text('${m.judul}, soal ${i + 1} dari ${soal.length}', style: TextStyle(color: w.redup)),
            const SizedBox(height: 8),
            ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: (i + (j != null ? 1 : 0)) / soal.length, minHeight: 6, color: WarnaQuran.emas, backgroundColor: w.garis)),
            const SizedBox(height: 18),
            Text(q.tanya, style: TextStyle(fontSize: 18, height: 1.4, fontWeight: FontWeight.w700, color: w.tinta)),
            if (q.arab.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(q.arab, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 24, height: 1.9, color: w.sorot))),
            if (q.kutip.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(q.kutip, style: TextStyle(fontSize: 15.5, height: 1.6, fontStyle: FontStyle.italic, color: w.tinta))),
            const SizedBox(height: 16),
            for (final (x, t) in q.pilihan.indexed)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Material(
                  color: j == null ? w.isi : x == q.benar ? const Color(0xFF1F7A5C) : x == j ? const Color(0xFFB3402E) : w.isi,
                  borderRadius: BorderRadius.circular(14),
                  child: InkWell(
                    key: Key('jawab-$x'),
                    borderRadius: BorderRadius.circular(14),
                    onTap: j != null
                        ? null
                        : () => setState(() {
                              jawab = x;
                              if (x != q.benar) salah.add(q.n);
                            }),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(children: [
                        Expanded(child: Text(t, style: TextStyle(fontSize: 15.5, height: 1.45, color: j != null && (x == q.benar || x == j) ? Colors.white : w.tinta))),
                        if (j != null && (x == q.benar || x == j)) Icon(x == q.benar ? Icons.check : Icons.close, color: Colors.white),
                      ]),
                    ),
                  ),
                ),
              ),
            if (j != null) ...[
              Text(j == q.benar ? 'Benar' : 'Belum tepat', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: w.tinta)),
              if (q.jelas.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(q.jelas, style: TextStyle(height: 1.55, color: w.redup))),
              const SizedBox(height: 14),
              FilledButton(key: const Key('lanjut-kuis'), onPressed: _lanjut, child: Text(i + 1 < soal.length ? 'Soal berikutnya' : 'Lihat hasil')),
            ],
          ]);
        },
      );
}
