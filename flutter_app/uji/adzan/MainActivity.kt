// Layar utama aplikasi Android: sama dengan bawaan audio_service (murottal), ditambah pintu ke suara adzan (Adzan.kt, lib/adzan.dart) dan pemotong video.
package com.muawanahqu.muawanahqu

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.ryanheise.audioservice.AudioServiceFragmentActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : AudioServiceFragmentActivity() {
    private var video: PotongVideo? = null

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        video?.tutup(); video = null
        super.cleanUpFlutterEngine(flutterEngine)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val c = applicationContext
        video = PotongVideo(c, flutterEngine.dartExecutor.binaryMessenger) // potong video story (uji/video)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "muawanahqu/adzan").setMethodCallHandler { p, h ->
            when (p.method) {
                "atur" -> { Adzan.atur(c, p.argument<String>("jadwal") ?: "", p.argument<String>("tempat") ?: ""); h.success(null) }
                "keadaan" -> h.success(mapOf("notif" to Adzan.bolehNotif(c), "tepat" to Adzan.bolehTepat(c), "suara" to Adzan.bolehBunyi(c), "berbunyi" to AdzanService.berbunyi))
                "coba" -> h.success(Adzan.rekaman(c, p.argument<Int>("ke") ?: 1) != null && Adzan.bolehNotif(c) && Adzan.bolehBunyi(c) && Adzan.mulai(c, p.argument<Int>("ke") ?: 1))
                "henti" -> { Adzan.henti(c); h.success(null) }
                "izinNotif" -> {
                    // ditolak dua kali: Android tidak menampilkan pertanyaan lagi, jadi dibuka pengaturannya
                    if (Build.VERSION.SDK_INT >= 33 && p.argument<Boolean>("tanya") != false) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 71)
                    else buka(if (Build.VERSION.SDK_INT >= 26) Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName) else rincian())
                    h.success(null)
                }
                "izinTepat" -> { if (Build.VERSION.SDK_INT >= 31) buka(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))); h.success(null) }
                else -> h.notImplemented()
            }
        }
    }

    private fun rincian() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
    private fun buka(i: Intent) = try { startActivity(i) } catch (e: RuntimeException) { startActivity(rincian()) }
}
