<script setup>
import { computed } from 'vue';
import { accentFor, fullDate, timeAgo } from '../utils/format.js';

const props = defineProps({
  note: { type: Object, required: true },
});
const emit = defineEmits(['edit', 'delete']);

const accent = computed(() => accentFor(props.note.id));
const wasEdited = computed(() => props.note.updatedAt !== props.note.createdAt);
</script>

<template>
  <article
    class="card"
    :style="{ '--card-accent': accent }"
    tabindex="0"
    :aria-label="`Note: ${note.title}. Press Enter to edit.`"
    @click="emit('edit', note)"
    @keydown.enter.self="emit('edit', note)"
  >
    <h3 class="card__title">{{ note.title }}</h3>
    <p v-if="note.content" class="card__content">{{ note.content }}</p>
    <p v-else class="card__content card__content--empty">No content</p>

    <footer class="card__foot">
      <time :datetime="note.updatedAt" :title="fullDate(note.updatedAt)">
        {{ wasEdited ? 'Edited' : 'Created' }} {{ timeAgo(note.updatedAt) }}
      </time>
      <div class="card__actions">
        <button class="icon-btn" :aria-label="`Edit ${note.title}`" title="Edit" @click.stop="emit('edit', note)">
          ✎
        </button>
        <button
          class="icon-btn icon-btn--danger"
          :aria-label="`Delete ${note.title}`"
          title="Delete"
          @click.stop="emit('delete', note)"
        >
          🗑
        </button>
      </div>
    </footer>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  padding: 1.25rem 1.25rem 0.9rem;
  background: var(--paper-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s;
}
/* coloured tab along the top edge */
.card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 5px;
  background: var(--card-accent);
}
.card:hover,
.card:focus-visible {
  transform: translateY(-3px) rotate(-0.3deg);
  box-shadow: var(--shadow-md);
  border-color: color-mix(in srgb, var(--card-accent) 45%, var(--line));
  outline: none;
}

.card__title {
  font-family: var(--font-display);
  font-size: 1.2rem;
  line-height: 1.25;
  margin: 0.2rem 0 0.5rem;
  overflow-wrap: anywhere;
}
.card__content {
  margin: 0;
  color: var(--ink-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 8;
  line-clamp: 8;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card__content--empty { font-style: italic; opacity: 0.6; }

.card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1rem;
  font-size: 0.78rem;
  color: var(--ink-soft);
}
.card__actions { display: flex; gap: 0.15rem; opacity: 0; transition: opacity 0.15s; }
.card:hover .card__actions,
.card:focus-within .card__actions { opacity: 1; }
/* Touch screens have no hover, so always show the buttons */
@media (hover: none) { .card__actions { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .card, .card:hover { transition: none; transform: none; }
}
</style>
