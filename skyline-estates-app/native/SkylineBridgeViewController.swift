import Capacitor
import Foundation
import StoreKit
import UIKit

@objc(SkylineBridgeViewController)
class SkylineBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SkylineAwakePlugin())
        bridge?.registerPluginInstance(SkylineHapticsPlugin())
        bridge?.registerPluginInstance(SkylineReviewPlugin())
        if #available(iOS 15.0, *) {
            bridge?.registerPluginInstance(SkylineStoreKitPlugin())
            bridge?.registerPluginInstance(SkylineSharePlugin())
        }
    }
}

// Local PNG sharing only. No paths, purchases, account tokens or network access.
@available(iOS 15.0, *)
@objc(SkylineSharePlugin)
public class SkylineSharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SkylineSharePlugin"
    public let jsName = "SkylineShare"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "shareImage", returnType: CAPPluginReturnPromise)]

    @objc func shareImage(_ call: CAPPluginCall) {
        guard let encoded = call.getString("base64"), encoded.utf8.count <= 14_000_000,
              let data = Data(base64Encoded: encoded), data.count <= 10_000_000,
              data.starts(with: [137, 80, 78, 71, 13, 10, 26, 10]),
              let image = UIImage(data: data), image.size.width <= 4096, image.size.height <= 4096 else {
            call.reject("A valid Showcase PNG is required", "share/invalid-image"); return
        }
        let text = String((call.getString("text") ?? "My Skyline Â· Skyline Estates").prefix(500))
        DispatchQueue.main.async { [weak self] in
            guard let owner = self?.bridge?.viewController, owner.presentedViewController == nil else {
                call.reject("Close the current sheet before sharing", "share/busy"); return
            }
            let file = FileManager.default.temporaryDirectory.appendingPathComponent("skyline-\(UUID().uuidString).png")
            do { try data.write(to: file, options: .atomic) }
            catch { call.reject("The image could not be prepared", "share/storage"); return }
            let sheet = UIActivityViewController(activityItems: [file, text], applicationActivities: nil)
            if let popover = sheet.popoverPresentationController {
                popover.sourceView = owner.view
                popover.sourceRect = CGRect(x: owner.view.bounds.midX, y: owner.view.bounds.maxY - 1, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            sheet.completionWithItemsHandler = { _, completed, _, error in
                try? FileManager.default.removeItem(at: file)
                if error != nil { call.reject("The image could not be shared", "share/unavailable") }
                else { call.resolve(["completed": completed]) }
            }
            owner.present(sheet, animated: true)
        }
    }
}

// Asks iOS to show its standard "Enjoying Skyline Estates?" rating prompt. iOS decides whether it appears
// (at most three times a year per person) and never tells the app what the player chose. No data in or out.
@objc(SkylineReviewPlugin)
public class SkylineReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SkylineReviewPlugin"
    public let jsName = "SkylineReview"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise)]

    @objc func request(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let scene = self?.bridge?.viewController?.view.window?.windowScene, scene.activationState == .foregroundActive else {
                call.resolve(["requested": false]); return
            }
            if #available(iOS 16.0, *) { AppStore.requestReview(in: scene) }
            else { SKStoreReviewController.requestReview(in: scene) }
            call.resolve(["requested": true])
        }
    }
}

// Keeps the screen on while a match is in progress, so the phone does not dim and lock mid-game.
// The game turns it on when a match starts and off on the menus, at the results screen and when the app leaves.
@objc(SkylineAwakePlugin)
public class SkylineAwakePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SkylineAwakePlugin"
    public let jsName = "SkylineAwake"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]

    @objc func set(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = on
            call.resolve(["on": on])
        }
    }
}

// Light taps for game moments (dice, buying, building, rent, winning). No data in or out.
@objc(SkylineHapticsPlugin)
public class SkylineHapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SkylineHapticsPlugin"
    public let jsName = "SkylineHaptics"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise)]

    @objc func impact(_ call: CAPPluginCall) {
        let kind = call.getString("style") ?? "light"
        DispatchQueue.main.async {
            switch kind {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            call.resolve()
        }
    }
}
