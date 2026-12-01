import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb, notesRepository } from './src/db.js';
import { createApp } from './src/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const db = createDb(process.env.DB_PATH || path.join(__dirname, 'data', 'notes.db'));
const app = createApp({
  repo: notesRepository(db),
  clientDist: process.env.CLIENT_DIST || path.join(__dirname, '..', 'client', 'dist'),
});

const server = app.listen(PORT, () => {
  console.log(`Notes API listening on http://localhost:${PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
