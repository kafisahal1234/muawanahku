// Kesantrian: menu, surat izin, catat kembali, pengajuan izin wali, histori, rekap izin dan pelanggaran, prestasi
// (src/s_kesantrian.js, src/izin_aju.js, bagian prestasi src/catatan_santri.js).
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'kesantrian.dart';
import 'layar_bap.dart';
import 'layar_rekap.dart';
import 'layar_sehat.dart';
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
          final catat = wadir || a.peran.contains('admin');
          return [
            Kartu(anak: [DeretAngka([('Izin aktif', '${iz.length}', 'santri', null), ('Belum kembali', '$lambat', 'terlambat', lambat > 0 ? 'red' : null), ('BAP bulan ini', '$bap', null, 'gold')])]),
            Kartu(judul: 'Menu Kesantrian', anak: [
              DeretUbin(anak: [
                if (catat) ...[
                  Ubin(label: 'Surat Izin', ikon: 'file', warna: 'coral', ketuk: () => ke(const LayarSuratIzin())),
                  Ubin(label: 'Catat Kembali', ikon: 'door', warna: 'emerald', angka: iz.length, ketuk: () => ke(const LayarCatatKembali())),
                ],
                if (catat || a.peran.contains('mudir')) Ubin(label: 'Pengajuan Wali', ikon: 'users', warna: 'teal', angka: aju, ketuk: () => ke(const LayarPengajuanIzin())),
                if (catat) Ubin(label: 'Form BAP', ikon: 'clipboard', warna: 'orange', ketuk: () => ke(const LayarFormBap())),
                if (bolehLihatSehat || rekapSehatSaja) Ubin(label: 'Cek Kesehatan', ikon: 'sehat', warna: 'teal', ketuk: () => ke(const LayarCekSehat())),
                if (!a.peran.contains('yayasan') || a.peran.length > 1) ...[
                  Ubin(label: 'Prestasi & Lomba', ikon: 'award', warna: 'gold', ketuk: () => ke(LayarPrestasi(pondok: p))),
                  if (catat) Ubin(label: 'Riwayat & Koreksi', ikon: 'edit', warna: 'slate', ketuk: () => ke(const LayarRiwayatModul(modul: 'kesantrian'))),
                ],
                if (aksesBap) Ubin(label: 'Histori Santri', ikon: 'user', warna: 'blue', ketuk: () => ke(LayarHistori(pondok: p))),
                Ubin(label: 'Rekap Kesantrian', ikon: 'chart', warna: 'purple', ketuk: () => ke(aksesBap ? LayarRekapKesantrian(pondok: p) : LayarRekapPelanggaran(pondok: p))),
                Ubin(label: 'Rekap Asrama', ikon: 'moon', warna: 'indigo', ketuk: () => ke(const LayarRekapAsrama())),
                Ubin(label: 'Rekap Izin', ikon: 'calendar', warna: 'teal', ketuk: () => ke(LayarRekapIzin(pondok: p))),
                Ubin(label: 'Rekap Pelanggaran', ikon: 'alert', warna: 'pink', ketuk: () => ke(LayarRekapPelanggaran(pondok: p))),
              ]),
            ]),
            Kartu(judul: 'Santri sedang izin', kanan: Pil('${iz.length} santri', nada: 'gold'), anak: [
              if (iz.isEmpty) const Keadaan('Tidak ada santri yang sedang izin.', ikon: Icons.check),
              for (final i in iz) BarisDaftar(judul: _nama(i['santri']), ket: 'Kelas ${L.santri(i['santri'])?['kelas']} · ${i['jenis']} · kembali ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => ke(LayarIzinSantri(id: '${i['id']}'))),
            ]),
          ];
        },
      );
}

// ---------------- surat izin ----------------
class LayarSuratIzin extends StatefulWidget {
  const LayarSuratIzin({super.key, this.edit, this.aju});
  final String? edit, aju;

  @override
  State<LayarSuratIzin> createState() => _LayarSuratIzinState();
}

class _LayarSuratIzinState extends State<LayarSuratIzin> {
  bool siap = false;
  String santri = '', jenis = 'Perpulangan', alasan = '', keluar = '', kembali = '', penjemput = '';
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
    penjemput = '${x['penjemput'] ?? ''}';
    if (e != null && ada(e['kembaliAktual'])) tiba = dariIso(e['kembaliAktual']);
  }

  Future<void> _simpan(BuildContext context) async {
    final s = L.santri(santri);
    if (s == null) return pesan(context, 'Pilih santrinya dulu.');
    if (alasan.trim().isEmpty) return pesan(context, 'Tulis alasannya dulu.');
    if (kembali.compareTo(keluar) <= 0) return pesan(context, 'Waktu kembali harus sesudah waktu keluar.');
    if (tiba != null && tiba!.compareTo(keluar) < 0) return pesan(context, 'Jam tiba tidak boleh sebelum jam keluar.');
    final tumpuk = izinTumpuk(santri, keIso(keluar), keIso(kembali), widget.edit);
    if (!await tanya(context, widget.edit != null ? 'Simpan perubahan izin?' : 'Simpan surat izin?', '${s['nama']} · $jenis sampai ${L.fmtDT(keIso(kembali))}.${tumpuk.isEmpty ? '' : ' Santri ini masih punya izin lain yang berlaku.'}', 'Simpan') || !context.mounted) return;
    final isi = <String, dynamic>{'santri': santri, 'jenis': jenis, 'alasan': alasan.trim(), 'keluar': keIso(keluar), 'kembali': keIso(kembali), 'penjemput': penjemput.trim()};
    if (widget.edit != null) {
      if (tiba != null) isi.addAll({'kembaliAktual': keIso(tiba!), 'telat': telatTiba({'kembali': isi['kembali']}, keIso(tiba!))});
      isi['diubah'] = {'oleh': Data.aktif!.id, 'ts': _kini()};
      if (await simpan(context, () => Simpan.tulis('izin', widget.edit!, isi, gabung: true, ket: 'Surat izin ${s['nama']}'), 'Surat izin diperbarui') && context.mounted) Navigator.pop(context);
      return;
    }
    final id = idBaru('i');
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
        sub: () => 'Kesantrian Pondok ${pondokSaya()}',
        kunciIsi: const Key('izin-form'),
        aksi: () => TombolUtama(teks: widget.edit != null ? 'Simpan perubahan' : 'Simpan surat izin', ketuk: () => _simpan(context)),
        isi: (context) {
          _awal();
          final e = widget.edit == null ? null : L.get('izin', widget.edit!), p = e == null ? pondokSaya() : L.pondokSantriDok(L.santri(e['santri']) ?? const {});
          final s = santri.isEmpty ? null : L.santri(santri), semua = Data.aktif!.peran.contains('admin');
          final tumpuk = santri.isEmpty || kembali.compareTo(keluar) <= 0 ? const <Dok>[] : izinTumpuk(santri, keIso(keluar), keIso(kembali), widget.edit);
          return [
            Kartu(judul: 'Data izin', anak: [
              IsianSantri(list: [for (final x in L.daftarSantri) if (semua || L.pondokSantriDok(x) == p) x], nilai: santri, pilih: (v) => setState(() {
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
              IsianTeks(key: const Key('alasan'), label: 'Alasan', nilai: alasan, baris: 2, contoh: 'Misal: acara keluarga', ubah: (v) => alasan = v),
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
        bantuan: 'izinView',
        kol: const [...kolInduk, 'izin', 'bap'],
        sub: () => L.get('izin', id) == null ? '' : L.get('izin', id)!['status'] == 'aktif' ? 'Sedang berlaku' : 'Sudah kembali',
        isi: (context) {
          final i = L.get('izin', id), s = L.santri(i?['santri']);
          if (i == null || s == null) return const [Keadaan('Data tidak ditemukan.')];
          final sk = i['jenis'] == 'Skorsing', aktif = i['status'] == 'aktif', telat = aktif && L.terlambat(i);
          return [
            Kartu(anak: [
              Center(child: Text(sk ? 'SKORSING' : 'SURAT IZIN ${'${i['jenis']}'.toUpperCase()}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, letterSpacing: .4))),
              Center(child: Text('No. ${nomorIzin(i)} · Pondok ${L.pondokSantriDok(s)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
              const Divider(height: 24),
              BarisNilai('Nama santri', '${s['nama']}'),
              BarisNilai('Kelas / asrama', '${s['kelas']} · ${_asrama(s)}'),
              BarisNilai('Alasan', '${i['alasan'] ?? '—'}'),
              BarisNilai('Keluar', L.fmtDT(i['keluar'])),
              BarisNilai('Kembali', L.fmtDT(i['kembali']), nada: telat ? 'red' : null),
              BarisNilai(i['jenis'] == 'Keluar' ? 'Pendamping' : 'Penjemput', ada(i['penjemput']) ? '${i['penjemput']}' : '—'),
              if (ada(s['hpWali'])) BarisNilai('No. HP wali', '${s['hpWali']}'),
              BarisNilai('Dicatat oleh', L.pendek(i['oleh'])),
              if (!aktif) BarisNilai('Kembali pada', '${L.fmtDT(i['kembaliAktual'])}${i['telat'] == true ? ' · terlambat' : ''}', nada: i['telat'] == true ? 'red' : 'green'),
            ]),
            TombolUtama(teks: telat ? 'Tanyakan ke wali lewat WhatsApp' : 'Kabari wali lewat WhatsApp', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, s['hpWali'], !aktif ? pesanKembali(s, i) : telat ? pesanTelat(s, i) : pesanIzin(s, i))),
            const SizedBox(height: 10),
            TombolKoreksi(col: 'izin', rec: i, label: sk ? 'Ubah / hapus skorsing' : 'Ubah / hapus izin ini'),
            const Catatan('Lembar surat ukuran A4 untuk dicetak masih dibuka lewat web.'),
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
    final p = Data.aktif!.peran.contains('admin') && Data.aktif!.pondok == null ? null : pondokSaya();
    List<Dok> l() => [for (final i in L.izinAktif()) if (dalamPondok(p, i['santri'])) i]..sort((a, b) => (L.waktu(a['kembali']) ?? 0).compareTo(L.waktu(b['kembali']) ?? 0));
    return LayarData(
      judul: 'Catat Kembali',
      bantuan: 'catatKembali',
      kol: const [...kolInduk, 'izin'],
      sub: () => '${p == null ? 'Semua pondok' : 'Pondok $p'} · ${l().length} santri sedang izin',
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
  static const _jenis = {'Perpulangan': 'Pulang', 'Keluar': 'Keluar', 'Jenguk': 'Jenguk'};
  static const _status = {'menunggu': ('Menunggu', 'gold'), 'disetujui': ('Disetujui', 'green'), 'ditolak': ('Belum disetujui', 'red')};

  Future<void> _putus(Dok a, String status, [String catatan = '']) async {
    final kini = L.get('izinAju', '${a['id']}');
    if (kini == null || kini['status'] != 'menunggu') return pesan(context, 'Pengajuan ini sudah dijawab.');
    final s = L.santri(a['santri'])!, surat = status == 'disetujui' && a['jenis'] != 'Jenguk', izin = idBaru('i'), saya = Data.aktif!.id;
    await simpan(context, () async {
      if (surat) {
        await Simpan.tulis('izin', izin, {
          'santri': a['santri'], 'jenis': a['jenis'] == 'Keluar' ? 'Keluar' : 'Perpulangan', 'alasan': a['alasan'] ?? '', 'keluar': a['keluar'], 'kembali': a['kembali'],
          'penjemput': ada(a['penjemput']) ? a['penjemput'] : (ada(s['ayah']) && a['jenis'] != 'Keluar' ? 'Bapak ${s['ayah']} (ayah)' : ''), 'status': 'aktif', 'oleh': saya, 'ts': _kini(), 'aju': a['id'],
        });
      }
      await Simpan.tulis('izinAju', '${a['id']}', {'status': status, 'putusan': {'oleh': saya, 'ts': _kini(), if (catatan.isNotEmpty) 'catatan': catatan}, if (surat) 'izin': izin}, gabung: true);
    }, status == 'disetujui' ? (surat ? 'Disetujui · surat izin dibuat, wali mendapat kabar' : 'Disetujui · wali mendapat kabar') : 'Jawaban terkirim ke wali');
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
        bantuan: 'izinAjuan',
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
                  BarisNilai('Keperluan', '${a['alasan'] ?? ''}'),
                  if (ada(a['penjemput'])) BarisNilai('Penjemput', '${a['penjemput']}'),
                  BarisNilai('Diajukan', L.fmtDT(a['ts'])),
                  if (pu != null) BarisNilai('Dijawab', '${L.pendek(pu['oleh'])} · ${L.fmtDT(pu['ts'])}${ada(pu['catatan']) ? ' · ${pu['catatan']}' : ''}'),
                  if (a['status'] == 'menunggu') ...[
                    if (tumpuk.isNotEmpty) Text('Santri ini masih punya izin yang berlaku sampai ${L.fmtDT(tumpuk.first['kembali'])}.', style: const TextStyle(fontSize: 13, color: Warna.merah)),
                    const SizedBox(height: 10),
                    if (bisa) ...[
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
              for (final i in iz) BarisDaftar(judul: '${i['jenis']} · ${i['alasan'] ?? ''}', ket: '${L.fmtDT(i['keluar'])} sampai ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}'))),
            ]),
            if (bp != null)
              Kartu(judul: 'Pelanggaran (BAP)', anak: [
                if (bp.isEmpty) const Keadaan('Belum ada BAP.', ikon: Icons.check),
                for (final b in bp) BarisDaftar(judul: '${b['pelanggaranNama']}', ket: '${L.fmtTgl('${b['tanggal']}')} · ${namaTindakan(b['tindakan'] as Map?)}', kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              ]),
            if (pr.isNotEmpty) Kartu(judul: 'Prestasi', anak: [for (final p in pr) BarisDaftar(judul: '${p['capaian']}, ${p['lomba']}', ket: '${p['tingkat']} · ${L.fmtTgl('${p['tanggal']}')}')]),
          ];
        },
      );
}

class LayarRekapIzin extends StatefulWidget {
  const LayarRekapIzin({super.key, this.pondok});
  final String? pondok;

  @override
  State<LayarRekapIzin> createState() => _LayarRekapIzinState();
}

class _LayarRekapIzinState extends State<LayarRekapIzin> {
  String f = 'aktif';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rekap Izin',
        bantuan: 'rekapIzin',
        kol: const [...kolInduk, 'izin', 'bap'],
        sub: () => widget.pondok == null ? 'Semua pondok' : 'Pondok ${widget.pondok}',
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('aktif', 'Aktif'), ('selesai', 'Selesai'), ('semua', 'Semua')], nilai: f, pilih: (v) => setState(() => f = v)),
        isi: (context) {
          final l = [for (final i in L.all('izin')) if (dalamPondok(widget.pondok, i['santri']) && (f == 'semua' || (i['status'] == 'aktif') == (f == 'aktif'))) i]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num));
          return [
            if (l.isEmpty) const Keadaan('Tidak ada data izin.') else
              Kartu(anak: [for (final i in l.take(200)) BarisDaftar(judul: _nama(i['santri']), ket: '${i['jenis']} · ${L.fmtDT(i['keluar'])} → ${L.fmtDT(i['kembali'])}', kanan: _pilIzin(i), ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}')))]),
          ];
        },
      );
}

class LayarRekapPelanggaran extends StatelessWidget {
  const LayarRekapPelanggaran({super.key, this.pondok});
  final String? pondok;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rekap Pelanggaran',
        bantuan: 'rekapPelanggaran',
        kol: const [...kolInduk, 'izin', 'bap', 'rekapPimpinan'],
        sub: () => pondok == null ? 'Dari BAP · semua pondok' : 'Dari BAP · Pondok $pondok',
        isi: (context) {
          final rg = L.periodeRange('bulanan', L.today()), pd = pondok == null ? const ['29', '21'] : [pondok!];
          final santri = [for (final s in L.daftarSantri) if (pondok == null || L.pondokSantriDok(s) == pondok) s];
          final bulan = [for (final b in L.all('bap')) if (dalamPondok(pondok, b['santri']) && '${b['tanggal']}'.compareTo(rg.dari) >= 0 && '${b['tanggal']}'.compareTo(rg.sampai) <= 0) b];
          int n(String t) => bulan.where((b) => b['tingkat'] == t).length;
          final a = aksesBap ? (ringan: n('Ringan'), sedang: n('Sedang'), berat: n('Berat'), poin: bulan.fold<int>(0, (x, b) => x + ((b['poin'] as num?) ?? 0).toInt())) : bapRentang(pd, rg.dari, rg.sampai);
          final izin = [for (final s in santri) L.izinDalam(s['id'], rg)], nIzin = izin.fold(0, (x, i) => x + i.n), nTelat = izin.fold(0, (x, i) => x + i.telat);
          final poin = [for (final s in santri) if (poinSantri(s['id']) > 0) (s, poinSantri(s['id']))]..sort((x, y) => y.$2 - x.$2);
          final baru = [for (final b in L.all('bap')) if (dalamPondok(pondok, b['santri'])) b]..sort((x, y) => ((y['ts'] ?? 0) as num).compareTo((x['ts'] ?? 0) as num));
          return [
            Kartu(judul: rg.label, anak: [
              DeretAngka([('Ringan', '${a.ringan}', null, a.ringan > 0 ? 'gold' : null), ('Sedang', '${a.sedang}', null, a.sedang > 0 ? 'red' : null), ('Berat', '${a.berat}', null, a.berat > 0 ? 'red' : null)]),
              const SizedBox(height: 10),
              DeretAngka([('Total poin', '${a.poin}', null, a.poin > 0 ? 'red' : null), ('Izin keluar', '$nIzin', null, null), ('Terlambat', '$nTelat', null, nTelat > 0 ? 'red' : null)]),
            ]),
            if (!aksesBap)
              const Catatan('Nama santri, poin per santri, dan rincian BAP dipegang para Wadir dan wali asrama. Di akun ini tampil rekap angkanya saja.')
            else ...[
              Kartu(judul: 'Poin tertinggi', anak: [
                if (poin.isEmpty) const Keadaan('Belum ada pelanggaran tercatat.', ikon: Icons.check),
                for (final (s, p) in poin.take(50)) BarisDaftar(judul: '${s['nama']}', ket: 'Kelas ${s['kelas']} · ${_asrama(s)}', kanan: Pil('$p poin', nada: 'red'), ketuk: () => buka<void>(context, LayarHistoriSantri(sid: '${s['id']}'))),
              ]),
              Kartu(judul: 'BAP terbaru', anak: [
                if (baru.isEmpty) const Keadaan('Belum ada BAP.'),
                for (final b in baru.take(15)) BarisDaftar(judul: _nama(b['santri']), ket: '${b['pelanggaranNama']} · ${L.fmtTgl('${b['tanggal']}')}', kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'), ketuk: () => buka<void>(context, LayarBap(id: '${b['id']}'))),
              ]),
            ],
          ];
        },
      );
}

// ---------------- prestasi ----------------
class LayarPrestasi extends StatelessWidget {
  const LayarPrestasi({super.key, this.pondok, this.asrama});
  final String? pondok, asrama;
  static const tingkat = ['Pondok', 'Kecamatan', 'Kabupaten/Kota', 'Provinsi', 'Nasional', 'Internasional'];

  List<Dok> _urusan() {
    final a = Data.aktif!, r = a.peran;
    final semua = r.any(const ['admin', 'wadir_tahfidz', 'wadir_kurikulum'].contains) || (r.contains('wadir_kesantrian') && a.pondok == null);
    final pd = {...?L.mudirPondok(r, a.mudirPondok), if (r.contains('wadir_kesantrian') && a.pondok != null) a.pondok!}, asr = L.asramaDari(a.id)?['id'], hq = L.halaqahDari(a.id)?['id'];
    return [
      for (final s in L.daftarSantri)
        if ((semua || pd.contains(L.pondokSantriDok(s)) || (asr != null && s['asrama'] == asr) || (hq != null && s['halaqah'] == hq)) && (pondok == null || L.pondokSantriDok(s) == pondok) && (asrama == null || s['asrama'] == asrama)) s
    ];
  }

  Future<void> _form(BuildContext context, Dok? r) {
    var sid = '${r?['santri'] ?? ''}', lomba = '${r?['lomba'] ?? ''}', capaian = '${r?['capaian'] ?? ''}', tk = '${r?['tingkat'] ?? 'Kabupaten/Kota'}', tgl = '${r?['tanggal'] ?? L.today()}', oleh = '${r?['penyelenggara'] ?? ''}', rapor = r == null || r['rapor'] == true;
    return lembar<void>(context, r == null ? 'Tambah prestasi' : 'Ubah prestasi', (c, set) => [
          IsianSantri(list: _urusan(), nilai: sid, tetap: r != null, pilih: (v) => set(() => sid = v)),
          IsianTeks(key: const Key('lomba'), label: 'Lomba atau kegiatan', nilai: lomba, maks: 80, contoh: "Misal: Musabaqah Hifdzil Qur'an 5 juz", ubah: (v) => lomba = v),
          IsianTeks(key: const Key('capaian'), label: 'Capaian', nilai: capaian, maks: 40, contoh: 'Misal: Juara 1', ubah: (v) => capaian = v),
          IsianPilihan(label: 'Tingkat', nilai: tk, isi: [for (final t in tingkat) (t, t, '')], pilih: (v) => set(() => tk = v)),
          IsianTanggal(label: 'Tanggal', nilai: tgl, ubah: (v) => set(() => tgl = v)),
          IsianTeks(label: 'Penyelenggara', nilai: oleh, maks: 80, contoh: 'Boleh dikosongkan', ubah: (v) => oleh = v),
          SwitchListTile(contentPadding: EdgeInsets.zero, value: rapor, onChanged: (v) => set(() => rapor = v), title: const Text('Tulis di rapor', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)), subtitle: const Text('Tampil di rapor akhir semester, paling banyak 3 prestasi.')),
          const SizedBox(height: 8),
          TombolUtama(teks: 'Simpan', ketuk: () async {
            if (sid.isEmpty) return pesan(context, 'Pilih santrinya dulu.');
            if (lomba.trim().isEmpty || capaian.trim().isEmpty) return pesan(context, 'Nama kegiatan dan capaian wajib diisi.');
            final isi = {'santri': sid, 'tanggal': tgl, 'lomba': lomba.trim(), 'capaian': capaian.trim(), 'tingkat': tk, 'penyelenggara': oleh.trim(), 'rapor': rapor, if (r == null) ...{'oleh': Data.aktif!.id, 'ts': _kini()} else 'diubah': {'oleh': Data.aktif!.id, 'ts': _kini()}};
            if (await simpan(context, () => Simpan.tulis('prestasi', '${r?['id'] ?? idBaru('pr')}', isi, gabung: true, ket: 'Prestasi ${_nama(sid)}'), 'Prestasi tersimpan') && c.mounted) Navigator.pop(c);
          }),
          if (r != null)
            TextButton(
              style: TextButton.styleFrom(foregroundColor: Warna.merah),
              onPressed: () async {
                final ket = 'Prestasi ${_nama(sid)} · ${r['lomba']}';
                if (!await tanya(c, 'Hapus catatan ini?', ket, 'Hapus') || !context.mounted) return;
                if (await simpan(context, () => Simpan.hapus('prestasi', '${r['id']}', ket: ket), 'Catatan dihapus') && c.mounted) Navigator.pop(c);
              },
              child: const Text('Hapus catatan'),
            ),
        ]);
  }

  @override
  Widget build(BuildContext context) {
    List<Dok> l() {
      final ids = {for (final s in _urusan()) s['id']};
      return [for (final r in L.all('prestasi')) if (ids.contains(r['santri'])) r]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
    }

    return LayarData(
      judul: 'Prestasi Santri',
      bantuan: 'prestasi',
      kol: const [...kolInduk, 'prestasi'],
      sub: () => '${asrama != null ? 'Asrama ${L.asrama(asrama)?['nama']}' : pondok != null ? 'Pondok $pondok' : 'Semua santri'} · ${l().length} prestasi',
      kunciIsi: const Key('prestasi-isi'),
      isi: (context) => [
        TombolUtama(teks: 'Tambah prestasi', ikon: Icons.add, ketuk: () => _form(context, null)),
        const SizedBox(height: 12),
        if (l().isEmpty) const Keadaan('Belum ada prestasi yang dicatat.', ikon: Icons.emoji_events_outlined) else
          Kartu(anak: [
            for (final r in l().take(150))
              BarisDaftar(judul: _nama(r['santri']), ket: '${r['lomba']}\n${[if (ada(r['penyelenggara'])) r['penyelenggara'], L.fmtTgl('${r['tanggal']}'), if (r['rapor'] == true) 'ditulis di rapor'].join(' · ')}', kanan: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [Text('${r['capaian']}', style: const TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF8A5A00))), Text('${r['tingkat']}', style: const TextStyle(fontSize: 12, color: Warna.redup))]), ketuk: () => _form(context, r)),
          ]),
      ],
    );
  }
}
