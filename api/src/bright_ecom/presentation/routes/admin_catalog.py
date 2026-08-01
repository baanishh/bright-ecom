from __future__ import annotations

from decimal import Decimal
from pathlib import Path
import uuid
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from pydantic import BaseModel, ConfigDict, Field

from bright_ecom.application.use_cases.admin_catalog import (
    AdminCatalogService,
    CatalogValidationError,
    InventoryAdjustIn,
)
from bright_ecom.domain.repositories import (
    CreateCategoryData,
    CreateProductData,
    UpdateCategoryData,
    UpdateProductData,
)
from bright_ecom.infrastructure.repositories.product_repository import (
    SqlAlchemyCategoryRepository,
    SqlAlchemyProductRepository,
)
from bright_ecom.presentation.deps import SessionDep
from bright_ecom.presentation.routes.auth import CurrentUser
from bright_ecom.presentation.serialize import category_json, inventory_log_json, product_image_json, product_json

router = APIRouter(prefix="/admin/catalog", tags=["admin-catalog"])


class CategoryBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    parent_id: uuid.UUID | None = Field(default=None, alias="parentId")
    image_url: str | None = Field(default=None, alias="imageUrl", max_length=2000)
    is_active: bool = Field(default=True, alias="isActive")


class ProductBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    slug: str = Field(min_length=1, max_length=255)
    name: str = Field(min_length=1, max_length=512)
    description: str = ""
    category_id: uuid.UUID | None = Field(default=None, alias="categoryId")
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    discount_price: Decimal | None = Field(default=None, alias="discountPrice")
    stock_quantity: int = Field(ge=0, alias="stockQuantity", default=0)
    is_active: bool = Field(default=True, alias="isActive")
    is_featured: bool = Field(default=False, alias="isFeatured")
    model_3d_url: str | None = Field(default=None, alias="model3dUrl", max_length=2000)


class ActiveBody(BaseModel):
    is_active: bool = Field(alias="isActive")


class InventoryAdjustBody(BaseModel):
    quantity_delta: int = Field(alias="quantityDelta")
    reason: str = Field(min_length=1, max_length=1000)


def _assert_admin(current: CurrentUser) -> None:
    if "admin" not in current.roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


def _svc(session: SessionDep) -> AdminCatalogService:
    return AdminCatalogService(
        products=SqlAlchemyProductRepository(session),
        categories=SqlAlchemyCategoryRepository(session),
    )


def _save_uploaded_file(*, data: bytes, product_id: uuid.UUID, ext: str, folder_name: str) -> str:
    repo_root = Path(__file__).resolve().parents[5]
    target_dir = repo_root / "web" / "public" / "uploads" / "products" / folder_name
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{product_id}-{uuid.uuid4().hex}{ext}"
    target_path = target_dir / filename
    target_path.write_bytes(data)
    return f"/uploads/products/{folder_name}/{filename}"


def _save_category_uploaded_file(*, data: bytes, category_id: uuid.UUID, ext: str) -> str:
    repo_root = Path(__file__).resolve().parents[5]
    target_dir = repo_root / "web" / "public" / "uploads" / "categories"
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{category_id}-{uuid.uuid4().hex}{ext}"
    target_path = target_dir / filename
    target_path.write_bytes(data)
    return f"/uploads/categories/{filename}"


@router.get("/categories")
def list_categories(session: SessionDep, current: CurrentUser) -> dict:
    _assert_admin(current)
    items = _svc(session).list_categories()
    return {"categories": [category_json(item) for item in items]}


@router.post("/categories", status_code=201)
def create_category(session: SessionDep, current: CurrentUser, body: CategoryBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.create_category(
            CreateCategoryData(
                name=body.name,
                slug=body.slug,
                parent_id=body.parent_id,
                image_url=body.image_url,
                is_active=body.is_active,
            )
        )
        return {"category": category_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.patch("/categories/{category_id}")
def update_category(session: SessionDep, current: CurrentUser, category_id: uuid.UUID, body: CategoryBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.update_category(
            category_id,
            UpdateCategoryData(
                name=body.name,
                slug=body.slug,
                parent_id=body.parent_id,
                image_url=body.image_url,
                is_active=body.is_active,
            ),
        )
        return {"category": category_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.patch("/categories/{category_id}/active")
def set_category_active(session: SessionDep, current: CurrentUser, category_id: uuid.UUID, body: ActiveBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.set_category_active(category_id, body.is_active)
        return {"category": category_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.post("/categories/{category_id}/image/upload")
def upload_category_image(
    session: SessionDep,
    current: CurrentUser,
    category_id: uuid.UUID,
    image: Annotated[UploadFile, File(...)],
) -> dict:
    _assert_admin(current)
    content_type = (image.content_type or "").lower()
    if content_type not in {"image/jpeg", "image/jpg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="Only jpg, png, webp images are allowed")
    data = image.file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be <= 8MB")
    ext = Path(image.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".jpg"

    categories = SqlAlchemyCategoryRepository(session)
    current_category = categories.find_by_id(category_id)
    if current_category is None:
        raise HTTPException(status_code=404, detail="Category not found")

    public_url = _save_category_uploaded_file(data=data, category_id=category_id, ext=ext)
    updated = categories.update(
        category_id,
        UpdateCategoryData(
            name=current_category.name,
            slug=current_category.slug,
            parent_id=current_category.parent_id,
            image_url=public_url,
            is_active=current_category.is_active,
        ),
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"category": category_json(updated)}


@router.get("/products")
def list_products(session: SessionDep, current: CurrentUser) -> dict:
    _assert_admin(current)
    items = _svc(session).list_products()
    return {"products": [product_json(item) for item in items]}


@router.get("/products/{product_id}")
def get_product(session: SessionDep, current: CurrentUser, product_id: uuid.UUID) -> dict:
    _assert_admin(current)
    products = SqlAlchemyProductRepository(session)
    service = _svc(session)
    try:
        item = service.get_product(product_id)
        return {
            "product": product_json(item),
            "images": [product_image_json(img) for img in products.list_images(product_id)],
            "inventoryLogs": [inventory_log_json(log) for log in products.list_inventory_logs(product_id, limit=50)],
        }
    except CatalogValidationError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.post("/products", status_code=201)
def create_product(session: SessionDep, current: CurrentUser, body: ProductBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.create_product(
            CreateProductData(
                slug=body.slug,
                name=body.name,
                description=body.description,
                category_id=body.category_id,
                price=body.price.quantize(Decimal("0.01")),
                discount_price=body.discount_price.quantize(Decimal("0.01")) if body.discount_price is not None else None,
                stock_quantity=body.stock_quantity,
                is_active=body.is_active,
                is_featured=body.is_featured,
                model_3d_url=body.model_3d_url,
            )
        )
        return {"product": product_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.patch("/products/{product_id}")
def update_product(session: SessionDep, current: CurrentUser, product_id: uuid.UUID, body: ProductBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.update_product(
            product_id,
            UpdateProductData(
                slug=body.slug,
                name=body.name,
                description=body.description,
                category_id=body.category_id,
                price=body.price.quantize(Decimal("0.01")),
                discount_price=body.discount_price.quantize(Decimal("0.01")) if body.discount_price is not None else None,
                stock_quantity=body.stock_quantity,
                is_active=body.is_active,
                is_featured=body.is_featured,
                model_3d_url=body.model_3d_url,
            ),
        )
        return {"product": product_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.patch("/products/{product_id}/active")
def set_product_active(session: SessionDep, current: CurrentUser, product_id: uuid.UUID, body: ActiveBody) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.set_product_active(product_id, body.is_active)
        return {"product": product_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.post("/products/{product_id}/inventory")
def adjust_inventory(
    session: SessionDep,
    current: CurrentUser,
    product_id: uuid.UUID,
    body: InventoryAdjustBody,
) -> dict:
    _assert_admin(current)
    service = _svc(session)
    try:
        item = service.adjust_inventory(
            InventoryAdjustIn(
                product_id=product_id,
                quantity_delta=body.quantity_delta,
                reason=body.reason,
            )
        )
        return {"product": product_json(item)}
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.post("/products/{product_id}/images/upload")
def upload_product_image(
    session: SessionDep,
    current: CurrentUser,
    product_id: uuid.UUID,
    image: Annotated[UploadFile, File(...)],
) -> dict:
    _assert_admin(current)
    content_type = (image.content_type or "").lower()
    if content_type not in {"image/jpeg", "image/jpg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="Only jpg, png, webp images are allowed")
    data = image.file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be <= 8MB")
    ext = Path(image.filename or "").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".jpg"

    products = SqlAlchemyProductRepository(session)
    if products.find_by_id(product_id) is None:
        raise HTTPException(status_code=404, detail="Product not found")

    public_url = _save_uploaded_file(data=data, product_id=product_id, ext=ext, folder_name="images")
    created = products.add_image(product_id, public_url, is_primary=len(products.list_images(product_id)) == 0)
    return {"image": product_image_json(created)}


@router.patch("/products/{product_id}/images/{image_id}/primary")
def set_primary_product_image(
    session: SessionDep,
    current: CurrentUser,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
) -> dict:
    _assert_admin(current)
    products = SqlAlchemyProductRepository(session)
    try:
        products.set_primary_image(product_id, image_id)
        images = products.list_images(product_id)
        return {"images": [product_image_json(img) for img in images]}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.delete("/products/{product_id}/images/{image_id}")
def remove_product_image(
    session: SessionDep,
    current: CurrentUser,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
) -> dict:
    _assert_admin(current)
    products = SqlAlchemyProductRepository(session)
    try:
        removed = products.remove_image(product_id, image_id)
        if not removed:
            raise HTTPException(status_code=404, detail="Image not found")
        images = products.list_images(product_id)
        return {"removed": True, "images": [product_image_json(img) for img in images]}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.post("/products/{product_id}/model3d/upload")
def upload_product_model_3d(
    session: SessionDep,
    current: CurrentUser,
    product_id: uuid.UUID,
    model_file: Annotated[UploadFile, File(alias="modelFile")],
) -> dict:
    _assert_admin(current)
    filename = (model_file.filename or "").lower()
    ext = Path(filename).suffix.lower()
    if ext not in {".glb", ".gltf"}:
        raise HTTPException(status_code=400, detail="Only .glb or .gltf files are allowed")
    data = model_file.file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(data) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="3D model must be <= 50MB")

    products = SqlAlchemyProductRepository(session)
    if products.find_by_id(product_id) is None:
        raise HTTPException(status_code=404, detail="Product not found")

    public_url = _save_uploaded_file(data=data, product_id=product_id, ext=ext, folder_name="models")
    updated = products.set_model_3d_url(product_id, public_url)
    if updated is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"product": product_json(updated)}
