// Silabus per mapel dan kelas: daftar, ubah, persetujuan, dan progres dari jurnal (src/silabus.js).
import 'package:flutter/material.dart';

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'jejak.dart';
import 'silabus.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

const kolSilabus = ['santriEdit', 'staffEdit', 'kalender', 'jadwal', 'silabus', 'absenKelas'];

class KartuProgres extends StatelessWidget {
  const KartuProgres({super.key, required this.mapel, required this.kelas, this.judul, this.ketuk});
  final String mapel, kelas;
  final String? judul;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) {
    final p = progresSilabus(mapel, kelas), (t, nada) = p.nada;
    return InkWell(
      onTap: ketuk,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 2),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Wrap(spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Text(judul ?? 'Kelas $kelas', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            Pil(t, nada: nada),
          ]),
          const SizedBox(height: 6),
          if (p.total > 0) ...[
            Batang(p.pct!, nada: nada, tanda: p.rencanaPct),
            const SizedBox(height: 4),
            Text('${p.selesai}/${p.total} materi tuntas${p.sebagian > 0 ? ' · ${p.sebagian} sebagian' : ''} · rencana ${p.rencana} (pekan ${p.pekan}/${p.totalPekan})', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
          ] else
            Text(p.ada ? 'Belum ada materi di silabus.' : 'Silabus semester ini belum dibuat.', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
        ]),
      ),
    );
  }
}

class LayarSilabus extends StatefulWidget {
  const LayarSilabus({super.key, this.mapel});
  final String? mapel; // null = semua mapel yang diampu atau dipantau

  @override
  State<LayarSilabus> createState() => _LayarSilabusState();
}

class _LayarSilabusState extends State<LayarSilabus> {
  String saring = 'semua';

  @override
  Widget build(BuildContext context) {
    final lp = lingkupPondok();
    List<(Pasangan, ProgresSilabus)> info() => [
          for (final p in pasangan())
            if ((widget.mapel == null || p.mapel == widget.mapel) && (mengampu(p.mapel, p.kelas) || lp.contains(pondokKelas(p.kelas)))) (p, progresSilabus(p.mapel, p.kelas))
        ];
    bool tunggu((Pasangan, ProgresSilabus) x) => x.$2.total > 0 && x.$2.status != 'disetujui';
    bool belum((Pasangan, ProgresSilabus) x) => x.$2.total == 0;
    String n(int j) => j > 0 ? ' ($j)' : '';
    return LayarData(
      judul: 'Silabus',
      bantuan: 'silabus',
      kol: kolSilabus,
      sub: () => '${widget.mapel == null ? '' : '${mapelBawaan[widget.mapel]} · '}Semester ${L.labelSemester()}',
      bawah: () => lp.isEmpty
          ? null
          : DeretPilih(diKepala: true, nilai: saring, pilih: (v) => setState(() => saring = v), isi: [('semua', 'Semua'), ('tunggu', 'Perlu disetujui${n(info().where(tunggu).length)}'), ('belum', 'Belum dibuat${n(info().where(belum).length)}')]),
      isi: (context) {
        final tampil = info().where((x) => saring == 'tunggu' ? tunggu(x) : saring == 'belum' ? belum(x) : true).toList();
        return [
          const Catatan('Silabus = daftar materi satu semester. Jurnal mengajar memilih materi dari sini, sehingga kemajuan tiap kelas terlihat otomatis.'),
          if (tampil.isEmpty)
            Keadaan(saring == 'semua' ? 'Belum ada mapel yang Anda ampu atau pantau.' : saring == 'tunggu' ? 'Tidak ada silabus yang menunggu persetujuan.' : 'Semua kelas sudah punya silabus.')
          else
            Kartu(anak: [
              for (final (i, (p, _)) in tampil.indexed) ...[
                if (i > 0) const Divider(height: 1, color: Warna.garisTipis),
                KartuProgres(
                  key: Key('silabus-${p.mapel}-${p.kelas}'),
                  mapel: p.mapel,
                  kelas: p.kelas,
                  judul: '${mapelBawaan[p.mapel]} · Kelas ${p.kelas}${mengampu(p.mapel, p.kelas) || guruPasangan(p.mapel, p.kelas, p.guru) == null ? '' : ' (${guruPasangan(p.mapel, p.kelas, p.guru)!['pendek'] ?? ''})'}',
                  ketuk: () => buka(context, LayarSilabusEdit(mapel: p.mapel, kelas: p.kelas)),
                ),
              ],
            ]),
        ];
      },
    );
  }
}

class LayarSilabusEdit extends StatefulWidget {
  const LayarSilabusEdit({super.key, required this.mapel, required this.kelas});
  final String mapel, kelas;

  @override
  State<LayarSilabusEdit> createState() => _LayarSilabusEditState();
}

class _LayarSilabusEditState extends State<LayarSilabusEdit> {
  List<Dok>? lokal; // salinan yang sedang diubah; null = mengikuti data server
  String get mapel => widget.mapel;
  String get kelas => widget.kelas;
  Dok? get ex => silabusDari(mapel, kelas);
  List<Dok> get bt => lokal ?? butirDari(ex);
  bool get berubah => lokal != null && !samaIsi(lokal, butirDari(ex));

  Future<void> _simpan([String? statusBaru]) async {
    if (bt.isEmpty) return pesan(context, 'Tambahkan minimal satu materi');
    final cur = ex, saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch;
    var status = statusBaru ?? '${cur?['status'] ?? 'draf'}';
    Object? acc = cur?['setuju'];
    if (statusBaru == null && status == 'disetujui' && !samaIsi(bt, butirDari(cur)) && !bolehSetujui(kelas)) {
      status = 'draf'; // diubah guru setelah disetujui: perlu disetujui lagi
      acc = null;
    }
    if (statusBaru == 'disetujui') acc = {'oleh': saya, 'ts': kini};
    if (statusBaru == 'draf') acc = null;
    final kata = statusBaru == 'disetujui'
        ? 'Silabus disetujui'
        : statusBaru == 'draf'
            ? 'Persetujuan dibatalkan. Silabus kembali menjadi draf.'
            : cur?['status'] == 'disetujui' && status == 'draf'
                ? 'Silabus tersimpan. Perlu disetujui lagi oleh Wadir Kurikulum.'
                : 'Silabus tersimpan';
    final ok = await simpan(
        context,
        () => Simpan.tulis('silabus', silabusId(mapel, kelas), {
              'mapel': mapel, 'kelas': kelas, 'tp': tpKode, 'smt': smtKode(), 'butir': bt, 'status': status, 'oleh': saya, 'ts': kini,
              'dibuat': cur?['dibuat'] ?? cur?['oleh'] ?? saya,
              if (acc != null) 'setuju': acc,
            }),
        kata);
    if (ok && mounted) setState(() => lokal = null);
  }

  void _butir([Dok? lama]) {
    final baru = lama == null;
    final x = <String, dynamic>{...?lama, if (baru) ...{'id': idBaru('b'), 'bab': bt.isEmpty ? '' : '${bt.last['bab'] ?? ''}', 'materi': '', 'tujuan': '', 'jp': 1, 'pekan': ''}};
    final pk = pekanSemester(), i = bt.indexWhere((b) => b['id'] == x['id']);
    void geser(BuildContext c, int d) {
      final l = [...bt];
      l.insert(i + d, l.removeAt(i));
      setState(() => lokal = l);
      Navigator.pop(c);
    }

    lembar<void>(context, baru ? 'Tambah materi' : 'Ubah materi', (c, set) => [
          IsianTeks(label: 'Bab / tema', petunjuk: 'Boleh kosong', contoh: 'Misal: Bab 2 Thaharah', nilai: '${x['bab'] ?? ''}', ubah: (v) => x['bab'] = v),
          IsianTeks(key: const Key('butir-materi'), label: 'Materi', contoh: 'Misal: Tata cara wudhu', nilai: '${x['materi'] ?? ''}', ubah: (v) => set(() => x['materi'] = v)),
          IsianTeks(label: 'Tujuan pembelajaran', petunjuk: 'Boleh kosong', baris: 2, contoh: 'Misal: santri mampu mempraktikkan wudhu dengan benar', nilai: '${x['tujuan'] ?? ''}', ubah: (v) => x['tujuan'] = v),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: IsianTeks(label: 'Jumlah pertemuan (JP)', angka: true, nilai: '${x['jp'] ?? 1}', ubah: (v) => x['jp'] = v)),
            const SizedBox(width: 12),
            Expanded(child: IsianTeks(label: 'Rencana pekan ke', angka: true, contoh: 'otomatis', petunjuk: '1–${pk.total} · sekarang ${pk.kini}', nilai: '${x['pekan'] ?? ''}', ubah: (v) => x['pekan'] = v)),
          ]),
          if (!baru)
            Row(children: [
              Expanded(child: TextButton.icon(onPressed: i > 0 ? () => geser(c, -1) : null, icon: const Icon(Icons.arrow_upward, size: 18), label: const Text('Naik'))),
              Expanded(child: TextButton.icon(onPressed: i < bt.length - 1 ? () => geser(c, 1) : null, icon: const Icon(Icons.arrow_downward, size: 18), label: const Text('Turun'))),
            ]),
          const SizedBox(height: 6),
          TombolUtama(
            key: const Key('butir-simpan'),
            teks: baru ? 'Tambah' : 'Simpan',
            ketuk: '${x['materi']}'.trim().isEmpty
                ? null
                : () async {
                    final p = int.tryParse('${x['pekan']}') ?? 0;
                    final b = {...x, 'materi': '${x['materi']}'.trim(), 'bab': '${x['bab'] ?? ''}'.trim(), 'tujuan': '${x['tujuan'] ?? ''}'.trim(), 'jp': (int.tryParse('${x['jp']}') ?? 1).clamp(1, 20), 'pekan': p > 0 ? p : ''};
                    setState(() => lokal = baru ? [...bt, b] : [for (final y in bt) y['id'] == b['id'] ? b : y]);
                    Navigator.pop(c);
                  },
          ),
          if (!baru) ...[
            const SizedBox(height: 8),
            TombolUtama(
              teks: 'Hapus materi',
              ikon: Icons.delete_outline,
              garis: true,
              merah: true,
              ketuk: () async {
                setState(() => lokal = [for (final y in bt) if (y['id'] != x['id']) y]);
                Navigator.pop(c);
              },
            ),
          ],
          const SizedBox(height: 8),
          const Catatan('Perubahan tersimpan setelah menekan Simpan silabus.'),
        ]);
  }

  void _tempel() {
    var teks = '', cara = bt.isEmpty ? 'ganti' : 'tambah';
    lembar<void>(context, 'Tempel daftar materi', (c, set) {
      final h = uraiTempel(teks);
      return [
        const Catatan('Satu baris = satu materi. Bisa juga Bab | Materi | Tujuan | JP | Pekan, atau salin langsung kolom dari Excel.'),
        IsianTeks(key: const Key('tempel'), label: 'Daftar materi', baris: 7, contoh: 'Bab 1 Thaharah | Macam-macam air | Santri mengenal air suci | 1\nTayammum', nilai: teks, ubah: (v) => set(() => teks = v)),
        if (bt.isNotEmpty) DeretPilih(isi: const [('tambah', 'Tambahkan di bawah'), ('ganti', 'Ganti semua')], nilai: cara, pilih: (v) => set(() => cara = v)),
        for (final b in h.take(5)) BarisDaftar(judul: '${b['materi']}', ket: ['${b['bab']}', '${b['jp']} JP', if (ada(b['pekan'])) 'pekan ${b['pekan']}'].where((x) => x.isNotEmpty).join(' · ')),
        if (h.length > 5) Catatan('… dan ${h.length - 5} materi lagi'),
        const SizedBox(height: 8),
        TombolUtama(
          key: const Key('tempel-masuk'),
          teks: h.isEmpty ? 'Masukkan' : 'Masukkan ${h.length} materi',
          ketuk: h.isEmpty
              ? null
              : () async {
                  setState(() => lokal = cara == 'ganti' ? h : [...bt, ...h]);
                  Navigator.pop(c);
                  pesan(context, '${h.length} materi dimasukkan. Periksa lalu Simpan silabus.');
                },
        ),
      ];
    });
  }

  void _aturPekan(int perPekan) {
    var jp = 0;
    final total = pekanSemester().total;
    setState(() => lokal = [
          for (final b in bt)
            () {
              final p = (jp ~/ perPekan + 1).clamp(1, total);
              jp += (angka(b['jp']) ?? 1).toInt();
              return {...b, 'pekan': p};
            }()
        ]);
    pesan(context, 'Pekan diatur dari jumlah pertemuan ($perPekan× sepekan). Periksa lalu Simpan.');
  }

  String _tgl(Object? ts) => L.fmtTgl(L.tglWib(ts), false);

  @override
  Widget build(BuildContext context) => PopScope(
        canPop: !berubah,
        onPopInvokedWithResult: (sudah, _) async {
          if (!sudah && await yakin(context, 'Buang perubahan?', 'Perubahan silabus belum disimpan.', 'Buang') && context.mounted) {
            setState(() => lokal = null);
            Navigator.of(context).pop();
          }
        },
        child: LayarData(
          judul: 'Silabus ${mapelBawaan[mapel] ?? mapel} · $kelas',
          bantuan: 'silabusEdit',
          kol: kolSilabus,
          kunciIsi: const Key('silabus-isi'),
          sub: () => 'Semester ${L.labelSemester()}${guruPasangan(mapel, kelas) == null ? '' : ' · ${guruPasangan(mapel, kelas)!['pendek'] ?? ''}'}',
          aksi: () => !bolehUbahSilabus(mapel, kelas) ? null : TombolUtama(key: const Key('silabus-simpan'), teks: berubah || ex == null ? 'Simpan silabus' : 'Tersimpan', ketuk: berubah ? _simpan : null),
          isi: _isi,
        ),
      );

  List<Widget> _isi(BuildContext context) {
    final boleh = bolehUbahSilabus(mapel, kelas), setuju = bolehSetujui(kelas), p = progresSilabus(mapel, kelas), pk = pekanSemester(), e = ex, l = bt;
    final perPekan = L.jadwalSemua.where((j) => j['mapel'] == mapel && j['kelas'] == kelas).length.clamp(1, 20);
    final (nt, nada) = p.nada;
    final acc = e?['setuju'] as Map?;
    return [
      Kartu(anak: [
        Wrap(spacing: 8, runSpacing: 6, children: [
          if (e == null) const Pil('Belum dibuat', nada: 'muted') else Pil(e['status'] == 'disetujui' ? 'Disetujui' : 'Draf', nada: e['status'] == 'disetujui' ? 'green' : 'gold'),
          if (e != null && p.total > 0) Pil(nt, nada: nada),
        ]),
        const SizedBox(height: 8),
        Text(
          e != null
              ? 'Terakhir diubah ${L.pendek(e['oleh'])} · ${_tgl(e['ts'])}${acc != null ? '\nDisetujui ${L.pendek(acc['oleh'])} · ${_tgl(acc['ts'])}' : ''}'
              : (boleh ? 'Isi daftar materi semester ini: ketuk Materi atau tempel dari dokumen.' : 'Guru pengampu belum membuat silabus semester ini.'),
          style: const TextStyle(fontSize: 13, color: Warna.redup, height: 1.4),
        ),
        if (p.total > 0) ...[
          const SizedBox(height: 12),
          DeretAngka([
            ('Tuntas', '${p.selesai}/${p.total}', '${p.pct}%', null),
            ('Rencana s.d. pekan ini', '${p.rencana}', 'pekan ${p.pekan}/${p.totalPekan}', null),
            ('Tertinggal', '${p.tertinggal}', null, p.tertinggal > 0 ? 'red' : null),
          ]),
        ],
        if (setuju && e != null && !berubah) ...[
          const SizedBox(height: 12),
          if (e['status'] == 'disetujui')
            TombolUtama(key: const Key('silabus-batal'), teks: 'Batalkan persetujuan', ikon: Icons.undo, garis: true, ketuk: () => _simpan('draf'))
          else
            TombolUtama(key: const Key('silabus-setuju'), teks: 'Setujui silabus', ketuk: l.isEmpty ? null : () => _simpan('disetujui')),
        ],
      ]),
      if (boleh)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Wrap(spacing: 8, runSpacing: 8, children: [
            FilledButton.tonalIcon(key: const Key('tambah-materi'), onPressed: _butir, icon: const Icon(Icons.add, size: 19), label: const Text('Materi')),
            FilledButton.tonalIcon(key: const Key('tempel-daftar'), onPressed: _tempel, icon: const Icon(Icons.content_paste, size: 18), label: const Text('Tempel daftar')),
            if (l.isNotEmpty) FilledButton.tonalIcon(onPressed: () => _aturPekan(perPekan), icon: const Icon(Icons.calendar_month_outlined, size: 18), label: const Text('Atur pekan')),
          ]),
        ),
      if (l.isEmpty)
        Keadaan(boleh ? 'Belum ada materi. Ketuk Materi atau Tempel daftar.' : 'Belum ada materi.')
      else
        Kartu(judul: '${l.length} materi · ${l.fold<int>(0, (a, b) => a + (angka(b['jp']) ?? 1).toInt())} pertemuan', kanan: Text('$perPekan× sepekan', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
          for (final (i, b) in l.indexed) _baris(b, i, l.length, p, pk.kini, pk.total, boleh),
        ]),
      if (boleh) const Catatan('Hijau = sudah tuntas menurut jurnal. Kuning = baru sebagian. Merah = sudah lewat rencana pekannya tetapi belum tuntas.'),
    ];
  }

  Widget _baris(Dok b, int i, int n, ProgresSilabus p, int kini, int total, bool boleh) {
    final id = '${b['id']}', tuntas = p.tuntas.contains(id), sebagian = !tuntas && p.pernah.contains(id), rp = rencanaButir(b, i, n, total);
    final nada = tuntas ? 'green' : sebagian ? 'gold' : rp <= kini ? 'red' : 'muted', (dasar, teks, _) = warnaNada(nada);
    return InkWell(
      key: Key('materi-$i'),
      onTap: boleh ? () => _butir(b) : null,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(border: i == 0 ? null : const Border(top: BorderSide(color: Warna.garisTipis))),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(width: 28, height: 28, alignment: Alignment.center, decoration: BoxDecoration(color: dasar, shape: BoxShape.circle), child: tuntas ? Icon(Icons.check, size: 17, color: teks) : Text('${i + 1}', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: teks))),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (ada(b['bab'])) Text('${b['bab']}', style: const TextStyle(fontSize: 12, color: Warna.redup)),
              Text('${b['materi']}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
              if (ada(b['tujuan'])) Text('${b['tujuan']}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
          ),
          const SizedBox(width: 8),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text('${b['jp'] ?? 1} JP', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
            Text(ada(b['pekan']) ? 'Pekan ${b['pekan']}' : '± pekan $rp', style: const TextStyle(fontSize: 12, color: Warna.redup)),
          ]),
        ]),
      ),
    );
  }
}
