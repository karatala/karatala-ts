# Common project layout

Owner: this document owns the names of VS Code tasks, launch profiles, package commands and folders that all applications (KoMandir, Rachana, Shravanam, Haribol) share. The user approved the names and folder variant A on 2027-01-02. Each application owns its own files and adopts the names in its own commits.

## Task names

A name has the form `Project: Action (variant)`. One word always means one action. Give the variant when an action has more than one. Repository tasks use the owner `Git`, tasks of this repository use the owner `Shared code`. Do not add a task for an action that the application does not have.

| Task | Action | Package command |
| --- | --- | --- |
| Setup | Install the system programs, Bun, submodules and packages | setup (submodules and packages only) |
| Setup (check only) | Show what is missing and change nothing | - |
| Dev (browser) | Run the source in the browser and restart after an edit | dev:browser |
| Dev (desktop) | Run the source in the application window | dev:desktop |
| Dev (Android) | Run the source on a phone | dev:android |
| Build (browser) | Make the browser version | build:browser |
| Build (desktop) | Make the program for the current system | build:desktop |
| Build (desktop, debug) | Make the program for debugging | build:desktop:debug |
| Build (Windows) | Make the Windows program on any system | build:windows |
| Build (Android) | Make the APK | build:android |
| Build (iOS simulator) | Make the version for the iPhone simulator | build:ios |
| Open (built program) | Open the program that is already built, on each system | - |
| Open (built browser) | Open the browser version that is already built | open:browser when it needs a script |
| Install (Android) | Install the application on a phone | install:android |
| Install (Android, second copy) | Install beside the normal version | install:android:second |
| Check (code) | Find code errors without a start | check:code |
| Check (file sizes) | Warn about large source files that grow | check:sizes |
| Test | Run all tests | test |
| Git: Status | tools/repo-sync.ts check | - |
| Git: Download changes | tools/repo-sync.ts start | - |
| Git: Send commits | tools/repo-sync.ts handoff | - |
| Git: Update shared code | tools/repo-sync.ts update-deps | - |
| Shared code: Demo | Run the demo of this repository | demo |

Launch profiles (F5) use the same names, for example `KoMandir: Dev (browser)`. A profile with a debugger adds `debug` to the variant.

## Setup

Each application has equal copies of tools/project-setup.sh, project-setup.ps1 and project-setup.ts as scripts/setup.sh, setup.ps1 and setup.ts, and its own scripts/setup.conf. The Setup task runs `sh scripts/setup.sh` on Linux and macOS and `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1` on Windows. Setup (check only) adds `--check` or `-Check`.

setup.conf has one `key=value` on each line. Lines that start with # are comments.

| Key | Value |
| --- | --- |
| name | The application name in messages and task names |
| bun | The necessary Bun version. A newer installed version is accepted |
| cmake | The oldest accepted CMake version. Necessary when a part is cmake |
| node | Optional. Setup warns when an installed Node.js is older |
| windows | Parts: cmake, cpp, webview, rust |
| macos | Parts: cmake, cpp, rust. The Xcode command-line tools are always installed |
| linux | Parts: cmake, cpp, audio, x11, webview, file-dialog, gio, rust |

Git and Bun are always installed. The part rust installs the stable Rust with rustup; an installed Rust is kept. On Windows and Linux it also needs the part cpp for the linker. To add a part, for example mpv, change the shared files first, then copy them to the applications.

## Folders

| Folder | Contents | In Git |
| --- | --- | --- |
| src | Source of the program and pages | yes |
| desktop | Desktop window: start, tray, menu | yes |
| native | Rust, C++, Kotlin and Swift source | yes |
| scripts | Setup, build and device installation | yes |
| tests | Tests and their small samples | yes |
| assets | Original images: app.svg, app-small.svg | yes |
| public | Files that go into the build without changes | yes |
| docs | Descriptions. Plans are in docs/plans, completed plans in docs/plans/done | yes |
| vendor | This repository and third-party source | yes |
| dist | Everything that a build makes: dist/browser, dist/desktop | no |
| local | Large local files of the user: sound banks, trial scores | no |
| tmp | Temporary files that can be removed at any time | no |
| .deleted | Files moved out of use | no |

The root keeps only README, AGENTS, DOX, LICENSE, package.json and tool settings. Special folders of an application, for example plugins and libraries in KoMandir, stay. Third-party licenses are kept once, in one shared folder. The cleanup of old files is a later, separate step: a folder move must not remove files.

## Adoption

- ✅ KoMandir: tasks and setup
- [ ] KoMandir: folders
- [ ] Rachana: tasks and setup
- [ ] Rachana: folders
- [ ] Shravanam: tasks and setup
- [ ] Shravanam: folders
- [ ] Haribol: tasks and setup
- [ ] Haribol: folders
