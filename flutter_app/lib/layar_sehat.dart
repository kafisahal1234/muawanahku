// Layar cek kesehatan bulanan: daftar, rekap, isian satu santri, dan rekap angka untuk Mudir & Yayasan (src/cek_sehat.js).

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'material.dart';
import 'panel.dart';
import 'pilih_santri.dart';
import 'riwayat.dart' show kolInduk;
import 'sehat.dart';
import 'tema.dart';

const _kol = [...kolInduk, 'cekSehat', 'rekapPimpinan'];
const _nada = {'merah': 'red', 'kuning': 'gold', 'hijau': 'green'};
int _pct(int a, int b) => b == 0 ? 0 : (a / b * 100).round();
List<(String, String, String)> _bulan() => [for (var i = 0; i < 12; i++) (bulanGeser(bulanIni(), -i), labelBulan(bulanGeser(bulanIni(), -i)), '')];
String _ringkas(Dok r) => 'BB ${fmtSehat(angkaSehat(r['bb']))} kg · TB ${fmtSehat(angkaSehat(r['tb']))} cm · IMT ${fmt1(imtDari(angkaSehat(r['bb']), angkaSehat(r['tb'])))}';

class LayarCekSehat extends StatefulWidget {
  const LayarCekSehat({super.key, this.asrama, this.tab = 'daftar'});
  final String? asrama;
  final String tab;

  @override
  State<LayarCekSehat> createState() => _LayarCekSehatState();
}

class _LayarCekSehatState extends State<LayarCekSehat> {
  late String asr = widget.asrama ?? 'all';
  late String tab = widget.tab;
  String b = bulanIni(), saring = 'semua';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Cek Kesehatan Bulanan',
        bantuan: 'cekSehat',
        kol: _kol,
        sub: () => '${labelBulan(b)}${rekapSehatSaja ? ' · rekap' : asr == 'all' ? '' : ' · Asrama ${L.asrama(asr)?['nama'] ?? ''}'}',
        kunciIsi: const Key('sehat-isi'),
        bawah: () => bolehLihatSehat ? DeretPilih<String>(diKepala: true, isi: const [('daftar', 'Daftar santri'), ('rekap', 'Rekap')], nilai: tab, pilih: (v) => setState(() => tab = v)) : null,
        isi: (context) {
          final pilihBulan = IsianPilihan(label: 'Bulan', nilai: b, isi: _bulan(), pilih: (v) => setState(() => b = v));
          if (rekapSehatSaja) return [pilihBulan, ..._pimpinan()];
          if (!bolehLihatSehat) return const [Keadaan('Akun ini tidak memegang cek kesehatan santri.', ikon: Icons.favorite_border)];
          final semua = santriSehat(), asrama = [for (final a in L.daftarAsrama) if (semua.any((s) => s['asrama'] == a['id'])) a];
          final list = [for (final s in semua) if (asr == 'all' || s['asrama'] == asr) s]..sort((x, y) => '${x['nama']}'.compareTo('${y['nama']}'));
          final rk = rekapSehat(list, b);
          return [
            if (asrama.length > 1)
              DuaKolom(pilihBulan, IsianPilihan(label: 'Asrama', nilai: asr, isi: [('all', 'Semua asrama', ''), for (final a in asrama) ('${a['id']}', '${a['nama']}', 'Pondok ${a['pondok']}')], pilih: (v) => setState(() => asr = v)))
            else
              pilihBulan,
            ...tab == 'daftar' ? _daftar(rk) : _rekap(list, rk, asrama),
            const Catatan('$catatanTanda Kategori IMT dibaca menurut umur dan jenis kelamin (acuan WHO 2007).'),
          ];
        },
      );

  List<Widget> _daftar(({String b, List<BarisSehat> baris, List<BarisSehat> dicek, List<BarisSehat> belum, List<BarisSehat> ditandai, Map<String, int> tanda, Map<String, int> kat}) rk) {
    final lewat = b.compareTo(bulanIni()) < 0, l = saring == 'belum' ? rk.belum : saring == 'tanda' ? rk.ditandai : rk.baris;
    return [
      Kartu(anak: [DeretAngka([('Sudah dicek', '${rk.dicek.length}/${rk.baris.length}', 'santri', null), ('Perlu perhatian', '${rk.ditandai.length}', 'santri', rk.ditandai.any((x) => x.nada == 'merah') ? 'red' : rk.ditandai.isNotEmpty ? 'gold' : null), (lewat ? 'Tidak dicek' : 'Belum dicek', '${rk.belum.length}', 'santri', lewat && rk.belum.isNotEmpty ? 'gold' : null)])]),
      Padding(padding: const EdgeInsets.only(bottom: 12), child: DeretPilih<String>(isi: [('semua', 'Semua'), ('belum', '${lewat ? 'Tidak' : 'Belum'} dicek (${rk.belum.length})'), ('tanda', 'Perhatian (${rk.ditandai.length})')], nilai: saring, pilih: (v) => setState(() => saring = v))),
      if (l.isEmpty)
        Keadaan(saring == 'belum' ? 'Semua santri sudah dicek.' : saring == 'tanda' ? 'Tidak ada santri yang perlu perhatian.' : 'Belum ada santri.', ikon: Icons.check)
      else
        Kartu(anak: [
          for (final x in l.take(200))
            BarisDaftar(
              key: Key('sehat-${x.s['id']}'),
              judul: '${x.s['nama']}',
              ket: 'Kelas ${x.s['kelas'] ?? '—'} · ${L.asrama(x.s['asrama'])?['nama'] ?? ''}${x.r == null ? '' : '\n${_ringkas(x.r!)}'}${x.t.isEmpty ? '' : '\n${x.t.map((k) => tandaSehat[k]!.$1).join(' · ')}'}',
              kanan: x.r == null ? Pil(lewat ? 'Tidak dicek' : 'Belum dicek', nada: 'muted') : Pil(x.nada.isEmpty ? 'Sudah dicek' : 'Perhatian', nada: _nada[x.nada] ?? 'green'),
              ketuk: () => buka<void>(context, LayarIsiSehat(sid: '${x.s['id']}', bulan: b)),
            ),
        ]),
    ];
  }

  List<Widget> _rekap(List<Dok> list, ({String b, List<BarisSehat> baris, List<BarisSehat> dicek, List<BarisSehat> belum, List<BarisSehat> ditandai, Map<String, int> tanda, Map<String, int> kat}) rk, List<Dok> asrama) {
    if (list.isEmpty) return const [Keadaan('Belum ada santri.')];
    final lalu = rekapSehat(list, bulanGeser(b, -1)), pDicek = _pct(rk.dicek.length, list.length), pLalu = lalu.dicek.isEmpty ? null : _pct(lalu.dicek.length, list.length), merah = rk.ditandai.where((x) => x.nada == 'merah').length;
    String banding(int n, int m) => n == m ? 'sama dengan bulan lalu' : 'bulan lalu $m santri';
    return [
      Kartu(anak: [DeretAngka([('Sudah dicek', '$pDicek%', pLalu == null ? '${rk.dicek.length} santri' : 'bulan lalu $pLalu%', null), ('Perlu perhatian', '${rk.ditandai.length}', 'bulan lalu ${lalu.ditandai.length}', rk.ditandai.isNotEmpty ? 'gold' : null), ('Perlu diperiksa', '$merah', 'tanda merah', merah > 0 ? 'red' : null)])]),
      PanelRekap(ikon: Icons.fact_check_outlined, judul: 'Santri yang sudah dicek', persen: true, besar: '$pDicek%', nadaBesar: pDicek >= 90 ? 'green' : pDicek >= 60 ? 'gold' : 'red', ket: '${rk.dicek.length} dari ${list.length} santri · ${pLalu == null ? 'bulan lalu belum ada data' : 'bulan lalu $pLalu%'}', baris: asr == 'all' && asrama.length > 1
          ? [for (final a in asrama) () { final l = [for (final x in rk.baris) if (x.s['asrama'] == a['id']) x], n = l.where((x) => x.r != null).length; return bp(a['nama'], '$n dari ${l.length} santri', _pct(n, l.length), '${_pct(n, l.length)}%'); }()]
          : null),
      PanelRekap(ikon: Icons.warning_amber_outlined, nada: 'gold', judul: 'Tanda yang perlu diperhatikan', besar: rk.dicek.isEmpty ? null : '${rk.ditandai.length} santri', ket: 'Bulan lalu ${lalu.ditandai.length} santri · satu santri bisa punya lebih dari satu tanda', kosong: rk.dicek.isEmpty ? 'Belum ada yang dicek bulan ini.' : 'Alhamdulillah, tidak ada tanda bulan ini.', batas: 12, baris: [
        for (final e in tandaSehat.entries) if ((rk.tanda[e.key] ?? 0) + (lalu.tanda[e.key] ?? 0) > 0) bp(e.value.$2, banding(rk.tanda[e.key] ?? 0, lalu.tanda[e.key] ?? 0), rk.tanda[e.key] ?? 0, '${rk.tanda[e.key] ?? 0} santri', _nada[e.value.$3])
      ]),
      PanelRekap(ikon: Icons.bar_chart, nada: 'blue', judul: 'Kategori IMT menurut umur', besar: rk.dicek.isEmpty ? null : '${rk.kat['normal'] ?? 0} normal', ket: 'Acuan WHO 2007 untuk umur 9–19 tahun', kosong: 'Belum ada yang dicek bulan ini.', baris: [
        if (rk.dicek.isNotEmpty) ...[
          for (final e in kategoriImtNama.entries) bp(e.value.$1, banding(rk.kat[e.key] ?? 0, lalu.kat[e.key] ?? 0), rk.kat[e.key] ?? 0, '${rk.kat[e.key] ?? 0} santri', _nada[e.value.$2]),
          if ((rk.kat['tak'] ?? 0) > 0) bp('Kategori belum bisa dihitung', 'Tanggal lahir belum diisi atau umur di luar tabel', rk.kat['tak'], '${rk.kat['tak']} santri', 'muted'),
        ],
      ]),
      Kartu(judul: 'Santri yang perlu diperhatikan', kanan: Text('${rk.ditandai.length} santri', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
        if (rk.ditandai.isEmpty) const Keadaan('Tidak ada santri yang perlu diperhatikan.', ikon: Icons.check),
        for (final x in rk.ditandai) BarisDaftar(judul: '${x.s['nama']}', ket: 'Kelas ${x.s['kelas'] ?? '—'} · ${L.asrama(x.s['asrama'])?['nama'] ?? ''}\n${x.t.map((k) => tandaSehat[k]!.$2).join(' · ')}', kanan: Pil(x.nada == 'merah' ? 'Perlu diperiksa' : 'Dicek ulang', nada: _nada[x.nada]!)),
      ]),
      if (rk.belum.isNotEmpty) Kartu(judul: b.compareTo(bulanIni()) < 0 ? 'Tidak dicek bulan ini' : 'Belum dicek', kanan: Text('${rk.belum.length} santri', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [Text('${rk.belum.take(60).map((x) => x.s['nama']).join(', ')}${rk.belum.length > 60 ? ', dan ${rk.belum.length - 60} lainnya' : ''}', style: const TextStyle(fontSize: 13.5, height: 1.5))]),
    ];
  }

  List<Widget> _pimpinan() {
    final a = Data.aktif!, pd = a.peran.contains('yayasan') ? const ['29', '21'] : L.mudirPondok(a.peran, a.mudirPondok) ?? const ['29', '21'], t = sehatBulan(pd, b);
    return [
      if (!t.ada)
        Keadaan('Belum ada rekap cek kesehatan ${labelBulan(b)}.', ikon: Icons.favorite_border)
      else ...[
        Kartu(anak: [DeretAngka([('Sudah dicek', '${_pct(t.dicek, t.total)}%', '${t.dicek} dari ${t.total} santri', null), ('Perlu diperiksa', '${t.merah}', 'santri, tanda merah', t.merah > 0 ? 'red' : null), ('Perlu dicek ulang', '${t.kuning}', 'santri', t.kuning > 0 ? 'gold' : null)])]),
        if (pd.length > 1)
          Kartu(judul: 'Per pondok', anak: [
            for (final p in pd) () { final r = sehatBulan([p], b); return BarisNilai('Pondok $p', r.ada ? '${r.dicek} dari ${r.total} dicek${r.merah > 0 ? ' · ${r.merah} perlu diperiksa' : ''}' : 'Belum ada rekap'); }()
          ]),
        if (t.tanda.isNotEmpty) Kartu(judul: 'Tanda yang muncul', anak: [for (final e in tandaSehat.entries) if (t.tanda[e.key] != null) BarisNilai(e.value.$2, '${t.tanda[e.key]} santri')]),
        if (t.kat.isNotEmpty) Kartu(judul: 'Kategori IMT menurut umur', anak: [for (final e in kategoriImtNama.entries) if (t.kat[e.key] != null) BarisNilai(e.value.$1, '${t.kat[e.key]} santri')]),
      ],
      const Catatan('Ini rekap angka. Nama santri dan hasil pemeriksaannya dipegang Wadir Kesantrian, wali asrama, dan Petugas Kesehatan. $catatanTanda'),
    ];
  }
}

class LayarIsiSehat extends StatefulWidget {
  const LayarIsiSehat({super.key, required this.sid, required this.bulan});
  final String sid, bulan;

  @override
  State<LayarIsiSehat> createState() => _LayarIsiSehatState();
}

class _LayarIsiSehatState extends State<LayarIsiSehat> {
  static const _batas = {'bb': (10, 200, 'Berat badan'), 'tb': (80, 230, 'Tinggi badan'), 'tdSis': (50, 260, 'Sistolik'), 'tdDia': (30, 160, 'Diastolik'), 'gds': (20, 700, 'Gula darah')};
  Map<String, String>? f;
  final keluhan = <String>[];
  String get b => widget.bulan;
  String get _maks => akhirBulan(b).compareTo(L.today()) < 0 ? akhirBulan(b) : L.today();

  Map<String, String> _awal() {
    if (f != null) return f!;
    final r = cekSehat(widget.sid, b);
    String t(String k) => angkaSehat(r?[k]) == null ? '' : fmtSehat(angkaSehat(r![k]));
    keluhan.addAll([for (final k in (r?['keluhan'] as List?) ?? const []) '$k']);
    return f = {'tanggal': '${r?['tanggal'] ?? (b == bulanIni() ? L.today() : akhirBulan(b))}', for (final k in _batas.keys) k: t(k), 'gdsJenis': '${r?['gdsJenis'] ?? 'sewaktu'}', 'keluhanLain': '${r?['keluhanLain'] ?? ''}', 'catatan': '${r?['catatan'] ?? ''}'};
  }

  Dok _draf() {
    final x = _awal();
    return {'santri': widget.sid, 'bulan': b, 'tanggal': x['tanggal'], for (final k in _batas.keys) k: angkaSehat(x[k]), 'gdsJenis': x['gdsJenis'], 'keluhan': keluhan, 'keluhanLain': x['keluhanLain']};
  }

  Dok? _berikut(Dok s) {
    final l = [for (final x in L.santriAsrama(s['asrama'])) if (bolehIsiSehat(x) && cekSehat(x['id'], b) == null && x['id'] != s['id']) x]..sort((x, y) => '${x['nama']}'.compareTo('${y['nama']}'));
    return l.where((x) => '${x['nama']}'.compareTo('${s['nama']}') > 0).firstOrNull ?? l.firstOrNull;
  }

  Future<void> _simpan(Dok s, bool lanjut) async {
    final x = _awal(), d = _draf(), r = cekSehat(widget.sid, b), lalu = cekSehat(widget.sid, bulanGeser(b, -1)), berikut = _berikut(s);
    if (x['tanggal']!.compareTo('$b-01') < 0 || x['tanggal']!.compareTo(_maks) > 0) return pesan(context, 'Tanggal cek harus di bulan ${labelBulan(b)} dan tidak lewat hari ini.');
    if (d['bb'] == null || d['tb'] == null) return pesan(context, 'Berat badan dan tinggi badan wajib diisi.');
    for (final e in _batas.entries) {
      final v = d[e.key] as double?;
      if (v != null && (v < e.value.$1 || v > e.value.$2)) return pesan(context, '${e.value.$3} ${fmtSehat(v)} tidak wajar. Periksa lagi angkanya.');
    }
    if ((d['tdSis'] == null) != (d['tdDia'] == null)) return pesan(context, 'Tekanan darah perlu dua angka: sistolik dan diastolik.');
    if (d['tdSis'] != null && (d['tdDia'] as double) >= (d['tdSis'] as double)) return pesan(context, 'Angka diastolik (bawah) harus lebih kecil dari sistolik (atas).');
    num? n(String k) => (d[k] as double?) == null ? null : ((d[k] as double) == (d[k] as double).toInt() ? (d[k] as double).toInt() : d[k] as double);
    final isi = <String, dynamic>{'santri': widget.sid, 'bulan': b, 'tanggal': x['tanggal'], 'asrama': s['asrama'] ?? '', 'pondok': L.pondokSantriDok(s), 'keluhan': [...keluhan], 'tanda': hitungTanda(d, lalu, s)};
    void pasang(String k, Object? v) {
      if (v != null && v != '') {
        isi[k] = v;
      } else if (r?[k] != null) {
        isi[k] = Simpan.hapusKolom;
      }
    }

    for (final k in _batas.keys) {
      pasang(k, n(k));
    }
    pasang('gdsJenis', d['gds'] == null ? null : x['gdsJenis']);
    pasang('keluhanLain', keluhan.contains('lain') ? x['keluhanLain']!.trim() : null);
    pasang('catatan', x['catatan']!.trim());
    final saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch;
    isi.addAll(r == null ? {'oleh': saya, 'ts': kini} : {'diubah': {'oleh': saya, 'ts': kini}});
    final ok = await simpan(context, () async {
      await Simpan.tulis('cekSehat', '${widget.sid}_$b', isi, gabung: true, ket: 'Cek kesehatan ${s['nama']}');
      // tanda bulan berikutnya membandingkan bulan ini, jadi ikut dihitung ulang
      final nb = cekSehat(widget.sid, bulanGeser(b, 1));
      if (nb != null) {
        final t = hitungTanda(nb, d, s);
        if (t.join() != ((nb['tanda'] as List?) ?? const []).join()) await Simpan.tulis('cekSehat', '${nb['id']}', {'tanda': t}, gabung: true);
      }
    }, 'Cek kesehatan ${'${s['nama']}'.split(' ').first} tersimpan');
    if (!ok) return;
    perbaruiRekapPimpinan(widget.sid, b).catchError((Object e) => debugPrint('rekap: $e'));
    if (!mounted) return;
    lanjut && berikut != null ? Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarIsiSehat(sid: '${berikut['id']}', bulan: b))) : Navigator.pop(context);
  }

  Widget _tanda(List<String> t) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final k in t)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Icon(Icons.warning_amber_rounded, size: 18, color: warnaNada(_nada[tandaSehat[k]!.$3]!).$2), const SizedBox(width: 8), Expanded(child: Text(tandaSehat[k]!.$2, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: warnaNada(_nada[tandaSehat[k]!.$3]!).$2)))]),
          ),
      ]);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: '${L.santri(widget.sid)?['nama'] ?? 'Cek Kesehatan'}',
        bantuan: 'cekSehatIsi',
        kol: const [..._kol, 'bap'],
        sub: () => '${labelBulan(b)} · Kelas ${L.santri(widget.sid)?['kelas'] ?? '—'}',
        kunciIsi: const Key('sehat-form'),
        aksi: () {
          final s = L.santri(widget.sid);
          if (s == null || !bolehIsiSehat(s) || b.compareTo(bulanIni()) > 0) return null;
          final n = _berikut(s);
          return Column(mainAxisSize: MainAxisSize.min, children: [
            TombolUtama(teks: 'Simpan', ketuk: () => _simpan(s, false)),
            if (n != null) TextButton(onPressed: () => _simpan(s, true), child: Text('Simpan, lanjut ${ada(n['panggilan']) ? n['panggilan'] : '${n['nama']}'.split(' ').first}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700))),
          ]);
        },
        isi: (context) {
          final s = L.santri(widget.sid);
          if (s == null || !santriSehat().any((x) => x['id'] == widget.sid)) return const [Keadaan('Santri ini tidak ada di lingkup akun Anda.')];
          final x = _awal(), d = _draf(), lalu = cekSehat(widget.sid, bulanGeser(b, -1)), imt = imtDari(d['bb'] as double?, d['tb'] as double?), kat = kategoriImt(imt, s, x['tanggal']!), t = hitungTanda(d, lalu, s);
          String? dulu(String k, String sat) => angkaSehat(lalu?[k]) == null ? null : 'Bulan lalu: ${fmtSehat(angkaSehat(lalu![k]))} $sat';
          Widget isian(String k, String label, String contoh, String? ket) => Expanded(child: _IsianDesimal(key: Key('isi-$k'), label: label, nilai: x[k]!, contoh: contoh, ket: ket, ubah: (v) => setState(() => x[k] = v)));
          return [
            Kartu(judul: cekSehat(widget.sid, b) != null ? 'Ubah hasil cek' : 'Hasil cek bulan ini', anak: [
              IsianTanggal(label: 'Tanggal cek', nilai: x['tanggal']!, dari: '$b-01', sampai: _maks, ubah: (v) => setState(() => x['tanggal'] = v)),
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [isian('bb', 'Berat (kg)', 'Misal 42,5', dulu('bb', 'kg')), const SizedBox(width: 10), isian('tb', 'Tinggi (cm)', 'Misal 150', dulu('tb', 'cm'))]),
              AnimatedContainer(
                duration: gerak(context, 200),
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(color: warnaNada(_nada[nadaTanda(t)] ?? 'green').$1, borderRadius: BorderRadius.circular(14)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('IMT ${fmt1(imt)}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  Text(kat.label, style: const TextStyle(fontSize: 13)),
                  if (t.isNotEmpty) _tanda(t) else if (d['bb'] != null) const Text('Tidak ada tanda yang perlu diperhatikan.', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                ]),
              ),
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [isian('tdSis', 'Tensi atas', 'Misal 110', lalu == null || teksTensi(lalu) == '—' ? 'Boleh dikosongkan' : 'Bulan lalu: ${teksTensi(lalu)}'), const SizedBox(width: 10), isian('tdDia', 'Tensi bawah', 'Misal 70', null)]),
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [isian('gds', 'Gula darah (mg/dL)', 'Boleh dikosongkan', lalu == null || teksGula(lalu) == '—' ? null : 'Bulan lalu: ${teksGula(lalu)}')]),
              DeretPilih<String>(isi: const [('sewaktu', 'Sewaktu'), ('puasa', 'Puasa')], nilai: x['gdsJenis']!, pilih: (v) => setState(() => x['gdsJenis'] = v)),
            ]),
            Kartu(judul: 'Keluhan', anak: [
              Wrap(spacing: 8, children: [
                for (final e in keluhanSehat.entries) FilterChip(key: Key('keluhan-${e.key}'), label: Text(e.value), selected: keluhan.contains(e.key), onSelected: (v) => setState(() => v ? keluhan.add(e.key) : keluhan.remove(e.key))),
              ]),
              Text(lalu != null && ((lalu['keluhan'] as List?) ?? const []).isNotEmpty ? 'Bulan lalu: ${teksKeluhan(lalu)}' : 'Kosongkan bila tidak ada keluhan', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              const SizedBox(height: 12),
              if (keluhan.contains('lain')) IsianTeks(label: 'Keluhan lainnya', nilai: x['keluhanLain']!, maks: 120, contoh: 'Tulis singkat', ubah: (v) => x['keluhanLain'] = v),
              IsianTeks(label: 'Catatan petugas', nilai: x['catatan']!, baris: 2, maks: 200, contoh: 'Boleh dikosongkan', petunjuk: 'Hanya untuk ustadz dan petugas, tidak tampil untuk wali', ubah: (v) => x['catatan'] = v),
            ]),
            const Catatan('$catatanTanda Tekanan darah dan gula darah sebaiknya diukur ulang sebelum disimpulkan.'),
          ];
        },
      );
}

class _IsianDesimal extends StatefulWidget {
  const _IsianDesimal({super.key, required this.label, required this.nilai, required this.contoh, required this.ket, required this.ubah});
  final String label, nilai, contoh;
  final String? ket;
  final void Function(String) ubah;

  @override
  State<_IsianDesimal> createState() => _IsianDesimalState();
}

class _IsianDesimalState extends State<_IsianDesimal> {
  late final c = TextEditingController(text: widget.nilai);

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.label, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          TextField(controller: c, keyboardType: const TextInputType.numberWithOptions(decimal: true), textInputAction: TextInputAction.next, decoration: hiasIsian(widget.contoh), onChanged: widget.ubah),
          if (widget.ket != null) Text(widget.ket!, style: const TextStyle(fontSize: 12, color: Warna.redup)),
        ]),
      );
}
