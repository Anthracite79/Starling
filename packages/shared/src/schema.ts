// Raw SQL migrations — run in order, idempotent via CREATE TABLE IF NOT EXISTS
export const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,

  `INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES ('default', 'My Workspace', unixepoch())`,

  `CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL DEFAULT 'default',
    platform TEXT NOT NULL,
    handle TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    capabilities TEXT NOT NULL DEFAULT '{}',
    credentials_enc TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL DEFAULT 'default',
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    scheduled_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS post_targets (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    platform_post_id TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    error TEXT,
    published_at INTEGER
  )`,

  `CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,
    file_path TEXT,
    url TEXT,
    mime_type TEXT,
    width INTEGER,
    height INTEGER,
    alt_text TEXT,
    created_at INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS engagement_snapshots (
    id TEXT PRIMARY KEY,
    post_target_id TEXT NOT NULL REFERENCES post_targets(id) ON DELETE CASCADE,
    likes INTEGER NOT NULL DEFAULT 0,
    reposts INTEGER NOT NULL DEFAULT 0,
    replies INTEGER NOT NULL DEFAULT 0,
    impressions INTEGER,
    captured_at INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS inbox_items (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    platform_item_id TEXT NOT NULL,
    type TEXT NOT NULL,
    author_handle TEXT,
    author_name TEXT,
    author_avatar TEXT,
    content TEXT NOT NULL DEFAULT '',
    url TEXT,
    in_reply_to TEXT,
    read_at INTEGER,
    assigned_to TEXT,
    replied_at INTEGER,
    created_at INTEGER NOT NULL
  )`,

  `CREATE UNIQUE INDEX IF NOT EXISTS inbox_items_unique ON inbox_items(account_id, platform_item_id)`,

  `CREATE TABLE IF NOT EXISTS listening_queries (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL DEFAULT 'default',
    query TEXT NOT NULL,
    platforms TEXT NOT NULL DEFAULT '[]',
    active INTEGER NOT NULL DEFAULT 1,
    last_checked_at INTEGER,
    created_at INTEGER NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS listening_hits (
    id TEXT PRIMARY KEY,
    query_id TEXT NOT NULL REFERENCES listening_queries(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    platform_item_id TEXT NOT NULL,
    author_handle TEXT,
    author_name TEXT,
    content TEXT NOT NULL DEFAULT '',
    url TEXT,
    actioned INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,

  `CREATE UNIQUE INDEX IF NOT EXISTS listening_hits_unique ON listening_hits(query_id, account_id, platform_item_id)`,

  `CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    payload TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending',
    run_at INTEGER NOT NULL,
    started_at INTEGER,
    completed_at INTEGER,
    error TEXT,
    created_at INTEGER NOT NULL
  )`,

  `CREATE INDEX IF NOT EXISTS jobs_run_at ON jobs(status, run_at)`,

  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
]
