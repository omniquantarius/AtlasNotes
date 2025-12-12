<script lang="ts">
  import { appStore, pickFolder } from '../lib/store';
  let opening = false;

  async function onPick() {
    opening = true;
    try { await pickFolder(); } finally { opening = false; }
  }
</script>

<button class="px-3 py-1 rounded bg-amber-500 text-gray-900 font-semibold text-sm hover:bg-amber-400 transition disabled:opacity-60" on:click={onPick} disabled={opening}>
  {opening ? 'Opening…' : ($appStore.vaultPath ? 'Change Directory' : 'Open Directory')}
</button>
