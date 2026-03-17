/**
 * GroupSettingsModal
 * Full group management: rename, add/remove members, leave, delete
 */

import { useState } from 'react';

const GroupSettingsModal = ({
  group,
  currentUser,
  allUsers,       // all users in the system (for add-member picker)
  onRename,       // async (newName) => updatedGroup
  onAddMembers,   // async (newMembers[]) => updatedGroup
  onRemoveMember, // async (memberUsername) => updatedGroup|null
  onLeave,        // async () => void
  onDelete,       // async () => void
  onClose
}) => {
  const isCreator = group.creator === currentUser;
  const members = group.members || [];
  const nonMembers = allUsers.filter(u => !members.includes(u.username));

  // ── Rename state ──────────────────────────────────────────────
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(group.name);
  const [renameError, setRenameError] = useState('');
  const [renameLoading, setRenameLoading] = useState(false);

  const handleRename = async () => {
    if (!newName.trim() || newName.trim() === group.name) { setEditingName(false); return; }
    setRenameLoading(true); setRenameError('');
    try { await onRename(newName.trim()); setEditingName(false); }
    catch (e) { setRenameError(e.message); }
    finally { setRenameLoading(false); }
  };

  // ── Add members state ─────────────────────────────────────────
  const [addingMembers, setAddingMembers] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState([]);
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  const toggleAdd = (username) =>
    setSelectedToAdd(prev => prev.includes(username) ? prev.filter(u => u !== username) : [...prev, username]);

  const handleAddMembers = async () => {
    if (!selectedToAdd.length) return;
    setAddLoading(true); setAddError('');
    try { await onAddMembers(selectedToAdd); setSelectedToAdd([]); setAddingMembers(false); }
    catch (e) { setAddError(e.message); }
    finally { setAddLoading(false); }
  };

  // ── Remove / Leave / Delete state ────────────────────────────
  const [removingUser, setRemovingUser] = useState(null);
  const [actionError, setActionError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleRemove = async (username) => {
    setRemovingUser(username); setActionError('');
    try { await onRemoveMember(username); }
    catch (e) { setActionError(e.message); }
    finally { setRemovingUser(null); }
  };

  const handleLeave = async () => {
    setActionError('');
    try { await onLeave(); onClose(); }
    catch (e) { setActionError(e.message); }
  };

  const handleDelete = async () => {
    setActionError('');
    try { await onDelete(); onClose(); }
    catch (e) { setActionError(e.message); }
  };

  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>

        {/* Header */}
        <div style={s.header}>
          <h2 style={s.title}>Group Settings</h2>
          <button onClick={onClose} style={s.closeBtn}>✕</button>
        </div>

        <div style={s.body}>

          {/* ── Group Name Section ── */}
          <section style={s.section}>
            <div style={s.sectionLabel}>Group Name</div>
            {editingName ? (
              <div style={s.row}>
                <input
                  style={s.input}
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleRename()}
                  autoFocus
                />
                <button onClick={handleRename} style={s.btnPrimary} disabled={renameLoading}>
                  {renameLoading ? '…' : 'Save'}
                </button>
                <button onClick={() => { setEditingName(false); setNewName(group.name); }} style={s.btnGhost}>
                  Cancel
                </button>
              </div>
            ) : (
              <div style={s.row}>
                <span style={s.groupNameDisplay}># {group.name}</span>
                <button onClick={() => setEditingName(true)} style={s.btnGhost}>✏ Rename</button>
              </div>
            )}
            {renameError && <p style={s.errorText}>{renameError}</p>}
          </section>

          {/* ── Members Section ── */}
          <section style={s.section}>
            <div style={{ ...s.row, alignItems: 'center', marginBottom: '0.5rem' }}>
              <div style={s.sectionLabel}>Members ({members.length})</div>
              {nonMembers.length > 0 && (
                <button onClick={() => setAddingMembers(v => !v)} style={s.btnGhost}>
                  {addingMembers ? 'Cancel' : '＋ Add'}
                </button>
              )}
            </div>

            {/* Add members picker */}
            {addingMembers && (
              <div style={s.addBox}>
                {nonMembers.map(u => (
                  <label key={u.username} style={s.checkRow}>
                    <input
                      type="checkbox"
                      checked={selectedToAdd.includes(u.username)}
                      onChange={() => toggleAdd(u.username)}
                      style={{ marginRight: '0.5rem' }}
                    />
                    {u.display_name || u.username}
                  </label>
                ))}
                {addError && <p style={s.errorText}>{addError}</p>}
                <button
                  onClick={handleAddMembers}
                  style={{ ...s.btnPrimary, marginTop: '0.5rem' }}
                  disabled={addLoading || !selectedToAdd.length}
                >
                  {addLoading ? 'Adding…' : `Add ${selectedToAdd.length ? `(${selectedToAdd.length})` : ''}`}
                </button>
              </div>
            )}

            {/* Members list */}
            <div style={s.memberList}>
              {members.map(username => {
                const user = allUsers.find(u => u.username === username);
                const displayName = user?.display_name || username;
                const isSelf = username === currentUser;
                const canRemove = isCreator && !isSelf;
                return (
                  <div key={username} style={s.memberRow}>
                    <div style={s.memberInfo}>
                      <span style={s.memberName}>{displayName}</span>
                      {username === group.creator && <span style={s.badge}>creator</span>}
                      {isSelf && <span style={{ ...s.badge, backgroundColor: '#e8f5e9', color: '#2e7d32' }}>you</span>}
                    </div>
                    {canRemove && (
                      <button
                        onClick={() => handleRemove(username)}
                        style={s.btnDanger}
                        disabled={removingUser === username}
                        title={`Remove ${displayName}`}
                      >
                        {removingUser === username ? '…' : 'Remove'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Error */}
          {actionError && <p style={s.errorText}>{actionError}</p>}

          {/* ── Danger Zone ── */}
          <section style={s.dangerSection}>
            {!isCreator && (
              <button onClick={handleLeave} style={s.btnLeave}>
                🚪 Leave Group
              </button>
            )}
            {isCreator && !confirmDelete && (
              <button onClick={() => setConfirmDelete(true)} style={s.btnDeleteGroup}>
                🗑 Delete Group
              </button>
            )}
            {isCreator && confirmDelete && (
              <div style={s.confirmRow}>
                <span style={s.confirmText}>Delete forever? This cannot be undone.</span>
                <button onClick={handleDelete} style={s.btnDeleteGroup}>Yes, Delete</button>
                <button onClick={() => setConfirmDelete(false)} style={s.btnGhost}>Cancel</button>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
};

const s = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(40,25,10,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { backgroundColor: '#fff', borderRadius: '12px', width: '420px', maxWidth: '95vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 32px rgba(60,40,10,0.18)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.4rem', borderBottom: '1px solid #e2d9ce' },
  title: { margin: 0, fontSize: '1rem', fontWeight: '700', color: '#3d2f1e' },
  closeBtn: { background: 'none', border: 'none', fontSize: '1rem', cursor: 'pointer', color: '#b5a898', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: { padding: '1.1rem 1.4rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' },
  section: { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  sectionLabel: { fontSize: '0.7rem', fontWeight: '700', color: '#b5a898', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.15rem' },
  row: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  input: { flex: 1, padding: '0.45rem 0.7rem', border: '1.5px solid #d6c9b7', borderRadius: '6px', fontSize: '0.9rem', outline: 'none', backgroundColor: '#faf7f4', color: '#3d2f1e' },
  groupNameDisplay: { fontSize: '1rem', fontWeight: '600', color: '#3d2f1e' },
  btnPrimary: { padding: '0.4rem 0.85rem', backgroundColor: '#8b7355', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600' },
  btnGhost: { padding: '0.4rem 0.75rem', backgroundColor: 'transparent', color: '#8a7868', border: '1px solid #d6c9b7', borderRadius: '6px', cursor: 'pointer', fontSize: '0.82rem' },
  btnDanger: { padding: '0.3rem 0.65rem', backgroundColor: '#fff', color: '#b94040', border: '1px solid #e8b0b0', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600', whiteSpace: 'nowrap' },
  addBox: { backgroundColor: '#faf7f4', border: '1px solid #e2d9ce', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.5rem' },
  checkRow: { display: 'flex', alignItems: 'center', fontSize: '0.88rem', color: '#3d2f1e', cursor: 'pointer', padding: '0.2rem 0' },
  memberList: { display: 'flex', flexDirection: 'column', gap: '0.3rem' },
  memberRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.45rem 0.7rem', backgroundColor: '#faf7f4', borderRadius: '7px', border: '1px solid #e2d9ce' },
  memberInfo: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  memberName: { fontSize: '0.88rem', color: '#3d2f1e', fontWeight: '500' },
  badge: { fontSize: '0.68rem', padding: '0.12rem 0.4rem', borderRadius: '10px', backgroundColor: '#f0ebe3', color: '#8b7355', fontWeight: '600' },
  dangerSection: { borderTop: '1px solid #e2d9ce', paddingTop: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  btnLeave: { padding: '0.5rem 0.9rem', backgroundColor: '#fff8f0', color: '#c06a10', border: '1px solid #f0cfa0', borderRadius: '7px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: '600', textAlign: 'left' },
  btnDeleteGroup: { padding: '0.5rem 0.9rem', backgroundColor: '#fff5f5', color: '#b94040', border: '1px solid #f0c0c0', borderRadius: '7px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: '600', textAlign: 'left' },
  confirmRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' },
  confirmText: { fontSize: '0.85rem', color: '#b94040', fontWeight: '500', flex: 1 },
  errorText: { color: '#b94040', fontSize: '0.8rem', margin: '0.25rem 0 0 0' }
};

export default GroupSettingsModal;
