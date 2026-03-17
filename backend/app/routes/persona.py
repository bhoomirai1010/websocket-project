"""
Persona API Routes
──────────────────────────────────────────────────────────────────────────────
GET  /api/persona/{username}              – fetch persona (or 404)
POST /api/persona/{username}              – create / update persona
GET  /api/persona/{username}/has-persona  – lightweight existence check
POST /api/persona/{username}/auto-reply   – generate an AI reply
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import json

from app.services.persona_service import PersonaService
from app.services.ai_service import generate_auto_reply
from app.services.message_service import MessageService
from app.services.group_service import GroupService
from app.services.websocket_manager import websocket_manager

router = APIRouter()


# ── Request / response bodies ──────────────────────────────────────────────────

class PersonaUpsertRequest(BaseModel):
    role: Optional[str] = None
    comm_style: Optional[str] = None
    goal: Optional[str] = None
    tone: Optional[str] = None
    interests: List[str] = []
    bio: Optional[str] = None


class AutoReplyRequest(BaseModel):
    """Payload the frontend sends when requesting an auto-generated reply."""
    # Who the current user is chatting with (DM) or a group_id
    recipient_username: Optional[str] = None   # set for DM
    group_id: Optional[str] = None             # set for group chat

    # The incoming message we need to reply to
    incoming_message: str = ""
    incoming_file: Optional[dict] = None       # {filename, type, size, …}

    # If set, backend will deliver the reply as a real WS message from `username` → send_to
    send_to: Optional[str] = None


# ── Helpers ────────────────────────────────────────────────────────────────────

def _persona_to_dict(p) -> dict:
    return {
        "id": p.id,
        "username": p.username,
        "display_name": p.display_name or p.username,
        "role": p.role,
        "comm_style": p.comm_style,
        "goal": p.goal,
        "tone": p.tone,
        "interests": p.interests,
        "bio": p.bio,
        "created_at": p.created_at.isoformat(),
        "updated_at": p.updated_at.isoformat(),
    }


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.get("/{username}")
async def get_persona(username: str):
    persona = await PersonaService.get_persona(username)
    if not persona:
        raise HTTPException(status_code=404, detail="Persona not found")
    # Backfill display_name if missing from older records
    if not persona.display_name:
        from app.services.auth_service import USER_DISPLAY_NAMES
        await PersonaService.create_or_update_persona(
            username, {"display_name": USER_DISPLAY_NAMES.get(username, username)}
        )
        persona = await PersonaService.get_persona(username)
    return {"persona": _persona_to_dict(persona)}


@router.get("/{username}/has-persona")
async def has_persona(username: str):
    exists = await PersonaService.has_persona(username)
    return {"username": username, "has_persona": exists}


@router.post("/{username}")
async def upsert_persona(username: str, body: PersonaUpsertRequest):
    data = body.model_dump(exclude_none=True)
    persona = await PersonaService.create_or_update_persona(username, data)
    return {"success": True, "persona": _persona_to_dict(persona)}


@router.post("/{username}/auto-reply")
async def auto_reply(username: str, body: AutoReplyRequest):
    """
    Generate an AI auto-reply for `username`.

    Steps:
      1. Load the user's persona from the database (auto-create default if missing).
      2. Fetch recent chat history (DM or group).
      3. Call the AI service with persona + history + incoming message.
      4. Return the generated reply text (and optionally push via WebSocket).
    """
    from app.services.auth_service import USER_DISPLAY_NAMES

    # 1) Persona – auto-create with defaults if user skipped onboarding
    persona = await PersonaService.get_persona(username)
    if not persona:
        default_data = {
            "display_name": USER_DISPLAY_NAMES.get(username, username),
            "role": "team member",
            "comm_style": "Casual",
            "tone": "Friendly",
            "goal": "Quick updates",
            "interests": ["General"],
        }
        persona = await PersonaService.create_or_update_persona(username, default_data)
    persona_dict = persona.model_dump()

    # 2) Chat history
    history: List[dict] = []
    try:
        if body.group_id:
            # Group context
            msgs = await GroupService.get_group_messages(body.group_id, limit=20)
            history = [
                {
                    "sender": m.sender_username,
                    "content": m.content,
                    "file": m.file,
                }
                for m in msgs
            ]
        elif body.recipient_username:
            # DM context
            msgs = await MessageService.get_conversation_messages(
                username, body.recipient_username, limit=20
            )
            history = [
                {
                    "sender": m.sender_username,
                    "content": m.content,
                    "file": m.file,
                }
                for m in msgs
            ]
    except Exception as e:
        print(f"⚠️  Could not load chat history for auto-reply: {e}")
        history = []

    # 3) Transcribe voice message if needed
    transcription: Optional[str] = None
    incoming_file = body.incoming_file
    if incoming_file:
        ftype = incoming_file.get("type") or ""
        fcat  = incoming_file.get("fileCategory") or incoming_file.get("file_category") or ""
        if fcat == "voice" or ftype.startswith("audio/"):
            audio_url = incoming_file.get("url") or incoming_file.get("data")
            fname     = incoming_file.get("name") or incoming_file.get("filename") or "voice.webm"
            if audio_url and audio_url.startswith("http"):
                from app.services.ai_service import transcribe_audio_url
                transcription = await transcribe_audio_url(audio_url, fname)
                if transcription:
                    print(f"🎙️ Using transcription for auto-reply: {transcription[:80]}")

    # 4) Generate reply
    reply_text = await generate_auto_reply(
        persona=persona_dict,
        chat_history=history,
        incoming_message=body.incoming_message,
        incoming_file=incoming_file,
        transcription=transcription,
    )

    # 4) Optionally deliver the reply as a real message from `username` → send_to
    sent = False
    if body.send_to and reply_text:
        try:
            saved = await MessageService.save_message(
                sender_username=username,
                recipient_username=body.send_to,
                content=reply_text,
            )
            ws_payload = {
                "type": "private_message",
                "data": {
                    "id": saved.id,
                    "sender_username": username,
                    "recipient_username": body.send_to,
                    "content": reply_text,
                    "timestamp": saved.timestamp.isoformat(),
                    "conversation_id": saved.conversation_id,
                    "file": None,
                }
            }
            # Push to both sides so both see the message in real-time
            for target in [username, body.send_to]:
                if target in websocket_manager.active_connections:
                    try:
                        await websocket_manager.active_connections[target].send_text(
                            json.dumps(ws_payload)
                        )
                    except Exception:
                        pass
            sent = True
            print(f"🤖 Auto-reply delivered: {username} → {body.send_to}: {reply_text[:60]}…")
        except Exception as e:
            print(f"⚠️  Could not deliver auto-reply via WS: {e}")

    return {"reply": reply_text, "sent": sent}
