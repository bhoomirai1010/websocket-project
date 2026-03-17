/**
 * WebSocket Hook
 * Custom React hook for managing WebSocket connections and real-time messaging
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { WEBSOCKET_URL, MESSAGE_TYPES } from '../utils/constants';

export const useWebSocket = (token, username) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [groupMessages, setGroupMessages] = useState({});  // { [groupId]: [msg, ...] }
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [connectionError, setConnectionError] = useState(null);

  const websocket = useRef(null);
  const reconnectTimeout = useRef(null);

  /**
   * Handle incoming WebSocket messages
   */
  const handleIncomingMessage = useCallback((data) => {
    console.log('📨 Received message from server:', data);

    switch (data.type) {
      case MESSAGE_TYPES.PRIVATE_MESSAGE:
        // Add new message to messages list
        const messageData = data.data;
        console.log('💬 useWebSocket received PRIVATE_MESSAGE:', {
          from: messageData.sender_username,
          to: messageData.recipient_username,
          hasContent: !!messageData.content,
          hasFile: !!messageData.file,
          fileName: messageData.file?.name,
          fileSize: messageData.file?.size
        });
        setMessages(prevMessages => {
          // Deduplicate by id
          if (messageData.id && prevMessages.some(m => m.id === messageData.id)) return prevMessages;
          return [...prevMessages, {
            id: messageData.id,
            sender: messageData.sender_username,
            recipient: messageData.recipient_username,
            content: messageData.content,
            timestamp: new Date(messageData.timestamp),
            conversationId: messageData.conversation_id,
            file: messageData.file || null
          }];
        });
        break;

      case MESSAGE_TYPES.GROUP_MESSAGE: {
        const gd = data.data;
        console.log('💬 Group message received:', gd.group_id, 'from', gd.sender_username);
        setGroupMessages(prev => {
          const existing = prev[gd.group_id] || [];
          // Deduplicate by id
          if (gd.id && existing.some(m => m.id === gd.id)) return prev;
          const updated = [...existing, {
            id: gd.id,
            groupId: gd.group_id,
            groupName: gd.group_name,
            sender: gd.sender_username,
            content: gd.content,
            timestamp: new Date(gd.timestamp),
            file: gd.file || null
          }];
          return { ...prev, [gd.group_id]: updated };
        });
        break;
      }

      case MESSAGE_TYPES.USER_JOINED:
        console.log('👋 User joined:', data.data.username);
        if (data.data.online_users) {
          setOnlineUsers(data.data.online_users);
        }
        break;
        
      case MESSAGE_TYPES.USER_LEFT:  
        console.log('👋 User left:', data.data.username);
        if (data.data.online_users) {
          setOnlineUsers(data.data.online_users);
        }
        break;
        
      case MESSAGE_TYPES.ONLINE_USERS_UPDATE:
        console.log('👥 Online users updated:', data.data.online_users);
        if (data.data.online_users) {
          setOnlineUsers(data.data.online_users);
        }
        break;

      case MESSAGE_TYPES.TYPING_INDICATOR:
        // Handle typing indicators
        const { sender_username, is_typing } = data.data;
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          if (is_typing) {
            newSet.add(sender_username);
          } else {
            newSet.delete(sender_username);
          }
          return newSet;
        });
        break;

      default:
        console.log('⚠️ Unknown message type:', data.type);
    }
  }, []);

  /**
   * Send message via WebSocket
   */
  const sendMessage = useCallback((messageData) => {
    if (websocket.current && websocket.current.readyState === WebSocket.OPEN) {
      console.log('📤 sendMessage - preparing to send:', {
        type: messageData.type,
        hasContent: !!messageData.content,
        hasFile: !!messageData.file,
        fileName: messageData.file?.name,
        dataSize: messageData.file?.data
          ? `${Math.round(messageData.file.data.length / 1024)}KB`
          : messageData.file?.file_id
            ? `HTTP ref: ${messageData.file.file_id}`
            : 'N/A'
      });
      
      const jsonString = JSON.stringify(messageData);
      console.log('📤 JSON stringified, total size:', `${Math.round(jsonString.length / 1024)}KB`);
      
      websocket.current.send(jsonString);
      console.log('📤 Sent message over WebSocket');
      return true;
    } else {
      console.error('❌ WebSocket is not connected');
      return false;
    }
  }, []);

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(() => {
    if (!token || !username) {
      console.log('❌ Cannot connect: missing token or username');
      return;
    }

    // Don't create a new connection if one already exists and is open
    if (websocket.current && websocket.current.readyState === WebSocket.OPEN) {
      console.log('🔌 WebSocket already connected');
      return;
    }

    // Clean up any existing connection
    if (websocket.current) {
      websocket.current.close();
    }

    try {
      console.log('🔌 Connecting to WebSocket...'); 
      websocket.current = new WebSocket(`${WEBSOCKET_URL}?token=${token}`);

      websocket.current.onopen = () => {
        console.log('✅ WebSocket connected');
        setIsConnected(true);
        setConnectionError(null);
        
        // Request current online users list - send directly to avoid dependency issues
        if (websocket.current && websocket.current.readyState === WebSocket.OPEN) {
          websocket.current.send(JSON.stringify({
            type: MESSAGE_TYPES.GET_ONLINE_USERS
          }));
        }
      };

      websocket.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleIncomingMessage(data);
        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
        }
      };

      websocket.current.onclose = (event) => {
        console.log('🔌 WebSocket disconnected', event.code, event.reason);
        setIsConnected(false);
        
        // Code 1008 = auth rejected (expired/invalid token) → force re-login
        if (event.code === 1008) {
          console.warn('🔒 Token rejected by server – clearing session and redirecting to login');
          localStorage.clear();
          window.location.reload();
          return;
        }
        
        // Attempt to reconnect after 3 seconds (only if not a deliberate closure)
        if (event.code !== 1000) {
          reconnectTimeout.current = setTimeout(() => {
            console.log('🔄 Attempting to reconnect...');
            connect();
          }, 3000);
        }
      };

      websocket.current.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        console.error('❌ Connection details:');
        console.error('   URL:', `${WEBSOCKET_URL}?token=${token.substring(0, 20)}...`);
        console.error('   Status:', websocket.current?.readyState);
        console.error('   Make sure backend is running on port 8000');
        setConnectionError('Connection failed - is backend running on port 8000?');
      };

    } catch (error) {
      console.error('❌ Error creating WebSocket connection:', error);
      setConnectionError('Failed to create connection');
    }
  }, [token, username, handleIncomingMessage]);

  /**
   * Send private message to another user
   */
  const sendPrivateMessage = useCallback((recipientUsername, messagePayload) => {
    // Handle both old string format and new object format
    let messageData = {
      type: MESSAGE_TYPES.PRIVATE_MESSAGE,
      recipient_username: recipientUsername
    };

    // If payload is a string, use it as content (backward compatibility)
    if (typeof messagePayload === 'string') {
      messageData.content = messagePayload;
    } else {
      // If payload is an object with text and file
      messageData.content = messagePayload.text || '';
      if (messagePayload.file) {
        messageData.file = messagePayload.file;
        console.log('📨 useWebSocket sending file with message:', {
          fileName: messagePayload.file.name,
          fileSize: messagePayload.file.size,
          fileType: messagePayload.file.type
        });
      }
    }

    console.log('📤 useWebSocket.sendPrivateMessage - sending to WebSocket:', {
      recipient: recipientUsername,
      hasContent: !!messageData.content,
      hasFile: !!messageData.file,
      messageType: MESSAGE_TYPES.PRIVATE_MESSAGE
    });

    return sendMessage(messageData);
  }, [sendMessage]);

  /**
   * Send group message
   */
  const sendGroupMessage = useCallback((groupId, messagePayload) => {
    const messageData = {
      type: MESSAGE_TYPES.GROUP_MESSAGE,
      group_id: groupId,
      content: typeof messagePayload === 'string' ? messagePayload : (messagePayload.text || '')
    };
    if (typeof messagePayload === 'object' && messagePayload.file) {
      messageData.file = messagePayload.file;
    }
    return sendMessage(messageData);
  }, [sendMessage]);

  /**
   * Get messages for a group (from real-time state)
   */
  const getGroupMessagesList = useCallback((groupId) => {
    return (groupMessages[groupId] || []).slice().sort((a, b) => a.timestamp - b.timestamp);
  }, [groupMessages]);

  /**
   * Merge historical group messages into state (called after API load)
   */
  const mergeGroupMessages = useCallback((groupId, historicalMessages) => {
    setGroupMessages(prev => {
      const existing = prev[groupId] || [];
      const existingIds = new Set(existing.map(m => m.id));
      const newOnes = historicalMessages.filter(m => !existingIds.has(m.id));
      const merged = [...newOnes, ...existing].sort((a, b) => a.timestamp - b.timestamp);
      return { ...prev, [groupId]: merged };
    });
  }, []);

  /**
   * Send typing indicator
   */
  const sendTypingIndicator = useCallback((recipientUsername, isTyping) => {
    return sendMessage({
      type: MESSAGE_TYPES.TYPING_INDICATOR,
      recipient_username: recipientUsername,
      is_typing: isTyping
    });
  }, [sendMessage]);

  /**
   * Disconnect from WebSocket
   */
  const disconnect = useCallback(() => {
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
    }
    if (websocket.current && websocket.current.readyState === WebSocket.OPEN) {
      websocket.current.close(1000, 'User initiated disconnect');
    }
    websocket.current = null;
    setIsConnected(false);
  }, []);

  /**
   * Get messages for specific conversation
   */
  const getConversationMessages = useCallback((otherUsername) => {
    return messages.filter(msg => 
      (msg.sender === username && msg.recipient === otherUsername) ||
      (msg.sender === otherUsername && msg.recipient === username)
    ).sort((a, b) => a.timestamp - b.timestamp);
  }, [messages, username]);

  // Connect when hook initializes
  useEffect(() => {
    // Small delay to prevent React Strict Mode double execution issues
    const timer = setTimeout(() => {
      connect();
    }, 100);
    
    // Cleanup on unmount
    return () => {
      clearTimeout(timer);
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    messages,
    groupMessages,
    onlineUsers,
    typingUsers,
    connectionError,
    sendPrivateMessage,
    sendGroupMessage,
    sendTypingIndicator,
    getConversationMessages,
    getGroupMessagesList,
    mergeGroupMessages,
    disconnect
  };
};