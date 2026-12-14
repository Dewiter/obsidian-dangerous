from datetime import datetime

from sqlalchemy import BigInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from dangerous_api.storage.postgres.models.base import TZ, Base


class CommodityPriceRow(Base):
    __tablename__ = "commodity_prices"

    market_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    name: Mapped[str] = mapped_column(String(64), primary_key=True, index=True)
    station: Mapped[str] = mapped_column(String(128))
    system: Mapped[str] = mapped_column(String(128))
    buy_price: Mapped[int]
    sell_price: Mapped[int]
    stock: Mapped[int]
    demand: Mapped[int]
    updated_at: Mapped[datetime] = mapped_column(TZ)
