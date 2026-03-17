"""
Groups API Routes
Create groups, get groups for a user, get group message history, and group management
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.services.group_service import GroupService

router = APIRouter()


class CreateGroupRequest(BaseModel):
    name: str
    creator: str
    members: List[str]


class RenameGroupRequest(BaseModel):
    new_name: str
    requester: str


class AddMembersRequest(BaseModel):
    new_members: List[str]
    requester: str


class RemoveMemberRequest(BaseModel):
    member_to_remove: str
    requester: str


class DeleteGroupRequest(BaseModel):
    requester: str


def group_to_dict(g):
    return {
        "id": g.id,
        "name": g.name,
        "creator": g.creator,
        "members": g.members,
        "created_at": g.created_at.isoformat(),
        "last_message_at": g.last_message_at.isoformat() if g.last_message_at else None
    }


@router.post("/create")
async def create_group(body: CreateGroupRequest):
    """Create a new group."""
    try:
        if not body.name.strip():
            raise HTTPException(status_code=400, detail="Group name cannot be empty")
        if not body.members:
            raise HTTPException(status_code=400, detail="Group must have at least one other member")
        group = await GroupService.create_group(
            name=body.name.strip(),
            creator=body.creator,
            members=body.members
        )
        return {"success": True, "group": group_to_dict(group)}
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error creating group: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create group: {str(e)}")


@router.patch("/{group_id}/rename")
async def rename_group(group_id: str, body: RenameGroupRequest):
    """Rename a group."""
    try:
        if not body.new_name.strip():
            raise HTTPException(status_code=400, detail="Group name cannot be empty")
        group = await GroupService.rename_group(group_id, body.new_name.strip(), body.requester)
        return {"success": True, "group": group_to_dict(group)}
    except (ValueError, PermissionError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"❌ Error renaming group: {e}")
        raise HTTPException(status_code=500, detail="Failed to rename group")


@router.post("/{group_id}/members/add")
async def add_members(group_id: str, body: AddMembersRequest):
    """Add members to a group."""
    try:
        if not body.new_members:
            raise HTTPException(status_code=400, detail="No members provided")
        group = await GroupService.add_members(group_id, body.new_members, body.requester)
        return {"success": True, "group": group_to_dict(group)}
    except (ValueError, PermissionError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"❌ Error adding members: {e}")
        raise HTTPException(status_code=500, detail="Failed to add members")


@router.post("/{group_id}/members/remove")
async def remove_member(group_id: str, body: RemoveMemberRequest):
    """Remove a member from a group (or leave)."""
    try:
        group = await GroupService.remove_member(group_id, body.member_to_remove, body.requester)
        return {"success": True, "group": group_to_dict(group)}
    except (ValueError, PermissionError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"❌ Error removing member: {e}")
        raise HTTPException(status_code=500, detail="Failed to remove member")


@router.delete("/{group_id}")
async def delete_group(group_id: str, body: DeleteGroupRequest):
    """Delete a group (creator only)."""
    try:
        await GroupService.delete_group(group_id, body.requester)
        return {"success": True, "message": "Group deleted"}
    except (ValueError, PermissionError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"❌ Error deleting group: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete group")


@router.get("/{username}")
async def get_user_groups(username: str):
    """Get all groups for a user."""
    try:
        groups = await GroupService.get_user_groups(username)
        return {"username": username, "groups": [group_to_dict(g) for g in groups]}
    except Exception as e:
        print(f"❌ Error getting groups for {username}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get groups")


@router.get("/{group_id}/messages")
async def get_group_messages(group_id: str, limit: int = 50):
    """Get message history for a group."""
    try:
        messages = await GroupService.get_group_messages(group_id, limit)
        return {
            "group_id": group_id,
            "message_count": len(messages),
            "messages": [
                {
                    "id": m.id,
                    "group_id": m.group_id,
                    "sender_username": m.sender_username,
                    "content": m.content,
                    "timestamp": m.timestamp.isoformat(),
                    "file": m.file
                }
                for m in messages
            ]
        }
    except Exception as e:
        print(f"❌ Error getting messages for group {group_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get group messages")



class CreateGroupRequest(BaseModel):
    name: str
    creator: str
    members: List[str]


@router.post("/create")
async def create_group(body: CreateGroupRequest):
    """Create a new group."""
    try:
        if not body.name.strip():
            raise HTTPException(status_code=400, detail="Group name cannot be empty")
        if not body.members:
            raise HTTPException(status_code=400, detail="Group must have at least one other member")

        group = await GroupService.create_group(
            name=body.name.strip(),
            creator=body.creator,
            members=body.members
        )
        return {
            "success": True,
            "group": {
                "id": group.id,
                "name": group.name,
                "creator": group.creator,
                "members": group.members,
                "created_at": group.created_at.isoformat()
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error creating group: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create group: {str(e)}")


@router.get("/{username}")
async def get_user_groups(username: str):
    """Get all groups for a user."""
    try:
        groups = await GroupService.get_user_groups(username)
        return {
            "username": username,
            "groups": [
                {
                    "id": g.id,
                    "name": g.name,
                    "creator": g.creator,
                    "members": g.members,
                    "created_at": g.created_at.isoformat(),
                    "last_message_at": g.last_message_at.isoformat() if g.last_message_at else None
                }
                for g in groups
            ]
        }
    except Exception as e:
        print(f"❌ Error getting groups for {username}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get groups")


@router.get("/{group_id}/messages")
async def get_group_messages(group_id: str, limit: int = 50):
    """Get message history for a group."""
    try:
        messages = await GroupService.get_group_messages(group_id, limit)
        return {
            "group_id": group_id,
            "message_count": len(messages),
            "messages": [
                {
                    "id": m.id,
                    "group_id": m.group_id,
                    "sender_username": m.sender_username,
                    "content": m.content,
                    "timestamp": m.timestamp.isoformat(),
                    "file": m.file
                }
                for m in messages
            ]
        }
    except Exception as e:
        print(f"❌ Error getting messages for group {group_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get group messages")
