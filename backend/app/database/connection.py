"""
Database connection management
This handles connecting to MongoDB and managing the database instance
"""

import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Database:
    client: AsyncIOMotorClient = None
    database = None

# Global database instance
db = Database()

async def connect_to_mongo():
    """Create database connection"""
    try:
        # Get MongoDB URL from environment variables
        mongodb_url = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
        database_name = os.getenv("DATABASE_NAME", "chatapp")
        
        # Create MongoDB client
        db.client = AsyncIOMotorClient(mongodb_url)
        db.database = db.client[database_name]
        
        # Test the connection
        await db.client.admin.command('ping')
        print(f"✅ Connected to MongoDB: {database_name}")
        
    except Exception as e:
        print(f"❌ Could not connect to MongoDB: {e}")
        raise

async def close_mongo_connection():
    """Close database connection"""
    if db.client:
        db.client.close()
        print("🔒 Disconnected from MongoDB")

def get_database():
    """Get the database instance"""
    return db.database