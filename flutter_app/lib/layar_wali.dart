// Layar akun wali santri: kartu ananda di Beranda, Hafalan, Perkembangan, Izin & Kedisiplinan, ringkasan bulanan, biodata,
// kontak ustadz, saran, dan survei (src/s_wali.js, izin_aju.js, simak.js, ringkas_bulan.js, saran.js, s_wa.js, s_profil.js).
// Bahasanya sehari-hari untuk orang tua; akun wali hanya membaca catatan milik ananda.
import 'lembar_rincian.dart';
import 'asal_nilai.dart';
import 'dart:math';
import 'dart:ui' show ImageByteFormat;

import 'package:flutter/rendering.dart' show RenderRepaintBoundary;
import 'package:url_launcher/url_launcher.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'gaya_wali.dart';
import 'ikon.dart' show LukisGaris;
import 'layar_cetak.dart';
import 'hp.dart';
import 'karya.dart' show kirimBerkas, namaBerkas;
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_bap.dart' show LayarBap;
import 'layar_kesantrian.dart' show LayarIzinSantri;
import 'layar_profil.dart' show FotoAkun, TombolFoto, biodata, hpTampil;
import 'layar_santri.dart' show KartuLencana;
import 'layar_tahsin.dart' show KartuTahsin;
import 'material.dart';
import 'pesan_izin.dart';
import 'panel.dart';
import 'sehat.dart';
import 'tahfidz.dart';
import 'tema.dart';
import 'tema_pekan.dart' show KartuTema;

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
  const hj = Color(0xFF127A4E), em = Color(0xFFDBA02A);
  switch (r['jenis']) {
    case 'ziyadah':
      final b = max(0, _i(r['sesudah']) - _i(r['sebelum']));
      return (r['lulus'] == true ? 'Hafalan baru' : 'Setor hafalan baru · diulang besok', b > 0 ? '${rentangAyat(_i(r['juz']), _i(r['sebelum']) + 1, _i(r['sesudah']))} · ${b % 15 == 0 ? '${b ~/ 15} hal.' : b > 15 ? '${b ~/ 15} hal. ${b % 15} baris' : '$b baris'}' : 'Juz ${r['juz']}', hj);
    case 'murojaah':
      return ('Mengulang hafalan', 'Juz ${r['juz']} · halaman ${r['halDari']}${ada(r['halSampai']) && r['halSampai'] != r['halDari'] ? '–${r['halSampai']}' : ''}', const Color(0xFF3B7BD0));
    case 'manzil':
      return ('Ulangan pekanan', 'Juz ${r['juz']}', const Color(0xFF8461C9));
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

/// Baris: ikon, judul, isi, keterangan, dan nilai yang bisa diketuk untuk melihat asalnya.
typedef RingkasWali = ({String nada, String vonis, List<(String, String, String, String, List<AsalNilai>)> baris, bool catatan, bool kosong});

/// Rekap satu periode untuk orang tua, tanpa rincian pelanggaran dan nilai.
RingkasWali ringkasWali(Dok s, Rentang rg) {
  final sid = s['id'], kh = L.kehadiranHalaqah(sid, rg), hf = L.hafalanDalam(sid, rg), h = L.hafal(s), c = L.capaianJuz(s), mp = L.mutPersen(s, rg), pl = L.pelanggaranDalam(sid, rg), r = L.rentangHitung(rg), nm = sapaan(s);
  final kk = L.hadirMapel(sid, mapelBawaan.keys, rg);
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
      ('book', 'Hafalan', hf.baris > 0 ? 'Bertambah ${fmtAngka(hf.baris / 15)} halaman' : 'Belum ada hafalan baru', 'Total ${h.jumlah} · target semester ${fmtAngka(c.juz, 2)}/${fmtAngka(c.target)} juz', const []),
      ('users', 'Kehadiran', kata(hadir), hadir == null ? '' : 'Halaqah & kelas', [if (hadir != null) for (final j in const ['halaqah', 'kelas']) AsalNilai(j, rg, sid: sid)]),
      ('moon', 'Ibadah & adab', kata(ibadah), '', [if (ibadah != null) AsalNilai('mut', rg, sid: sid)]),
      ('door', 'Izin keluar', iz > 0 ? '$iz kali' : 'Tidak ada', '', const []),
    ],
  );
}

Widget _vonis(RingkasWali r) {
  final (l, t) = switch (r.nada) { 'green' => (const Wl(0xFFE3F5EB), const Wt(0xFF0B6B3E)), 'blue' => (const Wl(0xFFE6EFFC), const Wt(0xFF1F4FA3)), 'gold' => (const Wl(0xFFFFF3D9), const Wt(0xFF8A5A00)), 'red' => (const Wl(0xFFFDE7E3), const Wt(0xFFA72A1E)), _ => (const Wl(0xFFEEF2F0), const Wt(0xFF56685E)) };
  return Container(
    margin: const EdgeInsets.only(bottom: 12),
    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    decoration: BoxDecoration(color: l, borderRadius: BorderRadius.circular(16)),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(padding: const EdgeInsets.only(top: 2), child: CustomPaint(size: const Size.square(18), painter: LukisGaris(r.nada == 'green' ? 'check' : 'chat', t))),
      const SizedBox(width: 10),
      Expanded(child: Text(r.vonis, style: TextStyle(fontSize: 15, height: 1.45, fontWeight: FontWeight.w700, color: t))),
    ]),
  );
}

List<Widget> _isiRingkas(BuildContext context, Dok s, RingkasWali r, {bool tanya = true}) => [
      _vonis(r),
      Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : const Color(0xFFE7EFEA))),
        child: Column(children: [
          for (final (i, (ic, a, b, k, asal)) in r.baris.indexed)
            InkWell(onTap: asal.isEmpty ? null : () => bukaRincian(context, asal.first, asal.skip(1).toList()), child: Container(
              padding: const EdgeInsets.all(14),
              decoration: i == 0 ? null : const BoxDecoration(border: Border(top: BorderSide(color: Wg(0xFFEEF3F0)))),
              child: Row(children: [
                AlasIkon(ic, ukuran: 40, gambar: 20),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(a, style: const TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF3E4C44))),
                    Text(b, style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w700)),
                    if (k.isNotEmpty) Text(k, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Wt(0xFF3E4C44))),
                  ]),
                ),
                if (asal.isNotEmpty) const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
              ]),
            )),
        ]),
      ),
      if (r.catatan)
        Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(color: const Wl(0xFFFFF8E6), borderRadius: BorderRadius.circular(14)),
          child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(padding: EdgeInsets.only(top: 2), child: CustomPaint(size: Size.square(16), painter: LukisGaris('chat', Wt(0xFF6B4A00)))),
            SizedBox(width: 8),
            Expanded(child: Text('Ada catatan dari pengasuhan pada periode ini. Silakan tanyakan langsung kepada wali asrama agar penjelasannya lengkap.', style: TextStyle(fontSize: 13.5, height: 1.5, color: Wt(0xFF6B4A00)))),
          ]),
        ),
      if (tanya) Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Material(
          color: Warna.kepala,
          borderRadius: BorderRadius.circular(16),
          child: InkWell(
            key: const Key('tanya-ustadz'),
            borderRadius: BorderRadius.circular(16),
            onTap: () => buka<void>(context, const LayarKontakUstadz()),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(children: [
                const CustomPaint(size: Size.square(20), painter: LukisGaris('chat', Colors.white)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Tanya ustadz', style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700, color: Colors.white)),
                    Text('Penjelasan lengkap perkembangan ${sapaan(s)}', style: const TextStyle(fontSize: 12.5, height: 1.4, color: Colors.white)),
                  ]),
                ),
                const CustomPaint(size: Size.square(18), painter: LukisGaris('right', Colors.white)),
              ]),
            ),
          ),
        ),
      ),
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
                margin: const EdgeInsets.symmetric(horizontal: 1),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: h.selesai.contains(j) ? (Tema.gelap ? const Color(0xFF2BA36C) : const Color(0xFF127A4E)) : !h.khatam && j == h.aktif ? (Tema.gelap ? const Color(0xFF5A4B24) : const Color(0xFFF6E3B4)) : (Tema.gelap ? const Color(0xFF33493D) : const Color(0xFFD5E3DA)), borderRadius: BorderRadius.circular(3)),
                alignment: Alignment.bottomCenter,
                child: !h.khatam && j == h.aktif && !h.selesai.contains(j) ? FractionallySizedBox(heightFactor: (h.baris / h.total).clamp(0, 1).toDouble(), widthFactor: 1, child: const ColoredBox(color: Color(0xFFE9B234))) : null,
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
          const redup = Wt(0xFF566B60);
          Widget isi(String l, String? v, [(String, String)? k, String? asal]) => InkWell(
                onTap: asal == null || v == null ? null : () => bukaRincian(context, AsalNilai(asal, rg, sid: s['id'])),
                borderRadius: BorderRadius.circular(10),
                child: Padding(
                padding: const EdgeInsets.fromLTRB(2, 9, 2, 8),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [Flexible(child: Text(l, style: const TextStyle(fontSize: 13, height: 1.4, color: redup))), if (asal != null && v != null) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.info_outline, size: 14, color: redup))]),
                  const SizedBox(height: 1),
                  if (v == null)
                    const Text('Belum ada catatan', style: TextStyle(fontSize: 14.5, height: 1.6, fontWeight: FontWeight.w600, color: redup))
                  else
                    Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 7, children: [
                      Text(v, style: const TextStyle(fontSize: 18, height: 1.4, letterSpacing: -.09, fontWeight: FontWeight.w800)),
                      if (k != null) Text(k.$1, style: TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w700, color: nadaWali(k.$2).$2)),
                    ]),
                ]),
              ));
          Widget dua(Widget a, Widget b, {bool garis = false}) => Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                for (final (i, x) in [a, b].indexed) ...[
                  if (i > 0) const SizedBox(width: 18),
                  Expanded(child: garis ? DecoratedBox(decoration: const BoxDecoration(border: Border(top: BorderSide(color: Wg(0xFFEAF0EC)))), child: x) : x),
                ],
              ]);
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : const Color(0xFFE3ECE6)), boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))]),
                child: Material(
                  type: MaterialType.transparency,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    InkWell(
                      key: const Key('kartu-ananda'),
                      onTap: () => keTab('Ananda'),
                      child: Row(children: [
                        FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 52),
                        const SizedBox(width: 12),
                        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${s['nama']}', style: const TextStyle(fontSize: 17, height: 1.25, fontWeight: FontWeight.w800)), const SizedBox(height: 2), Text('Kelas ${s['kelas']}${a == null ? '' : ', ${a['nama']}'}', style: const TextStyle(fontSize: 13, height: 1.4, color: redup))])),
                        const CustomPaint(size: Size.square(20), painter: LukisGaris('right', Wt(0xFF8AA396))),
                      ]),
                    ),
                    if (iz != null) Padding(padding: const EdgeInsets.only(top: 12), child: Perhatian('Sedang ${_izinKata(iz)}, kembali ${L.fmtDT(iz['kembali'])}')),
                    const SizedBox(height: 12),
                    Material(
                      color: Tema.gelap ? const Color(0xFF1E3128) : const Color(0xFFF1F7F3),
                      borderRadius: BorderRadius.circular(16),
                      child: InkWell(
                        key: const Key('hafalan-ananda'),
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => keTab('Hafalan'),
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(12, 12, 12, 13),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                            Row(children: [
                              Expanded(child: Text(hanyaIqra ? (t?.jilid == null ? "Belajar Iqro'" : "Iqro' ${t!.jilid}") : h.khatam ? 'Khatam 30 juz' : '${h.selesai.length} juz${hal > 0 ? ' $hal halaman' : ''}', style: TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w800, color: Tema.gelap ? const Color(0xFF8FDDB3) : const Color(0xFF0B5D3B)))),
                              Text(hanyaIqra ? (t?.jilid == null ? '' : 'halaman ${t!.hal}') : h.khatam ? '' : 'Sekarang Juz ${h.aktif}', style: const TextStyle(fontSize: 13, height: 1.4, color: redup)),
                            ]),
                            if (!hanyaIqra) ...[const SizedBox(height: 9), PitaJuz(h)],
                          ]),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Padding(padding: const EdgeInsets.symmetric(horizontal: 2), child: Text(rg.label, style: const TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w700))),
                    const SizedBox(height: 4),
                    dua(isi('Hadir halaqah', kh == null ? null : '$kh%', kataNilai(kh), 'halaqah'), isi('Ibadah & adab', mut == null ? null : '$mut%', kataNilai(mut), 'mut')),
                    dua(iq ? isi('Tahsin', x.tahsinHal > 0 ? '${x.tahsinHal} halaman' : null) : isi('Hafalan baru', x.zBaris > 0 ? '${fmtAngka(x.zBaris / 15)} halaman' : null), isi('Kedisiplinan', pl > 0 ? '$pl catatan' : 'Baik'), garis: true),
                  ]),
                ),
              ),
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
    final c = L.capaianJuz(s), hal = h.baris ~/ 15, jumlah = h.selesai.length + (h.khatam ? 0 : h.baris / h.total);
    return KartuWali(sudut: 24, anak: [
      Row(children: [
        CincinJuz(jumlah / 30, fmtAngka(jumlah)),
        const SizedBox(width: 16),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Total hafalan ${sapaan(s)}', style: const TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF5E7A6B))),
            const SizedBox(height: 3),
            Text.rich(
              TextSpan(children: [
                TextSpan(text: h.khatam ? 'Khatam 30 juz' : '${h.selesai.length} juz'),
                if (!h.khatam && hal > 0) TextSpan(text: ' $hal hal.', style: const TextStyle(fontSize: 20, color: Wt(0xFFB7791F))),
              ]),
              key: const Key('total-hafalan'),
              style: const TextStyle(fontSize: 30, height: 1.1, letterSpacing: -.3, fontWeight: FontWeight.w800, color: Wt(0xFF0A4F33)),
            ),
            if (!h.khatam) ...[
              const SizedBox(height: 3),
              Text.rich(TextSpan(children: [const TextSpan(text: 'Sedang menghafal '), TextSpan(text: 'Juz ${h.aktif}', style: const TextStyle(fontWeight: FontWeight.w700, color: Wt(0xFF0B6B43))), TextSpan(text: ' · ${posisiSurah(h).replaceFirst(RegExp('^Surah '), '').replaceFirstMapped(RegExp('^[a-z]'), (m) => m[0]!.toUpperCase())}')]), style: const TextStyle(fontSize: 13.5, height: 1.35, color: Wt(0xFF41564B))),
            ],
          ]),
        ),
      ]),
      if (!h.khatam) BatangWali('Juz ${h.aktif}', '$hal/${juzHalaman(h.aktif)} hal.', h.baris / h.total),
      BatangWali('Target semester', '${fmtAngka(c.juz)}/${fmtAngka(c.target)} juz', c.pct / 100, emas: true),
    ]);
  }

  Widget _catatan(Dok s) {
    final jenis = {for (final r in L.setoranSantri(s['id'])) r['jenis'] == 'lewatiTasmi' ? 'tasmi' : '${r['jenis']}'}, l = linimasaSetoran(s['id'] as Object, saring);
    const saringan = [('semua', 'Semua'), ('ziyadah', 'Hafalan baru'), ('murojaah', 'Murojaah'), ('manzil', 'Manzil'), ('tasmi', "Tasmi'")];
    return KartuWali(judul: 'Catatan setoran', anak: [
      if (jenis.length > 1)
        Padding(
          padding: const EdgeInsets.only(top: 2, bottom: 4),
          child: Wrap(spacing: 7, runSpacing: 7, children: [
            for (final (k, t) in saringan)
              if (k == 'semua' || jenis.contains(k))
                Semantics(
                  button: true,
                  selected: saring == k,
                  child: Material(
                    color: saring == k ? Warna.kepala : Colors.transparent,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: saring == k ? Warna.kepala : const Wg(0xFFD3E0D8))),
                    child: InkWell(
                      key: Key('saring-$k'),
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => setState(() {
                        saring = k;
                        hari = 7;
                      }),
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 44),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Center(widthFactor: 1, child: Text(t, style: TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w600, color: saring == k ? Colors.white : Warna.tinta))),
                      ),
                    ),
                  ),
                ),
          ]),
        ),
      if (l.isEmpty) const Keadaan('Belum ada catatan setoran.', ikon: Icons.menu_book_outlined),
      for (final (n, g) in l.take(hari).indexed)
        Container(
          padding: const EdgeInsets.fromLTRB(0, 13, 0, 11),
          decoration: n == 0 ? null : const BoxDecoration(border: Border(top: BorderSide(color: Wg(0xFFEAF0EC)))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(L.fmtTgl(g.tgl), style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w700)),
            const SizedBox(height: 7),
            for (final b in g.isi)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(width: 9, height: 9, margin: const EdgeInsets.only(top: 6, right: 10), decoration: BoxDecoration(color: b.warna, borderRadius: BorderRadius.circular(3))),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(b.judul, style: const TextStyle(fontSize: 14.5, height: 1.4, fontWeight: FontWeight.w600)), for (final k in b.ket) Text(k, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Wt(0xFF566B60)))])),
                  if (b.nilai.isNotEmpty)
                    if (rata(b.nilai) case final v?) Padding(padding: const EdgeInsets.only(left: 10), child: Text(mutuSetoran(v), style: TextStyle(fontSize: 12.5, height: 1.7, fontWeight: FontWeight.w700, color: nadaWali(v < kkm ? 'red' : v < 80 ? 'gold' : 'green').$2))),
                ]),
              ),
          ]),
        ),
      if (l.length > hari)
        Padding(
          padding: const EdgeInsets.only(top: 6, bottom: 4),
          child: Material(
            color: const Wl(0xFFE8F4ED),
            borderRadius: BorderRadius.circular(12),
            child: InkWell(borderRadius: BorderRadius.circular(12), onTap: () => setState(() => hari += 14), child: Container(constraints: const BoxConstraints(minHeight: 44), alignment: Alignment.center, child: const Text('Tampilkan hari sebelumnya', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: Wt(0xFF0B6B43))))),
          ),
        ),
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
            KartuWali(sudut: 20, anak: [
              Theme(
                data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
                child: ExpansionTile(minTileHeight: 42, tilePadding: EdgeInsets.zero, childrenPadding: EdgeInsets.zero, expandedCrossAxisAlignment: CrossAxisAlignment.stretch, leading: const AlasIkon('book', ukuran: 38), title: const Text('Arti istilah pondok', style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700)), subtitle: const Text("Ziyadah, murojaah, tasmi', dan lainnya", style: TextStyle(fontSize: 13, height: 1.4, color: Wt(0xFF4F6158))), children: [
                  for (final (a, b) in _istilah)
                    Container(
                      margin: const EdgeInsets.only(top: 10),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      decoration: BoxDecoration(color: const Wl(0xFFF6FAF8), borderRadius: BorderRadius.circular(12)),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(a, style: const TextStyle(fontSize: 14.5, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF0B6B3E))), const SizedBox(height: 2), Text(b, style: const TextStyle(fontSize: 14, height: 1.5))]),
                    ),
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
            final ok = await simpan(context, () => Simpan.baru('simakRumah', 'sr', {'santri': s['id'], 'oleh': 'w_${s['id']}', 'tanggal': L.today(), 'juz': juz, 'dari': min(dari, sampai), 'sampai': max(dari, sampai), 'hasil': hasil, 'penyimak': penyimak, 'catatan': cat.trim(), 'ts': L.kini()}), 'Catatan simak tersimpan, ustadz bisa melihatnya');
            if (ok && c.mounted) Navigator.pop(c);
          }),
        ]);
  }

  @override
  Widget build(BuildContext context) {
    final l = [for (final x in L.all('simakRumah')) if (x['santri'] == s['id']) x]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
    return KartuWali(sudut: 20, anak: [
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const AlasIkon('home2', ukuran: 38, gambar: 20),
        const SizedBox(width: 11),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Simak hafalan di rumah', style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700)),
            Text('Saat ${sapaan(s)} di rumah, simak murojaahnya lalu catat di sini. Ustadz ikut membaca.', style: const TextStyle(fontSize: 13, height: 1.4, color: Wt(0xFF4F6158))),
          ]),
        ),
      ]),
      const SizedBox(height: 10),
      Material(
        color: const Wl(0xFFF3FAF6),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: const BorderSide(color: Wg(0xFF9CCBB2))),
        child: InkWell(
          key: const Key('catat-simak'),
          borderRadius: BorderRadius.circular(14),
          onTap: () => _isi(context),
          child: Container(
            constraints: const BoxConstraints(minHeight: 46),
            padding: const EdgeInsets.all(12),
            child: const Row(mainAxisAlignment: MainAxisAlignment.center, children: [CustomPaint(size: Size.square(18), painter: LukisGaris('plus', Wt(0xFF0B6B3E))), SizedBox(width: 8), Flexible(child: Text('Catat simakan hari ini', style: TextStyle(fontSize: 14.5, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF0B6B3E))))]),
          ),
        ),
      ),
      if (l.isEmpty) const Padding(padding: EdgeInsets.only(top: 10), child: Text('Belum ada catatan. Cocok dipakai saat libur atau perpulangan.', style: TextStyle(fontSize: 13.5, height: 1.4, color: Wt(0xFF4F6158)))),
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
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(top: 6, bottom: 8), child: Text(t, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)));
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
    final (w, ik, t, k) = iz != null
        ? ('gold', 'door', 'Sedang ${_izinKata(iz)}', 'Kembali ${L.fmtDT(iz['kembali'])}')
        : sakit > 0
            ? ('gold', 'heart', '$nm tercatat sakit $sakit kali pekan ini', 'Dari absen halaqah & kelas')
            : isi > 0
                ? ('green', 'check', '$nm di pondok dan mengikuti kegiatan', 'Berdasarkan absen pekan ini')
                : !adaHq && !adaK
                    ? ('muted', 'calendar', 'Pekan ini tidak ada kegiatan belajar', 'Halaqah & kelas libur')
                    : ('muted', 'clock', 'Belum ada absen pekan ini', 'Kondisi tampil begitu ustadz mengabsen');
    String nada(num v) => v >= 90 ? 'green' : v >= 75 ? 'gold' : 'red';
    final ib = rata([mp.ibadah, mp.adab]);
    final asal = {if (kh.tot > 0) 'Halaqah': 'halaqah', if (kk.tot > 0) 'Masuk kelas': 'kelas', if (mp.isi > 0) 'Ibadah & adab': 'mut'};
    final kotak = <(String, String, String, String, String)>[
      ('users', 'Halaqah', !adaHq ? 'Libur' : kh.tot == 0 ? 'Belum' : kh.pct == null ? (kh.s > 0 ? 'Sakit' : 'Izin') : '${kh.pct}%', !adaHq ? 'Tidak ada halaqah' : kh.tot == 0 ? 'Belum diabsen' : kh.pct == null ? 'Tidak mengurangi nilai' : kh.teks(), kh.pct == null ? 'muted' : nada(kh.pct!)),
      (
        'bookopen',
        'Setoran',
        x.zBaris > 0 ? '${fmtAngka(x.zBaris / 15)} hal' : x.tahsinHal > 0 ? '${x.tahsinHal} hal' : x.muro > 0 ? '${x.muro} kali' : !adaHq ? 'Libur' : 'Belum',
        x.zBaris > 0 ? 'hafalan baru${x.muro > 0 ? ' · ${x.muro}× murojaah' : ''}' : x.tahsinHal > 0 ? "tahsin (Iqro')" : x.muro > 0 ? 'murojaah' : !adaHq ? 'Tidak ada setoran' : 'Belum ada setoran pekan ini',
        x.zBaris > 0 || x.tahsinHal > 0 || x.muro > 0 ? 'green' : 'muted'
      ),
      ('layers', 'Masuk kelas', !adaK ? 'Libur' : kk.tot == 0 ? 'Belum' : kk.pct == null ? 'Sakit' : '${kk.pct}%', !adaK ? 'Tidak ada pelajaran' : kk.tot == 0 ? 'Belum diabsen' : kk.pct == null ? 'Tidak mengurangi nilai' : 'hadir ${kk.h + kk.t} dari ${kk.tot} jam pelajaran', kk.pct == null ? 'muted' : nada(kk.pct!)),
      if (L.hariAktifDalam(rg, 'asrama', pd).isEmpty) ('moon', 'Ibadah & adab', 'Libur', 'Tidak dinilai pekan ini', 'muted') else ('moon', 'Ibadah & adab', ib == null ? 'Belum' : '$ib%', ib == null ? 'Dinilai wali asrama' : 'rata-rata pekan ini', ib == null ? 'muted' : nada(ib)),
    ];
    final (l0, t0) = switch (w) { 'green' => (const Wl(0xFFE6F5EC), const Wt(0xFF0B5D3B)), 'gold' => (const Wl(0xFFFFF4DC), const Wt(0xFF7A5210)), _ => (const Wl(0xFFF1F4F2), const Wt(0xFF4C6457)) };
    (Color, Color) nk(String n) => switch (n) { 'green' => (const Wl(0xFFE6F5EC), const Wt(0xFF0B6B43)), 'gold' => (const Wl(0xFFFFF4DC), const Wt(0xFF996100)), 'red' => (const Wl(0xFFFDE7E3), const Wt(0xFFC0392B)), _ => (const Wl(0xFFF1F4F2), const Wt(0xFF5E7A6B)) };
    const redup = Wt(0xFF566B60);
    Widget alas(String i, double u, double g, Color l, Color t) => Container(width: u, height: u, alignment: Alignment.center, decoration: BoxDecoration(color: l, borderRadius: BorderRadius.circular(u / 3)), child: CustomPaint(size: Size.square(g), painter: LukisGaris(i, t)));
    Widget petak((String, String, String, String, String) x) {
      final (i, a, v, kt, n) = x;
      final (l, t) = nk(n);
      final j = asal[a];
      return InkWell(borderRadius: BorderRadius.circular(16), onTap: j == null ? null : () => bukaRincian(context, AsalNilai(j, rg, sid: s['id'])), child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(border: Border.all(color: garis), borderRadius: BorderRadius.circular(16)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          alas(i, 30, 17, l, t),
          const SizedBox(height: 6),
          Text(a, style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w700, color: redup)),
          Text(v, style: TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w800, color: t)),
          Text(kt, style: const TextStyle(fontSize: 11.5, height: 1.35, color: redup)),
        ]),
      ));
    }

    return [
      KartuWali(anak: [
        Row(children: [
          Expanded(child: Text('$nm pekan ini', style: const TextStyle(fontSize: 16.5, height: 1.4, fontWeight: FontWeight.w800))),
          const SizedBox(width: 8),
          Text(r.kosong ? rg.label.replaceFirst('Pekan ', '') : '${L.fmtShort(r.dari)} – ${L.fmtShort(r.sampai)}', style: const TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w600, color: redup)),
        ]),
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: l0, borderRadius: BorderRadius.circular(16)),
          child: Row(children: [
            alas(ik, 36, 20, Tema.gelap ? const Color(0x1FFFFFFF) : const Color(0xB3FFFFFF), t0),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w700, color: t0)), Text(k, style: TextStyle(fontSize: 12.5, height: 1.4, color: t0))])),
          ]),
        ),
        if (kotak.any((x) => x.$5 != 'muted'))
          for (var i = 0; i < kotak.length; i += 2)
            Padding(
              padding: EdgeInsets.only(top: i == 0 ? 10 : 8),
              child: IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: petak(kotak[i])), const SizedBox(width: 8), Expanded(child: petak(kotak[i + 1]))])),
            ),
        const SizedBox(height: 2),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: p,
        builder: (context, _) => LayarData(
          judul: 'Perkembangan Ananda',
          kol: kolAnanda,
          sub: () => ananda == null ? '' : '${ananda!['nama']} · Kelas ${ananda!['kelas']}',
          kunciIsi: const Key('ananda-wali'),
          isi: (context) {
            final s = ananda;
            if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
            final pr = [for (final x in L.all('prestasi')) if (x['santri'] == s['id']) x]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
            return [
              ..._pekan(s),
              KartuTema(sid: s['id']),
              if (pr.isNotEmpty) KartuWali(label: 'Prestasi ananda', judul: '${pr.length} prestasi', anak: [for (final (i, x) in pr.indexed) BarisWali(ikon: 'award', nada: 'gold', garis: i > 0, judul: '${x['capaian']}, ${x['lomba']}', ket: ['Tingkat ${x['tingkat']}', if (ada(x['penyelenggara'])) '${x['penyelenggara']}', L.fmtTgl('${x['tanggal']}')].join(' · '))]),
              PilihPeriode(p: p),
              ..._isiRingkas(context, s, ringkasWali(s, p.rg)),
              Kartu(anak: [BarisDaftar(ikon: Icons.insights, judul: 'Ringkasan bulanan', ket: 'Untuk dibaca atau dikirim ke keluarga', ketuk: () => buka<void>(context, const LayarRingkasBulan()))]),
              const Catatan('Rekap ini ringkasan. Nilai UTS, UAS, dan rapor dibagikan saat pembagian rapor.'),
            ];
          },
        ),
      );
}

/// Isi gambar yang dibagikan: nama ananda, bulan, dan ringkasannya.
class GambarRingkas extends StatelessWidget {
  const GambarRingkas({super.key, required this.s, required this.r, required this.bulan});
  final Dok s;
  final RingkasWali r;
  final String bulan;

  @override
  Widget build(BuildContext context) => Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          color: Warna.kepala,
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${s['nama']}', style: const TextStyle(fontSize: 20, height: 1.3, fontWeight: FontWeight.w800, color: Colors.white)),
            Text('Ringkasan $bulan', style: const TextStyle(fontSize: 14, height: 1.5, fontWeight: FontWeight.w600, color: Color(0xFFD5EADF))),
          ]),
        ),
        Padding(padding: const EdgeInsets.fromLTRB(14, 14, 14, 0), child: Column(children: _isiRingkas(context, s, r, tanya: false))),
        const Padding(padding: EdgeInsets.fromLTRB(14, 0, 14, 16), child: Text("MuawanahQu · Kampung Qur'an Al Muawanah", textAlign: TextAlign.center, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Warna.redup))),
      ]);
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

  bool sibuk = false;

  /// Ringkasan digambar di luar layar lalu dikirim sebagai satu gambar.
  Future<void> _gambar(BuildContext tombol, Dok s, RingkasWali r, String bulan) async {
    if (sibuk) return;
    sibuk = true;
    final kunci = GlobalKey();
    final lapis = OverlayEntry(
      builder: (_) => Positioned(
        left: -4000,
        top: 0,
        width: 400,
        child: RepaintBoundary(
          key: kunci,
          child: Material(
            color: Warna.latar,
            child: MediaQuery.withNoTextScaling(child: GambarRingkas(s: s, r: r, bulan: bulan)),
          ),
        ),
      ),
    );
    Overlay.of(context).insert(lapis);
    try {
      await WidgetsBinding.instance.endOfFrame;
      final g = await (kunci.currentContext!.findRenderObject()! as RenderRepaintBoundary).toImage(pixelRatio: 2.5), b = await g.toByteData(format: ImageByteFormat.png);
      g.dispose();
      if (tombol.mounted) await kirimBerkas(tombol, b!.buffer.asUint8List(), 'Ringkasan ${namaBerkas('${s['nama']} $bulan')}.png', 'image/png');
    } catch (_) {
      if (mounted) pesan(context, 'Gambar belum bisa dibuat. Coba lagi.');
    } finally {
      lapis.remove();
      sibuk = false;
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'ringkasBulan', judul: 'Ringkasan bulanan',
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
                final t = "Ringkasan perkembangan ${s['nama']} bulan ${rg.label}:\n\n${[for (final (_, a, b, __, ___) in r.baris) '• $a: $b'].join('\n')}\n\n${r.vonis}\n\nMuawanahQu, Kampung Qur'an Al Muawanah";
                final ok = await launchUrl(Uri.parse('https://wa.me/?text=${Uri.encodeComponent(t)}'), mode: LaunchMode.externalApplication).catchError((_) => false);
                if (!ok && context.mounted) pesan(context, 'WhatsApp belum bisa dibuka di HP ini.');
              }),
            if (!r.kosong) ...[
              const SizedBox(height: 10),
              Builder(builder: (c) => TombolUtama(key: const Key('ringkas-gambar'), teks: 'Bagikan gambar', ikon: Icons.image_outlined, garis: true, ketuk: () => _gambar(c, s, r, rg.label))),
              const SizedBox(height: 10),
              TombolUtama(key: const Key('ringkas-pdf'), teks: 'Unduh laporan PDF', ikon: Icons.download_rounded, garis: true, ketuk: () async => bukaCetak(context, 'Laporan ananda', Cetakan.ananda(['${s['id']}'], ref), sub: '${s['nama']}, ${rg.label}')),
              const SizedBox(height: 10),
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
    Widget isi(String l, String v, [String? k]) => Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(l, style: const TextStyle(fontSize: 12, height: 1.35, color: Wt(0xFF3E4C44))),
            Text(v, style: const TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700)),
            if (k != null) Text(k, style: const TextStyle(fontSize: 12, height: 1.35, color: Wt(0xFF3E4C44))),
          ]),
        );
    Widget dua(Widget a, Widget b) => Padding(padding: const EdgeInsets.only(top: 2, bottom: 8), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [a, const SizedBox(width: 14), b]));
    final kt = kategoriCek(r);
    return KartuWali(label: r['bulan'] == bulanIni() ? 'Cek kesehatan bulan ini' : 'Cek kesehatan terakhir', judul: labelBulan('${r['bulan']}'), anak: [
      dua(isi('Berat badan', '${fmtSehat(bb)} kg'), isi('Tinggi badan', '${fmtSehat(tb)} cm')),
      dua(isi('IMT', fmt1(imtDari(bb, tb)), kt.kode == null ? null : '${kt.label} untuk umurnya'), isi('Tekanan darah', teksTensi(r))),
      dua(isi('Gula darah', teksGula(r)), isi('Tanggal cek', ada(r['tanggal']) ? L.fmtShort('${r['tanggal']}') : '—')),
      BarisWali(ikon: n.isEmpty ? 'check' : 'alert', nada: w, judul: a, ket: b, garis: true),
      const Padding(padding: EdgeInsets.only(top: 8), child: Text('Hasil ini pemeriksaan sederhana di pondok, bukan diagnosis dokter.', style: TextStyle(fontSize: 12, height: 1.45, color: Wt(0xFF3E4C44)))),
    ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'waliIzin', judul: 'Izin & Kedisiplinan',
        kol: const [...kolAnanda, 'izinAju', 'cekSehat'],
        sub: () => '${ananda?['nama'] ?? ''}',
        kunciIsi: const Key('izin-wali'),
        isi: (context) {
          final s = ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          num ts(Dok d) => (d['ts'] ?? 0) as num;
          final iz = [for (final i in L.all('izin')) if (i['santri'] == s['id']) i]..sort((a, b) => ts(b).compareTo(ts(a))), aktif = iz.where((i) => i['status'] == 'aktif').firstOrNull, telat = aktif != null && L.terlambat(aktif);
          final aju = [for (final a in L.all('izinAju')) if (a['santri'] == s['id']) a]..sort((a, b) => ts(b).compareTo(ts(a))), bap = [for (final b in L.all('bap')) if (b['santri'] == s['id']) b]..sort((a, b) => ts(b).compareTo(ts(a)));
          final kes = pilihKesantrian('${L.pondokSantriDok(s)}');
          return [
            if (_sehat(s) case final w?) w,
            StatusWali(
              ikon: aktif == null ? 'home' : 'door',
              nada: aktif == null ? 'green' : telat ? 'red' : 'gold',
              label: 'Status ananda',
              kunci: const Key('status-ananda'),
              judul: aktif == null ? 'Ada di pondok' : 'Sedang ${_izinKata(aktif)}',
              ket: aktif == null ? '${sapaan(s)} sedang mengikuti kegiatan pondok' : telat ? 'Seharusnya kembali ${L.fmtDT(aktif['kembali'])}' : L.lewatBatas(aktif) ? 'Batas kembali ${L.fmtDT(aktif['kembali'])}, menunggu dicatat pondok' : 'Kembali ${L.fmtDT(aktif['kembali'])}',
            ),
            KartuWali(label: 'Mengajukan izin', judul: 'Ajukan izin ananda', ikon: 'door', anak: [
              Text('${kes == null ? 'Isi formulirnya, lalu pengajuan masuk ke Kesantrian lewat aplikasi.' : 'Isi formulirnya, lalu pesan izin yang sudah tersusun terbuka di WhatsApp ${L.pendek(kes['id'])} (Kesantrian Pondok ${L.pondokSantriDok(s)}).'} Jawabannya tampil di sini.', style: catatanWali),
              const SizedBox(height: 10),
              TombolUtama(key: const Key('ajukan-izin'), teks: 'Ajukan izin', ikon: Icons.door_front_door_outlined, ketuk: () => showModalBottomSheet<void>(context: context, isScrollControlled: true, useSafeArea: true, builder: (_) => LayarFormAju(kes: kes))),
              if (aju.isNotEmpty) const SizedBox(height: 8),
              for (final (i, a) in aju.take(6).indexed)
                BarisWali(
                  key: Key('aju-${a['id']}'),
                  ikon: 'door',
                  nada: (_statusAju[a['status']] ?? _statusAju['menunggu']!).$2,
                  garis: i > 0,
                  judul: '${_jenisAju[a['jenis']] ?? a['jenis']} · ${L.fmtDT(a['keluar'])}',
                  ket: '${a['jenis'] != 'Jenguk' && bacaAlasan(a['alasan']).sebab == 'sakit' ? 'Sakit' : a['alasan']}${ada((a['putusan'] as Map?)?['catatan']) ? ' · Catatan: ${(a['putusan'] as Map)['catatan']}' : ''}${a['status'] == 'menunggu' ? '\nKetuk untuk membatalkan' : ada(a['izin']) ? '\nKetuk untuk melihat surat izin' : ''}',
                  pil: (_statusAju[a['status']] ?? _statusAju['menunggu']!).$1,
                  nadaPil: (_statusAju[a['status']] ?? _statusAju['menunggu']!).$2,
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
            KartuWali(label: 'Riwayat', judul: 'Izin ananda', anak: [
              if (iz.isEmpty) const Text('Belum pernah izin.', style: catatanWali),
              for (final (n, i) in iz.indexed)
                BarisWali(
                  ikon: 'door',
                  nada: i['status'] == 'aktif' ? 'gold' : 'green',
                  garis: n > 0,
                  judul: i['jenis'] == 'Skorsing' ? 'Skorsing' : 'Izin ${'${i['jenis'] ?? 'pulang'}'.toLowerCase()}',
                  ket: '${L.fmtDT(i['keluar'])} sampai ${L.fmtDT(i['kembali'])}${ada(i['alasan']) || ada(i['sebab']) ? ' · ${L.karenaSurat(i)}' : ''}',
                  pil: i['status'] != 'aktif' ? 'Sudah kembali' : L.terlambat(i) ? 'Terlambat' : L.lewatBatas(i) ? 'Menunggu dicatat' : 'Berlangsung',
                  nadaPil: i['status'] != 'aktif' ? 'green' : L.terlambat(i) ? 'red' : 'gold',
                  ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}')),
                ),
            ]),
            KartuWali(label: 'Kedisiplinan', judul: bap.isEmpty ? 'Alhamdulillah, bersih' : '${L.poinBap(s['id'])} poin catatan', ikon: 'shield', nada: bap.isEmpty ? 'green' : 'red', anak: [
              if (bap.isEmpty) const Text('Tidak ada catatan pelanggaran. Semoga ananda istiqamah.', style: catatanWali),
              for (final (n, b) in bap.indexed) BarisWali(ikon: 'clipboard', nada: 'red', garis: n > 0, judul: ada(b['pelanggaranNama']) ? '${b['pelanggaranNama']}' : '', ket: '${L.fmtTgl('${b['tanggal']}')}${ada(b['tingkat']) ? ' · ${b['tingkat']}' : ''} · ketuk untuk penjelasan', pil: '${b['poin']} poin', nadaPil: 'red', ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              if (bap.isNotEmpty) const Padding(padding: EdgeInsets.only(top: 8), child: Text('Catatan ini bahan pembinaan bersama. Mohon dukung ananda dari rumah.', style: catatanWali)),
            ]),
          ];
        },
      );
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
  bool sakit = false, lihat = false, sibuk = false;

  // jam yang diisi selalu jam pondok (WIB), apa pun zona waktu HP-nya
  static String _w(String t, TimeOfDay j) => '${t}T${'${j.hour}'.padLeft(2, '0')}:${'${j.minute}'.padLeft(2, '0')}';
  String get _keluar => _w(tglKeluar, jamKeluar);
  String get _kembali => _w(tglKembali, jamKembali);
  bool get jenguk => jenis == 'Jenguk';
  bool get _skt => sakit && !jenguk;
  bool get _adaWa => widget.kes != null && waNomor(widget.kes!['hp']).isNotEmpty;
  String get _pesan => pesanAjuan(s, widget.kes, jenis: jenis, sakit: sakit, keluar: _keluar, kembali: _kembali, alasan: _skt ? '' : alasan, penjemput: penjemput);

  /// Usulan waktu kembali: izin keluar 3 jam sesudah keluar, pulang 2 hari pukul 17.00. Tidak dipakai lagi begitu wali mengubahnya sendiri.
  late final _pulang = (L.addDays(L.today(), 3), const TimeOfDay(hour: 17, minute: 0));
  (String, TimeOfDay) _usul() {
    if (jenis != 'Keluar') return _pulang;
    final j = jamKeluar.hour + 3;
    return (j > 23 ? L.addDays(tglKeluar, 1) : tglKeluar, TimeOfDay(hour: j % 24, minute: jamKeluar.minute));
  }

  void _ubah(VoidCallback f) => setState(() {
        final ikut = (tglKembali, jamKembali) == _usul();
        f();
        if (!ikut) return;
        final (t, j) = _usul();
        tglKembali = t;
        jamKembali = j;
      });

  Widget _waktu(String label, String tgl, TimeOfDay jam, void Function(String) t, void Function(TimeOfDay) j) => Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Expanded(flex: 5, child: IsianTanggal(label: label, nilai: tgl, ubah: (v) => _ubah(() => t(v)), dari: L.today())),
        const SizedBox(width: 8),
        Expanded(
          flex: 3,
          child: Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: TombolIsian(
              teks: '${'${jam.hour}'.padLeft(2, '0')}.${'${jam.minute}'.padLeft(2, '0')}',
              ikon: Icons.schedule,
              ketuk: () async {
                final v = await showTimePicker(context: context, initialTime: jam, builder: (c, w) => MediaQuery(data: MediaQuery.of(c).copyWith(alwaysUse24HourFormat: true), child: w!));
                if (v != null) _ubah(() => j(v));
              },
            ),
          ),
        ),
      ]);

  Future<void> _kirim() async {
    if (sibuk) return;
    if (!_skt && alasan.trim().isEmpty) return pesan(context, 'Tulis keperluannya dulu.');
    if (!jenguk && _kembali.compareTo(_keluar) <= 0) return pesan(context, 'Tanggal kembali harus setelah tanggal pulang.');
    sibuk = true;
    String iso(String w) => DateTime.parse('$w:00+07:00').toUtc().toIso8601String();
    final keluar = iso(_keluar), wa = _adaWa ? _pesan : null, k = widget.kes, jemput = jenguk ? '' : penjemput.trim();
    final ok = await simpan(
        context,
        () => Simpan.baru('izinAju', 'a', {'santri': s['id'], 'oleh': 'w_${s['id']}', 'jenis': jenis, 'keluar': keluar, 'kembali': jenguk ? keluar : iso(_kembali), 'alasan': tulisAlasan(_skt, _skt ? '' : alasan), 'penjemput': jemput, 'status': 'menunggu', 'ts': DateTime.now().millisecondsSinceEpoch}),
        wa == null ? 'Pengajuan terkirim. Jawabannya tampil di menu Izin ini.' : 'Pengajuan tersimpan. Tekan kirim di WhatsApp.');
    sibuk = false;
    if (!ok || !mounted) return;
    // kembali ke daftar dulu, baru WhatsApp dibuka: sepulangnya dari WhatsApp pengajuannya langsung terlihat
    final nav = Navigator.of(context)..pop();
    if (wa != null) await bukaWa(nav.context, k!['hp'], wa);
  }

  /// Isi pesan seperti yang tampak di WhatsApp: *tebal* dan _miring_.
  Widget _isiPesan() => Container(
        key: const Key('isi-pesan'),
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: warnaNada('green').$1, borderRadius: BorderRadius.circular(14)),
        child: Text.rich(
          TextSpan(children: [
            for (final (i, x) in _pesan.split(RegExp(r'(?=\*[^*\n]+\*)|(?<=\*[^*\n]+\*)|(?=_Peng)')).indexed)
              if (x.length > 2 && x.startsWith('*') && x.endsWith('*'))
                TextSpan(text: x.substring(1, x.length - 1), style: const TextStyle(fontWeight: FontWeight.w700))
              else if (i > 0 && x.startsWith('_') && x.endsWith('_'))
                TextSpan(text: x.substring(1, x.length - 1), style: const TextStyle(fontStyle: FontStyle.italic))
              else
                TextSpan(text: x),
          ]),
          style: const TextStyle(fontSize: 14, height: 1.5),
        ),
      );

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.paddingOf(context).bottom),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const KepalaLembar('Ajukan izin'),
            const Text('Jenis izin', style: gayaLabelIsian),
            const SizedBox(height: 6),
            DeretPilih<String>(isi: [for (final e in _jenisAju.entries) (e.key, e.value)], nilai: jenis, pilih: (v) => _ubah(() => jenis = v)),
            const SizedBox(height: 12),
            _waktu(jenguk ? 'Waktu jenguk' : 'Tanggal pulang / keluar', tglKeluar, jamKeluar, (v) => tglKeluar = v, (v) => jamKeluar = v),
            if (!jenguk) _waktu('Tanggal kembali', tglKembali, jamKembali, (v) => tglKembali = v, (v) => jamKembali = v),
            if (!jenguk) ...[
              const Text('Karena', style: gayaLabelIsian),
              const SizedBox(height: 6),
              DeretPilih<bool>(key: const Key('karena-izin'), isi: const [(false, 'Izin biasa'), (true, 'Sakit')], nilai: sakit, pilih: (v) => setState(() => sakit = v)),
              const SizedBox(height: 6),
              const Text('Kesantrian yang memastikan saat memeriksa pengajuan.', style: catatanWali),
              const SizedBox(height: 12),
            ],
            // rincian sakit tidak diminta di aplikasi HP (pemilik 31 Des 2026)
            if (!_skt) IsianTeks(
              key: const Key('alasan-izin'),
              label: 'Keperluan',
              nilai: alasan,
              baris: 2,
              maks: batasAlasan,
              contoh: jenguk ? 'Misal: menjenguk dan mengantar kebutuhan ananda' : 'Misal: acara keluarga',
              ubah: (v) => lihat ? setState(() => alasan = v) : alasan = v,
            ),
            if (!jenguk) IsianTeks(label: 'Penjemput', nilai: penjemput, maks: 80, contoh: 'Nama dan hubungan, misal Bapak Hasan (ayah)', ubah: (v) => lihat ? setState(() => penjemput = v) : penjemput = v),
            if (!jenguk && _kembali.compareTo(_keluar) <= 0) const Padding(padding: EdgeInsets.only(bottom: 10), child: Text('Tanggal kembali harus setelah tanggal pulang.', style: TextStyle(fontSize: 13.5, color: Warna.merah))),
            if (_adaWa) ...[
              Align(alignment: Alignment.centerLeft, child: TextButton(key: const Key('lihat-pesan'), onPressed: () => setState(() => lihat = !lihat), child: Text(lihat ? 'Tutup isi pesan' : 'Lihat isi pesan'))),
              if (lihat) _isiPesan(),
            ] else
              Catatan('Nomor WhatsApp Kesantrian Pondok ${L.pondokSantriDok(s)} belum tersedia, jadi WhatsApp tidak terbuka. Pengajuan tetap masuk ke Kesantrian lewat aplikasi.'),
            TombolUtama(key: const Key('kirim-izin'), teks: _adaWa ? 'Kirim lewat WhatsApp' : 'Kirim pengajuan', ikon: _adaWa ? Icons.chat_outlined : Icons.check, ketuk: _kirim),
          ]),
        ),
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
        bantuan: 'kontakUstadz', judul: 'Hubungi ustadz',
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
        bantuan: 'waliProfil', judul: staf ? 'Biodata Santri' : 'Profil Ananda',
        kol: const ['santriEdit', 'staffEdit', 'asramaEdit', 'halaqahEdit'],
        sub: () => staf ? 'Diurus musyrif dan wali' : 'Data utama oleh pondok, pelengkap oleh wali',
        kunciIsi: const Key('biodata-ananda'),
        isi: (context) {
          final s = staf ? L.santri(widget.santri) : ananda;
          if (s == null) return const [Keadaan('Data ananda belum bisa dibaca.')];
          if (staf && !bolehUrusSantri(s)) return const [Keadaan('Santri ini bukan anggota asrama Anda.')];
          final isi = isiBiodata(s), lain = [for (final e in ((s['tambahan'] as Map?) ?? const {}).entries) if (ada(e.value)) ('${e.key}', '${e.value}')];
          return [
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : garis)),
              child: Stack(children: [
                Positioned(left: 0, right: 0, top: 0, height: 64, child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: Tema.gelap ? const [Color(0xFF1D3A2B), Color(0xFF3A3322)] : const [Color(0xFFDFF2E7), Color(0xFFFFF4DA)])))),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 22, 16, 18),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Center(child: FotoAkun(key: ValueKey(ke), id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 96, lihat: true, cincin: Warna.emas)),
                    if (staf)
                      TombolFoto(
                        id: 's_${s['id']}',
                        selesai: () => setState(() => ke++),
                      )
                    else
                      const Padding(
                        padding: EdgeInsets.only(top: 6),
                        child: Text.rich(TextSpan(children: [WidgetSpan(alignment: PlaceholderAlignment.middle, child: Icon(Icons.lock_outline, size: 13, color: Warna.redup)), TextSpan(text: ' Foto diatur wali asrama')]), textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup)),
                      ),
                    const SizedBox(height: 8),
                    Text('${s['nama']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, height: 1.4, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 4),
                    Text(['Kelas ${s['kelas']}', 'Asrama ${L.asrama(s['asrama'])?['nama'] ?? '-'}', if (L.halaqah(s['halaqah'])?['nama'] case final h?) '$h'].join(' · '), textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
                    const SizedBox(height: 12),
                    Center(
                      child: FractionallySizedBox(
                        widthFactor: .7,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(3),
                          child: Container(height: 6, alignment: Alignment.centerLeft, color: Tema.gelap ? const Color(0xFF2B3B32) : const Color(0xFFE3ECE6), child: FractionallySizedBox(widthFactor: isi / _dasarBio.length, heightFactor: 1, child: const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF0E8F52), Warna.emas]))))),
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text('Biodata terisi $isi dari ${_dasarBio.length}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
                  ]),
                ),
              ]),
            ),
            const LabelBagian('Cara masuk aplikasi'),
            Kartu(anak: [BarisNilai('Username (NIS)', nisSantri(s).isEmpty ? 'NIS belum diisi Admin' : nisSantri(s)), BarisNilai('Kata sandi', kodeHitung(s)), Catatan(staf ? 'Kata sandi = nama panggilan + tanggal lahir. Berikan hanya kepada wali santri ini.' : 'Kata sandi = nama panggilan + tanggal lahir ananda.')]),
            const LabelBagian('Biodata'),
            Kartu(anak: [
              BarisNilai('Nama lengkap', '${s['nama']}', kunci: true),
              for (final k in LayarBiodataAnanda.kolom(s)) BarisNilai(biodata[k] ?? k, !ada(s[k]) ? 'Belum diisi' : k == 'lahir' ? L.fmtTgl('${s[k]}', false) : k.startsWith('hp') ? hpTampil(s[k]) : '${s[k]}', kunci: _kunciBio.contains(k)),
            ]),
            if (lain.isNotEmpty) const LabelBagian('Data tambahan dari pondok'),
            if (lain.isNotEmpty) Kartu(anak: [for (final (a, b) in lain) BarisNilai(a, b)]),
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
          Kartu(judul: 'Diubah oleh Admin pondok', anak: [
            BarisNilai('Nama lengkap', '${s['nama']}', kunci: true),
            for (final k in _dasarBio.where(_kunciBio.contains)) BarisNilai(biodata[k] ?? k, !ada(s[k]) ? 'Belum diisi' : k == 'lahir' ? L.fmtTgl('${s[k]}', false) : k.startsWith('hp') ? hpTampil(s[k]) : '${s[k]}', kunci: true),
            const Padding(padding: EdgeInsets.only(top: 6), child: Catatan('Bila ada yang salah, hubungi Admin pondok untuk memperbaikinya.')),
          ]),
          Kartu(judul: staf ? 'Bisa diubah musyrif dan wali' : 'Bisa diubah wali', anak: [for (final k in f.keys) IsianTeks(key: Key('bio-$k'), label: biodata[k] ?? k, nilai: f[k]!, baris: k == 'alamat' ? 2 : 1, maks: 200, ubah: (v) => f[k] = v)]),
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
    final ok = await simpan(context, () => Simpan.baru('saran', 'sr', {'santri': idAnanda, 'oleh': 'w_$idAnanda', 'kat': kat, 'teks': teks.trim(), 'ts': DateTime.now().millisecondsSinceEpoch, 'status': 'baru'}), 'Saran terkirim ke pimpinan pondok');
    if (ok && mounted) {
      setState(() {
        kat = teks = '';
        ke++;
      });
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'saran', judul: 'Saran untuk pondok',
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
            const LabelBagian('Saran saya'),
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
        bantuan: 'surveiIsi', judul: 'Survei wali santri',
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
