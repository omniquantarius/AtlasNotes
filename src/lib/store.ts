import { writable, derived } from 'svelte/store';
import type { Note, GraphData, GraphNode } from './types';
import { sampleVault } from './vault';
import { buildGraph } from './graph';
import { showToast } from './toast';
let invoke: (<T=any>(cmd: string, args?: any)=>Promise<T>) | undefined;

// Central desktop detection (Tauri environment)
export function isDesktopRuntime(): boolean {
  return typeof (window as any).__TAURI__ !== 'undefined' || typeof (window as any).__TAURI_IPC__ !== 'undefined';
}

export const searchQuery = writable('');

type AppState = { vaultPath?: string; notes: Note[]; selectedNote?: Note; graph: GraphData; layoutDirty?: boolean; isEditing?: boolean };
export const appStore = writable<AppState>({ notes: [], graph: { nodes: [], edges: [] }, layoutDirty: false, isEditing: false });

// Derived stores for easier access
export const selectedNote = derived(appStore, $appStore => $appStore.selectedNote);
export const isEditing = derived(appStore, $appStore => $appStore.isEditing);

// For web preview, load sample vault
appStore.update((s: AppState) => {
  const notes = sampleVault;
  const graph = buildGraph(notes);
  return { ...s, notes, graph, selectedNote: notes[0] };
});

export function selectNote(id: string) {
  appStore.update((s: AppState) => ({ ...s, selectedNote: s.notes.find((n) => n.id === id) }));
}

export async function pickFolder() {
  // Load tauri API lazily to avoid bundling in web build
  if (!invoke) {
    const isDesktop = typeof (window as any).__TAURI__ !== 'undefined' || 
                     typeof (window as any).__TAURI_IPC__ !== 'undefined';
    if (isDesktop) {
      try {
        const mod = await import('@tauri-apps/api/tauri');
        invoke = mod.invoke;
      } catch {
        alert('Desktop APIs unavailable. Using sample vault.');
        return;
      }
    } else {
      alert('Desktop APIs unavailable in web preview. Using sample vault.');
      return;
    }
  }
  try {
  const path: string = await (invoke as any)('pick_folder');
    if (!path) return;
  const files: Array<{ path: string; content: string }> = await (invoke as any)('read_markdown_folder', { path });
  const notes = files.map((f: { path: string; content: string }) => parseMarkdownFile(f.path, f.content));
    const graph = buildGraph(notes);
    appStore.update((s) => ({ ...s, vaultPath: path, notes, graph, selectedNote: notes[0] }));
  } catch (e) {
    console.error(e);
  }
}

export function focusNeighborhood(id: string) {
  appStore.update((s: AppState) => {
    const g = buildGraph(s.notes, { focus: id });
    return { ...s, graph: g };
  });
}

export function toggleEdit() {
  appStore.update(s => ({ ...s, isEditing: !s.isEditing }));
}

export function setEditing(editing: boolean) {
  appStore.update(s => ({ ...s, isEditing: editing }));
}

export async function saveNote(update: { title: string; section: string; content: string }) {
  const state = getState();
  if (!state.selectedNote) return;
  const desktop = isDesktopRuntime() && !!state.vaultPath;

  if (desktop && !invoke) {
    const mod = await import('@tauri-apps/api/tauri');
    invoke = mod.invoke;
  }

  const titleChanged = update.title.trim() !== state.selectedNote.title.trim();
  const sectionChanged = (update.section || '') !== (state.selectedNote.section || '');

  try {
    let newPath = state.selectedNote.path;
    if (desktop) {
      if (titleChanged || sectionChanged) {
        newPath = await (invoke as any)('update_note', {
          vaultPath: state.vaultPath,
          originalPath: state.selectedNote.path,
          new_section: update.section,
          new_title: update.title,
          content: update.content
        });
      } else {
        await (invoke as any)('save_note', {
          vaultPath: state.vaultPath,
          notePath: state.selectedNote.path,
          content: update.content
        });
      }
    } else {
      // In-memory only: recompute path if title/section changed
      if (titleChanged || sectionChanged) {
        const prefix = update.section ? update.section + '/' : '';
        newPath = prefix + slugify(update.title) + '.md';
      }
    }

    appStore.update(s => ({
      ...s,
      notes: s.notes.map(n => n.id === state.selectedNote?.id ? {
        ...n,
        title: update.title,
        section: update.section || undefined,
        path: newPath,
        content: update.content,
        body: update.content
      } : n),
      selectedNote: state.selectedNote ? {
        ...state.selectedNote,
        title: update.title,
        section: update.section || undefined,
        path: newPath,
        content: update.content,
        body: update.content
      } : undefined,
      isEditing: false
    }));

    showToast(desktop ? 'Note saved successfully' : 'Note updated (not persisted - open a vault to save to disk)', { type: 'success' });
    if (desktop) await refreshVault();
  } catch (e) {
    console.error(e);
    showToast('Failed to save note', { type: 'error' });
  }
}

export async function createNote(section: string, title: string, content?: string) {
  const state = getState();
  const desktop = isDesktopRuntime() && !!state.vaultPath;
  let notePath: string | undefined;

  if (desktop && !invoke) {
    const mod = await import('@tauri-apps/api/tauri');
    invoke = mod.invoke;
  }

  try {
    if (desktop) {
      notePath = await (invoke as any)('create_note', {
        vaultPath: state.vaultPath,
        section,
        title,
        content
      });
    } else {
      // In-memory note (web preview)
      const slug = slugify(title);
      const body = content ? `# ${title}\n\n${content}` : `# ${title}`;
      notePath = (section ? section + '/' : '') + slug + '.md';
      const newNote: Note = { id: slug, path: notePath, title, body, content: body, section: section || undefined };
      appStore.update(s => ({ ...s, notes: [...s.notes, newNote] }));
    }

    showToast(desktop ? 'Note created successfully' : 'Note created (memory only - open a vault to persist)', { type: 'success' });
    if (desktop) await refreshVault();
    const newNoteId = slugify(title);
    setTimeout(() => selectNote(newNoteId), 30);
    return notePath;
  } catch (e) {
    console.error(e);
    showToast('Failed to create note', { type: 'error' });
  }
}

export async function deleteNote(noteId: string) {
  const state = getState();
  const note = state.notes.find(n => n.id === noteId);
  if (!note) return;
  const desktop = isDesktopRuntime() && !!state.vaultPath;

  if (desktop && !invoke) {
    const mod = await import('@tauri-apps/api/tauri');
    invoke = mod.invoke;
  }

  try {
    if (desktop) {
      await (invoke as any)('delete_note', {
        vaultPath: state.vaultPath,
        notePath: note.path
      });
    } else {
      appStore.update(s => ({ ...s, notes: s.notes.filter(n => n.id !== noteId) }));
    }

    showToast(desktop ? 'Note deleted successfully' : 'Note removed (memory only)', { type: 'success' });
    if (desktop) await refreshVault();
    if (state.selectedNote?.id === noteId) {
      appStore.update(s => ({ ...s, selectedNote: undefined }));
    }
  } catch (e) {
    console.error(e);
    showToast('Failed to delete note', { type: 'error' });
  }
}

export async function getSections(): Promise<string[]> {
  const state = getState();
  const desktop = isDesktopRuntime() && !!state.vaultPath;
  if (!desktop) {
    // Derive from in-memory notes (web preview mode)
    return Array.from(new Set(state.notes.map(n => n.section).filter(Boolean) as string[])).sort();
  }
  if (!invoke) {
    const mod = await import('@tauri-apps/api/tauri');
    invoke = mod.invoke;
  }
  try {
    const sections: string[] = await (invoke as any)('get_sections', { vaultPath: state.vaultPath });
    return sections;
  } catch (e) {
    console.error(e);
    return [];
  }
}

async function refreshVault() {
  const state = getState();
  if (!state.vaultPath || !invoke) return;
  
  try {
    const files: Array<{ path: string; content: string }> = await (invoke as any)('read_markdown_folder', { path: state.vaultPath });
    const notes = files.map((f: { path: string; content: string }) => parseMarkdownFile(f.path, f.content));
    const graph = buildGraph(notes);
    appStore.update(s => ({ ...s, notes, graph }));
  } catch (e) {
    console.error(e);
  }
}

// Layout persistence (desktop only)
export async function saveLayout() {
  if (!invoke) {
    // Better desktop detection - check for Tauri globals
    const isDesktop = typeof (window as any).__TAURI__ !== 'undefined' || 
                     typeof (window as any).__TAURI_IPC__ !== 'undefined';
    if (isDesktop) {
      const mod = await import('@tauri-apps/api/tauri');
      invoke = mod.invoke;
    } else {
      showToast('Layout saving only available in desktop mode', { type: 'warning' });
      return;
    }
  }
  const state = getState();
  const layout = state.graph.nodes.map(n => ({ id: n.id, x: n.x, y: n.y, hidden: n.hidden }));
  try { 
    await (invoke as any)('save_layout', { layout, vaultPath: state.vaultPath }); 
    appStore.update(s => ({ ...s, layoutDirty: false })); 
    showToast('Layout saved successfully', { type: 'success' });
  } catch(e){ 
    console.error(e); 
    showToast('Failed to save layout', { type: 'error' });
  }
}

export async function loadLayout() {
  if (!invoke) {
    const isDesktop = typeof (window as any).__TAURI__ !== 'undefined' || 
                     typeof (window as any).__TAURI_IPC__ !== 'undefined';
    if (isDesktop) {
      const mod = await import('@tauri-apps/api/tauri');
      invoke = mod.invoke;
    } else { return; }
  }
  try {
    const state = getState();
    const layout: Array<{ id:string; x:number; y:number; hidden?:boolean }> = await (invoke as any)('load_layout', { vaultPath: state.vaultPath });
    if (!layout || layout.length === 0) {
      showToast('No saved layout found', { type: 'info' });
      return;
    }
    appStore.update(s => {
      const nodeMap: Record<string, any> = {};
      layout.forEach(l => nodeMap[l.id] = l);
      const nodes: GraphNode[] = s.graph.nodes.map(n => ({ ...n, ...nodeMap[n.id] }));
      return { ...s, graph: { ...s.graph, nodes } };
    });
    showToast('Layout loaded successfully', { type: 'success' });
  } catch(e){ 
    console.warn('No layout to load', e); 
    showToast('Failed to load layout', { type: 'warning' });
  }
}

export async function resetLayout() {
  if (!invoke) {
    const isDesktop = typeof (window as any).__TAURI__ !== 'undefined' || 
                     typeof (window as any).__TAURI_IPC__ !== 'undefined';
    if (isDesktop) {
      const mod = await import('@tauri-apps/api/tauri');
      invoke = mod.invoke;
    } else {
      showToast('Layout reset only available in desktop mode', { type: 'warning' });
      return;
    }
  }
  try {
    const state = getState();
    await (invoke as any)('delete_layout', { vaultPath: state.vaultPath });
    // Reset positions to trigger ForceAtlas2 on next render
    appStore.update(s => ({
      ...s,
      graph: {
        ...s.graph,
        nodes: s.graph.nodes.map(n => ({ ...n, x: undefined, y: undefined, hidden: undefined }))
      },
      layoutDirty: false
    }));
    showToast('Layout reset - will regenerate on next render', { type: 'success' });
  } catch(e) {
    console.error(e);
    showToast('Failed to reset layout', { type: 'error' });
  }
}

function getState(): AppState { let val: AppState; appStore.subscribe(v => val = v)(); return val!; }

function parseMarkdownFile(path: string, content: string): Note {
  const title = (content.match(/^#\s+(.+)$/m)?.[1] || path.split('/').pop()!.replace(/\.md$/i, ''));
  const wikilinks = Array.from(content.matchAll(/\[\[([^\]]+)\]\]/g)).map((m) => slugify(m[1]));
  const mdlinks = Array.from(content.matchAll(/\[[^\]]*\]\(([^)]+\.md)\)/g)).map((m) => slugify(m[1].replace(/\.md$/i, '')));
  const tags = Array.from(content.matchAll(/(^|\s)#(\w+)/g)).map((m) => `#${m[2]}`);
  const parts = path.split('/');
  const section = parts.length > 1 ? parts.slice(0, -1).join('/') : undefined;
  return { id: slugify(title), path, title, tags, links: [...new Set([...wikilinks, ...mdlinks])], body: content, content, section };
}

function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9\-_/ ]/g, '').replace(/\s+/g, '-');
}
