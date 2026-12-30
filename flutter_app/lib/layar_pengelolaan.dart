// Pengelolaan Tahfidz: data awal hafalan, target, halaqah, peringkat, rekap tasmi', di bawah KKM, dan capaian per halaqah
// (src/s_wadir.js, src/s_halaqah.js, Progres di src/s_tahfidz.js, AwalSheet di src/s_ai.js).
import 'dart:math';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_cetak.dart';
import 'layar_impor.dart';
import 'layar_kurikulum.dart' show MenuPantau, pantau, tingkatKelas;
import 'layar_santri.dart';
import 'layar_rekap.dart';
import 'layar_tahsin.dart';
import 'material.dart';
import 'pilih_santri.dart';
import 'riwayat.dart';
import 'tahfidz.dart';
import 'tema.dart';

const kolTahfidz = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'setoran', 'dataAwal', 'target', 'absenHalaqah', 'tahsin', 'tahsinAwal', 'izinGuru'];

typedef AngkaHalaqah = ({int n, double rata, int capaian, int? hadir, int siap});
AngkaHalaqah angkaHalaqah(Object? hid) => L.ingat('sth|$hid', () {
      final l = L.santriHalaqahId(hid), h = [for (final s in l) L.hafal(s)];
      return (
        n: l.length,
        rata: h.isEmpty ? 0.0 : h.fold(0.0, (a, x) => a + L.juzPosisi(x)) / h.length,
        capaian: l.isEmpty ? 0 : (l.fold(0, (a, s) => a + L.capaianJuz(s).pct) / l.length).round(),
        hadir: rata([for (final s in l) L.kehadiranHalaqah(s['id']).pct]),
        siap: h.where((x) => x.siapTasmi).length,
      );
    });

class LayarPengelolaan extends StatelessWidget {
  const LayarPengelolaan({super.key, this.pantauSaja = false});
  final bool pantauSaja;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengelolaan Tahfidz',
        bantuan: 'pengelolaan',
        sub: () {
          final mp = L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok);
          return pantauSaja ? 'Pemantauan Mudir${mp?.length == 1 ? ' · Pondok ${mp!.first}' : ''}' : 'Wadir Tahfidz · ${L.pendek(Data.aktif!.id)}';
        },
        kol: kolTahfidz,
        isi: (context) {
          final t = L.today(), sesi = L.sesiKini(), mp = pantauSaja ? L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok) : null;
          final hq = [for (final h in L.daftarHalaqah) if (mp == null || L.pondokHalaqahDok(h) == null || mp.contains(L.pondokHalaqahDok(h))) h];
          bool dalam(Object? sid) => mp == null || (L.santri(sid) != null && mp.contains(L.pondokSantriDok(L.santri(sid)!)));
          final h = [for (final s in L.daftarSantri) if (dalam(s['id'])) L.hafal(s)], avg = h.isEmpty ? 0.0 : h.fold(0.0, (a, x) => a + L.juzPosisi(x)) / h.length;
          final jalan = [for (final x in hq) if (L.sesiJalan(t, L.pondokHalaqahDok(x)).contains(sesi)) x]; // halaqah yang libur tidak ikut dihitung
          final sudah = jalan.where((x) => L.get('absenHalaqah', '${x['id']}_${t}_$sesi') != null).length, siap = h.where((x) => x.siapTasmi).length;
          final gagal = L.all('setoran').where((r) => r['tanggal'] == t && _gagal(r) && dalam(r['santri'])).length;
          void ke(Widget w) => buka<void>(context, w);
          return [
            Kartu(anak: [
              DeretAngka([
                jalan.isNotEmpty ? ('Absen $sesi', '$sudah/${jalan.length}', 'halaqah', sudah < jalan.length ? 'gold' : null) : ('Halaqah', 'Libur', L.libur(t).isEmpty ? (L.hariDari(t) == 0 ? 'Ahad' : 'hari ini') : L.namaLibur(t, L.libur(t).first), null),
                ('Rata hafalan', fmtAngka(avg), 'juz', null),
                ("Siap tasmi'", '$siap', null, 'gold'),
              ]),
            ]),
            if (pantauSaja)
              MenuPantau([
                pantau(Icons.insert_chart_outlined, 'Rekap Tahfidz', 'Kehadiran halaqah, ziyadah, murojaah per halaqah & per santri. Bulanan, tengah semester, semester.', LayarRekapTahfidz.new),
                pantau(Icons.star_outline, "Peringkat & Tasmi'", "Urutan hafalan santri per kelas, dan hasil ujian tasmi' (lulus / ulang).", LayarPeringkat.new, angka: "${L.all('setoran').where((r) => r['jenis'] == 'tasmi' && r['lulus'] == true && dalam(r['santri'])).length} lulus tasmi'"),
                pantau(Icons.menu_book_outlined, "Tahsin (Iqro')", "Santri yang masih belajar Iqro': jilid, halaman, dan yang siap ujian kenaikan.", LayarRekapTahsin.new, angka: '${L.daftarSantri.where((s) => L.iqra(s) && dalam(s['id'])).length} santri'),
                pantau(Icons.warning_amber_outlined, 'Perlu perhatian', 'Setoran hari ini yang nilainya di bawah KKM.', LayarBawahKkm.new, angka: '$gagal hari ini', nada: gagal > 0 ? 'red' : 'muted'),
              ])
            else
              Kartu(judul: 'Menu Pengelolaan', anak: [
                DeretUbin(anak: [
                  Ubin(label: 'Data Awal Hafalan', ikon: 'edit', warna: 'emerald', ketuk: () => ke(const LayarDataAwal())),
                  Ubin(label: 'Target Hafalan', ikon: 'target', warna: 'orange', ketuk: () => ke(const LayarTargetHafalan())),
                  Ubin(label: 'Kelola Halaqah', ikon: 'users', warna: 'teal', ketuk: () => ke(const LayarHalaqah())),
                  Ubin(label: 'Rekap Tahfidz', ikon: 'chart', warna: 'teal', ketuk: () => ke(const LayarRekapTahfidz())),
                  Ubin(label: 'Rekap Tahsin', ikon: 'iqro', warna: 'emerald', ketuk: () => ke(const LayarRekapTahsin())),
                  Ubin(label: "Peringkat & Tasmi'", ikon: 'star', warna: 'gold', ketuk: () => ke(const LayarPeringkat())),
                  Ubin(label: 'Di bawah KKM', ikon: 'alert', warna: 'coral', angka: gagal, ketuk: () => ke(const LayarBawahKkm())),
                  Ubin(label: 'Koreksi Input Tahfidz', ikon: 'clock', warna: 'slate', ketuk: () => ke(const LayarRiwayatModul(modul: 'tahfidz'))),
                ]),
              ]),
            Kartu(judul: 'Capaian per halaqah', kanan: const Text('vs target semester', style: TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
              for (final x in hq)
                () {
                  final a = angkaHalaqah(x['id']);
                  return InkWell(
                    key: Key('capaian-${x['id']}'),
                    onTap: () => ke(LayarProgres(halaqah: '${x['id']}')),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Row(children: [Expanded(child: Text('${x['nama']}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600))), Text('${a.capaian}%', style: const TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau))]),
                        Text('${a.n} santri · rata total ${fmtAngka(a.rata)} juz${a.hadir == null ? '' : ' · hadir ${a.hadir}%'}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                        const SizedBox(height: 6),
                        Batang(a.capaian, nada: a.capaian >= 75 ? 'green' : a.capaian >= 50 ? 'gold' : 'red'),
                      ]),
                    ),
                  );
                }(),
            ]),
          ];
        },
      );
}

/// Progres santri satu halaqah, satu asrama, atau semua; urut capaian semester ini.
class LayarProgres extends StatelessWidget {
  const LayarProgres({super.key, this.halaqah, this.asrama});
  final String? halaqah, asrama;

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'progres', judul: 'Progres Santri',
        sub: () {
          final d = halaqah != null ? L.halaqah(halaqah) : L.asrama(asrama);
          return d == null ? 'Semua santri' : '${d['nama']}';
        },
        kol: kolTahfidz,
        isi: (context) {
          final l = [for (final s in halaqah != null ? L.santriHalaqahId(halaqah) : asrama != null ? L.santriAsrama(asrama) : L.daftarSantri) (s: s, c: L.capaianJuz(s), h: L.hafal(s))]..sort((a, b) => b.c.juz.compareTo(a.c.juz));
          return [
            Kartu(anak: [
              if (l.isEmpty) const Keadaan('Belum ada santri.', ikon: Icons.group_outlined),
              for (final x in l)
                BarisDaftar(
                  judul: '${x.s['nama']}',
                  ket: 'Baru semester ini ${fmtAngka(x.c.juz, 2)} dari ${fmtAngka(x.c.target)} juz · total ${x.h.jumlah} · sedang Juz ${x.h.aktif}',
                  bawah: Batang(x.c.pct, nada: x.c.tercapai ? 'green' : 'gold'),
                  panah: false,
                  ketuk: () => buka<void>(context, LayarSantri(sid: '${x.s['id']}')),
                ),
            ]),
          ];
        },
      );
}

// ================= DATA AWAL & TARGET =================
class LayarDataAwal extends StatefulWidget {
  const LayarDataAwal({super.key});

  @override
  State<LayarDataAwal> createState() => _LayarDataAwalState();
}

class _LayarDataAwalState extends State<LayarDataAwal> {
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Data Awal Hafalan',
        bantuan: 'dataAwal',
        sub: () => 'Titik mulai hitungan hafalan',
        kol: kolTahfidz,
        isi: (context) => [
          const Petunjuk('Isi posisi hafalan setiap santri di awal semester. Ketuk santri untuk mengubahnya.'),
          TombolUtama(key: const Key('impor-awal'), teks: 'Unggah rekap hafalan', ikon: Icons.upload_file_outlined, garis: true, ketuk: () => buka<void>(context, const LayarImporAwal())),
          const SizedBox(height: 12),
          TextField(key: const Key('cari'), decoration: hiasIsian('Cari nama santri').copyWith(prefixIcon: const Icon(Icons.search)), onChanged: (v) => setState(() => q = v.trim().toLowerCase())),
          const SizedBox(height: 12),
          Kartu(anak: [
            for (final s in L.daftarSantri)
              if ('${s['nama']}'.toLowerCase().contains(q))
                () {
                  final a = L.dataAwal(s) ?? const <String, dynamic>{}, sel = [for (final j in (a['selesai'] as List?) ?? const []) '$j'], c = angka(a['awalSemHal']) == null ? null : L.capaianJuz(s);
                  return BarisDaftar(
                    key: Key('awal-${s['id']}'),
                    judul: '${s['nama']}',
                    ket: 'Hafal: ${sel.isEmpty ? '—' : sel.join(', ')} · ${posLabel((angka(a['aktif']) ?? 30).toInt(), (angka(a['baris']) ?? 0).toInt())}${c == null ? '' : ' · semester ini +${fmtAngka(c.juz, 2)} juz${c.tercapai ? ' ✓' : ''}'}',
                    kanan: L.get('dataAwal', '${s['id']}') == null ? null : const Pil('Diubah', nada: 'blue'),
                    ketuk: () => lembarAwal(context, s),
                  );
                }(),
          ]),
        ],
      );
}

/// Tombol kurang / tambah dengan angka di tengah.
class Penghitung extends StatelessWidget {
  const Penghitung({super.key, required this.nilai, required this.ubah, this.min = 0, required this.maks, this.langkah = 1, this.satuan = ''});
  final num nilai, min, maks, langkah;
  final void Function(num) ubah;
  final String satuan;

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        IconButton.filledTonal(style: _gaya, tooltip: 'Kurangi $satuan', onPressed: nilai <= min ? null : () => ubah(max(min, nilai - langkah)), icon: const Icon(Icons.remove)),
        ConstrainedBox(constraints: const BoxConstraints(minWidth: 96), child: Text('${fmtAngka(nilai)}${satuan.isEmpty ? '' : ' $satuan'}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
        IconButton.filledTonal(style: _gaya, tooltip: 'Tambah $satuan', onPressed: nilai >= maks ? null : () => ubah(min_(maks, nilai + langkah)), icon: const Icon(Icons.add)),
      ]);
  static final _gaya = IconButton.styleFrom(minimumSize: const Size(50, 48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)));
  static num min_(num a, num b) => a < b ? a : b;
}

Future<void> lembarAwal(BuildContext layar, Dok s) {
  final a = L.dataAwal(s) ?? const <String, dynamic>{}, sel = {for (final j in (a['selesai'] as List?) ?? const []) (j as num).toInt()}, as0 = angka(a['awalSemHal']);
  var aktif = (angka(a['aktif']) ?? 30).toInt(), baris = (angka(a['baris']) ?? 0).toInt(), adaAs = as0 != null, asJuz = (as0 ?? 0) ~/ 20, asHal = ((as0 ?? 0) % 20).round();
  return lembar<void>(layar, '${s['nama']}', (c, set) => [
        const Text('Juz yang sudah hafal (ketuk untuk memilih)', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        Wrap(spacing: 6, children: [
          for (final j in urutanJuz)
            FilterChip(
              key: Key('juz-$j'),
              label: Text('$j'),
              selected: sel.contains(j),
              showCheckmark: false,
              selectedColor: Warna.hijauMuda,
              onSelected: (_) => set(() {
                sel.contains(j) ? sel.remove(j) : sel.add(j);
                if (sel.contains(aktif)) aktif = urutanJuz.where((x) => !sel.contains(x)).firstOrNull ?? 30;
              }),
            ),
        ]),
        const SizedBox(height: 12),
        IsianPilihan(label: 'Juz yang sedang dihafal', nilai: '$aktif', isi: [for (final j in urutanJuz) if (!sel.contains(j)) ('$j', 'Juz $j', '')], pilih: (v) => set(() => aktif = int.parse(v))),
        Text('Baris yang sudah dihafal di juz ini\n${posLabel(aktif, min(baris, juzBaris(aktif)))} (maksimal ${juzBaris(aktif)} baris)', style: const TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        Row(children: [
          KotakAngka(key: const Key('awal-baris'), nilai: baris, label: 'Baris', maks: juzBaris(aktif), lebar: 84, ubah: (v) => set(() => baris = v ?? 0)),
          const SizedBox(width: 8),
          const Text('baris'),
          const Spacer(),
          TextButton(onPressed: () => set(() => baris = max(0, baris - 15)), child: const Text('−1 hal.')),
          TextButton(onPressed: () => set(() => baris = min(juzBaris(aktif), baris + 15)), child: const Text('+1 hal.')),
        ]),
        const SizedBox(height: 14),
        Text('Hafalan awal semester\n${adaAs ? '$asJuz juz $asHal halaman · untuk menghitung capaian target semester' : 'Opsional: isi bila hafalan saat awal semester diketahui'}', style: const TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w600)),
        if (adaAs) ...[
          Penghitung(nilai: asJuz, maks: 30, satuan: 'juz', ubah: (v) => set(() => asJuz = v.toInt())),
          Penghitung(nilai: asHal, maks: 19, satuan: 'halaman', ubah: (v) => set(() => asHal = v.toInt())),
        ] else
          TextButton(onPressed: () => set(() => adaAs = true), child: const Text('+ Isi hafalan awal semester')),
        const SizedBox(height: 14),
        TombolUtama(
          teks: 'Simpan',
          ketuk: () async {
            // bila hafalan awal semester diisi, data ini menjadi potret posisi sekarang (setoran sebelumnya sudah tercakup)
            final isi = {
              for (final e in a.entries) if (!const ['id', 'ts', 'tgl'].contains(e.key)) e.key: e.value,
              'selesai': [for (final j in urutanJuz) if (sel.contains(j)) j], 'aktif': aktif, 'baris': min(juzBaris(aktif), baris), 'awalSemHal': adaAs ? asJuz * 20 + asHal : null, 'oleh': Data.aktif!.id,
              if (adaAs) ...{'ts': DateTime.now().millisecondsSinceEpoch, 'tgl': L.today()},
            };
            if (await simpan(layar, () => Simpan.tulis('dataAwal', '${s['id']}', isi), 'Data awal hafalan disimpan') && c.mounted) Navigator.pop(c);
          },
        ),
      ]);
}

class LayarTargetHafalan extends StatefulWidget {
  const LayarTargetHafalan({super.key});

  @override
  State<LayarTargetHafalan> createState() => _LayarTargetHafalanState();
}

class _LayarTargetHafalanState extends State<LayarTargetHafalan> {
  num? v;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Target Hafalan',
        bantuan: 'targetHafalan',
        sub: () => 'Hafalan baru per semester',
        kol: kolTahfidz,
        aksi: () => TombolUtama(teks: 'Simpan target', ketuk: () async {
          if (await simpan(context, () => Simpan.tulis('target', 'semester', {'juz': v ?? L.targetSemester, 'v2': true}), 'Target hafalan disimpan') && context.mounted) Navigator.pop(context);
        }),
        isi: (context) {
          final t = v ?? L.targetSemester, bl = t * 20 / L.bulanAktif, pk = bl / L.pekanPerBulan, cs = [for (final s in L.daftarSantri) L.capaianJuz(s)];
          return [
            const Petunjuk('Target dihitung dari hafalan BARU sejak awal semester (dari data awal hafalan), bukan total semua hafalan. Berlaku untuk semua santri.'),
            Kartu(judul: 'Target hafalan baru per semester', anak: [
              Center(child: Penghitung(key: const Key('target'), nilai: t, min: 0.5, maks: 10, langkah: 0.5, satuan: 'juz', ubah: (x) => setState(() => v = x))),
              const SizedBox(height: 8),
              BarisNilai('Per bulan (${L.bulanAktif} bulan aktif)', '${fmtAngka(bl)} halaman'),
              BarisNilai('Per pekan', '${fmtAngka(pk)} halaman'),
              BarisNilai('Per hari halaqah', '±1 halaman tiap ${fmtAngka(5 / pk)} hari'),
              const Divider(),
              DeretAngka([('Sudah mencapai', '${cs.where((c) => c.tercapai).length}', 'santri', null), ('Rata capaian', fmtAngka(cs.isEmpty ? 0 : cs.fold(0.0, (a, c) => a + c.juz) / cs.length, 2), 'juz baru', null)]),
            ]),
          ];
        },
      );
}

// ================= KELOLA HALAQAH =================
bool get bolehKelolaHalaqah => L.peranSaya.any(const ['admin', 'wadir_tahfidz', 'mudir'].contains);
Dok? halaqahAsal(Dok s) => L.halaqahDari(L.asrama(s['asrama'])?['musyrif']);

class LayarHalaqah extends StatelessWidget {
  const LayarHalaqah({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Halaqah',
        bantuan: 'halaqahAdmin',
        sub: () => '${L.daftarHalaqah.length} halaqah · ${L.daftarSantri.length} santri',
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit'],
        isi: (context) => isiHalaqah(context),
      );
}

List<Widget> isiHalaqah(BuildContext context) => [
      const Petunjuk('Bawaan: santri ikut halaqah wali asramanya. Guru tahfidz yang tidak memegang asrama dibuatkan halaqah sendiri lalu mengambil santri dari asrama mana pun.'),
      if (bolehKelolaHalaqah) ...[TombolUtama(teks: 'Buat halaqah untuk guru tanpa asrama', ikon: Icons.add, garis: true, ketuk: () => _halaqahBaru(context)), const SizedBox(height: 12)],
      for (final p in const ['29', '21'])
        () {
          final l = [for (final h in L.daftarHalaqah) if (L.pondokHalaqahDok(h) == p) h];
          return l.isEmpty
              ? const SizedBox.shrink()
              : Kartu(judul: 'Pondok $p (${l.length} halaqah)', anak: [
                  for (final h in l)
                    () {
                      final a = L.santriHalaqahId(h['id']), asr = {for (final s in a) s['asrama']}, punya = L.asramaDari(h['guru']) != null;
                      return BarisDaftar(key: Key('halaqah-${h['id']}'), judul: '${h['nama']}', ket: '${L.staf(h['guru'])?['nama'] ?? '—'} · ${a.length} santri dari ${asr.length} asrama', ikon: Icons.menu_book_outlined, kanan: Pil(punya ? 'Asrama' : 'Lintas asrama', nada: punya ? 'muted' : 'gold'), ketuk: () => buka<void>(context, LayarHalaqahEdit(id: '${h['id']}')));
                    }(),
                ]);
        }(),
    ];

Future<void> _halaqahBaru(BuildContext layar) {
  final l = [for (final s in L.daftarStaf) if (L.halaqahDari(s['id']) == null) s];
  var g = '${l.firstOrNull?['id'] ?? ''}';
  return lembar<void>(layar, 'Buat halaqah', (c, set) => l.isEmpty
      ? const [Keadaan('Semua guru sudah punya halaqah.', ikon: Icons.group_outlined)]
      : [
          IsianPilihan(label: 'Guru tahfidz', petunjuk: 'Hanya guru yang belum punya halaqah', nilai: g, isi: [for (final s in l) ('${s['id']}', '${s['nama']}', '')], pilih: (v) => set(() => g = v)),
          TombolUtama(
            teks: 'Buat halaqah',
            ketuk: () async {
              final st = L.staf(g)!;
              var id = '';
              final ok = await simpan(layar, () async => id = await Simpan.sekali('hq', g, (id) async {
                if (!L.peran(st).contains('guru_tahfidz')) await Simpan.tulis('staffEdit', g, {'roles': [...L.peran(st), 'guru_tahfidz']}, gabung: true);
                await Simpan.tulis('halaqahEdit', id, {'nama': 'Halaqah ${L.pendek(g)}', 'guru': g, 'pondok': '21', 'ts': DateTime.now().millisecondsSinceEpoch}, ket: 'Halaqah baru ${L.pendek(g)}', catatBaru: true);
              }), 'Halaqah dibuat. Sekarang pilih santrinya.');
              if (!ok || !c.mounted) return;
              Navigator.pop(c);
              if (layar.mounted) buka<void>(layar, LayarHalaqahEdit(id: id));
            },
          ),
        ]);
}

class LayarHalaqahEdit extends StatelessWidget {
  const LayarHalaqahEdit({super.key, required this.id});
  final String id;

  Future<void> _pindah(Dok s, Dok tujuan) => Simpan.tulis('santriEdit', '${s['id']}', {'halaqah': tujuan['id']}, gabung: true, ket: '${s['nama']} pindah ke ${tujuan['nama']}');

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Halaqah',
        sub: () => '${L.halaqah(id)?['nama'] ?? ''} · ${L.santriHalaqahId(id).length} santri',
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit'],
        isi: (context) {
          final h = L.halaqah(id);
          if (h == null) return const [Kartu(anak: [Keadaan('Halaqah tidak ditemukan.')])];
          final l = L.santriHalaqahId(id), asr = L.asramaDari(h['guru']), boleh = bolehKelolaHalaqah;
          return [
            Petunjuk(asr == null ? 'Guru ini tidak memegang asrama. Ambil santri dari asrama mana pun; santri tetap tinggal di asramanya, hanya setoran dan absen halaqahnya pindah ke sini.' : 'Halaqah bawaan asrama ${asr['nama']}. Santri yang diambil guru lain otomatis keluar dari daftar ini.'),
            if (boleh) ...[
              TombolUtama(
                teks: 'Tambah santri dari asrama lain',
                ikon: Icons.person_add_alt,
                garis: true,
                ketuk: () async {
                  final sid = await pilihSantri(context, [for (final s in L.daftarSantri) if (s['halaqah'] != id) s], judul: 'Ambil santri'), s = sid == null ? null : L.santri(sid);
                  if (s != null && context.mounted) await simpan(context, () => _pindah(s, h), '${s['nama']} masuk ${h['nama']}');
                },
              ),
              const SizedBox(height: 12),
            ],
            Kartu(judul: 'Anggota · ${l.length}', anak: [
              if (l.isEmpty) const Keadaan('Belum ada santri. Ketuk Tambah santri.', ikon: Icons.group_outlined),
              for (final s in l)
                BarisDaftar(
                  key: Key('anggota-${s['id']}'),
                  judul: '${s['nama']}',
                  ket: 'Kelas ${s['kelas']} · Asrama ${L.asrama(s['asrama'])?['nama'] ?? '—'}',
                  kanan: !boleh || asr != null
                      ? null
                      : IconButton(
                          tooltip: 'Kembalikan ${s['nama']}',
                          icon: const Icon(Icons.close),
                          onPressed: () {
                            final t = halaqahAsal(s);
                            t == null ? pesan(context, 'Halaqah asal tidak ditemukan.') : simpan(context, () => _pindah(s, t), '${s['nama']} kembali ke ${t['nama']}');
                          },
                        ),
                ),
            ]),
            if (boleh && asr == null)
              TombolUtama(
                teks: 'Hapus halaqah ini',
                ikon: Icons.delete_outline,
                garis: true,
                merah: true,
                ketuk: () async {
                  if (!await tanya(context, 'Hapus halaqah?', 'Semua santri (${l.length}) kembali ke halaqah asramanya masing-masing. Riwayat setoran tetap tersimpan.', 'Hapus') || !context.mounted) return;
                  final ok = await simpan(context, () async {
                    for (final s in l) {
                      final t = halaqahAsal(s);
                      if (t != null) await _pindah(s, t);
                    }
                    await Simpan.tulis('halaqahEdit', id, {'hapus': true}, gabung: true, ket: 'Halaqah ${h['nama']} dihapus', catatBaru: true);
                  }, 'Halaqah dihapus, santri kembali ke halaqah asramanya');
                  if (ok && context.mounted) Navigator.pop(context);
                },
              ),
          ];
        },
      );
}

// ================= PERINGKAT, TASMI', DI BAWAH KKM =================
class LayarPeringkat extends StatefulWidget {
  const LayarPeringkat({super.key, this.tab = 'peringkat'});
  final String tab;

  @override
  State<LayarPeringkat> createState() => _LayarPeringkatState();
}

class _LayarPeringkatState extends State<LayarPeringkat> {
  late String tab = widget.tab;
  String kelas = 'all';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: "Peringkat & Tasmi'",
        bantuan: 'peringkat',
        sub: () => tab == 'peringkat' ? 'Berdasarkan total hafalan' : 'Hasil ujian tasmi\'',
        kol: kolTahfidz,
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('peringkat', 'Peringkat hafalan'), ('tasmi', "Hasil tasmi'")], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (context) {
          if (tab == 'tasmi') {
            final l = [for (final r in L.all('setoran')) if (r['jenis'] == 'tasmi') r]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0)), lulus = l.where((r) => r['lulus'] == true).length;
            return [
              Kartu(judul: '$lulus lulus, ${l.length - lulus} ulang', anak: l.isEmpty ? const [Keadaan("Belum ada tasmi'.", ikon: Icons.mic_none)] : [for (final r in l) BarisDaftar(judul: L.namaSantri(r['santri']), ket: 'Juz ${r['juz']} · ${L.fmtTgl('${r['tanggal']}')} · penguji ${ada(r['penguji']) ? r['penguji'] : '—'}', kanan: Pil('${r['lulus'] == true ? 'Lulus' : 'Ulang'} ${r['nilai']}', nada: r['lulus'] == true ? 'green' : 'red'), ketuk: r['lulus'] == true ? () => bukaCetak(context, 'Piagam tasmi\' Juz ${r['juz']}', Cetakan.piagam('${r['santri']}', juz: angka(r['juz'])?.toInt()), sub: L.namaSantri(r['santri'])) : null)]),
              if (l.isNotEmpty) const Catatan('Ketuk yang lulus untuk membuka piagamnya.'),
            ];
          }
          final tk = {for (final s in L.daftarSantri) tingkatKelas(s['kelas'])}.where((x) => x.isNotEmpty).toList()..sort((a, b) => int.parse(a) - int.parse(b));
          final l = [for (final s in L.daftarSantri) if (kelas == 'all' || tingkatKelas(s['kelas']) == kelas) (s: s, h: L.hafal(s), j: L.juzPosisi(L.hafal(s)))]..sort((a, b) => b.j != a.j ? b.j.compareTo(a.j) : '${a.s['nama']}'.compareTo('${b.s['nama']}'));
          return [
            // kelas paralel (9A & 9B) dihitung satu tingkat; nilai sama = peringkat sama
            DeretPilih<String>(isi: [('all', 'Semua'), for (final t in tk) (t, 'Kelas $t')], nilai: kelas, pilih: (v) => setState(() => kelas = v)),
            const SizedBox(height: 12),
            Kartu(judul: '${l.length} santri', anak: [
              for (final x in l)
                () {
                  final no = 1 + l.where((y) => y.j > x.j + 1e-9).length;
                  return BarisDaftar(judul: '${x.s['nama']}', depan: NomorUrut(no), panah: false, ket: 'Kelas ${x.s['kelas']} · sedang Juz ${x.h.aktif}', kanan: Text(x.h.jumlah, style: TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau)), ketuk: () => buka<void>(context, LayarSantri(sid: '${x.s['id']}')));
                }(),
            ]),
          ];
        },
      );
}

const _jenisSetor = {'ziyadah': 'Ziyadah', 'murojaah': 'Murojaah', 'manzil': 'Manzil', 'tasmi': "Tasmi'"};

/// Tasmi' yang dilewati bukan ujian, jadi tidak dihitung sebagai di bawah KKM.
bool _gagal(Dok r) => r['lulus'] != true && r['jenis'] != 'lewatiTasmi';

class LayarBawahKkm extends StatelessWidget {
  const LayarBawahKkm({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Di bawah KKM',
        bantuan: 'bawahKkm',
        sub: () => 'Setoran hari ini · ${L.fmtTgl(L.today())}',
        kol: kolTahfidz,
        isi: (context) {
          final mp = L.peranSaya.contains('wadir_tahfidz') ? null : L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok);
          final l = [for (final r in L.all('setoran')) if (r['tanggal'] == L.today() && _gagal(r) && (mp == null || (L.santri(r['santri']) != null && mp.contains(L.pondokSantriDok(L.santri(r['santri'])!))))) r]..sort((a, b) => (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0));
          return [
            Kartu(anak: l.isEmpty ? const [Keadaan('Tidak ada setoran di bawah KKM hari ini.', ikon: Icons.check_circle_outline)] : [for (final r in l) BarisDaftar(judul: L.namaSantri(r['santri']), ket: '${_jenisSetor[r['jenis']] ?? r['jenis']} · Juz ${r['juz']} · ${L.pendek(r['guru'])}', kanan: Pil('${r['nilai'] ?? 'Ulang'}', nada: 'red'), ketuk: () => buka<void>(context, LayarSantri(sid: '${r['santri']}')))]),
          ];
        },
      );
}
