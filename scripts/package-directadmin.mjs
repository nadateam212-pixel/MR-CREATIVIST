import { cp, copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standaloneDir = path.join(root, ".next", "standalone");
const staticDir = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist", "directadmin");
const appDir = path.join(distDir, "app");

async function copyIfExists(source, target) {
  if (!existsSync(source)) return false;
  await cp(source, target, { recursive: true, force: true, dereference: true });
  return true;
}

async function main() {
  if (!existsSync(standaloneDir) || !existsSync(staticDir)) {
    throw new Error("Run npm run build before packaging for DirectAdmin.");
  }

  await rm(distDir, { recursive: true, force: true });
  await mkdir(appDir, { recursive: true });

  await cp(standaloneDir, appDir, {
    recursive: true,
    force: true,
    dereference: true
  });
  await rm(path.join(appDir, ".env"), { force: true });
  await rm(path.join(appDir, ".env.local"), { force: true });
  await rm(path.join(appDir, ".env.production"), { force: true });
  await rm(path.join(appDir, ".env.production.local"), { force: true });
  await mkdir(path.join(appDir, ".next"), { recursive: true });
  await cp(staticDir, path.join(appDir, ".next", "static"), {
    recursive: true,
    force: true,
    dereference: true
  });
  await copyIfExists(publicDir, path.join(appDir, "public"));
  await copyIfExists(
    path.join(root, ".env.directadmin.example"),
    path.join(appDir, ".env.example")
  );
  await copyIfExists(
    path.join(root, "README-DIRECTADMIN.md"),
    path.join(appDir, "README-DIRECTADMIN.md")
  );
  await writeFile(
    path.join(appDir, "directadmin-start.mjs"),
    [
      "import { existsSync, readFileSync } from 'node:fs';",
      "import { dirname, join } from 'node:path';",
      "import { fileURLToPath } from 'node:url';",
      "",
      "const appRoot = dirname(fileURLToPath(import.meta.url));",
      "process.chdir(appRoot);",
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
      "    const managedKey = ['DATABASE_URL', 'SQL_HOST', 'SQL_PORT', 'SQL_DATABASE', 'SQL_USER', 'SQL_PASSWORD'].includes(key) || key.startsWith('SMTP_') || key.startsWith('MAIL_') || ['EMAIL_FROM', 'EMAIL_REPLY_TO', 'SUPPORT_NOTIFICATION_EMAIL', 'AUTH_REQUIRE_LOGIN_OTP', 'AUTH_REQUIRE_REGISTRATION_OTP', 'APP_SOURCE_REVISION'].includes(key);",
      "    if (!key || (process.env[key] !== undefined && !managedKey)) continue;",
      "    process.env[key] = unquote(line.slice(index + 1));",
      "  }",
      "}",
      "",
      "loadEnv(join(appRoot, '.env'));",
      "delete process.env.MONGODB_URI;",
      "delete process.env.MONGODB_DB;",
      "delete process.env.MONGODB_DNS_SERVERS;",
      "await import('./server.js');",
      ""
    ].join("\n")
  );
  await copyFile(
    path.join(appDir, "directadmin-start.mjs"),
    path.join(appDir, "app.js")
  );
  await writeFile(
    path.join(appDir, "package.json"),
    JSON.stringify(
      {
        name: "mr-creativist-directadmin",
        version: "1.0.0",
        private: true,
        type: "module",
        main: "directadmin-start.mjs",
        scripts: {
          start: "node directadmin-start.mjs"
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
      '<FilesMatch "\\.(php|phtml|phar|cgi|pl|py|sh)$">',
      "Require all denied",
      "</FilesMatch>",
      ""
    ].join("\n")
  );

  await mkdir(path.join(appDir, "logs"), { recursive: true });
  await mkdir(path.join(appDir, "tmp"), { recursive: true });

  console.log(`DirectAdmin package ready: ${appDir}`);
  console.log(
    "Upload this directory as the DirectAdmin Node.js application root and run: node directadmin-start.mjs"
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
