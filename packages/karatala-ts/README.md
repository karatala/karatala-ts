# @karatala/karatala-ts

Shared non-UI logic for karatala applications. One dependency, one import path per module. Bundlers keep only the imported code.

```json
"@karatala/karatala-ts": "file:vendor/shared/packages/karatala-ts"
```

| Import path | Module |
| --- | --- |
| `@karatala/karatala-ts/date-format` | [Date and time pattern](src/date-format/README.md) |
| `@karatala/karatala-ts/atomic-write` | [Safe replacement of one file](src/atomic-write/README.md) |
| `@karatala/karatala-ts/zip` | [Checked ZIP reader and writer](src/zip/README.md) |
| `@karatala/karatala-ts/app-data-folder`, `/node`, `/prepare` | [Data folder chosen by the person, with Move, Merge and Back up](src/app-data-folder/README.md) |
| `@karatala/karatala-ts/encryption` | [Encryption of application data with the person's password](src/encryption/README.md) |
| `@karatala/karatala-ts/dom-input` | [Pointer focus, hover owner, native context menu suppression](src/dom-input/README.md) |
| `@karatala/karatala-ts/desktop-window` | [Window bounds, tray icon and file drags on @webviewjs/webview](src/desktop-window/README.md) |
| `@karatala/karatala-ts/browser-files` | [Browser picker and drop capture](src/browser-files/README.md) |
| `@karatala/karatala-ts/offline-shell` | [Shell worker generators](src/offline-shell/README.md) |
| `@karatala/karatala-ts/control-surface` | [Core for hardware control surfaces: Surface and Zone readers, runtime](src/control-surface/README.md) |

License: [LICENSE](LICENSE) (GPL v3).
