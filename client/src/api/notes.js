
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/notes`;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path = '', { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Is it running?', 0);
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  return data;
}

export const notesApi = {
  list: (search = '', signal) =>
    request(search ? `?search=${encodeURIComponent(search)}` : '', { signal }),
  get: (id) => request(`/${id}`),
  create: (note) => request('', { method: 'POST', body: note }),
  update: (id, note) => request(`/${id}`, { method: 'PUT', body: note }),
  remove: (id) => request(`/${id}`, { method: 'DELETE' }),
};
