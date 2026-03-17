"""
Persona Service
CRUD operations for user persona profiles stored in MongoDB.
"""

from datetime import datetime
from typing import Optional
from app.database.collections import get_personas_collection
from app.models.persona import Persona, PersonaInDB

# Import display name map to auto-populate display_name on persona creation
from app.services.auth_service import USER_DISPLAY_NAMES


class PersonaService:

    @staticmethod
    async def get_persona(username: str) -> Optional[PersonaInDB]:
        """Return the persona for `username`, or None if not yet created."""
        col = get_personas_collection()
        doc = await col.find_one({"username": username})
        if not doc:
            return None
        d = dict(doc)
        d["id"] = str(d.pop("_id"))
        return PersonaInDB(**d)

    @staticmethod
    async def create_or_update_persona(username: str, data: dict) -> PersonaInDB:
        """
        Upsert a persona for the given user.
        `data` should contain only the fields being set (partial updates are fine).
        """
        col = get_personas_collection()

        # Always ensure display_name is stored
        if 'display_name' not in data or not data['display_name']:
            data['display_name'] = USER_DISPLAY_NAMES.get(username, username)

        now = datetime.now()
        existing = await col.find_one({"username": username})

        if existing:
            update_fields = {**data, "updated_at": now}
            await col.update_one({"username": username}, {"$set": update_fields})
            updated = await col.find_one({"username": username})
            d = dict(updated)
            d["id"] = str(d.pop("_id"))
            return PersonaInDB(**d)
        else:
            persona = Persona(username=username, created_at=now, updated_at=now, **data)
            result = await col.insert_one(persona.model_dump())
            d = persona.model_dump()
            d["id"] = str(result.inserted_id)
            return PersonaInDB(**d)

    @staticmethod
    async def has_persona(username: str) -> bool:
        """Return True if the user has completed onboarding."""
        col = get_personas_collection()
        doc = await col.find_one({"username": username}, {"_id": 1})
        return doc is not None
