package com.muawanahqu.asli

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        Data.mulai(this)
        setContent { Tema { Aplikasi() } }
    }
}

@androidx.compose.runtime.Composable
private fun Aplikasi() {
    var memuat by remember { mutableStateOf(true) }
    var pengguna by remember { mutableStateOf<Pengguna?>(null) }
    var menuDibuka by remember { mutableStateOf<Menu?>(null) }
    var galat by remember { mutableStateOf("") }
    var sibuk by remember { mutableStateOf(false) }
    val lingkup = rememberCoroutineScope()
    val konteks = LocalContext.current

    LaunchedEffect(Unit) {
        try {
            pengguna = Data.lanjutkan()
        } catch (e: Exception) {
            galat = "Belum tersambung ke database pondok. Periksa internet lalu masuk lagi."
        }
        memuat = false
    }

    val p = pengguna
    val menu = menuDibuka
    when {
        memuat -> Box(Modifier.fillMaxSize().background(Hijau), Alignment.Center) { CircularProgressIndicator(color = Emas) }
        p == null -> LayarMasuk(sibuk, galat) { username, sandi ->
            sibuk = true
            galat = ""
            lingkup.launch {
                try {
                    pengguna = Data.masuk(username, sandi)
                } catch (e: GagalMasuk) {
                    galat = e.message.orEmpty()
                } catch (e: Exception) {
                    galat = "Gagal masuk. Coba lagi."
                }
                sibuk = false
            }
        }
        menu != null -> {
            BackHandler { menuDibuka = null }
            LayarBelumDipindah(menu, kembali = { menuDibuka = null }) {
                konteks.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://login.muawanahqu.com/")))
            }
        }
        else -> LayarUtama(p, bukaMenu = { menuDibuka = it }) {
            lingkup.launch {
                Data.keluar()
                pengguna = null
            }
        }
    }
}
