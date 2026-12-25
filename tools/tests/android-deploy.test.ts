import { afterAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { basename, delimiter, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Adapted from Shravanam tests/android-deploy.test.js. Processes are simulated; nothing is built or installed.
const tool = pathToFileURL(resolve(import.meta.dir, "../android/android-deploy.ts")).href;
const folders: string[] = [];
afterAll(async () => { for (const folder of folders) await rm(folder, { recursive: true, force: true }); });

async function deploy({ args = [] as string[], devices = "phone\tdevice", serial = "", failure = "", jdkVersion = "21.0.9", installedVersion = null as string | null, repeat = null as null | { args?: string[]; change?: boolean } } = {}) {
  const temporary = resolve(import.meta.dir, "../../tmp");
  await mkdir(temporary, { recursive: true });
  const directory = await mkdtemp(join(temporary, "android-deploy-"));
  folders.push(directory);
  const sdkTools = join(directory, "sdk", "platform-tools"), jdk = join(directory, "jdk"), installedJdk = join(directory, ".jdks", "temurin-21");
  const apkDirectory = join(directory, "android", "app", "build", "outputs", "apk", "debug");
  const suffix = process.platform === "win32" ? ".exe" : "";
  const versions: Record<string, { home: string; version: string }> = {};
  for (const [home, version] of [[jdk, jdkVersion], [installedJdk, installedVersion]] as const) {
    if (!version) continue;
    await mkdir(join(home, "bin"), { recursive: true });
    for (const name of ["java", "javac"]) await writeFile(join(home, "bin", name + suffix), "fixture");
    versions[join(home, "bin", "java" + suffix)] = { home, version };
  }
  await mkdir(sdkTools, { recursive: true }); await mkdir(apkDirectory, { recursive: true });
  await writeFile(join(sdkTools, `adb${suffix}`), "fixture");
  await writeFile(join(apkDirectory, "app-debug.apk"), "fixture APK");
  await writeFile(join(directory, "calls.jsonl"), "");
  await writeFile(join(directory, "deploy.ts"), `
    import { join } from "node:path";
    import { runAndroidDeploy } from ${JSON.stringify(tool)};
    await runAndroidDeploy({ root: import.meta.dir, appName: "Sample", alongsideName: "Sample Dev", async build({ alongside, run, gradle }) {
      if (await run([process.execPath, "run", "prepare:android"]) !== 0) return false;
      return run([...gradle, ":app:assembleDebug", "-PsampleAlongside=" + alongside], join(import.meta.dir, "android"));
    } });
  `);
  await writeFile(join(directory, "mock.js"), `
    import { appendFileSync } from "node:fs";
    import { join } from "node:path";
    process.env.ProgramFiles = process.env.DEPLOY_TEST_PROGRAMFILES;
    const versions = JSON.parse(process.env.DEPLOY_TEST_JDKS);
    const originalWhich = Bun.which;
    Bun.which = (name, options) => name === "java" ? null : originalWhich(name, options);
    Bun.spawn = (args, options) => {
      appendFileSync(join(import.meta.dir, "calls.jsonl"), JSON.stringify({ args, cwd: options.cwd, javaHome: options.env.JAVA_HOME, path: options.env.PATH || options.env.Path, gradleOptions: options.env.GRADLE_OPTS }) + "\\n");
      const output = value => new Response(value).body;
      if (args[1] === "-XshowSettings:properties") {
        const installed = versions[args[0]];
        return { exited: Promise.resolve(installed ? 0 : 1), stdout: output(""), stderr: output(installed ? "    java.version = " + installed.version + "\\n    java.home = " + installed.home + "\\n" : "unavailable") };
      }
      if (args[1] === "devices") return { exited: Promise.resolve(0), stdout: output("List of devices attached\\n" + process.env.DEPLOY_TEST_DEVICES), stderr: output("") };
      if (args[3] === "install") {
        const mismatch = process.env.DEPLOY_TEST_FAILURE === "signature" || process.env.DEPLOY_TEST_FAILURE === args[2];
        return { exited: Promise.resolve(mismatch ? 1 : 0), stdout: output(mismatch ? "" : "Success\\n"), stderr: output(mismatch ? "INSTALL_FAILED_UPDATE_INCOMPATIBLE\\n" : "") };
      }
      const failed = process.env.DEPLOY_TEST_FAILURE === (args.includes(":app:assembleDebug") ? "gradle" : "prepare");
      return { exited: Promise.resolve(failed ? 1 : 0) };
    };
  `);
  const env = { ...process.env, ANDROID_HOME: join(directory, "sdk"), JAVA_HOME: jdk, JAVA_HOME_21_X64: "", DEPLOY_TEST_PROGRAMFILES: join(directory, "Program Files"), USERPROFILE: directory, HOME: directory, ANDROID_SERIAL: serial, DEPLOY_TEST_DEVICES: devices, DEPLOY_TEST_FAILURE: failure, DEPLOY_TEST_JDKS: JSON.stringify(versions) };
  async function run(runArgs: string[]) {
    const child = Bun.spawn([process.execPath, "--preload", "./mock.js", "deploy.ts", ...runArgs], { cwd: directory, env, stdout: "pipe", stderr: "pipe" });
    const [code, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
    return { code, stdout, stderr };
  }
  if (repeat) {
    // The fixture is its own repository, so its sources are compared and not those of this repository.
    await writeFile(join(directory, ".gitignore"), "calls.jsonl\nandroid/\n");
    await writeFile(join(directory, "source.txt"), "first");
    for (const command of [["init", "--quiet"], ["add", "."], ["-c", "user.name=Test", "-c", "user.email=test@localhost", "commit", "--quiet", "-m", "sources"]]) expect(Bun.spawnSync(["git", ...command], { cwd: directory }).exitCode).toBe(0);
    expect((await run(args)).code).toBe(0);
    if (repeat.change) await writeFile(join(directory, "source.txt"), "second");
    await writeFile(join(directory, "calls.jsonl"), "");
  }
  const { code, stdout, stderr } = await run(repeat?.args ?? args);
  const calls = (await readFile(join(directory, "calls.jsonl"), "utf8")).trim().split("\n").filter(Boolean).map(line => JSON.parse(line) as { args: string[]; cwd: string; javaHome: string; path: string; gradleOptions?: string }).filter(call => call.args[1] !== "-XshowSettings:properties");
  return { code, stdout, stderr, calls, directory, jdk, installedJdk };
}

test("the application build runs with the selected JDK before the selected phone is updated", async () => {
  const result = await deploy({ args: ["--alongside"], devices: "emulator-5554\tdevice\nphone\tdevice\nother\tunauthorized", serial: "phone" });
  expect(result.stderr).toBe("");
  expect(result.code).toBe(0);
  expect(result.stdout).toContain("Building Sample Dev for phone.");
  expect(result.stdout).toContain("Sample Dev is ready on phone.");
  expect(result.calls).toHaveLength(4);
  expect(result.calls[1]!.args.slice(1)).toEqual(["run", "prepare:android"]);
  expect(result.calls[1]!.cwd).toBe(result.directory);
  expect(result.calls[2]!.cwd).toBe(join(result.directory, "android"));
  expect(result.calls[2]!.args.slice(-2)).toEqual([":app:assembleDebug", "-PsampleAlongside=true"]);
  expect(process.platform === "win32" ? result.calls[2]!.gradleOptions : result.calls[2]!.args.join(" ")).toContain(`-Dorg.gradle.java.home=${result.jdk}`);
  expect(result.calls[2]!.javaHome).toBe(result.jdk);
  expect(result.calls[2]!.path.startsWith(join(result.jdk, "bin") + delimiter)).toBe(true);
  expect(result.calls[3]!.args.slice(1, -1)).toEqual(["-s", "phone", "install", "-r"]);
  expect(basename(result.calls[3]!.args.at(-1)!)).toBe("app-debug.apk");
});

test("a ready device is required before the build", async () => {
  for (const options of [{ devices: "phone\tunauthorized" }, { serial: "other" }]) {
    const result = await deploy(options);
    expect(result.code).toBe(1);
    expect(result.calls).toHaveLength(1);
    expect(result.stderr).toMatch(/No authorized Android device|is not ready/);
  }
});

test.each([["prepare", 2], ["gradle", 3]])("a failed %s step does not install an APK left by an earlier build", async (failure, calls) => {
  const result = await deploy({ failure });
  expect(result.code).toBe(1);
  expect(result.stderr).toContain("Android debug build failed");
  expect(result.calls).toHaveLength(calls);
});

test("one build is installed on all ready devices, also when one of them fails", async () => {
  const devices = "phone\tdevice\ntablet\tdevice\nother\tunauthorized";
  const result = await deploy({ devices });
  expect(result.code).toBe(0);
  expect(result.calls).toHaveLength(5);
  expect(result.calls.slice(3).map(call => call.args[2])).toEqual(["phone", "tablet"]);
  const failed = await deploy({ devices, failure: "phone" });
  expect(failed.code).toBe(1);
  expect(failed.stderr).toContain("phone: Android rejected the update");
  expect(failed.stdout).toContain("Sample is ready on tablet.");
});

test("unchanged sources install the last APK without a build", async () => {
  const result = await deploy({ repeat: {} });
  expect(result.code).toBe(0);
  expect(result.stdout).toContain("The sources did not change.");
  expect(result.calls.map(call => call.args[1])).toEqual(["devices", "-s"]);
});

test.each([[{ change: true }], [{ args: ["--rebuild"] }], [{ args: ["--alongside"] }]])("a changed source, --rebuild and the other application build again: %p", async repeat => {
  const result = await deploy({ repeat });
  expect(result.code).toBe(0);
  expect(result.stdout).toContain("Building Sample");
  expect(result.calls).toHaveLength(4);
});

test("a signing mismatch names the separate application", async () => {
  const result = await deploy({ failure: "signature" });
  expect(result.code).toBe(1);
  expect(result.stderr).toContain("bun run android:deploy --alongside");
  expect((await deploy({ failure: "signature", args: ["--alongside"] })).stderr).toContain("installed Sample Dev");
});

test("an incompatible JDK stops before the build, and JDK 21 in .jdks is preferred", async () => {
  const old = await deploy({ jdkVersion: "17.0.17" });
  expect(old.code).toBe(1);
  expect(old.calls).toHaveLength(1);
  expect(old.stderr).toContain("Java 17.0.17");
  expect(old.stderr).toContain("Install JDK 21");
  const preferred = await deploy({ jdkVersion: "24.0.2", installedVersion: "21.0.9" });
  expect(preferred.code).toBe(0);
  expect(preferred.calls[1]!.javaHome).toBe(preferred.installedJdk);
});

test("unknown arguments show the usage", async () => {
  const result = await deploy({ args: ["--fast"] });
  expect(result.code).toBe(1);
  expect(result.calls).toHaveLength(0);
  expect(result.stderr).toContain("bun run android:deploy [--alongside] [--rebuild]");
});
