"""
Database collections configuration
This defines all the MongoDB collections (tables) we'll use
"""

from app.database.connection import get_database

def get_users_collection():
    """Get users collection from database"""
    db = get_database()
    return db.users

def get_messages_collection():
    """Get messages collection from database"""
    db = get_database()
    return db.messages

def get_conversations_collection():
    """Get conversations collection from database"""
    db = get_database()
    return db.conversations

def get_groups_collection():
    """Get groups collection from database"""
    db = get_database()
    return db.groups

def get_group_messages_collection():
    """Get group_messages collection from database"""
    db = get_database()
    return db.group_messages

def get_personas_collection():
    """Get personas collection from database"""
    db = get_database()
    return db.personas