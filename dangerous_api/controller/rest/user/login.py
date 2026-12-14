from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from dangerous_api.configs.setting import settings
from dangerous_api.controller.rest.dependency import AuthenticateUserDep
from dangerous_api.controller.rest.user.schemas import TokenOut
from dangerous_api.domain.errors import InvalidCredentials
from dangerous_api.pkg.security import create_access_token

router = APIRouter()


@router.post("/auth/login", response_model=TokenOut)
async def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    authenticate: AuthenticateUserDep,
):
    try:
        user = await authenticate(form.username, form.password)
    except InvalidCredentials:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid login or password",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    return TokenOut(
        access_token=create_access_token(
            user.id, settings.jwt_secret, settings.jwt_duration
        ),
        expires_in=settings.jwt_duration * 60,
    )
