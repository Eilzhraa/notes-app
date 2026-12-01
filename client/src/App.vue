<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useNotes } from './composables/useNotes.js';
import { useToasts } from './composables/useToasts.js';
import NoteCard from './components/NoteCard.vue';
import NoteEditor from './components/NoteEditor.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import ToastStack from './components/ToastStack.vue';

const { notes, search, loading, error, load, createNote, updateNote, deleteNote } = useNotes();
const { toast } = useToasts();

const editing = ref(undefined);
const pendingDelete = ref(null);
const searchInput = ref(null);

const editorOpen = computed(() => editing.value !== undefined);
const firstLoad = computed(() => loading.value && notes.value.length === 0 && !search.value);
const countLabel = computed(() => {
  const n = notes.value.length;
  if (search.value.trim()) return `${n} ${n === 1 ? 'match' : 'matches'}`;
  return `${n} ${n === 1 ? 'note' : 'notes'}`;
});

const openNew = () => (editing.value = null);
const openEdit = (note) => (editing.value = note);
const closeEditor = () => (editing.value = undefined);

async function handleSave(payload, { resolve, reject }) {
  try {
    if (editing.value) {
      await updateNote(editing.value.id, payload);
      toast('Note updated');
    } else {
      await createNote(payload);
      toast('Note created');
    }
    resolve();
    closeEditor();
  } catch (err) {
    reject(err); 
  }
}

async function handleDelete({ resolve, reject }) {
  try {
    await deleteNote(pendingDelete.value.id);
    toast('Note deleted');
    pendingDelete.value = null;
    resolve();
  } catch (err) {
    toast(err.message, 'error', 4000);
    reject(err);
  }
}

// Shortcuts: "n" = new note, "/" = focus search (ignored while typing or in a dialog)
function onGlobalKeydown(e) {
  const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (typing || editorOpen.value || pendingDelete.value || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'n') {
    e.preventDefault();
    openNew();
  } else if (e.key === '/') {
    e.preventDefault();
    searchInput.value?.focus();
  }
}

onMounted(() => {
  load();
  document.addEventListener('keydown', onGlobalKeydown);
});
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown));
</script>

<template>
  <div class="shell">
    <header class="top">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">✦</span>
        <div>
          <h1>Notebook</h1>
          <p class="brand__sub">{{ firstLoad ? 'Loading…' : countLabel }}</p>
        </div>
      </div>

      <div class="search">
        <span class="search__icon" aria-hidden="true">⌕</span>
        <input
          ref="searchInput"
          v-model="search"
          type="search"
          placeholder="Search notes"
          aria-label="Search notes"
          @keydown.esc="search = ''"
        />
        <kbd v-if="!search" class="search__kbd" aria-hidden="true">/</kbd>
      </div>

      <button class="btn btn--primary btn--new" @click="openNew">
        <span aria-hidden="true">＋</span> New note
      </button>
    </header>

    <main>
      <div v-if="error" class="state">
        <p class="state__emoji" aria-hidden="true">🔌</p>
        <h2>Couldn't load your notes</h2>
        <p>{{ error }}</p>
        <button class="btn btn--primary" @click="load">Try again</button>
      </div>

      <div v-else-if="firstLoad" class="grid" aria-busy="true" aria-label="Loading notes">
        <div v-for="i in 6" :key="i" class="skeleton" :style="{ height: `${120 + (i % 3) * 40}px` }" />
      </div>

      <div v-else-if="!loading && notes.length === 0" class="state">
        <template v-if="search.trim()">
          <p class="state__emoji" aria-hidden="true">🔍</p>
          <h2>No notes match “{{ search.trim() }}”</h2>
          <button class="btn btn--ghost" @click="search = ''">Clear search</button>
        </template>
        <template v-else>
          <p class="state__emoji" aria-hidden="true">📝</p>
          <h2>Your notebook is empty</h2>
          <p>Capture your first idea. Press <kbd>N</kbd> any time to start a new note.</p>
          <button class="btn btn--primary" @click="openNew">Write a note</button>
        </template>
      </div>
      <TransitionGroup v-else tag="section" name="list" class="grid" :class="{ 'is-refreshing': loading }">
        <NoteCard
          v-for="note in notes"
          :key="note.id"
          :note="note"
          @edit="openEdit"
          @delete="pendingDelete = $event"
        />
      </TransitionGroup>
    </main>

    <button class="fab" aria-label="New note" @click="openNew">＋</button>

    <NoteEditor
      v-if="editorOpen"
      :key="editing?.id ?? 'new'"
      :note="editing"
      @save="handleSave"
      @close="closeEditor"
    />

    <ConfirmDialog
      v-if="pendingDelete"
      title="Delete this note?"
      :message="`“${pendingDelete.title}” will be permanently deleted. This can't be undone.`"
      @confirm="handleDelete"
      @cancel="pendingDelete = null"
    />

    <ToastStack />
  </div>
</template>

<style scoped>
.shell { max-width: 1200px; margin: 0 auto; padding: 2rem 1.25rem 6rem; }

.top {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 1.25rem;
  margin-bottom: 2rem;
}
.brand { display: flex; align-items: center; gap: 0.75rem; }
.brand__mark {
  display: grid; place-items: center;
  width: 44px; height: 44px;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--accent), #e76f51);
  color: #fff; font-size: 1.3rem;
  box-shadow: 0 6px 18px -6px var(--accent);
}
.brand h1 { font-family: var(--font-display); font-size: 1.8rem; margin: 0; line-height: 1; }
.brand__sub { margin: 0.2rem 0 0; font-size: 0.8rem; color: var(--ink-soft); }

.search { position: relative; max-width: 440px; width: 100%; justify-self: center; }
.search input {
  width: 100%;
  padding: 0.7rem 2.5rem 0.7rem 2.4rem;
  border: 1.5px solid var(--line);
  border-radius: 999px;
  background: var(--paper-raised);
  color: var(--ink);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.search input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-ring); }
.search__icon { position: absolute; left: 0.95rem; top: 50%; transform: translateY(-50%); color: var(--ink-soft); font-size: 1.1rem; }
.search__kbd { position: absolute; right: 0.8rem; top: 50%; transform: translateY(-50%); }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--gap);
  align-items: start;
  transition: opacity 0.2s;
}
.grid.is-refreshing { opacity: 0.6; }

.skeleton {
  border-radius: var(--radius-lg);
  background: linear-gradient(90deg, var(--line) 0%, var(--paper-raised) 50%, var(--line) 100%);
  background-size: 200% 100%;
  animation: shimmer 1.3s infinite linear;
}
@keyframes shimmer { to { background-position: -200% 0; } }

.state { text-align: center; padding: 4rem 1rem; color: var(--ink-soft); }
.state h2 { font-family: var(--font-display); color: var(--ink); margin: 0 0 0.5rem; overflow-wrap: anywhere; }
.state p { margin: 0 0 1.25rem; }
.state__emoji { font-size: 3rem; margin-bottom: 0.5rem !important; }

/* list animations */
.list-enter-active, .list-leave-active { transition: all 0.3s ease; }
.list-enter-from { opacity: 0; transform: translateY(16px) scale(0.97); }
.list-leave-to { opacity: 0; transform: scale(0.92); }
.list-leave-active { position: absolute; visibility: hidden; }
.list-move { transition: transform 0.35s ease; }

.fab { display: none; }

@media (max-width: 720px) {
  .top { grid-template-columns: 1fr; gap: 1rem; }
  .search { max-width: none; }
  .btn--new { display: none; }
  .fab {
    display: grid; place-items: center;
    position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 40;
    width: 58px; height: 58px; border-radius: 50%;
    border: none; color: #fff; font-size: 1.6rem;
    background: linear-gradient(135deg, var(--accent), #e76f51);
    box-shadow: var(--shadow-md);
  }
}
</style>
