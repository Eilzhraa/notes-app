<script setup>
import { onBeforeUnmount, onMounted, ref, nextTick } from 'vue';

const props = defineProps({
  labelledby: { type: String, required: true },
  size: { type: String, default: 'md' }, // 'sm' | 'md'
});
const emit = defineEmits(['close']);

const panel = ref(null);
let previouslyFocused;

function onKeydown(e) {
  if (e.key === 'Escape') emit('close');
  // Keep Tab focus inside the dialog
  if (e.key === 'Tab' && panel.value) {
    const focusables = panel.value.querySelectorAll(
      'button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])',
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  }
}

onMounted(async () => {
  previouslyFocused = document.activeElement;
  document.addEventListener('keydown', onKeydown);
  document.body.style.overflow = 'hidden';
  await nextTick();
  (panel.value.querySelector('[autofocus]') ?? panel.value).focus();
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
  previouslyFocused?.focus?.();
});
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @mousedown.self="emit('close')">
      <div
        ref="panel"
        class="panel"
        :class="`panel--${props.size}`"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="props.labelledby"
        tabindex="-1"
      >
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(31 26 23 / 0.45);
  backdrop-filter: blur(4px);
  animation: fade 0.18s ease-out;
}

.panel {
  width: 100%;
  max-height: calc(100dvh - 2rem);
  overflow: auto;
  background: var(--paper);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  outline: none;
  animation: pop 0.22s cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
.panel--md { max-width: 640px; }
.panel--sm { max-width: 420px; }

@keyframes fade { from { opacity: 0; } }
@keyframes pop { from { opacity: 0; transform: translateY(12px) scale(0.97); } }

@media (prefers-reduced-motion: reduce) {
  .backdrop, .panel { animation: none; }
}
</style>
