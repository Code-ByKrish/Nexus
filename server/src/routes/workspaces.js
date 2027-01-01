import { Router } from 'express';
import { store } from '../data/store.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  const all = await store.find('Workspace');
  const mine = all.filter(
    (ws) => ws.ownerId === req.user.id || (ws.members || []).some((m) => m.userId === req.user.id || m.email === req.user.email)
  );
  res.json(mine);
});

router.post('/', async (req, res) => {
  try {
    const { name, type = 'personal', description = '' } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Workspace name is required' });

    const ws = await store.create('Workspace', {
      name: name.trim(),
      type: type === 'team' ? 'team' : 'personal',
      description: description.trim(),
      ownerId: req.user.id,
      members: [
        {
          userId: req.user.id,
          name: req.user.name,
          email: req.user.email,
          role: 'Owner',
          avatarColor: req.user.avatarColor || '#6366f1',
        },
      ],
    });
    res.status(201).json(ws);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/members', async (req, res) => {
  try {
    const ws = await store.findById('Workspace', req.params.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });

    const { name, email, role = 'Member' } = req.body;
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'Member name and email are required' });
    }

    const members = ws.members || [];
    if (members.some((m) => m.email.toLowerCase() === email.toLowerCase().trim())) {
      return res.status(409).json({ error: 'Member already in workspace' });
    }

    const existingUser = await store.findOne('User', { email: email.toLowerCase().trim() });
    const palette = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6'];
    const newMember = {
      userId: existingUser ? existingUser._id : `person_${Date.now()}`,
      name: existingUser ? existingUser.name : name.trim(),
      email: email.toLowerCase().trim(),
      role,
      avatarColor: existingUser?.avatarColor || palette[members.length % palette.length],
    };

    const updated = await store.updateById('Workspace', ws._id, {
      members: [...members, newMember],
      type: 'team',
    });

    const io = req.app.get('io');
    io?.to(`ws:${ws._id}`).emit('workspace:updated', updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
