# Repository tools

## Purpose

- Own optional developer tools. Importing a shared runtime package must not load these tools or require Bun.

## Ownership

- repo-sync.ts owns the cross-platform Git check, start, handoff, dependency-update and publish commands. docs/REPOSITORY_SYNC.md owns setup, credentials and operating limits. Consumers own their portable VS Code workspaces and task paths.

- android/android-java.ts selects a JDK for the Android build (JDK 21, or 22 to 24). It is the same file as scripts/android-java.ts in Rachana and Shravanam. android/android-deploy.ts owns the debug deployment steps that both applications share: find ADB, select Java, pin the Gradle daemon, run the application build, install with adb install -r on all ready devices and explain a signing mismatch. It does not build when android/source-fingerprint.ts gives the same result as at the last build: it installs the last APK again. The record is beside the APK. Files that Git ignores, such as node_modules, do not count; --rebuild builds again. The application passes its folder, its two names and its build step; it owns application IDs, signing, the build commands and the package script.

- project-setup.ts owns the one-command setup of an application clone: it initializes missing submodules at the recorded commits, moves a clean submodule forward to a newer recorded commit, keeps and reports a submodule that has local commits or changed files, then runs bun install --frozen-lockfile --force with the options that the application passes. Each application keeps an equal copy (scripts/setup.ts, package script setup), because the shared repository is not present before the first run. Change this file first, then copy it to the applications.

- project-setup.sh (Linux, macOS) and project-setup.ps1 (Windows) own the complete setup of a computer (moved from Rachana, user request 2027-01-02): they show what is missing, install the system programs and Bun, then run the package script setup of the application. The check option changes nothing. Each application keeps equal copies (scripts/setup.sh and scripts/setup.ps1, VS Code tasks "<Application>: Setup" and "<Application>: Setup (check only)") and its own scripts/setup.conf. docs/PROJECT_LAYOUT.md owns the format of setup.conf and all common task names. Change these files first, then copy them to the applications.

- check-hover-styles.ts finds :hover rules that also work after a touch, in source CSS, startup HTML and compiled Svelte styles (moved from the Rachana test, user request 2026-12-23). An application runs it from its folder: bun vendor/shared/tools/check-hover-styles.ts src index.html. An application rule uses :hover:where([data-ui-hover="true"] *). A rule of a shared package uses :hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), because KoMandir does not track the mouse. In a scoped Svelte style the part inside :where() is in :global(). bun run check:hover checks the shared packages and the tool. A failure must not stop an application build; it only prints a warning.

- line-limits.ts warns when a known large source file grows (user request 2026-12-25, after a split file in Rachana grew back unnoticed). It reads line-limits.json, an object that maps a file path to its recorded line count; a path is relative to the folder that has line-limits.json. That folder is the current folder, or the first argument. A larger file gives a warning, a file that is at least 10 percent smaller gives a note, a file that does not exist gives a message. The exit code is 0 unless --strict is given and a file grew. --update writes the current counts and keeps the order. Each application keeps an equal copy (scripts/line-limits.ts, package script check:sizes, VS Code task "<Application>: Check (file sizes)") and its own line-limits.json. No check, test or build script runs it. Change this file first, then copy it to the applications.

- app-icons.ts makes the application, tray and status icons of an application from its original SVG files (user request 2026-12-27). app-icons.json in the application selects the sources and outputs; docs/APP_ICONS.md owns its format. The same document owns the common file names. The tool also has functions for Android, iOS, macOS and Linux, which native build scripts import. refreshMacApp is the last step of a macOS build, or Finder keeps the old icon. writeLinuxDesktopEntry changes only the application menu of the user. The application supplies sharp; this repository does not install it. The tool never writes an SVG.

## Local Contracts

- Register local project paths in the user's private config directory. Discover initialized karatala GitHub submodules recursively; inspect every physical checkout, including repeated clones of the same repository. Do not change third-party checkouts.
- Fetch serially with the normal Git credential helper. Never read or store credentials. Do not change global Git configuration or trust settings.
- Start fast-forwards clean application branches and advances clean dependency branches only to the application's recorded commit. Dependency updates are explicit and use the configured submodule branch. Never stash, reset, rebase, switch branches, commit or force push.
- Handoff publishes active tracked dependency branches before application branches. Preflight divergence across all copies before any push. Check submodule publication and retain Git's recursive push check. Report dirty files and changed pins as an incomplete handoff, even when committed work was published. Other local branches are not automatically published.
- Publish sends the dev branch of the karatala-ts checkout that contains the tool, and no other repository. It merges origin/dev in the Git object store, so uncommitted files of another task do not change. Keep local commit IDs, use an ordinary push, try again after a rejected push and send nothing on a conflict. It does not use the registry or its lock.
- Keep action errors actionable and retain raw Git details only as terminal diagnostics. Serialize button runs with a private registry lock. A preview does not push or change checkout files.

- The Android tools change only the environment of their child processes. They never uninstall an application or clear its data. They install on all ready devices, or only on ANDROID_SERIAL; a failure on one device does not stop the others.

## Verification

- tests/android-deploy.test.ts runs a sample application script with simulated ADB, Java and build processes under the ignored tmp directory and removes its fixtures. It builds and installs nothing. No type check covers tools/android, because this repository does not install Bun type definitions.

- tests/project-setup.test.ts uses local disposable Git repositories under the ignored tmp directory and runs the script with --submodules-only, so it installs nothing. It passed 3 checks on Windows. Linux and macOS are not checked yet.
- tests/project-setup-system.test.ts runs the setup scripts with small replacement programs under the ignored tmp directory. It installs nothing and removes its fixtures. bun run test:project-setup runs both setup tests. The Linux and macOS cases passed on macOS; the Windows case is skipped there, so project-setup.ps1 is not run since it was moved. Real package names are checked only for the Rachana parts. The Rust installation is checked only with a replacement program.
- tests/line-limits.test.ts writes sample files under the ignored tmp directory and removes them. bun test tools/tests/line-limits.test.ts passed 5 checks on Windows.
- tests/app-icons.test.ts draws sample SVG files under the ignored tmp directory and removes them. It needs sharp from the application that contains this checkout. It passed 6 checks on Linux and 8 on macOS. A Linux desktop did not show the menu entry yet. The Android resources are not checked on a device.
- tests/repo-sync.test.ts uses local disposable Git repositories and no GitHub credentials. Keep generated fixtures under the ignored tmp directory. Run these checks only when authorized.
- bun run test:repo-sync passed 14 checks with 44 assertions on Windows. The active-branch publication check rejects a branch tracking a differently named remote branch. A real read-only Check covered the three registered applications and their six karatala dependency checkouts. macOS and actual user-started GitHub publication remain separate acceptance checks.

## Child DOX Index

- No child scopes.
