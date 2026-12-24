import AVFoundation
import UIKit
import UserNotifications

@main
final class Aplikasi: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions opsi: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        Adzan.daftarkanTugasLatar()
        UNUserNotificationCenter.current().delegate = self
        try? AVAudioSession.sharedInstance().setCategory(.playback) // murottal tetap terdengar saat layar terkunci atau mode senyap
        return true
    }

    func application(_ app: UIApplication, configurationForConnecting sesi: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: sesi.role)
        c.delegateClass = Jendela.self
        return c
    }

    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .list, .sound] }
}

final class Jendela: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let layar = LayarWeb()

    func scene(_ scene: UIScene, willConnectTo sesi: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: s)
        w.rootViewController = layar
        w.makeKeyAndVisible()
        window = w
        if let u = options.urlContexts.first?.url { layar.bukaTautan(u) }
    }

    func scene(_ scene: UIScene, openURLContexts isi: Set<UIOpenURLContext>) {
        if let u = isi.first?.url { layar.bukaTautan(u) }
    }

    func sceneDidBecomeActive(_ scene: UIScene) { Task { await Adzan.pasang() } }
    func sceneDidEnterBackground(_ scene: UIScene) { Adzan.mintaTugasLatar() }
}
