<script setup>
import { ref } from 'vue';
import BaseModal from './BaseModal.vue';

defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Delete' },
});
const emit = defineEmits(['confirm', 'cancel']);
const busy = ref(false);

async function confirm() {
  busy.value = true;
  try {
    await new Promise((resolve, reject) => emit('confirm', { resolve, reject }));
  } catch {
    // The parent already reported the error with a toast; keep the dialog open
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <BaseModal labelledby="confirm-title" size="sm" @close="emit('cancel')">
    <div class="confirm" role="alertdialog" aria-describedby="confirm-message">
      <div class="confirm__icon" aria-hidden="true">🗑️</div>
      <h2 id="confirm-title">{{ title }}</h2>
      <p id="confirm-message">{{ message }}</p>
      <div class="confirm__actions">
        <button class="btn btn--ghost" autofocus @click="emit('cancel')">Keep it</button>
        <button class="btn btn--danger" :disabled="busy" @click="confirm">
          <span v-if="busy" class="spinner" aria-hidden="true" />
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.confirm { padding: 1.75rem 1.5rem 1.5rem; text-align: center; }
.confirm__icon {
  width: 56px; height: 56px; margin: 0 auto 0.75rem;
  display: grid; place-items: center; font-size: 1.6rem;
  border-radius: 50%; background: var(--danger-soft);
}
.confirm h2 { font-family: var(--font-display); font-size: 1.4rem; margin: 0 0 0.4rem; }
.confirm p { color: var(--ink-soft); margin: 0 0 1.4rem; overflow-wrap: anywhere; }
.confirm__actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
</style>
