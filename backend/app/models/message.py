"""
Message data model
This defines what a message looks like in our database
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel


class Message(BaseModel):
    """
    Message model for chat messages
    - Links to conversation between two users
    - Stores sender, content, and timestamp
    """
    id: Optional[str] = None
    conversation_id: str  # Which conversation this message belongs to
    sender_username: str  # Who sent the message (User1, User2, or User3)
    recipient_username: str  # Who receives the message
    content: str  # The actual message text
    timestamp: datetime = datetime.now()
    message_type: str = "text"
    file: Optional[Any] = None  # Raw file dict — can be inline (has 'data') or server-ref (has 'file_id')

    class Config:
        json_schema_extra = {
            "example": {
                "conversation_id": "507f1f77bcf86cd799439011",
                "sender_username": "User1",
                "recipient_username": "User2",
                "content": "Hello there!",
                "timestamp": "2026-02-09T10:30:00Z",
                "message_type": "text",
                "file": None
            }
        }

class MessageInDB(Message):
    """Message model as stored in database (with ObjectId)"""
    pass  # Uses inherited id field but makes it required when creating from DB