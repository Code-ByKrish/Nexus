import React, { useState } from 'react';
import { Layers, UserPlus, X } from 'lucide-react';
import { useNexus } from '../context/NexusContext.jsx';

export default function WorkspaceModal({ open, mode, onClose }) {
  const { createWorkspace, addMember, activeWorkspace } = useNexus();
  const [name, setName] = useState('');
  const [type, setType] = useState('team');
  const [description, setDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('Collaborator');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'create') {
        await createWorkspace({ name, type, description });
      } else {
        await addMember({ name, email: memberEmail, role: memberRole });
      }
      setName('');
      setDescription('');
      setMemberEmail('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {mode === 'create' ? <Layers size={18} color="var(--accent-hover)" /> : <UserPlus size={18} color="#10b981" />}
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>
              {mode === 'create' ? 'New Personal or Team Workspace' : `Add Member to ${activeWorkspace?.name}`}
            </h3>
          </div>
          <button className="btn btn-sm" onClick={onClose}><X size={14} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'create' ? (
            <>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Workspace Name</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product Launch 2027" required />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Type</label>
                <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="personal">Personal Workspace</option>
                  <option value="team">Team Workspace</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Description</label>
                <textarea className="textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What lives in this workspace?" />
              </div>
            </>
          ) : (
            <>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Person Name</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Elena Vance" required />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Email</label>
                <input className="input" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="elena@company.com" required />
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Role</label>
                <input className="input" value={memberRole} onChange={(e) => setMemberRole(e.target.value)} placeholder="e.g. Research Lead" />
              </div>
            </>
          )}

          {error && <div style={{ color: '#fda4af', fontSize: 12.5 }}>{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {mode === 'create' ? 'Create Workspace' : 'Add to Workspace & Graph'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
