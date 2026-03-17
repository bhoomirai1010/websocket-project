import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';

const ChatWindow = ({
  selectedUser, selectedUserDisplayName, selectedUserRole,
  currentUser, currentUserDisplayName, messages,
  onSendMessage, onTypingStart, onTypingStop,
  typingUsers, isConnected, selectedGroup, isGroup,
  getDisplayName, onOpenGroupSettings,
}) => {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getMessagesByDate = () => {
    const groups = [];
    let curDate = null, curGroup = [];
    messages.forEach(msg => {
      const d = new Date(msg.timestamp).toDateString();
      if (d !== curDate) {
        if (curGroup.length) groups.push({ date: curDate, messages: curGroup });
        curDate = d; curGroup = [msg];
      } else curGroup.push(msg);
    });
    if (curGroup.length) groups.push({ date: curDate, messages: curGroup });
    return groups;
  };

  const formatDateHeader = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    let label = date.toDateString() === today.toDateString() ? 'Today'
      : date.toDateString() === yesterday.toDateString() ? 'Yesterday'
      : date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const first = [...messages].filter(m => new Date(m.timestamp).toDateString() === dateString)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))[0];
    if (first) {
      const t = new Date(first.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${label}, ${t}`;
    }
    return label;
  };

  const avatarColor = (str = '') => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
    const colors = ['#d4b8b8', '#b8c8d4', '#b8d4bc', '#d4ccb8', '#c4b8d4', '#b8d4d0'];
    return colors[Math.abs(h) % colors.length];
  };

  const initials = (name = '') =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const isTyping = !isGroup && typingUsers?.has(selectedUser);
  const isActive = isGroup ? !!selectedGroup : !!selectedUser;
  const headerName = isGroup ? selectedGroup?.name : (selectedUserDisplayName || selectedUser);

  const getSenderDisplayName = (msg) => {
    if (msg.sender === currentUser) return currentUserDisplayName || currentUser;
    if (isGroup && getDisplayName) return getDisplayName(msg.sender) || msg.sender;
    return selectedUserDisplayName || msg.sender;
  };

  return (
    <div style={s.container}>
      {!isActive ? (
        <div style={s.emptyState}>
          <div style={s.emptyBox}>
            <div style={s.emptyIcon}>💬</div>
            <h2 style={s.emptyTitle}>No chat selected</h2>
            <p style={s.emptyText}>Choose a person or group from the sidebar to start chatting.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Header — matches reference exactly */}
          <div style={s.header}>
            <div style={{ ...s.headerAvatar, backgroundColor: isGroup ? '#c4b8d4' : avatarColor(selectedUser || '') }}>
              {isGroup ? '#' : initials(headerName || '')}
            </div>
            <div style={s.headerInfo}>
              <span style={s.headerName}>{headerName}</span>
              <span style={s.headerSub}>
                {isGroup
                  ? `${selectedGroup?.members?.length || 0} members`
                  : <>{selectedUserRole || 'Team Member'} <span style={s.dot}>•</span> Active now</>
                }
              </span>
            </div>
            <div style={s.headerActions}>
              {/* Phone */}
              <button style={s.iconBtn}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8 19.79 19.79 0 01.01 1.18 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
                </svg>
              </button>
              {/* Video */}
              <button style={s.iconBtn}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="23 7 16 12 23 17 23 7"/>
                  <rect x="1" y="5" width="15" height="14" rx="2"/>
                </svg>
              </button>
              {/* More */}
              <button style={s.iconBtn} onClick={isGroup ? onOpenGroupSettings : undefined}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="5" r="1.2" fill="#9a8e88"/>
                  <circle cx="12" cy="12" r="1.2" fill="#9a8e88"/>
                  <circle cx="12" cy="19" r="1.2" fill="#9a8e88"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div style={s.messagesArea}>
            {messages.length === 0 ? (
              <div style={s.noMsg}>
                <p>{isGroup ? `No messages yet in #${selectedGroup.name}` : 'Say hello! 👋'}</p>
              </div>
            ) : (
              <div style={s.messagesList}>
                {getMessagesByDate().map((group, gi) => (
                  <div key={gi}>
                    <div style={s.dateLine}>{formatDateHeader(group.date)}</div>
                    {group.messages.map((msg, i) => (
                      <MessageBubble
                        key={msg.id || i}
                        message={msg}
                        currentUser={currentUser}
                        currentUserDisplayName={currentUserDisplayName}
                        senderDisplayName={getSenderDisplayName(msg)}
                        isGroup={isGroup}
                      />
                    ))}
                  </div>
                ))}
                {isTyping && (
                  <div style={s.typingWrap}>
                    <div style={s.typingBubble}>
                      {selectedUserDisplayName || selectedUser} is typing<span style={{ marginLeft: 3 }}>...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <MessageInput
            onSendMessage={onSendMessage}
            disabled={!isConnected}
            recipientUser={isGroup ? selectedGroup?.id : selectedUser}
            recipientUserDisplayName={isGroup ? selectedGroup?.name : selectedUserDisplayName}
            onTypingStart={isGroup ? null : onTypingStart}
            onTypingStop={isGroup ? null : onTypingStop}
          />
        </>
      )}
    </div>
  );
};

const s = {
  container: {
    flex: 1, display: 'flex', flexDirection: 'column',
    maxHeight: '100%', overflow: 'hidden', backgroundColor: '#ffffff',
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  emptyState: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#faf7f4' },
  emptyBox: { textAlign: 'center', maxWidth: 300, padding: '2.5rem 2rem', backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e8e2da' },
  emptyIcon: { fontSize: '2rem', padding: '0.8rem', backgroundColor: '#f5f0eb', borderRadius: '50%', display: 'inline-block' },
  emptyTitle: { fontSize: '1rem', fontWeight: 600, color: '#2d2826', margin: '0.75rem 0 0.4rem' },
  emptyText: { fontSize: '0.83rem', color: '#9a8e88', lineHeight: 1.6, margin: 0 },
  header: {
    display: 'flex', alignItems: 'center', gap: '0.75rem',
    padding: '0.7rem 1.25rem', borderBottom: '1px solid #f0ece6',
    backgroundColor: '#ffffff', flexShrink: 0,
  },
  headerAvatar: {
    width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: '700', fontSize: '0.82rem',
  },
  headerInfo: { flex: 1, display: 'flex', flexDirection: 'column' },
  headerName: { fontSize: '0.93rem', fontWeight: '700', color: '#1e1a18' },
  headerSub: { fontSize: '0.73rem', color: '#9a8e88', marginTop: 1, display: 'flex', alignItems: 'center', gap: 4 },
  dot: { color: '#c0b4aa' },
  headerActions: { display: 'flex', alignItems: 'center', gap: '0.1rem' },
  iconBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    padding: '0.4rem', borderRadius: 7,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  messagesArea: { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', backgroundColor: '#faf7f4' },
  noMsg: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b5a898', fontSize: '0.85rem' },
  messagesList: { flex: 1, overflowY: 'auto', padding: '1rem 0' },
  dateLine: { textAlign: 'center', margin: '14px 0 8px', fontSize: '0.69rem', color: '#b5a898', fontWeight: 500, letterSpacing: '0.03em' },
  typingWrap: { display: 'flex', justifyContent: 'flex-start', padding: '0 1.25rem', marginBottom: '0.4rem' },
  typingBubble: { backgroundColor: '#ede5d8', color: '#8a7868', padding: '0.4rem 0.75rem', borderRadius: 14, fontSize: '0.76rem' },
};

export default ChatWindow;