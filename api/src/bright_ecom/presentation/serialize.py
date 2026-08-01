from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from bright_ecom.application.use_cases.orders import effective_unit_price
from bright_ecom.domain.entities import Ad, Banner, CartSnapshot, Category, InventoryLog, Order, Product, ProductImage


def money_to_cents(amount: Decimal) -> int:
    return int((amount * 100).to_integral_value(rounding=ROUND_HALF_UP))


def product_json(p: Product) -> dict:
    out: dict = {
        "id": str(p.id),
        "slug": p.slug,
        "sku": p.slug,
        "name": p.name,
        "description": p.description,
        "priceCents": money_to_cents(p.price),
        "stock": p.stock_quantity,
        "categoryId": str(p.category_id) if p.category_id else None,
        "isActive": p.is_active,
        "isFeatured": p.is_featured,
        "model3dUrl": p.model_3d_url,
        "primaryImageUrl": p.primary_image_url,
        "createdAt": p.created_at.isoformat(),
        "updatedAt": p.updated_at.isoformat(),
    }
    if p.discount_price is not None:
        out["discountPriceCents"] = money_to_cents(p.discount_price)
    return out


def category_json(c: Category) -> dict:
    return {
        "id": str(c.id),
        "name": c.name,
        "slug": c.slug,
        "parentId": str(c.parent_id) if c.parent_id else None,
        "imageUrl": c.image_url,
        "isActive": c.is_active,
    }


def product_image_json(image: ProductImage) -> dict:
    return {
        "id": str(image.id),
        "productId": str(image.product_id),
        "imageUrl": image.image_url,
        "isPrimary": image.is_primary,
    }


def inventory_log_json(log: InventoryLog) -> dict:
    return {
        "id": str(log.id),
        "productId": str(log.product_id),
        "changeType": log.change_type,
        "quantity": log.quantity,
        "reason": log.reason,
        "createdAt": log.created_at.isoformat(),
    }


def banner_json(b: Banner) -> dict:
    return {
        "id": str(b.id),
        "title": b.title,
        "subtitle": b.subtitle,
        "description": b.description,
        "imageUrl": b.image_url,
        "ctaLabel": b.cta_label,
        "ctaHref": b.cta_href,
        "position": b.position,
        "isActive": b.is_active,
    }


def ad_json(a: Ad) -> dict:
    return {
        "id": str(a.id),
        "title": a.title,
        "description": a.description,
        "imageUrl": a.image_url,
        "placement": a.placement,
        "ctaLabel": a.cta_label,
        "ctaHref": a.cta_href,
        "position": a.position,
        "isActive": a.is_active,
    }


def cart_snapshot_json(snapshot: CartSnapshot) -> dict:
    items: list[dict] = []
    subtotal = Decimal("0.00")
    for line in snapshot.lines:
        unit = effective_unit_price(line.product)
        subtotal += unit * line.quantity
        items.append(
            {
                "id": str(line.line_id),
                "quantity": line.quantity,
                "product": product_json(line.product),
            }
        )
    subtotal = subtotal.quantize(Decimal("0.01"))
    return {
        "cartId": str(snapshot.cart_id),
        "items": items,
        "subtotalCents": money_to_cents(subtotal),
        "itemCount": sum(line.quantity for line in snapshot.lines),
    }


def order_json(o: Order) -> dict:
    return {
        "id": str(o.id),
        "userId": str(o.user_id) if o.user_id else None,
        "orderNumber": o.order_number,
        "lines": [
            {
                "productId": str(ln.product_id),
                "quantity": ln.quantity,
                "unitPriceCents": money_to_cents(ln.unit_price),
            }
            for ln in o.lines
        ],
        "totalCents": money_to_cents(o.total_amount),
        "finalCents": money_to_cents(o.final_amount),
        "status": o.status,
        "createdAt": o.created_at.isoformat(),
        "updatedAt": o.updated_at.isoformat(),
    }
