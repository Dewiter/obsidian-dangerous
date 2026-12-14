from dangerous_api.domain.commodity import CommodityPrice
from dangerous_api.storage.postgres.models import CommodityPriceRow


def to_domain(row: CommodityPriceRow) -> CommodityPrice:
    return CommodityPrice(
        market_id=row.market_id,
        station=row.station,
        system=row.system,
        name=row.name,
        buy_price=row.buy_price,
        sell_price=row.sell_price,
        stock=row.stock,
        demand=row.demand,
        updated_at=row.updated_at,
    )
