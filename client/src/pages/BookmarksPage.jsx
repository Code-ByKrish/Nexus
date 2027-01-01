import React, { useState } from 'react';
import { Bookmark, Plus, ExternalLink, Trash2, Link2, Pin, Search } from 'lucide-react';
import { api } from '../utils/api.js';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

export default function BookmarksPage({ onOpenConnect }) {
  const { activeWorkspaceId, bookmarks } = useNexus();
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Engineering');

  const categories = ['All', ...Array.from(new Set(bookmarks.map((b) => b.category || 'General')))];

  const filtered = bookmarks.filter((b) => {
    const matchesCat = categoryFilter === 'All' || (b.category || 'General') === categoryFilter;
    const q = filter.trim().toLowerCase();
    const matchesQ = !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q) || (b.description || '').toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    await api('/bookmarks', {
      method: 'POST',
      body: JSON.stringify({
        workspaceId: activeWorkspaceId,
        title: title.trim(),
        url: url.startsWith('http') ? url.trim() : `https://${url.trim()}`,
        description: description.trim(),
        category: category.trim() || 'General',
        pinned: false,
      }),
    });
    setTitle('');
    setUrl('');
    setDescription('');
    setShowForm(false);
  };

  const togglePin = async (bm) => {
    await api(`/bookmarks/${bm._id}`, {
      method: 'PUT',
      body: JSON.stringify({ pinned: !bm.pinned }),
    });
  };

  const handleDelete = async (id) => {
    await api(`/bookmarks/${id}`, { method: 'DELETE' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bookmarks & Resource Vault</h1>
          <p className="page-subtitle">Organise web resources and link them directly to notes, projects, and people.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> Save Bookmark
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card" style={{ marginBottom: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <input className="input" placeholder="Resource title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <input className="input" placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} required />
          <input className="input" placeholder="Category (e.g. Engineering, Design, Research)" value={category} onChange={(e) => setCategory(e.target.value)} />
          <input className="input" placeholder="Short description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Resource</button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {categories.map((c) => (
            <button
              key={c}
              className="btn btn-sm"
              style={{
                background: categoryFilter === c ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                borderColor: categoryFilter === c ? 'var(--accent)' : 'var(--border-subtle)',
              }}
              onClick={() => setCategoryFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div style={{ position: 'relative', minWidth: 240 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7 }}
            placeholder="Filter bookmarks..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
        {filtered.map((bm) => (
          <div key={bm._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span style={{ width: 28, height: 28, borderRadius: 7, background: `${ENTITY_COLORS.bookmark}22`, color: ENTITY_COLORS.bookmark, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Bookmark size={14} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{bm.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{bm.category || 'General'}</div>
                </div>
              </div>
              <button className="btn btn-sm" style={{ padding: 5 }} onClick={() => togglePin(bm)} title="Pin">
                <Pin size={13} color={bm.pinned ? ENTITY_COLORS.bookmark : 'currentColor'} />
              </button>
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', flex: 1 }}>
              {bm.description || bm.url}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
              <a href={bm.url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ textDecoration: 'none' }}>
                <ExternalLink size={12} /> Visit
              </a>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-sm" onClick={() => onOpenConnect({ id: bm._id, type: 'bookmark', label: bm.title })}>
                  <Link2 size={12} /> Link
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(bm._id)}>
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
