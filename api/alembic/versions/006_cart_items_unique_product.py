"""Unique (cart_id, product_id) on cart_items.

Revision ID: 006
Revises: 005
Create Date: 2026-05-06

"""
from __future__ import annotations

from alembic import op

revision = "006_cart_items_unique_product"
down_revision = "005_content_management_fields"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_unique_constraint(
        "uq_cart_items_cart_product",
        "cart_items",
        ["cart_id", "product_id"],
    )


def downgrade() -> None:
    op.drop_constraint("uq_cart_items_cart_product", "cart_items", type_="unique")
