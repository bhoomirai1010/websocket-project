"""
WebSocket API Routes
Handles real-time WebSocket connections for chat messaging
"""

import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException
from app.services.websocket_manager import websocket_manager
from app.services.auth_service import AuthService
from app.services.message_service import MessageService
from app.services.group_service import GroupService
from app.schemas.message_schema import MessageRequest

# Create router for WebSocket endpoints
router = APIRouter()

@router.websocket("/chat")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    """
    WebSocket endpoint for real-time chat
    
    - **token**: JWT token for authentication (passed as query parameter)
    - Handles real-time messaging between users
    - Manages user online status and connection tracking
    """
    
    # ALWAYS accept first to avoid 403 errors
    await websocket.accept()
    print(f"✅ WebSocket connection accepted")
    
    try:
        # NOW verify authentication token after accepting
        print(f"🔑 Verifying token...")
        user_data = await AuthService.verify_token(token)
        
        if not user_data:
            print(f"❌ Token verification failed - invalid token")
            await websocket.close(code=1008, reason="Invalid authentication token")
            return
        
        username = user_data["username"]
        print(f"✅ Token verified for user: {username}")
        
        # Mark user as online in database when WebSocket connects
        await AuthService.mark_user_online(username)
        print(f"✅ Marked {username} as online in database")
        
        # Register connection in the manager
        websocket_manager.active_connections[username] = websocket
        
        # Send current online users list to the newly connected user
        try:
            online_users = await AuthService.get_online_users()
            welcome_message = {
                "type": "online_users_update",
                "data": {
                    "online_users": online_users
                }
            }
            await websocket.send_text(json.dumps(welcome_message))
            print(f"📨 Sent online users list to {username}: {online_users}")
        except Exception as e:
            print(f"❌ Error sending welcome message: {e}")
        
        # Notify all OTHER users that someone joined
        await websocket_manager.broadcast_user_joined(username)
        print(f"✅ {username} connected. Total connections: {len(websocket_manager.active_connections)}")
        
        try:
            while True:
                # Wait for messages from the client
                data = await websocket.receive_text()
                
                try:
                    # Parse incoming JSON message
                    message_data = json.loads(data)
                    print(f"📨 Received message from {username}: {message_data}")
                    
                    # Handle different message types
                    if message_data["type"] == "private_message":
                        await handle_private_message(username, message_data)
                        
                    elif message_data["type"] == "group_message":
                        await handle_group_message(username, message_data)

                    elif message_data["type"] == "typing_indicator":
                        await handle_typing_indicator(username, message_data)
                        
                    elif message_data["type"] == "get_online_users":
                        await send_online_users_list(username)
                        
                    else:
                        print(f"⚠️ Unknown message type: {message_data['type']}")
                        
                except json.JSONDecodeError:
                    print(f"❌ Invalid JSON received from {username}")
                except Exception as e:
                    print(f"❌ Error processing message from {username}: {e}")
                    import traceback
                    traceback.print_exc()
                    
        except WebSocketDisconnect:
            # User disconnected
            websocket_manager.disconnect(username)
            await websocket_manager.broadcast_user_left(username)
            print(f"🔌 {username} disconnected")
    
    except Exception as e:
        print(f"❌ WebSocket error after accepting: {e}")
        import traceback
        traceback.print_exc()
        try:
            await websocket.close(code=1011, reason=f"Server error: {str(e)}")
        except Exception as close_error:
            print(f"❌ Error closing WebSocket: {close_error}")

async def handle_private_message(sender_username: str, message_data: dict):
    """
    Handle private message between two users
    
    Args:
        sender_username: Who sent the message
        message_data: Message content and recipient info
    """
    try:
        recipient_username = message_data["recipient_username"]
        content = message_data["content"]
        file_data = message_data.get("file", None)
        
        print(f"📨 handle_private_message received:")
        print(f"   From: {sender_username}")
        print(f"   To: {recipient_username}")
        print(f"   Content: {content[:50] if content else '(empty)'}...")
        print(f"   Has file: {file_data is not None}")
        if file_data:
            print(f"   File name: {file_data.get('name', 'unknown')}")
            print(f"   File size: {file_data.get('size', '?')} bytes")
            print(f"   File type: {file_data.get('type', 'unknown')}")
        
        # Validate recipient (must be one of the 3 valid users)
        valid_users = ["User1", "User2", "User3"]
        if recipient_username not in valid_users:
            print(f"❌ Invalid recipient: {recipient_username}")
            return
            
        if sender_username == recipient_username:
            print(f"❌ User cannot send message to themselves")
            return
        
        # Save message to database
        saved_message = await MessageService.save_message(
            sender_username=sender_username,
            recipient_username=recipient_username,
            content=content,
            file_data=file_data
        )
        
        print(f"✅ Message saved with file: {saved_message.file is not None}")
        
        # Prepare message for both sender and recipient
        message_response = {
            "type": "private_message",
            "data": {
                "id": saved_message.id,
                "sender_username": sender_username,
                "recipient_username": recipient_username,
                "content": content,
                "timestamp": saved_message.timestamp.isoformat(),
                "conversation_id": saved_message.conversation_id,
                "file": file_data
            }
        }
        
        print(f"📤 Sending message response with file: {message_response['data']['file'] is not None}")
        
        # Send message to recipient
        recipient_sent = await websocket_manager.send_personal_message(
            message_response, recipient_username
        )
        
        # Send confirmation back to sender
        sender_confirmation = message_response.copy()
        sender_confirmation["data"]["status"] = "sent" if recipient_sent else "recipient_offline"
        
        print(f"✅ Message delivered: {sender_username} → {recipient_username}, file={file_data is not None}")
        
        await websocket_manager.send_personal_message(
            sender_confirmation, sender_username
        )
        
        print(f"✅ Message delivered: {sender_username} → {recipient_username}")
        
    except Exception as e:
        print(f"❌ Error handling private message: {e}")


async def handle_group_message(sender_username: str, message_data: dict):
    """
    Handle a message sent to a group.
    Saves to DB and broadcasts to all online group members.
    """
    try:
        group_id = message_data["group_id"]
        content = message_data.get("content", "")
        file_data = message_data.get("file", None)

        # Fetch group so we know the members
        group = await GroupService.get_group(group_id)
        if not group:
            print(f"❌ Group {group_id} not found")
            return

        if sender_username not in group.members:
            print(f"❌ {sender_username} is not a member of group {group_id}")
            return

        # Save message
        saved = await GroupService.save_group_message(
            group_id=group_id,
            sender_username=sender_username,
            content=content,
            file_data=file_data
        )

        # Build broadcast payload
        payload = {
            "type": "group_message",
            "data": {
                "id": saved.id,
                "group_id": group_id,
                "group_name": group.name,
                "sender_username": sender_username,
                "content": content,
                "timestamp": saved.timestamp.isoformat(),
                "file": file_data
            }
        }

        # Send to all online group members (including sender for confirmation)
        await websocket_manager.send_to_group(payload, group.members)
        print(f"📨 Group message sent: {sender_username} → '{group.name}' ({len(group.members)} members)")

    except Exception as e:
        import traceback
        print(f"❌ Error handling group message: {e}")
        traceback.print_exc()

async def handle_typing_indicator(sender_username: str, message_data: dict):
    """
    Handle typing indicator between users
    
    Args:
        sender_username: Who is typing
        message_data: Typing status and recipient info
    """
    try:
        recipient_username = message_data["recipient_username"]
        is_typing = message_data.get("is_typing", False)
        
        # Send typing indicator to recipient
        typing_message = {
            "type": "typing_indicator",
            "data": {
                "sender_username": sender_username,
                "is_typing": is_typing
            }
        }
        
        await websocket_manager.send_personal_message(typing_message, recipient_username)
        
    except Exception as e:
        print(f"❌ Error handling typing indicator: {e}")

async def send_online_users_list(username: str):
    """
    Send current online users list to a specific user
    
    Args:
        username: User to send the list to
    """
    try:
        online_users = await AuthService.get_online_users()
        
        message = {
            "type": "online_users_update",
            "data": {
                "online_users": online_users
            }
        }
        
        await websocket_manager.send_personal_message(message, username)
        
    except Exception as e:
        print(f"❌ Error sending online users list: {e}")