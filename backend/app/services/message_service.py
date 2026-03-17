"""
Message Service
Handles message processing, storage, and conversation management
"""

from datetime import datetime
from typing import List, Optional
from bson import ObjectId
from app.database.collections import get_messages_collection, get_conversations_collection
from app.models.message import Message, MessageInDB
from app.models.conversation import Conversation, ConversationInDB

class MessageService:
    """
    Service for managing messages and conversations
    - Creates and finds conversations between users
    - Stores and retrieves messages
    - Handles message history
    """
    
    @staticmethod
    async def create_or_get_conversation(user1: str, user2: str) -> str:
        """
        Create a new conversation or get existing one between two users
        
        Args:
            user1: First user's username
            user2: Second user's username
            
        Returns:
            Conversation ID as string
        """
        conversations_collection = get_conversations_collection()
        
        # Sort usernames to ensure consistent conversation lookup
        participants = sorted([user1, user2])
        
        # Try to find existing conversation
        existing_conversation = await conversations_collection.find_one({
            "participants": participants
        })
        
        if existing_conversation:
            return str(existing_conversation["_id"])
        
        # Create new conversation
        new_conversation = Conversation(participants=participants)
        result = await conversations_collection.insert_one(new_conversation.model_dump())
        
        print(f"📝 Created new conversation between {user1} and {user2}")
        return str(result.inserted_id)
    
    @staticmethod
    async def save_message(
        sender_username: str, 
        recipient_username: str, 
        content: str,
        file_data: Optional[dict] = None
    ) -> MessageInDB:
        """
        Save a message to the database
        
        Args:
            sender_username: Who sent the message
            recipient_username: Who receives the message  
            content: The message content
            file_data: Optional file metadata (name, type, size, data)
            
        Returns:
            The saved message with database ID
        """
        messages_collection = get_messages_collection()
        conversations_collection = get_conversations_collection()
        
        # Get or create conversation
        conversation_id = await MessageService.create_or_get_conversation(
            sender_username, recipient_username
        )
        
        # Create new message
        new_message = Message(
            conversation_id=conversation_id,
            sender_username=sender_username,
            recipient_username=recipient_username,
            content=content,
            timestamp=datetime.now(),
            file=file_data
        )
        
        # Save message to database
        result = await messages_collection.insert_one(new_message.model_dump())
        
        # Update conversation's last message time
        await conversations_collection.update_one(
            {"_id": ObjectId(conversation_id)},
            {"$set": {"last_message_at": datetime.now()}}
        )
        
        # Return message with ID
        message_data = new_message.model_dump()
        message_data['id'] = str(result.inserted_id)  # Set the MongoDB ObjectId
        message_with_id = MessageInDB(**message_data)
        
        print(f"💬 Message saved: {sender_username} → {recipient_username}")
        return message_with_id
    
    @staticmethod
    async def get_conversation_messages(
        user1: str, 
        user2: str, 
        limit: int = 50
    ) -> List[MessageInDB]:
        """
        Get message history for a conversation between two users
        
        Args:
            user1: First user's username
            user2: Second user's username
            limit: Maximum number of messages to return
            
        Returns:
            List of messages in the conversation
        """
        messages_collection = get_messages_collection()
        
        # Get conversation ID
        conversation_id = await MessageService.create_or_get_conversation(user1, user2)
        
        # Get messages from database, sorted by timestamp (newest first)
        cursor = messages_collection.find(
            {"conversation_id": conversation_id}
        ).sort("timestamp", -1).limit(limit)
        
        messages = await cursor.to_list(length=None)
        
        # Convert to MessageInDB objects and reverse to get chronological order
        message_objects = []
        for msg in reversed(messages):
            # Convert MongoDB document to dict and rename _id to id
            msg_dict = dict(msg)
            msg_dict['id'] = str(msg_dict.pop("_id"))  # Convert _id to id
            message_objects.append(MessageInDB(**msg_dict))
        
        return message_objects
    
    @staticmethod
    async def get_user_conversations(username: str) -> List[dict]:
        """
        Get all conversations for a specific user
        
        Args:
            username: Username to get conversations for
            
        Returns:
            List of conversation info with last message details
        """
        conversations_collection = get_conversations_collection()
        messages_collection = get_messages_collection()
        
        # Find all conversations where user is a participant
        cursor = conversations_collection.find({
            "participants": username
        }).sort("last_message_at", -1)
        
        conversations = await cursor.to_list(length=None)
        
        result = []
        for conv in conversations:
            # Get the other participant
            other_user = None
            for participant in conv["participants"]:
                if participant != username:
                    other_user = participant
                    break
            
            # Get last message in conversation
            last_message = await messages_collection.find_one(
                {"conversation_id": str(conv["_id"])},
                sort=[("timestamp", -1)]
            )
            
            conversation_info = {
                "conversation_id": str(conv["_id"]),
                "other_user": other_user,
                "last_message_at": conv.get("last_message_at").isoformat() if conv.get("last_message_at") else None,
                "last_message_content": last_message.get("content") if last_message else None,
                "last_message_sender": last_message.get("sender_username") if last_message else None
            }
            
            result.append(conversation_info)
        
        return result