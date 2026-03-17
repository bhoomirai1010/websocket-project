/**
 * Message Input Component — UI restyled to match reference
 * All upload/voice/WebSocket logic unchanged
 */

import { useState, useRef } from 'react';

const MessageInput = ({
  onSendMessage,
  disabled,
  recipientUser,
  recipientUserDisplayName,
  onTypingStart,
  onTypingStop
}) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isUploadingVoice, setIsUploadingVoice] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const imageInputRef = useRef(null);
  const documentInputRef = useRef(null);
  const fileReaderTimeoutRef = useRef(null);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setMessage(value);
    if (value.trim() && !isTyping) { setIsTyping(true); onTypingStart && onTypingStart(); }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => { setIsTyping(false); onTypingStop && onTypingStop(); }, 1000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((message.trim() || uploadedFile) && !disabled) {
      onSendMessage({ text: message.trim(), file: uploadedFile || null });
      setMessage('');
      removeFile();
      if (isTyping) { setIsTyping(false); onTypingStop && onTypingStop(); }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); }
  };

  const WEBSOCKET_THRESHOLD = 2 * 1024 * 1024;
  const HTTP_MAX_FILE_SIZE = 500 * 1024 * 1024;

  const uploadFileViaHTTP = async (file, fileType) => {
    try {
      setIsUploadingFile(true); setUploadProgress(0);
      const formData = new FormData();
      formData.append('file', file);
      const progressInterval = setInterval(() => setUploadProgress(prev => Math.min(prev + 10, 90)), 200);
      const response = await fetch('http://127.0.0.1:8000/api/files/upload', { method: 'POST', body: formData });
      clearInterval(progressInterval);
      if (!response.ok) { const e = await response.json(); throw new Error(e.detail || 'Upload failed'); }
      const uploadedData = await response.json();
      setUploadProgress(100);
      const fileInfo = uploadedData.file;
      setUploadedFile({ name: fileInfo.filename, type: fileInfo.type, size: fileInfo.size, file_id: fileInfo.file_id, url: fileInfo.url, uploadMethod: 'http', fileCategory: fileType });
      setIsUploadingFile(false); setUploadProgress(0);
    } catch (error) {
      alert(`Upload failed: ${error.message}`);
      setIsUploadingFile(false); setUploadProgress(0);
    }
  };

  const handleFileSelect = (e, fileType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > HTTP_MAX_FILE_SIZE) { alert(`File too large (max 500MB)`); return; }
    if (fileType === 'image' && !file.type.startsWith('image/')) { alert('Please upload an image file'); return; }
    if (fileType === 'document') {
      const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
      if (!allowed.includes(file.type)) { alert('Please upload a PDF, Word, or text file'); return; }
    }
    if (file.size >= WEBSOCKET_THRESHOLD) { uploadFileViaHTTP(file, fileType); return; }
    setIsReadingFile(true);
    const reader = new FileReader();
    fileReaderTimeoutRef.current = setTimeout(() => { alert('File reading timed out.'); setIsReadingFile(false); reader.abort(); }, 30000);
    reader.onload = (event) => {
      if (fileReaderTimeoutRef.current) clearTimeout(fileReaderTimeoutRef.current);
      setUploadedFile({ name: file.name, type: file.type, size: file.size, data: event.target.result, uploadMethod: 'websocket', fileCategory: fileType });
      setIsReadingFile(false);
    };
    reader.onerror = () => { if (fileReaderTimeoutRef.current) clearTimeout(fileReaderTimeoutRef.current); alert('Error reading file'); setIsReadingFile(false); };
    reader.onabort = () => setIsReadingFile(false);
    try { reader.readAsDataURL(file); } catch (e) { alert('Error reading file.'); setIsReadingFile(false); }
  };

  const removeFile = () => {
    setUploadedFile(null); setUploadProgress(0);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (documentInputRef.current) documentInputRef.current.value = '';
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices) { alert('Audio recording not supported.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => { stream.getTracks().forEach(t => t.stop()); const blob = new Blob(audioChunksRef.current, { type: mimeType }); await uploadVoiceBlob(blob, mimeType); };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true); setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => { setRecordingSeconds(s => { if (s >= 119) { stopRecording(); return s; } return s + 1; }); }, 1000);
    } catch (err) { alert('Microphone access required for voice messages.'); }
  };

  const stopRecording = () => {
    clearInterval(recordingTimerRef.current); setIsRecording(false); setRecordingSeconds(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
  };

  const cancelRecording = () => {
    clearInterval(recordingTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') { audioChunksRef.current = []; mediaRecorderRef.current.stop(); }
    setIsRecording(false); setRecordingSeconds(0);
  };

  const uploadVoiceBlob = async (blob, mimeType) => {
    if (blob.size === 0) return;
    setIsUploadingVoice(true);
    try {
      const ext = mimeType.includes('ogg') ? 'ogg' : 'webm';
      const formData = new FormData();
      formData.append('file', blob, `voice_${Date.now()}.${ext}`);
      const response = await fetch('http://127.0.0.1:8000/api/files/upload', { method: 'POST', body: formData });
      if (!response.ok) { const err = await response.json(); throw new Error(err.detail || 'Voice upload failed'); }
      const data = await response.json();
      const fileInfo = data.file;
      onSendMessage({ text: '', file: { name: fileInfo.filename, type: fileInfo.type || mimeType, size: fileInfo.size, file_id: fileInfo.file_id, url: fileInfo.url, uploadMethod: 'http', fileCategory: 'voice' } });
    } catch (err) { alert(`Voice upload failed: ${err.message}`); }
    finally { setIsUploadingVoice(false); }
  };

  const formatRecordingTime = (secs) => `${Math.floor(secs / 60).toString().padStart(2, '0')}:${(secs % 60).toString().padStart(2, '0')}`;

  const canSend = (message.trim() || uploadedFile) && !disabled && recipientUser && !isReadingFile && !isUploadingFile;

  return (
    <div style={s.container}>
      {isRecording && (
        <div style={s.recordingBar}>
          <span style={s.recDot} />
          <span style={{ fontWeight: 500 }}>Recording {formatRecordingTime(recordingSeconds)}</span>
          <span style={{ flex: 1 }} />
          <button onClick={cancelRecording} style={s.cancelBtn}>✕ Cancel</button>
          <button onClick={stopRecording} style={s.sendRecBtn}>✔ Send</button>
        </div>
      )}
      {isUploadingVoice && <div style={s.statusBar}><span>🎙️</span><span>Uploading voice…</span></div>}
      {isReadingFile && <div style={s.statusBar}><span>⏳</span><span>Preparing file…</span></div>}
      {isUploadingFile && (
        <div style={s.statusBar}>
          <span>📤</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.82rem' }}>Uploading…</div>
            <div style={s.progressBar}><div style={{ ...s.progressFill, width: `${uploadProgress}%` }} /></div>
          </div>
          <span style={{ fontSize: '0.72rem', color: '#b5a898' }}>{uploadProgress}%</span>
        </div>
      )}
      {uploadedFile && !isReadingFile && !isUploadingFile && (
        <div style={s.filePrev}>
          {uploadedFile.fileCategory === 'image' && uploadedFile.data
            ? <img src={uploadedFile.data} alt="" style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }} />
            : <span style={{ fontSize: 20 }}>{uploadedFile.fileCategory === 'image' ? '🖼️' : '📄'}</span>
          }
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#1e1a18', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{uploadedFile.name}</div>
            <div style={{ fontSize: '0.69rem', color: '#b5a898' }}>{(uploadedFile.size / 1024).toFixed(1)} KB</div>
          </div>
          <button onClick={removeFile} style={{ background: 'none', border: 'none', color: '#b5a898', cursor: 'pointer', fontSize: 14 }}>✕</button>
        </div>
      )}

      {/* Main input pill */}
      <div style={s.pill}>
        {/* Attach */}
        <button type="button" onClick={() => documentInputRef.current?.click()} disabled={!recipientUser || isReadingFile || isUploadingFile} style={s.pillBtn} title="Attach file">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>
          </svg>
        </button>
        <input type="file" ref={documentInputRef} onChange={e => handleFileSelect(e, 'document')} accept=".pdf,.doc,.docx,.txt" style={{ display: 'none' }} />
        <input type="file" ref={imageInputRef} onChange={e => handleFileSelect(e, 'image')} accept="image/*" style={{ display: 'none' }} />

        <input
          type="text"
          value={message}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
          placeholder={!recipientUser ? 'Select a user to start chatting...' : 'Type your message here...'}
          disabled={!recipientUser}
          style={{ ...s.input, ...(!recipientUser ? { color: '#b5a898', cursor: 'not-allowed' } : {}) }}
          maxLength={500}
        />

        {/* Emoji */}
        <button type="button" style={s.pillBtn} title="Emoji">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9a8e88" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>
          </svg>
        </button>

        {/* Send */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={(!message.trim() && !uploadedFile) || disabled || !recipientUser || isReadingFile || isUploadingFile}
          style={{
            ...s.sendBtn,
            ...((!message.trim() && !uploadedFile) || disabled || !recipientUser ? s.sendBtnOff : {}),
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>

      {message.length > 400 && (
        <div style={{ fontSize: '0.68rem', color: '#b5a898', textAlign: 'right', marginTop: 3 }}>{message.length}/500</div>
      )}
    </div>
  );
};

const s = {
  container: {
    padding: '0.7rem 1.25rem',
    borderTop: '1px solid #f0ece6',
    backgroundColor: '#ffffff',
    flexShrink: 0,
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  pill: {
    display: 'flex', alignItems: 'center', gap: '0.3rem',
    backgroundColor: '#f5f2ee', borderRadius: 28,
    padding: '0.3rem 0.4rem 0.3rem 0.8rem',
    border: '1px solid #e8e2da',
  },
  pillBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    padding: '0.3rem', display: 'flex', alignItems: 'center', flexShrink: 0,
  },
  input: {
    flex: 1, border: 'none', outline: 'none',
    backgroundColor: 'transparent', fontSize: '0.875rem',
    color: '#1e1a18', fontFamily: "'Inter', system-ui, sans-serif",
    padding: '0.3rem 0.2rem',
  },
  sendBtn: {
    width: 34, height: 34, borderRadius: '50%', border: 'none',
    backgroundColor: '#a07878', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', flexShrink: 0, transition: 'background 0.15s',
  },
  sendBtnOff: { backgroundColor: '#d4ccc6', cursor: 'not-allowed' },
  statusBar: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '0.45rem 0.75rem', backgroundColor: '#faf7f4',
    borderRadius: 8, marginBottom: '0.5rem',
    border: '1px solid #e8e2da', color: '#8a7868', fontSize: '0.82rem',
  },
  progressBar: { width: '100%', height: 4, backgroundColor: '#e2d9ce', borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  progressFill: { height: '100%', backgroundColor: '#a07878', transition: 'width 0.15s' },
  filePrev: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '0.45rem 0.75rem', backgroundColor: '#faf7f4',
    borderRadius: 8, marginBottom: '0.5rem', border: '1px solid #e8e2da',
  },
  recordingBar: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '0.45rem 0.75rem', backgroundColor: '#fff5f5',
    border: '1px solid #f0c8c8', borderRadius: 8,
    marginBottom: '0.5rem', fontSize: '0.83rem', color: '#a83232',
  },
  recDot: { display: 'inline-block', width: 8, height: 8, borderRadius: '50%', backgroundColor: '#cc3333', flexShrink: 0 },
  cancelBtn: { padding: '0.2rem 0.5rem', border: '1px solid #d6c9b7', borderRadius: 4, backgroundColor: 'transparent', color: '#8a7868', fontSize: '0.75rem', cursor: 'pointer' },
  sendRecBtn: { padding: '0.2rem 0.5rem', border: 'none', borderRadius: 4, backgroundColor: '#a83232', color: '#fff', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 },
};

export default MessageInput;