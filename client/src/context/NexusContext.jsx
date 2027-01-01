import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { api, getToken, setToken } from '../utils/api.js';

const NexusContext = createContext(null);

export const ENTITY_COLORS = {
  note: '#f59e0b',
  project: '#8b5cf6',
  bookmark: '#06b6d4',
  person: '#10b981',
  task: '#f43f5e',
};

export function NexusProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);

  const [notes, setNotes] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [activity, setActivity] = useState([]);
  const [dashboardWidgets, setDashboardWidgets] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const socketRef = useRef(null);

  const activeWorkspace = workspaces.find((w) => w._id === activeWorkspaceId) || null;

  const refreshGraph = useCallback(async (wsId = activeWorkspaceId) => {
    if (!wsId) return;
    const g = await api(`/graph?workspaceId=${wsId}`);
    setGraph(g);
  }, [activeWorkspaceId]);

  const loadWorkspaceData = useCallback(async (wsId) => {
    if (!wsId) return;
    const [n, p, b, t, g, act, dash] = await Promise.all([
      api(`/notes?workspaceId=${wsId}`),
      api(`/projects?workspaceId=${wsId}`),
      api(`/bookmarks?workspaceId=${wsId}`),
      api(`/tasks?workspaceId=${wsId}`),
      api(`/graph?workspaceId=${wsId}`),
      api(`/activity?workspaceId=${wsId}`),
      api(`/dashboard?workspaceId=${wsId}`),
    ]);
    setNotes(n);
    setProjects(p);
    setBookmarks(b);
    setTasks(t);
    setGraph(g);
    setActivity(act);
    setDashboardWidgets(dash.widgets || []);
  }, []);

  const loadWorkspaces = useCallback(async () => {
    const list = await api('/workspaces');
    setWorkspaces(list);
    if (list.length > 0) {
      const saved = localStorage.getItem('nexus_active_ws');
      const target = list.find((w) => w._id === saved) || list[0];
      setActiveWorkspaceId(target._id);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api('/auth/me')
      .then(async ({ user: u }) => {
        setUser(u);
        await loadWorkspaces();
      })
      .catch(() => setToken(null))
      .finally(() => setAuthLoading(false));
  }, [loadWorkspaces]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    localStorage.setItem('nexus_active_ws', activeWorkspaceId);
    loadWorkspaceData(activeWorkspaceId);
  }, [activeWorkspaceId, loadWorkspaceData]);

  // Socket.IO Real-Time Collaboration
  useEffect(() => {
    if (!user || !activeWorkspaceId) return;
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('workspace:join', { workspaceId: activeWorkspaceId, user });
    });

    socket.on('presence:list', (list) => setOnlineUsers(list));

    socket.on('note:created', (item) => {
      setNotes((prev) => (prev.some((x) => x._id === item._id) ? prev : [item, ...prev]));
      refreshGraph(activeWorkspaceId);
    });
    socket.on('note:updated', (item) => {
      setNotes((prev) => prev.map((x) => (x._id === item._id ? item : x)));
    });
    socket.on('note:deleted', ({ _id }) => {
      setNotes((prev) => prev.filter((x) => x._id !== _id));
      refreshGraph(activeWorkspaceId);
    });

    socket.on('project:created', (item) => {
      setProjects((prev) => (prev.some((x) => x._id === item._id) ? prev : [item, ...prev]));
      refreshGraph(activeWorkspaceId);
    });
    socket.on('project:updated', (item) => {
      setProjects((prev) => prev.map((x) => (x._id === item._id ? item : x)));
    });
    socket.on('project:deleted', ({ _id }) => {
      setProjects((prev) => prev.filter((x) => x._id !== _id));
      refreshGraph(activeWorkspaceId);
    });

    socket.on('bookmark:created', (item) => {
      setBookmarks((prev) => (prev.some((x) => x._id === item._id) ? prev : [item, ...prev]));
      refreshGraph(activeWorkspaceId);
    });
    socket.on('bookmark:updated', (item) => {
      setBookmarks((prev) => prev.map((x) => (x._id === item._id ? item : x)));
    });
    socket.on('bookmark:deleted', ({ _id }) => {
      setBookmarks((prev) => prev.filter((x) => x._id !== _id));
      refreshGraph(activeWorkspaceId);
    });

    socket.on('task:created', (item) => {
      setTasks((prev) => (prev.some((x) => x._id === item._id) ? prev : [item, ...prev]));
      refreshGraph(activeWorkspaceId);
    });
    socket.on('task:updated', (item) => {
      setTasks((prev) => prev.map((x) => (x._id === item._id ? item : x)));
    });
    socket.on('task:deleted', ({ _id }) => {
      setTasks((prev) => prev.filter((x) => x._id !== _id));
      refreshGraph(activeWorkspaceId);
    });

    socket.on('graph:refresh', () => refreshGraph(activeWorkspaceId));
    socket.on('activity:new', (act) => setActivity((prev) => [act, ...prev].slice(0, 25)));
    socket.on('workspace:updated', (ws) => {
      setWorkspaces((prev) => prev.map((w) => (w._id === ws._id ? ws : w)));
      refreshGraph(activeWorkspaceId);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, activeWorkspaceId, refreshGraph]);

  const login = async (email, password) => {
    const { token, user: u } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(token);
    setUser(u);
    await loadWorkspaces();
  };

  const register = async (name, email, password, role) => {
    const { token, user: u } = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    setToken(token);
    setUser(u);
    await loadWorkspaces();
  };

  const loginDemo = async () => {
    const { token, user: u } = await api('/auth/demo', { method: 'POST' });
    setToken(token);
    setUser(u);
    await loadWorkspaces();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspaceId(null);
  };

  const createWorkspace = async (payload) => {
    const ws = await api('/workspaces', { method: 'POST', body: JSON.stringify(payload) });
    setWorkspaces((prev) => [...prev, ws]);
    setActiveWorkspaceId(ws._id);
    return ws;
  };

  const addMember = async (payload) => {
    const ws = await api(`/workspaces/${activeWorkspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setWorkspaces((prev) => prev.map((w) => (w._id === ws._id ? ws : w)));
    refreshGraph();
    return ws;
  };

  const createConnection = async ({ sourceId, sourceType, targetId, targetType, label }) => {
    const conn = await api('/graph/connections', {
      method: 'POST',
      body: JSON.stringify({
        workspaceId: activeWorkspaceId,
        sourceId,
        sourceType,
        targetId,
        targetType,
        label,
      }),
    });
    await refreshGraph();
    return conn;
  };

  const deleteConnection = async (id) => {
    await api(`/graph/connections/${id}`, { method: 'DELETE' });
    await refreshGraph();
  };

  const saveDashboardWidgets = async (widgets) => {
    setDashboardWidgets(widgets);
    await api('/dashboard', {
      method: 'PUT',
      body: JSON.stringify({ workspaceId: activeWorkspaceId, widgets }),
    });
  };

  return (
    <NexusContext.Provider
      value={{
        user,
        authLoading,
        workspaces,
        activeWorkspace,
        activeWorkspaceId,
        setActiveWorkspaceId,
        notes,
        projects,
        bookmarks,
        tasks,
        graph,
        activity,
        dashboardWidgets,
        onlineUsers,
        socketRef,
        login,
        register,
        loginDemo,
        logout,
        createWorkspace,
        addMember,
        createConnection,
        deleteConnection,
        saveDashboardWidgets,
        refreshGraph,
      }}
    >
      {children}
    </NexusContext.Provider>
  );
}

export function useNexus() {
  return useContext(NexusContext);
}
