package __PACKAGE__;

import android.content.ContentResolver;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.Settings;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

public final class ProfileStorage {
    private static final String markerName = "__ID__-profile.json";
    // With perDevice the chosen folder can hold the profiles of several devices, for example "__APP__-Pixel 9" and "__APP__-Galaxy Tab",
    // beside other files. Each device then writes only its own profile. Without it the chosen folder itself is the profile.
    private static final boolean perDevice = __PER_DEVICE__;
    // Old copies beyond the newest ones go into a subfolder (true) or are removed (false).
    private static final boolean keepAllOldCopies = __KEEP_ALL_OLD_COPIES__;
    // With a name, for example ".old", a replaced file moves into this one folder in the profile root, with the same relative path and the
    // time in its name. Then no old copy stays beside the file, and keepAllOldCopies is not used.
    private static final String oldFolderName = "__OLD_FOLDER__";
    // Settings keep their previous version in settings.json.backup, and the other names keep their own earlier versions, so they need no dated copies.
    private static final Set<String> noOldCopies = new HashSet<>(Arrays.asList(__NO_OLD_COPIES__));
    private static final boolean localOnly = __LOCAL_ONLY__;
    private static ProfileStorage active;
    // File reads run in parallel. All writes, renames and folder creation run one at a time on the writer thread,
    // so a large project save does not stop the reading of the file list.
    static final ExecutorService readers = Executors.newFixedThreadPool(4);
    static final ExecutorService writer = Executors.newSingleThreadExecutor();
    final Context context;
    private final Uri tree;
    final Uri root;
    final ContentResolver resolver;
    // Folder locations by relative path, for example "projects/My song". A folder lookup in SAF lists all files of its parent,
    // so without this cache every file operation listed the profile root and the projects folder again.
    final ConcurrentHashMap<String, Uri> folders = new ConcurrentHashMap<>();

    static final class Document {
        final Uri uri;
        final String name;
        final boolean directory;
        final long size;
        Document(Uri uri, String name, boolean directory, long size) { this.uri = uri; this.name = name; this.directory = directory; this.size = size; }
    }
    private interface Action<Value> { Value run() throws Exception; }
    // A cached folder can become invalid when another application moves it. Then clear the cache and try once more.
    private <Value> Value withFolderCache(Action<Value> action) throws Exception {
        try { return action.run(); }
        catch (Exception error) {
            if (this.folders.isEmpty()) throw error;
            this.folders.clear();
            return action.run();
        }
    }

    private ProfileStorage(Context context, Uri tree, Uri root) {
        this.context = context.getApplicationContext();
        this.tree = tree;
        this.root = root;
        this.resolver = this.context.getContentResolver();
    }
    static ProfileStorage external(Context context, Uri tree) {
        return new ProfileStorage(context, tree, DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree)));
    }
    static ProfileStorage internal(Context context) throws Exception {
        return new ProfileStorage(context, null, Uri.fromFile(new File(context.getFilesDir().getCanonicalFile(), "__APP__")));
    }
    /** Names this phone and this application without the phone's own identifier. The name stays the same after a new installation. */
    static String deviceKey(Context context) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        digest.update((context.getPackageName() + ":" + Settings.Secure.getString(context.getContentResolver(), Settings.Secure.ANDROID_ID)).getBytes(StandardCharsets.UTF_8));
        return digestHex(digest).substring(0, 32);
    }
    private JSONObject signed(JSONObject marker) throws Exception { return perDevice ? marker.put("device", deviceKey(this.context)) : marker; }
    private static String deviceFolderName() {
        String model = android.os.Build.MODEL == null ? "" : android.os.Build.MODEL.replaceAll("[^A-Za-z0-9 _-]", "").trim();
        return model.isEmpty() ? "__APP__" : "__APP__-" + (model.length() > 60 ? model.substring(0, 60).trim() : model);
    }
    private static String installation(Context context) throws Exception { return Long.toHexString(context.getPackageManager().getPackageInfo(context.getPackageName(), 0).firstInstallTime); }
    static SharedPreferences preferences(Context context) { return context.getSharedPreferences("__ID__-profile-location", Context.MODE_PRIVATE); }
    static boolean configured(Context context) { return preferences(context).contains("profile-id"); }
    boolean isInternal() { return this.tree == null; }
    String name() throws Exception {
        if (this.isInternal()) return "";
        try (Cursor cursor = this.resolver.query(this.root, new String[] { DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            return cursor != null && cursor.moveToFirst() ? cursor.getString(0) : "__APP__";
        }
    }
    static synchronized void useInternal(Context context) throws Exception {
        ProfileStorage candidate = internal(context);
        File folder = candidate.localFile(candidate.root);
        if (!folder.isDirectory() && !folder.mkdirs()) throw new Exception("Cannot create internal storage. Free some space and try again.");
        JSONObject marker = candidate.read(markerName) == null ? null : candidate.marker();
        if (marker == null) {
            String id = "internal-" + installation(context);
            candidate.write(markerName, readyMarker(id).toString(2).getBytes(StandardCharsets.UTF_8));
            marker = candidate.marker();
        }
        candidate.checkAccess(marker.getString("id"));
        SharedPreferences saved = preferences(context);
        if (!saved.edit().remove("tree").remove("root-id").putBoolean("internal", true).putString("profile-id", marker.getString("id")).commit()) throw new Exception("Cannot remember internal storage. Free some space and try again.");
        active = candidate;
    }
    private static JSONObject readyMarker(String id) throws Exception {
        return new JSONObject().put("format", "__ID__-profile").put("version", 1).put("id", id).put("state", "ready");
    }
    static synchronized boolean activatePending(Context context) throws Exception {
        SharedPreferences saved = preferences(context);
        String nextTree = saved.getString("next-tree", null);
        if (nextTree == null) return true;
        Uri tree = Uri.parse(nextTree);
        String rootId = saved.getString("next-root-id", null);
        String id = saved.getString("next-id", null);
        ProfileStorage candidate = new ProfileStorage(context, tree, DocumentsContract.buildDocumentUriUsingTree(tree, rootId));
        try { candidate.checkAccess(id); }
        catch (Exception failure) {
            if (!saved.edit().remove("next-tree").remove("next-root-id").remove("next-id").commit()) throw failure;
            return false;
        }
        if (!saved.edit().putString("tree", nextTree).putString("root-id", rootId).putString("profile-id", id).putBoolean("internal", false).remove("next-tree").remove("next-root-id").remove("next-id").commit()) throw new Exception("Cannot open the new profile. Free some space and reopen __APP__.");
        active = candidate;
        return true;
    }
    public static synchronized ProfileStorage current(Context context) throws Exception {
        // The profile marker was checked when this profile became active. Reading it again lists the whole profile root,
        // so later calls only check the folder permission.
        if (active != null) { active.checkWritable(); return active; }
        SharedPreferences saved = preferences(context);
        ProfileStorage candidate;
        if (saved.getBoolean("internal", false)) candidate = internal(context);
        else {
            String location = saved.getString("tree", null);
            if (location == null) throw new Exception("Choose where to store your __APP__ profile.");
            Uri tree = Uri.parse(location);
            candidate = new ProfileStorage(context, tree, DocumentsContract.buildDocumentUriUsingTree(tree, saved.getString("root-id", DocumentsContract.getTreeDocumentId(tree))));
        }
        candidate.checkAccess();
        active = candidate;
        return candidate;
    }
    private static final class Found {
        final Uri root;
        final String name;
        final JSONObject marker;
        Found(Uri root, String name, JSONObject marker) { this.root = root; this.name = name; this.marker = marker; }
    }
    /** Profiles directly inside this folder. Backups and incomplete transfers are left out. */
    private List<Found> found() throws Exception {
        List<Found> result = new ArrayList<>();
        for (Document entry : this.children(this.root)) {
            if (!entry.directory || !entry.name.startsWith("__APP__")) continue;
            ProfileStorage profile = new ProfileStorage(this.context, this.tree, entry.uri);
            if (profile.read(markerName) == null) continue;
            JSONObject marker;
            try { marker = profile.marker(); } catch (Exception damaged) { continue; }
            if (!marker.optBoolean("backup") && !marker.optBoolean("transfer")) result.add(new Found(entry.uri, entry.name, marker));
        }
        return result;
    }
    private long modified() throws Exception {
        long latest = 0;
        try (Cursor cursor = this.resolver.query(DocumentsContract.buildChildDocumentsUriUsingTree(this.tree, DocumentsContract.getDocumentId(this.root)), new String[] { DocumentsContract.Document.COLUMN_LAST_MODIFIED }, null, null, null)) {
            while (cursor != null && cursor.moveToNext()) if (!cursor.isNull(0)) latest = Math.max(latest, cursor.getLong(0));
        }
        return latest;
    }
    /**
     * Opens the profile in the chosen folder. In a folder shared by several devices it finds the profile of this device or creates one.
     * Returns null after a profile is open. Returns the found profiles when the person has to choose: then call again with the folder
     * of one of them, or with an empty folder to create a new profile.
     */
    static synchronized JSONArray open(Context context, Uri tree, String folder) throws Exception {
        ProfileStorage chosen = external(context, tree);
        if (!perDevice || chosen.read(markerName) != null) { select(context, tree, chosen.root); return null; }
        List<Found> found = chosen.found();
        if (folder != null && !folder.isEmpty()) {
            for (Found entry : found) if (DocumentsContract.getDocumentId(entry.root).equals(folder)) { select(context, tree, entry.root); return null; }
            throw new Exception("Cannot find the selected data. Select the folder again.");
        }
        String previousIdentity = preferences(context).getString("profile-id", null);
        File[] legacy = new File(context.getFilesDir().getCanonicalFile(), "__APP__").listFiles();
        boolean hasLegacy = legacy != null && legacy.length > 0;
        String installation = installation(context), device = deviceKey(context);
        List<Found> matching = new ArrayList<>();
        for (Found entry : found) {
            String id = entry.marker.getString("id");
            if (previousIdentity != null ? previousIdentity.equals(id) : hasLegacy ? installation.equals(id) : device.equals(entry.marker.optString("device"))) matching.add(entry);
        }
        if (folder == null && matching.size() == 1) { select(context, tree, matching.get(0).root); return null; }
        if (previousIdentity != null && matching.isEmpty()) throw new Exception("Select your previous __APP__ profile folder or a complete copy of it. This folder belongs to a different profile.");
        List<Found> offered = matching.isEmpty() ? found : matching;
        if (folder == null && !offered.isEmpty() && (!matching.isEmpty() || !hasLegacy)) {
            JSONArray choices = new JSONArray();
            for (Found entry : offered) choices.put(new JSONObject().put("folder", DocumentsContract.getDocumentId(entry.root)).put("name", entry.name).put("modified", new ProfileStorage(context, tree, entry.root).modified()));
            return choices;
        }
        if (previousIdentity != null) throw new Exception("Select one of the found folders.");
        select(context, tree, chosen.createFolder(deviceFolderName()).root);
        return null;
    }
    /** The folder to merge from: this folder, or the only other profile inside it. */
    ProfileStorage mergeSource() throws Exception {
        if (!perDevice || this.read(markerName) != null) return this;
        List<ProfileStorage> others = new ArrayList<>();
        for (Found entry : this.found()) if (active == null || !entry.root.equals(active.root)) others.add(new ProfileStorage(this.context, this.tree, entry.root));
        if (others.size() > 1) throw new Exception("This folder has several profiles. Select one of them, for example Documents/__APP__/__APP__-Pixel.");
        return others.isEmpty() ? this : others.get(0);
    }
    private static void select(Context context, Uri tree, Uri root) throws Exception {
        ProfileStorage candidate = new ProfileStorage(context, tree, root);
        SharedPreferences preferences = preferences(context);
        String previousIdentity = preferences.getString("profile-id", null);
        String installation = installation(context);
        byte[] markerBytes = candidate.read(markerName);
        JSONObject marker = markerBytes == null ? null : candidate.marker();
        if (previousIdentity != null && (marker == null || !previousIdentity.equals(marker.optString("id")))) throw new Exception("Select your previous __APP__ profile folder or a complete copy of it. This folder belongs to a different profile.");
        File legacy = new File(context.getFilesDir().getCanonicalFile(), "__APP__");
        File[] oldFiles = legacy.listFiles();
        if (legacy.exists() && (!legacy.isDirectory() || oldFiles == null)) throw new Exception("Cannot read the previous profile folder. Restore access to it and select the destination again.");
        boolean hasLegacy = oldFiles != null && oldFiles.length > 0;
        if (marker == null) {
            if (!candidate.children(candidate.root).isEmpty()) {
                if (hasLegacy) throw new Exception("This folder is not empty. Choose an empty folder, for example Documents/__APP__-new, to transfer the current profile without replacing files.");
                byte[] settings = candidate.profileSettings();
                if (settings == null) throw new Exception("This folder is not a __APP__ profile. Choose an empty folder, for example Documents/__APP__, or a complete __APP__ profile folder.");
                byte[] identity = java.security.MessageDigest.getInstance("SHA-256").digest((tree.toString() + new String(settings, StandardCharsets.UTF_8)).getBytes(StandardCharsets.UTF_8));
                StringBuilder identifier = new StringBuilder("imported-");
                for (byte value : identity) identifier.append(String.format(java.util.Locale.ROOT, "%02x", value & 255));
                marker = new JSONObject().put("format", "__ID__-profile").put("version", 1).put("id", identifier.toString()).put("state", "ready");
            } else marker = new JSONObject().put("format", "__ID__-profile").put("version", 1).put("id", installation).put("state", "copying");
            candidate.write(markerName, marker.toString(2).getBytes(StandardCharsets.UTF_8));
        } else if (hasLegacy && !installation.equals(marker.optString("id")) && previousIdentity == null) {
            throw new Exception("This folder contains another profile. Choose an empty folder, for example Documents/__APP__-new, to transfer the current profile without replacing files.");
        }
        if ("copying".equals(marker.optString("state"))) {
            if (marker.optBoolean("transfer")) throw new Exception("This copy is incomplete. Open the original profile and repeat the transfer.");
            if (!installation.equals(marker.optString("id"))) throw new Exception("This folder has an unfinished transfer from another installation. Finish that transfer first, or select another empty folder.");
            if (hasLegacy) candidate.copyLegacy(legacy, legacy, "");
            marker.put("state", "ready");
        }
        // Rewriting the verified marker also checks create/write/rename access before accepting the folder.
        if (perDevice) marker.remove("backup");
        candidate.write(markerName, candidate.signed(marker).toString(2).getBytes(StandardCharsets.UTF_8));
        // Only a profile in a subfolder needs its own document ID.
        String rootId = DocumentsContract.getDocumentId(root).equals(DocumentsContract.getTreeDocumentId(tree)) ? null : DocumentsContract.getDocumentId(root);
        boolean sameFolder = tree.toString().equals(preferences.getString("tree", null)) && (!perDevice || java.util.Objects.equals(rootId, preferences.getString("root-id", null)));
        if (!preferences.edit().putString("tree", tree.toString()).putString("root-id", rootId).putBoolean("internal", false).putString("profile-id", marker.getString("id")).putBoolean("webview-migrated", sameFolder && preferences.getBoolean("webview-migrated", false)).commit()) throw new Exception("Cannot remember the selected folder. Reopen __APP__ and select the same folder again.");
        active = candidate;
    }
    private byte[] profileSettings() throws Exception {
        for (String name : new String[] { "settings.json", "settings.json.backup" }) {
            byte[] bytes = this.read(name);
            if (bytes == null) continue;
            try {
                JSONObject settings = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
                JSONObject values = settings.getJSONObject("values");
                boolean valid = settings.getInt("version") == 1 && values.length() > 0;
                java.util.Iterator<String> keys = values.keys();
                while (keys.hasNext()) { String key = keys.next(); if (!key.startsWith("__SETTING_PREFIX__") || !(values.get(key) instanceof String)) valid = false; }
                if (valid) return bytes;
            } catch (org.json.JSONException ignored) { }
        }
        return null;
    }
    private JSONObject marker() throws Exception {
        byte[] bytes = this.read(markerName);
        if (bytes == null) throw new Exception("Cannot find the __APP__ profile. Select its original folder or restore a complete copy.");
        JSONObject marker;
        try { marker = new JSONObject(new String(bytes, StandardCharsets.UTF_8)); }
        catch (org.json.JSONException error) { throw new Exception("Cannot read this profile folder. Select a __APP__ profile or restore a complete saved copy.", error); }
        if (!"__ID__-profile".equals(marker.optString("format")) || marker.optInt("version") != 1 || marker.optString("id").isEmpty() || !Arrays.asList("copying", "ready").contains(marker.optString("state"))) throw new Exception("Cannot read this profile folder. Choose a __APP__ profile folder or an empty folder for a new profile.");
        return marker;
    }
    public void checkAccess() throws Exception {
        this.checkAccess(preferences(this.context).getString("profile-id", null));
    }
    private void checkAccess(String id) throws Exception {
        this.checkWritable();
        JSONObject marker = this.marker();
        if (!"ready".equals(marker.optString("state")) || !marker.optString("id").equals(id)) throw new Exception("The profile folder changed or its transfer is incomplete. Select the original profile folder again.");
        if (perDevice && !this.isInternal() && !deviceKey(this.context).equals(marker.optString("device", deviceKey(this.context)))) throw new Exception("Another device now uses this profile. Select your folder again to continue here, or keep the data on this device.");
    }
    private void checkWritable() throws Exception {
        if (this.isInternal()) {
            if (!this.localFile(this.root).canWrite()) throw new Exception("Cannot write to internal storage. Free some space and reopen __APP__.");
            return;
        }
        boolean permitted = false;
        for (android.content.UriPermission permission : this.resolver.getPersistedUriPermissions()) if (permission.getUri().equals(this.tree) && permission.isReadPermission() && permission.isWritePermission()) permitted = true;
        if (!permitted) throw new Exception("Restore read and write access to your profile folder by selecting it again.");
        try (Cursor cursor = this.resolver.query(this.root, new String[] { DocumentsContract.Document.COLUMN_FLAGS }, null, null, null)) {
            if (cursor == null || !cursor.moveToFirst() || (cursor.getInt(0) & DocumentsContract.Document.FLAG_DIR_SUPPORTS_CREATE) == 0) throw new Exception("The selected profile folder is read-only. Restore write access and select it again.");
        }
    }
    File localFile(Uri uri) throws Exception {
        File file = new File(uri.getPath());
        String path = file.getAbsolutePath();
        String rootPath = this.root.getPath();
        if ((!path.equals(rootPath) && !path.startsWith(rootPath + File.separator)) || !file.getCanonicalPath().equals(path)) throw new Exception("Use a profile without symbolic links. Restore the affected file and try again.");
        return file;
    }
    List<Document> children(Uri parent) throws Exception {
        List<Document> entries = new ArrayList<>();
        if (this.isInternal()) {
            File[] files = this.localFile(parent).listFiles();
            if (files == null) throw new Exception("Cannot read internal storage. Reopen __APP__ and try again.");
            for (File file : files) {
                Uri uri = Uri.fromFile(file);
                File local = this.localFile(uri);
                entries.add(new Document(uri, file.getName(), local.isDirectory(), local.length()));
            }
            return entries;
        }
        Uri query = DocumentsContract.buildChildDocumentsUriUsingTree(this.tree, DocumentsContract.getDocumentId(parent));
        String[] projection = { DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE };
        try (Cursor cursor = this.resolver.query(query, projection, null, null, null)) {
            if (cursor == null) throw new Exception("Cannot list the selected folder. Restore access to it and reopen __APP__.");
            while (cursor.moveToNext()) entries.add(new Document(DocumentsContract.buildDocumentUriUsingTree(this.tree, cursor.getString(0)), cursor.getString(1), DocumentsContract.Document.MIME_TYPE_DIR.equals(cursor.getString(2)), cursor.isNull(3) ? -1 : cursor.getLong(3)));
        }
        return entries;
    }
    private static Document find(List<Document> entries, String name) throws Exception {
        Document found = null;
        for (Document entry : entries) if (name.equals(entry.name)) {
            if (found != null) throw new Exception("The selected folder contains duplicate file names. Use a local folder with unique file names.");
            found = entry;
        }
        return found;
    }
    private Uri create(Uri parent, String name, boolean directory) throws Exception {
        if (!this.isInternal()) return DocumentsContract.createDocument(this.resolver, parent, directory ? DocumentsContract.Document.MIME_TYPE_DIR : "application/octet-stream", name);
        Uri uri = Uri.fromFile(new File(this.localFile(parent), name));
        File file = this.localFile(uri);
        return (directory ? file.mkdir() : file.createNewFile()) ? uri : null;
    }
    Uri rename(Uri source, String name) throws Exception {
        if (!this.isInternal()) return DocumentsContract.renameDocument(this.resolver, source, name);
        File file = this.localFile(source);
        Uri uri = Uri.fromFile(new File(file.getParentFile(), name));
        File target = this.localFile(uri);
        return !target.exists() && file.renameTo(target) ? uri : null;
    }
    ParcelFileDescriptor descriptor(Uri uri, boolean write) throws Exception {
        return this.isInternal() ? ParcelFileDescriptor.open(this.localFile(uri), write ? ParcelFileDescriptor.MODE_WRITE_ONLY | ParcelFileDescriptor.MODE_TRUNCATE : ParcelFileDescriptor.MODE_READ_ONLY) : this.resolver.openFileDescriptor(uri, write ? (localOnly ? "w" : "wt") : "r");
    }
    // A cloud application can give a pipe instead of a file, and a pipe has no sync. The caller reads the saved bytes again in both cases.
    private static void sync(java.io.FileOutputStream output) throws Exception {
        try { output.getFD().sync(); }
        catch (java.io.SyncFailedException failure) { if (localOnly) throw failure; }
    }
    private InputStream input(Uri uri) throws Exception {
        InputStream input = this.isInternal() ? new FileInputStream(this.localFile(uri)) : this.resolver.openInputStream(uri);
        if (input == null) throw new Exception("Cannot read a profile file. Restore access to its folder and try again.");
        return input;
    }
    Document child(Uri parent, String name) throws Exception {
        return find(this.children(parent), name);
    }
    String[] parts(String path) throws Exception {
        if (path == null || path.isEmpty() || path.length() > 1024) throw new Exception("Invalid profile file name. Restart __APP__ and try again.");
        String[] parts = path.split("/", -1);
        for (String part : parts) if (part.isEmpty() || part.equals(".") || part.equals("..") || part.matches(".*[\\\\:\\x00-\\x1f<>\"|?*].*") || part.endsWith(".") || part.endsWith(" ")) throw new Exception("Invalid profile file name. Restart __APP__ and try again.");
        return parts;
    }
    Uri directory(String[] parts, int count, boolean create) throws Exception {
        Uri parent = this.root;
        StringBuilder path = new StringBuilder();
        for (int idx = 0; idx < count; idx++) {
            if (idx > 0) path.append('/');
            path.append(parts[idx]);
            Uri cached = this.folders.get(path.toString());
            if (cached != null) { parent = cached; continue; }
            Document entry = this.child(parent, parts[idx]);
            if (entry == null) {
                if (!create) return null;
                // Two threads must not create the same folder twice.
                synchronized (ProfileStorage.class) {
                    entry = this.child(parent, parts[idx]);
                    if (entry == null) {
                        Uri created = this.create(parent, parts[idx], true);
                        if (created == null) throw new Exception("Cannot create a profile folder. Choose a writable local folder.");
                        entry = this.child(parent, parts[idx]);
                    }
                }
            }
            if (entry == null || !entry.directory) throw new Exception("A profile folder has been replaced by a file. Restore the original folder and try again.");
            this.folders.put(path.toString(), entry.uri);
            parent = entry.uri;
        }
        return parent;
    }
    private byte[] readDocument(Uri uri) throws Exception {
        try (InputStream input = this.input(uri); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            return output.toByteArray();
        }
    }
    // The bytes of a write, opened again for each pass. A large file is copied and compared in small blocks, so it is never complete in memory.
    private interface Content { InputStream open() throws Exception; }
    private static int fill(InputStream input, byte[] buffer) throws Exception {
        int total = 0;
        while (total < buffer.length) {
            int count = input.read(buffer, total, buffer.length - total);
            if (count < 0) break;
            total += count;
        }
        return total;
    }
    private boolean matches(Uri uri, Content content) throws Exception {
        try (InputStream saved = this.input(uri); InputStream expected = content.open()) {
            byte[] savedBlock = new byte[65536], expectedBlock = new byte[65536];
            while (true) {
                int count = fill(saved, savedBlock);
                if (count != fill(expected, expectedBlock) || !java.nio.ByteBuffer.wrap(savedBlock, 0, count).equals(java.nio.ByteBuffer.wrap(expectedBlock, 0, count))) return false;
                if (count < savedBlock.length) return true;
            }
        }
    }
    private static void copy(Content content, ParcelFileDescriptor descriptor) throws Exception {
        try (ParcelFileDescriptor.AutoCloseOutputStream output = new ParcelFileDescriptor.AutoCloseOutputStream(descriptor); InputStream input = content.open()) {
            byte[] block = new byte[65536];
            int count;
            while ((count = input.read(block)) != -1) output.write(block, 0, count);
            output.flush();
            sync(output);
        }
    }
    private Document readable(Uri parent, String name) throws Exception {
        List<Document> entries = this.children(parent);
        Document current = find(entries, name);
        if (current != null) return current;
        String prefix = name + ".__ID__-old-";
        long latest = -1;
        for (Document entry : entries) if (!entry.directory && entry.name.startsWith(prefix)) {
            try { long sequence = Long.parseLong(entry.name.substring(prefix.length())); if (sequence > latest) { latest = sequence; current = entry; } }
            catch (NumberFormatException ignored) { }
        }
        return current;
    }
    public byte[] read(String path) throws Exception {
        String[] parts = this.parts(path);
        return this.withFolderCache(() -> {
            Uri parent = this.directory(parts, parts.length - 1, false);
            if (parent == null) return null;
            Document file = this.readable(parent, parts[parts.length - 1]);
            if (file == null) return null;
            if (file.directory) throw new Exception("A profile file has been replaced by a folder. Restore the original file and try again.");
            return this.readDocument(file.uri);
        });
    }
    /** One part of a file and the size of the complete file. */
    public static final class Part {
        public final byte[] bytes;
        public final long size;
        Part(byte[] bytes, long size) { this.bytes = bytes; this.size = size; }
    }
    /** Reads up to length bytes from offset, or returns null when the file is missing. The last part is shorter. */
    public Part readPart(String path, long offset, int length) throws Exception {
        if (offset < 0 || length < 1) throw new Exception("Invalid profile file range.");
        String[] parts = this.parts(path);
        return this.withFolderCache(() -> {
            Uri parent = this.directory(parts, parts.length - 1, false);
            Document file = parent == null ? null : this.readable(parent, parts[parts.length - 1]);
            if (file == null) return null;
            if (file.directory) throw new Exception("A profile file has been replaced by a folder. Restore the original file and try again.");
            ParcelFileDescriptor descriptor = this.descriptor(file.uri, false);
            if (descriptor == null) throw new Exception("Cannot read a profile file. Restore access to its folder and try again.");
            try (ParcelFileDescriptor.AutoCloseInputStream input = new ParcelFileDescriptor.AutoCloseInputStream(descriptor)) {
                long size = input.getChannel().size();
                if (offset > size) throw new Exception("The profile file changed while it was read. Try again.");
                byte[] bytes = new byte[(int) Math.min(length, size - offset)];
                input.getChannel().position(offset);
                if (fill(input, bytes) != bytes.length) throw new Exception("The profile file changed while it was read. Try again.");
                return new Part(bytes, size);
            }
        });
    }
    public boolean has(String path) throws Exception {
        String[] parts = this.parts(path);
        return this.withFolderCache(() -> {
            Uri parent = this.directory(parts, parts.length - 1, false);
            Document file = parent == null ? null : this.readable(parent, parts[parts.length - 1]);
            return file != null && !file.directory;
        });
    }
    public void write(String path, byte[] bytes) throws Exception { this.write(path, bytes.length, () -> new ByteArrayInputStream(bytes)); }
    /** Writes the bytes of a private file of the application with the same checks, without loading the complete file. */
    public void write(String path, File source) throws Exception { this.write(path, source.length(), () -> new FileInputStream(source)); }
    private void write(String path, long size, Content content) throws Exception {
        try { this.writeFile(path, size, content); }
        catch (Exception error) { this.folders.clear(); throw error; }
    }
    private void writeFile(String path, long size, Content content) throws Exception {
        String[] parts = this.parts(path);
        Uri parent = this.directory(parts, parts.length - 1, true);
        String name = parts[parts.length - 1];
        // One folder listing gives the current file and the journal numbers.
        List<Document> entries = this.children(parent);
        Document current = find(entries, name);
        if (current != null && current.directory) throw new Exception("A profile file has been replaced by a folder. Restore the original file and try again.");
        // Read the current file for comparison only when its size is the same or unknown.
        if (!markerName.equals(path) && current != null && (current.size < 0 || current.size == size) && this.matches(current.uri, content)) return;
        long sequence = 1;
        for (Document entry : entries) for (String prefix : new String[] { name + ".__ID__-old-", name + ".__ID__-write-" }) if (entry.name.startsWith(prefix)) {
            try { sequence = Math.max(sequence, Long.parseLong(entry.name.substring(prefix.length())) + 1); } catch (NumberFormatException ignored) { }
        }
        // A folder provider that keeps a media index can refuse a name that an earlier file left in its index (UNIQUE constraint failed: files._data), although the folder listing does not show it. Try the next numbers before reporting a failure.
        Uri candidate = null;
        RuntimeException refused = null;
        for (int attempt = 0; attempt < 8 && candidate == null; attempt++) {
            try { candidate = this.create(parent, name + ".__ID__-write-" + sequence, false); }
            catch (RuntimeException failure) { refused = failure; }
            if (candidate == null) sequence++;
        }
        if (candidate == null && refused != null) android.util.Log.w("__APP__", "The folder provider refused a new file name in " + name, refused);
        if (candidate == null) throw new Exception("Cannot create a profile file. The folder provider refused every file name. Choose another local folder and try again.");
        ParcelFileDescriptor descriptor = this.descriptor(candidate, true);
        if (descriptor == null) throw new Exception("Cannot write the profile file. Restore access to the selected folder.");
        copy(content, descriptor);
        if (!this.matches(candidate, content)) throw new Exception("Cannot verify the saved profile file. Free some space and try again.");
        Uri previous = current == null ? null : this.rename(current.uri, name + ".__ID__-old-" + sequence);
        if (current != null && previous == null) throw new Exception("This folder cannot replace files safely. Select a writable local folder.");
        Uri saved = this.rename(candidate, name);
        if (saved == null || !this.matches(saved, content)) throw new Exception("Cannot finish saving the profile file. Keep this folder and reopen __APP__ to retry.");
        if (!oldFolderName.isEmpty()) {
            // The old copy stayed beside the file until the new file was complete, so an interrupted write can still read it.
            if (previous != null && noOldCopies.contains(parts[0])) {
                try { this.delete(previous); }
                catch (Exception error) { android.util.Log.w("__APP__", "Cannot remove the old copy of " + name, error); }
            } else if (previous != null) {
                try { this.moveToOldFolder(parts, parts.length - 1, parent, previous, name, System.currentTimeMillis()); }
                catch (Exception error) { android.util.Log.w("__APP__", "Cannot move the old copy of " + name + " into " + oldFolderName, error); }
            }
            return;
        }
        // The copy made from the replaced file is the newest old copy, so keep one more from the earlier list.
        try { this.archiveOldCopies(parent, entries, name, current != null ? keptOldCopies - 1 : keptOldCopies); }
        catch (Exception error) { android.util.Log.w("__APP__", "Cannot move old copies of " + name + " into " + archiveName, error); }
    }

    // Old copies (name.__ID__-old-N) stay beside the file for recovery after an interrupted write. Only the newest 2 are needed:
    // reading picks the newest one when the file itself is missing. Older copies go into the .__ID__-old subfolder of the same
    // folder, so they are kept but a folder listing does not grow with every save.
    private static final String archiveName = ".__ID__-old";
    private static final int keptOldCopies = 2;
    private static final Pattern oldCopy = Pattern.compile("(.+)\\.__ID__-old-([0-9]+)");
    private int archiveOldCopies(Uri parent, List<Document> entries, String name, int kept) throws Exception {
        List<Document> copies = new ArrayList<>();
        List<Long> sequences = new ArrayList<>();
        for (Document entry : entries) {
            java.util.regex.Matcher match = oldCopy.matcher(entry.name);
            if (entry.directory || !match.matches() || !match.group(1).equals(name)) continue;
            long sequence;
            try { sequence = Long.parseLong(match.group(2)); } catch (NumberFormatException ignored) { continue; }
            int idx = 0;
            while (idx < sequences.size() && sequences.get(idx) > sequence) idx++;
            copies.add(idx, entry);
            sequences.add(idx, sequence);
        }
        if (copies.size() <= kept) return 0;
        if (!keepAllOldCopies) {
            for (Document entry : copies.subList(Math.max(kept, 0), copies.size())) if (!(this.isInternal() ? this.localFile(entry.uri).delete() : DocumentsContract.deleteDocument(this.resolver, entry.uri))) throw new Exception("Cannot remove an old file copy.");
            return 0;
        }
        Uri archive = this.archiveFolder(parent, entries);
        int moved = 0;
        for (Document entry : copies.subList(Math.max(kept, 0), copies.size())) if (this.move(entry, parent, archive)) moved++;
        return moved;
    }
    private Uri archiveFolder(Uri parent, List<Document> entries) throws Exception {
        Document folder = find(entries, archiveName);
        if (folder == null) synchronized (ProfileStorage.class) {
            folder = this.child(parent, archiveName);
            if (folder == null) { this.create(parent, archiveName, true); folder = this.child(parent, archiveName); }
        }
        if (folder == null || !folder.directory) throw new Exception("Cannot create the folder for old file copies.");
        return folder.uri;
    }
    private boolean move(Document entry, Uri parent, Uri archive) throws Exception {
        if (this.isInternal()) {
            File target = new File(this.localFile(archive), entry.name);
            return !target.exists() && this.localFile(entry.uri).renameTo(target);
        }
        return DocumentsContract.moveDocument(this.resolver, entry.uri, parent, archive) != null;
    }
    // One-time cleanup of old copies that earlier versions left in every folder. Skips revisions/ (written once) and the
    // .__ID__-old folders themselves. Returns the number of checked folders and moved files.
    long[] archiveAllOldCopies() throws Exception {
        long[] counts = new long[2];
        this.archiveAllOldCopies(this.root, 0, counts);
        return counts;
    }
    private void archiveAllOldCopies(Uri folder, int depth, long[] counts) throws Exception {
        if (depth > 16) return;
        List<Document> entries = this.children(folder);
        counts[0]++;
        Set<String> names = new HashSet<>();
        for (Document entry : entries) {
            java.util.regex.Matcher match = oldCopy.matcher(entry.name);
            if (!entry.directory && match.matches()) names.add(match.group(1));
        }
        // A write on the writer thread can move the same copy first, and some providers cannot move files.
        // Then keep the copies in place, log a warning and continue with the other files and folders.
        for (String name : names) {
            try { counts[1] += this.archiveOldCopies(folder, entries, name, keptOldCopies); }
            catch (Exception error) { android.util.Log.w("__APP__", "Cannot move old copies of " + name + " into " + archiveName, error); }
        }
        for (Document entry : entries) if (entry.directory && !entry.name.equals(archiveName) && !entry.name.equals("revisions")) this.archiveAllOldCopies(entry.uri, depth + 1, counts);
    }

    // The time in the names of the files in the old folder, for example project.rcn.2026-12-25_10-34-42 or project.rcn.2026-12-25_10-34-42-2.
    private static final String stampFormat = "yyyy-MM-dd_HH-mm-ss";
    private static final Pattern stamped = Pattern.compile(".+\\.([0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{2}-[0-9]{2}-[0-9]{2})(-[0-9]+)?");
    private static String stamp(long time) { return new java.text.SimpleDateFormat(stampFormat, java.util.Locale.ROOT).format(new java.util.Date(time)); }
    private long modified(Document entry) throws Exception {
        if (this.isInternal()) return this.localFile(entry.uri).lastModified();
        try (Cursor cursor = this.resolver.query(entry.uri, new String[] { DocumentsContract.Document.COLUMN_LAST_MODIFIED }, null, null, null)) {
            return cursor != null && cursor.moveToFirst() && !cursor.isNull(0) ? cursor.getLong(0) : System.currentTimeMillis();
        }
    }
    private boolean delete(Uri uri) throws Exception {
        return this.isInternal() ? this.localFile(uri).delete() : DocumentsContract.deleteDocument(this.resolver, uri);
    }
    /** Moves one replaced file from parent into the old folder, under the first count parts of its path, as name.time. */
    private void moveToOldFolder(String[] parts, int count, Uri parent, Uri source, String name, long time) throws Exception {
        String[] target = new String[count + 1];
        target[0] = oldFolderName;
        System.arraycopy(parts, 0, target, 1, count);
        Uri folder = this.directory(target, target.length, true);
        Set<String> taken = new HashSet<>();
        for (Document entry : this.children(folder)) taken.add(entry.name);
        String base = name + "." + stamp(time), free = base;
        for (int idx = 2; taken.contains(free); idx++) free = base + "-" + idx;
        if (this.isInternal()) {
            File destination = this.localFile(Uri.fromFile(new File(this.localFile(folder), free)));
            if (!this.localFile(source).renameTo(destination)) throw new Exception("Cannot move an old file copy into the folder for old copies.");
            return;
        }
        Uri moved = null;
        try { moved = DocumentsContract.moveDocument(this.resolver, source, parent, folder); }
        catch (RuntimeException | java.io.FileNotFoundException unsupported) { android.util.Log.w("__APP__", "The folder provider cannot move " + name + ", copying it", unsupported); }
        if (moved != null) {
            if (this.rename(moved, free) == null) android.util.Log.w("__APP__", "Cannot add the time to the old copy of " + name);
            return;
        }
        // Some folder providers cannot move files. Then copy the bytes, check them and remove the source.
        Content content = () -> this.input(source);
        Uri copy = this.create(folder, free, false);
        if (copy == null) throw new Exception("Cannot move an old file copy into the folder for old copies.");
        ParcelFileDescriptor descriptor = this.descriptor(copy, true);
        if (descriptor == null) throw new Exception("Cannot move an old file copy into the folder for old copies.");
        copy(content, descriptor);
        if (!this.matches(copy, content) || !this.delete(source)) throw new Exception("Cannot move an old file copy into the folder for old copies.");
    }
    /**
     * One-time move of the old copies that earlier versions kept beside the files (name.__ID__-old-N) and in .__ID__-old subfolders into
     * the old folder. The newest copy of a missing file stays, because it is the current data after an interrupted write. Skips revisions/.
     * A file that cannot move stays in place with a warning. Returns the number of checked folders and moved files.
     */
    long[] moveOldCopiesToOldFolder() throws Exception {
        long[] counts = new long[2];
        if (!oldFolderName.isEmpty()) this.moveOldCopiesToOldFolder(this.root, new ArrayList<>(), counts);
        return counts;
    }
    private void moveOldCopiesToOldFolder(Uri folder, List<String> path, long[] counts) throws Exception {
        if (path.size() > 16) return;
        List<Document> entries = this.children(folder);
        counts[0]++;
        String[] parts = path.toArray(new String[0]);
        java.util.Map<String, Long> newest = new java.util.HashMap<>();
        for (Document entry : entries) {
            java.util.regex.Matcher match = oldCopy.matcher(entry.name);
            if (!entry.directory && match.matches()) newest.merge(match.group(1), Long.parseLong(match.group(2)), Math::max);
        }
        for (Document entry : entries) {
            java.util.regex.Matcher match = oldCopy.matcher(entry.name);
            if (entry.directory || !match.matches()) continue;
            String name = match.group(1);
            if (find(entries, name) == null && newest.get(name) == Long.parseLong(match.group(2))) continue;
            try { this.moveToOldFolder(parts, parts.length, folder, entry.uri, name, this.modified(entry)); counts[1]++; }
            catch (Exception error) { android.util.Log.w("__APP__", "Cannot move " + entry.name + " into " + oldFolderName, error); }
        }
        for (Document entry : entries) if (entry.directory && entry.name.equals(archiveName)) {
            try {
                for (Document copy : this.children(entry.uri)) {
                    if (copy.directory) continue;
                    java.util.regex.Matcher match = oldCopy.matcher(copy.name);
                    try { this.moveToOldFolder(parts, parts.length, entry.uri, copy.uri, match.matches() ? match.group(1) : copy.name, this.modified(copy)); counts[1]++; }
                    catch (Exception error) { android.util.Log.w("__APP__", "Cannot move " + copy.name + " into " + oldFolderName, error); }
                }
                if (this.children(entry.uri).isEmpty() && !this.delete(entry.uri)) android.util.Log.w("__APP__", "Cannot remove the empty folder " + archiveName);
            } catch (Exception error) { android.util.Log.w("__APP__", "Cannot empty the folder " + archiveName, error); }
        }
        for (Document entry : entries) {
            if (!entry.directory || entry.name.equals(archiveName) || entry.name.equals("revisions") || path.isEmpty() && entry.name.equals(oldFolderName)) continue;
            List<String> child = new ArrayList<>(path);
            child.add(entry.name);
            this.moveOldCopiesToOldFolder(entry.uri, child, counts);
        }
    }
    /**
     * Removes the files in the old folder that are older than maxAgeMs, by the time in their name or, without it, by the file time.
     * Then removes the empty folders inside it. Returns the number of checked and removed files. Run it on the writer thread, so that a
     * write does not move a file into a folder that this removes.
     */
    long[] cleanOldFolder(long maxAgeMs) throws Exception {
        long[] counts = new long[2];
        if (oldFolderName.isEmpty()) return counts;
        Document folder = this.child(this.root, oldFolderName);
        if (folder == null || !folder.directory) return counts;
        try { this.cleanOldFolder(folder.uri, System.currentTimeMillis() - maxAgeMs, 0, counts); }
        finally { this.folders.keySet().removeIf(key -> key.equals(oldFolderName) || key.startsWith(oldFolderName + "/")); }
        return counts;
    }
    private boolean cleanOldFolder(Uri folder, long cutoff, int depth, long[] counts) throws Exception {
        boolean empty = true;
        java.text.SimpleDateFormat format = new java.text.SimpleDateFormat(stampFormat, java.util.Locale.ROOT);
        for (Document entry : this.children(folder)) {
            if (entry.directory) {
                if (depth < 32 && this.cleanOldFolder(entry.uri, cutoff, depth + 1, counts) && this.delete(entry.uri)) continue;
                empty = false;
                continue;
            }
            counts[0]++;
            java.util.regex.Matcher match = stamped.matcher(entry.name);
            java.util.Date time = match.matches() ? format.parse(match.group(1), new java.text.ParsePosition(0)) : null;
            if ((time != null ? time.getTime() : this.modified(entry)) < cutoff && this.delete(entry.uri)) { counts[1]++; continue; }
            empty = false;
        }
        return empty;
    }
    public List<String> directories(String path) throws Exception {
        String[] parts = this.parts(path);
        return this.withFolderCache(() -> {
            Uri parent = this.directory(parts, parts.length, false);
            List<String> names = new ArrayList<>();
            if (parent != null) for (Document entry : this.children(parent)) if (entry.directory) names.add(entry.name);
            return names;
        });
    }
    private static final Set<String> transferRoots = new HashSet<>(Arrays.asList(__TRANSFER_ROOTS__));
    private static final String oldSuffix = ".__ID__-old-";
    private static boolean transferable(String name) {
        return transferRoots.contains(name) || name.matches("profile-conflicts(-[0-9]+)?");
    }

    JSONArray inventory(boolean metadata) throws Exception {
        JSONArray files = new JSONArray();
        this.inventory(this.root, "", metadata, files);
        return files;
    }
    private void inventory(Uri parent, String prefix, boolean metadata, JSONArray files) throws Exception {
        Set<String> names = new LinkedHashSet<>();
        for (Document entry : this.children(parent)) {
            if (entry.name.matches(".*\\.__ID__-write-[0-9]+") || entry.directory && entry.name.equals(archiveName)) continue;
            String name = entry.name.matches(".*\\.__ID__-old-[0-9]+") ? entry.name.substring(0, entry.name.lastIndexOf(oldSuffix)) : entry.name;
            if (prefix.isEmpty() && !transferable(name)) continue;
            names.add(name);
        }
        for (String name : names) {
            String path = prefix + name;
            this.parts(path);
            Document entry = this.readable(parent, name);
            if (entry == null) throw new Exception("A profile file changed during inspection. Reopen the folder and try again.");
            if (entry.directory) {
                if (prefix.isEmpty() && this.readable(entry.uri, markerName) != null) continue;
                this.inventory(entry.uri, path + "/", metadata, files);
                continue;
            }
            JSONObject file = new JSONObject().put("path", path);
            if (metadata && (path.equals("settings.json") || path.equals("settings.json.backup") || path.matches("__METADATA__"))) {
                byte[] bytes = this.readDocument(entry.uri);
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                digest.update(bytes);
                file.put("text", new String(bytes, StandardCharsets.UTF_8)).put("hash", digestHex(digest));
            } else file.put("hash", this.hash(entry.uri));
            files.put(file);
        }
    }
    void checkMergeFolder() throws Exception {
        if (this.read(markerName) != null) {
            if ("ready".equals(this.marker().optString("state"))) return;
        } else if (this.profileSettings() != null || this.children(this.root).isEmpty()) return;
        throw new Exception("Cannot merge this folder. Select a complete __APP__ profile or an empty folder, for example Documents/__APP__.");
    }
    private static String digestHex(MessageDigest digest) {
        StringBuilder value = new StringBuilder();
        for (byte part : digest.digest()) value.append(String.format(java.util.Locale.ROOT, "%02x", part & 255));
        return value.toString();
    }
    private String hash(Uri uri) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream input = this.input(uri)) {
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) != -1) digest.update(buffer, 0, count);
        }
        return digestHex(digest);
    }
    private void copyFile(ProfileStorage source, JSONObject file) throws Exception {
        String path = file.getString("path");
        String target = file.getString("target");
        String hash = file.getString("hash");
        String[] sourceParts = source.parts(path);
        String[] targetParts = this.parts(target);
        if (!transferable(sourceParts[0]) || !transferable(targetParts[0]) || !hash.matches("[a-f0-9]{64}")) throw new Exception("Cannot copy an invalid profile file. Select the folders again.");
        Uri sourceParent = source.directory(sourceParts, sourceParts.length - 1, false);
        Document entry = sourceParent == null ? null : source.readable(sourceParent, sourceParts[sourceParts.length - 1]);
        if (entry == null || entry.directory) throw new Exception("A profile file is missing. Restore it in the original folder and try again.");
        Uri parent = this.directory(targetParts, targetParts.length - 1, true);
        String name = targetParts[targetParts.length - 1];
        if (this.child(parent, name) != null) throw new Exception("Two files have the same destination name. Select the original profiles and try again.");
        Uri output = this.create(parent, name, false);
        if (output == null) throw new Exception("Cannot create the profile copy. Free some space and try again.");
        ParcelFileDescriptor descriptor = this.descriptor(output, true);
        if (descriptor == null) throw new Exception("Cannot write the profile copy. Restore access to the selected folder and try again.");
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (ParcelFileDescriptor.AutoCloseOutputStream stream = new ParcelFileDescriptor.AutoCloseOutputStream(descriptor); InputStream input = source.input(entry.uri)) {
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) != -1) {
                stream.write(buffer, 0, count);
                digest.update(buffer, 0, count);
            }
            stream.flush();
            sync(stream);
        }
        Document saved = this.child(parent, name);
        if (!digestHex(digest).equals(hash) || saved == null || !saved.uri.equals(output) || !this.hash(output).equals(hash)) throw new Exception("Cannot verify the profile copy. A file changed or the destination is full. Select the folders again and retry.");
    }
    private ProfileStorage createFolder(String base) throws Exception {
        this.checkWritable();
        Set<String> occupied = new HashSet<>();
        for (Document entry : this.children(this.root)) occupied.add(java.text.Normalizer.normalize(entry.name, java.text.Normalizer.Form.NFC).toLowerCase(java.util.Locale.ROOT));
        String name = base;
        for (int idx = 2; occupied.contains(name.toLowerCase(java.util.Locale.ROOT)); idx++) name = base + "-" + idx;
        Uri folder = this.create(this.root, name, true);
        Document child = this.child(this.root, name);
        if (folder == null || child == null || !child.uri.equals(folder) || !this.children(folder).isEmpty()) throw new Exception("Cannot create a new profile folder. Select a writable folder and try again.");
        return new ProfileStorage(this.context, this.tree, folder);
    }
    /** Copies the reviewed files into a new folder inside this one. Files with the side "selected" come from the merge source. */
    String transfer(ProfileStorage source, ProfileStorage selected, String mode, JSONArray files, JSONObject settings, JSONArray texts) throws Exception {
        ProfileStorage result = this.createFolder(mode.equals("backup") ? "__APP__-backup" : perDevice ? deviceFolderName() : "__APP__");
        Uri folder = result.root;
        String id = source.marker().getString("id");
        result.write(markerName, readyMarker(id).put("state", "copying").put("transfer", true).toString(2).getBytes(StandardCharsets.UTF_8));
        for (int idx = 0; idx < files.length(); idx++) {
            JSONObject file = files.getJSONObject(idx);
            String side = file.getString("side");
            if (!side.equals("current") && !(mode.equals("merge") && side.equals("selected"))) throw new Exception("Cannot use a file outside the selected profiles. Select the folders again.");
            result.copyFile(side.equals("current") ? source : selected, file);
        }
        if (settings != null) result.write("settings.json", new JSONObject().put("version", 1).put("values", settings).toString().getBytes(StandardCharsets.UTF_8));
        for (int idx = 0; texts != null && idx < texts.length(); idx++) {
            JSONObject entry = texts.getJSONObject(idx);
            String target = entry.getString("target");
            if (!mode.equals("merge") || !transferable(result.parts(target)[0]) || result.has(target)) throw new Exception("Cannot copy an invalid profile file. Select the folders again.");
            result.write(target, entry.getString("text").getBytes(StandardCharsets.UTF_8));
        }
        JSONObject ready = readyMarker(id);
        if (perDevice && mode.equals("backup")) ready.put("backup", true);
        result.write(markerName, result.signed(ready).toString(2).getBytes(StandardCharsets.UTF_8));
        result.checkAccess(id);
        if (!mode.equals("backup") && !preferences(this.context).edit().putString("next-tree", this.tree.toString()).putString("next-root-id", DocumentsContract.getDocumentId(folder)).putString("next-id", id).commit()) throw new Exception("The copy is complete but __APP__ could not remember it. Reopen __APP__ and select the new profile folder.");
        return result.name();
    }
    private void copyLegacy(File root, File source, String path) throws Exception {
        if (path.equals(markerName) || path.startsWith(markerName + ".__ID__-")) return;
        if (!source.getCanonicalPath().equals(source.getAbsolutePath()) || !source.getCanonicalPath().startsWith(root.getPath() + File.separator) && !source.equals(root)) throw new Exception("The previous profile contains symbolic links. Keep it and select a complete local copy without links.");
        if (source.isDirectory()) {
            File[] children = source.listFiles();
            if (children == null) throw new Exception("Cannot read the previous profile folder. Restore access and select the destination again.");
            for (File child : children) this.copyLegacy(root, child, path.isEmpty() ? child.getName() : path + "/" + child.getName());
        } else {
            byte[] bytes;
            try (FileInputStream input = new FileInputStream(source); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[65536]; int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                bytes = output.toByteArray();
            }
            byte[] existing = this.read(path);
            if (existing != null && !Arrays.equals(existing, bytes)) throw new Exception("The destination has a different file from the unfinished transfer. Keep both folders and select another empty folder.");
            if (existing == null) this.write(path, bytes);
        }
    }
}
