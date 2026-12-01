import { ref, watch } from 'vue';
import { notesApi } from '../api/notes.js';


export function useNotes() {
  const notes = ref([]);
  const search = ref('');
  const loading = ref(true);
  const error = ref('');

  let controller;
  let debounceTimer;

  async function load() {
    controller?.abort();
    controller = new AbortController();
    loading.value = true;
    error.value = '';
    try {
      notes.value = await notesApi.list(search.value.trim(), controller.signal);
    } catch (err) {
      if (err.name !== 'AbortError') error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  watch(search, () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(load, 250);
  });

  async function createNote(payload) {
    const note = await notesApi.create(payload);
    notes.value = [note, ...notes.value];
    return note;
  }

  async function updateNote(id, payload) {
    const note = await notesApi.update(id, payload);
    // Most recently edited notes float to the top, same order as the API
    notes.value = [note, ...notes.value.filter((n) => n.id !== id)];
    return note;
  }

  async function deleteNote(id) {
    await notesApi.remove(id);
    notes.value = notes.value.filter((n) => n.id !== id);
  }

  return { notes, search, loading, error, load, createNote, updateNote, deleteNote };
}
