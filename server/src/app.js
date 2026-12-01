import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { notesRouter } from './routes/notes.js';


export function createApp({ repo, clientDist } = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/notes', notesRouter(repo));

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  
  if (clientDist && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

 
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}
