from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol
from uuid import UUID

from bright_ecom.domain.entities import Ad, Banner, CartSnapshot, Category, InventoryLog, Order, Product, ProductImage


@dataclass
class CreateProductData:
    slug: str
    name: str
    description: str
    category_id: UUID | None
    price: Decimal
    discount_price: Decimal | None
    stock_quantity: int
    is_active: bool
    is_featured: bool
    model_3d_url: str | None = None


@dataclass
class UpdateProductData:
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


@dataclass
class CreateCategoryData:
    name: str
    slug: str
    parent_id: UUID | None = None
    image_url: str | None = None
    is_active: bool = True


@dataclass
class UpdateCategoryData:
    name: str
    slug: str
    parent_id: UUID | None = None
    image_url: str | None = None
    is_active: bool = True


@dataclass
class CreateBannerData:
    title: str
    subtitle: str | None
    description: str | None
    image_url: str
    cta_label: str | None
    cta_href: str | None
    position: int = 0
    is_active: bool = True


@dataclass
class UpdateBannerData:
    title: str
    subtitle: str | None
    description: str | None
    image_url: str
    cta_label: str | None
    cta_href: str | None
    position: int = 0
    is_active: bool = True


@dataclass
class CreateAdData:
    title: str
    description: str | None
    image_url: str
    placement: str
    cta_label: str | None
    cta_href: str | None
    position: int = 0
    is_active: bool = True


@dataclass
class UpdateAdData:
    title: str
    description: str | None
    image_url: str
    placement: str
    cta_label: str | None
    cta_href: str | None
    position: int = 0
    is_active: bool = True


@dataclass
class CreateOrderItemData:
    product_id: UUID
    quantity: int
    unit_price: Decimal


@dataclass
class CreateOrderData:
    user_id: UUID | None
    order_number: str
    lines: list[CreateOrderItemData]
    total_amount: Decimal
    final_amount: Decimal


@dataclass
class AuthUserData:
    id: UUID
    email: str
    name: str
    phone: str | None
    profile_image_url: str | None
    password_hash: str
    is_active: bool
    roles: list[str]


@dataclass
class RegisterUserData:
    name: str
    email: str
    phone: str | None
    password_hash: str
    role_names: list[str]


@dataclass
class AdminUserListItem:
    id: UUID
    email: str
    name: str
    phone: str | None
    profile_image_url: str | None
    is_active: bool
    roles: list[str]


class IProductRepository(Protocol):
    def create(self, data: CreateProductData) -> Product: ...

    def find_by_id(self, id: UUID) -> Product | None: ...

    def find_by_slug(self, slug: str) -> Product | None: ...

    def list(
        self,
        limit: int = 50,
        *,
        category_slug: str | None = None,
        featured_only: bool = False,
        query: str | None = None,
    ) -> list[Product]: ...

    def decrement_stock(self, id: UUID, quantity: int, reason: str) -> Product | None: ...

    def list_admin(self, limit: int = 200) -> list[Product]: ...

    def update(self, id: UUID, data: UpdateProductData) -> Product | None: ...

    def set_active(self, id: UUID, is_active: bool) -> Product | None: ...

    def adjust_inventory(self, id: UUID, quantity_delta: int, reason: str) -> Product | None: ...

    def add_image(self, id: UUID, image_url: str, is_primary: bool = False) -> ProductImage: ...

    def list_images(self, id: UUID) -> list[ProductImage]: ...

    def set_primary_image(self, id: UUID, image_id: UUID) -> None: ...

    def remove_image(self, id: UUID, image_id: UUID) -> bool: ...

    def set_model_3d_url(self, id: UUID, model_3d_url: str | None) -> Product | None: ...

    def list_inventory_logs(self, id: UUID, limit: int = 50) -> list[InventoryLog]: ...


class ICategoryRepository(Protocol):
    def create(self, data: CreateCategoryData) -> Category: ...

    def list(self, limit: int = 200) -> list[Category]: ...

    def find_by_id(self, id: UUID) -> Category | None: ...

    def update(self, id: UUID, data: UpdateCategoryData) -> Category | None: ...

    def set_active(self, id: UUID, is_active: bool) -> Category | None: ...


class IContentRepository(Protocol):
    def list_banners(self, *, active_only: bool = False) -> list[Banner]: ...

    def create_banner(self, data: CreateBannerData) -> Banner: ...

    def update_banner(self, id: UUID, data: UpdateBannerData) -> Banner | None: ...

    def set_banner_active(self, id: UUID, is_active: bool) -> Banner | None: ...

    def list_ads(self, *, active_only: bool = False, placement: str | None = None) -> list[Ad]: ...

    def create_ad(self, data: CreateAdData) -> Ad: ...

    def update_ad(self, id: UUID, data: UpdateAdData) -> Ad | None: ...

    def set_ad_active(self, id: UUID, is_active: bool) -> Ad | None: ...


class IOrderRepository(Protocol):
    def create(self, data: CreateOrderData) -> Order: ...

    def find_by_id(self, id: UUID) -> Order | None: ...


class ICartRepository(Protocol):
    def ensure_cart(self, user_id: UUID) -> UUID: ...

    def load_snapshot(self, user_id: UUID) -> CartSnapshot: ...

    def add_or_merge_item(self, user_id: UUID, product_id: UUID, quantity: int) -> CartSnapshot: ...

    def set_line_quantity(self, user_id: UUID, line_id: UUID, quantity: int) -> CartSnapshot: ...

    def remove_line(self, user_id: UUID, line_id: UUID) -> CartSnapshot: ...

    def clear(self, user_id: UUID) -> CartSnapshot: ...

    def sync_merge_lines(self, user_id: UUID, lines: list[tuple[UUID, int]]) -> CartSnapshot: ...


class IUserAuthRepository(Protocol):
    def find_by_email(self, email: str) -> AuthUserData | None: ...

    def find_by_id(self, user_id: UUID) -> AuthUserData | None: ...

    def create_with_roles(self, data: RegisterUserData) -> AuthUserData: ...

    def update_profile(self, user_id: UUID, *, name: str, phone: str | None) -> AuthUserData | None: ...

    def update_profile_photo(self, user_id: UUID, *, profile_image_url: str | None) -> AuthUserData | None: ...

    def update_password_hash(self, user_id: UUID, *, password_hash: str) -> AuthUserData | None: ...

    def list_users(self) -> list[AdminUserListItem]: ...

    def set_active(self, user_id: UUID, *, is_active: bool) -> AuthUserData | None: ...
