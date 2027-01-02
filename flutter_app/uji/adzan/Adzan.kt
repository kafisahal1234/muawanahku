// Pengingat 15 menit sebelum sholat dan suara adzan aplikasi HP: alarm, notifikasi, dan pemutarnya (lib/adzan.dart). Disalin ke folder android oleh uji/siapkan.sh.
// Jadwalnya dihitung lib/waktu.dart dan dikirim untuk 60 hari, jadi tidak ada hitungan kedua di sini. Hanya satu alarm terpasang (waktu berikutnya).
package com.muawanahqu.muawanahqu

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import java.io.File
import java.io.IOException

object Adzan {
    private val NAMA = arrayOf("Subuh", "Zuhur", "Ashar", "Maghrib", "Isya", "Imsak", "Terbit", "Dhuha") // urutannya sama dengan Adzan.nomor di lib/adzan.dart; tiga terakhir tidak pernah memakai adzan
    const val ID = 501
    private const val BUNYI = "adzan"
    private const val WAKTU = "waktu"
    private const val JELANG = "jelang"
    private const val MENIT = 60000L
    private const val AWAL = 15 * MENIT // sama dengan Adzan.jelang di lib/adzan.dart
    private const val TERLAMBAT = 10 * 60000L // HP mati atau hemat daya: yang lewat lebih dari 10 menit tidak dibunyikan lagi

    private fun simpanan(c: Context) = c.getSharedPreferences("adzan", Context.MODE_PRIVATE)
    private fun notif(c: Context) = c.getSystemService(NotificationManager::class.java)
    private fun suara(c: Context) = c.getSystemService(AudioManager::class.java)

    /** jadwal: "milidetik:ke:jenis:jam" dipisah koma (jenis 1 = adzan berbunyi, 0 = pemberitahuan biasa, 2 = pengingat 15 menit sebelumnya); kosong = mati. */
    fun atur(c: Context, jadwal: String, tempat: String) {
        simpanan(c).edit().putString("jadwal", jadwal).putString("tempat", tempat).apply()
        pasang(c, System.currentTimeMillis())
    }

    private class Butir(val waktu: Long, val ke: Int, val jenis: Int, val jam: String)

    private fun daftar(c: Context) = (simpanan(c).getString("jadwal", "") ?: "").split(",").mapNotNull { x ->
        val b = x.split(":")
        val w = b.getOrNull(0)?.toLongOrNull()
        val k = b.getOrNull(1)?.toIntOrNull()
        if (w == null || k == null || k !in NAMA.indices) null else Butir(w, k, b.getOrNull(2)?.toIntOrNull() ?: 0, b.getOrNull(3) ?: "")
    }

    /** Rekaman pilihan Admin yang sudah diunduh lib/adzan.dart; null = belum ada, jadi cukup pemberitahuan. */
    fun rekaman(c: Context, ke: Int): File? = File(c.filesDir, if (ke == 0) "adzan/subuh" else "adzan/biasa").takeIf { it.length() > 0 }

    fun bolehTepat(c: Context) = Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    /** HP menahan aplikasi ini demi hemat baterai: alarmnya bisa terlambat. */
    fun hemat(c: Context) = Build.VERSION.SDK_INT >= 23 && !c.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(c.packageName)
    fun bolehNotif(c: Context) = notif(c).areNotificationsEnabled()

    /** Mode senyap, getar, dan Jangan Ganggu dihormati; saat menelepon juga tidak berbunyi. */
    fun bolehBunyi(c: Context): Boolean {
        val f = notif(c).currentInterruptionFilter
        return suara(c).ringerMode == AudioManager.RINGER_MODE_NORMAL && suara(c).mode == AudioManager.MODE_NORMAL &&
            (f == NotificationManager.INTERRUPTION_FILTER_ALL || f == NotificationManager.INTERRUPTION_FILTER_UNKNOWN)
    }

    fun pasang(c: Context, sesudah: Long) {
        val am = c.getSystemService(AlarmManager::class.java)
        val b = daftar(c).filter { it.waktu > sesudah }.minByOrNull { it.waktu }
        val i = Intent(c, AdzanReceiver::class.java)
        if (b != null) i.putExtra("waktu", b.waktu).putExtra("ke", b.ke).putExtra("adzan", b.jenis == 1).putExtra("jelang", b.jenis == 2).putExtra("jam", b.jam)
        val p = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        when {
            b == null -> am.cancel(p)
            bolehTepat(c) -> am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.waktu, p)
            else -> am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b.waktu, p) // tanpa izin alarm: bisa mundur beberapa menit
        }
    }

    fun tiba(c: Context, waktu: Long, ke: Int, adzan: Boolean) {
        val kini = System.currentTimeMillis()
        if (ke in NAMA.indices && kini - waktu < TERLAMBAT) {
            if (!adzan || rekaman(c, ke) == null || !bolehNotif(c) || !bolehBunyi(c) || !mulai(c, ke)) notif(c).notify(ID, isi(c, ke, false))
        }
        pasang(c, maxOf(kini, waktu))
    }

    /** Pengingat sebelum masuk waktu. Alarm yang mundur menulis sisa menit yang sebenarnya; yang waktunya sudah tiba tidak ditampilkan. */
    fun menjelang(c: Context, waktu: Long, ke: Int, jam: String) {
        val kini = System.currentTimeMillis()
        val sisa = waktu + AWAL - kini
        if (ke in NAMA.indices && sisa >= MENIT) notif(c).notify(ID, isiJelang(c, ke, jam, sisa))
        pasang(c, maxOf(kini, waktu))
    }

    private fun isiJelang(c: Context, ke: Int, jam: String, sisa: Long): Notification {
        saluran(c)
        @Suppress("DEPRECATION")
        val n = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, JELANG) else Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL)
        val tempat = simpanan(c).getString("tempat", "") ?: ""
        n.setSmallIcon(R.drawable.ic_notif).setColor(c.getColor(R.color.notif)).setContentTitle("${(sisa + MENIT / 2) / MENIT} menit lagi masuk waktu ${NAMA[ke]}")
            .setContentText(listOf("${NAMA[ke]} $jam".trim(), tempat).filter { it.isNotEmpty() }.joinToString(" · "))
            .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setAutoCancel(true).setContentIntent(buka(c))
        if (Build.VERSION.SDK_INT >= 26) n.setTimeoutAfter(sisa)
        return n.build()
    }

    private fun buka(c: Context) = c.packageManager.getLaunchIntentForPackage(c.packageName)?.let { PendingIntent.getActivity(c, 2, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }

    /** false = sistem tidak mengizinkan bunyi dari belakang layar (alarm tidak tepat), jadi cukup notifikasinya. */
    fun mulai(c: Context, ke: Int): Boolean {
        val i = Intent(c, AdzanService::class.java).putExtra("ke", ke)
        return try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i)
            true
        } catch (e: IllegalStateException) {
            false
        }
    }

    fun henti(c: Context) {
        c.stopService(Intent(c, AdzanService::class.java))
        notif(c).cancel(ID)
    }

    private fun saluran(c: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        notif(c).createNotificationChannel(NotificationChannel(BUNYI, "Adzan", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Suara adzan saat masuk waktu sholat"
            setSound(null, null) // suaranya diputar AdzanService supaya bisa dihentikan
        })
        notif(c).createNotificationChannel(NotificationChannel(WAKTU, "Waktu sholat", NotificationManager.IMPORTANCE_DEFAULT).apply { description = "Pemberitahuan masuk waktu sholat tanpa adzan" })
        notif(c).createNotificationChannel(NotificationChannel(JELANG, "Menjelang waktu sholat", NotificationManager.IMPORTANCE_HIGH).apply { description = "Pengingat 15 menit sebelum masuk waktu sholat" })
    }

    /** Notifikasi masuk waktu. [berbunyi] = adzan sedang diputar, jadi ada tombol Hentikan. */
    fun isi(c: Context, ke: Int, berbunyi: Boolean, diam: Boolean = false): Notification {
        saluran(c)
        @Suppress("DEPRECATION")
        val n = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, if (berbunyi || diam) BUNYI else WAKTU) else Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH)
        n.setSmallIcon(R.drawable.ic_notif).setColor(c.getColor(R.color.notif)).setContentTitle("Waktu ${NAMA[ke]} telah tiba").setContentText(simpanan(c).getString("tempat", ""))
            .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setOnlyAlertOnce(diam).setAutoCancel(!berbunyi).setContentIntent(buka(c))
        if (Build.VERSION.SDK_INT >= 26) n.setTimeoutAfter(30 * 60000L)
        if (berbunyi) {
            val h = PendingIntent.getBroadcast(c, 3, Intent(c, AdzanReceiver::class.java).setAction("henti"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            @Suppress("DEPRECATION")
            n.addAction(Notification.Action.Builder(0, "Hentikan adzan", h).build()).setDeleteIntent(h).setOngoing(true)
            if (Build.VERSION.SDK_INT >= 31) n.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
        }
        return n.build()
    }

    fun beritahuDiam(c: Context, ke: Int) = notif(c).notify(ID, isi(c, ke, false, true))
}

class AdzanReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == "henti") return Adzan.henti(c)
        if (i.getBooleanExtra("jelang", false)) return Adzan.menjelang(c, i.getLongExtra("waktu", 0), i.getIntExtra("ke", -1), i.getStringExtra("jam") ?: "")
        Adzan.tiba(c, i.getLongExtra("waktu", 0), i.getIntExtra("ke", -1), i.getBooleanExtra("adzan", false))
    }
}

/** HP dinyalakan ulang, jam diubah, aplikasi diperbarui, atau izin alarm berubah: alarmnya hilang, jadi dipasang lagi. */
class AdzanPasangUlang : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = Adzan.pasang(c, System.currentTimeMillis())
}

/** Memutar adzan sampai selesai atau dihentikan. Berhenti sendiri bila ada telepon, suara lain, atau HP disenyapkan. */
class AdzanService : Service() {
    companion object {
        @Volatile var berbunyi = false
    }

    private var pemutar: MediaPlayer? = null
    private var fokus: AudioFocusRequest? = null
    private val senyap = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            if (!isInitialStickyBroadcast && !Adzan.bolehBunyi(c)) stopSelf()
        }
    }

    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        registerReceiver(senyap, IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION))
    }

    override fun onStartCommand(i: Intent?, flags: Int, startId: Int): Int {
        val ke = i?.getIntExtra("ke", 1) ?: 1
        val n = Adzan.isi(this, ke, true)
        if (Build.VERSION.SDK_INT >= 29) startForeground(Adzan.ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(Adzan.ID, n)
        putar(ke)
        return START_NOT_STICKY
    }

    private fun putar(ke: Int) {
        lepas()
        val am = getSystemService(AudioManager::class.java)
        val a = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build() // keras lembutnya mengikuti nada dering
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                fokus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(a)
                    .setOnAudioFocusChangeListener { if (it == AudioManager.AUDIOFOCUS_LOSS || it == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) stopSelf() }.build().also { am.requestAudioFocus(it) }
            }
            val f = Adzan.rekaman(this, ke) ?: return gagal(ke)
            pemutar = MediaPlayer().apply {
                setAudioAttributes(a)
                setDataSource(f.path)
                prepare()
                setWakeMode(this@AdzanService, PowerManager.PARTIAL_WAKE_LOCK)
                setOnErrorListener { _, _, _ -> gagal(ke); true }
                setOnCompletionListener {
                    berhentiDepan()
                    Adzan.beritahuDiam(this@AdzanService, ke) // tulisan "telah tiba" tetap terbaca sesudah adzan selesai
                    stopSelf()
                }
                start()
            }
            berbunyi = true
        } catch (e: RuntimeException) {
            gagal(ke)
        } catch (e: IOException) {
            gagal(ke)
        }
    }

    /** Rekamannya rusak atau hilang: waktu sholatnya tetap diberitahukan. */
    private fun gagal(ke: Int) {
        berhentiDepan()
        Adzan.beritahuDiam(this, ke)
        stopSelf()
    }

    private fun lepas() {
        berbunyi = false
        pemutar?.release()
        pemutar = null
        if (Build.VERSION.SDK_INT >= 26) fokus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
        fokus = null
    }

    private fun berhentiDepan() {
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else @Suppress("DEPRECATION") stopForeground(true)
    }

    override fun onDestroy() {
        lepas()
        unregisterReceiver(senyap)
        super.onDestroy()
    }
}
