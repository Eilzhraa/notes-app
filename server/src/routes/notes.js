import { Router } from 'express';

export const LIMITS = { title: 120, content: 10_000 };

export function validateNote(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object' };
  }

  const { title, content = '' } = body;

  if (typeof title !== 'string' || !title.trim()) {
    return { error: 'Title is required' };
  }
  if (typeof content !== 'string') {
    return { error: 'Content must be a string' };
  }
  if (title.trim().length > LIMITS.title) {
    return { error: `Title must be ${LIMITS.title} characters or fewer` };
  }
  if (content.length > LIMITS.content) {
    return { error: `Content must be ${LIMITS.content} characters or fewer` };
  }

  return { data: { title: title.trim(), content } };
}

const parseId = (raw) => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export function notesRouter(repo) {
  const router = Router();

  router.param('id', (req, res, next, raw) => {
    const id = parseId(raw);
    if (!id) return res.status(400).json({ error: 'Note id must be a positive integer' });
    req.noteId = id;
    next();
  });

  router.get('/', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    res.json(repo.list(search));
  });

  router.get('/:id', (req, res) => {
    const note = repo.get(req.noteId);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  });

  router.post('/', (req, res) => {
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ error });
    const note = repo.create(data);
    res.status(201).location(`/api/notes/${note.id}`).json(note);
  });

  router.put('/:id', (req, res) => {
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ error });
    const note = repo.update(req.noteId, data);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  });

  router.delete('/:id', (req, res) => {
    if (!repo.remove(req.noteId)) return res.status(404).json({ error: 'Note not found' });
    res.status(204).end();
  });

  return router;
}
