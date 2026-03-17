"""
File upload and management routes  
Handles large file uploads via Supabase Storage
"""

import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import RedirectResponse
from app.services.supabase_service import supabase_service
from datetime import datetime

router = APIRouter()

def verify_token(token: str) -> str:
    """Simple token verification - in production use proper JWT"""
    if not token or token == "None":
        raise HTTPException(status_code=401, detail="Invalid token")
    return token

@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload a large file via Supabase Storage
    Returns file info with public URL for referencing in messages
    
    Example usage:
    ```
    POST /api/files/upload
    Content-Type: multipart/form-data
    
    file: (binary file content)
    ```
    """
    try:
        # Read file content
        contents = await file.read()
        filename = file.filename or "unnamed_file"
        content_type = file.content_type or "application/octet-stream"
        
        # Validate file
        is_valid, error_message = supabase_service.validate_file(contents, filename)
        if not is_valid:
            raise HTTPException(status_code=400, detail=error_message)
        
        # Upload to Supabase
        file_info = await supabase_service.upload_file(
            file_content=contents,
            filename=filename,
            content_type=content_type
        )
        
        return {
            "success": True,
            "message": "File uploaded successfully",
            "file": {
                "file_id": file_info["file_id"],
                "filename": file_info["original_filename"],
                "size": file_info["size"],
                "type": file_info["content_type"],
                "url": file_info["public_url"],
                "uploaded_at": datetime.now().isoformat()
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Upload error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Upload failed: {str(e)}"
        )

@router.post("/upload-base64")
async def upload_base64_file(data: dict):
    """
    Upload a base64 encoded file via Supabase Storage
    Used for smaller files sent via WebSocket
    
    Example usage:
    ```
    POST /api/files/upload-base64
    {
        "filename": "image.jpg",
        "content_type": "image/jpeg", 
        "data": "iVBORw0KGgoAAAANSUhEUgA..."
    }
    ```
    """
    try:
        filename = data.get("filename", "unnamed_file")
        content_type = data.get("content_type", "application/octet-stream")
        base64_data = data.get("data", "")
        
        if not base64_data:
            raise HTTPException(status_code=400, detail="No file data provided")
        
        # Upload to Supabase  
        file_info = await supabase_service.upload_base64_file(
            base64_data=base64_data,
            filename=filename,
            content_type=content_type
        )
        
        return {
            "success": True,
            "message": "File uploaded successfully",
            "file": {
                "file_id": file_info["file_id"],
                "filename": file_info["original_filename"],
                "size": file_info["size"],
                "type": file_info["content_type"],
                "url": file_info["public_url"],
                "uploaded_at": datetime.now().isoformat()
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Base64 upload error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Upload failed: {str(e)}"
        )

@router.get("/url/{file_id}")
async def get_file_url(file_id: str):
    """
    Get public URL for a file by its file_id
    Note: With Supabase, files have permanent public URLs
    
    Example usage:
    ```
    GET /api/files/url/{file_id}
    ```
    """
    try:
        # In a real implementation, you'd look up the storage_filename by file_id
        # For now, we assume file_id is the storage filename
        public_url = supabase_service.get_public_url(file_id)
        
        return {
            "success": True,
            "file_id": file_id,
            "url": public_url
        }
    
    except Exception as e:
        print(f"❌ Error getting file URL: {e}")
        raise HTTPException(
            status_code=404,
            detail="File not found"
        )

@router.delete("/delete/{file_id}")
async def delete_file(file_id: str):
    """
    Delete a file from Supabase Storage
    
    Example usage:
    ```
    DELETE /api/files/delete/{file_id}
    ```
    """
    try:
        # In a real implementation, you'd look up the storage_filename by file_id
        success = await supabase_service.delete_file(file_id)
        
        if success:
            return {
                "success": True,
                "message": "File deleted successfully"
            }
        else:
            raise HTTPException(
                status_code=404,
                detail="File not found or delete failed"
            )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Delete error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Delete failed: {str(e)}"
        )
