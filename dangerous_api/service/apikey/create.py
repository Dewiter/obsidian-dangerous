import uuid
from datetime import UTC, datetime

from dangerous_api.domain.apikey import ApiKey
from dangerous_api.pkg.security import generate_api_key, hash_api_key
from dangerous_api.service.apikey.ports import ApiKeyRepository


class CreateApiKey:
    def __init__(self, repo: ApiKeyRepository):
        self.repo = repo

    async def __call__(self, user_id: uuid.UUID, name: str) -> tuple[ApiKey, str]:
        secret = generate_api_key()
        key = ApiKey(
            id=uuid.uuid4(),
            user_id=user_id,
            name=name,
            prefix=secret[:12],
            key_hash=hash_api_key(secret),
            created_at=datetime.now(UTC),
        )
        await self.repo.add(key)
        return key, secret
