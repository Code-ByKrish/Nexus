import React, { useState, useEffect } from 'react';
import { Search, X, FileText, FolderKanban, Bookmark, CheckSquare, User, ArrowUpRight } from 'lucide-react';
import { api } from '../utils/api.js';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

const TYPE_ICONS = {
  note: FileText,
  project: FolderKanban,
  bookmark: Bookmark,
  task: CheckSquare,
  person: User,
};

export default function GlobalSearchModal({ open, onClose, onNavigate }) {
  const { activeWorkspaceId } = useNexus();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !activeWorkspaceId) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api(`/search?workspaceId=${activeWorkspaceId}&q=${encodeURIComponent(query)}`);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => clearTimeout(timer);
  }, [query, open, activeWorkspaceId]);

  if (!open) return null;

  const handleSelect = (item) => {
    if (item.type === 'note') onNavigate('notes', item.id);
    else if (item.type === 'bookmark') onNavigate('bookmarks', item.id);
    else if (item.type === 'task' || item.type === 'project') onNavigate('tasks', item.id);
    else onNavigate('graph', item.id);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 620, padding: 0, overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <Search size={18} color="var(--text-secondary)" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tasks, bookmarks, projects, and people..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: 15,
            }}
          />
          <button className="btn btn-sm" onClick={onClose} style={{ padding: 5 }}>
            <X size={14} />
          </button>
        </div>

        <div style={{ maxHeight: 380, overflowY: 'auto', padding: 10 }}>
          {loading && <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Searching workspace...</div>}
          {!loading && results.length === 0 && (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No matching items found in this workspace.
            </div>
          )}
          {!loading && results.map((r) => {
            const Icon = TYPE_ICONS[r.type] || FileText;
            const color = ENTITY_COLORS[r.type] || '#6366f1';
            return (
              <button
                key={`${r.type}-${r.id}`}
                onClick={() => handleSelect(r)}
                className="nav-item"
                style={{ padding: '10px 12px', marginBottom: 4 }}
              >
                <span style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: `${color}22`,
                  color,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}>
                  <Icon size={15} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.title}
                  </div>
                  {r.subtitle && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.subtitle}
                    </div>
                  )}
                </div>
                <span className="tag" style={{ textTransform: 'capitalize', color }}>{r.type}</span>
                <ArrowUpRight size={14} color="var(--text-muted)" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
