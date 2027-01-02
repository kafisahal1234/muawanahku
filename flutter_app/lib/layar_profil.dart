// Daftar akun, Tim, dan profil ustadz/santri (src/s_akun.js). Hanya lihat; mengubah data lewat Data Master.
import 'dart:convert';

import 'package:image_picker/image_picker.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart' show pondokStaf;
import 'gaya.dart';
import 'kesantrian.dart' show bukaWa, waNomor;
import 'layar_kurikulum.dart' show tingkatKelas;
import 'layar_santri.dart';
import 'material.dart';
import 'tema.dart';

const kolInduk2 = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit'];

/// Gambar dari foto profil: data URL lama atau alamat Storage.
ImageProvider? gambarFoto(String? f) {
  if (f == null || f.isEmpty) return null;
  if (f.startsWith('https://')) return NetworkImage(f);
  final i = f.indexOf(',');
  if (!f.startsWith('data:image/') || i < 0) return null;
  try {
    return MemoryImage(base64Decode(f.substring(i + 1)));
  } catch (_) {
    return null;
  }
}

String inisial(String nama) {
  final k = nama.replaceAll(RegExp(r'\([^)]*\)'), '').replaceFirst(RegExp(r'^(Ust\.|Ustdzh\.|H\.)\s*'), '').trim().split(RegExp(r'\s+')).where((x) => x.isNotEmpty).toList();
  return k.isEmpty ? '?' : (k.first[0] + (k.length > 1 ? k[1][0] : '')).toUpperCase();
}

/// Foto profil bulat; sebelum foto termuat atau tanpa foto tampil inisial. [id] = id staf atau s_<id santri>.
class FotoAkun extends StatefulWidget {
  const FotoAkun({super.key, required this.id, required this.nama, this.ukuran = 44, this.lihat = false, this.foto, this.cincin});
  final String id, nama;
  final double ukuran;
  final bool lihat; // ketuk untuk memperbesar
  final String? foto; // foto yang belum disimpan
  final Color? cincin; // garis lingkar tipis di luar foto

  @override
  State<FotoAkun> createState() => _FotoAkunState();
}

class _FotoAkunState extends State<FotoAkun> {
  ImageProvider? gambar;

  @override
  void initState() {
    super.initState();
    _muat();
  }

  @override
  void didUpdateWidget(FotoAkun lama) {
    super.didUpdateWidget(lama);
    if (lama.id != widget.id || lama.foto != widget.foto) _muat();
  }

  Future<void> _muat() async {
    final id = widget.id, g = gambarFoto(widget.foto ?? await Data.fotoProfil(id));
    if (mounted && id == widget.id) setState(() => gambar = g);
  }

  @override
  Widget build(BuildContext context) {
    final u = widget.ukuran, g = gambar, muda = u < 60 && widget.cincin == null; // di daftar: muda, di kepala dan profil: hijau penuh
    final huruf = Text(inisial(widget.nama), textScaler: TextScaler.noScaling, style: TextStyle(fontSize: u * .36, fontWeight: FontWeight.w700, color: muda ? Warna.hijau : Colors.white));
    final bulat = Container(
      width: u,
      height: u,
      clipBehavior: Clip.antiAlias,
      alignment: Alignment.center,
      decoration: muda ? const BoxDecoration(shape: BoxShape.circle, color: Wl(0xFFEAF3EE)) : const BoxDecoration(shape: BoxShape.circle, gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF12804E), Color(0xFF0B5D3B)])),
      child: g == null
          ? huruf
          : Image(image: ResizeImage(g, width: (u * 3).round(), policy: ResizeImagePolicy.fit), width: u, height: u, fit: BoxFit.cover, errorBuilder: (_, __, ___) => huruf),
    );
    final c = widget.cincin;
    final isi = c == null ? bulat : Container(padding: const EdgeInsets.all(2.5), decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: c, width: 1.6)), child: bulat);
    if (!widget.lihat || g == null) return ExcludeSemantics(child: isi);
    return Semantics(
      button: true,
      label: 'Perbesar foto ${widget.nama}',
      child: GestureDetector(
        onTap: () => showDialog<void>(context: context, builder: (c) => GestureDetector(onTap: () => Navigator.pop(c), child: InteractiveViewer(child: Center(child: Image(image: g))))),
        child: isi,
      ),
    );
  }
}

const _urutPeran = ['server', 'yayasan', 'mudir', 'wadir_kurikulum', 'wadir_tahfidz', 'wadir_kesantrian', 'admin', 'musyrif', 'guru_tahfidz', 'guru_mapel', 'petugas_kesehatan'];
int _urut(String r) => _urutPeran.contains(r) ? _urutPeran.indexOf(r) : 99;

/// Jabatan yang mudah dibaca, urut dari yang tertinggi.
List<String> jabatanStaf(Dok st) {
  final r = L.peran(st)..sort((a, b) => _urut(a) - _urut(b)), mapel = {for (final (m, _) in L.ajar(st)) mapelBawaan[m] ?? m};
  final out = [
    for (final k in r)
      switch (k) {
        'musyrif' => L.asramaDari(st['id']) == null ? 'Wali Asrama' : 'Wali Asrama ${L.asramaDari(st['id'])!['nama']}',
        'guru_tahfidz' => 'Guru Halaqah',
        'guru_mapel' => mapel.isEmpty ? 'Guru Mapel' : 'Guru ${mapel.join(', ')}',
        'wadir_kesantrian' => ada(st['pondok']) ? 'Wadir Kesantrian Pondok ${st['pondok']}' : 'Wadir Kesantrian',
        'mudir' => ada(st['mudirPondok']) ? 'Mudir Pondok ${st['mudirPondok']}' : 'Mudir',
        'admin' => 'Admin Pondok',
        'yayasan' => 'Pengurus Yayasan',
        _ => L.namaPeran[k] ?? k,
      },
    if (!r.contains('guru_mapel') && mapel.isNotEmpty) 'Guru ${mapel.join(', ')}',
  ];
  return out.isEmpty ? const ['Pengurus'] : out;
}

String hpTampil(Object? v) {
  var d = '${v ?? ''}'.replaceAll(RegExp(r'\D'), '');
  if (d.startsWith('62')) d = '0${d.substring(2)}';
  return d.replaceFirstMapped(RegExp(r'^(\d{4})(\d{4})(\d+)$'), (m) => '${m[1]} ${m[2]} ${m[3]}');
}

const _dasar = ['panggilan', 'nis', 'tempatLahir', 'lahir', 'hobi', 'cita', 'alamat', 'ayah', 'ibu', 'hpWali'];
int persenBiodata(Dok s) => (_dasar.where((k) => ada(s[k])).length / _dasar.length * 100).round();

const biodata = {
  'panggilan': 'Nama panggilan', 'nis': 'NIS', 'nisn': 'NISN', 'jk': 'Jenis kelamin', 'tempatLahir': 'Tempat lahir', 'lahir': 'Tanggal lahir', 'anakKe': 'Anak ke-', 'asalSekolah': 'Asal sekolah',
  'ayah': 'Nama ayah', 'pekerjaanAyah': 'Pekerjaan ayah', 'hpAyah': 'No. HP ayah', 'ibu': 'Nama ibu', 'pekerjaanIbu': 'Pekerjaan ibu', 'hpIbu': 'No. HP ibu', 'namaWali': 'Nama wali', 'hpWali': 'No. WA wali (utama)', 'alamat': 'Alamat', 'hobi': 'Hobi', 'cita': 'Cita-cita',
};

/// Isian cari dengan ikon kaca pembesar.
class KotakCari extends StatelessWidget {
  const KotakCari({super.key, required this.petunjuk, required this.ubah});
  final String petunjuk;
  final void Function(String) ubah;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextField(key: const Key('cari'), onChanged: ubah, textInputAction: TextInputAction.search, decoration: hiasIsian(petunjuk).copyWith(prefixIcon: const Icon(Icons.search, color: Warna.redup))),
      );
}

String _pondokStaf(Dok s) => switch (pondokStaf(s)) { [final p] => p, _ => '' };
const _kelompok = [('29', 'Pondok 29', 'Kelas 7 & 8'), ('21', 'Pondok 21', 'Kelas 9A & 9B'), ('', 'Semua pondok', '')];

class LayarDaftarAkun extends StatefulWidget {
  const LayarDaftarAkun({super.key});

  @override
  State<LayarDaftarAkun> createState() => _LayarDaftarAkunState();
}

class _LayarDaftarAkunState extends State<LayarDaftarAkun> {
  @override
  Widget build(BuildContext context) => LayarData(judul: 'Daftar Akun', bantuan: 'daftarAkun', sub: () => 'Lihat saja · ubah data lewat Data Master', kol: kolInduk2, isi: (_) => const [IsiDaftarAkun()]);
}

class IsiDaftarAkun extends StatefulWidget {
  const IsiDaftarAkun({super.key});

  @override
  State<IsiDaftarAkun> createState() => _IsiDaftarAkunState();
}

class _IsiDaftarAkunState extends State<IsiDaftarAkun> {
  String tab = 'guru', q = '';

  @override
  Widget build(BuildContext context) {
    bool cocok(String t) => q.trim().isEmpty || t.toLowerCase().contains(q.trim().toLowerCase());
    final staf = [for (final s in L.daftarStaf) if (cocok('${s['nama']} ${s['username']} ${jabatanStaf(s).join(' ')}')) s]
      ..sort((a, b) {
        int p(Dok s) => L.peran(s).map(_urut).fold(99, (x, y) => y < x ? y : x);
        return p(a) != p(b) ? p(a) - p(b) : '${a['nama']}'.compareTo('${b['nama']}');
      });
    String asr(Dok s) => '${L.asrama(s['asrama'])?['nama'] ?? 'tanpa asrama'}';
    final santri = [for (final s in L.daftarSantri) if (cocok('${s['nama']} ${s['panggilan'] ?? ''} ${s['nis'] ?? ''} ${s['ibu'] ?? ''} ${s['ayah'] ?? ''} kelas ${s['kelas']} ${asr(s)}')) s]..sort((a, b) => asr(a) != asr(b) ? asr(a).compareTo(asr(b)) : '${a['nama']}'.compareTo('${b['nama']}'));
    final deret = DeretPilih<String>(isi: [('guru', 'Guru & Pengurus (${L.daftarStaf.length})'), ('wali', 'Wali Santri (${L.daftarSantri.length})')], nilai: tab, pilih: (v) => setState(() => tab = v));
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      deret,
      deret.isiGeser(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 12),
      KotakCari(petunjuk: tab == 'guru' ? 'Cari nama atau jabatan' : 'Cari nama santri, NIS, atau orang tua', ubah: (v) => setState(() => q = v)),
      if ((tab == 'guru' ? staf : santri).isEmpty) const Keadaan('Tidak ada akun yang cocok.', ikon: Icons.group_outlined),
      for (final (p, t, k) in _kelompok)
        if (tab == 'guru')
          if ([for (final s in staf) if (_pondokStaf(s) == p) s] case final l when l.isNotEmpty)
            Kartu(judul: '$t${k.isEmpty ? '' : ' · $k'}', anak: [
              for (final s in l)
                BarisDaftar(depan: FotoAkun(id: '${s['id']}', nama: '${s['nama']}'), judul: '${s['nama']}', ket: jabatanStaf(s).join(' · '), kanan: waNomor(s['hp']).isEmpty ? null : const Icon(Icons.chat_outlined, size: 18, color: Warna.hijau, semanticLabel: 'No. WA terisi'), ketuk: () => buka<void>(context, LayarProfilStaf(id: '${s['id']}'))),
            ])
          else
            const SizedBox.shrink()
        else if ([for (final s in santri) if (L.pondokSantriDok(s) == p) s] case final l when l.isNotEmpty)
          Kartu(judul: '$t · $k', anak: [
            for (final s in l)
              BarisDaftar(
                depan: FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}'),
                judul: '${s['nama']}',
                ket: 'Wali santri · Kelas ${s['kelas']} · ${asr(s)}',
                kanan: Pil('${persenBiodata(s)}%', nada: persenBiodata(s) >= 80 ? 'green' : persenBiodata(s) >= 50 ? 'gold' : 'red'),
                ketuk: () => buka<void>(context, LayarProfilSantri(id: '${s['id']}')),
              ),
          ]),
      ])),
    ]);
  }
}

class _KartuAtas extends StatelessWidget {
  const _KartuAtas({required this.id, required this.nama, required this.sub, this.tanda = const [], this.anak = const []});
  final String id, nama, sub;
  final List<String> tanda;
  final List<Widget> anak;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(24), gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [hijau, Color(0xFF07402A)])),
        child: DefaultTextStyle.merge(
          style: const TextStyle(color: Colors.white),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              FotoAkun(id: id, nama: nama, ukuran: 68, lihat: true),
              const SizedBox(width: 14),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(nama, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)), if (sub.isNotEmpty) Text(sub, style: const TextStyle(fontSize: 13, color: Color(0xFFD5E8DD)))])),
            ]),
            if (tanda.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(spacing: 6, runSpacing: 6, children: [for (final t in tanda) Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4), decoration: BoxDecoration(color: const Color(0x26FFFFFF), borderRadius: BorderRadius.circular(20)), child: Text(t, style: const TextStyle(fontSize: 12.5)))]),
            ],
            ...anak,
          ]),
        ),
      );
}

class LayarProfilStaf extends StatelessWidget {
  const LayarProfilStaf({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Profil ustadz',
        kol: kolInduk2,
        isi: (context) {
          final s = L.staf(id);
          if (s == null) return const [Keadaan('Akun tidak ditemukan.')];
          final a = L.asramaDari(id), h = L.halaqahDari(id), pd = pondokStaf(s), ajar = <String, List<String>>{};
          for (final (m, k) in L.ajar(s)) {
            (ajar[mapelBawaan[m] ?? m] ??= []).add(k);
          }
          final kelas = {for (final (_, k) in L.ajar(s)) k}, hp = hpTampil(s['hp']);
          final angkaAtas = [if (a != null) ('Santri asrama', L.santriAsrama(a['id']).length), if (h != null) ('Santri halaqah', L.santriHalaqahId(h['id']).length), if (kelas.isNotEmpty) ('Kelas diajar', kelas.length)];
          return [
            _KartuAtas(id: id, nama: '${s['nama']}', sub: ada(s['pendek']) && s['pendek'] != s['nama'] ? 'Dipanggil ${s['pendek']}' : '', tanda: jabatanStaf(s), anak: [
              if (angkaAtas.isNotEmpty) ...[
                const SizedBox(height: 14),
                Row(children: [for (final (t, n) in angkaAtas) Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('$n', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700)), Text(t, style: const TextStyle(fontSize: 12.5, color: Color(0xFFD5E8DD)))]))]),
              ],
            ]),
            if (pd.isNotEmpty || a != null || h != null || ajar.isNotEmpty)
              Kartu(judul: 'Tugas', anak: [
                if (pd.isNotEmpty) BarisNilai('Pondok', pd.map((p) => 'Pondok $p').join(' & ')),
                if (a != null) BarisNilai('Asrama dibina', '${a['nama']}'),
                if (h != null) BarisNilai('Halaqah', '${h['nama']}'),
                for (final e in ajar.entries) BarisNilai('Mengajar ${e.key}', 'Kelas ${e.value.join(', ')}'),
              ]),
            Kartu(judul: 'Kontak', anak: [BarisNilai('No. WhatsApp', hp.isEmpty ? 'Belum diisi' : hp)]),
            if (L.peranSaya.contains('admin'))
              Kartu(judul: 'Akun (hanya Admin)', anak: [
                BarisNilai('Username', '${s['username'] ?? ''}'),
                BarisNilai('Status', s['hapus'] == true ? 'Dihapus' : s['nonaktif'] == true ? 'Nonaktif' : 'Akun aktif', nada: s['hapus'] == true ? 'red' : s['nonaktif'] == true ? 'gold' : 'green'),
                if (hp.isNotEmpty) BarisNilai('Nomor tampil di akun wali', s['tampilWali'] == false ? 'Tidak' : 'Ya'),
              ]),
            if (hp.isNotEmpty && Data.aktif!.id != id) TombolUtama(teks: 'Chat WhatsApp', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, s['hp'], "Assalamu'alaikum ${s['pendek'] ?? s['nama']}, ")),
          ];
        },
      );
}

/// Peringkat hafalan; kelas paralel (9A & 9B) satu tingkat.
({int kelas, int nKelas, int umum, int nUmum}) peringkatHafalan(Dok s) {
  final j = L.ingat('juzSemua', () => {for (final x in L.daftarSantri) x['id']: (t: tingkatKelas(x['kelas']), j: L.juzPosisi(L.hafal(x)))}), saya = j[s['id']]?.j ?? 0, kls = [for (final x in j.values) if (x.t == tingkatKelas(s['kelas'])) x.j];
  int urut(Iterable<double> l) => 1 + l.where((x) => x > saya + 1e-9).length;
  return (kelas: urut(kls), nKelas: kls.length, umum: urut(j.values.map((x) => x.j)), nUmum: j.length);
}

class LayarProfilSantri extends StatelessWidget {
  const LayarProfilSantri({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Profil santri',
        kol: const [...kolInduk2, 'setoran', 'dataAwal', 'kalender'],
        isi: (context) {
          final s = L.santri(id);
          if (s == null) return const [Keadaan('Santri tidak ditemukan.')];
          final a = L.asrama(s['asrama']), hq = L.halaqah(s['halaqah']), h = L.hafal(s), r = peringkatHafalan(s), hal = h.baris ~/ 15, p = persenBiodata(s), admin = L.peranSaya.contains('admin');
          String isi(Object? v) => ada(v) ? '$v' : 'Belum diisi';
          const atas = {'panggilan', 'nis', 'tempatLahir', 'lahir', 'ayah', 'ibu', 'namaWali', 'hpWali', 'hpAyah', 'hpIbu'};
          final lain = [for (final e in biodata.entries) if (!atas.contains(e.key) && ada(s[e.key])) (e.value, '${s[e.key]}'), for (final e in ((s['tambahan'] as Map?) ?? const {}).entries) if (ada(e.value)) ('${e.key}', '${e.value}')];
          return [
            _KartuAtas(id: 's_$id', nama: '${s['nama']}', sub: 'Kelas ${s['kelas']}, Pondok ${L.pondokSantriDok(s)}\n${[if (ada(s['nis'])) 'NIS ${s['nis']}', if (ada(s['panggilan'])) 'dipanggil ${s['panggilan']}'].join(', ')}'.trim(), anak: [
              const SizedBox(height: 14),
              const Text('Total hafalan', style: TextStyle(fontSize: 12.5, color: Color(0xFFD5E8DD))),
              Text(h.khatam ? '30 juz' : '${h.selesai.length} juz${hal > 0 ? ' $hal hal.' : ''}', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
              Text(h.khatam ? 'Khatam 30 juz' : 'Sedang menghafal Juz ${h.aktif}${hal > 0 ? ', hal. ${hal + 1}' : ''}', style: const TextStyle(fontSize: 13)),
              const SizedBox(height: 12),
              Semantics(
                label: 'Peta hafalan: ${h.selesai.length} juz selesai',
                excludeSemantics: true,
                child: Wrap(spacing: 5, runSpacing: 5, children: [
                  for (final j in urutanJuz)
                    Container(
                      width: 27,
                      height: 27,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: h.selesai.contains(j) ? const Color(0xFFF0C24B) : j == h.aktif && !h.khatam ? const Color(0x66F0C24B) : const Color(0x1FFFFFFF), borderRadius: BorderRadius.circular(7)),
                      child: Text('$j', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: h.selesai.contains(j) ? const Wt(0xFF3A2A00) : Colors.white)),
                    ),
                ]),
              ),
              const SizedBox(height: 14),
              Row(children: [
                for (final (t, n, d) in [('Peringkat kelas ${tingkatKelas(s['kelas'])}', r.kelas, r.nKelas), ('Peringkat semua santri', r.umum, r.nUmum)])
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: const TextStyle(fontSize: 12.5, color: Color(0xFFD5E8DD))), Text('$n dari $d', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))])),
              ]),
            ]),
            if (admin)
              Kartu(judul: 'Akun wali (hanya Admin)', anak: [
                _Sandi('NIS ${nisSantri(s).isEmpty ? '—' : nisSantri(s)} · sandi ${kodeHitung(s)}'),
                BarisNilai('Kelengkapan biodata', '$p%'),
                Batang(p, nada: p >= 80 ? 'green' : p >= 50 ? 'gold' : 'red'),
              ]),
            Kartu(judul: 'Ananda', anak: [
              BarisNilai('Tempat, tanggal lahir', isi([if (ada(s['tempatLahir'])) s['tempatLahir'], if (ada(s['lahir'])) L.fmtTgl('${s['lahir']}')].join(', '))),
              BarisNilai('Asrama', a == null ? 'Belum diisi' : '${a['nama']}${L.staf(a['musyrif']) == null ? '' : ' · ${L.pendek(a['musyrif'])}'}'),
              BarisNilai('Halaqah', isi(hq?['nama'])),
            ]),
            Kartu(judul: 'Orang tua / wali', anak: [
              BarisNilai('Nama ayah', isi(s['ayah'])),
              BarisNilai('Nama ibu', isi(s['ibu'])),
              if (ada(s['namaWali'])) BarisNilai('Nama wali', '${s['namaWali']}'),
              BarisNilai('No. WA wali', isi(hpTampil(s['hpWali']))),
              if (ada(s['hpAyah'])) BarisNilai('No. HP ayah', hpTampil(s['hpAyah'])),
              if (ada(s['hpIbu'])) BarisNilai('No. HP ibu', hpTampil(s['hpIbu'])),
            ]),
            if (lain.isNotEmpty) Kartu(judul: 'Biodata dari wali', anak: [for (final (k, v) in lain) BarisNilai(k, v)]),
            TombolUtama(teks: 'Buka catatan lengkap santri', ikon: Icons.assignment_outlined, ketuk: () => buka<void>(context, LayarSantri(sid: id))),
          ];
        },
      );
}

class _Sandi extends StatefulWidget {
  const _Sandi(this.isi);
  final String isi;

  @override
  State<_Sandi> createState() => _SandiState();
}

class _SandiState extends State<_Sandi> {
  bool lihat = false;

  @override
  Widget build(BuildContext context) => Row(children: [
        Expanded(child: BarisNilai('Masuk aplikasi', lihat ? widget.isi : '••••••••••')),
        IconButton(tooltip: lihat ? 'Sembunyikan kode' : 'Tampilkan kode', onPressed: () => setState(() => lihat = !lihat), icon: Icon(lihat ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20)),
      ]);
}

final _grupTim = <(String, bool Function(List<String>, Dok))>[
  ('Yayasan', (r, _) => r.contains('yayasan')), ('Mudir', (r, _) => r.contains('mudir')), ('Wakil Mudir', (r, _) => r.any((x) => x.startsWith('wadir_'))), ('Admin Pondok', (r, _) => r.contains('admin')),
  ('Wali Asrama', (r, _) => r.contains('musyrif')), ('Guru Halaqah', (r, _) => r.contains('guru_tahfidz')), ('Guru Mapel', (r, s) => r.contains('guru_mapel') || L.ajar(s).isNotEmpty), ('Petugas Kesehatan', (r, _) => r.contains('petugas_kesehatan')), ('Lainnya', (_, __) => true),
];

class LayarTim extends StatefulWidget {
  const LayarTim({super.key});

  @override
  State<LayarTim> createState() => _LayarTimState();
}

class _LayarTimState extends State<LayarTim> {
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tim',
        bantuan: 'tim',
        sub: () => '${L.daftarStaf.where((s) => s['id'] != 'admin').length} ustadz & pengurus pondok',
        kol: kolInduk2,
        isi: (context) {
          final k = q.trim().toLowerCase(), l = [for (final s in L.daftarStaf) if (s['id'] != 'admin' && (k.isEmpty || '${s['nama']} ${s['pendek'] ?? ''} ${jabatanStaf(s).join(' ')}'.toLowerCase().contains(k))) s]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
          final grup = <int, List<Dok>>{};
          for (final s in l) {
            (grup[_grupTim.indexWhere((g) => g.$2(L.peran(s), s))] ??= []).add(s);
          }
          return [
            KotakCari(petunjuk: 'Cari nama atau jabatan', ubah: (v) => setState(() => q = v)),
            if (l.isEmpty) const Keadaan('Tidak ada yang cocok.', ikon: Icons.group_outlined),
            for (final (i, (nama, _)) in _grupTim.indexed)
              if (grup[i] != null)
                Kartu(judul: '$nama (${grup[i]!.length})', anak: [
                  for (final s in grup[i]!) BarisDaftar(depan: FotoAkun(id: '${s['id']}', nama: '${s['nama']}'), judul: '${s['nama']}', ket: jabatanStaf(s).join(' · '), ketuk: () => buka<void>(context, LayarProfilStaf(id: '${s['id']}'))),
                ]),
          ];
        },
      );
}

/// Tambah, ganti, dan hapus foto profil (FotoEdit di web). [id]: id staf atau 's_' + id santri.
class TombolFoto extends StatefulWidget {
  const TombolFoto({super.key, required this.id, required this.selesai, this.foto});
  final String id;
  final VoidCallback selesai;

  /// Sudah ada foto; kosong berarti dibaca sendiri.
  final bool? foto;
  @override
  State<TombolFoto> createState() => _TombolFotoState();
}

class _TombolFotoState extends State<TombolFoto> {
  bool _punya = false;

  @override
  void initState() {
    super.initState();
    if (widget.foto == null) Data.fotoProfil(widget.id).then((f) => mounted ? setState(() => _punya = ada(f)) : null).catchError((_) {});
  }

  Future<void> _pilih() async {
    try {
      final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 640, maxHeight: 640, imageQuality: 78);
      if (x == null) return;
      final b = await x.readAsBytes();
      if (!mounted) return;
      if (b.length > 420000) return pesan(context, 'Fotonya terlalu besar. Pilih foto lain.');
      await _simpan('data:image/jpeg;base64,${base64Encode(b)}', 'Foto profil tersimpan');
    } catch (e) {
      debugPrint('foto: $e');
      if (mounted) pesan(context, 'Foto belum bisa dibuka. Coba foto lain.');
    }
  }

  Future<void> _simpan(String? f, String kata) async {
    const kosong = {'fotoBadan', 'fotoMasker', 'posterGagal'};
    final ok = await simpan(context, () => Simpan.tulis('profil', widget.id, {'foto': f ?? Simpan.hapusKolom, 'fotoTs': DateTime.now().millisecondsSinceEpoch, for (final k in kosong) k: Simpan.hapusKolom}, gabung: true), kata);
    if (!ok) return;
    await Data.fotoProfil(widget.id, ulang: true);
    if (!mounted) return;
    setState(() => _punya = f != null);
    widget.selesai();
  }

  @override
  Widget build(BuildContext context) {
    final punya = widget.foto ?? _punya;
    return Wrap(alignment: WrapAlignment.center, children: [
      TextButton.icon(onPressed: _pilih, icon: const Icon(Icons.photo_camera_outlined, size: 19), label: Text(punya ? 'Ganti foto' : 'Tambah foto')),
      if (punya)
        TextButton(
            onPressed: () async {
              if (await tanya(context, 'Hapus foto profil?', 'Foto diganti inisial nama.', 'Hapus')) await _simpan(null, 'Foto profil dihapus');
            },
            child: const Text('Hapus foto')),
    ]);
  }
}
