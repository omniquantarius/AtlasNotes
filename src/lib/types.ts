export type Note = {
  id: string;
  path: string;
  title: string;
  tags?: string[];
  links?: string[];
  body?: string;
  section?: string;
  content?: string;
};

export type GraphNode = { id: string; label: string; degree?: number; path?: string; x?: number; y?: number; hidden?: boolean };
export type GraphEdge = { source: string; target: string; type?: 'link' | 'tag' | 'folder' };
export type GraphData = { nodes: GraphNode[]; edges: GraphEdge[] };
