// Tampilan murottal: bar pemutar di layar baca, pemutar kecil di luar Al-Qur'an, pilihan qori, dan simpan suara di HP.

import 'alat_layar.dart';
import 'bagian.dart';
import 'layar_baca_quran.dart';
import 'layar_quran.dart';
import 'material.dart';
import 'murottal.dart';
import 'quran.dart';

Future<void> pilihQori(BuildContext context) async {
  await SuaraHp.siapkan().catchError((Object _) {});
  if (!context.mounted) return;
  await lembar<void>(context, 'Pilih qori', (c, _) => [
        for (final q in daftarQori)
          ListTile(
            key: Key('qori-${q.id}'),
            contentPadding: EdgeInsets.zero,
            title: Text(q.nama, style: const TextStyle(fontWeight: FontWeight.w600)),
            subtitle: switch ((q.ket, SuaraHp.surahLengkap(q.id))) {
              ('', 0) => null,
              (final k, 0) => Text(k),
              (_, 114) => const Text("Seluruh Al-Qur'an tersimpan di HP"),
              (_, final n) => Text('$n surah tersimpan di HP'),
            },
            trailing: Icon(q.id == qoriKini.id ? Icons.radio_button_checked : Icons.radio_button_off, color: q.id == qoriKini.id ? WarnaQuran.tombol : null),
            onTap: () {
              Murottal.gantiQori(q.id);
              Navigator.pop(c);
            },
          ),
        const Divider(),
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const Icon(Icons.download_outlined, color: WarnaQuran.tombol),
          title: const Text('Simpan suara di HP', style: TextStyle(fontWeight: FontWeight.w600)),
          subtitle: const Text('Bisa didengar tanpa internet dan lanjut antar-surah'),
          trailing: const Icon(Icons.chevron_right),
          onTap: () {
            Navigator.pop(c);
            buka(context, const LayarSuaraHp());
          },
        ),
        const Text('Surah yang belum disimpan diputar dari internet (sekitar 0,5 MB per menit).', style: TextStyle(fontSize: 13)),
      ]);
}

class _Pesan extends StatefulWidget {
  const _Pesan({required this.child});
  final Widget child;
  @override
  State<_Pesan> createState() => _PesanState();
}

class _PesanState extends State<_Pesan> {
  void _kabar() {
    final t = Murottal.galat.value;
    if (t.isNotEmpty && mounted && (ModalRoute.of(context)?.isCurrent ?? false)) pesan(context, t);
  }

  @override
  void initState() {
    super.initState();
    Murottal.galat.addListener(_kabar);
  }

  @override
  void dispose() {
    Murottal.galat.removeListener(_kabar);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// Bar di bawah layar baca. [mulai] = ayat yang diputar bila menekan Putar.
class BarMurottal extends StatelessWidget {
  const BarMurottal({super.key, required this.mulai, required this.w});
  final Ayat mulai;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => !AturQuran.pemutar
      ? SizedBox(height: MediaQuery.paddingOf(context).bottom)
      : _Pesan(
          child: ValueListenableBuilder(
            valueListenable: Murottal.kini,
            builder: (context, m, _) {
              if (m.tutup) return SizedBox(height: MediaQuery.paddingOf(context).bottom);
              final ada = m.s > 0;
              final (s, a) = ada ? (m.s, m.a) : mulai;
              final jml = jumlahAyat(s), aktif = m.main || m.muat;
              return Material(
                color: w.isi,
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  LinearProgressIndicator(value: ada ? a / jml : 0, minHeight: 2, color: WarnaQuran.emas, backgroundColor: w.garis),
                  SafeArea(
                    top: false,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 6, 6, 6),
                      child: Row(children: [
                        Expanded(
                          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(m.lokal && aktif ? 'Putar surah · dari HP' : 'Putar surah', style: TextStyle(fontSize: 12, color: w.redup)),
                            Text('${namaSurah(s)} ${m.basmalah && aktif ? '· Basmalah' : '$a/$jml'}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tinta)),
                          ]),
                        ),
                        if (ada) ...[
                          IconButton(tooltip: 'Ayat sebelumnya', onPressed: () => Murottal.geser(-1), icon: const Icon(Icons.fast_rewind)),
                          _Utama(m: m),
                          IconButton(tooltip: 'Ayat berikutnya', onPressed: () => Murottal.geser(1), icon: const Icon(Icons.fast_forward)),
                          IconButton(tooltip: 'Hentikan murottal', onPressed: Murottal.berhenti, icon: const Icon(Icons.stop)),
                        ] else
                          FilledButton.icon(key: const Key('putar-murottal'), onPressed: () => Murottal.putar(mulai.$1, mulai.$2), icon: const Icon(Icons.play_arrow_rounded), label: const Text('Putar')),
                        IconButton(tooltip: 'Ganti qori, sekarang ${qoriKini.nama}', onPressed: () => pilihQori(context), icon: const Icon(Icons.mic_none)),
                        if (!ada) IconButton(tooltip: 'Tutup pemutar', onPressed: () => Murottal.berhenti(tutup: true), icon: const Icon(Icons.close, size: 20)),
                      ]),
                    ),
                  ),
                ]),
              );
            },
          ),
        );
}

class _Utama extends StatelessWidget {
  const _Utama({required this.m});
  final StatusMurottal m;

  @override
  Widget build(BuildContext context) => m.muat
      ? const SizedBox(width: 48, height: 48, child: Padding(padding: EdgeInsets.all(13), child: CircularProgressIndicator(strokeWidth: 2.6)))
      : IconButton.filled(tooltip: m.main ? 'Jeda' : 'Lanjutkan', onPressed: m.main ? Murottal.jeda : Murottal.lanjutkan, icon: Icon(m.main ? Icons.pause : Icons.play_arrow_rounded));
}

/// Pemutar kecil di atas menu bawah saat murottal masih berbunyi di luar layar Al-Qur'an.
class MurottalKecil extends StatelessWidget {
  const MurottalKecil({super.key});

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Listenable.merge([Murottal.kini, Murottal.layar]),
        builder: (context, _) {
          final m = Murottal.kini.value;
          if (m.s == 0 || Murottal.layar.value > 0) return const SizedBox.shrink();
          return Material(
            color: const Color(0xFFF7F3E8),
            child: InkWell(
              onTap: () => buka(context, AturQuran.mode == 'ayat' ? LayarQuranAyat(s: m.s, a: m.a) : LayarQuranHalaman(s: m.s, a: m.a)),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(8, 4, 4, 4),
                child: Row(children: [
                  _Utama(m: m),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('${namaSurah(m.s)} · ${m.basmalah ? 'Basmalah' : 'ayat ${m.a}'}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                      Text('${qoriKini.nama}${m.lokal ? ' · dari HP' : ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                    ]),
                  ),
                  IconButton(tooltip: 'Hentikan murottal', onPressed: Murottal.berhenti, icon: const Icon(Icons.close, size: 20)),
                ]),
              ),
            ),
          );
        },
      );
}

// ---------- simpan suara di HP ----------
class LayarSuaraHp extends StatefulWidget {
  const LayarSuaraHp({super.key});
  @override
  State<LayarSuaraHp> createState() => _LayarSuaraHpState();
}

class _LayarSuaraHpState extends State<LayarSuaraHp> {
  late String q = SuaraHp.status.value.jalan ? SuaraHp.status.value.qori : qoriKini.id;
  bool perJuz = false;

  @override
  void initState() {
    super.initState();
    SuaraHp.siapkan().catchError((Object e) => debugPrint('$e'));
  }

  Future<void> _simpan((int, int) r) async {
    if (await SuaraHp.unduh(qoriId(q), r.$1, r.$2) && mounted) pesan(context, 'Suara tersimpan di HP');
  }

  static String _rentang((int, int) r) {
    final (s1, a1) = ayatNomor(r.$1);
    final (s2, a2) = ayatNomor(r.$2);
    return '${namaSurah(s1)}${a1 > 1 ? ' $a1' : ''} – ${namaSurah(s2)}${a2 < jumlahAyat(s2) ? ' $a2' : ''}';
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Suara di HP',
        perluData: false,
        isi: (context, w) => ListenableBuilder(
          listenable: Listenable.merge([SuaraHp.status, SuaraHp.berubah]),
          builder: (context, _) {
            final u = SuaraHp.status.value, qr = qoriId(q), semua = SuaraHp.hitung(q), sini = u.jalan && u.qori == q, lengkap = semua.n == semua.total;
            final sisa = qr.mb * (1 - semua.n / semua.total), redup = TextStyle(fontSize: 13, height: 1.4, color: w.redup);
            final baris = perJuz ? [for (var j = 1; j <= 30; j++) ('$j', 'Juz $j', rentangJuz(j))] : [for (var s = 1; s <= 114; s++) ('$s', namaSurah(s), rentangSurah(s))];
            return ListView.builder(
              padding: EdgeInsets.fromLTRB(16, 4, 16, 40 + ruangBawah(context)),
              itemCount: baris.length + 1,
              itemBuilder: (context, i) {
                if (i == 0) {
                  return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Wrap(spacing: 8, runSpacing: 4, children: [
                      for (final x in daftarQori)
                        ChoiceChip(
                          key: Key('suara-${x.id}'),
                          label: Text(x.nama.split(' ').last),
                          selected: q == x.id,
                          onSelected: (_) => setState(() => q = x.id),
                        ),
                    ]),
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(18)),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        Text(qr.nama, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                        Text('${!SuaraHp.siap(q) ? 'Memeriksa…' : lengkap ? "Seluruh Al-Qur'an tersimpan di HP" : semua.n > 1 ? '${SuaraHp.surahLengkap(q)} dari 114 surah tersimpan' : 'Belum ada yang disimpan'}${semua.byte > 0 ? ' · ${mb(semua.byte)}' : ''}', style: redup),
                        const SizedBox(height: 10),
                        ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(minHeight: 8, value: sini && u.total > 0 ? u.selesai / u.total : semua.n / semua.total, color: WarnaQuran.tombol, backgroundColor: w.garis)),
                        const SizedBox(height: 10),
                        if (sini) ...[
                          Text('Menyimpan ${u.total == 0 ? 0 : u.selesai * 100 ~/ u.total}% · ${mb(u.byte)} · ${_rentang((u.dari, u.sampai))}', style: redup),
                          const SizedBox(height: 8),
                          OutlinedButton(onPressed: SuaraHp.jeda, child: const Text('Jeda')),
                        ] else if (lengkap)
                          Text('Murottal ${qr.nama} bisa diputar tanpa internet dan lanjut antar-surah walau HP terkunci.', style: redup)
                        else ...[
                          if (u.qori == q && u.galat.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(u.galat, style: const TextStyle(fontSize: 13, color: Color(0xFFC0392B)))),
                          FilledButton.icon(
                            key: const Key('simpan-semua'),
                            onPressed: u.jalan || !SuaraHp.siap(q)
                                ? null
                                : () async {
                                    if (await tanya(context, "Simpan seluruh Al-Qur'an?", 'Suara ${qr.nama}, sisa sekitar ${mb(sisa * 1e6)}. Sebaiknya pakai Wi-Fi, dan biarkan aplikasi tetap terbuka sampai selesai.', 'Simpan')) await _simpan((1, totalAyat));
                                  },
                            icon: const Icon(Icons.download_outlined),
                            label: Text('${semua.n > 1 ? 'Lanjutkan semua' : 'Simpan semua'} · ±${mb(sisa * 1e6)}'),
                          ),
                        ],
                        if (semua.n > 0 && !sini)
                          TextButton.icon(
                            onPressed: () async {
                              if (!await tanya(context, 'Hapus suara tersimpan?', 'Semua suara ${qr.nama} (${mb(semua.byte)}) dihapus dari HP ini. Bisa disimpan lagi kapan saja.', 'Hapus')) return;
                              await SuaraHp.hapus(q);
                              if (context.mounted) pesan(context, 'Suara dihapus dari HP');
                            },
                            icon: const Icon(Icons.delete_outline, size: 18),
                            label: const Text('Hapus suara qori ini'),
                          ),
                      ]),
                    ),
                    const SizedBox(height: 12),
                    Text('Pakai Wi-Fi dan biarkan aplikasi terbuka saat menyimpan. Bila terputus, tekan lanjutkan; yang sudah tersimpan tidak diulang.', style: redup),
                    const SizedBox(height: 14),
                    SegmentedButton<bool>(showSelectedIcon: false, segments: const [ButtonSegment(value: false, label: Text('Per surah')), ButtonSegment(value: true, label: Text('Per juz'))], selected: {perJuz}, onSelectionChanged: (v) => setState(() => perJuz = v.first)),
                    const SizedBox(height: 6),
                  ]);
                }
                final (n, judul, r) = baris[i - 1];
                final h = SuaraHp.hitung(q, r.$1, r.$2), ok = h.n == h.total, jalan = sini && u.dari == r.$1 && u.sampai == r.$2;
                return ListTile(
                  key: Key('suara-$n'),
                  contentPadding: EdgeInsets.zero,
                  leading: SizedBox(width: 34, child: Center(child: Text(n, style: const TextStyle(fontWeight: FontWeight.w700, color: WarnaQuran.emas)))),
                  title: Text(judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: Text('${perJuz ? '${_rentang(r)} · ' : ''}${ok ? '${mb(h.byte)} tersimpan' : h.n > 0 && r.$1 > 1 ? '${h.n * 100 ~/ h.total}% tersimpan' : 'sekitar ${mb(qr.mb * 1e6 * h.total / totalAyat)}'}', style: redup),
                  trailing: jalan
                      ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.6))
                      : ok
                          ? IconButton(
                              tooltip: 'Hapus suara $judul',
                              icon: const Icon(Icons.delete_outline),
                              onPressed: () async {
                                if (await tanya(context, 'Hapus suara $judul?', '${mb(h.byte)} dihapus dari HP ini.', 'Hapus')) await SuaraHp.hapus(q, r.$1, r.$2);
                              },
                            )
                          : IconButton(tooltip: 'Simpan suara $judul', onPressed: u.jalan || !SuaraHp.siap(q) ? null : () => _simpan(r), icon: const Icon(Icons.download_outlined, color: WarnaQuran.tombol)),
                );
              },
            );
          },
        ),
      );
}
