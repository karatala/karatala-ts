import { describe, expect, test } from "bun:test";
import { ProcessError, runProcess } from "../../src/process/index";

const bun = process.execPath;

describe("runProcess", () => {
  test("collects output, input and the exit code", async () => {
    const result = await runProcess(bun, ["-e", "let text = ''; for await (const chunk of Bun.stdin.stream()) text += new TextDecoder().decode(chunk); console.log(text.toUpperCase()); console.error('note'); process.exit(3)"], { input: "abc" });
    expect(result.exitCode).toBe(3);
    expect(result.stdout.trim()).toBe("ABC");
    expect(result.stderr.trim()).toBe("note");
  });
  test("stops a program after the time limit", async () => {
    const error = await runProcess(bun, ["-e", "setTimeout(() => {}, 30000)"], { timeoutMs: 300 }).catch(caught => caught);
    expect(error).toBeInstanceOf(ProcessError);
    expect((error as ProcessError).code).toBe("timeout");
  });
  test("stops a program that writes too much", async () => {
    const error = await runProcess(bun, ["-e", "process.stdout.write('x'.repeat(100000)); setTimeout(() => {}, 30000)"], { maxOutputBytes: 1000 }).catch(caught => caught);
    expect((error as ProcessError).code).toBe("output-limit");
  });
  test("cancels with an abort signal", async () => {
    const controller = new AbortController();
    const running = runProcess(bun, ["-e", "setTimeout(() => {}, 30000)"], { signal: controller.signal });
    setTimeout(() => controller.abort(), 200);
    const error = await running.catch(caught => caught);
    expect((error as ProcessError).code).toBe("aborted");
  });
  test("reports a missing program", async () => {
    const error = await runProcess("karatala-missing-program-for-test", []).catch(caught => caught);
    expect((error as ProcessError).code).toBe("spawn-failed");
    expect((error as Error).message).toContain("karatala-missing-program-for-test");
  });
});
