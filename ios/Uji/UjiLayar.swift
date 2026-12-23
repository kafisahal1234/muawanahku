import XCTest

/// Uji di simulator memakai dist/ dari komputer uji (localhost:8765), jadi tidak pernah tersambung ke database pondok.
final class UjiLayar: XCTestCase {
    private let app = XCUIApplication()
    private let beranda = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = false }

    private func buka(_ jalur: String, sudahSambut: Bool = true) {
        app.launchEnvironment["ALAMAT_UJI"] = "http://localhost:" + jalur
        app.launchArguments = ["-adzan.sudah-ditawarkan", sudahSambut ? "YES" : "NO"]
        app.launch()
    }

    private func potret(_ nama: String) {
        let l = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        l.name = nama
        l.lifetime = .keepAlways
        add(l)
    }

    private func ada(_ e: XCUIElement, _ detik: TimeInterval = 20, _ pesan: String, baris: UInt = #line) {
        if !e.waitForExistence(timeout: detik) { potret("gagal-\(baris)"); XCTFail(pesan, line: baris) }
    }

    private func teks(_ isi: String) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", isi)).firstMatch }

    func test5AdzanPertamaKali() {
        buka("8765/", sudahSambut: false)
        ada(app.navigationBars["Adzan"], 60, "Layar adzan tidak ditawarkan saat pertama kali dibuka")
        potret("1-adzan-belum-diizinkan")
        app.buttons["Izinkan notifikasi"].tap()
        let izinkan = beranda.buttons.matching(NSPredicate(format: "label IN %@", ["Allow", "Izinkan"])).firstMatch
        ada(izinkan, 40, "iPhone tidak menanyakan izin notifikasi")
        izinkan.tap()
        ada(app.staticTexts["terpasang"], 90, "Adzan tidak terpasang setelah diizinkan")
        potret("2-adzan-terpasang")
        app.buttons["Coba bunyikan"].tap()
        _ = app.buttons["Berbunyi 5 detik lagi, coba kunci layarnya"].waitForExistence(timeout: 10)
        XCUIDevice.shared.press(.home) // aplikasi tidak di depan
        let spanduk = beranda.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Contoh adzan'")).firstMatch
        if !spanduk.waitForExistence(timeout: 20) { // spanduknya hanya tampil beberapa detik; sesudah itu ada di Pusat Notifikasi
            let atas = beranda.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0))
            atas.press(forDuration: 0.1, thenDragTo: beranda.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.8)))
        }
        ada(spanduk, 60, "Notifikasi adzan tidak muncul")
        potret("3-adzan-berbunyi")
        XCUIDevice.shared.press(.home)
        app.activate()
        app.buttons["Selesai"].tap()
        XCTAssertTrue(app.navigationBars["Adzan"].waitForNonExistence(timeout: 40))
        potret("4-beranda-tamu")
    }

    func test2BagianWeb() {
        buka("8765/uji.html")
        ada(teks("siap: ua standalone bagikan luring tepi"), 60, "Ciri aplikasi di web tidak lengkap")
        app.buttons["Tanya"].tap()
        ada(app.alerts.buttons["Ya"], 40, "Pertanyaan ya/batal tidak muncul")
        app.alerts.buttons["Ya"].tap()
        ada(teks("dijawab ya"), 40, "Jawaban ya tidak sampai ke web")
        app.buttons["Isian"].tap()
        ada(app.alerts.buttons["Simpan"], 40, "Kotak isian tidak muncul")
        app.alerts.buttons["Simpan"].tap()
        ada(teks("nama Fulan"), 40, "Isian tidak sampai ke web")
        app.links["Atur adzan"].tap()
        ada(app.navigationBars["Adzan"], 40, "Tautan adzan tidak membuka layar adzan")
        app.buttons["Selesai"].tap()
        XCTAssertTrue(app.navigationBars["Adzan"].waitForNonExistence(timeout: 40))
        app.buttons["Unduh berkas"].tap()
        let berkas = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'contoh'")).firstMatch
        ada(berkas, 60, "Lembar Bagikan untuk berkas unduhan tidak muncul")
        potret("5-unduhan")
    }

    func test2SitusLain() {
        buka("8765/uji.html")
        ada(app.buttons["Situs lain"], 60, "Halaman uji tidak tampil")
        app.buttons["Situs lain"].tap()
        let selesai = app.buttons.matching(NSPredicate(format: "label IN %@", ["Done", "Close", "Selesai", "Tutup"])).firstMatch
        ada(selesai, 120, "Situs lain tidak terbuka di jendela baca")
        potret("6-situs-lain")
        for ke in 1...4 where selesai.exists { // jendela ini milik Safari: ketukan lewat namanya kadang tidak sampai, maka bergantian dengan letaknya di layar
            if ke % 2 == 1 { selesai.tap() } else { app.coordinate(withNormalizedOffset: CGVector(dx: 0.092, dy: 0.095)).tap() }
            if selesai.waitForNonExistence(timeout: 20) { break }
        }
        let tombol = selesai.exists ? app.buttons.allElementsBoundByIndex.map { "\($0.label) \($0.frame)" }.joined(separator: "; ") : ""
        ada(app.buttons["Unduh berkas"], 60, "Halaman tidak kembali setelah jendela baca ditutup. Tombol: \(tombol)")
    }

    func test3TanpaInternet() {
        buka("8766/")
        ada(app.buttons["Coba lagi"], 30, "Layar belum tersambung tidak muncul")
        potret("7-tanpa-internet")
        app.buttons["Atur adzan"].tap()
        ada(app.navigationBars["Adzan"], 40, "Adzan tidak bisa diatur tanpa internet")
    }

    func test4Beranda() {
        buka("8765/")
        ada(teks("Jadwal Sholat"), 60, "Beranda tidak tampil")
        sleep(12) // animasi pembuka menutupi Beranda dan lebih lama di komputer uji
        potret("8-beranda")
        for _ in 1...3 where !app.textFields["Nama"].exists && !teks("Atur adzan").exists {
            teks("Jadwal Sholat").tap()
            if teks("Atur adzan").waitForExistence(timeout: 15) { break }
        }
        if app.textFields["Nama"].exists { // tamu mengisi nama sekali sebelum membuka menu
            app.textFields["Nama"].tap()
            app.textFields["Nama"].typeText("Fulan\n")
            app.buttons["Dewasa"].tap()
            app.buttons["Lanjut"].tap()
        }
        ada(teks("Atur adzan"), 60, "Tombol Atur adzan tidak ada di Jadwal Sholat")
        potret("9-jadwal-sholat")
        app.links.matching(NSPredicate(format: "label CONTAINS 'Atur adzan'")).firstMatch.tap()
        ada(app.navigationBars["Adzan"], 40, "Atur adzan tidak membuka layar adzan")
        sleep(3)
        potret("10-adzan-terang")
        XCUIDevice.shared.appearance = .dark
        sleep(8) // simulator di komputer uji lambat berganti warna
        potret("11-adzan-gelap")
        XCUIDevice.shared.appearance = .light
    }
}
