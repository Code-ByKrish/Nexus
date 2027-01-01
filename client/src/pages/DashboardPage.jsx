import React, { useState } from 'react';
import {
  SlidersHorizontal, Plus, ArrowUp, ArrowDown, Maximize2, Minimize2,
  FileText, CheckSquare, Bookmark, Network, Activity, ExternalLink, Sparkles, Check
} from 'lucide-react';
import { api } from '../utils/api.js';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

export default function DashboardPage({ onNavigate, onOpenConnect }) {
  const {
    activeWorkspace, activeWorkspaceId, notes, projects, bookmarks, tasks,
    graph, activity, dashboardWidgets, saveDashboardWidgets
  } = useNexus();

  const [customising, setCustomising] = useState(false);
  const [quickType, setQuickType] = useState('note');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickUrl, setQuickUrl] = useState('');
  const [savingQuick, setSavingQuick] = useState(false);

  const sortedWidgets = [...dashboardWidgets].sort((a, b) => a.order - b.order);

  const toggleWidget = (id) => {
    const updated = sortedWidgets.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w));
    saveDashboardWidgets(updated);
  };

  const toggleSpan = (id) => {
    const updated = sortedWidgets.map((w) => (w.id === id ? { ...w, span: w.span === '2' ? '1' : '2' } : w));
    saveDashboardWidgets(updated);
  };

  const moveWidget = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= sortedWidgets.length) return;
    const copy = [...sortedWidgets];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    saveDashboardWidgets(copy.map((w, idx) => ({ ...w, order: idx })));
  };

  const handleQuickCapture = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim() || !activeWorkspaceId) return;
    setSavingQuick(true);
    try {
      if (quickType === 'note') {
        await api('/notes', {
          method: 'POST',
          body: JSON.stringify({ workspaceId: activeWorkspaceId, title: quickTitle.trim(), content: '', tags: ['quick'] }),
        });
      } else if (quickType === 'task') {
        await api('/tasks', {
          method: 'POST',
          body: JSON.stringify({ workspaceId: activeWorkspaceId, title: quickTitle.trim(), status: 'todo', priority: 'medium' }),
        });
      } else if (quickType === 'bookmark') {
        await api('/bookmarks', {
          method: 'POST',
          body: JSON.stringify({
            workspaceId: activeWorkspaceId,
            title: quickTitle.trim(),
            url: quickUrl.trim() || 'https://example.com',
            category: 'Quick Save',
          }),
        });
      }
      setQuickTitle('');
      setQuickUrl('');
    } finally {
      setSavingQuick(false);
    }
  };

  const renderWidgetBody = (id) => {
    switch (id) {
      case 'stats': {
        const cards = [
          { label: 'Notes', value: notes.length, color: ENTITY_COLORS.note, tab: 'notes', icon: FileText },
          { label: 'Tasks', value: tasks.length, color: ENTITY_COLORS.task, tab: 'tasks', icon: CheckSquare },
          { label: 'Bookmarks', value: bookmarks.length, color: ENTITY_COLORS.bookmark, tab: 'bookmarks', icon: Bookmark },
          { label: 'Graph Links', value: (graph.edges || []).length, color: ENTITY_COLORS.project, tab: 'graph', icon: Network },
        ];
        return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.label}
                  onClick={() => onNavigate(c.tab)}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 11,
                    padding: '14px 16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.label}</div>
                    <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{c.value}</div>
                  </div>
                  <div style={{ width: 36, height: 36, borderRadius: 9, background: `${c.color}20`, color: c.color, display: 'grid', placeItems: 'center' }}>
                    <Icon size={18} />
                  </div>
                </button>
              );
            })}
          </div>
        );
      }

      case 'graph-preview': {
        const nodes = (graph.nodes || []).slice(0, 14);
        const nodePos = new Map();
        const w = 680;
        const h = 210;
        nodes.forEach((n, idx) => {
          const angle = (idx / Math.max(nodes.length, 1)) * Math.PI * 2;
          const rx = 230;
          const ry = 72;
          nodePos.set(n.id, {
            x: w / 2 + Math.cos(angle) * rx * (idx % 2 === 0 ? 1 : 0.62),
            y: h / 2 + Math.sin(angle) * ry * (idx % 2 === 0 ? 1 : 0.7),
          });
        });
        const edges = (graph.edges || []).filter((e) => nodePos.has(e.sourceId) && nodePos.has(e.targetId));

        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {graph.nodes.length} nodes · {graph.edges.length} semantic connections across notes, projects, bookmarks & people
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => onOpenConnect(null)}>+ Link Nodes</button>
                <button className="btn btn-sm btn-primary" onClick={() => onNavigate('graph')}>Open Full Graph</button>
              </div>
            </div>
            <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 210, background: 'var(--bg-base)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              {edges.map((e) => {
                const s = nodePos.get(e.sourceId);
                const t = nodePos.get(e.targetId);
                return (
                  <line
                    key={e._id}
                    x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                    stroke="rgba(148, 163, 184, 0.28)"
                    strokeWidth="1.4"
                  />
                );
              })}
              {nodes.map((n) => {
                const pos = nodePos.get(n.id);
                const color = ENTITY_COLORS[n.type] || '#6366f1';
                return (
                  <g key={n.id} style={{ cursor: 'pointer' }} onClick={() => onNavigate('graph', n.id)}>
                    <circle cx={pos.x} cy={pos.y} r={9} fill={color} opacity={0.9} />
                    <circle cx={pos.x} cy={pos.y} r={14} fill={color} opacity={0.14} />
                    <text x={pos.x} y={pos.y + 20} textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="500">
                      {n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      }

      case 'quick-capture':
        return (
          <form onSubmit={handleQuickCapture} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {['note', 'task', 'bookmark'].map((t) => (
                <button
                  type="button"
                  key={t}
                  className="btn btn-sm"
                  style={{
                    textTransform: 'capitalize',
                    background: quickType === t ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    borderColor: quickType === t ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                  onClick={() => setQuickType(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              className="input"
              placeholder={`Quick ${quickType} title...`}
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              required
            />
            {quickType === 'bookmark' && (
              <input
                className="input"
                placeholder="https://..."
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
              />
            )}
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingQuick} style={{ alignSelf: 'flex-start' }}>
              <Plus size={14} /> Add {quickType}
            </button>
          </form>
        );

      case 'recent-notes':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notes.slice(0, 4).map((n) => (
              <button
                key={n._id}
                onClick={() => onNavigate('notes', n._id)}
                className="nav-item"
                style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                <FileText size={15} color={ENTITY_COLORS.note} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Edited by {n.lastEditedBy || n.authorName}</div>
                </div>
              </button>
            ))}
            {notes.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No notes yet.</p>}
          </div>
        );

      case 'active-tasks':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.filter((t) => t.status !== 'done').slice(0, 4).map((t) => (
              <div
                key={t._id}
                onClick={() => onNavigate('tasks')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.assigneeName || 'Unassigned'}</div>
                </div>
                <span className="tag" style={{ color: ENTITY_COLORS.task }}>{t.priority}</span>
              </div>
            ))}
            {tasks.filter((t) => t.status !== 'done').length === 0 && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>All tasks completed!</p>
            )}
          </div>
        );

      case 'pinned-bookmarks':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {bookmarks.slice(0, 4).map((b) => (
              <a
                key={b._id}
                href={b.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  textDecoration: 'none',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.category}</div>
                </div>
                <ExternalLink size={14} color={ENTITY_COLORS.bookmark} />
              </a>
            ))}
          </div>
        );

      case 'activity-feed':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activity.slice(0, 6).map((a) => (
              <div key={a._id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <Activity size={14} color="var(--accent-hover)" />
                <span>
                  <strong>{a.actorName}</strong> {a.action} <span style={{ color: 'var(--text-secondary)' }}>{a.entityType}</span>{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{a.entityTitle}</strong>
                </span>
              </div>
            ))}
            {activity.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No recent activity.</p>}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{activeWorkspace?.name || 'Workspace'} Dashboard</h1>
          <p className="page-subtitle">
            {activeWorkspace?.description || 'Your interconnected digital workspace'} · {projects.length} active projects
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setCustomising((v) => !v)}>
            {customising ? <Check size={15} /> : <SlidersHorizontal size={15} />}
            {customising ? 'Done Customising' : 'Customise Dashboard'}
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('graph')}>
            <Sparkles size={15} /> Explore Graph
          </button>
        </div>
      </div>

      {customising && (
        <div className="card" style={{ marginBottom: 18, borderColor: 'var(--accent)' }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 10 }}>
            Dashboard Layout — Toggle visibility, width, or reorder widgets
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sortedWidgets.map((w, idx) => (
              <div
                key={w.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--bg-elevated)',
                  padding: '8px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={w.enabled} onChange={() => toggleWidget(w.id)} />
                  <span>{w.title}</span>
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-sm" onClick={() => toggleSpan(w.id)} title="Toggle 1x / 2x width">
                    {w.span === '2' ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                    {w.span === '2' ? 'Full' : 'Half'}
                  </button>
                  <button className="btn btn-sm" onClick={() => moveWidget(idx, -1)} disabled={idx === 0}><ArrowUp size={13} /></button>
                  <button className="btn btn-sm" onClick={() => moveWidget(idx, 1)} disabled={idx === sortedWidgets.length - 1}><ArrowDown size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="dash-grid">
        {sortedWidgets.filter((w) => w.enabled).map((w) => (
          <div key={w.id} className={`card ${w.span === '2' ? 'dash-span-2' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{w.title}</h3>
            </div>
            {renderWidgetBody(w.id)}
          </div>
        ))}
      </div>
    </div>
  );
}
