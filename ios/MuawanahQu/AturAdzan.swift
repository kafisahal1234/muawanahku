import SwiftUI

extension Color {
    private static func warna(_ terang: UInt32, _ gelap: UInt32) -> Color {
        Color(UIColor { UIColor(hex: $0.userInterfaceStyle == .dark ? gelap : terang) })
    }
    static let latar = warna(0xF3F6F4, 0x141A17), kartu = warna(0xFFFFFF, 0x1F2723)
    static let tulisan = warna(0x1B2620, 0xEAF1ED), redup = warna(0x55645C, 0xA9B8B0)
    static let hijau = warna(0x0F6B4A, 0x6FD3A3), diHijau = warna(0xFFFFFF, 0x0E2019)
    static let peringatan = warna(0x8A5A00, 0xF0C36A)
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1)
    }
}

/// Layar pengaturan adzan, dibuka dari Jadwal Sholat dan sekali saat aplikasi pertama kali dipakai.
struct AturAdzan: View {
    let tutup: () -> Void
    @Environment(\.scenePhase) private var fase
    @State private var nyala = Sholat.nama.indices.map(Adzan.aktif)
    @State private var izin: Bool?
    @State private var sampai: Date?
    @State private var mencoba = false

    private var menit: [Int] { Sholat.menit(pada: Date()) }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("Berbunyi saat masuk waktu sholat di Metro, Lampung, juga ketika aplikasi ditutup.")
                        .font(.subheadline).foregroundStyle(Color.redup)
                    if izin == false { mintaIzin }
                    daftar
                    if izin == true { terpasang }
                }
                .padding(.horizontal, 20).padding(.bottom, 24)
                .frame(maxWidth: 560).frame(maxWidth: .infinity)
            }
            .background(Color.latar.ignoresSafeArea())
            .navigationTitle("Adzan")
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Selesai", action: tutup).fontWeight(.semibold) } }
        }
        .tint(.hijau)
        .task { await perbarui() }
        .onChange(of: fase) { if $0 == .active { Task { await perbarui() } } }
    }

    private var mintaIzin: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Notifikasi belum diizinkan, jadi adzan belum bisa berbunyi.").font(.callout).foregroundStyle(Color.peringatan)
            Button { Task { await izinkan() } } label: {
                Text("Izinkan notifikasi").fontWeight(.semibold).foregroundStyle(Color.diHijau)
                    .frame(maxWidth: .infinity, minHeight: 50).background(Color.hijau, in: RoundedRectangle(cornerRadius: 14))
            }
        }
    }

    private var daftar: some View {
        VStack(spacing: 0) {
            ForEach(Sholat.nama.indices, id: \.self) { i in
                Toggle(isOn: Binding(get: { nyala[i] }, set: { nyala[i] = $0; Adzan.atur(i, $0); Task { sampai = await Adzan.pasang() } })) {
                    HStack(spacing: 16) {
                        Text(Sholat.jamTeks(menit[i])).monospacedDigit().foregroundStyle(Color.redup)
                        Text(Sholat.nama[i]).foregroundStyle(Color.tulisan)
                    }
                    .font(.body)
                }
                .padding(.horizontal, 16).frame(minHeight: 56)
                if i < 4 { Divider().padding(.leading, 16) }
            }
        }
        .background(Color.kartu, in: RoundedRectangle(cornerRadius: 16))
    }

    private var terpasang: some View {
        VStack(alignment: .leading, spacing: 14) {
            Button { Task { mencoba = true; await Adzan.coba(); try? await Task.sleep(for: .seconds(6)); mencoba = false } } label: {
                Text(mencoba ? "Berbunyi 5 detik lagi, coba kunci layarnya" : "Coba bunyikan").fontWeight(.semibold).foregroundStyle(Color.hijau)
                    .frame(maxWidth: .infinity, minHeight: 50).background(Color.kartu, in: RoundedRectangle(cornerRadius: 14))
            }
            .disabled(mencoba)
            if let sampai {
                Text("Terpasang sampai \(sampai.formatted(.dateTime.day().month(.wide).year().locale(Locale(identifier: "id_ID")))) dan diperpanjang setiap aplikasi dibuka.")
                    .accessibilityIdentifier("terpasang")
            }
            Text("Mengikuti volume dering iPhone. Saat mode senyap, yang muncul hanya tulisannya.")
        }
        .font(.footnote).foregroundStyle(Color.redup)
    }

    private func perbarui() async {
        izin = await Adzan.diizinkan()
        sampai = await Adzan.pasang()
    }

    private func izinkan() async {
        if await Adzan.belumDitanya() { _ = await Adzan.mintaIzin(); await perbarui() } else if let u = URL(string: UIApplication.openNotificationSettingsURLString) { await UIApplication.shared.open(u) }
    }
}
