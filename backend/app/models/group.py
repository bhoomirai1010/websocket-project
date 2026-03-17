"""
Group and GroupMessage data models
"""

from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel


class Group(BaseModel):
    id: Optional[str] = None
    name: str
    creator: str
    members: List[str]  # list of usernames
    created_at: datetime = datetime.now()
    last_message_at: Optional[datetime] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Team Chat",
                "creator": "User1",
                "members": ["User1", "User2", "User3"]
            }
        }


class GroupInDB(Group):
    pass  # Uses inherited id field but makes it required when creating from DB


class GroupMessage(BaseModel):
    id: Optional[str] = None
    group_id: str
    sender_username: str
    content: str
    timestamp: datetime = datetime.now()
    file: Optional[Any] = None


class GroupMessageInDB(GroupMessage):
    pass  # Uses inherited id field but makes it required when creating from DB
