/**
 * App Constants
 * Configuration values used throughout the application
 */

// API Configuration - Backend server URL
export const API_BASE_URL = 'http://localhost:8000/api';
export const WEBSOCKET_URL = 'ws://localhost:8000/api/ws/chat';

// Valid users for our chat app
export const VALID_USERS = ['User1', 'User2', 'User3'];

// WebSocket message types
export const MESSAGE_TYPES = {
  PRIVATE_MESSAGE: 'private_message',
  GROUP_MESSAGE: 'group_message',
  TYPING_INDICATOR: 'typing_indicator',  
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  ONLINE_USERS_UPDATE: 'online_users_update',
  GET_ONLINE_USERS: 'get_online_users'
};

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'chat_auth_token',
  USERNAME: 'chat_username',
  DISPLAY_NAME: 'chat_display_name'
};