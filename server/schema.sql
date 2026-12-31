CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY,
  display_name VARCHAR(32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS accounts (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  username VARCHAR(18) NOT NULL UNIQUE,
  email VARCHAR(254),
  password_hash VARCHAR(128) NOT NULL,
  password_salt VARCHAR(64) NOT NULL,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES accounts(player_id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS account_sessions_expiry_idx ON account_sessions(expires_at);
CREATE TABLE IF NOT EXISTS player_profiles (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS player_inventories (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS world_wipes (
  id BIGSERIAL PRIMARY KEY,
  server_id VARCHAR(64) NOT NULL,
  seed BIGINT NOT NULL,
  biome_layout JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_wipe_per_server
  ON world_wipes(server_id) WHERE ended_at IS NULL;
CREATE TABLE IF NOT EXISTS world_structures (
  id UUID PRIMARY KEY,
  server_id VARCHAR(64) NOT NULL,
  wipe_id BIGINT REFERENCES world_wipes(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES players(id) ON DELETE SET NULL,
  structure_type VARCHAR(48) NOT NULL,
  material VARCHAR(24) NOT NULL,
  position JSONB NOT NULL,
  health INTEGER NOT NULL DEFAULT 100,
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS world_structures_server_wipe_idx ON world_structures(server_id,wipe_id);
CREATE TABLE IF NOT EXISTS loot_containers (
  id UUID PRIMARY KEY,
  server_id VARCHAR(64) NOT NULL,
  wipe_id BIGINT REFERENCES world_wipes(id) ON DELETE CASCADE,
  monument_id VARCHAR(80) NOT NULL,
  loot JSONB NOT NULL DEFAULT '[]'::jsonb,
  respawns_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS player_keycards (
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  card_type VARCHAR(12) NOT NULL CHECK (card_type IN ('green','blue','red')),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  PRIMARY KEY(player_id,card_type)
);
CREATE TABLE IF NOT EXISTS turrets (
  id UUID PRIMARY KEY,
  structure_id UUID UNIQUE REFERENCES world_structures(id) ON DELETE CASCADE,
  weapon_id VARCHAR(64),
  ammunition JSONB NOT NULL DEFAULT '{}'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS server_settings (
  server_id VARCHAR(64) PRIMARY KEY,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_game_saves (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  server_id VARCHAR(64) NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(player_id, server_id)
);

CREATE TABLE IF NOT EXISTS world_resource_states (
  server_id VARCHAR(64) NOT NULL,
  resource_id VARCHAR(40) NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0 AND amount <= 100),
  respawns_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(server_id,resource_id)
);

CREATE TABLE IF NOT EXISTS player_game_save_backups (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  server_id VARCHAR(64) NOT NULL,
  data JSONB NOT NULL,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS player_game_save_backups_lookup_idx ON player_game_save_backups(player_id,server_id,saved_at DESC);

CREATE TABLE IF NOT EXISTS world_objects (
  id VARCHAR(64) PRIMARY KEY,
  server_id VARCHAR(64) NOT NULL,
  owner_id UUID REFERENCES players(id) ON DELETE SET NULL,
  object_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS world_objects_server_idx ON world_objects(server_id,created_at);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS email VARCHAR(254);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_email_unique_idx ON accounts (LOWER(email)) WHERE email IS NOT NULL;
CREATE TABLE IF NOT EXISTS security_audit_logs (
 id BIGSERIAL PRIMARY KEY,event_type VARCHAR(40) NOT NULL,
 player_id UUID REFERENCES players(id) ON DELETE SET NULL,
 email_hash CHAR(64),ip_masked VARCHAR(64),ip_hash CHAR(64),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS security_audit_logs_created_idx ON security_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS security_audit_logs_player_idx ON security_audit_logs(player_id,created_at DESC);
