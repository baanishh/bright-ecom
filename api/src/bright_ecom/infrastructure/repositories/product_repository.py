from __future__ import annotations

import uuid
from uuid import UUID

from sqlalchemy import delete, desc, or_, select, update
from sqlalchemy.orm import Session

from bright_ecom.domain.entities import Category, InventoryLog, Product, ProductImage
from bright_ecom.domain.repositories import (
    CreateCategoryData,
    CreateProductData,
    UpdateCategoryData,
    UpdateProductData,
)
from bright_ecom.infrastructure.models import (
    CategoryModel,
    InventoryLogModel,
    ProductImageModel,
    ProductModel,
)


def _to_category_entity(row: CategoryModel) -> Category:
    return Category(
        id=row.id,
        name=row.name,
        slug=row.slug,
        parent_id=row.parent_id,
        image_url=row.image_url,
        is_active=row.is_active,
    )


def _to_entity(row: ProductModel) -> Product:
    primary_image = next((img.image_url for img in row.images if img.is_primary), None) if row.images else None
    if primary_image is None and row.images:
        primary_image = row.images[0].image_url
    return Product(
        id=row.id,
        slug=row.slug,
        name=row.name,
        description=row.description or "",
        category_id=row.category_id,
        price=row.price,
        discount_price=row.discount_price,
        stock_quantity=row.stock_quantity,
        is_active=row.is_active,
        is_featured=row.is_featured,
        model_3d_url=row.model_3d_url,
        primary_image_url=primary_image,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _to_image_entity(row: ProductImageModel) -> ProductImage:
    return ProductImage(
        id=row.id,
        product_id=row.product_id,
        image_url=row.image_url,
        is_primary=row.is_primary,
    )


def _to_inventory_entity(row: InventoryLogModel) -> InventoryLog:
    return InventoryLog(
        id=row.id,
        product_id=row.product_id,
        change_type=row.change_type,
        quantity=row.quantity,
        reason=row.reason,
        created_at=row.created_at,
    )


class SqlAlchemyProductRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def create(self, data: CreateProductData) -> Product:
        row = ProductModel(
            slug=data.slug,
            name=data.name,
            description=data.description,
            category_id=data.category_id,
            price=data.price,
            discount_price=data.discount_price,
            stock_quantity=data.stock_quantity,
            is_active=data.is_active,
            is_featured=data.is_featured,
            model_3d_url=data.model_3d_url,
        )
        self._s.add(row)
        self._s.flush()
        return _to_entity(row)

    def find_by_id(self, id: UUID) -> Product | None:
        row = self._s.get(ProductModel, id)
        return _to_entity(row) if row else None

    def find_by_slug(self, slug: str) -> Product | None:
        stmt = select(ProductModel).where(ProductModel.slug == slug).limit(1)
        row = self._s.scalars(stmt).first()
        return _to_entity(row) if row else None

    def list(
        self,
        limit: int = 50,
        *,
        category_slug: str | None = None,
        featured_only: bool = False,
        query: str | None = None,
    ) -> list[Product]:
        stmt = (
            select(ProductModel)
            .outerjoin(CategoryModel, ProductModel.category_id == CategoryModel.id)
            .where(ProductModel.is_active.is_(True))
        )
        if category_slug:
            stmt = stmt.where(CategoryModel.slug == category_slug.strip().lower(), CategoryModel.is_active.is_(True))
        if featured_only:
            stmt = stmt.where(ProductModel.is_featured.is_(True))
        if query and query.strip():
            q = f"%{query.strip()}%"
            stmt = stmt.where(or_(ProductModel.name.ilike(q), ProductModel.description.ilike(q), ProductModel.slug.ilike(q)))
        stmt = stmt.order_by(desc(ProductModel.created_at)).limit(limit)
        rows = self._s.scalars(stmt).all()
        return [_to_entity(r) for r in rows]

    def list_admin(self, limit: int = 200) -> list[Product]:
        stmt = select(ProductModel).order_by(desc(ProductModel.created_at)).limit(limit)
        rows = self._s.scalars(stmt).all()
        return [_to_entity(r) for r in rows]

    def update(self, id: UUID, data: UpdateProductData) -> Product | None:
        row = self._s.get(ProductModel, id)
        if row is None:
            return None
        row.slug = data.slug
        row.name = data.name
        row.description = data.description
        row.category_id = data.category_id
        row.price = data.price
        row.discount_price = data.discount_price
        row.stock_quantity = data.stock_quantity
        row.is_active = data.is_active
        row.is_featured = data.is_featured
        row.model_3d_url = data.model_3d_url
        self._s.flush()
        return _to_entity(row)

    def set_active(self, id: UUID, is_active: bool) -> Product | None:
        row = self._s.get(ProductModel, id)
        if row is None:
            return None
        row.is_active = is_active
        self._s.flush()
        return _to_entity(row)

    def decrement_stock(self, id: UUID, quantity: int, reason: str) -> Product | None:
        stmt = (
            update(ProductModel)
            .where(ProductModel.id == id, ProductModel.stock_quantity >= quantity)
            .values(stock_quantity=ProductModel.stock_quantity - quantity)
            .returning(ProductModel)
        )
        row = self._s.execute(stmt).scalar_one_or_none()
        self._s.flush()
        if row is None:
            return None
        self._s.add(
            InventoryLogModel(
                product_id=id,
                change_type="order_reserve",
                quantity=-quantity,
                reason=reason,
            )
        )
        self._s.flush()
        return _to_entity(row)

    def adjust_inventory(self, id: UUID, quantity_delta: int, reason: str) -> Product | None:
        row = self._s.get(ProductModel, id)
        if row is None:
            return None
        next_stock = row.stock_quantity + quantity_delta
        if next_stock < 0:
            raise ValueError("Inventory cannot go below zero")
        row.stock_quantity = next_stock
        self._s.add(
            InventoryLogModel(
                product_id=id,
                change_type="manual_adjustment",
                quantity=quantity_delta,
                reason=reason,
            )
        )
        self._s.flush()
        return _to_entity(row)

    def add_image(self, id: UUID, image_url: str, is_primary: bool = False) -> ProductImage:
        if self._s.get(ProductModel, id) is None:
            raise ValueError("Product not found")
        if is_primary:
            self._s.execute(
                update(ProductImageModel).where(ProductImageModel.product_id == id).values(is_primary=False)
            )
        row = ProductImageModel(
            id=uuid.uuid4(),
            product_id=id,
            image_url=image_url,
            is_primary=is_primary,
        )
        self._s.add(row)
        self._s.flush()
        return _to_image_entity(row)

    def list_images(self, id: UUID) -> list[ProductImage]:
        stmt = (
            select(ProductImageModel)
            .where(ProductImageModel.product_id == id)
            .order_by(desc(ProductImageModel.is_primary), desc(ProductImageModel.id))
        )
        rows = self._s.scalars(stmt).all()
        return [_to_image_entity(r) for r in rows]

    def set_primary_image(self, id: UUID, image_id: UUID) -> None:
        if self._s.get(ProductModel, id) is None:
            raise ValueError("Product not found")
        image = self._s.get(ProductImageModel, image_id)
        if image is None or image.product_id != id:
            raise ValueError("Image not found")
        self._s.execute(update(ProductImageModel).where(ProductImageModel.product_id == id).values(is_primary=False))
        image.is_primary = True
        self._s.flush()

    def remove_image(self, id: UUID, image_id: UUID) -> bool:
        if self._s.get(ProductModel, id) is None:
            raise ValueError("Product not found")
        image = self._s.get(ProductImageModel, image_id)
        if image is None or image.product_id != id:
            return False
        removed_primary = image.is_primary
        self._s.execute(delete(ProductImageModel).where(ProductImageModel.id == image_id))
        self._s.flush()
        if removed_primary:
            fallback = self._s.scalars(
                select(ProductImageModel).where(ProductImageModel.product_id == id).order_by(desc(ProductImageModel.id)).limit(1)
            ).first()
            if fallback is not None:
                fallback.is_primary = True
                self._s.flush()
        return True

    def set_model_3d_url(self, id: UUID, model_3d_url: str | None) -> Product | None:
        row = self._s.get(ProductModel, id)
        if row is None:
            return None
        row.model_3d_url = model_3d_url
        self._s.flush()
        return _to_entity(row)

    def list_inventory_logs(self, id: UUID, limit: int = 50) -> list[InventoryLog]:
        stmt = (
            select(InventoryLogModel)
            .where(InventoryLogModel.product_id == id)
            .order_by(desc(InventoryLogModel.created_at))
            .limit(limit)
        )
        rows = self._s.scalars(stmt).all()
        return [_to_inventory_entity(r) for r in rows]


class SqlAlchemyCategoryRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def create(self, data: CreateCategoryData) -> Category:
        row = CategoryModel(
            id=uuid.uuid4(),
            name=data.name,
            slug=data.slug,
            parent_id=data.parent_id,
            image_url=data.image_url,
            is_active=data.is_active,
        )
        self._s.add(row)
        self._s.flush()
        return _to_category_entity(row)

    def list(self, limit: int = 200) -> list[Category]:
        stmt = select(CategoryModel).order_by(CategoryModel.name.asc()).limit(limit)
        rows = self._s.scalars(stmt).all()
        return [_to_category_entity(r) for r in rows]

    def find_by_id(self, id: UUID) -> Category | None:
        row = self._s.get(CategoryModel, id)
        return _to_category_entity(row) if row else None

    def update(self, id: UUID, data: UpdateCategoryData) -> Category | None:
        row = self._s.get(CategoryModel, id)
        if row is None:
            return None
        row.name = data.name
        row.slug = data.slug
        row.parent_id = data.parent_id
        row.image_url = data.image_url
        row.is_active = data.is_active
        self._s.flush()
        return _to_category_entity(row)

    def set_active(self, id: UUID, is_active: bool) -> Category | None:
        row = self._s.get(CategoryModel, id)
        if row is None:
            return None
        row.is_active = is_active
        self._s.flush()
        return _to_category_entity(row)
