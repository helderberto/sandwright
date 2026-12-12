// sandwright Notifier: posts one notification, then exits.
// Usage: sandwright-notifier <title> <body> [url]
// Launched by a click on its notification, with no arguments, it opens the url.
import AppKit
import UserNotifications

final class Notifier: NSObject, NSApplicationDelegate, UNUserNotificationCenterDelegate {
  func applicationDidFinishLaunching(_ notification: Notification) {
    let center = UNUserNotificationCenter.current()
    center.delegate = self
    DispatchQueue.main.asyncAfter(deadline: .now() + 60) { exit(0) }
    let args = Array(CommandLine.arguments.dropFirst())
    guard args.count >= 2 else { return }
    let content = UNMutableNotificationContent()
    content.title = args[0]
    content.body = args[1]
    if args.count > 2 {
      content.userInfo = ["url": args[2]]
    }
    center.requestAuthorization(options: [.alert, .sound]) { granted, error in
      guard granted else {
        FileHandle.standardError.write(Data("not allowed: \(error?.localizedDescription ?? "denied")\n".utf8))
        exit(1)
      }
      let request = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
      center.add(request) { error in exit(error == nil ? 0 : 1) }
    }
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    if let link = response.notification.request.content.userInfo["url"] as? String,
       let url = URL(string: link) {
      NSWorkspace.shared.open(url)
    }
    completionHandler()
    exit(0)
  }
}

let app = NSApplication.shared
let notifier = Notifier()
app.delegate = notifier
app.setActivationPolicy(.accessory)
app.run()
