import UniformTypeIdentifiers
import CryptoKit

final class NativeProfileStorage {
    private static let markerName = "__ID__-profile.json"
    private static let defaults = UserDefaults.standard
    private static var activeRoot: URL?
    private static var scopedURL: URL?
    private static var scopeHeld = false
    private static var location: [String: Any]? { return self.defaults.dictionary(forKey: "__ID__.profile-location") }
    private static var identity: String? { return self.location?["id"] as? String ?? self.defaults.string(forKey: "__ID__.profile-id") }
    static var configured: Bool { return self.identity != nil }
    static var isInternal: Bool { return self.location?["internal"] as? Bool == true }

    static func failure(_ text: String) -> Error { return NSError(domain: "__APP__Profile", code: 1, userInfo: [NSLocalizedDescriptionKey: text]) }
    static func normalizedPath(_ url: URL) -> String {
        var path = url.path
        while path.count > 1 && path.hasSuffix("/") { path.removeLast() }
        return path
    }
    static func coordinate<Value>(_ url: URL, writing: NSFileCoordinator.WritingOptions? = nil, action: @escaping (URL) throws -> Value) throws -> Value {
        var result: Result<Value, Error>?
        var coordinationError: NSError?
        let accessor: (URL) -> Void = { location in result = Result { try action(location) } }
        let coordinator = NSFileCoordinator()
        if let options = writing { coordinator.coordinate(writingItemAt: url, options: options, error: &coordinationError, byAccessor: accessor) }
        else { coordinator.coordinate(readingItemAt: url, options: [], error: &coordinationError, byAccessor: accessor) }
        if let error = coordinationError { throw error }
        guard let completed = result else { throw self.failure("Cannot access the profile folder. Select it again and allow reading and writing.") }
        return try completed.get()
    }
    static func read(_ url: URL) throws -> Data? {
        do { return try self.coordinate(url) { try Data(contentsOf: $0) } }
        catch let error as NSError where error.domain == NSCocoaErrorDomain && [NSFileNoSuchFileError, NSFileReadNoSuchFileError].contains(error.code) { return nil }
    }
    static func directories(_ url: URL) throws -> [URL] {
        do {
            return try self.coordinate(url) { location in
                try FileManager.default.contentsOfDirectory(at: location, includingPropertiesForKeys: [.isDirectoryKey]).filter { try $0.resourceValues(forKeys: [.isDirectoryKey]).isDirectory == true }
            }
        } catch let error as NSError where error.domain == NSCocoaErrorDomain && [NSFileNoSuchFileError, NSFileReadNoSuchFileError].contains(error.code) { return [] }
    }
    static func has(_ url: URL) throws -> Bool {
        do {
            return try self.coordinate(url.deletingLastPathComponent()) { parent in
                var directory: ObjCBool = false
                return FileManager.default.fileExists(atPath: parent.appendingPathComponent(url.lastPathComponent).path, isDirectory: &directory) && !directory.boolValue
            }
        } catch let error as NSError where error.domain == NSCocoaErrorDomain && [NSFileNoSuchFileError, NSFileReadNoSuchFileError].contains(error.code) { return false }
    }
    static func write(_ data: Data, to target: URL) throws { try self.write(data, to: target, in: self.current()) }
    static func write(_ data: Data, to target: URL, in root: URL) throws {
        let rootPath = self.normalizedPath(root)
        guard self.normalizedPath(target).hasPrefix(rootPath + "/"), self.normalizedPath(target.resolvingSymlinksInPath()) == self.normalizedPath(target) else { throw self.failure("Cannot save outside the selected profile folder. Restore a local copy without symbolic links.") }
        let relativeParent = target.deletingLastPathComponent().pathComponents.dropFirst(root.pathComponents.count).joined(separator: "/")
        try self.coordinate(root, writing: []) { location in
            let parent = relativeParent.isEmpty ? location : location.appendingPathComponent(relativeParent, isDirectory: true)
            try FileManager.default.createDirectory(at: parent, withIntermediateDirectories: true)
        }
        try self.coordinate(target, writing: .forReplacing) { location in
            var directory: ObjCBool = false
            if FileManager.default.fileExists(atPath: location.path, isDirectory: &directory) {
                if directory.boolValue { throw self.failure("A profile file has been replaced by a folder. Restore the original file and try again.") }
                if target != root.appendingPathComponent(self.markerName), try Data(contentsOf: location) == data { return }
            }
            try data.write(to: location, options: .atomic)
            if try Data(contentsOf: location) != data { throw self.failure("Cannot verify the saved profile file. Free some space and try again.") }
        }
    }
    private static func marker(in root: URL) throws -> [String: Any]? {
        guard let data = try self.read(root.appendingPathComponent(self.markerName)) else { return nil }
        do {
            guard let marker = try JSONSerialization.jsonObject(with: data) as? [String: Any], marker["format"] as? String == "__ID__-profile", marker["version"] as? Int == 1, let identity = marker["id"] as? String, !identity.isEmpty, let state = marker["state"] as? String, ["copying", "ready"].contains(state) else { throw self.failure("Invalid profile") }
            return marker
        } catch { throw self.failure("Cannot read this profile folder. Select a __APP__ profile or restore a complete saved copy.") }
    }
    private static func internalRoot() throws -> URL {
        return try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true).resolvingSymlinksInPath().appendingPathComponent("__APP__", isDirectory: true)
    }
    private static func readyMarker(_ id: String) throws -> Data {
        return try JSONSerialization.data(withJSONObject: ["format": "__ID__-profile", "version": 1, "id": id, "state": "ready"])
    }
    private static func verify(_ root: URL, identity: String?) throws {
        let marker = try self.marker(in: root)
        guard let identity = identity, marker?["state"] as? String == "ready", marker?["id"] as? String == identity, FileManager.default.isWritableFile(atPath: root.path) else { throw self.failure("Restore access to the original profile folder and reopen __APP__.") }
    }
    private static func activate(_ root: URL, scope: URL?) {
        if self.scopeHeld { self.scopedURL?.stopAccessingSecurityScopedResource() }
        self.activeRoot = root
        self.scopedURL = scope
        self.scopeHeld = scope != nil
    }
    static func useInternal() throws {
        let root = try self.internalRoot()
        guard self.normalizedPath(root.resolvingSymlinksInPath()) == self.normalizedPath(root) else { throw self.failure("Cannot open internal storage through a symbolic link. Restore the original storage folder.") }
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        let marker = try self.marker(in: root)
        let id = marker?["id"] as? String ?? "internal-" + String(Int64(Date().timeIntervalSince1970 * 1000))
        if marker == nil { try self.write(self.readyMarker(id), to: root.appendingPathComponent(self.markerName), in: root) }
        try self.verify(root, identity: id)
        self.defaults.set(["internal": true, "id": id], forKey: "__ID__.profile-location")
        guard self.defaults.synchronize() else { throw self.failure("Cannot remember internal storage. Free some space and try again.") }
        self.activate(root, scope: nil)
    }
    private static func openBookmark(_ location: [String: Any]) throws -> (root: URL, scope: URL, location: [String: Any]) {
        guard let bookmark = location["bookmark"] as? Data else { throw self.failure("Choose where to store your __APP__ profile.") }
        var stale = false
        let url = try URL(resolvingBookmarkData: bookmark, options: [], relativeTo: nil, bookmarkDataIsStale: &stale)
        guard url.startAccessingSecurityScopedResource() else { throw self.failure("Restore access to the profile folder by selecting it again.") }
        do {
            let parent = url.resolvingSymlinksInPath()
            let root = (location["child"] as? String).map { parent.appendingPathComponent($0, isDirectory: true) } ?? parent
            guard self.normalizedPath(root.resolvingSymlinksInPath()) == self.normalizedPath(root) else { throw self.failure("Select a local profile folder without symbolic links.") }
            try self.verify(root, identity: location["id"] as? String)
            var refreshed = location
            if stale { refreshed["bookmark"] = try url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil) }
            return (root, url, refreshed)
        } catch { url.stopAccessingSecurityScopedResource(); throw error }
    }
    static func activatePending() -> Bool {
        guard let pending = self.defaults.dictionary(forKey: "__ID__.profile-next") else { return true }
        guard let opened = try? self.openBookmark(pending) else {
            self.defaults.removeObject(forKey: "__ID__.profile-next")
            return false
        }
        self.defaults.set(opened.location, forKey: "__ID__.profile-location")
        self.defaults.removeObject(forKey: "__ID__.profile-next")
        self.activate(opened.root, scope: opened.scope)
        return true
    }
    static func current() throws -> URL {
        if let root = self.activeRoot {
            try self.verify(root, identity: self.identity)
            return root
        }
        if self.isInternal {
            let root = try self.internalRoot()
            try self.verify(root, identity: self.identity)
            self.activate(root, scope: nil)
            return root
        }
        var saved = self.location ?? [:]
        if saved.isEmpty {
            saved["bookmark"] = self.defaults.data(forKey: "__ID__.profile-bookmark")
            saved["id"] = self.identity
        }
        let opened = try self.openBookmark(saved)
        self.defaults.set(opened.location, forKey: "__ID__.profile-location")
        self.activate(opened.root, scope: opened.scope)
        return opened.root
    }
    static func checkAccess() throws {
        let root = try self.current()
        guard try self.marker(in: root)?["state"] as? String == "ready", FileManager.default.isWritableFile(atPath: root.path) else { throw self.failure("Restore access to the profile folder by selecting it again.") }
        _ = try self.coordinate(root) { try FileManager.default.contentsOfDirectory(atPath: $0.path) }
    }
    private static func importedSettings(in root: URL) throws -> Data? {
        for name in ["settings.json", "settings.json.backup"] {
            guard let data = try self.read(root.appendingPathComponent(name)) else { continue }
            if let settings = try? JSONSerialization.jsonObject(with: data) as? [String: Any], settings["version"] as? Int == 1, let values = settings["values"] as? [String: String], !values.isEmpty, values.keys.allSatisfy({ $0.hasPrefix("__SETTING_PREFIX__") }) { return data }
        }
        return nil
    }
    static func select(_ url: URL) throws {
        let held = url.startAccessingSecurityScopedResource()
        guard held else { throw self.failure("Allow access to the selected folder and select it again.") }
        var accepted = false
        defer { if held && !accepted { url.stopAccessingSecurityScopedResource() } }
        let root = url.resolvingSymlinksInPath()
        let home = self.normalizedPath(URL(fileURLWithPath: NSHomeDirectory()).resolvingSymlinksInPath())
        guard root.isFileURL, self.normalizedPath(root) != home, !self.normalizedPath(root).hasPrefix(home + "/") else { throw self.failure("Choose a folder outside __APP__'s private storage so the profile is kept separately from the application.") }
        var marker = try self.marker(in: root)
        let previousIdentity = self.identity
        if let previous = previousIdentity, marker?["id"] as? String != previous { throw self.failure("Select your previous __APP__ profile folder or a complete copy of it. This folder belongs to a different profile.") }
        let installation = self.defaults.string(forKey: "__ID__.profile-installation") ?? String(Int64(Date().timeIntervalSince1970 * 1000))
        self.defaults.set(installation, forKey: "__ID__.profile-installation")
        guard self.defaults.synchronize() else { throw self.failure("Cannot prepare the profile transfer. Free some space and select the folder again.") }
        let legacy = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true).resolvingSymlinksInPath().appendingPathComponent("__APP__", isDirectory: true)
        let oldFiles = FileManager.default.fileExists(atPath: legacy.path) ? try FileManager.default.contentsOfDirectory(at: legacy, includingPropertiesForKeys: nil) : []
        if marker == nil {
            let contents = try self.coordinate(root) { try FileManager.default.contentsOfDirectory(atPath: $0.path) }
            if !contents.isEmpty {
                guard oldFiles.isEmpty, let settings = try self.importedSettings(in: root) else { throw self.failure("This folder is not empty. Select an empty folder, for example __APP__-new, to transfer the current profile without replacing files.") }
                let identity = SHA256.hash(data: Data(root.absoluteString.utf8) + settings).map { String(format: "%02x", $0) }.joined()
                marker = ["format": "__ID__-profile", "version": 1, "id": "imported-" + identity, "state": "ready"]
            } else { marker = ["format": "__ID__-profile", "version": 1, "id": installation, "state": "copying"] }
            try self.write(try JSONSerialization.data(withJSONObject: marker!), to: root.appendingPathComponent(self.markerName), in: root)
        } else if !oldFiles.isEmpty && marker?["id"] as? String != installation && previousIdentity == nil {
            throw self.failure("This folder contains another profile. Select an empty folder, for example __APP__-new, to transfer the current profile without replacing files.")
        }
        if marker?["state"] as? String == "copying" {
            guard marker?["transfer"] as? Bool != true else { throw self.failure("This copy is incomplete. Open the original profile and repeat the transfer.") }
            guard marker?["id"] as? String == installation else { throw self.failure("This folder has an unfinished transfer from another installation. Finish it first or select another empty folder.") }
            if !oldFiles.isEmpty { try self.copyLegacy(legacy, sourceRoot: legacy, destination: root) }
            marker?["state"] = "ready"
        }
        try self.write(try JSONSerialization.data(withJSONObject: marker!), to: root.appendingPathComponent(self.markerName), in: root)
        let sameFolder = self.defaults.string(forKey: "__ID__.profile-url") == root.absoluteString
        let migrated = sameFolder && self.defaults.bool(forKey: "__ID__.profile-webview-migrated")
        let bookmark = try url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil)
        self.defaults.set(["bookmark": bookmark, "id": marker!["id"]!], forKey: "__ID__.profile-location")
        self.defaults.set(root.absoluteString, forKey: "__ID__.profile-url")
        self.defaults.set(migrated, forKey: "__ID__.profile-webview-migrated")
        guard self.defaults.synchronize() else { throw self.failure("Cannot remember the selected folder. Reopen __APP__ and select the same folder again.") }
        self.activate(root, scope: url)
        accepted = true
    }
    private static func copyLegacy(_ source: URL, sourceRoot: URL, destination: URL) throws {
        let rootPath = self.normalizedPath(sourceRoot)
        let sourcePath = self.normalizedPath(source)
        if sourcePath == rootPath + "/" + self.markerName { return }
        guard self.normalizedPath(source.resolvingSymlinksInPath()) == sourcePath, sourcePath == rootPath || sourcePath.hasPrefix(rootPath + "/") else { throw self.failure("The previous profile contains symbolic links. Keep it and select a complete local copy without links.") }
        if try source.resourceValues(forKeys: [.isDirectoryKey]).isDirectory == true {
            for child in try FileManager.default.contentsOfDirectory(at: source, includingPropertiesForKeys: nil) { try self.copyLegacy(child, sourceRoot: sourceRoot, destination: destination) }
        } else {
            let relative = source.pathComponents.dropFirst(sourceRoot.pathComponents.count).joined(separator: "/")
            let target = destination.appendingPathComponent(relative)
            let data = try Data(contentsOf: source)
            if let existing = try self.read(target) {
                guard existing == data else { throw self.failure("The destination contains a different file from the unfinished transfer. Keep both folders and select another empty folder.") }
            } else { try self.write(data, to: target, in: destination) }
        }
    }
    private static let transferRoots = Set([__TRANSFER_ROOTS__])
    private static func transferable(_ name: String) -> Bool {
        return self.transferRoots.contains(name) || name.range(of: "^profile-conflicts(-[0-9]+)?$", options: .regularExpression) != nil
    }
    private static func relativeFile(_ path: String, in root: URL) throws -> URL {
        let parts = path.split(separator: "/", omittingEmptySubsequences: false)
        let first = parts.first.map(String.init)?.replacingOccurrences(of: "\\.__ID__-old-[0-9]+$", with: "", options: .regularExpression)
        guard path.count <= 1024, let first = first, self.transferable(first), parts.allSatisfy({ !$0.isEmpty && $0 != "." && $0 != ".." && !$0.hasSuffix(".") && !$0.hasSuffix(" ") && $0.rangeOfCharacter(from: CharacterSet(charactersIn: "\\:<>\"|?*").union(.controlCharacters)) == nil }) else { throw self.failure("Cannot copy an invalid profile file. Select the folders again.") }
        let file = root.appendingPathComponent(path)
        guard self.normalizedPath(file.resolvingSymlinksInPath()) == self.normalizedPath(file) else { throw self.failure("Cannot copy a profile through a symbolic link. Select a local profile folder.") }
        return file
    }
    private static func digest(_ file: URL) throws -> String {
        return try self.coordinate(file) { location in
            let input = try FileHandle(forReadingFrom: location)
            defer { input.closeFile() }
            var hash = SHA256()
            while let data = try input.read(upToCount: 65536), !data.isEmpty { hash.update(data: data) }
            return hash.finalize().map { String(format: "%02x", $0) }.joined()
        }
    }
    static func inventory(_ root: URL, metadata: Bool) throws -> [[String: String]] {
        var files: [[String: String]] = []
        func visit(_ directory: URL, prefix: String) throws {
            let contents = try self.coordinate(directory) { try FileManager.default.contentsOfDirectory(at: $0, includingPropertiesForKeys: [.isDirectoryKey, .isRegularFileKey, .isSymbolicLinkKey]) }
            let names = Set(contents.map(\.lastPathComponent))
            var entries: [String: URL] = [:]
            var generations: [String: Int] = [:]
            for file in contents {
                let name = file.lastPathComponent
                if name.range(of: "\\.__ID__-write-[0-9]+$", options: .regularExpression) != nil { continue }
                if let range = name.range(of: "\\.__ID__-old-[0-9]+$", options: .regularExpression), let generation = Int(name[range].dropFirst(".__ID__-old-".count)) {
                    let base = String(name[..<range.lowerBound])
                    if !names.contains(base) && generation > (generations[base] ?? -1) { generations[base] = generation; entries[base] = file }
                } else { entries[name] = file }
            }
            for (name, file) in entries {
                if prefix.isEmpty && !self.transferable(name) { continue }
                let path = prefix + name
                _ = try self.relativeFile(path, in: root)
                let values = try file.resourceValues(forKeys: [.isDirectoryKey, .isRegularFileKey, .isSymbolicLinkKey])
                guard values.isSymbolicLink != true else { throw self.failure("Cannot copy a profile through a symbolic link. Select a local profile folder.") }
                if values.isDirectory == true {
                    if prefix.isEmpty, try self.has(file.appendingPathComponent(self.markerName)) { continue }
                    try visit(file, prefix: path + "/")
                } else if values.isRegularFile == true {
                    var entry = ["path": path]
                    if name != file.lastPathComponent { entry["storedPath"] = prefix + file.lastPathComponent }
                    if metadata && (path == "settings.json" || path == "settings.json.backup" || path.range(of: "^(__METADATA__)$", options: .regularExpression) != nil) {
                        guard let data = try self.read(file), let text = String(data: data, encoding: .utf8) else { throw self.failure("Cannot read profile metadata. Restore a complete profile copy and try again.") }
                        entry["text"] = text
                        entry["hash"] = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
                    } else { entry["hash"] = try self.digest(file) }
                    files.append(entry)
                }
            }
        }
        try visit(root, prefix: "")
        return files
    }
    static func checkMergeFolder(_ root: URL) throws {
        if let marker = try self.marker(in: root) {
            if marker["state"] as? String == "ready" { return }
        } else if try self.importedSettings(in: root) != nil || self.coordinate(root, action: { try FileManager.default.contentsOfDirectory(atPath: $0.path).isEmpty }) { return }
        throw self.failure("Cannot merge this folder. Select a complete __APP__ profile or an empty folder, for example Documents/__APP__.")
    }
    static func transfer(to parent: URL, scope: URL, mode: String, files: [[String: Any]], settings: [String: Any]?, texts: [[String: Any]]) throws -> String {
        let source = try self.current()
        guard let id = try self.marker(in: source)?["id"] as? String else { throw self.failure("Cannot identify the current profile. Reopen __APP__ and try again.") }
        let base = mode == "backup" ? "__APP__-backup" : "__APP__"
        let destination = try self.coordinate(parent, writing: []) { location in
            let occupied = Set(try FileManager.default.contentsOfDirectory(atPath: location.path).map { $0.precomposedStringWithCanonicalMapping.lowercased() })
            var name = base
            var sequence = 2
            while occupied.contains(name.lowercased()) { name = "\(base)-\(sequence)"; sequence += 1 }
            try FileManager.default.createDirectory(at: location.appendingPathComponent(name, isDirectory: true), withIntermediateDirectories: false)
            return parent.appendingPathComponent(name, isDirectory: true)
        }
        let marker = destination.appendingPathComponent(self.markerName)
        try self.write(JSONSerialization.data(withJSONObject: ["format": "__ID__-profile", "version": 1, "id": id, "state": "copying", "transfer": true]), to: marker, in: destination)
        for file in files {
            guard let side = file["side"] as? String, side == "current" || (side == "selected" && mode == "merge"), let path = file["path"] as? String, let target = file["target"] as? String, let hash = file["hash"] as? String, hash.range(of: "^[a-f0-9]{64}$", options: .regularExpression) != nil else { throw self.failure("Cannot use a file outside the selected profiles. Select the folders again.") }
            let input = try self.relativeFile(file["storedPath"] as? String ?? path, in: side == "current" ? source : parent)
            let output = try self.relativeFile(target, in: destination)
            try self.coordinate(output.deletingLastPathComponent(), writing: []) { try FileManager.default.createDirectory(at: $0, withIntermediateDirectories: true) }
            try self.coordinate(input) { location in
                try self.coordinate(output, writing: []) { try FileManager.default.copyItem(at: location, to: $0) }
            }
            guard try self.digest(output) == hash else { throw self.failure("Cannot verify the profile copy. A file changed or the destination is full. Select the folders again and retry.") }
        }
        if let values = settings { try self.write(JSONSerialization.data(withJSONObject: ["version": 1, "values": values]), to: destination.appendingPathComponent("settings.json"), in: destination) }
        for entry in texts {
            guard mode == "merge", let target = entry["target"] as? String, let text = entry["text"] as? String else { throw self.failure("Cannot use a file outside the selected profiles. Select the folders again.") }
            let output = try self.relativeFile(target, in: destination)
            guard try !self.has(output) else { throw self.failure("Two files have the same destination name. Select the original profiles and try again.") }
            try self.write(Data(text.utf8), to: output, in: destination)
        }
        try self.write(self.readyMarker(id), to: marker, in: destination)
        try self.verify(destination, identity: id)
        if mode != "backup" {
            let bookmark = try scope.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil)
            self.defaults.set(["bookmark": bookmark, "id": id, "child": destination.lastPathComponent], forKey: "__ID__.profile-next")
            guard self.defaults.synchronize() else { throw self.failure("The copy is complete but __APP__ could not remember it. Reopen __APP__ and select the new profile folder.") }
        }
        return destination.lastPathComponent
    }
    static var migrationRequired: Bool { return !self.defaults.bool(forKey: "__ID__.profile-webview-migrated") }
    static func completeMigration() throws {
        self.defaults.set(true, forKey: "__ID__.profile-webview-migrated")
        guard self.defaults.synchronize() else { throw self.failure("Cannot finish the profile transfer. Reopen __APP__ to retry; keep the selected folder.") }
    }
}

@objc(NativeProfilePlugin)
public class NativeProfilePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    public let identifier = "NativeProfilePlugin"
    public let jsName = "NativeProfile"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initializeProfile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "useInternalProfile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "chooseProfile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "chooseTransferFolder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "inspectTransfer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishTransfer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discardTransfer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "completeMigration", returnType: CAPPluginReturnPromise)
    ]
    private var selectionCall: CAPPluginCall?
    private var selectionMode: String?
    private var destination: (root: URL, scope: URL, mode: String)?
    private var inspected: [String: [String: String]] = [:]
    private let profileQueue = DispatchQueue(label: "__ID__.profile", qos: .userInitiated)
    private func status() throws -> [String: Any] {
        try NativeProfileStorage.checkAccess()
        let root = try NativeProfileStorage.current()
        return ["ready": true, "configured": true, "internal": NativeProfileStorage.isInternal, "name": NativeProfileStorage.isInternal ? "" : root.lastPathComponent, "migrationRequired": NativeProfileStorage.migrationRequired]
    }
    @objc func initializeProfile(_ call: CAPPluginCall) {
        self.profileQueue.async {
            let opened = NativeProfileStorage.activatePending()
            var status = (try? self.status()) ?? ["ready": false, "configured": NativeProfileStorage.configured]
            if !opened { status["notice"] = "Cannot open the new data folder. Restore access to it or repeat the transfer from the previous folder." }
            call.resolve(status)
        }
    }
    @objc func useInternalProfile(_ call: CAPPluginCall) {
        self.profileQueue.async {
            do { try NativeProfileStorage.useInternal(); call.resolve(try self.status()) }
            catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func chooseProfile(_ call: CAPPluginCall) {
        self.openPicker(call, mode: nil)
    }
    @objc func chooseTransferFolder(_ call: CAPPluginCall) {
        guard let mode = call.getString("mode"), ["move", "merge", "backup"].contains(mode) else { call.reject("Choose Move, Merge or Back up and try again."); return }
        self.openPicker(call, mode: mode)
    }
    private func openPicker(_ call: CAPPluginCall, mode: String?) {
        DispatchQueue.main.async {
            guard self.selectionCall == nil, let controller = self.bridge?.viewController, controller.presentedViewController == nil else { call.reject("Finish the open folder selector and try again."); return }
            self.selectionCall = call
            self.selectionMode = mode
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder], asCopy: false)
            picker.allowsMultipleSelection = false
            picker.delegate = self
            controller.present(picker, animated: true)
        }
    }
    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        self.selectionCall?.resolve(["ready": false, "chosen": false])
        self.selectionCall = nil
        self.selectionMode = nil
    }
    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let call = self.selectionCall else { return }
        let mode = self.selectionMode
        self.selectionCall = nil
        self.selectionMode = nil
        guard let url = urls.first else { call.resolve(["ready": false, "chosen": false]); return }
        self.profileQueue.async {
            do {
                if let mode = mode {
                    self.releaseDestination()
                    let root = url.resolvingSymlinksInPath()
                    let home = URL(fileURLWithPath: NSHomeDirectory()).resolvingSymlinksInPath().path
                    guard root.isFileURL, root.path != home, !root.path.hasPrefix(home + "/"), url.startAccessingSecurityScopedResource() else { throw NativeProfileStorage.failure("Choose a writable folder outside __APP__, for example Documents/__APP__.") }
                    self.destination = (root, url, mode)
                    call.resolve(["chosen": true, "name": root.lastPathComponent])
                } else {
                    try NativeProfileStorage.select(url)
                    call.resolve(try self.status())
                }
            }
            catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func inspectTransfer(_ call: CAPPluginCall) {
        self.profileQueue.async {
            do {
                guard let destination = self.destination else { throw NativeProfileStorage.failure("Select a destination folder first.") }
                let merge = destination.mode == "merge"
                if merge { try NativeProfileStorage.checkMergeFolder(destination.root) }
                let current = try NativeProfileStorage.inventory(NativeProfileStorage.current(), metadata: merge)
                let selected = merge ? try NativeProfileStorage.inventory(destination.root, metadata: true) : []
                self.inspected = [:]
                for file in current { self.inspected["current/" + file["path"]!] = file }
                for file in selected { self.inspected["selected/" + file["path"]!] = file }
                call.resolve(["current": current.map { $0.filter { $0.key != "storedPath" } }, "selected": selected.map { $0.filter { $0.key != "storedPath" } }])
            } catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func finishTransfer(_ call: CAPPluginCall) {
        self.profileQueue.async {
            defer { self.releaseDestination() }
            do {
                guard let destination = self.destination, let files = call.getArray("files") as? [[String: Any]] else { throw NativeProfileStorage.failure("Select a destination folder and review the transfer again.") }
                let verified = try files.map { file -> [String: Any] in
                    guard let side = file["side"] as? String, let path = file["path"] as? String, let inspected = self.inspected[side + "/" + path], file["hash"] as? String == inspected["hash"] else { throw NativeProfileStorage.failure("A profile file was not reviewed. Select the folders and inspect them again.") }
                    var entry = file
                    entry["storedPath"] = inspected["storedPath"]
                    return entry
                }
                let name = try NativeProfileStorage.transfer(to: destination.root, scope: destination.scope, mode: destination.mode, files: verified, settings: call.getObject("settings"), texts: call.getArray("texts") as? [[String: Any]] ?? [])
                call.resolve(["name": name])
            } catch { call.reject(error.localizedDescription) }
        }
    }
    private func releaseDestination() {
        self.destination?.scope.stopAccessingSecurityScopedResource()
        self.destination = nil
        self.inspected = [:]
    }
    @objc func discardTransfer(_ call: CAPPluginCall) {
        self.profileQueue.async { self.releaseDestination(); call.resolve() }
    }
    @objc func completeMigration(_ call: CAPPluginCall) {
        do { try NativeProfileStorage.completeMigration(); call.resolve() }
        catch { call.reject(error.localizedDescription) }
    }
}
