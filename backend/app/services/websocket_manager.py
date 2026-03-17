"""
WebSocket Manager Service
Manages all WebSocket connections and real-time messaging
"""

import json
from typing import Dict, List
from fastapi import WebSocket
from app.services.auth_service import AuthService

class WebSocketManager:
    """
    Manages WebSocket connections for real-time chat
    - Keeps track of connected users
    - Handles message broadcasting
    - Manages user online status
    """
    
    def __init__(self):
        # Dictionary to store active connections: {username: websocket}
        self.active_connections: Dict[str, WebSocket] = {}
        
    async def connect(self, websocket: WebSocket, username: str):
        """
        Accept a new WebSocket connection
        
        Args:
            websocket: The WebSocket connection
            username: The user connecting
        """
        await websocket.accept()
        self.active_connections[username] = websocket
        
        # Send current online users list to the newly connected user
        try:
            online_users = await AuthService.get_online_users()
            welcome_message = {
                "type": "online_users_update",
                "data": {
                    "online_users": online_users
                }
            }
            await websocket.send_text(json.dumps(welcome_message))
            print(f"📨 Sent online users list to {username}: {online_users}")
        except Exception as e:
            print(f"❌ Error sending welcome message: {e}")
        
        # Notify all OTHER users that someone joined
        await self.broadcast_user_joined(username)
        print(f"✅ {username} connected. Total connections: {len(self.active_connections)}")
    
    def disconnect(self, username: str):
        """
        Remove a WebSocket connection
        
        Args:
            username: The user disconnecting
        """
        if username in self.active_connections:
            del self.active_connections[username]
            print(f"❌ {username} disconnected. Total connections: {len(self.active_connections)}")
    
    async def send_personal_message(self, message: dict, recipient: str):
        """
        Send a message to a specific user
        
        Args:
            message: The message data to send
            recipient: Username of the recipient
        """
        if recipient in self.active_connections:
            websocket = self.active_connections[recipient]
            try:
                await websocket.send_text(json.dumps(message))
                return True
            except Exception as e:
                print(f"Error sending message to {recipient}: {e}")
                # Remove broken connection
                self.disconnect(recipient)
                return False
        else:
            print(f"User {recipient} is not connected")
            return False
    
    async def broadcast_to_all(self, message: dict, exclude_user: str = None):
        """
        Send a message to all connected users
        
        Args:
            message: The message data to broadcast
            exclude_user: Username to exclude from broadcast (optional)
        """
        disconnected_users = []
        
        for username, websocket in self.active_connections.items():
            if exclude_user and username == exclude_user:
                continue
                
            try:
                await websocket.send_text(json.dumps(message))
            except Exception as e:
                print(f"Error broadcasting to {username}: {e}")
                disconnected_users.append(username)
        
        # Clean up disconnected users
        for username in disconnected_users:
            self.disconnect(username)
    
    async def broadcast_user_joined(self, username: str):
        """
        Notify all users that someone joined
        
        Args:
            username: The user who joined
        """
        # Get updated online users list
        online_users = await AuthService.get_online_users()
        
        message = {
            "type": "user_joined",
            "data": {
                "username": username,
                "online_users": online_users
            }
        }
        
        await self.broadcast_to_all(message, exclude_user=username)
    
    async def broadcast_user_left(self, username: str):
        """
        Notify all users that someone left
        
        Args:  
            username: The user who left
        """
        # Update user online status in database
        await AuthService.logout_user(username)
        
        # Get updated online users list
        online_users = await AuthService.get_online_users()
        
        message = {
            "type": "user_left",
            "data": {
                "username": username,
                "online_users": online_users
            }
        }
        
        await self.broadcast_to_all(message)
    
    def get_connected_users(self) -> List[str]:
        """
        Get list of currently connected users
        
        Returns:
            List of usernames currently connected
        """
        return list(self.active_connections.keys())
    
    def is_user_connected(self, username: str) -> bool:
        """
        Check if a user is currently connected
        
        Args:
            username: Username to check
            
        Returns:
            True if user is connected, False otherwise
        """
        return username in self.active_connections

    async def send_to_group(self, message: dict, members: list, exclude_user: str = None):
        """
        Send a message to all online members of a group.

        Args:
            message: The message data to send
            members: List of usernames in the group
            exclude_user: Optionally skip one user (e.g. sender already has optimistic UI)
        """
        for member in members:
            if exclude_user and member == exclude_user:
                continue
            await self.send_personal_message(message, member)

# Global WebSocket manager instance
websocket_manager = WebSocketManager()