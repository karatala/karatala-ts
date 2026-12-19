@objc(NativeSettingsPlugin)
public class NativeSettingsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeSettingsPlugin"
    public let jsName = "NativeSettings"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "readSettings", returnType: CAPPluginReturnPromise), CAPPluginMethod(name: "writeSettings", returnType: CAPPluginReturnPromise)]
    private func settingsURL() throws -> URL {
        let root = try NativeProfileStorage.current()
        return root.appendingPathComponent("settings.json")
    }
    private func readValues() throws -> [String: String]? {
        let primary = try self.settingsURL()
        var damaged = false
        for url in [primary, primary.appendingPathExtension("backup")] {
            guard let data = try NativeProfileStorage.read(url) else { continue }
            do {
                let document = try JSONSerialization.jsonObject(with: data) as? [String: Any]
                if document?["version"] as? Int == 1, let values = document?["values"] as? [String: String], values.keys.allSatisfy({ $0.hasPrefix("__SETTING_PREFIX__") }) { return values }
            } catch { }
            damaged = true
        }
        if damaged { throw NSError(domain: "__APP__Settings", code: 1) }
        return nil
    }
    @objc func readSettings(_ call: CAPPluginCall) {
        do {
            let values = try self.readValues()
            call.resolve(["values": values.map { $0 as Any } ?? NSNull()])
        } catch { call.reject("Cannot read application settings. Restore access to the selected profile folder or restore settings.json.backup.") }
    }
    @objc func writeSettings(_ call: CAPPluginCall) {
        guard let values = call.getObject("values") as? [String: String], values.keys.allSatisfy({ $0.hasPrefix("__SETTING_PREFIX__") }) else { call.reject("Invalid settings values. Restart __APP__ and try again."); return }
        do {
            let primary = try self.settingsURL()
            if let previous = try self.readValues() {
                let backup = try JSONSerialization.data(withJSONObject: ["version": 1, "values": previous], options: [.prettyPrinted, .sortedKeys])
                try NativeProfileStorage.write(backup, to: primary.appendingPathExtension("backup"))
            }
            let data = try JSONSerialization.data(withJSONObject: ["version": 1, "values": values], options: [.prettyPrinted, .sortedKeys])
            try NativeProfileStorage.write(data, to: primary)
            call.resolve()
        } catch { call.reject("Cannot save application settings. Free some storage space or restore access to the selected profile folder, then reopen __APP__.") }
    }
}
