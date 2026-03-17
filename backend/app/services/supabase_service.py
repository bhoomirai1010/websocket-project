"""
Supabase File Storage Service
Handles file uploads, downloads, and management via Supabase Storage
"""

import os
import uuid
import base64
from typing import Optional, Tuple
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class SupabaseService:
    """
    Service for managing file uploads and downloads via Supabase Storage
    - Uploads files to chat-files bucket
    - Generates public URLs for file access
    - Handles file metadata and validation
    """
    
    def __init__(self):
        # Initialize Supabase client
        supabase_url = os.getenv("SUPABASE_URL")
        supabase_key = os.getenv("SUPABASE_ANON_KEY")
        
        if not supabase_url or not supabase_key:
            print("❌ Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment variables")
            self.supabase = None
            return
        
        try:
            self.supabase: Client = create_client(supabase_url, supabase_key)
            self.bucket_name = "chat-files"
            print("✅ Connected to Supabase successfully")
        except Exception as e:
            print(f"❌ Failed to connect to Supabase: {e}")
            self.supabase = None
    
    async def upload_file(
        self, 
        file_content: bytes, 
        filename: str, 
        content_type: str = "application/octet-stream"
    ) -> dict:
        """
        Upload a file to Supabase Storage
        """
        try:
            if not self.supabase:
                raise Exception("Supabase client not initialized")

            # Generate unique file ID
            file_id = str(uuid.uuid4())
            
            # Preserve file extension
            file_extension = ""
            if "." in filename:
                file_extension = "." + filename.split(".")[-1]
            
            # Create unique filename
            storage_filename = f"{file_id}{file_extension}"
            
            # Upload to Supabase Storage
            result = self.supabase.storage.from_(self.bucket_name).upload(
                path=storage_filename,
                file=file_content,
                file_options={
                    "content-type": content_type,
                    "cache-control": "3600"
                }
            )
            
            # Get public URL
            public_url_result = self.supabase.storage.from_(self.bucket_name).get_public_url(storage_filename)
            
            file_info = {
                "file_id": file_id,
                "storage_filename": storage_filename,
                "original_filename": filename,
                "content_type": content_type,
                "size": len(file_content),
                "public_url": public_url_result,
                "bucket": self.bucket_name
            }
            
            print(f"✅ File uploaded to Supabase: {filename} ({len(file_content)} bytes)")
            return file_info
            
        except Exception as e:
            print(f"❌ Supabase upload error: {e}")
            raise
    
    async def upload_base64_file(
        self, 
        base64_data: str, 
        filename: str, 
        content_type: str = "application/octet-stream"
    ) -> dict:
        """
        Upload a base64 encoded file to Supabase Storage
        """
        try:
            # Remove data URL prefix if present (data:image/png;base64,...)
            if "," in base64_data:
                base64_data = base64_data.split(",")[1]
            
            file_content = base64.b64decode(base64_data)
            
            return await self.upload_file(file_content, filename, content_type)
            
        except Exception as e:
            print(f"❌ Base64 upload error: {e}")
            raise
    
    async def delete_file(self, storage_filename: str) -> bool:
        """
        Delete a file from Supabase Storage
        """
        try:
            if not self.supabase:
                raise Exception("Supabase client not initialized")

            result = self.supabase.storage.from_(self.bucket_name).remove([storage_filename])
            print(f"✅ File deleted from Supabase: {storage_filename}")
            return True
                
        except Exception as e:
            print(f"❌ Supabase delete error: {e}")
            return False
    
    async def get_file_info(self, file_id: str) -> Optional[dict]:
        """
        Get file metadata
        """
        return None
    
    def get_public_url(self, storage_filename: str) -> str:
        """
        Get public URL for a file
        """
        if not self.supabase:
            raise Exception("Supabase client not initialized")
        return self.supabase.storage.from_(self.bucket_name).get_public_url(storage_filename)
    
    @staticmethod
    def validate_file(file_content: bytes, filename: str) -> Tuple[bool, str]:
        """
        Validate file before upload
        """
        # Maximum file size: 100MB
        MAX_FILE_SIZE = 100 * 1024 * 1024
        
        if len(file_content) > MAX_FILE_SIZE:
            return False, f"File too large. Maximum size is {MAX_FILE_SIZE // (1024*1024)}MB"
        
        if len(file_content) == 0:
            return False, "File is empty"
        
        # Check for dangerous file extensions
        dangerous_extensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.vbs', '.js']
        file_ext = os.path.splitext(filename)[1].lower()
        
        if file_ext in dangerous_extensions:
            return False, f"File type {file_ext} is not allowed"
        
        return True, ""

# Global Supabase service instance
supabase_service = SupabaseService()