"""
Conversation data model  
This defines what a conversation looks like in our database
"""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class Conversation(BaseModel):
    """
    Conversation model for chat conversations
    - Links two users together for private messaging
    - Tracks when conversation was created and last message time
    """
    id: Optional[str] = None
    participants: List[str]  # Two usernames: e.g., ["User1", "User2"]
    created_at: datetime = datetime.now()
    last_message_at: Optional[datetime] = None
    
    class Config:
        # Example of how the model looks
        json_schema_extra = {
            "example": {
                "participants": ["User1", "User2"],
                "created_at": "2026-02-09T09:15:00Z",
                "last_message_at": "2026-02-09T10:30:00Z"
            }
        }

class ConversationInDB(Conversation):
    """Conversation model as stored in database (with ObjectId)"""
    id: str  # This will be the MongoDB ObjectId as string