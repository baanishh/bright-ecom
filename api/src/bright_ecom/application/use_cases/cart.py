from __future__ import annotations

from dataclasses import dataclass
from uuid import UUID

from bright_ecom.domain.entities import CartSnapshot
from bright_ecom.domain.repositories import ICartRepository


@dataclass
class CartSyncLineIn:
    product_id: UUID
    quantity: int


class GetCartUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID) -> CartSnapshot:
        return self._carts.load_snapshot(user_id)


class AddCartItemUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID, product_id: UUID, quantity: int) -> CartSnapshot:
        return self._carts.add_or_merge_item(user_id, product_id, quantity)


class UpdateCartItemUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID, line_id: UUID, quantity: int) -> CartSnapshot:
        return self._carts.set_line_quantity(user_id, line_id, quantity)


class RemoveCartItemUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID, line_id: UUID) -> CartSnapshot:
        return self._carts.remove_line(user_id, line_id)


class ClearCartUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID) -> CartSnapshot:
        return self._carts.clear(user_id)


class SyncCartFromClientUseCase:
    def __init__(self, carts: ICartRepository) -> None:
        self._carts = carts

    def execute(self, user_id: UUID, lines: list[CartSyncLineIn]) -> CartSnapshot:
        tuples = [(ln.product_id, ln.quantity) for ln in lines]
        return self._carts.sync_merge_lines(user_id, tuples)
