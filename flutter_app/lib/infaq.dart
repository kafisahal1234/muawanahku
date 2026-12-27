// Infaq pengembangan aplikasi (sukarela), sama isi dengan src/infaq.js di web: QRIS statis MuawanahQu, gambar yang sama.
// Permintaan Kafi 27 Des 2026 ("Pasang Infaq"). Aturan toko Google/Apple bisa mempersoalkannya: matikan lewat [infaqDiAplikasi].
import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'data.dart';
import 'gaya.dart';
import 'tema.dart';
import 'waktu.dart';

/// false = tidak ada spanduk maupun layar infaq (mis. versi untuk toko aplikasi).
const infaqDiAplikasi = bool.fromEnvironment('INFAQ', defaultValue: true);

const _min = 10000;
const _pilihan = [20000, 50000, 100000, 150000, 200000, 250000];

String rupiah(num n) => 'Rp${titik(n.toInt())}';
String titik(int n) {
  final s = '$n';
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write('.');
    b.write(s[i]);
  }
  return b.toString();
}

/// Kartu kuning di bawah Menu. Ditutup = muncul lagi besok.
class SpandukInfaq extends StatefulWidget {
  const SpandukInfaq({super.key, required this.buka});
  final VoidCallback buka;

  @override
  State<SpandukInfaq> createState() => _SpandukInfaqState();
}

class _SpandukInfaqState extends State<SpandukInfaq> {
  static const _kunci = 'infaq-tutup';
  bool? tutup;

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance().then((p) {
      if (mounted) setState(() => tutup = p.getString(_kunci) == ymd(Data.sekarang()));
    });
  }

  @override
  Widget build(BuildContext context) {
    if (!infaqDiAplikasi || tutup != false) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 14),
      child: Material(
        color: const Color(0xFFF7C552),
        borderRadius: BorderRadius.circular(18),
        child: Row(children: [
          Expanded(
            child: InkWell(
              key: const Key('infaq'),
              borderRadius: BorderRadius.circular(18),
              onTap: widget.buka,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 0, 8),
                child: Row(children: [
                  Container(width: 36, height: 36, decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(11)), child: const Icon(Icons.favorite, color: Color(0xFFD42E22), size: 20)),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Infaq untuk MuawanahQu', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: Color(0xFF3E2703))),
                      Text('Dukung pengembangan aplikasi', style: TextStyle(fontSize: 12.5, color: Color(0xFF3E2703))),
                    ]),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                    decoration: BoxDecoration(color: Warna.hijau, borderRadius: BorderRadius.circular(30)),
                    child: const Text('Infaq', style: TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
                  ),
                ]),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Tutup, tampilkan lagi besok',
            icon: const Icon(Icons.close, size: 20, color: Color(0xFF3E2703)),
            onPressed: () async {
              setState(() => tutup = true);
              (await SharedPreferences.getInstance()).setString(_kunci, ymd(Data.sekarang()));
            },
          ),
        ]),
      ),
    );
  }
}

class LayarInfaq extends StatefulWidget {
  const LayarInfaq({super.key, required this.wali});
  final bool wali;

  @override
  State<LayarInfaq> createState() => _LayarInfaqState();
}

class _LayarInfaqState extends State<LayarInfaq> {
  final nominal = TextEditingController(), nama = TextEditingController(), hp = TextEditingController(), email = TextEditingController();
  bool sembunyi = false, sibuk = false, gagal = false;
  String tahap = 'pilih'; // pilih | bayar | selesai
  Uint8List? bukti;

  int get _jumlah => int.tryParse(nominal.text.replaceAll(RegExp(r'\D'), '')) ?? 0;

  @override
  void dispose() {
    nominal.dispose();
    nama.dispose();
    hp.dispose();
    email.dispose();
    super.dispose();
  }

  void _pesan(String t) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(t)));

  void _isiNominal(int n) {
    final t = n == 0 ? '' : titik(n);
    nominal.value = TextEditingValue(text: t, selection: TextSelection.collapsed(offset: t.length));
    setState(() {});
  }

  void _lanjut() {
    final wa = hp.text.replaceAll(RegExp(r'\D'), '');
    if (nama.text.trim().length < 2) return _pesan('Tulis nama Anda dulu.');
    if (hp.text.trim().isNotEmpty && (wa.length < 9 || wa.length > 15)) return _pesan('Nomor HP belum benar. Contoh: 0812 3456 7890');
    if (email.text.trim().isNotEmpty && !RegExp(r'^\S+@\S+\.\S+$').hasMatch(email.text.trim())) return _pesan('Alamat email belum benar.');
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() => tahap = 'bayar');
  }

  Future<void> _simpanGambar() async {
    try {
      final b = await rootBundle.load('assets/qris-infaq.png');
      if (!mounted) return;
      final kotak = context.findRenderObject() as RenderBox?;
      await SharePlus.instance.share(ShareParams(
        files: [XFile.fromData(b.buffer.asUint8List(), mimeType: 'image/png')],
        fileNameOverrides: const ['QRIS Infaq MuawanahQu.png'],
        sharePositionOrigin: kotak == null ? null : kotak.localToGlobal(Offset.zero) & kotak.size,
      ));
    } catch (e) {
      debugPrint('$e');
      if (mounted) _pesan('Belum bisa disimpan. Ambil tangkapan layar kode ini sebagai gantinya.');
    }
  }

  Future<void> _pilihBukti() async {
    try {
      final f = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1400, maxHeight: 1400, imageQuality: 70);
      if (f == null) return;
      final b = await f.readAsBytes();
      // hanya JPEG dan tidak lebih dari batas aturan database
      if (b.length < 3 || b[0] != 0xFF || b[1] != 0xD8 || base64Encode(b).length > 580000) {
        if (mounted) _pesan('Gambar ini belum bisa dipakai. Coba tangkapan layar yang lain.');
        return;
      }
      if (mounted) setState(() => bukti = b);
    } catch (e) {
      debugPrint('$e');
      if (mounted) _pesan('Gambar ini belum bisa dibaca. Coba tangkapan layar yang lain.');
    }
  }

  Future<void> _kirim() async {
    setState(() {
      sibuk = true;
      gagal = false;
    });
    try {
      await Data.kirimInfaq(
          nama: nama.text.trim(), sembunyi: sembunyi, hp: hp.text.trim(), email: email.text.trim(), jumlah: _jumlah, peran: widget.wali ? 'wali' : 'staff', bukti: bukti);
      if (mounted) setState(() => tahap = 'selesai');
    } catch (e) {
      debugPrint('infaq: $e');
      if (mounted) {
        setState(() => gagal = true);
        _pesan('Konfirmasi belum terkirim. Periksa sinyal, lalu coba lagi.');
      }
    }
    if (mounted) setState(() => sibuk = false);
  }

  Widget _kartu(List<Widget> anak) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Material(
          color: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: Warna.garisTipis)),
          child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: anak)),
        ),
      );

  Widget _judul(String t) => Padding(padding: const EdgeInsets.fromLTRB(4, 6, 4, 8), child: Text(t, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)));

  Widget _tombol(Key k, String t, VoidCallback? tekan) => FilledButton(
        key: k,
        onPressed: tekan,
        style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
        child: Text(t, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
      );

  Widget _isian(Key k, TextEditingController c, String label, {TextInputType? jenis, int maks = 60, Iterable<String>? isiOtomatis}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: TextField(
          key: k,
          controller: c,
          keyboardType: jenis,
          autofillHints: isiOtomatis,
          inputFormatters: [LengthLimitingTextInputFormatter(maks)],
          decoration: InputDecoration(labelText: label, border: OutlineInputBorder(borderRadius: BorderRadius.circular(12))),
        ),
      );

  List<Widget> _pilih() => [
        _kartu(const [
          Text('Untuk apa infaq ini?', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          SizedBox(height: 8),
          Text('Untuk merawat dan mengembangkan MuawanahQu: biaya server, perbaikan, dan fitur baru.'),
          SizedBox(height: 8),
          Text('Insyaallah jadi amal jariyah: setiap hafalan yang dicatat dan ibadah yang terbantu, semoga pahalanya mengalir untuk Anda.'),
        ]),
        _judul('Nominal infaq'),
        TextField(
          key: const Key('infaq-nominal'),
          controller: nominal,
          keyboardType: TextInputType.number,
          inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.]'))],
          onChanged: (v) {
            final d = v.replaceAll(RegExp(r'\D'), '');
            _isiNominal(int.tryParse(d.length > 8 ? d.substring(0, 8) : d) ?? 0);
          },
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
          decoration: InputDecoration(labelText: 'Ketik nominal', prefixText: 'Rp ', filled: true, fillColor: Colors.white, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14))),
        ),
        Padding(padding: const EdgeInsets.fromLTRB(4, 6, 4, 8), child: Text('Minimal ${rupiah(_min)}, atau pilih di bawah ini.', style: const TextStyle(fontSize: 13, color: Warna.redup))),
        Wrap(spacing: 8, runSpacing: 4, children: [
          for (final x in _pilihan) ChoiceChip(label: Text(titik(x)), selected: _jumlah == x, onSelected: (_) => _isiNominal(x)),
        ]),
        const SizedBox(height: 8),
        _judul('Atas nama'),
        _kartu([
          _isian(const Key('infaq-nama'), nama, 'Nama (wajib)', isiOtomatis: const [AutofillHints.name]),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            value: sembunyi,
            onChanged: (v) => setState(() => sembunyi = v ?? false),
            title: const Text('Sembunyikan nama saya'),
            subtitle: sembunyi ? const Text('Tertulis Hamba Allah. Nama asli hanya dilihat Admin.') : null,
          ),
        ]),
        _judul('Kontak (boleh kosong)'),
        _kartu([
          _isian(const Key('infaq-hp'), hp, 'Nomor HP', jenis: TextInputType.phone, maks: 20, isiOtomatis: const [AutofillHints.telephoneNumber]),
          _isian(const Key('infaq-email'), email, 'Email', jenis: TextInputType.emailAddress, maks: 120, isiOtomatis: const [AutofillHints.email]),
          const Text('Hanya dilihat Admin.', style: TextStyle(fontSize: 13, color: Warna.redup)),
        ]),
        _tombol(const Key('infaq-lanjut'), 'Lanjut Pembayaran', _jumlah >= _min ? _lanjut : null),
        const Padding(padding: EdgeInsets.all(12), child: Text('Berapa pun nilainya, jazakumullahu khairan.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: Warna.redup))),
      ];

  List<Widget> _bayar() => [
        _kartu([
          const Text('Infaq Anda', textAlign: TextAlign.center, style: TextStyle(color: Warna.redup)),
          Text(rupiah(_jumlah), textAlign: TextAlign.center, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
          const SizedBox(height: 10),
          Image.asset('assets/qris-infaq.png', semanticLabel: 'Kode QRIS atas nama MuawanahQu'),
          const SizedBox(height: 12),
          _tombol(const Key('infaq-simpan-gambar'), 'Simpan gambar QRIS', _simpanGambar),
        ]),
        _judul('Cara membayar'),
        _kartu([
          for (final (i, t) in [
            'Ketuk Simpan gambar QRIS. Bila memakai HP lain, langsung pindai kodenya.',
            'Buka aplikasi bank atau dompet digital, lalu pilih menu bayar atau pindai QRIS.',
            'Pilih ikon galeri, lalu ambil gambar QRIS tadi.',
            'Pastikan nama penerimanya MuawanahQu.',
            'Ketik nominal ${rupiah(_jumlah)}, lalu bayar.',
          ].indexed)
            Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('${i + 1}. $t')),
        ]),
        _judul('Bukti pembayaran'),
        _kartu([
          const Text('Unggah buktinya agar lebih cepat diterima. Hanya dilihat Admin.'),
          if (bukti != null) Padding(padding: const EdgeInsets.only(top: 10), child: Image.memory(bukti!, height: 240, semanticLabel: 'Bukti pembayaran')),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: _pilihBukti,
            style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
            icon: const Icon(Icons.upload_outlined),
            label: Text(bukti == null ? 'Pilih gambar' : 'Ganti gambar'),
          ),
        ]),
        _tombol(const Key('infaq-kirim'), sibuk ? 'Mengirim…' : (bukti == null ? 'Saya sudah berinfaq' : 'Kirim bukti'), sibuk ? null : () => unawaited(_kirim())),
        if (gagal) TextButton(onPressed: () => setState(() => tahap = 'selesai'), child: const Text('Tutup tanpa mengirim')),
        TextButton(onPressed: () => setState(() => tahap = 'pilih'), child: const Text('Ubah isian')),
      ];

  List<Widget> _selesai() => [
        _kartu(const [
          Icon(Icons.favorite, color: Color(0xFFD42E22), size: 40),
          SizedBox(height: 8),
          Text('Jazakumullahu khairan', textAlign: TextAlign.center, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700)),
          SizedBox(height: 6),
          Text('Semoga Allah menerimanya dan melapangkan rezeki Anda.', textAlign: TextAlign.center),
        ]),
        _tombol(const Key('infaq-selesai'), 'Selesai', () => Navigator.of(context).pop()),
      ];

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          const Kepala(judul: 'Infaq Pengembangan MuawanahQu'),
          Expanded(
            child: ListView(
              key: ValueKey('daftar-infaq-$tahap'),
              padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + MediaQuery.paddingOf(context).bottom),
              children: switch (tahap) { 'bayar' => _bayar(), 'selesai' => _selesai(), _ => _pilih() },
            ),
          ),
        ]),
      );
}

/// "Fulan berinfaq Rp…": muncul sebentar lalu hilang, paling banyak 3 yang terbaru, diulang setelah jeda (sama dengan web).
class PitaPemberi extends StatefulWidget {
  const PitaPemberi({super.key, required this.buka});
  final VoidCallback buka;

  @override
  State<PitaPemberi> createState() => _PitaPemberiState();
}

class _PitaPemberiState extends State<PitaPemberi> {
  static bool ditutup = false; // sampai aplikasi dibuka lagi
  List<Map<String, dynamic>> daftar = const [];
  Map<String, dynamic>? tampil;
  Timer? waktu;

  @override
  void initState() {
    super.initState();
    if (infaqDiAplikasi && !ditutup) {
      Data.infaqTerbaru().then((l) {
        daftar = l;
        if (mounted && l.isNotEmpty) waktu = Timer(const Duration(milliseconds: 3500), () => _putar(0));
      });
    }
  }

  void _putar(int i) {
    if (!mounted || ditutup) return;
    if (i >= daftar.length || i > 2) {
      waktu = Timer(const Duration(seconds: 180), () => _putar(0));
      return;
    }
    setState(() => tampil = daftar[i]);
    waktu = Timer(const Duration(milliseconds: 5500), () {
      if (!mounted) return;
      setState(() => tampil = null);
      waktu = Timer(const Duration(milliseconds: 900), () => _putar(i + 1));
    });
  }

  @override
  void dispose() {
    waktu?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final x = tampil;
    if (x == null) return const SizedBox.shrink();
    final hari = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch((x['ts'] as num).toInt())).inDays;
    final kapan = hari <= 0 ? 'Hari ini' : hari == 1 ? 'Kemarin' : hari <= 30 ? '$hari hari lalu' : '${hari ~/ 30} bulan lalu';
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 4, 8, 0),
      child: Material(
        color: const Color(0xFFFFF9E8),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Color(0xFFF1DBA0))),
        child: Row(children: [
          Expanded(
            child: ListTile(
              onTap: widget.buka,
              leading: const Icon(Icons.favorite, color: Color(0xFFD42E22)),
              title: Text('${x['nama']} berinfaq ${rupiah(x['jml'] as num)}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
              subtitle: Text('$kapan. Jazakumullahu khairan', style: const TextStyle(fontSize: 12.5)),
            ),
          ),
          IconButton(
            tooltip: 'Tutup',
            icon: const Icon(Icons.close, size: 20),
            onPressed: () => setState(() {
              ditutup = true;
              tampil = null;
              waktu?.cancel();
            }),
          ),
        ]),
      ),
    );
  }
}
