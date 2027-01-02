// Lokasi jadwal sholat diperbarui saat aplikasi ditutup, kira-kira tiap 3 jam, hanya bila orangnya menyalakannya (lib/layar_atur_sholat.dart).
// Hitungannya tetap di lib/lokasi_sholat.dart: lewat mesin Flutter yang masih hidup, atau mesin kecil tanpa layar (lokasiLatar di lib/main.dart).
package com.muawanahqu.muawanahqu

import android.Manifest
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import io.flutter.FlutterInjector
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.embedding.engine.dart.DartExecutor
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel

object LokasiLatar {
    private const val KERJA = 77
    private const val JEDA = 3 * 60 * 60000L
    var utama: MethodChannel? = null // hanya disentuh di benang utama

    fun boleh(c: Context) = Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun atur(c: Context, nyala: Boolean) {
        val js = c.getSystemService(JobScheduler::class.java)
        if (!nyala) return js.cancel(KERJA)
        if (js.allPendingJobs.any { it.id == KERJA }) return // dipasang ulang akan mengulang hitungan jedanya
        js.schedule(JobInfo.Builder(KERJA, ComponentName(c, LokasiLatarKerja::class.java)).setPeriodic(JEDA).setPersisted(true).build())
    }

    /** Permintaan yang juga dipakai mesin tanpa layar. */
    fun jawab(c: Context, p: MethodCall, h: MethodChannel.Result) = when (p.method) {
        "atur" -> { Adzan.atur(c, p.argument<String>("jadwal") ?: "", p.argument<String>("tempat") ?: ""); h.success(null) }
        "keadaan" -> h.success(mapOf("notif" to Adzan.bolehNotif(c), "tepat" to Adzan.bolehTepat(c), "suara" to Adzan.bolehBunyi(c), "berbunyi" to AdzanService.berbunyi, "hemat" to Adzan.hemat(c), "latar" to boleh(c)))
        else -> h.notImplemented()
    }
}

class LokasiLatarKerja : JobService() {
    private var mesin: FlutterEngine? = null

    override fun onStartJob(k: JobParameters): Boolean {
        if (!LokasiLatar.boleh(this)) return false
        val u = LokasiLatar.utama
        if (u != null) {
            u.invokeMethod("segarkanLokasi", null, object : MethodChannel.Result {
                override fun success(x: Any?) = jobFinished(k, false)
                override fun error(a: String, b: String?, c: Any?) = jobFinished(k, false)
                override fun notImplemented() = jobFinished(k, false)
            })
            return true
        }
        val c = applicationContext
        val muat = FlutterInjector.instance().flutterLoader()
        muat.startInitialization(c)
        muat.ensureInitializationComplete(c, null)
        val m = FlutterEngine(c)
        mesin = m
        MethodChannel(m.dartExecutor.binaryMessenger, "muawanahqu/adzan").setMethodCallHandler { p, h ->
            if (p.method == "latarSelesai") {
                h.success(null)
                Handler(Looper.getMainLooper()).post { tutup(); jobFinished(k, false) } // sesudah jawabannya terkirim, baru mesinnya ditutup
            } else LokasiLatar.jawab(c, p, h)
        }
        m.dartExecutor.executeDartEntrypoint(DartExecutor.DartEntrypoint(muat.findAppBundlePath(), "lokasiLatar"))
        return true
    }

    override fun onStopJob(k: JobParameters): Boolean {
        tutup()
        return false
    }

    private fun tutup() {
        mesin?.destroy()
        mesin = null
    }
}
