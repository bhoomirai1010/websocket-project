import { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import UserList from '../components/UserList';
import ChatWindow from '../components/ChatWindow';
import CreateGroupModal from '../components/CreateGroupModal';
import GroupSettingsModal from '../components/GroupSettingsModal';
import OnboardingModal from '../components/OnboardingModal';
import ApiService from '../services/api';
import { STORAGE_KEYS } from '../utils/constants';

const ChatPage = ({ username, displayName, token, onLogout }) => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [groupChatMessages, setGroupChatMessages] = useState([]);
  const [onlineUsersList, setOnlineUsersList] = useState([]);
  const [groups, setGroups] = useState([]);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [persona, setPersona] = useState(null);
  const [autoReplying, setAutoReplying] = useState(false);

  const getDisplayNameForUser = (uname) => {
    const user = onlineUsersList.find(u => u.username === uname);
    return user ? user.display_name : uname;
  };

  useEffect(() => { document.title = `Chat - ${username}`; }, [username]);

  useEffect(() => {
    ApiService.getOnlineUsers()
      .then(r => setOnlineUsersList(r || []))
      .catch(e => console.error('Failed to fetch online users:', e));
    loadUserGroups();
  }, []);

  useEffect(() => {
    ApiService.getPersona(username).then(p => {
      if (p) setPersona(p);
      else setShowOnboarding(true);
    });
  }, [username]);

  const loadUserGroups = async () => {
    try {
      const r = await ApiService.getUserGroups(username);
      setGroups(r.groups || []);
    } catch (e) { console.error('Failed to fetch groups:', e); }
  };

  const {
    isConnected, messages, groupMessages, onlineUsers, typingUsers,
    connectionError, sendPrivateMessage, sendGroupMessage, sendTypingIndicator,
    getConversationMessages, getGroupMessagesList, mergeGroupMessages,
  } = useWebSocket(token, username);

  useEffect(() => { if (onlineUsers.length > 0) setOnlineUsersList(onlineUsers); }, [onlineUsers]);
  useEffect(() => { if (selectedUser) loadConversationHistory(); }, [selectedUser]);
  useEffect(() => { if (selectedUser) setConversationMessages(getConversationMessages(selectedUser)); }, [messages, selectedUser, getConversationMessages]);
  useEffect(() => { if (selectedGroup) loadGroupHistory(selectedGroup.id); }, [selectedGroup]);
  useEffect(() => { if (selectedGroup) setGroupChatMessages(getGroupMessagesList(selectedGroup.id)); }, [groupMessages, selectedGroup, getGroupMessagesList]);

  const loadConversationHistory = async () => {
    if (!selectedUser) return;
    try {
      const response = await ApiService.getConversationMessages(username, selectedUser);
      const historical = response.messages.map(msg => ({
        id: msg.id, sender: msg.sender_username, recipient: msg.recipient_username,
        content: msg.content, timestamp: new Date(msg.timestamp),
        conversationId: msg.conversation_id || 'unknown', file: msg.file || null,
      }));
      const current = getConversationMessages(selectedUser);
      const all = [...historical, ...current];
      const unique = all.filter((m, i, s) => i === s.findIndex(x => x.id === m.id));
      unique.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      setConversationMessages(unique);
    } catch (e) { console.error('Failed to load conversation history:', e); }
  };

  const loadGroupHistory = async (groupId) => {
    try {
      const r = await ApiService.getGroupMessages(groupId);
      const historical = r.messages.map(m => ({
        id: m.id, groupId: m.group_id, sender: m.sender_username,
        content: m.content, timestamp: new Date(m.timestamp), file: m.file || null,
      }));
      mergeGroupMessages(groupId, historical);
    } catch (e) { console.error('Failed to load group history:', e); }
  };

  const handleOnboardingComplete = async (answers) => {
    await ApiService.savePersona(username, answers);
    const saved = await ApiService.getPersona(username);
    setPersona(saved);
    setShowOnboarding(false);
  };

  const handleSendMessage = async (messagePayload) => {
    const content = typeof messagePayload === 'string' ? messagePayload : (messagePayload.text || '');
    const file = typeof messagePayload === 'object' ? messagePayload.file : null;
    if (selectedGroup) {
      if ((content && content.trim()) || file) sendGroupMessage(selectedGroup.id, { text: content, file });
      return;
    }
    if (selectedUser) {
      if ((content && content.trim()) || file) {
        sendPrivateMessage(selectedUser, { text: content || '', file });
        if (autoReplyEnabled && !autoReplying) {
          setAutoReplying(true);
          setTimeout(async () => {
            try { await ApiService.getAutoReply(selectedUser, username, null, content || '', file || null, username); }
            catch (e) { console.warn('Auto-reply failed:', e.message); }
            finally { setAutoReplying(false); }
          }, 1000 + Math.random() * 1500);
        }
      }
    }
  };

  const handleTypingStart = () => { if (selectedUser) sendTypingIndicator(selectedUser, true); };
  const handleTypingStop = () => { if (selectedUser) sendTypingIndicator(selectedUser, false); };

  const handleCreateGroup = async (groupName, members) => {
    const result = await ApiService.createGroup(groupName, username, members);
    const newGroup = result.group;
    setGroups(prev => [newGroup, ...prev]);
    setSelectedGroup(newGroup);
    setSelectedUser(null);
    return newGroup;
  };

  const handleRenameGroup = async (newName) => {
    const result = await ApiService.renameGroup(selectedGroup.id, newName, username);
    const updated = result.group;
    setSelectedGroup(updated);
    setGroups(prev => prev.map(g => g.id === updated.id ? updated : g));
  };

  const handleAddGroupMembers = async (newMembers) => {
    const result = await ApiService.addGroupMembers(selectedGroup.id, newMembers, username);
    const updated = result.group;
    setSelectedGroup(updated);
    setGroups(prev => prev.map(g => g.id === updated.id ? updated : g));
  };

  const handleRemoveGroupMember = async (memberUsername) => {
    const result = await ApiService.removeGroupMember(selectedGroup.id, memberUsername, username);
    const updated = result.group;
    setSelectedGroup(updated);
    setGroups(prev => prev.map(g => g.id === updated.id ? updated : g));
  };

  const handleLeaveGroup = async () => {
    await ApiService.removeGroupMember(selectedGroup.id, username, username);
    setGroups(prev => prev.filter(g => g.id !== selectedGroup.id));
    setSelectedGroup(null); setGroupChatMessages([]);
  };

  const handleDeleteGroup = async () => {
    await ApiService.deleteGroup(selectedGroup.id, username);
    setGroups(prev => prev.filter(g => g.id !== selectedGroup.id));
    setSelectedGroup(null); setGroupChatMessages([]);
  };

  const handleGroupSelect = (group) => {
    setSelectedGroup(group);
    if (group) { setSelectedUser(null); setGroupChatMessages(getGroupMessagesList(group.id)); }
  };

  const handleUserSelect = (uname) => {
    setSelectedUser(uname);
    if (uname) setSelectedGroup(null);
  };

  const handleLogout = async () => {
    try {
      await ApiService.logout(username);
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USERNAME);
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
      localStorage.clear();
      onLogout();
    }
  };

  if (connectionError) {
    return (
      <div style={s.errorScreen}>
        <div style={s.errorContent}>
          <h2>❌ Connection Error</h2>
          <p>{connectionError}</p>
          <button onClick={() => window.location.reload()} style={s.retryButton}>Retry Connection</button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      {/* Top Header */}
      <div style={s.header}>
        <div style={s.headerLeft}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="1.8">
            <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          <span style={s.appName}>Chat</span>
        </div>
        <div style={s.headerRight}>
          <span style={s.signedInText}>Signed in as {displayName || username}</span>
          <div style={s.toggleWrap}>
            <span style={s.toggleLabel}>Auto-Reply</span>
            <div
              onClick={() => setAutoReplyEnabled(v => !v)}
              style={{ ...s.toggle, backgroundColor: autoReplyEnabled ? '#a07878' : '#d8d0c8' }}
            >
              <div style={{ ...s.toggleThumb, transform: autoReplyEnabled ? 'translateX(18px)' : 'translateX(2px)' }} />
            </div>
          </div>
          <button onClick={handleLogout} style={s.signOutBtn}>Sign Out</button>
        </div>
      </div>

      {/* Body */}
      <div style={s.body}>
        <UserList
          onlineUsers={onlineUsersList}
          currentUser={username}
          currentUserDisplayName={displayName}
          selectedUser={selectedUser}
          onUserSelect={handleUserSelect}
          groups={groups}
          selectedGroup={selectedGroup}
          onGroupSelect={handleGroupSelect}
          onCreateGroup={() => setShowCreateGroupModal(true)}
        />
        <ChatWindow
          selectedUser={selectedGroup ? null : selectedUser}
          selectedUserDisplayName={selectedGroup ? null : getDisplayNameForUser(selectedUser)}
          selectedUserRole={selectedGroup ? null : onlineUsersList.find(u => u.username === selectedUser)?.role}
          currentUser={username}
          currentUserDisplayName={displayName}
          messages={selectedGroup ? groupChatMessages : conversationMessages}
          onSendMessage={handleSendMessage}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
          typingUsers={typingUsers}
          isConnected={isConnected}
          selectedGroup={selectedGroup}
          isGroup={!!selectedGroup}
          getDisplayName={getDisplayNameForUser}
          onOpenGroupSettings={() => setShowGroupSettings(true)}
        />
      </div>

      {showOnboarding && (
        <OnboardingModal username={displayName || username} onComplete={handleOnboardingComplete} onClose={() => setShowOnboarding(false)} />
      )}
      {showCreateGroupModal && (
        <CreateGroupModal currentUser={username} allUsers={onlineUsersList.filter(u => u.username !== username)} onCreateGroup={handleCreateGroup} onClose={() => setShowCreateGroupModal(false)} />
      )}
      {showGroupSettings && selectedGroup && (
        <GroupSettingsModal group={selectedGroup} currentUser={username} allUsers={onlineUsersList} onRename={handleRenameGroup} onAddMembers={handleAddGroupMembers} onRemoveMember={handleRemoveGroupMember} onLeave={handleLeaveGroup} onDelete={handleDeleteGroup} onClose={() => setShowGroupSettings(false)} />
      )}
    </div>
  );
};

const s = {
  page: {
    height: '100vh', display: 'flex', flexDirection: 'column',
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    backgroundColor: '#f0ece6',
  },
  header: {
    height: 50, display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', padding: '0 1.5rem',
    backgroundColor: '#ffffff', borderBottom: '1px solid #e8e2da',
    flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '0.5rem' },
  appName: { fontSize: '1rem', fontWeight: '700', color: '#1e1a18', letterSpacing: '-0.01em' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '1.25rem' },
  signedInText: { fontSize: '0.78rem', color: '#9a8e88' },
  toggleWrap: { display: 'flex', alignItems: 'center', gap: '0.45rem' },
  toggleLabel: { fontSize: '0.78rem', fontWeight: '500', color: '#2d2826' },
  toggle: {
    width: 38, height: 20, borderRadius: 10, cursor: 'pointer',
    position: 'relative', transition: 'background 0.2s', flexShrink: 0,
  },
  toggleThumb: {
    position: 'absolute', top: 2, width: 16, height: 16,
    borderRadius: '50%', backgroundColor: '#fff',
    transition: 'transform 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
  },
  signOutBtn: {
    fontSize: '0.78rem', fontWeight: '500', color: '#6b5a50',
    backgroundColor: 'transparent', border: '1px solid #d8d0c8',
    borderRadius: 6, padding: '0.32rem 0.8rem', cursor: 'pointer',
  },
  body: { display: 'flex', flex: 1, overflow: 'hidden' },
  errorScreen: { height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0ece6' },
  errorContent: { textAlign: 'center', backgroundColor: '#fff', padding: '2rem', borderRadius: 12, border: '1px solid #e8e2da' },
  retryButton: { backgroundColor: '#a07878', color: '#fff', border: 'none', padding: '0.6rem 1.4rem', borderRadius: 8, cursor: 'pointer', marginTop: '1rem', fontSize: '0.9rem', fontWeight: 600 },
};

export default ChatPage;