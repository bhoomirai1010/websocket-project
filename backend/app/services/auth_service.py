"""
Authentication Service
Handles user login, logout, and session management
"""

import os
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from app.database.collections import get_users_collection
from app.models.user import User, UserInDB
from bson import ObjectId

# JWT Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-here")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Valid users for our chat app
VALID_USERS = ["User1", "User2", "User3"]

# User display names (real names for chat display)
USER_DISPLAY_NAMES = {
    "User1": "Bhoomi Rai",
    "User2": "Divya Yadav",
    "User3": "Bhavika Melwani"
}

class AuthService:
    """
    Authentication service for managing user login/logout
    - Creates JWT tokens for sessions
    - Validates user credentials  
    - Manages online status
    """
    
    @staticmethod
    async def login_user(username: str) -> dict:
        """
        Log in a user and return session token
        
        Args:
            username: Must be one of User1, User2, User3
            
        Returns:
            Dict with user info and JWT token
        """
        # Check if username is valid
        if username not in VALID_USERS:
            raise ValueError(f"Invalid username. Must be one of: {VALID_USERS}")
        
        users_collection = get_users_collection()
        display_name = USER_DISPLAY_NAMES.get(username, username)
        
        # Find or create user in database
        user_doc = await users_collection.find_one({"username": username})
        
        if not user_doc:
            # Create new user
            new_user = User(username=username, display_name=display_name, is_online=True)
            result = await users_collection.insert_one(new_user.model_dump())
            user_id = str(result.inserted_id)
        else:
            # Update existing user to online
            user_id = str(user_doc["_id"])
            await users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"is_online": True, "display_name": display_name, "last_seen": datetime.now()}}
            )
        
        # Create JWT token
        token_data = {
            "user_id": user_id,
            "username": username,
            "display_name": display_name,
            "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        }
        token = jwt.encode(token_data, SECRET_KEY, algorithm=ALGORITHM)
        
        return {
            "username": username,
            "display_name": display_name,
            "token": token,
            "user_id": user_id
        }
    
    @staticmethod
    async def logout_user(username: str):
        """
        Log out a user and update their online status
        
        Args:
            username: The user to log out
        """
        users_collection = get_users_collection()
        
        await users_collection.update_one(
            {"username": username},
            {"$set": {"is_online": False, "last_seen": datetime.now()}}
        )
    
    @staticmethod
    async def mark_user_online(username: str):
        """
        Mark a user as online without logging in (used by WebSocket connection)
        
        Args:
            username: The user to mark as online
        """
        users_collection = get_users_collection()
        display_name = USER_DISPLAY_NAMES.get(username, username)
        
        await users_collection.update_one(
            {"username": username},
            {"$set": {"is_online": True, "display_name": display_name, "last_seen": datetime.now()}},
            upsert=True  # Create user if doesn't exist
        )
    
    @staticmethod
    async def verify_token(token: str) -> Optional[dict]:
        """
        Verify JWT token and return user data
        
        Args:
            token: JWT token to verify
            
        Returns:
            User data if token is valid, None otherwise
        """
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            username = payload.get("username")
            user_id = payload.get("user_id")
            
            if username is None or user_id is None:
                return None
                
            return {"username": username, "user_id": user_id}
            
        except JWTError:
            return None
    
    @staticmethod
    async def get_online_users() -> list:
        """
        Get list of all currently online users
        
        Returns:
            List of dicts with username and display_name for online users
        """
        users_collection = get_users_collection()
        
        online_users = await users_collection.find(
            {"is_online": True},
            {"username": 1, "display_name": 1, "_id": 0}
        ).to_list(length=None)
        
        # Return both username and display_name
        return [
            {
                "username": user["username"],
                "display_name": user.get("display_name", user["username"])
            } 
            for user in online_users
        ]