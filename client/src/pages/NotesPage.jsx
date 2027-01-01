import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Link2, Pin, Users, Save, FileText } from 'lucide-react';
import { api } from '../utils/api.js';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

export default function NotesPage({ onOpenConnect, initialItemId }) {
  const { user, activeWorkspaceId, notes, onlineUsers, socketRef } = useNexus();
  const [selectedId, setSelectedId] = useState(initialItemId || null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [liveEditor, setLiveEditor] = useState('');
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef(null);

  const selectedNote = notes.find((n) => n._id === selectedId) || notes[0] || null;

  useEffect(() => {
    if (initialItemId && notes.some((n) => n._id === initialItemId)) {
      setSelectedId(initialItemId);
    }
  }, [initialItemId, notes]);

  useEffect(() => {
    if (!selectedNote) {
      setTitle('');
      setContent('');
      setTagsText('');
      return;
    }
    setSelectedId(selectedNote._id);
    setTitle(selectedNote.title || '');
    setContent(selectedNote.content || '');
    setTagsText((selectedNote.tags || []).join(', '));
    socketRef.current?.emit('note:focus', { workspaceId: activeWorkspaceId, noteId: selectedNote._id });
  }, [selectedNote?._id]);

  // Listen for live collaborative edits from other users
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const handler = ({ noteId, title: nextTitle, content: nextContent, editorName }) => {
      if (selectedNote && noteId === selectedNote._id) {
        if (nextTitle !== undefined) setTitle(nextTitle);
        if (nextContent !== undefined) setContent(nextContent);
        setLiveEditor(`${editorName} is editing live...`);
        setTimeout(() => setLiveEditor(''), 2200);
      }
    };
    socket.on('note:live-sync', handler);
    return () => socket.off('note:live-sync', handler);
  }, [socketRef, selectedNote?._id]);

  const handleCreateNote = async () => {
    const created = await api('/notes', {
      method: 'POST',
      body: JSON.stringify({
        workspaceId: activeWorkspaceId,
        title: 'Untitled Collaborative Note',
        content: '# New Document\n\nStart writing with your team...',
        tags: ['draft'],
      }),
    });
    setSelectedId(created._id);
  };

  const persistNote = async (nextTitle, nextContent, nextTagsText) => {
    if (!selectedNote) return;
    setSaving(true);
    try {
      const tags = nextTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await api(`/notes/${selectedNote._id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: nextTitle, content: nextContent, tags }),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditChange = (nextTitle, nextContent, nextTagsText) => {
    setTitle(nextTitle);
    setContent(nextContent);
    setTagsText(nextTagsText);

    if (selectedNote) {
      socketRef.current?.emit('note:live-edit', {
        workspaceId: activeWorkspaceId,
        noteId: selectedNote._id,
        title: nextTitle,
        content: nextContent,
        editorName: user?.name || 'Collaborator',
      });
    }

    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      persistNote(nextTitle, nextContent, nextTagsText);
    }, 600);
  };

  const handleDelete = async (id) => {
    await api(`/notes/${id}`, { method: 'DELETE' });
    if (selectedId === id) setSelectedId(null);
  };

  const togglePin = async () => {
    if (!selectedNote) return;
    await api(`/notes/${selectedNote._id}`, {
      method: 'PUT',
      body: JSON.stringify({ pinned: !selectedNote.pinned }),
    });
  };

  const viewersHere = onlineUsers.filter((u) => u.activeNoteId === selectedNote?._id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 106px)' }}>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title">Collaborative Notes & Docs</h1>
          <p className="page-subtitle">Real-time synced documents connected to your knowledge graph.</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreateNote}>
          <Plus size={15} /> New Note
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '270px 1fr', gap: 16, flex: 1, minHeight: 0 }}>
        <div className="card" style={{ padding: 10, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {notes.map((n) => {
            const active = selectedNote?._id === n._id;
            return (
              <button
                key={n._id}
                onClick={() => setSelectedId(n._id)}
                className={`nav-item ${active ? 'active' : ''}`}
                style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, padding: '10px 12px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                  <FileText size={14} color={ENTITY_COLORS.note} />
                  <span style={{ fontWeight: 600, fontSize: 13, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {n.title}
                  </span>
                  {n.pinned && <Pin size={12} color={ENTITY_COLORS.note} />}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {(n.tags || []).slice(0, 3).map((t) => `#${t}`).join(' ') || 'No tags'}
                </div>
              </button>
            );
          })}
          {notes.length === 0 && (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              Create your first note to begin.
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          {selectedNote ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {saving ? 'Saving...' : liveEditor || `Last edited by ${selectedNote.lastEditedBy || selectedNote.authorName}`}
                  </span>
                  {viewersHere.length > 0 && (
                    <span className="tag" style={{ color: '#10b981' }}>
                      <Users size={12} /> {viewersHere.length} viewing
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-sm" onClick={togglePin}>
                    <Pin size={13} color={selectedNote.pinned ? ENTITY_COLORS.note : 'currentColor'} />
                    {selectedNote.pinned ? 'Pinned' : 'Pin'}
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => onOpenConnect({ id: selectedNote._id, type: 'note', label: title })}
                  >
                    <Link2 size={13} /> Connect in Graph
                  </button>
                  <button className="btn btn-sm" onClick={() => persistNote(title, content, tagsText)}>
                    <Save size={13} /> Save
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(selectedNote._id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <input
                value={title}
                onChange={(e) => handleEditChange(e.target.value, content, tagsText)}
                placeholder="Note title..."
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 22,
                  fontWeight: 700,
                }}
              />

              <input
                className="input"
                style={{ padding: '6px 10px', fontSize: 12.5 }}
                value={tagsText}
                onChange={(e) => handleEditChange(title, content, e.target.value)}
                placeholder="Tags (comma separated, e.g. architecture, specs, research)"
              />

              <textarea
                className="textarea"
                style={{
                  flex: 1,
                  resize: 'none',
                  lineHeight: 1.65,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13.5,
                  padding: 14,
                }}
                value={content}
                onChange={(e) => handleEditChange(title, e.target.value, tagsText)}
                placeholder="Write markdown notes here... Changes sync in real time."
              />
            </>
          ) : (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              Select or create a note to start collaborating.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
