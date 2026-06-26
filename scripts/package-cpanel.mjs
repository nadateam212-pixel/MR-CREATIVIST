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
  console.log("Upload this directory as the cPanel Node.js application root and run: node server.js");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
