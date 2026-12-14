from functools import lru_cache

from dangerous_api.service.commodity import CommodityService
from dangerous_api.storage.postgres.commodity.repository import SqlCommodityRepository
from dangerous_api.storage.postgres.session import SessionLocal
from dangerous_api.storage.reference.commodity import CsvCommodityCatalog


@lru_cache
def commodity_service() -> CommodityService:
    return CommodityService(SqlCommodityRepository(SessionLocal), CsvCommodityCatalog())
