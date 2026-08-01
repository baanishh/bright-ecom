from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from bright_ecom.domain.entities import Ad, Banner
from bright_ecom.domain.repositories import (
    CreateAdData,
    CreateBannerData,
    UpdateAdData,
    UpdateBannerData,
)
from bright_ecom.infrastructure.models import AdModel, BannerModel


def _banner_entity(row: BannerModel) -> Banner:
    return Banner(
        id=row.id,
        title=row.title,
        subtitle=row.subtitle,
        description=row.description,
        image_url=row.image_url,
        cta_label=row.cta_label,
        cta_href=row.cta_href,
        position=row.position,
        is_active=row.is_active,
    )


def _ad_entity(row: AdModel) -> Ad:
    return Ad(
        id=row.id,
        title=row.title,
        description=row.description,
        image_url=row.image_url,
        placement=row.placement,
        cta_label=row.cta_label,
        cta_href=row.cta_href,
        position=row.position,
        is_active=row.is_active,
    )


class SqlAlchemyContentRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def list_banners(self, *, active_only: bool = False) -> list[Banner]:
        stmt = select(BannerModel)
        if active_only:
            stmt = stmt.where(BannerModel.is_active.is_(True))
        stmt = stmt.order_by(BannerModel.position.asc(), BannerModel.title.asc())
        return [_banner_entity(row) for row in self._s.scalars(stmt).all()]

    def create_banner(self, data: CreateBannerData) -> Banner:
        row = BannerModel(
            title=data.title,
            subtitle=data.subtitle,
            description=data.description,
            image_url=data.image_url,
            cta_label=data.cta_label,
            cta_href=data.cta_href,
            position=data.position,
            is_active=data.is_active,
        )
        self._s.add(row)
        self._s.flush()
        self._s.refresh(row)
        return _banner_entity(row)

    def update_banner(self, id: UUID, data: UpdateBannerData) -> Banner | None:
        row = self._s.get(BannerModel, id)
        if row is None:
            return None
        row.title = data.title
        row.subtitle = data.subtitle
        row.description = data.description
        row.image_url = data.image_url
        row.cta_label = data.cta_label
        row.cta_href = data.cta_href
        row.position = data.position
        row.is_active = data.is_active
        self._s.flush()
        self._s.refresh(row)
        return _banner_entity(row)

    def set_banner_active(self, id: UUID, is_active: bool) -> Banner | None:
        row = self._s.get(BannerModel, id)
        if row is None:
            return None
        row.is_active = is_active
        self._s.flush()
        self._s.refresh(row)
        return _banner_entity(row)

    def list_ads(self, *, active_only: bool = False, placement: str | None = None) -> list[Ad]:
        stmt = select(AdModel)
        if active_only:
            stmt = stmt.where(AdModel.is_active.is_(True))
        if placement:
            stmt = stmt.where(AdModel.placement == placement)
        stmt = stmt.order_by(AdModel.position.asc(), AdModel.title.asc())
        return [_ad_entity(row) for row in self._s.scalars(stmt).all()]

    def create_ad(self, data: CreateAdData) -> Ad:
        row = AdModel(
            title=data.title,
            description=data.description,
            image_url=data.image_url,
            placement=data.placement,
            cta_label=data.cta_label,
            cta_href=data.cta_href,
            position=data.position,
            is_active=data.is_active,
        )
        self._s.add(row)
        self._s.flush()
        self._s.refresh(row)
        return _ad_entity(row)

    def update_ad(self, id: UUID, data: UpdateAdData) -> Ad | None:
        row = self._s.get(AdModel, id)
        if row is None:
            return None
        row.title = data.title
        row.description = data.description
        row.image_url = data.image_url
        row.placement = data.placement
        row.cta_label = data.cta_label
        row.cta_href = data.cta_href
        row.position = data.position
        row.is_active = data.is_active
        self._s.flush()
        self._s.refresh(row)
        return _ad_entity(row)

    def set_ad_active(self, id: UUID, is_active: bool) -> Ad | None:
        row = self._s.get(AdModel, id)
        if row is None:
            return None
        row.is_active = is_active
        self._s.flush()
        self._s.refresh(row)
        return _ad_entity(row)
