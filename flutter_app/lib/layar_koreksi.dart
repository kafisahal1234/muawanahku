// Riwayat setoran, lembar "Koreksi data" (ubah atau hapus), dan "Ubah rencana pekan", mengikuti web.

import 'data.dart';
import 'gaya.dart';
import 'koreksi.dart';
import 'layar_setoran.dart';
import 'absen.dart';
import 'material.dart';
import 'rencana.dart';
import 'tema.dart';

const _jenis = {'ziyadah': 'Ziyadah', 'murojaah': 'Murojaah', 'manzil': 'Manzil', 'tasmi': 'Tasmi\''};

Future<bool> tanyaYa(BuildContext context, String judul, String isi, String ya) async =>
    await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(judul),
        content: Text(isi),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Batal')),
          FilledButton(key: const Key('ya'), onPressed: () => Navigator.pop(c, true), child: Text(ya)),
        ],
      ),
    ) ==
    true;

class RiwayatSetoran extends StatelessWidget {
  const RiwayatSetoran({super.key, required this.judul, required this.kosong, required this.baris});
  final String judul, kosong;
  final List<(String, String, Dok, VoidCallback)> baris; // judul baris, keterangan, setoran, ketuk

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(6, 6, 6, 8),
          child: Text(judul.toUpperCase(), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, letterSpacing: .3, color: Wt(0xFF5B6F64))),
        ),
        Kartu(anak: [
          if (baris.isEmpty) Center(child: Padding(padding: const EdgeInsets.all(14), child: Text(kosong, style: const TextStyle(color: redup)))),
          for (final (j, k, r, ketuk) in baris)
            InkWell(
              key: Key('riwayat-${r['id']}'),
              onTap: ketuk,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(j, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                      Text(k, style: const TextStyle(fontSize: 12.5, color: redup)),
                    ]),
                  ),
                  r['lulus'] == true ? Pil('Lulus · ${r['nilai']}') : Pil('Ulang · ${r['nilai']}', nada: 'red'),
                ]),
              ),
            ),
        ]),
      ]);
}

/// Lembar "Koreksi data" untuk satu setoran.
Future<void> bukaKoreksi(BuildContext context, SantriHafalan s, Dok r, {required String idGuru, required String namaGuru}) async {
  final jenis = '${r['jenis']}';
  final judul = '${_jenis[jenis] ?? jenis} · ${s.santri.nama}';
  final det = '${jenis == 'ziyadah' ? '${r['baris']} baris' : jenis == 'murojaah' ? 'Juz ${r['juz']} hal. ${r['halDari']}–${r['halSampai']}' : 'Juz ${r['juz']}'} · nilai ${r['nilai']}${r['lulus'] == true ? '' : ' · ulang'}';
  final boleh = Data.bolehUbah(r);
  final urut = setoranTerakhir(r, s.setoran);
  final ts = (r['ts'] as num?)?.toInt();
  String waktu() {
    if (ts == null) return '—';
    final w = DateTime.fromMillisecondsSinceEpoch(ts, isUtc: true).add(const Duration(hours: 7));
    return '${tglRingkas(w)} ${w.hour.toString().padLeft(2, '0')}.${w.minute.toString().padLeft(2, '0')}';
  }

  Widget kv(String a, String b) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(children: [Text(a, style: const TextStyle(color: redup)), const SizedBox(width: 12), Expanded(child: Text(b, textAlign: TextAlign.right, style: const TextStyle(fontWeight: FontWeight.w700)))]),
      );
  final aksi = await showModalBottomSheet<String>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (c) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Koreksi data', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 10),
          Text(judul, style: const TextStyle(fontWeight: FontWeight.w700)),
          Text(det, style: const TextStyle(color: redup)),
          const SizedBox(height: 8),
          kv('Dicatat oleh', r['guru'] == idGuru ? namaGuru : 'Ustadz lain'),
          kv('Waktu input', waktu()),
          const SizedBox(height: 10),
          if (!boleh)
            const Text('Hanya yang mencatat, Wadir, Admin, atau Mudir yang bisa mengoreksi data ini.')
          else if (!urut)
            const Text('Yang bisa dikoreksi hanya setoran ziyadah/tasmi\' terakhir santri ini, supaya urutan hafalan tidak rusak. Koreksi setoran sesudahnya lebih dulu.')
          else ...[
            Row(children: [
              if (jenis != 'manzil' && jenis != 'lewatiTasmi') ...[
                Expanded(child: FilledButton.tonalIcon(key: const Key('koreksi-ubah'), onPressed: () => Navigator.pop(c, 'ubah'), icon: const Icon(Icons.edit_outlined), label: const Text('Ubah'))),
                const SizedBox(width: 10),
              ],
              Expanded(child: OutlinedButton.icon(key: const Key('koreksi-hapus'), onPressed: () => Navigator.pop(c, 'hapus'), icon: const Icon(Icons.delete_outline), label: const Text('Hapus'))),
            ]),
            const SizedBox(height: 8),
            const Text('Semua koreksi tercatat di riwayat perubahan.', style: TextStyle(fontSize: 12.5, color: redup)),
          ],
        ]),
      ),
    ),
  );
  if (aksi == null || !context.mounted) return;
  if (aksi == 'ubah') {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => InputSetor(jenis: jenis, idGuru: idGuru, namaGuru: namaGuru, sid: s.santri.id, edit: r)));
    return;
  }
  final efek = jenis == 'ziyadah'
      ? 'Posisi hafalan santri kembali ke sebelum setoran ini.'
      : jenis == 'tasmi' && r['lulus'] == true
          ? 'Juz kembali belum lulus tasmi\', santri kembali ke juz tersebut.'
          : '';
  if (!await tanyaYa(context, 'Hapus data ini?', '$judul ($det) akan dihapus. $efek', 'Hapus') || !context.mounted) return;
  final tampil = ScaffoldMessenger.of(context);
  var hasil = 'Data dihapus. Tercatat di riwayat perubahan.';
  try {
    if (!await Data.koreksiSetoran(s, r, null, '$judul · $det')) hasil = 'Data ini sudah berubah atau ada setoran yang lebih baru. Tidak dihapus.';
  } catch (e) {
    debugPrint('$e');
    hasil = 'Belum terhapus. Periksa internet lalu coba lagi.';
  }
  tampil.showSnackBar(SnackBar(content: Text(hasil), behavior: SnackBarBehavior.floating));
}

/// "Rencana pekan ini": ustadz mengubah jumlah baris dan juz yang diulang.
class LayarRencana extends StatefulWidget {
  const LayarRencana({super.key, required this.santri, required this.rencana});
  final SantriHafalan santri;
  final Rencana rencana;

  @override
  State<LayarRencana> createState() => _LayarRencanaState();
}

class _LayarRencanaState extends State<LayarRencana> {
  late int baris = widget.rencana.baris;
  late final juz = [...widget.rencana.murojaah];
  bool menyimpan = false;

  Future<void> _kirim(Future<void> Function() tugas, String pesan) async {
    setState(() => menyimpan = true);
    final tampil = ScaffoldMessenger.of(context);
    try {
      await tugas();
      tampil.showSnackBar(SnackBar(content: Text(pesan), behavior: SnackBarBehavior.floating));
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      debugPrint('$e');
      tampil.showSnackBar(const SnackBar(content: Text('Belum tersimpan. Periksa internet lalu coba lagi.'), behavior: SnackBarBehavior.floating));
      if (mounted) setState(() => menyimpan = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.rencana, sid = widget.santri.santri.id;
    return Scaffold(
      body: Column(children: [
        Kepala(bantuan: 'rencanaIsi', judul: 'Rencana pekan ini', sub: widget.santri.santri.nama),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(12, 14, 12, 12), children: [
            Kartu(judul: 'Ziyadah pekan ini', anak: [
              const Text('Jumlah baris (15 baris = 1 halaman)', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Penghitung(nilai: baris, min: 0, maks: 600, ganti: (v) => setState(() => baris = v)),
              const SizedBox(height: 6),
              Text('${fmtBaris(baris)}. Usulan otomatis ${fmtBaris(r.usulan)}.', style: const TextStyle(fontSize: 13, color: redup)),
            ]),
            if (r.pilihan.isNotEmpty)
              Kartu(judul: 'Juz yang diulang', anak: [
                const Text('Diurutkan dari yang paling lama tidak diulang.', style: TextStyle(fontSize: 13, color: redup)),
                const SizedBox(height: 8),
                Wrap(spacing: 8, runSpacing: 8, children: [
                  for (final (j, hari) in r.pilihan)
                    FilterChip(
                      label: Text('Juz $j · ${hari == null ? 'belum tercatat' : '$hari hari lalu'}'),
                      selected: juz.contains(j),
                      onSelected: (v) => setState(() => v ? juz.add(j) : juz.remove(j)),
                    ),
                ]),
              ]),
            FilledButton(key: const Key('simpan-rencana'), onPressed: menyimpan ? null : () => _kirim(() => Data.simpanRencana(sid, r.pekan, baris, juz), 'Rencana pekan tersimpan'), child: const Text('Simpan rencana')),
            if (r.diatur) TextButton(onPressed: menyimpan ? null : () => _kirim(() => Data.pakaiUsulan(sid, r.pekan), 'Memakai usulan otomatis'), child: const Text('Pakai usulan otomatis')),
          ]),
        ),
      ]),
    );
  }
}
