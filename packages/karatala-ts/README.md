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
| `@karatala/karatala-ts/dom-input` | [Pointer focus, hover owner, native context menu suppression](src/dom-input/README.md) |
| `@karatala/karatala-ts/browser-files` | [Browser picker and drop capture](src/browser-files/README.md) |
| `@karatala/karatala-ts/offline-shell` | [Shell worker generators](src/offline-shell/README.md) |
| `@karatala/karatala-ts/web-updater` | [Web-bundle updates](src/web-updater/README.md), with `/bun`, `/capacitor` and `/zip` host entries |

License: [LICENSE](LICENSE) (GPL v3).
