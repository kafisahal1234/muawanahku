// Jadwal Sholat lengkap: hitung mundur, jadwal per tanggal, pilihan lokasi, dan pengingat masuk waktu (isi sama dengan web).
import 'dart:async';

import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'hp.dart';
import 'kartu_sholat.dart' show sisaTeks;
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

Future<void> _simpanLokasi(LokasiSholat l) {
  lokasiSholat = l;
  return Hp.tulis(_kunci, {'id': l.id, 'nama': l.nama, 'pendek': l.pendek, 'lat': l.lat, 'lng': l.lng, 'zona': l.zona, 'tinggi': l.tinggi});
}

bool get pengingatSholat => Hp.teks('mq:adzan') != '0';
Future<void> aturPengingatSholat(bool v) => Hp.tulis('mq:adzan', v ? '1' : '0');

const _ikon = {'Imsak': Icons.nights_stay_outlined, 'Subuh': Icons.nightlight_outlined, 'Terbit': Icons.wb_twilight, 'Dhuha': Icons.wb_sunny_outlined, 'Zuhur': Icons.light_mode_outlined, 'Ashar': Icons.wb_sunny_outlined, 'Maghrib': Icons.wb_twilight, 'Isya': Icons.nights_stay_outlined};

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
    return Scaffold(
      body: Column(children: [
        Kepala(
          judul: 'Jadwal Sholat',
          sub: lokasiSholat.nama,
          kanan: IconButton(key: const Key('ganti-lokasi'), tooltip: 'Ganti lokasi', onPressed: _pilihLokasi, icon: const Icon(Icons.edit_location_alt_outlined, color: Colors.white)),
          bawah: Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 14),
            child: Semantics(
              label: 'Sholat berikutnya ${s.nama} pukul ${s.jam} $zona',
              child: Column(children: [
                Text('Menuju ${s.nama}${s.besok ? ' besok' : ''}', style: const TextStyle(color: Color(0xFFDDEFE5), fontSize: 14)),
                Text.rich(TextSpan(children: [TextSpan(text: s.jam), TextSpan(text: ' $zona', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500))]), style: const TextStyle(color: Colors.white, fontSize: 40, height: 1.15, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
                Text('${sisaTeks(s.sisa).replaceFirst('−', '')} lagi', style: const TextStyle(color: Warna.teksEmas, fontSize: 17, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                const SizedBox(height: 10),
                ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: s.jalan, minHeight: 6, color: Warna.teksEmas, backgroundColor: const Color(0x33FFFFFF))),
              ]),
            ),
          ),
        ),
        Expanded(
          child: ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 24 + MediaQuery.paddingOf(context).bottom), children: [
            Row(children: [
              IconButton(tooltip: 'Hari sebelumnya', onPressed: () => setState(() => geser--), icon: const Icon(Icons.chevron_left)),
              Expanded(
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => setState(() => geser = 0),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Column(children: [
                      Text(fmtMasehi(tgl), textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
                      Text('${fmtHijriah(tgl)}${hariIni ? '' : ' · ketuk untuk hari ini'}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                    ]),
                  ),
                ),
              ),
              IconButton(key: const Key('besok'), tooltip: 'Hari berikutnya', onPressed: () => setState(() => geser++), icon: const Icon(Icons.chevron_right)),
            ]),
            const SizedBox(height: 8),
            Card(
              margin: EdgeInsets.zero,
              color: Warna.kartu,
              surfaceTintColor: Colors.transparent,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              clipBehavior: Clip.antiAlias,
              child: Column(children: [
                for (final k in urutanSholat)
                  AnimatedContainer(
                    key: Key('sholat-$k'),
                    duration: gerak(context, 250),
                    constraints: const BoxConstraints(minHeight: 54),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    color: hariIni && kini == k ? Warna.hijauMuda : Warna.kartu,
                    child: Row(children: [
                      Icon(_ikon[k], size: 21, color: hariIni && kini == k ? Warna.hijau : Warna.redup),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
                          Text(k, style: TextStyle(fontSize: 16, fontWeight: wajib.contains(k) ? FontWeight.w700 : FontWeight.w500)),
                          if (hariIni && kini == k) const Text('sedang berlangsung', style: TextStyle(fontSize: 12.5, color: Warna.hijau)) else if (hariIni && !s.besok && s.nama == k) const Text('berikutnya', style: TextStyle(fontSize: 12.5, color: Wt(0xFF8F5F00))),
                        ]),
                      ),
                      Text(jamTeks(j[k]!), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                    ]),
                  ),
              ]),
            ),
            const SizedBox(height: 12),
            Card(
              margin: EdgeInsets.zero,
              color: Warna.kartu,
              surfaceTintColor: Colors.transparent,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              child: SwitchListTile(
                key: const Key('pengingat-sholat'),
                title: const Text('Pengingat masuk waktu', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                subtitle: const Text('Bunyi dan tampilan saat aplikasi terbuka'),
                value: pengingatSholat,
                onChanged: (v) => aturPengingatSholat(v).then((_) {
                  if (mounted) setState(() {});
                }),
              ),
            ),
            const SizedBox(height: 14),
            const Catatan('Dihitung dengan standar Kemenag RI (Bimas Islam): Subuh −20°, Isya −18°, ihtiyath 2 menit. Hasilnya sama dengan jadwal resmi Kemenag. Bila berbeda dengan masjid setempat, ikuti pengumuman masjid.'),
          ]),
        ),
      ]),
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
      HapticFeedback.heavyImpact();
      SystemSound.play(SystemSoundType.alert);
      showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          icon: const Icon(Icons.nightlight_round, color: Warna.emas, size: 38),
          title: Text('Telah masuk waktu $k', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700)),
          content: Text('${jamTeks(j[k]!)} ${namaZona(lokasiSholat.zona)}\n\nMari tunaikan sholat tepat waktu.', textAlign: TextAlign.center),
          actionsAlignment: MainAxisAlignment.center,
          actions: [FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Tutup'))],
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
