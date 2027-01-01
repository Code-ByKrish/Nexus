export function setupSocket(io) {
  // workspaceId -> Map<socketId, { userId, name, avatarColor, activeNoteId }>
  const workspacePresence = new Map();

  function broadcastPresence(workspaceId) {
    const map = workspacePresence.get(workspaceId);
    const users = map ? Array.from(map.values()) : [];
    // Deduplicate by userId for clean UI display
    const unique = [];
    const seen = new Set();
    for (const u of users) {
      if (!seen.has(u.userId)) {
        seen.add(u.userId);
        unique.push(u);
      }
    }
    io.to(`ws:${workspaceId}`).emit('presence:list', unique);
  }

  io.on('connection', (socket) => {
    socket.on('workspace:join', ({ workspaceId, user }) => {
      if (!workspaceId || !user) return;
      if (socket.data.workspaceId && socket.data.workspaceId !== workspaceId) {
        const prevWs = socket.data.workspaceId;
        socket.leave(`ws:${prevWs}`);
        workspacePresence.get(prevWs)?.delete(socket.id);
        broadcastPresence(prevWs);
      }

      socket.data.workspaceId = workspaceId;
      socket.data.user = user;
      socket.join(`ws:${workspaceId}`);

      if (!workspacePresence.has(workspaceId)) {
        workspacePresence.set(workspaceId, new Map());
      }
      workspacePresence.get(workspaceId).set(socket.id, {
        userId: user._id || user.id,
        name: user.name,
        avatarColor: user.avatarColor || '#6366f1',
        activeNoteId: null,
      });

      broadcastPresence(workspaceId);
    });

    socket.on('note:focus', ({ workspaceId, noteId }) => {
      const map = workspacePresence.get(workspaceId);
      if (map && map.has(socket.id)) {
        map.get(socket.id).activeNoteId = noteId || null;
        broadcastPresence(workspaceId);
      }
    });

    socket.on('note:live-edit', ({ workspaceId, noteId, title, content, editorName }) => {
      if (!workspaceId || !noteId) return;
      socket.to(`ws:${workspaceId}`).emit('note:live-sync', {
        noteId,
        title,
        content,
        editorName,
      });
    });

    socket.on('disconnect', () => {
      const wsId = socket.data.workspaceId;
      if (wsId && workspacePresence.has(wsId)) {
        workspacePresence.get(wsId).delete(socket.id);
        broadcastPresence(wsId);
      }
    });
  });
}
