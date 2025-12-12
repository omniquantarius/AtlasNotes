<script lang="ts">
  import { toastStore, dismissToast } from '../lib/toast';
  $: toasts = $toastStore;
</script>

<div class="fixed top-2 right-2 z-50 space-y-2">
  {#each toasts as t (t.id)}
    <button type="button"
            class="px-3 py-2 rounded shadow text-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2"
            class:bg-blue-600={t.type === 'info'}
            class:bg-green-600={t.type === 'success'}
            class:bg-red-600={t.type === 'error'}
            class:bg-yellow-600={t.type === 'warning'}
            aria-label={`Dismiss: ${t.message}`}
            on:click={() => dismissToast(t.id)}>
      {t.message}
    </button>
  {/each}
</div>
