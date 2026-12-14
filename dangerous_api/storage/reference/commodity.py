import csv
from importlib.resources import files

from dangerous_api.domain.commodity import CommodityInfo

FILES = ("commodity.csv", "rare_commodity.csv")


class CsvCommodityCatalog:
    def __init__(self) -> None:
        self._items: dict[str, CommodityInfo] = {}
        for filename in FILES:
            text = (files("dangerous_api") / "data" / filename).read_text("utf-8")
            for row in csv.DictReader(text.splitlines()):
                symbol = row["symbol"].lower()
                self._items[symbol] = CommodityInfo(
                    symbol=symbol, name=row["name"], category=row["category"]
                )

    def get(self, symbol: str) -> CommodityInfo | None:
        return self._items.get(symbol.lower())
