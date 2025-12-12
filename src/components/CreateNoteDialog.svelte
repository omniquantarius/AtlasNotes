<script lang="ts">
  import { createNote, getSections } from '../lib/store';
  import { showToast } from '../lib/toast';
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();
  
  let showDialog = false;
  let title = '';
  let section = '';
  let content = '';
  let sections: string[] = [];
  let isCreating = false;

  export function open() {
    showDialog = true;
    loadSections();
    // Reset form
    title = '';
    section = '';
    content = '';
  }

  async function loadSections() {
    sections = await getSections();
  }

  async function handleCreate() {
    if (!title.trim()) {
      showToast('Please enter a title', { type: 'warning' });
      return;
    }
    
    if (!section.trim()) {
      showToast('Please enter a section name', { type: 'warning' });
      return;
    }

    isCreating = true;
    try {
      await createNote(section.trim(), title.trim(), content.trim() || undefined);
      showDialog = false;
      dispatch('created');
    } finally {
      isCreating = false;
    }
  }

  function handleCancel() {
    showDialog = false;
  }
</script>

{#if showDialog}
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
    <div class="bg-gray-900 text-gray-100 border border-amber-500/40 rounded-lg p-6 w-96 max-w-full mx-4 shadow-xl">
      <h2 class="text-lg font-semibold mb-2 text-amber-300">Create New Note</h2>
      <p class="text-xs text-amber-200/80 mb-4">If you haven't opened a vault yet, this note exists only in memory until you pick a folder.</p>
      
      <div class="space-y-4">
        <div>
          <label for="note-title" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Title</label>
          <input 
            id="note-title"
            type="text" 
            bind:value={title} 
            placeholder="Enter note title"
            class="w-full px-3 py-2 border border-gray-700 bg-gray-850 rounded focus:outline-none focus:ring focus:ring-amber-500"
          />
        </div>
        
        <div>
          <label for="note-section" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Section</label>
          <div class="relative">
            <input 
              id="note-section"
              type="text" 
              bind:value={section} 
              placeholder="Enter section name (e.g., Inbox, Projects)"
              class="w-full px-3 py-2 border border-gray-700 bg-gray-850 rounded focus:outline-none focus:ring focus:ring-amber-500"
              list="sections-list"
            />
            {#if sections.length > 0}
              <datalist id="sections-list">
                {#each sections as s}
                  <option value={s}></option>
                {/each}
              </datalist>
            {/if}
          </div>
        </div>
        
        <div>
          <label for="note-content" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Initial Content (optional)</label>
          <textarea 
            id="note-content"
            bind:value={content} 
            placeholder="Write your initial content here..."
            rows="4"
            class="w-full px-3 py-2 border border-gray-700 bg-gray-900 rounded focus:outline-none focus:ring focus:ring-amber-500"
          ></textarea>
        </div>
      </div>
      
      <div class="flex gap-2 mt-6">
        <button 
          on:click={handleCreate}
          disabled={isCreating}
          class="flex-1 px-4 py-2 bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400 disabled:opacity-50"
        >
          {isCreating ? 'Creating...' : 'Create Note'}
        </button>
        <button 
          on:click={handleCancel}
          disabled={isCreating}
          class="px-4 py-2 border border-gray-700 rounded hover:bg-gray-800 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
{/if}