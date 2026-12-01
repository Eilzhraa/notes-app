import { ref } from 'vue';

const toasts = ref([]);
let nextId = 1;

/** Tiny global toast store: toast('Saved'), toast('Oops', 'error'). */
export function useToasts() {
  function toast(message, type = 'success', timeout = 2800) {
    const id = nextId++;
    toasts.value.push({ id, message, type });
    setTimeout(() => dismiss(id), timeout);
  }

  function dismiss(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  return { toasts, toast, dismiss };
}
