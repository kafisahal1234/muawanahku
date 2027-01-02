// Tanda tangan dari foto kertas: latar dihapus, tersisa goresan tinta hitam (siapkanFoto dan hasilFoto di src/s_ttd.js).
import 'dart:math';
import 'dart:typed_data';

/// Kecerahan tiap titik dibanding kertas di sekitarnya, supaya bayangan dan cahaya tidak rata ikut tertangani.
class FotoSiap {
  const FotoSiap(this.w, this.h, this.ratio);
  final int w, h;
  final Float32List ratio;
}

typedef HasilTtd = ({Uint8List rgba, int w, int h});

FotoSiap siapkanFoto((Uint8List, int, int) foto) {
  final (data, w, h) = foto;
  final n = w * h, lum = Float32List(n);
  for (var i = 0; i < n; i++) {
    lum[i] = .299 * data[4 * i] + .587 * data[4 * i + 1] + .114 * data[4 * i + 2];
  }
  final b = max(10, (max(w, h) / 60).round()), gw = (w / b).ceil(), gh = (h / b).ceil(), g0 = Float32List(gw * gh);
  for (var by = 0; by < gh; by++) {
    for (var bx = 0; bx < gw; bx++) {
      final hist = Uint32List(64);
      var c = 0;
      for (var y = by * b; y < min(h, by * b + b); y++) {
        for (var x = bx * b; x < min(w, bx * b + b); x++) {
          hist[min(63, lum[y * w + x].toInt() >> 2)]++;
          c++;
        }
      }
      var acc = 0, v = 63;
      for (; v > 0; v--) {
        acc += hist[v];
        if (acc >= c * .1) break;
      }
      g0[by * gw + bx] = v * 4 + 2; // persentil 90 (terang)
    }
  }
  double at(Float32List g, int x, int y) => g[y.clamp(0, gh - 1) * gw + x.clamp(0, gw - 1)];
  final g1 = Float32List(gw * gh), g2 = Float32List(gw * gh);
  for (var y = 0; y < gh; y++) {
    for (var x = 0; x < gw; x++) {
      var m = 0.0;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          m = max(m, at(g0, x + dx, y + dy));
        }
      }
      g1[y * gw + x] = m;
    }
  }
  for (var y = 0; y < gh; y++) {
    for (var x = 0; x < gw; x++) {
      var s = 0.0;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          s += at(g1, x + dx, y + dy);
        }
      }
      g2[y * gw + x] = s / 9;
    }
  }
  final ratio = Float32List(n);
  for (var y = 0; y < h; y++) {
    final fy = min(gh - 1.0, max(0.0, y / b - .5)), y0 = fy.floor(), y1 = min(gh - 1, y0 + 1), ty = fy - y0;
    for (var x = 0; x < w; x++) {
      final fx = min(gw - 1.0, max(0.0, x / b - .5)), x0 = fx.floor(), x1 = min(gw - 1, x0 + 1), tx = fx - x0;
      final bg = (g2[y0 * gw + x0] * (1 - tx) + g2[y0 * gw + x1] * tx) * (1 - ty) + (g2[y1 * gw + x0] * (1 - tx) + g2[y1 * gw + x1] * tx) * ty;
      ratio[y * w + x] = lum[y * w + x] / max(40, bg);
    }
  }
  return FotoSiap(w, h, ratio);
}

/// Goresan tinta saja, dipotong rapat; null bila tinta tidak terdeteksi. [peka] .6 sampai .95.
HasilTtd? hasilFoto((FotoSiap, double) isi) {
  final (pre, peka) = isi;
  final w = pre.w, h = pre.h, n = w * h, a = Uint8List(n), mx = (w * .02).round(), my = (h * .02).round();
  for (var y = my; y < h - my; y++) {
    for (var x = mx; x < w - mx; x++) {
      final i = y * w + x, v = (peka - pre.ratio[i]) / .17;
      if (v > 0) a[i] = v >= 1 ? 255 : (v * 255).round();
    }
  }
  // buang bintik dan noda kecil (gumpalan yang terlalu kecil)
  final lab = Uint8List(n), st = Int32List(n), minA = max(14, (n * .00003).round());
  for (var i = 0; i < n; i++) {
    if (a[i] == 0 || lab[i] != 0) continue;
    var awal = 0, akhir = 0, kuat = 0;
    st[akhir++] = i;
    lab[i] = 1;
    while (awal < akhir) {
      final p = st[awal++], x = p % w, y = p ~/ w;
      if (a[p] > 110) kuat++;
      for (var yy = max(0, y - 1); yy <= min(h - 1, y + 1); yy++) {
        for (var xx = max(0, x - 1); xx <= min(w - 1, x + 1); xx++) {
          final q = yy * w + xx;
          if (a[q] != 0 && lab[q] == 0) {
            lab[q] = 1;
            st[akhir++] = q;
          }
        }
      }
    }
    if (kuat < minA) {
      for (var k = 0; k < akhir; k++) {
        a[st[k]] = 0;
      }
    }
  }
  var x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      if (a[y * w + x] <= 50) continue;
      x0 = min(x0, x);
      x1 = max(x1, x);
      y0 = min(y0, y);
      y1 = max(y1, y);
    }
  }
  if (x1 < 0) return null;
  x0 = max(0, x0 - 8);
  y0 = max(0, y0 - 8);
  x1 = min(w - 1, x1 + 8);
  y1 = min(h - 1, y1 + 8);
  final cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = Uint8List(cw * ch * 4);
  for (var y = 0; y < ch; y++) {
    for (var x = 0; x < cw; x++) {
      out[4 * (y * cw + x) + 3] = a[(y + y0) * w + x + x0];
    }
  }
  return (rgba: out, w: cw, h: ch);
}
