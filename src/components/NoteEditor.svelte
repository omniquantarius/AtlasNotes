<script lang="ts">
  import { saveNote, toggleEdit, getSections } from '../lib/store';
  import { selectedNote, isEditing } from '../lib/store';
  import { showToast } from '../lib/toast';
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();
  
  let title = '';
  let section = '';
  let content = '';
  let sections: string[] = [];
  let isSaving = false;
  let originalValues = { title: '', section: '', content: '' };

  // Subscribe to selectedNote to populate form
  $: if ($selectedNote) {
    title = $selectedNote.title;
    section = $selectedNote.section || '';
    content = $selectedNote.content || $selectedNote.body || '';
    originalValues = { title, section, content };
  }

  // Load sections when entering edit mode
  $: if ($isEditing) {
    loadSections();
  }

  async function loadSections() {
    sections = await getSections();
  }

  async function handleSave() {
    if (!$selectedNote) return;
    
    if (!title.trim()) {
      showToast('Please enter a title', { type: 'warning' });
      return;
    }
    
    if (!section.trim()) {
      showToast('Please enter a section name', { type: 'warning' });
      return;
    }

    isSaving = true;
    try {
      await saveNote({
        title: title.trim(),
        section: section.trim(),
        content: content.trim()
      });
      originalValues = { title, section, content };
      dispatch('saved');
    } finally {
      isSaving = false;
    }
  }

  function handleCancel() {
    // Restore original values
    title = originalValues.title;
    section = originalValues.section;
    content = originalValues.content;
    toggleEdit();
  }

  function hasChanges(): boolean {
    return title !== originalValues.title || 
           section !== originalValues.section || 
           content !== originalValues.content;
  }
</script>

{#if $selectedNote && $isEditing}
  <div class="p-4 border-b border-gray-800 bg-gray-900/80 text-gray-100">
    <h3 class="text-lg font-semibold mb-3 text-amber-300">Edit Note</h3>
    
    <div class="space-y-3">
      <div>
        <label for="edit-title" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Title</label>
        <input 
          id="edit-title"
          type="text" 
          bind:value={title} 
          placeholder="Enter note title"
          class="w-full px-3 py-2 border border-gray-700 bg-gray-850 rounded focus:outline-none focus:ring focus:ring-amber-500"
        />
      </div>
      
      <div>
        <label for="edit-section" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Section</label>
        <div class="relative">
          <input 
            id="edit-section"
            type="text" 
            bind:value={section} 
            placeholder="Enter section name"
            class="w-full px-3 py-2 border border-gray-700 bg-gray-850 rounded focus:outline-none focus:ring focus:ring-amber-500"
            list="edit-sections-list"
          />
          {#if sections.length > 0}
            <datalist id="edit-sections-list">
              {#each sections as s}
                <option value={s}></option>
              {/each}
            </datalist>
          {/if}
        </div>
      </div>
      
      <div>
        <label for="edit-content" class="block text-xs uppercase tracking-wide text-gray-400 mb-1">Content</label>
        <textarea 
          id="edit-content"
          bind:value={content} 
          placeholder="Write your note content here..."
          rows="8"
          class="w-full px-3 py-2 border border-gray-700 bg-gray-900 rounded focus:outline-none focus:ring focus:ring-amber-500 font-mono text-sm"
        ></textarea>
      </div>
    </div>
    
    <div class="flex gap-2 mt-4">
      <button 
        on:click={handleSave}
        disabled={isSaving || !hasChanges()}
        class="px-4 py-2 bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400 disabled:opacity-50"
      >
        {isSaving ? 'Saving...' : 'Save Changes'}
      </button>
      <button 
        on:click={handleCancel}
        disabled={isSaving}
        class="px-4 py-2 border border-gray-600 rounded hover:bg-gray-800 disabled:opacity-50"
      >
        Cancel
      </button>
    </div>
    
    {#if hasChanges()}
      <p class="text-sm text-amber-300 mt-2">You have unsaved changes</p>
    {/if}
  </div>
{/if}