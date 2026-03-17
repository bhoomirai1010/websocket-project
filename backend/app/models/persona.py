"""
User Persona data model
Stores per-user profile answers collected during onboarding.
Used by the AI auto-reply service to personalise generated responses.
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class Persona(BaseModel):
    """
    Persona collected during first-login onboarding.

    Fields map 1-to-1 with the onboarding form questions shown in the UI.
    All fields are optional so partial saves are safe.
    """
    username: str
    display_name: Optional[str] = None  # e.g. "Bhoomi Rai" – auto-populated on create

    # Q1 - Role / job function
    role: Optional[str] = None          # e.g. "Project Manager", "Developer", "Designer"

    # Q2 - Communication style preference
    comm_style: Optional[str] = None    # e.g. "Formal", "Casual", "Concise", "Detailed"

    # Q3 - Primary goal / focus in this workspace
    goal: Optional[str] = None          # e.g. "Work coordination", "Quick updates", "Deep discussions"

    # Q4 - Preferred reply tone
    tone: Optional[str] = None          # e.g. "Professional", "Friendly", "Direct", "Empathetic"

    # Q5 - Topics / domains they care about (multi-select)
    interests: List[str] = []           # e.g. ["Frontend", "Design", "Sprint planning"]

    # Q6 - Free-text "anything else" bio
    bio: Optional[str] = None

    # Metadata
    created_at: datetime = datetime.now()
    updated_at: datetime = datetime.now()


class PersonaInDB(Persona):
    """Persona as stored in MongoDB (with string id)."""
    id: str
