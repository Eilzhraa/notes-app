<script setup>
import { computed, reactive, ref } from 'vue';
import BaseModal from './BaseModal.vue';

const LIMITS = { title: 120, content: 10_000 }; // mirrors the API validation

const props = defineProps({
  note: { type: Object, default: null }, // null = creating a new note
});
const emit = defineEmits(['save', 'close']);

const form = reactive({
  title: props.note?.title ?? '',
  content: props.note?.content ?? '',
});
const saving = ref(false);
const submitted = ref(false);
const serverError = ref('');

const isEdit = computed(() => Boolean(props.note));
const titleError = computed(() => {
  if (!form.title.trim()) return 'Give your note a title';
  if (form.title.trim().length > LIMITS.title) return `Keep it under ${LIMITS.title} characters`;
  return '';
});
const contentError = computed(() =>
  form.content.length > LIMITS.content ? `Content is limited to ${LIMITS.content} characters` : '',
);
const isDirty = computed(
  () => form.title !== (props.note?.title ?? '') || form.content !== (props.note?.content ?? ''),
);

async function submit() {
  submitted.value = true;
  serverError.value = '';
  if (titleError.value || contentError.value) return;

  saving.value = true;
  try {
    // The parent performs the API call and resolves/rejects this promise
    await new Promise((resolve, reject) =>
      emit('save', { title: form.title.trim(), content: form.content }, { resolve, reject }),
    );
  } catch (err) {
    serverError.value = err.message;
  } finally {
    saving.value = false;
  }
}

function requestClose() {
  if (isDirty.value && !saving.value && !window.confirm('Discard your unsaved changes?')) return;
  emit('close');
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit();
}
</script>

<template>
  <BaseModal labelledby="editor-title" @close="requestClose">
    <form class="editor" novalidate @submit.prevent="submit" @keydown="onKeydown">
      <header class="editor__head">
        <h2 id="editor-title">{{ isEdit ? 'Edit note' : 'New note' }}</h2>
        <button type="button" class="icon-btn" aria-label="Close" @click="requestClose">✕</button>
      </header>

      <label class="field">
        <span class="field__label">Title</span>
        <input
          v-model="form.title"
          class="field__input field__input--title"
          :class="{ 'is-invalid': submitted && titleError }"
          :aria-invalid="Boolean(submitted && titleError)"
          aria-describedby="title-error"
          placeholder="What's this about?"
          autocomplete="off"
          autofocus
        />
        <span class="field__meta">
          <span id="title-error" class="field__error">{{ submitted ? titleError : '' }}</span>
          <span :class="{ over: form.title.trim().length > LIMITS.title }">
            {{ form.title.trim().length }}/{{ LIMITS.title }}
          </span>
        </span>
      </label>

      <label class="field">
        <span class="field__label">Content</span>
        <textarea
          v-model="form.content"
          class="field__input field__input--content"
          :class="{ 'is-invalid': contentError }"
          placeholder="Write anything…"
          rows="10"
        />
        <span class="field__meta">
          <span class="field__error">{{ contentError }}</span>
          <span>{{ form.content.length.toLocaleString() }} chars</span>
        </span>
      </label>

      <p v-if="serverError" class="banner banner--error" role="alert">{{ serverError }}</p>

      <footer class="editor__foot">
        <span class="hint">⌘/Ctrl + Enter to save</span>
        <div class="editor__actions">
          <button type="button" class="btn btn--ghost" @click="requestClose">Cancel</button>
          <button type="submit" class="btn btn--primary" :disabled="saving">
            <span v-if="saving" class="spinner" aria-hidden="true" />
            {{ saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create note' }}
          </button>
        </div>
      </footer>
    </form>
  </BaseModal>
</template>

<style scoped>
.editor { padding: 1.5rem; display: grid; gap: 1.1rem; }
.editor__head { display: flex; align-items: center; justify-content: space-between; }
.editor__head h2 { font-family: var(--font-display); font-size: 1.6rem; margin: 0; }

.field { display: grid; gap: 0.4rem; }
.field__label {
  font-size: 0.75rem; font-weight: 600; letter-spacing: 0.08em;
  text-transform: uppercase; color: var(--ink-soft);
}
.field__input {
  width: 100%;
  border: 1.5px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper-raised);
  padding: 0.75rem 0.9rem;
  color: var(--ink);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.field__input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-ring); }
.field__input.is-invalid { border-color: var(--danger); }
.field__input--title { font-family: var(--font-display); font-size: 1.25rem; }
.field__input--content { resize: vertical; min-height: 200px; line-height: 1.6; }
.field__meta { display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--ink-soft); min-height: 1em; }
.field__error { color: var(--danger); }
.over { color: var(--danger); font-weight: 600; }

.editor__foot { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.editor__actions { display: flex; gap: 0.5rem; margin-left: auto; }
.hint { font-size: 0.78rem; color: var(--ink-soft); }
@media (max-width: 520px) { .hint { display: none; } }
</style>
