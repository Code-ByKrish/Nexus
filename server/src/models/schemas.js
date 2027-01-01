import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: 'Product Architect' },
  avatarColor: { type: String, default: '#6366f1' },
  bio: { type: String, default: '' },
}, { timestamps: true });

const workspaceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['personal', 'team'], default: 'personal' },
  description: { type: String, default: '' },
  ownerId: { type: String, required: true },
  members: [{
    userId: String,
    name: String,
    email: String,
    role: { type: String, default: 'Member' },
    avatarColor: String,
  }],
}, { timestamps: true });

const noteSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  content: { type: String, default: '' },
  tags: [String],
  pinned: { type: Boolean, default: false },
  authorId: String,
  authorName: String,
  lastEditedBy: String,
}, { timestamps: true });

const projectSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['planning', 'active', 'on-hold', 'completed'], default: 'active' },
  color: { type: String, default: '#8b5cf6' },
  leadName: { type: String, default: '' },
  dueDate: { type: String, default: '' },
}, { timestamps: true });

const bookmarkSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  url: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'General' },
  tags: [String],
  pinned: { type: Boolean, default: false },
  addedBy: String,
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['todo', 'in-progress', 'review', 'done'], default: 'todo' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  assigneeName: { type: String, default: '' },
  projectId: { type: String, default: '' },
  dueDate: { type: String, default: '' },
}, { timestamps: true });

const connectionSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  sourceId: { type: String, required: true },
  sourceType: { type: String, enum: ['note', 'project', 'bookmark', 'person', 'task'], required: true },
  targetId: { type: String, required: true },
  targetType: { type: String, enum: ['note', 'project', 'bookmark', 'person', 'task'], required: true },
  label: { type: String, default: 'related to' },
  strength: { type: Number, default: 1 },
}, { timestamps: true });

const dashboardSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  workspaceId: { type: String, required: true },
  widgets: [{
    id: String,
    title: String,
    enabled: Boolean,
    span: { type: String, enum: ['1', '2'], default: '1' },
    order: Number,
  }],
}, { timestamps: true });

const activitySchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, index: true },
  actorName: String,
  action: String,
  entityType: String,
  entityTitle: String,
}, { timestamps: true });

export const Models = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Workspace: mongoose.models.Workspace || mongoose.model('Workspace', workspaceSchema),
  Note: mongoose.models.Note || mongoose.model('Note', noteSchema),
  Project: mongoose.models.Project || mongoose.model('Project', projectSchema),
  Bookmark: mongoose.models.Bookmark || mongoose.model('Bookmark', bookmarkSchema),
  Task: mongoose.models.Task || mongoose.model('Task', taskSchema),
  Connection: mongoose.models.Connection || mongoose.model('Connection', connectionSchema),
  Dashboard: mongoose.models.Dashboard || mongoose.model('Dashboard', dashboardSchema),
  Activity: mongoose.models.Activity || mongoose.model('Activity', activitySchema),
};
