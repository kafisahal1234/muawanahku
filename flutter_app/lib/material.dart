/// Material untuk seluruh aplikasi, dengan Text yang mengikuti pilihan bahasa (bahasa.dart). Pakai berkas ini, bukan package:flutter/material.dart.
library;

export 'package:flutter/material.dart' hide Icon, InputDecoration, Scaffold, SegmentedButton, Text, showModalBottomSheet;

export 'bahasa.dart' show InputDecoration, Text, tj;
export 'bawah_hp.dart' show Scaffold, ruangBawah, showModalBottomSheet;
export 'ikon.dart' show Icon, SegmentedButton;
