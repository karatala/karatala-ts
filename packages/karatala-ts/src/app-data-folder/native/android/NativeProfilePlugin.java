package __PACKAGE__;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "NativeProfile")
public class NativeProfilePlugin extends Plugin {
    private static final int accessFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String unavailableTransfer = "Cannot open the new data folder. Restore access to it or repeat the transfer from the previous folder.";
    private ProfileStorage selected;
    private ProfileStorage mergeSource;
    private Uri foundTree;
    private String transferMode;
    private Uri temporaryGrant;
    private final Map<String, String> inspected = new HashMap<>();

    // An application that keeps working copies of its files outside the profile overrides these methods.
    /** Before a folder is selected: put existing private data into files/__APP__, so a new profile receives it. */
    protected void beforeSelect() throws Exception { }
    /** After a profile opens and before the page reads it. An error keeps the storage choice on screen. */
    protected void opened(ProfileStorage profile) throws Exception { }
    /** The saved folder cannot be opened. Return a ready status to continue without it, or null to ask for a folder. */
    protected JSObject unavailable(Exception failure) { return null; }
    /** Before the files of the current profile are listed for a transfer: save everything and stop changing them. */
    protected void beforeInspection() throws Exception { }
    /** After a transfer finished, failed or was cancelled. */
    protected void transferEnded() { }

    protected JSObject status() throws Exception {
        ProfileStorage profile = ProfileStorage.current(this.getContext());
        this.opened(profile);
        return new JSObject().put("ready", true).put("configured", true).put("internal", profile.isInternal()).put("name", profile.name()).put("migrationRequired", !ProfileStorage.preferences(this.getContext()).getBoolean("webview-migrated", false));
    }

    @PluginMethod
    public void initializeProfile(PluginCall call) {
        this.getBridge().execute(() -> {
            boolean opened;
            try { opened = ProfileStorage.activatePending(this.getContext()); }
            catch (Exception error) { call.reject(error.getMessage(), error); return; }
            JSObject status;
            try { status = this.status(); }
            catch (Exception error) { status = this.unavailable(error); if (status == null) status = new JSObject().put("ready", false).put("configured", ProfileStorage.configured(this.getContext())); }
            if (!opened) status.put("notice", unavailableTransfer);
            call.resolve(status);
        });
    }
    @PluginMethod
    public void useInternalProfile(PluginCall call) {
        this.getBridge().execute(() -> {
            try { this.foundTree = null; ProfileStorage.useInternal(this.getContext()); call.resolve(this.status()); }
            catch (Exception error) { call.reject(error.getMessage(), error); }
        });
    }
    @PluginMethod
    public void chooseProfile(PluginCall call) {
        this.openPicker(call, "profileSelected");
    }
    @PluginMethod
    public void chooseTransferFolder(PluginCall call) {
        String mode = call.getString("mode", "");
        if (!mode.equals("move") && !mode.equals("merge") && !mode.equals("backup")) { call.reject("Choose Move, Merge or Back up and try again."); return; }
        this.clearTransfer();
        this.transferMode = mode;
        this.openPicker(call, "transferFolderSelected");
    }
    private void openPicker(PluginCall call, String callback) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(accessFlags | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        intent.putExtra(Intent.EXTRA_LOCAL_ONLY, __LOCAL_ONLY__);
        this.getBridge().executeOnMainThread(() -> this.startActivityForResult(call, intent, callback));
    }
    @ActivityCallback
    private void profileSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) { call.resolve(new JSObject().put("ready", false)); return; }
        Uri tree = result.getData().getData();
        this.getBridge().execute(() -> {
            try {
                this.retainAccess(tree, result.getData().getFlags());
                this.beforeSelect();
                this.openProfile(call, tree, null);
            } catch (Exception error) { call.reject(error.getMessage(), error); }
        });
    }
    private void openProfile(PluginCall call, Uri tree, String folder) throws Exception {
        JSONArray found = ProfileStorage.open(this.getContext(), tree, folder);
        this.foundTree = found == null ? null : tree;
        call.resolve(found == null ? this.status() : new JSObject().put("ready", false).put("profiles", found));
    }
    /** Opens one of the profiles that chooseProfile returned. An empty folder creates a new profile. */
    @PluginMethod
    public void openFoundProfile(PluginCall call) {
        this.getBridge().execute(() -> {
            try {
                if (this.foundTree == null) throw new Exception("Select the folder again.");
                this.openProfile(call, this.foundTree, call.getString("folder", ""));
            } catch (Exception error) { call.reject(error.getMessage(), error); }
        });
    }
    @ActivityCallback
    private void transferFolderSelected(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) { call.resolve(new JSObject().put("chosen", false)); return; }
        Uri tree = result.getData().getData();
        this.getBridge().execute(() -> {
            try {
                boolean hadAccess = false;
                for (android.content.UriPermission permission : this.getContext().getContentResolver().getPersistedUriPermissions()) if (permission.getUri().equals(tree)) hadAccess = true;
                this.retainAccess(tree, result.getData().getFlags());
                if (!hadAccess) this.temporaryGrant = tree;
                this.selected = ProfileStorage.external(this.getContext(), tree);
                call.resolve(new JSObject().put("chosen", true).put("name", this.selected.name()));
            } catch (Exception error) { call.reject(error.getMessage(), error); }
        });
    }
    private void retainAccess(Uri tree, int flags) throws Exception {
        if ((flags & accessFlags) != accessFlags) throw new Exception("Allow both reading and writing for the profile folder.");
        this.getContext().getContentResolver().takePersistableUriPermission(tree, accessFlags);
    }
    @PluginMethod
    public void inspectTransfer(PluginCall call) {
        this.getBridge().execute(() -> {
            try {
                if (this.selected == null) throw new Exception("Select a destination folder first.");
                boolean merge = "merge".equals(this.transferMode);
                this.beforeInspection();
                this.mergeSource = merge ? this.selected.mergeSource() : this.selected;
                if (merge) this.mergeSource.checkMergeFolder();
                JSONArray current = ProfileStorage.current(this.getContext()).inventory(merge);
                JSONArray selectedFiles = merge ? this.mergeSource.inventory(true) : new JSONArray();
                this.inspected.clear();
                this.remember("current", current);
                this.remember("selected", selectedFiles);
                call.resolve(new JSObject().put("current", current).put("selected", selectedFiles));
            } catch (Exception error) { call.reject(error.getMessage(), error); }
        });
    }
    private void remember(String side, JSONArray files) throws Exception {
        for (int idx = 0; idx < files.length(); idx++) {
            JSONObject file = files.getJSONObject(idx);
            this.inspected.put(side + "/" + file.getString("path"), file.getString("hash"));
        }
    }
    @PluginMethod
    public void finishTransfer(PluginCall call) {
        this.getBridge().execute(() -> {
            try {
                JSONArray files = call.getArray("files");
                if (this.selected == null || this.mergeSource == null || files == null) throw new Exception("Select a destination folder and review the transfer again.");
                for (int idx = 0; idx < files.length(); idx++) {
                    JSONObject file = files.getJSONObject(idx);
                    if (!file.getString("hash").equals(this.inspected.get(file.getString("side") + "/" + file.getString("path")))) throw new Exception("A profile file was not reviewed. Select the folders and inspect them again.");
                }
                String name = this.selected.transfer(ProfileStorage.current(this.getContext()), this.mergeSource, this.transferMode, files, call.getObject("settings"), call.getData().optJSONArray("texts"));
                if (!"backup".equals(this.transferMode)) this.temporaryGrant = null;
                call.resolve(new JSObject().put("name", name));
            } catch (Exception error) { call.reject(error.getMessage(), error); }
            finally { this.clearTransfer(); }
        });
    }
    @PluginMethod
    public void discardTransfer(PluginCall call) { this.clearTransfer(); call.resolve(); }
    private void clearTransfer() {
        if (this.temporaryGrant != null) {
            try { this.getContext().getContentResolver().releasePersistableUriPermission(this.temporaryGrant, accessFlags); }
            catch (SecurityException ignored) { }
            this.temporaryGrant = null;
        }
        this.selected = null;
        this.mergeSource = null;
        this.transferMode = null;
        this.inspected.clear();
        this.transferEnded();
    }
    @PluginMethod
    public void completeMigration(PluginCall call) {
        if (ProfileStorage.preferences(this.getContext()).edit().putBoolean("webview-migrated", true).commit()) call.resolve();
        else call.reject("Cannot finish the profile transfer. Reopen __APP__ to retry; keep the selected folder.");
    }
}
