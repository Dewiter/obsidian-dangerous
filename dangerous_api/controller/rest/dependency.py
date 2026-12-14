import uuid
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
    OAuth2PasswordBearer,
)
from sqlalchemy.ext.asyncio import AsyncSession

from dangerous_api.bootstrap.container import commodity_service
from dangerous_api.configs.setting import settings
from dangerous_api.domain.user import User
from dangerous_api.pkg.security import Argon2Hasher, decode_access_token
from dangerous_api.service.apikey.authenticate import AuthenticateApiKey
from dangerous_api.service.apikey.create import CreateApiKey
from dangerous_api.service.apikey.list_keys import ListApiKeys
from dangerous_api.service.apikey.revoke import RevokeApiKey
from dangerous_api.service.commodity import CommodityService
from dangerous_api.service.event.ingest import IngestEvents
from dangerous_api.service.user.authenticate import AuthenticateUser
from dangerous_api.service.user.get_user import GetUser
from dangerous_api.service.user.link_frontier import LinkFrontier
from dangerous_api.service.user.register import RegisterUser
from dangerous_api.storage.postgres.apikey.repository import SqlApiKeyRepository
from dangerous_api.storage.postgres.event.repository import SqlEventRepository
from dangerous_api.storage.postgres.session import get_session
from dangerous_api.storage.postgres.user.repository import SqlUserRepository

SessionDep = Annotated[AsyncSession, Depends(get_session)]
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")
api_key_scheme = HTTPBearer(scheme_name="ApiKey", auto_error=False)
_hasher = Argon2Hasher()


def get_register_user(session: SessionDep) -> RegisterUser:
    return RegisterUser(SqlUserRepository(session), _hasher)


def get_authenticate_user(session: SessionDep) -> AuthenticateUser:
    return AuthenticateUser(SqlUserRepository(session), _hasher)


def get_get_user(session: SessionDep) -> GetUser:
    return GetUser(SqlUserRepository(session))


def get_link_frontier(session: SessionDep) -> LinkFrontier:
    return LinkFrontier(SqlUserRepository(session))


RegisterUserDep = Annotated[RegisterUser, Depends(get_register_user)]
AuthenticateUserDep = Annotated[AuthenticateUser, Depends(get_authenticate_user)]
GetUserDep = Annotated[GetUser, Depends(get_get_user)]
LinkFrontierDep = Annotated[LinkFrontier, Depends(get_link_frontier)]


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)], get_user: GetUserDep
) -> User:
    user_id = decode_access_token(token, settings.jwt_secret)
    user = await get_user(user_id) if user_id else None
    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]


def get_commodity_service() -> CommodityService:
    return commodity_service()


CommodityServiceDep = Annotated[CommodityService, Depends(get_commodity_service)]


def get_create_api_key(session: SessionDep) -> CreateApiKey:
    return CreateApiKey(SqlApiKeyRepository(session))


def get_list_api_keys(session: SessionDep) -> ListApiKeys:
    return ListApiKeys(SqlApiKeyRepository(session))


def get_revoke_api_key(session: SessionDep) -> RevokeApiKey:
    return RevokeApiKey(SqlApiKeyRepository(session))


def get_authenticate_api_key(session: SessionDep) -> AuthenticateApiKey:
    return AuthenticateApiKey(SqlApiKeyRepository(session))


def get_ingest_events(session: SessionDep) -> IngestEvents:
    return IngestEvents(SqlEventRepository(session))


CreateApiKeyDep = Annotated[CreateApiKey, Depends(get_create_api_key)]
ListApiKeysDep = Annotated[ListApiKeys, Depends(get_list_api_keys)]
RevokeApiKeyDep = Annotated[RevokeApiKey, Depends(get_revoke_api_key)]
AuthenticateApiKeyDep = Annotated[AuthenticateApiKey, Depends(get_authenticate_api_key)]
IngestEventsDep = Annotated[IngestEvents, Depends(get_ingest_events)]


async def get_api_key_user_id(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(api_key_scheme)
    ],
    authenticate: AuthenticateApiKeyDep,
) -> uuid.UUID:
    key = await authenticate(credentials.credentials) if credentials else None
    if key is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid or revoked API key",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return key.user_id


ApiKeyUserIdDep = Annotated[uuid.UUID, Depends(get_api_key_user_id)]
