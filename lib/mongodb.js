// Compatibility exports retained while the application finishes its SQL naming cleanup.
// Runtime persistence is MariaDB only; this module never connects to MongoDB.
import { connectDatabase, hasSqlConfig } from "@/lib/sql-db";
import { env } from "@/lib/env";

export function hasMongoConfig() {
  return hasSqlConfig();
}

export function getMongoConnectionEnvName() {
  if (env("DATABASE_URL")?.match(/^(mysql|mariadb):\/\//i)) return "DATABASE_URL";
  if (env("SQL_DATABASE")) return "SQL_DATABASE";
  return null;
}

export function getMongoConnectionString() {
  return env("DATABASE_URL") || env("SQL_DATABASE");
}

export function isMongoConnectionError(error) {
  const message = String(error?.message ?? error ?? "");
  return /MariaDB|MySQL|SQL_|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|PROTOCOL_|ER_ACCESS_DENIED|ER_BAD_DB/i.test(message) ||
    ["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR"].includes(error?.code);
}

export function friendlyMongoError(error) {
  if (isMongoConnectionError(error)) {
    return "SYSTEM IS DOWN, TRY AGAIN LATER";
  }
  return "SYSTEM IS DOWN, TRY AGAIN LATER";
}

export async function connectMongoDB() {
  return connectDatabase();
}

export default connectMongoDB;
