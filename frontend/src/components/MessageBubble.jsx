import { useState, useEffect } from 'react';

const MessageBubble = ({ message, currentUser, currentUserDisplayName, senderDisplayName, isGroup }) => {
  const isOwn = message.sender === currentUser;
  const [fileHovered, setFileHovered] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(null);

  useEffect(() => {
    if (!previewSrc) return;
    const fn = (e) => { if (e.key === 'Escape') setPreviewSrc(null); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [previewSrc]);

  const formatTime = (ts) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  const avatarColor = (str = '') => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
    const colors = ['#d4b8b8', '#b8c8d4', '#b8d4bc', '#d4ccb8', '#c4b8d4', '#b8d4d0'];
    return colors[Math.abs(h) % colors.length];
  };

  const initials = (name = '') =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const getFileType = (f) => {
    if (!f) return null;
    if (f.fileCategory === 'voice' || f.type?.startsWith('audio/')) return 'audio';
    if (f.type?.startsWith('image/')) return 'image';
    if (f.type?.includes('pdf') || f.type?.includes('word') || f.type?.includes('text')) return 'document';
    return 'file';
  };

  const isServer = (f) => f?.file_id && !f?.data;
  const isInline = (f) => f?.data && !f?.file_id;
  const fileType = getFileType(message.file);
  const name = isOwn ? (currentUserDisplayName || currentUser) : (senderDisplayName || message.sender);

  return (
    <>
      <div style={{ ...s.row, ...(isOwn ? s.rowOwn : s.rowOther) }}>

        {/* Avatar — only for received messages */}
        {!isOwn && (
          <div style={{ ...s.avatar, backgroundColor: avatarColor(message.sender), alignSelf: 'flex-end', marginBottom: 2 }}>
            {initials(name)}
          </div>
        )}

        <div style={{ ...s.col, ...(isOwn ? s.colOwn : {}) }}>
          {/* Bubble */}
          <div style={{ ...s.bubble, ...(isOwn ? s.bubbleOwn : s.bubbleOther) }}>

            {/* Voice */}
            {fileType === 'audio' && message.file?.url && (
              <div style={s.voiceWrap}>
                <span>🎙️</span>
                <audio controls preload="metadata" style={s.audio} src={message.file.url} />
              </div>
            )}

            {/* Inline image */}
            {fileType === 'image' && isInline(message.file) && (
              <div style={s.imgWrap} onMouseEnter={() => setFileHovered(true)} onMouseLeave={() => setFileHovered(false)}>
                <img src={message.file.data} alt={message.file.name} style={s.img} onClick={() => setPreviewSrc(message.file.data)} />
                {fileHovered && (
                  <div style={s.imgActions}>
                    <a href={message.file.data} download={message.file.name} style={s.actionBtn} onClick={e => e.stopPropagation()}>📥</a>
                  </div>
                )}
              </div>
            )}

            {/* Server image */}
            {fileType === 'image' && isServer(message.file) && message.file.url && (
              <div style={s.imgWrap} onMouseEnter={() => setFileHovered(true)} onMouseLeave={() => setFileHovered(false)}>
                <img src={message.file.url} alt={message.file.name} style={s.img} onClick={() => setPreviewSrc(message.file.url)} />
                {fileHovered && (
                  <div style={s.imgActions}>
                    <a href={message.file.url} download={message.file.name} style={s.actionBtn} onClick={e => e.stopPropagation()}>📥</a>
                    <a href={message.file.url} target="_blank" rel="noopener noreferrer" style={s.actionBtn} onClick={e => e.stopPropagation()}>🔗</a>
                  </div>
                )}
              </div>
            )}

            {/* Inline doc */}
            {fileType !== 'image' && fileType !== 'audio' && isInline(message.file) && (
              <div style={s.docWrap} onMouseEnter={() => setFileHovered(true)} onMouseLeave={() => setFileHovered(false)}
                onClick={() => { const w = window.open(); w.document.write(`<iframe src="${message.file.data}" style="width:100%;height:100%;border:none"></iframe>`); }}>
                <span style={s.docIcon}>📄</span>
                <div style={s.docInfo}>
                  <div style={s.docName}>{message.file.name}</div>
                  <div style={s.docSize}>{(message.file.size / 1024).toFixed(1)} KB</div>
                  {fileHovered && (
                    <div style={s.docActions} onClick={e => e.stopPropagation()}>
                      <a href={message.file.data} download={message.file.name} style={s.actionBtn}>📥</a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Server doc */}
            {fileType !== 'image' && fileType !== 'audio' && isServer(message.file) && (
              <div style={s.docWrap} onMouseEnter={() => setFileHovered(true)} onMouseLeave={() => setFileHovered(false)}
                onClick={() => message.file.url && window.open(message.file.url, '_blank')}>
                <span style={s.docIcon}>📄</span>
                <div style={s.docInfo}>
                  <div style={s.docName}>{message.file.name}</div>
                  <div style={s.docSize}>{message.file.size ? `${(message.file.size / (1024 * 1024)).toFixed(1)} MB` : ''}</div>
                  {fileHovered && message.file.url && (
                    <div style={s.docActions} onClick={e => e.stopPropagation()}>
                      <a href={message.file.url} download={message.file.name} style={s.actionBtn}>📥</a>
                      <a href={message.file.url} target="_blank" rel="noopener noreferrer" style={s.actionBtn}>🔗</a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Text */}
            {message.content && <div style={s.text}>{message.content}</div>}
          </div>

          {/* Timestamp */}
          <div style={{ ...s.time, ...(isOwn ? s.timeOwn : s.timeOther) }}>
            {formatTime(message.timestamp)}
          </div>
        </div>

        {/* Own avatar */}
        {isOwn && (
          <div style={{ ...s.avatar, backgroundColor: avatarColor(currentUser), alignSelf: 'flex-end', marginBottom: 2 }}>
            {initials(currentUserDisplayName || currentUser)}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {previewSrc && (
        <div style={s.lightbox} onClick={() => setPreviewSrc(null)}>
          <button style={s.lbClose} onClick={() => setPreviewSrc(null)}>✕</button>
          <img src={previewSrc} alt="Preview" style={s.lbImg} onClick={e => e.stopPropagation()} />
        </div>
      )}
    </>
  );
};

const s = {
  row: { display: 'flex', alignItems: 'flex-end', gap: 8, padding: '2px 1.25rem', marginBottom: 2 },
  rowOwn: { flexDirection: 'row-reverse' },
  rowOther: { flexDirection: 'row' },
  avatar: {
    width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: '700', fontSize: '0.7rem',
  },
  col: { display: 'flex', flexDirection: 'column', maxWidth: '62%' },
  colOwn: { alignItems: 'flex-end' },
  bubble: {
    padding: '0.6rem 0.9rem', borderRadius: 16,
    fontSize: '0.875rem', lineHeight: 1.5, wordBreak: 'break-word',
  },
  bubbleOwn: {
    backgroundColor: '#e8e0d8', color: '#1e1a18',
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: '#ffffff', color: '#1e1a18',
    border: '1px solid #ece6de', borderBottomLeftRadius: 4,
  },
  text: { lineHeight: 1.5 },
  time: { fontSize: '0.67rem', color: '#b0a498', marginTop: 3 },
  timeOwn: { textAlign: 'right', paddingRight: 2 },
  timeOther: { textAlign: 'left', paddingLeft: 2 },
  voiceWrap: { display: 'flex', alignItems: 'center', gap: 6, maxWidth: 260 },
  audio: { flex: 1, height: 30, borderRadius: 16, outline: 'none' },
  imgWrap: { position: 'relative', display: 'inline-block', marginBottom: 2 },
  img: { maxWidth: 200, maxHeight: 200, borderRadius: 10, display: 'block', cursor: 'zoom-in', border: '1px solid rgba(0,0,0,0.06)' },
  imgActions: { position: 'absolute', bottom: 6, right: 6, display: 'flex', gap: 4 },
  docWrap: { display: 'flex', alignItems: 'flex-start', gap: 8, padding: '4px 0', cursor: 'pointer', minWidth: 160 },
  docIcon: { fontSize: '1.4rem', flexShrink: 0 },
  docInfo: { display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 },
  docName: { fontSize: '0.83rem', fontWeight: 600, wordBreak: 'break-word', lineHeight: 1.3 },
  docSize: { fontSize: '0.7rem', opacity: 0.6 },
  docActions: { display: 'flex', gap: 4, marginTop: 4 },
  actionBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.9rem', textDecoration: 'none', padding: '0.2rem 0.4rem',
    borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.9)',
    border: '1px solid rgba(180,155,120,0.4)', cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
  },
  lightbox: { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, cursor: 'zoom-out' },
  lbImg: { maxWidth: '92vw', maxHeight: '90vh', borderRadius: 10, objectFit: 'contain', cursor: 'default' },
  lbClose: { position: 'absolute', top: '1.2rem', right: '1.5rem', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '50%', color: '#fff', fontSize: '1rem', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
};

export default MessageBubble;