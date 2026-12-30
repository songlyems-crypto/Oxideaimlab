const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    })
  : null;

let ready = false;
async function initializeDatabase() {
  if (!pool) {
    console.warn("DATABASE_URL is not configured; persistent storage is disabled.");
    return false;
  }
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(sql);
  ready = true;
  console.log("Wildland Survival PostgreSQL schema is ready.");
  return true;
}
async function health() {
  if (!pool || !ready) return { configured: Boolean(pool), connected: false };
  try { await pool.query("SELECT 1"); return { configured: true, connected: true }; }
  catch { return { configured: true, connected: false }; }
}
module.exports = { pool, initializeDatabase, health };
