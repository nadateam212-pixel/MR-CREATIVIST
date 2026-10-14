import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import "dotenv/config";

const root = process.cwd();
const appDir = path.join(root, "dist", "directadmin", "app");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function env(name, fallback = "") {
  return String(process.env[name] ?? fallback).trim();
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, "'\\''")}'`;
}

function assertSafeRemotePath(value, label) {
  if (
    !value.startsWith("/home/") ||
    value === "/home/" ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    throw new Error(
      `${label} must be an explicit application path below /home/.`
    );
  }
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
  const user = env("DIRECTADMIN_SSH_USER");
  const host = env("DIRECTADMIN_SSH_HOST");
  if (!user || !host) return "";
  return `${user}@${host}`;
}

async function main() {
  const target = sshTarget();
  const port = env("DIRECTADMIN_SSH_PORT", "22");
  const remoteAppDir = env("DIRECTADMIN_REMOTE_APP_DIR");
  const restartCommand = env("DIRECTADMIN_RESTART_COMMAND");
  const disableDirs = env("DIRECTADMIN_DISABLE_PUBLIC_DIRS");
  const remoteBackupDir = env(
    "DIRECTADMIN_REMOTE_BACKUP_DIR",
    `${remoteAppDir}.backups`
  );
  const databaseBackupCommand = env("DIRECTADMIN_DATABASE_BACKUP_COMMAND");

  if (!target || !remoteAppDir) {
    throw new Error(
      "Set DIRECTADMIN_SSH_USER, DIRECTADMIN_SSH_HOST, and DIRECTADMIN_REMOTE_APP_DIR before deploying."
    );
  }

  assertSafeRemotePath(remoteAppDir, "DIRECTADMIN_REMOTE_APP_DIR");
  assertSafeRemotePath(remoteBackupDir, "DIRECTADMIN_REMOTE_BACKUP_DIR");

  if (!existsSync(appDir)) {
    await run(npmCommand, ["run", "build:directadmin"], { cwd: root });
  }

  const deploymentStamp = new Date()
    .toISOString()
    .replace(/\D/g, "")
    .slice(0, 14);
  const backupCommands = [
    "set -eu",
    `app_dir=${shellQuote(remoteAppDir)}`,
    `backup_dir=${shellQuote(remoteBackupDir)}`,
    `deployment_stamp=${shellQuote(deploymentStamp)}`,
    'mkdir -p "$backup_dir"',
    databaseBackupCommand || "",
    'if [ -d "$app_dir" ]; then tar -czf "$backup_dir/app-$deployment_stamp.tar.gz" --exclude="./logs" --exclude="./tmp" -C "$app_dir" .; fi',
    'mkdir -p "$app_dir"'
  ].filter(Boolean);

  await run("ssh", [
    "-p",
    port,
    target,
    backupCommands.join("; ")
  ]);
  console.log(
    `Remote application backup prepared in ${remoteBackupDir} before upload.`
  );

  await run("scp", [
    "-P",
    port,
    "-r",
    `${appDir}${path.sep}.`,
    `${target}:${remoteAppDir}`
  ]);

  if (disableDirs) {
    const script = disableDirs
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map(
        (dir) =>
          `if [ -d ${shellQuote(dir)} ]; then chmod -R go-rwx ${shellQuote(dir)}; mv ${shellQuote(dir)} ${shellQuote(`${dir}.disabled-${deploymentStamp}`)}; fi`
      )
      .join("; ");

    if (script) await run("ssh", ["-p", port, target, script]);
  }

  if (restartCommand) {
    await run("ssh", ["-p", port, target, restartCommand]);
  }

  console.log("DirectAdmin deployment upload completed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
