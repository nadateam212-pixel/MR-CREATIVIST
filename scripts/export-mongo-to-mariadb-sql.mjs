import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const uri = process.env.MONGODB_URI;
const database = process.env.MONGODB_DB || "mrcreativist";
if (!uri) throw new Error("MONGODB_URI is required only for the migration export.");

const outputDir = path.join(process.cwd(), "dist", "migration");
const outputPath = path.join(outputDir, "mongo-to-mariadb.sql");
const manifestPath = path.join(outputDir, "mongo-to-mariadb-manifest.json");

function jsonValue(value) {
  return JSON.stringify(value, (_key, item) => {
    if (item?._bsontype === "ObjectId") return item.toHexString();
    if (item?._bsontype === "Decimal128") return item.toString();
    if (item?._bsontype === "Binary") return item.toString("base64");
    return item;
  });
}

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

await mongoose.connect(uri, { dbName: database, serverSelectionTimeoutMS: 15_000 });
const db = mongoose.connection.db;
if (!db) throw new Error("MongoDB connection did not select a database.");

const collections = (await db.listCollections().toArray()).map((item) => item.name).sort();
const statements = [
  "SET NAMES utf8mb4;",
  "SET FOREIGN_KEY_CHECKS=0;",
  "START TRANSACTION;",
  `CREATE TABLE IF NOT EXISTS migration_audit (
    collection_name VARCHAR(128) NOT NULL PRIMARY KEY,
    source_count BIGINT UNSIGNED NOT NULL,
    imported_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    sha256 CHAR(64) NOT NULL,
    migrated_at DATETIME(3) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
];
const manifest = { source: database, generatedAt: new Date().toISOString(), totalDocuments: 0, collections: {} };

for (const name of collections) {
  if (!/^[a-z][a-z0-9_]*$/.test(name)) throw new Error(`Unsafe collection name: ${name}`);
  const documents = await db.collection(name).find({}).toArray();
  const serialized = documents.map((document) => jsonValue(document));
  const digest = createHash("sha256").update(serialized.join("\n")).digest("hex");
  manifest.collections[name] = { count: documents.length, sha256: digest };
  manifest.totalDocuments += documents.length;

  statements.push(`CREATE TABLE IF NOT EXISTS \`${name}\` (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    document JSON NOT NULL,
    created_at DATETIME(3) NULL,
    updated_at DATETIME(3) NULL,
    INDEX idx_created_at (created_at),
    INDEX idx_updated_at (updated_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`);
  statements.push(`DELETE FROM \`${name}\`;`);

  for (let offset = 0; offset < documents.length; offset += 100) {
    const batch = documents.slice(offset, offset + 100);
    if (!batch.length) continue;
    const values = batch.map((document) => {
      const json = jsonValue(document);
      const encoded = Buffer.from(json, "utf8").toString("base64");
      const id = String(document._id);
      const created = document.createdAt instanceof Date ? document.createdAt.toISOString().slice(0, 23).replace("T", " ") : null;
      const updated = document.updatedAt instanceof Date ? document.updatedAt.toISOString().slice(0, 23).replace("T", " ") : null;
      return `(${sqlString(id)}, CONVERT(FROM_BASE64(${sqlString(encoded)}) USING utf8mb4), ${created ? sqlString(created) : "NULL"}, ${updated ? sqlString(updated) : "NULL"})`;
    });
    statements.push(`INSERT INTO \`${name}\` (id, document, created_at, updated_at) VALUES\n${values.join(",\n")};`);
  }

  statements.push(`INSERT INTO migration_audit (collection_name, source_count, imported_count, sha256, migrated_at)
    VALUES (${sqlString(name)}, ${documents.length}, ${documents.length}, ${sqlString(digest)}, UTC_TIMESTAMP(3))
    ON DUPLICATE KEY UPDATE source_count=VALUES(source_count), imported_count=VALUES(imported_count), sha256=VALUES(sha256), migrated_at=VALUES(migrated_at);`);
}

statements.push("COMMIT;", "SET FOREIGN_KEY_CHECKS=1;");
await mkdir(outputDir, { recursive: true });
await writeFile(outputPath, `${statements.join("\n\n")}\n`, "utf8");
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
await mongoose.disconnect();
console.log(JSON.stringify({ outputPath, manifestPath, totalDocuments: manifest.totalDocuments, collections: collections.length }));
