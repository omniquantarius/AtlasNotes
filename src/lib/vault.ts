import type { Note } from './types';

export const sampleVault: Note[] = [
  {
    id: 'inbox',
    path: 'Inbox.md',
    title: 'Inbox',
    tags: ['#inbox'],
    links: ['daily-2025-09-09', 'project-atlas'],
    body: 'Quick capture. See [[project-atlas]].',
  },
  {
    id: 'project-atlas',
    path: 'Projects/Atlas.md',
    title: 'Project Atlas',
    tags: ['#project'],
    links: ['notes-graph'],
    body: 'Mind map ideas and links to [[notes-graph]].',
  },
  {
    id: 'notes-graph',
    path: 'Notes/Graph.md',
    title: 'Notes Graph',
    tags: ['#concept'],
    links: ['project-atlas'],
    body: 'Auto-generated graph connects notes via links and tags.',
  },
  {
    id: 'daily-2025-09-09',
    path: 'Daily/2025-09-09.md',
    title: 'Daily 2025-09-09',
    tags: ['#daily'],
    links: ['project-atlas'],
    body: 'Today: sketch MVP and graph view.',
  },
];
