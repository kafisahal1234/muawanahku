package com.muawanahqu.asli

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseNetworkException
import com.google.firebase.FirebaseOptions
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.FirebaseFirestoreSettings
import com.google.firebase.firestore.MemoryCacheSettings
import com.google.firebase.firestore.Source
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout

data class Pengguna(
    val wali: Boolean,
    val nama: String,
    val keterangan: String,
    val menu: List<Menu>,
)

class GagalMasuk(pesan: String) : Exception(pesan)

/** Sambungan ke database pondok yang sama dengan aplikasi web. Cara masuknya mengikuti src/cloud.js dan firestore.rules. */
object Data {
    /** Diisi HANYA oleh uji otomatis (versi debug): alamat komputer yang menjalankan emulator Firebase. */
    var emulator: String? = null

    private lateinit var auth: FirebaseAuth
    private lateinit var db: FirebaseFirestore
    private var siap = false

    fun mulai(context: Context) {
        if (siap) return
        val emu = if (BuildConfig.DEBUG) emulator else null
        // Konfigurasi publik yang sama dengan FIREBASE_CONFIG di src/cloud.js (bukan rahasia).
        val app = FirebaseApp.initializeApp(
            context.applicationContext,
            FirebaseOptions.Builder()
                .setApiKey("AIzaSyAlbrPGcntByPXrXrT9IYZNs58R3p61bZ8")
                .setApplicationId("1:520791575014:web:a051c5bc28993ebb9dae27")
                .setProjectId(if (emu != null) "demo-mq" else "muawanahku-15687")
                .setGcmSenderId("520791575014")
                .build(),
        )
        auth = FirebaseAuth.getInstance(app)
        db = FirebaseFirestore.getInstance(app)
        // Belum menyimpan data pondok di HP (mode tanpa sinyal menyusul), jadi aman di HP yang dipakai bersama.
        val setelan = FirebaseFirestoreSettings.Builder().setLocalCacheSettings(MemoryCacheSettings.newBuilder().build())
        db.firestoreSettings = setelan.build()
        if (emu != null) {
            auth.useEmulator(emu, 9099)
            db.useEmulator(emu, 8085)
        }
        siap = true
    }

    private suspend fun <T> tunggu(blok: suspend () -> T): T = withTimeout(15_000) { blok() }

    private suspend fun uid(): String {
        auth.currentUser?.let { return it.uid }
        return tunggu { auth.signInAnonymously().await().user!!.uid }
    }

    private suspend fun refSesi() = db.collection("mk_sesi").document(uid())

    /** Lanjutkan sesi yang masih berlaku; null = harus masuk dulu. */
    suspend fun lanjutkan(): Pengguna? {
        if (auth.currentUser == null) return null
        val sesi = tunggu { refSesi().get(Source.SERVER).await() }
        if (!sesi.exists()) return null
        return try {
            if (sesi.getString("jenis") == "wali") muatWali(sesi.getString("kode").orEmpty())
            else muatStaf(sesi.getString("u").orEmpty()).second
        } catch (e: GagalMasuk) {
            keluar(); null
        }
    }

    suspend fun masuk(username: String, sandi: String): Pengguna = try {
        when (jenisMasuk(username, sandi)) {
            Jenis.KOSONG -> throw GagalMasuk("Isi username dan kata sandi.")
            Jenis.NIS -> {
                if (normSandi(sandi).isEmpty()) throw GagalMasuk("Isi username dan kata sandi.")
                masukWali(nisBersih(username) + normSandi(sandi), "Username atau kata sandi salah.")
            }
            Jenis.KODE -> masukWali(
                username.lowercase().filter { it in 'a'..'z' || it in '0'..'9' },
                "Kode akses tidak dikenal. Periksa kembali kode dari wali asrama atau Admin pondok.",
            )
            Jenis.STAF -> masukStaf(username.trim().lowercase(), sandi)
        }
    } catch (e: TimeoutCancellationException) {
        throw GagalMasuk("Koneksi lambat. Coba lagi saat sinyal lebih baik.")
    } catch (e: FirebaseNetworkException) {
        throw GagalMasuk("Belum tersambung ke database pondok. Periksa internet lalu coba lagi.")
    }

    private suspend fun masukStaf(u: String, sandi: String): Pengguna {
        if (sandi.isEmpty()) throw GagalMasuk("Isi username dan kata sandi.")
        if ('@' in u) throw GagalMasuk("Masuk memakai username, bukan email.")
        val sesi = mutableMapOf<String, Any>("jenis" to "staff", "u" to u, "h" to sidik("$u:$sandi"))
        tulisSesi(sesi, "Username atau kata sandi salah.")
        val (id, pengguna) = try {
            muatStaf(u)
        } catch (e: Exception) {
            keluar(); throw e
        }
        // `sid` dipakai aturan database untuk mengenali pelaku.
        sesi["sid"] = id
        tulisSesi(sesi, "Akun ini belum bisa dipakai. Hubungi Admin pondok.")
        return pengguna
    }

    private suspend fun masukWali(kode: String, pesanSalah: String): Pengguna {
        tulisSesi(mutableMapOf("jenis" to "wali", "kode" to kode), pesanSalah)
        return try {
            muatWali(kode)
        } catch (e: Exception) {
            keluar(); throw e
        }
    }

    private suspend fun tulisSesi(data: MutableMap<String, Any>, pesanDitolak: String) {
        try {
            data["ts"] = System.currentTimeMillis()
            val ref = refSesi()
            tunggu { ref.set(data).await() }
        } catch (e: FirebaseFirestoreException) {
            if (e.code == FirebaseFirestoreException.Code.PERMISSION_DENIED) throw GagalMasuk(pesanDitolak)
            throw GagalMasuk("Gagal tersambung. Coba lagi.")
        }
    }

    private suspend fun muatStaf(u: String): Pair<String, Pengguna> {
        val doc = tunggu { db.collection("mk_staffEdit").whereEqualTo("username", u).get().await() }.documents.firstOrNull()
            ?: throw GagalMasuk("Profil akun belum ada di database. Masuk sekali lewat web, atau hubungi Admin.")
        if (doc.get("hapus") == true || doc.get("nonaktif") == true) throw GagalMasuk("Username atau kata sandi salah.")
        val peran = (doc.get("roles") as? List<*>)?.filterIsInstance<String>().orEmpty()
        val mengajar = !(doc.get("ajar") as? List<*>).isNullOrEmpty()
        return doc.id to Pengguna(
            wali = false,
            nama = doc.getString("pendek") ?: doc.getString("nama") ?: u,
            keterangan = peran.mapNotNull { NAMA_PERAN[it] }.joinToString(" · "),
            menu = menuStaf(peran, mengajar),
        )
    }

    private suspend fun muatWali(kode: String): Pengguna {
        val santri = tunggu { db.collection("mk_kodeWali").document(kode).get().await() }.getString("santri")
            ?: throw GagalMasuk("Username atau kata sandi salah.")
        val doc = tunggu { db.collection("mk_santriEdit").document(santri).get().await() }
        val nama = doc.getString("panggilan") ?: doc.getString("nama") ?: "Ananda"
        val kelas = doc.getString("kelas")
        return Pengguna(
            wali = true,
            nama = nama,
            keterangan = "Wali santri" + (if (kelas != null) " · Kelas $kelas" else ""),
            menu = menuWali(),
        )
    }

    suspend fun keluar() {
        try { val ref = refSesi(); withTimeout(6_000) { ref.delete().await() } } catch (_: Exception) { }
    }
}
