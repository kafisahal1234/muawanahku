package com.muawanahqu.asli

import java.security.MessageDigest

// Aturan masuk yang harus persis sama dengan aplikasi web (src/logic.js).

fun sidik(teks: String): String =
    MessageDigest.getInstance("SHA-256").digest(teks.toByteArray()).joinToString("") { "%02x".format(it) }

fun nisBersih(n: String) = n.filter { it in '0'..'9' }

/** Sandi wali yang diketik: huruf kecil tanpa spasi/tanda; tahun 4 angka (DDMMYYYY) diterima sebagai DDMMYY. */
fun normSandi(p: String): String {
    val k = p.lowercase().filter { it in 'a'..'z' || it in '0'..'9' }
    val m = Regex("^(.*[a-z])(\\d{2})(\\d{2})(\\d{4})$").find(k) ?: return k
    val (nama, hari, bulan, tahun) = m.destructured
    return nama + hari + bulan + tahun.drop(2)
}

enum class Jenis { KOSONG, NIS, KODE, STAF }

fun jenisMasuk(username: String, sandi: String): Jenis {
    val x = username.trim()
    return when {
        x.isEmpty() -> Jenis.KOSONG
        x.all { it in '0'..'9' } -> Jenis.NIS
        sandi.isEmpty() && Regex("(?i)[a-z]\\d{6}").containsMatchIn(x) -> Jenis.KODE
        else -> Jenis.STAF
    }
}
