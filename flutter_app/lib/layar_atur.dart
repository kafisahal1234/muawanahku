// "Atur Menu Beranda": pilih 7 menu dan urutannya, sama dengan SemuaMenu di src/s_home.js. Tersimpan di HP ini saja.
import 'package:flutter_svg/flutter_svg.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'data_web.dart';
import 'gaya.dart';
import 'isi_beranda.dart' show maksMenu;
import 'material.dart';
import 'menu.dart';
import 'tema.dart';

const _ganti = {'Fiqih': 'Kitab', 'Fiqih & Kitab': 'Kitab', 'Hadits': 'Kitab', 'Tanya Kitab': 'Kitab', 'Tajwid & Iqra': 'Tajwid'};

/// Pilihan yang tersimpan, dengan nama menu lama diganti (web v28.5). Bila beberapa menu melebur, tempatnya diisi [bawaan].
List<String> rapikanUrutan(List<String> l, List<String> bawaan) {
  final baru = {for (final x in l) _ganti[x] ?? x};
  for (final x in bawaan) {
    if (baru.length >= l.length) break;
    baru.add(x);
  }
  return baru.toList();
}

Future<List<String>?> bacaUrutan(String id, List<Menu> semua) async {
  final l = (await SharedPreferences.getInstance()).getStringList('menu-utama:$id');
  return l == null ? null : rapikanUrutan(l, [for (final m in semua) m.label]);
}

Future<void> simpanUrutan(String id, List<String> l) async => (await SharedPreferences.getInstance()).setStringList('menu-utama:$id', l);

class LayarAtur extends StatefulWidget {
  const LayarAtur({super.key, required this.semua, required this.utama});
  final List<Menu> semua, utama;

  @override
  State<LayarAtur> createState() => _LayarAturState();
}

class _LayarAturState extends State<LayarAtur> {
  late final urut = [...widget.utama];
  int get maks => maksMenu(context, widget.semua.length);

  void _pesan(String t) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t)));

  void _simpan() {
    if (urut.isEmpty) return _pesan('Pilih minimal satu menu.');
    Navigator.pop(context, [for (final m in urut) m.label]);
  }

  Widget _ikon(Menu m) => Container(
        width: 38,
        height: 38,
        alignment: Alignment.center,
        decoration: BoxDecoration(color: Color(warnaMuda[m.warna]!), borderRadius: BorderRadius.circular(12)),
        child: SvgPicture.string(ikonSvg['${m.ikon}:${m.warna}']!, width: 26, height: 26),
      );

  Widget _judul(String t) => Padding(
        padding: const EdgeInsets.fromLTRB(6, 14, 6, 8),
        child: Text(t.toUpperCase(), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, letterSpacing: .4, color: Wt(0xFF5B6F64))),
      );

  @override
  Widget build(BuildContext context) {
    final lain = [for (final m in widget.semua) if (!urut.contains(m)) m];
    return Scaffold(
      body: Column(children: [
        Kepala(
          judul: 'Atur Menu Beranda',
          sub: '${urut.length} dari $maks menu · seret untuk mengubah urutan',
          kanan: FilledButton(
            onPressed: _simpan,
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFF2C14E), foregroundColor: const Wt(0xFF3B2A00), minimumSize: const Size(0, 38), padding: const EdgeInsets.symmetric(horizontal: 14)),
            child: const Text('Simpan', style: TextStyle(fontWeight: FontWeight.w700)),
          ),
        ),
        Expanded(
          child: CustomScrollView(slivers: [
            SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: _judul('Tampil di Beranda (urutan dari kiri atas)'))),
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              sliver: SliverReorderableList(
                itemCount: urut.length,
                onReorder: (a, b) => setState(() => urut.insert(b > a ? b - 1 : b, urut.removeAt(a))),
                itemBuilder: (context, i) {
                  final m = urut[i];
                  return Material(
                    key: ValueKey(m.label),
                    color: Colors.transparent,
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.fromLTRB(14, 8, 4, 8),
                      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: garis)),
                      child: Row(children: [
                        SizedBox(width: 18, child: Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF8A9B92)))),
                        _ikon(m),
                        const SizedBox(width: 10),
                        Expanded(child: Text(m.label, style: const TextStyle(fontWeight: FontWeight.w700))),
                        IconButton(tooltip: 'Naikkan', onPressed: i == 0 ? null : () => setState(() => urut.insert(i - 1, urut.removeAt(i))), icon: const Icon(Icons.keyboard_arrow_up)),
                        IconButton(tooltip: 'Turunkan', onPressed: i == urut.length - 1 ? null : () => setState(() => urut.insert(i + 1, urut.removeAt(i))), icon: const Icon(Icons.keyboard_arrow_down)),
                        IconButton(key: Key('lepas-${m.label}'), tooltip: 'Lepas', onPressed: () => setState(() => urut.removeAt(i)), icon: const Icon(Icons.close, color: Wt(0xFFC0392B))),
                        ReorderableDragStartListener(index: i, child: const Padding(padding: EdgeInsets.all(6), child: Icon(Icons.drag_indicator, color: Color(0xFF8A9B92)))),
                      ]),
                    ),
                  );
                },
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
              sliver: SliverList.list(children: [
                _judul('Menu lain · ketuk + untuk menambah ke Beranda'),
                for (final m in lain)
                  Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.fromLTRB(12, 8, 4, 8),
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: garis)),
                    child: Row(children: [
                      _ikon(m),
                      const SizedBox(width: 10),
                      Expanded(child: Text(m.label, style: const TextStyle(fontWeight: FontWeight.w700))),
                      IconButton.filled(
                        key: Key('tambah-${m.label}'),
                        tooltip: 'Tambah',
                        onPressed: () => urut.length >= maks ? _pesan('Beranda memuat $maks menu. Lepas satu dulu.') : setState(() => urut.add(m)),
                        icon: const Icon(Icons.add),
                      ),
                    ]),
                  ),
                const Padding(
                  padding: EdgeInsets.all(6),
                  child: Text('Menu yang tidak dipilih ada di tombol "Lainnya", kotak terakhir di Beranda.', style: TextStyle(fontSize: 12.5, color: redup)),
                ),
              ]),
            ),
          ]),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
            child: SizedBox(
              width: double.infinity,
              height: 52,
              child: FilledButton.icon(key: const Key('simpan-menu'), onPressed: _simpan, icon: const Icon(Icons.check), label: const Text('Simpan menu Beranda')),
            ),
          ),
        ),
      ]),
    );
  }
}
