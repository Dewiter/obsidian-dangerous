import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from dangerous_api.controller.rest.dependency import (
    CreateApiKeyDep,
    CurrentUserDep,
    ListApiKeysDep,
    RevokeApiKeyDep,
)
from dangerous_api.domain.apikey import ApiKey
from dangerous_api.domain.errors import ApiKeyNotFound

router = APIRouter(prefix="/api-keys", tags=["api keys"])


class ApiKeyIn(BaseModel):
    name: str = Field(min_length=1, max_length=64)


class ApiKeyOut(BaseModel):
    id: uuid.UUID
    name: str
    prefix: str
    created_at: datetime
    last_used_at: datetime | None

    @classmethod
    def from_domain(cls, key: ApiKey) -> ApiKeyOut:
        return cls(
            id=key.id,
            name=key.name,
            prefix=key.prefix,
            created_at=key.created_at,
            last_used_at=key.last_used_at,
        )


class ApiKeyCreatedOut(ApiKeyOut):
    key: str


@router.post("", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
async def create_key(body: ApiKeyIn, user: CurrentUserDep, create: CreateApiKeyDep):
    key, secret = await create(user.id, body.name)
    return ApiKeyCreatedOut(**ApiKeyOut.from_domain(key).model_dump(), key=secret)


@router.get("", response_model=list[ApiKeyOut])
async def list_keys(user: CurrentUserDep, list_keys: ListApiKeysDep):
    return [ApiKeyOut.from_domain(key) for key in await list_keys(user.id)]


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_key(key_id: uuid.UUID, user: CurrentUserDep, revoke: RevokeApiKeyDep):
    try:
        await revoke(user.id, key_id)
    except ApiKeyNotFound:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "API key not found") from None
