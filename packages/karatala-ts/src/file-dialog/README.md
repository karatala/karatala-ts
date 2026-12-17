# File dialog

The system chooser for folders and files, without PowerShell.

Application entry point (Windows helper mode):

```ts
import { runFileDialogHelper } from "@karatala/karatala-ts/file-dialog/windows";
if (process.argv.includes("--file-dialog-helper")) { await runFileDialogHelper(); process.exit(); }
```

Use:

```ts
import { chooseWithHelper, chooseWithSystemTool, type FileDialogRequest } from "@karatala/karatala-ts/file-dialog";

const request: FileDialogRequest = { kind: "file", title: "Choose instrument files", multiple: true, filters: [{ name: "SoundFont", extensions: ["sf2", "sfz"] }] };
const paths = process.platform === "win32" ? await chooseWithHelper([process.execPath, "--file-dialog-helper"], request) : await chooseWithSystemTool(request);
```

In a non-compiled run the helper command also needs the script path, for example `[process.execPath, entryScript, "--file-dialog-helper"]`.

Source: KoMandir `folder-sync/src/windows/file-dialog.ts` and Rachana `desktop/project-folder-picker.ts` (macOS and Linux part). License: [LICENSE](../../LICENSE).