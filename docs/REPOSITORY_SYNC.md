# Repository synchronization

Owner: karatala-ts tools/repo-sync.ts owns the optional Bun command. Applications own their task paths, shared VS Code workspace and pinned dependency revisions. Runtime packages do not import this tool.

## Start on Windows or macOS

Open the project's versioned .code-workspace file and install the recommended seunlanlege.action-buttons extension if needed. The Download and Send status-bar buttons run the tasks Git: Download changes and Git: Send commits, and retain existing global Action Buttons. Git: Status and Git: Update shared code are also available through Run Task. docs/PROJECT_LAYOUT.md owns these names. No install, build, commit or deployment runs with these commands.

Each task registers its current Git root in ~/.config/karatala/repositories.json. Run Git: Status once in each project on each computer. Later commands inspect all registered projects, including separate shared checkouts. Paths and account settings stay local; do not copy this registry between operating systems. To remove or move a project, edit its path in that file. A missing project is an error, not a skipped success.

```sh
bun vendor/shared/tools/repo-sync.ts check --root . --name Rachana
bun vendor/shared/tools/repo-sync.ts start
bun vendor/shared/tools/repo-sync.ts handoff --preview
bun vendor/shared/tools/repo-sync.ts handoff
bun vendor/shared/tools/repo-sync.ts update-deps
bun vendor/shared/tools/repo-sync.ts publish
```

KoMandir's repository root uses folder-sync/vendor/shared/tools/repo-sync.ts. --config selects another registry for an isolated checkout. --preview fetches and reports a plan without changing checkout files or pushing.

## Commands

| Command | Contract |
| --- | --- |
| check | Fetch origin serially for project roots and initialized karatala GitHub submodules. Show active branch, outgoing/incoming commits and local changes for each physical checkout. Report other tracked outgoing branches without publishing them. |
| start | Fast-forward clean project branches. For changed application pins, advance a clean tracked dependency branch only when its current commit is an ancestor of the published pinned commit. Do not follow a dependency's latest branch tip implicitly. Report detached, dirty, divergent or locally advanced checkouts. |
| update-deps | Explicitly fast-forward clean karatala dependency branches to their upstream. Require the branch recorded in .gitmodules. Review and commit resulting application pin changes before handoff. |
| handoff | Preflight all active branches and duplicate copies before any push. Push dependencies before their parents, with Git's recursive publication check. Refresh repeated copies after another copy publishes. Never auto-commit or force push. Dirty files, changed pins or other tracked outgoing branches leave an incomplete result even when active commits were published. |
| publish | Send the committed dev branch of this karatala-ts checkout to origin/dev. Fetch, merge a newer origin/dev, push and repeat after a rejected push. Uncommitted files do not change. When they overlap the new commits, the checkout stays at its old commit and the command reports it. On a conflict it sends nothing and names the files. It needs Git 2.40 or newer. |

The tool never resets, switches branches, rebases or stashes. It does not initialize or update third-party dependencies. An uninitialized karatala dependency needs an explicit git submodule update --init --recursive in its owning project first. Normal pinned detached checkouts can be inspected; choose the intended tracked branch before editing or updating one. Other branches without an upstream, including local backup branches, are outside automatic publication.

Git operations across repositories are not one transaction. On an error the tool stops publication and reports the repository; earlier successful pushes remain published. An unfinished handoff exits with code 1. Invalid arguments or registry errors exit with code 2. Uncommitted files and local stashes do not travel to the other computer.

The registry lock prevents two button runs at once. If a process was interrupted, inspect the PID in repositories.json.lock. Move that lock aside only after that process has stopped.

## Credentials and Git settings

Use the normal Git Credential Manager on Windows and GCM/Keychain or an existing SSH agent on macOS. Network operations run serially and reuse the Git helper. The tool does not read, log or store tokens or passwords. Initial sign-in and renewed account approval remain Git/OS actions.

When GCM contains several accounts, select the working GitHub account locally in each repository. Verify that it can fetch the private project and organization repositories. Do not version a personal username or blindly apply it on another computer. For the same account, leave GitHub credential.useHttpPath at its normal shared-host default unless account policy requires separate repository credentials.

```sh
git config credential.https://github.com.username YOUR_GITHUB_LOGIN
git config pull.ff only
git config push.recurseSubmodules check
```

The shared workspaces enable git.autofetch, git.autorefresh and submodule detection. Incoming/outgoing counts require a tracked branch and reflect the last fetch. The Source Control file-change badge is separate. The command report covers all registered copies instead of only the repository selected in VS Code.

## Agent rule

Before editing, fetch the project and initialized karatala submodules. Inspect branches, upstreams, local changes and unpublished commits. Fast-forward only clean task branches. Preserve application pins unless dependency adoption is in scope. Never automatically stash, rebase, reset or switch branches. Publish completed karatala-ts commits with the publish command, as the root AGENTS.md of this repository describes; never push an application repository automatically. Before handoff report remaining local work and unpublished dependency commits.

## Verification

- ✅ On Windows, bun run test:repo-sync passed 14 local Git checks with 44 assertions. The standalone TypeScript check passed. Fixtures remain under ignored tmp/. The live Check command fetched and reported all nine registered project/dependency checkouts without an authentication prompt.
- [ ] Verify actual macOS credentials, task buttons and path registration on that computer.
- [ ] Verify a user-started GitHub handoff after publishing and connecting this tool. Agent setup does not push.
