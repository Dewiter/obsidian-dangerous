from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from dangerous_api.domain.event import JournalEvent
from dangerous_api.storage.postgres.models import JournalEventRow


class SqlEventRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def add_many(self, events: list[JournalEvent]) -> int:
        statement = (
            insert(JournalEventRow)
            .values(
                [
                    {
                        "user_id": e.user_id,
                        "timestamp": e.timestamp,
                        "event": e.event,
                        "payload": e.payload,
                        "digest": e.digest,
                    }
                    for e in events
                ]
            )
            .on_conflict_do_nothing(index_elements=["user_id", "digest"])
            .returning(JournalEventRow.id)
        )
        result = await self.session.execute(statement)
        stored = len(result.all())
        await self.session.commit()
        return stored
