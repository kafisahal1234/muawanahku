// Pesan WhatsApp pengajuan izin dari wali ke Kesantrian pondok santrinya, dan cara menyimpan Izin biasa atau Sakit (src/pesan_izin.js).
// Permintaan pemilik 31 Des 2026: "langsung menuju chat wa ... pembukaan, izin inti, isi, penutup" dan "Wa ke kesantrian masing2 pondok".
import 'data.dart';
import 'kesantrian.dart' show waNomor;

// Sakit disimpan di `alasan` dengan awalan tetap, karena aturan database tidak menerima kolom baru: "Sakit: demam".
const _awal = 'Sakit: ', batasAlasan = 300;
final _pola = RegExp(r'^sakit\s*:\s*', caseSensitive: false);
int batasIsi(bool sakit) => batasAlasan - (sakit ? _awal.length : 0);
String _rapi(Object? t) => '${t ?? ''}'.replaceAll(RegExp(r'\s+'), ' ').trim();
String _potong(String t, int n) => t.length > n ? t.substring(0, n) : t;
String tulisAlasan(bool sakit, String isi) => _potong('${sakit ? _awal : ''}${_rapi(isi)}', batasAlasan);

({String sebab, String isi}) bacaAlasan(Object? alasan) {
  final t = '${alasan ?? ''}'.trim();
  if (!_pola.hasMatch(t)) return (sebab: 'biasa', isi: t);
  final i = t.replaceFirst(_pola, '').trim();
  return (sebab: 'sakit', isi: i.isEmpty ? 'Sakit' : i);
}

/// Alasan di surat izin menurut keputusan Kesantrian. Diajukan sakit tetapi diputuskan izin biasa: cukup "Sakit", karena alasan izin biasa terbaca semua guru.
String alasanUntukSurat(Object? alasan, String sebab) {
  final a = bacaAlasan(alasan);
  return a.sebab == 'sakit' && sebab != 'sakit' ? 'Sakit' : a.isi;
}

/// Kesantrian yang memegang pondok santri itu, yang khusus pondoknya lebih dulu; tidak pernah pondok lain.
Dok? pilihKesantrian(String pondok) {
  final l = [
    for (final g in L.daftarStaf)
      if (L.peran(g).contains('wadir_kesantrian') && (!ada(g['pondok']) || '${g['pondok']}' == pondok) && waNomor(g['hp']).isNotEmpty && g['tampilWali'] != false) g
  ];
  return l.where((g) => ada(g['pondok'])).firstOrNull ?? l.firstOrNull;
}

/// Sebutan mengikuti nama di data; tanpa gelar dipakai "Bapak/Ibu", tidak ditebak.
({String sapa, String nama}) sebutan(Dok? g) {
  final n = _rapi(ada(g?['pendek']) ? g!['pendek'] : g?['nama']);
  for (final (p, s) in const [(r'^(ustdzh|ustzh|ustadzah|usth)\b\.?\s*', 'Ustadzah'), (r'^(ustadz|ustaz|ustd|ust)\b\.?\s*', 'Ustadz')]) {
    final r = RegExp(p, caseSensitive: false);
    if (r.hasMatch(n)) return (sapa: s, nama: '$s ${n.replaceFirst(r, '')}'.trim());
  }
  return (sapa: 'Bapak/Ibu', nama: n.isEmpty ? '' : 'Bapak/Ibu $n');
}

/// [w] = "YYYY-MM-DDTHH:mm", jam pondok (WIB).
String waktuPesan(String w) {
  final d = DateTime.parse('${w.substring(0, 10)}T00:00:00Z');
  return '${const ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.weekday % 7]}, ${d.day} ${L.namaBulan[d.month - 1]} ${d.year} pukul ${w.substring(11, 16).replaceFirst(':', '.')}';
}

String _besar(String t) => t.isEmpty ? t : t[0].toUpperCase() + t.substring(1);

/// [jenis] = Perpulangan, Keluar, atau Jenguk; [alasan] tanpa awalan. Bagian yang kosong tidak ditulis.
String pesanAjuan(Dok s, Dok? kes, {required String jenis, required bool sakit, required String keluar, required String kembali, required String alasan, required String penjemput}) {
  final jenguk = jenis == 'Jenguk', luar = jenis == 'Keluar', skt = !jenguk && sakit, o = sebutan(kes), a = L.asrama(s['asrama']);
  final data = [if (ada(s['kelas'])) 'Kelas ${s['kelas']}', if (a != null) 'Asrama ${'${a['nama']}'.replaceFirst(RegExp(r'^asrama\s+', caseSensitive: false), '')}'].join(', ');
  final kami = 'Kami orang tua/wali dari *${_rapi(s['nama'])}*${data.isEmpty ? '' : ' ($data)'}', tuju = luar ? 'keluar dari pondok' : skt ? 'pulang dan beristirahat di rumah' : 'pulang';
  final inti = jenguk
      ? '$kami bermaksud memohon izin untuk menjenguk ananda di pondok, dengan keterangan berikut:'
      : skt
          ? '$kami. Qadarullah ananda sedang kurang sehat, sehingga kami memohon izin agar ananda dapat $tuju, dengan keterangan berikut:'
          : '$kami bermaksud memohon izin agar ananda dapat $tuju, dengan keterangan berikut:';
  final janji = jenguk
      ? 'Insyaallah kami mengikuti tata tertib kunjungan di pondok.'
      : skt
          ? 'Mohon doa ${o.sapa} agar ananda segera diberi kesembuhan. Insyaallah ananda kembali ke pondok sesuai waktu tersebut, dan bila kondisinya belum memungkinkan akan segera kami kabarkan.'
          : 'Insyaallah ananda kembali ke pondok sesuai waktu tersebut.';
  return [
    "Assalamu'alaikum warahmatullahi wabarakatuh",
    'Kepada Yth.${o.nama.isEmpty ? '' : ' ${o.nama}'}\nKesantrian Pondok ${L.pondokSantriDok(s)}',
    "Semoga ${o.sapa} sekeluarga senantiasa sehat dan dalam lindungan Allah Ta'ala.",
    inti,
    [
      for (final (k, v) in [
        (jenguk ? 'Waktu' : luar ? 'Keluar' : 'Pulang', waktuPesan(keluar)),
        ('Kembali', jenguk ? '' : waktuPesan(kembali)),
        (skt ? 'Sakit' : 'Keperluan', _besar(_rapi(alasan))),
        ('Penjemput', jenguk ? '' : _besar(_rapi(penjemput))),
      ])
        if (v.isNotEmpty) '*$k:* $v'
    ].join('\n'),
    '$janji Atas perhatian dan izin ${o.sapa}, kami ucapkan terima kasih, jazakumullahu khairan katsiran.',
    "Wassalamu'alaikum warahmatullahi wabarakatuh",
    'Orang tua/wali ananda ${_rapi(s['nama'])}',
    '_Pengajuan ini juga tersimpan di aplikasi MuawanahQu, menu Pengajuan Wali._',
  ].join('\n\n');
}
