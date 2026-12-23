import Foundation

/// Jadwal sholat pondok (Metro, Lampung) memakai hitungan yang SAMA dengan src/sholat.js di aplikasi web (parameter Kemenag RI).
/// Kedua hitungan dibandingkan oleh test/sholat_ios.mjs; ubah keduanya bersama-sama (juga Sholat.java di android/).
enum Sholat {
    static let nama = ["Subuh", "Zuhur", "Ashar", "Maghrib", "Isya"]
    static let wib = TimeZone(secondsFromGMT: 7 * 3600)!
    static var kalender: Calendar { var k = Calendar(identifier: .gregorian); k.timeZone = wib; return k }
    private static let lat = -5.1131, lng = 105.3067, zona = 7.0, tinggi = 50.0

    private static func rad(_ d: Double) -> Double { d * .pi / 180 }
    private static func deg(_ r: Double) -> Double { r * 180 / .pi }
    private static func sind(_ d: Double) -> Double { sin(rad(d)) }
    private static func cosd(_ d: Double) -> Double { cos(rad(d)) }

    private static func matahari(_ jd: Double) -> (dek: Double, eqt: Double) {
        let t = (jd - 2451545) / 36525
        let l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)).truncatingRemainder(dividingBy: 360)
        let m = 357.52911 + t * (35999.05029 - 0.0001537 * t)
        let e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
        let c1 = sind(m) * (1.914602 - t * (0.004817 + 0.000014 * t))
        let c2 = sind(2 * m) * (0.019993 - 0.000101 * t)
        let c = c1 + c2 + sind(3 * m) * 0.000289
        let om = 125.04 - 1934.136 * t
        let lam = l0 + c - 0.00569 - 0.00478 * sind(om)
        let detik = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))
        let eps = 23 + (26 + detik / 60) / 60 + 0.00256 * cosd(om)
        let dek = asin(sind(eps) * sind(lam))
        let y = pow(tan(rad(eps / 2)), 2)
        let a = y * sind(2 * l0) - 2 * e * sind(m)
        let b = 4 * e * y * sind(m) * cosd(2 * l0)
        let d = 0.5 * y * y * sind(4 * l0) + 1.25 * e * e * sind(2 * m)
        return (dek, 4 * deg(a + b - d))
    }

    private static func jam(_ jd0: Double, tinggiMatahari h0: Double?, pagi: Bool, perkiraan: Double) -> Double {
        var t = perkiraan
        for _ in 0..<3 {
            let s = matahari(jd0 + (t - zona) / 24)
            let transit = 12 + zona - lng / 15 - s.eqt / 60
            guard let h0 else { t = transit; continue }
            let c = (sind(h0) - sind(lat) * sin(s.dek)) / (cosd(lat) * cos(s.dek))
            let h = deg(acos(max(-1, min(1, c)))) / 15
            t = pagi ? transit - h : transit + h
        }
        return t
    }

    private static func naik(_ j: Double) -> Int { Int((j * 60 - 1e-6).rounded(.up)) }

    /// Menit sejak pukul 00.00 WIB, urut seperti `nama`.
    static func menit(tahun: Int, bulan: Int, hari: Int) -> [Int] {
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(secondsFromGMT: 0)!
        let awal = utc.date(from: DateComponents(year: tahun, month: bulan, day: hari))!
        let jd0 = awal.timeIntervalSince1970 / 86400 + 2440587.5
        let zuhur = jam(jd0, tinggiMatahari: nil, pagi: false, perkiraan: 12)
        let dek = matahari(jd0 + (zuhur - zona) / 24).dek
        let asar = deg(atan(1 / (1 + tan(abs(rad(lat) - dek)))))
        let aman = 2 / 60.0
        return [
            naik(jam(jd0, tinggiMatahari: -20, pagi: true, perkiraan: 4.5) + aman),
            naik(zuhur + 3 / 60.0),
            naik(jam(jd0, tinggiMatahari: asar, pagi: false, perkiraan: 15) + aman),
            naik(jam(jd0, tinggiMatahari: -0.8333 - 0.0347 * tinggi.squareRoot(), pagi: false, perkiraan: 18) + aman),
            naik(jam(jd0, tinggiMatahari: -18, pagi: false, perkiraan: 19) + aman)
        ]
    }

    static func menit(pada saat: Date) -> [Int] {
        let k = kalender.dateComponents([.year, .month, .day], from: saat)
        return menit(tahun: k.year!, bulan: k.month!, hari: k.day!)
    }

    /// Waktu sholat yang dinyalakan sesudah saat tertentu, berurutan, paling banyak `jumlah`.
    static func berikut(sesudah: Date, aktif: [Bool], jumlah: Int) -> [(ke: Int, saat: Date)] {
        guard aktif.contains(true) else { return [] }
        var hasil: [(ke: Int, saat: Date)] = []
        var hari = kalender.startOfDay(for: sesudah)
        while hasil.count < jumlah {
            for (i, m) in menit(pada: hari).enumerated() where aktif[i] {
                let saat = hari.addingTimeInterval(Double(m) * 60)
                if saat > sesudah && hasil.count < jumlah { hasil.append((i, saat)) }
            }
            hari = kalender.date(byAdding: .day, value: 1, to: hari)!
        }
        return hasil
    }

    static func jamTeks(_ menit: Int) -> String { String(format: "%02d.%02d", menit / 60 % 24, menit % 60) }
}
