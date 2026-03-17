const UserList = ({
  onlineUsers, currentUser, currentUserDisplayName,
  selectedUser, onUserSelect, groups = [],
  selectedGroup, onGroupSelect, onCreateGroup
}) => {
  const otherUsers = onlineUsers.filter(u => u.username !== currentUser);

  const avatarColor = (str = '') => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
    const colors = ['#d4b8b8', '#b8c8d4', '#b8d4bc', '#d4ccb8', '#c4b8d4', '#b8d4d0'];
    return colors[Math.abs(h) % colors.length];
  };

  const initials = (name = '') =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div style={s.sidebar}>

      {/* YOU */}
      <div style={s.youSection}>
        <p style={s.label}>YOU</p>
        <div style={s.youCard}>
          <div style={{ ...s.avatar, backgroundColor: avatarColor(currentUser) }}>
            {initials(currentUserDisplayName || currentUser)}
          </div>
          <div>
            <div style={s.userName}>{currentUserDisplayName || currentUser}</div>
            <div style={s.onlineRow}>
              <span style={s.greenDot} />
              <span style={s.onlineText}>Online</span>
            </div>
          </div>
        </div>
      </div>

      {/* DIRECT MESSAGES */}
      <div style={s.section}>
        <p style={s.label}>DIRECT MESSAGES</p>
        {otherUsers.length === 0
          ? <p style={s.empty}>No one else online</p>
          : otherUsers.map(user => (
            <button
              key={user.username}
              onClick={() => { onUserSelect(user.username); onGroupSelect?.(null); }}
              style={{ ...s.item, ...(selectedUser === user.username && !selectedGroup ? s.itemActive : {}) }}
            >
              <div style={{ ...s.avatar, backgroundColor: avatarColor(user.username) }}>
                {initials(user.display_name || user.username)}
              </div>
              <span style={s.itemName}>{user.display_name || user.username}</span>
            </button>
          ))
        }
      </div>

      {/* GROUPS */}
      <div style={s.section}>
        <div style={s.groupHeader}>
          <p style={s.label}>GROUPS</p>
          <button onClick={onCreateGroup} style={s.addBtn} title="Create group">+</button>
        </div>
        {groups.length === 0
          ? <p style={s.empty}>No groups yet</p>
          : groups.map(group => (
            <button
              key={group.id}
              onClick={() => { onGroupSelect(group); onUserSelect?.(null); }}
              style={{ ...s.item, ...(selectedGroup?.id === group.id ? s.itemActive : {}) }}
            >
              <div style={s.hashAvatar}>#</div>
              <span style={s.itemName}>{group.name}</span>
            </button>
          ))
        }
      </div>
    </div>
  );
};

const s = {
  sidebar: {
    width: 240, minWidth: 240,
    backgroundColor: '#f0ece6',
    borderRight: '1px solid #e2dbd2',
    display: 'flex', flexDirection: 'column',
    overflowY: 'auto', height: '100%',
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  youSection: {
    padding: '1rem 1rem 0.85rem',
    borderBottom: '1px solid #e2dbd2',
  },
  label: {
    margin: '0 0 0.5rem 0',
    fontSize: '0.67rem', fontWeight: '700',
    letterSpacing: '0.07em', color: '#a89e94',
    textTransform: 'uppercase',
  },
  youCard: {
    display: 'flex', alignItems: 'center', gap: '0.6rem',
    backgroundColor: '#e8e2da', borderRadius: 10,
    padding: '0.5rem 0.65rem',
  },
  section: {
    padding: '0.85rem 0 0.5rem',
    borderBottom: '1px solid #e2dbd2',
  },
  groupHeader: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: '0.75rem',
  },
  addBtn: {
    background: 'none', border: 'none',
    fontSize: '1.15rem', color: '#9a8e88',
    cursor: 'pointer', lineHeight: 1,
    padding: 0, marginBottom: '0.4rem',
  },
  item: {
    display: 'flex', alignItems: 'center', gap: '0.6rem',
    padding: '0.5rem 0.7rem', margin: '0.1rem 0.5rem',
    width: 'calc(100% - 1rem)', border: 'none',
    borderRadius: 8, backgroundColor: 'transparent',
    cursor: 'pointer', textAlign: 'left', font: 'inherit',
  },
  itemActive: { backgroundColor: '#e2dbd2' },
  avatar: {
    width: 34, height: 34, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: '700', fontSize: '0.75rem', flexShrink: 0,
  },
  hashAvatar: {
    width: 34, height: 34, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#c8c0d8', color: '#fff',
    fontWeight: '700', fontSize: '0.95rem', flexShrink: 0,
  },
  userName: { fontSize: '0.88rem', fontWeight: '600', color: '#1e1a18' },
  itemName: {
    fontSize: '0.88rem', fontWeight: '500', color: '#1e1a18',
    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  onlineRow: { display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 },
  greenDot: {
    width: 7, height: 7, borderRadius: '50%',
    backgroundColor: '#5aaa6a', display: 'inline-block',
  },
  onlineText: { fontSize: '0.71rem', color: '#5aaa6a' },
  empty: { fontSize: '0.78rem', color: '#b0a498', padding: '0.5rem 1rem', margin: 0 },
};

export default UserList;