import { Router } from 'express';
import { store } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });

    const [ws, notes, projects, bookmarks, tasks, connections] = await Promise.all([
      store.findById('Workspace', workspaceId),
      store.find('Note', { workspaceId }),
      store.find('Project', { workspaceId }),
      store.find('Bookmark', { workspaceId }),
      store.find('Task', { workspaceId }),
      store.find('Connection', { workspaceId }),
    ]);

    const nodes = [
      ...notes.map((n) => ({
        id: n._id,
        type: 'note',
        label: n.title,
        subtitle: (n.tags || []).slice(0, 2).map((t) => `#${t}`).join(' ') || 'Note',
        meta: n,
      })),
      ...projects.map((p) => ({
        id: p._id,
        type: 'project',
        label: p.name,
        subtitle: p.status,
        meta: p,
      })),
      ...bookmarks.map((b) => ({
        id: b._id,
        type: 'bookmark',
        label: b.title,
        subtitle: b.category || 'Bookmark',
        meta: b,
      })),
      ...tasks.map((t) => ({
        id: t._id,
        type: 'task',
        label: t.title,
        subtitle: `${t.status} · ${t.priority}`,
        meta: t,
      })),
      ...((ws?.members || []).map((m) => ({
        id: m.userId,
        type: 'person',
        label: m.name,
        subtitle: m.role || 'Member',
        meta: m,
      }))),
    ];

    const validNodeIds = new Set(nodes.map((n) => n.id));
    const edges = connections.filter((c) => validNodeIds.has(c.sourceId) && validNodeIds.has(c.targetId));

    res.json({ nodes, edges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/connections', async (req, res) => {
  try {
    const { workspaceId, sourceId, sourceType, targetId, targetType, label } = req.body;
    if (!workspaceId || !sourceId || !targetId || !sourceType || !targetType) {
      return res.status(400).json({ error: 'Missing required connection fields' });
    }
    if (sourceId === targetId) {
      return res.status(400).json({ error: 'Cannot connect a node to itself' });
    }

    const existing = await store.find('Connection', { workspaceId });
    const dup = existing.find(
      (c) =>
        (c.sourceId === sourceId && c.targetId === targetId && c.label === (label || 'related to')) ||
        (c.sourceId === targetId && c.targetId === sourceId && c.label === (label || 'related to'))
    );
    if (dup) return res.status(409).json({ error: 'Connection already exists' });

    const created = await store.create('Connection', {
      workspaceId,
      sourceId,
      sourceType,
      targetId,
      targetType,
      label: (label || 'related to').trim(),
      strength: 1,
    });

    const io = req.app.get('io');
    io?.to(`ws:${workspaceId}`).emit('graph:refresh');
    const act = await store.create('Activity', {
      workspaceId,
      actorName: req.user.name,
      action: 'connected',
      entityType: 'graph',
      entityTitle: `${sourceType} → ${targetType} (${created.label})`,
    });
    io?.to(`ws:${workspaceId}`).emit('activity:new', act);

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/connections/:id', async (req, res) => {
  try {
    const removed = await store.deleteById('Connection', req.params.id);
    if (!removed) return res.status(404).json({ error: 'Connection not found' });
    req.app.get('io')?.to(`ws:${removed.workspaceId}`).emit('graph:refresh');
    res.json({ deleted: true, _id: removed._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
