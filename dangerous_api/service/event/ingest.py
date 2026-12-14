import hashlib
import json
import uuid
from datetime import datetime
from typing import Any, Protocol

from dangerous_api.domain.event import JournalEvent


class EventRepository(Protocol):
    async def add_many(self, events: list[JournalEvent]) -> int: ...


class IngestEvents:
    def __init__(self, repo: EventRepository):
        self.repo = repo

    async def __call__(self, user_id: uuid.UUID, payloads: list[dict[str, Any]]) -> int:
        events = {}
        for payload in payloads:
            canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
            digest = hashlib.sha256(canonical.encode()).hexdigest()
            events[digest] = JournalEvent(
                user_id=user_id,
                timestamp=datetime.fromisoformat(payload["timestamp"]),
                event=payload["event"],
                payload=payload,
                digest=digest,
            )
        if not events:
            return 0
        return await self.repo.add_many(list(events.values()))
