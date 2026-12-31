// Kabar Pondok: daftar kabar dihitung dari data, reaksi, komentar, story, dan lapor (src/kabar.js, lapor_isi.js, tandai.js).
import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart' show Timestamp;

import 'akun_wali.dart' show lahirSantri;
import 'data.dart';
import 'hp.dart';
import 'waktu.dart';

/// Koleksi yang diikuti selama Kabar terbuka.
const kolKabar = [
  'staffEdit', 'asramaEdit', 'halaqahEdit', 'santriEdit', 'santriRingkas', 'kalender', 'pengumuman', 'album', 'alumniKabar', //
  'kabarReaksi', 'kabarKomen', 'komenSuka', 'kabarAksi', 'story', 'storyLihat', 'sorotan',
];

final int mulaiKabar = DateTime.parse('2026-10-01T00:00:00+07:00').millisecondsSinceEpoch;
const hariSimpan = 913, _sehari = 86400000;

num _n(Object? v) => v is num ? v : num.tryParse('${v ?? ''}') ?? 0;
int _t(Dok d) => _n(d['ts']).toInt();
int _baruDulu(Dok a, Dok b) => _t(b).compareTo(_t(a));

class Kabar {
  Kabar({required this.id, required this.tipe, required this.label, required this.rubrik, required this.judul, required this.isi, required this.waktu, this.nama = '', this.ayah = '',
    this.sid, this.staf, this.juz = '', this.fakta = const [], this.catatan = '', this.poster = '', this.link = '', this.album, this.foto = const [], this.ingat, this.tglLabel = '', this.resmi = false, this.umur = 0, this.jabatan = ''});
  final String id, tipe, label, rubrik, judul, isi, nama, ayah, juz, catatan, poster, link, tglLabel, jabatan;
  final int waktu;
  /// Umur di poster milad; 0 = tidak ditampilkan (tamu dan wali santri lain, karena tahun lahir bagian kata sandi wali).
  final int umur;
  final String? sid, staf, album, ingat;
  final List<(String, String)> fakta;
  final List<String> foto;
  final bool resmi;

  String? get idFoto => sid != null ? 's_$sid' : staf;
}

/// Doa milad untuk keterangan kabar, dan untuk ustadz juga di posternya (DOA_MILAD di poster.js).
const doaMiladDaftar = {
  'santri': ['Semoga umurnya berkah, hafalannya kuat, dan menjadi penyejuk hati kedua orang tua.', "Semoga tambah sehat, tambah baik akhlaknya, dan makin dekat dengan Al-Qur'an.", 'Semoga langkahnya selalu dijaga Allah dan cita-citanya dimudahkan.'],
  'staff': ["Semoga Allah SWT memberi kesehatan, umur yang berkah, rezeki yang lapang, dan memudahkan segala urusannya. Aamiin ya Rabbal 'alamin.", "Jazakumullahu khairan atas ilmu dan bimbingannya. Semoga sehat selalu, berkah umurnya, dan istiqamah mendidik para santri. Aamiin.", "Semoga setiap ilmu yang diajarkan menjadi amal jariyah, dan selalu dalam ridha serta lindungan Allah SWT. Aamiin ya Rabbal 'alamin."],
};
int jumlahHuruf(String n) => n.runes.fold(0, (a, b) => a + (b > 0xFFFF ? 0xD800 + ((b - 0x10000) >> 10) : b));
String doaMilad(String jenis, String nama) => doaMiladDaftar[jenis]![jumlahHuruf(nama) % 3];

abstract final class KabarData {
  static List<Dok> _setoran = const [];
  static Map<String, Dok> _profil = const {};
  static int _dimuat = 0;
  static String _untuk = '';

  /// Bagian yang tidak perlu diikuti terus: dibaca sekali, lalu lagi bila sudah lebih dari 10 menit.
  static Future<void> muat({bool ulang = false}) async {
    final kini = DateTime.now().millisecondsSinceEpoch, a = Data.aktif?.id ?? '';
    if (!ulang && _untuk == a && kini - _dimuat < 600000) return;
    final r = await Future.wait([Data.setoranKabar(), Data.profilKabar()]);
    _setoran = r[0] as List<Dok>;
    _profil = r[1] as Map<String, Dok>;
    _dimuat = kini;
    _untuk = a;
    L.segarkan();
  }

  static bool privat(String? o) => o != null && !o.startsWith('w_') && _profil[o]?['privatKabar'] == true;

  /// Santri lain bagi wali hanya dari data ringkas (tanpa tahun lahir dan nomor HP).
  static Map<String, Dok> get _santri => L.ingat('kabar-santri', () => {for (final s in L.all('santriRingkas')) '${s['id']}': s, for (final s in L.daftarSantri) '${s['id']}': s});
  static Dok? santri(String? id) => id == null ? null : _santri[id];

  static String _milad(Dok s) {
    final l = lahirSantri(s);
    return !l.contoh && l.tgl.length >= 10 ? l.tgl.substring(5, 10) : RegExp(r'^\d{2}-\d{2}$').hasMatch('${s['milad'] ?? ''}') ? '${s['milad']}' : '';
  }

  static String _https(Object? v) => '${v ?? ''}'.trim().startsWith('https://') ? '${v ?? ''}'.trim() : '';

  static ({bool kahfi, bool pagi, bool petang, Map<String, int> jam, int menit}) _ingat() {
    final w = DateTime.fromMillisecondsSinceEpoch(L.kini(), isUtc: true).add(const Duration(hours: 7)), jam = jadwalLengkap(w, lokasiPondok), m = w.hour * 60 + w.minute, h = L.hariDari(L.today());
    return (kahfi: h == 5 || (h == 4 && m >= 18 * 60), pagi: m >= jam['Subuh']! - 10 && m < 9 * 60, petang: m >= jam['Ashar']! - 10 && m < jam['Maghrib']!, jam: jam, menit: m);
  }

  static String _tglLabel(String t) {
    final d = DateTime.parse('${t}T00:00:00Z');
    return '${fmtMasehi(d)} • ${fmtHijriah(d)}';
  }

  static final _kembar = <String, String>{};
  static List<Kabar> get semua {
    final i = _ingat();
    return L.ingat('kabar|${i.kahfi}${i.pagi}${i.petang}', () => _susun(i));
  }

  static Kabar? cari(String id) => [for (final x in semua) if (x.id == (_kembar[id] ?? id)) x].firstOrNull;

  static List<Kabar> _susun(({bool kahfi, bool pagi, bool petang, Map<String, int> jam, int menit}) w) {
    final o = <Kabar>[], hari = L.today();
    int pukul(String t, String j) => DateTime.parse('${t}T$j:00+07:00').millisecondsSinceEpoch;
    _kembar.clear();
    final khatam = <String, String>{};
    final setoran = [for (final r in _setoran) if (r['lulus'] == true) r]
      ..sort((a, b) => (_t(a) > 0 ? _t(a) : pukul('${a['tanggal'] ?? hari}', '12:00')).compareTo(_t(b) > 0 ? _t(b) : pukul('${b['tanggal'] ?? hari}', '12:00')));
    for (final r in setoran) {
      final juz = '${r['juz'] ?? ''}', batas = juz == '30' ? 345 : 300, tasmi = r['jenis'] == 'tasmi';
      if (!tasmi && !(r['jenis'] == 'ziyadah' && juz.isNotEmpty && _n(r['sesudah']) >= batas && _n(r['sebelum']) < batas)) continue;
      final s = santri('${r['santri']}');
      if (s == null) continue;
      final nama = '${s['nama']}', kelas = ada(s['kelas']) ? '${s['kelas']}' : '—', asrama = '${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'}', hq = '${L.halaqah(s['halaqah'])?['nama'] ?? ''}';
      final waktu = _t(r) > 0 ? _t(r) : pukul('${r['tanggal'] ?? hari}', '12:00');
      if (!tasmi) {
        final k = '${s['id']}|$juz';
        if (khatam.containsKey(k)) {
          _kembar['khatam-${r['id']}'] = khatam[k]!;
          continue;
        }
        khatam[k] = 'khatam-${r['id']}';
      }
      final fakta = [('Kelas', kelas), ('Asrama', asrama), ('Halaqah', hq), if (tasmi) ('Penguji', '${r['penguji'] ?? ''}'), if (tasmi) ('Nilai', '${r['nilai'] ?? ''}')];
      o.add(tasmi
          ? Kabar(id: 'tasmi-${r['id']}', tipe: 'tasmi', label: "Tasmi' lulus", rubrik: 'Prestasi Tahfidz', nama: nama, ayah: '${s['ayah'] ?? ''}', sid: '${s['id']}', waktu: waktu, juz: juz.isEmpty ? '—' : juz,
              judul: "MasyaAllah! $nama lulus Tasmi' Juz ${juz.isEmpty ? '—' : juz}",
              isi: "$nama (kelas $kelas, Asrama $asrama) telah menyelesaikan Tasmi' Juz ${juz.isEmpty ? '—' : juz} dan dinyatakan lulus${r['nilai'] != null ? ' dengan nilai ${r['nilai']}' : ''}. Mari ikut mendoakan agar Allah menjaga hafalannya dan memudahkan langkah berikutnya.",
              catatan: '${r['catatan'] ?? ''}', poster: _https(r['poster'] ?? r['lampiran']), fakta: [for (final f in fakta) if (f.$2.isNotEmpty && f.$2 != '—') f])
          : Kabar(id: 'khatam-${r['id']}', tipe: 'khatam', label: 'Selesai juz', rubrik: 'Prestasi Tahfidz', nama: nama, ayah: '${s['ayah'] ?? ''}', sid: '${s['id']}', waktu: waktu, juz: juz,
              judul: 'Alhamdulillah! $nama menyelesaikan hafalan Juz $juz',
              isi: "$nama telah menuntaskan seluruh hafalan Juz $juz. Semoga Allah memudahkan untuk menjaga hafalannya dan melanjutkan ke Tasmi'.", fakta: [for (final f in fakta) if (f.$2.isNotEmpty && f.$2 != '—') f]));
    }

    final awal = L.tglWib(mulaiKabar), tua = L.addDays(hari, -hariSimpan);
    void milad(String jenis, String id, String nama, String ayah, String md, {Dok? s, String tahun = '', String jabatan = ''}) {
      for (var y = int.parse(awal.substring(0, 4)); y <= int.parse(hari.substring(0, 4)); y++) {
        final d = '$y-$md', u = DateTime.tryParse('${d}T00:00:00Z');
        if (u == null || ymd(u) != d || d.compareTo(awal) < 0 || d.compareTo(hari) > 0 || d.compareTo(tua) < 0) continue;
        final umur = y - (int.tryParse(tahun) ?? y);
        o.add(Kabar(id: 'milad-$jenis-$id-$d', umur: umur > 0 && umur < 110 ? umur : 0, jabatan: jabatan, tipe: 'milad', label: d == hari ? 'Milad hari ini' : 'Milad', rubrik: 'Keluarga Besar', nama: nama, ayah: ayah, sid: s == null ? null : id, staf: s == null ? id : null, waktu: pukul(d, '06:00'),
            judul: d == hari ? 'Hari ini milad $nama' : 'Milad $nama',
            isi: 'Barakallahu fii umrik, $nama. ${doaMilad(jenis, nama)}',
            fakta: s == null ? const [] : [if (ada(s['kelas'])) ('Kelas', '${s['kelas']}'), if (L.asrama(s['asrama']) != null) ('Asrama', '${L.asrama(s['asrama'])!['nama']}')]));
      }
    }

    for (final s in _santri.values) {
      final md = _milad(s);
      final l = '${s['lahir'] ?? ''}', milikSendiri = !wali || Data.aktif?.id == '${s['id']}';
      if (md.isNotEmpty) milad('santri', '${s['id']}', '${s['nama']}', '${s['ayah'] ?? ''}', md, s: s, tahun: milikSendiri && l.length >= 4 ? l.substring(0, 4) : '');
    }
    for (final g in L.daftarStaf) {
      final t = '${ada(_profil[g['id']]?['tglLahir']) ? _profil[g['id']]!['tglLahir'] : g['tglLahir'] ?? g['lahir'] ?? ''}';
      if (g['id'] != 'admin' && g['nonaktif'] != true && RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(t)) {
        final p = L.peran(g);
        milad('staff', '${g['id']}', '${g['nama']}', '', t.substring(5), tahun: t.substring(0, 4), jabatan: L.namaPeran.entries.where((e) => e.key != 'admin' && e.key != 'server' && p.contains(e.key)).firstOrNull?.value ?? '');
      }
    }

    for (final p in L.all('pengumuman')) {
      if (!ada(p['judul']) || p['hapus'] == true) continue;
      const label = {'resmi': 'Informasi resmi', 'kegiatan': 'Kegiatan', 'pengingat': 'Pengingat', 'pengumuman': 'Pengumuman'};
      final tipe = const ['resmi', 'kegiatan', 'pengingat'].contains(p['kategori']) ? '${p['kategori']}' : 'pengumuman';
      o.add(Kabar(id: 'peng-${p['id']}', tipe: tipe, label: label[tipe]!, rubrik: 'Informasi Pondok', judul: '${p['judul']}', isi: '${p['isi'] ?? ''}', waktu: _t(p),
          poster: _https(ada(p['poster']) ? p['poster'] : p['lampiran']), link: _https(p['link']), tglLabel: _tglLabel(L.tglWib(_t(p))), resmi: true));
    }
    for (final a in L.all('album')) {
      if (_n(a['n']) < 1) continue;
      final t = '${a['teks'] ?? ''}'.trim(), baris = t.split('\n').first, satu = baris.length > 90 ? baris.substring(0, 90) : baris;
      o.add(Kabar(id: 'album-${a['id']}', tipe: 'album', album: '${a['id']}', label: 'Album', rubrik: _n(a['n']) > 1 ? 'Album kegiatan · ${a['n']} foto' : 'Foto kegiatan',
          judul: satu.isEmpty ? 'Kegiatan pondok' : satu, isi: t.substring(satu.length).trim(), waktu: _t(a)));
    }
    for (final a in L.all('alumniKabar')) {
      if (!ada(a['judul'])) continue;
      final foto = ada(a['foto']);
      o.add(Kabar(id: 'alumni-${a['id']}', tipe: foto ? 'album' : 'kegiatan', foto: [if (foto) '${a['foto']}'], label: 'Kabar alumni', rubrik: ada(a['lulus']) ? 'Alumni, lulus ${a['lulus']}' : 'Alumni',
          judul: '${a['judul']}', isi: '${a['isi'] ?? ''}', waktu: _t(a), tglLabel: _tglLabel(L.tglWib(_t(a))), resmi: !foto));
    }

    int jam(int m) => pukul(hari, '${'${m ~/ 60}'.padLeft(2, '0')}:${'${m % 60}'.padLeft(2, '0')}');
    void ingat(String jenis, String t, String judul, String isi, int waktu) =>
        o.add(Kabar(id: '$jenis-$t', tipe: 'pengingat', ingat: jenis, label: 'Pengingat', rubrik: 'Pengingat Ibadah', judul: judul, isi: isi, waktu: waktu, tglLabel: _tglLabel(t)));
    if (w.kahfi) {
      final jumat = L.hariDari(hari) == 5, j = jumat ? hari : L.addDays(hari, 1);
      ingat('kahfi', j, "Jum'at berkah: jangan lupa membaca Surah Al-Kahfi", 'Luangkan waktu membaca Surah Al-Kahfi dan perbanyak shalawat kepada Rasulullah.', jumat ? jam(w.jam['Subuh']!) : jam(18 * 60));
    }
    if (w.pagi) ingat('dzpagi', hari, 'Waktunya dzikir pagi', "Awali hari dengan dzikir pagi Al-Ma'tsurat, dari selepas Subuh hingga waktu Dhuha.", jam(w.jam['Subuh']! - 10) + 1);
    if (w.petang) ingat('dzpetang', hari, 'Waktunya dzikir petang', "Tutup hari dengan dzikir petang Al-Ma'tsurat, dari selepas Ashar hingga Maghrib.", jam(w.jam['Ashar']! - 10));

    final batas = [mulaiKabar, L.kini() - hariSimpan * _sehari].reduce((a, b) => a > b ? a : b);
    return [for (final x in o) if (x.waktu >= batas) x]..sort((a, b) => b.waktu.compareTo(a.waktu));
  }

  // ---------- pelaku ----------
  static String get saya => Data.aktif?.id ?? '';
  static bool get wali => Data.aktif?.wali ?? true;
  static bool get admin => !wali && L.peranSaya.contains('admin');
  static bool get pengurus => !wali && !(Data.aktif?.akunSaja ?? false) && L.peranSaya.any(const ['server', 'admin', 'mudir'].contains);

  static ({String nama, String peran, String idFoto, Dok? santri, Dok? staf}) pelaku(Object? o) {
    final id = '$o';
    if (id.startsWith('w_')) {
      final s = santri(id.substring(2));
      return (nama: 'Wali ${s?['nama'] ?? 'santri'}', peran: s == null ? 'Wali santri' : 'Wali santri · Kelas ${s['kelas'] ?? ''}', idFoto: 's_${id.substring(2)}', santri: s, staf: null);
    }
    const urut = [('yayasan', 'Yayasan'), ('mudir', 'Mudir'), ('wadir_tahfidz', 'Wadir'), ('wadir_kurikulum', 'Wadir'), ('wadir_kesantrian', 'Wadir'), ('admin', 'Admin'), ('server', 'Akun Server')];
    final st = L.staf(id), r = L.peran(st);
    return (nama: st == null ? 'Pengguna' : L.pendek(id), peran: urut.where((x) => r.contains(x.$1)).firstOrNull?.$2 ?? 'Ustadz', idFoto: id, santri: null, staf: st);
  }

  // ---------- Barakallah, simpan, bagikan ----------
  static Map<String, List<Dok>> _per(String kol, String kunci) => L.ingat('kabar-$kol', () {
        final m = <String, List<Dok>>{};
        for (final d in L.all(kol)) {
          (m['${d[kunci]}'] ??= []).add(d);
        }
        for (final l in m.values) {
          l.sort(_baruDulu);
        }
        return m;
      });
  static List<Dok> reaksi(String id) => _per('kabarReaksi', 'kabar')[id] ?? const [];
  static bool disukai(String id) => L.get('kabarReaksi', '${id}__$saya') != null;
  static Future<void> barakallah(String id, {bool paksa = false}) {
    final k = '${id}__$saya';
    if (!disukai(id)) return Simpan.tulis('kabarReaksi', k, {'kabar': id, 'oleh': saya, 'ts': DateTime.now().millisecondsSinceEpoch});
    return paksa ? Future.value() : Simpan.buang('kabarReaksi', k);
  }

  static int aksi(String id, String jenis) => (_per('kabarAksi', 'kabar')[id] ?? const []).where((a) => a['jenis'] == jenis).length;
  static Future<void> catatAksi(String id, String jenis) async {
    final k = '${id}__${saya}__$jenis';
    if (L.get('kabarAksi', k) == null) await Simpan.tulis('kabarAksi', k, {'kabar': id, 'oleh': saya, 'jenis': jenis, 'ts': DateTime.now().millisecondsSinceEpoch});
  }

  /// Tersimpan = catatan simpan milik akun ini, jadi sama di semua HP.
  static bool tersimpan(String id) => L.get('kabarAksi', '${id}__${saya}__simpan') != null;
  static List<Kabar> get daftarSimpan {
    final l = [for (final a in L.all('kabarAksi')) if (a['oleh'] == saya && a['jenis'] == 'simpan') a]..sort(_baruDulu);
    return [for (final a in l) if (cari('${a['kabar']}') case final Kabar x) x];
  }

  static Future<void> gantiSimpan(String id) => tersimpan(id) ? Simpan.buang('kabarAksi', '${id}__${saya}__simpan') : catatAksi(id, 'simpan');

  // ---------- komentar ----------
  static List<Dok> komentar(String id) => [for (final c in _per('kabarKomen', 'kabar')[id] ?? const <Dok>[]) if (tampil('${c['id']}', c['oleh'])) c]
    ..sort((a, b) => (a['sematkan'] == true) == (b['sematkan'] == true) ? _t(a).compareTo(_t(b)) : a['sematkan'] == true ? -1 : 1);
  static List<Dok> sukaKomentar(String id) => _per('komenSuka', 'komen')[id] ?? const [];
  static Future<void> gantiSukaKomentar(String id) {
    final k = '${id}__$saya';
    return L.get('komenSuka', k) != null ? Simpan.buang('komenSuka', k) : Simpan.tulis('komenSuka', k, {'komen': id, 'oleh': saya, 'ts': DateTime.now().millisecondsSinceEpoch});
  }

  static final _tautan = RegExp(r'(https?://|www\.|\.(com|id|net|org|co|xyz|ly|me)\b)', caseSensitive: false);

  /// Alasan komentar ditolak; null = boleh dikirim.
  static String? tolakKomentar(String t) => t.length > 300
      ? 'Komentar maksimal 300 huruf.'
      : _tautan.hasMatch(t)
          ? 'Komentar tidak boleh berisi tautan.'
          : tolakKasar(t);
  static String? tolakKasar(String t) => kataKasar(t) ? 'Ada kata yang tidak pantas. Ubah dulu kalimatnya.' : null;
  static Future<void> kirimKomentar(String id, String teks, String? balas) =>
      Simpan.baru('kabarKomen', 'k', {'kabar': id, 'oleh': saya, 'teks': teks, 'ts': DateTime.now().millisecondsSinceEpoch, if (balas != null) 'balas': balas});

  // ---------- disembunyikan dan lapor ----------
  static final _hp = <String, List<String>>{};
  static List<String> _baca(String j) => _hp['$j:$saya'] ??= () {
        try {
          return [for (final x in jsonDecode(Hp.teks('mq:kabar-$j:$saya') ?? '[]') as List) '$x'];
        } catch (_) {
          return <String>[];
        }
      }();
  static Future<void> _simpanHp(String j, List<String> l) async {
    _hp['$j:$saya'] = l;
    await Hp.tulis('mq:kabar-$j:$saya', l);
    L.segarkan();
  }

  static List<String> get akunSembunyi => pengurus ? const [] : _baca('sembunyi');

  /// Admin dan Mudir selalu melihat semuanya, karena mereka yang menindaklanjuti laporan.
  static bool tampil(String id, Object? oleh) => pengurus || !(_baca('lapor').contains(id) || _baca('sembunyi').contains('$oleh'));
  static Future<void> sembunyikan(String o, bool ya) => _simpanHp('sembunyi', [if (ya) o, for (final x in _baca('sembunyi')) if (x != o) x].take(200).toList());
  static Future<void> lapor({required String jenis, required String target, String kabar = '', String isi = '', String dari = '', required String alasan}) async {
    // tamu melapor tanpa akun: catatannya berakhiran nomor acak HP ini
    final tamu = Data.aktif == null, nama = tamu ? 'Tamu' : pelaku(saya).nama, ekor = tamu ? await Data.sesiTamu() : saya;
    await Simpan.tulis('laporIsi', '${jenis}_${target}__$ekor', {
      'jenis': jenis, 'target': target, 'kabar': kabar, 'isi': isi.length > 300 ? isi.substring(0, 300) : isi, 'dari': dari, 'alasan': alasan, //
      'oleh': tamu ? 'tamu' : saya, 'nama': nama.length > 80 ? nama.substring(0, 80) : nama, 'ts': DateTime.now().millisecondsSinceEpoch,
    });
    await _simpanHp('lapor', [target, for (final x in _baca('lapor')) if (x != target) x].take(300).toList());
  }

  // ---------- story ----------
  static bool sudahLihat(String id) => L.get('storyLihat', '${id}__$saya') != null;
  static List<({String oleh, List<Dok> l, bool baru})> get story => L.ingat('kabar-story', () {
        final g = <String, List<Dok>>{};
        for (final x in [...L.all('story')]..sort((a, b) => _t(a).compareTo(_t(b)))) {
          final o = '${x['oleh']}';
          if (!ada(x['foto']) || _n(x['exp']) <= L.kini() || (wali && (x['untuk'] != 'semua' || privat(o))) || !tampil('${x['id']}', o)) continue;
          (g[o] ??= []).add(x);
        }
        final l = [for (final e in g.entries) (oleh: e.key, l: e.value, baru: e.key == saya || e.value.any((x) => !sudahLihat('${x['id']}')))];
        return l
          ..sort((a, b) => a.oleh == saya
              ? -1
              : b.oleh == saya
                  ? 1
                  : a.baru != b.baru
                      ? (a.baru ? -1 : 1)
                      : _t(b.l.last).compareTo(_t(a.l.last)));
      });
  static bool get simpanBerkas => _blaze;
  static bool get _blaze => (L.get('kalender', 'setelan')?['blaze']) == true;
  static Dok _hapus(int ms) => _blaze ? {'hapusPada': Timestamp.fromMillisecondsSinceEpoch(ms)} : const {};
  static Future<void> lihatStory(String id, {bool? suka}) async {
    final k = '${id}__$saya', lama = L.get('storyLihat', k);
    if (lama != null && suka == null) return;
    final ts = lama == null ? DateTime.now().millisecondsSinceEpoch : _t(lama);
    await Simpan.tulis('storyLihat', k, {'story': id, 'oleh': saya, 'ts': ts, 'suka': suka ?? false, if (lama?['hapusPada'] != null) 'hapusPada': lama!['hapusPada'] else ..._hapus(ts + 2 * _sehari)});
  }

  static Future<void> bagikanStory(String foto, String teks, String untuk, List<String> santri, {String? id, bool video = false}) {
    final ts = DateTime.now().millisecondsSinceEpoch, habis = ts + _sehari;
    return Simpan.baru('story', 'st', id: id, {'oleh': saya, 'foto': foto, if (video) 'tipe': 'video', 'teks': teks.length > 200 ? teks.substring(0, 200) : teks, 'untuk': untuk, 'ts': ts, 'exp': habis, ..._hapus(habis + 3600000), if (santri.isNotEmpty) 'santri': santri});
  }

  static Future<void> bagikanAlbum(List<String> foto, String teks, List<String> santri) async {
    final ts = DateTime.now().millisecondsSinceEpoch, t = teks.trim();
    await Simpan.sekali('al', [t, santri, foto], (id) async {
      for (final (i, f) in foto.indexed) {
        await Simpan.tulis('albumFoto', '${id}_$i', {'album': id, 'i': i, 'foto': f, 'ts': ts});
      }
      await Simpan.tulis('album', id, {'oleh': saya, 'teks': t.length > 2200 ? t.substring(0, 2200) : t, 'n': foto.length, 'ts': ts, if (santri.isNotEmpty) 'santri': santri});
    });
  }

  static final _album = <String, Future<List<String>>>{};

  /// Foto album dibaca saat postingnya tampil, bukan semuanya sekaligus.
  static Future<List<String>> fotoAlbum(String id) => _album[id] ??= () async {
        try {
          final l = await Data.cari('albumFoto', 'album', [id])..sort((a, b) => _n(a['i']).compareTo(_n(b['i'])));
          return [for (final f in l) if (ada(f['foto'])) '${f['foto']}'];
        } catch (_) {
          _album.remove(id);
          rethrow;
        }
      }();
  static Future<void> hapusAlbum(String id) async {
    for (final f in await Data.cari('albumFoto', 'album', [id])) {
      await Simpan.buang('albumFoto', '${f['id']}');
    }
    await Simpan.buang('album', id);
    _album.remove(id);
  }

  // ---------- Momen Ananda ----------
  static List<({String jenis, String id, String oleh, String foto, int n, int ts})> momen(String sid) {
    final batas = L.kini() - 30 * _sehari;
    bool ditandai(Dok x) => x['santri'] is List && (x['santri'] as List).contains(sid);
    return [
      for (final x in L.all('story'))
        if (ditandai(x) && x['untuk'] == 'semua' && _n(x['exp']) > L.kini()) (jenis: 'story', id: '${x['id']}', oleh: '${x['oleh']}', foto: '${x['foto'] ?? ''}', n: 1, ts: _t(x)),
      for (final x in L.all('album'))
        if (ditandai(x) && _t(x) >= batas) (jenis: 'album', id: '${x['id']}', oleh: '${x['oleh']}', foto: '', n: _n(x['n']).toInt(), ts: _t(x)),
    ]..sort((a, b) => b.ts.compareTo(a.ts));
  }

  // ---------- aktivitas dan tanda baru ----------
  static int _bacaWaktu(String k) => int.tryParse(Hp.teks('$k:$saya') ?? '') ?? 0;
  static Future<void> tandaiDilihat() => Hp.tulis('mq:kabarLihat:$saya', '${DateTime.now().millisecondsSinceEpoch}');
  /// Titik merah di tab Kabar: ada pengumuman, album, atau story orang lain sesudah kunjungan terakhir. Hanya membaca yang terbaru.
  static Future<bool> adaBaru() async {
    final lihat = _bacaWaktu('mq:kabarLihat');
    try {
      final r = await Future.wait([for (final k in ['pengumuman', 'album', if (!wali) 'story']) Data.terbaru(k, 'ts', 1)]);
      return r.any((l) => l.isNotEmpty && l.first['oleh'] != saya && _t(l.first) > lihat);
    } catch (_) {
      return false;
    }
  }

  static int get aktivitasDilihat => _bacaWaktu('mq:aktLihat');
  static Future<void> tandaiAktivitas() => Hp.tulis('mq:aktLihat:$saya', '${DateTime.now().millisecondsSinceEpoch}');
  static List<({int ts, String oleh, String teks, String? kabar, bool story})> aktivitasSaya() {
    final batas = L.kini() - 30 * _sehari, milik = {for (final c in L.all('kabarKomen')) if (c['oleh'] == saya) '${c['id']}'};
    return [
      for (final c in L.all('kabarKomen'))
        if (milik.contains(c['balas']) && c['oleh'] != saya && _t(c) > batas) (ts: _t(c), oleh: '${c['oleh']}', teks: 'membalas komentar Anda: ${c['teks']}', kabar: '${c['kabar']}', story: false),
      for (final x in L.all('komenSuka'))
        if (milik.contains(x['komen']) && x['oleh'] != saya && _t(x) > batas)
          (ts: _t(x), oleh: '${x['oleh']}', teks: 'menyukai komentar Anda: ${L.get('kabarKomen', '${x['komen']}')?['teks'] ?? ''}', kabar: '${L.get('kabarKomen', '${x['komen']}')?['kabar'] ?? ''}', story: false),
      for (final v in L.all('storyLihat'))
        if (v['suka'] == true && v['oleh'] != saya && L.get('story', '${v['story']}')?['oleh'] == saya) (ts: _t(v), oleh: '${v['oleh']}', teks: 'menyukai story Anda', kabar: null, story: true),
    ]..sort((a, b) => b.ts.compareTo(a.ts));
  }

  static List<({int ts, String oleh, String teks, String? kabar, bool story})> aktivitasSemua() {
    final batas = L.kini() - 14 * _sehari;
    return [
      for (final x in L.all('kabarReaksi')) if (_t(x) > batas) (ts: _t(x), oleh: '${x['oleh']}', teks: 'memberi Barakallah', kabar: '${x['kabar']}', story: false),
      for (final x in L.all('kabarKomen'))
        if (_t(x) > batas && tampil('${x['id']}', x['oleh'])) (ts: _t(x), oleh: '${x['oleh']}', teks: '${x['balas'] != null ? 'membalas' : 'berkomentar'}: ${x['teks']}', kabar: '${x['kabar']}', story: false),
    ]..sort((a, b) => b.ts.compareTo(a.ts));
  }

  static int get aktivitasBaru => aktivitasSaya().where((a) => a.ts > aktivitasDilihat).length;
}

// Dicocokkan per kata utuh, supaya nama orang dan kata biasa yang mengandung potongannya tidak ikut tertolak.
final _kasar = '''anjing anjir anjrit asu babi bajingan bangsat bangsad brengsek keparat kampret goblok goblog tolol idiot bego dungu tai taik kontol kntl memek mmk pepek jembut ngentot entot ngewe ewe itil titit peler
lonte perek pelacur jablay sundal jancok jancuk cuk dancok cok pantek pukimak puki kimak bokep porno sange coli ngocok bacot sialan
fuck fucking shit bitch asshole bastard dick pussy porn sex slut nigger judol gacor togel'''
    .split(RegExp(r'\s+'))
    .toSet();
const _angka = {'0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', r'$': 's'};
const _aksen = {'á': 'a', 'à': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i', 'ó': 'o', 'ò': 'o', 'ô': 'o', 'ö': 'o', 'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u'};
bool kataKasar(String teks) {
  final t = teks.toLowerCase().split('').map((c) => _aksen[c] ?? c).join();
  return t.split(RegExp(r'[^a-z0-9@$]+')).any((k) {
    if (k.isEmpty || RegExp(r'^\d+$').hasMatch(k)) return false;
    final h = k.split('').map((c) => _angka[c] ?? c).join();
    return _kasar.contains(h) || _kasar.contains(h.replaceAllMapped(RegExp(r'(.)\1+'), (m) => m[1]!));
  });
}
