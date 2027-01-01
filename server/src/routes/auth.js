import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { store } from '../data/store.js';
import { ensureSeedData } from '../data/seed.js';
import { authMiddleware, signToken } from '../middleware/auth.js';

const router = Router();

const AVATAR_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6'];

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const existing = await store.findOne('User', { email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const user = await store.create('User', {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role || 'Member',
      avatarColor,
      bio: '',
    });

    // Create a personal workspace for the new user
    await store.create('Workspace', {
      name: `${user.name.split(' ')[0]}'s Personal Space`,
      type: 'personal',
      description: 'Your private interconnected workspace.',
      ownerId: user._id,
      members: [
        { userId: user._id, name: user.name, email: user.email, role: 'Owner', avatarColor: user.avatarColor },
      ],
    });

    const token = signToken(user);
    const { passwordHash: _, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await store.findOne('User', { email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = signToken(user);
    const { passwordHash: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/demo', async (_req, res) => {
  try {
    const demoUser = await ensureSeedData();
    const token = signToken(demoUser);
    const { passwordHash: _, ...safeUser } = demoUser;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  const user = await store.findById('User', req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

export default router;
