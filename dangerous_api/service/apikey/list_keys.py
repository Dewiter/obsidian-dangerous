import uuid

from dangerous_api.domain.apikey import ApiKey
from dangerous_api.service.apikey.ports import ApiKeyRepository


class ListApiKeys:
    def __init__(self, repo: ApiKeyRepository):
        self.repo = repo

    async def __call__(self, user_id: uuid.UUID) -> list[ApiKey]:
        return await self.repo.list_active(user_id)
