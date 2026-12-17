# System open

## Purpose

- Own opening a file, a folder or a link with the system association, and showing an item in the file manager.

## Ownership

- `index.ts` builds commands (`openPathCommand`, `openFolderCommand`, `revealPathCommand`, `openUrlCommand`) and starts them with `launchDetached` from the process module. Source: KoMandir `src/platform/system-open.ts` and `src/platform/file-shell.ts`.
- Applications own which paths they allow and the error text shown to the person.

## Local Contracts

- Windows uses `rundll32 url.dll,FileProtocolHandler` and Explorer, macOS `open`, Linux `xdg-open`. Never `cmd /c start`.
- File and folder commands accept only a full path: a Windows drive or network path, or a POSIX path from the root. Relative paths and addresses such as `ms-settings:` or `file:` throw, because the system openers would start them.
- Explorer reveal uses the verbatim argument `/select,"C:\path"`. Links accept only http, https and mailto.

## Verification

- `bun test tests/system-open` from packages/karatala-ts checks the commands for each system without starting them.

## Child DOX Index

- No child scopes.