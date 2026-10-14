import mysql from "mysql2/promise";
import { env } from "@/lib/env";

const state = globalThis.__mrCreativistSql ?? { pool: null, ready: false };
globalThis.__mrCreativistSql = state;

function config() {
  const uri = env("DATABASE_URL");
  if (uri?.startsWith("mysql://") || uri?.startsWith("mariadb://")) {
    const parsed = new URL(uri.replace(/^mariadb:/i, "mysql:"));
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ""),
      charset: "utf8mb4"
    };
  }
  return {
    host: env("SQL_HOST", "127.0.0.1"),
    port: Number(env("SQL_PORT", "3306")),
    user: env("SQL_USER"),
    password: env("SQL_PASSWORD"),
    database: env("SQL_DATABASE"),
    charset: "utf8mb4"
  };
}

export function hasSqlConfig() {
  const value = config();
  return Boolean(value.user && value.database);
}

export async function connectDatabase() {
  if (!hasSqlConfig()) throw new Error("MariaDB is not configured.");
  if (!state.pool) {
    state.pool = mysql.createPool({
      ...config(),
      waitForConnections: true,
      connectionLimit: Number(env("SQL_POOL_SIZE", "10")),
      queueLimit: 0,
      enableKeepAlive: true,
      decimalNumbers: true
    });
  }
  if (!state.ready) {
    await state.pool.query("SELECT 1");
    state.ready = true;
  }
  return state.pool;
}

export async function sqlPing() {
  const pool = await connectDatabase();
  await pool.query("SELECT 1 AS ok");
  return true;
}

export async function verifyMigrationAudit() {
  const pool = await connectDatabase();
  const [auditRows] = await pool.query("SELECT collection_name, source_count, imported_count FROM migration_audit ORDER BY collection_name");
  const mismatches = [];
  const dataChanges = [];
  let sourceDocuments = 0;
  let actualDocuments = 0;
  for (const row of auditRows) {
    const table = String(row.collection_name);
    if (!/^[a-z][a-z0-9_]*$/.test(table)) continue;
    const [countRows] = await pool.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
    const actual = Number(countRows[0]?.count ?? 0);
    const source = Number(row.source_count ?? 0);
    sourceDocuments += source;
    actualDocuments += actual;
    const imported = Number(row.imported_count ?? 0);
    if (imported !== source) {
      mismatches.push({ table, source, imported, actual });
    }
    if (actual !== source) {
      dataChanges.push({ table, source, actual, delta: actual - source });
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query("UPDATE migration_audit SET imported_count=imported_count WHERE collection_name=?", [auditRows[0]?.collection_name]);
    await connection.rollback();
  } finally {
    connection.release();
  }

  return {
    ok: auditRows.length === 32 && mismatches.length === 0,
    tables: auditRows.length,
    sourceDocuments,
    actualDocuments,
    postMigrationDocuments: actualDocuments - sourceDocuments,
    mismatches,
    dataChanges,
    writeProbe: "rollback-succeeded"
  };
}

export async function ensureDocumentTable(table) {
  if (!/^[a-z][a-z0-9_]*$/.test(table)) throw new Error(`Invalid SQL table: ${table}`);
  const pool = await connectDatabase();
  await pool.query(`CREATE TABLE IF NOT EXISTS \`${table}\` (
    id VARCHAR(64) NOT NULL PRIMARY KEY,
    document JSON NOT NULL,
    created_at DATETIME(3) NULL,
    updated_at DATETIME(3) NULL,
    INDEX idx_created_at (created_at),
    INDEX idx_updated_at (updated_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  return pool;
}

export function databaseState() {
  return { readyState: state.ready ? 1 : 0 };
}
