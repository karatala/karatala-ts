import { describe, expect, test } from "bun:test";
import { openFolderCommand, openPathCommand, openUrlCommand, revealPathCommand } from "../../src/system-open/index";

describe("system-open commands", () => {
  test("files use the system association, never cmd /c start", () => {
    expect(openPathCommand("C:\\Music\\a.mp3", "win32")).toEqual({ command: "rundll32.exe", args: ["url.dll,FileProtocolHandler", "C:\\Music\\a.mp3"] });
    expect(openPathCommand("/music/a.mp3", "darwin")).toEqual({ command: "open", args: ["/music/a.mp3"] });
    expect(openPathCommand("/music/a.mp3", "linux")).toEqual({ command: "xdg-open", args: ["/music/a.mp3"] });
  });
  test("folders and reveal", () => {
    expect(openFolderCommand("C:\\Music", "win32")).toEqual({ command: "explorer.exe", args: ["C:\\Music"] });
    expect(revealPathCommand("C:\\Music\\a\"b.mp3", "win32")).toEqual({ command: "explorer.exe", args: ["/select,\"C:\\Music\\ab.mp3\""], windowsVerbatimArguments: true });
    expect(revealPathCommand("/music/a.mp3", "darwin")).toEqual({ command: "open", args: ["-R", "/music/a.mp3"] });
    expect(revealPathCommand("/music/a.mp3", "linux")).toEqual({ command: "xdg-open", args: ["/music"] });
  });
  test("links and invalid input", () => {
    expect(openUrlCommand("https://example.com/a b", "win32").args[1]).toBe("https://example.com/a%20b");
    expect(() => openUrlCommand("file:///C:/x.exe", "win32")).toThrow("http, https or mailto");
    expect(() => openUrlCommand("not a link", "linux")).toThrow("is invalid");
    expect(() => openPathCommand("", "win32")).toThrow("is not a full path");
  });
  test.each(["C:\\Music", "c:/Music/a.mp3", "\\\\server\\share\\a.mp3"])("full Windows path %s is accepted", path => {
    expect(openPathCommand(path, "win32").args[1]).toBe(path);
  });
  test.each(["ms-settings:display", "shell:startup", "file:///C:/x.exe", "https://example.com", "C:", "C:x.exe", "x.exe", "..\\x.exe", "\\Windows", "\\\\server", "/home/user", "C:\\a\0b"])("Windows rejects %j", path => {
    for (const command of [openPathCommand, openFolderCommand, revealPathCommand]) expect(() => command(path, "win32")).toThrow("C:\\Music");
  });
  test.each(["", "mailto:a@b.c", "file:///x", "x", "./x", "-R", "C:\\Music"])("macOS and Linux reject %j", path => {
    for (const platform of ["darwin", "linux"]) for (const command of [openPathCommand, openFolderCommand, revealPathCommand]) expect(() => command(path, platform)).toThrow("/home/user/Music");
  });
});
