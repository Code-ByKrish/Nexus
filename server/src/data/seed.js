import bcrypt from 'bcryptjs';
import { store } from './store.js';

export const DEFAULT_DASHBOARD_WIDGETS = [
  { id: 'stats', title: 'Workspace Pulse', enabled: true, span: '2', order: 0 },
  { id: 'graph-preview', title: 'Knowledge Graph Snapshot', enabled: true, span: '2', order: 1 },
  { id: 'quick-capture', title: 'Quick Capture', enabled: true, span: '1', order: 2 },
  { id: 'recent-notes', title: 'Recent Notes', enabled: true, span: '1', order: 3 },
  { id: 'active-tasks', title: 'Active Tasks', enabled: true, span: '1', order: 4 },
  { id: 'pinned-bookmarks', title: 'Pinned Bookmarks', enabled: true, span: '1', order: 5 },
  { id: 'activity-feed', title: 'Live Team Activity', enabled: true, span: '2', order: 6 },
];

export async function ensureSeedData() {
  const existingUser = await store.findOne('User', { email: 'alex@nexus.app' });
  if (existingUser) return existingUser;

  const passwordHash = await bcrypt.hash('nexus123', 10);

  const alex = await store.create('User', {
    name: 'Alex Mercer',
    email: 'alex@nexus.app',
    passwordHash,
    role: 'Systems Architect',
    avatarColor: '#6366f1',
    bio: 'Building interconnected digital workspaces and knowledge graphs.',
  });

  const maya = await store.create('User', {
    name: 'Maya Lin',
    email: 'maya@nexus.app',
    passwordHash,
    role: 'Design Lead',
    avatarColor: '#ec4899',
    bio: 'Crafting spatial interfaces and visual systems.',
  });

  const devon = await store.create('User', {
    name: 'Devon Brooks',
    email: 'devon@nexus.app',
    passwordHash,
    role: 'Full-Stack Engineer',
    avatarColor: '#10b981',
    bio: 'Real-time sync, graph algorithms, and API performance.',
  });

  const teamWs = await store.create('Workspace', {
    name: 'NEXUS Core Team',
    type: 'team',
    description: 'Shared engineering, design, and research hub for building NEXUS v2.',
    ownerId: alex._id,
    members: [
      { userId: alex._id, name: alex.name, email: alex.email, role: 'Owner', avatarColor: alex.avatarColor },
      { userId: maya._id, name: maya.name, email: maya.email, role: 'Design Lead', avatarColor: maya.avatarColor },
      { userId: devon._id, name: devon.name, email: devon.email, role: 'Engineer', avatarColor: devon.avatarColor },
    ],
  });

  const personalWs = await store.create('Workspace', {
    name: 'Alex Personal Vault',
    type: 'personal',
    description: 'Private reading notes, life OS, and personal bookmarks.',
    ownerId: alex._id,
    members: [
      { userId: alex._id, name: alex.name, email: alex.email, role: 'Owner', avatarColor: alex.avatarColor },
    ],
  });

  // Seed Team Workspace Data
  const projGraph = await store.create('Project', {
    workspaceId: teamWs._id,
    name: 'Knowledge Graph Engine',
    description: 'Interactive force-directed graph connecting notes, bookmarks, tasks, and people.',
    status: 'active',
    color: '#8b5cf6',
    leadName: 'Alex Mercer',
    dueDate: '2027-02-15',
  });

  const projCollab = await store.create('Project', {
    workspaceId: teamWs._id,
    name: 'Real-Time Sync Protocol',
    description: 'Socket.IO room-based presence, live document editing, and instant task updates.',
    status: 'active',
    color: '#06b6d4',
    leadName: 'Devon Brooks',
    dueDate: '2027-02-01',
  });

  const noteArch = await store.create('Note', {
    workspaceId: teamWs._id,
    title: 'NEXUS Architecture Blueprint',
    content: `# NEXUS Architecture Blueprint\n\nNEXUS unifies **notes, tasks, bookmarks, projects, and people** into a single living graph.\n\n## Core Pillars\n- **Bi-directional Graph Edges**: Any entity can link to any other entity with semantic labels.\n- **Real-Time Rooms**: Every workspace and note has a dedicated Socket.IO channel.\n- **Global Command Search**: \`Ctrl+K\` searches across every collection simultaneously.\n\n## Next Milestone\nFinalize force-directed clustering and customisable dashboard persistence.`,
    tags: ['architecture', 'core', 'specs'],
    pinned: true,
    authorId: alex._id,
    authorName: alex.name,
    lastEditedBy: alex.name,
  });

  const noteDesign = await store.create('Note', {
    workspaceId: teamWs._id,
    title: 'Spatial UI & Graph Color System',
    content: `# Visual Language\n\nEach node type has a distinct semantic signature so users can scan complex graphs effortlessly:\n\n- **Notes**: Amber (#f59e0b)\n- **Projects**: Violet (#8b5cf6)\n- **Bookmarks**: Cyan (#06b6d4)\n- **People**: Emerald (#10b981)\n- **Tasks**: Rose (#f43f5e)\n\nKeep surfaces dark obsidian with subtle glass borders for high contrast.`,
    tags: ['design', 'ui', 'tokens'],
    pinned: true,
    authorId: maya._id,
    authorName: maya.name,
    lastEditedBy: maya.name,
  });

  const noteSync = await store.create('Note', {
    workspaceId: teamWs._id,
    title: 'Socket.IO Presence & Conflict Notes',
    content: `# Real-Time Collaboration\n\n- Broadcast \`note:update\` with debounce to keep typing fluid.\n- Emit \`presence:update\` on workspace join and active note focus.\n- Sync Kanban column transitions via \`task:updated\`.`,
    tags: ['realtime', 'websockets'],
    pinned: false,
    authorId: devon._id,
    authorName: devon.name,
    lastEditedBy: devon.name,
  });

  const bmD3 = await store.create('Bookmark', {
    workspaceId: teamWs._id,
    title: 'Force-Directed Graph Algorithms',
    url: 'https://observablehq.com/@d3/force-directed-graph',
    description: 'Reference mechanics for repulsive charge, link distance, and centering forces.',
    category: 'Engineering',
    tags: ['graph', 'visualization'],
    pinned: true,
    addedBy: alex.name,
  });

  const bmSocket = await store.create('Bookmark', {
    workspaceId: teamWs._id,
    title: 'Socket.IO Rooms & Broadcasts',
    url: 'https://socket.io/docs/v4/rooms/',
    description: 'Official patterns for workspace-scoped real-time channels.',
    category: 'Documentation',
    tags: ['websockets', 'backend'],
    pinned: true,
    addedBy: devon.name,
  });

  const bmFigma = await store.create('Bookmark', {
    workspaceId: teamWs._id,
    title: 'Linear & Raycast UI Inspiration',
    url: 'https://linear.app/method',
    description: 'Keyboard-first command palette and dark mode contrast benchmarks.',
    category: 'Design',
    tags: ['ui', 'ux'],
    pinned: false,
    addedBy: maya.name,
  });

  const taskGraph = await store.create('Task', {
    workspaceId: teamWs._id,
    title: 'Implement interactive node drag & link creation',
    description: 'Allow users to drag nodes on the canvas and draw labeled edges between any two items.',
    status: 'in-progress',
    priority: 'urgent',
    assigneeName: alex.name,
    projectId: projGraph._id,
    dueDate: '2027-01-12',
  });

  const taskSearch = await store.create('Task', {
    workspaceId: teamWs._id,
    title: 'Build Ctrl+K Global Command Palette',
    description: 'Instant search across notes, tasks, bookmarks, projects, and team members.',
    status: 'done',
    priority: 'high',
    assigneeName: devon.name,
    projectId: projCollab._id,
    dueDate: '2027-01-08',
  });

  const taskDash = await store.create('Task', {
    workspaceId: teamWs._id,
    title: 'Design customisable dashboard widget grid',
    description: 'Let users toggle, reorder, and resize widgets on their workspace home.',
    status: 'review',
    priority: 'high',
    assigneeName: maya.name,
    projectId: projGraph._id,
    dueDate: '2027-01-15',
  });

  const taskDocs = await store.create('Task', {
    workspaceId: teamWs._id,
    title: 'Add live collaborator avatars in Note Editor',
    description: 'Show who is currently viewing or editing the active document.',
    status: 'todo',
    priority: 'medium',
    assigneeName: devon.name,
    projectId: projCollab._id,
    dueDate: '2027-01-20',
  });

  // Seed Knowledge Graph Connections (Notes <-> Projects <-> Bookmarks <-> People <-> Tasks)
  const edges = [
    { sourceId: noteArch._id, sourceType: 'note', targetId: projGraph._id, targetType: 'project', label: 'defines' },
    { sourceId: noteArch._id, sourceType: 'note', targetId: alex._id, targetType: 'person', label: 'authored by' },
    { sourceId: noteDesign._id, sourceType: 'note', targetId: maya._id, targetType: 'person', label: 'authored by' },
    { sourceId: noteDesign._id, sourceType: 'note', targetId: projGraph._id, targetType: 'project', label: 'styles' },
    { sourceId: noteSync._id, sourceType: 'note', targetId: projCollab._id, targetType: 'project', label: 'documents' },
    { sourceId: noteSync._id, sourceType: 'note', targetId: devon._id, targetType: 'person', label: 'authored by' },
    { sourceId: bmD3._id, sourceType: 'bookmark', targetId: projGraph._id, targetType: 'project', label: 'inspires' },
    { sourceId: bmD3._id, sourceType: 'bookmark', targetId: noteArch._id, targetType: 'note', label: 'referenced in' },
    { sourceId: bmSocket._id, sourceType: 'bookmark', targetId: projCollab._id, targetType: 'project', label: 'powers' },
    { sourceId: bmFigma._id, sourceType: 'bookmark', targetId: noteDesign._id, targetType: 'note', label: 'informs' },
    { sourceId: taskGraph._id, sourceType: 'task', targetId: projGraph._id, targetType: 'project', label: 'belongs to' },
    { sourceId: taskGraph._id, sourceType: 'task', targetId: alex._id, targetType: 'person', label: 'assigned to' },
    { sourceId: taskDash._id, sourceType: 'task', targetId: maya._id, targetType: 'person', label: 'assigned to' },
    { sourceId: taskDocs._id, sourceType: 'task', targetId: devon._id, targetType: 'person', label: 'assigned to' },
    { sourceId: taskSearch._id, sourceType: 'task', targetId: projCollab._id, targetType: 'project', label: 'belongs to' },
  ];

  for (const edge of edges) {
    await store.create('Connection', { workspaceId: teamWs._id, ...edge });
  }

  // Seed Personal Workspace Data
  const pNote = await store.create('Note', {
    workspaceId: personalWs._id,
    title: '2027 Reading & Research List',
    content: `# Personal Knowledge Vault\n\n- *The Dream Machine* — J.C.R. Licklider & computing history\n- *Tools for Thought* — Howard Rheingold\n- *How to Take Smart Notes* — Zettelkasten method`,
    tags: ['reading', 'personal'],
    pinned: true,
    authorId: alex._id,
    authorName: alex.name,
    lastEditedBy: alex.name,
  });

  const pProj = await store.create('Project', {
    workspaceId: personalWs._id,
    name: 'Second Brain System',
    description: 'Organising personal notes, articles, and weekly goals.',
    status: 'active',
    color: '#f59e0b',
    leadName: alex.name,
    dueDate: '2027-03-01',
  });

  const pBm = await store.create('Bookmark', {
    workspaceId: personalWs._id,
    title: 'Andy Matuschak — Evergreen Notes',
    url: 'https://notes.andymatuschak.org/Evergreen_notes',
    description: 'Principles for writing atomic, densely linked notes.',
    category: 'Research',
    tags: ['pkm', 'notes'],
    pinned: true,
    addedBy: alex.name,
  });

  await store.create('Task', {
    workspaceId: personalWs._id,
    title: 'Weekly knowledge graph review',
    description: 'Connect newly saved bookmarks to evergreen notes.',
    status: 'todo',
    priority: 'medium',
    assigneeName: alex.name,
    projectId: pProj._id,
    dueDate: '2027-01-10',
  });

  await store.create('Connection', {
    workspaceId: personalWs._id,
    sourceId: pNote._id,
    sourceType: 'note',
    targetId: pProj._id,
    targetType: 'project',
    label: 'part of',
  });

  await store.create('Connection', {
    workspaceId: personalWs._id,
    sourceId: pBm._id,
    sourceType: 'bookmark',
    targetId: pNote._id,
    targetType: 'note',
    label: 'inspired',
  });

  // Seed Activity
  await store.create('Activity', {
    workspaceId: teamWs._id,
    actorName: maya.name,
    action: 'updated',
    entityType: 'note',
    entityTitle: 'Spatial UI & Graph Color System',
  });
  await store.create('Activity', {
    workspaceId: teamWs._id,
    actorName: devon.name,
    action: 'completed',
    entityType: 'task',
    entityTitle: 'Build Ctrl+K Global Command Palette',
  });
  await store.create('Activity', {
    workspaceId: teamWs._id,
    actorName: alex.name,
    action: 'connected',
    entityType: 'graph',
    entityTitle: 'NEXUS Architecture Blueprint → Knowledge Graph Engine',
  });

  return alex;
}
