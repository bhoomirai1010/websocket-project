"""
Group Service
Handles group creation, membership, and group message flow
"""

from datetime import datetime
from typing import List, Optional
from bson import ObjectId
from app.database.collections import get_groups_collection, get_group_messages_collection
from app.models.group import Group, GroupInDB, GroupMessage, GroupMessageInDB


class GroupService:

    @staticmethod
    async def create_group(name: str, creator: str, members: List[str]) -> GroupInDB:
        """Create a new group. Creator is automatically included in members."""
        groups_collection = get_groups_collection()

        # Ensure creator is in members
        all_members = list(set([creator] + members))

        new_group = Group(
            name=name,
            creator=creator,
            members=all_members,
            created_at=datetime.now()
        )
        result = await groups_collection.insert_one(new_group.model_dump())
        group_id = str(result.inserted_id)
        print(f"✅ Group '{name}' created by {creator} with members {all_members}")
        group_data = new_group.model_dump()
        group_data['id'] = group_id
        return GroupInDB(**group_data)

    @staticmethod
    async def get_user_groups(username: str) -> List[GroupInDB]:
        """Get all groups where username is a member."""
        groups_collection = get_groups_collection()
        cursor = groups_collection.find({"members": username}).sort("last_message_at", -1)
        groups = await cursor.to_list(length=None)
        result = []
        for g in groups:
            d = dict(g)
            d["id"] = str(d.pop("_id"))
            result.append(GroupInDB(**d))
        return result

    @staticmethod
    async def get_group(group_id: str) -> Optional[GroupInDB]:
        """Get a single group by id."""
        groups_collection = get_groups_collection()
        doc = await groups_collection.find_one({"_id": ObjectId(group_id)})
        if not doc:
            return None
        d = dict(doc)
        d["id"] = str(d.pop("_id"))
        return GroupInDB(**d)

    @staticmethod
    async def save_group_message(
        group_id: str,
        sender_username: str,
        content: str,
        file_data=None
    ) -> GroupMessageInDB:
        """Save a group message to the database."""
        msgs_collection = get_group_messages_collection()
        groups_collection = get_groups_collection()

        new_msg = GroupMessage(
            group_id=group_id,
            sender_username=sender_username,
            content=content,
            timestamp=datetime.now(),
            file=file_data
        )
        result = await msgs_collection.insert_one(new_msg.model_dump())

        # Update group's last_message_at
        await groups_collection.update_one(
            {"_id": ObjectId(group_id)},
            {"$set": {"last_message_at": datetime.now()}}
        )

        # Return message with ID
        message_data = new_msg.model_dump()
        message_data['id'] = str(result.inserted_id)
        return GroupMessageInDB(**message_data)

    @staticmethod
    async def rename_group(group_id: str, new_name: str, requester: str) -> GroupInDB:
        """Rename a group. Any member may rename."""
        groups_collection = get_groups_collection()
        doc = await groups_collection.find_one({"_id": ObjectId(group_id)})
        if not doc:
            raise ValueError("Group not found")
        if requester not in doc["members"]:
            raise PermissionError("Not a member of this group")
        await groups_collection.update_one(
            {"_id": ObjectId(group_id)},
            {"$set": {"name": new_name}}
        )
        doc["name"] = new_name
        d = dict(doc)
        d["id"] = str(d.pop("_id"))
        return GroupInDB(**d)

    @staticmethod
    async def add_members(group_id: str, new_members: List[str], requester: str) -> GroupInDB:
        """Add members to a group."""
        groups_collection = get_groups_collection()
        doc = await groups_collection.find_one({"_id": ObjectId(group_id)})
        if not doc:
            raise ValueError("Group not found")
        if requester not in doc["members"]:
            raise PermissionError("Not a member of this group")
        updated_members = list(set(doc["members"] + new_members))
        await groups_collection.update_one(
            {"_id": ObjectId(group_id)},
            {"$set": {"members": updated_members}}
        )
        doc["members"] = updated_members
        d = dict(doc)
        d["id"] = str(d.pop("_id"))
        return GroupInDB(**d)

    @staticmethod
    async def remove_member(group_id: str, member_to_remove: str, requester: str) -> GroupInDB:
        """Remove a member from a group. Creator can remove anyone; others can only remove themselves (leave)."""
        groups_collection = get_groups_collection()
        doc = await groups_collection.find_one({"_id": ObjectId(group_id)})
        if not doc:
            raise ValueError("Group not found")
        if requester not in doc["members"]:
            raise PermissionError("Not a member of this group")
        # Only creator can kick others; anyone can leave themselves
        if member_to_remove != requester and doc["creator"] != requester:
            raise PermissionError("Only the group creator can remove other members")
        updated_members = [m for m in doc["members"] if m != member_to_remove]
        if not updated_members:
            raise ValueError("Cannot remove the last member")
        await groups_collection.update_one(
            {"_id": ObjectId(group_id)},
            {"$set": {"members": updated_members}}
        )
        doc["members"] = updated_members
        d = dict(doc)
        d["id"] = str(d.pop("_id"))
        return GroupInDB(**d)

    @staticmethod
    async def delete_group(group_id: str, requester: str) -> bool:
        """Delete a group. Only the creator can delete."""
        groups_collection = get_groups_collection()
        msgs_collection = get_group_messages_collection()
        doc = await groups_collection.find_one({"_id": ObjectId(group_id)})
        if not doc:
            raise ValueError("Group not found")
        if doc["creator"] != requester:
            raise PermissionError("Only the group creator can delete this group")
        await groups_collection.delete_one({"_id": ObjectId(group_id)})
        await msgs_collection.delete_many({"group_id": group_id})
        print(f"🗑️ Group {group_id} deleted by {requester}")
        return True

    @staticmethod
    async def get_group_messages(group_id: str, limit: int = 50) -> List[GroupMessageInDB]:
        """Get message history for a group."""
        msgs_collection = get_group_messages_collection()
        cursor = msgs_collection.find(
            {"group_id": group_id}
        ).sort("timestamp", -1).limit(limit)
        msgs = await cursor.to_list(length=None)

        result = []
        for m in reversed(msgs):
            d = dict(m)
            d["id"] = str(d.pop("_id"))
            result.append(GroupMessageInDB(**d))
        return result
