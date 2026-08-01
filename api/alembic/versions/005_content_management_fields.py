"""Add editable fields and active flags for banners/ads.

Revision ID: 005_content_management_fields
Revises: 004_product_model_3d_url
Create Date: 2026-05-06
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "005_content_management_fields"
down_revision: Union[str, None] = "004_product_model_3d_url"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("banners", sa.Column("subtitle", sa.String(length=255), nullable=True))
    op.add_column("banners", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("banners", sa.Column("cta_label", sa.String(length=64), nullable=True))
    op.add_column("banners", sa.Column("cta_href", sa.String(length=500), nullable=True))
    op.add_column("banners", sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")))

    op.add_column("ads", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("ads", sa.Column("cta_label", sa.String(length=64), nullable=True))
    op.add_column("ads", sa.Column("cta_href", sa.String(length=500), nullable=True))
    op.add_column("ads", sa.Column("position", sa.Integer(), nullable=False, server_default=sa.text("0")))
    op.add_column("ads", sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")))


def downgrade() -> None:
    op.drop_column("ads", "is_active")
    op.drop_column("ads", "position")
    op.drop_column("ads", "cta_href")
    op.drop_column("ads", "cta_label")
    op.drop_column("ads", "description")

    op.drop_column("banners", "is_active")
    op.drop_column("banners", "cta_href")
    op.drop_column("banners", "cta_label")
    op.drop_column("banners", "description")
    op.drop_column("banners", "subtitle")
