import React, { useState } from 'react';
import { Network, Sparkles, ArrowRight, Lock, Mail, User, Briefcase } from 'lucide-react';
import { useNexus } from '../context/NexusContext.jsx';

export default function AuthPage() {
  const { login, register, loginDemo } = useNexus();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Product Architect');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, role);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setBusy(true);
    try {
      await loginDemo();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      background: 'radial-gradient(circle at 20% 20%, rgba(99, 102, 241, 0.16), transparent 40%), radial-gradient(circle at 80% 80%, rgba(6, 182, 212, 0.12), transparent 40%), var(--bg-base)',
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28, borderRadius: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div className="brand-orb" style={{ width: 38, height: 38 }}>
            <Network size={20} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.04em' }}>NEXUS</h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>The Internet Within Your Workspace</p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: '11px 14px', marginBottom: 18, fontWeight: 600 }}
          onClick={handleDemo}
          disabled={busy}
        >
          <Sparkles size={16} />
          Launch Demo Workspace (Alex Mercer)
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, color: 'var(--text-muted)', fontSize: 12 }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
          <span>or continue with email</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 16, background: 'var(--bg-base)', padding: 4, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              flex: 1,
              background: mode === 'login' ? 'var(--bg-elevated)' : 'transparent',
              borderColor: mode === 'login' ? 'var(--border-strong)' : 'transparent',
            }}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              flex: 1,
              background: mode === 'register' ? 'var(--bg-elevated)' : 'transparent',
              borderColor: mode === 'register' ? 'var(--border-strong)' : 'transparent',
            }}
            onClick={() => setMode('register')}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div style={{ position: 'relative' }}>
                <Briefcase size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Role (e.g. Designer, Engineer)"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
            </>
          )}

          <div style={{ position: 'relative' }}>
            <Mail size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ position: 'relative' }}>
            <Lock size={15} style={{ position: 'absolute', left: 11, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div style={{ fontSize: 12.5, color: '#fda4af', background: 'rgba(244,63,94,0.12)', padding: '8px 10px', borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }} disabled={busy}>
            {mode === 'login' ? 'Sign In to NEXUS' : 'Create Workspace Account'}
            <ArrowRight size={15} />
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center' }}>
          Demo credentials: <code style={{ color: 'var(--text-secondary)' }}>alex@nexus.app</code> / <code style={{ color: 'var(--text-secondary)' }}>nexus123</code>
        </p>
      </div>
    </div>
  );
}
