import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import "dotenv/config";

const root = process.cwd();
const appDir = path.join(root, "dist", "cpanel", "app");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function env(name, fallback = "") {
  return String(process.env[name] ?? fallback).trim();
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      shell: false,
      ...options
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

function sshTarget() {
  const user = env("CPANEL_SSH_USER");
  const host = env("CPANEL_SSH_HOST");
  if (!user || !host) return "";
  return `${user}@${host}`;
}

async function main() {
  const target = sshTarget();
  const port = env("CPANEL_SSH_PORT", "22");
  const remoteAppDir = env("CPANEL_REMOTE_APP_DIR");
  const restartCommand = env("CPANEL_RESTART_COMMAND");
  const disableDirs = env("CPANEL_DISABLE_PUBLIC_DIRS");

  if (!target || !remoteAppDir) {
    throw new Error("Set CPANEL_SSH_USER, CPANEL_SSH_HOST, and CPANEL_REMOTE_APP_DIR before deploying.");
  }

  if (!existsSync(appDir)) {
    await run(npmCommand, ["run", "build:cpanel"], { cwd: root });
  }

  await run("ssh", ["-p", port, target, `mkdir -p '${remoteAppDir.replace(/'/g, "'\\''")}'`]);
  await run("scp", ["-P", port, "-r", `${appDir}${path.sep}.`, `${target}:${remoteAppDir}`]);

  if (disableDirs) {
    const script = disableDirs
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((dir) => `if [ -d '${dir.replace(/'/g, "'\\''")}' ]; then chmod -R go-rwx '${dir.replace(/'/g, "'\\''")}'; mv '${dir.replace(/'/g, "'\\''")}' '${dir.replace(/'/g, "'\\''")}.disabled-$(date +%Y%m%d%H%M%S)'; fi`)
      .join("; ");

    if (script) await run("ssh", ["-p", port, target, script]);
  }

  if (restartCommand) {
    await run("ssh", ["-p", port, target, restartCommand]);
  }

  console.log("cPanel deployment upload completed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
