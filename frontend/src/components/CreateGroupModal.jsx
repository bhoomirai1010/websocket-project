/**
 * CreateGroupModal
 * Modal dialog for creating a new group chat.
 * Shows available users (everyone except current user) as checkboxes.
 */

import { useState } from 'react';

const CreateGroupModal = ({ currentUser, allUsers, onCreateGroup, onClose }) => {
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const availableUsers = allUsers.filter(u => u.username !== currentUser);

  const toggleMember = (username) => {
    setSelectedMembers(prev =>
      prev.includes(username) ? prev.filter(u => u !== username) : [...prev, username]
    );
  };

  const handleCreate = async () => {
    if (!groupName.trim()) { setError('Please enter a group name.'); return; }
    if (selectedMembers.length === 0) { setError('Please select at least one member.'); return; }
    setError('');
    setCreating(true);
    try {
      await onCreateGroup(groupName.trim(), selectedMembers);
      onClose();
    } catch (e) {
      setError(e.message || 'Failed to create group.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>Create Group</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <div style={styles.body}>
          <label style={styles.label}>Group Name</label>
          <input
            style={styles.input}
            type="text"
            placeholder="e.g. Team Chat"
            value={groupName}
            onChange={e => setGroupName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            autoFocus
            maxLength={50}
          />

          <label style={styles.label}>Add Members</label>
          {availableUsers.length === 0 ? (
            <p style={styles.noUsers}>No other users available.</p>
          ) : (
            <div style={styles.memberList}>
              {availableUsers.map(user => (
                <label key={user.username} style={styles.memberItem}>
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user.username)}
                    onChange={() => toggleMember(user.username)}
                    style={styles.checkbox}
                  />
                  <span style={styles.memberAvatar}>{(user.display_name || user.username)[0].toUpperCase()}</span>
                  <span style={styles.memberName}>{user.display_name || user.username}</span>
                </label>
              ))}
            </div>
          )}

          {error && <p style={styles.error}>{error}</p>}
        </div>

        <div style={styles.footer}>
          <button onClick={onClose} style={styles.cancelBtn} disabled={creating}>Cancel</button>
          <button onClick={handleCreate} style={styles.createBtn} disabled={creating}>
            {creating ? 'Creating…' : 'Create Group'}
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed', inset: 0,
    backgroundColor: 'rgba(40,25,10,0.42)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 8px 28px rgba(60,40,10,0.16)',
    width: '420px',
    maxWidth: '95vw',
    display: 'flex', flexDirection: 'column'
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '1rem 1.4rem 0.75rem',
    borderBottom: '1px solid #e2d9ce'
  },
  title: { margin: 0, fontSize: '1.05rem', fontWeight: '700', color: '#3d2f1e' },
  closeBtn: {
    background: 'none', border: 'none', fontSize: '1.1rem',
    cursor: 'pointer', color: '#b5a898', lineHeight: 1, padding: '0.25rem'
  },
  body: { padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  label: { fontSize: '0.75rem', fontWeight: '700', color: '#8a7868', textTransform: 'uppercase', letterSpacing: '0.07em' },
  input: {
    padding: '0.6rem 0.85rem',
    border: '1px solid #d6c9b7', borderRadius: '7px',
    fontSize: '0.9rem', outline: 'none',
    fontFamily: 'inherit', backgroundColor: '#faf7f4', color: '#3d2f1e'
  },
  memberList: { display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '180px', overflowY: 'auto' },
  memberItem: {
    display: 'flex', alignItems: 'center', gap: '0.65rem',
    padding: '0.5rem 0.65rem', borderRadius: '7px',
    cursor: 'pointer', userSelect: 'none'
  },
  checkbox: { accentColor: '#8b7355', width: '16px', height: '16px', cursor: 'pointer', flexShrink: 0 },
  memberAvatar: {
    width: '30px', height: '30px', borderRadius: '50%',
    backgroundColor: '#8b7355', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.8rem', fontWeight: '700', flexShrink: 0
  },
  memberName: { fontSize: '0.88rem', color: '#3d2f1e' },
  noUsers: { color: '#b5a898', fontSize: '0.88rem', margin: 0 },
  error: { color: '#b94040', fontSize: '0.82rem', margin: 0 },
  footer: {
    display: 'flex', justifyContent: 'flex-end', gap: '0.65rem',
    padding: '0.75rem 1.5rem 1.15rem',
    borderTop: '1px solid #e2d9ce'
  },
  cancelBtn: {
    padding: '0.55rem 1.1rem', borderRadius: '7px',
    border: '1px solid #d6c9b7', backgroundColor: '#faf7f4',
    cursor: 'pointer', fontSize: '0.88rem', fontWeight: '500', color: '#8a7868'
  },
  createBtn: {
    padding: '0.55rem 1.1rem', borderRadius: '7px',
    border: 'none', backgroundColor: '#8b7355', color: '#fff',
    cursor: 'pointer', fontSize: '0.88rem', fontWeight: '600'
  }
};

export default CreateGroupModal;
