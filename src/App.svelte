<script lang="ts">
  import VaultPicker from './components/VaultPicker.svelte';
  import GraphView from './components/GraphView.svelte';
  import NotesList from './components/NotesList.svelte';
  import NotePreview from './components/NotePreview.svelte';
  import NoteEditor from './components/NoteEditor.svelte';
  import ToastHost from './components/ToastHost.svelte';
  import { appStore, isEditing } from './lib/store';
  import { onMount } from 'svelte';
  import { showToast } from './lib/toast';
  import { setupEventListeners } from './lib/events';
  import iconAtlas from '$lib/assets/images/iconatlas.png';

  onMount(() => {
    // Better desktop mode detection - check for __TAURI__ global or use window.__TAURI_IPC__
    const isDesktop = typeof (window as any).__TAURI__ !== 'undefined' || 
                     typeof (window as any).__TAURI_IPC__ !== 'undefined';
    showToast(isDesktop ? 'Desktop mode: Tauri APIs available' : 'Web preview mode: Using sample vault', { type: 'info' });
    
    if (isDesktop) {
      setupEventListeners();
    }
  });

  function handleEditorSaved() {
    // Refresh notes when saved
    showToast('Note saved successfully!', { type: 'success' });
  }
</script>

<div class="h-screen grid grid-cols-[320px_1fr] grid-rows-[auto_1fr] gap-0 bg-gray-950 text-gray-100">
  <header class="col-span-2 px-4 py-3 border-b border-amber-500/40 bg-gray-900 flex items-center justify-between">
    <div class="flex items-center gap-3">
      <img src={iconAtlas} alt="AtlasNotes Icon" class="w-8 h-8 rounded shadow" />
      <div class="font-semibold text-amber-300 tracking-wide">AtlasNotes</div>
    </div>
    <VaultPicker />
  </header>
  <aside class="border-r border-gray-800 bg-gray-900/80 backdrop-blur overflow-auto">
    <NotesList />
  </aside>
  <main class="overflow-hidden bg-gray-950">
    <div class="h-full grid grid-cols-2">
      <div class="flex flex-col border-r border-gray-800">
        <NoteEditor on:saved={handleEditorSaved} />
        <div class="flex-1 overflow-auto border-t border-gray-800/80">
          <NotePreview />
        </div>
      </div>
      <div class="border-l border-gray-800/80">
        <GraphView />
      </div>
    </div>
  </main>
  <ToastHost />
</div>
