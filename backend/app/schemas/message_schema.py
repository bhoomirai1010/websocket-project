"""
Message data validation schemas
These define what message data can be sent via WebSocket
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Literal, Optional

class FileData(BaseModel):
    """File metadata"""
    name: str
    type: str
    size: int
    data: str  # Base64 encoded file data

class MessageRequest(BaseModel):
    """
    Schema for sending messages via WebSocket
    - Validates message content and recipient
    """
    type: Literal["private_message"]  # Message type
    recipient_username: Literal["User1", "User2", "User3"]  # Who receives it
    content: str  # The message content
    file: Optional[FileData] = None  # Optional file attachment
    
    class Config:
        json_schema_extra = {
            "example": {
                "type": "private_message",
                "recipient_username": "User2", 
                "content": "Hello there!",
                "file": None
            }
        }

class MessageResponse(BaseModel):
    """
    Schema for message responses sent to clients
    """
    type: str
    sender_username: str
    recipient_username: str
    content: str
    timestamp: datetime
    conversation_id: str
    file: Optional[FileData] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "type": "private_message",
                "sender_username": "User1",
                "recipient_username": "User2",
                "content": "Hello there!",
                "timestamp": "2026-02-09T10:30:00Z",
                "conversation_id": "507f1f77bcf86cd799439011",
                "file": None
            }
        }

class WebSocketMessage(BaseModel):
    """
    Schema for all WebSocket messages
    """
    type: str  # Message type (user_joined, user_left, private_message, etc.)
    data: dict  # Message payload
    
    class Config:
        json_schema_extra = {
            "example": {
                "type": "user_joined",
                "data": {"username": "User1"}
            }
        }