import { existsSync } from "node:fs";
import { join } from "node:path";
import { androidJava } from "./android-java.ts";

const windows = process.platform === "win32";
const usage = "bun run android:deploy [--alongside]\nSet ANDROID_SERIAL to select a device when more than one is connected.";

export interface AndroidBuild {
  /** True when the debug copy is installed beside the released application. */
  alongside: boolean;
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

/** Builds the current sources and updates one authorized device with adb install -r, which keeps the application data. */
export async function deployAndroid(options: AndroidDeployOptions, alongside: boolean): Promise<void> {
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
  if (!selected && ready.length > 1) throw new Error(`Multiple Android devices are ready (${ready.join(", ")}). Set ANDROID_SERIAL to one listed serial and run again.`);
  const serial = selected || ready[0]!;
  const java = await androidJava(env);
  const app = alongside ? options.alongsideName : options.appName;
  console.log(`Using Java ${java.version} from '${java.home}'.`);
  console.log(`Building ${app} for ${serial}.`);

  // The Gradle wrapper expands GRADLE_OPTS inside its Java call. Quotes keep Windows path characters literal. Other systems get the property as an argument.
  if (windows) env.GRADLE_OPTS = `${env.GRADLE_OPTS || ""} "-Dorg.gradle.java.home=${java.home}"`;
  const gradle = windows ? [env.ComSpec || env.COMSPEC || "cmd.exe", "/d", "/c", "gradlew.bat"] : ["sh", "./gradlew", `-Dorg.gradle.java.home=${java.home}`];
  const built = await options.build({ alongside, env, java, gradle, run: async (args, cwd) => (await run(args, cwd)).code });
  if (built === false || typeof built === "number" && built !== 0) throw new Error("Android debug build failed. Fix the error above and run the command again.");
  const apk = options.apk ?? join(options.root, "android", "app", "build", "outputs", "apk", "debug", "app-debug.apk");
  if (!await Bun.file(apk).exists()) throw new Error(`APK not found at '${apk}'. Check the Gradle build output above.`);

  const install = await run([adb, "-s", serial, "install", "-r", apk], options.root, true);
  process.stdout.write(install.stdout);
  process.stderr.write(install.stderr);
  if (install.code !== 0) {
    if (`${install.stdout}\n${install.stderr}`.includes("INSTALL_FAILED_UPDATE_INCOMPATIBLE")) {
      const recovery = alongside ? `Use the same debug keystore as the installed ${options.alongsideName}.` : "Use the original signing key, or run bun run android:deploy --alongside to keep the installed app and its data.";
      throw new Error(`Android rejected the update because the APK signing keys differ. ${recovery}`);
    }
    throw new Error("ADB could not install the APK. Check the error above and any confirmation prompt on the phone.");
  }
  console.log(`${app} is ready on ${serial}.`);
}

/** The command line of the application script: no argument, --alongside or --help. Sets the exit code 1 on an error. */
export async function runAndroidDeploy(options: AndroidDeployOptions, args: string[] = Bun.argv.slice(2)): Promise<void> {
  try {
    if (args.length === 1 && args[0] === "--help") console.log(usage);
    else if (args.length === 0 || (args.length === 1 && args[0] === "--alongside")) await deployAndroid(options, args.length === 1);
    else throw new Error(`Unknown Android deploy arguments. Use ${usage}`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
