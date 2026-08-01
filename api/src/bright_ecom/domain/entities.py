from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from uuid import UUID


@dataclass
class Category:
    id: UUID
    name: str
    slug: str
    parent_id: UUID | None
    image_url: str | None
    is_active: bool


@dataclass
class Product:
    id: UUID
    slug: str
    name: str
    description: str
    category_id: UUID | None
    price: Decimal
    discount_price: Decimal | None
    stock_quantity: int
    is_active: bool
    is_featured: bool
    model_3d_url: str | None
    primary_image_url: str | None
    created_at: datetime
    updated_at: datetime


@dataclass
class ProductImage:
    id: UUID
    product_id: UUID
    image_url: str
    is_primary: bool


@dataclass
class InventoryLog:
    id: UUID
    product_id: UUID
    change_type: str
    quantity: int
    reason: str | None
    created_at: datetime


@dataclass
class Banner:
    id: UUID
    title: str
    subtitle: str | None
    description: str | None
    image_url: str
    cta_label: str | None
    cta_href: str | None
    position: int
    is_active: bool


@dataclass
class Ad:
    id: UUID
    title: str
    description: str | None
    image_url: str
    placement: str
    cta_label: str | None
    cta_href: str | None
    position: int
    is_active: bool


@dataclass
class OrderItem:
    product_id: UUID
    quantity: int
    unit_price: Decimal


@dataclass
class Order:
    id: UUID
    user_id: UUID | None
    order_number: str
    lines: list[OrderItem]
    total_amount: Decimal
    final_amount: Decimal
    status: str
    created_at: datetime
    updated_at: datetime


@dataclass
class CartLineDetail:
    line_id: UUID
    quantity: int
    product: Product


@dataclass
class CartSnapshot:
    cart_id: UUID
    lines: list[CartLineDetail]
