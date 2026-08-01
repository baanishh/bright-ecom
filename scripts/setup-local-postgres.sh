#!/usr/bin/env bash
# Creates role `bright` and database `bright_ecom` on your local Postgres (e.g. Homebrew).
# Default superuser is your macOS login — not `postgres`. Override with PGUSER / PGPASSWORD / PGHOST / PGPORT.

set -euo pipefail

export PGHOST="${PGHOST:-127.0.0.1}"
export PGPORT="${PGPORT:-5432}"
export PGUSER="${PGUSER:-$(whoami)}"
export PGDATABASE="${PGDATABASE:-postgres}"

if ! command -v psql >/dev/null 2>&1; then
  echo "psql not found. Install Postgres client, e.g.:"
  echo "  brew install postgresql@16"
  echo "  # or client only: brew install libpq && brew link --force libpq"
  exit 1
fi

echo "Using: PGUSER=$PGUSER PGHOST=$PGHOST PGPORT=$PGPORT (set PGPASSWORD if your user requires a password)"
echo "Testing connection..."
psql -c "SELECT version();" >/dev/null

psql -v ON_ERROR_STOP=1 <<'SQL'
DO $$
BEGIN
  CREATE ROLE bright WITH LOGIN PASSWORD 'bright';
EXCEPTION
  WHEN duplicate_object THEN
    RAISE NOTICE 'role bright already exists';
END
$$;
SQL

if psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'bright_ecom'" | grep -qx 1; then
  echo "Database bright_ecom already exists."
else
  psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE bright_ecom OWNER bright;"
fi

echo ""
echo "Next: create api/.env with:"
echo "  DATABASE_URL=postgresql+psycopg://bright:bright@${PGHOST}:${PGPORT}/bright_ecom"
echo "Then: npm run db:migrate"
