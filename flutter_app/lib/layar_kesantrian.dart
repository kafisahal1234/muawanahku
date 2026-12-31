// Kesantrian: menu, surat izin, catat kembali, pengajuan izin wali, histori, rekap izin dan pelanggaran
// (src/s_kesantrian.js, src/izin_aju.js). Menu Prestasi & Lomba dilepas (keputusan pemilik 28 Des 2026); data lamanya tetap tampil di rapor dan histori.

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'evaluasi.dart' show evKesantrian;
import 'layar_laporan.dart' show EvaluasiRekap;
import 'gaya.dart';
import 'layar_cetak.dart';
import 'kesantrian.dart';
import 'layar_bap.dart';
import 'layar_rekap.dart';
import 'layar_sehat.dart';
import 'material.dart';
import 'pesan_izin.dart' show alasanUntukSurat, bacaAlasan;
import 'pilih_santri.dart';
import 'riwayat.dart';
import 'sehat.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

const kolKesantrian = [...kolInduk, 'izin', 'bap', 'izinAju', 'cekSehat', 'rekapPimpinan', 'prestasi'];
String _nama(Object? sid) => '${L.santri(sid)?['nama'] ?? 'Santri tidak ditemukan'}';
String _asrama(Dok? s) => '${L.asrama(s?['asrama'])?['nama'] ?? 'Belum ada asrama'}';
int _kini() => DateTime.now().millisecondsSinceEpoch;

/// Dipanggil sekali saat aplikasi mulai: Riwayat & Koreksi bisa membuka formulir izin dan BAP.
void daftarkanLayarUbah() {
  layarUbah['izin'] = (r) => r['jenis'] == 'Skorsing' && L.get('bap', '${r['bap']}') != null ? LayarFormBap(edit: '${r['bap']}') : LayarSuratIzin(edit: '${r['id']}');
  layarPiagam = (c, sid, juz) => bukaCetak(c, juz == null ? 'Piagam khatam' : "Piagam tasmi' Juz $juz", Cetakan.piagam(sid, juz: juz), sub: L.namaSantri(sid));
  layarUbah['bap'] = (r) => LayarFormBap(edit: '${r['id']}');
}

Pil _pilIzin(Dok i) {
  if (i['status'] != 'aktif') return Pil(i['telat'] == true ? 'Kembali telat' : 'Kembali', nada: i['telat'] == true ? 'red' : 'green');
  if (L.terlambat(i)) return const Pil('Terlambat', nada: 'red');
  return i['jenis'] == 'Skorsing' ? const Pil('Skorsing', nada: 'red') : Pil(i['jenis'] == 'Keluar' ? 'Keluar' : 'Di rumah', nada: 'gold');
}

class LayarKesantrian extends StatefulWidget {
  const LayarKesantrian({super.key});

  @override
  State<LayarKesantrian> createState() => _LayarKesantrianState();
}

class _LayarKesantrianState extends State<LayarKesantrian> {
  late final a = Data.aktif!;
  late final wadir = a.peran.contains('wadir_kesantrian');
  late final pantau = a.peran.contains('mudir') ? L.mudirPondok(a.peran, a.mudirPondok)! : const ['29', '21'];
  late String pilih = !wadir && pantau.length > 1 ? 'all' : (wadir ? pondokSaya() : pantau.first);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: pilih == 'all' ? 'Kesantrian · Semua pondok' : 'Kesantrian · Pondok $pilih',
        bantuan: 'kesantrian',
        kol: kolKesantrian,
        bolehTiada: const {'bap', 'izinAju', 'cekSehat', 'rekapPimpinan', 'prestasi'},
        sub: () => wadir ? 'Wadir Kesantrian · ${L.pendek(a.id)}' : 'Pemantauan',
        kunciIsi: const Key('kesantrian-isi'),
        bawah: () => !wadir && pantau.length > 1 ? DeretPilih<String>(diKepala: true, isi: const [('all', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: pilih, pilih: (v) => setState(() => pilih = v)) : null,
        isi: (context) {
          final p = pilih == 'all' ? null : pilih, pd = p == null ? const ['29', '21'] : [p];
          final iz = [for (final i in L.izinAktif()) if (dalamPondok(p, i['santri'])) i]..sort((x, y) => (L.waktu(x['kembali']) ?? 0).compareTo(L.waktu(y['kembali']) ?? 0));
          final lambat = iz.where(L.terlambat).length, bln = bulanIni(), rp = bapRentang(pd, '$bln-01', L.today());
          final bap = aksesBap ? L.all('bap').where((b) => dalamPondok(p, b['santri']) && '${b['tanggal']}'.startsWith(bln)).length : rp.ringan + rp.sedang + rp.berat;
          final aju = ajuanIzin().where((x) => x['status'] == 'menunggu' && dalamPondok(p, x['santri'])).length;
          void ke(Widget w) => buka<void>(context, w);
          final catat = wadir;
          return [
            Kartu(anak: [DeretAngka([('Izin aktif', '${iz.length}', 'santri', null), ('Belum kembali', '$lambat', 'terlambat', lambat > 0 ? 'red' : null), ('BAP bulan ini', Toko.i.tiada('bap') || Toko.i.tiada('rekapPimpinan') ? '–' : '$bap', Toko.i.tiada('bap') || Toko.i.tiada('rekapPimpinan') ? 'perlu internet' : null, 'gold')])]),
            Kartu(judul: 'Menu Kesantrian', anak: [
              DeretUbin(anak: [
                if (catat) ...[
                  Ubin(label: 'Surat Izin', ikon: 'file', warna: 'coral', ketuk: () => ke(const LayarSuratIzin())),
                  Ubin(label: 'Catat Kembali', ikon: 'door', warna: 'emerald', angka: iz.length, ketuk: () => ke(const LayarCatatKembali())),
                ],
                if (catat || a.peran.contains('mudir')) Ubin(label: 'Pengajuan Wali', ikon: 'chat', warna: 'teal', angka: aju, ketuk: () => ke(const LayarPengajuanIzin())),
                if (catat) Ubin(label: 'Form BAP', ikon: 'clipboard', warna: 'orange', ketuk: () => ke(const LayarFormBap())),
                if (bolehLihatSehat || rekapSehatSaja) Ubin(label: 'Cek Kesehatan', ikon: 'sehat', warna: 'teal', ketuk: () => ke(const LayarCekSehat())),
                if (!a.peran.contains('yayasan') || a.peran.length > 1) ...[
                  if (catat) Ubin(label: 'Riwayat & Koreksi', ikon: 'edit', warna: 'slate', ketuk: () => ke(const LayarRiwayatModul(modul: 'kesantrian'))),
                ],
                if (aksesBap) Ubin(label: 'Histori Santri', ikon: 'user', warna: 'blue', ketuk: () => ke(LayarHistori(pondok: p))),
                if (aksesBap) Ubin(label: 'Rekap Kesantrian', ikon: 'chart', warna: 'purple', ketuk: () => ke(LayarRekapKesantrian(pondok: p))),
                Ubin(label: 'Rekap Asrama', ikon: 'moon', warna: 'indigo', ketuk: () => ke(const LayarRekapAsrama())),
                if (a.peran.contains('mudir')) Ubin(label: 'Ceklis Musyrif', ikon: 'clipboard', warna: 'emerald', ketuk: () => ke(LayarRekapCeklis(pondok: p))),
                Ubin(label: 'Izin & Pelanggaran', ikon: 'door', warna: 'pink', ketuk: () => ke(LayarIzinPelanggaran(pondok: p))),
              ]),
            ]),
            Kartu(judul: 'Santri sedang izin', kanan: Pil('${iz.length} santri', nada: 'gold'), anak: [
              if (iz.isEmpty) const Keadaan('Tidak ada santri yang sedang izin.', ikon: Icons.check),
              for (final i in iz) BarisDaftar(judul: _nama(i['santri']), ket: 'Kelas ${L.santri(i['santri'])?['kelas']} · ${i['jenis'] ?? 'Izin'} · kembali ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => ke(LayarIzinSantri(id: '${i['id']}'))),
            ]),
          ];
        },
      );
}

// ---------------- surat izin ----------------
/// Karena apa santri izin: menentukan isian absennya (sakit tidak mengurangi nilai).
class PilihSebab extends StatelessWidget {
  const PilihSebab({super.key, required this.nilai, required this.pilih, this.pendek = false});
  final String nilai;
  final bool pendek;
  final ValueChanged<String> pilih;
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Karena', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        DeretPilih<String>(isi: const [('biasa', 'Izin biasa'), ('sakit', 'Sakit')], nilai: nilai, pilih: pilih),
        const SizedBox(height: 6),
        Text(pendek ? 'Izin biasa mengurangi nilai kehadiran, sakit tidak.' : "Absen halaqah, kelas, dan Mutaba'ah terisi sendiri sampai dicatat kembali. Izin biasa mengurangi nilai, sakit tidak.", style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
      ]);
}

class LayarSuratIzin extends StatefulWidget {
  const LayarSuratIzin({super.key, this.edit, this.aju});
  final String? edit, aju;

  @override
  State<LayarSuratIzin> createState() => _LayarSuratIzinState();
}

class _LayarSuratIzinState extends State<LayarSuratIzin> {
  bool siap = false;
  String santri = '', jenis = 'Perpulangan', sebab = 'biasa', alasan = '', keluar = '', kembali = '', penjemput = '';
  String? tiba;
  static final _ortu = RegExp(r'\((ayah|ibu)\)$');

  void _awal() {
    if (siap) return;
    siap = true;
    final e = widget.edit == null ? null : L.get('izin', widget.edit!), j = widget.aju == null ? null : L.get('izinAju', widget.aju!), x = e ?? j;
    keluar = e != null ? dariIso(e['keluar']) : wibKini();
    kembali = x != null ? dariIso(x['kembali']) : wibKini(const Duration(days: 2), 17);
    if (x == null) return;
    santri = '${x['santri']}';
    jenis = '${x['jenis']}' == 'Keluar' ? 'Keluar' : (e != null ? '${e['jenis']}' : 'Perpulangan');
    alasan = '${x['alasan'] ?? ''}';
    if (e?['sebab'] == 'sakit') sebab = 'sakit';
    if (j != null && e == null) {
      final b = bacaAlasan(j['alasan']); // pilihan wali menjadi pilihan awal
      sebab = b.sebab;
      alasan = b.isi;
    }
    penjemput = '${x['penjemput'] ?? ''}';
    if (e != null && ada(e['kembaliAktual'])) tiba = dariIso(e['kembaliAktual']);
  }

  late final _nomor = idBaru('i'); // tetap sama bila Simpan diulang

  Future<void> _simpan(BuildContext context) async {
    final s = L.santri(santri);
    if (s == null) return pesan(context, 'Pilih santrinya dulu.');
    if (alasan.trim().isEmpty) return pesan(context, sebab == 'sakit' ? 'Tulis sakitnya dulu.' : 'Tulis alasannya dulu.');
    if (kembali.compareTo(keluar) <= 0) return pesan(context, 'Waktu kembali harus sesudah waktu keluar.');
    if (tiba != null && tiba!.compareTo(keluar) < 0) return pesan(context, 'Jam tiba tidak boleh sebelum jam keluar.');
    final isi = <String, dynamic>{'santri': santri, 'jenis': jenis, 'sebab': sebab, 'alasan': alasan.trim(), 'keluar': keIso(keluar), 'kembali': keIso(kembali), 'penjemput': penjemput.trim()};
    if (widget.edit != null) {
      if (tiba != null) isi.addAll({'kembaliAktual': keIso(tiba!), 'telat': telatTiba({'kembali': isi['kembali']}, keIso(tiba!))});
      isi['diubah'] = {'oleh': Data.aktif!.id, 'ts': _kini()};
      if (await simpan(context, () => Simpan.tulis('izin', widget.edit!, isi, gabung: true, ket: 'Surat izin ${s['nama']}'), 'Surat izin diperbarui') && context.mounted) Navigator.pop(context);
      return;
    }
    final id = _nomor;
    final ok = await simpan(context, () async {
      await Simpan.tulis('izin', id, {...isi, 'status': 'aktif', 'oleh': Data.aktif!.id, 'ts': _kini()});
      if (widget.aju != null) await Simpan.tulis('izinAju', widget.aju!, {'izin': id}, gabung: true);
    }, 'Izin tersimpan, langsung tampil di akun wali');
    if (ok && context.mounted) Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarIzinSantri(id: id)));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.edit != null ? 'Ubah Surat Izin' : 'Surat Izin',
        bantuan: 'suratIzin',
        kol: const [...kolInduk, 'izin', 'bap', 'izinAju'],
        bolehTiada: widget.aju == null ? const {'bap', 'izinAju'} : const {'bap'},
        sub: () => 'Kesantrian Pondok ${pondokSaya()}',
        kunciIsi: const Key('izin-form'),
        aksi: () => TombolUtama(teks: widget.edit != null ? 'Simpan perubahan' : 'Simpan surat izin', ketuk: () => _simpan(context)),
        isi: (context) {
          _awal();
          final e = widget.edit == null ? null : L.get('izin', widget.edit!), p = e == null ? pondokSaya() : L.pondokSantriDok(L.santri(e['santri']) ?? const {});
          final s = santri.isEmpty ? null : L.santri(santri);
          final tumpuk = santri.isEmpty || kembali.compareTo(keluar) <= 0 ? const <Dok>[] : izinTumpuk(santri, keIso(keluar), keIso(kembali), widget.edit);
          return [
            Kartu(judul: 'Data izin', anak: [
              IsianSantri(list: [for (final x in L.daftarSantri) if (L.pondokSantriDok(x) == p) x], nilai: santri, pilih: (v) => setState(() {
                santri = v;
                final x = L.santri(v);
                if (penjemput.isEmpty && jenis != 'Keluar' && ada(x?['ayah'])) penjemput = 'Bapak ${x!['ayah']} (ayah)';
              })),
              const Text('Jenis izin', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              DeretPilih<String>(isi: const [('Perpulangan', 'Perpulangan'), ('Keluar', 'Keluar')], nilai: jenis, pilih: (v) => setState(() {
                jenis = v;
                if (v == 'Keluar') {
                  final t = wibKini(const Duration(hours: 3));
                  kembali = '${t.substring(0, 13)}:00';
                  if (_ortu.hasMatch(penjemput)) penjemput = '';
                }
              })),
              const SizedBox(height: 14),
              PilihSebab(key: const Key('sebab'), nilai: sebab, pilih: (v) => setState(() {
                // alasan izin biasa terbaca semua guru: sakit yang ditulis wali tidak ikut bila diputuskan izin biasa
                final j = widget.aju == null ? null : L.get('izinAju', widget.aju!)?['alasan'];
                if (j != null && alasan.trim() == alasanUntukSurat(j, sebab)) alasan = alasanUntukSurat(j, v);
                sebab = v;
              })),
              const SizedBox(height: 14),
              IsianTeks(
                key: const Key('alasan'), label: sebab == 'sakit' ? 'Sakit apa' : 'Alasan', nilai: alasan, baris: 2, //
                contoh: sebab == 'sakit' ? 'Misal: demam, berobat di rumah' : 'Misal: acara keluarga',
                petunjuk: sebab == 'sakit' ? 'Terbaca wali asrama, Kesantrian, Mudir, dan orang tuanya. Guru lain hanya melihat kata Sakit.' : 'Terbaca juga di menu Asrama milik musyrifnya.',
                ubah: (v) => alasan = v,
              ),
            ]),
            Kartu(judul: 'Waktu dan penjemput', anak: [
              IsianWaktu(label: 'Keluar', nilai: keluar, ubah: (v) => setState(() => keluar = v)),
              IsianWaktu(label: 'Kembali', nilai: kembali, ubah: (v) => setState(() => kembali = v), petunjuk: kembali.compareTo(keluar) <= 0 ? 'Waktu kembali harus sesudah waktu keluar.' : null),
              IsianTeks(label: jenis == 'Keluar' ? 'Pendamping' : 'Penjemput', nilai: penjemput, contoh: jenis == 'Keluar' ? 'Misal: Ust. pembina asrama' : 'Nama dan hubungan, misal Bapak Hasan (ayah)', ubah: (v) => penjemput = v,
                  petunjuk: s == null ? null : ada(s['hpWali']) ? 'No. HP mengikuti data wali: ${s['hpWali']}' : 'No. HP mengikuti data wali (diisi Admin di biodata santri).'),
              if (tiba != null) IsianWaktu(label: 'Tiba di pondok', nilai: tiba!, ubah: (v) => setState(() => tiba = v), petunjuk: 'Terlambat dihitung ulang dari jam tiba ini.'),
            ]),
            if (tumpuk.isNotEmpty) Perhatian('Santri ini masih punya izin yang berlaku: ${tumpuk.map((i) => '${i['jenis']} ${L.fmtDT(i['keluar'])} sampai ${L.fmtDT(i['kembali'])}').join('; ')}. Periksa dulu agar tidak tercatat dua kali${widget.edit != null ? '' : ', atau catat kembali izin yang lama'}.'),
          ];
        },
      );
}

class LayarIzinSantri extends StatelessWidget {
  const LayarIzinSantri({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Surat Izin',
        kol: const [...kolInduk, 'izin', 'bap'],
        bolehTiada: const {'bap'},
        sub: () => L.get('izin', id) == null ? '' : L.get('izin', id)!['status'] == 'aktif' ? 'Sedang berlaku' : 'Sudah kembali',
        isi: (context) {
          final i = L.get('izin', id), s = L.santri(i?['santri']);
          if (i == null || s == null) return const [Keadaan('Data tidak ditemukan.')];
          final sk = i['jenis'] == 'Skorsing', aktif = i['status'] == 'aktif', telat = aktif && L.terlambat(i), alasan = L.alasanSurat(i);
          return [
            Kartu(pita: true, anak: [
              Center(child: Text(sk ? 'SKORSING' : 'SURAT IZIN ${'${i['jenis']}'.toUpperCase()}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, letterSpacing: .4))),
              Center(child: Text('No. ${nomorIzin(i)} · Pondok ${L.pondokSantriDok(s)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
              const Divider(height: 24),
              BarisNilai('Nama santri', '${s['nama']}'),
              BarisNilai('Kelas / asrama', '${s['kelas']} · ${_asrama(s)}'),
              if (!sk) BarisNilai('Karena', i['sebab'] == 'sakit' ? 'Sakit' : 'Izin biasa'),
              if (alasan != null) BarisNilai('Alasan', ada(alasan) ? alasan : Toko.i.basi('izin') ? 'Perlu internet untuk melihatnya' : '—'),
              BarisNilai('Keluar', L.fmtDT(i['keluar'])),
              BarisNilai('Kembali', L.fmtDT(i['kembali']), nada: telat ? 'red' : null),
              BarisNilai(i['jenis'] == 'Keluar' ? 'Pendamping' : 'Penjemput', ada(i['penjemput']) ? '${i['penjemput']}' : '—'),
              if (ada(s['hpWali'])) BarisNilai('No. HP wali', '${s['hpWali']}'),
              BarisNilai('Dicatat oleh', L.pendek(i['oleh'])),
              if (!aktif) BarisNilai('Kembali pada', '${L.fmtDT(i['kembaliAktual'])}${i['telat'] == true ? ' · terlambat' : ''}', nada: i['telat'] == true ? 'red' : 'green'),
            ]),
            if (alasan == null) const Catatan('Rincian sakit dan suratnya hanya dibuka wali asrama dan Kesantrian.') else TombolUtama(
              key: const Key('izin-cetak'),
              teks: sk ? 'Lihat surat skorsing' : 'Lihat dan unduh surat izin',
              ikon: Icons.description_outlined,
              garis: true,
              ketuk: () async => bukaCetak(context, sk ? 'Surat skorsing' : 'Surat izin', sk && ada(i['bap']) ? Cetakan.surat('skorsing', '${i['bap']}', '${s['id']}') : Cetakan.surat('izin', id, '${s['id']}'), sub: '${s['nama']}'),
            ),
            const SizedBox(height: 10),
            if (!Data.aktif!.wali) ...[
            if (!ada(s['hpWali'])) const Catatan(tanpaWa) else TombolUtama(teks: telat ? 'Tanyakan ke wali lewat WhatsApp' : 'Kabari wali lewat WhatsApp', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, s['hpWali'], !aktif ? pesanKembali(s, i) : telat ? pesanTelat(s, i) : pesanIzin(s, i))),
            const SizedBox(height: 10),
            TombolKoreksi(col: 'izin', rec: i, label: sk ? 'Ubah / hapus skorsing' : 'Ubah / hapus izin ini'),
            ],
          ];
        },
      );
}

class LayarCatatKembali extends StatelessWidget {
  const LayarCatatKembali({super.key});

  Future<void> _catat(BuildContext context, Dok i) {
    var jam = wibKini();
    return lembar<void>(context, 'Catat sudah kembali', (c, set) {
      final iso = keIso(jam), salah = (L.waktu(iso) ?? 0) < (L.waktu(i['keluar']) ?? 0) || (L.waktu(iso) ?? 0) > L.kini() + 10 * 60000;
      return [
        Text('${_nama(i['santri'])} · ${i['jenis']} · batas kembali ${L.fmtDT(i['kembali'])}', style: const TextStyle(fontSize: 14)),
        const SizedBox(height: 12),
        IsianWaktu(label: 'Jam tiba di pondok', nilai: jam, ubah: (v) => set(() => jam = v), petunjuk: 'Ubah bila santri tiba lebih awal dari saat ini dicatat.'),
        Text(salah ? 'Jam tiba tidak boleh sebelum jam keluar (${L.fmtDT(i['keluar'])}) atau setelah saat ini.' : telatTiba(i, iso) ? 'Tercatat terlambat kembali.' : 'Tepat waktu.', style: TextStyle(fontSize: 13, color: salah || telatTiba(i, iso) ? Warna.merah : Warna.hijau, fontWeight: FontWeight.w600)),
        const SizedBox(height: 12),
        TombolUtama(
          key: const Key('catat-kembali'),
          teks: 'Catat sudah kembali',
          ketuk: salah
              ? null
              : () async {
                  final x = L.get('izin', '${i['id']}'); // bisa jadi sudah dicatat orang lain
                  if (x == null || x['status'] != 'aktif') {
                    Navigator.pop(c);
                    return pesan(context, 'Izin ini sudah dicatat kembali.');
                  }
                  final telat = telatTiba(x, iso);
                  if (await simpan(context, () => Simpan.tulis('izin', '${i['id']}', {'status': 'kembali', 'kembaliAktual': iso, 'telat': telat, 'kembaliOleh': Data.aktif!.id, 'kembaliTs': _kini()}, gabung: true, ket: 'Catat kembali ${_nama(i['santri'])}'), telat ? 'Tercatat kembali, terlambat' : 'Tercatat sudah kembali') && c.mounted) Navigator.pop(c);
                },
        ),
      ];
    });
  }

  @override
  Widget build(BuildContext context) {
    final p = pondokSaya();
    List<Dok> l() => [for (final i in L.izinAktif()) if (dalamPondok(p, i['santri'])) i]..sort((a, b) => (L.waktu(a['kembali']) ?? 0).compareTo(L.waktu(b['kembali']) ?? 0));
    return LayarData(
      judul: 'Catat Kembali',
      bantuan: 'catatKembali',
      kol: const [...kolInduk, 'izin'],
      sub: () => 'Pondok $p · ${l().length} santri sedang izin',
      kunciIsi: const Key('kembali-isi'),
      isi: (context) => [
        if (l().isEmpty)
          const Keadaan('Tidak ada santri yang sedang izin.', ikon: Icons.check)
        else
          Kartu(anak: [
            for (final i in l())
              BarisDaftar(
                key: Key('kembali-${i['id']}'),
                judul: _nama(i['santri']),
                ket: '${i['jenis']} · kembali ${L.fmtDT(i['kembali'])}${L.terlambat(i) ? ' · terlambat' : ''}',
                nadaKet: L.terlambat(i) ? Warna.merah : null,
                kanan: const Text('Sudah kembali', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.hijau)),
                ketuk: () => _catat(context, i),
              ),
          ]),
      ],
    );
  }
}

// ---------------- pengajuan izin dari wali ----------------
class LayarPengajuanIzin extends StatefulWidget {
  const LayarPengajuanIzin({super.key});

  @override
  State<LayarPengajuanIzin> createState() => _LayarPengajuanIzinState();
}

class _LayarPengajuanIzinState extends State<LayarPengajuanIzin> {
  String tab = 'menunggu';
  final sebab = <Object?, String>{};
  String _karena(Dok a) => sebab[a['id']] ?? bacaAlasan(a['alasan']).sebab; // pilihan wali menjadi pilihan awal, Kesantrian yang memutuskan
  static const _jenis = {'Perpulangan': 'Pulang', 'Keluar': 'Keluar', 'Jenguk': 'Jenguk'};
  static const _status = {'menunggu': ('Menunggu', 'gold'), 'disetujui': ('Disetujui', 'green'), 'ditolak': ('Belum disetujui', 'red')};

  Future<void> _putus(Dok a, String status, [String catatan = '']) async {
    final kini = L.get('izinAju', '${a['id']}');
    if (kini == null || kini['status'] != 'menunggu') return pesan(context, 'Pengajuan ini sudah dijawab.');
    final s = L.santri(a['santri'])!, surat = status == 'disetujui' && a['jenis'] != 'Jenguk', saya = Data.aktif!.id;
    await simpan(context, () => Simpan.sekali('i', {'aju': a['id'], 'status': status}, (izin) async {
      if (surat) {
        await Simpan.tulis('izin', izin, {
          'santri': a['santri'], 'jenis': a['jenis'] == 'Keluar' ? 'Keluar' : 'Perpulangan', 'sebab': _karena(a), 'alasan': alasanUntukSurat(a['alasan'], _karena(a)), 'keluar': a['keluar'], 'kembali': a['kembali'],
          'penjemput': ada(a['penjemput']) ? a['penjemput'] : (ada(s['ayah']) && a['jenis'] != 'Keluar' ? 'Bapak ${s['ayah']} (ayah)' : ''), 'status': 'aktif', 'oleh': saya, 'ts': _kini(), 'aju': a['id'],
        });
      }
      await Simpan.tulis('izinAju', '${a['id']}', {'status': status, 'putusan': {'oleh': saya, 'ts': _kini(), if (catatan.isNotEmpty) 'catatan': catatan}, if (surat) 'izin': izin}, gabung: true);
    }), status == 'disetujui' ? (surat ? 'Disetujui · surat izin dibuat, wali mendapat kabar' : 'Disetujui · wali mendapat kabar') : 'Jawaban terkirim ke wali');
  }

  Future<void> _tolak(Dok a) {
    var cat = '';
    return lembar<void>(context, 'Belum disetujui', (c, _) => [
          IsianTeks(label: 'Catatan untuk wali (opsional)', nilai: '', baris: 2, maks: 200, contoh: 'Misal: mohon ajukan setelah ujian selesai', ubah: (v) => cat = v),
          TombolUtama(teks: 'Kirim jawaban', ketuk: () async {
            Navigator.pop(c);
            await _putus(a, 'ditolak', cat.trim());
          }),
        ]);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengajuan Izin Wali',
        kol: const [...kolInduk, 'izin', 'izinAju'],
        sub: () => '${ajuanIzin().where((a) => a['status'] == 'menunggu').length} menunggu jawaban',
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('menunggu', 'Menunggu'), ('selesai', 'Sudah dijawab')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (context) {
          final l = [for (final a in ajuanIzin()) if ((a['status'] == 'menunggu') == (tab == 'menunggu')) a].take(60);
          return [
            if (l.isEmpty) Keadaan(tab == 'menunggu' ? 'Tidak ada pengajuan yang menunggu.' : 'Belum ada pengajuan yang dijawab.', ikon: Icons.door_front_door_outlined),
            for (final a in l)
              () {
                final s = L.santri(a['santri'])!, bisa = bolehPutusIzin(s), jenguk = a['jenis'] == 'Jenguk', pu = a['putusan'] as Map?;
                final (t, n) = _status[a['status']] ?? _status['menunggu']!;
                final tumpuk = jenguk ? const <Dok>[] : izinTumpuk('${s['id']}', '${a['keluar']}', '${a['kembali']}');
                return Kartu(key: Key('aju-${a['id']}'), judul: '${s['nama']}', kanan: Pil(t, nada: n), anak: [
                  Text('Kelas ${s['kelas']} · ${_asrama(s)} · Pondok ${L.pondokSantriDok(s)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  BarisNilai('Jenis', _jenis[a['jenis']] ?? '${a['jenis']}'),
                  BarisNilai(jenguk ? 'Waktu' : 'Keluar', L.fmtDT(a['keluar'])),
                  if (!jenguk) BarisNilai('Kembali', L.fmtDT(a['kembali'])),
                  BarisNilai(!jenguk && bacaAlasan(a['alasan']).sebab == 'sakit' ? 'Sakit' : 'Keperluan', jenguk ? '${a['alasan'] ?? ''}' : bacaAlasan(a['alasan']).isi),
                  if (ada(a['penjemput'])) BarisNilai('Penjemput', '${a['penjemput']}'),
                  BarisNilai('Diajukan', L.fmtDT(a['ts'])),
                  if (pu != null) BarisNilai('Dijawab', '${L.pendek(pu['oleh'])} · ${L.fmtDT(pu['ts'])}${ada(pu['catatan']) ? ' · ${pu['catatan']}' : ''}'),
                  if (a['status'] == 'menunggu') ...[
                    if (tumpuk.isNotEmpty) Text('Santri ini masih punya izin yang berlaku sampai ${L.fmtDT(tumpuk.first['kembali'])}.', style: const TextStyle(fontSize: 13, color: Warna.merah)),
                    const SizedBox(height: 10),
                    if (bisa) ...[
                      if (!jenguk) ...[PilihSebab(pendek: true, nilai: _karena(a), pilih: (v) => setState(() => sebab[a['id']] = v)), const SizedBox(height: 12)],
                      TombolUtama(teks: jenguk ? 'Setujui' : 'Setujui & buat surat izin', ketuk: () => _putus(a, 'disetujui')),
                      const SizedBox(height: 8),
                      TombolUtama(teks: 'Belum disetujui', ikon: null, garis: true, ketuk: () => _tolak(a)),
                    ] else
                      const Text('Diputuskan oleh Wadir Kesantrian / Mudir.', style: TextStyle(fontSize: 13, color: Warna.redup)),
                  ],
                  if (a['status'] == 'disetujui' && !jenguk && bisa && !ada(a['izin'])) TextButton(onPressed: () => buka<void>(context, LayarSuratIzin(aju: '${a['id']}')), child: const Text('Buat surat izin saat santri keluar')),
                  if (ada(a['izin'])) TextButton(onPressed: () => buka<void>(context, LayarIzinSantri(id: '${a['izin']}')), child: const Text('Lihat surat izin')),
                ]);
              }(),
          ];
        },
      );
}

// ---------------- histori dan rekap ----------------
class LayarHistori extends StatefulWidget {
  const LayarHistori({super.key, this.pondok});
  final String? pondok;

  @override
  State<LayarHistori> createState() => _LayarHistoriState();
}

class _LayarHistoriState extends State<LayarHistori> {
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Histori Santri',
        bantuan: 'histori',
        kol: const [...kolInduk, 'izin', 'bap'],
        sub: () => widget.pondok == null ? 'Semua pondok' : 'Pondok ${widget.pondok}',
        isi: (context) {
          final k = q.trim().toLowerCase(), l = [for (final s in L.daftarSantri) if ((widget.pondok == null || L.pondokSantriDok(s) == widget.pondok) && (k.isEmpty || '${s['nama']}'.toLowerCase().contains(k))) s];
          return [
            Padding(padding: const EdgeInsets.only(bottom: 12), child: TextField(decoration: hiasIsian('Cari nama santri').copyWith(prefixIcon: const Icon(Icons.search)), onChanged: (v) => setState(() => q = v))),
            if (l.isEmpty) const Keadaan('Santri tidak ditemukan.') else
              Kartu(anak: [
                for (final s in l)
                  () {
                    final p = poinSantri(s['id']);
                    return BarisDaftar(judul: '${s['nama']}', ket: 'Kelas ${s['kelas']} · ${_asrama(s)}', kanan: Pil('$p poin', nada: p > 0 ? 'red' : 'green'), ketuk: () => buka<void>(context, LayarHistoriSantri(sid: '${s['id']}')));
                  }(),
              ]),
          ];
        },
      );
}

/// Izin dan BAP satu santri menurut waktu.
class LayarHistoriSantri extends StatelessWidget {
  const LayarHistoriSantri({super.key, required this.sid});
  final String sid;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Histori Santri',
        bantuan: 'histori',
        kol: const [...kolInduk, 'izin', 'bap', 'prestasi'],
        sub: () => _nama(sid),
        isi: (context) {
          int ts(Dok x) => ((x['ts'] as num?) ?? 0).toInt();
          final iz = [for (final i in L.all('izin')) if (i['santri'] == sid) i]..sort((a, b) => ts(b) - ts(a));
          final bp = bolehBap(L.santri(sid)) ? ([for (final b in L.all('bap')) if (b['santri'] == sid) b]..sort((a, b) => ts(b) - ts(a))) : null;
          final pr = [for (final p in L.all('prestasi')) if (p['santri'] == sid) p]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
          return [
            Kartu(anak: [DeretAngka([('Poin', bp == null ? '—' : '${poinSantri(sid)}', null, bp != null && poinSantri(sid) > 0 ? 'red' : null), ('Izin', '${iz.length}', null, null), ('Terlambat', '${iz.where((i) => i['telat'] == true || L.terlambat(i)).length}', null, null)])]),
            Kartu(judul: 'Perizinan', anak: [
              if (iz.isEmpty) const Keadaan('Belum ada izin.'),
              for (final i in iz) BarisDaftar(judul: '${i['jenis']} · ${L.karenaSurat(i)}', ket: '${L.fmtDT(i['keluar'])} sampai ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}'))),
            ]),
            if (bp != null)
              Kartu(judul: 'Pelanggaran (BAP)', anak: [
                if (bp.isEmpty) const Keadaan('Belum ada BAP.', ikon: Icons.check),
                for (final b in bp) BarisDaftar(judul: namaPelanggaran(b), ket: '${L.fmtTgl('${b['tanggal']}')} · ${namaTindakan(b['tindakan'])}', kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              ]),
            if (pr.isNotEmpty) Kartu(judul: 'Prestasi', anak: [for (final p in pr) BarisDaftar(judul: '${p['capaian']}, ${p['lomba']}', ket: '${p['tingkat']} · ${L.fmtTgl('${p['tanggal']}')}')]),
          ];
        },
      );
}

/// Rekap izin dan rekap pelanggaran dalam satu menu bertab (web v21.4, src/s_gabung.js).
class LayarIzinPelanggaran extends StatefulWidget {
  const LayarIzinPelanggaran({super.key, this.pondok, this.tab = 'izin'});
  final String? pondok;
  final String tab;

  @override
  State<LayarIzinPelanggaran> createState() => _LayarIzinPelanggaranState();
}

class _LayarIzinPelanggaranState extends State<LayarIzinPelanggaran> {
  late String tab = widget.tab;

  Widget _pilih() => DeretPilih<String>(diKepala: true, isi: const [('izin', 'Izin & pulang'), ('pelanggaran', 'Pelanggaran')], nilai: tab, pilih: (v) => setState(() => tab = v));

  @override
  Widget build(BuildContext context) => tab == 'izin' ? LayarRekapIzin(pondok: widget.pondok, gabung: _pilih) : LayarRekapPelanggaran(pondok: widget.pondok, gabung: _pilih);
}

class LayarRekapIzin extends StatefulWidget {
  const LayarRekapIzin({super.key, this.pondok, this.gabung});
  final String? pondok;
  final Widget Function()? gabung; // pilihan tab saat menjadi bagian menu Izin & Pelanggaran

  @override
  State<LayarRekapIzin> createState() => _LayarRekapIzinState();
}

class _LayarRekapIzinState extends State<LayarRekapIzin> {
  String f = 'aktif';

  Widget _saring(bool kepala) => DeretPilih<String>(diKepala: kepala, isi: const [('aktif', 'Aktif'), ('selesai', 'Selesai'), ('semua', 'Semua')], nilai: f, pilih: (v) => setState(() => f = v));

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.gabung == null ? 'Rekap Izin' : 'Izin & Pelanggaran',
        bantuan: 'rekapIzin',
        kol: const [...kolInduk, 'izin', 'bap'],
        sub: () => widget.pondok == null ? 'Semua pondok' : 'Pondok ${widget.pondok}',
        bawah: widget.gabung ?? () => _saring(true),
        isi: (context) {
          final l = [for (final i in L.all('izin')) if (dalamPondok(widget.pondok, i['santri']) && (f == 'semua' || (i['status'] == 'aktif') == (f == 'aktif'))) i]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
          return [
            if (widget.gabung != null) ...[_saring(false), const SizedBox(height: 12)],
            if (l.isEmpty) const Keadaan('Tidak ada data izin.') else
              Kartu(anak: [for (final i in l.take(200)) BarisDaftar(judul: _nama(i['santri']), ket: '${i['jenis']} · ${L.fmtDT(i['keluar'])} → ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}')))]),
          ];
        },
      );
}

class LayarRekapPelanggaran extends StatelessWidget {
  const LayarRekapPelanggaran({super.key, this.pondok, this.gabung});
  final String? pondok;
  final Widget Function()? gabung;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: gabung == null ? 'Rekap Pelanggaran' : 'Izin & Pelanggaran',
        bawah: gabung,
        bantuan: 'rekapPelanggaran',
        kol: const [...kolInduk, 'izin', 'bap', 'rekapPimpinan', 'tindakLanjut'],
        sub: () => pondok == null ? 'Dari BAP · semua pondok' : 'Dari BAP · Pondok $pondok',
        isi: (context) {
          final rg = L.periodeRange('bulanan', L.today());
          final santri = [for (final s in L.daftarSantri) if (pondok == null || L.pondokSantriDok(s) == pondok) s];
          final a = bapRentang(pondok == null ? const ['29', '21'] : [pondok!], rg.dari, rg.sampai);
          final izin = [if (!aksesBap) for (final s in santri) L.izinDalam(s['id'], rg)], nIzin = izin.fold(0, (x, i) => x + i.n), nTelat = izin.fold(0, (x, i) => x + i.telat);
          final poin = [for (final s in santri) if (poinSantri(s['id']) > 0) (s, poinSantri(s['id']))]..sort((x, y) => y.$2 - x.$2);
          final baru = [for (final b in L.all('bap')) if (dalamPondok(pondok, b['santri'])) b]..sort((x, y) => ((y['ts'] ?? 0) as num).compareTo((x['ts'] ?? 0) as num));
          return [
            if (!aksesBap) const Catatan('Nama santri, poin per santri, dan rincian BAP dipegang para Wadir dan wali asrama. Di akun ini tampil rekap angkanya saja.'),
            // Mudir dan Yayasan: angka saja, tanpa nama santri
            if (!aksesBap)
              Kartu(judul: rg.label, anak: [
                DeretAngka([('Ringan', '${a.ringan}', null, a.ringan > 0 ? 'gold' : null), ('Sedang', '${a.sedang}', null, a.sedang > 0 ? 'red' : null), ('Berat', '${a.berat}', null, a.berat > 0 ? 'red' : null)]),
                const SizedBox(height: 10),
                DeretAngka([('Total poin', '${a.poin}', null, a.poin > 0 ? 'red' : null), ('Izin keluar', '$nIzin', null, null), ('Terlambat', '$nTelat', null, nTelat > 0 ? 'red' : null)]),
              ])
            else
              EvaluasiRekap(kunci: 'pelanggaran|$pondok', jenis: 'bulanan', rg: rg, buat: (x) => evKesantrian(santri, x)),
            if (aksesBap) ...[
              Kartu(judul: 'Poin tertinggi', anak: [
                if (poin.isEmpty) const Keadaan('Belum ada pelanggaran tercatat.', ikon: Icons.check),
                for (final (s, p) in poin.take(50)) BarisDaftar(judul: '${s['nama']}', ket: 'Kelas ${s['kelas']} · ${_asrama(s)}', kanan: Pil('$p poin', nada: 'red'), ketuk: () => buka<void>(context, LayarHistoriSantri(sid: '${s['id']}'))),
              ]),
              Kartu(judul: 'BAP terbaru', anak: [
                if (baru.isEmpty) const Keadaan('Belum ada BAP.'),
                for (final b in baru.take(15)) BarisDaftar(judul: _nama(b['santri']), ket: '${namaPelanggaran(b)} · ${L.fmtTgl('${b['tanggal']}')}', kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              ]),
            ],
          ];
        },
      );
}
