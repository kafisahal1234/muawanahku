// Satu pemutar video YouTube untuk seluruh aplikasi: besar di layar tonton, mengecil di pojok saat pindah layar, dan ingat posisi terakhir.
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

import 'hp.dart';
import 'kajian.dart';

const _asal = 'https://login.muawanahqu.com/';

abstract final class PemutarVideo {
  static final kini = ValueNotifier<Video?>(null);
  static final main = ValueNotifier(true);

  /// Letak kotak video di layar tonton; null = tampil kecil di pojok.
  static final tempat = ValueNotifier<Rect?>(null);
  static Video? berikut;

  /// Dipanggil saat video selesai dan video berikutnya diputar sendiri.
  static void Function(Video)? pindah;
  static WebViewController? _web;
  static double _p = 0, _d = 0;
  static DateTime _catat = DateTime(2000);

  static bool get didukung => WebViewPlatform.instance != null;

  static WebViewController? get web {
    if (!didukung) return null;
    if (_web case final w?) return w;
    var p = const PlatformWebViewControllerCreationParams();
    if (WebViewPlatform.instance is WebKitWebViewPlatform) p = WebKitWebViewControllerCreationParams(allowsInlineMediaPlayback: true, mediaTypesRequiringUserAction: const {});
    final w = WebViewController.fromPlatformCreationParams(p)
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(Colors.black)
      ..addJavaScriptChannel('Aplikasi', onMessageReceived: (m) => _terima(m.message))
      // hanya halaman pemutar; tautan lain di dalam video tidak dibuka di sini
      ..setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) => !r.isMainFrame || r.url.startsWith(_asal) || r.url.startsWith('about:') || r.url.startsWith('data:') ? NavigationDecision.navigate : NavigationDecision.prevent));
    if (w.platform case final AndroidWebViewController a) a.setMediaPlaybackRequiresUserGesture(false);
    return _web = w;
  }

  static void _terima(String pesan) {
    final v = kini.value;
    if (v == null) return;
    try {
      final x = jsonDecode(pesan) as Map;
      if (x['i'] != v.i) return;
      final s = (x['s'] as num?)?.toInt();
      _p = (x['p'] as num?)?.toDouble() ?? _p;
      _d = (x['d'] as num?)?.toDouble() ?? _d;
      if (s == 1 || s == 2) main.value = s == 1;
      final n = DateTime.now();
      if (s == 0) {
        VideoIslami.catat(v, _d, _d, selesai: true);
        final b = berikut;
        if (VideoIslami.otomatis && b != null) {
          berikut = null;
          final f = pindah;
          f == null ? putar(b) : f(b);
        }
      } else if (s == 2 || n.difference(_catat).inSeconds >= 5) {
        _catat = n;
        VideoIslami.catat(v, _p, _d);
      }
    } catch (e) {
      debugPrint('video: $e');
    }
  }

  static String _halaman(Video v, int mulai) => '''
<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head><body>
<iframe id="v" src="https://www.youtube-nocookie.com/embed/${v.i}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1&start=$mulai&origin=${Uri.encodeQueryComponent('https://login.muawanahqu.com')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
<script>
var f=document.getElementById('v'),k={i:'${v.i}'};
function kirim(o){f.contentWindow.postMessage(JSON.stringify(o),'*')}
f.onload=function(){kirim({event:'listening',id:1,channel:'widget'});kirim({event:'command',func:'addEventListener',args:['onStateChange'],id:1,channel:'widget'})};
window.perintah=function(n){kirim({event:'command',func:n,args:[]})};
addEventListener('message',function(e){if(!/youtube(-nocookie)?\\.com\$/.test(e.origin.replace(/^https?:\\/\\//,'')))return;var d=e.data;try{if(typeof d==='string')d=JSON.parse(d)}catch(x){return}
if(!d)return;var o={i:k.i},n=d.info;if(d.event==='onStateChange')o.s=n;else if(d.event==='infoDelivery'||d.event==='initialDelivery'){if(!n)return;if('playerState' in n)o.s=n.playerState;if(typeof n.currentTime==='number')o.p=n.currentTime;if(typeof n.duration==='number')o.d=n.duration;if(o.s==null&&o.p==null)return}else return;Aplikasi.postMessage(JSON.stringify(o))});
</script></body></html>''';

  static void putar(Video v) {
    if (kini.value?.i == v.i) return;
    simpanPosisi();
    _p = _d = 0;
    main.value = true;
    kini.value = v;
    web?.loadHtmlString(_halaman(v, VideoIslami.lanjutDetik(v.i)), baseUrl: _asal);
  }

  static void gantiMain() {
    web?.runJavaScript("window.perintah&&perintah('${main.value ? 'pauseVideo' : 'playVideo'}')");
    main.value = !main.value;
  }

  static void simpanPosisi() {
    if (kini.value case final v? when _p > 0) VideoIslami.catat(v, _p, _d);
  }

  static void tutup() {
    simpanPosisi();
    kini.value = null;
    berikut = null;
    _p = _d = 0;
    _web?.loadHtmlString('<body style="background:#000"></body>', baseUrl: _asal);
  }
}

/// Dipasang di atas semua layar (MaterialApp.builder) supaya video tidak mulai ulang saat pindah layar.
class LapisVideo extends StatefulWidget {
  const LapisVideo({super.key, required this.child, required this.buka});
  final Widget child;
  final ValueChanged<Video> buka;
  @override
  State<LapisVideo> createState() => _LapisVideoState();
}

class _LapisVideoState extends State<LapisVideo> {
  Offset? geser;

  Rect _kecil(Size s, EdgeInsets p) {
    final w = math.min(s.width * .52, 320.0), h = w * 9 / 16, a = Hp.peta('mq:videoMiniPos');
    final x = a['s'] == 'kiri' ? 8.0 : s.width - w - 8, y = ((a['y'] as num?)?.toDouble() ?? (s.height - h - 110) / s.height) * s.height;
    return Rect.fromLTWH(x, y.clamp(p.top + 48, math.max(p.top + 48, s.height - h - 96)), w, h);
  }

  @override
  Widget build(BuildContext context) => Stack(children: [
        widget.child,
        ListenableBuilder(
          listenable: Listenable.merge([PemutarVideo.kini, PemutarVideo.tempat, PemutarVideo.main]),
          builder: (context, _) {
            final v = PemutarVideo.kini.value, w = PemutarVideo.web;
            if (v == null) return const SizedBox.shrink();
            final besar = PemutarVideo.tempat.value, s = MediaQuery.sizeOf(context), dasar = besar ?? _kecil(s, MediaQuery.paddingOf(context)), r = besar == null && geser != null ? dasar.shift(geser!) : dasar;
            final layar = ColoredBox(color: Colors.black, child: w == null ? const Center(child: Icon(Icons.play_circle_outline, color: Colors.white70, size: 44)) : WebViewWidget(controller: w));
            return Positioned.fromRect(
              rect: r,
              child: Material(
                color: Colors.black,
                elevation: besar == null ? 8 : 0,
                borderRadius: besar == null ? BorderRadius.circular(14) : null,
                clipBehavior: Clip.antiAlias,
                child: Stack(fit: StackFit.expand, children: [
                  layar,
                  if (besar == null) ...[
                    Positioned.fill(
                      child: GestureDetector(
                        key: const Key('video-kecil'),
                        behavior: HitTestBehavior.opaque,
                        onTap: () => widget.buka(v),
                        onPanUpdate: (d) => setState(() => geser = (geser ?? Offset.zero) + d.delta),
                        onPanEnd: (_) {
                          final t = _kecil(s, MediaQuery.paddingOf(context)).shift(geser ?? Offset.zero);
                          Hp.tulis('mq:videoMiniPos', {'s': t.center.dx < s.width / 2 ? 'kiri' : 'kanan', 'y': t.top / s.height}).then((_) {
                            if (mounted) setState(() => geser = null);
                          });
                        },
                      ),
                    ),
                    Positioned(left: 0, top: 0, child: _tombol(PemutarVideo.main.value ? Icons.pause : Icons.play_arrow, PemutarVideo.main.value ? 'Jeda' : 'Putar', PemutarVideo.gantiMain)),
                    Positioned(right: 0, top: 0, child: _tombol(Icons.close, 'Tutup video', PemutarVideo.tutup)),
                  ],
                ]),
              ),
            );
          },
        ),
      ]);

  Widget _tombol(IconData i, String t, VoidCallback f) => Semantics(
        button: true,
        label: t,
        child: InkResponse(onTap: f, child: Container(width: 44, height: 44, alignment: Alignment.center, child: Container(padding: const EdgeInsets.all(5), decoration: const BoxDecoration(color: Colors.black54, shape: BoxShape.circle), child: Icon(i, size: 20, color: Colors.white)))),
      );
}

/// Kotak 16:9 di layar tonton yang ditempati pemutar.
class TempatVideo extends StatefulWidget {
  const TempatVideo({super.key});
  @override
  State<TempatVideo> createState() => _TempatVideoState();
}

class _TempatVideoState extends State<TempatVideo> with WidgetsBindingObserver {
  Animation<double>? _rute, _atas;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final r = ModalRoute.of(context);
    _rute?.removeStatusListener(_status);
    _atas?.removeStatusListener(_status);
    _rute = r?.animation?..addStatusListener(_status);
    _atas = r?.secondaryAnimation?..addStatusListener(_status);
    _ukur();
  }

  void _status(AnimationStatus _) => _ukur();
  @override
  void didChangeMetrics() => _ukur();

  void _ukur() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final depan = ModalRoute.of(context)?.isCurrent ?? true, tenang = (_rute?.isCompleted ?? true), b = context.findRenderObject();
        if (!depan) {
          PemutarVideo.tempat.value = null;
        } else if (tenang && b is RenderBox && b.hasSize) {
          PemutarVideo.tempat.value = b.localToGlobal(Offset.zero) & b.size;
        }
      });

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _rute?.removeStatusListener(_status);
    _atas?.removeStatusListener(_status);
    WidgetsBinding.instance.addPostFrameCallback((_) => PemutarVideo.tempat.value = null);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AspectRatio(aspectRatio: 16 / 9, child: ColoredBox(color: Colors.black, child: Center(child: PemutarVideo.didukung ? null : const Icon(Icons.play_circle_outline, color: Colors.white54, size: 54))));
}
