from __future__ import annotations

import uuid
from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.orm import Session, selectinload

from bright_ecom.domain.entities import CartLineDetail, CartSnapshot
from bright_ecom.infrastructure.models import CartItemModel, CartModel, ProductModel
from bright_ecom.infrastructure.repositories.product_repository import _to_entity


class SqlAlchemyCartRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def ensure_cart(self, user_id: UUID) -> UUID:
        row = self._s.scalar(select(CartModel).where(CartModel.user_id == user_id))
        if row is not None:
            return row.id
        cart = CartModel(id=uuid.uuid4(), user_id=user_id)
        self._s.add(cart)
        self._s.flush()
        return cart.id

    def _snapshot(self, cart_id: UUID) -> CartSnapshot:
        stmt = (
            select(CartItemModel, ProductModel)
            .join(ProductModel, ProductModel.id == CartItemModel.product_id)
            .where(CartItemModel.cart_id == cart_id)
            .options(selectinload(ProductModel.images))
            .order_by(CartItemModel.id)
        )
        rows = self._s.execute(stmt).unique().all()
        lines: list[CartLineDetail] = []
        for item_row, prod_row in rows:
            lines.append(
                CartLineDetail(
                    line_id=item_row.id,
                    quantity=item_row.quantity,
                    product=_to_entity(prod_row),
                )
            )
        return CartSnapshot(cart_id=cart_id, lines=lines)

    def load_snapshot(self, user_id: UUID) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        return self._snapshot(cart_id)

    def _merge_line(
        self,
        cart_id: UUID,
        product_id: UUID,
        quantity_delta: int,
        *,
        strict: bool,
    ) -> None:
        if quantity_delta < 1:
            return
        product = self._s.get(ProductModel, product_id)
        if product is None or not product.is_active:
            if strict:
                raise ValueError(f"Product not found: {product_id}")
            return

        existing = self._s.scalar(
            select(CartItemModel).where(
                CartItemModel.cart_id == cart_id,
                CartItemModel.product_id == product_id,
            )
        )
        if existing is not None:
            new_q = min(existing.quantity + quantity_delta, product.stock_quantity)
            if new_q < 1 or product.stock_quantity < 1:
                self._s.delete(existing)
            else:
                existing.quantity = new_q
            return

        q = min(quantity_delta, product.stock_quantity)
        if q < 1:
            if strict:
                raise ValueError(f"Insufficient stock for {product.slug}")
            return
        self._s.add(
            CartItemModel(
                id=uuid.uuid4(),
                cart_id=cart_id,
                product_id=product_id,
                quantity=q,
            )
        )

    def add_or_merge_item(self, user_id: UUID, product_id: UUID, quantity: int) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        self._merge_line(cart_id, product_id, quantity, strict=True)
        self._s.flush()
        return self._snapshot(cart_id)

    def set_line_quantity(self, user_id: UUID, line_id: UUID, quantity: int) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        line = self._s.get(CartItemModel, line_id)
        if line is None or line.cart_id != cart_id:
            raise ValueError("Cart line not found")
        if quantity < 1:
            self._s.delete(line)
            self._s.flush()
            return self._snapshot(cart_id)
        product = self._s.get(ProductModel, line.product_id)
        if product is None or not product.is_active:
            self._s.delete(line)
            self._s.flush()
            return self._snapshot(cart_id)
        capped = min(quantity, product.stock_quantity)
        if capped < 1:
            self._s.delete(line)
        else:
            line.quantity = capped
        self._s.flush()
        return self._snapshot(cart_id)

    def remove_line(self, user_id: UUID, line_id: UUID) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        line = self._s.get(CartItemModel, line_id)
        if line is None or line.cart_id != cart_id:
            raise ValueError("Cart line not found")
        self._s.delete(line)
        self._s.flush()
        return self._snapshot(cart_id)

    def clear(self, user_id: UUID) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        self._s.execute(delete(CartItemModel).where(CartItemModel.cart_id == cart_id))
        self._s.flush()
        return self._snapshot(cart_id)

    def sync_merge_lines(self, user_id: UUID, lines: list[tuple[UUID, int]]) -> CartSnapshot:
        cart_id = self.ensure_cart(user_id)
        for product_id, quantity in lines:
            self._merge_line(cart_id, product_id, quantity, strict=False)
        self._s.flush()
        return self._snapshot(cart_id)
