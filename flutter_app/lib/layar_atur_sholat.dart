// Pengaturan waktu sholat dan Notifikasi waktu sholat (permintaan pemilik 2 Jan 2027, acuannya NU Online). Kalimatnya sama dengan src/s_sholat_atur.js;
// yang berbeda hanya yang memang hanya ada di HP: izin alarm, hemat baterai, dan lokasi di latar belakang. Pilihannya di atur_sholat.dart.
import 'dart:async';

import 'adzan.dart';
import 'alat_layar.dart';
import 'atur_sholat.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_sholat.dart' show ikonSholat, pilihLokasiSholat;
import 'material.dart';
import 'tema.dart';
import 'waktu.dart';

String _sudut(double n) => (n == n.roundToDouble() ? '${n.round()}' : '$n').replaceAll('.', ',');
String _derajat(double x, String negatif, String positif) {
  final d = (x.abs() * 3600).round();
  return '${d ~/ 3600}°${d ~/ 60 % 60}\'${d % 60}" ${x < 0 ? negatif : positif}';
}

/// Kalimat di kaki Jadwal Sholat.
String caraHitung() {
  final h = hitunganSholat, m = metodeSholat.firstWhere((m) => m.$1 == h.metode);
  return aturSholat.otomatis
      ? 'Dihitung dengan standar Kemenag RI (Bimas Islam): Subuh −20°, Isya −18°, ihtiyath 2 menit. Hasilnya sama dengan jadwal resmi Kemenag.'
      : 'Dihitung dengan pengaturan Anda sendiri: ${m.$2}, Subuh −${_sudut(m.$3)}°, Isya −${_sudut(m.$4)}°.';
}

const _tebal = TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w600), _kecil = TextStyle(fontSize: 13, height: 1.4, color: Warna.redup);

/// Satu baris: ikon garis (boleh tanpa), judul, keterangan, dan isi kanannya.
class _Baris extends StatelessWidget {
  const _Baris(this.judul, {super.key, this.ket, this.ikon, this.kanan, this.ketuk});
  final String judul;
  final String? ket;
  final IconData? ikon;
  final Widget? kanan;
  final VoidCallback? ketuk;
  @override
  Widget build(BuildContext context) => InkWell(
        onTap: ketuk,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 60),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            child: Row(children: [
              if (ikon != null) ...[Icon(ikon, size: 22, color: Warna.redup), const SizedBox(width: 12)],
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(judul, style: _tebal), if (ket != null) Text(ket!, style: _kecil)])),
              if (kanan != null) ...[const SizedBox(width: 10), kanan!],
            ]),
          ),
        ),
      );
}

const _panah = Icon(Icons.chevron_right, size: 20, color: Warna.redup);

Widget _saklar(Key kunci, String t, String ket, bool nyala, ValueChanged<bool>? ubah) => MergeSemantics(child: _Baris(t, ket: ket, ketuk: ubah == null ? null : () => ubah(!nyala), kanan: Switch(key: kunci, value: nyala, onChanged: ubah)));
Widget _pilihan(Key kunci, bool on, String t, String ket, VoidCallback ketuk, [IconData? ikon]) => Semantics(inMutuallyExclusiveGroup: true, checked: on, child: _Baris(t, key: kunci, ket: ket, ikon: ikon, ketuk: ketuk, kanan: on ? const Icon(Icons.check, size: 21, color: Warna.selesai) : const SizedBox(width: 21)));

class LayarAturSholat extends StatefulWidget {
  const LayarAturSholat({super.key});
  @override
  State<LayarAturSholat> createState() => _LayarAturSholatState();
}

class _LayarAturSholatState extends State<LayarAturSholat> with WidgetsBindingObserver {
  bool _izin = true, _tanya = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _cek();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _cek();
  }

  Future<void> _cek() async {
    final x = await Adzan.keadaan();
    if (mounted) setState(() => _izin = x.latar);
  }

  Future<void> _ubah(Map<String, Object?> d) async {
    await ubahAturSholat(d);
    if (mounted) setState(() {});
  }

  Future<void> _izinkan() async {
    await Adzan.izinLatar(tanya: !_tanya);
    _tanya = true;
  }

  Future<void> _latar(bool v) async {
    await _ubah({'latar': v});
    if (v && !_izin) await _izinkan();
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengaturan waktu sholat',
        kol: const [],
        isi: (context) {
          final a = aturSholat, l = lokasiSholat, gps = l.id == 'gps', j = jadwalLengkap(jamLokasi(Data.sekarangJalan()));
          return [
            const LabelBagian('Lokasi'),
            GrupBaris(mulai: 14, [
              _Baris('Pilih lokasi', key: const Key('pilih-lokasi'), ket: l.nama, kanan: _panah, ketuk: () => pilihLokasiSholat(context).then((_) => mounted ? setState(() {}) : null)),
              _saklar(const Key('ikut'), 'Ikuti lokasi HP', gps ? 'Diperbarui sendiri setiap aplikasi dibuka' : 'Berlaku bila memakai lokasi HP. Lokasi yang dipilih sendiri tidak diubah', gps && a.ikut, gps ? (v) => _ubah({'ikut': v}) : null),
              if (Adzan.bisaLatar) _saklar(const Key('latar'), 'Perbarui di latar belakang', 'Kira-kira tiap 3 jam walau aplikasi ditutup, supaya jadwal ikut saat bepergian. Sedikit menambah pemakaian baterai', gps && a.ikut && a.latar, gps && a.ikut ? _latar : null),
            ]),
            if (Adzan.bisaLatar && gps && a.ikut && a.latar && !_izin) Perhatian('Izin lokasinya masih "saat aplikasi digunakan". Di pengaturan HP, pilih Izin, Lokasi, lalu "Izinkan sepanjang waktu".', aksi: 'Izinkan', ketuk: _izinkan),
            Catatan('Koordinat: ${_derajat(l.lat, 'LS', 'LU')}, ${_derajat(l.lng, 'BB', 'BT')}\nKetinggian: sekitar ${l.tinggi.round()} meter\n\nKetinggian diambil otomatis dari kecamatannya dan dipakai untuk menghitung Maghrib. Lokasi tidak dikirim ke server.'),
            const LabelBagian('Perhitungan'),
            GrupBaris(mulai: 14, [
              _saklar(const Key('otomatis'), 'Pengaturan otomatis', 'Kemenag RI, jadwal resmi Indonesia', a.otomatis, (v) => _ubah({'otomatis': v})),
            ]),
            if (!a.otomatis) ...[
              GrupBaris(mulai: 14, [for (final (k, t, s, i, ket) in metodeSholat) _pilihan(Key('metode-$k'), a.metode == k, t, '$ket. Subuh ${_sudut(s)}°, Isya ${_sudut(i)}°', () => _ubah({'metode': k}))]),
              const LabelBagian('Koreksi menit'),
              GrupBaris(mulai: 14, [
                for (final k in wajib)
                  () {
                    final v = a.koreksi[k]!;
                    Widget tombol(String ket, IconData i, int d) => IconButton.outlined(key: Key('koreksi-$k$d'), tooltip: '$ket $k', onPressed: (v + d).abs() > 10 ? null : () => _ubah({'koreksi': {...a.koreksi, k: v + d}}), icon: Icon(i, size: 20));
                    return _Baris(k, ket: jamTeks(j[k]!), kanan: Row(mainAxisSize: MainAxisSize.min, children: [
                      tombol('Kurangi', Icons.remove, -1),
                      SizedBox(width: 38, child: Text(v > 0 ? '+$v' : v < 0 ? '−${-v}' : '0', textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                      tombol('Tambah', Icons.add, 1),
                    ]));
                  }(),
              ]),
              const Catatan('Koreksi dipakai bila jadwal masjid di tempat Anda sedikit berbeda. Menyalakan lagi Pengaturan otomatis mengembalikan jadwal Kemenag.'),
            ],
            const LabelBagian('Pemberitahuan'),
            GrupBaris([_Baris('Notifikasi waktu sholat', key: const Key('ke-notif-sholat'), ikon: Icons.notifications_outlined, ket: ketPengingat(), kanan: _panah, ketuk: () => buka<void>(context, const LayarNotifSholat()).then((_) => mounted ? setState(() {}) : null))]),
          ];
        },
      );
}

const _rupa = {mati: (Icons.notifications_off_outlined, 'Mati'), notifBiasa: (Icons.notifications_outlined, 'Notifikasi biasa'), suaraAdzan: (Icons.volume_up_outlined, 'Suara adzan')};

/// Nama rekaman dari pondok untuk waktu itu; null = belum dipasang.
String? _rekaman(String k) {
  final r = wajib.contains(k) ? Adzan.rekaman[jenisUntuk(k)] : null;
  return r is! Map ? null : ada(r['nama']) ? '${r['nama']}' : 'Rekaman dari pondok';
}

class LayarNotifSholat extends StatefulWidget {
  const LayarNotifSholat({super.key});
  @override
  State<LayarNotifSholat> createState() => _LayarNotifSholatState();
}

class _LayarNotifSholatState extends State<LayarNotifSholat> with WidgetsBindingObserver {
  KeadaanAdzan s = (notif: true, tepat: true, suara: true, berbunyi: false, hemat: false, latar: true);
  bool pernahTanya = false;
  Timer? _t;
  StateSetter? _lembar; // lembar pilihan yang sedang terbuka ikut segar

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _cek();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _t?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _cek();
  }

  void _segar() {
    if (mounted) setState(() {});
    _lembar?.call(() {});
  }

  Future<void> _cek() async {
    final x = await Adzan.keadaan();
    if (!mounted) return;
    s = x;
    _segar();
    _t?.cancel();
    if (x.berbunyi) _t = Timer(const Duration(seconds: 2), _cek); // tombolnya kembali sendiri begitu adzan selesai
  }

  Future<void> _izin() async {
    await Adzan.izinNotif(tanya: !pernahTanya);
    pernahTanya = true;
  }

  Future<void> _coba(String k) async {
    if (s.berbunyi) {
      await Adzan.henti();
    } else if (!await Adzan.coba(wajib.indexOf(k)) && mounted) {
      pesan(context, s.notif ? 'HP sedang senyap, getar, atau Jangan Ganggu, jadi adzan tidak berbunyi.' : 'Izinkan notifikasi dulu supaya adzan bisa berbunyi.');
    }
    await Future<void>.delayed(const Duration(milliseconds: 400));
    await _cek();
  }

  Future<void> _pilih(String k) async {
    await lembar<void>(context, k, (c, set) {
      _lembar = set;
      final a = aturSholat, r = _rekaman(k);
      return [
        GrupBaris([
          for (final v in [mati, notifBiasa, if (wajib.contains(k)) suaraAdzan])
            _pilihan(Key('mode-$v'), a.waktu[k] == v, _rupa[v]!.$2, v == mati ? 'Tidak ada pemberitahuan' : v == notifBiasa ? 'Tulisan dengan nada pendek' : r ?? 'Rekaman belum dipasang pondok, sementara memakai notifikasi biasa', () async {
              await ubahAturSholat({'waktu': {...a.waktu, k: v}});
              _segar();
            }, _rupa[v]!.$1),
        ]),
        if (r != null && Adzan.diHp) TombolUtama(key: const Key('dengar-adzan'), teks: s.berbunyi ? 'Hentikan adzan' : 'Dengar adzan', ikon: s.berbunyi ? Icons.stop : Icons.play_arrow, garis: true, ketuk: () => _coba(k)),
      ];
    });
    _lembar = null;
    if (s.berbunyi) await Adzan.henti();
    await _cek();
  }

  /// Satu hal yang diperiksa: keadaannya, lalu tombol bila masih kurang.
  Widget _periksa(String judul, String ket, bool? baik, [String? aksi, VoidCallback? ketuk]) => Padding(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.only(top: 1), child: Icon(baik == null ? Icons.info_outline : baik ? Icons.check_circle_outline : Icons.error_outline, size: 20, color: baik == null ? Warna.redup : baik ? Warna.selesai : const Wt(0xFF8F5F00))),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(judul, style: _tebal),
              Text(ket, style: _kecil),
              if (aksi != null) TextButton(onPressed: ketuk, style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(48, 44)), child: Text(aksi)),
            ]),
          ),
        ]),
      );

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Notifikasi waktu sholat',
        sub: () => lokasiSholat.pendek,
        kol: const [],
        isi: (context) {
          final a = aturSholat, nyala = pengingatSholat;
          String ket(String k) => a.waktu[k] == suaraAdzan ? _rekaman(k) ?? 'Notifikasi biasa' : _rupa[a.waktu[k]]!.$2;
          return [
            GrupBaris(mulai: 14, [
              _saklar(const Key('pengingat-sholat'), 'Pengingat waktu sholat', 'Menyalakan atau mematikan semuanya', nyala, (v) => aturPengingatSholat(v).then((_) => _segar())),
              _saklar(const Key('jelang'), '15 menit sebelumnya', 'Untuk lima waktu yang tidak dimatikan', nyala && a.jelang, nyala ? (v) => ubahAturSholat({'jelang': v}).then((_) => _segar()) : null),
            ]),
            const LabelBagian('Tiap waktu'),
            Opacity(
              opacity: nyala ? 1 : .55,
              child: GrupBaris(mulai: 48, [
                for (final k in urutanSholat)
                  _Baris(k, key: Key('waktu-$k'), ikon: ikonSholat[k], ket: ket(k), ketuk: nyala ? () => _pilih(k) : null, kanan: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(a.waktu[k] == suaraAdzan && _rekaman(k) == null ? _rupa[notifBiasa]!.$1 : _rupa[a.waktu[k]]!.$1, size: 21, color: a.waktu[k] == mati ? Warna.redup : Warna.selesai),
                    const SizedBox(width: 6),
                    _panah,
                  ])),
              ]),
            ),
            if (Adzan.rekaman.isEmpty) const Catatan('Rekaman adzan belum dipasang pondok, jadi untuk sementara yang muncul notifikasi biasa.'),
            const LabelBagian('Adzan tidak berbunyi atau terlambat?'),
            GrupBaris(mulai: 46, [
              if (!Adzan.diHp)
                _periksa('Aplikasi harus terbuka', 'Di HP ini pemberitahuan waktu sholat muncul selama aplikasi terbuka. Suara adzan saat aplikasi ditutup baru ada di Android.', null)
              else ...[
                _periksa('Izin notifikasi', s.notif ? 'Sudah diizinkan' : 'Belum diizinkan, jadi pemberitahuan dan adzan tidak muncul.', s.notif, s.notif ? null : 'Izinkan notifikasi', _izin),
                _periksa('Izin alarm', s.tepat ? 'Sudah diizinkan, jadi tepat waktu walau aplikasi ditutup' : 'Belum diizinkan. Pemberitahuan bisa terlambat dan adzan tidak berbunyi saat aplikasi ditutup.', s.tepat, s.tepat ? null : 'Izinkan alarm', Adzan.izinTepat),
                _periksa('Penghemat baterai', s.hemat ? 'HP bisa menahan MuawanahQu. Bila sering terlambat, cari MuawanahQu di daftarnya lalu pilih "Jangan optimalkan" atau "Tidak dibatasi".' : 'MuawanahQu tidak ditahan penghemat baterai', s.hemat ? null : true, s.hemat ? 'Buka pengaturan baterai' : null, Adzan.izinBaterai),
                _periksa('Suara HP', s.suara ? 'Tidak senyap. Kerasnya mengikuti nada dering' : 'HP sedang senyap, getar, atau Jangan Ganggu, jadi adzan tidak berbunyi.', s.suara),
                _periksa('Merek tertentu', 'Di Xiaomi, Oppo, Vivo, dan Realme nyalakan juga "Mulai otomatis" untuk MuawanahQu di pengaturan HP, dan jangan paksa berhenti aplikasinya.', null),
              ],
              _periksa('Jadwal berbeda beberapa menit', 'Periksa lokasinya.', null, 'Pengaturan waktu sholat', () => buka<void>(context, const LayarAturSholat()).then((_) => _segar())),
            ]),
            if (Adzan.ada) const Catatan('Untuk menghentikan adzan, tekan Hentikan adzan di notifikasinya. Adzan juga berhenti sendiri saat ada telepon.'),
          ];
        },
      );
}
