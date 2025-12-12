<script lang="ts">
  import { appStore, selectNote, searchQuery, deleteNote, toggleEdit } from '../lib/store';
  import CreateNoteDialog from './CreateNoteDialog.svelte';
  import { showToast } from '../lib/toast';

  let createDialog: CreateNoteDialog;
  let expandedSections = new Set<string>();

  // Group notes by section
  $: notesBySection = $appStore.notes.reduce((acc, note) => {
    const section = note.section || 'Uncategorized';
    if (!acc[section]) acc[section] = [];
    acc[section].push(note);
    return acc;
  }, {} as Record<string, typeof $appStore.notes>);

  // Filter within each section
  $: filteredBySection = Object.entries(notesBySection).reduce((acc, [section, notes]) => {
    const filtered = notes.filter(n => {
      const body = (n.content || n.body || '').toLowerCase();
      const query = $searchQuery?.toLowerCase();
      return !query ||
        n.title.toLowerCase().includes(query) ||
        body.includes(query) ||
        section.toLowerCase().includes(query);
    });
    if (filtered.length > 0) {
      acc[section] = filtered;
    }
    return acc;
  }, {} as Record<string, typeof $appStore.notes>);

  function toggleSection(section: string) {
    if (expandedSections.has(section)) {
      expandedSections.delete(section);
    } else {
      expandedSections.add(section);
    }
    expandedSections = expandedSections; // Trigger reactivity
  }

  function handleCreateNote() {
    createDialog.open();
  }

  function handleNoteCreated() {
    showToast('Note created successfully!', { type: 'success' });
  }

  async function handleDeleteNote(noteId: string, event: Event) {
    event.stopPropagation();
    
    if (confirm('Are you sure you want to delete this note?')) {
      try {
        await deleteNote(noteId);
        showToast('Note deleted successfully!', { type: 'success' });
      } catch (error) {
        showToast('Failed to delete note', { type: 'error' });
      }
    }
  }

  function handleEditNote(noteId: string, event: Event) {
    event.stopPropagation();
    selectNote(noteId);
    toggleEdit();
  }

  // Auto-expand sections with search results
  $: if ($searchQuery) {
    expandedSections = new Set(Object.keys(filteredBySection));
  }
</script>

<div class="h-full flex flex-col text-gray-100 bg-gray-900/80">
  <!-- Header with search and create button -->
  <div class="p-3 border-b border-gray-800">
    <input 
      class="w-full px-3 py-2 border border-gray-700 bg-gray-800/70 rounded mb-2 focus:outline-none focus:ring focus:ring-amber-500 text-sm" 
      placeholder="Search notes..." 
      bind:value={$searchQuery} 
    />
    {#if !$appStore.vaultPath}
      <div class="text-[10px] text-amber-300 mb-2 flex items-center gap-1">
        <span class="inline-block w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
        Notes are temporary. Open a directory to save them to disk.
      </div>
    {/if}
    <button 
      on:click={handleCreateNote}
      class="w-full px-3 py-2 bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400 text-sm transition"
    >
      + Create Note
    </button>
  </div>

  <!-- Notes organized by section -->
  <div class="flex-1 overflow-auto">
    {#each Object.entries(filteredBySection) as [section, notes]}
      <div class="border-b border-gray-800">
        <!-- Section header -->
        <button 
          type="button"
          class="w-full px-3 py-2 bg-gray-800/80 hover:bg-gray-800 flex items-center justify-between text-left"
          on:click={() => toggleSection(section)}
        >
          <span class="font-medium text-sm text-amber-200">{section}</span>
          <div class="flex items-center gap-1 text-gray-400">
            <span class="text-xs">({notes.length})</span>
            <span class="text-xs">{expandedSections.has(section) ? '▼' : '▶'}</span>
          </div>
        </button>

        <!-- Notes in section -->
        {#if expandedSections.has(section)}
          {#each notes as note}
            <div class="relative group">
              <button 
                type="button" 
                class={`w-full text-left px-4 py-3 hover:bg-gray-800/90 border-l-2 ${$appStore.selectedNote?.id === note.id ? 'bg-gray-800 border-amber-400' : 'border-transparent'}`}
                on:click={() => selectNote(note.id)}
              >
                <div class="font-medium text-sm text-white">{note.title}</div>
                <div class="text-xs text-gray-400 truncate">{note.path}</div>
                {#if note.content || note.body}
                  <div class="text-xs text-gray-500 truncate mt-1">{(note.content || note.body || '').slice(0, 120)}</div>
                {/if}
              </button>
              
              <!-- Action buttons (show on hover) -->
              <div class="absolute right-3 top-3 opacity-0 group-hover:opacity-100 flex gap-1">
                <button
                  on:click={(e) => handleEditNote(note.id, e)}
                  class="p-1 bg-gray-900 border border-gray-700 rounded shadow hover:bg-gray-800 text-xs text-gray-200"
                  title="Edit note"
                >
                  ✏️
                </button>
                <button
                  on:click={(e) => handleDeleteNote(note.id, e)}
                  class="p-1 bg-gray-900 border border-gray-700 rounded shadow hover:bg-red-500/20 text-xs text-red-200"
                  title="Delete note"
                >
                  🗑️
                </button>
              </div>
            </div>
          {/each}
        {/if}
      </div>
    {:else}
      <div class="p-6 text-center text-gray-400">
        {#if $searchQuery}
          No notes found matching "{$searchQuery}"
        {:else}
          No notes available. Create your first note!
        {/if}
      </div>
    {/each}
  </div>
</div>

<CreateNoteDialog bind:this={createDialog} on:created={handleNoteCreated} />
