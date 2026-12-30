// Ikon dan pilihan berderet yang sama dengan web, menggantikan bawaan Material di seluruh aplikasi (dipasang lewat material.dart).
import 'package:flutter/material.dart' as m;
import 'package:flutter/material.dart' hide Icon, SegmentedButton;
import 'package:path_parsing/path_parsing.dart';

import 'data_web.dart';
import 'tema.dart';

/// Nama gambar garis yang dipakai sebuah ikon, untuk diuji.
String? namaIkonGaris(IconData i) => _padanan[i];

/// Ikon Material -> ikon garis web (src/ui.js). Yang tidak ada di sini tetap memakai ikon Material.
final _padanan = <IconData, String>{
  Icons.chevron_right: 'right', Icons.chevron_right_rounded: 'right', Icons.chevron_left: 'left', Icons.chevron_left_rounded: 'left',
  Icons.expand_more: 'down', Icons.keyboard_arrow_down: 'down', Icons.check: 'check', Icons.check_rounded: 'check',
  Icons.menu_book_outlined: 'bookopen', Icons.menu_book: 'bookopen', Icons.menu_book_rounded: 'bookopen', Icons.auto_stories_outlined: 'book', Icons.auto_stories: 'book',
  Icons.delete_outline: 'trash', Icons.add: 'plus', Icons.close: 'x', Icons.close_rounded: 'x', Icons.remove: 'minus', Icons.remove_rounded: 'minus',
  Icons.lock_outline: 'lock', Icons.search: 'search', Icons.wifi_off: 'wifioff', Icons.edit_outlined: 'edit',
  Icons.chat_outlined: 'chat', Icons.chat_bubble_outline: 'chat', Icons.question_answer_outlined: 'chat', Icons.forum_outlined: 'chat',
  Icons.favorite_border: 'heart', Icons.download_outlined: 'download', Icons.download_rounded: 'download',
  Icons.group_outlined: 'users', Icons.groups_outlined: 'users', Icons.people_outline: 'users', Icons.person_outline: 'user',
  Icons.description_outlined: 'file', Icons.article_outlined: 'file', Icons.assignment_outlined: 'clipboard', Icons.fact_check_outlined: 'checksq', Icons.check_box_outlined: 'checksq',
  Icons.volume_up_outlined: 'volume', Icons.volume_up: 'volume', Icons.volume_up_rounded: 'volume', Icons.volume_off_outlined: 'volumeX', Icons.volume_off: 'volumeX',
  Icons.workspace_premium_outlined: 'award', Icons.emoji_events_outlined: 'award', Icons.send_outlined: 'send', Icons.send_rounded: 'send',
  Icons.bookmark_outline: 'bookmark', Icons.star_outline: 'star', Icons.star_border: 'star', Icons.star_outline_rounded: 'star',
  Icons.photo_camera_outlined: 'camera', Icons.campaign_outlined: 'megaphone', Icons.shield_outlined: 'shield', Icons.home_outlined: 'home', Icons.home: 'home',
  Icons.nightlight_outlined: 'moon', Icons.nights_stay_outlined: 'moon', Icons.dark_mode_outlined: 'moon', Icons.light_mode_outlined: 'sun', Icons.wb_sunny_outlined: 'sun',
  Icons.flag_outlined: 'flag', Icons.draw_outlined: 'pen', Icons.undo: 'undo', Icons.undo_rounded: 'undo', Icons.track_changes: 'target', Icons.track_changes_outlined: 'target',
  Icons.schedule: 'clock', Icons.history: 'clock', Icons.image_outlined: 'image', Icons.photo_outlined: 'image', Icons.photo_library_outlined: 'image',
  Icons.format_list_bulleted: 'list', Icons.list_alt_outlined: 'list', Icons.list_alt: 'list', Icons.view_list: 'list', Icons.door_front_door_outlined: 'door',
  Icons.bar_chart: 'chart', Icons.bar_chart_rounded: 'chart', Icons.insert_chart_outlined: 'chart', Icons.visibility_outlined: 'eye', Icons.visibility_off_outlined: 'eyeoff',
  Icons.info_outline: 'info', Icons.calendar_today_outlined: 'calendar', Icons.calendar_month_outlined: 'calendar', Icons.event_outlined: 'calendar', Icons.event_available_outlined: 'calendar',
  Icons.repeat: 'repeat', Icons.logout: 'logout', Icons.layers_outlined: 'layers', Icons.auto_awesome_outlined: 'sparkle', Icons.auto_awesome: 'sparkle',
  Icons.warning_amber_outlined: 'alert', Icons.warning_amber_rounded: 'alert', Icons.share_outlined: 'share', Icons.ios_share: 'share', Icons.settings_outlined: 'settings',
  Icons.notifications_none: 'bell', Icons.mic_none: 'mic', Icons.mic_none_rounded: 'mic', Icons.mic: 'mic', Icons.work_outline: 'briefcase', Icons.trending_up: 'trend',
  Icons.public: 'globe', Icons.language: 'globe', Icons.grid_view: 'grid', Icons.grid_view_outlined: 'grid', Icons.fingerprint: 'sidik', Icons.copy_outlined: 'copy', Icons.copy: 'copy',
  Icons.tune: 'sliders', Icons.upload_outlined: 'upload', Icons.print_outlined: 'printer', Icons.mail_outline: 'mail', Icons.location_on_outlined: 'pin',
  Icons.play_circle_outline: 'play', Icons.play_arrow_outlined: 'play', Icons.mosque_outlined: 'home2', Icons.volunteer_activism_outlined: 'doa', Icons.format_align_left: 'alignL',
  Icons.format_align_center: 'alignC', Icons.format_align_right: 'alignR', Icons.more_horiz: 'dots', Icons.border_color_outlined: 'stabilo',
};

/// Sama, tetapi bagian dalamnya terisi.
final _terisi = <IconData, String>{Icons.bookmark: 'bookmark', Icons.star: 'star', Icons.star_rounded: 'star', Icons.favorite: 'heart'};

final _jalur = <String, Path>{};

class _KePath extends PathProxy {
  final p = Path();
  @override
  void moveTo(double x, double y) => p.moveTo(x, y);
  @override
  void lineTo(double x, double y) => p.lineTo(x, y);
  @override
  void cubicTo(double a, double b, double c, double d, double x, double y) => p.cubicTo(a, b, c, d, x, y);
  @override
  void close() => p.close();
}

/// Jalur SVG apa pun (perintah besar maupun kecil) menjadi Path.
Path jalurBebas(String d) {
  final k = _KePath();
  writeSvgPathDataToPath(d, k);
  return k.p;
}

/// Bentuk ikon garis web pada kotak 24 x 24.
Path jalurGaris(String n) => _jalur[n] ??= () {
      final k = _KePath();
      writeSvgPathDataToPath(ikonGaris[n], k);
      return k.p;
    }();

class LukisGaris extends CustomPainter {
  const LukisGaris(this.n, this.warna, {this.isi = false, this.tebal = 2});
  final String n;
  final Color warna;
  final bool isi;
  final double tebal;

  @override
  void paint(Canvas c, Size s) {
    c.scale(s.width / 24);
    final k = Paint()
      ..color = warna
      ..strokeWidth = tebal
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    c.drawPath(jalurGaris(n), k);
    if (isi) c.drawPath(jalurGaris(n), k..style = PaintingStyle.fill);
  }

  @override
  bool shouldRepaint(LukisGaris l) => l.n != n || l.warna != warna || l.isi != isi || l.tebal != tebal;
}

/// Pengganti Icon bawaan: memakai ikon garis web bila ada padanannya.
class Icon extends m.Icon {
  const Icon(super.icon, {super.key, super.size, super.fill, super.weight, super.color, super.semanticLabel, super.textDirection, super.shadows, super.applyTextScaling});

  @override
  Widget build(BuildContext context) {
    final garis = _padanan[icon], n = garis ?? _terisi[icon];
    if (n == null || !ikonGaris.containsKey(n)) return super.build(context);
    final t = IconTheme.of(context), panah = n == 'right' || n == 'down' || n == 'left';
    final s = size ?? (panah ? 20 : t.size ?? 24), o = t.opacity ?? 1;
    var w = color ?? t.color ?? Colors.black;
    if (o != 1) w = w.withValues(alpha: w.a * o);
    return Semantics(
      label: semanticLabel,
      child: ExcludeSemantics(child: SizedBox.square(dimension: s, child: Center(child: CustomPaint(size: Size.square(s), painter: LukisGaris(n, w, isi: garis == null))))),
    );
  }
}

/// Pilihan berderet di web (Seg): dasar abu kehijauan, yang dipilih berkotak. Bentuk pemakaiannya sama dengan bawaan Material.
class SegmentedButton<T> extends StatelessWidget {
  const SegmentedButton({super.key, required this.segments, required this.selected, this.onSelectionChanged, this.showSelectedIcon = false, this.style, this.expandedInsets, this.multiSelectionEnabled = false, this.emptySelectionAllowed = false});
  final List<ButtonSegment<T>> segments;
  final Set<T> selected;
  final void Function(Set<T>)? onSelectionChanged;
  final bool showSelectedIcon, multiSelectionEnabled, emptySelectionAllowed;
  final ButtonStyle? style;
  final EdgeInsets? expandedInsets;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context), gelap = t.brightness == Brightness.dark, penuh = t.extension<GayaRuang>()?.pilihanHijau ?? false;
    final pilih = penuh ? (gelap ? const Color(0xFF1A7A55) : const Color(0xFF0B6B43)) : (gelap ? const Color(0xFF333A36) : Colors.white);
    final teksPilih = penuh || gelap ? Colors.white : const Color(0xFF0B4A37), teks = gelap ? const Color(0xFFB9C4BE) : const Color(0xFF3D5247);
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: gelap ? const Color(0xFF232625) : const Color(0xFFE6EEE9), borderRadius: BorderRadius.circular(14)),
      child: Row(children: [
        for (final s in segments)
          Expanded(
            child: Semantics(
              button: true,
              selected: selected.contains(s.value),
              child: InkWell(
                borderRadius: BorderRadius.circular(11),
                onTap: onSelectionChanged == null || !s.enabled || (selected.contains(s.value) && !multiSelectionEnabled) ? null : () => onSelectionChanged!(multiSelectionEnabled ? (selected.contains(s.value) ? ({...selected}..remove(s.value)) : {...selected, s.value}) : {s.value}),
                child: AnimatedContainer(
                  duration: gerak(context, 160),
                  constraints: const BoxConstraints(minHeight: 40),
                  alignment: Alignment.center,
                  padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 5),
                  decoration: BoxDecoration(
                    color: selected.contains(s.value) ? pilih : pilih.withValues(alpha: 0),
                    borderRadius: BorderRadius.circular(11),
                    boxShadow: selected.contains(s.value) && !gelap && !penuh ? const [BoxShadow(color: Color(0x2410281C), blurRadius: 3, offset: Offset(0, 1))] : null,
                  ),
                  child: DefaultTextStyle.merge(
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13.5, height: 1.2, fontWeight: FontWeight.w700, color: selected.contains(s.value) ? teksPilih : teks),
                    child: IconTheme.merge(
                      data: IconThemeData(size: 18, color: selected.contains(s.value) ? teksPilih : teks),
                      child: s.icon != null && s.label != null ? Row(mainAxisSize: MainAxisSize.min, children: [s.icon!, const SizedBox(width: 6), Flexible(child: s.label!)]) : (s.label ?? s.icon ?? const SizedBox()),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}
