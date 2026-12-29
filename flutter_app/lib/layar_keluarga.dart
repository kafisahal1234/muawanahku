// Main bersama keluarga (src/kuis_keluarga.js): 2 sampai 4 orang bergantian di satu HP, tiap pemain memilih soalnya sendiri.
// Yang dihitung hasil bersama, tidak ada yang kalah. Nama pemain hanya disimpan di HP ini.
import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'bagian_kuis.dart';
import 'hp.dart';
import 'kebun.dart';
import 'kuis.dart';
import 'layar_kuis.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const _kunci = 'mq:kuis-keluarga', _soal = 4, _warna = [0xFF0E6B5D, 0xFFB5476B, 0xFF2F7FC1, 0xFFA2561C];
const _awal = [('Ayah', 'dewasa'), ('Ibu', 'dewasa'), ('Kakak', 'remaja'), ('Adik', 'anak')];

class _Pemain {
  _Pemain(this.n, this.g, this.w);
  final String n, g;
  final Color w;
  int ok = 0;
}

class LayarKeluarga extends StatelessWidget {
  const LayarKeluarga({super.key, this.benih});
  final int? benih;

  @override
  Widget build(BuildContext context) => MuatKuis(judul: 'Main bersama keluarga', warna: const Color(0xFF2F6F8F), isi: (_) => _Keluarga(benih));
}

class _Keluarga extends StatefulWidget {
  const _Keluarga(this.benih);
  final int? benih;

  @override
  State<_Keluarga> createState() => _KeluargaState();
}

class _KeluargaState extends State<_Keluarga> {
  late final List<(TextEditingController, String)> l = [for (final (n, g) in _baca()) (TextEditingController(text: n), g)];
  final lepas = <TextEditingController>[];
  List<_Pemain> p = const [];
  List<(int, SoalKuis)> urut = const [];
  List<JawabKuis?> jw = const [];
  int i = 0, poin = 0;
  String fase = 'siap', naik = '';
  Timer? _t;
  final gulir = ScrollController();

  static List<(String, String)> _baca() {
    try {
      final l = [for (final x in (jsonDecode(Hp.teks(_kunci) ?? '') as List).cast<Map>()) ('${x['n']}', '${x['g']}')];
      if (l.length >= 2 && l.length <= 4 && l.every((x) => modeKuis.any((m) => m.id == x.$2))) return l;
    } catch (_) {
      // belum pernah disimpan
    }
    return [..._awal];
  }

  @override
  void dispose() {
    _t?.cancel();
    for (final c in [...l.map((x) => x.$1), ...lepas]) {
      c.dispose();
    }
    gulir.dispose();
    super.dispose();
  }

  void _mulai() {
    final sd = widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff, pakai = <String>{};
    p = [for (final (k, (c, g)) in l.indexed) _Pemain(c.text.trim().replaceAll(RegExp(r'\s+'), ' ').isEmpty ? 'Pemain ${k + 1}' : c.text.trim().replaceAll(RegExp(r'\s+'), ' '), g, Color(_warna[k]))];
    Hp.tulis(_kunci, jsonEncode([for (final x in p) {'n': x.n, 'g': x.g}]));
    final per = [
      for (final (k, x) in p.indexed)
        [
          for (final b in [sd + k * 977, sd + k * 977 + 31]) ...susunSoal('campur', 0, b, mode: x.g, jumlah: _soal + 3)
        ].where((q) => pakai.add(q.kunci)).take(_soal).toList()
    ];
    urut = [for (var r = 0; r < _soal; r++) for (var k = 0; k < p.length; k++) if (r < per[k].length) (k, per[k][r])];
    jw = List.filled(urut.length, null);
    i = poin = 0;
    naik = '';
    SuaraKuis.bunyi('pilih');
    _giliran();
  }

  void _ke(String f) {
    setState(() => fase = f);
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  void _giliran() {
    _ke('giliran');
    _t = Timer(const Duration(milliseconds: 350), () => SuaraKuis.bicara('Giliran berikutnya!'));
  }

  void _berhenti() {
    _t?.cancel();
    SuaraKuis.hentiAyat();
    _ke('siap');
  }

  void _jawab(JawabKuis j) {
    if (jw[i] != null) return;
    final (k, q) = urut[i];
    setState(() {
      jw[i] = j;
      if (j.ok) {
        p[k].ok++;
        poin += 10;
      }
    });
    SuaraKuis.getar(!j.ok);
    if (j.ok) {
      SuaraKuis.bunyi('benar', min(5, p[k].ok));
      SuaraKuis.ada(q.sebut) ? SuaraKuis.bicara(q.sebut, 350) : SuaraKuis.sorakBenar(1);
    } else {
      SuaraKuis.bunyi('salah');
      SuaraKuis.semangat();
    }
  }

  void _lanjut() {
    SuaraKuis.hentiAyat();
    SuaraKuis.bunyi('ketuk');
    if (i < urut.length - 1) {
      i++;
      return _giliran();
    }
    naik = MainKuis.catatMain(poin);
    MainKuis.catatMisi('g');
    MainKuis.klaimMisi();
    _ke('hasil');
  }

  List<String> get _ruas => [for (final (k, j) in jw.indexed) j != null ? (j.ok ? 'ok' : 'no') : k == i ? 'kini' : ''];
  Widget _wajah(String g, double s) => SvgPicture.string(svgMode(g), width: s, height: s, excludeFromSemantics: true);

  @override
  Widget build(BuildContext context) => switch (fase) { 'siap' => _siapkan(), 'giliran' => _layarGiliran(), 'hasil' => _hasil(), _ => _main() };

  Widget _siapkan() => RangkaKuis(
        judul: 'Main bersama keluarga',
        warna: const Color(0xFF2F6F8F),
        lagu: 'rumah',
        kunciIsi: const Key('keluarga'),
        atas: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Siapa saja yang main?', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)), SizedBox(height: 4), Text('HP diberikan bergantian. Tiap orang menjawab $_soal soal pilihannya.', style: TextStyle(fontSize: 15.5, height: 1.45))]),
        isi: [
          for (final (k, (c, g)) in l.indexed)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), border: Border(left: BorderSide(color: Color(_warna[k]), width: 6))),
              child: Column(children: [
                Row(children: [
                  _wajah(g, 48),
                  const SizedBox(width: 10),
                  Expanded(child: TextField(key: Key('nama-$k'), controller: c, maxLength: 14, decoration: InputDecoration(labelText: 'Nama pemain ${k + 1}', counterText: ''))),
                  if (l.length > 2)
                    IconButton(
                        tooltip: 'Hapus pemain ${k + 1}',
                        onPressed: () => setState(() => lepas.add(l.removeAt(k).$1)),
                        icon: const Icon(Icons.close)),
                ]),
                const SizedBox(height: 10),
                Wrap(spacing: 7, runSpacing: 4, children: [for (final m in modeKuis) ChoiceChip(key: Key('soal-$k-${m.id}'), label: Text(m.n), showCheckmark: false, selected: g == m.id, onSelected: (_) => setState(() => l[k] = (c, m.id)))]),
              ]),
            ),
          if (l.length < 4)
            TextButton.icon(
                key: const Key('tambah-pemain'),
                onPressed: () => setState(() {
                      final (n, g) = _awal.where((a) => !l.any((x) => x.$1.text == a.$1)).firstOrNull ?? ('', 'anak');
                      l.add((TextEditingController(text: n), g));
                    }),
                icon: const Icon(Icons.add),
                label: const Text('Tambah pemain'),
                style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52))),
          const SizedBox(height: 6),
          TombolKuis('Mulai main', key: const Key('keluarga-mulai'), ketuk: _mulai),
          const Padding(padding: EdgeInsets.only(top: 14), child: Text('Nama hanya disimpan di HP ini.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13.5, color: Warna.redup))),
        ],
      );

  Widget _layarGiliran() {
    final x = p[urut[i].$1];
    return RangkaKuis(
      judul: 'Main bersama keluarga',
      warna: x.w,
      kembali: _berhenti,
      ruas: _ruas,
      atas: Padding(
        padding: const EdgeInsets.symmetric(vertical: 34),
        child: Column(children: [
          _wajah(x.g, 140),
          const SizedBox(height: 14),
          const Text('Giliran', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600)),
          Text(x.n, key: const Key('giliran'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 38, height: 1.2, fontWeight: FontWeight.w900)),
          const SizedBox(height: 24),
          TombolKuis('Siap', key: const Key('keluarga-siap'), ketuk: () {
            SuaraKuis.bunyi('ketuk');
            _ke('main');
            final q = urut[i].$2;
            _t = Timer(const Duration(milliseconds: 450), () => SuaraKuis.bicara(q.ucap ?? q.t));
          }),
        ]),
      ),
      isi: const [],
    );
  }

  Widget _main() {
    final (k, q) = urut[i];
    final x = p[k], j = jw[i];
    return RangkaKuis(
      judul: 'Giliran ${x.n}',
      warna: x.w,
      gulir: gulir,
      kembali: _berhenti,
      ruas: _ruas,
      atas: TanyaKuis(q, sudah: j != null),
      isi: [KeyedSubtree(key: ValueKey('$i${q.kunci}'), child: JawabanKuis(q: q, jw: j, jawab: _jawab))],
      bawah: j == null ? null : KakiKuis(ok: j.ok, judul: j.ok ? pujiKuis(i, 1) : 'Belum tepat', kanan: j.ok ? '+10 poin' : '', isi: q.j.isNotEmpty ? q.j : !j.ok && q.k == 'p' ? 'Jawabannya ditandai hijau.' : '', sumber: q.s, teksLanjut: i < urut.length - 1 ? 'Giliran berikutnya' : 'Lihat hasil', lanjut: _lanjut),
    );
  }

  Widget _hasil() {
    final n = jw.where((j) => j?.ok ?? false).length, t = urut.length, b = n >= t * .85 ? 3 : n >= t * .6 ? 2 : 1;
    int per(int k) => urut.where((x) => x.$1 == k).length;
    return RangkaKuis(
      judul: 'Hasil keluarga',
      warna: const Color(0xFF2F6F8F),
      kembali: _berhenti,
      gulir: gulir,
      kunciIsi: const Key('keluarga-hasil'),
      atas: Column(children: [
        RayakanKuis(b, naik: naik.isNotEmpty),
        Pohon('rukun', bt: [3, 3, b, b, b], lebar: 130),
        Text('$n dari $t benar', style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800)),
        Text('${n == t ? 'MasyaAllah, semua soal terjawab benar.' : 'Dikerjakan bersama-sama. Alhamdulillah.'} +$poin poin', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, height: 1.4)),
      ]),
      isi: [
        if (naik.isNotEmpty) kabarNaik('Naik pangkat: ', naik),
        for (final (k, x) in p.indexed)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(20)),
            child: Row(children: [
              _wajah(x.g, 42),
              const SizedBox(width: 10),
              Expanded(child: Text(x.n, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))),
              for (var y = 0; y < per(k); y++) Container(width: 14, height: 14, margin: const EdgeInsets.only(left: 5), decoration: BoxDecoration(shape: BoxShape.circle, color: y < x.ok ? x.w : Warna.rel)),
              const SizedBox(width: 12),
              Text('${x.ok}/${per(k)}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
            ]),
          ),
        const BarisJuaraKuis(),
        const SizedBox(height: 14),
        TombolKuis('Main lagi', key: const Key('keluarga-lagi'), ketuk: _berhenti),
        TextButton(onPressed: () => Navigator.pop(context), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Kembali ke Games Islami')),
      ],
    );
  }
}
