package com.muawanahqu.asli

// Daftar menu per peran, mengikuti tilesFor() dan PINTAS_WALI di src/s_home.js.
// Menu hanya penunjuk: hak baca data tetap diputuskan firestore.rules.

val NAMA_PERAN = mapOf(
    "yayasan" to "Yayasan", "mudir" to "Mudir", "wadir_tahfidz" to "Wadir Tahfidz", "wadir_kurikulum" to "Wadir Kurikulum",
    "wadir_kesantrian" to "Wadir Kesantrian", "guru_tahfidz" to "Guru Tahfidz", "musyrif" to "Wali Asrama",
    "guru_mapel" to "Guru Mapel", "admin" to "Admin", "petugas_kesehatan" to "Petugas Kesehatan",
)

data class Menu(val label: String, val ikon: String, val warna: String)

private val IBADAH = listOf("Al-Qur'an", "Terjemah & Tafsir", "Dzikir & Doa", "Jadwal Sholat", "Tajwid & Iqra", "Fiqih & Kitab", "Artikel Islami", "Video Islami", "Games Islami")
private val PONDOK = listOf("Tim", "Data Alumni", "Info Pondok")

/** Admin memegang semua kewenangan pimpinan di layar (sama dengan penuhkan() di common.js). */
fun peranLayar(peran: List<String>): List<String> =
    if ("admin" in peran) (peran + listOf("mudir", "wadir_tahfidz", "wadir_kurikulum")).distinct() else peran

fun menuStaf(peranAsli: List<String>, mengajar: Boolean): List<Menu> {
    val r = peranLayar(peranAsli)
    val t = LinkedHashMap<String, Menu>()
    fun add(ikon: String, label: String, warna: String) { t.getOrPut(label) { Menu(label, ikon, warna) } }
    add("quranI", "Al-Qur'an", "teal")
    add("tafsirI", "Terjemah & Tafsir", "teal")
    add("doaI", "Dzikir & Doa", "teal")
    add("jamI", "Jadwal Sholat", "teal")
    add("tajwidI", "Tajwid & Iqra", "teal")
    add("fiqihI", "Fiqih & Kitab", "teal")
    if ("yayasan" in r && "mudir" !in r) {
        add("bookopen", "Tahfidz", "emerald"); add("calendar", "Kurikulum", "orange")
        add("shield", "Kesantrian", "coral"); add("users", "Ustadz & Guru", "blue")
    }
    if ("mudir" in r) {
        add("users", "Pantauan Santri", "coral")
        add("bookopen", "Tahfidz", "emerald"); add("calendar", "Kurikulum", "orange")
        add("shield", "Kesantrian", "coral"); add("award", "Rapor", "gold")
    }
    if ("wadir_tahfidz" in r) {
        add("award", "Ujian Iqro'", "gold"); add("sliders", "Pengelolaan Tahfidz", "emerald"); add("award", "Rapor", "gold")
    }
    if ("wadir_kurikulum" in r) add("calendar", "Kurikulum", "orange")
    if ("wadir_kesantrian" in r) add("shield", "Kesantrian", "coral")
    if ("petugas_kesehatan" in r) add("sehat", "Cek Kesehatan", "emerald")
    if ("admin" in r) add("grid", "Data Master", "slate")
    if ("guru_tahfidz" in r) add("bookopen", if ("mudir" in r || "wadir_tahfidz" in r) "Halaqah Saya" else "Tahfidz", "emerald")
    if ("musyrif" in r) { add("home", "Asrama Saya", "coral"); add("award", "Rapor", "gold") }
    if ("admin" in r || "yayasan" in r) add("cal2", "Kalender", "pink")
    val hanyaPetugas = r.isNotEmpty() && r.all { it == "petugas_kesehatan" }
    if (r.any { it != "admin" } && !hanyaPetugas) add("grafik", "Laporan", "indigo")
    if (!hanyaPetugas) add("target", "Kinerja", "indigo")
    add("users", "Tim", "teal")
    add("award", "Data Alumni", "indigo")
    add("bookopen", "Info Pondok", "slate")
    add("artikelI", "Artikel Islami", "teal")
    add("videoI", "Video Islami", "teal")
    add("bintang", "Games Islami", "gold")
    // Keputusan pemilik: infaq tidak ada di aplikasi toko. Admin tetap perlu layar data infaq.
    if ("admin" in r) add("hati", "Infaq", "coral")
    if ("guru_mapel" in r && mengajar) add("award", "Rapor", "gold")
    return t.values.sortedBy { if (it.label == "Infaq") 0.5 else if (it.label in IBADAH) 1.0 else if (it.label in PONDOK) 2.0 else 0.0 }
}

fun menuWali(): List<Menu> = listOf(
    Menu("Al-Qur'an", "quranI", "teal"), Menu("Izin", "pintu", "orange"), Menu("Games Islami", "bintang", "gold"),
    Menu("Dzikir & Doa", "doaI", "teal"), Menu("Tajwid & Iqra", "tajwidI", "teal"), Menu("Fiqih & Kitab", "fiqihI", "teal"),
    Menu("Jadwal Sholat", "jamI", "teal"), Menu("Tafsir", "tafsirI", "teal"), Menu("Artikel", "artikelI", "teal"), Menu("Video", "videoI", "teal"),
)
