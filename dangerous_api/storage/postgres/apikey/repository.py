import uuid
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from dangerous_api.domain.apikey import ApiKey
from dangerous_api.storage.postgres.apikey.mapper import to_domain
from dangerous_api.storage.postgres.models import ApiKeyRow


class SqlApiKeyRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def add(self, key: ApiKey) -> None:
        self.session.add(
            ApiKeyRow(
                id=key.id,
                user_id=key.user_id,
                name=key.name,
                prefix=key.prefix,
                key_hash=key.key_hash,
                created_at=key.created_at,
            )
        )
        await self.session.commit()

    async def list_active(self, user_id: uuid.UUID) -> list[ApiKey]:
        rows = await self.session.scalars(
            select(ApiKeyRow)
            .where(ApiKeyRow.user_id == user_id, ApiKeyRow.revoked_at.is_(None))
            .order_by(ApiKeyRow.created_at)
        )
        return [to_domain(row) for row in rows]

    async def get_active_by_hash(self, key_hash: str) -> ApiKey | None:
        row = await self.session.scalar(
            select(ApiKeyRow).where(
                ApiKeyRow.key_hash == key_hash, ApiKeyRow.revoked_at.is_(None)
            )
        )
        return to_domain(row) if row else None

    async def revoke(self, user_id: uuid.UUID, key_id: uuid.UUID, at: datetime) -> bool:
        result = await self.session.execute(
            update(ApiKeyRow)
            .where(
                ApiKeyRow.id == key_id,
                ApiKeyRow.user_id == user_id,
                ApiKeyRow.revoked_at.is_(None),
            )
            .values(revoked_at=at)
        )
        await self.session.commit()
        return result.rowcount > 0

    async def touch(self, key_id: uuid.UUID, at: datetime) -> None:
        await self.session.execute(
            update(ApiKeyRow).where(ApiKeyRow.id == key_id).values(last_used_at=at)
        )
        await self.session.commit()
