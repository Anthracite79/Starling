import Database from 'better-sqlite3'
import path from 'path'
import { MIGRATIONS } from '@starling/shared'

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db
  const dbPath = process.env.DB_PATH ?? path.join(process.cwd(), 'starling-worker.db')
  _db = new Database(dbPath)
  _db.pragma('journal_mode = WAL')
  _db.pragma('foreign_keys = ON')
  runMigrations(_db)
  return _db
}

function runMigrations(db: Database.Database): void {
  for (const sql of MIGRATIONS) {
    db.exec(sql)
  }
}
