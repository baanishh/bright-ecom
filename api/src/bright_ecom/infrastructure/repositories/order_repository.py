from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from bright_ecom.domain.entities import Order, OrderItem
from bright_ecom.domain.repositories import CreateOrderData
from bright_ecom.infrastructure.models import OrderItemModel, OrderModel


def _to_entity(row: OrderModel) -> Order:
    lines = [
        OrderItem(
            product_id=it.product_id,
            quantity=it.quantity,
            unit_price=it.price,
        )
        for it in row.items
    ]
    return Order(
        id=row.id,
        user_id=row.user_id,
        order_number=row.order_number,
        lines=lines,
        total_amount=row.total_amount,
        final_amount=row.final_amount,
        status=row.status,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


class SqlAlchemyOrderRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def create(self, data: CreateOrderData) -> Order:
        order = OrderModel(
            user_id=data.user_id,
            order_number=data.order_number,
            total_amount=data.total_amount,
            final_amount=data.final_amount,
            status="pending",
        )
        self._s.add(order)
        self._s.flush()
        for ln in data.lines:
            self._s.add(
                OrderItemModel(
                    order_id=order.id,
                    product_id=ln.product_id,
                    quantity=ln.quantity,
                    price=ln.unit_price,
                )
            )
        self._s.flush()
        stmt = (
            select(OrderModel)
            .where(OrderModel.id == order.id)
            .options(selectinload(OrderModel.items))
        )
        loaded = self._s.scalars(stmt).one()
        return _to_entity(loaded)

    def find_by_id(self, id: UUID) -> Order | None:
        stmt = (
            select(OrderModel)
            .where(OrderModel.id == id)
            .options(selectinload(OrderModel.items))
        )
        row = self._s.scalars(stmt).first()
        return _to_entity(row) if row else None
