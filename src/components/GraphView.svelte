<script lang="ts">
  import { onMount } from 'svelte';
  import Sigma from 'sigma';
  import Graph from 'graphology';
  import forceAtlas2 from 'graphology-layout-forceatlas2';
  import { appStore, focusNeighborhood, saveLayout, loadLayout, resetLayout, selectNote } from '../lib/store';
  import GraphNodeDetail from './GraphNodeDetail.svelte';

  let container: HTMLDivElement;
  let renderer: Sigma | null = null;
  let detailOpen = false;
  let detailNodeId: string | null = null;
  let panMode = false; // manual toggle via toolbar
  let panHeld = false; // temporary when holding spacebar
  let panActive = false;

  $: panActive = panMode || panHeld;

  function renderGraph() {
    if (renderer) renderer.kill();
    const graph = new Graph();
    for (const n of $appStore.graph.nodes) {
      graph.addNode(n.id, { 
        label: n.label, 
        x: n.x ?? (Math.random() - 0.5) * 1000, 
        y: n.y ?? (Math.random() - 0.5) * 1000, 
        size: 6 + Math.min(10, n.degree || 1), 
        color: n.hidden ? '#4b5563' : '#f59e0b' 
      });
    }
    for (const e of $appStore.graph.edges) {
      if (!graph.hasNode(e.source) || !graph.hasNode(e.target)) continue;
  graph.addEdge(e.source, e.target, { color: '#6b7280', size: 1.5 });
    }
    
    renderer = new Sigma(graph, container, { 
      renderLabels: true,
      enableEdgeEvents: false,
      stagePadding: 50,
      disableLogs: true
    });
    
    // Disable default Sigma camera interactions unless pan mode is active
    const mouseCaptor = renderer.getMouseCaptor();
    const blockUnlessPan = (e: any) => { if (!panActive) e.preventSigmaDefault(); };
    mouseCaptor.on('wheel', blockUnlessPan);
    mouseCaptor.on('downStage', blockUnlessPan);
    mouseCaptor.on('mousemove', blockUnlessPan);
    mouseCaptor.on('mouseUp', blockUnlessPan);
    mouseCaptor.on('rightClick', blockUnlessPan);
    
    // initial layout only if nodes lack saved positions
    if (!$appStore.graph.nodes.some(n => n.x !== undefined && n.y !== undefined)) {
      // @ts-ignore
      forceAtlas2.assign(graph, { settings: { slowDown: 10, scalingRatio: 10 }, iterations: 300 });
      // propagate layout positions back into store
      persistInMemory();
    }
    
    renderer.on('clickNode', ({ node }) => {
      // Keep graph stable: avoid rebuilding the graph on click so other nodes don't jump
      selectNote(node);
      detailNodeId = node;
      detailOpen = true;
    });
    enableDrag(graph, renderer);
    
    // Fit graph to container initially and add bounds
    renderer.getCamera().setState({
      x: 0, y: 0, ratio: 1
    });
    
    // Constrain camera movement to prevent getting lost
    renderer.getCamera().on('updated', () => {
      const camera = renderer!.getCamera();
      const state = camera.getState();
      const maxOffset = 2000; // Maximum distance from center
      const minRatio = 0.1; // Minimum zoom out
      const maxRatio = 3; // Maximum zoom in
      
      let needsUpdate = false;
      const newState = { ...state };
      
      if (Math.abs(state.x) > maxOffset) {
        newState.x = Math.sign(state.x) * maxOffset;
        needsUpdate = true;
      }
      if (Math.abs(state.y) > maxOffset) {
        newState.y = Math.sign(state.y) * maxOffset;
        needsUpdate = true;
      }
      if (state.ratio < minRatio) {
        newState.ratio = minRatio;
        needsUpdate = true;
      }
      if (state.ratio > maxRatio) {
        newState.ratio = maxRatio;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        camera.setState(newState);
      }
    });
  }

  $: $appStore.graph && container && renderGraph();

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        panHeld = true;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        panHeld = false;
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    if ($appStore.graph) { renderGraph(); loadLayout(); }
    return () => {
      renderer?.kill();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  function persistInMemory() {
    if (!renderer) return;
    const g = (renderer as any).getGraph();
    const positions: Record<string, { x:number; y:number }> = {};
    g.forEachNode((id: string, attrs: any) => { positions[id] = { x: attrs.x, y: attrs.y }; });
    appStore.update(s => ({ ...s, graph: { ...s.graph, nodes: s.graph.nodes.map(n => ({ ...n, ...positions[n.id] })) ,}, layoutDirty: true }));
  }

  function enableDrag(graph: any, renderer: any) {
    let draggedNode: string | null = null;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    
    // Intercept node down event
    renderer.on('downNode', (e: any) => {
      if (panActive) return; // ignore node drag while panning
      draggedNode = e.node;
      isDragging = true;
      lastX = e.event.pageX;
      lastY = e.event.pageY;
      e.preventSigmaDefault();
    });
    
    // Global mouse move - track node drag without triggering store re-renders
    const handleMouseMove = (e: MouseEvent) => {
      if (panActive) return; // when panning, skip node movement
      if (!isDragging || !draggedNode) return;
      
      const rect = container.getBoundingClientRect();
      const viewX = e.clientX - rect.left;
      const viewY = e.clientY - rect.top;
      
      try {
        const graphPos = renderer.viewportToGraph({ x: viewX, y: viewY });
        graph.setNodeAttribute(draggedNode, 'x', graphPos.x);
        graph.setNodeAttribute(draggedNode, 'y', graphPos.y);
        // Do not persist to the store on every move to avoid full graph re-render flicker
      } catch (err) {
        console.error('Drag error:', err);
      }
      
      lastX = e.pageX;
      lastY = e.pageY;
      e.preventDefault();
    };
    
    // Global mouse up - end drag
    const handleMouseUp = () => {
      if (isDragging && draggedNode) {
        isDragging = false;
        draggedNode = null;
        // Persist once on drop to update saved positions/layout dirty flag
        persistInMemory();
      }
    };
    
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('mouseup', handleMouseUp, true);
  }

  async function onSave() { await saveLayout(); }
  async function onLoad() { await loadLayout(); }
  async function onReset() { await resetLayout(); }

  function closeDetail() {
    detailOpen = false;
    detailNodeId = null;
  }
</script>

<div class="relative h-full flex flex-col bg-gray-900 text-gray-100">
  <div class="p-2 flex gap-2 items-center border-b border-gray-700 bg-gray-800 text-xs">
    <button class="px-2 py-1 border border-amber-500 text-amber-300 rounded hover:bg-amber-500/20" on:click={onSave}>Save Layout</button>
    <button class="px-2 py-1 border border-gray-600 rounded hover:bg-gray-700" on:click={onLoad}>Reload Layout</button>
    <button class="px-2 py-1 border border-red-500 text-red-300 rounded hover:bg-red-500/20" on:click={onReset}>Reset Layout</button>
    <button class="px-2 py-1 border border-gray-600 rounded hover:bg-gray-700" on:click={() => renderer?.getCamera().setState({x: 0, y: 0, ratio: 1})}>Center View</button>
    <button
      class={`px-2 py-1 rounded border ${panActive ? 'border-amber-500 text-amber-300 bg-amber-500/10' : 'border-gray-600 text-gray-200 hover:bg-gray-700'}`}
      title="Pan mode (toggle or hold Space)"
      on:click={() => panMode = !panMode}
    >{panActive ? 'Pan: On' : 'Pan: Off'}</button>
    {#if $appStore.layoutDirty}<span class="text-amber-400">(modified)</span>{/if}
  </div>
  <div bind:this={container} class="w-full flex-1 bg-gray-900"></div>
  <GraphNodeDetail bind:open={detailOpen} noteId={detailNodeId} on:close={closeDetail} />
</div>
