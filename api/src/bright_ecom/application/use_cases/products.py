from __future__ import annotations

from bright_ecom.domain.entities import Product
from bright_ecom.domain.repositories import CreateProductData, IProductRepository


class CreateProductUseCase:
    def __init__(self, products: IProductRepository) -> None:
        self._products = products

    def execute(self, data: CreateProductData) -> Product:
        return self._products.create(data)


class ListProductsUseCase:
    def __init__(self, products: IProductRepository) -> None:
        self._products = products

    def execute(
        self,
        limit: int = 100,
        *,
        category_slug: str | None = None,
        featured_only: bool = False,
        query: str | None = None,
    ) -> list[Product]:
        return self._products.list(
            limit,
            category_slug=category_slug,
            featured_only=featured_only,
            query=query,
        )
