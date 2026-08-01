from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from bright_ecom.application.use_cases.orders import PlaceOrderIn, PlaceOrderLineIn, PlaceOrderUseCase
from bright_ecom.presentation.deps import UowFactoryDep
from bright_ecom.presentation.serialize import order_json

router = APIRouter(tags=["orders"])


class PlaceOrderLineBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    product_id: str = Field(min_length=1, alias="productId")
    quantity: int = Field(gt=0)


class PlaceOrderBody(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    lines: list[PlaceOrderLineBody] = Field(min_length=1)
    user_id: str | None = Field(default=None, alias="userId")


@router.post("/orders", status_code=201)
def place_order(factory: UowFactoryDep, body: PlaceOrderBody) -> dict:
    uc = PlaceOrderUseCase(factory)
    order = uc.execute(
        PlaceOrderIn(
            lines=[
                PlaceOrderLineIn(product_id=ln.product_id, quantity=ln.quantity)
                for ln in body.lines
            ],
            user_id=body.user_id,
        )
    )
    return {"order": order_json(order)}
