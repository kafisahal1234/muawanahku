// Percakapan Asisten AI: yang sedang berjalan dan riwayatnya di HP ini. Jawaban tetap diteruskan walau layarnya ditutup.
// Percakapan yang memuat pelanggaran, izin, atau biodata TIDAK pernah ditulis ke HP; semuanya hilang saat keluar akun (Data.keluar).
import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'ai.dart';
import 'ai_alat.dart';
import 'ai_konteks.dart';
import 'data.dart';
import 'hp.dart';
import 'tahfidz.dart';

class PesanAi {
  PesanAi(this.saya, this.teks, {this.galat = false, this.berhenti = false, this.umpan = ''});
  final bool saya, galat, berhenti;
  final String teks;
  String umpan;

  Map<String, Object?> keJson() => {'s': saya, 't': teks, if (galat) 'g': true, if (berhenti) 'b': true, if (umpan.isNotEmpty) 'u': umpan};
  static PesanAi dari(Map<dynamic, dynamic> m) => PesanAi(m['s'] == true, '${m['t']}', galat: m['g'] == true, berhenti: m['b'] == true, umpan: '${m['u'] ?? ''}');
}

class RiwayatAi {
  RiwayatAi(this.id, this.judul, this.ts, this.pesan, {this.rahasia = false});
  final String id, judul;
  final int ts;
  final List<PesanAi> pesan;
  final bool rahasia;
}

class Obrolan extends ChangeNotifier {
  Obrolan._();
  static final i = Obrolan._();
  static const kunci = 'mk_ai_obrolan', maks = 20;

  String? _akun;
  String id = '', tahap = '';
  bool sibuk = false, _rahasia = false, _henti = false;
  int _ke = 0;
  final pesan = <PesanAi>[], riwayat = <RiwayatAi>[];

  /// Jawaban yang sedang mengalir; hanya bagian ini yang digambar ulang.
  final mengalir = ValueNotifier('');

  /// Dipanggil saat layar dibuka. Akun lain di HP yang sama tidak melihat percakapan akun sebelumnya.
  void muat() {
    final a = Data.aktif?.id;
    if (_akun == a) return;
    _akun = a;
    _ke++;
    sibuk = false;
    riwayat.clear();
    _kosong();
    final d = Hp.peta(kunci);
    if (d['akun'] == a && d['isi'] is List) {
      for (final x in d['isi'] as List) {
        if (x case {'id': final String id, 'judul': final String j, 'ts': final num ts, 'p': final List p}) riwayat.add(RiwayatAi(id, j, ts.toInt(), [for (final m in p) PesanAi.dari(m as Map)]));
      }
    }
  }

  void _kosong() {
    id = '';
    tahap = '';
    mengalir.value = '';
    pesan.clear();
    _rahasia = false;
  }

  void _tulis() {
    final l = [for (final r in riwayat) if (!r.rahasia) {'id': r.id, 'judul': r.judul, 'ts': r.ts, 'p': [for (final p in r.pesan) p.keJson()]}];
    while (l.isNotEmpty && jsonEncode(l).length > 200000) {
      l.removeLast(); // simpanan kecil: yang terlama dilepas
    }
    Hp.tulis(kunci, l.isEmpty ? null : {'akun': _akun, 'isi': l});
  }

  void _simpan() {
    riwayat.removeWhere((r) => r.id == id);
    final u = pesan.where((p) => p.saya).firstOrNull;
    if (u != null) {
      final j = u.teks.replaceAll(RegExp(r'\s+'), ' ');
      riwayat.insert(0, RiwayatAi(id, j.length > 70 ? '${j.substring(0, 70)}…' : j, Data.sekarang().millisecondsSinceEpoch, [...pesan], rahasia: _rahasia));
      if (riwayat.length > maks) riwayat.removeRange(maks, riwayat.length);
    }
    _tulis();
  }

  void baru() {
    _ke++;
    sibuk = false;
    _kosong();
    notifyListeners();
  }

  void bukaRiwayat(RiwayatAi r) {
    baru();
    id = r.id;
    pesan.addAll(r.pesan);
    _rahasia = r.rahasia;
    notifyListeners();
  }

  void hapus(RiwayatAi? r) {
    if (r == null) {
      riwayat.clear();
    } else {
      riwayat.remove(r);
    }
    _tulis();
    r == null || r.id == id ? baru() : notifyListeners();
  }

  void henti() => _henti = true;

  /// Menarik pertanyaan terakhir untuk diubah.
  String? tarik() {
    final k = pesan.lastIndexWhere((p) => p.saya);
    if (k < 0 || sibuk) return null;
    final t = pesan[k].teks;
    pesan.removeRange(k, pesan.length);
    _simpan();
    notifyListeners();
    return t;
  }

  Future<void> ulangi() async {
    final t = tarik();
    if (t != null) await tanya(t);
  }

  void nilai(PesanAi p, String umpan, {String alasan = '', String catatan = ''}) {
    p.umpan = umpan;
    _simpan();
    notifyListeners();
    String potong(String t, int n) => t.length > n ? t.substring(0, n) : t;
    final k = pesan.indexOf(p), soal = k > 0 ? pesan[k - 1].teks : '';
    Simpan.tulis('umpanAI', idBaru('u'), {'nilai': umpan, 'tanya': potong(soal, 1500), 'jawab': potong(p.teks, 4000), 'alasan': alasan, 'catatan': potong(catatan, 1000), 'oleh': Data.aktif!.id, 'peran': 'staf', 'ts': Data.sekarang().millisecondsSinceEpoch, 'selesai': umpan == 'naik'})
        .catchError((Object e) => debugPrint('umpan: $e'));
  }

  Future<void> tanya(String soal) async {
    final t = soal.trim();
    if (t.isEmpty || sibuk) return;
    final ke = ++_ke;
    bool lama() => ke != _ke;
    sibuk = true;
    _henti = false;
    if (id.isEmpty) id = idBaru('c');
    final sebelum = [for (final p in pesan) if (!p.galat && p.teks.isNotEmpty) (saya: p.saya, teks: p.teks)];
    pesan.add(PesanAi(true, t));
    mengalir.value = '';
    tahap = 'Menyusun jawaban…';
    notifyListeners();
    PesanAi jawab;
    try {
      if (await Ai.cekJatah() <= 0) throw GagalAi('Jatah $jatahAi pertanyaan hari ini sudah habis. Besok bisa bertanya lagi.');
      await Ai.pakaiJatah();
      if (lama()) return;
      await Toko.i.siapkan(const ['kalender', 'jadwal', 'halaqahEdit', 'asramaEdit', 'staffEdit', 'santriEdit']);
      final alir = Stopwatch()..start();
      bacaanRahasia = false;
      final h = await Ai.tanya(
        sistem: sistemAi(),
        riwayat: sebelum.length > 8 ? sebelum.sublist(sebelum.length - 8) : sebelum,
        soal: t,
        cepat: sebelum.isEmpty && !kataData.hasMatch(t),
        teks: (s) {
          if (lama() || (alir.elapsedMilliseconds < 90 && mengalir.value.isNotEmpty)) return; // tidak digambar tiap potongan: ringan di HP kecil
          alir.reset();
          mengalir.value = s;
        },
        tahap: (s) {
          if (lama()) return;
          tahap = s;
          notifyListeners();
        },
        henti: () => _henti || lama(),
      );
      jawab = h.isNotEmpty
          ? PesanAi(false, h, berhenti: _henti)
          : _henti
              ? PesanAi(false, '_Jawaban dihentikan._', berhenti: true)
              : PesanAi(false, 'Maaf, AI tidak memberi jawaban. Coba ubah pertanyaannya.', galat: true);
    } catch (e) {
      debugPrint('obrolan: $e');
      jawab = PesanAi(false, pesanGalatAi(e), galat: true);
    }
    if (lama()) return;
    _rahasia = _rahasia || bacaanRahasia;
    pesan.add(jawab);
    sibuk = false;
    tahap = '';
    mengalir.value = '';
    _simpan();
    notifyListeners();
  }

  @visibleForTesting
  void ulangUji() {
    _akun = null;
    baru();
    riwayat.clear();
  }
}
