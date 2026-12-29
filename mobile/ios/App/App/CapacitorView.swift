import SwiftUI
import Capacitor

/// The pages are exported as separate files: /woordenschat is woordenschat.html. (Capacitor's own router sends every such
/// address to index.html.)
struct PageRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if !URL(fileURLWithPath: path).pathExtension.isEmpty { return basePath + path }
        let page = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if page.isEmpty { return basePath + "/index.html" }
        let file = basePath + "/" + page + ".html"
        return FileManager.default.fileExists(atPath: file) ? file : basePath + "/404.html"
    }
}

final class AppViewController: CAPBridgeViewController {
    override func router() -> Router { PageRouter() }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
