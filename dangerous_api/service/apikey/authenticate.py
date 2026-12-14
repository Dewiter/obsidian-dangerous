from datetime import UTC, datetime

from dangerous_api.domain.apikey import ApiKey
from dangerous_api.pkg.security import API_KEY_PREFIX, hash_api_key
from dangerous_api.service.apikey.ports import ApiKeyRepository


class AuthenticateApiKey:
    def __init__(self, repo: ApiKeyRepository):
        self.repo = repo

    async def __call__(self, secret: str) -> ApiKey | None:
        if not secret.startswith(API_KEY_PREFIX):
            return None
        key = await self.repo.get_active_by_hash(hash_api_key(secret))
        if key is not None:
            await self.repo.touch(key.id, datetime.now(UTC))
        return key
