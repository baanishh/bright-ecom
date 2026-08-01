from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, OperationalError

from bright_ecom.presentation.routes.auth import router as auth_router
from bright_ecom.presentation.routes.cart import router as cart_router
from bright_ecom.presentation.routes.admin_catalog import router as admin_catalog_router
from bright_ecom.presentation.routes.catalog import router as catalog_router
from bright_ecom.presentation.routes.content import admin_router as admin_content_router
from bright_ecom.presentation.routes.content import router as content_router
from bright_ecom.presentation.routes.orders import router as orders_router

app = FastAPI(title="Bright e-commerce API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog_router, prefix="/api")
app.include_router(orders_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(cart_router, prefix="/api")
app.include_router(admin_catalog_router, prefix="/api")
app.include_router(content_router, prefix="/api")
app.include_router(admin_content_router, prefix="/api")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "bright-ecom-api"}


@app.exception_handler(OperationalError)
def operational_error_handler(_: Request, exc: OperationalError) -> JSONResponse:
    orig = getattr(exc, "orig", exc)
    detail = str(orig) if orig else str(exc)
    hint = (
        "Local Postgres: run `npm run db:setup-local` then `npm run db:migrate` (default DATABASE_URL is "
        "127.0.0.1:5432, user bright). Docker instead: `npm run docker:up` then set DATABASE_URL to port 5433 "
        "and migrate. Adjust api/.env DATABASE_URL if your port or credentials differ."
    )
    return JSONResponse(
        status_code=503,
        content={"error": "Database unavailable", "detail": detail, "hint": hint},
    )


@app.exception_handler(IntegrityError)
def integrity_error_handler(_: Request, exc: IntegrityError) -> JSONResponse:
    orig = getattr(exc, "orig", exc)
    code = getattr(orig, "pgcode", None)
    detail = str(orig) if orig else str(exc)
    detail_lower = detail.lower()
    if code is None and "duplicate key value violates unique constraint" in detail_lower:
        code = "23505"
    if code is None and "foreign key constraint" in detail_lower:
        code = "23503"
    if code is None and "null value in column" in detail_lower:
        code = "23502"
    if code == "23505":
        return JSONResponse(
            status_code=409,
            content={"error": "Duplicate key (e.g. slug or email already exists)"},
        )
    if code == "23503":
        return JSONResponse(
            status_code=400,
            content={"error": "Invalid reference (e.g. unknown category)"},
        )
    if code == "23502":
        return JSONResponse(
            status_code=400,
            content={"error": "Missing required field for database record"},
        )
    return JSONResponse(
        status_code=400,
        content={"error": "Database constraint error", "detail": detail},
    )


@app.exception_handler(ValueError)
def value_error_handler(_: Request, exc: ValueError) -> JSONResponse:
    msg = str(exc)
    status = 400
    if msg.startswith("Product not found") or msg.startswith("Cart line not found"):
        status = 404
    return JSONResponse(status_code=status, content={"error": msg})


@app.exception_handler(RequestValidationError)
def validation_handler(
    _: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=400,
        content=jsonable_encoder(
            {"error": "Validation failed", "details": exc.errors()}
        ),
    )
