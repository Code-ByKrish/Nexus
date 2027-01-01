import React, { useState, useEffect, useRef } from 'react';
import { Link2, Trash2, ZoomIn, ZoomOut, RotateCcw, Sparkles, ArrowRight } from 'lucide-react';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

const NODE_TYPES = ['note', 'project', 'bookmark', 'person', 'task'];

export default function KnowledgeGraphPage({ onNavigate, onOpenConnect, initialFocusId }) {
  const { graph, deleteConnection } = useNexus();
  const svgRef = useRef(null);

  const [positions, setPositions] = useState({});
  const [selectedId, setSelectedId] = useState(initialFocusId || null);
  const [activeFilters, setActiveFilters] = useState(new Set(NODE_TYPES));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingNode, setDraggingNode] = useState(null);
  const [panning, setPanning] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0 });

  const nodes = (graph.nodes || []).filter((n) => activeFilters.has(n.type));
  const visibleIds = new Set(nodes.map((n) => n.id));
  const edges = (graph.edges || []).filter((e) => visibleIds.has(e.sourceId) && visibleIds.has(e.targetId));

  // Force-directed layout initialization & relaxation
  useEffect(() => {
    const allNodes = graph.nodes || [];
    const allEdges = graph.edges || [];
    if (allNodes.length === 0) return;

    const width = 920;
    const height = 560;
    const pos = {};

    allNodes.forEach((n, idx) => {
      if (positions[n.id]) {
        pos[n.id] = { ...positions[n.id] };
      } else {
        const angle = (idx / allNodes.length) * Math.PI * 2;
        const radius = 150 + (idx % 3) * 55;
        pos[n.id] = {
          x: width / 2 + Math.cos(angle) * radius,
          y: height / 2 + Math.sin(angle) * radius,
        };
      }
    });

    // Run 75 deterministic force iterations for clean spacing
    for (let iter = 0; iter < 75; iter++) {
      const forces = {};
      for (const n of allNodes) forces[n.id] = { fx: 0, fy: 0 };

      // Repulsion between all pairs
      for (let i = 0; i < allNodes.length; i++) {
        for (let j = i + 1; j < allNodes.length; j++) {
          const a = allNodes[i];
          const b = allNodes[j];
          const dx = pos[b.id].x - pos[a.id].x;
          const dy = pos[b.id].y - pos[a.id].y;
          const dist = Math.max(Math.hypot(dx, dy), 18);
          const repulse = 3800 / (dist * dist);
          const rx = (dx / dist) * repulse;
          const ry = (dy / dist) * repulse;
          forces[a.id].fx -= rx;
          forces[a.id].fy -= ry;
          forces[b.id].fx += rx;
          forces[b.id].fy += ry;
        }
      }

      // Spring attraction along edges
      for (const e of allEdges) {
        if (!pos[e.sourceId] || !pos[e.targetId]) continue;
        const dx = pos[e.targetId].x - pos[e.sourceId].x;
        const dy = pos[e.targetId].y - pos[e.sourceId].y;
        const dist = Math.max(Math.hypot(dx, dy), 1);
        const ideal = 145;
        const pull = (dist - ideal) * 0.045;
        const px = (dx / dist) * pull;
        const py = (dy / dist) * pull;
        forces[e.sourceId].fx += px;
        forces[e.sourceId].fy += py;
        forces[e.targetId].fx -= px;
        forces[e.targetId].fy -= py;
      }

      // Gentle gravity toward center
      for (const n of allNodes) {
        forces[n.id].fx += (width / 2 - pos[n.id].x) * 0.012;
        forces[n.id].fy += (height / 2 - pos[n.id].y) * 0.012;
        pos[n.id].x = Math.max(50, Math.min(width - 50, pos[n.id].x + forces[n.id].fx));
        pos[n.id].y = Math.max(50, Math.min(height - 50, pos[n.id].y + forces[n.id].fy));
      }
    }

    setPositions(pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph.nodes.length, graph.edges.length]);

  const toggleFilter = (type) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const handleSvgMouseDown = (e) => {
    if (e.target === svgRef.current) {
      setPanning(true);
      dragOrigin.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handleSvgMouseMove = (e) => {
    if (draggingNode) {
      const rect = svgRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;
      setPositions((prev) => ({ ...prev, [draggingNode]: { x, y } }));
    } else if (panning) {
      setPan({ x: e.clientX - dragOrigin.current.x, y: e.clientY - dragOrigin.current.y });
    }
  };

  const handleSvgMouseUp = () => {
    setDraggingNode(null);
    setPanning(false);
  };

  const selectedNode = (graph.nodes || []).find((n) => n.id === selectedId) || null;
  const connectedEdges = selectedNode
    ? (graph.edges || []).filter((e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id)
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 106px)' }}>
      <div className="page-header" style={{ marginBottom: 12 }}>
        <div>
          <h1 className="page-title">Visual Knowledge Graph</h1>
          <p className="page-subtitle">Drag nodes, filter entity types, and connect notes, projects, bookmarks, tasks, and people.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {NODE_TYPES.map((t) => {
            const active = activeFilters.has(t);
            const color = ENTITY_COLORS[t];
            return (
              <button
                key={t}
                className="btn btn-sm"
                onClick={() => toggleFilter(t)}
                style={{
                  textTransform: 'capitalize',
                  opacity: active ? 1 : 0.4,
                  borderColor: active ? `${color}66` : 'var(--border-subtle)',
                  background: active ? `${color}18` : 'var(--bg-elevated)',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 99, background: color }} />
                {t}s
              </button>
            );
          })}
          <button className="btn btn-primary btn-sm" onClick={() => onOpenConnect(selectedNode)}>
            <Link2 size={14} /> New Connection
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedNode ? '1fr 310px' : '1fr', gap: 14, flex: 1, minHeight: 0 }}>
        <div className="card" style={{ padding: 0, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 5, display: 'flex', gap: 6 }}>
            <button className="btn btn-sm" onClick={() => setZoom((z) => Math.min(2, z + 0.15))}><ZoomIn size={14} /></button>
            <button className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}><ZoomOut size={14} /></button>
            <button className="btn btn-sm" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}><RotateCcw size={14} /></button>
          </div>

          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            style={{ background: 'radial-gradient(circle at center, rgba(99,102,241,0.06), transparent 65%), var(--bg-base)', cursor: panning ? 'grabbing' : 'grab' }}
            onMouseDown={handleSvgMouseDown}
            onMouseMove={handleSvgMouseMove}
            onMouseUp={handleSvgMouseUp}
            onMouseLeave={handleSvgMouseUp}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {edges.map((e) => {
                const s = positions[e.sourceId];
                const t = positions[e.targetId];
                if (!s || !t) return null;
                const isHighlighted = selectedId && (e.sourceId === selectedId || e.targetId === selectedId);
                const mx = (s.x + t.x) / 2;
                const my = (s.y + t.y) / 2;
                return (
                  <g key={e._id}>
                    <line
                      x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                      stroke={isHighlighted ? '#818cf8' : 'rgba(148, 163, 184, 0.28)'}
                      strokeWidth={isHighlighted ? 2.2 : 1.3}
                    />
                    <rect
                      x={mx - 34} y={my - 9} width={68} height={18} rx={5}
                      fill="rgba(17, 20, 29, 0.9)"
                      stroke={isHighlighted ? 'rgba(129, 140, 248, 0.5)' : 'rgba(255,255,255,0.06)'}
                    />
                    <text x={mx} y={my + 3.5} textAnchor="middle" fill={isHighlighted ? '#e0e7ff' : '#94a3b8'} fontSize="9.5">
                      {e.label.length > 12 ? `${e.label.slice(0, 11)}…` : e.label}
                    </text>
                  </g>
                );
              })}

              {nodes.map((n) => {
                const p = positions[n.id];
                if (!p) return null;
                const color = ENTITY_COLORS[n.type] || '#6366f1';
                const isSelected = selectedId === n.id;
                return (
                  <g
                    key={n.id}
                    transform={`translate(${p.x}, ${p.y})`}
                    style={{ cursor: 'pointer' }}
                    onMouseDown={(ev) => {
                      ev.stopPropagation();
                      setSelectedId(n.id);
                      setDraggingNode(n.id);
                    }}
                  >
                    <circle r={isSelected ? 24 : 18} fill={color} opacity={isSelected ? 0.26 : 0.14} />
                    <circle
                      r={isSelected ? 14 : 11}
                      fill={color}
                      stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.35)'}
                      strokeWidth={isSelected ? 2.5 : 1.2}
                    />
                    <text y={25} textAnchor="middle" fill="#f3f4f6" fontSize="11" fontWeight={isSelected ? '700' : '500'}>
                      {n.label.length > 22 ? `${n.label.slice(0, 21)}…` : n.label}
                    </text>
                    <text y={37} textAnchor="middle" fill="#6b7280" fontSize="9" style={{ textTransform: 'uppercase' }}>
                      {n.type}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {selectedNode && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="tag" style={{ color: ENTITY_COLORS[selectedNode.type], textTransform: 'uppercase' }}>
                {selectedNode.type}
              </span>
              <button className="btn btn-sm" onClick={() => setSelectedId(null)}>Close</button>
            </div>

            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>{selectedNode.label}</h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>{selectedNode.subtitle}</p>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => onOpenConnect(selectedNode)}>
                <Link2 size={13} /> Connect
              </button>
              {selectedNode.type !== 'person' && (
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (selectedNode.type === 'note') onNavigate('notes', selectedNode.id);
                    else if (selectedNode.type === 'bookmark') onNavigate('bookmarks', selectedNode.id);
                    else onNavigate('tasks', selectedNode.id);
                  }}
                >
                  Open <ArrowRight size={13} />
                </button>
              )}
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Connections ({connectedEdges.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {connectedEdges.map((e) => {
                  const otherId = e.sourceId === selectedNode.id ? e.targetId : e.sourceId;
                  const otherNode = (graph.nodes || []).find((x) => x.id === otherId);
                  if (!otherNode) return null;
                  return (
                    <div
                      key={e._id}
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 9,
                        padding: '8px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0, cursor: 'pointer' }} onClick={() => setSelectedId(otherNode.id)}>
                        <div style={{ fontSize: 11, color: 'var(--accent-hover)' }}>{e.label}</div>
                        <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {otherNode.label}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{otherNode.type}</div>
                      </div>
                      <button className="btn btn-sm btn-danger" style={{ padding: 5 }} onClick={() => deleteConnection(e._id)} title="Remove connection">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })}
                {connectedEdges.length === 0 && (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={13} /> No connections yet. Click Connect to link this node.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
