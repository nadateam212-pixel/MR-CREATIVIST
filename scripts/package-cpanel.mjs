import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standaloneDir = path.join(root, ".next", "standalone");
const staticDir = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist", "cpanel");
const appDir = path.join(distDir, "app");

async function copyIfExists(source, target) {
  if (!existsSync(source)) return false;
  await cp(source, target, { recursive: true, force: true, dereference: true });
  return true;
}

async function main() {
  if (!existsSync(standaloneDir) || !existsSync(staticDir)) {
    throw new Error("Run npm run build before packaging for cPanel.");
  }

  await rm(distDir, { recursive: true, force: true });
  await mkdir(appDir, { recursive: true });

  await cp(standaloneDir, appDir, { recursive: true, force: true, dereference: true });
  await rm(path.join(appDir, ".env"), { force: true });
  await rm(path.join(appDir, ".env.local"), { force: true });
  await rm(path.join(appDir, ".env.production"), { force: true });
  await rm(path.join(appDir, ".env.production.local"), { force: true });
  await rm(path.join(appDir, ".intouch-proxy-secret.local"), { force: true });
  await mkdir(path.join(appDir, ".next"), { recursive: true });
  await cp(staticDir, path.join(appDir, ".next", "static"), { recursive: true, force: true, dereference: true });
  await copyIfExists(publicDir, path.join(appDir, "public"));
  await copyIfExists(path.join(root, ".env.cpanel.example"), path.join(appDir, ".env.example"));
  await copyIfExists(path.join(root, "README-CPANEL.md"), path.join(appDir, "README-CPANEL.md"));
  await writeFile(
    path.join(appDir, "cpanel-start.mjs"),
    [
      "import { existsSync, readFileSync } from 'node:fs';",
      "",
      "function unquote(value) {",
      "  const trimmed = value.trim();",
      "  if (!trimmed) return '';",
      "  if ((trimmed.startsWith('\"') && trimmed.endsWith('\"')) || (trimmed.startsWith(\"'\") && trimmed.endsWith(\"'\"))) {",
      "    if (trimmed.startsWith('\"')) {",
      "      try {",
      "        return JSON.parse(trimmed);",
      "      } catch {",
      "        return trimmed.slice(1, -1).replace(/\\\\n/g, '\\n').replace(/\\\\r/g, '\\r');",
      "      }",
      "    }",
      "    return trimmed.slice(1, -1);",
      "  }",
      "  return trimmed;",
      "}",
      "",
      "function loadEnv(file = '.env') {",
      "  if (!existsSync(file)) return;",
      "  for (const rawLine of readFileSync(file, 'utf8').split(/\\r?\\n/)) {",
      "    const line = rawLine.trim();",
      "    if (!line || line.startsWith('#')) continue;",
      "    const index = line.indexOf('=');",
      "    if (index <= 0) continue;",
      "    const key = line.slice(0, index).trim();",
      "    if (!key || process.env[key] !== undefined) continue;",
      "    process.env[key] = unquote(line.slice(index + 1));",
      "  }",
      "}",
      "",
      "loadEnv();",
      "await import('./server.js');",
      ""
    ].join("\n")
  );
  await writeFile(
    path.join(appDir, "package.json"),
    JSON.stringify(
      {
        name: "mr-creativist-cpanel",
        version: "1.0.0",
        private: true,
        type: "module",
        main: "cpanel-start.mjs",
        scripts: {
          start: "node cpanel-start.mjs"
        }
      },
      null,
      2
    ) + "\n"
  );

  const uploadDir = path.join(appDir, "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(
    path.join(uploadDir, ".htaccess"),
    [
      "Options -Indexes",
      "<FilesMatch \"\\.(php|phtml|phar|cgi|pl|py|sh)$\">",
      "Require all denied",
      "</FilesMatch>",
      ""
    ].join("\n")
  );

  await mkdir(path.join(appDir, "logs"), { recursive: true });
  await mkdir(path.join(appDir, "tmp"), { recursive: true });

  console.log(`cPanel package ready: ${appDir}`);
  console.log("Upload this directory as the cPanel Node.js application root and run: node cpanel-start.mjs");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
