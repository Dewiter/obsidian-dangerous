from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from dangerous_api.domain.commodity import CommodityPrice
from dangerous_api.storage.postgres.commodity.mapper import to_domain
from dangerous_api.storage.postgres.models import CommodityPriceRow


class SqlCommodityRepository:
    def __init__(self, sessions: async_sessionmaker[AsyncSession]):
        self.sessions = sessions

    async def add_many(self, prices: list[CommodityPrice]) -> None:
        rows = {
            (p.market_id, p.name): {
                "market_id": p.market_id,
                "name": p.name,
                "station": p.station,
                "system": p.system,
                "buy_price": p.buy_price,
                "sell_price": p.sell_price,
                "stock": p.stock,
                "demand": p.demand,
                "updated_at": p.updated_at,
            }
            for p in prices
        }
        statement = insert(CommodityPriceRow).values(list(rows.values()))
        statement = statement.on_conflict_do_update(
            index_elements=[CommodityPriceRow.market_id, CommodityPriceRow.name],
            set_={
                "station": statement.excluded.station,
                "system": statement.excluded.system,
                "buy_price": statement.excluded.buy_price,
                "sell_price": statement.excluded.sell_price,
                "stock": statement.excluded.stock,
                "demand": statement.excluded.demand,
                "updated_at": statement.excluded.updated_at,
            },
            where=CommodityPriceRow.updated_at <= statement.excluded.updated_at,
        )
        async with self.sessions() as session:
            await session.execute(statement)
            await session.commit()

    async def list_by_name(self, name: str) -> list[CommodityPrice]:
        async with self.sessions() as session:
            rows = await session.scalars(
                select(CommodityPriceRow).where(CommodityPriceRow.name == name)
            )
            return [to_domain(row) for row in rows]

    async def list_by_market(self, market_id: int) -> list[CommodityPrice]:
        async with self.sessions() as session:
            rows = await session.scalars(
                select(CommodityPriceRow).where(
                    CommodityPriceRow.market_id == market_id
                )
            )
            return [to_domain(row) for row in rows]
