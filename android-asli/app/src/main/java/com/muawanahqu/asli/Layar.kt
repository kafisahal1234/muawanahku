package com.muawanahqu.asli

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

val Hijau = Color(0xFF0B5D3B)
val Emas = Color(0xFFE2A93B)
private val Latar = Color(0xFFF3F6F4)
private val Tinta = Color(0xFF16261D)
private val Redup = Color(0xFF5E7266)

@Composable
fun Tema(isi: @Composable () -> Unit) = MaterialTheme(
    colorScheme = lightColorScheme(primary = Hijau, secondary = Emas, background = Latar, surface = Color.White, onSurface = Tinta),
    content = isi,
)

@Composable
private fun Logo(ukuran: Int) = Box(
    Modifier.size(ukuran.dp).clip(RoundedCornerShape(14.dp)).background(Color.White),
    Alignment.Center,
) { Image(painterResource(R.mipmap.ic_depan), "Logo MuawanahQu", Modifier.requiredSize((ukuran * 1.4f).dp)) }

/** Kepala hijau bersudut bulat, sama seperti beranda web. */
@Composable
private fun Kepala(isi: @Composable ColumnScope.() -> Unit) = Column(
    Modifier.fillMaxWidth()
        .clip(RoundedCornerShape(bottomStart = 28.dp, bottomEnd = 28.dp))
        .background(Hijau)
        .statusBarsPadding()
        .padding(20.dp),
    content = isi,
)

@Composable
private fun Kartu(isi: @Composable ColumnScope.() -> Unit) = Surface(
    Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), color = Color.White, shadowElevation = 2.dp,
) { Column(Modifier.padding(16.dp), content = isi) }

@Composable
fun LayarMasuk(sibuk: Boolean, galat: String, masuk: (String, String) -> Unit) {
    var username by rememberSaveable { mutableStateOf("") }
    var sandi by remember { mutableStateOf("") }
    var lihat by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize().background(Latar).verticalScroll(rememberScrollState()).imePadding()) {
        Kepala {
            Column(Modifier.fillMaxWidth().padding(vertical = 28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Logo(88)
                Spacer(Modifier.height(14.dp))
                Text("MuawanahQu", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("Kampung Qur'an Al Muawanah", color = Color(0xFFCFE6D9), fontSize = 14.sp)
            }
        }
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(
                username, { username = it }, Modifier.fillMaxWidth().testTag("username"),
                label = { Text("Username") }, singleLine = true, shape = RoundedCornerShape(14.dp),
                keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Next),
            )
            OutlinedTextField(
                sandi, { sandi = it }, Modifier.fillMaxWidth().testTag("sandi"),
                label = { Text("Kata sandi") }, singleLine = true, shape = RoundedCornerShape(14.dp),
                visualTransformation = if (lihat) VisualTransformation.None else PasswordVisualTransformation(),
                trailingIcon = { TextButton({ lihat = !lihat }) { Text(if (lihat) "Tutup" else "Lihat") } },
                keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { if (!sibuk) masuk(username, sandi) }),
            )
            if (galat.isNotEmpty()) Text(galat, color = Color(0xFFB3261E), fontSize = 14.sp)
            Button(
                { masuk(username, sandi) }, Modifier.fillMaxWidth().height(52.dp).testTag("masuk"),
                enabled = !sibuk, shape = RoundedCornerShape(16.dp),
            ) { Text(if (sibuk) "Memeriksa…" else "Masuk", fontSize = 16.sp) }
            Text("Versi coba. Akun dan datanya sama dengan yang di web.", color = Redup, fontSize = 12.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
    }
}

private fun tanggalWib(): String = SimpleDateFormat("EEEE, d MMMM yyyy", Locale("id", "ID"))
    .apply { timeZone = TimeZone.getTimeZone("Asia/Jakarta") }.format(Date()).replace("Minggu", "Ahad")

@Composable
fun LayarUtama(p: Pengguna, bukaMenu: (Menu) -> Unit, keluar: () -> Unit) {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var semua by rememberSaveable { mutableStateOf(false) }
    Scaffold(
        containerColor = Latar,
        contentWindowInsets = WindowInsets(0),
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                val warna = NavigationBarItemDefaults.colors(indicatorColor = Color(0xFFE5F5EC), selectedTextColor = Hijau, unselectedTextColor = Redup)
                NavigationBarItem(tab == 0, { tab = 0 }, { IkonMenu("home", "emerald", Modifier.size(24.dp)) }, label = { Text("Beranda") }, colors = warna)
                NavigationBarItem(tab == 1, { tab = 1 }, { IkonMenu("users", "emerald", Modifier.size(24.dp)) }, label = { Text("Akun") }, colors = warna)
            }
        },
    ) { ruang ->
        Column(Modifier.fillMaxSize().padding(ruang).verticalScroll(rememberScrollState())) {
            Kepala {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Logo(48)
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text("Assalamu'alaikum", color = Color(0xFFCFE6D9), fontSize = 13.sp)
                        Text(p.nama, color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold, modifier = Modifier.testTag("nama"))
                    }
                }
                Spacer(Modifier.height(16.dp))
                Kartu {
                    Text(tanggalWib(), fontWeight = FontWeight.Bold, color = Tinta)
                    Text(p.keterangan, color = Redup, fontSize = 13.sp)
                }
            }
            Column(Modifier.padding(16.dp)) {
                if (tab == 0) {
                    // Sama dengan web: 2 baris (7 menu + Lainnya).
                    val ringkas = p.menu.size > 8 && !semua
                    val tampil = if (ringkas) p.menu.take(7) + Menu("Lainnya", "lainnya", "emerald") else p.menu
                    Kartu {
                        Text("Menu", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Tinta)
                        tampil.chunked(4).forEach { baris ->
                            Row(Modifier.fillMaxWidth().padding(top = 14.dp)) {
                                baris.forEach { m ->
                                    Ubin(m, Modifier.weight(1f)) { if (m.label == "Lainnya") semua = true else bukaMenu(m) }
                                }
                                repeat(4 - baris.size) { Spacer(Modifier.weight(1f)) }
                            }
                        }
                    }
                } else {
                    Kartu {
                        Text(p.nama, fontWeight = FontWeight.Bold, fontSize = 18.sp, color = Tinta)
                        Text(p.keterangan, color = Redup)
                        Spacer(Modifier.height(16.dp))
                        OutlinedButton(keluar, Modifier.fillMaxWidth().testTag("keluar")) { Text("Keluar") }
                    }
                }
            }
        }
    }
}

@Composable
private fun Ubin(m: Menu, modifier: Modifier, ketuk: () -> Unit) = Column(
    modifier.clip(RoundedCornerShape(16.dp)).clickable(onClick = ketuk).padding(horizontal = 2.dp, vertical = 4.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
) {
    Box(Modifier.size(58.dp).clip(RoundedCornerShape(18.dp)).background(warnaMenu(m.warna)[2]), Alignment.Center) {
        IkonMenu(m.ikon, m.warna, Modifier.size(34.dp))
    }
    Spacer(Modifier.height(6.dp))
    Text(m.label, fontSize = 12.sp, lineHeight = 15.sp, textAlign = TextAlign.Center, color = Tinta, maxLines = 2)
}

@Composable
fun LayarBelumDipindah(m: Menu, kembali: () -> Unit, bukaWeb: () -> Unit) {
    Column(Modifier.fillMaxSize().background(Latar)) {
        Kepala {
            TextButton(kembali) { Text("‹ Kembali", color = Color.White) }
            Text(m.label, color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        }
        Column(Modifier.padding(16.dp)) {
            Kartu {
                Text("Menu ini belum dipindahkan ke aplikasi ini. Untuk sekarang pakai versi web.", color = Tinta)
                Spacer(Modifier.height(16.dp))
                Button(bukaWeb, Modifier.fillMaxWidth()) { Text("Buka MuawanahQu web") }
            }
        }
    }
}
