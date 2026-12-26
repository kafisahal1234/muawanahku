package com.muawanahqu.asli

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LogikaTest {
    @Test fun sidikSamaDenganWeb() =
        assertEquals("a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3", sidik("123"))

    @Test fun sandiWaliDinormalkan() {
        assertEquals("fulan010112", normSandi("Fulan 01012012"))
        assertEquals("fulan010112", normSandi("fulan010112"))
    }

    @Test fun jenisIsian() {
        assertEquals(Jenis.NIS, jenisMasuk("2600001", "x"))
        assertEquals(Jenis.KODE, jenisMasuk("fulan010112384", ""))
        assertEquals(Jenis.STAF, jenisMasuk("ridho", "ridho-uji"))
    }

    @Test fun menuMengikutiPeran() {
        val guru = menuStaf(listOf("guru_mapel"), true).map { it.label }
        assertTrue("Rapor" in guru)
        assertFalse("Data Master" in guru)
        assertFalse("Infaq" in guru)
        assertFalse("Kesantrian" in guru)
        assertTrue("Data Master" in menuStaf(listOf("admin"), false).map { it.label })
    }

    @Test fun semuaMenuPunyaIkon() {
        val semua = menuStaf(listOf("admin", "yayasan", "musyrif", "petugas_kesehatan", "guru_tahfidz", "wadir_kesantrian"), true) +
            menuStaf(listOf("yayasan"), false) + menuWali()
        semua.forEach { assertTrue(it.ikon, it.ikon in IKON) }
    }
}
