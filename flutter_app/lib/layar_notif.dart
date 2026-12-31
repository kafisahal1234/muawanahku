// Kotak notifikasi (lonceng): pengingat dan info 7 hari terakhir dari mk_kotak/<akun> yang ditulis server (src/notif.js, notif_rinci.js).
import 'dart:async';
import 'dart:convert';

import 'adzan.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'hp.dart';
import 'layar_info.dart';
import 'layar_izin_guru.dart';
import 'layar_kalender.dart';
import 'layar_kesantrian.dart';
import 'layar_absen.dart' show LayarAbsen;
import 'kabar.dart' show KabarData;
import 'layar_kabar.dart' show LayarKabarSatu;
import 'layar_mapel.dart' show LayarAbsenKelas, LayarJurnal;
import 'layar_setoran.dart' show DaftarSetor;
import 'layar_sholat.dart';
import 'layar_story.dart' show LayarStory;
import 'layar_bap.dart' show LayarBap;
import 'layar_kinerja.dart';
import 'layar_kurikulum.dart' show LayarRekapIzinGuru;
import 'layar_laporan.dart';
import 'layar_mutabaah.dart';
import 'layar_profil.dart' show LayarProfilSantri, LayarProfilStaf;
import 'layar_santri.dart' show LayarSantri;
import 'layar_saran.dart';
import 'layar_pemakaian.dart' show LayarPantauanAplikasi;
import 'layar_sehat.dart' show LayarCekSehat;
import 'layar_situs.dart' show LayarInfaqAdmin, LayarLaporanKonten, LayarUlasanAdmin;
import 'layar_pendaftar.dart' show LayarPendaftar, bolehPendaftar;
import 'layar_wali.dart' show LayarAnanda, LayarHafalanAnanda, LayarIzinWali, LayarRingkasBulan, LayarSaran, LayarSurveiIsi;
import 'material.dart';
import 'pendaftaran.dart';
import 'push.dart';
import 'tema.dart';

abstract final class Kotak {
  static final perubahan = ValueNotifier(0);
  static List<Dok> _isi = const [];
  static String _akun = '';
  static StreamSubscription<Dok?>? _sub;
  static bool galat = false;

  static String get _kunci => 'mk_kotak_baca_$_akun';

  /// Mulai mengikuti kotak akun yang sedang masuk; dipanggil ulang tidak apa-apa.
  static void mulai() {
    final id = Data.aktif?.id ?? '';
    if (id == _akun && _sub != null && !galat) return;
    _sub?.cancel();
    _akun = id;
    _isi = const [];
    galat = false;
    if (id.isEmpty) return;
    Hp.siap().then((_) => perubahan.value++);
    try {
      _sub = Data.dengar('kotak', id).listen((d) {
        _isi = [for (final x in (d?['item'] as List?) ?? const []) if (x is Map) x.cast<String, dynamic>()];
        galat = false;
        perubahan.value++;
      }, onError: (Object e) {
        debugPrint('kotak: $e');
        galat = true;
        perubahan.value++;
      });
    } catch (e) {
      debugPrint('kotak: $e');
      galat = true;
    }
  }

  static void berhenti() {
    _sub?.cancel();
    _sub = null;
    _isi = const [];
  }

  static int _t(Dok x) => (angka(x['t']) ?? 0).toInt();

  /// 7 hari terakhir; waktu sholat dan story baru tidak disimpan di kotak.
  static List<Dok> get item {
    final batas = DateTime.now().millisecondsSinceEpoch - 7 * 864e5, hilang = disembunyikan.toSet();
    return [for (final x in _isi) if (x['c'] != 'sholat' && !'${x['k'] ?? ''}'.startsWith('kabar-story:') && _t(x) > batas && !hilang.contains(idnya(x))) x]..sort((a, b) => _t(b).compareTo(_t(a)));
  }

  /// Yang digeser hilang dari HP ini saja; daftar aslinya di server tidak diubah dan habis sendiri setelah 7 hari.
  static String get _kunciBuang => 'mk_kotak_buang_$_akun';
  static String idnya(Dok x) => '${x['t']}|${x['k'] ?? x['j'] ?? ''}';
  static List<String> get disembunyikan => [for (final x in Hp.peta(_kunciBuang)['l'] as List? ?? const []) '$x'];
  static Future<void> _aturBuang(List<String> l) {
    final j = Hp.tulis(_kunciBuang, {'l': l.length > 300 ? l.sublist(l.length - 300) : l});
    perubahan.value++;
    return j;
  }

  static Future<void> buang(Dok x) => _aturBuang([...disembunyikan, idnya(x)]);
  static Future<void> kembalikan(Dok x) => _aturBuang([for (final y in disembunyikan) if (y != idnya(x)) y]);

  static int get terakhir => int.tryParse(Hp.teks(_kunci) ?? '') ?? 0;
  static int get belum => item.where((x) => _t(x) > terakhir).length;
  static Future<void> tandai() async {
    await Hp.tulis(_kunci, '${DateTime.now().millisecondsSinceEpoch}');
    perubahan.value++;
  }

  static String lalu(int t) {
    final d = (DateTime.now().millisecondsSinceEpoch - t) / 60000;
    if (d < 1) return 'baru saja';
    if (d < 60) return '${d.round()} mnt';
    if (d < 1440) return '${(d / 60).round()} jam';
    final h = (d / 1440).round();
    return h == 1 ? 'kemarin' : '$h hari';
  }

  static String kelompok(int t) {
    final h = DateTime.parse(L.tglWib(DateTime.now().millisecondsSinceEpoch)).difference(DateTime.parse(L.tglWib(t))).inDays;
    return h <= 0 ? 'Hari ini' : h == 1 ? 'Kemarin' : h < 7 ? 'Pekan ini' : 'Sebelumnya';
  }
}

const _ikon = <String, (IconData, String, String)>{
  'kbm': (Icons.schedule, 'green', 'Pengingat tugas'),
  'izin': (Icons.shield_outlined, 'red', 'Izin dan kesantrian'),
  'info': (Icons.campaign_outlined, 'gold', 'Info pondok'),
  'laporan': (Icons.insert_chart_outlined, 'blue', 'Laporan'),
  'harian': (Icons.favorite_border, 'gold', 'Kabar harian'),
};
(IconData, String, String) _gaya(Dok x) => RegExp(r'^m[lg]5?:').hasMatch('${x['k'] ?? ''}') ? (Icons.favorite_border, 'gold', 'Milad') : (_ikon[x['c']] ?? (Icons.notifications_none, 'green', 'Notifikasi'));

/// Lonceng di kepala Beranda dengan jumlah yang belum dibaca.
class LencanaKotak extends StatefulWidget {
  const LencanaKotak({super.key, required this.child});
  final Widget child;

  @override
  State<LencanaKotak> createState() => _LencanaKotakState();
}

class _LencanaKotakState extends State<LencanaKotak> {
  @override
  void initState() {
    super.initState();
    Kotak.mulai();
  }

  @override
  void dispose() {
    Kotak.berhenti(); // Beranda ditutup = keluar akun
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: Kotak.perubahan,
        builder: (context, _, __) => Badge(isLabelVisible: Kotak.belum > 0, label: Text('${Kotak.belum}'), offset: const Offset(-2, 2), child: widget.child),
      );
}

class LayarKotak extends StatefulWidget {
  const LayarKotak({super.key});

  @override
  State<LayarKotak> createState() => _LayarKotakState();
}

class _LayarKotakState extends State<LayarKotak> {
  late final int batas;

  @override
  void initState() {
    super.initState();
    Kotak.mulai();
    batas = Kotak.terakhir;
    WidgetsBinding.instance.addPostFrameCallback((_) => Kotak.tandai());
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: Kotak.perubahan,
        builder: (context, _, __) {
          final l = Kotak.item, baru = l.where((x) => Kotak._t(x) > batas).length, grup = <String, List<Dok>>{};
          for (final x in l) {
            (grup[Kotak.kelompok(Kotak._t(x))] ??= []).add(x);
          }
          return LayarData(
            judul: 'Notifikasi',
            bantuan: 'notifikasi',
            sub: () => baru > 0 ? '$baru belum dibaca' : 'Pengingat dan info terbaru',
            kanan: IconButton(key: const Key('atur-notif'), tooltip: 'Pengaturan notifikasi', icon: const Icon(Icons.settings_outlined, size: 22, color: Colors.white), onPressed: () => buka<void>(context, const LayarAturNotif())),
            kol: const [],
            isi: (context) => [
              Kartu(anak: [BarisDaftar(ikon: Icons.campaign_outlined, judul: 'Pengumuman pondok', ketuk: () => buka<void>(context, const LayarPengumuman()))]),
              if (Kotak.galat) const Perhatian('Riwayat notifikasi belum bisa dimuat. Coba buka lagi nanti.'),
              if (l.isEmpty && !Kotak.galat) const Keadaan('Belum ada notifikasi. Pengingat input, pengumuman, izin, milad, dan laporan akan muncul di sini.', ikon: Icons.notifications_none),
              for (final e in grup.entries)
                Kartu(judul: e.key, anak: [
                  for (final x in e.value)
                    if (_gaya(x) case (final ikon, final nada, _))
                      GeserBuang(
                        key: ValueKey('geser-${Kotak.idnya(x)}'),
                        buang: () {
                          Kotak.buang(x);
                          pesanUrung(context, 'Notifikasi dihapus dari HP ini', () => Kotak.kembalikan(x));
                        },
                        child: BarisDaftar(
                        key: Key('notif-${x['k']}'),
                        depan: Container(width: 40, height: 40, decoration: BoxDecoration(color: warnaNada(nada).$1, shape: BoxShape.circle), child: Icon(ikon, size: 20, color: warnaNada(nada).$2)),
                        judul: '${x['j'] ?? 'Notifikasi'}',
                        ket: '${ada(x['i']) ? '${x['i']}\n' : ''}${Kotak.lalu(Kotak._t(x))}',
                        kanan: Kotak._t(x) > batas ? const Icon(Icons.circle, size: 10, color: Warna.emas, semanticLabel: 'Belum dibaca') : null,
                        ketuk: () => buka<void>(context, LayarRinciNotif(x: x)),
                        ),
                      ),
                ]),
            ],
          );
        },
      );
}

/// Satu-satunya pintu pengaturan notifikasi, dibuka dari tombol di layar lonceng (permintaan pemilik 31 Des 2026).
class LayarAturNotif extends StatefulWidget {
  const LayarAturNotif({super.key});
  @override
  State<LayarAturNotif> createState() => _LayarAturNotifState();
}

class _LayarAturNotifState extends State<LayarAturNotif> {
  void _segar() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengaturan notifikasi',
        kol: const [],
        isi: (context) => [
          if (Pendaftaran.push)
            const _NotifHp()
          else
            const Catatan('Pengingat di layar HP saat aplikasi tertutup belum ada di aplikasi ini. Semua pengingatnya tetap tampil di lonceng.'),
          Kartu(judul: 'Waktu sholat', anak: [
            if (Adzan.ada)
              BarisMenu(key: const Key('notif-adzan'), ikon: Icons.volume_up_outlined, nada: Adzan.nyala ? 'green' : 'slate', judul: 'Suara adzan', ket: 'Dengarkan dan periksa izinnya', ketuk: () => buka<void>(context, const LayarAdzan()).then((_) => _segar())),
            BarisMenu(
              ikon: Icons.mosque_outlined,
              nada: pengingatSholat ? 'green' : 'slate',
              judul: 'Pengingat masuk waktu',
              ket: ketPengingat(),
              kanan: Switch(value: pengingatSholat, onChanged: (v) => aturPengingatSholat(v).then((_) => _segar())),
            ),
          ]),
        ],
      );
}

/// Keadaan notifikasi di HP ini. Menyala sendiri sesudah masuk; tombolnya hanya untuk yang ingin mematikan.
class _NotifHp extends StatelessWidget {
  const _NotifHp();

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: Push.status,
        builder: (context, s, _) {
          final (judul, ket) = switch (s) {
            StatusPush.aktif => ('Notifikasi HP menyala', 'Pengingat tetap masuk walau aplikasi ditutup.'),
            StatusPush.ditolak => ('Notifikasi HP belum diizinkan', 'Buka Pengaturan HP, pilih MuawanahQu, lalu izinkan Notifikasi.'),
            StatusPush.mati => ('Notifikasi HP dimatikan', 'Pengingat hanya tampil di halaman ini.'),
            _ => ('Notifikasi HP belum tersambung', 'Dicoba lagi sendiri saat aplikasi dibuka dengan internet.'),
          };
          return Kartu(anak: [
            BarisMenu(
              ikon: s == StatusPush.aktif ? Icons.notifications_active_outlined : Icons.notifications_off_outlined,
              nada: s == StatusPush.aktif ? 'green' : 'slate',
              judul: judul,
              ket: ket,
              kanan: Switch(
                key: const Key('notif-hp'),
                value: s == StatusPush.aktif,
                onChanged: (v) async {
                  try {
                    await (v ? Push.nyalakan() : Push.matikan());
                  } catch (_) {
                    if (context.mounted) pesan(context, 'Belum berhasil. Periksa internet, lalu coba lagi.');
                  }
                },
              ),
            ),
          ]);
        },
      );
}

/// Layar yang dituju sebuah notifikasi, bila sudah ada di aplikasi ini dan menjadi hak akun ini.
Widget? layarNotif(Dok x) {
  final p = Data.aktif!, k = '${x['k'] ?? ''}'.split(':'), jenis = k.first, id = k.length > 1 ? k[1] : '';
  if (p.wali) {
    if (id.isNotEmpty && const {'izb', 'izk', 'izs', 'iz'}.contains(jenis)) return LayarIzinSantri(id: id);
    if (id.isNotEmpty && jenis == 'bapw') return LayarBap(id: id);
    if (jenis == 'setor' || jenis == 'simak') return const LayarHafalanAnanda();
  } else {
    if (jenis == 'ml' && L.santri(id) != null) return LayarProfilSantri(id: id);
    if ((jenis == 'mg' || jenis == 'mg5') && L.staf(id) != null) return LayarProfilStaf(id: id);
  }
  Object? b = x['b'];
  if (b is String && b.isNotEmpty) {
    try {
      b = jsonDecode(b);
    } catch (_) {
      b = null;
    }
  }
  if (b is! Map) return jenis == 'rh' && !p.wali ? const LayarLaporan() : null;
  final s = '${b['s']}', q = (b['p'] as Map?) ?? const {}, hq = L.halaqahDari(p.id) != null;
  // sama untuk semua akun: langsung ke postingan atau story yang dikabarkan
  switch (s) {
    case 'kabar' when ada(q['id']):
      return LayarKabarSatu(id: '${q['id']}');
    case 'story' when ada(q['oleh']):
      return LayarStory(oleh: '${q['oleh']}');
    case 'sholat':
      return const LayarSholat();
  }
  if (p.wali) {
    return switch (s) {
      'tab' => switch (q['tab']) { 'hafalan' => const LayarHafalanAnanda(), 'ananda' => const LayarAnanda(), _ => null },
      'kalender' => const LayarKalender(),
      'pengumuman' => const LayarPengumuman(),
      'waliIzin' => const LayarIzinWali(),
      'saran' => const LayarSaran(),
      'ringkasBulan' => const LayarRingkasBulan(),
      'surveiIsi' => LayarSurveiIsi(id: '${q['id']}'),
      _ => null,
    };
  }
  return switch (s) {
    'kalender' => const LayarKalender(),
    'pengumuman' => const LayarPengumuman(),
    'absenHalaqah' => hq || ada(q['ganti']) ? LayarAbsen(idGuru: p.id, namaGuru: p.nama, halaqah: ada(q['ganti']) ? '${q['ganti']}' : null, sesiAwal: ada(q['sesi']) ? '${q['sesi']}' : null) : null,
    'tahfidz' when ada(q['ganti']) => DaftarSetor(jenis: 'ziyadah', idGuru: p.id, namaGuru: p.nama, halaqah: '${q['ganti']}'),
    'setorList' || 'ziyadah' || 'murojaah' => hq ? DaftarSetor(jenis: s == 'murojaah' || q['jenis'] == 'murojaah' ? 'murojaah' : 'ziyadah', idGuru: p.id, namaGuru: p.nama) : null,
    'absenKelas' || 'jurnalKelas' when ada(q['jid']) && ada(q['kelas']) && ada(q['mapel']) => () {
        // hari notifikasinya dikirim, bukan hari ini: jurnal yang dibuka besoknya tetap untuk pertemuan itu
        final tgl = k.length > 2 && RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(k[2]) ? k[2] : L.today(), mapel = '${q['mapel']}', jid = '${q['jid']}', kelas = '${q['kelas']}';
        return s == 'jurnalKelas' ? LayarJurnal(mapel: mapel, jid: jid, kelas: kelas, tanggal: tgl) : LayarAbsenKelas(mapel: mapel, jid: jid, kelas: kelas, tanggal: tgl);
      }(),
    'mutabaah' => const LayarMutabaah(),
    'izinAjuan' => const LayarPengajuanIzin(),
    'izinView' => LayarIzinSantri(id: '${q['id']}'),
    'bapView' => LayarBap(id: '${q['id']}'),
    'santri' => LayarSantri(sid: '${q['sid']}'),
    'profilAkun' => q['jenis'] == 'santri' ? LayarProfilSantri(id: '${q['id']}') : LayarProfilStaf(id: '${q['id']}'),
    'rekapIzinGuru' => const LayarRekapIzinGuru(),
    'izinGuru' => const LayarIzinGuru(),
    'kinerja' => const LayarKinerja(),
    'laporanBaca' => LayarSatuLaporan(id: '${q['id']}'),
    'laporan' => const LayarLaporan(),
    'saranWali' => const LayarSaranPimpinan(),
    'laporanIsi' => KabarData.pengurus ? const LayarLaporanKonten() : null,
    'pendaftarAdmin' => bolehPendaftar ? const LayarPendaftar() : null,
    'cekSehat' => const LayarCekSehat(),
    'infaqAdmin' => Data.aktif!.konten ? const LayarInfaqAdmin() : null,
    'ulasanAdmin' => Data.aktif!.konten ? const LayarUlasanAdmin() : null,
    'pantauanAplikasi' => Data.aktif!.konten ? LayarPantauanAplikasi(tab: const ['galat', 'biaya'].contains(q['tab']) ? '${q['tab']}' : 'pengguna') : null,
    _ => null,
  };
}

/// Isi "a · b: c · d" menjadi baris berlabel.
List<(String, String)> barisIsi(Object? isi) => [
      for (final (i, t) in '${isi ?? ''}'.split(RegExp(r' · |\. (?=[A-Z0-9])')).map((x) => x.trim().replaceFirst(RegExp(r'\.$'), '')).where((x) => x.isNotEmpty).indexed)
        if (RegExp(r'^([^:]{2,30}):\s*(.+)$').firstMatch(t) case final m?) (m[1]!, m[2]!) else (i == 0 ? 'Isi' : '', t),
    ];

class LayarRinciNotif extends StatelessWidget {
  const LayarRinciNotif({super.key, required this.x});
  final Dok x;

  List<(String, String)> _baris() {
    final k = '${x['k'] ?? ''}'.split(':'), id = k.length > 1 ? k[1] : '', wali = Data.aktif!.wali;
    switch (k.first) {
      case 'ml':
        final s = L.santri(id);
        if (s == null) return const [];
        return [('Nama', '${s['nama']}'), ('Kelas', 'Kelas ${s['kelas']}'), ('Pondok', 'Pondok ${L.pondokSantriDok(s)}'), if (L.asrama(s['asrama']) case final a?) ('Asrama', '${a['nama']}')];
      case 'pg':
        final p = L.get('pengumuman', id);
        return p == null ? const [] : [('Dari', L.pendek(p['oleh'])), ('Dikirim', L.fmtTgl(L.tglWib(p['ts']))), ('Isi', '${p['isi'] ?? ''}')];
      case 'iz' || 'izs' || 'izk' || 'izb':
        final i = L.get('izin', id), s = i == null ? null : L.santri(i['santri']);
        if (i == null) return const [];
        return [
          ('Santri', '${s?['nama'] ?? '-'}'), ('Jenis izin', '${i['jenis'] ?? '-'}'), if (ada(i['alasan'])) (ada(i['sebab']) ? 'Karena' : 'Alasan', L.karenaSurat(i)), ('Keluar', L.fmtDT(i['keluar'])), ('Batas kembali', L.fmtDT(i['kembali'])), //
          ('Status', i['status'] == 'kembali' ? 'Sudah kembali${i['telat'] == true ? ' (terlambat)' : ''}' : L.terlambat(i) ? 'Belum kembali, melewati batas' : L.lewatBatas(i) ? 'Belum dicatat kembali' : 'Masih izin'), if (ada(i['penjemput'])) ('Penjemput', '${i['penjemput']}'),
        ];
      case 'izg' || 'igp' when !wali:
        final i = L.get('izinGuru', id);
        return i == null ? const [] : [('Ustadz', L.pendek(i['guru'])), ('Tanggal', L.fmtTgl('${i['tanggal']}')), ('Jenis', '${i['jenis'] ?? '-'}'), if (ada(i['alasan'])) ('Alasan', '${i['alasan']}'), if (ada(i['pengganti'])) ('Digantikan oleh', L.pendek(i['pengganti']))];
      case 'lb':
        return [for (final (n, l) in L.libur(id)) (n, l['jenis'] == 'kbm' ? 'KBM mapel libur' : l['jenis'] == 'atur' ? teksLiburSebagian(l) : 'Semua kegiatan libur')];
      default:
        return barisIsi(x['i']);
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rincian notifikasi',
        sub: () => _gaya(x).$3,
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit', 'kalender', 'pengumuman', 'izin', 'izinGuru'],
        isi: (context) {
          final (ikon, nada, _) = _gaya(x);
          final w = warnaNada(nada), l = _baris().where((b) => b.$2.isNotEmpty).toList(), tujuan = layarNotif(x);
          return [
            Kartu(anak: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(width: 46, height: 46, decoration: BoxDecoration(color: w.$1, shape: BoxShape.circle), child: Icon(ikon, color: w.$2)),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${x['j'] ?? 'Notifikasi'}', style: const TextStyle(fontSize: 17, height: 1.35, fontWeight: FontWeight.w700)),
                    if (ada(x['i'])) Padding(padding: const EdgeInsets.only(top: 4), child: Text('${x['i']}', style: const TextStyle(fontSize: 14.5, height: 1.5))),
                    if (x['t'] != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text('${L.fmtTgl(L.tglWib(x['t']))}, ${Kotak.lalu(Kotak._t(x))}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
                  ]),
                ),
              ]),
            ]),
            if (l.length > 1 || (l.length == 1 && l.first.$2 != '${x['i']}'))
              Kartu(judul: 'Rincian', anak: [
                for (final (a, b) in l)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [if (a.isNotEmpty) Text(a, style: const TextStyle(fontSize: 12.5, color: Warna.redup)), Text(b, style: const TextStyle(fontSize: 14.5, height: 1.5, fontWeight: FontWeight.w600))]),
                  ),
              ]),
            if (tujuan != null) TombolUtama(key: const Key('buka-terkait'), teks: 'Buka halaman terkait', ikon: Icons.arrow_forward, ketuk: () => buka<void>(context, tujuan)),
          ];
        },
      );
}
