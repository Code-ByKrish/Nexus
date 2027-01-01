import { Router } from 'express';
import { store } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

async function logActivity(req, workspaceId, action, entityType, entityTitle) {
  const act = await store.create('Activity', {
    workspaceId,
    actorName: req.user.name,
    action,
    entityType,
    entityTitle,
  });
  req.app.get('io')?.to(`ws:${workspaceId}`).emit('activity:new', act);
}

export function createEntityRouter(collectionName, eventPrefix) {
  const router = Router();
  router.use(authMiddleware);

  router.get('/', async (req, res) => {
    const { workspaceId } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    const items = await store.find(collectionName, { workspaceId }, { sort: { updatedAt: -1 } });
    res.json(items);
  });

  router.post('/', async (req, res) => {
    try {
      const { workspaceId } = req.body;
      if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
      const payload = { ...req.body };
      if (collectionName === 'Note') {
        payload.authorId = payload.authorId || req.user.id;
        payload.authorName = payload.authorName || req.user.name;
        payload.lastEditedBy = req.user.name;
      }
      if (collectionName === 'Bookmark') {
        payload.addedBy = payload.addedBy || req.user.name;
      }
      const created = await store.create(collectionName, payload);
      req.app.get('io')?.to(`ws:${workspaceId}`).emit(`${eventPrefix}:created`, created);
      await logActivity(req, workspaceId, 'created', eventPrefix, created.title || created.name);
      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const updates = { ...req.body };
      if (collectionName === 'Note') {
        updates.lastEditedBy = req.user.name;
      }
      const updated = await store.updateById(collectionName, req.params.id, updates);
      if (!updated) return res.status(404).json({ error: `${collectionName} not found` });
      req.app.get('io')?.to(`ws:${updated.workspaceId}`).emit(`${eventPrefix}:updated`, updated);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const removed = await store.deleteById(collectionName, req.params.id);
      if (!removed) return res.status(404).json({ error: `${collectionName} not found` });

      // Clean up any graph connections referencing this entity
      const conns = await store.find('Connection', { workspaceId: removed.workspaceId });
      for (const c of conns) {
        if (c.sourceId === removed._id || c.targetId === removed._id) {
          await store.deleteById('Connection', c._id);
        }
      }

      const io = req.app.get('io');
      io?.to(`ws:${removed.workspaceId}`).emit(`${eventPrefix}:deleted`, { _id: removed._id });
      io?.to(`ws:${removed.workspaceId}`).emit('graph:refresh');
      await logActivity(req, removed.workspaceId, 'deleted', eventPrefix, removed.title || removed.name);
      res.json({ deleted: true, _id: removed._id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
