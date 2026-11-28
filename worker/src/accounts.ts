import { getDb } from './db'
import { encrypt, decrypt } from './crypto'
import { getConnector } from '@starling/connectors'
import type { ConnectorConfig, Tokens } from '@starling/connectors'
import type { Account, Platform } from '@starling/shared'
import { nanoid } from 'nanoid'

interface AccountRow {
  id: string
  workspace_id: string
  platform: string
  handle: string
  display_name: string | null
  avatar_url: string | null
  capabilities: string
  credentials_enc: string | null
  status: string
  created_at: number
}

function rowToAccount(row: AccountRow): Account {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    platform: row.platform as Platform,
    handle: row.handle,
    displayName: row.display_name ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    capabilities: JSON.parse(row.capabilities),
    status: row.status as Account['status'],
    createdAt: row.created_at,
  }
}

export function listAccounts(workspaceId = 'default'): Account[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM accounts WHERE workspace_id = ?').all(workspaceId) as AccountRow[]
  return rows.map(rowToAccount)
}

export function getAccount(id: string): Account | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as AccountRow | undefined
  return row ? rowToAccount(row) : null
}

export function saveCredentials(accountId: string, cfg: ConnectorConfig, tokens: Tokens): void {
  const db = getDb()
  const payload = encrypt(JSON.stringify({ cfg, tokens }))
  db.prepare('UPDATE accounts SET credentials_enc = ? WHERE id = ?').run(payload, accountId)
}

export function loadCredentials(accountId: string): { cfg: ConnectorConfig; tokens: Tokens } | null {
  const db = getDb()
  const row = db.prepare('SELECT credentials_enc FROM accounts WHERE id = ?').get(accountId) as { credentials_enc: string | null } | undefined
  if (!row?.credentials_enc) return null
  return JSON.parse(decrypt(row.credentials_enc))
}

export async function upsertAccount(platform: Platform, cfg: ConnectorConfig, tokens: Tokens): Promise<Account> {
  const connector = getConnector(platform)
  const db = getDb()

  // Bluesky: derive handle from cfg
  const handle = cfg.identifier ?? `unknown@${platform}`

  const existing = db.prepare('SELECT id FROM accounts WHERE platform = ? AND handle = ?').get(platform, handle) as { id: string } | undefined
  const id = existing?.id ?? nanoid()

  db.prepare(`
    INSERT INTO accounts (id, workspace_id, platform, handle, capabilities, status, created_at)
    VALUES (@id, 'default', @platform, @handle, @capabilities, 'active', unixepoch())
    ON CONFLICT(id) DO UPDATE SET status = 'active', capabilities = @capabilities
  `).run({ id, platform, handle, capabilities: JSON.stringify(connector.capabilities) })

  saveCredentials(id, cfg, tokens)
  return getAccount(id)!
}

export function deleteAccount(id: string): void {
  getDb().prepare('DELETE FROM accounts WHERE id = ?').run(id)
}

/** Refresh token if expiring within 5 minutes */
export async function ensureFreshTokens(accountId: string): Promise<{ cfg: ConnectorConfig; tokens: Tokens } | null> {
  const creds = loadCredentials(accountId)
  if (!creds) return null

  const { cfg, tokens } = creds
  const account = getAccount(accountId)
  if (!account) return null

  const expiresAt = tokens.expiresAt ?? Infinity
  if (expiresAt - Date.now() < 5 * 60 * 1000) {
    const connector = getConnector(account.platform)
    const fresh = await connector.refreshToken(cfg, tokens)
    saveCredentials(accountId, cfg, fresh)
    return { cfg, tokens: fresh }
  }

  return creds
}
