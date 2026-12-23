import SafariServices
import SwiftUI
import UIKit
import WebKit

/// Layar utama: isi MuawanahQu dari login.muawanahqu.com, dengan bagian yang tidak bisa dikerjakan web
/// (adzan, menyimpan berkas, membuka WhatsApp dan situs lain) dikerjakan oleh aplikasi iPhone.
final class LayarWeb: UIViewController {
    private static let sudahSambut = "adzan.sudah-ditawarkan"
    private let alamat: URL
    private var web: WKWebView!
    private var pantau: [NSKeyValueObservation] = []
    private var gagal: UIView?
    private var pernahTampil = false
    private var unduhan: [ObjectIdentifier: URL] = [:]
    private var statusTerang = true
    private var pantauPoster: Timer?
    private var sedangMelihat = false

    init() {
        var a = URL(string: "https://login.muawanahqu.com/")!
        #if DEBUG
        if let uji = ProcessInfo.processInfo.environment["ALAMAT_UJI"], let u = URL(string: uji) { a = u } // hanya untuk uji di simulator
        #endif
        alamat = a
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("tidak dipakai") }

    override var preferredStatusBarStyle: UIStatusBarStyle { statusTerang ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Pembuka")
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true // syarat service worker (buka tanpa internet) di dalam aplikasi
        c.applicationNameForUserAgent = "Mobile/15E148 MuawanahQuiOS/1"
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.defaultWebpagePreferences.preferredContentMode = .mobile
        c.preferences.javaScriptCanOpenWindowsAutomatically = true
        // Web mengenali aplikasi terpasang dari navigator.standalone (tidak ada di dalam WKWebView)
        c.userContentController.addUserScript(WKUserScript(source: "Object.defineProperty(navigator,'standalone',{value:true})", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.add(self, name: "poster")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        web.scrollView.contentInsetAdjustmentBehavior = .never // web mengatur sendiri jaraknya dari jam dan garis bawah
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        view.addSubview(web)
        pantau = [web.observe(\.themeColor) { [weak self] w, _ in if self?.pantauPoster == nil { self?.sesuaikanStatus(w.themeColor) } }]
        muat()
    }

    private func muat() {
        gagal?.removeFromSuperview()
        gagal = nil
        web.load(URLRequest(url: alamat))
    }

    /// Tulisan jam dan baterai: putih di atas warna tua, hitam di atas warna muda.
    private func sesuaikanStatus(_ warna: UIColor?) {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0
        guard let warna, warna.getRed(&r, green: &g, blue: &b, alpha: nil) else { return }
        let terang = 0.299 * r + 0.587 * g + 0.114 * b < 0.6
        guard terang != statusTerang else { return }
        statusTerang = terang
        setNeedsStatusBarAppearanceUpdate()
    }

    /// Selama poster Beranda ada di belakang jam, warnanya berganti-ganti: tepi atas layar dilihat tiap dua detik (gambar kecil 8 titik).
    /// Permintaan berikutnya menunggu yang sebelumnya selesai, supaya tidak menumpuk di perangkat yang lambat.
    private func pantauTepi(_ ya: Bool) {
        pantauPoster?.invalidate()
        pantauPoster = nil
        guard ya else { return sesuaikanStatus(web.themeColor) }
        lihatTepi()
        pantauPoster = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in self?.lihatTepi() }
    }

    private func lihatTepi() {
        guard !sedangMelihat, UIApplication.shared.applicationState == .active, presentedViewController == nil, gagal == nil else { return }
        let c = WKSnapshotConfiguration()
        c.rect = CGRect(x: 0, y: 0, width: web.bounds.width, height: max(20, view.safeAreaInsets.top))
        c.snapshotWidth = 8
        c.afterScreenUpdates = false
        sedangMelihat = true
        web.takeSnapshot(with: c) { [weak self] gambar, _ in
            self?.sedangMelihat = false
            guard let self, self.pantauPoster != nil, let g = gambar?.cgImage else { return }
            var titik = [UInt8](repeating: 0, count: 4)
            let ruang = CGColorSpaceCreateDeviceRGB(), info = CGImageAlphaInfo.premultipliedLast.rawValue
            guard let k = CGContext(data: &titik, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: ruang, bitmapInfo: info) else { return }
            k.interpolationQuality = .medium
            k.draw(g, in: CGRect(x: 0, y: 0, width: 1, height: 1))
            self.sesuaikanStatus(UIColor(red: CGFloat(titik[0]) / 255, green: CGFloat(titik[1]) / 255, blue: CGFloat(titik[2]) / 255, alpha: 1))
        }
    }

    // MARK: Adzan

    func bukaTautan(_ u: URL) {
        if u.scheme == "muawanahqu", u.host == "adzan" { DispatchQueue.main.async { self.bukaAdzan() } }
    }

    private func bukaAdzan() {
        guard presentedViewController == nil else { return }
        UserDefaults.standard.set(true, forKey: Self.sudahSambut)
        present(UIHostingController(rootView: AturAdzan { [weak self] in self?.dismiss(animated: true) }), animated: true)
    }

    // MARK: Ke luar aplikasi

    private func milikKita(_ u: URL) -> Bool { u.host == alamat.host }

    /// true bila alamat ini tidak boleh dibuka di dalam layar MuawanahQu (dan sudah ditangani di sini).
    private func tanganiLuar(_ u: URL) -> Bool {
        switch u.scheme?.lowercased() ?? "" {
        case "muawanahqu": bukaTautan(u); return true
        case "tel", "mailto", "sms", "whatsapp", "maps": UIApplication.shared.open(u); return true
        case "http", "https":
            if milikKita(u) { return false }
            // Alamat milik aplikasi lain (WhatsApp, YouTube, Instagram) → aplikasinya; selain itu → jendela baca di atas MuawanahQu
            UIApplication.shared.open(u, options: [.universalLinksOnly: true]) { [weak self] terbuka in
                guard !terbuka else { return }
                let s = SFSafariViewController(url: u)
                s.preferredControlTintColor = UIColor(hex: 0x0F6B4A)
                self?.paling.present(s, animated: true)
            }
            return true
        default: return false
        }
    }

    private var paling: UIViewController {
        var v: UIViewController = self
        while let p = v.presentedViewController, !p.isBeingDismissed { v = p }
        return v
    }

    // MARK: Tidak tersambung

    private func tampilGagal() {
        guard gagal == nil else { return }
        let h = UIHostingController(rootView: BelumTersambung(cobaLagi: { [weak self] in self?.muat() }, adzan: { [weak self] in self?.bukaAdzan() }))
        addChild(h)
        h.view.frame = view.bounds
        h.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(h.view)
        h.didMove(toParent: self)
        gagal = h.view
    }
}

private struct BelumTersambung: View {
    let cobaLagi: () -> Void, adzan: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Spacer()
            Text("Belum tersambung ke internet").font(.title2.bold()).foregroundStyle(.white)
            Text("Pertama kali dibuka, MuawanahQu perlu internet. Setelah itu sebagian besar isinya bisa dibuka tanpa sinyal.").foregroundStyle(.white.opacity(0.85))
            Button(action: cobaLagi) {
                Text("Coba lagi").fontWeight(.semibold).foregroundStyle(Color(UIColor(hex: 0x0B5D3B)))
                    .frame(maxWidth: .infinity, minHeight: 50).background(.white, in: RoundedRectangle(cornerRadius: 14))
            }
            .padding(.top, 10)
            Button(action: adzan) { Text("Atur adzan").fontWeight(.semibold).foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 50) }
            Spacer()
        }
        .padding(24).frame(maxWidth: 480).frame(maxWidth: .infinity)
        .background(Color("Pembuka").ignoresSafeArea())
    }
}

extension LayarWeb: WKNavigationDelegate {
    func webView(_ w: WKWebView, decidePolicyFor aksi: WKNavigationAction, decisionHandler putuskan: @escaping (WKNavigationActionPolicy) -> Void) {
        if aksi.shouldPerformDownload { return putuskan(.download) }
        guard let u = aksi.request.url, aksi.targetFrame?.isMainFrame == true else { return putuskan(.allow) }
        putuskan(tanganiLuar(u) ? .cancel : .allow)
    }

    func webView(_ w: WKWebView, decidePolicyFor jawaban: WKNavigationResponse, decisionHandler putuskan: @escaping (WKNavigationResponsePolicy) -> Void) {
        putuskan(jawaban.isForMainFrame && !jawaban.canShowMIMEType ? .download : .allow)
    }

    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        pernahTampil = true
        guard !UserDefaults.standard.bool(forKey: Self.sudahSambut) else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in // setelah animasi pembuka selesai
            if UserDefaults.standard.bool(forKey: Self.sudahSambut) { return }
            self?.bukaAdzan()
        }
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let k = e as NSError
        let dihentikan = k.domain == NSURLErrorDomain && k.code == NSURLErrorCancelled || k.domain == "WebKitErrorDomain" && k.code == 102 // dibatalkan sendiri: tautan luar, unduhan
        if !dihentikan, !pernahTampil { tampilGagal() }
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        NSLog("MuawanahQu: bagian web berhenti, dimuat ulang")
        pantauTepi(false)
        sedangMelihat = false
        w.reload()
    }
}

extension LayarWeb: WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive pesan: WKScriptMessage) { pantauTepi(pesan.body as? Bool == true) }
}

extension LayarWeb: WKUIDelegate {
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for aksi: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = aksi.request.url, !tanganiLuar(u), u.scheme?.hasPrefix("http") == true { // halaman sendiri di "tab baru", mis. privasi.html
            paling.present(SFSafariViewController(url: u), animated: true)
        }
        return nil
    }

    func webView(_ w: WKWebView, requestMediaCapturePermissionFor asal: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler putuskan: @escaping (WKPermissionDecision) -> Void) {
        putuskan(asal.host == alamat.host ? .grant : .deny) // iPhone tetap menanyakan izinnya sekali kepada pengguna
    }

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage t: String, initiatedByFrame f: WKFrameInfo, completionHandler selesai: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: t, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Baik", style: .default) { _ in selesai() })
        paling.present(a, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage t: String, initiatedByFrame f: WKFrameInfo, completionHandler selesai: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: t, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Batal", style: .cancel) { _ in selesai(false) })
        a.addAction(UIAlertAction(title: "Ya", style: .default) { _ in selesai(true) })
        paling.present(a, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt t: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler selesai: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: t, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Batal", style: .cancel) { _ in selesai(nil) })
        a.addAction(UIAlertAction(title: "Simpan", style: .default) { _ in selesai(a.textFields?.first?.text) })
        paling.present(a, animated: true)
    }
}

/// Berkas yang diunduh (PDF, Word, Excel, poster) → lembar Bagikan iPhone: simpan ke File, galeri, atau kirim.
extension LayarWeb: WKDownloadDelegate {
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nama: String, completionHandler tujuan: @escaping (URL?) -> Void) {
        let f = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: f, withIntermediateDirectories: true)
        let u = f.appendingPathComponent(nama)
        unduhan[ObjectIdentifier(d)] = u
        tujuan(u)
    }

    func downloadDidFinish(_ d: WKDownload) {
        guard let u = unduhan.removeValue(forKey: ObjectIdentifier(d)) else { return }
        let s = UIActivityViewController(activityItems: [u], applicationActivities: nil)
        s.popoverPresentationController?.sourceView = view
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
        s.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: u.deletingLastPathComponent()) }
        paling.present(s, animated: true)
    }

    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        unduhan.removeValue(forKey: ObjectIdentifier(d))
        let a = UIAlertController(title: "Berkas belum terunduh", message: "Periksa internet, lalu coba lagi.", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Baik", style: .default))
        paling.present(a, animated: true)
    }
}
