// Layar akun wali santri: kartu ananda di Beranda, Hafalan, Perkembangan, Izin & Kedisiplinan, ringkasan bulanan, biodata,
// kontak ustadz, saran, dan survei (src/s_wali.js, izin_aju.js, simak.js, ringkas_bulan.js, saran.js, s_wa.js, s_profil.js).
// Bahasanya sehari-hari untuk orang tua; akun wali hanya membaca catatan milik ananda.
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_cetak.dart';
import 'hp.dart';
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show LayarBap;
import 'layar_kesantrian.dart' show LayarIzinSantri;
import 'layar_profil.dart' show FotoAkun, TombolFoto, biodata, hpTampil;
import 'layar_santri.dart' show KartuLencana;
import 'layar_tahsin.dart' show KartuTahsin;
import 'panel.dart';
import 'sehat.dart';
import 'tahfidz.dart';
import 'tema.dart';

const kolAnanda = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'target', 'tahsin', 'tahsinAwal', 'absenHalaqah', 'absenKelas', 'izin', 'izinGuru', 'mutabaah', 'mutLibur', 'bap', 'prestasi'];

/// Id santri milik akun wali yang sedang masuk.
String get idAnanda => Data.aktif!.id.substring(2);
Dok? get ananda => L.santri(idAnanda);
String sapaan(Dok s) => ada(s['panggilan']) ? '${s['panggilan']}'.trim() : '${s['nama']}'.trim().split(' ').first;

(String, String) kataNilai(num? p) => p == null ? ('Belum ada data', 'muted') : p >= 90 ? ('Sangat baik', 'green') : p >= 75 ? ('Baik', 'blue') : p >= 60 ? ('Cukup', 'gold') : ('Perlu perhatian', 'red');
String mutuSetoran(num v) => v >= 90 ? 'Sangat baik' : v >= 80 ? 'Baik' : v >= kkm ? 'Cukup' : 'Perlu diulang';

int _i(Object? v) => angka(v)?.toInt() ?? 0;
String _izinKata(Dok i) => i['jenis'] == 'Skorsing' ? 'skorsing' : 'izin ${'${i['jenis'] ?? ''}'.toLowerCase()}';

/// Letak hafalan sekarang: surah dan ayat.
String posisiSurah(Hafalan h) {
  if (h.khatam) return 'Khatam 30 juz';
  final (su, ay) = ayatPadaBaris(h.aktif, max(1, h.baris));
  return h.baris > 0 ? '${namaSurah[su - 1]} ayat $ay' : 'akan mulai ${namaSurah[su - 1]}';
}

/// Satu setoran dengan bahasa orang tua: judul, keterangan, warna.
(String, String, Color) teksSetoran(Dok r) {
  const hj = Color(0xFF16A34A), em = Color(0xFFE0A21B);
  switch (r['jenis']) {
    case 'ziyadah':
      final b = max(0, _i(r['sesudah']) - _i(r['sebelum']));
      return (r['lulus'] == true ? 'Hafalan baru' : 'Hafalan baru, diulang besok', b > 0 ? '${rentangAyat(_i(r['juz']), _i(r['sebelum']) + 1, _i(r['sesudah']))}, ${b % 15 == 0 ? '${b ~/ 15} halaman' : b > 15 ? '${b ~/ 15} halaman ${b % 15} baris' : '$b baris'}' : 'Juz ${r['juz']}', hj);
    case 'murojaah':
      return ('Mengulang hafalan', 'Juz ${r['juz']}, halaman ${r['halDari']}${ada(r['halSampai']) && r['halSampai'] != r['halDari'] ? ' sampai ${r['halSampai']}' : ''}', const Color(0xFF3B82F6));
    case 'manzil':
      return ('Ulangan pekanan', 'Juz ${r['juz']}', const Color(0xFF8B5CF6));
    case 'lewatiTasmi':
      return ('Juz ${r['juz']} selesai dihafal', "Ujian tasmi' juz ini menyusul; hafalan lanjut ke juz berikutnya", em);
    case 'tasmi':
      return ("Ujian tasmi' Juz ${r['juz']}", r['lulus'] == true ? 'Alhamdulillah lulus' : 'Belum lulus, akan diulang', em);
  }
  return ('${r['jenis']}', '', hj);
}

typedef HariSetoran = ({String tgl, List<({String judul, List<String> ket, List<num> nilai, Color warna})> isi});

/// Catatan setoran per hari, yang sejenis pada hari yang sama digabung.
List<HariSetoran> linimasaSetoran(Object sid, [String saring = 'semua']) {
  final l = [for (final r in L.setoranSantri(sid)) if (saring == 'semua' || (r['jenis'] == 'lewatiTasmi' ? 'tasmi' : r['jenis']) == saring) r]
    ..sort((a, b) => a['tanggal'] != b['tanggal'] ? '${b['tanggal']}'.compareTo('${a['tanggal']}') : ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
  final hasil = <HariSetoran>[];
  for (final r in l) {
    if (hasil.isEmpty || hasil.last.tgl != r['tanggal']) hasil.add((tgl: '${r['tanggal']}', isi: []));
    final (j, k, w) = teksSetoran(r);
    final n = angka(r['nilai']), g = hasil.last.isi, sama = g.where((x) => x.judul == j && const {'Hafalan baru', 'Mengulang hafalan', 'Ulangan pekanan'}.contains(j)).firstOrNull;
    if (sama != null) {
      sama.ket.insert(0, k);
      if (n != null) sama.nilai.add(n);
    } else {
      g.add((judul: j, ket: [k], nilai: [if (n != null) n], warna: w));
    }
  }
  return hasil;
}

typedef RingkasWali = ({String nada, String vonis, List<(IconData, String, String, String)> baris, bool catatan, bool kosong});

/// Rekap satu periode untuk orang tua, tanpa rincian pelanggaran dan nilai.
RingkasWali ringkasWali(Dok s, Rentang rg) {
  final sid = s['id'], kh = L.kehadiranHalaqah(sid, rg), hf = L.hafalanDalam(sid, rg), h = L.hafal(s), c = L.capaianJuz(s), mp = L.mutPersen(s, rg), pl = L.pelanggaranDalam(sid, rg), r = L.rentangHitung(rg), nm = sapaan(s);
  final kk = rata([for (final m in mapelBawaan.keys) L.kehadiranKelas(sid, m, rg).pct]);
  final iz = r.kosong ? 0 : L.all('izin').where((i) => i['santri'] == sid && i['jenis'] != 'Skorsing' && ada(i['keluar']) && L.dalam(L.tglWib(i['keluar']), r)).length;
  final ibadah = rata([mp.ibadah, mp.adab]), hadir = rata([kh.pct, kk]), nilai = [hadir, ibadah].nonNulls, kecil = nilai.isEmpty ? null : nilai.reduce(min);
  final kosong = kh.pct == null && kk == null && hf.baris == 0 && ibadah == null, catatan = pl.bap.isNotEmpty;
  String kata(num? v) => v == null ? 'Belum ada data' : v >= 90 ? 'Sangat baik' : v >= 75 ? 'Baik' : v >= 60 ? 'Cukup' : 'Perlu bimbingan';
  final (n, t) = kosong
      ? ('muted', 'Belum ada catatan pada periode ini.')
      : catatan || (kecil != null && kecil < 60)
          ? ('gold', 'Ada hal yang perlu dibicarakan bersama ustadz tentang $nm.')
          : kecil != null && kecil < 75
              ? ('blue', 'Perkembangan $nm cukup baik, masih bisa ditingkatkan.')
              : ('green', 'Alhamdulillah, perkembangan $nm baik.');
  return (
    nada: n,
    vonis: t,
    catatan: catatan,
    kosong: kosong,
    baris: [
      (Icons.menu_book_outlined, 'Hafalan', hf.baris > 0 ? 'Bertambah ${fmtAngka(hf.baris / 15)} halaman' : 'Belum ada hafalan baru', 'Total ${h.jumlah}, target semester ${fmtAngka(c.juz, 2)} dari ${fmtAngka(c.target)} juz'),
      (Icons.groups_outlined, 'Kehadiran', kata(hadir), hadir == null ? '' : 'Halaqah dan kelas'),
      (Icons.nightlight_outlined, 'Ibadah & adab', kata(ibadah), ''),
      (Icons.door_front_door_outlined, 'Izin keluar', iz > 0 ? '$iz kali' : 'Tidak ada', ''),
    ],
  );
}

Widget _vonis(RingkasWali r) {
  final (l, t, g) = warnaNada(r.nada);
  return Container(
    margin: const EdgeInsets.only(bottom: 12),
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(color: l, border: Border.all(color: g), borderRadius: BorderRadius.circular(16)),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Icon(r.nada == 'green' ? Icons.check_circle_outline : Icons.chat_bubble_outline, color: t, size: 21), const SizedBox(width: 10), Expanded(child: Text(r.vonis, style: TextStyle(fontSize: 15, height: 1.45, fontWeight: FontWeight.w600, color: t)))]),
  );
}

List<Widget> _isiRingkas(BuildContext context, Dok s, RingkasWali r) => [
      _vonis(r),
      Kartu(anak: [for (final (ic, a, b, k) in r.baris) BarisDaftar(ikon: ic, judul: b, ket: k.isEmpty ? a : '$a. $k')]),
      if (r.catatan) const Perhatian('Ada catatan dari pengasuhan pada periode ini. Silakan tanyakan langsung kepada wali asrama agar penjelasannya lengkap.'),
      Kartu(anak: [BarisDaftar(key: const Key('tanya-ustadz'), ikon: Icons.chat_outlined, judul: 'Tanya ustadz', ket: 'Penjelasan lengkap perkembangan ${sapaan(s)}', ketuk: () => buka<void>(context, const LayarKontakUstadz()))]),
    ];

// ---------- Beranda ----------
/// Pita 30 juz menurut urutan hafalan pondok.
class PitaJuz extends StatelessWidget {
  const PitaJuz(this.h, {super.key});
  final Hafalan h;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Row(children: [
          for (final j in urutanJuz)
            Expanded(
              child: Container(
                height: 16,
                margin: const EdgeInsets.symmetric(horizontal: .8),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: h.selesai.contains(j) ? WarnaDasar.hijau : const Wl(0xFFE3EBE6), borderRadius: BorderRadius.circular(3)),
                alignment: Alignment.bottomCenter,
                child: !h.khatam && j == h.aktif && !h.selesai.contains(j) ? FractionallySizedBox(heightFactor: (h.baris / h.total).clamp(0.06, 1).toDouble(), widthFactor: 1, child: const ColoredBox(color: Warna.emas)) : null,
              ),
            ),
        ]),
      );
}

/// Kartu ananda di Beranda wali: siapa, hafalan, dan empat hal pokok bulan ini.
class KartuAnanda extends StatelessWidget {
  const KartuAnanda({super.key, required this.keTab});
  final void Function(String) keTab;

  @override
  Widget build(BuildContext context) => DenganToko(
        kol: kolAnanda,
        isi: (context) {
          final s = ananda;
          if (s == null) return const SizedBox.shrink();
          final h = L.hafal(s), t = L.tahsinStatus(s), iq = L.iqra(s), iz = L.izinAktif(s['id']).firstOrNull, a = L.asrama(s['asrama']), rg = L.periodeRange('bulanan'), x = L.tahfidzDalam(s['id'], rg), kh = x.kh.pct, mp = L.mutPersen(s, rg), mut = rata([mp.ibadah, mp.adab]), pl = L.pelanggaranDalam(s['id'], rg).bap.length;
          final hanyaIqra = iq && h.selesai.isEmpty && h.baris == 0, hal = h.baris ~/ 15;
          Widget isi(String l, String? v, [(String, String)? k]) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(children: [
                  Expanded(flex: 2, child: Text(l, style: const TextStyle(fontSize: 14, color: Warna.redup))),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 3,
                    child: Wrap(alignment: WrapAlignment.end, crossAxisAlignment: WrapCrossAlignment.center, spacing: 8, runSpacing: 4, children: [
                      if (v == null) const Text('Belum ada catatan', style: TextStyle(fontSize: 13.5, color: Warna.redup)) else Text(v, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                      if (v != null && k != null) Pil(k.$1, nada: k.$2),
                    ]),
                  ),
                ]),
              );
          return Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              InkWell(
                key: const Key('kartu-ananda'),
                onTap: () => keTab('Ananda'),
                child: Row(children: [
                  FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 52),
                  const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${s['nama']}', style: const TextStyle(fontSize: 17, height: 1.25, fontWeight: FontWeight.w700)), Text('Kelas ${s['kelas']}${a == null ? '' : ', ${a['nama']}'}', style: const TextStyle(fontSize: 13.5, color: Warna.redup))])),
                  const Icon(Icons.chevron_right, color: Warna.redup),
                ]),
              ),
              if (iz != null) Padding(padding: const EdgeInsets.only(top: 12), child: Perhatian('Sedang ${_izinKata(iz)}, kembali ${L.fmtDT(iz['kembali'])}')),
              const SizedBox(height: 12),
              InkWell(
                key: const Key('hafalan-ananda'),
                onTap: () => keTab('Hafalan'),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Row(children: [
                    Expanded(child: Text(hanyaIqra ? (t?.jilid == null ? "Belajar Iqro'" : "Iqro' ${t!.jilid}") : h.khatam ? 'Khatam 30 juz' : '${h.selesai.length} juz${hal > 0 ? ' $hal halaman' : ''}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Warna.hijau))),
                    Text(hanyaIqra ? (t?.jilid == null ? '' : 'halaman ${t!.hal}') : h.khatam ? '' : 'Sekarang Juz ${h.aktif}', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
                  ]),
                  const SizedBox(height: 8),
                  if (!hanyaIqra) PitaJuz(h),
                ]),
              ),
              const SizedBox(height: 14),
              Text(rg.label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
              isi('Hadir halaqah', kh == null ? null : '$kh%', kataNilai(kh)),
              isi('Ibadah & adab', mut == null ? null : '$mut%', kataNilai(mut)),
              iq ? isi('Tahsin', x.tahsinHal > 0 ? '${x.tahsinHal} halaman' : null) : isi('Hafalan baru', x.zBaris > 0 ? '${fmtAngka(x.zBaris / 15)} halaman' : null),
              isi('Kedisiplinan', pl > 0 ? '$pl catatan' : 'Baik'),
              const AjakanWali(),
            ]),
          );
        },
      );
}

String bulanLalu() => L.geserPeriode('bulanan', L.today(), -1);

/// Ringkasan bulan lalu (tanggal 1 sampai 10) dan survei yang belum diisi.
class AjakanWali extends StatefulWidget {
  const AjakanWali({super.key});
  @override
  State<AjakanWali> createState() => _AjakanWaliState();
}

class _AjakanWaliState extends State<AjakanWali> {
  @override
  void initState() {
    super.initState();
    Hp.siap().then((_) => mounted ? setState(() {}) : null);
  }

  @override
  Widget build(BuildContext context) {
    final s = ananda, ref = bulanLalu();
    if (s == null) return const SizedBox.shrink();
    final ringkas = int.parse(L.today().substring(8)) <= 10 && Hp.teks('mq:ringkas-lihat:${s['id']}') != ref.substring(0, 7) && !ringkasWali(s, L.periodeRange('bulanan', ref)).kosong;
    return Column(children: [
      if (ringkas) BarisDaftar(key: const Key('ringkasan-siap'), ikon: Icons.insights, judul: 'Perkembangan ${sapaan(s)} bulan lalu sudah siap', ket: 'Ringkasan ${L.periodeRange('bulanan', ref).label}', ketuk: () async {
            await buka<void>(context, const LayarRingkasBulan());
            if (mounted) setState(() {});
          }),
      DenganToko(
        kol: const ['survei', 'surveiJawab'],
        isi: (context) => switch (surveiBelum(s).firstOrNull) {
          final v? => BarisDaftar(key: const Key('survei-baru'), ikon: Icons.fact_check_outlined, judul: '${v['judul']}', ket: '${(v['soal'] as List).length} pertanyaan singkat dari pondok${ada(v['sampai']) ? ', sampai ${L.fmtShort('${v['sampai']}')}' : ''}', ketuk: () => buka<void>(context, LayarSurveiIsi(id: '${v['id']}'))),
          _ => const SizedBox.shrink(),
        },
      ),
    ]);
  }
}

// ---------- Hafalan ----------
class LayarHafalanAnanda extends StatefulWidget {
  const LayarHafalanAnanda({super.key});
  @override
  State<LayarHafalanAnanda> createState() => _LayarHafalanAnandaState();
}

class _LayarHafalanAnandaState extends State<LayarHafalanAnanda> {
  String saring = 'semua';
  int hari = 7;

  static const _istilah = [
    ('Ziyadah', 'Setoran hafalan baru kepada ustadz.'), ('Murojaah', 'Mengulang hafalan lama agar tetap kuat.'), ('Manzil', 'Mengulang hafalan dalam jumlah besar (misalnya satu juz) setiap pekan.'), ("Tasmi'", 'Ujian membaca satu juz penuh tanpa melihat mushaf di depan penguji.'),
    ('Tahsin', 'Belajar memperbaiki bacaan (tajwid dan makhraj) sebelum atau selama menghafal.'), ('Halaqah', 'Kelompok kecil santri yang menyetor hafalan kepada satu ustadz.'), ("Mutaba'ah", 'Catatan ibadah dan adab harian santri di asrama.'), ('Wali asrama', 'Ustadz pengasuh (musyrif) yang mendampingi santri di asrama.'), ('Juz dan halaman', '1 juz = 20 halaman mushaf. Target hafalan 2 juz tiap semester.'),
  ];

  Widget _kartu(Dok s, Hafalan h) {
    final c = L.capaianJuz(s), hal = h.baris ~/ 15;
    return Kartu(anak: [
      Text('Total hafalan ${sapaan(s)}', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
      Text(h.khatam ? 'Khatam 30 juz' : '${h.selesai.length} juz${hal > 0 ? ' $hal halaman' : ''}', key: const Key('total-hafalan'), style: const TextStyle(fontSize: 27, height: 1.3, fontWeight: FontWeight.w700, color: Warna.hijau)),
      const SizedBox(height: 8),
      PitaJuz(h),
      if (!h.khatam) ...[
        const SizedBox(height: 12),
        BarisNilai('Sedang menghafal', 'Juz ${h.aktif}'),
        BarisNilai('Letaknya', posisiSurah(h)),
        BarisNilai('Halaman di juz ini', '$hal dari ${juzHalaman(h.aktif)}'),
        Batang(h.baris / h.total * 100),
      ],
      const SizedBox(height: 12),
      BarisNilai('Target semester ini', '${fmtAngka(c.juz, 2)} dari ${fmtAngka(c.target)} juz'),
      Batang(c.pct, nada: c.tercapai ? 'green' : 'gold'),
      Padding(padding: const EdgeInsets.only(top: 6), child: Text(c.tercapai ? 'Alhamdulillah, target semester tercapai' : 'Kurang ${fmtAngka(c.kurang)} juz lagi untuk mencapai target', style: const TextStyle(fontSize: 13, color: Warna.redup))),
    ]);
  }

  Widget _catatan(Dok s) {
    final jenis = {for (final r in L.setoranSantri(s['id'])) r['jenis'] == 'lewatiTasmi' ? 'tasmi' : '${r['jenis']}'}, l = linimasaSetoran(s['id'] as Object, saring);
    const saringan = [('semua', 'Semua'), ('ziyadah', 'Hafalan baru'), ('murojaah', 'Murojaah'), ('manzil', 'Manzil'), ('tasmi', "Tasmi'")];
    return Kartu(judul: 'Catatan setoran', anak: [
      if (jenis.length > 1)
        PilihPil<String>(isi: [for (final (k, t) in saringan) if (k == 'semua' || jenis.contains(k)) (k, t)], nilai: saring, pilih: (v) => setState(() {
              saring = v;
              hari = 7;
            })),
      if (l.isEmpty) const Keadaan('Belum ada catatan setoran.', ikon: Icons.menu_book_outlined),
      for (final g in l.take(hari)) ...[
        Padding(padding: const EdgeInsets.only(top: 14, bottom: 4), child: Text(L.fmtTgl(g.tgl), style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Warna.redup))),
        for (final b in g.isi)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(width: 9, height: 9, margin: const EdgeInsets.only(top: 6, right: 11), decoration: BoxDecoration(color: b.warna, shape: BoxShape.circle)),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(b.judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)), for (final k in b.ket) Text(k, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup))])),
              if (b.nilai.isNotEmpty)
                if (rata(b.nilai) case final v?) Pil(mutuSetoran(v), nada: v < kkm ? 'red' : v < 80 ? 'gold' : 'green'),
            ]),
          ),
      ],
      if (l.length > hari) TextButton(onPressed: () => setState(() => hari += 14), child: const Text('Tampilkan hari sebelumnya')),
    ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Hafalan Ananda',
        kol: const [...kolAnanda, 'simakRumah'],
        sub: () => '${ananda?['nama'] ?? ''}',
        kunciIsi: const Key('hafalan-wali'),
        isi: (context) {
          final s = ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          final h = L.hafal(s), t = L.tahsinStatus(s);
          return [
            if (t == null || t.quran || h.selesai.isNotEmpty || h.baris > 0) _kartu(s, h),
            if (t != null) KartuTahsin(s),
            _catatan(s),
            KartuSimak(s),
            KartuLencana(s),
            Kartu(anak: [
              Theme(
                data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
                child: ExpansionTile(tilePadding: EdgeInsets.zero, childrenPadding: EdgeInsets.zero, expandedCrossAxisAlignment: CrossAxisAlignment.start, title: const Text('Arti istilah pondok', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)), subtitle: const Text("Ziyadah, murojaah, tasmi', dan lainnya", style: TextStyle(fontSize: 13, color: Warna.redup)), children: [
                  for (final (a, b) in _istilah) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text.rich(TextSpan(children: [TextSpan(text: '$a. ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: b)]), style: const TextStyle(fontSize: 14, height: 1.5))),
                ]),
              ),
            ]),
          ];
        },
      );
}

const _hasilSimak = {'lancar': ('Lancar', 'green'), 'ragu': ('Masih ragu', 'gold'), 'ulang': ('Perlu diulang', 'red')};

/// Simak hafalan di rumah: dicatat wali, dibaca ustadz.
class KartuSimak extends StatelessWidget {
  const KartuSimak(this.s, {super.key});
  final Dok s;

  Future<void> _isi(BuildContext context) {
    final h = L.hafal(s), jz = {...h.selesai, if (!h.khatam) h.aktif}.toList();
    var juz = jz.isEmpty ? 30 : jz.last, dari = 1, sampai = 1, hasil = 'lancar', penyimak = 'Ayah', cat = '';
    return lembar<void>(context, 'Catat simakan hari ini', (c, set) => [
          const _Label('Juz yang disimak'),
          PilihPil<int>(isi: [for (final j in jz.isEmpty ? const [30] : jz) (j, 'Juz $j')], nilai: juz, pilih: (v) => set(() => juz = v)),
          Row(children: [Expanded(child: _Langkah('Dari halaman', dari, (v) => set(() => dari = v))), const SizedBox(width: 12), Expanded(child: _Langkah('Sampai halaman', sampai, (v) => set(() => sampai = v)))]),
          const _Label('Bagaimana bacaannya?'),
          PilihPil<String>(isi: [for (final e in _hasilSimak.entries) (e.key, e.value.$1)], nilai: hasil, pilih: (v) => set(() => hasil = v)),
          const _Label('Yang menyimak'),
          PilihPil<String>(isi: const [('Ayah', 'Ayah'), ('Bunda', 'Bunda'), ('Keluarga', 'Keluarga')], nilai: penyimak, pilih: (v) => set(() => penyimak = v)),
          IsianTeks(label: 'Catatan untuk ustadz (boleh kosong)', nilai: '', baris: 2, maks: 300, contoh: 'Misalnya: lancar, tapi sering lupa di awal halaman 5', ubah: (v) => cat = v),
          TombolUtama(key: const Key('simpan-simak'), teks: 'Simpan catatan simak', ketuk: () async {
            final ok = await simpan(context, () => Simpan.tulis('simakRumah', idBaru('sr'), {'santri': s['id'], 'oleh': 'w_${s['id']}', 'tanggal': L.today(), 'juz': juz, 'dari': min(dari, sampai), 'sampai': max(dari, sampai), 'hasil': hasil, 'penyimak': penyimak, 'catatan': cat.trim(), 'ts': L.kini()}), 'Catatan simak tersimpan, ustadz bisa melihatnya');
            if (ok && c.mounted) Navigator.pop(c);
          }),
        ]);
  }

  @override
  Widget build(BuildContext context) {
    final l = [for (final x in L.all('simakRumah')) if (x['santri'] == s['id']) x]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
    return Kartu(judul: 'Simak hafalan di rumah', anak: [
      Text('Saat ${sapaan(s)} di rumah, simak murojaahnya lalu catat di sini. Ustadz ikut membaca.', style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup)),
      const SizedBox(height: 10),
      TombolUtama(key: const Key('catat-simak'), teks: 'Catat simakan hari ini', ikon: Icons.add, ketuk: () => _isi(context)),
      for (final x in l.take(10))
        BarisDaftar(
          judul: 'Juz ${x['juz']}, halaman ${x['dari']}${x['sampai'] != x['dari'] ? ' sampai ${x['sampai']}' : ''}',
          ket: '${L.fmtTgl('${x['tanggal']}', false)}, disimak ${x['penyimak'] ?? 'wali'}${ada(x['catatan']) ? '\n"${x['catatan']}"' : ''}\n${x['dilihat'] is Map ? 'Dilihat ${L.pendek((x['dilihat'] as Map)['oleh'])}' : 'Belum dilihat ustadz'}',
          kanan: Pil((_hasilSimak[x['hasil']] ?? _hasilSimak['lancar']!).$1, nada: (_hasilSimak[x['hasil']] ?? _hasilSimak['lancar']!).$2),
          ketuk: () async {
            if (!await tanya(context, 'Hapus catatan simak ini?', 'Catatan ini hilang untuk ustadz juga.', 'Hapus') || !context.mounted) return;
            await simpan(context, () => Simpan.buang('simakRumah', '${x['id']}'), 'Catatan dihapus');
          },
        ),
    ]);
  }
}

class _Label extends StatelessWidget {
  const _Label(this.t);
  final String t;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(top: 12, bottom: 6), child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)));
}

class _Langkah extends StatelessWidget {
  const _Langkah(this.label, this.nilai, this.ubah);
  final String label;
  final int nilai;
  final ValueChanged<int> ubah;
  @override
  Widget build(BuildContext context) => Column(children: [
        _Label(label),
        Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          IconButton.outlined(tooltip: '$label, kurangi', onPressed: nilai > 1 ? () => ubah(nilai - 1) : null, icon: const Icon(Icons.remove)),
          SizedBox(width: 44, child: Text('$nilai', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
          IconButton.outlined(tooltip: '$label, tambah', onPressed: nilai < 20 ? () => ubah(nilai + 1) : null, icon: const Icon(Icons.add)),
        ]),
      ]);
}

// ---------- Ananda ----------
class LayarAnanda extends StatefulWidget {
  const LayarAnanda({super.key});
  @override
  State<LayarAnanda> createState() => _LayarAnandaState();
}

class _LayarAnandaState extends State<LayarAnanda> {
  final p = Periode();

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  List<Widget> _pekan(Dok s) {
    final rg = L.periodeRange('pekanan'), pd = L.pondokSantriDok(s), nm = sapaan(s), iz = L.izinAktif(s['id']).firstOrNull, kh = L.kehadiranHalaqah(s['id'], rg), kk = L.kehadiranKelas(s['id'], null, rg), x = L.tahfidzDalam(s['id'], rg), mp = L.mutPersen(s, rg), r = L.rentangHitung(rg);
    final adaHq = L.hariAktifDalam(rg, 'halaqah', pd).isNotEmpty, adaK = L.hariAktifDalam(rg, 'kbm').isNotEmpty, sakit = kh.s + kk.s, isi = kh.tot + kk.tot;
    final (w, t, k) = iz != null
        ? ('gold', 'Sedang ${_izinKata(iz)}', 'Kembali ${L.fmtDT(iz['kembali'])}')
        : sakit > 0
            ? ('gold', '$nm tercatat sakit $sakit kali pekan ini', 'Dari absen halaqah dan kelas')
            : isi > 0
                ? ('green', '$nm di pondok dan mengikuti kegiatan', 'Berdasarkan absen pekan ini')
                : !adaHq && !adaK
                    ? ('muted', 'Pekan ini tidak ada kegiatan belajar', 'Halaqah dan kelas libur')
                    : ('muted', 'Belum ada absen pekan ini', 'Kondisi tampil begitu ustadz mengabsen');
    String nada(num v) => v >= 90 ? 'green' : v >= 75 ? 'gold' : 'red';
    final ib = rata([mp.ibadah, mp.adab]);
    final kotak = <(IconData, String, String, String, String)>[
      (Icons.groups_outlined, 'Halaqah', !adaHq ? 'Libur' : kh.tot == 0 ? 'Belum' : '${kh.pct}%', !adaHq ? 'Tidak ada halaqah' : kh.tot == 0 ? 'Belum diabsen' : 'hadir ${kh.h} dari ${kh.tot} sesi', kh.tot == 0 ? 'muted' : nada(kh.pct ?? 0)),
      (
        Icons.menu_book_outlined,
        'Setoran',
        x.zBaris > 0 ? '${fmtAngka(x.zBaris / 15)} hal' : x.tahsinHal > 0 ? '${x.tahsinHal} hal' : x.muro > 0 ? '${x.muro} kali' : !adaHq ? 'Libur' : 'Belum',
        x.zBaris > 0 ? 'hafalan baru${x.muro > 0 ? ', ${x.muro} kali murojaah' : ''}' : x.tahsinHal > 0 ? "tahsin (Iqro')" : x.muro > 0 ? 'murojaah' : !adaHq ? 'Tidak ada setoran' : 'Belum ada setoran pekan ini',
        x.zBaris > 0 || x.tahsinHal > 0 || x.muro > 0 ? 'green' : 'muted'
      ),
      (Icons.school_outlined, 'Masuk kelas', !adaK ? 'Libur' : kk.tot == 0 ? 'Belum' : '${kk.pct}%', !adaK ? 'Tidak ada pelajaran' : kk.tot == 0 ? 'Belum diabsen' : 'hadir ${kk.h} dari ${kk.tot} jam pelajaran', kk.tot == 0 ? 'muted' : nada(kk.pct ?? 0)),
      (Icons.nightlight_outlined, 'Ibadah & adab', ib == null ? 'Belum' : '$ib%', ib == null ? 'Dinilai wali asrama' : 'rata-rata pekan ini', ib == null ? 'muted' : nada(ib)),
    ];
    final (l0, t0, g0) = warnaNada(w);
    return [
      Kartu(judul: '$nm pekan ini', kanan: Text(r.kosong ? rg.label.replaceFirst('Pekan ', '') : '${L.fmtShort(r.dari)} – ${L.fmtShort(r.sampai)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: l0, border: Border.all(color: g0), borderRadius: BorderRadius.circular(14)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w700, color: t0)), Text(k, style: TextStyle(fontSize: 13, color: t0))]),
        ),
        if (kotak.any((x) => x.$5 != 'muted'))
          LayoutBuilder(
            builder: (_, b) => Wrap(spacing: 10, runSpacing: 10, children: [
              for (final (i, a, v, kt, n) in kotak)
                Container(
                  width: (b.maxWidth - 10) / 2,
                  margin: const EdgeInsets.only(top: 10),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(border: Border.all(color: garis), borderRadius: BorderRadius.circular(14)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Icon(i, size: 20, color: warnaNada(n).$2), const SizedBox(height: 4), Text(a, style: const TextStyle(fontSize: 13, color: Warna.redup)), Text(v, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: warnaNada(n).$2)), Text(kt, style: const TextStyle(fontSize: 12.5, height: 1.35, color: Warna.redup))]),
                ),
            ]),
          ),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: p,
        builder: (context, _) => LayarData(
          judul: 'Perkembangan Ananda',
          kol: kolAnanda,
          sub: () => ananda == null ? '' : '${ananda!['nama']}, Kelas ${ananda!['kelas']}',
          kunciIsi: const Key('ananda-wali'),
          isi: (context) {
            final s = ananda;
            if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
            final pr = [for (final x in L.all('prestasi')) if (x['santri'] == s['id']) x]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
            return [
              ..._pekan(s),
              if (pr.isNotEmpty) Kartu(judul: 'Prestasi ananda', kanan: Pil('${pr.length} prestasi', nada: 'gold'), anak: [for (final x in pr) BarisDaftar(ikon: Icons.emoji_events_outlined, judul: '${x['capaian']}, ${x['lomba']}', ket: ['Tingkat ${x['tingkat']}', if (ada(x['penyelenggara'])) '${x['penyelenggara']}', L.fmtTgl('${x['tanggal']}')].join(', '))]),
              PilihPeriode(p: p),
              ..._isiRingkas(context, s, ringkasWali(s, p.rg)),
              Kartu(anak: [BarisDaftar(ikon: Icons.insights, judul: 'Ringkasan bulanan', ket: 'Untuk dibaca atau dikirim ke keluarga', ketuk: () => buka<void>(context, const LayarRingkasBulan()))]),
              const Catatan('Rekap ini ringkasan. Nilai UTS, UAS, dan rapor dibagikan saat pembagian rapor.'),
            ];
          },
        ),
      );
}

class LayarRingkasBulan extends StatefulWidget {
  const LayarRingkasBulan({super.key});
  @override
  State<LayarRingkasBulan> createState() => _LayarRingkasBulanState();
}

class _LayarRingkasBulanState extends State<LayarRingkasBulan> {
  late String ref = bulanLalu();

  @override
  void initState() {
    super.initState();
    Hp.tulis('mq:ringkas-lihat:$idAnanda', ref.substring(0, 7));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ringkasan bulanan',
        kol: kolAnanda,
        sub: () => '${ananda?['nama'] ?? ''}',
        bawah: () => DeretPilih<String>(diKepala: true, isi: [(bulanLalu(), L.periodeRange('bulanan', bulanLalu()).label), (L.today(), 'Bulan ini')], nilai: ref, pilih: (v) => setState(() => ref = v)),
        isi: (context) {
          final s = ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          final rg = L.periodeRange('bulanan', ref), r = ringkasWali(s, rg);
          return [
            ..._isiRingkas(context, s, r),
            if (!r.kosong)
              TombolUtama(teks: 'Kirim ke WhatsApp', ikon: Icons.send_outlined, ketuk: () async {
                final t = "Ringkasan perkembangan ${s['nama']} bulan ${rg.label}:\n\n${[for (final (_, a, b, __) in r.baris) '• $a: $b'].join('\n')}\n\n${r.vonis}\n\nMuawanahQu, Kampung Qur'an Al Muawanah";
                final ok = await launchUrl(Uri.parse('https://wa.me/?text=${Uri.encodeComponent(t)}'), mode: LaunchMode.externalApplication).catchError((_) => false);
                if (!ok && context.mounted) pesan(context, 'WhatsApp belum bisa dibuka di HP ini.');
              }),
            if (!r.kosong) ...[
              const SizedBox(height: 10),
              TombolUtama(key: const Key('ringkas-pdf'), teks: 'Unduh laporan PDF', ikon: Icons.download_rounded, garis: true, ketuk: () async => bukaCetak(context, 'Laporan ananda', Cetakan.ananda(['${s['id']}'], ref), sub: '${s['nama']}, ${rg.label}')),
            ],
            const Catatan('Ringkasan terbit tiap tanggal 1 untuk bulan sebelumnya. Nilai UTS, UAS, dan rapor dibagikan saat pembagian rapor.'),
          ];
        },
      );
}

// ---------- Izin & kedisiplinan ----------
const _jenisAju = {'Perpulangan': 'Pulang', 'Keluar': 'Keluar', 'Jenguk': 'Jenguk'};
const _statusAju = {'menunggu': ('Menunggu', 'gold'), 'disetujui': ('Disetujui', 'green'), 'ditolak': ('Belum disetujui', 'red')};

class LayarIzinWali extends StatelessWidget {
  const LayarIzinWali({super.key});

  Widget? _sehat(Dok s) {
    final r = ([for (final x in L.all('cekSehat')) if (x['santri'] == s['id'] && ada(x['bulan']) && '${x['bulan']}'.compareTo(bulanIni()) <= 0) x]..sort((a, b) => '${b['bulan']}'.compareTo('${a['bulan']}'))).firstOrNull;
    if (r == null) return null;
    final bb = angkaSehat(r['bb']), tb = angkaSehat(r['tb']), n = nadaTanda(tandaCek(r));
    final (w, a, b) = n == 'merah'
        ? ('red', 'Perlu diperiksa tenaga kesehatan', 'Ada hasil yang sebaiknya diperiksa lebih lanjut oleh dokter atau puskesmas. Silakan berbincang dengan wali asrama ananda.')
        : n.isNotEmpty
            ? ('gold', 'Perlu dicek ulang', 'Ada hasil yang akan dicek ulang pada pemeriksaan berikutnya.')
            : ('green', 'Alhamdulillah, dalam batas wajar', 'Tidak ada hasil yang perlu diperhatikan.');
    return Kartu(judul: r['bulan'] == bulanIni() ? 'Cek kesehatan bulan ini' : 'Cek kesehatan ${labelBulan('${r['bulan']}')}', anak: [
      BarisNilai('Berat badan', '${fmtSehat(bb)} kg'),
      BarisNilai('Tinggi badan', '${fmtSehat(tb)} cm'),
      BarisNilai('IMT', fmt1(imtDari(bb, tb))),
      BarisNilai('Tekanan darah', teksTensi(r)),
      BarisNilai('Gula darah', teksGula(r)),
      if (ada(r['tanggal'])) BarisNilai('Tanggal cek', L.fmtShort('${r['tanggal']}')),
      const SizedBox(height: 8),
      Text(a, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: warnaNada(w).$2)),
      Text(b, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
      const Catatan('Hasil ini pemeriksaan sederhana di pondok, bukan diagnosis dokter.'),
    ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Izin & Kedisiplinan',
        kol: const [...kolAnanda, 'izinAju', 'cekSehat'],
        sub: () => '${ananda?['nama'] ?? ''}',
        kunciIsi: const Key('izin-wali'),
        isi: (context) {
          final s = ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          num ts(Dok d) => (d['ts'] ?? 0) as num;
          final iz = [for (final i in L.all('izin')) if (i['santri'] == s['id']) i]..sort((a, b) => ts(b).compareTo(ts(a))), aktif = iz.where((i) => i['status'] == 'aktif').firstOrNull, telat = aktif != null && L.terlambat(aktif);
          final aju = [for (final a in L.all('izinAju')) if (a['santri'] == s['id']) a]..sort((a, b) => ts(b).compareTo(ts(a))), bap = [for (final b in L.all('bap')) if (b['santri'] == s['id']) b]..sort((a, b) => ts(b).compareTo(ts(a)));
          final kes = L.daftarStaf.where((g) => L.peran(g).contains('wadir_kesantrian') && (!ada(g['pondok']) || g['pondok'] == L.pondokSantriDok(s)) && waNomor(g['hp']).isNotEmpty && g['tampilWali'] != false).firstOrNull;
          return [
            Kartu(anak: [
              Row(children: [
                Icon(aktif == null ? Icons.home_outlined : Icons.door_front_door_outlined, size: 30, color: warnaNada(aktif == null ? 'green' : telat ? 'red' : 'gold').$2),
                const SizedBox(width: 14),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(aktif == null ? 'Ada di pondok' : 'Sedang ${_izinKata(aktif)}', key: const Key('status-ananda'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)), Text(aktif == null ? '${sapaan(s)} sedang mengikuti kegiatan pondok' : telat ? 'Seharusnya kembali ${L.fmtDT(aktif['kembali'])}' : 'Kembali ${L.fmtDT(aktif['kembali'])}', style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))])),
              ]),
            ]),
            if (_sehat(s) case final w?) w,
            Kartu(judul: 'Ajukan izin ananda', anak: [
              Text('Isi formulir singkat. Pengajuan tersimpan di aplikasi dan dijawab ${kes == null ? 'Wadir Kesantrian' : '${L.pendek(kes['id'])} (Wadir Kesantrian)'}; pesannya juga terbuka di WhatsApp sebagai pemberitahuan.', style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup)),
              const SizedBox(height: 10),
              TombolUtama(key: const Key('ajukan-izin'), teks: 'Ajukan izin', ikon: Icons.door_front_door_outlined, ketuk: () => buka<void>(context, LayarFormAju(kes: kes))),
              for (final a in aju.take(6))
                BarisDaftar(
                  key: Key('aju-${a['id']}'),
                  judul: '${_jenisAju[a['jenis']] ?? a['jenis']}, ${L.fmtDT(a['keluar'])}',
                  ket: '${a['alasan']}${ada((a['putusan'] as Map?)?['catatan']) ? '\nCatatan: ${(a['putusan'] as Map)['catatan']}' : ''}${a['status'] == 'menunggu' ? '\nKetuk untuk membatalkan' : ada(a['izin']) ? '\nKetuk untuk melihat surat izin' : ''}',
                  kanan: Pil((_statusAju[a['status']] ?? _statusAju['menunggu']!).$1, nada: (_statusAju[a['status']] ?? _statusAju['menunggu']!).$2),
                  ketuk: ada(a['izin'])
                      ? () => buka<void>(context, LayarIzinSantri(id: '${a['izin']}'))
                      : a['status'] != 'menunggu'
                          ? null
                          : () async {
                              if (!await tanya(context, 'Batalkan pengajuan?', '${_jenisAju[a['jenis']] ?? a['jenis']}, ${L.fmtDT(a['keluar'])}', 'Batalkan') || !context.mounted) return;
                              await simpan(context, () => Simpan.buang('izinAju', '${a['id']}'), 'Pengajuan dibatalkan');
                            },
                ),
            ]),
            Kartu(judul: 'Riwayat izin', anak: [
              if (iz.isEmpty) const Text('Belum pernah izin.', style: TextStyle(fontSize: 14, color: Warna.redup)),
              for (final i in iz) BarisDaftar(judul: i['jenis'] == 'Skorsing' ? 'Skorsing' : 'Izin ${'${i['jenis']}'.toLowerCase()}', ket: '${L.fmtDT(i['keluar'])} sampai ${L.fmtDT(i['kembali'])}${ada(i['alasan']) ? '\n${i['alasan']}' : ''}', kanan: Pil(i['status'] != 'aktif' ? 'Sudah kembali' : L.terlambat(i) ? 'Terlambat' : 'Berlangsung', nada: i['status'] != 'aktif' ? 'green' : L.terlambat(i) ? 'red' : 'gold'), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}'))),
            ]),
            Kartu(judul: 'Kedisiplinan', kanan: Pil(bap.isEmpty ? 'Bersih' : '${L.poinBap(s['id'])} poin', nada: bap.isEmpty ? 'green' : 'red'), anak: [
              if (bap.isEmpty) const Text('Tidak ada catatan pelanggaran. Semoga ananda istiqamah.', style: TextStyle(fontSize: 14, height: 1.5, color: Warna.redup)),
              for (final b in bap) BarisDaftar(judul: '${b['pelanggaranNama']}', ket: '${L.fmtTgl('${b['tanggal']}')}${ada(b['tingkat']) ? ', ${b['tingkat']}' : ''}', kanan: Pil('${b['poin']} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              if (bap.isNotEmpty) const Catatan('Catatan ini bahan pembinaan bersama. Mohon dukung ananda dari rumah.'),
            ]),
          ];
        },
      );
}

String _tglWa(int ms) {
  final d = DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).add(const Duration(hours: 7));
  return '${const ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.weekday % 7]}, ${d.day} ${L.namaBulan[d.month - 1]} ${d.year} pukul ${'${d.hour}'.padLeft(2, '0')}.${'${d.minute}'.padLeft(2, '0')}';
}

class LayarFormAju extends StatefulWidget {
  const LayarFormAju({super.key, this.kes});
  final Dok? kes;
  @override
  State<LayarFormAju> createState() => _LayarFormAjuState();
}

class _LayarFormAjuState extends State<LayarFormAju> {
  final s = ananda!;
  late String tglKeluar = L.addDays(L.today(), 1), tglKembali = L.addDays(L.today(), 3), jenis = 'Perpulangan', alasan = '', penjemput = ada(s['ayah']) ? 'Bapak ${s['ayah']} (ayah)' : '';
  TimeOfDay jamKeluar = const TimeOfDay(hour: 8, minute: 0), jamKembali = const TimeOfDay(hour: 17, minute: 0);

  int _ms(String t, TimeOfDay j) => DateTime.parse('${t}T${'${j.hour}'.padLeft(2, '0')}:${'${j.minute}'.padLeft(2, '0')}:00+07:00').millisecondsSinceEpoch;
  bool get jenguk => jenis == 'Jenguk';

  Widget _waktu(String label, String tgl, TimeOfDay jam, void Function(String) t, void Function(TimeOfDay) j) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        IsianTanggal(label: label, nilai: tgl, ubah: (v) => setState(() => t(v)), dari: L.today()),
        TombolIsian(
          teks: 'Pukul ${'${jam.hour}'.padLeft(2, '0')}.${'${jam.minute}'.padLeft(2, '0')}',
          ikon: Icons.schedule,
          ketuk: () async {
            final v = await showTimePicker(context: context, initialTime: jam, builder: (c, w) => MediaQuery(data: MediaQuery.of(c).copyWith(alwaysUse24HourFormat: true), child: w!));
            if (v != null) setState(() => j(v));
          },
        ),
        const SizedBox(height: 12),
      ]);

  Future<void> _kirim() async {
    final keluar = _ms(tglKeluar, jamKeluar), kembali = jenguk ? keluar : _ms(tglKembali, jamKembali), k = widget.kes;
    if (alasan.trim().isEmpty) return pesan(context, 'Tulis keterangannya dulu.');
    if (!jenguk && kembali <= keluar) return pesan(context, 'Tanggal kembali harus setelah tanggal pulang.');
    String iso(int ms) => DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).toIso8601String();
    final jemput = jenguk ? '' : penjemput.trim();
    final ok = await simpan(context, () => Simpan.tulis('izinAju', idBaru('a'), {'santri': s['id'], 'oleh': 'w_${s['id']}', 'jenis': jenis, 'keluar': iso(keluar), 'kembali': iso(kembali), 'alasan': alasan.trim(), 'penjemput': jemput, 'status': 'menunggu', 'ts': DateTime.now().millisecondsSinceEpoch}), 'Pengajuan terkirim. Jawabannya tampil di menu Izin.');
    if (!ok || !mounted) return;
    // kembali ke daftar dulu, baru WhatsApp dibuka: sepulangnya dari WhatsApp pengajuannya langsung terlihat
    final nav = Navigator.of(context)..pop();
    if (k != null) {
      await bukaWa(
          nav.context,
          k['hp'],
          ["Assalamu'alaikum warahmatullahi wabarakatuh, ${L.pendek(k['id'])}.", '', '*PENGAJUAN IZIN ${jenguk ? 'JENGUK' : jenis == 'Keluar' ? 'KELUAR' : 'PULANG'} SANTRI*', 'Nama santri : ${s['nama']}', 'NIS : ${ada(s['nis']) ? s['nis'] : '-'}', 'Kelas : ${s['kelas']}', 'Asrama : ${L.asrama(s['asrama'])?['nama'] ?? '-'}', 'Jenis izin : ${_jenisAju[jenis]}', jenguk ? 'Waktu jenguk : ${_tglWa(keluar)}' : 'Tanggal pulang/keluar : ${_tglWa(keluar)}', if (!jenguk) 'Tanggal kembali : ${_tglWa(kembali)}', 'Keterangan : ${alasan.trim()}', if (jemput.isNotEmpty) 'Penjemput : $jemput', '', 'Pengajuan ini juga sudah masuk di aplikasi MuawanahQu (menu Kesantrian, Pengajuan Wali).', 'Mohon izinnya, Ustadz. Jazakumullahu khairan.'].join('\n'));
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ajukan izin',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit'],
        sub: () => '${s['nama']}',
        isi: (context) => [
          Kartu(anak: [
            const _Label('Jenis izin'),
            DeretPilih<String>(isi: [for (final e in _jenisAju.entries) (e.key, e.value)], nilai: jenis, pilih: (v) => setState(() => jenis = v)),
            const SizedBox(height: 14),
            _waktu(jenguk ? 'Waktu jenguk' : 'Tanggal pulang atau keluar', tglKeluar, jamKeluar, (v) => tglKeluar = v, (v) => jamKeluar = v),
            if (!jenguk) _waktu('Tanggal kembali', tglKembali, jamKembali, (v) => tglKembali = v, (v) => jamKembali = v),
            IsianTeks(key: const Key('alasan-izin'), label: 'Keterangan', nilai: alasan, baris: 3, maks: 300, contoh: jenguk ? 'Misalnya: menjenguk dan mengantar kebutuhan ananda' : 'Misalnya: acara keluarga', ubah: (v) => alasan = v),
            if (!jenguk) IsianTeks(label: 'Penjemput', nilai: penjemput, maks: 80, contoh: 'Nama dan hubungan', ubah: (v) => penjemput = v),
            if (widget.kes == null) const Catatan('Nomor WhatsApp Wadir Kesantrian belum diisi Admin. Pengajuan tetap masuk di aplikasi.'),
          ]),
        ],
        aksi: () => TombolUtama(key: const Key('kirim-izin'), teks: 'Kirim pengajuan', ketuk: _kirim),
      );
}

// ---------- kontak ustadz ----------
const _tugas = [
  ('musyrif', 'Wali Asrama', 'Keseharian ananda di asrama, kesehatan, kunjungan, dan kabar harian', Icons.home_outlined),
  ('wadir_kesantrian', 'Wadir Kesantrian', 'Perizinan pulang atau keluar, kedisiplinan, dan tata tertib santri', Icons.shield_outlined),
  ('wadir_tahfidz', 'Wadir Tahfidz', "Hafalan Al-Qur'an, tahsin atau Iqro', ujian, dan tasmi'", Icons.menu_book_outlined),
  ('wadir_kurikulum', 'Wadir Kurikulum', 'Pelajaran sekolah, nilai, dan rapor', Icons.calendar_month_outlined),
  ('mudir', 'Mudir', 'Pimpinan pondok, kebijakan, dan hal yang belum terselesaikan', Icons.star_outline),
  ('admin', 'Admin Pondok', 'Administrasi, data santri, akun, dan kode akses aplikasi', Icons.settings_outlined),
];

/// Ustadz yang bisa dihubungi wali, menurut keperluannya.
List<(String, String, IconData, List<Dok>)> kontakUstadz(Dok s) {
  final a = L.asrama(s['asrama']), p = L.pondokSantriDok(s);
  bool boleh(Dok g) => waNomor(g['hp']).isNotEmpty && g['tampilWali'] != false;
  return [
    for (final (k, t, d, i) in _tugas)
      if ([for (final g in L.daftarStaf) if (boleh(g) && (k == 'musyrif' ? a != null && a['musyrif'] == g['id'] : L.peran(g).contains(k) && (k != 'wadir_kesantrian' || !ada(g['pondok']) || g['pondok'] == p))) g] case final l when l.isNotEmpty) (k == 'musyrif' ? 'Wali Asrama ${a!['nama']}' : k == 'wadir_kesantrian' ? '$t Pondok $p' : t, d, i, l),
  ];
}

class LayarKontakUstadz extends StatelessWidget {
  const LayarKontakUstadz({super.key});
  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Hubungi ustadz',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit'],
        sub: () => 'Pilih sesuai keperluan Ayah/Bunda',
        isi: (context) {
          final s = ananda, l = s == null ? const <(String, String, IconData, List<Dok>)>[] : kontakUstadz(s);
          return [
            if (l.isEmpty) const Keadaan('Nomor WhatsApp ustadz belum diisi oleh pondok.', ikon: Icons.chat_outlined),
            for (final (t, d, i, orang) in l)
              Kartu(anak: [
                BarisDaftar(ikon: i, judul: t, ket: d),
                for (final g in orang) BarisDaftar(depan: FotoAkun(id: '${g['id']}', nama: '${g['nama']}', ukuran: 42), judul: '${g['nama']}', ket: hpTampil(g['hp']), kanan: const Pil('Chat'), ketuk: () => bukaWa(context, g['hp'], "Assalamu'alaikum ${L.pendek(g['id'])}, saya Ayah/Bunda dari ananda *${s!['nama']}* (Kelas ${s['kelas']}, Asrama ${L.asrama(s['asrama'])?['nama'] ?? '-'}). ")),
              ]),
            if (l.isNotEmpty) const Catatan('Tombol Chat membuka WhatsApp dengan salam pembuka. Mohon menghubungi pada jam yang wajar; untuk urusan sehari-hari hubungi Wali Asrama terlebih dahulu.'),
          ];
        },
      );
}

// ---------- biodata ananda ----------
const _dasarBio = ['panggilan', 'nis', 'tempatLahir', 'lahir', 'hobi', 'cita', 'alamat', 'ayah', 'ibu', 'hpWali'];
int get jumlahBiodata => _dasarBio.length;
int isiBiodata(Dok s) => _dasarBio.where((k) => ada(s[k])).length;
const _kunciBio = {'panggilan', 'nis', 'lahir', 'hpWali'};

/// Tanpa [santri]: akun wali. Dengan [santri]: dibuka musyrif dari Biodata Santri (WaliProfil dengan sid di web).
class LayarBiodataAnanda extends StatefulWidget {
  const LayarBiodataAnanda({super.key, this.santri});
  final String? santri;

  static List<String> kolom(Dok s) => [..._dasarBio, for (final k in biodata.keys) if (!_dasarBio.contains(k) && ada(s[k])) k];

  @override
  State<LayarBiodataAnanda> createState() => _LayarBiodataAnandaState();
}

/// Biodata satu santri asrama hanya untuk musyrif asrama itu (dan Admin).
bool bolehUrusSantri(Dok? s) => s != null && Data.aktif?.wali == false && (L.peranSaya.contains('admin') || L.asrama(s['asrama'])?['musyrif'] == Data.aktif?.id);

class _LayarBiodataAnandaState extends State<LayarBiodataAnanda> {
  int ke = 0;
  bool get staf => widget.santri != null;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: staf ? 'Biodata Santri' : 'Profil Ananda',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit'],
        sub: () => staf ? 'Diurus musyrif dan wali' : 'Data utama oleh pondok, pelengkap oleh wali',
        kunciIsi: const Key('biodata-ananda'),
        isi: (context) {
          final s = staf ? L.santri(widget.santri) : ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          if (staf && !bolehUrusSantri(s)) return const [Keadaan('Santri ini bukan anggota asrama Anda.')];
          final isi = isiBiodata(s), lain = [for (final e in ((s['tambahan'] as Map?) ?? const {}).entries) if (ada(e.value)) ('${e.key}', '${e.value}')];
          return [
            Kartu(anak: [
              Center(child: FotoAkun(key: ValueKey(ke), id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 92, lihat: true)),
              if (staf)
                TombolFoto(
                  id: 's_${s['id']}',
                  selesai: () => setState(() => ke++),
                )
              else
                const SizedBox(height: 10),
              Center(child: Text('${s['nama']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
              Center(child: Text('Kelas ${s['kelas']}, Asrama ${L.asrama(s['asrama'])?['nama'] ?? '-'}\n${L.halaqah(s['halaqah'])?['nama'] ?? ''}'.trim(), textAlign: TextAlign.center, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup))),
              const SizedBox(height: 10),
              Batang(isi / _dasarBio.length * 100),
              Center(child: Text('Biodata terisi $isi dari ${_dasarBio.length}.${staf ? '' : ' Foto diatur wali asrama.'}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, height: 1.8, color: Warna.redup))),
            ]),
            Kartu(judul: 'Cara masuk aplikasi', anak: [BarisNilai('Username (NIS)', nisSantri(s).isEmpty ? 'NIS belum diisi Admin' : nisSantri(s)), BarisNilai('Kata sandi', kodeHitung(s)), Catatan(staf ? 'Kata sandi = nama panggilan + tanggal lahir. Berikan hanya kepada wali santri ini.' : 'Kata sandi = nama panggilan + tanggal lahir ananda.')]),
            Kartu(judul: 'Biodata', anak: [
              BarisNilai('Nama lengkap', '${s['nama']}'),
              for (final k in LayarBiodataAnanda.kolom(s)) BarisNilai(biodata[k] ?? k, !ada(s[k]) ? 'Belum diisi' : k == 'lahir' ? L.fmtTgl('${s[k]}', false) : k.startsWith('hp') ? hpTampil(s[k]) : '${s[k]}'),
            ]),
            if (lain.isNotEmpty) Kartu(judul: 'Data tambahan dari pondok', anak: [for (final (a, b) in lain) BarisNilai(a, b)]),
            TombolUtama(key: const Key('ubah-biodata'), teks: staf ? 'Ubah biodata santri' : 'Ubah biodata ananda', ikon: Icons.edit_outlined, ketuk: () => buka<void>(context, LayarUbahBiodata(santri: widget.santri))),
            const Catatan('Nama lengkap, nama panggilan, NIS, tanggal lahir, dan No. HP wali hanya bisa diubah oleh Admin pondok. Kelas, asrama, dan halaqah ditentukan pondok.'),
          ];
        },
      );
}

class LayarUbahBiodata extends StatefulWidget {
  const LayarUbahBiodata({super.key, this.santri});
  final String? santri;
  @override
  State<LayarUbahBiodata> createState() => _LayarUbahBiodataState();
}

class _LayarUbahBiodataState extends State<LayarUbahBiodata> {
  late final staf = widget.santri != null;
  late final s = staf ? L.santri(widget.santri)! : ananda!;
  late final f = {for (final k in LayarBiodataAnanda.kolom(s)) if (!_kunciBio.contains(k)) k: '${s[k] ?? ''}'};

  @override
  Widget build(BuildContext context) => LayarData(
        judul: staf ? 'Ubah Biodata Santri' : 'Ubah Biodata Ananda',
        kol: const ['santriEdit'],
        sub: () => '${s['nama']}',
        isi: (context) => [
          Kartu(anak: [for (final k in f.keys) IsianTeks(key: Key('bio-$k'), label: biodata[k] ?? k, nilai: f[k]!, baris: k == 'alamat' ? 2 : 1, maks: 200, ubah: (v) => f[k] = v)]),
        ],
        aksi: () => TombolUtama(key: const Key('simpan-biodata'), teks: 'Simpan biodata', ketuk: () async {
          final ok = await simpan(context, () => Simpan.tulis('santriEdit', '${s['id']}', {for (final e in f.entries) e.key: e.value.trim(), staf ? 'diubahMusyrif' : 'diubahWali': DateTime.now().millisecondsSinceEpoch}, gabung: true, ket: 'Biodata ${s['nama']} diperbarui oleh ${staf ? 'musyrif ${L.pendek(Data.aktif!.id)}' : 'wali'}'), 'Biodata ananda tersimpan');
          if (ok && context.mounted) Navigator.pop(context);
        }),
      );
}

// ---------- saran & survei ----------
const _kategoriSaran = ['Asrama & kebersihan', 'Makan', 'Pelajaran & hafalan', 'Kesehatan', 'Pelayanan & informasi', 'Aplikasi', 'Lainnya'];
const statusSaran = {'baru': ('Terkirim', 'blue'), 'dibaca': ('Sudah dibaca', 'gold'), 'selesai': ('Selesai', 'green')};
String tglTs(Object? ts) => L.fmtTgl(L.tglWib(ts));

bool surveiAktif(Dok v) => v['tutup'] != true && (!ada(v['sampai']) || '${v['sampai']}'.compareTo(L.today()) >= 0);
List<Dok> surveiBelum(Dok s) {
  final p = L.pondokSantriDok(s);
  return [
    for (final v in L.all('survei'))
      if ((!ada(v['pondok']) || v['pondok'] == p) && surveiAktif(v) && v['soal'] is List && L.get('surveiJawab', '${v['id']}__${s['id']}') == null && Hp.teks('mq:survei:${v['id']}:${s['id']}') == null) v
  ]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
}

class LayarSaran extends StatefulWidget {
  const LayarSaran({super.key});
  @override
  State<LayarSaran> createState() => _LayarSaranState();
}

class _LayarSaranState extends State<LayarSaran> {
  String kat = '', teks = '';
  int ke = 0;

  Future<void> _kirim() async {
    if (kat.isEmpty) return pesan(context, 'Pilih dulu saran ini tentang apa.');
    if (teks.trim().length < 5) return pesan(context, 'Tulis sarannya dulu.');
    final ok = await simpan(context, () => Simpan.tulis('saran', idBaru('sr'), {'santri': idAnanda, 'oleh': 'w_$idAnanda', 'kat': kat, 'teks': teks.trim(), 'ts': DateTime.now().millisecondsSinceEpoch, 'status': 'baru'}), 'Saran terkirim ke pimpinan pondok');
    if (ok && mounted) {
      setState(() {
        kat = teks = '';
        ke++;
      });
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Saran untuk pondok',
        kol: const ['santriEdit', 'asramaEdit', 'saran'],
        sub: () => 'Dibaca Mudir dan Admin',
        kunciIsi: const Key('saran-wali'),
        isi: (context) {
          final l = [for (final x in L.all('saran')) if (x['santri'] == idAnanda) x]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
          return [
            Kartu(judul: 'Tulis saran', anak: [
              const _Label('Tentang apa?'),
              PilihPil<String>(isi: [for (final k in _kategoriSaran) (k, k)], nilai: kat, pilih: (v) => setState(() => kat = v)),
              const SizedBox(height: 10),
              IsianTeks(key: ValueKey('saran-$ke'), label: 'Saran Anda', nilai: teks, baris: 4, maks: 1000, contoh: 'Tulis saran atau masukan dengan bahasa sehari-hari', petunjuk: 'Untuk hal mendesak tentang ananda, hubungi wali asrama lewat WhatsApp.', ubah: (v) => teks = v),
              TombolUtama(key: const Key('kirim-saran'), teks: 'Kirim saran', ikon: Icons.send_outlined, ketuk: _kirim),
            ]),
            if (l.isEmpty) const Keadaan('Belum ada saran. Saran yang Anda kirim dan tanggapan pondok tampil di sini.', ikon: Icons.chat_outlined),
            for (final x in l)
              Kartu(judul: '${x['kat']}', kanan: Pil((statusSaran[x['status']] ?? statusSaran['baru']!).$1, nada: (statusSaran[x['status']] ?? statusSaran['baru']!).$2), anak: [
                Text('${x['teks']}', style: const TextStyle(fontSize: 15, height: 1.5)),
                Text(tglTs(x['ts']), style: const TextStyle(fontSize: 12.5, height: 1.8, color: Warna.redup)),
                if (x['balas'] case final Map b) Container(width: double.infinity, margin: const EdgeInsets.only(top: 8), padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Warna.hijauMuda, borderRadius: BorderRadius.circular(14)), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [const Text('Tanggapan pondok', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Warna.hijau)), Text('${b['teks']}', style: const TextStyle(fontSize: 14.5, height: 1.5)), Text(tglTs(b['ts']), style: const TextStyle(fontSize: 12.5, color: Warna.redup))])),
                if (x['status'] == 'baru')
                  TextButton(
                      onPressed: () async {
                        if (!await tanya(context, 'Tarik saran ini?', 'Saran dihapus dan tidak dibaca pimpinan.', 'Tarik') || !context.mounted) return;
                        await simpan(context, () => Simpan.buang('saran', '${x['id']}'), 'Saran ditarik');
                      },
                      child: const Text('Tarik saran ini')),
              ]),
          ];
        },
      );
}

class LayarSurveiIsi extends StatefulWidget {
  const LayarSurveiIsi({super.key, required this.id});
  final String id;
  @override
  State<LayarSurveiIsi> createState() => _LayarSurveiIsiState();
}

class _LayarSurveiIsiState extends State<LayarSurveiIsi> {
  final j = <int, Object>{};
  static const _bintang = ['', 'Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];

  Future<void> _kirim(List soal) async {
    for (final (i, q) in soal.indexed) {
      if ((q as Map)['j'] != 'isian' && j[i] == null) return pesan(context, 'Pertanyaan ${i + 1} belum dijawab.');
    }
    final ok = await simpan(context, () => Simpan.tulis('surveiJawab', '${widget.id}__$idAnanda', {'survei': widget.id, 'santri': idAnanda, 'oleh': 'w_$idAnanda', 'j': [for (final (i, _) in soal.indexed) j[i] ?? ''], 'ts': DateTime.now().millisecondsSinceEpoch}), 'Jawaban terkirim. Jazakumullahu khairan.');
    if (!ok) return;
    await Hp.tulis('mq:survei:${widget.id}:$idAnanda', '1');
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Survei wali santri',
        kol: const ['santriEdit', 'asramaEdit', 'survei', 'surveiJawab'],
        isi: (context) {
          final v = L.get('survei', widget.id);
          if (v == null) return const [Keadaan('Survei ini sudah tidak ada.')];
          if (L.get('surveiJawab', '${widget.id}__$idAnanda') != null) return const [Keadaan('Anda sudah mengisi survei ini. Jazakumullahu khairan.', ikon: Icons.check_circle_outline)];
          if (!surveiAktif(v)) return const [Keadaan('Survei ini sudah ditutup.')];
          final soal = v['soal'] as List;
          return [
            Kartu(judul: '${v['judul']}', anak: [if (ada(v['ket'])) Text('${v['ket']}', style: const TextStyle(fontSize: 14.5, height: 1.5)), const Catatan('Hasil survei ditampilkan ke pimpinan tanpa nama.')]),
            for (final (i, q0) in soal.indexed)
              if (q0 case final Map q)
                Kartu(anak: [
                  Text('${i + 1}. ${q['t']}', style: const TextStyle(fontSize: 15.5, height: 1.45, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  if (q['j'] == 'bintang') ...[
                    Row(children: [for (var n = 1; n <= 5; n++) IconButton(tooltip: '$n dari 5', onPressed: () => setState(() => j[i] = n), icon: Icon(n <= ((j[i] as int?) ?? 0) ? Icons.star_rounded : Icons.star_outline_rounded, size: 34, color: Warna.emas))]),
                    Text(_bintang[(j[i] as int?) ?? 0], style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
                  ] else if (q['j'] == 'pilih')
                    for (final o in q['o'] as List? ?? const []) BarisCentang(teks: '$o', on: j[i] == o, ketuk: () => setState(() => j[i] = o as Object))
                  else
                    IsianTeks(label: 'Jawaban (boleh dikosongkan)', nilai: '${j[i] ?? ''}', baris: 3, maks: 500, ubah: (t) => j[i] = t.trim()),
                ]),
            TombolUtama(teks: 'Kirim jawaban', ikon: Icons.send_outlined, ketuk: () => _kirim(soal)),
          ];
        },
      );
}
