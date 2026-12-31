const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const SERVER_IDS = ["official-1x","loot-2x","loot-3x","loot-5x","loot-10x","loot-50x"];
const pools = new Map();
const poolsByUrl = new Map();
const ready = new Set();

function envName(serverId) {
  return "DATABASE_URL_" + serverId.replace(/-/g, "_").toUpperCase();
}
function poolFor(serverId) {
  if (!SERVER_IDS.includes(serverId)) return null;
  if (pools.has(serverId)) return pools.get(serverId);
  const connectionString = process.env.DATABASE_URL || process.env[envName(serverId)];
  if (!connectionString) return null;

  // Reuse one connection pool for server IDs that share the same PostgreSQL URL.
  let pool = poolsByUrl.get(connectionString);
  if (!pool) {
    pool = new Pool({
      connectionString,
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
      max: 4,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });
    pool.on("error", error => console.error("PostgreSQL pool error:", error.message));
    poolsByUrl.set(connectionString, pool);
  }
  pools.set(serverId, pool);
  return pool;
}

async function initializeDatabase(serverIds = SERVER_IDS) {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const groups = new Map();
  const results = {};

  for (const serverId of serverIds) {
    const pool = poolFor(serverId);
    if (!pool) {
      results[serverId] = { configured: false, connected: false };
      console.warn("No PostgreSQL URL configured for " + serverId + "; persistence is disabled.");
      continue;
    }
    if (!groups.has(pool)) groups.set(pool, []);
    groups.get(pool).push(serverId);
  }

  // Run schema creation once per distinct database, not once per logical server.
  await Promise.all(Array.from(groups.entries(), async ([pool, ids]) => {
    try {
      await pool.query(sql);
      for (const id of ids) {
        ready.add(id);
        results[id] = { configured: true, connected: true };
      }
      console.log("PostgreSQL database ready for: " + ids.join(", ") + ".");
    } catch (error) {
      for (const id of ids) {
        ready.delete(id);
        results[id] = { configured: true, connected: false, error: error.message };
      }
      console.error("PostgreSQL initialization failed for " + ids.join(", ") + ":", error.message);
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
  const configuredCount = Object.values(servers).filter(item => item.configured).length;
  const connectedCount = Object.values(servers).filter(item => item.connected).length;
  return {
    configured: configuredCount === SERVER_IDS.length,
    connected: connectedCount === SERVER_IDS.length,
    configuredCount,
    connectedCount,
    total: SERVER_IDS.length,
    servers
  };
}

async function savePlayerSnapshot(playerId, serverId, state, sleeping) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return false;
  await pool.query("INSERT INTO players(id,last_seen_at) VALUES($1,NOW()) ON CONFLICT(id) DO UPDATE SET last_seen_at=NOW()", [playerId]);
  const data = { serverId, state, sleeping: Boolean(sleeping), savedAt: new Date().toISOString() };
  await pool.query("INSERT INTO player_profiles(player_id,data,updated_at) VALUES($1,$2::jsonb,NOW()) ON CONFLICT(player_id) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()", [playerId, JSON.stringify(data)]);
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
  const result = await pool.query("SELECT player_id,data FROM player_profiles WHERE data->>'serverId'=$1 AND data->>'sleeping'='true'", [serverId]);
  return result.rows.map(row => ({ playerId: row.player_id, state: row.data?.state || null }));
}

async function loadWorldStructures(serverId) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return [];
  const result = await pool.query("SELECT state->'piece' AS piece FROM world_structures WHERE server_id=$1 AND state ? 'piece' ORDER BY created_at ASC", [serverId]);
  return result.rows.map(row => row.piece).filter(piece =>
    Array.isArray(piece) && piece.length === 6 && piece.every(Number.isFinite) &&
    piece[0] >= 0 && piece[0] <= 10 && Math.abs(piece[2]) <= 150 &&
    Math.abs(piece[3]) <= 50 && Math.abs(piece[4]) <= 150
  );
}
async function saveWorldStructure(serverId, piece, ownerId = null) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId) || !Array.isArray(piece) || piece.length !== 6 || !piece.every(Number.isFinite)) return false;
  const position = { x: piece[2], y: piece[3], z: piece[4], rotation: piece[5] };
  await pool.query("INSERT INTO world_structures(id,server_id,owner_id,structure_type,material,position,state) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)",
    [crypto.randomUUID(), serverId, ownerId, String(piece[0]), String(piece[1]), JSON.stringify(position), JSON.stringify({piece})]);
  return true;
}
async function removeWorldStructure(serverId, piece) {
  const pool = poolFor(serverId);
  if (!pool || !ready.has(serverId)) return false;
  await pool.query("DELETE FROM world_structures WHERE server_id=$1 AND state->'piece'=$2::jsonb", [serverId, JSON.stringify(piece)]);
  return true;
}


async function loadWorldObjects(serverId) { const pool=poolFor(serverId); if(!pool||!ready.has(serverId)) return []; const r=await pool.query('SELECT object_data FROM world_objects WHERE server_id=$1 ORDER BY created_at ASC LIMIT 250',[serverId]); return r.rows.map(x=>x.object_data).filter(Boolean); }
async function upsertWorldObject(serverId, ownerId, object) { const pool=poolFor(serverId); if(!pool||!ready.has(serverId)) return false; await pool.query('INSERT INTO world_objects(id,server_id,owner_id,object_data,updated_at) VALUES($1,$2,$3,$4::jsonb,NOW()) ON CONFLICT(id) DO UPDATE SET object_data=EXCLUDED.object_data,updated_at=NOW() WHERE world_objects.server_id=EXCLUDED.server_id',[object.id,serverId,ownerId,JSON.stringify(object)]); return true; }

async function saveWorldResourceState(serverId,resource){const pool=poolFor(serverId);if(!pool||!ready.has(serverId))return false;const respawnsAt=resource.respawn>0?new Date(resource.respawn):null;await pool.query('INSERT INTO world_resource_states(server_id,resource_id,amount,respawns_at,updated_at) VALUES($1,$2,$3,$4,NOW()) ON CONFLICT(server_id,resource_id) DO UPDATE SET amount=EXCLUDED.amount,respawns_at=EXCLUDED.respawns_at,updated_at=NOW()',[serverId,resource.id,resource.amount,respawnsAt]);return true}
async function loadWorldResourceStates(serverId){const pool=poolFor(serverId);if(!pool||!ready.has(serverId))return[];const r=await pool.query('SELECT resource_id,amount,EXTRACT(EPOCH FROM respawns_at)*1000 AS respawn FROM world_resource_states WHERE server_id=$1',[serverId]);return r.rows.map(v=>({id:v.resource_id,amount:v.amount,respawn:Number(v.respawn)||0}))}
async function saveGameState(playerId, serverId, data) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  const client=await pool.connect();try{await client.query('BEGIN');const current=await client.query('SELECT data FROM player_game_saves WHERE player_id=$1 AND server_id=$2 FOR UPDATE',[playerId,serverId]);if(current.rows[0]){await client.query('INSERT INTO player_game_save_backups(player_id,server_id,data) VALUES($1,$2,$3::jsonb)',[playerId,serverId,JSON.stringify(current.rows[0].data)]);await client.query('DELETE FROM player_game_save_backups WHERE id IN (SELECT id FROM player_game_save_backups WHERE player_id=$1 AND server_id=$2 ORDER BY saved_at DESC,id DESC OFFSET 5)',[playerId,serverId]);}await client.query('INSERT INTO player_game_saves(player_id,server_id,data,updated_at) VALUES($1,$2,$3::jsonb,NOW()) ON CONFLICT(player_id,server_id) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()',[playerId,serverId,JSON.stringify(data)]);await client.query('COMMIT');return true}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}
}
async function loadGameState(playerId, serverId) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  const r=await pool.query("SELECT data,updated_at FROM player_game_saves WHERE player_id=$1 AND server_id=$2",[playerId,serverId]);if(r.rows[0])return{data:r.rows[0].data,updatedAt:r.rows[0].updated_at,recovered:false};const backup=await pool.query('SELECT data,saved_at FROM player_game_save_backups WHERE player_id=$1 AND server_id=$2 ORDER BY saved_at DESC,id DESC LIMIT 1',[playerId,serverId]);return backup.rows[0]?{data:backup.rows[0].data,updatedAt:backup.rows[0].saved_at,recovered:true}:null;
}

async function writeSecurityAudit(eventType,playerId=null,emailHash=null,ipMasked=null,ipHash=null) {
 const pool=accountPool();if(!pool||!ready.has(SERVER_IDS[0]))return false;
 await pool.query("INSERT INTO security_audit_logs(event_type,player_id,email_hash,ip_masked,ip_hash) VALUES($1,$2,$3,$4,$5)",[eventType,playerId,emailHash,ipMasked,ipHash]);
 await pool.query("DELETE FROM security_audit_logs WHERE created_at < NOW() - INTERVAL '90 days'");return true;
}
async function pruneSecurityAudit() {
 const pool=accountPool();if(!pool||!ready.has(SERVER_IDS[0]))return 0;
 const result=await pool.query("DELETE FROM security_audit_logs WHERE created_at < NOW() - INTERVAL '90 days'");
 return result.rowCount||0;
}
async function readSecurityAudit(limit=100) {
 const pool=accountPool();if(!pool||!ready.has(SERVER_IDS[0]))throw new Error("DATABASE_UNAVAILABLE");
 await pruneSecurityAudit();
 const n=Math.max(1,Math.min(200,Number(limit)||100));
 const r=await pool.query("SELECT id,event_type,player_id,email_hash,ip_masked,ip_hash,created_at FROM security_audit_logs ORDER BY created_at DESC LIMIT $1",[n]);return r.rows;
}
async function close() {
  await Promise.allSettled(Array.from(new Set(poolsByUrl.values()), pool => pool.end()));
}

function accountPool() { return poolFor(SERVER_IDS[0]); }
async function createAccount(username, email, passwordHash, salt) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  const client=await pool.connect(); const playerId=crypto.randomUUID();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO players(id,display_name) VALUES($1,$2)",[playerId,username]);
    await client.query("INSERT INTO accounts(player_id,username,email,password_hash,password_salt,profile) VALUES($1,$2,$3,$4,$5,$6::jsonb)",[playerId,username.toLowerCase(),email.toLowerCase(),passwordHash,salt,JSON.stringify({name:username,preset:"traveler"})]);
    await client.query("COMMIT");
    return {playerId,profile:{name:username,preset:"traveler"}};
  } catch(error) { await client.query("ROLLBACK"); if(error.code==="23505") throw new Error(error.constraint==="accounts_email_unique_idx"?"EMAIL_TAKEN":"USERNAME_TAKEN"); throw error; }
  finally { client.release(); }
}
async function findAccount(username) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  const r=await pool.query("SELECT player_id,username,email,password_hash,password_salt,profile FROM accounts WHERE username=$1 OR LOWER(email)=$1 LIMIT 1",[username.toLowerCase()]);
  return r.rows[0]||null;
}
async function createAccountSession(playerId, tokenHash, expiresAt) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  await pool.query("INSERT INTO account_sessions(token_hash,player_id,expires_at) VALUES($1,$2,$3)",[tokenHash,playerId,expiresAt]);
}
async function rotateAccountSession(oldHash,newHash,expiresAt) { const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error('DATABASE_UNAVAILABLE'); const changed=await pool.query('UPDATE account_sessions AS s SET token_hash=$2,expires_at=$3 FROM accounts AS a WHERE s.player_id=a.player_id AND s.token_hash=$1 AND s.expires_at>NOW() RETURNING a.player_id,a.username,a.email,a.profile',[oldHash,newHash,expiresAt]); return changed.rows[0]||null; }
async function getAccountSession(tokenHash) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  const r=await pool.query("SELECT a.player_id,a.username,a.email,a.profile FROM account_sessions s JOIN accounts a ON a.player_id=s.player_id WHERE s.token_hash=$1 AND s.expires_at>NOW()",[tokenHash]);
  return r.rows[0]||null;
}
async function deleteAccountSession(tokenHash) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) return false;
  await pool.query("DELETE FROM account_sessions WHERE token_hash=$1",[tokenHash]); return true;
}
async function updateAccountProfile(playerId, profile) {
  const pool=accountPool(); if(!pool||!ready.has(SERVER_IDS[0])) throw new Error("DATABASE_UNAVAILABLE");
  await pool.query("UPDATE accounts SET profile=$2::jsonb,updated_at=NOW() WHERE player_id=$1",[playerId,JSON.stringify(profile)]);
  await pool.query("UPDATE players SET display_name=$2,last_seen_at=NOW() WHERE id=$1",[playerId,profile.name]);
  return true;
}

module.exports = { writeSecurityAudit, readSecurityAudit, pruneSecurityAudit, createAccount, findAccount, createAccountSession, getAccountSession, rotateAccountSession, deleteAccountSession, updateAccountProfile, saveGameState, loadGameState, initializeDatabase, health, savePlayerSnapshot, loadPlayerSnapshot, getSleepingPlayers, loadWorldStructures, saveWorldStructure, removeWorldStructure, loadWorldObjects, upsertWorldObject, saveWorldResourceState, loadWorldResourceStates, close, SERVER_IDS };
