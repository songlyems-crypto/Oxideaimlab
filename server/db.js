const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");

// Each logical game server can override the shared database with its own URL.
// By default, all six game servers use the single Render PostgreSQL database
// provided through DATABASE_URL. Server-specific data remains separated by
// serverId in the stored profile/world records.
const SERVER_IDS = [
  "official-1x",
  "loot-2x",
  "loot-3x",
  "loot-5x",
  "loot-10x",
  "loot-50x"
];
const pools = new Map();
const ready = new Set();

function envName(serverId) {
  return "DATABASE_URL_" + serverId.replace(/-/g, "_").toUpperCase();
}

function poolFor(serverId) {
  if (!SERVER_IDS.includes(serverId)) return null;
  if (pools.has(serverId)) return pools.get(serverId);

  // Prefer a dedicated URL when explicitly configured; otherwise share the
  // Render-managed PostgreSQL connection across the logical game servers.
  const connectionString = process.env[envName(serverId)] || process.env.DATABASE_URL;
  if (!connectionString) return null;

  const pool = new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
    max: 2,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
  pool.on("error", error => console.error("PostgreSQL pool error (" + serverId + "):", error.message));
  pools.set(serverId, pool);
  return pool;
}

async function initializeDatabase(serverIds = SERVER_IDS) {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const results = {};
  await Promise.all(serverIds.map(async serverId => {
    const pool = poolFor(serverId);
    if (!pool) {
      results[serverId] = { configured: false, connected: false };
      console.warn("No PostgreSQL URL configured for " + serverId + "; persistence is disabled.");
      return;
    }
    try {
      await pool.query(sql);
      ready.add(serverId);
      results[serverId] = { configured: true, connected: true };
      console.log("PostgreSQL database ready for " + serverId + ".");
    } catch (error) {
      ready.delete(serverId);
      results[serverId] = { configured: true, connected: false, error: error.message };
      console.error("PostgreSQL initialization failed (" + serverId + "):", error.message);
    }
  }));
  return results;
}

async function health() {
  const servers = {};
  await Promise.all(SERVER_IDS.map(async serverId => {
    const pool = poolFor(serverId);
    if (!pool || !ready.has(serverId)) {
      servers[serverId] = { configured: Boolean(pool), connected: false };
      return;
    }
    try {
      await pool.query("SELECT 1");
      servers[serverId] = { configured: true, connected: true };
    } catch {
      servers[serverId] = { configured: true, connected: false };
    }
  }));
  const configured = Object.values(servers).filter(item => item.configured).length;
  const connected = Object.values(servers).filter(item => item.connected).length;
  return {
    configured: configured === SERVER_IDS.length,
    connected: connected === SERVER_IDS.length,
    configuredCount: configured,
    connectedCount: connected,
    total: SERVER_IDS.length,
    servers
  };
}

async function savePlayerSnapshot(playerId, serverId, state, sleeping) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return false;
  await pool.query(
    "INSERT INTO players(id,last_seen_at) VALUES($1,NOW()) ON CONFLICT(id) DO UPDATE SET last_seen_at=NOW()",
    [playerId]
  );
  const data = { serverId, state, sleeping: Boolean(sleeping), savedAt: new Date().toISOString() };
  await pool.query(
    "INSERT INTO player_profiles(player_id,data,updated_at) VALUES($1,$2::jsonb,NOW()) ON CONFLICT(player_id) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()",
    [playerId, JSON.stringify(data)]
  );
  return true;
}

async function loadPlayerSnapshot(playerId, serverId) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return null;
  const result = await pool.query("SELECT data FROM player_profiles WHERE player_id=$1", [playerId]);
  const data = result.rows[0]?.data || null;
  return data && data.serverId === serverId ? data : null;
}

async function getSleepingPlayers(serverId) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return [];
  const result = await pool.query(
    "SELECT player_id,data FROM player_profiles WHERE data->>'serverId'=$1 AND data->>'sleeping'='true'",
    [serverId]
  );
  return result.rows.map(row => ({ playerId: row.player_id, state: row.data?.state || null }));
}

async function close() {
  await Promise.allSettled(Array.from(pools.values(), pool => pool.end()));
}

module.exports = { initializeDatabase, health, savePlayerSnapshot, loadPlayerSnapshot, getSleepingPlayers, close, SERVER_IDS };
