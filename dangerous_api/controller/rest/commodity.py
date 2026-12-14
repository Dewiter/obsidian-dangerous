from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from dangerous_api.controller.rest.dependency import CommodityServiceDep

router = APIRouter(prefix="/commodities", tags=["commodities"])


class PriceOut(BaseModel):
    market_id: int
    station: str
    system: str
    name: str
    display_name: str
    category: str
    sell_price: int
    demand: int
    updated_at: datetime


@router.get("/{name}/best-sell", response_model=list[PriceOut])
async def best_sell(name: str, svc: CommodityServiceDep):
    prices = await svc.best_sell_locations(name.lower())
    if not prices:
        raise HTTPException(status_code=404, detail=f"No data for '{name}'")
    info = svc.describe(name.lower())
    return [
        PriceOut(
            market_id=p.market_id,
            station=p.station,
            system=p.system,
            name=p.name,
            display_name=info.name,
            category=info.category,
            sell_price=p.sell_price,
            demand=p.demand,
            updated_at=p.updated_at,
        )
        for p in prices
    ]
