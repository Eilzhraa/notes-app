import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';


export function createDb(file = process.env.DB_PATH || path.resolve('data', 'notes.db')) {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT    NOT NULL,
      content    TEXT    NOT NULL DEFAULT '',
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  return db;
}

export function notesRepository(db) {
  const toNote = (row) =>
    row && {
      id: row.id,
      title: row.title,
      content: row.content,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

  const stmts = {
    all: db.prepare('SELECT * FROM notes ORDER BY updated_at DESC, id DESC'),
    search: db.prepare(`
      SELECT * FROM notes
      WHERE title LIKE @q ESCAPE '\\' OR content LIKE @q ESCAPE '\\'
      ORDER BY updated_at DESC, id DESC
    `),
    get: db.prepare('SELECT * FROM notes WHERE id = ?'),
    insert: db.prepare('INSERT INTO notes (title, content) VALUES (@title, @content)'),
    update: db.prepare(`
      UPDATE notes
      SET title = @title, content = @content,
          updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = @id
    `),
    remove: db.prepare('DELETE FROM notes WHERE id = ?'),
  };

  return {
    list(search) {
      if (!search) return stmts.all.all().map(toNote);
      const escaped = search.replace(/[\\%_]/g, (c) => `\\${c}`);
      return stmts.search.all({ q: `%${escaped}%` }).map(toNote);
    },
    get(id) {
      return toNote(stmts.get.get(id));
    },
    create({ title, content }) {
      const { lastInsertRowid } = stmts.insert.run({ title, content });
      return this.get(Number(lastInsertRowid));
    },
    update(id, { title, content }) {
      const { changes } = stmts.update.run({ id, title, content });
      return changes ? this.get(id) : null;
    },
    remove(id) {
      return stmts.remove.run(id).changes > 0;
    },
  };
}
