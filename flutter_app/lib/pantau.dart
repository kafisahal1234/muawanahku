// Menu Pantau Hafalan dilepas (keputusan pemilik 28 Des 2026); hitungannya masih dipakai di profil santri.
// Isi: tertinggal beserta sebabnya, juz yang lama tidak diulang, dan rencana pekan (src/pantau_hafalan.js).

import 'absen.dart' show Santri;
import 'alat_layar.dart';
import 'bagian.dart';
import 'beranda.dart' show pondokSantri;
import 'data.dart';
import 'gaya.dart';
import 'layar_koreksi.dart';
import 'layar_santri.dart';
import 'layar_setoran.dart';
import 'material.dart';
import 'rencana.dart';
import 'tahfidz.dart' show kunciZiyadah, urutWaktu;
import 'tema.dart';

String lamaTeks(int n) => n < 14 ? '$n hari' : n < 60 ? '${(n / 7).round()} pekan' : '${(n / 30).round()} bulan';
Object? _guruDari(Dok s) => L.halaqah(s['halaqah'])?['guru'];

SantriHafalan santriHafalan(Dok s) => SantriHafalan(Santri('${s['id']}', '${s['nama']}', '${s['kelas']}', s), L.dataAwal(s), urutWaktu(L.setoranSantri(s['id'])), L.iqra(s));
Rencana? rencanaSantri(Dok s) => L.iqra(s) ? null : rencanaPekan(L.dataAwal(s), L.setoranSantri(s['id']), L.today(), pondokSantri(s), Toko.i['kalender'], L.get('target', 'semester'), L.get('rencana', '${s['id']}_${L.weekStart(L.today())}'));

typedef Tertinggal = ({Dok s, int pct, int dapat, int target, int hari, bool turun, bool kurang, List<String> sebab, num skor});

Tertinggal? tertinggal(Dok s) {
  const rentang = 28;
  final h = L.hafal(s);
  if (h.khatam) return null;
  final p = pondokSantri(s), kini = L.today(), mulai = L.st('mulaiPakai');
  var dari = L.addDays(kini, 1 - rentang);
  if (mulai.compareTo(dari) > 0) dari = mulai;
  final hari = [for (var t = dari; t.compareTo(kini) <= 0; t = L.addDays(t, 1)) if (L.hariDari(t) != 6 && L.hariAktif(t, 'halaqah', p)) t];
  if (hari.length < 5) return null;
  final Rentang rg = (dari: dari, sampai: kini, label: '');
  final tg = L.targetBaris(rg, p), harian = tg.hari > 0 ? tg.baris / tg.hari : 0, x = L.tahfidzDalam(s['id'], rg), kh = x.kh;
  final pct = tg.baris > 0 ? bulat(x.zBaris / tg.baris * 100).clamp(0, 999) : null;
  var tanpaZ = 0, ulang = 0;
  for (final t in hari) {
    final st = [for (final se in L.sesiHari(t, p)) L.statusHalaqah(s, t, se)], o = [for (final r in L.setoranSantri(s['id'])) if (r['tanggal'] == t) r];
    final z = [for (final r in o) if (r['jenis'] == 'ziyadah') r];
    if (!st.contains('H') && !st.contains('T') && z.isEmpty && !o.any((r) => r['jenis'] == 'murojaah')) continue;
    ulang += z.where((r) => r['lulus'] != true).length;
    if (z.isEmpty) tanpaZ++;
  }
  final tengah = L.addDays(kini, -rentang ~/ 2), hLama = hari.where((t) => t.compareTo(tengah) <= 0).length, hBaru = hari.length - hLama;
  int baris(String a, String b) => L.hafalanDalam(s['id'], (dari: a, sampai: b, label: '')).baris;
  final baru = baris(L.addDays(tengah, 1), kini), lama = baris(dari, tengah);
  final turun = hLama >= 4 && hBaru >= 4 && lama / hLama >= harian * .4 && baru / hBaru <= (lama / hLama) / 2, kurang = pct != null && pct < 60;
  if (!kurang && !turun) return null;
  final al = L.alpaBeruntun(s), k = kunciZiyadah(h, L.setoranSantri(s['id']), kini, kini), sl = L.salahSantri(s['id'], dari);
  return (
    s: s, pct: pct ?? 0, dapat: x.zBaris, target: tg.baris, hari: tg.hari, turun: turun, kurang: kurang,
    sebab: [
      if (al.n >= 2) 'Alpa ${al.n} hari berturut-turut sejak ${L.fmtShort(al.dari!)}' else if (kh.a > 0) 'Alpa ${kh.a} sesi',
      if (kh.s + kh.i >= 3) 'Sakit atau izin ${kh.s + kh.i} sesi',
      if (h.siapTasmi) "Menunggu tasmi' Juz ${h.aktif}" else if (k != null && !k.sudah) k.alasan,
      if (tanpaZ >= 2) 'Hadir tanpa setor ziyadah $tanpaZ hari',
      if (ulang >= 2) 'Ziyadah diulang $ulang kali',
      if (sl.isNotEmpty && sl.first.n >= 2) 'Sering salah: ${sl.first.nama.toLowerCase()} (${sl.first.n} setoran)',
    ],
    skor: (100 - (pct ?? 0).clamp(0, 100)) + al.n * 15 + (turun ? 10 : 0),
  );
}

class IsiRencana extends StatelessWidget {
  const IsiRencana(this.r, {super.key});
  final Rencana r;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [const Text('Ziyadah', style: TextStyle(fontSize: 13, color: Warna.redup)), const SizedBox(width: 12), Expanded(child: Text('${fmtBaris(r.dapat)} dari ${fmtBaris(r.baris)}', textAlign: TextAlign.end, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)))]),
        Batang(r.bagian * 100, nada: r.bagian >= 1 ? 'green' : 'gold'),
        if (r.murojaah.isNotEmpty) const SizedBox(height: 6),
        if (r.murojaah.isNotEmpty)
          Wrap(spacing: 6, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [
            const Text('Murojaah', style: TextStyle(fontSize: 13, color: Warna.redup)),
            for (final j in r.murojaah) Pil('${r.sudah.contains(j) ? '✓ ' : ''}Juz $j', nada: r.sudah.contains(j) ? 'green' : 'muted'),
          ]),
      ]);
}

class LayarPantauHafalan extends StatefulWidget {
  const LayarPantauHafalan({super.key, this.halaqah});
  final String? halaqah;

  @override
  State<LayarPantauHafalan> createState() => _LayarPantauHafalanState();
}

class _LayarPantauHafalanState extends State<LayarPantauHafalan> {
  String tab = 'tertinggal', pil = 'all';
  int batas = 30;
  late final a = Data.aktif!;
  late final semua = widget.halaqah == null && a.peran.any(const ['mudir', 'wadir_tahfidz', 'yayasan'].contains);

  Object? get hid => widget.halaqah ?? (semua ? null : L.halaqahDari(a.id)?['id']);
  bool _boleh(Dok s) => _guruDari(s) == a.id || a.peran.any(const ['wadir_tahfidz', 'mudir'].contains);

  Widget _baris(Dok s, Widget kanan, List<Widget> isi, {VoidCallback? ketuk}) => Container(
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          BarisDaftar(key: Key('pantau-${s['id']}'), judul: '${s['nama']}', ket: 'Kelas ${s['kelas']}, ${L.halaqah(s['halaqah'])?['nama'] ?? 'tanpa halaqah'}', kanan: kanan, ketuk: ketuk ?? () => buka<void>(context, LayarSantri(sid: '${s['id']}'))),
          ...isi,
        ]),
      );

  Widget _juz(Dok s, ({int juz, String? tgl, int hari}) x) {
    final (dasar, teks, _) = warnaNada(x.tgl == null ? 'muted' : x.hari >= 45 ? 'red' : 'gold');
    return Material(
      color: dasar,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: _guruDari(s) != a.id ? null : () => buka(context, InputSetor(jenis: 'murojaah', idGuru: a.id, namaGuru: a.nama, sid: '${s['id']}', juz: x.juz)),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Juz ${x.juz}', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: teks)),
            Text(x.tgl == null ? 'belum tercatat' : lamaTeks(x.hari), style: TextStyle(fontSize: 12, color: teks)),
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pantau Hafalan',
        bantuan: 'pantauHafalan',
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'target', 'rencana', 'absenHalaqah', 'absenKelas', 'izin'],
        sub: () => semua ? (pil == 'all' ? 'Semua halaqah' : 'Pondok $pil') : '${L.halaqah(hid)?['nama'] ?? ''}',
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('tertinggal', 'Tertinggal'), ('ulang', 'Perlu diulang'), ('rencana', 'Rencana')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        kunciIsi: const Key('pantau-isi'),
        isi: (context) {
          final mp = L.mudirPondok(a.peran, a.mudirPondok);
          final list = [
            for (final s in semua ? L.daftarSantri : (hid == null ? const <Dok>[] : L.santriHalaqahId(hid)))
              if (!L.iqra(s) && (!semua || ((mp == null || mp.contains(pondokSantri(s))) && (pil == 'all' || pil == pondokSantri(s))))) s
          ];
          return [
            if (semua && mp?.length != 1) Padding(padding: const EdgeInsets.only(bottom: 12), child: DeretPilih<String>(isi: const [('all', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: pil, pilih: (v) => setState(() => pil = v))),
            if (list.isEmpty) const Keadaan('Belum ada santri tahfidz di halaqah ini.') else ...switch (tab) { 'tertinggal' => _tertinggal(list), 'ulang' => _ulang(list), _ => _rencana(list) },
          ];
        },
      );

  List<Widget> _tertinggal(List<Dok> list) {
    final l = [for (final s in list) if (tertinggal(s) case final x?) x]..sort((x, y) => y.skor.compareTo(x.skor));
    return [
      Catatan(l.isEmpty ? 'Tidak ada santri yang tertinggal dalam 4 pekan terakhir.' : '${l.length} dari ${list.length} santri perlu didampingi, dinilai dari 4 pekan terakhir.'),
      if (l.isNotEmpty)
        Kartu(anak: [
          for (final x in l)
            _baris(x.s, Pil(x.turun && !x.kurang ? 'Menurun' : '${x.pct}% target', nada: x.pct < 30 ? 'red' : 'gold'), [
              Text('Ziyadah ${fmtBaris(x.dapat)} dari target ${fmtBaris(x.target)} (${x.hari} hari aktif)', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
              if (x.sebab.isEmpty) const Text('Sebab belum terlihat dari catatan. Tanyakan langsung kepada santri.', style: TextStyle(fontSize: 13, color: Warna.redup)),
              for (final t in x.sebab) Text('•  $t', style: const TextStyle(fontSize: 13, height: 1.5)),
            ]),
        ]),
    ];
  }

  List<Widget> _ulang(List<Dok> list) {
    final l = [for (final s in list) (s, [for (final j in L.murojaahJuz(s)) if (j.hari >= batas) j])].where((x) => x.$2.isNotEmpty).toList()
      ..sort((x, y) => x.$2.length != y.$2.length ? y.$2.length - x.$2.length : '${x.$1['nama']}'.compareTo('${y.$1['nama']}'));
    final nama = const {14: '2 pekan', 30: '1 bulan', 60: '2 bulan'}[batas];
    return [
      DeretPilih<int>(isi: const [(14, '2 pekan'), (30, '1 bulan'), (60, '2 bulan')], nilai: batas, pilih: (v) => setState(() => batas = v)),
      const SizedBox(height: 10),
      Catatan(l.isEmpty ? 'Semua juz yang sudah hafal terulang dalam rentang ini.' : '${l.length} santri punya juz yang sudah lebih dari $nama tidak diulang.'),
      if (l.isNotEmpty)
        Kartu(anak: [
          for (final (s, j) in l)
            _baris(s, Pil('${j.length} juz', nada: 'gold'), [
              Wrap(spacing: 8, runSpacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [for (final x in j.take(6)) _juz(s, x), if (j.length > 6) Text('+${j.length - 6} juz lain', style: const TextStyle(fontSize: 13, color: Warna.redup))]),
            ]),
        ]),
      const Catatan("Dihitung dari murojaah, manzil, dan tasmi' yang tercatat di aplikasi. \"Belum tercatat\" berarti juz itu dihafal sebelum aplikasi dipakai atau belum pernah diulang."),
    ];
  }

  List<Widget> _rencana(List<Dok> list) {
    final l = [for (final s in list) if (rencanaSantri(s) case final r?) (s, r)]..sort((x, y) => x.$2.bagian.compareTo(y.$2.bagian));
    final wk = L.weekStart(L.today());
    if (l.isEmpty) return const [Catatan('Pekan ini libur, tidak ada rencana setoran.')];
    return [
      Catatan('Pekan ${L.fmtShort(wk)} – ${L.fmtShort(L.addDays(wk, 5))}: ${l.where((x) => x.$2.bagian >= 1).length} dari ${l.length} santri sudah mencapai rencana ziyadah. Rencana diusulkan otomatis dari sisa target semester${semua ? '' : ', ketuk nama untuk mengubahnya'}.'),
      Kartu(anak: [
        for (final (s, r) in l)
          _baris(s, Pil('${(r.bagian * 100).round()}%', nada: r.bagian >= 1 ? 'green' : 'muted'), [IsiRencana(r)], ketuk: _boleh(s) ? () => buka(context, LayarRencana(santri: santriHafalan(s), rencana: r)) : null),
      ]),
    ];
  }
}
