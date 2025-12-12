<script lang="ts">
  import { appStore, toggleEdit, isEditing, deleteNote } from '../lib/store';
  import { showToast } from '../lib/toast';

  let renderMarkdown = true;
  $: currentContent = $appStore.selectedNote ? ($appStore.selectedNote.content || $appStore.selectedNote.body || '') : '';
  $: renderedHtml = renderMarkdown ? markdownToHtml(currentContent) : '';

  async function handleEdit() { toggleEdit(); }
  async function handleDelete() {
    if (!$appStore.selectedNote) return;
    if (confirm(`Are you sure you want to delete "${$appStore.selectedNote.title}"?`)) {
      try { await deleteNote($appStore.selectedNote.id); showToast('Note deleted successfully!', { type: 'success' }); }
      catch { showToast('Failed to delete note', { type: 'error' }); }
    }
  }

  function escapeHtml(s: string) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c] as string)); }

  function markdownToHtml(md: string): string {
    // Basic safe renderer for headings, bold/italic, code, links, lists, inline code, blockquotes
    let out = escapeHtml(md);
    // Code blocks ```
    out = out.replace(/```([\s\S]*?)```/g, (_m, code) => `<pre class=\"code-block\"><code>${code.replace(/</g,'&lt;')}</code></pre>`);
    // Headings
    out = out.replace(/^###### (.*)$/gm,'<h6>$1</h6>')
             .replace(/^##### (.*)$/gm,'<h5>$1</h5>')
             .replace(/^#### (.*)$/gm,'<h4>$1</h4>')
             .replace(/^### (.*)$/gm,'<h3>$1</h3>')
             .replace(/^## (.*)$/gm,'<h2>$1</h2>')
             .replace(/^# (.*)$/gm,'<h1>$1</h1>');
    // Bold / Italic
    out = out.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
             .replace(/\*([^*]+)\*/g,'<em>$1</em>');
    // Inline code
    out = out.replace(/`([^`]+)`/g,'<code class=\"inline-code\">$1</code>');
    // Links [text](url)
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    // Blockquotes
    out = out.replace(/^> (.*)$/gm,'<blockquote>$1</blockquote>');
    // Unordered lists
    out = out.replace(/^(?:- |\* )(.*)$/gm,'<li>$1</li>');
    out = out.replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`);
    // Paragraphs (simple heuristic)
    out = out.replace(/(^|\n)([^<\n][^\n]*)/g, (m, prefix, line) => {
      if (/^\s*$/.test(line)) return m; // skip empty
      if (/^<(h\d|ul|li|pre|blockquote)/.test(line)) return prefix+line; // already block
      return `${prefix}<p>${line}</p>`;
    });
    return out;
  }
</script>

<div class="h-full flex flex-col bg-gray-900 text-gray-100">
  {#if $appStore.selectedNote}
    <!-- Header with action buttons -->
    {#if !$isEditing}
      <div class="flex items-center justify-between p-3 border-b border-gray-800 bg-gray-900/80">
        <div class="flex items-center gap-2">
          <span class="text-xs px-2 py-1 bg-amber-500/20 text-amber-200 rounded">
            {$appStore.selectedNote.section || 'Uncategorized'}
          </span>
        </div>
        <div class="flex gap-2">
          <button 
            on:click={handleEdit}
            class="px-3 py-1 text-sm bg-amber-500 text-gray-900 font-semibold rounded hover:bg-amber-400"
          >
            Edit
          </button>
          <button 
            on:click={handleDelete}
            class="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    {/if}

    <!-- Note content -->
    <div class="flex-1 overflow-auto p-4 prose prose-invert max-w-none">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-xl font-semibold mb-2 text-amber-200">{$appStore.selectedNote.title}</h1>
          <div class="text-xs text-gray-400 mb-4">{$appStore.selectedNote.path}</div>
        </div>
        <button class="text-xs px-2 py-1 border border-gray-700 rounded hover:bg-gray-800" on:click={() => renderMarkdown = !renderMarkdown}>
          {renderMarkdown ? 'Raw' : 'Preview'}
        </button>
      </div>
      {#if (currentContent).length}
        {#if renderMarkdown}
          <div class="markdown-body" >{@html renderedHtml}</div>
        {:else}
          <pre class="whitespace-pre-wrap text-sm leading-relaxed bg-gray-900/60 border border-gray-800 rounded px-3 py-2">{currentContent}</pre>
        {/if}
      {:else}
        <div class="text-gray-500 italic">This note is empty. Click "Edit" to add content.</div>
      {/if}
    </div>
  {:else}
    <div class="flex-1 flex items-center justify-center text-gray-500">
      <div class="text-center">
        <div class="text-2xl mb-2">📝</div>
        <div>Select a note to preview</div>
        <div class="text-sm">or create a new one</div>
      </div>
    </div>
  {/if}
</div>
