"""
User data validation schemas
These define what data the frontend can send to the backend
"""

from pydantic import BaseModel, validator
from typing import Literal

class LoginRequest(BaseModel):
    """
    Schema for user login requests
    - Only allows the 3 predefined users
    """
    username: Literal["User1", "User2", "User3"]  # Only these 3 users allowed
    
    class Config:
        json_schema_extra = {
            "example": {
                "username": "User1"
            }
        }

class LoginResponse(BaseModel):
    """
    Schema for login response
    - Returns user info and session token
    """
    username: str
    display_name: str
    token: str
    message: str
    
    class Config:
        json_schema_extra = {
            "example": {
                "username": "User1",
                "display_name": "Bhoomi Rai",
                "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
                "message": "Login successful"
            }
        }

class UserResponse(BaseModel):
    """
    Schema for user information responses
    """
    username: str
    is_online: bool
    
    class Config:
        json_schema_extra = {
            "example": {
                "username": "User1", 
                "is_online": True
            }
        }