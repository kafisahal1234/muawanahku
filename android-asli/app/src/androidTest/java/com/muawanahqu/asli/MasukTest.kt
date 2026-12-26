package com.muawanahqu.asli

import android.graphics.Bitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Masuk sungguhan ke emulator Firebase yang memakai firestore.rules pondok dan data fiktif (test/contoh/seed.json). */
@OptIn(ExperimentalTestApi::class)
class MasukTest {
    @get:Rule val layar = createEmptyComposeRule()

    @Before fun arahkanKeEmulator() {
        Data.emulator = "10.0.2.2"
    }

    private fun gambar(nama: String) {
        layar.waitForIdle()
        Thread.sleep(800)
        val i = InstrumentationRegistry.getInstrumentation()
        File(i.targetContext.filesDir, "$nama.png").outputStream().use {
            i.uiAutomation.takeScreenshot().compress(Bitmap.CompressFormat.PNG, 100, it)
        }
    }

    private fun isi(username: String, sandi: String) {
        layar.waitUntilAtLeastOneExists(hasTestTag("username"), 30_000)
        layar.onNodeWithTag("username").performTextReplacement(username)
        layar.onNodeWithTag("sandi").performTextReplacement(sandi)
        layar.onNodeWithTag("masuk").performScrollTo().performClick()
    }

    private fun keluar() {
        layar.onNodeWithText("Akun").performClick()
        layar.onNodeWithTag("keluar").performClick()
        layar.waitUntilAtLeastOneExists(hasTestTag("username"), 30_000)
    }

    @Test fun stafDanWaliBisaMasukSandiSalahDitolak() {
        ActivityScenario.launch(MainActivity::class.java).use {
            layar.waitUntilAtLeastOneExists(hasTestTag("username"), 30_000)
            gambar("1-masuk")

            isi("ridho", "salah")
            layar.waitUntilAtLeastOneExists(hasText("Username atau kata sandi salah."), 30_000)

            isi("yudistira", "yudistira-uji")
            layar.waitUntilAtLeastOneExists(hasTestTag("nama"), 30_000)
            layar.onNodeWithText("Kesantrian").assertExists()
            gambar("2-beranda-staf")
            keluar()

            isi("2600001", "ibrahim040911")
            layar.waitUntilAtLeastOneExists(hasTestTag("nama"), 30_000)
            layar.onNodeWithText("Izin").assertExists()
            gambar("3-beranda-wali")
            keluar()
        }
    }
}
