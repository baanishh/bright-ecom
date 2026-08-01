from __future__ import annotations

from collections.abc import Callable
from typing import TypeVar

from sqlalchemy.orm import Session, sessionmaker

from bright_ecom.infrastructure.repositories.order_repository import (
    SqlAlchemyOrderRepository,
)
from bright_ecom.infrastructure.repositories.product_repository import (
    SqlAlchemyProductRepository,
)

T = TypeVar("T")


class UnitOfWork:
    """Single DB session + repositories; used inside one transaction."""

    def __init__(self, session: Session) -> None:
        self.session = session
        self.products = SqlAlchemyProductRepository(session)
        self.orders = SqlAlchemyOrderRepository(session)


class SqlAlchemyUnitOfWorkFactory:
    def __init__(self, session_factory: sessionmaker[Session]) -> None:
        self._session_factory = session_factory

    def with_transaction(self, work: Callable[[UnitOfWork], T]) -> T:
        SessionLocal = self._session_factory
        with SessionLocal() as session:
            with session.begin():
                uow = UnitOfWork(session)
                return work(uow)
