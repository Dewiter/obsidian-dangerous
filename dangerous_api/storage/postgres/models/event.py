import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import BigInteger, ForeignKey, Identity, Index, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from dangerous_api.storage.postgres.models.base import TZ, Base


class JournalEventRow(Base):
    __tablename__ = "journal_events"
    __table_args__ = (
        Index("ix_journal_events_user_digest", "user_id", "digest", unique=True),
        Index("ix_journal_events_user_timestamp", "user_id", "timestamp"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE")
    )
    timestamp: Mapped[datetime] = mapped_column(TZ)
    event: Mapped[str] = mapped_column(String(64))
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB)
    digest: Mapped[str] = mapped_column(String(64))
    received_at: Mapped[datetime] = mapped_column(TZ, server_default=func.now())
