// Infaq pengembangan aplikasi (sukarela), sama isi dengan src/infaq.js di web: QRIS statis MuawanahQu, gambar yang sama.
// Permintaan Kafi 27 Des 2026 ("Pasang Infaq"). Aturan toko Google/Apple bisa mempersoalkannya: matikan lewat [infaqDiAplikasi].
import 'dart:async';
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';

import 'geser.dart';
import 'data.dart';
import 'gaya.dart';
import 'hp.dart';
import 'material.dart';
import 'tema.dart';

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

/// Spanduk yang selalu tampil di bawah Menu Beranda, tanpa tombol tutup (permintaan pemilik 29 Des 2026).
class SpandukInfaq extends StatelessWidget {
  const SpandukInfaq({super.key, required this.buka});
  final VoidCallback buka;

  @override
  Widget build(BuildContext context) => !infaqDiAplikasi
      ? const SizedBox.shrink()
      : Padding(
          padding: EdgeInsets.symmetric(horizontal: Nuansa.tamu(context) ? 16 : 12, vertical: 14),
          child: Semantics(
            button: true,
            child: DecoratedBox(
              decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), gradient: LinearGradient(begin: const Alignment(-1, -.35), end: const Alignment(1, .35), colors: Tema.gelap ? const [Color(0xFF0E6055), Color(0xFF083A33)] : const [Color(0xFF0F7466), Color(0xFF08483F)])),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  key: const Key('infaq'),
                  borderRadius: BorderRadius.circular(18),
                  onTap: buka,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 112.8),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(16, 11, 8, 11),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            const Text('Milik kita bersama,\nmari jaga bersama', style: TextStyle(fontSize: 16, height: 1.22, letterSpacing: -.32, fontWeight: FontWeight.w700, color: Colors.white)),
                            const SizedBox(height: 3),
                            const Text('Yuk, infaq untuk MuawanahQu', style: TextStyle(fontSize: 13, height: 1.3, color: Color(0xFFE3F1EC))),
                            const SizedBox(height: 7),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 4),
                              decoration: BoxDecoration(color: const Color(0xFFF2BE55), borderRadius: BorderRadius.circular(8)),
                              child: Text('Mulai ${rupiah(_min)}', style: const TextStyle(fontSize: 13, height: 1.3, fontWeight: FontWeight.w700, color: Color(0xFF2B2205))),
                            ),
                          ]),
                        ),
                      ),
                      Padding(padding: const EdgeInsets.only(right: 10, top: 9), child: Image.asset('assets/banner-infaq.webp', width: 108, fit: BoxFit.contain, excludeFromSemantics: true)),
                    ]),
                  ),
                ),
              ),
            ),
          ),
        );
}

/// Isian yang belum selesai dibayar (sehari): Infaq dibuka lagi langsung ke langkah bayar.
abstract final class DrafInfaq {
  static const _kunci = 'mq:infaq-draf';
  static Map<String, Object?>? baca() {
    final d = Hp.peta(_kunci), ts = d['ts'];
    return ts is num && DateTime.now().millisecondsSinceEpoch - ts < 864e5 ? d : null;
  }

  static Future<void> simpan(Map<String, Object?>? d) => Hp.tulis(_kunci, d == null ? null : {...d, 'ts': DateTime.now().millisecondsSinceEpoch});
}

class LayarInfaqIsi extends StatefulWidget {
  const LayarInfaqIsi({super.key, required this.wali});
  final bool wali;

  @override
  State<LayarInfaqIsi> createState() => _LayarInfaqIsiState();
}

class _LayarInfaqIsiState extends State<LayarInfaqIsi> {
  final nominal = TextEditingController(), nama = TextEditingController(), hp = TextEditingController(), email = TextEditingController();
  bool sembunyi = false, sibuk = false, gagal = false;
  String tahap = 'pilih'; // pilih | bayar | selesai
  Uint8List? bukti;

  @override
  void initState() {
    super.initState();
    if (DrafInfaq.baca() case final d?) {
      nominal.text = '${d['nominal'] ?? ''}';
      nama.text = '${d['nama'] ?? ''}';
      hp.text = '${d['hp'] ?? ''}';
      email.text = '${d['email'] ?? ''}';
      sembunyi = d['sembunyi'] == true;
      if (_jumlah >= _min) tahap = 'bayar';
    }
  }

  void _selesaiIsi() {
    unawaited(DrafInfaq.simpan(null));
    setState(() => tahap = 'selesai');
  }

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
    unawaited(DrafInfaq.simpan({'nominal': nominal.text, 'nama': nama.text, 'hp': hp.text, 'email': email.text, 'sembunyi': sembunyi}));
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
      if (mounted) _selesaiIsi();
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
          color: Warna.kartu,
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
          decoration: InputDecoration(labelText: 'Ketik nominal', prefixText: 'Rp ', filled: true, fillColor: Warna.kartu, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14))),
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
        if (gagal) TextButton(onPressed: _selesaiIsi, child: const Text('Tutup tanpa mengirim')),
        TextButton(
            onPressed: () {
              unawaited(DrafInfaq.simpan(null));
              setState(() => tahap = 'pilih');
            },
            child: const Text('Ubah isian')),
      ];

  List<Widget> _selesai() => [
        _kartu(const [
          Icon(Icons.favorite, color: Wt(0xFFD42E22), size: 40),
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
          const Kepala(judul: 'Infaq Pengembangan MuawanahQu', bantuan: 'infaqIsi'),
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
  int ke = 0; // yang sedang tampil; bisa digeser ke pemberi sebelum atau sesudahnya

  @override
  void initState() {
    super.initState();
    if (infaqDiAplikasi && !ditutup) {
      Data.infaqTerbaru().then((x) {
        final l = daftar = x ?? const [];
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
    ke = i;
    waktu?.cancel();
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
      child: GeserTab(ke: ke, banyak: daftar.length.clamp(0, 3), pindah: _putar, child: Material(
        color: const Wl(0xFFFFF9E8),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Wg(0xFFF1DBA0))),
        child: Row(children: [
          Expanded(
            child: ListTile(
              onTap: widget.buka,
              leading: const Icon(Icons.favorite, color: Wt(0xFFD42E22)),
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
      )),
    );
  }
}
