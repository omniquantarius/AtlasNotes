<script lang="ts">
  import { appStore, saveNote, deleteNote } from '../lib/store';
  import { showToast } from '../lib/toast';
  import { createEventDispatcher } from 'svelte';

  export let open = false;
  export let noteId: string | null = null;

  const dispatch = createEventDispatcher();

  let title = '';
  let section = '';
  let content = '';
  let editing = false;
  let saving = false;

  $: note = noteId ? $appStore.notes.find((n) => n.id === noteId) : undefined;

  $: if (open && note && !editing) {
    title = note.title;
    section = note.section || '';
    content = note.content || note.body || '';
  }

  $: if (!open) {
    editing = false;
  }

  function close() {
    dispatch('close');
  }

  function startEditing() {
    if (!note) return;
    editing = true;
    title = note.title;
    section = note.section || '';
    content = note.content || note.body || '';
  }

  function cancelEditing() {
    if (!note) return;
    editing = false;
    title = note.title;
    section = note.section || '';
    content = note.content || note.body || '';
  }

  async function handleSave() {
    if (!note) return;
    if (!title.trim()) {
      showToast('Title is required', { type: 'warning' });
      return;
    }
    saving = true;
    try {
      await saveNote({
        title: title.trim(),
        section: section.trim(),
        content
      });
      editing = false;
    } finally {
      saving = false;
    }
  }

  async function handleDelete() {
    if (!note) return;
    if (confirm(`Delete "${note.title}"? This cannot be undone.`)) {
      await deleteNote(note.id);
      close();
    }
  }
</script>

{#if open && note}
  <div class="absolute inset-0 bg-black/40 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true">
    <div class="max-w-md w-full h-full bg-gray-850 text-gray-100 shadow-2xl border-l border-amber-500 flex flex-col">
      <header class="px-4 py-3 border-b border-gray-700 flex items-start justify-between gap-3">
        <div>
          <div class="text-xs text-amber-300 uppercase tracking-wide mb-1">Mind Map Node</div>
          <h2 class="text-lg font-semibold">{note.title}</h2>
          <div class="text-xs text-gray-400 mt-1 flex gap-2 items-center">
            <span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">{note.section || 'Uncategorized'}</span>
            <span class="truncate" title={note.path}>{note.path}</span>
          </div>
        </div>
        <button class="text-gray-400 hover:text-white" on:click={close} aria-label="Close">✕</button>
      </header>

      <div class="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {#if editing}
          <div class="space-y-3 text-sm">
            <div>
              <label class="block text-xs uppercase tracking-wide text-gray-400 mb-1" for="graph-edit-title">Title</label>
              <input
                id="graph-edit-title"
                class="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-amber-500"
                bind:value={title}
              />
            </div>
            <div>
              <label class="block text-xs uppercase tracking-wide text-gray-400 mb-1" for="graph-edit-section">Section</label>
              <input
                id="graph-edit-section"
                class="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-amber-500"
                bind:value={section}
                placeholder="Inbox"
              />
            </div>
            <div>
              <label class="block text-xs uppercase tracking-wide text-gray-400 mb-1" for="graph-edit-content">Content</label>
              <textarea
                id="graph-edit-content"
                class="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-amber-500 font-mono text-xs"
                rows="12"
                bind:value={content}
              ></textarea>
            </div>
          </div>
        {:else}
          <div class="space-y-2 text-sm">
            <div class="text-xs uppercase text-gray-400">Section</div>
            <div class="px-2 py-1 inline-flex items-center gap-2 rounded bg-amber-500/10 text-amber-200">
              {note.section || 'Uncategorized'}
            </div>
            <div class="text-xs uppercase text-gray-400 mt-4">Content</div>
            {#if content.trim().length}
              <pre class="whitespace-pre-wrap leading-relaxed bg-gray-900/60 border border-gray-700 rounded px-3 py-2 text-sm">{content}</pre>
            {:else}
              <div class="italic text-gray-500">This note is empty.</div>
            {/if}
          </div>
        {/if}
      </div>

      <footer class="px-4 py-3 border-t border-gray-700 flex justify-between items-center gap-3">
        <button class="text-red-300 text-sm hover:text-red-200" on:click={handleDelete}>Delete</button>
        {#if editing}
          <div class="flex gap-2">
            <button class="px-3 py-1 border border-gray-600 rounded hover:bg-gray-700" on:click={cancelEditing} disabled={saving}>Cancel</button>
            <button class="px-3 py-1 bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400 disabled:opacity-60" on:click={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        {:else}
          <button class="px-3 py-1 bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400" on:click={startEditing}>Edit</button>
        {/if}
      </footer>
    </div>
  </div>
{/if}
