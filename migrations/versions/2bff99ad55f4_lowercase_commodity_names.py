"""lowercase commodity names

Revision ID: 2bff99ad55f4
Revises: 9d2ff5e24358
Create Date: 2026-12-14 19:19:46.837523

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2bff99ad55f4'
down_revision: Union[str, Sequence[str], None] = '9d2ff5e24358'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        """
        INSERT INTO commodity_prices
            (market_id, name, station, system, buy_price, sell_price,
             stock, demand, updated_at)
        SELECT DISTINCT ON (market_id, lower(name))
            market_id, lower(name), station, system, buy_price, sell_price,
            stock, demand, updated_at
        FROM commodity_prices
        WHERE name <> lower(name)
        ORDER BY market_id, lower(name), updated_at DESC
        ON CONFLICT (market_id, name) DO UPDATE SET
            station = excluded.station,
            system = excluded.system,
            buy_price = excluded.buy_price,
            sell_price = excluded.sell_price,
            stock = excluded.stock,
            demand = excluded.demand,
            updated_at = excluded.updated_at
        WHERE commodity_prices.updated_at <= excluded.updated_at
        """
    )
    op.execute("DELETE FROM commodity_prices WHERE name <> lower(name)")


def downgrade() -> None:
    """Downgrade schema."""
    pass
