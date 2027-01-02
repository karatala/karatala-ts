import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { copyFileSync, chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, join, resolve } from "node:path";

// Every program that could change the computer is a small replacement that only writes its name to a file. Nothing is installed.
const fixtures = resolve(import.meta.dir, `../../tmp/project-setup-system-${process.pid}-${Date.now()}`);
const gitTools = process.platform === "win32" ? resolve(spawnSync("git", ["--exec-path"], { encoding: "utf8" }).stdout.trim(), "..", "..", "..", "usr", "bin") : "";
const shell = process.platform === "win32" ? join(gitTools, "sh.exe") : "/bin/sh";
const systemPath = process.platform === "win32" ? gitTools : "/usr/bin:/bin";
const unix = test.skipIf(!existsSync(shell));
const everything = "name=Sample\nbun=1.4.4\ncmake=3.25\nmacos=cmake\nlinux=cmake cpp audio x11 webview file-dialog gio\nwindows=cmake cpp webview rust\n";
const aptLibraries = ["ca-certificates", "libasound2-dev", "libx11-dev", "libwebkit2gtk-4.1-dev", "libgtk-3-dev", "libsoup-3.0-dev", "libxdo-dev"];
let sequence = 0;

afterAll(() => rmSync(fixtures, { recursive: true, force: true }));

interface Computer { conf?: string; release?: string; system?: string; packages?: string[]; without?: string[]; bun?: string; cmake?: string; rust?: boolean; aptFails?: boolean }

function application(conf: string): string {
  const folder = join(fixtures, `case ${sequence++}`);
  mkdirSync(join(folder, "scripts"), { recursive: true });
  for (const extension of ["sh", "ps1", "ts"]) copyFileSync(resolve(import.meta.dir, `../project-setup.${extension}`), join(folder, "scripts", `setup.${extension}`));
  writeFileSync(join(folder, "scripts", "setup.conf"), conf);
  return folder;
}

function runSetup(options: string[], computer: Computer) {
  const folder = application(computer.conf ?? everything);
  const programs = join(folder, "programs"), home = join(folder, "home"), journal = join(folder, "journal.txt").replaceAll("\\", "/");
  mkdirSync(programs); mkdirSync(home); writeFileSync(journal, "");
  const add = (name: string, body: string) => { if (computer.without?.includes(name)) return; const path = join(programs, name); writeFileSync(path, `#!/bin/sh\n${body}\n`); chmodSync(path, 0o755); };
  const record = (name: string) => `echo "${name} $*" >> "${journal}"`;
  add("uname", `echo ${computer.system ?? "Linux"}`);
  add("id", "echo 1000");
  add("sudo", '"$@"');
  add("apt-get", `${record("apt-get")}\n${computer.aptFails ? '[ "$1" = update ]' : ""}`);
  add("dnf", record("dnf"));
  add("pacman", `[ "$1" = -Q ] && exit 1\n${record("pacman")}`);
  add("brew", record("brew"));
  add("rpm", "exit 1");
  add("dpkg-query", `case " ${(computer.packages ?? []).join(" ")} " in *" $3 "*) printf installed ;; *) exit 1 ;; esac`);
  for (const name of ["git", "c++", "make", "unzip", "zenity", "gio", "xdg-open", "xcode-select"]) add(name, "exit 0");
  add("cmake", `echo "cmake version ${computer.cmake ?? "3.28.3"}"`);
  const bunProgram = (version: string) => `if [ "$1" = --version ]; then echo ${version}; else ${record("bun")}; fi`;
  if (computer.bun) add("bun", bunProgram(computer.bun));
  const cargo = `mkdir -p "$HOME/.cargo/bin"; printf '#!/bin/sh\\necho cargo 1.90.0\\n' > "$HOME/.cargo/bin/cargo"; chmod +x "$HOME/.cargo/bin/cargo"`;
  if (computer.rust) add("cargo", "echo cargo 1.90.0");
  writeFileSync(join(folder, "rustup-init"), `echo "rustup-init $*" >> "${journal}"\n${cargo}\n`);
  add("curl", `${record("curl")}\ncase "$2" in *rustup*) cat "${join(folder, "rustup-init").replaceAll("\\", "/")}" > "$4" ;; *) : > "$4" ;; esac`);
  writeFileSync(join(folder, "new-bun"), `#!/bin/sh\n${bunProgram("1.4.4")}\n`);
  add("bash", `echo "bash $2" >> "${journal}"\nmkdir -p "$HOME/.bun/bin"\ncp "${join(folder, "new-bun").replaceAll("\\", "/")}" "$HOME/.bun/bin/bun"\nchmod +x "$HOME/.bun/bin/bun"`);
  const release = join(folder, "os-release");
  writeFileSync(release, computer.release ?? "ID=linuxmint\nID_LIKE=\"ubuntu debian\"\n");
  const result = spawnSync(shell, ["scripts/setup.sh", ...options], { cwd: folder, encoding: "utf8", env: { PATH: [programs, systemPath].join(delimiter), HOME: home.replaceAll("\\", "/"), SETUP_OS_RELEASE: release.replaceAll("\\", "/"), SYSTEMROOT: process.env.SYSTEMROOT ?? "" } });
  return { code: result.status, output: result.stdout + result.stderr, journal: readFileSync(journal, "utf8").trim().split("\n").filter(Boolean) };
}

unix("the check shows missing parts on Linux Mint and changes nothing", () => {
  const result = runSetup(["--check"], { packages: ["libx11-dev"] });
  expect(result.code).toBe(1);
  expect(result.output).toContain("[ok]      libx11-dev");
  expect(result.output).toContain("[missing] libasound2-dev");
  expect(result.output).toContain("[missing] Bun 1.4.4");
  expect(result.journal).toEqual([]);
});

unix("setup installs only the missing packages, then Bun of the project version, then prepares the project", () => {
  const result = runSetup([], { packages: aptLibraries.filter(name => name !== "libasound2-dev" && name !== "libxdo-dev") });
  expect(result.output).toContain("Next: run the task Sample: Build (desktop)");
  expect(result.code).toBe(0);
  expect(result.journal.filter(line => !line.startsWith("curl"))).toEqual(["apt-get update", "apt-get install -y libasound2-dev libxdo-dev", "bash bun-v1.4.4", "bun run setup"]);
});

unix("an application gets only the parts that its setup.conf names, also with Windows line endings", () => {
  const conf = "name=Sample\r\nbun=1.4.4\r\nmacos=\r\nlinux=webview\r\n";
  const linux = runSetup([], { conf, bun: "99.0.0", without: ["cmake", "c++", "make", "zenity", "gio"] });
  expect(linux.code).toBe(0);
  expect(linux.journal).toEqual(["apt-get update", "apt-get install -y ca-certificates libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev libxdo-dev", "bun run setup"]);
  const mac = runSetup([], { conf, system: "Darwin", bun: "99.0.0", without: ["cmake"] });
  expect(mac.code).toBe(0);
  expect(mac.journal).toEqual(["bun run setup"]);
});

unix("the Rust part is installed once and is found in the home folder", () => {
  const conf = "name=Sample\nbun=1.4.4\nmacos=rust\nlinux=cpp rust\n";
  const check = runSetup(["--check"], { conf, system: "Darwin", bun: "99.0.0" });
  expect(check.code).toBe(1); expect(check.output).toContain("[missing] Rust"); expect(check.journal).toEqual([]);
  const missing = runSetup([], { conf, packages: aptLibraries, bun: "99.0.0" });
  expect(missing.code).toBe(0);
  expect(missing.journal.map(line => line.replace(/ -o .*/, ""))).toEqual(["curl -fsSL https://sh.rustup.rs", "rustup-init -y", "bun run setup"]);
  const installed = runSetup([], { conf, packages: aptLibraries, bun: "99.0.0", rust: true });
  expect(installed.code).toBe(0); expect(installed.output).toContain("[ok]      Rust"); expect(installed.journal).toEqual(["bun run setup"]);
});

unix("a second run installs no system parts and keeps a newer Bun, an older Bun is replaced", () => {
  const newer = runSetup([], { packages: aptLibraries, bun: "99.0.0" });
  expect(newer.code).toBe(0); expect(newer.journal).toEqual(["bun run setup"]);
  const older = runSetup([], { packages: aptLibraries, bun: "1.0.9" });
  expect(older.code).toBe(0); expect(older.journal).toContain("bash bun-v1.4.4");
});

unix("Fedora and Arch use their own package names", () => {
  const fedora = runSetup([], { release: "ID=fedora\n", bun: "99.0.0" });
  expect(fedora.journal[0]).toBe("dnf install -y alsa-lib-devel libX11-devel webkit2gtk4.1-devel gtk3-devel libsoup3-devel libxdo-devel");
  const arch = runSetup([], { release: "ID=manjaro\nID_LIKE=arch\n", bun: "99.0.0" });
  expect(arch.journal[0]).toBe("pacman -Syu --needed alsa-lib libx11 webkit2gtk-4.1 gtk3 libsoup3 xdotool");
});

unix("setup stops with a fix on an unknown system, old CMake, failed packages, a wrong option and a wrong part", () => {
  const unknown = runSetup([], { release: "ID=other\n" });
  expect(unknown.code).toBe(1); expect(unknown.output).toContain("WebKitGTK 4.1"); expect(unknown.journal).toEqual([]);
  const old = runSetup([], { packages: aptLibraries, bun: "99.0.0", cmake: "3.22.1" });
  expect(old.code).toBe(1); expect(old.output).toContain("CMake 3.25 or newer"); expect(old.journal).toEqual([]);
  const failed = runSetup([], { aptFails: true });
  expect(failed.code).toBe(1); expect(failed.output).toContain("were not installed"); expect(failed.journal).toHaveLength(2);
  const option = runSetup(["--chek"], {});
  expect(option.code).toBe(1); expect(option.output).toContain("--check");
  const part = runSetup([], { conf: "name=Sample\nbun=1.4.4\nlinux=webviev\n" });
  expect(part.code).toBe(1); expect(part.output).toContain("'webviev'"); expect(part.journal).toEqual([]);
});

test.skipIf(process.platform !== "win32")("the Windows check lists the named tools and installs nothing", () => {
  const check = (conf: string) => spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "scripts/setup.ps1", "-Check"], { cwd: application(conf), encoding: "utf8" });
  const all = check(everything);
  for (const name of ["Git", "CMake", "Visual Studio 2022", "WebView2", "Rust", "Bun", "submodules", "packages"]) expect(all.stdout).toMatch(new RegExp(`\\[(ok|missing)\\] +.*${name}`));
  expect(all.stdout).not.toContain("Installing");
  const small = check("name=Sample\nbun=1.4.4\nwindows=webview\n");
  expect(small.stdout).toContain("WebView2"); expect(small.stdout).not.toContain("CMake");
}, 30000);
