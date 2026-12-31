// Memotong dan mengecilkan video story di HP (lib/potong_video.dart). Hasilnya MP4 H.264 + AAC yang bisa diputar di web dan semua HP.
package com.muawanahqu.muawanahqu

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import androidx.media3.transformer.VideoEncoderSettings
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodChannel
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.Executors

@OptIn(UnstableApi::class)
class PotongVideo(private val c: Context, m: BinaryMessenger) {
    private val pintu = MethodChannel(m, "muawanahqu/video")
    private val utama = Handler(Looper.getMainLooper())
    private val belakang = Executors.newSingleThreadExecutor()
    private var kerja: Transformer? = null
    private var jawab: MethodChannel.Result? = null

    init {
        pintu.setMethodCallHandler { p, h ->
            when (p.method) {
                "bingkai" -> {
                    val f = p.argument<String>("berkas")!!; val ms = p.argument<Number>("ms")!!.toLong()
                    belakang.execute { val b = try { bingkai(f, ms) } catch (e: Exception) { null }; utama.post { h.success(b) } }
                }
                "potong" -> potong(p.argument<String>("berkas")!!, p.argument<Number>("mulai")!!.toLong(), p.argument<Number>("akhir")!!.toLong(), h)
                "batal" -> { kerja?.cancel(); selesai { it.error("batal", null, null) }; h.success(null) }
                else -> h.notImplemented()
            }
        }
    }

    /** Gambar kecil pada satu waktu, untuk deretan di bawah video. */
    private fun bingkai(berkas: String, ms: Long): ByteArray? {
        val r = MediaMetadataRetriever()
        try {
            r.setDataSource(berkas)
            val g = (if (Build.VERSION.SDK_INT >= 27) r.getScaledFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 160, 160)
                else r.getFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)?.let { val s = 160f / maxOf(it.width, it.height); Bitmap.createScaledBitmap(it, maxOf(1, (it.width * s).toInt()), maxOf(1, (it.height * s).toInt()), true) }) ?: return null
            return ByteArrayOutputStream().also { g.compress(Bitmap.CompressFormat.JPEG, 70, it) }.toByteArray()
        } finally {
            r.release()
        }
    }

    private fun sisiPendek(berkas: String): Int {
        val r = MediaMetadataRetriever()
        return try {
            r.setDataSource(berkas)
            val l = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 720
            val t = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 720
            minOf(l, t, 720).coerceAtLeast(2) / 2 * 2
        } catch (e: Exception) { 720 } finally { r.release() }
    }

    private fun selesai(isi: (MethodChannel.Result) -> Unit) { val h = jawab; jawab = null; kerja = null; h?.let(isi) }

    private fun potong(berkas: String, mulai: Long, akhir: Long, h: MethodChannel.Result) {
        if (jawab != null) { h.error("sibuk", null, null); return }
        jawab = h
        val folder = File(c.cacheDir, "potong").apply { deleteRecursively(); mkdirs() } // hasil lama tidak dipakai lagi
        val hasil = File(folder, "video-${System.currentTimeMillis()}.mp4")
        try {
            val isi = MediaItem.Builder().setUri(Uri.fromFile(File(berkas)))
                .setClippingConfiguration(MediaItem.ClippingConfiguration.Builder().setStartPositionMs(mulai).setEndPositionMs(akhir).build()).build()
            val potongan = EditedMediaItem.Builder(isi)
                .setEffects(Effects(emptyList(), listOf(Presentation.createForShortSide(sisiPendek(berkas)).copyWithUnsetSideRoundedTo(2)))).build()
            // video HDR dari HP baru dijadikan warna biasa supaya tidak pucat di web
            val susunan = Composition.Builder(EditedMediaItemSequence.Builder(potongan).build())
                .setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL).build()
            // laju ditentukan: 30 detik menjadi sekitar 15 MB, dan video selalu disusun ulang sehingga potongannya tepat
            val t = Transformer.Builder(c)
                .setVideoMimeType(MimeTypes.VIDEO_H264).setAudioMimeType(MimeTypes.AUDIO_AAC)
                .setEncoderFactory(DefaultEncoderFactory.Builder(c).setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(4_000_000).build()).build())
                .addListener(object : Transformer.Listener {
                    override fun onCompleted(composition: Composition, exportResult: ExportResult) = selesai { it.success(hasil.path) }
                    override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) { hasil.delete(); selesai { it.error("gagal", exportException.errorCodeName, null) } }
                }).build()
            kerja = t
            t.start(susunan, hasil.path)
            val maju = ProgressHolder()
            utama.post(object : Runnable {
                override fun run() {
                    if (kerja !== t) return
                    if (t.getProgress(maju) == Transformer.PROGRESS_STATE_AVAILABLE) pintu.invokeMethod("maju", maju.progress)
                    utama.postDelayed(this, 200)
                }
            })
        } catch (e: RuntimeException) {
            selesai { it.error("gagal", e.javaClass.simpleName, null) }
        }
    }

    /** Layar aplikasi ditutup: pekerjaan yang belum selesai dihentikan. */
    fun tutup() {
        kerja?.cancel(); kerja = null; jawab = null
        pintu.setMethodCallHandler(null)
        belakang.shutdown()
    }
}
