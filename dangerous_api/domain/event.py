import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Any


@dataclass(frozen=True)
class JournalEvent:
    user_id: uuid.UUID
    timestamp: datetime
    event: str
    payload: dict[str, Any]
    digest: str
