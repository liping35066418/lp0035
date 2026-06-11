import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'textcraft.db');
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS histories (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      mode TEXT NOT NULL,
      input_mode TEXT NOT NULL,
      style TEXT NOT NULL,
      results TEXT NOT NULL,
      category_id TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_histories_created ON histories(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_histories_category ON histories(category_id);
    CREATE INDEX IF NOT EXISTS idx_histories_mode ON histories(mode);

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#3B82F6',
      type TEXT NOT NULL DEFAULT 'tag',
      parent_id TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS history_tags (
      history_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      PRIMARY KEY (history_id, tag_id),
      FOREIGN KEY (history_id) REFERENCES histories(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ht_history ON history_tags(history_id);
    CREATE INDEX IF NOT EXISTS idx_ht_tag ON history_tags(tag_id);

    CREATE TABLE IF NOT EXISTS text_cache (
      id TEXT PRIMARY KEY,
      original TEXT NOT NULL,
      mode TEXT NOT NULL,
      style TEXT NOT NULL,
      processed TEXT NOT NULL,
      similarity REAL NOT NULL,
      hit_count INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL,
      last_hit_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_cache_key ON text_cache(original, mode, style);
  `);

  const tagCount = db.prepare('SELECT COUNT(*) as cnt FROM tags').get() as { cnt: number };
  if (tagCount.cnt === 0) {
    const insertTag = db.prepare(`
      INSERT INTO tags (id, name, color, type, parent_id, created_at)
      VALUES (?, ?, ?, 'category', NULL, ?)
    `);
    const now = Date.now();
    insertTag.run('cat-marketing', '营销文案', '#F59E0B', now);
    insertTag.run('cat-social', '社交媒体', '#3B82F6', now);
    insertTag.run('cat-ecommerce', '电商推广', '#EF4444', now);
    insertTag.run('cat-article', '文章创作', '#10B981', now);
  }
}
