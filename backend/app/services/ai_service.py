"""
AI Service
Generates context-aware auto-replies using OpenRouter (OpenAI-compatible API).

Environment variables required:
    OPENROUTER_API_KEY  – your OpenRouter secret key (https://openrouter.ai/keys)
    OPENAI_MODEL        – (optional) model name, default "openai/gpt-4o-mini"

If the key is absent the service returns graceful fallback strings so the
rest of the application still works without AI configured.
"""

import os
from typing import List, Optional

# ── OpenAI client (lazy-initialised so missing key never crashes import) ──────
_client = None


def _get_client():
    global _client
    if _client is None:
        try:
            from openai import AsyncOpenAI
            api_key = os.getenv("OPENROUTER_API_KEY", "")
            if api_key:
                _client = AsyncOpenAI(
                    api_key=api_key,
                    base_url="https://openrouter.ai/api/v1",
                )
                print("✅ OpenRouter client initialised (gpt-4o-mini)")
            else:
                print("⚠️  OPENROUTER_API_KEY not set – auto-reply will use fallback mode")
        except ImportError:
            print("⚠️  openai package not installed – auto-reply disabled")
    return _client


# ── Voice transcription ────────────────────────────────────────────────────────

async def transcribe_audio_url(audio_url: str, filename: str = "voice.webm") -> Optional[str]:
    """
    Download audio from *audio_url* and transcribe it with OpenAI Whisper.
    Returns the transcription text, or None if unavailable / failed.
    """
    import httpx

    client = _get_client()
    if client is None:
        return None

    try:
        # Download the audio file
        async with httpx.AsyncClient(timeout=30) as http:
            resp = await http.get(audio_url)
            resp.raise_for_status()
            audio_bytes = resp.content

        # Determine MIME from filename
        ext = filename.rsplit(".", 1)[-1].lower()
        mime = "audio/ogg" if ext == "ogg" else "audio/webm"

        # OpenAI Whisper transcription (works via OpenRouter too)
        transcription = await client.audio.transcriptions.create(
            model="openai/whisper-1",
            file=(filename, audio_bytes, mime),
        )
        text = transcription.text.strip()
        print(f"🎙️ Transcribed voice: {text[:80]}…" if len(text) > 80 else f"🎙️ Transcribed voice: {text}")
        return text if text else None
    except Exception as e:
        print(f"⚠️  Voice transcription failed: {e}")
        return None



# ── Prompt builder ─────────────────────────────────────────────────────────────

def _build_system_prompt(persona: dict) -> str:
    """Construct a system prompt that bakes in the user's persona."""
    role = persona.get("role") or "team member"
    tone = persona.get("tone") or "friendly"
    comm_style = persona.get("comm_style") or "balanced"
    goal = persona.get("goal") or "collaborate effectively"
    interests = ", ".join(persona.get("interests") or []) or "general topics"
    bio = persona.get("bio") or ""
    # Use real display name if available, fall back to username
    display_name = persona.get("display_name") or persona.get("username", "this user")

    bio_line = f"\nExtra context about {display_name}: {bio}" if bio else ""

    return (
        f"You are an AI assistant helping {display_name} "
        f"who works as a {role}. "
        f"Their communication style is {comm_style}, their preferred reply tone is {tone}, "
        f"and their primary goal is: {goal}. "
        f"They are interested in: {interests}.{bio_line}\n\n"
        "Generate a short, natural reply (1–4 sentences) on their behalf to the most "
        "recent chat message. Match their persona exactly. "
        "Do NOT introduce yourself or add meta-commentary — just the reply text."
    )


def _format_history(messages: List[dict], current_user: str) -> List[dict]:
    """
    Convert stored chat messages into the OpenAI messages format.
    Limit to last 10 messages to keep the context window tight.
    """
    history = []
    for msg in messages[-10:]:
        sender = msg.get("sender") or msg.get("sender_username") or "unknown"
        content = msg.get("content") or ""

        # Handle file references in history
        if msg.get("file"):
            file_obj = msg["file"]
            fname = file_obj.get("filename") or file_obj.get("name") or "file"
            content = (content + f" [attached file: {fname}]").strip()

        if not content:
            continue

        role = "assistant" if sender == current_user else "user"
        history.append({"role": role, "content": f"{sender}: {content}"})

    return history


def _describe_incoming(message: str, file_data: Optional[dict], transcription: Optional[str] = None) -> str:
    """Build a short description of the incoming message + any file."""
    parts = []
    if message and message.strip():
        parts.append(message.strip())
    if file_data:
        fname = file_data.get("filename") or file_data.get("name") or "a file"
        ftype = file_data.get("type") or ""
        fcat  = file_data.get("fileCategory") or file_data.get("file_category") or ""
        if fcat == "voice" or ftype.startswith("audio/"):
            if transcription:
                parts.append(f'[sent a voice message: "{transcription}"]')
            else:
                parts.append("[sent a voice message]")
        elif "image" in ftype:
            parts.append(f"[sent an image: {fname}]")
        else:
            parts.append(f"[sent a file: {fname}]")
    return " ".join(parts) if parts else "(empty message)"


# ── Public API ─────────────────────────────────────────────────────────────────

async def generate_auto_reply(
    persona: dict,
    chat_history: List[dict],
    incoming_message: str,
    incoming_file: Optional[dict] = None,
    transcription: Optional[str] = None,
) -> str:
    """
    Generate an auto-reply for `persona["username"]` given the chat context.

    Returns:
        Generated reply string, or a safe fallback if AI is unavailable.
    """
    client = _get_client()

    if client is None:
        # Graceful fallback when OpenAI is not configured
        name = persona.get("username", "User")
        return f"[Auto-reply from {name}] Thanks for your message, I'll get back to you shortly."

    model = os.getenv("OPENAI_MODEL", "openai/gpt-4o-mini")

    system_prompt = _build_system_prompt(persona)
    history_msgs = _format_history(chat_history, persona["username"])
    incoming_text = _describe_incoming(incoming_message, incoming_file, transcription)

    # Final user turn: the message we need to reply to
    messages_payload = [
        {"role": "system", "content": system_prompt},
        *history_msgs,
        {"role": "user", "content": incoming_text},
    ]

    try:
        response = await client.chat.completions.create(
            model=model,
            messages=messages_payload,
            max_tokens=200,
            temperature=0.7,
        )
        reply = response.choices[0].message.content.strip()
        print(f"🤖 Auto-reply generated for {persona.get('username')}: {reply[:60]}…")
        return reply
    except Exception as e:
        print(f"❌ OpenAI error: {e}")
        return f"[Auto-reply] Got it, thanks for sharing!"
