// Layar Asisten AI (src/s_asisten.js): tanya jawab yang mengalir, riwayat di HP ini, salin, PDF, bagikan, dan masukan.
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import 'ai.dart';
import 'ai_konteks.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_profil.dart';
import 'material.dart';
import 'obrolan.dart';
import 'suara_tanya.dart';
import 'teks_ai.dart';
import 'tema.dart';
import 'unduh.dart';

const alasanTurun = ['Datanya salah', 'Tidak menjawab pertanyaan', 'Data tidak ditemukan', 'Terlalu panjang', 'Bahasanya kurang pas'];

String waktuObrolan(int ts) {
  final t = L.tglWib(ts), k = L.today(), d = DateTime.fromMillisecondsSinceEpoch(ts + 25200000, isUtc: true);
  final jam = '${d.hour.toString().padLeft(2, '0')}.${d.minute.toString().padLeft(2, '0')}';
  return '${t == k ? 'Hari ini' : t == L.addDays(k, -1) ? 'Kemarin' : L.fmtShort(t)} $jam';
}

class LayarAsisten extends StatefulWidget {
  const LayarAsisten({super.key, this.soal, this.bukaMenu});

  /// Langsung ditanyakan dalam percakapan baru (dari Laporan Berkala).
  final String? soal;
  final void Function(String)? bukaMenu;

  @override
  State<LayarAsisten> createState() => _LayarAsistenState();
}

class _LayarAsistenState extends State<LayarAsisten> {
  final o = Obrolan.i, tulis = TextEditingController(), gulir = ScrollController(), fokus = FocusNode();
  bool ikuti = true;

  @override
  void initState() {
    super.initState();
    o.muat();
    Ai.siapkan();
    Ai.cekJatah().then((_) {
      if (mounted) setState(() {});
    });
    o.addListener(_ubah);
    o.mengalir.addListener(_turun);
    gulir.addListener(() => ikuti = gulir.position.maxScrollExtent - gulir.offset < 160);
    if (widget.soal != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        o.baru();
        o.tanya(widget.soal!);
      });
    }
    _turun();
  }

  @override
  void dispose() {
    o.removeListener(_ubah);
    o.mengalir.removeListener(_turun);
    tulis.dispose();
    gulir.dispose();
    fokus.dispose();
    super.dispose();
  }

  void _ubah() {
    if (mounted) setState(() {});
    _turun();
  }

  void _turun() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && ikuti && o.pesan.isNotEmpty && gulir.hasClients) gulir.jumpTo(gulir.position.maxScrollExtent);
      });

  void _kirim(String t) {
    if (t.trim().isEmpty || o.sibuk) return;
    tulis.clear();
    ikuti = true;
    o.tanya(t);
  }

  Future<void> _mic() async {
    final h = await tanyaSuara(context);
    if (h == null || !mounted) return;
    h.$2 ? _kirim(h.$1) : tulis.text = h.$1;
  }

  Future<void> _riwayat() => lembar<void>(context, 'Riwayat percakapan', (c, set) => [
        TombolUtama(key: const Key('obrolan-baru'), teks: 'Percakapan baru', ikon: Icons.add, ketuk: () async {
          Navigator.pop(c);
          o.baru();
        }),
        const SizedBox(height: 10),
        if (o.riwayat.isEmpty) const Keadaan('Belum ada percakapan tersimpan.', ikon: Icons.chat_outlined),
        for (final r in o.riwayat)
          BarisDaftar(
            key: Key('obrolan-${r.id}'),
            ikon: Icons.chat_outlined,
            judul: r.judul,
            ket: '${waktuObrolan(r.ts)} · ${r.pesan.where((p) => p.saya).length} pertanyaan',
            kanan: IconButton(
              tooltip: 'Hapus percakapan',
              icon: const Icon(Icons.delete_outline, size: 20, color: Warna.redup),
              onPressed: () async {
                if (!await yakin(c, 'Hapus percakapan ini?', 'Percakapan yang dihapus tidak bisa dikembalikan.', 'Hapus')) return;
                o.hapus(r);
                if (c.mounted) set(() {});
              },
            ),
            ketuk: () {
              Navigator.pop(c);
              ikuti = true;
              o.bukaRiwayat(r);
            },
          ),
        if (o.riwayat.length > 1)
          TextButton(
            onPressed: () async {
              if (!await yakin(c, 'Hapus semua riwayat?', 'Percakapan yang dihapus tidak bisa dikembalikan.', 'Hapus')) return;
              o.hapus(null);
              if (c.mounted) set(() {});
            },
            child: const Text('Hapus semua riwayat'),
          ),
        const Padding(
          padding: EdgeInsets.only(top: 8),
          child: Text('Tersimpan di HP ini dan terhapus saat keluar akun. Percakapan yang memuat pelanggaran, izin, atau biodata tidak disimpan; hilang saat aplikasi ditutup.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, height: 1.45, color: Warna.redup)),
        ),
      ]);

  Future<void> _kurang(PesanAi p) async {
    var alasan = '', catatan = '';
    final ya = await lembar<bool>(context, 'Apa yang kurang dari jawaban ini?', (c, set) => [
          PilihPil<String>(isi: [for (final a in alasanTurun) (a, a)], nilai: alasan, pilih: (v) => set(() => alasan = alasan == v ? '' : v)),
          IsianTeks(label: 'Jawaban yang benar (boleh kosong)', nilai: catatan, ubah: (v) => catatan = v, baris: 3, maks: 1000),
          TombolUtama(key: const Key('kirim-umpan'), teks: 'Kirim ke tim pengelola', ikon: Icons.send_outlined, ketuk: () async => Navigator.pop(c, true)),
        ]);
    if (ya != true || !mounted) return;
    o.nilai(p, 'turun', alasan: alasan, catatan: catatan);
    pesan(context, 'Terima kasih, masukan dikirim ke pengelola');
  }

  /// Santri dan menu yang disebut di jawaban, supaya bisa langsung dibuka.
  List<(String, VoidCallback)> _pintas(String t) {
    final l = t.toLowerCase(), h = <(String, VoidCallback)>[];
    for (final s in L.daftarSantri) {
      final n = '${s['nama']}';
      if (h.length < 4 && n.length > 5 && l.contains(n.toLowerCase())) h.add((n.split(' ').take(2).join(' '), () => buka<void>(context, LayarProfilSantri(id: '${s['id']}'))));
    }
    if (widget.bukaMenu case final f?) {
      for (final m in Data.aktif!.menu) {
        if (h.length < 6 && m.label != 'Asisten AI' && m.label.length > 4 && l.contains(m.label.toLowerCase())) h.add((m.label, () => f(m.label)));
      }
    }
    return h;
  }

  Widget _tombolKepala(IconData ikon, String nama, VoidCallback? ketuk) => IconButton(tooltip: nama, onPressed: ketuk, icon: Icon(ikon, color: Colors.white, size: 22));

  @override
  Widget build(BuildContext context) {
    final sisa = Ai.sisa, akhir = o.pesan.isEmpty ? null : o.pesan.last;
    return Scaffold(
      body: Column(children: [
        Kepala(
          judul: 'Asisten AI',
          sub: 'Membaca data sesuai akun Anda',
          bantuan: 'asisten',
          kanan: Row(mainAxisSize: MainAxisSize.min, children: [
            _tombolKepala(Icons.history, 'Riwayat percakapan', _riwayat),
            if (o.pesan.isNotEmpty) _tombolKepala(Icons.add, 'Percakapan baru', o.baru),
          ]),
        ),
        Expanded(
          child: ListView(
            key: const Key('asisten-isi'),
            controller: gulir,
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            padding: EdgeInsets.fromLTRB(16, 16, 16, 12 + ruangBawah(context)),
            children: [
              if (o.pesan.isEmpty) ..._sambut(sisa),
              for (final (i, p) in o.pesan.indexed)
                p.saya
                    ? _Saya(p.teks, ubah: !o.sibuk && i == o.pesan.lastIndexWhere((x) => x.saya) ? () {
                        tulis.text = o.tarik() ?? '';
                        fokus.requestFocus();
                      } : null)
                    : _jawaban(p, p == akhir && !o.sibuk),
              if (o.sibuk)
                ValueListenableBuilder(
                  valueListenable: o.mengalir,
                  builder: (_, t, a) => _BingkaiAi(anak: [
                    if (t.isNotEmpty) TeksAi(t),
                    if (t.isEmpty || o.tahap != 'Menyusun jawaban…')
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(children: [
                          const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2.2)),
                          const SizedBox(width: 10),
                          Expanded(child: Text(o.tahap, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: Warna.redup))),
                        ]),
                      ),
                  ]),
                ),
              if (o.pesan.isNotEmpty) const Padding(padding: EdgeInsets.only(top: 4), child: Text('Jawaban AI bisa keliru. Periksa kembali hal penting.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, color: Warna.redup))),
            ],
          ),
        ),
        _bilah(sisa),
      ]),
    );
  }

  List<Widget> _sambut(int sisa) => [
        const Row(children: [_Lambang(52)]),
        const SizedBox(height: 14),
        Text("Assalamu'alaikum, ${Data.aktif!.nama}", style: const TextStyle(fontSize: 23, height: 1.25, letterSpacing: -.3, fontWeight: FontWeight.w700, color: Warna.hijau)),
        const Text('Ada yang bisa dibantu?', style: TextStyle(fontSize: 23, height: 1.25, letterSpacing: -.3, fontWeight: FontWeight.w700, color: Warna.redup)),
        const SizedBox(height: 8),
        Text(Data.aktif!.peran.every((r) => r == 'yayasan') ? 'Saya bisa membaca angka pondok dan laporan berkala, tanpa nama santri.' : 'Saya bisa mencari sendiri di data aplikasi: hafalan, setoran, absen, nilai, jadwal, dan laporan.', style: const TextStyle(fontSize: 14, height: 1.5, color: Warna.redup)),
        const SizedBox(height: 14),
        for (final (i, s) in saranAi().indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Material(
              color: Warna.kartu,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Warna.garisTipis)),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                key: Key('saran-$i'),
                onTap: sisa > 0 ? () => _kirim(s) : null,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                  child: Row(children: [const Icon(Icons.auto_awesome_outlined, size: 17, color: emas), const SizedBox(width: 10), Expanded(child: Text(s, style: const TextStyle(fontSize: 14, height: 1.35, fontWeight: FontWeight.w600, color: Warna.tinta)))]),
                ),
              ),
            ),
          ),
        if (o.riwayat.isNotEmpty) ...[
          const Padding(padding: EdgeInsets.fromLTRB(2, 10, 0, 4), child: Text('Lanjutkan percakapan', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Warna.tinta))),
          Kartu(anak: [for (final r in o.riwayat.take(3)) BarisDaftar(ikon: Icons.chat_outlined, judul: r.judul, ket: waktuObrolan(r.ts), ketuk: () => o.bukaRiwayat(r))]),
        ],
      ];

  Widget _jawaban(PesanAi p, bool akhir) {
    final pintas = p.galat ? const <(String, VoidCallback)>[] : _pintas(p.teks);
    return _BingkaiAi(anak: [
      if (p.galat)
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: const Wl(0xFFFDECEA), borderRadius: BorderRadius.circular(14)),
          child: Text(p.teks, style: const TextStyle(fontSize: 14.5, height: 1.5, color: Wt(0xFF8A1F14))),
        )
      else
        SelectionArea(child: TeksAi(p.teks)),
      if (pintas.isNotEmpty)
        Wrap(spacing: 8, children: [for (final (t, f) in pintas) ActionChip(label: Text(t), onPressed: f, backgroundColor: const Wl(0xFFE7F2EC), side: BorderSide.none, shape: const StadiumBorder(), labelStyle: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: Warna.hijau))]),
      Wrap(crossAxisAlignment: WrapCrossAlignment.center, children: [
        if (!p.galat) ...[
          _Aksi(Icons.copy_outlined, 'Salin', () async {
            await Clipboard.setData(ClipboardData(text: teksPolosAi(p.teks)));
            if (mounted) pesan(context, 'Disalin');
          }),
          _Aksi(Icons.download_outlined, 'PDF', () => unduhPdf(context, 'Asisten MuawanahQu ${L.today()}', () => jawabanKePdf(blokAi(p.teks)))),
          _Aksi(Icons.share_outlined, 'Bagikan', () => SharePlus.instance.share(ShareParams(text: teksPolosAi(p.teks)))),
        ],
        if (akhir) _Aksi(Icons.repeat, p.galat ? 'Coba lagi' : 'Ulangi', o.ulangi),
        if (!p.galat && !p.berhenti) ...[
          _Aksi(p.umpan == 'naik' ? Icons.thumb_up : Icons.thumb_up_outlined, '', p.umpan.isNotEmpty ? null : () {
            o.nilai(p, 'naik');
            pesan(context, 'Terima kasih atas masukannya');
          }, nama: 'Jawaban membantu'),
          _Aksi(p.umpan == 'turun' ? Icons.thumb_down : Icons.thumb_down_outlined, '', p.umpan.isNotEmpty ? null : () => _kurang(p), nama: 'Jawaban kurang tepat'),
        ],
        if (p.berhenti) const Text('Dihentikan', style: TextStyle(fontSize: 12.5, color: Warna.redup)),
      ]),
    ]);
  }

  Widget _bilah(int sisa) => SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Container(
              padding: const EdgeInsets.all(5),
              decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(28), border: Border.all(color: Warna.rel), boxShadow: const [BoxShadow(color: Color(0x1F07402A), blurRadius: 16, offset: Offset(0, 5))]),
              child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Expanded(
                  child: TextField(
                    key: const Key('asisten-tulis'),
                    controller: tulis,
                    focusNode: fokus,
                    enabled: sisa > 0 || o.sibuk,
                    minLines: 1,
                    maxLines: 5,
                    maxLength: 2000,
                    textCapitalization: TextCapitalization.sentences,
                    style: const TextStyle(fontSize: 16, height: 1.4, color: Warna.tinta),
                    decoration: InputDecoration(hintText: sisa > 0 ? 'Tanya Asisten AI' : 'Jatah hari ini habis', counterText: '', filled: false, border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, contentPadding: const EdgeInsets.fromLTRB(14, 11, 8, 11)),
                  ),
                ),
                ValueListenableBuilder(
                  valueListenable: tulis,
                  builder: (_, v, a) {
                    final kosong = v.text.trim().isEmpty;
                    final (ikon, nama, f) = o.sibuk ? (Icons.stop_rounded, 'Hentikan jawaban', o.henti) : kosong ? (Icons.mic_none, 'Bicara', _mic) : (Icons.send_outlined, 'Kirim', () => _kirim(tulis.text));
                    return IconButton.filled(
                      key: const Key('asisten-kirim'),
                      tooltip: nama,
                      onPressed: sisa > 0 || o.sibuk ? f : null,
                      style: IconButton.styleFrom(fixedSize: const Size(44, 44), backgroundColor: kosong && !o.sibuk ? const Wl(0xFFE7F2EC) : WarnaDasar.hijau, foregroundColor: kosong && !o.sibuk ? Warna.hijau : Colors.white),
                      icon: Icon(ikon, size: 21),
                    );
                  },
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text(sisa > 0 ? 'Sisa $sisa dari $jatahAi pertanyaan hari ini' : 'Jatah hari ini habis, besok bisa bertanya lagi', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: sisa <= 3 ? const Wt(0xFFB4541A) : Warna.redup)),
            ),
          ]),
        ),
      );
}

class _Lambang extends StatelessWidget {
  const _Lambang(this.u);
  final double u;
  @override
  Widget build(BuildContext context) => Container(width: u, height: u, decoration: BoxDecoration(color: hijau, borderRadius: BorderRadius.circular(u / 3)), child: Icon(Icons.auto_awesome_outlined, size: u * .54, color: const Color(0xFFF2C14E)));
}

class _BingkaiAi extends StatelessWidget {
  const _BingkaiAi({required this.anak});
  final List<Widget> anak;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Padding(padding: EdgeInsets.only(top: 1), child: _Lambang(30)),
          const SizedBox(width: 10),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: anak)),
        ]),
      );
}

class _Saya extends StatelessWidget {
  const _Saya(this.teks, {this.ubah});
  final String teks;
  final VoidCallback? ubah;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(left: 44, bottom: 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: const BoxDecoration(color: hijau, borderRadius: BorderRadius.only(topLeft: Radius.circular(20), topRight: Radius.circular(20), bottomLeft: Radius.circular(20), bottomRight: Radius.circular(6))),
            child: Text(teks, style: const TextStyle(fontSize: 15, height: 1.45, color: Colors.white)),
          ),
          if (ubah != null) _Aksi(Icons.edit_outlined, 'Ubah', ubah),
        ]),
      );
}

class _Aksi extends StatelessWidget {
  const _Aksi(this.ikon, this.teks, this.ketuk, {this.nama});
  final IconData ikon;
  final String teks;
  final String? nama;
  final VoidCallback? ketuk;
  @override
  Widget build(BuildContext context) {
    final gaya = TextButton.styleFrom(foregroundColor: Warna.redup, disabledForegroundColor: Warna.hijau, minimumSize: const Size(44, 44), padding: const EdgeInsets.symmetric(horizontal: 9));
    if (teks.isEmpty) return IconButton(tooltip: nama, onPressed: ketuk, style: gaya, icon: Icon(ikon, size: 17));
    return TextButton(onPressed: ketuk, style: gaya, child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(ikon, size: 16), const SizedBox(width: 5), Text(teks, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600))]));
  }
}
