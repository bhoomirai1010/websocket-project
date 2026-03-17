/**
 * API Service
 * Functions for communicating with the backend REST API
 */

import { API_BASE_URL } from '../utils/constants';

class ApiService {
  /**
   * Login user and get authentication token
   * @param {string} username - Username to login with
   * @returns {Promise<Object>} Login response with token
   */
  static async login(username) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username })
      });

      if (!response.ok) {
        let errorMessage = 'Login failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || `Server error: ${response.status}`;
        } catch (e) {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Login error:', error);
      // Ensure we throw a meaningful error message
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        throw new Error('Cannot connect to server. Please check if the backend is running.');
      }
      throw error;
    }
  }

  /**
   * Logout user
   * @param {string} username - Username to logout
   * @returns {Promise<Object>} Logout response
   */
  static async logout(username) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/logout?username=${username}`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error('Logout failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Get list of online users
   * @returns {Promise<string[]>} List of online usernames
   */
  static async getOnlineUsers() {
    try {
      const response = await fetch(`${API_BASE_URL}/users/online`);
      
      if (!response.ok) {
        throw new Error('Failed to get online users');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting online users:', error);
      throw error;
    }
  }

  /**
   * Get conversation messages between two users
   * @param {string} username - Current user
   * @param {string} otherUser - Other user in conversation
   * @param {number} limit - Maximum number of messages
   * @returns {Promise<Object>} Conversation messages
   */
  static async getConversationMessages(username, otherUser, limit = 50) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${username}/messages/${otherUser}?limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to get conversation messages');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting messages:', error);
      throw error;
    }
  }

  /**
   * Get all conversations for a user
   * @param {string} username - Username to get conversations for
   * @returns {Promise<Object>} User conversations
   */
  static async getUserConversations(username) {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${username}/conversations`);
      
      if (!response.ok) {
        throw new Error('Failed to get user conversations');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting conversations:', error);
      throw error;
    }
  }

  /** Create a new group */
  static async createGroup(name, creator, members) {
    const response = await fetch(`${API_BASE_URL}/groups/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, creator, members })
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || 'Failed to create group');
    }
    return await response.json();
  }

  /** Get all groups for a user */
  static async getUserGroups(username) {
    const response = await fetch(`${API_BASE_URL}/groups/${username}`);
    if (!response.ok) throw new Error('Failed to get groups');
    return await response.json();
  }

  /** Get message history for a group */
  static async getGroupMessages(groupId, limit = 50) {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}/messages?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to get group messages');
    return await response.json();
  }

  /** Rename a group */
  static async renameGroup(groupId, newName, requester) {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}/rename`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_name: newName, requester })
    });
    if (!response.ok) { const e = await response.json(); throw new Error(e.detail || 'Failed to rename group'); }
    return await response.json();
  }

  /** Add members to a group */
  static async addGroupMembers(groupId, newMembers, requester) {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}/members/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_members: newMembers, requester })
    });
    if (!response.ok) { const e = await response.json(); throw new Error(e.detail || 'Failed to add members'); }
    return await response.json();
  }

  /** Remove a member from a group (or leave) */
  static async removeGroupMember(groupId, memberToRemove, requester) {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}/members/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_to_remove: memberToRemove, requester })
    });
    if (!response.ok) { const e = await response.json(); throw new Error(e.detail || 'Failed to remove member'); }
    return await response.json();
  }

  /** Delete a group (creator only) */
  static async deleteGroup(groupId, requester) {
    const response = await fetch(`${API_BASE_URL}/groups/${groupId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requester })
    });
    if (!response.ok) { const e = await response.json(); throw new Error(e.detail || 'Failed to delete group'); }
    return await response.json();
  }

  // ── Persona / Auto-Reply ──────────────────────────────────────────────────

  /**
   * Fetch a user's persona. Returns null if not yet created (404).
   * @param {string} username
   * @returns {Promise<Object|null>}
   */
  static async getPersona(username) {
    try {
      const response = await fetch(`${API_BASE_URL}/persona/${username}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to get persona');
      const data = await response.json();
      return data.persona;
    } catch (error) {
      console.error('Error getting persona:', error);
      return null;
    }
  }

  /**
   * Create or update the persona profile for a user.
   * @param {string} username
   * @param {Object} personaData  { role, comm_style, goal, tone, interests, bio }
   * @returns {Promise<Object>}
   */
  static async savePersona(username, personaData) {
    const response = await fetch(`${API_BASE_URL}/persona/${username}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(personaData),
    });
    if (!response.ok) {
      const e = await response.json();
      throw new Error(e.detail || 'Failed to save persona');
    }
    return await response.json();
  }

  /**
   * Ask the backend to generate an AI auto-reply for `username`.
   *
   * @param {string} username           - The user whose persona drives the reply
   * @param {string|null} recipientUsername  - DM partner (null for groups)
   * @param {string|null} groupId            - Group ID (null for DMs)
   * @param {string} incomingMessage         - The message to reply to
   * @param {Object|null} incomingFile       - Optional file metadata
   * @returns {Promise<string>}              - The generated reply text
   */
  static async getAutoReply(username, recipientUsername, groupId, incomingMessage, incomingFile = null, sendTo = null) {
    const response = await fetch(`${API_BASE_URL}/persona/${username}/auto-reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient_username: recipientUsername,
        group_id: groupId,
        incoming_message: incomingMessage || '',
        incoming_file: incomingFile,
        send_to: sendTo,
      }),
    });
    if (!response.ok) {
      const e = await response.json();
      throw new Error(e.detail || 'Failed to generate auto-reply');
    }
    const data = await response.json();
    return data.reply;
  }
}

export default ApiService;