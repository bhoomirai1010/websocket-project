"""
Authentication API Routes
Handles user login and logout endpoints
"""

from fastapi import APIRouter, HTTPException, status
from app.schemas.user_schema import LoginRequest, LoginResponse
from app.services.auth_service import AuthService

# Create router for authentication endpoints
router = APIRouter()

@router.post("/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """
    Login endpoint for users
    
    - **username**: Must be one of User1, User2, or User3
    - Returns JWT token for session management
    """
    try:
        # Attempt to login user
        result = await AuthService.login_user(login_data.username)
        
        return LoginResponse(
            username=result["username"],
            display_name=result["display_name"],
            token=result["token"],
            message="Login successful"
        )
        
    except ValueError as e:
        # Invalid username provided
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        # Other login errors
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Login failed"
        )

@router.post("/logout")
async def logout(username: str):
    """
    Logout endpoint for users
    
    - **username**: The user to log out
    - Updates online status in database
    """
    try:
        await AuthService.logout_user(username)
        return {"message": f"{username} logged out successfully"}
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Logout failed"
        )