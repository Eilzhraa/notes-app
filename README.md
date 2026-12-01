# Notebook 📝

This is my pre-task submission: a simple notes app where you can create, view, edit and delete notes. Each note has a title and some content.

**Live demo:** https://notes-app-production-7d8d8059.up.railway.app

## What I used

- **Frontend:** Vue 3 (with Vite)
- **Backend:** Node.js + Express
- **Database:** SQLite (Node's built-in one, `node:sqlite`)
- **Language:** JavaScript for everything
- **Styling:** plain CSS (no Tailwind or Bootstrap)
- **Bonus:** Dockerfile + docker-compose

## What it can do

- Add a note with a title and content
- See all your notes as cards
- Click a note to edit it
- Delete a note (it asks "are you sure?" first)
- Search notes by title or content
- Works on mobile too, and has a dark mode that follows your system setting

A few small extras I added:
- Keyboard shortcuts: `N` for a new note, `/` to search, `Ctrl + Enter` to save
- Little pop-up messages like "Note created"
- A warning if you try to close the editor without saving

## How to run it

You need **Node.js 22.13 or newer**. I used v24.

```bash
npm install
```

Then open **two terminals**:

```bash
# terminal 1: backend (runs on http://localhost:3000)
npm run dev:server

# terminal 2: frontend (runs on http://localhost:5173)
npm run dev:client
```

Open http://localhost:5173 and you're good to go.

To run the tests for the API:

```bash
npm test
```

### With Docker

```bash
docker compose up --build
```

Then open http://localhost:3000. Your notes are saved in a Docker volume, so they don't disappear when you restart the container.

## Folder structure

- **`client/`**: the frontend (Vue)
  - `src/App.vue`: the main page
  - `src/api/notes.js`: talks to the backend
  - `src/composables/`: the logic for loading, adding, editing and deleting notes
  - `src/components/`: the note card, editor, delete popup, etc.
- **`server/`**: the backend (Express)
  - `index.js`: starts the server
  - `src/routes/notes.js`: the API routes
  - `src/db.js`: database setup and SQL queries
  - `test/`: API tests
- **`Dockerfile`** and **`docker-compose.yml`**: for running it with Docker

## The API

All the routes start with `/api/notes`.

- `GET /api/notes`: get all notes (add `?search=word` to search)
- `GET /api/notes/:id`: get one note
- `POST /api/notes`: create a note
- `PUT /api/notes/:id`: update a note
- `DELETE /api/notes/:id`: delete a note

Example body for POST or PUT:

```json
{ "title": "Groceries", "content": "milk, eggs, bread" }
```

If something's wrong (like an empty title), the API sends back an error message, for example `{ "error": "Title is required" }`.

## Deploying

I deployed it on **Railway**:
1. Push the project to GitHub.
2. On Railway, go to New Project, Deploy from GitHub repo. It finds the Dockerfile by itself.
3. Go to Settings, Networking, Generate Domain to get a link.
4. (Optional) Add a volume at `/app/server/data`, so notes don't get wiped when it redeploys.

The backend also serves the frontend, so the whole app is just one service and one link.

## Development Process (how I used AI)

I used Claude (an AI assistant) to help build this. It wrote a lot of the starting code, but a few things didn't work straight away, and I had to figure out why. Here are three examples.

### 1. The database wouldn't install on Windows

**Prompt:** "Build a notes app with Vue, Express and SQLite."

**What the AI gave me:** it used a package called `better-sqlite3` for the database.

**What happened:** when I ran `npm install` on my Windows laptop, it failed with a big error saying it couldn't find Visual Studio. It turns out `better-sqlite3` sometimes has to be compiled with C++, and that needs Visual Studio installed.

**What I changed:** instead of installing Visual Studio, I switched to the SQLite that's already built into Node (`node:sqlite`). The code barely changed, and now `npm install` works without any extra setup.

**Why:** it's easier for anyone (including the reviewers) to run the project. Also, fewer dependencies means fewer things can break.

### 2. The "catch-all" route crashed the server

**Prompt:** "Make Express serve the built Vue app too, so I can deploy it as one thing."

**What the AI gave me:** `app.get('*', ...)`

**What happened:** this is the old way of writing it. I had installed **Express 5**, and Express 5 doesn't accept `'*'` anymore.

**What I changed:** I changed it to `app.get('/{*splat}', ...)`, which is the Express 5 way. Then I tested it with curl to make sure random pages still load the app and `/api` routes still return JSON.

**Why:** most tutorials online still show the Express 4 way, so it's worth checking which version you actually installed.

### 3. The tests said "fail" but everything passed

**Prompt:** "Write tests for the API using Node's built-in test runner."

**What the AI gave me:** the tests plus the script `"test": "node --test test/"`.

**What happened:** `npm test` said 1 test failed. But when I ran the test file directly, all 4 tests passed. The problem was the script: on Node 22, giving `--test` a folder name makes it treat the folder like one test file.

**What I changed:** I changed the script to just `node --test`, which finds the test files by itself.

**Why:** a failing test doesn't always mean your code is broken. Sometimes it's the setup. Checking that first saved me from "fixing" code that was already fine.

## Stuff I'd add if I had more time

- Login so each person has their own notes
- Tags or folders for notes
- Markdown support in the note content
