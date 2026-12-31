// Aturan Kesantrian: tindakan, saran tindakan, nomor surat, jam tiba, dan pesan WhatsApp untuk wali
// (src/surat.js, src/s_kesantrian.js, src/s_wa.js, src/izin_aju.js).
import 'package:url_launcher/url_launcher.dart';

import 'bagian.dart' show pesan;
import 'data.dart';
import 'material.dart';

typedef Tindakan = ({String id, String nama, String? surat, int ke});
const daftarTindakan = <Tindakan>[
  (id: 'teguran', nama: 'Teguran & pembinaan', surat: null, ke: 0),
  (id: 'edukatif', nama: 'Hukuman edukatif', surat: null, ke: 0),
  (id: 'sp1', nama: 'Surat Peringatan 1 (SP-1)', surat: 'sp', ke: 1),
  (id: 'sp2', nama: 'Surat Peringatan 2 (SP-2)', surat: 'sp', ke: 2),
  (id: 'sp3', nama: 'Surat Peringatan 3 (SP-3)', surat: 'sp', ke: 3),
  (id: 'skorsing', nama: 'Skorsing', surat: 'skorsing', ke: 0),
  (id: 'kembali', nama: 'Dikembalikan kepada orang tua', surat: 'kembali', ke: 0),
];
/// Nama pelanggaran untuk ditampilkan.
String namaPelanggaran(Dok b) => ada(b['pelanggaranNama']) ? '${b['pelanggaranNama']}' : ada(b['pelanggaran']) ? '${b['pelanggaran']}' : 'Pelanggaran';
Tindakan tindakanId(Object? id) => daftarTindakan.firstWhere((t) => t.id == id, orElse: () => daftarTindakan.first);
/// Catatan lama bisa menyimpan tindakan sebagai teks biasa.
Map? petaTindakan(Object? t) => t is Map ? t : null;
String namaTindakan(Object? t) => t is! Map ? (ada(t) ? '$t' : '—') : t['jenis'] == 'skorsing' ? 'Skorsing ${t['hari']} hari' : tindakanId(t['jenis']).nama;

/// Batas poin: (poin, tindakan), terbesar dulu.
const ambangPoin = [(100, 'kembali'), (75, 'sp3'), (50, 'sp2'), (25, 'sp1')];
int poinSantri(Object? sid, [String? sampai]) => L.all('bap').where((b) => b['santri'] == sid && (sampai == null || !ada(b['tanggal']) || '${b['tanggal']}'.compareTo(sampai) <= 0)).fold(0, (n, b) => n + ((b['poin'] as num?) ?? 0).toInt());

({String jenis, int hari, String alasan, int total}) saranTindakan(String sid, String tingkat, int poin) {
  final tot = poinSantri(sid) + poin, sp = RegExp(r'^sp(\d)$');
  var maks = 0;
  for (final b in L.all('bap')) {
    final m = b['santri'] == sid ? sp.firstMatch('${petaTindakan(b['tindakan'])?['jenis']}') : null;
    if (m != null && int.parse(m[1]!) > maks) maks = int.parse(m[1]!);
  }
  final naik = maks >= 3 ? 'kembali' : 'sp${maks + 1}';
  var jenis = ambangPoin.where((a) => tot >= a.$1).firstOrNull?.$2 ?? (tingkat == 'Sedang' ? 'edukatif' : 'teguran'), alasan = 'total poin jadi $tot';
  final m = sp.firstMatch(jenis);
  if (jenis != 'kembali' && tingkat == 'Berat') {
    (jenis, alasan) = ('skorsing', 'pelanggaran berat, total poin jadi $tot');
  } else if (m != null && int.parse(m[1]!) <= maks) {
    (jenis, alasan) = (naik, 'sudah pernah SP-$maks, total poin jadi $tot');
  } else if (m == null && jenis != 'kembali' && maks > 0 && tingkat != 'Ringan') {
    (jenis, alasan) = (naik, 'mengulang setelah SP-$maks');
  }
  return (jenis: jenis, hari: jenis == 'skorsing' ? 7 : 0, alasan: alasan, total: tot);
}

// ---------------- nomor surat ----------------
String _tglDari(Dok r) => ada(r['tanggal']) ? '${r['tanggal']}' : L.tglWib(r['ts']);
String _nomor(String col, Dok r, String kode, bool Function(Dok) cocok) {
  final t = _tglDari(r), b = t.substring(0, 7), l = [for (final x in L.all(col)) if (cocok(x) && _tglDari(x).startsWith(b)) x]..sort((x, y) => ((x['ts'] ?? 0) as num).compareTo((y['ts'] ?? 0) as num));
  final n = l.indexWhere((x) => x['id'] == r['id']) + 1;
  return '${'${n < 1 ? 1 : n}'.padLeft(3, '0')}/$kode/KS-KQM/${const ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][int.parse(b.substring(5)) - 1]}/${b.substring(0, 4)}';
}

String nomorIzin(Dok i) => _nomor('izin', i, const {'Keluar': 'IZK', 'Perpulangan': 'IZP', 'Skorsing': 'SKR'}[i['jenis']] ?? 'IZ', (x) => '${x['jenis'] ?? ''}' == '${i['jenis'] ?? ''}');
String nomorBap(Dok b, [String kode = 'BAP']) => _nomor('bap', b, kode, (_) => true);

/// Daftar surat yang tersedia untuk satu BAP: (kode, nama, keterangan).
List<(String, String, String)> suratUntukBap(Dok b) {
  final t = petaTindakan(b['tindakan']), d = tindakanId(t?['jenis']);
  return [
    ('bap', 'Berita Acara Pelanggaran', 'Untuk arsip Kesantrian'),
    ('pemberitahuan', 'Surat Pemberitahuan Pelanggaran', 'Kepada wali santri'),
    if (d.surat == 'sp') ('sp', 'Surat Peringatan ${d.ke} (SP-${d.ke})', 'Berlaku 3 bulan'),
    if (d.surat == 'skorsing') ('skorsing', 'Surat Keputusan Skorsing ${t?['hari']} hari', 'Dengan bukti lapor kembali'),
    if (d.surat == 'kembali') ('kembali', 'Surat Pengembalian Santri', 'Keputusan Mudir'),
  ];
}

// ---------------- waktu: "YYYY-MM-DDTHH:mm" jam WIB ↔ ISO ----------------
String keIso(String wib) => DateTime.parse('$wib:00+07:00').toUtc().toIso8601String();
String dariIso(Object? iso) {
  final ms = L.waktu(iso);
  return ms == null ? '' : DateTime.fromMillisecondsSinceEpoch(ms + 7 * 3600000, isUtc: true).toIso8601String().substring(0, 16);
}

String wibKini([Duration geser = Duration.zero, int? jam]) {
  final t = DateTime.fromMillisecondsSinceEpoch(L.kini() + 7 * 3600000, isUtc: true).add(geser), s = t.toIso8601String().substring(0, 16);
  return jam == null ? s : '${s.substring(0, 11)}${'$jam'.padLeft(2, '0')}:00';
}

/// Akhir skorsing: hari kerja habis pukul 16.00.
String selesaiSkorsing(String mulai, int hari) => keIso('${L.addDays(mulai, hari)}T16:00');
bool telatTiba(Dok i, String iso) => (L.waktu(iso) ?? 0) > (L.waktu(i['kembali']) ?? 1 << 52);

/// Izin lain yang masih berlaku dan waktunya bertumpuk.
List<Dok> izinTumpuk(String sid, String keluar, String kembali, [String? kecuali]) => [
      for (final i in L.izinAktif(sid))
        if (i['id'] != kecuali && (L.waktu(i['keluar']) ?? 0) < (L.waktu(kembali) ?? 0) && (L.waktu(keluar) ?? 0) < (L.waktu(i['kembali']) ?? 0)) i
    ];

// ---------------- hak ----------------
bool dalamPondok(String? p, Object? sid) {
  final s = L.santri(sid);
  return s != null && (p == null || L.pondokSantriDok(s) == p);
}

String pondokSaya() => Data.aktif!.pondok ?? '${L.asramaDari(Data.aktif!.id)?['pondok'] ?? '29'}';

/// Rincian BAP: pimpinan bidang dan wali asrama santri itu. Mudir dan Yayasan hanya rekap.
bool bolehBap(Dok? s) => s != null && (Data.aktif!.peran.any(const ['wadir_kesantrian', 'wadir_tahfidz', 'wadir_kurikulum'].contains) || L.asrama(s['asrama'])?['musyrif'] == Data.aktif!.id);
bool get aksesBap => Data.aktif!.peran.any(const ['wadir_kesantrian', 'wadir_tahfidz', 'wadir_kurikulum', 'musyrif'].contains);
bool bolehPutusIzin(Dok s) {
  final a = Data.aktif!, p = L.pondokSantriDok(s);
  return (a.peran.contains('wadir_kesantrian') && (a.pondok == null || a.pondok == p)) || (L.mudirPondok(a.peran, a.mudirPondok)?.contains(p) ?? false);
}

List<Dok> ajuanIzin() => [
      for (final a in L.all('izinAju'))
        if (L.santri(a['santri']) case final s? when bolehPutusIzin(s) || L.asrama(s['asrama'])?['musyrif'] == Data.aktif!.id) a
    ]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));

// ---------------- WhatsApp ke wali ----------------
String waNomor(Object? n) {
  var d = '${n ?? ''}'.replaceAll(RegExp(r'\D'), '');
  if (d.startsWith('0')) d = '62${d.substring(1)}';
  if (d.startsWith('8')) d = '62$d';
  return d.length >= 10 ? d : '';
}

Future<void> bukaWa(BuildContext context, Object? no, String teks) async {
  final d = waNomor(no);
  if (d.isEmpty) return pesan(context, 'Nomor WA wali belum diisi.');
  final ok = await launchUrl(Uri.parse('https://wa.me/$d?text=${Uri.encodeComponent(teks)}'), mode: LaunchMode.externalApplication).catchError((_) => false);
  if (!ok && context.mounted) pesan(context, 'WhatsApp belum bisa dibuka di HP ini.');
}

String panggilan(Dok s) => ada(s['panggilan']) ? '${s['panggilan']}'.trim() : '${s['nama']}'.trim().split(RegExp(r'\s+')).firstWhere((x) => !RegExp(r'^(m\.?|muh\.?|moh\.?|muhammad|muhamad|mohammad|ahmad)$', caseSensitive: false).hasMatch(x), orElse: () => '${s['nama']}');
String salamWali(Dok s) => "Assalamu'alaikum warahmatullahi wabarakatuh, Ayah/Bunda dari ananda *${s['nama']}*.\nSaya ${L.pendek(Data.aktif!.id)}, Pondok Tahfidz Modern Kampung Qur'an Al Muawanah.";
const penutupWali = "\n\nJazakumullahu khairan.\nWassalamu'alaikum warahmatullahi wabarakatuh.";

String pesanIzin(Dok s, Dok i) =>
    "${salamWali(s)}\n\nIzin ${'${i['jenis'] ?? ''}'.toLowerCase()} ananda ${panggilan(s)} sudah dicatat pondok:\n• Alasan: ${i['sebab'] == 'sakit' ? 'Sakit' : ada(i['alasan']) ? i['alasan'] : '—'}\n• Keluar: ${L.fmtDT(i['keluar'])}\n• Kembali paling lambat: *${L.fmtDT(i['kembali'])}*\n• ${i['jenis'] == 'Keluar' ? 'Pendamping' : 'Penjemput'}: ${ada(i['penjemput']) ? i['penjemput'] : '—'}\n\nMohon ananda diantar kembali ke pondok tepat waktu.$penutupWali";
String pesanTelat(Dok s, Dok i) => '${salamWali(s)}\n\nIzin ananda ${panggilan(s)} berakhir pada *${L.fmtDT(i['kembali'])}*, namun sampai saat ini ananda belum tercatat kembali di pondok.\nMohon kabar dari Ayah/Bunda mengenai keberadaan ananda dan perkiraan waktu kembali.$penutupWali';
String pesanTambah(Dok s, Dok i) {
  final t = ((i['perpanjang'] as List).last as Map);
  return '${salamWali(s)}\n\nWaktu izin ananda ${panggilan(s)} sudah ditambah pondok:\n• Batas semula: ${L.fmtDT(t['dari'])}\n• Kembali paling lambat: *${L.fmtDT(i['kembali'])}*${i['sebab'] == 'sakit' || !ada(t['alasan']) ? '' : '\n• Alasan: ${t['alasan']}'}\n\nMohon ananda diantar kembali ke pondok tepat waktu.$penutupWali';
}
String pesanKembali(Dok s, Dok i) => '${salamWali(s)}\n\nAlhamdulillah, ananda ${panggilan(s)} sudah kembali ke pondok pada ${L.fmtDT(i['kembaliAktual'])}${i['telat'] == true ? ' (melewati batas waktu izin)' : ''}.$penutupWali';
String pesanBap(Dok s, Dok b) =>
    '${salamWali(s)}\n\nKami sampaikan bahwa ananda ${panggilan(s)} tercatat melakukan pelanggaran *${ada(b['pelanggaranNama']) ? b['pelanggaranNama'] : 'tata tertib pondok'}* pada ${L.fmtTgl('${b['tanggal']}')}. Pondok sudah melakukan pembinaan sesuai ketentuan.\nMohon Ayah/Bunda ikut menasihati ananda dari rumah. Bila berkenan, Ayah/Bunda dapat menghubungi kami untuk berdiskusi.$penutupWali';
