// Jadwal Sholat lengkap: hitung mundur, jadwal per tanggal, pilihan lokasi, dan pengingat masuk waktu (isi sama dengan web).
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';

import 'adzan.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'hp.dart';
import 'kartu_sholat.dart' show sisaTeks;
import 'lukisan.dart' show jalurRingkas;
import 'material.dart';
import 'tema.dart';
import 'waktu.dart';

const _kunci = 'muawanahqu:lokasi-sholat:v2';

/// Memasang lokasi pilihan yang tersimpan di HP (dipanggil saat aplikasi dibuka).
Future<void> pasangLokasi() async {
  await Hp.siap();
  final d = Hp.peta(_kunci);
  if (d['lat'] is! num || d['lng'] is! num || !const [7, 8, 9].contains(d['zona'])) return;
  lokasiSholat = (id: '${d['id']}', nama: '${d['nama']}', pendek: '${d['pendek'] ?? d['nama']}', lat: (d['lat']! as num).toDouble(), lng: (d['lng']! as num).toDouble(), zona: (d['zona']! as num).toInt(), tinggi: (d['tinggi'] as num? ?? 30).toDouble());
}

Future<void> _simpanLokasi(LokasiSholat l) async {
  lokasiSholat = l;
  await Hp.tulis(_kunci, {'id': l.id, 'nama': l.nama, 'pendek': l.pendek, 'lat': l.lat, 'lng': l.lng, 'zona': l.zona, 'tinggi': l.tinggi});
  if (Adzan.nyala) await Adzan.pasang();
}

bool get pengingatSholat => Hp.teks('mq:adzan') != '0';
Future<void> aturPengingatSholat(bool v) => Hp.tulis('mq:adzan', v ? '1' : '0');

const _ikon = {'Imsak': Icons.nights_stay_outlined, 'Subuh': Icons.nights_stay_outlined, 'Terbit': Icons.wb_sunny_outlined, 'Dhuha': Icons.wb_sunny_outlined, 'Zuhur': Icons.wb_sunny_outlined, 'Ashar': Icons.wb_sunny_outlined, 'Maghrib': Icons.nights_stay_outlined, 'Isya': Icons.nights_stay_outlined};

String _teksJam(num m) => jamTeks(m.toInt()).replaceAll('.', ':');

/// Siluet masjid di kaki kepala layar (gambar yang sama dengan web).
class _Siluet extends CustomPainter {
  const _Siluet();
  static final _d = jalurRingkas('M 0 90 L 0 60 L 30 60 L 30 40 L 40 28 L 50 40 L 50 60 L 90 60 L 90 30 C 90 18 104 8 110 2 C 116 8 130 18 130 30 L 130 60 L 170 60 L 170 20 L 176 20 L 176 8 L 180 8 L 180 20 L 186 20 L 186 60 L 226 60 L 226 45 C 226 35 236 29 240 25 C 244 29 254 35 254 45 L 254 60 L 304 60 L 304 35 L 312 25 L 320 35 L 320 60 L 360 60 L 360 90 Z');
  @override
  void paint(Canvas c, Size s) {
    final k = s.width / 400 > s.height / 90 ? s.width / 400 : s.height / 90;
    c
      ..clipRect(Offset.zero & s)
      ..translate((s.width - 400 * k) / 2, s.height - 90 * k)
      ..scale(k)
      ..drawPath(_d, Paint()..color = const Color(0x29000000));
  }

  @override
  bool shouldRepaint(_Siluet o) => false;
}

class LayarSholat extends StatefulWidget {
  const LayarSholat({super.key});
  @override
  State<LayarSholat> createState() => _LayarSholatState();
}

class _LayarSholatState extends State<LayarSholat> {
  Timer? _jam;
  int geser = 0;
  bool mencari = false;

  @override
  void initState() {
    super.initState();
    Hp.siap().then((_) {
      if (mounted) setState(() {});
    });
    _jam = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _jam?.cancel();
    super.dispose();
  }

  Future<void> _pakaiGps(StateSetter set, BuildContext lembar) async {
    set(() => mencari = true);
    var galat = '';
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        galat = 'Lokasi HP belum aktif. Nyalakan dulu, atau pilih kota di bawah.';
      } else {
        var izin = await Geolocator.checkPermission();
        if (izin == LocationPermission.denied) izin = await Geolocator.requestPermission();
        if (izin == LocationPermission.denied || izin == LocationPermission.deniedForever) {
          galat = 'Izin lokasi ditolak. Pilih kota di bawah.';
        } else {
          final p = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(accuracy: LocationAccuracy.low, timeLimit: Duration(seconds: 15)));
          final lng = double.parse(p.longitude.toStringAsFixed(4));
          await _simpanLokasi((id: 'gps', nama: 'Lokasi HP saat ini', pendek: 'Lokasi saya', lat: double.parse(p.latitude.toStringAsFixed(4)), lng: lng, zona: lng >= 127.5 ? 9 : lng >= 112.5 ? 8 : 7, tinggi: p.altitude > 0 ? p.altitude.roundToDouble() : 30));
        }
      }
    } catch (e) {
      debugPrint('lokasi: $e');
      galat = 'Lokasi belum ditemukan. Coba lagi atau pilih kota di bawah.';
    }
    mencari = false;
    if (!mounted) return;
    setState(() {});
    if (galat.isEmpty && lembar.mounted) Navigator.pop(lembar);
    if (galat.isNotEmpty && lembar.mounted) set(() {});
    pesan(context, galat.isEmpty ? 'Jadwal memakai lokasi HP saat ini' : galat);
  }

  void _pilihLokasi() => lembar<void>(context, 'Lokasi jadwal sholat', (c, set) => [
        const Text('Jadwal dihitung di HP ini. Lokasi tidak dikirim ke server.', style: TextStyle(fontSize: 13.5, color: Warna.redup)),
        const SizedBox(height: 12),
        FilledButton.icon(
          key: const Key('pakai-gps'),
          onPressed: mencari ? null : () => _pakaiGps(set, c),
          style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
          icon: const Icon(Icons.my_location, size: 19),
          label: Text(mencari ? 'Mencari lokasi…' : 'Pakai lokasi HP'),
        ),
        const SizedBox(height: 6),
        for (final l in daftarLokasi)
          ListTile(
            key: Key('kota-${l.id}'),
            contentPadding: EdgeInsets.zero,
            leading: Icon(l.id == 'pondok' ? Icons.home_outlined : Icons.location_on_outlined, color: Warna.hijau),
            title: Text(l.nama, style: const TextStyle(fontWeight: FontWeight.w600)),
            subtitle: Text(namaZona(l.zona)),
            trailing: lokasiSholat.id == l.id ? const Icon(Icons.check, color: Warna.selesai) : null,
            onTap: () async {
              await _simpanLokasi(l);
              if (c.mounted) Navigator.pop(c);
              if (mounted) setState(() {});
            },
          ),
      ]);

  @override
  Widget build(BuildContext context) {
    final wib = Data.sekarangJalan(), n = jamLokasi(wib), s = statusSholat(wib), tgl = DateTime.utc(n.year, n.month, n.day + geser), j = jadwalLengkap(tgl), hariIni = geser == 0;
    final menit = n.hour * 60 + n.minute, zona = namaZona(lokasiSholat.zona);
    final kini = urutanSholat.reversed.firstWhere((k) => j[k]! <= menit && k != 'Imsak' && k != 'Terbit', orElse: () => 'Isya');
    final gelap = Theme.of(context).brightness == Brightness.dark, garis = gelap ? const Color(0xFF2C2C2C) : const Color(0xFFE3EAE5), dasar = gelap ? const Color(0xFF1E1E1E) : Colors.white, redup = gelap ? const Color(0xFFA9BDB2) : const Color(0xFF5E7266), tombol = gelap ? const Color(0xFF7FD3A8) : const Color(0xFF0E8F52);
    BoxDecoration kotak(double r) => BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(r), border: Border.all(color: garis));
    Widget tanda(String t, Color teks, Color latar) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: BoxDecoration(color: latar, borderRadius: BorderRadius.circular(8)),
          child: Text(t, style: TextStyle(fontSize: 11, height: 1.4, fontWeight: FontWeight.w700, color: teks)),
        );
    Widget panah(Key? k, String t, IconData i, int d) => IconButton(key: k, tooltip: t, constraints: const BoxConstraints(minWidth: 52, minHeight: 64), onPressed: () => setState(() => geser += d), icon: Icon(i, size: 22, color: tombol));
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        backgroundColor: gelap ? const Color(0xFF121212) : const Color(0xFFF3F6F4),
        body: ListView(padding: EdgeInsets.only(bottom: 24 + MediaQuery.paddingOf(context).bottom), children: [
          Stack(children: [
            Positioned.fill(
              bottom: 40,
              child: DecoratedBox(
                decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment(-.18, -1), end: Alignment(.18, 1), colors: [Color(0xFF127A4E), Color(0xFF0B5D3B), Color(0xFF08482E)], stops: [0, .55, 1])),
                child: Align(alignment: Alignment.bottomCenter, child: SizedBox(height: 90, width: double.infinity, child: const CustomPaint(painter: _Siluet()))),
              ),
            ),
            Column(children: [
              Padding(
                padding: EdgeInsets.fromLTRB(12, MediaQuery.paddingOf(context).top + 8, 12, 0),
                child: Row(children: [
                  IconButton(key: const Key('kembali'), tooltip: 'Kembali', onPressed: () => Navigator.maybePop(context), icon: const Icon(Icons.chevron_left, size: 28, color: Colors.white)),
                  const SizedBox(width: 2),
                  const Expanded(child: Text('Jadwal Sholat', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Colors.white))),
                  IconButton(tooltip: 'Ganti lokasi', onPressed: _pilihLokasi, icon: const Icon(Icons.settings_outlined, size: 22, color: Colors.white)),
                ]),
              ),
              TextButton(
                key: const Key('ganti-lokasi'),
                onPressed: _pilihLokasi,
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  const Icon(Icons.location_on_outlined, size: 16, color: Colors.white),
                  const SizedBox(width: 5),
                  Flexible(child: Text(lokasiSholat.nama, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: Colors.white))),
                  const SizedBox(width: 9),
                  const Text('Ganti', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: Color(0xFFFFD977))),
                ]),
              ),
              Semantics(
                label: 'Sholat berikutnya ${s.nama}${s.besok ? ' besok' : ''} pukul ${s.jam} $zona',
                excludeSemantics: true,
                child: Column(children: [
                  Text.rich(TextSpan(children: [TextSpan(text: '${s.nama} ${s.jam.replaceAll('.', ':')}'), TextSpan(text: ' $zona', style: const TextStyle(fontSize: 18))]), textAlign: TextAlign.center, style: const TextStyle(fontSize: 34, height: 1.35, letterSpacing: -.5, fontWeight: FontWeight.w800, color: Colors.white)),
                  Text(sisaTeks(s.sisa), style: const TextStyle(fontSize: 22, height: 1.35, fontWeight: FontWeight.w700, color: Color(0xFFF6DA92), fontFeatures: [FontFeature.tabularFigures()])),
                ]),
              ),
              const SizedBox(height: 24),
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 16),
                decoration: kotak(18).copyWith(boxShadow: gelap ? null : const [BoxShadow(color: Color(0x66083C23), blurRadius: 24, spreadRadius: -12, offset: Offset(0, 10))]),
                child: Row(children: [
                  panah(null, 'Hari sebelumnya', Icons.chevron_left, -1),
                  Expanded(
                    child: InkWell(
                      onTap: () => setState(() => geser = 0),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        child: Column(children: [
                          Text(fmtMasehi(tgl), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          Text('${fmtHijriah(tgl)}${hariIni ? '' : ' · ketuk untuk hari ini'}', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w600, color: redup)),
                        ]),
                      ),
                    ),
                  ),
                  panah(const Key('besok'), 'Hari berikutnya', Icons.chevron_right, 1),
                ]),
              ),
            ]),
          ]),
          Container(
            margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            padding: const EdgeInsets.symmetric(vertical: 4),
            decoration: kotak(18),
            child: Column(children: [
              for (final (i, k) in urutanSholat.indexed)
                Builder(
                  key: Key('sholat-$k'),
                  builder: (_) {
                    final on = hariIni && kini == k, sebelum = i > 0 && hariIni && kini == urutanSholat[i - 1];
                    return Column(children: [
                      if (i > 0) Divider(height: 1, thickness: 1, color: on || sebelum ? Colors.transparent : (gelap ? const Color(0xFF2A2A2A) : const Color(0xFFEEF2EF))),
                      Container(
                        constraints: const BoxConstraints(minHeight: 58),
                        margin: on ? const EdgeInsets.symmetric(horizontal: 6, vertical: 2) : EdgeInsets.zero,
                        padding: EdgeInsets.symmetric(horizontal: on ? 10 : 16, vertical: 8),
                        decoration: on ? BoxDecoration(color: const Color(0xFF0B5D3B), borderRadius: BorderRadius.circular(14)) : null,
                        child: Row(children: [
                          Container(
                            width: 34,
                            height: 34,
                            decoration: BoxDecoration(color: on ? const Color(0x29FFFFFF) : (gelap ? const Color(0xFF263129) : const Color(0xFFEEF4F0)), borderRadius: BorderRadius.circular(10)),
                            child: Icon(_ikon[k], size: 20, color: on ? const Color(0xFFF6DA92) : (gelap ? const Color(0xFF7FD3A8) : const Color(0xFF0B5D3B))),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Wrap(spacing: 12, runSpacing: 2, crossAxisAlignment: WrapCrossAlignment.center, children: [
                              Text(k, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: on ? Colors.white : null)),
                              if (on) tanda('sedang berlangsung', const Color(0xFF3E2703), const Color(0xFFE2A93B)) else if (hariIni && !s.besok && s.nama == k) tanda('berikutnya', gelap ? const Color(0xFFF2D27A) : const Color(0xFF8A5A00), gelap ? const Color(0xFF3A2F14) : const Color(0xFFFBF0D6)),
                            ]),
                          ),
                          Text(_teksJam(j[k]!), style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: on ? Colors.white : null, fontFeatures: const [FontFeature.tabularFigures()])),
                        ]),
                      ),
                    ]);
                  },
                ),
            ]),
          ),
          Container(
            margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            decoration: kotak(16),
            clipBehavior: Clip.antiAlias,
            child: Material(
              type: MaterialType.transparency,
              child: SwitchListTile(
                key: const Key('pengingat-sholat'),
                title: const Text('Pengingat masuk waktu', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                subtitle: Text('Bunyi dan tampilan saat aplikasi terbuka', style: TextStyle(fontSize: 12.5, color: redup)),
                value: pengingatSholat,
                onChanged: (v) => aturPengingatSholat(v).then((_) {
                  if (mounted) setState(() {});
                }),
              ),
            ),
          ),
          if (Adzan.ada)
            Container(
              margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              decoration: kotak(16),
              clipBehavior: Clip.antiAlias,
              child: Material(
                type: MaterialType.transparency,
                child: ListTile(
                  key: const Key('suara-adzan'),
                  title: const Text('Suara adzan', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  subtitle: Text('${ketAdzan()}. Berbunyi walau aplikasi ditutup', style: TextStyle(fontSize: 12.5, color: redup)),
                  trailing: const Icon(Icons.chevron_right, size: 20),
                  onTap: () => buka<void>(context, const LayarAdzan()).then((_) {
                    if (mounted) setState(() {});
                  }),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Padding(padding: const EdgeInsets.only(top: 2), child: Icon(Icons.check, size: 16, color: tombol)),
              const SizedBox(width: 8),
              Expanded(child: Text('Dihitung dengan standar Kemenag RI (Bimas Islam): Subuh −20°, Isya −18°, ihtiyath 2 menit. Hasilnya sama dengan jadwal resmi Kemenag. Bila berbeda dengan masjid setempat, ikuti pengumuman masjid.', style: TextStyle(fontSize: 12.5, height: 1.5, color: redup))),
            ]),
          ),
        ]),
      ),
    );
  }
}

/// Selama aplikasi terbuka: memberi tahu saat masuk waktu sholat.
class PengingatSholat extends StatefulWidget {
  const PengingatSholat({super.key, required this.child});
  final Widget child;
  @override
  State<PengingatSholat> createState() => _PengingatSholatState();
}

class _PengingatSholatState extends State<PengingatSholat> {
  Timer? _t;
  final _sudah = <String>{};

  @override
  void initState() {
    super.initState();
    if (!Data.uji) _t = Timer.periodic(const Duration(seconds: 15), (_) => _cek());
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _cek() {
    if (!mounted || !pengingatSholat) return;
    final n = jamLokasi(Data.sekarangJalan()), menit = n.hour * 60 + n.minute, j = jadwalLengkap(n);
    for (final k in wajib) {
      if (menit < j[k]! || menit >= j[k]! + 2 || !_sudah.add('${ymd(n)}$k')) continue;
      final adzan = Adzan.untuk(k); // sudah berbunyi dari HP, jadi cukup tampilannya
      if (!adzan) {
        HapticFeedback.heavyImpact();
        SystemSound.play(SystemSoundType.alert);
      }
      showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          icon: const Icon(Icons.nightlight_round, color: Warna.emas, size: 38),
          title: Text('Telah masuk waktu $k', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700)),
          content: Text('${jamTeks(j[k]!)} ${namaZona(lokasiSholat.zona)}\n\nMari tunaikan sholat tepat waktu.', textAlign: TextAlign.center),
          actionsAlignment: MainAxisAlignment.center,
          actions: [
            if (adzan)
              OutlinedButton(
                onPressed: () {
                  Adzan.henti();
                  Navigator.pop(context);
                },
                child: const Text('Hentikan adzan'),
              ),
            FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Tutup')),
          ],
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
