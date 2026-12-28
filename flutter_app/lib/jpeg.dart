// Menulis gambar JPEG (mesin gambar Flutter hanya bisa menulis PNG) dan mengecilkan foto sebelum disimpan.
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';

const _zigzag = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const _qTerang = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const _qWarna = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99];
const _dcT = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], _dcW = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
const _dcIsi = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const _acT = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d], _acW = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77];
const _acTIsi = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0, //
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, //
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, //
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5, //
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa,
];
const _acWIsi = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71, 0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0, //
  0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26, 0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, //
  0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87, //
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, //
  0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa,
];

/// Tabel Huffman: sandi dan panjangnya untuk tiap nilai.
(List<int>, List<int>) _huffman(List<int> jumlah, List<int> isi) {
  final sandi = List.filled(256, 0), panjang = List.filled(256, 0);
  var k = 0, s = 0;
  for (var p = 1; p <= 16; p++) {
    for (var i = 0; i < jumlah[p - 1]; i++) {
      sandi[isi[k]] = s++;
      panjang[isi[k++]] = p;
    }
    s <<= 1;
  }
  return (sandi, panjang);
}

/// RGBA menjadi JPEG baseline 4:4:4. [mutu] 1 sampai 100.
Uint8List tulisJpeg((Uint8List rgba, int w, int h, int mutu) a) {
  final (rgba, w, h, mutu) = a;
  final skala = mutu < 50 ? 5000 / mutu : 200 - mutu * 2.0;
  List<int> tabel(List<int> q) => [for (final x in q) ((x * skala + 50) / 100).floor().clamp(1, 255)];
  final q = [tabel(_qTerang), tabel(_qWarna)];
  final o = BytesBuilder(copy: false);
  void tanda(int kode, List<int> isi) => o.add([0xff, kode, (isi.length + 2) >> 8, (isi.length + 2) & 255, ...isi]);
  o.add(const [0xff, 0xd8]);
  tanda(0xe0, const [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  tanda(0xdb, [0, for (final z in _zigzag) q[0][z], 1, for (final z in _zigzag) q[1][z]]);
  tanda(0xc0, [8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
  tanda(0xc4, [0x00, ..._dcT, ..._dcIsi, 0x10, ..._acT, ..._acTIsi, 0x01, ..._dcW, ..._dcIsi, 0x11, ..._acW, ..._acWIsi]);
  tanda(0xda, const [3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0]);

  final dc = [_huffman(_dcT, _dcIsi), _huffman(_dcW, _dcIsi)], ac = [_huffman(_acT, _acTIsi), _huffman(_acW, _acWIsi)];
  final cos_ = [for (var u = 0; u < 8; u++) [for (var x = 0; x < 8; x++) cos((2 * x + 1) * u * pi / 16) * (u == 0 ? sqrt(1 / 8) : .5)]];
  final data = <int>[];
  var simpan = 0, bit = 0;
  void bits(int nilai, int n) {
    simpan = (simpan << n) | (nilai & ((1 << n) - 1));
    bit += n;
    while (bit >= 8) {
      final b = (simpan >> (bit - 8)) & 255;
      data.add(b);
      if (b == 0xff) data.add(0);
      bit -= 8;
    }
    simpan &= (1 << bit) - 1;
  }

  final kotak = [for (var i = 0; i < 3; i++) Float64List(64)], tmp = Float64List(64), hasil = List.filled(64, 0), lama = [0, 0, 0];
  for (var by = 0; by < h; by += 8) {
    for (var bx = 0; bx < w; bx += 8) {
      for (var y = 0; y < 8; y++) {
        for (var x = 0; x < 8; x++) {
          final int i = 4 * (min(by + y, h - 1) * w + min(bx + x, w - 1)), r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], k = y * 8 + x;
          kotak[0][k] = .299 * r + .587 * g + .114 * b - 128;
          kotak[1][k] = -.168736 * r - .331264 * g + .5 * b;
          kotak[2][k] = .5 * r - .418688 * g - .081312 * b;
        }
      }
      for (var c = 0; c < 3; c++) {
        final p = kotak[c], t = c == 0 ? 0 : 1, qt = q[t];
        for (var y = 0; y < 8; y++) {
          for (var u = 0; u < 8; u++) {
            final f = cos_[u];
            var s = 0.0;
            for (var x = 0; x < 8; x++) {
              s += p[y * 8 + x] * f[x];
            }
            tmp[y * 8 + u] = s;
          }
        }
        for (var v = 0; v < 8; v++) {
          final f = cos_[v];
          for (var u = 0; u < 8; u++) {
            var s = 0.0;
            for (var y = 0; y < 8; y++) {
              s += tmp[y * 8 + u] * f[y];
            }
            hasil[v * 8 + u] = (s / qt[v * 8 + u]).round();
          }
        }
        final beda = hasil[0] - lama[c], n0 = beda.abs().bitLength;
        final (ds, dp) = dc[t];
        final (sandi, panjang) = ac[t];
        lama[c] = hasil[0];
        bits(ds[n0], dp[n0]);
        if (n0 > 0) bits(beda < 0 ? beda + (1 << n0) - 1 : beda, n0);
        var nol = 0;
        for (var i = 1; i < 64; i++) {
          final v = hasil[_zigzag[i]];
          if (v == 0) {
            nol++;
            continue;
          }
          while (nol > 15) {
            bits(sandi[0xf0], panjang[0xf0]);
            nol -= 16;
          }
          final n = v.abs().bitLength, s = (nol << 4) | n;
          bits(sandi[s], panjang[s]);
          bits(v < 0 ? v + (1 << n) - 1 : v, n);
          nol = 0;
        }
        if (nol > 0) bits(sandi[0], panjang[0]);
      }
    }
  }
  if (bit > 0) bits((1 << (8 - bit)) - 1, 8 - bit);
  o.add(data);
  o.add(const [0xff, 0xd9]);
  return o.toBytes();
}

/// Batas isi foto dalam dokumen: 600 ribu huruf base64, disisakan sedikit.
const maksFoto = 440000;

/// Gambar menjadi JPEG yang muat dalam satu dokumen; mutunya diturunkan bila masih terlalu besar.
Future<Uint8List> jpegDari(ui.Image g, {int mutu = 84, int maks = maksFoto}) async {
  final b = await g.toByteData(), rgba = b!.buffer.asUint8List();
  for (var m = mutu;; m -= 12) {
    final h = await compute(tulisJpeg, (rgba, g.width, g.height, m));
    if (h.length <= maks || m <= 40) return h;
  }
}

/// Foto dari kamera atau galeri menjadi "data:image/jpeg;base64,…" yang pasti diterima database.
Future<String> fotoUntukSimpan(Uint8List isi, {int sisi = 1080}) async {
  if (isi.length > 2 && isi[0] == 0xff && isi[1] == 0xd8 && isi.length <= maksFoto) return 'data:image/jpeg;base64,${base64Encode(isi)}';
  final buf = await ui.ImmutableBuffer.fromUint8List(isi), d = await ui.ImageDescriptor.encoded(buf), k = min(1.0, sisi / max(d.width, d.height));
  final g = (await (await d.instantiateCodec(targetWidth: max(1, (d.width * k).round()))).getNextFrame()).image;
  final h = await jpegDari(g);
  g.dispose();
  return 'data:image/jpeg;base64,${base64Encode(h)}';
}
