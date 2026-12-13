import { strictEqual } from "node:assert/strict";
import { spawn } from "node:child_process";

export function runDriver(driver, cfg, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--no-warnings", driver, JSON.stringify(cfg)], {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      try {
        strictEqual(code, 0, `driver stderr: ${stderr}`);
        resolve(JSON.parse(stdout));
      } catch (err) {
        reject(err);
      }
    });
  });
}
