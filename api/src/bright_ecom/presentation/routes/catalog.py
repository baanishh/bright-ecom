from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel, ConfigDict, Field

from bright_ecom.application.use_cases.products import (
    CreateProductUseCase,
    ListProductsUseCase,
)
from bright_ecom.domain.repositories import CreateProductData
from bright_ecom.infrastructure.repositories.product_repository import (
    SqlAlchemyCategoryRepository,
    SqlAlchemyProductRepository,
)
from bright_ecom.presentation.deps import SessionDep
from bright_ecom.presentation.serialize import category_json, product_image_json, product_json

router = APIRouter(tags=["catalog"])


class CreateProductBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    slug: str = Field(min_length=1, max_length=255)
    name: str = Field(min_length=1, max_length=512)
    description: str = ""
    category_id: UUID | None = Field(default=None, alias="categoryId")
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    discount_price: Decimal | None = Field(default=None, alias="discountPrice")
    stock_quantity: int = Field(ge=0, alias="stockQuantity", default=0)
    is_active: bool = Field(default=True, alias="isActive")
    is_featured: bool = Field(default=False, alias="isFeatured")


@router.get("/products")
def list_products(
    session: SessionDep,
    category: str | None = Query(default=None, description="Filter by category slug"),
    featured: bool = Query(default=False, description="Only featured products"),
    q: str | None = Query(default=None, description="Search by name/description/slug"),
) -> dict:
    uc = ListProductsUseCase(SqlAlchemyProductRepository(session))
    items = uc.execute(100, category_slug=category, featured_only=featured, query=q)
    return {"products": [product_json(p) for p in items]}


@router.get("/categories")
def list_categories(session: SessionDep) -> dict:
    repo = SqlAlchemyCategoryRepository(session)
    items = [c for c in repo.list(500) if c.is_active]
    return {"categories": [category_json(c) for c in items]}


@router.get("/products/{slug}")
def product_detail(session: SessionDep, slug: str) -> dict:
    repo = SqlAlchemyProductRepository(session)
    product = repo.find_by_slug(slug.strip().lower())
    if product is None or not product.is_active:
        return {"product": None}
    images = repo.list_images(product.id)
    return {
        "product": product_json(product),
        "images": [product_image_json(img) for img in images],
    }


@router.post("/products", status_code=201)
def create_product(session: SessionDep, body: CreateProductBody) -> dict:
    uc = CreateProductUseCase(SqlAlchemyProductRepository(session))
    data = CreateProductData(
        slug=body.slug.strip(),
        name=body.name.strip(),
        description=body.description,
        category_id=body.category_id,
        price=body.price.quantize(Decimal("0.01")),
        discount_price=body.discount_price.quantize(Decimal("0.01"))
        if body.discount_price is not None
        else None,
        stock_quantity=body.stock_quantity,
        is_active=body.is_active,
        is_featured=body.is_featured,
    )
    p = uc.execute(data)
    return {"product": product_json(p)}
