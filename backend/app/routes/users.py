"""
Users API Routes
Handles user-related endpoints like getting online users
"""

from typing import List
from fastapi import APIRouter, HTTPException
from app.schemas.user_schema import UserResponse
from app.services.auth_service import AuthService
from app.services.message_service import MessageService

# Create router for user endpoints
router = APIRouter()

@router.get("/online")
async def get_online_users():
    """
    Get list of all currently online users
    
    Returns list of users with username and display_name
    """
    try:
        online_users = await AuthService.get_online_users()
        return online_users
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail="Failed to get online users"
        )

@router.get("/{username}/conversations")
async def get_user_conversations(username: str):
    """
    Get all conversations for a specific user
    
    - **username**: The user to get conversations for
    - Returns list of conversations with last message info
    """
    try:
        conversations = await MessageService.get_user_conversations(username)
        return {
            "username": username,
            "conversations": conversations
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get conversations for {username}"
        )

@router.get("/{username}/messages/{other_user}")
async def get_conversation_messages(username: str, other_user: str, limit: int = 50):
    """
    Get message history between two users
    
    - **username**: First user
    - **other_user**: Second user  
    - **limit**: Maximum number of messages to return (default: 50)
    """
    try:
        messages = await MessageService.get_conversation_messages(username, other_user, limit)
        
        # Convert messages to dict format for JSON response
        message_list = []
        for msg in messages:
            message_dict = {
                "id": msg.id,
                "sender_username": msg.sender_username,
                "recipient_username": msg.recipient_username,
                "content": msg.content,
                "timestamp": msg.timestamp.isoformat() if hasattr(msg.timestamp, 'isoformat') else str(msg.timestamp),
                "conversation_id": msg.conversation_id,
                "file": None
            }
            
            # Include file data if present
            if hasattr(msg, 'file') and msg.file:
                message_dict["file"] = msg.file.model_dump() if hasattr(msg.file, 'model_dump') else msg.file
            
            message_list.append(message_dict)
        
        return {
            "conversation_between": [username, other_user],
            "message_count": len(message_list),
            "messages": message_list
        }
        
    except Exception as e:
        import traceback
        print(f"❌ Error getting messages between {username} and {other_user}: {e}")
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get messages between {username} and {other_user}: {str(e)}"
        )