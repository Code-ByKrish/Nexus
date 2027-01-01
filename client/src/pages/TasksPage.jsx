import React, { useState } from 'react';
import { Plus, Trash2, Link2, FolderKanban, ArrowRight, CheckSquare } from 'lucide-react';
import { api } from '../utils/api.js';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: '#94a3b8' },
  { id: 'in-progress', label: 'In Progress', color: '#06b6d4' },
  { id: 'review', label: 'In Review', color: '#f59e0b' },
  { id: 'done', label: 'Done', color: '#10b981' },
];

export default function TasksPage({ onOpenConnect }) {
  const { activeWorkspaceId, activeWorkspace, tasks, projects } = useNexus();
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showProjForm, setShowProjForm] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');

  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await api('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        workspaceId: activeWorkspaceId,
        title: taskTitle.trim(),
        status: 'todo',
        priority: taskPriority,
        assigneeName: taskAssignee,
        projectId: taskProjectId,
      }),
    });
    setTaskTitle('');
    setShowTaskForm(false);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projName.trim()) return;
    await api('/projects', {
      method: 'POST',
      body: JSON.stringify({
        workspaceId: activeWorkspaceId,
        name: projName.trim(),
        description: projDesc.trim(),
        status: 'active',
        color: '#8b5cf6',
      }),
    });
    setProjName('');
    setProjDesc('');
    setShowProjForm(false);
  };

  const moveTask = async (task, nextStatus) => {
    await api(`/tasks/${task._id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
  };

  const deleteTask = async (id) => {
    await api(`/tasks/${id}`, { method: 'DELETE' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks & Projects</h1>
          <p className="page-subtitle">Real-time Kanban board and project hubs linked to your knowledge graph.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setShowProjForm((v) => !v)}>
            <FolderKanban size={15} /> New Project
          </button>
          <button className="btn btn-primary" onClick={() => setShowTaskForm((v) => !v)}>
            <Plus size={15} /> New Task
          </button>
        </div>
      </div>

      {showProjForm && (
        <form onSubmit={handleCreateProject} className="card" style={{ marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Project name" value={projName} onChange={(e) => setProjName(e.target.value)} required />
          <input className="input" style={{ flex: 2, minWidth: 240 }} placeholder="Project description" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} />
          <button type="submit" className="btn btn-primary">Create Project</button>
        </form>
      )}

      {showTaskForm && (
        <form onSubmit={handleCreateTask} className="card" style={{ marginBottom: 16, display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 10 }}>
          <input className="input" placeholder="Task title..." value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
          <select className="select" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
            <option value="urgent">Urgent</option>
          </select>
          <select className="select" value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)}>
            <option value="">Unassigned</option>
            {(activeWorkspace?.members || []).map((m) => (
              <option key={m.userId} value={m.name}>{m.name}</option>
            ))}
          </select>
          <select className="select" value={taskProjectId} onChange={(e) => setTaskProjectId(e.target.value)}>
            <option value="">No Project</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <div style={{ gridColumn: 'span 4', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn" onClick={() => setShowTaskForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Task</button>
          </div>
        </form>
      )}

      {/* Projects Strip */}
      {projects.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12, marginBottom: 20 }}>
          {projects.map((p) => (
            <div key={p._id} className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: ENTITY_COLORS.project }} />
                  <span style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {p.description || p.status}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => onOpenConnect({ id: p._id, type: 'project', label: p.name })} title="Connect in Graph">
                <Link2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Kanban Board */}
      <div className="kanban-grid">
        {COLUMNS.map((col, colIdx) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const nextCol = COLUMNS[colIdx + 1];
          return (
            <div key={col.id} className="kanban-col">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: col.color }} />
                  {col.label}
                </div>
                <span className="tag">{colTasks.length}</span>
              </div>

              {colTasks.map((t) => (
                <div key={t._id} className="card" style={{ padding: 12, background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>{t.title}</div>
                    <CheckSquare size={14} color={ENTITY_COLORS.task} style={{ flexShrink: 0, marginTop: 2 }} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    <span>{t.assigneeName || 'Unassigned'}</span>
                    <span className="tag" style={{ textTransform: 'capitalize' }}>{t.priority}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-sm" style={{ padding: '4px 7px' }} onClick={() => onOpenConnect({ id: t._id, type: 'task', label: t.title })} title="Connect in Graph">
                        <Link2 size={12} />
                      </button>
                      <button className="btn btn-sm btn-danger" style={{ padding: '4px 7px' }} onClick={() => deleteTask(t._id)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                    {nextCol && (
                      <button className="btn btn-sm" onClick={() => moveTask(t, nextCol.id)}>
                        {nextCol.label} <ArrowRight size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
