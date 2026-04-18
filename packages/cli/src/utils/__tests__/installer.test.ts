import { describe, test, expect, vi, beforeEach } from "vitest";
import { installSkillFiles } from "../installer.js";
import { mkdir, writeFile } from "fs/promises";
import { resolve, sep } from "path";

vi.mock("fs/promises", () => ({
  mkdir: vi.fn(),
  writeFile: vi.fn(),
  rm: vi.fn(),
  symlink: vi.fn(),
  lstat: vi.fn(),
}));

describe("installSkillFiles", () => {
  const targetDir = resolve("/tmp/target");
  const skillName = "test-skill";
  const skillDir = resolve(targetDir, skillName);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("installs files within the skill directory", async () => {
    const files = [
      { path: "index.js", content: "console.log('hello')" },
      { path: "utils/helper.js", content: "export const a = 1" },
    ];

    await installSkillFiles(skillName, files, targetDir);

    expect(mkdir).toHaveBeenCalledWith(skillDir, { recursive: true });
    expect(mkdir).toHaveBeenCalledWith(resolve(skillDir, "utils"), { recursive: true });
    expect(writeFile).toHaveBeenCalledWith(resolve(skillDir, "index.js"), "console.log('hello')");
    expect(writeFile).toHaveBeenCalledWith(resolve(skillDir, "utils/helper.js"), "export const a = 1");
  });

  test("throws error if file path attempts directory traversal (upwards)", async () => {
    const files = [
      { path: "../traversal.js", content: "malicious" },
    ];

    await expect(installSkillFiles(skillName, files, targetDir)).rejects.toThrow(
      /resolves outside the target directory/
    );
  });

  test("throws error if file path attempts directory traversal (sideways)", async () => {
    const files = [
      { path: "../other-skill/malicious.js", content: "malicious" },
    ];

    await expect(installSkillFiles(skillName, files, targetDir)).rejects.toThrow(
      /resolves outside the target directory/
    );
  });

  test("throws error if file path is absolute and outside skillDir", async () => {
    const files = [
      { path: "/etc/passwd", content: "malicious" },
    ];

    await expect(installSkillFiles(skillName, files, targetDir)).rejects.toThrow(
      /resolves outside the target directory/
    );
  });

  test("prevents bypass with similar prefix", async () => {
     // If skillDir is /tmp/target/test-skill
     // and we try to write to /tmp/target/test-skill-extra/file.js
     const files = [
         { path: "../test-skill-extra/file.js", content: "bypass" }
     ];
     await expect(installSkillFiles(skillName, files, targetDir)).rejects.toThrow(
        /resolves outside the target directory/
      );
  });
});
