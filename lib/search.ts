import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs/promises'

const dbPath = process.env.DATABASE_PATH || '/app/data/search.db'
let db: Database.Database | undefined

async function ensureDb(): Promise<Database.Database> {
  if (db) return db
  await fs.mkdir(path.dirname(dbPath), { recursive: true })
  db = new Database(dbPath)
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS documents USING fts5(
      project_id,
      file_path,
      title,
      content,
      tokenize='porter unicode61'
    );
  `)
  return db
}

export async function indexDocument(projectId: string, filePath: string, content: string) {
  const dbi = await ensureDb()
  const stmt = dbi.prepare(
    `INSERT INTO documents (project_id, file_path, title, content) VALUES (?, ?, ?, ?)`
  )
  stmt.run(projectId, filePath, extractTitle(content), content)
}

export async function searchDocuments(query: string, projectId?: string) {
  const dbi = await ensureDb()
  const sql = projectId
    ? `SELECT * FROM documents WHERE documents MATCH ? AND project_id = ? ORDER BY rank`
    : `SELECT * FROM documents WHERE documents MATCH ? ORDER BY rank`
  const stmt = dbi.prepare(sql)
  return projectId ? stmt.all(query, projectId) : stmt.all(query)
}

function extractTitle(md: string): string {
  const m = md.match(/^#\s+(.+)$/m)
  return m ? m[1].trim() : path.basename('')
}


