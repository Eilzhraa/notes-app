# ✦ Notebook — Simple File Management System

A full-stack notes manager where you can create, view, search, edit and delete text notes.

**Live demo:** _add your deployed URL here_

![Notebook desktop view](docs/screenshot-desktop.png)

| Layer    | Tech                                                         |
| -------- | ------------------------------------------------------------ |
| Frontend | Vue 3 (Composition API, `<script setup>`), Vite, plain CSS    |
| Backend  | Node.js, Express 5, RESTful JSON API                          |
| Database | SQLite via Node's built-in `node:sqlite` (no native build step) |
| DevOps   | Multi-stage Dockerfile, docker-compose, Node test runner      |

---

## Features

**Core CRUD**
- ✍️ **Create** a note with a title and content
- 📋 **Read**: responsive card grid, newest or most recently edited first
- 🔄 **Update**: click any card to edit it
- 🗑️ **Delete** with a confirmation dialog

**Extras**
- 🔍 Search across titles and content (debounced, server-side, stale requests cancelled with `AbortController`)
- ✅ Validation on both client and server (required title, length limits, inline error messages)
- ⏳ Loading skeletons, empty states, error state with retry, toast notifications
- 🎨 Warm "paper" theme with automatic dark mode, card hover effects, list enter/leave/move animations and a modal pop-in
- 📱 Responsive layout with a floating "new note" button on mobile
- ⌨️ Keyboard shortcuts: `N` new note, `/` search, `Ctrl/⌘ + Enter` save, `Esc` close
- ♿ Accessible dialogs (focus trap, focus restore, ARIA roles) and `prefers-reduced-motion` support
- 🛡️ Unsaved changes prompt before you close the editor

| Mobile | Dark mode | Delete confirmation |
| --- | --- | --- |
| ![](docs/screenshot-mobile.png) | ![](docs/screenshot-dark.png) | ![](docs/screenshot-delete.png) |

---

## Project structure

```
notes-app/
├── client/                    # Vue 3 + Vite frontend
│   └── src/
│       ├── api/notes.js           # fetch wrapper (async/await, error handling)
│       ├── composables/
│       │   ├── useNotes.js        # note state + CRUD actions + debounced search
│       │   └── useToasts.js       # tiny global toast store
│       ├── components/
│       │   ├── NoteCard.vue
│       │   ├── NoteEditor.vue     # create/edit modal with validation
│       │   ├── ConfirmDialog.vue  # delete confirmation
│       │   ├── BaseModal.vue      # accessible modal shell
│       │   └── ToastStack.vue
│       ├── utils/format.js        # relative dates, accent colours
│       ├── App.vue
│       └── style.css              # design tokens + shared styles
├── server/                    # Express REST API
│   ├── index.js                   # entry point (port, DB path, graceful shutdown)
│   ├── src/
│   │   ├── app.js                 # Express app factory (also serves the built client)
│   │   ├── db.js                  # SQLite connection, schema, repository
│   │   └── routes/notes.js        # routes + validation
│   └── test/notes.test.js         # API tests (node:test, in-memory DB)
├── Dockerfile
├── docker-compose.yml
└── package.json               # root scripts for build/deploy
```

---

## REST API

Base URL: `/api/notes`

| Method | Endpoint             | Description                         | Success            |
| ------ | -------------------- | ----------------------------------- | ------------------ |
| GET    | `/api/notes`         | List notes (optional `?search=term`) | `200` array        |
| GET    | `/api/notes/:id`     | Get one note                         | `200` note         |
| POST   | `/api/notes`         | Create a note                        | `201` note         |
| PUT    | `/api/notes/:id`     | Update a note                        | `200` note         |
| DELETE | `/api/notes/:id`     | Delete a note                        | `204` no content   |
| GET    | `/api/health`        | Health check                         | `200 {status:"ok"}` |

**Request body** (POST / PUT):

```json
{ "title": "Weekly groceries", "content": "Milk, eggs, bread" }
```

**Note shape:**

```json
{
  "id": 1,
  "title": "Weekly groceries",
  "content": "Milk, eggs, bread",
  "createdAt": "2026-12-02T09:15:00.000Z",
  "updatedAt": "2026-12-02T09:15:00.000Z"
}
```

**Errors** always return JSON like `{ "error": "Title is required" }`, with status codes `400` (validation, bad id or malformed JSON), `404` (note not found) and `500`.

Validation rules: `title` is required and limited to 120 characters after trimming. `content` is optional and limited to 10,000 characters.

---

## Running locally

**Requirements:** Node.js 22.13 or newer (for the built-in `node:sqlite` module).

```bash
# 1. Install everything (root postinstall installs server + client)
npm install

# 2. Start the API (terminal 1), which listens on http://localhost:3000
npm run dev:server

# 3. Start the Vue dev server (terminal 2), which runs on http://localhost:5173
npm run dev:client
```

Vite proxies `/api` requests to `localhost:3000`, so no CORS setup is needed in dev.

**Production-style run (single server):**

```bash
npm run build   # builds the Vue app into client/dist
npm start       # Express serves the API and the built frontend on :3000
```

**Tests:**

```bash
npm test        # runs the API test suite against an in-memory SQLite DB
```

### Environment variables

| Variable       | Default                    | Purpose                                                  |
| -------------- | -------------------------- | -------------------------------------------------------- |
| `PORT`         | `3000`                     | API port                                                 |
| `DB_PATH`      | `server/data/notes.db`     | SQLite file location                                     |
| `CLIENT_DIST`  | `client/dist`              | Built frontend served by Express                         |
| `VITE_API_URL` | _(empty, same origin)_     | Build-time only. Set it if the frontend is hosted separately from the API |

---

## 🐳 Docker (bonus)

```bash
docker compose up --build
# open http://localhost:3000
```

The multi-stage `Dockerfile`:
1. builds the Vue app,
2. installs only production server dependencies,
3. copies both into a slim runtime image that runs as the non-root `node` user, with a health check.

The SQLite database lives on a named volume (`notes-data`), so your notes survive container restarts.

Without compose:

```bash
docker build -t notes-app .
docker run -p 3000:3000 -v notes-data:/app/server/data notes-app
```

---

## 🚀 Deployment

The app deploys as **one service**: Express serves both the API and the built Vue app.

### Railway (recommended)
1. Push this repo to GitHub.
2. In Railway, choose **New Project → Deploy from GitHub repo** and select the repo. Railway detects the `Dockerfile` and builds it.
3. Open the service, go to **Settings → Networking → Generate Domain**.
4. To make notes persist across redeploys, **add a Volume** mounted at `/app/server/data`.

### Render (alternative)
Create a **Web Service** from the repo with the **Docker** runtime. Free instances have an ephemeral disk, so notes reset whenever the service redeploys or restarts. That's fine for a demo. Attach a persistent disk at `/app/server/data` if you need the data to last.

### Without Docker (any Node host)
- Build command: `npm install && npm run build`
- Start command: `npm start`

### Split hosting (e.g. Vercel/Netlify frontend + Railway API)
Deploy the API as above. Then deploy `client/` as a static Vite site with `VITE_API_URL=https://your-api-domain` set at build time. CORS is already enabled on the API.

---

## Design decisions

- **Repository layer** (`db.js`): routes never touch SQL directly. That keeps them thin and makes the storage layer easy to swap for MySQL or Postgres later.
- **App factory** (`createApp`): the Express app is built without opening a port, so tests run it against an in-memory database. The tests never touch the real data file.
- **Prepared statements everywhere**, which prevents SQL injection. Search input also escapes `%` and `_`, so a search for `100%` matches literally instead of matching everything.
- **Validation in both places**: the client shows instant feedback, but the server is the source of truth.
- **Composables** (`useNotes`, `useToasts`): all state and side effects live outside the components, so the components stay mostly presentational.
- **Same-origin deploy**: serving the built client from Express means one URL, no CORS in production and one service to host.
- **Built-in SQLite** (`node:sqlite`): I started with `better-sqlite3`, but it's a native module that needs a C++ toolchain (Visual Studio on Windows) whenever no prebuilt binary is available, and `npm install` failed on my Windows machine. Node's built-in driver has a near-identical synchronous API and nothing to compile.
- **No UI framework**: I hand-wrote about 300 lines of CSS with design tokens (CSS variables). That keeps the bundle small (about 35 KB gzipped JS) and made automatic dark mode a single `prefers-color-scheme` block.

---

## Development Process (AI usage)

<!-- TODO: rewrite these in your own words and add what YOU checked or changed. The reviewers want to see your reasoning. -->

I used an AI assistant (Claude) to scaffold the project and write a first draft of the code. I then verified everything with automated API tests and a scripted browser run-through of every CRUD flow. Three examples:

### 1. Express 5 catch-all route
- **Prompt:** "Serve the built Vue app from Express so the whole thing deploys as one service, with an SPA fallback for client-side routes."
- **AI output:** `app.get('*', (req, res) => res.sendFile(.../index.html))`
- **Verification / change:** `npm install express` installed **Express 5**, and its router (path-to-regexp v8) no longer accepts a bare `*`. I changed it to the named wildcard `app.get('/{*splat}', ...)` and confirmed with `curl` that unknown paths return `index.html` while unknown `/api/*` paths still return a JSON 404.
- **Why:** the AI's suggestion was correct for Express 4, which most tutorials still show. Checking the version that was actually installed mattered more than trusting the snippet.

### 2. Test script that "failed" while every test passed
- **Prompt:** "Write API tests for the notes endpoints using Node's built-in test runner, with an in-memory database."
- **AI output:** the tests plus an npm script, `"test": "node --test test/"`.
- **Verification / change:** `npm test` reported `fail 1`. Running the test file directly showed that **all 4 tests passed**. On Node 22, passing a bare directory to `--test` makes Node treat it as a single test file, and that "file" fails. I changed the script to plain `node --test`, which finds `test/**/*.test.js` automatically.
- **Why:** a red result doesn't always mean the code is wrong. Running the file directly separated "my code is broken" from "my tooling is misconfigured" before I changed any application code.

### 3. UI design and list animations
- **Prompt:** "Suggest a modern but calm design for a note-taking app, with card hover effects and animations when notes are added or removed."
- **AI output:** a masonry layout using CSS `columns` and a `<TransitionGroup>` with enter/leave classes.
- **Verification / change:** CSS columns fill top-to-bottom, so a new note appeared at the top of the *first column* instead of first in reading order, and `TransitionGroup` move animations don't work well with column flow. I switched to CSS Grid (`repeat(auto-fill, minmax(260px, 1fr))`), added `position: absolute` to the leaving item so the others glide into place, and added a `prefers-reduced-motion` fallback.
- **Why:** functionality first. Newest-first order has to read correctly. The animation should support the layout, not break it.

**Testing:** `npm test` covers the full CRUD lifecycle, search, validation errors, malformed JSON and bad or missing IDs. I also ran a headless-browser script that creates, edits, searches and deletes notes. It checks that notes persist after a page reload, renders the mobile and dark-mode layouts, and confirms there are no console errors.
