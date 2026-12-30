// Tahsin (Iqro'): daftar halaqah, catat bacaan, ujian kenaikan jilid, atur posisi, dan rekap (src/s_tahsin.js).

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_koreksi.dart' show tanyaYa;
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unduh.dart';

const kolTahsin = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'tahsin', 'tahsinAwal', 'izinGuru'];
const nilaiTahsin = {'L': 'Lancar', 'KL': 'Kurang lancar', 'U': 'Ulang'};

bool _peran(List<String> p) => Data.aktif!.peran.any(p.contains);
bool get bolehUjiIqra => _peran(['wadir_tahfidz']);
bool get _bolehAtur => _peran(['wadir_tahfidz']);
bool get _bolehSemua => _peran(['mudir', 'wadir_tahfidz']);
String get namaPenguji {
  final n = [for (final g in L.daftarStaf) if (L.peran(g).contains('wadir_tahfidz')) L.pendek(g['id'])].join(' / ');
  return n.isEmpty ? 'Wadir Tahfidz' : n;
}

int siapUjianIqra() => [for (final s in L.daftarSantri) if (L.tahsinStatus(s) case final t? when !t.quran && t.siapUjian) s].length;
Dok? _bacaHariIni(Object? sid, String tgl) => [for (final r in L.tahsinRiwayat(sid)) if (r['tanggal'] == tgl && r['jenis'] == 'baca') r].lastOrNull;
Dok? _ujianTerakhir(Object? sid) => [for (final r in L.tahsinRiwayat(sid)) if (r['jenis'] == 'ujian') r].lastOrNull;
String _bacaan(Dok r) => r['tingkat'] == 'quran' ? (ada(r['posisi']) ? '${r['posisi']}' : "Al-Qur'an") : 'hal. ${r['dari']}–${r['sampai']}';
Dok _catatan(Map<String, dynamic> isi) => {...isi, 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch};

/// Jalur Iqro' 1–6 lalu Al-Qur'an.
class JalurIqra extends StatelessWidget {
  const JalurIqra(this.t, {super.key});
  final Tahsin t;

  @override
  Widget build(BuildContext context) {
    final j = t.quran ? 7 : t.jilid ?? 0;
    Widget ruas(String teks, double isi, bool kini, int flex) => Expanded(
          flex: flex,
          child: Container(
            height: 34,
            margin: const EdgeInsets.only(right: 4),
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(color: Warna.garisTipis, borderRadius: BorderRadius.circular(10), border: Border.all(color: kini ? Warna.hijau : Colors.transparent, width: 1.6)),
            child: Stack(fit: StackFit.expand, children: [
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: isi),
                duration: gerak(context, 450),
                curve: Curves.easeOutCubic,
                builder: (c, v, a) => FractionallySizedBox(alignment: Alignment.centerLeft, widthFactor: v, child: ColoredBox(color: isi == 1 ? WarnaDasar.hijau : const Wl(0xFFA9D8BC))),
              ),
              Center(child: Text(teks, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: isi == 1 ? Colors.white : Warna.tinta))),
            ]),
          ),
        );
    return Semantics(
      label: t.label,
      excludeSemantics: true,
      child: Row(children: [
        for (var n = 1; n <= 6; n++) ruas('$n', n < j ? 1 : (n == j ? (t.hal / L.iqraHal).clamp(0, .99).toDouble() : 0), n == j, 2),
        ruas("Al-Qur'an", t.quran ? 1 : 0, false, 5),
      ]),
    );
  }
}

class KartuTahsin extends StatelessWidget {
  const KartuTahsin(this.s, {super.key, this.aksi});
  final Dok s;
  final Widget? aksi;

  @override
  Widget build(BuildContext context) {
    final t = L.tahsinStatus(s);
    if (t == null) return const SizedBox.shrink();
    final akhir = [for (final r in L.tahsinRiwayat(s['id'])) if (r['jenis'] == 'baca') r].lastOrNull, hs = t.halSemester;
    return Kartu(judul: "Tahsin (Iqro')", kanan: t.siapUjian ? const Pil('Menunggu ujian', nada: 'gold') : t.quran ? const Pil("Lulus Iqro'", nada: 'green') : null, anak: [
      Text(t.quran ? "Al-Qur'an" : t.jilid != null ? "Iqro' ${t.jilid}" : 'Belum diatur', style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w700, color: Warna.hijau)),
      Text(t.quran ? (t.ket.isEmpty ? "Sudah lulus Iqro' 6" : t.ket) : t.jilid != null ? 'Halaman ${t.hal} dari ${L.iqraHal}' : "Guru tahfidz perlu mengatur tingkat Iqro'", style: const TextStyle(fontSize: 13, color: Warna.redup)),
      const SizedBox(height: 10),
      JalurIqra(t),
      if (hs != null) BarisNilai("Kemajuan semester ini (dari Iqro' ${t.awalSem!['jilid']} hal. ${t.awalSem!['hal'] ?? 0})", '+$hs halaman', nada: 'green'),
      if (t.gagal) Padding(padding: const EdgeInsets.only(top: 8), child: Text("Ujian terakhir belum lulus, menunggu ujian ulang Iqro' ${t.jilid}.", style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.merah))),
      if (akhir != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Terakhir membaca ${L.fmtTgl(akhir['tanggal'])} · ${_bacaan(akhir)} · ${nilaiTahsin[akhir['nilai']] ?? '-'}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
      if (aksi != null) aksi!,
    ]);
  }
}

/// Sebaran jilid.
class _Sebaran extends StatelessWidget {
  const _Sebaran(this.t);
  final List<Tahsin> t;

  @override
  Widget build(BuildContext context) {
    Widget kotak(int j) {
      final n = j == 7 ? t.where((x) => x.quran).length : t.where((x) => !x.quran && x.jilid == j).length;
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 7),
        decoration: BoxDecoration(color: n > 0 ? Warna.hijauMuda : const Wl(0xFFF4F6F5), borderRadius: BorderRadius.circular(11)),
        child: Column(children: [
          Text('$n', style: TextStyle(fontSize: 17, height: 1.25, fontWeight: FontWeight.w700, color: n > 0 ? Warna.hijau : Warna.redup)),
          FittedBox(child: Text(j == 7 ? "Al-Qur'an" : "Iqro' $j", maxLines: 1, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: Warna.redup))),
        ]),
      );
    }

    return Row(children: [for (var j = 1; j <= 7; j++) ...[if (j > 1) const SizedBox(width: 5), Expanded(flex: j == 7 ? 13 : 10, child: kotak(j))]]);
  }
}

Widget _mini(Tahsin t) => t.siapUjian
    ? const Pil('Menunggu ujian', nada: 'gold')
    : t.quran
        ? const Pil("Al-Qur'an", nada: 'green')
        : Text('${t.hal}/${L.iqraHal}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.hijau));

Widget _pilihJilid(int nilai, void Function(int) f) => PilihPil<int>(isi: [for (var n = 1; n <= 6; n++) (n, "Iqro' $n")], nilai: nilai, pilih: f);

class LayarTahsin extends StatelessWidget {
  const LayarTahsin({super.key, this.halaqah});
  final String? halaqah;

  @override
  Widget build(BuildContext context) {
    final tgl = L.today();
    Dok? hq() => halaqah != null ? L.halaqah(halaqah) : L.halaqahDari(Data.aktif!.id);
    List<(Dok, Tahsin, Dok?)> data() => [
          if (hq() case final h?)
            for (final s in L.santriHalaqahId(h['id']))
              if (L.tahsinStatus(s) case final t?) (s, t, _bacaHariIni(s['id'], tgl)),
        ];
    return LayarData(
      judul: "Tahsin (Iqro')",
      bantuan: 'tahsinList',
      kol: kolTahsin,
      sub: () => hq() == null ? '' : '${hq()!['nama']} · ${L.fmtTgl(tgl)} · ${data().where((x) => x.$3 != null).length}/${data().length} sudah membaca',
      kunciIsi: const Key('tahsin-isi'),
      isi: (context) {
        final h = hq();
        if (h == null) return const [Keadaan('Akun ini belum memegang halaqah.')];
        final lb = L.liburTotal(tgl, L.pondokHalaqahDok(h));
        if (lb != null) return [Keadaan('Libur: ${L.namaLibur(tgl, lb)}. Tahsin dibuka lagi setelah libur selesai.', ikon: Icons.beach_access_outlined)];
        final d = data(), kunci = [for (final x in d) if (!x.$2.quran && x.$2.siapUjian) x];
        final belum = [for (final x in d) if (x.$3 == null && !kunci.contains(x)) x], sudah = [for (final x in d) if (x.$3 != null && !kunci.contains(x)) x];
        final bisa = halaqah == null || h['guru'] == Data.aktif!.id || _bolehSemua || L.menggantikan('${h['guru']}');
        Widget baris((Dok, Tahsin, Dok?) x) {
          final (s, t, r) = x;
          return BarisDaftar(
            key: Key('tahsin-${s['id']}'),
            judul: '${s['nama']}',
            ket: r == null ? t.label : '${r['tingkat'] == 'quran' ? _bacaan(r) : "Iqro' ${r['jilid']} ${_bacaan(r)}"} · ${nilaiTahsin[r['nilai']] ?? ''}',
            kanan: _mini(t),
            ketuk: bisa ? () => buka(context, LayarTahsinIsi(sid: '${s['id']}')) : null,
          );
        }

        return [
          Kartu(anak: [
            _Sebaran([for (final x in d) x.$2]),
            if (kunci.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Text('${kunci.length} santri menunggu ujian kenaikan jilid. ${bolehUjiIqra ? 'Buka namanya untuk mencatat hasil ujian.' : 'Diuji oleh Wadir Tahfidz ($namaPenguji).'}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Wt(0xFF8A5A00))),
              ),
          ]),
          if (d.isEmpty) const Keadaan('Belum ada santri tahsin di halaqah ini.', ikon: Icons.menu_book_outlined),
          if (belum.isNotEmpty)
            Kartu(judul: 'Belum membaca hari ini (${belum.length})', anak: [for (final x in belum) baris(x)])
          else if (d.isNotEmpty)
            const KartuSelesai(judul: 'Semua santri tahsin sudah membaca hari ini', ket: 'Alhamdulillah'),
          if (kunci.isNotEmpty) Kartu(judul: 'Terkunci · menunggu ujian (${kunci.length})', anak: [for (final x in kunci) baris(x), const Catatan("Input Iqro' terbuka lagi setelah Wadir Tahfidz menyatakan lulus.")]),
          if (sudah.isNotEmpty) Kartu(judul: 'Sudah hari ini (${sudah.length})', anak: [for (final x in sudah) baris(x), const Catatan('Salah input? Koreksi lewat Akun, lalu Riwayat input saya.')]),
          if (bisa) TombolUtama(teks: 'Tambah santri ke Tahsin', ikon: Icons.add, garis: true, ketuk: () => _tambah(context, h)),
          const SizedBox(height: 12),
          const Petunjuk("Metode Iqro' karya KH. As'ad Humam: jilid 1–6 (±${L.iqraHal} halaman tiap jilid). Setelah lulus ujian Iqro' 6, santri naik ke bacaan Al-Qur'an. Ziyadah Iqro' dicatat di sini, tidak di Ziyadah hafalan."),
        ];
      },
    );
  }

  static Future<void> _tambah(BuildContext context, Dok h) {
    Dok? pilih;
    var jilid = 1;
    final daftar = [for (final s in L.santriHalaqahId(h['id'])) if (L.tahsinStatus(s) == null) s];
    return lembar<void>(context, 'Tambah santri ke Tahsin', (c, set) => pilih == null
        ? [
            if (daftar.isEmpty) const Keadaan('Semua santri halaqah ini sudah tercatat di Tahsin.', ikon: Icons.check),
            for (final s in daftar) BarisDaftar(judul: '${s['nama']}', ket: 'Kelas ${s['kelas']} · hafalan ${L.hafal(s).jumlah}', ketuk: () => set(() => pilih = s)),
          ]
        : [
            Text('${pilih!['nama']} mulai dari:', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
            const SizedBox(height: 6),
            _pilihJilid(jilid, (n) => set(() => jilid = n)),
            const SizedBox(height: 14),
            TombolUtama(
              teks: 'Masukkan ke Tahsin',
              ketuk: () async {
                final s = pilih!;
                if (await simpan(context, () => Simpan.tulis('tahsinAwal', '${s['id']}', _catatan({'tingkat': 'iqra', 'jilid': jilid, 'hal': 0}), ket: "${s['nama']} masuk Tahsin (Iqro' $jilid)", catatBaru: true), '${s['nama']} masuk Tahsin') && c.mounted) Navigator.pop(c);
              },
            ),
            TextButton(onPressed: () => set(() => pilih = null), child: const Text('Pilih santri lain')),
          ]);
  }
}

class LayarTahsinIsi extends StatefulWidget {
  const LayarTahsinIsi({super.key, required this.sid, this.edit, this.ujian = false});
  final String sid;
  final String? edit;
  final bool ujian; // dibuka dari daftar Ujian Iqro'

  @override
  State<LayarTahsinIsi> createState() => _LayarTahsinIsiState();
}

class _LayarTahsinIsiState extends State<LayarTahsinIsi> {
  bool siap = false, lulus = true;
  String mode = 'baca', nilai = 'L', posisi = '', catatan = '';
  int dari = 1, sampai = 1;
  int? skor;

  Dok? get ed => widget.edit == null ? null : Toko.i.dok('tahsin', widget.edit!);
  Dok? get s => L.santri(widget.sid);

  void _awal(Tahsin t) {
    if (siap) return;
    siap = true;
    final e = ed, lanjut = (t.hal + 1).clamp(1, L.iqraHal);
    mode = e != null ? '${e['jenis']}' : (bolehUjiIqra && (widget.ujian || t.siapUjian) ? 'ujian' : 'baca');
    dari = (e?['dari'] as num?)?.toInt() ?? lanjut;
    sampai = (e?['sampai'] as num?)?.toInt() ?? lanjut;
    nilai = '${e?['nilai'] ?? 'L'}';
    posisi = '${e?['posisi'] ?? (e == null ? t.ket : '')}';
    catatan = '${e?['catatan'] ?? ''}';
    lulus = e != null && e['jenis'] == 'ujian' ? e['lulus'] == true : true;
    skor = (e?['skor'] as num?)?.toInt();
  }

  Future<void> _simpan(Tahsin t) async {
    final e = ed, x = s!, tgl = '${e?['tanggal'] ?? L.today()}';
    if (!t.quran && t.jilid == null) return pesan(context, "Atur dulu tingkat Iqro' santri ini.");
    final Map<String, dynamic> isi;
    if (mode == 'ujian') {
      if (!bolehUjiIqra) return pesan(context, 'Ujian kenaikan jilid hanya oleh Wadir Tahfidz.');
      isi = {'jenis': 'ujian', 'tingkat': 'iqra', 'jilid': e?['jilid'] ?? t.jilid, 'lulus': lulus, 'skor': skor, 'nilai': lulus ? 'L' : 'U', 'catatan': catatan.trim(), 'penguji': Data.aktif!.id};
    } else if (t.quran) {
      isi = {'jenis': 'baca', 'tingkat': 'quran', 'posisi': posisi.trim(), 'nilai': nilai, 'catatan': catatan.trim()};
    } else {
      isi = {'jenis': 'baca', 'tingkat': 'iqra', 'jilid': t.jilid, 'dari': dari, 'sampai': sampai, 'nilai': nilai, 'catatan': catatan.trim(), 'siap': sampai >= L.iqraHal && nilai != 'U'};
    }
    final hq = L.halaqah(x['halaqah']), kini = DateTime.now().millisecondsSinceEpoch;
    final dasar = e != null
        ? {'santri': e['santri'], 'tanggal': e['tanggal'], 'guru': e['guru'], 'ts': e['ts'], 'diubah': {'oleh': Data.aktif!.id, 'ts': kini}}
        : {'santri': x['id'], 'tanggal': tgl, 'guru': mode == 'ujian' && ada(hq?['guru']) ? hq!['guru'] : Data.aktif!.id, 'ts': kini};
    final kabar = mode != 'ujian'
        ? 'Bacaan tahsin disimpan'
        : !lulus
            ? 'Hasil ujian disimpan · belum lulus, tetap di daftar ujian ulang'
            : (t.jilid ?? 1) >= 6
                ? "${x['nama']} lulus Iqro' 6 · naik ke Al-Qur'an"
                : "${x['nama']} lulus · naik ke Iqro' ${(t.jilid ?? 1) + 1}";
    final ok = await simpan(context, () => Simpan.tulis('tahsin', '${e?['id'] ?? idBaru('t')}', {...dasar, ...isi}, ket: 'Tahsin ${x['nama']} ${L.fmtTgl(tgl)} dikoreksi'), kabar);
    if (ok && mounted) Navigator.pop(context, true);
  }

  Widget _terakhir(Dok u) => Catatan("Ujian terakhir: Iqro' ${u['jilid']} · ${u['lulus'] == true ? 'Lulus' : 'Belum lulus'}${u['skor'] != null ? ' · nilai ${u['skor']}' : ''} · ${L.fmtTgl(u['tanggal'])}${ada(u['penguji']) ? ' · diuji ${L.pendek(u['penguji'])}' : ''}");

  Tahsin? get _t => s == null ? null : (widget.edit == null ? L.tahsinStatus(s!) : L.tahsinTanpa(s!, widget.edit));
  bool _kunci(Tahsin t) => ed == null && !bolehUjiIqra && !t.quran && t.jilid != null && t.siapUjian;
  (String, Dok)? get _libur => ed != null || s == null ? null : L.liburTotal(L.today(), pondokKelas('${s!['kelas']}'));

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.edit != null ? 'Koreksi Tahsin' : 'Tahsin',
        bantuan: 'tahsin',
        kol: kolTahsin,
        sub: () => '${s?['nama'] ?? ''} · ${L.fmtTgl('${ed?['tanggal'] ?? L.today()}')}',
        kunciIsi: const Key('tahsin-form'),
        aksi: () {
          final t = _t;
          if (t == null || _libur != null || _kunci(t) || (ed?['jenis'] == 'ujian' && !bolehUjiIqra)) return null;
          _awal(t);
          return TombolUtama(teks: ed != null ? 'Simpan koreksi' : mode == 'ujian' ? 'Simpan hasil ujian' : 'Simpan bacaan', ketuk: () => _simpan(t));
        },
        isi: (context) {
          final x = s, t = _t, e = ed;
          if (x == null || t == null) return const [Keadaan('Santri belum tercatat di Tahsin.')];
          if (_libur != null) return [Keadaan('Libur: ${L.namaLibur(L.today(), _libur!)}. Tahsin dibuka lagi setelah libur selesai.', ikon: Icons.beach_access_outlined)];
          _awal(t);
          final u = _ujianTerakhir(x['id']), sudah = e == null ? _bacaHariIni(x['id'], L.today()) : null;
          if (_kunci(t)) {
            return [
              KartuTahsin(x),
              Perhatian("Input Iqro' terkunci. ${t.gagal ? "Belum lulus ujian Iqro' ${t.jilid}; menunggu ujian ulang" : "Sudah sampai halaman akhir Iqro' ${t.jilid}; menunggu ujian kenaikan jilid"} oleh Wadir Tahfidz ($namaPenguji). Terbuka otomatis setelah santri dinyatakan lulus."),
              if (u != null) _terakhir(u),
            ];
          }
          if (e?['jenis'] == 'ujian' && !bolehUjiIqra) {
            return [Kartu(judul: "Hasil ujian Iqro'", anak: [Text("Ujian Iqro' ${e!['jilid']}: ${e['lulus'] == true ? 'Lulus' : 'Belum lulus'}${e['skor'] != null ? ' · nilai ${e['skor']}' : ''}"), Catatan('Hasil ujian hanya bisa diubah oleh Wadir Tahfidz ($namaPenguji).')])];
          }
          return [
            KartuTahsin(x, aksi: e == null && _bolehAtur ? TextButton(key: const Key('atur-tahsin'), onPressed: () => _atur(context, x, t), child: const Text('Atur posisi / tingkat')) : null),
            if (e == null && u != null) _terakhir(u),
            if (sudah != null && mode != 'ujian') Perhatian('Sudah ada catatan hari ini (${_bacaan(sudah)}). Menyimpan lagi menambah catatan baru; untuk memperbaiki pakai Akun, lalu Riwayat input saya.'),
            if (bolehUjiIqra && !widget.ujian && !t.quran && t.jilid != null && e == null)
              Padding(padding: const EdgeInsets.only(bottom: 12), child: DeretPilih<String>(isi: [('baca', 'Bacaan harian'), ('ujian', "Ujian Iqro' ${t.jilid}")], nilai: mode, pilih: (v) => setState(() => mode = v))),
            if (mode == 'ujian')
              Kartu(judul: "Ujian kenaikan Iqro' ${e?['jilid'] ?? t.jilid}", anak: [
                DeretPilih<bool>(isi: [(true, "Lulus${(t.jilid ?? 1) >= 6 ? " · ke Al-Qur'an" : " · ke Iqro' ${(t.jilid ?? 1) + 1}"}"), (false, 'Belum lulus')], nilai: lulus, pilih: (v) => setState(() => lulus = v)),
                const SizedBox(height: 10),
                const Catatan("Belum lulus: nama santri tetap di daftar Ujian Iqro' dan input Iqro'-nya tetap terkunci sampai lulus."),
              ])
            else if (t.quran)
              Kartu(judul: "Bacaan Al-Qur'an", anak: [IsianTeks(label: 'Posisi bacaan', nilai: posisi, contoh: 'Contoh: Juz 30 · Al-Fajr ayat 1–15', ubah: (v) => posisi = v)])
            else
              Kartu(judul: "Bacaan Iqro' ${t.jilid ?? '?'}", anak: [
                BarisNilai('Mulai halaman (otomatis)', '$dari'),
                Row(children: [
                  const Expanded(child: Text('Jumlah halaman dibaca hari ini', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
                  _Naik(nilai: sampai - dari + 1, maks: L.iqraHal - dari + 1, ubah: (n) => setState(() => sampai = dari + n - 1)),
                ]),
                const SizedBox(height: 6),
                Text('Tercatat: halaman $dari–$sampai', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                Text("Halaman otomatis melanjutkan bacaan terakhir. Sisa Iqro' ${t.jilid ?? '?'}: ${L.iqraHal - dari + 1} halaman.", style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                if (sampai >= L.iqraHal) const Padding(padding: EdgeInsets.only(top: 6), child: Text("Sampai halaman terakhir jilid: input Iqro' santri ini terkunci dan otomatis masuk daftar ujian Wadir Tahfidz.", style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Wt(0xFF8A5A00)))),
              ]),
            if (mode != 'ujian')
              Kartu(judul: 'Penilaian', anak: [
                DeretPilih<String>(isi: [for (final n in nilaiTahsin.entries) (n.key, n.value)], nilai: nilai, pilih: (v) => setState(() => nilai = v)),
                if (nilai == 'U') const Padding(padding: EdgeInsets.only(top: 8), child: Text('"Ulang": halaman ini belum dihitung maju, dibaca lagi di pertemuan berikutnya.', style: TextStyle(fontSize: 12.5, color: Warna.redup))),
              ]),
            Kartu(anak: [IsianTeks(label: 'Catatan untuk santri/wali (boleh kosong)', nilai: catatan, baris: 2, contoh: 'Contoh: makhraj ح masih tertukar dengan ه', ubah: (v) => catatan = v)]),
          ];
        },
      );

  Future<void> _atur(BuildContext context, Dok x, Tahsin t) {
    var ting = t.quran ? 'quran' : 'iqra', jilid = t.jilid ?? 1, hal = t.hal, ujian = t.siapUjian, ket = t.ket;
    final id = '${x['id']}';
    return lembar<void>(context, 'Atur posisi tahsin', (c, set) => [
          if (L.tahsinRiwayat(id).isNotEmpty) const Catatan('Posisi ini menjadi titik awal baru. Catatan bacaan & ujian sebelum disimpan tidak dihitung lagi; catatan sesudahnya tetap dihitung.'),
          DeretPilih<String>(isi: const [('iqra', "Masih Iqro'"), ('quran', "Lulus · Al-Qur'an")], nilai: ting, pilih: (v) => set(() => ting = v)),
          const SizedBox(height: 14),
          if (ting == 'iqra') ...[
            _pilihJilid(jilid, (n) => set(() => jilid = n)),
            const SizedBox(height: 10),
            Row(children: [const Expanded(child: Text('Halaman terakhir', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))), _Naik(nilai: hal, min: 0, maks: L.iqraHal, ubah: (n) => set(() => hal = n))]),
            CheckboxListTile(contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading, value: ujian, onChanged: (v) => set(() => ujian = v ?? false), title: const Text('Sudah selesai jilid ini, menunggu ujian', style: TextStyle(fontSize: 14))),
          ] else
            IsianTeks(label: "Posisi bacaan Al-Qur'an (boleh kosong)", nilai: ket, contoh: 'Contoh: Juz 30 · Al-Fajr', ubah: (v) => ket = v),
          const SizedBox(height: 10),
          TombolUtama(
            teks: 'Simpan posisi',
            ketuk: () async {
              final isi = ting == 'quran' ? {'tingkat': 'quran', 'ket': ket.trim()} : {'tingkat': 'iqra', 'jilid': jilid, 'hal': hal, 'ujian': ujian};
              if (await simpan(context, () => Simpan.tulis('tahsinAwal', id, _catatan(isi), ket: "Posisi tahsin ${x['nama']} diatur: ${ting == 'quran' ? "Al-Qur'an" : "Iqro' $jilid hal. $hal"}", catatBaru: true), 'Posisi tahsin disimpan')) {
                siap = false;
                if (c.mounted) Navigator.pop(c);
                if (mounted) setState(() {});
              }
            },
          ),
          TextButton(
            style: TextButton.styleFrom(foregroundColor: Warna.merah),
            onPressed: () async {
              if (!await tanyaYa(c, 'Keluarkan dari Tahsin?', '${x['nama']} tidak lagi tampil di daftar Tahsin. Catatan bacaan yang sudah ada tetap tersimpan.', 'Keluarkan') || !context.mounted) return;
              if (await simpan(context, () => Simpan.tulis('tahsinAwal', id, _catatan({'hapus': true}), ket: '${x['nama']} dikeluarkan dari Tahsin', catatBaru: true), 'Santri dikeluarkan dari Tahsin') && c.mounted && context.mounted) {
                Navigator.pop(c);
                Navigator.pop(context);
              }
            },
            child: const Text('Keluarkan dari Tahsin'),
          ),
        ]);
  }
}

/// Tombol − angka +.
class _Naik extends StatelessWidget {
  const _Naik({required this.nilai, required this.maks, required this.ubah, this.min = 1});
  final int nilai, min, maks;
  final void Function(int) ubah;

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        IconButton.filledTonal(key: const Key('kurang'), tooltip: 'Kurangi', onPressed: nilai > min ? () => ubah(nilai - 1) : null, icon: const Icon(Icons.remove)),
        SizedBox(width: 44, child: Text('$nilai', textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700))),
        IconButton.filledTonal(key: const Key('tambah'), tooltip: 'Tambah', onPressed: nilai < maks ? () => ubah(nilai + 1) : null, icon: const Icon(Icons.add)),
      ]);
}

class LayarRekapTahsin extends StatelessWidget {
  const LayarRekapTahsin({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rekap Tahsin',
        bantuan: 'rekapTahsin',
        kol: kolTahsin,
        sub: () => _bolehSemua ? 'Semua halaqah' : '${L.halaqahDari(Data.aktif!.id)?['nama'] ?? ''}',
        isi: (context) {
          final saya = L.halaqahDari(Data.aktif!.id), bulan = L.today().substring(0, 7);
          final grup = [
            for (final h in _bolehSemua ? L.daftarHalaqah : [if (saya != null) saya])
              (h, [for (final s in L.santriHalaqahId(h['id'])) if (L.tahsinStatus(s) case final t?) (s, t, [for (final r in L.tahsinRiwayat(s['id'])) if (r['jenis'] == 'baca' && '${r['tanggal']}'.startsWith(bulan)) r].length)]),
          ].where((g) => g.$2.isNotEmpty).toList();
          final t = [for (final g in grup) for (final r in g.$2) r.$2];
          if (t.isEmpty) return const [Keadaan('Belum ada santri tahsin.', ikon: Icons.menu_book_outlined)];
          final siap = t.where((x) => x.siapUjian).length;
          return [
            Kartu(anak: [_Sebaran(t), const SizedBox(height: 12), DeretAngka([('Santri tahsin', '${t.length}', null, null), ('Siap ujian', '$siap', null, siap > 0 ? 'gold' : null), ("Lulus Iqro'", '${t.where((x) => x.quran).length}', null, 'green')])]),
            for (final (h, rows) in grup)
              Kartu(judul: '${h['nama']}', kanan: Text('${rows.length} santri', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
                for (final (s, x, n) in rows) BarisDaftar(judul: '${s['nama']}', ket: '${x.label} · ${n}x membaca bulan ini', kanan: _mini(x)),
              ]),
            TombolUtama(key: const Key('tahsin-pdf'), garis: true, teks: 'Unduh rekap tahsin (PDF)', ikon: Icons.download_outlined, ketuk: () => _unduh(context, grup.map((g) => g.$1).toList(), bulan)),
          ];
        },
      );
}

Future<void> _unduh(BuildContext context, List<Dok> hqs, String bulan) {
  final grup = [
    for (final h in hqs)
      (h, [for (final s in L.santriHalaqahId(h['id'])) if (L.tahsinStatus(s) case final t?) (s, t, [for (final r in L.tahsinRiwayat(s['id'])) if (r['jenis'] == 'baca' && '${r['tanggal']}'.startsWith(bulan)) '${r['tanggal']}'])])
  ];
  final t = [for (final (_, l) in grup) for (final x in l) x.$2], per = [for (var j = 1; j <= 6; j++) "Iqro' $j: ${t.where((x) => !x.quran && x.jilid == j).length}"].join(', ');
  return unduhPdf(
    context,
    'Rekap Tahsin ${L.fmtTgl(L.today())}',
    () async => tabelKePdf(
      judul: "Rekap Tahsin (Iqro')",
      sub: 'Per ${L.fmtTgl(L.today())} · ${t.length} santri',
      catatan: "Metode Iqro' KH. As'ad Humam, jilid 1–6 (±${L.iqraHal} hal./jilid). Sebaran: $per, Al-Qur'an: ${t.where((x) => x.quran).length}. Siap ujian: ${t.where((x) => x.siapUjian).length}.",
      oleh: dicetakOleh(),
      ttd: await ttdUntukPdf('tahfidz'),
      bagian: [
        for (final (h, l) in grup)
          BagianTabel('${h['nama']} · ${l.length} santri', const ['No', 'Nama santri', 'Tingkat', 'Halaman', 'Status', 'Bacaan bulan ini', 'Terakhir'], [
            for (final (i, (s, x, n)) in l.indexed)
              [
                i + 1, s['nama'], x.quran ? "Al-Qur'an" : x.jilid != null ? "Iqro' ${x.jilid}" : '-', x.quran ? (x.ket.isEmpty ? '-' : x.ket) : '${x.hal}/${L.iqraHal}', //
                x.siapUjian ? 'Siap ujian' : x.gagal ? 'Mengulang' : x.quran ? "Lulus Iqro'" : 'Belajar', '${n.length}x', n.isEmpty ? '-' : L.fmtTgl(n.last),
              ]
          ]),
      ],
    ),
  );
}

class LayarUjianIqra extends StatefulWidget {
  const LayarUjianIqra({super.key});

  @override
  State<LayarUjianIqra> createState() => _LayarUjianIqraState();
}

class _LayarUjianIqraState extends State<LayarUjianIqra> {
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: "Ujian Iqro'",
        bantuan: 'ujianIqra',
        kol: kolTahsin,
        sub: () => '${siapUjianIqra()} santri menunggu ujian kenaikan jilid',
        isi: (context) {
          if (!bolehUjiIqra) return const [Keadaan('Ujian kenaikan jilid hanya untuk Wadir Tahfidz.', ikon: Icons.lock_outline)];
          final siap = [for (final s in L.daftarSantri) if (L.tahsinStatus(s) case final t? when !t.quran && t.siapUjian) (s, t)];
          Widget baris((Dok, Tahsin) x, {bool pil = true}) => BarisDaftar(
                judul: '${x.$1['nama']}',
                ket: '${x.$2.label} · ${L.halaqah(x.$1['halaqah'])?['nama'] ?? 'Tanpa halaqah'}${x.$2.gagal ? ' · ujian ulang' : ''}',
                kanan: pil ? Pil("Uji Iqro' ${x.$2.jilid}", nada: 'gold') : null,
                ketuk: () => buka(context, LayarTahsinIsi(sid: '${x.$1['id']}', ujian: true)),
              );
          final hqs = [for (final p in const ['29', '21']) for (final h in L.daftarHalaqah) if (L.pondokHalaqahDok(h) == p) h];
          final tanpa = [for (final x in siap) if (!hqs.any((h) => h['id'] == x.$1['halaqah'])) x];
          final hasil = [for (final r in L.all('tahsin')) if (r['jenis'] == 'ujian' && L.santri(r['santri']) != null) r]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
          final cari = q.trim().toLowerCase();
          final lain = cari.length < 2 ? const <(Dok, Tahsin)>[] : [for (final s in L.daftarSantri) if ('${s['nama']}'.toLowerCase().contains(cari)) if (L.tahsinStatus(s) case final t? when !t.quran) (s, t)].take(20).toList();
          return [
            const Petunjuk("Santri yang bacaannya sampai halaman akhir jilid otomatis masuk daftar ini dan input Iqro'-nya terkunci di akun musyrif. Lulus: naik jilid dan kunci terbuka. Belum lulus: tetap terkunci dan tetap di daftar untuk ujian ulang."),
            if (siap.isEmpty) const Keadaan('Belum ada santri yang diajukan ujian.', ikon: Icons.check),
            for (final h in hqs)
              if ([for (final x in siap) if (x.$1['halaqah'] == h['id']) x] case final r when r.isNotEmpty) Kartu(judul: 'Pondok ${L.pondokHalaqahDok(h)} · ${h['nama']} (${r.length})', anak: [for (final x in r) baris(x)]),
            if (tanpa.isNotEmpty) Kartu(judul: 'Tanpa halaqah', anak: [for (final x in tanpa) baris(x)]),
            Kartu(judul: 'Uji santri lain', anak: [TextField(decoration: hiasIsian("Cari nama santri Iqro'"), onChanged: (v) => setState(() => q = v)), for (final x in lain) baris(x, pil: false)]),
            if (hasil.isNotEmpty)
              Kartu(judul: 'Hasil ujian terakhir', anak: [
                for (final r in hasil.take(30))
                  BarisDaftar(judul: '${L.santri(r['santri'])!['nama']}', ket: "Iqro' ${r['jilid']} · ${L.fmtTgl(r['tanggal'])}${r['skor'] != null ? ' · nilai ${r['skor']}' : ''}", kanan: Pil(r['lulus'] == true ? 'Lulus' : 'Belum lulus', nada: r['lulus'] == true ? 'green' : 'red'), ketuk: () => buka(context, LayarTahsinIsi(sid: '${r['santri']}', edit: '${r['id']}'))),
              ]),
          ];
        },
      );
}
