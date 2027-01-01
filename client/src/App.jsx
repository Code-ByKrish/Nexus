import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Network, FileText, Bookmark, CheckSquare,
  Search, Plus, UserPlus, LogOut, Sparkles
} from 'lucide-react';
import { useNexus } from './context/NexusContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import KnowledgeGraphPage from './pages/KnowledgeGraphPage.jsx';
import NotesPage from './pages/NotesPage.jsx';
import BookmarksPage from './pages/BookmarksPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import GlobalSearchModal from './components/GlobalSearchModal.jsx';
import ConnectModal from './components/ConnectModal.jsx';
import WorkspaceModal from './components/WorkspaceModal.jsx';

export default function App() {
  const {
    user, authLoading, workspaces, activeWorkspace, activeWorkspaceId,
    setActiveWorkspaceId, notes, bookmarks, tasks, graph, onlineUsers, logout
  } = useNexus();

  const [tab, setTab] = useState('dashboard');
  const [focusId, setFocusId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [connectModal, setConnectModal] = useState({ open: false, source: null });
  const [wsModal, setWsModal] = useState({ open: false, mode: 'create' });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (authLoading) {
    return (
      <div style={{ height: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Initializing NEXUS Workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const handleNavigate = (nextTab, itemId = null) => {
    setTab(nextTab);
    setFocusId(itemId);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'graph', label: 'Knowledge Graph', icon: Network, badge: graph.edges?.length || 0 },
    { id: 'notes', label: 'Notes & Docs', icon: FileText, badge: notes.length },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, badge: bookmarks.length },
    { id: 'tasks', label: 'Tasks & Projects', icon: CheckSquare, badge: tasks.length },
  ];

  return (
    <div className="nexus-app">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-logo">
            <div className="brand-orb">
              <Sparkles size={15} color="#fff" />
            </div>
            <span>NEXUS</span>
          </div>
          <span className="tag" style={{ fontSize: 10 }}>LIVE</span>
        </div>

        <div className="ws-switcher">
          <select
            className="ws-select"
            value={activeWorkspaceId || ''}
            onChange={(e) => setActiveWorkspaceId(e.target.value)}
          >
            {workspaces.map((ws) => (
              <option key={ws._id} value={ws._id}>
                {ws.name} ({ws.type})
              </option>
            ))}
          </select>
          <div className="ws-meta">
            <span>{activeWorkspace?.members?.length || 1} member(s)</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-sm"
                style={{ padding: '2px 7px', fontSize: 11 }}
                onClick={() => setWsModal({ open: true, mode: 'member' })}
                title="Add team member"
              >
                <UserPlus size={11} />
              </button>
              <button
                className="btn btn-sm"
                style={{ padding: '2px 7px', fontSize: 11 }}
                onClick={() => setWsModal({ open: true, mode: 'create' })}
                title="New workspace"
              >
                <Plus size={11} />
              </button>
            </div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
                {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <div className="avatar-pill" style={{ background: user.avatarColor || '#6366f1' }}>
              {user.name.slice(0, 2).toUpperCase()}
              <span className="online-dot" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.role}</div>
            </div>
          </div>
          <button className="btn btn-sm" onClick={logout} title="Sign out">
            <LogOut size={13} />
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <button className="search-trigger" onClick={() => setSearchOpen(true)}>
            <Search size={15} />
            <span>Search everything in {activeWorkspace?.name || 'NEXUS'}...</span>
            <span className="kbd-hint">Ctrl+K</span>
          </button>

          <div className="presence-strip">
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {onlineUsers.length} online
            </span>
            <div style={{ display: 'flex' }}>
              {onlineUsers.map((u) => (
                <div
                  key={u.userId}
                  className="avatar-pill"
                  style={{ background: u.avatarColor || '#6366f1', marginLeft: -6 }}
                  title={`${u.name} (online)`}
                >
                  {u.name.slice(0, 2).toUpperCase()}
                  <span className="online-dot" />
                </div>
              ))}
            </div>
          </div>
        </header>

        <main className="content-scroll">
          {tab === 'dashboard' && (
            <DashboardPage
              onNavigate={handleNavigate}
              onOpenConnect={(source) => setConnectModal({ open: true, source })}
            />
          )}
          {tab === 'graph' && (
            <KnowledgeGraphPage
              onNavigate={handleNavigate}
              onOpenConnect={(source) => setConnectModal({ open: true, source })}
              initialFocusId={focusId}
            />
          )}
          {tab === 'notes' && (
            <NotesPage
              onOpenConnect={(source) => setConnectModal({ open: true, source })}
              initialItemId={focusId}
            />
          )}
          {tab === 'bookmarks' && (
            <BookmarksPage
              onOpenConnect={(source) => setConnectModal({ open: true, source })}
            />
          )}
          {tab === 'tasks' && (
            <TasksPage
              onOpenConnect={(source) => setConnectModal({ open: true, source })}
            />
          )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />

      <ConnectModal
        open={connectModal.open}
        initialSource={connectModal.source}
        onClose={() => setConnectModal({ open: false, source: null })}
      />

      <WorkspaceModal
        open={wsModal.open}
        mode={wsModal.mode}
        onClose={() => setWsModal({ open: false, mode: 'create' })}
      />
    </div>
  );
}
