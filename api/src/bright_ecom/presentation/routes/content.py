from __future__ import annotations

from pathlib import Path
from typing import Annotated
import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from pydantic import BaseModel, ConfigDict, Field

from bright_ecom.domain.repositories import CreateAdData, CreateBannerData, UpdateAdData, UpdateBannerData
from bright_ecom.infrastructure.repositories.content_repository import SqlAlchemyContentRepository
from bright_ecom.infrastructure.repositories.product_repository import SqlAlchemyProductRepository
from bright_ecom.presentation.deps import SessionDep
from bright_ecom.presentation.routes.auth import CurrentUser
from bright_ecom.presentation.serialize import ad_json, banner_json, product_json

router = APIRouter(tags=["content"])
admin_router = APIRouter(prefix="/admin/content", tags=["admin-content"])


class BannerBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str = Field(min_length=1, max_length=255)
    subtitle: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str = Field(alias="imageUrl", min_length=1, max_length=2000)
    cta_label: str | None = Field(default=None, alias="ctaLabel", max_length=64)
    cta_href: str | None = Field(default=None, alias="ctaHref", max_length=500)
    position: int = Field(default=1, ge=1, le=4, description="Fixed homepage slot 1–4")
    is_active: bool = Field(default=True, alias="isActive")


class AdBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    image_url: str = Field(alias="imageUrl", min_length=1, max_length=2000)
    placement: str = Field(default="home", min_length=1, max_length=128)
    cta_label: str | None = Field(default=None, alias="ctaLabel", max_length=64)
    cta_href: str | None = Field(default=None, alias="ctaHref", max_length=500)
    position: int = Field(default=1, ge=1, le=3, description="Fixed home sale row order 1–3")
    is_active: bool = Field(default=True, alias="isActive")


class ActiveBody(BaseModel):
    is_active: bool = Field(alias="isActive")


def _assert_admin(current: CurrentUser) -> None:
    if "admin" not in current.roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


def _save_uploaded_file(*, data: bytes, prefix: str, ext: str) -> str:
    repo_root = Path(__file__).resolve().parents[5]
    target_dir = repo_root / "web" / "public" / "uploads" / "content"
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{prefix}-{uuid.uuid4().hex}{ext}"
    path = target_dir / filename
    path.write_bytes(data)
    return f"/uploads/content/{filename}"


@router.get("/content/home")
def get_home_content(session: SessionDep) -> dict:
    content_repo = SqlAlchemyContentRepository(session)
    products = SqlAlchemyProductRepository(session)
    latest = products.list(5)
    featured = products.list(5, featured_only=True)
    return {
        "banners": [banner_json(x) for x in content_repo.list_banners(active_only=True)],
        "ads": [ad_json(x) for x in content_repo.list_ads(active_only=True, placement="home")],
        "latestProducts": [product_json(x) for x in latest],
        "featuredProducts": [product_json(x) for x in featured],
    }


@admin_router.get("/home")
def admin_get_content(session: SessionDep, current: CurrentUser) -> dict:
    _assert_admin(current)
    content_repo = SqlAlchemyContentRepository(session)
    return {
        "banners": [banner_json(x) for x in content_repo.list_banners()],
        "ads": [ad_json(x) for x in content_repo.list_ads(placement="home")],
    }


@admin_router.post("/banners", status_code=201)
def admin_create_banner(session: SessionDep, current: CurrentUser, body: BannerBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.create_banner(
        CreateBannerData(
            title=body.title.strip(),
            subtitle=body.subtitle.strip() if body.subtitle else None,
            description=body.description.strip() if body.description else None,
            image_url=body.image_url.strip(),
            cta_label=body.cta_label.strip() if body.cta_label else None,
            cta_href=body.cta_href.strip() if body.cta_href else None,
            position=body.position,
            is_active=body.is_active,
        )
    )
    return {"banner": banner_json(item)}


@admin_router.patch("/banners/{banner_id}")
def admin_update_banner(session: SessionDep, current: CurrentUser, banner_id: uuid.UUID, body: BannerBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.update_banner(
        banner_id,
        UpdateBannerData(
            title=body.title.strip(),
            subtitle=body.subtitle.strip() if body.subtitle else None,
            description=body.description.strip() if body.description else None,
            image_url=body.image_url.strip(),
            cta_label=body.cta_label.strip() if body.cta_label else None,
            cta_href=body.cta_href.strip() if body.cta_href else None,
            position=body.position,
            is_active=body.is_active,
        ),
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Banner not found")
    return {"banner": banner_json(item)}


@admin_router.patch("/banners/{banner_id}/active")
def admin_set_banner_active(session: SessionDep, current: CurrentUser, banner_id: uuid.UUID, body: ActiveBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.set_banner_active(banner_id, body.is_active)
    if item is None:
        raise HTTPException(status_code=404, detail="Banner not found")
    return {"banner": banner_json(item)}


@admin_router.post("/banners/image/upload")
def admin_upload_banner_image(current: CurrentUser, image: Annotated[UploadFile, File(...)]) -> dict:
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
    return {"imageUrl": _save_uploaded_file(data=data, prefix="banner", ext=ext)}


@admin_router.post("/ads", status_code=201)
def admin_create_ad(session: SessionDep, current: CurrentUser, body: AdBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.create_ad(
        CreateAdData(
            title=body.title.strip(),
            description=body.description.strip() if body.description else None,
            image_url=body.image_url.strip(),
            placement=body.placement.strip().lower(),
            cta_label=body.cta_label.strip() if body.cta_label else None,
            cta_href=body.cta_href.strip() if body.cta_href else None,
            position=body.position,
            is_active=body.is_active,
        )
    )
    return {"ad": ad_json(item)}


@admin_router.patch("/ads/{ad_id}")
def admin_update_ad(session: SessionDep, current: CurrentUser, ad_id: uuid.UUID, body: AdBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.update_ad(
        ad_id,
        UpdateAdData(
            title=body.title.strip(),
            description=body.description.strip() if body.description else None,
            image_url=body.image_url.strip(),
            placement=body.placement.strip().lower(),
            cta_label=body.cta_label.strip() if body.cta_label else None,
            cta_href=body.cta_href.strip() if body.cta_href else None,
            position=body.position,
            is_active=body.is_active,
        ),
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Ad not found")
    return {"ad": ad_json(item)}


@admin_router.patch("/ads/{ad_id}/active")
def admin_set_ad_active(session: SessionDep, current: CurrentUser, ad_id: uuid.UUID, body: ActiveBody) -> dict:
    _assert_admin(current)
    repo = SqlAlchemyContentRepository(session)
    item = repo.set_ad_active(ad_id, body.is_active)
    if item is None:
        raise HTTPException(status_code=404, detail="Ad not found")
    return {"ad": ad_json(item)}


@admin_router.post("/ads/image/upload")
def admin_upload_ad_image(current: CurrentUser, image: Annotated[UploadFile, File(...)]) -> dict:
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
    return {"imageUrl": _save_uploaded_file(data=data, prefix="ad", ext=ext)}
