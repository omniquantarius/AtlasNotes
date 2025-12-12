import type { Note, GraphData, GraphNode, GraphEdge } from './types';

export function buildGraph(notes: Note[], opts?: { focus?: string }): GraphData {
  const idSet = new Set(notes.map((n) => n.id));
  const nodes: GraphNode[] = notes.map((n) => ({ id: n.id, label: n.title, path: n.path }));
  const edges: GraphEdge[] = [];
  for (const n of notes) {
    for (const link of n.links || []) {
      if (idSet.has(link)) edges.push({ source: n.id, target: link, type: 'link' });
    }
  }
  const degree: Record<string, number> = {};
  edges.forEach((e) => {
    degree[e.source] = (degree[e.source] || 0) + 1;
    degree[e.target] = (degree[e.target] || 0) + 1;
  });
  nodes.forEach((n) => (n.degree = degree[n.id] || 0));

  if (opts?.focus) {
    const focus = opts.focus;
    const neighborIds = new Set<string>([focus]);
    edges.forEach((e) => {
      if (e.source === focus) neighborIds.add(e.target);
      if (e.target === focus) neighborIds.add(e.source);
    });
    return {
      nodes: nodes.filter((n) => neighborIds.has(n.id)),
      edges: edges.filter((e) => neighborIds.has(e.source) && neighborIds.has(e.target)),
    };
  }
  return { nodes, edges };
}
