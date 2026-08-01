"""Add optional 3D model URL on products.

Revision ID: 004_product_model_3d_url
Revises: 003_user_profile_photo
Create Date: 2026-05-06
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "004_product_model_3d_url"
down_revision: Union[str, None] = "003_user_profile_photo"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("products", sa.Column("model_3d_url", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("products", "model_3d_url")
