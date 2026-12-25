import { existsSync } from "node:fs";
import { join } from "node:path";
import { androidJava } from "./android-java.ts";
import { sourceFingerprint } from "./source-fingerprint.ts";

const windows = process.platform === "win32";
const usage = "bun run android:deploy [--alongside] [--rebuild]\nThe APK is installed on all connected devices. Set ANDROID_SERIAL to select one device.\nThe last APK is used again when the sources did not change. Use --rebuild to build it again, for example after you installed the dependencies again.";

export interface AndroidBuild {
  /** True when the debug copy is installed beside the released application. */
  alongside: boolean;
  /** True when --rebuild is given: do not use the results of an earlier build. */
  rebuild: boolean;
  /** The environment of the build, with JAVA_HOME, PATH and ANDROID_HOME set. */
  env: NodeJS.ProcessEnv;
  java: { home: string; version: string; major: number };
  /** Runs one command with the build environment and the terminal output. Returns its exit code. */
  run(args: string[], cwd?: string): Promise<number>;
  /** The Gradle wrapper command of this system, pinned to the selected JDK. Add the task names. */
  gradle: string[];
}

export interface AndroidDeployOptions {
  /** The project folder. */
  root: string;
  /** Names for messages, for example "Rachana" and "Rachana Dev". */
  appName: string;
  alongsideName: string;
  /** Builds the debug APK. A false result or an exit code other than 0 stops the deployment before installation. */
  build(build: AndroidBuild): Promise<boolean | number>;
  /** The built file; android/app/build/outputs/apk/debug/app-debug.apk in the project by default. */
  apk?: string;
}

function findAdb(env: NodeJS.ProcessEnv): string {
  const home = env.USERPROFILE || env.HOME;
  const defaultSdk = windows ? env.LOCALAPPDATA && join(env.LOCALAPPDATA, "Android", "Sdk") : home && join(home, process.platform === "darwin" ? "Library/Android/sdk" : "Android/Sdk");
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT || (defaultSdk && existsSync(defaultSdk) ? defaultSdk : undefined);
  const sdkAdb = sdk && join(sdk, "platform-tools", windows ? "adb.exe" : "adb");
  const adb = sdkAdb && existsSync(sdkAdb) ? sdkAdb : Bun.which("adb");
  if (!adb) throw new Error("ADB was not found. Install Android SDK Platform-Tools in Android Studio, then set ANDROID_HOME to the SDK folder or put adb on PATH.");
  if (sdk && !env.ANDROID_HOME) env.ANDROID_HOME = sdk;
  return adb;
}

/** Builds the current sources, or uses the last APK of the same sources, and updates the authorized devices with adb install -r, which keeps the application data. */
export async function deployAndroid(options: AndroidDeployOptions, alongside: boolean, rebuild = false): Promise<void> {
  const env = { ...process.env };
  const adb = findAdb(env);

  async function run(args: string[], cwd = options.root, capture = false) {
    const child = Bun.spawn(args, { cwd, env, stdin: "inherit", stdout: capture ? "pipe" : "inherit", stderr: capture ? "pipe" : "inherit" });
    if (!capture) return { code: await child.exited, stdout: "", stderr: "" };
    const [code, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout as ReadableStream).text(), new Response(child.stderr as ReadableStream).text()]);
    return { code, stdout, stderr };
  }

  const devices = await run([adb, "devices"], options.root, true);
  if (devices.code !== 0) throw new Error(`Cannot list ADB devices. ${devices.stderr.trim()}`);
  const ready = devices.stdout.split(/\r?\n/).map(line => /^(\S+)\s+device\s*$/.exec(line)?.[1]).filter((serial): serial is string => Boolean(serial));
  const selected = env.ANDROID_SERIAL;
  if (selected && !ready.includes(selected)) throw new Error(`ADB device '${selected}' is not ready. Check adb devices and unlock or reconnect the phone.`);
  if (!selected && ready.length === 0) throw new Error("No authorized Android device found. Connect by USB or Wireless debugging, accept the prompt on the phone, and check adb devices.");
  const serials = selected ? [selected] : ready;
  const app = alongside ? options.alongsideName : options.appName;
  const apk = options.apk ?? join(options.root, "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk");
  const recordPath = `${apk}.source.json`;
  const sources = sourceFingerprint(options.root);
  const apkHash = async () => new Bun.CryptoHasher("sha256").update(await Bun.file(apk).arrayBuffer()).digest("hex");

  async function isCurrent(): Promise<boolean> {
    if (rebuild || !sources || !await Bun.file(apk).exists() || !await Bun.file(recordPath).exists()) return false;
    const record = await Bun.file(recordPath).json().catch(() => null) as { sources?: string; alongside?: boolean; apk?: string } | null;
    return record?.sources === sources && record.alongside === alongside && record.apk === await apkHash();
  }

  if (await isCurrent()) console.log(`The sources did not change. Installing the last ${app} APK on ${serials.join(", ")}.`);
  else {
    await build();
    // Sources that changed during the build can be missing from the APK, so do not record it.
    if (sources && sourceFingerprint(options.root) === sources) await Bun.write(recordPath, JSON.stringify({ sources, alongside, apk: await apkHash() }));
  }

  // One device that fails must not stop the installation on the other devices.
  const results = await Promise.allSettled(serials.map(install));
  const failures = results.flatMap(result => result.status === "rejected" ? [(result.reason as Error).message] : []);
  if (failures.length > 0) throw new Error(failures.join("\n"));

  async function build() {
    const java = await androidJava(env);
    console.log(`Using Java ${java.version} from '${java.home}'.`);
    console.log(`Building ${app} for ${serials.join(", ")}.`);

    // The Gradle wrapper expands GRADLE_OPTS inside its Java call. Quotes keep Windows path characters literal. Other systems get the property as an argument.
    if (windows) env.GRADLE_OPTS = `${env.GRADLE_OPTS || ""} "-Dorg.gradle.java.home=${java.home}"`;
    const gradle = windows ? [env.ComSpec || env.COMSPEC || "cmd.exe", "/d", "/c", "gradlew.bat"] : ["sh", "./gradlew", `-Dorg.gradle.java.home=${java.home}`];
    const built = await options.build({ alongside, rebuild, env, java, gradle, run: async (args, cwd) => (await run(args, cwd)).code });
    if (built === false || typeof built === "number" && built !== 0) throw new Error("Android debug build failed. Fix the error above and run the command again.");
    if (!await Bun.file(apk).exists()) throw new Error(`APK not found at '${apk}'. Check the Gradle build output above.`);
  }

  async function install(serial: string) {
    const result = await run([adb, "-s", serial, "install", "-r", apk], options.root, true);
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    if (result.code !== 0) {
      if (`${result.stdout}\n${result.stderr}`.includes("INSTALL_FAILED_UPDATE_INCOMPATIBLE")) {
        const recovery = alongside ? `Use the same debug keystore as the installed ${options.alongsideName}.` : "Use the original signing key, or run bun run android:deploy --alongside to keep the installed app and its data.";
        throw new Error(`${serial}: Android rejected the update because the APK signing keys differ. ${recovery}`);
      }
      throw new Error(`${serial}: ADB could not install the APK. Check the error above and any confirmation prompt on the phone.`);
    }
    console.log(`${app} is ready on ${serial}.`);
  }
}

/** The command line of the application script: no argument, --alongside, --rebuild or --help. Sets the exit code 1 on an error. */
export async function runAndroidDeploy(options: AndroidDeployOptions, args: string[] = Bun.argv.slice(2)): Promise<void> {
  try {
    if (args.length === 1 && args[0] === "--help") console.log(usage);
    else if (args.every(argument => argument === "--alongside" || argument === "--rebuild")) await deployAndroid(options, args.includes("--alongside"), args.includes("--rebuild"));
    else throw new Error(`Unknown Android deploy arguments. Use ${usage}`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
