from __future__ import annotations

import uuid
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from bright_ecom.domain.entities import Order, Product
from bright_ecom.domain.repositories import (
    CreateOrderData,
    CreateOrderItemData,
)
from bright_ecom.infrastructure.unit_of_work import SqlAlchemyUnitOfWorkFactory, UnitOfWork


def effective_unit_price(product: Product) -> Decimal:
    dp = product.discount_price
    if dp is not None and dp > 0 and dp < product.price:
        return dp
    return product.price


@dataclass
class PlaceOrderLineIn:
    product_id: str
    quantity: int


@dataclass
class PlaceOrderIn:
    lines: list[PlaceOrderLineIn]
    user_id: str | None = None


class PlaceOrderUseCase:
    def __init__(self, factory: SqlAlchemyUnitOfWorkFactory) -> None:
        self._factory = factory

    def execute(self, data: PlaceOrderIn) -> Order:
        lines = data.lines
        if not lines:
            raise ValueError("Order must contain at least one line")

        user_uuid: UUID | None = None
        if data.user_id:
            try:
                user_uuid = UUID(data.user_id)
            except ValueError as e:
                raise ValueError(f"Invalid user id: {data.user_id}") from e

        def work(uow: UnitOfWork) -> Order:
            resolved: list[CreateOrderItemData] = []
            total = Decimal("0.00")
            for line in lines:
                try:
                    pid = UUID(line.product_id)
                except ValueError as e:
                    raise ValueError(f"Invalid product id: {line.product_id}") from e
                product = uow.products.find_by_id(pid)
                if product is None:
                    raise ValueError(f"Product not found: {line.product_id}")
                if product.stock_quantity < line.quantity:
                    raise ValueError(f"Insufficient stock for {product.slug}")
                unit = effective_unit_price(product)
                line_total = (unit * line.quantity).quantize(Decimal("0.01"))
                total += line_total
                resolved.append(
                    CreateOrderItemData(
                        product_id=product.id,
                        quantity=line.quantity,
                        unit_price=unit,
                    )
                )

            total = total.quantize(Decimal("0.01"))
            order_number = f"ORD-{uuid.uuid4().hex[:10].upper()}"

            order = uow.orders.create(
                CreateOrderData(
                    user_id=user_uuid,
                    order_number=order_number,
                    lines=resolved,
                    total_amount=total,
                    final_amount=total,
                )
            )

            for ln in resolved:
                updated = uow.products.decrement_stock(
                    ln.product_id,
                    ln.quantity,
                    reason=f"order {order.order_number}",
                )
                if updated is None:
                    raise ValueError(
                        f"Could not reserve stock for product {ln.product_id}"
                    )

            return order

        return self._factory.with_transaction(work)
