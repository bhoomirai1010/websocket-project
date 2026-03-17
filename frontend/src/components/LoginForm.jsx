import { useState } from 'react';

const USERS = [
  { id: 'User1', name: 'Bhoomi Rai', role: 'Engineering Lead', initials: 'BR', color: '#d8b4c8' },
  { id: 'User2', name: 'Divya Yadav',  role: 'Product Designer',  initials: 'DY', color: '#c8c4a0' },
  { id: 'User3', name: 'Bhavika Melwani', role: 'Product Manager',   initials: 'BM', color: '#a0c4b8' },
];

export default function LoginForm({ onLogin, isLoading }) {
  const [selected, setSelected] = useState(USERS[0].id);

  const handleSignIn = () => {
    const user = USERS.find(u => u.id === selected);
    onLogin(user.id); // Send User1/User2/User3 as username to backend
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.title}>Welcome to Chat</h1>
        <p style={s.subtitle}>Choose your username to get started</p>

        <div style={s.list}>
          {USERS.map(user => (
            <div
              key={user.id}
              onClick={() => setSelected(user.id)}
              style={{
                ...s.row,
                ...(selected === user.id ? s.rowSelected : {}),
              }}
            >
              <div style={{ ...s.avatar, backgroundColor: user.color }}>
                {user.initials}
              </div>
              <div style={s.info}>
                <span style={s.name}>{user.name}</span>
                <span style={s.role}>{user.role}</span>
              </div>
              {selected === user.id && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                  stroke="#a07878" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              )}
            </div>
          ))}
        </div>

        <button
          style={{ ...s.btn, ...(isLoading ? s.btnDisabled : {}) }}
          onClick={handleSignIn}
          disabled={isLoading}
        >
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>

        <div style={s.hint}>
          <p style={s.hintTitle}>HOW TO USE</p>
          <p style={s.hintText}>
            Select your profile from the list above and click sign in to access your dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: {
    width: '100%', height: '100vh',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f7f5f0',
  },
  card: {
    background: '#fff', borderRadius: 20,
    padding: '40px 36px', width: '100%', maxWidth: 440,
    boxShadow: '0 4px 32px rgba(0,0,0,0.06)',
  },
  title: {
    fontSize: 26, fontWeight: 700, color: '#1e1a18',
    textAlign: 'center', letterSpacing: -0.3, margin: 0,
  },
  subtitle: {
    fontSize: 14, color: '#9a8e88',
    textAlign: 'center', marginTop: 6,
  },
  list: {
    display: 'flex', flexDirection: 'column', gap: 10, marginTop: 28,
  },
  row: {
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '14px 16px', borderRadius: 12,
    background: '#f0ede8', cursor: 'pointer',
    borderWidth: '1.5px', borderStyle: 'solid', borderColor: 'transparent', transition: 'all 0.2s',
  },
  rowSelected: {
    background: '#f5ece8', borderColor: '#c9a8a0',
  },
  avatar: {
    width: 44, height: 44, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 600, color: '#fff', flexShrink: 0,
  },
  info: { display: 'flex', flexDirection: 'column', flex: 1 },
  name: { fontSize: 15, fontWeight: 600, color: '#2d2826' },
  role: { fontSize: 13, color: '#9a8e88', marginTop: 2 },
  btn: {
    width: '100%', marginTop: 24, padding: 15,
    background: '#a07878', color: '#fff',
    border: 'none', borderRadius: 12,
    fontSize: 15, fontWeight: 600, cursor: 'pointer',
    letterSpacing: 0.3,
  },
  btnDisabled: { background: '#c4a0a0', cursor: 'not-allowed' },
  hint: { marginTop: 24, textAlign: 'center' },
  hintTitle: {
    fontSize: 11, fontWeight: 700,
    letterSpacing: 1.2, color: '#c0b8b2', marginBottom: 6,
  },
  hintText: { fontSize: 13, color: '#9a8e88', lineHeight: 1.6 },
};