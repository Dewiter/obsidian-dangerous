import uuid
from datetime import UTC, datetime

from dangerous_api.domain.errors import ApiKeyNotFound
from dangerous_api.service.apikey.ports import ApiKeyRepository


class RevokeApiKey:
    def __init__(self, repo: ApiKeyRepository):
        self.repo = repo

    async def __call__(self, user_id: uuid.UUID, key_id: uuid.UUID) -> None:
        if not await self.repo.revoke(user_id, key_id, datetime.now(UTC)):
            raise ApiKeyNotFound
