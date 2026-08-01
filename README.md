# 🛍️ Bright Ecom — E-Commerce Platform & Admin Console

A full-stack modern E-Commerce web application featuring a **Next.js 16 Storefront & Admin Portal**, a **Python FastAPI REST Backend**, and a **PostgreSQL Database**.

---

## 🔑 Test Login Credentials

Use these pre-configured test credentials to test the storefront and admin management features:

### 🛍️ 1. Customer Storefront Login
Use these credentials to log in, view user profile, manage cart, and test checkout:
- **Login Page:** [http://localhost:3000/login](http://localhost:3000/login)
- **Email:** `user@example.com`
- **Password:** `Password123!`

---

### 🛡️ 2. Admin Dashboard Login
Use these credentials to access the store administration console:
- **Admin Login Page:** [http://localhost:3000/admin/login](http://localhost:3000/admin/login) *(or [http://localhost:3001/admin/login](http://localhost:3001/admin/login))*
- **Work Email:** `admin@example.com`
- **Password:** `Password123!`

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: `v20.9.0` or higher
- **Python**: `3.10+` with `venv` support
- **Docker & Docker Compose** (Recommended for PostgreSQL 16)

### Installation & Launch

1. **Install Node dependencies:**
   ```bash
   npm install
   ```

2. **Setup `api/.env` file:**
   Create an `.env` file inside the `api` folder (`api/.env`):
   ```env
   DATABASE_URL=postgresql+psycopg://bright:bright@127.0.0.1:5433/bright_ecom
   ADMIN_INVITE_SECRET=adminsecret123
   ```

3. **Start Database & Full-Stack Application:**
   ```bash
   npm run dev:full
   ```

---

## 🌐 Application Architecture & Port Map

| Component | Technology | Default Port | URL |
| :--- | :--- | :---: | :--- |
| **Customer Storefront** | Next.js 16 (App Router) | `3000` | [http://localhost:3000](http://localhost:3000) |
| **Admin Dashboard** | Next.js 16 (Admin Router) | `3001` / `3000` | [http://localhost:3000/admin](http://localhost:3000/admin) |
| **Backend REST API** | FastAPI (Python Uvicorn) | `3002` | [http://127.0.0.1:3002](http://127.0.0.1:3002) |
| **Database** | PostgreSQL 16 (Docker) | `5433` | `localhost:5433` |

---

## 🛠️ CLI Development Commands

- `npm run dev:full` — Start Docker Postgres, run database migrations, start API & Storefront.
- `npm run dev:admin` — Start API and Admin Dashboard server.
- `npm run db:migrate` — Apply Alembic database migrations.
- `npm run docker:up` — Start PostgreSQL Docker container.
- `npm run docker:reset` — Wipe database volume and restart fresh PostgreSQL container.
