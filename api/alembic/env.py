from __future__ import annotations

import sys
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from sqlalchemy import engine_from_config, pool
from sqlalchemy.exc import OperationalError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from bright_ecom.config import get_settings
from bright_ecom.infrastructure.models import Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def get_url() -> str:
    return get_settings().database_url


def run_migrations_offline() -> None:
    context.configure(
        url=get_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    configuration = config.get_section(config.config_ini_section) or {}
    configuration["sqlalchemy.url"] = get_url()
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    try:
        with connectable.connect() as connection:
            context.configure(connection=connection, target_metadata=target_metadata)
            with context.begin_transaction():
                context.run_migrations()
    except OperationalError as e:
        err = str(e).lower()
        if "password authentication failed" in err:
            print(
                "\n--- Alembic: password rejected ---\n"
                "The DB user/password in DATABASE_URL do not match this server.\n\n"
                "Docker on port 5433 (stale volume keeps an old password):\n"
                "  cd <repo> && npm run docker:reset && npm run docker:up\n\n"
                "Local Postgres on 5432 instead:\n"
                "  npm run db:setup-local\n"
                "  In api/.env set DATABASE_URL=postgresql+psycopg://bright:bright@127.0.0.1:5432/bright_ecom\n\n"
                "Then run: npm run db:migrate\n",
                file=sys.stderr,
            )
        raise


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
