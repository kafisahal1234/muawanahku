import BackgroundTasks
import UIKit
import UserNotifications

/// Adzan = notifikasi terjadwal di iPhone, jadi tetap berbunyi saat aplikasi ditutup dan tanpa internet.
/// iPhone hanya menyimpan 64 notifikasi, maka dipasang ±12 hari ke depan lalu diperpanjang setiap aplikasi dibuka atau saat iPhone memberi waktu di latar.
enum Adzan {
    static let tugasLatar = "com.muawanahqu.app.adzan"
    private static let awalan = "adzan-", banyak = 60
    private static let pusat = UNUserNotificationCenter.current()
    @MainActor private static var antre: Task<Date?, Never>?

    static func aktif(_ ke: Int) -> Bool { UserDefaults.standard.object(forKey: "adzan.\(ke)") as? Bool ?? true }
    static func atur(_ ke: Int, _ nyala: Bool) { UserDefaults.standard.set(nyala, forKey: "adzan.\(ke)") }

    static func diizinkan() async -> Bool {
        let s = await pusat.notificationSettings().authorizationStatus
        return s == .authorized || s == .provisional || s == .ephemeral
    }

    static func belumDitanya() async -> Bool { await pusat.notificationSettings().authorizationStatus == .notDetermined }

    static func mintaIzin() async -> Bool { (try? await pusat.requestAuthorization(options: [.alert, .sound])) ?? false }

    /// Pasang ulang semua jadwal. Hasilnya: saat adzan terakhir yang terpasang (nil bila tidak ada).
    @MainActor @discardableResult
    static func pasang() async -> Date? {
        let sebelumnya = antre
        let ini = Task<Date?, Never> { _ = await sebelumnya?.value; return await sampaiSelesai(pasangSekarang) }
        antre = ini
        return await ini.value
    }

    /// Minta iPhone menunggu sampai pekerjaan ini selesai walau aplikasinya langsung ditutup.
    @MainActor private static func sampaiSelesai<T>(_ kerja: () async -> T) async -> T {
        var izin = UIBackgroundTaskIdentifier.invalid
        izin = UIApplication.shared.beginBackgroundTask(withName: "adzan") {
            UIApplication.shared.endBackgroundTask(izin)
            izin = .invalid
        }
        let hasil = await kerja()
        if izin != .invalid { UIApplication.shared.endBackgroundTask(izin) }
        return hasil
    }

    private static func pasangSekarang() async -> Date? {
        guard await diizinkan() else { return nil }
        let lama = await pusat.pendingNotificationRequests().filter { $0.identifier.hasPrefix(awalan) }
        let terpasang = Dictionary(lama.map { ($0.identifier, $0.content.body) }, uniquingKeysWith: { a, _ in a })
        let jadwal = Sholat.berikut(sesudah: Date(), aktif: Sholat.nama.indices.map(aktif), jumlah: banyak)
        var baru = Set<String>(), terakhir: Date?
        for (urut, j) in jadwal.enumerated() {
            let isi = isiNotifikasi(j.ke)
            if urut == jadwal.count - 1 { isi.body = "Buka MuawanahQu supaya adzan hari-hari berikutnya tetap berbunyi." }
            var k = Sholat.kalender.dateComponents([.year, .month, .day, .hour, .minute], from: j.saat)
            k.timeZone = Sholat.wib
            let id = awalan + String(Int(j.saat.timeIntervalSince1970))
            var ada = terpasang[id] == isi.body // yang sudah terpasang tidak dikirim ulang setiap aplikasi dibuka
            if !ada { ada = await tambah(UNNotificationRequest(identifier: id, content: isi, trigger: UNCalendarNotificationTrigger(dateMatching: k, repeats: false))) }
            if ada {
                baru.insert(id)
                terakhir = j.saat
            }
        }
        pusat.removePendingNotificationRequests(withIdentifiers: lama.map(\.identifier).filter { !baru.contains($0) })
        return terakhir
    }

    /// true bila iPhone benar-benar menerima jadwalnya.
    private static func tambah(_ p: UNNotificationRequest) async -> Bool {
        do { try await pusat.add(p); return true } catch {
            NSLog("MuawanahQu: jadwal \(p.identifier) ditolak: \(error.localizedDescription)")
            return false
        }
    }

    private static func isiNotifikasi(_ ke: Int) -> UNMutableNotificationContent {
        let isi = UNMutableNotificationContent()
        isi.title = "Waktu \(Sholat.nama[ke]) telah tiba"
        isi.body = "Metro, Lampung dan sekitarnya"
        isi.sound = UNNotificationSound(named: UNNotificationSoundName("adzan.wav"))
        isi.interruptionLevel = .timeSensitive
        return isi
    }

    /// Contoh bunyi, 5 detik lagi supaya sempat mengunci layar.
    @MainActor static func coba() async {
        let ke = Sholat.berikut(sesudah: Date(), aktif: Array(repeating: true, count: 5), jumlah: 1)[0].ke
        let isi = isiNotifikasi(ke)
        isi.title = "Contoh adzan \(Sholat.nama[ke])"
        let siap = await sampaiSelesai { await tambah(UNNotificationRequest(identifier: "coba", content: isi, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 5, repeats: false))) }
        if siap { NSLog("MuawanahQu: contoh adzan dijadwalkan") }
    }

    // MARK: Diperpanjang di latar

    static func daftarkanTugasLatar() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: tugasLatar, using: nil) { tugas in
            mintaTugasLatar()
            let kerja = Task { await pasang(); tugas.setTaskCompleted(success: true) }
            tugas.expirationHandler = { kerja.cancel() }
        }
    }

    static func mintaTugasLatar() {
        let p = BGAppRefreshTaskRequest(identifier: tugasLatar)
        p.earliestBeginDate = Date(timeIntervalSinceNow: 24 * 3600)
        try? BGTaskScheduler.shared.submit(p)
    }
}
