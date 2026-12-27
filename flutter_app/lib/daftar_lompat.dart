// Daftar panjang yang bisa langsung melompat ke butir tertentu walau tinggi tiap butir berbeda-beda (halaman kitab).
import 'package:flutter/material.dart';

import 'tema.dart';

class PengaturLompat {
  _DaftarLompatState? _s;

  /// Pindah ke butir [i]; [dekat] = gulir halus bila butirnya sudah tergambar.
  void ke(int i, {bool dekat = false}) => _s?._ke(i, dekat);
}

class DaftarLompat extends StatefulWidget {
  const DaftarLompat({super.key, required this.jumlah, required this.bangun, this.awal = 0, this.pengatur, this.tampak, this.kepala, this.kaki, this.dariKepala = false, this.diam = false});
  final int jumlah, awal;
  final Widget Function(BuildContext, int) bangun;
  final PengaturLompat? pengatur;
  final ValueChanged<int>? tampak;
  final Widget? kepala, kaki;

  /// Mulai dari kepala (sampul), bukan dari butir pertama.
  final bool dariKepala;

  /// Tidak bisa digulir (sedang mencoret).
  final bool diam;

  @override
  State<DaftarLompat> createState() => _DaftarLompatState();
}

class _DaftarLompatState extends State<DaftarLompat> {
  late int jangkar = widget.awal.clamp(0, widget.jumlah - 1), kini = jangkar;
  late bool atas = widget.dariKepala && jangkar == 0;
  var _gulir = ScrollController();
  var _tengah = GlobalKey();
  final _kunci = <int, GlobalKey>{};
  final _kotak = GlobalKey();

  @override
  void initState() {
    super.initState();
    widget.pengatur?._s = this;
  }

  @override
  void dispose() {
    if (widget.pengatur?._s == this) widget.pengatur?._s = null;
    _gulir.dispose();
    super.dispose();
  }

  void _ke(int i, bool dekat) {
    final j = i.clamp(0, widget.jumlah - 1), k = _kunci[j]?.currentContext;
    if (dekat && k != null) {
      Scrollable.ensureVisible(k, duration: gerak(context, 300), curve: Curves.easeOut);
      return;
    }
    final lama = _gulir;
    setState(() {
      jangkar = kini = j;
      atas = false;
      _kunci.clear();
      _tengah = GlobalKey();
      _gulir = ScrollController();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) => lama.dispose());
    widget.tampak?.call(j);
  }

  bool _tandai(ScrollEndNotification n) {
    if (n.metrics.axis != Axis.vertical || n.depth != 0) return false;
    final kotak = _kotak.currentContext?.findRenderObject() as RenderBox?;
    if (kotak == null) return false;
    final garis = kotak.localToGlobal(Offset.zero).dy + kotak.size.height * .3;
    for (final e in _kunci.entries) {
      final r = e.value.currentContext?.findRenderObject();
      if (r is! RenderBox || !r.attached) continue;
      final y = r.localToGlobal(Offset.zero).dy;
      if (y <= garis && y + r.size.height > garis) {
        if (e.key != kini) {
          kini = e.key;
          widget.tampak?.call(kini);
        }
        break;
      }
    }
    return false;
  }

  Widget _satu(BuildContext c, int i) => KeyedSubtree(key: _kunci[i] ??= GlobalKey(), child: widget.bangun(c, i));

  @override
  Widget build(BuildContext context) => NotificationListener<ScrollEndNotification>(
        key: _kotak,
        onNotification: _tandai,
        child: CustomScrollView(
          key: ValueKey(_tengah),
          controller: _gulir,
          physics: widget.diam ? const NeverScrollableScrollPhysics() : null,
          center: atas ? null : _tengah,
          slivers: [
            if (!atas)
              SliverList.builder(itemCount: jangkar + 1, itemBuilder: (c, i) => i == jangkar ? widget.kepala ?? const SizedBox.shrink() : _satu(c, jangkar - 1 - i))
            else
              SliverToBoxAdapter(child: widget.kepala),
            SliverList.builder(key: _tengah, itemCount: widget.jumlah - jangkar, itemBuilder: (c, i) => _satu(c, jangkar + i)),
            SliverToBoxAdapter(child: widget.kaki),
          ],
        ),
      );
}
