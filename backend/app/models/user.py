"""
User data model
This defines what a user looks like in our database
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from bson import ObjectId

class User(BaseModel):
    """
    User model for our chat application
    - Only 3 users allowed: User1, User2, User3
    - Tracks online status and last seen time
    """
    id: Optional[str] = None
    username: str  # Must be one of: User1, User2, User3
    display_name: Optional[str] = None  # Real name to display in chat
    is_online: bool = False
    last_seen: Optional[datetime] = None
    created_at: datetime = datetime.now()
    
    class Config:
        # Allow using ObjectId from MongoDB
        arbitrary_types_allowed = True
        # Example of how the model looks
        json_schema_extra = {
            "example": {
                "username": "User1",
                "is_online": True,
                "last_seen": "2026-02-09T10:30:00Z",
                "created_at": "2026-02-09T09:00:00Z"
            }
        }

class UserInDB(User):
    """User model as stored in database (with ObjectId)"""
    id: str  # This will be the MongoDB ObjectId as string