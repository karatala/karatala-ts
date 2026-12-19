package __PACKAGE__;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import org.json.JSONObject;

@CapacitorPlugin(name = "NativeSettings")
public class NativeSettingsPlugin extends Plugin {
    private JSONObject validate(JSONObject document) throws Exception {
        if (document.getInt("version") != 1) throw new Exception("Invalid settings version.");
        JSONObject values = document.getJSONObject("values");
        Iterator<String> keys = values.keys();
        while (keys.hasNext()) {
            String key = keys.next();
            if (!key.startsWith("__SETTING_PREFIX__") || !(values.get(key) instanceof String)) throw new Exception("Invalid settings values.");
        }
        return values;
    }
    private JSONObject readValues(ProfileStorage storage) throws Exception {
        boolean damaged = false;
        for (String path : new String[] { "settings.json", "settings.json.backup" }) {
            byte[] bytes = storage.read(path);
            if (bytes == null) continue;
            try { return this.validate(new JSONObject(new String(bytes, StandardCharsets.UTF_8))); }
            catch (Exception error) { damaged = true; }
        }
        if (damaged) throw new Exception("Cannot read settings. Restore settings.json.backup in the selected profile folder and try again.");
        return null;
    }
    @PluginMethod
    public void readSettings(PluginCall call) {
        // Settings files use the same writer thread as project files, so the shared Capacitor plugin thread stays free.
        ProfileStorage.writer.execute(() -> {
            try {
                JSONObject values = this.readValues(ProfileStorage.current(this.getContext()));
                call.resolve(new JSObject().put("values", values == null ? JSONObject.NULL : values));
            } catch (Exception error) { call.reject("Cannot read application settings. Restore access to the selected profile folder or restore settings.json.backup.", error); }
        });
    }
    @PluginMethod
    public void writeSettings(PluginCall call) {
        ProfileStorage.writer.execute(() -> this.saveSettings(call));
    }
    private void saveSettings(PluginCall call) {
        try {
            ProfileStorage storage = ProfileStorage.current(this.getContext());
            JSONObject document = new JSONObject().put("version", 1).put("values", call.getObject("values"));
            this.validate(document);
            JSONObject previous = this.readValues(storage);
            if (previous != null) storage.write("settings.json.backup", new JSONObject().put("version", 1).put("values", previous).toString(2).getBytes(StandardCharsets.UTF_8));
            storage.write("settings.json", document.toString(2).getBytes(StandardCharsets.UTF_8));
            call.resolve();
        } catch (Exception error) { call.reject("Cannot save application settings. Free some storage space or restore access to the selected profile folder, then try again.", error); }
    }
}
