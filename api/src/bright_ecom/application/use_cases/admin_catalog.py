from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from bright_ecom.domain.entities import Category, Product
from bright_ecom.domain.repositories import (
    CreateCategoryData,
    CreateProductData,
    ICategoryRepository,
    IProductRepository,
    UpdateCategoryData,
    UpdateProductData,
)


class CatalogValidationError(ValueError):
    pass


@dataclass
class InventoryAdjustIn:
    product_id: UUID
    quantity_delta: int
    reason: str


class AdminCatalogService:
    def __init__(self, products: IProductRepository, categories: ICategoryRepository) -> None:
        self._products = products
        self._categories = categories

    def list_categories(self) -> list[Category]:
        return self._categories.list()

    def create_category(self, data: CreateCategoryData) -> Category:
        self._validate_slug(data.slug)
        return self._categories.create(
            CreateCategoryData(
                name=data.name.strip(),
                slug=data.slug.strip().lower(),
                parent_id=data.parent_id,
                image_url=data.image_url.strip() if data.image_url else None,
                is_active=data.is_active,
            )
        )

    def update_category(self, category_id: UUID, data: UpdateCategoryData) -> Category:
        self._validate_slug(data.slug)
        updated = self._categories.update(
            category_id,
            UpdateCategoryData(
                name=data.name.strip(),
                slug=data.slug.strip().lower(),
                parent_id=data.parent_id,
                image_url=data.image_url.strip() if data.image_url else None,
                is_active=data.is_active,
            ),
        )
        if updated is None:
            raise CatalogValidationError("Category not found")
        return updated

    def set_category_active(self, category_id: UUID, is_active: bool) -> Category:
        updated = self._categories.set_active(category_id, is_active=is_active)
        if updated is None:
            raise CatalogValidationError("Category not found")
        return updated

    def list_products(self) -> list[Product]:
        return self._products.list_admin()

    def create_product(self, data: CreateProductData) -> Product:
        self._validate_product_pricing(data.price, data.discount_price)
        self._ensure_category_exists(data.category_id)
        self._validate_slug(data.slug)
        slug = data.slug.strip().lower()
        existing = self._products.find_by_slug(slug)
        if existing is not None:
            raise CatalogValidationError("Product slug already exists")
        return self._products.create(
            CreateProductData(
                slug=slug,
                name=data.name.strip(),
                description=data.description.strip(),
                category_id=data.category_id,
                price=data.price,
                discount_price=data.discount_price,
                stock_quantity=data.stock_quantity,
                is_active=data.is_active,
                is_featured=data.is_featured,
                model_3d_url=data.model_3d_url,
            )
        )

    def get_product(self, product_id: UUID) -> Product:
        product = self._products.find_by_id(product_id)
        if product is None:
            raise CatalogValidationError("Product not found")
        return product

    def update_product(self, product_id: UUID, data: UpdateProductData) -> Product:
        self._validate_product_pricing(data.price, data.discount_price)
        self._ensure_category_exists(data.category_id)
        self._validate_slug(data.slug)
        slug = data.slug.strip().lower()
        existing = self._products.find_by_slug(slug)
        if existing is not None and existing.id != product_id:
            raise CatalogValidationError("Product slug already exists")
        updated = self._products.update(
            product_id,
            UpdateProductData(
                slug=slug,
                name=data.name.strip(),
                description=data.description.strip(),
                category_id=data.category_id,
                price=data.price,
                discount_price=data.discount_price,
                stock_quantity=data.stock_quantity,
                is_active=data.is_active,
                is_featured=data.is_featured,
                model_3d_url=data.model_3d_url,
            ),
        )
        if updated is None:
            raise CatalogValidationError("Product not found")
        return updated

    def set_product_active(self, product_id: UUID, is_active: bool) -> Product:
        updated = self._products.set_active(product_id, is_active=is_active)
        if updated is None:
            raise CatalogValidationError("Product not found")
        return updated

    def adjust_inventory(self, data: InventoryAdjustIn) -> Product:
        if data.quantity_delta == 0:
            raise CatalogValidationError("Quantity delta cannot be zero")
        reason = data.reason.strip()
        if not reason:
            raise CatalogValidationError("Inventory reason is required")
        updated = self._products.adjust_inventory(data.product_id, data.quantity_delta, reason)
        if updated is None:
            raise CatalogValidationError("Product not found")
        return updated

    @staticmethod
    def _validate_product_pricing(price: Decimal, discount_price: Decimal | None) -> None:
        if price <= 0:
            raise CatalogValidationError("Price must be greater than zero")
        if discount_price is not None and (discount_price <= 0 or discount_price >= price):
            raise CatalogValidationError("Discount price must be greater than zero and less than price")

    def _ensure_category_exists(self, category_id: UUID | None) -> None:
        if category_id is None:
            return
        category = self._categories.find_by_id(category_id)
        if category is None:
            raise CatalogValidationError("Category not found")

    @staticmethod
    def _validate_slug(slug: str) -> None:
        s = slug.strip().lower()
        if not s:
            raise CatalogValidationError("Slug is required")
        if " " in s:
            raise CatalogValidationError("Slug cannot contain spaces")
