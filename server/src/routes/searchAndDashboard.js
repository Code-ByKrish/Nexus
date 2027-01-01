import { Router } from 'express';
import { store } from '../data/store.js';
import { DEFAULT_DASHBOARD_WIDGETS } from '../data/seed.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/search', async (req, res) => {
  try {
    const { workspaceId, q = '' } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    const query = q.trim().toLowerCase();

    const [ws, notes, projects, bookmarks, tasks] = await Promise.all([
      store.findById('Workspace', workspaceId),
      store.find('Note', { workspaceId }),
      store.find('Project', { workspaceId }),
      store.find('Bookmark', { workspaceId }),
      store.find('Task', { workspaceId }),
    ]);

    const match = (text) => !query || (text || '').toLowerCase().includes(query);

    const results = [
      ...notes
        .filter((n) => match(n.title) || match(n.content) || (n.tags || []).some(match))
        .map((n) => ({ id: n._id, type: 'note', title: n.title, subtitle: (n.tags || []).join(', '), item: n })),
      ...projects
        .filter((p) => match(p.name) || match(p.description))
        .map((p) => ({ id: p._id, type: 'project', title: p.name, subtitle: p.status, item: p })),
      ...bookmarks
        .filter((b) => match(b.title) || match(b.url) || match(b.category) || match(b.description))
        .map((b) => ({ id: b._id, type: 'bookmark', title: b.title, subtitle: b.url, item: b })),
      ...tasks
        .filter((t) => match(t.title) || match(t.description) || match(t.assigneeName))
        .map((t) => ({ id: t._id, type: 'task', title: t.title, subtitle: `${t.status} · ${t.priority}`, item: t })),
      ...(ws?.members || [])
        .filter((m) => match(m.name) || match(m.email) || match(m.role))
        .map((m) => ({ id: m.userId, type: 'person', title: m.name, subtitle: m.role, item: m })),
    ];

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    let config = await store.findOne('Dashboard', { userId: req.user.id, workspaceId });
    if (!config) {
      config = await store.create('Dashboard', {
        userId: req.user.id,
        workspaceId,
        widgets: DEFAULT_DASHBOARD_WIDGETS,
      });
    }
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/dashboard', async (req, res) => {
  try {
    const { workspaceId, widgets } = req.body;
    if (!workspaceId || !Array.isArray(widgets)) {
      return res.status(400).json({ error: 'workspaceId and widgets array required' });
    }
    let config = await store.findOne('Dashboard', { userId: req.user.id, workspaceId });
    if (!config) {
      config = await store.create('Dashboard', { userId: req.user.id, workspaceId, widgets });
    } else {
      config = await store.updateById('Dashboard', config._id, { widgets });
    }
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/activity', async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    const items = await store.find('Activity', { workspaceId }, { sort: { createdAt: -1 }, limit: 25 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
