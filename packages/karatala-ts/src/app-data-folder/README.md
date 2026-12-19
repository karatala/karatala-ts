# App data folder

Keeps the data of an application in a folder that the person chooses, so the data stays when the application is removed. After a new installation the person selects the same folder and continues. Taken from Rachana; the saved format did not change.

## Files in the folder

```text
Rachana/
  rachana-profile.json              marks the folder: version, id and "ready" or "transfer"
  settings.json                     {"version":1,"values":{"rachana.language":"ru"}}
  settings.json.backup              the previous settings
  projects/...                      the files of the application
  projects/.../entry.json.rachana-old-1   an earlier copy, kept while a new one is written
```

Each write goes to a new file, is read again and compared, and only then takes the name of the old one. If the application stops in the middle, the old copy is read.

With `perDevice` (Android) one folder can serve several phones. Each phone has its own subfolder, for example `Shravanam-Pixel 9`, and writes only there. After a new installation the phone finds its own subfolder. If there are only subfolders of other phones, the person chooses one or starts with new data.

## Parts

| Import path | Use |
| --- | --- |
| `@karatala/karatala-ts/app-data-folder` | Page code: first choice, Move / Merge / Back up, settings in memory, Russian texts |
| `@karatala/karatala-ts/app-data-folder/node` | `settings.json` in the desktop host (Bun or Node) |
| `@karatala/karatala-ts/app-data-folder/prepare` | Build script: Android and iOS source files with the names of the application |

The screens are `UiDataFolderIntro` and `UiDataFolderSettings` in `@karatala/ui-rachana`.

## Connect an application

1. In the script that prepares the Android project, write the Java files and register `NativeProfilePlugin` and `NativeSettingsPlugin` in the main activity before the plugins that use the folder:

```ts
import { writeAndroidProfile } from "@karatala/karatala-ts/app-data-folder/prepare";

await writeAndroidProfile("android/app/src/main/java", {
  appName: "Rachana", appId: "rachana", packageName: "org.rachana.editor", settingPrefix: "rachana.",
  transferRoots: ["projects", "sounds"], metadataPattern: "projects/[^/]+/entry\\.json",
});
```

For iOS put the two texts from `renderNativeProfile("ios", options)` into the application target.

2. Before the interface starts, open the folder. `ask` shows `UiDataFolderIntro` and returns the choice:

```ts
const profile = await openNativeProfile(Capacitor.Plugins.NativeProfile, question => showIntro(question));
```

3. In Settings show `<UiDataFolderSettings storage={profileStorageSettings(profile, { rules, beginTransfer, busyMessage, flush, reload })} />`.

`rules` describe the files for Merge. A collection such as `projects` is compared folder by folder. With different versions the person chooses one; the other goes to `profile-conflicts`. `merge` combines one root file without a question, and `keepCurrent` keeps the current version of it.

4. Native code of the application reads and writes with `ProfileStorage.current(context).read("library.json")` and `.write("library.json", bytes)` on `ProfileStorage.writer`.

An application whose native code also owns files of the profile, for example a playback service, makes a subclass of `NativeProfilePlugin` with its own `@CapacitorPlugin(name = "NativeProfile")` and overrides `beforeSelect`, `opened`, `beforeInspection` and `transferEnded`.
