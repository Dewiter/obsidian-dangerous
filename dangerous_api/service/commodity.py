from typing import Protocol

from dangerous_api.domain.commodity import CommodityInfo, CommodityPrice


class CommodityRepository(Protocol):
    async def add_many(self, prices: list[CommodityPrice]) -> None: ...
    async def list_by_name(self, name: str) -> list[CommodityPrice]: ...
    async def list_by_market(self, market_id: int) -> list[CommodityPrice]: ...


class CommodityCatalog(Protocol):
    def get(self, symbol: str) -> CommodityInfo | None: ...


class CommodityService:
    def __init__(self, repo: CommodityRepository, catalog: CommodityCatalog):
        self.repo = repo
        self.catalog = catalog

    def describe(self, symbol: str) -> CommodityInfo:
        return self.catalog.get(symbol) or CommodityInfo(
            symbol=symbol, name=symbol, category="Unknown"
        )

    async def record_market(self, prices: list[CommodityPrice]) -> None:
        # business rules go here (skip zero-price items, reject stale data, etc.)
        if prices:
            await self.repo.add_many(prices)

    async def best_sell_locations(self, name: str) -> list[CommodityPrice]:
        prices = await self.repo.list_by_name(name)
        return sorted(prices, key=lambda p: p.sell_price, reverse=True)[:10]

    async def market(self, market_id: int) -> list[CommodityPrice]:
        prices = await self.repo.list_by_market(market_id)
        if not prices:
            return []
        latest = max(p.updated_at for p in prices)
        snapshot = [p for p in prices if p.updated_at == latest]
        return sorted(snapshot, key=lambda p: p.name)
