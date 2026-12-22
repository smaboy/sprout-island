import UIKit
import WebKit
class App: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
        configuration.delegateClass = IslandScene.self
        return configuration
    }
}
class IslandScene: UIResponder, UIWindowSceneDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    // Cache only the static island, never lessons, dialogs or the parent center.
    private struct Home: Codable {
        struct Entry: Codable {
            let label: String
            let x, y, width, height: CGFloat
        }
        let size: CGSize
        let build: String
        let entries: [Entry]
        let image: Data
    }
    private let cache = URL.cachesDirectory.appending(path: "IslandHome.plist")
    private let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? ""
    private var preview: UIImageView?
    private var selected: String?
    private var generation = 0
    private weak var browser: WKWebView?
    private var ready = false

    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self, name: "islandHome")
        let web = WKWebView(frame: scene.coordinateSpace.bounds, configuration: config)
        browser = web
        web.navigationDelegate = self
        let file = Bundle.main.url(forResource: "index", withExtension: "html")!
        web.loadFileURL(file, allowingReadAccessTo: file.deletingLastPathComponent())
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        // Reuse the system launch view until WebKit has painted the island.
        let controller = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()!
        web.isOpaque = false
        web.backgroundColor = .clear
        web.frame = controller.view.bounds
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.alpha = 0.01
        controller.view.addSubview(web)
        window = UIWindow(windowScene: scene)
        window?.rootViewController = controller
        window?.makeKeyAndVisible()
        if let data = try? Data(contentsOf: cache),
           let home = try? PropertyListDecoder().decode(Home.self, from: data),
           home.size == web.bounds.size, home.build == build, let image = UIImage(data: home.image) {
            let view = UIImageView(frame: web.frame)
            view.image = image
            view.isUserInteractionEnabled = true
            for entry in home.entries {
                let button = UIButton(frame: CGRect(x: entry.x, y: entry.y, width: entry.width, height: entry.height))
                button.accessibilityLabel = entry.label
                button.layer.cornerRadius = 18
                button.addAction(UIAction { [weak self, weak button] _ in
                    guard let self, !self.ready, self.selected == nil else { return }
                    self.selected = entry.label
                    button?.backgroundColor = UIColor.white.withAlphaComponent(0.35)
                    let spinner = UIActivityIndicatorView(style: .medium)
                    spinner.center = button?.center ?? .zero
                    spinner.startAnimating()
                    self.preview?.addSubview(spinner)
                }, for: .touchUpInside)
                view.addSubview(button)
            }
            controller.view.addSubview(view)
            preview = view
        } else {
            try? FileManager.default.removeItem(at: cache)
        }
    }

    func windowScene(_ windowScene: UIWindowScene, didUpdate previousCoordinateSpace: UICoordinateSpace,
                     interfaceOrientation previousInterfaceOrientation: UIInterfaceOrientation, traitCollection previousTraitCollection: UITraitCollection) {
        if preview?.bounds.size != windowScene.coordinateSpace.bounds.size {
            preview?.removeFromSuperview()
            preview = nil
        }
    }

    func sceneDidDisconnect(_ scene: UIScene) {
        browser?.configuration.userContentController.removeScriptMessageHandler(forName: "islandHome")
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        generation += 1
        if message.body as? String == "changed" {
            try? FileManager.default.removeItem(at: cache)
        } else if ready && message.body as? String == "home" {
            saveHome()
        }
    }

    private func saveHome() {
        guard let web = browser, !FileManager.default.fileExists(atPath: cache.path) else { return }
        let token = generation
        let size = web.bounds.size
        web.evaluateJavaScript("""
            document.querySelector('.home') && !document.querySelector('#veil') && progress.level !== null
              ? JSON.stringify(Array.from(document.querySelectorAll('.home button'), b => {
                  const {x,y,width,height} = b.getBoundingClientRect()
                  return {label:b.getAttribute('aria-label'),x,y,width,height}
                })) : null
            """) { [weak self] result, _ in
            guard let self, token == self.generation, let json = result as? String,
                  let entries = try? JSONDecoder().decode([Home.Entry].self, from: Data(json.utf8)),
                  !entries.isEmpty else { return }
            let config = WKSnapshotConfiguration()
            config.snapshotWidth = NSNumber(value: Double(size.width) / Double(web.traitCollection.displayScale))
            web.takeSnapshot(with: config) { image, _ in
                guard token == self.generation, web.bounds.size == size,
                      let data = image?.jpegData(compressionQuality: 0.92) else { return }
                let home = Home(size: size, build: self.build, entries: entries, image: data)
                try? PropertyListEncoder().encode(home).write(to: self.cache, options: .atomic)
            }
        }
    }

    func webView(_ web: WKWebView, didFinish navigation: WKNavigation!) {
        // didFinish precedes the first composited frame on some iPads.
        web.callAsyncJavaScript("""
            await new Promise(resolve => {
                requestAnimationFrame(() => requestAnimationFrame(resolve))
                setTimeout(resolve, 500)
            })
            """, arguments: [:], in: nil, in: .page) { _ in
            self.ready = true
            web.alpha = 1
            self.preview?.removeFromSuperview()
            self.preview = nil
            if let label = self.selected {
                self.selected = nil
                web.callAsyncJavaScript("""
                    if (!document.querySelector('#veil')) {
                        Array.from(document.querySelectorAll('.home button'))
                            .find(b => b.getAttribute('aria-label') === label)?.click()
                    }
                    """, arguments: ["label": label], in: nil, in: .page, completionHandler: nil)
            } else {
                self.saveHome()
            }
        }
    }

    func webViewWebContentProcessDidTerminate(_ web: WKWebView) {
        web.reload()
    }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
