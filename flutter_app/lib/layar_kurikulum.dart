// Kurikulum: pemantauan KBM hari ini, jam pelajaran, jadwal mengajar, pengampu, papan kelengkapan, rekap nilai,
// ranking prestasi, dan izin guru (src/s_kurikulum.js, src/silabus.js, src/ranking.js, src/pengganti.js).
import 'dart:math';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart';
import 'gaya.dart';
import 'jadwal_inti.dart';
import 'jadwal_simpan.dart';
import 'kesantrian.dart' show aksesBap, bukaWa, waNomor;
import 'layar_impor.dart';
import 'layar_kalender.dart';
import 'layar_laporan.dart';
import 'layar_nilai.dart';
import 'layar_silabus.dart';
import 'material.dart';
import 'panel.dart';
import 'pilih_santri.dart';
import 'riwayat.dart';
import 'silabus.dart';
import 'tema.dart';
import 'teks_utuh.dart';

const kolKurikulum = ['staffEdit', 'jadwal', 'kalender', 'absenKelas', 'izinGuru', 'halaqahEdit'];
const kelasSemua = ['7', '8', '9A', '9B'];
String _mapel(Object? m) => mapelBawaan[m] ?? '$m';

/// Keadaan satu pertemuan pada tanggal itu (slotStatus).
(String, String) statusSlot(Dok j, String t) {
  final d = L.get('absenKelas', '${j['id']}_$t');
  if (d == null) return L.all('izinGuru').any((i) => i['guru'] == j['guru'] && i['tanggal'] == t) ? ('Izin', 'muted') : ('Belum absen', 'red');
  return ada(d['materi']) ? ('Lengkap', 'green') : ('Jurnal belum', 'gold');
}

/// Pilihan yang dijelaskan satu baris (MenuEvaluasi): dipakai akun pemantau.
class MenuPantau extends StatelessWidget {
  const MenuPantau(this.isi, {super.key});
  final List<({IconData ikon, String judul, String ket, Widget Function() ke, String? angka, String nada})> isi;

  @override
  Widget build(BuildContext context) => Kartu(judul: 'Pilih yang ingin dievaluasi', anak: [
        for (final m in isi) BarisDaftar(key: Key('pantau-${m.judul}'), judul: m.judul, ket: m.ket, ikon: m.ikon, kanan: m.angka == null ? null : Pil(m.angka!, nada: m.nada), ketuk: () => buka<void>(context, m.ke())),
      ]);
}

({IconData ikon, String judul, String ket, Widget Function() ke, String? angka, String nada}) pantau(IconData ikon, String judul, String ket, Widget Function() ke, {String? angka, String nada = 'muted'}) => (ikon: ikon, judul: judul, ket: ket, ke: ke, angka: angka, nada: nada);

class LayarKurikulum extends StatelessWidget {
  const LayarKurikulum({super.key, this.pantauSaja = false});
  final bool pantauSaja;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kurikulum',
        bantuan: 'kurikulum',
        sub: () {
          final mp = L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok);
          return pantauSaja ? 'Pemantauan Mudir${mp?.length == 1 ? ' · Pondok ${mp!.first}' : ''}' : 'Wadir Kurikulum · ${L.pendek(Data.aktif!.id)}';
        },
        kol: kolKurikulum,
        isi: (context) {
          final t = L.today(), slot = [...L.jadwalPada(t)]..sort(urutJadwal);
          final sudah = slot.where((j) => L.get('absenKelas', '${j['id']}_$t') != null).length, kosong = slot.where((j) => !ada(L.get('absenKelas', '${j['id']}_$t')?['materi'])).length;
          final izin = L.all('izinGuru').where((i) => i['tanggal'] == t).length;
          void ke(Widget w) => buka<void>(context, w);
          return [
            Kartu(anak: [DeretAngka([('Terlaksana', '$sudah/${slot.length}', L.fmtTgl(t).split(',').first, null), ('Jurnal kosong', '$kosong', null, kosong > 0 ? 'red' : null), ('Guru izin', '$izin', null, izin > 0 ? 'gold' : null)])]),
            if (pantauSaja)
              MenuPantau([
                pantau(Icons.checklist, 'Papan Kelengkapan', 'Absen kelas, jurnal, nilai, dan progres silabus tiap mapel & kelas. Ingatkan guru lewat WhatsApp.', LayarPapan.new),
                pantau(Icons.description_outlined, 'Silabus', 'Daftar materi tiap mapel per semester, persetujuan, dan kemajuannya menurut jurnal.', LayarSilabus.new),
                pantau(Icons.workspace_premium_outlined, 'Rekap Nilai', 'Nilai projek, UTS, UAS, PAS, dan nilai akhir per mapel dan per kelas.', LayarRekapNilai.new),
                pantau(Icons.star_outline, 'Ranking Prestasi', "Peringkat santri gabungan tahfidz, nilai mapel, mutaba'ah, dan kehadiran. Umum dan per kelas.", LayarRanking.new),
                pantau(Icons.calendar_month_outlined, 'Jadwal & Pengampu', 'Jadwal mengajar tiap hari, guru pengampu tiap mapel, dan jam pelajaran.', () => const LayarJadwal(lihatSaja: true)),
                pantau(Icons.work_off_outlined, 'Izin Guru', 'Guru yang izin tidak mengajar beserta alasannya.', LayarRekapIzinGuru.new, angka: '$izin hari ini', nada: izin > 0 ? 'gold' : 'muted'),
                pantau(Icons.event_outlined, 'Kalender', 'Hari libur, jadwal khusus, dan tanggal semester.', LayarKalender.new),
              ])
            else ...[
              Kartu(judul: 'Menu Kurikulum', anak: [
                DeretUbin(anak: [
                  Ubin(label: 'Jadwal & Pengampu', ikon: 'calendar', warna: 'orange', ketuk: () => ke(const LayarJadwal())),
                  Ubin(label: 'Papan Kelengkapan', ikon: 'checksq', warna: 'indigo', ketuk: () => ke(const LayarPapan())),
                  Ubin(label: 'Silabus', ikon: 'file', warna: 'blue', ketuk: () => ke(const LayarSilabus())),
                  Ubin(label: 'Izin Guru', ikon: 'briefcase', warna: 'slate', angka: izin, ketuk: () => ke(const LayarRekapIzinGuru())),
                  Ubin(label: 'Rekap Nilai', ikon: 'award', warna: 'gold', ketuk: () => ke(const LayarRekapNilai())),
                  Ubin(label: 'Ranking Prestasi', ikon: 'star', warna: 'emerald', ketuk: () => ke(const LayarRanking())),
                  Ubin(label: 'Kalender', ikon: 'cal2', warna: 'pink', ketuk: () => ke(const LayarKalender())),
                  Ubin(label: 'Koreksi Input Mapel', ikon: 'clock', warna: 'coral', ketuk: () => ke(const LayarRiwayatModul(modul: 'mapel'))),
                ]),
              ]),
            ],
            Kartu(
              judul: 'Keterlaksanaan hari ini',
              anak: slot.isEmpty
                  ? const [Keadaan('Hari ini tidak ada jadwal pelajaran.', ikon: Icons.event_available_outlined)]
                  : [for (final j in slot) () { final (s, nada) = statusSlot(j, t); return BarisDaftar(judul: '${L.pendek(j['guru'])} · ${_mapel(j['mapel'])}', ket: 'Kelas ${j['kelas']} · ${teksJam(j)}', kanan: Pil(s, nada: nada)); }()],
            ),
          ];
        },
      );
}

/// Jadwal mengajar, guru pengampu, dan jam pelajaran dalam satu layar bertab.
class LayarJadwal extends StatefulWidget {
  const LayarJadwal({super.key, this.lihatSaja = false, this.tab = 'jadwal'});
  final bool lihatSaja;
  final String tab;

  @override
  State<LayarJadwal> createState() => _LayarJadwalState();
}

class _LayarJadwalState extends State<LayarJadwal> {
  late String tab = widget.tab, hari = hariKbm[const [0, 0, 1, 2, 3, 4, 0][L.hariDari(L.today())]], hariJam = '';
  bool get ubah => !widget.lihatSaja && bolehAturJadwal;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Jadwal & Pengampu',
        bantuan: tab == 'jam' ? 'jamPelajaran' : 'jadwal',
        sub: () => tab == 'jam' ? 'Diatur Wadir Kurikulum' : 'Semester ${L.labelSemester()}',
        kol: const ['jadwal', 'staffEdit', 'kalender'],
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('jadwal', 'Jadwal mengajar'), ('pengampu', 'Guru pengampu'), ('jam', 'Jam')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (context) => switch (tab) { 'pengampu' => _pengampu(), 'jam' => _jamPelajaran(context), _ => _jadwal(context) },
      );

  /// Satu-satunya tempat mengatur jam: jam umum, dan jam khusus untuk hari yang berbeda.
  List<Widget> _jamPelajaran(BuildContext context) {
    final h = hariJam, khusus = jamKhusus(h), dj = jamHari(h), luar = h.isNotEmpty && !khusus ? const <Dok>[] : jamBelumMasuk(h), beda = hariKbm.where(jamKhusus);
    return [
      DeretPilih<String>(geser: true, isi: [('', 'Umum'), for (final x in hariKbm) (x, x.substring(0, 3))], nilai: h, pilih: (v) => setState(() => hariJam = v)),
      const SizedBox(height: 12),
      Kartu(judul: h.isEmpty ? 'Jam umum' : 'Jam $h', kanan: h.isEmpty ? null : Text(khusus ? 'Jam khusus' : 'Sama dengan jam umum', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
        if (dj.isEmpty) const Keadaan('Belum ada jam pelajaran.', ikon: Icons.schedule),
        for (final x in dj) BarisDaftar(judul: '${x['nama']}', ikon: Icons.schedule, kanan: Text(teksJam(x), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
        if (h.isEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(beda.isEmpty ? 'Dipakai semua hari. Bila ada hari yang jamnya berbeda, pilih harinya di atas.' : 'Hari dengan jam khusus: ${beda.join(', ')}.', style: const TextStyle(fontSize: 13, height: 1.4, color: Warna.redup))),
        if (ubah) ...[
          const SizedBox(height: 12),
          TombolUtama(key: const Key('atur-jam'), teks: h.isEmpty || khusus ? 'Atur jam' : 'Buat jam khusus $h', ikon: Icons.edit_outlined, ketuk: () => lembarDaftarJam(context, h)),
          if (khusus) ...[const SizedBox(height: 8), TombolUtama(teks: 'Pakai jam umum', ikon: Icons.undo, garis: true, ketuk: () => _umum(context, h))],
        ],
      ]),
      if (luar.isNotEmpty)
        Kartu(judul: 'Belum masuk daftar', anak: [
          Text('Ada pelajaran pada pukul ${luar.map(teksJam).join(', ')}.', style: const TextStyle(fontSize: 14, height: 1.4)),
          if (ubah) ...[const SizedBox(height: 10), TombolUtama(teks: 'Masukkan ke daftar jam', ikon: Icons.add, garis: true, ketuk: () => simpan(context, () => masukkanJam(h, luar), 'Jam dimasukkan ke daftar'))],
        ]),
      if (h.isEmpty) ...const [
        Kartu(judul: 'Hari aktif', anak: [BarisNilai('KBM mapel', 'Senin – Jumat'), BarisNilai('Halaqah tahfidz', 'Senin – Sabtu'), BarisNilai('Sabtu', 'Halaqah Shubuh saja'), BarisNilai('Ahad', 'Libur')]),
        Catatan('Hari libur dan semester diatur di menu Kalender.'),
      ],
    ];
  }

  Future<void> _umum(BuildContext context, String h) async {
    final r = rencanaUmum(h);
    if (r.tabrakan.isNotEmpty) return pesan(context, 'Belum bisa, karena akan bentrok dengan ${teksBentrok(r.tabrakan)}.');
    if (!await tanya(context, '$h memakai jam umum?', 'Jam khusus $h dihapus${r.pindah.isEmpty ? '' : ' dan ${r.pindah.length} pelajarannya mengikuti jam umum'}.', 'Pakai jam umum') || !context.mounted) return;
    await simpan(context, () => kembaliUmum(h, r), '$h memakai jam umum');
  }

  List<Widget> _pengampu() => [
        const Catatan('Mengikuti guru yang ditulis di tab Jadwal mengajar.'),
        for (final m in mapelBawaan.entries)
          Kartu(judul: m.value, anak: [
            for (final k in kelasSemua)
              () {
                final dj = {for (final j in L.jadwalAll) if (j['mapel'] == m.key && j['kelas'] == k) '${L.staf(j['guru'])?['nama'] ?? L.pendek(j['guru'])}'};
                return BarisDaftar(judul: 'Kelas $k', ket: dj.isNotEmpty ? dj.join(' dan ') : '${L.pengampu(m.key, k)?['nama'] ?? 'Belum ada pengampu'}', ikon: Icons.person_outline);
              }(),
            const SizedBox(height: 8),
            Wrap(spacing: 6, runSpacing: 6, children: [for (final a in L.aspek(m.key)) Pil(a, nada: 'blue')]),
          ]),
      ];

  List<Widget> _jadwal(BuildContext context) {
    final semua = L.jadwalAll, js = [for (final j in semua) if (j['hari'] == hari) j], salah = semua.where((j) => bentrok(j, j['id']).isNotEmpty).length, brs = barisHari(hari);
    return [
      DeretPilih<String>(isi: [for (final h in hariKbm) (h, h.substring(0, 3))], nilai: hari, pilih: (v) => setState(() => hari = v)),
      const SizedBox(height: 12),
      if (salah > 0) Perhatian('Ada $salah pelajaran yang bentrok, kotaknya bergaris merah.'),
      Kartu(judul: hari, kanan: ubah ? const Text('Ketuk kotak untuk mengisi', style: TextStyle(fontSize: 12.5, color: Warna.redup)) : null, anak: [
        if (brs.isEmpty) const Keadaan('Belum ada jam pelajaran. Tambahkan di tab Jam.', ikon: Icons.schedule),
        // satu tabel: baris = jam, kolom = kelas, seperti jadwal di kertas
        if (brs.isNotEmpty)
          MediaQuery.withClampedTextScaling(
            maxScaleFactor: 1.25,
            child: Column(children: [
              Row(children: [const SizedBox(width: 50), for (final k in kelasSemua) Expanded(child: Text(k, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.redup)))]),
              for (final jm in brs)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: IntrinsicHeight(
                    child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      SizedBox(
                        width: 50,
                        child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                          if ('${jm['nama']}'.isNotEmpty) Text('${jm['nama']}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                          for (final x in ['${jm['mulai']}', '${jm['selesai']}']) Text(x, style: const TextStyle(fontSize: 12, height: 1.3, color: Warna.redup)),
                        ]),
                      ),
                      for (final k in kelasSemua) Expanded(child: _kotakJadwal(context, jm, k, js.where((j) => teksJam(j) == teksJam(jm) && j['kelas'] == k).firstOrNull)),
                    ]),
                  ),
                ),
            ]),
          ),
      ]),
      if (ubah) TombolUtama(key: const Key('impor-jadwal'), teks: 'Impor jadwal dari berkas', ikon: Icons.upload_file_outlined, garis: true, ketuk: () => buka<void>(context, const LayarImporJadwal())),
      if (ubah && semua.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: TextButton(key: const Key('kosongkan-jadwal'), onPressed: () => _kosongkan(context, semua), child: const Text('Kosongkan semua untuk menyusun jadwal baru', textAlign: TextAlign.center))),
    ];
  }

  bool sibuk = false;
  Future<void> _kosongkan(BuildContext context, List<Dok> semua) async {
    if (sibuk || !await tanya(context, 'Kosongkan semua jadwal?', '${semua.length} pelajaran dari Senin sampai Jumat dikosongkan, lalu Anda mengisi jadwal baru. Absen, jurnal, dan nilai yang sudah tersimpan tidak berubah.', 'Kosongkan') || !context.mounted) return;
    sibuk = true;
    pesan(context, 'Mengosongkan jadwal…');
    await simpan(context, () async {
      for (final j in semua) {
        await hapusJadwal(j);
      }
    }, '${semua.length} pelajaran dikosongkan');
    sibuk = false;
  }

  static const _warnaMapel = [
    (Wl(0xFFE6EEFC), Wt(0xFF17468F)), (Wl(0xFFFBEFD5), Wt(0xFF6E4700)), (Wl(0xFFD9F0E3), Wt(0xFF08532F)), //
    (Wl(0xFFEFE6FB), Wt(0xFF5B32C5)), (Wl(0xFFFCE9DC), Wt(0xFF8A3D0B)), (Wl(0xFFDDF1F3), Wt(0xFF0B5C66)),
  ];

  Widget _kotakJadwal(BuildContext context, Dok jm, String k, Dok? c) {
    final b = c != null && bentrok(c, c['id']).isNotEmpty, urut = c == null ? 0 : max(0, mapelBawaan.keys.toList().indexOf('${c['mapel']}'));
    final (latar, teks) = b ? (const Wl(0xFFFCE4E0), const Wt(0xFF8F2018)) : _warnaMapel[urut % _warnaMapel.length];
    return Padding(
      padding: const EdgeInsets.only(left: 4),
      child: Material(
        color: c == null ? Colors.transparent : latar,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10), side: BorderSide(color: b ? Warna.lewat : c == null ? Warna.garisTipis : Colors.transparent)),
        child: InkWell(
          key: Key('slot-${teksJam(jm)}-$k'),
          borderRadius: BorderRadius.circular(10),
          onTap: ubah ? () => lembarPelajaran(context, hari: hari, kelas: k, jam: jm, cur: c) : null,
          child: Semantics(
            label: 'Kelas $k ${'${jm['nama']}'.isEmpty ? teksJam(jm) : jm['nama']}${b ? ', bentrok' : ''}',
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 58),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 6),
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  if (c == null) Text(ubah ? '+' : '–', style: const TextStyle(fontSize: 15, color: Warna.redup)) else ...[
                    TeksUtuh(_mapel(c['mapel']), baris: null, gaya: TextStyle(fontSize: 12, height: 1.2, fontWeight: FontWeight.w700, color: teks)),
                    Text(L.pendek(c['guru']).replaceFirst(RegExp(r'^(Ust\.|Ustdzh\.)\s*'), ''), textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11.5, height: 1.3, color: teks)),
                    if (b) Text('Bentrok', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: teks)),
                  ],
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ================= PAPAN KELENGKAPAN =================
const _kolPapan = ['staffEdit', 'santriEdit', 'jadwal', 'kalender', 'absenKelas', 'nilaiMapel', 'silabus', 'izinGuru'];
const _periodePapan = [('bulanan', 'Bulan ini'), ('mid', 'Tengah smt'), ('semester', 'Semester')];

String teksIngatkan(BarisPapan x) =>
    "Assalamu'alaikum warahmatullahi wabarakatuh, ${x.guru == null ? 'Ustadz' : L.pendek(x.guru!['id'])}.\nSaya ${L.pendek(Data.aktif!.id)}. Afwan, kami ingin mengingatkan kelengkapan *${_mapel(x.p.mapel)} Kelas ${x.p.kelas}* di aplikasi MuawanahQu:\n\n${x.masalah.map((t) => '• $t').join('\n')}\n\nMohon dilengkapi bila ada waktu luang. Semoga Allah memudahkan.\nJazakallahu khairan.\nWassalamu'alaikum warahmatullahi wabarakatuh.";
bool bisaIngatkan(BarisPapan x) => x.guru != null && waNomor(x.guru!['hp']).isNotEmpty && x.masalah.isNotEmpty && x.guru!['id'] != Data.aktif!.id;

class LayarPapan extends StatefulWidget {
  const LayarPapan({super.key});

  @override
  State<LayarPapan> createState() => _LayarPapanState();
}

class _LayarPapanState extends State<LayarPapan> {
  String jenis = 'semester', saring = 'semua';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Papan Kelengkapan',
        bantuan: 'papanKelengkapan',
        sub: () => '${L.periodeRange(jenis).label}${lingkupPondok().length == 1 ? ' · Pondok ${lingkupPondok().first}' : ''}',
        kol: _kolPapan,
        bawah: () => lingkupPondok().isEmpty ? null : DeretPilih<String>(diKepala: true, isi: _periodePapan, nilai: jenis, pilih: (v) => setState(() => jenis = v)),
        isi: (context) {
          final lp = lingkupPondok();
          if (lp.isEmpty) return const [Kartu(anak: [Keadaan('Papan ini untuk Wadir Kurikulum dan Mudir.', ikon: Icons.lock_outline)])];
          final rg = L.periodeRange(jenis), rows = hitungPapan([for (final p in pasangan()) if (lp.contains(pondokKelas(p.kelas))) p], rg), perlu = [for (final x in rows) if (x.masalah.isNotEmpty) x], tampil = saring == 'perlu' ? perlu : rows;
          final a = rata([for (final x in rows) x.pA]), j = rata([for (final x in rows) x.pJ]);
          return [
            Kartu(anak: [
              DeretAngka([('Absen kelas', teksPersen(a), null, null), ('Jurnal', teksPersen(j), null, null), ('Perlu dilengkapi', '${perlu.length}/${rows.length}', null, perlu.isEmpty ? null : 'gold')]),
              const SizedBox(height: 10),
              Text('Absen = pertemuan terjadwal yang sudah diabsen. Jurnal = pertemuan berabsen yang jurnalnya terisi. Nilai = komponen yang sudah waktunya diisi${nilaiWajib().isEmpty ? ' (belum ada yang wajib)' : ' (${nilaiWajib().map((k) => kompNilai[k]).join(', ')})'}. Silabus = materi tuntas.', style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
            ]),
            DeretPilih<String>(isi: [('semua', 'Semua'), ('perlu', 'Perlu dilengkapi (${perlu.length})')], nilai: saring, pilih: (v) => setState(() => saring = v)),
            const SizedBox(height: 12),
            if (tampil.isEmpty) Kartu(anak: [Keadaan(saring == 'perlu' ? 'Alhamdulillah, semua sudah lengkap.' : 'Belum ada jadwal mapel.', ikon: Icons.check_circle_outline)]),
            for (final p in lp)
              if (tampil.any((x) => pondokKelas(x.p.kelas) == p)) ...[
                if (lp.length > 1) Padding(padding: const EdgeInsets.fromLTRB(4, 4, 4, 8), child: Text('Pondok $p', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
                for (final x in tampil) if (pondokKelas(x.p.kelas) == p) _baris(context, x),
              ],
          ];
        },
      );

  Widget _baris(BuildContext context, BarisPapan x) {
    final kurang = x.masalah.isNotEmpty;
    return Padding(
      key: Key('papan-${x.p.mapel}-${x.p.kelas}'),
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: kurang ? const Color(0xFFE0A83A) : Warna.hijau, // garis tepi kiri: emas = masih ada yang kurang
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.only(left: 3.5),
          child: Material(
            color: Warna.kartu,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Warna.garisTipis)),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () => buka<void>(context, LayarPapanRinci(mapel: x.p.mapel, kelas: x.p.kelas, jenis: jenis)),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 11, 12, 12),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Wrap(alignment: WrapAlignment.spaceBetween, spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
                    Text.rich(TextSpan(children: [
                      TextSpan(text: '${_mapel(x.p.mapel)} · ${x.p.kelas}  ', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                      TextSpan(text: x.guru == null ? 'Belum ada pengampu' : L.pendek(x.guru!['id']), style: const TextStyle(fontSize: 13, color: Warna.redup)),
                    ])),
                    kurang ? Pil('${x.masalah.length} perlu dilengkapi', nada: 'gold') : const Pil('Lengkap'),
                  ]),
                  const SizedBox(height: 9),
                  Row(children: [
                    for (final (i, (l, v, n)) in _isiPapan(x).indexed) ...[
                      if (i > 0) const SizedBox(width: 7),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          decoration: BoxDecoration(color: warnaNada(n).$1, borderRadius: BorderRadius.circular(10)),
                          child: Column(children: [Text(l, maxLines: 1, style: const TextStyle(fontSize: 12, color: Warna.redup)), Text(v == null ? '–' : '$v%', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: warnaNada(n).$2))]),
                        ),
                      ),
                    ],
                  ]),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }

  List<(String, int?, String)> _isiPapan(BarisPapan x) => [('Absen', x.pA, nadaPersen(x.pA)), ('Jurnal', x.pJ, nadaPersen(x.pJ)), ('Nilai', x.pN, nadaPersen(x.pN)), ('Silabus', x.pg.total == 0 ? null : x.pg.pct, x.pg.total == 0 ? 'red' : nadaPersen((x.pg.rencanaPct ?? 0) > 0 ? persen(x.pg.pct ?? 0, x.pg.rencanaPct!) : 100))];
}

class LayarPapanRinci extends StatelessWidget {
  const LayarPapanRinci({super.key, required this.mapel, required this.kelas, this.jenis = 'semester'});
  final String mapel, kelas, jenis;

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'papanRinci', judul: '${_mapel(mapel)} · Kelas $kelas',
        sub: () => L.periodeRange(jenis).label,
        kol: _kolPapan,
        isi: (context) {
          final x = !lingkupPondok().contains(pondokKelas(kelas)) ? null : hitungPapan([for (final p in pasangan()) if (p.mapel == mapel && p.kelas == kelas) p], L.periodeRange(jenis)).firstOrNull;
          if (x == null) return const [Kartu(anak: [Keadaan('Mapel atau kelas ini di luar lingkup Anda.', ikon: Icons.lock_outline)])];
          final ss = L.santriKelas(kelas);
          String tgl(List<String> t) => '${t.skip(max(0, t.length - 8)).map(L.fmtShort).join(', ')}${t.length > 8 ? ' dan ${t.length - 8} lainnya' : ''}';
          Widget bar(String t, String v, int? p) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Column(children: [Row(children: [Expanded(child: Text(t, style: const TextStyle(fontSize: 14))), Text(v, style: const TextStyle(fontWeight: FontWeight.w700))]), const SizedBox(height: 4), Batang(p ?? 0, nada: p == null || p >= 90 ? 'green' : p >= 70 ? 'gold' : 'red')]),
              );
          final hp = x.guru == null ? '' : waNomor(x.guru!['hp']);
          return [
            Kartu(judul: 'Pengampu', anak: [
              if (x.guru == null) const Text('Belum ada guru pengampu. Atur di Data Master, Guru & Akun.', style: TextStyle(color: Warna.redup)) else BarisNilai('Guru', L.pendek(x.guru!['id'])),
              if (x.masalah.isEmpty) const Text('Alhamdulillah, semua sudah lengkap.', style: TextStyle(color: Warna.hijau, fontWeight: FontWeight.w600)),
              for (final m in x.masalah) Padding(padding: const EdgeInsets.symmetric(vertical: 3), child: Text('•  $m', style: const TextStyle(fontSize: 14, height: 1.4))),
              if (bisaIngatkan(x)) ...[const SizedBox(height: 10), TombolUtama(teks: 'Ingatkan lewat WhatsApp', ikon: Icons.chat_outlined, ketuk: () => bukaWa(context, x.guru!['hp'], teksIngatkan(x)))]
              else if (x.masalah.isNotEmpty && x.guru != null && hp.isEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Nomor WA ${L.pendek(x.guru!['id'])} belum diisi di profil, jadi tombol Ingatkan tidak tersedia.', style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
            ]),
            Kartu(judul: 'KBM & jurnal', anak: [
              bar('Absen kelas', '${x.absen}/${x.sesi}', x.pA),
              bar('Jurnal terisi', '${x.jurnal}/${x.absen}', x.pJ),
              if (x.kosongAbsen.isNotEmpty) Text('Belum diabsen: ${tgl(x.kosongAbsen)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              if (x.kosongJurnal.isNotEmpty) Text('Jurnal kosong: ${tgl([for (final o in x.kosongJurnal) o.t])}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
            Kartu(judul: 'Nilai · ${ss.length} santri', anak: [
              for (final k in kompNilai.entries) ...[
                bar('${k.value}${x.wajib.contains(k.key) ? '' : ' (belum waktunya)'}', '${x.n[k.key]}/${ss.length}', persen(x.n[k.key]!, ss.length)),
                if (x.wajib.contains(k.key))
                  () {
                    final b = [for (final s in ss) if (!adaKomp(s['id'], mapel, k.key)) '${s['nama']}'];
                    return b.isEmpty || b.length > 6 ? const SizedBox.shrink() : Text(b.join(', '), style: const TextStyle(fontSize: 12.5, color: Warna.redup));
                  }(),
              ],
              if (mengampu(mapel, kelas)) ...[const SizedBox(height: 8), TombolUtama(teks: 'Buka input nilai', ikon: Icons.edit_outlined, garis: true, ketuk: () => buka<void>(context, LayarNilaiMapel(mapel: mapel, kelas: kelas)))],
            ]),
            Kartu(judul: 'Silabus', anak: [KartuProgres(mapel: mapel, kelas: kelas, smt: x.pg.smt, judul: 'Materi semester ini', ketuk: () => buka<void>(context, LayarSilabusEdit(mapel: mapel, kelas: kelas, smt: x.pg.smt)))]),
          ];
        },
      );
}

// ================= REKAP NILAI =================
class LayarRekapNilai extends StatelessWidget {
  const LayarRekapNilai({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rekap Nilai',
        bantuan: 'rekapNilai',
        sub: () => 'Persen tuntas KKM per mapel · KKM ${L.kkmNilai}',
        kol: const [..._kolPapan, 'tindakLanjut'],
        isi: (_) {
          final pasang = {for (final j in L.jadwalAll) ('${j['mapel']}', '${j['kelas']}')}.toList();
          return [
            EvaluasiRekap(kunci: 'nilai', jenis: 'semester', rg: L.rgSemester, buat: (rg) => evMapel(pasang, rg, nilai: true)),
            for (final k in kelasSemua)
              () {
                final per = [
                  for (final m in mapelBawaan.keys)
                    () {
                      final v = [for (final s in L.santriKelas(k)) if (L.nilaiAkhir(s['id'], m)?.akhir != null) L.nilaiAkhir(s['id'], m)!.akhir!], low = v.where((x) => x < L.kkmNilai).length;
                      return (m: m, n: v.length, rata: rata(v), low: low, tuntas: persen(v.length - low, v.length));
                    }()
                ];
                final n = per.fold<int>(0, (a, x) => a + x.n), low = per.fold<int>(0, (a, x) => a + x.low), t = persen(n - low, n);
                return PanelRekap(
                  ikon: Icons.workspace_premium_outlined, nada: low > 0 ? 'red' : 'gold', judul: 'Kelas $k', ket: n > 0 ? '$low dari $n nilai santri (seluruh mapel) di bawah KKM' : 'Belum ada nilai',
                  besar: t == null ? null : '$t%', nadaBesar: t == null ? 'muted' : low > 0 ? 'red' : 'green', persen: true, kosong: 'Belum ada nilai untuk kelas ini.',
                  baris: [for (final x in per) bp(_mapel(x.m), x.n > 0 ? '${x.n} santri dinilai · rata-rata ${x.rata}${x.low > 0 ? ' · ${x.low} di bawah KKM' : ''}' : '', x.tuntas, x.n > 0 ? '${x.tuntas}% tuntas KKM' : 'Belum ada nilai', x.n > 0 ? (x.low > 0 ? 'red' : 'green') : 'muted')],
                );
              }(),
          ];
        },
      );
}

// ================= RANKING PRESTASI =================
const bobotRanking = <(String, String, int)>[('th', 'Total hafalan', 15), ('uj', 'Ujian tahfidz', 15), ('cp', 'Target hafalan semester', 15), ('mp', 'Nilai mapel', 40), ('mt', "Mutaba'ah", 15)];
int? targetTotalJuz(Object? kelas) {
  final t = int.tryParse(tingkatKelas(kelas));
  return t == null || t == 0 ? null : (t - 6).clamp(1, 3) * 10;
}

String tingkatKelas(Object? k) => RegExp(r'\d+').firstMatch('$k')?.group(0) ?? '';
double? _rata(Iterable<num?> a) {
  final x = [for (final v in a) if (v != null) v.toDouble()];
  return x.isEmpty ? null : x.reduce((p, q) => p + q) / x.length;
}

/// [bagianMut] = isi bagian Mutaba'ah: halaqah, ibadah, adab (null = semester lama, hanya ibadah dan adab).
typedef NilaiRanking = ({Dok s, Map<String, double?> k, List<(String, int?)>? bagianMut, int poin, double kurang, List<String> belum, double? total});

NilaiRanking nilaiRanking(Dok s, bool mid) {
  final rg = L.periodeRange(mid ? 'mid' : 'semester'), r = L.rentangHitung(rg), id = s['id'];
  final uj = _rata([for (final v in ((L.get('nilaiTahfidz', L.idUjian(id))?[mid ? 'mid' : 'smt'] as Map?) ?? const {}).values) angka(v)]);
  double? cp;
  if (mid) {
    final t = L.targetHal('mid');
    cp = t > 0 ? min(100, L.hafalanDalam(id, rg).baris / 15 / t * 100) : null;
  } else {
    cp = L.capaianJuz(s).pct.toDouble();
  }
  final mj = targetTotalJuz(s['kelas']), th = mj == null ? null : min(100, L.juzPosisi(L.hafal(s)) / mj * 100).toDouble();
  final ids = L.mapelKelas('${s['kelas']}').isEmpty ? mapelBawaan.keys : L.mapelKelas('${s['kelas']}');
  final mp = _rata([for (final m in ids) mid ? L.nilaiAkhir(id, m)?.uts : L.nilaiAkhir(id, m)?.akhir]), m = L.mutPersen(s, rg), baru = hitunganBaru(rg.sampai);
  // bagian Mutaba'ah = rata-rata Kehadiran halaqah, Ibadah, dan Adab; salah satunya belum ada = belum diberi peringkat
  final hq = L.kehadiranHalaqah(id, rg), bagian = baru ? [('halaqah', hq.pct), ('ibadah', m.ibadah), ('adab', m.adab)] : null;
  final mt = bagian == null ? _rata([m.ibadah, m.adab]) : bagian.every((x) => x.$2 != null) ? rata([for (final x in bagian) x.$2])!.toDouble() : null;
  String tingkat(Dok b) => ada(b['tingkat']) ? '${b['tingkat']}' : pelanggaranBawaan.where((p) => p.$1 == b['pelanggaran']).firstOrNull?.$3 ?? '';
  final poin = L.all('bap').where((b) => b['santri'] == id && L.dalam(b['tanggal'], r) && tingkat(b).isNotEmpty && tingkat(b) != 'Ringan').fold<num>(0, (n, b) => n + (angka(b['poin']) ?? 0)).toInt();
  final kurang = min(5.0, poin / 10), k = {'th': th, 'uj': uj, 'cp': cp, 'mp': mp, 'mt': mt}, belum = [for (final (i, t, _) in bobotRanking) if (k[i] == null) t, if (baru && !(hq.cukup && L.kehadiranKelas(id, null, rg).cukup)) 'Data kehadiran belum cukup'];
  final total = belum.isNotEmpty ? null : (max(0.0, bobotRanking.fold(0.0, (n, b) => n + k[b.$1]! * b.$3 / 100) - kurang) * 10).round() / 10;
  return (s: s, k: k, bagianMut: bagian, poin: poin, kurang: kurang, belum: belum, total: total);
}

/// Yang lengkap berurut nilai (nilai sama = nomor sama), lalu yang datanya belum lengkap.
({List<(int, NilaiRanking)> ok, List<NilaiRanking> belum}) susunRanking(List<NilaiRanking> l) {
  final ok = urutStabil(l.where((x) => x.total != null), (a, b) => b.total != a.total ? b.total!.compareTo(a.total!) : '${a.s['nama']}'.toLowerCase().compareTo('${b.s['nama']}'.toLowerCase()));
  var no = 0;
  double? akhir;
  return (
    ok: [
      for (final (i, x) in ok.indexed)
        () {
          if (x.total != akhir) {
            no = i + 1;
            akhir = x.total;
          }
          return (no, x);
        }()
    ],
    belum: urutStabil(l.where((x) => x.total == null), (a, b) => '${a.s['nama']}'.toLowerCase().compareTo('${b.s['nama']}'.toLowerCase())),
  );
}

class LayarRanking extends StatefulWidget {
  const LayarRanking({super.key});

  @override
  State<LayarRanking> createState() => _LayarRankingState();
}

class _LayarRankingState extends State<LayarRanking> {
  String? jenis;
  String kelas = 'umum';
  String terbuka = '';
  bool cara = false;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Ranking Prestasi',
        bantuan: 'rankingPrestasi',
        sub: () => aksesBap ? '${_mid ? 'Tengah semester' : 'Akhir semester'} ${L.semesterKini().nama}' : 'Semester ${L.labelSemester()}',
        kol: const ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'target', 'nilaiTahfidz', 'tahsin', 'tahsinAwal', 'nilaiMapel', 'absenKelas', 'mutabaah', 'mutLibur', 'izinGuru', 'izin', 'bap'],
        isi: (context) {
          if (!aksesBap) return const [Kartu(anak: [Keadaan('Peringkat dihitung bersama poin pelanggaran santri, jadi dibuka di akun Wadir Kurikulum, Wadir Kesantrian, dan Admin.', ikon: Icons.star_outline)])];
          final semua = L.daftarSantri, tk = {for (final s in semua) tingkatKelas(s['kelas'])}.where((x) => x.isNotEmpty).toList()..sort((a, b) => int.parse(a) - int.parse(b));
          const potong = 12; // dihitung bertahap supaya layar tetap lancar
          return [
            DeretPilih<bool>(isi: const [(true, 'Tengah semester'), (false, 'Akhir semester')], nilai: _mid, pilih: (v) => setState(() => jenis = v ? 'mid' : 'semester')),
            const SizedBox(height: 8),
            DeretPilih<String>(isi: [('umum', 'Umum'), for (final t in tk) (t, 'Kelas $t')], nilai: kelas, pilih: (v) => setState(() => kelas = v)),
            Align(alignment: Alignment.centerLeft, child: TextButton.icon(onPressed: () => setState(() => cara = !cara), icon: Icon(cara ? Icons.expand_less : Icons.expand_more), label: const Text('Cara menghitung'))),
            if (cara)
              Kartu(anak: [
                for (final (_, t, w) in bobotRanking) BarisNilai(t, '$w%'),
                Text('${_mid ? 'Tengah semester memakai nilai UTS, ujian tahfidz tengah semester, dan data sampai tanggal tengah semester.' : 'Akhir semester memakai nilai akhir mapel, ujian tahfidz semester, dan data satu semester.'} Total hafalan dibandingkan dengan target sesuai kelas (Kelas 7 = 10 juz, Kelas 8 = 20 juz, Kelas 9 = 30 juz), paling tinggi 100%. Pelanggaran sedang & berat (bukan ringan) mengurangi nilai: tiap 10 poin −1, paling banyak −5. Nilai sama mendapat peringkat sama.', style: const TextStyle(fontSize: 12.5, height: 1.45, color: Warna.redup)),
              ]),
            HitungBertahap<List<NilaiRanking>>(
              key: ValueKey('rk$_mid'),
              tugas: [for (var i = 0; i < semua.length; i += potong) () => L.ingat('rk|$_mid|$i', () => [for (final s in semua.skip(i).take(potong)) nilaiRanking(s, _mid)])],
              isi: (_, l) {
                if (l.any((x) => x == null)) return Kartu(anak: [LinearProgressIndicator(minHeight: 4, value: l.where((x) => x != null).length / l.length), const SizedBox(height: 10), const Text('Menghitung peringkat…', style: TextStyle(color: Warna.redup))]);
                final h = susunRanking([for (final x in l) for (final y in x!) if (kelas == 'umum' || tingkatKelas(y.s['kelas']) == kelas) y]);
                return Column(children: [
                  Kartu(judul: kelas == 'umum' ? 'Ranking umum · semua santri' : 'Ranking Kelas $kelas', kanan: Text('${h.ok.length} santri', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: h.ok.isEmpty ? const [Keadaan('Belum ada santri dengan data lengkap.', ikon: Icons.workspace_premium_outlined)] : [for (final (no, x) in h.ok) _baris(no, x)]),
                  if (h.belum.isNotEmpty) Kartu(judul: 'Belum lengkap', kanan: Text('${h.belum.length} santri', style: const TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [const Text('Belum diberi peringkat karena ada data yang belum diisi.', style: TextStyle(fontSize: 12.5, color: Warna.redup)), for (final x in h.belum) BarisDaftar(judul: '${x.s['nama']}', ket: 'Kelas ${x.s['kelas']} · belum: ${x.belum.join(', ')}')]),
                ]);
              },
            ),
          ];
        },
      );

  bool get _mid => jenis == null ? L.today().compareTo(L.semesterKini().mid) <= 0 : jenis == 'mid';

  Widget _baris(int no, NilaiRanking x) {
    final id = '${x.s['id']}', on = terbuka == id;
    String f(double? v) => v == null ? '—' : fmtAngka((v * 10).round() / 10);
    return InkWell(
      onTap: () => setState(() => terbuka = on ? '' : id),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(children: [
          Row(children: [
            Container(
              width: 34, height: 34, alignment: Alignment.center,
              decoration: BoxDecoration(shape: BoxShape.circle, color: switch (no) { 1 => const Color(0xFFF2C14E), 2 => const Wl(0xFFCBD5D0), 3 => const Color(0xFFE0B08A), _ => Warna.hijauMuda }),
              child: Text('$no', style: const TextStyle(fontWeight: FontWeight.w700)),
            ),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${x.s['nama']}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)), Text('Kelas ${x.s['kelas']}${x.kurang > 0 ? ' · pelanggaran −${f(x.kurang)}' : ''}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))])),
            Text(f(x.total), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Warna.hijau)),
          ]),
          if (on) Padding(
            padding: const EdgeInsets.only(left: 46, top: 4),
            child: Column(children: [for (final (i, t, w) in bobotRanking) BarisNilai('$t ($w%)${i == 'mt' && x.bagianMut != null ? '\n${[for (final (n, v) in x.bagianMut!) '$n ${v ?? 'belum ada'}'].join(', ')}' : ''}', '${f(x.k[i])}${const ['th', 'cp', 'mt'].contains(i) ? '%' : ''}'), BarisNilai('Pengurangan pelanggaran${x.poin > 0 ? ' (${x.poin} poin)' : ''}', x.kurang > 0 ? '−${f(x.kurang)}' : '0')]),
          ),
        ]),
      ),
    );
  }
}

// ================= IZIN GURU & PENGGANTI =================
bool bolehAturPengganti(Dok i) {
  final r = L.peranSaya;
  return r.contains('mudir') || (r.contains('wadir_tahfidz') && L.halaqahDari(i['guru']) != null) || (r.contains('wadir_kurikulum') && L.ajar(L.staf(i['guru'])).isNotEmpty);
}

Future<void> lembarPengganti(BuildContext layar, Dok i) {
  var v = '${i['pengganti'] ?? ''}';
  return lembar<void>(layar, 'Pengganti ${L.pendek(i['guru'])}', (c, set) {
    final izin = {for (final x in L.all('izinGuru')) if (x['tanggal'] == i['tanggal']) x['guru']};
    final l = [for (final s in L.daftarStaf) if (s['id'] != i['guru'] && (s['id'] == v || !izin.contains(s['id'])) && L.peran(s).any((r) => r != 'yayasan' && r != 'admin' && r != 'server')) s]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
    return [
      Catatan('${i['jenis']}, ${L.fmtTgl('${i['tanggal']}')}${ada(i['alasan']) ? '. ${i['alasan']}' : ''}'),
      IsianPilihan(label: 'Digantikan oleh', petunjuk: 'Boleh dikosongkan. Tugas halaqah dan kelas hari itu muncul di Beranda penggantinya.', nilai: v, isi: [('', 'Belum ada pengganti', ''), for (final s in l) ('${s['id']}', '${s['nama']}', '')], pilih: (x) => set(() => v = x)),
      TombolUtama(
        teks: 'Simpan',
        ketuk: () async {
          final kini = DateTime.now().millisecondsSinceEpoch, lama = L.get('izinGuru', '${i['id']}') ?? i;
          final isi = {'pengganti': v, if (v.isNotEmpty) 'penggantiTs': lama['pengganti'] == v ? lama['penggantiTs'] ?? kini : kini, 'diubah': {'oleh': Data.aktif!.id, 'ts': kini}};
          if (await simpan(layar, () => Simpan.tulis('izinGuru', '${i['id']}', isi, gabung: true), v.isEmpty ? 'Pengganti dikosongkan' : 'Pengganti ditetapkan') && c.mounted) Navigator.pop(c);
        },
      ),
    ];
  });
}

class LayarRekapIzinGuru extends StatelessWidget {
  const LayarRekapIzinGuru({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        bantuan: 'rekapIzinGuru', judul: 'Izin Guru',
        sub: () => 'Ketuk izin untuk menetapkan pengganti',
        kol: kolKurikulum,
        isi: (context) {
          final l = [...L.all('izinGuru')]..sort((a, b) => '${b['tanggal']}' != '${a['tanggal']}' ? '${b['tanggal']}'.compareTo('${a['tanggal']}') : (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0)), t = L.today();
          return [
            Kartu(anak: [
              if (l.isEmpty) const Keadaan('Belum ada izin guru.', ikon: Icons.work_off_outlined),
              for (final i in l)
                () {
                  final nanti = '${i['tanggal']}'.compareTo(t) >= 0, g = ada(i['pengganti']) ? 'Digantikan ${L.pendek(i['pengganti'])}' : nanti ? 'Belum ada pengganti' : '';
                  return BarisDaftar(
                    key: Key('izin-${i['id']}'),
                    judul: '${L.staf(i['guru'])?['nama'] ?? '(akun tidak ditemukan)'}',
                    ket: '${i['jenis']} · ${L.fmtTgl('${i['tanggal']}')}${ada(i['alasan']) ? ' · ${i['alasan']}' : ''}${g.isEmpty ? '' : '\n$g'}',
                    kanan: nanti && !ada(i['pengganti']) ? const Pil('Perlu', nada: 'gold') : null,
                    ketuk: nanti && bolehAturPengganti(i) ? () => lembarPengganti(context, i) : null,
                  );
                }(),
            ]),
          ];
        },
      );
}
