"""
Main FastAPI application entry point
This is where our web server starts and all routes are configured
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.database.connection import connect_to_mongo, close_mongo_connection
from app.routes import auth, users, websocket, files, groups, persona
from app.services.supabase_service import supabase_service

# Create the main FastAPI application
app = FastAPI(
    title="Real-time Chat API",
    description="A beginner-friendly chat application with WebSockets",
    version="1.0.0"
)

# Configure CORS to allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5174", 
        "http://localhost:5175", 
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all our API routes
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(files.router, prefix="/api/files", tags=["Files"])
app.include_router(groups.router, prefix="/api/groups", tags=["Groups"])
app.include_router(persona.router, prefix="/api/persona", tags=["Persona"])
app.include_router(websocket.router, prefix="/api/ws", tags=["WebSocket"])

# Database connection events
@app.on_event("startup")
async def startup_db_client():
    """Connect to MongoDB when the app starts"""
    await connect_to_mongo()
    
    # Check Supabase connection status
    if supabase_service.supabase:
        print("✅ Supabase service is ready")
    else:
        print("❌ Supabase service failed to initialize - check your environment variables")

@app.on_event("shutdown")
async def shutdown_db_client():
    """Close MongoDB connection when the app shuts down"""
    await close_mongo_connection()

# Health check endpoint
@app.get("/")
async def root():
    return {
        "message": "Real-time Chat API is running!",
        "supabase": "connected" if supabase_service.supabase else "disconnected"
    }