const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false }, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 }) : null;
let ready = false;
async function initializeDatabase() { if (!pool) { console.warn("DATABASE_URL is not configured; persistent storage is disabled."); return false; } const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"); await pool.query(sql); ready = true; console.log("Wildland Survival PostgreSQL schema is ready."); return true; }
async function health() { if (!pool || !ready) return { configured: Boolean(pool), connected: false }; try { await pool.query("SELECT 1"); return { configured: true, connected: true }; } catch { return { configured: true, connected: false }; } }
async function savePlayerSnapshot(playerId, serverId, state, sleeping) {
  if (!pool || !ready) return false;
  await pool.query("INSERT INTO players(id,last_seen_at) VALUES($1,NOW()) ON CONFLICT(id) DO UPDATE SET last_seen_at=NOW()", [playerId]);
  const data = { serverId: serverId || null, state, sleeping: Boolean(sleeping), savedAt: new Date().toISOString() };
  await pool.query("INSERT INTO player_profiles(player_id,data,updated_at) VALUES($1,$2::jsonb,NOW()) ON CONFLICT(player_id) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()", [playerId, JSON.stringify(data)]);
  return true;
}
async function loadPlayerSnapshot(playerId) { if (!pool || !ready) return null; const result = await pool.query("SELECT data FROM player_profiles WHERE player_id=$1", [playerId]); return result.rows[0]?.data || null; }
async function getSleepingPlayers(serverId) { if (!pool || !ready) return []; const result = await pool.query("SELECT player_id,data FROM player_profiles WHERE data->>'serverId'=$1 AND data->>'sleeping'='true'", [serverId]); return result.rows.map(row => ({ playerId: row.player_id, state: row.data?.state || null })); }
module.exports = { pool, initializeDatabase, health, savePlayerSnapshot, loadPlayerSnapshot, getSleepingPlayers };
