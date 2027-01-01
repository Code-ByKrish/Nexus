import React, { useState } from 'react';
import { Link2, X } from 'lucide-react';
import { useNexus, ENTITY_COLORS } from '../context/NexusContext.jsx';

export default function ConnectModal({ open, onClose, initialSource }) {
  const { graph, createConnection } = useNexus();
  const [sourceKey, setSourceKey] = useState(
    initialSource ? `${initialSource.type}:${initialSource.id}` : ''
  );
  const [targetKey, setTargetKey] = useState('');
  const [label, setLabel] = useState('related to');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const nodes = graph.nodes || [];
  const effectiveSource = initialSource
    ? `${initialSource.type}:${initialSource.id}`
    : sourceKey || (nodes[0] ? `${nodes[0].type}:${nodes[0].id}` : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!effectiveSource || !targetKey) return;
    const [sourceType, sourceId] = effectiveSource.split(':');
    const [targetType, targetId] = targetKey.split(':');
    setError('');
    setBusy(true);
    try {
      await createConnection({ sourceId, sourceType, targetId, targetType, label });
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
            <Link2 size={18} color="var(--accent-hover)" />
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>Create Knowledge Graph Connection</h3>
          </div>
          <button className="btn btn-sm" onClick={onClose}><X size={14} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Source Entity</label>
            <select
              className="select"
              value={effectiveSource}
              onChange={(e) => setSourceKey(e.target.value)}
              disabled={Boolean(initialSource)}
            >
              {nodes.map((n) => (
                <option key={`${n.type}:${n.id}`} value={`${n.type}:${n.id}`}>
                  [{n.type.toUpperCase()}] {n.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Relationship Label</label>
            <input
              className="input"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. inspires, authored by, depends on, belongs to"
              required
            />
          </div>

          <div>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 5 }}>Target Entity</label>
            <select
              className="select"
              value={targetKey}
              onChange={(e) => setTargetKey(e.target.value)}
              required
            >
              <option value="">Select target node...</option>
              {nodes
                .filter((n) => `${n.type}:${n.id}` !== effectiveSource)
                .map((n) => (
                  <option key={`${n.type}:${n.id}`} value={`${n.type}:${n.id}`}>
                    [{n.type.toUpperCase()}] {n.label}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['related to', 'inspires', 'belongs to', 'authored by', 'assigned to', 'references'].map((preset) => (
              <button
                type="button"
                key={preset}
                className="tag"
                style={{ cursor: 'pointer', border: label === preset ? `1px solid ${ENTITY_COLORS.project}` : '1px solid transparent' }}
                onClick={() => setLabel(preset)}
              >
                {preset}
              </button>
            ))}
          </div>

          {error && <div style={{ color: '#fda4af', fontSize: 12.5 }}>{error}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Link2 size={14} /> Connect Nodes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
