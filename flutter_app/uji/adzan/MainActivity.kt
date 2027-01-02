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
        val s = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "muawanahqu/adzan")
        LokasiLatar.utama = s // selama mesin utamanya hidup, lokasi di latar belakang diperbarui lewat mesin ini
        flutterEngine.addEngineLifecycleListener(object : FlutterEngine.EngineLifecycleListener {
            override fun onPreEngineRestart() {}
            override fun onEngineWillDestroy() { if (LokasiLatar.utama === s) LokasiLatar.utama = null }
        })
        s.setMethodCallHandler { p, h ->
            when (p.method) {
                "atur", "keadaan" -> LokasiLatar.jawab(c, p, h)
                "latar" -> { LokasiLatar.atur(c, p.argument<Boolean>("nyala") == true); h.success(null) }
                "izinBaterai" -> { if (Build.VERSION.SDK_INT >= 23) buka(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); h.success(null) }
                "izinLatar" -> {
                    if (Build.VERSION.SDK_INT >= 29 && p.argument<Boolean>("tanya") != false) requestPermissions(arrayOf(Manifest.permission.ACCESS_BACKGROUND_LOCATION), 72) else buka(rincian())
                    h.success(null)
                }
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
