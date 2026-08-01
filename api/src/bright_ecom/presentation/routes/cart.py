from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from bright_ecom.application.use_cases.cart import (
    AddCartItemUseCase,
    ClearCartUseCase,
    CartSyncLineIn,
    GetCartUseCase,
    RemoveCartItemUseCase,
    SyncCartFromClientUseCase,
    UpdateCartItemUseCase,
)
from bright_ecom.infrastructure.repositories.cart_repository import SqlAlchemyCartRepository
from bright_ecom.presentation.deps import SessionDep
from bright_ecom.presentation.routes.auth import CurrentUser
from bright_ecom.presentation.serialize import cart_snapshot_json

router = APIRouter(tags=["cart"])


class AddCartItemBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    product_id: str = Field(min_length=1, alias="productId")
    quantity: int = Field(default=1, ge=1)


class UpdateCartItemBody(BaseModel):
    quantity: int = Field(ge=0)


class CartSyncLineBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    product_id: str = Field(min_length=1, alias="productId")
    quantity: int = Field(ge=1)


class CartSyncBody(BaseModel):
    items: list[CartSyncLineBody] = Field(default_factory=list)


def _parse_uuid(value: str, label: str) -> UUID:
    try:
        return UUID(value)
    except ValueError as e:
        raise ValueError(f"Invalid {label}") from e


@router.get("/cart")
def get_cart(session: SessionDep, current: CurrentUser) -> dict:
    repo = SqlAlchemyCartRepository(session)
    snap = GetCartUseCase(repo).execute(current.id)
    return {"cart": cart_snapshot_json(snap)}


@router.post("/cart/items")
def add_cart_item(session: SessionDep, current: CurrentUser, body: AddCartItemBody) -> dict:
    repo = SqlAlchemyCartRepository(session)
    pid = _parse_uuid(body.product_id, "product id")
    snap = AddCartItemUseCase(repo).execute(current.id, pid, body.quantity)
    return {"cart": cart_snapshot_json(snap)}


@router.patch("/cart/items/{line_id}")
def update_cart_item(
    session: SessionDep,
    current: CurrentUser,
    line_id: UUID,
    body: UpdateCartItemBody,
) -> dict:
    repo = SqlAlchemyCartRepository(session)
    snap = UpdateCartItemUseCase(repo).execute(current.id, line_id, body.quantity)
    return {"cart": cart_snapshot_json(snap)}


@router.delete("/cart/items/{line_id}")
def remove_cart_item(session: SessionDep, current: CurrentUser, line_id: UUID) -> dict:
    repo = SqlAlchemyCartRepository(session)
    snap = RemoveCartItemUseCase(repo).execute(current.id, line_id)
    return {"cart": cart_snapshot_json(snap)}


@router.delete("/cart")
def clear_cart(session: SessionDep, current: CurrentUser) -> dict:
    repo = SqlAlchemyCartRepository(session)
    snap = ClearCartUseCase(repo).execute(current.id)
    return {"cart": cart_snapshot_json(snap)}


@router.post("/cart/sync")
def sync_cart(session: SessionDep, current: CurrentUser, body: CartSyncBody) -> dict:
    repo = SqlAlchemyCartRepository(session)
    lines: list[CartSyncLineIn] = []
    for row in body.items:
        lines.append(CartSyncLineIn(product_id=_parse_uuid(row.product_id, "product id"), quantity=row.quantity))
    snap = SyncCartFromClientUseCase(repo).execute(current.id, lines)
    return {"cart": cart_snapshot_json(snap)}
