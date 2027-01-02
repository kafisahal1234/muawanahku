// Bantuan, panduan, yang baru, kebijakan privasi, dan tentang aplikasi (src/s_system.js, petunjuk.js, panduan.js, yangbaru.js).

import 'alat_layar.dart';
import 'berkas.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'hp.dart';
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_akun.dart' show versiHp;
import 'layar_cara_nilai.dart';
import 'layar_situs.dart' show DaftarSekali;
import 'material.dart';
import 'tema.dart';

const _tim = 'Tim IT Pondok', _namaTim = 'Ust. M. Kafi Sahal Muhtar, S.Pd';

class LayarBantuan extends StatelessWidget {
  const LayarBantuan({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Bantuan',
        kol: const ['kalender', 'staffEdit', 'santriEdit'],
        sub: () => 'Kontak Tim IT dan pertanyaan umum',
        isi: (context) {
          final p = Data.aktif!, no = L.get('kalender', 'setelan')?['waPondok'], siapa = p.wali ? 'wali dari ${p.nama}' : '${p.nama} (${p.keterangan})';
          return [
            Kartu(judul: _tim, anak: [
              const Text(_namaTim, style: TextStyle(fontSize: 14, color: Warna.redup)),
              const SizedBox(height: 10),
              if (waNomor(no).isEmpty)
                const Text('Nomor WhatsApp Tim IT belum diatur. Silakan datang ke kantor pondok pada jam kerja.', style: TextStyle(fontSize: 14, height: 1.5))
              else
                TombolUtama(teks: 'Chat WhatsApp Tim IT', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, no, "Assalamu'alaikum, $_tim MuawanahQu. Saya $siapa ingin bertanya tentang aplikasi MuawanahQu: ")),
            ]),
            Kartu(anak: [
              BarisDaftar(ikon: Icons.auto_stories_outlined, judul: 'Panduan singkat', ket: '3 layar pengenalan aplikasi', ketuk: () => buka<void>(context, const LayarPanduanSingkat())),
              BarisDaftar(ikon: Icons.assignment_outlined, judul: 'Panduan tiap menu', ket: 'Kegunaan dan cara memakai setiap menu', ketuk: () => buka<void>(context, const LayarPanduanMenu())),
              BarisDaftar(ikon: Icons.insights, judul: 'Cara nilai dihitung', ket: "Kehadiran, izin, sakit, terlambat, dan Mutaba'ah", ketuk: () => buka<void>(context, const LayarCaraNilai())),
            ]),
            Kartu(judul: 'Pertanyaan yang sering diajukan', anak: [for (final (t, j) in faqAplikasi) _Lipat(judul: t, anak: [Text(j, style: const TextStyle(fontSize: 14, height: 1.55))])]),
            const Catatan('Urusan akun (sandi, data santri) ditangani Admin pondok.'),
          ];
        },
      );
}

class _Lipat extends StatelessWidget {
  const _Lipat({required this.judul, required this.anak});
  final String judul;
  final List<Widget> anak;
  @override
  Widget build(BuildContext context) => Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(tilePadding: EdgeInsets.zero, childrenPadding: const EdgeInsets.only(bottom: 12), expandedCrossAxisAlignment: CrossAxisAlignment.start, title: Text(judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)), children: anak),
      );
}

class LayarPanduanSingkat extends StatelessWidget {
  const LayarPanduanSingkat({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Panduan singkat',
        kol: const [],
        isi: (context) => [
          for (final (i, (_, __, t, p)) in panduanSingkat[Data.aktif!.wali ? 'wali' : 'staff']!.indexed)
            Kartu(anak: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                CircleAvatar(radius: 17, backgroundColor: Warna.hijauMuda, child: Text('${i + 1}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Warna.hijau))),
                const SizedBox(width: 13),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: const TextStyle(fontSize: 16, height: 1.35, fontWeight: FontWeight.w700)), const SizedBox(height: 4), Text(p, style: const TextStyle(fontSize: 14.5, height: 1.55))])),
              ]),
            ]),
        ],
      );
}

class LayarPanduanMenu extends StatelessWidget {
  const LayarPanduanMenu({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Panduan tiap menu',
        kol: const [],
        isi: (context) {
          final p = Data.aktif!;
          return [
            for (final (j, r, kunci) in panduanMenu)
              if (r.isEmpty || (r == 'wali' ? p.wali : !p.wali && (r == 'staf' || r.split(' ').any(p.peran.contains))))
                Kartu(judul: j, anak: [
                  for (final k in kunci)
                    if (bantuanLayar[k] case (final t, final l)) _Lipat(judul: t, anak: [for (final x in l) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('• $x', style: const TextStyle(fontSize: 14, height: 1.5)))]),
                ]),
          ];
        },
      );
}

/// a lebih baru dari b ("v25.10" sesudah "v25.9").
bool lebihBaru(String a, String b) {
  List<int> angka(String v) => [for (final x in v.replaceFirst('v', '').split('.')) int.tryParse(x) ?? 0];
  final x = angka(a), y = angka(b);
  for (var i = 0; i < 3; i++) {
    final p = i < x.length ? x[i] : 0, q = i < y.length ? y[i] : 0;
    if (p != q) return p > q;
  }
  return false;
}

/// Pembaruan penting yang belum dilihat di HP ini, untuk staf atau wali. [lihat] = versi terakhir yang sudah dilihat.
({List<String> isi, bool cara}) belumDilihat(List<Map<String, dynamic>> semua, String lihat, bool wali) {
  final l = [for (final x in semua) if (x['penting'] == true && lebihBaru('${x['v']}', lihat) && (x[wali ? 'wali' : 'staf'] as List).isNotEmpty) x];
  return (isi: [for (final x in l) for (final t in x[wali ? 'wali' : 'staf'] as List) '$t'].take(5).toList(), cara: l.any((x) => x['cara'] == true));
}

/// Lembar "Yang baru" sekali sesudah pembaruan penting (LembarBaru di src/yangbaru.js). Pemasangan baru di HP ini: tidak perlu.
Future<void> ajakYangBaru(BuildContext context) async {
  const kunci = 'mq:baru-lihat';
  if (Data.contoh || Data.aktif == null) return;
  final List<Map<String, dynamic>> semua;
  try {
    semua = [for (final x in await Berkas.json<List>('hp/yang-baru')) Map<String, dynamic>.from(x as Map)];
  } catch (_) {
    return; // belum terunduh: dicoba lagi saat aplikasi dibuka berikutnya
  }
  if (semua.isEmpty || !context.mounted || Data.aktif == null || !(ModalRoute.of(context)?.isCurrent ?? false)) return;
  final kini = '${semua.first['v']}', lihat = Hp.teks(kunci) ?? (Hp.semua().isEmpty ? kini : 'v25.2'), b = belumDilihat(semua, lihat, Data.aktif!.wali);
  await Hp.tulis(kunci, kini);
  if (b.isi.isEmpty || !context.mounted) return;
  await lembar<void>(context, 'Yang baru di aplikasi', (c, _) => [
        for (final t in b.isi) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text('• $t', style: const TextStyle(fontSize: 14.5, height: 1.5))),
        const SizedBox(height: 4),
        TombolUtama(teks: 'Mengerti', ikon: null, ketuk: () async => Navigator.pop(c)),
        if (b.cara) const TombolCaraNilai(tutup: true),
      ]);
}

class LayarYangBaru extends StatefulWidget {
  const LayarYangBaru({super.key});
  @override
  State<LayarYangBaru> createState() => _LayarYangBaruState();
}

class _LayarYangBaruState extends State<LayarYangBaru> {
  int n = 10;
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Yang baru di aplikasi',
        kol: const [],
        isi: (context) => [
          DaftarSekali(
            muat: () async => [for (final x in await Berkas.json<List>('hp/yang-baru')) Map<String, dynamic>.from(x as Map)],
            isi: (context, semua, _) {
              final k = Data.aktif!.wali ? 'wali' : 'staf', l = [for (final x in semua) if ((x[k] as List).isNotEmpty) x];
              return [
                for (final x in l.take(n)) Kartu(judul: '${x['v']}', kanan: Text('${x['tgl']}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [for (final t in x[k] as List) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('• $t', style: const TextStyle(fontSize: 14.5, height: 1.5))), if (x['cara'] == true) const TombolCaraNilai()]),
                if (l.length > n) TextButton(onPressed: () => setState(() => n += 20), child: const Text('Tampilkan yang lebih lama')),
              ];
            },
          ),
        ],
      );
}

class LayarPrivasi extends StatelessWidget {
  const LayarPrivasi({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kebijakan Privasi',
        kol: const [],
        sub: () => 'Berlaku sejak $privasiTgl',
        isi: (context) => [
          Kartu(anak: [
            for (final (j, t) in privasiIsi) Padding(padding: EdgeInsets.only(top: j == 'h' ? 10 : 0, bottom: 7), child: Text(j == 'li' ? '• $t' : t, style: TextStyle(fontSize: j == 'h' ? 16 : 14.5, height: 1.55, fontWeight: j == 'h' ? FontWeight.w700 : FontWeight.w400))),
          ]),
        ],
      );
}

class LayarTentang extends StatelessWidget {
  const LayarTentang({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tentang aplikasi',
        kol: const [],
        isi: (context) => [
          Kartu(anak: [
            Center(child: Image.asset('assets/logo.png', height: 72, semanticLabel: 'Logo MuawanahQu')),
            const SizedBox(height: 8),
            const Text('MuawanahQu', textAlign: TextAlign.center, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700)),
            const Text('Versi $versiHp', textAlign: TextAlign.center, style: TextStyle(fontSize: 13.5, height: 1.8, color: Warna.redup)),
            const BarisNilai('Pemilik', "Kampung Qur'an Al Muawanah"),
            const BarisNilai('Dikembangkan oleh', '$_tim\n$_namaTim'),
            const BarisNilai('Penyimpanan data', 'Tersinkron antarperangkat'),
          ]),
          const Text("© 2026 Kampung Qur'an Al Muawanah", textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, color: Warna.redup)),
        ],
      );
}
