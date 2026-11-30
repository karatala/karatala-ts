# Repository tools

## Purpose

- Own optional developer tools. Importing a shared runtime package must not load these tools or require Bun.

## Ownership

- repo-sync.ts owns the cross-platform Git check, start, handoff and dependency-update commands. docs/REPOSITORY_SYNC.md owns setup, credentials and operating limits. Consumers own their portable VS Code workspaces and task paths.

## Local Contracts

- Register local project paths in the user's private config directory. Discover initialized karatala GitHub submodules recursively; inspect every physical checkout, including repeated clones of the same repository. Do not change third-party checkouts.
- Fetch serially with the normal Git credential helper. Never read or store credentials. Do not change global Git configuration or trust settings.
- Start fast-forwards clean application branches and advances clean dependency branches only to the application's recorded commit. Dependency updates are explicit and use the configured submodule branch. Never stash, reset, rebase, switch branches, commit or force push.
- Handoff publishes active tracked dependency branches before application branches. Preflight divergence across all copies before any push. Check submodule publication and retain Git's recursive push check. Report dirty files and changed pins as an incomplete handoff, even when committed work was published. Other local branches are not automatically published.
- Keep action errors actionable and retain raw Git details only as terminal diagnostics. Serialize button runs with a private registry lock. A preview does not push or change checkout files.

## Verification

- tests/repo-sync.test.ts uses local disposable Git repositories and no GitHub credentials. Keep generated fixtures under the ignored tmp directory. Run these checks only when authorized.
- bun run test:repo-sync passed 10 checks with 31 assertions on Windows. The active-branch publication check rejects a branch tracking a differently named remote branch. A real read-only Check covered the three registered applications and their six karatala dependency checkouts. macOS and actual user-started GitHub publication remain separate acceptance checks.

## Child DOX Index

- No child scopes.
