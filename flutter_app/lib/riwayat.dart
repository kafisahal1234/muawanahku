// Riwayat & koreksi tiap menu: daftar yang sudah diinput, ubah, hapus, dan jejak perubahannya (src/s_koreksi.js, src/jejak.js).

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'baris_absen.dart';
import 'beranda.dart' show pondokSantri;
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'koreksi.dart';
import 'layar_izin_guru.dart';
import 'layar_koreksi.dart' show tanyaYa;
import 'layar_mutabaah.dart';
import 'layar_nilai.dart';
import 'layar_setoran.dart';
import 'layar_tahsin.dart';
import 'material.dart';
import 'tema.dart';

typedef Entri = ({String judul, String det, IconData ikon});
const _setor = {'ziyadah': 'Ziyadah', 'murojaah': 'Murojaah', 'manzil': 'Manzil', 'tasmi': "Tasmi'", 'lewatiTasmi': "Lewati tasmi'"};
const kolInduk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender'];

String _nama(Object? sid) => '${L.santri(sid)?['nama'] ?? 'santri'}';
String _mapel(Object? m) => mapelBawaan[m] ?? '$m';

/// Judul dan keterangan satu data (entriRiwayat di web).
Entri entriRiwayat(String col, Dok r) {
  final n = _nama(r['santri']), tgl = r['tanggal'] == null ? '' : L.fmtTgl('${r['tanggal']}');
  switch (col) {
    case 'setoran':
      final d = switch (r['jenis']) { 'ziyadah' => '${r['baris']} baris · nilai ${r['nilai']}', 'murojaah' => 'Juz ${r['juz']} hal. ${r['halDari']}–${r['halSampai']} · nilai ${r['nilai']}', 'lewatiTasmi' => 'Juz ${r['juz']}', _ => 'Juz ${r['juz']} · nilai ${r['nilai']}' };
      return (judul: '${_setor[r['jenis']] ?? r['jenis']} · $n', det: d + (r['lulus'] == true || r['jenis'] == 'lewatiTasmi' ? '' : ' · ulang'), ikon: Icons.menu_book_outlined);
    case 'tahsin':
      if (r['jenis'] == 'ujian') return (judul: "Ujian Iqro' ${r['jilid']} · $n", det: '${r['lulus'] == true ? 'Lulus' : 'Belum lulus'}${r['skor'] != null ? ' · nilai ${r['skor']}' : ''}${ada(r['penguji']) ? ' · penguji ${L.pendek(r['penguji'])}' : ''} · $tgl', ikon: Icons.workspace_premium_outlined);
      if (r['jenis'] == 'ajukan') return (judul: "Pengajuan ujian Iqro' ${r['jilid']} · $n", det: 'Menunggu ujian Wadir Tahfidz · $tgl', ikon: Icons.send_outlined);
      return (judul: 'Tahsin · $n', det: "${r['tingkat'] == 'quran' ? (ada(r['posisi']) ? r['posisi'] : "Al-Qur'an") : "Iqro' ${r['jilid']} hal. ${r['dari']}–${r['sampai']}"} · ${nilaiTahsin[r['nilai']] ?? ''} · $tgl", ikon: Icons.auto_stories_outlined);
    case 'absenHalaqah':
      return (judul: 'Absen halaqah ${r['sesi']}', det: '${L.halaqah(r['halaqah'])?['nama'] ?? 'Halaqah'} · $tgl', ikon: Icons.fact_check_outlined);
    case 'mutabaah':
      return (judul: "Mutaba'ah · $n", det: tgl, ikon: Icons.fact_check_outlined);
    case 'absenKelas':
      return (judul: 'Absen kelas ${r['kelas']} · ${_mapel(r['mapel'])}', det: '$tgl · ${ada(r['materi']) ? 'Jurnal: ${r['materi']}' : 'Jurnal belum diisi'}', ikon: Icons.groups_outlined);
    case 'nilaiMapel':
      return (judul: 'Nilai ${_mapel(r['mapel'])} · ${r['kelas']}', det: 'Nilai projek, UTS, UAS & aspek', ikon: Icons.edit_note);
    case 'izin':
      return (judul: 'Surat izin · $n', det: '${r['jenis'] ?? ''}', ikon: Icons.description_outlined);
    case 'bap':
      return (judul: 'BAP · $n', det: '${r['pelanggaranNama'] ?? ''}', ikon: Icons.assignment_outlined);
    case 'izinGuru':
      return (judul: 'Izin guru · ${r['jenis']}', det: tgl, ikon: Icons.work_outline);
    case 'prestasi':
      return (judul: 'Prestasi · $n', det: '${r['capaian']} · ${r['lomba']}', ikon: Icons.emoji_events_outlined);
    case 'cekSehat':
      return (judul: 'Cek kesehatan · $n', det: tgl, ikon: Icons.favorite_border);
    case 'pengumuman':
      return (judul: 'Pengumuman', det: '${r['judul'] ?? ''}', ikon: Icons.campaign_outlined);
    default:
      return (judul: col, det: '', ikon: Icons.assignment_outlined);
  }
}

/// Layar tambahan yang bisa mengubah data (diisi modul lain supaya tidak saling mengimpor).
final layarUbah = <String, Widget Function(Dok)>{};

/// Diisi layar_cetak.dart.
void Function(BuildContext, String santri, int? juz)? layarPiagam;

Widget? _ubah(String col, Dok r) {
  final id = '${r['id']}', a = Data.aktif!;
  switch (col) {
    case 'setoran':
      return const ['ziyadah', 'murojaah', 'tasmi'].contains(r['jenis']) ? InputSetor(jenis: '${r['jenis']}', idGuru: '${ada(r['guru']) ? r['guru'] : a.id}', namaGuru: L.pendek(ada(r['guru']) ? r['guru'] : a.id), sid: '${r['santri']}', edit: r) : null;
    case 'tahsin':
      return r['jenis'] == 'ajukan' ? null : LayarTahsinIsi(sid: '${r['santri']}', edit: id);
    case 'absenHalaqah' || 'absenKelas':
      return LayarUbahAbsen(col: col, id: id);
    case 'mutabaah':
      return r['pencatat'] == a.id || r['oleh'] == a.id || r['guru'] == a.id ? LayarMutabaah(tanggal: '${r['tanggal']}') : null;
    case 'nilaiMapel':
      return LayarNilaiMapel(mapel: '${r['mapel']}', kelas: '${r['kelas']}');
    case 'izinGuru':
      return LayarIzinGuru(ubah: r);
    default:
      return layarUbah[col]?.call(r);
  }
}

String _efek(String col, Dok r) => switch (col) {
      'setoran' => r['jenis'] == 'ziyadah' ? 'Posisi hafalan santri kembali ke sebelum setoran ini.' : r['jenis'] == 'tasmi' && r['lulus'] == true ? "Juz kembali belum lulus tasmi', santri kembali ke juz tersebut." : '',
      'absenHalaqah' || 'absenKelas' => 'Sesi ini kembali tercatat belum diabsen pada rekap.',
      'mutabaah' => 'Hari ini kembali tercatat belum diinput (nilai 0) pada rekap.',
      'bap' => 'Poin pelanggaran dan surat-surat dari BAP ini ikut hilang.',
      'izin' => 'Santri tidak lagi tercatat sedang izin.',
      _ => '',
    };

/// Lembar "Koreksi data": keterangan, Ubah, Hapus, dan riwayat perubahan data itu. true = data dihapus.
Future<bool> lembarKoreksi(BuildContext context, String col, Dok r) async {
  final e = entriRiwayat(col, r), boleh = Data.bolehUbah(r), pencatat = ada(r['guru']) ? r['guru'] : r['oleh'];
  final urut = col != 'setoran' || setoranTerakhir(r, L.setoranSantri(r['santri'])), layar = boleh && urut ? _ubah(col, r) : null;
  final ubahan = (r['diubah'] as Map?), jejak = boleh ? Data.jejakData(col, '${r['id']}') : null;
  final aksi = await lembar<String>(context, 'Koreksi data', (c, _) => [
        BarisDaftar(judul: e.judul, ket: e.det, ikon: e.ikon),
        BarisNilai('Dicatat oleh', pencatat == null ? '—' : L.pendek(pencatat)),
        BarisNilai('Waktu input', r['ts'] == null ? '—' : L.fmtDT(r['ts'])),
        if (ubahan != null) BarisNilai('Terakhir dikoreksi', '${L.pendek(ubahan['oleh'])} · ${L.fmtDT(ubahan['ts'])}'),
        const SizedBox(height: 8),
        if (!boleh)
          const Perhatian('Hanya yang mencatat, Wadir, Admin, atau Mudir yang bisa mengoreksi data ini.')
        else if (!urut)
          const Perhatian("Yang bisa dikoreksi hanya setoran ziyadah/tasmi' terakhir santri ini, supaya urutan hafalan tidak rusak. Koreksi setoran sesudahnya lebih dulu.")
        else ...[
          Row(children: [
            if (layar != null) ...[
              Expanded(child: FilledButton.tonalIcon(key: const Key('koreksi-ubah'), onPressed: () => Navigator.pop(c, 'ubah'), icon: const Icon(Icons.edit_outlined), label: const Text('Ubah'))),
              const SizedBox(width: 10),
            ],
            Expanded(child: OutlinedButton.icon(key: const Key('koreksi-hapus'), onPressed: () => Navigator.pop(c, 'hapus'), icon: const Icon(Icons.delete_outline), label: const Text('Hapus'))),
          ]),
          Padding(padding: const EdgeInsets.only(top: 8), child: Text('${layar != null ? 'Ubah membuka data ini untuk diperbaiki lalu disimpan ulang. ' : ''}Semua koreksi tercatat di riwayat perubahan.', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
        ],
        if (col == 'setoran' && r['jenis'] == 'tasmi' && r['lulus'] == true)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: OutlinedButton.icon(
              key: const Key('koreksi-piagam'),
              style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50)),
              onPressed: () => Navigator.pop(c, 'piagam'),
              icon: const Icon(Icons.workspace_premium_outlined),
              label: const Text('Cetak piagam'),
            ),
          ),
        if (jejak != null)
          FutureBuilder<List<Dok>>(
            future: jejak,
            builder: (c, s) => (s.data ?? const []).isEmpty
                ? const SizedBox.shrink()
                : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Padding(padding: EdgeInsets.only(top: 16, bottom: 4), child: Text('Riwayat data ini', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
                    for (final x in s.data!.take(5)) BarisDaftar(judul: '${namaPelaku(x['oleh'])} · ${L.fmtDT(x['ts'])}', ket: _ringkasBeda(x), ketuk: () => lembarJejak(c, x)),
                  ]),
          ),
      ]);
  if (aksi == null || !context.mounted) return false;
  if (aksi == 'piagam') {
    layarPiagam?.call(context, '${r['santri']}', angka(r['juz'])?.toInt());
    return false;
  }
  if (aksi == 'ubah') {
    await buka<void>(context, layar!);
    return false;
  }
  if (!await tanyaYa(context, 'Hapus data ini?', '${e.judul} (${e.det}) akan dihapus. ${_efek(col, r)}', 'Hapus') || !context.mounted) return false;
  return simpan(context, () async {
    if (col == 'bap') {
      for (final i in [...L.all('izin').where((i) => i['bap'] == r['id'])]) {
        await Simpan.hapus('izin', '${i['id']}', ket: 'Status skorsing dari ${e.judul}');
      }
    }
    await Simpan.hapus(col, '${r['id']}', ket: '${e.judul} · ${e.det}');
  }, 'Data dihapus. Tercatat di riwayat perubahan.');
}

/// Tombol "Ubah / hapus" di layar rincian; hanya untuk yang berhak.
class TombolKoreksi extends StatelessWidget {
  const TombolKoreksi({super.key, required this.col, required this.rec, this.label = 'Ubah / hapus data ini'});
  final String col, label;
  final Dok rec;

  @override
  Widget build(BuildContext context) => !Data.bolehUbah(rec)
      ? const SizedBox.shrink()
      : Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: TombolUtama(teks: label, ikon: Icons.edit_outlined, garis: true, ketuk: () async {
            if (await lembarKoreksi(context, col, rec) && context.mounted) Navigator.of(context).pop();
          }),
        );
}

// ---------------- jejak perubahan ----------------
String namaPelaku(Object? o) => '$o'.startsWith('w:') ? 'Wali ${_nama('$o'.substring(2))}' : (L.staf(o) == null ? 'akun lain' : L.pendek(o));
const _namaKolom = {
  'nama': 'Nama', 'panggilan': 'Panggilan', 'nis': 'NIS', 'lahir': 'Tanggal lahir', 'hpWali': 'No. WA wali', 'kelas': 'Kelas', 'asrama': 'Asrama', 'halaqah': 'Halaqah', 'ayah': 'Ayah', 'ibu': 'Ibu', 'musyrif': 'Wali asrama', 'guru': 'Guru', 'roles': 'Peran', 'username': 'Username', 'pendek': 'Nama pendek', 'ajar': 'Mapel yang diajar', 'pondok': 'Pondok', 'mudirPondok': 'Mudir pondok', 'hapus': 'Dihapus', 'nonaktif': 'Dinonaktifkan', 'email': 'Email',
  'tanggal': 'Tanggal', 'jenis': 'Jenis', 'juz': 'Juz', 'baris': 'Baris', 'nilai': 'Nilai', 'lulus': 'Lulus', 'salah': 'Kesalahan', 'sebelum': 'Baris sebelum', 'sesudah': 'Baris sesudah', 'halDari': 'Dari halaman', 'halSampai': 'Sampai halaman', 'status': 'Kehadiran', 'materi': 'Materi', 'target': 'Target', 'catatan': 'Catatan', 'teks': 'Catatan', 'sesi': 'Sesi', 'jilid': 'Jilid', 'dari': 'Dari', 'sampai': 'Sampai', 'tingkat': 'Tingkat', 'posisi': 'Posisi', 'selesai': 'Juz selesai', 'aktif': 'Juz berjalan', 'awalSemHal': 'Hafalan awal semester (hal)',
  'pts': 'Nilai UTS', 'pas': 'Nilai UAS', 'projekNilai': 'Nilai projek', 'projekList': 'Daftar projek', 'aspek': 'Aspek', 'mapel': 'Mapel', 'ibadah': 'Ibadah', 'adab': 'Adab', 'waktu': 'Waktu', 'mulai': 'Mulai', 'selesaiTgl': 'Selesai', 'keluar': 'Keluar', 'kembali': 'Kembali', 'kembaliAktual': 'Kembali sebenarnya', 'telat': 'Terlambat', 'keperluan': 'Keperluan', 'sebab': 'Karena', 'surat': 'Dari surat izin', 'alasan': 'Alasan', 'penjemput': 'Penjemput', 'perpanjang': 'Tambahan waktu', 'pelanggaran': 'Pelanggaran', 'pelanggaranNama': 'Pelanggaran', 'poin': 'Poin', 'tindakan': 'Tindakan', 'kronologi': 'Kronologi',
  'judul': 'Judul', 'isi': 'Isi', 'link': 'Tautan', 'lanjut': 'Melanjutkan ke', 'kota': 'Kota', 'hp': 'No. HP', 'hafalan': 'Hafalan', 'alamat': 'Alamat', 'hari': 'Hari', 'jam': 'Jam', 'untuk': 'Untuk', 'kategori': 'Kategori', 'jamHalaqah': 'Jam halaqah', 'jamMutabaah': "Jam mutaba'ah", 'kbmTunda': 'Jeda pengingat KBM', 'hijriAwal': 'Awal bulan Hijriah', 'ganjilMulai': 'Ganjil mulai', 'ganjilSelesai': 'Ganjil selesai', 'genapMulai': 'Genap mulai', 'genapSelesai': 'Genap selesai', 'mid': 'Tengah semester', 'smt': 'Akhir semester', 'privatKabar': 'Sembunyi dari wali',
};
String _rapi(String k) {
  final t = k.replaceAll('_', ' ').replaceAllMapped(RegExp('([a-z])([A-Z])'), (m) => '${m[1]} ${m[2]!.toLowerCase()}');
  return t.isEmpty ? t : t[0].toUpperCase() + t.substring(1);
}

/// Rincian sakit di catatan perubahan surat izin tidak ditampilkan di aplikasi HP.
bool _izinSakit(Dok x, String v) => (x['data'] as Map?)?['sebab'] == 'sakit' || RegExp(r'^sakit\s*:', caseSensitive: false).hasMatch(v) || ((x['beda'] as List?) ?? const []).any((b) => (b as Map)['k'] == 'sebab' && (b['a'] == 'sakit' || b['b'] == 'sakit'));

/// Satu perubahan dalam bahasa sehari-hari (bacaBeda).
({String label, String dari, String ke}) bacaBeda(Dok x, Map b) {
  var k = '${b['k']}', dpn = '';
  final m = RegExp(r'^@(.*?)\|(.*)$').firstMatch(k);
  if (m != null) (dpn, k) = (m[1]!, m[2]!);
  final bag = k.split('.'), akhir = bag.length == 1 ? bag.first : '', col = '${x['col']}';
  final mapel = '${(x['data'] as Map?)?['mapel'] ?? '${x['id']}'.split('_').first}', asp = L.aspek(mapel);
  final label = [
    for (final (i, p) in bag.indexed)
      if (L.santri(p) != null)
        _nama(p)
      else if (i > 0 && bag.first == 'aspek' && int.tryParse(p) != null)
        int.parse(p) < asp.length ? L.aspekPendek(asp[int.parse(p)]) : 'aspek ${int.parse(p) + 1}'
      else if (i == 1 && bag.first == 'projekNilai')
        'projek ${p.replaceAll('p', '')}'
      else if (i == 0)
        col == 'izin' && p == 'status' ? 'Status' : _namaKolom[p] ?? _rapi(p)
      else
        L.staf(p) != null ? L.pendek(p) : _rapi(p)
  ].join(' · ');
  String nilai(Object? v0) {
    final v = '${v0 ?? ''}';
    if (v.isEmpty) return 'kosong';
    if (akhir == 'alasan' && col.startsWith('izin') && _izinSakit(x, v)) return 'Sakit';
    if (akhir == 'asrama') return '${L.asrama(v)?['nama'] ?? v}';
    if (akhir == 'halaqah') return '${L.halaqah(v)?['nama'] ?? v}';
    if (akhir == 'musyrif' || akhir == 'guru') return L.staf(v) == null ? v : L.pendek(v);
    if (akhir == 'mapel') return _mapel(v);
    if (akhir == 'santri') return L.santri(v) == null ? v : _nama(v);
    if (akhir == 'roles') return v.split(', ').map((r) => L.namaPeran[r] ?? r).join(', ');
    if ((col.contains('absen') || col == 'motd') && namaStatus[v] != null) return namaStatus[v]!;
    if (RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(v)) return L.fmtTgl(v, false);
    if (RegExp(r'^\d{4}-\d{2}-\d{2}T').hasMatch(v)) return L.fmtDT(v);
    return v;
  }

  return (label: [dpn, label].where((s) => s.isNotEmpty).join(': '), dari: nilai(b['a']), ke: nilai(b['b']));
}

String _ringkasBeda(Dok x) {
  final b = (x['beda'] as List?) ?? const [];
  if (b.isEmpty) return '${x['ket'] ?? ''}';
  final r = bacaBeda(x, b.first as Map), n = (x['nBeda'] as num?)?.toInt() ?? b.length;
  return '${r.label}: ${r.dari} menjadi ${r.ke}${n > 1 ? ', dan ${n - 1} lainnya' : ''}';
}

Future<void> lembarJejak(BuildContext context, Dok x) {
  final b = (x['beda'] as List?) ?? const [], sisa = ((x['nBeda'] as num?)?.toInt() ?? b.length) - b.length, st = L.staf(x['oleh']);
  final judul = const {'hapus': 'Menghapus', 'tambah': 'Menambah'}[x['aksi']] ?? 'Mengubah';
  return lembar<void>(context, '$judul data', (c, _) => [
        Text('${x['ket'] ?? x['col']}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        BarisNilai('Oleh', '${namaPelaku(x['oleh'])}${st == null ? '' : '\n${L.peran(st).map((r) => L.namaPeran[r] ?? r).join(', ')}'}'),
        BarisNilai('Waktu', L.fmtDT(x['ts'])),
        if (ada(x['pemilik']) && x['pemilik'] != x['oleh'] && L.staf(x['pemilik']) != null) BarisNilai('Input awal oleh', namaPelaku(x['pemilik'])),
        const SizedBox(height: 8),
        for (final y in b)
          () {
            final r = bacaBeda(x, y as Map);
            return Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Wl(0xFFF4F7F5), borderRadius: BorderRadius.circular(12)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(r.label, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                Text.rich(TextSpan(children: [
                  TextSpan(text: r.dari, style: TextStyle(color: r.dari == 'kosong' ? Warna.redup : Warna.merah, decoration: r.dari == 'kosong' ? null : TextDecoration.lineThrough)),
                  const TextSpan(text: '  menjadi  ', style: TextStyle(color: Warna.redup, fontSize: 12.5)),
                  TextSpan(text: r.ke, style: TextStyle(color: r.ke == 'kosong' ? Warna.redup : Warna.hijau, fontWeight: FontWeight.w700)),
                ]), style: const TextStyle(fontSize: 14)),
              ]),
            );
          }(),
        if (sisa > 0) Catatan('Dan $sisa bagian lainnya.'),
        if (b.isEmpty) Catatan(x['aksi'] == 'hapus' ? 'Data ini dihapus seluruhnya.' : 'Rincian sebelum dan sesudah tidak tercatat.'),
      ]);
}

// ---------------- ubah absen lama ----------------
/// Perbaiki absen halaqah atau absen kelas yang sudah tersimpan, tanggal berapa pun.
class LayarUbahAbsen extends StatefulWidget {
  const LayarUbahAbsen({super.key, required this.col, required this.id});
  final String col, id;

  /// Yang ditulis hanya santri yang diubah: terlambat = H + tanda telat, dan tanda surat izin dilepas karena kini isian ustadz.
  static Map<String, dynamic> ubahan(Dok d, Map<String, String> isi, Map<String, String> awal) {
    final st = <String, String>{}, telat = <String, bool>{}, surat = <String, bool>{};
    bool punya(String k, String sid) => ![null, false].contains((d[k] as Map?)?[sid]);
    for (final e in isi.entries) {
      if (awal[e.key] == e.value) continue;
      st[e.key] = e.value == 'T' ? 'H' : e.value;
      if (e.value == 'T' || punya('telat', e.key)) telat[e.key] = e.value == 'T';
      if (punya('surat', e.key)) surat[e.key] = false;
    }
    return {if (st.isNotEmpty) 'status': st, if (telat.isNotEmpty) 'telat': telat, if (surat.isNotEmpty) 'surat': surat};
  }

  @override
  State<LayarUbahAbsen> createState() => _LayarUbahAbsenState();
}

class _LayarUbahAbsenState extends State<LayarUbahAbsen> {
  Map<String, String>? status;
  Map<String, String> awal = {};

  String materi = '';

  Dok? get r => Toko.i.dok(widget.col, widget.id);
  List<Dok> _santri(Dok d) {
    final l = widget.col == 'absenHalaqah' ? L.santriHalaqahId(d['halaqah']) : L.santriKelas('${d['kelas']}');
    final ada = {for (final s in l) s['id']};
    // santri yang sudah pindah tetap tampil bila pernah diabsen di sini
    return [...l, for (final k in ((d['status'] as Map?) ?? const {}).keys) if (!ada.contains(k) && L.santri(k) != null) L.santri(k)!];
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.col == 'absenHalaqah' ? 'Koreksi Absen Halaqah' : 'Koreksi Absen Kelas',
        bantuan: widget.col == 'absenHalaqah' ? 'absenHalaqah' : 'absenKelas',
        kol: [...kolInduk, 'izin', 'jadwal', widget.col],
        sub: () => r == null ? '' : entriRiwayat(widget.col, r!).det.split(' · Jurnal').first,
        kunciIsi: const Key('ubah-absen'),
        aksi: () => r == null
            ? null
            : TombolUtama(
                teks: 'Simpan koreksi',
                ketuk: () async {
                  final d = r!, isi = <String, dynamic>{
                    ...LayarUbahAbsen.ubahan(d, status!, awal),
                    if (widget.col == 'absenKelas') 'materi': materi.trim(),
                    'diubah': {'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch},
                  };
                  final e = entriRiwayat(widget.col, r!);
                  if (await simpan(context, () => Simpan.tulis(widget.col, widget.id, isi, gabung: true, ket: 'Koreksi ${e.judul} · ${e.det}'), 'Koreksi tersimpan') && context.mounted) Navigator.pop(context, true);
                },
              ),
        isi: (context) {
          final d = r;
          if (d == null) return const [Keadaan('Data ini sudah tidak ada.')];
          final l = _santri(d), hq = widget.col == 'absenHalaqah', t = '${d['tanggal']}', opsi = opsiAbsen(t);
          final jam = hq ? L.jamSesi('${d['sesi'] ?? widget.id.split('_').last}') : L.jamJadwal(d['jadwal'], t);
          if (status == null) {
            awal = {for (final s in l) if (L.surat.isian(d, s['id']) case final v?) '${s['id']}': v};
            status = {...awal};
            materi = '${d['materi'] ?? ''}';
          }
          return [
            Kartu(judul: '${l.length} santri', anak: [
              HitungAbsen([for (final s in l) statusSurat(L.surat.pada(s['id'], t, jam)) ?? status!['${s['id']}']], opsi),
              for (final s in l)
                BarisAbsen(awalan: 'ubah-', id: '${s['id']}', nama: '${s['nama']}', nilai: statusSurat(L.surat.pada(s['id'], t, jam)) ?? status!['${s['id']}'], opsi: opsi, kunci: ketSurat(L.surat.pada(s['id'], t, jam)), ubah: (v) => setState(() => status!['${s['id']}'] = v)),
            ]),
            if (widget.col == 'absenKelas') Kartu(judul: 'Jurnal mengajar', anak: [IsianTeks(label: 'Materi', nilai: materi, baris: 3, ubah: (v) => materi = v)]),
            const Catatan('Perubahan ini tercatat di riwayat perubahan.'),
          ];
        },
      );
}

// ---------------- riwayat per menu ----------------
const modulRiwayat = {
  'tahfidz': ('Tahfidz', ['setoran', 'tahsin', 'absenHalaqah'], ['wadir_tahfidz']),
  'asrama': ("Mutaba'ah", ['mutabaah'], ['wadir_kesantrian']),
  'mapel': ('Mapel', ['absenKelas', 'nilaiMapel'], ['wadir_kurikulum']),
  'kesantrian': ('Kesantrian', ['izin', 'bap'], ['wadir_kesantrian']),
  'guru': ('Izin Guru', ['izinGuru'], ['wadir_kurikulum']),
};

class LayarRiwayatModul extends StatefulWidget {
  const LayarRiwayatModul({super.key, required this.modul});
  final String modul;

  @override
  State<LayarRiwayatModul> createState() => _LayarRiwayatModulState();
}

class _LayarRiwayatModulState extends State<LayarRiwayatModul> {
  late final judul = modulRiwayat[widget.modul]!.$1, cols = modulRiwayat[widget.modul]!.$2, wadir = modulRiwayat[widget.modul]!.$3;
  late final pengawas = Data.aktif!.peran.any((r) => ['mudir', ...wadir].contains(r));
  late String mode = pengawas ? 'semua' : 'saya';
  String q = '';
  int n = 40;

  static int _ts(Dok r) => ((r['diubah'] as Map?)?['ts'] as num? ?? r['ts'] as num? ?? 0).toInt();

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Riwayat & Koreksi',
        bantuan: 'riwayatModul',
        kol: [...kolInduk, ...cols, if (widget.modul == 'tahfidz') ...['dataAwal', 'tahsinAwal'], if (widget.modul == 'mapel') 'jadwal'],
        sub: () => '$judul · ketuk untuk mengubah',
        kunciIsi: const Key('riwayat-isi'),
        bawah: () => pengawas ? DeretPilih<String>(diKepala: true, isi: const [('semua', 'Semua guru'), ('saya', 'Input saya')], nilai: mode, pilih: (v) => setState(() => mode = v)) : null,
        isi: (context) {
          final a = Data.aktif!, mp = L.mudirPondok(a.peran, a.mudirPondok), wk = a.peran.contains('wadir_kesantrian');
          final pondok = mp != null ? (mp.length == 1 && !wk ? mp.first : null) : wk ? a.pondok : null;
          final saring = pondok != null && (widget.modul == 'kesantrian' || widget.modul == 'asrama');
          bool cocok(Dok r) {
            if (!saring) return true;
            if (ada(r['pondok'])) return r['pondok'] == pondok;
            final s = L.santri(r['santri']);
            return s != null && pondokSantri(s) == pondok;
          }

          final kata = q.trim().toLowerCase();
          final l = [
            for (final c in cols)
              for (final r in L.all(c))
                if ((mode == 'semua' || r['guru'] == a.id || r['oleh'] == a.id) && cocok(r)) (c, r, entriRiwayat(c, r)),
          ].where((x) => kata.isEmpty || '${x.$3.judul} ${x.$3.det}'.toLowerCase().contains(kata)).toList()
            ..sort((x, y) => _ts(y.$2).compareTo(_ts(x.$2)));
          return [
            Padding(padding: const EdgeInsets.only(bottom: 12), child: TextField(key: const Key('cari-riwayat'), decoration: hiasIsian('Cari nama santri atau jenis input').copyWith(prefixIcon: const Icon(Icons.search)), onChanged: (v) => setState(() => q = v))),
            if (l.isEmpty)
              Keadaan(kata.isEmpty ? 'Belum ada data yang diinput.' : 'Tidak ada yang cocok.', ikon: Icons.schedule)
            else
              Kartu(anak: [
                for (final (c, r, e) in l.take(n))
                  BarisDaftar(
                    key: Key('riwayat-${r['id']}'),
                    judul: e.judul,
                    ikon: e.ikon,
                    ket: '${e.det} · ${L.fmtDT(_ts(r))}${mode == 'semua' ? ' · ${L.pendek(ada(r['guru']) ? r['guru'] : r['oleh'])}' : ''}',
                    kanan: r['diubah'] != null ? const Pil('Dikoreksi', nada: 'blue') : null,
                    ketuk: () => lembarKoreksi(context, c, r),
                  ),
                if (l.length > n) TextButton(onPressed: () => setState(() => n += 40), child: const Text('Tampilkan lebih banyak')),
              ]),
            const Catatan('Setiap ubah & hapus tercatat di riwayat perubahan.'),
          ];
        },
      );
}
