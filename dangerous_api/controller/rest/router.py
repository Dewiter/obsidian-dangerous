from fastapi import APIRouter

from dangerous_api.controller.rest import apikey, commodity, event, market, user

api_router = APIRouter()
api_router.include_router(user.router)
api_router.include_router(commodity.router)
api_router.include_router(market.router)
api_router.include_router(apikey.router)
api_router.include_router(event.router)
