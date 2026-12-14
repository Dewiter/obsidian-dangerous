from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from dangerous_api.controller.rest.dependency import CommodityServiceDep

router = APIRouter(prefix="/markets", tags=["markets"])


class MarketCommodityOut(BaseModel):
    name: str
    display_name: str
    category: str
    buy_price: int
    sell_price: int
    stock: int
    demand: int


class MarketOut(BaseModel):
    market_id: int
    station: str
    system: str
    updated_at: datetime
    commodities: list[MarketCommodityOut]


@router.get("/{market_id}", response_model=MarketOut)
async def market(market_id: int, svc: CommodityServiceDep):
    prices = await svc.market(market_id)
    if not prices:
        raise HTTPException(status_code=404, detail=f"No data for market {market_id}")
    latest = max(prices, key=lambda p: p.updated_at)
    return MarketOut(
        market_id=market_id,
        station=latest.station,
        system=latest.system,
        updated_at=latest.updated_at,
        commodities=[
            MarketCommodityOut(
                name=p.name,
                display_name=svc.describe(p.name).name,
                category=svc.describe(p.name).category,
                buy_price=p.buy_price,
                sell_price=p.sell_price,
                stock=p.stock,
                demand=p.demand,
            )
            for p in prices
        ],
    )
